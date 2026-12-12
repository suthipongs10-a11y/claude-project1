/**
 * PvP balance round 2 (docs/BALANCE_RULES_TH.md "เครื่องมือของแต่ละสาย", docs/BALANCE_AUDIT_TH.md "รอบ 2"): the family
 * spell riders (frost / freeze, shield-break, slow, stun), the archer's pin and HP floor, the melee breaker, the damage
 * dealer's opening, creatures, poison stacks, drain in sudden death, the crystal gap and the per-class tuning table.
 * Every one of them is PvP only: the tower and quests keep none.
 */
import { describe, expect, it } from 'vitest';
import {
  addStatus, applySkillNow, ARCH, createBattle, emptyBonus, has, PVP_RULES, PVP_TUNE, pvpKitOf, pvpTuneAt, sdDrain, SPELL_RIDER, summonNow,
  tick, type BattleEvent, type BattleState, type PartyMember, type Unit,
} from '../src/core/battle';
import { CLASSES, ENCOUNTERS, SKILLS } from '../src/core/data';
import { rollKnight } from '../src/core/knight';
import { Rng, seedState } from '../src/core/rng';
import { createSpar } from '../src/core/spar';
import { classGuide, pvpLines } from '../src/core/guide';

function team(ids: string[], seed = 'r2', level = 20, rarity = 2): PartyMember[] {
  const r = new Rng(seedState(seed));
  return ids.map((c, slot) => ({ knight: rollKnight(r, c, `u${slot}`, rarity, level), slot, bonus: emptyBonus() }));
}
const spar = (a: string[], b: string[], seed = 'r2') => createSpar(team(a, seed + 'a'), team(b, seed + 'b'), seed);
const unit = (s: BattleState, defId: string, side?: 'p' | 'e') => s.units.find(u => u.defId === defId && (!side || u.side === side))!;
/** a class of the family whose first non-basic skill deals magic damage, and that skill */
function caster(family: string): [string, string] {
  for (const c of Object.values(CLASSES)) {
    if (c.family !== family) continue;
    const sk = c.skills.find(id => SKILLS[id]?.effects.some(e => e.kind === 'damage' && e.type === 'magic') && !SKILLS[id].ultimate);
    if (sk) return [c.id, sk];
  }
  throw new Error(`no ${family} caster`);
}
/** the target can neither dodge nor die: every blow lands */
const sturdy = (t: Unit) => { t.mod.evade = 0; t.maxHp = t.hp = 1e9; t.statuses = []; return t; };

describe('PvP spell riders by family', () => {
  it('each rider family gets its rider in PvP; PvE units carry none', () => {
    for (const fam of Object.keys(SPELL_RIDER)) {
      const [cid] = caster(fam);
      const s = spar([cid], ['K003']);
      expect(unit(s, cid).rider).toBe(fam);
      const p = createBattle(team([cid]), ENCOUNTERS[0], 1, 'pve-r2');
      expect(p.units.every(u => u.rider === undefined)).toBe(true);
    }
  });

  it('elemental: a skill blow adds chill; the third freezes (hard control) and clears the chill', () => {
    const [cid, sk] = caster('elemental');
    const s = spar([cid], ['K003']);
    const src = unit(s, cid, 'p'), t = sturdy(unit(s, 'K003', 'e'));
    const ev: BattleEvent[] = [];
    for (let i = 0; i < SPELL_RIDER.elemental.stacks - 1; i++) ev.push(...applySkillNow(s, src.id, sk, [t.id]));
    expect(t.statuses.find(x => x.id === 'chill')?.stacks).toBe(SPELL_RIDER.elemental.stacks - 1);
    expect(has(t, 'freeze')).toBe(false);
    ev.push(...applySkillNow(s, src.id, sk, [t.id]));
    expect(has(t, 'freeze')).toBe(true);
    expect(has(t, 'chill')).toBe(false);
    expect(ev.some(e => e.t === 'status' && e.status === 'freeze' && e.on)).toBe(true);
    // a frozen unit starts nothing
    t.dummy = false; t.cd = {};
    t.energy = 100;
    tick(s);
    expect(t.action).toBeUndefined();
  });

  it('elemental: freeze falls under the control diminishing returns', () => {
    const [cid, sk] = caster('elemental');
    const s = spar([cid], ['K003']);
    const src = unit(s, cid, 'p'), t = sturdy(unit(s, 'K003', 'e'));
    const lengths: number[] = [];
    for (let k = 0; k < 3; k++) {
      for (let i = 0; i < SPELL_RIDER.elemental.stacks; i++) applySkillNow(s, src.id, sk, [t.id]);
      lengths.push(t.statuses.find(x => x.id === 'freeze')?.time ?? 0);
      t.statuses = t.statuses.filter(x => x.id !== 'freeze');
    }
    expect(lengths[0]).toBeGreaterThan(0);
    expect(lengths[1]).toBeLessThan(lengths[0]);
    expect(lengths[2]).toBeLessThanOrEqual(lengths[1]);
    expect(t.ccDr!.n).toBeGreaterThan(0);
  });

  it('arcane: a skill blow burns the barrier left and says so (strip)', () => {
    const [cid, sk] = caster('arcane');
    const s = spar([cid], ['K003']);
    const src = unit(s, cid, 'p'), t = sturdy(unit(s, 'K003', 'e'));
    t.barrier = 1e7;
    const ev = applySkillNow(s, src.id, sk, [t.id]);
    const strip = ev.find(e => e.t === 'strip' && e.unit === t.id);
    expect(strip).toBeDefined();
    expect(t.barrier).toBeLessThan(1e7 * (1 - SPELL_RIDER.arcane.burn) + 1);
  });

  it('cosmic slows and holy stuns on a skill blow; a basic attack carries no rider', () => {
    for (const [fam, st] of [['cosmic', 'slow'], ['holy', 'stun']] as const) {
      const [cid, sk] = caster(fam);
      const s = spar([cid], ['K003']);
      const src = unit(s, cid, 'p'), t = sturdy(unit(s, 'K003', 'e'));
      applySkillNow(s, src.id, src.basic, [t.id]);
      expect(has(t, st)).toBe(false);
      applySkillNow(s, src.id, sk, [t.id]);
      expect(has(t, st)).toBe(true);
    }
  });
});

