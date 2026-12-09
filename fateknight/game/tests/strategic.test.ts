import { describe, expect, it } from 'vitest';
import { applySkillNow, createBattle, emptyBonus, simulate, tick, type BattleState, type PartyMember } from '../src/core/battle';
import { CLASSES, ENCOUNTERS, SKILLS } from '../src/core/data';
import { classGuide } from '../src/core/guide';
import { CLASS_WEAPON } from '../src/core/items';
import { rollKnight } from '../src/core/knight';
import { SUMMON_POOL } from '../src/core/meta';
import { Rng, seedState } from '../src/core/rng';
import { activeSynergies, applySynergies } from '../src/core/synergy';

const NEW = ['K161', 'K162', 'K163', 'K164', 'K165', 'K166', 'K167', 'K168', 'K169', 'K170'];
const enc = (id: string) => ENCOUNTERS.find(e => e.id === id)!;

function team(ids: string[], seed = 'st', level = 8, syn = false): PartyMember[] {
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
describe('Strategic family data', () => {
  it('ten strategic knights: active + ultimate with kits, weapon, guide, summonable, stat budget, synergy', () => {
    for (const id of NEW) {
      const c = CLASSES[id];
      expect(c.family).toBe('strategic');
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
    expect(activeSynergies(['K161', 'K163', 'K164', 'K166', 'K170']).find(x => x.def.family === 'strategic')!.tiers.length).toBe(3);
  });
});

describe('Strategic mechanics', () => {
  it('exploit blows press each ailment on the target', () => {
    const blow = (ailing: boolean) => {
      const s = createBattle(team(['K163']), enc('F1_A'), 1, 'st-blow');
      const t = foes(s)[0];
      t.hp = t.maxHp = 99999; t.armor = 0; t.resist = 0;
      const me = unit(s, 'p0'); me.crit = 0; me.dex = 999;
      if (ailing) applySkillNow(s, 'p0', 'SK_TACTIC_01', [t.id]);
      const ev = applySkillNow(s, 'p0', 'SK_WARLORD_01', [t.id]);
      return ev.filter(e => e.t === 'damage' && e.unit === t.id).reduce((a, e) => a + (e.t === 'damage' ? e.amount + e.absorbed : 0), 0);
    };
    expect(blow(true)).toBeGreaterThan(blow(false) * 1.15);
  });

  it('Ballad of Heroes pours energy into the team', () => {
    const s = createBattle(team(['K168', 'K001']), enc('F1_A'), 1, 'bard');
    const before = unit(s, 'p1').energy;
    applySkillNow(s, 'p0', 'SK_BARD_U', ['p0', 'p1']);
    expect(unit(s, 'p1').energy).toBeGreaterThan(before);
  });

  it('Chain Hook stuns its catch', () => {
    const s = createBattle(team(['K169']), enc('F1_A'), 1, 'chain');
    const t = foes(s)[foes(s).length - 1];
    const ev = applySkillNow(s, 'p0', 'SK_SHACKLE_01', [t.id]);
    expect(ev.some(e => e.t === 'status' && e.status === 'stun')).toBe(true);
  });

  it('a full strategic party is deterministic and resumable', () => {
    const ids = ['K162', 'K163', 'K161', 'K165', 'K166'];
    const a = createBattle(team(ids, 'det', 8, true), enc('F10_BOSS'), 10, 'sb');
    const b = createBattle(team(ids, 'det', 8, true), enc('F10_BOSS'), 10, 'sb');
    expect(hash(simulate(a))).toBe(hash(simulate(b)));
    const c = createBattle(team(['K170', 'K167', 'K164', 'K169', 'K168'], 'det', 8, true), enc('F8_A'), 8, 'res');
    for (let i = 0; i < 1200; i++) tick(c);
    const saved = JSON.stringify(c);
    expect(hash(simulate(c))).toBe(hash(simulate(JSON.parse(saved))));
  });
});
