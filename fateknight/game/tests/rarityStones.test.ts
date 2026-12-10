import { describe, expect, test } from 'vitest';
import { simulate } from '../src/core/battle';
import { CLASSES } from '../src/core/data';
import { rollKnight } from '../src/core/knight';
import { PITY_EPIC, PITY_LEGEND, RARITY_ODDS, SUMMON_POOL } from '../src/core/meta';
import {
  commitRng, migrateProfile, newProfile, nextId, retroRarityStoneGrants, rng, summon, summonRarityStone, summonStone, toRec, type KnightRec, type Profile,
} from '../src/game/profile';
import {
  addRarityStones, bossRarityKey, bossRarityStone, grantRarityStone, isRarityStone, rarityStoneArt, rarityStoneName, rarityStonePull, rarityStonesOf,
  retroRarityStones, RSTONE_BOSS_RARITY, RSTONE_RARITIES, totalRarityStones,
} from '../src/game/rarityStones';
import { stonesOf } from '../src/game/stones';
import { chooseNode, finishBattle, startRun } from '../src/game/tower';

function add(p: Profile, classId: string, level = 10, rarity = 1): KnightRec {
  const r = rng(p);
  const k = toRec(p, rollKnight(r, classId, nextId(p, 'k'), rarity, level));
  commitRng(p, r);
  p.roster.push(k);
  p.rosterCap = Math.max(p.rosterCap, p.roster.length + 20);
  return k;
}

/** a strong team, then a fight on `floor` (the floor's big boss when floor % 10 === 0) */
function bossFight(p: Profile, floor: number) {
  p.run = undefined;
  p.stats.highestFloor = Math.max(p.stats.highestFloor, floor - 10);
  for (const k of p.roster) k.life = 'healthy';
  expect(startRun(p, floor - 10)).toBeUndefined();
  p.run!.floor = floor;
  chooseNode(p, 0);
  simulate(p.run!.battle!.state);
  return finishBattle(p);
}

describe('rarity stones: the types', () => {
  test('4 types, Epic..Divine; never the top rarity or anything below Epic', () => {
    expect([...RSTONE_RARITIES]).toEqual([3, 4, 5, 6]);
    expect(RSTONE_RARITIES.map(r => RARITY_ODDS[r])).toEqual([10, 5, 1.5, 0.45]);
    expect(RSTONE_RARITIES.map(rarityStoneName)).toEqual(['หินระดับมหากาพย์', 'หินระดับตำนาน', 'หินระดับเทพนิยาย', 'หินระดับเทพ']);
    expect(RSTONE_RARITIES.map(rarityStoneArt)).toEqual(['rstone_epic', 'rstone_legendary', 'rstone_mythic', 'rstone_divine']);
    for (const r of [-1, 0, 1, 2, 7, 8, 3.5, NaN]) expect(isRarityStone(r)).toBe(false);
  });

  test('grantRarityStone and the summon reject rarity 7 and anything below 3', () => {
    const p = newProfile('reject');
    for (const r of [7, 2, 1, 0, -1, 8]) {
      const n = p.roster.length;
      expect(grantRarityStone(p, r)).toBe(false);
      expect(grantRarityStone(p, r, `quest:${r}`)).toBe(false);
      addRarityStones(p, r, 3);
      expect(totalRarityStones(p)).toBe(0);
      // even a forged count in the save cannot be used
      p.rarityStones[r] = 1;
      expect(summonRarityStone(p, r).res.ok).toBe(false);
      expect(p.roster.length).toBe(n);
      delete p.rarityStones[r];
    }
    expect(p.rarityStoneGrants).toEqual({});
    // and a loaded save drops them
    (p as unknown as { rarityStones: unknown }).rarityStones = { 7: 2, 2: 1, 4: '1', 5: -3 };
    migrateProfile(p);
    expect(p.rarityStones).toEqual({ 4: 1 });
  });
});

