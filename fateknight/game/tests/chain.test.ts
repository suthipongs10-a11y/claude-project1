/**
 * สู้ต่อเนื่อง (game/chain.ts + tower.ts chainMap / nodeBattle): a climb of one fight per floor whose foes are built +8%.
 * The normal climb must not move at all: tests/fixtures/tower_map_baseline.json was taken from the code BEFORE the mode existed.
 */
import { describe, expect, it } from 'vitest';
import baseline from './fixtures/tower_map_baseline.json';
import { arenaDay } from '../src/core/arena';
import { ENCOUNTERS } from '../src/core/data';
import { foeUnit } from '../src/core/battle';
import { checkBattle } from '../src/core/powerCheck';
import { CHAIN, CHAIN_STOP_TH, chainEnemyLine, chainLow, chainStop } from '../src/game/chain';
import { blockCheck, nodeCheck } from '../src/game/powerGate';
import { newProfile, type Profile } from '../src/game/profile';
import { stretchOf } from '../src/game/stretches';
import { sweepBlock, sweepBegin } from '../src/game/sweep';
import { CAMP_FLOOR, chooseNode, finishBattle, floorNodes, nodeBattle, retreat, startRun, TOP_FLOOR, type BattleReport } from '../src/game/tower';

const NOW = Date.UTC(2026, 11, 10, 8);
const DAY = arenaDay(NOW);
const SEEDS = ['cm1', 'cm2', 'cm3', 'cm4', 'cm5', 'cm6'];
const BASES = [0, 10, 20, 30];

/** a fresh save that may start any block */
const save = (seed: string): Profile => { const p = newProfile(seed); p.stats.highestFloor = 100; return p; };

/** the open fight is won by force (as game/tests/farm.test.ts does) and settled */
function win(p: Profile): BattleReport {
  const s = p.run!.battle!.state;
  for (const u of s.units) if (u.side === 'e') { u.alive = false; u.hp = 0; }
  s.result = 'win'; s.phase = 'done';
  return finishBattle(p, { now: NOW });
}

describe('a normal climb is exactly what it was', () => {
  it('same map, run seed, RNG state, run count, party and foe stats as before the mode (fixture from the old code)', () => {
    for (const seed of SEEDS) for (const base of BASES) {
      const p = save(seed);
      const e = startRun(p, base);
      const run = p.run!;
      const b = nodeBattle(p, run, floorNodes(run)[0]);
      const want = (baseline as Record<string, any>)[`${seed}@${base}`];
      expect(e).toBe(want.e);
      expect(run.seed).toBe(want.seed);
      expect(run.map).toEqual(want.map);
      expect(p.rng).toEqual(want.rng);
      expect(p.stats.runs).toBe(want.runs);
      expect(run.members).toEqual(want.members);
      expect(b.units.map(u => [u.id, u.maxHp, u.patk, u.matk])).toEqual(want.hp);
      expect('chain' in run).toBe(false); // an optional field: a normal run does not even carry it
    }
  });
  it('startRun(p, base, false) is the same as startRun(p, base)', () => {
    const a = save('cm1'), b = save('cm1');
    startRun(a, 10); startRun(b, 10, false);
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });
});

