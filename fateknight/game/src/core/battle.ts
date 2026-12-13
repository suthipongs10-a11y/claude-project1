/**
 * Real-time auto battle engine (replaces the GDD ch.11 turn-based baseline at the owner's request).
 *
 * Deterministic: a fixed 60 Hz tick + seeded RNG, iteration in stable unit order, and a plain-JSON
 * state. The presentation feeds elapsed time (it may slow time for hit-stop / ultimates) and
 * consumes events; it never mutates battle state. Same seed + same ticks => same fight.
 */
import { ENEMIES, SKILLS, CLASSES, MINIONS, isBigBoss, type BuffId, type EncounterDef, type SkillDef, type StatusId, type Effect, type StatKey, type LegendId } from './data';
import { derive, type KnightInstance } from './knight';
import { skillVariants, scaleDef, lvMul } from './skilltree';
import { Rng, seedState, type RngState } from './rng';
import { bossDepth, chiefMul, CROWD, depthScale, retinueFor, wardFor, type Ward } from './depth';
import { mobKit, MOB_OPEN } from './mobs';

export const DT = 1 / 60;
export const FIGHT_LIMIT = 150; // seconds
const RAGE_START = 45;
export const COOLDOWN_SEC = 3.2; // per GDD "round" of cooldown
export const STATUS_SEC = 3; // per GDD "round" of status duration
/** Playtest tuning knobs on top of GDD appendix C baselines. */
/** wind-up of every ultimate (seconds): the scene times summons to land exactly then */
export const ULT_WINDUP = 0.95;
export const TUNE = { hpScale: 2.4, enemyHp: 2.3, enemyAtk: 1.8, bossHp: 3.3, bossAtk: 1.7 };
/**
 * Control against bosses (GDD ch.12-13, reference P05 Break Gauge). Bosses are never stun-locked or
 * silenced; instead every control effect fills their break meter by a fixed amount, and silence / fear
 * also hold the next telegraphed move back a little. A full meter breaks the boss: the wind-up is lost,
 * it reels for `sec`, takes `dmgTaken` more damage meanwhile, and its rhythm slips by the same time.
 * After a break the meter stays locked for `lock` more seconds, so control can never chain breaks.
 */
export const BREAK = {
  sec: 2.5, lock: 6, dmgTaken: 0.2,
  /** control landing on a boss while it winds up a telegraphed move counts this much more */
  castMul: 2,
  /** a control skill that is ready is saved while the boss's next telegraph is this close */
  saveFor: 3,
  /** most seconds silence / fear can hold one telegraphed move back */
  holdMax: 2, hold: 1,
  gain: { stun: 45, silence: 35, fear: 35, slow: 10, blind: 12, weaken: 10, sunder: 8, pull: 35 } as Partial<Record<StatusId | 'pull', number>>,
};
/** stone form (Effect 'stone'): blows on the stone fill the break meter by their damage before the stone's
 *  reduction: `crack` of max HP fills it whole (control still adds its usual BREAK.gain) */
export const STONE = { crack: 0.13 };
/** twin link (EnemyDef.twin): the surviving twin's attack up, its duration, the share of max HP it heals,
 *  and how much faster its telegraphed rhythm runs. Left alone it grieves: every telegraphed move it makes
 *  afterwards adds `ramp` more attack (up to `max`) and renews the rage, so a twin left standing long
 *  snowballs while a pair brought down together barely feels the link */
export const TWIN = { atk: 0.5, sec: 9, heal: 0.2, hasten: 0.5, ramp: 0.45, max: 2 };
/**
 * Fairness of boss kits (knights die for good, docs/BOSS_SKILL_RESEARCH_TH.md section 5):
 *   max     a boss's stun / fear never holds a knight longer than this many seconds
 *   immune  after a boss's stun / fear lands, the knight shrugs off the next ones for its length + this many
 *           seconds (no stun-lock, whatever the rotation or a second boss does)
 *   hitCap  one boss blow never takes more than this share of the max HP of the floor's reference back-liner
 *           (refHp: a level = floor Common bow knight with average rolls, about the frailest build), or of the knight's own max HP if
 *           that is more (before guard and barrier): no single move fells a healthy knight of the floor's level.
 *           A knight far below the floor's level can still be felled in one blow, as the power bar warns
 *   tele    wind-up of a telegraphed boss move that names no `tele` of its own
 *   radius  reach of an `enemy_around` move that names no `radius`
 */
export const BOSS_CC = { max: 1.2, immune: 4, hitCap: 0.5, tele: 1.1, radius: 95 };
/**
 * Rules of every fight with knights on both sides (BattleState.mirror: the lane arena, the iso duel and the King's
 * Tournament, the brawl, the guild battle, camp sparring). docs/BALANCE_RULES_TH.md states them for players;
 * docs/BALANCE_AUDIT_TH.md "หลังแก้" has the measurements behind every number.
 *   margin    time-out: knights' HP shares closer than this are a near-tie, decided by the damage each side dealt
 *             (barriers and minions included); only equal damage too goes to the defender
 *   sd        sudden death (ศึกตัดสิน): from the rage start, one step every 10 s. Each step cuts armour and resist by
 *             `def` and healing, life steal, regeneration and barrier gained by `heal` of their full value (to zero),
 *             and every barrier standing loses `heal` of what it holds. A long fight ends with a knock-out
 *   startBarrier  the barrier a knight starts a PvP fight with is at most this share of its max HP
 *   cc        diminishing returns on hard control (stun, stagger, silence, fear) between knights: each control landing on
 *             the same unit within `window` s of the last lasts `steps[n]` of its time; past the last step the unit
 *             shrugs off control until `window` s pass with none landing
 */
export const PVP_RULES = {
  margin: 0.02,
  sd: { def: 0.3, heal: 0.3 },
  startBarrier: 0.1,
  cc: { window: 6, steps: [1, 0.5, 0.25] as number[] },
  /** seconds between one knight's ultimates at the least (a full gauge waits): at the top end gauges refilled every
   *  3-5 s, so the ultimates' barriers, creatures and legends came without pause */
  ultGap: 8,
  /** life steal and skill drain lose this share of their value per sudden-death step (healing loses `sd.heal`): a
   *  drainer keeps feeding on blows for longer, but drains nothing once the steps are past 1 / drain */
  sdDrain: 0.15,
  /** a crystal shell (Crystal Knight) grows at most once every this many seconds on one unit (crits come in bursts) */
  crystalGap: 3,
  /** poison stacks (3 everywhere else): venom keeps building in a long duel */
  poisonStacks: 5,
  /** creatures called in a PvP fight: max HP and attack scale at Lv.100 (the tower and quests keep 1); a summoner
   *  at Lv.8 or lower calls them at `lo` of both, straight between by its level */
  creature: { hp: 0.7, atk: 0.7, lo: 0.9 },
  /** healing and barriers from skills in a PvP fight are worth this share (life steal, regeneration and start
   *  barriers are not skills); a healer at Lv.8 or lower heals at `healLo`, straight to `heal` at Lv.100 (thin
   *  low-level bodies die before a cut heal matters) */
  mend: { heal: 0.8, barrier: 0.6, healLo: 1.15 },
  /** an area blow that catches several knights: each one takes `per` less for every other knight caught, never less
   *  than `min` of the blow (creatures caught do not count) */
  area: { per: 0.2, min: 0.4 },
  /** a knight's blows and ailments are sized by the stronger of its physical and magic attack (armour or resist
   *  still by the blow's own type): kits that strike with the attack their stats do not raise (Raven, Mist) */
  strongHand: true,
  /** the max HP a knight carries beyond its own body (gear, Fate, synergy, research: everything in its bonus) counts
   *  at `lo` of its value at Lv.8 or lower, rising straight to `hi` at Lv.100 (PVP_TUNE_LV): at low levels a
   *  heavy-armour set nearly doubles a thin body, while attack gear adds a tenth */
  gearHp: { lo: 0.5, hi: 1 },
  /** a back-liner (a knight that does not fight in melee) whose team starts with a melee knight in it: its magic
   *  blows deal this share less (spells cast from behind a wall of blades; a team of back-liners alone keeps them) */
  cover: 0.3,
  /** a reflect buff (กระจกสะท้อน) bounces back at most this share of its holder's max HP per hit (the tower: 10%) */
  reflectCap: 0.05,
  /** life steal a knight carries (gear, Fate, synergy: its bonus, not its skills' drain) counts at `lo` of its value
   *  at Lv.8 or lower, rising straight to `hi` at Lv.100 (then CAPS.lifesteal) */
  lsLv: { lo: 0.4, hi: 1 },
  /** the lane's rage in PvP: damage +`step` every 10 s from 45 s, up to +`max` (the tower: +10% up to +50%) */
  rage: { step: 0.2, max: 1 },
  /** an energy boon that overfills an ally's ultimate gauge: each point that does not fit becomes a barrier of this
   *  share of the ally's max HP (then PVP_RULES.mend.barrier): at the top end gauges are full most of the time */
  spill: 0.002,
  /** guild battle: a boon for the whole team (ally_all: heals, shields, hastes, buffs, a legend's moonlight) reaches the
   *  caster's own squad of five, not every knight of the guild (three healers had each healed fifteen) */
  squadBoons: true,
  /** the PvP clock by level: the rage (`rage`) and the sudden death (`sd`) start this many seconds sooner in a fight of
   *  Lv.100 knights, straight from none at Lv.8 by the fight's mean knight level (top-end fights ran 45-48 s, and the
   *  server re-runs every fight on one core) */
  pull: { rage: 25, sd: 0 },
  /** the PvP tempo by level: every knight's max HP is cut by `hp` of itself in a fight of Lv.100 knights (straight from
   *  none at Lv.8 by the fight's mean knight level); skill barriers and regeneration are sized as before the cut
   *  (`keep`), so only blows and heals land relatively harder: the same fight, shorter */
  tempo: { hp: 0.2, keep: true },
  /** the most armour / resist penetration a blow can have in PvP (the tower and quests: 0.8); with `penFront`, only
   *  on a front-liner (a knight that taunts), every other target keeps 0.8 */
  penCap: 0.5,
  penFront: true,
  /** a front-liner's (a knight that taunts) resist in PvP: worth 1 + `res` of itself, and counted up to CAPS.def +
   *  `cap` instead of CAPS.def */
  ward: { res: 0, cap: 0 },
  /** a phalanx (ขบวนโล่): in a team that starts with at least `min` front-liners, each front-liner (every knight when
   *  `all`) deals `lane` (the iso field: `field`) more damage for each front-liner from the `min`-th on (5
   *  front-liners, min 3: 3 x that) */
  wall: { lane: 0, field: 0, min: 3, all: false },
  /** a front-liner's blows: `per` more damage for each point of its armour + resist as counted (each up to CAPS.def),
   *  per 500 points (both at the cap: + per) */
  bulk: 0,
  /** a front-liner's blows: `per` more damage every 10 s of the fight, at most `max` */
  grind: { per: 0, max: 0 },
  /** round 7, front-liners (knights that taunt) of a team that starts with at least `min` of them (0 = off):
   *  `firm`: an enemy taunt does not drag them, they do not seek out taunting foes and a lane charge of theirs is not
   *  blocked (the assassin counter's taunting tank had drawn every blow into its barrier); with `pets`, a creature's
   *  taunt neither (the mage counter's taunting dolls soaked a third of their blows); with `seek`, they also stop
   *  preferring a taunting foe when they choose whom to fight (without it only a taunt's pull is shrugged off);
   *  `field`: in the iso field modes too (else the lane only) */
  firm: { min: 3, pets: true, seek: true, field: false },
  /** round 8: on the iso field (where `firm` is off) the same front-liners shrug off a creature's taunt (`field`: the mage
   *  counter's taunting dolls had soaked a third of the tanky team's blows in the duel) */
  petFree: { field: true },
  /** round 8, the huddled shield wall (ขบวนโล่กันเวท): those front-liners take `lane` (the iso field: `field`) less from a
   *  magic area blow that catches more than one knight (bunched on the open field they ate every spell together) */
  huddle: { lane: 0, field: 0.3, min: 3 },
  /** `smash`: their blows hit a barrier `lane` (the iso field: `field`) harder (only what the barrier soaks: the HP
   *  behind it takes the blow as it was) */
  smash: { lane: 2, field: 0, min: 3 },
  /** `aim`: their physical blows meet at most `evade` of the target's dodge and land at least `hit` of the time
   *  before dodge (the plain roll: 0.92 + 0.005 per point of DEX over the target's AGI, 0.6-1) */
  aim: { evade: 0.2, hit: 0, min: 3 },
  /** round 8, the unguarded back line (แนวหลังไร้คนคุ้มกัน): in a team with no melee knight at all, every knight that is
   *  not a damage dealer (role DPS) — healers, controllers, summoners — casts its magic blows `lo` weaker and its skill heals
   *  `lo` x `heal` weaker at Lv.8 or lower, less and less up to none at Lv.`to` (the early mage + healer cores had won
   *  95-99% of their duels: their thick healers and controllers struck as hard as the mages and nothing could reach them) */
  unguarded: { lo: 0.6, heal: 1, to: 30 },
};
/** the share a PvP skill heal of `u` is worth (PVP_RULES.mend, by the healer's level) */
const mendHeal = (u: Unit) => { const M = PVP_RULES.mend; return M.healLo + (M.heal - M.healLo) * (u.lvX ?? 1); };
/** the attack a unit's blow of `type` is sized by (PVP_RULES.strongHand in PvP for knights) */
const atkFor = (s: BattleState, u: Unit, type: 'physical' | 'magic') =>
  s.dealt && PVP_RULES.strongHand && u.knightUuid && !u.minion ? Math.max(u.patk, u.matk) : type === 'physical' ? u.patk : u.matk;
/**
 * PvP caps (applyPvpRules; the tower and quests have none, their numbers stay as they were). `def`: the most armour /
 * resist a blow is reduced by, before penetration and sunder: 100 / (100 + 250) = at least 28.6% of every blow gets
 * through (the top tanks had ~600, 14%). The rest sit above what any build reaches today (docs/BALANCE_RULES_TH.md,
 * tests/pvpRules.test.ts), so they only guard against future stacking: dodge chance, life steal, regeneration per
 * second (gear / Fate / synergy and skill buffs together), melee reflect. `critDmg`: the critical-hit damage a knight's
 * gear, Fate and synergy add (a crit deals 150% + this); top-end damage gear reached +140%, where a crit tripled a blow.
 */
export const CAPS = { def: 250, evade: 0.45, lifesteal: 0.35, regen: 0.05, thorns: 0.4, critDmg: 1 };
/**
 * PvP heft (น้ำหนักเกราะ): armour (against a physical blow) or resist (against a magic one) beyond CAPS.def no longer cuts
 * the blow, but it blunts a critical hit: the crit's bonus over a plain hit is `(defence - CAPS.def) / per` smaller,
 * at most `max`. Only top-end heavy armour gets there (Lv.100 tanks 700-1,100 armour, healers ~1,000 resist; Lv.30
 * tanks ~260), where damage gear's crit damage (+140%) had made HP and armour gear worth little.
 */
export const HEFT = { per: 1000, max: 0.5 };
/**
 * PvP archetype tools (docs/BALANCE_RULES_TH.md "เครื่องมือของแต่ละสาย"), given by family in applyPvpRules:
 * assassin family: never taunted or blocked, hunts the enemy back line (lowest HP share), shadow-dives beside its
 *   prey once from `diveAt` s, blows +`execute` on a foe under `below` HP and +`barrier` while the foe holds a barrier;
 * ranged family (archers): blows from beyond `farDist` +`far`; in the lane they step back from a melee foe within
 *   `step` (the iso field's back line already keeps its distance).
 */
/** a breaker that a taunt does not drag (ARCH.breaker.free); `by`: the taunting knight (a Tank's taunt still drags
 *  it when ARCH.breaker.tank) */
export const untaunted = (u: Unit, by?: Unit, drag = false) => (!!u.firmPets && !!by?.minion) || (!!u.firm && (drag || PVP_RULES.firm.seek) && (PVP_RULES.firm.pets || !by?.minion)) || u.arch === 'breaker' && ARCH.breaker.free && !(by && ARCH.breaker.tank && CLASSES[by.defId]?.role === 'Tank' && !by.minion);
export const ARCH = {
  assassin: { diveAt: 1.5, execute: 0.3, below: 0.4, barrier: 0.5, hp: 0.3 },
  /** `pin`: a blow on an enemy melee knight within `pinDist` slows it (status slow, `pin` turns), once every `pinGap` s;
   *  `hpFloor`: an archer's max HP is raised to at least this share of the fight's mean knight max HP (the thin bodies of
   *  low levels, where gear and Fate add little HP) */
  ranged: { far: 0, farDist: 110, step: 70, pin: 0.5, pinDist: 130, pinGap: 5, hpFloor: 1 },
  /** melee damage dealers (role DPS / Hybrid, not assassins): blows ignore `guard` of a damage-reduction buff and hit a
   *  barrier `barrier` harder; a taunt does not drag them (`free`; when `tank`, a Tank-role knight's taunt still does)
   *  and they do not seek out taunting foes; `hp` max HP added */
  breaker: { guard: 0, barrier: 0.3, hp: 0.3, free: true, tank: false },
  /** every damage dealer (role DPS): for `sec` s after its ultimate starts, its blows ignore `pen` more armour / resist */
  opening: { sec: 4, pen: 0.3 },
  /** every back-liner (a knight that does not fight in melee): the first blow an enemy melee knight lands on it, and
   *  then at most one every `gap` s, sets off its repel (ผลักถอย): each enemy melee knight within `radius` is thrown back
   *  (`knock`), chilled for `chill` s (slowed, PvP spell-rider frost) and, when `freeze` > 0, frozen that long (hard
   *  control: the PvP diminishing returns count it); the back-liner gains a barrier of `barrier` of its max HP.
   *  `hpFloor`: in a team with no front-liner (no knight that taunts) every back-liner's max HP is raised to at least
   *  this share of the fight's mean knight max HP */
  repel: { gap: 8, radius: 70, knock: 250, chill: 2, freeze: 0, barrier: 0.08, hpFloor: 0.6 },
};
/**
 * PvP spell riders by family (docs/BALANCE_RULES_TH.md "เครื่องมือสายเวท"): a knight of the family that lands a skill's
 * magic blow (not its basic attack) adds its family's rider on the target.
 *   elemental  frost: a chill stack (slows like slow); the `stacks`-th freezes the target for `freeze` s (hard
 *              control, so the PvP diminishing returns apply) and clears the chill
 *   arcane     shield-break: the blow hits a barrier `bonus` harder and burns away `burn` of what is left of it
 *   cosmic     slow for `slow` turns
 *   holy       a stun of `stun` turns
 */
export const SPELL_RIDER = {
  elemental: { chill: 4 / 3, stacks: 3, freeze: 1.2 },
  arcane: { bonus: 0.4, burn: 0.3 },
  cosmic: { slow: 0.5 },
  holy: { stun: 0.15 },
};
export type RiderId = keyof typeof SPELL_RIDER;
/**
 * PvP per-class fine tuning (applyPvpRules): a share added to (or, when negative, taken from) max HP, attack (physical
 * and magic) and WIS (heals, shields) together, in PvP only: `[at Lv.8 or lower, at Lv.100]`, straight between the two
 * by the knight's level (`PVP_TUNE_LV`). Fitted on the mixed field of scripts/auditCoverage.ts at the now / mid / max
 * stages inside ±25% (docs/BALANCE_AUDIT_TH.md "รอบ 4", scripts/auditFit.ts), then each class's share shrunk as far as
 * it could go (to 60%) while its win rate stayed within 4.5 points of even: fewer classes lean on the table. Shown on the
 * knight guide. A class not listed has no tuning.
 */
export const PVP_TUNE: Record<string, [lo: number, hi: number]> = {
  K001: [0.06, 0.02], K002: [-0.08, -0.17], K003: [-0.01, -0.25], K004: [0, 0.19], K005: [-0.1, -0.25], K006: [0.11, 0.01], K007: [-0.07, -0.17], K008: [-0.1, -0.25],
  K009: [-0.02, -0.25], K010: [0.02, -0.02], K011: [-0.11, -0.24], K012: [0.14, -0.08], K013: [-0.05, 0.1], K014: [-0.09, 0.04], K015: [-0.06, -0.15], K016: [-0.12, -0.25],
  K017: [0.03, -0.25], K018: [0.14, -0.25], K019: [0.03, -0.25], K020: [0.25, 0.25], K021: [0.07, 0.01], K022: [0.09, -0.17], K023: [0.04, -0.04], K024: [-0.25, -0.25],
  K025: [-0.25, -0.25], K026: [-0.11, -0.24], K027: [0.01, -0.05], K028: [-0.25, -0.25], K029: [0.02, -0.13], K030: [0.19, 0.18], K031: [-0.05, -0.25], K032: [0.01, -0.05],
  K033: [0.17, -0.07], K034: [-0.25, -0.25], K035: [-0.18, -0.2], K036: [-0.01, -0.11], K037: [-0.12, -0.25], K038: [0.09, -0.09], K039: [-0.06, -0.16], K040: [-0.2, -0.25],
  K041: [0, 0.01], K042: [0.04, -0.03], K043: [-0.06, -0.14], K044: [0.02, -0.05], K045: [-0.01, 0.02], K046: [-0.15, -0.13], K047: [-0.02, -0.2], K048: [-0.01, -0.15],
  K049: [0.1, 0.12], K050: [0.01, -0.02], K051: [0, 0.01], K052: [-0.01, -0.06], K053: [-0.15, -0.25], K054: [0.23, 0.25], K055: [-0.04, -0.04], K056: [0.19, -0.24],
  K057: [-0.25, -0.25], K058: [0, -0.01], K059: [-0.02, -0.25], K060: [0.11, 0.07], K061: [0.17, 0.25], K062: [-0.12, 0.07], K063: [0.19, 0.21], K064: [-0.01, -0.04],
  K065: [-0.09, -0.17], K066: [-0.2, -0.25], K067: [0.1, 0.11], K068: [0.08, 0.06], K069: [0.18, 0.22], K070: [0.09, 0.09], K071: [0.08, 0.02], K072: [0.05, 0.09],
  K073: [0.25, 0.25], K074: [-0.02, 0.01], K075: [0.07, 0.05], K076: [0.13, 0.24], K077: [0.01, 0.25], K078: [0.04, -0.04], K079: [0.15, 0.19], K080: [0.11, 0.25],
  K081: [0.05, 0.01], K082: [0.02, -0.07], K083: [-0.24, -0.17], K084: [-0.09, -0.03], K085: [0, 0.05], K086: [0.01, -0.05], K087: [0.23, 0.25], K088: [0.25, 0.25],
  K089: [0.12, 0.19], K090: [0.14, 0.17], K091: [-0.05, 0.15], K092: [0.01, -0.03], K093: [0.07, 0.04], K094: [0.25, 0.25], K095: [0.12, 0.09], K096: [-0.25, -0.17],
  K097: [0.01, 0.14], K098: [-0.01, -0.02], K099: [-0.11, -0.02], K100: [0.1, 0.08], K101: [0.25, 0.25], K102: [-0.1, -0.08], K103: [0.08, 0.04], K104: [-0.02, -0.1],
  K105: [0.25, 0.25], K106: [-0.17, -0.04], K107: [0.05, -0.02], K108: [-0.02, 0.05], K109: [0.07, 0.11], K110: [-0.04, -0.24], K111: [-0.11, -0.04], K112: [-0.06, -0.01],
  K113: [-0.02, -0.06], K114: [-0.17, -0.05], K115: [-0.08, 0], K116: [-0.12, -0.21], K117: [0.15, 0.2], K118: [-0.08, 0.06], K119: [0.06, 0.19], K120: [-0.17, -0.25],
  K121: [0, -0.1], K122: [0.2, 0.2], K123: [0.02, 0.11], K124: [0.03, 0.05], K125: [0.18, 0.25], K126: [0.04, 0.14], K127: [0.23, 0.23], K129: [0.14, 0.25],
  K130: [-0.05, -0.08], K131: [0.2, 0.21], K132: [0.25, 0.25], K133: [-0.02, -0.06], K134: [-0.11, 0.1], K135: [0.15, 0.07], K136: [0.04, 0.25], K137: [0.02, 0.23],
  K138: [-0.02, -0.07], K139: [-0.25, -0.02], K140: [0.1, -0.07], K141: [0.06, -0.01], K142: [-0.1, -0.21], K143: [-0.08, -0.11], K144: [0.25, 0.25], K145: [0.12, 0.02],
  K146: [0.23, 0.25], K147: [-0.02, -0.07], K148: [-0.14, 0.01], K149: [-0.04, -0.1], K150: [0.17, 0.09], K151: [-0.03, -0.02], K152: [0.12, 0.19], K153: [0.23, 0.25],
  K154: [-0.08, -0.1], K155: [-0.15, -0.11], K156: [-0.15, -0.15], K157: [0.03, 0], K158: [-0.1, -0.12], K159: [0.07, -0.05], K160: [-0.08, 0.15], K161: [0.02, 0.08],
  K162: [-0.01, -0.02], K163: [-0.13, -0.16], K164: [-0.25, -0.25], K165: [-0.25, -0.25], K166: [-0.16, -0.03], K167: [-0.03, 0.02], K168: [0.18, 0.25], K169: [0.01, -0.08],
  K170: [-0.02, -0.01], K171: [0.16, 0.16], K172: [-0.04, -0.14], K173: [-0.13, -0.03], K174: [-0.1, -0.1], K175: [0.06, 0.25], K176: [0.16, 0.25], K177: [0.01, -0.04],
  K178: [-0.01, -0.03], K179: [0.25, 0.25], K180: [-0.13, -0.14],
};
/** a PvP kit edit: the effects of a skill (its skill-tree variant included) as they stand in PvP */
type KitEdit = (fx: Effect[]) => Effect[];
/** set a number field on every effect of `kind` (optionally only those matching `when`) */
const setFx = <K extends Effect['kind']>(kind: K, patch: Partial<Extract<Effect, { kind: K }>>, when: (e: Extract<Effect, { kind: K }>) => boolean = () => true): KitEdit =>
  fx => fx.map(e => (e.kind === kind && when(e as Extract<Effect, { kind: K }>) ? { ...e, ...patch } as Effect : e));
