import { describe, expect, test } from 'vitest';
import { simulate } from '../src/core/battle';
import { canLearn, fatePoints, FATE_NODES } from '../src/core/fate';
import { refineCost } from '../src/core/refine';
import { expToNext, grantExp, LEVEL_CAP, trainGold, PITY_EPIC, PITY_LEGEND, RARITY_ODDS, summonOne, type Pity } from '../src/core/meta';
import { Rng, seedState } from '../src/core/rng';
import { retireMany, barracksNext, bonusFor, expandBarracks, enhance, equip, freeItems, learn, newProfile, summon, train, type Profile } from '../src/game/profile';
import { canChangeGear, choiceLock, chooseNode, closeEvent, closeRun, closeShop, eventChoose, EVENTS, finishBattle, floorName, floorNodes, leaveShop, maxStartBase, retreat, retreatPreview, shopBuy, startRun } from '../src/game/tower';

/** auto-pilot a whole climb: first option on every floor, resolve dialogs */
function climb(p: Profile) {
  const err = startRun(p);
  if (err) throw new Error(err);
  let guard = 0;
  while (p.run && !p.run.done && guard++ < 50) {
    const run = p.run;
    const opts = run.map[run.floor - 1];
    const pick = Math.max(0, opts.findIndex(n => n.kind !== 'shop'));
    chooseNode(p, pick);
    if (run.battle) { simulate(run.battle.state); finishBattle(p); }
    else if (run.event) eventChoose(p, Math.max(0, [0, 1, 2, 3].findIndex(i => !choiceLock(p, i)))); // first open choice
    else if (run.shop) leaveShop(p);
  }
  return p.run?.done;
}

describe('summoning (GDD ch.04)', () => {
  test('odds sum to 100%', () => {
    expect(RARITY_ODDS.reduce((a, b) => a + b, 0)).toBeCloseTo(100, 6);
  });
  test('pity guarantees Epic+ on the 21st and Legendary+ on the 61st', () => {
    const r = new Rng(seedState('pity'));
    const pity: Pity = { sinceEpic: 0, sinceLegend: 0 };
    let maxEpicGap = 0, maxLegGap = 0, e = 0, l = 0;
    for (let i = 0; i < 5000; i++) {
      const res = summonOne(r, pity, 'k' + i);
      e = res.knight.rarity >= 3 ? 0 : e + 1;
      l = res.knight.rarity >= 4 ? 0 : l + 1;
      maxEpicGap = Math.max(maxEpicGap, e);
      maxLegGap = Math.max(maxLegGap, l);
    }
    expect(maxEpicGap).toBeLessThanOrEqual(PITY_EPIC);
    expect(maxLegGap).toBeLessThanOrEqual(PITY_LEGEND);
  });
  test('x10 is one transaction and respects roster cap', () => {
    const p = newProfile('cap');
    p.res.shards = 5000;
    expect(summon(p, 10).res.ok).toBe(false); // 3 + 10 > 12
    expect(summon(p, 1).res.ok).toBe(true);
    expect(p.res.shards).toBe(4900);
  });
});

describe('barracks expansion (GDD ch.21)', () => {
  test('levels cost gold + ore, are gated by highest floor and stop at 40 slots', () => {
    const p = newProfile('barracks');
    p.res.gold = 100000; p.res.ore = 1000;
    expect(expandBarracks(p).ok).toBe(false); // floor 5 not cleared
    expect(p.rosterCap).toBe(12);
    p.stats.highestFloor = 5;
    expect(expandBarracks(p).ok).toBe(true);
    expect([p.rosterCap, p.res.gold, p.res.ore]).toEqual([18, 99000, 960]);
    expect(expandBarracks(p).ok).toBe(false); // needs floor 10
    p.stats.highestFloor = 40;
    const caps = [];
    while (expandBarracks(p).ok) caps.push(p.rosterCap);
    expect(caps).toEqual([24, 32, 40]);
    expect(barracksNext(p)).toBeUndefined();
    const q = newProfile('poor'); q.stats.highestFloor = 5; q.res.gold = 999; q.res.ore = 100;
    expect(expandBarracks(q).ok).toBe(false);
    expect(q.rosterCap).toBe(12);
  });
});

describe('retire many', () => {
  test('all or nothing, sums rewards, clears formation', () => {
    const p = newProfile('rm');
    p.res.shards = 5000; summon(p, 10);
    const [a, b, c] = p.roster;
    p.formation[0] = a.uuid; c.locked = true;
    const n = p.roster.length, g = p.res.gold, s = p.res.shards;
    expect(retireMany(p, [a.uuid, c.uuid]).ok).toBe(false);
    expect(p.roster.length).toBe(n);
    expect(retireMany(p, [a.uuid, b.uuid]).ok).toBe(true);
    expect(p.roster.length).toBe(n - 2);
    expect(p.formation[0]).toBeNull();
    expect(p.res.gold - g).toBe(60 + 25 * (a.rarity + b.rarity));
    expect(p.res.shards - s).toBe(20 + 10 * (a.rarity + b.rarity));
  });
});

