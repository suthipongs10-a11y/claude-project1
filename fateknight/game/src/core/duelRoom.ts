/**
 * ห้องประลอง (duel rooms): players open a room with their own rules — how many players a side (1v1 / 2v2 / 3v3),
 * a team power ceiling, and a Gold stake — and others take the free seats. Pure rules and numbers only; the server
 * (server/src/rooms.ts) keeps the rooms, holds the stakes and runs the fights itself.
 *
 *  - every seat is one player with a full lane team (five knights), frozen when they sit down
 *  - seat i of side A fights seat i of side B: an ordinary arena fight (core/arena.ts createPvp, the same PvP rules
 *    and the same 90 seconds). Who stands on the left ("attacker") alternates by seat and by the room's seed, so
 *    neither side of the room owns the tie-break of pvpVerdict
 *  - the side with more won fights takes the room; equal wins are decided by the HP share left over all fights;
 *    still equal is a draw (every stake goes back, no fee)
 *  - nobody is hurt and no arena rating moves: a room is a duel between friends (or rivals), not the ladder
 */
import { createPvp, type ArenaSnap } from './arena';
import type { BattleState } from './battle';

export const ROOM = {
  /** the same door as the arena */
  unlockFloor: 10,
  /** players a side */
  sizes: [1, 2, 3] as readonly number[],
  /** team power ceiling a room may ask for (0 = no ceiling) */
  cap: { max: 99_999_999 },
  /** Gold each player puts in (0 = a friendly room). The winner's gain also counts toward the economy's daily
   *  Gold-from-players ceiling (server/src/guard.ts), so this is only the outer bound */
  stake: { max: 20_000 },
  /** the fee on a won stake: the economy's own 5% (at least 1), taken out of the game */
  fee: { pct: 0.05, min: 1 },
  /** an open room nobody filled is closed after this long and its stakes returned */
  ttlHours: 24,
  /** open rooms one account may sit in at once */
  openMax: 3,
  /** room fights a day: a free account, and an account that has supported the server */
  perDay: { free: 5, supporter: 50 },
  /** rows the lists show */
  listMax: 30, logKeep: 20,
  codeLen: 6,
} as const;

export type RoomSide = 'a' | 'b';
export const otherSide = (s: RoomSide): RoomSide => (s === 'a' ? 'b' : 'a');

export const roomFee = (stake: number) => (stake > 0 ? Math.min(stake, Math.max(ROOM.fee.min, Math.floor(stake * ROOM.fee.pct))) : 0);
/** what a winner gains on top of getting their own stake back */
export const roomNet = (stake: number) => stake - roomFee(stake);

/** null when the room's own numbers are fine, else why not */
export function roomRulesBlock(r: { size: number; cap: number; stake: number }): string | null {
  if (!ROOM.sizes.includes(r.size)) return 'เลือกได้ 1v1, 2v2 หรือ 3v3';
  if (!Number.isInteger(r.cap) || r.cap < 0 || r.cap > ROOM.cap.max) return 'เพดานพลังไม่ถูกต้อง';
  if (!Number.isInteger(r.stake) || r.stake < 0 || r.stake > ROOM.stake.max) return `เดิมพันได้ 0 ถึง ${ROOM.stake.max.toLocaleString('en-US')} Gold`;
  return null;
}
/** null when a team may sit in a room with this ceiling */
export const capBlock = (cap: number, power: number): string | null =>
  cap > 0 && power > cap ? `พลังทีม ${power.toLocaleString('en-US')} เกินเพดานห้อง ${cap.toLocaleString('en-US')}` : null;

/** which side of the room stands on the left in fight `ix` */
export function attackerOf(seed: string, ix: number): RoomSide {
  let h = ix;
  for (let i = 0; i < seed.length; i++) h = (h + seed.charCodeAt(i)) | 0;
  return (h & 1) === 0 ? 'a' : 'b';
}
/** the fight of seat `ix`: side A's team against side B's */
export function roomFight(a: ArenaSnap, b: ArenaSnap, seed: string, ix: number): BattleState {
  const att = attackerOf(seed, ix);
  return att === 'a' ? createPvp(a, b, `${seed}|${ix}`) : createPvp(b, a, `${seed}|${ix}`);
}

export interface RoomFightResult { att: RoomSide; won: RoomSide | 'draw'; hpA: number; hpB: number; secs: number }
const r4 = (x: number) => Math.round(x * 1e4) / 1e4;
/** read a finished room fight (the engine's own verdict; only its last-resort "equal damage" tie is a draw here) */
export function fightResult(final: BattleState, seed: string, ix: number): RoomFightResult {
  const att = attackerOf(seed, ix), pv = final.pvp;
  const pa = r4(pv?.a ?? 0), pe = r4(pv?.b ?? 0);
  const attWon = final.result === 'win';
  const won: RoomSide | 'draw' = pv?.by === 'tie' ? 'draw' : attWon ? att : otherSide(att);
  return { att, won, hpA: att === 'a' ? pa : pe, hpB: att === 'a' ? pe : pa, secs: Math.round(final.time) };
}

export interface SeriesResult { winner: RoomSide | 'draw'; winsA: number; winsB: number; hpA: number; hpB: number }
/** the room's result from its fights */
export function seriesResult(fights: RoomFightResult[]): SeriesResult {
  const winsA = fights.filter(f => f.won === 'a').length, winsB = fights.filter(f => f.won === 'b').length;
  const hpA = r4(fights.reduce((s, f) => s + f.hpA, 0)), hpB = r4(fights.reduce((s, f) => s + f.hpB, 0));
  const winner: RoomSide | 'draw' = winsA !== winsB ? (winsA > winsB ? 'a' : 'b') : hpA !== hpB ? (hpA > hpB ? 'a' : 'b') : 'draw';
  return { winner, winsA, winsB, hpA, hpB };
}

// ------------------------------------------------------------------ what the screens hear
export interface RoomSeat { name: string; power: number; me?: boolean }
export interface RoomCard {
  id: number; size: number; cap: number; stake: number; open: boolean; owner: string;
  a: (RoomSeat | null)[]; b: (RoomSeat | null)[];
  expiresAt: number;
  /** only for a player sitting in it */
  code?: string; mySide?: RoomSide; mine?: boolean;
}
export interface RoomDone {
  id: number; size: number; cap: number; stake: number;
  a: RoomSeat[]; b: RoomSeat[]; mySide: RoomSide;
  /** 'cancelled' = closed before it filled */
  winner: RoomSide | 'draw'; fights: RoomFightResult[];
  /** Gold this player gained (+) or lost (-) */
  gold: number; closedAt: number;
}
export interface RoomView {
  unlocked: boolean; supporter: boolean;
  used: number; limit: number; dayEndsAt: number;
  /** Gold from other players in the last 24 h and its ceiling */
  goldIn: number; goldCap: number;
  /** null = this account may stake; else what is still missing */
  stakeBlock: string | null;
  open: RoomCard[]; mine: RoomCard[]; done: RoomDone[];
}
/** a stored fight to watch */
export interface RoomReplay { room: number; ix: number; seed: string; a: ArenaSnap; b: ArenaSnap; an: string; bn: string; of: number }
export interface RoomRet { ok: boolean; msg?: string; view?: RoomView; card?: RoomCard; done?: RoomDone; replay?: RoomReplay }
