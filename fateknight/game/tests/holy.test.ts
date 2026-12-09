import { describe, expect, it } from 'vitest';
import { applySkillNow, createBattle, emptyBonus, simulate, tick, type BattleState, type PartyMember } from '../src/core/battle';
import { CLASSES, ENCOUNTERS, SKILLS } from '../src/core/data';
import { classGuide } from '../src/core/guide';
import { CLASS_WEAPON } from '../src/core/items';
import { rollKnight } from '../src/core/knight';
import { SUMMON_POOL } from '../src/core/meta';
import { Rng, seedState } from '../src/core/rng';
import { activeSynergies, applySynergies } from '../src/core/synergy';

const NEW = ['K032', 'K033', 'K034', 'K035', 'K036', 'K037', 'K039', 'K040'];
const enc = (id: string) => ENCOUNTERS.find(e => e.id === id)!;

function team(ids: string[], seed = 'h', level = 8, syn = false): PartyMember[] {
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

describe('Holy family data', () => {
  it('eight new holy knights: active + ultimate with kits, weapon, guide, summonable, stat budget', () => {
    for (const id of NEW) {
      const c = CLASSES[id];
      expect(c.family).toBe('holy');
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
    const roles = new Set(['K031', 'K038', ...NEW].map(id => CLASSES[id].role));
    for (const r of ['DPS', 'Hybrid', 'Support', 'Control']) expect(roles.has(r as never)).toBe(true);
    expect(activeSynergies(['K031', 'K032', 'K034', 'K036', 'K040']).find(x => x.def.family === 'holy')!.tiers.length).toBe(3);
  });
});

describe('Holy mechanics', () => {
  it('Holy Strike lands harder on the undead', () => {
    // F1_A holds hollow squires (undead); F6 woods foes are living
    const strike = (encId: string, undead: boolean) => {
      const s = createBattle(team(['K032']), enc(encId), 1, 'holy');
      const t = foes(s)[0];
      t.armor = 0; t.hp = t.maxHp = 99999;
      const me = unit(s, 'p0'); me.crit = 0; me.dex = 999;
      const ev = applySkillNow(s, 'p0', 'SK_CRUSADE_01', [t.id]);
      const d = ev.find(e => e.t === 'damage' && e.unit === t.id);
      return { dmg: d?.t === 'damage' ? d.amount + d.absorbed : 0, undead, atk: me.patk };
    };
    const a = strike('F1_A', true);
    const living = ENCOUNTERS.find(e => e.slots.every(x => !x || !['E_HOLLOW_SQUIRE', 'E_GRAVE_ARCHER', 'E_BONE_GUARD'].includes(x)))!;
    const b = strike(living.id, false);
    expect(a.dmg / a.atk).toBeGreaterThan((b.dmg / b.atk) * 1.3);
  });

  it('Spell Seal silences: the foe drops its wind-up and only swings basics; bosses are only delayed', () => {
    const s = createBattle(team(['K033']), enc('F8_A'), 8, 'seal');
    const caster = foes(s).find(e => e.skills.length)!;
    caster.action = { skill: caster.skills[0], targets: ['p0'], t: 0, windup: 1, total: 2, resolved: false };
    const ev = applySkillNow(s, 'p0', 'SK_SEAL_01', [caster.id]);
    expect(caster.statuses.some(x => x.id === 'silence')).toBe(true);
    expect(ev.some(e => e.t === 'interrupt' && e.unit === caster.id)).toBe(true);
    const b = createBattle(team(['K033']), enc('F10_BOSS'), 10, 'sealb');
    const boss = foes(b).find(e => e.boss)!;
    const next = boss.pattern!.next;
    applySkillNow(b, 'p0', 'SK_SEAL_01', [boss.id]);
    expect(boss.statuses.some(x => x.id === 'silence')).toBe(false);
    expect(boss.pattern!.next).toBeGreaterThan(next);
  });

  it('Dawn Aura regenerates the team every second', () => {
    const s = createBattle(team(['K034', 'K003']), enc('F1_A'), 1, 'dawn');
    applySkillNow(s, 'p0', 'SK_DAWN_01');
    const p1 = unit(s, 'p1');
    expect(p1.buffs?.some(b => b.id === 'regen')).toBe(true);
    for (const f of foes(s)) { f.alive = false; f.hp = 0; }
    s.units.push({ ...foes(createBattle(team(['K034']), enc('F1_A'), 1, 'x'))[0], id: 'e9', patk: 0, matk: 0 });
    p1.hp = 10;
    for (let i = 0; i < 130; i++) tick(s);
    expect(p1.hp).toBeGreaterThan(10 + Math.floor(p1.maxHp * 0.015));
  });

  it('Divine Oath shields the divine knight and answers each blow', () => {
    const s = createBattle(team(['K040']), enc('F1_A'), 1, 'oath');
    applySkillNow(s, 'p0', 'SK_DOATH_01');
    const me = unit(s, 'p0');
    expect(me.barrier).toBeGreaterThan(0);
    const f = foes(s)[0];
    f.dex = 999; f.hp = f.maxHp = 9999;
    f.x = me.x + 30; f.y = me.y;
    const ev = applySkillNow(s, f.id, f.basic, ['p0']);
    expect(ev.some(e => e.t === 'counter' && e.unit === 'p0' && e.target === f.id)).toBe(true);
  });

  it('Purify lifts two debuffs and heals', () => {
    const s = createBattle(team(['K039', 'K003']), enc('F1_A'), 1, 'pure');
    const p1 = unit(s, 'p1');
    p1.hp = Math.floor(p1.maxHp / 2);
    p1.statuses.push({ id: 'poison', time: 9, stacks: 1, power: 5, tick: 1 }, { id: 'slow', time: 9, stacks: 1, power: 0, tick: 1 });
    const hp = p1.hp;
    applySkillNow(s, 'p0', 'SK_PURIFY_01', ['p1']);
    expect(p1.statuses.length).toBe(0);
    expect(p1.hp).toBeGreaterThan(hp);
  });

  it('a full holy party is deterministic and resumable', () => {
    const ids = ['K040', 'K036', 'K039', 'K037', 'K034'];
    const a = createBattle(team(ids, 'det', 8, true), enc('F10_BOSS'), 10, 'hh');
    const b = createBattle(team(ids, 'det', 8, true), enc('F10_BOSS'), 10, 'hh');
    expect(hash(simulate(a))).toBe(hash(simulate(b)));
    const c = createBattle(team(['K040', 'K032', 'K033', 'K035', 'K039'], 'det', 8, true), enc('F8_A'), 8, 'res');
    for (let i = 0; i < 1200; i++) tick(c);
    const saved = JSON.stringify(c);
    expect(hash(simulate(c))).toBe(hash(simulate(JSON.parse(saved))));
  });
});
