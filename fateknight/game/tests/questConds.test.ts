/**
 * Harder quest team conditions (owner's order, 13 Dec): roles, a single family, melee / ranged only, two knights at
 * most, how many conditions a rank carries, and that a condition never weakens the foes any more.
 */
import { describe, expect, it } from 'vitest';
import { CLASSES } from '../src/core/data';
import { rollKnight } from '../src/core/knight';
import { knightBlock, maxTeam, MODS, ROLES_ATTACK, ROLES_DEFENCE, teamBlock, type Conditions, type MissionType, type QuestSpec, type TeamKnight } from '../src/core/questBattle';
import { Rng, seedState } from '../src/core/rng';
import { newProfile, nextId, toRec, type Profile } from '../src/game/profile';
import {
  COND_COUNT, condLines, FLOOR_TILT, genCtx, genSpec, mysteryWrit, questFloor, RANK_MUL, TYPE_MUL, type GenCtx,
  FEASIBLE_MIN,
} from '../src/game/quests';

const NOW = Date.parse('2026-12-10T10:00:00+07:00');
const TYPES: MissionType[] = ['hunt', 'boss', 'escort', 'hold', 'restrict', 'twin', 'duel', 'ritual', 'cart', 'guard'];
const k = (classId: string, rarity = 0): TeamKnight => ({ classId, rarity, level: 10 });
const spec = (cond: Conditions, over: Partial<QuestSpec> = {}): QuestSpec => ({ type: 'hunt', zone: 'woods', tier: 10, hp: 1, atk: 1, waves: [], mods: [], cond, ...over });
const classOf = (pred: (c: (typeof CLASSES)[string]) => boolean) => Object.values(CLASSES).find(pred)!.id;

/** a roster of the given classes (a save's own fit knights, as genCtx sees them) */
function rosterOf(ids: string[], floor: number, seed = 'qc'): Profile {
  const p = newProfile(seed);
  p.roster = [];
  p.formation = [null, null, null, null, null];
  p.stats.highestFloor = floor;
  const r = new Rng(seedState(seed + 'r'));
  ids.forEach((c, i) => {
    const kn = toRec(p, rollKnight(r, c, nextId(p, 'k'), i % 3, 10));
    p.roster.push(kn);
    p.formation[i % 5] = kn.uuid;
  });
  return p;
}
const allClasses = Object.keys(CLASSES);
/** is there a legal party for this spec in the roster (two knights, or one where the mission takes one: quests.ts FEASIBLE_MIN) */
const hasParty = (s: QuestSpec, ctx: GenCtx) => {
  const fit = (ctx.roster ?? []).filter(x => !knightBlock(s.cond, x)).length;
  return fit > 0 && fit >= Math.min(FEASIBLE_MIN, maxTeam(s), ctx.roster!.length);
};
const nConds = (c: Conditions) => Object.values(c).filter(v => v !== undefined).length;

