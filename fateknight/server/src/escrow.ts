/**
 * Escrow: the one primitive the marketplace and the hire board need for moving value between players.
 *
 *   hold(account, assets, ref)     take resources / stones / unequipped items out of a profile into a hold
 *   release(holdId)                give a hold back to its owner (cancelled listing, cancelled job, lost fight)
 *   transfer(holdId, to, feePct)   give a hold to another account; a fee on resources goes to a sink
 *
 * Every call is one SQLite transaction that touches the profile rows (rev + 1), the holds table and the
 * ledger together, so value is never created or destroyed: for every asset,
 *   sum over profiles + sum over open holds + sinks  is constant  (tests/escrow.test.ts checks this over
 * thousands of random operations). Items keep their content but get a fresh id in the receiving profile
 * (ids are per profile); the ledger note records old -> new.
 */
import { randomBytes } from 'node:crypto';
import type { DB } from './db.js';
import { snap, writeLedger } from './ledger.js';
import { BD, P, RS, ST } from './shared.js';
import type { Item, Profile } from './shared.js';
import { loadRow, saveProfile } from './store.js';

export interface AssetSpec { res?: Record<string, number>; items?: string[]; stones?: Record<string, number>; rarityStones?: Record<string, number> }
export interface Assets { res: Record<string, number>; items: Item[]; stones: Record<string, number>; rarityStones: Record<string, number> }
export type EscrowResult = { ok: true; holdId: string } | { ok: false; error: string };

export const HOLDABLE_RES = ['gold', 'shards', 'crystals', 'expCrystals', 'ore', 'fateStones', 'bossCore', 'recallSeals', 'oreRare', 'oreStar', 'smithCharm'];
const isCount = (n: unknown) => typeof n === 'number' && Number.isInteger(n) && n > 0 && n <= 1e12;

export function addCounts(into: Record<string, number>, from: Record<string, number>, sign = 1) {
  for (const [k, n] of Object.entries(from)) {
    const v = (into[k] ?? 0) + sign * n;
    if (v) into[k] = v; else delete into[k];
  }
}

interface Loaded { rev: number; p: Profile }
function load(db: DB, account: string): Loaded | undefined {
  const row = loadRow(db, account);
  return row ? { rev: row.rev, p: JSON.parse(row.data) as Profile } : undefined;
}

export type Taken = { ok: true; a: Assets } | { ok: false; error: string };

/**
 * Take `spec` out of a profile object in place (all or nothing: on a refusal `p` is untouched). The hold and the
 * market / hire commands share it; the commands run it on the engine's own copy of the profile (engine.ts saves it).
 */
export function takeAssets(p: Profile, spec: AssetSpec): Taken {
  const a: Assets = { res: {}, items: [], stones: {}, rarityStones: {} };
  for (const [k, n] of Object.entries(spec.res ?? {})) {
    if (!HOLDABLE_RES.includes(k) || !isCount(n)) return { ok: false, error: `bad amount ${k}` };
    if (((p.res as unknown as Record<string, number>)[k] ?? 0) < n) return { ok: false, error: `insufficient ${k}` };
    if (BD.freeOf(p, 'res', k) < n) return { ok: false, error: `bound ${k}` };
    a.res[k] = n;
  }
  for (const [f, n] of Object.entries(spec.stones ?? {})) {
    if (!ST.isStoneFamily(f) || !isCount(n)) return { ok: false, error: `bad stone ${f}` };
    if (ST.stonesOf(p, f) < n) return { ok: false, error: `insufficient stone ${f}` };
    a.stones[f] = n;
  }
  for (const [r, n] of Object.entries(spec.rarityStones ?? {})) {
    if (!RS.isRarityStone(Number(r)) || !isCount(n)) return { ok: false, error: `bad rarity stone ${r}` };
    if (RS.rarityStonesOf(p, Number(r)) < n) return { ok: false, error: `insufficient rarity stone ${r}` };
    if (BD.freeOf(p, 'rarityStones', r) < n) return { ok: false, error: `bound rarity stone ${r}` };
    a.rarityStones[r] = n;
  }
  const ids = [...new Set(spec.items ?? [])];
  if (ids.length !== (spec.items ?? []).length) return { ok: false, error: 'duplicate item' };
  for (const id of ids) {
    const it = P.item(p, id);
    if (!it) return { ok: false, error: `no item ${id}` };
    if (P.equippedBy(p, id)) return { ok: false, error: `item ${id} is equipped` };
    a.items.push(it);
  }
  if (!Object.keys(a.res).length && !a.items.length && !Object.keys(a.stones).length && !Object.keys(a.rarityStones).length) return { ok: false, error: 'empty hold' };
  addCounts(p.res as unknown as Record<string, number>, a.res, -1);
  for (const k of Object.keys(a.res)) (p.res as unknown as Record<string, number>)[k] ??= 0;
  addCounts((p.stones ??= {}), a.stones, -1);
  addCounts((p.rarityStones ??= {}), a.rarityStones, -1);
  p.items = p.items.filter(i => !ids.includes(i.id));
  return { ok: true, a };
}

/** a new open hold row for assets already taken out of `account`'s profile */
export function insertHold(db: DB, account: string, ref: string, a: Assets, now: number): string {
  const id = 'h_' + randomBytes(12).toString('base64url');
  db.prepare('INSERT INTO holds (id, account_id, ref, assets, status, created_at) VALUES (?, ?, ?, ?, ?, ?)').run(id, account, ref, JSON.stringify(a), 'held', now);
  return id;
}

