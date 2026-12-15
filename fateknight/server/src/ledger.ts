/**
 * The ledger: one append-only row per state change (and per rejected command) of an account, with the
 * balances before/after and the item / knight ids that appeared or disappeared. It is the audit trail the
 * marketplace, the hire board, support and bans are built on. SQLite triggers refuse UPDATE and DELETE.
 */
import type { DB } from './db.js';
import type { Profile } from './shared.js';

export interface Snap { bal: Balances; items: Set<string>; knights: Set<string> }
/** every countable asset of a profile (what escrow can hold and what the books must balance) */
export interface Balances { res: Record<string, number>; stones: Record<string, number>; rarityStones: Record<string, number> }

export const balancesOf = (p: Profile): Balances => ({ res: { ...p.res }, stones: { ...(p.stones ?? {}) }, rarityStones: { ...(p.rarityStones ?? {}) } });
export const snap = (p: Profile): Snap => ({ bal: balancesOf(p), items: new Set(p.items.map(i => i.id)), knights: new Set(p.roster.map(k => k.uuid)) });

const minus = (a: Set<string>, b: Set<string>) => [...a].filter(x => !b.has(x));

export interface LedgerRow {
  account: string; cmd: string; args?: unknown; ok: boolean; revBefore?: number; revAfter?: number;
  before?: Snap; after?: Snap; ref?: string; ipHash?: string; idemKey?: string; note?: string; ts?: number;
}

export function writeLedger(db: DB, r: LedgerRow): number {
  const changed = r.before && r.after && JSON.stringify(r.before.bal) !== JSON.stringify(r.after.bal);
  const list = (xs: string[] | undefined) => (xs && xs.length ? JSON.stringify(xs) : null);
  const info = db.prepare(`INSERT INTO ledger (ts, account_id, cmd, args, ok, rev_before, rev_after, res_before, res_after,
      items_in, items_out, knights_in, knights_out, ref, ip_hash, idem_key, note) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .run(r.ts ?? Date.now(), r.account, r.cmd, r.args === undefined ? null : JSON.stringify(r.args), r.ok ? 1 : 0,
      r.revBefore ?? null, r.revAfter ?? null,
      r.before ? JSON.stringify(r.before.bal) : null, changed ? JSON.stringify(r.after!.bal) : null,
      list(r.before && r.after ? minus(r.after.items, r.before.items) : undefined), list(r.before && r.after ? minus(r.before.items, r.after.items) : undefined),
      list(r.before && r.after ? minus(r.after.knights, r.before.knights) : undefined), list(r.before && r.after ? minus(r.before.knights, r.after.knights) : undefined),
      r.ref ?? null, r.ipHash ?? null, r.idemKey ?? null, r.note ?? null);
  return Number(info.lastInsertRowid);
}

export interface LedgerOut {
  id: number; ts: number; account_id: string; cmd: string; args: string | null; ok: number; rev_before: number | null; rev_after: number | null;
  res_before: string | null; res_after: string | null; items_in: string | null; items_out: string | null; knights_in: string | null; knights_out: string | null;
  ref: string | null; ip_hash: string | null; idem_key: string | null; note: string | null;
}
export function ledgerOf(db: DB, account: string, limit = 50, beforeId = Number.MAX_SAFE_INTEGER): LedgerOut[] {
  return db.prepare('SELECT * FROM ledger WHERE account_id = ? AND id < ? ORDER BY id DESC LIMIT ?').all(account, beforeId, limit) as LedgerOut[];
}

// ------------------------------------------------------------------ abuse signals (log only)
export type SignalKind = 'battle_mismatch' | 'battle_too_fast' | 'impossible_sequence' | 'bad_args' | 'idempotency_conflict'
  | 'flood' | 'rate_limited' | 'accounts_per_ip' | 'import_rejected' | 'import_soft' | 'out_of_sync'
  // the player economy (src/market.ts, src/hire.ts): recorded for the admin page, never blocking
  | 'market_pair' | 'market_price' | 'market_same_ip' | 'hire_pair' | 'hire_same_ip' | 'hire_forfeit_pair'
  // tower bot-farming flags (src/farmWatch.ts): recorded for the admin page, never blocking
  | 'farm_heavy' | 'farm_marathon'
  // the shop (src/shop.ts): a provider report that did not match its order
  | 'shop_reject'
  // gift codes (src/coupons.ts): several wrong codes in a row from one account
  | 'coupon_guess';
export function signal(db: DB, kind: SignalKind, o: { account?: string; ipHash?: string; detail?: unknown } = {}) {
  db.prepare('INSERT INTO signals (ts, account_id, ip_hash, kind, detail) VALUES (?, ?, ?, ?, ?)')
    .run(Date.now(), o.account ?? null, o.ipHash ?? null, kind, o.detail === undefined ? null : JSON.stringify(o.detail).slice(0, 2000));
}
