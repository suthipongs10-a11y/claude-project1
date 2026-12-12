/**
 * A free-for-all on the iso field (core/field/field.ts): the form behind ศึกตะลุมบอน (core/brawl.ts). Four to eight
 * knight teams stand round the rim of the floor, every team hostile to every other; the same knight AI runs them all
 * (roles, kiting, stepping out of other factions' ground zones) and nobody gives orders during the fight.
 *
 * Factions are sides: team 0 is side 'p' (the player whose fight it is: the HUD, the verification summary and the
 * injuries read it), the others 'f1'..'f7'. "Ally" everywhere in the sim means the same side, so heals, buffs, auras,
 * guards and summons stay inside a faction and every hostile shape, zone and chain hits every other faction.
 *
 * The rules are the iso duel's (core/field/duel.ts): no Death's Door, rage pushes every side (BattleState.mirror), and
 * the field's own free-for-all rules (field.ts BrawlInfo): targeting that spreads the fights (BRAWL_AIM), a ring that
 * closes on the middle after a while and a rising bloodlust (the rage, up to BRAWL.rageMax) so nobody can wait it out,
 * a hard time limit, and the placings by elimination order (field.ts brawlEnd).
 *
 * Fair start: the teams stand evenly round a circle about the middle, each facing in, front slots (0-1) inner; which
 * team gets which place on the circle is drawn from the seed (`slots`), and the field starts each tick one unit further
 * along its list (field.ts `rotate`), so no team always acts first. tests/brawl.test.ts measures wins per rim place
 * over many mirror brawls.
 */
import { applyPvpRules, createBattle, type BattleState, type PartyMember, type Side, type Unit } from '../battle';
import type { EncounterDef } from '../data';
import { Rng, seedState } from '../rng';
import { brawlOrder, FIELD, type Dir, type FieldState } from './field';

export const BRAWL = {
  /** teams in one brawl */
  min: 4, max: 8,
  /** fight time limit (s): then the knights' HP shares place whoever still stands */
  limit: 150,
  /** bloodlust: from `rageAt` s every side hits `rageStep` harder each 10 s, up to +rageMax */
  rageAt: 40, rageStep: 0.15, rageMax: 1.5,
  /** the ring: radius at the start (floor units round the middle), and from `at` to `end` s it closes to `r1` */
  ring: { r0: 250, r1: 80, at: 55, end: 115 },
  /** distance of a team's front row / back row from the middle, and sideways offsets by slot (front 0-1, back 2-4) */
  front: 150, back: 205, side: [-28, 28, -56, 0, 56],
};

const NO_FOES: EncounterDef = { id: 'BRAWL', slots: [null, null, null, null, null] };

/** the side of team i (team 0 is the player's 'p') */
export const brawlSide = (i: number): Side => (i === 0 ? 'p' : `f${i}`);

/** the angle round the middle of rim place k of n, the whole rim turned by `rot` (drawn per brawl: see createBrawl) */
export const rimAngle = (k: number, n: number, rot = 0) => Math.PI / 4 + rot + (2 * Math.PI * k) / n;

/** where a slot of the team at rim place k of n starts, facing the middle */
export function brawlSpot(k: number, n: number, slot: number, rot = 0): [number, number] {
  const c = FIELD.L / 2, a = rimAngle(k, n, rot);
  const ox = Math.cos(a), oy = Math.sin(a);
  const r = slot < 2 ? BRAWL.front : BRAWL.back;
  const lat = BRAWL.side[slot] ?? 0;
  // sideways: perpendicular to the line to the middle
  return [c + ox * r - oy * lat, c + oy * r + ox * lat];
}

/** the rim places drawn for n teams from the seed (team i stands at place slots[i]) */
export function brawlSlots(n: number, seed: number | string): number[] {
  const r = new Rng(seedState('brawl-slots|' + seed));
  const k = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(r.next() * (i + 1)); [k[i], k[j]] = [k[j], k[i]]; }
  return k;
}

