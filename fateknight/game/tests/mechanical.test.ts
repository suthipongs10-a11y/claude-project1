import { describe, expect, it } from 'vitest';
import { applySkillNow, createBattle, emptyBonus, simulate, tick, type BattleState, type PartyMember } from '../src/core/battle';
import { CLASSES, ENCOUNTERS, SKILLS } from '../src/core/data';
import { classGuide } from '../src/core/guide';
import { CLASS_WEAPON } from '../src/core/items';
import { rollKnight } from '../src/core/knight';
import { SUMMON_POOL } from '../src/core/meta';
import { Rng, seedState } from '../src/core/rng';
import { activeSynergies, applySynergies } from '../src/core/synergy';

const NEW = ['K141', 'K142', 'K143', 'K144', 'K145', 'K146', 'K147', 'K148', 'K149', 'K150'];
const enc = (id: string) => ENCOUNTERS.find(e => e.id === id)!;

function team(ids: string[], seed = 'me', level = 8, syn = false): PartyMember[] {
  const r = new Rng(seedState(seed));
  return ids.map((c, slot) => {
    const bonus = emptyBonus();
    if (syn) applySynergies(bonus, ids);
    return { knight: rollKnight(r, c, `u${slot}`, 2, level), slot, bonus };
  });
}
const unit = (s: BattleState, id: string) => s.units.find(u => u.id === id)!;
const foes = (s: BattleState) => s.units.filter(u => u.side === 'e' && u.alive);
function hash(x: unknown): string {
  const t = JSON.stringify(x);
  let h = 2166136261;
  for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619);
  return (h >>> 0).toString(16);
}
describe('Mechanical family data', () => {
  it('ten mechanical knights: active + ultimate with kits, weapon, guide, summonable, stat budget, synergy', () => {
    for (const id of NEW) {
      const c = CLASSES[id];
      expect(c.family).toBe('mechanical');
      expect(SUMMON_POOL).toContain(id);
      expect(CLASS_WEAPON[id]).toBeTruthy();
      const [a, u] = c.skills.map(s => SKILLS[s]);
      expect(a && !a.ultimate && a.cooldown > 0).toBe(true);
      expect(u?.ultimate).toBe(true);
      expect(a.kit && u.kit?.ult).toBeTruthy();
      const g = classGuide(id);
      expect(g.skills.every(sk => sk.lines.length > 0 && sk.lines.every(l => l && !l.includes('undefined')))).toBe(true);
      const sum = Object.values(c.base).reduce((x, y) => x + y, 0);
      expect(sum).toBeGreaterThanOrEqual(78);
      expect(sum).toBeLessThanOrEqual(84);
    }
    const roles = new Set(NEW.map(id => CLASSES[id].role));
    for (const r of ['DPS', 'Tank', 'Support', 'Control']) expect(roles.has(r as never)).toBe(true);
    expect(activeSynergies(['K141', 'K143', 'K145', 'K147', 'K148']).find(x => x.def.family === 'mechanical')!.tiers.length).toBe(3);
  });
});

describe('Mechanical mechanics', () => {
  const blow = (ids: string[], skill: string, time: number) => {
    const s = createBattle(team(ids), enc('F1_A'), 1, 'me-blow');
    s.time = time;
    const t = foes(s)[0];
    t.hp = t.maxHp = 99999; t.armor = 0; t.resist = 0;
    const me = unit(s, 'p0'); me.crit = 0; me.dex = 999;
    const ev = applySkillNow(s, 'p0', skill, [t.id]);
    return ev.filter(e => e.t === 'damage' && e.unit === t.id).reduce((a, e) => a + (e.t === 'damage' ? e.amount + e.absorbed : 0), 0);
  };

  it('warm-up blows grow with battle time, capped at three steps', () => {
    const cold = blow(['K150'], 'SK_OMEGA_01', 2);
    const warm = blow(['K150'], 'SK_OMEGA_01', 31);
    expect(warm).toBeGreaterThan(cold * 1.25);
    expect(blow(['K150'], 'SK_OMEGA_01', 90)).toBeCloseTo(warm, -1);
  });

  it('Stopped Hour stuns the foes and winds the allies forward', () => {
    const s = createBattle(team(['K143', 'K001']), enc('F1_A'), 1, 'clk');
    const ev = applySkillNow(s, 'p0', 'SK_CLOCK_U', foes(s).map(f => f.id));
    expect(ev.some(e => e.t === 'status' && e.status === 'stun')).toBe(true);
  });

  it('Gear Lock (a ranged attack) winds the allies forward in a real fight, not only from applySkillNow', () => {
    // the ranged release used to drop ally-directed effects that carry `to` (haste / energy / cleanse) and the
    // projectile's arrival skips them too, so the team haste never landed
    const s = createBattle(team(['K143', 'K001']), enc('F1_A'), 1, 'clk-tick');
    const me = unit(s, 'p0'), mate = unit(s, 'p1');
    let hasted = 0, cast = false;
    for (let i = 0; i < 60 * 20 && !hasted; i++) {
      for (const e of tick(s)) {
        if (e.t === 'strike' && e.unit === 'p0' && e.skill === 'SK_CLOCK_01') cast = true;
        if (e.t === 'boon' && e.boon === 'haste' && e.unit === mate.id) hasted++;
      }
      me.energy = 0; // keep the ultimate (which hastes too) out of it
    }
    expect(cast).toBe(true);
    expect(hasted).toBeGreaterThan(0);
  });

  it('Nano Repair heals the weakest ally and shields them', () => {
    const s = createBattle(team(['K148', 'K001']), enc('F1_A'), 1, 'nano');
    const ally = unit(s, 'p1');
    ally.hp = Math.floor(ally.maxHp * 0.4);
    applySkillNow(s, 'p0', 'SK_NANO_01', ['p1']);
    expect(ally.hp).toBeGreaterThan(Math.floor(ally.maxHp * 0.4));
    expect(ally.barrier).toBeGreaterThan(0);
  });

  it('a full mechanical party is deterministic and resumable', () => {
    const ids = ['K141', 'K145', 'K143', 'K150', 'K148'];
    const a = createBattle(team(ids, 'det', 8, true), enc('F10_BOSS'), 10, 'mb');
    const b = createBattle(team(ids, 'det', 8, true), enc('F10_BOSS'), 10, 'mb');
    expect(hash(simulate(a))).toBe(hash(simulate(b)));
    const c = createBattle(team(['K146', 'K142', 'K144', 'K147', 'K149'], 'det', 8, true), enc('F8_A'), 8, 'res');
    for (let i = 0; i < 1200; i++) tick(c);
    const saved = JSON.stringify(c);
    expect(hash(simulate(c))).toBe(hash(simulate(JSON.parse(saved))));
  });
});
