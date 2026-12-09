import { describe, expect, it } from 'vitest';
import { applySkillNow, createBattle, emptyBonus, simulate, tick, type BattleState, type PartyMember } from '../src/core/battle';
import { CLASSES, ENCOUNTERS, SKILLS } from '../src/core/data';
import { classGuide } from '../src/core/guide';
import { CLASS_WEAPON } from '../src/core/items';
import { rollKnight } from '../src/core/knight';
import { SUMMON_POOL } from '../src/core/meta';
import { Rng, seedState } from '../src/core/rng';
import { activeSynergies, applySynergies } from '../src/core/synergy';

const NEW = ['K002', 'K005', 'K006', 'K007', 'K008', 'K009', 'K010'];
const enc = (id: string) => ENCOUNTERS.find(e => e.id === id)!;

function team(ids: string[], seed = 'm', level = 8, syn = false): PartyMember[] {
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

describe('Martial family data', () => {
  it('seven new martial knights: active + ultimate with kits, weapon, guide, summonable, stat budget', () => {
    for (const id of NEW) {
      const c = CLASSES[id];
      expect(c.family).toBe('martial');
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
    // the family covers every job: attackers, a defender, a support and a controller
    const roles = new Set(['K001', 'K004', ...NEW].map(id => CLASSES[id].role));
    for (const r of ['DPS', 'Tank', 'Support', 'Control']) expect(roles.has(r as never)).toBe(true);
    // nine martial knights in play reach the 5-piece synergy
    expect(activeSynergies(['K001', 'K002', 'K004', 'K005', 'K007']).find(x => x.def.family === 'martial')!.tiers.length).toBe(3);
  });
});

describe('Martial mechanics', () => {
  it('Hook drags a back-line foe in front of the halberdier and breaks its wind-up', () => {
    const s = createBattle(team(['K006']), enc('F3_A'), 3, 'hook');
    const me = unit(s, 'p0');
    const back = foes(s).find(e => e.slot >= 2)!;
    back.action = { skill: back.basic, targets: [me.id], t: 0, windup: 1, total: 2, resolved: false };
    const far = Math.abs(back.x - me.x);
    const ev = applySkillNow(s, 'p0', 'SK_HALB_01', [back.id]);
    expect(ev.some(e => e.t === 'pull' && e.unit === back.id)).toBe(true);
    expect(ev.some(e => e.t === 'interrupt' && e.unit === back.id)).toBe(true);
    expect(Math.abs(back.x - me.x)).toBeLessThan(far);
    expect(Math.abs(back.x - me.x)).toBeLessThan(40);
    expect(back.statuses.some(x => x.id === 'slow')).toBe(true);
  });

  it('bosses are never hooked', () => {
    const s = createBattle(team(['K006']), enc('F10_BOSS'), 10, 'hookb');
    const boss = foes(s).find(e => e.boss)!;
    const x = boss.x;
    const ev = applySkillNow(s, 'p0', 'SK_HALB_01', [boss.id]);
    expect(ev.some(e => e.t === 'pull')).toBe(false);
    expect(boss.x).toBe(x);
  });

  it('Sunder cracks armour: the same blow lands harder on a sundered target', () => {
    const mk = () => createBattle(team(['K007']), enc('F1_A'), 1, 'sund');
    const a = mk(), b = mk();
    const ta = foes(a)[0], tb = foes(b)[0];
    ta.armor = tb.armor = 80;
    unit(a, 'p0').crit = 0; unit(b, 'p0').crit = 0;
    tb.statuses.push({ id: 'sunder', time: 9, stacks: 1, power: 0, tick: 1 });
    const da = applySkillNow(a, 'p0', 'BASIC_MELEE', [ta.id]).find(x => x.t === 'damage');
    const db = applySkillNow(b, 'p0', 'BASIC_MELEE', [tb.id]).find(x => x.t === 'damage');
    if (da?.t === 'damage' && db?.t === 'damage') expect(db.amount).toBeGreaterThan(da.amount);
    const ev = applySkillNow(a, 'p0', 'SK_AXE_01', [ta.id]);
    expect(ev.some(e => e.t === 'status' && e.status === 'sunder' && e.on)).toBe(true);
  });

  it('Chain Swing knocks away barriers and damage-reduction buffs before it hits', () => {
    const s = createBattle(team(['K009']), enc('F1_A'), 1, 'strip');
    const t = foes(s)[0];
    t.barrier = 50;
    t.buffs = [{ id: 'guard', pct: 0.3, time: 9 }];
    const ev = applySkillNow(s, 'p0', 'SK_FLAIL_01', [t.id]);
    expect(ev.some(e => e.t === 'strip' && e.unit === t.id && e.barrier === 50)).toBe(true);
    expect(t.barrier).toBe(0);
    expect(t.buffs.some(b => b.id === 'guard')).toBe(false);
    const hit = ev.find(e => e.t === 'damage' && e.unit === t.id);
    if (hit?.t === 'damage') expect(hit.absorbed).toBe(0);
  });

  it('Crush staggers and braces the hammer knight; Banner of Valor raises the whole team\'s attack', () => {
    const s = createBattle(team(['K008', 'K005', 'K001']), enc('F1_A'), 1, 'crush');
    const t = foes(s)[0];
    applySkillNow(s, 'p0', 'SK_HAMMER_01', [t.id]);
    expect(t.statuses.some(x => x.id === 'stagger')).toBe(true);
    expect(unit(s, 'p0').buffs?.some(b => b.id === 'guard')).toBe(true);
    applySkillNow(s, 'p1', 'SK_LANCE_U');
    for (const id of ['p0', 'p1', 'p2']) expect(unit(s, id).buffs?.find(b => b.id === 'atk')?.pct).toBeCloseTo(0.15);
  });

  it('Combo Fist lands three blows and fires up the gauntlet knight', () => {
    const s = createBattle(team(['K010']), enc('F1_A'), 1, 'fist');
    const t = foes(s)[0];
    t.hp = t.maxHp = 99999;
    const ev = applySkillNow(s, 'p0', 'SK_FIST_01', [t.id]);
    expect(ev.filter(e => (e.t === 'damage' || e.t === 'miss') && e.unit === t.id).length).toBe(3);
    expect(unit(s, 'p0').buffs?.some(b => b.id === 'atk')).toBe(true);
  });

  it('a full martial party is deterministic and resumable', () => {
    const ids = ['K008', 'K002', 'K005', 'K006', 'K010'];
    const a = createBattle(team(ids, 'det', 8, true), enc('F10_BOSS'), 10, 'mm');
    const b = createBattle(team(ids, 'det', 8, true), enc('F10_BOSS'), 10, 'mm');
    expect(hash(simulate(a))).toBe(hash(simulate(b)));
    const c = createBattle(team(['K009', 'K007', 'K005', 'K006', 'K004'], 'det', 8, true), enc('F8_A'), 8, 'res');
    for (let i = 0; i < 1200; i++) tick(c);
    const saved = JSON.stringify(c);
    expect(hash(simulate(c))).toBe(hash(simulate(JSON.parse(saved))));
  });
});
