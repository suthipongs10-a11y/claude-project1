/**
 * Equipment (GDD ch.09). P1 uses 6 of the 12 slots: main hand, off-hand, head, armor, boots, ring.
 * Items are plain JSON with a stable id; refining (ตีบวก, core/refine.ts) is safe to +5 and can fail above it.
 * The equipment expansion added weapon kinds, base types with tier-graded names, slot affix pools,
 * three-plus powers per slot and stretch sets, all as sidegrades of the same power budget. It did not
 * add a 7th slot (amulet): that would be a whole extra item of stats on every knight (a budget jump the
 * floor scaling would have to absorb) and the 3x2 gear grid, the gear aura's "full set" rule and every
 * save's gear map would change with it. Off-hands stay a shield-bearer's slot for the same reason.
 */
import { CLASSES, type StatKey } from './data';
import type { Bonus } from './battle';
import { Rng } from './rng';
import { plusMulOf, REFINE } from './refine';

export type Slot = 'main' | 'off' | 'head' | 'armor' | 'boots' | 'ring';
export const SLOTS: Slot[] = ['main', 'off', 'head', 'armor', 'boots', 'ring'];
export const SLOT_TH: Record<Slot, string> = { main: 'อาวุธหลัก', off: 'มือรอง', head: 'หมวก', armor: 'เกราะ', boots: 'รองเท้า', ring: 'แหวน' };

/**
 * Weapon kinds. The first seven are the P1 kinds (lance = every polearm; axe = great axes). The other
 * eight came with the equipment expansion so every family has fitting weapons: dagger (daggers, kunai,
 * twin knives), katana, hammer (two-handed war hammers and mauls), tome (books, orbs, lutes, fans: a
 * caster's focus), gun (crossbows, rifles, cannons), fist (gauntlets and claws), scythe, chain (flails,
 * chain sickles, puppet strings).
 */
export type WeaponKind = 'sword' | 'greatsword' | 'bow' | 'mace' | 'staff' | 'lance' | 'axe'
  | 'dagger' | 'katana' | 'hammer' | 'tome' | 'gun' | 'fist' | 'scythe' | 'chain';
export const WEAPON_KINDS: WeaponKind[] = ['sword', 'greatsword', 'bow', 'mace', 'staff', 'lance', 'axe', 'dagger', 'katana', 'hammer', 'tome', 'gun', 'fist', 'scythe', 'chain'];
export const KIND_TH: Record<WeaponKind | 'shield', string> = {
  sword: 'ดาบ', greatsword: 'ดาบสองมือ', bow: 'ธนู', mace: 'คทา', staff: 'ไม้เท้า', lance: 'หอก', axe: 'ขวานศึก',
  dagger: 'กริช', katana: 'คาตานะ', hammer: 'ค้อนศึก', tome: 'คัมภีร์/ลูกแก้ว', gun: 'ปืน/หน้าไม้', fist: 'สนับมือ/กรงเล็บ', scythe: 'เคียว', chain: 'อาวุธโซ่',
  shield: 'โล่',
};
/** two-handed mains lock the off-hand slot */
export const TWO_HANDED: WeaponKind[] = ['greatsword', 'lance', 'axe', 'hammer', 'scythe'];
/**
 * Main-hand kind per class and whether it carries an off-hand. `alt` = the kind the class used before the
 * expansion (P1 had 7 kinds): the class still wields it, so weapons already owned keep working and its
 * share of weapon drops stays about what it was.
 */
