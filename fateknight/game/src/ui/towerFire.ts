/**
 * Burning fires for the living tower sky (presentation only): every brazier, wall torch and railing lamp
 * painted in the tower picture, plus the torches on the picture frame and the tab banner.
 *
 * One looping flame strip is generated procedurally at start-up (posterised fbm flame in the painting's
 * pixel palette). Each fire draws: a pulsing warm light pool on the stone around it, the flame licking up
 * over the painted one (leaning and guttering with the wind, shrinking and spitting steam in rain),
 * rising embers, and a white-hot wash while lightning flashes. All drawing is in the caller's coordinate
 * space (painting pixels for the tower, image pixels for the frame/banner overlays).
 */

export interface Fire { x: number; y: number; w: number; h: number; k?: string }
/** what the weather does to the fires right now */
export interface FireCond {
  wind: number;   // 0 calm … 1 gale (leans the flames downwind = +x)
  wet: number;    // 0 dry, 0.6 rain, 1 storm: shorter flames, sputter, steam
  light: number;  // glow strength: 1 night, ~1.2 fog, ~0.6 golden hours, ~0.3 daylight
  day: boolean;   // pale flames in daylight
  flash: number;  // lightning brightness 0..1
}

const FL_W = 18, FL_H = 32, FL_N = 16;
type RGB = [number, number, number];

