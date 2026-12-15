/**
 * ร้านค้า: the orders ledger, the monthly pass, the starter pack, the Battle Pass premium, the rarity-stone pack and the camp slots (migration 19;
 * the catalogue is game/src/core/shop.ts; the Battle Pass itself is src/pass.ts, migration 21).
 *
 * NO REAL MONEY MOVES HERE and no payment provider is connected. The only way an order is completed today is an admin
 * test grant (provider 'test'). The design does not assume which provider the owner will use: a provider is an adapter
 * that turns whatever it sends into one `Verified` record, and everything after that is `completeOrder`.
 *
 *   order life        created -> paid -> granted            (-> refunded by an admin)
 *                     created -> cancelled   created/paid -> failed (paid but could not be granted: needs a refund)
 *   completeOrder     the ONE function that turns a verified payment into goods. Idempotent: an order is granted at
 *                     most once (status guard + shop_grants PRIMARY KEY), and one (provider, reference) completes at
 *                     most one order (UNIQUE index). Replays, double calls and a second order with the same reference
 *                     are answered, never granted twice.
 *   grants            go through the profile and the resource ledger: one ledger row per grant with a note naming the
 *                     order, the balances before / after in the row, and the faucet book 'shop_order'.
 *   refund            an admin marks the order refunded and the entitlement ends. Resources already granted are NOT
 *                     taken back (they may be spent); nothing is ever driven negative.
 *   daily pass claim  command shopClaim: once per game day (06:00 Thai), through the engine, ledgered with the order.
 *
 * Commands (a player's own profile): shopOrder (place an order), shopClaim (today's pass reward).
 * Reads: GET /api/v1/shop. Admin (src/adminApi.ts, requireAdmin): list orders, complete a TEST order, refund, cancel.
 * There is deliberately NO route that completes an order without admin auth; see the marked place below for where a
 * provider's webhook would call completeOrder.
 */
import type { FastifyInstance } from 'fastify';
import type { DB } from './db.js';
import type { CmdDef, Outcome } from './commands.js';
import { emptyAssets, fromFaucet } from './econ.js';
import { signal, snap, writeLedger } from './ledger.js';
import { none, obj, oneOf } from './schema.js';
import { SHOP, BD, RS, PS, P } from './shared.js';
import { grantPremium, premiumRow, resyncProfile, revokePremium, syncPass } from './pass.js';
import type { Profile } from './shared.js';
import { loadRow, normalise, saveProfile } from './store.js';

const HOUR = 3_600_000;

/** orders one account may start per hour (a double click re-uses the open order and does not count) */
export const SHOP_LIMITS = { ordersPerHour: 5 } as const;

export type OrderStatus = 'created' | 'paid' | 'granted' | 'refunded' | 'cancelled' | 'failed';
export interface OrderRow {
  id: number; account_id: string; product_id: string; price: number; currency: string; status: OrderStatus; provider: string;
  provider_ref: string | null; created_at: number; updated_at: number; paid_at: number | null; granted_at: number | null;
  refunded_at: number | null; closed_at: number | null; marked_by: string | null; note: string | null; contents: string | null;
}
interface EntRow { account_id: string; product_id: string; start_at: number; end_at: number; last_claim_day: number; order_id: number; revoked_at: number | null; updated_at: number }

// ------------------------------------------------------------------ providers
/** what any provider adapter must hand to completeOrder once it has checked a payment report */
export interface Verified {
  /** the provider's own id of the payment: unique per provider, completes at most one order */
  reference: string;
  productId: string;
  accountId: string;
  /** what was paid, in whole units of `currency` (must equal the order's price) */
  amount: number;
  currency: string;
  /** the order this payment is for, when the provider carries it (a real checkout should: put the order id in the
   *  provider's client-reference / metadata field). Without it the account's single open order for the product is used */
  orderId?: number;
}
export interface Rejected { reject: string }
export interface VerifyCtx { db: DB; /** set by an admin-authenticated route only */ adminId?: string }
export interface ProviderAdapter {
  id: string;
  /** check a provider report (signature, status, amount) and map it to a Verified record, or reject it */
  verify(payload: unknown, ctx: VerifyCtx): Verified | Rejected;
}

/**
 * The test provider: admin only, for trying the shop before a real provider exists. The "payload" is { orderId }; the
 * reference is made from the order id, so completing the same order twice is the same payment.
 */
export const testProvider: ProviderAdapter = {
  id: 'test',
  verify(payload, ctx) {
    if (!ctx.adminId) return { reject: 'admin only' };
    const id = (payload as { orderId?: unknown } | null)?.orderId;
    if (typeof id !== 'number' || !Number.isInteger(id)) return { reject: 'orderId required' };
    const o = orderById(ctx.db, id);
    if (!o) return { reject: 'no such order' };
    if (o.provider !== 'test') return { reject: 'not a test order' };
    return { reference: `test-order-${o.id}`, productId: o.product_id, accountId: o.account_id, amount: o.price, currency: o.currency, orderId: o.id };
  },
};
export const SHOP_PROVIDERS: Record<string, ProviderAdapter> = { test: testProvider };
/** the provider a new order is made for: 'test' until a real one is connected (then: from configuration, by name) */
export const ACTIVE_PROVIDER = 'test';

