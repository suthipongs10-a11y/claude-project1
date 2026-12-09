import { describe, expect, it } from 'vitest';
import { applySkillNow, createBattle, emptyBonus, simulate, tick, type BattleState, type PartyMember } from '../src/core/battle';
import { CLASSES, ENCOUNTERS, SKILLS } from '../src/core/data';
import { classGuide } from '../src/core/guide';
import { CLASS_WEAPON } from '../src/core/items';
import { rollKnight } from '../src/core/knight';
import { SUMMON_POOL } from '../src/core/meta';
import { Rng, seedState } from '../src/core/rng';
import { activeSynergies, applySynergies } from '../src/core/synergy';

const NEW = ['K061', 'K063', 'K065', 'K066', 'K067', 'K068', 'K069', 'K070'];
const enc = (id: string) => ENCOUNTERS.find(e => e.id === id)!;

function team(ids: string[], seed = 'a', level = 8, syn = false): PartyMember[] {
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
describe('Arcane family data', () => {
  it('eight new arcane knights: active + ultimate with kits, weapon, guide, summonable, stat budget', () => {
    for (const id of NEW) {
      const c = CLASSES[id];
      expect(c.family).toBe('arcane');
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
    const roles = new Set(['K062', 'K064', ...NEW].map(id => CLASSES[id].role));
    for (const r of ['DPS', 'Tank', 'Support', 'Control']) expect(roles.has(r as never)).toBe(true);
    expect(activeSynergies(['K061', 'K063', 'K065', 'K067', 'K070']).find(x => x.def.family === 'arcane')!.tiers.length).toBeGreaterThan(0);
  });
});

describe('Arcane mechanics', () => {
  it('Mana Surge fills allies\' ultimate energy, never the caster\'s', () => {
    const s = createBattle(team(['K063', 'K003']), enc('F1_A'), 1, 'mana');
    const me = unit(s, 'p0'), p1 = unit(s, 'p1');
    me.energy = 0; p1.energy = 0;
    const ev = applySkillNow(s, 'p0', 'SK_MANA_01');
    expect(p1.energy).toBeGreaterThanOrEqual(15);
    expect(me.energy).toBe(0);
    expect(ev.some(e => e.t === 'boon' && e.unit === 'p1' && e.boon === 'energy')).toBe(true);
  });

  it('Time Warp runs allies\' cooldowns ahead', () => {
    const s = createBattle(team(['K066', 'K001']), enc('F1_A'), 1, 'chrono');
    const p1 = unit(s, 'p1');
    p1.cd[p1.skills[0]] = 5;
    applySkillNow(s, 'p0', 'SK_CHRONO_01');
    expect(p1.cd[p1.skills[0]]).toBeCloseTo(2.5, 5);
  });

  it('Null Lance knocks the barrier off before it strikes', () => {
    const s = createBattle(team(['K068']), enc('F1_A'), 1, 'null');
    const t = foes(s)[0];
    t.hp = t.maxHp = 99999; t.barrier = 500;
    const ev = applySkillNow(s, 'p0', 'SK_NULL_01', [t.id]);
    expect(ev.some(e => e.t === 'strip' && e.unit === t.id)).toBe(true);
    expect(t.hp).toBeLessThan(99999);
  });

  it('Gravity Well drags foes in, guards the gravity knight and draws the melee', () => {
    const s = createBattle(team(['K067']), enc('F1_A'), 1, 'grav');
    const me = unit(s, 'p0');
    const f = foes(s)[0];
    const x0 = f.x;
    const ev = applySkillNow(s, 'p0', 'SK_GRAV_01', [f.id]);
    expect(Math.abs(f.x - me.x)).toBeLessThan(Math.abs(x0 - me.x) + 0.01);
    expect(me.buffs?.some(b => b.id === 'guard')).toBe(true);
    expect(ev.some(e => e.t === 'taunt')).toBe(true);
  });

  it('Thread of Fate saves an ally from one killing blow', () => {
    const s = createBattle(team(['K070', 'K003']), enc('F1_A'), 1, 'fate');
    const p1 = unit(s, 'p1');
    p1.hp = Math.floor(p1.maxHp * 0.3);
    applySkillNow(s, 'p0', 'SK_FATE_01', ['p1']);
    expect(p1.buffs?.some(b => b.id === 'undying')).toBe(true);
  });

  it('a full arcane party is deterministic and resumable', () => {
    const ids = ['K067', 'K061', 'K063', 'K064', 'K062'];
    const a = createBattle(team(ids, 'det', 8, true), enc('F10_BOSS'), 10, 'aa');
    const b = createBattle(team(ids, 'det', 8, true), enc('F10_BOSS'), 10, 'aa');
    expect(hash(simulate(a))).toBe(hash(simulate(b)));
    const c = createBattle(team(['K067', 'K068', 'K066', 'K070', 'K069'], 'det', 8, true), enc('F8_A'), 8, 'res');
    for (let i = 0; i < 1200; i++) tick(c);
    const saved = JSON.stringify(c);
    expect(hash(simulate(c))).toBe(hash(simulate(JSON.parse(saved))));
  });
});
