/**
 * The battle scene is presentation only: what it draws (HUD, crowd spreading, label placement) must
 * never feed back into the simulation. These checks hold the scene's layout helpers and source to that:
 * the same seed gives the same battle whether or not the presentation runs alongside it every tick.
 */
import { describe, expect, it } from 'vitest';
import { createBattle, emptyBonus, tick, type BattleState, type PartyMember } from '../src/core/battle';
import { ENCOUNTERS } from '../src/core/data';
import { rollKnight } from '../src/core/knight';
import { Rng, seedState } from '../src/core/rng';
import { placeLabel, spreadTargets, type SpreadIn } from '../src/scenes/layout';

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