const both = (...fs: KitEdit[]): KitEdit => fx => fs.reduce((a, f) => f(a), fx);
/**
 * PvP kit fixes (docs/BALANCE_AUDIT_TH.md "รอบ 4"): skills of the classes the tuning table had pinned at its cap, changed
 * in PvP only (the tower and quests keep the skills as written; the skill page shows the written numbers). Weak kits
 * get the part of their skill that PvP blunted back; strong ones lose the part that let them carry any team.
 */
export const PVP_KIT: Record<string, Record<string, KitEdit>> = {
  // Raven Knight: a support whose damage is small; its marks and war cries are the kit
  K077: { SK_SCOUT_01: both(setFx('status', { turns: 3 }), setFx('buff', { pct: 0.2 })), SK_SCOUT_U: both(setFx('status', { turns: 3 }), setFx('buff', { pct: 0.22 })) },
  // Ghost Knight: blades and assassins ignore its taunt, so the veil itself must hold
  K101: { SK_PHANTOM_01: both(setFx('buff', { charges: 3 }, b => b.buff === 'phase'), setFx('buff', { pct: 0.35 }, b => b.buff === 'guard')) },
  // Hollow Knight: the shell it raises at its ultimate covers its team too
  K109: { SK_HOLLOW_U: fx => [...fx, { kind: 'barrier', pctMaxHp: 0.08, ofCaster: true }] },
  // Bard Knight: the marching song quickens and emboldens (energy is worth little when gauges are full)
  K168: { SK_BARD_01: fx => [...setFx('haste', { sec: 1 })(fx), { kind: 'buff', buff: 'atk', pct: 0.12, turns: 3 }] },
  // Infinity Knight: its return quickens the team more
  K179: { SK_INFINITY_U: setFx('haste', { sec: 2 }) },
  // Mirror Knight: the hall of mirrors shines weaker on the others than on the knight itself
  K018: { SK_MIRROR_U: setFx('buff', { pct: 0.15 }, b => b.buff === 'reflect') },
  // Serpent Knight: the bind slows and poisons; its stun on the whole enemy team is half as long, and (round 7) its
  // coil lays one poison stack instead of two (the strongest class of the mixed field at every stage)
  K096: { SK_COIL_U: setFx('status', { turns: 0.15 }, x => x.status === 'stun'), SK_COIL_01: setFx('status', { stacks: 1 }, x => x.status === 'poison') },
  // Nature Knight: a shorter root and a smaller bloom at its ultimate
  K057: { SK_ROOT_U: both(setFx('status', { turns: 0.25 }, x => x.status === 'stun'), setFx('heal', { coef: 0.6 }), setFx('buff', { pct: 0.01 }, b => b.buff === 'regen')) },
  // Crystal Knight: the fortress shell is thinner on the team
  K059: { SK_PRISM_U: both(setFx('barrier', { pctMaxHp: 0.07 }), setFx('buff', { pct: 0.03 }, b => b.buff === 'crystal')) },
};
/** PvP tuning by arena kind, added to PVP_TUNE: `[lane, field]` (the field: the iso duel / tournament, the brawl, the
 *  guild battle). Dive blades that leap at the weakest foe live in the lane and die on the open field */
export const PVP_MODE_TUNE: Record<string, [lane: number, field: number]> = { K157: [-0.05, 0.1], K176: [-0.08, 0.1] };
export const PVP_TUNE_LV = [8, 100] as const;
/**
 * PvP skill growth by class (docs/BALANCE_AUDIT_TH.md "รอบ 5"; the owner's idea: a weak class's skill grows more as it is
 * levelled up, a strong one's less). A class's skill and ultimate grow in two ways, its rarity (+5% skill power per
 * rarity step, Unit.mod.skill) and its skill level (core/skilltree.ts LV_STEP, +2.5% per level); in PvP that growth is
 * `1 + g` times as large (g = +0.5: half again; g = -0.5: half of it). Nothing else changes: the knight's HP, stats and
 * basic attack stay; a Common knight at skill level 1 has no growth to scale. The tower and quests keep growth as it is.
 */
export const PVP_SKILL_GROWTH: Record<string, number> = {
  // weak at the top end: the dark life-steal blades, the anti-heal kits, two healers, three summoners, the Ghost Knight
  // (round 7: the tanks of the tanky teams, +0.7 since round 5, are back to 0: PVP_RULES.firm / smash / aim instead)
  K041: 1, K042: 1, K043: 1, K044: 1, K050: 1,
  K065: 1, K049: 1, K106: 1, K087: 1,
  K037: 0.5, K038: 1,
  K111: 0.5, K113: 0.5, K114: 0.5, K116: 0.5,
  K101: 1,
  // strong: the burst blades whose openings carry their team, the balanced team's sword, the Mirror Knight
  K004: -1, K132: -1, K002: -0.5, K001: -1, K018: -1,
};
/** a class's PvP skill growth factor `g` (PVP_SKILL_GROWTH; 0 when it has none) */
export const pvpGrowthOf = (classId: string) => PVP_SKILL_GROWTH[classId] ?? 0;
/** a class's tuning share at a level (0 when it has none) */
export function pvpTuneAt(classId: string, level: number): number {
  const t = PVP_TUNE[classId];
  if (!t) return 0;
  const [a, b] = PVP_TUNE_LV, x = Math.max(0, Math.min(1, (level - a) / (b - a)));
  return t[0] + (t[1] - t[0]) * x;
}
/** the back line an assassin hunts: enemy knights behind the front (lane slots 2-4; on the field, ranged / healers) */
export function preyOf(s: BattleState, u: Unit, back: (e: Unit) => boolean): Unit | undefined {
  return enemyKnightsOf(s, u.side).filter(back).sort((a, b) => hpPct(a) - hpPct(b) || a.id.localeCompare(b.id))[0];
}
/** an assassin's shadow dive: once per PvP fight, beside its prey wherever it stands */
export function shadowDive(s: BattleState, u: Unit, t: Unit | undefined, ev: BattleEvent[]) {
  if (u.arch !== 'assassin' || u.dove || !t || s.time < ARCH.assassin.diveAt || has(u, 'stun') || has(u, 'stagger') || has(u, 'freeze')) return;
  u.dove = true;
  const [toX, toY] = geo.diveTo(u, t);
  ev.push({ t: 'dive', unit: u.id, target: t.id, fromX: u.x, fromY: u.y, toX, toY });
  u.x = toX; u.y = toY; u.target = t.id; u.spot = undefined; u.goal = undefined;
}
/** max HP in battle of the floor's reference back-liner (BOSS_CC.hitCap): K021 Common, growth C, rolls 1.0, level = floor */
export function refHp(floor: number): number {
  const rolls = { STR: 1, VIT: 1, DEF: 1, AGI: 1, INT: 1, WIS: 1, DEX: 1, LUK: 1 };
  const k: KnightInstance = { uuid: 'ref', classId: 'K021', name: '', rarity: 0, growth: 'C', rolls, level: Math.max(1, Math.min(100, floor)), xp: 0, life: 'healthy' };
  return Math.floor(derive(k).maxHp * TUNE.hpScale);
}

/** 'p' / 'e': the two sides of every lane and field fight; `f1`..`f7`: the other factions of a free-for-all (core/field/brawl.ts),
 *  where every side is hostile to every other. Allies are always units of the same side. */
export type Side = 'p' | 'e' | `f${number}`;
export interface Status { id: StatusId; time: number; stacks: number; power: number; tick: number;
  /** PvP only (BattleState.mirror): the side that laid it, credited with its damage (time-out tiebreak) */
  src?: Side }
/** a timed boon: guard = damage reduction share, atk = attack up share, ward = blocks the next `charges` debuffs */
export interface Buff { id: BuffId; time: number; pct: number; charges?: number }

export interface Action {
  skill: string;
  targets: string[];
  t: number;
  windup: number;
  total: number;
  resolved: boolean;
  pattern?: boolean;
  /** a hunting move (SkillDef.chain): blows still to come, and every foe it has struck so far */
  left?: number;
  struck?: string[];
}

export interface Unit {
  id: string;
  side: Side;
  slot: number;
  defId: string;
  name: string;
  sprite: string;
  knightUuid?: string;
  /** summon rarity 0..7 of a player knight; presentation only, never read by the simulation */
  rarity?: number;
  /** gear aura of a player knight; presentation only, never read by the simulation */
  gearFx?: GearFx;
  boss: boolean;
  melee: boolean;
  reach: number;
  /** half body width in world px (standing spots and spacing are sized from it) */
  bw: number;
  /** melee standing spot around the current target, and where the unit is heading */
  spot?: { of: string; k: number };
  goal?: [number, number];
  x: number; y: number; homeX: number; homeY: number; vx: number; face: 1 | -1; holding?: boolean;
  /** guardian-family knights draw enemy attention (front-line tanks) */
  taunt?: boolean;
  moving: boolean;
  maxHp: number; hp: number;
  patk: number; matk: number; armor: number; resist: number;
  speed: number; crit: number; dex: number; agi: number; wis: number;
  /** combat modifiers from gear / fate / legacy (players only; enemies keep defaults) */
  mod: { critDmg: number; evade: number; armorPen: number; heal: number; regen: number; cdr: number; energy: number; lifesteal: number; lowHpDmg: number; vengeance: number;
    /** item powers (optional: battles saved before they existed have none) */
    trueDmg?: number; tenacity?: number; thorns?: number; killHeal?: number;
    /** resist penetration (magic blows ignore this share of the target's resist, with armour penetration's 80% cap) */
    resPen?: number;
    /** dragon synergy: damage share vs bosses, burn damage share */
    bossDmg?: number; burnDmg?: number;
    /** rarity: skills and ultimates (not basic attacks) hit, heal and shield this much harder */
    skill?: number;
    /** awakening: the ultimate alone hits, heals and shields this much harder (on top of `skill`) */
    ult?: number };
  energy: number;
  cd: Record<string, number>;
  atkCd: number;
  basic: string;
  skills: string[];
  ultimate?: string;
  pattern?: { skill: string; every: number; first: number; next: number; cycle?: string[]; i: number; queue?: string;
    /** seconds silence / fear have already held the coming move back (capped by BREAK.holdMax) */
    held?: number };
  phases?: { at: number; skill: string; hasten: number; name: string; cycle?: string[]; enrage?: number; leech?: number;
    call?: { minion: string; n: number; hp: number; atk: number; sec: number } }[];
  /** enraged boss (EnemyDef.phases `enrage`): the attack share it gained, kept for the rest of the fight */
  enraged?: number;
  healer?: boolean;
  /** seconds this knight still shrugs off a boss's stun / fear (BOSS_CC.immune) */
  ccImm?: number;
  /** PvP control diminishing returns (PVP_RULES.cc): controls landed in the running window, seconds left of it.
   *  Set on every unit of a PvP fight when it is created (applyPvpRules); absent everywhere else */
  ccDr?: { n: number; t: number };
  /** a boss's largest blow on a knight (BOSS_CC.hitCap x refHp of its floor; set when the battle is created) */
  hitCap?: number;
  /** big boss ward (core/depth.ts wardFor, set by createBattle in a tower fight): magic resistance, damage reflect and
   *  the crowd rule; `seen` = when each attacker last hit it (battle time) */
  depthWard?: Ward & { seen: Record<string, number> };
  /** most minions this boss may have alive at once (its retinue rule, core/depth.ts retinueFor) */
  retCap?: number;
  /** drawing only: scale and tint of a floor chief's sprite (EnemyDef.look) */
  look?: { scale: number; tint?: number };
  statuses: Status[];
  /** boons (optional: battles saved before buffs existed have none) */
  buffs?: Buff[];
  /** boss break meter 0..100 (stagger skills and control fill it, see BREAK) */
  brk?: number;
  /** seconds until a broken boss's meter can fill again */
  brkLock?: number;
  /** twin link (EnemyDef.twin) */
  twin?: boolean;
  /** a twin whose other half has fallen: each of its telegraphed moves feeds its rage (TWIN.ramp) */
  grief?: boolean;
  /** an open blood contract (Effect 'pledge'): seconds left, the move it forces, the heal it pays out */
  pledge?: { time: number; penalty: string; heal: number };
  /** rebirth still to come (EnemyDef.rebirth): spent by the first fatal blow */
  rebirth?: { hp: number; sec: number; heal: number; skill: string; name: string };
  /** an egg (rebirth): seconds left, no actions, no movement; break it before it hatches into its heal and move */
  egg?: { time: number; heal: number; skill: string; name: string };
  /** a regular tower foe with a telegraphed move (core/mobs.ts): the stun / fear it lays is short and never chains on one knight,
   *  as a boss's is (BOSS_CC) */
  mobCc?: boolean;
  /** a regular tower foe's cooldown scale by skill id (core/mobs.ts MOB_STEPS): unset = 1 */
  cdMul?: Record<string, number>;
  /** burning aura (EnemyDef.aura): `t` = seconds to the next pulse */
  aura?: { radius: number; every: number; status: StatusId; turns: number; coef: number; t: number };
  /** skill-tree variants of this knight's skill / ultimate (core/skilltree.ts), keyed by the class skill id;
   *  resolved once when the battle is created so a saved fight replays the same */
  sv?: Record<string, SkillDef>;
  /** training dummy (skill previews, core/preview.ts): never acts or moves; no fight in the game has one */
  dummy?: boolean;
  /** foes pick this unit first by this much (world px of "nearness"; a taunt is 60). Quest wards
   *  (core/questBattle.ts) carry one; nothing else does */
  lure?: number;
  /** a temporary minion: who called it and how long it stays. Minions are not knights: they never
   *  count for a wipe, carry no knightUuid (no EXP / career / loot) and leave when the time runs out */
  minion?: { owner: string; time: number; ret?: boolean };
  /** a knight a legend (phoenix) brought back this fight: it cannot be brought back again */
  revived?: boolean;
  /** when this summoner's last legend came (battle time; CREATURE_RULES.legendGap) */
  legendAt?: number;
  /** PvP archetype (applyPvpRules, ARCH): assassins and archers get their tools; PvE units have none */
  arch?: 'assassin' | 'ranged' | 'breaker';
  /** PvP: role DPS (ARCH.opening) */
  dps?: boolean;
  /** PvP: the family spell rider (SPELL_RIDER) */
  rider?: RiderId;
  /** PvP: blows ignore more armour / resist until this battle time (ARCH.opening) */
  openUntil?: number;
  /** PvP: when this archer last pinned a foe (ARCH.ranged.pin) */
  pinAt?: number;
  /** PvP: when this unit's last ultimate started (PVP_RULES.ultGap) */
  ultAt?: number;
  /** PvP: when this unit's crystal shell last grew (PVP_RULES.crystalCd) */
  crystalAt?: number;
  /** PvP: a back-liner's repel (ARCH.repel): set on every back-liner, `at` = when it last went off */
  repel?: { at?: number };
  /** guild battle: the squad (a<j> / b<j>) a unit belongs to (core/field/guildwar.ts; PVP_RULES.squadBoons) */
  squad?: string;
  /** PvP: the knight's level as a share of the way from Lv.8 to Lv.100 (PVP_TUNE_LV), for the rules that go by level */
  lvX?: number;
  /** PvP: a back-liner behind a melee team-mate (PVP_RULES.cover) */
  covered?: boolean;
  /** PvP round 8: share its magic blows (and, times PVP_RULES.unguarded.heal, its skill heals) lose: a non-DPS knight of a
   *  team with no melee knight (PVP_RULES.unguarded) */
  alone?: number;
  /** PvP: a front-liner's resist rule (PVP_RULES.ward) applies */
  ward?: boolean;
  /** PvP: the damage share a front-liner's blows gain (PVP_RULES.wall, PVP_RULES.bulk), and whether it grinds (grind) */
  wall?: number;
  grind?: boolean;
  /** PvP round 7 front-liner rules (PVP_RULES.firm / smash / aim) that apply to this unit */
  firm?: boolean;
  /** PvP round 8: share an area magic blow loses on this front-liner (PVP_RULES.huddle) */
  huddle?: number;
  /** PvP round 8: only a creature's taunt is shrugged off (PVP_RULES.petFree, the iso field) */
  firmPets?: boolean;
  smash?: number;
  aim?: boolean;
  /** an assassin's shadow dive is spent (once per fight) */
  dove?: boolean;
  barrier: number;
  guardedBy?: string;
  guardTime: number;
  /** vigil (Sentinel): seconds until this unit can counter again */
  vigilCd?: number;
  target?: string;
  action?: Action;
  alive: boolean;
  deathsDoor: boolean;
  ddCharges: number;
  /** `taken`: HP lost to foes' hits, reflects, counters and damage over time (not self-costs). Presentation only
   *  (the floor-end summary card); never read by the simulation, and absent until the unit is first hurt */
  tally: { dmg: number; heal: number; kills: number; guarded: number; taken?: number };
}

export interface Projectile { id: number; src: string; tgt: string; skill: string; t: number; dur: number }

export interface BattleState {
  version: 2;
  rng: RngState;
  floor: number;
  time: number;
  units: Unit[];
  projectiles: Projectile[];
  nextPid: number;
  rage: number;
  phase: 'fight' | 'done';
  result?: 'win' | 'loss';
  /** knights on both sides (camp sparring, core/spar.ts): rage pushes both sides, not only the foe */
  mirror?: boolean;
  /** the time the current fight started (quest waves restart it, core/questBattle.ts): the rage and the
   *  time limit count from here. Unset = 0 (every other fight) */
  clock0?: number;
  /**
   * Player-vs-player arena fight (core/arena.ts): the 'p' side is the attacker, the 'e' side the defender's
   * knights. Ends when a side's knights are all down or at `limit` seconds of fight; then the side with the
   * larger share of its knights' max HP still standing wins, and an exact tie (both sides falling on the same
   * tick included) goes to the defender. `end`, `a` and `b` record how it ended (attacker / defender HP share).
   * Unset = every other fight, whose end check is untouched.
   */
  pvp?: { limit: number; end?: 'ko' | 'time'; a?: number; b?: number;
    /** a time-out within PVP_RULES.margin: decided by the damage dealt (`da` attacker, `db` defender), or `tie` when
     *  that was equal too (the defender keeps it). Unset on a knock-out or a clear HP lead */
    by?: 'dmg' | 'tie'; da?: number; db?: number };
  /** PvP (mirror) only: sudden death steps reached (PVP_RULES.sd), and the damage each side has dealt (HP and
   *  barrier, minions and damage over time included) for the time-out tiebreak */
  sd?: number;
  /** PvP: what the fight's setup changed that the scenes say at the first tick (gear HP cut, covered back-liners) */
  startEv?: BattleEvent[];
  dealt?: Partial<Record<Side, number>>;
  /** PvP: seconds the rage / the sudden death start sooner (PVP_RULES.pull, by the fight's mean knight level) */
  ragePull?: number;
  sdPull?: number;
  /** PvP tempo (PVP_RULES.tempo): skill barriers and regeneration are this many times their share of the cut max HP */
  hpKeep?: number;
}

export type BattleEvent =
  | { t: 'cast'; unit: string; skill: string; targets: string[]; ultimate: boolean; windup: number }
  /** a boss winds up a telegraphed move. `area` says where an area move lands (front row / back row / the whole
   *  field / around the boss within `radius`), `targets` who stands there now; `hop` = the next blow of a hunt */
  | { t: 'telegraph'; unit: string; skill: string; target: string; dur: number; area?: AreaKind; radius?: number; targets?: string[]; hop?: boolean }
  | { t: 'strike'; unit: string; skill: string; targets: string[] }
  | { t: 'proj'; id: number; unit: string; target: string; skill: string; dur: number }
  | { t: 'dash'; unit: string; fromX: number; toX: number; /** set only when the dash also moves in depth (field modes) */ fromY?: number; toY?: number }
  | { t: 'damage'; unit: string; source: string; skill?: string; amount: number; absorbed: number; crit: boolean; hp: number; dot?: StatusId; heavy?: boolean; reflect?: boolean }
  | { t: 'miss'; unit: string; source: string }
  | { t: 'heal'; unit: string; amount: number; hp: number }
  | { t: 'barrier'; unit: string; amount: number; total: number }
  | { t: 'guard'; unit: string; by: string }
  | { t: 'intercept'; unit: string; by: string }
  | { t: 'status'; unit: string; status: StatusId; on: boolean; stacks: number }
  | { t: 'selfcost'; unit: string; amount: number; hp: number }
  | { t: 'deathsdoor'; unit: string }
  | { t: 'death'; unit: string; killer?: string }
  | { t: 'rage'; pct: number }
  /** PvP sudden death reached step `step` (PVP_RULES.sd): armour / resist and healing / barriers at `def` / `heal` % */
  | { t: 'sudden'; step: number; def: number; heal: number }
  | { t: 'phase'; unit: string; name: string; enrage?: number }
  | { t: 'buff'; unit: string; buff: BuffId; on: boolean; pct: number }
  /** a ward on `unit` blocked a debuff */
  | { t: 'ward'; unit: string; status: StatusId }
  /** a knight shrugged off a boss's stun / fear (BOSS_CC.immune) */
  | { t: 'resist'; unit: string; status: StatusId }
  /** thrown back by a boss's blow (Effect 'push'); the engine already slides it (vx) */
  | { t: 'push'; unit: string; by: string }
  /** boss break meter filled to `pct` (100 = staggered) */
  | { t: 'break'; unit: string; pct: number }
  /** a wind-up in progress was lost */
  | { t: 'interrupt'; unit: string }
  | { t: 'taunt'; unit: string; targets: string[] }
  | { t: 'gearHp'; units: string[]; pct: number[] }
  | { t: 'cover'; units: string[]; pct: number }
  /** leap from (fromX, fromY) to beside the target (wyvern dive) */
  | { t: 'dive'; unit: string; target: string; fromX: number; fromY: number; toX: number; toY: number }
  /** PvP: a back-liner's repel went off (ARCH.repel): `pushed` = the melee foes it threw back */
  | { t: 'repel'; unit: string; pushed: string[]; barrier: number }
  | { t: 'summon'; unit: string; owner: string; minion: string }
  /** a legend (Effect 'legend') performed its move for `unit` on `targets` (presentation draws it and lets it go) */
  | { t: 'legend'; unit: string; legend: LegendId; targets: string[] }
  /** a fallen knight stands up again (a legend's revive), with `hp` */
  | { t: 'revive'; unit: string; by: string; hp: number }
  /** hooked from (fromX, fromY) to in front of the caster */
  | { t: 'pull'; unit: string; by: string; fromX: number; fromY: number; toX: number; toY: number }
  /** a barrier / guard buff was knocked away */
  | { t: 'strip'; unit: string; barrier: number }
  /** an undying charge held the unit at 1 HP */
  | { t: 'undying'; unit: string }
  /** mana surge / time warp landed on a unit */
  | { t: 'boon'; unit: string; boon: 'energy' | 'haste'; amount: number }
  /** a vigil holder struck back at a foe that hit its ally */
  | { t: 'counter'; unit: string; target: string }
  /** a minion's time ran out (or it made room for a new one) */
  | { t: 'expire'; unit: string }
  /** a boss gimmick fired (presentation labels it): `by` = the knight that blocked a lane charge,
   *  `amount` = attack share of a howl in % */
  | { t: 'gimmick'; unit: string; kind: GimmickKind; by?: string; amount?: number }
  /** a quest rule fired (core/questBattle.ts; never emitted by the engine itself): presentation shows `text`
   *  as a banner (no unit) or over the unit, `bolt` strikes the unit with lightning */
  | { t: 'quest'; kind: QuestFx; unit?: string; text: string; sub?: string }
  | { t: 'end'; result: 'win' | 'loss' };

