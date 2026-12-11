import { describe, expect, test } from 'vitest';
import { createBattle, emptyBonus, simulate, type PartyMember } from '../src/core/battle';
import { AWAKEN_MAX, AWAKEN_STEPS, applyAwakening, nextAwaken } from '../src/core/awakening';
import { CLASSES } from '../src/core/data';
import { rollKnight, type KnightInstance } from '../src/core/knight';
import { SUMMON_POOL } from '../src/core/meta';
import { Rng, seedState } from '../src/core/rng';
import { createSpar, sparWinner } from '../src/core/spar';
import { applySynergies } from '../src/core/synergy';
import { CREST_PCT, firstClearReward, TRIAL_MIN_FAMILY, TRIAL_STAGES, trialExp, trialFamilies, trialTeamBlock } from '../src/core/trials';
import { awaken, awakenBlock, awakenMaterials } from '../src/game/awaken';
import { bonusFor, knight, migrateProfile, newProfile, nextId, rng, commitRng, toRec, type KnightRec, type Profile } from '../src/game/profile';
import { chooseNode, finishBattle, startRun } from '../src/game/tower';
import {
  cleanSheets, earnToken, finishTraining, setSheet, sparPreview, startSpar, startTrial, trialBlock, TOKEN_CAP,
} from '../src/game/training';

/** add a knight of a class to the roster (level, rarity) and return it */
function add(p: Profile, classId: string, level = 10, rarity = 1): KnightRec {
  const r = rng(p);
  const k = toRec(p, rollKnight(r, classId, nextId(p, 'k'), rarity, level));
  commitRng(p, r);
  p.roster.push(k);
  p.rosterCap = Math.max(p.rosterCap, p.roster.length);
  return k;
}

/** a profile with two 3-knight teams on the spar sheets */
function sparProfile(seed = 'spar'): { p: Profile; a: KnightRec[]; b: KnightRec[] } {
  const p = newProfile(seed);
  p.stats.highestFloor = 20;
  const a = [add(p, 'K003', 12), add(p, 'K001', 12), add(p, 'K031', 12)];
  const b = [add(p, 'K019', 12), add(p, 'K042', 12), add(p, 'K064', 12)];
  a.forEach((k, i) => setSheet(p, 'sparA', [0, 1, 2][i], k.uuid));
  b.forEach((k, i) => setSheet(p, 'sparB', [0, 1, 2][i], k.uuid));
  return { p, a, b };
}

const snapshot = (k: KnightRec) => JSON.stringify({ life: k.life, gear: k.gear, career: k.career, fate: k.fate, rarity: k.rarity, awaken: k.awaken });

