/**
 * รางวัลล็อกอินรายวัน (daily login rewards): free for everyone, nothing is sold here. Every player has a calendar
 * of their own: claim number n pays calendar day n (1..28); after the 28th claim the next claim starts a new
 * round at day 1. One claim per game day; CUMULATIVE, not a streak: missing days costs nothing, there is no
 * month boundary and no expiry, so a player who starts mid-season or skips days still reaches day 28 after 28
 * claims in all.
 *
 * Day (no time zone anywhere, everything is a day number): the arena day (core/arena.ts arenaDay: turns at 06:00
 * Thai, the same roll-over the arena, the sweep counter, the farm limiter and the quest boards use).
 *
 * Rewards are a table (LOGIN_REWARDS): gold, ore, EXP crystals, arena tickets and a few soul shards on ordinary
 * days; days 7 / 14 / 21 / 28 are milestones. Rarity stones (game/rarityStones.ts, หินระดับ) exist only for Epic
 * (3), Legendary (4 = ตำนาน), Mythic (5) and Divine (6): so day 21 pays the one tier below Legendary (Epic) and day
 * 28 pays ONE Legendary stone, once per round (grant key `login:r<round>:<day>`). They go through the ordinary
 * `grantRarityStone` (and are account-bound, game/bound.ts); summon odds and pity are not touched.
 *
 * State: `p.login = { cycle, n, last }`: `cycle` is the round number (0 = the first round), `n` the claims made in
 * that round (1..28; 28 means the round is complete and the next claim opens round + 1), `last` the arena day of
 * the latest claim. Saves written by the first version (cycle = the arena season) carry over as they are: their n
 * is their position in the first round and no stone is paid twice (the old grant keys differ from the new ones).
 * Online the server keeps one row per claim in login_claims and rebuilds p.login from the number of rows
 * (server/src/login.ts). Pure: no clock here, callers pass `now`.
 */
import { ARENA, arenaDay, dayStart } from '../core/arena';
import { RARITY_TH } from '../core/knight';
import { addBound } from './bound';
import type { Profile, Resources } from './profile';
import { grantRarityStone, isRarityStone, rarityStoneName } from './rarityStones';

export const LOGIN = {
  /** calendar days (claims) per round */
  days: 28,
  /** milestone days (a better reward; the last one ends the round) */
  milestones: [7, 14, 21, 28] as readonly number[],
  /** arena tickets a claim may lift the purse to (the arena's own ceiling) */
  ticketMax: ARENA.tickets.max,
};

export type LoginRes = Partial<Pick<Resources, 'ore' | 'expCrystals' | 'arenaTicket' | 'shards'>>;
export interface LoginReward extends LoginRes {
  /** every day pays some Gold */
  gold: number;
  /** one rarity stone of this rarity (3 Epic .. 6 Divine; game/rarityStones.ts) */
  rarityStone?: number;
}
export const LOGIN_RES_KEYS = ['gold', 'ore', 'expCrystals', 'arenaTicket', 'shards'] as const;

/** day -> reward: [gold, ore, expCrystals, arenaTicket, shards, rarityStone] (0 = none). Index 0 is calendar day 1. */
const T: [number, number, number, number, number, number][] = [
  // week 1 (day 7 = milestone)
  [300, 4, 0, 0, 0, 0], [320, 0, 2, 0, 0, 0], [340, 4, 0, 1, 0, 0], [360, 0, 0, 0, 15, 0], [380, 4, 1, 0, 0, 0], [400, 4, 0, 1, 0, 0],
  [1400, 10, 3, 2, 20, 0],
  // week 2 (day 14)
  [400, 5, 0, 0, 0, 0], [420, 0, 1, 0, 15, 0], [440, 5, 0, 1, 0, 0], [460, 5, 1, 0, 0, 0], [480, 0, 0, 0, 0, 0], [500, 5, 1, 1, 15, 0],
  [2000, 12, 4, 2, 30, 0],
  // week 3 (day 21: the tier below Legendary, Epic)
  [500, 5, 0, 0, 0, 0], [520, 0, 1, 0, 0, 0], [540, 6, 0, 1, 15, 0], [560, 6, 1, 0, 0, 0], [580, 6, 0, 0, 0, 0], [600, 0, 1, 1, 15, 0],
  [2800, 15, 5, 2, 45, 3],
  // week 4 (day 28: ONE Legendary stone)
  [600, 6, 0, 0, 0, 0], [620, 0, 1, 0, 15, 0], [640, 6, 0, 1, 0, 0], [660, 6, 1, 0, 0, 0], [680, 6, 1, 0, 0, 0], [700, 0, 1, 1, 15, 0],
  [3600, 20, 6, 3, 0, 4],
];
export const LOGIN_REWARDS: readonly LoginReward[] = T.map(([gold, ore, expCrystals, arenaTicket, shards, rarityStone]) => ({
  gold, ...(ore ? { ore } : {}), ...(expCrystals ? { expCrystals } : {}), ...(arenaTicket ? { arenaTicket } : {}),
  ...(shards ? { shards } : {}), ...(rarityStone ? { rarityStone } : {}),
}));
if (LOGIN_REWARDS.length !== LOGIN.days) throw new Error('LOGIN_REWARDS must have one entry per calendar day');

