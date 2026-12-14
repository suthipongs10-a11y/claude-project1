/**
 * ตั้งรับซื้อ (docs/MARKET_TH.md): buy orders, paid in Gold only.
 *
 *   marketOrder {kind, key, qty, price, minQuality?, minTier?}   qty x price Gold leaves the buyer's profile into a hold
 *   marketFill  {id, qty, itemId?}     one transaction: the goods out of the filler's profile into the buyer's mail, Gold
 *                                      for those units out of the hold, minus the fee, straight into the filler's profile
 *                                      (the filler is the one pressing the button), the fee into the 'market_fee' sink
 *   marketOrderCancel {id}             the rest of the Gold straight back to the buyer
 *   expiry (MARKET.hours) / the team's cancel   the rest of the Gold back by mail
 *
 * Gear orders name a base item (ITEMS.BASES id, e.g. 'sword') with a lowest quality and a lowest tier; any unequipped
 * item of that base meeting both fills one unit. Stones, rarity stones and resources name their exact key. What can be
 * asked for is exactly what the market lets anyone sell (market.ts describe / TRADABLE_RES).
 */
import type { FastifyInstance } from 'fastify';
import type { DB } from './db.js';
import type { CmdDef, Outcome } from './commands.js';
import { credit, insertHold, takeAssets, type AssetSpec, type Assets } from './escrow.js';
import { feeOf, FEE, gold, isBanned, toSink } from './econ.js';
import { sendMail } from './mail.js';
import { writeLedger } from './ledger.js';
import { id, int, obj, oneOf } from './schema.js';
import { BD, ITEMS, P } from './shared.js';
import type { Item, Profile } from './shared.js';
import { nameOf } from './social.js';
import { capRefusal, gateRefusal, guardView } from './guard.js';
import { closeHold, describe, floorPrice, floorOf, heldAssets, MARKET, MARKET_CATS, marketInfo, postedLastHour, recordTrade, setHeld, setMineOrders, specOf, tradesLastHour, type Good, type GoodKind } from './market.js';

const H = 3_600_000, DAY = 86_400_000;
/** gear orders ask for at most this many pieces (each one is a separate item) */
export const ORDER_MAX_ITEMS = 20;
const TIER_MAX = 8;

export interface OrderRow {
  id: number; buyer: string; hold_id: string; kind: GoodKind; key: string; cat: string; name: string; min_quality: number; min_tier: number;
  qty: number; qty0: number; unit_price: number; created_at: number; expires_at: number; status: string; closed_at: number | null; buyer_ip: string | null;
}
export interface OrderView {
  id: number; buyer: string; mine: boolean; kind: GoodKind; key: string; cat: string; name: string; minQuality: number; minTier: number;
  qty: number; qty0: number; price: number; createdAt: number; expiresAt: number; status: string;
  /** how many matching units the viewer owns right now (unequipped gear, stones, resources) */
  have: number;
}
const order = (db: DB, oid: number) => db.prepare('SELECT * FROM market_orders WHERE id = ?').get(oid) as OrderRow | undefined;
const no = (msg: string): Outcome => ({ ok: false, ret: { ok: false, msg } });
const yes = (msg: string, note: string, extra: Record<string, unknown> = {}): Outcome => ({ ok: true, ret: { ok: true, msg, ...extra }, note });
const fmt = (n: number) => n.toLocaleString('en-US');
const qtyTh = (k: GoodKind, n: number) => (k === 'item' ? ` ${fmt(n)} ชิ้น` : ` ×${fmt(n)}`);

/** what a gear order asks for */
export function wantedItem(base: string, minQuality: number, minTier: number): Good | undefined {
  const b = ITEMS.BASES.find(x => x.id === base);
  if (!b) return undefined;
  const q = minQuality > 0 ? ` • ${ITEMS.QUALITY_TH[minQuality]}ขึ้นไป` : '';
  const t = minTier > 1 ? ` • ขั้น ${minTier}+` : '';
  return { kind: 'item', key: b.id, cat: b.slot, name: `${b.th}${q}${t}` };
}
/** does this item fill a gear order */
export const itemFits = (o: Pick<OrderRow, 'key' | 'min_quality' | 'min_tier'>, it: Item) =>
  (ITEMS.baseOf(it)?.id ?? it.slot) === o.key && it.quality >= o.min_quality && it.tier >= o.min_tier;
