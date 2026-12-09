import { describe, expect, it } from 'vitest';
import { applySkillNow, createBattle, emptyBonus, simulate, tick, type BattleState, type PartyMember } from '../src/core/battle';
import { CLASSES, ENCOUNTERS, SKILLS } from '../src/core/data';
import { classGuide } from '../src/core/guide';
import { CLASS_WEAPON } from '../src/core/items';
import { rollKnight } from '../src/core/knight';
import { SUMMON_POOL } from '../src/core/meta';
import { Rng, seedState } from '../src/core/rng';
import { activeSynergies, applySynergies } from '../src/core/synergy';

const NEW = ['K041', 'K044', 'K045', 'K046', 'K047', 'K048', 'K049', 'K050'];
const enc = (id: string) => ENCOUNTERS.find(e => e.id === id)!;

function team(ids: string[], seed = 'd', level = 8, syn = false): PartyMember[] {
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
/** one clean hit of `skill` from p0 on the first foe (no crit, no dodge, no armour), damage dealt */
function blow(ids: string[], skill: string, prep: (s: BattleState) => void): number {
  const s = createBattle(team(ids), enc('F1_A'), 1, 'dk');
  const t = foes(s)[0];
  t.armor = 0; t.maxHp = 99999; t.hp = 99999;
  const me = unit(s, 'p0'); me.crit = 0; me.dex = 999;
  prep(s);
  const ev = applySkillNow(s, 'p0', skill, [t.id]);
  return ev.filter(e => e.t === 'damage' && e.unit === t.id).reduce((n, e) => n + (e.t === 'damage' ? e.amount + e.absorbed : 0), 0);
}

describe('Dark family data', () => {
  it('eight new dark knights: active + ultimate with kits, weapon, guide, summonable, stat budget', () => {
    for (const id of NEW) {
      const c = CLASSES[id];
      expect(c.family).toBe('dark');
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
    const roles = new Set(['K042', 'K043', ...NEW].map(id => CLASSES[id].role));
    for (const r of ['DPS', 'Tank', 'Support', 'Control']) expect(roles.has(r as never)).toBe(true);
    expect(activeSynergies(['K041', 'K044', 'K045', 'K047', 'K048']).find(x => x.def.family === 'dark')!.tiers.length).toBeGreaterThan(0);
  });
});

describe('Dark mechanics', () => {
  it('Finisher hits harder the lower the target', () => {
    const full = blow(['K050'], 'SK_EXEC_01', () => {});
    const low = blow(['K050'], 'SK_EXEC_01', s => { foes(s)[0].hp = 9999; });
    expect(low).toBeGreaterThan(full * 1.7);
  });

  it('Blood Edge hits harder the lower the blood knight', () => {
    const full = blow(['K044'], 'SK_BLOOD_01', () => {});
    const low = blow(['K044'], 'SK_BLOOD_01', s => { const me = unit(s, 'p0'); me.hp = Math.floor(me.maxHp * 0.25); });
    expect(low).toBeGreaterThan(full * 1.4);
  });

  it('Doom Mark detonates when it runs out, never later on a re-mark; a cleanse defuses it', () => {
    const s = createBattle(team(['K045']), enc('F1_A'), 1, 'doom');
    const t = foes(s)[0];
    t.hp = t.maxHp = 99999;
    applySkillNow(s, 'p0', 'SK_DOOM_01', [t.id]);
    const st = t.statuses.find(x => x.id === 'doom')!;
    expect(st.power).toBeGreaterThan(0);
    const left = st.time;
    applySkillNow(s, 'p0', 'SK_DOOM_01', [t.id]);
    expect(t.statuses.find(x => x.id === 'doom')!.time).toBe(left);
    for (const u of s.units) if (u.side === 'p') { u.alive = false; u.hp = 0; }
    s.units.push({ ...unit(s, 'p0'), id: 'p9', alive: true, hp: 999999, maxHp: 999999, patk: 0, matk: 0, x: -9999 });
    let boom = false;
    for (let i = 0; i < 200 && !boom; i++) boom = tick(s).some(e => e.t === 'damage' && e.unit === t.id && e.dot === 'doom');
    expect(boom).toBe(true);
    // cleansed: no blow
    const c = createBattle(team(['K045', 'K048']), enc('F1_A'), 1, 'doomc');
    const p1 = unit(c, 'p1');
    p1.statuses.push({ id: 'doom', time: 0.5, stacks: 1, power: 500, tick: 1 });
    applySkillNow(c, 'p1', 'SK_BROKEN_01');
    expect(p1.statuses.some(x => x.id === 'doom')).toBe(false);
  });

  it('Broken Oath gives more attack to those who carry debuffs', () => {
    const s = createBattle(team(['K048', 'K003']), enc('F1_A'), 1, 'oath');
    const p1 = unit(s, 'p1');
    p1.statuses.push({ id: 'poison', time: 9, stacks: 1, power: 5, tick: 1 }, { id: 'slow', time: 9, stacks: 1, power: 0, tick: 1 });
    applySkillNow(s, 'p0', 'SK_BROKEN_01');
    const a = unit(s, 'p0').buffs!.find(b => b.id === 'atk')!.pct;
    const b = p1.buffs!.find(x => x.id === 'atk')!.pct;
    expect(b).toBeCloseTo(a + 0.16, 5);
    expect(p1.statuses.length).toBe(1);
  });

  it('Dread Aura weakens nearby foes, guards the dread knight and draws the melee', () => {
    const s = createBattle(team(['K047']), enc('F1_A'), 1, 'dread');
    const me = unit(s, 'p0');
    const f = foes(s)[0];
    f.x = me.x + 40; f.y = me.y;
    const ev = applySkillNow(s, 'p0', 'SK_DREAD_01', [f.id]);
    expect(f.statuses.some(x => x.id === 'weaken')).toBe(true);
    expect(me.buffs?.some(b => b.id === 'guard')).toBe(true);
    expect(ev.some(e => e.t === 'taunt')).toBe(true);
  });

  it('a full dark party is deterministic and resumable', () => {
    const ids = ['K047', 'K041', 'K045', 'K046', 'K048'];
    const a = createBattle(team(ids, 'det', 8, true), enc('F10_BOSS'), 10, 'dd');
    const b = createBattle(team(ids, 'det', 8, true), enc('F10_BOSS'), 10, 'dd');
    expect(hash(simulate(a))).toBe(hash(simulate(b)));
    const c = createBattle(team(['K044', 'K049', 'K050', 'K046', 'K048'], 'det', 8, true), enc('F8_A'), 8, 'res');
    for (let i = 0; i < 1200; i++) tick(c);
    const saved = JSON.stringify(c);
    expect(hash(simulate(c))).toBe(hash(simulate(JSON.parse(saved))));
  });
});
