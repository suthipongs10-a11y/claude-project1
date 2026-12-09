/**
 * Prototype content (GDD appendix C, ch.13). IDs are stable; display names go through
 * locale keys later. All numbers are baseline hypotheses for playtesting.
 */
export type StatKey = 'STR' | 'VIT' | 'DEF' | 'AGI' | 'INT' | 'WIS' | 'DEX' | 'LUK';
export type Role = 'DPS' | 'Tank' | 'Support' | 'Control';
export type DamageType = 'physical' | 'magic';

export type Effect =
  | { kind: 'damage'; coef: number; type: DamageType; ignoreArmor?: number; markBonus?: number; drain?: number }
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
  /**
   * Presentation only (never read by the engine): how the caster's body performs the skill.
   * attack = alternating basic swing / shot, leap = jump slash (melee) or pounce (beasts),
   * power = planted heavy shot, cast = raise-hold-release spell, guard = step in and plant the
   * shield, combo = two quick cuts. Ultimates and boss telegraphs hold a power stance during the
   * wind-up and release with this motion's contact frames.
   */
  anim: SkillMotion;
  fx: 'slash' | 'heavy' | 'arrow' | 'holy' | 'rune' | 'dark' | 'bite' | 'shield' | 'poison';
  /** wind-up in seconds for a normal skill (default 0.25); recovery shrinks to match, see battle.ts */
  windup?: number;
  /** boss charge: dash through to the target before the hit */
  dash?: boolean;
  /** lands wherever the target stands (telegraphed boss spells): no reach check */
  anyRange?: boolean;
}

export type SkillMotion = 'attack' | 'leap' | 'power' | 'cast' | 'guard' | 'combo';

export type StatusId = 'poison' | 'burn' | 'slow' | 'mark' | 'stun' | 'weaken';

export interface ClassDef {
  /** the knight's own name, from the Aura Knights character sheets */
  hero: string;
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
  /** basic attack override (default: melee swing / arrow) */
  basic?: string;
}

const B = (s: string) => {
  const [STR, VIT, DEF, AGI, INT, WIS, DEX, LUK] = s.split('/').map(Number);
  return { STR, VIT, DEF, AGI, INT, WIS, DEX, LUK };
};

