/**
 * Repeat-farming limiter (game/farm.ts + tower.ts finishBattle): rewards of floors already beaten shrink with the
 * number of repeat wins settled today (06:00-Thai day); bosses and new floors never count.
 */
import { describe, expect, it } from 'vitest';
import { arenaDay } from '../src/core/arena';
import { battleExp, battleLoot } from '../src/core/meta';
import { FARM, farmClean, farmCount, farmLeft, farmNext, farmShare, isRepeat } from '../src/game/farm';
import { commitRng, migrateProfile, newProfile, nextId, rng, toRec, type Profile } from '../src/game/profile';
import { rollKnight } from '../src/core/knight';
import { chooseNode, finishBattle, startRun, type BattleReport } from '../src/game/tower';
import { runFight, sweepSync } from '../src/game/sweep';
import { setQuestClock } from '../src/game/quests';

/** 2026-12-10 15:00 Thai (arena day D) */
const NOW = Date.UTC(2026, 11, 10, 8);
const DAY = arenaDay(NOW);

/** a fresh save that has already climbed to `hi`, standing on `floor` with the node `idx` fought and won (forced win) */
function fight(seed: string, o: { hi: number; floor: number; idx?: number; n?: number; farm?: Profile['farm']; now?: number }): { p: Profile; rep: BattleReport } {
  const p = newProfile(seed);
  p.stats.highestFloor = o.hi;
  if (o.farm) p.farm = o.farm; else if (o.n !== undefined) p.farm = { day: DAY, n: o.n };
  startRun(p);
  const run = p.run!;
  run.floor = o.floor;
  chooseNode(p, o.idx ?? 0);
  const s = run.battle!.state;
  for (const u of s.units) if (u.side === 'e') { u.alive = false; u.hp = 0; }
  s.result = 'win'; s.phase = 'done';
  return { p, rep: finishBattle(p, { now: o.now ?? NOW }) };
}

describe('farmShare table', () => {
  it('steps: 1-30 full, 31-60 loot 50%, 61-100 loot 20% / EXP 50%, 101+ loot 5% / EXP 20%', () => {
    for (const k of [1, 15, 30]) expect(farmShare(k)).toEqual({ loot: 1, exp: 1 });
    for (const k of [31, 45, 60]) expect(farmShare(k)).toEqual({ loot: 0.5, exp: 1 });
    for (const k of [61, 80, 100]) expect(farmShare(k)).toEqual({ loot: 0.2, exp: 0.5 });
    for (const k of [101, 500, 100000]) expect(farmShare(k)).toEqual({ loot: 0.05, exp: 0.2 });
    expect(FARM.steps.map(s => s.upTo)).toEqual([30, 60, 100, Infinity]);
  });
  it('count, left and the next share follow the profile counter and reset on the 06:00 Thai day', () => {
    const p = newProfile('c');
    expect(farmCount(p, NOW)).toBe(0);
    expect(farmLeft(p, NOW)).toBe(30);
    p.farm = { day: DAY, n: 12 };
    expect(farmLeft(p, NOW)).toBe(18);
    expect(farmNext(p, NOW)).toEqual({ loot: 1, exp: 1 });
    p.farm.n = 30;
    expect(farmLeft(p, NOW)).toBe(0);
    expect(farmNext(p, NOW)).toEqual({ loot: 0.5, exp: 1 });
    // 05:59 Thai the next calendar day is still the same farm day, 06:00 starts a new one
    const nextMorning = Date.UTC(2026, 11, 10, 23, 0); // 06:00 Thai on the 11th
    expect(farmCount(p, nextMorning - 1)).toBe(30);
    expect(farmCount(p, nextMorning)).toBe(0);
    expect(farmLeft(p, nextMorning)).toBe(30);
  });
  it('a malformed counter is cleaned (old saves, hand edits)', () => {
    const p = newProfile('m');
    (p as unknown as Record<string, unknown>).farm = { day: 'x', n: 5 };
    farmClean(p);
    expect(p.farm).toBeUndefined();
    (p as unknown as Record<string, unknown>).farm = { day: DAY, n: -3.7 };
    migrateProfile(p);
    expect(p.farm).toBeUndefined();
    (p as unknown as Record<string, unknown>).farm = { day: DAY, n: 4.9 };
    migrateProfile(p);
    expect(p.farm).toEqual({ day: DAY, n: 4 });
  });
});

