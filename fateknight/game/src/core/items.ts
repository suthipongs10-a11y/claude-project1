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

/** lance = every polearm (lance, glaive, halberd); axe = two-handed great axes and mauls */
export type WeaponKind = 'sword' | 'greatsword' | 'bow' | 'mace' | 'staff' | 'lance' | 'axe';
export const KIND_TH: Record<WeaponKind | 'shield', string> = {
  sword: 'ดาบ', greatsword: 'ดาบสองมือ', bow: 'ธนู', mace: 'คทา', staff: 'ไม้เท้า', lance: 'หอก', axe: 'ขวานศึก', shield: 'โล่',
};
/** the item's type for the description line: the weapon / shield kind, else the slot */
export const itemTypeTh = (it: Pick<Item, 'slot' | 'kind'>) => (it.kind ? KIND_TH[it.kind] : SLOT_TH[it.slot]);
/** two-handed mains lock the off-hand slot */
export const TWO_HANDED: WeaponKind[] = ['greatsword', 'lance', 'axe'];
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
  // Martial family
  K002: { main: 'greatsword', shield: false },
  K005: { main: 'lance', shield: false },
  K006: { main: 'lance', shield: false }, // halberd
  K007: { main: 'axe', shield: false },
  K008: { main: 'axe', shield: false }, // two-handed war hammer
  K009: { main: 'mace', shield: true }, // flail + round shield
  K010: { main: 'mace', shield: false }, // gauntlets (blunt)
  // Guardian family
  K011: { main: 'sword', shield: true },
  K012: { main: 'mace', shield: true }, // morningstar + castle shield
  K013: { main: 'axe', shield: false },
  K014: { main: 'lance', shield: true }, // one-handed spear + round shield
  K015: { main: 'mace', shield: false }, // war hammer
  K016: { main: 'sword', shield: true },
  K017: { main: 'lance', shield: true }, // one-handed spear + door shield
  K018: { main: 'sword', shield: true },
  K020: { main: 'greatsword', shield: false },
  // Ranged family
  K023: { main: 'bow', shield: false },
  K024: { main: 'lance', shield: false }, // javelins
  K025: { main: 'bow', shield: false }, // ballista
  K026: { main: 'bow', shield: false }, // rune rifle
  K027: { main: 'bow', shield: false }, // hand cannon
  K028: { main: 'bow', shield: false },
  K029: { main: 'mace', shield: true }, // chain sickle + buckler
  K030: { main: 'bow', shield: false },
  // Holy family
  K032: { main: 'greatsword', shield: false },
  K033: { main: 'mace', shield: true }, // cross sceptre + padlock shield
  K034: { main: 'lance', shield: false }, // sun banner pole
  K035: { main: 'staff', shield: false },
  K036: { main: 'greatsword', shield: false },
  K037: { main: 'staff', shield: false },
  K039: { main: 'mace', shield: false }, // censer
  K040: { main: 'sword', shield: true },
  // Dark family
  K041: { main: 'axe', shield: false }, // black cleaver
  K044: { main: 'sword', shield: false }, // twin sabres
  K045: { main: 'lance', shield: false }, // doom spear
  K046: { main: 'staff', shield: false },
  K047: { main: 'mace', shield: true }, // dread horn + cracked kite
  K048: { main: 'sword', shield: false }, // torn banner in the off hand
  K049: { main: 'sword', shield: false },
  K050: { main: 'axe', shield: false }, // headsman's axe
  // Arcane family
  K061: { main: 'sword', shield: false }, // spell rapier
  K063: { main: 'staff', shield: false }, // lantern crook + mana vials
  K065: { main: 'staff', shield: false }, // eldritch tome
  K066: { main: 'staff', shield: false }, // hourglass staff + clock shield
  K067: { main: 'mace', shield: false }, // gravity orb in the gauntlet
  K068: { main: 'lance', shield: false }, // void spear
  K069: { main: 'sword', shield: false },
  K070: { main: 'staff', shield: false }, // fate needle + spindles
  // Elemental family
  K051: { main: 'sword', shield: false }, // flame sabre
  K052: { main: 'lance', shield: false }, // frost spear
  K053: { main: 'lance', shield: true }, // trident + wave shield
  K054: { main: 'lance', shield: false }, // storm glaive
  K055: { main: 'mace', shield: false }, // thunder warhammer
  K056: { main: 'mace', shield: true }, // stone fist + slab shield
  K057: { main: 'staff', shield: false }, // vine staff
  K058: { main: 'mace', shield: false }, // magma morningstar
  K059: { main: 'sword', shield: true }, // crystal shield
  K060: { main: 'sword', shield: false }, // khopesh
  // Assassin family
  K071: { main: 'sword', shield: false }, // dagger
  K072: { main: 'sword', shield: false }, // twin daggers
  K073: { main: 'sword', shield: false },
  K074: { main: 'sword', shield: false },
  K075: { main: 'sword', shield: false }, // twin crescent blades
  K076: { main: 'sword', shield: false }, // venom dagger
  K077: { main: 'bow', shield: false }, // raven + sickle
  K078: { main: 'greatsword', shield: false }, // scythe (two-handed)
  K079: { main: 'sword', shield: false }, // kunai
  K080: { main: 'lance', shield: false }, // mist spear
  // Beast family
  K091: { main: 'sword', shield: false },
  K092: { main: 'axe', shield: false }, // twin hook axes
  K093: { main: 'sword', shield: false }, // tiger claws
  K094: { main: 'mace', shield: true }, // bear claws + paw shield
  K095: { main: 'bow', shield: false },
  K096: { main: 'staff', shield: false }, // serpent staff
  K097: { main: 'lance', shield: false }, // spider lance
  K098: { main: 'mace', shield: false }, // scorpion claw
  K099: { main: 'sword', shield: false }, // phoenix blade
  K100: { main: 'lance', shield: false }, // hydra trident
  // Spirit family
  K101: { main: 'sword', shield: false }, // ghost blade
  K102: { main: 'staff', shield: false }, // wraith hand (focus)
  K103: { main: 'sword', shield: true }, // bone shield
  K104: { main: 'mace', shield: false }, // revenant maul
  K105: { main: 'greatsword', shield: false }, // spectral blade
  K106: { main: 'staff', shield: false }, // lantern staff
  K107: { main: 'lance', shield: false },
  K108: { main: 'staff', shield: false }, // soul lights
  K109: { main: 'lance', shield: false },
  K110: { main: 'lance', shield: true }, // grave spade + headstone
  // Summoner family
  K111: { main: 'staff', shield: false }, // crescent staff
  K112: { main: 'staff', shield: false }, // bell staff
  K113: { main: 'sword', shield: false }, // hunting blade
  K114: { main: 'staff', shield: false }, // antler staff
  K115: { main: 'sword', shield: false }, // puppet strings
  K116: { main: 'mace', shield: false }, // stone fists
  K117: { main: 'sword', shield: false }, // pact blade
  K118: { main: 'sword', shield: false },
  K119: { main: 'sword', shield: false }, // legion gladius
  K120: { main: 'staff', shield: false }, // ancestor sun staff
  // Mounted family
  K121: { main: 'lance', shield: false },
  K122: { main: 'mace', shield: false }, // morningstar
  K123: { main: 'lance', shield: false }, // spear
  K124: { main: 'axe', shield: false }, // halberd
  K125: { main: 'sword', shield: false }, // sabre
  K126: { main: 'lance', shield: false }, // spear
  K127: { main: 'sword', shield: false }, // sabre
  K128: { main: 'lance', shield: false }, // spear
  K129: { main: 'staff', shield: false }, // lantern staff
  K130: { main: 'lance', shield: false }, // trident
  // Eastern family
  K131: { main: 'sword', shield: false }, // katana
  K132: { main: 'sword', shield: false }, // katana
  K133: { main: 'mace', shield: false }, // kanabo
  K134: { main: 'staff', shield: false }, // war fan + banner
  K135: { main: 'sword', shield: true }, // jian + jade shield
  K136: { main: 'lance', shield: false }, // guandao
  K137: { main: 'mace', shield: false }, // qi fists
  K138: { main: 'staff', shield: false }, // flying sword
  K139: { main: 'staff', shield: false }, // lotus staff
  K140: { main: 'mace', shield: true }, // war discs
  // Mechanical family
  K141: { main: 'greatsword', shield: false }, // slab greatsword
  K142: { main: 'mace', shield: false }, // piston hammer
  K143: { main: 'staff', shield: false }, // winding-key staff
  K144: { main: 'sword', shield: false }, // data claws
  K145: { main: 'sword', shield: false }, // plasma blade
  K146: { main: 'mace', shield: false }, // titan gauntlets
  K147: { main: 'sword', shield: true }, // sword + brass target
  K148: { main: 'staff', shield: false }, // nano-crystal staff
  K149: { main: 'lance', shield: false }, // phase spear
  K150: { main: 'mace', shield: false }, // reactor mace
  // Cosmic family
  K151: { main: 'sword', shield: true }, // sword + sun shield
  K152: { main: 'staff', shield: false }, // crescent staff
  K153: { main: 'sword', shield: false }, // star blade
  K154: { main: 'sword', shield: true }, // sword + eclipse kite
  K155: { main: 'staff', shield: false }, // armillary orb staff
  K156: { main: 'staff', shield: false }, // nebula censer
  K157: { main: 'lance', shield: false }, // comet spear
  K158: { main: 'sword', shield: true }, // sword + galaxy shield
  K159: { main: 'mace', shield: false }, // gravity flail
  K160: { main: 'staff', shield: false }, // hourglass staff
  // Strategic family
  K161: { main: 'sword', shield: false }, // commander's sword
  K162: { main: 'sword', shield: false }, // sword + standard
  K163: { main: 'axe', shield: false }, // warlord axe
  K164: { main: 'staff', shield: false }, // baton + war table
  K165: { main: 'staff', shield: false }, // alchemist flask
  K166: { main: 'staff', shield: false }, // remedy tome
  K167: { main: 'mace', shield: false }, // forge hammer
  K168: { main: 'staff', shield: false }, // lute
  K169: { main: 'mace', shield: false }, // chain flail
  K170: { main: 'sword', shield: true }, // sword + oath shield
  // Mythical family
  K171: { main: 'lance', shield: false }, // chaos crystal spear
  K172: { main: 'staff', shield: false }, // staff of judgement
  K173: { main: 'staff', shield: false }, // seed-of-life staff
  K174: { main: 'staff', shield: false }, // doom bell
  K175: { main: 'axe', shield: false }, // primordial axe
  K176: { main: 'sword', shield: false }, // fate rapier
  K177: { main: 'greatsword', shield: false }, // god-slaying blade
  K178: { main: 'mace', shield: false }, // world-breaker hammer
  K179: { main: 'staff', shield: false }, // infinity staff
  K180: { main: 'sword', shield: true }, // sovereign sword + shield
  // Dragon family
  K081: { main: 'sword', shield: false },
  K082: { main: 'lance', shield: false }, // wyvern glaive
  K083: { main: 'staff', shield: false }, // bone trident (INT focus)
  K084: { main: 'axe', shield: false }, // inferno great axe
  K085: { main: 'lance', shield: false }, // frost halberd
  K086: { main: 'lance', shield: false }, // thunder lance
  K087: { main: 'sword', shield: false },
  K088: { main: 'axe', shield: false }, // ancient stone maul
  K089: { main: 'staff', shield: false },
  K090: { main: 'mace', shield: false }, // dragon sceptre
};

