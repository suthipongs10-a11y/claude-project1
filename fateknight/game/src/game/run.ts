/** A tower run (GDD ch.03/14): party HP and Death's Door persist between floors; the fallen stay fallen. */
import { CLASSES, ENCOUNTERS, ENEMIES } from '../core/data';
import { rollKnight, type KnightInstance } from '../core/knight';
import { Rng, seedState } from '../core/rng';
import type { BattleState, PartyMember } from '../core/battle';

/** hp undefined = full health (battle max HP is derived + tuned inside the engine) */
export interface RunMember { knight: KnightInstance; slot: number; hp?: number; ddUsed: boolean; fallen: boolean }

export interface FallenRecord { name: string; classId: string; floor: number; cause: string; level: number }

export interface RunState {
  seed: string;
  floor: number;
  members: RunMember[];
  fallen: FallenRecord[];
  battles: number;
}

export const FLOOR_NAMES_TH = ['', 'ป่ากระซิบ I', 'ป่ากระซิบ II', 'ป่ากระซิบ III', 'ป่ากระซิบ IV', 'ป่ากระซิบ V — Thorn Knight'];

export function newRun(seed = 'run-' + Date.now()): RunState {
  const rng = new Rng(seedState(seed));
  const lineup: [string, number][] = [['K003', 0], ['K042', 1], ['K031', 2], ['K021', 3], ['K062', 4]];
  const members = lineup.map(([cls, slot], i) => {
    const k = rollKnight(rng, cls, `${seed}-k${i}`, i === 1 ? 2 : 0, 3);
    return { knight: k, slot, hp: undefined, ddUsed: false, fallen: false };
  });
  return { seed, floor: 1, members, fallen: [], battles: 0 };
}

export function partyFor(run: RunState): PartyMember[] {
  return run.members.filter(m => !m.fallen).map(m => ({ knight: m.knight, slot: m.slot, hp: m.hp, deathsDoorUsed: m.ddUsed }));
}

export function encounterFor(floor: number) {
  return ENCOUNTERS[Math.min(ENCOUNTERS.length - 1, floor - 1)];
}

/** Apply battle outcome to the run. Returns names of knights who fell. */
export function settle(run: RunState, b: BattleState): string[] {
  const fell: string[] = [];
  for (const m of run.members) {
    if (m.fallen) continue;
    const u = b.units.find(x => x.knightUuid === m.knight.uuid);
    if (!u) continue;
    m.hp = u.hp;
    m.ddUsed = u.deathsDoor;
    if (!u.alive) {
      m.fallen = true;
      const boss = b.units.find(x => x.side === 'e' && x.boss);
      run.fallen.push({ name: m.knight.name, classId: m.knight.classId, floor: run.floor, level: m.knight.level,
        cause: boss ? ENEMIES[boss.defId].name : 'Whispering Woods' });
      fell.push(m.knight.name);
    } else {
      // short breather between floors: recover 35% max HP
      m.hp = Math.min(u.maxHp, u.hp + Math.floor(u.maxHp * 0.35));
    }
  }
  run.battles++;
  return fell;
}

export const className = (id: string) => CLASSES[id]?.nameTh ?? id;
