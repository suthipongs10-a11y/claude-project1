/**
 * How one knight uses its family's painted kit (presentation only, no Phaser, never read by core/).
 *
 * Every knight of a family draws with the same six paintings (FxKit.ts). What keeps two knights apart is how the
 * pieces are used: how many strike copies fly and in what arrangement, how the impact pops in the skill's rhythm,
 * a light tint within the family palette, and how the ultimate's painting enters and finishes. All of it is chosen
 * deterministically from the knight's skill signature (sig/table.ts: travel, hit, rhythm, accent) and its class id,
 * so the same knight always looks the same. The mapping from (travel, hit) is many-to-one, so two skills of a family
 * can share a (strike, impact) arrangement; they still differ in rhythm, tint, scale and the signature emblem.
 */
import { KIT_PAL, type KitFamily } from './kitPal';
import { sigOf, type Hit, type Rhythm, type Travel } from './sig/table';

/** how the strike painting travels from the caster to the target */
export type StrikeWay = 'one' | 'arc' | 'lunge' | 'twin' | 'fan' | 'rain' | 'span' | 'skim' | 'weave' | 'chain';
/** how the burst painting lands on the target */
export type BurstWay = 'pop' | 'cross' | 'swell' | 'scatter' | 'ground' | 'drop' | 'implode' | 'stamp' | 'spin' | 'cone' | 'flurry';
/** how the ultimate's painting enters during the wind-up, and how it finishes at the release */
export type UltIn = 'rise' | 'descend' | 'sweep' | 'spin';
export type UltOut = 'slam' | 'pierce' | 'eclipse';

export interface KitVar {
  strike: StrikeWay;
  burst: BurstWay;
  /** impact beats: [delay ms, scale] */
  beats: [number, number][];
  /** a light multiply over the painting (0xffffff = untouched): white mixed toward a colour of the family / the knight */
  hue: number;
  /** overall size of this knight's painted pieces (0.92..1.14) */
  scale: number;
  ultIn: UltIn;
  ultOut: UltOut;
  /** the ultimate painting turns slightly while it is held (radians, signed) */
  ultTilt: number;
}

const STRIKE: Record<Travel, StrikeWay> = {
  arc: 'arc', thrust: 'lunge', arrow: 'one', orb: 'one', beam: 'span', wave: 'skim', chain: 'chain',
  rain: 'rain', disc: 'fan', twin: 'twin', dash: 'lunge', throw: 'arc', spiral: 'weave', bolt: 'span',
};
const BURST: Record<Hit, BurstWay> = {
  star: 'pop', cross: 'cross', pillar: 'swell', ring: 'swell', shards: 'scatter', spikes: 'ground', drop: 'drop',
  implode: 'implode', stamp: 'stamp', petals: 'spin', cone: 'cone', multi: 'flurry', aegis: 'pop',
};
export const BEATS: Record<Rhythm, [number, number][]> = {
  single: [[0, 1]], double: [[0, 0.9], [110, 0.75]], triple: [[0, 0.7], [80, 0.66], [160, 0.85]], delayed: [[0, 0.55], [170, 1.15]],
};

function hash(s: string, i = 0): number {
  let h = 2166136261 ^ i;
  for (let c = 0; c < s.length; c++) { h ^= s.charCodeAt(c); h = Math.imul(h, 16777619); }
  return ((h >>> 0) % 10000) / 10000;
}
/** a colour mixed toward white by `w` (0 = the colour, 1 = white): a tint that shifts painted art without darkening it */
export const toWhite = (c: number, w: number) => {
  const m = (v: number) => Math.round(v + (255 - v) * w);
  return (m((c >> 16) & 255) << 16) | (m((c >> 8) & 255) << 8) | m(c & 255);
};

const cache = new Map<string, KitVar>();
/** the knight's way with its family kit for this skill (undefined: not a knight's own skill, e.g. an enemy's) */
export function kitVar(classId: string, skillId: string): KitVar | undefined {
  const key = `${classId}|${skillId}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const s = sigOf(classId, skillId);
  if (!s) return undefined;
  const fam = s.knight.family as KitFamily, pal = KIT_PAL[fam];
  const h = (i: number) => hash(classId, i);
  // a light tint: the painting untouched, or shifted toward the family's main / accent colour or the knight's own accent
  const hues = [0xffffff, toWhite(pal.a, 0.62), toWhite(pal.b, 0.62), toWhite(s.knight.accent[0], 0.58)];
  const v: KitVar = {
    strike: STRIKE[s.sig.travel],
    burst: BURST[s.sig.hit],
    beats: BEATS[s.sig.rhythm],
    hue: hues[Math.floor(h(1) * hues.length)],
    scale: 0.92 + h(2) * 0.22,
    ultIn: (['rise', 'descend', 'sweep', 'spin'] as const)[Math.floor(h(3) * 4)],
    ultOut: (['slam', 'pierce', 'eclipse'] as const)[Math.floor(h(4) * 3)],
    ultTilt: (h(5) - 0.5) * 0.24,
  };
  cache.set(key, v);
  return v;
}
