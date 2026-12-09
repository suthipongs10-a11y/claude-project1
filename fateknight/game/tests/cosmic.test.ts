import { describe, expect, it } from 'vitest';
import { applySkillNow, createBattle, emptyBonus, simulate, tick, type BattleState, type PartyMember } from '../src/core/battle';
import { CLASSES, ENCOUNTERS, SKILLS } from '../src/core/data';
import { classGuide } from '../src/core/guide';
import { CLASS_WEAPON } from '../src/core/items';
import { rollKnight } from '../src/core/knight';
import { SUMMON_POOL } from '../src/core/meta';
import { Rng, seedState } from '../src/core/rng';
import { activeSynergies, applySynergies } from '../src/core/synergy';

const NEW = ['K151', 'K152', 'K153', 'K154', 'K155', 'K156', 'K157', 'K158', 'K159', 'K160'];
const enc = (id: string) => ENCOUNTERS.find(e => e.id === id)!;

function team(ids: string[], seed = 'co', level = 8, syn = false): PartyMember[] {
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
describe('Cosmic family data', () => {
  it('ten cosmic knights: active + ultimate with kits, weapon, guide, summonable, stat budget, synergy', () => {
    for (const id of NEW) {
      const c = CLASSES[id];
      expect(c.family).toBe('cosmic');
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
    expect(activeSynergies(['K151', 'K153', 'K155', 'K156', 'K152']).find(x => x.def.family === 'cosmic')!.tiers.length).toBe(3);
  });
});

describe('Cosmic mechanics', () => {
  const blow = (skill: string, hpShare: number) => {
    const s = createBattle(team(['K157']), enc('F1_A'), 1, 'co-blow');
    const t = foes(s)[0];
    t.maxHp = 99999; t.hp = Math.floor(t.maxHp * hpShare); t.armor = 0; t.resist = 0;
    const me = unit(s, 'p0'); me.crit = 0; me.dex = 999;
    const ev = applySkillNow(s, 'p0', skill, [t.id]);
    return ev.filter(e => e.t === 'damage' && e.unit === t.id).reduce((a, e) => a + (e.t === 'damage' ? e.amount + e.absorbed : 0), 0);
  };

  it('gravity blows land hardest on a fresh target', () => {
    expect(blow('SK_COMET_01', 1)).toBeGreaterThan(blow('SK_COMET_01', 0.1) * 1.2);
  });

  it('Eternity keeps the team standing through one lethal blow', () => {
    const s = createBattle(team(['K160', 'K001']), enc('F1_A'), 1, 'eter');
    applySkillNow(s, 'p0', 'SK_ETERNAL_U', ['p0', 'p1']);
    expect((unit(s, 'p1').buffs ?? []).some(b => b.id === 'undying')).toBe(true);
  });

  it('Nebula Veil blinds every foe', () => {
    const s = createBattle(team(['K156']), enc('F1_A'), 1, 'neb');
    const ev = applySkillNow(s, 'p0', 'SK_NEBULA_U', foes(s).map(f => f.id));
    expect(ev.filter(e => e.t === 'status' && e.status === 'blind').length).toBeGreaterThan(0);
  });

  it('a full cosmic party is deterministic and resumable', () => {
    const ids = ['K151', 'K153', 'K155', 'K156', 'K152'];
    const a = createBattle(team(ids, 'det', 8, true), enc('F10_BOSS'), 10, 'cb');
    const b = createBattle(team(ids, 'det', 8, true), enc('F10_BOSS'), 10, 'cb');
    expect(hash(simulate(a))).toBe(hash(simulate(b)));
    const c = createBattle(team(['K158', 'K157', 'K154', 'K159', 'K160'], 'det', 8, true), enc('F8_A'), 8, 'res');
    for (let i = 0; i < 1200; i++) tick(c);
    const saved = JSON.stringify(c);
    expect(hash(simulate(c))).toBe(hash(simulate(JSON.parse(saved))));
  });
});
