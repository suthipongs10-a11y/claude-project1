/**
 * Equipment (GDD ch.09). P1 uses 6 of the 12 slots: main hand, off-hand, head, armor, boots, ring.
 * Items are plain JSON with a stable id; enhancement never fails (cost grows instead).
 */
import { CLASSES, type StatKey } from './data';
import type { Bonus } from './battle';
import { Rng } from './rng';

export type Slot = 'main' | 'off' | 'head' | 'armor' | 'boots' | 'ring';
export const SLOTS: Slot[] = ['main', 'off', 'head', 'armor', 'boots', 'ring'];
export const SLOT_TH: Record<Slot, string> = { main: 'อาวุธหลัก', off: 'มือรอง', head: 'หมวก', armor: 'เกราะ', boots: 'รองเท้า', ring: 'แหวน' };

export type WeaponKind = 'sword' | 'greatsword' | 'bow' | 'mace' | 'staff';
export const CLASS_WEAPON: Record<string, { main: WeaponKind; shield: boolean }> = {
  K001: { main: 'sword', shield: false },
  K003: { main: 'sword', shield: true },
  K021: { main: 'bow', shield: false },
  K031: { main: 'mace', shield: true },
  K062: { main: 'staff', shield: false },
  K042: { main: 'greatsword', shield: false }, // two-handed: off-hand locked
  K004: { main: 'sword', shield: false },
  K019: { main: 'sword', shield: true },
  K022: { main: 'bow', shield: false },
  K038: { main: 'staff', shield: false },
  K064: { main: 'staff', shield: false },
  K043: { main: 'greatsword', shield: false },
};

export type AffixKey = StatKey | 'critAdd' | 'hpPct' | 'atkPct' | 'evade' | 'healPct' | 'cdr';
export interface Affix { key: AffixKey; value: number }

export interface Item {
  id: string;
  slot: Slot;
  kind?: WeaponKind | 'shield';
  name: string;
  tier: number; // I..VIII by tower depth
  quality: 0 | 1 | 2; // affix count: normal / magic / rare
  base: Partial<Record<StatKey, number>>;
  affixes: Affix[];
  plus: number; // enhancement 0..PLUS_CAP
}

export const PLUS_CAP = 5; // P1 cap (GDD goes to +15 with later Blacksmith levels)
export const QUALITY_TH = ['ธรรมดา', 'เวทมนตร์', 'หายาก'];

interface BaseDef { slot: Slot; kind?: WeaponKind | 'shield'; names: string[]; base: Partial<Record<StatKey, number>> }
const BASES: BaseDef[] = [
  { slot: 'main', kind: 'sword', names: ['ดาบเหล็กกล้า', 'ดาบอัศวินฝึกหัด', 'ดาบใบหนาม'], base: { STR: 5, DEX: 2 } },
  { slot: 'main', kind: 'greatsword', names: ['ดาบใหญ่ไม้มะเกลือ', 'ดาบสองมือรอยร้าว'], base: { STR: 8, VIT: 2 } },
  { slot: 'main', kind: 'bow', names: ['ธนูไม้ยู', 'ธนูนักล่าป่า'], base: { DEX: 5, AGI: 2 } },
  { slot: 'main', kind: 'mace', names: ['คทาเหล็กศักดิ์สิทธิ์', 'กระบองผู้แสวงบุญ'], base: { WIS: 5, STR: 2 } },
  { slot: 'main', kind: 'staff', names: ['ไม้เท้ารูน', 'คทาแก่นโอ๊ก'], base: { INT: 6, WIS: 1 } },
  { slot: 'off', kind: 'shield', names: ['โล่ไม้โอ๊ก', 'โล่หัวหมุดเหล็ก'], base: { DEF: 5, VIT: 2 } },
  { slot: 'head', names: ['หมวกหนัง', 'หมวกเหล็กครอบ', 'ฮู้ดผู้เฝ้าป่า'], base: { WIS: 3, VIT: 2 } },
  { slot: 'armor', names: ['เสื้อเกราะโซ่', 'เกราะหนังเสริม', 'เสื้อคลุมบุนวม'], base: { VIT: 4, DEF: 3 } },
  { slot: 'boots', names: ['รองเท้าเดินป่า', 'รองเท้าเหล็กเบา'], base: { AGI: 4, DEF: 1 } },
  { slot: 'ring', names: ['แหวนหนาม', 'แหวนหินเงา', 'แหวนสาบาน'], base: { DEX: 2, LUK: 2 } },
];

