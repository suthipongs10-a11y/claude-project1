/**
 * Presentation-only layout helpers for the battle scene. Everything here is pure: it reads plain
 * numbers copied out of the simulation and returns draw offsets / screen rectangles. Nothing is ever
 * written back to a Unit or the BattleState (tests/presentation.test.ts holds the scene to that).
 */

/** what the crowd spreader needs to know about one living unit (a copy, never the Unit itself) */
export interface SpreadIn { id: string; x: number; y: number; boss: boolean; bw: number; side: import('../core/battle').Side }

/** the arena's walkable band in world px (core/battle.ts ARENA), with a little slack for drawing */
const DRAW_MIN_Y = 232, DRAW_MAX_Y = 336;
/** how far a unit may be drawn away from where it really stands */
const MAX_OX = 20, MAX_OY = 20;

/** a small stable hash so ties are broken the same way every frame (no flicker, no randomness) */
function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0) / 4294967296;
}

/**
 * Front-line spreading: units whose bodies would be drawn on top of each other are pushed apart into
 * depth rows (mostly along y, a little along x). Bosses never move (their HUD, telegraphs and the fight
 * read off where they stand); small units overlapping a boss's body are pushed in front of it.
 * Returns the wanted draw offset per unit id. The result depends only on the input positions, so it is
 * stable from frame to frame; the scene eases toward it.
 */
export interface Spread { ox: number; oy: number; /** still mostly hidden behind a boss's body: that boss's y (draw it just over the boss) */ over?: number }

/** half the width a boss's sprite covers, from its body half-width (world px) */
const bossSpan = (bw: number) => bw * 1.3 + 6;

export function spreadTargets(units: readonly SpreadIn[], iterations = 8): Map<string, Spread> {
  const n = units.length;
  const ox = new Float64Array(n), oy = new Float64Array(n);
  for (let it = 0; it < iterations; it++) {
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const a = units[i], b = units[j];
      if (a.boss && b.boss) continue;
      if (a.boss || b.boss) {
        // a boss's sprite is wide and tall: a small unit level with it or behind it inside its span is hidden.
        // Level with it: step in front. Deeper behind: step out sideways (and, if still covered, it is drawn over).
        const bi = a.boss ? i : j, si = a.boss ? j : i;
        const boss = units[bi], sm = units[si];
        const hx = bossSpan(boss.bw);
        const dx = sm.x + ox[si] - boss.x, dy = sm.y + oy[si] - boss.y;
        if (Math.abs(dx) >= hx || dy >= 10) continue;
        if (dy > -16) oy[si] += (10 - dy) * 0.5;
        else ox[si] += (dx === 0 ? (hash(sm.id) < 0.5 ? -1 : 1) : Math.sign(dx)) * (hx - Math.abs(dx)) * 0.5;
        continue;
      }
      // two small units: elliptical personal space, wide enough that heads and overhead bars stay apart
      const rx = 22, ry = 12;
      const dx = (b.x + ox[j]) - (a.x + ox[i]), dy = (b.y + oy[j]) - (a.y + oy[i]);
      const nx = dx / rx, ny = dy / ry;
      const d = Math.sqrt(nx * nx + ny * ny);
      if (d >= 1) continue;
      // separate along the axis they overlap most on, preferring depth (y): x carries melee reach
      let ux: number, uy: number;
      if (d < 1e-4) {
        // exactly on top of each other: a fixed, per-pair direction
        const k = hash(a.id + '|' + b.id);
        ux = (k - 0.5) * 0.6; uy = k < 0.5 ? -1 : 1;
      } else { ux = nx / d; uy = ny / d; }
      const push = (1 - d) * 0.5;
      const px = ux * rx * push * 0.45, py = uy * ry * push * 1.15;
      ox[i] -= px; oy[i] -= py;
      ox[j] += px; oy[j] += py;
    }
    for (let i = 0; i < n; i++) {
      if (units[i].boss) { ox[i] = 0; oy[i] = 0; continue; }
      ox[i] = Math.max(-MAX_OX, Math.min(MAX_OX, ox[i]));
      oy[i] = Math.max(-MAX_OY, Math.min(MAX_OY, oy[i]));
      // never draw a unit off the floor band: push it the other way instead
      const y = units[i].y + oy[i];
      if (y < DRAW_MIN_Y) oy[i] += DRAW_MIN_Y - y;
      if (y > DRAW_MAX_Y) oy[i] -= y - DRAW_MAX_Y;
    }
  }
  const out = new Map<string, Spread>();
  units.forEach((u, i) => {
    const hid = u.boss ? undefined : units.find(b => b.boss && Math.abs(u.x + ox[i] - b.x) < bossSpan(b.bw) * 0.75 && u.y + oy[i] < b.y - 2);
    out.set(u.id, { ox: ox[i], oy: oy[i], over: hid?.y });
  });
  return out;
}

/** an axis-aligned screen rectangle (UI camera px, 1280x720) */
export interface Rect { x: number; y: number; w: number; h: number }
export const overlaps = (a: Rect, b: Rect, pad = 0) =>
  a.x < b.x + b.w + pad && b.x < a.x + a.w + pad && a.y < b.y + b.h + pad && b.y < a.y + a.h + pad;

/**
 * Find a free spot for a transient label (skill banner, speech bubble): try the wanted spot, then step
 * up / down until it clears every rectangle in `taken`, staying inside [minY, maxY]. Undefined when no
 * spot is free within `tries` steps (the caller may drop a low-priority label).
 */
export function placeLabel(want: Rect, taken: readonly Rect[], minY: number, maxY: number, step: number, tries = 6): Rect | undefined {
  const clampY = (y: number) => Math.max(minY, Math.min(maxY - want.h, y));
  const offsets = [0];
  for (let i = 1; i <= tries; i++) offsets.push(-i * step, i * step);
  for (const o of offsets) {
    const r = { ...want, y: clampY(want.y + o) };
    if (!taken.some(t => overlaps(r, t, 2))) return r;
  }
  return undefined;
}