// ------------------------------------------------------------------ small readers
export const orderById = (db: DB, id: number) => db.prepare('SELECT * FROM shop_orders WHERE id = ?').get(id) as OrderRow | undefined;
const entOf = (db: DB, account: string, product: string) =>
  db.prepare('SELECT * FROM shop_entitlements WHERE account_id = ? AND product_id = ?').get(account, product) as EntRow | undefined;
const passState = (e: EntRow | undefined): SHOP.PassState | undefined => (e ? { startAt: e.start_at, endAt: e.end_at, lastClaimDay: e.last_claim_day } : undefined);
/** camp_slots purchases already made (a refunded one still counts: the rung is not given back, the slots are not taken back) */
export const campBought = (db: DB, account: string): number =>
  (db.prepare("SELECT COUNT(*) AS n FROM shop_orders WHERE account_id = ? AND product_id = 'camp_slots' AND status IN ('granted', 'refunded')").get(account) as { n: number }).n;
/** the permanent camp slots an account holds, read from its stored profile (0 when it has none yet) */
export function campExtraOfAccount(db: DB, account: string): number {
  const row = loadRow(db, account);
  return row ? P.campExtraOf(JSON.parse(row.data) as Profile) : 0;
}
/** the account's camp is the collector's (180): read from the stored profile */
export function campIsFull(db: DB, account: string): boolean {
  const row = loadRow(db, account);
  return !!row && !!(JSON.parse(row.data) as Profile).campFull;
}
/** baht already paid for camp_slots orders that are granted and not refunded (the collector pack's discount) */
export const campSpent = (db: DB, account: string): number =>
  (db.prepare("SELECT COALESCE(SUM(price), 0) AS n FROM shop_orders WHERE account_id = ? AND product_id = 'camp_slots' AND status = 'granted'").get(account) as { n: number }).n;
/**
 * The next camp_slots purchase of an account: its price from the ladder, or why there is none. The ceiling is the account's
 * campExtra (bought + starter pack + Battle Pass), so a free slot also shortens the ladder.
 */
export function campOffer(db: DB, account: string): { price: number; bought: number; extra: number } | { why: string; bought: number; extra: number } {
  const bought = campBought(db, account), extra = campExtraOfAccount(db, account);
  if (campIsFull(db, account)) return { why: `ค่ายอยู่ที่ ${SHOP.CAMP.fullCap} ช่องสูงสุดแล้ว (ค่ายนักสะสม) — ซื้อช่องเพิ่มไม่ได้`, bought, extra };
  if (extra + SHOP.CAMP.step > SHOP.CAMP.extraMax) return { why: `ช่องค่ายที่ซื้อ/ได้รับครบ ${SHOP.CAMP.extraMax} ช่องแล้ว (ค่ายรับได้สูงสุด ${SHOP.CAMP.hardMax} คน) — ซื้อเพิ่มไม่ได้`, bought, extra };
  const price = SHOP.campSlotPrice(bought);
  if (price === undefined) return { why: 'ซื้อช่องค่ายครบจำนวนครั้งที่ร้านกำหนดแล้ว', bought, extra };
  return { price, bought, extra };
}
/**
 * Make `p.campPassUntil` say what the entitlement table says (in memory only; the caller decides whether to save).
 * The engine calls it after every normalise, so a pass bought before this field existed, or changed by a refund, is
 * always right in the profile the game functions see.
 */
export function mirrorCampPass(p: Profile, db: DB, account: string, now: number): void {
  const ent = entOf(db, account, 'monthly_pass');
  const until = ent && ent.end_at > now ? ent.end_at : undefined;
  if (p.campPassUntil === until) return;
  if (until === undefined) delete p.campPassUntil; else p.campPassUntil = until;
}
/** copy the monthly pass's end into the stored profile (the camp lends +10 slots while it runs); saves only when it differs */
export function syncCampPass(db: DB, account: string, now: number): void {
  const row = loadRow(db, account);
  if (!row) return;
  const p = JSON.parse(row.data) as Profile;
  normalise(p, now);
  const before = JSON.stringify(p);
  mirrorCampPass(p, db, account, now);
  if (JSON.stringify(p) !== before) saveProfile(db, account, row.rev, p, now);
}
/** a Google identity is attached (a guest account is tied to one browser and can be lost) */
export const isLinked = (db: DB, account: string) => !!db.prepare("SELECT 1 FROM identities WHERE account_id = ? AND provider = 'google'").get(account);
export const isAdminAccount = (db: DB, account: string) => !!db.prepare('SELECT 1 FROM accounts WHERE id = ? AND is_admin = 1').get(account);