describe('teamBlock: the new conditions', () => {
  const tank = classOf(c => c.role === 'Tank' && c.range === 'melee'), dps = classOf(c => c.role === 'DPS' && c.family !== CLASSES[tank].family);
  const bow = classOf(c => c.range === 'ranged'), sword = classOf(c => c.range === 'melee' && c.role === 'DPS');
  const hybrid = classOf(c => c.role === 'Hybrid'), support = classOf(c => c.role === 'Support');

  it('roles: the defence line is Tank, the attackers DPS and Hybrid; the reason names the knight and its role in Thai', () => {
    expect(ROLES_DEFENCE).toEqual(['Tank']);
    expect(ROLES_ATTACK).toEqual(['DPS', 'Hybrid']);
    const def = spec({ roles: ROLES_DEFENCE }), att = spec({ roles: ROLES_ATTACK });
    expect(teamBlock(def, [k(tank)])).toBeUndefined();
    const why = teamBlock(def, [k(tank), k(dps)])!;
    expect(why).toContain('เฉพาะสายป้องกัน');
    expect(why).toContain(CLASSES[dps].nameTh);
    expect(why).toContain('โจมตี');
    expect(teamBlock(att, [k(dps), k(hybrid)])).toBeUndefined();
    expect(teamBlock(att, [k(dps), k(tank)])).toContain('เฉพาะสายโจมตี');
    expect(teamBlock(att, [k(support)])).toContain('สนับสนุน');
  });

  it('a single family: every other family is refused, with the family named', () => {
    const f = CLASSES[sword].family;
    const other = classOf(c => c.family !== f);
    expect(teamBlock(spec({ family: f }), [k(sword), k(classOf(c => c.family === f))])).toBeUndefined();
    const why = teamBlock(spec({ family: f }), [k(sword), k(other)])!;
    expect(why).toContain('เฉพาะอัศวินตระกูล');
    expect(why).toContain('เท่านั้น');
    expect(why).toContain(CLASSES[other].nameTh);
  });

  it('melee only / ranged only by the class range', () => {
    expect(teamBlock(spec({ rangeOnly: 'melee' }), [k(sword), k(tank)])).toBeUndefined();
    expect(teamBlock(spec({ rangeOnly: 'melee' }), [k(sword), k(bow)])).toContain('เฉพาะระยะประชิด');
    expect(teamBlock(spec({ rangeOnly: 'ranged' }), [k(bow)])).toBeUndefined();
    expect(teamBlock(spec({ rangeOnly: 'ranged' }), [k(bow), k(sword)])).toContain('เฉพาะระยะไกล');
  });

  it('every condition together: the first knight that breaks any of them is the reason; two knights at most', () => {
    const c: Conditions = { roles: ROLES_ATTACK, rangeOnly: 'ranged', maxKnights: 2 };
    expect(teamBlock(spec(c), [k(bow)])).toBeUndefined();
    expect(teamBlock(spec(c), [k(bow), k(bow), k(bow)])).toContain('ไม่เกิน 2');
    expect(teamBlock(spec(c), [k(bow), k(sword)])).toContain('ระยะไกล');
    expect(maxTeam(spec(c))).toBe(2);
    expect(knightBlock({}, k(sword))).toBeUndefined();
  });

  it('the writ card reads each one as a Thai line', () => {
    const lines = condLines({ roles: ROLES_DEFENCE, family: 'guardian', rangeOnly: 'melee', maxKnights: 2 });
    expect(lines).toContain('เฉพาะสายป้องกัน');
    expect(lines).toContain('เฉพาะระยะประชิด');
    expect(lines).toContain('ลงสนามได้ไม่เกิน 2 คน');
    expect(lines.some(l => l.startsWith('เฉพาะตระกูล') && l.endsWith('เท่านั้น'))).toBe(true);
    expect(condLines({ roles: ROLES_ATTACK })[0]).toContain('โจมตี');
  });
});