/** take `spec` out of `account` into a new hold (all or nothing) */
export function hold(db: DB, account: string, spec: AssetSpec, ref: string, meta: { ipHash?: string; now?: number } = {}): EscrowResult {
  const now = meta.now ?? Date.now();
  return db.transaction((): EscrowResult => {
    const l = load(db, account);
    if (!l) return { ok: false, error: 'no_profile' };
    const { p } = l;
    if (typeof ref !== 'string' || !ref || ref.length > 200) return { ok: false, error: 'bad_ref' };
    const before = snap(p);
    const t = takeAssets(p, spec);
    if (!t.ok) return t;
    const rev = saveProfile(db, account, l.rev, p, now);
    const id = insertHold(db, account, ref, t.a, now);
    writeLedger(db, { account, cmd: 'hold', args: spec, ok: true, revBefore: l.rev, revAfter: rev, before, after: snap(p), ref: id, ipHash: meta.ipHash, note: ref, ts: now });
    return { ok: true, holdId: id };
  })();
}

interface HoldRow { id: string; account_id: string; ref: string; assets: string; status: string }

/** credit assets into a profile (items get a fresh id there); returns the id map for the ledger */
export function credit(p: Profile, a: Assets): string[] {
  const res = p.res as unknown as Record<string, number>;
  for (const [k, n] of Object.entries(a.res)) res[k] = (res[k] ?? 0) + n;
  addCounts((p.stones ??= {}), a.stones);
  addCounts((p.rarityStones ??= {}), a.rarityStones);
  const map: string[] = [];
  for (const it of a.items) {
    const copy = structuredClone(it);
    copy.id = P.nextId(p, 'i');
    while (P.item(p, copy.id)) copy.id = P.nextId(p, 'i');
    p.items.push(copy);
    map.push(`${it.id}->${copy.id}`);
  }
  return map;
}

function settle(db: DB, holdId: string, to: string | undefined, feePct: number, now: number): EscrowResult {
  return db.transaction((): EscrowResult => {
    const h = db.prepare('SELECT id, account_id, ref, assets, status FROM holds WHERE id = ?').get(holdId) as HoldRow | undefined;
    if (!h) return { ok: false, error: 'no_hold' };
    if (h.status !== 'held') return { ok: false, error: `hold already ${h.status}` };
    const target = to ?? h.account_id;
    const l = load(db, target);
    if (!l) return { ok: false, error: 'no_profile' };
    const a = JSON.parse(h.assets) as Assets;
    // the fee: a share of each resource (rounded down), kept in the 'fees' sink
    const fee: Assets = { res: {}, items: [], stones: {}, rarityStones: {} };
    if (to && feePct > 0) for (const [k, n] of Object.entries(a.res)) { const f = Math.floor(n * feePct); if (f > 0) { fee.res[k] = f; a.res[k] = n - f; } }
    const before = snap(l.p);
    const map = credit(l.p, a);
    const rev = saveProfile(db, target, l.rev, l.p, now);
    if (Object.keys(fee.res).length) {
      const s = db.prepare('SELECT assets FROM sinks WHERE name = ?').get('fees') as { assets: string } | undefined;
      const cur = s ? JSON.parse(s.assets) as Record<string, number> : {};
      addCounts(cur, fee.res);
      db.prepare('INSERT OR REPLACE INTO sinks (name, assets) VALUES (?, ?)').run('fees', JSON.stringify(cur));
    }
    const status = to ? 'transferred' : 'released';
    db.prepare('UPDATE holds SET status = ?, to_account = ?, fee = ?, settled_at = ? WHERE id = ? AND status = ?')
      .run(status, to ?? null, Object.keys(fee.res).length ? JSON.stringify(fee) : null, now, holdId, 'held');
    writeLedger(db, { account: target, cmd: to ? 'transfer_in' : 'release', args: { hold: holdId, from: h.account_id, feePct }, ok: true, revBefore: l.rev, revAfter: rev,
      before, after: snap(l.p), ref: holdId, note: [h.ref, ...map].join(' '), ts: now });
    if (to) writeLedger(db, { account: h.account_id, cmd: 'transfer_out', args: { hold: holdId, to }, ok: true, ref: holdId, note: h.ref, ts: now });
    return { ok: true, holdId };
  })();
}

export const release = (db: DB, holdId: string, now = Date.now()) => settle(db, holdId, undefined, 0, now);
export function transfer(db: DB, holdId: string, to: string, opts: { feePct?: number; now?: number } = {}): EscrowResult {
  const fee = opts.feePct ?? 0;
  if (!(fee >= 0 && fee <= 0.5)) return { ok: false, error: 'bad fee' };
  return settle(db, holdId, to, fee, opts.now ?? Date.now());
}

/** open holds of an account (what it has in escrow right now) */
export const openHolds = (db: DB, account: string) =>
  (db.prepare("SELECT id, ref, assets, created_at FROM holds WHERE account_id = ? AND status = 'held' ORDER BY created_at").all(account) as { id: string; ref: string; assets: string; created_at: number }[])
    .map(h => ({ ...h, assets: JSON.parse(h.assets) as Assets }));