export const CLASSES: Record<string, ClassDef> = {
  K001: { id: 'K001', hero: 'Aldric', name: 'Sword Knight', nameTh: 'อัศวินดาบ', role: 'DPS', family: 'martial', base: B('14/12/10/12/5/7/12/8'),
    primary: ['STR', 'DEX'], secondary: ['VIT', 'AGI'], range: 'melee', skills: ['SK_SWORD_01', 'SK_SWORD_U'], sprite: 'knight_k001_base' },
  K003: { id: 'K003', hero: 'Mirelle', name: 'Shield Knight', nameTh: 'อัศวินโล่', role: 'Tank', family: 'guardian', base: B('9/18/17/7/4/9/8/8'),
    primary: ['VIT', 'DEF'], secondary: ['STR', 'WIS'], range: 'melee', skills: ['SK_SHIELD_01', 'SK_SHIELD_U'], sprite: 'knight_k003_base' },
  K021: { id: 'K021', hero: 'Talren', name: 'Bow Knight', nameTh: 'อัศวินธนู', role: 'DPS', family: 'ranged', base: B('12/9/7/15/5/6/17/8'),
    primary: ['DEX', 'AGI'], secondary: ['STR', 'VIT'], range: 'ranged', skills: ['SK_BOW_01', 'SK_BOW_U'], sprite: 'knight_k021_base' },
  K031: { id: 'K031', hero: 'Aurel', name: 'Paladin', nameTh: 'พาลาดิน', role: 'Support', family: 'holy', base: B('8/13/12/9/8/17/8/8'),
    primary: ['WIS', 'VIT'], secondary: ['DEF', 'STR'], range: 'melee', skills: ['SK_HOLY_01', 'SK_HOLY_U'], sprite: 'knight_k031_base' },
  K062: { id: 'K062', hero: 'Sigrune', name: 'Rune Knight', nameTh: 'อัศวินรูน', role: 'Control', family: 'arcane', base: B('6/10/8/12/18/10/11/8'),
    primary: ['INT', 'DEX'], secondary: ['WIS', 'AGI'], range: 'ranged', skills: ['SK_RUNE_01', 'SK_RUNE_U'], sprite: 'knight_k062_base' },
  K042: { id: 'K042', hero: 'Noxen', name: 'Dark Knight', nameTh: 'อัศวินทมิฬ', role: 'DPS', family: 'dark', base: B('17/11/9/11/10/5/10/8'),
    primary: ['STR', 'VIT'], secondary: ['DEX', 'AGI'], range: 'melee', skills: ['SK_DARK_01', 'SK_DARK_U'], sprite: 'knight_k042_base' },
  // P2 (GDD appendix A): one more archetype per family so every family synergy can reach 2+
  K004: { id: 'K004', hero: 'Vesper', name: 'Dualblade Knight', nameTh: 'อัศวินดาบคู่', role: 'DPS', family: 'martial', base: B('16/12/10/13/5/6/13/8'),
    primary: ['STR', 'AGI'], secondary: ['DEX', 'LUK'], range: 'melee', skills: ['SK_DUAL_01', 'SK_DUAL_U'], sprite: 'knight_k004_base' },
  K019: { id: 'K019', hero: 'Elara', name: 'Aegis Knight', nameTh: 'อัศวินอีจิส', role: 'Support', family: 'guardian', base: B('7/16/15/7/6/14/7/8'),
    primary: ['VIT', 'WIS'], secondary: ['DEF', 'INT'], range: 'melee', skills: ['SK_AEGIS_01', 'SK_AEGIS_U'], sprite: 'knight_k019_base' },
  K022: { id: 'K022', hero: 'Dagmar', name: 'Crossbow Knight', nameTh: 'อัศวินหน้าไม้', role: 'DPS', family: 'ranged', base: B('14/10/9/10/5/6/16/8'),
    primary: ['DEX', 'STR'], secondary: ['VIT', 'LUK'], range: 'ranged', skills: ['SK_XBOW_01', 'SK_XBOW_U'], sprite: 'knight_k022_base' },
  K038: { id: 'K038', hero: 'Neriel', name: 'Seraph Knight', nameTh: 'อัศวินเซราฟ', role: 'Support', family: 'holy', base: B('5/11/9/11/10/18/8/9'),
    primary: ['WIS', 'INT'], secondary: ['VIT', 'AGI'], range: 'ranged', skills: ['SK_SERAPH_01', 'SK_SERAPH_U'], sprite: 'knight_k038_base', basic: 'BASIC_HOLY' },
  K064: { id: 'K064', hero: 'Arveia', name: 'Arcane Knight', nameTh: 'อัศวินอาคม', role: 'DPS', family: 'arcane', base: B('5/9/7/11/19/9/12/8'),
    primary: ['INT', 'DEX'], secondary: ['WIS', 'LUK'], range: 'ranged', skills: ['SK_ARC_01', 'SK_ARC_U'], sprite: 'knight_k064_base', basic: 'BASIC_MAGIC' },
  K043: { id: 'K043', hero: 'Vorren', name: 'Death Knight', nameTh: 'อัศวินมรณะ', role: 'DPS', family: 'dark', base: B('15/14/11/8/11/6/8/7'),
    primary: ['STR', 'VIT'], secondary: ['INT', 'DEF'], range: 'melee', skills: ['SK_DEATH_01', 'SK_DEATH_U'], sprite: 'knight_k043_base' },
};

