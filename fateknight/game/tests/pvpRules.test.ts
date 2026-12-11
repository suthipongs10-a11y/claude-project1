/**
 * The PvP balance rules (docs/BALANCE_RULES_TH.md, docs/BALANCE_AUDIT_TH.md "หลังแก้"): the time-out verdict with
 * its damage tiebreak, sudden death, the start-barrier cap, control diminishing returns, the PvP caps, resist
 * penetration and the summoner's legend gap. PvE keeps none of the PvP rules.
 */
import { describe, expect, it } from 'vitest';
import { ARENA, botSnap, createPvp, timeoutText } from '../src/core/arena';
import {
  addStatus, applyPvpRules, applySkillNow, CAPS, createBattle, CREATURE_RULES, defence, DT, emptyBonus, PVP_RULES, sdDef, sdHeal,
  simulate, tick, type BattleEvent, type BattleState, type PartyMember,
} from '../src/core/battle';
import { ENCOUNTERS } from '../src/core/data';
import { rollKnight } from '../src/core/knight';
import { Rng, seedState } from '../src/core/rng';
import { createIsoPvp } from '../src/core/isoPvp';
import { fieldSimulate } from '../src/core/field/field';
import { createSpar } from '../src/core/spar';
import { FATE_BY_ID } from '../src/core/fate';
import { addItemBonus, POWERS } from '../src/core/items';

const idle = (s: BattleState) => { for (const u of s.units) u.dummy = true; return s; };
function team(ids: string[], seed = 'pr', level = 20, rarity = 2): PartyMember[] {
  const r = new Rng(seedState(seed));
  return ids.map((c, slot) => ({ knight: rollKnight(r, c, `u${slot}`, rarity, level), slot, bonus: emptyBonus() }));
}
function digest(x: unknown): string {
  const t = JSON.stringify(x);
  let h = 2166136261;
  for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619);
  return (h >>> 0).toString(16);
}

describe('PvP time-out verdict', () => {
  it('HP shares within the margin: the side that dealt more damage wins, and the result says why', () => {
    const s = idle(createPvp(botSnap('t1', 1000), botSnap('t2', 1000), 'near'));
    // the defender a little healthier (1% of one knight: well inside the 2% margin) but the attacker dealt more
    const a = s.units.find(u => u.side === 'p')!;
    a.hp -= Math.ceil(a.maxHp * 0.01);
    s.dealt = { p: 900, e: 400 };
    s.time = ARENA.fight.limit - DT / 2;
    tick(s);
    expect(s.pvp?.end).toBe('time');
    expect(s.pvp!.a!).toBeLessThan(s.pvp!.b!);
    expect(s.pvp?.by).toBe('dmg');
    expect(s.result).toBe('win');
    expect(timeoutText(90, s.pvp!)).toContain('ตัดสินด้วยดาเมจที่ทำได้ 900 ต่อ 400');
    // the same with the defender ahead on damage: the defender wins
    const t = idle(createPvp(botSnap('t1', 1000), botSnap('t2', 1000), 'near'));
    t.dealt = { p: 100, e: 400 };
    t.time = ARENA.fight.limit - DT / 2;
    tick(t);
    expect(t.pvp?.by).toBe('dmg');
    expect(t.result).toBe('loss');
  });

  it('only a true tie (HP shares and damage equal) goes to the defender', () => {
    const s = idle(createPvp(botSnap('t1', 1000), botSnap('t2', 1000), 'tie'));
    s.time = ARENA.fight.limit - DT / 2;
    tick(s);
    expect(s.pvp?.by).toBe('tie');
    expect(s.result).toBe('loss');
    expect(timeoutText(90, s.pvp!)).toContain('ฝ่ายป้องกันชนะ');
  });
});

describe('PvP sudden death', () => {
  it('from the rage start defence, healing and barriers fall one step every 10 s, with an event for the screen', () => {
    const s = idle(createPvp(botSnap('t1', 1000), botSnap('t2', 1000), 'sd'));
    const u = s.units[0];
    u.barrier = 1000;
    const ev: BattleEvent[] = [];
    while (s.time < 46) ev.push(...tick(s));
    expect(s.sd).toBe(1);
    expect(sdDef(s)).toBeCloseTo(1 - PVP_RULES.sd.def);
    expect(sdHeal(s)).toBeCloseTo(1 - PVP_RULES.sd.heal);
    expect(u.barrier).toBe(Math.floor(1000 * (1 - PVP_RULES.sd.heal)));
    expect(ev.filter(e => e.t === 'sudden')).toEqual([{ t: 'sudden', step: 1, def: 70, heal: 70 }]);
    while (s.time < 56) tick(s);
    expect(s.sd).toBe(2);
    // armour counts for less: the same blow meets less defence
    const [x, y] = [s.units.find(v => v.side === 'p')!, s.units.find(v => v.side === 'e')!];
    expect(defence(s, x, y, 'physical', 0)).toBeCloseTo(Math.min(y.armor, CAPS.def) * sdDef(s));
  });

  it('PvE fights have no sudden death, no damage tally and no caps', () => {
    const s = createBattle(team(['K003', 'K001', 'K031', 'K021', 'K062']), ENCOUNTERS[0], 1, 'pve');
    simulate(s, 200);
    expect(s.sd).toBeUndefined();
    expect(s.dealt).toBeUndefined();
    const [x, y] = [s.units[0], s.units[1]];
    y.armor = 900;
    expect(defence(s, x, y, 'physical', 0)).toBe(900);
  });
});

