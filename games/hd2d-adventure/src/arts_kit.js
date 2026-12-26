// Small tools that all classes use for their skills: where to, which way, who is there.
import { groundAt } from './player.js';
import { TAU } from './util.js';

export const R = Math.random, rr = (a, b) => a + R() * (b - a), any = l => l[Math.floor(R() * l.length)];
/** the direction somebody looks: [x, z]. floor = the height of the ground at a place near the height y */
export const fwd = h => [Math.sin(h), Math.cos(h)], floor = (x, z, y) => groundAt(x, z, y + 1).h;
/** where a skill lands: on the target, or d metres ahead */
export const spot = (P, t, d) => { const f = fwd(P.heading), x = t ? t.x : P.x + f[0] * d, z = t ? t.z : P.z + f[1] * d; return { x, z, y: floor(x, z, t ? t.y : P.y) }; };
/** a point in front of the body: up metres above the feet, out metres ahead */
export const muzzle = (P, up, out, h = P.heading) => ({ x: P.x + Math.sin(h) * out, y: P.y + up, z: P.z + Math.cos(h) * out });
/** unit direction from m to the target, turned by q; level when there is no target */
export const toward = (m, t, h, q = 0) => { let x = Math.sin(h), y = 0, z = Math.cos(h); if (t) { x = t.x - m.x; y = t.y + t.tall - m.y; z = t.z - m.z; const l = Math.hypot(x, y, z) || 1; if (Math.hypot(x, z) < 0.3) { x = Math.sin(h) * 0.5; z = Math.cos(h) * 0.5; } x /= l; y /= l; z /= l; } const c = Math.cos(q), s = Math.sin(q); return [x * c + z * s, y, z * c - x * s]; };
/** the foes within r of a place (and near the height y, if there is one) */
export const foes = (A, x, z, r, y) => A.mobs.filter(m => m.alive && Math.hypot(m.x - x, m.z - z) < r + m.size && (y === undefined || Math.abs(m.y - y) < 3.5));
/** does fn every so many seconds, for the `trail` of a shot or a piece of matter */
export const trail = (every, fn) => { let w = 0; return (s, dt) => { for (w -= dt; w <= 0; w += every) fn(s); }; };
/** n points on a circle: [[x, z, angle], ...] */
export const round = (x, z, r, n, a0 = 0) => Array.from({ length: n }, (_, i) => { const a = a0 + i / n * TAU; return [x + Math.sin(a) * r, z + Math.cos(a) * r, a]; });
/** a random point inside a circle */
export const within = (x, z, r) => { const a = R() * TAU, d = Math.sqrt(R()) * r; return [x + Math.sin(a) * d, z + Math.cos(a) * d]; };