describe('generation', () => {
  it('conditions per rank: D 0, C 0-1, B 1, A 1-2, S 2-3, SS 3 (a restrict writ always has its own)', () => {
    expect(COND_COUNT).toEqual([[0, 0], [0, 1], [1, 1], [1, 2], [2, 3], [3, 3]]);
    const p = rosterOf(allClasses.filter((_, i) => i % 3 === 0), 40);
    const ctx = genCtx(p);
    const seen: Record<number, Set<number>> = {};
    for (let rank = 0; rank < 6; rank++) {
      seen[rank] = new Set();
      for (const type of TYPES) for (let i = 0; i < 40; i++) {
        const c = genSpec(new Rng(seedState(`cc-${rank}-${type}-${i}`)), ctx, type, rank, rank >= 3).spec.cond;
        const n = nConds(c);
        seen[rank].add(n);
        const [lo, hi] = COND_COUNT[rank];
        // a duel offers fewer kinds, a roster this size can always carry them
        expect(n, `${type} rank ${rank}`).toBeGreaterThanOrEqual(type === 'restrict' ? Math.max(1, lo) : lo - (type === 'duel' ? 1 : 0));
        expect(n, `${type} rank ${rank}`).toBeLessThanOrEqual(Math.max(hi, type === 'restrict' ? 1 : 0));
      }
    }
    expect([...seen[0]]).toEqual([0, 1].filter(n => seen[0].has(n)));
    expect(seen[1].has(0) && seen[1].has(1)).toBe(true);
    expect([...seen[2]].every(n => n === 1)).toBe(true);
    expect(seen[3].has(1) && seen[3].has(2)).toBe(true);
    expect(seen[4].has(2) && seen[4].has(3)).toBe(true);
    expect([...seen[5]].every(n => n >= 3 - 1)).toBe(true);
    expect(seen[5].has(3)).toBe(true);
  });

  it('never a condition the owner cannot satisfy: small rosters (3-5 knights, one family, or mixed) and a large one', () => {
    const fam = (f: string) => allClasses.filter(c => CLASSES[c].family === f);
    const rosters: [string, string[]][] = [
      ['3 guardians', fam('guardian').slice(0, 3)], ['5 martial', fam('martial').slice(0, 5)], ['4 ranged', fam('ranged').slice(0, 4)],
      ['5 dark', fam('dark').slice(0, 5)], ['3 mixed', [fam('holy')[0], fam('beast')[0], fam('dragon')[0]]],
      ['5 mixed', [fam('martial')[0], fam('guardian')[0], fam('holy')[0], fam('ranged')[0], fam('arcane')[0]]],
      ['40 knights', allClasses.slice(0, 40)],
    ];
    let withNew = 0;
    for (const [name, ids] of rosters) {
      const ctx = genCtx(rosterOf(ids, 45, name));
      for (let rank = 0; rank < 6; rank++) for (const type of TYPES) for (let i = 0; i < 25; i++) {
        const { spec: s } = genSpec(new Rng(seedState(`un-${name}-${rank}-${type}-${i}`)), ctx, type, rank, rank >= 3);
        expect(hasParty(s, ctx), `${name} ${type} rank ${rank}: ${JSON.stringify(s.cond)}`).toBe(true);
        if (s.cond.roles || s.cond.family || s.cond.rangeOnly) withNew++;
        // a single family never comes with the list; both never with nothing to satisfy them
        expect(!(s.cond.family && s.cond.families)).toBe(true);
      }
    }
    expect(withNew).toBeGreaterThan(500);
  });

  it('a single family only from rank A on, and only one the owner can fill a party from', () => {
    const fam = allClasses.filter(c => CLASSES[c].family === 'martial').slice(0, 5);
    const ctx = genCtx(rosterOf([...fam, allClasses.find(c => CLASSES[c].family === 'holy')!], 40));
    let single = 0;
    for (let rank = 0; rank < 6; rank++) for (const type of TYPES) for (let i = 0; i < 60; i++) {
      const sp = genSpec(new Rng(seedState(`fam-${rank}-${type}-${i}`)), ctx, type, rank, rank >= 3).spec;
      const c = sp.cond;
      if (!c.family) continue;
      single++;
      expect(rank).toBeGreaterThanOrEqual(3);
      // the owner has 5 martial knights and 1 holy one: holy only where a party is one knight (a duel, or at most 1 knight)
      expect(c.family === 'martial' || maxTeam(sp) === 1, `${type} ${JSON.stringify(c)}`).toBe(true);
    }
    expect(single).toBeGreaterThan(20);
  });

  it('roles / range that no owned class fits are never drawn (defence line + ranged only, tanks without tanks)', () => {
    const noTank = allClasses.filter(c => CLASSES[c].role !== 'Tank').slice(0, 12);
    const ctxA = genCtx(rosterOf(noTank, 45));
    const melee = allClasses.filter(c => CLASSES[c].range === 'melee').slice(0, 10);
    const ctxB = genCtx(rosterOf(melee, 45));
    for (let rank = 0; rank < 6; rank++) for (const type of TYPES) for (let i = 0; i < 40; i++) {
      const a = genSpec(new Rng(seedState(`nt-${rank}-${type}-${i}`)), ctxA, type, rank, rank >= 3).spec.cond;
      expect(a.roles?.includes('Tank') ?? false).toBe(false);
      const b = genSpec(new Rng(seedState(`nm-${rank}-${type}-${i}`)), ctxB, type, rank, rank >= 3).spec.cond;
      expect(b.rangeOnly).not.toBe('ranged');
    }
    // and the class-level contradiction alone (no roster known): no tank archer exists
    const none = allClasses.filter(c => CLASSES[c].role === 'Tank' && CLASSES[c].range === 'ranged');
    expect(none).toEqual([]);
    for (let i = 0; i < 300; i++) {
      const c = genSpec(new Rng(seedState(`cx-${i}`)), { seed: 'x', floor: 30, families: [] }, 'hunt', 5, true).spec.cond;
      expect(!(c.roles?.includes('Tank') && c.rangeOnly === 'ranged')).toBe(true);
    }
  });

  it('two knights at most appears on S and SS (never an escort, a convoy, a cart or a duel), 3 / 4 as before', () => {
    const ctx = genCtx(rosterOf(allClasses.slice(0, 30), 45));
    const count: Record<string, number> = {};
    for (let rank = 0; rank < 6; rank++) for (const type of TYPES) for (let i = 0; i < 80; i++) {
      const s = genSpec(new Rng(seedState(`mk-${rank}-${type}-${i}`)), ctx, type, rank, rank >= 3).spec;
      const m = s.cond.maxKnights;
      if (m === undefined) continue;
      count[m] = (count[m] ?? 0) + 1;
      if (m === 2) { expect(rank).toBeGreaterThanOrEqual(4); expect(['escort', 'guard', 'cart', 'duel']).not.toContain(type); }
      if (type === 'escort') expect(m).toBe(3);
      expect(m).toBeGreaterThanOrEqual(2);
      expect(maxTeam(s)).toBeGreaterThanOrEqual(1);
    }
    expect(count[2]).toBeGreaterThan(10);
    expect(count[3]).toBeGreaterThan(10);
    expect(count[4]).toBeGreaterThan(10);
  });

  it('is deterministic: the same stream and roster give the same writ; the roster is part of the key', () => {
    const ctx = genCtx(rosterOf(allClasses.slice(0, 20), 40));
    for (const type of TYPES) for (let rank = 0; rank < 6; rank++) {
      const a = genSpec(new Rng(seedState(`det-${type}-${rank}`)), ctx, type, rank, rank >= 3);
      const b = genSpec(new Rng(seedState(`det-${type}-${rank}`)), ctx, type, rank, rank >= 3);
      expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    }
  });

  it('conditions do not make the foes weaker any more: the strength is the rank, the type, the floor and the modifiers only', () => {
    const ctx = genCtx(rosterOf(allClasses.slice(0, 30), 40));
    let withCond = 0;
    for (let rank = 0; rank < 6; rank++) for (const type of TYPES) for (let i = 0; i < 20; i++) {
      const s = genSpec(new Rng(seedState(`str-${rank}-${type}-${i}`)), ctx, type, rank, rank >= 3).spec;
      const cost = s.mods.reduce((a, m) => a * (1 + MODS[m].cost), 1);
      const want = Math.round((type === 'guard' ? 0 : RANK_MUL[rank] * TYPE_MUL[type] * Math.pow(questFloor(40) / 20, FLOOR_TILT) / cost) * 1000) / 1000;
      if (type !== 'guard') expect(s.hp).toBe(want);
      if (nConds(s.cond)) withCond++;
    }
    expect(withCond).toBeGreaterThan(300);
  });

  it('mystery writs stay free of conditions, whatever the roster', () => {
    const p = rosterOf(allClasses.slice(0, 25), 40);
    for (let i = 0; i < 400; i++) {
      const w = mysteryWrit(p, `qc${i}`, 1 + (i % 40), 'boss', NOW);
      expect(w.spec.cond).toEqual({});
    }
  });
});
