import { describe, expect, it } from 'vitest';
import { applySkillNow, createBattle, emptyBonus, simulate, tick, type BattleState, type PartyMember } from '../src/core/battle';
import { CLASSES, ENCOUNTERS, SKILLS } from '../src/core/data';
import { classGuide } from '../src/core/guide';
import { CLASS_WEAPON } from '../src/core/items';
import { rollKnight } from '../src/core/knight';
import { SUMMON_POOL } from '../src/core/meta';
import { Rng, seedState } from '../src/core/rng';
import { activeSynergies, applySynergies } from '../src/core/synergy';

const NEW = ['K071', 'K072', 'K073', 'K074', 'K075', 'K076', 'K077', 'K078', 'K079', 'K080'];
const enc = (id: string) => ENCOUNTERS.find(e => e.id === id)!;

function team(ids: string[], seed = 'as', level = 8, syn = false): PartyMember[] {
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
describe('Assassin family data', () => {
  it('ten assassin knights: active + ultimate with kits, weapon, guide, summonable, stat budget, synergy', () => {
    for (const id of NEW) {
      const c = CLASSES[id];
      expect(c.family).toBe('assassin');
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
    expect(activeSynergies(['K071', 'K072', 'K073', 'K074', 'K077']).find(x => x.def.family === 'assassin')!.tiers.length).toBe(3);
  });
});

describe('Assassin mechanics', () => {
  it('Phase Dodge slips whole blows, one per charge', () => {
    const s = createBattle(team(['K073']), enc('F1_A'), 1, 'phase');
    applySkillNow(s, 'p0', 'SK_PHASE_01');
    const me = unit(s, 'p0');
    const f = foes(s)[0];
    f.dex = 999;
    const hp = me.hp, bar = me.barrier;
    const a = applySkillNow(s, f.id, f.basic, ['p0']);
    const b = applySkillNow(s, f.id, f.basic, ['p0']);
    expect(a.some(e => e.t === 'miss') && b.some(e => e.t === 'miss')).toBe(true);
    expect(me.hp).toBe(hp); expect(me.barrier).toBe(bar);
    expect(me.buffs?.some(x => x.id === 'phase')).toBe(false);
  });

  it('Weak Point crits far more often against a marked target', () => {
    let crits = 0;
    for (let i = 0; i < 40; i++) {
      const s = createBattle(team(['K072']), enc('F1_A'), 1, 'wp' + i);
      const t = foes(s)[0];
      t.hp = t.maxHp = 99999;
      const me = unit(s, 'p0'); me.crit = 0; me.dex = 999;
      const ev = applySkillNow(s, 'p0', 'SK_WEAKPT_01', [t.id]);
      if (ev.some(e => e.t === 'damage' && e.unit === t.id && e.crit)) crits++;
    }
    expect(crits).toBeGreaterThan(10);
  });

  it('Harvest refills the reaper when it fells a foe', () => {
    const s = createBattle(team(['K078']), enc('F1_A'), 1, 'harv');
    const t = foes(s)[0];
    t.hp = 1; t.armor = 0;
    const me = unit(s, 'p0'); me.dex = 999; me.energy = 0;
    applySkillNow(s, 'p0', 'SK_HARVEST_01', [t.id]);
    expect(t.alive).toBe(false);
    expect(me.energy).toBeGreaterThanOrEqual(30);
  });

  it('Mist Veil blinds foes and veils the front row', () => {
    const s = createBattle(team(['K080', 'K003']), enc('F1_A'), 1, 'mist');
    const f = foes(s)[0];
    applySkillNow(s, 'p0', 'SK_MIST_01', [f.id]);
    expect(f.statuses.some(x => x.id === 'blind')).toBe(true);
    expect(unit(s, 'p0').buffs?.some(b => b.id === 'phase') || unit(s, 'p1').buffs?.some(b => b.id === 'phase')).toBe(true);
  });

  it('a full assassin party is deterministic and resumable', () => {
    const ids = ['K073', 'K071', 'K077', 'K074', 'K072'];
    const a = createBattle(team(ids, 'det', 8, true), enc('F10_BOSS'), 10, 'as');
    const b = createBattle(team(ids, 'det', 8, true), enc('F10_BOSS'), 10, 'as');
    expect(hash(simulate(a))).toBe(hash(simulate(b)));
    const c = createBattle(team(['K073', 'K075', 'K076', 'K078', 'K080'], 'det', 8, true), enc('F8_A'), 8, 'res');
    for (let i = 0; i < 1200; i++) tick(c);
    const saved = JSON.stringify(c);
    expect(hash(simulate(c))).toBe(hash(simulate(JSON.parse(saved))));
  });
});