export const CLASS_WEAPON: Record<string, { main: WeaponKind; alt?: WeaponKind; shield: boolean }> = {
  K001: { main: 'sword', shield: false },
  K003: { main: 'sword', shield: true },
  K021: { main: 'bow', shield: false },
  K031: { main: 'mace', shield: true },
  K062: { main: 'staff', shield: false },
  K042: { main: 'greatsword', shield: false }, // two-handed: off-hand locked
  K004: { main: 'sword', shield: false },
  K019: { main: 'sword', shield: true },
  K022: { main: 'gun', alt: 'bow', shield: false },
  K038: { main: 'staff', shield: false },
  K064: { main: 'staff', shield: false },
  K043: { main: 'greatsword', shield: false },
  // Martial family
  K002: { main: 'greatsword', shield: false },
  K005: { main: 'lance', shield: false },
  K006: { main: 'lance', shield: false }, // halberd
  K007: { main: 'axe', shield: false },
  K008: { main: 'hammer', alt: 'axe', shield: false }, // two-handed war hammer
  K009: { main: 'chain', alt: 'mace', shield: true }, // flail + round shield
  K010: { main: 'fist', alt: 'mace', shield: false }, // gauntlets (blunt)
  // Guardian family
  K011: { main: 'sword', shield: true },
  K012: { main: 'mace', shield: true }, // morningstar + castle shield
  K013: { main: 'axe', shield: false },
  K014: { main: 'lance', shield: true }, // one-handed spear + round shield
  K015: { main: 'hammer', alt: 'mace', shield: false }, // war hammer
  K016: { main: 'sword', shield: true },
  K017: { main: 'lance', shield: true }, // one-handed spear + door shield
  K018: { main: 'sword', shield: true },
  K020: { main: 'greatsword', shield: false },
  // Ranged family
  K023: { main: 'bow', shield: false },
  K024: { main: 'lance', shield: false }, // javelins
  K025: { main: 'gun', alt: 'bow', shield: false }, // ballista
  K026: { main: 'gun', alt: 'bow', shield: false }, // rune rifle
  K027: { main: 'gun', alt: 'bow', shield: false }, // hand cannon
  K028: { main: 'bow', shield: false },
  K029: { main: 'chain', alt: 'mace', shield: true }, // chain sickle + buckler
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
  K065: { main: 'tome', alt: 'staff', shield: false }, // eldritch tome
  K066: { main: 'staff', shield: false }, // hourglass staff + clock shield
  K067: { main: 'tome', alt: 'mace', shield: false }, // gravity orb in the gauntlet
  K068: { main: 'lance', shield: false }, // void spear
  K069: { main: 'sword', shield: false },
  K070: { main: 'staff', shield: false }, // fate needle + spindles
  // Elemental family
  K051: { main: 'sword', shield: false }, // flame sabre
  K052: { main: 'lance', shield: false }, // frost spear
  K053: { main: 'lance', shield: true }, // trident + wave shield
  K054: { main: 'lance', shield: false }, // storm glaive
  K055: { main: 'hammer', alt: 'mace', shield: false }, // thunder warhammer
  K056: { main: 'fist', alt: 'mace', shield: true }, // stone fist + slab shield
  K057: { main: 'staff', shield: false }, // vine staff
  K058: { main: 'mace', shield: false }, // magma morningstar
  K059: { main: 'sword', shield: true }, // crystal shield
  K060: { main: 'sword', shield: false }, // khopesh
  // Assassin family
  K071: { main: 'dagger', alt: 'sword', shield: false }, // dagger
  K072: { main: 'dagger', alt: 'sword', shield: false }, // twin daggers
  K073: { main: 'sword', shield: false },
  K074: { main: 'sword', shield: false },
  K075: { main: 'dagger', alt: 'sword', shield: false }, // twin crescent blades
  K076: { main: 'dagger', alt: 'sword', shield: false }, // venom dagger
  K077: { main: 'bow', shield: false }, // raven + sickle
  K078: { main: 'scythe', alt: 'greatsword', shield: false }, // scythe (two-handed)
  K079: { main: 'dagger', alt: 'sword', shield: false }, // kunai
  K080: { main: 'lance', shield: false }, // mist spear
  // Beast family
  K091: { main: 'sword', shield: false },
  K092: { main: 'axe', shield: false }, // twin hook axes
  K093: { main: 'fist', alt: 'sword', shield: false }, // tiger claws
  K094: { main: 'fist', alt: 'mace', shield: true }, // bear claws + paw shield
  K095: { main: 'bow', shield: false },
  K096: { main: 'staff', shield: false }, // serpent staff
  K097: { main: 'lance', shield: false }, // spider lance
  K098: { main: 'fist', alt: 'mace', shield: false }, // scorpion claw
  K099: { main: 'sword', shield: false }, // phoenix blade
  K100: { main: 'lance', shield: false }, // hydra trident
  // Spirit family
  K101: { main: 'sword', shield: false }, // ghost blade
  K102: { main: 'tome', alt: 'staff', shield: false }, // wraith hand (focus)
  K103: { main: 'sword', shield: true }, // bone shield
  K104: { main: 'hammer', alt: 'mace', shield: false }, // revenant maul
  K105: { main: 'greatsword', shield: false }, // spectral blade
  K106: { main: 'staff', shield: false }, // lantern staff
  K107: { main: 'lance', shield: false },
  K108: { main: 'tome', alt: 'staff', shield: false }, // soul lights
  K109: { main: 'lance', shield: false },
  K110: { main: 'lance', shield: true }, // grave spade + headstone
  // Summoner family
  K111: { main: 'staff', shield: false }, // crescent staff
  K112: { main: 'staff', shield: false }, // bell staff
  K113: { main: 'sword', shield: false }, // hunting blade
  K114: { main: 'staff', shield: false }, // antler staff
  K115: { main: 'chain', alt: 'sword', shield: false }, // puppet strings
  K116: { main: 'fist', alt: 'mace', shield: false }, // stone fists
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
  K131: { main: 'katana', alt: 'sword', shield: false }, // katana
  K132: { main: 'katana', alt: 'sword', shield: false }, // katana
  K133: { main: 'hammer', alt: 'mace', shield: false }, // kanabo
  K134: { main: 'tome', alt: 'staff', shield: false }, // war fan + banner
  K135: { main: 'sword', shield: true }, // jian + jade shield
  K136: { main: 'lance', shield: false }, // guandao
  K137: { main: 'fist', alt: 'mace', shield: false }, // qi fists
  K138: { main: 'staff', shield: false }, // flying sword
  K139: { main: 'staff', shield: false }, // lotus staff
  K140: { main: 'mace', shield: true }, // war discs
  // Mechanical family
  K141: { main: 'greatsword', shield: false }, // slab greatsword
  K142: { main: 'hammer', alt: 'mace', shield: false }, // piston hammer
  K143: { main: 'staff', shield: false }, // winding-key staff
  K144: { main: 'fist', alt: 'sword', shield: false }, // data claws
  K145: { main: 'sword', shield: false }, // plasma blade
  K146: { main: 'fist', alt: 'mace', shield: false }, // titan gauntlets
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
  K159: { main: 'chain', alt: 'mace', shield: false }, // gravity flail
  K160: { main: 'staff', shield: false }, // hourglass staff
  // Strategic family
  K161: { main: 'sword', shield: false }, // commander's sword
  K162: { main: 'sword', shield: false }, // sword + standard
  K163: { main: 'axe', shield: false }, // warlord axe
  K164: { main: 'staff', shield: false }, // baton + war table
  K165: { main: 'tome', alt: 'staff', shield: false }, // alchemist flask
  K166: { main: 'tome', alt: 'staff', shield: false }, // remedy tome
  K167: { main: 'hammer', alt: 'mace', shield: false }, // forge hammer
  K168: { main: 'tome', alt: 'staff', shield: false }, // lute
  K169: { main: 'chain', alt: 'mace', shield: false }, // chain flail
  K170: { main: 'sword', shield: true }, // sword + oath shield
  // Mythical family
  K171: { main: 'lance', shield: false }, // chaos crystal spear
  K172: { main: 'staff', shield: false }, // staff of judgement
  K173: { main: 'staff', shield: false }, // seed-of-life staff
  K174: { main: 'staff', shield: false }, // doom bell
  K175: { main: 'axe', shield: false }, // primordial axe
  K176: { main: 'sword', shield: false }, // fate rapier
  K177: { main: 'greatsword', shield: false }, // god-slaying blade
  K178: { main: 'hammer', alt: 'mace', shield: false }, // world-breaker hammer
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
  K088: { main: 'hammer', alt: 'axe', shield: false }, // ancient stone maul
  K089: { main: 'staff', shield: false },
  K090: { main: 'mace', shield: false }, // dragon sceptre
};

/** the kinds a class can wield in its main hand (its own + the pre-expansion one) */
export const classKinds = (classId: string): WeaponKind[] => {
  const w = CLASS_WEAPON[classId];
  return !w ? [] : w.alt ? [w.main, w.alt] : [w.main];
};
/** every main-hand kind a party can wield (for party-aware weapon drops, RollOpts.kinds) */
export const partyKinds = (classIds: string[]): WeaponKind[] => [...new Set(classIds.flatMap(classKinds))];

// ------------------------------------------------------------------ affixes
/**
 * Random affixes. Values are rolled in [min, max] and multiplied by the item's tier. The key is either a
 * stat (STR..DEX, added to the knight's stats) or a Bonus field (core/battle.ts) that gets value / 100.
 * Each affix may roll only on the slots listed, so slots feel different (weapons hit, armour holds,
 * boots and helmets carry tempo, rings are the wildcard). Items made before the slot pools keep their
 * affixes as they are.
 */
export type AffixKey = Exclude<StatKey, 'LUK'> | 'critAdd' | 'hpPct' | 'atkPct' | 'evade' | 'healPct' | 'cdr'
  | 'armorPct' | 'resistPct' | 'critDmg' | 'armorPen' | 'lifesteal' | 'energyGain' | 'bossDmg' | 'tenacity'
  | 'thorns' | 'killHeal' | 'startBarrier';
