/**
 * Prototype content (GDD appendix C, ch.13). IDs are stable; display names go through
 * locale keys later. All numbers are baseline hypotheses for playtesting.
 */
export type StatKey = 'STR' | 'VIT' | 'DEF' | 'AGI' | 'INT' | 'WIS' | 'DEX' | 'LUK';
export type Role = 'DPS' | 'Tank' | 'Support' | 'Control' | 'Summon' | 'Hybrid';
export type DamageType = 'physical' | 'magic';

export type Effect =
  | { kind: 'damage'; coef: number; type: DamageType; ignoreArmor?: number; markBonus?: number; drain?: number;
      /** extra damage per stack of this status already on the target (e.g. burn) */
      stackBonus?: { status: StatusId; per: number };
      /** ghost shot: this share of the hit slips past barriers, guard buffs and interceptors */
      ghost?: number;
      /** extra damage against undead foes (holy strikes) */
      undeadBonus?: number;
      /** finisher: up to this much extra damage as the target's HP runs out (scales with its missing HP) */
      execute?: number;
      /** blood edge: up to this much extra damage as the caster's own HP runs out */
      rage?: number;
      /** weak point: extra crit chance against a marked target */
      markCrit?: number;
      /** harvest: ultimate energy the caster gains when this blow fells its target */
      killEnergy?: number }
  /** `to`: who it lands on when the skill aims elsewhere (a strike that also patches up the team) */
  | { kind: 'heal'; coef: number; to?: TargetShape }
  /** `coef` (doom): share of the caster's ATK dealt, after armour, when the mark runs out (cleansing defuses it) */
  | { kind: 'status'; status: StatusId; turns: number; chance?: number; stacks?: number; coef?: number }
  | { kind: 'barrier'; pctMaxHp: number; ofCaster?: boolean; to?: TargetShape }
  | { kind: 'guard' }
  | { kind: 'cleanse'; count: number }
  | { kind: 'selfCost'; pctMaxHp: number }
  /** timed buff on the targets (or on `to`, e.g. a strike that also rallies the team). `family`: allies of
   *  that family get `famPct` instead of `pct` (Dragon Command) */
  | { kind: 'buff'; buff: BuffId; pct: number; turns: number; charges?: number; to?: TargetShape; family?: string; famPct?: number;
      /** broken oath: +this much per debuff the receiver carries when the buff lands */
      perDebuff?: number }
  /** interrupt: a wind-up in progress is lost and the target reels for `sec`; bosses fill a break meter by
   *  `brk` (GDD ch.12: 100 = one stagger, never stun-locked) */
  | { kind: 'stagger'; sec: number; brk: number }
  /** draw nearby melee foes onto the caster */
  | { kind: 'taunt'; radius: number }
  /** call a temporary minion (GDD: max 2 per team, no roster slot, no loot / EXP) */
  | { kind: 'summon'; minion: string; hpPct: number; atkPct: number; sec: number }
  /** hook: drag each target to stand in front of the caster (bosses do not move) */
  | { kind: 'pull' }
  /** chain swing: knock away the targets' barrier and damage-reduction buffs */
  | { kind: 'strip' }
  /** mana surge: ultimate energy (0..100) poured into the targets (never into the caster) */
  | { kind: 'energy'; amount: number; to?: TargetShape }
  /** time warp: the targets' skill cooldowns run `sec` seconds ahead */
  | { kind: 'haste'; sec: number; to?: TargetShape };

export type TargetShape =
  | 'enemy_front' | 'enemy_any_lowest' | 'enemy_line2' | 'enemy_all'
  | 'ally_lowest' | 'ally_all' | 'self' | 'enemy_back'
  /** the knights standing in the front row (slots 0-1; everyone if the front row has fallen) */
  | 'ally_front'
  /** breath: the engaged foe and the two foes standing closest to it */
  | 'enemy_cone';

