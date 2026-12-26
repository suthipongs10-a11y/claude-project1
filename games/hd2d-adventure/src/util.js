export const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const damp = (a, b, rate, dt) => lerp(b, a, Math.exp(-rate * dt));
export const TAU = Math.PI * 2;
/** the letters of everything that is painted (the page itself has the same list in --ft) */
export const FONT = 'Mitr, Nunito, "Leelawadee UI", Thonburi, "Noto Sans Thai", sans-serif';
/** the letters are fetched before the first sign is painted; after a few seconds the game goes on without them */
export const letters = () => Promise.race([Promise.all([400, 500, 600].flatMap(w => [document.fonts?.load(`${w} 20px Mitr`, 'ก'), document.fonts?.load(`${w} 20px Nunito`, 'A')])).catch(() => { }), new Promise(r => setTimeout(r, 5000))]);
/** in a narrow row the browser cuts these two in the middle: their letters are joined, and a cut is allowed before and after */
export const keep = s => s.replace(/ดาเมจ|คริติคอล/g, w => `\u200b${w.replace(/(?!^)[ก-ฮเ-ไ]/g, '\u2060$&')}\u200b`);
export const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };

/** small seeded generator, so the world is identical on every load */
export function rng(seed) {
  let s = seed >>> 0;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.range = (a, b) => a + (b - a) * f();
  f.pick = a => a[Math.floor(f() * a.length)];
  return f;
}
const P = new Uint8Array(512), GX = new Float32Array(256), GY = new Float32Array(256);
{ const r = rng(1337), p = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
  for (let i = 0; i < 512; i++) P[i] = p[i & 255]; for (let i = 0; i < 256; i++) { const a = r() * TAU; GX[i] = Math.cos(a); GY[i] = Math.sin(a); } }
/** gradient noise, roughly -1..1 */
export function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * xf * (xf * (xf * 6 - 15) + 10), v = yf * yf * yf * (yf * (yf * 6 - 15) + 10);
  const g = (ix, iy, dx, dy) => { const h = P[P[(xi + ix) & 255] + ((yi + iy) & 255)]; return GX[h] * dx + GY[h] * dy; };
  return 1.5 * lerp(lerp(g(0, 0, xf, yf), g(1, 0, xf - 1, yf), u), lerp(g(0, 1, xf, yf - 1), g(1, 1, xf - 1, yf - 1), u), v);
}
export const fbm = (x, y, o = 3) => { let s = 0, a = 0.5; for (let i = 0; i < o; i++) { s += a * noise(x, y); x = x * 2.03 + 17.1; y = y * 2.03 - 9.7; a *= 0.5; } return s; };
export const hash1 = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

/** signed distance to a polygon [[x,z],...], negative inside */
export function sdPoly(p, x, y) {
  let d = Infinity, s = 1;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const ax = p[i][0], ay = p[i][1], ex = p[j][0] - ax, ey = p[j][1] - ay, wx = x - ax, wy = y - ay, t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey));
    const bx = wx - ex * t, by = wy - ey * t; d = Math.min(d, bx * bx + by * by);
    const c = y >= ay, e = y < p[j][1], f = ex * wy > ey * wx; if ((c && e && f) || (!c && !e && !f)) s = -s;
  }
  return s * Math.sqrt(d);
}
/** distance to a polyline; fills out = {d, s: arc length, tx, tz: tangent} */
export function toLine(l, x, y, out) {
  let best = Infinity, acc = 0;
  for (let i = 0; i < l.length - 1; i++) {
    const ax = l[i][0], ay = l[i][1], ex = l[i + 1][0] - ax, ey = l[i + 1][1] - ay, L = Math.hypot(ex, ey), t = clamp(((x - ax) * ex + (y - ay) * ey) / (L * L)), dx = x - ax - ex * t, dy = y - ay - ey * t, d = dx * dx + dy * dy;
    if (d < best) { best = d; if (out) { out.s = acc + L * t; out.tx = ex / L; out.tz = ey / L; } }
    acc += L;
  }
  const d = Math.sqrt(best); if (out) out.d = d; return d;
}
/** Catmull-Rom through the given points */
export function curve(pts, n = 6) {
  const o = [], P = i => pts[clamp(i, 0, pts.length - 1)];
  for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < n; k++) {
    const t = k / n, a = P(i - 1), b = P(i), c = P(i + 1), d = P(i + 2);
    o.push([0, 1].map(j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)));
  }
  o.push(pts[pts.length - 1]); return o;
}

// A sheet of pictures that carries the list of its own cuts, in a piece of the PNG named 'cuTs' (tools/sheets.py): one file for both, so they are
// never of different age and there are half as many to fetch.
const NAME = 0x63755473;
/** [cut list, picture]; the picture can be drawn onto a canvas, and has a width and a height. o = how to unpack it, see createImageBitmap */
export async function sheet(url, o) {
  const r = await fetch(url); if (!r.ok) throw new Error(url); const b = await r.arrayBuffer(), v = new DataView(b); let m = null;
  for (let p = 8, n; p + 12 <= b.byteLength && !m; p += 12 + n) { n = v.getUint32(p); if (v.getUint32(p + 4) === NAME) m = new Response(new Blob([b.slice(p + 8, p + 8 + n)]).stream().pipeThrough(new DecompressionStream('deflate'))).json(); }
  if (!m) throw new Error(url); const pic = new Blob([b], { type: 'image/png' }); return Promise.all([m, o ? createImageBitmap(pic, o).catch(() => createImageBitmap(pic)) : createImageBitmap(pic)]); }