export type AreaKind = 'front' | 'back' | 'all' | 'around';
/** where a skill's area lands (telegraph markers), undefined for single-target moves */
export function areaOf(sk: SkillDef): AreaKind | undefined {
  switch (sk.target) {
    case 'enemy_row_front': return 'front';
    case 'enemy_row_back': return 'back';
    case 'enemy_all': return 'all';
    case 'enemy_around': return 'around';
  }
  return undefined;
}
const REPICK = new Set(['enemy_row_front', 'enemy_row_back', 'enemy_around']);

export type QuestFx = 'wave' | 'bolt' | 'frenzy' | 'miasma' | 'fog' | 'ritual' | 'ward' | 'fail' | 'flee' | 'info';

export type GimmickKind = 'block' | 'howl' | 'stone' | 'shatter' | 'explode' | 'twin' | 'pledge' | 'torn' | 'forfeit'
  /** rebirth: the boss fell into an egg / the egg hatched; reform: a minion crumbled back into its boss (`by` = the boss) */
  | 'egg' | 'hatch' | 'reform';

// ------------------------------------------------------------------ layout
/** feet positions for player slots 0-4 (front 0-1, back 2-4); enemies mirror on x. */
export const SLOT_POS: [number, number][] = [[226, 268], [244, 300], [150, 258], [124, 284], [154, 312]];
const ARENA = { minX: 30, maxX: 610, minY: 238, maxY: 330 };
/** busy time of a normal skill (wind-up + recovery) */
const SKILL_TOTAL = 0.65;
/** spacing between units on screen: a unit hidden less than half by its neighbours stays readable */
const ROW_GAP = 24;

/**
 * Melee standing spots around a target: one in front, two staggered above/below (pulled in so
 * they don't hide behind the front one), two straight above/below, and around a boss two more
 * flanking it from behind.
 * dx is measured from the target toward the attacker's own side and sized by both bodies.
 */
/** front standing distance: bodies just apart, but always inside the attacker's reach */
const standDist = (t: Unit, u: Unit) => Math.min(t.bw + u.bw + 2, u.reach + t.bw - 12);

function spotList(t: Unit, u: Unit): [number, number][] {
  const D = standDist(t, u);
  const gap = t.boss ? 30 : ROW_GAP;
  const near: [number, number][] = [[D, 0], [D - 6, -gap], [D - 6, gap], [4, -gap - 6], [4, gap + 6]];
  // only a boss is big enough to be surrounded; small foes are fought from the front
  return t.boss ? [...near.slice(0, 3), [-D, -gap * 0.6], [-D, gap * 0.6], ...near.slice(3)] : near;
}

/**
 * Pick a free standing spot for melee unit `u` around `t`. Preference rotates with the
 * attacker's order on that target; a spot is taken if a same-side unit stands or is heading
 * there, or another foe's body is in the way. The current spot is kept while it stays free.
 */
function chooseSpot(s: BattleState, u: Unit, t: Unit, order: number): [number, number] {
  const list = spotList(t, u);
  const dir = u.side === 'p' ? -1 : 1;
  const at = (k: number): [number, number] => [t.x + dir * list[k][0], t.y + list[k][1]];
  const clash = (k: number) => {
    const [cx, cy] = at(k);
    let n = cy < ARENA.minY - 4 || cy > ARENA.maxY + 4 || cx < ARENA.minX || cx > ARENA.maxX ? 2 : 0;
    for (const a of s.units) {
      if (!a.alive || a === u || a === t) continue;
      const same = a.side === u.side;
      const g = same ? a.goal : undefined;
      const ax = g ? g[0] : a.x, ay = g ? g[1] : a.y;
      if (Math.abs(ax - cx) < (a.bw + u.bw) * 0.9 && Math.abs(ay - cy) < (same ? ROW_GAP * 0.9 : 16)) n++;
    }
    return n;
  };
  let k = u.spot && u.spot.of === t.id ? u.spot.k : -1;
  if (k < 0 || clash(k) > 0) {
    let best = -1, bestN = 1e9;
    for (let i = 0; i < list.length; i++) {
      const c = (order + i) % list.length;
      const n = clash(c);
      if (n < bestN) { best = c; bestN = n; }
      if (!n) break;
    }
    k = best;
  }
  u.spot = { of: t.id, k };
  const [gx, gy] = at(k);
  return [gx, Math.min(ARENA.maxY, Math.max(ARENA.minY, gy))];
}

// ------------------------------------------------------------------ geometry
/**
 * Where the fight happens. The lane battle (this file's tick) and any other battle mode (core/field: the iso arena)
 * share every rule of combat (damage, statuses, buffs, bosses, minions...) and differ only in space: how far apart two
 * units are, who an aimed skill lands on, and where a unit ends up when it is pulled, pushed, leaps or charges.
 * Those questions go through `geo`; the lane's answers (LANE_GEO) are exactly the code that used to stand inline,
 * so lane fights replay byte for byte. A field mode swaps its own Geo in for the length of its tick (withGeo).
 */
export interface Geo {
  dist(a: Unit, b: Unit): number;
  pick(s: BattleState, u: Unit, sk: SkillDef): Unit[];
  /** where a called minion appears */
  summonAt(u: Unit): [number, number];
  /** an ultimate's heavy blow throws `t` back (initial speed `v`, world px / s) */
  knock(src: Unit, t: Unit, v: number): void;
  /** Effect 'push': throw `t` away from `u` (initial speed `v`) */
  push(u: Unit, t: Unit, v: number): void;
  /** Effect 'pull': where the hooked unit lands, in front of the caster */
  pullTo(u: Unit, t: Unit): [number, number];
  /** SkillDef.leapTo: where the leaper lands beside its target (may turn it to face the target) */
  diveTo(u: Unit, t: Unit): [number, number];
  /** SkillDef.dash: where a boss's charge ends */
  dashTo(u: Unit, t: Unit): [number, number];
  /** the distance a projectile flies (its flight time is this / speed) */
  travel(u: Unit, t: Unit): number;
  /** the targets an action lands on at impact, from the ones resolveAction found (field modes: the marked shape) */
  impact?(s: BattleState, u: Unit, a: Action, sk: SkillDef, targets: Unit[]): Unit[];
  /** a ranged hostile action that lands at once instead of riding projectiles (field modes: area shapes) */
  direct?(u: Unit, a: Action): boolean;
}

const clampX = (x: number) => Math.min(ARENA.maxX, Math.max(ARENA.minX, x));
const clampY = (y: number) => Math.min(ARENA.maxY, Math.max(ARENA.minY, y));
/** the side-view lane */
export const LANE_GEO: Geo = {
  dist: (a, b) => laneDist(a, b),
  pick: (s, u, sk) => lanePick(s, u, sk),
  summonAt: u => [clampX(u.x + u.face * 22), u.y],
  knock: (src, t, v) => { t.vx += (t.x >= src.x ? 1 : -1) * v; },
  push: (u, t, v) => { t.vx += (t.x === u.x ? u.face : Math.sign(t.x - u.x)) * v; },
  pullTo: (u, t) => [clampX(u.x + u.face * standDist(t, u)), clampY(u.y)],
  diveTo: (u, t) => { u.face = t.x >= u.x ? 1 : -1; return [clampX(t.x - u.face * standDist(t, u)), t.y]; },
  dashTo: (u, t) => [t.x - u.face * u.reach, u.y],
  travel: (u, t) => Math.abs(t.x - u.x) + Math.abs(t.y - u.y),
};
let geo: Geo = LANE_GEO;
/** run `fn` with another battle geometry in place (field modes wrap their tick in this); always restores the lane */
export function withGeo<T>(g: Geo, fn: () => T): T {
  const prev = geo;
  geo = g;
  try { return fn(); } finally { geo = prev; }
}

// ------------------------------------------------------------------ setup
/**
 * Everything outside the knight's own level/rolls that changes combat: gear, Fate Tree nodes,
 * legacy research. Built by the meta layer (core/bonus.ts); the engine only reads it.
 */
export interface Bonus {
  stats: Partial<Record<StatKey, number>>;
  /** awakening ★3: a summoner's ultimate also calls its legend (ClassDef.ultX; optional like ultPower) */
  legend?: boolean;
  /** awakening: ultimate power share (optional so older Bonus builders need no change) */
  ultPower?: number;
  atkPct: number; hpPct: number; armorPct: number; resistPct: number;
  critAdd: number; critDmg: number; evade: number; armorPen: number;
  healPct: number; regen: number; cdr: number; energyGain: number;
  lifesteal: number; lowHpDmg: number; vengeance: number; startBarrier: number;
  /** item powers: extra true damage share of each hit, status-duration cut, melee reflect share,
   *  ultimate energy at battle start (0..1), heal share of max HP per kill */
  trueDmg: number; tenacity: number; thorns: number; startEnergy: number; killHeal: number;
  /** dragon synergy: damage share vs bosses, burn damage share */
  bossDmg: number; burnDmg: number;
  /** resist penetration (Unit.mod.resPen; optional so older Bonus builders need no change) */
  resPen?: number;
}

/** rarity makes skills stronger: +5% per step; Legendary and above also charge the ultimate faster */
export const RARITY_SKILL = 0.05;
export const rarityEnergy = (r: number) => (r >= 4 ? 0.15 + 0.05 * (r - 4) : 0);

export const emptyBonus = (): Bonus => ({
  stats: {}, atkPct: 0, hpPct: 0, armorPct: 0, resistPct: 0, critAdd: 0, critDmg: 0, evade: 0, armorPen: 0,
  healPct: 0, regen: 0, cdr: 0, energyGain: 0, lifesteal: 0, lowHpDmg: 0, vengeance: 0, startBarrier: 0,
  trueDmg: 0, tenacity: 0, thorns: 0, startEnergy: 0, killHeal: 0, bossDmg: 0, burnDmg: 0,
});

/** what a knight's gear looks like in battle (presentation only, like `rarity`) */
export interface GearFx {
  /** main weapon enhancement and quality (-1 = no weapon) */
  wPlus: number; wQuality: number;
  /** lowest enhancement over all usable slots (-1 unless every usable slot is filled) */
  setMin: number;
  setFull: boolean;
}

export interface PartyMember { knight: KnightInstance; slot: number; deathsDoorUsed?: boolean; hp?: number; bonus?: Bonus; gearFx?: GearFx }

/** foe stat growth per floor: 1 + lin x (F-1) + quad x (F-1)^2 (balance harness: scripts/balance.ts) */
export const FLOOR_SCALE = { lin: 0.045, quad: 0.00056 };
export function enemyStatFactor(floor: number): number {
  const f = floor - 1;
  return 1 + FLOOR_SCALE.lin * f + FLOOR_SCALE.quad * f * f;
}

/** the tower's written content ends here (game/stretches.ts: 4 stretches x 10 floors); deeper floors meet
 *  the same bosses again */
export const REPEAT_FROM = 40;
/**
 * Bosses met again past REPEAT_FROM: HP / attack multipliers on top of the floor scaling, per boss.
 * A party at level = floor faces every boss at about the same odds however deep it goes (big bosses
 * ~50-65%, minis ~70-80% for a natural-mix party without gear; `npm run balance -- tower`), because
 * the knights' growth and the floor scaling favour some bosses' kits more than others once repeated.
 */
export const REPEAT: Record<string, { hp?: number; atk?: number }> = {
  // minis
  B_THORN_KNIGHT: { hp: 1.3, atk: 1.37 },
  B_IRONHIDE: { hp: 1.1, atk: 1.3 },
  B_GARGOYLE: { atk: 1.15 },
  B_LUNAR_FANG: { atk: 1.15 },
  B_UMBRAL_FANG: { atk: 1.15 },
  // big bosses
  B_BRIAR_WARDEN: { hp: 1.15, atk: 0.92 },
  B_GRAYFANG: { hp: 1.1, atk: 1.3 },
  B_BROODMOTHER: { atk: 1.08 },
  B_CONTRACT_FIEND: { atk: 1.2 },
  // legend bosses (only ever met past REPEAT_FROM, game/stretches.ts LEGENDS): tuned to the odds of the boss whose
  // floor they took (scripts/bossKits.ts --deep, same seeds and teams before / after)
  B_HEADLESS_KNIGHT: { hp: 0.97, atk: 1.4 },
  B_MEDUSA: { hp: 1.06, atk: 0.88 },
  B_DEATH_REAPER: { hp: 1.15, atk: 0.92 },
  B_BONE_KING: { hp: 1.08, atk: 0.97 },
  B_VAMPIRE_LORD: { hp: 1.15, atk: 0.82 },
  B_FALLEN_ANGEL: { atk: 0.9 },
  B_PHOENIX: { hp: 1.4, atk: 0.75 },
  B_BLACK_DRAGON: { hp: 1.3, atk: 0.65 },
};
/** HP / attack multipliers of an enemy at this floor (1 unless it is a boss met again) */
export function repeatScale(enemyId: string, floor: number): { hp: number; atk: number } {
  const r = floor > REPEAT_FROM && ENEMIES[enemyId]?.boss ? REPEAT[enemyId] : undefined;
  const w = bossWall(enemyId, floor);
  return { hp: (r?.hp ?? 1) * w.hp, atk: (r?.atk ?? 1) * w.atk };
}
/**
 * The deep big bosses are a wall (HANDOFF 9.8): past REPEAT_FROM every big boss (one that enrages, EnemyDef.phases
 * `enrage`) carries these HP / attack multipliers on top of REPEAT, rising with the floor it stands on (legends at
 * 50-80, the first four bosses again at 90-120). Tuned so an on-level party with Lv.5 skills (picks taken) and fair
 * gear wins about 30-50% there; a party with neither has little chance.
 */
export const BOSS_WALL: Record<string, { hp: number; atk: number }> = {
  B_MEDUSA: { hp: 3.0, atk: 2.9 }, B_BONE_KING: { hp: 2.8, atk: 2.6 }, B_FALLEN_ANGEL: { hp: 3.4, atk: 3.3 }, B_BLACK_DRAGON: { hp: 3.6, atk: 3.4 },
  B_BRIAR_WARDEN: { hp: 3.4, atk: 3.2 }, B_GRAYFANG: { hp: 3.6, atk: 3.4 }, B_BROODMOTHER: { hp: 3.4, atk: 3.2 }, B_CONTRACT_FIEND: { hp: 3.2, atk: 3.0 },
};
export function bossWall(enemyId: string, floor: number): { hp: number; atk: number } {
  return (floor > REPEAT_FROM && BOSS_WALL[enemyId]) || { hp: 1, atk: 1 };
}

function baseUnit(partial: Partial<Unit> & Pick<Unit, 'id' | 'side' | 'slot'>): Unit {
  const [px, py] = SLOT_POS[partial.slot];
  // spawn slightly off-screen so both sides charge in
  const x = partial.side === 'p' ? px - 40 : 640 - px + 40;
  return {
    defId: '', name: '', sprite: '', boss: false, melee: true, reach: 24, bw: 10,
    x, y: py, homeX: partial.side === 'p' ? px : 640 - px, homeY: py, vx: 0, face: partial.side === 'p' ? 1 : -1, moving: false,
    maxHp: 1, hp: 1, patk: 1, matk: 1, armor: 0, resist: 0, speed: 50, crit: 0.05, dex: 10, agi: 10, wis: 5,
    mod: { critDmg: 0, evade: 0, armorPen: 0, heal: 0, regen: 0, cdr: 0, energy: 0, lifesteal: 0, lowHpDmg: 0, vengeance: 0 },
    energy: 0, cd: {}, atkCd: 0.4 + partial.slot * 0.15, basic: 'BASIC_MELEE', skills: [], statuses: [], barrier: 0, guardTime: 0,
    alive: true, deathsDoor: false, ddCharges: 0, tally: { dmg: 0, heal: 0, kills: 0, guarded: 0 },
    ...partial,
  } as Unit;
}

/** a knight's battle unit from its party entry (shared by every battle mode) */
export function knightUnit(m: PartyMember): Unit {
  const k = m.knight;
  const c = CLASSES[k.classId];
  const b = m.bonus ?? emptyBonus();
  const d = derive(k, b.stats);
  const melee = c.range === 'melee';
  const maxHp = Math.floor(d.maxHp * TUNE.hpScale * (1 + b.hpPct));
  return baseUnit({
    id: `p${m.slot}`, side: 'p', slot: m.slot, defId: c.id, name: k.name, sprite: c.sprite, knightUuid: k.uuid, rarity: k.rarity,
    ...(m.gearFx ? { gearFx: { ...m.gearFx } } : {}),
    melee, reach: melee ? 24 : 240,
    maxHp, hp: Math.max(1, Math.min(maxHp, m.hp ?? maxHp)),
    patk: Math.floor(d.patk * (1 + b.atkPct)), matk: Math.floor(d.matk * (1 + b.atkPct)),
    armor: Math.floor(d.armor * (1 + b.armorPct)), resist: Math.floor(d.resist * (1 + b.resistPct)),
    speed: d.speed, crit: Math.min(0.5, d.crit + b.critAdd), dex: d.stats.DEX, agi: d.stats.AGI, wis: d.stats.WIS,
    mod: { critDmg: b.critDmg, evade: b.evade, armorPen: b.armorPen, heal: b.healPct, regen: b.regen, cdr: b.cdr,
      energy: b.energyGain + rarityEnergy(k.rarity), lifesteal: b.lifesteal, lowHpDmg: b.lowHpDmg, vengeance: b.vengeance,
      ...(b.ultPower ? { ult: b.ultPower } : {}),
      ...(b.trueDmg ? { trueDmg: b.trueDmg } : {}), ...(b.tenacity ? { tenacity: b.tenacity } : {}),
      ...(b.thorns ? { thorns: b.thorns } : {}), ...(b.killHeal ? { killHeal: b.killHeal } : {}),
      ...(b.resPen ? { resPen: b.resPen } : {}),
      ...(b.bossDmg ? { bossDmg: b.bossDmg } : {}), ...(b.burnDmg ? { burnDmg: b.burnDmg } : {}),
      ...(k.rarity ? { skill: RARITY_SKILL * k.rarity } : {}) },
    barrier: Math.floor(maxHp * b.startBarrier),
    energy: b.startEnergy ? Math.floor(100 * Math.min(1, b.startEnergy)) : 0,
    taunt: c.family === 'guardian' || c.role === 'Tank',
    basic: c.basic ?? (melee ? 'BASIC_MELEE' : c.id === 'K062' ? 'BASIC_MAGIC' : 'BASIC_RANGED'),
    // a Legendary-or-better or ★3-awakened summoner calls a legend on top of its ultimate (ClassDef.ultX)
    skills: [c.skills[0]], ultimate: c.ultX && (k.rarity >= 4 || !!b.legend) ? c.ultX : c.skills[1],
    ...(k.sk ? { sv: skillVariants(k.classId, k.sk) } : {}),
    deathsDoor: !!m.deathsDoorUsed, ddCharges: m.deathsDoorUsed ? 0 : 1,
  });
}

const NO_DEPTH = { hp: 1, atk: 1, def: 1 };
const NO_PW = { hp: 1, atk: 1 };
/** a foe's battle unit at floor `floor` (shared by every battle mode; `id` defaults to the lane's e<slot>) */
export function foeUnit(eid: string, slot: number, floor: number, id = `e${slot}`, deep?: number, bossFight = false): Unit {
  // onboarding curve: the first floors forgive a fresh 3-knight roster
  const fac = enemyStatFactor(floor) * (floor <= 1 ? 0.72 : floor === 2 ? 0.82 : floor === 3 ? 0.92 : 1);
  const e = ENEMIES[eid];
  const rep = repeatScale(eid, floor);
  const pw = e.pw ?? NO_PW;
  // a tower fight past floor 40 (EncounterDef.deep = the floor): the depth scale, a chief's step, a big boss's depth curve
  const dp = deep ? depthScale(deep, e.boss || bossFight ? 'boss' : 'normal') : NO_DEPTH;
  const ch = deep && e.chief ? chiefMul(deep) : NO_DEPTH;
  const bd = deep && isBigBoss(e) ? bossDepth(deep) : NO_DEPTH;
  // a regular foe of a tower fight (not a boss fight) fights with its family's moves for the floor (core/mobs.ts)
  const kit = deep && !e.boss && !e.chief && !bossFight ? mobKit(e.id, e.skills, deep, slot) : undefined;
  const hp = Math.floor(e.hp * fac * TUNE.hpScale * (e.boss ? TUNE.bossHp : TUNE.enemyHp) * rep.hp * dp.hp * ch.hp * bd.hp * pw.hp);
  const atk = Math.floor(e.atk * fac * TUNE.enemyAtk * (e.boss ? TUNE.bossAtk : 1) * rep.atk * dp.atk * ch.atk * bd.atk * pw.atk);
  const armor = Math.floor(e.armor * dp.def * ch.def), resist = Math.floor(e.resist * dp.def * ch.def);
  return baseUnit({
    id, side: 'e', slot, defId: e.id, name: e.chief ? e.nameTh : e.name, sprite: e.sprite, boss: !!e.boss,
    melee: e.range === 'melee', reach: e.range === 'melee' ? (e.boss ? 34 : 24) : 230, bw: e.bodyW ?? (e.boss ? 20 : 10),
    maxHp: hp, hp, patk: atk, matk: atk, armor, resist, speed: e.speed, dex: e.dex, agi: e.agi,
    basic: e.basic, skills: kit ? [...kit.skills] : [...e.skills],
    ...(e.look ? { look: { ...e.look } } : {}),
    pattern: e.pattern ? { ...e.pattern, every: e.pattern.every * COOLDOWN_SEC, first: e.pattern.first * 2, next: e.pattern.first * 2, i: 0 }
      : kit?.pattern ? { ...kit.pattern, next: kit.pattern.first, i: 0 } : undefined,
    ...(kit ? { cdMul: kit.cdMul, ...(kit.pattern ? { mobCc: true } : {}),
      cd: Object.fromEntries(kit.fresh.map(id => [id, SKILLS[id].cooldown * COOLDOWN_SEC * (kit.cdMul[id] ?? 1) * MOB_OPEN])) } : {}),
    phases: e.phases?.map(x => ({ ...x })), healer: !!e.healer,
    ...(e.twin ? { twin: true } : {}),
    ...(e.rebirth ? { rebirth: { ...e.rebirth } } : {}),
    ...(e.aura ? { aura: { ...e.aura, t: e.aura.every } } : {}),
    ...(e.boss ? { hitCap: Math.floor(BOSS_CC.hitCap * refHp(floor)) } : {}),
  });
}

