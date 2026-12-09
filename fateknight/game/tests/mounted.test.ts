import { describe, expect, it } from 'vitest';
import { applySkillNow, createBattle, emptyBonus, simulate, tick, type BattleState, type PartyMember } from '../src/core/battle';
import { CLASSES, ENCOUNTERS, SKILLS } from '../src/core/data';
import { classGuide } from '../src/core/guide';
import { CLASS_WEAPON } from '../src/core/items';
import { rollKnight } from '../src/core/knight';
import { SUMMON_POOL } from '../src/core/meta';
import { Rng, seedState } from '../src/core/rng';
import { activeSynergies, applySynergies } from '../src/core/synergy';

const NEW = ['K121', 'K122', 'K123', 'K124', 'K125', 'K126', 'K127', 'K128', 'K129', 'K130'];
const enc = (id: string) => ENCOUNTERS.find(e => e.id === id)!;

function team(ids: string[], seed = 'mo', level = 8, syn = false): PartyMember[] {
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
describe('Mounted family data', () => {
  it('ten mounted knights: active + ultimate with kits, weapon, guide, summonable, stat budget, synergy', () => {
    for (const id of NEW) {
      const c = CLASSES[id];
      expect(c.family).toBe('mounted');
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
    expect(activeSynergies(['K121', 'K122', 'K123', 'K125', 'K129']).find(x => x.def.family === 'mounted')!.tiers.length).toBe(3);
  });
});

describe('Mounted mechanics', () => {
  it('the lance charge hits hardest in the opening seconds', () => {
    const blow = (time: number) => {
      const s = createBattle(team(['K121']), enc('F1_A'), 1, 'chg');
      s.time = time;
      const t = foes(s)[0];
      t.hp = t.maxHp = 99999; t.armor = 0;
      const me = unit(s, 'p0'); me.crit = 0; me.dex = 999;
      const ev = applySkillNow(s, 'p0', 'SK_CAVALRY_01', [t.id]);
      const d = ev.find(e => e.t === 'damage' && e.unit === t.id);
      return d?.t === 'damage' ? d.amount + d.absorbed : 0;
    };
    expect(blow(1)).toBeGreaterThan(blow(20) * 1.3);
  });

  it('Purity Ride cleanses and heals the team', () => {
    const s = createBattle(team(['K129', 'K003']), enc('F1_A'), 1, 'pur');
    const p1 = unit(s, 'p1');
    p1.hp = Math.floor(p1.maxHp * 0.5);
    p1.statuses.push({ id: 'poison', time: 5, stacks: 2, power: 10, tick: 1 });
    applySkillNow(s, 'p0', 'SK_PURITY_01');
    expect(p1.statuses.some(x => x.id === 'poison')).toBe(false);
    expect(p1.hp).toBeGreaterThan(Math.floor(p1.maxHp * 0.5));
  });

  it('Raptor Rush strikes three times', () => {
    const s = createBattle(team(['K127']), enc('F1_A'), 1, 'rap');
    const t = foes(s)[0];
    t.hp = t.maxHp = 99999;
    unit(s, 'p0').dex = 999;
    const ev = applySkillNow(s, 'p0', 'SK_RAPTOR_01', [t.id]);
    expect(ev.filter(e => (e.t === 'damage' || e.t === 'miss') && e.unit === t.id).length).toBe(3);
  });

  it('a full mounted party is deterministic and resumable', () => {
    const ids = ['K122', 'K121', 'K123', 'K124', 'K129'];
    const a = createBattle(team(ids, 'det', 8, true), enc('F10_BOSS'), 10, 'mb');
    const b = createBattle(team(ids, 'det', 8, true), enc('F10_BOSS'), 10, 'mb');
    expect(hash(simulate(a))).toBe(hash(simulate(b)));
    const c = createBattle(team(['K126', 'K125', 'K127', 'K128', 'K130'], 'det', 8, true), enc('F8_A'), 8, 'res');
    for (let i = 0; i < 1200; i++) tick(c);
    const saved = JSON.stringify(c);
    expect(hash(simulate(c))).toBe(hash(simulate(JSON.parse(saved))));
  });
});
