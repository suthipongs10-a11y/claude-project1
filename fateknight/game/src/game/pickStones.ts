/**
 * หินเลือกตระกูล (family-pick stones): the Battle Pass's two top rewards (game/pass.ts). One stone is one summon whose
 * RARITY is fixed (Mythic 5 or Divine 6) and whose FAMILY the player chooses when using it; the class is uniform over
 * the chosen family's classes (game/stones.ts familyPool). It sits between the other two kinds of stone:
 *   หินตระกูล   fixes the family, rarity from the normal odds       (game/stones.ts)
 *   หินระดับ    fixes the rarity, class uniform over every family   (game/rarityStones.ts)
 *   หินเลือกตระกูล (this)  fixes both: an exact rarity in a family the player picks
 *
 * Like a rarity stone it stands outside the pity system and the summon RNG: a pull neither advances nor resets the
 * pity counters and never draws from the profile RNG (its class and rolls come from a stream derived from the save
 * seed and the new knight's id), so the normal summons draw exactly as if it had never happened.
 *
 * NOT TRADEABLE, at all: there is no market good for it (server/src/market.ts `describe` knows only items, resources,
 * family stones and rarity stones), the escrow's `takeAssets` has no key for it, mail cannot carry it, and a purchasable
 * product cannot contain it (core/shop.ts). It comes only from the pass's own reward table.
 *
 * Stored as plain counts per rarity (`p.pickStones`, key = rarity as a string, only "5" and "6" exist).
 */
import { rollKnight } from '../core/knight';
import { RARITY_TH } from '../core/knight';
import type { SummonResult } from '../core/meta';
import { Rng, seedState } from '../core/rng';
import type { Profile } from './profile';
import { familyPool, isStoneFamily } from './stones';

/** the rarities a pick stone exists for */
export const PICK_RARITIES = [5, 6] as const;
export const isPickRarity = (r: number) => (PICK_RARITIES as readonly number[]).includes(r);
export const pickStoneName = (r: number) => `หินเลือกตระกูล${RARITY_TH[r] ?? r}`;
/** the rule line shown wherever a pick-stone summon is offered */
export const PICK_RULE = 'การันตีระดับ + เลือกตระกูลเอง • คลาสสุ่มเท่ากันในตระกูลที่เลือก • ไม่นับรอบการันตี';
export const PICK_NOTE = 'หินเลือกตระกูลได้จากบัตรศึกเท่านั้น ซื้อขายหรือส่งต่อไม่ได้';

type PSave = Pick<Profile, 'pickStones'>;
export const pickStonesOf = (p: PSave, r: number) => p.pickStones?.[r] ?? 0;
export const totalPickStones = (p: PSave) => Object.values(p.pickStones ?? {}).reduce((a, b) => a + b, 0);

export function addPickStone(p: PSave, rarity: number, n = 1) {
  if (!isPickRarity(rarity) || !(n > 0)) return;
  const s = (p.pickStones ??= {});
  s[rarity] = (s[rarity] ?? 0) + Math.floor(n);
}
export function spendPickStone(p: PSave, rarity: number) {
  const s = (p.pickStones ??= {});
  s[rarity] = (s[rarity] ?? 0) - 1;
  if (s[rarity] <= 0) delete s[rarity];
}

/** the pull: exactly `rarity`, a class uniform over the family, on a stream of its own (save seed + the new knight's id) */
export function pickStonePull(seed: string, rarity: number, family: string, uuid: string): SummonResult {
  const r = new Rng(seedState(`${seed}|pstone|${uuid}`));
  const cls = r.pick(familyPool(family));
  return { knight: rollKnight(r, cls, uuid, rarity, 1), rolled: rarity };
}
export const pickFamilyOk = (family: string) => isStoneFamily(family) && familyPool(family).length > 0;

/** clean a loaded save's counts: missing = none, junk dropped */
export function normalizePickStones(p: PSave) {
  const s: Record<string, number> = {};
  if (p.pickStones && typeof p.pickStones === 'object') {
    for (const [r, n] of Object.entries(p.pickStones)) {
      const v = Math.floor(Number(n) || 0);
      if (isPickRarity(Number(r)) && v > 0) s[r] = v;
    }
  }
  if (Object.keys(s).length) p.pickStones = s; else delete p.pickStones;
}
