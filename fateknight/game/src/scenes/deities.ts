import { CLASSES } from '../core/data';
import meta from '../../public/assets/summon/deity/deity.json';

/**
 * Knight-deities of the summoning altar (presentation only; the owner's paintings, packed by art/deity_pack.py).
 * A Legendary-or-better pull calls the deity of the pulled knight's own family; higher tiers bring more
 * deities of OTHER families to stand with it. Who comes is decided from the results alone (a string hash
 * of the best pull), never from Math.random or the game rng, so a replay of the same batch looks the same.
 */

export const DEITY_FAMILIES = ['dragon', 'martial', 'guardian', 'ranged', 'holy', 'dark', 'arcane', 'elemental', 'assassin',
  'beast', 'spirit', 'summoner', 'mounted', 'eastern', 'mechanical', 'cosmic', 'strategic', 'mythical'] as const;
export type DeityFamily = (typeof DEITY_FAMILIES)[number];

/** anchor points in texture px: painted halo centre, head, eyes, chest, blessing hand, weapon hand / tip, belt, hem */
export interface DeityView {
  size: [number, number];
  halo: [number, number]; head: [number, number]; eyes: [number, number]; chest: [number, number]; bless: [number, number];
  weapon: [number, number]; tip: [number, number]; belt: [number, number]; hem: [number, number];
}
export interface DeityMeta { name: string; title: string; f: DeityView; s: DeityView }
export const DEITY = meta as unknown as Record<DeityFamily, DeityMeta>;

/** deities on screen per rarity (4 Legendary .. 7 Primordial); below Legendary none */
export const DEITY_COUNT = [0, 0, 0, 0, 1, 3, 5, 7];

export interface DeityPullLike { uuid: string; classId: string; rarity: number }

const isFam = (f: string | undefined): f is DeityFamily => !!f && (DEITY_FAMILIES as readonly string[]).includes(f);
export const familyOf = (classId: string): DeityFamily => {
  const f = CLASSES[classId]?.family;
  return isFam(f) ? f : 'holy';
};

/** FNV-1a, 32 bit */
export function hash32(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}

/**
 * The deities for a batch: [primary, ...extras], all different. The primary is the best pull's family.
 * Extras: first the families of the batch's other Legendary+ pulls (best first), then the rest of the
 * pantheon in an order shuffled by a hash of the best pull.
 */
export function pickDeities(pulls: DeityPullLike[], best: DeityPullLike): DeityFamily[] {
  const n = DEITY_COUNT[Math.max(0, Math.min(7, best.rarity))];
  if (!n) return [];
  const out: DeityFamily[] = [familyOf(best.classId)];
  const add = (f: DeityFamily) => { if (out.length < n && !out.includes(f)) out.push(f); };
  [...pulls].filter(p => p !== best && p.rarity >= 4).sort((a, b) => b.rarity - a.rarity).forEach(p => add(familyOf(p.classId)));
  // deterministic shuffle (xorshift seeded by the best pull)
  let s = hash32(`${best.uuid}|${best.classId}|${best.rarity}`) || 1;
  const rest = [...DEITY_FAMILIES];
  for (let i = rest.length - 1; i > 0; i--) {
    s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
    const j = s % (i + 1);
    [rest[i], rest[j]] = [rest[j], rest[i]];
  }
  rest.forEach(add);
  return out;
}
