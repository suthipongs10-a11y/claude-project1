import { describe, expect, test } from 'vitest';
import { dayStart } from '../src/core/arena';
import { RARITY_ODDS } from '../src/core/meta';
import { migrateProfile, newProfile, summon, summonPickStone } from '../src/game/profile';
import { familyPool, stoneFamilies } from '../src/game/stones';
import { addPickStone, normalizePickStones, pickStonePull, pickStonesOf, PICK_RARITIES } from '../src/game/pickStones';
import { boundOf } from '../src/game/bound';
import {
  PASS, PASS_BOUND_RES, PASS_DAY_MAX, PASS_FREE, PASS_PICK, PASS_PREMIUM, PASS_RARITY, PASS_RES_KEYS, PASS_SHARDS_CAP, PASS_SOURCES, PASS_TOTAL,
  passChapterOpens, passClaim, passClaimAll, passClean, passCounted, passEventsOf, passGraceOpen, passLevelOf, passRecord, passSeasonOfDay, passSeasonStart,
  passTotals, passView, passWeekOf, type PassSource,
} from '../src/game/pass';

const S = 40;
const at = (k: number, hours = 9) => dayStart(passSeasonStart(S) + k) + hours * 3_600_000;

describe('pass tables', () => {
  test('28 levels in 4 chapters of 7, both rows', () => {
    expect(PASS.levels).toBe(28); expect(PASS.chapters).toBe(4); expect(PASS.perChapter).toBe(7); expect(PASS.days).toBe(28);
    expect(PASS_FREE).toHaveLength(28); expect(PASS_PREMIUM).toHaveLength(28);
  });
  test('soul stones within the owner caps: free <= 200, premium <= 300; only whitelisted keys; no crystals, knights or gear', () => {
    for (const [lane, rows] of [['f', PASS_FREE], ['p', PASS_PREMIUM]] as const) {
      expect(passTotals(lane).res.shards).toBeLessThanOrEqual(PASS_SHARDS_CAP[lane]);
      for (const r of rows) for (const k of Object.keys(r)) expect([...PASS_RES_KEYS, 'rarityStone', 'pickStone', 'campSlots']).toContain(k);
    }
    expect(passTotals('f').res.shards).toBe(200); expect(passTotals('p').res.shards).toBe(300);
    expect(PASS_RES_KEYS).not.toContain('crystals' as never);
  });
  test('free row: Epic stone at 7, Legendary at 14, nothing else; premium: Mythic pick at 21, Divine pick at 28, nothing else', () => {
    expect(PASS_RARITY).toEqual({ 7: 3, 14: 4 }); expect(PASS_PICK).toEqual({ 21: 5, 28: 6 });
    PASS_FREE.forEach((r, i) => { expect(r.pickStone).toBeUndefined(); expect(r.rarityStone).toBe(PASS_RARITY[i + 1]); });
    PASS_PREMIUM.forEach((r, i) => { expect(r.rarityStone).toBeUndefined(); expect(r.pickStone).toBe(PASS_PICK[i + 1]); });
    expect(passTotals('f').rarity).toEqual({ 3: 1, 4: 1 }); expect(passTotals('p').pick).toEqual({ 5: 1, 6: 1 });
  });
  test('refine goods and the like are only in the premium row where the budget says; everything the market could list is in PASS_BOUND_RES', () => {
    expect(PASS_BOUND_RES).toEqual(['ore', 'expCrystals', 'oreRare', 'smithCharm', 'recallSeals']);
    for (const r of PASS_FREE) { expect(r.oreRare).toBeUndefined(); expect(r.smithCharm).toBeUndefined(); expect(r.recallSeals).toBeUndefined(); }
    expect(PASS_PREMIUM.reduce((n, r) => n + r.gold, 0)).toBeGreaterThan(2 * PASS_FREE.reduce((n, r) => n + r.gold, 0));
  });
  test('level cost, daily cap and the points of a whole season', () => {
    expect(PASS.perLevel).toBe(60); expect(PASS_TOTAL).toBe(1680);
    expect(PASS_DAY_MAX).toBe(10 * 4 + 3 * 10 + 5 * 8 + 20);
    expect(Object.keys(PASS_SOURCES).sort()).toEqual(['arena', 'login', 'quest', 'tower']);
  });
});

