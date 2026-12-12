/**
 * A guild battle on the iso field: the form behind ศึกชิงปราสาท (core/guildWar.ts). Two alliances (two guilds) of up to
 * three knight teams ("squads") each, on the free-for-all machinery of core/field/brawl.ts with exactly two factions.
 *
 * One faction per ALLIANCE: alliance A is side 'p', alliance B is side 'f1'. "Ally" everywhere in the sim means the same
 * side, so single-target heals, guards and summons reach any knight of the same guild in the battle (any of its
 * squads), never the other guild; every hostile shape, zone and chain hits only the other guild. A boon for the whole
 * team (target ally_all) reaches the caster's own squad only (Unit.squad, battle.ts PVP_RULES.squadBoons). A squad is
 * a group of five units that start together (ids a<j>k<slot> / b<j>k<slot>, knight uuids prefixed ga<j>: / gb<j>:) —
 * the scene colours them apart and the war rules map the fallen back to owners.
 *
 * Rules of the field are the brawl's (field.ts BrawlInfo): no Death's Door, rage on both sides (BattleState.mirror), the
 * bloodlust from 40 s, the ring that closes on the middle from 55 s to 115 s, a 150 s limit. The end is the brawl's end
 * with two factions: the first alliance with no knight standing loses; at the time limit the higher knights' HP share
 * wins, then the damage dealt, then the rim place (drawn from the seed: `slots`) — always one winner, deterministic.
 *
 * Fair start: the two alliances face each other across the middle (rim places 0 and 1 of 2, which alliance gets which
 * place drawn from the seed, the whole rim turned by a seeded angle like the brawl), each alliance's squads side by side
 * on an arc round its place (front slots 0-1 inner), and the unit list order is shuffled by the seed (the engine walks
 * the list). tests/guildwar.test.ts measures the win share of each alliance over mirror battles.
 */
import { applyPvpRules, createBattle, type BattleState, type PartyMember, type Side, type Unit } from '../battle';
import type { EncounterDef } from '../data';
import { Rng, seedState } from '../rng';
import { BRAWL, brawlSlots, rimAngle } from './brawl';
import { brawlOrder, FIELD, type Dir, type FieldState } from './field';

export const GUILD_FIELD = {
  /** squads per alliance */
  maxSquads: 3,
  /** angle between neighbouring squads of one alliance (radians round the middle) */
  spread: 0.8,
  limit: BRAWL.limit,
};

const NO_FOES: EncounterDef = { id: 'GUILD', slots: [null, null, null, null, null] };
export const GW_SIDES: [Side, Side] = ['p', 'f1'];
/** unit id of squad j, slot s of alliance a (0 = A, 1 = B) */
export const gwUnitId = (a: 0 | 1, j: number, slot: number) => `${a ? 'b' : 'a'}${j}k${slot}`;
/** knight uuid prefix of squad j of alliance a */
export const gwPrefix = (a: 0 | 1, j: number) => `g${a ? 'b' : 'a'}${j}:`;
/** the alliance and squad of a unit id (a minion: pass its owner's id) */
export function gwSquadOf(id: string): { a: 0 | 1; j: number } | undefined {
  const m = /^([ab])(\d)k\d$/.exec(id);
  return m ? { a: m[1] === 'b' ? 1 : 0, j: Number(m[2]) } : undefined;
}

/** where slot `slot` of a squad stands: on the line from the middle at angle `ang`, facing in */
function spot(ang: number, slot: number): [number, number] {
  const c = FIELD.L / 2, ox = Math.cos(ang), oy = Math.sin(ang);
  const r = slot < 2 ? BRAWL.front : BRAWL.back;
  const lat = BRAWL.side[slot] ?? 0;
  return [c + ox * r - oy * lat, c + oy * r + ox * lat];
}
/** the angle of squad j of m of the alliance whose rim place is `place` (of 2) */
export function squadAngle(place: number, rot: number, j: number, m: number): number {
  return rimAngle(place, 2, rot) + (j - (m - 1) / 2) * GUILD_FIELD.spread;
}

