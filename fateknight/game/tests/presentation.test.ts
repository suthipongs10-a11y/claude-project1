/**
 * The battle scene is presentation only: what it draws (HUD, crowd spreading, label placement) must
 * never feed back into the simulation. These checks hold the scene's layout helpers and source to that:
 * the same seed gives the same battle whether or not the presentation runs alongside it every tick.
 */
import { describe, expect, it, vi } from 'vitest';
import { createBattle, emptyBonus, skillOf, tick, type BattleState, type PartyMember } from '../src/core/battle';
import { CLASSES, ENCOUNTERS, SKILLS } from '../src/core/data';
import { rollKnight, type SkillProg } from '../src/core/knight';
import { Rng, seedState } from '../src/core/rng';
import { BRANCHES, branchesAt, hasTree, ROLE_TREE } from '../src/core/skilltree';
import { placeLabel, spreadTargets, type SpreadIn } from '../src/scenes/layout';
import { BRANCH_EMBLEM, EMBLEM_KEYS, EMBLEM_SIZE, EMBLEM_SPEC, emblemOf, skillEmblems } from '../src/scenes/branchMap';
import { BranchFx } from '../src/scenes/BranchFx';
import { asFamily } from '../src/scenes/FxKit';

// the emblem player is drawn by Phaser; here every Phaser object is an inert chainable stand-in
// (tweens finish at once, so every delayed / chained step of the choreography runs too)
vi.mock('phaser', () => ({ default: { BlendModes: { ADD: 1, NORMAL: 0 } } }));
const inert = (): unknown => new Proxy(function () {}, { get: (_t, k) => (k === 'list' ? [] : k === 'active' ? true : k === Symbol.toPrimitive ? () => 1 : inert()), apply: () => inert() });
const tween = (cfg: { onComplete?: () => void }) => { cfg.onComplete?.(); return inert(); };
const fakeScene = () => ({
  tweens: { add: tween, addCounter: tween, killTweensOf: () => {} }, time: { now: 0 },
  add: { image: () => inert(), container: () => inert() },
  textures: { exists: () => true, get: () => ({ getSourceImage: () => ({ width: 192, height: 120 }) }) },
});

function team(ids: string[], seed: string, level: number): PartyMember[] {
  const r = new Rng(seedState(seed));
  return ids.map((c, slot) => ({ knight: rollKnight(r, c, `u${slot}`, 3, level), slot, bonus: emptyBonus() }));
}
const bossEnc = (boss: string) => ENCOUNTERS.find(e => e.slots.includes(boss))!;
const snap = (s: BattleState) => JSON.stringify(s);
/** what the scene copies out of the state each frame for the crowd spreader */
const spreadIn = (s: BattleState): SpreadIn[] => s.units.filter(u => u.alive).map(u => ({ id: u.id, x: u.x, y: u.y, boss: u.boss, bw: u.bw, side: u.side }));

function run(s: BattleState, present: boolean): string {
  for (let i = 0; i < 120 * 60 && s.phase !== 'done'; i++) {
    tick(s);
    if (present) {
      const before = snap(s);
      const want = spreadTargets(spreadIn(s));
      for (const [, o] of want) expect(Math.abs(o.ox) <= 20 && Math.abs(o.oy) <= 40).toBe(true);
      if (snap(s) !== before) throw new Error('presentation changed the battle state');
    }
  }
  return JSON.stringify({ r: s.result, t: s.time, hp: s.units.map(u => [u.id, u.hp, u.alive]) });
}

