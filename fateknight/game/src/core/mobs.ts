/**
 * Skills of the regular tower foes (HANDOFF 9.15). Every non-boss, non-chief foe belongs to one of eight families
 * (brute, footman, beast, stalker, archer, caster, support, shield-bearer); a family has a few moves, each with the
 * floor it unlocks on, and a telegraphed rhythm for the ones that stun or fall on a whole row or the whole team.
 *
 *  - gating   a foe gets its family's moves only in a tower fight (EncounterDef.deep = the floor, set by
 *             game/depth.ts) that is not a boss fight: quests, trials, the iso modes and every PvP mode build the
 *             same foes without a kit, so none of their results move
 *  - floors   below 11 nothing changes; 11-20 only the foes that have no move of their own get one simple move;
 *             21-40 the full family kit; from floor 41 (the last MOB_STEPS row) the cooldowns shorten, the telegraphed rhythm runs
 *             faster and each family unlocks its second move
 *  - telegraph a rhythm move is the foe's `pattern` (the boss mechanism): the same warning float, floor marker and
 *             wind-up as a boss move, and the stun it lays never chains on one knight (Unit.mobCc, BOSS_CC)
 *  - data     skills only; they use effect kinds the engine already has. core/data.ts merges MOB_SKILLS into SKILLS;
 *             game/depth.ts, the depth curve in core/depth.ts and the scenes read nothing else from here
 *
 * Pure data and one pure function: no rng, no clock, no drawing.
 */
import type { Effect, SkillDef } from './data';

/** one move of a family: `from` = first floor it is used on; `fill` = only for a foe with no move of its own */
export interface MobMove { id: string; from: number; fill?: boolean }
export interface MobFamily {
  th: string; en: string;
  /** ordinary skills (cooldown based), in the order they are tried after the foe's own moves */
  moves: MobMove[];
  /** the telegraphed rhythm: its moves take turns every `every` seconds, the first one `first` s into the fight
   *  (plus a share per slot so a row of foes never winds up together). '$own' = the foe's own area move (OWN_AREA) */
  tele?: { moves: MobMove[]; every: number; first: number };
}

/**
 * Pace of the family moves by floor (the first row whose `from` is not above the floor): `cd` scales the cooldown of the
 * foe's new family moves and `tele` the gap of its telegraphed rhythm. Floors 21-40 run gentler than the base numbers
 * (x1.3) so a party a little under the floor's level still copes; from `deep` (41) every cooldown of the foe, its own
 * included, runs shorter and the rhythm faster. `on` 0 turns every family kit off (measuring the old foes next to the new:
 * `npm run depth -- --set MOB_DEEP.on=0`).
 */
export const MOB_STEPS: { from: number; cd: number; tele: number; all: boolean }[] = [
  { from: 1, cd: 1.5, tele: 1.5, all: false },
  { from: 21, cd: 1.3, tele: 1.3, all: false },
  { from: 41, cd: 0.75, tele: 0.8, all: true },
];
export const MOB_DEEP = { on: 1 };
/** a family move's cooldown starts this share spent, so a row of foes does not open with all of them at once */
export const MOB_OPEN = 0.45;
/** seconds the first telegraphed move of a foe is pushed back for every slot it stands in */
export const MOB_STAGGER = 1.1;

