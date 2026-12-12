/**
 * The iso arena (stage-1 prototype, a battle mode beside the lane battle in core/battle.ts).
 *
 * A square floor (FIELD.L floor units a side, drawn as a 2:1 diamond by scenes/IsoBattleScene.ts). The knights start
 * in the middle; foes pour in from the four edges in waves (dozens over a fight), with bigger elites between and an
 * optional boss as the last wave. Units move freely: tanks hold near the team and intercept, melee chase, ranged and
 * healers keep their distance, everyone steers around everyone else. Area skills are real shapes on the floor (circle,
 * cone, line, chain) mapped from the shared skill definitions (FIELD_SHAPES below), poison / fire / frost areas leave
 * lingering ground zones, and a boss's telegraphed area move is a marked shape that lands on whoever still stands in it.
 *
 * Every rule of combat is the lane battle's own: damage, statuses, buffs, boss break / phases / gimmicks, minions and
 * the fairness caps (BOSS_CC) come from core/battle.ts through its shared steps, with this mode's geometry (FIELD_GEO)
 * swapped in for the length of each tick (withGeo). Deterministic like the lane: a fixed 60 Hz tick, the state's own
 * seeded rng, stable iteration order, plain-JSON state.
 *
 * Nothing here touches a profile: a field fight is a self-contained state (the tester entry, game/isoTrial.ts).
 */
import {
  DT, PVP_RULES, hpPct, preyOf, shadowDive, STATUS_SEC, addStatus, chooseSkill, pvpVerdict, suddenDeath, dismiss, flyProjectiles, foeUnit, has, hpShare, isHostile, knightUnit, knights, lanePick, living,
  moveSpeed, phaseCheck, resolveAction, skillOf, startAction, stir, upkeep, withGeo,
  type BattleEvent, type BattleState, type Geo, type PartyMember, type Side, type Unit,
  untaunted,
} from '../battle';
import { CLASSES, ENEMIES, type SkillDef, type StatusId } from '../data';
import { Rng, seedState } from '../rng';
import { exitDir, touches, type Shape } from './shapes';

export type Dir = 'SE' | 'SW' | 'NE' | 'NW';
export const DIRS: readonly Dir[] = ['SE', 'SW', 'NE', 'NW'];
export type FieldRole = 'tank' | 'melee' | 'ranged' | 'healer';

declare module '../battle' {
  interface Unit {
    /** field modes: depth speed of a knock-back slide (vx is the other axis) */
    vy?: number;
    /** field modes: one of four diagonal facings as drawn (SE / SW face the viewer, NE / NW face away) */
    dir?: Dir;
    role?: FieldRole;
    /** a bigger foe between the waves */
    elite?: boolean;
    /** time the unit fell (its body is cleared from the field a little later) */
    gone?: number;
    /** next time the unit looks for a better foe to engage */
    retarget?: number;
    /** escort fights (core/field/escort.ts): how hard this foe goes for the protected unit (multiplies its Unit.lure) */
    raid?: number;
    /** never pushed aside by other bodies (an escort's cart) */
    fixed?: boolean;
  }
  interface Action {
    /** the floor shape an area action lands on (fixed when it starts, so a telegraph is truthful) */
    shape?: Shape;
  }
  interface BattleState {
    /** set on an iso-arena fight (core/field/field.ts) */
    field?: FieldInfo;
  }
}

/** a group of foes entering together from one edge, `at` seconds into its wave */
export interface GroupDef {
  at: number; edge: 0 | 1 | 2 | 3; ids: string[]; elite?: boolean; boss?: boolean; done?: boolean;
  /** escort fights: the group's pull toward the protected unit (Unit.raid), and which side of a convoy it ambushes from */
  raid?: number; side?: 'far' | 'near';
}
export interface WaveDef { groups: GroupDef[]; boss?: boolean }
/** a lingering ground zone: every `FIELD.zone.every` seconds each foe of `side` standing in it catches `status` */
export interface Zone {
  id: number; side: Side; kind: 'pool' | 'ring'; x: number; y: number; r: number; r0: number;
  status: StatusId; power: number; time: number; dur: number; tick: number; owner: string; boss: boolean;
}
export interface FieldInfo {
  L: number;
  waves: WaveDef[];
  /** the wave under way (-1 before the first) and when it started */
  wave: number; waveT: number;
  kills: number; total: number; spawned: number;
  zones: Zone[]; nextZone: number;
  limit: number;
  ended?: 'clear' | 'wipe' | 'time';
  /** when the rage starts (default FIELD.rageAt; a duel starts it sooner) */
  rageAt?: number;
  /** a team-against-team fight (core/field/duel.ts): knights on both sides, BattleState.pvp decides the end */
  duel?: boolean;
  /** an escort fight (core/field/escort.ts): the unit the knights protect; the escort's rules decide the end */
  guard?: GuardInfo;
  /** an escort fight: how its foes come in scaled (the quest's strength and modifiers) */
  foe?: FoeMul;
  /** a free-for-all of several knight teams (core/field/brawl.ts): its own targeting, closing ring and end */
  brawl?: BrawlInfo;
  /** most the rage may reach (default 0.5: +50%), and what it adds every 10 s (default 0.1) */
  rageMax?: number; rageStep?: number;
}
/** a free-for-all (core/field/brawl.ts): the factions, who is out, the closing ring */
export interface BrawlInfo {
  /** every faction's side, in the order the teams were given (team 0 = 'p') */
  sides: Side[];
  /** where each faction (same order) started on the rim: 0..N-1 clockwise */
  slots: number[];
  /** factions knocked out, the earliest first: the tick, and the damage its knights had dealt (the tiebreak) */
  out: { side: Side; tick: number; dmg: number }[];
  /** the ring the fight is held in (floor units round the middle): `r` now; from `at` to `end` s it closes from r0 to r1 */
  r: number; r0: number; r1: number; at: number; end: number;
  /** drawn from the seed: mixed into each tick's turn order, so no team index is first on the same ticks of every brawl */
  salt: number;
  /** the rim's turn (radians), drawn per brawl */
  rot: number;
}
/** the protected unit of an escort fight and how the field serves it (every use below is gated on it being set) */
export interface GuardInfo {
  /** the protected unit (side 'p', not a knight: a cart, a carriage) */
  id: string;
  /** groups come in on their edge at the point nearest this floor spot (a convoy's ambush), else anywhere along it */
  near?: [number, number];
  /** waves are started by the escort's own rules (core/field/escort.ts), not by the wave clock */
  manual?: boolean;
  /** the way the protected unit faces / travels (floor unit vector): knights with nothing to fight keep formation round it */
  dir?: [number, number];
}
/** escort foes on top of the horde scaling: quest strength (per wave `ramp`), modifiers, the frenzy so far (`atkNow`) */
export interface FoeMul { hp: number; atk: number; ramp?: number; speed?: number; regen?: number; barrier?: number; atkNow?: number;
  /** a boss takes only this share of the quest's extra strength (hp / atk above 1), as a lane boss writ is scaled down */
  boss?: number }
export type FieldState = BattleState & { field: FieldInfo };

export type FieldEvent = BattleEvent
  | { t: 'wave'; n: number; of: number; boss: boolean }
  | { t: 'spawn'; unit: string; edge: number; elite: boolean; boss: boolean }
  /** an area action landed on its floor shape (the scene draws the burst / the chain's bolts) */
  | { t: 'area'; unit: string; skill: string; shape: Shape; hit: string[] }
  | { t: 'zone'; id: number; on: boolean }
  | { t: 'dodge'; unit: string };

