/**
 * ตีบวก (refine), Ragnarok style: every number of the refine system lives in REFINE below, so the owner
 * can retune it without touching code.
 *
 *  - +1..+5 always succeed and cost exactly what enhancement cost before (gold 80 x 1.45^n x tier, common
 *    ore 2n x tier) and give exactly the same power (+10% base per level).
 *  - +6..+10 may fail. Each attempt takes the ore of its band (rare ore for +6..+8, meteor ore for +9..+10)
 *    and gold that grows with the level, the tier and the quality. Ore and gold are spent whatever happens.
 *  - A failure does what `fail` of the attempted level says: 'keep' (nothing else lost), 'downgrade' (the
 *    item drops one level) or 'destroy' (the item is gone; classic Ragnarok, off by default).
 *  - ยันต์ช่างตีเหล็ก (blacksmith charm), ticked before an attempt at +charmFrom or higher where a failure
 *    would cost more than the ore: on failure the item keeps its level. It never raises the chance and is
 *    spent with the attempt.
 *  - All ores and charms are plain Profile.res counters (tradeable like any other resource).
 *
 * The roll itself is in game/profile.ts (refine): the profile RNG offline, the server's fresh CSPRNG state
 * online (the client never decides the outcome there). A 100% step draws no random number.
 */
import type { Item } from './items';

export type RefineFail = 'keep' | 'downgrade' | 'destroy';
/** the three refine ores (Profile.res keys). `ore` is the old common ore, kept as is */
export type RefineOre = 'ore' | 'oreRare' | 'oreStar';
export type RefineRes = RefineOre | 'smithCharm';

export interface RefineStep {
  /** the level this attempt is for (the item is at to - 1) */
  to: number;
  /** success chance 0..1 */
  chance: number;
  /** which ore and how many; perTier = multiplied by the item's tier */
  ore: RefineOre;
  oreN: number;
  orePerTier: boolean;
  /** gold per tier before the quality factor */
  gold: number;
  /** quality factor: gold x (1 + qGold x quality) */
  qGold: number;
  /** what a failure does (without a charm) */
  fail: RefineFail;
  /** base-stat multiplier this level adds (+0.10 = +10% of the base) */
  bonus: number;
}

/** the old (pre-refine) gold curve: 80 x 1.45^n per tier. Kept bit-for-bit for +1..+5 */
const oldGold = (n: number) => 80 * Math.pow(1.45, n);
const safe = (to: number): RefineStep => ({ to, chance: 1, ore: 'ore', oreN: 2 * to, orePerTier: true, gold: oldGold(to), qGold: 0, fail: 'keep', bonus: 0.1 });

export const REFINE = {
  /** highest refine level */
  cap: 10,
  /** steps[n - 1] is the attempt from +(n-1) to +n */
  steps: [
    safe(1), safe(2), safe(3), safe(4), safe(5),
    { to: 6, chance: 0.8, ore: 'oreRare', oreN: 1, orePerTier: false, gold: 600, qGold: 0.1, fail: 'keep', bonus: 0.12 },
    { to: 7, chance: 0.65, ore: 'oreRare', oreN: 2, orePerTier: false, gold: 700, qGold: 0.1, fail: 'keep', bonus: 0.12 },
    { to: 8, chance: 0.5, ore: 'oreRare', oreN: 3, orePerTier: false, gold: 800, qGold: 0.1, fail: 'downgrade', bonus: 0.12 },
    { to: 9, chance: 0.35, ore: 'oreStar', oreN: 1, orePerTier: false, gold: 950, qGold: 0.1, fail: 'downgrade', bonus: 0.12 },
    { to: 10, chance: 0.2, ore: 'oreStar', oreN: 2, orePerTier: false, gold: 1100, qGold: 0.1, fail: 'downgrade', bonus: 0.12 },
  ] as RefineStep[],
  /** the charm can be ticked from this attempted level on (and only where a failure would cost a level or the item) */
  charmFrom: 6,
  /** name glow tiers (presentation only): +7 and +10 */
  glow: [7, 10],
  /** where the new ores and the charm come from (all chances 0..1; fractional counts pay floor + a chance of one more) */
  sources: {
    tower: {
      /** rare ore from elite / mini-boss wins from this floor on (mid floors) */
      rareFrom: 11,
      eliteRare: 0.1,
      bossRare: 0.3,
      /** every big-boss win (floor % 10 === 0): rare ore count, meteor ore chance; first clear: 1 meteor + 1 charm */
      bigRare: 2,
      bigStar: 0.35,
      firstStar: 1,
      firstCharm: 1,
    },
    /** salvage: rare ore per quality index, meteor ore chance per quality index (top two qualities only) */
    salvageRare: [0, 0, 0, 1, 2, 3],
    salvageStar: [0, 0, 0, 0, 0.05, 0.12],
    /** quest writ rewards per tier and rank (expected counts) */
    quest: {
      city: { B: { rare: 0.5 }, A: { rare: 1, charm: 0.03 }, S: { rare: 1.5, star: 0.1, charm: 0.05 } },
      empire: { A: { rare: 2, star: 0.15, charm: 0.1 }, S: { rare: 2, star: 0.4, charm: 0.15 }, SS: { rare: 3, star: 0.7, charm: 0.25 } },
    } as Record<string, Record<string, { rare?: number; star?: number; charm?: number }>>,
  },
  /** online import: plus above this is cut down to it (a local save cannot prove its refine rolls) */
  importMax: 7,
};

