/**
 * ช่องค่ายอัศวิน: the camp's capacity beyond the free barracks levels (game/profile.ts BARRACKS, 12 -> 40).
 *
 *   rosterCap   the PERMANENT capacity = the barracks level's cap + campExtra (the stored total, so older checks keep working)
 *   campExtra   permanent slots from a granted shop order, the starter pack or the Battle Pass premium: a multiple of
 *               CAMP.step, 0..CAMP.extraMax. `addCampSlots` is the ONLY function that raises it.
 *   campPassUntil  ms epoch the monthly pass ends, copied into the profile by the server when the pass is bought or refunded
 *               (server/src/shop.ts). While it is in the future the camp lends CAMP.passTemp more slots, never above CAMP.hardMax.
 *
 * Pure: no clock in here, every function that needs the time takes `now`. Extra slots are not an item or a resource: nothing
 * here can be listed on the market, mailed or escrowed, and nothing here touches the summon odds or the pity counters.
 */
import { CAMP } from '../core/shop';
import type { Profile } from './profile';

/** the permanent bought/granted slots, always a clean multiple of CAMP.step in 0..CAMP.extraMax whatever the save says */
export const campExtraOf = (p: Pick<Profile, 'campExtra'>): number => {
  const n = Math.floor(Number(p.campExtra));
  return Number.isFinite(n) && n > 0 ? Math.min(CAMP.extraMax, Math.floor(n / CAMP.step) * CAMP.step) : 0;
};
/** the only place that raises campExtra: +n slots (rounded down to whole steps), never above CAMP.extraMax; rosterCap follows. Returns the slots really added. */
export function addCampSlots(p: Pick<Profile, 'campExtra' | 'rosterCap' | 'campFull'>, n: number): number {
  if (p.campFull) return 0; // the collector's camp is at its maximum: nothing more to add (and nothing fails)
  const have = campExtraOf(p);
  const add = Math.max(0, Math.min(Math.floor(n / CAMP.step) * CAMP.step, CAMP.extraMax - have));
  p.campExtra = have + add;
  p.rosterCap += add;
  return add;
}
/**
 * ค่ายนักสะสม: the camp's permanent capacity becomes CAMP.fullCap. The only writer of `campFull`, which remembers the FREE
 * barracks cap the camp had (12..40) so barracksLevel stays true. Returns false when already granted. Server (shop order) only.
 */
export function grantCampFull(p: Pick<Profile, 'campExtra' | 'rosterCap' | 'campFull'>): boolean {
  if (p.campFull) return false;
  p.campFull = Math.max(CAMP.freeMin, Math.min(CAMP.freeMax, p.rosterCap - campExtraOf(p)));
  p.rosterCap = CAMP.fullCap;
  return true;
}
/** is the monthly pass's lent capacity running at `now` */
export const campPassActive = (p: Pick<Profile, 'campPassUntil'>, now: number): boolean => typeof p.campPassUntil === 'number' && p.campPassUntil > now;
/**
 * How many knights the camp may hold at `now`: the permanent capacity plus the monthly pass's lent slots while it runs,
 * never above CAMP.hardMax (a save that already holds more keeps its own rosterCap). EVERY place that adds a knight checks
 * this. When the pass ends nothing is removed: the camp refuses new knights until it is below the cap again.
 */
export const campCap = (p: Pick<Profile, 'rosterCap' | 'campPassUntil' | 'campFull'>, now: number): number =>
  p.campFull ? CAMP.fullCap : campPassActive(p, now) ? Math.max(p.rosterCap, Math.min(CAMP.hardMax, p.rosterCap + CAMP.passTemp)) : p.rosterCap;
/** the slots split for display: free barracks A + bought B + monthly pass C (A + B + C = campCap) */
export function campSplit(p: Pick<Profile, 'rosterCap' | 'campExtra' | 'campPassUntil' | 'campFull'>, now: number): { total: number; free: number; bought: number; pass: number; full: boolean } {
  // the collector's camp: the free barracks level it had, the rest is the pack
  if (p.campFull) return { total: CAMP.fullCap, free: p.campFull, bought: CAMP.fullCap - p.campFull, pass: 0, full: true };
  const bought = campExtraOf(p), total = campCap(p, now);
  return { total, free: p.rosterCap - bought, bought, pass: total - p.rosterCap, full: false };
}
/**
 * Old saves have no campExtra (= 0). A damaged value is cut to a clean one (multiple of the step, 0..max); campPassUntil
 * stays only if it is a plain positive whole number. Idempotent: a second run changes nothing.
 */
export function normalizeCamp(p: Pick<Profile, 'campExtra' | 'campPassUntil' | 'campFull' | 'rosterCap'>) {
  p.campExtra = campExtraOf(p);
  if (p.campFull !== undefined) {
    const f = Math.floor(Number(p.campFull));
    if (Number.isFinite(f) && f > 0) { p.campFull = Math.max(CAMP.freeMin, Math.min(CAMP.freeMax, f)); p.rosterCap = CAMP.fullCap; } else delete p.campFull;
  }
  const u = p.campPassUntil;
  if (u !== undefined && !(typeof u === 'number' && Number.isInteger(u) && u > 0)) delete p.campPassUntil;
}
