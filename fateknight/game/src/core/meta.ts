/**
 * Meta-progression formulas: summoning odds + pity (ch.04), EXP curve (ch.06), rewards (ch.18),
 * Legacy Soul (ch.19). Pure functions over plain data so they are unit-testable.
 */
import { CLASSES } from './data';
import { rollKnight, type KnightInstance } from './knight';
import { Rng } from './rng';

// ------------------------------------------------------------------ summoning
/** rarity odds in percent, index = rarity 0 (Common) .. 7 (Primordial) */
export const RARITY_ODDS = [40, 25, 18, 10, 5, 1.5, 0.45, 0.05];
export const SUMMON_COST = 100; // Soul Shards per normal summon
export const PITY_EPIC = 20; // 20 misses -> 21st is at least Epic
export const PITY_LEGEND = 60; // 60 misses -> 61st is at least Legendary
export const SUMMON_POOL = Object.keys(CLASSES);

export interface Pity { sinceEpic: number; sinceLegend: number }

export interface SummonResult { knight: KnightInstance; pity?: 'epic' | 'legendary'; rolled: number }

export function rollRarity(rng: Rng): number {
  let r = rng.next() * 100;
  for (let i = 0; i < RARITY_ODDS.length; i++) {
    r -= RARITY_ODDS[i];
    if (r < 0) return i;
  }
  return 0;
}

/**
 * one summon; mutates pity. Higher pity wins first (GDD). `pool` is the classes the knight is picked
 * from (uniformly): the whole summon pool for a normal pull, one family's classes for a family stone
 * (core/stones.ts). Rarity and pity work the same either way; a normal pull's RNG draws are unchanged.
 */
export function summonOne(rng: Rng, pity: Pity, uuid: string, pool: readonly string[] = SUMMON_POOL): SummonResult {
  const rolled = rollRarity(rng);
  let rarity = rolled;
  let by: SummonResult['pity'];
  if (pity.sinceLegend + 1 > PITY_LEGEND && rarity < 4) { rarity = 4; by = 'legendary'; }
  else if (pity.sinceEpic + 1 > PITY_EPIC && rarity < 3) { rarity = 3; by = 'epic'; }
  pity.sinceEpic = rarity >= 3 ? 0 : pity.sinceEpic + 1;
  pity.sinceLegend = rarity >= 4 ? 0 : pity.sinceLegend + 1;
  const cls = rng.pick(pool);
  return { knight: rollKnight(rng, cls, uuid, rarity, 1), pity: by, rolled };
}

// ------------------------------------------------------------------ EXP / levels
export const LEVEL_CAP = 120; // the tower has no top floor; past the cap, gear and Fate carry the climb
/** Lv.1-100 stay on the original curve; Lv.101-120 are the "late" levels with a steeper price (see expToNext, trainGold) */
export const LEVEL_SOFT = 100;
const expBase = (L: number) => 35 + 12 * L + 2 * L * L;
/** late-level multipliers, built by repeated multiplication (no Math.pow: the same bits in every engine) */
const lateTable = (first: number, ratio: number): number[] => {
  const t: number[] = [1];
  let m = first;
  for (let i = 1; i <= LEVEL_CAP - LEVEL_SOFT; i++) { t.push(m); m *= ratio; }
  return t;
};
/**
 * Wider EXP bars from Lv.50: every 10 levels the bar grows again, by a rate that itself grows
 * (Lv.50-59 +10%, 60-69 +20% more, 70-79 +30% more, 80-89 +40%, 90-99 +50%; cumulative x1.10, x1.32, x1.716,
 * x2.4024, x3.6036). Lv.100+ keep the 90s factor under the late table below. Built by repeated multiplication.
 */
export const EXP_BAND = { from: 50, every: 10, first: 0.1, add: 0.1 } as const;
const bandTable = (): number[] => {
  const t: number[] = [];
  let m = 1;
  for (let b = 0; EXP_BAND.from + b * EXP_BAND.every < LEVEL_SOFT; b++) { m *= 1 + EXP_BAND.first + EXP_BAND.add * b; t.push(m); }
  return t;
};
const EXP_BANDS = bandTable();
/** the band factor of level L (1 below Lv.50) */
export const expBand = (L: number): number => (L < EXP_BAND.from ? 1 : EXP_BANDS[Math.min(EXP_BANDS.length - 1, Math.floor((L - EXP_BAND.from) / EXP_BAND.every))]);
/** EXP to leave level L: Lv.1-49 the base curve; Lv.50+ times the band factor; the step 100->101 costs x3 more and each later step x1.18 more */
const EXP_LATE = lateTable(3, 1.18);
export const expToNext = (L: number) => Math.round(expBase(L) * expBand(L) * (L >= LEVEL_SOFT ? EXP_LATE[L - LEVEL_SOFT + 1] ?? EXP_LATE[EXP_LATE.length - 1] : 1));
/** team EXP of a battle on floor F (split between surviving participants) */
export const battleExp = (F: number, kind: NodeKind) => Math.round((35 + 12 * F + 2 * F * F) * (kind === 'boss' ? 2.5 : kind === 'elite' ? 1.5 : 1) * EXP_TUNE);
/** P1: runs are only 5 floors, so battle EXP is scaled up to keep leveling moving between Training sessions */
export const EXP_TUNE = 2.5;