describe('rarity stones: the summon', () => {
  test('always exactly the stone rarity; class uniform over the whole pool (all families)', () => {
    for (const R of RSTONE_RARITIES) {
      const byCls: Record<string, number> = {};
      const fams = new Set<string>();
      const N = R === 3 ? 36000 : 2000;
      for (let i = 0; i < N; i++) {
        const s = rarityStonePull(`odds-${R}`, R, 'k' + i.toString(36));
        expect(s.knight.rarity).toBe(R);
        expect(s.knight.level).toBe(1);
        byCls[s.knight.classId] = (byCls[s.knight.classId] ?? 0) + 1;
        fams.add(CLASSES[s.knight.classId].family);
      }
      expect(fams.size).toBeGreaterThanOrEqual(18);
      if (R === 3) {
        expect(Object.keys(byCls).sort()).toEqual([...SUMMON_POOL].sort());
        for (const n of Object.values(byCls)) expect(Math.abs(n / N - 1 / SUMMON_POOL.length)).toBeLessThan(0.0035);
      }
    }
  });

  test('a rarity-stone pull leaves the pity counters and the normal summon stream untouched', () => {
    // twin saves: one uses rarity stones between its normal summons, the other never does
    const a = newProfile('rs-pity'), b = newProfile('rs-pity');
    for (const p of [a, b]) { p.res.shards = 100000; p.rosterCap = 999; p.pity = { sinceEpic: PITY_EPIC - 1, sinceLegend: PITY_LEGEND - 1 }; }
    a.rarityStones = { 3: 3, 4: 3, 5: 3, 6: 3 };
    const rsIds = new Set<string>();
    for (let i = 0; i < 12; i++) {
      const before = JSON.stringify([a.pity, a.rng]);
      const got = summonRarityStone(a, RSTONE_RARITIES[i % 4]);
      expect(got.res.ok).toBe(true);
      expect(got.got[0].knight.rarity).toBe(RSTONE_RARITIES[i % 4]);
      expect(got.got[0].pity).toBeUndefined();
      expect(JSON.stringify([a.pity, a.rng])).toBe(before); // pity and the profile RNG as they were
      rsIds.add(got.got[0].knight.uuid);
      summon(a, 1); summon(b, 1);
      expect(a.pity).toEqual(b.pity);
      expect(a.rng).toEqual(b.rng);
    }
    expect(totalRarityStones(a)).toBe(0);
    // the normal pulls are identical knight for knight (only their ids differ: the stone pulls used some)
    const keep = (p: Profile, skip: Set<string>) => p.roster.filter(k => !skip.has(k.uuid)).map(k => `${k.classId}:${k.rarity}:${k.growth}:${JSON.stringify(k.rolls)}`);
    expect(keep(a, rsIds)).toEqual(keep(b, new Set()));
    expect(a.roster.length).toBe(b.roster.length + 12);
    // a pity-ready save stays pity-ready across a rarity stone: the next normal pull still triggers it
    const c = newProfile('rs-pity-2');
    c.rosterCap = 999; c.res.shards = 1000;
    c.rarityStones = { 6: 1 };
    c.pity = { sinceEpic: 0, sinceLegend: PITY_LEGEND };
    summonRarityStone(c, 6);
    expect(c.pity).toEqual({ sinceEpic: 0, sinceLegend: PITY_LEGEND });
    const next = summon(c, 1).got[0];
    expect(next.knight.rarity).toBeGreaterThanOrEqual(4);
    expect(c.pity.sinceLegend).toBe(0);
  });

  test('the class pick uses a derived seed: the same save and knight id give the same knight', () => {
    const p = newProfile('derived');
    p.rarityStones = { 5: 1 };
    const uid = p.uid;
    const got = summonRarityStone(p, 5).got[0];
    expect(got.knight).toEqual(rarityStonePull(p.seed, 5, `k${uid.toString(36)}`).knight);
    expect(got.knight).not.toEqual(rarityStonePull('another-save', 5, `k${uid.toString(36)}`).knight);
  });

  test('spends one stone, joins the roster, the book and an empty formation slot', () => {
    const p = newProfile('spend');
    p.formation = [p.formation[0], null, null, null, null];
    p.rarityStones = { 4: 2 };
    const s0 = p.stats.summons;
    const { res, got } = summonRarityStone(p, 4);
    expect(res.ok).toBe(true);
    const k = got[0].knight;
    expect(rarityStonesOf(p, 4)).toBe(1);
    expect(p.roster.some(x => x.uuid === k.uuid)).toBe(true);
    expect(p.dex![k.classId]).toBeGreaterThanOrEqual(4);
    expect(p.formation).toContain(k.uuid);
    expect(p.stats.summons).toBe(s0 + 1);
    summonRarityStone(p, 4);
    expect(p.rarityStones).toEqual({});
  });

  test('blocks: no stone, full barracks, mid-climb', () => {
    const p = newProfile('rs-blocks');
    expect(summonRarityStone(p, 4).res.ok).toBe(false);
    p.rarityStones = { 4: 1 };
    p.rosterCap = p.roster.length;
    expect(summonRarityStone(p, 4).res.ok).toBe(false);
    p.rosterCap = 20;
    startRun(p);
    expect(summonRarityStone(p, 4).res.ok).toBe(false);
    expect(rarityStonesOf(p, 4)).toBe(1);
    // family stones are a separate pool
    expect(stonesOf(p, 'holy')).toBe(0);
    expect(summonStone(p, 'holy').res.ok).toBe(false);
  });
});