function noise2(seed: number) {
  const hsh = (i: number, j: number) => { let h = (i * 374761393 + j * 668265263 + seed * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const sm = (t: number) => t * t * (3 - 2 * t);
  const vn = (x: number, y: number) => {
    const i = Math.floor(x), j = Math.floor(y), fx = sm(x - i), fy = sm(y - j);
    const a = hsh(i, j), b = hsh(i + 1, j), c = hsh(i, j + 1), d = hsh(i + 1, j + 1);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  };
  return (x: number, y: number) => vn(x, y) * 0.6 + vn(x * 2.1, y * 2.1) * 0.4;
}

/** FL_N looping frames of a FL_W x FL_H flame, base at the bottom centre */
function flameStrip(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = FL_W * FL_N; c.height = FL_H;
  const x = c.getContext('2d')!;
  const img = x.createImageData(c.width, FL_H), o = img.data;
  const n = noise2(4242);
  // posterised bands, hottest first (threshold, colour, alpha)
  const pal: [number, RGB, number][] = [[0.8, [255, 250, 216], 255], [0.6, [255, 216, 92], 255], [0.42, [255, 152, 42], 255], [0.27, [234, 86, 26], 235], [0.15, [150, 38, 16], 150]];
  for (let k = 0; k < FL_N; k++) {
    const t = k / FL_N;
    const nz = (a: number, b: number) => n(a, b - t * 3) * (1 - t) + n(a, b - t * 3 + 3) * t; // loops at t = 1
    for (let py = 0; py < FL_H; py++) {
      const v = 1 - (py + 0.5) / FL_H;
      for (let px = 0; px < FL_W; px++) {
        const u = (px + 0.5) / FL_W - 0.5;
        const sway = (nz(1.7, v * 1.6) - 0.5) * 0.55 * v;
        const half = 0.47 * Math.pow(1 - v, 0.55) * Math.min(1, 0.6 + v * 2.4);
        const d = Math.abs(u - sway) / Math.max(0.01, half);
        let I = (1 - d) * (1.08 - v * 0.8) + (nz(u * 5 + 3, v * 4.2) - 0.5) * 0.6;
        if (v > 0.6) I -= (v - 0.6) * 0.5;
        const band = pal.find(p => I > p[0]);
        if (!band) continue;
        const i = (py * c.width + k * FL_W + px) * 4;
        o[i] = band[1][0]; o[i + 1] = band[1][1]; o[i + 2] = band[1][2]; o[i + 3] = band[2];
      }
    }
  }
  x.putImageData(img, 0, 0);
  return c;
}

function glow(col: RGB, size = 64): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const x = c.getContext('2d')!;
  const g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  const f = (a: number) => `rgba(${col[0]},${col[1]},${col[2]},${a})`;
  g.addColorStop(0, f(1)); g.addColorStop(0.2, f(0.5)); g.addColorStop(0.55, f(0.13)); g.addColorStop(1, f(0));
  x.fillStyle = g; x.fillRect(0, 0, size, size);
  return c;
}

let strip: HTMLCanvasElement | undefined, pool: HTMLCanvasElement | undefined, steamSpr: HTMLCanvasElement | undefined;

interface Mote { x: number; y: number; vx: number; vy: number; life: number; max: number; r: number; steam: boolean }

/** one set of fires (the tower painting, the frame or the banner) with its own embers */
export class FireLayer {
  private motes: Mote[] = [];
  private acc: number[] = [];
  /** `cover`: how much wider/taller than the painted flame to draw (art that cannot be ember-ised needs more) */
  constructor(public fires: Fire[], private maxMotes: number, private cover: [number, number] = [1.3, 1.35]) {
    strip ??= flameStrip();
    pool ??= glow([255, 150, 58]);
    steamSpr ??= glow([200, 206, 214], 32);
  }

  /** the pulsing warm light around each fire (additive); `size` > 1 for a wide halo, e.g. glowing through fog */
  pools(x: CanvasRenderingContext2D, now: number, c: FireCond, alpha: number, size: number) {
    const fires = this.fires;
    x.globalCompositeOperation = 'lighter';
    for (let i = 0; i < fires.length; i++) {
      const f = fires[i];
      const n = Math.sin(now * 8.3 + i * 1.9) * 0.5 + Math.sin(now * 13.1 + i * 3.7) * 0.3 + Math.sin(now * 2.1 + i) * 0.2;
      const big = Math.max(f.h, f.w);
      const R = big * (f.k === 'lamp' ? 2.2 : 2.8) * (1 + 0.07 * n) * (1 - c.wet * 0.15) * size;
      x.globalAlpha = alpha * Math.min(1, c.light * (0.5 + 0.14 * n) * (1 - c.wet * 0.2));
      x.drawImage(pool!, f.x - R, f.y - f.h * 0.45 - R, R * 2, R * 2);
      // the pool spilling over the bowl / wall below
      x.globalAlpha *= 0.55;
      x.drawImage(pool!, f.x - R * 1.3, f.y - R * 0.35, R * 2.6, R * 0.9);
    }
    x.globalCompositeOperation = 'source-over';
    x.globalAlpha = 1;
  }

  /** `now` in seconds; `dt` 0 = still frame (no embers, fixed flame) */
  draw(x: CanvasRenderingContext2D, now: number, dt: number, c: FireCond, alpha = 1) {
    if (alpha <= 0) return;
    const fires = this.fires;
    const gust = c.wind * 0.35 * Math.max(0, Math.sin(now * 0.9) * Math.sin(now * 2.3 + 1));
    // 1) warm light pools on the stone (additive)
    this.pools(x, now, c, alpha, 1);
    // 2) flames
    for (let i = 0; i < fires.length; i++) {
      const f = fires[i];
      const sput = c.wet ? 0.16 * c.wet * Math.max(0, Math.sin(now * 5.3 + i * 2.9) * Math.sin(now * 3.1 + i)) : 0;
      const hk = (1 - 0.22 * c.wet - sput) * (1 + 0.05 * Math.sin(now * 6.1 + i * 1.3));
      const lean = Math.min(0.9, c.wind * (0.45 + 0.25 * Math.sin(now * 1.3 + i)) + gust);
      const fr = dt ? Math.floor(now * 13 + i * 5.3) % FL_N : (i * 5) % FL_N;
      const sw = (f.w * this.cover[0]) / FL_W, sh = (f.h * this.cover[1] * hk) / FL_H;
      x.save();
      x.translate(f.x, f.y + f.h * 0.06);
      x.transform(1, 0, -lean, 1, 0, 0);
      x.scale(i % 2 ? -sw : sw, sh);
      x.globalAlpha = alpha * (c.day ? 0.82 : 1);
      x.drawImage(strip!, fr * FL_W, 0, FL_W, FL_H, -FL_W / 2, -FL_H, FL_W, FL_H);
      if (c.flash > 0.05) { // lightning: a white-hot wash
        x.globalCompositeOperation = 'lighter';
        x.globalAlpha = alpha * c.flash * 0.6;
        x.drawImage(strip!, fr * FL_W, 0, FL_W, FL_H, -FL_W / 2, -FL_H, FL_W, FL_H);
        x.globalCompositeOperation = 'source-over';
      }
      x.restore();
    }
    if (!dt) return;
    // 3) embers (and steam in the rain)
    const lean0 = c.wind * 0.5 + gust;
    for (let i = 0; i < fires.length; i++) {
      const f = fires[i];
      if (f.h < 9) continue;
      this.acc[i] = (this.acc[i] ?? Math.random()) + dt * (f.h / 14) * (1 - c.wet * 0.4);
      while (this.acc[i] > 1 && this.motes.length < this.maxMotes) {
        this.acc[i] -= 1;
        const s = f.h / 30;
        this.motes.push({ x: f.x + (Math.random() - 0.5) * f.w * 0.6, y: f.y - f.h * (0.6 + Math.random() * 0.4), vx: (Math.random() - 0.5) * 14 * s + lean0 * 40 * s, vy: -(25 + Math.random() * 35) * s, life: 0, max: 0.7 + Math.random() * 1.1, r: Math.max(1.2, (1 + Math.random()) * s * 1.4), steam: false });
        if (c.wet && Math.random() < 0.45 * c.wet && f.h > 14) this.motes.push({ x: f.x + (Math.random() - 0.5) * f.w, y: f.y - f.h * 0.5, vx: lean0 * 30 * s, vy: -18 * s, life: 0, max: 1.2 + Math.random(), r: f.w * 0.35, steam: true });
      }
      if (this.acc[i] > 1) this.acc[i] = 1;
    }
    for (const m of this.motes) {
      m.life += dt;
      m.x += (m.vx + Math.sin(m.life * 6 + m.r) * 6) * dt; m.y += m.vy * dt;
      if (m.steam) m.r += dt * 6;
    }
    this.motes = this.motes.filter(m => m.life < m.max);
    for (const m of this.motes) {
      const k = 1 - m.life / m.max;
      if (m.steam) {
        x.globalAlpha = alpha * 0.22 * k;
        x.drawImage(steamSpr!, m.x - m.r, m.y - m.r, m.r * 2, m.r * 2);
      } else {
        x.globalAlpha = alpha * k * (c.day ? 0.6 : 1);
        x.fillStyle = k > 0.6 ? '#ffd27a' : k > 0.3 ? '#ff8a2a' : '#c8401a';
        x.fillRect(m.x - m.r / 2, m.y - m.r / 2, m.r, m.r);
      }
    }
    x.globalAlpha = 1;
  }
}