/** how many units of an order a profile could hand over now */
export function haveFor(p: Profile, o: Pick<OrderRow, 'kind' | 'key' | 'min_quality' | 'min_tier'>): number {
  if (o.kind === 'res') return Math.max(0, (p.res as unknown as Record<string, number>)[o.key] ?? 0);
  if (o.kind === 'stone') return Math.max(0, p.stones?.[o.key] ?? 0);
  if (o.kind === 'rstone') return Math.max(0, (p.rarityStones as Record<string, number> | undefined)?.[o.key] ?? 0);
  return p.items.filter(it => itemFits(o, it) && !P.equippedBy(p, it.id)).length;
}
export const orderView = (db: DB, r: OrderRow, viewer: string, p?: Profile): OrderView => ({
  id: r.id, buyer: nameOf(db, r.buyer), mine: r.buyer === viewer, kind: r.kind, key: r.key, cat: r.cat, name: r.name, minQuality: r.min_quality, minTier: r.min_tier,
  qty: r.qty, qty0: r.qty0, price: r.unit_price, createdAt: r.created_at, expiresAt: r.expires_at, status: r.status, have: p && r.buyer !== viewer ? haveFor(p, r) : 0,
});

/** the rest of an order's Gold back to its buyer by mail (expiry, the team's cancel) */
function returnOrder(db: DB, r: OrderRow, status: 'expired' | 'cancelled', why: string, now: number) {
  const a = heldAssets(db, r.hold_id);
  closeHold(db, r.hold_id, 'released', null, now);
  db.prepare('UPDATE market_orders SET status = ?, closed_at = ? WHERE id = ?').run(status, now, r.id);
  sendMail(db, r.buyer, { kind: 'market_returned', title: `คืน Gold: รับซื้อ ${r.name}`, body: why, assets: a, ref: `order:${r.id}` }, now);
  writeLedger(db, { account: r.buyer, cmd: status === 'expired' ? 'market_order_expire' : 'market_order_cancel_admin', ok: true, ref: r.hold_id, ts: now, note: `order #${r.id} ${r.name} x${r.qty} gold back by mail: ${why}` });
}
/** take n x unit Gold out of a hold's assets (in place) */
function takeGold(a: Assets, n: number) {
  const have = a.res.gold ?? 0;
  if (have < n) throw new Error(`hold short of gold: ${have} < ${n}`);
  if (have === n) delete a.res.gold; else a.res.gold = have - n;
}

