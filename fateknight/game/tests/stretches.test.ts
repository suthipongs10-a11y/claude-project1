/**
 * Tower stretches (game/stretches.ts): each 10-floor stretch has its own foes, bosses, names and arenas,
 * and every boss has one signature gimmick (core/battle.ts). Map generation, the content wrap-around and
 * each gimmick are checked here.
 */
import { describe, expect, it } from 'vitest';
import { applySkillNow, createBattle, emptyBonus, tick, type BattleEvent, type BattleState, type PartyMember } from '../src/core/battle';
import { ENCOUNTERS, ENEMIES, MINIONS, SKILLS } from '../src/core/data';
import { rollKnight } from '../src/core/knight';
import { Rng, seedState } from '../src/core/rng';
import { newProfile, summon } from '../src/game/profile';
import manifest from '../public/assets/sprites.json';
import { STRETCHES, stretchOf } from '../src/game/stretches';
import { arenaFor, bossPreview, floorName, genMap, startRun, zoneName } from '../src/game/tower';

const enc = (id: string) => ENCOUNTERS.find(e => e.id === id)!;
function team(ids: string[], seed: string, level: number, rarity = 2): PartyMember[] {
  const r = new Rng(seedState(seed));
  return ids.map((c, slot) => ({ knight: rollKnight(r, c, `u${slot}`, rarity, level), slot, bonus: emptyBonus() }));
}
const bossOf = (s: BattleState) => s.units.find(u => u.boss)!;
/** tick until `pred` sees an event (or the time runs out), returning every event seen */
function until(s: BattleState, pred: (e: BattleEvent) => boolean, sec = 60): BattleEvent[] {
  const all: BattleEvent[] = [];
  for (let i = 0; i < sec * 60 && s.phase !== 'done'; i++) {
    const ev = tick(s);
    all.push(...ev);
    if (ev.some(pred)) break;
  }
  return all;
}
const sprites = manifest as Record<string, unknown>;

describe('tower stretches', () => {
  it('every stretch is complete: names, encounters, bosses, previews and art all exist', () => {
    const bossIds = new Set<string>();
    for (const st of STRETCHES) {
      expect(st.floors.length).toBe(10);
      for (const l of [1, 2, 3, 4, 6, 7, 8, 9]) {
        expect(st.enc[l]?.length, `${st.id} floor ${l}`).toBeGreaterThan(0);
        for (const id of st.enc[l]) expect(enc(id), id).toBeTruthy();
      }
      for (const id of [st.miniBoss, st.bigBoss]) {
        const e = enc(id);
        expect(e, id).toBeTruthy();
        const b = e.slots.filter((x): x is string => !!x).filter(x => ENEMIES[x].boss);
        expect(b.length, id).toBeGreaterThan(0);
        // no boss repeats between stretches
        for (const x of b) { expect(bossIds.has(x), x).toBe(false); bossIds.add(x); }
      }
      expect(st.mini.moves.length).toBeGreaterThan(0);
      expect(st.big.moves.length).toBeGreaterThan(0);
      // every foe of the stretch has a sprite sheet, its skills exist
      for (const id of [...Object.values(st.enc).flat(), st.miniBoss, st.bigBoss])
        for (const eid of enc(id).slots) {
          if (!eid) continue;
          expect(sprites[ENEMIES[eid].sprite], ENEMIES[eid].sprite).toBeTruthy();
          for (const sk of [...ENEMIES[eid].skills, ENEMIES[eid].basic, ...(ENEMIES[eid].pattern?.cycle ?? [ENEMIES[eid].pattern?.skill ?? ENEMIES[eid].basic])]) expect(SKILLS[sk], sk).toBeTruthy();
        }
    }
    for (const m of Object.values(MINIONS)) expect(sprites[m.sprite], m.sprite).toBeTruthy();
  });

  it('each stretch generates its own map; past the last one the content cycles', () => {
    const p = newProfile('maps');
    const n = STRETCHES.length;
    for (let i = 0; i < n + 1; i++) {
      const base = i * 10;
      const st = STRETCHES[i % n];
      expect(stretchOf(base + 1)).toBe(st);
      const map = genMap(new Rng(seedState(`m${i}`)), p, base);
      expect(map.length).toBe(10);
      expect(map[4][0]).toEqual({ kind: 'boss', enc: st.miniBoss });
      expect(map[9][0]).toEqual({ kind: 'boss', enc: st.bigBoss });
      const own = new Set(Object.values(st.enc).flat());
      for (const floor of map) for (const node of floor) if (node.enc && node.kind !== 'boss') expect(own.has(node.enc), `${st.id} ${node.enc}`).toBe(true);
      // names, previews and arenas follow the stretch
      expect(floorName(base + 3)).toContain(st.floors[2]);
      expect(zoneName(base + 1)).toContain(st.zone);
      expect(bossPreview(base + 4)).toBe(st.mini);
      expect(bossPreview(base + 9)).toBe(st.big);
      expect(arenaFor(base + 10, true).bg).toBe(st.bg.big);
      if (i >= n) expect(floorName(base + 3)).toContain('วงลึก 2');
    }
  });

  it('a run started on a deeper stretch plays that stretch', () => {
    const p = newProfile('wild-run');
    p.stats.highestFloor = 10;
    summon(p, 1);
    p.formation[0] = p.roster[0].uuid;
    expect(startRun(p, 10)).toBeUndefined();
    expect(p.run!.map[4][0].enc).toBe(STRETCHES[1].miniBoss);
    expect(p.run!.map[9][0].enc).toBe(STRETCHES[1].bigBoss);
  });
});