export interface OrderView {
  id: number; product: string; price: number; currency: string; status: OrderStatus; provider: string; test: boolean;
  createdAt: number; paidAt: number | null; grantedAt: number | null; refundedAt: number | null;
}
export const orderView = (o: OrderRow): OrderView => ({
  id: o.id, product: o.product_id, price: o.price, currency: o.currency, status: o.status, provider: o.provider, test: o.provider === 'test',
  createdAt: o.created_at, paidAt: o.paid_at, grantedAt: o.granted_at, refundedAt: o.refunded_at,
});

const bundleAssets = (b: Record<string, number>) => ({ ...emptyAssets(), res: { ...b } });
const cleanBundle = (b: SHOP.Bundle): Record<string, number> => Object.fromEntries(Object.entries(b).filter(([, n]) => (n ?? 0) > 0)) as Record<string, number>;

/** add a bundle to a profile's resources; only the shop's own resource keys, whole positive amounts, never a subtraction */
function creditBundle(p: Profile, b: Partial<Record<string, number>>) {
  const res = p.res as unknown as Record<string, number>;
  for (const [k, n] of Object.entries(b)) {
    if (!(SHOP.SHOP_RES as readonly string[]).includes(k) || !Number.isInteger(n) || (n as number) <= 0) throw new Error(`shop: bad grant ${k}=${n}`);
    res[k] = (res[k] ?? 0) + (n as number);
    // bought goods are account-bound: usable as normal, never sellable on the player market (game/bound.ts; gold is never bound)
    BD.addBound(p, 'res', k, n as number);
  }
}

// ------------------------------------------------------------------ season-limited products
const dayOf = (ms: number) => SHOP.shopDay(ms);
const seasonOf = (ms: number) => SHOP.shopSeasonOfDay(dayOf(ms));
/**
 * Why a season-limited product cannot be bought at `now` (undefined = it can):
 *  - battle_pass (premium of the Battle Pass): one per account per 28-day arena season, and not when fewer than
 *    SHOP.PASS_BUY_MIN_DAYS game days of the season remain counting today (it would buy almost nothing). A refund does NOT free the
 *    season again (the purchase stays used, as a refunded starter pack does).
 *  - stone_pack: one per account per season, by the day of the last purchase; a refund does not free it either.
 */
export function seasonBlock(db: DB, account: string, product: SHOP.Product, ent: EntRow | undefined, now: number): string | undefined {
  if (product.limit !== 'season') return undefined;
  const season = seasonOf(now);
  if (product.kind === 'season') {
    if (premiumRow(db, account, season)) return `มี${product.th}ของฤดูกาลนี้แล้ว (ซื้อได้ 1 ครั้งต่อฤดูกาล)`;
    const left = PS.passDaysLeft(season, dayOf(now));
    if (left < SHOP.PASS_BUY_MIN_DAYS) return `ฤดูกาลนี้เหลืออีก ${left} วัน — ซื้อ${product.th}ไม่ได้เมื่อเหลือไม่ถึง ${SHOP.PASS_BUY_MIN_DAYS} วัน (รอฤดูกาลหน้า)`;
    return undefined;
  }
  if (ent && seasonOf(ent.start_at) === season) return `${product.th}ซื้อได้ 1 ครั้งต่อฤดูกาล (28 วัน) — ฤดูกาลนี้ซื้อไปแล้ว ซื้อใหม่ได้ฤดูกาลหน้า`;
  return undefined;
}

// ------------------------------------------------------------------ placing an order
export type OrderResult = { ok: true; order: OrderView; reused: boolean; msg: string } | { ok: false; msg: string; needLink?: boolean };

/**
 * A player starts an order (nothing is paid or granted). Refused: a guest (no Google), the shop closed to players
 * (admins always may, for test orders), a once-only pack already owned, a pass whose stack is full, too many orders.
 * The existing open order for the same product is returned instead of making a second one.
 *
 * The new-account guard of the player market (guard.ts: 24 h, floor 10, 20 fights) is NOT applied: it exists to stop
 * accounts feeding value to each other, and a purchase moves nothing between players. It would also lock the new
 * player out of the starter pack, which is made for them. What the market does with what a purchase grants stays under
 * the market's own guard.
 */
