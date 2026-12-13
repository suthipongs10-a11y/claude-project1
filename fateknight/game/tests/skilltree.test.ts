import { describe, expect, it } from 'vitest';
import { applySkillNow, createBattle, simulate, skillOf, tick, type BattleEvent, type BattleState } from '../src/core/battle';
import { CLASSES, ENCOUNTERS, SKILLS, type Effect, type SkillDef } from '../src/core/data';
import { rollKnight, type KnightInstance, type SkillProg } from '../src/core/knight';
import { previewBattle, previewSkillId } from '../src/core/preview';
import { Rng, seedState } from '../src/core/rng';
import { effectNumbers, skillSheet } from '../src/core/skillsheet';
import {
  BRANCHES, branchesAt, hasTree, LV_STEP, resolveSkill, ROLE_TREE, SKILL_COST, skillVariants, TREE_FAMILIES, TREE_NAMES, type TrackKey,
} from '../src/core/skilltree';
import { DEX_FAMILIES } from '../src/core/dex';
import { openFamilies } from '../src/ui/skillUi';
import { rawBranch, selfHarm, stagedCast } from '../scripts/treeProbe';
import { migrateProfile, newProfile, skillPick, skillReset, skillUpgrade, toRec, type Profile } from '../src/game/profile';

const TREE = Object.keys(CLASSES).filter(hasTree);
const knightOf = (id: string, sk?: SkillProg, level = 12, rarity = 2): KnightInstance =>
  ({ ...rollKnight(new Rng(seedState(`st-${id}`)), id, 'u0', rarity, level), ...(sk ? { sk } : {}) });
const full = (b3: 'A' | 'B', b5: 'A' | 'B'): SkillProg => ({ s: { lv: 5, b3, b5 }, u: { lv: 5, b3, b5 } });
const dmgs = (d: SkillDef) => d.effects.filter((e): e is Extract<Effect, { kind: 'damage' }> => e.kind === 'damage');
const nums = (t: string) => (t.match(/[\d,]+/g) ?? []).map(x => Number(x.replace(/,/g, '')));
const skillId = (id: string, t: TrackKey) => CLASSES[id].skills[t === 's' ? 0 : 1];

function rich(): Profile {
  const p = newProfile('sk-test');
  p.res.gold = 100000; p.res.fateStones = 10; p.res.bossCore = 10;
  return p;
}

describe('Skill tree: which knights', () => {
  it('all eighteen families of the collection book, 180 knights, each with Thai names for all eight branches', () => {
    expect(TREE_FAMILIES).toEqual(DEX_FAMILIES.map(([f]) => f));
    expect(TREE_FAMILIES.length).toBe(18);
    expect(TREE.length).toBe(180);
    expect(TREE).toEqual(Object.keys(CLASSES));
    // every family has knights; the twelve families opened last (arcane ... mythical) are K061-K180
    for (const f of TREE_FAMILIES) expect(TREE.some(id => CLASSES[id].family === f), f).toBe(true);
    expect(TREE.filter(id => !['martial', 'guardian', 'ranged', 'holy', 'dark', 'elemental'].includes(CLASSES[id].family)).sort())
      .toEqual(Array.from({ length: 120 }, (_, j) => `K${String(61 + j).padStart(3, '0')}`));
    for (const id of TREE) {
      const names = TREE_NAMES[id].split('|');
      expect(names.length, id).toBe(8);
      expect(new Set(names).size, id).toBe(8);
      // real Thai names, no placeholder
      for (const n of names) expect(n, id).toMatch(/^[\u0E00-\u0E7F][\u0E00-\u0E7F !]{2,}$/);
      for (const t of ['s', 'u'] as TrackKey[]) for (const node of [3, 5] as const) {
        const pair = branchesAt(id, t, node)!;
        expect(pair[0].key).not.toBe(pair[1].key);
        expect(pair[0].nameTh).not.toBe(pair[1].nameTh);
        expect(pair[0].desc.length && pair[1].desc.length, `${id} ${t}${node}`).toBeTruthy();
      }
    }
    // an unknown class id still has no tree (the coming-soon note only shows for such a class)
    expect(hasTree('K999')).toBe(false);
    expect(branchesAt('K999', 's', 3)).toBeUndefined();
    expect(openFamilies().split(' ').length).toBeGreaterThan(10);
  });
});

