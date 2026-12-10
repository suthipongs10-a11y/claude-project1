import { describe, expect, test } from 'vitest';
import { simulate } from '../src/core/battle';
import { CLASSES } from '../src/core/data';
import { rollKnight } from '../src/core/knight';
import { PITY_EPIC, PITY_LEGEND, RARITY_ODDS, SUMMON_POOL, summonOne, type Pity } from '../src/core/meta';
import { Rng, seedState } from '../src/core/rng';
import { commitRng, migrateProfile, newProfile, nextId, rng, summon, summonStone, toRec, type KnightRec, type Profile } from '../src/game/profile';
import {
  bossFirstStone, bossRepeatStone, exchangeBlock, exchangeStones, familyPool, isBigBossKey, retroStones, STONE_BOSS_REPEAT_CHANCE,
  STONE_EXCHANGE_IN, stoneFamilies, stonesOf, totalStones,
} from '../src/game/stones';
import { chooseNode, finishBattle, startRun } from '../src/game/tower';
import { finishTraining, setSheet, startTrial } from '../src/game/training';

const hash = (s: string) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };

function add(p: Profile, classId: string, level = 10, rarity = 1): KnightRec {
  const r = rng(p);
  const k = toRec(p, rollKnight(r, classId, nextId(p, 'k'), rarity, level));
  commitRng(p, r);
  p.roster.push(k);
  p.rosterCap = Math.max(p.rosterCap, p.roster.length + 20);
  return k;
}

describe('family stones: the summon', () => {
  test('18 stone families, one per summonable family, each with its classes', () => {
    const fams = stoneFamilies();
    expect(fams).toHaveLength(18);
    expect(new Set(fams.map(f => f.id)).size).toBe(18);
    expect(fams.reduce((n, f) => n + familyPool(f.id).length, 0)).toBe(SUMMON_POOL.length);
    for (const f of fams) expect(familyPool(f.id).every(c => CLASSES[c].family === f.id)).toBe(true);
  });

  test('a normal summon draws exactly as before (same seed -> same knights, rng and pity)', () => {
    // fingerprints recorded with the code from before family stones existed
    const r = new Rng(seedState('stone-ref'));
    const pity: Pity = { sinceEpic: 0, sinceLegend: 0 };
    const out: string[] = [];
    for (let i = 0; i < 300; i++) {
      const s = summonOne(r, pity, 'k' + i);
      out.push(`${s.knight.classId}:${s.knight.rarity}:${s.knight.growth}:${JSON.stringify(s.knight.rolls)}:${s.pity ?? ''}:${s.rolled}`);
    }
    expect(out[0].split(':').slice(0, 3)).toEqual(['K128', '0', 'B']);
    expect(hash(out.join(',') + JSON.stringify(r.state) + JSON.stringify(pity))).toBe(1940570165);
    const p = newProfile('stone-ref-p'); p.res.shards = 100000; p.rosterCap = 999;
    for (let i = 0; i < 6; i++) summon(p, 10);
    const prof = p.roster.map(k => `${k.uuid}:${k.classId}:${k.rarity}:${k.growth}:${JSON.stringify(k.rolls)}`).join(',') + JSON.stringify(p.rng) + JSON.stringify(p.pity);
    expect(hash(prof)).toBe(2426811366);
  });

  test('a stone always gives its family, uniformly over its classes; rarity follows the normal odds', () => {
    const fam = 'mechanical';
    const r = new Rng(seedState('fam-odds'));
    const pity: Pity = { sinceEpic: 0, sinceLegend: 0 };
    const pool = familyPool(fam);
    const byCls: Record<string, number> = {}, byRar = new Array(8).fill(0);
    const N = 20000;
    for (let i = 0; i < N; i++) {
      const s = summonOne(r, pity, 'x' + i, pool);
      expect(CLASSES[s.knight.classId].family).toBe(fam);
      byCls[s.knight.classId] = (byCls[s.knight.classId] ?? 0) + 1;
      byRar[s.rolled]++;
    }
    expect(Object.keys(byCls).sort()).toEqual([...pool].sort());
    for (const n of Object.values(byCls)) expect(Math.abs(n / N - 1 / pool.length)).toBeLessThan(0.012);
    // the rolled rarity (before pity) matches the published odds
    RARITY_ODDS.forEach((o, i) => expect(Math.abs((byRar[i] / N) * 100 - o)).toBeLessThan(Math.max(0.15, o * 0.06)));
  });

  test('stone summons share the pity counters with normal summons', () => {
    const p = newProfile('pity-share');
    p.res.shards = 0;
    p.stones = { holy: 5 };
    p.pity = { sinceEpic: 3, sinceLegend: PITY_LEGEND };
    const { res, got } = summonStone(p, 'holy');
    expect(res.ok).toBe(true);
    expect(got[0].knight.rarity).toBeGreaterThanOrEqual(4); // the 61st pull is Legendary+ even with a stone
    expect(CLASSES[got[0].knight.classId].family).toBe('holy');
    expect(p.pity).toEqual({ sinceEpic: 0, sinceLegend: 0 });
    expect(stonesOf(p, 'holy')).toBe(4);
    // counters advance exactly like a normal pull would on the same rng
    const q = newProfile('pity-share-2');
    q.stones = { dark: 40 };
    q.rosterCap = 999;
    const twin: Pity = { ...q.pity };
    const tr = new Rng(q.rng);
    for (let i = 0; i < 40; i++) {
      const before = q.uid;
      const s = summonStone(q, 'dark').got[0];
      const t = summonOne(tr, twin, `k${before.toString(36)}`, familyPool('dark'));
      expect(s.knight.rarity).toBe(t.knight.rarity);
      expect(q.pity).toEqual(twin);
    }
    // and the epic pity fires on a stone too
    q.pity = { sinceEpic: PITY_EPIC, sinceLegend: 0 };
    q.stones.dark = 1;
    expect(summonStone(q, 'dark').got[0].knight.rarity).toBeGreaterThanOrEqual(3);
  });

  test('blocks: no stone, unknown family, full barracks, mid-climb', () => {
    const p = newProfile('blocks');
    expect(summonStone(p, 'holy').res.ok).toBe(false);
    p.stones = { holy: 1 };
    expect(summonStone(p, 'nope').res.ok).toBe(false);
    p.rosterCap = p.roster.length;
    expect(summonStone(p, 'holy').res.ok).toBe(false);
    p.rosterCap = 20;
    startRun(p);
    expect(summonStone(p, 'holy').res.ok).toBe(false);
    expect(stonesOf(p, 'holy')).toBe(1);
  });
});

