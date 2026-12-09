import { describe, expect, it } from 'vitest';
import { applySkillNow, createBattle, emptyBonus, simulate, tick, type BattleState, type PartyMember } from '../src/core/battle';
import { CLASSES, ENCOUNTERS, SKILLS } from '../src/core/data';
import { classGuide } from '../src/core/guide';
import { CLASS_WEAPON } from '../src/core/items';
import { rollKnight } from '../src/core/knight';
import { SUMMON_POOL } from '../src/core/meta';
import { Rng, seedState } from '../src/core/rng';
import { activeSynergies, applySynergies } from '../src/core/synergy';

const NEW = ['K011', 'K012', 'K013', 'K014', 'K015', 'K016', 'K017', 'K018', 'K020'];
const enc = (id: string) => ENCOUNTERS.find(e => e.id === id)!;

function team(ids: string[], seed = 'g', level = 8, syn = false): PartyMember[] {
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
/** a foe that always connects and hits hard */
function brute(s: BattleState) {
  const f = foes(s)[0];
  f.dex = 999; f.patk = 400; f.crit = 0;
  return f;
}

describe('Guardian family data', () => {
  it('nine new guardian knights: active + ultimate with kits, weapon, guide, summonable, stat budget', () => {
    for (const id of NEW) {
      const c = CLASSES[id];
      expect(c.family).toBe('guardian');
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
    const roles = new Set(['K003', 'K019', ...NEW].map(id => CLASSES[id].role));
    for (const r of ['DPS', 'Tank', 'Support', 'Control']) expect(roles.has(r as never)).toBe(true);
    expect(activeSynergies(['K011', 'K012', 'K013', 'K015', 'K016']).find(x => x.def.family === 'guardian')!.tiers.length).toBe(3);
  });
});

describe('Guardian mechanics', () => {
  it('Mirror Guard bounces hits back, capped at 10% of the holder\'s max HP', () => {
    const s = createBattle(team(['K018']), enc('F1_A'), 1, 'mirror');
    const me = unit(s, 'p0');
    me.hp = me.maxHp = 5000;
    applySkillNow(s, 'p0', 'SK_MIRROR_01');
    expect(me.buffs?.some(b => b.id === 'reflect')).toBe(true);
    const f = brute(s);
    f.hp = f.maxHp = 99999;
    const ev = applySkillNow(s, f.id, f.basic, ['p0']);
    const back = ev.find(e => e.t === 'damage' && e.unit === f.id && e.reflect);
    expect(back).toBeTruthy();
    if (back?.t === 'damage') expect(back.amount + back.absorbed).toBeLessThanOrEqual(Math.floor(me.maxHp * 0.1));
  });

  it('Tower Shield softens ranged blows only', () => {
    const run = (shelter: boolean, melee: boolean) => {
      const s = createBattle(team(['K017']), enc('F1_A'), 1, 'tower');
      const f = brute(s);
      f.melee = melee;
      if (shelter) applySkillNow(s, 'p0', 'SK_TOWER_01');
      const d = applySkillNow(s, f.id, f.basic, ['p0']).find(e => e.t === 'damage' && e.unit === 'p0');
      return d?.t === 'damage' ? d.amount + d.absorbed : 0;
    };
    expect(run(true, false)).toBeLessThan(run(false, false) * 0.8);
    expect(run(true, true)).toBe(run(false, true));
  });

  it('Last Stand holds the immortal knight at 1 HP once, then the charge is gone', () => {
    const s = createBattle(team(['K020']), enc('F1_A'), 1, 'last');
    const me = unit(s, 'p0');
    applySkillNow(s, 'p0', 'SK_LAST_01');
    me.buffs = me.buffs!.filter(b => b.id !== 'guard');
    me.hp = 5; me.barrier = 0; me.ddCharges = 0;
    const f = brute(s);
    const ev = applySkillNow(s, f.id, f.basic, ['p0']);
    expect(ev.some(e => e.t === 'undying' && e.unit === 'p0')).toBe(true);
    expect(me.hp).toBe(1);
    expect(me.alive).toBe(true);
    expect(me.buffs?.some(b => b.id === 'undying')).toBe(false);
    applySkillNow(s, f.id, f.basic, ['p0']);
    expect(me.alive).toBe(false);
  });

  it('Watch: the sentinel strikes back at a foe that hits a nearby ally, once per second', () => {
    const s = createBattle(team(['K014', 'K003']), enc('F1_A'), 1, 'watch');
    const f = brute(s);
    f.hp = f.maxHp = 99999;
    applySkillNow(s, 'p0', 'SK_WATCH_01', [f.id]);
    expect(unit(s, 'p0').buffs?.some(b => b.id === 'vigil')).toBe(true);
    const p0 = unit(s, 'p0'), p1 = unit(s, 'p1');
    f.x = p1.x + 30; f.y = p1.y; p0.x = p1.x; p0.y = p1.y + 20;
    const ev = applySkillNow(s, f.id, f.basic, ['p1']);
    expect(ev.some(e => e.t === 'counter' && e.unit === 'p0' && e.target === f.id)).toBe(true);
    expect(ev.some(e => e.t === 'damage' && e.unit === f.id && e.source === 'p0')).toBe(true);
    // cooling down: the next blow right away is not answered; hits on the sentinel itself never are
    expect(applySkillNow(s, f.id, f.basic, ['p1']).some(e => e.t === 'counter')).toBe(false);
    p0.vigilCd = 0;
    expect(applySkillNow(s, f.id, f.basic, ['p0']).some(e => e.t === 'counter')).toBe(false);
  });

  it('Raise Wall and Citadel cover the front line only', () => {
    const s = createBattle(team(['K012', 'K011', 'K015', 'K021', 'K062']), enc('F1_A'), 1, 'wall');
    applySkillNow(s, 'p2', 'SK_WALL_01');
    expect(unit(s, 'p0').barrier).toBeGreaterThan(0);
    expect(unit(s, 'p1').barrier).toBeGreaterThan(0);
    expect(unit(s, 'p3').barrier).toBe(0);
    applySkillNow(s, 'p0', 'SK_FORT_U');
    expect(unit(s, 'p1').buffs?.some(b => b.id === 'guard')).toBe(true);
    expect(unit(s, 'p4').buffs?.some(b => b.id === 'guard') ?? false).toBe(false);
  });

  it('a full guardian party is deterministic and resumable', () => {
    const ids = ['K012', 'K013', 'K016', 'K014', 'K020'];
    const a = createBattle(team(ids, 'det', 8, true), enc('F10_BOSS'), 10, 'gg');
    const b = createBattle(team(ids, 'det', 8, true), enc('F10_BOSS'), 10, 'gg');
    expect(hash(simulate(a))).toBe(hash(simulate(b)));
    const c = createBattle(team(['K011', 'K018', 'K015', 'K017', 'K013'], 'det', 8, true), enc('F8_A'), 8, 'res');
    for (let i = 0; i < 1200; i++) tick(c);
    const saved = JSON.stringify(c);
    expect(hash(simulate(c))).toBe(hash(simulate(JSON.parse(saved))));
  });
});