export const SKILLS: Record<string, SkillDef> = {
  BASIC_MELEE: { id: 'BASIC_MELEE', name: 'Attack', target: 'enemy_front', cooldown: 0, anim: 'attack', fx: 'slash',
    effects: [{ kind: 'damage', coef: 1.0, type: 'physical' }] },
  BASIC_RANGED: { id: 'BASIC_RANGED', name: 'Shot', target: 'enemy_any_lowest', cooldown: 0, anim: 'attack', fx: 'arrow',
    effects: [{ kind: 'damage', coef: 0.9, type: 'physical' }] },
  BASIC_MAGIC: { id: 'BASIC_MAGIC', name: 'Rune Bolt', target: 'enemy_any_lowest', cooldown: 0, anim: 'attack', fx: 'rune',
    effects: [{ kind: 'damage', coef: 0.9, type: 'magic' }] },

  SK_SWORD_01: { id: 'SK_SWORD_01', name: 'Cleave', target: 'enemy_front', cooldown: 2, windup: 0.5, anim: 'leap', fx: 'heavy',
    effects: [{ kind: 'damage', coef: 1.35, type: 'physical', markBonus: 0.15 }] },
  SK_SWORD_U: { id: 'SK_SWORD_U', name: 'Oath Blade', target: 'enemy_front', cooldown: 0, ultimate: true, anim: 'leap', fx: 'heavy',
    effects: [{ kind: 'damage', coef: 2.4, type: 'physical', markBonus: 0.15 }, { kind: 'status', status: 'mark', turns: 2 }] },
  SK_SHIELD_01: { id: 'SK_SHIELD_01', name: 'Intercept', target: 'ally_lowest', cooldown: 3, anim: 'guard', fx: 'shield', when: 'ally_hurt',
    effects: [{ kind: 'guard' }, { kind: 'barrier', pctMaxHp: 0.1, ofCaster: true }] },
  SK_SHIELD_U: { id: 'SK_SHIELD_U', name: 'Bulwark', target: 'ally_all', cooldown: 0, ultimate: true, anim: 'guard', fx: 'shield',
    effects: [{ kind: 'barrier', pctMaxHp: 0.12, ofCaster: true }] },
  SK_BOW_01: { id: 'SK_BOW_01', name: 'Piercing Bolt', target: 'enemy_line2', cooldown: 2, windup: 0.45, anim: 'power', fx: 'arrow',
    effects: [{ kind: 'damage', coef: 1.1, type: 'physical', ignoreArmor: 0.15 }] },
  SK_BOW_U: { id: 'SK_BOW_U', name: 'Volley', target: 'enemy_all', cooldown: 0, ultimate: true, anim: 'power', fx: 'arrow',
    effects: [{ kind: 'damage', coef: 0.9, type: 'physical' }] },
  SK_HOLY_01: { id: 'SK_HOLY_01', name: 'Sacred Mend', target: 'ally_lowest', cooldown: 3, windup: 0.45, anim: 'cast', fx: 'holy', when: 'ally_hurt',
    effects: [{ kind: 'heal', coef: 1.2 }, { kind: 'cleanse', count: 1 }] },
  SK_HOLY_U: { id: 'SK_HOLY_U', name: 'Sanctuary', target: 'ally_all', cooldown: 0, ultimate: true, anim: 'cast', fx: 'holy',
    effects: [{ kind: 'heal', coef: 0.8 }, { kind: 'cleanse', count: 1 }] },
  SK_RUNE_01: { id: 'SK_RUNE_01', name: 'Sigil Bind', target: 'enemy_any_lowest', cooldown: 2, windup: 0.45, anim: 'cast', fx: 'rune',
    effects: [{ kind: 'damage', coef: 0.9, type: 'magic' }, { kind: 'status', status: 'slow', turns: 2 }] },
  SK_RUNE_U: { id: 'SK_RUNE_U', name: 'Rune Cascade', target: 'enemy_all', cooldown: 0, ultimate: true, anim: 'cast', fx: 'rune',
    effects: [{ kind: 'damage', coef: 1.1, type: 'magic' }, { kind: 'status', status: 'slow', turns: 1 }] },
  SK_DARK_01: { id: 'SK_DARK_01', name: 'Blood Bargain', target: 'enemy_front', cooldown: 3, windup: 0.5, anim: 'leap', fx: 'dark',
    effects: [{ kind: 'selfCost', pctMaxHp: 0.05 }, { kind: 'damage', coef: 1.7, type: 'physical' }] },
  SK_DARK_U: { id: 'SK_DARK_U', name: 'Doomfall', target: 'enemy_front', cooldown: 0, ultimate: true, anim: 'leap', fx: 'dark',
    effects: [{ kind: 'selfCost', pctMaxHp: 0.08 }, { kind: 'damage', coef: 2.6, type: 'physical' }, { kind: 'status', status: 'weaken', turns: 2 }] },

  BASIC_HOLY: { id: 'BASIC_HOLY', name: 'Halo Bolt', target: 'enemy_any_lowest', cooldown: 0, anim: 'attack', fx: 'holy',
    effects: [{ kind: 'damage', coef: 0.8, type: 'magic' }] },
  SK_DUAL_01: { id: 'SK_DUAL_01', name: 'Twin Cut', target: 'enemy_front', cooldown: 2, anim: 'combo', fx: 'slash',
    effects: [{ kind: 'damage', coef: 0.95, type: 'physical' }, { kind: 'damage', coef: 0.95, type: 'physical' }] },
  SK_DUAL_U: { id: 'SK_DUAL_U', name: 'Blade Tempest', target: 'enemy_all', cooldown: 0, ultimate: true, anim: 'leap', fx: 'heavy',
    effects: [{ kind: 'damage', coef: 0.75, type: 'physical' }, { kind: 'damage', coef: 0.5, type: 'physical' }, { kind: 'status', status: 'mark', turns: 2 }] },
  SK_AEGIS_01: { id: 'SK_AEGIS_01', name: 'Aegis Dome', target: 'ally_all', cooldown: 4, anim: 'guard', fx: 'shield', when: 'ally_hurt',
    effects: [{ kind: 'barrier', pctMaxHp: 0.06, ofCaster: true }] },
  SK_AEGIS_U: { id: 'SK_AEGIS_U', name: 'Aegis Sanctum', target: 'ally_all', cooldown: 0, ultimate: true, anim: 'guard', fx: 'shield',
    effects: [{ kind: 'barrier', pctMaxHp: 0.14, ofCaster: true }, { kind: 'cleanse', count: 1 }] },
  SK_XBOW_01: { id: 'SK_XBOW_01', name: 'Heavy Bolt', target: 'enemy_front', cooldown: 3, windup: 0.5, anim: 'power', fx: 'arrow',
    effects: [{ kind: 'damage', coef: 1.5, type: 'physical', ignoreArmor: 0.4 }] },
  SK_XBOW_U: { id: 'SK_XBOW_U', name: 'Siege Barrage', target: 'enemy_all', cooldown: 0, ultimate: true, anim: 'power', fx: 'arrow',
    effects: [{ kind: 'damage', coef: 1.0, type: 'physical', ignoreArmor: 0.3 }] },
  SK_SERAPH_01: { id: 'SK_SERAPH_01', name: 'Seraph Wings', target: 'ally_all', cooldown: 4, windup: 0.45, anim: 'cast', fx: 'holy', when: 'ally_hurt',
    effects: [{ kind: 'heal', coef: 0.55 }] },
  SK_SERAPH_U: { id: 'SK_SERAPH_U', name: 'Choir of Wings', target: 'ally_all', cooldown: 0, ultimate: true, anim: 'cast', fx: 'holy',
    effects: [{ kind: 'heal', coef: 0.9 }, { kind: 'barrier', pctMaxHp: 0.06 }] },
  SK_ARC_01: { id: 'SK_ARC_01', name: 'Arcane Burst', target: 'enemy_all', cooldown: 3, windup: 0.5, anim: 'cast', fx: 'rune',
    effects: [{ kind: 'damage', coef: 0.55, type: 'magic' }] },
  SK_ARC_U: { id: 'SK_ARC_U', name: 'Starfall', target: 'enemy_all', cooldown: 0, ultimate: true, anim: 'cast', fx: 'rune',
    effects: [{ kind: 'damage', coef: 1.3, type: 'magic' }, { kind: 'status', status: 'burn', turns: 2 }] },
  SK_DEATH_01: { id: 'SK_DEATH_01', name: 'Soul Drain', target: 'enemy_front', cooldown: 3, windup: 0.45, anim: 'cast', fx: 'dark',
    effects: [{ kind: 'damage', coef: 1.2, type: 'physical', drain: 0.5 }] },
  SK_DEATH_U: { id: 'SK_DEATH_U', name: 'Requiem', target: 'enemy_front', cooldown: 0, ultimate: true, anim: 'leap', fx: 'dark',
    effects: [{ kind: 'damage', coef: 2.2, type: 'physical', drain: 0.6 }, { kind: 'status', status: 'weaken', turns: 2 }] },

  // enemies
  E_BITE: { id: 'E_BITE', name: 'Thorn Bite', target: 'enemy_front', cooldown: 2, windup: 0.45, anim: 'leap', fx: 'bite',
    effects: [{ kind: 'damage', coef: 1.0, type: 'physical' }, { kind: 'status', status: 'poison', turns: 3, stacks: 1 }] },
  E_BACKSHOT: { id: 'E_BACKSHOT', name: 'Grave Arrow', target: 'enemy_back', cooldown: 0, anim: 'attack', fx: 'arrow',
    effects: [{ kind: 'damage', coef: 1.0, type: 'physical' }] },
  E_BONEGUARD: { id: 'E_BONEGUARD', name: 'Bone Wall', target: 'ally_lowest', cooldown: 3, anim: 'guard', fx: 'shield', when: 'ally_hurt',
    effects: [{ kind: 'guard' }, { kind: 'barrier', pctMaxHp: 0.1, ofCaster: true }] },
  E_THORN_CHARGE: { id: 'E_THORN_CHARGE', name: 'Thorn Charge', target: 'enemy_front', cooldown: 3, anim: 'leap', fx: 'heavy',
    effects: [{ kind: 'damage', coef: 1.9, type: 'physical' }, { kind: 'status', status: 'poison', turns: 3, stacks: 2 }], dash: true },

  // floors 6-10: Whispering Woods deep (poison / beast)
  E_REND: { id: 'E_REND', name: 'Rending Lunge', target: 'enemy_front', cooldown: 3, windup: 0.45, anim: 'leap', fx: 'bite',
    effects: [{ kind: 'damage', coef: 1.35, type: 'physical' }, { kind: 'status', status: 'poison', turns: 2, stacks: 1 }] },
  E_SPORE_BOLT: { id: 'E_SPORE_BOLT', name: 'Spore Bolt', target: 'enemy_any_lowest', cooldown: 0, anim: 'attack', fx: 'poison',
    effects: [{ kind: 'damage', coef: 0.85, type: 'magic' }] },
  E_SPORE_CLOUD: { id: 'E_SPORE_CLOUD', name: 'Spore Cloud', target: 'enemy_all', cooldown: 4, windup: 0.5, anim: 'cast', fx: 'poison', anyRange: true,
    effects: [{ kind: 'damage', coef: 0.35, type: 'magic' }, { kind: 'status', status: 'poison', turns: 3, stacks: 1 }] },
  E_MOSS_MEND: { id: 'E_MOSS_MEND', name: 'Moss Mend', target: 'ally_lowest', cooldown: 3, windup: 0.45, anim: 'cast', fx: 'holy', when: 'ally_hurt',
    effects: [{ kind: 'heal', coef: 1.1 }, { kind: 'cleanse', count: 1 }] },
  E_ROOT_SLAM: { id: 'E_ROOT_SLAM', name: 'Root Slam', target: 'enemy_front', cooldown: 3, windup: 0.5, anim: 'leap', fx: 'heavy',
    effects: [{ kind: 'damage', coef: 1.1, type: 'physical' }, { kind: 'status', status: 'slow', turns: 2 }] },
  // Briar Warden (floor 10): rotating telegraphed moves + phases
  BW_BRIAR_CLEAVE: { id: 'BW_BRIAR_CLEAVE', name: 'Briar Cleave', target: 'enemy_front', cooldown: 0, anim: 'leap', fx: 'heavy', dash: true,
    effects: [{ kind: 'damage', coef: 1.8, type: 'physical' }, { kind: 'status', status: 'poison', turns: 3, stacks: 2 }] },
  BW_ROOT_SNARE: { id: 'BW_ROOT_SNARE', name: 'Root Snare', target: 'enemy_all', cooldown: 0, anim: 'cast', fx: 'poison', anyRange: true,
    effects: [{ kind: 'damage', coef: 0.55, type: 'magic' }, { kind: 'status', status: 'slow', turns: 2 }] },
  BW_THORN_LANCE: { id: 'BW_THORN_LANCE', name: 'Thorn Lance', target: 'enemy_back', cooldown: 0, anim: 'cast', fx: 'poison', anyRange: true,
    effects: [{ kind: 'damage', coef: 1.5, type: 'physical' }, { kind: 'status', status: 'poison', turns: 3, stacks: 1 }] },
  BW_BRIAR_BLOOM: { id: 'BW_BRIAR_BLOOM', name: 'Briar Bloom', target: 'enemy_all', cooldown: 0, anim: 'cast', fx: 'poison', anyRange: true,
    effects: [{ kind: 'damage', coef: 0.9, type: 'magic' }, { kind: 'status', status: 'poison', turns: 3, stacks: 2 }] },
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
  /** skill forced on a fixed rhythm and telegraphed as intent (bosses); cycle rotates through several moves */
  pattern?: { skill: string; every: number; first: number; cycle?: string[] };
  /** HP thresholds (fraction) that trigger a phase: one-off skill + faster pattern (GDD ch.13: phases at 60/30%) */
  phases?: { at: number; skill: string; hasten: number; name: string }[];
  /** enemy heals scale off attack instead of WIS */
  healer?: boolean;
  /** half body width in world px (default 10, bosses 20): sizes standing spots and spacing */
  bodyW?: number;
}