describe('chain map', () => {
  it('10 floors, one fight node each, mini-boss on 5, big boss on 10, no shop / event / rest / elite / recovery', () => {
    for (const seed of SEEDS) for (const base of BASES) {
      const p = save(seed);
      expect(startRun(p, base, true)).toBeUndefined();
      const run = p.run!;
      const st = stretchOf(base + 1);
      expect(run.chain).toBe(true);
      expect(run.floor).toBe(base + 1);
      expect(run.map).toHaveLength(10);
      run.map.forEach((nodes, i) => {
        const l = i + 1;
        expect(nodes).toHaveLength(1);
        const n = nodes[0];
        if (l === CAMP_FLOOR) expect(n).toEqual({ kind: 'boss', enc: st.miniBoss });
        else if (l === TOP_FLOOR) expect(n).toEqual({ kind: 'boss', enc: st.bigBoss });
        else { expect(n.kind).toBe('battle'); expect(st.enc[l]).toContain(n.enc); } // floors 4 and 9 use their own battle encounter
        expect(n.event).toBeUndefined();
      });
      for (const k of ['shop', 'event', 'rest', 'elite', 'recovery']) expect(run.map.flat().some(n => n.kind === k)).toBe(false);
    }
  });
  it('a recovery cache of a fallen knight adds no node to a chain map', () => {
    const p = save('cm2');
    p.caches.push({ id: 'c1', floor: 3, owner: 'x', items: [], runsLeft: 3 });
    startRun(p, 0, true);
    expect(p.run!.map.flat().filter(n => n.kind === 'recovery')).toHaveLength(0);
    const q = save('cm2');
    q.caches.push({ id: 'c1', floor: 3, owner: 'x', items: [], runsLeft: 3 });
    startRun(q, 0);
    expect(q.run!.map.flat().filter(n => n.kind === 'recovery')).toHaveLength(1); // the normal map still has it
  });
  it('the same checks as a normal start: one climb at a time, the block must be open', () => {
    const p = save('cm3');
    expect(startRun(p, 0, true)).toBeUndefined();
    expect(startRun(p, 0, true)).toBe('กำลังปีนหอคอยอยู่');
    const q = newProfile('cm3');
    expect(startRun(q, 10, true)).toContain('ต้องชนะบอสชั้น 10');
    expect(startRun(q, 5, true)).toBe('ชั้นเริ่มต้นไม่ถูกต้อง');
  });
  it('a whole chain climb: every floor in turn, the camp after floor 5, cleared on floor 10', () => {
    const p = save('cm4');
    startRun(p, 0, true);
    const run = p.run!;
    for (let f = 1; f <= 10; f++) {
      expect(run.floor).toBe(f);
      expect(floorNodes(run)).toHaveLength(1);
      expect(chooseNode(p, 0)).toBeUndefined();
      expect(run.battle!.floor).toBe(f);
      const rep = win(p);
      expect(rep.won).toBe(true);
      if (f === 5) { expect(rep.camp).toBe(true); expect(run.camp).toBe(true); } else expect(rep.camp).toBeUndefined();
      if (f === 10) { expect(rep.runOver).toBe('cleared'); expect(run.done).toBe('cleared'); } else expect(rep.runOver).toBeUndefined();
    }
    expect(p.stats.clears).toBe(1);
  });
  it('retreat at the camp after floor 5 is free and banks the loot', () => {
    const p = save('cm5');
    startRun(p, 0, true);
    for (let f = 1; f <= 5; f++) { chooseNode(p, 0); win(p); }
    const gold = p.run!.loot.gold;
    expect(gold).toBeGreaterThan(0);
    const before = p.res.gold;
    retreat(p, false);
    expect(p.run!.done).toBe('retreated');
    expect(p.res.gold).toBe(before + gold);
  });
});