/** adds EXP, levels up; returns levels gained */
export function grantExp(k: KnightInstance, xp: number): number {
  let gained = 0;
  k.xp += xp;
  while (k.level < LEVEL_CAP && k.xp >= expToNext(k.level)) {
    k.xp -= expToNext(k.level);
    k.level++;
    gained++;
  }
  if (k.level >= LEVEL_CAP) k.xp = 0;
  return gained;
}

/** Training Ground: 1 EXP Crystal (500 EXP) + gold */
export const CRYSTAL_EXP = 500;
/** gold per training of a level-L knight: 20 + 10L up to Lv.100; the training that leaves Lv.100+ is x3 at 100 growing x1.10 a level */
const GOLD_LATE = lateTable(3, 1.1);
export const trainGold = (L: number) => Math.round((20 + 10 * L) * (L >= LEVEL_SOFT ? GOLD_LATE[L - LEVEL_SOFT + 1] ?? GOLD_LATE[GOLD_LATE.length - 1] : 1));
/** mentor bonus: a knight 15+ levels above in the roster gives +20% */
export const MENTOR_GAP = 15;

// ------------------------------------------------------------------ rewards
export type NodeKind = 'battle' | 'elite' | 'boss' | 'rest' | 'event' | 'shop' | 'recovery';

export interface Loot { gold: number; shards: number; crystals: number; expCrystals: number; ore: number; fateStones: number; bossCore: number;
  /** refine ores and charms (core/refine.ts REFINE.sources.tower; game/tower.ts finishBattle adds them) */
  oreRare: number; oreStar: number; smithCharm: number }
export const emptyLoot = (): Loot => ({ gold: 0, shards: 0, crystals: 0, expCrystals: 0, ore: 0, fateStones: 0, bossCore: 0, oreRare: 0, oreStar: 0, smithCharm: 0 });

export function battleLoot(F: number, kind: NodeKind): Loot {
  const mul = kind === 'boss' ? 3 : kind === 'elite' ? 1.5 : 1;
  return {
    gold: Math.round((25 + 8 * F) * mul),
    shards: Math.round((8 + Math.floor(F / 5)) * mul * SHARD_TUNE),
    crystals: 0,
    expCrystals: kind === 'boss' ? 2 : kind === 'elite' ? 1 : 0,
    ore: kind === 'boss' ? 6 : kind === 'elite' ? 3 : 1,
    fateStones: 0,
    bossCore: 0, // big bosses only (tower.ts finishBattle)
    oreRare: 0, oreStar: 0, smithCharm: 0, // refine drops (tower.ts finishBattle, own seeded stream)
  };
}
/** P1: 5-floor runs give too few shards for the GDD target of 1-3 summons per run */
export const SHARD_TUNE = 2;
export const itemDropChance = (kind: NodeKind) => (kind === 'boss' ? 1 : kind === 'elite' ? 0.7 : 0.35);

// ------------------------------------------------------------------ legacy
export interface Career { encounters: number; kills: number; bossKills: number; highestFloor: number; dmg: number; heal: number; guarded: number }
export const emptyCareer = (): Career => ({ encounters: 0, kills: 0, bossKills: 0, highestFloor: 0, dmg: 0, heal: 0, guarded: 0 });

/**
 * GDD: floor(level/10) + uniqueBossKills x 2 + floor(highestFloor/10) + honor, max 30, needs >= 5 encounters.
 * P1 only has 5 floors and Lv.30, so level and floor terms use /5 and the encounter gate is 3.
 */
export function legacyFor(level: number, c: Career): number {
  if (c.encounters < 3) return 0;
  const honor = (c.kills >= 10 ? 1 : 0) + (c.dmg >= 5000 ? 1 : 0) + (c.heal >= 2000 ? 1 : 0) + (c.guarded >= 10 ? 1 : 0);
  return Math.min(30, Math.floor(level / 5) + Math.min(1, c.bossKills) * 2 + Math.floor(c.highestFloor / 5) + honor + 1);
}

export interface Research { id: string; name: string; desc: string; max: number; cost: (lvl: number) => number }
export const RESEARCH: Research[] = [
  { id: 'sword_memory', name: 'ความทรงจำแห่งดาบ', desc: 'พลังโจมตีทุกอัศวิน +2% ต่อขั้น', max: 3, cost: l => 4 + 4 * l },
  { id: 'guardian_vow', name: 'ปณิธานผู้พิทักษ์', desc: 'HP ทุกอัศวิน +3% ต่อขั้น', max: 3, cost: l => 4 + 4 * l },
  { id: 'fallen_lessons', name: 'บทเรียนผู้ล่วงลับ', desc: 'EXP จากการต่อสู้ +10% ต่อขั้น', max: 3, cost: l => 3 + 3 * l },
  { id: 'soul_echo', name: 'เสียงสะท้อนวิญญาณ', desc: 'หินวิญญาณจากการต่อสู้ +10% ต่อขั้น', max: 3, cost: l => 5 + 5 * l },
];