describe('progression', () => {
  test('EXP curve and training', () => {
    expect(expToNext(1)).toBe(49);
    const p = newProfile('train');
    const k = p.roster[0];
    const lv = k.level;
    expect(train(p, k.uuid).ok).toBe(true);
    expect(k.level).toBeGreaterThan(lv);
  });
  test('level cap 120: reachable, not passable; late EXP and training gold climb steeply; Lv.1-100 curve unchanged', () => {
    expect(LEVEL_CAP).toBe(120);
    const p = newProfile('cap120');
    const k = p.roster[0];
    for (let i = 0; i < 400 && k.level < LEVEL_CAP; i++) grantExp(k, expToNext(k.level));
    expect(k.level).toBe(120);
    expect(grantExp(k, 10_000_000)).toBe(0);
    expect(k.level).toBe(120);
    expect(k.xp).toBe(0);
    p.res.expCrystals = 5; p.res.gold = 10_000_000;
    expect(train(p, k.uuid).ok).toBe(false);
    expect(p.res.expCrystals).toBe(5);
    // fate points continue to 25 and the tree has enough nodes to spend them
    expect(fatePoints(100)).toBe(21);
    expect(fatePoints(120)).toBe(25);
    expect(FATE_NODES.reduce((n, x) => n + x.cost, 0)).toBeGreaterThanOrEqual(25);
    // unchanged below Lv.50
    expect(expToNext(49)).toBe(35 + 12 * 49 + 2 * 49 * 49);
    // wider bars from Lv.50: +10%, then +20% more, +30%, +40%, +50% every 10 levels
    const base = (L: number) => 35 + 12 * L + 2 * L * L;
    expect(expToNext(50)).toBe(Math.round(base(50) * 1.1));
    expect(expToNext(60)).toBe(Math.round(base(60) * 1.1 * 1.2));
    expect(expToNext(75)).toBe(Math.round(base(75) * 1.1 * 1.2 * 1.3));
    expect(expToNext(99)).toBe(Math.round(base(99) * 1.1 * 1.2 * 1.3 * 1.4 * 1.5));
    for (let L = 1; L < 119; L++) expect(expToNext(L + 1)).toBeGreaterThan(expToNext(L));
    expect(trainGold(99)).toBe(20 + 10 * 99);
    expect(trainGold(50)).toBe(520);
    // 101-120 are clearly slower and dearer than 90-100, and keep rising every level
    expect(expToNext(100)).toBeGreaterThan(2.5 * expToNext(99));
    expect(trainGold(100)).toBeGreaterThan(2.5 * trainGold(99));
    for (let L = 100; L < 119; L++) { expect(expToNext(L + 1)).toBeGreaterThan(expToNext(L)); expect(trainGold(L + 1)).toBeGreaterThan(trainGold(L)); }
    const sum = (a: number, b: number) => { let n = 0; for (let L = a; L < b; L++) n += expToNext(L); return n; };
    expect(sum(100, 120)).toBeGreaterThan(20 * sum(90, 100));
  });
  test('fate tree gating and bonus', () => {
    expect(fatePoints(1)).toBe(1);
    expect(canLearn(1, [], 'war3').ok).toBe(false); // tier 2 needs 2 invested
    const p = newProfile('fate');
    const k = p.roster[1];
    expect(learn(p, k.uuid, 'war1').ok).toBe(true);
    expect(bonusFor(p, k).stats.STR).toBe(4);
  });
  test('equip + enhance changes the bonus', () => {
    const p = newProfile('gear');
    const sword = p.roster.find(k => k.classId === 'K001')!;
    // the starter item depends on the item base pool; make it a plain STR sword so the test pins the rule, not the roll
    const it = freeItems(p)[0];
    it.slot = 'main'; it.kind = 'sword'; it.base = { STR: 5 };
    expect(equip(p, sword.uuid, it.id).ok).toBe(true);
    const before = bonusFor(p, sword).stats.STR ?? 0;
    p.res.gold = 9999; p.res.ore = 99;
    const c = refineCost(it)!;
    expect(enhance(p, it.id).ok).toBe(true);
    expect(p.res.gold).toBe(9999 - c.gold);
    expect(bonusFor(p, sword).stats.STR ?? 0).toBeGreaterThan(before);
  });
});