export const REFINE_ORE_TH: Record<RefineRes, string> = { ore: 'แร่เหล็กกล้า', oreRare: 'แร่โอริเดียน', oreStar: 'แร่ดาวตก', smithCharm: 'ยันต์ช่างตีเหล็ก' };

/** the highest level reached without any risk (the run of 100% steps from +0: +5 by default) */
export const safeCap = () => { let n = 0; while (n < REFINE.cap && REFINE.steps[n].chance >= 1) n++; return n; };

/** the attempt from `plus` to plus + 1 (undefined at the cap) */
export const refineStep = (plus: number): RefineStep | undefined => (plus >= 0 && plus < REFINE.cap ? REFINE.steps[plus] : undefined);

/** base-stat multiplier of an item at `plus` (1 + the sum of the levels' bonuses; +0..+5 = 1 + 0.1 x plus exactly) */
export function plusMulOf(plus: number): number {
  if (plus <= 5) return 1 + 0.1 * plus; // the old formula, bit for bit
  let m = 1 + 0.1 * 5;
  for (let n = 6; n <= Math.min(plus, REFINE.cap); n++) m += REFINE.steps[n - 1].bonus;
  return m;
}

export interface RefineCost { gold: number; ore: RefineOre; oreN: number; chance: number; fail: RefineFail }
export function refineCost(it: Pick<Item, 'plus' | 'tier' | 'quality'>): RefineCost | undefined {
  const s = refineStep(it.plus);
  if (!s) return undefined;
  return {
    gold: Math.round(s.gold * it.tier * (1 + s.qGold * it.quality)),
    ore: s.ore,
    oreN: s.oreN * (s.orePerTier ? it.tier : 1),
    chance: s.chance,
    fail: s.fail,
  };
}

/** can a charm matter on this attempt (a failure would cost a level or the item)? */
export const charmUseful = (plus: number) => {
  const s = refineStep(plus);
  return !!s && s.to >= REFINE.charmFrom && s.chance < 1 && s.fail !== 'keep';
};

/** the level after a failed attempt from `plus` (undefined = destroyed) */
export function failedLevel(plus: number, charm: boolean): number | undefined {
  const s = refineStep(plus)!;
  if (charm && charmUseful(plus)) return plus;
  return s.fail === 'keep' ? plus : s.fail === 'downgrade' ? Math.max(0, plus - 1) : undefined;
}

/** plain Thai: what a failure does at this attempt */
export function failText(plus: number, charm = false): string {
  const s = refineStep(plus);
  if (!s || s.chance >= 1) return 'สำเร็จแน่นอน ไม่มีล้มเหลว';
  const after = failedLevel(plus, charm);
  if (charm && charmUseful(plus)) return `ถ้าตีไม่ติด: ยันต์คุ้มครอง ไอเทมคงอยู่ที่ +${plus} (เสียแร่ Gold และยันต์)`;
  if (after === undefined) return 'ถ้าตีไม่ติด: ไอเทมแตกหายไปถาวร! (เสียแร่และ Gold ด้วย)';
  if (after < plus) return `ถ้าตีไม่ติด: ระดับลดลงเหลือ +${after} (เสียแร่และ Gold)`;
  return `ถ้าตีไม่ติด: ไอเทมคงเดิมที่ +${plus} เสียแค่แร่และ Gold`;
}

/** glow tier of an item name: 0 none, 1 from +7, 2 at +10 (presentation only) */
export const glowTier = (plus: number) => REFINE.glow.filter(g => plus >= g).length;

/**
 * Expected attempts, ore, gold-per-tier steps and charms to go from `from` to `to`, using a charm on every
 * attempt where it matters when `charms` is set. Exact (solves the Markov chain by value iteration).
 */
export function expectedRefine(from: number, to: number, charms: boolean, it: Pick<Item, 'tier' | 'quality'> = { tier: 1, quality: 0 }) {
  type V = { attempts: number; gold: number; charm: number; ore: Record<RefineOre, number>; destroyed: number };
  const zero = (): V => ({ attempts: 0, gold: 0, charm: 0, ore: { ore: 0, oreRare: 0, oreStar: 0 }, destroyed: 0 });
  let E: V[] = Array.from({ length: REFINE.cap + 1 }, zero);
  for (let iter = 0; iter < 20000; iter++) {
    const next: V[] = Array.from({ length: REFINE.cap + 1 }, zero);
    for (let k = 0; k < to; k++) {
      const s = refineStep(k)!;
      const c = refineCost({ plus: k, ...it })!;
      const useCharm = charms && charmUseful(k);
      const fl = failedLevel(k, useCharm);
      const win = E[k + 1], lose = fl === undefined ? zero() : E[fl];
      const v = next[k];
      v.attempts = 1 + s.chance * win.attempts + (1 - s.chance) * lose.attempts;
      v.gold = c.gold + s.chance * win.gold + (1 - s.chance) * lose.gold;
      v.charm = (useCharm ? 1 : 0) + s.chance * win.charm + (1 - s.chance) * lose.charm;
      for (const o of ['ore', 'oreRare', 'oreStar'] as RefineOre[]) v.ore[o] = (c.ore === o ? c.oreN : 0) + s.chance * win.ore[o] + (1 - s.chance) * lose.ore[o];
      v.destroyed = (fl === undefined ? 1 - s.chance : 0) + s.chance * win.destroyed + (1 - s.chance) * (fl === undefined ? 0 : lose.destroyed);
    }
    E = next;
  }
  return E[from];
}
