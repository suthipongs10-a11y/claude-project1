/**
 * Living knight camp (ค่ายอัศวิน), the pure part: who is in camp, who is on screen, where each knight goes and for
 * how long. Presentation only: it reads the profile and never changes it, draws nothing and uses its own seeded
 * random stream (never the save's), so it cannot touch the simulation, the summon odds or a battle.
 *
 * The scene (ui/camp.ts) is a side view in a fixed 640x160 world, the same pixel scale as the battles (a knight
 * is about 60 px tall). Feet stand on a ground band from y 116 (back) to y 150 (front); deeper = drawn later.
 * Every station below is also given as a percentage of the world in art/prompts/Camp-Prompts.md, so a painted
 * background lines up with it. Change a position here and there together.
 */
import { CLASSES, type Role } from '../core/data';

export const CAMP_W = 640;
export const CAMP_H = 160;
/** at most this many knights on screen; the rest of the roster rotates through the tents */
export const CAMP_CAP = 14;

export type Kind = 'melee' | 'shooter' | 'caster';
export type StationId = 'dummy' | 'spar' | 'watch' | 'fire' | 'forge' | 'board' | 'range' | 'sentry' | 'tent' | 'wander';

export interface CampKnight {
  uuid: string;
  classId: string;
  name: string;
  rarity: number;
  level: number;
  role: Role;
  family: string;
  kind: Kind;
  /** sheet key in the sprite manifest (the same one the battle uses: CLASSES[classId].sprite) */
  sprite: string;
  /** 0 healthy, 1 injured, 2 badly hurt: the hurt only rest */
  hurt: 0 | 1 | 2;
  /** in the tower formation: wears a small pennant */
  team: boolean;
}

/** a spot a knight can take: feet position, facing (1 = right), and what it aims at (dummies, targets, the anvil) */
export interface Slot {
  id: string;
  st: StationId;
  x: number;
  y: number;
  face: 1 | -1;
  /** only for these kinds (the range lanes) */
  kinds?: Kind[];
  /** only used at night (extra places round the fire) */
  night?: boolean;
  /** the dummy / target / anvil this slot works at */
  aim?: string;
}

/** props with a position (feet / base point), also used for hit tests and the art guide */
export const PROPS = {
  gate: { x: 20, y: 124 },
  tentL: { x: 70, y: 117 },
  board: { x: 110, y: 121 },
  dummy1: { x: 170, y: 123 },
  dummy2: { x: 200, y: 143 },
  dummy3: { x: 232, y: 123 },
  ring: { x: 284, y: 134 },
  banner: { x: 284, y: 119 },
  fire: { x: 372, y: 137 },
  anvil: { x: 450, y: 134 },
  furnace: { x: 478, y: 113 },
  tentR: { x: 522, y: 117 },
  target1: { x: 622, y: 124 },
  target2: { x: 624, y: 145 },
} as const;
export type PropId = keyof typeof PROPS;
/** the sparring ring's rope posts (left and right x, back and front y) */
export const RING = { x0: 254, x1: 314, back: 124, front: 147 };

