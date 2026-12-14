/**
 * รางวัลล็อกอินรายวัน (game/login.ts): the calendar, one claim per game day, cumulative (no streak), the month's
 * turn-over, the budget against the tower's own income, and that the rarity stones it pays behave like any other.
 */
import { describe, expect, test } from 'vitest';
import { ARENA, arenaDay, dayStart } from '../src/core/arena';
import { RARITY_TH } from '../src/core/knight';
import { battleLoot, SUMMON_COST } from '../src/core/meta';
import { migrateProfile, newProfile, summonRarityStone, type Profile } from '../src/game/profile';
import {
  isMilestone, LOGIN, LOGIN_REWARDS, loginBlock, loginClaim, loginClean, loginTotals, loginView,
} from '../src/game/login';
import { RSTONE_RARITIES, rarityStonesOf } from '../src/game/rarityStones';

/** 06:00 Thai of an arbitrary game day (the calendar is per player: any start day will do) */
const monthStart = (k: number) => dayStart(ARENA.season.epochDay + k * 28 + 9); // 9 days into a season: a mid-season start
const DAY = 864e5;
const fresh = () => newProfile('login-test');

describe('the calendar', () => {
  test('28 days, milestones 7/14/21/28, one reward per day, rising gently', () => {
    expect(LOGIN_REWARDS).toHaveLength(28);
    expect(LOGIN.milestones).toEqual([7, 14, 21, 28]);
    for (const d of [7, 14, 21, 28]) expect(isMilestone(d)).toBe(true);
    expect(isMilestone(8)).toBe(false);
    for (const r of LOGIN_REWARDS) expect(r.gold).toBeGreaterThan(0);
    // ordinary days: the gold never falls from one ordinary day to the next, a milestone beats any ordinary day of its week
    const ord = LOGIN_REWARDS.filter((_, i) => !isMilestone(i + 1)).map(r => r.gold);
    for (let i = 1; i < ord.length; i++) expect(ord[i]).toBeGreaterThanOrEqual(ord[i - 1] - 100 /* a week's last day to the next week's first */);
    for (const d of LOGIN.milestones) for (let e = d - 6; e < d; e++) expect(LOGIN_REWARDS[d - 1].gold).toBeGreaterThan(LOGIN_REWARDS[e - 1].gold * 2.5);
  });

  test('day 28 is ONE Legendary (ตำนาน) stone, day 21 the one tier below it, nothing else carries a stone', () => {
    expect(RARITY_TH[4]).toBe('ตำนาน');
    expect(LOGIN_REWARDS[27].rarityStone).toBe(4);
    expect(LOGIN_REWARDS[20].rarityStone).toBe(3);
    expect(LOGIN_REWARDS.filter(r => r.rarityStone !== undefined)).toHaveLength(2);
    expect(loginTotals().stones).toEqual({ 3: 1, 4: 1 });
    for (const r of LOGIN_REWARDS) if (r.rarityStone !== undefined) expect(RSTONE_RARITIES).toContain(r.rarityStone);
  });

  test('the day is the 06:00 Thai arena day; there is no month any more', () => {
    expect(LOGIN.days).toBe(28);
    expect(Object.keys(LOGIN)).not.toContain('epochDay');
    const t = monthStart(5);
    expect(arenaDay(t)).toBe(ARENA.season.epochDay + 5 * 28 + 9);
    expect(arenaDay(t - 1)).toBe(arenaDay(t) - 1);
  });
});

describe('budget against normal play', () => {
  // the typical day of the comparison: 3 ten-floor climbs of the player's own floor (= level, the balance convention),
  // each with the floor template's 3 normal fights, 2 elites and 2 bosses, all inside the 30 full-pay repeats of game/farm.ts
  const day = (F: number) => {
    const t = { gold: 0, ore: 0, expCrystals: 0, shards: 0 };
    for (const [kind, n] of [['battle', 3], ['elite', 2], ['boss', 2]] as const) {
      const l = battleLoot(F, kind);
      for (const k of Object.keys(t) as (keyof typeof t)[]) t[k] += l[k] * n * 3;
    }
    return t;
  };
  const T = loginTotals().res;

  test('the month totals are pinned', () => {
    expect(T).toEqual({ gold: 21_800, ore: 140, expCrystals: 31, arenaTicket: 17, shards: 200 });
  });
  test('every resource of the month is at most 15% of a Lv.20 player\'s 28 days of tower income (less higher up)', () => {
    for (const F of [20, 60, 100]) {
      const m = day(F);
      for (const k of ['gold', 'ore', 'expCrystals'] as const) expect(T[k], `${k} @${F}`).toBeLessThanOrEqual(0.15 * 28 * m[k]);
      expect(T.shards).toBeLessThanOrEqual(0.15 * 28 * m.shards);
    }
    expect(T.arenaTicket).toBeLessThanOrEqual(0.15 * 28 * ARENA.tickets.daily); // the arena's own free tickets
  });
  test('soul shards: 2 single summons for the whole month', () => {
    expect(T.shards).toBe(2 * SUMMON_COST);
  });
});