describe('Skill tree: level scaling', () => {
  it('each level adds LV_STEP (2.5%) to damage / heal / barrier / buff sizes; durations, cooldowns and targets stay', () => {
    for (const id of TREE) for (const t of ['s', 'u'] as TrackKey[]) {
      const base = SKILLS[skillId(id, t)];
      for (const lv of [2, 3, 4, 5]) {
        const d = resolveSkill(id, t, { lv });
        const m = 1 + LV_STEP * (lv - 1);
        expect(d.id).toBe(base.id);
        expect(d.target).toBe(base.target);
        expect(d.cooldown).toBe(base.cooldown);
        expect(d.effects.length).toBe(base.effects.length);
        d.effects.forEach((e, i) => {
          const b = base.effects[i];
          if (e.kind === 'damage' && b.kind === 'damage') expect(e.coef).toBeCloseTo(b.coef * m, 2);
          if (e.kind === 'heal' && b.kind === 'heal') expect(e.coef).toBeCloseTo(b.coef * m, 2);
          if (e.kind === 'barrier' && b.kind === 'barrier') expect(e.pctMaxHp).toBeCloseTo(b.pctMaxHp * m, 2);
          if (e.kind === 'buff' && b.kind === 'buff') { expect(e.pct).toBeCloseTo(b.pct * m, 2); expect(e.turns).toBe(b.turns); }
          if (e.kind === 'status' && b.kind === 'status') expect(e.turns).toBe(b.turns);
        });
      }
    }
    // level 1 is the shared definition itself
    expect(resolveSkill('K001', 's', { lv: 1 })).toBe(SKILLS.SK_SWORD_01);
  });

  it('a level-5 knight deals 10% more skill damage than the same knight at level 1 (engine)', () => {
    const hitOf = (sk?: SkillProg) => {
      const s = previewBattle({ knight: knightOf('K001', sk), slot: 0 }, 'skill', 'lv');
      s.units.find(x => x.id === 'p0')!.crit = 0;
      const ev = applySkillNow(s, 'p0', 'SK_SWORD_01', ['e0']);
      return ev.filter(e => e.t === 'damage').reduce((a, e) => a + (e.t === 'damage' ? e.amount : 0), 0);
    };
    const r = hitOf({ s: { lv: 5 } }) / hitOf();
    expect(LV_STEP).toBe(0.025);
    expect(r).toBeGreaterThan(1.06);
    expect(r).toBeLessThan(1.15);
  });
});