describe('camp sparring (ประลองในค่าย)', () => {
  test('team B is fielded as real knights on the enemy side, mirrored', () => {
    const { p } = sparProfile();
    const party = (sheet: (string | null)[]): PartyMember[] => sheet.flatMap((u, slot) => {
      const k = u ? knight(p, u) : undefined;
      return k ? [{ knight: k, slot, bonus: bonusFor(p, k) }] : [];
    });
    const A = party(p.train.sparA), B = party(p.train.sparB);
    const s = createSpar(A, B, 'x');
    const alone = createBattle(B, { id: 'n', slots: [null, null, null, null, null] }, 1, 'x');
    // the same fight with the teams swapped: team B on the player side carries the same PvP adjustments
    const flip = createSpar(B, A, 'x');
    const foes = s.units.filter(u => u.side === 'e');
    expect(foes).toHaveLength(3);
    for (const u of foes) {
      const twin = alone.units.find(x => x.knightUuid === u.knightUuid)!;
      expect(u.id).toBe(`e${twin.slot}`);
      expect(u.x).toBe(640 - twin.x);
      expect(u.face).toBe(-1);
      // same stats and skills as on the player side (of the same fight swapped: the PvP rules adjust both alike)
      const own = flip.units.find(x => x.side === 'p' && x.knightUuid === u.knightUuid)!;
      expect([u.maxHp, u.patk, u.matk, u.armor, u.resist, u.skills, u.ultimate, u.basic]).toEqual([own.maxHp, own.patk, own.matk, own.armor, own.resist, own.skills, own.ultimate, own.basic]);
      expect([u.armor, u.resist, u.skills, u.basic]).toEqual([twin.armor, twin.resist, twin.skills, twin.basic]);
      expect(u.ddCharges).toBe(0);
    }
    expect(s.mirror).toBe(true);
    simulate(s);
    expect(sparWinner(s)).toBeDefined();
  });

  test('a spar leaves both teams unharmed and pays EXP to both, winners more', () => {
    const { p, a, b } = sparProfile();
    const before = [...a, ...b].map(snapshot);
    const xp0 = [...a, ...b].map(k => [k.level, k.xp]);
    const roster0 = p.roster.length, fallen0 = p.fallen.length, items0 = p.items.length;
    expect(p.train.tokens).toBe(3);
    const pv = sparPreview(p);
    expect(startSpar(p).ok).toBe(true);
    expect(p.train.tokens).toBe(2);
    simulate(p.train.battle!.state);
    // somebody went down in there (a fight to the end), yet nobody is hurt outside
    expect(p.train.battle!.state.units.some(u => !u.alive)).toBe(true);
    const rep = finishTraining(p)!;
    expect(p.train.battle).toBeUndefined();
    expect([...a, ...b].map(snapshot)).toEqual(before);
    expect(p.roster.length).toBe(roster0);
    expect(p.fallen.length).toBe(fallen0);
    expect(p.items.length).toBe(items0);
    const gained = [...a, ...b].map((k, i) => (k.level !== xp0[i][0] || k.xp !== xp0[i][1]));
    expect(gained.every(Boolean)).toBe(true);
    expect(rep.rows).toHaveLength(6);
    const won = rep.rows.filter(r => r.side === rep.winner), lost = rep.rows.filter(r => r.side !== rep.winner);
    expect(rep.winner === 'A' || rep.winner === 'B').toBe(true);
    expect(won[0].exp).toBeGreaterThan(lost[0].exp);
    expect(won[0].exp).toBe(rep.winner === 'A' ? pv.a.win : pv.b.win);
    expect(lost[0].exp).toBe(rep.winner === 'A' ? pv.b.lose : pv.a.lose);
  });

  test('a practice spar is free and pays nothing', () => {
    const { p, a } = sparProfile('practice');
    p.train.tokens = 0;
    expect(startSpar(p).ok).toBe(false);
    expect(startSpar(p, true).ok).toBe(true);
    simulate(p.train.battle!.state);
    const xp = a.map(k => k.xp);
    const rep = finishTraining(p)!;
    expect(rep.practice).toBe(true);
    expect(a.map(k => k.xp)).toEqual(xp);
    expect(p.train.tokens).toBe(0);
  });

  test('a knight is never on both teams', () => {
    const { p, a } = sparProfile('both');
    setSheet(p, 'sparB', 4, a[0].uuid);
    expect(p.train.sparB[4]).toBe(a[0].uuid);
    expect(p.train.sparA.includes(a[0].uuid)).toBe(false);
  });

  test('spar EXP stays under the tower battle that earned the token', () => {
    const { p } = sparProfile('budget');
    const pv = sparPreview(p);
    const pool = (pv.a.win + pv.b.lose) * 3; // both 3-knight teams
    const tower = Math.round((35 + 12 * pv.level + 2 * pv.level * pv.level) * 2.5);
    expect(pool).toBeLessThan(tower);
  });
});

describe('training tokens', () => {
  test('earned per tower win, capped', () => {
    const p = newProfile('tok');
    p.train.tokens = 0;
    for (let i = 0; i < TOKEN_CAP + 3; i++) earnToken(p);
    expect(p.train.tokens).toBe(TOKEN_CAP);
  });

  test('a won tower battle grants one', () => {
    const p = newProfile('tok-tower');
    p.train.tokens = 1;
    startRun(p);
    chooseNode(p, 0);
    simulate(p.run!.battle!.state);
    const rep = finishBattle(p);
    expect(rep.won).toBe(true);
    expect(rep.token).toBe(true);
    expect(p.train.tokens).toBe(2);
  });

  test('no training while climbing', () => {
    const { p } = sparProfile('climb');
    startRun(p);
    expect(startSpar(p).ok).toBe(false);
  });
});

