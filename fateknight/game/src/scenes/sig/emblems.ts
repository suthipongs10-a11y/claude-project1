/**
 * Personal emblems (presentation only): one crisp glyph per knight, drawn by code from the vector helpers in geo.ts.
 * An emblem is a motif (the knight's own sign, taken from its class, theme or weapon) inside a frame (rim). Every
 * knight has its own motif; the frame adds a second silhouette cue. tests/skillSig.test.ts rasterises all of them and
 * holds every pair apart by a pixel-difference threshold (the closest pairs are reported).
 *
 * Design box 100 x 100, centre (50, 50); a motif fills a radius of about 44 (the frame shrinks it to fit inside).
 */
import { arc, circ, ellipse, HI, LO, MID, ngon, type Op, Pen, poly, quad, rect, ring, seg, star, stroke, xf, type Contour } from './geo';

type Motif = (p: Pen) => void;
const PI = Math.PI;

// ------------------------------------------------------------------ shared parts
/** a sword standing point-up along x = 50 from `top` to `bot`, then rotated by `rot` about (50, 50) */
function swordParts(top = 6, bot = 94, w = 11, guard = 36, rot = 0, s = 1, dx = 0, dy = 0): { blade: Contour; guard: Contour; grip: Contour; pommel: Contour } {
  const gy = bot - (bot - top) * 0.26;
  const T = (c: Contour) => xf(c, s, dx, dy, rot);
  return {
    blade: T(poly(50, top, 50 + w / 2, top + w * 0.9, 50 + w / 2, gy, 50 - w / 2, gy, 50 - w / 2, top + w * 0.9)),
    guard: T(rect(50 - guard / 2, gy, guard, 7)),
    grip: T(rect(50 - 3.5, gy + 7, 7, bot - gy - 13)),
    pommel: T(circ(50, bot - 4, 5.5, 16)),
  };
}
function sword(p: Pen, top = 6, bot = 94, w = 11, guard = 36, rot = 0, s = 1, dx = 0, dy = 0) {
  const q = swordParts(top, bot, w, guard, rot, s, dx, dy);
  p.F(q.blade).M(q.guard, q.grip, q.pommel);
}
/** a bird with spread wings, seen from the front (heraldic) or side */
function wingShape(flip: boolean, cx = 50, cy = 50, s = 1): Contour {
  // one wing: feathers stepping down from the shoulder outward
  const w = poly(0, 0, 10, -12, 26, -22, 44, -26, 40, -16, 46, -12, 40, -4, 44, 2, 34, 6, 36, 12, 24, 12, 12, 10);
  return xf(w.map((v, i) => (i % 2 ? v + cy : v + cx)), s, 0, 0, 0, cx, cy, flip);
}
const W2 = (p: Pen, cx = 50, cy = 50, s = 1) => p.F(wingShape(false, cx, cy, s), wingShape(true, cx, cy, s));