describe('events', () => {
  test('only accepted results count; farm / too-fast / losses / other commands count nothing', () => {
    expect(passEventsOf('battleFinish', { won: true })).toEqual([{ src: 'tower', n: 1 }]);
    expect(passEventsOf('battleFinish', { won: true, tooFast: true })).toEqual([]);
    expect(passEventsOf('battleFinish', { won: false })).toEqual([]);
    expect(passEventsOf('summon', { ok: true })).toEqual([]);
    expect(passEventsOf('loginClaim', { ok: true })).toEqual([{ src: 'login', n: 1 }]);
    expect(passEventsOf('loginClaim', { ok: false })).toEqual([]);
    expect(passEventsOf('questClaim', undefined)).toEqual([]);
  });
  test('passCounted stops at the cap', () => {
    expect(passCounted('tower', 8, 5)).toBe(2); expect(passCounted('tower', 10, 1)).toBe(0); expect(passCounted('login', 0, 3)).toBe(1);
  });
  test('offline recording: daily caps, a new day resets them, season attribution, old seasons dropped', () => {
    const p = newProfile('rec');
    for (let i = 0; i < 20; i++) passRecord(p, 'battleFinish', { won: true }, at(0));
    expect(p.pass!.s[S].pts).toBe(40);
    expect(passRecord(p, 'loginClaim', { ok: true }, at(0))).toBe(20);
    expect(passRecord(p, 'loginClaim', { ok: true }, at(0, 20))).toBe(0);
    expect(passRecord(p, 'battleFinish', { won: true }, dayStart(passSeasonStart(S) + 1) - 1)).toBe(0); // 05:59:59 is still day 0
    expect(passRecord(p, 'battleFinish', { won: true }, at(1))).toBe(4);
    passRecord(p, 'battleFinish', { won: true }, at(28 * 2));
    expect(Object.keys(p.pass!.s).map(Number)).toEqual([S + 2]); // two seasons later the older one is dropped
  });
});

describe('weeks and levels', () => {
  test('the week of a day; chapter k opens at the start of week k', () => {
    const d0 = passSeasonStart(S);
    expect([0, 6, 7, 13, 14, 20, 21, 27, 28].map(k => passWeekOf(S, d0 + k))).toEqual([1, 1, 2, 2, 3, 3, 4, 4, 4]);
    expect(passChapterOpens(S, 2)).toBe(dayStart(d0 + 7));
    expect(passSeasonOfDay(d0 + 28)).toBe(S + 1);
  });
  test('the level is the points level capped by the open weeks', () => {
    expect(passLevelOf(59, 4)).toBe(0); expect(passLevelOf(60, 1)).toBe(1); expect(passLevelOf(9999, 1)).toBe(7); expect(passLevelOf(9999, 4)).toBe(28);
  });
  test('claims: locked chapter refused, catch-up later, paid once, premium needs the entitlement', () => {
    const p = newProfile('claim'); const sh0 = p.res.shards;
    p.pass = { day: 0, today: {}, s: { [S]: { pts: PASS_TOTAL, f: [], p: [] } } };
    expect(passClaim(p, { season: S, level: 8, lane: 'f' }, at(0)).ok).toBe(false);
    expect(passClaim(p, { season: S, level: 1, lane: 'f' }, at(0)).ok).toBe(true);
    const gold = p.res.gold;
    expect(passClaim(p, { season: S, level: 1, lane: 'f' }, at(0)).ok).toBe(false);
    expect(p.res.gold).toBe(gold);
    expect(passClaim(p, { season: S, level: 1, lane: 'p' }, at(0)).ok).toBe(false);
    expect(passClaimAll(p, at(0)).ok).toBe(true);
    expect(p.pass!.s[S].f).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(passClaimAll(p, at(0)).ok).toBe(false);
    expect(passClaimAll(p, at(21)).ok).toBe(true);
    expect(p.pass!.s[S].f).toHaveLength(28);
    expect(p.rarityStones).toEqual({ 3: 1, 4: 1 });
    expect(boundOf(p, 'rarityStones', 3)).toBe(1);
    expect(p.bound!.res!.ore).toBeGreaterThan(0);
    expect(p.bound!.res!.gold).toBeUndefined();
    expect(p.res.shards - sh0).toBe(200); // the whole free row's soul stones
  });
  test('late premium: levels already reached are claimable, not automatic; the grace lasts 7 days', () => {
    const p = newProfile('late');
    p.pass = { day: 0, today: {}, s: { [S]: { pts: 60 * 10, f: [], p: [], prem: true } } };
    const v = passView(p, at(10));
    expect(v.claimable.filter(c => c.lane === 'p')).toHaveLength(10);
    expect(p.pickStones).toBeUndefined();
    p.pass.s[S].pts = PASS_TOTAL;
    expect(passClaimAll(p, at(21)).ok).toBe(true);
    expect(p.pickStones).toEqual({ 5: 1, 6: 1 });
    expect(passGraceOpen(S, passSeasonStart(S) + 28 + 6)).toBe(true);
    expect(passGraceOpen(S, passSeasonStart(S) + 28 + 7)).toBe(false);
  });
});

