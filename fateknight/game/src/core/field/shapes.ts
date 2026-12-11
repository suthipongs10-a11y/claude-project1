/**
 * Floor shapes of the iso arena (core/field/field.ts): where an area skill, a boss telegraph or a lingering ground
 * zone lands. Floor units, isotropic (the scene projects them 2:1). Pure math, no state.
 */

/** a disc; `r0` > 0 makes it a ring (an annulus from r0 to r) */
export interface CircleShape { k: 'circle'; x: number; y: number; r: number; r0?: number }
/** a wedge from (x, y) toward `ang` (radians), `half` its half-opening, `r` its reach */
export interface ConeShape { k: 'cone'; x: number; y: number; r: number; ang: number; half: number }
/** a band from (x, y) to (x2, y2), `w` wide */
export interface LineShape { k: 'line'; x: number; y: number; x2: number; y2: number; w: number }
/** a bolt jumping from the caster (x, y) through `ids` in order (chain lightning: no area, the hops are the targets) */
export interface ChainShape { k: 'chain'; x: number; y: number; ids: string[] }
export type Shape = CircleShape | ConeShape | LineShape | ChainShape;

/** does a body of half-width `bw` standing at (px, py) touch the shape? (a chain touches only its own hops) */
export function touches(sh: Shape, px: number, py: number, bw: number): boolean {
  switch (sh.k) {
    case 'circle': {
      const d = Math.hypot(px - sh.x, py - sh.y);
      return d <= sh.r + bw * 0.6 && (!sh.r0 || d >= sh.r0 - bw * 0.6);
    }
    case 'cone': {
      const dx = px - sh.x, dy = py - sh.y;
      const d = Math.hypot(dx, dy);
      if (d > sh.r + bw * 0.6) return false;
      if (d <= bw + 4) return true;
      let a = Math.atan2(dy, dx) - sh.ang;
      while (a > Math.PI) a -= Math.PI * 2;
      while (a < -Math.PI) a += Math.PI * 2;
      // the body's own width widens the wedge a little at short range
      return Math.abs(a) <= sh.half + Math.atan2(bw * 0.6, Math.max(1, d));
    }
    case 'line': {
      const vx = sh.x2 - sh.x, vy = sh.y2 - sh.y;
      const L2 = vx * vx + vy * vy || 1;
      const t = Math.max(0, Math.min(1, ((px - sh.x) * vx + (py - sh.y) * vy) / L2));
      return Math.hypot(px - (sh.x + vx * t), py - (sh.y + vy * t)) <= sh.w / 2 + bw * 0.6;
    }
    case 'chain': return false;
  }
}

/** the centre of a shape (where its burst is drawn) */
export function shapeCentre(sh: Shape): [number, number] {
  switch (sh.k) {
    case 'circle': return [sh.x, sh.y];
    case 'cone': return [sh.x + Math.cos(sh.ang) * sh.r * 0.55, sh.y + Math.sin(sh.ang) * sh.r * 0.55];
    case 'line': return [(sh.x + sh.x2) / 2, (sh.y + sh.y2) / 2];
    case 'chain': return [sh.x, sh.y];
  }
}

/** the nearest point just outside the shape for a body at (px, py) (knights stepping out of a telegraph) */
export function exitDir(sh: Shape, px: number, py: number): [number, number] {
  let dx = 0, dy = 0;
  switch (sh.k) {
    case 'circle': dx = px - sh.x; dy = py - sh.y; break;
    case 'cone': {
      // sideways out of the wedge, away from its axis (and a little back toward the apex side)
      const ax = Math.cos(sh.ang), ay = Math.sin(sh.ang);
      const rx = px - sh.x, ry = py - sh.y;
      const side = rx * -ay + ry * ax >= 0 ? 1 : -1;
      dx = -ay * side - ax * 0.25; dy = ax * side - ay * 0.25;
      break;
    }
    case 'line': {
      const vx = sh.x2 - sh.x, vy = sh.y2 - sh.y;
      const side = (px - sh.x) * -vy + (py - sh.y) * vx >= 0 ? 1 : -1;
      dx = -vy * side; dy = vx * side;
      break;
    }
    case 'chain': return [0, 0];
  }
  const d = Math.hypot(dx, dy);
  return d < 1e-6 ? [1, 0] : [dx / d, dy / d];
}