export const SLOTS: Slot[] = [
  { id: 'sentry0', st: 'sentry', x: 50, y: 139, face: 1 },
  { id: 'board', st: 'board', x: 127, y: 125, face: -1 },
  { id: 'dummy1', st: 'dummy', x: 151, y: 123, face: 1, aim: 'dummy1' },
  { id: 'dummy2', st: 'dummy', x: 181, y: 143, face: 1, aim: 'dummy2' },
  { id: 'dummy3', st: 'dummy', x: 213, y: 123, face: 1, aim: 'dummy3' },
  { id: 'watch0', st: 'watch', x: 243, y: 149, face: 1 },
  { id: 'spar0', st: 'spar', x: 271, y: 134, face: 1 },
  { id: 'spar1', st: 'spar', x: 297, y: 134, face: -1 },
  { id: 'watch1', st: 'watch', x: 323, y: 151, face: -1 },
  { id: 'fire0', st: 'fire', x: 350, y: 129, face: 1 },
  { id: 'fire1', st: 'fire', x: 396, y: 129, face: -1 },
  { id: 'fire2', st: 'fire', x: 355, y: 148, face: 1 },
  { id: 'fire3', st: 'fire', x: 391, y: 148, face: -1 },
  { id: 'fire4', st: 'fire', x: 361, y: 121, face: 1, night: true },
  { id: 'fire5', st: 'fire', x: 383, y: 121, face: -1, night: true },
  { id: 'forge0', st: 'forge', x: 433, y: 134, face: 1, aim: 'anvil' },
  { id: 'forge1', st: 'forge', x: 468, y: 146, face: -1 },
  { id: 'range0', st: 'range', x: 556, y: 124, face: 1, kinds: ['shooter'], aim: 'target1' },
  { id: 'range1', st: 'range', x: 581, y: 121, face: 1, kinds: ['shooter'], aim: 'target1' },
  { id: 'range2', st: 'range', x: 558, y: 147, face: 1, kinds: ['caster'], aim: 'target2' },
  { id: 'range3', st: 'range', x: 584, y: 144, face: 1, kinds: ['caster', 'shooter'], aim: 'target2' },
  { id: 'sentry1', st: 'sentry', x: 540, y: 134, face: -1 },
  { id: 'wander0', st: 'wander', x: 98, y: 146, face: 1 },
  { id: 'wander1', st: 'wander', x: 236, y: 148, face: -1 },
  { id: 'wander2', st: 'wander', x: 420, y: 121, face: -1 },
  { id: 'wander3', st: 'wander', x: 494, y: 149, face: 1 },
];
/** tent doors: knights enter and leave the camp here (inside a tent there is room for anyone) */
export const DOORS = [{ id: 'tentL', x: PROPS.tentL.x, y: 119 }, { id: 'tentR', x: PROPS.tentR.x, y: 119 }];

// ------------------------------------------------------------------ seeded helpers (own stream, never the save's)
export function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
/** mulberry32: a tiny deterministic stream for presentation */
export function campRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ------------------------------------------------------------------ who is in camp
/** melee / bow-and-gun / spell: what a knight trains at */
export function kindOf(classId: string): Kind {
  const c = CLASSES[classId];
  if (!c || c.range === 'melee') return 'melee';
  return c.basic && c.basic !== 'BASIC_MELEE' ? 'caster' : 'shooter';
}

interface RosterLike {
  roster: { uuid: string; classId: string; name: string; rarity: number; level: number; life: string }[];
  formation: (string | null)[];
  fallen?: { uuid: string }[];
  run?: { members: { uuid: string }[] } | null;
}

/** knights who are at camp: not fallen, not out climbing the tower (a climb's members are away) */
export function campKnights(p: RosterLike): CampKnight[] {
  const dead = new Set((p.fallen ?? []).map(f => f.uuid));
  const away = new Set((p.run?.members ?? []).map(m => m.uuid));
  const team = new Set(p.formation.filter((u): u is string => !!u));
  const out: CampKnight[] = [];
  for (const k of p.roster) {
    const c = CLASSES[k.classId];
    if (!c || k.life === 'fallen' || dead.has(k.uuid) || away.has(k.uuid)) continue;
    out.push({
      uuid: k.uuid, classId: k.classId, name: k.name, rarity: k.rarity, level: k.level, role: c.role, family: c.family,
      kind: kindOf(k.classId), sprite: c.sprite, hurt: k.life === 'severe' ? 2 : k.life === 'injured' ? 1 : 0, team: team.has(k.uuid),
    });
  }
  return out;
}

/** a fixed shuffle of the camp for one seed (formation first, then the rest in seeded order) */
export function campOrder(pool: CampKnight[], seed: number): CampKnight[] {
  const r = campRng(seed);
  const rest = pool.filter(k => !k.team).sort((a, b) => (a.uuid < b.uuid ? -1 : a.uuid > b.uuid ? 1 : 0));
  for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
  return [...pool.filter(k => k.team), ...rest];
}

/**
 * Who is on screen at rotation step `step`: the formation always (they are the ones the player cares about), then
 * a window over the rest that moves on by one knight per step, so one walks into a tent and another comes out.
 * Never more than `cap`; with a roster that fits, everybody is always there.
 */
export function rotation(order: CampKnight[], cap: number, step: number): string[] {
  if (order.length <= cap) return order.map(k => k.uuid);
  const team = order.filter(k => k.team).slice(0, cap);
  const rest = order.filter(k => !k.team);
  const n = cap - team.length;
  const out = team.map(k => k.uuid);
  if (!rest.length || n <= 0) return out;
  const off = ((step % rest.length) + rest.length) % rest.length;
  for (let i = 0; i < Math.min(n, rest.length); i++) out.push(rest[(off + i) % rest.length].uuid);
  return out;
}