describe('family trials (ทดสอบประจำตระกูล)', () => {
  test('ladders exist exactly for families with summonable knights, and pick up new ones', () => {
    const fams = trialFamilies().map(f => f.id).sort();
    expect(fams).toEqual([...new Set(SUMMON_POOL.map(c => CLASSES[c].family))].sort());
    // another developer adds a family: it gets a ladder with no change in the trial code
    CLASSES.KTEST = { ...CLASSES.K001, id: 'KTEST', family: 'testfam' };
    SUMMON_POOL.push('KTEST');
    try {
      expect(trialFamilies().some(f => f.id === 'testfam')).toBe(true);
    } finally {
      SUMMON_POOL.pop();
      delete CLASSES.KTEST;
    }
  });

  test(`team rule: at least ${TRIAL_MIN_FAMILY} of the family`, () => {
    expect(trialTeamBlock(['K001', 'K004'], 'martial')).toBeDefined();
    expect(trialTeamBlock(['K001', 'K004', 'K003', 'K031', 'K021'], 'martial')).toBeDefined();
    expect(trialTeamBlock(['K001', 'K004', 'K001'], 'martial')).toBeUndefined();
    expect(trialTeamBlock(['K001', 'K004', 'K001', 'K031', 'K021'], 'martial')).toBeUndefined();
    expect(trialTeamBlock([], 'martial')).toBeDefined();
  });

  test('first clear pays once; replays cost a token; stages unlock in order; nobody is harmed', () => {
    const p = newProfile('trial');
    const team = [add(p, 'K001', 30, 3), add(p, 'K004', 30, 3), add(p, 'K001', 30, 3), add(p, 'K031', 30, 3), add(p, 'K003', 30, 3)];
    team.forEach((k, i) => setSheet(p, 'trialTeam', i, k.uuid));
    expect(trialBlock(p, 'martial', 2)).toMatch(/ด่าน 1/);
    const before = team.map(snapshot);
    const fs0 = p.res.fateStones, xc0 = p.res.expCrystals, gold0 = p.res.gold, tokens0 = p.train.tokens;
    expect(startTrial(p, 'martial', 1).ok).toBe(true);
    expect(p.train.tokens).toBe(tokens0); // a first attempt is free
    simulate(p.train.battle!.state);
    const rep = finishTraining(p)!;
    expect(rep.winner).toBe('A');
    const r1 = firstClearReward(1);
    expect(rep.firstClear).toEqual(r1);
    expect(p.res.fateStones).toBe(fs0 + r1.fateStones);
    expect(p.res.expCrystals).toBe(xc0 + r1.expCrystals);
    expect(p.res.gold).toBe(gold0 + rep.gold!);
    expect(p.train.trials.martial).toBe(1);
    expect(team.map(snapshot)).toEqual(before);
    expect(rep.rows.every(r => r.exp === Math.floor(trialExp(TRIAL_STAGES[0]) / 5))).toBe(true);
    // replay: costs a token, no second first-clear reward
    expect(startTrial(p, 'martial', 1).ok).toBe(true);
    expect(p.train.tokens).toBe(tokens0 - 1);
    simulate(p.train.battle!.state);
    const again = finishTraining(p)!;
    expect(again.firstClear).toBeUndefined();
    expect(p.res.fateStones).toBe(fs0 + r1.fateStones);
    p.train.tokens = 0;
    expect(trialBlock(p, 'martial', 1)).toMatch(/ตรา/);
    expect(trialBlock(p, 'martial', 2)).toBeUndefined(); // the next stage is free
  });

  test('a lost trial costs nothing and kills nobody', () => {
    const p = newProfile('trial-loss');
    const team = [add(p, 'K001', 1, 0), add(p, 'K004', 1, 0), add(p, 'K001', 1, 0)];
    team.forEach((k, i) => setSheet(p, 'trialTeam', i, k.uuid));
    p.train.trials.martial = 9;
    expect(startTrial(p, 'martial', 10).ok).toBe(true);
    simulate(p.train.battle!.state);
    expect(p.train.battle!.state.units.filter(u => u.side === 'p').every(u => !u.alive)).toBe(true);
    const rep = finishTraining(p)!;
    expect(rep.winner).toBe('B');
    expect(p.roster.length).toBe(6);
    expect(p.fallen).toHaveLength(0);
    expect(team.every(k => k.life === 'healthy' && k.level === 1)).toBe(true);
    expect(p.train.trials.martial).toBe(9);
  });

  test('crests: stage 5 and 10 give the family a permanent bonus', () => {
    const p = newProfile('crest');
    const sword = add(p, 'K001'), bow = add(p, 'K021');
    const hp0 = bonusFor(p, sword).hpPct, bowHp0 = bonusFor(p, bow).hpPct;
    p.train.trials.martial = 5;
    expect(bonusFor(p, sword).hpPct).toBeCloseTo(hp0 + CREST_PCT);
    expect(bonusFor(p, bow).hpPct).toBeCloseTo(bowHp0);
    p.train.trials.martial = 10;
    expect(bonusFor(p, sword).atkPct).toBeCloseTo(bonusFor(p, bow).atkPct + 2 * CREST_PCT);
    expect(firstClearReward(5).crest && firstClearReward(10).crest && !firstClearReward(4).crest).toBe(true);
  });

  test('trial rewards stay under a tower battle at the recommended level', () => {
    for (const st of TRIAL_STAGES) {
      const tower = Math.round((35 + 12 * st.level + 2 * st.level * st.level) * 2.5 * (st.boss ? 2.5 : 1));
      expect(trialExp(st)).toBeLessThan(tower);
    }
  });
});

