import { describe, expect, it } from 'vitest';
import { applySkillNow, createBattle, emptyBonus, simulate, tick, type BattleState, type PartyMember } from '../src/core/battle';
import { CLASSES, ENCOUNTERS, SKILLS } from '../src/core/data';
import { classGuide } from '../src/core/guide';
import { CLASS_WEAPON } from '../src/core/items';
import { rollKnight } from '../src/core/knight';
import { SUMMON_POOL } from '../src/core/meta';
import { Rng, seedState } from '../src/core/rng';
import { activeSynergies, applySynergies } from '../src/core/synergy';

const NEW = ['K051', 'K052', 'K053', 'K054', 'K055', 'K056', 'K057', 'K058', 'K059', 'K060'];
const enc = (id: string) => ENCOUNTERS.find(e => e.id === id)!;

function team(ids: string[], seed = 'el', level = 8, syn = false): PartyMember[] {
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
describe('Elemental family data', () => {
  it('ten elemental knights: active + ultimate with kits, weapon, guide, summonable, stat budget, synergy', () => {
    for (const id of NEW) {
      const c = CLASSES[id];
      expect(c.family).toBe('elemental');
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
    expect(activeSynergies(['K051', 'K052', 'K053', 'K056', 'K057']).find(x => x.def.family === 'elemental')!.tiers.length).toBe(3);
  });
});

describe('Elemental mechanics', () => {
  it('a blinded foe misses about a third of its blows', () => {
    const s = createBattle(team(['K060', 'K003']), enc('F1_A'), 1, 'blind');
    const f = foes(s)[0];
    f.statuses.push({ id: 'blind', time: 999, stacks: 1, power: 0, tick: 1 });
    f.dex = 999;
    const p1 = unit(s, 'p1');
    let miss = 0;
    for (let i = 0; i < 300; i++) {
      p1.hp = p1.maxHp;
      const ev = applySkillNow(s, f.id, f.basic, ['p1']);
      if (ev.some(e => e.t === 'miss')) miss++;
    }
    expect(miss).toBeGreaterThan(70);
    expect(miss).toBeLessThan(130);
  });

  it('Crystal Shell grows a barrier when its wearer takes a critical hit', () => {
    const s = createBattle(team(['K059']), enc('F1_A'), 1, 'crys');
    applySkillNow(s, 'p0', 'SK_PRISM_01');
    const me = unit(s, 'p0');
    const f = foes(s)[0];
    f.crit = 1; f.dex = 999;
    me.barrier = 0;
    const ev = applySkillNow(s, f.id, f.basic, ['p0']);
    expect(ev.some(e => e.t === 'barrier' && e.unit === 'p0')).toBe(true);
    expect(me.barrier).toBeGreaterThan(0);
  });

  it('Tide Shift slows the foes and heals the team', () => {
    const s = createBattle(team(['K053', 'K003']), enc('F1_A'), 1, 'tide');
    const p1 = unit(s, 'p1');
    p1.hp = Math.floor(p1.maxHp / 2);
    const hp = p1.hp;
    const f = foes(s)[0];
    applySkillNow(s, 'p0', 'SK_TIDE_01', [f.id]);
    expect(f.statuses.some(x => x.id === 'slow')).toBe(true);
    expect(p1.hp).toBeGreaterThan(hp);
  });

  it('Ember Cut sets the target alight', () => {
    const s = createBattle(team(['K051']), enc('F1_A'), 1, 'ember');
    const f = foes(s)[0];
    f.hp = f.maxHp = 99999;
    unit(s, 'p0').dex = 999;
    applySkillNow(s, 'p0', 'SK_EMBER_01', [f.id]);
    expect(f.statuses.some(x => x.id === 'burn')).toBe(true);
  });

  it('a full elemental party is deterministic and resumable', () => {
    const ids = ['K056', 'K051', 'K053', 'K057', 'K052'];
    const a = createBattle(team(ids, 'det', 8, true), enc('F10_BOSS'), 10, 'ee');
    const b = createBattle(team(ids, 'det', 8, true), enc('F10_BOSS'), 10, 'ee');
    expect(hash(simulate(a))).toBe(hash(simulate(b)));
    const c = createBattle(team(['K059', 'K054', 'K055', 'K058', 'K060'], 'det', 8, true), enc('F8_A'), 8, 'res');
    for (let i = 0; i < 1200; i++) tick(c);
    const saved = JSON.stringify(c);
    expect(hash(simulate(c))).toBe(hash(simulate(JSON.parse(saved))));
  });
});