describe('PvP start barrier, caps and penetration', () => {
  it('start barriers are cut to 10% of max HP and the PvP caps apply', () => {
    const s = createPvp(botSnap('t1', 1000), botSnap('t2', 1000), 'cap');
    const u = s.units[0];
    u.barrier = u.maxHp;
    u.mod.evade = 0.9; u.mod.lifesteal = 0.9; u.mod.regen = 0.2; u.mod.thorns = 0.9;
    applyPvpRules(s);
    expect(u.barrier).toBe(Math.floor(u.maxHp * PVP_RULES.startBarrier));
    expect([u.mod.evade, u.mod.lifesteal, u.mod.regen, u.mod.thorns]).toEqual([CAPS.evade, CAPS.lifesteal, CAPS.regen, CAPS.thorns]);
    const v = s.units.find(w => w.side !== u.side)!;
    v.armor = 600; v.resist = 600;
    expect(defence(s, u, v, 'physical', 0)).toBe(CAPS.def);
    // resist penetration cuts resist (it used to have no answer at all)
    u.mod.resPen = 0.2;
    expect(defence(s, u, v, 'magic', 0)).toBeCloseTo(CAPS.def * 0.8);
  });

  it('the caps sit above what a build reaches today (docs/BALANCE_RULES_TH.md)', () => {
    // hand-worked maxima at tier VIII +10 (docs/BALANCE_RULES_TH.md): evade 41%, life steal 30%, regen 4.8%, thorns 34%
    expect(CAPS.evade).toBeGreaterThan(0.41);
    expect(CAPS.lifesteal).toBeGreaterThan(0.3);
    expect(CAPS.regen).toBeGreaterThan(0.048);
    expect(CAPS.thorns).toBeGreaterThan(0.34);
  });

  it('resist penetration comes from the arcane Fate capstone and the ทะลวงเกราะ power', () => {
    const b = emptyBonus();
    FATE_BY_ID.arc4.apply(b);
    expect(b.resPen).toBeCloseTo(0.2);
    const c = emptyBonus();
    addItemBonus(c, { uid: 'x', slot: 'main', tier: 1, quality: 1, base: {}, affixes: [], plus: 0, power: { id: 'sunder', lvl: 2 } } as never);
    expect(c.armorPen).toBeCloseTo(POWERS.sunder.values[1]);
    expect(c.resPen).toBeCloseTo(POWERS.sunder.values[1]);
  });
});

describe('PvP control diminishing returns', () => {
  it('hard control on one knight: full, half, a quarter, then immune until the window passes', () => {
    const s = createPvp(botSnap('t1', 1000), botSnap('t2', 1000), 'cc');
    const u = s.units[0];
    const ev: BattleEvent[] = [];
    const stunTime = () => u.statuses.find(x => x.id === 'stun')?.time ?? 0;
    const lens: number[] = [];
    for (let i = 0; i < 4; i++) {
      u.statuses = u.statuses.filter(x => x.id !== 'stun');
      addStatus(u, 'stun', 2, 1, 0, ev, false, 'e');
      lens.push(stunTime());
    }
    expect(lens[0]).toBeGreaterThan(0);
    expect(lens.map(l => l / lens[0])).toEqual([1, 0.5, 0.25, 0].map(x => expect.closeTo(x, 5)));
    expect(ev.some(e => e.t === 'resist' && e.unit === u.id)).toBe(true);
    // the window runs out: full length again
    for (let t = 0; t < PVP_RULES.cc.window + 0.5; t += DT) tick(s);
    u.statuses = u.statuses.filter(x => x.id !== 'stun');
    addStatus(u, 'stun', 2, 1, 0, ev, false, 'e');
    expect(stunTime()).toBeCloseTo(lens[0], 5);
  });
});

