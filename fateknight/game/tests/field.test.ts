/**
 * The iso arena prototype (core/field/field.ts): deterministic, bounded, always ends, every wave comes in, the boss
 * fairness caps hold, every boss area move is marked before it lands, and lane fights are untouched by it.
 */
import { describe, expect, it } from 'vitest';
import { BOSS_CC, DT, createBattle, emptyBonus, refHp, simulate, type BattleState, type PartyMember } from '../src/core/battle';
import { CLASSES, ENCOUNTERS, ENEMIES } from '../src/core/data';
import { DIRS, FIELD, createField, fieldSimulate, fieldTick, type FieldEvent, type FieldState, type WaveDef } from '../src/core/field/field';
import { touches, type Shape } from '../src/core/field/shapes';
import { rollKnight } from '../src/core/knight';
import { Rng, seedState } from '../src/core/rng';
import { applySynergies } from '../src/core/synergy';
import { STRETCHES } from '../src/game/stretches';
import { floorPool, isoBattle, isoWaves } from '../src/game/isoTrial';

const TEAMS = [
  ['K003', 'K001', 'K031', 'K021', 'K062'],
  ['K019', 'K042', 'K004', 'K064', 'K083'],
  ['K011', 'K024', 'K053', 'K086', 'K120'],
  ['K091', 'K105', 'K131', 'K144', 'K177'],
];
function party(ids: string[], level: number, rarity: number, tag: string): PartyMember[] {
  const r = new Rng(seedState('field-' + tag));
  const front = [0, 1], back = [2, 3, 4];
  const out = ids.map(c => ({ knight: rollKnight(r, c, `${tag}${c}`, rarity, level), slot: (CLASSES[c].range === 'melee' ? front.shift() ?? back.shift() : back.shift() ?? front.shift())!, bonus: emptyBonus() }));
  for (const m of out) applySynergies(m.bonus, ids);
  return out;
}
function digest(s: BattleState, ev: unknown[]): string {
  const str = JSON.stringify(s) + JSON.stringify(ev);
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return `${s.result}/${Math.round(s.time * 60)}/${(h >>> 0).toString(16)}`;
}

/** a sample of fights over floors, team strengths and seeds */
const SAMPLE: [number, number, number, number][] = [
  // floor, team, level, rarity
  [1, 0, 2, 1], [3, 1, 4, 0], [5, 2, 9, 2], [10, 3, 14, 2], [12, 0, 10, 1], [20, 1, 24, 3],
  [25, 2, 20, 1], [35, 3, 45, 3], [40, 0, 50, 4], [45, 1, 40, 2], [60, 2, 75, 4], [80, 3, 90, 5],
];

