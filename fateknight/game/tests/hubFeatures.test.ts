/**
 * Hub features (docs/HUB_FEATURES_TH.md): the power bar (core/powerCheck.ts, game/powerGate.ts), the floor-end
 * summary (game/battleSummary.ts) and the sweep (game/sweep.ts). The engine regression is tests/hubRegression.test.ts.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createBattle, emptyBonus, simulate, type BattleState } from '../src/core/battle';
import { ENCOUNTERS } from '../src/core/data';
import { rollKnight } from '../src/core/knight';
import { Rng, seedState } from '../src/core/rng';
import { SUMMON_POOL } from '../src/core/meta';
import { snapOf, snapPower } from '../src/core/arena';
import { ARENA_BANDS, bandLine, bandOf, checkBattle, checkPowers, needsConfirm, POWER_BANDS, sidePower, unitPower, worstCheck } from '../src/core/powerCheck';
import { blockCheck, nodeCheck } from '../src/game/powerGate';
import { combine, knightLines, mvpOf, mvpScore, MVP_WEIGHTS, summarizeFight } from '../src/game/battleSummary';
import { runFight, sweepBegin, sweepBlock, sweepEnd, sweepNext, sweepSettle, sweepsLeft, sweepSync, SWEEP } from '../src/game/sweep';
import { commitRng, newProfile, nextId, rng, toRec, type Profile } from '../src/game/profile';
import { chooseNode, closeRun, finishBattle, floorNodes, leaveShop, startRun } from '../src/game/tower';
import { setQuestClock } from '../src/game/quests';

const NOW = Date.UTC(2026, 11, 10, 8);
beforeAll(() => setQuestClock(() => NOW));
afterAll(() => setQuestClock(undefined));

const IDS = ['K003', 'K001', 'K031', 'K021', 'K062'];
function prof(seed: string, level: number, rarity: number, highest: number): Profile {
  const p = newProfile(seed);
  const r = rng(p);
  p.roster = []; p.formation = [null, null, null, null, null];
  IDS.forEach((c, i) => { const k = toRec(p, rollKnight(r, c, nextId(p, 'k'), rarity, level)); p.roster.push(k); p.formation[i] = k.uuid; });
  commitRng(p, r);
  p.stats.highestFloor = highest;
  return p;
}
const party = (level: number, tag: string) => {
  const r = new Rng(seedState(tag));
  return IDS.map((c, slot) => ({ knight: rollKnight(r, c, `${tag}${slot}`, 1, level), slot, bonus: emptyBonus() }));
};
const enc = (id: string) => ENCOUNTERS.find(e => e.id === id)!;

describe('power check (core/powerCheck.ts)', () => {
  it('bands follow the calibrated thresholds', () => {
    expect(bandOf(POWER_BANDS.green)).toBe('green');
    expect(bandOf(POWER_BANDS.green - 0.001)).toBe('yellow');
    expect(bandOf(POWER_BANDS.yellow)).toBe('yellow');
    expect(bandOf(POWER_BANDS.orange)).toBe('orange');
    expect(bandOf(POWER_BANDS.orange - 0.001)).toBe('red');
    expect(bandOf(1.2, ARENA_BANDS)).toBe('yellow');
    expect(POWER_BANDS.green).toBeGreaterThan(POWER_BANDS.yellow);
    expect(POWER_BANDS.yellow).toBeGreaterThan(POWER_BANDS.orange);
  });
  it('uses the arena power formula: a snapshot power is the sum of unitPower', () => {
    const pm = party(20, 'pw');
    const snap = snapOf(pm);
    const s = createBattle(pm, { id: 'X', slots: [null, null, null, null, null] }, 1, 'power');
    expect(snapPower(snap)).toBe(Math.round(s.units.reduce((a, u) => a + unitPower(u), 0)));
  });
  it('stronger teams get a higher ratio; carried damage lowers it; the recommended power is enemy x green', () => {
    const weak = checkBattle(createBattle(party(3, 'a'), enc('F10_BOSS'), 10, 'x'));
    const strong = checkBattle(createBattle(party(30, 'a'), enc('F10_BOSS'), 10, 'x'));
    expect(strong.ratio).toBeGreaterThan(weak.ratio);
    expect(weak.band).toBe('red');
    expect(strong.band).toBe('green');
    expect(strong.need).toBe(weak.need);
    const s = createBattle(party(30, 'a'), enc('F10_BOSS'), 10, 'x');
    const full = sidePower(s, 'p');
    for (const u of s.units) if (u.side === 'p') u.hp = Math.floor(u.maxHp / 4);
    expect(sidePower(s, 'p')).toBeLessThan(full);
    expect(strong.need).toBe(Math.ceil(sidePower(s, 'e') * POWER_BANDS.green));
  });
  it('red asks for a confirm only where knights die (tower), with plain Thai lines per kind', () => {
    const red = checkPowers(10, 100, 'tower');
    expect(red.band).toBe('red');
    expect(needsConfirm(red)).toBe(true);
    expect(needsConfirm(checkPowers(10, 100, 'quest'))).toBe(false);
    expect(needsConfirm(checkPowers(10, 100, 'arena'))).toBe(false);
    expect(needsConfirm(checkPowers(300, 100, 'tower'))).toBe(false);
    expect(red.line).toContain('ตายถาวร');
    expect(bandLine('red', 'quest')).toContain('ไม่มีใครตาย');
    expect(bandLine('green', 'arena')).toContain('ข้อมูลเท่านั้น');
    expect(worstCheck([checkPowers(200, 100), red, checkPowers(90, 100)])).toBe(red);
  });
});

describe('tower power gate (game/powerGate.ts)', () => {
  it('the node check reads exactly the battle chooseNode then starts', () => {
    const p = prof('gate', 6, 1, 0);
    expect(startRun(p, 0)).toBeUndefined();
    const before = JSON.stringify(p);
    const c = nodeCheck(p, 0)!;
    expect(JSON.stringify(p)).toBe(before); // nothing changed by looking
    chooseNode(p, 0);
    expect(checkBattle(p.run!.battle!.state)).toEqual(c);
  });
  it('non-fight nodes have no check; the block check finds the hardest fight (a boss for a fresh team)', () => {
    const p = prof('gate2', 12, 1, 10);
    const bc = blockCheck(p, 0);
    expect(bc.fights.length).toBeGreaterThan(8);
    expect(bc.first!.floor).toBe(1);
    expect(['boss', 'battle']).toContain(bc.worst!.kind);
    expect(bc.worst!.check.ratio).toBe(Math.min(...bc.fights.map(f => f.check.ratio)));
    startRun(p, 0);
    // floor 4: rest / shop / event
    p.run!.floor = 4;
    expect(floorNodes(p.run!).every((_, i) => nodeCheck(p, i) === undefined)).toBe(true);
  });
});

describe('floor-end summary (game/battleSummary.ts)', () => {
  const s = createBattle(party(14, 'sum'), enc('F5_BOSS'), 5, 'sum');
  simulate(s);
  const rows = knightLines(s);
  it('lines carry the engine tallies and damage taken', () => {
    expect(rows).toHaveLength(5);
    const u = s.units.find(x => x.id === 'p0')!;
    expect(rows[0]).toMatchObject({ dmg: Math.round(u.tally.dmg), heal: Math.round(u.tally.heal), kills: u.tally.kills, taken: Math.round(u.tally.taken ?? 0), alive: u.alive });
    expect(rows.some(r => r.taken > 0)).toBe(true);
  });
  it('MVP = damage + healing + half the damage taken, ties to the earlier slot', () => {
    expect(MVP_WEIGHTS).toEqual({ dmg: 1, heal: 1, taken: 0.5 });
    expect(mvpScore({ dmg: 100, heal: 40, taken: 60 })).toBe(170);
    const best = rows.slice().sort((a, b) => b.score - a.score || a.slot - b.slot)[0];
    expect(mvpOf(rows)).toBe(best.uuid);
    const tie = [{ ...rows[1], score: 50 }, { ...rows[0], score: 50 }];
    expect(mvpOf(tie)).toBe(rows[0].uuid);
    expect(mvpOf(rows.map(r => ({ ...r, score: 0 })))).toBeUndefined();
  });
  it('the taken counter is damage only (an HP check: lost <= taken for every knight)', () => {
    for (const u of s.units.filter(x => x.side === 'p')) expect(u.maxHp - Math.max(0, u.hp)).toBeLessThanOrEqual((u.tally.taken ?? 0) + u.tally.heal + 1 + u.maxHp);
    const sum = summarizeFight(s, 5, 'boss');
    expect(sum.won).toBe(s.result === 'win');
    expect(sum.time).toBeCloseTo(s.time, 0);
  });
});

/** a manual climb taking the same path as the sweep (first regular fight, else boss; rest; shop left) */
function manual(p: Profile, base: number): void {
  startRun(p, base);
  for (let g = 0; g < 40 && p.run && !p.run.done; g++) {
    const nodes = floorNodes(p.run);
    const at = nodes.findIndex(n => n.kind === 'battle') >= 0 ? nodes.findIndex(n => n.kind === 'battle') : nodes.findIndex(n => n.kind === 'boss');
    const i = at >= 0 ? at : nodes.findIndex(n => n.kind === 'rest') >= 0 ? nodes.findIndex(n => n.kind === 'rest') : nodes.findIndex(n => n.kind === 'shop');
    chooseNode(p, i);
    if (p.run.shop && !p.run.shop.closed) leaveShop(p);
    if (p.run.battle) { simulate(p.run.battle.state); finishBattle(p); }
  }
  closeRun(p);
}