describe('family stones: sources', () => {
  test('first clear of a family trial stage 10 gives that family a stone, once', () => {
    const p = newProfile('trial10');
    const team = ['K001', 'K004', 'K001', 'K004', 'K001'].map(c => add(p, c, 100, 7));
    team.forEach((k, i) => setSheet(p, 'trialTeam', i, k.uuid));
    p.train.trials.martial = 9;
    expect(startTrial(p, 'martial', 10).ok).toBe(true);
    simulate(p.train.battle!.state);
    const rep = finishTraining(p)!;
    expect(rep.winner).toBe('A');
    expect(rep.stone).toBe('martial');
    expect(stonesOf(p, 'martial')).toBe(1);
    // a replay pays no stone
    p.train.tokens = 3;
    startTrial(p, 'martial', 10);
    simulate(p.train.battle!.state);
    const again = finishTraining(p)!;
    expect(again.winner).toBe('A');
    expect(again.stone).toBeUndefined();
    expect(totalStones(p)).toBe(1);
  });

  test('big-boss floors: the first clear gives one random stone (fixed by the save), later clears a small chance', () => {
    const p = newProfile('boss10');
    p.formation = [null, null, null, null, null];
    ['K003', 'K001', 'K021', 'K031', 'K042'].forEach((c, i) => { p.formation[i] = add(p, c, 100, 7).uuid; });
    startRun(p);
    p.run!.floor = 10;
    chooseNode(p, 0);
    simulate(p.run!.battle!.state);
    const rep = finishBattle(p);
    expect(rep.won && rep.firstClear).toBe(true);
    expect(rep.stone).toBeDefined();
    expect(stonesOf(p, rep.stone!)).toBe(1);
    expect(p.stoneGrants['boss:B_BRIAR_WARDEN']).toBe(rep.stone);
    // the same save gets the same family whether it is paid live or retroactively
    const twin = { seed: p.seed, stones: {}, stoneGrants: {} } as unknown as Profile;
    expect(bossFirstStone(twin, 'B_BRIAR_WARDEN')).toBe(rep.stone);
    // a mini-boss gives none
    expect(isBigBossKey('B_THORN_KNIGHT')).toBe(false);
    expect(isBigBossKey('B_GRAYFANG@20') && isBigBossKey('B_BRIAR_WARDEN@50') && !isBigBossKey('B_IRONHIDE@15')).toBe(true);
    // repeat clears: ~5% over many runs, never on the profile rng
    let hits = 0;
    const N = 20000;
    for (let i = 0; i < N; i++) if (bossRepeatStone(twin, `seed-${i}`, 10)) hits++;
    expect(Math.abs(hits / N - STONE_BOSS_REPEAT_CHANCE)).toBeLessThan(0.006);
  });

  test('a repeat big-boss clear goes through the chance roll, not the first-clear grant', () => {
    const p = newProfile('boss10-again');
    p.formation = [null, null, null, null, null];
    ['K003', 'K001', 'K021', 'K031', 'K042'].forEach((c, i) => { p.formation[i] = add(p, c, 100, 7).uuid; });
    p.stats.bossFirst = { B_BRIAR_WARDEN: true };
    migrateProfile(p); // the retroactive stone for it
    const t0 = totalStones(p);
    expect(t0).toBe(1);
    startRun(p);
    p.run!.floor = 10;
    chooseNode(p, 0);
    simulate(p.run!.battle!.state);
    const seed = p.run!.seed;
    const rep = finishBattle(p);
    expect(rep.firstClear).toBeUndefined();
    const expectHit = !!bossRepeatStone({ seed: '', stones: {}, stoneGrants: {} } as unknown as Profile, seed, 10);
    expect(!!rep.stone).toBe(expectHit);
    expect(totalStones(p)).toBe(t0 + (expectHit ? 1 : 0));
  });

  test('old saves: missing stones load as none; past clears pay retroactively, once', () => {
    const p = newProfile('old-save') as Partial<Profile> & Profile;
    delete (p as Partial<Profile>).stones;
    delete (p as Partial<Profile>).stoneGrants;
    p.train.trials = { martial: 10, holy: 7, dark: 10 };
    p.stats.bossFirst = { B_THORN_KNIGHT: true, B_BRIAR_WARDEN: true, 'B_IRONHIDE@15': true, 'B_GRAYFANG@20': true };
    const got = migrateProfile(p);
    expect(got).toHaveLength(4); // two trials + two big bosses
    expect(stonesOf(p, 'martial')).toBeGreaterThanOrEqual(1);
    expect(stonesOf(p, 'dark')).toBeGreaterThanOrEqual(1);
    expect(totalStones(p)).toBe(4);
    const snap = JSON.stringify([p.stones, p.stoneGrants]);
    expect(migrateProfile(p)).toEqual([]);
    expect(retroStones(p)).toEqual([]);
    expect(JSON.stringify([p.stones, p.stoneGrants])).toBe(snap);
    // a save with nothing cleared stays empty; junk counts are cleaned
    const q = newProfile('fresh');
    (q as unknown as { stones: unknown }).stones = { holy: '2', dark: -1, x: 'y' };
    expect(migrateProfile(q)).toEqual([]);
    expect(q.stones).toEqual({ holy: 2 });
  });
});