export interface Affix { key: AffixKey; value: number }
export interface AffixDef { key: AffixKey; min: number; max: number; th: string; pct?: boolean; slots: Slot[]; desc: string }
const ALL: Slot[] = ['main', 'off', 'head', 'armor', 'boots', 'ring'];
export const AFFIX_POOL: AffixDef[] = [
  // the 13 P1 affixes (numbers unchanged: owned items show their roll ranges from these)
  { key: 'STR', min: 2, max: 4, th: 'STR', slots: ['main', 'off', 'armor', 'ring'], desc: 'พลังกาย' },
  { key: 'VIT', min: 2, max: 4, th: 'VIT', slots: ['off', 'head', 'armor', 'boots', 'ring'], desc: 'พลังชีวิต' },
  { key: 'DEF', min: 2, max: 4, th: 'DEF', slots: ['off', 'head', 'armor', 'boots', 'ring'], desc: 'ป้องกัน' },
  { key: 'AGI', min: 2, max: 4, th: 'AGI', slots: ['main', 'armor', 'boots', 'ring'], desc: 'ความเร็ว' },
  { key: 'INT', min: 2, max: 4, th: 'INT', slots: ['main', 'head', 'ring'], desc: 'เวท' },
  { key: 'WIS', min: 2, max: 4, th: 'WIS', slots: ['main', 'off', 'head', 'ring'], desc: 'ปัญญา' },
  { key: 'DEX', min: 2, max: 4, th: 'DEX', slots: ['main', 'boots', 'ring'], desc: 'ความแม่นยำ' },
  { key: 'critAdd', min: 2, max: 4, th: 'คริติคอล', pct: true, slots: ['main', 'boots', 'ring'], desc: 'โอกาสคริติคอล' },
  { key: 'hpPct', min: 3, max: 6, th: 'HP', pct: true, slots: ['off', 'head', 'armor', 'boots'], desc: 'HP สูงสุด' },
  { key: 'atkPct', min: 3, max: 5, th: 'พลังโจมตี', pct: true, slots: ['main', 'head', 'ring'], desc: 'พลังโจมตีกายและเวท' },
  { key: 'evade', min: 2, max: 4, th: 'หลบหลีก', pct: true, slots: ['armor', 'boots', 'ring'], desc: 'โอกาสหลบการโจมตี' },
  { key: 'healPct', min: 4, max: 8, th: 'การรักษา', pct: true, slots: ['off', 'head', 'ring'], desc: 'ฮีลและโล่ที่ร่ายแรงขึ้น' },
  { key: 'cdr', min: 3, max: 6, th: 'ลดคูลดาวน์', pct: true, slots: ['head', 'boots', 'ring'], desc: 'สกิลพร้อมใช้เร็วขึ้น' },
  // the expansion (all of them are Bonus fields the engine already honours)
  { key: 'armorPct', min: 4, max: 8, th: 'เกราะ', pct: true, slots: ['off', 'armor'], desc: 'เกราะ (ลดดาเมจกายภาพ)' },
  { key: 'resistPct', min: 4, max: 8, th: 'ต้านเวท', pct: true, slots: ['off', 'head', 'armor'], desc: 'ต้านทานเวท (ลดดาเมจเวท)' },
  { key: 'critDmg', min: 6, max: 12, th: 'แรงคริติคอล', pct: true, slots: ['main', 'boots', 'ring'], desc: 'ดาเมจตอนคริติคอล' },
  { key: 'armorPen', min: 2, max: 4, th: 'เจาะเกราะ', pct: true, slots: ['main'], desc: 'ไม่สนเกราะศัตรูบางส่วน' },
  { key: 'lifesteal', min: 1, max: 2, th: 'ดูดเลือด', pct: true, slots: ['main', 'ring'], desc: 'ฟื้น HP จากดาเมจที่ทำ' },
  { key: 'energyGain', min: 3, max: 6, th: 'ชาร์จท่าไม้ตาย', pct: true, slots: ['head', 'boots', 'ring'], desc: 'พลังท่าไม้ตายเพิ่มเร็วขึ้น' },
  { key: 'bossDmg', min: 4, max: 6, th: 'ดาเมจต่อบอส', pct: true, slots: ['main', 'ring'], desc: 'ดาเมจที่ทำกับบอส' },
  { key: 'tenacity', min: 4, max: 8, th: 'ต้านสถานะ', pct: true, slots: ['off', 'head', 'boots'], desc: 'สถานะผิดปกติหมดเร็วขึ้น' },
  { key: 'thorns', min: 3, max: 6, th: 'สะท้อนดาเมจ', pct: true, slots: ['off', 'armor'], desc: 'สะท้อนดาเมจระยะประชิดกลับ' },
  { key: 'killHeal', min: 2, max: 4, th: 'ฟื้นเมื่อสังหาร', pct: true, slots: ['main', 'ring'], desc: 'ฟื้น HP สูงสุดเมื่อสังหารศัตรู' },
  { key: 'startBarrier', min: 1, max: 2, th: 'โล่เริ่มศึก', pct: true, slots: ['off', 'armor'], desc: 'เริ่มการต่อสู้พร้อมโล่ (% HP สูงสุด)' },
];
void ALL;
export const AFFIX_TH = Object.fromEntries(AFFIX_POOL.map(a => [a.key, a])) as Record<AffixKey, AffixDef>;
/** the affixes that can roll on a slot */
export const slotAffixes = (slot: Slot) => AFFIX_POOL.filter(a => a.slots.includes(slot));

/**
 * Tier curve: what a tier-I number is worth at a deeper tier, 1 + step x (tier - 1). It was linear (x tier) for
 * everything, which outgrew the knights: they gain a fixed amount per level on top of a large fixed base, and a
 * percentage needs no growth at all to stay worth the same share. So flat stats (base lines, stat affixes) climb
 * at `stat` per tier and percentage affixes and set bonuses at `pct` per tier. Only new rolls use it: items already
 * owned keep the values they rolled (tests/equipment.test.ts old saves), so nothing a player holds gets weaker.
 */
export const TIER_CURVE = { stat: 0.35, pct: 0.1 };
export const tierMul = (tier: number, pct = false) => 1 + (pct ? TIER_CURVE.pct : TIER_CURVE.stat) * (Math.max(1, tier) - 1);
/** a tier-I number at `tier` (stored values stay whole); `pct` for percentage affixes */
export const atTier = (v: number, tier: number, pct = false) => Math.round(v * tierMul(tier, pct));

/**
 * Add random affixes (no duplicate keys, values on the tier curve) until there are `count`. With `slot`, only
 * that slot's pool rolls (every new drop and fusion); without, the whole pool (the P1 behaviour).
 */
export function fillAffixes(rng: Rng, affixes: Affix[], tier: number, count: number, slot?: Slot) {
  const keys = new Set<AffixKey>(affixes.map(a => a.key));
  const pool = (slot ? slotAffixes(slot) : AFFIX_POOL).filter(a => !keys.has(a.key));
  while (affixes.length < count && pool.length) {
    const a = pool.splice(Math.min(pool.length - 1, Math.floor(rng.next() * pool.length)), 1)[0];
    affixes.push({ key: a.key, value: atTier(rng.int(a.min, a.max), tier, !!a.pct) });
  }
}

/** 0 normal, 1 magic, 2 rare, 3 epic, 4 legendary, 5 divine (fusion only) */
export type Quality = 0 | 1 | 2 | 3 | 4 | 5;
export const QUALITY_MAX: Quality = 5;
/** random affixes per quality (set pieces too: a lone set piece is never worse than a plain drop) */
export const AFFIX_COUNT = [0, 1, 2, 3, 3, 4] as const;
/** affixes an item should carry (fusion tops up to this) */
export const affixTarget = (it: Pick<Item, 'quality'>) => AFFIX_COUNT[it.quality];

// ------------------------------------------------------------------ special powers
/**
 * Special powers (legendary = level 1, divine = level 2). One per item, chosen by slot; about three per
 * slot. The engine reads them through Bonus (see addItemBonus); values are [level 1, level 2].
 */
export type PowerId = 'judgement' | 'soulDrain' | 'bulwark' | 'steadfast' | 'thorns' | 'firstStep' | 'fortune'
  | 'executioner' | 'sunder' | 'cinder' | 'spellward' | 'reprisal' | 'clarity' | 'sovereign' | 'ironskin' | 'lastStand'
  | 'windstep' | 'secondWind' | 'deathMark' | 'mending' | 'focus';
