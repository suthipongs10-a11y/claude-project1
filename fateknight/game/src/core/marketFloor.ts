/**
 * The lowest unit price the market accepts for a good (Gold).
 *
 * Why: without a floor a second account can hand everything it farms to a main account for 1 Gold a piece.
 * The floor makes such a hand-over cost the receiver about what the goods are worth, so it stops being a
 * free transfer. It is a floor only: sellers may ask any higher price.
 *
 * Stack prices follow the arena shop's own ratios (ore 4 coins, EXP crystal 50, oridian ore 60, star ore 220,
 * smith charm 400) at 5 Gold a coin; gear uses its base value (twice what salvage pays).
 */
import { itemValue, type Item } from './items';

export const RES_FLOOR: Record<string, number> = {
  ore: 20, recallSeals: 150, expCrystals: 250, fateStones: 300, oreRare: 300, bossCore: 1000, oreStar: 1100, smithCharm: 2000,
};
/** a family stone: one summon with the family guaranteed */
export const FAMILY_STONE_FLOOR = 2000;
/** rarity stones by rarity index (3 Epic, 4 Legendary, 5 Mythic, 6 Divine) */
export const RARITY_STONE_FLOOR: Record<number, number> = { 3: 5000, 4: 20_000, 5: 80_000, 6: 300_000 };

export type FloorKind = 'item' | 'res' | 'stone' | 'rstone';

/** the lowest price for one unit; gear needs the item (or the lowest item an order would accept) */
export function minPrice(kind: FloorKind, key: string, item?: { quality: number; tier: number; plus: number }): number {
  if (kind === 'item') return item ? Math.max(1, itemValue(item as Item)) : 1;
  if (kind === 'res') return RES_FLOOR[key] ?? 1;
  if (kind === 'stone') return FAMILY_STONE_FLOOR;
  return RARITY_STONE_FLOOR[Number(key)] ?? 1;
}