/** tuning of the mode (a prototype: `npm run iso-balance` reports what these give) */
export const FIELD = {
  /** floor side in floor units, and how far inside the edge units stay */
  L: 520, edge: 8,
  /** fight time cap (s, a loss), and when the foes' rage starts (+10% every 10 s, at most +50%) */
  limit: 240, rageAt: 150,
  /** melee contact: bodies apart by at most this; ranged reach from the target's body edge; ranged step away inside kite */
  meleeGap: 7, rangedReach: 170, kite: 60,
  /** horde foes are many: each one is a share of a lane foe; elites are bigger; the boss is near its lane self */
  horde: { hp: 0.2, atk: 0.35, speed: 0.85, eliteHp: 3.2, eliteAtk: 1.4, eliteBw: 1.4, bossHp: 0.7, bossAtk: 0.9 },
  /** the next wave comes when this share of the current one is left, or after `gap` seconds */
  waveLeft: 0.35, waveGap: 22, waveLead: 1.6,
  zone: { dur: 4, every: 1, max: 14 },
  /** knights start stepping out of a boss's marked shape this long into its wind-up */
  react: 0.35,
  retarget: 0.45,
} as const;

// ------------------------------------------------------------------ geometry
const fdist = (a: Unit, b: Unit) => Math.hypot(a.x - b.x, a.y - b.y);
const clampF = (v: number) => Math.min(FIELD.L - FIELD.edge, Math.max(FIELD.edge, v));
/** unit vector from a to b (a fixed one when they stand on the same spot) */
function toward(ax: number, ay: number, bx: number, by: number): [number, number] {
  const dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy);
  return d < 1e-6 ? [1, 0] : [dx / d, dy / d];
}
const DIR_VEC: Record<Dir, [number, number]> = { SE: [1, 0], SW: [0, 1], NE: [0, -1], NW: [-1, 0] };
/** a knight (not a minion) on either side: the knight AI (roles, kiting, stepping out of marked shapes) runs it */
const isKnight = (u: Unit) => !!u.knightUuid && !u.minion;

/** the unit being resolved right now (its marked shape, not a fresh pick, decides who is hit) */
let resolving: Unit | undefined;
/** the fight being stepped is a free-for-all (set each step): a summon then comes out toward the middle of the floor,
 *  not along the four-way facing, which would treat the rim places unevenly */
let ffaStep = false;

export const FIELD_GEO: Geo = {
  dist: fdist,
  pick: (s, u, sk) => {
    if (!isHostile(sk)) return lanePick(s, u, sk);
    // a marked shape that caught nobody whiffs: no fall-back target
    if (resolving === u && u.action?.shape) return [];
    const engaged = u.target ? s.units.find(x => x.id === u.target && x.alive) : undefined;
    const aim = aimFor(s, u, sk, engaged ?? engage(s, u));
    return aim ? [aim] : [];
  },
  summonAt: u => {
    const [dx, dy] = ffaStep ? toward(u.x, u.y, FIELD.L / 2, FIELD.L / 2) : DIR_VEC[u.dir ?? 'SE'];
    return [clampF(u.x + dx * 22), clampF(u.y + dy * 22)];
  },
  knock: (src, t, v) => { if (t.fixed) return; const [nx, ny] = toward(src.x, src.y, t.x, t.y); t.vx += nx * v; t.vy = (t.vy ?? 0) + ny * v; },
  push: (u, t, v) => { if (t.fixed) return; const [nx, ny] = toward(u.x, u.y, t.x, t.y); t.vx += nx * v; t.vy = (t.vy ?? 0) + ny * v; },
  pullTo: (u, t) => { const [nx, ny] = toward(u.x, u.y, t.x, t.y); const d = u.bw + t.bw + 4; return [clampF(u.x + nx * d), clampF(u.y + ny * d)]; },
  diveTo: (u, t) => {
    const [nx, ny] = toward(t.x, t.y, u.x, u.y);
    const d = u.bw + t.bw + 2;
    face(u, t.x - u.x, t.y - u.y);
    return [clampF(t.x + nx * d), clampF(t.y + ny * d)];
  },
  dashTo: (u, t) => { const [nx, ny] = toward(t.x, t.y, u.x, u.y); const d = u.bw + t.bw + 4; return [clampF(t.x + nx * d), clampF(t.y + ny * d)]; },
  travel: (u, t) => fdist(u, t),
  impact: (s, u, a, _sk, targets) => (a.shape ? inShape(s, u, a.shape) : targets),
  direct: (_u, a) => !!a.shape,
};

/** the foes of `u` a shape catches (a chain: its hops still standing, in order) */
function inShape(s: BattleState, u: Unit, sh: Shape): Unit[] {
  if (sh.k === 'chain') return sh.ids.map(id => s.units.find(x => x.id === id)).filter((x): x is Unit => !!x && x.alive);
  const out: Unit[] = [];
  for (const t of s.units) if (t.alive && t.side !== u.side && touches(sh, t.x, t.y, t.bw)) out.push(t);
  return out;
}

/** turn to face a floor direction (hysteresis: a near-tie keeps the current facing, so it never flickers) */
function face(u: Unit, dx: number, dy: number) {
  const sx = dx - dy, sy = dx + dy;
  const m = (Math.abs(sx) + Math.abs(sy)) * 0.18;
  if (m < 1e-6) return;
  const cur = u.dir ?? 'SE';
  const e = sx > m ? true : sx < -m ? false : cur.endsWith('E');
  const so = sy > m ? true : sy < -m ? false : cur.startsWith('S');
  u.dir = `${so ? 'S' : 'N'}${e ? 'E' : 'W'}` as Dir;
  u.face = e ? 1 : -1;
}

// ------------------------------------------------------------------ roles and reach
function roleOf(u: Unit): FieldRole {
  if (isKnight(u)) {
    const c = CLASSES[u.defId];
    const heals = [...u.skills, u.ultimate ?? ''].some(id => skillOf(u, id)?.effects.some(e => e.kind === 'heal'));
    if (u.taunt) return 'tank';
    if (c?.role === 'Support' || heals) return u.melee ? 'melee' : 'healer';
  }
  return u.melee ? 'melee' : 'ranged';
}

function inReach(u: Unit, t: Unit): boolean {
  const d = fdist(u, t);
  if (u.melee) return d <= u.bw + t.bw + FIELD.meleeGap + (u.boss || t.boss ? 8 : 0);
  return d <= u.reach + t.bw;
}

/** a unit the field has not set up yet (a minion called mid-fight) */
function initUnit(u: Unit) {
  u.role = roleOf(u);
  u.vy ??= 0;
  if (!u.melee) u.reach = FIELD.rangedReach;
  if (!u.dir) { u.dir = 'SE'; face(u, FIELD.L / 2 - u.x, FIELD.L / 2 - u.y); }
}

/** units each foe already has on it this tick (presentation of a crowd: attackers spread out) */
const load = new Map<string, number>();
/** a free-for-all: units of one side on one foe (`<foe id>|<side>`), so a faction sees how many *others* are on it */
const sideLoad = new Map<string, number>();

