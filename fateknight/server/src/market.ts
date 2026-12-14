/**
 * ตลาดกลาง (docs/MARKET_TH.md): sell listings, paid in Gold only.
 *
 *   marketSell {kind, key|itemId, qty, price}   the goods leave the profile into an escrow hold (escrow.ts takeAssets)
 *   marketBuy  {id, qty}                         one transaction: Gold out of the buyer's profile, the goods (all, or qty
 *                                                units of a stack) from the hold into the buyer's mail, the Gold minus the
 *                                                fee into the seller's mail, the fee into the 'market_fee' sink
 *   marketCancel {id}                            the rest of the hold straight back into the seller's profile
 *   expiry (MARKET.hours) / the team's cancel    the rest of the hold back by mail
 *
 * Every command runs inside the engine's transaction on the acting account's own profile; the other party is only
 * ever reached through mail rows, so no command writes someone else's profile. better-sqlite3 runs transactions one
 * at a time, and every listing update is conditional on what was read (status 'open' and enough quantity), so a
 * double tap or two buyers at once can never sell the same units twice: the second one is refused cleanly.
 *
 * Never tradable: knights, the summon currencies (หินวิญญาณ `shards` is what the summon commands spend; Soul Crystal
 * `crystals` is the design's advanced-summon currency) and Gold itself (the price). Prices, contents and quantities are
 * always read from the server's rows, never from the request.
 */
import type { FastifyInstance } from 'fastify';
import type { DB } from './db.js';
import type { CmdDef, Outcome } from './commands.js';
import { credit, HOLDABLE_RES, insertHold, takeAssets, type AssetSpec, type Assets } from './escrow.js';
import { emptyAssets, feeOf, FEE, gold, isBanned, toSink } from './econ.js';
import { sendMail } from './mail.js';
import { signal, writeLedger } from './ledger.js';
import { id, int, obj, oneOf } from './schema.js';
import { BD, ITEMS, MF, RS, ST } from './shared.js';
import type { Item, Profile } from './shared.js';
import { nameOf } from './social.js';
import { capRefusal, gateRefusal, guardView, GUARD, recordFlow, sameIp } from './guard.js';

/** the price floor (game core/marketFloor.ts) is always on; tests of other market rules, written with small prices, switch it off */
export const priceFloor = { on: true };
export const floorPrice = (kind: GoodKind, key: string, item?: { quality: number; tier: number; plus: number }) => (priceFloor.on ? MF.minPrice(kind, key, item) : 1);
export const MARKET = {
  hours: 72, maxOpen: 20, maxPrice: 100_000_000, maxQty: 1_000_000, maxTotal: 100_000_000_000, perPage: 20,
  /** new listings / orders an account may post per hour, buys / fills per hour (the per-minute command bucket is the outer fence) */
  postsPerHour: 30, tradesPerHour: 120,
  /** abuse signals (log only): the same two accounts trading this often in 7 days; a unit price this far from the median */
  pairEvery: 5, priceFar: GUARD.price.far, priceMinSamples: GUARD.price.minSamples,
} as const;
/** what the summon commands spend (profile.ts summon: `shards`) and the design's advanced-summon currency: never traded */
export const SUMMON_CURRENCY = ['shards', 'crystals'] as const;
/**
 * Every resource key of the profile (game/profile.ts Resources) and whether the market takes it:
 *   gold          no  - the price currency
 *   shards        no  - the summon currency (หินวิญญาณ; profile.ts summon spends it)
 *   crystals      no  - Soul Crystal, the premium / advanced-summon currency
 *   legacy        no  - Legacy Soul: earned from this account's own fallen knights, buys permanent account research
 *   arenaCoin     no  - arena shop currency: a ranked-PvP reward, bound to the account
 *   arenaTicket   no  - the account's arena entries
 *   expCrystals, ore, recallSeals, fateStones, bossCore, oreRare, oreStar, smithCharm   yes
 * plus every unequipped item (any slot, quality, tier, refine level), family stones and rarity stones (describe below).
 */
