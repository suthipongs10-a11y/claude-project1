// A new level: white wings open over the head of whoever reached it, light falls out of them, feathers drift down. One wing is drawn (assets/ascend.png,
// tools/bake_ascend.py), the other is its mirror. It stands above the head and never before the fighters, and everybody close by sees it.
import { AURA } from './vfx.js';
import { clamp, TAU } from './util.js';

const W = 106, H = 124, ROOT = [5, 86], OPEN = 9, BEAT = 8, LIFE = 3.1, R = Math.random, back = u => 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2 /* a little too far, and back */;
const pic = Object.assign(new Image(), { src: './assets/ascend.png' });
let glow = null; const halo = () => { if (glow) return glow; const c = glow = Object.assign(document.createElement('canvas'), { width: 256, height: 256 }), g = c.getContext('2d'), q = g.createRadialGradient(128, 128, 0, 128, 128, 128); q.addColorStop(0, 'rgba(255,252,236,.95)'); q.addColorStop(0.14, 'rgba(255,244,206,.62)'); q.addColorStop(0.42, 'rgba(255,248,226,.24)'); q.addColorStop(1, 'rgba(200,224,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 256, 256); return c; };
/** the rays: soft wedges, painted once and then turned */
let star = null; const rays = () => { if (star) return star; const c = star = Object.assign(document.createElement('canvas'), { width: 320, height: 320 }), g = c.getContext('2d'); g.translate(160, 160); for (let i = 0; i < 14; i++) { g.save(); g.rotate(i / 14 * TAU + (i % 3) * 0.07); const l = 100 + (i * 37) % 58, w = 5 + (i * 5) % 7, q = g.createLinearGradient(0, 0, l, 0); q.addColorStop(0, 'rgba(255,250,226,.85)'); q.addColorStop(0.5, 'rgba(255,246,214,.36)'); q.addColorStop(1, 'rgba(230,240,255,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(0, -1); g.lineTo(l, -w); g.lineTo(l, w); g.lineTo(0, 1); g.fill(); g.restore(); } return c; };

export class Ascend {
  constructor(h) { this.h = h; this.shows = []; }
  leave() { this.shows.length = 0; }
  /** o = the other player it belongs to, null = me */
  rise(P, o = null) {
    const { vfx: V, sound: S } = this.h, old = this.shows.find(q => q.P === P); if (old && old.t < 1) return; /* several levels at once are one feast */ this.shows = this.shows.filter(q => q.P !== P).slice(-3); this.shows.push({ P, o, t: 0, bits: Array.from({ length: o ? 7 : 12 }, (_, i) => ({ x: (R() * 2 - 1) * 78, y: -34 - R() * 44, v: 15 + R() * 15, p: R() * TAU, s: 1.6 + R() * 1.4, k: i % 3, t: 0.4 + R() * 0.9 })), dots: Array.from({ length: o ? 12 : 22 }, () => ({ x: (R() * 2 - 1) * 70, y: 26 - R() * 40, v: 26 + R() * 44, t: 0.2 + R() * 1.7, l: 0.7 + R() * 0.6 })) }); S.ascend(o ? [P.x, P.z] : null);
    V.beam(P.x, P.y, P.z, 0.75, 5.5, AURA.silk, 0.9, 0.8); V.ring(P.x, P.y, P.z, 2.6, AURA.silk, 0.7, 0.9); V.circle(P.x, P.y, P.z, 1.5, AURA.gold, 1.5); for (let k = 0; k < 6; k++) V.after(k * 0.13, () => V.motes(P.x, P.y, P.z, 0.9, k % 2 ? AURA.gold : AURA.silk, 5, 3)); V.light(P.x, P.y + 2.1, P.z, 7, [2.3, 2.2, 1.9], 1.9, 2.2, P); }
  update(g, dt) { for (const q of this.shows) q.t += dt; if (this.shows.length) this.shows = this.shows.filter(q => q.t < LIFE); }
  /** everything in points of the drawing, laid on the screen in whole multiples of its points */
  draw(o, cam) {
    if (!this.shows.length || !pic.naturalWidth) return; const g = o.g, D = o.d;
    for (const q of this.shows) {
      const P = q.P, p = o.at(cam, P.x, P.y + (P.buoy || 0) + (P.ride || q.o?.ridden ? 2.9 : P.sit ? 1.75 : 2.05), P.z); if (!p || (q.o && (!q.o.shown || p[0] < 0 || p[0] > o.w || p[1] < -40 || p[1] > o.h))) continue; o.dirty = true;
      const t = q.t, k = Math.max(1, Math.round(o.u * D * (q.o ? 0.8 : 1.05))), out = clamp((LIFE - t) / 0.55), u = clamp(t / 0.6), lift = Math.round((back(u) * 13 + Math.sin(Math.max(0, t - 0.6) * 2.6) * 2 + (1 - out) ** 2 * 26) * k), X = Math.round(p[0] * D), Y = Math.max(Math.round(66 * k + 4 * D), Math.round(p[1] * D) - lift) /* wings that reach the top of the picture stay there */, i = u < 1 ? Math.min(OPEN - 1, Math.floor(clamp((t - 0.06) / 0.44) * OPEN)) : OPEN + Math.floor((t - 0.6) * 10) % BEAT;
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = true; const cy = Y - 14 * k, b = clamp(t / 0.25) * out, burst = clamp(1 - Math.abs(t - 0.42) / 0.3);
      g.globalAlpha = b * (0.8 + burst * 0.2); let s = (250 + burst * 90) * k; g.drawImage(halo(), X - s / 2, cy - s / 2, s, s); g.globalAlpha = b * (0.85 + burst * 0.15); s = (290 + burst * 70) * k; for (const d of [1, -1]) { g.save(); g.translate(X, cy); g.rotate(t * 0.28 * d + (d < 0 ? 0.2 : 0)); g.scale(d < 0 ? 0.74 : 1, d < 0 ? 0.74 : 1); g.drawImage(rays(), -s / 2, -s / 2, s, s); g.restore(); }
      g.imageSmoothingEnabled = false; g.globalAlpha = clamp(t / 0.1) * out; for (const d of [1, -1]) { g.save(); g.translate(X, Y); g.scale(d, 1); g.drawImage(pic, i * W, 0, W, H, (-ROOT[0] + 2) * k, -ROOT[1] * k, W * k, H * k); g.restore(); }
      /* the wings flash while they open */ if (burst > 0.05) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = burst * 0.35 * out; for (const d of [1, -1]) { g.save(); g.translate(X, Y); g.scale(d, 1); g.drawImage(pic, i * W, 0, W, H, (-ROOT[0] + 2) * k, -ROOT[1] * k, W * k, H * k); g.restore(); } g.globalCompositeOperation = 'source-over'; }
      for (const f of q.bits) { const v = t - f.t; if (v <= 0) continue; const y = f.y + v * f.v, a = clamp(v * 5) * clamp((24 - y) / 18) * out; if (a <= 0) continue; const c = Math.round(Math.sin(v * f.s * 2 + f.p) * 7), n = (f.k + (Math.sin(v * f.s * 2 + f.p) > 0 ? 1 : 0)) % 3; g.globalAlpha = a; g.drawImage(pic, (OPEN + BEAT) * W + n * 16, 0, 16, 16, X + (Math.round(f.x) + c - 8) * k, Y + (Math.round(y) - 8) * k, 16 * k, 16 * k); }
      for (const e of q.dots) { const v = t - e.t; if (v <= 0 || v > e.l) continue; g.globalAlpha = Math.sin(v / e.l * Math.PI) * out; g.fillStyle = e.v > 48 ? '#fff' : '#ffe9a8'; const x = X + Math.round(e.x) * k, y = Y + Math.round(e.y - v * e.v) * k, r = e.v > 58 && v / e.l < 0.6 ? 2 : 1; g.fillRect(x - r * k, y, (2 * r + 1) * k, k); g.fillRect(x, y - r * k, k, (2 * r + 1) * k); }
      g.restore(); } }
}