/** the foe this unit engages: by role (tanks guard the team, the rest the nearest, spread over the foes) */
function engage(s: BattleState, u: Unit): Unit | undefined {
  const g = isKnight(u) ? guarded(s) : undefined;
  if (g) return engageGuarding(s, u, g);
  if ((s as FieldState).field?.brawl) return engageBrawl(s, u);
  // an assassin hunts the back line (battle.ts ARCH)
  if (u.arch === 'assassin') { const p = preyOf(s, u, e => e.role === 'ranged' || e.role === 'healer'); if (p) return p; }
  let best: Unit | undefined, bestS = Infinity;
  let cx = 0, cy = 0;
  if (u.role === 'tank') {
    let n = 0;
    for (const a of s.units) if (a.alive && a.side === u.side && !a.minion) { cx += a.x; cy += a.y; n++; }
    cx /= n || 1; cy /= n || 1;
  }
  for (const e of s.units) {
    if (!e.alive || e.side === u.side) continue;
    const d = fdist(u, e);
    let sc = d + (load.get(e.id) ?? 0) * (u.melee ? 26 : 8) - (e.taunt && !untaunted(u, e) ? 60 : 0) - (e.lure ?? 0) * (u.raid ?? 1);
    // a tank stands between its team and what comes at it
    if (u.role === 'tank') sc = Math.hypot(e.x - cx, e.y - cy) * 0.8 + d * 0.4 - (e.target && e.target !== u.id ? 25 : 0);
    // the current foe is kept unless another is clearly better (no dithering)
    if (e.id === u.target) sc -= 30;
    if (sc < bestS || (sc === bestS && best && e.id < best.id)) { best = e; bestS = sc; }
  }
  return best;
}

/** BRAWL_AIM: how a free-for-all spreads its fights (floor units of "nearness") */
export const BRAWL_AIM = {
  /** each unit of a third faction already on a foe makes it this much further (no pile-on of the whole arena) */
  gang: 34,
  /** a foe that is hitting this unit or its team is met this much sooner (fight back what fights you) */
  back: 40,
  /** the current foe is kept unless another is clearly better */
  keep: 45,
};

/** a free-for-all: the nearest foe, kept while it stays a fair fight; foes already set upon by other factions count as
 *  further away (the arena never converges on one team), foes hitting this team count as nearer */
function engageBrawl(s: BattleState, u: Unit): Unit | undefined {
  let best: Unit | undefined, bestS = Infinity;
  let cx = 0, cy = 0;
  if (u.role === 'tank') {
    let n = 0;
    for (const a of s.units) if (a.alive && a.side === u.side && !a.minion) { cx += a.x; cy += a.y; n++; }
    cx /= n || 1; cy /= n || 1;
  }
  const B = BRAWL_AIM;
  for (const e of s.units) {
    if (!e.alive || e.side === u.side) continue;
    const d = fdist(u, e);
    const on = load.get(e.id) ?? 0, mine = sideLoad.get(e.id + '|' + u.side) ?? 0;
    let sc = u.role === 'tank' ? Math.hypot(e.x - cx, e.y - cy) * 0.8 + d * 0.4 : d + mine * (u.melee ? 26 : 8);
    sc += (on - mine) * B.gang - (e.taunt ? 40 : 0);
    if (e.target) { const t = s.units.find(x => x.id === e.target); if (t && t.side === u.side) sc -= B.back; }
    if (e.id === u.target) sc -= B.keep;
    if (sc < bestS || (sc === bestS && best && e.id < best.id)) { best = e; bestS = sc; }
  }
  return best;
}

/** the unit an escort fight protects, while it stands (undefined in every other field fight) */
function guarded(s: BattleState): Unit | undefined {
  const id = (s as FieldState).field?.guard?.id;
  if (!id) return undefined;
  const g = s.units.find(x => x.id === id);
  return g?.alive ? g : undefined;
}

/** knights in an escort fight: threats to the protected unit first (the nearer a foe is to it, and one already on it,
 *  the sooner it is met); tanks stand between it and what comes, the back line picks off what is near it */
function engageGuarding(s: BattleState, u: Unit, g: Unit): Unit | undefined {
  let best: Unit | undefined, bestS = Infinity;
  for (const e of s.units) {
    if (!e.alive || e.side === u.side) continue;
    const d = fdist(u, e), dg = fdist(e, g);
    const onIt = e.target === g.id;
    let sc: number;
    if (u.role === 'tank') sc = dg * 0.9 + d * 0.3 - (onIt ? 60 : e.target && e.target !== u.id ? 25 : 0);
    else if (u.melee) sc = d * 0.5 + dg * 0.75 + (load.get(e.id) ?? 0) * 26 - (onIt ? 45 : 0);
    else sc = d + dg * 0.4 + (load.get(e.id) ?? 0) * 8 - (onIt ? 30 : 0);
    sc -= e.taunt ? 60 : 0;
    if (e.id === u.target) sc -= 30;
    if (sc < bestS || (sc === bestS && best && e.id < best.id)) { best = e; bestS = sc; }
  }
  return best;
}

/** whom a hostile skill is aimed at (its primary): the engaged foe, or for some skills a better one in reach */
function aimFor(s: BattleState, u: Unit, sk: SkillDef, engaged: Unit | undefined): Unit | undefined {
  if (sk.target === 'enemy_any_lowest' || sk.target === 'enemy_back') {
    let best: Unit | undefined, bs = Infinity, bd = Infinity;
    // a free-for-all breaks a tie (everyone at full HP) by distance, never by the ids (they name the factions)
    const ffa = !!(s as FieldState).field?.brawl;
    for (const e of s.units) {
      if (!e.alive || e.side === u.side || !inReach(u, e)) continue;
      if (sk.target === 'enemy_back' && e.melee && !e.minion) continue;
      const sc = sk.target === 'enemy_any_lowest' ? hpPct(e) : fdist(u, e);
      if (ffa) {
        const d = sk.target === 'enemy_any_lowest' ? fdist(u, e) : 0;
        if (sc < bs || (sc === bs && d < bd)) { best = e; bs = sc; bd = d; }
        continue;
      }
      if (sc < bs || (sc === bs && best && e.id < best.id)) { best = e; bs = sc; }
    }
    if (best) return best;
  }
  return engaged;
}

const MAGIC = new WeakMap<SkillDef, boolean>();
const isMagic = (sk: SkillDef) => {
  let v = MAGIC.get(sk);
  if (v === undefined) { v = sk.effects.some(e => e.kind === 'damage' && e.type === 'magic'); MAGIC.set(sk, v); }
  return v;
};

/**
 * The floor shape of a skill (undefined = a single target). How the lane's target kinds map onto the floor:
 *   enemy_line2      physical: a piercing line from the caster through its target; magic: chain lightning (target + 2 hops)
 *   enemy_cone       a wedge from the caster toward its target
 *   enemy_all        a burst circle on the target (bigger for ultimates); a boss's: a wide circle on the knights' middle
 *   enemy_around     a circle around the caster (SkillDef.radius)
 *   enemy_row_front  (boss front moves) a wide wedge from the boss toward its target
 *   enemy_row_back   (boss back-row moves) a circle on the back-liners (ranged / support knights)
 */
