/**
 * Follow-up tuning rules: the grieving twin and the mini-boss gimmicks that decide their fights.
 * Win rates themselves live in the opt-in harness: `npm run balance -- tower` / `gimmick`.
 */
import { describe, expect, it } from 'vitest';
import { createBattle, emptyBonus, tick, TWIN, type BattleEvent, type BattleState, type PartyMember } from '../src/core/battle';
import { ENCOUNTERS } from '../src/core/data';
import { rollKnight } from '../src/core/knight';
import { Rng, seedState } from '../src/core/rng';

const enc = (id: string) => ENCOUNTERS.find(e => e.id === id)!;
function team(ids: string[], seed: string, level: number, rarity = 2): PartyMember[] {
  const r = new Rng(seedState(seed));
  return ids.map((c, slot) => ({ knight: rollKnight(r, c, `u${slot}`, rarity, level), slot, bonus: emptyBonus() }));
}

describe('Moonshadow Twins: a twin left alone grieves', () => {
  it('each telegraphed move it makes alone adds to its rage, up to the cap', () => {
    const s: BattleState = createBattle(team(['K001', 'K021', 'K003'], 'grief', 35), enc('C5_BOSS'), 35, 'grief');
    const [a, b] = s.units.filter(u => u.boss);
    a.hp = 1;
    b.hp = b.maxHp * 10; b.maxHp *= 10; // keep the survivor standing for the whole test
    const atk = () => b.buffs?.find(x => x.id === 'atk')?.pct ?? 0;
    let died = false;
    const seen: number[] = [];
    for (let i = 0; i < 60 * 90 && s.phase !== 'done'; i++) {
      const ev: BattleEvent[] = tick(s);
      if (ev.some(e => e.t === 'death' && e.unit === a.id)) { died = true; expect(b.grief).toBe(true); seen.push(atk()); }
      if (died && ev.some(e => e.t === 'telegraph' && e.unit === b.id)) seen.push(atk());
    }
    expect(died).toBe(true);
    expect(seen[0]).toBeCloseTo(TWIN.atk, 5);
    // grows move by move, never past the cap
    expect(seen[1]).toBeCloseTo(Math.min(TWIN.max, TWIN.atk + TWIN.ramp), 5);
    for (let i = 1; i < seen.length; i++) expect(seen[i]).toBeGreaterThanOrEqual(seen[i - 1] - 1e-9);
    expect(seen.length).toBeGreaterThanOrEqual(3);
    expect(Math.max(...seen)).toBeLessThanOrEqual(TWIN.max + 1e-9);
    expect(seen[seen.length - 1]).toBeCloseTo(Math.min(TWIN.max, TWIN.atk + TWIN.ramp * (seen.length - 1)), 5);
  }, 30000);

  it('a twin whose pair still stands does not grieve', () => {
    const s = createBattle(team(['K001'], 'nogrief', 35), enc('C5_BOSS'), 35, 'nogrief');
    for (let i = 0; i < 60 * 20; i++) tick(s);
    for (const u of s.units.filter(x => x.boss && x.alive)) expect(u.grief).toBeFalsy();
  });
});