/** the reward of calendar day d (1..28) */
export const loginReward = (d: number): LoginReward | undefined => LOGIN_REWARDS[d - 1];
export const isMilestone = (d: number) => LOGIN.milestones.includes(d);
/** what the whole month pays, per resource, and the rarity stones by rarity */
export function loginTotals(): { res: Record<(typeof LOGIN_RES_KEYS)[number], number>; stones: Record<string, number> } {
  const res = { gold: 0, ore: 0, expCrystals: 0, arenaTicket: 0, shards: 0 };
  const stones: Record<string, number> = {};
  for (const r of LOGIN_REWARDS) {
    for (const k of LOGIN_RES_KEYS) res[k] += r[k] ?? 0;
    if (r.rarityStone !== undefined) stones[r.rarityStone] = (stones[r.rarityStone] ?? 0) + 1;
  }
  return { res, stones };
}

// ------------------------------------------------------------------ state
export interface LoginSave { cycle: number; n: number; last: number }

/** where the next claim lands: a complete round (n = 28) hands over to the next round at day 1 */
function position(p: Pick<Profile, 'login'>): { round: number; n: number; last: number } {
  const l = p.login;
  if (!l) return { round: 0, n: 0, last: 0 };
  const n = Math.max(0, Math.min(LOGIN.days, Math.floor(l.n)));
  return n >= LOGIN.days ? { round: l.cycle + 1, n: 0, last: l.last } : { round: l.cycle, n, last: l.last };
}

export interface LoginView {
  /** the round number (0 = first) the next claim belongs to, and the game day */
  round: number; day: number;
  /** claims made in the round on screen (cells 1..n are claimed; a round finished today still shows 28) */
  n: number;
  /** today's claim is done */
  claimedToday: boolean;
  /** a claim would work now (not claimed today) */
  canClaim: boolean;
  /** the calendar day the next claim pays (1..28) */
  next: number;
  reward?: LoginReward;
  /** when today ends */
  dayEndsAt: number;
}
export function loginView(p: Pick<Profile, 'login'>, now: number): LoginView {
  const day = arenaDay(now), pos = position(p), claimedToday = pos.last === day;
  const finishedToday = claimedToday && (p.login?.n ?? 0) >= LOGIN.days;
  const next = pos.n + 1;
  return {
    round: pos.round, day, n: finishedToday ? LOGIN.days : pos.n, claimedToday, canClaim: !claimedToday && pos.last <= day, next,
    reward: loginReward(next), dayEndsAt: dayStart(day + 1),
  };
}

export interface LoginRet { ok: boolean; msg: string; day?: number; reward?: LoginReward; view?: LoginView }
/** why a claim cannot happen now (undefined = it can) */
export function loginBlock(p: Pick<Profile, 'login' | 'run' | 'roster'>, now: number): string | undefined {
  if (p.run) return 'กำลังปีนหอคอยอยู่ — กลับฐานก่อนค่อยรับรางวัล';
  const v = loginView(p, now);
  if (v.claimedToday) return 'วันนี้รับรางวัลล็อกอินไปแล้ว — มาใหม่ตอน 06:00';
  if (v.day < (p.login?.last ?? 0)) return 'เวลาเครื่องย้อนหลัง — รอให้ถึงวันใหม่';
  return undefined;
}

/**
 * Claim today's reward: pays calendar day n + 1, counts it and remembers today. Refuses (changes nothing) when
 * there is nothing to claim. The rarity stone, if any, is granted once per (round, day) key.
 */
export function loginClaim(p: Profile, now: number): LoginRet {
  const why = loginBlock(p, now);
  if (why) return { ok: false, msg: why };
  const v = loginView(p, now), d = v.next, r = loginReward(d)!;
  for (const k of LOGIN_RES_KEYS) {
    const add = r[k] ?? 0;
    if (!add) continue;
    p.res[k] = k === 'arenaTicket' ? Math.min(Math.max(p.res.arenaTicket ?? 0, LOGIN.ticketMax), (p.res.arenaTicket ?? 0) + add) : (p.res[k] ?? 0) + add;
  }
  // a login stone is account-bound (game/bound.ts): used like any other, never sellable on the player market
  if (r.rarityStone !== undefined && isRarityStone(r.rarityStone) && grantRarityStone(p, r.rarityStone, `login:r${v.round}:${d}`)) addBound(p, 'rarityStones', r.rarityStone, 1);
  p.login = { cycle: v.round, n: d, last: v.day };
  const after = loginView(p, now);
  return { ok: true, msg: `รับรางวัลล็อกอินวันที่ ${d}: ${rewardText(r)}`, day: d, reward: r, view: after };
}

/** a Thai line for a reward ("Gold 300 • แร่ 4 • …") */
export function rewardText(r: LoginReward): string {
  const out: string[] = [];
  if (r.gold) out.push(`Gold ${r.gold.toLocaleString('en-US')}`);
  if (r.ore) out.push(`แร่ ${r.ore}`);
  if (r.expCrystals) out.push(`EXP Crystal ${r.expCrystals}`);
  if (r.arenaTicket) out.push(`ตั๋วอารีน่า ${r.arenaTicket}`);
  if (r.shards) out.push(`หินวิญญาณ ${r.shards}`);
  if (r.rarityStone !== undefined) out.push(`${rarityStoneName(r.rarityStone)} 1 ก้อน`);
  return out.join(' • ');
}
export const rarityLabel = (r: number) => RARITY_TH[r] ?? String(r);

/** a loaded save's counter: only a well-formed one survives */
export function loginClean(p: Profile) {
  const l = p.login as unknown;
  if (l === undefined) return;
  const o = l as Partial<LoginSave> | null;
  const cycle = Math.floor(Number(o?.cycle)), n = Math.floor(Number(o?.n)), last = Math.floor(Number(o?.last));
  if (o && typeof o === 'object' && Number.isFinite(cycle) && Number.isFinite(n) && Number.isFinite(last) && n >= 0 && last >= 0) {
    p.login = { cycle, n: Math.min(LOGIN.days, n), last };
  } else delete p.login;
}
