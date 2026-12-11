/**
 * Vector geometry for the skill-signature pieces (presentation only, no Phaser): every emblem and shape piece is a
 * list of paint operations on closed polygons in a 100 x 100 design box. The same operations are painted by the game
 * (canvas 2D, tex.ts) and by a small software rasteriser (rasterise below) that the uniqueness check uses, so the
 * check measures exactly the shapes the game draws.
 */

/** a closed polygon: x0, y0, x1, y1, ... (design units, 0..100) */
export type Contour = number[];
/** one paint operation: its contours filled even-odd in `tone` (grey 0..255), or erased when `cut` */
export interface Op { c: Contour[]; tone: number; cut?: boolean }

/** grey ramp of the crisp FX style (CrispTex.ts): drawn with ADD + OVERLAY tint, 0x80 renders as the tint itself,
 *  brighter greys toward white, darker ones toward a deep shade of the tint */
export const LO = 0x70, MID = 0x98, HI = 0xf0;

const TAU = Math.PI * 2;

// ------------------------------------------------------------------ contour builders
export const circ = (cx: number, cy: number, r: number, n = 36): Contour => {
  const c: Contour = [];
  for (let i = 0; i < n; i++) { const a = i / n * TAU; c.push(cx + Math.cos(a) * r, cy + Math.sin(a) * r); }
  return c;
};
export const ellipse = (cx: number, cy: number, rx: number, ry: number, rot = 0, n = 36): Contour => {
  const c: Contour = [], cr = Math.cos(rot), sr = Math.sin(rot);
  for (let i = 0; i < n; i++) { const a = i / n * TAU, x = Math.cos(a) * rx, y = Math.sin(a) * ry; c.push(cx + x * cr - y * sr, cy + x * sr + y * cr); }
  return c;
};
export const rect = (x: number, y: number, w: number, h: number): Contour => [x, y, x + w, y, x + w, y + h, x, y + h];
export const poly = (...p: number[]): Contour => p;
/** a star of n points: outer radius R, inner r, first point at angle `rot` (0 = up) */
export const star = (cx: number, cy: number, R: number, r: number, n: number, rot = 0): Contour => {
  const c: Contour = [];
  for (let i = 0; i < n * 2; i++) { const a = rot - Math.PI / 2 + i / (n * 2) * TAU, d = i % 2 ? r : R; c.push(cx + Math.cos(a) * d, cy + Math.sin(a) * d); }
  return c;
};
/** a regular polygon (first vertex up) */
export const ngon = (cx: number, cy: number, r: number, n: number, rot = 0): Contour => {
  const c: Contour = [];
  for (let i = 0; i < n; i++) { const a = rot - Math.PI / 2 + i / n * TAU; c.push(cx + Math.cos(a) * r, cy + Math.sin(a) * r); }
  return c;
};
/** a ring as two contours (even-odd leaves the middle empty) */
export const ring = (cx: number, cy: number, R: number, w: number, n = 40): Contour[] => [circ(cx, cy, R, n), circ(cx, cy, R - w, n)];
/** a thick line with round ends */
export const seg = (x0: number, y0: number, x1: number, y1: number, w: number): Contour => {
  const a = Math.atan2(y1 - y0, x1 - x0), h = w / 2, c: Contour = [];
  for (let i = 0; i <= 6; i++) { const t = a + Math.PI / 2 + i / 6 * Math.PI; c.push(x0 + Math.cos(t) * h, y0 + Math.sin(t) * h); }
  for (let i = 0; i <= 6; i++) { const t = a - Math.PI / 2 + i / 6 * Math.PI; c.push(x1 + Math.cos(t) * h, y1 + Math.sin(t) * h); }
  return c;
};
/** a thick arc (angles in radians, 0 = right, growing clockwise on screen) with square ends */
export const arc = (cx: number, cy: number, r: number, a0: number, a1: number, w: number, n = 24): Contour => {
  const c: Contour = [];
  for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; c.push(cx + Math.cos(a) * (r + w / 2), cy + Math.sin(a) * (r + w / 2)); }
  for (let i = n; i >= 0; i--) { const a = a0 + (a1 - a0) * i / n; c.push(cx + Math.cos(a) * (r - w / 2), cy + Math.sin(a) * (r - w / 2)); }
  return c;
};
/** quadratic bezier sampled into points (for strokes) */
export const quad = (x0: number, y0: number, cx: number, cy: number, x1: number, y1: number, n = 12): number[] => {
  const p: number[] = [];
  for (let i = 0; i <= n; i++) { const t = i / n, a = 1 - t; p.push(a * a * x0 + 2 * a * t * cx + t * t * x1, a * a * y0 + 2 * a * t * cy + t * t * y1); }
  return p;
};
/** a stroked open polyline as a single polygon (mitre-free: offset both sides by the local normal) */
export const stroke = (pts: number[], w: number, taper = false): Contour => {
  const n = pts.length / 2, L: number[] = [], R: number[] = [];
  for (let i = 0; i < n; i++) {
    const i0 = Math.max(0, i - 1), i1 = Math.min(n - 1, i + 1);
    const dx = pts[i1 * 2] - pts[i0 * 2], dy = pts[i1 * 2 + 1] - pts[i0 * 2 + 1], d = Math.hypot(dx, dy) || 1;
    const h = (taper ? w * (1 - i / (n - 1) * 0.85) : w) / 2;
    const nx = -dy / d * h, ny = dx / d * h;
    L.push(pts[i * 2] + nx, pts[i * 2 + 1] + ny);
    R.push(pts[i * 2] - nx, pts[i * 2 + 1] - ny);
  }
  const c: Contour = [...L];
  for (let i = n - 1; i >= 0; i--) c.push(R[i * 2], R[i * 2 + 1]);
  return c;
};