describe('tower runs (GDD ch.14-16)', () => {
  test('a run ends cleared or wiped, banks loot only when not wiped, and is reproducible', () => {
    const outcomes = new Set<string>();
    for (let i = 0; i < 12; i++) {
      const p = newProfile('run' + i);
      summon(p, 1); summon(p, 1);
      const gold0 = p.res.gold;
      const how = climb(p)!;
      outcomes.add(how);
      if (how === 'cleared') expect(p.res.gold).toBeGreaterThan(gold0);
      if (how === 'wiped') expect(p.fallen.length).toBeGreaterThan(0);
      closeRun(p);
      expect(p.run).toBeUndefined();
      // same seed -> same result
      const q = newProfile('run' + i);
      summon(q, 1); summon(q, 1);
      expect(climb(q)).toBe(how);
    }
    expect(outcomes.size).toBeGreaterThan(0);
  }, 60000);

  test('the fallen leave the roster, give legacy once, and their gear waits in a recovery cache', () => {
    const p = newProfile('death');
    const k = p.roster[0];
    equip(p, k.uuid, freeItems(p)[0].id) ;
    k.gear.main = p.items[0].id;
    k.career.encounters = 5;
    startRun(p);
    chooseNode(p, 0);
    const s = p.run!.battle!.state;
    const u = s.units.find(x => x.knightUuid === k.uuid)!;
    // force this knight dead, everyone else wins
    u.alive = false; u.hp = 0;
    simulate(s);
    finishBattle(p);
    expect(p.roster.find(x => x.uuid === k.uuid)).toBeUndefined();
    expect(p.fallen.find(f => f.uuid === k.uuid)).toBeTruthy();
    expect(p.caches.length).toBe(1);
    expect(p.items.find(i => i.id === p.caches[0].items[0].id)).toBeUndefined();
    retreat(p, true);
    closeRun(p);
    // next run offers a recovery node
    startRun(p);
    const hasRecovery = p.run!.map.flat().some(n => n.kind === 'recovery');
    expect(hasRecovery).toBe(true);
  });

  test('retreat without a seal loses 30% of unbanked gold', () => {
    const p = newProfile('retreat');
    p.res.recallSeals = 0;
    startRun(p);
    chooseNode(p, 0);
    simulate(p.run!.battle!.state);
    const rep = finishBattle(p);
    if (!rep.won) return;
    const g = p.res.gold, unbanked = p.run!.loot.gold;
    retreat(p, false);
    expect(p.res.gold).toBe(g + Math.floor(unbanked * 0.7));
  });
});

describe('P2 segment (floors 6-10)', () => {
  test('Briar Warden rotates telegraphed moves and enters phases at 60% / 30%', async () => {
    const { createBattle, simulate, emptyBonus } = await import('../src/core/battle');
    const { ENCOUNTERS } = await import('../src/core/data');
    const { rollKnight } = await import('../src/core/knight');
    const r = new Rng(seedState('bw'));
    const party = ['K003', 'K001', 'K031', 'K021', 'K062'].map((c, slot) => ({ knight: rollKnight(r, c, 'u' + slot, 0, 12), slot, bonus: emptyBonus() }));
    const s = createBattle(party, ENCOUNTERS.find(e => e.id === 'F10_BOSS')!, 10, 'bw-test');
    const ev = simulate(s);
    const tele = new Set(ev.filter(e => e.t === 'telegraph').map(e => (e as { skill: string }).skill));
    expect(tele.has('BW_BRIAR_CLEAVE') && tele.has('BW_ROOT_SNARE')).toBe(true);
    expect(ev.filter(e => e.t === 'phase').length).toBe(2);
  });
  test('the floor-5 mini-boss opens a camp with free retreat that banks everything', () => {
    // this two-summon team meets the Thorn Knight in the orange band (a coin flip). 'camp-test' won it by a hair
    // (61 s) before the boss kits and loses it after; 'camp-a' wins it both before and after
    const p = newProfile('camp-a');
    summon(p, 1); summon(p, 1);
    for (const k of p.roster.slice()) for (let i = 0; i < 3; i++) train(p, k.uuid);
    startRun(p);
    let guard = 0;
    while (p.run && !p.run.done && !p.run.camp && guard++ < 20) {
      const run = p.run;
      const opts = run.map[run.floor - 1];
      chooseNode(p, Math.max(0, opts.findIndex(n => n.kind === 'battle' || n.kind === 'boss' || n.kind === 'rest')));
      if (run.battle) { simulate(run.battle.state); finishBattle(p); }
    }
    expect(p.run?.camp).toBe(true);
    expect(p.run?.floor).toBe(6);
    const gold = p.res.gold, loot = p.run!.loot.gold;
    retreat(p, false);
    expect(p.res.gold).toBe(gold + loot);
    expect(p.run?.done).toBe('retreated');
  });
  test('synergy: two of a family switch the tier-2 bonus on', async () => {
    const { activeSynergies } = await import('../src/core/synergy');
    const a = activeSynergies(['K001', 'K001', 'K003']);
    expect(a.find(x => x.def.family === 'martial')!.tiers.length).toBe(1);
    expect(a.find(x => x.def.family === 'guardian')!.tiers.length).toBe(0);
  });
});