describe('rarity stones: grants and sources', () => {
  test('grantRarityStone: once per key, repeatable without one', () => {
    const p = newProfile('grant');
    expect(grantRarityStone(p, 5, 'quest:a')).toBe(true);
    expect(grantRarityStone(p, 5, 'quest:a')).toBe(false);
    expect(grantRarityStone(p, 3, 'quest:a')).toBe(false);
    expect(grantRarityStone(p, 3)).toBe(true);
    expect(grantRarityStone(p, 3)).toBe(true);
    expect(p.rarityStones).toEqual({ 3: 2, 5: 1 });
    expect(p.rarityStoneGrants).toEqual({ 'quest:a': 5 });
  });

  test('only the floor-40 big boss first clear pays (one Legendary stone), once', () => {
    const p = newProfile('b40');
    expect(bossRarityStone(p, 'B_BRIAR_WARDEN')).toBeUndefined();
    expect(bossRarityStone(p, 'B_X@30')).toBeUndefined();
    expect(bossRarityStone(p, 'B_X@80')).toBeUndefined();
    expect(bossRarityStone(p, 'B_X@40')).toBe(RSTONE_BOSS_RARITY);
    expect(bossRarityStone(p, 'B_Y@40')).toBeUndefined(); // keyed by the floor, not the boss
    expect(p.rarityStones).toEqual({ 4: 1 });
    expect(p.rarityStoneGrants).toEqual({ [bossRarityKey(40)]: 4 });
  });

  test('live: winning the floor-40 big boss for the first time gives the stone; floor 10 and repeats do not', () => {
    const p = newProfile('b40-live');
    p.formation = [null, null, null, null, null];
    ['K003', 'K001', 'K021', 'K031', 'K042'].forEach((c, i) => { p.formation[i] = add(p, c, 100, 7).uuid; });
    const rep = bossFight(p, 40);
    expect(rep.won && rep.firstClear).toBe(true);
    expect(rep.rstone).toBe(4);
    expect(rarityStonesOf(p, 4)).toBe(1);
    const r10 = bossFight(p, 10);
    expect(r10.won && r10.firstClear).toBe(true);
    expect(r10.rstone).toBeUndefined();
    const again = bossFight(p, 40);
    expect(again.won).toBe(true);
    expect(again.rstone).toBeUndefined();
    expect(totalRarityStones(p)).toBe(1);
  });

  test('old saves: missing fields load as none; a past floor-40 clear pays once on load', () => {
    const p = newProfile('rs-old') as Partial<Profile> & Profile;
    delete (p as Partial<Profile>).rarityStones;
    delete (p as Partial<Profile>).rarityStoneGrants;
    p.stats.bossFirst = { B_BRIAR_WARDEN: true, 'B_GRAYFANG@20': true, 'B_SOMEONE@40': true };
    migrateProfile(p);
    expect([...retroRarityStoneGrants]).toEqual([4]);
    expect(p.rarityStones).toEqual({ 4: 1 });
    const snap = JSON.stringify([p.rarityStones, p.rarityStoneGrants]);
    migrateProfile(p);
    expect([...retroRarityStoneGrants]).toEqual([]);
    expect(retroRarityStones(p)).toEqual([]);
    expect(JSON.stringify([p.rarityStones, p.rarityStoneGrants])).toBe(snap);
    // nothing cleared: stays empty
    const q = newProfile('rs-fresh') as Partial<Profile> & Profile;
    delete (q as Partial<Profile>).rarityStones;
    migrateProfile(q);
    expect(q.rarityStones).toEqual({});
    expect(q.rarityStoneGrants).toEqual({});
  });
});
