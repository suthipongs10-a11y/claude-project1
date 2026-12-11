/**
 * The champion's standard (ธงแชมป์), painted by code: a tall pole with a gold finial and crossbar, a hanging cloth in
 * the house's colours (field + trim) with the tier's emblem (a crown for the royal tournament, crossed swords for the
 * daily trial), the house crest and a swallowtail edged with gold fringe, and a stone plinth at the foot. Flat bands of
 * colour only (no soft glows); every shape lands on whole pixels at the device's resolution so the edges stay crisp.
 *
 * Two canvases so the cloth can sway on its own (CSS, ui/tourney.css): `paintPole` (pole, crossbar, plinth) and
 * `paintCloth` (the cloth). Both take the element's CSS size and draw at devicePixelRatio. Presentation only.
 */
import type { Crest, House, Tier } from '../core/tourney';

/** where the parts are, as shares of the standard's box (the DOM text and the knight are placed by the same numbers) */
export const STD = {
  clothTop: 0.085, clothBottom: 0.56, tail: 0.075, clothL: 0.12, clothR: 0.88,
  ribbonY: 0.43, plinthTop: 0.885,
};

type G = CanvasRenderingContext2D;
const dpr = () => Math.min(3, Math.max(1, (typeof devicePixelRatio === 'number' ? devicePixelRatio : 1)));
function sized(cv: HTMLCanvasElement, w: number, h: number): G {
  const k = dpr();
  const W = Math.max(1, Math.round(w * k)), H = Math.max(1, Math.round(h * k));
  if (cv.width !== W) cv.width = W;
  if (cv.height !== H) cv.height = H;
  const g = cv.getContext('2d')!;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, W, H);
  g.imageSmoothingEnabled = false;
  return g;
}
const rect = (g: G, x: number, y: number, w: number, h: number, c: string) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
function shade(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k)));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
const GOLD = '#e8c15a', GOLD_HI = '#fff0b0', GOLD_LO = '#8a6526', IRON = '#2a2430', WOOD = '#3a2a22', WOOD_HI = '#5a4230';

/** pole, finial, crossbar with tassels, and the plinth (canvas size = the standard's CSS box) */
export function paintPole(cv: HTMLCanvasElement, w: number, h: number) {
  const g = sized(cv, w, h), k = dpr();
  const W = w * k, H = h * k;
  const cx = W / 2, pw = Math.max(3 * k, W * 0.05);
  const barY = H * (STD.clothTop - 0.012), barH = Math.max(3 * k, H * 0.018);
  // the pole: dark wood with a lit edge and gold bands
  rect(g, cx - pw / 2, H * 0.03, pw, H * STD.plinthTop - H * 0.03, WOOD);
  rect(g, cx - pw / 2, H * 0.03, Math.max(1, pw * 0.3), H * STD.plinthTop - H * 0.03, WOOD_HI);
  for (const y of [0.62, 0.74]) { rect(g, cx - pw / 2 - k, H * y, pw + 2 * k, Math.max(2 * k, H * 0.012), GOLD); rect(g, cx - pw / 2 - k, H * y, pw + 2 * k, k, GOLD_HI); }
  // the finial: a gold spearhead on a knop
  const fy = H * 0.005, fh = H * 0.05, fw = Math.max(5 * k, W * 0.09);
  g.fillStyle = GOLD;
  g.beginPath(); g.moveTo(cx, fy); g.lineTo(cx + fw / 2, fy + fh * 0.62); g.lineTo(cx, fy + fh * 0.5); g.lineTo(cx - fw / 2, fy + fh * 0.62); g.closePath(); g.fill();
  g.fillStyle = GOLD_HI;
  g.beginPath(); g.moveTo(cx, fy); g.lineTo(cx - fw / 2, fy + fh * 0.62); g.lineTo(cx, fy + fh * 0.5); g.closePath(); g.fill();
  rect(g, cx - fw * 0.32, fy + fh * 0.62, fw * 0.64, Math.max(2 * k, fh * 0.2), GOLD_LO);
  rect(g, cx - fw * 0.32, fy + fh * 0.62, fw * 0.64, k, GOLD);
  // the crossbar with gold caps and hanging tassels
  const x0 = W * (STD.clothL - 0.06), x1 = W * (STD.clothR + 0.06);
  rect(g, x0, barY, x1 - x0, barH, IRON);
  rect(g, x0, barY, x1 - x0, Math.max(1, barH * 0.35), '#4a4058');
  for (const x of [x0, x1]) {
    const r = barH * 0.9;
    g.fillStyle = GOLD; g.beginPath(); g.arc(Math.round(x), Math.round(barY + barH / 2), r, 0, Math.PI * 2); g.fill();
    g.fillStyle = GOLD_HI; g.fillRect(Math.round(x - r * 0.5), Math.round(barY + barH / 2 - r * 0.6), Math.max(1, Math.round(r * 0.5)), Math.max(1, Math.round(r * 0.5)));
    // cord + tassel
    const tx = Math.round(x), ty = barY + barH;
    rect(g, tx - k * 0.5, ty, k, H * 0.07, GOLD_LO);
    g.fillStyle = GOLD;
    g.beginPath(); g.moveTo(tx - 3 * k, ty + H * 0.07); g.lineTo(tx + 3 * k, ty + H * 0.07); g.lineTo(tx + 4 * k, ty + H * 0.11); g.lineTo(tx - 4 * k, ty + H * 0.11); g.closePath(); g.fill();
    rect(g, tx - 3 * k, ty + H * 0.07, 6 * k, Math.max(1, k * 1.5), GOLD_HI);
  }
  // the plinth: stone steps with a gold inlay (the champion's name sits on it, DOM)
  const py = H * STD.plinthTop, ph = H - py;
  rect(g, W * 0.04, py + ph * 0.28, W * 0.92, ph * 0.72, '#1c1824');
  rect(g, W * 0.04, py + ph * 0.28, W * 0.92, Math.max(1, k), '#4a4058');
  rect(g, W * 0.1, py, W * 0.8, ph * 0.3, '#2a2434');
  rect(g, W * 0.1, py, W * 0.8, Math.max(1, k), '#5a5068');
  rect(g, W * 0.06, py + ph * 0.36, W * 0.88, Math.max(1, k), GOLD_LO);
  rect(g, W * 0.06, H - Math.max(2, 2 * k), W * 0.88, Math.max(1, k), GOLD_LO);
}