export type AffixKey = StatKey | 'critAdd' | 'hpPct' | 'atkPct' | 'evade' | 'healPct' | 'cdr';
export interface Affix { key: AffixKey; value: number }

/** 0 normal, 1 magic, 2 rare, 3 epic, 4 legendary, 5 divine (fusion only) */
export type Quality = 0 | 1 | 2 | 3 | 4 | 5;
export const QUALITY_MAX: Quality = 5;
/** random affixes per quality */
export const AFFIX_COUNT = [0, 1, 2, 3, 3, 4] as const;

/**
 * Special powers (legendary = level 1, divine = level 2). One per item, chosen by slot.
 * The engine reads them through Bonus (see addItemBonus); values are [level 1, level 2].
 */
export type PowerId = 'judgement' | 'soulDrain' | 'bulwark' | 'steadfast' | 'thorns' | 'firstStep' | 'fortune';
export interface PowerDef { id: PowerId; slot: Slot; name: string; values: [number, number]; desc: (v: number) => string; guide: string }
const pct = (v: number) => `${Math.round(v * 100)}%`;
export const POWERS: Record<PowerId, PowerDef> = {
  judgement: { id: 'judgement', slot: 'main', name: 'เพลิงพิพากษา', values: [0.06, 0.09],
    desc: v => `โจมตีปกติและสกิลสร้างดาเมจจริงเพิ่ม ${pct(v)} ของแต่ละครั้ง (ไม่สนเกราะ)`, guide: 'เหมาะกับสายโจมตีที่ตีถี่ ยิ่งตีแรงยิ่งได้มาก' },
  soulDrain: { id: 'soulDrain', slot: 'main', name: 'ดูดวิญญาณ', values: [0.04, 0.06],
    desc: v => `ฟื้น HP ตัวเอง ${pct(v)} ของดาเมจที่ทำได้`, guide: 'ช่วยนักรบแนวหน้ายืนได้นานขึ้นโดยไม่ต้องพึ่งฮีลเลอร์' },
  bulwark: { id: 'bulwark', slot: 'off', name: 'ปราการ', values: [0.02, 0.04],
    desc: v => `เริ่มการต่อสู้ทุกครั้งพร้อมโล่ ${pct(v)} ของ HP สูงสุด`, guide: 'โล่ตั้งต้นรับคอมโบเปิดของบอสได้ดี เหมาะกับแทงก์' },
  steadfast: { id: 'steadfast', slot: 'head', name: 'สติมั่น', values: [0.15, 0.25],
    desc: v => `สถานะผิดปกติบนตัวผู้สวมหมดเร็วขึ้น ${pct(v)}`, guide: 'สู้บอสที่ใส่พิษหรือรากรัดทั้งทีม จะหลุดจากสถานะได้เร็วขึ้น' },
  thorns: { id: 'thorns', slot: 'armor', name: 'หนามสะท้อน', values: [0.06, 0.09],
    desc: v => `สะท้อนดาเมจระยะประชิดที่ได้รับ ${pct(v)} กลับไปยังผู้โจมตี (ไม่คริ ไม่สะท้อนซ้ำ)`, guide: 'ใส่ให้แทงก์แนวหน้าที่โดนรุมตีบ่อยที่สุด' },
  firstStep: { id: 'firstStep', slot: 'boots', name: 'ก้าวแรก', values: [0.03, 0.06],
    desc: v => `เริ่มการต่อสู้พร้อมพลังท่าไม้ตาย ${pct(v)}`, guide: 'ปล่อยท่าไม้ตายได้เร็วตั้งแต่ต้นศึก เหมาะกับท่าไม้ตายที่พลิกเกม' },
  fortune: { id: 'fortune', slot: 'ring', name: 'โชคชะตา', values: [0.06, 0.09],
    desc: v => `สังหารศัตรูแล้วฟื้น HP ตัวเอง ${pct(v)} ของ HP สูงสุด`, guide: 'อัศวินที่เก็บคิลบ่อยจะฟื้นตัวได้ระหว่างไล่ล่า' },
};
export const SLOT_POWERS: Record<Slot, PowerId[]> = {
  main: ['judgement', 'soulDrain'], off: ['bulwark'], head: ['steadfast'], armor: ['thorns'], boots: ['firstStep'], ring: ['fortune'],
};
export interface ItemPower { id: PowerId; lvl: 1 | 2 }
export const powerValue = (pw: ItemPower) => POWERS[pw.id].values[pw.lvl - 1];
/** name (II at level 2) + description + guide line of an item's power, for the UI */
export function powerText(pw: ItemPower): { name: string; desc: string; guide: string } {
  const d = POWERS[pw.id];
  return { name: `${d.name}${pw.lvl === 2 ? ' II' : ''}`, desc: d.desc(powerValue(pw)), guide: d.guide };
}