/** the Bonus field each power adds to (and its cap, when the engine needs one) */
type PowerField = 'trueDmg' | 'lifesteal' | 'startBarrier' | 'tenacity' | 'thorns' | 'startEnergy' | 'killHeal' | 'bossDmg' | 'armorPen'
  | 'burnDmg' | 'resistPct' | 'vengeance' | 'cdr' | 'ultPower' | 'armorPct' | 'lowHpDmg' | 'evade' | 'regen' | 'critDmg' | 'healPct' | 'energyGain';
export interface PowerDef { id: PowerId; slot: Slot; name: string; field: PowerField; values: [number, number]; desc: (v: number) => string; guide: string }
const pct = (v: number) => `${Math.round(v * 1000) / 10}%`;
export const POWERS: Record<PowerId, PowerDef> = {
  // main hand
  judgement: { id: 'judgement', slot: 'main', name: 'เพลิงพิพากษา', field: 'trueDmg', values: [0.06, 0.09],
    desc: v => `โจมตีปกติและสกิลสร้างดาเมจจริงเพิ่ม ${pct(v)} ของแต่ละครั้ง (ไม่สนเกราะ)`, guide: 'เหมาะกับสายโจมตีที่ตีถี่ ยิ่งตีแรงยิ่งได้มาก' },
  soulDrain: { id: 'soulDrain', slot: 'main', name: 'ดูดวิญญาณ', field: 'lifesteal', values: [0.04, 0.06],
    desc: v => `ฟื้น HP ตัวเอง ${pct(v)} ของดาเมจที่ทำได้`, guide: 'ช่วยนักรบแนวหน้ายืนได้นานขึ้นโดยไม่ต้องพึ่งฮีลเลอร์' },
  executioner: { id: 'executioner', slot: 'main', name: 'ปลิดชีพราชา', field: 'bossDmg', values: [0.08, 0.12],
    desc: v => `ดาเมจที่ทำกับบอสเพิ่ม ${pct(v)}`, guide: 'อาวุธล่าบอส ใส่ให้ตัวทำดาเมจหลักก่อนขึ้นชั้นบอสใหญ่' },
  sunder: { id: 'sunder', slot: 'main', name: 'ทะลวงเกราะ', field: 'armorPen', values: [0.15, 0.25],
    desc: v => `การโจมตีไม่สนเกราะและต้านเวทศัตรู ${pct(v)}`, guide: 'สู้ศัตรูเกราะหนาอย่างราชาหมูป่าและการ์กอยล์ ใช้ได้ทั้งสายกายภาพและสายเวท' },
  cinder: { id: 'cinder', slot: 'main', name: 'ตราเถ้าเพลิง', field: 'burnDmg', values: [0.3, 0.5],
    desc: v => `ไฟลุกที่ผู้สวมใส่ใส่ศัตรูแรงขึ้น ${pct(v)}`, guide: 'เฉพาะอัศวินที่มีสกิลจุดไฟ เช่น สายเพลิงและสายมังกร' },
  // off hand
  bulwark: { id: 'bulwark', slot: 'off', name: 'ปราการ', field: 'startBarrier', values: [0.02, 0.04],
    desc: v => `เริ่มการต่อสู้ทุกครั้งพร้อมโล่ ${pct(v)} ของ HP สูงสุด`, guide: 'โล่ตั้งต้นรับคอมโบเปิดของบอสได้ดี เหมาะกับแทงก์' },
  spellward: { id: 'spellward', slot: 'off', name: 'ม่านต้านเวท', field: 'resistPct', values: [0.12, 0.2],
    desc: v => `ต้านทานเวทเพิ่ม ${pct(v)}`, guide: 'รับไฟนรกของแม่รังอิมป์และเวทของปีศาจพันธสัญญาได้ดีขึ้น' },
  reprisal: { id: 'reprisal', slot: 'off', name: 'แค้นแทนสหาย', field: 'vengeance', values: [0.1, 0.15],
    desc: v => `เมื่อมีเพื่อนร่วมทีมล้มลง ทำดาเมจเพิ่ม ${pct(v)} จนจบศึก`, guide: 'ช่วยพลิกเกมตอนทีมเริ่มเสียคน เหมาะกับแทงก์ที่ยืนจนท้ายศึก' },
  // head
  steadfast: { id: 'steadfast', slot: 'head', name: 'สติมั่น', field: 'tenacity', values: [0.15, 0.25],
    desc: v => `สถานะผิดปกติบนตัวผู้สวมหมดเร็วขึ้น ${pct(v)}`, guide: 'สู้บอสที่ใส่พิษหรือรากรัดทั้งทีม จะหลุดจากสถานะได้เร็วขึ้น' },
  clarity: { id: 'clarity', slot: 'head', name: 'จิตแจ่มใส', field: 'cdr', values: [0.05, 0.08],
    desc: v => `คูลดาวน์สกิลสั้นลง ${pct(v)}`, guide: 'ได้ใช้สกิลบ่อยขึ้น ดีกับซัพพอร์ตและสายควบคุม' },
  sovereign: { id: 'sovereign', slot: 'head', name: 'มงกุฎราชัน', field: 'ultPower', values: [0.1, 0.15],
    desc: v => `ท่าไม้ตายแรงขึ้น ${pct(v)} (ดาเมจ ฮีล และโล่)`, guide: 'ยิ่งท่าไม้ตายพลิกเกมเท่าไรยิ่งคุ้ม จับคู่กับก้าวแรกหรือสมาธิ' },
  // armor
  thorns: { id: 'thorns', slot: 'armor', name: 'หนามสะท้อน', field: 'thorns', values: [0.06, 0.09],
    desc: v => `สะท้อนดาเมจระยะประชิดที่ได้รับ ${pct(v)} กลับไปยังผู้โจมตี (ไม่คริ ไม่สะท้อนซ้ำ)`, guide: 'ใส่ให้แทงก์แนวหน้าที่โดนรุมตีบ่อยที่สุด' },
  ironskin: { id: 'ironskin', slot: 'armor', name: 'ผิวเหล็ก', field: 'armorPct', values: [0.1, 0.16],
    desc: v => `เกราะเพิ่ม ${pct(v)}`, guide: 'แทงก์รับดาเมจกายภาพได้มากขึ้น ไม่ช่วยกับเวท' },
  lastStand: { id: 'lastStand', slot: 'armor', name: 'ฮึดสู้', field: 'lowHpDmg', values: [0.15, 0.25],
    desc: v => `เมื่อ HP ต่ำกว่าครึ่ง ทำดาเมจเพิ่ม ${pct(v)}`, guide: 'นักรบแนวหน้าที่มักเลือดพร่องจะตีแรงขึ้นตอนคับขัน' },
  // boots
  firstStep: { id: 'firstStep', slot: 'boots', name: 'ก้าวแรก', field: 'startEnergy', values: [0.03, 0.06],
    desc: v => `เริ่มการต่อสู้พร้อมพลังท่าไม้ตาย ${pct(v)}`, guide: 'ปล่อยท่าไม้ตายได้เร็วตั้งแต่ต้นศึก เหมาะกับท่าไม้ตายที่พลิกเกม' },
  windstep: { id: 'windstep', slot: 'boots', name: 'ก้าวลม', field: 'evade', values: [0.04, 0.06],
    desc: v => `โอกาสหลบการโจมตีเพิ่ม ${pct(v)}`, guide: 'ช่วยตัวบางแนวหลังรอดจากการโจมตีที่เล็งมา' },
  secondWind: { id: 'secondWind', slot: 'boots', name: 'ลมหายใจที่สอง', field: 'regen', values: [0.004, 0.007],
    desc: v => `ฟื้น HP ${pct(v)} ของ HP สูงสุดทุกวินาที`, guide: 'ศึกยิ่งยาวยิ่งคุ้ม เหมาะกับแทงก์ที่ยืนนาน' },
  // ring
  fortune: { id: 'fortune', slot: 'ring', name: 'โชคชะตา', field: 'killHeal', values: [0.06, 0.09],
    desc: v => `สังหารศัตรูแล้วฟื้น HP ตัวเอง ${pct(v)} ของ HP สูงสุด`, guide: 'อัศวินที่เก็บคิลบ่อยจะฟื้นตัวได้ระหว่างไล่ล่า' },
  deathMark: { id: 'deathMark', slot: 'ring', name: 'ตรามรณะ', field: 'critDmg', values: [0.2, 0.3],
    desc: v => `ดาเมจคริติคอลแรงขึ้น ${pct(v)}`, guide: 'คุ้มที่สุดกับอัศวินที่คริบ่อย เช่น สายนักฆ่าและนักธนู' },
  mending: { id: 'mending', slot: 'ring', name: 'พรเยียวยา', field: 'healPct', values: [0.1, 0.15],
    desc: v => `ฮีลและโล่ที่ผู้สวมใส่ร่ายแรงขึ้น ${pct(v)}`, guide: 'แหวนของฮีลเลอร์และสายศักดิ์สิทธิ์' },
  focus: { id: 'focus', slot: 'ring', name: 'สมาธิแน่วแน่', field: 'energyGain', values: [0.1, 0.15],
    desc: v => `พลังท่าไม้ตายเพิ่มเร็วขึ้น ${pct(v)}`, guide: 'ได้ใช้ท่าไม้ตายบ่อยขึ้นในศึกยาว' },
};
export const SLOT_POWERS: Record<Slot, PowerId[]> = {
  main: ['judgement', 'soulDrain', 'executioner', 'sunder', 'cinder'],
  off: ['bulwark', 'spellward', 'reprisal'],
  head: ['steadfast', 'clarity', 'sovereign'],
  armor: ['thorns', 'ironskin', 'lastStand'],
  boots: ['firstStep', 'windstep', 'secondWind'],
  ring: ['fortune', 'deathMark', 'mending', 'focus'],
};
export interface ItemPower { id: PowerId; lvl: 1 | 2 }
export const powerValue = (pw: ItemPower) => POWERS[pw.id].values[pw.lvl - 1];
/** name (II at level 2) + description + guide line of an item's power, for the UI; `mul` = the wearing item's
 *  accMul (a refined accessory's power is stronger) */