function shapeFor(s: BattleState, u: Unit, sk: SkillDef, aim: Unit, boss: boolean): Shape | undefined {
  const [nx, ny] = toward(u.x, u.y, aim.x, aim.y);
  // whose bodies a centred area looks at: every foe (two sides), or in a free-for-all the aimed faction only
  const ffa = !!(s as FieldState).field?.brawl;
  const theirs = (k: Unit) => (ffa ? k.side === aim.side : k.side !== u.side);
  const d = fdist(u, aim);
  switch (sk.target) {
    case 'enemy_line2': {
      if (isMagic(sk)) {
        const ids = [aim.id];
        let last = aim;
        for (let hop = 0; hop < 2; hop++) {
          let nxt: Unit | undefined, bd = 95;
          for (const e of s.units) {
            if (!e.alive || e.side === u.side || ids.includes(e.id)) continue;
            const dd = fdist(last, e);
            if (dd < bd) { bd = dd; nxt = e; }
          }
          if (!nxt) break;
          ids.push(nxt.id); last = nxt;
        }
        return { k: 'chain', x: u.x, y: u.y, ids };
      }
      const len = Math.max(d + 40, 120);
      return { k: 'line', x: u.x, y: u.y, x2: u.x + nx * len, y2: u.y + ny * len, w: 26 };
    }
    case 'enemy_cone':
      return { k: 'cone', x: u.x, y: u.y, r: Math.min(150, Math.max(80, d + 35)), ang: Math.atan2(ny, nx), half: 0.55 };
    case 'enemy_all': {
      if (boss) {
        let cx = 0, cy = 0, n = 0;
        for (const k of s.units) if (k.alive && theirs(k) && !k.minion) { cx += k.x; cy += k.y; n++; }
        return n ? { k: 'circle', x: cx / n, y: cy / n, r: 150 } : { k: 'circle', x: aim.x, y: aim.y, r: 150 };
      }
      return { k: 'circle', x: aim.x, y: aim.y, r: sk.ultimate ? 125 : 95 };
    }
    case 'enemy_around':
      return { k: 'circle', x: u.x, y: u.y, r: sk.radius ?? 95 };
    case 'enemy_row_front':
      return { k: 'cone', x: u.x, y: u.y, r: 125, ang: Math.atan2(ny, nx), half: 0.8 };
    case 'enemy_row_back': {
      // the back-liner nearest the middle of the back line
      let cx = 0, cy = 0, n = 0;
      const back = (k: Unit) => k.alive && theirs(k) && !k.minion && (k.role === 'ranged' || k.role === 'healer');
      for (const k of s.units) if (back(k)) { cx += k.x; cy += k.y; n++; }
      if (!n) return { k: 'circle', x: aim.x, y: aim.y, r: 85 };
      cx /= n; cy /= n;
      let best = aim, bd = Infinity;
      for (const k of s.units) if (back(k)) { const dd = Math.hypot(k.x - cx, k.y - cy); if (dd < bd) { bd = dd; best = k; } }
      return { k: 'circle', x: best.x, y: best.y, r: 85 };
    }
  }
  return undefined;
}

/** ailments that linger on the floor where an area skill carrying them lands */
const ZONE_STATUS: ReadonlySet<StatusId> = new Set(['poison', 'burn', 'slow']);

// ------------------------------------------------------------------ setup
/** where knights stand at the start: around the middle, front slots inside */
const START: [number, number][] = [[-14, -16], [16, 14], [-40, 26], [34, -36], [6, 46]];

export function createField(party: PartyMember[], waves: WaveDef[], floor: number, seed: number | string): FieldState {
  const c = FIELD.L / 2;
  const units: Unit[] = party.map(m => {
    const u = knightUnit(m);
    const [ox, oy] = START[m.slot] ?? [0, 0];
    u.x = u.homeX = c + ox; u.y = u.homeY = c + oy;
    u.vx = 0;
    initUnit(u);
    u.dir = 'SE'; u.face = 1;
    return u;
  });
  const total = waves.reduce((n, w) => n + w.groups.reduce((m, g) => m + g.ids.length, 0), 0);
  return {
    version: 2, rng: seedState(seed), floor, time: 0, units, projectiles: [], nextPid: 1, rage: 0, phase: 'fight',
    field: { L: FIELD.L, waves: waves.map(w => ({ ...w, groups: w.groups.map(g => ({ ...g, ids: [...g.ids] })) })), wave: -1, waveT: 0,
      kills: 0, total, spawned: 0, zones: [], nextZone: 1, limit: FIELD.limit },
  };
}

/** bring a group in at its edge */
function spawnGroup(s: FieldState, g: GroupDef, rng: Rng, ev: FieldEvent[]) {
  const f = s.field, L = FIELD.L, E = FIELD.edge;
  const along = 0.18 + rng.next() * 0.64;
  // a convoy's ambush comes in on the stretch of the edge nearest the convoy
  const near = f.guard?.near;
  const at = near ? Math.min(L * 0.88, Math.max(L * 0.12, (g.edge % 2 === 0 ? near[0] : near[1]) + (along - 0.5) * 160)) : along * L;
  g.ids.forEach((eid, i) => {
    const off = (i - (g.ids.length - 1) / 2) * 24;
    const t = Math.min(L - E, Math.max(E, at + off));
    const [x, y] = g.edge === 0 ? [t, E] : g.edge === 1 ? [L - E, t] : g.edge === 2 ? [t, L - E] : [E, t];
    const def = ENEMIES[eid];
    const boss = !!def.boss;
    const elite = !!g.elite && i === 0 && !boss;
    const n = f.spawned++;
    const u = hordeFoe(eid, n, s.floor, elite, f.foe, f.wave);
    if (g.raid !== undefined) u.raid = g.raid;
    // a boss's rhythm starts when it enters, not when the fight did
    if (u.pattern) u.pattern.next += s.time;
    u.x = u.homeX = x; u.y = u.homeY = y;
    initUnit(u);
    u.atkCd = 0.6 + (n % 5) * 0.12;
    s.units.push(u);
    ev.push({ t: 'spawn', unit: u.id, edge: g.edge, elite, boss });
  });
  g.done = true;
}

/** a foe as the field brings it in (the n-th of the fight): a share of its lane self (FIELD.horde), an elite bigger, a
 *  boss near its lane self; an escort's quest scaling on top (`m`, wave `wave`). Also read by the escort's power check. */
export function hordeFoe(eid: string, n: number, floor: number, elite: boolean, m?: FoeMul, wave = 0): Unit {
  const boss = !!ENEMIES[eid].boss;
  const slot = ENEMIES[eid].range === 'melee' ? n % 2 : 2 + (n % 3);
  const u = foeUnit(eid, slot, floor, `w${n}`);
  const H = FIELD.horde;
  const hpM = boss ? H.bossHp : H.hp * (elite ? H.eliteHp : 1);
  const atkM = boss ? H.bossAtk : H.atk * (elite ? H.eliteAtk : 1);
  u.maxHp = u.hp = Math.max(1, Math.floor(u.maxHp * hpM));
  u.patk = Math.max(1, Math.floor(u.patk * atkM)); u.matk = Math.max(1, Math.floor(u.matk * atkM));
  if (elite) { u.elite = true; u.bw = Math.round(u.bw * H.eliteBw); }
  if (m) escortFoe(u, m, wave);
  return u;
}

/** an escort fight's foe on top of the horde scaling: the quest's strength (growing per wave) and its modifiers */
export function escortFoe(u: Unit, m: FoeMul, wave: number) {
  const ramp = Math.pow(1 + (m.ramp ?? 0), Math.max(0, wave));
  const k = u.boss ? m.boss ?? 1 : 1;
  u.maxHp = u.hp = Math.max(1, Math.floor(u.maxHp * (1 + (m.hp * ramp - 1) * k)));
  const atk = (1 + (m.atk * ramp - 1) * k) * (m.atkNow ?? 1);
  u.patk = Math.max(1, Math.floor(u.patk * atk)); u.matk = Math.max(1, Math.floor(u.matk * atk));
  if (m.speed) u.speed += m.speed;
  if (m.regen) u.mod.regen = m.regen;
  if (m.barrier) u.barrier = Math.floor(u.maxHp * m.barrier);
}

// ------------------------------------------------------------------ tick
/** knights' danger this tick: a boss's marked shape past the reaction time, or a ground zone; `dangerSide` is whose it is
 *  (a knight only steps out of the other side's) */