export const MOB_FAMILIES: Record<string, MobFamily> = {
  brute: { th: 'พลถึก', en: 'Brute',
    moves: [{ id: 'MS_TRAMPLE', from: 41 }],
    tele: { moves: [{ id: 'MS_QUAKE_STOMP', from: 21 }], every: 13, first: 7 } },
  footman: { th: 'ทหารราบ', en: 'Footman',
    moves: [{ id: 'MS_SHIELD_BASH', from: 21 }],
    tele: { moves: [{ id: 'MS_FRONT_SWEEP', from: 41 }], every: 12, first: 8 } },
  beast: { th: 'สัตว์ล่า', en: 'Beast',
    moves: [{ id: 'MS_POUNCE', from: 21 }, { id: 'MS_PACK_FRENZY', from: 41 }] },
  stalker: { th: 'นักล่าเงา', en: 'Stalker',
    moves: [{ id: 'MS_HAMSTRING', from: 21 }, { id: 'MS_FLURRY', from: 41 }] },
  archer: { th: 'พลธนู', en: 'Archer',
    moves: [{ id: 'MS_AIMED_SHOT', from: 11, fill: true }, { id: 'MS_PIERCE_SHOT', from: 41 }],
    tele: { moves: [{ id: 'MS_REAR_VOLLEY', from: 21 }], every: 12, first: 6 } },
  caster: { th: 'จอมเวท', en: 'Caster',
    moves: [{ id: 'MS_HEX_BOLT', from: 21 }],
    tele: { moves: [{ id: '$own', from: 21 }, { id: 'MS_WASTING_STORM', from: 41 }], every: 11, first: 6 } },
  support: { th: 'หมอผีหนุน', en: 'Support',
    moves: [{ id: 'MS_WARD_SIGIL', from: 21 }, { id: 'MS_WARDING_CHANT', from: 41 }] },
  shield: { th: 'ผู้ถือโล่', en: 'Shield-bearer',
    moves: [{ id: 'MS_HOLD_LINE', from: 21 }],
    tele: { moves: [{ id: 'MS_STUN_SLAM', from: 41 }], every: 13, first: 9 } },
};

/** which family each regular tower foe belongs to (every non-boss, non-chief foe of an encounter; tests check it) */
export const MOB_FAMILY_OF: Record<string, string> = {
  E_TUSK_BOAR: 'brute',
  E_HOLLOW_SQUIRE: 'footman', E_GHOUL: 'footman',
  E_THORN_BEAST: 'beast', E_BRIAR_WOLF: 'beast', E_GRAY_WOLF: 'beast', E_HELLHOUND: 'beast',
  E_SHADE_WOLF: 'stalker', E_IMP: 'stalker',
  E_GRAVE_ARCHER: 'archer', E_CRYPT_ARCHER: 'archer', E_WILD_HUNTER: 'archer',
  E_SPORE_SHAMAN: 'caster', E_ASH_CULTIST: 'caster',
  E_MOSS_DRUID: 'support', E_MOON_ACOLYTE: 'support', E_MOON_HOWLER: 'support',
  E_BONE_GUARD: 'shield', E_THORN_SENTINEL: 'shield', E_ASH_GUARD: 'shield',
};
/** the area move a caster already has, which '$own' stands for in its rhythm (it was cast without warning before) */
export const OWN_AREA: Record<string, string> = { E_SPORE_SHAMAN: 'E_SPORE_CLOUD', E_ASH_CULTIST: 'E_CINDER_RAIN' };

/** what a regular foe fights with on a tower floor: its skill list, its telegraphed rhythm and the cooldown scale */
export interface MobKit {
  skills: string[];
  /** new family moves that start with part of their cooldown spent */
  fresh: string[];
  pattern?: { skill: string; every: number; first: number; cycle?: string[] };
  /** cooldown scale by skill id (core/mobs.ts MOB_STEPS): the new family moves always, the foe's own from floor 41 */
  cdMul: Record<string, number>;
}

/**
 * The kit of foe `defId` (its own skills `own`) standing in `slot` on tower floor `floor`; undefined while the family
 * has nothing new to give on that floor (the foe then fights exactly as it always did).
 */
export function mobKit(defId: string, own: readonly string[], floor: number, slot: number): MobKit | undefined {
  const fam = MOB_FAMILY_OF[defId] ? MOB_FAMILIES[MOB_FAMILY_OF[defId]] : undefined;
  if (!fam || !MOB_DEEP.on) return undefined;
  const open = (m: MobMove) => floor >= m.from && (!m.fill || own.length === 0);
  const step = [...MOB_STEPS].reverse().find(x => floor >= x.from) ?? MOB_STEPS[0];
  const moves = fam.moves.filter(open).map(m => m.id);
  const tele = fam.tele?.moves.filter(open).map(m => (m.id === '$own' ? OWN_AREA[defId] : m.id)).filter((x): x is string => !!x);
  if (!moves.length && !tele?.length) return undefined;
  const rhythm = tele?.length ? { skill: tele[0], every: fam.tele!.every * step.tele, first: fam.tele!.first + slot * MOB_STAGGER,
    ...(tele.length > 1 ? { cycle: tele } : {}) } : undefined;
  const skills = [...own.filter(id => !tele?.includes(id)), ...moves];
  return { skills, fresh: moves, pattern: rhythm, cdMul: Object.fromEntries(skills.filter(id => step.all || moves.includes(id)).map(id => [id, step.cd])) };
}

