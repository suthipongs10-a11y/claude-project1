/**
 * หินตระกูล (family stones): one stone type per knight family. Using one is a single summon that is
 * guaranteed to be a knight of that family (uniform over the family's classes). Rarity is rolled with
 * the normal RARITY_ODDS and shares the normal pity counters: the stone guarantees the family, never
 * the rarity (profile.ts summonStone, core/meta.ts summonOne with a family pool).
 *
 * Sources (all rare):
 *   1. first clear of a family trial's stage 10            -> 1 stone of that family
 *   2. first clear of each big-boss floor (10, 20, 30, ...) -> 1 stone of a random family
 *   3. any later clear of a big boss                        -> STONE_BOSS_REPEAT_CHANCE of 1 random stone
 *   4. future event rewards: call grantStone(p, family, 'event:<id>') (once) or addStones (repeatable)
 *
 * Once-only grants are keyed in `p.stoneGrants` (key -> family given), so a source pays once however
 * often it is checked. Saves from before the stones get the stones of sources 1 and 2 they had already
 * cleared on load, once (retroStones, called from migrateProfile). The random family of a big-boss
 * first clear is a pure function of the save's seed and the boss key, so it is the same whether it is
 * paid live or retroactively, and it never draws from the profile RNG (summons and loot are untouched).
 * Repeat clears roll on their own stream seeded by the run seed and floor.
 *
 * A big-boss win ends the run as cleared (everything is banked at once), so boss stones go straight to
 * the save instead of the run's loot.
 *
 * Exchange: STONE_EXCHANGE_IN stones of any mix (not of the target family) -> 1 stone of a chosen family.
 */
import { ENCOUNTERS, ENEMIES } from '../core/data';
import { Rng, seedState } from '../core/rng';
import { trialFamilies, type TrialFamily } from '../core/trials';
import type { Profile, Result } from './profile';
import { STRETCHES } from './stretches';

export const STONE_TRIAL_STAGE = 10;
export const STONE_BOSS_REPEAT_CHANCE = 0.05;
export const STONE_EXCHANGE_IN = 3;
/** the rule line shown wherever a stone summon is offered */
export const STONE_RULE = 'การันตีตระกูล • ระดับสุ่มตามอัตราปกติ • นับการันตีร่วมกัน';

/** every family that has summonable knights, in collection-book order (18) */
export const stoneFamilies = (): TrialFamily[] => trialFamilies();
export const isStoneFamily = (f: string) => stoneFamilies().some(x => x.id === f);
/** the classes a stone of this family can give */
export const familyPool = (f: string): string[] => stoneFamilies().find(x => x.id === f)?.classes ?? [];
export const stoneName = (f: string) => `หินตระกูล${stoneFamilies().find(x => x.id === f)?.name ?? f}`;

type StoneSave = Pick<Profile, 'seed' | 'stones' | 'stoneGrants'>;
export const stonesOf = (p: Pick<Profile, 'stones'>, f: string) => p.stones?.[f] ?? 0;
export const totalStones = (p: Pick<Profile, 'stones'>) => Object.values(p.stones ?? {}).reduce((a, b) => a + b, 0);

/** add stones (repeatable sources) */
export function addStones(p: StoneSave, f: string, n = 1) {
  const s = (p.stones ??= {});
  s[f] = (s[f] ?? 0) + n;
}

/**
 * The single entry point for once-only rewards: gives 1 stone of `family` unless `key` already paid.
 * Returns true if it was given now. Event rewards use keys like 'event:<id>'.
 */
export function grantStone(p: StoneSave, family: string, key: string): boolean {
  const g = (p.stoneGrants ??= {});
  if (g[key]) return false;
  g[key] = family;
  addStones(p, family, 1);
  return true;
}

/** a family picked from a seed string alone (deterministic, independent of the profile RNG) */
export function seededFamily(seed: string, r = new Rng(seedState(seed))): string {
  return r.pick(stoneFamilies().map(f => f.id));
}

// ------------------------------------------------------------------ sources
export const trialStoneKey = (family: string) => `trial:${family}`;
export const bossStoneKey = (bossKey: string) => `boss:${bossKey}`;