function faceIn(u: Unit) {
  const c = FIELD.L / 2, dx = c - u.x, dy = c - u.y;
  const sx = dx - dy, sy = dx + dy;
  u.dir = `${sy >= 0 ? 'S' : 'N'}${sx >= 0 ? 'E' : 'W'}` as Dir;
  u.face = sx >= 0 ? 1 : -1;
}

/**
 * A guild battle: `a` and `b` are the squads (1..3 parties of up to five) of alliance A (side 'p') and B (side 'f1').
 * Same squads + same seed = same battle. Each party's knights should carry the prefix gwPrefix(alliance, squad).
 */
export function createGuildBattle(a: PartyMember[][], b: PartyMember[][], seed: number | string, o: { limit?: number } = {}): FieldState {
  if (!a.length || !b.length || a.length > GUILD_FIELD.maxSquads || b.length > GUILD_FIELD.maxSquads) throw new Error(`guild battle: ${a.length} v ${b.length} squads`);
  const slots = brawlSlots(2, 'gw|' + seed);
  const s = createBattle([], NO_FOES, 1, seed) as BattleState;
  const rot = new Rng(seedState('gw-rot|' + seed)).next() * Math.PI;
  const all: { al: 0 | 1; j: number; party: PartyMember[] }[] = [...a.map((party, j) => ({ al: 0 as const, j, party })), ...b.map((party, j) => ({ al: 1 as const, j, party }))];
  // the unit list in a seeded order of squads (the engine walks the list: no alliance always first)
  const r = new Rng(seedState('gw-list|' + seed));
  for (let i = all.length - 1; i > 0; i--) { const k = Math.floor(r.next() * (i + 1)); [all[i], all[k]] = [all[k], all[i]]; }
  for (const sq of all) {
    const side = GW_SIDES[sq.al], m = sq.al ? b.length : a.length;
    const ang = squadAngle(slots[sq.al], rot, sq.j, m);
    for (const u0 of createBattle(sq.party, NO_FOES, 1, seed).units) {
      const u: Unit = { ...u0, id: gwUnitId(sq.al, sq.j, u0.slot), side, squad: `${sq.al ? 'b' : 'a'}${sq.j}` };
      const [x, y] = spot(ang, u.slot);
      u.x = u.homeX = x; u.y = u.homeY = y;
      u.vx = 0; u.vy = 0;
      faceIn(u);
      u.ddCharges = 0; u.deathsDoor = false;
      s.units.push(u);
    }
  }
  s.mirror = true;
  applyPvpRules(s, [...a, ...b], true);
  s.rng = seedState(seed);
  const limit = o.limit ?? GUILD_FIELD.limit;
  const R = BRAWL.ring;
  return Object.assign(s, {
    field: { L: FIELD.L, waves: [], wave: -1, waveT: 0, kills: 0, total: 0, spawned: 0, zones: [], nextZone: 1, limit,
      rageAt: BRAWL.rageAt, rageMax: BRAWL.rageMax, rageStep: BRAWL.rageStep,
      brawl: { sides: [...GW_SIDES], slots, rot, out: [], r: R.r0, r0: R.r0, r1: R.r1, at: R.at, end: R.end,
        salt: Math.floor(new Rng(seedState('gw-turns|' + seed)).next() * 0x7fffffff) } },
  }) as FieldState;
}

/** the winning alliance of a finished guild battle (0 = A, 1 = B) */
export const gwWinner = (s: FieldState): 0 | 1 => (brawlOrder(s)[0] === GW_SIDES[0] ? 0 : 1);

/** the knights (uuids as the battle knew them, prefix included) of alliance `al` that went down */
export const gwFallen = (s: BattleState, al: 0 | 1): string[] =>
  s.units.filter(u => u.side === GW_SIDES[al] && !u.minion && u.knightUuid && !u.alive).map(u => u.knightUuid!);