const danger: Shape[] = [];
const dangerSide: Side[] = [];
/** danger[zoneDanger..] are ground zones: only ranged knights and healers walk out of those (brawlers fight on in them) */
let zoneDanger = 0;

export function fieldTick(s: FieldState): FieldEvent[] {
  const ev: FieldEvent[] = [];
  if (s.phase === 'done') return ev;
  withGeo(FIELD_GEO, () => step(s, ev));
  return ev;
}

function step(s: FieldState, ev: FieldEvent[]) {
  const f = s.field;
  ffaStep = !!f.brawl;
  const rng = new Rng(s.rng);
  const prevTime = s.time;
  s.time += DT;
  const bev = ev as BattleEvent[];

  // rage: a fight left too long tips toward the foe
  const rageAt0 = f.rageAt ?? FIELD.rageAt, rageAt = rageAt0 - (s.ragePull ?? 0);
  const rage = s.time > rageAt ? Math.min(f.rageMax ?? 0.5, Math.floor((s.time - rageAt) / 10 + 1) * (f.rageStep ?? 0.1)) : 0;
  if (rage > s.rage) { s.rage = rage; ev.push({ t: 'rage', pct: Math.round(rage * 100) }); }
  if (s.dealt) suddenDeath(s, s.time, rageAt0 - (s.sdPull ?? 0), bev);

  waves(s, rng, ev);
  zones(s, ev);

  // what each foe has on it, and the knights' danger, as the tick starts
  load.clear();
  sideLoad.clear();
  danger.length = 0;
  dangerSide.length = 0;
  for (const u of s.units) {
    if (!u.alive) continue;
    if (u.target) {
      load.set(u.target, (load.get(u.target) ?? 0) + 1);
      if (f.brawl) { const k = u.target + '|' + u.side; sideLoad.set(k, (sideLoad.get(k) ?? 0) + 1); }
    }
    const a = u.action;
    if (a?.pattern && !a.resolved && a.shape && a.shape.k !== 'chain' && a.t >= FIELD.react) { danger.push(a.shape); dangerSide.push(u.side); }
  }
  zoneDanger = danger.length;
  for (const z of f.zones) { danger.push({ k: 'circle', x: z.x, y: z.y, r: z.r }); dangerSide.push(z.side); }

  // a duel takes the units in turns from either end of the list, tick by tick (no side always moves first)
  // a free-for-all shuffles the factions' turn order every tick (no faction acts before another more often than after it)
  const order = f.brawl ? brawlTurns(s, Math.round(s.time / DT)) : f.duel && Math.round(s.time / DT) % 2 ? s.units.slice().reverse() : s.units;
  for (const u of order) {
    if (!u.alive) continue;
    if (!u.role) initUnit(u);
    if (!upkeep(s, u, bev, prevTime)) continue;
    // knock-back slide, both axes
    if (u.vx || u.vy) {
      u.x += u.vx * DT; u.y += (u.vy ?? 0) * DT;
      u.vx *= 0.86; u.vy = (u.vy ?? 0) * 0.86;
      if (Math.abs(u.vx) < 4) u.vx = 0;
      if (Math.abs(u.vy) < 4) u.vy = 0;
    }
    u.moving = false;
    u.holding = false;
    if (u.dummy) continue;
    if (!stir(s, u, bev)) continue;

    if (u.action) {
      const a = u.action;
      a.t += DT;
      if (!a.resolved && a.t >= a.windup) {
        a.resolved = true;
        resolving = u;
        const before = ev.length;
        try { resolveAction(s, rng, u, bev); } finally { resolving = undefined; }
        if (a.shape) landed(s, u, a.skill, a.shape, ev, before);
      }
      if (a.t >= a.total) u.action = undefined;
      continue;
    }
    if (!s.units.some(x => x.alive && x.side !== u.side)) {
      // an escort with no foe on the field: the knights keep formation round what they protect
      if (f.guard && isKnight(u)) follow(s, u);
      continue;
    }
    phaseCheck(s, u, bev);
    decide(s, u, rng, ev);
  }

  separate(s);
  if (f.brawl) closeRing(s);
  flyProjectiles(s, rng, bev);

  // the fallen: count kills, clear bodies a while after
  for (const e of ev) if (e.t === 'death') {
    const d = s.units.find(x => x.id === e.unit);
    if (d) { d.gone = s.time; if (d.side === 'e' && !d.minion) f.kills++; }
  }
  if (Math.floor(s.time * 2) !== Math.floor(prevTime * 2)) sweep(s);

  // the end: a duel by knock-out or its time limit (then the HP shares); else every wave in and fallen = win,
  // every knight down or the time cap = loss
  if (f.duel) duelEnd(s, bev);
  if (f.brawl) brawlEnd(s, bev);
  const last = f.wave >= f.waves.length - 1 && f.waves[f.wave]?.groups.every(g => g.done);
  if (f.duel || f.guard || f.brawl) { /* decided above / by the escort's rules (core/field/escort.ts) */ }
  else if (!knights(s, 'p').length) { s.result = 'loss'; f.ended = 'wipe'; }
  else if (last && !knights(s, 'e').length) {
    s.result = 'win'; f.ended = 'clear';
    for (const m of living(s, 'e')) dismiss(s, m, bev);
  } else if (s.time >= f.limit) { s.result = 'loss'; f.ended = 'time'; }
  if (s.result) { s.phase = 'done'; ev.push({ t: 'end', result: s.result }); }
  s.rng = rng.state;
}

/** a duel's end (BattleState.pvp, the lane arena's rule): a knock-out or the time limit, then the knights' HP shares
 *  decide, a near-tie by the damage dealt (battle.ts pvpVerdict), as in the lane arena */
function duelEnd(s: FieldState, ev: BattleEvent[]) {
  const pv = s.pvp;
  if (!pv) return;
  // (counted in place: this runs every tick)
  let a = 0, b = 0;
  for (const u of s.units) if (u.alive && !u.minion) { if (u.side === 'p') a++; else if (u.side === 'e') b++; }
  if (a && b && s.time < pv.limit) return;
  pv.end = a && b ? 'time' : 'ko';
  s.result = pvpVerdict(s);
  s.field.ended = pv.end === 'time' ? 'time' : 'wipe';
  for (const m of living(s, s.result === 'win' ? 'e' : 'p')) if (m.minion) dismiss(s, m, ev);
}

/** a free-for-all's turn order for one tick: the factions in an order drawn from the tick number and the brawl's salt (a
 *  fixed hash, not the fight's rng), each faction's units in list order starting one further along each tick */
const turnBuckets = new Map<Side, Unit[]>();
function brawlTurns(s: FieldState, tick: number): Unit[] {
  const sides = s.field.brawl!.sides;
  turnBuckets.clear();
  for (const sd of sides) turnBuckets.set(sd, []);
  for (const u of s.units) turnBuckets.get(u.side)?.push(u);
  const perm = sides.slice();
  let h = Math.imul((tick ^ s.field.brawl!.salt) + 0x9e3779b9, 0x85ebca6b) >>> 0;
  h ^= h >>> 15; h = Math.imul(h, 0x27d4eb2d) >>> 0;
  for (let i = perm.length - 1; i > 0; i--) {
    h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35) >>> 0; h ^= h >>> 16;
    const j = (h >>> 0) % (i + 1);
    [perm[i], perm[j]] = [perm[j], perm[i]];
  }
  const out: Unit[] = [];
  for (const sd of perm) {
    const b = turnBuckets.get(sd)!, n = b.length, o = n ? tick % n : 0;
    for (let i = 0; i < n; i++) out.push(b[(i + o) % n]);
  }
  return out;
}