/** move / scale / rotate / mirror contours */
export function xf(c: Contour, s: number, dx = 0, dy = 0, rot = 0, cx = 50, cy = 50, mirror = false): Contour {
  const o: Contour = [], cr = Math.cos(rot), sr = Math.sin(rot);
  for (let i = 0; i < c.length; i += 2) {
    let x = c[i] - cx, y = c[i + 1] - cy;
    if (mirror) x = -x;
    const rx = x * cr - y * sr, ry = x * sr + y * cr;
    o.push(cx + rx * s + dx, cy + ry * s + dy);
  }
  return o;
}

/** collects paint operations; `t` maps every contour (frames shrink the motif inside them) */
export class Pen {
  ops: Op[] = [];
  t: (c: Contour) => Contour = c => c;
  /** cut ops become fills and fills become cuts (a motif knocked out of a solid badge) */
  invert = false;
  constructor(public base = HI) {}
  private put(c: Contour[], tone: number, cut: boolean) {
    const k = this.invert ? !cut : cut;
    this.ops.push({ c: c.map(this.t), tone: k ? 0 : this.invert ? MID : tone, cut: k || undefined });
  }
  /** fill in the motif's main tone */
  F(...c: Contour[]) { this.put(c, this.base, false); return this; }
  /** fill in the secondary tone */
  M(...c: Contour[]) { this.put(c, MID, false); return this; }
  /** fill in the low tone */
  D(...c: Contour[]) { this.put(c, LO, false); return this; }
  /** erase */
  X(...c: Contour[]) { this.put(c, 0, true); return this; }
}

// ------------------------------------------------------------------ software rasteriser (for checks)
/**
 * Paint ops into a w x h grey + alpha image with ss x ss supersampling (even-odd fill per op, cut erases).
 * Returns luminance x alpha per pixel in 0..1 (what a tinted copy of the piece shows).
 */
export function rasterise(ops: Op[], w: number, h: number, ss = 4): Float32Array {
  const W = w * ss, H = h * ss;
  const tone = new Uint8Array(W * H);
  const scale = w / 100;
  for (const op of ops) {
    // edges of all contours of the op
    const edges: number[] = [];
    for (const c of op.c) {
      const n = c.length / 2;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        edges.push(c[i * 2] * scale * ss, c[i * 2 + 1] * scale * ss, c[j * 2] * scale * ss, c[j * 2 + 1] * scale * ss);
      }
    }
    const xs: number[] = [];
    for (let y = 0; y < H; y++) {
      const yc = y + 0.5;
      xs.length = 0;
      for (let e = 0; e < edges.length; e += 4) {
        const y0 = edges[e + 1], y1 = edges[e + 3];
        if ((y0 <= yc && y1 > yc) || (y1 <= yc && y0 > yc)) xs.push(edges[e] + (yc - y0) / (y1 - y0) * (edges[e + 2] - edges[e]));
      }
      if (xs.length < 2) continue;
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        const a = Math.max(0, Math.ceil(xs[k] - 0.5)), b = Math.min(W - 1, Math.floor(xs[k + 1] - 0.5));
        for (let x = a; x <= b; x++) tone[y * W + x] = op.cut ? 0 : op.tone;
      }
    }
  }
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let s = 0;
    for (let j = 0; j < ss; j++) for (let i = 0; i < ss; i++) s += tone[(y * ss + j) * W + x * ss + i];
    out[y * w + x] = s / (ss * ss * 255);
  }
  return out;
}

/** gradient magnitude of a square rasterised piece (where its shapes' edges are: a glyph is read by its edges) */
export function edges(a: Float32Array): Float32Array {
  const n = Math.round(Math.sqrt(a.length)), o = new Float32Array(a.length);
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= n || y >= n ? 0 : a[y * n + x]);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) o[y * n + x] = Math.hypot(at(x + 1, y) - at(x - 1, y), at(x, y + 1) - at(x, y - 1)) / 2;
  return o;
}
const rel = (a: Float32Array, b: Float32Array) => {
  let d = 0, sa = 0, sb = 0;
  for (let i = 0; i < a.length; i++) { d += Math.abs(a[i] - b[i]); sa += a[i]; sb += b[i]; }
  return d / Math.max(1e-6, Math.max(sa, sb));
};
/**
 * How different two rasterised pieces look (0 = identical; about 1 = nothing in common): the mean of the difference
 * in ink (filled area and tone) and in edges, each over the larger of the two. Edges keep a motif knocked out of a
 * solid badge from hiding behind the badge's big shared area.
 */
export function pieceDiff(a: Float32Array, b: Float32Array): number {
  return (rel(a, b) + rel(edges(a), edges(b))) / 2;
}