/** the trial's last stage was cleared for the first time: that family's stone (once). Returns the family if given. */
export function trialStone(p: StoneSave, family: string, stage: number): string | undefined {
  if (stage < STONE_TRIAL_STAGE || !isStoneFamily(family)) return undefined;
  return grantStone(p, family, trialStoneKey(family)) ? family : undefined;
}

const bossOf = (enc: string) => ENCOUNTERS.find(e => e.id === enc)?.slots.find(id => id && ENEMIES[id]?.boss) ?? undefined;
/** the big boss met on floor 10 (its first-clear key carries no floor; deeper ones are `<id>@<floor>`) */
const FLOOR10_BOSS = bossOf(STRETCHES[0].bigBoss);
/** is this tower first-clear key (stats.bossFirst) a big-boss floor? */
export function isBigBossKey(key: string): boolean {
  const at = key.indexOf('@');
  if (at < 0) return key === FLOOR10_BOSS;
  const f = Number(key.slice(at + 1));
  return f > 0 && f % 10 === 0;
}

/** first clear of a big-boss floor: one stone of a family fixed by the save seed and the boss key (once) */
export function bossFirstStone(p: StoneSave, bossKey: string): string | undefined {
  if (!isBigBossKey(bossKey)) return undefined;
  const fam = seededFamily(`${p.seed}|fstone|${bossKey}`);
  return grantStone(p, fam, bossStoneKey(bossKey)) ? fam : undefined;
}

/** a later clear of a big boss: STONE_BOSS_REPEAT_CHANCE of a random stone, on the run's own stream */
export function bossRepeatStone(p: StoneSave, runSeed: string, floor: number): string | undefined {
  const r = new Rng(seedState(`${runSeed}|fstone|f${floor}`));
  if (!r.chance(STONE_BOSS_REPEAT_CHANCE)) return undefined;
  const fam = seededFamily('', r);
  addStones(p, fam, 1);
  return fam;
}

/**
 * Saves from before the stones: pay the stones of sources already cleared (trial stage 10, big-boss
 * first clears), each once. Safe to call on every load. Returns the families given now.
 */
export function retroStones(p: Profile): string[] {
  const got: string[] = [];
  for (const [fam, n] of Object.entries(p.train?.trials ?? {})) {
    const f = trialStone(p, fam, n);
    if (f) got.push(f);
  }
  for (const [key, done] of Object.entries(p.stats?.bossFirst ?? {})) {
    if (!done) continue;
    const f = bossFirstStone(p, key);
    if (f) got.push(f);
  }
  return got;
}

// ------------------------------------------------------------------ exchange
/** why this exchange cannot happen (undefined = it can). `give` = the families of the stones handed in. */
export function exchangeBlock(p: Profile, give: string[], target: string): string | undefined {
  if (p.run) return 'กำลังปีนหอคอยอยู่ — กลับฐานก่อน';
  if (!isStoneFamily(target)) return 'เลือกตระกูลที่ต้องการ';
  if (give.length !== STONE_EXCHANGE_IN) return `เลือกหินที่จะแลก ${STONE_EXCHANGE_IN} ก้อน (เลือกแล้ว ${give.length})`;
  if (give.includes(target)) return 'หินที่นำมาแลกต้องไม่ใช่ตระกูลเดียวกับที่ต้องการ';
  const need: Record<string, number> = {};
  for (const f of give) need[f] = (need[f] ?? 0) + 1;
  for (const [f, n] of Object.entries(need)) if (stonesOf(p, f) < n) return `${stoneName(f)}ไม่พอ (มี ${stonesOf(p, f)})`;
  return undefined;
}

export function exchangeStones(p: Profile, give: string[], target: string): Result {
  const why = exchangeBlock(p, give, target);
  if (why) return { ok: false, msg: why };
  for (const f of give) p.stones[f]--;
  for (const f of Object.keys(p.stones)) if (p.stones[f] <= 0) delete p.stones[f];
  addStones(p, target, 1);
  return { ok: true, msg: `แลกได้${stoneName(target)} 1 ก้อน` };
}