// ------------------------------------------------------------------ what a knight does next
const W0: Record<StationId, number> = { dummy: 0, spar: 0, watch: 0.8, fire: 0.6, forge: 0.5, board: 0.6, range: 0, sentry: 0.4, tent: 0.7, wander: 0.8 };

/** how much a knight wants each station (0 = never) */
export function stationWeights(k: Pick<CampKnight, 'kind' | 'role' | 'hurt'>, night: boolean, sparWaiting = false): Record<StationId, number> {
  const w = { ...W0 };
  if (k.hurt) {
    // the hurt rest: by the fire, in a tent, or a slow look at the notice board
    w.fire = k.hurt === 2 ? 2 : 3; w.tent = k.hurt === 2 ? 4 : 2; w.forge = 0; w.sentry = 0; w.wander = k.hurt === 2 ? 0 : 0.6; w.watch = k.hurt === 2 ? 0 : 0.6;
    return w;
  }
  if (k.kind === 'melee') { w.dummy = 4; w.spar = sparWaiting ? 7 : 2.5; w.watch = 1.5; w.sentry = 1; }
  else if (k.kind === 'shooter') { w.range = 5; }
  else { w.range = 4; w.fire += 0.6; }
  if (k.role === 'Tank' || k.role === 'Hybrid') { w.forge += 1; w.sentry += 1.2; }
  if (k.role === 'Support') { w.fire += 1.5; w.tent += 1; w.dummy *= 0.5; w.spar *= 0.6; }
  if (night) {
    // after dark the fire draws a crowd and training thins out
    w.fire *= 3.5; w.tent *= 1.5; w.dummy *= 0.45; w.range *= 0.45; w.spar *= 0.6; w.board *= 0.5; w.watch *= 0.6; w.sentry *= 1.5;
  }
  return w;
}

/** activity length in seconds of camp time */
export function durationOf(st: StationId, night: boolean, r: () => number): number {
  const [a, b] = ({ dummy: [10, 18], spar: [12, 20], watch: [8, 14], fire: night ? [24, 42] : [14, 28], forge: [10, 18], board: [5, 9], range: [10, 18], sentry: [12, 22], tent: [8, 20], wander: [5, 10] } as Record<StationId, [number, number]>)[st];
  return a + (b - a) * r();
}

export interface CampPick { st: StationId; slot?: Slot; door?: (typeof DOORS)[number]; dur: number }

/**
 * Choose the next activity. `free` lists the slots nobody holds (the scene keeps the occupancy); a station with no
 * free slot (for this kind) cannot be picked, the tent always can. Does not repeat the previous station unless
 * nothing else is possible. Deterministic for a given stream and occupancy.
 */
export function pickActivity(k: Pick2, free: Slot[], night: boolean, r: () => number, prev?: StationId, sparWaiting = false): CampPick {
  const w = stationWeights(k, night, sparWaiting);
  const open = (st: StationId) => free.filter(s => s.st === st && (!s.kinds || s.kinds.includes(k.kind)) && (!s.night || night));
  const cands = (Object.keys(w) as StationId[]).filter(st => w[st] > 0 && (st === 'tent' || open(st).length));
  let pool = cands.filter(st => st !== prev);
  if (!pool.length) pool = cands.length ? cands : ['tent'];
  const tot = pool.reduce((a, st) => a + w[st], 0);
  let u = r() * tot, st = pool[pool.length - 1];
  for (const s of pool) { if ((u -= w[s]) < 0) { st = s; break; } }
  const dur = durationOf(st, night, r);
  if (st === 'tent') return { st, door: DOORS[Math.floor(r() * DOORS.length)], dur };
  const o = open(st);
  return { st, slot: o[Math.floor(r() * o.length)], dur };
}
type Pick2 = Pick<CampKnight, 'kind' | 'role' | 'hurt'>;

/** a knight's plan with nobody else in camp (every slot free): used by tests to check the stream is reproducible */
export function soloSchedule(k: Pick2, seed: number, n: number, night = false): { st: StationId; slot?: string; dur: number }[] {
  const r = campRng(seed);
  const out: { st: StationId; slot?: string; dur: number }[] = [];
  let prev: StationId | undefined;
  for (let i = 0; i < n; i++) {
    const p = pickActivity(k, SLOTS, night, r, prev);
    out.push({ st: p.st, slot: p.slot?.id ?? p.door?.id, dur: Math.round(p.dur * 100) / 100 });
    prev = p.st;
  }
  return out;
}