export interface SkillDef {
  id: string;
  name: string;
  target: TargetShape;
  cooldown: number;
  ultimate?: boolean;
  effects: Effect[];
  /** for AI utility: only use when condition holds (no_minion: the caster has no minion out) */
  when?: 'ally_hurt' | 'always' | 'no_minion';
  /** leap onto the target wherever it stands (wyvern dive): no reach check, the caster lands beside it */
  leapTo?: boolean;
  /** presentation only: how the skill is drawn from the caster family's FX kit (scenes/FxKit.ts) */
  kit?: KitFx;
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

/**
 * Presentation only (never read by the engine): which painted kit parts a skill is built from.
 * cast = on the caster / its allies during the wind-up and release, travel = flies caster -> target,
 * hit = on each target, ult = the family's signature image enters first. `breath` holds the strike as a cone.
 */
export type KitPart = 'strike' | 'burst' | 'guard' | 'bless' | 'bind' | 'ult';
export interface KitFx {
  cast?: 'bless' | 'guard' | 'bind';
  travel?: 'strike';
  hit?: 'burst' | 'bind' | 'guard' | 'bless';
  ult?: boolean;
  breath?: boolean;
  /** summoner: a bind circle on the floor and the minion materialising in it */
  summon?: boolean;
}

export type StatusId = 'poison' | 'burn' | 'slow' | 'mark' | 'stun' | 'weaken' | 'curse' | 'stagger' | 'sunder' | 'silence' | 'doom' | 'blind';
/** timed boons (never cleansed, never shortened by tenacity): damage reduction, attack up, debuff ward */
export type BuffId = 'guard' | 'atk' | 'ward'
  /** guardian family: bounce part of each hit back (capped per hit), cut ranged damage, survive one lethal blow,
   *  strike back at foes that hit a nearby ally (vigil: pct = counter power as a share of ATK) */
  | 'reflect' | 'shelter' | 'undying' | 'vigil'
  /** holy family: heal a share of max HP each second (regen); strike back at whoever hits the holder (riposte) */
  | 'regen' | 'riposte'
  /** elemental family: a critical hit on the holder grows a barrier of pct max HP (crystal shell) */
  | 'crystal'
  /** assassin family: each charge slips one incoming blow entirely (phase dodge / mist veil) */
  | 'phase';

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
  // Martial family (GDD appendix A1, K001-K010; K003 Shield Knight plays in the guardian family)
  K002: { id: 'K002', hero: 'Brannoc', name: 'Greatsword Knight', nameTh: 'อัศวินดาบใหญ่', role: 'DPS', family: 'martial', base: B('17/13/10/9/4/6/11/8'),
    primary: ['STR', 'VIT'], secondary: ['DEX', 'DEF'], range: 'melee', skills: ['SK_GSWORD_01', 'SK_GSWORD_U'], sprite: 'knight_k002_base' },
  K005: { id: 'K005', hero: 'Rowan', name: 'Lance Knight', nameTh: 'อัศวินทวน', role: 'Support', family: 'martial', base: B('12/12/10/12/6/12/10/8'),
    primary: ['STR', 'WIS'], secondary: ['AGI', 'VIT'], range: 'melee', skills: ['SK_LANCE_01', 'SK_LANCE_U'], sprite: 'knight_k005_base' },
  K006: { id: 'K006', hero: 'Garran', name: 'Halberd Knight', nameTh: 'อัศวินง้าว', role: 'Control', family: 'martial', base: B('13/13/11/9/6/8/12/8'),
    primary: ['STR', 'DEX'], secondary: ['VIT', 'WIS'], range: 'melee', skills: ['SK_HALB_01', 'SK_HALB_U'], sprite: 'knight_k006_base' },
  K007: { id: 'K007', hero: 'Hilda', name: 'Axe Knight', nameTh: 'อัศวินขวาน', role: 'DPS', family: 'martial', base: B('16/13/10/10/5/6/12/8'),
    primary: ['STR', 'VIT'], secondary: ['DEX', 'AGI'], range: 'melee', skills: ['SK_AXE_01', 'SK_AXE_U'], sprite: 'knight_k007_base' },
  K008: { id: 'K008', hero: 'Torren', name: 'Hammer Knight', nameTh: 'อัศวินค้อน', role: 'Tank', family: 'martial', base: B('10/18/16/6/4/9/8/8'),
    primary: ['VIT', 'STR'], secondary: ['DEF', 'WIS'], range: 'melee', skills: ['SK_HAMMER_01', 'SK_HAMMER_U'], sprite: 'knight_k008_base' },
  K009: { id: 'K009', hero: 'Sable', name: 'Flail Knight', nameTh: 'อัศวินตะบองโซ่', role: 'DPS', family: 'martial', base: B('15/14/11/9/5/6/11/8'),
    primary: ['STR', 'VIT'], secondary: ['DEF', 'DEX'], range: 'melee', skills: ['SK_FLAIL_01', 'SK_FLAIL_U'], sprite: 'knight_k009_base' },
  K010: { id: 'K010', hero: 'Kael', name: 'Gauntlet Knight', nameTh: 'อัศวินหมัดเหล็ก', role: 'DPS', family: 'martial', base: B('15/12/9/14/4/6/12/8'),
    primary: ['STR', 'AGI'], secondary: ['DEX', 'VIT'], range: 'melee', skills: ['SK_FIST_01', 'SK_FIST_U'], sprite: 'knight_k010_base' },
  // Guardian family (GDD appendix A2, K011-K020; K003 Shield Knight and K019 Aegis Knight above)
  K011: { id: 'K011', hero: 'Edric', name: 'Guardian Knight', nameTh: 'อัศวินผู้พิทักษ์', role: 'Tank', family: 'guardian', base: B('10/18/16/7/4/10/8/8'),
    primary: ['VIT', 'DEF'], secondary: ['STR', 'WIS'], range: 'melee', skills: ['SK_OATH_01', 'SK_OATH_U'], sprite: 'knight_k011_base' },
  K012: { id: 'K012', hero: 'Dunhald', name: 'Fortress Knight', nameTh: 'อัศวินป้อมปราการ', role: 'Tank', family: 'guardian', base: B('9/19/19/4/4/9/7/8'),
    primary: ['DEF', 'VIT'], secondary: ['STR', 'WIS'], range: 'melee', skills: ['SK_FORT_01', 'SK_FORT_U'], sprite: 'knight_k012_base' },
  K013: { id: 'K013', hero: 'Maera', name: 'Iron Knight', nameTh: 'อัศวินเหล็กกล้า', role: 'DPS', family: 'guardian', base: B('15/14/12/10/4/6/11/8'),
    primary: ['STR', 'DEF'], secondary: ['VIT', 'DEX'], range: 'melee', skills: ['SK_IRON_01', 'SK_IRON_U'], sprite: 'knight_k013_base' },
  K014: { id: 'K014', hero: 'Corvin', name: 'Sentinel Knight', nameTh: 'อัศวินยามเฝ้า', role: 'Control', family: 'guardian', base: B('12/15/13/9/5/8/12/8'),
    primary: ['STR', 'DEX'], secondary: ['VIT', 'DEF'], range: 'melee', skills: ['SK_WATCH_01', 'SK_WATCH_U'], sprite: 'knight_k014_base' },
  K015: { id: 'K015', hero: 'Brigit', name: 'Bastion Knight', nameTh: 'อัศวินกำแพงเมือง', role: 'Support', family: 'guardian', base: B('9/15/14/7/6/13/8/8'),
    primary: ['VIT', 'WIS'], secondary: ['DEF', 'STR'], range: 'melee', skills: ['SK_WALL_01', 'SK_WALL_U'], sprite: 'knight_k015_base' },
  K016: { id: 'K016', hero: 'Isolde', name: 'Royal Guard', nameTh: 'ราชองครักษ์', role: 'Support', family: 'guardian', base: B('11/14/12/10/6/12/9/8'),
    primary: ['WIS', 'VIT'], secondary: ['STR', 'AGI'], range: 'melee', skills: ['SK_ROYAL_01', 'SK_ROYAL_U'], sprite: 'knight_k016_base' },
  K017: { id: 'K017', hero: 'Roderic', name: 'Tower Knight', nameTh: 'อัศวินหอคอย', role: 'Tank', family: 'guardian', base: B('9/17/17/6/4/10/8/8'),
    primary: ['VIT', 'DEF'], secondary: ['WIS', 'STR'], range: 'melee', skills: ['SK_TOWER_01', 'SK_TOWER_U'], sprite: 'knight_k017_base' },
  K018: { id: 'K018', hero: 'Seren', name: 'Mirror Knight', nameTh: 'อัศวินกระจก', role: 'Control', family: 'guardian', base: B('10/15/14/9/8/10/9/8'),
    primary: ['VIT', 'INT'], secondary: ['DEF', 'STR'], range: 'melee', skills: ['SK_MIRROR_01', 'SK_MIRROR_U'], sprite: 'knight_k018_base' },
  K020: { id: 'K020', hero: 'Vardek', name: 'Immortal Knight', nameTh: 'อัศวินอมตะ', role: 'Tank', family: 'guardian', base: B('12/19/14/6/4/8/8/8'),
    primary: ['VIT', 'STR'], secondary: ['DEF', 'WIS'], range: 'melee', skills: ['SK_LAST_01', 'SK_LAST_U'], sprite: 'knight_k020_base' },
  // Ranged family (GDD appendix A3, K021-K030)
  K023: { id: 'K023', hero: 'Sylva', name: 'Longbow Knight', nameTh: 'อัศวินธนูยาว', role: 'DPS', family: 'ranged', base: B('12/9/7/13/5/6/18/8'),
    primary: ['DEX', 'AGI'], secondary: ['STR', 'LUK'], range: 'ranged', skills: ['SK_LONGBOW_01', 'SK_LONGBOW_U'], sprite: 'knight_k023_base' },
  K024: { id: 'K024', hero: 'Kestrel', name: 'Javelin Knight', nameTh: 'อัศวินทวนซัด', role: 'DPS', family: 'ranged', base: B('15/11/8/13/4/6/14/8'),
    primary: ['STR', 'DEX'], secondary: ['AGI', 'VIT'], range: 'ranged', skills: ['SK_JAV_01', 'SK_JAV_U'], sprite: 'knight_k024_base' },
  K025: { id: 'K025', hero: 'Osric', name: 'Ballista Knight', nameTh: 'อัศวินหน้าไม้ยักษ์', role: 'DPS', family: 'ranged', base: B('15/12/10/6/4/6/17/8'),
    primary: ['DEX', 'STR'], secondary: ['VIT', 'DEF'], range: 'ranged', skills: ['SK_BALLISTA_01', 'SK_BALLISTA_U'], sprite: 'knight_k025_base' },
  K026: { id: 'K026', hero: 'Calder', name: 'Gun Knight', nameTh: 'อัศวินปืนรูน', role: 'DPS', family: 'ranged', base: B('13/9/7/12/7/6/18/8'),
    primary: ['DEX', 'STR'], secondary: ['INT', 'AGI'], range: 'ranged', skills: ['SK_GUN_01', 'SK_GUN_U'], sprite: 'knight_k026_base' },
  K027: { id: 'K027', hero: 'Brumhild', name: 'Cannon Knight', nameTh: 'อัศวินปืนใหญ่', role: 'Tank', family: 'ranged', base: B('12/17/15/5/4/8/11/8'),
    primary: ['VIT', 'DEX'], secondary: ['DEF', 'STR'], range: 'melee', skills: ['SK_CANNON_01', 'SK_CANNON_U'], sprite: 'knight_k027_base' },
  K028: { id: 'K028', hero: 'Lysara', name: 'Arcane Archer Knight', nameTh: 'อัศวินธนูเวท', role: 'Support', family: 'ranged', base: B('5/10/7/12/15/14/12/7'),
    primary: ['INT', 'WIS'], secondary: ['DEX', 'AGI'], range: 'ranged', skills: ['SK_SPELLARROW_01', 'SK_SPELLARROW_U'], sprite: 'knight_k028_base', basic: 'BASIC_MAGIC' },
  K029: { id: 'K029', hero: 'Valek', name: 'Chainblade Knight', nameTh: 'อัศวินเคียวโซ่', role: 'Control', family: 'ranged', base: B('13/13/11/12/5/6/12/8'),
    primary: ['DEX', 'STR'], secondary: ['AGI', 'VIT'], range: 'melee', skills: ['SK_CHAIN_01', 'SK_CHAIN_U'], sprite: 'knight_k029_base' },
  K030: { id: 'K030', hero: 'Eirwyn', name: 'Phantom Archer', nameTh: 'นักธนูวิญญาณ', role: 'DPS', family: 'ranged', base: B('11/8/6/15/8/7/17/8'),
    primary: ['DEX', 'AGI'], secondary: ['INT', 'LUK'], range: 'ranged', skills: ['SK_GHOST_01', 'SK_GHOST_U'], sprite: 'knight_k030_base' },
  // Holy family (GDD appendix A4, K031-K040)
  K032: { id: 'K032', hero: 'Hadrian', name: 'Crusader', nameTh: 'นักรบครูเสด', role: 'DPS', family: 'holy', base: B('16/13/10/9/6/7/11/8'),
    primary: ['STR', 'VIT'], secondary: ['WIS', 'DEX'], range: 'melee', skills: ['SK_CRUSADE_01', 'SK_CRUSADE_U'], sprite: 'knight_k032_base' },
  K033: { id: 'K033', hero: 'Petra', name: 'Templar', nameTh: 'เทมพลาร์', role: 'Control', family: 'holy', base: B('11/14/12/9/8/11/9/8'),
    primary: ['VIT', 'WIS'], secondary: ['STR', 'INT'], range: 'melee', skills: ['SK_SEAL_01', 'SK_SEAL_U'], sprite: 'knight_k033_base' },
  K034: { id: 'K034', hero: 'Solen', name: 'Dawn Knight', nameTh: 'อัศวินรุ่งอรุณ', role: 'Support', family: 'holy', base: B('9/14/12/8/7/15/7/8'),
    primary: ['WIS', 'VIT'], secondary: ['DEF', 'STR'], range: 'melee', skills: ['SK_DAWN_01', 'SK_DAWN_U'], sprite: 'knight_k034_base' },
  K035: { id: 'K035', hero: 'Lumira', name: 'Radiant Knight', nameTh: 'อัศวินรัศมี', role: 'DPS', family: 'holy', base: B('5/9/7/11/18/10/12/8'),
    primary: ['INT', 'DEX'], secondary: ['WIS', 'AGI'], range: 'ranged', skills: ['SK_RAY_01', 'SK_RAY_U'], sprite: 'knight_k035_base', basic: 'BASIC_HOLY' },
  K036: { id: 'K036', hero: 'Caelon', name: 'Judgment Knight', nameTh: 'อัศวินพิพากษา', role: 'DPS', family: 'holy', base: B('16/13/11/8/6/8/11/7'),
    primary: ['STR', 'VIT'], secondary: ['WIS', 'DEF'], range: 'melee', skills: ['SK_VERDICT_01', 'SK_VERDICT_U'], sprite: 'knight_k036_base' },
  K037: { id: 'K037', hero: 'Vesta', name: 'Oracle Knight', nameTh: 'อัศวินพยากรณ์', role: 'Support', family: 'holy', base: B('5/11/9/10/12/17/8/8'),
    primary: ['WIS', 'INT'], secondary: ['VIT', 'AGI'], range: 'ranged', skills: ['SK_FORESEE_01', 'SK_FORESEE_U'], sprite: 'knight_k037_base', basic: 'BASIC_HOLY' },
  K039: { id: 'K039', hero: 'Mirabel', name: 'Saint Knight', nameTh: 'อัศวินนักบุญ', role: 'Support', family: 'holy', base: B('5/11/9/9/10/18/9/9'),
    primary: ['WIS', 'INT'], secondary: ['VIT', 'LUK'], range: 'ranged', skills: ['SK_PURIFY_01', 'SK_PURIFY_U'], sprite: 'knight_k039_base', basic: 'BASIC_HOLY' },
  K040: { id: 'K040', hero: 'Justar', name: 'Divine Knight', nameTh: 'อัศวินเทพ', role: 'Hybrid', family: 'holy', base: B('13/15/13/8/6/10/9/8'),
    primary: ['VIT', 'STR'], secondary: ['WIS', 'DEF'], range: 'melee', skills: ['SK_DOATH_01', 'SK_DOATH_U'], sprite: 'knight_k040_base' },
  // Dark family (GDD appendix A5, K041-K050)
  K041: { id: 'K041', hero: 'Morcant', name: 'Black Knight', nameTh: 'อัศวินดำ', role: 'DPS', family: 'dark', base: B('16/12/10/10/6/6/12/8'),
    primary: ['STR', 'DEX'], secondary: ['VIT', 'AGI'], range: 'melee', skills: ['SK_BCLEAVE_01', 'SK_BCLEAVE_U'], sprite: 'knight_k041_base' },
  K044: { id: 'K044', hero: 'Ravena', name: 'Blood Knight', nameTh: 'อัศวินโลหิต', role: 'DPS', family: 'dark', base: B('15/13/9/14/5/5/11/8'),
    primary: ['STR', 'AGI'], secondary: ['VIT', 'DEX'], range: 'melee', skills: ['SK_BLOOD_01', 'SK_BLOOD_U'], sprite: 'knight_k044_base' },
  K045: { id: 'K045', hero: 'Omeris', name: 'Doom Knight', nameTh: 'อัศวินหายนะ', role: 'Control', family: 'dark', base: B('14/12/10/9/10/8/10/7'),
    primary: ['STR', 'INT'], secondary: ['VIT', 'DEX'], range: 'melee', skills: ['SK_DOOM_01', 'SK_DOOM_U'], sprite: 'knight_k045_base' },
  K046: { id: 'K046', hero: 'Nyxara', name: 'Abyss Knight', nameTh: 'อัศวินห้วงลึก', role: 'DPS', family: 'dark', base: B('5/9/7/11/19/10/11/8'),
    primary: ['INT', 'DEX'], secondary: ['WIS', 'AGI'], range: 'ranged', skills: ['SK_VOID_01', 'SK_VOID_U'], sprite: 'knight_k046_base', basic: 'BASIC_VOID' },
  K047: { id: 'K047', hero: 'Malrec', name: 'Dread Knight', nameTh: 'อัศวินสยอง', role: 'Tank', family: 'dark', base: B('10/17/15/7/5/9/9/8'),
    primary: ['VIT', 'DEF'], secondary: ['STR', 'WIS'], range: 'melee', skills: ['SK_DREAD_01', 'SK_DREAD_U'], sprite: 'knight_k047_base' },
  K048: { id: 'K048', hero: 'Tavrin', name: 'Fallen Knight', nameTh: 'อัศวินผู้ร่วงหล่น', role: 'Support', family: 'dark', base: B('12/14/12/9/6/12/8/7'),
    primary: ['VIT', 'WIS'], secondary: ['STR', 'DEF'], range: 'melee', skills: ['SK_BROKEN_01', 'SK_BROKEN_U'], sprite: 'knight_k048_base' },
  K049: { id: 'K049', hero: 'Vesna', name: 'Cursed Knight', nameTh: 'อัศวินต้องสาป', role: 'DPS', family: 'dark', base: B('15/11/9/13/7/5/12/8'),
    primary: ['STR', 'AGI'], secondary: ['DEX', 'INT'], range: 'melee', skills: ['SK_HEX_01', 'SK_HEX_U'], sprite: 'knight_k049_base' },
  K050: { id: 'K050', hero: 'Garmund', name: 'Executioner Knight', nameTh: 'อัศวินเพชฌฆาต', role: 'DPS', family: 'dark', base: B('17/13/10/8/5/6/12/9'),
    primary: ['STR', 'DEX'], secondary: ['VIT', 'LUK'], range: 'melee', skills: ['SK_EXEC_01', 'SK_EXEC_U'], sprite: 'knight_k050_base' },
  // Arcane family (GDD appendix A7, K061-K070)
  K061: { id: 'K061', hero: 'Sorel', name: 'Spell Knight', nameTh: 'อัศวินเวทมนตร์', role: 'DPS', family: 'arcane', base: B('10/11/9/12/15/8/10/7'),
    primary: ['INT', 'AGI'], secondary: ['STR', 'DEX'], range: 'melee', skills: ['SK_SPELLBLADE_01', 'SK_SPELLBLADE_U'], sprite: 'knight_k061_base' },
  K063: { id: 'K063', hero: 'Ialon', name: 'Mana Knight', nameTh: 'อัศวินมานา', role: 'Support', family: 'arcane', base: B('5/11/9/10/13/16/9/8'),
    primary: ['WIS', 'INT'], secondary: ['VIT', 'AGI'], range: 'ranged', skills: ['SK_MANA_01', 'SK_MANA_U'], sprite: 'knight_k063_base', basic: 'BASIC_MAGIC' },
  K065: { id: 'K065', hero: 'Ulthar', name: 'Eldritch Knight', nameTh: 'อัศวินพิสดาร', role: 'Control', family: 'arcane', base: B('12/13/11/8/13/9/8/6'),
    primary: ['INT', 'VIT'], secondary: ['STR', 'WIS'], range: 'melee', skills: ['SK_ELDRITCH_01', 'SK_ELDRITCH_U'], sprite: 'knight_k065_base' },
  K066: { id: 'K066', hero: 'Temrin', name: 'Chrono Knight', nameTh: 'อัศวินกาลเวลา', role: 'Support', family: 'arcane', base: B('10/13/11/9/10/14/8/7'),
    primary: ['WIS', 'VIT'], secondary: ['INT', 'DEF'], range: 'melee', skills: ['SK_CHRONO_01', 'SK_CHRONO_U'], sprite: 'knight_k066_base' },
  K067: { id: 'K067', hero: 'Vesrin', name: 'Gravity Knight', nameTh: 'อัศวินแรงโน้มถ่วง', role: 'Tank', family: 'arcane', base: B('11/17/15/6/7/9/9/7'),
    primary: ['VIT', 'DEF'], secondary: ['STR', 'INT'], range: 'melee', skills: ['SK_GRAV_01', 'SK_GRAV_U'], sprite: 'knight_k067_base' },
  K068: { id: 'K068', hero: 'Nohema', name: 'Void Knight', nameTh: 'อัศวินความว่างเปล่า', role: 'DPS', family: 'arcane', base: B('16/11/9/13/7/5/12/7'),
    primary: ['STR', 'AGI'], secondary: ['DEX', 'INT'], range: 'melee', skills: ['SK_NULL_01', 'SK_NULL_U'], sprite: 'knight_k068_base' },
  K069: { id: 'K069', hero: 'Rifel', name: 'Dimension Knight', nameTh: 'อัศวินมิติ', role: 'Control', family: 'arcane', base: B('11/12/10/12/12/9/9/7'),
    primary: ['INT', 'AGI'], secondary: ['STR', 'VIT'], range: 'melee', skills: ['SK_RIFT_01', 'SK_RIFT_U'], sprite: 'knight_k069_base' },
  K070: { id: 'K070', hero: 'Elyth', name: 'Fate Knight', nameTh: 'อัศวินโชคชะตา', role: 'Support', family: 'arcane', base: B('5/11/9/11/12/17/9/8'),
    primary: ['WIS', 'INT'], secondary: ['LUK', 'VIT'], range: 'ranged', skills: ['SK_FATE_01', 'SK_FATE_U'], sprite: 'knight_k070_base', basic: 'BASIC_MAGIC' },
  // Elemental family (GDD appendix A3 06, K051-K060)
  K051: { id: 'K051', hero: 'Ignara', name: 'Flame Knight', nameTh: 'อัศวินเพลิง', role: 'DPS', family: 'elemental', base: B('16/12/9/12/7/5/12/7'),
    primary: ['STR', 'AGI'], secondary: ['DEX', 'VIT'], range: 'melee', skills: ['SK_EMBER_01', 'SK_EMBER_U'], sprite: 'knight_k051_base' },
  K052: { id: 'K052', hero: 'Isen', name: 'Frost Knight', nameTh: 'อัศวินน้ำแข็ง', role: 'Control', family: 'elemental', base: B('11/13/11/9/13/9/9/6'),
    primary: ['INT', 'VIT'], secondary: ['STR', 'DEF'], range: 'melee', skills: ['SK_ICEBIND_01', 'SK_ICEBIND_U'], sprite: 'knight_k052_base' },
  K053: { id: 'K053', hero: 'Neris', name: 'Tide Knight', nameTh: 'อัศวินกระแสน้ำ', role: 'Support', family: 'elemental', base: B('9/14/12/8/9/15/7/7'),
    primary: ['WIS', 'VIT'], secondary: ['DEF', 'INT'], range: 'melee', skills: ['SK_TIDE_01', 'SK_TIDE_U'], sprite: 'knight_k053_base' },
  K054: { id: 'K054', hero: 'Aerik', name: 'Storm Knight', nameTh: 'อัศวินพายุ', role: 'DPS', family: 'elemental', base: B('15/11/9/15/6/5/12/8'),
    primary: ['AGI', 'STR'], secondary: ['DEX', 'LUK'], range: 'melee', skills: ['SK_GALE_01', 'SK_GALE_U'], sprite: 'knight_k054_base' },
  K055: { id: 'K055', hero: 'Voltrin', name: 'Thunder Knight', nameTh: 'อัศวินอัสนี', role: 'DPS', family: 'elemental', base: B('15/13/11/8/11/5/10/7'),
    primary: ['STR', 'INT'], secondary: ['VIT', 'DEX'], range: 'melee', skills: ['SK_VOLT_01', 'SK_VOLT_U'], sprite: 'knight_k055_base' },
  K056: { id: 'K056', hero: 'Dalmar', name: 'Earth Knight', nameTh: 'อัศวินปฐพี', role: 'Tank', family: 'elemental', base: B('11/17/17/5/5/9/9/7'),
    primary: ['VIT', 'DEF'], secondary: ['STR', 'WIS'], range: 'melee', skills: ['SK_STONE_01', 'SK_STONE_U'], sprite: 'knight_k056_base' },
  K057: { id: 'K057', hero: 'Thalia', name: 'Nature Knight', nameTh: 'อัศวินพฤกษา', role: 'Support', family: 'elemental', base: B('5/11/9/11/12/17/9/8'),
    primary: ['WIS', 'INT'], secondary: ['AGI', 'VIT'], range: 'ranged', skills: ['SK_ROOT_01', 'SK_ROOT_U'], sprite: 'knight_k057_base', basic: 'BASIC_MAGIC' },
  K058: { id: 'K058', hero: 'Cindros', name: 'Magma Knight', nameTh: 'อัศวินลาวา', role: 'DPS', family: 'elemental', base: B('17/14/11/6/8/5/11/7'),
    primary: ['STR', 'VIT'], secondary: ['INT', 'DEX'], range: 'melee', skills: ['SK_MAGMA_01', 'SK_MAGMA_U'], sprite: 'knight_k058_base' },
  K059: { id: 'K059', hero: 'Prissa', name: 'Crystal Knight', nameTh: 'อัศวินผลึก', role: 'Tank', family: 'elemental', base: B('10/16/15/8/7/10/8/7'),
    primary: ['VIT', 'DEF'], secondary: ['WIS', 'STR'], range: 'melee', skills: ['SK_PRISM_01', 'SK_PRISM_U'], sprite: 'knight_k059_base' },
  K060: { id: 'K060', hero: 'Sahrel', name: 'Sand Knight', nameTh: 'อัศวินทราย', role: 'Control', family: 'elemental', base: B('13/12/10/13/8/7/11/7'),
    primary: ['AGI', 'STR'], secondary: ['DEX', 'INT'], range: 'melee', skills: ['SK_SAND_01', 'SK_SAND_U'], sprite: 'knight_k060_base' },
  // Assassin family (GDD appendix A4 08, K071-K080)
  K071: { id: 'K071', hero: 'Darion', name: 'Shadow Knight', nameTh: 'อัศวินเงา', role: 'DPS', family: 'assassin', base: B('15/10/8/16/5/5/13/8'),
    primary: ['AGI', 'STR'], secondary: ['DEX', 'LUK'], range: 'melee', skills: ['SK_SHADOWSTEP_01', 'SK_SHADOWSTEP_U'], sprite: 'knight_k071_base' },
  K072: { id: 'K072', hero: 'Lyra', name: 'Assassin Knight', nameTh: 'อัศวินนักฆ่า', role: 'DPS', family: 'assassin', base: B('14/10/8/15/5/5/15/8'),
    primary: ['DEX', 'AGI'], secondary: ['STR', 'LUK'], range: 'melee', skills: ['SK_WEAKPT_01', 'SK_WEAKPT_U'], sprite: 'knight_k072_base' },
  K073: { id: 'K073', hero: 'Reven', name: 'Phantom Knight', nameTh: 'อัศวินภูตพราย', role: 'Tank', family: 'assassin', base: B('12/14/11/15/6/6/10/7'),
    primary: ['AGI', 'VIT'], secondary: ['DEF', 'STR'], range: 'melee', skills: ['SK_PHASE_01', 'SK_PHASE_U'], sprite: 'knight_k073_base' },
  K074: { id: 'K074', hero: 'Tazin', name: 'Silent Knight', nameTh: 'อัศวินเงียบงัน', role: 'Control', family: 'assassin', base: B('13/12/10/13/7/7/11/7'),
    primary: ['AGI', 'STR'], secondary: ['DEX', 'WIS'], range: 'melee', skills: ['SK_HUSH_01', 'SK_HUSH_U'], sprite: 'knight_k074_base' },
  K075: { id: 'K075', hero: 'Noctel', name: 'Night Knight', nameTh: 'อัศวินรัตติกาล', role: 'DPS', family: 'assassin', base: B('15/10/8/14/7/5/13/8'),
    primary: ['STR', 'AGI'], secondary: ['DEX', 'INT'], range: 'melee', skills: ['SK_NIGHT_01', 'SK_NIGHT_U'], sprite: 'knight_k075_base' },
  K076: { id: 'K076', hero: 'Syra', name: 'Venom Knight', nameTh: 'อัศวินพิษ', role: 'DPS', family: 'assassin', base: B('13/10/8/15/6/5/15/8'),
    primary: ['DEX', 'AGI'], secondary: ['STR', 'LUK'], range: 'melee', skills: ['SK_VENOM_01', 'SK_VENOM_U'], sprite: 'knight_k076_base' },
  K077: { id: 'K077', hero: 'Corra', name: 'Raven Knight', nameTh: 'อัศวินอีกา', role: 'Support', family: 'assassin', base: B('6/10/8/13/10/15/12/7'),
    primary: ['WIS', 'DEX'], secondary: ['AGI', 'INT'], range: 'ranged', skills: ['SK_SCOUT_01', 'SK_SCOUT_U'], sprite: 'knight_k077_base', basic: 'BASIC_RAVEN' },
  K078: { id: 'K078', hero: 'Malwyn', name: 'Reaper Knight', nameTh: 'อัศวินยมทูต', role: 'DPS', family: 'assassin', base: B('16/11/9/12/6/5/13/8'),
    primary: ['STR', 'DEX'], secondary: ['AGI', 'VIT'], range: 'melee', skills: ['SK_HARVEST_01', 'SK_HARVEST_U'], sprite: 'knight_k078_base' },
  K079: { id: 'K079', hero: 'Nemor', name: 'Blink Knight', nameTh: 'อัศวินพริบตา', role: 'DPS', family: 'assassin', base: B('14/10/8/17/5/5/13/8'),
    primary: ['AGI', 'DEX'], secondary: ['STR', 'LUK'], range: 'melee', skills: ['SK_BLINK_01', 'SK_BLINK_U'], sprite: 'knight_k079_base' },
  K080: { id: 'K080', hero: 'Avriel', name: 'Mist Knight', nameTh: 'อัศวินหมอก', role: 'Control', family: 'assassin', base: B('9/11/9/14/10/11/10/7'),
    primary: ['AGI', 'WIS'], secondary: ['INT', 'DEX'], range: 'melee', skills: ['SK_MIST_01', 'SK_MIST_U'], sprite: 'knight_k080_base' },
  // Dragon family (GDD appendix A5, K081-K090)
  K081: { id: 'K081', hero: 'Draevor', name: 'Dragon Knight', nameTh: 'อัศวินมังกร', role: 'DPS', family: 'dragon', base: B('15/13/10/10/6/6/11/8'),
    primary: ['STR', 'VIT'], secondary: ['DEX', 'AGI'], range: 'melee', skills: ['SK_DRAKE_01', 'SK_DRAKE_U'], sprite: 'knight_k081_base' },
  K082: { id: 'K082', hero: 'Vyra', name: 'Wyvern Knight', nameTh: 'อัศวินไวเวิร์น', role: 'DPS', family: 'dragon', base: B('14/10/8/16/5/6/13/8'),
    primary: ['AGI', 'STR'], secondary: ['DEX', 'VIT'], range: 'melee', skills: ['SK_WYVERN_01', 'SK_WYVERN_U'], sprite: 'knight_k082_base' },
  K083: { id: 'K083', hero: 'Ostrax', name: 'Dracolich Knight', nameTh: 'อัศวินมังกรศพ', role: 'Summon', family: 'dragon', base: B('6/13/9/8/17/11/9/7'),
    primary: ['INT', 'VIT'], secondary: ['WIS', 'DEF'], range: 'ranged', skills: ['SK_LICH_01', 'SK_LICH_U'], sprite: 'knight_k083_base', basic: 'BASIC_BONE' },
  K084: { id: 'K084', hero: 'Ignavar', name: 'Inferno Dragon Knight', nameTh: 'อัศวินมังกรนรกเพลิง', role: 'DPS', family: 'dragon', base: B('17/12/9/10/7/5/12/8'),
    primary: ['STR', 'DEX'], secondary: ['VIT', 'AGI'], range: 'melee', skills: ['SK_INFERNO_01', 'SK_INFERNO_U'], sprite: 'knight_k084_base' },
  K085: { id: 'K085', hero: 'Kryssia', name: 'Frost Dragon Knight', nameTh: 'อัศวินมังกรน้ำแข็ง', role: 'Control', family: 'dragon', base: B('8/14/12/7/15/10/7/7'),
    primary: ['INT', 'VIT'], secondary: ['WIS', 'DEF'], range: 'melee', skills: ['SK_FROST_01', 'SK_FROST_U'], sprite: 'knight_k085_base' },
  K086: { id: 'K086', hero: 'Volkar', name: 'Thunder Dragon Knight', nameTh: 'อัศวินมังกรอัสนี', role: 'DPS', family: 'dragon', base: B('15/10/8/15/6/5/13/8'),
    primary: ['STR', 'AGI'], secondary: ['DEX', 'VIT'], range: 'melee', skills: ['SK_THUNDER_01', 'SK_THUNDER_U'], sprite: 'knight_k086_base' },
  K087: { id: 'K087', hero: 'Abraxen', name: 'Abyss Dragon Knight', nameTh: 'อัศวินมังกรห้วงลึก', role: 'DPS', family: 'dragon', base: B('12/11/8/11/15/6/10/7'),
    primary: ['INT', 'STR'], secondary: ['DEX', 'VIT'], range: 'melee', skills: ['SK_ABYSS_01', 'SK_ABYSS_U'], sprite: 'knight_k087_base' },
  K088: { id: 'K088', hero: 'Orund', name: 'Ancient Dragon Knight', nameTh: 'อัศวินมังกรโบราณ', role: 'Tank', family: 'dragon', base: B('10/19/18/6/4/9/7/8'),
    primary: ['VIT', 'DEF'], secondary: ['STR', 'WIS'], range: 'melee', skills: ['SK_ANCIENT_01', 'SK_ANCIENT_U'], sprite: 'knight_k088_base' },
  K089: { id: 'K089', hero: 'Aurelys', name: 'Celestial Dragon Knight', nameTh: 'อัศวินมังกรสวรรค์', role: 'Support', family: 'dragon', base: B('5/11/9/10/11/18/8/9'),
    primary: ['WIS', 'INT'], secondary: ['VIT', 'AGI'], range: 'ranged', skills: ['SK_CELEST_01', 'SK_CELEST_U'], sprite: 'knight_k089_base', basic: 'BASIC_HOLY' },
  K090: { id: 'K090', hero: 'Kaidrax', name: 'Dragon Emperor', nameTh: 'จักรพรรดิมังกร', role: 'Hybrid', family: 'dragon', base: B('14/12/10/9/7/13/9/7'),
    primary: ['STR', 'WIS'], secondary: ['VIT', 'DEX'], range: 'melee', skills: ['SK_EMPEROR_01', 'SK_EMPEROR_U'], sprite: 'knight_k090_base' },
};