describe('what counts as a repeat', () => {
  it('a normal fight on a floor already cleared is a repeat and advances the counter', () => {
    const { p } = fight('r1', { hi: 8, floor: 3 });
    expect(p.farm).toMatchObject({ day: DAY, n: 1 });
  });
  it('a fight above the highest floor is not (full pay, counter untouched)', () => {
    const { p, rep } = fight('r2', { hi: 2, floor: 3, n: 40 });
    expect(rep.farm).toBeUndefined();
    expect(p.farm).toEqual({ day: DAY, n: 40 });
    expect(rep.loot.gold).toBe(battleLoot(3, 'battle').gold);
  });
  it('the fight that reaches a new floor is not a repeat even at the highest floor + 1, but the next visit is', () => {
    const { p } = fight('r3', { hi: 2, floor: 3 });
    expect(p.farm).toBeUndefined();
    expect(p.stats.highestFloor).toBe(3);
    expect(isRepeat(p, 3, 'battle')).toBe(true);
  });
  it('bosses never count, even far below the highest floor, and always pay 100%', () => {
    const { p, rep } = fight('r4', { hi: 30, floor: 5, n: 100 }); // the floor-5 mini-boss node is index 0
    expect(rep.farm).toBeUndefined();
    expect(p.farm).toEqual({ day: DAY, n: 100 });
    expect(rep.loot.gold).toBe(battleLoot(5, 'boss').gold);
    expect(rep.loot.ore).toBe(battleLoot(5, 'boss').ore);
  });
  it('elite fights count', () => {
    const { p } = fight('r5', { hi: 8, floor: 3, idx: 1 });
    expect(p.farm?.n).toBe(1);
  });
  it('a loss does not count and pays nothing anyway', () => {
    const p = newProfile('r6');
    p.stats.highestFloor = 8;
    startRun(p); p.run!.floor = 3; chooseNode(p, 0);
    const s = p.run!.battle!.state;
    for (const u of s.units) if (u.side === 'p') { u.alive = false; u.hp = 0; }
    s.result = 'loss'; s.phase = 'done';
    const rep = finishBattle(p, { now: NOW });
    expect(rep.won).toBe(false);
    expect(p.farm).toBeUndefined();
  });
  it('the counter starts again on a new Thai day', () => {
    const { p } = fight('r7', { hi: 8, floor: 3, farm: { day: DAY - 1, n: 77 } });
    expect(p.farm).toMatchObject({ day: DAY, n: 1 });
  });
});