export const TRADABLE_RES: readonly string[] = ['expCrystals', 'ore', 'recallSeals', 'fateStones', 'bossCore', 'oreRare', 'oreStar', 'smithCharm'];
if (TRADABLE_RES.some(k => !HOLDABLE_RES.includes(k) || k === 'gold' || (SUMMON_CURRENCY as readonly string[]).includes(k))) throw new Error('TRADABLE_RES must be holdable and never the price or summon currency');
export type GoodKind = 'item' | 'res' | 'stone' | 'rstone';
export const MARKET_CATS = [...ITEMS.SLOTS, 'stone', 'rstone', 'res'] as const;
const H = 3_600_000, DAY = 86_400_000;

const RES_TH: Record<string, string> = { expCrystals: 'EXP Crystal', ore: 'แร่', recallSeals: 'Recall Seal', fateStones: 'Fate Stone', bossCore: 'แก่นจ้าวหนาม', oreRare: 'แร่โอริเดียน', oreStar: 'แร่ดาวตก', smithCharm: 'ยันต์ช่างตีเหล็ก' };

export interface Good { kind: GoodKind; key: string; cat: string; name: string; item?: Item }
/** what a good is called and filed under (server-side, from the real item / key) */
export function describe(kind: GoodKind, key: string, item?: Item): Good | undefined {
  if (kind === 'item') return item ? { kind, key: ITEMS.baseOf(item)?.id ?? item.slot, cat: item.slot, name: `${item.name}${item.plus ? ` +${item.plus}` : ''}`, item } : undefined;
  if (kind === 'res') return TRADABLE_RES.includes(key) ? { kind, key, cat: 'res', name: RES_TH[key] ?? key } : undefined;
  if (kind === 'stone') return ST.isStoneFamily(key) ? { kind, key, cat: 'stone', name: ST.stoneName(key) } : undefined;
  const r = Number(key);
  return Number.isInteger(r) && RS.isRarityStone(r) ? { kind, key: String(r), cat: 'rstone', name: RS.rarityStoneName(r) } : undefined;
}
/** the escrow spec of n units of a stackable good */
export function specOf(kind: Exclude<GoodKind, 'item'>, key: string, n: number): AssetSpec {
  return kind === 'res' ? { res: { [key]: n } } : kind === 'stone' ? { stones: { [key]: n } } : { rarityStones: { [key]: n } };
}
/** take n units of a stackable good out of a hold's assets (in place); returns the units moved */
export function splitUnits(a: Assets, kind: Exclude<GoodKind, 'item'>, key: string, n: number): Assets {
  const bag = kind === 'res' ? a.res : kind === 'stone' ? a.stones : a.rarityStones;
  const have = bag[key] ?? 0;
  if (have < n) throw new Error(`hold short of ${key}: ${have} < ${n}`);
  if (have === n) delete bag[key]; else bag[key] = have - n;
  const out = emptyAssets();
  (kind === 'res' ? out.res : kind === 'stone' ? out.stones : out.rarityStones)[key] = n;
  return out;
}
/** the price key the median signal compares within: a stack's key, or an item's base + quality */
export const priceKey = (g: Pick<Good, 'kind' | 'key' | 'item'>) => (g.kind === 'item' && g.item ? `item:${g.key}:q${g.item.quality}` : `${g.kind}:${g.key}`);

// ------------------------------------------------------------------ holds
interface HoldRow { id: string; account_id: string; assets: string; status: string }
export function heldAssets(db: DB, holdId: string): Assets {
  const h = db.prepare('SELECT id, account_id, assets, status FROM holds WHERE id = ?').get(holdId) as HoldRow | undefined;
  if (!h || h.status !== 'held') throw new Error(`hold ${holdId} is not open`);
  return JSON.parse(h.assets) as Assets;
}
export const setHeld = (db: DB, holdId: string, a: Assets) => {
  if (db.prepare("UPDATE holds SET assets = ? WHERE id = ? AND status = 'held'").run(JSON.stringify(a), holdId).changes !== 1) throw new Error(`hold ${holdId} changed`);
};
export function closeHold(db: DB, holdId: string, status: 'released' | 'transferred', to: string | null, now: number, fee?: Assets) {
  if (db.prepare("UPDATE holds SET status = ?, to_account = ?, fee = ?, settled_at = ? WHERE id = ? AND status = 'held'")
    .run(status, to, fee ? JSON.stringify(fee) : null, now, holdId).changes !== 1) throw new Error(`hold ${holdId} already settled`);
}