export function powerText(pw: ItemPower, mul = 1): { name: string; desc: string; guide: string } {
  const d = POWERS[pw.id];
  return { name: `${d.name}${pw.lvl === 2 ? ' II' : ''}`, desc: d.desc(mul === 1 ? powerValue(pw) : powerValue(pw) * mul), guide: d.guide };
}

// ------------------------------------------------------------------ sets
/**
 * Item sets (GDD ch.09 "Set 2/4 ชิ้น"). One per tower stretch, dropping from that stretch's elites and
 * bosses (never the main hand), plus Ashen Guard from floor 41 on, where the written content repeats.
 * A set piece rolls like any drop of its quality (a lone piece is never a downgrade); wearing 2 / 4 pieces
 * adds the set bonus, which grows with the lowest tier among the pieces worn (on the tier curve, like affixes).
 * Pieces are rare enough (a quarter of the magic+ elite drops off the weapon slot) that typical gear rarely
 * completes a set: the balance harness ('gear' report) shows the mean staying where it was.
 */
export type SetId = 'briar' | 'grayfang' | 'hellash' | 'moonpact' | 'ashen';
type SetField = 'thorns' | 'tenacity' | 'armorPct' | 'critAdd' | 'bossDmg' | 'critDmg' | 'atkPct' | 'trueDmg' | 'resistPct'
  | 'lifesteal' | 'killHeal' | 'energyGain' | 'startBarrier' | 'hpPct';
export interface SetDef { id: SetId; name: string; from: string; tiers: { n: number; fx: [SetField, number][]; text: string }[] }
const SET_TH: Record<SetField, string> = {
  thorns: 'สะท้อนดาเมจประชิด', tenacity: 'ต้านสถานะ', armorPct: 'เกราะ', critAdd: 'คริติคอล', bossDmg: 'ดาเมจต่อบอส', critDmg: 'แรงคริติคอล',
  atkPct: 'พลังโจมตี', trueDmg: 'ดาเมจจริงต่อครั้ง', resistPct: 'ต้านเวท', lifesteal: 'ดูดเลือด', killHeal: 'ฟื้น HP เมื่อสังหาร',
  energyGain: 'ชาร์จท่าไม้ตาย', startBarrier: 'โล่เริ่มศึก', hpPct: 'HP',
};
const setTier = (n: number, fx: [SetField, number][]) => ({ n, fx, text: fx.map(([k, v]) => `${SET_TH[k]} +${Math.round(v * 1000) / 10}% × Tier`).join(' • ') });
/** a set tier's bonus at a given tier, e.g. "สะท้อนดาเมจประชิด +9%" */
export const setTierText = (fx: [SetField, number][], tier: number) => fx.map(([k, v]) => `${SET_TH[k]} +${Math.round(v * tierMul(tier, true) * 1000) / 10}%`).join(' • ');
export const SETS: Record<SetId, SetDef> = {
  briar: { id: 'briar', name: 'พงหนาม', from: 'ป่ากระซิบ (ชั้น 1-10)', tiers: [setTier(2, [['thorns', 0.03]]), setTier(4, [['tenacity', 0.05], ['armorPct', 0.04]])] },
  grayfang: { id: 'grayfang', name: 'เขี้ยวเทา', from: 'ป่าเขี้ยวเทา (ชั้น 11-20)', tiers: [setTier(2, [['critAdd', 0.02]]), setTier(4, [['bossDmg', 0.03], ['critDmg', 0.05]])] },
  hellash: { id: 'hellash', name: 'เถ้าอเวจี', from: 'โพรงเพลิงอเวจี (ชั้น 21-30)', tiers: [setTier(2, [['atkPct', 0.02]]), setTier(4, [['trueDmg', 0.01], ['resistPct', 0.04]])] },
  moonpact: { id: 'moonpact', name: 'พันธสัญญาจันทร์', from: 'สุสานจันทร์เงา (ชั้น 31-40)', tiers: [setTier(2, [['lifesteal', 0.01]]), setTier(4, [['killHeal', 0.02], ['energyGain', 0.04]])] },
  ashen: { id: 'ashen', name: 'ผู้พิทักษ์เถ้าถ่าน', from: 'ชั้น 41 ขึ้นไป', tiers: [setTier(2, [['armorPct', 0.04]]), setTier(4, [['startBarrier', 0.015], ['hpPct', 0.03]])] },
};
export const SET_PIECES = 4;
const STRETCH_SETS: SetId[] = ['briar', 'grayfang', 'hellash', 'moonpact'];
/** chance that an elite / boss drop of magic quality or better (not a main hand) is a set piece */
export const SET_CHANCE: Partial<Record<LootSource, number>> = { elite: 0.25, boss: 0.4 };