describe('payout at k = 30, 31, 61, 101', () => {
  const base = battleLoot(3, 'battle');
  const exp = battleExp(3, 'battle');
  const knightsExp = (r: BattleReport) => r.exp;
  it('k = 30 pays 100% (and k = 1 the same)', () => {
    const a = fight('p30', { hi: 8, floor: 3, n: 29 }).rep;
    const b = fight('p30', { hi: 8, floor: 3, n: 0 }).rep;
    expect(a.farm).toBeUndefined();
    expect(a.loot).toEqual(b.loot);
    expect(a.exp).toBe(b.exp);
    expect(a.token).toBe(true);
  });
  it('k = 31: loot 50% (rounded down), EXP 100%, no training token', () => {
    const { rep } = fight('p31', { hi: 8, floor: 3, n: 30 });
    expect(rep.farm).toEqual({ loot: 0.5, exp: 1, k: 31 });
    expect(rep.loot.gold).toBe(Math.floor(base.gold * 0.5));
    expect(rep.loot.shards).toBe(Math.floor(base.shards * 0.5));
    expect(rep.loot.ore).toBe(Math.floor(base.ore * 0.5));
    expect(knightsExp(rep)).toBe(fight('p31', { hi: 8, floor: 3, n: 0 }).rep.exp);
    expect(rep.token).toBe(false);
  });
  it('k = 61: loot 20%, EXP 50%', () => {
    const full = fight('p61', { hi: 8, floor: 3, n: 0 }).rep;
    const { rep } = fight('p61', { hi: 8, floor: 3, n: 60 });
    expect(rep.farm).toEqual({ loot: 0.2, exp: 0.5, k: 61 });
    expect(rep.loot.gold).toBe(Math.floor(base.gold * 0.2));
    expect(rep.exp).toBeLessThanOrEqual(Math.ceil(full.exp * 0.5));
    expect(rep.exp).toBeGreaterThan(0);
  });
  it('k = 101: loot 5%, EXP 20%', () => {
    const full = fight('p101', { hi: 8, floor: 3, n: 0 }).rep;
    const { rep, p } = fight('p101', { hi: 8, floor: 3, n: 100 });
    expect(rep.farm).toEqual({ loot: 0.05, exp: 0.2, k: 101 });
    expect(rep.loot.gold).toBe(Math.floor(base.gold * 0.05));
    expect(rep.loot.ore).toBe(0);
    expect(rep.exp).toBeLessThanOrEqual(Math.ceil(full.exp * 0.2));
    expect(p.farm?.n).toBe(101);
    expect(exp).toBeGreaterThan(0);
  });
  it('elite expCrystals are cut too, research bonuses apply before the cut', () => {
    const p = newProfile('rs');
    p.stats.highestFloor = 8; p.farm = { day: DAY, n: 60 }; p.research.soul_echo = 5;
    startRun(p); p.run!.floor = 3; chooseNode(p, 1);
    const s = p.run!.battle!.state;
    for (const u of s.units) if (u.side === 'e') { u.alive = false; u.hp = 0; }
    s.result = 'win'; s.phase = 'done';
    const rep = finishBattle(p, { now: NOW });
    const el = battleLoot(3, 'elite');
    expect(rep.loot.shards).toBe(Math.floor(Math.round(el.shards * 1.5) * 0.2));
    expect(rep.loot.expCrystals).toBe(Math.floor(el.expCrystals * 0.2));
  });
  it('gear drops: the chance is cut by the loot share with the same single roll (no extra draw)', () => {
    let full = 0, cut = 0, n = 300;
    for (let i = 0; i < n; i++) {
      full += fight(`dg${i}`, { hi: 8, floor: 3, n: 0 }).rep.items.length;
      cut += fight(`dg${i}`, { hi: 8, floor: 3, n: 100 }).rep.items.length;
    }
    expect(full).toBeGreaterThan(60);        // ~35% of 300
    expect(cut).toBeLessThan(full * 0.2);    // ~1.75% expected
    // a drop that happens at 5% also happens at 100%, from the same roll
    for (let i = 0; i < n; i++) {
      if (fight(`dg${i}`, { hi: 8, floor: 3, n: 100 }).rep.items.length) expect(fight(`dg${i}`, { hi: 8, floor: 3, n: 0 }).rep.items.length).toBe(1);
    }
  });
  it('RNG order is the same at 100% whether or not the fight counts as a repeat', () => {
    const a = fight('rng', { hi: 8, floor: 3, n: 0 });   // a repeat at k = 1
    const b = fight('rng', { hi: 2, floor: 3 });          // a new floor
    expect(a.p.rng).toEqual(b.p.rng);
    expect(a.rep.loot).toEqual(b.rep.loot);
    expect(a.rep.items.map(i => i.id)).toEqual(b.rep.items.map(i => i.id));
  });
  it('the writ drop chance is cut by the same share', () => {
    const drops = (n0: number) => { let c = 0; for (let i = 0; i < 1500; i++) if (fight(`w${i}`, { hi: 8, floor: 3, idx: 1, n: n0 }).rep.writs?.length) c++; return c; };
    const full = drops(0), cut = drops(100);
    expect(full).toBeGreaterThan(40);   // elite: 8%
    expect(cut).toBeLessThan(full * 0.3);
  });
});