describe('Skill tree: every branch changes behaviour and look', () => {
  it('both branches of every node of all 180 knights differ from each other and from no pick, and are named', () => {
    for (const id of TREE) for (const t of ['s', 'u'] as TrackKey[]) for (const node of [3, 5] as const) {
      const other = node === 3 ? {} : { b3: 'A' as const };
      const none = resolveSkill(id, t, { lv: node, ...other });
      const [a, b] = (['A', 'B'] as const).map(x => resolveSkill(id, t, { lv: node, ...other, [node === 3 ? 'b3' : 'b5']: x }));
      const fx = (d: SkillDef) => JSON.stringify(d.kit);
      const eff = (d: SkillDef) => JSON.stringify([d.target, d.effects]);
      expect(eff(a), `${id} ${t}${node}A`).not.toBe(eff(none));
      expect(eff(b), `${id} ${t}${node}B`).not.toBe(eff(none));
      expect(eff(a), `${id} ${t}${node}`).not.toBe(eff(b));
      expect(fx(a) !== fx(none) || fx(b) !== fx(none), `${id} ${t}${node} FX`).toBe(true);
      expect(fx(a), `${id} ${t}${node} FX A vs B`).not.toBe(fx(b));
      const pair = branchesAt(id, t, node)!;
      expect(a.nameTh).toBe(pair[0].nameTh);
      expect(b.nameTh).toBe(pair[1].nameTh);
      expect(a.variant).toEqual({ lv: node, ...other, [node === 3 ? 'b3' : 'b5']: 'A' });
    }
  });

  it('DPS: pierce cuts armour, rend burns single targets, spread widens multi-target skills', () => {
    const p = resolveSkill('K001', 's', { lv: 3, b3: 'A' });
    expect(dmgs(p)[0].ignoreArmor).toBeGreaterThan(0.1);
    const rend = resolveSkill('K001', 's', { lv: 3, b3: 'B' });
    expect(rend.target).toBe('enemy_front');
    expect(rend.effects.some(e => e.kind === 'status' && e.status === 'burn')).toBe(true);
    expect(resolveSkill('K021', 's', { lv: 3, b3: 'B' }).target).toBe('enemy_cone'); // line2 -> cone
    expect(resolveSkill('K002', 's', { lv: 3, b3: 'B' }).target).toBe('enemy_all'); // cone -> all
    const blood = resolveSkill('K001', 's', { lv: 5, b3: 'A', b5: 'A' });
    expect(blood.effects[0].kind).toBe('selfCost');
    expect(dmgs(blood)[0].rage).toBeGreaterThan(0);
    expect(dmgs(resolveSkill('K001', 's', { lv: 5, b3: 'A', b5: 'B' }))[0].exploit).toBeGreaterThan(0);
    expect(dmgs(resolveSkill('K001', 'u', { lv: 3, b3: 'A' }))[0].execute).toBeGreaterThan(0);
    expect(resolveSkill('K001', 'u', { lv: 3, b3: 'B' }).effects.some(e => e.kind === 'status' && e.status === 'sunder')).toBe(true);
    expect(dmgs(resolveSkill('K001', 'u', { lv: 5, b3: 'A', b5: 'A' }))[0].hits).toBe(2);
  });

  it('engine: echo strikes twice, rend leaves a burn, blood costs HP', () => {
    const fire = (sk: SkillProg, which: 'skill' | 'ult') => {
      const s = previewBattle({ knight: knightOf('K001', sk), slot: 0 }, which, 'beh');
      return { s, ev: applySkillNow(s, 'p0', previewSkillId('K001', which), ['e0']) };
    };
    const echo = fire({ u: { lv: 5, b3: 'A', b5: 'A' } }, 'ult');
    expect(echo.ev.filter(e => e.t === 'damage' && e.source === 'p0').length).toBe(2);
    const rend = fire({ s: { lv: 3, b3: 'B' } }, 'skill');
    expect(rend.s.units.find(u => u.id === 'e0')!.statuses.some(x => x.id === 'burn')).toBe(true);
    const blood = fire({ s: { lv: 5, b3: 'A', b5: 'A' } }, 'skill');
    expect(blood.ev.some(e => e.t === 'selfcost' && e.unit === 'p0')).toBe(true);
  });

  it('engine: tank branches (mirror, riposte, ward the guarded, team thorns, undying)', () => {
    const cast = (sk: SkillProg, which: 'skill' | 'ult') => {
      const s = previewBattle({ knight: knightOf('K003', sk), slot: 0 }, which, 'tank');
      const sid = previewSkillId('K003', which);
      applySkillNow(s, 'p0', sid, [s.units.find(u => u.id === (skillOf(s.units[0], sid).target === 'ally_lowest' ? 'p2' : 'p0'))!.id]);
      return s;
    };
    const buffs = (s: BattleState, id: string) => (s.units.find(u => u.id === id)!.buffs ?? []).map(b => b.id);
    expect(buffs(cast({ s: { lv: 3, b3: 'B' } }, 'skill'), 'p0')).toContain('reflect');
    expect(buffs(cast({ s: { lv: 5, b3: 'A', b5: 'A' } }, 'skill'), 'p0')).toContain('riposte');
    expect(buffs(cast({ s: { lv: 5, b3: 'A', b5: 'B' } }, 'skill'), 'p0')).toContain('regen');
    const ult = { lv: 5, b3: 'B' as const, b5: 'B' as const };
    const s = cast({ u: ult }, 'ult');
    for (const id of ['p0', 'p2']) { expect(buffs(s, id)).toContain('ward'); expect(buffs(s, id)).toContain('reflect'); }
    expect(buffs(cast({ u: { lv: 5, b3: 'A', b5: 'A' } }, 'ult'), 'p0')).toContain('undying');
  });

  it('engine: a ranged support releases team haste / energy on cast, purify cleanses the team', () => {
    // K028 (ranged support): tempo = cooldowns of the team run ahead, battery = energy for the team;
    // its class skill has neither, so an unbranched Lv5 K028 gives the team nothing extra
    const run = (sk?: SkillProg) => {
      const s = previewBattle({ knight: knightOf('K028', sk), slot: 0 }, 'skill', 'sup');
      const mate = s.units.find(u => u.id === 'p2')!;
      mate.cd = { [mate.skills[0]]: 5 };
      mate.energy = 0;
      let done = false;
      for (let i = 0; i < 180 && !done; i++) for (const e of tick(s)) if (e.t === 'strike' && e.unit === 'p0') done = true;
      expect(done).toBe(true);
      for (let i = 0; i < 30; i++) tick(s); // the arrow lands
      return { cd: mate.cd[mate.skills[0]] ?? 0, en: mate.energy };
    };
    const plain = run(), lv5 = run({ s: { lv: 5, b3: 'A' } });
    const tempo = run({ s: { lv: 5, b3: 'A', b5: 'A' } }), battery = run({ s: { lv: 5, b3: 'A', b5: 'B' } });
    expect(tempo.cd).toBeLessThan(lv5.cd - 0.3);
    expect(battery.en).toBeGreaterThan(lv5.en + 3);
    expect(lv5.cd).toBeCloseTo(plain.cd, 5);
    expect(lv5.en).toBeCloseTo(plain.en, 5);
    // purify (K016, guardian support): cleanse lands on the whole team
    const q = previewBattle({ knight: knightOf('K016', { s: { lv: 3, b3: 'B' } }), slot: 0 }, 'skill', 'pur');
    const ally = q.units.find(u => u.id === 'p2')!;
    q.units[0].statuses.push({ id: 'slow', time: 9, stacks: 1, power: 0, tick: 1 });
    ally.statuses.push({ id: 'weaken', time: 9, stacks: 1, power: 0, tick: 1 });
    applySkillNow(q, 'p0', 'SK_ROYAL_01', ['p2']);
    expect(q.units[0].statuses.some(x => x.id === 'slow')).toBe(false);
    expect(ally.statuses.some(x => x.id === 'weaken')).toBe(false);
  });

  it('engine: control branches (seal silences, doom marks, terror frightens, crush fills the break meter more)', () => {
    const hit = (sk: SkillProg, which: 'skill' | 'ult') => {
      const s = previewBattle({ knight: knightOf('K029', sk), slot: 0 }, which, 'ctl');
      applySkillNow(s, 'p0', previewSkillId('K029', which), ['e0']);
      return s.units.find(u => u.id === 'e0')!.statuses.map(x => x.id);
    };
    expect(hit({ s: { lv: 3, b3: 'B' } }, 'skill')).toContain('silence');
    expect(hit({ s: { lv: 5, b3: 'A', b5: 'B' } }, 'skill')).toContain('blind');
    expect(hit({ u: { lv: 5, b3: 'A', b5: 'A' } }, 'ult')).toContain('doom');
    expect(hit({ u: { lv: 5, b3: 'A', b5: 'B' } }, 'ult')).toContain('fear');
    expect(hit({ u: { lv: 3, b3: 'B' } }, 'ult')).toContain('curse');
    const crush = resolveSkill('K029', 'u', { lv: 3, b3: 'A' }).effects.find(e => e.kind === 'stagger');
    const plain = resolveSkill('K029', 'u', { lv: 3 }).effects.find(e => e.kind === 'stagger');
    expect(crush?.kind === 'stagger' && crush.brk > (plain?.kind === 'stagger' ? plain.brk : 0)).toBe(true);
  });

  it('tuned branches: a second charge on a vow that already lays undying, a sweeping hook jars a boss less, Tower Knight node pairs', () => {
    // Immortal Knight's vow already holds undying: the branch adds a charge to it rather than a self-only copy
    const vow = resolveSkill('K020', 'u', { lv: 5, b3: 'A', b5: 'A' });
    const uds = vow.effects.filter(e => e.kind === 'buff' && e.buff === 'undying');
    expect(uds.length).toBe(1);
    expect(uds[0].kind === 'buff' && uds[0].charges).toBe(2);
    expect(branchesAt('K020', 'u', 5)![0].desc).toContain('2 ครั้ง');
    // a tank ult without undying still gets the self-only one
    expect(resolveSkill('K003', 'u', { lv: 5, b3: 'A', b5: 'A' }).effects.some(e => e.kind === 'buff' && e.buff === 'undying' && e.to === 'self')).toBe(true);
    // gather on a hook: one more foe, and a boss caught in the sweep gains less break than a hooked one
    const sweep = resolveSkill('K006', 's', { lv: 5, b3: 'A', b5: 'A' });
    expect(sweep.target).toBe('enemy_line2');
    expect(sweep.effects.find(e => e.kind === 'pull')).toEqual({ kind: 'pull', brk: 12 });
    expect(SKILLS.SK_HALB_01.effects.find(e => e.kind === 'pull')).toEqual({ kind: 'pull' });
    const brkOf = (sk?: SkillProg) => {
      const s = createBattle([{ knight: knightOf('K006', sk), slot: 0 }], ENCOUNTERS.find(e => e.id === 'F10_BOSS')!, 10, 'hook');
      const boss = s.units.find(u => u.boss)!;
      applySkillNow(s, 'p0', 'SK_HALB_01', [boss.id]);
      return boss.brk ?? 0;
    };
    expect(brkOf({ s: { lv: 5, b3: 'A', b5: 'A' } })).toBeLessThan(brkOf({ s: { lv: 5, b3: 'A' } }));
    // Tower Knight: the two self-sustain branches at Lv3, the two strike-back ones at Lv5
    expect(branchesAt('K017', 's', 3)!.map(c => c.key)).toEqual(['bulwark', 'regen']);
    expect(branchesAt('K017', 's', 5)!.map(c => c.key)).toEqual(['riposte', 'mirror']);
    expect(branchesAt('K003', 's', 3)!.map(c => c.key)).toEqual(ROLE_TREE.Tank.s3);
  });

  it('no branch is a no-op for its knight: the cast with the branch lands differently from the cast without it', () => {
    // a staged cast (scripts/treeProbe.ts, shared with `npm run audit-tree`): armoured, resistant, half-dead foes
    // that already carry an ailment, a hurt and poisoned caster, a hurt and weakened partner with its skill on
    // cooldown and no energy; the outcome is every unit's state after the cast, with the same RNG on both sides
    const cast = stagedCast;
    // the detector sees the no-ops the per-knight node swaps exist for (the role-tree branch on the class skill)
    const raw = (id: string, t: TrackKey, branch: string) => cast(id, rawBranch(id, t, branch));
    const plain = (id: string, t: TrackKey) => cast(id, SKILLS[skillId(id, t)]);
    expect(raw('K046', 's', 'pierce')).toBe(plain('K046', 's')); // a spell ignores armour piercing
    expect(raw('K046', 's', 'spread')).toBe(plain('K046', 's')); // already hits everyone
    expect(raw('K035', 's', 'pierce')).toBe(plain('K035', 's'));
    expect(raw('K055', 's', 'pierce')).toBe(plain('K055', 's'));
    expect(raw('K026', 's', 'pierce')).toBe(plain('K026', 's')); // Gun Knight's rune shot is a spell too
    expect(raw('K045', 'u', 'doom')).toBe(plain('K045', 'u')); // a lighter doom mark on a heavier one
    expect(raw('K061', 's', 'pierce')).toBe(plain('K061', 's')); // Spell Knight's blade is a spell
    expect(raw('K114', 'u', 'brute')).toBe(plain('K114', 'u')); // a summoner's ultimate that calls no minion
    expect(raw('K174', 'u', 'doom')).toBe(plain('K174', 'u'));
    expect(raw('K001', 's', 'pierce')).not.toBe(plain('K001', 's'));
    expect(raw('K111', 's', 'brute')).not.toBe(plain('K111', 's'));
    // every node of every tree knight, both picks, with the other node of the track either way
    let n = 0;
    for (const id of TREE) for (const t of ['s', 'u'] as TrackKey[]) for (const node of [3, 5] as const) {
      for (const other of node === 3 ? [{}] : [{ b3: 'A' as const }, { b3: 'B' as const }]) {
        const none = cast(id, resolveSkill(id, t, { lv: node, ...other }));
        for (const b of ['A', 'B'] as const) {
          expect(cast(id, resolveSkill(id, t, { lv: node, ...other, [node === 3 ? 'b3' : 'b5']: b })), `${id} ${t}${node}${b} ${JSON.stringify(other)}`).not.toBe(none);
          n++;
        }
      }
    }
    expect(n).toBe(TREE.length * 12);
  });

  it('no pick harms its own side: no ailment on an ally, no HP paid on a skill that deals no damage', () => {
    // the detector sees the swapped-out cases (a sunder on a team guard, a blood toll on a minion call)
    expect(selfHarm('K161', resolveSkill('K161', 'u', { lv: 3 }), rawBranch('K161', 'u', 'breaker'))).not.toEqual([]);
    expect(selfHarm('K113', SKILLS[skillId('K113', 's')], rawBranch('K113', 's', 'blood'))).toContain('pays HP on a skill with no damage');
    for (const id of TREE) for (const t of ['s', 'u'] as TrackKey[]) for (const node of [3, 5] as const) {
      for (const other of node === 3 ? [{}] : [{ b3: 'A' as const }, { b3: 'B' as const }]) {
        const none = resolveSkill(id, t, { lv: node, ...other });
        for (const b of ['A', 'B'] as const) {
          const pick = resolveSkill(id, t, { lv: node, ...other, [node === 3 ? 'b3' : 'b5']: b });
          expect(selfHarm(id, none, pick), `${id} ${t}${node}${b}`).toEqual([]);
        }
      }
    }
  });

  it('a Legendary / ★3 summoner\'s legend ultimate (ClassDef.ultX) takes the ultimate track\'s level and picks', () => {
    const sums = TREE.filter(id => CLASSES[id].ultX);
    expect(sums.length).toBeGreaterThanOrEqual(5);
    for (const id of sums) {
      const ux = CLASSES[id].ultX!;
      expect(resolveSkill(id, 'u', { lv: 1 }, ux)).toBe(SKILLS[ux]);
      for (const node of [3, 5] as const) for (const other of node === 3 ? [{}] : [{ b3: 'A' as const }, { b3: 'B' as const }]) {
        const none = resolveSkill(id, 'u', { lv: node, ...other }, ux);
        const [a, b] = (['A', 'B'] as const).map(x => resolveSkill(id, 'u', { lv: node, ...other, [node === 3 ? 'b3' : 'b5']: x }, ux));
        expect(stagedCast(id, a), `${id} u${node}A ${JSON.stringify(other)}`).not.toBe(stagedCast(id, none));
        expect(stagedCast(id, b), `${id} u${node}B ${JSON.stringify(other)}`).not.toBe(stagedCast(id, none));
        expect(stagedCast(id, a), `${id} u${node} A vs B`).not.toBe(stagedCast(id, b));
      }
      // the battle unit of a Legendary summoner carries the branched legend ultimate
      const k = knightOf(id, full('A', 'B'), 12, 4);
      const st = createBattle([{ knight: k, slot: 0 }], ENCOUNTERS.find(e => e.id === 'F10_BOSS')!, 10, 'ux');
      const u = st.units[0];
      expect(u.ultimate).toBe(ux);
      expect(skillOf(u, ux).variant).toEqual({ lv: 5, b3: 'A', b5: 'B' });
      expect(skillOf(u, ux).nameTh).toBe(branchesAt(id, 'u', 5)![1].nameTh);
    }
  });

  it('level 1 is untouched for every knight: the plain shared skills, no variants in battle', () => {
    for (const id of TREE) {
      for (const t of ['s', 'u'] as TrackKey[]) expect(resolveSkill(id, t, { lv: 1 })).toBe(SKILLS[skillId(id, t)]);
      expect(skillVariants(id, { s: { lv: 1 }, u: { lv: 1 } })).toBeUndefined();
      expect(skillVariants(id, undefined)).toBeUndefined();
    }
  });

  it('every branch key in the role table exists, and the not-yet-used archetypes are authored', () => {
    for (const nodes of Object.values(ROLE_TREE)) for (const pair of Object.values(nodes)) for (const k of pair) expect(BRANCHES[k], k).toBeDefined();
  });
});