describe('completion arithmetic (80% of the daily cap = about 104 points per active day)', () => {
  const sim = (daysPerWeek: number, perDay: number) => {
    let pts = 0, done = -1;
    for (let d = 0; d < PASS.days; d++) {
      if ((d % 7) < daysPerWeek) pts += perDay;
      if (pts >= PASS_TOTAL && done < 0) done = d;
    }
    return { pts, level: Math.min(28, Math.floor(pts / PASS.perLevel)), done };
  };
  test('5 days a week completes all 28 levels; 3 days a week reaches about level 21', () => {
    const perDay = Math.round(PASS_DAY_MAX * 0.8);
    expect(sim(5, perDay).level).toBe(28);
    expect(sim(3, perDay).level).toBeGreaterThanOrEqual(20);
    expect(sim(3, perDay).level).toBeLessThanOrEqual(21);
    expect(sim(3, PASS_DAY_MAX).level).toBe(26); // even at the full cap 3 days a week does not finish
    expect(Math.ceil(PASS_TOTAL / PASS_DAY_MAX)).toBe(13); // a bot at the cap needs 13 active days: the cap slows a rush, not a diligent player
  });
});

describe('family-pick stones', () => {
  const fam = stoneFamilies()[0].id;
  test('exact rarity, class from the chosen family only, never the profile RNG or pity', () => {
    for (const rarity of PICK_RARITIES) {
      const p = newProfile(`pick${rarity}`);
      p.rosterCap = 99; p.pity = { sinceEpic: 9, sinceLegend: 41 } as typeof p.pity;
      addPickStone(p, rarity, 5);
      const rng0 = JSON.stringify(p.rng), pity0 = JSON.stringify(p.pity);
      for (let i = 0; i < 5; i++) {
        const { res, got } = summonPickStone(p, rarity, fam);
        expect(res.ok).toBe(true);
        expect(got[0].knight.rarity).toBe(rarity);
        expect(familyPool(fam)).toContain(got[0].knight.classId);
      }
      expect(JSON.stringify(p.rng)).toBe(rng0); expect(JSON.stringify(p.pity)).toBe(pity0);
      expect(pickStonesOf(p, rarity)).toBe(0);
      expect(summonPickStone(p, rarity, fam).res.ok).toBe(false);
    }
  });
  test('a family-pick stone cannot be used for another family name, another rarity or while holding none', () => {
    const p = newProfile('pickbad'); addPickStone(p, 5, 1);
    expect(summonPickStone(p, 5, 'nope').res.ok).toBe(false);
    expect(summonPickStone(p, 4, fam).res.ok).toBe(false);
    expect(summonPickStone(p, 6, fam).res.ok).toBe(false);
    expect(pickStonesOf(p, 5)).toBe(1);
  });
  test('the class is uniform over the family pool, on its own stream (deterministic per seed and knight id)', () => {
    const n: Record<string, number> = {}, pool = familyPool(fam);
    for (let i = 0; i < 4000; i++) { const c = pickStonePull(`s${i}`, 5, fam, `k${i}`).knight.classId; n[c] = (n[c] ?? 0) + 1; }
    for (const c of pool) expect(Math.abs((n[c] ?? 0) / 4000 - 1 / pool.length)).toBeLessThan(0.05);
    expect(pickStonePull('a', 6, fam, 'k1').knight).toEqual(pickStonePull('a', 6, fam, 'k1').knight);
  });
  test('pick stones leave the ordinary summon odds alone', () => {
    expect(RARITY_ODDS[5]).toBe(1.5); expect(RARITY_ODDS[6]).toBe(0.45);
    const a = newProfile('odds'), b = newProfile('odds'); addPickStone(a, 5, 1);
    summonPickStone(a, 5, fam);
    expect(JSON.stringify(summon(a, 1).got.map(g => g.rolled))).toBe(JSON.stringify(summon(b, 1).got.map(g => g.rolled)));
  });
  test('normalising a loaded save drops junk', () => {
    const p = newProfile('norm'); p.pickStones = { 5: 2.7, 4: 3, 6: -1, x: 1 } as never;
    normalizePickStones(p); expect(p.pickStones).toEqual({ 5: 2 });
    migrateProfile(p); expect(p.pickStones).toEqual({ 5: 2 });
  });
});

describe('a loaded save', () => {
  test('passClean keeps a well-formed pass and drops junk', () => {
    const p = newProfile('clean');
    (p as { pass?: unknown }).pass = { day: 5, today: { tower: 99 }, s: { 40: { pts: 100, f: [3, 3, 99, 2], p: [], prem: true }, abc: { pts: 5 } } };
    passClean(p);
    expect(p.pass?.s).toEqual({ 40: { pts: 100, f: [2, 3], p: [], prem: true } });
    expect(p.pass?.today).toEqual({ tower: PASS_SOURCES.tower.cap });
    (p as { pass?: unknown }).pass = "x"; passClean(p); expect(p.pass).toBeUndefined();
  });
  test('source type list is exactly the four verified sources', () => {
    const keys: PassSource[] = ['tower', 'arena', 'quest', 'login'];
    expect(Object.keys(PASS_SOURCES)).toEqual(keys);
  });
});