/** what BattleScene does with a battle's events for the branch emblems (strike / proj / damage) */
function emblems(s: BattleState, ev: ReturnType<typeof tick>, fx: BranchFx, played: Set<string>) {
  for (const e of ev) {
    const u = 'unit' in e ? s.units.find(x => x.id === (e.t === 'damage' ? e.source : e.unit)) : undefined;
    if (!u || u.side !== 'p' || u.minion || !('skill' in e) || !e.skill) continue;
    const sk = skillOf(u, e.skill);
    if (!sk.kit) continue;
    const fam = asFamily(CLASSES[u.defId]?.family);
    for (const em of skillEmblems(u.defId, sk)) played.add(em.key);
    if (e.t === 'strike') fx.strike(u.defId, fam, sk, u.id, e.targets, u.melee);
    if (e.t === 'proj') fx.proj(u.defId, fam, sk, u.id, e.target, [u.x, u.y - 30], e.dur * 1000, 0);
    if (e.t === 'damage' && !e.dot) fx.hit(u.defId, fam, sk, u.id, e.unit);
  }
}

describe('skill-branch emblems', () => {
  it('every branch maps to an emblem the manifest has, with a choreography', () => {
    for (const id of Object.keys(BRANCHES)) {
      const key = BRANCH_EMBLEM[id];
      expect(key, id).toBeDefined();
      expect(EMBLEM_SIZE[key], `${id} -> ${key}`).toBeDefined();
    }
    for (const k of EMBLEM_KEYS) { expect(EMBLEM_SIZE[k], k).toHaveLength(2); expect(EMBLEM_SPEC[k], k).toBeDefined(); }
    // every node of every role tree, on every knight with a tree (skill-dependent emblems included)
    for (const nodes of Object.values(ROLE_TREE)) for (const pair of Object.values(nodes)) for (const id of pair) expect(BRANCH_EMBLEM[id], id).toBeDefined();
    let n = 0;
    for (const cid of Object.keys(CLASSES).filter(hasTree)) for (const t of ['s', 'u'] as const) for (const node of [3, 5] as const) {
      const pair = branchesAt(cid, t, node)!;
      const base = SKILLS[CLASSES[cid].skills[t === 's' ? 0 : 1]];
      const [a, b] = pair.map(ch => emblemOf(ch.key, base)!);
      expect(EMBLEM_SIZE[a] && EMBLEM_SIZE[b], `${cid} ${t}${node}`).toBeTruthy();
      expect(a, `${cid} ${t}${node}: A and B look the same`).not.toBe(b);
      n++;
    }
    expect(n).toBe(180 * 4);
  });

  it('a battle with branched knights is identical with and without the emblem player', () => {
    const picks: SkillProg = { s: { lv: 5, b3: 'A', b5: 'B' }, u: { lv: 5, b3: 'B', b5: 'A' } };
    const party = (): PartyMember[] => team(['K001', 'K003', 'K005', 'K006', 'K021'], 'branchfx', 32).map((m, i) => ({ ...m, knight: { ...m.knight, sk: i % 2 ? picks : { s: { lv: 5, b3: 'B', b5: 'A' }, u: { lv: 5, b3: 'A', b5: 'B' } } } }));
    const go = (present: boolean) => {
      const s = createBattle(party(), bossEnc('B_BROODMOTHER'), 30, 'seed-branchfx');
      const fx = new BranchFx(fakeScene() as never, inert() as never, {
        pos: id => { const u = s.units.find(x => x.id === id); return u?.alive ? { x: u.x, y: u.y, face: u.face, boss: u.boss } : undefined; },
        team: id => s.units.filter(x => x.alive && x.side === 'p' && !x.minion && x.id !== id).map(x => x.id).concat(id),
      });
      const played = new Set<string>();
      for (let i = 0; i < 120 * 60 && s.phase !== 'done'; i++) {
        const ev = tick(s);
        if (present) {
          const before = snap(s);
          emblems(s, ev, fx, played);
          if (snap(s) !== before) throw new Error('the emblem player changed the battle state');
        }
      }
      return { r: JSON.stringify({ r: s.result, t: s.time, hp: s.units.map(u => [u.id, u.hp, u.alive]) }), played };
    };
    const plain = go(false), drawn = go(true);
    expect(drawn.r).toBe(plain.r);
    // the fight really went through the emblem code: all four roles' emblems were played
    for (const k of ['blood', 'ward', 'cleanse', 'bind']) expect([...drawn.played]).toContain(k);
    expect(drawn.played.size).toBeGreaterThanOrEqual(12);
  });
});