export function createBattle(party: PartyMember[], enc: EncounterDef, floor: number, seed: number | string): BattleState {
  const units: Unit[] = [];
  // a boss fight's escort keeps the boss's depth curve; only the regular floors use the stretch-by-stretch NORMAL_BLOCK (core/depth.ts)
  const bossFight = enc.slots.some(x => !!x && !!ENEMIES[x].boss);
  for (const m of party) units.push(knightUnit(m));
  enc.slots.forEach((eid, slot) => {
    if (!eid) return;
    units.push(foeUnit(eid, slot, floor, undefined, enc.deep, bossFight));
  });
  const s: BattleState = { version: 2, rng: seedState(seed), floor, time: 0, units, projectiles: [], nextPid: 1, rage: 0, phase: 'fight' };
  if (enc.deep) depthSetup(s, enc.deep);
  return s;
}

/**
 * A tower fight's depth rules (EncounterDef.deep = the floor, core/depth.ts): every big boss gets its ward and its
 * retinue (the first `retinueFor(floor).start` minions of EnemyDef.retinue, standing beside it from the first tick).
 */
function depthSetup(s: BattleState, floor: number) {
  const R = retinueFor(floor);
  for (const u of s.units.slice()) {
    const def = ENEMIES[u.defId];
    if (u.side !== 'e' || !u.boss || !isBigBoss(def)) continue;
    u.depthWard = { ...wardFor(floor), seen: {} };
    u.retCap = R.cap;
    const list = def.retinue ?? [];
    for (let i = 0; i < R.start && list.length; i++) {
      const r = list[i % list.length];
      const m = summon(s, u, { kind: 'summon', minion: r.minion, hpPct: r.hp, atkPct: r.atk, sec: RETINUE_SEC }, [], true);
      m.minion!.ret = true;
      // a row of bodyguards in front of the boss (the first, a guard, in the middle), not one on top of another
      const dy = [0, -22, 22, -44, 44, -66][i] ?? 0;
      m.y = m.homeY = Math.min(ARENA.maxY, Math.max(ARENA.minY, u.y + dy));
      m.x = m.homeX = Math.min(ARENA.maxX, Math.max(ARENA.minX, u.x + u.face * (22 + (i % 2) * 10)));
    }
  }
}
/** a retinue minion stays for the whole fight */
const RETINUE_SEC = 9999;

// ------------------------------------------------------------------ helpers
const byId = (s: BattleState, id: string) => s.units.find(u => u.id === id)!;
export const living = (s: BattleState, side: Side) => s.units.filter(u => u.alive && u.side === side);
export const foe = (side: Side): Side => (side === 'p' ? 'e' : 'p');
/** every living unit hostile to `side` (any other side: with two sides exactly living(s, foe(side)), in the same order) */
export const enemiesOf = (s: BattleState, side: Side) => s.units.filter(u => u.alive && u.side !== side);
export const has = (u: Unit, id: StatusId) => u.statuses.some(x => x.id === id);
export const hpPct = (u: Unit) => u.hp / u.maxHp;
/** distance on the lane: depth (y) counts 1.6x, the band is seen flattened */
const laneDist = (a: Unit, b: Unit) => Math.hypot(a.x - b.x, (a.y - b.y) * 1.6);
const dist = (a: Unit, b: Unit) => geo.dist(a, b);
/** slowed: slow, or a frost chill (PvP spell rider) */
const slowed = (u: Unit) => u.statuses.some(x => x.id === 'slow' || x.id === 'chill');
export const moveSpeed = (u: Unit) => (u.boss ? 70 : 80 + u.agi * 1.5) * (slowed(u) ? 0.6 : 1);
const atkInterval = (u: Unit) => Math.min(2.2, Math.max(0.7, 1.5 * 70 / (u.speed * (slowed(u) ? 0.8 : 1))));
export const isHostile = (sk: SkillDef) => sk.target.startsWith('enemy');
/** what belongs to the caster, not the target: the caster's own cost / calls / stances, and anything sent to the
 *  caster's side with `to` (a team buff, heal, barrier, energy, haste or cleanse riding on an attack) */
const CASTER_KINDS = new Set<Effect['kind']>(['selfCost', 'summon', 'taunt', 'rally', 'stone', 'detonate', 'pledge', 'reform', 'legend']);
/** a ranged attack applies these when it is released; its projectile carries the rest to the target */
export const releasedOnCast = (e: Effect) => CASTER_KINDS.has(e.kind) || ('to' in e && !!e.to);
/** knights (and foes): everyone but temporary minions */
export const knights = (s: BattleState, side: Side) => s.units.filter(u => u.alive && u.side === side && !u.minion);
/** the knights a whole-team boon of `u` reaches: its side, or in a guild battle its own squad (PVP_RULES.squadBoons) */
export const teamOf = (s: BattleState, u: Unit) => {
  const sq = PVP_RULES.squadBoons && s.dealt ? u.squad : undefined;
  return s.units.filter(a => a.alive && a.side === u.side && !a.minion && (!sq || a.squad === sq));
};
/** every living knight / foe (no minion) hostile to `side` (two sides: exactly knights(s, foe(side))) */
const enemyKnightsOf = (s: BattleState, side: Side) => s.units.filter(u => u.alive && u.side !== side && !u.minion);
const buffPct = (u: Unit, id: BuffId) => u.buffs?.find(b => b.id === id)?.pct ?? 0;
/** ต้องสาป (curse): healing received -30% (GDD ch.12) */
const healMul = (s: BattleState, u: Unit) => (has(u, 'curse') ? 0.7 : 1) * (has(u, 'rot') ? 0.5 : 1) * sdHeal(s);
/** life steal / drain received: anti-heal cuts it like healing, the sudden death more slowly (PVP_RULES.sdDrain) */
const drainMul = (s: BattleState, u: Unit) => (has(u, 'curse') ? 0.7 : 1) * (has(u, 'rot') ? 0.5 : 1) * sdDrain(s);
/** barrier gained: in PvP cut by the sudden death and, like healing, by curse / rot (anti-heal); PvE unchanged */
const barrierMul = (s: BattleState, u: Unit) => (s.dealt ? healMul(s, u) : 1);
/** awakened knights' ultimates hit, heal and shield harder */
const ultMul = (u: Unit, sk: SkillDef) => (sk.ultimate && u.mod.ult ? 1 + u.mod.ult : 1);

/** a boss in the wind-up of its telegraphed move */
export const telegraphing = (u: Unit) => !!u.action?.pattern && !u.action.resolved;
/** the SkillDef a unit casts for `id`: its own skill-tree variant if it has one, else the shared definition */
export const skillOf = (u: Unit, id: string): SkillDef => u.sv?.[id] ?? SKILLS[id];
const CONTROL_SKILL = new WeakMap<SkillDef, boolean>();
/** skills that stun, silence, frighten, stagger or hook: against a boss they fill its break meter */
function isControl(sk: SkillDef): boolean {
  let v = CONTROL_SKILL.get(sk);
  if (v === undefined) {
    v = isHostile(sk) && sk.effects.some(e => e.kind === 'stagger' || e.kind === 'pull'
      || (e.kind === 'status' && (e.status === 'stun' || e.status === 'silence' || e.status === 'fear')));
    CONTROL_SKILL.set(sk, v);
  }
  return v;
}
/** the foe boss a control skill should be spent on right now (it is telegraphing and can still break) */
function interruptTarget(s: BattleState, u: Unit, sk: SkillDef): Unit | undefined {
  if (!isControl(sk) || sk.ultimate) return undefined;
  return enemiesOf(s, u.side).find(b => b.boss && telegraphing(b) && !((b.brkLock ?? 0) > 0));
}

function nearest(s: BattleState, u: Unit, pool: Unit[]): Unit | undefined {
  return pool.slice().sort((a, b) => dist(u, a) - dist(u, b) || a.id.localeCompare(b.id))[0];
}

// melee reach is mostly horizontal: units stacked a little above/below still connect
function reachOk(u: Unit, t: Unit): boolean {
  if (!u.melee) return dist(u, t) <= u.reach + (t.boss ? 10 : 0);
  // melee reach counts from the edge of the target's body (+6 px so a standing spot is comfortably in reach)
  return Math.abs(t.x - u.x) <= u.reach + t.bw - 4 && Math.abs(t.y - u.y) <= (t.boss ? 40 : 34);
}

/** who a skill lands on, wherever the fight is drawn (the lane, or a field mode's own geometry: Geo) */
export function pickTargets(s: BattleState, u: Unit, sk: SkillDef): Unit[] {
  return geo.pick(s, u, sk);
}

/** the lane's target choice (rows, the engaged foe, the nearest): Geo.pick of the side-view battle */
export function lanePick(s: BattleState, u: Unit, sk: SkillDef): Unit[] {
  const enemies = enemiesOf(s, u.side);
  // allied skills (heals, shields, guards, buffs) go to knights, not to temporary minions
  const allies = knights(s, u.side);
  switch (sk.target) {
    case 'self': return [u];
    case 'ally_all': return teamOf(s, u);
    case 'ally_front': { const f = allies.filter(a => a.slot <= 1); return f.length ? f : allies; }
    case 'ally_lowest': {
      const guard = sk.effects.some(e => e.kind === 'guard');
      const pool = guard ? allies.filter(a => a.id !== u.id) : allies;
      const list = (pool.length ? pool : allies).slice().sort((a, b) => hpPct(a) - hpPct(b) || a.id.localeCompare(b.id));
      return list.length ? [list[0]] : [];
    }
  }
  if (!enemies.length) return [];
  if (sk.target === 'enemy_all') return enemies;
  if (sk.target === 'enemy_row_front') {
    const f = enemies.filter(e => e.slot <= 1);
    return f.length ? f : enemies;
  }
  if (sk.target === 'enemy_row_back') {
    const b = enemies.filter(e => e.slot >= 2 && !e.minion);
    return b.length ? b : enemies;
  }
  if (sk.target === 'enemy_around') {
    const r = sk.radius ?? BOSS_CC.radius;
    const near = enemies.filter(e => dist(u, e) <= r + e.bw);
    if (near.length) return near;
    const t = (u.target ? enemies.find(e => e.id === u.target) : undefined) ?? nearest(s, u, enemies);
    return t ? [t] : [];
  }
  // control is spent on a boss that is winding up its big move (BREAK.castMul)
  const brk = interruptTarget(s, u, sk);
  if (brk && (sk.target === 'enemy_any_lowest' || sk.target === 'enemy_back' || sk.target === 'enemy_front')) return [brk];
  if (sk.target === 'enemy_any_lowest') return [enemies.slice().sort((a, b) => hpPct(a) - hpPct(b) || a.id.localeCompare(b.id))[0]];
  if (sk.target === 'enemy_back') {
    const back = enemies.filter(e => e.slot >= 2);
    return [nearest(s, u, back.length ? back : enemies)!];
  }
  // melee-style: keep current target if alive, else nearest (front row first)
  let primary = brk ?? (u.target ? enemies.find(e => e.id === u.target) : undefined);
  // an assassin hunts the back line (ARCH)
  if (!primary && u.arch === 'assassin') primary = preyOf(s, u, e => e.slot >= 2);
  if (!primary) {
    // nearest, but spread out: each ally already on a target makes it 30px "further"
    const load = (e: Unit) => s.units.filter(a => a.alive && a.side === u.side && a.melee && a.id !== u.id && a.target === e.id).length;
    const score = (e: Unit) => dist(u, e) + load(e) * 30 + (e.slot >= 2 ? 15 : 0) - (e.taunt && !untaunted(u, e) ? 60 : 0) - (e.lure ?? 0);
    primary = enemies.slice().sort((a, b) => score(a) - score(b) || a.id.localeCompare(b.id))[0];
  }
  if (sk.target === 'enemy_line2') {
    const behind = enemies.filter(e => e.id !== primary!.id).sort((a, b) => Math.abs(a.y - primary!.y) - Math.abs(b.y - primary!.y) || a.id.localeCompare(b.id))[0];
    return behind ? [primary, behind] : [primary];
  }
  if (sk.target === 'enemy_cone') {
    const near = enemies.filter(e => e.id !== primary!.id).sort((a, b) => dist(primary!, a) - dist(primary!, b) || a.id.localeCompare(b.id)).slice(0, 2);
    return [primary, ...near];
  }
  return [primary];
}

const BIG_TIER = new Set(['B', 'S']);
export function chooseSkill(s: BattleState, u: Unit): string | undefined {
  if (u.pattern && s.time >= u.pattern.next) return u.pattern.queue ?? u.pattern.skill;
  if (has(u, 'silence') || has(u, 'fear')) return u.atkCd <= 0 ? u.basic : undefined;
  if (u.ultimate && u.energy >= 100 && !(s.dealt && u.ultAt !== undefined && s.time - u.ultAt < PVP_RULES.ultGap)) return u.ultimate;
  for (const id of u.skills) {
    if ((u.cd[id] ?? 0) > 0) continue;
    const sk = skillOf(u, id);
    if (sk.when === 'ally_hurt') {
      const guard = sk.effects.some(e => e.kind === 'guard');
      const hurt = knights(s, u.side).some(a => (!guard || a.id !== u.id) && hpPct(a) < 0.7 && !(guard && a.guardedBy));
      if (!hurt) continue;
    }
    // (a great beast or a legend's brood from the ultimate does not keep the normal skill's creature away)
    if (sk.when === 'no_minion' && s.units.some(m => m.alive && m.minion?.owner === u.id && !BIG_TIER.has(MINIONS[m.defId]?.tier ?? ''))) continue;
    // save a ready control skill for the boss's coming telegraph (it breaks harder then)
    if (isControl(sk) && enemiesOf(s, u.side).some(b => b.boss && b.pattern && !telegraphing(b) && !((b.brkLock ?? 0) > 0)
      && b.pattern.next > s.time && b.pattern.next - s.time < BREAK.saveFor)) continue;
    return id;
  }
  return u.atkCd <= 0 ? u.basic : undefined;
}

// ------------------------------------------------------------------ resolution
/** hard control: what the PvP diminishing returns count (PVP_RULES.cc) */
export const HARD_CC: ReadonlySet<StatusId> = new Set(['stun', 'stagger', 'silence', 'fear', 'freeze']);

/** `by`: the side laying it, PvP only (its damage over time is credited to that side, BattleState.dealt) */
export function addStatus(u: Unit, id: StatusId, turns: number, stacks: number, power: number, ev: BattleEvent[], fromBoss = false, by?: Side) {
  // a ward (Sky Blessing) eats the next debuff whole
  const ward = u.buffs?.find(b => b.id === 'ward' && (b.charges ?? 0) > 0);
  if (ward) {
    ward.charges = (ward.charges ?? 1) - 1;
    ev.push({ t: 'ward', unit: u.id, status: id });
    if (!ward.charges) { u.buffs = u.buffs!.filter(b => b !== ward); ev.push({ t: 'buff', unit: u.id, buff: 'ward', on: false, pct: 0 }); }
    return;
  }
  if (u.boss && id !== 'stagger') {
    // bosses turn control into break (BREAK): stun never sticks, silence / fear only hold the next move back
    const g = BREAK.gain[id];
    if (g) breakBoss(u, g, ev);
    if (id === 'stun') return;
    if (id === 'silence' || id === 'fear') { holdBack(u); return; }
  }
  // every status in the game is a debuff: สติมั่น (tenacity) shortens all of them on its wearer
  let time = turns * STATUS_SEC * (1 - (u.mod.tenacity ?? 0));
  if (fromBoss && !u.boss && (id === 'stun' || id === 'fear')) {
    // a boss's control is short and never chains on one knight (BOSS_CC)
    if ((u.ccImm ?? 0) > 0) { ev.push({ t: 'resist', unit: u.id, status: id }); return; }
    time = Math.min(time, BOSS_CC.max);
    u.ccImm = time + BOSS_CC.immune;
  }
  // PvP: each control on the same unit within the window lasts less, then none sticks until the window runs out
  const dr = u.ccDr;
  if (dr && HARD_CC.has(id)) {
    const steps = PVP_RULES.cc.steps;
    if (dr.n >= steps.length) { ev.push({ t: 'resist', unit: u.id, status: id }); return; }
    time *= steps[dr.n];
    dr.n++;
    dr.t = PVP_RULES.cc.window;
  }
  const ex = u.statuses.find(x => x.id === id);
  if (ex) {
    // a doom mark keeps its own countdown: laying it again only makes the blow heavier, never later
    if (id !== 'doom') ex.time = Math.max(ex.time, time);
    if (id === 'poison' || id === 'burn') ex.stacks = Math.min(id === 'poison' && u.ccDr ? PVP_RULES.poisonStacks : 3, ex.stacks + stacks);
    if (id === 'chill') ex.stacks = Math.min(SPELL_RIDER.elemental.stacks, ex.stacks + stacks);
    ex.power = Math.max(ex.power, power);
    if (by) ex.src = by;
  } else {
    u.statuses.push({ id, time, stacks: Math.max(1, stacks), power, tick: 1, ...(by ? { src: by } : {}) });
  }
  ev.push({ t: 'status', unit: u.id, status: id, on: true, stacks: u.statuses.find(x => x.id === id)!.stacks });
}

/** a boss's next telegraphed move slips back a moment (silence / fear), at most BREAK.holdMax per move */
function holdBack(u: Unit) {
  const pt = u.pattern;
  if (!pt) return;
  const add = Math.max(0, Math.min(BREAK.hold, BREAK.holdMax - (pt.held ?? 0)));
  if (add <= 0) return;
  pt.next += add;
  pt.held = (pt.held ?? 0) + add;
}

/**
 * Fill a boss's break meter. A full meter breaks it: the wind-up in progress is lost, it reels for
 * BREAK.sec (taking BREAK.dmgTaken more damage), its rhythm slips by as much, and the meter locks.
 * Returns true when this call broke the boss.
 */
function breakBoss(u: Unit, amount: number, ev: BattleEvent[]): boolean {
  if (!u.boss || !u.alive || amount <= 0 || (u.brkLock ?? 0) > 0) return false;
  if (telegraphing(u)) amount *= BREAK.castMul;
  u.brk = Math.min(100, (u.brk ?? 0) + amount);
  ev.push({ t: 'break', unit: u.id, pct: Math.round(u.brk) });
  if (u.brk < 100) return false;
  u.brk = 0;
  u.brkLock = BREAK.sec + BREAK.lock;
  // a break shatters stone form (and the regeneration that came with it)
  if (u.buffs?.some(b => b.id === 'stone')) {
    u.buffs = u.buffs.filter(b => b.id !== 'stone' && b.id !== 'regen');
    ev.push({ t: 'buff', unit: u.id, buff: 'stone', on: false, pct: 0 });
    ev.push({ t: 'gimmick', unit: u.id, kind: 'shatter' });
  }
  if (u.action && !u.action.resolved) { u.action = undefined; ev.push({ t: 'interrupt', unit: u.id }); }
  if (u.pattern) u.pattern.next += BREAK.sec;
  addStatus(u, 'stagger', BREAK.sec / STATUS_SEC, 1, 0, ev);
  return true;
}

/** a boss gimmick backfires: the boss loses its wind-up and reels for `sec` (open to BREAK.dmgTaken) */
function reel(u: Unit, sec: number, ev: BattleEvent[]) {
  if (u.action && !u.action.resolved) { u.action = undefined; ev.push({ t: 'interrupt', unit: u.id }); }
  addStatus(u, 'stagger', sec / STATUS_SEC, 1, 0, ev);
}

export function addBuff(u: Unit, id: BuffId, pct: number, turns: number, charges: number | undefined, ev: BattleEvent[]) {
  u.buffs ??= [];
  const time = turns * STATUS_SEC;
  const ex = u.buffs.find(b => b.id === id);
  if (ex) {
    ex.time = Math.max(ex.time, time);
    ex.pct = Math.max(ex.pct, pct);
    if (charges) ex.charges = Math.max(ex.charges ?? 0, charges);
  } else u.buffs.push({ id, time, pct, ...(charges ? { charges } : {}) });
  ev.push({ t: 'buff', unit: u.id, buff: id, on: true, pct: u.buffs.find(b => b.id === id)!.pct });
}

/** take a unit off the field without a death (a minion's time ran out) */
export function dismiss(s: BattleState, u: Unit, ev: BattleEvent[]) {
  u.alive = false;
  u.hp = 0;
  u.statuses = [];
  u.barrier = 0;
  u.action = undefined;
  for (const o of s.units) {
    if (o.guardedBy === u.id) o.guardedBy = undefined;
    if (o.target === u.id) o.target = undefined;
  }
  ev.push({ t: 'expire', unit: u.id });
}

/**
 * Call a minion beside its summoner. HP / attack are shares of the summoner's max HP / best attack;
 * one per summoner (MinionDef.max) and two per team (GDD ch.11): the oldest makes room.
 */
/** summoner creatures (tiers A and B together) a team holds at once, as many as the minions before them; a legend's
 *  skeletons (tier S) count apart */
export const CREATURE_TEAM = 2;
/**
 * Calling a creature (tier A / B) its caller already has on the field renews that one's time instead of bringing a
 * fresh one at full HP: the wounds stay. Before this, every cast (and at the top end an ultimate every few seconds)
 * swapped a hurt creature for a whole one, an endless wall of HP (docs/BALANCE_AUDIT_TH.md "หลังแก้").
 * `hp` / `atk`: every tier A / B creature's HP and attack shares (SkillDef summon hpPct / atkPct) are scaled by these.
 * 0.75 brings the all-summoner tower parties back to the other families (98% -> 88% at the floor-10 boss, where
 * the families average 88%; it was 86% before the three-tier creatures) without touching the kits' shape.
 */
