/**
 * คุ้มกัน (escort) on the iso field: the quest form where the knights protect something that cannot fight
 * (a supply wagon, a royal envoy's carriage, a gem cart). The quest rules (modifiers, conditions, the verdict) are
 * core/questBattle.ts's; this module is the field side: the protected unit (the "cart"), its route, the ambush waves,
 * and how an escort fight ends.
 *
 *  - HOLD   the cart stands in the middle of the floor; waves pour in from the edges on the field's own wave clock
 *           (core/field/field.ts `waves`). Won when every wave is in and down.
 *  - CONVOY the cart rolls slowly along a road across the floor (screen left to right) and the team moves with it;
 *           each wave is an ambush that springs when the cart reaches its point on the road (ESCORT.ambush), from the
 *           edge beside it. The cart slows while a foe touches it. Won when it reaches the exit; what is left flees.
 *  Lost when the cart is destroyed, when every knight is down, or at the time cap (FIELD.limit).
 *
 * Foes split into raiders (Unit.raid high: they go for the cart) and hunters (Unit.raid low: they go for the knights);
 * the knights' field AI anchors on the cart (field.ts engageGuarding / moveGuarding / follow): tanks hold beside it and
 * meet what comes, melee intercept threats to it first, ranged and healers stay close to it.
 *
 * Deterministic like every field fight: the route is a pure function of the floor, the cart's motion uses no random
 * draw, ambush edges are picked from the cart's position. Every hook in field.ts is gated on FieldInfo.guard, so no
 * other field fight (the PvE trial, the duels) changes by a byte (tests/isoQuestPins.test.ts).
 */
import { DT, knightUnit, type BattleEvent, type PartyMember, type Unit } from '../battle';
import { ENEMIES } from '../data';
import { rollKnight } from '../knight';
import { unitPower } from '../powerCheck';
import { Rng, seedState } from '../rng';
import { FIELD, createField, hordeFoe, type FieldEvent, type FieldState, type FoeMul, type GroupDef, type WaveDef } from './field';

export type EscortMode = 'hold' | 'convoy';
/** what is protected: the scene draws each by code (scenes/isoEscort.ts) */
export type CargoKind = 'wagon' | 'envoy' | 'relic';
/** the backdrop the scene paints (painted art may replace it: scenes/isoArt.ts) */
export type EscortBackdrop = 'road' | 'gate';

/** an escort's own part of a quest spec (QuestSpec.field): public, plain JSON */
export interface EscortSpec {
  mode: EscortMode;
  cargo: CargoKind;
  backdrop: EscortBackdrop;
  /** Thai name of what is protected (เกวียนเสบียง, รถม้าทูตหลวง ...) */
  name: string;
  /** its max HP as a share of a level-`level` reference knight's (ESCORT.refClass) */
  hp: number;
  level: number;
  /** the waves; a convoy's groups carry `side` (far / near edge of the road), a hold's their edge */
  plan: WaveDef[];
}

export const ESCORT = {
  /** the cart's pull on foes in floor units of "nearness" (a taunt is 60); each foe multiplies it by its Unit.raid */
  lure: 60,
  /** Unit.raid of a raider group (goes for the cart) and of a hunter group (goes for the knights) */
  raid: { raider: 4, hunter: 0.25 },
  /** the cart's body half-width (floor units) and the class whose sturdiness it borrows */
  bw: 17, refClass: 'K003',
  /** convoy: the road from the left corner to the right one (inset from the edges), its sway, speed (floor units / s),
   *  the share of the speed kept while a foe touches the cart, and the ambush points (share of the road) per wave */
  inset: 110, sway: 50, speed: 6, blocked: 0.45,
  ambush: [0, 0.18, 0.36, 0.55, 0.72, 0.84],
  /** grading of a won escort by the cart's HP left (game/quests.ts pays a modest bonus) */
  clean: 0.8, fair: 0.5,
  /** an S / SS escort's mini-boss takes this share of the quest's extra strength (FoeMul.boss) */
  bossShare: 0.4,
  /**
   * The quest power bar (game/powerGate.ts questCheck) of an escort: no foe stands on the field when it starts, so the
   * "enemy power" is every foe of every wave as it would come in (escortFoePower) times this share. Calibrated with
   * `npm run iso-quest-balance -- --bands` so each band of the bar (core/powerCheck.ts POWER_BANDS, unchanged) means
   * about what it means for a lane quest: the table it printed is in docs/ISO_QUEST_TH.md.
   */
  power: 0.25,
} as const;