/** the hanging cloth (canvas size = the standard's CSS box; the cloth's own wrapper sways) */
/** `tier` 'castle': the guild war's castle holder (ศึกชิงปราสาท, ui/guildUi.ts): battlements instead of the tier's emblem */
export function paintCloth(cv: HTMLCanvasElement, w: number, h: number, house: House, tier: Tier | 'castle' | null, empty = false) {
  const g = sized(cv, w, h), k = dpr();
  const W = w * k, H = h * k;
  const L = Math.round(W * STD.clothL), R = Math.round(W * STD.clothR), T = Math.round(H * STD.clothTop), B = Math.round(H * STD.clothBottom);
  const tail = Math.round(H * STD.tail), cw = R - L, mid = Math.round((L + R) / 2);
  const c1 = empty ? '#1a2140' : house.c1, c2 = empty ? '#6a6450' : house.c2;
  const outline = () => { g.beginPath(); g.moveTo(L, T); g.lineTo(R, T); g.lineTo(R, B + tail); g.lineTo(mid, B); g.lineTo(L, B + tail); g.closePath(); };
  // the trim (c2 band all round), then the field inside it
  const band = Math.max(2 * k, Math.round(cw * 0.06));
  g.fillStyle = c2; outline(); g.fill();
  g.fillStyle = shade(c2, -0.45);
  g.fillRect(L, T, cw, Math.max(1, k)); // a dark seam where it hangs
  g.save();
  g.beginPath(); g.moveTo(L + band, T + band); g.lineTo(R - band, T + band); g.lineTo(R - band, B + tail - band * 1.6); g.lineTo(mid, B - band * 0.6); g.lineTo(L + band, B + tail - band * 1.6); g.closePath();
  g.clip();
  g.fillStyle = c1; g.fillRect(L, T, cw, B + tail - T);
  // folds: flat darker / lighter vertical bands (no blur)
  const n = 5;
  for (let i = 0; i < n; i++) {
    const x = L + Math.round((cw * (i + 0.5)) / n);
    g.fillStyle = 'rgba(0,0,0,0.16)'; g.fillRect(x, T, Math.max(1, Math.round(cw * 0.07)), B + tail - T);
    g.fillStyle = 'rgba(255,255,255,0.06)'; g.fillRect(x - Math.round(cw * 0.05), T, Math.max(1, Math.round(cw * 0.03)), B + tail - T);
  }
  g.restore();
  // fringe along the swallowtail
  g.fillStyle = GOLD;
  const fr = Math.max(2 * k, Math.round(H * 0.012));
  const edge = (ax: number, ay: number, bx: number, by: number) => {
    const steps = Math.max(4, Math.round(Math.hypot(bx - ax, by - ay) / (3 * k)));
    for (let i = 0; i <= steps; i += 2) { const t = i / steps; g.fillRect(Math.round(ax + (bx - ax) * t - k / 2), Math.round(ay + (by - ay) * t), Math.max(1, Math.round(k)), fr); }
  };
  edge(L, B + tail, mid, B); edge(mid, B, R, B + tail);
  // the tier's emblem near the top, the house crest in the middle (trim colour on a dark outline)
  const ink = empty ? '#8a8470' : c2, dark = shade(c1, -0.55);
  const ey = T + (B - T) * 0.16;
  if (tier === 'castle') battlements(g, mid, ey, cw * 0.42, GOLD, GOLD_LO);
  else if (tier === 'royal' || tier === null) crown(g, mid, ey, cw * 0.3, empty ? '#7a7058' : GOLD, GOLD_LO);
  else swords(g, mid, ey, cw * 0.3, GOLD, GOLD_LO);
  const cy = T + (B - T) * 0.5, cs = Math.min(cw * 0.42, (B - T) * 0.36);
  crest(g, empty ? 'crown' : house.crest, mid, cy, cs, ink, dark, k);
  // the ribbon across the lower part (the title is written on it, DOM)
  const ry = Math.round(H * STD.ribbonY), rh = Math.max(6 * k, Math.round(H * 0.05));
  g.fillStyle = shade(GOLD_LO, -0.3);
  g.beginPath(); g.moveTo(L - band * 1.4, ry + rh * 0.2); g.lineTo(L, ry + rh * 0.2); g.lineTo(L, ry + rh * 1.1); g.lineTo(L - band * 1.4, ry + rh * 1.1); g.lineTo(L - band * 0.7, ry + rh * 0.65); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(R + band * 1.4, ry + rh * 0.2); g.lineTo(R, ry + rh * 0.2); g.lineTo(R, ry + rh * 1.1); g.lineTo(R + band * 1.4, ry + rh * 1.1); g.lineTo(R + band * 0.7, ry + rh * 0.65); g.closePath(); g.fill();
  rect(g, L - band * 0.4, ry, cw + band * 0.8, rh, empty ? '#3a3a48' : '#1a1208');
  rect(g, L - band * 0.4, ry, cw + band * 0.8, Math.max(1, k), empty ? '#6a6450' : GOLD);
  rect(g, L - band * 0.4, ry + rh - Math.max(1, k), cw + band * 0.8, Math.max(1, k), empty ? '#6a6450' : GOLD);
}