// ------------------------------------------------------------------ motifs
export const MOTIFS: Record<string, Motif> = {
  // ---- martial
  sword: p => sword(p),
  twinblades: p => { sword(p, 8, 92, 9, 28, PI / 4); sword(p, 8, 92, 9, 28, -PI / 4); },
  greatsword: p => { const q = swordParts(4, 96, 20, 48); p.F(q.blade).M(q.guard, q.grip, q.pommel).X(rect(48, 16, 4, 44)); },
  lance: p => p.F(poly(50, 4, 58, 60, 54, 66, 54, 96, 46, 96, 46, 66, 42, 60)).M(poly(54, 22, 90, 28, 80, 36, 90, 44, 54, 40)),
  halberd: p => p.M(rect(46, 14, 8, 84)).F(poly(54, 22, 86, 14, 92, 40, 86, 62, 54, 52), poly(46, 30, 24, 40, 46, 46), poly(50, 2, 56, 16, 44, 16)),
  axe: p => p.M(rect(46, 8, 8, 88)).F(poly(54, 18, 80, 6, 94, 34, 80, 62, 54, 48), poly(46, 18, 20, 6, 6, 34, 20, 62, 46, 48)),
  hammer: p => p.M(rect(45, 36, 10, 60)).F(rect(14, 12, 72, 30)).M(rect(20, 18, 8, 18), rect(72, 18, 8, 18)),
  flail: p => p.M(rect(10, 82, 26, 8), seg(30, 82, 42, 62, 5), seg(42, 62, 52, 50, 5)).F(star(64, 36, 30, 18, 8), circ(64, 36, 16)),
  fist: p => p.F(rect(22, 30, 56, 40), rect(28, 70, 44, 24)).X(rect(36, 30, 3, 22), rect(49, 30, 3, 22), rect(62, 30, 3, 22)).M(rect(10, 40, 14, 26)),
  // ---- guardian
  kite: p => p.F(poly(50, 4, 90, 18, 84, 58, 50, 96, 16, 58, 10, 18)).M(rect(44, 12, 12, 76), rect(18, 34, 64, 12)),
  dome: p => p.F(arc(50, 76, 40, PI, 2 * PI, 10)).M(rect(6, 76, 88, 10)).F(ngon(50, 56, 12, 6), ngon(28, 66, 9, 6), ngon(72, 66, 9, 6), ngon(50, 30, 8, 6)),
  oathhand: p => p.F(rect(26, 40, 48, 40), rect(26, 14, 10, 30), rect(38, 6, 10, 36), rect(50, 8, 10, 34), rect(62, 16, 10, 30), poly(26, 56, 8, 38, 4, 46, 22, 74)).M(rect(32, 80, 36, 16)),
  castle: p => p.F(rect(12, 36, 76, 58)).F(rect(12, 22, 14, 16), rect(43, 22, 14, 16), rect(74, 22, 14, 16), rect(30, 8, 40, 30)).X(rect(40, 66, 20, 28), rect(36, 16, 7, 9), rect(57, 16, 7, 9)),
  ingot: p => p.F(poly(16, 66, 30, 34, 70, 34, 84, 66)).M(poly(24, 80, 32, 62, 68, 62, 76, 80), poly(30, 30, 38, 14, 62, 14, 70, 30)),
  eye: p => p.F(poly(4, 50, 26, 26, 50, 18, 74, 26, 96, 50, 74, 74, 50, 82, 26, 74)).X(circ(50, 50, 18)).F(circ(50, 50, 10)),
  wall: p => { for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const off = r % 2 ? 10 : 0; const x = 8 + c * 22 + off - (r % 2 ? 11 : 0); (c % 2 ? p.M.bind(p) : p.F.bind(p))(rect(Math.max(6, x), 12 + r * 20, Math.min(20, 94 - Math.max(6, x)), 17)); } },
  crown: p => p.F(poly(8, 34, 28, 52, 50, 16, 72, 52, 92, 34, 82, 80, 18, 80)).M(rect(18, 82, 64, 10)).F(circ(8, 30, 6, 12), circ(50, 12, 7, 12), circ(92, 30, 6, 12)),
  tower: p => p.F(rect(30, 26, 40, 70)).F(rect(24, 12, 52, 16)).X(rect(30, 12, 8, 7), rect(46, 12, 8, 7), rect(62, 12, 8, 7), rect(45, 40, 10, 18), rect(42, 74, 16, 22)).M(poly(36, 26, 50, 2, 64, 26)),
  mirror: p => p.F(...ring(50, 38, 32, 9)).M(ellipse(50, 38, 22, 22)).X(poly(38, 30, 46, 22, 52, 26, 42, 36)).F(rect(45, 70, 10, 26)),
  ankh: p => p.F(...ring(50, 26, 22, 10, 32)).F(rect(44, 44, 12, 52), rect(14, 44, 72, 12)),
  // ---- ranged
  bow: p => p.F(arc(30, 50, 44, -PI * 0.42, PI * 0.42, 9)).M(rect(46, 15, 3, 70), rect(10, 47, 70, 6)).F(poly(96, 50, 76, 38, 80, 50, 76, 62)).M(poly(8, 50, 18, 40, 22, 50, 18, 60)),
  crossbow: p => p.F(arc(50, 74, 44, PI * 1.12, PI * 1.88, 9)).M(rect(44, 30, 12, 66), rect(16, 40, 68, 3)).F(poly(50, 4, 60, 22, 40, 22)),
  arrowup: p => p.M(rect(46, 20, 8, 66)).F(poly(50, 2, 66, 28, 34, 28)).F(poly(46, 70, 30, 84, 30, 98, 46, 86), poly(54, 70, 70, 84, 70, 98, 54, 86)),
  spearhead: p => p.F(poly(50, 2, 74, 40, 62, 64, 50, 72, 38, 64, 26, 40)).X(rect(48, 16, 4, 44)).M(rect(44, 72, 12, 26), rect(36, 72, 28, 6)),
  bolthead: p => p.F(poly(50, 4, 88, 56, 62, 46, 62, 96, 38, 96, 38, 46, 12, 56)).X(poly(50, 22, 56, 40, 44, 40)),
  crosshair: p => p.F(...ring(50, 50, 36, 8)).F(rect(46, 4, 8, 30), rect(46, 66, 8, 30), rect(4, 46, 30, 8), rect(66, 46, 30, 8)).M(circ(50, 50, 6)),
  bomb: p => p.F(circ(46, 58, 34)).M(rect(52, 16, 18, 12)).F(star(80, 12, 14, 5, 6)).X(arc(46, 58, 22, PI * 1.1, PI * 1.45, 7)),
  arrowstar: p => p.M(star(50, 50, 44, 12, 4)).F(seg(12, 88, 80, 20, 7), poly(92, 8, 66, 18, 82, 34)).F(poly(12, 88, 8, 72, 18, 74), poly(12, 88, 28, 92, 26, 82)),
  sickle: p => p.F(circ(54, 40, 36, 40)).X(circ(64, 50, 31, 40)).M(seg(26, 66, 14, 94, 9)).F(rect(8, 88, 14, 8)),
  triarrow: p => { for (const a of [-0.45, 0, 0.45]) { p.M(xf(rect(47, 28, 6, 64), 1, 0, 0, a, 50, 92)); p.F(xf(poly(50, 6, 62, 30, 38, 30), 1, 0, 0, a, 50, 92)); } },
  // ---- holy
  holycross: p => p.F(poly(40, 4, 60, 4, 56, 38, 92, 32, 92, 52, 56, 48, 60, 96, 40, 96, 44, 48, 8, 52, 8, 32, 44, 38)),
  wings6: p => { for (let i = 0; i < 6; i++) p.F(xf(poly(50, 50, 44, 26, 50, 4, 56, 26), 1, 0, 0, i * PI / 3)); p.M(circ(50, 50, 10)); },
  jerusalem: p => p.F(rect(42, 6, 16, 88), rect(6, 42, 88, 16)).M(rect(28, 6, 44, 9), rect(28, 85, 44, 9), rect(6, 28, 9, 44), rect(85, 28, 9, 44)),
  key: p => p.F(...ring(30, 30, 24, 10)).F(seg(44, 44, 88, 88, 11)).F(rect(62, 70, 14, 10), rect(74, 82, 14, 10)),
  sunrise: p => { p.F(arc(50, 74, 22, PI, 2 * PI, 44)).M(rect(4, 78, 92, 8)); for (let i = 0; i < 7; i++) { const a = PI + (i + 0.5) / 7 * PI; p.F(seg(50 + Math.cos(a) * 32, 74 + Math.sin(a) * 32, 50 + Math.cos(a) * 46, 74 + Math.sin(a) * 46, 6)); } },
  sunburst: p => { p.F(circ(50, 50, 20)); for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI; p.F(poly(50 + Math.cos(a - 0.12) * 24, 50 + Math.sin(a - 0.12) * 24, 50 + Math.cos(a) * 46, 50 + Math.sin(a) * 46, 50 + Math.cos(a + 0.12) * 24, 50 + Math.sin(a + 0.12) * 24)); } },
  scales: p => p.F(rect(46, 10, 8, 80), rect(12, 18, 76, 7), rect(30, 88, 40, 8)).M(arc(22, 54, 16, 0, PI, 7), arc(78, 54, 16, 0, PI, 7)).F(seg(22, 22, 8, 54, 3), seg(22, 22, 36, 54, 3), seg(78, 22, 64, 54, 3), seg(78, 22, 92, 54, 3)),
  orbstand: p => p.F(circ(50, 40, 30)).X(arc(50, 40, 20, PI * 1.15, PI * 1.5, 6)).M(poly(28, 70, 72, 70, 82, 94, 18, 94)),
  chalice: p => p.F(poly(14, 8, 86, 8, 80, 30, 62, 50, 56, 52, 56, 74, 74, 84, 74, 94, 26, 94, 26, 84, 44, 74, 44, 52, 38, 50, 20, 30)).M(rect(18, 12, 64, 8)),
  halosword: p => { sword(p, 14, 96, 12, 34); p.M(...ring(50, 14, 14, 5)); },
  // ---- arcane
  rune: p => p.F(rect(44, 6, 12, 88), seg(50, 50, 16, 14, 10), seg(50, 50, 84, 14, 10), seg(50, 70, 24, 92, 8)),
  star8: p => p.F(star(50, 50, 46, 22, 8)).M(circ(50, 50, 12)),
  swordstar: p => { p.M(star(50, 50, 46, 10, 4, PI / 4)); sword(p, 6, 94, 11, 30); },
  manadrop: p => p.F(poly(50, 4, 64, 30, 76, 54, 74, 72, 62, 88, 50, 92, 38, 88, 26, 72, 24, 54, 36, 30)).X(arc(50, 62, 16, -PI * 0.2, PI * 1.1, 6)).M(circ(50, 62, 5)),
  eyes3: p => { for (const [x, y, s] of [[50, 26, 1], [24, 68, 0.8], [76, 68, 0.8]] as const) p.F(ellipse(x, y, 20 * s, 12 * s)).X(circ(x, y, 7 * s)).F(circ(x, y, 3.5 * s)); },
  clock: p => p.F(...ring(50, 50, 44, 10)).F(rect(46, 18, 8, 34), rect(46, 46, 30, 8)).M(rect(47, 8, 6, 10), rect(47, 82, 6, 10), rect(8, 47, 10, 6), rect(82, 47, 10, 6)),
  gravity: p => { p.F(...ring(50, 50, 18, 8)); for (let i = 0; i < 4; i++) p.F(xf(poly(50, 4, 62, 22, 54, 22, 54, 30, 46, 30, 46, 22, 38, 22), 1, 0, 0, PI + i * PI / 2)); p.M(circ(50, 50, 6)); },
  nullset: p => p.F(...ring(50, 50, 36, 11)).F(seg(14, 86, 86, 14, 11)),
  cube: p => p.F(poly(50, 6, 90, 28, 50, 50, 10, 28)).M(poly(10, 28, 50, 50, 50, 96, 10, 74)).D(poly(90, 28, 90, 74, 50, 96, 50, 50)),
  spindle: p => p.F(poly(30, 6, 70, 6, 62, 16, 38, 16), poly(30, 94, 70, 94, 62, 84, 38, 84)).M(ellipse(50, 50, 18, 34)).X(rect(32, 32, 36, 4), rect(32, 46, 36, 4), rect(32, 60, 36, 4)).F(stroke(quad(68, 50, 90, 70, 70, 92), 4)),
  // ---- dark
  invsword: p => { sword(p, 6, 94, 13, 46, PI); p.M(poly(26, 28, 12, 12, 30, 20), poly(74, 28, 88, 12, 70, 20)); },
  skull: p => p.F(circ(50, 40, 34), rect(30, 58, 40, 30)).X(circ(37, 42, 9), circ(63, 42, 9), poly(50, 52, 55, 62, 45, 62), rect(38, 78, 4, 10), rect(48, 78, 4, 10), rect(58, 78, 4, 10)),
  helm: p => p.F(poly(18, 30, 30, 10, 70, 10, 82, 30, 84, 86, 16, 86)).X(rect(24, 40, 52, 7), rect(46, 50, 8, 28)).M(poly(44, 10, 50, 0, 56, 10)),
  heart: p => p.F(poly(50, 90, 12, 50, 8, 32, 16, 16, 32, 10, 44, 16, 50, 26, 56, 16, 68, 10, 84, 16, 92, 32, 88, 50)).X(poly(50, 30, 44, 48, 54, 52, 48, 72, 60, 48, 50, 44, 56, 30)),
  sigilx: p => p.F(...ring(50, 50, 44, 8)).F(seg(22, 22, 78, 78, 11), seg(78, 22, 22, 78, 11)).M(circ(50, 50, 10)),
  maw: p => { p.F(...ring(50, 50, 44, 14)); for (let i = 0; i < 10; i++) p.F(xf(poly(46, 8, 54, 8, 50, 30), 1, 0, 0, i / 10 * 2 * PI)); p.D(circ(50, 50, 10)); },
  horns: p => p.F(stroke(quad(40, 60, 2, 50, 14, 8), 14, true), stroke(quad(60, 60, 98, 50, 86, 8), 14, true)).M(poly(32, 54, 68, 54, 62, 90, 50, 96, 38, 90)).X(circ(42, 68, 4), circ(58, 68, 4)),
  brokenwing: p => { const T = [[34, 6], [56, 8], [74, 20]]; T.forEach(([x, y], i) => p.F(stroke(quad(16, 70, 18 + i * 6, 30 + i * 4, x, y), 17 - i * 1.5, true))); p.M(circ(16, 70, 12)); p.F(stroke(quad(58, 56, 70, 70, 66, 94), 12, true), stroke(quad(80, 42, 92, 56, 88, 76), 11, true)); },
  pentagram: p => { const pts = ngon(50, 52, 42, 5); const st: number[] = []; for (let i = 0; i <= 5; i++) { const j = (i * 2) % 5; st.push(pts[j * 2], pts[j * 2 + 1]); } for (let i = 0; i < 5; i++) p.F(seg(st[i * 2], st[i * 2 + 1], st[i * 2 + 2], st[i * 2 + 3], 8)); },
  singleaxe: p => p.M(rect(54, 6, 9, 90)).F(poly(54, 12, 18, 6, 6, 32, 12, 56, 54, 46)).X(circ(20, 26, 5)),
  // ---- elemental
  flame: p => p.F(poly(50, 2, 62, 24, 80, 36, 84, 62, 72, 86, 50, 96, 28, 86, 16, 62, 26, 40, 36, 48, 38, 26)).X(poly(50, 46, 60, 64, 58, 80, 50, 86, 42, 80, 40, 64)),
  snowflake: p => { for (let i = 0; i < 6; i++) { const r = (c: Contour) => xf(c, 1, 0, 0, i * PI / 3); p.F(r(rect(46, 4, 8, 46)), r(seg(50, 22, 36, 10, 6)), r(seg(50, 22, 64, 10, 6))); } p.X(ngon(50, 50, 8, 6)); },
  wave: p => p.F(stroke([...quad(4, 60, 20, 20, 44, 34), ...quad(44, 34, 60, 44, 54, 60)], 12)).F(stroke([...quad(4, 84, 30, 64, 56, 82), ...quad(56, 82, 76, 94, 96, 76)], 10)).M(poly(44, 34, 70, 20, 60, 38)),
  tornado: p => { const w = [86, 70, 54, 40, 26]; w.forEach((ww, i) => (i % 2 ? p.M.bind(p) : p.F.bind(p))(rect(50 - ww / 2 + (i - 2) * 4, 8 + i * 18, ww, 12))); },
  bolt: p => p.F(poly(60, 2, 22, 56, 46, 56, 36, 98, 80, 40, 54, 40, 70, 2)),
  mountain: p => p.F(poly(4, 90, 36, 22, 52, 50, 66, 32, 96, 90)).M(poly(36, 22, 46, 42, 38, 38, 30, 44, 28, 38)).X(rect(4, 90, 92, 10)),
  leaf: p => p.F(poly(50, 2, 70, 18, 82, 44, 76, 70, 58, 88, 50, 98, 42, 88, 24, 70, 18, 44, 30, 18)).X(rect(48, 16, 4, 76), seg(50, 40, 70, 28, 3), seg(50, 40, 30, 28, 3), seg(50, 60, 72, 48, 3), seg(50, 60, 28, 48, 3)),
  volcano: p => p.F(poly(4, 94, 34, 40, 66, 40, 96, 94)).X(poly(40, 40, 60, 40, 54, 56, 46, 56)).M(poly(36, 34, 30, 14, 42, 22, 50, 2, 58, 22, 70, 14, 64, 34)),
  crystal: p => p.F(poly(50, 4, 66, 22, 66, 82, 50, 96, 34, 82, 34, 22)).M(poly(26, 34, 34, 44, 34, 86, 22, 90, 16, 50), poly(74, 34, 66, 44, 66, 86, 78, 90, 84, 50)).X(rect(48, 14, 4, 70)),
  scarab: p => p.F(ellipse(50, 58, 26, 32)).M(ellipse(50, 22, 14, 10)).X(rect(48, 30, 4, 60)).F(seg(24, 48, 4, 36, 5), seg(24, 64, 4, 70, 5), seg(76, 48, 96, 36, 5), seg(76, 64, 96, 70, 5), seg(44, 14, 34, 2, 4), seg(56, 14, 66, 2, 4)),
  // ---- assassin
  dagger: p => sword(p, 4, 96, 16, 44, PI / 5),
  shuriken: p => p.F(star(50, 50, 48, 14, 4, PI / 8)).X(circ(50, 50, 8)),
  mask: p => p.F(poly(6, 34, 50, 22, 94, 34, 88, 60, 66, 72, 50, 60, 34, 72, 12, 60)).X(ellipse(30, 46, 11, 7, 0.2), ellipse(70, 46, 11, 7, -0.2)).M(rect(47, 64, 6, 32)),
  closedeye: p => { p.F(arc(50, 22, 44, PI * 0.25, PI * 0.75, 10)); for (const a of [0.32, 0.42, 0.5, 0.58, 0.68]) p.F(seg(50 + Math.cos(a * PI) * 44, 22 + Math.sin(a * PI) * 44, 50 + Math.cos(a * PI) * 60, 22 + Math.sin(a * PI) * 60, 5)); p.M(rect(20, 28, 60, 6)); },
  crescentstar: p => p.F(circ(42, 50, 40)).X(circ(60, 42, 34)).F(star(74, 62, 18, 7, 4)),
  fangdrip: p => p.F(poly(20, 4, 80, 4, 66, 22, 54, 64, 50, 74, 46, 64, 34, 22)).M(poly(50, 78, 58, 90, 50, 98, 42, 90)).X(rect(48, 10, 4, 18)),
  raven: p => p.F(poly(2, 44, 30, 30, 46, 34, 58, 20, 72, 22, 84, 14, 78, 30, 98, 40, 70, 44, 60, 62, 44, 80, 40, 66, 22, 60, 30, 50)).X(circ(66, 30, 3)),
  scythe: p => p.F(circ(36, 34, 30, 40)).X(circ(42, 46, 30, 40), rect(62, 0, 38, 100)).M(seg(72, 96, 58, 6, 9)).F(rect(60, 64, 20, 6)),
  chevrons: p => { for (let i = 0; i < 3; i++) (i === 1 ? p.M.bind(p) : p.F.bind(p))(poly(8 + i * 28, 14, 30 + i * 28, 14, 56 + i * 28, 50, 30 + i * 28, 86, 8 + i * 28, 86, 34 + i * 28, 50)); },
  mist: p => { for (let i = 0; i < 4; i++) (i % 2 ? p.M.bind(p) : p.F.bind(p))(stroke([...quad(6 + (i % 2) * 10, 20 + i * 20, 28, 8 + i * 20, 50, 20 + i * 20), ...quad(50, 20 + i * 20, 72, 32 + i * 20, 94 - (i % 2) * 10, 20 + i * 20)], 9)); },
  // ---- beast
  lionmane: p => p.F(star(50, 50, 48, 32, 14)).M(circ(50, 52, 24)).X(circ(42, 48, 4), circ(58, 48, 4)).X(poly(44, 60, 56, 60, 50, 68)),
  wolfhead: p => p.F(poly(14, 6, 34, 30, 66, 30, 86, 6, 88, 46, 74, 66, 50, 96, 26, 66, 12, 46)).X(poly(30, 46, 44, 50, 34, 54), poly(70, 46, 56, 50, 66, 54)).M(poly(44, 76, 56, 76, 50, 86)),
  claws: p => { for (let i = 0; i < 3; i++) p.F(stroke(quad(16 + i * 24, 6, 34 + i * 24, 48, 22 + i * 24, 96), 12, true)); },
  paw: p => p.F(ellipse(50, 66, 26, 22)).F(ellipse(20, 40, 9, 12, -0.4), ellipse(38, 22, 9, 12, -0.15), ellipse(62, 22, 9, 12, 0.15), ellipse(80, 40, 9, 12, 0.4)),
  eagle: p => { W2(p, 50, 44, 1.05); p.M(circ(50, 30, 10)).F(poly(40, 50, 60, 50, 66, 92, 50, 84, 34, 92)); },
  serpent: p => p.F(stroke([...quad(70, 14, 20, 16, 30, 40), ...quad(30, 40, 40, 60, 70, 60), ...quad(70, 60, 92, 78, 50, 92), ...quad(50, 92, 26, 96, 12, 82)], 13)).M(ellipse(74, 14, 12, 8)),
  web: p => { for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI; p.F(seg(50, 50, 50 + Math.cos(a) * 46, 50 + Math.sin(a) * 46, 5)); } for (const r of [16, 30, 44]) p.M(...ring(50, 50, r, 4, 8)); },
  stinger: p => p.F(stroke([...quad(20, 96, 14, 60, 36, 40), ...quad(36, 40, 60, 22, 72, 36)], 13, false)).F(poly(66, 30, 96, 30, 78, 60)).M(circ(24, 92, 8)),
  phoenix: p => { W2(p, 50, 34, 1); p.F(poly(44, 34, 56, 34, 62, 60, 72, 94, 56, 78, 50, 98, 44, 78, 28, 94, 38, 60)).M(circ(50, 26, 8)); },
  hydra: p => { for (const [x, a] of [[24, -0.5], [50, 0], [76, 0.5]] as const) p.F(xf(stroke(quad(50, 92, 44, 60, 50, 26), 11), 1, x - 50, 0, a, 50, 92)).M(xf(ellipse(50, 20, 10, 8), 1, x - 50, 0, a, 50, 92)); p.F(ellipse(50, 90, 30, 9)); },
  // ---- spirit
  ghost: p => p.F(poly(14, 96, 14, 40, 24, 16, 50, 4, 76, 16, 86, 40, 86, 96, 72, 84, 60, 96, 50, 84, 40, 96, 28, 84)).X(ellipse(36, 40, 7, 10), ellipse(64, 40, 7, 10), ellipse(50, 64, 8, 6)),
  soulflame: p => p.F(poly(50, 2, 58, 22, 76, 30, 86, 56, 78, 80, 60, 94, 40, 94, 22, 80, 14, 56, 26, 32, 34, 40, 38, 18)).X(poly(32, 56, 46, 60, 38, 66), poly(68, 56, 54, 60, 62, 66)),
  crossbones: p => { for (const a of [PI / 4, -PI / 4]) { const r = (c: Contour) => xf(c, 1, 0, 0, a); p.F(r(rect(45, 10, 10, 80)), r(circ(44, 10, 7, 14)), r(circ(56, 10, 7, 14)), r(circ(44, 90, 7, 14)), r(circ(56, 90, 7, 14))); } },
  brokensword: p => { const q = swordParts(30, 96, 13, 44); p.F(q.blade).M(q.guard, q.grip, q.pommel).F(xf(poly(44, 4, 56, 4, 56, 22, 44, 26), 1, 6, 0, 0.35, 50, 20)); },
  veil: p => { for (let i = 0; i < 4; i++) (i % 2 ? p.M.bind(p) : p.F.bind(p))(stroke(quad(14 + i * 22, 6, 4 + i * 22, 50, 20 + i * 22, 94), 10)); p.F(rect(6, 4, 88, 8)); },
  lantern: p => p.M(rect(44, 2, 12, 10), rect(26, 12, 48, 10), rect(26, 82, 48, 10)).F(poly(30, 22, 70, 22, 76, 52, 70, 82, 30, 82, 24, 52)).X(rect(36, 30, 6, 44), rect(58, 30, 6, 44)).M(poly(50, 34, 56, 52, 50, 70, 44, 52)),
  horseshoe: p => p.F(arc(50, 46, 32, -PI * 1.2, PI * 0.2, 16)).X(rect(28, 24, 4, 6), rect(68, 24, 4, 6), rect(16, 46, 6, 4), rect(78, 46, 6, 4)).M(rect(10, 70, 16, 10), rect(74, 70, 16, 10)),
  rings: p => p.F(...ring(36, 50, 28, 10)).M(...ring(64, 50, 28, 10)).F(arc(36, 50, 23, -0.6, 0.6, 10)),
  keyhole: p => p.F(...ring(50, 50, 44, 10)).F(circ(50, 40, 15), poly(42, 44, 58, 44, 64, 78, 36, 78)),
  tombstone: p => p.F(poly(20, 92, 20, 34, 26, 18, 38, 8, 62, 8, 74, 18, 80, 34, 80, 92)).X(rect(46, 22, 8, 40), rect(34, 32, 32, 8)).M(rect(10, 88, 80, 8)),
  // ---- summoner
  triseal: p => p.F(...ring(50, 50, 44, 7)).F(...[ngon(50, 52, 38, 3)].concat([ngon(50, 52, 26, 3)])).M(circ(50, 58, 8)),
  spiritorbs: p => { for (let i = 0; i < 3; i++) { const a = -PI / 2 + i * 2 * PI / 3; p.F(circ(50 + Math.cos(a) * 28, 52 + Math.sin(a) * 28, 15)).M(arc(50, 52, 28, a + 0.6, a + 1.5, 6)); } },
  horncall: p => p.F(poly(6, 30, 20, 30, 70, 48, 92, 26, 96, 30, 90, 74, 86, 76, 70, 58, 20, 60, 6, 60)).X(rect(28, 40, 4, 12), rect(44, 42, 4, 12)).M(stroke(quad(14, 60, 40, 96, 70, 58), 5)),
  bonehand: p => p.F(rect(30, 56, 40, 36)).F(rect(22, 22, 8, 36), rect(35, 8, 8, 50), rect(48, 6, 8, 52), rect(61, 12, 8, 46), rect(74, 34, 8, 30)).X(rect(22, 36, 8, 3), rect(35, 26, 8, 3), rect(48, 24, 8, 3), rect(61, 30, 8, 3), rect(36, 70, 28, 4)),
  puppet: p => p.F(rect(8, 12, 84, 10), rect(45, 2, 10, 30)).M(rect(14, 22, 3, 52), rect(48, 32, 3, 30), rect(83, 22, 3, 52)).F(circ(50, 70, 10), poly(36, 84, 64, 84, 60, 98, 40, 98), circ(15, 80, 6), circ(85, 80, 6)),
  golem: p => p.F(poly(16, 16, 84, 16, 92, 50, 84, 92, 16, 92, 8, 50)).X(rect(28, 38, 14, 10), rect(58, 38, 14, 10), rect(34, 66, 32, 8)).M(rect(40, 4, 20, 14)),
  trident: p => p.F(rect(45, 30, 10, 66), arc(50, 22, 30, 0, PI, 9)).F(poly(20, 2, 26, 26, 14, 26), poly(50, 0, 57, 30, 43, 30), poly(80, 2, 86, 26, 74, 26)),
  echo: p => { p.F(circ(18, 50, 10)); for (const [r, w] of [[24, 8], [44, 7], [64, 6]]) (r === 44 ? p.M.bind(p) : p.F.bind(p))(arc(18, 50, r, -PI / 3.2, PI / 3.2, w)); },
  phalanx: p => { for (const [x, t] of [[22, 'M'], [78, 'M'], [50, 'F']] as const) p[t](poly(x - 18, 20, x + 18, 20, x + 18, 64, x, 88, x - 18, 64)); p.X(rect(48, 26, 4, 50)); },
  totem: p => p.F(rect(30, 6, 40, 28), rect(26, 36, 48, 26), rect(32, 64, 36, 30)).X(rect(36, 14, 8, 6), rect(56, 14, 8, 6), rect(34, 44, 10, 6), rect(56, 44, 10, 6), rect(42, 76, 16, 5)).M(poly(4, 36, 26, 36, 26, 50), poly(96, 36, 74, 36, 74, 50)),
  // ---- mounted
  horsehead: p => p.F(poly(30, 94, 30, 60, 22, 48, 26, 30, 40, 14, 50, 4, 54, 14, 70, 22, 88, 44, 84, 54, 66, 50, 62, 60, 72, 94)).X(circ(58, 28, 4)).M(rect(22, 88, 56, 10)),
  plumehelm: p => p.F(poly(22, 44, 30, 30, 70, 30, 78, 44, 80, 92, 20, 92)).X(rect(28, 54, 44, 6)).M(stroke(quad(50, 30, 30, 4, 84, 6), 12, true)),
  wing: p => { const T = [[40, 6], [62, 8], [80, 18], [92, 36], [96, 58]]; T.forEach(([x, y], i) => p.F(stroke(quad(20, 84, 24 + i * 6, 36 + i * 4, x, y), 19 - i * 1.5, true))); p.M(circ(20, 84, 13)); },
  talon: p => { p.M(rect(40, 4, 20, 36)); for (const [x, a] of [[30, -0.4], [50, 0], [70, 0.4]] as const) p.F(xf(stroke(quad(50, 40, 54, 70, 44, 94), 11, true), 1, x - 50, 0, a, 50, 40)); },
  hoof: p => p.F(arc(50, 54, 30, -PI * 1.15, PI * 0.15, 14)).F(star(50, 50, 16, 7, 5)).M(poly(14, 92, 30, 76, 26, 96), poly(86, 92, 70, 76, 74, 96)),
  tusks: p => p.F(stroke(quad(40, 6, 4, 50, 40, 90), 14, true), stroke(quad(60, 6, 96, 50, 60, 90), 14, true)).M(rect(42, 4, 16, 38)),
  track: p => { for (const a of [-0.55, 0, 0.55]) p.F(xf(poly(46, 60, 54, 60, 52, 6, 48, 6), 1, 0, 0, a, 50, 64)); p.M(ellipse(50, 74, 18, 14)); },
  wheel: p => { p.F(...ring(50, 50, 44, 9)); for (let i = 0; i < 8; i++) p.F(xf(rect(46, 8, 8, 42), 1, 0, 0, i * PI / 4)); p.M(circ(50, 50, 10)); },
  unihorn: p => { p.F(poly(50, 2, 64, 94, 36, 94)); for (let i = 0; i < 5; i++) p.X(xf(rect(30, 24 + i * 15, 40, 3.5), 1, 0, 0, -0.25, 50, 24 + i * 15)); },
  anchor: p => p.F(...ring(50, 14, 11, 6, 24)).F(rect(46, 24, 8, 64), rect(26, 34, 48, 8), arc(50, 58, 38, PI * 0.15, PI * 0.85, 9)).F(poly(8, 58, 18, 50, 20, 66), poly(92, 58, 82, 50, 80, 66)),
  // ---- eastern
  katana: p => p.F(stroke(quad(30, 92, 46, 40, 86, 6), 11, true)).M(ellipse(30, 78, 14, 6, -0.9)).F(seg(26, 82, 12, 98, 7)),
  kasa: p => p.F(poly(4, 66, 50, 18, 96, 66, 86, 72, 14, 72)).M(rect(44, 10, 12, 14)).X(seg(50, 26, 26, 62, 3), seg(50, 26, 74, 62, 3)).M(stroke(quad(30, 74, 50, 96, 70, 74), 5)),
  oni: p => p.F(poly(16, 30, 84, 30, 88, 64, 72, 92, 28, 92, 12, 64)).F(poly(16, 34, 6, 2, 30, 28), poly(84, 34, 94, 2, 70, 28)).X(poly(26, 46, 44, 52, 30, 56), poly(74, 46, 56, 52, 70, 56), rect(34, 70, 32, 8)).M(poly(36, 70, 42, 70, 39, 82), poly(58, 70, 64, 70, 61, 82)),
  fan: p => { p.F(arc(50, 86, 52, PI * 1.12, PI * 1.88, 50)); for (let i = 0; i < 7; i++) p.X(seg(50, 86, 50 + Math.cos(PI * (1.18 + i * 0.106)) * 76, 86 + Math.sin(PI * (1.18 + i * 0.106)) * 76, 2.5)); p.M(circ(50, 86, 8)); },
  pagoda: p => { for (let i = 0; i < 3; i++) { const w = 90 - i * 22, y = 84 - i * 28; p.F(poly(50 - w / 2, y, 50 + w / 2, y, 50 + w / 2 - 8, y - 10, 50 - w / 2 + 8, y - 10)); p.M(rect(50 - w / 2 + 14, y, w - 28, 12)); } p.F(poly(50, 2, 56, 26, 44, 26)); },
  torii: p => p.F(poly(4, 10, 96, 10, 90, 22, 10, 22)).M(rect(16, 32, 68, 8)).F(rect(22, 22, 10, 74), rect(68, 22, 10, 74), rect(45, 22, 10, 12)),
  yinyang: p => p.F(...ring(50, 50, 46, 6)).F(arc(50, 50, 20, -PI / 2, PI / 2, 40)).F(circ(50, 27, 20)).X(circ(50, 73, 20)).X(circ(50, 27, 6)).F(circ(50, 73, 6)),
  flyswords: p => { for (const a of [-0.55, 0, 0.55]) sword(p, 6, 70, 9, 18, a, 1, 0, 0); },
  lotus: p => { for (const a of [-1.1, -0.55, 0, 0.55, 1.1]) (Math.abs(a) > 0.6 ? p.M.bind(p) : p.F.bind(p))(xf(poly(50, 84, 38, 56, 50, 12, 62, 56), 1, 0, 0, a, 50, 84)); p.F(rect(16, 86, 68, 8)); },
  vajra: p => { p.F(ellipse(50, 50, 10, 16)); for (const s of [-1, 1]) { p.F(poly(50, 50 + s * 14, 58, 50 + s * 30, 50, 50 + s * 46, 42, 50 + s * 30)); p.M(stroke(quad(46, 50 + s * 16, 24, 50 + s * 28, 40, 50 + s * 44), 5), stroke(quad(54, 50 + s * 16, 76, 50 + s * 28, 60, 50 + s * 44), 5)); } p.F(rect(26, 46, 48, 8)); },
  // ---- mechanical
  nut: p => p.F(ngon(50, 50, 46, 6, PI / 6)).X(circ(50, 50, 20)).M(...ring(50, 50, 20, 5)),
  gauge: p => p.F(...ring(50, 54, 40, 10)).F(seg(50, 54, 76, 30, 8)).M(circ(50, 54, 8)).F(rect(40, 4, 20, 12)).M(arc(50, 54, 24, PI * 0.9, PI * 1.6, 5)),
  windkey: p => p.F(ellipse(30, 30, 22, 14, PI / 4), ellipse(70, 30, 22, 14, -PI / 4)).X(circ(26, 26, 6), circ(74, 26, 6)).F(rect(44, 36, 12, 58)).M(rect(34, 52, 32, 8)),
  chip: p => { p.F(rect(22, 22, 56, 56)).X(rect(36, 36, 28, 28)).M(rect(42, 42, 16, 16)); for (let i = 0; i < 4; i++) { const o = 28 + i * 14; p.F(rect(o, 4, 6, 18), rect(o, 78, 6, 18), rect(4, o, 18, 6), rect(78, o, 18, 6)); } },
  plasma: p => { p.F(circ(50, 50, 16)); for (let i = 0; i < 5; i++) { const a = i / 5 * 2 * PI; p.F(stroke([50 + Math.cos(a) * 18, 50 + Math.sin(a) * 18, 50 + Math.cos(a + 0.4) * 30, 50 + Math.sin(a + 0.4) * 30, 50 + Math.cos(a) * 36, 50 + Math.sin(a) * 36, 50 + Math.cos(a + 0.35) * 46, 50 + Math.sin(a + 0.35) * 46], 6)); } },
  wrench: p => p.F(seg(28, 72, 72, 28, 14)).F(circ(78, 22, 18), circ(22, 78, 18)).X(rect(74, 4, 10, 20), poly(4, 82, 18, 72, 26, 88, 14, 98)).X(xf(rect(74, 2, 10, 22), 1, 0, 0, PI / 4, 78, 22)),
  gear: p => p.F(star(50, 50, 46, 36, 10).map((v, i, a) => v)).X(circ(50, 50, 16)).M(circ(50, 50, 7)),
  hexgrid: p => { const H = (x: number, y: number) => ngon(x, y, 13, 6, PI / 6); for (const [x, y, t] of [[50, 50, 'F'], [50, 22, 'M'], [50, 78, 'M'], [26, 36, 'F'], [74, 36, 'F'], [26, 64, 'M'], [74, 64, 'F']] as const) p[t](H(x, y)); },
  atom: p => { for (const a of [0, PI / 3, -PI / 3]) p.F(...[ellipse(50, 50, 46, 15, a), ellipse(50, 50, 38, 8, a)]); p.M(circ(50, 50, 9)); },
  omega: p => p.F(arc(50, 46, 32, PI * 0.7, PI * 2.3, 12)).F(rect(8, 80, 30, 10), rect(62, 80, 30, 10)),
  // ---- cosmic
  corona: p => { p.F(circ(50, 50, 22)); for (let i = 0; i < 16; i++) { const a = i / 16 * 2 * PI, r0 = 26, r1 = i % 2 ? 38 : 46; p.F(poly(50 + Math.cos(a - 0.1) * r0, 50 + Math.sin(a - 0.1) * r0, 50 + Math.cos(a + 0.12) * r1, 50 + Math.sin(a + 0.12) * r1, 50 + Math.cos(a + 0.1) * r0, 50 + Math.sin(a + 0.1) * r0)); } p.X(circ(50, 50, 10)); },
  moonphases: p => { p.F(circ(50, 50, 18)); p.F(circ(14, 50, 13)).X(circ(20, 50, 11)); p.F(circ(86, 50, 13)).X(circ(80, 50, 11)); p.M(arc(50, 50, 30, PI * 1.25, PI * 1.75, 4), arc(50, 50, 30, PI * 0.25, PI * 0.75, 4)); },
  star5: p => p.F(star(50, 54, 48, 20, 5)).M(star(50, 54, 20, 9, 5)),
  eclipse: p => { p.F(circ(50, 50, 36)).X(circ(56, 46, 31)); for (let i = 0; i < 8; i++) p.M(xf(poly(48, 2, 52, 2, 50, 10), 1, 0, 0, i * PI / 4)); },
  constellation: p => { const pts = [12, 74, 32, 50, 52, 60, 70, 30, 90, 18, 62, 84]; for (let i = 0; i < 5; i++) p.M(seg(pts[i * 2], pts[i * 2 + 1], pts[i * 2 + 2], pts[i * 2 + 3], 4)); for (let i = 0; i < 6; i++) p.F(star(pts[i * 2], pts[i * 2 + 1], i % 2 ? 10 : 13, 4.5, 4)); },
  cloudstar: p => p.F(circ(30, 60, 20), circ(52, 44, 26), circ(74, 62, 18), rect(30, 62, 44, 18)).X(star(52, 58, 16, 6, 5)),
  comet: p => p.F(circ(70, 30, 18)).M(poly(56, 20, 4, 70, 60, 44), poly(66, 46, 30, 96, 80, 44)).F(poly(58, 38, 16, 88, 64, 40)),
  galaxy: p => { for (let k = 0; k < 2; k++) { const pts: number[] = []; for (let i = 0; i <= 20; i++) { const t = i / 20, a = k * PI + t * PI * 1.6, r = 8 + t * 38; pts.push(50 + Math.cos(a) * r, 50 + Math.sin(a) * r * 0.8); } p.F(stroke(pts, 11, true)); } p.M(circ(50, 50, 10)); },
  blackhole: p => p.F(...ring(50, 50, 44, 6)).M(...ring(50, 50, 32, 6)).F(ellipse(50, 50, 46, 10, -0.3)).X(circ(50, 50, 16)).F(...ring(50, 50, 18, 3)),
  hourglass: p => p.F(rect(14, 4, 72, 10), rect(14, 86, 72, 10)).M(poly(22, 14, 78, 14, 54, 50, 78, 86, 22, 86, 46, 50)).F(poly(30, 18, 70, 18, 50, 44), poly(50, 62, 70, 84, 30, 84)),
  // ---- strategic
  rank: p => { for (let i = 0; i < 3; i++) (i === 1 ? p.M.bind(p) : p.F.bind(p))(poly(8, 40 + i * 24, 50, 10 + i * 24, 92, 40 + i * 24, 92, 54 + i * 24, 50, 24 + i * 24, 8, 54 + i * 24)); },
  flag: p => p.M(rect(12, 4, 8, 92)).F(poly(20, 8, 92, 8, 76, 30, 92, 52, 20, 52)).X(star(50, 30, 12, 5, 5)),
  mace: p => { p.M(rect(45, 50, 10, 46)); p.F(circ(50, 30, 16)); for (let i = 0; i < 6; i++) p.F(xf(poly(44, 2, 56, 2, 54, 18, 46, 18), 1, 0, 0, i * PI / 3, 50, 30)); },
  compass: p => p.F(star(50, 50, 48, 10, 4)).M(star(50, 50, 30, 8, 4, PI / 4)).X(circ(50, 50, 5)).M(...ring(50, 50, 22, 4)),
  flask: p => p.F(poly(40, 4, 60, 4, 58, 14, 58, 36, 86, 84, 80, 94, 20, 94, 14, 84, 42, 36, 42, 14)).X(poly(44, 40, 56, 40, 74, 72, 26, 72)).M(poly(28, 76, 72, 76, 78, 88, 22, 88), circ(50, 58, 6)),
  medcross: p => p.F(rect(36, 6, 28, 88), rect(6, 36, 88, 28)).M(rect(44, 14, 12, 72), rect(14, 44, 72, 12)),
  anvil: p => p.F(poly(4, 22, 74, 22, 96, 28, 96, 34, 72, 40, 64, 58, 80, 70, 80, 92, 20, 92, 20, 70, 36, 58, 28, 40, 8, 36)).X(rect(30, 26, 40, 4)),
  lyre: p => p.F(stroke(quad(26, 90, 0, 40, 26, 6), 11, true), stroke(quad(74, 90, 100, 40, 74, 6), 11, true)).M(rect(22, 82, 56, 12), rect(18, 18, 64, 7)).F(rect(36, 24, 3, 60), rect(48, 24, 3, 60), rect(60, 24, 3, 60)),
  chainlinks: p => { p.F(xf(ellipse(28, 28, 24, 13), 1, 0, 0, PI / 4, 28, 28)).X(xf(ellipse(28, 28, 14, 5), 1, 0, 0, PI / 4, 28, 28)); p.M(xf(ellipse(50, 50, 24, 13), 1, 0, 0, -PI / 4)).X(xf(ellipse(50, 50, 14, 5), 1, 0, 0, -PI / 4)); p.F(xf(ellipse(72, 72, 24, 13), 1, 0, 0, PI / 4, 72, 72)).X(xf(ellipse(72, 72, 14, 5), 1, 0, 0, PI / 4, 72, 72)); },
  scroll: p => p.F(rect(22, 16, 56, 68)).M(ellipse(22, 16, 10, 10), ellipse(78, 84, 10, 10), rect(12, 6, 66, 10), rect(22, 84, 66, 10)).X(rect(32, 30, 36, 4), rect(32, 42, 36, 4), rect(32, 54, 26, 4), rect(32, 66, 32, 4)),
  // ---- mythical
  chaosstar: p => { for (let i = 0; i < 8; i++) p.F(xf(poly(46, 50, 46, 14, 38, 14, 50, 0, 62, 14, 54, 14, 54, 50), 1, 0, 0, i * PI / 4)); p.M(circ(50, 50, 14)); },
  tablets: p => p.F(poly(6, 92, 6, 26, 12, 12, 26, 6, 40, 12, 46, 26, 46, 92), poly(54, 92, 54, 26, 60, 12, 74, 6, 88, 12, 94, 26, 94, 92)).X(rect(14, 32, 24, 4), rect(14, 46, 24, 4), rect(14, 60, 24, 4), rect(62, 32, 24, 4), rect(62, 46, 24, 4), rect(62, 60, 24, 4)),
  seedling: p => p.M(rect(46, 44, 8, 40)).F(xf(ellipse(28, 36, 24, 12), 1, 0, 0, 0.5, 28, 36), xf(ellipse(72, 26, 24, 12), 1, 0, 0, -0.6, 72, 26)).F(poly(14, 96, 30, 82, 70, 82, 86, 96)),
  bell: p => p.F(poly(50, 8, 70, 18, 76, 60, 90, 80, 10, 80, 24, 60, 30, 18)).M(rect(44, 0, 12, 10), circ(50, 90, 8)).X(rect(20, 70, 60, 4)),
  ammonite: p => { const pts: number[] = []; for (let i = 0; i <= 40; i++) { const t = i / 40, a = t * PI * 3.2, r = 6 + t * 38; pts.push(50 + Math.cos(a) * r, 50 + Math.sin(a) * r); } p.F(stroke(pts, 13)); for (let i = 0; i < 6; i++) { const a = PI * (1.9 + i * 0.22), r = 30 + i * 2; p.X(seg(50 + Math.cos(a) * (r - 6), 50 + Math.sin(a) * (r - 6), 50 + Math.cos(a) * (r + 7), 50 + Math.sin(a) * (r + 7), 2.5)); } },
  northstar: p => p.F(star(50, 50, 48, 7, 4)).M(star(50, 50, 26, 5, 4, PI / 4)),
  brokenhalo: p => { p.F(arc(50, 40, 34, PI * 0.1, PI * 0.85, 10), arc(50, 40, 34, PI * 1.0, PI * 1.85, 10)); sword(p, 4, 98, 11, 30, 0, 1, 0, 0); },
  globe: p => p.F(circ(50, 50, 44)).X(stroke([30, 10, 44, 34, 34, 52, 52, 70, 44, 92], 5), stroke([44, 34, 70, 30, 90, 40], 4), stroke([52, 70, 74, 66], 4)),
  infinity: p => p.F(...ring(28, 50, 24, 10)).F(...ring(72, 50, 24, 10)).X(rect(46, 38, 8, 24)).F(seg(36, 34, 64, 66, 10)),
  orbcross: p => p.F(circ(50, 64, 32)).X(rect(18, 58, 64, 5), rect(47, 32, 5, 64)).F(rect(45, 4, 10, 30), rect(34, 12, 32, 9)),
  // ---- dragon
  dragonhead: p => p.F(poly(6, 56, 22, 40, 42, 30, 52, 8, 60, 28, 72, 24, 70, 36, 94, 46, 96, 58, 74, 62, 60, 78, 50, 96, 40, 72, 22, 70)).X(poly(64, 42, 76, 46, 64, 48)).M(poly(52, 8, 44, 0, 50, 22)),
  batwing: p => p.F(poly(4, 30, 30, 22, 60, 8, 96, 4, 90, 30, 96, 52, 78, 46, 72, 70, 58, 56, 46, 80, 38, 58, 20, 66, 22, 46)).M(seg(4, 30, 96, 4, 5)),
  dragonskull: p => p.F(poly(8, 50, 20, 28, 46, 18, 66, 4, 64, 24, 90, 34, 96, 56, 76, 62, 70, 80, 50, 70, 40, 90, 30, 68)).X(circ(50, 40, 9), poly(80, 44, 90, 48, 82, 52), rect(40, 64, 4, 10), rect(56, 64, 4, 8)),
  dragoneye: p => p.F(poly(2, 50, 24, 24, 50, 14, 76, 24, 98, 50, 76, 76, 50, 86, 24, 76)).X(ellipse(50, 50, 26, 26)).F(ellipse(50, 50, 6, 24)).M(poly(2, 50, 14, 46, 14, 54), poly(98, 50, 86, 46, 86, 54)),
  icefang: p => p.F(poly(18, 4, 82, 4, 72, 18, 60, 22, 52, 96, 46, 60, 40, 22, 28, 18)).M(poly(18, 4, 4, 30, 24, 22), poly(82, 4, 96, 30, 76, 22)).X(poly(50, 30, 54, 46, 50, 70, 47, 46)),
  twinbolt: p => { p.F(poly(36, 2, 10, 48, 28, 48, 18, 96, 50, 38, 32, 38, 46, 2)); p.M(poly(76, 2, 50, 48, 68, 48, 58, 96, 90, 38, 72, 38, 86, 2)); },
  clawOrb: p => { p.M(circ(50, 52, 22)); for (const a of [-1.1, -0.35, 0.35, 1.1]) p.F(xf(stroke(quad(50, 96, 46, 50, 54, 20), 10, true), 1, 0, 0, a, 50, 96)); p.X(circ(50, 52, 10)); },
  scalesPattern: p => { for (let r = 0; r < 4; r++) for (let c = 0; c < 4 - (r % 2); c++) { const x = 20 + c * 22 + (r % 2) * 11, y = 18 + r * 20; (r % 2 ? p.M.bind(p) : p.F.bind(p))(arc(x, y, 9, 0, PI, 7)); } },
  pearl: p => p.F(circ(50, 54, 24)).X(arc(50, 54, 16, PI * 1.1, PI * 1.5, 5)).M(stroke(quad(30, 36, 20, 10, 46, 4), 7, true), stroke(quad(70, 36, 80, 10, 54, 4), 7, true), stroke(quad(28, 70, 6, 82, 14, 98), 7, true), stroke(quad(72, 70, 94, 82, 86, 98), 7, true)),
  dragoncrown: p => p.F(poly(8, 44, 26, 58, 34, 24, 50, 50, 66, 24, 74, 58, 92, 44, 84, 86, 16, 86)).M(stroke(quad(26, 58, 4, 28, 20, 4), 8, true), stroke(quad(74, 58, 96, 28, 80, 4), 8, true)).X(circ(50, 70, 7)),
};