export interface Item {
  id: string;
  slot: Slot;
  kind?: WeaponKind | 'shield';
  name: string;
  tier: number; // I..VIII by tower depth
  quality: Quality; // affix count (AFFIX_COUNT): normal / magic / rare / epic / legendary / divine
  base: Partial<Record<StatKey, number>>;
  affixes: Affix[];
  plus: number; // enhancement 0..PLUS_CAP
  /** legendary (level 1) and divine (level 2) items carry one special power */
  power?: ItemPower;
}

export const PLUS_CAP = 5; // P1 cap (GDD goes to +15 with later Blacksmith levels)
export const QUALITY_TH = ['ธรรมดา', 'เวทมนตร์', 'หายาก', 'มหากาพย์', 'ตำนาน', 'เทพ'];
/**
 * colour per quality, the usual ARPG ladder: white-grey, green, blue, purple, orange, red. These are the
 * frame / glow hues; ui/items.css holds the same ladder (--q0..--q5) plus lighter text tones for names.
 * Knight rarity (core/knight.ts RARITY_TH, ui.css --r0..--r7) is a separate ladder that happens to share
 * its first five steps.
 */
export const QUALITY_COL = [0xa7afc2, 0x4fcf6a, 0x4d9bff, 0xa86bff, 0xff9330, 0xff4646];