/** a castle tower's top: three merlons over a wall with a gate (flat bands, whole pixels) */
function battlements(g: G, x: number, y: number, w: number, c: string, lo: string) {
  const h = w * 0.62, m = w / 5;
  const L = Math.round(x - w / 2), T = Math.round(y);
  g.fillStyle = lo; g.fillRect(L, Math.round(T + h * 0.35), Math.round(w), Math.round(h * 0.65));
  g.fillStyle = c; g.fillRect(L, Math.round(T + h * 0.3), Math.round(w), Math.round(h * 0.6));
  for (let i = 0; i < 3; i++) g.fillRect(Math.round(L + i * 2 * m), T, Math.round(m), Math.round(h * 0.34));
  g.fillStyle = '#1a1208';
  const gw = Math.max(2, Math.round(w * 0.22));
  g.fillRect(Math.round(x - gw / 2), Math.round(T + h * 0.55), gw, Math.round(h * 0.35));
}
function crown(g: G, x: number, y: number, w: number, c: string, lo: string) {
  const h = w * 0.62;
  g.fillStyle = lo;
  g.fillRect(Math.round(x - w / 2), Math.round(y + h * 0.62), Math.round(w), Math.max(2, Math.round(h * 0.3)));
  g.fillStyle = c;
  g.beginPath();
  g.moveTo(x - w / 2, y + h * 0.7); g.lineTo(x - w / 2, y + h * 0.1); g.lineTo(x - w / 4, y + h * 0.45); g.lineTo(x, y - h * 0.05);
  g.lineTo(x + w / 4, y + h * 0.45); g.lineTo(x + w / 2, y + h * 0.1); g.lineTo(x + w / 2, y + h * 0.7); g.closePath(); g.fill();
  g.fillStyle = '#c8243a';
  const j = Math.max(2, Math.round(w * 0.1));
  g.fillRect(Math.round(x - j / 2), Math.round(y + h * 0.66), j, j);
}
function swords(g: G, x: number, y: number, w: number, c: string, lo: string) {
  g.save(); g.translate(x, y + w * 0.3);
  for (const a of [-0.7, 0.7]) {
    g.save(); g.rotate(a);
    g.fillStyle = '#e8ecf4'; g.fillRect(Math.round(-w * 0.05), Math.round(-w * 0.55), Math.max(2, Math.round(w * 0.1)), Math.round(w * 0.75));
    g.fillStyle = c; g.fillRect(Math.round(-w * 0.2), Math.round(w * 0.18), Math.round(w * 0.4), Math.max(2, Math.round(w * 0.08)));
    g.fillStyle = lo; g.fillRect(Math.round(-w * 0.04), Math.round(w * 0.26), Math.max(2, Math.round(w * 0.08)), Math.round(w * 0.16));
    g.restore();
  }
  g.restore();
}