/** a free-for-all's ring: past `at` it closes toward r1 by `end`; whoever stands outside is moved back onto it */
function closeRing(s: FieldState) {
  const b = s.field.brawl!;
  const k = Math.min(1, Math.max(0, (s.time - b.at) / Math.max(1e-6, b.end - b.at)));
  b.r = b.r0 + (b.r1 - b.r0) * k;
  const c = FIELD.L / 2;
  for (const u of s.units) {
    if (!u.alive) continue;
    const dx = u.x - c, dy = u.y - c, d = Math.hypot(dx, dy);
    if (d > b.r) { const q = b.r / d; u.x = c + dx * q; u.y = c + dy * q; }
  }
}

/** a free-for-all's end: a faction whose knights are all down is out (its minions leave with it); the fight ends when
 *  one faction is left or at the time limit. Placement: later out = better; those still standing at the end by their
 *  knights' HP share; the same tick (or the same share) by the damage dealt, then by the rim place */
function brawlEnd(s: FieldState, ev: BattleEvent[]) {
  const b = s.field.brawl!;
  const tick = Math.round(s.time / DT);
  const isOut = (sd: Side) => b.out.some(o => o.side === sd);
  const dmgOf = (sd: Side) => s.units.reduce((n, u) => n + (u.side === sd && !u.minion ? u.tally.dmg : 0), 0);
  const ix = (sd: Side) => b.slots[b.sides.indexOf(sd)];
  const fresh: { side: Side; tick: number; dmg: number }[] = [];
  for (const sd of b.sides) if (!isOut(sd) && !knights(s, sd).length) fresh.push({ side: sd, tick, dmg: dmgOf(sd) });
  // the same tick: less damage dealt goes out first (a worse place), then the later rim place
  fresh.sort((x, y) => x.dmg - y.dmg || ix(y.side) - ix(x.side));
  for (const o of fresh) {
    b.out.push(o);
    for (const m of living(s, o.side)) if (m.minion) dismiss(s, m, ev);
  }
  const left = b.sides.filter(sd => !isOut(sd));
  if (left.length > 1 && s.time < s.field.limit) return;
  // the end: those still standing, the lowest HP share first
  const rest = left.map(sd => ({ side: sd, tick, dmg: dmgOf(sd), hp: hpShare(s, sd) }))
    .sort((x, y) => x.hp - y.hp || x.dmg - y.dmg || ix(y.side) - ix(x.side));
  // two left at the time limit within PVP_RULES.margin of each other: the damage dealt decides (barriers, minions and
  // damage over time included, BattleState.dealt), as in the duel; still equal, the order above stands
  if (rest.length === 2 && s.dealt && Math.abs(rest[0].hp - rest[1].hp) < PVP_RULES.margin) {
    const d0 = Math.round(s.dealt[rest[0].side] ?? 0), d1 = Math.round(s.dealt[rest[1].side] ?? 0);
    if (d0 > d1) rest.reverse();
  }
  for (const o of rest) b.out.push({ side: o.side, tick: o.tick, dmg: o.dmg });
  s.field.ended = left.length > 1 ? 'time' : 'wipe';
  s.result = b.out[b.out.length - 1].side === 'p' ? 'win' : 'loss';
  for (const m of s.units) if (m.alive && m.minion) dismiss(s, m, ev);
}

/** a finished free-for-all's placings: faction sides from 1st to last */
export const brawlOrder = (s: FieldState): Side[] => (s.field.brawl ? s.field.brawl.out.map(o => o.side).reverse() : []);

/** the wave clock: start the next wave when this one is nearly done (or has run long), bring groups in on time */
function waves(s: FieldState, rng: Rng, ev: FieldEvent[]) {
  const f = s.field;
  const cur = f.waves[f.wave];
  if (f.wave < f.waves.length - 1 && !f.guard?.manual) {
    let next = !cur;
    if (cur && cur.groups.every(g => g.done)) {
      const size = cur.groups.reduce((n, g) => n + g.ids.length, 0);
      let left = 0;
      for (const u of s.units) if (u.alive && u.side === 'e' && !u.minion) left++;
      next = left <= Math.floor(size * FIELD.waveLeft) || s.time - f.waveT >= FIELD.waveGap;
    }
    if (next) {
      f.wave++;
      f.waveT = s.time + FIELD.waveLead;
      ev.push({ t: 'wave', n: f.wave + 1, of: f.waves.length, boss: !!f.waves[f.wave].boss });
    }
  }
  const w = f.waves[f.wave];
  if (w) for (const g of w.groups) if (!g.done && s.time >= f.waveT + g.at) spawnGroup(s, g, rng, ev);
}

/** ground zones tick: each pulse lays one stack of the zone's ailment on every foe standing in it */
function zones(s: FieldState, ev: FieldEvent[]) {
  const f = s.field;
  if (!f.zones.length) return;
  for (const z of f.zones) {
    z.time -= DT;
    z.tick -= DT;
    if (z.tick > 0) continue;
    z.tick += FIELD.zone.every;
    const sh: Shape = { k: 'circle', x: z.x, y: z.y, r: z.r, r0: z.r0 };
    for (const t of s.units) {
      if (!t.alive || t.side === z.side || !touches(sh, t.x, t.y, t.bw)) continue;
      addZoneStatus(t, z, ev, !!s.dealt);
    }
  }
  const keep = f.zones.filter(z => z.time > 0);
  if (keep.length !== f.zones.length) {
    for (const z of f.zones) if (z.time <= 0) ev.push({ t: 'zone', id: z.id, on: false });
    f.zones = keep;
  }
}

function addZoneStatus(t: Unit, z: Zone, ev: FieldEvent[], pvp: boolean) {
  // one stack laid, then only refreshed while the unit stays in (a zone never stacks a burn / poison up)
  addStatus(t, z.status, 1.4 / STATUS_SEC, has(t, z.status) ? 0 : 1, z.power, ev as BattleEvent[], z.boss, pvp ? z.side : undefined);
}

/** an area action has landed: tell the scene, and leave a ground zone where an ailment was spread */
function landed(s: FieldState, u: Unit, skill: string, sh: Shape, ev: FieldEvent[], before: number) {
  const hit: string[] = [];
  for (let i = before; i < ev.length; i++) { const e = ev[i]; if (e.t === 'strike' && e.unit === u.id) hit.push(...e.targets); }
  ev.push({ t: 'area', unit: u.id, skill, shape: sh, hit });
  if (sh.k === 'chain' || !u.alive) return;
  const sk = skillOf(u, skill);
  if (!isHostile(sk)) return;
  const st = sk.effects.find(e => e.kind === 'status' && ZONE_STATUS.has(e.status));
  if (!st || st.kind !== 'status') return;
  const f = s.field;
  let x: number, y: number, r: number, r0 = 0, kind: Zone['kind'] = 'pool';
  if (sh.k === 'circle') {
    x = sh.x; y = sh.y; r = sh.r * 0.85;
    // a burst around the caster leaves a ring of thorns / embers where it struck, clear in the middle
    if (sk.target === 'enemy_around') { kind = 'ring'; r = sh.r; r0 = sh.r * 0.45; }
  } else if (sh.k === 'cone') { x = sh.x + Math.cos(sh.ang) * sh.r * 0.6; y = sh.y + Math.sin(sh.ang) * sh.r * 0.6; r = sh.r * 0.42; }
  else { x = (sh.x + sh.x2) / 2; y = (sh.y + sh.y2) / 2; r = Math.hypot(sh.x2 - sh.x, sh.y2 - sh.y) * 0.3; }
  const power = Math.floor(u.patk * 0.25 * (st.status === 'burn' ? 1 + (u.mod.burnDmg ?? 0) : 1) * (st.coef ?? 1) * 0.6);
  const z: Zone = { id: f.nextZone++, side: u.side, kind, x, y, r, r0, status: st.status, power, time: FIELD.zone.dur, dur: FIELD.zone.dur, tick: 0.5, owner: u.id, boss: u.boss };
  f.zones.push(z);
  if (f.zones.length > FIELD.zone.max) { const old = f.zones.shift()!; ev.push({ t: 'zone', id: old.id, on: false }); }
  ev.push({ t: 'zone', id: z.id, on: true });
}