interface BaseDef { slot: Slot; kind?: WeaponKind | 'shield'; names: string[]; base: Partial<Record<StatKey, number>> }
const BASES: BaseDef[] = [
  { slot: 'main', kind: 'sword', names: ['ดาบเหล็กกล้า', 'ดาบอัศวินฝึกหัด', 'ดาบใบหนาม'], base: { STR: 5, DEX: 2 } },
  { slot: 'main', kind: 'greatsword', names: ['ดาบใหญ่ไม้มะเกลือ', 'ดาบสองมือรอยร้าว'], base: { STR: 8, VIT: 2 } },
  { slot: 'main', kind: 'bow', names: ['ธนูไม้ยู', 'ธนูนักล่าป่า'], base: { DEX: 5, AGI: 2 } },
  { slot: 'main', kind: 'mace', names: ['คทาเหล็กศักดิ์สิทธิ์', 'กระบองผู้แสวงบุญ'], base: { WIS: 5, STR: 2 } },
  { slot: 'main', kind: 'staff', names: ['ไม้เท้ารูน', 'คทาแก่นโอ๊ก'], base: { INT: 6, WIS: 1 } },
  { slot: 'main', kind: 'lance', names: ['หอกเกล็ดมังกร', 'ง้าวเหล็กกล้า'], base: { STR: 6, AGI: 2, DEX: 1 } },
  { slot: 'main', kind: 'axe', names: ['ขวานศึกนรกเพลิง', 'ค้อนหินโบราณ'], base: { STR: 7, VIT: 3 } },
  { slot: 'off', kind: 'shield', names: ['โล่ไม้โอ๊ก', 'โล่หัวหมุดเหล็ก'], base: { DEF: 5, VIT: 2 } },
  { slot: 'head', names: ['หมวกหนัง', 'หมวกเหล็กครอบ', 'ฮู้ดผู้เฝ้าป่า'], base: { WIS: 3, VIT: 2 } },
  { slot: 'armor', names: ['เสื้อเกราะโซ่', 'เกราะหนังเสริม', 'เสื้อคลุมบุนวม'], base: { VIT: 4, DEF: 3 } },
  { slot: 'boots', names: ['รองเท้าเดินป่า', 'รองเท้าเหล็กเบา'], base: { AGI: 4, DEF: 1 } },
  { slot: 'ring', names: ['แหวนหนาม', 'แหวนหินเงา', 'แหวนสาบาน'], base: { DEX: 2, LUK: 2 } },
];
/** every base item name with its slot and kind (read-only view for the per-item icons and their test) */
export const BASE_NAMES: readonly { name: string; slot: Slot; kind?: WeaponKind | 'shield' }[] =
  BASES.flatMap(b => b.names.map(name => ({ name, slot: b.slot, kind: b.kind })));