export function createOrder(db: DB, o: { account: string; productId: string; now: number; open: boolean }): OrderResult {
  const product = SHOP.productOf(o.productId);
  if (!product || !SHOP.contentsOk(product)) return { ok: false, msg: 'ไม่พบสินค้านี้' };
  const admin = isAdminAccount(db, o.account);
  if (!o.open && !admin) return { ok: false, msg: 'ร้านค้ายังไม่เปิดให้ซื้อ — เร็ว ๆ นี้' };
  if (!isLinked(db, o.account)) {
    return { ok: false, needLink: true, msg: 'ต้องเข้าสู่ระบบด้วย Google ก่อนซื้อ — บัญชีผู้เยี่ยมชมผูกกับเบราว์เซอร์เครื่องเดียวและอาจหายได้ ของที่ซื้อจะหายไปด้วย กดป้ายบัญชีผู้เล่นมุมบนเพื่อผูก Google ก่อน' };
  }
  const ent = entOf(db, o.account, product.id);
  if (product.limit === 'once' && ent) return { ok: false, msg: `${product.th}ซื้อได้ครั้งเดียวต่อบัญชี — คุณมีแล้ว` };
  const seasonWhy = seasonBlock(db, o.account, product, ent, o.now);
  if (seasonWhy) return { ok: false, msg: seasonWhy };
  if (product.kind === 'pass' && !SHOP.passCanStack(passState(ent), product, o.now)) {
    return { ok: false, msg: `บัตรสะสมได้สูงสุด ${product.maxDays} วัน — ซื้อเพิ่มได้เมื่อเหลือไม่เกิน ${(product.maxDays ?? 0) - (product.days ?? 0)} วัน` };
  }
  return db.transaction((): OrderResult => {
    // the camp slots' price depends on how many were bought already (SHOP.CAMP.ladder); every other product has one price
    let price = product.price;
    if (product.kind === 'slots') {
      const offer = campOffer(db, o.account);
      if ('why' in offer) return { ok: false, msg: offer.why };
      price = offer.price;
    } else if (product.id === 'camp_collector') {
      if (campIsFull(db, o.account)) return { ok: false, msg: 'ค่ายอยู่ที่ช่องสูงสุดแล้ว — คุณมีค่ายนักสะสมแล้ว' };
      price = SHOP.collectorPrice(campSpent(db, o.account));
    }
    const open = db.prepare("SELECT * FROM shop_orders WHERE account_id = ? AND product_id = ? AND status = 'created' ORDER BY id DESC LIMIT 1").get(o.account, product.id) as OrderRow | undefined;
    if (open && open.price === price && open.currency === product.currency) {
      return { ok: true, reused: true, order: orderView(open), msg: 'มีรายการสั่งซื้อที่ยังไม่ชำระอยู่แล้ว' };
    }
    const recent = (db.prepare('SELECT COUNT(*) AS n FROM shop_orders WHERE account_id = ? AND created_at > ?').get(o.account, o.now - HOUR) as { n: number }).n;
    if (recent >= SHOP_LIMITS.ordersPerHour) return { ok: false, msg: `สั่งซื้อได้ไม่เกิน ${SHOP_LIMITS.ordersPerHour} รายการต่อชั่วโมง ลองใหม่ภายหลัง` };
    // an old open order at a price that is no longer the catalogue's: closed, a fresh one made
    if (open) db.prepare("UPDATE shop_orders SET status = 'cancelled', closed_at = ?, updated_at = ?, marked_by = 'system', note = 'price changed' WHERE id = ? AND status = 'created'").run(o.now, o.now, open.id);
    const r = db.prepare(`INSERT INTO shop_orders (account_id, product_id, price, currency, status, provider, created_at, updated_at, marked_by)
      VALUES (?, ?, ?, ?, 'created', ?, ?, ?, 'player')`).run(o.account, product.id, price, product.currency, ACTIVE_PROVIDER, o.now, o.now);
    return { ok: true, reused: false, order: orderView(orderById(db, Number(r.lastInsertRowid))!), msg: 'สร้างรายการสั่งซื้อแล้ว' };
  })();
}

// ------------------------------------------------------------------ completing an order
export interface CompleteResult {
  /** the payment is accounted for and the order is settled (granted, or refunded earlier); false = nothing was granted */
  ok: boolean;
  /** this reference had already completed this order: nothing was done again */
  already: boolean;
  status?: OrderStatus;
  order?: OrderView;
  error?: string;
}
const refuse = (error: string): CompleteResult => ({ ok: false, already: false, error });

/**
 * THE ONE PLACE a payment becomes goods. Called by the admin test route today; a real provider's webhook route calls
 * it too (see the marked place in registerShop). `v` must come from a ProviderAdapter.verify, never from raw input.
 *
 * Everything below runs in one SQLite transaction, so a crash leaves the order unpaid and ungranted, and two callers
 * can never both grant it.
 */