/** pieces worn per set, with the lowest tier among them */
export function setCounts(items: (Item | undefined)[]): Map<SetId, { n: number; tier: number }> {
  const m = new Map<SetId, { n: number; tier: number }>();
  for (const it of items) {
    if (!it?.set || !SETS[it.set]) continue;
    const o = m.get(it.set);
    if (o) { o.n++; o.tier = Math.min(o.tier, it.tier); } else m.set(it.set, { n: 1, tier: it.tier });
  }
  return m;
}
/** set bonuses of everything a knight wears (call once per knight, after addItemBonus on each piece) */
export function addSetBonus(b: Bonus, items: (Item | undefined)[]) {
  for (const [id, c] of setCounts(items)) {
    for (const t of SETS[id].tiers) if (c.n >= t.n) for (const [k, v] of t.fx) (b as unknown as Record<string, number>)[k] += v * tierMul(c.tier, true);
  }
  capBonus(b);
}
/** the set block of an item's description; `worn` = pieces of that set the wearer has on (default 1) */
export function setInfo(it: Pick<Item, 'set' | 'tier'>, worn = 1, tier = it.tier): { name: string; have: number; total: number; tiers: { n: number; text: string; on: boolean }[] } | undefined {
  const d = it.set ? SETS[it.set] : undefined;
  if (!d) return undefined;
  // numbers at `tier` (the lowest tier among the pieces worn; this item's own when unworn)
  return { name: d.name, have: worn, total: SET_PIECES, tiers: d.tiers.map(t => ({ n: t.n, text: setTierText(t.fx, tier), on: worn >= t.n })) };
}

// ------------------------------------------------------------------ items
export interface Item {
  id: string;
  slot: Slot;
  kind?: WeaponKind | 'shield';
  name: string;
  tier: number; // I..VIII by tower depth
  quality: Quality; // affix count (AFFIX_COUNT): normal / magic / rare / epic / legendary / divine
  base: Partial<Record<StatKey, number>>;
  affixes: Affix[];
  plus: number; // refine level 0..PLUS_CAP
  /** legendary (level 1) and divine (level 2) items carry one special power */
  power?: ItemPower;
  /** set piece (expansion; older items have none) */
  set?: SetId;
}

/** refine cap (core/refine.ts REFINE.cap; +1..+5 never fail, +6..+10 can) */
export const PLUS_CAP = REFINE.cap;
export const QUALITY_TH = ['ธรรมดา', 'เวทมนตร์', 'หายาก', 'มหากาพย์', 'ตำนาน', 'ทิพย์'];
/**
 * colour per quality, the usual ARPG ladder: white-grey, green, blue, purple, orange, red. These are the
 * frame / glow hues; ui/items.css holds the same ladder (--q0..--q5) plus lighter text tones for names.
 * Knight rarity (core/knight.ts RARITY_TH, ui.css --r0..--r7) is a separate ladder that happens to share
 * its first five steps.
 */
export const QUALITY_COL = [0xa7afc2, 0x4fcf6a, 0x4d9bff, 0xa86bff, 0xff9330, 0xff4646];

/**
 * Base types. Every base keeps its stat line; names come in three bands by tier (I-II, III-V, VI-VIII) so
 * deeper floors drop differently named (and drawn) items. One-handed weapons and every armour piece have
 * a 7-point stat line per tier, two-handed weapons 10 (lance 9, hammer 9): new bases are sidegrades.
 */