describe('Skill tree: the page shows what the engine does', () => {
  it('branch damage, barrier and heal numbers match the engine (all 180 knights, every pick, both skills)', () => {
    let checked = 0;
    for (const id of TREE) for (const [b3, b5] of [['A', 'A'], ['B', 'B'], ['A', 'B'], ['B', 'A']] as const) for (const which of ['skill', 'ult'] as const) {
      const sk = previewSkillId(id, which);
      const s = previewBattle({ knight: knightOf(id, full(b3, b5)), slot: 0 }, which, `vn-${id}`);
      const me = s.units.find(x => x.id === 'p0')!;
      me.crit = 0;
      const sheet = skillSheet(me, sk);
      expect(sheet.def).toBe(skillOf(me, sk));
      expect(sheet.def.variant).toBeDefined();
      const first = dmgs(sheet.def)[0];
      const before = sheet.def.effects.slice(0, first ? sheet.def.effects.indexOf(first) : 0);
      const ev: BattleEvent[] = applySkillNow(s, 'p0', sk, ['e0']);
      const plain = first && !(first.charge || first.lone || first.ramp || first.gravity || first.exploit || first.surge || first.execute || first.rage
        || first.pack || first.avenge || first.stackBonus || first.markBonus);
      if (first && plain && !before.some(e => e.kind === 'status' || e.kind === 'strip')) {
        const [lo, hi] = nums(effectNumbers(me, sheet.def, first)!);
        const hit = ev.find(e => e.t === 'damage' && e.source === 'p0' && e.unit === 'e0' && !e.crit);
        if (hit && hit.t === 'damage') { expect(hit.amount).toBeGreaterThanOrEqual(lo); expect(hit.amount).toBeLessThanOrEqual(hi); checked++; }
      }
      for (const bar of sheet.def.effects.filter(e => e.kind === 'barrier' && e.ofCaster)) {
        const [amt] = nums(effectNumbers(me, sheet.def, bar)!);
        const got = ev.filter(e => e.t === 'barrier').map(e => (e.t === 'barrier' ? e.amount : 0));
        if (got.length) { expect(got).toContain(amt); checked++; }
      }
      expect(sheet.nameTh).toBe(sheet.def.nameTh);
    }
    expect(checked).toBeGreaterThan(100);
  });
});