// ------------------------------------------------------------------ frames
export type Frame = 'none' | 'ring' | 'disc' | 'shield' | 'diamond' | 'hex' | 'square' | 'cog' | 'tri';
/** inner scale and offset of the motif inside each frame */
const INNER: Record<Frame, [number, number, number]> = {
  none: [1, 0, 0], ring: [0.72, 0, 0], disc: [0.74, 0, 0], shield: [0.62, 0, -5], diamond: [0.58, 0, 0],
  hex: [0.68, 0, 0], square: [0.7, 0, 0], cog: [0.6, 0, 0], tri: [0.5, 0, 10],
};
function frame(p: Pen, f: Frame, under: boolean) {
  const W = 5;
  switch (f) {
    case 'ring': if (!under) p.M(...ring(50, 50, 49, W)); break;
    case 'disc': if (under) p.M(circ(50, 50, 48, 48)); break;
    case 'shield': if (!under) p.M(poly(4, 6, 96, 6, 94, 50, 76, 80, 50, 98, 24, 80, 6, 50), poly(4 + W, 6 + W, 96 - W, 6 + W, 94 - W, 50, 72, 76, 50, 90, 28, 76, 6 + W, 50)); break;
    case 'diamond': if (!under) p.M(poly(50, 1, 99, 50, 50, 99, 1, 50), poly(50, 8, 92, 50, 50, 92, 8, 50)); break;
    case 'hex': if (!under) p.M(ngon(50, 50, 49, 6, PI / 6), ngon(50, 50, 43.5, 6, PI / 6)); break;
    case 'square': if (!under) p.M(rect(4, 4, 92, 92), rect(9, 9, 82, 82)).M(rect(2, 2, 11, 11), rect(87, 2, 11, 11), rect(2, 87, 11, 11), rect(87, 87, 11, 11)); break;
    case 'cog': if (!under) p.M(star(50, 50, 49, 42, 12), circ(50, 50, 36)); break;
    case 'tri': if (!under) p.M(ngon(50, 60, 52, 3), ngon(50, 60, 43, 3)); break;
  }
}

