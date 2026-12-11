/**
 * Camp sparring (ประลองในค่าย): two teams of the player's own knights fight each other.
 *
 * Both teams are built by the normal createBattle path (real stats, gear, Fate, synergies, rarity
 * skill power), so whatever createBattle learns later (new families, minions, buffs) carries over.
 * Team B is then mirrored onto the enemy side: ids e0..e4, x flipped around the arena centre,
 * facing left. Nothing else in the engine needs to know that the "enemies" are knights:
 * the AI, targeting, taunt and movement are already written per side.
 *
 * A spar has no Death's Door on either side (it is not a life-or-death fight) and rage pushes
 * both sides (BattleState.mirror), so a long stalemate still ends.
 */
import { applyPvpRules, createBattle, type BattleState, type PartyMember, type Unit } from './battle';
import type { EncounterDef } from './data';

const ARENA_W = 640;
const NO_FOES: EncounterDef = { id: 'SPAR', slots: [null, null, null, null, null] };

/** move a player-side knight unit onto the enemy side (mirror image of its own slot); the arena (core/arena.ts) uses it too */
export function mirrorUnit(u: Unit): Unit {
  return { ...u, id: `e${u.slot}`, side: 'e', x: ARENA_W - u.x, homeX: ARENA_W - u.homeX, face: -1 };
}

export function createSpar(teamA: PartyMember[], teamB: PartyMember[], seed: number | string): BattleState {
  const s = createBattle(teamA, NO_FOES, 1, seed);
  const b = createBattle(teamB, NO_FOES, 1, seed);
  s.units.push(...b.units.map(mirrorUnit));
  for (const u of s.units) { u.ddCharges = 0; u.deathsDoor = false; }
  s.mirror = true;
  applyPvpRules(s, [teamA, teamB]);
  return s;
}

/** who won a finished spar: team A is the left (player) side; a timeout with both sides standing is a draw */
export function sparWinner(s: BattleState): 'A' | 'B' | 'draw' | undefined {
  if (s.phase !== 'done') return undefined;
  const up = (side: 'p' | 'e') => s.units.some(u => u.alive && u.side === side && u.knightUuid);
  const a = up('p'), b = up('e');
  if (a && !b) return 'A';
  if (b && !a) return 'B';
  return 'draw';
}