const AFFIX_POOL: { key: AffixKey; min: number; max: number; th: string; pct?: boolean }[] = [
  { key: 'STR', min: 2, max: 4, th: 'STR' }, { key: 'VIT', min: 2, max: 4, th: 'VIT' }, { key: 'DEF', min: 2, max: 4, th: 'DEF' },
  { key: 'AGI', min: 2, max: 4, th: 'AGI' }, { key: 'INT', min: 2, max: 4, th: 'INT' }, { key: 'WIS', min: 2, max: 4, th: 'WIS' },
  { key: 'DEX', min: 2, max: 4, th: 'DEX' },
  { key: 'critAdd', min: 2, max: 4, th: 'คริติคอล', pct: true }, { key: 'hpPct', min: 3, max: 6, th: 'HP', pct: true },
  { key: 'atkPct', min: 3, max: 5, th: 'พลังโจมตี', pct: true }, { key: 'evade', min: 2, max: 4, th: 'หลบหลีก', pct: true },
  { key: 'healPct', min: 4, max: 8, th: 'การรักษา', pct: true }, { key: 'cdr', min: 3, max: 6, th: 'ลดคูลดาวน์', pct: true },
];
export const AFFIX_TH = Object.fromEntries(AFFIX_POOL.map(a => [a.key, a])) as Record<AffixKey, (typeof AFFIX_POOL)[number]>;

