import { describe, expect, test } from 'vitest';
import { dayStart } from '../src/core/arena';
import { CAMP, CAMP_MAX_PURCHASES, PRODUCTS, campSlotPrice, collectorPrice, contentsOk, productOf } from '../src/core/shop';
import {
  BARRACKS, addCampSlots, grantCampFull, barracksLevel, campCap, campExtraOf, campPassActive, campSplit, expandBarracks, migrateProfile, newProfile, retireMany,
  summon, summonPickStone, summonRarityStone, summonStone,
} from '../src/game/profile';
import { PASS_CAMP_LEVEL, PASS_PREMIUM, PASS_FREE, passClaim, passRewardText, passSeasonStart } from '../src/game/pass';
import { grantRarityStone } from '../src/game/rarityStones';
import { addStones, stoneFamilies } from '../src/game/stones';

const H = 3_600_000, DAY = 24 * H;

describe('camp slot products and the price ladder (core/shop.ts)', () => {
  test('the temporary ladder: 19, 19, 29, 29, 39, 39, 49, 49, 59, 59, 69, 69 baht, and nothing after the twelfth', () => {
    expect(CAMP.ladder).toEqual([19, 19, 29, 29, 39, 39, 49, 49, 59, 59, 69, 69]);
    expect([...Array(12).keys()].map(campSlotPrice)).toEqual([19, 19, 29, 29, 39, 39, 49, 49, 59, 59, 69, 69]);
    expect(campSlotPrice(12)).toBeUndefined();
    expect(campSlotPrice(-1)).toBeUndefined();
    expect(campSlotPrice(1.5)).toBeUndefined();
    expect(CAMP_MAX_PURCHASES).toBe(12);
    expect(CAMP.ladder).toHaveLength(CAMP_MAX_PURCHASES);
  });
  test('the ceiling: 40 free + 60 bought = 100, and the pass stays inside it', () => {
    expect(BARRACKS[BARRACKS.length - 1].cap + CAMP.extraMax).toBe(CAMP.hardMax);
    expect(CAMP.hardMax).toBe(100);
  });
  test('camp_slots: +5, repeatable until the ceiling; starter_pack carries +5; nothing else carries slots', () => {
    const c = productOf('camp_slots')!;
    expect(c).toMatchObject({ kind: 'slots', limit: 'cap', campSlots: 5, grant: {}, price: 19 });
    expect(contentsOk(c)).toBe(true);
    expect(productOf('starter_pack')!.campSlots).toBe(5);
    expect(PRODUCTS.filter(p => p.campSlots).map(p => p.id)).toEqual(['starter_pack', 'camp_slots']);
    // narrow rules: no other product may carry slots, never other than one step, camp_slots cannot carry anything else
    expect(contentsOk({ ...productOf('stone_pack')!, campSlots: 5 })).toBe(false);
    expect(contentsOk({ ...productOf('monthly_pass')!, campSlots: 5 })).toBe(false);
    expect(contentsOk({ ...productOf('battle_pass')!, campSlots: 5 })).toBe(false);
    expect(contentsOk({ ...c, campSlots: 10 })).toBe(false);
    expect(contentsOk({ ...c, campSlots: undefined })).toBe(false);
    expect(contentsOk({ ...c, grant: { gold: 1 } })).toBe(false);
    expect(contentsOk({ ...c, rarityStones: { 3: 1 } })).toBe(false);
    expect(contentsOk({ ...c, grant: { shards: 5 } as never })).toBe(false);
    expect(contentsOk({ ...productOf('starter_pack')!, campSlots: 10 })).toBe(false);
    expect(contentsOk({ ...productOf('starter_pack')!, limit: 'cap' })).toBe(false);
  });
});