describe('awakening (ตื่นด้วยพลังซ้ำ)', () => {
  function awakenProfile() {
    const p = newProfile('awaken');
    p.res.gold = 100000; p.res.fateStones = 50;
    const main = add(p, 'K001', 20, 3);
    const dupes = [0, 1, 2, 4, 6, 0].map(r => add(p, 'K001', 5, r));
    const other = add(p, 'K003', 5, 0);
    return { p, main, dupes, other };
  }

  test('only same-class, unlocked knights can be absorbed; any rarity counts', () => {
    const { p, main, dupes, other } = awakenProfile();
    const same = p.roster.filter(k => k.classId === main.classId && k.uuid !== main.uuid).map(k => k.uuid); // dupes + any starter copy
    expect(dupes.every(d => same.includes(d.uuid))).toBe(true);
    expect(awakenMaterials(p, main.uuid).map(k => k.uuid).sort()).toEqual(same.sort());
    expect(awakenBlock(p, main.uuid, other.uuid)).toMatch(/เหมือนกัน/);
    dupes[0].locked = true;
    expect(awaken(p, main.uuid, dupes[0].uuid).ok).toBe(false);
    expect(awaken(p, main.uuid, dupes[3].uuid).ok).toBe(true); // a higher-rarity copy is allowed
  });

  test('absorbing consumes the duplicate, returns its gear and pays the next step', () => {
    const { p, main, dupes } = awakenProfile();
    const mat = dupes[1];
    const it = p.items[0];
    mat.gear.main = it.id;
    p.formation[4] = mat.uuid;
    setSheet(p, 'sparB', 0, mat.uuid);
    const gold = p.res.gold, fs = p.res.fateStones;
    const r = awaken(p, main.uuid, mat.uuid);
    expect(r.ok).toBe(true);
    expect(main.awaken).toBe(1);
    expect(knight(p, mat.uuid)).toBeUndefined();
    expect(p.items.find(i => i.id === it.id)).toBeDefined(); // back in the stash, worn by nobody
    expect(p.roster.some(k => Object.values(k.gear).includes(it.id))).toBe(false);
    expect(p.formation.includes(mat.uuid)).toBe(false);
    expect(p.train.sparB.includes(mat.uuid)).toBe(false);
    expect(p.res.gold).toBe(gold - AWAKEN_STEPS[0].gold);
    expect(p.res.fateStones).toBe(fs - AWAKEN_STEPS[0].fateStones);
    expect(p.fallen).toHaveLength(0);
  });

  test('stars cap at 5, Fate Stones are needed from ★3, every star is a real gain', () => {
    const { p, main, dupes } = awakenProfile();
    const power = () => {
      // summed stat points (before flooring into HP/ATK, so a small star still shows on a weak knight)
      const b = bonusFor(p, main);
      const pts = Object.values(b.stats).reduce((x, v) => x + (v ?? 0), 0);
      return { pts, ult: b.ultPower ?? 0, energy: b.startEnergy };
    };
    let prev = power();
    p.res.fateStones = 0;
    for (let i = 0; i < AWAKEN_MAX; i++) {
      const step = nextAwaken(main)!;
      if (step.fateStones) {
        expect(awaken(p, main.uuid, dupes[i].uuid).ok).toBe(false);
        p.res.fateStones = step.fateStones;
      }
      expect(awaken(p, main.uuid, dupes[i].uuid).ok).toBe(true);
      const now = power();
      const better = now.pts > prev.pts || now.ult > prev.ult || now.energy > prev.energy;
      expect(better).toBe(true);
      prev = now;
    }
    expect(main.awaken).toBe(AWAKEN_MAX);
    expect(nextAwaken(main)).toBeUndefined();
    expect(awaken(p, main.uuid, dupes[5].uuid).ok).toBe(false);
    // ★3 and ★5 reach the battle: a stronger ultimate and a head start on it
    const s = createBattle([{ knight: main, slot: 0, bonus: bonusFor(p, main) }], { id: 'x', slots: ['E_HOLLOW_SQUIRE', null, null, null, null] }, 1, 's');
    const u = s.units.find(x => x.knightUuid === main.uuid)!;
    expect(u.mod.ult).toBeCloseTo(0.05);
    expect(u.energy).toBe(5);
  });

  test('★5 is worth about one rarity step, not more', () => {
    const cls = ['K003', 'K001', 'K031', 'K021', 'K062'];
    const team = (rarity: number, stars: number): PartyMember[] => {
      const r = new Rng(seedState('bal'));
      const out = cls.map((c, slot) => {
        const k: KnightInstance = rollKnight(r, c, `b${slot}`, rarity, 30);
        for (const s of Object.keys(k.rolls)) (k.rolls as Record<string, number>)[s] = 1;
        k.growth = 'B';
        const b = emptyBonus();
        applyAwakening(b, k, stars);
        return { knight: k, slot, bonus: b };
      });
      for (const m of out) applySynergies(m.bonus!, cls);
      return out;
    };
    const wins = (a: [number, number], b: [number, number], n = 20) => {
      let w = 0;
      for (let i = 0; i < n; i++) {
        const swap = i % 2 === 1;
        const s = createSpar(team(...(swap ? b : a)), team(...(swap ? a : b)), `bal${i}`);
        simulate(s);
        if (sparWinner(s) === (swap ? 'B' : 'A')) w++;
      }
      return w;
    };
    // 80 spars each (PvP balance round 2 moved the spar: 20 sat on the line; at 80 ★5 beats ★0 88%, beats one rarity
    // up 54%, and one rarity up beats ★0 82%)
    expect(wins([2, 5], [2, 0], 80)).toBeGreaterThanOrEqual(60); // meaningful
    expect(wins([2, 5], [3, 0], 80)).toBeLessThanOrEqual(52); // not more than a rarity step
  }, 60000);
});

describe('save migration', () => {
  test('a save from before training and awakening loads with defaults', () => {
    const p = newProfile('old-save');
    const old = JSON.parse(JSON.stringify(p));
    delete old.train;
    for (const k of old.roster) delete k.awaken;
    migrateProfile(old);
    expect(old.train.tokens).toBe(3);
    expect(old.train.sparA).toEqual([null, null, null, null, null]);
    expect(old.train.trials).toEqual({});
    expect(old.roster.every((k: KnightRec) => k.awaken === 0)).toBe(true);
    expect(() => bonusFor(old, old.roster[0])).not.toThrow();
    // a partly written training block is completed too
    const half = JSON.parse(JSON.stringify(p));
    half.train = { tokens: 1 };
    migrateProfile(half);
    expect(half.train.tokens).toBe(1);
    expect(half.train.trialTeam).toHaveLength(5);
    cleanSheets(half);
  });
});
