/**
 * Prototype content (GDD appendix C, ch.13). IDs are stable; display names go through
 * locale keys later. All numbers are baseline hypotheses for playtesting.
 */
export type StatKey = 'STR' | 'VIT' | 'DEF' | 'AGI' | 'INT' | 'WIS' | 'DEX' | 'LUK';
export type Role = 'DPS' | 'Tank' | 'Support' | 'Control';
export type DamageType = 'physical' | 'magic';

export type Effect =
  | { kind: 'damage'; coef: number; type: DamageType; ignoreArmor?: number; markBonus?: number }
  | { kind: 'heal'; coef: number }
  | { kind: 'status'; status: StatusId; turns: number; chance?: number; stacks?: number }
  | { kind: 'barrier'; pctMaxHp: number; ofCaster?: boolean }
  | { kind: 'guard' }
  | { kind: 'cleanse'; count: number }
  | { kind: 'selfCost'; pctMaxHp: number };

export type TargetShape =
  | 'enemy_front' | 'enemy_any_lowest' | 'enemy_line2' | 'enemy_all'
  | 'ally_lowest' | 'ally_all' | 'self' | 'enemy_back';

export interface SkillDef {
  id: string;
  name: string;
  target: TargetShape;
  cooldown: number;
  ultimate?: boolean;
  effects: Effect[];
  /** for AI utility: only use when condition holds */
  when?: 'ally_hurt' | 'always';
  anim: 'attack' | 'guard';
  fx: 'slash' | 'heavy' | 'arrow' | 'holy' | 'rune' | 'dark' | 'bite' | 'shield';
}

export type StatusId = 'poison' | 'burn' | 'slow' | 'mark' | 'stun' | 'weaken';

export interface ClassDef {
  id: string;
  name: string;
  nameTh: string;
  role: Role;
  family: string;
  base: Record<StatKey, number>;
  primary: StatKey[];
  secondary: StatKey[];
  range: 'melee' | 'ranged';
  skills: string[]; // [active, ultimate]
  sprite: string;
}

const B = (s: string) => {
  const [STR, VIT, DEF, AGI, INT, WIS, DEX, LUK] = s.split('/').map(Number);
  return { STR, VIT, DEF, AGI, INT, WIS, DEX, LUK };
};

export const CLASSES: Record<string, ClassDef> = {
  K001: { id: 'K001', name: 'Sword Knight', nameTh: 'อัศวินดาบ', role: 'DPS', family: 'martial', base: B('14/12/10/12/5/7/12/8'),
    primary: ['STR', 'DEX'], secondary: ['VIT', 'AGI'], range: 'melee', skills: ['SK_SWORD_01', 'SK_SWORD_U'], sprite: 'knight_k001_base' },
  K003: { id: 'K003', name: 'Shield Knight', nameTh: 'อัศวินโล่', role: 'Tank', family: 'guardian', base: B('9/18/17/7/4/9/8/8'),
    primary: ['VIT', 'DEF'], secondary: ['STR', 'WIS'], range: 'melee', skills: ['SK_SHIELD_01', 'SK_SHIELD_U'], sprite: 'knight_k003_base' },
  K021: { id: 'K021', name: 'Bow Knight', nameTh: 'อัศวินธนู', role: 'DPS', family: 'ranged', base: B('12/9/7/15/5/6/17/8'),
    primary: ['DEX', 'AGI'], secondary: ['STR', 'VIT'], range: 'ranged', skills: ['SK_BOW_01', 'SK_BOW_U'], sprite: 'knight_k021_base' },
  K031: { id: 'K031', name: 'Paladin', nameTh: 'พาลาดิน', role: 'Support', family: 'holy', base: B('8/13/12/9/8/17/8/8'),
    primary: ['WIS', 'VIT'], secondary: ['DEF', 'STR'], range: 'melee', skills: ['SK_HOLY_01', 'SK_HOLY_U'], sprite: 'knight_k031_base' },
  K062: { id: 'K062', name: 'Rune Knight', nameTh: 'อัศวินรูน', role: 'Control', family: 'arcane', base: B('6/10/8/12/18/10/11/8'),
    primary: ['INT', 'DEX'], secondary: ['WIS', 'AGI'], range: 'ranged', skills: ['SK_RUNE_01', 'SK_RUNE_U'], sprite: 'knight_k062_base' },
  K042: { id: 'K042', name: 'Dark Knight', nameTh: 'อัศวินทมิฬ', role: 'DPS', family: 'dark', base: B('17/11/9/11/10/5/10/8'),
    primary: ['STR', 'VIT'], secondary: ['DEX', 'AGI'], range: 'melee', skills: ['SK_DARK_01', 'SK_DARK_U'], sprite: 'knight_k042_base' },
};

