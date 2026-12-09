import { describe, expect, it } from 'vitest';
import { applySkillNow, createBattle, emptyBonus, simulate, tick, type BattleState, type PartyMember } from '../src/core/battle';
import { CLASSES, ENCOUNTERS, SKILLS } from '../src/core/data';
import { classGuide } from '../src/core/guide';
import { CLASS_WEAPON } from '../src/core/items';
import { rollKnight } from '../src/core/knight';
import { SUMMON_POOL } from '../src/core/meta';
import { Rng, seedState } from '../src/core/rng';
import { activeSynergies, applySynergies } from '../src/core/synergy';

const NEW = ['K023', 'K024', 'K025', 'K026', 'K027', 'K028', 'K029', 'K030'];
const enc = (id: string) => ENCOUNTERS.find(e => e.id === id)!;

function team(ids: string[], seed = 'r', level = 8, syn = false): PartyMember[] {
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

describe('Ranged family data', () => {
  it('eight new ranged knights: active + ultimate with kits, weapon, guide, summonable, stat budget', () => {
    for (const id of NEW) {
      const c = CLASSES[id];
      expect(c.family).toBe('ranged');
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
    const roles = new Set(['K021', 'K022', ...NEW].map(id => CLASSES[id].role));
    for (const r of ['DPS', 'Tank', 'Support', 'Control']) expect(roles.has(r as never)).toBe(true);
    expect(activeSynergies(['K021', 'K023', 'K025', 'K027', 'K028']).find(x => x.def.family === 'ranged')!.tiers.length).toBe(3);
  });
});

describe('Ranged mechanics', () => {
  it('Ghost Shot slips half its damage past a barrier and guard; Spectral Volley ignores interceptors', () => {
    const s = createBattle(team(['K030']), enc('F1_A'), 1, 'ghost');
    const t = foes(s)[0];
    t.hp = t.maxHp = 99999;
    t.barrier = 99999;
    t.buffs = [{ id: 'guard', pct: 0.5, time: 9 }];
    unit(s, 'p0').dex = 999;
    const ev = applySkillNow(s, 'p0', 'SK_GHOST_01', [t.id]);
    const hit = ev.find(e => e.t === 'damage' && e.unit === t.id);
    expect(hit?.t === 'damage' && hit.amount > 0 && hit.absorbed > 0).toBe(true);
    if (hit?.t === 'damage') expect(Math.abs(hit.amount - hit.absorbed)).toBeLessThanOrEqual(1);
    // an interceptor does not catch a full ghost volley
    const s2 = createBattle(team(['K030']), enc('F1_A'), 1, 'ghost2');
    const [a, b] = foes(s2);
    a.guardedBy = b.id; a.guardTime = 5;
    const ev2 = applySkillNow(s2, 'p0', 'SK_GHOST_U');
    expect(ev2.some(e => e.t === 'intercept')).toBe(false);
  });

  it('Throw marks its target; Chain Pull drags a back-liner in and weakens it', () => {
    const s = createBattle(team(['K024', 'K029']), enc('F3_A'), 3, 'jav');
    const t = foes(s)[0];
    applySkillNow(s, 'p0', 'SK_JAV_01', [t.id]);
    expect(t.statuses.some(x => x.id === 'mark')).toBe(true);
    const back = foes(s).find(e => e.slot >= 2)!;
    const ev = applySkillNow(s, 'p1', 'SK_CHAIN_01', [back.id]);
    expect(ev.some(e => e.t === 'pull' && e.unit === back.id)).toBe(true);
    expect(back.statuses.some(x => x.id === 'weaken')).toBe(true);
  });

  it('Spell Arrow strikes a foe while blessing the team; Grand Bombard shields the front row', () => {
    const s = createBattle(team(['K027', 'K003', 'K028', 'K021']), enc('F1_A'), 1, 'spell');
    const t = foes(s)[0];
    const ev = applySkillNow(s, 'p2', 'SK_SPELLARROW_01', [t.id]);
    expect(ev.some(e => e.t === 'damage' && e.unit === t.id)).toBe(true);
    for (const id of ['p0', 'p1', 'p2', 'p3']) expect(unit(s, id).buffs?.some(b => b.id === 'atk')).toBe(true);
    applySkillNow(s, 'p0', 'SK_CANNON_U', [t.id]);
    expect(unit(s, 'p1').barrier).toBeGreaterThan(0);
    expect(unit(s, 'p3').barrier).toBe(0);
    expect(unit(s, 'p0').buffs?.some(b => b.id === 'guard')).toBe(true);
  });

  it('a full ranged party is deterministic and resumable', () => {
    const ids = ['K027', 'K024', 'K028', 'K023', 'K029'];
    const a = createBattle(team(ids, 'det', 8, true), enc('F10_BOSS'), 10, 'rr');
    const b = createBattle(team(ids, 'det', 8, true), enc('F10_BOSS'), 10, 'rr');
    expect(hash(simulate(a))).toBe(hash(simulate(b)));
    const c = createBattle(team(['K027', 'K026', 'K028', 'K030', 'K025'], 'det', 8, true), enc('F8_A'), 8, 'res');
    for (let i = 0; i < 1200; i++) tick(c);
    const saved = JSON.stringify(c);
    expect(hash(simulate(c))).toBe(hash(simulate(JSON.parse(saved))));
  });
});