/** what a free unit does this tick: a skill if one is ready and lands, else step (by role) */
function decide(s: FieldState, u: Unit, rng: Rng, ev: FieldEvent[]) {
  void rng;
  if (!u.target || (u.retarget ?? 0) <= s.time || !s.units.some(x => x.id === u.target && x.alive)) {
    const t = engage(s, u);
    u.target = t?.id;
    u.retarget = s.time + FIELD.retarget;
  }
  const eng = u.target ? s.units.find(x => x.id === u.target) : undefined;
  if (u.arch === 'assassin' && eng && !inReach(u, eng)) shadowDive(s, u, eng, ev as BattleEvent[]);

  // knights step out of a marked boss move or a foe's ground zone before anything else
  if (isKnight(u)) {
    const upto = u.role === 'ranged' || u.role === 'healer' ? danger.length : zoneDanger;
    for (let i = 0; i < upto; i++) {
      if (dangerSide[i] === u.side) continue;
      const sh = danger[i];
      if (!touches(sh, u.x, u.y, u.bw)) continue;
      const [dx, dy] = exitDir(sh, u.x, u.y);
      walk(u, u.x + dx * 40, u.y + dy * 40, 1.1);
      return;
    }
  }

  const skillId = chooseSkill(s, u);
  for (const id of skillId ? (skillId === u.basic ? [skillId] : [skillId, u.basic]) : []) {
    if (id === u.basic && u.atkCd > 0) continue;
    const sk = skillOf(u, id);
    const pattern = !!u.pattern && s.time >= u.pattern.next && (u.pattern.queue ?? u.pattern.skill) === id;
    let tg: Unit[];
    let shape: Shape | undefined;
    if (isHostile(sk)) {
      let aim = aimFor(s, u, sk, eng);
      if (!aim) continue;
      const free = !!sk.anyRange || !!sk.leapTo;
      if (!free && !inReach(u, aim)) {
        if (eng && aim !== eng && inReach(u, eng)) aim = eng;
        else if (!(pattern && (sk.target === 'enemy_all' || sk.target === 'enemy_row_back'))) continue;
      }
      shape = shapeFor(s, u, sk, aim, pattern || u.boss);
      if (shape) {
        tg = inShape(s, u, shape);
        // a skill wasted on nobody waits; a boss's rhythm goes on regardless (its move just whiffs)
        if (!tg.length) { if (pattern) tg = [aim]; else continue; }
      } else tg = [aim];
    } else {
      tg = lanePick(s, u, sk);
    }
    if (!tg.length) continue;
    if (tg[0].side !== u.side) face(u, tg[0].x - u.x, tg[0].y - u.y);
    const n = ev.length;
    startAction(s, u, id, tg, ev as BattleEvent[]);
    if (shape && u.action) {
      u.action.shape = shape;
      for (let i = ev.length - 1; i >= n; i--) { const e = ev[i]; if (e.t === 'telegraph' && e.unit === u.id) (e as { shape?: Shape }).shape = shape; }
    }
    return;
  }
  move(s, u, eng);
}

/** step by role */
function move(s: FieldState, u: Unit, t: Unit | undefined) {
  const melee = u.melee;
  const g = isKnight(u) ? guarded(s) : undefined;
  if (g) return moveGuarding(s, u, t, g);
  if (isKnight(u) && (u.role === 'ranged' || u.role === 'healer' || u.role === 'tank')) {
    let cx = 0, cy = 0, n = 0;
    for (const a of s.units) if (a.alive && a.side === u.side && !a.minion && a !== u) { cx += a.x; cy += a.y; n++; }
    if (n) { cx /= n; cy /= n; } else { cx = u.x; cy = u.y; }
    if (u.role === 'tank') {
      if (t && Math.hypot(t.x - cx, t.y - cy) < 170) return closeIn(u, t);
      if (t) { const [nx, ny] = toward(cx, cy, t.x, t.y); return walk(u, cx + nx * 30, cy + ny * 30, 1); }
      return walk(u, cx, cy, 1);
    }
    // ranged / healers: step away from a foe that is too close (toward the team), keep near the team, close to reach
    const th = nearestFoe(s, u);
    if (th && fdist(u, th) < FIELD.kite + th.bw) {
      const [ax, ay] = toward(th.x, th.y, u.x, u.y);
      const [bx, by] = toward(u.x, u.y, cx, cy);
      return walk(u, u.x + (ax + bx * 0.5) * 40, u.y + (ay + by * 0.5) * 40, 1);
    }
    if (u.role === 'healer' && n && Math.hypot(u.x - cx, u.y - cy) > 70) return walk(u, cx, cy, 1);
    if (t && !inReach(u, t)) { const [nx, ny] = toward(t.x, t.y, u.x, u.y); return walk(u, t.x + nx * (u.reach - 20), t.y + ny * (u.reach - 20), 1); }
    if (t) face(u, t.x - u.x, t.y - u.y);
    u.holding = true;
    return;
  }
  if (!t) {
    // nothing to fight: drift toward the other side's middle
    let cx = 0, cy = 0, n = 0;
    for (const a of s.units) if (a.alive && a.side !== u.side) { cx += a.x; cy += a.y; n++; }
    if (n) walk(u, cx / n, cy / n, 1);
    return;
  }
  if (melee) return closeIn(u, t);
  // ranged foes: keep a little room, then shoot from reach
  if (fdist(u, t) < 45 + t.bw) { const [ax, ay] = toward(t.x, t.y, u.x, u.y); return walk(u, u.x + ax * 30, u.y + ay * 30, 1); }
  if (!inReach(u, t)) { const [nx, ny] = toward(t.x, t.y, u.x, u.y); return walk(u, t.x + nx * (u.reach - 25), t.y + ny * (u.reach - 25), 1); }
  face(u, t.x - u.x, t.y - u.y);
  u.holding = true;
}

