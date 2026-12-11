/**
 * ศึกตะลุมบอน (Grand Melee): many teams thrown into the colosseum at once, everyone against everyone, the last team
 * standing wins. A third form beside ลานประลองกลาดิเอเตอร์ (core/isoPvp.ts) and the King's Tournament (core/tourney.ts).
 *
 * Pure rules shared by the offline game (game/brawl.ts) and the server (server/src/brawl.ts): the config table, the
 * fight (a free-for-all on the field, core/field/brawl.ts, from frozen team snapshots and a seed), the placings and
 * their rewards, the injuries a fight leaves, the bots that fill the field (by power, 0.7x - 1.3x the player's team).
 *
 * Owner's rules for PvP, as in the iso duel: players only watch (no input in the fight); knights never die here but a
 * knight that went down is INJURED (core/knight.ts LifeState 'injured', healed with gold in the camp) and must be
 * treated before it fights here again; rewards are in-game currency only (arena coins and gold), fixed by the placing
 * alone (no wager, no odds, no random payout). One arena ticket per brawl, at most `perDay` brawls per arena day.
 */
import { botSnap, partyOfSnap, snapFaces, type ArenaSnap } from './arena';
import { hpShare, DT, type BattleState } from './battle';
import { BRAWL, brawlFallen, brawlPlaces, brawlSide, createBrawl } from './field/brawl';
import type { FieldState } from './field/field';

export const GRAND_MELEE = {
  /** the form's Thai name */
  th: 'ศึกตะลุมบอน',
  /** teams in one brawl: the choices offered, the default */
  sizes: [4, 6, 8] as const, size: 6,
  /** fight time limit (s): then the HP shares place whoever still stands */
  fight: { limit: BRAWL.limit },
  /** brawls per arena day (each also takes an arena ticket, like any arena fight) */
  perDay: 3,
  /** the other teams' power as a share of the player's: spread evenly over this range */
  spread: [0.7, 1.3] as [number, number],
  /**
   * Rewards by placing: arena coins from `last` (the consolation) up to `top + perTeam x N` for the winner, along
   * q^curve (q = 1 for 1st, 0 for last); gold as a share of one tower battle's gold on the highest floor (as the iso
   * duel pays: 1 per win, 0.25 per loss): `first` to the winner, `upper` to the top half, none below.
   */
  reward: { last: 8, top: 32, perTeam: 2, curve: 1.5, gold: { first: 1.5, upper: 0.5 } },
  /** how many brawls the log keeps */
  logKeep: 20,
};

export type BrawlKind = 'you' | 'player' | 'bot';
/** one team of a brawl as both modes hand it out (the snapshot is the team as it fights) */
export interface BrawlTeam { name: string; power: number; kind: BrawlKind; snap: ArenaSnap; rating?: number }
/** one brawl: everything needed to show it (and verify it); team 0 is the player's */
export interface BrawlMatchInit { id: string; seed: string; teams: BrawlTeam[]; replay?: boolean }

// ------------------------------------------------------------------ the fight
/** the fight: team 0 (the player) is side 'p', same seed => same fight */
export function createGrandMelee(m: { teams: { snap: ArenaSnap }[]; seed: string }): FieldState {
  return createBrawl(m.teams.map((t, i) => partyOfSnap(t.snap, i === 0 ? 'a:' : `t${i}:`)), m.seed, { limit: GRAND_MELEE.fight.limit });
}

/** the player's knights (their profile uuids) that went down in a finished brawl */
export const brawlInjured = (s: BattleState): string[] => brawlFallen(s, 0).map(u => u.replace(/^a:/, ''));

// ------------------------------------------------------------------ placings and rewards
const sizeOk = (n: number) => (GRAND_MELEE.sizes as readonly number[]).includes(n);
export const brawlSizeOk = (n: unknown): n is number => typeof n === 'number' && sizeOk(n);

/** what a placing pays (place 1 = winner of n teams) */
export function brawlReward(place: number, n: number, highestFloor: number): { arenaCoin: number; gold: number } {
  const R = GRAND_MELEE.reward;
  const q = n > 1 ? Math.max(0, Math.min(1, (n - place) / (n - 1))) : 1;
  const top = R.top + R.perTeam * n;
  const arenaCoin = R.last + Math.round((top - R.last) * Math.pow(q, R.curve));
  const share = place === 1 ? R.gold.first : q >= 0.5 ? R.gold.upper : 0;
  const gold = Math.round((25 + 8 * Math.max(10, highestFloor)) * share / 5) * 5;
  return { arenaCoin, gold };
}

