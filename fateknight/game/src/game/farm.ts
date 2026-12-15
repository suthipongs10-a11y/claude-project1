/**
 * Repeat-farming limiter for the tower (rewards of floors the account has already beaten shrink over a day).
 *
 * A "repeat" is a won, non-boss tower fight (normal / elite, sweeps included) on a floor <= the account's
 * `stats.highestFloor` at the moment it is settled. Boss fights (mini-boss, big boss) and fights above the
 * highest floor are never repeats: they pay in full and do not advance the counter.
 *
 * `profile.farm = { day, n }` counts the repeat wins already settled on the current 06:00-Thai day (same day
 * helper as the sweep counter and the arena). The next repeat is number k = n + 1 and pays by FARM.steps.
 * Pure: no clock here, callers pass `now` (tower.ts finishBattle, the server's own clock online).
 */
import { arenaDay } from '../core/arena';
import type { NodeKind } from '../core/meta';
import type { Profile } from './profile';

export interface FarmStep { /** repeat numbers up to and including this one */ upTo: number; /** gold / shards / ore / expCrystals, gear and writ chance, training token (only at 1) */ loot: number; /** team EXP */ exp: number }
export const FARM: { steps: FarmStep[] } = {
  steps: [
    { upTo: 30, loot: 1, exp: 1 },
    { upTo: 60, loot: 0.5, exp: 1 },
    { upTo: 100, loot: 0.2, exp: 0.5 },
    { upTo: Number.POSITIVE_INFINITY, loot: 0.05, exp: 0.2 },
  ],
};

export interface FarmSave { day: number; n: number }
export interface FarmShare { loot: number; exp: number }

/** payout shares of repeat fight number k (1 = the first repeat of the day) */
export function farmShare(k: number): FarmShare {
  const step = FARM.steps.find(s => k <= s.upTo) ?? FARM.steps[FARM.steps.length - 1];
  return { loot: step.loot, exp: step.exp };
}

/** repeat fights already settled on the day holding `now` */
export const farmCount = (p: Profile, now: number): number => (p.farm && p.farm.day === arenaDay(now) ? Math.max(0, Math.floor(p.farm.n)) : 0);

/** repeat fights still paying 100% today (0 once the first cut has started) */
export const farmLeft = (p: Profile, now: number): number => Math.max(0, FARM.steps[0].upTo - farmCount(p, now));

/** the shares the NEXT repeat fight of the day would pay */
export const farmNext = (p: Profile, now: number): FarmShare => farmShare(farmCount(p, now) + 1);

/** is a fight of this kind on this floor a repeat for this account right now (before the win is settled)? */
export const isRepeat = (p: Profile, floor: number, kind: NodeKind | 'recovery'): boolean => kind !== 'boss' && floor <= p.stats.highestFloor;

/** count one settled repeat win (a new day starts at 0) */
export function farmBump(p: Profile, now: number) {
  const day = arenaDay(now);
  if (!p.farm || p.farm.day !== day) p.farm = { day, n: 0 };
  p.farm.n++;
}

/** an old, hand-edited or garbage `farm` field becomes a clean one (or none) */
export function farmClean(p: Profile) {
  const f = p.farm as unknown;
  if (f === undefined) return;
  const o = f as Partial<FarmSave> | null;
  const day = Math.floor(Number(o?.day)), n = Math.floor(Number(o?.n));
  if (o && typeof o === 'object' && Number.isFinite(day) && Number.isFinite(n) && day >= 0 && n >= 0) p.farm = { day, n: Math.min(n, 1_000_000) };
  else delete p.farm;
}

// ------------------------------------------------------------------ events and the wandering merchant on a beaten floor
/**
 * Gear from tower events and the wandering merchant's stock on a floor the account has already beaten
 * (floor <= stats.highestFloor). The first visit of a floor is untouched. A revisit is weaker at once and
 * weaker again the more repeat fights were won today (the same counter as FARM.steps, reset at 06:00 Thai).
 * `gear` = chance that an event's free item is really given (a miss leaves a little ore);
 * `tier` / `quality` = grades taken off the item (event items and all three merchant items).
 */
export interface SideStep { upTo: number; gear: number; tier: number; quality: number }
export const FARM_SIDE: { steps: SideStep[]; missOre: number } = {
  steps: [
    { upTo: 30, gear: 0.6, tier: 1, quality: 1 },
    { upTo: 60, gear: 0.35, tier: 1, quality: 2 },
    { upTo: 100, gear: 0.15, tier: 2, quality: 3 },
    { upTo: Number.POSITIVE_INFINITY, gear: 0.05, tier: 2, quality: 4 },
  ],
  missOre: 1,
};
/** the cut for an event / merchant on this floor right now; undefined on a first visit */
export function sideCut(p: Profile, floor: number, now: number): SideStep | undefined {
  if (floor > p.stats.highestFloor) return undefined;
  const k = farmCount(p, now) + 1;
  return FARM_SIDE.steps.find(s => k <= s.upTo) ?? FARM_SIDE.steps[FARM_SIDE.steps.length - 1];
}
