/**
 * ลานประลอง (ทดลอง): the tester entry of the iso arena (core/field/field.ts, stage-1 prototype).
 *
 * Builds an arena fight for a tower floor: the floor's own foes (the stretch's encounters around that floor) pour in
 * over several waves, an elite in some, and the stretch's boss as the last wave on a boss floor (or when asked).
 * The fight reads the profile (formation, gear, fate, synergies) but never writes it: no deaths, no loot, no EXP.
 */
import type { PartyMember } from '../core/battle';
import { ENCOUNTERS, ENEMIES } from '../core/data';
import { createField, type FieldState, type GroupDef, type WaveDef } from '../core/field/field';
import { Rng, seedState } from '../core/rng';
import { partyFromFormation, type Profile } from './profile';
import { stretchOf } from './stretches';

const localFloor = (f: number) => ((f - 1) % 10) + 1;

export interface IsoOpts {
  /** end with the stretch's boss (default: only on a boss floor, local 5 / 10) */
  boss?: boolean;
}

/** the floor the tester plays by default: the floor of the climb under way, else the next floor to clear */
export function isoFloorFor(p: Profile): number {
  return Math.max(1, p.run?.floor ?? (p.stats.highestFloor + 1));
}

/** whether floor f is a boss floor of its stretch */
export const isBossFloor = (f: number) => localFloor(f) === 5 || localFloor(f) === 10;

/** the regular foes met around floor f (its stretch's encounters for the floors next to it) */
export function floorPool(f: number): string[] {
  const st = stretchOf(f);
  const l = localFloor(f);
  const near = [l - 1, l, l + 1].filter(x => st.enc[x]);
  const encs = (near.length ? near : [4]).flatMap(x => st.enc[x] ?? []);
  const ids = new Set<string>();
  for (const id of encs) for (const e of ENCOUNTERS.find(x => x.id === id)?.slots ?? []) if (e && !ENEMIES[e].boss) ids.add(e);
  return [...ids].sort();
}

/**
 * The waves of floor f: 5 waves growing from ~10 to ~24 foes (more on deeper floors), each in 2-4 groups from different
 * edges a few seconds apart (the team ends up surrounded); waves 2 and 4 bring an elite; a boss floor ends with its boss and escort.
 */
export function isoWaves(f: number, seed: string, o: IsoOpts = {}): WaveDef[] {
  const r = new Rng(seedState(`${seed}-plan`));
  const pool = floorPool(f);
  const melee = pool.filter(id => ENEMIES[id].range === 'melee');
  const base = 10 + Math.min(8, Math.floor(f / 8));
  const out: WaveDef[] = [];
  const N = 5;
  for (let w = 0; w < N; w++) {
    const size = Math.round(base * (1 + 0.35 * w));
    const nG = 2 + Math.min(2, Math.floor((w + 1) / 2));
    const groups: GroupDef[] = [];
    let edge = r.int(0, 3);
    let left = size;
    for (let g = 0; g < nG; g++) {
      const n = g === nG - 1 ? left : Math.max(2, Math.round(size / nG));
      left -= n;
      const ids = Array.from({ length: n }, () => r.pick(pool));
      const elite = (w === 1 || w === 3) && g === 0;
      if (elite) ids[0] = r.pick(melee.length ? melee : pool);
      groups.push({ at: g * 2.5, edge: edge as GroupDef['edge'], ids, ...(elite ? { elite: true } : {}) });
      edge = (edge + 1 + r.int(0, 2)) % 4;
      if (left <= 0) break;
    }
    out.push({ groups });
  }
  const boss = o.boss ?? isBossFloor(f);
  if (boss) {
    const st = stretchOf(f);
    const enc = ENCOUNTERS.find(e => e.id === (localFloor(f) <= 5 ? st.miniBoss : st.bigBoss))!;
    const ids = enc.slots.filter((x): x is string => !!x);
    // the boss (and a twin) first, its escort and a few of the floor's foes from the other edges
    const bosses = ids.filter(id => ENEMIES[id].boss), escort = ids.filter(id => !ENEMIES[id].boss);
    const e0 = r.int(0, 3);
    out.push({ boss: true, groups: [
      { at: 0, edge: e0 as GroupDef['edge'], ids: bosses, boss: true },
      { at: 2, edge: ((e0 + 2) % 4) as GroupDef['edge'], ids: [...escort, r.pick(pool), r.pick(pool)] },
      { at: 9, edge: ((e0 + 1) % 4) as GroupDef['edge'], ids: [r.pick(pool), r.pick(pool), r.pick(pool)] },
    ] });
  }
  return out;
}

/** an arena fight for any party (the tester and the balance script) */
export function isoBattle(party: PartyMember[], floor: number, seed: string, o: IsoOpts = {}): FieldState {
  return createField(party, isoWaves(floor, seed, o), floor, seed);
}

/** the tester's fight: the player's formation at floor f (read only) */
export function isoTrialBattle(p: Profile, floor: number, o: IsoOpts = {}, seed = `iso-${Date.now() % 1e9}`): FieldState {
  return isoBattle(partyFromFormation(p), floor, seed, o);
}
