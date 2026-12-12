/**
 * Team against team on the iso field (core/field/field.ts): the PvP form of the field (ลานประลองกลาดิเอเตอร์,
 * game/isoArena.ts). Both sides are knight teams run by the same knight AI (roles, kiting, stepping out of the other
 * side's ground zones); nobody gives orders during the fight.
 *
 * The rules are the lane arena's (core/arena.ts createPvp): no Death's Door on either side, rage pushes both sides
 * (BattleState.mirror), a time limit after which the knights' HP shares decide (BattleState.pvp; an exact tie goes to
 * the defender). Only the geometry is the field's.
 *
 * Fair start: the two teams stand mirror images of each other across the floor's diagonal (swap x and y and side A's
 * spot is side B's), front slots (0-1) nearer the middle, back slots (2-4) behind them. Side A ('p') stands on the
 * left of the screen facing SE, side B ('e') on the right facing SW. The field takes the units in turns from either end
 * of its list tick by tick (field.ts `order`), so neither side always acts first; tests/isoPvp.test.ts measures the
 * win rate of side A in mirror matches.
 */
import { applyPvpRules, createBattle, type BattleState, type PartyMember, type Unit } from '../battle';
import type { EncounterDef } from '../data';
import { seedState } from '../rng';
import { FIELD, type Dir, type FieldState } from './field';

export const DUEL = {
  /** fight time limit (s) and when the rage starts (both sides) */
  limit: 100, rageAt: 50,
  /** distance from the middle of the floor along the line between the teams: front row, back row */
  front: 70, back: 135,
  /** sideways offsets by slot (front 0-1, back 2-4) */
  side: [-36, 36, -70, 0, 70],
};

const NO_FOES: EncounterDef = { id: 'DUEL', slots: [null, null, null, null, null] };

/** where a slot of side A starts (side B: the same point with x and y swapped) */
export function duelSpot(slot: number): [number, number] {
  const c = FIELD.L / 2;
  const d = slot < 2 ? DUEL.front : DUEL.back;
  const lat = DUEL.side[slot] ?? 0;
  // the line between the teams runs along (1, -1); sideways is (1, 1)
  return [c - d * Math.SQRT1_2 + lat * Math.SQRT1_2, c + d * Math.SQRT1_2 + lat * Math.SQRT1_2];
}

function place(u: Unit, x: number, y: number, dir: Dir) {
  u.x = u.homeX = x; u.y = u.homeY = y;
  u.vx = 0; u.vy = 0;
  u.dir = dir; u.face = dir.endsWith('E') ? 1 : -1;
}

/** a duel: team A on the left ('p', ids p0..p4), team B on the right ('e', ids e0..e4), same seed = same fight */
export function createDuel(teamA: PartyMember[], teamB: PartyMember[], seed: number | string, o: { limit?: number; rageAt?: number } = {}): FieldState {
  const s = createBattle(teamA, NO_FOES, 1, seed) as BattleState;
  const b = createBattle(teamB, NO_FOES, 1, seed);
  for (const u of s.units) { const [x, y] = duelSpot(u.slot); place(u, x, y, 'SE'); }
  for (const u0 of b.units) {
    const u: Unit = { ...u0, id: `e${u0.slot}`, side: 'e' };
    const [x, y] = duelSpot(u.slot);
    place(u, y, x, 'SW');
    s.units.push(u);
  }
  for (const u of s.units) { u.ddCharges = 0; u.deathsDoor = false; }
  s.mirror = true;
  s.pvp = { limit: o.limit ?? DUEL.limit };
  applyPvpRules(s, [teamA, teamB], true);
  s.rng = seedState(seed);
  return Object.assign(s, {
    field: { L: FIELD.L, waves: [], wave: -1, waveT: 0, kills: 0, total: 0, spawned: 0, zones: [], nextZone: 1, limit: o.limit ?? DUEL.limit,
      rageAt: o.rageAt ?? DUEL.rageAt, duel: true },
  }) as FieldState;
}

/** the knights of a side that went down in a finished duel (their knight uuids as the battle knew them) */
export const fallenOf = (s: BattleState, side: 'p' | 'e'): string[] =>
  s.units.filter(u => u.side === side && !u.minion && u.knightUuid && !u.alive).map(u => u.knightUuid!);
