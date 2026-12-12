/**
 * PvP balance round 6 (docs/BALANCE_RULES_TH.md 7.4, docs/BALANCE_AUDIT_TH.md "รอบ 6"): the owner's three ideas for
 * tanky teams, as PvP rule knobs: a penetration cap (PVP_RULES.penCap / penFront), more resist for front-liners
 * (PVP_RULES.ward) and more damage for a team of front-liners (PVP_RULES.wall, the phalanx). The tower and quests keep
 * the 80% penetration cap and have none of the others. The tests set each knob themselves, so they hold whatever
 * values the table ships with.
 */
import { describe, expect, it } from 'vitest';
import { createBattle, defence, emptyBonus, PVP_RULES, type BattleState, type PartyMember } from '../src/core/battle';
import { ENCOUNTERS } from '../src/core/data';
import { createDuel } from '../src/core/field/duel';
import { rollKnight } from '../src/core/knight';
import { Rng, seedState } from '../src/core/rng';
import { createSpar } from '../src/core/spar';
import { pvpLines } from '../src/core/guide';

function team(ids: string[], seed = 'r6', level = 60): PartyMember[] {
  const r = new Rng(seedState(seed));
  return ids.map((c, slot) => ({ knight: rollKnight(r, c, `u${slot}`, 2, level), slot, bonus: emptyBonus() }));
}
const unit = (s: BattleState, defId: string, side: 'p' | 'e' = 'p') => s.units.find(u => u.defId === defId && u.side === side)!;
type R = typeof PVP_RULES;
/** run `fn` with some PVP_RULES fields replaced, then put them back */
function withRules<T>(patch: Partial<R>, fn: () => T): T {
  const old = Object.fromEntries(Object.keys(patch).map(k => [k, PVP_RULES[k as keyof R]]));
  Object.assign(PVP_RULES, patch);
  try { return fn(); } finally { Object.assign(PVP_RULES, old); }
}
const FRONT5 = ['K012', 'K088', 'K003', 'K175', 'K020'];

describe('PvP penetration cap (penCap)', () => {
  it('a PvP blow is cut by at most penCap of the armour; the tower keeps 80%', () => {
    for (const cap of [0.8, 0.5]) withRules({ penCap: cap, penFront: false }, () => {
      const s = createSpar(team(['K022']), team(['K001'], 'b'), 'pen');
      const src = unit(s, 'K022'), tgt = unit(s, 'K001', 'e');
      src.mod.armorPen = 0.9; tgt.armor = 200;
      expect(defence(s, src, tgt, 'physical', 0)).toBeCloseTo(200 * (1 - cap));
    });
    withRules({ penCap: 0.5 }, () => {
      const p = createBattle(team(['K022']), ENCOUNTERS[0], 1, 'pen-pve');
      const src = p.units.find(u => u.side === 'p')!, tgt = p.units.find(u => u.side === 'e')!;
      src.mod.armorPen = 0.9; tgt.armor = 200;
      expect(defence(p, src, tgt, 'physical', 0)).toBeCloseTo(200 * 0.2);
    });
  });

  it('with penFront only a front-liner is capped lower', () => {
    withRules({ penCap: 0.5, penFront: true }, () => {
      const s = createSpar(team(['K022']), team(['K003', 'K001'], 'b'), 'penf');
      const src = unit(s, 'K022');
      src.mod.armorPen = 0.9;
      const tank = unit(s, 'K003', 'e'), dps = unit(s, 'K001', 'e');
      tank.armor = 200; dps.armor = 200;
      expect(tank.taunt).toBe(true);
      expect(defence(s, src, tank, 'physical', 0)).toBeCloseTo(100);
      expect(defence(s, src, dps, 'physical', 0)).toBeCloseTo(40);
    });
  });
});

describe('front-liner resist (ward)', () => {
  it('a front-liner\'s resist counts 1 + res of itself up to CAPS.def + cap in PvP; others and the tower keep the cap', () => {
    withRules({ ward: { res: 0.5, cap: 250 } }, () => {
      const s = createSpar(team(['K155']), team(['K003', 'K001'], 'b'), 'ward');
      const src = unit(s, 'K155'), tank = unit(s, 'K003', 'e'), dps = unit(s, 'K001', 'e');
      src.mod.resPen = 0;
      tank.resist = 300; dps.resist = 300;
      expect(tank.ward).toBe(true);
      expect(defence(s, src, tank, 'magic', 0)).toBeCloseTo(450);
      expect(defence(s, src, dps, 'magic', 0)).toBeCloseTo(250);
      tank.resist = 400;
      expect(defence(s, src, tank, 'magic', 0)).toBeCloseTo(500);
      expect(defence(s, src, tank, 'physical', 0)).toBeLessThanOrEqual(250);
    });
    const p = createBattle(team(['K003']), ENCOUNTERS[0], 1, 'ward-pve');
    expect(p.units.find(u => u.side === 'p')!.ward).toBeUndefined();
  });
});

describe('the phalanx (wall)', () => {
  it('a team of five front-liners: each deals lane x (5 - min + 1) more in the lane, field x that in a duel', () => {
    withRules({ wall: { lane: 0.1, field: 0.05, min: 3, all: false } }, () => {
      const s = createSpar(team(FRONT5), team(['K001', 'K003', 'K022'], 'b'), 'wall');
      for (const c of FRONT5) expect(unit(s, c).wall).toBeCloseTo(0.3);
      // one front-liner on the other side: no phalanx
      for (const c of ['K001', 'K003', 'K022']) expect(unit(s, c, 'e').wall).toBeUndefined();
      const d = createDuel(team(FRONT5), team(['K001'], 'b'), 'wall-duel');
      for (const u of d.units.filter(x => x.side === 'p' && !x.minion)) expect(u.wall).toBeCloseTo(0.15);
    });
  });

  it('a team with fewer than min front-liners, and the tower, get none', () => {
    withRules({ wall: { lane: 0.1, field: 0.1, min: 3, all: true } }, () => {
      const s = createSpar(team(['K012', 'K003', 'K001', 'K022', 'K031']), team(['K001'], 'b'), 'wall2');
      expect(s.units.filter(u => u.side === 'p').every(u => !u.wall)).toBe(true);
      const p = createBattle(team(FRONT5), ENCOUNTERS[0], 1, 'wall-pve');
      expect(p.units.filter(u => u.side === 'p').every(u => !u.wall)).toBe(true);
    });
  });
});

describe('what round 6 ships', () => {
  it('the front-liner penetration cap is on; the resist and phalanx knobs stay off (measured, not adopted)', () => {
    expect(PVP_RULES.penCap).toBeLessThan(0.8);
    expect(PVP_RULES.penFront).toBe(true);
    expect(PVP_RULES.ward).toEqual({ res: 0, cap: 0 });
    expect(PVP_RULES.wall.lane).toBe(0);
    expect(PVP_RULES.wall.field).toBe(0);
    expect(PVP_RULES.bulk).toBe(0);
    expect(PVP_RULES.grind.per).toBe(0);
  });

  it('the knight guide names the cap on front-liners only', () => {
    expect(pvpLines('K003').some(l => l.includes('โดนเจาะได้ไม่เกิน'))).toBe(true);
    expect(pvpLines('K001').some(l => l.includes('โดนเจาะได้ไม่เกิน'))).toBe(false);
  });
});