/** a house crest centred at (x, y), about `s` across */
export function crest(g: G, kind: Crest, x: number, y: number, s: number, c: string, dark: string, k = 1) {
  const r = s / 2;
  g.save(); g.translate(Math.round(x), Math.round(y));
  g.fillStyle = c; g.strokeStyle = dark; g.lineWidth = Math.max(1, k * 1.2); g.lineJoin = 'miter';
  const poly = (pts: number[][], stroke = true) => { g.beginPath(); pts.forEach(([px, py], i) => (i ? g.lineTo(px * r, py * r) : g.moveTo(px * r, py * r))); g.closePath(); g.fill(); if (stroke) g.stroke(); };
  switch (kind) {
    case 'lion': {
      // a mane of points round a face
      const pts: number[][] = [];
      for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, rr = i % 2 ? 0.72 : 1; pts.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
      poly(pts);
      g.fillStyle = dark; g.beginPath(); g.arc(0, 0.08 * r, 0.5 * r, 0, Math.PI * 2); g.fill();
      g.fillStyle = c; g.fillRect(Math.round(-0.26 * r), Math.round(-0.12 * r), Math.max(1, Math.round(0.14 * r)), Math.max(1, Math.round(0.1 * r)));
      g.fillRect(Math.round(0.12 * r), Math.round(-0.12 * r), Math.max(1, Math.round(0.14 * r)), Math.max(1, Math.round(0.1 * r)));
      poly([[-0.12, 0.12], [0.12, 0.12], [0, 0.3]], false);
      break;
    }
    case 'eagle':
      poly([[0, -0.9], [0.14, -0.55], [0.95, -0.7], [0.7, -0.2], [0.95, 0.05], [0.45, 0.1], [0.3, 0.55], [0.5, 0.95], [0, 0.7], [-0.5, 0.95], [-0.3, 0.55], [-0.45, 0.1], [-0.95, 0.05], [-0.7, -0.2], [-0.95, -0.7], [-0.14, -0.55]]);
      break;
    case 'sword':
      poly([[-0.1, -1], [0.1, -1], [0.1, 0.35], [-0.1, 0.35]]);
      poly([[-0.55, 0.35], [0.55, 0.35], [0.55, 0.5], [-0.55, 0.5]]);
      poly([[-0.08, 0.5], [0.08, 0.5], [0.08, 0.85], [-0.08, 0.85]]);
      g.beginPath(); g.arc(0, 0.95 * r, 0.13 * r, 0, Math.PI * 2); g.fill(); g.stroke();
      break;
    case 'tower':
      poly([[-0.6, 1], [-0.6, -0.55], [-0.6, -0.85], [-0.35, -0.85], [-0.35, -0.65], [-0.12, -0.65], [-0.12, -0.85], [0.12, -0.85], [0.12, -0.65], [0.35, -0.65], [0.35, -0.85], [0.6, -0.85], [0.6, 1]]);
      g.fillStyle = dark; g.beginPath(); g.moveTo(-0.2 * r, r); g.lineTo(-0.2 * r, 0.55 * r); g.arc(0, 0.55 * r, 0.2 * r, Math.PI, 0); g.lineTo(0.2 * r, r); g.closePath(); g.fill();
      g.fillRect(Math.round(-0.07 * r), Math.round(-0.35 * r), Math.max(1, Math.round(0.14 * r)), Math.max(1, Math.round(0.3 * r)));
      break;
    case 'sun': {
      const pts: number[][] = [];
      for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, rr = i % 2 ? 0.62 : 1; pts.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
      poly(pts);
      g.fillStyle = dark; g.beginPath(); g.arc(0, 0, 0.42 * r, 0, Math.PI * 2); g.fill();
      g.fillStyle = c; g.beginPath(); g.arc(0, 0, 0.32 * r, 0, Math.PI * 2); g.fill();
      break;
    }
    case 'moon':
      g.beginPath(); g.arc(0, 0, 0.9 * r, 0.25 * Math.PI, 1.75 * Math.PI, false); g.arc(0.38 * r, 0, 0.72 * r, 1.62 * Math.PI, 0.38 * Math.PI, true); g.closePath(); g.fill(); g.stroke();
      break;
    case 'star': {
      const pts: number[][] = [];
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i / 10) * Math.PI * 2, rr = i % 2 ? 0.42 : 1; pts.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
      poly(pts);
      break;
    }
    case 'crown':
      poly([[-0.85, 0.55], [-0.85, -0.55], [-0.42, -0.05], [0, -0.8], [0.42, -0.05], [0.85, -0.55], [0.85, 0.55]]);
      poly([[-0.85, 0.62], [0.85, 0.62], [0.85, 0.85], [-0.85, 0.85]]);
      break;
    case 'key':
      g.beginPath(); g.arc(0, -0.55 * r, 0.38 * r, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = dark; g.beginPath(); g.arc(0, -0.55 * r, 0.16 * r, 0, Math.PI * 2); g.fill(); g.fillStyle = c;
      poly([[-0.1, -0.2], [0.1, -0.2], [0.1, 1], [-0.1, 1]]);
      poly([[0.1, 0.55], [0.42, 0.55], [0.42, 0.68], [0.1, 0.68]]);
      poly([[0.1, 0.82], [0.35, 0.82], [0.35, 0.95], [0.1, 0.95]]);
      break;
    case 'axe':
      poly([[-0.08, -1], [0.08, -1], [0.08, 1], [-0.08, 1]]);
      poly([[0.08, -0.75], [0.75, -0.95], [0.9, -0.35], [0.75, 0.15], [0.08, -0.05]]);
      poly([[-0.08, -0.65], [-0.5, -0.75], [-0.5, -0.15], [-0.08, -0.25]]);
      break;
    case 'wave':
      for (const dy of [-0.55, 0, 0.55]) {
        g.beginPath(); g.moveTo(-0.95 * r, (dy + 0.12) * r);
        for (let i = 0; i <= 8; i++) { const t = i / 8; g.lineTo((-0.95 + 1.9 * t) * r, (dy - Math.sin(t * Math.PI * 2) * 0.18) * r); }
        g.lineTo(0.95 * r, (dy + 0.26) * r);
        for (let i = 8; i >= 0; i--) { const t = i / 8; g.lineTo((-0.95 + 1.9 * t) * r, (dy + 0.14 - Math.sin(t * Math.PI * 2) * 0.18) * r); }
        g.closePath(); g.fill(); g.stroke();
      }
      break;
    case 'flame':
      poly([[0, -1], [0.35, -0.45], [0.25, -0.6], [0.7, -0.05], [0.65, 0.45], [0.35, 0.9], [-0.35, 0.9], [-0.65, 0.45], [-0.7, -0.05], [-0.3, -0.5], [-0.2, -0.25]]);
      g.fillStyle = dark; poly([[0, -0.2], [0.3, 0.3], [0.2, 0.75], [-0.2, 0.75], [-0.3, 0.3]], false);
      break;
  }
  g.restore();
}

/** a small square of the house (bracket rows, the hall of fame): field, trim and crest */
export function paintShield(cv: HTMLCanvasElement, size: number, house: House) {
  const g = sized(cv, size, size), k = dpr();
  const S = size * k;
  g.fillStyle = house.c2;
  g.beginPath(); g.moveTo(0, 0); g.lineTo(S, 0); g.lineTo(S, S * 0.6); g.lineTo(S / 2, S); g.lineTo(0, S * 0.6); g.closePath(); g.fill();
  const b = Math.max(1, Math.round(S * 0.09));
  g.fillStyle = house.c1;
  g.beginPath(); g.moveTo(b, b); g.lineTo(S - b, b); g.lineTo(S - b, S * 0.6 - b * 0.4); g.lineTo(S / 2, S - b * 1.6); g.lineTo(b, S * 0.6 - b * 0.4); g.closePath(); g.fill();
  crest(g, house.crest, S / 2, S * 0.44, S * 0.5, house.c2, shade(house.c1, -0.55), k * 0.6);
}