describe('addCampSlots and the barracks level', () => {
  test('rosterCap = barracks cap + campExtra; slots clamp at 60 and only whole steps count', () => {
    const p = newProfile('camp-a');
    expect(addCampSlots(p, 5)).toBe(5);
    expect([p.campExtra, p.rosterCap]).toEqual([5, 17]);
    expect(addCampSlots(p, 7)).toBe(5); // 7 -> one whole step
    expect(addCampSlots(p, 4)).toBe(0);
    expect(addCampSlots(p, -5)).toBe(0);
    expect([p.campExtra, p.rosterCap]).toEqual([10, 22]);
    for (let i = 0; i < 20; i++) addCampSlots(p, 5);
    expect([p.campExtra, p.rosterCap]).toEqual([60, 72]);
    expect(addCampSlots(p, 5)).toBe(0);
    expect(p.rosterCap).toBe(72);
  });
  test('bought slots do not raise the barracks level; expandBarracks keeps them', () => {
    const p = newProfile('camp-b');
    p.res.gold = 100000; p.res.ore = 1000; p.stats.highestFloor = 40;
    expect(barracksLevel(p)).toBe(1);
    addCampSlots(p, 20); // 12 + 20 = 32, which would be level 4 if it counted
    expect(p.rosterCap).toBe(32);
    expect(barracksLevel(p)).toBe(1);
    expect(expandBarracks(p).ok).toBe(true);
    expect([barracksLevel(p), p.rosterCap, p.campExtra]).toEqual([2, 38, 20]);
    const caps: number[] = [];
    while (expandBarracks(p).ok) caps.push(p.rosterCap);
    expect(caps).toEqual([44, 52, 60]);
    expect(barracksLevel(p)).toBe(5);
    expect(p.rosterCap).toBe(CAMP.hardMax - 40);
    addCampSlots(p, 40);
    expect(p.rosterCap).toBe(CAMP.hardMax);
    expect(campCap(p, 0)).toBe(100);
  });
  test('buying after the free levels: the total is the sum, level 5 stays level 5', () => {
    const p = newProfile('camp-c');
    p.rosterCap = 40; p.stats.highestFloor = 40;
    addCampSlots(p, 60);
    expect([p.rosterCap, barracksLevel(p), campExtraOf(p)]).toEqual([100, 5, 60]);
  });
});

describe('the monthly pass lends 10 slots while it runs', () => {
  const NOW = 1_800_000_000_000;
  test('campCap: +10 before the end, the plain cap at and after it; never above the ceiling', () => {
    const p = newProfile('camp-d');
    expect(campCap(p, NOW)).toBe(12);
    p.campPassUntil = NOW + DAY;
    expect(campPassActive(p, NOW)).toBe(true);
    expect(campCap(p, NOW)).toBe(22);
    expect(campCap(p, NOW + DAY - 1)).toBe(22);
    expect(campCap(p, NOW + DAY)).toBe(12);
    expect(campCap(p, NOW + 30 * DAY)).toBe(12);
    expect(campSplit(p, NOW)).toEqual({ total: 22, free: 12, bought: 0, pass: 10, full: false });
    addCampSlots(p, 30); // 12 + 30 = 42
    expect(campSplit(p, NOW)).toEqual({ total: 52, free: 12, bought: 30, pass: 10, full: false });
    p.rosterCap = 95; p.campExtra = 55;
    expect(campCap(p, NOW)).toBe(100); // 95 + 10 stops at the ceiling
    p.rosterCap = 100; p.campExtra = 60;
    expect(campCap(p, NOW)).toBe(100);
    expect(campSplit(p, NOW).pass).toBe(0);
  });
  test('every way of adding a knight uses it: x1, x10, family, rarity and pick stones; ending the pass removes nobody', () => {
    const p = newProfile('camp-e');
    p.res.shards = 100_000;
    p.campPassUntil = NOW + DAY;
    const room = (n: number) => { while (p.roster.length < n) { const r = summon(p, 1, NOW); if (!r.res.ok) throw new Error(r.res.msg); } };
    room(21); // 12 + 10 = 22: one place left
    expect(summon(p, 10, NOW).res.ok).toBe(false);
    expect(p.roster).toHaveLength(21);
    const fam = stoneFamilies()[0].id;
    addStones(p, fam, 3); grantRarityStone(p, 3, 't1'); p.pickStones = { 5: 1 };
    expect(summonStone(p, fam, NOW).res.ok).toBe(true); // the 22nd
    expect(p.roster).toHaveLength(22);
    for (const r of [summon(p, 1, NOW), summonStone(p, fam, NOW), summonRarityStone(p, 3, NOW), summonPickStone(p, 5, fam, NOW)]) {
      expect(r.res.ok).toBe(false);
      expect(r.res.msg).toContain('ค่ายอัศวินเต็ม (22/22)');
    }
    expect(p.roster).toHaveLength(22);
    // the pass ends: nobody is removed, and nothing can be added until the camp is below 12 again
    expect(summon(p, 1, NOW + 2 * DAY).res.ok).toBe(false);
    expect(p.roster).toHaveLength(22);
    const ids = p.roster.slice(3).map(k => k.uuid);
    expect(retireMany(p, ids.slice(0, 9)).ok).toBe(true); // 22 -> 13
    expect(summon(p, 1, NOW + 2 * DAY).res.ok).toBe(false);
    expect(retireMany(p, ids.slice(9, 10)).ok).toBe(true); // 13 -> 12
    expect(summon(p, 1, NOW + 2 * DAY).res.ok).toBe(false);
    expect(retireMany(p, ids.slice(10, 11)).ok).toBe(true); // 12 -> 11
    expect(summon(p, 1, NOW + 2 * DAY).res.ok).toBe(true);
  });
});