describe('enemy strength: exactly +8%, only in a chain run', () => {
  /** the same node fought by the same team as a normal run and as a chain run */
  function pair(seed: string, floor: number, enc: string, kind: 'battle' | 'boss') {
    const p = save(seed);
    startRun(p, 0);
    const run = p.run!;
    run.floor = floor;
    const normal = nodeBattle(p, run, { kind, enc });
    const chainRun = { ...run, chain: true };
    const chain = nodeBattle(p, chainRun, { kind, enc });
    return { normal, chain };
  }
  const cases: [number, string, 'battle' | 'boss'][] = [[1, 'F1_A', 'battle'], [4, 'F4_A', 'battle'], [5, 'F5_BOSS', 'boss'], [9, 'F9_A', 'battle'], [10, 'F10_BOSS', 'boss'], [37, 'F10_BOSS', 'boss']];
  it('every enemy (bosses included) has max HP, current HP, attack and magic attack x1.08, rounded; nothing else moves', () => {
    expect(CHAIN.enemy).toBe(0.08);
    for (const [floor, enc, kind] of cases) {
      const { normal, chain } = pair('sc' + floor, floor, enc, kind);
      expect(chain.units.length).toBe(normal.units.length);
      normal.units.forEach((a, i) => {
        const b = chain.units[i];
        if (a.side === 'e') {
          expect(b.maxHp).toBe(Math.round(a.maxHp * 1.08));
          expect(b.hp).toBe(Math.round(a.hp * 1.08));
          expect(b.patk).toBe(Math.round(a.patk * 1.08));
          expect(b.matk).toBe(Math.round(a.matk * 1.08));
          expect(b.hp).toBe(b.maxHp);
          expect(b.maxHp).toBeGreaterThan(a.maxHp);
          const { maxHp: _m, hp: _h, patk: _p, matk: _q, ...restA } = a;
          const { maxHp: _m2, hp: _h2, patk: _p2, matk: _q2, ...restB } = b;
          expect(restB).toEqual(restA); // armour, resist, speed, skills, pattern ... are as they were
        } else expect(b).toEqual(a); // the party is untouched
      });
      expect(chain.rng).toEqual(normal.rng);
    }
    const bosses = pair('scb', 10, 'F10_BOSS', 'boss');
    expect(bosses.chain.units.some(u => u.side === 'e' && u.boss)).toBe(true);
  });
  it('a normal run builds the very foes foeUnit gives (no scaling at all)', () => {
    const { normal } = pair('plain', 4, 'F4_A', 'battle');
    const enc = ENCOUNTERS.find(e => e.id === 'F4_A')!;
    enc.slots.forEach((eid, slot) => {
      if (!eid) return;
      const raw = foeUnit(eid, slot, 4);
      const u = normal.units.find(x => x.id === raw.id)!;
      expect([u.maxHp, u.hp, u.patk, u.matk]).toEqual([raw.maxHp, raw.hp, raw.patk, raw.matk]);
    });
  });
  it('the flag decides: the profile and a run started normally never scale', () => {
    const p = save('flag');
    startRun(p, 0);
    chooseNode(p, 0);
    const u = p.run!.battle!.state.units.find(x => x.side === 'e')!;
    const q = save('flag');
    startRun(q, 0, true);
    chooseNode(q, 0);
    const v = q.run!.battle!.state.units.find(x => x.side === 'e')!;
    expect(v.maxHp).toBeGreaterThan(u.maxHp);
  });
});

describe('rewards, farm counter and rules are the normal ones', () => {
  /** the node of `floor` fought and won, in a normal run (floor reached by hand) or in a chain run */
  function fought(seed: string, floor: number, chain: boolean, n?: number) {
    const p = save(seed);
    p.stats.highestFloor = 8;
    if (n !== undefined) p.farm = { day: DAY, n };
    startRun(p, 0, chain);
    p.run!.floor = floor;
    chooseNode(p, 0);
    p.rng = [11, 22, 33, 44]; // the same dice for both (the map draws moved the profile's RNG)
    const rep = win(p);
    return { p, rep };
  }
  it.each([[1], [2], [3], [5]])('floor %i: loot, items, EXP, tokens, writs, farm counter and the run log match a normal fight', floor => {
    for (const n of [undefined, 30, 60, 100]) {
      const a = fought('rw', floor, false, n), b = fought('rw', floor, true, n);
      expect(b.rep).toEqual(a.rep);
      expect(b.p.farm).toEqual(a.p.farm);
      expect(b.p.run!.loot).toEqual(a.p.run!.loot);
      expect(b.p.stats.highestFloor).toBe(a.p.stats.highestFloor);
      expect(b.p.rng).toEqual(a.p.rng);
      expect(b.p.roster.map(k => [k.xp, k.level])).toEqual(a.p.roster.map(k => [k.xp, k.level]));
    }
  });
  it('a repeat fight in a chain run counts toward the daily limiter and pays less past 30', () => {
    const { p, rep } = fought('lim', 2, true, 30);
    expect(rep.farm).toMatchObject({ loot: 0.5, exp: 1, k: 31 });
    expect(p.farm).toMatchObject({ day: DAY, n: 31 });
  });
  it('a boss pays in full and is not counted, as always', () => {
    const { p, rep } = fought('bos', 5, true, 40);
    expect(rep.farm).toBeUndefined();
    expect(p.farm).toMatchObject({ day: DAY, n: 40 });
  });
  it('a fight lost ends the climb as wiped (permadeath rules are the normal finishBattle)', () => {
    const p = save('lost');
    startRun(p, 0, true);
    chooseNode(p, 0);
    const s = p.run!.battle!.state;
    for (const u of s.units) if (u.side === 'p') { u.alive = false; u.hp = 0; }
    s.result = 'loss'; s.phase = 'done';
    const rep = finishBattle(p, { now: NOW });
    expect(rep.runOver).toBe('wiped');
    expect(p.run!.done).toBe('wiped');
  });
});