export const CREATURE_RULES = { renew: true, hp: 1, atk: 1, taunt: true, legendGap: 15 };
const BEAST_TIER = new Set(['A', 'B']);
function summon(s: BattleState, u: Unit, e: Extract<Effect, { kind: 'summon' }>, ev: BattleEvent[], free = false) {
  const def = MINIONS[e.minion];
  // a tiered creature (summoner family) makes room only among its own tier: the summoner's own first, then the team's
  const tier = def.tier;
  const mine = s.units.filter(m => m.alive && m.minion?.owner === u.id && (!tier || MINIONS[m.defId]?.tier === tier));
  const team = s.units.filter(m => m.alive && m.side === u.side && m.minion && (!tier || MINIONS[m.defId]?.tier === tier));
  // minions and great beasts together: at most CREATURE_TEAM of the team's at once (the oldest makes room)
  const beasts = tier === 'A' || tier === 'B' ? s.units.filter(m => m.alive && m.side === u.side && m.minion && BEAST_TIER.has(MINIONS[m.defId]?.tier ?? '')) : [];
  if (free) { /* a tool's call (summonNow): no room is made */ }
  else if (u.retCap) {
    // a big boss in a tower fight: its minions together never pass its retinue cap; the oldest called one makes room
    const all = s.units.filter(m => m.alive && m.minion?.owner === u.id);
    if (all.length >= u.retCap) dismiss(s, all.find(m => !m.minion!.ret) ?? all[0], ev);
  }
  else if (mine.length >= def.max && CREATURE_RULES.renew && BEAST_TIER.has(tier ?? '')) {
    // the caller's own creature of this tier is still up: it stays, wounds and all, for the new call's time
    const old = mine.find(m => m.defId === def.id && m.minion!.time < e.sec) ?? mine.find(m => m.defId === def.id);
    if (old) { old.minion!.time = Math.max(old.minion!.time, e.sec); return old; }
    dismiss(s, mine[0], ev);
  }
  else if (mine.length >= def.max) dismiss(s, mine[0], ev);
  else if (team.length >= (def.teamMax ?? (tier === 'S' ? 3 : 2))) dismiss(s, team[0], ev);
  else if (beasts.length >= CREATURE_TEAM) dismiss(s, beasts[0], ev);
  const C = PVP_RULES.creature, lx = u.lvX ?? 1;
  const pc = s.dealt ? { hp: C.lo + (C.hp - C.lo) * lx, atk: C.lo + (C.atk - C.lo) * lx } : { hp: 1, atk: 1 };
  const hp = Math.max(1, Math.floor(u.maxHp * e.hpPct * pc.hp * (tier === 'A' || tier === 'B' ? CREATURE_RULES.hp : 1)));
  const atk = Math.max(1, Math.floor(Math.max(u.patk, u.matk) * e.atkPct * pc.atk * (tier === 'A' || tier === 'B' ? CREATURE_RULES.atk : 1)));
  const [x, y] = geo.summonAt(u);
  const tough = def.tough ?? 0.7;
  const m = baseUnit({
    id: `m${s.nextPid++}`, side: u.side, slot: 0, defId: def.id, name: def.name, sprite: def.sprite,
    melee: !def.reach, reach: def.reach ?? 24, bw: def.bodyW, x, y, homeX: x, homeY: y, face: u.face,
    maxHp: hp, hp, patk: atk, matk: atk, armor: Math.floor(u.armor * tough), resist: Math.floor(u.resist * tough),
    speed: def.speed, dex: 10, agi: def.agi, wis: 0, crit: 0.05, atkCd: 0.5,
    basic: def.basic, skills: def.skills ? [...def.skills] : [], ddCharges: 0, minion: { owner: u.id, time: e.sec },
    ...(def.skills ? { cd: Object.fromEntries(def.skills.map(id => [id, def.first ?? 1])) } : {}),
    ...(def.taunt && (CREATURE_RULES.taunt || !tier) ? { taunt: true } : {}),
    ...(def.look ? { look: { ...def.look } } : {}),
    ...(u.squad ? { squad: u.squad } : {}),
  });
  if (def.guard) m.buffs = [{ id: 'guard', time: e.sec, pct: def.guard }];
  if (s.dealt) m.ccDr = { n: 0, t: 0 };
  s.units.push(m);
  ev.push({ t: 'summon', unit: m.id, owner: u.id, minion: def.id });
  return m;
}

function rageMul(s: BattleState, u: Unit) {
  return u.side === 'e' || s.mirror ? 1 + s.rage : 1;
}

/** PvP sudden death (PVP_RULES.sd): the share armour / resist are worth now (1 outside PvP and before it starts) */
export const sdDef = (s: BattleState) => (s.sd ? Math.max(0, 1 - PVP_RULES.sd.def * s.sd) : 1);
/** PvP sudden death: the share healing, life steal, regeneration and barrier gained are worth now */
export const sdHeal = (s: BattleState) => (s.sd ? Math.max(0, 1 - PVP_RULES.sd.heal * s.sd) : 1);
/** PvP sudden death: the share life steal and drain are worth now */
export const sdDrain = (s: BattleState) => (s.sd ? Math.max(0, 1 - PVP_RULES.sdDrain * s.sd) : 1);

/**
 * Every PvP fight's setup (BattleState.mirror), called by each mode's create function once the units stand: start
 * barriers are cut to PVP_RULES.startBarrier, every unit carries a control diminishing-returns counter, and the
 * damage tally of the time-out tiebreak starts.
 */
/** a class's PvP tools (applyPvpRules; the knight guide shows them): archetype, damage-dealer opening, spell rider, tuning */
export function pvpKitOf(classId: string, melee: boolean): { arch?: Unit['arch']; dps: boolean; rider?: RiderId; tune?: [number, number]; back?: boolean; offHand?: boolean } {
  const c = CLASSES[classId];
  if (!c) return { dps: false };
  // the assassin's hunt is for its melee blades: an assassin-family tank holds the line, a ranged one stays behind
  const arch = c.family === 'assassin' && melee && c.role !== 'Tank' && c.role !== 'Support' ? 'assassin' as const
    : c.family === 'ranged' && !melee ? 'ranged' as const
    // every melee knight that does not hold the line (no taunt: not a tank, not of the guardian family) fights its way in
    : melee && (c.role === 'DPS' || c.role === 'Hybrid' || ((c.role === 'Control' || c.role === 'Support') && c.family !== 'guardian')) ? 'breaker' as const : undefined;
  return { arch, dps: c.role === 'DPS', rider: c.family in SPELL_RIDER ? c.family as RiderId : undefined, tune: PVP_TUNE[classId],
    back: !melee, offHand: PVP_RULES.strongHand && offHanded(classId) };
}

/** a class whose blows (skills or basic attack) are of the type its stats raise less (PVP_RULES.strongHand helps it):
 *  by the class's base STR against INT */
export function offHanded(classId: string): boolean {
  const c = CLASSES[classId];
  const phys = c.base.STR >= c.base.INT;
  const basic = SKILLS[c.basic ?? (c.range === 'melee' ? 'BASIC_MELEE' : 'BASIC_RANGED')];
  return [...c.skills.map(id => SKILLS[id]), basic].some(sk => sk?.effects.some(e => e.kind === 'damage' && (e.type === 'physical') !== phys));
}

export function applyPvpRules(s: BattleState, parties: PartyMember[][] = [], field = false) {
  // the family tools and their HP once per fight (a second call only re-applies the caps)
  if (!s.dealt) {
    // each knight's level (the tuning table goes by level); a knight not found counts as Lv.100
    const lv = new Map<string, number>();
    for (const p of parties) for (const m of p) lv.set(m.knight.uuid, m.knight.level);
    // gear HP: what a knight's bonus adds to its body's max HP counts at PVP_RULES.gearHp by level
    const G = PVP_RULES.gearHp;
    const kn = new Map<string, KnightInstance>();
    for (const p of parties) for (const m of p) kn.set(m.knight.uuid, m.knight);
    const gear = { t: 'gearHp' as const, units: [] as string[], pct: [] as number[] };
    if (G.lo !== 1 || G.hi !== 1) for (const u of s.units) {
      const k = !u.minion && u.knightUuid ? kn.get(u.knightUuid) : undefined;
      if (!k) continue;
      const [a, b] = PVP_TUNE_LV, x = Math.max(0, Math.min(1, (k.level - a) / (b - a)));
      const body = Math.floor(derive(k).maxHp * TUNE.hpScale);
      const share = G.lo + (G.hi - G.lo) * x;
      if (u.maxHp <= body) continue;
      const cut = Math.floor((u.maxHp - body) * (1 - share));
      if (cut <= 0) continue;
      u.maxHp = Math.max(1, u.maxHp - cut); u.hp = Math.max(1, Math.min(u.maxHp, u.hp - cut));
      gear.units.push(u.id); gear.pct.push(Math.round(100 * share));
    }
    if (gear.units.length) (s.startEv ??= []).push(gear);
    for (const u of s.units) {
      const kit = u.minion || u.boss ? undefined : pvpKitOf(u.defId, u.melee);
      if (kit?.arch) u.arch = kit.arch;
      if (kit?.dps) u.dps = true;
      if (kit?.rider) u.rider = kit.rider;
      const fix = kit && PVP_KIT[u.defId];
      if (fix) {
        const sv = { ...(u.sv ?? {}) };
        for (const [id, f] of Object.entries(fix)) { const b = skillOf(u, id); if (b) sv[id] = { ...b, effects: f(b.effects) }; }
        u.sv = sv;
      }
      // skill growth (PVP_SKILL_GROWTH): the rarity share of skill power and each skill level's step, times 1 + g
      const g = kit ? pvpGrowthOf(u.defId) : 0;
      if (g) {
        if (u.mod.skill) u.mod.skill *= 1 + g;
        if (u.sv) {
          const sv = { ...u.sv };
          for (const [id, d] of Object.entries(sv)) {
            const sl = d.variant?.lv ?? 1;
            if (sl <= 1) continue;
            const c = JSON.parse(JSON.stringify(d)) as SkillDef;
            scaleDef(c, (1 + (lvMul(sl) - 1) * (1 + g)) / lvMul(sl));
            sv[id] = c;
          }
          u.sv = sv;
        }
      }
      if (kit) { const [a, b] = PVP_TUNE_LV; u.lvX = Math.max(0, Math.min(1, ((lv.get(u.knightUuid ?? '') ?? b) - a) / (b - a))); }
      const L = PVP_RULES.lsLv;
      if (kit && u.mod.lifesteal && (L.lo !== 1 || L.hi !== 1)) u.mod.lifesteal *= L.lo + (L.hi - L.lo) * u.lvX!;
      if (kit && !u.melee && repelOn()) u.repel = {};
      const tune = (kit?.tune ? pvpTuneAt(u.defId, lv.get(u.knightUuid ?? '') ?? PVP_TUNE_LV[1]) : 0) + (kit ? PVP_MODE_TUNE[u.defId]?.[field ? 1 : 0] ?? 0 : 0);
      const hp = (u.arch === 'assassin' ? ARCH.assassin.hp : u.arch === 'breaker' ? ARCH.breaker.hp : 0) + tune;
      if (hp) { const add = Math.floor(u.maxHp * hp); u.maxHp = Math.max(1, u.maxHp + add); u.hp = Math.max(1, u.hp + add); }
      // attack: physical, magic and WIS (heals and shields) alike
      if (tune) { const f = 1 + tune; u.patk = Math.max(1, Math.floor(u.patk * f)); u.matk = Math.max(1, Math.floor(u.matk * f)); u.wis = Math.max(1, Math.floor(u.wis * f)); }
    }
    // archers: no thinner than ARCH.ranged.hpFloor of the fight's mean knight
    const ks = s.units.filter(u => !u.minion && !u.boss);
    const mean = ks.reduce((n, u) => n + u.maxHp, 0) / Math.max(1, ks.length);
    // a team with no front-liner (no knight that taunts): its back-liners stand at ARCH.repel.hpFloor of the mean
    const open = new Set(ks.filter(u => !ks.some(f => f.side === u.side && f.taunt)).map(u => u.side));
    const cover = ks.filter(u => PVP_RULES.cover && !u.melee && ks.some(f => f.side === u.side && f.melee));
    for (const u of cover) u.covered = true;
    // the unguarded back line (PVP_RULES.unguarded): non-DPS knights of a team with no melee knight, by level
    const U = PVP_RULES.unguarded;
    if (U.lo) for (const u of ks) {
      if (u.melee || u.lvX === undefined || CLASSES[u.defId]?.role === 'DPS' || ks.some(f => f.side === u.side && f.melee)) continue;
      const [a0, b0] = PVP_TUNE_LV, lvl = a0 + (b0 - a0) * u.lvX, x = Math.max(0, Math.min(1, (lvl - a0) / (U.to - a0)));
      const b = U.lo * (1 - x);
      if (b > 0) u.alone = b;
    }
    // front-liners: resist (PVP_RULES.ward), the phalanx (wall), defences into blows (bulk), the grind
    const R = PVP_RULES;
    for (const u of ks) {
      const fronts = ks.filter(f => f.side === u.side && f.taunt).length;
      const per = field ? R.wall.field : R.wall.lane;
      let w = per && fronts >= R.wall.min && (u.taunt || R.wall.all) ? per * (fronts - R.wall.min + 1) : 0;
      if (u.taunt && R.bulk) w += R.bulk * (Math.min(u.armor, CAPS.def) + Math.min(u.resist, CAPS.def)) / 500;
      if (w) u.wall = w;
      if (u.taunt && (R.ward.res || R.ward.cap)) u.ward = true;
      if (u.taunt && R.grind.per) u.grind = true;
      if (u.taunt && R.firm.min && fronts >= R.firm.min && (!field || R.firm.field)) u.firm = true;
      else if (u.taunt && R.firm.min && fronts >= R.firm.min && field && R.petFree.field) u.firmPets = true;
      const hu = field ? R.huddle.field : R.huddle.lane;
      if (u.taunt && hu && fronts >= R.huddle.min) u.huddle = hu;
      const sm = field ? R.smash.field : R.smash.lane;
      if (u.taunt && sm && fronts >= R.smash.min) u.smash = sm;
      if (u.taunt && (R.aim.evade < 1 || R.aim.hit) && fronts >= R.aim.min) u.aim = true;
    }
    if (cover.length) (s.startEv ??= []).push({ t: 'cover', units: cover.map(u => u.id), pct: Math.round(100 * PVP_RULES.cover) });
    for (const u of ks) {
      const floor = Math.max(u.arch === 'ranged' ? ARCH.ranged.hpFloor : 0, !u.melee && open.has(u.side) ? ARCH.repel.hpFloor : 0);
      if (u.maxHp >= mean * floor) continue;
      const add = Math.floor(mean * floor) - u.maxHp;
      u.maxHp += add; u.hp += add;
    }
    // the PvP clock by level (PVP_RULES.pull)
    const lx = ks.filter(u => u.lvX !== undefined);
    const mx = lx.reduce((n, u) => n + u.lvX!, 0) / Math.max(1, lx.length);
    const P = PVP_RULES.pull;
    if (P.rage) s.ragePull = P.rage * mx;
    if (P.sd) s.sdPull = P.sd * mx;
    const T = PVP_RULES.tempo;
    if (T.hp) {
      const f = 1 - T.hp * mx;
      for (const u of ks) { u.maxHp = Math.max(1, Math.floor(u.maxHp * f)); u.hp = Math.max(1, Math.min(u.maxHp, Math.floor(u.hp * f))); u.barrier = Math.floor(u.barrier * f); }
      if (T.keep) s.hpKeep = 1 / f;
    }
  }
  for (const u of s.units) {
    const cap = Math.floor(u.maxHp * PVP_RULES.startBarrier);
    if (u.barrier > cap) u.barrier = cap;
    u.ccDr = { n: 0, t: 0 };
    u.mod.evade = Math.min(CAPS.evade, u.mod.evade);
    u.mod.lifesteal = Math.min(CAPS.lifesteal, u.mod.lifesteal);
    u.mod.regen = Math.min(CAPS.regen, u.mod.regen);
    u.mod.critDmg = Math.min(CAPS.critDmg, u.mod.critDmg);
    if (u.mod.thorns) u.mod.thorns = Math.min(CAPS.thorns, u.mod.thorns);
  }
  s.dealt = {};
}

/** the sudden death clock of a PvP fight, once per tick: `clock` = seconds of fight, `start` = when the rage starts */
export function suddenDeath(s: BattleState, clock: number, start: number, ev: BattleEvent[]) {
  if (!s.mirror || !s.dealt) return;
  if (s.startEv) { ev.push(...s.startEv); s.startEv = undefined; }
  const step = clock > start ? Math.floor((clock - start) / 10 + 1) : 0;
  if (step <= (s.sd ?? 0)) return;
  const before = sdHeal(s);
  s.sd = step;
  // barriers standing shrink with what barriers are worth now
  const k = before > 0 ? sdHeal(s) / before : 0;
  for (const u of s.units) if (u.alive && u.barrier > 0) u.barrier = Math.floor(u.barrier * k);
  ev.push({ t: 'sudden', step, def: Math.round(100 * sdDef(s)), heal: Math.round(100 * sdHeal(s)) });
}

/** PvP: `n` damage (HP and barrier) dealt by `side` (the time-out tiebreak); nothing outside PvP */
function credit(s: BattleState, side: Side | undefined, n: number) {
  if (!s.dealt || !side || n <= 0) return;
  s.dealt[side] = (s.dealt[side] ?? 0) + n;
}

/** count HP a unit lost to a foe (presentation only: Unit.tally.taken) */
export function took(u: Unit, n: number) {
  if (n > 0) u.tally.taken = (u.tally.taken ?? 0) + n;
}

export function lethal(s: BattleState, tgt: Unit, ev: BattleEvent[], killer?: Unit) {
  if (tgt.hp > 0) return;
  // ไม่มีวันล้ม (undying): a charge holds the unit at 1 HP instead of falling (no revive)
  const ud = tgt.buffs?.find(b => b.id === 'undying' && (b.charges ?? 0) > 0);
  if (ud) {
    ud.charges = (ud.charges ?? 1) - 1;
    tgt.hp = 1;
    ev.push({ t: 'undying', unit: tgt.id });
    if (!ud.charges) { tgt.buffs = tgt.buffs!.filter(b => b !== ud); ev.push({ t: 'buff', unit: tgt.id, buff: 'undying', on: false, pct: 0 }); }
    return;
  }
  // rebirth (a boss's own, once): the fatal blow leaves an egg that hatches unless it is broken in time.
  // Knights never come back (there is no revive on the player side)
  if (tgt.rebirth && tgt.side === 'e') {
    const rb = tgt.rebirth;
    tgt.rebirth = undefined;
    tgt.hp = Math.max(1, Math.floor(tgt.maxHp * rb.hp));
    tgt.egg = { time: rb.sec, heal: rb.heal, skill: rb.skill, name: rb.name };
    tgt.statuses = [];
    tgt.barrier = 0;
    tgt.action = undefined;
    tgt.buffs = (tgt.buffs ?? []).filter(b => b.id !== 'atk' && b.id !== 'guard' && b.id !== 'phase');
    ev.push({ t: 'gimmick', unit: tgt.id, kind: 'egg' });
    return;
  }
  if (tgt.side === 'p' && tgt.ddCharges > 0) {
    tgt.ddCharges--;
    tgt.deathsDoor = true;
    tgt.hp = 1;
    ev.push({ t: 'deathsdoor', unit: tgt.id });
    return;
  }
  tgt.hp = 0;
  tgt.alive = false;
  tgt.statuses = [];
  tgt.barrier = 0;
  tgt.action = undefined;
  for (const u of s.units) {
    if (u.guardedBy === tgt.id) u.guardedBy = undefined;
    if (u.target === tgt.id) u.target = undefined;
  }
  if (killer) killer.tally.kills++;
  ev.push({ t: 'death', unit: tgt.id, killer: killer?.id });
  // twin link: the surviving twin is enraged and healed
  if (tgt.twin) for (const o of s.units) {
    if (!o.alive || !o.twin || o.side !== tgt.side) continue;
    addBuff(o, 'atk', TWIN.atk, TWIN.sec / STATUS_SEC, undefined, ev);
    if (TWIN.ramp > 0) o.grief = true;
    const real = Math.min(Math.floor(o.maxHp * TWIN.heal * healMul(s, o)), o.maxHp - o.hp);
    if (real > 0) { o.hp += real; ev.push({ t: 'heal', unit: o.id, amount: real, hp: o.hp }); }
    if (o.pattern) o.pattern.every *= TWIN.hasten;
    ev.push({ t: 'gimmick', unit: o.id, kind: 'twin' });
  }
  // โชคชะตา: a kill restores a share of the killer's max HP
  if (killer?.mod.killHeal && killer.alive && killer.side !== tgt.side) {
    const real = Math.min(Math.floor(killer.maxHp * killer.mod.killHeal * healMul(s, killer)), killer.maxHp - killer.hp);
    if (real > 0) { killer.hp += real; killer.tally.heal += real; ev.push({ t: 'heal', unit: killer.id, amount: real, hp: killer.hp }); }
  }
}

/**
 * The armour (physical) or resist (magic) a blow from `src` meets on `tgt`: in PvP counted up to CAPS.def, then cut by
 * penetration (armour: the skill's ignoreArmor + armour penetration; resist: resist penetration; at most 80%, in PvP
 * at most PVP_RULES.penCap on a front-liner), by
 * แยกเกราะ (sunder: -25% while it lasts) and in PvP by the sudden death. `bare`: a counter blow (vigil), which only
 * ever met armour and sunder.
 */
export function defence(s: BattleState, src: Unit, tgt: Unit, type: 'physical' | 'magic', ignore: number, bare = false): number {
  const phys = type === 'physical';
  let d = phys ? tgt.armor : tgt.resist;
  if (s.dealt) {
    const W = !phys && tgt.ward ? PVP_RULES.ward : undefined;
    d = W ? Math.min(d * (1 + W.res), CAPS.def + W.cap) : Math.min(d, CAPS.def);
  }
  const open = src.openUntil !== undefined && src.openUntil > s.time ? ARCH.opening.pen : 0;
  const pc = s.dealt && (!PVP_RULES.penFront || tgt.taunt) ? PVP_RULES.penCap : 0.8;
  if (!bare) d *= 1 - Math.min(pc, (phys ? ignore + src.mod.armorPen : src.mod.resPen ?? 0) + open);
  if (has(tgt, 'sunder')) d *= 0.75;
  return d * sdDef(s);
}