// ------------------------------------------------------------------ trades + abuse signals
export interface TradeIn {
  src: 'listing' | 'order'; ref: number; seller: string; buyer: string; good: Good; qty: number; unit: number; total: number; fee: number;
  sellerIp?: string | null; buyerIp?: string | null;
}
/** record a trade and the abuse signals it raises (never blocks: docs/MARKET_TH.md) */
export function recordTrade(db: DB, t: TradeIn, now: number) {
  const pk = priceKey(t.good);
  db.prepare(`INSERT INTO market_trades (ts, src, ref, seller, buyer, kind, key, pkey, name, qty, unit_price, total, fee, seller_ip, buyer_ip)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(now, t.src, t.ref, t.seller, t.buyer, t.good.kind, t.good.key, pk, t.good.name, t.qty, t.unit, t.total, t.fee, t.sellerIp ?? null, t.buyerIp ?? null);
  recordFlow(db, { kind: t.src, ref: t.ref, payer: t.buyer, payee: t.seller, gold: t.total - t.fee }, now);
  const detail = { src: t.src, ref: t.ref, seller: t.seller, buyer: t.buyer, good: t.good.name, qty: t.qty, unit: t.unit };
  // the same two accounts trading again and again (either direction, 7 days)
  const pair = (db.prepare('SELECT COUNT(*) AS n FROM market_trades WHERE ts > ? AND ((seller = ? AND buyer = ?) OR (seller = ? AND buyer = ?))')
    .get(now - 7 * DAY, t.seller, t.buyer, t.buyer, t.seller) as { n: number }).n;
  if (pair >= MARKET.pairEvery && pair % MARKET.pairEvery === 0) for (const acc of [t.seller, t.buyer]) signal(db, 'market_pair', { account: acc, detail: { ...detail, trades7d: pair } });
  // a unit price far from the recent median of the same good (hidden transfers / mispricing)
  const prices = (db.prepare('SELECT unit_price FROM market_trades WHERE pkey = ? AND ts > ? AND id < (SELECT MAX(id) FROM market_trades) ORDER BY id DESC LIMIT 50')
    .pluck().all(pk, now - 30 * DAY) as number[]).sort((a, b) => a - b);
  if (prices.length >= MARKET.priceMinSamples) {
    const med = prices[Math.floor(prices.length / 2)];
    if (t.unit >= med * MARKET.priceFar || t.unit * MARKET.priceFar <= med) for (const acc of [t.seller, t.buyer]) signal(db, 'market_price', { account: acc, detail: { ...detail, median: med, samples: prices.length, dir: t.unit >= med ? 'high' : 'low' } });
  }
  // both sides on one IP (the request's now, the listing's when posted, or where the accounts were created)
  // recorded, not refused: a household with two real players should still be able to trade (the daily caps bound it)
  if (sameIp(db, t.seller, [t.sellerIp], t.buyer, [t.buyerIp])) for (const acc of [t.seller, t.buyer]) signal(db, 'market_same_ip', { account: acc, detail });
}

// ------------------------------------------------------------------ rows
export interface ListingRow {
  id: number; seller: string; hold_id: string; kind: GoodKind; key: string; cat: string; name: string; item: string | null; qty: number; qty0: number;
  unit_price: number; created_at: number; expires_at: number; status: string; closed_at: number | null; seller_ip: string | null;
}
export interface ListingView {
  id: number; seller: string; mine: boolean; kind: GoodKind; key: string; cat: string; name: string; item: Item | null;
  qty: number; qty0: number; price: number; createdAt: number; expiresAt: number; status: string;
}
export const listingView = (db: DB, r: ListingRow, viewer: string): ListingView => ({
  id: r.id, seller: nameOf(db, r.seller), mine: r.seller === viewer, kind: r.kind, key: r.key, cat: r.cat, name: r.name, item: r.item ? JSON.parse(r.item) as Item : null,
  qty: r.qty, qty0: r.qty0, price: r.unit_price, createdAt: r.created_at, expiresAt: r.expires_at, status: r.status,
});
const listing = (db: DB, lid: number) => db.prepare('SELECT * FROM market_listings WHERE id = ?').get(lid) as ListingRow | undefined;

const no = (msg: string): Outcome => ({ ok: false, ret: { ok: false, msg } });
const yes = (msg: string, note: string, extra: Record<string, unknown> = {}): Outcome => ({ ok: true, ret: { ok: true, msg, ...extra }, note });
const fmt = (n: number) => n.toLocaleString('en-US');
const qtyTh = (g: Pick<Good, 'kind'>, n: number) => (g.kind === 'item' ? '' : ` ×${fmt(n)}`);

/** post-rate check shared by listings and orders */
export function postedLastHour(db: DB, table: 'market_listings' | 'market_orders', col: 'seller' | 'buyer', account: string, now: number) {
  return (db.prepare(`SELECT COUNT(*) AS n FROM ${table} WHERE ${col} = ? AND created_at > ?`).get(account, now - H) as { n: number }).n;
}
export function tradesLastHour(db: DB, account: string, now: number) {
  return (db.prepare('SELECT COUNT(*) AS n FROM market_trades WHERE (buyer = ? OR seller = ?) AND ts > ?').get(account, account, now - H) as { n: number }).n;
}

/** return a listing's goods to its seller by mail (expiry, the team's cancel) */
function returnListing(db: DB, r: ListingRow, status: 'expired' | 'cancelled', why: string, now: number) {
  const a = heldAssets(db, r.hold_id);
  closeHold(db, r.hold_id, 'released', null, now);
  db.prepare('UPDATE market_listings SET status = ?, closed_at = ? WHERE id = ?').run(status, now, r.id);
  const left = r.kind === 'item' ? '' : ` ×${fmt(r.qty)}`;
  sendMail(db, r.seller, { kind: 'market_returned', title: `คืนของ: ${r.name}${left}`, body: why, assets: a, ref: `listing:${r.id}` }, now);
  writeLedger(db, { account: r.seller, cmd: status === 'expired' ? 'market_expire' : 'market_cancel_admin', ok: true, ref: r.hold_id, ts: now, note: `listing #${r.id} ${r.name}${left} back by mail: ${why}` });
}

export const MARKET_COMMANDS: Record<string, CmdDef> = {
  marketSell: {
    args: obj({ kind: oneOf('item', 'res', 'stone', 'rstone'), key: id, itemId: id, qty: int(1, MARKET.maxQty), price: int(1, MARKET.maxPrice) }, ['key', 'itemId']),
    run: (p: Profile, a: { kind: GoodKind; key?: string; itemId?: string; qty: number; price: number }, x) => {
      const { db, now } = x;
      const gate = gateRefusal(db, x.account, p.stats.highestFloor, now);
      if (gate) return no(gate);
      const open = (db.prepare("SELECT COUNT(*) AS n FROM market_listings WHERE seller = ? AND status = 'open'").get(x.account) as { n: number }).n;
      if (open >= MARKET.maxOpen) return no(`ลงขายพร้อมกันได้ไม่เกิน ${MARKET.maxOpen} รายการ`);
      if (postedLastHour(db, 'market_listings', 'seller', x.account, now) >= MARKET.postsPerHour) return no('ลงขายถี่เกินไป ลองใหม่ภายหลัง');
      if (a.qty * a.price > MARKET.maxTotal) return no('ราคารวมสูงเกินไป');
      let good: Good | undefined, spec: AssetSpec;
      if (a.kind === 'item') {
        if (!a.itemId || a.qty !== 1) return no('อุปกรณ์ลงขายทีละชิ้น');
        const it = p.items.find(i => i.id === a.itemId);
        if (!it) return no('ไม่พบอุปกรณ์ชิ้นนี้');
        good = describe('item', '', it);
        spec = { items: [a.itemId] };
      } else {
        if (!a.key) return no('ไม่ได้เลือกสินค้า');
        good = describe(a.kind, a.key);
        if (!good) return no(a.kind === 'res' ? 'ทรัพยากรนี้ซื้อขายในตลาดไม่ได้' : 'ไม่รู้จักหินชนิดนี้');
        spec = specOf(a.kind, good.key, a.qty);
      }
      if (!good) return no('ไม่รู้จักสินค้า');
      const floor = floorPrice(good.kind, good.key, good.item);
      if (a.price < floor) return no(`ราคาต่ำกว่าราคาขั้นต่ำของตลาด (${fmt(floor)} Gold${good.kind === 'item' ? '' : ' ต่อชิ้น'})`);
      const t = takeAssets(p, spec);
      if (!t.ok) return no(t.error.startsWith('bound') ? `มีของที่ขายได้ไม่พอ — ${BD.BOUND_NOTE}` : t.error.startsWith('insufficient') ? 'มีของไม่พอ' : t.error.includes('equipped') ? 'ถอดอุปกรณ์ออกจากอัศวินก่อนลงขาย' : `ลงขายไม่ได้ (${t.error})`);
      const holdId = insertHold(db, x.account, 'market:listing', t.a, now);
      const item = good.kind === 'item' ? t.a.items[0] : undefined;
      const info = db.prepare(`INSERT INTO market_listings (seller, hold_id, kind, key, cat, name, item, qty, qty0, unit_price, created_at, expires_at, status, seller_ip)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'open', ?)`).run(x.account, holdId, good.kind, good.key, good.cat, good.name, item ? JSON.stringify(item) : null,
        a.qty, a.qty, a.price, now, now + MARKET.hours * H, x.ipHash ?? null);
      const lid = Number(info.lastInsertRowid);
      db.prepare('UPDATE holds SET ref = ? WHERE id = ?').run(`market:listing:${lid}`, holdId);
      return yes(`ลงขาย ${good.name}${qtyTh(good, a.qty)} แล้ว ราคา ${fmt(a.price)} Gold${good.kind === 'item' ? '' : ' ต่อชิ้น'} • หมดเวลาใน ${MARKET.hours} ชม.`,
        `market sell #${lid} ${good.kind}:${good.key} ${good.name} x${a.qty} @${a.price} hold=${holdId}`, { listing: lid });
    },
  },
  marketBuy: {
    args: obj({ id: int(1, Number.MAX_SAFE_INTEGER), qty: int(1, MARKET.maxQty) }),
    run: (p: Profile, a: { id: number; qty: number }, x) => {
      const { db, now } = x;
      const r = listing(db, a.id);
      if (!r || r.status !== 'open') return no('สินค้านี้ขายไปแล้วหรือถูกยกเลิก');
      if (now >= r.expires_at) return no('ประกาศนี้หมดเวลาแล้ว');
      if (r.seller === x.account) return no('ซื้อของตัวเองไม่ได้');
      if (isBanned(db, r.seller)) return no('ผู้ขายถูกระงับบัญชี ซื้อไม่ได้');
      if (r.kind === 'item' && a.qty !== 1) return no('อุปกรณ์ซื้อทีละชิ้น');
      if (a.qty > r.qty) return no(`เหลือเพียง ${fmt(r.qty)} ชิ้น`);
      if (tradesLastHour(db, x.account, now) >= MARKET.tradesPerHour) return no('ซื้อขายถี่เกินไป ลองใหม่ภายหลัง');
      const gate = gateRefusal(db, x.account, p.stats.highestFloor, now);
      if (gate) return no(gate);
      const total = a.qty * r.unit_price;
      if (p.res.gold < total) return no(`Gold ไม่พอ (ต้องใช้ ${fmt(total)})`);
      const cap = capRefusal(db, { payer: x.account, payee: r.seller, gold: total - feeOf(total), now, meIs: 'payer' });
      if (cap) return no(cap);
      const held = heldAssets(db, r.hold_id);
      const moved = r.kind === 'item' ? held : splitUnits(held, r.kind, r.key, a.qty);
      const left = r.qty - a.qty;
      if (db.prepare("UPDATE market_listings SET qty = ?, status = ?, closed_at = ? WHERE id = ? AND status = 'open' AND qty = ?")
        .run(left, left ? 'open' : 'sold', left ? null : now, r.id, r.qty).changes !== 1) return no('สินค้านี้เพิ่งถูกซื้อไป ลองใหม่');
      p.res.gold -= total;
      const fee = feeOf(total), net = total - fee;
      if (left) setHeld(db, r.hold_id, held); else closeHold(db, r.hold_id, 'transferred', x.account, now, gold(fee));
      const good: Good = { kind: r.kind, key: r.key, cat: r.cat, name: r.name, item: r.item ? JSON.parse(r.item) as Item : undefined };
      const q = qtyTh(good, a.qty);
      sendMail(db, x.account, { kind: 'market_bought', title: `ซื้อสำเร็จ: ${r.name}${q}`, body: `จ่าย ${fmt(total)} Gold ให้ ${nameOf(db, r.seller)}`, assets: moved, ref: `listing:${r.id}` }, now);
      sendMail(db, r.seller, { kind: 'market_sold', title: `ขายได้: ${r.name}${q}`, body: `${nameOf(db, x.account)} ซื้อในราคา ${fmt(total)} Gold − ค่าธรรมเนียมตลาด ${Math.round(FEE.pct * 100)}% (${fmt(fee)}) = ${fmt(net)} Gold${left ? ` • เหลือในตลาดอีก ${fmt(left)} ชิ้น` : ''}`, assets: gold(net), ref: `listing:${r.id}` }, now);
      toSink(db, 'market_fee', gold(fee));
      recordTrade(db, { src: 'listing', ref: r.id, seller: r.seller, buyer: x.account, good, qty: a.qty, unit: r.unit_price, total, fee, sellerIp: r.seller_ip, buyerIp: x.ipHash }, now);
      writeLedger(db, { account: r.seller, cmd: 'market_sold', ok: true, ref: r.hold_id, ts: now, note: `listing #${r.id} ${r.name} x${a.qty} to ${x.account} total=${total} fee=${fee} net=${net} by mail` });
      return yes(`ซื้อ ${r.name}${q} แล้ว (${fmt(total)} Gold) — ของอยู่ในกล่องจดหมาย`, `market buy #${r.id} ${r.kind}:${r.key} ${r.name} x${a.qty} @${r.unit_price} total=${total} fee=${fee} seller=${r.seller}`);
    },
  },
  marketCancel: {
    args: obj({ id: int(1, Number.MAX_SAFE_INTEGER) }),
    run: (p: Profile, a: { id: number }, x) => {
      const { db, now } = x;
      const r = listing(db, a.id);
      if (!r || r.seller !== x.account) return no('ไม่พบประกาศขายของคุณ');
      if (r.status !== 'open') return no('ประกาศนี้ปิดไปแล้ว');
      const held = heldAssets(db, r.hold_id);
      if (db.prepare("UPDATE market_listings SET status = 'cancelled', closed_at = ? WHERE id = ? AND status = 'open'").run(now, r.id).changes !== 1) return no('ประกาศนี้ปิดไปแล้ว');
      closeHold(db, r.hold_id, 'released', null, now);
      credit(p, held);
      return yes(`ยกเลิกการขาย ${r.name} แล้ว — ของกลับเข้าคลัง`, `market cancel #${r.id} ${r.name} x${r.qty} back to profile`);
    },
  },
};

// ------------------------------------------------------------------ housekeeping + the team's tools
export function marketHousekeeping(db: DB, now: number): number {
  return db.transaction(() => {
    const rows = db.prepare("SELECT * FROM market_listings WHERE status = 'open' AND expires_at <= ? LIMIT 500").all(now) as ListingRow[];
    for (const r of rows) returnListing(db, r, 'expired', `ประกาศขายครบ ${MARKET.hours} ชม. แล้วยังขายไม่หมด — ของที่เหลือคืนให้คุณ`, now);
    return rows.length;
  })();
}
export function adminCancelListing(db: DB, lid: number, reason: string, now = Date.now()) {
  return db.transaction(() => {
    const r = listing(db, lid);
    if (!r) throw new Error('no such listing');
    if (r.status !== 'open') throw new Error(`listing is ${r.status}`);
    returnListing(db, r, 'cancelled', `ทีมงานยกเลิกประกาศนี้${reason ? `: ${reason}` : ''} — ของคืนให้คุณ`, now);
    return { id: lid, cancelled: true };
  })();
}

// ------------------------------------------------------------------ routes (reads)
export const marketInfo = () => ({ floor: { res: { ...MF.RES_FLOOR }, stone: MF.FAMILY_STONE_FLOOR, rstone: { ...MF.RARITY_STONE_FLOOR } }, fee: { ...FEE }, maxOpen: MARKET.maxOpen, hours: MARKET.hours, maxPrice: MARKET.maxPrice, tradableRes: [...TRADABLE_RES] });
const CAT_RE = new RegExp(`^(${MARKET_CATS.join('|')})$`);
export function boardWhere(q: { cat?: string; q?: string }, now: number): { where: string; args: unknown[] } {
  const where = ["l.status = 'open'", 'l.expires_at > ?', 'a.banned = 0'];
  const args: unknown[] = [now];
  if (q.cat && CAT_RE.test(q.cat)) { where.push('l.cat = ?'); args.push(q.cat); }
  const term = (q.q ?? '').normalize('NFC').trim().slice(0, 40);
  if (term) { where.push("l.name LIKE ? ESCAPE '\\'"); args.push(`%${term.replace(/[\\%_]/g, c => '\\' + c)}%`); }
  return { where: where.join(' AND '), args };
}
const boardQuery = {
  type: 'object', additionalProperties: false, properties: {
    cat: { type: 'string', maxLength: 10 }, q: { type: 'string', maxLength: 60 }, sort: { type: 'string', enum: ['price', 'new'] }, page: { type: 'integer', minimum: 0, maximum: 500 },
  },
};
export function registerMarket(app: FastifyInstance, db: DB, housekeeping: (now: number) => void) {
  const noProfile = { error: 'no_profile', message: 'ตลาดใช้ได้กับบัญชีที่เล่นออนไลน์บนเซิร์ฟเวอร์เท่านั้น' };
  const qHas = db.prepare('SELECT 1 FROM profiles WHERE account_id = ?');
  app.get('/api/v1/market/listings', { preHandler: app.requireAccount, schema: { querystring: boardQuery } }, async (req, reply) => {
    const me = req.account!.id;
    reply.header('cache-control', 'no-store');
    if (!qHas.get(me)) return reply.code(409).send(noProfile);
    const now = Date.now();
    housekeeping(now);
    const q = req.query as { cat?: string; q?: string; sort?: 'price' | 'new'; page?: number };
    const { where, args } = boardWhere(q, now);
    const page = q.page ?? 0;
    const total = (db.prepare(`SELECT COUNT(*) AS n FROM market_listings l JOIN accounts a ON a.id = l.seller WHERE ${where}`).get(...args) as { n: number }).n;
    const order = q.sort === 'new' ? 'l.id DESC' : 'l.unit_price ASC, l.id ASC';
    const rows = db.prepare(`SELECT l.* FROM market_listings l JOIN accounts a ON a.id = l.seller WHERE ${where} ORDER BY ${order} LIMIT ? OFFSET ?`)
      .all(...args, MARKET.perPage, page * MARKET.perPage) as ListingRow[];
    return { rows: rows.map(r => listingView(db, r, me)), total, page, per: MARKET.perPage, info: marketInfo(), guard: guardView(db, me, floorOf(db, me), now) };
  });
  /** ของฉัน: my open listings (+ the last few closed), my open buy orders, my recent trades */
  app.get('/api/v1/market/mine', { preHandler: app.requireAccount }, async (req, reply) => {
    const me = req.account!.id;
    reply.header('cache-control', 'no-store');
    if (!qHas.get(me)) return reply.code(409).send(noProfile);
    const now = Date.now();
    housekeeping(now);
    const listings = db.prepare("SELECT * FROM market_listings WHERE seller = ? AND (status = 'open' OR closed_at > ?) ORDER BY (status = 'open') DESC, id DESC LIMIT 40")
      .all(me, now - 3 * DAY) as ListingRow[];
    const trades = (db.prepare('SELECT ts, seller, name, qty, unit_price, total, fee FROM market_trades WHERE seller = ? OR buyer = ? ORDER BY id DESC LIMIT 20').all(me, me) as
      { ts: number; seller: string; name: string; qty: number; unit_price: number; total: number; fee: number }[])
      .map(t => ({ ts: t.ts, side: t.seller === me ? 'sold' : 'bought', name: t.name, qty: t.qty, price: t.unit_price, total: t.total, fee: t.seller === me ? t.fee : 0 }));
    return { listings: listings.map(r => listingView(db, r, me)), orders: mineOrders(db, me, now), trades, info: marketInfo(), guard: guardView(db, me, floorOf(db, me), now) };
  });
}
export const floorOf = (db: DB, acc: string) => (db.prepare('SELECT highest_floor FROM profiles WHERE account_id = ?').pluck().get(acc) as number | undefined) ?? 0;
/** filled in by the buy orders (src/market.ts orders section) */
let mineOrders: (db: DB, me: string, now: number) => unknown[] = () => [];
export const setMineOrders = (fn: typeof mineOrders) => { mineOrders = fn; };
