/**
 * หน้าแรก: living sky over the key art (ui/titleScreen.ts). One canvas that sits on the picture and moves with its slow
 * push-in: lightning (white over the far sky, red around the eclipse) with a soft flash, red mist drifting off the
 * Tower, and a flock of crows crossing (the same bird shape as the tower sky in the game, ui/towerSky.ts).
 * Presentation only; Math.random is fine here (nothing of the game is decided).
 */
import { drawBird, type Bird } from './towerSky';

/** where things are in each picture, as fractions of the picture (x right, y down) */
export interface TitleArt {
  w: number; h: number;
  /** background-position of the picture, as fractions (CSS percentages / 100) */
  px: number; py: number;
  /** the Tower's gate: the point the camera drifts toward */
  focus: [number, number];
  /** red lightning starts in this box (around the eclipse), white lightning in the other; bolts end above `skyEnd` */
  red: [number, number, number, number];
  white: [number, number, number, number];
  skyEnd: number;
  /** the box the mist rises from (the Tower's flank and the bridge under it) */
  mist: [number, number, number, number];
  /** the band of sky the flock crosses */
  birds: [number, number];
}
export const TITLE_ART: Record<'wide' | 'tall', TitleArt> = {
  wide: { w: 1774, h: 887, px: 0.5, py: 0.3, focus: [0.87, 0.5], red: [0.6, 0, 0.8, 0.05], white: [0.02, 0, 0.2, 0.04], skyEnd: 0.4,
    mist: [0.7, 0.3, 1, 0.82], birds: [0.03, 0.12] },
  tall: { w: 941, h: 1672, px: 0.5, py: 0, focus: [0.84, 0.46], red: [0.5, 0.21, 0.96, 0.25], white: [0.04, 0.21, 0.46, 0.25], skyEnd: 0.42,
    mist: [0.6, 0.3, 1, 0.56], birds: [0.22, 0.4] },
};

/** the picture drawn `cover` in a W x H box: scale and the picture's top-left corner on screen */
export function coverBox(a: TitleArt, W: number, H: number): { s: number; x: number; y: number } {
  const s = Math.max(W / a.w, H / a.h);
  return { s, x: (W - a.w * s) * a.px, y: (H - a.h * s) * a.py };
}

interface Puff { x: number; y: number; vx: number; vy: number; r: number; t: number; life: number; a: number }
interface Bolt { pts: [number, number][][]; t0: number; red: boolean; cx: number; cy: number }
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

export class TitleFx {
  readonly canvas = document.createElement('canvas');
  private x = this.canvas.getContext('2d')!;
  private W = 0; private H = 0; private dpr = 1;
  private art: TitleArt = TITLE_ART.wide;
  private box = { s: 1, x: 0, y: 0 };
  private raf = 0; private last = 0; private now = 0;
  private puffs: Puff[] = [];
  private puffSpr = document.createElement('canvas');
  private bolt?: Bolt; private nextBolt = 1.2;
  private flock: Bird[] = []; private nextFlock = 0.6;

  constructor() {
    this.canvas.className = 'tt-fx';
    const c = this.puffSpr; c.width = c.height = 128;
    const g = c.getContext('2d')!; const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,60,48,1)'); gr.addColorStop(0.45, 'rgba(210,30,40,0.45)'); gr.addColorStop(1, 'rgba(160,10,30,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  }