describe('shop / event step-back and gear at safe spots', () => {
  const setup = () => {
    const p = newProfile();
    p.res.gold = 5000;
    startRun(p);
    const run = p.run!;
    run.floor = 4;
    run.map[3] = [{ kind: 'shop' }, { kind: 'event', event: EVENTS[0].id }];
    return { p, run };
  };
  test('closing the shop before buying keeps the floor and allows another node', () => {
    const { p, run } = setup();
    chooseNode(p, 0);
    expect(canChangeGear(run)).toBe(true);
    const stock = run.shop!.stock.map(i => i.id);
    expect(closeShop(p)).toBeUndefined();
    expect(run.floor).toBe(4);
    expect(canChangeGear(run)).toBe(false);
    chooseNode(p, 0); // reopen: same stock
    expect(run.shop!.stock.map(i => i.id)).toEqual(stock);
    closeShop(p);
    chooseNode(p, 1);
    expect(run.event).toBeDefined();
    closeEvent(p);
    expect(run.event).toBeUndefined();
    expect(run.floor).toBe(4);
  });
  test('after buying, the shop cannot be stepped back from', () => {
    const { p, run } = setup();
    chooseNode(p, 0);
    expect(shopBuy(p, 0)).toBeUndefined();
    expect(closeShop(p)).toBeTruthy();
    chooseNode(p, 0);
    expect(run.shop!.stock[0]).toBeUndefined(); // sold stays sold
    leaveShop(p);
    expect(run.floor).toBe(5);
  });
  test('rest allows gear changes until the next node; retreat preview matches', () => {
    const { p, run } = setup();
    run.map[3] = [{ kind: 'rest' }];
    chooseNode(p, 0);
    expect(canChangeGear(run)).toBe(true);
    run.loot.gold = 100;
    const pv = retreatPreview(p);
    expect(pv.loot.gold).toBe(p.res.recallSeals ? 100 : 70);
  });
});

describe('gear upgrade hints', () => {
  test('upgradeCount sees better free items and autoEquip clears it', async () => {
    const { gearUpgrades, upgradeCount, autoEquip, knight } = await import('../src/game/profile');
    const p = newProfile();
    const k = knight(p, p.formation.find(Boolean)!)!;
    const before = upgradeCount(p, k);
    p.items.push({ id: 'tst1', slot: 'ring', name: 'แหวนทดสอบ', tier: 1, quality: 0, base: { LUK: 9 }, affixes: [], plus: 0 });
    p.items.push({ id: 'tst2', slot: 'ring', name: 'แหวนทดสอบ 2', tier: 1, quality: 0, base: { LUK: 3 }, affixes: [], plus: 0 });
    expect(upgradeCount(p, k)).toBe(before + 1);
    expect(gearUpgrades(p, k).ring![0].id).toBe('tst1');
    expect(autoEquip(p, k.uuid).ok).toBe(true);
    expect(k.gear.ring).toBe('tst1');
    expect(upgradeCount(p, k)).toBe(0);
  });

  test('endless tower: a deeper stretch opens after its boss and plays on absolute floors', () => {
    const p = newProfile('deep');
    summon(p, 1);
    p.formation[0] = p.roster[0].uuid;
    expect(startRun(p, 10)).toBeTruthy(); // floor 10 boss not beaten yet
    expect(startRun(p, 7)).toBeTruthy();
    expect(p.run).toBeUndefined();
    p.stats.highestFloor = 10;
    expect(maxStartBase(p)).toBe(10);
    expect(startRun(p, 20)).toBeTruthy();
    expect(startRun(p, 10)).toBeUndefined();
    const run = p.run!;
    expect(run.floor).toBe(11);
    expect(floorNodes(run).length).toBeGreaterThan(0);
    expect(chooseNode(p, 0)).toBeUndefined();
    expect(run.battle!.floor).toBe(11);
    // same encounter, deeper stat tier than floor 1
    const hp11 = run.battle!.state.units.filter(u => u.side === 'e').reduce((a, u) => a + u.maxHp, 0);
    const q = newProfile('deep'); summon(q, 1); q.formation[0] = q.roster[0].uuid; startRun(q); chooseNode(q, 0);
    const hp1 = q.run!.battle!.state.units.filter(u => u.side === 'e').reduce((a, u) => a + u.maxHp, 0);
    expect(hp11).toBeGreaterThan(hp1 * 1.5);
    run.floor = 20;
    expect(floorNodes(run)[0].kind).toBe('boss');
    expect(floorName(15)).toContain('มินิบอส');
  });
});