export const SKILLS: Record<string, SkillDef> = {
  BASIC_MELEE: { id: 'BASIC_MELEE', name: 'Attack', target: 'enemy_front', cooldown: 0, anim: 'attack', fx: 'slash',
    effects: [{ kind: 'damage', coef: 1.0, type: 'physical' }] },
  BASIC_RANGED: { id: 'BASIC_RANGED', name: 'Shot', target: 'enemy_any_lowest', cooldown: 0, anim: 'attack', fx: 'arrow',
    effects: [{ kind: 'damage', coef: 0.9, type: 'physical' }] },
  BASIC_MAGIC: { id: 'BASIC_MAGIC', name: 'Rune Bolt', target: 'enemy_any_lowest', cooldown: 0, anim: 'attack', fx: 'rune',
    effects: [{ kind: 'damage', coef: 0.9, type: 'magic' }] },

  SK_SWORD_01: { id: 'SK_SWORD_01', name: 'Cleave', target: 'enemy_front', cooldown: 2, windup: 0.5, anim: 'leap', fx: 'heavy',
    kit: { travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'damage', coef: 1.35, type: 'physical', markBonus: 0.15 }] },
  SK_SWORD_U: { id: 'SK_SWORD_U', name: 'Oath Blade', target: 'enemy_front', cooldown: 0, ultimate: true, anim: 'leap', fx: 'heavy',
    kit: { ult: true, travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'damage', coef: 2.4, type: 'physical', markBonus: 0.15 }, { kind: 'status', status: 'mark', turns: 2 }] },
  SK_SHIELD_01: { id: 'SK_SHIELD_01', name: 'Intercept', target: 'ally_lowest', cooldown: 3, anim: 'guard', fx: 'shield', when: 'ally_hurt',
    kit: { cast: 'guard', hit: 'guard' },
    effects: [{ kind: 'guard' }, { kind: 'barrier', pctMaxHp: 0.1, ofCaster: true }] },
  SK_SHIELD_U: { id: 'SK_SHIELD_U', name: 'Bulwark', target: 'ally_all', cooldown: 0, ultimate: true, anim: 'guard', fx: 'shield',
    kit: { ult: true, hit: 'guard' },
    effects: [{ kind: 'barrier', pctMaxHp: 0.12, ofCaster: true }] },
  SK_BOW_01: { id: 'SK_BOW_01', name: 'Piercing Bolt', target: 'enemy_line2', cooldown: 2, windup: 0.45, anim: 'power', fx: 'arrow',
    kit: { travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'damage', coef: 1.1, type: 'physical', ignoreArmor: 0.15 }] },
  SK_BOW_U: { id: 'SK_BOW_U', name: 'Volley', target: 'enemy_all', cooldown: 0, ultimate: true, anim: 'power', fx: 'arrow',
    kit: { ult: true, travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'damage', coef: 0.9, type: 'physical' }] },
  SK_HOLY_01: { id: 'SK_HOLY_01', name: 'Sacred Mend', target: 'ally_lowest', cooldown: 3, windup: 0.45, anim: 'cast', fx: 'holy', when: 'ally_hurt',
    kit: { cast: 'bless', hit: 'bless' },
    effects: [{ kind: 'heal', coef: 1.2 }, { kind: 'cleanse', count: 1 }] },
  SK_HOLY_U: { id: 'SK_HOLY_U', name: 'Sanctuary', target: 'ally_all', cooldown: 0, ultimate: true, anim: 'cast', fx: 'holy',
    kit: { ult: true, hit: 'bless' },
    effects: [{ kind: 'heal', coef: 0.8 }, { kind: 'cleanse', count: 1 }] },
  SK_RUNE_01: { id: 'SK_RUNE_01', name: 'Sigil Bind', target: 'enemy_any_lowest', cooldown: 2, windup: 0.45, anim: 'cast', fx: 'rune',
    kit: { travel: 'strike', hit: 'bind' },
    effects: [{ kind: 'damage', coef: 0.9, type: 'magic' }, { kind: 'status', status: 'slow', turns: 2 }] },
  SK_RUNE_U: { id: 'SK_RUNE_U', name: 'Rune Cascade', target: 'enemy_all', cooldown: 0, ultimate: true, anim: 'cast', fx: 'rune',
    kit: { ult: true, hit: 'bind' },
    effects: [{ kind: 'damage', coef: 1.1, type: 'magic' }, { kind: 'status', status: 'slow', turns: 1 }] },
  SK_DARK_01: { id: 'SK_DARK_01', name: 'Blood Bargain', target: 'enemy_front', cooldown: 3, windup: 0.5, anim: 'leap', fx: 'dark',
    kit: { travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'selfCost', pctMaxHp: 0.05 }, { kind: 'damage', coef: 1.7, type: 'physical' }] },
  SK_DARK_U: { id: 'SK_DARK_U', name: 'Doomfall', target: 'enemy_front', cooldown: 0, ultimate: true, anim: 'leap', fx: 'dark',
    kit: { ult: true, travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'selfCost', pctMaxHp: 0.08 }, { kind: 'damage', coef: 2.6, type: 'physical' }, { kind: 'status', status: 'weaken', turns: 2 }] },

  BASIC_HOLY: { id: 'BASIC_HOLY', name: 'Halo Bolt', target: 'enemy_any_lowest', cooldown: 0, anim: 'attack', fx: 'holy',
    effects: [{ kind: 'damage', coef: 0.8, type: 'magic' }] },
  SK_DUAL_01: { id: 'SK_DUAL_01', name: 'Twin Cut', target: 'enemy_front', cooldown: 2, anim: 'combo', fx: 'slash',
    kit: { travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'damage', coef: 0.95, type: 'physical' }, { kind: 'damage', coef: 0.95, type: 'physical' }] },
  SK_DUAL_U: { id: 'SK_DUAL_U', name: 'Blade Tempest', target: 'enemy_all', cooldown: 0, ultimate: true, anim: 'leap', fx: 'heavy',
    kit: { ult: true, travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'damage', coef: 0.75, type: 'physical' }, { kind: 'damage', coef: 0.5, type: 'physical' }, { kind: 'status', status: 'mark', turns: 2 }] },
  SK_AEGIS_01: { id: 'SK_AEGIS_01', name: 'Aegis Dome', target: 'ally_all', cooldown: 4, anim: 'guard', fx: 'shield', when: 'ally_hurt',
    kit: { cast: 'guard', hit: 'guard' },
    effects: [{ kind: 'barrier', pctMaxHp: 0.06, ofCaster: true }] },
  SK_AEGIS_U: { id: 'SK_AEGIS_U', name: 'Aegis Sanctum', target: 'ally_all', cooldown: 0, ultimate: true, anim: 'guard', fx: 'shield',
    kit: { ult: true, hit: 'guard' },
    effects: [{ kind: 'barrier', pctMaxHp: 0.14, ofCaster: true }, { kind: 'cleanse', count: 1 }] },
  SK_XBOW_01: { id: 'SK_XBOW_01', name: 'Heavy Bolt', target: 'enemy_front', cooldown: 3, windup: 0.5, anim: 'power', fx: 'arrow',
    kit: { travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'damage', coef: 1.5, type: 'physical', ignoreArmor: 0.4 }] },
  SK_XBOW_U: { id: 'SK_XBOW_U', name: 'Siege Barrage', target: 'enemy_all', cooldown: 0, ultimate: true, anim: 'power', fx: 'arrow',
    kit: { ult: true, travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'damage', coef: 1.0, type: 'physical', ignoreArmor: 0.3 }] },
  SK_SERAPH_01: { id: 'SK_SERAPH_01', name: 'Seraph Wings', target: 'ally_all', cooldown: 4, windup: 0.45, anim: 'cast', fx: 'holy', when: 'ally_hurt',
    kit: { cast: 'bless', hit: 'bless' },
    effects: [{ kind: 'heal', coef: 0.55 }] },
  SK_SERAPH_U: { id: 'SK_SERAPH_U', name: 'Choir of Wings', target: 'ally_all', cooldown: 0, ultimate: true, anim: 'cast', fx: 'holy',
    kit: { ult: true, hit: 'bless' },
    effects: [{ kind: 'heal', coef: 0.9 }, { kind: 'barrier', pctMaxHp: 0.06 }] },
  SK_ARC_01: { id: 'SK_ARC_01', name: 'Arcane Burst', target: 'enemy_all', cooldown: 3, windup: 0.5, anim: 'cast', fx: 'rune',
    kit: { travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'damage', coef: 0.55, type: 'magic' }] },
  SK_ARC_U: { id: 'SK_ARC_U', name: 'Starfall', target: 'enemy_all', cooldown: 0, ultimate: true, anim: 'cast', fx: 'rune',
    kit: { ult: true, hit: 'burst' },
    effects: [{ kind: 'damage', coef: 1.3, type: 'magic' }, { kind: 'status', status: 'burn', turns: 2 }] },
  SK_DEATH_01: { id: 'SK_DEATH_01', name: 'Soul Drain', target: 'enemy_front', cooldown: 3, windup: 0.45, anim: 'cast', fx: 'dark',
    kit: { travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'damage', coef: 1.2, type: 'physical', drain: 0.5 }] },
  SK_DEATH_U: { id: 'SK_DEATH_U', name: 'Requiem', target: 'enemy_front', cooldown: 0, ultimate: true, anim: 'leap', fx: 'dark',
    kit: { ult: true, travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'damage', coef: 2.2, type: 'physical', drain: 0.6 }, { kind: 'status', status: 'weaken', turns: 2 }] },

  // ---- Martial family (K002, K005-K010)
  SK_GSWORD_01: { id: 'SK_GSWORD_01', name: 'Heavy Sweep', target: 'enemy_cone', cooldown: 3, windup: 0.6, anim: 'leap', fx: 'heavy',
    kit: { travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'damage', coef: 0.85, type: 'physical' }, { kind: 'stagger', sec: 0.5, brk: 25 }] },
  SK_GSWORD_U: { id: 'SK_GSWORD_U', name: 'Titan Cleave', target: 'enemy_all', cooldown: 0, ultimate: true, anim: 'leap', fx: 'heavy',
    kit: { ult: true, travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'damage', coef: 1.15, type: 'physical' }, { kind: 'stagger', sec: 0.8, brk: 40 }] },
  SK_LANCE_01: { id: 'SK_LANCE_01', name: 'Rallying Pierce', target: 'enemy_line2', cooldown: 3, windup: 0.45, anim: 'attack', fx: 'heavy',
    kit: { cast: 'bless', travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'damage', coef: 0.85, type: 'physical', ignoreArmor: 0.3 }, { kind: 'buff', buff: 'atk', pct: 0.06, turns: 2, to: 'ally_all' },
      { kind: 'barrier', pctMaxHp: 0.06, ofCaster: true, to: 'ally_all' }] },
  SK_LANCE_U: { id: 'SK_LANCE_U', name: 'Banner of Valor', target: 'ally_all', cooldown: 0, ultimate: true, anim: 'cast', fx: 'holy',
    kit: { ult: true, hit: 'bless' },
    effects: [{ kind: 'heal', coef: 0.7 }, { kind: 'cleanse', count: 1 }, { kind: 'buff', buff: 'atk', pct: 0.15, turns: 3 }, { kind: 'barrier', pctMaxHp: 0.08, ofCaster: true }] },
  SK_HALB_01: { id: 'SK_HALB_01', name: 'Hook', target: 'enemy_back', cooldown: 3, windup: 0.5, anim: 'attack', fx: 'heavy', anyRange: true,
    kit: { travel: 'strike', hit: 'bind' },
    effects: [{ kind: 'damage', coef: 0.8, type: 'physical' }, { kind: 'pull' }, { kind: 'status', status: 'slow', turns: 2 }] },
  SK_HALB_U: { id: 'SK_HALB_U', name: 'Reaping Arc', target: 'enemy_cone', cooldown: 0, ultimate: true, anim: 'leap', fx: 'heavy',
    kit: { ult: true, travel: 'strike', hit: 'bind' },
    effects: [{ kind: 'damage', coef: 1.3, type: 'physical' }, { kind: 'stagger', sec: 1.0, brk: 50 }, { kind: 'status', status: 'slow', turns: 2 }] },
  SK_AXE_01: { id: 'SK_AXE_01', name: 'Sunder', target: 'enemy_front', cooldown: 3, windup: 0.5, anim: 'leap', fx: 'heavy',
    kit: { travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'damage', coef: 1.2, type: 'physical' }, { kind: 'status', status: 'sunder', turns: 3 }] },
  SK_AXE_U: { id: 'SK_AXE_U', name: 'Stormbreaker', target: 'enemy_front', cooldown: 0, ultimate: true, anim: 'leap', fx: 'heavy',
    kit: { ult: true, travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'status', status: 'sunder', turns: 3 }, { kind: 'damage', coef: 2.2, type: 'physical' }, { kind: 'stagger', sec: 0.6, brk: 30 }] },
  SK_HAMMER_01: { id: 'SK_HAMMER_01', name: 'Crush', target: 'enemy_front', cooldown: 3, windup: 0.55, anim: 'leap', fx: 'heavy',
    kit: { travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'damage', coef: 0.8, type: 'physical' }, { kind: 'stagger', sec: 1.0, brk: 50 }, { kind: 'buff', buff: 'guard', pct: 0.3, turns: 2, to: 'self' }] },
  SK_HAMMER_U: { id: 'SK_HAMMER_U', name: 'Earthshaker', target: 'ally_all', cooldown: 0, ultimate: true, anim: 'guard', fx: 'shield',
    kit: { ult: true, hit: 'guard' },
    effects: [{ kind: 'buff', buff: 'guard', pct: 0.2, turns: 3 }, { kind: 'barrier', pctMaxHp: 0.08, ofCaster: true }, { kind: 'taunt', radius: 120 }] },
  SK_FLAIL_01: { id: 'SK_FLAIL_01', name: 'Chain Swing', target: 'enemy_cone', cooldown: 3, windup: 0.5, anim: 'attack', fx: 'heavy',
    kit: { travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'strip' }, { kind: 'damage', coef: 0.8, type: 'physical' }] },
  SK_FLAIL_U: { id: 'SK_FLAIL_U', name: 'Meteor Flail', target: 'enemy_front', cooldown: 0, ultimate: true, anim: 'leap', fx: 'heavy',
    kit: { ult: true, travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'strip' }, { kind: 'damage', coef: 2.2, type: 'physical' }, { kind: 'status', status: 'stun', turns: 0.4, chance: 0.6 }] },
  SK_FIST_01: { id: 'SK_FIST_01', name: 'Combo Fist', target: 'enemy_front', cooldown: 2, anim: 'combo', fx: 'slash',
    kit: { travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'damage', coef: 0.5, type: 'physical' }, { kind: 'damage', coef: 0.5, type: 'physical' }, { kind: 'damage', coef: 0.5, type: 'physical' },
      { kind: 'buff', buff: 'atk', pct: 0.08, turns: 2, to: 'self' }] },
  SK_FIST_U: { id: 'SK_FIST_U', name: 'Thousand Fists', target: 'enemy_front', cooldown: 0, ultimate: true, anim: 'combo', fx: 'heavy',
    kit: { ult: true, travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'damage', coef: 0.5, type: 'physical' }, { kind: 'damage', coef: 0.5, type: 'physical' }, { kind: 'damage', coef: 0.5, type: 'physical' },
      { kind: 'damage', coef: 0.5, type: 'physical' }, { kind: 'damage', coef: 0.5, type: 'physical' }, { kind: 'stagger', sec: 0.6, brk: 30 }] },
  // ---- Guardian family (K011-K018, K020)
  SK_OATH_01: { id: 'SK_OATH_01', name: 'Guardian Oath', target: 'ally_lowest', cooldown: 3, anim: 'guard', fx: 'shield', when: 'ally_hurt',
    kit: { cast: 'guard', hit: 'guard' },
    effects: [{ kind: 'guard' }, { kind: 'buff', buff: 'guard', pct: 0.3, turns: 2, to: 'self' }] },
  SK_OATH_U: { id: 'SK_OATH_U', name: 'Sworn Bulwark', target: 'ally_all', cooldown: 0, ultimate: true, anim: 'guard', fx: 'shield',
    kit: { ult: true, hit: 'guard' },
    effects: [{ kind: 'barrier', pctMaxHp: 0.1, ofCaster: true }, { kind: 'buff', buff: 'guard', pct: 0.5, turns: 3, to: 'self' }, { kind: 'taunt', radius: 140 }] },
  SK_FORT_01: { id: 'SK_FORT_01', name: 'Fortify', target: 'self', cooldown: 4, anim: 'guard', fx: 'shield',
    kit: { cast: 'guard', hit: 'guard' },
    effects: [{ kind: 'buff', buff: 'guard', pct: 0.45, turns: 3 }, { kind: 'taunt', radius: 120 }] },
  SK_FORT_U: { id: 'SK_FORT_U', name: 'Citadel', target: 'ally_front', cooldown: 0, ultimate: true, anim: 'guard', fx: 'shield',
    kit: { ult: true, hit: 'guard' },
    effects: [{ kind: 'buff', buff: 'guard', pct: 0.3, turns: 3 }, { kind: 'barrier', pctMaxHp: 0.1, ofCaster: true }, { kind: 'taunt', radius: 160 }] },
  SK_IRON_01: { id: 'SK_IRON_01', name: 'Iron Cleave', target: 'enemy_front', cooldown: 3, windup: 0.5, anim: 'leap', fx: 'heavy',
    kit: { travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'damage', coef: 1.3, type: 'physical' }, { kind: 'buff', buff: 'guard', pct: 0.35, turns: 3, to: 'self' }] },
  SK_IRON_U: { id: 'SK_IRON_U', name: 'Iron Tempest', target: 'enemy_cone', cooldown: 0, ultimate: true, anim: 'leap', fx: 'heavy',
    kit: { ult: true, travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'damage', coef: 1.5, type: 'physical' }, { kind: 'buff', buff: 'guard', pct: 0.35, turns: 3, to: 'self' }] },
  SK_WATCH_01: { id: 'SK_WATCH_01', name: 'Watch', target: 'enemy_front', cooldown: 3, windup: 0.45, anim: 'attack', fx: 'heavy',
    kit: { travel: 'strike', hit: 'bind' },
    effects: [{ kind: 'damage', coef: 0.9, type: 'physical' }, { kind: 'status', status: 'slow', turns: 2 }, { kind: 'buff', buff: 'vigil', pct: 0.8, turns: 3, to: 'self' }] },
  SK_WATCH_U: { id: 'SK_WATCH_U', name: 'Halt!', target: 'enemy_cone', cooldown: 0, ultimate: true, anim: 'leap', fx: 'heavy',
    kit: { ult: true, travel: 'strike', hit: 'bind' },
    effects: [{ kind: 'damage', coef: 1.1, type: 'physical' }, { kind: 'status', status: 'stun', turns: 0.5, chance: 0.7 },
      { kind: 'buff', buff: 'vigil', pct: 1.1, turns: 3, to: 'self' }] },
  SK_WALL_01: { id: 'SK_WALL_01', name: 'Raise Wall', target: 'ally_front', cooldown: 3, anim: 'cast', fx: 'shield', when: 'ally_hurt',
    kit: { cast: 'guard', hit: 'guard' },
    effects: [{ kind: 'barrier', pctMaxHp: 0.1, ofCaster: true }] },
  SK_WALL_U: { id: 'SK_WALL_U', name: 'Great Wall', target: 'ally_all', cooldown: 0, ultimate: true, anim: 'cast', fx: 'shield',
    kit: { ult: true, hit: 'guard' },
    effects: [{ kind: 'barrier', pctMaxHp: 0.12, ofCaster: true }, { kind: 'buff', buff: 'guard', pct: 0.15, turns: 3 }, { kind: 'cleanse', count: 1 }] },
  SK_ROYAL_01: { id: 'SK_ROYAL_01', name: 'Royal Escort', target: 'ally_lowest', cooldown: 3, anim: 'guard', fx: 'shield', when: 'ally_hurt',
    kit: { cast: 'guard', hit: 'bless' },
    effects: [{ kind: 'guard' }, { kind: 'heal', coef: 1.3 }, { kind: 'buff', buff: 'atk', pct: 0.12, turns: 2 }] },
  SK_ROYAL_U: { id: 'SK_ROYAL_U', name: 'Royal Decree', target: 'ally_all', cooldown: 0, ultimate: true, anim: 'cast', fx: 'holy',
    kit: { ult: true, hit: 'bless' },
    effects: [{ kind: 'heal', coef: 1.0 }, { kind: 'cleanse', count: 1 }, { kind: 'buff', buff: 'atk', pct: 0.15, turns: 3 }, { kind: 'barrier', pctMaxHp: 0.06, ofCaster: true }] },
  SK_TOWER_01: { id: 'SK_TOWER_01', name: 'Tower Shield', target: 'ally_all', cooldown: 4, anim: 'guard', fx: 'shield',
    kit: { cast: 'guard', hit: 'guard' },
    effects: [{ kind: 'buff', buff: 'shelter', pct: 0.35, turns: 2 }] },
  SK_TOWER_U: { id: 'SK_TOWER_U', name: 'Siege Wall', target: 'ally_all', cooldown: 0, ultimate: true, anim: 'guard', fx: 'shield',
    kit: { ult: true, hit: 'guard' },
    effects: [{ kind: 'buff', buff: 'shelter', pct: 0.5, turns: 3 }, { kind: 'barrier', pctMaxHp: 0.08, ofCaster: true }, { kind: 'taunt', radius: 140 }] },
  SK_MIRROR_01: { id: 'SK_MIRROR_01', name: 'Mirror Guard', target: 'self', cooldown: 4, anim: 'guard', fx: 'shield',
    kit: { cast: 'guard', hit: 'guard' },
    effects: [{ kind: 'buff', buff: 'reflect', pct: 0.5, turns: 3 }, { kind: 'taunt', radius: 120 }] },
  SK_MIRROR_U: { id: 'SK_MIRROR_U', name: 'Hall of Mirrors', target: 'ally_all', cooldown: 0, ultimate: true, anim: 'guard', fx: 'shield',
    kit: { ult: true, hit: 'guard' },
    effects: [{ kind: 'buff', buff: 'reflect', pct: 0.3, turns: 3 }, { kind: 'buff', buff: 'ward', pct: 0, turns: 3, charges: 1 }] },
  SK_LAST_01: { id: 'SK_LAST_01', name: 'Last Stand', target: 'self', cooldown: 6, anim: 'guard', fx: 'dark',
    kit: { cast: 'guard', hit: 'guard' },
    effects: [{ kind: 'buff', buff: 'undying', pct: 0, turns: 3, charges: 1 }, { kind: 'buff', buff: 'guard', pct: 0.25, turns: 2 }, { kind: 'taunt', radius: 120 }] },
  SK_LAST_U: { id: 'SK_LAST_U', name: 'Deathless Vow', target: 'ally_front', cooldown: 0, ultimate: true, anim: 'guard', fx: 'dark',
    kit: { ult: true, hit: 'guard' },
    effects: [{ kind: 'buff', buff: 'undying', pct: 0, turns: 3, charges: 1 }, { kind: 'barrier', pctMaxHp: 0.06, ofCaster: true }, { kind: 'taunt', radius: 140 }] },
  // ---- Ranged family (K023-K030)
  SK_LONGBOW_01: { id: 'SK_LONGBOW_01', name: 'Far Shot', target: 'enemy_back', cooldown: 3, windup: 0.5, anim: 'power', fx: 'arrow',
    kit: { travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'damage', coef: 1.5, type: 'physical', ignoreArmor: 0.2 }] },
  SK_LONGBOW_U: { id: 'SK_LONGBOW_U', name: 'Skypiercer', target: 'enemy_back', cooldown: 0, ultimate: true, anim: 'power', fx: 'arrow',
    kit: { ult: true, travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'damage', coef: 2.6, type: 'physical', ignoreArmor: 0.3 }, { kind: 'status', status: 'mark', turns: 2 }] },
  SK_JAV_01: { id: 'SK_JAV_01', name: 'Throw', target: 'enemy_any_lowest', cooldown: 3, windup: 0.45, anim: 'power', fx: 'arrow',
    kit: { travel: 'strike', hit: 'bind' },
    effects: [{ kind: 'damage', coef: 1.1, type: 'physical' }, { kind: 'status', status: 'mark', turns: 3 }] },
  SK_JAV_U: { id: 'SK_JAV_U', name: 'Spear Rain', target: 'enemy_all', cooldown: 0, ultimate: true, anim: 'power', fx: 'arrow',
    kit: { ult: true, travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'damage', coef: 0.85, type: 'physical', markBonus: 0.1 }, { kind: 'status', status: 'mark', turns: 2 }] },
  SK_BALLISTA_01: { id: 'SK_BALLISTA_01', name: 'Siege Shot', target: 'enemy_line2', cooldown: 4, windup: 0.9, anim: 'power', fx: 'arrow',
    kit: { travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'damage', coef: 1.6, type: 'physical', ignoreArmor: 0.35 }, { kind: 'stagger', sec: 0.4, brk: 20 }] },
  SK_BALLISTA_U: { id: 'SK_BALLISTA_U', name: 'Siege Bolt', target: 'enemy_line2', cooldown: 0, ultimate: true, anim: 'power', fx: 'arrow',
    kit: { ult: true, travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'damage', coef: 2.8, type: 'physical', ignoreArmor: 0.5 }, { kind: 'stagger', sec: 1.0, brk: 60 }] },
  SK_GUN_01: { id: 'SK_GUN_01', name: 'Rune Shot', target: 'enemy_any_lowest', cooldown: 3, windup: 0.55, anim: 'power', fx: 'rune',
    kit: { travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'damage', coef: 1.9, type: 'magic' }] },
  SK_GUN_U: { id: 'SK_GUN_U', name: 'Arcane Bullet', target: 'enemy_any_lowest', cooldown: 0, ultimate: true, anim: 'power', fx: 'rune',
    kit: { ult: true, travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'damage', coef: 3.4, type: 'magic' }, { kind: 'status', status: 'mark', turns: 2 }] },
  SK_CANNON_01: { id: 'SK_CANNON_01', name: 'Blast', target: 'enemy_cone', cooldown: 4, windup: 0.6, anim: 'power', fx: 'heavy',
    kit: { travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'damage', coef: 1.0, type: 'physical' }, { kind: 'stagger', sec: 0.6, brk: 30 }, { kind: 'buff', buff: 'guard', pct: 0.4, turns: 3, to: 'self' },
      { kind: 'taunt', radius: 120 }] },
  SK_CANNON_U: { id: 'SK_CANNON_U', name: 'Grand Bombard', target: 'enemy_cone', cooldown: 0, ultimate: true, anim: 'power', fx: 'heavy',
    kit: { ult: true, travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'damage', coef: 1.6, type: 'physical' }, { kind: 'status', status: 'burn', turns: 2 }, { kind: 'buff', buff: 'guard', pct: 0.45, turns: 3, to: 'self' },
      { kind: 'barrier', pctMaxHp: 0.08, ofCaster: true, to: 'ally_front' }, { kind: 'taunt', radius: 140 }] },
  SK_SPELLARROW_01: { id: 'SK_SPELLARROW_01', name: 'Spell Arrow', target: 'enemy_any_lowest', cooldown: 3, windup: 0.45, anim: 'power', fx: 'rune',
    kit: { cast: 'bless', travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'damage', coef: 1.0, type: 'magic' }, { kind: 'buff', buff: 'atk', pct: 0.08, turns: 2, to: 'ally_all' },
      { kind: 'heal', coef: 1.8, to: 'ally_lowest' }] },
  SK_SPELLARROW_U: { id: 'SK_SPELLARROW_U', name: 'Prism Volley', target: 'enemy_all', cooldown: 0, ultimate: true, anim: 'power', fx: 'rune',
    kit: { ult: true, cast: 'bless', hit: 'burst' },
    effects: [{ kind: 'damage', coef: 0.8, type: 'magic' }, { kind: 'buff', buff: 'atk', pct: 0.12, turns: 3, to: 'ally_all' },
      { kind: 'buff', buff: 'ward', pct: 0, turns: 3, charges: 1, to: 'ally_all' }, { kind: 'heal', coef: 1.0, to: 'ally_all' }] },
  SK_CHAIN_01: { id: 'SK_CHAIN_01', name: 'Chain Pull', target: 'enemy_back', cooldown: 3, windup: 0.5, anim: 'attack', fx: 'heavy', anyRange: true,
    kit: { travel: 'strike', hit: 'bind' },
    effects: [{ kind: 'damage', coef: 0.8, type: 'physical' }, { kind: 'pull' }, { kind: 'status', status: 'weaken', turns: 2 }] },
  SK_CHAIN_U: { id: 'SK_CHAIN_U', name: 'Chain Bind', target: 'enemy_cone', cooldown: 0, ultimate: true, anim: 'leap', fx: 'heavy',
    kit: { ult: true, travel: 'strike', hit: 'bind' },
    effects: [{ kind: 'damage', coef: 1.2, type: 'physical' }, { kind: 'status', status: 'stun', turns: 0.6, chance: 0.8 }, { kind: 'status', status: 'slow', turns: 2 }] },
  SK_GHOST_01: { id: 'SK_GHOST_01', name: 'Ghost Shot', target: 'enemy_any_lowest', cooldown: 3, windup: 0.45, anim: 'power', fx: 'arrow',
    kit: { travel: 'strike', hit: 'bind' },
    effects: [{ kind: 'damage', coef: 1.6, type: 'physical', ignoreArmor: 0.2, ghost: 0.5 }] },
  SK_GHOST_U: { id: 'SK_GHOST_U', name: 'Spectral Volley', target: 'enemy_all', cooldown: 0, ultimate: true, anim: 'power', fx: 'arrow',
    kit: { ult: true, travel: 'strike', hit: 'bind' },
    effects: [{ kind: 'damage', coef: 1.0, type: 'physical', ghost: 1 }, { kind: 'status', status: 'slow', turns: 1 }] },
  // ---- Holy family (K032-K037, K039, K040)
  SK_CRUSADE_01: { id: 'SK_CRUSADE_01', name: 'Holy Strike', target: 'enemy_front', cooldown: 3, windup: 0.5, anim: 'leap', fx: 'heavy',
    kit: { travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'damage', coef: 1.4, type: 'physical', undeadBonus: 0.5 }] },
  SK_CRUSADE_U: { id: 'SK_CRUSADE_U', name: 'Crusade', target: 'enemy_cone', cooldown: 0, ultimate: true, anim: 'leap', fx: 'heavy',
    kit: { ult: true, travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'damage', coef: 1.8, type: 'physical', undeadBonus: 0.5 }, { kind: 'status', status: 'burn', turns: 2 }] },
  SK_SEAL_01: { id: 'SK_SEAL_01', name: 'Spell Seal', target: 'enemy_back', cooldown: 3, windup: 0.45, anim: 'cast', fx: 'holy', anyRange: true,
    kit: { travel: 'strike', hit: 'bind' },
    effects: [{ kind: 'damage', coef: 0.8, type: 'magic' }, { kind: 'status', status: 'silence', turns: 2 }, { kind: 'status', status: 'weaken', turns: 2 }] },
  SK_SEAL_U: { id: 'SK_SEAL_U', name: 'Sanctum Seal', target: 'enemy_all', cooldown: 0, ultimate: true, anim: 'cast', fx: 'holy',
    kit: { ult: true, hit: 'bind' },
    effects: [{ kind: 'damage', coef: 0.7, type: 'magic' }, { kind: 'status', status: 'silence', turns: 1.5 }] },
  SK_DAWN_01: { id: 'SK_DAWN_01', name: 'Dawn Aura', target: 'ally_all', cooldown: 4, windup: 0.45, anim: 'cast', fx: 'holy',
    kit: { cast: 'bless', hit: 'bless' },
    effects: [{ kind: 'buff', buff: 'regen', pct: 0.015, turns: 3 }, { kind: 'heal', coef: 0.5 }] },
  SK_DAWN_U: { id: 'SK_DAWN_U', name: 'Sunrise', target: 'ally_all', cooldown: 0, ultimate: true, anim: 'cast', fx: 'holy',
    kit: { ult: true, hit: 'bless' },
    effects: [{ kind: 'heal', coef: 0.9 }, { kind: 'cleanse', count: 1 }, { kind: 'buff', buff: 'regen', pct: 0.02, turns: 3 }] },
  SK_RAY_01: { id: 'SK_RAY_01', name: 'Light Ray', target: 'enemy_line2', cooldown: 3, windup: 0.5, anim: 'cast', fx: 'holy',
    kit: { travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'damage', coef: 1.3, type: 'magic', undeadBonus: 0.3 }] },
  SK_RAY_U: { id: 'SK_RAY_U', name: 'Radiance', target: 'enemy_all', cooldown: 0, ultimate: true, anim: 'cast', fx: 'holy',
    kit: { ult: true, hit: 'burst' },
    effects: [{ kind: 'damage', coef: 1.25, type: 'magic', undeadBonus: 0.3 }, { kind: 'status', status: 'weaken', turns: 1 }] },
  SK_VERDICT_01: { id: 'SK_VERDICT_01', name: 'Verdict', target: 'enemy_front', cooldown: 3, windup: 0.55, anim: 'leap', fx: 'heavy',
    kit: { travel: 'strike', hit: 'bind' },
    effects: [{ kind: 'status', status: 'curse', turns: 2 }, { kind: 'damage', coef: 1.2, type: 'physical', stackBonus: { status: 'curse', per: 0.3 } }] },
  SK_VERDICT_U: { id: 'SK_VERDICT_U', name: 'Final Judgment', target: 'enemy_all', cooldown: 0, ultimate: true, anim: 'leap', fx: 'heavy',
    kit: { ult: true, travel: 'strike', hit: 'bind' },
    effects: [{ kind: 'status', status: 'curse', turns: 2 }, { kind: 'damage', coef: 1.0, type: 'physical', stackBonus: { status: 'curse', per: 0.3 } }] },
  SK_FORESEE_01: { id: 'SK_FORESEE_01', name: 'Foresee', target: 'ally_all', cooldown: 4, windup: 0.45, anim: 'cast', fx: 'holy',
    kit: { cast: 'bless', hit: 'guard' },
    effects: [{ kind: 'buff', buff: 'ward', pct: 0, turns: 3, charges: 1 }, { kind: 'buff', buff: 'guard', pct: 0.15, turns: 2 }] },
  SK_FORESEE_U: { id: 'SK_FORESEE_U', name: 'Prophecy', target: 'ally_all', cooldown: 0, ultimate: true, anim: 'cast', fx: 'holy',
    kit: { ult: true, hit: 'bless' },
    effects: [{ kind: 'buff', buff: 'ward', pct: 0, turns: 4, charges: 2 }, { kind: 'heal', coef: 0.9 }, { kind: 'buff', buff: 'atk', pct: 0.1, turns: 3 }] },
  SK_PURIFY_01: { id: 'SK_PURIFY_01', name: 'Purify', target: 'ally_lowest', cooldown: 3, windup: 0.45, anim: 'cast', fx: 'holy', when: 'ally_hurt',
    kit: { cast: 'bless', hit: 'bless' },
    effects: [{ kind: 'cleanse', count: 2 }, { kind: 'heal', coef: 1.4 }] },
  SK_PURIFY_U: { id: 'SK_PURIFY_U', name: "Saint's Grace", target: 'ally_all', cooldown: 0, ultimate: true, anim: 'cast', fx: 'holy',
    kit: { ult: true, hit: 'bless' },
    effects: [{ kind: 'cleanse', count: 2 }, { kind: 'heal', coef: 1.0 }, { kind: 'buff', buff: 'regen', pct: 0.01, turns: 3 }] },
  SK_DOATH_01: { id: 'SK_DOATH_01', name: 'Divine Oath', target: 'self', cooldown: 4, anim: 'guard', fx: 'shield',
    kit: { cast: 'guard', hit: 'guard' },
    effects: [{ kind: 'barrier', pctMaxHp: 0.12 }, { kind: 'buff', buff: 'riposte', pct: 0.8, turns: 3 }, { kind: 'taunt', radius: 100 }] },
  SK_DOATH_U: { id: 'SK_DOATH_U', name: 'Divine Retribution', target: 'enemy_cone', cooldown: 0, ultimate: true, anim: 'leap', fx: 'heavy',
    kit: { ult: true, travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'damage', coef: 1.6, type: 'physical' }, { kind: 'barrier', pctMaxHp: 0.1, ofCaster: true, to: 'ally_front' },
      { kind: 'buff', buff: 'riposte', pct: 1.0, turns: 3, to: 'self' }] },
  // ---- Dark family (K041, K044-K050)
  BASIC_VOID: { id: 'BASIC_VOID', name: 'Void Bolt', target: 'enemy_any_lowest', cooldown: 0, anim: 'attack', fx: 'dark',
    effects: [{ kind: 'damage', coef: 0.9, type: 'magic' }] },
  SK_BCLEAVE_01: { id: 'SK_BCLEAVE_01', name: 'Black Cleave', target: 'enemy_cone', cooldown: 3, windup: 0.5, anim: 'leap', fx: 'dark',
    kit: { travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'damage', coef: 0.85, type: 'physical', execute: 0.5 }] },
  SK_BCLEAVE_U: { id: 'SK_BCLEAVE_U', name: 'Nightfall Reaver', target: 'enemy_cone', cooldown: 0, ultimate: true, anim: 'leap', fx: 'dark',
    kit: { ult: true, travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'damage', coef: 1.5, type: 'physical', execute: 0.8 }, { kind: 'status', status: 'weaken', turns: 2 }] },
  SK_BLOOD_01: { id: 'SK_BLOOD_01', name: 'Blood Edge', target: 'enemy_front', cooldown: 3, windup: 0.45, anim: 'leap', fx: 'dark',
    kit: { travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'selfCost', pctMaxHp: 0.04 }, { kind: 'damage', coef: 1.35, type: 'physical', rage: 0.8, drain: 0.3 }] },
  SK_BLOOD_U: { id: 'SK_BLOOD_U', name: 'Crimson Frenzy', target: 'enemy_front', cooldown: 0, ultimate: true, anim: 'leap', fx: 'dark',
    kit: { ult: true, travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'selfCost', pctMaxHp: 0.06 }, { kind: 'damage', coef: 2.2, type: 'physical', rage: 1.0, drain: 0.5 }] },
  SK_DOOM_01: { id: 'SK_DOOM_01', name: 'Doom Mark', target: 'enemy_back', cooldown: 3, windup: 0.45, anim: 'cast', fx: 'dark', anyRange: true,
    kit: { travel: 'strike', hit: 'bind' },
    effects: [{ kind: 'damage', coef: 0.5, type: 'physical' }, { kind: 'status', status: 'doom', turns: 1, coef: 1.6 }, { kind: 'status', status: 'slow', turns: 1 }] },
  SK_DOOM_U: { id: 'SK_DOOM_U', name: 'Day of Doom', target: 'enemy_all', cooldown: 0, ultimate: true, anim: 'cast', fx: 'dark',
    kit: { ult: true, hit: 'bind' },
    effects: [{ kind: 'status', status: 'doom', turns: 1, coef: 1.2 }, { kind: 'status', status: 'weaken', turns: 1.5 }] },
  SK_VOID_01: { id: 'SK_VOID_01', name: 'Abyss Gate', target: 'enemy_all', cooldown: 4, windup: 0.55, anim: 'cast', fx: 'dark',
    kit: { hit: 'bind' },
    effects: [{ kind: 'damage', coef: 0.75, type: 'magic' }, { kind: 'status', status: 'slow', turns: 1 }] },
  SK_VOID_U: { id: 'SK_VOID_U', name: 'Abyssal Collapse', target: 'enemy_all', cooldown: 0, ultimate: true, anim: 'cast', fx: 'dark',
    kit: { ult: true, hit: 'burst' },
    effects: [{ kind: 'damage', coef: 1.3, type: 'magic' }, { kind: 'status', status: 'weaken', turns: 1.5 }] },
  SK_DREAD_01: { id: 'SK_DREAD_01', name: 'Dread Aura', target: 'enemy_cone', cooldown: 4, windup: 0.4, anim: 'guard', fx: 'dark',
    kit: { cast: 'guard', hit: 'bind' },
    effects: [{ kind: 'status', status: 'weaken', turns: 2 }, { kind: 'status', status: 'slow', turns: 1 },
      { kind: 'buff', buff: 'guard', pct: 0.3, turns: 3, to: 'self' }, { kind: 'taunt', radius: 130 }] },
  SK_DREAD_U: { id: 'SK_DREAD_U', name: 'Horn of Dread', target: 'enemy_all', cooldown: 0, ultimate: true, anim: 'guard', fx: 'dark',
    kit: { ult: true, hit: 'bind' },
    effects: [{ kind: 'status', status: 'weaken', turns: 2 }, { kind: 'status', status: 'stun', turns: 0.3 },
      { kind: 'barrier', pctMaxHp: 0.15, ofCaster: true, to: 'self' }, { kind: 'taunt', radius: 180 }] },
  SK_BROKEN_01: { id: 'SK_BROKEN_01', name: 'Broken Oath', target: 'ally_all', cooldown: 4, windup: 0.45, anim: 'cast', fx: 'dark',
    kit: { cast: 'bless', hit: 'bless' },
    effects: [{ kind: 'buff', buff: 'atk', pct: 0.1, perDebuff: 0.08, turns: 3 }, { kind: 'cleanse', count: 1 }] },
  SK_BROKEN_U: { id: 'SK_BROKEN_U', name: 'Oath of Ruin', target: 'ally_all', cooldown: 0, ultimate: true, anim: 'cast', fx: 'dark',
    kit: { ult: true, hit: 'bless' },
    effects: [{ kind: 'buff', buff: 'atk', pct: 0.15, perDebuff: 0.1, turns: 3 }, { kind: 'cleanse', count: 2 }, { kind: 'heal', coef: 0.7 }] },
  SK_HEX_01: { id: 'SK_HEX_01', name: 'Curseblade', target: 'enemy_front', cooldown: 3, windup: 0.45, anim: 'leap', fx: 'dark',
    kit: { travel: 'strike', hit: 'bind' },
    effects: [{ kind: 'selfCost', pctMaxHp: 0.03 }, { kind: 'status', status: 'curse', turns: 2 },
      { kind: 'damage', coef: 1.3, type: 'physical', stackBonus: { status: 'curse', per: 0.3 } }] },
  SK_HEX_U: { id: 'SK_HEX_U', name: 'Hexstorm', target: 'enemy_cone', cooldown: 0, ultimate: true, anim: 'leap', fx: 'dark',
    kit: { ult: true, travel: 'strike', hit: 'bind' },
    effects: [{ kind: 'status', status: 'curse', turns: 2 }, { kind: 'damage', coef: 1.4, type: 'physical', stackBonus: { status: 'curse', per: 0.3 } },
      { kind: 'status', status: 'weaken', turns: 1 }] },
  SK_EXEC_01: { id: 'SK_EXEC_01', name: 'Finisher', target: 'enemy_front', cooldown: 3, windup: 0.6, anim: 'leap', fx: 'heavy',
    kit: { travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'damage', coef: 1.3, type: 'physical', execute: 1.0 }] },
  SK_EXEC_U: { id: 'SK_EXEC_U', name: 'Beheading', target: 'enemy_any_lowest', cooldown: 0, ultimate: true, anim: 'leap', fx: 'heavy', leapTo: true,
    kit: { ult: true, travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'damage', coef: 2.0, type: 'physical', execute: 1.5 }] },
  // ---- Arcane family (K061, K063, K065-K070)
  SK_SPELLBLADE_01: { id: 'SK_SPELLBLADE_01', name: 'Spellblade', target: 'enemy_front', cooldown: 3, windup: 0.45, anim: 'leap', fx: 'rune',
    kit: { travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'damage', coef: 1.45, type: 'magic' }, { kind: 'status', status: 'mark', turns: 1 }] },
  SK_SPELLBLADE_U: { id: 'SK_SPELLBLADE_U', name: 'Arcane Tempest', target: 'enemy_cone', cooldown: 0, ultimate: true, anim: 'leap', fx: 'rune',
    kit: { ult: true, travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'damage', coef: 1.5, type: 'magic' }, { kind: 'status', status: 'slow', turns: 1 }] },
  SK_MANA_01: { id: 'SK_MANA_01', name: 'Mana Surge', target: 'ally_all', cooldown: 4, windup: 0.45, anim: 'cast', fx: 'rune',
    kit: { cast: 'bless', hit: 'bless' },
    effects: [{ kind: 'energy', amount: 15 }, { kind: 'heal', coef: 0.4 }] },
  SK_MANA_U: { id: 'SK_MANA_U', name: 'Mana Overflow', target: 'ally_all', cooldown: 0, ultimate: true, anim: 'cast', fx: 'rune',
    kit: { ult: true, hit: 'bless' },
    effects: [{ kind: 'energy', amount: 30 }, { kind: 'barrier', pctMaxHp: 0.08 }] },
  SK_ELDRITCH_01: { id: 'SK_ELDRITCH_01', name: 'Forbidden Page', target: 'enemy_back', cooldown: 3, windup: 0.5, anim: 'cast', fx: 'dark', anyRange: true,
    kit: { travel: 'strike', hit: 'bind' },
    effects: [{ kind: 'strip' }, { kind: 'damage', coef: 0.8, type: 'magic' }, { kind: 'status', status: 'curse', turns: 2 }, { kind: 'status', status: 'weaken', turns: 1.5 }] },
  SK_ELDRITCH_U: { id: 'SK_ELDRITCH_U', name: 'Eyes Beyond', target: 'enemy_all', cooldown: 0, ultimate: true, anim: 'cast', fx: 'dark',
    kit: { ult: true, hit: 'bind' },
    effects: [{ kind: 'damage', coef: 0.7, type: 'magic' }, { kind: 'status', status: 'curse', turns: 2 }, { kind: 'status', status: 'stun', turns: 0.4 }] },
  SK_CHRONO_01: { id: 'SK_CHRONO_01', name: 'Time Warp', target: 'ally_all', cooldown: 4, windup: 0.45, anim: 'cast', fx: 'holy',
    kit: { cast: 'bless', hit: 'guard' },
    effects: [{ kind: 'haste', sec: 2.5 }, { kind: 'buff', buff: 'guard', pct: 0.12, turns: 2 }, { kind: 'heal', coef: 0.4 }] },
  SK_CHRONO_U: { id: 'SK_CHRONO_U', name: 'Stop Time', target: 'enemy_all', cooldown: 0, ultimate: true, anim: 'cast', fx: 'holy',
    kit: { ult: true, hit: 'bind' },
    effects: [{ kind: 'status', status: 'stun', turns: 0.5 }, { kind: 'status', status: 'slow', turns: 2 }, { kind: 'haste', sec: 4, to: 'ally_all' }] },
  SK_GRAV_01: { id: 'SK_GRAV_01', name: 'Gravity Well', target: 'enemy_cone', cooldown: 4, windup: 0.45, anim: 'guard', fx: 'rune',
    kit: { cast: 'guard', hit: 'bind' },
    effects: [{ kind: 'pull' }, { kind: 'status', status: 'slow', turns: 1.5 }, { kind: 'buff', buff: 'guard', pct: 0.3, turns: 3, to: 'self' }, { kind: 'taunt', radius: 140 }] },
  SK_GRAV_U: { id: 'SK_GRAV_U', name: 'Singularity', target: 'enemy_all', cooldown: 0, ultimate: true, anim: 'guard', fx: 'rune',
    kit: { ult: true, hit: 'bind' },
    effects: [{ kind: 'pull' }, { kind: 'damage', coef: 0.8, type: 'physical' }, { kind: 'status', status: 'stun', turns: 0.4 },
      { kind: 'barrier', pctMaxHp: 0.14, ofCaster: true, to: 'self' }, { kind: 'taunt', radius: 180 }] },
  SK_NULL_01: { id: 'SK_NULL_01', name: 'Null Lance', target: 'enemy_front', cooldown: 3, windup: 0.45, anim: 'leap', fx: 'rune',
    kit: { travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'strip' }, { kind: 'damage', coef: 1.4, type: 'physical', ignoreArmor: 0.35 }] },
  SK_NULL_U: { id: 'SK_NULL_U', name: 'Void Pierce', target: 'enemy_line2', cooldown: 0, ultimate: true, anim: 'leap', fx: 'rune',
    kit: { ult: true, travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'strip' }, { kind: 'damage', coef: 2.0, type: 'physical', ignoreArmor: 0.4 }] },
  SK_RIFT_01: { id: 'SK_RIFT_01', name: 'Rift Pull', target: 'enemy_back', cooldown: 3, windup: 0.45, anim: 'cast', fx: 'rune', anyRange: true,
    kit: { travel: 'strike', hit: 'bind' },
    effects: [{ kind: 'pull' }, { kind: 'damage', coef: 0.9, type: 'magic' }, { kind: 'status', status: 'slow', turns: 1 }] },
  SK_RIFT_U: { id: 'SK_RIFT_U', name: 'Dimension Rend', target: 'enemy_all', cooldown: 0, ultimate: true, anim: 'cast', fx: 'rune',
    kit: { ult: true, hit: 'burst' },
    effects: [{ kind: 'damage', coef: 0.95, type: 'magic' }, { kind: 'stagger', sec: 0.6, brk: 30 }] },
  SK_FATE_01: { id: 'SK_FATE_01', name: 'Thread of Fate', target: 'ally_lowest', cooldown: 3, windup: 0.45, anim: 'cast', fx: 'holy', when: 'ally_hurt',
    kit: { cast: 'bless', hit: 'bless' },
    effects: [{ kind: 'buff', buff: 'undying', pct: 0, turns: 2, charges: 1 }, { kind: 'heal', coef: 1.0 }] },
  SK_FATE_U: { id: 'SK_FATE_U', name: 'Weave of Fate', target: 'ally_all', cooldown: 0, ultimate: true, anim: 'cast', fx: 'holy',
    kit: { ult: true, hit: 'bless' },
    effects: [{ kind: 'buff', buff: 'undying', pct: 0, turns: 3, charges: 1 }, { kind: 'buff', buff: 'atk', pct: 0.12, turns: 3 }, { kind: 'heal', coef: 0.5 }] },
  // ---- Elemental family (K051-K060)
  SK_EMBER_01: { id: 'SK_EMBER_01', name: 'Ember Cut', target: 'enemy_front', cooldown: 3, windup: 0.45, anim: 'leap', fx: 'heavy',
    kit: { travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'damage', coef: 1.25, type: 'physical' }, { kind: 'status', status: 'burn', turns: 2, stacks: 1 }] },
  SK_EMBER_U: { id: 'SK_EMBER_U', name: 'Inferno Slash', target: 'enemy_cone', cooldown: 0, ultimate: true, anim: 'leap', fx: 'heavy',
    kit: { ult: true, travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'damage', coef: 1.4, type: 'physical' }, { kind: 'status', status: 'burn', turns: 2, stacks: 2 }] },
  SK_ICEBIND_01: { id: 'SK_ICEBIND_01', name: 'Frostbind', target: 'enemy_front', cooldown: 3, windup: 0.45, anim: 'leap', fx: 'rune',
    kit: { travel: 'strike', hit: 'bind' },
    effects: [{ kind: 'damage', coef: 0.9, type: 'magic' }, { kind: 'status', status: 'slow', turns: 2 }, { kind: 'stagger', sec: 0.8, brk: 35 }] },
  SK_ICEBIND_U: { id: 'SK_ICEBIND_U', name: 'Glacial Prison', target: 'enemy_all', cooldown: 0, ultimate: true, anim: 'cast', fx: 'rune',
    kit: { ult: true, hit: 'bind' },
    effects: [{ kind: 'damage', coef: 0.8, type: 'magic' }, { kind: 'status', status: 'slow', turns: 2 }, { kind: 'status', status: 'stun', turns: 0.5 }] },
  SK_TIDE_01: { id: 'SK_TIDE_01', name: 'Tide Shift', target: 'enemy_cone', cooldown: 4, windup: 0.45, anim: 'cast', fx: 'holy',
    kit: { cast: 'bless', hit: 'bind' },
    effects: [{ kind: 'damage', coef: 0.5, type: 'magic' }, { kind: 'status', status: 'slow', turns: 1.5 }, { kind: 'heal', coef: 0.75, to: 'ally_all' }] },
  SK_TIDE_U: { id: 'SK_TIDE_U', name: 'Tidal Wave', target: 'enemy_all', cooldown: 0, ultimate: true, anim: 'cast', fx: 'holy',
    kit: { ult: true, hit: 'bless' },
    effects: [{ kind: 'damage', coef: 0.8, type: 'magic' }, { kind: 'status', status: 'slow', turns: 1.5 }, { kind: 'heal', coef: 1.0, to: 'ally_all' }] },
  SK_GALE_01: { id: 'SK_GALE_01', name: 'Gale Chain', target: 'enemy_cone', cooldown: 3, windup: 0.45, anim: 'leap', fx: 'heavy',
    kit: { travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'damage', coef: 0.85, type: 'physical' }] },
  SK_GALE_U: { id: 'SK_GALE_U', name: 'Tempest', target: 'enemy_all', cooldown: 0, ultimate: true, anim: 'leap', fx: 'heavy',
    kit: { ult: true, travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'damage', coef: 1.05, type: 'physical' }, { kind: 'status', status: 'slow', turns: 1 }] },
  SK_VOLT_01: { id: 'SK_VOLT_01', name: 'Thunder Arc', target: 'enemy_front', cooldown: 3, windup: 0.5, anim: 'leap', fx: 'heavy',
    kit: { travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'damage', coef: 1.55, type: 'magic' }, { kind: 'stagger', sec: 0.5, brk: 40 }] },
  SK_VOLT_U: { id: 'SK_VOLT_U', name: 'Thunderfall', target: 'enemy_all', cooldown: 0, ultimate: true, anim: 'leap', fx: 'heavy',
    kit: { ult: true, travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'damage', coef: 1.1, type: 'magic' }, { kind: 'stagger', sec: 0.4, brk: 25 }] },
  SK_STONE_01: { id: 'SK_STONE_01', name: 'Stone Skin', target: 'self', cooldown: 4, anim: 'guard', fx: 'shield',
    kit: { cast: 'guard', hit: 'guard' },
    effects: [{ kind: 'buff', buff: 'guard', pct: 0.4, turns: 3 }, { kind: 'barrier', pctMaxHp: 0.08, ofCaster: true }, { kind: 'taunt', radius: 140 }] },
  SK_STONE_U: { id: 'SK_STONE_U', name: 'Earthquake', target: 'enemy_all', cooldown: 0, ultimate: true, anim: 'leap', fx: 'heavy',
    kit: { ult: true, travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'damage', coef: 0.75, type: 'physical' }, { kind: 'status', status: 'stun', turns: 0.4 },
      { kind: 'buff', buff: 'guard', pct: 0.4, turns: 3, to: 'self' }, { kind: 'taunt', radius: 180 }] },
  SK_ROOT_01: { id: 'SK_ROOT_01', name: 'Root Mend', target: 'ally_all', cooldown: 4, windup: 0.45, anim: 'cast', fx: 'holy',
    kit: { cast: 'bless', hit: 'bless' },
    effects: [{ kind: 'buff', buff: 'regen', pct: 0.015, turns: 3 }, { kind: 'heal', coef: 0.5 }] },
  SK_ROOT_U: { id: 'SK_ROOT_U', name: 'Overgrowth', target: 'enemy_all', cooldown: 0, ultimate: true, anim: 'cast', fx: 'holy',
    kit: { ult: true, hit: 'bind' },
    effects: [{ kind: 'status', status: 'stun', turns: 0.5 }, { kind: 'status', status: 'slow', turns: 2 }, { kind: 'heal', coef: 0.9, to: 'ally_all' },
      { kind: 'buff', buff: 'regen', pct: 0.015, turns: 3, to: 'ally_all' }] },
  SK_MAGMA_01: { id: 'SK_MAGMA_01', name: 'Magma Pool', target: 'enemy_cone', cooldown: 3, windup: 0.5, anim: 'leap', fx: 'heavy',
    kit: { travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'damage', coef: 0.7, type: 'physical' }, { kind: 'status', status: 'burn', turns: 2, stacks: 2 }] },
  SK_MAGMA_U: { id: 'SK_MAGMA_U', name: 'Eruption', target: 'enemy_all', cooldown: 0, ultimate: true, anim: 'leap', fx: 'heavy',
    kit: { ult: true, travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'damage', coef: 0.95, type: 'physical' }, { kind: 'status', status: 'burn', turns: 2, stacks: 2 }] },
  SK_PRISM_01: { id: 'SK_PRISM_01', name: 'Crystal Shell', target: 'self', cooldown: 4, anim: 'guard', fx: 'shield',
    kit: { cast: 'guard', hit: 'guard' },
    effects: [{ kind: 'buff', buff: 'crystal', pct: 0.06, turns: 3 }, { kind: 'buff', buff: 'guard', pct: 0.3, turns: 3 },
      { kind: 'barrier', pctMaxHp: 0.08, ofCaster: true }, { kind: 'taunt', radius: 130 }] },
  SK_PRISM_U: { id: 'SK_PRISM_U', name: 'Prism Fortress', target: 'ally_all', cooldown: 0, ultimate: true, anim: 'guard', fx: 'shield',
    kit: { ult: true, hit: 'guard' },
    effects: [{ kind: 'barrier', pctMaxHp: 0.1, ofCaster: true }, { kind: 'buff', buff: 'crystal', pct: 0.05, turns: 3 },
      { kind: 'buff', buff: 'reflect', pct: 0.3, turns: 3, to: 'self' }] },
  SK_SAND_01: { id: 'SK_SAND_01', name: 'Sand Veil', target: 'enemy_cone', cooldown: 3, windup: 0.45, anim: 'leap', fx: 'heavy',
    kit: { travel: 'strike', hit: 'bind' },
    effects: [{ kind: 'damage', coef: 0.8, type: 'physical' }, { kind: 'status', status: 'blind', turns: 2 }] },
  SK_SAND_U: { id: 'SK_SAND_U', name: 'Sandstorm', target: 'enemy_all', cooldown: 0, ultimate: true, anim: 'cast', fx: 'heavy',
    kit: { ult: true, hit: 'bind' },
    effects: [{ kind: 'damage', coef: 0.7, type: 'physical' }, { kind: 'status', status: 'blind', turns: 2 }, { kind: 'status', status: 'slow', turns: 1 }] },
  // ---- Assassin family (K071-K080)
  BASIC_RAVEN: { id: 'BASIC_RAVEN', name: 'Raven Dive', target: 'enemy_any_lowest', cooldown: 0, anim: 'attack', fx: 'arrow',
    effects: [{ kind: 'damage', coef: 0.85, type: 'physical' }] },
  SK_SHADOWSTEP_01: { id: 'SK_SHADOWSTEP_01', name: 'Shadowstep', target: 'enemy_back', cooldown: 3, windup: 0.4, anim: 'leap', fx: 'dark', leapTo: true,
    kit: { travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'damage', coef: 1.45, type: 'physical', ignoreArmor: 0.2 }] },
  SK_SHADOWSTEP_U: { id: 'SK_SHADOWSTEP_U', name: 'Umbral Execution', target: 'enemy_any_lowest', cooldown: 0, ultimate: true, anim: 'leap', fx: 'dark', leapTo: true,
    kit: { ult: true, travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'damage', coef: 2.3, type: 'physical', ignoreArmor: 0.25 }, { kind: 'status', status: 'mark', turns: 2 }] },
  SK_WEAKPT_01: { id: 'SK_WEAKPT_01', name: 'Weak Point', target: 'enemy_front', cooldown: 3, windup: 0.4, anim: 'leap', fx: 'heavy',
    kit: { travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'status', status: 'mark', turns: 2 }, { kind: 'damage', coef: 1.2, type: 'physical', markCrit: 0.5 }] },
  SK_WEAKPT_U: { id: 'SK_WEAKPT_U', name: 'Killing Thread', target: 'enemy_any_lowest', cooldown: 0, ultimate: true, anim: 'leap', fx: 'heavy', leapTo: true,
    kit: { ult: true, travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'status', status: 'mark', turns: 2 }, { kind: 'damage', coef: 2.0, type: 'physical', markCrit: 1 }] },
  SK_PHASE_01: { id: 'SK_PHASE_01', name: 'Phase Dodge', target: 'self', cooldown: 4, anim: 'guard', fx: 'shield',
    kit: { cast: 'guard', hit: 'guard' },
    effects: [{ kind: 'buff', buff: 'phase', pct: 0, turns: 3, charges: 2 }, { kind: 'buff', buff: 'guard', pct: 0.2, turns: 3 }, { kind: 'taunt', radius: 130 }] },
  SK_PHASE_U: { id: 'SK_PHASE_U', name: 'Phantom Rush', target: 'enemy_cone', cooldown: 0, ultimate: true, anim: 'leap', fx: 'dark',
    kit: { ult: true, travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'damage', coef: 1.3, type: 'physical', ghost: 0.5 }, { kind: 'buff', buff: 'phase', pct: 0, turns: 3, charges: 3, to: 'self' },
      { kind: 'taunt', radius: 160 }] },
  SK_HUSH_01: { id: 'SK_HUSH_01', name: 'Silent Cut', target: 'enemy_back', cooldown: 3, windup: 0.45, anim: 'leap', fx: 'dark', anyRange: true,
    kit: { travel: 'strike', hit: 'bind' },
    effects: [{ kind: 'damage', coef: 0.9, type: 'physical' }, { kind: 'status', status: 'silence', turns: 2 }] },
  SK_HUSH_U: { id: 'SK_HUSH_U', name: 'Dead Quiet', target: 'enemy_all', cooldown: 0, ultimate: true, anim: 'leap', fx: 'dark',
    kit: { ult: true, travel: 'strike', hit: 'bind' },
    effects: [{ kind: 'damage', coef: 0.7, type: 'physical' }, { kind: 'status', status: 'silence', turns: 1.5 }, { kind: 'status', status: 'slow', turns: 1 }] },
  SK_NIGHT_01: { id: 'SK_NIGHT_01', name: 'Nightfall', target: 'enemy_front', cooldown: 3, windup: 0.45, anim: 'leap', fx: 'dark',
    kit: { travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'status', status: 'blind', turns: 1.5 }, { kind: 'damage', coef: 1.25, type: 'physical', stackBonus: { status: 'blind', per: 0.4 } }] },
  SK_NIGHT_U: { id: 'SK_NIGHT_U', name: 'Moonless Night', target: 'enemy_cone', cooldown: 0, ultimate: true, anim: 'leap', fx: 'dark',
    kit: { ult: true, travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'status', status: 'blind', turns: 2 }, { kind: 'damage', coef: 1.3, type: 'physical', stackBonus: { status: 'blind', per: 0.4 } }] },
  SK_VENOM_01: { id: 'SK_VENOM_01', name: 'Venom Blade', target: 'enemy_front', cooldown: 3, windup: 0.4, anim: 'leap', fx: 'poison',
    kit: { travel: 'strike', hit: 'bind' },
    effects: [{ kind: 'damage', coef: 1.0, type: 'physical', stackBonus: { status: 'poison', per: 0.15 } }, { kind: 'status', status: 'poison', turns: 3, stacks: 2 }] },
  SK_VENOM_U: { id: 'SK_VENOM_U', name: 'Toxic Bloom', target: 'enemy_cone', cooldown: 0, ultimate: true, anim: 'leap', fx: 'poison',
    kit: { ult: true, travel: 'strike', hit: 'bind' },
    effects: [{ kind: 'damage', coef: 1.0, type: 'physical', stackBonus: { status: 'poison', per: 0.15 } }, { kind: 'status', status: 'poison', turns: 3, stacks: 3 },
      { kind: 'status', status: 'weaken', turns: 1.5 }] },
  SK_SCOUT_01: { id: 'SK_SCOUT_01', name: 'Scout', target: 'enemy_back', cooldown: 3, windup: 0.4, anim: 'cast', fx: 'arrow', anyRange: true,
    kit: { travel: 'strike', hit: 'bind' },
    effects: [{ kind: 'status', status: 'mark', turns: 2 }, { kind: 'damage', coef: 0.6, type: 'physical' }, { kind: 'buff', buff: 'atk', pct: 0.12, turns: 2, to: 'ally_all' }] },
  SK_SCOUT_U: { id: 'SK_SCOUT_U', name: 'Murder of Crows', target: 'enemy_all', cooldown: 0, ultimate: true, anim: 'cast', fx: 'arrow',
    kit: { ult: true, hit: 'bind' },
    effects: [{ kind: 'status', status: 'mark', turns: 2 }, { kind: 'damage', coef: 0.7, type: 'physical' }, { kind: 'buff', buff: 'atk', pct: 0.15, turns: 3, to: 'ally_all' }] },
  SK_HARVEST_01: { id: 'SK_HARVEST_01', name: 'Harvest', target: 'enemy_cone', cooldown: 3, windup: 0.5, anim: 'leap', fx: 'dark',
    kit: { travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'damage', coef: 0.95, type: 'physical', execute: 0.4, killEnergy: 30 }] },
  SK_HARVEST_U: { id: 'SK_HARVEST_U', name: 'Grim Reaping', target: 'enemy_all', cooldown: 0, ultimate: true, anim: 'leap', fx: 'dark',
    kit: { ult: true, travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'damage', coef: 1.05, type: 'physical', execute: 0.5, drain: 0.2 }] },
  SK_BLINK_01: { id: 'SK_BLINK_01', name: 'Blink Strike', target: 'enemy_any_lowest', cooldown: 3, windup: 0.35, anim: 'leap', fx: 'heavy', leapTo: true,
    kit: { travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'damage', coef: 1.35, type: 'physical' }, { kind: 'status', status: 'slow', turns: 1 }] },
  SK_BLINK_U: { id: 'SK_BLINK_U', name: 'Flash Step', target: 'enemy_line2', cooldown: 0, ultimate: true, anim: 'leap', fx: 'heavy', leapTo: true,
    kit: { ult: true, travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'damage', coef: 1.9, type: 'physical', ignoreArmor: 0.2 }] },
  SK_MIST_01: { id: 'SK_MIST_01', name: 'Mist Veil', target: 'enemy_cone', cooldown: 4, windup: 0.45, anim: 'cast', fx: 'holy',
    kit: { cast: 'bless', hit: 'bind' },
    effects: [{ kind: 'damage', coef: 0.6, type: 'physical' }, { kind: 'status', status: 'blind', turns: 2 },
      { kind: 'buff', buff: 'phase', pct: 0, turns: 2, charges: 1, to: 'ally_front' }] },
  SK_MIST_U: { id: 'SK_MIST_U', name: 'Shroud of Mist', target: 'enemy_all', cooldown: 0, ultimate: true, anim: 'cast', fx: 'holy',
    kit: { ult: true, hit: 'bind' },
    effects: [{ kind: 'status', status: 'blind', turns: 2 }, { kind: 'buff', buff: 'phase', pct: 0, turns: 3, charges: 1, to: 'ally_all' }] },
  // ---- Dragon family (K081-K090)
  BASIC_BONE: { id: 'BASIC_BONE', name: 'Bone Bolt', target: 'enemy_any_lowest', cooldown: 0, anim: 'attack', fx: 'dark',
    effects: [{ kind: 'damage', coef: 0.85, type: 'magic' }] },
  BASIC_WYRM: { id: 'BASIC_WYRM', name: 'Wyrm Bite', target: 'enemy_front', cooldown: 0, anim: 'attack', fx: 'bite',
    effects: [{ kind: 'damage', coef: 1.0, type: 'physical' }] },
  SK_DRAKE_01: { id: 'SK_DRAKE_01', name: 'Dragonfall', target: 'enemy_cone', cooldown: 3, windup: 0.5, anim: 'leap', fx: 'heavy',
    kit: { hit: 'burst' },
    effects: [{ kind: 'damage', coef: 0.62, type: 'physical' }, { kind: 'status', status: 'burn', turns: 2, stacks: 1 }] },
  SK_DRAKE_U: { id: 'SK_DRAKE_U', name: 'Wyrmfire Breath', target: 'enemy_all', cooldown: 0, ultimate: true, anim: 'cast', fx: 'heavy',
    kit: { ult: true, travel: 'strike', breath: true, hit: 'burst' },
    effects: [{ kind: 'damage', coef: 0.7, type: 'physical' }, { kind: 'status', status: 'burn', turns: 2, stacks: 1 }] },
  SK_WYVERN_01: { id: 'SK_WYVERN_01', name: 'Wyvern Dive', target: 'enemy_back', cooldown: 3, windup: 0.5, anim: 'leap', fx: 'heavy', leapTo: true,
    kit: { travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'damage', coef: 1.4, type: 'physical', ignoreArmor: 0.2 }] },
  SK_WYVERN_U: { id: 'SK_WYVERN_U', name: 'Skyrend', target: 'enemy_any_lowest', cooldown: 0, ultimate: true, anim: 'leap', fx: 'heavy', leapTo: true,
    kit: { ult: true, travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'damage', coef: 2.5, type: 'physical', ignoreArmor: 0.25 }, { kind: 'status', status: 'mark', turns: 2 }] },
  SK_LICH_01: { id: 'SK_LICH_01', name: 'Bone Wyrm', target: 'self', cooldown: 4, windup: 0.5, anim: 'cast', fx: 'dark', when: 'no_minion',
    kit: { cast: 'bind', summon: true },
    effects: [{ kind: 'summon', minion: 'M_BONE_WYRM', hpPct: 0.4, atkPct: 0.65, sec: 12 }] },
  SK_LICH_U: { id: 'SK_LICH_U', name: 'Dracolich Rite', target: 'enemy_all', cooldown: 0, ultimate: true, anim: 'cast', fx: 'dark',
    kit: { ult: true, summon: true, hit: 'bind' },
    effects: [{ kind: 'damage', coef: 0.7, type: 'magic' }, { kind: 'status', status: 'weaken', turns: 2 },
      { kind: 'summon', minion: 'M_BONE_WYRM', hpPct: 0.6, atkPct: 0.85, sec: 15 }] },
  SK_INFERNO_01: { id: 'SK_INFERNO_01', name: 'Inferno', target: 'enemy_front', cooldown: 2, windup: 0.45, anim: 'attack', fx: 'heavy',
    kit: { travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'damage', coef: 1.0, type: 'physical' }, { kind: 'status', status: 'burn', turns: 2, stacks: 2 }] },
  SK_INFERNO_U: { id: 'SK_INFERNO_U', name: 'Cinder Cataclysm', target: 'enemy_front', cooldown: 0, ultimate: true, anim: 'leap', fx: 'heavy',
    kit: { ult: true, hit: 'burst' },
    effects: [{ kind: 'damage', coef: 1.7, type: 'physical', stackBonus: { status: 'burn', per: 0.25 } }, { kind: 'status', status: 'burn', turns: 3, stacks: 3 }] },
  SK_FROST_01: { id: 'SK_FROST_01', name: 'Frost Breath', target: 'enemy_cone', cooldown: 3, windup: 0.5, anim: 'cast', fx: 'rune',
    kit: { travel: 'strike', breath: true, hit: 'bind' },
    effects: [{ kind: 'damage', coef: 0.9, type: 'magic' }, { kind: 'status', status: 'slow', turns: 2 }] },
  SK_FROST_U: { id: 'SK_FROST_U', name: 'Glacial Prison', target: 'enemy_all', cooldown: 0, ultimate: true, anim: 'cast', fx: 'rune',
    kit: { ult: true, hit: 'bind' },
    effects: [{ kind: 'damage', coef: 0.95, type: 'magic' }, { kind: 'status', status: 'slow', turns: 2 }, { kind: 'status', status: 'stun', turns: 0.5, chance: 0.6 }] },
  SK_THUNDER_01: { id: 'SK_THUNDER_01', name: 'Thunder Dive', target: 'enemy_front', cooldown: 3, windup: 0.5, anim: 'leap', fx: 'heavy',
    kit: { travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'damage', coef: 1.2, type: 'physical' }, { kind: 'stagger', sec: 0.8, brk: 40 }] },
  SK_THUNDER_U: { id: 'SK_THUNDER_U', name: 'Stormlance', target: 'enemy_line2', cooldown: 0, ultimate: true, anim: 'leap', fx: 'heavy',
    kit: { ult: true, travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'damage', coef: 2.0, type: 'physical' }, { kind: 'stagger', sec: 1.2, brk: 60 }] },
  SK_ABYSS_01: { id: 'SK_ABYSS_01', name: 'Abyss Breath', target: 'enemy_cone', cooldown: 3, windup: 0.5, anim: 'cast', fx: 'dark',
    kit: { travel: 'strike', breath: true, hit: 'bind' },
    effects: [{ kind: 'damage', coef: 0.8, type: 'magic' }, { kind: 'status', status: 'curse', turns: 2 }] },
  SK_ABYSS_U: { id: 'SK_ABYSS_U', name: 'Abyssal Maw', target: 'enemy_all', cooldown: 0, ultimate: true, anim: 'cast', fx: 'dark',
    kit: { ult: true, hit: 'bind' },
    effects: [{ kind: 'damage', coef: 1.15, type: 'magic' }, { kind: 'status', status: 'curse', turns: 3 }] },
  SK_ANCIENT_01: { id: 'SK_ANCIENT_01', name: 'Ancient Scales', target: 'self', cooldown: 4, anim: 'guard', fx: 'shield',
    kit: { cast: 'guard' },
    effects: [{ kind: 'buff', buff: 'guard', pct: 0.15, turns: 2 }, { kind: 'taunt', radius: 90 }] },
  SK_ANCIENT_U: { id: 'SK_ANCIENT_U', name: 'Mountain Bastion', target: 'ally_all', cooldown: 0, ultimate: true, anim: 'guard', fx: 'shield',
    kit: { ult: true, hit: 'guard' },
    effects: [{ kind: 'buff', buff: 'guard', pct: 0.1, turns: 2 }, { kind: 'barrier', pctMaxHp: 0.04, ofCaster: true }] },
  SK_CELEST_01: { id: 'SK_CELEST_01', name: 'Sky Blessing', target: 'ally_all', cooldown: 6, windup: 0.45, anim: 'cast', fx: 'holy',
    kit: { cast: 'bless', hit: 'guard' },
    effects: [{ kind: 'barrier', pctMaxHp: 0.05, ofCaster: true }, { kind: 'buff', buff: 'ward', pct: 0, turns: 2, charges: 1 }] },
  SK_CELEST_U: { id: 'SK_CELEST_U', name: 'Heaven Ward', target: 'ally_all', cooldown: 0, ultimate: true, anim: 'cast', fx: 'holy',
    kit: { ult: true, hit: 'bless' },
    effects: [{ kind: 'heal', coef: 0.7 }, { kind: 'cleanse', count: 1 }, { kind: 'buff', buff: 'ward', pct: 0, turns: 3, charges: 1 }] },
  SK_EMPEROR_01: { id: 'SK_EMPEROR_01', name: 'Dragon Command', target: 'enemy_front', cooldown: 4, windup: 0.45, anim: 'cast', fx: 'heavy',
    kit: { cast: 'bless', travel: 'strike', hit: 'burst' },
    effects: [{ kind: 'damage', coef: 1.0, type: 'physical' },
      { kind: 'buff', buff: 'atk', pct: 0.1, turns: 2, to: 'ally_all', family: 'dragon', famPct: 0.18 }] },
  SK_EMPEROR_U: { id: 'SK_EMPEROR_U', name: "Emperor's Decree", target: 'enemy_all', cooldown: 0, ultimate: true, anim: 'power', fx: 'heavy',
    kit: { ult: true, cast: 'bless', hit: 'burst' },
    effects: [{ kind: 'damage', coef: 0.9, type: 'physical' },
      { kind: 'buff', buff: 'atk', pct: 0.15, turns: 3, to: 'ally_all', family: 'dragon', famPct: 0.25 }] },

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
  /** risen dead: holy strikes land harder */
  undead?: boolean;
}