describe('risk bars include the stronger foes', () => {
  it('every fight of the block is at least as risky, and the chain block is riskier overall (lower ratio)', () => {
    for (const seed of ['rk1', 'rk2', 'rk3']) for (const base of [0, 10]) {
      const p = save(seed);
      const normal = blockCheck(p, base), chain = blockCheck(p, base, true);
      expect(normal.fights.length).toBeGreaterThan(0);
      for (const f of normal.fights) {
        const c = chain.fights.find(x => x.floor === f.floor && x.enc === f.enc)!;
        expect(c).toBeDefined();
        expect(c.check.ratio).toBeLessThan(f.check.ratio);
        expect(c.check.need).toBeGreaterThan(f.check.need);
        expect(c.check.team).toBe(f.check.team);
      }
      expect(chain.worst!.check.ratio).toBeLessThan(normal.worst!.check.ratio);
      expect(chain.first!.check.ratio).toBeLessThan(normal.first!.check.ratio);
      // floors 4 and 9 are fights in a chain climb
      expect(chain.fights.some(f => f.floor === base + 4)).toBe(true);
      expect(chain.fights.some(f => f.floor === base + 9)).toBe(true);
      expect(normal.fights.some(f => f.floor === base + 4)).toBe(false);
    }
  });
  it('the gate numbers are the numbers of the fight the run then builds (bar before the fight = bar of nodeBattle)', () => {
    const p = save('rk4');
    const first = blockCheck(p, 0, true).first!;
    startRun(p, 0, true);
    const real = nodeCheck(p, 0)!;
    expect(real.team).toBe(first.check.team);
    // the gate takes the team at full HP, floor 1 may roll either encounter: compare with the same encounter
    const run = p.run!;
    const same = checkBattle(nodeBattle(p, run, { kind: 'battle', enc: first.enc }));
    expect(same.need).toBe(first.check.need);
    expect(same.ratio).toBe(first.check.ratio);
  });
});

describe('the confirm dialog line', () => {
  it('names the percentage, built from the constant', () => {
    expect(chainEnemyLine()).toContain(`+${CHAIN.enemy * 100}%`);
    expect(chainEnemyLine()).toBe('ศัตรูในโหมดนี้แข็งแกร่งกว่าปกติเล็กน้อย (HP และพลังโจมตี +8%)');
  });
});

describe('when the chain stops and asks', () => {
  const run = (hp: number, dd = false, fallen = false) => ({ done: undefined, members: [{ uuid: 'a', slot: 0, hp, maxHp: 100, ddUsed: dd, fallen }, { uuid: 'b', slot: 1, hp: 100, maxHp: 100, ddUsed: false, fallen: false }] }) as never;
  const rep = (o: Partial<BattleReport> = {}): BattleReport => ({ won: true, loot: {} as never, items: [], exp: 0, levelUps: [], fallen: [], ...o });
  it('a plain win with a healthy team goes on by itself', () => {
    expect(chainStop(run(100), rep())).toBeUndefined();
    expect(chainStop(run(30), rep())).toBeUndefined(); // 30% is not under 30%
  });
  it('a knight fell, someone under 30% or at Death\'s Door, the camp, the end', () => {
    expect(chainStop(run(100), rep({ fallen: [{ name: 'x', legacy: 1 }] }))).toBe('fallen');
    expect(chainStop(run(29), rep())).toBe('low');
    expect(chainStop(run(100, true), rep())).toBe('low');
    expect(chainLow(run(5, false, true))).toBe(false); // a fallen member is not "living"
    expect(chainStop(run(100), rep({ camp: true }))).toBe('camp');
    expect(chainStop(run(100), rep({ runOver: 'cleared' }))).toBe('over');
    expect(chainStop(run(100), rep({ won: false, runOver: 'wiped' }))).toBe('over');
    for (const k of ['over', 'fallen', 'camp', 'low', 'risk'] as const) expect(CHAIN_STOP_TH[k]).toBeTruthy();
  });
});

describe('sweep leaves a chain climb alone', () => {
  it('refuses to start while a chain climb is open and never starts one itself', () => {
    const p = save('sw');
    startRun(p, 0, true);
    expect(sweepBlock(p, 0, NOW)).toContain('กำลังปีนหอคอยอยู่');
    expect(sweepBegin(p, 0, NOW).ok).toBe(false);
    expect(p.run!.chain).toBe(true);
  });
});