export function completeOrder(db: DB, v: Verified, o: { provider: string; by: string; now?: number }): CompleteResult {
  const now = o.now ?? Date.now();
  try {
    return db.transaction((): CompleteResult => {
      const byRef = db.prepare('SELECT * FROM shop_orders WHERE provider = ? AND provider_ref = ?').get(o.provider, v.reference) as OrderRow | undefined;
      let order: OrderRow | undefined;
      if (v.orderId !== undefined) order = orderById(db, v.orderId);
      else if (byRef) order = byRef;
      else order = db.prepare("SELECT * FROM shop_orders WHERE account_id = ? AND product_id = ? AND provider = ? AND status = 'created' ORDER BY id DESC LIMIT 1").get(v.accountId, v.productId, o.provider) as OrderRow | undefined;
      const bad = (why: string): CompleteResult => {
        signal(db, 'shop_reject', { account: v.accountId, detail: { why, provider: o.provider, ref: v.reference, order: v.orderId ?? order?.id } });
        return refuse(why);
      };
      if (!order) return refuse('no matching order');
      // the reference belongs to a different order: a reference completes at most one order
      if (byRef && byRef.id !== order.id) return bad(`reference already used by order #${byRef.id}`);
      if (order.account_id !== v.accountId || order.product_id !== v.productId || order.provider !== o.provider) return bad('payment does not match the order');
      if (order.price !== v.amount || order.currency !== v.currency) return bad('amount or currency does not match the order');
      const product = SHOP.productOf(order.product_id);
      if (!product || !SHOP.contentsOk(product)) return bad('unknown product');

      // a replay of a payment that already completed this order: answer, do nothing
      if (order.provider_ref === v.reference && order.status !== 'created' && order.status !== 'paid') {
        return { ok: order.status === 'granted' || order.status === 'refunded', already: true, status: order.status, order: orderView(order) };
      }
      if (order.status !== 'created' && order.status !== 'paid') return bad(`order is ${order.status}`);
      if (order.provider_ref && order.provider_ref !== v.reference) return bad('order already paid with another reference');

      const paid = db.prepare("UPDATE shop_orders SET status = 'paid', provider_ref = ?, paid_at = COALESCE(paid_at, ?), updated_at = ?, marked_by = ? WHERE id = ? AND status IN ('created', 'paid')")
        .run(v.reference, now, now, o.by, order.id);
      if (paid.changes !== 1) return bad('order changed');

      const g = grantOrder(db, order, product, o, v.reference, now);
      const fresh = orderById(db, order.id)!;
      if (!g.ok) return { ok: false, already: false, status: fresh.status, order: orderView(fresh), error: g.error };
      return { ok: true, already: false, status: fresh.status, order: orderView(fresh) };
    })();
  } catch (e) {
    // the UNIQUE index on (provider, provider_ref) is the last line of defence against the same reference twice
    if ((e as { code?: string }).code === 'SQLITE_CONSTRAINT_UNIQUE') return refuse('reference already used');
    throw e;
  }
}