describe('Ironhide: lane charge', () => {
  const firstCharge = (ids: string[], seed: string) => {
    const s = createBattle(team(ids, seed, 15), enc('W5_BOSS'), 15, seed);
    const b = bossOf(s);
    const ev = until(s, e => e.t === 'strike' && e.unit === b.id && e.skill === 'IB_LANE_CHARGE');
    ev.push(...tick(s));
    return { s, b, ev };
  };

  it('a shield-bearer blocks the charge and the boar reels', () => {
    const { s, b, ev } = firstCharge(['K003', 'K001', 'K021', 'K031'], 'lane-tank');
    const blk = ev.find(e => e.t === 'gimmick' && e.kind === 'block');
    expect(blk && blk.t === 'gimmick' && blk.by).toBe('p0');
    expect(b.statuses.some(x => x.id === 'stagger')).toBe(true);
    // the blocked blow carried no stun
    expect(s.units.find(u => u.id === 'p0')!.statuses.some(x => x.id === 'stun')).toBe(false);
  });

  it('with no shield-bearer the charge reaches the back line and stuns', () => {
    const { b, ev } = firstCharge(['K001', 'K007', 'K021', 'K031'], 'lane-none');
    expect(ev.some(e => e.t === 'gimmick' && e.kind === 'block')).toBe(false);
    const st = ev.find(e => e.t === 'strike' && e.unit === b.id && e.skill === 'IB_LANE_CHARGE');
    expect(st && st.t === 'strike' && ['p2', 'p3'].includes(st.targets[0])).toBe(true);
    expect(ev.some(e => e.t === 'status' && e.status === 'stun' && e.on)).toBe(true);
    expect(b.statuses.some(x => x.id === 'stagger')).toBe(false);
  });
});

describe('Grayfang: pack howl and the pack', () => {
  it('the howl grows with every packmate standing, stacks, and is capped', () => {
    const s = createBattle(team(['K001'], 'howl', 20), enc('W10_BOSS'), 20, 'howl');
    const b = bossOf(s);
    const pack = s.units.filter(u => u.side === 'e' && u.alive).length; // boss + wolf + howler
    applySkillNow(s, b.id, 'GF_HOWL');
    const atk = (id: string) => s.units.find(u => u.id === id)!.buffs?.find(x => x.id === 'atk')?.pct ?? 0;
    expect(atk(b.id)).toBeCloseTo(0.08 * (pack - 1), 5);
    expect(atk('e1')).toBeCloseTo(0.08 * (pack - 1), 5);
    applySkillNow(s, b.id, 'GF_HOWL');
    expect(atk(b.id)).toBeCloseTo(0.08 * (pack - 1) * 2, 5);
    for (let i = 0; i < 5; i++) applySkillNow(s, b.id, 'GF_HOWL');
    expect(atk(b.id)).toBeCloseTo(0.4, 5);
    // alone, the howl does nothing
    const t = createBattle(team(['K001'], 'howl', 20), enc('W10_BOSS'), 20, 'howl2');
    for (const u of t.units) if (u.side === 'e' && !u.boss) u.alive = false;
    applySkillNow(t, bossOf(t).id, 'GF_HOWL');
    expect(bossOf(t).buffs?.some(x => x.id === 'atk') ?? false).toBe(false);
  });

  it('calling the pack brings pups onto the foe side; the fight is won without killing them', () => {
    const s = createBattle(team(['K001', 'K021'], 'pups', 20), enc('W10_BOSS'), 20, 'pups');
    const b = bossOf(s);
    applySkillNow(s, b.id, 'GF_CALL_PACK');
    applySkillNow(s, b.id, 'GF_CALL_PACK');
    const pups = s.units.filter(u => u.alive && u.minion?.owner === b.id);
    expect(pups.length).toBe(4); // the brood may exceed the usual two-minion team cap
    expect(pups.every(u => u.side === 'e' && u.defId === 'M_WOLF_PUP')).toBe(true);
    for (const u of s.units) if (u.side === 'e' && !u.minion) u.hp = 1;
    for (const u of s.units) if (u.side === 'e' && !u.minion) { u.hp = 0; u.alive = false; }
    const ev = tick(s);
    expect(s.result).toBe('win');
    expect(ev.some(e => e.t === 'expire')).toBe(true);
  });
});