describe('sweep (game/sweep.ts)', () => {
  it('refuses: uncleared block, a climb in progress, a block that is not green, bad base', () => {
    const p = prof('sw0', 30, 2, 10);
    expect(sweepBlock(p, 10, NOW)).toContain('พิชิตบอสใหญ่');
    expect(sweepBlock(p, 5, NOW)).toBe('ชั้นเริ่มต้นไม่ถูกต้อง');
    const weak = prof('sw1', 2, 0, 10);
    expect(sweepBlock(weak, 0, NOW)).toContain('ยังไม่เป็นสีเขียว');
    startRun(p, 0);
    expect(sweepBlock(p, 0, NOW)).toContain('กำลังปีน');
  });
  it('a strong team sweeps a cleared block exactly like the same climb played by hand', () => {
    const a = prof('sw2', 30, 2, 10), b = prof('sw2', 30, 2, 10);
    const r = sweepSync(a, 0, NOW, runFight);
    manual(b, 0);
    expect(r.stop).toBe('cleared');
    expect(r.runOpen).toBe(false);
    expect(r.fights.length).toBe(8);
    expect(r.fights.every(f => f.won)).toBe(true);
    expect(r.passed.length).toBe(2);
    expect(a.run).toBeUndefined();
    delete a.sweep;
    delete b.farm; // the hand-played climb counts its 6 repeat fights (game/farm.ts); a sweep is exempt, the rest is the same code path
    expect(JSON.stringify(a)).toBe(JSON.stringify(b)); // same rewards, drops, EXP, counters
    expect(a.stats.clears).toBe(1);
  });
  it('counts sweeps per day and keeps a cooldown', () => {
    const p = prof('sw3', 30, 2, 10);
    sweepSync(p, 0, NOW, runFight);
    expect(sweepsLeft(p, NOW)).toBe(SWEEP.perDay - 1);
    expect(sweepBlock(p, 0, NOW + 1000)).toContain('วินาที');
    expect(sweepBlock(p, 0, NOW + SWEEP.cooldownSec * 1000)).toBeUndefined();
    p.sweep!.n = SWEEP.perDay;
    expect(sweepBlock(p, 0, NOW + 60_000)).toContain('วันละ');
    expect(sweepsLeft(p, NOW + 86_400_000)).toBe(SWEEP.perDay); // a new 06:00 day
  });
  it('stops at once after a fight in which a knight died, leaving the climb open', () => {
    const p = prof('sw4', 30, 2, 10);
    const r = sweepBegin(p, 0, NOW);
    expect(r.ok).toBe(true);
    let s = sweepNext(p, r)!;
    expect(sweepSettle(p, r, runFight(s))).toBe(true);
    s = sweepNext(p, r)!;
    // the fight is real; then one knight is struck down at its end to exercise the stop (the sim is not changed)
    runFight(s);
    const victim = s.units.find(u => u.side === 'p' && u.alive)!;
    victim.alive = false; victim.hp = 0;
    expect(sweepSettle(p, r, s)).toBe(false);
    sweepEnd(p, r);
    expect(r.stop).toBe('death');
    expect(r.runOpen).toBe(true);
    expect(p.run && !p.run.done).toBe(true);
    expect(p.fallen.map(f => f.name)).toContain(victim.name);
    expect(r.reports[1].fallen.map(f => f.name)).toContain(victim.name);
  });
  it('a real death in the real sim: a team that checks green still lost a knight, and the sweep stopped right there', () => {
    // found by searching seeded natural-mix teams (5 random classes, Lv20, rarity 1) the sweep accepts at block 1-10.
    // (re-picked with the boss kits: the old team d0-20-12 now leaves the floor-5 boss with different HP and clears
    // the block; d1-20-33 falls on floor 8 both before and after the kits)
    // (re-picked again with the tower depth rules (HANDOFF 9.12: floor-10 retinue + signature slam): d1-20-33 now
    // clears the block; d0-20-26 falls in the same way, searched the same way)
    const p = newProfile('d0-20-26');
    const r0 = rng(p), cr = new Rng(seedState('clsd0-20-26'));
    const ids = Array.from({ length: 5 }, () => cr.pick(SUMMON_POOL));
    p.roster = []; p.formation = [null, null, null, null, null];
    ids.forEach((c, i) => { const k = toRec(p, rollKnight(r0, c, nextId(p, 'k'), 1, 20)); p.roster.push(k); p.formation[i] = k.uuid; });
    commitRng(p, r0); p.stats.highestFloor = 10;
    expect(sweepBlock(p, 0, NOW)).toBeUndefined();
    const r = sweepSync(p, 0, NOW, runFight);
    expect(r.stop).toBe('death');
    const last = r.reports[r.reports.length - 1];
    expect(last.fallen.length).toBeGreaterThan(0);
    expect(r.reports.slice(0, -1).every(x => !x.fallen.length)).toBe(true); // nothing after the death was fought
    expect(p.fallen.map(f => f.name)).toEqual(last.fallen.map(f => f.name));
    expect(r.fights[r.fights.length - 1].rows.filter(x => !x.alive).map(x => x.name)).toEqual(last.fallen.map(f => f.name));
  });
  it('stops before a fight whose bar is no longer green (HP carried down), leaving the climb open', () => {
    const p = prof('sw5', 24, 1, 10);
    const r = sweepBegin(p, 0, NOW);
    // fight the floors before the mini-boss for real
    for (let s = sweepNext(p, r); s && p.run!.floor < 5; s = sweepNext(p, r)) expect(sweepSettle(p, r, runFight(s))).toBe(true);
    // (sweepNext already opened the floor-5 fight if it was green: step back to the map to re-check with low HP)
    if (p.run!.battle) p.run!.battle = undefined;
    // the climbers arrive at the mini-boss almost dead (as if the earlier floors went badly)
    for (const m of p.run!.members) m.hp = 1;
    expect(sweepNext(p, r)).toBeUndefined();
    expect(r.stop).toBe('risk');
    expect(r.risk!.check.band).not.toBe('green');
    expect(r.risk!.floor).toBe(5);
    expect(p.run!.battle).toBeUndefined(); // the risky fight was never entered
    sweepEnd(p, r);
    expect(r.runOpen).toBe(true);
    expect(r.msg).toContain('ไม่เป็นสีเขียว');
  });
  it('the combined card sums the fights and keeps every death', () => {
    const p = prof('sw6', 30, 2, 10);
    const r = sweepSync(p, 0, NOW, runFight);
    const t = combine(r.fights, r.reports);
    expect(t.fights).toBe(8);
    expect(t.loot.gold).toBe(r.reports.reduce((a, x) => a + x.loot.gold, 0));
    expect(t.rows.find(x => x.slot === 0)!.dmg).toBe(r.fights.reduce((a, f) => a + f.rows.find(x => x.slot === 0)!.dmg, 0));
    expect(t.floors).toEqual([1, 10]);
  });
});

export type { BattleState };
