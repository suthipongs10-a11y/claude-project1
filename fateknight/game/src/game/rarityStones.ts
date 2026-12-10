/**
 * หินระดับ (rarity stones): one stone type per knight rarity from Epic (3) up to Divine (6). Using one
 * is a single summon that is guaranteed to be exactly that rarity; the class is uniform over the whole
 * summon pool (every family). There is no Primordial (7) stone: the top rarity stays a normal-summon
 * pull only. The complement of the family stones (game/stones.ts), which fix the family
 * and leave the rarity to the normal odds.
 *
 * Outside the pity system and the summon RNG: a rarity-stone pull neither advances nor resets the pity
 * counters, and it never draws from the profile RNG (its class and rolls come from a stream derived from
 * the save seed and the knight's id), so normal summons draw exactly as if it had never happened.
 *
 * Stored as plain counts per rarity (`p.rarityStones`, key = rarity index as a string, e.g. { "4": 1 }) so
 * they can later be traded or sold in packs. No exchange between rarities (3 -> 1 upgrades would be a way
 * around the odds).
 *
 * Sources (deliberately few):
 *   1. first clear of the floor-40 big boss -> 1 stone of rarity RSTONE_BOSS_RARITY (once per save)
 *   2. quests / events later: grantRarityStone(p, rarity, 'quest:<id>') (once per key) or without a key
 *      (repeatable)
 * Saves that cleared floor 40 before the stones existed get theirs on load, once (retroRarityStones,
 * called from migrateProfile).
 */
import { RARITIES, RARITY_TH, rollKnight } from '../core/knight';
import { SUMMON_POOL, type SummonResult } from '../core/meta';
import { Rng, seedState } from '../core/rng';
import type { Profile } from './profile';

/** the rarities a stone exists for: Epic .. Divine. Never the top rarity (Primordial, 7): it comes only from normal summons */
export const RSTONE_RARITIES = [3, 4, 5, 6] as const;
export const RSTONE_TOP_NOTE = 'ระดับปฐมกาลได้จากการอัญเชิญปกติเท่านั้น';
export const RSTONE_BOSS_FLOOR = 40;
export const RSTONE_BOSS_RARITY = 4;
/** the rule line shown wherever a rarity-stone summon is offered */
export const RSTONE_RULE = 'การันตีระดับ • คลาสสุ่มจากทุกตระกูล • ไม่นับรอบการันตี';
export const RSTONE_NO_EXCHANGE = 'หินระดับแลกเปลี่ยนกันไม่ได้ (ไม่มีการรวม 3 → 1)';
/** knight rarity colours (ui.css --r0..--r7, SummonScene RARITY_COL) */
export const RSTONE_COL = ['#b9b4c4', '#7cd98a', '#6aa8ff', '#c07cff', '#ffb040', '#ff5a8a', '#fff2a0', '#7ff3ff'];

export const isRarityStone = (r: number) => (RSTONE_RARITIES as readonly number[]).includes(r);
export const rarityStoneName = (r: number) => `หินระดับ${RARITY_TH[r] ?? r}`;
/** file name (no extension) of the icon: art/stone_src/rstone_<rarity>.png or the placeholder */
export const rarityStoneArt = (r: number) => `rstone_${(RARITIES[r] ?? String(r)).toLowerCase()}`;

type RSave = Pick<Profile, 'rarityStones' | 'rarityStoneGrants'>;
export const rarityStonesOf = (p: Pick<Profile, 'rarityStones'>, r: number) => p.rarityStones?.[r] ?? 0;
export const totalRarityStones = (p: Pick<Profile, 'rarityStones'>) => Object.values(p.rarityStones ?? {}).reduce((a, b) => a + b, 0);

/** add stones (repeatable sources, packs, trades) */
export function addRarityStones(p: RSave, rarity: number, n = 1) {
  if (!isRarityStone(rarity) || !(n > 0)) return;
  const s = (p.rarityStones ??= {});
  s[rarity] = (s[rarity] ?? 0) + Math.floor(n);
}

/**
 * The entry point for rewards: gives 1 stone of `rarity`. With a `key` it pays only once per save
 * (quest rewards use keys like 'quest:<id>'); without one it always pays. Returns true if given now.
 */
export function grantRarityStone(p: RSave, rarity: number, key?: string): boolean {
  if (!isRarityStone(rarity)) return false;
  if (key !== undefined) {
    const g = (p.rarityStoneGrants ??= {});
    if (g[key] !== undefined) return false;
    g[key] = rarity;
  }
  addRarityStones(p, rarity, 1);
  return true;
}

/** take one stone (the caller has checked there is one) */
export function spendRarityStone(p: RSave, rarity: number) {
  const s = (p.rarityStones ??= {});
  s[rarity] = (s[rarity] ?? 0) - 1;
  if (s[rarity] <= 0) delete s[rarity];
}

/**
 * The pull itself: exactly `rarity`, a class uniform over `pool`, on a stream of its own (seeded from the
 * save seed and the new knight's id) so the profile RNG and the pity counters are untouched.
 */
export function rarityStonePull(seed: string, rarity: number, uuid: string, pool: readonly string[] = SUMMON_POOL): SummonResult {
  const r = new Rng(seedState(`${seed}|rstone|${uuid}`));
  const cls = r.pick(pool);
  return { knight: rollKnight(r, cls, uuid, rarity, 1), rolled: rarity };
}

// ------------------------------------------------------------------ sources
export const bossRarityKey = (floor: number) => `boss:f${floor}`;
const keyFloor = (bossKey: string) => { const at = bossKey.indexOf('@'); return at < 0 ? 0 : Number(bossKey.slice(at + 1)); };

/** first clear of a big boss (tower first-clear key): the floor-40 one pays a rarity stone, once. Returns the rarity given. */
export function bossRarityStone(p: RSave, bossKey: string): number | undefined {
  if (keyFloor(bossKey) !== RSTONE_BOSS_FLOOR) return undefined;
  return grantRarityStone(p, RSTONE_BOSS_RARITY, bossRarityKey(RSTONE_BOSS_FLOOR)) ? RSTONE_BOSS_RARITY : undefined;
}

/** saves from before the rarity stones: pay those of sources already cleared, once. Safe on every load. */
export function retroRarityStones(p: Profile): number[] {
  const got: number[] = [];
  for (const [key, done] of Object.entries(p.stats?.bossFirst ?? {})) {
    if (!done) continue;
    const r = bossRarityStone(p, key);
    if (r !== undefined) got.push(r);
  }
  return got;
}

/** clean a loaded save's counts: missing = none, junk dropped */
export function normalizeRarityStones(p: RSave) {
  const s: Record<string, number> = {};
  if (p.rarityStones && typeof p.rarityStones === 'object') {
    for (const [r, n] of Object.entries(p.rarityStones)) {
      const v = Math.floor(Number(n) || 0);
      if (isRarityStone(Number(r)) && v > 0) s[r] = v;
    }
  }
  p.rarityStones = s;
  if (!p.rarityStoneGrants || typeof p.rarityStoneGrants !== 'object') p.rarityStoneGrants = {};
}