/** a critical hit's multiplier (in PvP blunted by the target's heft, HEFT) */
export const critMul = (s: BattleState, src: Unit, tgt: Unit, type: 'physical' | 'magic') => {
  const m = 1.5 + src.mod.critDmg;
  if (!s.dealt || !HEFT.per) return m;
  const cut = Math.min(HEFT.max, Math.max(0, (type === 'physical' ? tgt.armor : tgt.resist) - CAPS.def) / HEFT.per);
  return 1 + (m - 1) * (1 - cut);
};
function hit(s: BattleState, rng: Rng, src: Unit, tgt0: Unit, sk: SkillDef, e: Extract<Effect, { kind: 'damage' }>, ev: BattleEvent[]) {
  let tgt = tgt0;
  const ghost = Math.min(1, e.ghost ?? 0);
  if (tgt.guardedBy && ghost < 1) {
    const g = byId(s, tgt.guardedBy);
    tgt.guardedBy = undefined;
    if (g.alive && g.id !== src.id) {
      ev.push({ t: 'intercept', unit: tgt.id, by: g.id });
      g.tally.guarded++;
      tgt = g;
    }
  }
  // ร่างเงา (phase): a charge slips the whole blow, before any roll
  const ph = tgt.buffs?.find(b => b.id === 'phase' && (b.charges ?? 0) > 0);
  if (ph && src.side !== tgt.side) {
    ph.charges = (ph.charges ?? 1) - 1;
    if (!ph.charges) { tgt.buffs = tgt.buffs!.filter(b => b !== ph); ev.push({ t: 'buff', unit: tgt.id, buff: 'phase', on: false, pct: 0 }); }
    ev.push({ t: 'miss', unit: tgt.id, source: src.id });
    return;
  }
  // ทรายบังตา (blind): a third of the blinded unit's blows (spells too) go wide
  if (has(src, 'blind') && !rng.chance(0.67)) { ev.push({ t: 'miss', unit: tgt.id, source: src.id }); return; }
  if (e.type === 'physical') {
    let chance = Math.min(1, Math.max(0.6, 0.92 + (src.dex - tgt.agi) * 0.005)), evade = tgt.mod.evade;
    if (src.aim) { chance = Math.max(chance, PVP_RULES.aim.hit); evade = Math.min(evade, PVP_RULES.aim.evade); }
    if (!rng.chance(chance * (1 - evade))) { ev.push({ t: 'miss', unit: tgt.id, source: src.id }); return; }
  }
  const atk = atkFor(s, src, e.type) * (has(src, 'weaken') ? 0.8 : 1) * (has(src, 'fear') ? 0.75 : 1) * (1 + buffPct(src, 'atk'));
  const def = defence(s, src, tgt, e.type, e.ignoreArmor ?? 0);
  const crit = rng.chance(src.crit + (e.markCrit && has(tgt, 'mark') ? e.markCrit : 0));
  let mods = rageMul(s, src) * (0.95 + rng.next() * 0.1);
  if (has(tgt, 'mark')) mods *= 1.15 + (e.markBonus ?? 0);
  if (has(tgt, 'curse')) mods *= 1.1;
  if (e.stackBonus) {
    const st = tgt.statuses.find(x => x.id === e.stackBonus!.status);
    if (st) mods *= 1 + e.stackBonus.per * st.stacks;
  }
  if (tgt.boss && src.mod.bossDmg) mods *= 1 + src.mod.bossDmg;
  // a broken boss (BREAK) reels open to every blow
  if (tgt.boss && has(tgt, 'stagger')) mods *= 1 + BREAK.dmgTaken;
  if (e.undeadBonus && tgt.side === 'e' && ENEMIES[tgt.defId]?.undead) mods *= 1 + e.undeadBonus;
  if (e.execute) mods *= 1 + e.execute * (1 - hpPct(tgt));
  // ล่าเป็นฝูง (pack hunt): each packmate close to the prey adds to the bite
  if (e.pack) mods *= 1 + e.pack * s.units.filter(a => a.alive && a !== src && a.side === src.side && !a.minion && dist(a, tgt) <= 130).length;
  if (e.rage) mods *= 1 + e.rage * (1 - hpPct(src));
  // แค้นจากหลุม (vengeance): every fallen comrade sharpens the blow
  if (e.avenge) mods *= 1 + e.avenge * s.units.filter(a => !a.alive && a.side === src.side && !a.minion).length;
  // บุกทะลวง (cavalry charge): the first clash of the battle hits hardest
  if (e.charge && s.time < 8) mods *= 1 + e.charge;
  // ดาบผู้โดดเดี่ยว (lone blade): every empty place beside the ronin sharpens the cut
  if (e.lone) mods *= 1 + e.lone * Math.max(0, 4 - s.units.filter(a => a.alive && a !== src && a.side === src.side && !a.minion).length);
  // เครื่องจักรอุ่นเครื่อง (warm-up): every 10 seconds of battle adds a step, three steps at most
  if (e.ramp) mods *= 1 + e.ramp * Math.min(3, Math.floor(s.time / 10));
  // แรงโน้มถ่วง (gravity): the fuller the target, the harder the star falls on it
  if (e.gravity) mods *= 1 + e.gravity * hpPct(tgt);
  // จุดอ่อน (exploit): each different ailment on the target is a weakness the tactician presses
  if (e.exploit) mods *= 1 + e.exploit * Math.min(3, new Set(tgt.statuses.map(x => x.id)).size);
  // พลังตำนาน (mythic surge): the fuller the caster's ultimate gauge, the harder the blow
  if (e.surge) mods *= 1 + e.surge * Math.min(1, src.energy / 100);
  if (src.mod.skill && sk.id !== src.basic) mods *= 1 + src.mod.skill;
  mods *= ultMul(src, sk);
  // PvP archetype tools (ARCH)
  if (src.arch === 'assassin') {
    if (hpPct(tgt) < ARCH.assassin.below) mods *= 1 + ARCH.assassin.execute;
    if (tgt.barrier > 0) mods *= 1 + ARCH.assassin.barrier;
  } else if (src.arch === 'ranged' && dist(src, tgt) > ARCH.ranged.farDist) mods *= 1 + ARCH.ranged.far;
  else if (src.arch === 'breaker' && tgt.barrier > 0) mods *= 1 + ARCH.breaker.barrier;
  if (src.covered && e.type === 'magic') mods *= 1 - PVP_RULES.cover;
  if (src.alone && e.type === 'magic') mods *= 1 - src.alone;
  if (tgt.huddle && areaHit && e.type === 'magic') mods *= 1 - tgt.huddle;
  if (src.wall) mods *= 1 + src.wall;
  if (src.grind) { const R = PVP_RULES.grind; mods *= 1 + Math.min(R.max, R.per * Math.floor(s.time / 10)); }
  const spell = src.rider && e.type === 'magic' && sk.id !== src.basic;
  if (spell && src.rider === 'arcane' && tgt.barrier > 0) mods *= 1 + SPELL_RIDER.arcane.bonus;
  if (src.mod.lowHpDmg && src.hp < src.maxHp * 0.5) mods *= 1 + src.mod.lowHpDmg;
  if (src.mod.vengeance && s.units.some(a => a.side === src.side && !a.alive && !a.minion)) mods *= 1 + src.mod.vengeance;
  let raw = Math.max(1, Math.floor((atk * e.coef * 100) / (100 + def) * (crit ? critMul(s, src, tgt, e.type) : 1) * mods));
  // เพลิงพิพากษา: a share of the hit again as true damage (after armour, so armour never reduces it)
  if (src.mod.trueDmg) raw += Math.floor(raw * src.mod.trueDmg);
  // big boss ward (core/depth.ts): a share of magic shrugged off, and the crowd rule (fewer blows land the more attackers surround it)
  const dw = tgt.depthWard;
  if (dw && src.side !== tgt.side) {
    if (e.type === 'magic' && dw.mres) raw = Math.max(1, Math.floor(raw * (1 - dw.mres)));
    if (dw.crowd) {
      dw.seen[src.id] = s.time;
      let n = 0;
      for (const k in dw.seen) if (s.time - dw.seen[k] <= CROWD.window) n++; else delete dw.seen[k];
      if (n > CROWD.free) raw = Math.max(1, Math.floor(raw * (1 - Math.min(CROWD.max, dw.crowd * (n - CROWD.free)))));
    }
  }
  // no single boss blow fells a healthy knight (BOSS_CC.hitCap)
  if (src.boss && !tgt.boss && tgt.side !== src.side) raw = Math.min(raw, Math.max(1, src.hitCap ?? 0, Math.floor(tgt.maxHp * BOSS_CC.hitCap)));
  // เกล็ดโบราณ / ปราการขุนเขา: damage reduction (capped at 75%, GDD ch.11)
  // โล่หอคอย (shelter): shots and spells from range land softer
  if (!src.melee) { const sh = buffPct(tgt, 'shelter'); if (sh) raw = Math.max(1, Math.floor(raw * (1 - Math.min(0.6, sh)))); }
  // stone form: the blow cracks the stone (break meter, by damage before the stone soaks it), then is soaked
  const stone = buffPct(tgt, 'stone');
  if (stone && src.side !== tgt.side) {
    const crack = raw / (tgt.maxHp * STONE.crack) * 100;
    raw = Math.max(1, Math.floor(raw * (1 - stone)));
    breakBoss(tgt, crack, ev);
  }
  // ghost shot: its share of the hit passes through guard buffs and barriers
  const dr = buffPct(tgt, 'guard') * (1 - ghost) * (src.arch === 'breaker' ? 1 - ARCH.breaker.guard : 1);
  if (dr) raw = Math.max(1, Math.floor(raw * (1 - Math.min(0.75, dr))));
  let absorbed = Math.min(tgt.barrier, Math.floor(raw * (1 - ghost))), dmg = raw - absorbed;
  if (src.smash && absorbed > 0) {
    // PvP smash (PVP_RULES.smash): the barrier takes the blow `x` harder, the HP behind it what the barrier did not stop
    const bm = 1 + src.smash;
    absorbed = Math.min(tgt.barrier, Math.floor(raw * (1 - ghost) * bm));
    dmg = Math.max(0, raw - Math.ceil(absorbed / bm));
  }
  tgt.barrier -= absorbed;
  credit(s, src.side, absorbed + Math.min(dmg, Math.max(0, tgt.hp)));
  tgt.hp -= dmg;
  took(tgt, dmg);
  src.tally.dmg += dmg;
  const steal = src.mod.lifesteal + (e.drain ?? 0);
  if (steal && src.alive && dmg > 0) {
    const real = Math.min(Math.floor(dmg * steal * drainMul(s, src)), src.maxHp - src.hp);
    if (real > 0) { src.hp += real; src.tally.heal += real; ev.push({ t: 'heal', unit: src.id, amount: real, hp: src.hp }); }
  }
  const heavy = !!sk.ultimate || e.coef >= 1.5 || crit;
  if (heavy && sk.ultimate && !tgt.boss) geo.knock(src, tgt, 70);
  ev.push({ t: 'damage', unit: tgt.id, source: src.id, skill: sk.id, amount: dmg, absorbed, crit, hp: Math.max(0, tgt.hp), heavy });
  // เปลือกผลึก (crystal shell): a critical hit grows a fresh barrier on its wearer
  if (crit && tgt.hp > 0) {
    const cr = buffPct(tgt, 'crystal');
    // PvP: one shell per PVP_RULES.crystalGap seconds on a unit
    const ready = !s.dealt || tgt.crystalAt === undefined || s.time - tgt.crystalAt >= PVP_RULES.crystalGap;
    if (cr && ready) { if (s.dealt) tgt.crystalAt = s.time; const amt = Math.floor(tgt.maxHp * cr * barrierMul(s, tgt)); tgt.barrier += amt; ev.push({ t: 'barrier', unit: tgt.id, amount: amt, total: tgt.barrier }); }
  }
  if (tgt.hp > 0 && src.side !== tgt.side) {
    if (spell) spellRider(s, src, tgt, ev);
    // a back-liner's repel: a melee knight's blow sets it off
    if (tgt.repel && src.melee && !src.minion && (tgt.repel.at === undefined || s.time - tgt.repel.at >= ARCH.repel.gap)) repel(s, tgt, ev);
    // pinning shot: an archer's blow slows an enemy melee knight closing in
    if (src.arch === 'ranged' && tgt.melee && !tgt.minion && dist(src, tgt) <= ARCH.ranged.pinDist && (src.pinAt === undefined || s.time - src.pinAt >= ARCH.ranged.pinGap)) {
      src.pinAt = s.time;
      addStatus(tgt, 'slow', ARCH.ranged.pin, 1, 0, ev, false, src.side);
    }
  }
  if (tgt.hp > 0) tgt.energy = Math.min(100, tgt.energy + 4 * (1 + tgt.mod.energy));
  // ดูดวิญญาณ (spirit drain): tear ultimate energy out of the target into the caster
  if (e.sap && tgt.hp > 0 && !tgt.boss && (e.sapChance === undefined || rng.chance(e.sapChance))) {
    const took = Math.min(tgt.energy, e.sap);
    tgt.energy -= took;
    // a creature's drain feeds its summoner
    const to = src.minion ? s.units.find(o => o.id === src.minion!.owner && o.alive) : src;
    if (!sk.ultimate && to && src.alive) to.energy = Math.min(100, to.energy + took);
  }
  lethal(s, tgt, ev, src);
  // เก็บเกี่ยว (harvest): felling the target refills the reaper's ultimate
  if (e.killEnergy && !tgt.alive && src.alive && !sk.ultimate) src.energy = Math.min(100, src.energy + e.killEnergy);
  // หนามสะท้อน: melee blows (incl. what a barrier soaked) bounce back; never crits, never reflected again
  if (tgt.mod.thorns && src.melee && src.alive && src.side !== tgt.side && raw > 0) {
    const back = Math.floor(raw * tgt.mod.thorns);
    if (back > 0) {
      const soak = Math.min(src.barrier, back);
      src.barrier -= soak;
      credit(s, tgt.side, soak + Math.min(back - soak, Math.max(0, src.hp)));
      src.hp -= back - soak;
      took(src, back - soak);
      tgt.tally.dmg += back - soak;
      ev.push({ t: 'damage', unit: src.id, source: tgt.id, amount: back - soak, absorbed: soak, crit: false, hp: Math.max(0, src.hp), reflect: true });
      lethal(s, src, ev, tgt);
    }
  }
  // big boss ward reflect (core/depth.ts): a share of every blow bounces back, at most `cap` of the attacker's max HP per blow
  if (dw?.reflect && src.alive && src.side !== tgt.side && raw > 0) {
    const back = Math.min(Math.floor(raw * dw.reflect), Math.floor(src.maxHp * dw.cap));
    if (back > 0) {
      const soak = Math.min(src.barrier, back);
      src.barrier -= soak;
      credit(s, tgt.side, soak + Math.min(back - soak, Math.max(0, src.hp)));
      src.hp -= back - soak;
      took(src, back - soak);
      tgt.tally.dmg += back - soak;
      ev.push({ t: 'damage', unit: src.id, source: tgt.id, amount: back - soak, absorbed: soak, crit: false, hp: Math.max(0, src.hp), reflect: true });
      lethal(s, src, ev, tgt);
    }
  }
  // กระจกสะท้อน (reflect buff): any hit bounces back, capped at 10% of the holder's max HP per hit
  const rf = buffPct(tgt, 'reflect');
  if (rf && src.alive && src.side !== tgt.side && raw > 0) {
    const back = Math.min(Math.floor(raw * rf), Math.floor(tgt.maxHp * (s.dealt ? PVP_RULES.reflectCap : 0.1)));
    if (back > 0) {
      const soak = Math.min(src.barrier, back);
      src.barrier -= soak;
      credit(s, tgt.side, soak + Math.min(back - soak, Math.max(0, src.hp)));
      src.hp -= back - soak;
      took(src, back - soak);
      tgt.tally.dmg += back - soak;
      ev.push({ t: 'damage', unit: src.id, source: tgt.id, amount: back - soak, absorbed: soak, crit: false, hp: Math.max(0, src.hp), reflect: true });
      lethal(s, src, ev, tgt);
    }
  }
  vigil(s, src, tgt, ev);
}

/** ARCH.repel has any effect */
const repelOn = () => { const W = ARCH.repel; return W.knock > 0 || W.chill > 0 || W.freeze > 0 || W.barrier > 0; };
/** PvP: a back-liner's repel (ARCH.repel) answers a melee blow */
function repel(s: BattleState, u: Unit, ev: BattleEvent[]) {
  const W = ARCH.repel;
  u.repel!.at = s.time;
  const pushed: string[] = [];
  for (const f of enemyKnightsOf(s, u.side)) {
    if (!f.melee || dist(u, f) > W.radius + f.bw) continue;
    pushed.push(f.id);
    if (W.knock) geo.knock(u, f, W.knock);
    if (W.chill) addStatus(f, 'chill', W.chill / STATUS_SEC, 1, 0, ev, false, u.side);
    if (W.freeze) {
      addStatus(f, 'freeze', W.freeze / STATUS_SEC, 1, 0, ev, false, u.side);
      if (has(f, 'freeze') && f.action && !f.action.resolved) { f.action = undefined; ev.push({ t: 'interrupt', unit: f.id }); }
    }
  }
  const amt = W.barrier ? Math.floor(u.maxHp * W.barrier * barrierMul(s, u)) : 0;
  if (amt > 0) { u.barrier += amt; ev.push({ t: 'barrier', unit: u.id, amount: amt, total: u.barrier }); }
  ev.push({ t: 'repel', unit: u.id, pushed, barrier: amt });
}

/** a PvP spell rider (SPELL_RIDER) after a skill's magic blow landed on `tgt` */
function spellRider(s: BattleState, src: Unit, tgt: Unit, ev: BattleEvent[]) {
  switch (src.rider) {
    case 'elemental': {
      const R = SPELL_RIDER.elemental;
      addStatus(tgt, 'chill', R.chill, 1, 0, ev, false, src.side);
      const ch = tgt.statuses.find(x => x.id === 'chill');
      if (ch && ch.stacks >= R.stacks) {
        tgt.statuses = tgt.statuses.filter(x => x !== ch);
        ev.push({ t: 'status', unit: tgt.id, status: 'chill', on: false, stacks: 0 });
        addStatus(tgt, 'freeze', R.freeze / STATUS_SEC, 1, 0, ev, false, src.side);
        if (has(tgt, 'freeze') && tgt.action && !tgt.action.resolved) { tgt.action = undefined; ev.push({ t: 'interrupt', unit: tgt.id }); }
      }
      break;
    }
    case 'arcane': {
      const burn = Math.floor(tgt.barrier * SPELL_RIDER.arcane.burn);
      if (burn > 0) { tgt.barrier -= burn; credit(s, src.side, burn); ev.push({ t: 'strip', unit: tgt.id, barrier: burn }); }
      break;
    }
    case 'cosmic': addStatus(tgt, 'slow', SPELL_RIDER.cosmic.slow, 1, 0, ev, false, src.side); break;
    case 'holy': addStatus(tgt, 'stun', SPELL_RIDER.holy.stun, 1, 0, ev, false, src.side); break;
  }
}

/** เฝ้าระวัง (vigil): an ally holding vigil strikes back at a foe that just hit a teammate nearby.
 *  No rng (never misses or crits), once per second per holder, never triggers itself. */
function vigil(s: BattleState, src: Unit, tgt: Unit, ev: BattleEvent[]) {
  if (!src.alive || src.side === tgt.side) return;
  // ปฏิญาณสวนกลับ (riposte): the holder itself answers the blow
  const rp = buffPct(tgt, 'riposte');
  if (rp && tgt.alive && !(tgt.vigilCd ?? 0) && dist(tgt, src) <= 170) counter(s, tgt, src, rp, ev);
  for (const w of knights(s, tgt.side)) {
    if (w.id === tgt.id || (w.vigilCd ?? 0) > 0 || !src.alive) continue;
    const pct = buffPct(w, 'vigil');
    if (!pct || dist(w, src) > 170) continue;
    counter(s, w, src, pct, ev);
  }
}

function counter(s: BattleState, w: Unit, src: Unit, pct: number, ev: BattleEvent[]) {
  w.vigilCd = 1;
  const dmg0 = Math.max(1, Math.floor(w.patk * pct * 100 / (100 + defence(s, w, src, 'physical', 0, true))));
  const soak = Math.min(src.barrier, dmg0);
  src.barrier -= soak;
  credit(s, w.side, soak + Math.min(dmg0 - soak, Math.max(0, src.hp)));
  src.hp -= dmg0 - soak;
  took(src, dmg0 - soak);
  w.tally.dmg += dmg0 - soak;
  ev.push({ t: 'counter', unit: w.id, target: src.id });
  ev.push({ t: 'damage', unit: src.id, source: w.id, amount: dmg0 - soak, absorbed: soak, crit: false, hp: Math.max(0, src.hp) });
  lethal(s, src, ev, w);
}

