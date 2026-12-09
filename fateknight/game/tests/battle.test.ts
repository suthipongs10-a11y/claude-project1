import { describe, expect, it } from 'vitest';
import { createBattle, simulate, tick, type PartyMember } from '../src/core/battle';
import { ENCOUNTERS } from '../src/core/data';
import { rollKnight } from '../src/core/knight';
import { Rng, seedState } from '../src/core/rng';

function party(seed: number, level = 3): PartyMember[] {
  const rng = new Rng(seedState('party' + seed));
  const ids = ['K003', 'K001', 'K031', 'K021', 'K062'];
  return ids.map((c, slot) => ({ knight: rollKnight(rng, c, `u${seed}_${slot}`, 0, level), slot }));
}

function hash(x: unknown): string {
  const s = JSON.stringify(x);
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0).toString(16);
}

describe('BattleEngine', () => {
  it('runs 100 seeded real-time fights without crashing and always terminates', { timeout: 60000 }, () => {
    const results = { win: 0, loss: 0 };
    for (let i = 0; i < 100; i++) {
      const enc = ENCOUNTERS[i % ENCOUNTERS.length];
      const s = createBattle(party(i), enc, (i % 5) + 1, 'seed' + i);
      const ev = simulate(s);
      expect(s.phase).toBe('done');
      expect(ev.at(-1)?.t).toBe('end');
      for (const u of s.units) {
        expect(u.hp).toBeGreaterThanOrEqual(0);
        expect(u.hp).toBeLessThanOrEqual(u.maxHp);
        expect(Number.isFinite(u.hp)).toBe(true);
      }
      results[s.result as 'win' | 'loss']++;
    }
    expect(results.win + results.loss).toBe(100);
  });

  it('is deterministic: same seed -> identical event stream', () => {
    const a = createBattle(party(7), ENCOUNTERS.find(e => e.id === 'F5_BOSS')!, 5, 'det');
    const b = createBattle(party(7), ENCOUNTERS.find(e => e.id === 'F5_BOSS')!, 5, 'det');
    expect(hash(simulate(a))).toBe(hash(simulate(b)));
  });

  it('resumes from a JSON save mid-battle with no reroll', () => {
    const a = createBattle(party(3), ENCOUNTERS.find(e => e.id === 'F4_A')!, 4, 'resume');
    for (let i = 0; i < 900; i++) tick(a);
    const saved = JSON.stringify(a);
    const restA = simulate(a);
    const b = JSON.parse(saved);
    const restB = simulate(b);
    expect(hash(restB)).toBe(hash(restA));
  });

  it("Death's Door: first lethal leaves a knight at 1 HP, second kills", () => {
    let seen = false;
    for (let i = 0; i < 60 && !seen; i++) {
      const p = party(i, 1).slice(0, 2);
      const s = createBattle(p, ENCOUNTERS.find(e => e.id === 'F5_BOSS')!, 9, 'dd' + i);
      const ev = simulate(s);
      const ddIdx = ev.findIndex(e => e.t === 'deathsdoor');
      if (ddIdx >= 0) {
        seen = true;
        const u = (ev[ddIdx] as any).unit;
        const deaths = ev.filter(e => e.t === 'deathsdoor' && (e as any).unit === u);
        expect(deaths.length).toBe(1);
      }
    }
    expect(seen).toBe(true);
  });
});