describe('PvP archer, breaker and damage-dealer tools', () => {
  it('an archer pins a melee knight that came close (slow), at most once every pinGap seconds', () => {
    const s = spar(['K021'], ['K001']);
    const a = unit(s, 'K021', 'p'), m = sturdy(unit(s, 'K001', 'e'));
    m.x = a.x + 40; m.y = a.y;
    applySkillNow(s, a.id, a.basic, [m.id]);
    expect(has(m, 'slow')).toBe(true);
    const at = a.pinAt;
    m.statuses = [];
    applySkillNow(s, a.id, a.basic, [m.id]);
    expect(has(m, 'slow')).toBe(false);
    expect(a.pinAt).toBe(at);
    s.time += ARCH.ranged.pinGap;
    applySkillNow(s, a.id, a.basic, [m.id]);
    expect(has(m, 'slow')).toBe(true);
  });

  it('an archer stands at no less than hpFloor of the mean knight max HP', () => {
    const s = spar(['K021', 'K003', 'K003'], ['K012', 'K088', 'K003']);
    const ks = s.units.filter(u => !u.minion);
    const mean = ks.reduce((n, u) => n + u.maxHp, 0) / ks.length;
    // the mean here holds the archer after its raise: the floor was taken on the mean before it (a little lower)
    const arc = unit(s, 'K021');
    expect(arc.maxHp).toBeGreaterThanOrEqual(Math.floor(mean * ARCH.ranged.hpFloor * 0.95));
    const pve = createBattle(team(['K021']), ENCOUNTERS[0], 1, 'pve-floor').units[0];
    expect(pve.maxHp).toBeLessThan(arc.maxHp);
  });

  it('melee damage dealers are breakers: not dragged by a taunt (round 3: a Tank\'s taunt still drags them), more HP', () => {
    const s = spar(['K116'], ['K001', 'K003']);
    const brk = unit(s, 'K001', 'e'), tank = unit(s, 'K003', 'e'), golem = unit(s, 'K116', 'p');
    expect(brk.arch).toBe('breaker');
    expect(tank.arch).toBeUndefined();
    for (const u of s.units) { u.x = golem.x; u.y = golem.y; u.target = undefined; }
    applySkillNow(s, golem.id, 'SK_GOLEM_01');
    expect(tank.target).toBe(golem.id);
    // K116 is a Tank: its taunt drags the breaker too (ARCH.breaker.tank)
    expect(brk.target === golem.id).toBe(ARCH.breaker.tank);
    // K018 (guardian, role Control) taunts as well, but a breaker shrugs it off
    const m = spar(['K018'], ['K001', 'K003']);
    const b2 = unit(m, 'K001', 'e'), t2 = unit(m, 'K003', 'e'), mir = unit(m, 'K018', 'p');
    for (const u of m.units) { u.x = mir.x; u.y = mir.y; u.target = undefined; }
    applySkillNow(m, mir.id, 'SK_MIRROR_01');
    expect(t2.target).toBe(mir.id);
    expect(b2.target).not.toBe(mir.id);
    const pve = createBattle(team(['K001']), ENCOUNTERS[0], 1, 'pve-brk');
    const p = pve.units.find(u => u.defId === 'K001')!;
    expect(brk.maxHp).toBeGreaterThan(p.maxHp);
  });

  it('a damage dealer opens a window after its ultimate starts (PvP only)', () => {
    const s = spar(['K001'], ['K003']);
    const u = unit(s, 'K001', 'p');
    expect(u.dps).toBe(true);
    u.energy = 100;
    for (let i = 0; i < 600 && u.openUntil === undefined; i++) tick(s);
    expect(u.openUntil).toBeGreaterThan(s.time);
    expect(u.openUntil! - s.time).toBeLessThanOrEqual(ARCH.opening.sec + 3);
  });
});