export const SKILLS: Record<string, SkillDef> = {
  BASIC_MELEE: { id: 'BASIC_MELEE', name: 'Attack', target: 'enemy_front', cooldown: 0, anim: 'attack', fx: 'slash',
    effects: [{ kind: 'damage', coef: 1.0, type: 'physical' }] },
  BASIC_RANGED: { id: 'BASIC_RANGED', name: 'Shot', target: 'enemy_any_lowest', cooldown: 0, anim: 'attack', fx: 'arrow',
    effects: [{ kind: 'damage', coef: 0.9, type: 'physical' }] },
  BASIC_MAGIC: { id: 'BASIC_MAGIC', name: 'Rune Bolt', target: 'enemy_any_lowest', cooldown: 0, anim: 'attack', fx: 'rune',
    effects: [{ kind: 'damage', coef: 0.9, type: 'magic' }] },

  SK_SWORD_01: { id: 'SK_SWORD_01', name: 'Cleave', target: 'enemy_front', cooldown: 2, anim: 'attack', fx: 'heavy',
    effects: [{ kind: 'damage', coef: 1.35, type: 'physical', markBonus: 0.15 }] },
  SK_SWORD_U: { id: 'SK_SWORD_U', name: 'Oath Blade', target: 'enemy_front', cooldown: 0, ultimate: true, anim: 'attack', fx: 'heavy',
    effects: [{ kind: 'damage', coef: 2.4, type: 'physical', markBonus: 0.15 }, { kind: 'status', status: 'mark', turns: 2 }] },
  SK_SHIELD_01: { id: 'SK_SHIELD_01', name: 'Intercept', target: 'ally_lowest', cooldown: 3, anim: 'guard', fx: 'shield', when: 'ally_hurt',
    effects: [{ kind: 'guard' }, { kind: 'barrier', pctMaxHp: 0.1, ofCaster: true }] },
  SK_SHIELD_U: { id: 'SK_SHIELD_U', name: 'Bulwark', target: 'ally_all', cooldown: 0, ultimate: true, anim: 'guard', fx: 'shield',
    effects: [{ kind: 'barrier', pctMaxHp: 0.12, ofCaster: true }] },
  SK_BOW_01: { id: 'SK_BOW_01', name: 'Piercing Bolt', target: 'enemy_line2', cooldown: 2, anim: 'attack', fx: 'arrow',
    effects: [{ kind: 'damage', coef: 1.1, type: 'physical', ignoreArmor: 0.15 }] },
  SK_BOW_U: { id: 'SK_BOW_U', name: 'Volley', target: 'enemy_all', cooldown: 0, ultimate: true, anim: 'attack', fx: 'arrow',
    effects: [{ kind: 'damage', coef: 0.9, type: 'physical' }] },
  SK_HOLY_01: { id: 'SK_HOLY_01', name: 'Sacred Mend', target: 'ally_lowest', cooldown: 3, anim: 'attack', fx: 'holy', when: 'ally_hurt',
    effects: [{ kind: 'heal', coef: 1.2 }, { kind: 'cleanse', count: 1 }] },
  SK_HOLY_U: { id: 'SK_HOLY_U', name: 'Sanctuary', target: 'ally_all', cooldown: 0, ultimate: true, anim: 'attack', fx: 'holy',
    effects: [{ kind: 'heal', coef: 0.8 }, { kind: 'cleanse', count: 1 }] },
  SK_RUNE_01: { id: 'SK_RUNE_01', name: 'Sigil Bind', target: 'enemy_any_lowest', cooldown: 2, anim: 'attack', fx: 'rune',
    effects: [{ kind: 'damage', coef: 0.9, type: 'magic' }, { kind: 'status', status: 'slow', turns: 2 }] },
  SK_RUNE_U: { id: 'SK_RUNE_U', name: 'Rune Cascade', target: 'enemy_all', cooldown: 0, ultimate: true, anim: 'attack', fx: 'rune',
    effects: [{ kind: 'damage', coef: 1.1, type: 'magic' }, { kind: 'status', status: 'slow', turns: 1 }] },
  SK_DARK_01: { id: 'SK_DARK_01', name: 'Blood Bargain', target: 'enemy_front', cooldown: 3, anim: 'attack', fx: 'dark',
    effects: [{ kind: 'selfCost', pctMaxHp: 0.05 }, { kind: 'damage', coef: 1.7, type: 'physical' }] },
  SK_DARK_U: { id: 'SK_DARK_U', name: 'Doomfall', target: 'enemy_front', cooldown: 0, ultimate: true, anim: 'attack', fx: 'dark',
    effects: [{ kind: 'selfCost', pctMaxHp: 0.08 }, { kind: 'damage', coef: 2.6, type: 'physical' }, { kind: 'status', status: 'weaken', turns: 2 }] },

  // enemies
  E_BITE: { id: 'E_BITE', name: 'Thorn Bite', target: 'enemy_front', cooldown: 2, anim: 'attack', fx: 'bite',
    effects: [{ kind: 'damage', coef: 1.0, type: 'physical' }, { kind: 'status', status: 'poison', turns: 3, stacks: 1 }] },
  E_BACKSHOT: { id: 'E_BACKSHOT', name: 'Grave Arrow', target: 'enemy_back', cooldown: 0, anim: 'attack', fx: 'arrow',
    effects: [{ kind: 'damage', coef: 1.0, type: 'physical' }] },
  E_BONEGUARD: { id: 'E_BONEGUARD', name: 'Bone Wall', target: 'ally_lowest', cooldown: 3, anim: 'guard', fx: 'shield', when: 'ally_hurt',
    effects: [{ kind: 'guard' }, { kind: 'barrier', pctMaxHp: 0.1, ofCaster: true }] },
  E_THORN_CHARGE: { id: 'E_THORN_CHARGE', name: 'Thorn Charge', target: 'enemy_front', cooldown: 3, anim: 'attack', fx: 'heavy',
    effects: [{ kind: 'damage', coef: 1.9, type: 'physical' }, { kind: 'status', status: 'poison', turns: 3, stacks: 2 }] },
};