function faceIn(u: Unit) {
  const c = FIELD.L / 2, dx = c - u.x, dy = c - u.y;
  const sx = dx - dy, sy = dx + dy;
  u.dir = `${sy >= 0 ? 'S' : 'N'}${sx >= 0 ? 'E' : 'W'}` as Dir;
  u.face = sx >= 0 ? 1 : -1;
}

/**
 * A free-for-all of `teams` (team 0 = side 'p', ids p0..p4; team i = side `f<i>`, ids f<i>k<slot>), same seed = same
 * fight. `slots` overrides the drawn rim places (tests).
 */
export function createBrawl(teams: PartyMember[][], seed: number | string, o: { limit?: number; slots?: number[] } = {}): FieldState {
  const n = teams.length;
  if (n < 2 || n > BRAWL.max) throw new Error(`brawl: ${n} teams`);
  const slots = o.slots ?? brawlSlots(n, seed);
  const s = createBattle([], NO_FOES, 1, seed) as BattleState;
  // the whole rim is turned by an angle drawn from the seed: the floor is square and the engine is not perfectly even
  // in every direction (mirror runs showed some rim places winning more than others when the rim always sat the same
  // way), so no rim place keeps a fixed direction from one brawl to the next
  const rot = new Rng(seedState('brawl-rot|' + seed)).next() * 2 * Math.PI / n;
  // the unit list order is drawn from the seed on its own: the engine walks the list (bodies pushed apart in turn,
  // first-found ties), so a fixed order would favour the teams listed first, by index or by rim place alike
  const listed = brawlSlots(n, 'list|' + seed);
  for (const i of listed) {
    const t = teams[i];
    const side = brawlSide(i);
    for (const u0 of createBattle(t, NO_FOES, 1, seed).units) {
      const u: Unit = i === 0 ? u0 : { ...u0, id: `${side}k${u0.slot}`, side };
      const [x, y] = brawlSpot(slots[i], n, u.slot, rot);
      u.x = u.homeX = x; u.y = u.homeY = y;
      u.vx = 0; u.vy = 0;
      faceIn(u);
      u.ddCharges = 0; u.deathsDoor = false;
      s.units.push(u);
    }
  }
  s.mirror = true;
  applyPvpRules(s, teams, true);
  s.rng = seedState(seed);
  const limit = o.limit ?? BRAWL.limit;
  const R = BRAWL.ring;
  return Object.assign(s, {
    field: { L: FIELD.L, waves: [], wave: -1, waveT: 0, kills: 0, total: 0, spawned: 0, zones: [], nextZone: 1, limit,
      rageAt: BRAWL.rageAt, rageMax: BRAWL.rageMax, rageStep: BRAWL.rageStep,
      brawl: { sides: teams.map((_, i) => brawlSide(i)), slots, rot, out: [], r: R.r0, r0: R.r0, r1: R.r1, at: R.at, end: R.end,
        salt: Math.floor(new Rng(seedState('brawl-turns|' + seed)).next() * 0x7fffffff) } },
  }) as FieldState;
}

/** a finished brawl's placings: team indexes from 1st to last */
export function brawlPlaces(s: FieldState): number[] {
  const sides = s.field.brawl!.sides;
  return brawlOrder(s).map(sd => sides.indexOf(sd));
}

/** the place (1 = winner) of team i in a finished brawl */
export const placeOf = (s: FieldState, i: number): number => brawlPlaces(s).indexOf(i) + 1;

/** the knights of team i that went down (their knight uuids as the battle knew them) */
export const brawlFallen = (s: BattleState, i: number): string[] =>
  s.units.filter(u => u.side === brawlSide(i) && !u.minion && u.knightUuid && !u.alive).map(u => u.knightUuid!);

export const isBrawl = (s: BattleState): s is FieldState => !!(s as FieldState).field?.brawl;