describe('PvP creatures, poison, drain and tuning', () => {
  it('a creature called in PvP has PVP_RULES.creature of its PvE HP (by the summoner\'s level)', () => {
    const s = spar(['K111'], ['K003']);
    const p = createBattle(team(['K111']), ENCOUNTERS[0], 1, 'pve-cr');
    const own = unit(s, 'K111', 'p'), ownP = p.units.find(u => u.defId === 'K111')!;
    const m = summonNow(s, own.id, 'M_SKELETON', 10), mp = summonNow(p, ownP.id, 'M_SKELETON', 10);
    const C = PVP_RULES.creature, x = own.lvX ?? 1;
    const exp = Math.floor(own.maxHp * 0.5 * (C.lo + (C.hp - C.lo) * x));
    expect(m.maxHp).toBe(Math.max(1, exp));
    expect(mp.maxHp).toBe(Math.floor(ownP.maxHp * 0.5));
  });

  it('poison stacks to PVP_RULES.poisonStacks in PvP and 3 in PvE', () => {
    const s = spar(['K001'], ['K003']);
    const t = unit(s, 'K003', 'e');
    for (let i = 0; i < 8; i++) addStatus(t, 'poison', 2, 1, 10, []);
    expect(t.statuses.find(x => x.id === 'poison')!.stacks).toBe(PVP_RULES.poisonStacks);
    const p = createBattle(team(['K001']), ENCOUNTERS[0], 1, 'pve-po');
    const u = p.units[0];
    for (let i = 0; i < 8; i++) addStatus(u, 'poison', 2, 1, 10, []);
    expect(u.statuses.find(x => x.id === 'poison')!.stacks).toBe(3);
  });

  it('drain fades by PVP_RULES.sdDrain per sudden-death step', () => {
    const s = spar(['K001'], ['K003']);
    expect(sdDrain(s)).toBe(1);
    s.sd = 2;
    expect(sdDrain(s)).toBeCloseTo(1 - 2 * PVP_RULES.sdDrain);
    s.sd = 99;
    expect(sdDrain(s)).toBe(0);
  });

  it('the per-class tuning applies in PvP only, by level, and the knight guide shows it', () => {
    const had = { ...PVP_TUNE }, tempo = PVP_RULES.tempo.hp;
    try {
      // round 5's tempo cuts max HP by level after the tuning: measured without it
      PVP_RULES.tempo.hp = 0;
      for (const k of Object.keys(PVP_TUNE)) delete PVP_TUNE[k];
      const base = unit(spar(['K003'], ['K001']), 'K003', 'p');
      PVP_TUNE.K003 = [0.3, -0.1];
      // team() rolls Lv.20: 12/92 of the way from Lv.8 to Lv.100
      const f = pvpTuneAt('K003', 20);
      expect(f).toBeCloseTo(0.3 - 0.4 * 12 / 92);
      expect(pvpTuneAt('K003', 1)).toBeCloseTo(0.3);
      expect(pvpTuneAt('K003', 100)).toBeCloseTo(-0.1);
      const s = spar(['K003'], ['K001']);
      const u = unit(s, 'K003', 'p');
      expect(u.maxHp).toBe(base.maxHp + Math.floor(base.maxHp * f));
      expect(u.patk).toBe(Math.floor(base.patk * (1 + f)));
      expect(u.wis).toBe(Math.floor(base.wis * (1 + f)));
      const p = createBattle(team(['K003']), ENCOUNTERS[0], 1, 'pve-tune');
      delete PVP_TUNE.K003;
      const pb = createBattle(team(['K003']), ENCOUNTERS[0], 1, 'pve-tune');
      expect(p.units[0].maxHp).toBe(pb.units[0].maxHp);
      PVP_TUNE.K003 = [0.3, -0.1];
      expect(pvpLines('K003').some(l => l.includes('Lv.8 +30%') && l.includes('Lv.100 -10%'))).toBe(true);
    } finally {
      for (const k of Object.keys(PVP_TUNE)) delete PVP_TUNE[k];
      Object.assign(PVP_TUNE, had);
      PVP_RULES.tempo.hp = tempo;
    }
  });

  it('every class has a PvP line set the guide can show, and the kit matches the fight', () => {
    for (const c of Object.values(CLASSES)) {
      const g = classGuide(c.id);
      expect(Array.isArray(g.pvp)).toBe(true);
      const k = pvpKitOf(c.id, c.range === 'melee');
      if (k.arch || k.rider || k.dps) expect(g.pvp.length).toBeGreaterThan(0);
    }
  });
});