  /** the picture and the box it is drawn in changed (first show, resize, rotation) */
  layout(art: TitleArt, W: number, H: number) {
    this.art = art; this.W = W; this.H = H;
    this.dpr = Math.min(1.5, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(W * this.dpr); this.canvas.height = Math.round(H * this.dpr);
    this.box = coverBox(art, W, H);
    this.puffs = []; this.flock = []; this.bolt = undefined; this.nextFlock = this.now + 0.6;
    for (let i = 0; i < 38; i++) this.puffs.push(this.puff(Math.random()));
  }

  start() { if (this.raf) return; this.last = performance.now(); const f = (t: number) => { this.raf = requestAnimationFrame(f); this.frame(t); }; this.raf = requestAnimationFrame(f); }
  stop() { cancelAnimationFrame(this.raf); this.raf = 0; }

  /** picture fraction -> canvas px */
  private at(u: number, v: number): [number, number] { return [this.box.x + u * this.art.w * this.box.s, this.box.y + v * this.art.h * this.box.s]; }

  private puff(age = 0): Puff {
    const [u0, v0, u1, v1] = this.art.mist, k = this.box.s;
    const [px, py] = this.at(rnd(u0, u1), rnd(v0, v1));
    const life = rnd(9, 17);
    return { x: px, y: py, vx: -rnd(7, 24) * k, vy: rnd(-5, 1.5) * k, r: rnd(70, 190) * k, t: age * life, life, a: rnd(0.12, 0.3) };
  }

  private strike() {
    const red = Math.random() < 0.55, a = this.art;
    const [u0, v0, u1, v1] = red ? a.red : a.white;
    const [sx, sy] = this.at(rnd(u0, u1), rnd(v0, v1));
    const [, ey] = this.at(0, rnd(a.skyEnd * 0.6, a.skyEnd) * (red ? 1 : 0.8));
    const len = ey - sy, sway = len * 0.22;
    const walk = (x0: number, y0: number, x1: number, y1: number, n: number): [number, number][] => {
      const pts: [number, number][] = [[x0, y0]];
      for (let i = 1; i < n; i++) { const t = i / n; pts.push([x0 + (x1 - x0) * t + rnd(-1, 1) * len * 0.045, y0 + (y1 - y0) * t]); }
      pts.push([x1, y1]); return pts;
    };
    const main = walk(sx, sy, sx + rnd(-sway, sway), ey, 14);
    const pts = [main];
    for (let b = 0, n = 1 + Math.floor(Math.random() * 3); b < n; b++) {
      const from = main[3 + Math.floor(Math.random() * 7)]!;
      pts.push(walk(from[0], from[1], from[0] + rnd(-1, 1) * len * 0.45, from[1] + rnd(0.2, 0.5) * len, 7));
    }
    const mid = main[7]!;
    this.bolt = { pts, t0: this.now, red, cx: mid[0], cy: mid[1] };
  }

  private spawnFlock() {
    const k = this.H / 720, dir = Math.random() < 0.7 ? 1 : -1, n = 6 + Math.floor(Math.random() * 5);
    const [, y0] = this.at(0, this.art.birds[0]), [, y1] = this.at(0, this.art.birds[1]);
    const lead = rnd(y0, y1), sp = rnd(58, 84) * Math.max(0.7, this.W / 1280);
    this.flock = [];
    for (let i = 0; i < n; i++) {
      const row = Math.ceil(i / 2), side = i % 2 ? 1 : -1; // a loose V behind the leader
      this.flock.push({
        x: (dir > 0 ? -40 : this.W + 40) - dir * (row * rnd(26, 40) * k + (i ? rnd(0, 14) : 0)), y: lead + side * row * rnd(10, 18) * k + (i ? rnd(-6, 6) : 0),
        vx: dir * sp * rnd(0.94, 1.06), vy: -rnd(1, 5) * k, s: rnd(0.8, 1.35) * Math.max(0.75, k), ph: Math.random() * 6.3, rate: rnd(7.5, 10.5), kind: 'crow', back: false, bob: rnd(0, 6.3),
      });
    }
  }

  private frame(t: number) {
    const dt = Math.min(0.05, (t - this.last) / 1000); this.last = t; this.now += dt;
    const x = this.x, now = this.now;
    x.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    x.clearRect(0, 0, this.W, this.H);

    // lightning: one strike every few seconds, two soft pulses each (no strobing)
    if (now >= this.nextBolt) { this.strike(); this.nextBolt = now + rnd(2.8, 7); }
    const b = this.bolt;
    if (b) {
      const age = now - b.t0;
      if (age > 0.7) this.bolt = undefined;
      else {
        const e = Math.max(Math.exp(-age * 9), age > 0.16 ? 0.7 * Math.exp(-(age - 0.16) * 8) : 0);
        const rgb = b.red ? '255,70,56' : '226,236,255';
        x.globalCompositeOperation = 'lighter';
        const R = Math.max(this.W, this.H) * 0.75, g = x.createRadialGradient(b.cx, b.cy, 0, b.cx, b.cy, R);
        g.addColorStop(0, `rgba(${rgb},${0.55 * e})`); g.addColorStop(0.5, `rgba(${rgb},${0.22 * e})`); g.addColorStop(1, `rgba(${rgb},0)`);
        x.fillStyle = g; x.fillRect(0, 0, this.W, this.H);
        if (age < 0.4) {
          x.lineJoin = 'round'; x.lineCap = 'round';
          const k = Math.max(1, this.H / 720);
          x.shadowColor = b.red ? '#ff2a1a' : '#9fc0ff'; x.shadowBlur = 26 * k;
          const path = (br: [number, number][]) => { x.beginPath(); br.forEach(([px, py], j) => (j ? x.lineTo(px, py) : x.moveTo(px, py))); x.stroke(); };
          b.pts.forEach((br, i) => {
            const a = Math.min(1, e * 1.5) * (i ? 0.6 : 1);
            x.strokeStyle = `rgba(${b.red ? '255,60,40' : '150,190,255'},${a * 0.7})`; x.lineWidth = (i ? 3 : 6.5) * k; path(br); // the glow
            x.strokeStyle = `rgba(${b.red ? '255,226,220' : '255,255,255'},${a})`; x.lineWidth = (i ? 1.2 : 2.6) * k; path(br);    // the core
          });
          x.shadowBlur = 0;
        }
        x.globalCompositeOperation = 'source-over';
      }
    }

    // red mist off the Tower
    x.globalCompositeOperation = 'lighter';
    for (let i = 0; i < this.puffs.length; i++) {
      let p = this.puffs[i]!;
      p.t += dt; if (p.t >= p.life) p = this.puffs[i] = this.puff();
      p.x += p.vx * dt; p.y += p.vy * dt;
      const u = p.t / p.life, r = p.r * (0.7 + u * 0.9);
      x.globalAlpha = p.a * Math.sin(Math.PI * u);
      x.drawImage(this.puffSpr, p.x - r, p.y - r * 0.6, r * 2, r * 1.2);
    }
    x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';

    // the flock
    if (!this.flock.length && now >= this.nextFlock) this.spawnFlock();
    let seen = false;
    for (const d of this.flock) {
      d.x += d.vx * dt; d.y += d.vy * dt + Math.sin(now * 1.3 + d.bob) * 4 * dt; d.ph += d.rate * dt;
      if (d.x > -80 && d.x < this.W + 80) seen = true;
      x.save(); x.translate(d.x, d.y); drawBird(x, d, '#08080f'); x.restore();
    }
    if (this.flock.length && !seen && (this.flock[0]!.vx > 0 ? this.flock[0]!.x > this.W : this.flock[0]!.x < 0)) { this.flock = []; this.nextFlock = now + rnd(3, 8); }
  }
}
