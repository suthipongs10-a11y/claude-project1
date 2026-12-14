/** Knight instances and stat derivation (GDD ch.05). */
import { CLASSES, type StatKey } from './data';
import { Rng } from './rng';

export const STAT_KEYS: StatKey[] = ['STR', 'VIT', 'DEF', 'AGI', 'INT', 'WIS', 'DEX', 'LUK'];
export const RARITIES = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary', 'Mythic', 'Divine', 'Primordial'] as const;
export const GROWTH = ['D', 'C', 'B', 'A', 'S'] as const;
export const RARITY_TH = ['ธรรมดา', 'ชำนาญ', 'หายาก', 'มหากาพย์', 'ตำนาน', 'เทพนิยาย', 'เทพ', 'ปฐมกาล'] as const;
export type Growth = (typeof GROWTH)[number];
const GROWTH_MUL: Record<Growth, number> = { D: 0.85, C: 1.0, B: 1.15, A: 1.3, S: 1.5 };

export type LifeState = 'healthy' | 'injured' | 'severe' | 'fallen';

export interface KnightInstance {
  uuid: string;
  classId: string;
  name: string;
  rarity: number; // 0..7
  growth: Growth;
  rolls: Record<StatKey, number>; // 0.90 .. 1.10
  level: number;
  xp: number;
  life: LifeState;
  /** skill levels and branch picks (core/skilltree.ts); missing = both skills level 1, no picks */
  sk?: SkillProg;
}

export type Branch = 'A' | 'B';
/** one skill's progress: level 1-5 and the branch picked at level 3 / level 5 */
export interface SkillTrack { lv: number; b3?: Branch; b5?: Branch }
/** s = the skill, u = the ultimate */
export interface SkillProg { s?: SkillTrack; u?: SkillTrack }

export interface Derived {
  stats: Record<StatKey, number>;
  maxHp: number; patk: number; matk: number; armor: number; resist: number;
  speed: number; crit: number;
}

export function rarityBase(r: number): number {
  return 1 + r * 0.1; // +10% base stats per rarity step (Legendary +40%, Primordial +70%)
}

export function statAt(k: KnightInstance, s: StatKey, extra = 0): number {
  const c = CLASSES[k.classId];
  const w = c.primary.includes(s) ? 1.2 : c.secondary.includes(s) ? 0.8 : 0.4;
  return Math.floor(c.base[s] * rarityBase(k.rarity) * k.rolls[s] + w * (k.level - 1) * GROWTH_MUL[k.growth] + extra);
}

/** stat(L) = floor(base x rarityBase x roll + growth x (L-1) x potential + gear + mastery + fate) — GDD ch.05 */
export function derive(k: KnightInstance, extra: Partial<Record<StatKey, number>> = {}): Derived {
  const st = {} as Record<StatKey, number>;
  for (const s of STAT_KEYS) st[s] = statAt(k, s, extra[s] ?? 0);
  const injuryMul = k.life === 'injured' ? 0.9 : k.life === 'severe' ? 0.8 : 1;
  return {
    stats: st,
    maxHp: Math.floor((100 + 12 * st.VIT) * injuryMul),
    patk: 10 + 2 * st.STR,
    matk: 10 + 2 * st.INT,
    armor: st.DEF * 2,
    resist: st.WIS * 2,
    speed: 50 + st.AGI,
    crit: Math.min(0.5, Math.max(0.05, 0.05 + st.DEX * 0.002)),
  };
}

const NAMES_A = ['Aldric', 'Brann', 'Cedric', 'Dara', 'Elys', 'Fenn', 'Garran', 'Hale', 'Isolde', 'Joren', 'Kael', 'Lysa',
  'Maren', 'Nyle', 'Orric', 'Perrin', 'Quill', 'Rowan', 'Sera', 'Tamsin', 'Ulric', 'Vesna', 'Wynn', 'Yara'];
const NAMES_B = ['of Veyr', 'the Grey', 'Ashborn', 'Oathkept', 'the Quiet', 'Duskwalker', 'of the Vale', 'Ironvow'];

/** Replace the first word of a rolled name with the class hero's name ("Aldric the Grey"). */
export function heroName(classId: string, name: string): string {
  const hero = CLASSES[classId]?.hero;
  if (!hero) return name;
  // the epithet is the tail of the rolled name. A hero name of several words ("Zhen Wei") must come out the same
  // however many times a name passes through here, and a name that grew on earlier passes is cut back.
  const ep = NAMES_B.find(e => name.endsWith(` ${e}`));
  if (ep) return `${hero} ${ep}`;
  if (name === hero || name.startsWith(`${hero} `)) return name;
  const i = name.indexOf(' ');
  return i < 0 ? hero : hero + name.slice(i);
}

export function rollKnight(rng: Rng, classId: string, uuid: string, rarity = 0, level = 1): KnightInstance {
  // rolls / growth / name use their own draws so a knight is reproducible from its seed
  const rolls = {} as Record<StatKey, number>;
  for (const s of STAT_KEYS) rolls[s] = Math.round((0.9 + rng.next() * 0.2) * 100) / 100;
  // higher rarity nudges the growth roll up a little (D 10% -> ~4%, S 5% -> ~7% at the top); any rarity can still roll any grade
  const g = Math.pow(rng.next(), 1 / (1 + 0.06 * rarity));
  const growth: Growth = g < 0.1 ? 'D' : g < 0.4 ? 'C' : g < 0.75 ? 'B' : g < 0.95 ? 'A' : 'S';
  // every class is one named hero; the epithet tells individuals of the same class apart
  const first = rng.pick(NAMES_A), epithet = rng.pick(NAMES_B);
  return { uuid, classId, name: heroName(classId, `${first} ${epithet}`), rarity, growth, rolls, level, xp: 0, life: 'healthy' };
}
