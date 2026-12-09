import { describe, expect, it } from 'vitest';
import { applySkillNow, createBattle, emptyBonus, simulate, tick, type BattleState, type PartyMember } from '../src/core/battle';
import { CLASSES, ENCOUNTERS, SKILLS } from '../src/core/data';
import { classGuide } from '../src/core/guide';
import { CLASS_WEAPON } from '../src/core/items';
import { rollKnight } from '../src/core/knight';
import { SUMMON_POOL } from '../src/core/meta';
import { Rng, seedState } from '../src/core/rng';
import { activeSynergies, applySynergies } from '../src/core/synergy';

const NEW = ['K131', 'K132', 'K133', 'K134', 'K135', 'K136', 'K137', 'K138', 'K139', 'K140'];
const enc = (id: string) => ENCOUNTERS.find(e => e.id === id)!;

function team(ids: string[], seed = 'ea', level = 8, syn = false): PartyMember[] {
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
describe('Eastern family data', () => {
  it('ten eastern knights: active + ultimate with kits, weapon, guide, summonable, stat budget, synergy', () => {
    for (const id of NEW) {
      const c = CLASSES[id];
      expect(c.family).toBe('eastern');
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
    expect(activeSynergies(['K131', 'K134', 'K135', 'K137', 'K139']).find(x => x.def.family === 'eastern')!.tiers.length).toBe(3);
  });
});

describe('Eastern mechanics', () => {
  const blow = (ids: string[], skill: string, prep?: (s: BattleState) => void) => {
    const s = createBattle(team(ids), enc('F1_A'), 1, 'ea-blow');
    s.time = 20;
    const t = foes(s)[0];
    t.hp = t.maxHp = 99999; t.armor = 0; t.resist = 0;
    const me = unit(s, 'p0'); me.crit = 0; me.dex = 999;
    prep?.(s);
    const ev = applySkillNow(s, 'p0', skill, [t.id]);
    return ev.filter(e => e.t === 'damage' && e.unit === t.id).reduce((a, e) => a + (e.t === 'damage' ? e.amount + e.absorbed : 0), 0);
  };

  it('Lone Blade cuts deeper with fewer allies beside the ronin', () => {
    expect(blow(['K132'], 'SK_LONE_01')).toBeGreaterThan(blow(['K132', 'K001', 'K003', 'K004', 'K019'], 'SK_LONE_01') * 1.4);
  });

  it('Asura Fury costs HP and lands three blows', () => {
    const s = createBattle(team(['K140']), enc('F1_A'), 1, 'asu');
    const t = foes(s)[0];
    t.hp = t.maxHp = 99999;
    const me = unit(s, 'p0'); me.dex = 999;
    const hp = me.hp;
    const ev = applySkillNow(s, 'p0', 'SK_ASURA_01', [t.id]);
    expect(me.hp).toBeLessThan(hp);
    expect(ev.filter(e => (e.t === 'damage' || e.t === 'miss') && e.unit === t.id).length).toBe(3);
  });

  it('Qi Surge strikes and heals the monk', () => {
    const s = createBattle(team(['K137']), enc('F1_A'), 1, 'qi');
    const me = unit(s, 'p0');
    me.hp = Math.floor(me.maxHp * 0.5);
    const t = foes(s)[0];
    const ev = applySkillNow(s, 'p0', 'SK_QI_01', [t.id]);
    expect(ev.some(e => e.t === 'heal' && e.unit === 'p0')).toBe(true);
  });

  it('a full eastern party is deterministic and resumable', () => {
    const ids = ['K135', 'K131', 'K134', 'K138', 'K139'];
    const a = createBattle(team(ids, 'det', 8, true), enc('F10_BOSS'), 10, 'eb');
    const b = createBattle(team(ids, 'det', 8, true), enc('F10_BOSS'), 10, 'eb');
    expect(hash(simulate(a))).toBe(hash(simulate(b)));
    const c = createBattle(team(['K136', 'K132', 'K133', 'K137', 'K140'], 'det', 8, true), enc('F8_A'), 8, 'res');
    for (let i = 0; i < 1200; i++) tick(c);
    const saved = JSON.stringify(c);
    expect(hash(simulate(c))).toBe(hash(simulate(JSON.parse(saved))));
  });
});