/** an escort fight's own runtime (plain JSON) */
export interface EscortRt {
  mode: EscortMode;
  cargo: string;
  /** convoy: the road (floor points), its length, how far along the cart is (floor units) */
  path?: [number, number][];
  len?: number;
  along?: number;
  /** set once: the cart reached the exit */
  arrived?: boolean;
}
declare module '../battle' {
  interface BattleState {
    /** set on an escort fight (core/field/escort.ts) */
    escort?: EscortRt;
  }
}
export type EscortState = FieldState & { escort: EscortRt };
export const isEscort = (s: { escort?: EscortRt; field?: unknown }): s is EscortState => !!s.escort && !!s.field;

// ------------------------------------------------------------------ the road
/** the convoy's road: from the floor's left corner to its right one (screen left to right), swaying across the middle */
export function convoyPath(): [number, number][] {
  const L = FIELD.L, a = ESCORT.inset;
  const sx = a, sy = L - a, ex = L - a, ey = a;
  const nx = Math.SQRT1_2, ny = Math.SQRT1_2;
  const out: [number, number][] = [];
  const N = 12;
  for (let i = 0; i <= N; i++) {
    const t = i / N, w = Math.sin(t * Math.PI * 2) * ESCORT.sway;
    out.push([Math.round((sx + (ex - sx) * t + nx * w) * 100) / 100, Math.round((sy + (ey - sy) * t + ny * w) * 100) / 100]);
  }
  return out;
}
const segLen = (p: [number, number][], i: number) => Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]);
export const pathLength = (p: [number, number][]) => p.slice(0, -1).reduce((a, _, i) => a + segLen(p, i), 0);
/** the point `d` floor units along the road and the way it runs there */
export function pointAt(p: [number, number][], d: number): { x: number; y: number; dir: [number, number] } {
  let left = Math.max(0, d);
  for (let i = 0; i < p.length - 1; i++) {
    const l = segLen(p, i);
    if (left <= l || i === p.length - 2) {
      const k = l ? Math.min(1, left / l) : 0;
      const dx = (p[i + 1][0] - p[i][0]) / (l || 1), dy = (p[i + 1][1] - p[i][1]) / (l || 1);
      return { x: p[i][0] + (p[i + 1][0] - p[i][0]) * k, y: p[i][1] + (p[i + 1][1] - p[i][1]) * k, dir: [dx, dy] };
    }
    left -= l;
  }
  const n = p.length - 1;
  return { x: p[n][0], y: p[n][1], dir: [1, 0] };
}

// ------------------------------------------------------------------ planning
export interface EscortPool { melee: string[]; ranged: string[] }
/**
 * The waves of an escort (pure: the same stream gives the same plan). Waves grow from ESCORT-sized to about twice that,
 * 2-3 groups each, some raiders (go for the cart, `raidShare` of the groups) and the rest hunters; waves 2 and 4 bring
 * an elite; `boss` (S / SS writs) ends with the zone's mini-boss and its escort.
 */
export function escortPlan(r: Rng, pool: EscortPool, rank: number, mode: EscortMode, raidShare: number, boss?: string[]): WaveDef[] {
  const all = [...pool.melee, ...pool.ranged];
  const N = 4;
  const out: WaveDef[] = [];
  let side: 'far' | 'near' = r.chance(0.5) ? 'far' : 'near';
  let edge = r.int(0, 3);
  for (let w = 0; w < N; w++) {
    // a stand round the cart must clear every wave (a convoy may outrun the last of one): a little smaller
    const size = Math.round((mode === 'hold' ? 6 : 7) * (1 + 0.3 * w)) + Math.floor(rank / 2);
    const nG = 2 + (w >= 2 ? 1 : 0);
    const groups: GroupDef[] = [];
    let left = size;
    for (let g = 0; g < nG && left > 0; g++) {
      const n = g === nG - 1 ? left : Math.max(2, Math.round(size / nG));
      left -= n;
      const raider = r.chance(raidShare);
      // raiders are quick hands and archers who strike at the cart; hunters are the brawlers who go for the knights
      const ids = Array.from({ length: n }, () => r.pick(raider ? all : pool.melee.length ? pool.melee : all));
      const elite = (w === 1 || w === 3) && g === 0;
      if (elite) ids[0] = r.pick(pool.melee.length ? pool.melee : all);
      groups.push({ at: g * 3, edge: edge as GroupDef['edge'], ids, raid: raider ? ESCORT.raid.raider : ESCORT.raid.hunter,
        ...(mode === 'convoy' ? { side } : {}), ...(elite ? { elite: true } : {}) });
      side = side === 'far' ? 'near' : 'far';
      edge = (edge + 1 + r.int(0, 2)) % 4;
    }
    out.push({ groups });
  }
  if (boss?.length) {
    const bosses = boss.filter(Boolean);
    out.push({ boss: true, groups: [
      { at: 0, edge: edge as GroupDef['edge'], ids: bosses, boss: true, raid: ESCORT.raid.hunter, ...(mode === 'convoy' ? { side } : {}) },
      { at: 2.5, edge: ((edge + 2) % 4) as GroupDef['edge'], ids: [r.pick(all), r.pick(all), r.pick(all)], raid: ESCORT.raid.raider, ...(mode === 'convoy' ? { side: side === 'far' ? 'near' as const : 'far' as const } : {}) },
    ] });
  }
  return out;
}