/** set while applyEffects deals an area move's blows that caught more than one enemy knight (PVP_RULES.huddle) */
let areaHit = false;
/** Apply a skill's effects to the given targets (at impact / projectile arrival). */
export function applyEffects(s: BattleState, rng: Rng, u: Unit, sk: SkillDef, targets: Unit[], ev: BattleEvent[], hostileOnly = false) {
  // PvP: an area move loses PVP_RULES.area.per of its blows and of its ailments' time for every other knight it catches
  const A = PVP_RULES.area;
  const caught = s.dealt && A.per && targets.length > 1 ? targets.filter(t => !t.minion && t.side !== u.side).length : 1;
  const fall = caught > 1 ? Math.max(A.min, 1 - A.per * (caught - 1)) : 1;
  for (const e of sk.effects) {
    if (!u.alive && e.kind !== 'damage' && e.kind !== 'status') break;
    switch (e.kind) {
      case 'selfCost': {
        if (hostileOnly) break;
        const take = Math.min(Math.max(1, Math.floor(u.maxHp * e.pctMaxHp)), u.hp - 1);
        u.hp -= take;
        ev.push({ t: 'selfcost', unit: u.id, amount: take, hp: u.hp });
        break;
      }
      case 'damage': {
        const ee = fall < 1 ? { ...e, coef: e.coef * fall } : e;
        areaHit = caught > 1;
        for (let n = 0; n < (e.hits ?? 1); n++) for (const t of targets) if (t.alive && u.alive) hit(s, rng, u, t, sk, ee, ev);
        areaHit = false;
        break;
      }
      case 'status':
        for (const t of targets) {
          if (!t.alive || (e.chance !== undefined && !rng.chance(e.chance))) continue;
          // หายนะ (doom): the delayed blow is sized (after armour) when it is laid
          const pow = e.status === 'doom'
            ? Math.floor(atkFor(s, u, 'physical') * (e.coef ?? 1) * 100 / (100 + (s.dealt ? Math.min(t.armor, CAPS.def) : t.armor)))
            : Math.floor(atkFor(s, u, 'physical') * 0.25 * (e.status === 'burn' ? 1 + (u.mod.burnDmg ?? 0) : 1) * (e.coef ?? 1));
          addStatus(t, e.status, e.turns * (t.side !== u.side ? fall : 1), e.stacks ?? 1, pow, ev, u.boss || !!u.mobCc, s.dealt ? u.side : undefined);
          // ผนึกเวท (silence): a skill being wound up is lost
          if (e.status === 'silence' && has(t, 'silence') && t.action && !t.action.resolved && t.action.skill !== t.basic && !t.action.pattern) {
            t.action = undefined; ev.push({ t: 'interrupt', unit: t.id });
          }
        }
        break;
      case 'buff': {
        if (hostileOnly && e.to) break;
        const tg = e.to ? pickTargets(s, u, { ...sk, target: e.to }) : targets;
        for (const t of tg) {
          if (!t.alive) continue;
          const fam = e.family && CLASSES[t.defId]?.family === e.family;
          const oath = e.perDebuff ? e.perDebuff * t.statuses.length : 0;
          addBuff(t, e.buff, (fam ? e.famPct ?? e.pct : e.pct) + oath, e.turns, e.charges, ev);
        }
        break;
      }
      case 'stagger':
        for (const t of targets) {
          if (!t.alive) continue;
          // bosses are never stun-locked: stagger fills the break meter instead (BREAK)
          if (t.boss) { breakBoss(t, e.brk, ev); continue; }
          if (t.action && !t.action.resolved) { t.action = undefined; ev.push({ t: 'interrupt', unit: t.id }); }
          addStatus(t, 'stagger', e.sec / STATUS_SEC, 1, 0, ev);
        }
        break;
      case 'taunt': {
        if (hostileOnly) break;
        const pulled: string[] = [];
        for (const f of enemiesOf(s, u.side)) {
          if (!f.melee || dist(u, f) > e.radius || f.arch === 'assassin' || untaunted(f, u, true)) continue;
          f.target = u.id; f.spot = undefined;
          pulled.push(f.id);
        }
        ev.push({ t: 'taunt', unit: u.id, targets: pulled });
        break;
      }
      case 'summon':
        if (hostileOnly || !u.alive) break;
        summon(s, u, e, ev);
        break;
      case 'pull':
        for (const t of targets) {
          if (!t.alive || !u.alive) continue;
          // a boss does not move: the hook jars it instead (break)
          if (t.boss) { breakBoss(t, e.brk ?? BREAK.gain.pull ?? 0, ev); continue; }
          const [toX, toY] = geo.pullTo(u, t);
          if (Math.abs(toX - t.x) < 4 && Math.abs(toY - t.y) < 4) continue;
          ev.push({ t: 'pull', unit: t.id, by: u.id, fromX: t.x, fromY: t.y, toX, toY });
          t.x = toX; t.y = toY; t.spot = undefined; t.goal = undefined;
          if (t.action && !t.action.resolved) { t.action = undefined; ev.push({ t: 'interrupt', unit: t.id }); }
        }
        break;
      case 'energy':
        if (hostileOnly && e.to) break;
        for (const t of e.to ? pickTargets(s, u, { ...sk, target: e.to }) : targets) {
          if (!t.alive || t === u || t.side !== u.side) continue;
          const full = e.amount * (1 + (u.mod.skill ?? 0)), gain = Math.min(100 - t.energy, full);
          // PvP: energy that does not fit in the gauge (spill) shields the ally instead (PVP_RULES.spill)
          if (s.dealt && PVP_RULES.spill && full - Math.max(0, gain) >= 1) {
            const amt = Math.floor(t.maxHp * (full - Math.max(0, gain)) * PVP_RULES.spill * barrierMul(s, t) * PVP_RULES.mend.barrier);
            if (amt > 0) { t.barrier += amt; ev.push({ t: 'barrier', unit: t.id, amount: amt, total: t.barrier }); }
          }
          if (gain <= 0) continue;
          t.energy += gain;
          ev.push({ t: 'boon', unit: t.id, boon: 'energy', amount: Math.round(gain) });
        }
        break;
      case 'haste':
        if (hostileOnly && e.to) break;
        for (const t of e.to ? pickTargets(s, u, { ...sk, target: e.to }) : targets) {
          if (!t.alive || t.side !== u.side) continue;
          for (const k of Object.keys(t.cd)) t.cd[k] = Math.max(0, t.cd[k] - e.sec);
          ev.push({ t: 'boon', unit: t.id, boon: 'haste', amount: e.sec });
        }
        break;
      case 'strip':
        for (const t of targets) {
          if (!t.alive) continue;
          const had = t.barrier;
          const guard = t.buffs?.some(b => b.id === 'guard');
          if (!had && !guard) continue;
          t.barrier = 0;
          if (guard) { t.buffs = t.buffs!.filter(b => b.id !== 'guard'); ev.push({ t: 'buff', unit: t.id, buff: 'guard', on: false, pct: 0 }); }
          ev.push({ t: 'strip', unit: t.id, barrier: had });
        }
        break;
      case 'heal':
        if (hostileOnly && e.to) break;
        for (const t of e.to ? pickTargets(s, u, { ...sk, target: e.to }) : targets) {
          if (!t.alive) continue;
          const real = Math.min(Math.floor((u.healer ? u.matk * 1.6 : 10 + 2 * u.wis) * e.coef * (1 + u.mod.heal) * healMul(s, t) * (1 + (u.mod.skill ?? 0)) * ultMul(u, sk) * (s.dealt ? mendHeal(u) * (u.alone ? 1 - u.alone * PVP_RULES.unguarded.heal : 1) : 1)), t.maxHp - t.hp);
          t.hp += real;
          u.tally.heal += real;
          ev.push({ t: 'heal', unit: t.id, amount: real, hp: t.hp });
        }
        break;
      case 'barrier':
        if (hostileOnly && e.to) break;
        for (const t of e.to ? pickTargets(s, u, { ...sk, target: e.to }) : targets) {
          if (!t.alive) continue;
          const amt = Math.floor((e.ofCaster ? u.maxHp : t.maxHp) * e.pctMaxHp * (1 + (u.mod.skill ?? 0)) * ultMul(u, sk) * barrierMul(s, t) * (s.dealt ? PVP_RULES.mend.barrier * (s.hpKeep ?? 1) : 1));
          t.barrier += amt;
          ev.push({ t: 'barrier', unit: t.id, amount: amt, total: t.barrier });
        }
        break;
      case 'guard':
        for (const t of targets) {
          if (!t.alive || t.id === u.id) continue;
          t.guardedBy = u.id;
          t.guardTime = 5;
          ev.push({ t: 'guard', unit: t.id, by: u.id });
        }
        break;
      case 'rally': {
        // pack howl: stacks on the running attack buff, more for every unit standing with the caster
        if (hostileOnly || !u.alive) break;
        const pack = s.units.filter(a => a.alive && a.side === u.side);
        const add = e.per * (pack.length - 1);
        if (add <= 0) break;
        for (const a of pack) {
          const cur = a.buffs?.find(b => b.id === 'atk')?.pct ?? 0;
          if (a.buffs) a.buffs = a.buffs.filter(b => b.id !== 'atk');
          addBuff(a, 'atk', Math.min(e.max, cur + add), e.turns, undefined, ev);
        }
        ev.push({ t: 'gimmick', unit: u.id, kind: 'howl', amount: Math.round(buffPct(u, 'atk') * 100) });
        break;
      }
      case 'stone':
        if (hostileOnly || !u.alive) break;
        // the stone starts a fresh meter: break locks do not protect it
        u.brk = 0; u.brkLock = 0;
        addBuff(u, 'stone', e.dr, e.sec / STATUS_SEC, undefined, ev);
        addBuff(u, 'regen', e.regen, e.sec / STATUS_SEC, undefined, ev);
        ev.push({ t: 'gimmick', unit: u.id, kind: 'stone' });
        break;
      case 'detonate': {
        if (hostileOnly || !u.alive) break;
        const blast: Extract<Effect, { kind: 'damage' }> = { kind: 'damage', coef: e.coef, type: 'magic' };
        for (const m of s.units.filter(x => x.alive && x.minion?.owner === u.id)) {
          ev.push({ t: 'gimmick', unit: m.id, kind: 'explode' });
          for (const t of enemiesOf(s, u.side)) if (dist(m, t) <= e.radius && u.alive) hit(s, rng, u, t, sk, blast, ev);
          dismiss(s, m, ev);
        }
        break;
      }
      case 'pledge': {
        if (hostileOnly || !u.alive) break;
        const amt = Math.floor(u.maxHp * e.pctMaxHp);
        u.barrier += amt;
        u.pledge = { time: e.sec, penalty: e.penalty, heal: e.heal };
        ev.push({ t: 'barrier', unit: u.id, amount: amt, total: u.barrier });
        ev.push({ t: 'gimmick', unit: u.id, kind: 'pledge' });
        break;
      }
      case 'legend':
        if (hostileOnly || !u.alive) break;
        // a legend answers a summoner once per CREATURE_RULES.legendGap seconds; a sooner ultimate comes without it
        if (u.legendAt !== undefined && s.time - u.legendAt < CREATURE_RULES.legendGap) break;
        u.legendAt = s.time;
        legendMove(s, rng, u, sk, e, targets, ev);
        break;
      case 'reform': {
        // reassemble: the caster's brood crumbles back into it, each one healing it
        if (hostileOnly || !u.alive) break;
        let heal = 0;
        for (const m of s.units.filter(x => x.alive && x.minion?.owner === u.id)) {
          ev.push({ t: 'gimmick', unit: m.id, kind: 'reform', by: u.id });
          dismiss(s, m, ev);
          heal += Math.floor(u.maxHp * e.heal * healMul(s, u));
        }
        const real = Math.min(heal, u.maxHp - u.hp);
        if (real > 0) { u.hp += real; u.tally.heal += real; ev.push({ t: 'heal', unit: u.id, amount: real, hp: u.hp }); }
        break;
      }
      case 'push':
        for (const t of targets) {
          if (!t.alive || t.boss || t.side === u.side) continue;
          // the slide decays by 0.86 a tick (tick): it covers about vx x 0.119 px
          geo.push(u, t, e.px * 8.4);
          t.spot = undefined; t.goal = undefined;
          ev.push({ t: 'push', unit: t.id, by: u.id });
        }
        break;
      case 'cleanse':
        if (hostileOnly && e.to) break;
        for (const t of e.to ? pickTargets(s, u, { ...sk, target: e.to }) : targets) {
          let n = e.count;
          t.statuses = t.statuses.filter(st => {
            if (n > 0) { n--; ev.push({ t: 'status', unit: t.id, status: st.id, on: false, stacks: 0 }); return false; }
            return true;
          });
        }
        break;
    }
  }
}

/** the strongest hitters first (a legend's pick of whom to brand / bind): knights before minions */
const byThreat = (a: Unit, b: Unit) => +!!a.minion - +!!b.minion || Math.max(b.patk, b.matk) - Math.max(a.patk, a.matk) || a.id.localeCompare(b.id);

/**
 * A legend's one move (Effect 'legend', summoner family). The legend is never a unit: it cannot be hit or targeted,
 * it picks its own targets here, lands its move at once (at the ultimate's impact) and is gone. Damage is the
 * caster's own blow (its best attack, rarity / awakening power included, as a part of the ultimate).
 * `aimed`: whom the ultimate itself landed on (the shade falls back on them).
 */
function legendMove(s: BattleState, rng: Rng, u: Unit, sk: SkillDef, e: Extract<Effect, { kind: 'legend' }>, aimed: Unit[], ev: BattleEvent[]) {
  const foes = enemiesOf(s, u.side);
  const type = u.patk >= u.matk ? 'physical' as const : 'magic' as const;
  const strike = (t: Unit) => { if (t.alive && u.alive && e.coef) hit(s, rng, u, t, sk, { kind: 'damage', coef: e.coef, type }, ev); };
  const hold = (t: Unit) => { if (t.alive && e.turns) addStatus(t, 'stun', e.turns, 1, 0, ev); };
  const show = (tg: Unit[]) => ev.push({ t: 'legend', unit: u.id, legend: e.legend, targets: tg.map(t => t.id) });
  switch (e.legend) {
    case 'ice_dragon': {
      // flies along the foes' front line: the n foes nearest the caster are struck and frozen a moment
      const tg = foes.slice().sort((a, b) => dist(u, a) - dist(u, b) || a.id.localeCompare(b.id)).slice(0, e.n ?? 4);
      show(tg);
      for (const t of tg) { strike(t); hold(t); }
      break;
    }
    case 'hellfire_lord': {
      // brands the foe that hits hardest: struck, then marked and cursed (it takes more damage while it lasts)
      const t = foes.slice().sort(byThreat)[0];
      if (!t) break;
      show([t]);
      strike(t);
      if (t.alive) { addStatus(t, 'mark', e.turns ?? 3, 1, 0, ev); addStatus(t, 'curse', e.turns ?? 3, 1, 0, ev); }
      break;
    }
    case 'fate_meteor': {
      // falls in the middle of the foes' formation: every foe within 90 px of it
      if (!foes.length) break;
      const mid = { x: foes.reduce((n, t) => n + t.x, 0) / foes.length, y: foes.reduce((n, t) => n + t.y, 0) / foes.length } as Unit;
      let tg = foes.filter(t => dist(mid, t) <= 90 + t.bw);
      if (!tg.length) tg = [foes.slice().sort((a, b) => dist(mid, a) - dist(mid, b) || a.id.localeCompare(b.id))[0]];
      show(tg);
      for (const t of tg) strike(t);
      break;
    }
    case 'cave_titan': {
      // two fists on the whole field: every foe struck and shaken
      show(foes);
      for (const t of foes) { strike(t); hold(t); }
      break;
    }
    case 'kraken': {
      // tentacles bind the n hardest hitters
      const tg = foes.slice().sort(byThreat).slice(0, e.n ?? 3);
      show(tg);
      for (const t of tg) { strike(t); hold(t); }
      break;
    }
    case 'bone_king': {
      // raises n skeletons (tier S creatures: `pct` of the caster's max HP, `coef` of its attack, 10 s)
      const raised: Unit[] = [];
      for (let i = 0; i < (e.n ?? 3) && u.alive; i++) {
        raised.push(summon(s, u, { kind: 'summon', minion: 'C_SKELETON', hpPct: e.pct ?? 0.22, atkPct: e.coef ?? 0.45, sec: 10 }, ev));
      }
      show(raised);
      break;
    }
    case 'moon_goddess': {
      // moonlight on every knight of the team: `pct` of its max HP back and `n` ailments washed off
      const tg = teamOf(s, u);
      show(tg);
      for (const t of tg) {
        const real = Math.min(Math.floor(t.maxHp * (e.pct ?? 0.1) * healMul(s, t) * ultMul(u, sk)), t.maxHp - t.hp);
        if (real > 0) { t.hp += real; u.tally.heal += real; ev.push({ t: 'heal', unit: t.id, amount: real, hp: t.hp }); }
        let n = e.n ?? 2;
        t.statuses = t.statuses.filter(st => {
          if (n > 0) { n--; ev.push({ t: 'status', unit: t.id, status: st.id, on: false, stacks: 0 }); return false; }
          return true;
        });
      }
      break;
    }
    case 'phoenix_small': {
      // rebirth for one fallen knight of the team (the first in line), at `pct` of its max HP, once per knight per
      // fight; nobody down = the most hurt knight is healed by as much. The fight's end decides as always: a revived
      // knight standing at the end lives, one that falls again is fallen
      const down = s.units.filter(t => !t.alive && t.side === u.side && !t.minion && !!CLASSES[t.defId] && !t.revived)
        .sort((a, b) => a.slot - b.slot || a.id.localeCompare(b.id))[0];
      if (down) {
        show([down]);
        down.alive = true;
        down.revived = true;
        down.hp = Math.max(1, Math.floor(down.maxHp * (e.pct ?? 0.3)));
        down.statuses = []; down.buffs = []; down.barrier = 0; down.action = undefined;
        down.target = undefined; down.spot = undefined; down.goal = undefined; down.vx = 0;
        down.energy = 0; down.atkCd = 0.6;
        delete (down as { gone?: number }).gone;
        ev.push({ t: 'revive', unit: down.id, by: u.id, hp: down.hp });
        break;
      }
      const t = knights(s, u.side).sort((a, b) => hpPct(a) - hpPct(b) || a.id.localeCompare(b.id))[0];
      if (!t) break;
      show([t]);
      const real = Math.min(Math.floor(t.maxHp * (e.pct ?? 0.3) * healMul(s, t)), t.maxHp - t.hp);
      if (real > 0) { t.hp += real; u.tally.heal += real; ev.push({ t: 'heal', unit: t.id, amount: real, hp: t.hp }); }
      break;
    }
    case 'shadow_self': {
      // the caster's shade repeats its normal skill (its blows at `coef`; no costs, no creature) on that skill's targets
      const sk0 = skillOf(u, u.skills[0]);
      if (!sk0) break;
      let tg = pickTargets(s, u, sk0).filter(t => t.alive);
      if (!tg.length && isHostile(sk0)) tg = aimed.filter(t => t.alive).slice(0, 1);
      if (!tg.length) break;
      show(tg);
      const eff = sk0.effects.filter(x => x.kind !== 'summon' && x.kind !== 'selfCost')
        .map(x => (x.kind === 'damage' ? { ...x, coef: x.coef * (e.coef ?? 1) } : x));
      applyEffects(s, rng, u, { ...sk0, effects: eff }, tg, ev);
      // and stays at the caster's back a moment: a barrier of `pct` of its max HP (the shade takes the next blows)
      if (e.pct && u.alive) {
        const amt = Math.floor(u.maxHp * e.pct * barrierMul(s, u));
        u.barrier += amt;
        ev.push({ t: 'barrier', unit: u.id, amount: amt, total: u.barrier });
      }
      break;
    }
  }
}

export function startAction(s: BattleState, u: Unit, skillId: string, targets: Unit[], ev: BattleEvent[]) {
  const sk = skillOf(u, skillId);
  const isPattern = !!u.pattern && s.time >= u.pattern.next && (u.pattern.queue ?? u.pattern.skill) === skillId;
  // heavy skills wind up longer (sk.windup) and recover faster by the same amount, so the
  // unit is busy for the same SKILL_TOTAL and the skill's damage rate is unchanged
  const windup = isPattern ? sk.tele ?? BOSS_CC.tele : sk.ultimate ? ULT_WINDUP : skillId === u.basic ? 0.17 : sk.windup ?? 0.25;
  const total = isPattern || sk.ultimate ? windup + (sk.ultimate ? 0.55 : 0.4) : skillId === u.basic ? windup + 0.33 : Math.max(windup + 0.15, SKILL_TOTAL);
  u.action = { skill: skillId, targets: targets.map(t => t.id), t: 0, windup, total, resolved: false, pattern: isPattern };
  if (sk.ultimate) {
    u.energy = 0;
    if (s.dealt) u.ultAt = s.time;
    // PvP: a damage dealer's ultimate opens a window of deeper penetration (ARCH.opening)
    if (u.dps && s.dealt) u.openUntil = s.time + windup + ARCH.opening.sec;
  }
  else if (isPattern) {
    const pt = u.pattern!;
    pt.next = s.time + pt.every;
    pt.held = 0;
    if (pt.queue) pt.queue = undefined;
    else if (pt.cycle) { pt.i++; pt.skill = pt.cycle[pt.i % pt.cycle.length]; }
    // a grieving twin's rage grows with every move it makes alone (TWIN.ramp)
    if (u.grief) {
      const cur = buffPct(u, 'atk');
      u.buffs = (u.buffs ?? []).filter(b => b.id !== 'atk');
      addBuff(u, 'atk', Math.min(TWIN.max, Math.max(TWIN.atk, cur) + TWIN.ramp), TWIN.sec / STATUS_SEC, undefined, ev);
    }
  }
  else if (skillId === u.basic) u.atkCd = atkInterval(u);
  else if (sk.cooldown > 0) u.cd[skillId] = sk.cooldown * COOLDOWN_SEC * (1 - u.mod.cdr) * (u.cdMul?.[skillId] ?? 1);
  if (isPattern) {
    const area = areaOf(sk);
    ev.push({ t: 'telegraph', unit: u.id, skill: skillId, target: targets[0].id, dur: windup,
      ...(area ? { area, targets: targets.map(t => t.id), ...(area === 'around' ? { radius: sk.radius ?? BOSS_CC.radius } : {}) } : {}) });
    // twin sync: the other bosses of the side join with their half of the move
    if (sk.sync) for (const o of s.units) {
      if (o === u || !o.alive || o.side !== u.side || !o.boss || !o.pattern || o.pattern.queue) continue;
      o.pattern.queue = sk.sync;
      o.pattern.next = Math.min(o.pattern.next, s.time);
    }
  }
  ev.push({ t: 'cast', unit: u.id, skill: skillId, targets: u.action.targets, ultimate: !!sk.ultimate, windup });
}

export function resolveAction(s: BattleState, rng: Rng, u: Unit, ev: BattleEvent[]) {
  const a = u.action!;
  const sk = skillOf(u, a.skill);
  let targets = a.targets.map(id => byId(s, id)).filter(t => t.alive);
  // a boss's area move lands on whoever stands in the area at impact
  if (a.pattern && REPICK.has(sk.target)) targets = pickTargets(s, u, sk);
  // a field mode lands area moves on whoever stands in the marked shape now (Geo.impact; the lane has none)
  if (geo.impact) targets = geo.impact(s, u, a, sk, targets);
  if (!targets.length && isHostile(sk)) {
    targets = pickTargets(s, u, sk); // original target died during wind-up
    if (!targets.length) return;
  }
  // lane charge: the nearest shield-bearer still on its feet throws itself into the path
  let blocked: Unit | undefined;
  if (sk.lane && isHostile(sk) && u.arch !== 'assassin' && !u.firm) {
    blocked = enemyKnightsOf(s, u.side).filter(k => k.taunt && !has(k, 'stun') && !has(k, 'stagger') && !has(k, 'freeze'))
      .sort((x, y) => dist(u, x) - dist(u, y) || x.id.localeCompare(y.id))[0];
    if (blocked) {
      targets = [blocked];
      ev.push({ t: 'gimmick', unit: u.id, kind: 'block', by: blocked.id });
    }
  }
  if (sk.leapTo && targets[0] && isHostile(sk)) {
    // wyvern dive: land beside the target wherever it stands (the back line included) and fight on from there
    const t = targets[0];
    const [toX, toY] = geo.diveTo(u, t);
    ev.push({ t: 'dive', unit: u.id, target: t.id, fromX: u.x, fromY: u.y, toX, toY });
    u.x = toX; u.y = toY; u.target = t.id; u.spot = undefined; u.goal = undefined;
  }
  ev.push({ t: 'strike', unit: u.id, skill: a.skill, targets: targets.map(t => t.id) });
  // later blows of a hunt repeat only what lands on the foe (no second summon / stance)
  const eff = a.left !== undefined ? { ...sk, effects: sk.effects.filter(e => !releasedOnCast(e)) } : sk;
  if (a.pattern && sk.dash && targets[0]) {
    // boss charge: dash through to the target
    const t = targets[0];
    const [toX, toY] = geo.dashTo(u, t);
    ev.push({ t: 'dash', unit: u.id, fromX: u.x, toX, ...(toY !== u.y ? { fromY: u.y, toY } : {}) });
    u.x = toX; u.y = toY;
  }
  // ultimates are delivered by their summon (lion, dragon, sword...) at the end of the wind-up, no projectile
  if (blocked && sk.lane) {
    // a blocked charge lands soft on the shield and the charger reels from the impact
    const soft = { ...eff, effects: eff.effects.filter(e => e.kind !== 'status').map(e => (e.kind === 'damage' ? { ...e, coef: e.coef * sk.lane!.blocked } : e)) };
    applyEffects(s, rng, u, soft, targets, ev);
    if (u.alive) reel(u, sk.lane.reel, ev);
  } else if (u.melee || !isHostile(sk) || sk.ultimate || geo.direct?.(u, a)) {
    applyEffects(s, rng, u, eff, targets, ev);
  } else {
    // ranged: what belongs to the caster happens on release, the rest rides the projectile. Everything the
    // projectile's arrival skips (applyEffects hostileOnly) is released here, so no effect is lost: the
    // caster's own costs / calls and every ally-directed effect with a `to` (team buff, heal, barrier,
    // energy, haste, cleanse)
    applyEffects(s, rng, u, { ...sk, effects: sk.effects.filter(releasedOnCast) }, [], ev);
    for (const t of targets) {
      const d = geo.travel(u, t);
      const speed = sk.fx === 'arrow' ? 420 : 300;
      const p: Projectile = { id: s.nextPid++, src: u.id, tgt: t.id, skill: a.skill, t: 0, dur: Math.max(0.08, d / speed) };
      s.projectiles.push(p);
      ev.push({ t: 'proj', id: p.id, unit: u.id, target: t.id, skill: a.skill, dur: p.dur });
    }
  }
  if (a.skill === u.basic && u.alive) u.energy = Math.min(100, u.energy + 10 * (1 + u.mod.energy));
  if (sk.chain && u.alive && u.action === a) hunt(s, u, sk, a, targets, ev);
}

/** a hunting move (SkillDef.chain) arms its next blow at a foe it has not struck yet */
function hunt(s: BattleState, u: Unit, sk: SkillDef, a: Action, struck: Unit[], ev: BattleEvent[]) {
  a.struck = [...(a.struck ?? []), ...struck.map(t => t.id)];
  const left = (a.left ?? sk.chain!.n) - 1;
  if (left <= 0) return;
  const pool = enemiesOf(s, u.side).filter(t => !a.struck!.includes(t.id));
  let next: Unit | undefined;
  if (sk.target === 'enemy_back') {
    const back = pool.filter(t => t.slot >= 2 && !t.minion);
    next = nearest(s, u, back.length ? back : pool);
  } else next = pool.slice().sort((x, y) => hpPct(x) - hpPct(y) || x.id.localeCompare(y.id))[0];
  if (!next) return;
  a.left = left;
  a.targets = [next.id];
  a.resolved = false;
  a.windup = a.t + sk.chain!.gap;
  a.total = a.windup + 0.4;
  ev.push({ t: 'telegraph', unit: u.id, skill: a.skill, target: next.id, dur: sk.chain!.gap, hop: true });
}

/**
 * One tick of a unit's clocks before it moves or acts (shared by every battle mode): a minion's time, attack and skill
 * cooldowns, buffs, ultimate energy, regeneration, guard / vigil / break / control-immunity timers, a blood contract,
 * damage over time and expiring statuses (a doom mark's blow). False when the unit left the fight this tick.
 */