export const ORDER_COMMANDS: Record<string, CmdDef> = {
  marketOrder: {
    args: obj({ kind: oneOf('item', 'res', 'stone', 'rstone'), key: id, qty: int(1, MARKET.maxQty), price: int(1, MARKET.maxPrice), minQuality: int(0, ITEMS.QUALITY_MAX), minTier: int(1, TIER_MAX) }, ['minQuality', 'minTier']),
    run: (p: Profile, a: { kind: GoodKind; key: string; qty: number; price: number; minQuality?: number; minTier?: number }, x) => {
      const { db, now } = x;
      const gate = gateRefusal(db, x.account, p.stats.highestFloor, now);
      if (gate) return no(gate);
      const open = (db.prepare("SELECT COUNT(*) AS n FROM market_orders WHERE buyer = ? AND status = 'open'").get(x.account) as { n: number }).n;
      if (open >= MARKET.maxOpen) return no(`ตั้งรับซื้อพร้อมกันได้ไม่เกิน ${MARKET.maxOpen} รายการ`);
      if (postedLastHour(db, 'market_orders', 'buyer', x.account, now) >= MARKET.postsPerHour) return no('ตั้งรับซื้อถี่เกินไป ลองใหม่ภายหลัง');
      const minQ = a.kind === 'item' ? a.minQuality ?? 0 : 0, minT = a.kind === 'item' ? a.minTier ?? 1 : 1;
      const good = a.kind === 'item' ? wantedItem(a.key, minQ, minT) : describe(a.kind, a.key);
      if (!good) return no(a.kind === 'item' ? 'ไม่รู้จักชนิดอุปกรณ์นี้' : a.kind === 'res' ? 'ทรัพยากรนี้ซื้อขายในตลาดไม่ได้' : 'ไม่รู้จักหินชนิดนี้');
      if (a.kind === 'item' && a.qty > ORDER_MAX_ITEMS) return no(`รับซื้ออุปกรณ์ได้ครั้งละไม่เกิน ${ORDER_MAX_ITEMS} ชิ้น`);
      const floor = floorPrice(a.kind, good.key, a.kind === 'item' ? { quality: minQ, tier: minT, plus: 0 } : undefined);
      if (a.price < floor) return no(`ราคาต่ำกว่าราคาขั้นต่ำของตลาด (${fmt(floor)} Gold ต่อชิ้น)`);
      const total = a.qty * a.price;
      if (total > MARKET.maxTotal) return no('ราคารวมสูงเกินไป');
      const t = takeAssets(p, { res: { gold: total } });
      if (!t.ok) return no(`Gold ไม่พอ (ต้องกัน ${fmt(total)} Gold ไว้จนกว่าจะซื้อครบหรือยกเลิก)`);
      const holdId = insertHold(db, x.account, 'market:order', t.a, now);
      const info = db.prepare(`INSERT INTO market_orders (buyer, hold_id, kind, key, cat, name, min_quality, min_tier, qty, qty0, unit_price, created_at, expires_at, status, buyer_ip)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'open', ?)`).run(x.account, holdId, good.kind, good.key, good.cat, good.name, minQ, minT, a.qty, a.qty, a.price, now, now + MARKET.hours * H, x.ipHash ?? null);
      const oid = Number(info.lastInsertRowid);
      db.prepare('UPDATE holds SET ref = ? WHERE id = ?').run(`market:order:${oid}`, holdId);
      return yes(`ตั้งรับซื้อ ${good.name}${qtyTh(good.kind, a.qty)} ที่ ${fmt(a.price)} Gold ต่อชิ้นแล้ว (กัน Gold ไว้ ${fmt(total)}) • หมดเวลาใน ${MARKET.hours} ชม.`,
        `market order #${oid} ${good.kind}:${good.key} q>=${minQ} t>=${minT} x${a.qty} @${a.price} hold=${holdId}`, { order: oid });
    },
  },
  marketFill: {
    args: obj({ id: int(1, Number.MAX_SAFE_INTEGER), qty: int(1, MARKET.maxQty), itemId: id }, ['itemId']),
    run: (p: Profile, a: { id: number; qty: number; itemId?: string }, x) => {
      const { db, now } = x;
      const r = order(db, a.id);
      if (!r || r.status !== 'open') return no('ประกาศรับซื้อนี้ครบแล้วหรือถูกยกเลิก');
      if (now >= r.expires_at) return no('ประกาศนี้หมดเวลาแล้ว');
      if (r.buyer === x.account) return no('ขายให้ประกาศของตัวเองไม่ได้');
      if (isBanned(db, r.buyer)) return no('ผู้รับซื้อถูกระงับบัญชี ขายไม่ได้');
      if (a.qty > r.qty) return no(`ต้องการอีกเพียง ${fmt(r.qty)} ชิ้น`);
      if (tradesLastHour(db, x.account, now) >= MARKET.tradesPerHour) return no('ซื้อขายถี่เกินไป ลองใหม่ภายหลัง');
      const gate = gateRefusal(db, x.account, p.stats.highestFloor, now);
      if (gate) return no(gate);
      let spec: AssetSpec;
      if (r.kind === 'item') {
        if (!a.itemId || a.qty !== 1) return no('ขายอุปกรณ์ทีละชิ้น');
        const it = p.items.find(i => i.id === a.itemId);
        if (!it) return no('ไม่พบอุปกรณ์ชิ้นนี้');
        if (!itemFits(r, it)) return no('อุปกรณ์ชิ้นนี้ไม่ตรงกับที่ต้องการ');
        // a better piece than the order asked for may not go for less than its own floor
        if (r.unit_price < floorPrice('item', r.key, it)) return no(`ราคารับซื้อนี้ต่ำกว่าราคาขั้นต่ำของชิ้นนี้ (${fmt(floorPrice('item', r.key, it))} Gold)`);
        spec = { items: [a.itemId] };
      } else spec = specOf(r.kind, r.key, a.qty);
      const total = a.qty * r.unit_price, fee = feeOf(total), net = total - fee;
      const cap = capRefusal(db, { payer: r.buyer, payee: x.account, gold: net, now, meIs: 'payee' });
      if (cap) return no(cap);
      const t = takeAssets(p, spec);
      if (!t.ok) return no(t.error.startsWith('bound') ? `มีของที่ขายได้ไม่พอ — ${BD.BOUND_NOTE}` : t.error.startsWith('insufficient') ? 'มีของไม่พอ' : t.error.includes('equipped') ? 'ถอดอุปกรณ์ออกจากอัศวินก่อนขาย' : `ขายไม่ได้ (${t.error})`);
      const held = heldAssets(db, r.hold_id);
      takeGold(held, total);
      const left = r.qty - a.qty;
      if (db.prepare("UPDATE market_orders SET qty = ?, status = ?, closed_at = ? WHERE id = ? AND status = 'open' AND qty = ?")
        .run(left, left ? 'open' : 'filled', left ? null : now, r.id, r.qty).changes !== 1) return no('ประกาศนี้เพิ่งมีคนขายให้ ลองใหม่');
      if (left) setHeld(db, r.hold_id, held);
      else {
        if (Object.keys(held.res).length) throw new Error(`order #${r.id} hold not empty when filled`);
        closeHold(db, r.hold_id, 'transferred', x.account, now, gold(fee));
      }
      p.res.gold += net;
      toSink(db, 'market_fee', gold(fee));
      const good: Good = { kind: r.kind, key: r.key, cat: r.cat, name: r.name, item: t.a.items[0] };
      const what = r.kind === 'item' ? t.a.items[0].name : r.name;
      sendMail(db, r.buyer, { kind: 'market_bought', title: `รับซื้อสำเร็จ: ${what}${r.kind === 'item' ? '' : ` ×${fmt(a.qty)}`}`, body: `${nameOf(db, x.account)} ขายให้ในราคา ${fmt(total)} Gold (กันไว้แล้วตอนตั้งรับซื้อ)${left ? ` • ยังต้องการอีก ${fmt(left)} ชิ้น` : ' • ครบตามที่ต้องการแล้ว'}`, assets: t.a, ref: `order:${r.id}` }, now);
      recordTrade(db, { src: 'order', ref: r.id, seller: x.account, buyer: r.buyer, good: { ...good, name: what }, qty: a.qty, unit: r.unit_price, total, fee, sellerIp: x.ipHash, buyerIp: r.buyer_ip }, now);
      writeLedger(db, { account: r.buyer, cmd: 'market_order_filled', ok: true, ref: r.hold_id, ts: now, note: `order #${r.id} ${what} x${a.qty} from ${x.account} total=${total} fee=${fee} goods by mail` });
      return yes(`ขาย ${what}${r.kind === 'item' ? '' : ` ×${fmt(a.qty)}`} ได้ ${fmt(total)} Gold − ค่าธรรมเนียม ${Math.round(FEE.pct * 100)}% (${fmt(fee)}) = ${fmt(net)} Gold`,
        `market fill #${r.id} ${r.kind}:${r.key} x${a.qty} @${r.unit_price} total=${total} fee=${fee} buyer=${r.buyer}`);
    },
  },
  marketOrderCancel: {
    args: obj({ id: int(1, Number.MAX_SAFE_INTEGER) }),
    run: (p: Profile, a: { id: number }, x) => {
      const { db, now } = x;
      const r = order(db, a.id);
      if (!r || r.buyer !== x.account) return no('ไม่พบประกาศรับซื้อของคุณ');
      if (r.status !== 'open') return no('ประกาศนี้ปิดไปแล้ว');
      const held = heldAssets(db, r.hold_id);
      if (db.prepare("UPDATE market_orders SET status = 'cancelled', closed_at = ? WHERE id = ? AND status = 'open'").run(now, r.id).changes !== 1) return no('ประกาศนี้ปิดไปแล้ว');
      closeHold(db, r.hold_id, 'released', null, now);
      credit(p, held);
      return yes(`ยกเลิกการรับซื้อ ${r.name} แล้ว — Gold ${fmt(held.res.gold ?? 0)} กลับเข้าคลัง`, `market order cancel #${r.id} ${r.name} x${r.qty} gold=${held.res.gold ?? 0} back to profile`);
    },
  },
};

