/**
 * Tower depth, the game side (HANDOFF 9.12): builds the encounter a tower node really fights. Past floor 40 every
 * normal fight gets its floor chiefs (core/depth.ts chiefCount) put among the regular foes of the floor; every
 * fight carries `deep` (the floor), which switches on the depth rules of core/depth.ts inside createBattle: the
 * depth scale, a chief's stat steps and every big boss's retinue and ward. Pure: same arguments, same encounter.
 */
import { CHIEFS, ENEMIES, type EncounterDef, type ChiefSpec } from '../core/data';
import { CHIEF_RING } from '../core/roster';
import { chiefCount } from '../core/depth';
import { Rng, seedState } from '../core/rng';
import type { NodeKind } from '../core/meta';

/** which 20-floor band a floor lies in for the chiefs (floors 41-60 are band 0) */
export const chiefBand = (floor: number) => Math.max(0, Math.floor((floor - 41) / 20));
/**
 * The four creatures of a band: the chief ring (core/rosterNames.ts CHIEF_RING, 16 creatures) read four at a time, the
 * start moving on by one every fourth band so the sets differ on the second lap too. Bands 0-3 show all 16 once.
 */
export function chiefSet(floor: number): ChiefSpec[] {
  const b = chiefBand(floor);
  const at = (b * 4 + Math.floor(b / 4)) % CHIEF_RING.length;
  return [0, 1, 2, 3].map(i => CHIEFS.find(c => c.n === CHIEF_RING[(at + i) % CHIEF_RING.length])!);
}
/** the chiefs of floor `floor`: `count` distinct ones out of the band's four, picked by a seeded shuffle */
export function chiefsFor(floor: number, seed: string): ChiefSpec[] {
  const n = chiefCount(floor);
  if (!n) return [];
  const pool = chiefSet(floor);
  const r = new Rng(seedState(`chief-${seed}-${floor}`));
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(r.next() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  return pool.slice(0, n);
}

/** a regular foe's weight when a chief needs its place: the weakest (lowest base HP) goes first */
const weight = (id: string | null) => (id ? ENEMIES[id].hp : Infinity);

/**
 * `enc` of a node on `floor`, with the depth rules on and (on a normal, elite or recovery node past floor 40) its
 * chiefs placed: a melee chief in an empty front place, a ranged one in an empty back place, else in any empty place,
 * else it takes the place of the weakest regular foe of its row (then of the whole line).
 */
export function depthEncounter(enc: EncounterDef, floor: number, kind: NodeKind | string, seed: string): EncounterDef {
  const out: EncounterDef = { ...enc, slots: [...enc.slots], deep: floor };
  if (kind === 'boss') return out;
  for (const c of chiefsFor(floor, seed)) {
    const front = ENEMIES[c.id].range === 'melee';
    const row = front ? [0, 1] : [2, 3, 4];
    const rest = [0, 1, 2, 3, 4].filter(i => !row.includes(i));
    const empty = [...row, ...rest].find(i => !out.slots[i]);
    if (empty !== undefined) { out.slots[empty] = c.id; continue; }
    const free = (list: number[]) => list.filter(i => !ENEMIES[out.slots[i]!].chief);
    const pick = (list: number[]) => list.sort((a, b) => weight(out.slots[a]) - weight(out.slots[b]) || a - b)[0];
    const at = free(row).length ? pick(free(row)) : free([...row, ...rest]).length ? pick(free([...row, ...rest])) : undefined;
    if (at !== undefined) out.slots[at] = c.id;
  }
  return out;
}