export function upkeep(s: BattleState, u: Unit, ev: BattleEvent[], prevTime: number): boolean {
  if (u.minion) {
    u.minion.time -= DT;
    if (u.minion.time <= 0) { dismiss(s, u, ev); return false; }
  }
  // timers
  u.atkCd = Math.max(0, u.atkCd - DT);
  if (u.buffs?.length) {
    let out = false;
    for (const b of u.buffs) if ((b.time -= DT) <= 0) out = true;
    // (a new array only when something ran out: this runs for every unit every tick)
    if (out) u.buffs = u.buffs.filter(b => {
      if (b.time > 0) return true;
      ev.push({ t: 'buff', unit: u.id, buff: b.id, on: false, pct: 0 });
      return false;
    });
  }
  const cd = u.cd;
  for (const k in cd) if (cd[k] !== 0) cd[k] = Math.max(0, cd[k] - DT);
  u.energy = Math.min(100, u.energy + 3 * DT * (1 + u.mod.energy));
  let regen = u.mod.regen + buffPct(u, 'regen');
  if (s.dealt && regen > CAPS.regen) regen = CAPS.regen;
  const rm = regen && u.hp < u.maxHp && Math.floor(s.time) !== Math.floor(prevTime) ? healMul(s, u) : 0;
  if (rm > 0) {
    const real = Math.min(u.maxHp - u.hp, Math.max(1, Math.floor(u.maxHp * regen * rm * (s.hpKeep ?? 1))));
    u.hp += real; u.tally.heal += real;
  }
  if (u.guardedBy) { u.guardTime -= DT; if (u.guardTime <= 0) u.guardedBy = undefined; }
  if (u.vigilCd) u.vigilCd = Math.max(0, u.vigilCd - DT);
  if (u.brkLock) u.brkLock = Math.max(0, u.brkLock - DT);
  if (u.ccImm) u.ccImm = Math.max(0, u.ccImm - DT);
  if (u.ccDr && u.ccDr.t > 0 && (u.ccDr.t -= DT) <= 0) { u.ccDr.t = 0; u.ccDr.n = 0; }
  // blood contract: torn (barrier broken) -> the boss reels; kept to the end -> it heals and the penalty follows
  if (u.pledge) {
    if (u.barrier <= 0) {
      u.pledge = undefined;
      ev.push({ t: 'gimmick', unit: u.id, kind: 'torn' });
      reel(u, BREAK.sec + 0.5, ev);
      if (u.pattern) u.pattern.next += BREAK.sec + 0.5;
    } else if ((u.pledge.time -= DT) <= 0) {
      const pl = u.pledge;
      u.pledge = undefined;
      u.barrier = 0;
      const real = Math.min(Math.floor(u.maxHp * pl.heal * healMul(s, u)), u.maxHp - u.hp);
      if (real > 0) { u.hp += real; ev.push({ t: 'heal', unit: u.id, amount: real, hp: u.hp }); }
      if (u.pattern) { u.pattern.queue = pl.penalty; u.pattern.next = Math.min(u.pattern.next, s.time + 0.3); }
      ev.push({ t: 'gimmick', unit: u.id, kind: 'forfeit' });
    }
  }
  // statuses: DOT once per second, expiry
  for (const st of u.statuses) {
    st.time -= DT;
    if (st.id === 'poison' || st.id === 'burn') {
      st.tick -= DT;
      if (st.tick <= 0 && u.alive) {
        st.tick += 1;
        const dmg = Math.max(1, Math.floor((st.power * st.stacks) / 2));
        credit(s, st.src, Math.min(dmg, Math.max(0, u.hp)));
        u.hp -= dmg;
        took(u, dmg);
        ev.push({ t: 'damage', unit: u.id, source: u.id, amount: dmg, absorbed: 0, crit: false, hp: Math.max(0, u.hp), dot: st.id });
        lethal(s, u, ev);
      }
    }
  }
  if (!u.alive) return false;
  let doom = 0, doomBy: Side | undefined;
  if (u.statuses.some(st => st.time <= 0)) u.statuses = u.statuses.filter(st => {
    if (st.time > 0) return true;
    if (st.id === 'doom') { doom += st.power; doomBy = st.src; }
    ev.push({ t: 'status', unit: u.id, status: st.id, on: false, stacks: 0 });
    return false;
  });
  if (doom > 0) {
    // the doom mark runs out: its stored blow lands at once (a barrier still soaks it)
    const soak = Math.min(u.barrier, doom);
    u.barrier -= soak;
    credit(s, doomBy, soak + Math.min(doom - soak, Math.max(0, u.hp)));
    u.hp -= doom - soak;
    took(u, doom - soak);
    ev.push({ t: 'damage', unit: u.id, source: u.id, amount: doom - soak, absorbed: soak, crit: false, hp: Math.max(0, u.hp), dot: 'doom', heavy: true });
    lethal(s, u, ev);
    if (!u.alive) return false;
  }
  return true;
}

/** a rebirth egg's wait / hatch, a burning aura's pulse, and the control that keeps a unit from acting (shared by
 *  every battle mode). False when the unit cannot act this tick. */
export function stir(s: BattleState, u: Unit, ev: BattleEvent[]): boolean {
  // rebirth: an egg only waits (and can be broken); when its time runs out it hatches, healed, into its move
  if (u.egg) {
    const eg = u.egg;
    if ((eg.time -= DT) > 0) { u.action = undefined; return false; }
    u.egg = undefined;
    const real = Math.min(Math.floor(u.maxHp * eg.heal * healMul(s, u)), u.maxHp - u.hp);
    if (real > 0) { u.hp += real; ev.push({ t: 'heal', unit: u.id, amount: real, hp: u.hp }); }
    if (u.pattern) {
      // a phase threshold the egg already sits under is spent now (its rhythm kept, its move folded into the
      // rebirth move), so the phase does not overwrite the hatch
      while (u.phases?.length && hpPct(u) <= u.phases[0].at) {
        const ph = u.phases.shift()!;
        u.pattern.every *= ph.hasten;
        if (ph.cycle?.length) { u.pattern.cycle = [...ph.cycle]; u.pattern.i = 0; u.pattern.skill = ph.cycle[0]; }
        bossSurge(s, u, ph, ev);
      }
      u.pattern.queue = eg.skill; u.pattern.next = Math.min(u.pattern.next, s.time + 0.3);
    }
    ev.push({ t: 'gimmick', unit: u.id, kind: 'hatch' });
    ev.push({ t: 'phase', unit: u.id, name: eg.name });
  }
  // burning aura: a pulse every few seconds on each foe standing close (the egg does not burn); it lights a foe
  // that is not burning yet and never stacks on a burn already there
  if (u.aura && (u.aura.t -= DT) <= 0) {
    u.aura.t += u.aura.every;
    for (const f of enemiesOf(s, u.side)) if (dist(u, f) <= u.aura.radius + f.bw && !has(f, u.aura.status)) addStatus(f, u.aura.status, u.aura.turns, 1, Math.floor(u.patk * 0.25 * u.aura.coef), ev, u.boss, s.dealt ? u.side : undefined);
  }
  if (has(u, 'stun') || has(u, 'stagger') || has(u, 'freeze') || buffPct(u, 'stone')) { u.action = undefined; return false; }
  return true;
}

/** boss phases (shared by every battle mode) */
export function phaseCheck(s: BattleState, u: Unit, ev: BattleEvent[]) {
  // boss phases (GDD ch.13): crossing an HP threshold queues a one-off move and hastens the rhythm
  if (u.phases?.length && u.pattern && hpPct(u) <= u.phases[0].at) {
    const ph = u.phases.shift()!;
    u.pattern.queue = ph.skill;
    u.pattern.every *= ph.hasten;
    if (ph.cycle?.length) { u.pattern.cycle = [...ph.cycle]; u.pattern.i = 0; u.pattern.skill = ph.cycle[0]; }
    u.pattern.next = Math.min(u.pattern.next, s.time + 0.3);
    ev.push({ t: 'phase', unit: u.id, name: ph.name, ...(ph.enrage ? { enrage: Math.round(ph.enrage * 100) } : {}) });
    bossSurge(s, u, ph, ev);
  }
}
/** what a big boss's phase brings besides its move (EnemyDef.phases; HANDOFF 9.8): the enrage, life drain on its
 *  blows, and a call of minions of its zone (they fall with it: the fight ends when no enemy knight stands) */
function bossSurge(s: BattleState, u: Unit, ph: NonNullable<Unit['phases']>[number], ev: BattleEvent[]) {
  if (ph.enrage) enrageBoss(u, ph.enrage);
  if (ph.leech) u.mod.lifesteal = Math.max(u.mod.lifesteal, ph.leech);
  if (ph.call) {
    // a boss with a retinue rule calls only into the room it has (its cap, core/depth.ts); others call all `n`
    const room = u.retCap ? Math.max(0, u.retCap - s.units.filter(m => m.alive && m.minion?.owner === u.id).length) : ph.call.n;
    for (let i = 0; i < Math.min(ph.call.n, room); i++)
      summon(s, u, { kind: 'summon', minion: ph.call.minion, hpPct: ph.call.hp, atkPct: ph.call.atk, sec: ph.call.sec }, ev);
  }
}
/** a big boss enrages (its last phase, EnemyDef.phases `enrage`): attack up for the rest of the fight. Once per boss
 *  (the phase is spent); the hit cap (BOSS_CC.hitCap) still bounds every blow */
function enrageBoss(u: Unit, pct: number) {
  if (u.enraged) return;
  u.enraged = pct;
  u.patk = Math.max(1, Math.floor(u.patk * (1 + pct)));
  u.matk = Math.max(1, Math.floor(u.matk * (1 + pct)));
}

/** projectiles in flight land on their targets (shared by every battle mode) */
export function flyProjectiles(s: BattleState, rng: Rng, ev: BattleEvent[]) {
  s.projectiles = s.projectiles.filter(p => {
    p.t += DT;
    if (p.t < p.dur) return true;
    const src = byId(s, p.src);
    const tgt = byId(s, p.tgt);
    const sk = skillOf(src, p.skill);
    // hostileOnly: what the release already applied (releasedOnCast) is skipped here
    if (tgt.alive) applyEffects(s, rng, src, { ...sk, effects: sk.effects.filter(e => e.kind !== 'selfCost') }, [tgt], ev, true);
    if (p.skill === src.basic && src.alive) { /* energy already granted on release */ }
    return false;
  });
}

// ------------------------------------------------------------------ tick
export function tick(s: BattleState): BattleEvent[] {
  const ev: BattleEvent[] = [];
  if (s.phase === 'done') return ev;
  const rng = new Rng(s.rng);
  const prevTime = s.time;
  s.time += DT;
  // the fight's own clock (a quest wave restarts it: BattleState.clock0)
  const clock = s.time - (s.clock0 ?? 0), prevClock = prevTime - (s.clock0 ?? 0);

  // rage after RAGE_START: +10% every 10 s, max +50%
  // (PvP lane: PVP_RULES.rage per step up to its max)
  const R = s.dealt ? PVP_RULES.rage : { step: 0.1, max: 0.5 };
  const rageAt = RAGE_START - (s.ragePull ?? 0);
  const rage = clock > rageAt ? Math.min(R.max, Math.floor((clock - rageAt) / 10 + 1) * R.step) : 0;
  if (rage > s.rage) { s.rage = rage; ev.push({ t: 'rage', pct: Math.round(rage * 100) }); }
  if (s.dealt) suddenDeath(s, clock, RAGE_START - (s.sdPull ?? 0), ev);

  for (const u of s.units) {
    if (!u.alive) continue;
    if (!upkeep(s, u, ev, prevTime)) continue;
    // knockback slide
    if (u.vx) {
      u.x += u.vx * DT;
      u.vx *= 0.86;
      if (Math.abs(u.vx) < 4) u.vx = 0;
    }
    u.moving = false;
    u.holding = false;
    if (u.dummy) continue;
    if (!stir(s, u, ev)) continue;

    // ongoing action
    if (u.action) {
      const a = u.action;
      a.t += DT;
      if (!a.resolved && a.t >= a.windup) { a.resolved = true; resolveAction(s, rng, u, ev); }
      if (a.t >= a.total) u.action = undefined;
      continue;
    }

    // decide
    const enemies = enemiesOf(s, u.side);
    if (!enemies.length) continue;
    phaseCheck(s, u, ev);
    const skillId = chooseSkill(s, u);
    // the unit's engagement target (sticky); skills may aim elsewhere but never change who we walk to
    const engage = pickTargets(s, u, SKILLS[u.basic])[0];
    if (engage) {
      u.target = engage.id;
      u.face = engage.x >= u.x ? 1 : -1;
      if (u.arch === 'assassin' && !reachOk(u, engage)) shadowDive(s, u, engage, ev);
    }
    const canHit = (t: Unit | undefined, sk?: SkillDef) => !!t && (t.side === u.side || !!sk?.anyRange || !!sk?.leapTo || reachOk(u, t));
    let acted = false;
    for (const id of skillId ? (skillId === u.basic ? [skillId] : [skillId, u.basic]) : []) {
      if (id === u.basic && u.atkCd > 0) continue;
      const sk = skillOf(u, id);
      let tg = pickTargets(s, u, sk);
      if (isHostile(sk) && !canHit(tg[0], sk)) {
        // aimed target is out of reach: melee units hit whoever they are already fighting instead
        if (sk.target === 'enemy_all') tg = canHit(engage) ? tg : [];
        else tg = canHit(engage) ? [engage] : [];
      }
      if (tg.length) {
        if (tg[0].side !== u.side) u.face = tg[0].x >= u.x ? 1 : -1;
        startAction(s, u, id, tg, ev); acted = true; break;
      }
    }
    if (acted) continue;
    const primary = engage;
    // move: melee closes in on its own standing spot; ranged walks to its post and holds
    let gx: number, gy: number;
    let slow = 1;
    u.goal = undefined;
    if (u.melee && primary && primary.side !== u.side) {
      // each attacker on the same target takes its own spot around it: the one it is fighting
      // back gets the front spot, the rest follow in slot order
      // (u's place among them, counted without building the sorted list: this runs for every melee unit every tick)
      let order = 0;
      if (u.target === primary.id) {
        const uk = +(primary.target !== u.id);
        for (const a of s.units) {
          if (a === u || !a.alive || a.side !== u.side || !a.melee || a.target !== primary.id) continue;
          const ak = +(primary.target !== a.id);
          if (ak < uk || (ak === uk && a.id.localeCompare(u.id) < 0)) order++;
        }
      }
      [gx, gy] = chooseSpot(s, u, primary, order);
      u.goal = [gx, gy];
      // in a melee duel the enemy side walks straight in and plants its feet once in reach,
      // letting the player side take its spot, so the pair can't chase each other's spots
      const anchored = u.side === 'e' && primary.target === u.id && primary.melee;
      if (anchored) { gx = primary.x + standDist(primary, u); gy = primary.y; u.goal = [gx, gy]; }
      if (reachOk(u, primary)) {
        // in reach: plant feet unless standing inside someone's body, then ease onto the spot
        const crowded = s.units.some(a => a.alive && a !== u
          && Math.abs(a.x - u.x) < (a.bw + u.bw) * 0.9 && Math.abs(a.y - u.y) < (a.side === u.side ? ROW_GAP * 0.9 : a.boss || u.boss ? 32 : 16));
        if (anchored || !crowded || Math.hypot(gx - u.x, gy - u.y) < 4) { u.holding = true; continue; }
        slow = 0.6;
      } else {
        // a flanking spot behind the target: go around it, not through it
        const dir = u.side === 'p' ? -1 : 1;
        if (Math.sign(gx - primary.x) === -dir && Math.sign(u.x - primary.x) === dir && Math.abs(u.y - primary.y) < primary.bw + 14) {
          gx = primary.x + dir * 2;
          gy = primary.y + Math.sign(gy - primary.y || 1) * (primary.boss ? 40 : 30);
        }
      }
    } else if (u.arch === 'ranged' && primary && primary.side !== u.side
      && enemiesOf(s, u.side).some(f => f.melee && dist(u, f) < ARCH.ranged.step + f.bw)) {
      // an archer steps back from a melee foe at its side (it shoots again as soon as its draw is ready)
      gx = clampX(u.x - u.face * 60); gy = u.y;
    } else if (primary && primary.side !== u.side && reachOk(u, primary)) {
      u.holding = true; continue;
    } else if (primary && primary.side !== u.side && !reachOk(u, primary)) {
      // ranged with nothing in reach: step up just far enough to shoot, but never past our own
      // melee line (the back line stays visibly behind the front)
      gx = primary.x - u.face * (u.reach - 20);
      gy = u.y + Math.sign(primary.y - u.y) * Math.min(Math.abs(primary.y - u.y), 20);
      const dir = u.side === 'p' ? 1 : -1;
      const front = s.units.filter(a => a.alive && a.side === u.side && a.melee).reduce((m, a) => Math.max(m, a.x * dir), -Infinity);
      if (front > -Infinity) gx = dir * Math.min(gx * dir, front - 26);
    } else {
      gx = u.homeX; gy = u.homeY;
    }
    const dx = gx - u.x, dy = gy - u.y;
    const d = Math.hypot(dx, dy);
    if (d > 2) {
      const sp = Math.min(d, moveSpeed(u) * slow * DT);
      let nx = u.x + (dx / d) * sp, ny = u.y + (dy / d) * sp * 0.7;
      // a foe's body in the way (not the one we're after): back off toward our side and go round
      const blocker = u.melee && s.units.find(f => f.alive && f.side !== u.side && f !== primary
        && Math.abs(f.x - nx) < (f.bw + u.bw) * 0.95 && Math.abs(f.y - ny) < 14 && Math.abs(f.y - ny) < Math.abs(f.y - u.y) + 0.01);
      if (blocker) { nx = u.x + (u.side === 'p' ? -1 : 1) * sp; ny = u.y + (dy / d) * sp * 0.35; }
      u.x = nx; u.y = ny;
      u.moving = true;
    }
  }

  // soft separation so bodies don't stack: two units must be apart by their body widths in x
  // or by a row in y (same side), a little less for foes trading blows
  const alive = s.units.filter(u => u.alive);
  for (let i = 0; i < alive.length; i++) {
    for (let j = i + 1; j < alive.length; j++) {
      const a = alive[i], b = alive[j];
      const same = a.side === b.side;
      const rx = (a.bw + b.bw) * (same ? 1 : 0.95);
      const ry = same ? (a.boss || b.boss ? 30 : ROW_GAP) : 14;
      const dx = b.x - a.x, dy = b.y - a.y;
      const px = rx - Math.abs(dx), py = ry - Math.abs(dy);
      if (px <= 0 || py <= 0) continue;
      const hold = (x: Unit) => x.boss || ((!!x.action || !!x.holding) && (!same || !!x.action));
      const wa = hold(a) ? (hold(b) ? 0.15 : 0) : hold(b) ? 1 : 0.5;
      const wb = hold(b) ? (hold(a) ? 0.15 : 0) : hold(a) ? 1 : 0.5;
      // push along the axis that needs the smaller correction (relative to its size)
      if (px / rx < py / ry) {
        const sx = dx === 0 ? (a.id < b.id ? 1 : -1) : Math.sign(dx);
        const push = px * 0.3;
        a.x -= sx * push * wa; b.x += sx * push * wb;
      } else {
        const sy = dy === 0 ? 1 : Math.sign(dy);
        const push = py * 0.3;
        a.y -= sy * push * wa; b.y += sy * push * wb;
      }
    }
  }
  for (const u of alive) {
    u.x = Math.min(ARENA.maxX, Math.max(ARENA.minX, u.x));
    u.y = Math.min(ARENA.maxY, Math.max(ARENA.minY, u.y));
  }

  flyProjectiles(s, rng, ev);

  // end check: the foe's own fighters must all fall (a boss's brood does not keep the fight going)
  if (s.pvp) pvpEnd(s, clock, ev);
  else if (!knights(s, 'e').length) {
    s.result = 'win';
    for (const m of living(s, 'e')) dismiss(s, m, ev);
  }
  // a wipe is every knight down: minions still standing do not keep the fight going
  else if (!knights(s, 'p').length || (clock >= FIGHT_LIMIT && prevClock < FIGHT_LIMIT)) s.result = 'loss';
  if (s.result) { s.phase = 'done'; ev.push({ t: 'end', result: s.result }); }
  s.rng = rng.state;
  return ev;
}

/** share of a side's knights' max HP still standing (minions never count) */
export function hpShare(s: BattleState, side: Side): number {
  let hp = 0, max = 0;
  for (const u of s.units) {
    if (u.side !== side || u.minion) continue;
    max += u.maxHp;
    if (u.alive) hp += Math.max(0, u.hp);
  }
  return max > 0 ? hp / max : 0;
}

/**
 * Who won a finished PvP fight between side 'p' (attacker) and 'e' (defender), `pv.end` already set: the larger share
 * of knights' max HP standing; a time-out within PVP_RULES.margin (or both sides down on one tick) is decided by the
 * damage dealt (BattleState.dealt), and only equal damage too goes to the defender. A fight saved before these rules
 * (no `dealt`) keeps the old rule: the larger HP share, an exact tie to the defender. Records a, b (and by, da, db).
 */
export function pvpVerdict(s: BattleState): 'win' | 'loss' {
  const pv = s.pvp!;
  pv.a = hpShare(s, 'p');
  pv.b = hpShare(s, 'e');
  const near = pv.end === 'time' ? Math.abs(pv.a - pv.b) < PVP_RULES.margin : pv.a === 0 && pv.b === 0;
  if (near && s.dealt) {
    const da = Math.round(s.dealt.p ?? 0), db = Math.round(s.dealt.e ?? 0);
    pv.da = da; pv.db = db; pv.by = da === db ? 'tie' : 'dmg';
    return da > db ? 'win' : 'loss';
  }
  return pv.a > pv.b ? 'win' : 'loss';
}

/** the arena's end rule (BattleState.pvp): a knock-out or the time limit, then the HP shares decide (pvpVerdict) */
function pvpEnd(s: BattleState, clock: number, ev: BattleEvent[]) {
  const pv = s.pvp!;
  const a = knights(s, 'p').length, b = knights(s, 'e').length;
  if (a && b && clock < pv.limit) return;
  pv.end = a && b ? 'time' : 'ko';
  s.result = pvpVerdict(s);
  // the losers' minions leave with them (their knights stay on the field after a time-out)
  for (const m of living(s, s.result === 'win' ? 'e' : 'p')) if (m.minion) dismiss(s, m, ev);
}

/** Advance by `seconds` of game time (fixed ticks). */
export function advance(s: BattleState, seconds: number, carry = { acc: 0 }): BattleEvent[] {
  carry.acc += seconds;
  const out: BattleEvent[] = [];
  while (carry.acc >= DT && s.phase !== 'done') {
    carry.acc -= DT;
    out.push(...tick(s));
  }
  return out;
}

/**
 * Resolve one skill's effects right now, skipping wind-up, reach and projectiles (tests and tools only;
 * the fight itself never calls this). Uses and advances the battle's own rng, so it stays deterministic.
 */
export function applySkillNow(s: BattleState, unitId: string, skillId: string, targetIds?: string[]): BattleEvent[] {
  const ev: BattleEvent[] = [];
  const rng = new Rng(s.rng);
  const u = byId(s, unitId);
  const sk = skillOf(u, skillId);
  const targets = targetIds ? targetIds.map(id => byId(s, id)) : pickTargets(s, u, sk);
  applyEffects(s, rng, u, sk, targets, ev);
  s.rng = rng.state;
  return ev;
}

/** Call a creature for `ownerId` right now, without making room for it (tools only: the tester's creature gallery;
 *  the fight itself never calls this). No rng is used. */
export function summonNow(s: BattleState, ownerId: string, minion: string, sec: number, hpPct = 0.5, atkPct = 0.6): Unit {
  return summon(s, byId(s, ownerId), { kind: 'summon', minion, hpPct, atkPct, sec }, [], true);
}

/** Run to completion (tests, balance sims). */
export function simulate(s: BattleState, maxSeconds = FIGHT_LIMIT + 5): BattleEvent[] {
  const all: BattleEvent[] = [];
  for (let i = 0; i < maxSeconds / DT && s.phase !== 'done'; i++) all.push(...tick(s));
  return all;
}