describe('normalise (migrateProfile)', () => {
  test('an old profile gets campExtra 0; running it twice changes nothing', () => {
    const p = newProfile('camp-f') as unknown as Record<string, unknown>;
    delete p.campExtra;
    migrateProfile(p as never);
    expect(p.campExtra).toBe(0);
    const once = JSON.stringify(p);
    migrateProfile(p as never);
    expect(JSON.stringify(p)).toBe(once);
  });
  test('a damaged value is cut to a clean one and a bad pass end is dropped; still idempotent', () => {
    const p = newProfile('camp-g');
    p.campExtra = 62; p.campPassUntil = -4;
    migrateProfile(p);
    expect([p.campExtra, p.campPassUntil]).toEqual([60, undefined]);
    p.campExtra = 7.9; p.campPassUntil = 1.5;
    migrateProfile(p);
    expect([p.campExtra, p.campPassUntil]).toEqual([5, undefined]);
    p.campExtra = 'x' as never;
    migrateProfile(p);
    expect(p.campExtra).toBe(0);
    p.campPassUntil = 1_900_000_000_000; p.campExtra = 15;
    const once = JSON.stringify(p);
    migrateProfile(p);
    expect(JSON.stringify(p)).toBe(once);
  });
});

describe('Battle Pass: +5 permanent slots on the premium row, once per season', () => {
  const S = 40;
  const at = (k: number) => dayStart(passSeasonStart(S) + k) + 9 * H;
  test('exactly one premium level carries them; the free row never does', () => {
    expect(PASS_PREMIUM.map((r, i) => (r.campSlots ? i + 1 : 0)).filter(Boolean)).toEqual([PASS_CAMP_LEVEL]);
    expect(PASS_PREMIUM[PASS_CAMP_LEVEL - 1].campSlots).toBe(5);
    expect(PASS_FREE.some(r => r.campSlots !== undefined)).toBe(false);
    expect(passRewardText(PASS_PREMIUM[PASS_CAMP_LEVEL - 1])).toMatch(/ช่องค่ายอัศวินถาวร \+5/);
  });
  test('claiming it adds 5 once; a second claim, and a free claim, add nothing; the ceiling clamps', () => {
    const p = newProfile('camp-h');
    p.pass = { day: 0, today: {}, s: { [S]: { pts: 60 * 12, f: [], p: [], prem: true } } };
    const c = { season: S, level: PASS_CAMP_LEVEL, lane: 'p' as const };
    expect(passClaim(p, c, at(8)).ok).toBe(true);
    expect([p.campExtra, p.rosterCap]).toEqual([5, 17]);
    expect(passClaim(p, c, at(8)).ok).toBe(false);
    expect([p.campExtra, p.rosterCap]).toEqual([5, 17]);
    expect(passClaim(p, { season: S, level: PASS_CAMP_LEVEL, lane: 'f' }, at(8)).ok).toBe(true);
    expect(p.campExtra).toBe(5);
    // a next season pays again; a full camp takes nothing more
    const q = newProfile('camp-i');
    addCampSlots(q, 60);
    q.pass = { day: 0, today: {}, s: { [S]: { pts: 60 * 12, f: [], p: [], prem: true } } };
    expect(passClaim(q, c, at(8)).ok).toBe(true);
    expect([q.campExtra, q.rosterCap]).toEqual([60, 72]);
  });
  test('without the premium nothing is paid', () => {
    const p = newProfile('camp-j');
    p.pass = { day: 0, today: {}, s: { [S]: { pts: 60 * 12, f: [], p: [] } } };
    expect(passClaim(p, { season: S, level: PASS_CAMP_LEVEL, lane: 'p' }, at(8)).ok).toBe(false);
    expect(p.campExtra ?? 0).toBe(0);
  });
});

describe('retireMany', () => {
  test('a repeated id is retired once and paid once', () => {
    const p = newProfile('camp-k');
    p.res.shards = 10_000;
    for (let i = 0; i < 3; i++) summon(p, 1);
    const k = p.roster[p.roster.length - 1];
    p.formation = p.formation.map(f => (f === k.uuid ? null : f));
    const gold = p.res.gold;
    const r = retireMany(p, [k.uuid, k.uuid]);
    expect(r.ok).toBe(true);
    expect(p.res.gold - gold).toBe(30 + 25 * k.rarity);
  });
});