// ------------------------------------------------------------------ the knights' emblems
/** knight class -> [motif, frame]. Each motif belongs to one knight. */
export const EMBLEMS: Record<string, [string, Frame]> = {
  // martial
  K001: ['sword', 'ring'], K004: ['twinblades', 'none'], K002: ['greatsword', 'none'], K005: ['lance', 'none'], K006: ['halberd', 'none'],
  K007: ['axe', 'disc'], K008: ['hammer', 'shield'], K009: ['flail', 'none'], K010: ['fist', 'square'],
  // guardian
  K003: ['kite', 'none'], K019: ['dome', 'ring'], K011: ['oathhand', 'shield'], K012: ['castle', 'none'], K013: ['ingot', 'hex'], K014: ['eye', 'diamond'],
  K015: ['wall', 'square'], K016: ['crown', 'shield'], K017: ['tower', 'ring'], K018: ['mirror', 'none'], K020: ['ankh', 'none'],
  // ranged
  K021: ['bow', 'none'], K022: ['crossbow', 'ring'], K023: ['arrowup', 'diamond'], K024: ['spearhead', 'none'], K025: ['bolthead', 'square'],
  K026: ['crosshair', 'none'], K027: ['bomb', 'hex'], K028: ['arrowstar', 'ring'], K029: ['sickle', 'none'], K030: ['triarrow', 'none'],
  // holy
  K031: ['holycross', 'shield'], K038: ['wings6', 'none'], K032: ['jerusalem', 'disc'], K033: ['key', 'diamond'], K034: ['sunrise', 'none'],
  K035: ['sunburst', 'ring'], K036: ['scales', 'none'], K037: ['orbstand', 'tri'], K039: ['chalice', 'ring'], K040: ['halosword', 'none'],
  // arcane
  K062: ['rune', 'square'], K064: ['star8', 'none'], K061: ['swordstar', 'none'], K063: ['manadrop', 'ring'], K065: ['eyes3', 'none'],
  K066: ['clock', 'none'], K067: ['gravity', 'none'], K068: ['nullset', 'hex'], K069: ['cube', 'none'], K070: ['spindle', 'hex'],
  // dark
  K042: ['invsword', 'shield'], K043: ['skull', 'none'], K041: ['helm', 'hex'], K044: ['heart', 'none'], K045: ['sigilx', 'square'],
  K046: ['maw', 'none'], K047: ['horns', 'shield'], K048: ['brokenwing', 'none'], K049: ['pentagram', 'ring'], K050: ['singleaxe', 'square'],
  // elemental
  K051: ['flame', 'none'], K052: ['snowflake', 'none'], K053: ['wave', 'ring'], K054: ['tornado', 'none'], K055: ['bolt', 'none'],
  K056: ['mountain', 'hex'], K057: ['leaf', 'diamond'], K058: ['volcano', 'shield'], K059: ['crystal', 'none'], K060: ['scarab', 'ring'],
  // assassin
  K071: ['dagger', 'diamond'], K072: ['shuriken', 'none'], K073: ['mask', 'hex'], K074: ['closedeye', 'ring'], K075: ['crescentstar', 'none'],
  K076: ['fangdrip', 'none'], K077: ['raven', 'none'], K078: ['scythe', 'none'], K079: ['chevrons', 'square'], K080: ['mist', 'diamond'],
  // beast
  K091: ['lionmane', 'none'], K092: ['wolfhead', 'none'], K093: ['claws', 'ring'], K094: ['paw', 'none'], K095: ['eagle', 'hex'],
  K096: ['serpent', 'diamond'], K097: ['web', 'none'], K098: ['stinger', 'none'], K099: ['phoenix', 'ring'], K100: ['hydra', 'none'],
  // spirit
  K101: ['ghost', 'none'], K102: ['soulflame', 'none'], K103: ['crossbones', 'shield'], K104: ['brokensword', 'square'], K105: ['veil', 'ring'],
  K106: ['lantern', 'none'], K107: ['horseshoe', 'disc'], K108: ['rings', 'none'], K109: ['keyhole', 'hex'], K110: ['tombstone', 'none'],
  // summoner
  K111: ['triseal', 'none'], K112: ['spiritorbs', 'none'], K113: ['horncall', 'shield'], K114: ['bonehand', 'none'], K115: ['puppet', 'diamond'],
  K116: ['golem', 'hex'], K117: ['trident', 'none'], K118: ['echo', 'square'], K119: ['phalanx', 'none'], K120: ['totem', 'none'],
  // mounted
  K121: ['horsehead', 'none'], K122: ['plumehelm', 'none'], K123: ['wing', 'none'], K124: ['talon', 'none'], K125: ['hoof', 'cog'],
  K126: ['tusks', 'none'], K127: ['track', 'hex'], K128: ['wheel', 'none'], K129: ['unihorn', 'none'], K130: ['anchor', 'shield'],
  // eastern
  K131: ['katana', 'none'], K132: ['kasa', 'ring'], K133: ['oni', 'none'], K134: ['fan', 'shield'], K135: ['pagoda', 'hex'],
  K136: ['torii', 'square'], K137: ['yinyang', 'none'], K138: ['flyswords', 'none'], K139: ['lotus', 'none'], K140: ['vajra', 'none'],
  // mechanical
  K141: ['nut', 'none'], K142: ['gauge', 'ring'], K143: ['windkey', 'diamond'], K144: ['chip', 'none'], K145: ['plasma', 'hex'],
  K146: ['wrench', 'shield'], K147: ['gear', 'none'], K148: ['hexgrid', 'none'], K149: ['atom', 'none'], K150: ['omega', 'ring'],
  // cosmic
  K151: ['corona', 'none'], K152: ['moonphases', 'none'], K153: ['star5', 'none'], K154: ['eclipse', 'none'], K155: ['constellation', 'diamond'],
  K156: ['cloudstar', 'ring'], K157: ['comet', 'none'], K158: ['galaxy', 'none'], K159: ['blackhole', 'square'], K160: ['hourglass', 'ring'],
  // strategic
  K161: ['rank', 'shield'], K162: ['flag', 'none'], K163: ['mace', 'hex'], K164: ['compass', 'none'], K165: ['flask', 'none'],
  K166: ['medcross', 'square'], K167: ['anvil', 'none'], K168: ['lyre', 'ring'], K169: ['chainlinks', 'none'], K170: ['scroll', 'none'],
  // mythical
  K171: ['chaosstar', 'none'], K172: ['tablets', 'none'], K173: ['seedling', 'ring'], K174: ['bell', 'none'], K175: ['ammonite', 'hex'],
  K176: ['northstar', 'none'], K177: ['brokenhalo', 'none'], K178: ['globe', 'none'], K179: ['infinity', 'ring'], K180: ['orbcross', 'none'],
  // dragon
  K081: ['dragonhead', 'none'], K082: ['batwing', 'ring'], K083: ['dragonskull', 'hex'], K084: ['dragoneye', 'none'], K085: ['icefang', 'none'],
  K086: ['twinbolt', 'square'], K087: ['clawOrb', 'none'], K088: ['scalesPattern', 'shield'], K089: ['pearl', 'ring'], K090: ['dragoncrown', 'none'],
};

/** the paint operations of an emblem (motif inside its frame) */
export function emblemOps(motif: string, f: Frame): Op[] {
  const p = new Pen(HI);
  frame(p, f, true);
  const [s, dx, dy] = INNER[f];
  if (s !== 1 || dx || dy) p.t = c => xf(c, s, dx, dy);
  if (f === 'disc') p.invert = true;
  (MOTIFS[motif] ?? MOTIFS.star5)(p);
  p.t = c => c; p.invert = false;
  frame(p, f, false);
  return p.ops;
}
export const emblemOf = (classId: string): Op[] => { const e = EMBLEMS[classId]; return e ? emblemOps(e[0], e[1]) : emblemOps('star5', 'ring'); };
export { LO, MID };