export const ENEMIES: Record<string, EnemyDef> = {
  E_HOLLOW_SQUIRE: { id: 'E_HOLLOW_SQUIRE', name: 'Hollow Squire', nameTh: 'อัศวินฝึกหัดกลวง', hp: 130, atk: 24, armor: 12, speed: 58, dex: 10, agi: 8, resist: 8,
    range: 'melee', skills: [], basic: 'BASIC_MELEE', sprite: 'e_hollow_squire' },
  E_THORN_BEAST: { id: 'E_THORN_BEAST', name: 'Thorn Beast', nameTh: 'อสูรหนาม', hp: 100, atk: 30, armor: 8, speed: 70, dex: 12, agi: 14, resist: 6,
    range: 'melee', skills: ['E_BITE'], basic: 'BASIC_MELEE', sprite: 'e_thorn_beast', bodyW: 15 },
  E_GRAVE_ARCHER: { id: 'E_GRAVE_ARCHER', name: 'Grave Archer', nameTh: 'นักธนูหลุมศพ', hp: 90, atk: 26, armor: 7, speed: 64, dex: 14, agi: 10, resist: 6,
    range: 'ranged', skills: [], basic: 'E_BACKSHOT', sprite: 'e_grave_archer' },
  E_BONE_GUARD: { id: 'E_BONE_GUARD', name: 'Bone Guard', nameTh: 'องครักษ์กระดูก', hp: 180, atk: 18, armor: 25, speed: 52, dex: 8, agi: 6, resist: 12,
    range: 'melee', skills: ['E_BONEGUARD'], basic: 'BASIC_MELEE', sprite: 'e_bone_guard' },
  B_THORN_KNIGHT: { id: 'B_THORN_KNIGHT', name: 'Thorn Knight', nameTh: 'อัศวินหนาม', hp: 450, atk: 38, armor: 24, speed: 62, dex: 12, agi: 8, resist: 18,
    range: 'melee', skills: [], basic: 'BASIC_MELEE', sprite: 'b_thorn_knight', boss: true,
    pattern: { skill: 'E_THORN_CHARGE', every: 3, first: 3 } },
  E_BRIAR_WOLF: { id: 'E_BRIAR_WOLF', name: 'Briar Wolf', nameTh: 'หมาป่าหนามพิษ', hp: 95, atk: 30, armor: 7, speed: 78, dex: 14, agi: 18, resist: 6,
    range: 'melee', skills: ['E_REND'], basic: 'BASIC_MELEE', sprite: 'e_briar_wolf', bodyW: 15 },
  E_SPORE_SHAMAN: { id: 'E_SPORE_SHAMAN', name: 'Spore Shaman', nameTh: 'หมอผีสปอร์', hp: 85, atk: 24, armor: 5, speed: 60, dex: 12, agi: 9, resist: 14,
    range: 'ranged', skills: ['E_SPORE_CLOUD'], basic: 'E_SPORE_BOLT', sprite: 'e_spore_shaman' },
  E_MOSS_DRUID: { id: 'E_MOSS_DRUID', name: 'Moss Druid', nameTh: 'ดรูอิดตะไคร่', hp: 95, atk: 20, armor: 6, speed: 58, dex: 10, agi: 8, resist: 14,
    range: 'ranged', skills: ['E_MOSS_MEND'], basic: 'E_SPORE_BOLT', sprite: 'e_moss_druid', healer: true },
  E_THORN_SENTINEL: { id: 'E_THORN_SENTINEL', name: 'Thorn Sentinel', nameTh: 'ทหารยามหนาม', hp: 200, atk: 22, armor: 28, speed: 50, dex: 9, agi: 6, resist: 14,
    range: 'melee', skills: ['E_BONEGUARD', 'E_ROOT_SLAM'], basic: 'BASIC_MELEE', sprite: 'e_thorn_sentinel' },
  B_BRIAR_WARDEN: { id: 'B_BRIAR_WARDEN', name: 'Briar Warden', nameTh: 'ผู้พิทักษ์พงหนาม', hp: 560, atk: 40, armor: 26, speed: 62, dex: 13, agi: 9, resist: 22,
    range: 'melee', skills: [], basic: 'BASIC_MELEE', sprite: 'b_briar_warden', boss: true,
    pattern: { skill: 'BW_BRIAR_CLEAVE', every: 3, first: 3, cycle: ['BW_BRIAR_CLEAVE', 'BW_ROOT_SNARE', 'BW_THORN_LANCE'] },
    phases: [{ at: 0.6, skill: 'BW_BRIAR_BLOOM', hasten: 0.85, name: 'พงหนามบานสะพรั่ง' }, { at: 0.3, skill: 'BW_BRIAR_BLOOM', hasten: 0.8, name: 'ป่าคลั่ง' }] },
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
  { id: 'F6_A', slots: ['E_THORN_SENTINEL', 'E_BRIAR_WOLF', 'E_SPORE_SHAMAN', null, 'E_GRAVE_ARCHER'] },
  { id: 'F6_B', slots: ['E_BRIAR_WOLF', 'E_BRIAR_WOLF', 'E_MOSS_DRUID', 'E_THORN_BEAST', null] },
  { id: 'F7_A', slots: ['E_THORN_SENTINEL', 'E_HOLLOW_SQUIRE', 'E_SPORE_SHAMAN', 'E_MOSS_DRUID', null] },
  { id: 'F7_B', slots: ['E_BRIAR_WOLF', 'E_THORN_BEAST', 'E_SPORE_SHAMAN', null, 'E_SPORE_SHAMAN'] },
  { id: 'F8_A', slots: ['E_THORN_SENTINEL', 'E_BRIAR_WOLF', 'E_MOSS_DRUID', 'E_SPORE_SHAMAN', null] },
  { id: 'F8_B', slots: ['E_THORN_SENTINEL', 'E_THORN_SENTINEL', 'E_SPORE_SHAMAN', 'E_MOSS_DRUID', null] },
  { id: 'F9_A', slots: ['E_BRIAR_WOLF', 'E_THORN_SENTINEL', 'E_SPORE_SHAMAN', 'E_MOSS_DRUID', null] },
  { id: 'F10_BOSS', slots: ['B_BRIAR_WARDEN', null, null, 'E_SPORE_SHAMAN', null] },
];