// ------------------------------------------------------------------ setup
/** the cart: a unit on the team's side that never acts or moves by itself, borrowing a sturdy knight's body */
function cartUnit(spec: EscortSpec, seed: string): Unit {
  const k = rollKnight(new Rng(seedState(`${seed}|cart`)), ESCORT.refClass, `cart-${seed}`, 1, spec.level);
  const u = knightUnit({ knight: k, slot: 0 });
  delete u.knightUuid;
  u.id = 'cart';
  u.slot = 5;
  u.name = spec.name;
  u.maxHp = u.hp = Math.max(1, Math.floor(u.maxHp * spec.hp));
  u.lure = ESCORT.lure;
  u.taunt = false;
  u.ddCharges = 0;
  u.dummy = true;
  u.fixed = true;
  u.bw = ESCORT.bw;
  u.melee = true;
  u.skills = []; u.ultimate = undefined;
  return u;
}

/** where the knights stand at the start, round the cart (front slots ahead of it, the back line behind) */
const START_SPOT: [number, number][] = [[46, -26], [46, 26], [-34, -48], [-50, 0], [-34, 48]];

/** an escort fight for `party`; `foe` scales its foes (the quest's strength and modifiers) */
export function createEscort(spec: EscortSpec, party: PartyMember[], floor: number, seed: string, foe: FoeMul): EscortState {
  const s = createField(party, spec.plan, floor, seed) as EscortState;
  const cart = cartUnit(spec, seed);
  const L = FIELD.L;
  let dir: [number, number] = [Math.SQRT1_2, -Math.SQRT1_2];
  const rt: EscortRt = { mode: spec.mode, cargo: cart.id };
  if (spec.mode === 'convoy') {
    const path = convoyPath();
    const at = pointAt(path, 0);
    cart.x = at.x; cart.y = at.y; dir = at.dir;
    rt.path = path; rt.len = Math.round(pathLength(path) * 100) / 100; rt.along = 0;
  } else { cart.x = L / 2; cart.y = L / 2; }
  cart.homeX = cart.x; cart.homeY = cart.y; cart.vx = 0; cart.vy = 0;
  cart.dir = 'SE'; cart.face = 1;
  for (const u of s.units) {
    const [a, b] = START_SPOT[u.slot] ?? [0, 50];
    u.x = u.homeX = cart.x + dir[0] * a - dir[1] * b;
    u.y = u.homeY = cart.y + dir[1] * a + dir[0] * b;
  }
  s.units.push(cart);
  s.field.guard = { id: cart.id, dir, ...(spec.mode === 'convoy' ? { manual: true, near: [cart.x, cart.y] as [number, number] } : {}) };
  s.field.foe = { boss: ESCORT.bossShare, ...foe };
  s.escort = rt;
  return s;
}

/** the power of every foe an escort will bring, each as it would come in (its wave's strength): the quest power bar */
export function escortFoePower(s: EscortState): number {
  let sum = 0, n = 0;
  s.field.waves.forEach((w, wi) => {
    for (const g of w.groups) g.ids.forEach((eid, i) => {
      const u = hordeFoe(eid, n++, s.floor, !!g.elite && i === 0 && !ENEMIES[eid].boss, s.field.foe, wi);
      sum += unitPower(u);
    });
  });
  return Math.round(sum);
}

// ------------------------------------------------------------------ tick (core/questBattle.ts runs these round fieldTick)
export const cartOf = (s: EscortState): Unit | undefined => s.units.find(u => u.id === s.escort.cargo);