describe('claiming', () => {
  test('one claim per game day; the next game day (06:00 Thai) pays the next calendar day', () => {
    const p = fresh(), t0 = monthStart(3) + 3 * 36e5; // 09:00 Thai
    const g0 = p.res.gold;
    const r = loginClaim(p, t0);
    expect(r).toMatchObject({ ok: true, day: 1 });
    expect(p.res.gold).toBe(g0 + LOGIN_REWARDS[0].gold);
    expect(p.login).toEqual({ cycle: 0, n: 1, last: arenaDay(t0) });
    const snap = JSON.stringify(p);
    for (const dt of [0, 1000, 5 * 36e5, DAY - 3 * 36e5 - 1]) {
      expect(loginClaim(p, t0 + dt).ok).toBe(false);
      expect(JSON.stringify(p)).toBe(snap);
    }
    const next = monthStart(3) + DAY;
    expect(loginClaim(p, next - 1).ok).toBe(false);
    expect(loginClaim(p, next)).toMatchObject({ ok: true, day: 2 });
    expect(p.res.gold).toBe(g0 + LOGIN_REWARDS[0].gold + LOGIN_REWARDS[1].gold);
  });

  test('cumulative, not a streak: missed days cost nothing', () => {
    const p = fresh(), t = monthStart(2);
    for (const d of [0, 1, 5, 6, 19]) expect(loginClaim(p, t + d * DAY + 7 * 36e5).ok).toBe(true);
    expect(p.login!.n).toBe(5);
    expect(loginView(p, t + 24 * DAY).next).toBe(6);
    const g = p.res.gold;
    expect(loginClaim(p, t + 24 * DAY)).toMatchObject({ ok: true, day: 6 });
    expect(p.res.gold - g).toBe(LOGIN_REWARDS[5].gold);
  });

  test('a mid-season start with missed days still reaches day 28 after 28 claims, however long that takes; the stone is not lost', () => {
    const p = fresh(), t = monthStart(7);
    let day = 0;
    for (let c = 1; c <= 28; c++) {
      day += c % 5 === 0 ? 3 : 1; // gaps, and a run that crosses several season boundaries (a 28-day season is shorter than this)
      expect(loginClaim(p, t + day * DAY), `claim ${c}`).toMatchObject({ ok: true, day: c });
    }
    expect(day).toBeGreaterThan(28);
    expect(rarityStonesOf(p, 3)).toBe(1);
    expect(rarityStonesOf(p, 4)).toBe(1);
    expect(p.res.gold - fresh().res.gold).toBe(loginTotals().res.gold);
    expect(p.res.shards - fresh().res.shards).toBe(200);
    expect(p.login).toEqual({ cycle: 0, n: 28, last: arenaDay(t + day * DAY) });
    expect(loginView(p, t + day * DAY)).toMatchObject({ n: 28, claimedToday: true, canClaim: false, next: 1, round: 1 });
    expect(loginBlock(p, t + day * DAY + 1)).toMatch(/วันนี้รับ/);
  });

  test('the round turns over: day 1 again, the day-21 and day-28 stones pay again, each exactly once per round', () => {
    const p = fresh(), t = monthStart(4);
    for (let d = 0; d < 28; d++) loginClaim(p, t + d * DAY);
    expect(loginClaim(p, t + 28 * DAY)).toMatchObject({ ok: true, day: 1 }); // the next game day starts round 1
    expect(p.login).toEqual({ cycle: 1, n: 1, last: arenaDay(t + 28 * DAY) });
    for (let d = 29; d < 56; d++) loginClaim(p, t + d * DAY);
    expect(p.login).toMatchObject({ cycle: 1, n: 28 });
    expect(p.rarityStones).toEqual({ 3: 2, 4: 2 });
    expect(Object.keys(p.rarityStoneGrants).sort()).toEqual(['login:r0:21', 'login:r0:28', 'login:r1:21', 'login:r1:28']);
    // a repeat of today's claim pays nothing more
    expect(loginClaim(p, t + 55 * DAY).ok).toBe(false);
    expect(p.rarityStones).toEqual({ 3: 2, 4: 2 });
  });

  test('carry-over of a save from the first version: its n is its position, nothing is paid twice', () => {
    const p = fresh(), t = monthStart(1);
    // the old scheme: cycle = the arena season (12), 20 claims, day 21 not yet paid; an old stone grant key stays harmless
    p.login = { cycle: 12, n: 20, last: arenaDay(t) - 1 };
    expect(loginView(p, t)).toMatchObject({ n: 20, next: 21, canClaim: true });
    const r = loginClaim(p, t);
    expect(r).toMatchObject({ ok: true, day: 21 });
    expect(rarityStonesOf(p, 3)).toBe(1);
    // an old complete month hands over to a new round
    const q = fresh();
    q.login = { cycle: 12, n: 28, last: arenaDay(t) - 1 };
    expect(loginView(q, t)).toMatchObject({ n: 0, next: 1, canClaim: true, round: 13 });
    expect(loginClaim(q, t).day).toBe(1);
    expect(rarityStonesOf(q, 4)).toBe(0);
    // an old counter left over from months ago still counts (no expiry)
    const o = fresh();
    o.login = { cycle: 3, n: 5, last: 20_000 };
    expect(loginClaim(o, t).day).toBe(6);
  });

  test('not during a climb; a clock set back pays nothing; junk counters are cleaned', () => {
    const p = fresh(), t = monthStart(1);
    loginClaim(p, t + 3 * DAY);
    expect(loginClaim(p, t + 1 * DAY).ok).toBe(false);
    expect(loginBlock({ ...p, run: {} as never }, t + 5 * DAY)).toMatch(/กลับฐาน/);
    const q = fresh() as Profile;
    (q as { login?: unknown }).login = { cycle: 'x', n: 999, last: -3 };
    loginClean(q);
    expect(q.login).toBeUndefined();
    (q as { login?: unknown }).login = { cycle: 4, n: 999, last: 20_000 };
    migrateProfile(q);
    expect(q.login).toEqual({ cycle: 4, n: 28, last: 20_000 });
  });

  test('tickets stop at the arena ceiling', () => {
    const p = fresh(), t = monthStart(1);
    p.res.arenaTicket = ARENA.tickets.max;
    for (let d = 0; d < 7; d++) loginClaim(p, t + d * DAY);
    expect(p.res.arenaTicket).toBe(ARENA.tickets.max);
  });
});

