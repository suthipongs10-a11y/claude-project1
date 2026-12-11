/**
 * ลานประลองกลาดิเอเตอร์: the iso field's PvP form, a second arena beside the lane arena (core/arena.ts).
 *
 * Pure rules shared by the offline game (game/isoArena.ts) and the server (server/src/isoArena.ts): the config table,
 * the fight (a duel on the field, core/field/duel.ts, from two frozen team snapshots and a seed), the wager caps and
 * settlement, the injuries a fight leaves.
 *
 * What it shares with the lane arena: the unlock floor, the arena tickets (one per attack), arena coins and their
 * shop, the display name, the leagues and the Elo maths (ratingDeltas / applyDelta), the opponents' source (the
 * generated ladder and generated teams, and online the other players' defence teams), the team snapshots.
 * What is its own: the rating (start 1000), league, rank and season best, the offered opponents, the per-opponent
 * daily limit, the pending fight, the log.
 *
 * Owner's rules for PvP: players only watch (no input in the fight); knights never die in PvP but a knight that went
 * down is INJURED (core/knight.ts LifeState 'injured', healed with gold in the camp like any other injury) and must be
 * treated before it fights here again; wagers are in-game goods only (arena coins), a symmetric stake the house
 * matches 1:1 (no odds, no spectators' bets, no random payout), capped by league and tower progress, never knights.
 */
import { ARENA, partyOfSnap, type ArenaSnap, type FightResult, type MatchInit, type OppCard } from './arena';
import type { BattleState } from './battle';
import { createDuel, DUEL, fallenOf } from './field/duel';
import type { FieldState } from './field/field';

export const ISO_PVP = {
  /** the form's Thai name */
  th: 'ลานประลองกลาดิเอเตอร์',
  /** fight time limit (s): then the HP shares decide */
  fight: { limit: DUEL.limit },
  /** per ticket, like the lane arena: arena coins, and gold as a share of one tower battle's gold (core/arena.ts towerGold).
   *  A little more than the lane arena (coin 20 / 6, gold 0.5 / 0): a fight here can leave knights to be treated */
  reward: { win: { coin: 24, gold: 1 }, loss: { coin: 8, gold: 0.25 } },
  /**
   * Wager (arena coins, optional): both sides put up the same stake and the winner takes both. Against generated
   * teams and other players' frozen defences (every fight today) the house puts up the other half, 1:1, nothing else.
   * The stake is taken when the fight starts (so a balance never goes below zero and an abandoned fight is a lost one)
   * and paid back doubled on a win.
   *  - cap by league (index = LEAGUES): the most one fight may stake
   *  - also never more than `floorPer` x the highest tower floor cleared (new players stay small) and never more than
   *    `share` of the coins held
   *  - at most `perDay` wagered fights per arena day
   */
  wager: { league: [20, 30, 40, 60, 80, 100, 120], floorPer: 2, share: 0.25, perDay: 3, step: 5 },
  /** offline: how many fights the log keeps */
  logKeep: 20,
};

// ------------------------------------------------------------------ the fight
/** the fight: attacker's team on the left ('p'), defender's on the right ('e'), same seed => same fight */
export function createIsoPvp(att: ArenaSnap, def: ArenaSnap, seed: string): FieldState {
  return createDuel(partyOfSnap(att, 'a:'), partyOfSnap(def, 'd:'), seed, { limit: ISO_PVP.fight.limit });
}

/** the attacker's knights (their profile uuids) that went down in a finished fight */
export const attackerFallen = (s: BattleState): string[] => fallenOf(s, 'p').map(u => u.replace(/^a:/, ''));

// ------------------------------------------------------------------ rewards and wagers
const round5 = (x: number) => Math.round(x / 5) * 5;
export function isoReward(won: boolean, highestFloor: number): { arenaCoin: number; gold: number } {
  const r = won ? ISO_PVP.reward.win : ISO_PVP.reward.loss;
  return { arenaCoin: r.coin, gold: round5((25 + 8 * Math.max(10, highestFloor)) * r.gold) };
}

/** the most a player may stake on the next fight (0 = no wager possible) */
export function wagerCap(o: { league: number; highestFloor: number; coins: number; wagersToday: number }): number {
  const W = ISO_PVP.wager;
  if (o.wagersToday >= W.perDay) return 0;
  const byLeague = W.league[Math.max(0, Math.min(W.league.length - 1, o.league))];
  const cap = Math.min(byLeague, W.floorPer * Math.max(ARENA.unlockFloor, o.highestFloor), Math.floor(Math.max(0, o.coins) * W.share));
  return Math.max(0, Math.floor(cap / W.step) * W.step);
}

/** why this stake is refused (undefined = fine; 0 = no wager) */
export function stakeBlock(stake: unknown, cap: number): string | undefined {
  if (stake === 0 || stake === undefined) return undefined;
  if (typeof stake !== 'number' || !Number.isInteger(stake) || stake < 0) return 'เดิมพันไม่ถูกต้อง';
  if (stake % ISO_PVP.wager.step) return `เดิมพันเป็นจำนวนทีละ ${ISO_PVP.wager.step}`;
  if (cap <= 0) return `วันนี้เดิมพันครบ ${ISO_PVP.wager.perDay} ครั้งแล้ว หรือเหรียญไม่พอ`;
  if (stake > cap) return `เดิมพันได้สูงสุด ${cap} เหรียญ`;
  return undefined;
}

/** what a settled stake pays back (the stake was taken at the start): a win the stake and the house's match, a loss nothing */
export const stakePayout = (stake: number, won: boolean) => (won ? stake * 2 : 0);

// ------------------------------------------------------------------ what both modes hand to the UI
/** one fight: the lane arena's MatchInit plus the stake */
export interface IsoMatchInit extends MatchInit { stake: number }
export interface IsoFightResult extends FightResult {
  /** the stake put up, and what came back (0 on a loss) */
  stake: number; payout: number;
  /** the attacker's knights that went down and are now injured */
  injured: { uuid: string; name: string }[];
}
export interface IsoLogRow {
  id: string; t: number;
  opp: { id: string; name: string; rating: number; league: number };
  won: boolean; delta: number; stake: number; injured: number; abandoned?: boolean;
}
export interface IsoView {
  unlocked: boolean;
  name: string;
  rating: number; league: number; best: number; rank: number; total: number;
  season: number; seasonEndsAt: number; dayEndsAt: number;
  fightsToday: number; wagersToday: number;
  /** the most the next fight may stake right now */
  wagerCap: number;
  pending?: IsoMatchInit;
}
export interface IsoRet {
  ok: boolean;
  msg?: string;
  view?: IsoView;
  opps?: OppCard[];
  match?: IsoMatchInit;
  result?: IsoFightResult;
  rows?: IsoLogRow[];
}