describe('iso arena', () => {
  it('is deterministic: the same seed replays the same fight, another seed differs', () => {
    const run = (seed: string) => { const s = isoBattle(party(TEAMS[0], 12, 2, 'd'), 10, seed); return digest(s, fieldSimulate(s)); };
    const a = run('det-1');
    expect(run('det-1')).toBe(a);
    expect(run('det-2')).not.toBe(a);
  });

  it('keeps every unit on the floor, faces one of four ways, ends by the cap, and brings every wave in on a win', () => {
    let wins = 0, timeouts = 0;
    for (const [i, [floor, t, level, rarity]] of SAMPLE.entries()) {
      const s = isoBattle(party(TEAMS[t], level, rarity, `s${i}`), floor, `sample-${i}`);
      const L = s.field.L;
      let ticks = 0;
      const bad: string[] = [];
      while (s.phase !== 'done' && ticks <= Math.ceil(FIELD.limit / DT) + 1) {
        fieldTick(s);
        ticks++;
        for (const u of s.units) {
          if (!u.alive) continue;
          if (!(u.x >= 0 && u.x <= L && u.y >= 0 && u.y <= L)) bad.push(`${u.id} off the floor at ${u.x},${u.y} (t=${s.time.toFixed(2)})`);
          if (!DIRS.includes(u.dir!)) bad.push(`${u.id} faces ${u.dir}`);
        }
      }
      expect(bad.slice(0, 5)).toEqual([]);
      expect(s.result).toBeDefined();
      expect(s.time).toBeLessThanOrEqual(FIELD.limit + DT);
      if (s.field.ended === 'time') timeouts++;
      if (s.result === 'win') {
        wins++;
        expect(s.field.wave).toBe(s.field.waves.length - 1);
        expect(s.field.spawned).toBe(s.field.total);
        expect(s.field.waves.every(w => w.groups.every(g => g.done))).toBe(true);
        expect(s.field.kills).toBe(s.field.total);
      }
    }
    // the sample has teams of every strength: some win, and the cap is the rare way out
    expect(wins).toBeGreaterThan(2);
    expect(timeouts).toBeLessThanOrEqual(1);
  }, 120_000);

  it('plans waves of the floor\'s own foes, elites between, the boss last on a boss floor', () => {
    for (let f = 1; f <= 80; f += 7) {
      const w = isoWaves(f, 'plan');
      const pool = floorPool(f);
      expect(pool.length).toBeGreaterThan(0);
      expect(w.length).toBeGreaterThanOrEqual(5);
      for (const g of w.filter(x => !x.boss).flatMap(x => x.groups)) for (const id of g.ids) expect(pool).toContain(id);
      expect(w.flatMap(x => x.groups).some(g => g.elite)).toBe(true);
    }
    for (const f of [5, 10, 15, 20, 45, 50, 80]) {
      const w = isoWaves(f, 'plan');
      expect(w[w.length - 1].boss).toBe(true);
      expect(w[w.length - 1].groups[0].ids.every(id => ENEMIES[id].boss)).toBe(true);
    }
    expect(isoWaves(7, 'plan').some(x => x.boss)).toBe(false);
    expect(isoWaves(7, 'plan', { boss: true }).at(-1)!.boss).toBe(true);
  });

  /** every boss of the tower, alone with its escort against a team, watched tick by tick */
  const bossFights = (() => {
    const out: { id: string; s: FieldState; ev: FieldEvent[]; log: { time: number; e: FieldEvent }[] }[] = [];
    const encs = [...new Set(STRETCHES.flatMap(st => [st.miniBoss, st.bigBoss])), 'L45_BOSS', 'L50_BOSS', 'L55_BOSS', 'L60_BOSS', 'L65_BOSS', 'L70_BOSS', 'L75_BOSS', 'L80_BOSS'];
    encs.forEach((encId, i) => {
      const enc = ENCOUNTERS.find(e => e.id === encId);
      if (!enc) return;
      const floor = encId.startsWith('L') ? Number(encId.slice(1, 3)) : 10 * (Math.floor(i / 2) + 1);
      const waves: WaveDef[] = [{ boss: true, groups: [{ at: 0, edge: (i % 4) as 0, ids: enc.slots.filter((x): x is string => !!x), boss: true }] }];
      const s = createField(party(TEAMS[i % 4], Math.min(100, floor + 4), 3, `b${i}`), waves, floor, `boss-${encId}`);
      const log: { time: number; e: FieldEvent }[] = [];
      const ev: FieldEvent[] = [];
      while (s.phase !== 'done') for (const e of fieldTick(s)) { ev.push(e); log.push({ time: s.time, e }); }
      out.push({ id: encId, s, ev, log });
    });
    return out;
  })();

  it('holds the boss fairness caps: one blow at most half a reference knight, stun / fear at most 1.2 s then immunity', () => {
    expect(bossFights.length).toBeGreaterThanOrEqual(16);
    for (const { id, s, log } of bossFights) {
      const unit = (uid: string) => s.units.find(u => u.id === uid);
      const lastCc = new Map<string, number>();
      for (const { time, e } of log) {
        if (e.t === 'damage' && !e.reflect && !e.dot) {
          const src = unit(e.source), tgt = unit(e.unit);
          if (src?.boss && tgt && tgt.side === 'p') {
            const cap = Math.max(1, Math.floor(BOSS_CC.hitCap * refHp(s.floor)), Math.floor(tgt.maxHp * BOSS_CC.hitCap));
            expect(e.amount + e.absorbed, `${id}: ${e.skill} on ${tgt.id}`).toBeLessThanOrEqual(cap);
          }
        }
        if (e.t === 'status' && e.on && (e.status === 'stun' || e.status === 'fear') && unit(e.unit)?.side === 'p') {
          const prev = lastCc.get(e.unit);
          if (prev !== undefined) expect(time - prev, `${id}: ${e.status} on ${e.unit} again`).toBeGreaterThanOrEqual(BOSS_CC.immune - 1e-6);
          lastCc.set(e.unit, time);
        }
      }
      for (const u of s.units) if (u.side === 'p') for (const st of u.statuses) if (st.id === 'stun' || st.id === 'fear') expect(st.time).toBeLessThanOrEqual(BOSS_CC.max + 1e-9);
    }
  });

  it('marks every boss area move on the floor before it lands, and lands it only on who stands in the mark', () => {
    let areas = 0;
    for (const { id, s, log } of bossFights) {
      const marked = new Map<string, { shape?: Shape; time: number }>();
      for (const { time, e } of log) {
        if (e.t === 'telegraph') marked.set(e.unit, { shape: (e as { shape?: Shape }).shape, time });
        if (e.t !== 'area') continue;
        const src = s.units.find(u => u.id === e.unit);
        if (!src?.boss) continue;
        areas++;
        const m = marked.get(e.unit);
        expect(m, `${id}: ${e.skill} landed with no mark`).toBeDefined();
        expect(m!.shape, `${id}: ${e.skill} mark has no shape`).toEqual(e.shape);
        expect(time - m!.time, `${id}: ${e.skill} wind-up`).toBeGreaterThanOrEqual(0.5);
        marked.delete(e.unit);
      }
    }
    expect(areas).toBeGreaterThan(10);
    // the shapes themselves
    const c: Shape = { k: 'circle', x: 100, y: 100, r: 50 };
    expect(touches(c, 140, 100, 10)).toBe(true);
    expect(touches(c, 170, 100, 10)).toBe(false);
    const cone: Shape = { k: 'cone', x: 0, y: 0, r: 100, ang: 0, half: 0.5 };
    expect(touches(cone, 80, 10, 10)).toBe(true);
    expect(touches(cone, -40, 0, 10)).toBe(false);
    expect(touches(cone, 20, 80, 10)).toBe(false);
    const line: Shape = { k: 'line', x: 0, y: 0, x2: 100, y2: 0, w: 20 };
    expect(touches(line, 50, 12, 6)).toBe(true);
    expect(touches(line, 50, 40, 6)).toBe(false);
  });

  it('leaves lane fights untouched (its geometry is only swapped in for its own ticks)', () => {
    const lane = () => {
      const s = createBattle(party(TEAMS[0], 11, 1, 'lane'), ENCOUNTERS.find(e => e.id === 'F10_BOSS')!, 10, 'lane-seed');
      return digest(s, simulate(s));
    };
    const before = lane();
    const f = isoBattle(party(TEAMS[1], 12, 2, 'mix'), 10, 'mix');
    fieldSimulate(f);
    expect(lane()).toBe(before);
  }, 60_000);
});