export interface BaseDef { id: string; slot: Slot; kind?: WeaponKind | 'shield'; th: string; names: [string[], string[], string[]]; base: Partial<Record<StatKey, number>> }
export const BASES: BaseDef[] = [
  // main hand: the 7 P1 kinds
  { id: 'sword', slot: 'main', kind: 'sword', th: 'ดาบ', names: [['ดาบเหล็กกล้า', 'ดาบอัศวินฝึกหัด', 'ดาบใบหนาม'], ['ดาบคำสัตย์เงิน'], ['ดาบสุริยันพิทักษ์']], base: { STR: 5, DEX: 2 } },
  { id: 'greatsword', slot: 'main', kind: 'greatsword', th: 'ดาบสองมือ', names: [['ดาบใหญ่ไม้มะเกลือ', 'ดาบสองมือรอยร้าว'], ['ดาบใหญ่ผ่าเถ้า'], ['ดาบใหญ่บัลลังก์มังกร']], base: { STR: 8, VIT: 2 } },
  { id: 'bow', slot: 'main', kind: 'bow', th: 'ธนู', names: [['ธนูไม้ยู', 'ธนูนักล่าป่า'], ['ธนูกาดำ'], ['ธนูรุ่งอรุณไกล']], base: { DEX: 5, AGI: 2 } },
  { id: 'mace', slot: 'main', kind: 'mace', th: 'คทา', names: [['คทาเหล็กศักดิ์สิทธิ์', 'กระบองผู้แสวงบุญ'], ['คทาพิพากษา'], ['คทาตะวันศักดิ์สิทธิ์']], base: { WIS: 5, STR: 2 } },
  { id: 'staff', slot: 'main', kind: 'staff', th: 'ไม้เท้า', names: [['ไม้เท้ารูน', 'คทาแก่นโอ๊ก'], ['ไม้เท้าวิญญาณ'], ['ไม้เท้าดวงดาว']], base: { INT: 6, WIS: 1 } },
  { id: 'lance', slot: 'main', kind: 'lance', th: 'หอก', names: [['หอกเกล็ดมังกร', 'ง้าวเหล็กกล้า'], ['ทวนคำปฏิญาณ'], ['ง้าวจันทร์เสี้ยว']], base: { STR: 6, AGI: 2, DEX: 1 } },
  { id: 'axe', slot: 'main', kind: 'axe', th: 'ขวานศึก', names: [['ขวานศึกนรกเพลิง', 'ขวานเขี้ยวหมาป่า'], ['ขวานผ่ากระดูก'], ['ขวานทลายประตู']], base: { STR: 7, VIT: 3 } },
  // main hand: the expansion kinds
  { id: 'dagger', slot: 'main', kind: 'dagger', th: 'กริช', names: [['กริชเขี้ยวเงียบ', 'มีดสั้นนักล่า'], ['กริชพิษจันทร์'], ['กริชคู่สนธยา']], base: { AGI: 4, DEX: 3 } },
  { id: 'katana', slot: 'main', kind: 'katana', th: 'คาตานะ', names: [['คาตานะเหล็กพับ'], ['คาตานะซากุระ'], ['คาตานะอัสนีสวรรค์']], base: { DEX: 4, STR: 3 } },
  { id: 'hammer', slot: 'main', kind: 'hammer', th: 'ค้อนศึก', names: [['ค้อนหินโบราณ', 'ค้อนศึกเหล็ก'], ['ค้อนระฆัง'], ['ค้อนทลายพิภพ']], base: { STR: 6, VIT: 3 } },
  { id: 'tome', slot: 'main', kind: 'tome', th: 'คัมภีร์/ลูกแก้ว', names: [['คัมภีร์รูน', 'ลูกแก้วนักพรต'], ['คัมภีร์จันทร์ลึกลับ'], ['ดวงตาผู้หยั่งรู้']], base: { INT: 4, WIS: 3 } },
  { id: 'gun', slot: 'main', kind: 'gun', th: 'ปืน/หน้าไม้', names: [['หน้าไม้เหล็ก'], ['ปืนรูนจารึก'], ['ปืนใหญ่ถ่านเพลิง']], base: { DEX: 5, INT: 2 } },
  { id: 'fist', slot: 'main', kind: 'fist', th: 'สนับมือ/กรงเล็บ', names: [['สนับมือเหล็ก'], ['กรงเล็บพยัคฆ์'], ['ถุงมือไททัน']], base: { STR: 4, AGI: 3 } },
  { id: 'scythe', slot: 'main', kind: 'scythe', th: 'เคียว', names: [['เคียวเก็บเกี่ยว'], ['เคียวยมทูต'], ['เคียวเก็บเกี่ยวสุดท้าย']], base: { STR: 6, AGI: 2, INT: 2 } },
  { id: 'chain', slot: 'main', kind: 'chain', th: 'อาวุธโซ่', names: [['ตะบองโซ่ดาว'], ['ใบมีดโซ่ขด'], ['โซ่ตรวนอเวจี']], base: { STR: 4, DEX: 2, AGI: 1 } },
  // off hand (shield-bearing classes): three shields
  { id: 'shield', slot: 'off', kind: 'shield', th: 'โล่', names: [['โล่ไม้โอ๊ก', 'โล่หัวหมุดเหล็ก'], ['โล่ปราการ'], ['โล่อีจิส']], base: { DEF: 5, VIT: 2 } },
  { id: 'buckler', slot: 'off', kind: 'shield', th: 'โล่กลม', names: [['โล่กลมหนังวัว'], ['โล่กลมทองเหลือง'], ['โล่กลมจันทรา']], base: { DEF: 3, AGI: 2, DEX: 2 } },
  { id: 'ward', slot: 'off', kind: 'shield', th: 'โล่ยันต์', names: [['โล่สลักยันต์'], ['โล่กระจกศักดิ์สิทธิ์'], ['โล่แสงอรุณ']], base: { DEF: 4, WIS: 3 } },
  // head
  { id: 'helm', slot: 'head', th: 'หมวก', names: [['หมวกหนัง', 'หมวกเหล็กครอบ', 'ฮู้ดผู้เฝ้าป่า'], ['หมวกอัศวินขนนก'], ['หมวกราชสีห์ทอง']], base: { WIS: 3, VIT: 2 } },
  { id: 'greathelm', slot: 'head', th: 'หมวกเกราะ', names: [['หมวกเหล็กหน้ากาก'], ['หมวกเกราะป้อม'], ['หมวกมังกรดำ']], base: { VIT: 3, DEF: 2 } },
  { id: 'circlet', slot: 'head', th: 'มงกุฎ', names: [['รัดเกล้าเงิน'], ['มงกุฎเสียงสะท้อน'], ['มงกุฎดาราจักร']], base: { INT: 3, WIS: 2 } },
  // armour
  { id: 'mail', slot: 'armor', th: 'เกราะ', names: [['เสื้อเกราะโซ่', 'เกราะหนังเสริม', 'เสื้อคลุมบุนวม'], ['เกราะเหล็กแผ่น'], ['เกราะอัศวินสุริยัน']], base: { VIT: 4, DEF: 3 } },
  { id: 'robe', slot: 'armor', th: 'เสื้อคลุมเวท', names: [['เสื้อคลุมนักเวท'], ['เสื้อคลุมดวงดาว'], ['อาภรณ์ผู้หยั่งรู้']], base: { INT: 3, WIS: 2, VIT: 2 } },
  { id: 'leather', slot: 'armor', th: 'เกราะเบา', names: [['เสื้อหนังนักล่า'], ['เสื้อหนังเงา'], ['เกราะเกล็ดไวเวิร์น']], base: { AGI: 3, VIT: 2, DEX: 2 } },
  // boots
  { id: 'boots', slot: 'boots', th: 'รองเท้า', names: [['รองเท้าเดินป่า', 'รองเท้าเหล็กเบา'], ['รองเท้าลมกรด'], ['รองเท้าก้าวดารา']], base: { AGI: 4, DEF: 1 } },
  { id: 'greaves', slot: 'boots', th: 'สนับแข้ง', names: [['สนับแข้งเหล็ก'], ['สนับแข้งป้อมปราการ'], ['สนับแข้งมังกร']], base: { DEF: 3, VIT: 2 } },
  { id: 'sandals', slot: 'boots', th: 'รองเท้าผ้า', names: [['รองเท้าผู้แสวงบุญ'], ['รองเท้าเดินเมฆ'], ['รองเท้าบัวสวรรค์']], base: { AGI: 3, WIS: 2 } },
  // ring
  { id: 'ring', slot: 'ring', th: 'แหวน', names: [['แหวนหนาม', 'แหวนหินเงา', 'แหวนสาบาน'], ['แหวนจันทร์กลวง'], ['แหวนโชคชะตา']], base: { DEX: 2, LUK: 2 } },
  { id: 'band', slot: 'ring', th: 'แหวนนักรบ', names: [['แหวนเหล็กนักรบ'], ['แหวนเลือดสิงห์'], ['แหวนราชันย์ศึก']], base: { STR: 2, VIT: 2 } },
  { id: 'signet', slot: 'ring', th: 'แหวนตรา', names: [['แหวนตราปราชญ์'], ['แหวนอัญมณีเวท'], ['แหวนดวงตาสวรรค์']], base: { INT: 2, WIS: 2 } },
];
/** name band of a tier: I-II, III-V, VI-VIII */
export const nameBand = (tier: number) => (tier <= 2 ? 0 : tier <= 5 ? 1 : 2);
/** every base item name with its slot, kind, base type and band (read-only view for the per-item icons and their test) */
export const BASE_NAMES: readonly { name: string; slot: Slot; kind?: WeaponKind | 'shield'; base: string; band: number }[] =
  BASES.flatMap(b => b.names.flatMap((ns, band) => ns.map(name => ({ name, slot: b.slot, kind: b.kind, base: b.id, band }))));
const BASE_OF_NAME = new Map<string, BaseDef>(BASES.flatMap(b => b.names.flat().map(n => [n, b] as [string, BaseDef])));
/** the base type an item was made from (by its name; undefined for names not in the table) */
export const baseOf = (it: Pick<Item, 'name'>) => BASE_OF_NAME.get(it.name);
/** the item's type for the description line: weapon kind, else its base type, else the slot */
export const itemTypeTh = (it: Pick<Item, 'slot' | 'kind' | 'name'>) =>
  (it.kind && it.kind !== 'shield' ? KIND_TH[it.kind] : baseOf(it)?.th ?? (it.kind ? KIND_TH[it.kind] : SLOT_TH[it.slot]));

/** slot shares of a drop with no slot asked for: main hand 7 in 12, every other slot 1 in 12 (as in P1) */
const SLOT_WEIGHT: [Slot, number][] = [['main', 7], ['off', 1], ['head', 1], ['armor', 1], ['boots', 1], ['ring', 1]];
function pickSlot(rng: Rng): Slot {
  let x = rng.next() * 12;
  for (const [s, w] of SLOT_WEIGHT) { x -= w; if (x < 0) return s; }
  return 'ring';
}

/** exactly one rng draw: one of the slot's powers */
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

/** the set an elite / boss drop of this floor belongs to: the stretch's own; past floor 40 also Ashen Guard */
export function setForFloor(floor: number, roll: number): SetId {
  const st = Math.floor((Math.max(1, floor) - 1) / 10);
  if (st >= STRETCH_SETS.length && roll < 0.5) return 'ashen';
  return STRETCH_SETS[st % STRETCH_SETS.length];
}