describe('summoner legends', () => {
  it('a legend answers a summoner at most once per CREATURE_RULES.legendGap seconds', () => {
    const s = createBattle(team(['K118', 'K001']), ENCOUNTERS[0], 1, 'lg');
    const foe = s.units.find(u => u.side === 'e')!;
    foe.hp = foe.maxHp = 1e9;
    const legends = (ev: BattleEvent[]) => ev.filter(e => e.t === 'legend').length;
    expect(legends(applySkillNow(s, 'p0', 'SK_ECHO_U', [foe.id]))).toBe(1);
    expect(legends(applySkillNow(s, 'p0', 'SK_ECHO_U', [foe.id]))).toBe(0);
    s.time += CREATURE_RULES.legendGap;
    expect(legends(applySkillNow(s, 'p0', 'SK_ECHO_U', [foe.id]))).toBe(1);
  });
});

describe('determinism with the PvP rules', () => {
  it('the same lane, iso and spar fights twice give the same state', () => {
    const run = () => {
      const a = createPvp(botSnap('d1', 1400), botSnap('d2', 1400), 'det');
      simulate(a, 100);
      const b = createIsoPvp(botSnap('d1', 1400), botSnap('d2', 1400), 'det');
      fieldSimulate(b, 120);
      const c = createSpar(team(['K003', 'K001', 'K031', 'K021', 'K062'], 'sa'), team(['K116', 'K111', 'K114', 'K120', 'K113'], 'sb'), 'det');
      simulate(c, 160);
      return digest([a, b, c]);
    };
    expect(run()).toBe(run());
  });
});

describe('PvP archetype tools and the ultimate gap', () => {
  const pvpOf = (a: string[], b: string[]) => {
    const s = createSpar(team(a, 'xa'), team(b, 'xb'), 'arch');
    return s;
  };
  it('assassins and archers get their family tools; assassins shrug off a taunt', () => {
    // K175: a melee tank (no archetype: a taunt drags it); melee damage dealers are breakers (tests/pvpRound2.test.ts)
    const s = pvpOf(['K116', 'K001'], ['K071', 'K021', 'K175']);
    const [asn, arc, brute] = ['K071', 'K021', 'K175'].map(id => s.units.find(u => u.defId === id)!);
    expect(asn.arch).toBe('assassin');
    expect(arc.arch).toBe('ranged');
    expect(brute.arch).toBeUndefined();
    const golem = s.units.find(u => u.defId === 'K116')!;
    for (const u of s.units) { u.x = golem.x; u.y = golem.y; u.target = undefined; }
    applySkillNow(s, golem.id, 'SK_GOLEM_01');
    expect(brute.target).toBe(golem.id);
    expect(asn.target).not.toBe(golem.id);
    // PvE: nobody carries an archetype
    const p = createBattle(team(['K071', 'K021']), ENCOUNTERS[0], 1, 'pve-arch');
    expect(p.units.every(u => u.arch === undefined)).toBe(true);
  });

  it('anti-heal (curse / rot) also cuts the barriers a knight gains in PvP, not in PvE', () => {
    const run = (pvp: boolean, rot: boolean) => {
      const s = pvp ? pvpOf(['K003', 'K001'], ['K003', 'K001']) : createBattle(team(['K003', 'K001']), ENCOUNTERS[0], 1, 'pve-ah');
      const t = s.units.find(u => u.defId === 'K001' && u.side === 'p')!;
      t.barrier = 0;
      if (rot) addStatus(t, 'rot', 5, 1, 0, []);
      applySkillNow(s, s.units.find(u => u.defId === 'K003' && u.side === 'p')!.id, 'SK_SHIELD_U');
      return t.barrier;
    };
    expect(run(true, false)).toBeGreaterThan(0);
    expect(run(true, true)).toBe(Math.floor(run(true, false) * 0.5));
    expect(run(false, true)).toBe(run(false, false));
  });

  it('a knight with a full gauge waits PVP_RULES.ultGap seconds between ultimates in PvP', () => {
    const s = pvpOf(['K001'], ['K003']);
    const u = s.units.find(x => x.side === 'p')!;
    u.energy = 100;
    let ev: BattleEvent[] = [];
    while (!ev.some(e => e.t === 'cast' && e.unit === u.id) && s.time < 5) ev = tick(s);
    expect(u.ultAt).toBeDefined();
    const at = u.ultAt!;
    u.energy = 100;
    tick(s);
    expect(u.energy).toBe(100);
    while (s.time < at + PVP_RULES.ultGap + 0.5 && u.energy === 100) tick(s);
    expect(u.ultAt).toBeGreaterThanOrEqual(at + PVP_RULES.ultGap);
  });
});