export const ENEMIES: Record<string, EnemyDef> = {
  E_HOLLOW_SQUIRE: { id: 'E_HOLLOW_SQUIRE', name: 'Hollow Squire', nameTh: 'อัศวินฝึกหัดกลวง', hp: 130, atk: 24, armor: 12, speed: 58, dex: 10, agi: 8, resist: 8,
    range: 'melee', skills: [], basic: 'BASIC_MELEE', sprite: 'e_hollow_squire', undead: true },
  E_THORN_BEAST: { id: 'E_THORN_BEAST', name: 'Thorn Beast', nameTh: 'อสูรหนาม', hp: 100, atk: 30, armor: 8, speed: 70, dex: 12, agi: 14, resist: 6,
    range: 'melee', skills: ['E_BITE'], basic: 'BASIC_MELEE', sprite: 'e_thorn_beast', bodyW: 15 },
  E_GRAVE_ARCHER: { id: 'E_GRAVE_ARCHER', name: 'Grave Archer', nameTh: 'นักธนูหลุมศพ', hp: 90, atk: 26, armor: 7, speed: 64, dex: 14, agi: 10, resist: 6,
    range: 'ranged', skills: [], basic: 'E_BACKSHOT', sprite: 'e_grave_archer', undead: true },
  E_BONE_GUARD: { id: 'E_BONE_GUARD', name: 'Bone Guard', nameTh: 'องครักษ์กระดูก', hp: 180, atk: 18, armor: 25, speed: 52, dex: 8, agi: 6, resist: 12,
    range: 'melee', skills: ['E_BONEGUARD'], basic: 'BASIC_MELEE', sprite: 'e_bone_guard', undead: true },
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

/** temporary allies called by a skill (stats come from the summoner, see battle.ts summon) */
export interface MinionDef { id: string; name: string; nameTh: string; sprite: string; basic: string; speed: number; agi: number; bodyW: number; max: number }
export const MINIONS: Record<string, MinionDef> = {
  M_BONE_WYRM: { id: 'M_BONE_WYRM', name: 'Bone Wyrm', nameTh: 'หนอนมังกรกระดูก', sprite: 'minion_bone_wyrm', basic: 'BASIC_WYRM', speed: 62, agi: 12, bodyW: 13, max: 1 },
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