export function ordersHousekeeping(db: DB, now: number): number {
  return db.transaction(() => {
    const rows = db.prepare("SELECT * FROM market_orders WHERE status = 'open' AND expires_at <= ? LIMIT 500").all(now) as OrderRow[];
    for (const r of rows) returnOrder(db, r, 'expired', `ประกาศรับซื้อครบ ${MARKET.hours} ชม. แล้ว — Gold ส่วนที่ยังไม่ได้ใช้คืนให้คุณ`, now);
    return rows.length;
  })();
}
export function adminCancelOrder(db: DB, oid: number, reason: string, now = Date.now()) {
  return db.transaction(() => {
    const r = order(db, oid);
    if (!r) throw new Error('no such order');
    if (r.status !== 'open') throw new Error(`order is ${r.status}`);
    returnOrder(db, r, 'cancelled', `ทีมงานยกเลิกประกาศรับซื้อนี้${reason ? `: ${reason}` : ''} — Gold คืนให้คุณ`, now);
    return { id: oid, cancelled: true };
  })();
}

const profileOf = (db: DB, acc: string) => {
  const d = db.prepare('SELECT data FROM profiles WHERE account_id = ?').pluck().get(acc) as string | undefined;
  return d ? JSON.parse(d) as Profile : undefined;
};
const CAT_RE = new RegExp(`^(${MARKET_CATS.join('|')})$`);
const boardQuery = {
  type: 'object', additionalProperties: false, properties: {
    cat: { type: 'string', maxLength: 10 }, q: { type: 'string', maxLength: 60 }, sort: { type: 'string', enum: ['price', 'new'] }, page: { type: 'integer', minimum: 0, maximum: 500 },
  },
};
export function registerOrders(app: FastifyInstance, db: DB, housekeeping: (now: number) => void) {
  setMineOrders((db2, me, now) => (db2.prepare("SELECT * FROM market_orders WHERE buyer = ? AND (status = 'open' OR closed_at > ?) ORDER BY (status = 'open') DESC, id DESC LIMIT 40")
    .all(me, now - 3 * DAY) as OrderRow[]).map(r => orderView(db2, r, me)));
  app.get('/api/v1/market/orders', { preHandler: app.requireAccount, schema: { querystring: boardQuery } }, async (req, reply) => {
    const me = req.account!.id;
    reply.header('cache-control', 'no-store');
    const p = profileOf(db, me);
    if (!p) return reply.code(409).send({ error: 'no_profile', message: 'ตลาดใช้ได้กับบัญชีที่เล่นออนไลน์บนเซิร์ฟเวอร์เท่านั้น' });
    const now = Date.now();
    housekeeping(now);
    const q = req.query as { cat?: string; q?: string; sort?: 'price' | 'new'; page?: number };
    const where = ["o.status = 'open'", 'o.expires_at > ?', 'a.banned = 0'];
    const args: unknown[] = [now];
    if (q.cat && CAT_RE.test(q.cat)) { where.push('o.cat = ?'); args.push(q.cat); }
    const term = (q.q ?? '').normalize('NFC').trim().slice(0, 40);
    if (term) { where.push("o.name LIKE ? ESCAPE '\\'"); args.push(`%${term.replace(/[\\%_]/g, c => '\\' + c)}%`); }
    const w = where.join(' AND ');
    const page = q.page ?? 0;
    const total = (db.prepare(`SELECT COUNT(*) AS n FROM market_orders o JOIN accounts a ON a.id = o.buyer WHERE ${w}`).get(...args) as { n: number }).n;
    const order = q.sort === 'new' ? 'o.id DESC' : 'o.unit_price DESC, o.id ASC';
    const rows = db.prepare(`SELECT o.* FROM market_orders o JOIN accounts a ON a.id = o.buyer WHERE ${w} ORDER BY ${order} LIMIT ? OFFSET ?`)
      .all(...args, MARKET.perPage, page * MARKET.perPage) as OrderRow[];
    return { rows: rows.map(r => orderView(db, r, me, p)), total, page, per: MARKET.perPage, info: marketInfo(), guard: guardView(db, me, floorOf(db, me), now) };
  });
}