const AFFIX_POOL: { key: AffixKey; min: number; max: number; th: string; pct?: boolean }[] = [
  { key: 'STR', min: 2, max: 4, th: 'STR' }, { key: 'VIT', min: 2, max: 4, th: 'VIT' }, { key: 'DEF', min: 2, max: 4, th: 'DEF' },
  { key: 'AGI', min: 2, max: 4, th: 'AGI' }, { key: 'INT', min: 2, max: 4, th: 'INT' }, { key: 'WIS', min: 2, max: 4, th: 'WIS' },
  { key: 'DEX', min: 2, max: 4, th: 'DEX' },
  { key: 'critAdd', min: 2, max: 4, th: 'คริติคอล', pct: true }, { key: 'hpPct', min: 3, max: 6, th: 'HP', pct: true },
  { key: 'atkPct', min: 3, max: 5, th: 'พลังโจมตี', pct: true }, { key: 'evade', min: 2, max: 4, th: 'หลบหลีก', pct: true },
  { key: 'healPct', min: 4, max: 8, th: 'การรักษา', pct: true }, { key: 'cdr', min: 3, max: 6, th: 'ลดคูลดาวน์', pct: true },
];
export const AFFIX_TH = Object.fromEntries(AFFIX_POOL.map(a => [a.key, a])) as Record<AffixKey, (typeof AFFIX_POOL)[number]>;

/** loot: tier from floor (I = floors 1-10), quality weighted by source */
export function rollItem(rng: Rng, id: string, floor: number, source: 'normal' | 'elite' | 'boss' | 'shop', forSlot?: Slot): Item {
  const pool = forSlot ? BASES.filter(b => b.slot === forSlot) : BASES;
  const b = rng.pick(pool);
  const tier = Math.min(8, 1 + Math.floor((floor - 1) / 10));
  const q = rng.next();
  const quality: 0 | 1 | 2 = source === 'boss' ? (q < 0.5 ? 2 : 1) : source === 'elite' ? (q < 0.25 ? 2 : q < 0.75 ? 1 : 0) : (q < 0.06 ? 2 : q < 0.36 ? 1 : 0);
  const affixes: Affix[] = [];
  const keys = new Set<AffixKey>();
  while (affixes.length < quality) {
    const a = rng.pick(AFFIX_POOL);
    if (keys.has(a.key)) continue;
    keys.add(a.key);
    affixes.push({ key: a.key, value: rng.int(a.min, a.max) * tier });
  }
  const base: Partial<Record<StatKey, number>> = {};
  for (const [k, v] of Object.entries(b.base)) base[k as StatKey] = v! * tier;
  return { id, slot: b.slot, kind: b.kind, name: rng.pick(b.names), tier, quality, base, affixes, plus: 0 };
}

/** enhancement: +10% base per level (GDD hypothesis is +5%; doubled for P1 because tier-I bases are small) */
export const plusMul = (it: Item) => 1 + 0.1 * it.plus;

export function enhanceCost(it: Item): { gold: number; ore: number } {
  const n = it.plus + 1;
  return { gold: Math.round(80 * Math.pow(1.45, n) * it.tier), ore: n * 2 * it.tier };
}

export function itemValue(it: Item): number {
  return Math.round((30 + it.quality * 40) * it.tier * (1 + it.plus * 0.5));
}

export function canEquip(classId: string, it: Item): boolean {
  const w = CLASS_WEAPON[classId];
  if (it.slot === 'main') return it.kind === w.main;
  if (it.slot === 'off') return w.shield;
  return true;
}

export function addItemBonus(b: Bonus, it: Item) {
  const m = plusMul(it);
  for (const [k, v] of Object.entries(it.base)) b.stats[k as StatKey] = (b.stats[k as StatKey] ?? 0) + v! * m;
  for (const a of it.affixes) {
    if (a.key.length === 3 && a.key === a.key.toUpperCase()) b.stats[a.key as StatKey] = (b.stats[a.key as StatKey] ?? 0) + a.value;
    else (b as unknown as Record<string, number>)[a.key] += a.value / 100;
  }
}

/** rough power of an item, for "is this an upgrade?" hints and auto-equip */
export function itemScore(it: Item, classId?: string): number {
  const m = plusMul(it);
  const c = classId ? CLASSES[classId] : undefined;
  // with a class, stats count by how much that class uses them: main x1.5, secondary x1, other x0.4
  const w = (k: string) => !c ? 1 : c.primary.includes(k as StatKey) ? 1.5 : c.secondary.includes(k as StatKey) ? 1 : 0.4;
  let v = 0;
  for (const [k, x] of Object.entries(it.base)) v += x! * m * w(k);
  for (const a of it.affixes) v += a.value;
  return v + it.tier * 0.01;
}

/** short Thai description lines for UI */
export function itemLines(it: Item): string[] {
  const m = plusMul(it);
  const out = Object.entries(it.base).map(([k, v]) => `${k} +${Math.floor(v! * m)}`);
  for (const a of it.affixes) out.push(`${AFFIX_TH[a.key].th} +${a.value}${AFFIX_TH[a.key].pct ? '%' : ''}`);
  return out;
}