describe('family stones: exchange', () => {
  test(`${STONE_EXCHANGE_IN} stones of any mix -> 1 stone of a chosen family`, () => {
    const p = newProfile('swap');
    p.stones = { holy: 2, dark: 1, arcane: 1 };
    expect(exchangeBlock(p, ['holy', 'holy'], 'mechanical')).toMatch(/3/);
    expect(exchangeBlock(p, ['holy', 'holy', 'holy'], 'mechanical')).toMatch(/ไม่พอ/);
    expect(exchangeBlock(p, ['holy', 'dark', 'arcane'], 'holy')).toMatch(/ไม่ใช่ตระกูลเดียวกับ/);
    expect(exchangeBlock(p, ['holy', 'dark', 'arcane'], 'nope')).toBeDefined();
    const r = exchangeStones(p, ['holy', 'holy', 'dark'], 'mechanical');
    expect(r.ok).toBe(true);
    expect(p.stones).toEqual({ arcane: 1, mechanical: 1 });
    expect(totalStones(p)).toBe(2);
    expect(exchangeStones(p, ['arcane', 'mechanical', 'arcane'], 'dark').ok).toBe(false);
    expect(p.stones).toEqual({ arcane: 1, mechanical: 1 });
  });

  test('no exchange mid-climb', () => {
    const p = newProfile('swap-run');
    p.stones = { holy: 3 };
    startRun(p);
    expect(exchangeStones(p, ['holy', 'holy', 'holy'], 'dark').ok).toBe(false);
    expect(p.stones).toEqual({ holy: 3 });
  });
});