/** add random affixes (no duplicate keys, values scaled by tier) until there are `count` */
export function fillAffixes(rng: Rng, affixes: Affix[], tier: number, count: number) {
  const keys = new Set<AffixKey>(affixes.map(a => a.key));
  while (affixes.length < count) {
    const a = rng.pick(AFFIX_POOL);
    if (keys.has(a.key)) continue;
    keys.add(a.key);
    affixes.push({ key: a.key, value: rng.int(a.min, a.max) * tier });
  }
}

/** exactly one rng draw: the slot's power (the main hand picks one of two) */
export function rollPower(rng: Rng, slot: Slot, lvl: 1 | 2 = 1): ItemPower {
  const list = SLOT_POWERS[slot];
  return { id: list[Math.min(list.length - 1, Math.floor(rng.next() * list.length))], lvl };
}

export type LootSource = 'normal' | 'elite' | 'boss' | 'shop';
/**
 * Quality from the single quality roll q in [0,1). Normal/shop: rare 6%, magic 30%, rest normal.
 * Elite: epic 3%, rare 22%, magic 50%, normal 25%. Boss: epic 15%, rare 40%, rest magic; on the big
 * bosses (floor % 10 === 0) the first 3 points of that epic share are legendary instead.
 * Divine (5) never drops: fusion only.
 */
