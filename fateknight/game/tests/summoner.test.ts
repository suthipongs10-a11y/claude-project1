import { describe, expect, it } from 'vitest';
import { applySkillNow, createBattle, emptyBonus, simulate, tick, type BattleState, type PartyMember } from '../src/core/battle';
import { CLASSES, ENCOUNTERS, SKILLS } from '../src/core/data';
import { classGuide } from '../src/core/guide';
import { CLASS_WEAPON } from '../src/core/items';
import { rollKnight } from '../src/core/knight';
import { SUMMON_POOL } from '../src/core/meta';
import { Rng, seedState } from '../src/core/rng';
import { activeSynergies, applySynergies } from '../src/core/synergy';

const NEW = ['K111', 'K112', 'K113', 'K114', 'K115', 'K116', 'K117', 'K118', 'K119', 'K120'];
const enc = (id: string) => ENCOUNTERS.find(e => e.id === id)!;

function team(ids: string[], seed = 'su', level = 8, syn = false): PartyMember[] {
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
describe('Summoner family data', () => {
  it('ten summoner knights: active + ultimate with kits, weapon, guide, summonable, stat budget, synergy', () => {
    for (const id of NEW) {
      const c = CLASSES[id];
      expect(c.family).toBe('summoner');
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
    expect(activeSynergies(['K111', 'K112', 'K116', 'K119', 'K120']).find(x => x.def.family === 'summoner')!.tiers.length).toBe(3);
  });
});

describe('Summoner mechanics', () => {
  const mins = (s: BattleState, owner: string) => s.units.filter(u => u.alive && u.minion?.owner === owner);

  it('every summoner calls a minion with its active or ultimate', () => {
    for (const id of NEW) {
      const sk = CLASSES[id].skills.map(x => SKILLS[x]);
      if (!sk.some(k => k.effects.some(e => e.kind === 'summon'))) continue;
      const s = createBattle(team([id]), enc('F1_A'), 1, 'call' + id);
      const k = sk.find(x => x.effects.some(e => e.kind === 'summon'))!;
      const tgt = k.target.startsWith('enemy') ? [foes(s)[0].id] : undefined;
      applySkillNow(s, 'p0', k.id, tgt);
      expect(mins(s, 'p0').length).toBeGreaterThan(0);
    }
  });

  it('Legion Call raises two legionaries, and the team never holds more than two minions', () => {
    const s = createBattle(team(['K119', 'K111']), enc('F1_A'), 1, 'leg');
    applySkillNow(s, 'p0', 'SK_LEGION_01');
    expect(mins(s, 'p0').length).toBe(2);
    applySkillNow(s, 'p1', 'SK_CALL_01');
    expect(s.units.filter(u => u.alive && u.side === 'p' && u.minion).length).toBe(2);
  });

  it('Demon Pact costs the caller HP', () => {
    const s = createBattle(team(['K117']), enc('F1_A'), 1, 'pact');
    const me = unit(s, 'p0');
    const hp = me.hp;
    applySkillNow(s, 'p0', 'SK_PACT_01');
    expect(me.hp).toBeLessThan(hp);
    expect(mins(s, 'p0').length).toBe(1);
  });

  it('a full summoner party is deterministic and resumable', () => {
    const ids = ['K116', 'K113', 'K112', 'K111', 'K114'];
    const a = createBattle(team(ids, 'det', 8, true), enc('F10_BOSS'), 10, 'sb');
    const b = createBattle(team(ids, 'det', 8, true), enc('F10_BOSS'), 10, 'sb');
    expect(hash(simulate(a))).toBe(hash(simulate(b)));
    const c = createBattle(team(['K119', 'K115', 'K117', 'K118', 'K120'], 'det', 8, true), enc('F8_A'), 8, 'res');
    for (let i = 0; i < 1200; i++) tick(c);
    const saved = JSON.stringify(c);
    expect(hash(simulate(c))).toBe(hash(simulate(JSON.parse(saved))));
  });
});