/** a knight's step in an escort fight: everything is anchored on the protected unit, not on the team's middle */
function moveGuarding(s: FieldState, u: Unit, t: Unit | undefined, g: Unit) {
  if (u.role === 'tank') {
    // meet what comes near the cart; otherwise stand just off it toward the threat
    if (t && fdist(t, g) < 150) return closeIn(u, t);
    if (t) { const [nx, ny] = toward(g.x, g.y, t.x, t.y); return walk(u, g.x + nx * (g.bw + 26), g.y + ny * (g.bw + 26), 1); }
    return follow(s, u);
  }
  if (u.role === 'ranged' || u.role === 'healer') {
    const th = nearestFoe(s, u);
    if (th && fdist(u, th) < FIELD.kite + th.bw) {
      const [ax, ay] = toward(th.x, th.y, u.x, u.y);
      const [bx, by] = toward(u.x, u.y, g.x, g.y);
      return walk(u, u.x + (ax + bx * 0.5) * 40, u.y + (ay + by * 0.5) * 40, 1);
    }
    // the back line keeps close to the cart (healers closer)
    if (fdist(u, g) > (u.role === 'healer' ? 60 : 95)) return walk(u, g.x, g.y, 1);
    if (t && !inReach(u, t)) {
      const [nx, ny] = toward(t.x, t.y, u.x, u.y);
      const gx = t.x + nx * (u.reach - 20), gy = t.y + ny * (u.reach - 20);
      // never step further than a short leash from the cart to reach a target
      if (Math.hypot(gx - g.x, gy - g.y) < 130) return walk(u, gx, gy, 1);
      return follow(s, u);
    }
    if (t) face(u, t.x - u.x, t.y - u.y);
    u.holding = true;
    return;
  }
  // melee: intercept, but never chase far from the cart
  if (t && fdist(t, g) < 240) return closeIn(u, t);
  return follow(s, u);
}

/** where a knight stands round the protected unit when nothing calls it away: front slots ahead of it (the way it
 *  faces / travels), the back slots behind and to the sides */
const GUARD_SPOT: [number, number][] = [[42, -24], [42, 24], [-30, -44], [-44, 0], [-30, 44]];
function follow(s: FieldState, u: Unit) {
  const g = guarded(s);
  if (!g) return;
  const [dx, dy] = s.field.guard?.dir ?? [1, 0];
  const [a, b] = GUARD_SPOT[u.slot] ?? [0, 40];
  const gx = clampF(g.x + dx * a - dy * b), gy = clampF(g.y + dy * a + dx * b);
  if (Math.hypot(gx - u.x, gy - u.y) < 5) { face(u, dx, dy); u.holding = true; return; }
  walk(u, gx, gy, 1);
}

function nearestFoe(s: BattleState, u: Unit): Unit | undefined {
  let best: Unit | undefined, bd = Infinity;
  for (const e of s.units) {
    if (!e.alive || e.side === u.side) continue;
    const d = fdist(u, e);
    if (d < bd) { bd = d; best = e; }
  }
  return best;
}

/** melee: walk to touching distance on the near side of the target (the crowd spreads itself round it) */
function closeIn(u: Unit, t: Unit) {
  if (inReach(u, t)) { face(u, t.x - u.x, t.y - u.y); u.holding = true; return; }
  const [nx, ny] = toward(t.x, t.y, u.x, u.y);
  const d = u.bw + t.bw + 3;
  walk(u, t.x + nx * d, t.y + ny * d, 1);
}

function walk(u: Unit, gx: number, gy: number, mul: number) {
  const dx = gx - u.x, dy = gy - u.y, d = Math.hypot(dx, dy);
  if (d < 1.5) return;
  const sp = moveSpeed(u) * mul * (u.side === 'e' && !u.boss && !u.minion && !u.knightUuid ? FIELD.horde.speed : 1);
  const st = Math.min(d, sp * DT);
  u.x += dx / d * st; u.y += dy / d * st;
  u.moving = true;
  face(u, dx, dy);
}

/** separate()'s scratch: the living units' positions, widths and sides packed flat (the pair loop below reads these
 *  instead of the unit objects; results are the same to the bit, it only touches memory less) */
let SEP_X = new Float64Array(64), SEP_Y = new Float64Array(64), SEP_W = new Float64Array(64), SEP_I = new Int32Array(64);
const SEP_SIDE: string[] = [];
const SEP_U: Unit[] = [];
/** bodies keep apart (a boss does not budge; a unit swinging or holding gives less) */
function separate(s: BattleState) {
  const us = s.units;
  const n = us.length;
  if (SEP_X.length < n) { const c = n * 2; SEP_X = new Float64Array(c); SEP_Y = new Float64Array(c); SEP_W = new Float64Array(c); SEP_I = new Int32Array(c); }
  const X = SEP_X, Y = SEP_Y, W = SEP_W, I = SEP_I;
  let m = 0;
  for (let i = 0; i < n; i++) {
    const a = us[i];
    if (!a.alive) continue;
    X[m] = a.x; Y[m] = a.y; W[m] = a.bw; I[m] = i; SEP_SIDE[m] = a.side; SEP_U[m] = a; m++;
  }
  const hold = (x: Unit) => x.boss || x.fixed ? 0 : x.action || x.holding ? 0.35 : 1;
  for (let p = 0; p < m; p++) {
    const sa = SEP_SIDE[p], wa0 = W[p];
    for (let q = p + 1; q < m; q++) {
      const min = (wa0 + W[q]) * (sa === SEP_SIDE[q] ? 0.95 : 0.85);
      const dx = X[q] - X[p], dy = Y[q] - Y[p];
      if (dx >= min || dx <= -min || dy >= min || dy <= -min) continue;
      let d2 = dx * dx + dy * dy;
      if (d2 >= min * min) continue;
      const i = I[p], j = I[q];
      let ux: number, uy: number;
      if (d2 < 1e-6) { const k = (i * 7 + j * 13) % 8 / 8 * Math.PI * 2; ux = Math.cos(k); uy = Math.sin(k); d2 = 0; }
      else { const d = Math.sqrt(d2); ux = dx / d; uy = dy / d; }
      const over = min - Math.sqrt(d2);
      const a = SEP_U[p], b = SEP_U[q];
      let wa = hold(a), wb = hold(b);
      if (!wa && !wb) { wa = 0.1; wb = 0.1; }
      const tot = wa + wb;
      const push = over * 0.45;
      a.x -= ux * push * wa / tot; a.y -= uy * push * wa / tot;
      b.x += ux * push * wb / tot; b.y += uy * push * wb / tot;
      X[p] = a.x; Y[p] = a.y; X[q] = b.x; Y[q] = b.y;
    }
  }
  for (let p = 0; p < m; p++) { const u = SEP_U[p]; u.x = clampF(u.x); u.y = clampF(u.y); SEP_U[p] = undefined as unknown as Unit; }
}

/** clear fallen foes' bodies once nothing in flight or in hand refers to them (keeps the unit list short) */
function sweep(s: FieldState) {
  const ref = new Set<string>();
  for (const p of s.projectiles) { ref.add(p.src); ref.add(p.tgt); }
  for (const u of s.units) {
    if (u.action) for (const id of u.action.targets) ref.add(id);
    if (u.minion) ref.add(u.minion.owner);
    if (u.guardedBy) ref.add(u.guardedBy);
  }
  const keep = s.units.filter(u => u.alive || u.side === 'p' || !!u.knightUuid || u.gone === undefined || s.time - u.gone < 2.5 || ref.has(u.id));
  if (keep.length !== s.units.length) s.units = keep;
}

/** Advance by `seconds` of game time (fixed ticks). */
export function fieldAdvance(s: FieldState, seconds: number, carry = { acc: 0 }): FieldEvent[] {
  carry.acc += seconds;
  const out: FieldEvent[] = [];
  while (carry.acc >= DT && s.phase !== 'done') {
    carry.acc -= DT;
    for (const e of fieldTick(s)) out.push(e);
  }
  return out;
}

/** Run to completion (tests, balance). */
export function fieldSimulate(s: FieldState, maxSeconds = FIELD.limit + 5): FieldEvent[] {
  const all: FieldEvent[] = [];
  for (let i = 0; i < maxSeconds / DT && s.phase !== 'done'; i++) for (const e of fieldTick(s)) all.push(e);
  return all;
}

export const isField = (s: BattleState): s is FieldState => !!s.field;