export function qualityFromRoll(q: number, source: LootSource, floor: number): Quality {
  if (source === 'boss') return floor % 10 === 0 && q < 0.03 ? 4 : q < 0.15 ? 3 : q < 0.55 ? 2 : 1;
  if (source === 'elite') return q < 0.03 ? 3 : q < 0.25 ? 2 : q < 0.75 ? 1 : 0;
  return q < 0.06 ? 2 : q < 0.36 ? 1 : 0;
}

/**
 * Loot: tier from floor (I = floors 1-10), quality weighted by source. `forceQ` replaces the rolled
 * quality (the roll is still drawn so the stream stays the same). Legendary+ items draw one more
 * number for their power; nothing else changes the draws of a q<=2 item.
 */
export function rollItem(rng: Rng, id: string, floor: number, source: LootSource, forSlot?: Slot, forceQ?: Quality): Item {
  const pool = forSlot ? BASES.filter(b => b.slot === forSlot) : BASES;
  const b = rng.pick(pool);
  const tier = Math.min(8, 1 + Math.floor((floor - 1) / 10));
  const rolled = qualityFromRoll(rng.next(), source, floor);
  const quality = forceQ ?? rolled;
  const affixes: Affix[] = [];
  fillAffixes(rng, affixes, tier, AFFIX_COUNT[quality]);
  const base: Partial<Record<StatKey, number>> = {};
  for (const [k, v] of Object.entries(b.base)) base[k as StatKey] = v! * tier;
  const it: Item = { id, slot: b.slot, kind: b.kind, name: rng.pick(b.names), tier, quality, base, affixes, plus: 0 };
  if (quality >= 4) it.power = rollPower(rng, b.slot, quality >= 5 ? 2 : 1);
  return it;
}

/** enhancement: +10% base per level (GDD hypothesis is +5%; doubled for P1 because tier-I bases are small) */
export const plusMul = (it: Item) => 1 + 0.1 * it.plus;

export function enhanceCost(it: Item): { gold: number; ore: number } {
  const n = it.plus + 1;
  return { gold: Math.round(80 * Math.pow(1.45, n) * it.tier), ore: n * 2 * it.tier };
}

/** base value per quality (salvage pays half); fused qualities stay far below their fusion cost, so no profit loop */
const QUALITY_VALUE = [30, 70, 110, 160, 220, 300];
export function itemValue(it: Item): number {
  return Math.round(QUALITY_VALUE[it.quality] * it.tier * (1 + it.plus * 0.5));
}

/** fusion price per tier to raise quality q to q+1 (index q); 4 -> 5 also takes one boss core */
export const FUSE_GOLD = [150, 400, 1000, 2500, 6000];
export const FUSE_ORE = [5, 10, 20, 40, 80];
/** flat "is this better?" weight of a power per tier (index = power level), so auto-equip prefers it */
export const POWER_SCORE = [0, 10, 16];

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
  if (it.power) {
    const v = powerValue(it.power);
    switch (it.power.id) {
      case 'judgement': b.trueDmg += v; break;
      case 'soulDrain': b.lifesteal += v; break; // the engine's existing life-steal
      case 'bulwark': b.startBarrier += v; break; // the engine's existing barrier (shield)
      case 'steadfast': b.tenacity = Math.min(0.8, b.tenacity + v); break;
      case 'thorns': b.thorns += v; break;
      case 'firstStep': b.startEnergy = Math.min(1, b.startEnergy + v); break;
      case 'fortune': b.killHeal += v; break;
    }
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
  if (it.power) v += POWER_SCORE[it.power.lvl] * it.tier;
  return v + it.tier * 0.01;
}

/** short Thai description lines for UI */
export function itemLines(it: Item): string[] {
  const m = plusMul(it);
  const out = Object.entries(it.base).map(([k, v]) => `${k} +${Math.floor(v! * m)}`);
  for (const a of it.affixes) out.push(`${AFFIX_TH[a.key].th} +${a.value}${AFFIX_TH[a.key].pct ? '%' : ''}`);
  return out;
}