/** before the field's tick: the convoy rolls on, an ambush springs when the cart reaches its point */
export function escortBefore(s: EscortState, ev: FieldEvent[]) {
  const e = s.escort, f = s.field;
  const cart = cartOf(s);
  if (!cart?.alive || e.mode !== 'convoy' || !e.path || e.arrived) return;
  const touched = s.units.some(u => u.alive && u.side === 'e' && Math.hypot(u.x - cart.x, u.y - cart.y) <= u.bw + cart.bw + 10);
  const slow = cart.statuses.some(x => x.id === 'slow') ? 0.6 : 1;
  const stop = cart.statuses.some(x => x.id === 'stun') ? 0 : 1;
  e.along = Math.min(e.len!, (e.along ?? 0) + ESCORT.speed * (touched ? ESCORT.blocked : 1) * slow * stop * DT);
  const at = pointAt(e.path, e.along);
  cart.x = cart.homeX = at.x; cart.y = cart.homeY = at.y;
  f.guard!.dir = at.dir;
  // an ambush comes in on the stretch of road a little ahead of the cart
  f.guard!.near = [at.x + at.dir[0] * 60, at.y + at.dir[1] * 60];
  const share = e.along / (e.len || 1);
  const next = f.wave + 1;
  if (next < f.waves.length && share >= (ESCORT.ambush[next] ?? 1)) {
    f.wave = next;
    f.waveT = s.time + FIELD.waveLead;
    const L = FIELD.L;
    for (const g of f.waves[next].groups) {
      // the far side of the road (top of the screen) or the near side, whichever edge of that side is nearer the cart
      if (g.side === 'far') g.edge = cart.x < cart.y ? 3 : 0;
      else if (g.side === 'near') g.edge = L - cart.x < L - cart.y ? 1 : 2;
    }
    ev.push({ t: 'wave', n: next + 1, of: f.waves.length, boss: !!f.waves[next].boss });
  }
  if (e.along >= e.len!) e.arrived = true;
}

/** after the field's tick: the cart stays on its road (no knock-back or hook moves it) */
export function escortAfter(s: EscortState) {
  const cart = cartOf(s);
  if (!cart) return;
  cart.x = cart.homeX; cart.y = cart.homeY; cart.vx = 0; cart.vy = 0;
}

/** the cart's HP left as a share (0 when destroyed) */
export const cartLeft = (s: EscortState) => { const c = cartOf(s); return c?.alive ? Math.max(0, c.hp) / c.maxHp : 0; };

/** an escort's own verdict, if it has one now: the convoy arrived / every wave of a hold is down / the time cap */
export function escortVerdict(s: EscortState): { won: boolean; why: string } | undefined {
  const e = s.escort, f = s.field;
  if (e.mode === 'convoy' && e.arrived) return { won: true, why: 'ขบวนถึงประตูปลายทาง' };
  if (e.mode === 'hold') {
    const last = f.wave >= f.waves.length - 1 && f.waves[f.wave]?.groups.every(g => g.done);
    if (last && !s.units.some(u => u.alive && u.side === 'e' && !u.minion)) return { won: true, why: `ยืนหยัดครบ ${f.waves.length} ระลอก` };
  }
  if (s.time >= f.limit) return { won: false, why: 'หมดเวลา' };
  return undefined;
}

/** the foes still standing turn and run (a convoy that got through) */
export function escortFlee(s: EscortState, ev: BattleEvent[]) {
  for (const u of s.units) {
    if (!u.alive || u.side !== 'e') continue;
    u.alive = false;
    ev.push({ t: 'quest', kind: 'flee', unit: u.id, text: 'หนี!' });
    ev.push({ t: 'expire', unit: u.id });
  }
}

/** the live objective line (presentation) */
export function escortGoal(s: EscortState): string {
  const e = s.escort, f = s.field, c = cartOf(s);
  const hp = c ? Math.round(Math.max(0, c.hp) / c.maxHp * 100) : 0;
  const wave = f.wave < 0 ? 'เตรียมพร้อม' : `ระลอก ${f.wave + 1}/${f.waves.length}`;
  if (e.mode === 'convoy') return `${wave} • ทางที่เหลือ ${Math.max(0, Math.round(100 - (e.along ?? 0) / (e.len || 1) * 100))}% • ${c?.name ?? ''} ${hp}%`;
  return `${wave} • ${c?.name ?? ''} ${hp}%`;
}
