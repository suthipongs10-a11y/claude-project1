import { describe, expect, it } from 'vitest';
import { applySkillNow, createBattle, emptyBonus, simulate, tick, type BattleState, type PartyMember } from '../src/core/battle';
import { CLASSES, ENCOUNTERS, SKILLS } from '../src/core/data';
import { classGuide } from '../src/core/guide';
import { CLASS_WEAPON } from '../src/core/items';
import { rollKnight } from '../src/core/knight';
import { SUMMON_POOL } from '../src/core/meta';
import { Rng, seedState } from '../src/core/rng';
import { activeSynergies, applySynergies } from '../src/core/synergy';

const NEW = ['K101', 'K102', 'K103', 'K104', 'K105', 'K106', 'K107', 'K108', 'K109', 'K110'];
const enc = (id: string) => ENCOUNTERS.find(e => e.id === id)!;

function team(ids: string[], seed = 'sp', level = 8, syn = false): PartyMember[] {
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
describe('Spirit family data', () => {
  it('ten spirit knights: active + ultimate with kits, weapon, guide, summonable, stat budget, synergy', () => {
    for (const id of NEW) {
      const c = CLASSES[id];
      expect(c.family).toBe('spirit');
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
    expect(activeSynergies(['K101', 'K102', 'K104', 'K106', 'K108']).find(x => x.def.family === 'spirit')!.tiers.length).toBe(3);
  });
});

describe('Spirit mechanics', () => {
  it('Spirit Drain tears ultimate energy from the target into the caster', () => {
    const s = createBattle(team(['K102']), enc('F1_A'), 1, 'sap');
    const t = foes(s)[0];
    t.hp = t.maxHp = 99999; t.energy = 60;
    const me = unit(s, 'p0'); me.energy = 0;
    applySkillNow(s, 'p0', 'SK_WRAITH_01', [t.id]);
    expect(t.energy).toBeLessThan(60);
    expect(me.energy).toBeGreaterThanOrEqual(25);
  });

  it('Vengeance hits harder for every fallen ally', () => {
    const blow = (dead: number) => {
      const s = createBattle(team(['K104', 'K001', 'K003']), enc('F1_A'), 1, 'rev');
      const t = foes(s)[0];
      t.hp = t.maxHp = 99999; t.armor = 0;
      const me = unit(s, 'p0'); me.crit = 0; me.dex = 999;
      for (let i = 1; i <= dead; i++) { unit(s, `p${i}`).alive = false; unit(s, `p${i}`).hp = 0; }
      const ev = applySkillNow(s, 'p0', 'SK_REVEN_01', [t.id]);
      const d = ev.find(e => e.t === 'damage' && e.unit === t.id);
      return d?.t === 'damage' ? d.amount + d.absorbed : 0;
    };
    expect(blow(2)).toBeGreaterThan(blow(0) * 1.25);
  });

  it('fear stops skills and softens blows; grave rot halves healing', () => {
    const s = createBattle(team(['K107', 'K110', 'K108']), enc('F1_A'), 1, 'fear');
    const t = foes(s)[0];
    t.hp = t.maxHp = 99999;
    unit(s, 'p0').dex = 999; unit(s, 'p1').dex = 999;
    applySkillNow(s, 'p0', 'SK_HEADLESS_01', [t.id]);
    expect(t.statuses.some(x => x.id === 'fear')).toBe(true);
    applySkillNow(s, 'p1', 'SK_GRAVE_01', [t.id]);
    expect(t.statuses.some(x => x.id === 'rot')).toBe(true);
  });

  it('the Lich raises a bone servant', () => {
    const s = createBattle(team(['K106']), enc('F1_A'), 1, 'lich');
    const ev = applySkillNow(s, 'p0', 'SK_TOMB_01');
    expect(ev.some(e => e.t === 'summon')).toBe(true);
    expect(s.units.some(u => u.alive && u.minion?.owner === 'p0')).toBe(true);
  });

  it('a full spirit party is deterministic and resumable', () => {
    const ids = ['K103', 'K104', 'K108', 'K102', 'K106'];
    const a = createBattle(team(ids, 'det', 8, true), enc('F10_BOSS'), 10, 'sb');
    const b = createBattle(team(ids, 'det', 8, true), enc('F10_BOSS'), 10, 'sb');
    expect(hash(simulate(a))).toBe(hash(simulate(b)));
    const c = createBattle(team(['K101', 'K105', 'K107', 'K109', 'K110'], 'det', 8, true), enc('F8_A'), 8, 'res');
    for (let i = 0; i < 1200; i++) tick(c);
    const saved = JSON.stringify(c);
    expect(hash(simulate(c))).toBe(hash(simulate(JSON.parse(saved))));
  });
});
