/**
 * Bot-farming flags for the tower (signals only, no automatic action; the admin page lists them).
 *
 *  - `farm_heavy`:    an account settled more than FARM_WATCH.heavyPerDay tower fights (wins and losses, manual and
 *                     sweep fights, repeat or not) on one 06:00-Thai day. Raised once per account per day.
 *  - `farm_marathon`: an account settled tower fights with no gap longer than FARM_WATCH.windowMs (so at least one
 *                     fight in every 10-minute window) for FARM_WATCH.marathonMs (6 hours) straight.
 *                     Raised once per account per day.
 *
 * State is kept in memory, keyed by account (last fight time, streak start, today's count, which flags were raised
 * today). A restart only forgets the streak and the count, so a flag can come later, never earlier; the signals
 * themselves are in the signals table. No migration needed.
 */
import { A } from './shared.js';
import type { DB } from './db.js';
import { signal } from './ledger.js';

export const FARM_WATCH = { heavyPerDay: 300, windowMs: 10 * 60_000, marathonMs: 6 * 3_600_000 } as const;

interface Watch { day: number; n: number; last: number; streak: number; heavyDay: number; marathonDay: number }
const watch = new Map<string, Watch>();

/** forget everything (tests) */
export const resetFarmWatch = () => watch.clear();

/** `count` tower fights of `account` were just settled at `now` */
export function noteTowerFights(db: DB, account: string, ipHash: string | undefined, count: number, now: number) {
  if (count <= 0) return;
  const day = A.arenaDay(now);
  let w = watch.get(account);
  if (!w) {
    // old entries (not seen for two windows of a day) are dropped now and then so the map cannot grow without bound
    if (watch.size > 20_000) for (const [k, v] of watch) if (now - v.last > 86_400_000) watch.delete(k);
    w = { day, n: 0, last: now, streak: now, heavyDay: -1, marathonDay: -1 };
    watch.set(account, w);
  }
  if (w.day !== day) { w.day = day; w.n = 0; }
  if (now - w.last > FARM_WATCH.windowMs) w.streak = now; // a gap: the streak starts again
  w.last = now;
  w.n += count;
  if (w.n > FARM_WATCH.heavyPerDay && w.heavyDay !== day) {
    w.heavyDay = day;
    signal(db, 'farm_heavy', { account, ipHash, detail: { day, fights: w.n, limit: FARM_WATCH.heavyPerDay } });
  }
  if (now - w.streak >= FARM_WATCH.marathonMs && w.marathonDay !== day) {
    w.marathonDay = day;
    signal(db, 'farm_marathon', { account, ipHash, detail: { day, hours: Math.round(((now - w.streak) / 3_600_000) * 10) / 10, fightsToday: w.n } });
  }
}
