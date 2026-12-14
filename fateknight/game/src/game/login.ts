/**
 * รางวัลล็อกอินรายวัน (daily login rewards): free for everyone, nothing is sold here. A 28-day calendar per
 * "month"; one claim per game day; CUMULATIVE, not a streak: missing a day never resets anything, the player
 * simply reaches fewer calendar days before the month turns over.
 *
 * Day and month (no time zone anywhere, everything is a day number):
 *  - the day is the arena day (core/arena.ts arenaDay: turns at 06:00 Thai, the same roll-over the arena, the
 *    sweep counter, the farm limiter and the quest boards use)
 *  - the month ("รอบ") is 28 arena days counted from ARENA.season.epochDay (a Monday, 2026-01-05), i.e. exactly the
 *    arena's 28-day seasons: cycle = floor((arenaDay - epochDay) / 28). A new cycle starts the day counter at 0.
 *  - the calendar day paid by a claim is "claims so far this cycle + 1" (1..28). A cycle has 28 game days, one
 *    claim per day at most, so day 28 can be reached only by claiming on every one of the 28 days.
 *
 * Rewards are a table (LOGIN_REWARDS): gold, ore, EXP crystals, arena tickets and a few soul shards on ordinary
 * days; days 7 / 14 / 21 / 28 are milestones. Rarity stones (game/rarityStones.ts, หินระดับ) exist only for Epic
 * (3), Legendary (4 = ตำนาน), Mythic (5) and Divine (6): so day 21 pays the one tier below Legendary (Epic) and day
 * 28 pays ONE Legendary stone. Both go through the ordinary `grantRarityStone` (once per key) so a stone behaves
 * exactly as every other one; summon odds and pity are not touched.
 *
 * State: `p.login = { cycle, n, last }` (n claims this cycle, last = arena day of the latest claim). Online the
 * server keeps the same facts in table login_claims (one row per account and arena day) and overwrites p.login
 * from it before each command, so an edited or imported save cannot jump ahead (server/src/login.ts).
 * Pure: no clock here, callers pass `now`.
 */
import { ARENA, arenaDay, dayStart } from '../core/arena';
import { RARITY_TH } from '../core/knight';
import { addBound } from './bound';
import type { Profile, Resources } from './profile';
import { grantRarityStone, isRarityStone, rarityStoneName } from './rarityStones';

export const LOGIN = {
  /** calendar days per month (cycle) */
  days: 28,
  /** cycle 0 starts on this arena day: the arena's own epoch (Monday 2026-01-05), so a login month = an arena season */
  epochDay: ARENA.season.epochDay,
  /** milestone days (a better reward; the last one ends the month) */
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
/** the cycle ("month") number of a game day / of a moment */
export const loginCycleOfDay = (day: number) => Math.floor((day - LOGIN.epochDay) / LOGIN.days);
export const loginCycle = (now: number) => loginCycleOfDay(arenaDay(now));
/** when the cycle holding `now` ends (the start of the next one's first day), ms epoch */
export const loginCycleEnd = (now: number) => dayStart(LOGIN.epochDay + (loginCycle(now) + 1) * LOGIN.days);

/** a save's login counter as it stands for the cycle holding `now`: a counter of an older cycle counts as nothing */
export function loginProgress(p: Pick<Profile, 'login'>, now: number): { n: number; last: number } {
  const l = p.login, c = loginCycle(now);
  if (!l || l.cycle !== c) return { n: 0, last: l?.last ?? 0 };
  return { n: Math.max(0, Math.min(LOGIN.days, Math.floor(l.n))), last: l.last };
}

export interface LoginView {
  /** the cycle number and the game day */
  cycle: number; day: number;
  /** calendar days claimed this cycle (cells 1..n are claimed) */
  n: number;
  /** today's claim is done */
  claimedToday: boolean;
  /** a claim would work now (not claimed today, cycle not complete) */
  canClaim: boolean;
  /** the calendar day the next claim pays (0 when the month is complete) */
  next: number;
  reward?: LoginReward;
  /** game days left in this cycle counting today, and when it ends / when today ends */
  daysLeft: number; cycleEndsAt: number; dayEndsAt: number;
}
export function loginView(p: Pick<Profile, 'login'>, now: number): LoginView {
  const day = arenaDay(now), cycle = loginCycle(now), { n, last } = loginProgress(p, now);
  const claimedToday = last === day;
  const done = n >= LOGIN.days;
  const next = done ? 0 : n + 1;
  return {
    cycle, day, n, claimedToday, canClaim: !claimedToday && !done && last <= day, next,
    ...(next ? { reward: loginReward(next) } : {}),
    daysLeft: LOGIN.epochDay + (cycle + 1) * LOGIN.days - day, cycleEndsAt: loginCycleEnd(now), dayEndsAt: dayStart(day + 1),
  };
}

export interface LoginRet { ok: boolean; msg: string; day?: number; reward?: LoginReward; view?: LoginView }
/** why a claim cannot happen now (undefined = it can) */
export function loginBlock(p: Pick<Profile, 'login' | 'run' | 'roster'>, now: number): string | undefined {
  if (p.run) return 'กำลังปีนหอคอยอยู่ — กลับฐานก่อนค่อยรับรางวัล';
  const v = loginView(p, now);
  if (v.claimedToday) return 'วันนี้รับรางวัลล็อกอินไปแล้ว — มาใหม่ตอน 06:00';
  if (!v.next) return 'รับครบ 28 วันของรอบนี้แล้ว — รอบใหม่เริ่มตอน 06:00 ของวันแรกของรอบ';
  if (v.day < (p.login?.last ?? 0)) return 'เวลาเครื่องย้อนหลัง — รอให้ถึงวันใหม่';
  return undefined;
}

/**
 * Claim today's reward: pays calendar day n + 1, counts it and remembers today. Refuses (changes nothing) when
 * there is nothing to claim. The rarity stone, if any, is granted once per (cycle, day) key.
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
  if (r.rarityStone !== undefined && isRarityStone(r.rarityStone) && grantRarityStone(p, r.rarityStone, `login:${v.cycle}:${d}`)) addBound(p, 'rarityStones', r.rarityStone, 1);
  p.login = { cycle: v.cycle, n: d, last: v.day };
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