// ---------------------------------------------------------------- the moves
type Skill = Omit<SkillDef, 'id' | 'name'>;
const phys = (coef: number, more: Partial<Extract<Effect, { kind: 'damage' }>> = {}): Effect => ({ kind: 'damage', coef, type: 'physical', ...more });
const mag = (coef: number, more: Partial<Extract<Effect, { kind: 'damage' }>> = {}): Effect => ({ kind: 'damage', coef, type: 'magic', ...more });
const st = (status: Extract<Effect, { kind: 'status' }>['status'], turns: number, more: Partial<Extract<Effect, { kind: 'status' }>> = {}): Effect => ({ kind: 'status', status, turns, ...more });

/** [id, 'Thai|English', definition]: Thai names go to scenes/barks.ts SKILL_TH through MOB_SKILL_TH */
const DEFS: [string, string, Skill][] = [
  // brute: a telegraphed stomp that stuns everyone close for a moment, and a charge into the back line a shield-bearer can stop
  ['MS_QUAKE_STOMP', 'กระทืบพื้นสะท้าน|Quake Stomp', { target: 'enemy_around', radius: 85, cooldown: 0, anim: 'power', fx: 'heavy', anyRange: true, tele: 1.3, pose: 'stomp',
    effects: [phys(1.05), st('stun', 0.34), { kind: 'push', px: 16 }] }],
  ['MS_TRAMPLE', 'วิ่งบดแนวหลัง|Trampling Rush', { target: 'enemy_back', cooldown: 4, windup: 0.5, anim: 'leap', fx: 'heavy', leapTo: true, lane: { blocked: 0.4, reel: 2 },
    effects: [phys(1.7), st('slow', 2)] }],
  // footman: a shield bash that saps the attack of whoever it hits, and a sweep along the front row
  ['MS_SHIELD_BASH', 'โล่กระแทกหน้า|Shield Bash', { target: 'enemy_front', cooldown: 3.5, windup: 0.5, anim: 'attack', fx: 'slash',
    effects: [phys(1.15), st('weaken', 2)] }],
  ['MS_FRONT_SWEEP', 'กวาดดาบแถวหน้า|Front-Row Sweep', { target: 'enemy_row_front', cooldown: 0, anim: 'attack', fx: 'slash', anyRange: true, tele: 1.2,
    effects: [phys(0.85), st('slow', 1.5)] }],
  // beast: a pounce on the back line that leaves a bleeding wound, and a pack frenzy that grows with every packmate alive
  ['MS_POUNCE', 'กระโจนตะปบเลือดซิบ|Ripping Pounce', { target: 'enemy_back', cooldown: 4, windup: 0.45, anim: 'leap', fx: 'bite', leapTo: true,
    effects: [phys(1.25), st('poison', 3, { stacks: 1 })] }],
  ['MS_PACK_FRENZY', 'ฝูงกระหายเลือด|Pack Frenzy', { target: 'self', cooldown: 6, windup: 0.5, anim: 'cast', fx: 'rune',
    effects: [{ kind: 'rally', per: 0.06, max: 0.3, turns: 4 }] }],
  // stalker: hamstrings whoever is weakest, then rakes them over and over
  ['MS_HAMSTRING', 'ตัดเอ็นเหยื่อ|Hamstring', { target: 'enemy_any_lowest', cooldown: 3.5, windup: 0.4, anim: 'leap', fx: 'bite', leapTo: true,
    effects: [phys(1.15, { execute: 0.5 }), st('slow', 2)] }],
  ['MS_FLURRY', 'พายุกรงเล็บเงา|Claw Flurry', { target: 'enemy_any_lowest', cooldown: 5, windup: 0.45, anim: 'combo', fx: 'slash', leapTo: true,
    effects: [phys(0.5, { hits: 3 }), st('blind', 1, { chance: 0.5 })] }],
  // archer: an aimed shot (for the ones with no move of their own), a volley across the back row and a mail-piercing arrow
  ['MS_AIMED_SHOT', 'เล็งยิงจุดตาย|Aimed Shot', { target: 'enemy_any_lowest', cooldown: 4, windup: 0.6, anim: 'power', fx: 'arrow',
    effects: [phys(1.5)] }],
  ['MS_REAR_VOLLEY', 'ห่าธนูกวาดหลัง|Rear Volley', { target: 'enemy_row_back', cooldown: 0, anim: 'power', fx: 'arrow', anyRange: true, tele: 1.3,
    effects: [phys(0.75), st('slow', 1)] }],
  ['MS_PIERCE_SHOT', 'ศรทะลวงเกราะ|Mail-Piercer', { target: 'enemy_back', cooldown: 4.5, windup: 0.55, anim: 'power', fx: 'arrow',
    effects: [phys(1.35, { ignoreArmor: 0.5 }), st('sunder', 2)] }],
  // caster: a hex that curses the weakest, and a storm over the whole team (its own cloud / rain is the first beat of the rhythm)
  ['MS_HEX_BOLT', 'เวทสาปแช่ง|Hex Bolt', { target: 'enemy_any_lowest', cooldown: 4, windup: 0.55, anim: 'cast', fx: 'dark', anyRange: true,
    effects: [mag(1.45), st('curse', 3)] }],
  ['MS_WASTING_STORM', 'พายุเวทกัดกร่อน|Wasting Storm', { target: 'enemy_all', cooldown: 0, anim: 'cast', fx: 'rune', anyRange: true, tele: 1.8, pose: 'roar',
    effects: [mag(0.6), st('weaken', 2), st('stun', 0.34, { chance: 0.25 })] }],
  // support: a ward on the hurt ally, and a chant that shields and strengthens the whole line
  ['MS_WARD_SIGIL', 'ตราผนึกคุ้มกัน|Ward Sigil', { target: 'ally_lowest', cooldown: 4, windup: 0.5, anim: 'cast', fx: 'shield', when: 'ally_hurt',
    effects: [{ kind: 'barrier', pctMaxHp: 0.16 }] }],
  ['MS_WARDING_CHANT', 'บทสวดคุ้มฝูง|Warding Chant', { target: 'ally_all', cooldown: 8, windup: 0.55, anim: 'cast', fx: 'holy',
    effects: [{ kind: 'barrier', pctMaxHp: 0.08 }, { kind: 'buff', buff: 'atk', pct: 0.12, turns: 2 }] }],
  // shield-bearer: holds the line (draws the knights' blows, guards itself) and slams its shield to stun, with a warning
  ['MS_HOLD_LINE', 'ตั้งแนวขวาง|Hold the Line', { target: 'self', cooldown: 6, windup: 0.5, anim: 'guard', fx: 'shield',
    effects: [{ kind: 'taunt', radius: 150 }, { kind: 'barrier', pctMaxHp: 0.06 }] }],
  ['MS_STUN_SLAM', 'โล่ทุบมึน|Stunning Slam', { target: 'enemy_front', cooldown: 0, anim: 'power', fx: 'heavy', tele: 1.1,
    effects: [phys(1.0), st('stun', 0.34), st('sunder', 2)] }],
];

export const MOB_SKILLS: Record<string, SkillDef> = {};
export const MOB_SKILL_TH: Record<string, string> = {};
for (const [id, name, s] of DEFS) {
  const [th, en] = name.split('|');
  MOB_SKILLS[id] = { id, name: en, ...s };
  MOB_SKILL_TH[id] = th;
}