/** one line of the placing table */
export interface BrawlRow { team: number; name: string; kind: BrawlKind; place: number; power: number;
  /** seconds into the fight the team was knocked out (undefined = still standing at the end) */
  out?: number;
  /** share of its knights' max HP still standing at the end */
  hp: number }
export interface BrawlResult {
  place: number; n: number; end: 'ko' | 'time'; time: number;
  table: BrawlRow[];
  reward: { arenaCoin: number; gold: number };
  /** the player's knights that went down and are now injured */
  injured: { uuid: string; name: string }[];
}

/** the placing table of a finished brawl (1st first) */
export function brawlTable(m: { teams: Pick<BrawlTeam, 'name' | 'kind' | 'power'>[] }, s: FieldState): BrawlRow[] {
  const b = s.field.brawl!;
  return brawlPlaces(s).map((ti, k) => {
    const side = brawlSide(ti), o = b.out.find(x => x.side === side)!;
    const standing = hpShare(s, side) > 0;
    return { team: ti, name: m.teams[ti].name, kind: m.teams[ti].kind, place: k + 1, power: m.teams[ti].power,
      ...(standing ? {} : { out: Math.round(o.tick * DT * 10) / 10 }), hp: Math.round(hpShare(s, side) * 1000) / 1000 };
  });
}

/** the result of a finished brawl for the player (team 0); the injuries are filled in by the save side */
export function brawlResult(m: { teams: Pick<BrawlTeam, 'name' | 'kind' | 'power'>[] }, s: FieldState, highestFloor: number): BrawlResult {
  const table = brawlTable(m, s);
  const n = m.teams.length;
  const place = table.find(r => r.team === 0)!.place;
  return { place, n, end: s.field.ended === 'time' ? 'time' : 'ko', time: Math.round(s.time * 100) / 100, table, reward: brawlReward(place, n, highestFloor), injured: [] };
}

// ------------------------------------------------------------------ the other teams
/**
 * A generated team for `key` whose power is as near `target` as the generated ladder allows: the generated teams
 * (core/arena.ts botSnap) grow with their rating, so the rating is searched. Deterministic: same key + target = same team.
 */
export function botAtPower(key: string, target: number): { rating: number; snap: ArenaSnap } {
  let lo = 300, hi = 3400;
  let best = { rating: lo, snap: botSnap(key, lo) };
  if (best.snap.power >= target) return best;
  for (let i = 0; i < 13 && hi - lo > 4; i++) {
    const mid = Math.round((lo + hi) / 2);
    const snap = botSnap(key, mid);
    if (Math.abs(snap.power - target) < Math.abs(best.snap.power - target)) best = { rating: mid, snap };
    if (snap.power < target) lo = mid; else hi = mid;
  }
  return best;
}

/** the power each of the other n-1 teams aims at: spread evenly over GRAND_MELEE.spread of the player's, in a seeded order */
export function brawlTargets(power: number, n: number, order: number[]): number[] {
  const [a, b] = GRAND_MELEE.spread;
  const k = n - 1;
  const steps = Array.from({ length: k }, (_, i) => (k === 1 ? 1 : a + (b - a) * i / (k - 1)));
  return order.map(i => Math.max(1, Math.round(power * steps[i % k])));
}

// ------------------------------------------------------------------ what both modes hand to the UI
export interface BrawlLogRow { id: string; t: number; n: number; place: number; coin: number; gold: number; injured: number; winner: string; abandoned?: boolean }
export interface BrawlView {
  unlocked: boolean;
  name: string;
  fightsToday: number; dayEndsAt: number;
  pending?: BrawlMatchInit;
}
export interface BrawlRet {
  ok: boolean;
  msg?: string;
  view?: BrawlView;
  match?: BrawlMatchInit;
  result?: BrawlResult;
  rows?: BrawlLogRow[];
}

/** a team card for the UI (faces of its knights) */
export const brawlFaces = (t: BrawlTeam) => snapFaces(t.snap);