describe('sweep fights are exempt (sweeps have their own daily limit)', () => {
  const IDS = ['K003', 'K001', 'K031', 'K021', 'K062'];
  function strong(seed: string): Profile {
    const p = newProfile(seed);
    const r = rng(p);
    p.roster = []; p.formation = [null, null, null, null, null];
    IDS.forEach((c, i) => { const k = toRec(p, rollKnight(r, c, nextId(p, 'k'), 2, 30)); p.roster.push(k); p.formation[i] = k.uuid; });
    commitRng(p, r);
    p.stats.highestFloor = 10;
    return p;
  }
  it('a sweep does not advance the counter', () => {
    const p = strong('sw-farm');
    const r = sweepSync(p, 0, NOW, runFight);
    expect(r.stop).toBe('cleared');
    expect(r.fights).toHaveLength(8);
    expect(p.farm).toBeUndefined();
  });
  it('a sweep deep into the day still pays in full and leaves the counter alone', () => {
    const full = strong('sw-farm2'), cut = strong('sw-farm2');
    cut.farm = { day: DAY, n: 100 };
    const a = sweepSync(full, 0, NOW, runFight), b = sweepSync(cut, 0, NOW, runFight);
    b.reports.forEach((x, i) => { expect(x.farm).toBeUndefined(); expect(x.loot.gold).toBe(a.reports[i].loot.gold); });
    expect(cut.farm?.n).toBe(100);
  });
});

describe('finishBattle without a clock option uses the tower clock', () => {
  it('questNow decides the day', () => {
    setQuestClock(() => NOW);
    try {
      const p = newProfile('clk');
      p.stats.highestFloor = 8;
      startRun(p); p.run!.floor = 3; chooseNode(p, 0);
      const s = p.run!.battle!.state;
      for (const u of s.units) if (u.side === 'e') { u.alive = false; u.hp = 0; }
      s.result = 'win'; s.phase = 'done';
      finishBattle(p);
      expect(p.farm).toMatchObject({ day: DAY, n: 1 });
    } finally { setQuestClock(undefined); }
  });
});

describe('noReward option', () => {
  it('pays nothing, advances the run, leaves the farm counter alone', () => {
    const p = newProfile('nr');
    p.stats.highestFloor = 8; p.farm = { day: DAY, n: 5 };
    const tokens = p.train.tokens;
    startRun(p); p.run!.floor = 3; chooseNode(p, 0);
    const s = p.run!.battle!.state;
    for (const u of s.units) if (u.side === 'e') { u.alive = false; u.hp = 0; }
    s.result = 'win'; s.phase = 'done';
    const rng = JSON.stringify(p.rng);
    const rep = finishBattle(p, { noReward: true, now: NOW });
    expect(rep.won).toBe(true);
    expect(rep.tooFast).toBe(true);
    expect(rep.loot).toEqual({ gold: 0, shards: 0, crystals: 0, expCrystals: 0, ore: 0, fateStones: 0, bossCore: 0, oreRare: 0, oreStar: 0, smithCharm: 0 });
    expect(rep.items).toEqual([]);
    expect(rep.exp).toBe(0);
    expect(rep.writs).toBeUndefined();
    expect(p.train.tokens).toBe(tokens);
    expect(p.farm).toEqual({ day: DAY, n: 5 });
    expect(JSON.stringify(p.rng)).toBe(rng);
    expect(p.run!.floor).toBe(4);
    expect(p.run!.battle).toBeUndefined();
    expect(p.run!.loot.gold).toBe(0);
  });
  it('a boss win with noReward gives no first-clear and still ends the run', () => {
    const p = newProfile('nrb');
    startRun(p); p.run!.floor = 10; chooseNode(p, 0);
    const s = p.run!.battle!.state;
    for (const u of s.units) if (u.side === 'e') { u.alive = false; u.hp = 0; }
    s.result = 'win'; s.phase = 'done';
    const rep = finishBattle(p, { noReward: true, now: NOW });
    expect(rep.runOver).toBe('cleared');
    expect(rep.firstClear).toBeUndefined();
    expect(p.stats.bossFirst ?? {}).toEqual({});
    expect(p.stats.highestFloor).toBe(10);
  });
});

