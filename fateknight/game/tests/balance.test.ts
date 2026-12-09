/**
 * Boss break rules (BREAK in core/battle.ts) and a few cheap guards on the balance pass.
 * The full measurements live in the opt-in harness: `npm run balance -- all`.
 */
import { describe, expect, it } from 'vitest';
import { applySkillNow, BREAK, createBattle, emptyBonus, simulate, tick, type BattleState, type PartyMember } from '../src/core/battle';
import { ENCOUNTERS } from '../src/core/data';
import { applyAwakening } from '../src/core/awakening';
import { rollKnight, type KnightInstance } from '../src/core/knight';
import { Rng, seedState } from '../src/core/rng';
import { createSpar, sparWinner } from '../src/core/spar';
import { applySynergies } from '../src/core/synergy';

const enc = (id: string) => ENCOUNTERS.find(e => e.id === id)!;
const REF = ['K003', 'K001', 'K031', 'K021', 'K062'];

function team(ids: string[], seed: string, level: number, rarity = 2, stars = 0, flat = false): PartyMember[] {
  const r = new Rng(seedState(seed));
  const out = ids.map((c, slot) => {
    const k: KnightInstance = rollKnight(r, c, `u${slot}`, rarity, level);
    if (flat) { for (const s of Object.keys(k.rolls)) (k.rolls as Record<string, number>)[s] = 1; k.growth = 'B'; }
    const bonus = emptyBonus();
    if (stars) applyAwakening(bonus, k, stars);
    return { knight: k, slot, bonus };
  });
  for (const m of out) applySynergies(m.bonus, ids);
  return out;
}
const boss = (s: BattleState) => s.units.find(u => u.boss)!;

describe('boss break meter', () => {
  it('a stun never sticks on a boss but fills its meter', () => {
    const s = createBattle(team(['K008'], 'b1', 10), enc('F10_BOSS'), 10, 'brk1');
    const b = boss(s);
    applySkillNow(s, 'p0', 'SK_FLAIL_U', [b.id]); // strip + stun chance + damage
    const ev = applySkillNow(s, 'p0', 'SK_WATCH_U', [b.id]);
    expect(b.statuses.some(x => x.id === 'stun')).toBe(false);
    expect((b.brk ?? 0) > 0 || ev.some(e => e.t === 'break')).toBe(true);
  });

  it('a full meter breaks the boss: wind-up lost, it reels, takes more damage, rhythm slips, meter locks', () => {
    const s = createBattle(team(['K001'], 'b2', 10), enc('F10_BOSS'), 10, 'brk2');
    const b = boss(s);
    const before = b.pattern!.next;
    b.brk = 90;
    const ev = applySkillNow(s, 'p0', 'SK_HALB_U', [b.id]); // stagger brk 50
    expect(ev.some(e => e.t === 'break' && e.pct === 100)).toBe(true);
    expect(b.statuses.find(x => x.id === 'stagger')?.time).toBeCloseTo(BREAK.sec, 1);
    expect(b.pattern!.next).toBeCloseTo(before + BREAK.sec, 5);
    expect(b.brkLock).toBeCloseTo(BREAK.sec + BREAK.lock, 5);
    // locked: more control does nothing to the meter
    applySkillNow(s, 'p0', 'SK_HALB_U', [b.id]);
    expect(b.brk).toBe(0);
    // broken: hits land harder than on the same boss standing
    const hitOn = (broken: boolean) => {
      const t = createBattle(team(['K001'], 'b2', 10), enc('F10_BOSS'), 10, 'brk2-hit');
      const bb = boss(t);
      bb.hp = bb.maxHp = 1e7;
      const me = t.units.find(u => u.id === 'p0')!; me.crit = 0; me.dex = 999;
      if (broken) bb.statuses.push({ id: 'stagger', time: 2, stacks: 1, power: 0, tick: 1 });
      const e = applySkillNow(t, 'p0', 'BASIC_MELEE', [bb.id]).find(x => x.t === 'damage' && x.unit === bb.id);
      return e && e.t === 'damage' ? e.amount : 0;
    };
    expect(hitOn(true)).toBeGreaterThan(hitOn(false) * 1.12);
  });

  it('control during a telegraph counts double and can cancel the move', () => {
    const s = createBattle(team(['K001'], 'b3', 10), enc('F10_BOSS'), 10, 'brk3');
    const b = boss(s);
    // run until the boss starts its first telegraphed move
    for (let i = 0; i < 60 * 20 && !(b.action?.pattern && !b.action.resolved); i++) tick(s);
    expect(b.action?.pattern).toBe(true);
    applySkillNow(s, 'p0', 'SK_HALB_U', [b.id]); // 50 x castMul 2 = 100
    expect(b.action).toBeUndefined();
    expect(b.statuses.some(x => x.id === 'stagger')).toBe(true);
  });

  it('silence and fear only hold the next move back, never longer than holdMax per move', () => {
    const s = createBattle(team(['K033'], 'b4', 10), enc('F10_BOSS'), 10, 'brk4');
    const b = boss(s);
    const before = b.pattern!.next;
    for (let i = 0; i < 6; i++) { b.brkLock = 99; applySkillNow(s, 'p0', 'SK_SEAL_01', [b.id]); }
    expect(b.statuses.some(x => x.id === 'silence')).toBe(false);
    expect(b.pattern!.next - before).toBeCloseTo(BREAK.holdMax, 5);
  });

  it('a hook jars a boss instead of moving it', () => {
    const s = createBattle(team(['K006'], 'b5', 10), enc('F10_BOSS'), 10, 'brk5');
    const b = boss(s);
    const x = b.x;
    const ev = applySkillNow(s, 'p0', 'SK_HALB_01', [b.id]);
    expect(b.x).toBe(x);
    expect(ev.some(e => e.t === 'break')).toBe(true);
  });
});

describe('balance guards', () => {
  it('the floor-10 boss is not beaten by a level-3 party', () => {
    let wins = 0;
    for (let i = 0; i < 8; i++) {
      const s = createBattle(team(REF, `l3-${i}`, 3), enc('F10_BOSS'), 10, `l3f-${i}`);
      simulate(s);
      if (s.result === 'win') wins++;
    }
    expect(wins).toBeLessThanOrEqual(1);
  }, 60000);

  it('★5 at low level does not beat the next rarity', () => {
    let w = 0;
    for (let i = 0; i < 12; i++) {
      const swap = i % 2 === 1;
      const a = team(REF, `aw-${i}`, 5, 1, 5, true), b = team(REF, `aw-${i}`, 5, 2, 0, true);
      const s = createSpar(swap ? b : a, swap ? a : b, `aw${i}`);
      simulate(s);
      if (sparWinner(s) === (swap ? 'B' : 'A')) w++;
    }
    expect(w).toBeLessThanOrEqual(7);
  }, 60000);
});
