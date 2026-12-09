import { describe, expect, it } from 'vitest';
import { applySkillNow, createBattle, emptyBonus, simulate, tick, type BattleState, type PartyMember } from '../src/core/battle';
import { CLASSES, ENCOUNTERS, SKILLS } from '../src/core/data';
import { classGuide } from '../src/core/guide';
import { CLASS_WEAPON } from '../src/core/items';
import { rollKnight } from '../src/core/knight';
import { SUMMON_POOL } from '../src/core/meta';
import { Rng, seedState } from '../src/core/rng';
import { activeSynergies, applySynergies } from '../src/core/synergy';

const NEW = ['K091', 'K092', 'K093', 'K094', 'K095', 'K096', 'K097', 'K098', 'K099', 'K100'];
const enc = (id: string) => ENCOUNTERS.find(e => e.id === id)!;

function team(ids: string[], seed = 'be', level = 8, syn = false): PartyMember[] {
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
describe('Beast family data', () => {
  it('ten beast knights: active + ultimate with kits, weapon, guide, summonable, stat budget, synergy', () => {
    for (const id of NEW) {
      const c = CLASSES[id];
      expect(c.family).toBe('beast');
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
    expect(activeSynergies(['K091', 'K092', 'K094', 'K096', 'K099']).find(x => x.def.family === 'beast')!.tiers.length).toBe(3);
  });
});

describe('Beast mechanics', () => {
  it('Many Fangs bites three times', () => {
    const s = createBattle(team(['K100']), enc('F1_A'), 1, 'hyd');
    const t = foes(s)[0];
    t.hp = t.maxHp = 99999;
    unit(s, 'p0').dex = 999;
    const ev = applySkillNow(s, 'p0', 'SK_HYDRA_01', [t.id]);
    expect(ev.filter(e => (e.t === 'damage' || e.t === 'miss') && e.unit === t.id).length).toBe(3);
  });

  it('Pack Hunt bites harder with packmates beside the prey', () => {
    const blow = (ids: string[]) => {
      const s = createBattle(team(ids), enc('F1_A'), 1, 'pack');
      const t = foes(s)[0];
      t.hp = t.maxHp = 99999; t.armor = 0;
      const me = unit(s, 'p0'); me.crit = 0; me.dex = 999;
      for (const a of s.units) if (a.side === 'p' && a !== me) { a.x = t.x - 20; a.y = t.y; }
      const ev = applySkillNow(s, 'p0', 'SK_PACK_01', [t.id]);
      const d = ev.find(e => e.t === 'damage' && e.unit === t.id);
      return d?.t === 'damage' ? d.amount + d.absorbed : 0;
    };
    expect(blow(['K092', 'K001', 'K003'])).toBeGreaterThan(blow(['K092']) * 1.2);
  });

  it('Lion Roar raises the whole team\'s attack', () => {
    const s = createBattle(team(['K091', 'K001']), enc('F1_A'), 1, 'roar');
    applySkillNow(s, 'p0', 'SK_ROAR_01');
    expect(unit(s, 'p1').buffs?.some(b => b.id === 'atk')).toBe(true);
  });

  it('Ash Ward keeps an ally from falling once', () => {
    const s = createBattle(team(['K099', 'K003']), enc('F1_A'), 1, 'ash');
    const p1 = unit(s, 'p1');
    p1.hp = Math.floor(p1.maxHp * 0.2);
    applySkillNow(s, 'p0', 'SK_ASH_01', ['p1']);
    expect(p1.buffs?.some(b => b.id === 'undying')).toBe(true);
    expect(p1.barrier).toBeGreaterThan(0);
  });

  it('a full beast party is deterministic and resumable', () => {
    const ids = ['K094', 'K092', 'K091', 'K095', 'K096'];
    const a = createBattle(team(ids, 'det', 8, true), enc('F10_BOSS'), 10, 'bb');
    const b = createBattle(team(ids, 'det', 8, true), enc('F10_BOSS'), 10, 'bb');
    expect(hash(simulate(a))).toBe(hash(simulate(b)));
    const c = createBattle(team(['K094', 'K093', 'K099', 'K098', 'K100'], 'det', 8, true), enc('F8_A'), 8, 'res');
    for (let i = 0; i < 1200; i++) tick(c);
    const saved = JSON.stringify(c);
    expect(hash(simulate(c))).toBe(hash(simulate(JSON.parse(saved))));
  });
});