describe('presentation never feeds back into the simulation', () => {
  for (const [boss, floor] of [['B_GRAYFANG', 20], ['B_BROODMOTHER', 30], ['B_LUNAR_FANG', 35]] as const) {
    it(`${boss}: the same seed gives the same battle with the crowd spreader running every tick`, () => {
      const party = () => team(['K003', 'K119', 'K031', 'K021', 'K062'], 'pres', floor + 2);
      const plain = run(createBattle(party(), bossEnc(boss), floor, 'seed-' + boss), false);
      const drawn = run(createBattle(party(), bossEnc(boss), floor, 'seed-' + boss), true);
      expect(drawn).toBe(plain);
    });
  }

  it('the crowd spreader separates stacked units, keeps bosses still and is stable', () => {
    const us: SpreadIn[] = [
      { id: 'e0', x: 340, y: 270, boss: true, bw: 30, side: 'e' },
      { id: 'p0', x: 320, y: 270, boss: false, bw: 10, side: 'p' },
      { id: 'p1', x: 300, y: 280, boss: false, bw: 10, side: 'p' },
      { id: 'm1', x: 300, y: 280, boss: false, bw: 12, side: 'p' },
      { id: 'm2', x: 330, y: 245, boss: false, bw: 12, side: 'e' },
    ].map(u => Object.freeze(u)) as SpreadIn[];
    const a = spreadTargets(us), b = spreadTargets(us);
    expect([...a.entries()]).toEqual([...b.entries()]);
    expect(a.get('e0')).toMatchObject({ ox: 0, oy: 0 });
    // the two units standing on the same spot are drawn apart
    const p1 = a.get('p1')!, m1 = a.get('m1')!;
    expect(Math.hypot(p1.ox - m1.ox, p1.oy - m1.oy)).toBeGreaterThan(6);
    // the unit level with the boss inside its body steps in front of it
    expect(a.get('p0')!.oy).toBeGreaterThan(3);
  });

  it('labels slide clear of the HUD and of each other', () => {
    const hud = { x: 0, y: 0, w: 1280, h: 140 };
    const first = placeLabel({ x: 500, y: 300, w: 200, h: 40 }, [hud], 146, 470, 46)!;
    const second = placeLabel({ x: 520, y: 300, w: 200, h: 40 }, [hud, first], 146, 470, 46)!;
    expect(first.y).toBe(300);
    expect(Math.abs(second.y - first.y)).toBeGreaterThanOrEqual(40);
    expect(placeLabel({ x: 500, y: 100, w: 200, h: 40 }, [hud], 146, 470, 46)!.y).toBeGreaterThanOrEqual(146);
  });

  it('scene code never writes to the simulation state', () => {
    // every scene source as text (vite's raw glob: no node typings needed)
    const files = (import.meta as unknown as { glob: (p: string, o: object) => Record<string, string> })
      .glob('../src/scenes/*.ts', { query: '?raw', import: 'default', eager: true });
    expect(Object.keys(files).length).toBeGreaterThan(5);
    // assignments to a Unit / BattleState field through the names the scene reads them by
    const write = /\b(?:u|tu|unit|tgt|this\.st|st|s|c\.u|b\.u|v\.unit|tv\.unit|by\.unit|src\.unit)\.(?:x|y|hp|maxHp|energy|alive|statuses|buffs|phase|time|units|rng|action|target|brk|brkLock|pledge|phases|barrier|cd|atkCd|face|moving|result|projectiles|homeX|homeY|goal|spot)\s*(?:[+\-*/]?=(?!=)|\+\+|--)/;
    for (const [f, src] of Object.entries(files)) {
      src.split('\n').forEach((line, i) => expect(write.test(line), `${f}:${i + 1}: ${line.trim()}`).toBe(false));
    }
  });
});