export interface RollOpts {
  /** main-hand kinds the party can wield: half of the weapon drops pick among these (party-aware loot) */
  kinds?: readonly WeaponKind[];
  /** lower the result: tiers taken off the floor's tier (never below I) and quality grades taken off (never below common), forced quality included */
  down?: { tier: number; quality: number };
}
/** share of weapon drops that respect RollOpts.kinds */
export const SMART_WEAPON = 0.5;

/**
 * Loot: tier from floor (I = floors 1-10), quality weighted by source. `forceQ` replaces the rolled
 * quality (the roll is still drawn so the stream stays the same). Draws, in order: slot (unless asked),
 * party-aware weapon choice (main hand with opts.kinds), base, quality, set (elite / boss, magic+, not
 * the main hand), affixes, name, power (legendary+). Deterministic for a given stream and arguments.
 */
export function rollItem(rng: Rng, id: string, floor: number, source: LootSource, forSlot?: Slot, forceQ?: Quality, opts?: RollOpts): Item {
  const slot = forSlot ?? pickSlot(rng);
  let pool = BASES.filter(b => b.slot === slot);
  if (slot === 'main' && opts?.kinds?.length) {
    const mine = pool.filter(b => opts.kinds!.includes(b.kind as WeaponKind));
    if (rng.next() < SMART_WEAPON && mine.length) pool = mine;
  }
  const b = rng.pick(pool);
  const tier = Math.max(1, Math.min(8, 1 + Math.floor((floor - 1) / 10)) - (opts?.down?.tier ?? 0));
  const rolled = qualityFromRoll(rng.next(), source, floor);
  const quality = Math.max(0, (forceQ ?? rolled) - (opts?.down?.quality ?? 0)) as Quality;
  const it: Item = { id, slot: b.slot, kind: b.kind, name: '', tier, quality, base: {}, affixes: [], plus: 0 };
  const sc = SET_CHANCE[source];
  if (sc && quality >= 1 && slot !== 'main') {
    const r = rng.next();
    if (r < sc) it.set = setForFloor(floor, r / sc);
  }
  fillAffixes(rng, it.affixes, tier, affixTarget(it), slot);
  for (const [k, v] of Object.entries(b.base)) it.base[k as StatKey] = atTier(v!, tier);
  it.name = rng.pick(b.names[nameBand(tier)]);
  if (quality >= 4) it.power = rollPower(rng, b.slot, quality >= 5 ? 2 : 1);
  if (!it.kind) delete it.kind;
  if (!it.set) delete it.set;
  return it;
}

/** refine: +10% base per level to +5 (unchanged), more per level above (core/refine.ts REFINE.steps[].bonus) */
export const plusMul = (it: Item) => plusMulOf(it.plus);

/**
 * What refining gives beyond the base multiplier (owner's order, Dec 2026: a +2 ring showed the same numbers as +1).
 *  - every slot: a base stat grows by at least 1 a level (INT 3 is 4 at +1, 5 at +2), where x1.1 a level would have
 *    left a small number looking untouched for levels
 *  - accessories (the ring slot): most of their strength is in the blue lines and the power, which refining never
 *    touched, so those grow too, ACC_REFINE.perPlus of the rolled value a level. Affix values are rounded to one
 *    decimal here, once, so the screen and the engine use the same number.
 * An item at +0 is exactly what it was.
 */
export const ACC_REFINE = { slots: ['ring'] as Slot[], perPlus: 0.04 } as const;
export const isAccessory = (it: Pick<Item, 'slot'>) => ACC_REFINE.slots.includes(it.slot);
/** multiplier on an accessory's affixes and power (1 for other slots and at +0) */
export const accMul = (it: Pick<Item, 'slot' | 'plus'>) => (it.plus > 0 && isAccessory(it) ? 1 + ACC_REFINE.perPlus * it.plus : 1);
/** a base stat of `it` as the engine uses it (not floored; the screens floor it) */
export function baseValue(it: Item, v: number): number {
  const x = v * plusMul(it);
  return it.plus > 0 && v > 0 ? Math.max(x, v + it.plus) : x;
}
/** an affix of `it` as the engine and the screens use it */
export function affixValue(it: Item, a: Affix): number {
  const m = accMul(it);
  return m === 1 ? a.value : Math.round(a.value * m * 10) / 10;
}
/** the power of `it` as the engine uses it */
export const itemPowerValue = (it: Item) => { const m = accMul(it), v = powerValue(it.power!); return m === 1 ? v : v * m; };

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
  if (it.slot === 'main') return it.kind === w.main || (!!w.alt && it.kind === w.alt);
  if (it.slot === 'off') return w.shield;
  return true;
}

/** engine limits for summed bonuses (status time and start energy must stay positive / below full) */
function capBonus(b: Bonus) {
  b.tenacity = Math.min(0.8, b.tenacity);
  b.startEnergy = Math.min(1, b.startEnergy);
}

export function addItemBonus(b: Bonus, it: Item) {
  const rec = b as unknown as Record<string, number>;
  for (const [k, v] of Object.entries(it.base)) b.stats[k as StatKey] = (b.stats[k as StatKey] ?? 0) + baseValue(it, v!);
  for (const a of it.affixes) {
    const v = affixValue(it, a);
    if (a.key.length === 3 && a.key === a.key.toUpperCase()) b.stats[a.key as StatKey] = (b.stats[a.key as StatKey] ?? 0) + v;
    else rec[a.key] = (rec[a.key] ?? 0) + v / 100;
  }
  if (it.power) {
    const f = POWERS[it.power.id].field, pv = itemPowerValue(it);
    rec[f] = (rec[f] ?? 0) + pv;
    // ทะลวงเกราะ pierces magic resistance by the same share (docs/BALANCE_RULES_TH.md: magic had no answer to resist)
    if (it.power.id === 'sunder') b.resPen = (b.resPen ?? 0) + pv;
  }
  capBonus(b);
}

/** rough power of an item, for "is this an upgrade?" hints and auto-equip */
export function itemScore(it: Item, classId?: string): number {
  const c = classId ? CLASSES[classId] : undefined;
  // with a class, stats count by how much that class uses them: main x1.5, secondary x1, other x0.4
  const w = (k: string) => !c ? 1 : c.primary.includes(k as StatKey) ? 1.5 : c.secondary.includes(k as StatKey) ? 1 : 0.4;
  let v = 0;
  for (const [k, x] of Object.entries(it.base)) v += baseValue(it, x!) * w(k);
  for (const a of it.affixes) v += affixValue(it, a);
  if (it.power) v += POWER_SCORE[it.power.lvl] * it.tier * accMul(it);
  // a small nudge so of two equal pieces the set piece wins
  if (it.set) v += 1 * it.tier;
  return v + it.tier * 0.01;
}

/** short Thai description lines (plain; the UI uses core/itemDesc.ts) */
export function itemLines(it: Item): string[] {
  const out = Object.entries(it.base).map(([k, v]) => `${k} +${Math.floor(baseValue(it, v!))}`);
  for (const a of it.affixes) out.push(`${AFFIX_TH[a.key]?.th ?? a.key} +${affixValue(it, a)}${AFFIX_TH[a.key]?.pct ? '%' : ''}`);
  return out;
}