describe('Skill tree: profile', () => {
  it('old saves load: no sk = level 1, plain skills in battle; broken sk is cleaned', () => {
    const p = rich();
    const k = toRec(p, rollKnight(new Rng(seedState('old')), 'K001', 'old1', 1, 5));
    p.roster.push(k);
    const old = JSON.parse(JSON.stringify(p)) as Profile;
    delete (old.roster[0] as { sk?: unknown }).sk;
    migrateProfile(old);
    expect(old.roster[0].sk).toBeUndefined();
    const b = createBattle([{ knight: old.roster[0], slot: 0 }], ENCOUNTERS.find(e => e.id === 'F10_BOSS')!, 10, 'x');
    expect(b.units[0].sv).toBeUndefined();
    expect(skillOf(b.units[0], 'SK_SWORD_01')).toBe(SKILLS.SK_SWORD_01);
    // malformed data from a hand-edited / future save
    (old.roster[0] as unknown as { sk: unknown }).sk = { s: { lv: 9, b3: 'C', b5: 'B' }, u: { lv: 2, b3: 'A' }, x: 1 };
    migrateProfile(old);
    expect(old.roster[0].sk).toEqual({ s: { lv: 5, b5: 'B' }, u: { lv: 2 } });
  });

  it('skill upgrade gold prices (gold sink): 2000 / 6000 / 18000 / 50000, materials unchanged', () => {
    expect([2, 3, 4, 5].map(l => SKILL_COST[l].gold)).toEqual([2000, 6000, 18000, 50000]);
    expect([2, 3, 4, 5].map(l => SKILL_COST[l].fateStones)).toEqual([1, 2, 3, undefined]);
    expect([2, 3, 4, 5].map(l => SKILL_COST[l].bossCore)).toEqual([undefined, undefined, 1, 2]);
    expect(SKILL_COST[5].familyStone).toBe(1);
  });

  it('upgrade costs, the branch gate at Lv3 / Lv5, reset (first free, then gold, levels kept), no changes mid-run', () => {
    const p = rich();
    const k = toRec(p, rollKnight(new Rng(seedState('up')), 'K003', 'up1', 1, 5));
    p.roster.push(k);
    const g0 = p.res.gold;
    expect(skillUpgrade(p, k.uuid, 's').ok).toBe(true);
    expect(skillUpgrade(p, k.uuid, 's').ok).toBe(true);
    expect(k.sk!.s!.lv).toBe(3);
    expect(p.res.gold).toBe(g0 - SKILL_COST[2].gold - SKILL_COST[3].gold);
    expect(skillUpgrade(p, k.uuid, 's').ok).toBe(false); // pick the Lv3 branch first
    expect(skillPick(p, k.uuid, 's', 5, 'A').ok).toBe(false); // not Lv5 yet
    expect(skillPick(p, k.uuid, 's', 3, 'B').ok).toBe(true);
    expect(skillPick(p, k.uuid, 's', 3, 'A').ok).toBe(false); // already picked
    p.res.gold = 1e6; p.res.fateStones = 20; p.res.bossCore = 20;
    const fs = p.res.fateStones, core = p.res.bossCore;
    expect(skillUpgrade(p, k.uuid, 's').ok).toBe(true);
    expect(p.res.fateStones).toBe(fs - SKILL_COST[4].fateStones!);
    expect(p.res.bossCore).toBe(core - SKILL_COST[4].bossCore!);
    // the last level takes a stone of the knight's own family: no stone, or another family's, is refused
    const fam = CLASSES.K003.family!;
    p.stones = { [fam === 'dark' ? 'holy' : 'dark']: 5 };
    const before = JSON.stringify(p.res);
    expect(skillUpgrade(p, k.uuid, 's').ok).toBe(false);
    expect(JSON.stringify(p.res)).toBe(before);
    p.stones[fam] = 1;
    expect(skillUpgrade(p, k.uuid, 's').ok).toBe(true);
    expect(p.stones[fam]).toBeUndefined();
    expect(p.res.bossCore).toBe(core - SKILL_COST[4].bossCore! - SKILL_COST[5].bossCore!);
    expect(skillUpgrade(p, k.uuid, 's').ok).toBe(false); // max
    expect(skillPick(p, k.uuid, 's', 5, 'A').ok).toBe(true);
    const battle = createBattle([{ knight: k, slot: 0 }], ENCOUNTERS.find(e => e.id === 'F10_BOSS')!, 10, 'y');
    expect(battle.units[0].sv?.SK_SHIELD_01.nameTh).toBe(branchesAt('K003', 's', 5)![0].nameTh);
    // reset: first free, then gold; levels stay
    const g1 = p.res.gold;
    expect(skillReset(p, k.uuid).ok).toBe(true);
    expect(p.res.gold).toBe(g1);
    expect(k.sk).toEqual({ s: { lv: 5 }, u: { lv: 1 } });
    skillPick(p, k.uuid, 's', 3, 'A'); skillPick(p, k.uuid, 's', 5, 'B');
    expect(skillReset(p, k.uuid).ok).toBe(true);
    expect(p.res.gold).toBe(g1 - (100 + 50 * 2));
    // short of resources / not a tree class / during a run
    const poor = newProfile('poor');
    const q = toRec(poor, rollKnight(new Rng(seedState('q')), 'K001', 'q1', 1, 5));
    poor.roster.push(q);
    poor.res.gold = 50;
    expect(skillUpgrade(poor, q.uuid, 's').ok).toBe(false);
    // a knight of the families opened last levels up the same way
    const other = toRec(p, rollKnight(new Rng(seedState('o')), 'K061', 'o1', 1, 5));
    p.roster.push(other);
    expect(skillUpgrade(p, other.uuid, 's').ok).toBe(true);
    expect(other.sk!.s!.lv).toBe(2);
    // a record whose class id is unknown (no family) has no tree
    const ghost = toRec(p, rollKnight(new Rng(seedState('g')), 'K061', 'g1', 1, 5));
    ghost.classId = 'K999';
    p.roster.push(ghost);
    expect(skillUpgrade(p, ghost.uuid, 's').ok).toBe(false);
    p.run = {} as Profile['run'];
    expect(skillUpgrade(p, k.uuid, 'u').ok).toBe(false);
    expect(skillReset(p, k.uuid).ok).toBe(false);
  });
});

describe('Skill tree: determinism and saved battles', () => {
  it('a fight with branched knights replays exactly, also from a JSON save taken mid-fight', () => {
    const party = ['K003', 'K001', 'K005', 'K021', 'K006'].map((id, i) => ({ knight: { ...knightOf(id, full(i % 2 ? 'A' : 'B', 'A'), 12, 2), uuid: `k${i}` }, slot: i }));
    const enc = ENCOUNTERS.find(e => e.id === 'F10_BOSS')!;
    const a = createBattle(party, enc, 10, 'det');
    const b = createBattle(party, enc, 10, 'det');
    for (let i = 0; i < 60 * 8; i++) { tick(a); tick(b); }
    const c = JSON.parse(JSON.stringify(a)) as BattleState;
    simulate(a); simulate(b); simulate(c);
    expect(a.result).toBe(b.result);
    expect(a.time).toBe(b.time);
    expect(c.time).toBe(a.time);
    expect(JSON.stringify(c.units.map(u => u.hp))).toBe(JSON.stringify(a.units.map(u => u.hp)));
    // enemies never carry variants
    expect(a.units.filter(u => u.side === 'e').every(u => !u.sv)).toBe(true);
  });
});