describe('ค่ายนักสะสม (camp_collector): the camp becomes 180', () => {
  const NOW = 1_800_000_000_000;
  test('the product: once per account, nothing else inside, price 399 with a discount that stops at 199', () => {
    const c = productOf('camp_collector')!;
    expect(c).toMatchObject({ kind: 'pack', limit: 'once', campFull: true, grant: {}, price: 399 });
    expect(contentsOk(c)).toBe(true);
    expect(c.campSlots).toBeUndefined();
    expect(PRODUCTS.filter(p => p.campFull).map(p => p.id)).toEqual(['camp_collector']);
    expect(contentsOk({ ...productOf('starter_pack')!, campFull: true })).toBe(false);
    expect(contentsOk({ ...c, grant: { gold: 1 } })).toBe(false);
    expect(contentsOk({ ...c, campSlots: 5 })).toBe(false);
    expect(contentsOk({ ...c, campFull: undefined })).toBe(false);
    expect(contentsOk({ ...c, limit: 'stack' as never })).toBe(false);
    expect(CAMP.fullCap).toBe(180);
    expect([0, 19, 38, 100, 200, 250, 400, 9999].map(collectorPrice)).toEqual([399, 380, 361, 299, 199, 199, 199, 199]);
    expect(collectorPrice(-5)).toBe(399);
  });
  test.each([
    ['level 1, none bought', 12, 0, 1], ['level 5, none bought', 40, 0, 5], ['level 3 + 60 bought', 24, 60, 3], ['level 5 + 60 bought', 40, 60, 5],
  ])('capacity 180 after the grant from %s, and the free level is remembered', (_n, free, extra, level) => {
    const p = newProfile('col-' + _n);
    p.rosterCap = free + extra; p.campExtra = extra;
    expect(barracksLevel(p)).toBe(level);
    expect(grantCampFull(p)).toBe(true);
    expect([p.rosterCap, p.campFull, barracksLevel(p), campCap(p, NOW)]).toEqual([180, free, level, 180]);
    expect(campSplit(p, NOW)).toMatchObject({ total: 180, free, full: true });
    expect(grantCampFull(p)).toBe(false); // once
    expect(p.rosterCap).toBe(180);
  });
  test('after it: the +5 sources add 0 without failing, the pass lends nothing, the barracks is not expanded, summons stop at 180', () => {
    const p = newProfile('col-after');
    p.res.gold = 1e6; p.res.ore = 1e4; p.stats.highestFloor = 40; p.res.shards = 1e7;
    grantCampFull(p);
    expect(addCampSlots(p, 5)).toBe(0);
    expect([p.campExtra ?? 0, p.rosterCap]).toEqual([0, 180]);
    p.campPassUntil = NOW + DAY;
    expect(campCap(p, NOW)).toBe(180);
    expect(campSplit(p, NOW).pass).toBe(0);
    const gold = p.res.gold;
    const r = expandBarracks(p);
    expect(r.ok).toBe(false);
    expect(r.msg).toMatch(/สูงสุดแล้ว/);
    expect([p.res.gold, p.rosterCap, barracksLevel(p)]).toEqual([gold, 180, 1]);
    while (p.roster.length < 180) expect(summon(p, 1, NOW).res.ok).toBe(true);
    const r181 = summon(p, 1, NOW);
    expect(r181.res.ok).toBe(false);
    expect(r181.res.msg).toContain('(180/180)');
    // the premium level-10 reward still counts as claimed and adds nothing
    const S = 40;
    p.pass = { day: 0, today: {}, s: { [S]: { pts: 60 * 12, f: [], p: [], prem: true } } };
    const c = passClaim(p, { season: S, level: PASS_CAMP_LEVEL, lane: 'p' }, dayStart(passSeasonStart(S) + 8) + 9 * H);
    expect(c.ok).toBe(true);
    expect([p.campExtra ?? 0, p.rosterCap]).toEqual([0, 180]);
  });
  test('x10 fits up to 180 and not past it', () => {
    const p = newProfile('col-x10'); p.res.shards = 1e7; grantCampFull(p);
    for (let i = 0; i < 17; i++) expect(summon(p, 10, NOW).res.ok).toBe(true); // 3 + 170 = 173
    expect(summon(p, 10, NOW).res.ok).toBe(false);
    for (let i = 0; i < 7; i++) expect(summon(p, 1, NOW).res.ok).toBe(true);
    expect(p.roster).toHaveLength(180);
  });
  test('normalise: idempotent, a damaged campFull is cut or dropped, rosterCap follows', () => {
    const p = newProfile('col-norm');
    p.rosterCap = 24; grantCampFull(p); migrateProfile(p);
    const once = JSON.stringify(p);
    migrateProfile(p); migrateProfile(p);
    expect(JSON.stringify(p)).toBe(once);
    p.campFull = 99; p.rosterCap = 50; migrateProfile(p);
    expect([p.campFull, p.rosterCap]).toEqual([40, 180]);
    p.campFull = 3; migrateProfile(p);
    expect(p.campFull).toBe(12);
    p.campFull = 'x' as never; migrateProfile(p);
    expect(p.campFull).toBeUndefined();
  });
});