describe('the stones it pays are ordinary stones', () => {
  test('a login Legendary stone summons exactly like any other: Legendary, pity and the summon RNG untouched', () => {
    const p = fresh(), t = monthStart(4);
    for (let d = 0; d < 28; d++) loginClaim(p, t + d * DAY);
    expect(p.rarityStones).toEqual({ 3: 1, 4: 1 });
    expect(Object.keys(p.rarityStoneGrants)).toEqual(['login:r0:21', 'login:r0:28']);
    const pity = JSON.stringify(p.pity), rng = JSON.stringify(p.rng), n0 = p.roster.length;
    const r = summonRarityStone(p, 4);
    expect(r.res.ok).toBe(true);
    expect(r.got).toHaveLength(1);
    expect(r.got[0].knight.rarity).toBe(4);
    expect(p.roster).toHaveLength(n0 + 1);
    expect(rarityStonesOf(p, 4)).toBe(0);
    expect(JSON.stringify(p.pity)).toBe(pity);
    expect(JSON.stringify(p.rng)).toBe(rng);
    expect(summonRarityStone(p, 4).res.ok).toBe(false); // the stone is spent
  });
  test('claiming touches neither pity nor the profile RNG', () => {
    const p = fresh(), t = monthStart(4), pity = JSON.stringify(p.pity), rng = JSON.stringify(p.rng);
    for (let d = 0; d < 28; d++) loginClaim(p, t + d * DAY);
    expect(JSON.stringify(p.pity)).toBe(pity);
    expect(JSON.stringify(p.rng)).toBe(rng);
  });
});
