/**
 * PvP balance round 7 (docs/BALANCE_RULES_TH.md 7.5, docs/BALANCE_AUDIT_TH.md "รอบ 7"): the tanky teams lost to their
 * counters for three measured causes, and each has a PvP rule that fixes the cause for a team of front-liners:
 *  - firm (PVP_RULES.firm): an enemy taunt does not drag them (the assassin counter's taunting tank), in the lane
 *  - smash (PVP_RULES.smash): their blows hit a barrier harder, only the part the barrier soaks
 *  - aim (PVP_RULES.aim): their physical blows meet at most `evade` of the target's dodge
 * The tower and quests have none of them. Tests set the knobs themselves where they test the mechanics.
 */
import { describe, expect, it } from 'vitest';
import { createBattle, emptyBonus, PVP_RULES, untaunted, type BattleState, type PartyMember } from '../src/core/battle';
import { ENCOUNTERS } from '../src/core/data';
import { createDuel } from '../src/core/field/duel';
import { rollKnight } from '../src/core/knight';
import { Rng, seedState } from '../src/core/rng';
import { createSpar } from '../src/core/spar';
import { pvpLines } from '../src/core/guide';

function team(ids: string[], seed = 'r7', level = 60): PartyMember[] {
  const r = new Rng(seedState(seed));
  return ids.map((c, slot) => ({ knight: rollKnight(r, c, `u${slot}`, 2, level), slot, bonus: emptyBonus() }));
}
const unit = (s: BattleState, defId: string, side: 'p' | 'e' = 'p') => s.units.find(u => u.defId === defId && u.side === side)!;
type R = typeof PVP_RULES;
function withRules<T>(patch: Partial<R>, fn: () => T): T {
  const old = Object.fromEntries(Object.keys(patch).map(k => [k, PVP_RULES[k as keyof R]]));
  Object.assign(PVP_RULES, patch);
  try { return fn(); } finally { Object.assign(PVP_RULES, old); }
}
const FRONT5 = ['K012', 'K088', 'K003', 'K175', 'K020'];
const TWO_FRONTS = ['K012', 'K003', 'K001', 'K022', 'K031'];

describe('round 7 rules are set on front-liners of a team with at least min of them', () => {
  it('firm (lane), smash (lane) and aim reach a five front-liner team; not a team of two, the other side or the tower', () => {
    withRules({ firm: { min: 3, pets: true, seek: true, field: false }, smash: { lane: 2, field: 0, min: 3 }, aim: { evade: 0.2, hit: 0, min: 3 } }, () => {
      const s = createSpar(team(FRONT5), team(TWO_FRONTS, 'b'), 'r7');
      for (const c of FRONT5) { const u = unit(s, c); expect(u.firm).toBe(true); expect(u.smash).toBe(2); expect(u.aim).toBe(true); }
      for (const u of s.units.filter(x => x.side === 'e')) { expect(u.firm).toBeFalsy(); expect(u.smash).toBeFalsy(); expect(u.aim).toBeFalsy(); }
      // the iso field: firm and smash are lane-only here, aim is everywhere
      const d = createDuel(team(FRONT5), team(['K001'], 'b'), 'r7-duel');
      for (const u of d.units.filter(x => x.side === 'p' && !x.minion)) { expect(u.firm).toBeFalsy(); expect(u.smash).toBeFalsy(); expect(u.aim).toBe(true); }
      const p = createBattle(team(FRONT5), ENCOUNTERS[0], 1, 'r7-pve');
      for (const u of p.units.filter(x => x.side === 'p')) { expect(u.firm).toBeFalsy(); expect(u.smash).toBeFalsy(); expect(u.aim).toBeFalsy(); }
    });
  });

  it('a firm knight is not dragged by a taunt; with seek it also stops preferring a taunting foe', () => {
    withRules({ firm: { min: 3, pets: false, seek: false, field: true } }, () => {
      const s = createSpar(team(FRONT5), team(TWO_FRONTS, 'b'), 'r7f');
      const me = unit(s, 'K012'), them = unit(s, 'K003', 'e');
      expect(untaunted(me, them, true)).toBe(true);
      expect(untaunted(me, them)).toBe(false);
      expect(untaunted(me, { ...them, minion: { owner: them.id } } as never, true)).toBe(false);
    });
    withRules({ firm: { min: 3, pets: true, seek: true, field: true } }, () => {
      const s = createSpar(team(FRONT5), team(TWO_FRONTS, 'b'), 'r7g');
      const me = unit(s, 'K012'), them = unit(s, 'K003', 'e');
      expect(untaunted(me, them)).toBe(true);
      expect(untaunted(unit(s, 'K003', 'e'), me, true)).toBe(false);
    });
  });
});

describe('what round 7 ships', () => {
  it('the three front-liner rules are on, and the tanks no longer carry extra skill growth', async () => {
    expect(PVP_RULES.firm.min).toBeGreaterThan(0);
    expect(PVP_RULES.smash.lane).toBeGreaterThan(0);
    expect(PVP_RULES.aim.evade).toBeLessThan(1);
    const { PVP_SKILL_GROWTH } = await import('../src/core/battle');
    for (const c of FRONT5.filter(c => c !== 'K003')) expect(PVP_SKILL_GROWTH[c] ?? 0).toBe(0);
  });

  it('the knight guide names them on front-liners only', () => {
    expect(pvpLines('K003').some(l => l.includes('ไม่โดนยั่วยุ'))).toBe(true);
    expect(pvpLines('K003').some(l => l.includes('ตีโล่แรงขึ้น'))).toBe(true);
    expect(pvpLines('K003').some(l => l.includes('หลบหลีก'))).toBe(true);
    expect(pvpLines('K001').some(l => l.includes('ไม่โดนยั่วยุของศัตรู'))).toBe(false);
  });
});