export interface EnemyDef {
  id: string;
  name: string;
  nameTh: string;
  hp: number; atk: number; armor: number;
  speed: number; dex: number; agi: number; resist: number;
  range: 'melee' | 'ranged';
  skills: string[];
  basic: string;
  sprite: string;
  boss?: boolean;
  /** skill forced on a fixed rhythm and telegraphed as intent (bosses) */
  pattern?: { skill: string; every: number; first: number };
}

export const ENEMIES: Record<string, EnemyDef> = {
  E_HOLLOW_SQUIRE: { id: 'E_HOLLOW_SQUIRE', name: 'Hollow Squire', nameTh: 'อัศวินฝึกหัดกลวง', hp: 130, atk: 24, armor: 12, speed: 58, dex: 10, agi: 8, resist: 8,
    range: 'melee', skills: [], basic: 'BASIC_MELEE', sprite: 'e_hollow_squire' },
  E_THORN_BEAST: { id: 'E_THORN_BEAST', name: 'Thorn Beast', nameTh: 'อสูรหนาม', hp: 100, atk: 30, armor: 8, speed: 70, dex: 12, agi: 14, resist: 6,
    range: 'melee', skills: ['E_BITE'], basic: 'BASIC_MELEE', sprite: 'e_thorn_beast' },
  E_GRAVE_ARCHER: { id: 'E_GRAVE_ARCHER', name: 'Grave Archer', nameTh: 'นักธนูหลุมศพ', hp: 90, atk: 26, armor: 7, speed: 64, dex: 14, agi: 10, resist: 6,
    range: 'ranged', skills: [], basic: 'E_BACKSHOT', sprite: 'e_grave_archer' },
  E_BONE_GUARD: { id: 'E_BONE_GUARD', name: 'Bone Guard', nameTh: 'องครักษ์กระดูก', hp: 180, atk: 18, armor: 25, speed: 52, dex: 8, agi: 6, resist: 12,
    range: 'melee', skills: ['E_BONEGUARD'], basic: 'BASIC_MELEE', sprite: 'e_bone_guard' },
  B_THORN_KNIGHT: { id: 'B_THORN_KNIGHT', name: 'Thorn Knight', nameTh: 'อัศวินหนาม', hp: 450, atk: 38, armor: 24, speed: 62, dex: 12, agi: 8, resist: 18,
    range: 'melee', skills: [], basic: 'BASIC_MELEE', sprite: 'b_thorn_knight', boss: true,
    pattern: { skill: 'E_THORN_CHARGE', every: 3, first: 3 } },
};

export interface EncounterDef {
  id: string;
  /** enemies by slot: 0-1 front, 2-4 back */
  slots: (string | null)[];
}

export const ENCOUNTERS: EncounterDef[] = [
  { id: 'F1_A', slots: ['E_HOLLOW_SQUIRE', 'E_HOLLOW_SQUIRE', null, null, null] },
  { id: 'F2_A', slots: ['E_THORN_BEAST', 'E_HOLLOW_SQUIRE', 'E_GRAVE_ARCHER', null, null] },
  { id: 'F3_A', slots: ['E_BONE_GUARD', 'E_THORN_BEAST', 'E_GRAVE_ARCHER', null, 'E_GRAVE_ARCHER'] },
  { id: 'F4_A', slots: ['E_BONE_GUARD', 'E_HOLLOW_SQUIRE', 'E_GRAVE_ARCHER', 'E_THORN_BEAST', null] },
  { id: 'F1_B', slots: ['E_THORN_BEAST', 'E_HOLLOW_SQUIRE', null, null, null] },
  { id: 'F2_B', slots: ['E_BONE_GUARD', 'E_HOLLOW_SQUIRE', null, 'E_GRAVE_ARCHER', null] },
  { id: 'F3_B', slots: ['E_HOLLOW_SQUIRE', 'E_THORN_BEAST', 'E_THORN_BEAST', null, 'E_GRAVE_ARCHER'] },
  { id: 'F4_B', slots: ['E_BONE_GUARD', 'E_BONE_GUARD', 'E_GRAVE_ARCHER', null, 'E_GRAVE_ARCHER'] },
  { id: 'F5_BOSS', slots: ['B_THORN_KNIGHT', null, null, 'E_GRAVE_ARCHER', null] },
];