/** inside completeOrder's transaction: put the goods in the profile, record everything, mark the order granted (or failed) */
function grantOrder(db: DB, order: OrderRow, product: SHOP.Product, o: { provider: string; by: string }, reference: string, now: number): { ok: true } | { ok: false; error: string } {
  const fail = (why: string) => {
    db.prepare("UPDATE shop_orders SET status = 'failed', closed_at = ?, updated_at = ?, note = ?, marked_by = ? WHERE id = ?").run(now, now, `paid but not granted: ${why} — needs a refund`, o.by, order.id);
    return { ok: false as const, error: `ชำระแล้วแต่มอบของไม่ได้ (${why}) — ต้องคืนเงิน` };
  };
  const ent = entOf(db, order.account_id, product.id);
  if (product.limit === 'once' && ent) return fail('already owned');
  const seasonWhy = seasonBlock(db, order.account_id, product, ent, now);
  if (seasonWhy) return fail(product.kind === 'season' ? 'season premium already owned or too late in the season' : 'already bought this season');
  if (product.kind === 'pass' && !SHOP.passCanStack(passState(ent), product, now)) return fail('pass stack is full');
  const row = loadRow(db, order.account_id);
  if (!row) return fail('no online profile');
  const p = JSON.parse(row.data) as Profile;
  normalise(p, now);
  // the camp slots product: refused (paid but not granted: a refund) when the permanent ceiling would be passed
  if (product.kind === 'slots' && (p.campFull || P.campExtraOf(p) + (product.campSlots ?? 0) > SHOP.CAMP.extraMax)) return fail('camp slots ceiling reached');
  if (product.campFull && p.campFull) return fail('camp already at the maximum');
  const before = snap(p);
  const bundle = cleanBundle(product.grant);
  creditBundle(p, bundle);
  // permanent camp slots (camp_slots, starter_pack): the one function that raises them, so the ceiling is never passed
  const slots = product.campSlots ? P.addCampSlots(p, product.campSlots) : 0;
  // the collector pack: the camp becomes 180 slots (the one writer of campFull)
  const full = product.campFull ? P.grantCampFull(p) : false;
  // the monthly pass: the profile learns when it ends (the camp lends +10 slots until then); the entitlement row below is the truth
  const passEnd = product.kind === 'pass' ? SHOP.passExtend(passState(ent), product, now) : undefined;
  if (passEnd !== undefined) p.campPassUntil = passEnd;
  // the rarity-stone pack: ordinary rarity stones, account-bound (game/bound.ts), booked in the faucet like the resources
  const stones: Record<string, number> = {};
  for (const [r, n] of Object.entries(product.rarityStones ?? {})) {
    if (!RS.isRarityStone(Number(r)) || !Number.isInteger(n) || (n as number) <= 0) throw new Error(`shop: bad rarity stone ${r}=${n}`);
    RS.addRarityStones(p, Number(r), n as number);
    BD.addBound(p, 'rarityStones', Number(r), n as number);
    stones[r] = n as number;
  }
  // the Battle Pass premium: a row in pass_premium for THIS season; the profile's pass part is settled from the tables
  if (product.kind === 'season') {
    if (!grantPremium(db, order.account_id, seasonOf(now), order.id, now)) return fail('season premium already owned');
    syncPass(p, db, order.account_id, now);
  }
  const rev = saveProfile(db, order.account_id, row.rev, p, now);

  if (product.limit === 'season') {
    // one row per product: start_at says which season it was last bought in (seasonBlock reads it)
    db.prepare(`INSERT INTO shop_entitlements (account_id, product_id, start_at, end_at, last_claim_day, order_id, revoked_at, updated_at) VALUES (?, ?, ?, ?, 0, ?, NULL, ?)
      ON CONFLICT (account_id, product_id) DO UPDATE SET start_at = ?, end_at = ?, order_id = ?, revoked_at = NULL, updated_at = ?`)
      .run(order.account_id, product.id, now, product.kind === 'season' ? PS.passSeasonEnd(seasonOf(now)) : 0, order.id, now, now, product.kind === 'season' ? PS.passSeasonEnd(seasonOf(now)) : 0, order.id, now);
  } else if (product.kind === 'slots') {
    // no entitlement row: every purchase is its own order (counted from shop_orders for the price ladder)
  } else if (product.kind === 'pass') {
    const end = SHOP.passExtend(passState(ent), product, now);
    const active = ent && ent.end_at > now;
    db.prepare(`INSERT INTO shop_entitlements (account_id, product_id, start_at, end_at, last_claim_day, order_id, revoked_at, updated_at) VALUES (?, ?, ?, ?, 0, ?, NULL, ?)
      ON CONFLICT (account_id, product_id) DO UPDATE SET start_at = ?, end_at = ?, order_id = ?, revoked_at = NULL, updated_at = ?`)
      .run(order.account_id, product.id, now, end, order.id, now, active ? ent!.start_at : now, end, order.id, now);
  } else {
    db.prepare('INSERT INTO shop_entitlements (account_id, product_id, start_at, end_at, last_claim_day, order_id, updated_at) VALUES (?, ?, ?, 0, 0, ?, ?)')
      .run(order.account_id, product.id, now, order.id, now);
  }
  db.prepare('INSERT INTO shop_grants (order_id, account_id, ts) VALUES (?, ?, ?)').run(order.id, order.account_id, now);
  fromFaucet(db, 'shop_order', { ...bundleAssets(bundle), rarityStones: stones });
  const line = [SHOP.bundleLine(product.grant), ...(slots > 0 ? [`camp slots +${slots}`] : []), ...(full ? [`camp full ${SHOP.CAMP.fullCap}`] : []), ...Object.entries(stones).map(([r, n]) => `${RS.rarityStoneName(Number(r))} ${n} (bound)`),
    ...(product.kind === 'season' ? [`premium of season ${seasonOf(now)}`] : [])].filter(Boolean).join(' • ');
  writeLedger(db, { account: order.account_id, cmd: 'shop:grant', args: { order: order.id, product: product.id }, ok: true, revBefore: row.rev, revAfter: rev,
    before, after: snap(p), ref: `shop:order:${order.id}`, ts: now,
    note: `shop order #${order.id} ${product.id} (${o.provider} ref ${reference}, by ${o.by}) granted: ${line}` });
  db.prepare("UPDATE shop_orders SET status = 'granted', granted_at = ?, updated_at = ?, contents = ?, marked_by = ? WHERE id = ?")
    .run(now, now, JSON.stringify({ grant: bundle, daily: product.daily ?? null, days: product.days ?? null, ...(slots > 0 ? { campSlots: slots } : {}), ...(full ? { campFull: SHOP.CAMP.fullCap } : {}), ...(Object.keys(stones).length ? { rarityStones: stones } : {}), ...(product.kind === 'season' ? { season: seasonOf(now) } : {}) }), o.by, order.id);
  return { ok: true };
}

// ------------------------------------------------------------------ refund / cancel (admin)
export interface RefundResult { ok: boolean; already?: boolean; error?: string; order?: OrderView }
/**
 * An admin refund: the order becomes `refunded` and the entitlement ends (a pass loses the days this order added, down to
 * now; a once-only pack stays used up, so it cannot be bought again to be refunded again). Resources already granted are
 * NOT taken back: they may be spent, and a balance is never driven negative. The money itself is returned at the
 * provider, by hand: this only records it. Allowed for a granted order, or a paid one that could not be granted ('failed').
 */