describe('events and the wandering merchant on a beaten floor (FARM_SIDE)', () => {
  const side = async () => import('../src/game/farm');
  /** the merchant's stock on floor 35 for a save whose best floor is `hi`, with n repeat wins today */
  function stock(hi: number, n: number, fast = 0) {
    setQuestClock(() => NOW);
    const p = newProfile('side-shop');
    p.stats.highestFloor = hi;
    p.farm = { day: DAY, n, fast };
    startRun(p);
    const run = p.run!;
    run.floor = 35; run.base = 30;
    run.map[4] = [{ kind: 'shop' }];
    chooseNode(p, 0);
    return run.shop!.stock;
  }
  it('tables: first visit untouched; slow pace by 30 / 60 / 100, fast pace by tens down to no merchant at 100', async () => {
    const { sideCut, FARM_SIDE } = await side();
    const p = newProfile('side-t');
    p.stats.highestFloor = 20;
    expect(sideCut(p, 21, NOW)).toBeUndefined();
    const at = (n: number, fast = 0) => { p.farm = { day: DAY, n, fast }; return sideCut(p, 5, NOW)!; };
    // by hand
    expect(at(0)).toMatchObject({ gear: 0.6, tier: 0, quality: 0, fast: false });
    expect(at(29)).toMatchObject({ gear: 0.6, tier: 0, quality: 0 });
    expect(at(30)).toMatchObject({ gear: 0.5, tier: 1, quality: 1 });
    expect(at(60)).toMatchObject({ gear: 0.35, tier: 1, quality: 1 });
    expect(at(100)).toMatchObject({ gear: 0.15, tier: 2, quality: 2 });
    expect(at(500).noShop).toBeUndefined();
    // fast: the owner's table
    expect(at(9, 9)).toMatchObject({ gear: 0.6, fast: false }); // fewer than 10 fast wins: still the slow table
    expect(at(10, 10)).toMatchObject({ gear: 0.55, tier: 0, quality: 0, fast: true });
    expect(at(20, 20)).toMatchObject({ gear: 0.5, tier: 1, quality: 1 });
    expect(at(30, 30)).toMatchObject({ gear: 0.4, tier: 1, quality: 1 });
    expect(at(40, 40)).toMatchObject({ gear: 0.2, tier: 2, quality: 2 });
    expect(at(50, 50)).toMatchObject({ gear: 0.1, tier: 3, quality: 3 });
    expect(at(98, 98)).toMatchObject({ gear: 0.1 });
    expect(at(99, 99)).toMatchObject({ gear: 0.02, noShop: true });
    expect(at(40, 19)).toMatchObject({ fast: false }); // under half of the day's repeats were fast
    p.farm = { day: DAY - 1, n: 500, fast: 500 }; // yesterday's count is gone
    expect(sideCut(p, 5, NOW)).toMatchObject({ gear: 0.6, fast: false });
    for (const t of [FARM_SIDE.slow, FARM_SIDE.fast]) for (let i = 1; i < t.length; i++) {
      expect(t[i].gear).toBeLessThan(t[i - 1].gear);
      expect(t[i].quality).toBeGreaterThanOrEqual(t[i - 1].quality);
    }
  });
  it('pace: a repeat win under 20 s after the one before is a fast one; the fields survive a load', async () => {
    const { farmBump, farmFast, FARM_PACE } = await side();
    const p = newProfile('pace');
    let t = NOW;
    farmBump(p, t);
    for (let i = 0; i < 9; i++) farmBump(p, t += FARM_PACE.gapMs - 1);
    expect(p.farm).toMatchObject({ n: 10, fast: 9 });
    expect(farmFast(p, t)).toBe(false);
    farmBump(p, t += 1000);
    expect(farmFast(p, t)).toBe(true);
    for (let i = 0; i < 12; i++) farmBump(p, t += FARM_PACE.gapMs); // by hand again: the share of fast wins falls under half
    expect(p.farm).toMatchObject({ n: 23, fast: 10 });
    expect(farmFast(p, t)).toBe(false);
    const before = structuredClone(p.farm);
    farmClean(p); farmClean(p);
    expect(p.farm).toEqual(before);
    p.farm = { day: DAY, n: 3, fast: 99, at: -5 };
    farmClean(p);
    expect(p.farm).toEqual({ day: DAY, n: 3, fast: 3 });
  });
  it('merchant: full stock on the first repeats, lower tier and quality later, nothing after 100 fast repeats', () => {
    const first = stock(34, 0), again = stock(35, 0), mid = stock(35, 30), fast = stock(35, 50, 50), none = stock(35, 100, 100), slow = stock(35, 100);
    expect(first.map(i => i.tier)).toEqual([4, 4, 4]);
    expect(again).toEqual(first.map((it, i) => ({ ...it, id: again[i].id })));
    expect(mid.map(i => i.tier)).toEqual([3, 3, 3]);
    expect(fast.map(i => i.tier)).toEqual([1, 1, 1]);
    expect(slow.map(i => i.tier)).toEqual([2, 2, 2]);
    expect(none).toEqual([]);
    first.forEach((it, i) => {
      expect(mid[i].quality).toBe(Math.max(0, it.quality - 1));
      expect(fast[i].quality).toBe(Math.max(0, it.quality - 3));
      expect(mid[i].slot).toBe(it.slot);
    });
  });
  it('event gear: always there on a first visit, rarer and lower on a beaten floor; the paid box never misses', async () => {
    const { eventCtx, EVENTS } = await import('../src/game/events') as unknown as { eventCtx: typeof import('../src/game/events').eventCtx; EVENTS: import('../src/game/events').EventDef[] };
    const { Rng, seedState } = await import('../src/core/rng');
    const gearChoice = EVENTS.flatMap(e => e.choices.map(c => ({ e, c }))).find(x => typeof x.c.preview === 'string' && x.c.preview.includes('งัดด้วยกำลัง') || x.c.label === 'งัดด้วยกำลัง')!;
    expect(gearChoice).toBeTruthy();
    const run1 = (hi: number, n: number, seed: string, fast = 0) => {
      const p = newProfile(seed);
      p.stats.highestFloor = hi; p.farm = { day: DAY, n, fast };
      startRun(p);
      p.run!.floor = 35; p.run!.base = 30;
      p.run!.event = { id: gearChoice.e.id, floor: 35 };
      gearChoice.c.apply(eventCtx(p, NOW), new Rng(seedState('x')));
      return p.run!;
    };
    let got = 0, low = 0;
    for (let i = 0; i < 200; i++) {
      expect(run1(34, 0, `ev${i}`).items.length).toBe(1);
      const r = run1(35, 100, `ev${i}`, 100);
      got += r.items.length;
      if (!r.items.length) expect(r.loot.ore).toBeGreaterThan(0);
      else expect(r.items[0].tier).toBe(1);
      const one = run1(35, 0, `ev${i}`);
      low += one.items.length;
      if (one.items.length) expect(one.items[0].tier).toBe(4);
    }
    expect(got).toBeLessThan(15);           // 2%
    expect(low).toBeGreaterThan(90); expect(low).toBeLessThan(150); // 60%
  });
});
