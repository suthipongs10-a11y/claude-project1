/**
 * Abandoned PvP matches (brawl, colosseum, iso arena): a match whose result is never reported is settled after
 * ARENA.pendingMin minutes as abandoned (nothing paid, the rating / placing of a loss, fee and ticket stay spent). The
 * start call hands the client its whole start state and seed, so a modified client could simulate the fight at once and
 * simply never report one it would lose. To make that worth nothing, an abandoned match injures the knights exactly as
 * fighting it and losing would: the server runs the real fight (the same function the finish path verifies with, from
 * the snapshots and seed it stored) and applies the injury list of that run, whatever its result (a win that was never
 * reported is still paid nothing, but its injuries land).
 *
 * Where a match is settled as abandoned:
 *   - lazily, inside the player's next command of that mode (the settle runs in the command's transaction, on the
 *     player's own profile). The command's `pre` step runs the real fight on the worker pool first (simulateLate), so the
 *     event loop stays free; if the pool had no answer the settle runs it inline (simulateInline);
 *   - the nightly housekeeping (backup --prune, its own process) for players who never came back: each match is run
 *     inline outside any transaction, then settled in one short write transaction on the player's stored profile
 *     (settleOffline). Measured cost of the real fight, per match (warm, this machine): brawl 0.15-0.45 s, colosseum 0.09-0.15 s,
 *     iso 0.005-0.05 s (fieldTick sims; HANDOFF_TH.md has the table). That is why a command's settle goes through the worker pool.
 * Both are exactly once: the match row leaves 'pending' in the same transaction that writes the injuries.
 */
import { performance } from 'node:perf_hooks';
import type { PreCtx } from './commands.js';
import type { DB } from './db.js';
import { snap, writeLedger } from './ledger.js';
import type { BattleState, Profile } from './shared.js';
import { loadRow, saveProfile } from './store.js';
import { runToEnd } from './verify.js';

/** the real end of one stale match, as a command's `pre` step got it (`final` undefined: the pool had no answer) */
export interface LateSim { id: number; final?: BattleState; ms: number }
/** what a command's `pre` hands to `run` so a lazy settle needs no inline simulation */
export interface LatePre { late?: LateSim[] }

/** run the real fight of each stale match on the worker pool; a failure just leaves `final` unset (the settle then runs it inline) */
export async function simulateLate<M extends { id: number }>(x: PreCtx, rows: M[], build: (m: M) => BattleState | undefined): Promise<LateSim[]> {
  const out: LateSim[] = [];
  for (const m of rows) {
    const t0 = performance.now();
    let final: BattleState | undefined;
    try { const s = build(m); if (s) final = await x.verify(s); } catch { /* inline in the settle */ }
    out.push({ id: m.id, final, ms: performance.now() - t0 });
  }
  return out;
}

/** the real fight run here and now (housekeeping, or the lazy settle when the pool gave nothing) */
export function simulateInline(build: () => BattleState | undefined): { final?: BattleState; ms: number } {
  const t0 = performance.now();
  let final: BattleState | undefined;
  try { const s = build(); if (s) final = runToEnd(s); } catch { /* no real fight: nobody is hurt, the note says so */ }
  return { final, ms: performance.now() - t0 };
}

/** the real end of a stale match for a lazy settle: from the command's `pre` when it has it, else run inline */
export function lateFinal(pre: unknown, id: number, build: () => BattleState | undefined): { final?: BattleState; ms: number } {
  const hit = (pre as LatePre | undefined)?.late?.find(s => s.id === id);
  return hit?.final ? { final: hit.final, ms: hit.ms } : simulateInline(build);
}

/** one ledger row for an abandoned match: who was hurt (knight ids), the verification cost; written inside the settling transaction */
export function abandonLedger(db: DB, account: string, cmd: string, now: number, note: string, fields: { revBefore?: number; revAfter?: number } = {}) {
  writeLedger(db, { account, cmd, ok: true, ts: now, note, ...fields });
}
export const abandonNote = (label: string, id: number, real: boolean, injured: string[], ms: number, extra = '') =>
  `${label} #${id} abandoned: ${real ? `real fight run, injured=${injured.length}${injured.length ? ` [${injured.join(',')}]` : ''}` : 'no real fight available, nobody injured'}${extra} verify=${Math.round(ms)}ms`;

/**
 * Housekeeping: `fn` runs on an offline player's stored profile inside one immediate write transaction and returns the
 * ledger note, or undefined when there was nothing to settle any more (a command of the player got there first); the
 * profile is saved (rev + 1) only if `fn` changed it. Returns whether a match was settled. `fn` gets undefined for an account without a
 * profile (the match is still settled, nobody is hurt).
 */
export function settleOffline(db: DB, account: string, now: number, cmd: string, fn: (p: Profile | undefined) => string | undefined): boolean {
  return db.transaction(() => {
    const row = loadRow(db, account);
    if (!row) { const n = fn(undefined); if (n) abandonLedger(db, account, cmd, now, n); return !!n; }
    const p = JSON.parse(row.data) as Profile;
    const before = snap(p);
    const note = fn(p);
    if (!note) return false; // already settled by the player's own command meanwhile
    const changed = JSON.stringify(p) !== row.data;
    const rev = changed ? saveProfile(db, account, row.rev, p, now) : row.rev;
    writeLedger(db, { account, cmd, ok: true, revBefore: row.rev, revAfter: rev, before, after: changed ? snap(p) : undefined, ts: now, note });
    return true;
  }).immediate();
}