export function refundOrder(db: DB, id: number, o: { by: string; reason?: string; now?: number }): RefundResult {
  const now = o.now ?? Date.now();
  return db.transaction((): RefundResult => {
    const order = orderById(db, id);
    if (!order) return { ok: false, error: 'no such order' };
    if (order.status === 'refunded') return { ok: true, already: true, order: orderView(order) };
    const wasGranted = order.status === 'granted';
    if (!wasGranted && !(order.status === 'failed' && order.paid_at)) return { ok: false, error: `an order that is ${order.status} cannot be refunded` };
    const product = SHOP.productOf(order.product_id);
    const reason = (o.reason ?? '').slice(0, 300);
    if (wasGranted && product) {
      const ent = entOf(db, order.account_id, order.product_id);
      if (ent && product.kind === 'pass') {
        const cut = ent.end_at - (product.days ?? 0) * SHOP.DAY_MS;
        const end = Math.min(ent.end_at, Math.max(now, cut));
        db.prepare('UPDATE shop_entitlements SET end_at = ?, revoked_at = ?, updated_at = ? WHERE account_id = ? AND product_id = ?')
          .run(end, end <= now ? now : null, now, order.account_id, order.product_id);
      } else if (ent && (product.limit !== 'season' || ent.order_id === order.id)) {
        // a once-only pack stays used up; a season-limited product stays used for its season (no second purchase to refund again)
        db.prepare('UPDATE shop_entitlements SET revoked_at = ?, updated_at = ? WHERE account_id = ? AND product_id = ?').run(now, now, order.account_id, order.product_id);
      }
      // the monthly pass: the profile's copy of its end follows the entitlement (the lent camp slots end with it; nobody is removed)
      if (product.kind === 'pass') syncCampPass(db, order.account_id, now);
      // the Battle Pass premium ends; claimed rewards are not taken back, unclaimed premium levels can no longer be claimed
      if (product.kind === 'season' && revokePremium(db, order.id, now)) resyncProfile(db, order.account_id, now);
    }
    db.prepare("UPDATE shop_orders SET status = 'refunded', refunded_at = ?, updated_at = ?, marked_by = ?, note = ? WHERE id = ?")
      .run(now, now, o.by, reason ? `refunded: ${reason}` : 'refunded', order.id);
    writeLedger(db, { account: order.account_id, cmd: 'shop:refund', args: { order: order.id, product: order.product_id }, ok: true, ref: `shop:order:${order.id}`, ts: now,
      note: `shop order #${order.id} ${order.product_id} refunded by ${o.by}${reason ? ` (${reason})` : ''}: entitlement ended; resources, camp slots and knights already granted are not taken back` });
    return { ok: true, order: orderView(orderById(db, id)!) };
  })();
}

/** an admin closes an order that was never paid */
export function cancelOrder(db: DB, id: number, o: { by: string; now?: number }): RefundResult {
  const now = o.now ?? Date.now();
  return db.transaction((): RefundResult => {
    const order = orderById(db, id);
    if (!order) return { ok: false, error: 'no such order' };
    if (order.status === 'cancelled') return { ok: true, already: true, order: orderView(order) };
    if (order.status !== 'created') return { ok: false, error: `an order that is ${order.status} cannot be cancelled` };
    db.prepare("UPDATE shop_orders SET status = 'cancelled', closed_at = ?, updated_at = ?, marked_by = ? WHERE id = ? AND status = 'created'").run(now, now, o.by, id);
    return { ok: true, order: orderView(orderById(db, id)!) };
  })();
}

/** the admin list: newest first, optionally one status / one account, with the pieces the orders tab shows */
export function listOrders(db: DB, f: { status?: string; account?: string; limit?: number; offset?: number } = {}) {
  const where: string[] = [], args: unknown[] = [];
  if (f.status) { where.push('status = ?'); args.push(f.status); }
  if (f.account) { where.push('account_id = ?'); args.push(f.account); }
  const w = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const total = (db.prepare(`SELECT COUNT(*) AS n FROM shop_orders ${w}`).get(...args) as { n: number }).n;
  const rows = db.prepare(`SELECT * FROM shop_orders ${w} ORDER BY id DESC LIMIT ? OFFSET ?`).all(...args, Math.min(200, f.limit ?? 50), f.offset ?? 0) as OrderRow[];
  return { total, rows };
}

// ------------------------------------------------------------------ the player's view
/** the camp's numbers for the shop: slots held, purchases made, the next price (null when there is none) and why not */
function campView(db: DB, account: string) {
  const offer = campOffer(db, account);
  const full = campIsFull(db, account);
  return {
    extra: offer.extra, bought: offer.bought, max: SHOP.CAMP.extraMax, nextPrice: 'price' in offer ? offer.price : null, ...('why' in offer ? { why: offer.why } : {}),
    // ค่ายนักสะสม: owned, or the price for THIS account (discounted by the camp_slots it already paid for)
    full, fullCap: SHOP.CAMP.fullCap, collectorPrice: full ? null : SHOP.collectorPrice(campSpent(db, account)),
  };
}
export function shopView(db: DB, account: string, now: number, open: boolean) {
  const admin = isAdminAccount(db, account);
  const pass = entOf(db, account, 'monthly_pass');
  const state = passState(pass);
  const owned = (db.prepare('SELECT product_id FROM shop_entitlements WHERE account_id = ? AND (end_at = 0 OR end_at > ?) AND revoked_at IS NULL').all(account, now) as { product_id: string }[]).map(r => r.product_id);
  const used = (db.prepare('SELECT product_id FROM shop_entitlements WHERE account_id = ?').all(account) as { product_id: string }[]).map(r => r.product_id);
  const orders = (db.prepare('SELECT * FROM shop_orders WHERE account_id = ? ORDER BY id DESC LIMIT 20').all(account) as OrderRow[]).map(orderView);
  return {
    now, day: SHOP.shopDay(now), open, admin, linked: isLinked(db, account), profile: !!loadRow(db, account),
    pricesFinal: SHOP.PRICES_FINAL,
    pass: state ? { ...state, active: SHOP.passActive(state, now), daysLeft: SHOP.passDaysLeft(state, now), claimable: SHOP.passClaimable(state, now), canStack: SHOP.passCanStack(state, SHOP.productOf('monthly_pass')!, now) } : null,
    owned, used, orders,
    camp: campView(db, account),
    season: { id: seasonOf(now), daysLeft: PS.passDaysLeft(seasonOf(now), dayOf(now)), endsAt: PS.passSeasonEnd(seasonOf(now)), buyMinDays: SHOP.PASS_BUY_MIN_DAYS },
    // season-limited products already bought in this season (a refund does not free them)
    seasonUsed: SHOP.PRODUCTS.filter(pr => pr.limit === 'season' && (pr.kind === 'season' ? !!premiumRow(db, account, seasonOf(now)) : seasonOf(entOf(db, account, pr.id)?.start_at ?? 0) === seasonOf(now) && !!entOf(db, account, pr.id))).map(pr => pr.id),
  };
}

