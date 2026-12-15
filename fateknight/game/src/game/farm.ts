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

/** `fast` = repeat wins of the day settled sooner than FARM_PACE.gapMs after the one before; `at` = when the last one was settled */
export interface FarmSave { day: number; n: number; fast?: number; at?: number }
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

/**
 * Pace of the day's repeat wins. A win settled less than `gapMs` after the previous repeat win is a "fast" one
 * (skipping or automating fight after fight); a hand-played climb with events, shops and gear changes in between
 * is slower. The day counts as fast-farmed once at least `minFast` wins were fast AND they are at least `share`
 * of all the day's repeats. Only FARM_SIDE (event gear, merchant) reads it; FARM.steps do not.
 */
export const FARM_PACE = { gapMs: 20_000, minFast: 10, share: 0.5 } as const;
export const farmFast = (p: Profile, now: number): boolean => {
  const n = farmCount(p, now), f = p.farm && p.farm.day === arenaDay(now) ? Math.max(0, Math.floor(p.farm.fast ?? 0)) : 0;
  return f >= FARM_PACE.minFast && f >= n * FARM_PACE.share;
};

/** count one settled repeat win (a new day starts at 0) */
export function farmBump(p: Profile, now: number) {
  const day = arenaDay(now);
  if (!p.farm || p.farm.day !== day) p.farm = { day, n: 0 };
  const gap = p.farm.at === undefined ? Number.POSITIVE_INFINITY : now - p.farm.at;
  if (gap >= 0 && gap < FARM_PACE.gapMs) p.farm.fast = (p.farm.fast ?? 0) + 1;
  p.farm.at = now;
  p.farm.n++;
}

/** an old, hand-edited or garbage `farm` field becomes a clean one (or none) */
export function farmClean(p: Profile) {
  const f = p.farm as unknown;
  if (f === undefined) return;
  const o = f as Partial<FarmSave> | null;
  const day = Math.floor(Number(o?.day)), n = Math.floor(Number(o?.n));
  if (o && typeof o === 'object' && Number.isFinite(day) && Number.isFinite(n) && day >= 0 && n >= 0) {
    const nn = Math.min(n, 1_000_000), fast = Math.floor(Number(o.fast)), at = Math.floor(Number(o.at));
    p.farm = { day, n: nn };
    if (Number.isFinite(fast) && fast > 0) p.farm.fast = Math.min(fast, nn);
    if (Number.isFinite(at) && at > 0) p.farm.at = at;
  }
  else delete p.farm;
}

// ------------------------------------------------------------------ events and the wandering merchant on a beaten floor
/**
 * Gear from tower events and the wandering merchant's stock on a floor the account has already beaten
 * (floor <= stats.highestFloor). The first visit of a floor is untouched. A revisit is weaker at once and
 * weaker again the more repeat fights were won today (the same counter as FARM.steps, reset at 06:00 Thai).
 * Two tables by pace (farmFast): `slow` for a day played by hand, `fast` for fight after fight in quick succession.
 * `gear` = chance that an event's free item is really given (a miss leaves a little ore);
 * `tier` / `quality` = grades taken off the item (never below tier I / common);
 * `noShop` = the merchant has nothing left to sell.
 */
export interface SideStep { upTo: number; gear: number; tier: number; quality: number; noShop?: boolean }
export const FARM_SIDE: { slow: SideStep[]; fast: SideStep[]; missOre: number } = {
  slow: [
    { upTo: 30, gear: 0.6, tier: 0, quality: 0 },
    { upTo: 60, gear: 0.5, tier: 1, quality: 1 },
    { upTo: 100, gear: 0.35, tier: 1, quality: 1 },
    { upTo: Number.POSITIVE_INFINITY, gear: 0.15, tier: 2, quality: 2 },
  ],
  fast: [
    { upTo: 10, gear: 0.6, tier: 0, quality: 0 },
    { upTo: 20, gear: 0.55, tier: 0, quality: 0 },
    { upTo: 30, gear: 0.5, tier: 1, quality: 1 },
    { upTo: 40, gear: 0.4, tier: 1, quality: 1 },
    { upTo: 50, gear: 0.2, tier: 2, quality: 2 },
    { upTo: 99, gear: 0.1, tier: 3, quality: 3 },
    { upTo: Number.POSITIVE_INFINITY, gear: 0.02, tier: 3, quality: 3, noShop: true },
  ],
  missOre: 1,
};
export type SideCut = SideStep & { fast: boolean };
/** the cut for an event / merchant on this floor right now; undefined on a first visit */
export function sideCut(p: Profile, floor: number, now: number): SideCut | undefined {
  if (floor > p.stats.highestFloor) return undefined;
  const k = farmCount(p, now) + 1, fast = farmFast(p, now);
  const steps = fast ? FARM_SIDE.fast : FARM_SIDE.slow;
  return { ...(steps.find(s => k <= s.upTo) ?? steps[steps.length - 1]), fast };
}