// ------------------------------------------------------------------ commands
const fail = (msg: string, extra: Record<string, unknown> = {}): Outcome => ({ ok: false, ret: { ok: false, msg, ...extra } });

export const SHOP_COMMANDS: Record<string, CmdDef> = {
  /** place an order (nothing is charged or granted). Does not change the profile */
  shopOrder: {
    args: obj({ product: oneOf(...SHOP.PRODUCTS.map(p => p.id)) }), mayNoop: true,
    run: (_p, a: { product: string }, x): Outcome => {
      const r = createOrder(x.db, { account: x.account, productId: a.product, now: x.now, open: !!x.shopOpen });
      return r.ok ? { ok: true, ret: { ok: true, msg: r.msg, order: r.order, reused: r.reused }, note: `shop order #${r.order.id} ${a.product} ${r.reused ? 'reused' : 'created'}` } : fail(r.msg, { needLink: r.needLink });
    },
  },
  /** today's reward of the monthly pass: once per game day, while the pass runs */
  shopClaim: {
    args: none,
    run: (p, _a, x): Outcome => {
      const product = SHOP.productOf('monthly_pass');
      const ent = entOf(x.db, x.account, 'monthly_pass');
      if (!product?.daily || !ent) return fail('ยังไม่มีบัตรรายเดือน');
      const st = passState(ent)!;
      if (!SHOP.passActive(st, x.now)) return fail('บัตรรายเดือนหมดอายุแล้ว');
      const day = SHOP.shopDay(x.now);
      if (st.lastClaimDay >= day) return fail('วันนี้รับของไปแล้ว — รับใหม่ได้ตั้งแต่ 06:00');
      const upd = x.db.prepare('UPDATE shop_entitlements SET last_claim_day = ?, updated_at = ? WHERE account_id = ? AND product_id = ? AND last_claim_day < ? AND end_at > ?')
        .run(day, x.now, x.account, 'monthly_pass', day, x.now);
      if (upd.changes !== 1) return fail('วันนี้รับของไปแล้ว — รับใหม่ได้ตั้งแต่ 06:00');
      const bundle = cleanBundle(product.daily);
      creditBundle(p, bundle);
      fromFaucet(x.db, 'shop_order', bundleAssets(bundle));
      const line = SHOP.bundleLine(product.daily);
      return { ok: true, ret: { ok: true, msg: `รับของประจำวันแล้ว: ${line}`, got: bundle }, note: `shop pass claim order #${ent.order_id} day ${day}: ${line}` };
    },
  },
};

// ------------------------------------------------------------------ routes
export function registerShop(app: FastifyInstance, db: DB, open: boolean) {
  app.get('/api/v1/shop', { preHandler: app.requireAccount }, async (req, reply) => {
    reply.header('cache-control', 'no-store');
    return shopView(db, req.account!.id, Date.now(), open);
  });

  // ==================================================================================================================
  // WEBHOOK PLACEHOLDER — NOT IMPLEMENTED ON PURPOSE. No route completes an order without admin auth.
  // A real provider's notification route belongs HERE, and nowhere else, and does exactly this:
  //   1. take the RAW body and the provider's signature header, and check the signature with a secret read from a
  //      configuration variable (give it a NAME in config.ts, e.g. SHOP_<PROVIDER>_WEBHOOK_SECRET; never in code or git)
  //   2. const v = SHOP_PROVIDERS[<id>].verify(payload, { db });   // an adapter you add above; it returns Verified or { reject }
  //   3. if rejected: answer 400 and stop
  //   4. const r = completeOrder(db, v, { provider: <id>, by: `provider:<id>` });   // idempotent: a replayed webhook is safe
  //   5. answer 200 when r.ok or r.already (so the provider stops retrying); log r.error otherwise
  // and createOrder must then set the order's provider (ACTIVE_PROVIDER) and hand the player to the provider's checkout
  // with the order id as the client reference. See HANDOFF_TH.md "ร้านค้า" for the full list.
  // ==================================================================================================================
}
