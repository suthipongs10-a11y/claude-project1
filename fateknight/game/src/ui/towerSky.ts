/**
 * Living tower sky: animates the framed tower painting on the hub's tower tab (presentation only).
 *
 * Layers inside `.ht-win` (under the floor list and caption):
 *   base   two canvases holding the painting for the current time of day, graded for the season and weather
 *          (per-pixel, sky and tower graded separately through that painting's own sky mask); a new state
 *          fades in over the old one. Night is the original painting (ui-art/bg_tower_exterior.webp); day,
 *          dawn and dusk are the owner's paintings of the same scene (ui-art/bg_tower_<time>.webp, imported by
 *          art/tower_sky.py, which also measures their sun, stars, fires and sky range: tower_sky.json `paint`).
 *          Clear weather shows those three as painted; the other weathers turn their sky into overcast built
 *          from the painted cloud shapes, with the painted sun and stars taken out first. Only the painting of
 *          the current state is kept decoded (the outgoing one stays only as the pixels of the fading canvas)
 *   fx     one canvas redrawn every frame: stars, moon glow (or a bloom on the painted sun), cloud banks and far birds behind the tower
 *          (clipped by the sky mask), then window/brazier flicker, event decorations, mist, near clouds,
 *          birds, rain/snow/petals/leaves/fireflies/lanterns and lightning in front
 *   label  season + weather in Thai, top-right corner
 *
 * Everything is drawn in the painting's own 1600x900 pixel space and mapped with the same `cover` +
 * background-position as the CSS. The loop only runs while the element is on screen, the page is visible
 * and the user has not asked for reduced motion (then a single still frame is drawn).
 */
import meta from '../../public/assets/sky/tower_sky.json';
import { audio } from '../audio/sfx';
import { parseSkyParam, resolveSky, SKY_EVENTS, skyLabel, type Decor, type Season, type SkyOverride, type SkyState, type TimeOfDay, type Weather } from './skySchedule';
import { FireLayer, type FireCond } from './towerFire';
import './sky.css';

const IW = meta.w, IH = meta.h;
type PaintKey = TimeOfDay;
interface FireSpec { x: number; y: number; w: number; h: number; k: string }
/** one painting of the tower and what tower_sky.py measured on it */
interface PaintInfo {
  key: PaintKey; src: string; mask: string; fires: FireSpec[]; stars: [number, number][];
  /** painted sun: centre, core radius, glow radius (none at night: the moon is handled separately) */
  sun?: { x: number; y: number; r: number; R: number };
  /** painted sky brightness range and cloud light/shade colours */
  sky?: { lo: number; hi: number; cloudTop: string; cloudBot: string };
}
const painted = (t: 'day' | 'dawn' | 'dusk'): PaintInfo => {
  const p = meta.paint[t];
  return { key: t, src: p.src, mask: p.mask, fires: p.fires, stars: p.stars as [number, number][], sun: p.sun, sky: p.sky };
};
const PAINTS: Record<PaintKey, PaintInfo> = {
  night: { key: 'night', src: '/ui-art/bg_tower_exterior.webp', mask: 'assets/sky/tower_mask.webp', fires: meta.fires, stars: [] },
  day: painted('day'), dawn: painted('dawn'), dusk: painted('dusk'),
};
const FADE_S = 24; // slow cross-fade when the sky changes while the page is open

type RGB = [number, number, number];
const C = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const rgba = (c: RGB, a: number) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a.toFixed(3)})`;
const mixC = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// ------------------------------------------------------------------ colour grade of the painting
interface Tone { desat?: number; mul?: RGB; gamma?: number; lift?: number; contrast?: number; haze?: [RGB, number] }
/** the sky remapped from its brightness: L → cloud amount and shade, over a vertical gradient.
 *  `painted` (day/dawn/dusk paintings): the painted sun and stars are taken out first and the cloud shapes are
 *  read from the brightness above each row's average; `keep` lets that much of the (de-sunned) painting through */
interface SkyMap { grad: [RGB, RGB, RGB]; lo: RGB; hi: RGB; amt?: number; painted?: boolean; keep?: number }
/** aerial: distant valley and mountains (left half, near the horizon) fade toward this colour */
interface Grade { fg: Tone; sky: Tone | SkyMap; aerial?: [RGB, number]; foliage?: [number, number, number, number] }
/** day/dawn/dusk paintings: what the season does to green foliage (channel multipliers, strength) */
const FOLIAGE: Partial<Record<Season, [number, number, number, number]>> = { autumn: [1.45, 0.92, 0.6, 0.85], winter: [1.02, 0.9, 1.04, 0.7] };

const SEASON_TINT: Record<Season, RGB> = { spring: [1.03, 0.985, 1.01], summer: [0.99, 1.025, 0.98], autumn: [1.06, 0.985, 0.9], winter: [0.96, 1, 1.05] };

/** overcast skies over the day painting; dawn and dusk take the same, dimmed and warmed (see timeTint) */
const OVERCAST: Record<Exclude<Weather, 'clear'>, { fg: Tone; sky: SkyMap; aerial: number }> = {
  cloudy: { fg: { desat: 0.26, mul: [0.87, 0.89, 0.94], gamma: 1.05 }, sky: { grad: [C('#7c8898'), C('#99a4b1'), C('#c4cbd2')], lo: C('#69737f'), hi: C('#e9edf0'), keep: 0.16 }, aerial: 0.15 },
  rain: { fg: { desat: 0.36, mul: [0.74, 0.77, 0.83], gamma: 1.1, haze: [C('#5d6774'), 0.08] }, sky: { grad: [C('#545e6a'), C('#6b7682'), C('#97a1aa')], lo: C('#424a55'), hi: C('#b4bcc4'), keep: 0.06 }, aerial: 0.35 },
  storm: { fg: { desat: 0.42, mul: [0.56, 0.6, 0.7], gamma: 1.18 }, sky: { grad: [C('#262c36'), C('#3a434e'), C('#626c76')], lo: C('#1b2028'), hi: C('#77818c'), keep: 0 }, aerial: 0.3 },
  snow: { fg: { desat: 0.42, mul: [0.97, 0.99, 1.05], lift: 0.03, haze: [C('#dfe6ee'), 0.1] }, sky: { grad: [C('#8e9cad'), C('#b3bfcb'), C('#dce3ea')], lo: C('#8996a6'), hi: C('#f6f8fa'), keep: 0.08 }, aerial: 0.3 },
  fog: { fg: { desat: 0.38, haze: [C('#c4cbd2'), 0.3] }, sky: { grad: [C('#b6bec6'), C('#c4cbd1'), C('#d3d8dd')], lo: C('#aeb6be'), hi: C('#e8ecef'), amt: 0.6, keep: 0.05 }, aerial: 0.55 },
};
/** dawn / dusk version of a daylight overcast colour; `pos` 0 = top of the sky … 1 = horizon */
function timeTint(time: TimeOfDay, c: RGB, pos: number): RGB {
  if (time !== 'dawn' && time !== 'dusk') return c;
  const [dim, tint] = time === 'dawn' ? [0.72, C('#c47e8e')] : [0.58, C('#c0603a')];
  return mixC([c[0] * dim, c[1] * dim, c[2] * dim], tint, 0.1 + 0.36 * pos * pos);
}

function gradeFor(s: SkyState): Grade {
  const W = s.weather;
  let g: Grade;
  if (s.time === 'night') {
    const T: Record<Weather, Grade> = {
      clear: { fg: {}, sky: {} },
      cloudy: { fg: { desat: 0.2, mul: [0.8, 0.83, 0.9], gamma: 1.08 }, sky: { desat: 0.35, mul: [0.6, 0.64, 0.74], gamma: 1.1 } },
      rain: { fg: { desat: 0.3, mul: [0.7, 0.75, 0.84], gamma: 1.1, haze: [C('#1c2433'), 0.08] }, sky: { desat: 0.5, mul: [0.5, 0.55, 0.63], haze: [C('#202a3a'), 0.15] } },
      storm: { fg: { desat: 0.35, mul: [0.6, 0.65, 0.78], gamma: 1.15 }, sky: { desat: 0.45, mul: [0.42, 0.46, 0.6], haze: [C('#1a1f33'), 0.1] } },
      snow: { fg: { desat: 0.45, mul: [0.96, 1, 1.07], gamma: 0.9, lift: 0.03, haze: [C('#9fb0c8'), 0.1] }, sky: { desat: 0.55, mul: [0.8, 0.86, 0.96], haze: [C('#56637a'), 0.18] } },
      fog: { fg: { desat: 0.35, haze: [C('#4a566c'), 0.28] }, sky: { desat: 0.5, haze: [C('#4a566c'), 0.45] } },
    };
    g = T[W];
    if (s.event === 'loykrathong') g = { fg: { mul: [1.08, 0.98, 0.92] }, sky: { mul: [1.02, 0.98, 1.04] } };
  } else if (W === 'clear') {
    g = { fg: {}, sky: {} }; // the owner's painting as painted (season flavour only)
  } else {
    // overcast over a painted base: relative to the painting, the painted sun and stars hidden
    const o = OVERCAST[W], t = s.time;
    const tt = (c: RGB, pos: number) => timeTint(t, c, pos);
    // at dawn and dusk more of the painted colour shows through (the warm band under the cloud)
    const keep = (o.sky.keep ?? 0) * (t === 'day' ? 1 : 2) + (t === 'day' ? 0 : 0.04);
    const sky: SkyMap = { ...o.sky, painted: true, keep, grad: [tt(o.sky.grad[0], 0), tt(o.sky.grad[1], 0.5), tt(o.sky.grad[2], 1)], lo: tt(o.sky.lo, 0.3), hi: tt(o.sky.hi, 0.8) };
    const fg: Tone = { ...o.fg, haze: o.fg.haze ? [tt(o.fg.haze[0], 0.8), o.fg.haze[1]] : undefined };
    g = { fg, sky, aerial: [mixC(sky.grad[2], sky.grad[1], 0.3), o.aerial] };
  }
  // season flavour on top (a copy, so the tables stay untouched)
  const tint = SEASON_TINT[s.season];
  const fold = (t: Tone): Tone => ({ ...t, mul: [(t.mul?.[0] ?? 1) * tint[0], (t.mul?.[1] ?? 1) * tint[1], (t.mul?.[2] ?? 1) * tint[2]], desat: (t.desat ?? 0) + (s.season === 'winter' ? 0.1 : 0) });
  return { fg: fold(g.fg), sky: 'grad' in g.sky ? g.sky : fold(g.sky), aerial: g.aerial, foliage: FOLIAGE[s.season] };
}

function toneLut(t: Tone): [Uint8ClampedArray, Uint8ClampedArray, Uint8ClampedArray] {
  const out: Uint8ClampedArray[] = [];
  for (let c = 0; c < 3; c++) {
    const l = new Uint8ClampedArray(256);
    const mul = t.mul?.[c] ?? 1, gam = t.gamma ?? 1, lift = t.lift ?? 0;
    for (let v = 0; v < 256; v++) {
      let x = Math.pow(v / 255, gam);
      x = lift + (1 - lift) * x;
      if (t.contrast) x = (x - 0.45) * t.contrast + 0.45;
      x *= mul;
      if (t.haze) x += (t.haze[0][c] / 255 - x) * t.haze[1];
      l[v] = x * 255;
    }
    out.push(l);
  }
  return out as [Uint8ClampedArray, Uint8ClampedArray, Uint8ClampedArray];
}

/** grade the painting: `src` RGBA pixels, `mask` RGBA of its sky mask at the same size (w x h; the mask is in alpha) */
function applyGrade(src: Uint8ClampedArray, mask: Uint8ClampedArray, w: number, h: number, g: Grade, info: PaintInfo): ImageData {
  const out = new ImageData(w, h);
  const o = out.data;
  const [fr, fgc, fb] = toneLut(g.fg);
  const fd = g.fg.desat ?? 0;
  const map = 'grad' in g.sky ? g.sky : undefined;
  const st = map ? undefined : toneLut(g.sky as Tone);
  const sd = map ? 0 : (g.sky as Tone).desat ?? 0;
  const k = w / IW;
  const horizon = 700 * k;
  const ae = g.aerial, aeX = 820 * k, aeY = 600 * h / IH;
  // painted overcast: per-row sky average (brightness and colour) with the sun's glow left out, the sun's
  // weight per pixel, and a star test (a pixel much brighter than the pixels 2 px around it)
  const sun = map && info.sun ? { x: info.sun.x * k, y: info.sun.y * k, r0: info.sun.R * 0.3 * k, r1: info.sun.R * 1.05 * k } : undefined;
  const sunW = (x: number, y: number) => (sun ? 1 - smooth(sun.r0, sun.r1, Math.hypot(x - sun.x, y - sun.y)) : 0);
  let rowL: Float32Array | undefined, rowC: Float32Array | undefined;
  if (map) {
    rowL = new Float32Array(h); rowC = new Float32Array(h * 3);
    for (let y = 0; y < h; y++) {
      let n = 0, sl = 0, sr = 0, sg = 0, sb = 0;
      for (let x = 0, i = y * w * 4; x < w; x++, i += 4) {
        if (mask[i + 3] < 128 || sunW(x, y) > 0.02) continue;
        sr += src[i]; sg += src[i + 1]; sb += src[i + 2]; sl += (src[i] * 77 + src[i + 1] * 150 + src[i + 2] * 29) >> 8; n++;
      }
      if (n >= 8) { rowL[y] = sl / n; rowC[y * 3] = sr / n; rowC[y * 3 + 1] = sg / n; rowC[y * 3 + 2] = sb / n; }
      else if (y > 0) { rowL[y] = rowL[y - 1]; rowC.copyWithin(y * 3, y * 3 - 3, y * 3); }
    }
    // rows above the first usable one
    for (let y = h - 2; y >= 0; y--) if (!rowL[y] && rowL[y + 1]) { rowL[y] = rowL[y + 1]; rowC.copyWithin(y * 3, y * 3 + 3, y * 3 + 6); }
  }
  const lum = (i: number) => (src[i] * 77 + src[i + 1] * 150 + src[i + 2] * 29) >> 8;
  const keep = map?.keep ?? 0, amt = map?.amt ?? 1;
  const fol = info.sun ? g.foliage : undefined;
  for (let y = 0; y < h; y++) {
    let row: RGB = [0, 0, 0];
    if (map) {
      const t = Math.min(1, y / horizon);
      row = t < 0.55 ? mixC(map.grad[0], map.grad[1], t / 0.55) : mixC(map.grad[1], map.grad[2], (t - 0.55) / 0.45);
    }
    for (let x = 0, i = y * w * 4; x < w; x++, i += 4) {
      const r = src[i], gg = src[i + 1], b = src[i + 2];
      const L = (r * 77 + gg * 150 + b * 29) >> 8;
      const m = mask[i + 3] / 255;
      let or = 0, og = 0, ob = 0;
      if (m < 1) {
        or = fr[(r + (L - r) * fd) | 0]; og = fgc[(gg + (L - gg) * fd) | 0]; ob = fb[(b + (L - b) * fd) | 0];
        // season on the painted forests and meadows: green pixels turn toward `fol`
        if (fol) {
          const gr = clamp01((gg - Math.max(r, b)) / 36);
          if (gr > 0) { const f = gr * fol[3]; or += (or * fol[0] - or) * f; og += (og * fol[1] - og) * f; ob += (ob * fol[2] - ob) * f; }
        }
        if (ae && x < aeX && y > aeY * 0.9) {
          const ka = ae[1] * Math.min(1, (aeX - x) / (aeX * 0.3)) * Math.max(0, Math.min(1, 1 - (y - aeY) / (h - aeY) * 0.8));
          or += (ae[0][0] - or) * ka; og += (ae[0][1] - og) * ka; ob += (ae[0][2] - ob) * ka;
        }
      }
      if (m > 0) {
        let sr: number, sg: number, sb: number;
        if (map) {
          let pr = r, pg = gg, pb = b, pl = L;
          // a painted star: replace by its surroundings
          if (x > 1 && x < w - 2 && y > 1 && y < h - 2) {
            const nb = (lum(i - 8) + lum(i + 8) + lum(i - w * 8) + lum(i + w * 8)) / 4;
            if (pl > nb + 26) { const f = nb / Math.max(1, pl); pr *= f; pg *= f; pb *= f; pl = nb; }
          }
          // the painted sun and its rays: fade to the row's own sky
          const sw = sunW(x, y);
          if (sw > 0) {
            pl += (rowL![y] - pl) * sw;
            pr += (rowC![y * 3] - pr) * sw; pg += (rowC![y * 3 + 1] - pg) * sw; pb += (rowC![y * 3 + 2] - pb) * sw;
          }
          const dv = pl - rowL![y];
          const c = smooth(2, 55, dv) * amt, sh = smooth(-30, 60, dv);
          const cr = map.lo[0] + (map.hi[0] - map.lo[0]) * sh, cg = map.lo[1] + (map.hi[1] - map.lo[1]) * sh, cb = map.lo[2] + (map.hi[2] - map.lo[2]) * sh;
          sr = row[0] + (cr - row[0]) * c; sg = row[1] + (cg - row[1]) * c; sb = row[2] + (cb - row[2]) * c;
          // a little of the painting's own texture through the overcast, and `keep` of its colour
          const tex = dv * 0.12 * (1 - c);
          sr += tex; sg += tex; sb += tex;
          if (keep) { const pm = (pr + pg + pb) / 3; sr += (pr * 0.6 + pm * 0.4 - sr) * keep; sg += (pg * 0.6 + pm * 0.4 - sg) * keep; sb += (pb * 0.6 + pm * 0.4 - sb) * keep; }
        } else {
          sr = st![0][(r + (L - r) * sd) | 0]; sg = st![1][(gg + (L - gg) * sd) | 0]; sb = st![2][(b + (L - b) * sd) | 0];
        }
        or += (sr - or) * m; og += (sg - og) * m; ob += (sb - ob) * m;
      }
      o[i] = or; o[i + 1] = og; o[i + 2] = ob; o[i + 3] = 255;
    }
  }
  return out;
}

/** the painted flames burn down to glowing embers in the base picture; the animated flames (towerFire.ts)
 *  are drawn over them, so no painted fire is left standing still */
function emberize(out: ImageData, src: Uint8ClampedArray, k: number, fires: FireSpec[], mask?: Uint8ClampedArray) {
  const o = out.data, w = out.width, h = out.height;
  for (const f of fires) {
    const x0 = Math.max(0, Math.floor((f.x - f.w * 0.8) * k)), x1 = Math.min(w - 1, Math.ceil((f.x + f.w * 0.8) * k));
    const y0 = Math.max(0, Math.floor((f.y - f.h * 1.25) * k)), y1 = Math.min(h - 1, Math.ceil((f.y + 1) * k));
    for (let y = y0; y <= y1; y++) {
      for (let x = x0, i = (y * w + x0) * 4; x <= x1; x++, i += 4) {
        const r = src[i], g = src[i + 1], b = src[i + 2];
        // (on the day/dawn/dusk paintings only on the tower side: a warm sky around the flame stays sky)
        if (r > 170 && r - b > 80 && g > 70 && (!mask || mask[i + 3] < 160)) {
          const L = (r + g + b) / 765;
          o[i] = 70 + 90 * L; o[i + 1] = 22 + 30 * L; o[i + 2] = 14;
        }
      }
    }
  }
}

/** CSS-filter fallback when the painting cannot be read back (served from another origin) */
function filterFor(s: SkyState): string {
  if (s.time === 'night') {
    const f: Record<Weather, string> = { clear: 'none', cloudy: 'brightness(.75) saturate(.75)', rain: 'brightness(.65) saturate(.6)', storm: 'brightness(.55) saturate(.6) hue-rotate(10deg)', snow: 'saturate(.5) brightness(.95) contrast(.9)', fog: 'saturate(.6) contrast(.75) brightness(.95)' };
    return f[s.weather];
  }
  // day / dawn / dusk have their own paintings: clear shows them as painted
  const f: Record<Weather, string> = { clear: 'none', cloudy: 'saturate(.7) brightness(.9)', rain: 'saturate(.5) brightness(.74)', storm: 'saturate(.45) brightness(.58)', snow: 'saturate(.5) brightness(1.02) contrast(.9)', fog: 'saturate(.55) contrast(.72) brightness(1.04)' };
  return f[s.weather];
}

// ------------------------------------------------------------------ sprites (drawn once, procedurally)
function canvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h));
  return c;
}
function glowSprite(col: RGB, size = 64, core = 0.15): HTMLCanvasElement {
  const c = canvas(size, size), x = c.getContext('2d')!;
  const g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, rgba(col, 1)); g.addColorStop(core, rgba(col, 0.55)); g.addColorStop(0.5, rgba(col, 0.14)); g.addColorStop(1, rgba(col, 0));
  x.fillStyle = g; x.fillRect(0, 0, size, size);
  return c;
}
// value noise for the cloud shapes (sprites are built once per sky state)
function noise2(seed: number) {
  const hsh = (i: number, j: number) => { let h = (i * 374761393 + j * 668265263 + seed * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const sm = (t: number) => t * t * (3 - 2 * t);
  const vn = (x: number, y: number) => {
    const i = Math.floor(x), j = Math.floor(y), fx = sm(x - i), fy = sm(y - j);
    const a = hsh(i, j), b = hsh(i + 1, j), c = hsh(i, j + 1), d = hsh(i + 1, j + 1);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  };
  return (x: number, y: number) => vn(x, y) * 0.5 + vn(x * 2.03, y * 2.03) * 0.27 + vn(x * 4.1, y * 4.1) * 0.15 + vn(x * 8.3, y * 8.3) * 0.08;
}
type CloudShape = 'cumulus' | 'flat' | 'deck';
/** a painterly cloud: fbm density inside a dome (or a deck hanging from the top), lit from above with
 *  posterised bands and a bright rim on the upper edge, like the clouds painted around the tower */
function cloudSprite(w: number, h: number, top: RGB, bot: RGB, rim: RGB | null, shape: CloudShape = 'cumulus'): HTMLCanvasElement {
  const sc = shape === 'deck' ? 1 / 2 : 1 / 3;
  const cw = Math.ceil(w * sc), ch = Math.ceil(h * sc);
  const c = canvas(cw, ch), x = c.getContext('2d')!;
  const img = x.createImageData(cw, ch), o = img.data;
  const n = noise2(Math.floor(Math.random() * 1e6));
  const ox = Math.random() * 100, oy = Math.random() * 100;
  const fs = shape === 'deck' ? 1 / 120 : 1 / 70; // feature size in painting px
  const base = shape === 'flat' ? 0.7 : 0.78;
  const dens = (u: number, v: number) => {
    let e: number;
    if (shape === 'deck') e = 1.05 - v * 1.25 - Math.abs(u - 0.5) * 0.25;
    else {
      const ex = (u - 0.5) / 0.5, ht = Math.pow(Math.max(0, 1 - ex * ex), 0.75) * (shape === 'flat' ? 0.42 : 0.68);
      e = v < base ? 1 - (base - v) / Math.max(0.02, ht) : 1 - (v - base) / 0.08;
    }
    // the deck tiles horizontally: blend the noise with itself one width to the left
    const nz = shape === 'deck' ? n(u * w * fs + ox, v * h * fs + oy) * (1 - u) + n((u - 1) * w * fs + ox, v * h * fs + oy) * u : n(u * w * fs + ox, v * h * fs + oy);
    return e * 0.85 + (nz - 0.5) * (shape === 'deck' ? 1.9 : 1.5);
  };
  let prev = new Float32Array(cw).map((_, i) => dens(i / cw, -1 / ch));
  for (let j = 0; j < ch; j++) {
    const v = j / ch;
    const row = new Float32Array(cw);
    for (let i = 0; i < cw; i++) {
      const u = i / cw, d = dens(u, v);
      row[i] = d;
      const al = smooth(0.18, 0.34, d);
      if (al <= 0) continue;
      // light: top of the cloud and any bump facing up
      let sh = clamp01((shape === 'deck' ? 0.35 : 0.95 - v / base) + (d - prev[i]) * 3.2 + (n(u * w * fs * 2 + 50, v * h * fs * 2) - 0.5) * 0.5);
      const bands = shape === 'deck' ? 7 : 4;
      sh = Math.round(sh * bands) / bands; // posterised bands
      let col = mixC(bot, top, sh);
      if (rim && prev[i] < 0.24 && d >= 0.24) col = mixC(col, rim, 0.7);
      const k = (j * cw + i) * 4;
      o[k] = col[0]; o[k + 1] = col[1]; o[k + 2] = col[2]; o[k + 3] = al * 255;
    }
    prev = row;
  }
  x.putImageData(img, 0, 0);
  return c;
}
function mistSprite(w: number, h: number, col: RGB): HTMLCanvasElement {
  const c = canvas(w / 4, h / 4), x = c.getContext('2d')!;
  x.scale(0.25, 0.25);
  for (let i = 0; i < 7; i++) {
    const cx = w * rnd(0.2, 0.8), cy = h * rnd(0.4, 0.6), rx = w * rnd(0.18, 0.32), ry = h * rnd(0.25, 0.4);
    x.save(); x.translate(cx, cy); x.scale(1, ry / rx);
    const g = x.createRadialGradient(0, 0, 0, 0, 0, rx);
    g.addColorStop(0, rgba(col, 0.32)); g.addColorStop(1, rgba(col, 0));
    x.fillStyle = g; x.beginPath(); x.arc(0, 0, rx, 0, Math.PI * 2); x.fill(); x.restore();
  }
  return c;
}
function wreathSprite(R: number): HTMLCanvasElement {
  const S = R * 2.9, c = canvas(S, S), x = c.getContext('2d')!;
  const cx = S / 2, cy = S / 2 - R * 0.1;
  const greens = ['#0f3a1e', '#165229', '#1f6b34', '#2a8040'];
  for (let i = 0; i < 70; i++) {
    const a = (i / 70) * Math.PI * 2 + rnd(-0.05, 0.05), rr = R + rnd(-R * 0.16, R * 0.16);
    x.fillStyle = greens[i % 4];
    x.save(); x.translate(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); x.rotate(a + rnd(-1, 1));
    x.beginPath(); x.ellipse(0, 0, R * 0.2, R * 0.09, 0, 0, Math.PI * 2); x.fill(); x.restore();
  }
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + 0.2, rr = R + rnd(-R * 0.1, R * 0.1);
    x.fillStyle = i % 3 ? '#d4232e' : '#f3c64b';
    x.beginPath(); x.arc(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, R * 0.07, 0, Math.PI * 2); x.fill();
  }
  // bow
  x.fillStyle = '#c21a26';
  const by = cy + R * 1.02;
  for (const s of [-1, 1]) { x.beginPath(); x.moveTo(cx, by); x.quadraticCurveTo(cx + s * R * 0.5, by - R * 0.35, cx + s * R * 0.42, by + R * 0.12); x.closePath(); x.fill(); }
  for (const s of [-1, 1]) { x.beginPath(); x.moveTo(cx, by); x.lineTo(cx + s * R * 0.28, by + R * 0.55); x.lineTo(cx + s * R * 0.12, by + R * 0.5); x.closePath(); x.fill(); }
  x.fillStyle = '#ff5a5a'; x.beginPath(); x.arc(cx, by, R * 0.09, 0, Math.PI * 2); x.fill();
  return c;
}
function lanternSprite(): HTMLCanvasElement {
  const c = canvas(40, 52), x = c.getContext('2d')!;
  const g = x.createLinearGradient(0, 6, 0, 46);
  g.addColorStop(0, '#ffcf7a'); g.addColorStop(0.65, '#ff9a3c'); g.addColorStop(1, '#e8602a');
  x.fillStyle = g;
  x.beginPath(); x.moveTo(9, 8); x.quadraticCurveTo(20, 2, 31, 8); x.lineTo(28, 44); x.quadraticCurveTo(20, 47, 12, 44); x.closePath(); x.fill();
  x.fillStyle = '#fff3c8'; x.beginPath(); x.ellipse(20, 41, 6, 3, 0, 0, Math.PI * 2); x.fill();
  return c;
}

const BULB_COLS = ['#ff4848', '#ffd24a', '#56ff86', '#fff0c8', '#5aaeff'];

// ------------------------------------------------------------------ birds
type BirdKind = 'crow' | 'bat' | 'swift';
export interface Bird { x: number; y: number; vx: number; vy: number; s: number; ph: number; rate: number; kind: BirdKind; back: boolean; bob: number }
export function drawBird(x: CanvasRenderingContext2D, b: Bird, col: string) {
  const L = 16 * b.s; // half wingspan, image px
  const f = Math.sin(b.ph);
  const dir = b.vx >= 0 ? 1 : -1;
  x.fillStyle = col;
  x.beginPath();
  if (b.kind === 'bat') {
    const A = f * L * 0.55;
    x.moveTo(0, 0);
    x.lineTo(-L * 0.5, -A * 0.6 - L * 0.1); x.lineTo(-L, -A); x.lineTo(-L * 0.78, -A * 0.5 + L * 0.12);
    x.lineTo(-L * 0.55, -A * 0.45 + L * 0.05); x.lineTo(-L * 0.3, -A * 0.25 + L * 0.16); x.lineTo(0, L * 0.12);
    x.lineTo(L * 0.3, -A * 0.25 + L * 0.16); x.lineTo(L * 0.55, -A * 0.45 + L * 0.05); x.lineTo(L * 0.78, -A * 0.5 + L * 0.12);
    x.lineTo(L, -A); x.lineTo(L * 0.5, -A * 0.6 - L * 0.1); x.closePath();
  } else {
    // seen from the side-ish: an "M" with a curved inner wing, plus a small head toward the flight direction
    const A = f * L * 0.62, sw = b.kind === 'swift' ? 0.5 : 0.42;
    const t = L * 0.11;
    x.moveTo(-L, -A + L * 0.08);
    x.quadraticCurveTo(-L * sw, -A * 0.55 - L * 0.12, 0, -t * 0.4);
    x.quadraticCurveTo(L * sw, -A * 0.55 - L * 0.12, L, -A + L * 0.08);
    x.quadraticCurveTo(L * sw, -A * 0.35 + t, 0, t * 1.3);
    x.quadraticCurveTo(-L * sw, -A * 0.35 + t, -L, -A + L * 0.08);
    x.closePath();
    x.moveTo(dir * L * 0.28, 0); x.ellipse(dir * L * 0.2, t * 0.2, L * 0.13, t * 0.75, 0, 0, Math.PI * 2);
    x.moveTo(-dir * L * 0.12, 0); x.lineTo(-dir * L * 0.42, -t * 0.2); x.lineTo(-dir * L * 0.42, t * 1.2); x.closePath();
  }
  x.fill();
}

// ------------------------------------------------------------------ one weather system (fades in/out as a whole)
interface Cloud { spr: HTMLCanvasElement; x: number; y: number; w: number; h: number; v: number; a: number }
interface P { x: number; y: number; z: number; vx: number; vy: number; ph: number; r: number; c?: number }

class Sky {
  w = 0; // fade weight 0..1
  target = 1;
  clouds: Cloud[] = [];
  front: Cloud[] = [];
  mist: Cloud[] = [];
  deck?: Cloud;
  stars: { x: number; y: number; r: number; ph: number; sp: number }[] = [];
  parts: P[] = [];
  extras: P[] = []; // petals / leaves / fireflies / lanterns
  bolt?: { pts: [number, number][][]; t0: number };
  flashT0 = -99;
  nextBolt = 0;
  wreath?: HTMLCanvasElement;
  bulbs: { x: number; y: number; c: number }[] = [];
  night: boolean;
  wind: number;
  extraKind: 'petal' | 'leaf' | 'firefly' | 'lantern' | null = null;
  constructor(public s: SkyState, private host: TowerSky) {
    const night = this.night = s.time === 'night';
    const W = s.weather;
    this.wind = (s.season === 'autumn' ? 1.6 : 1) * (W === 'storm' ? 1.8 : W === 'rain' ? 1.3 : 1);
    const q = host.quality;
    // ---- cloud banks
    const pal = this.cloudPalette();
    const deckH = { clear: 0, cloudy: 360, rain: 420, storm: 500, snow: 330, fog: 300 }[W];
    if (deckH) {
      const w = IW * 1.5;
      this.deck = { spr: cloudSprite(w, deckH, pal.top, pal.bot, pal.rim, 'deck'), x: -rnd(0, w), y: -30, w, h: deckH, v: rnd(5, 8) * this.wind, a: Math.min(1, pal.a + 0.05) };
    }
    // over a painted clear sky (day/dawn/dusk) a few banks in the painted clouds' own colours and shapes
    // (streaks at dawn and dusk) drift among the painted ones; under overcast the full set
    const paintedClear = !night && W === 'clear';
    const nBack = paintedClear ? (s.time === 'day' ? 3 : 4) : { clear: 4, cloudy: 8, rain: 9, storm: 10, snow: 7, fog: 5 }[W];
    const shape: CloudShape = paintedClear && s.time !== 'day' ? 'flat' : 'cumulus';
    for (let i = 0; i < nBack; i++) {
      const w = paintedClear ? rnd(300, 560) : rnd(380, 720), h = w * (shape === 'flat' ? rnd(0.16, 0.22) : rnd(0.32, 0.42));
      const y = rnd(-h * 0.35, W === 'clear' ? 330 : 470);
      this.clouds.push({ spr: cloudSprite(w, h, pal.top, pal.bot, pal.rim, shape), x: rnd(-w, IW), y, w, h, v: rnd(5, 12) * this.wind, a: pal.a * rnd(0.7, 1) });
    }
    // thin scud drifting across the top of the picture, in front of the spire
    const nFront = { clear: 0, cloudy: 3, rain: 3, storm: 4, snow: 2, fog: 2 }[W];
    for (let i = 0; i < nFront; i++) {
      const w = rnd(500, 900), h = w * rnd(0.2, 0.26);
      this.front.push({ spr: cloudSprite(w, h, pal.top, pal.bot, null, 'flat'), x: rnd(-w, IW), y: rnd(-h * 0.55, 60), w, h, v: rnd(16, 28) * this.wind, a: (night ? 1 : 0.6) * pal.fa * rnd(0.6, 1) });
    }
    const mc = night ? C('#8090b0') : s.time === 'day' ? C('#e6ecf2') : C('#e8c4b0');
    for (let i = 0; i < 4; i++) {
      const w = rnd(700, 1100), h = w * 0.2;
      this.mist.push({ spr: mistSprite(w, h, mc), x: rnd(-w, IW), y: rnd(560, 820), w, h, v: rnd(6, 14) * this.wind * (i % 2 ? 1 : -1), a: 1 });
    }
    // ---- stars where the sky is open and dark
    if (!night && W === 'clear') {
      // the painted stars (dawn, dusk) twinkle in place
      for (const [x, y] of host.paintInfo(s).stars) this.stars.push({ x, y, r: rnd(1.4, 2.4), ph: rnd(0, 6.3), sp: rnd(0.5, 1.6) });
    } else if (night && (W === 'clear' || W === 'cloudy' || W === 'snow')) {
      const n = (W === 'clear' ? 90 : W === 'cloudy' ? 30 : 20);
      for (let tries = 0; this.stars.length < n && tries < 4000; tries++) {
        const x = rnd(0, IW), y = rnd(0, 640);
        if (host.skyAt(x, y) > 0.95 && host.lumAt(x, y) < 60) this.stars.push({ x, y, r: rnd(1.6, 3.6), ph: rnd(0, 6.3), sp: rnd(0.6, 2.2) });
      }
    }
    // ---- precipitation
    const xmas = s.event === 'christmas';
    const nP = W === 'rain' ? 120 : W === 'storm' ? 170 : W === 'snow' ? (xmas ? 90 : 140) : 0;
    for (let i = 0; i < Math.round(nP * q); i++) this.parts.push(this.spawnP(true));
    // ---- season extras
    if (s.event === 'loykrathong' || host.decorOf(s).includes('lanterns')) this.extraKind = 'lantern';
    else if (s.season === 'spring' && W !== 'storm' && W !== 'rain') this.extraKind = 'petal';
    else if (s.season === 'autumn' && W !== 'storm') this.extraKind = 'leaf';
    else if (s.season === 'summer' && night && (W === 'clear' || W === 'cloudy')) this.extraKind = 'firefly';
    const nE = { petal: 22, leaf: 20, firefly: 26, lantern: 42 }[this.extraKind ?? 'petal'];
    if (this.extraKind) for (let i = 0; i < Math.round(nE * q); i++) this.extras.push(this.spawnE(true));
    // ---- event decor
    const decor = host.decorOf(s);
    if (decor.includes('wreath')) this.wreath = wreathSprite(40);
    if (decor.includes('lights')) {
      const strands: [[number, number], [number, number], number][] = [
        ...meta.ledges.map(l => [l[0], l[1], 14] as [[number, number], [number, number], number]),
        [[1150, 545], [1384, 545], 46], // swag over the gate
        [[985, 256], [1060, 146], 22], [[1060, 146], [1160, 90], 20], [[1360, 74], [1455, 130], 20], [[1455, 130], [1572, 168], 22],
        [[1040, 420], [1150, 420], 18], [[1384, 420], [1490, 420], 18],
      ];
      let k = 0;
      for (const [a, b, sag] of strands) {
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(3, Math.round(len / 24));
        for (let i = 0; i <= n; i++) {
          const t = i / n;
          this.bulbs.push({ x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t + Math.sin(Math.PI * t) * sag, c: k++ % 5 });
        }
      }
    }
    this.nextBolt = performance.now() / 1000 + rnd(2, 3.5); // first strike soon after the storm shows, then every 9–24 s
  }

  cloudPalette(): { top: RGB; bot: RGB; rim: RGB | null; a: number; fa: number } {
    const { time, weather: W } = this.s;
    if (time === 'night') {
      if (W === 'storm') return { top: C('#3a4258'), bot: C('#11141f'), rim: C('#7b88b0'), a: 0.95, fa: 0.5 };
      if (W === 'rain') return { top: C('#3c4760'), bot: C('#151b2a'), rim: null, a: 0.9, fa: 0.42 };
      if (W === 'cloudy') return { top: C('#4a5a7e'), bot: C('#121a2e'), rim: C('#9fb6e0'), a: 0.9, fa: 0.36 };
      if (W === 'snow') return { top: C('#7d8aa4'), bot: C('#323c52'), rim: null, a: 0.75, fa: 0.3 };
      if (W === 'fog') return { top: C('#56627c'), bot: C('#2a3348'), rim: null, a: 0.6, fa: 0.3 };
      return { top: C('#5f78ad'), bot: C('#16203c'), rim: C('#b9cdf5'), a: 0.75, fa: 0.22 };
    }
    if (W === 'clear') {
      // the painted clouds' colours (tower_sky.json paint.<time>.sky)
      if (time === 'day') return { top: C('#f6f8fc'), bot: C('#a8bedc'), rim: null, a: 0.8, fa: 0.25 };
      const sk = this.host.paintInfo(this.s).sky!;
      return { top: C(sk.cloudTop), bot: C(sk.cloudBot), rim: time === 'dusk' ? C('#ffb060') : C('#ffc8b0'), a: 0.6, fa: 0.25 };
    }
    // overcast: daylight colours, dimmed and warmed at dawn and dusk like the graded sky
    const p: Record<Exclude<Weather, 'clear'>, [string, string, number, number]> = {
      storm: ['#5e6874', '#1d232b', 0.95, 0.5], rain: ['#8a949e', '#454d57', 0.9, 0.42], cloudy: ['#eef1f4', '#7d8894', 0.9, 0.35],
      snow: ['#f4f7fa', '#a3aebb', 0.8, 0.3], fog: ['#eef1f3', '#b5bdc5', 0.6, 0.3],
    };
    const [top, bot, a, fa] = p[W];
    return { top: timeTint(time, C(top), 0.6), bot: timeTint(time, C(bot), 0.3), rim: null, a, fa };
  }

  spawnP(anywhere: boolean): P {
    const W = this.s.weather;
    const z = rnd(0.35, 1);
    if (W === 'snow') {
      const slow = this.s.event === 'christmas' ? 0.7 : 1;
      return { x: rnd(-100, IW + 100), y: anywhere ? rnd(-20, IH) : rnd(-60, -10), z, vx: rnd(-10, 10) + 14 * this.wind, vy: (40 + 70 * z) * slow, ph: rnd(0, 6.3), r: 3.5 + 8 * z };
    }
    const storm = W === 'storm';
    return { x: rnd(-200, IW + 100), y: anywhere ? rnd(-80, IH) : rnd(-160, -40), z, vx: (storm ? 260 : 130) * z, vy: (storm ? 1500 : 1150) * (0.6 + 0.4 * z), ph: 0, r: (storm ? 70 : 52) * (0.5 + 0.5 * z) };
  }
  spawnE(anywhere: boolean): P {
    const k = this.extraKind, z = rnd(0.35, 1);
    if (k === 'firefly') return { x: rnd(0, IW), y: rnd(520, 880), z, vx: rnd(-14, 14), vy: rnd(-8, 8), ph: rnd(0, 6.3), r: 10 + 14 * z };
    if (k === 'lantern') return { x: rnd(80, IW - 80), y: anywhere ? rnd(80, IH + 60) : IH + rnd(20, 120), z, vx: rnd(-6, 10), vy: -(14 + 26 * z), ph: rnd(0, 6.3), r: 7 + 16 * z };
    const leaf = k === 'leaf';
    return { x: anywhere ? rnd(-40, IW) : rnd(-160, -20), y: anywhere ? rnd(-20, IH) : rnd(-40, IH * 0.7), z, vx: (leaf ? 90 : 50) * this.wind * (0.5 + z), vy: (leaf ? 55 : 35) * (0.5 + z), ph: rnd(0, 6.3), r: (leaf ? 7 : 5) + (leaf ? 7 : 5) * z, c: Math.floor(rnd(0, 4)) };
  }

  update(dt: number, now: number) {
    const W = this.s.weather;
    for (const c of this.clouds) { c.x += c.v * dt; if (c.x > IW + 20) { c.x = -c.w - rnd(0, 300); c.y = Math.max(-c.h * 0.35, c.y + rnd(-40, 40)); } }
    for (const c of this.front) { c.x += c.v * dt; if (c.x > IW + 20) c.x = -c.w - rnd(0, 400); }
    if (this.deck) { this.deck.x += this.deck.v * dt; if (this.deck.x > 0) this.deck.x -= this.deck.w; }
    for (const c of this.mist) { c.x += c.v * dt; if (c.v > 0 && c.x > IW + 20) c.x = -c.w; if (c.v < 0 && c.x < -c.w - 20) c.x = IW; }
    for (const p of this.parts) {
      if (W === 'snow') { p.ph += dt * (0.8 + p.z); p.x += (p.vx + Math.sin(p.ph) * 22 * p.z) * dt; p.y += p.vy * dt; }
      else { p.x += p.vx * dt; p.y += p.vy * dt; }
      if (p.y > IH + 40 || p.x > IW + 140) Object.assign(p, this.spawnP(false));
    }
    const k = this.extraKind;
    for (const p of this.extras) {
      p.ph += dt;
      if (k === 'firefly') {
        p.vx += rnd(-20, 20) * dt; p.vy += rnd(-20, 20) * dt; p.vx *= 0.99; p.vy *= 0.99;
        p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.y < 480 || p.y > 900 || p.x < -20 || p.x > IW + 20) Object.assign(p, this.spawnE(true));
      } else if (k === 'lantern') {
        p.x += (p.vx + Math.sin(p.ph * 0.5) * 6) * dt; p.y += p.vy * dt;
        if (p.y < -60) Object.assign(p, this.spawnE(false));
      } else {
        const gust = 1 + 0.6 * Math.sin(now * 0.35 + p.z * 3);
        p.x += p.vx * gust * dt + Math.sin(p.ph * 1.7) * 30 * dt; p.y += p.vy * dt + Math.cos(p.ph * 2.1) * 25 * dt;
        if (p.x > IW + 40 || p.y > IH + 40) Object.assign(p, this.spawnE(false));
      }
    }
    // lightning: soft, at most one strike every ~9–24 s (no strobing)
    if (W === 'storm' && this.host.animating && now > this.nextBolt) {
      this.nextBolt = now + rnd(9, 24);
      this.flashT0 = now;
      const x0 = rnd(520, 940); // between the floor list and the tower
      const main: [number, number][] = [[x0, -10]];
      let x = x0, y = -10;
      const end = rnd(330, 600);
      while (y < end) { y += rnd(26, 48); x += rnd(-34, 34); main.push([x, y]); }
      const branches = [main];
      const bi = 2 + Math.floor(rnd(0, main.length - 3));
      if (main[bi]) { let [bx, by] = main[bi]; const br: [number, number][] = [[bx, by]]; const d = rnd(-1, 1) > 0 ? 1 : -1; for (let i = 0; i < 5; i++) { bx += d * rnd(14, 34); by += rnd(18, 34); br.push([bx, by]); } branches.push(br); }
      this.bolt = { pts: branches, t0: now };
      if (this.w > 0.5) audio.play('sm_thunder', rnd(0.7, 2.2), 0.32);
    }
  }

  /** lightning brightness envelope 0..1: two soft pulses, the second smaller */
  flash(now: number): number {
    const t = now - this.flashT0;
    if (t < 0 || t > 1.6) return 0;
    const pulse = (t0: number, a: number) => { const u = t - t0; return u < 0 ? 0 : u < 0.07 ? a * (u / 0.07) : a * Math.exp(-(u - 0.07) / 0.28); };
    return Math.min(1, pulse(0, 1) + pulse(0.22, 0.55));
  }

  drawBack(x: CanvasRenderingContext2D, now: number, a: number) {
    const s = this.s, W = s.weather, h = this.host;
    if (a <= 0) return;
    x.globalAlpha = a;
    // stars
    if (this.stars.length) {
      x.globalCompositeOperation = 'lighter';
      for (const st of this.stars) {
        const tw = 0.45 + 0.55 * Math.max(0, Math.sin(now * st.sp + st.ph));
        x.globalAlpha = a * tw * 0.9;
        x.drawImage(h.starSpr, st.x - st.r * 3, st.y - st.r * 3, st.r * 6, st.r * 6);
      }
      x.globalCompositeOperation = 'source-over';
    }
    // moon / sun glow, veiled by the clouds passing in front of it
    const m = meta.moon;
    const veil = this.veil();
    const breathe = 0.78 + 0.22 * Math.sin(now * (Math.PI * 2 / 9));
    x.globalCompositeOperation = 'lighter';
    if (s.time === 'night' && W !== 'storm' && W !== 'rain') {
      const full = h.decorOf(s).includes('fullmoon') ? 1.35 : 1;
      x.globalAlpha = a * (W === 'clear' ? 0.55 : 0.35) * breathe * (1 - 0.75 * veil) * full;
      const R = m.r * 5.5 * full;
      x.drawImage(h.moonSpr, m.x - R, m.y - R, R * 2, R * 2);
    } else if (s.time !== 'night' && (W === 'clear' || W === 'cloudy' || W === 'snow')) {
      // the sun is painted: clear skies only breathe a soft bloom on it; under cloud (where the grade has
      // painted the sun out) a diffuse brightness shows where it is, dimmed further by passing banks
      const sun = h.paintInfo(s).sun!;
      const spr = s.time === 'day' ? h.sunSpr : h.duskSpr;
      const R = sun.R * (W === 'clear' ? 0.8 : 1.1);
      x.globalAlpha = a * (W === 'clear' ? 0.16 + 0.08 * breathe : 0.22 * (1 - 0.7 * veil));
      x.drawImage(spr, sun.x - R, sun.y - R, R * 2, R * 2);
    }
    x.globalCompositeOperation = 'source-over';
    // the overcast deck, then cloud banks behind the tower
    if (this.deck) { const d = this.deck; x.globalAlpha = a * d.a; x.drawImage(d.spr, d.x, d.y, d.w, d.h); x.drawImage(d.spr, d.x + d.w, d.y, d.w, d.h); }
    for (const c of this.clouds) { x.globalAlpha = a * c.a; x.drawImage(c.spr, c.x, c.y, c.w, c.h); }
    // far lanterns behind the tower
    if (this.extraKind === 'lantern') this.drawLanterns(x, a, true);
    // lightning (sky only, so the tower stands out black against it)
    const f = this.flash(now);
    if (f > 0) {
      x.globalCompositeOperation = 'lighter';
      x.globalAlpha = a * f * 0.42;
      x.fillStyle = '#9fb4ff';
      x.fillRect(0, 0, IW, IH);
      if (this.bolt && now - this.bolt.t0 < 0.45) {
        x.globalAlpha = a * Math.min(1, f * 1.4);
        x.lineJoin = 'round';
        for (const [lw, col] of [[16, 'rgba(150,170,255,.35)'], [5, 'rgba(220,230,255,.9)'], [2, '#ffffff']] as const) {
          x.strokeStyle = col; x.lineWidth = lw;
          for (const br of this.bolt.pts) { x.beginPath(); br.forEach(([px, py], i) => (i ? x.lineTo(px, py) : x.moveTo(px, py))); x.stroke(); }
        }
      }
      x.globalCompositeOperation = 'source-over';
    }
    x.globalAlpha = 1;
  }

  veil(): number {
    const sun = this.host.paintInfo(this.s).sun;
    const m = sun ? { x: sun.x, y: sun.y, r: Math.max(30, sun.r * 3) } : meta.moon;
    let v = 0;
    for (const c of [...this.clouds, ...this.front, ...(this.deck ? [this.deck, { ...this.deck, x: this.deck.x + this.deck.w }] : [])]) {
      const cx0 = c.x + c.w * 0.15, cx1 = c.x + c.w * 0.85, cy0 = c.y + c.h * 0.25, cy1 = c.y + c.h * 0.7;
      const ox = Math.max(0, Math.min(cx1, m.x + m.r) - Math.max(cx0, m.x - m.r));
      const oy = Math.max(0, Math.min(cy1, m.y + m.r) - Math.max(cy0, m.y - m.r));
      v += (ox * oy) / (4 * m.r * m.r) * c.a;
    }
    return clamp01(v);
  }

  drawFront(x: CanvasRenderingContext2D, now: number, a: number, dt: number) {
    if (a <= 0) return;
    const s = this.s, W = s.weather, h = this.host, night = this.night;
    // window flicker: three cached groups, each flickering as one (fires: towerFire.ts)
    x.globalCompositeOperation = 'lighter';
    const li = (night ? 1 : s.time === 'day' ? 0.25 : 0.6) * (W === 'fog' ? 0.8 : 1);
    const groups = h.windowLayers();
    x.save(); x.setTransform(1, 0, 0, 1, 0, 0);
    groups.forEach((g, i) => {
      const n = Math.sin(now * 2.3 + i * 2.1) * 0.5 + Math.sin(now * 3.9 + i * 1.3) * 0.3 + Math.sin(now * 0.7 + i) * 0.2;
      x.globalAlpha = a * li * (1 + 0.38 * n);
      x.drawImage(g, 0, 0);
    });
    x.restore();
    x.globalCompositeOperation = 'source-over';
    // event decorations on the tower
    if (this.wreath) { x.globalAlpha = a; const g = meta.gate, S = this.wreath.width; x.drawImage(this.wreath, g.x - S / 2, g.y - S / 2 + 18, S, S); }
    if (this.bulbs.length) {
      x.globalCompositeOperation = 'lighter';
      for (let i = 0; i < this.bulbs.length; i++) {
        const b = this.bulbs[i];
        const tw = 0.55 + 0.45 * Math.sin(now * 1.6 - i * 0.9);
        x.globalAlpha = a * (night ? 0.95 : 0.75) * tw;
        x.drawImage(h.bulbSpr[b.c], b.x - 22, b.y - 22, 44, 44);
      }
      x.globalCompositeOperation = 'source-over';
      // the bulbs themselves, so they read in daylight too
      for (let i = 0; i < this.bulbs.length; i++) {
        const b = this.bulbs[i];
        x.globalAlpha = a * (0.65 + 0.35 * Math.sin(now * 1.6 - i * 0.9));
        x.fillStyle = BULB_COLS[b.c];
        x.fillRect(b.x - 3.5, b.y - 3.5, 7, 7);
      }
    }
    // mist: always in fog, often in rain, now and then on other nights
    const mistA = W === 'fog' ? 0.95 : W === 'rain' || W === 'storm' ? 0.45 : W === 'snow' ? 0.4 : 0.3 * clamp01(Math.sin(now * (Math.PI * 2 / 140)) * 1.4);
    if (mistA > 0.01) for (const c of this.mist) { x.globalAlpha = a * mistA; x.drawImage(c.spr, c.x, c.y, c.w, c.h); }
    // near clouds / scud drifting in front of the tower
    for (const c of this.front) { x.globalAlpha = a * c.a; x.drawImage(c.spr, c.x, c.y, c.w, c.h); }
    // season extras
    const k = this.extraKind;
    if (k === 'lantern') this.drawLanterns(x, a, false);
    else if (k === 'firefly') {
      x.globalCompositeOperation = 'lighter';
      for (const p of this.extras) {
        x.globalAlpha = a * clamp01(Math.sin(p.ph * 1.3 + p.z * 9) * 1.4) * 0.9;
        x.drawImage(h.flySpr, p.x - p.r * 1.3, p.y - p.r * 1.3, p.r * 2.6, p.r * 2.6);
      }
      x.globalCompositeOperation = 'source-over';
    } else if (k) {
      const cols = k === 'leaf' ? ['#c4561e', '#e08a2a', '#9a3a1a', '#d9b03a'] : ['#ffc6d9', '#ffb0c8', '#fff0f4', '#f7a1bd'];
      const dim = night ? 0.62 : 1;
      for (const p of this.extras) {
        x.globalAlpha = a * 0.9 * dim;
        x.fillStyle = cols[p.c ?? 0];
        x.save(); x.translate(p.x, p.y); x.rotate(p.ph * (k === 'leaf' ? 2.4 : 1.6)); x.scale(1, 0.35 + 0.65 * Math.abs(Math.sin(p.ph * 2.2)));
        x.beginPath();
        if (k === 'leaf') { x.moveTo(-p.r, 0); x.quadraticCurveTo(0, -p.r * 0.75, p.r, 0); x.quadraticCurveTo(0, p.r * 0.75, -p.r, 0); }
        else x.ellipse(0, 0, p.r, p.r * 0.62, 0, 0, Math.PI * 2);
        x.fill(); x.restore();
      }
    }
    // precipitation
    if (this.parts.length) {
      if (W === 'snow') {
        for (const p of this.parts) { x.globalAlpha = a * (0.45 + 0.5 * p.z); x.drawImage(h.flakeSpr, p.x - p.r, p.y - p.r, p.r * 2, p.r * 2); }
      } else {
        x.globalAlpha = a * (night ? 0.42 : 0.5);
        x.strokeStyle = night ? '#a9bde0' : '#dfe7f0';
        x.lineWidth = 2.6;
        x.beginPath();
        for (const p of this.parts) { const k2 = p.r / Math.hypot(p.vx, p.vy); x.moveTo(p.x, p.y); x.lineTo(p.x - p.vx * k2, p.y - p.vy * k2); }
        x.stroke();
      }
    }
    // the strike also catches the tower's edges a little
    const f = this.flash(now);
    if (f > 0) { x.globalCompositeOperation = 'lighter'; x.globalAlpha = a * f * 0.1; x.fillStyle = '#c8d4ff'; x.fillRect(0, 0, IW, IH); x.globalCompositeOperation = 'source-over'; }
    // storm/fog wash so the whole picture sits in the weather
    if (W === 'fog') { x.globalAlpha = a * (night ? 0.16 : 0.1); x.fillStyle = night ? '#6c7890' : '#e3e8ec'; x.fillRect(0, 0, IW, IH); }
    x.globalAlpha = 1;
    void dt;
  }

  drawLanterns(x: CanvasRenderingContext2D, a: number, far: boolean) {
    const h = this.host;
    for (const p of this.extras) {
      if ((p.z < 0.6) !== far) continue;
      const fl = 0.85 + 0.15 * Math.sin(p.ph * 7 + p.z * 11);
      x.globalCompositeOperation = 'lighter';
      x.globalAlpha = a * 0.75 * fl;
      x.drawImage(h.fireSpr, p.x - p.r * 2.6, p.y - p.r * 2.4, p.r * 5.2, p.r * 5.2);
      x.globalCompositeOperation = 'source-over';
      x.globalAlpha = a * (0.75 + 0.25 * p.z);
      x.drawImage(h.lanternSpr, p.x - p.r * 0.75, p.y - p.r, p.r * 1.5, p.r * 1.95);
    }
  }
}

// ------------------------------------------------------------------ the widget
interface Asset {
  info: PaintInfo; loading: Promise<Asset>; img: HTMLImageElement; mask: HTMLImageElement;
  /** painting and mask pixels at the grade size; unreadable: served from another origin (CSS filter fallback) */
  scaled?: { w: number; paint: Uint8ClampedArray; mask: Uint8ClampedArray }; unreadable?: boolean;
}
export class TowerSky {
  readonly el: HTMLDivElement;
  private bases: HTMLCanvasElement[];
  private fx: HTMLCanvasElement;
  private back: HTMLCanvasElement;
  private label: HTMLDivElement;
  /** decoded paintings by time of day: only the one on show (and one still loading) is kept */
  private assets = new Map<PaintKey, Asset>();
  private shown?: PaintKey; // painting on the front base canvas
  private ready = false;
  private override?: SkyOverride;
  state?: SkyState;
  private systems: Sky[] = [];
  private birds: Bird[] = [];
  private nextFlock = 0;
  private raf = 0;
  private last = 0;
  private checkT = 0;
  private view = { s: 1, ox: 0, oy: 0, w: 0, h: 0, dpr: 1 };
  private front = 0;
  readonly reduced: boolean;
  readonly quality: number;
  private frameCap: number;
  animating = false;
  // shared sprites
  starSpr = glowSprite(C('#dfe8ff'), 24, 0.12);
  moonSpr = glowSprite(C('#a9c4ff'), 128, 0.08);
  sunSpr = glowSprite(C('#fff6dc'), 128, 0.1);
  duskSpr = glowSprite(C('#ffb070'), 128, 0.1);
  fireSpr = glowSprite(C('#ff9a3a'), 64, 0.12);
  winSpr = glowSprite(C('#ffc860'), 48, 0.18);
  flySpr = glowSprite(C('#d9ff7a'), 32, 0.1);
  flakeSpr = glowSprite(C('#ffffff'), 24, 0.35);
  bulbSpr = BULB_COLS.map(c => glowSprite(C(c), 32, 0.16));
  lanternSpr = lanternSprite();
  private winLayers?: HTMLCanvasElement[];
  private frameNo = 0;
  /** window glows pre-drawn at fx resolution in three groups (rebuilt on resize) */
  windowLayers(): HTMLCanvasElement[] {
    if (this.winLayers) return this.winLayers;
    const v = this.view;
    this.winLayers = [0, 1, 2].map(g => {
      const c = canvas(this.fx.width, this.fx.height), x = c.getContext('2d')!;
      x.setTransform(v.s * v.dpr, 0, 0, v.s * v.dpr, v.ox * v.dpr, v.oy * v.dpr);
      x.globalCompositeOperation = 'lighter';
      x.globalAlpha = 0.26;
      meta.lights.forEach((l, i) => { if (l.k === 'win' && i % 3 === g) { const R = l.r * 2.4; x.drawImage(this.winSpr, l.x - R, l.y - R, R * 2, R * 2); } });
      return c;
    });
    return this.winLayers;
  }
  /** frame-time samples (ms) for the perf check: __app.debugSky({}) then towerSky.frameStats() */
  private ft: number[] = [];

  constructor() {
    this.el = document.createElement('div');
    this.el.className = 'sky';
    this.bases = [0, 1].map(i => { const c = document.createElement('canvas'); c.className = 'sky-base'; c.style.zIndex = String(i); return c; });
    this.fx = document.createElement('canvas'); this.fx.className = 'sky-fx';
    this.back = document.createElement('canvas');
    this.label = document.createElement('div'); this.label.className = 'sky-label';
    this.el.append(...this.bases, this.fx, this.label);
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const coarse = matchMedia('(pointer: coarse)').matches;
    this.quality = coarse ? 0.6 : 1;
    this.frameCap = 1000 / (coarse ? 25 : 31); // an ambient sky needs no more than ~30 fps
    this.fires = new FireLayer(meta.fires, Math.round(60 * this.quality));
    // ?sky=winter-snow-night: tester builds only (docs/TESTER_TH.md)
    this.override = __TESTER__ ? parseSkyParam(new URL(location.href).searchParams.get('sky')) : undefined;
    new ResizeObserver(() => this.layout()).observe(this.el);
    document.addEventListener('visibilitychange', () => this.kick());
    // reduced motion has no loop: still follow the twice-a-day schedule
    if (this.reduced) setInterval(() => { if (this.el.isConnected && !document.hidden) this.refresh(2); }, 60e3);
    // the label needs no art: show it at once (and even if the art never loads)
    const st0 = resolveSky(Date.now(), this.override);
    this.label.textContent = skyLabel(st0);
    this.label.dataset.event = st0.event ?? '';
    // sky.css shows this time of day's painting as the window's CSS backdrop until the canvas has drawn
    this.el.dataset.time = st0.time;
    this.load();
  }

  decorOf(s: SkyState): Decor[] {
    return s.event ? (SKY_EVENTS_DECOR[s.event] ?? []) : [];
  }

  /** the persistent sky element, moved into the freshly rendered `.ht-win` on every render */
  mount(): HTMLElement {
    requestAnimationFrame(() => { this.layout(); this.kick(); });
    return this.el;
  }

  /** preview: __app.debugSky({ season: 'winter', weather: 'snow', time: 'night', event: 'christmas' }); null = back to the calendar */
  debug(o: SkyOverride | null) {
    this.override = o ?? undefined;
    this.refresh(0);
  }

  /** the sky right now (calendar + any debug override), without waiting for the painting: the camp follows the same clock */
  current(): SkyState { return resolveSky(Date.now(), this.override); }

  frameStats() {
    const a = [...this.ft].sort((x, y) => x - y);
    return { n: a.length, avg: a.reduce((x, y) => x + y, 0) / (a.length || 1), p95: a[Math.floor(a.length * 0.95)] ?? 0, systems: this.systems.length };
  }

  paintInfo(s: SkyState): PaintInfo { return PAINTS[s.time]; }

  /** decode a painting and its sky mask (once; a failed load is forgotten so it can be retried) */
  private asset(key: PaintKey): Promise<Asset> {
    const have = this.assets.get(key);
    if (have) return have.loading;
    const img = (src: string) => new Promise<HTMLImageElement>((ok, bad) => { const i = new Image(); i.decoding = 'async'; i.onload = () => ok(i); i.onerror = bad; i.src = src; });
    const a = { info: PAINTS[key] } as Asset;
    a.loading = Promise.all([img(a.info.src), img(a.info.mask)]).then(([p, m]) => { a.img = p; a.mask = m; return a; });
    a.loading.catch(() => { if (this.assets.get(key) === a) this.assets.delete(key); });
    this.assets.set(key, a);
    return a.loading;
  }

  private async load() {
    try { await this.asset(resolveSky(Date.now(), this.override).time); } catch (e) { console.warn('tower sky: art failed to load', e); return; /* no art: the plain painting stays */ }
    this.ready = true;
    this.layout();
    this.refresh(0);
    this.kick();
  }

  /** the sky mask / painting brightness of the painting on show, at a painting pixel (night stars use these) */
  skyAt(x: number, y: number): number { return this.sample(x, y, 'mask'); }
  lumAt(x: number, y: number): number { return this.sample(x, y, 'paint'); }
  private sample(x: number, y: number, what: 'mask' | 'paint'): number {
    const sc = this.shown ? this.assets.get(this.shown)?.scaled : undefined;
    const px = sc?.[what];
    if (!sc || !px) return 0;
    const k = sc.w / IW, h = Math.round(sc.w * IH / IW);
    const i = ((Math.min(h - 1, Math.max(0, (y * k) | 0)) * sc.w) + Math.min(sc.w - 1, Math.max(0, (x * k) | 0))) * 4;
    return what === 'mask' ? px[i + 3] / 255 : (px[i] + px[i + 1] + px[i + 2]) / 3;
  }

  /** re-evaluate the schedule; fade (seconds) when the state changed while showing */
  private refresh(fade: number) {
    const st = resolveSky(Date.now(), this.override);
    this.label.textContent = skyLabel(st);
    this.label.dataset.event = st.event ?? '';
    if (!this.ready) return;
    if (this.state && st.slot === this.state.slot && JSON.stringify(st) === JSON.stringify(this.state)) return;
    // a new time of day needs its painting first: keep showing the current one until it has loaded
    const want = this.assets.get(st.time);
    if (!want?.img) {
      if (this.waiting !== st.time) {
        this.waiting = st.time;
        this.asset(st.time).then(() => { this.waiting = undefined; this.refresh(fade); }, e => { this.waiting = undefined; console.warn('tower sky: art failed to load', e); });
      }
      return;
    }
    this.state = st;
    this.label.textContent = skyLabel(st);
    this.label.dataset.event = st.event ?? '';
    this.el.dataset.weather = st.weather; this.el.dataset.time = st.time; this.el.dataset.season = st.season;
    // base painting
    const next = this.bases[1 - this.front], prev = this.bases[this.front];
    try { this.paintBase(next, st); } catch (e) { console.warn('tower sky: regrade failed', e); want.unreadable = true; want.scaled = undefined; this.paintBase(next, st); }
    this.shown = st.time;
    // the outgoing picture is already on the other canvas: nothing else needs its decoded pixels
    for (const k of [...this.assets.keys()]) if (k !== this.shown && k !== this.waiting) this.assets.delete(k);
    this.fires.fires = want.info.fires;
    this.winLayers = undefined;
    next.style.visibility = 'visible';
    next.style.zIndex = '1'; prev.style.zIndex = '0';
    const dur = this.reduced ? Math.min(fade, 2) : fade;
    // (a Web Animation: a CSS transition set right after the canvas was resized and shown did not run)
    for (const an of next.getAnimations()) an.cancel();
    next.style.opacity = '1';
    if (!this.reduced) next.animate([{ opacity: 0 }, { opacity: 1 }], { duration: (dur || 0.6) * 1000, easing: 'ease-in-out' });
    setTimeout(() => {
      if (this.bases[this.front] !== next) return;
      prev.style.opacity = '0'; prev.style.visibility = 'hidden';
      prev.width = prev.height = 1; // its pixels are not needed any more
    }, (dur || 0.6) * 1000 + 50);
    this.front = 1 - this.front;
    // weather systems: old ones fade out as the new one fades in
    for (const s of this.systems) s.target = 0;
    const sys = new Sky(st, this);
    if (!fade) { this.systems = []; sys.w = 1; }
    this.systems.push(sys);
    this.fadeRate = 1 / Math.max(0.6, dur || 0.6);
    if (!this.animating) this.drawStill();
  }
  private fadeRate = 1;
  private waiting?: PaintKey;

  /** grade size: the painting's on-screen size in device pixels, so the compositor never rescales it per frame */
  private gradeSize(): [number, number] {
    const v = this.view;
    const w = Math.round(Math.min(IW, Math.max(320, IW * v.s * v.dpr || IW)));
    return [w, Math.round(w * IH / IW)];
  }
  private paintBase(cv: HTMLCanvasElement, st: SkyState) {
    const [w, h] = this.gradeSize();
    cv.width = w; cv.height = h;
    const x = cv.getContext('2d')!;
    const a = this.assets.get(st.time)!;
    if (!a.unreadable && a.scaled?.w !== w) {
      a.scaled = undefined;
      try {
        const c = canvas(w, h), cx = c.getContext('2d', { willReadFrequently: true })!;
        cx.imageSmoothingQuality = 'high';
        cx.drawImage(a.mask, 0, 0, w, h);
        const mask = cx.getImageData(0, 0, w, h).data;
        cx.clearRect(0, 0, w, h); cx.drawImage(a.img, 0, 0, w, h);
        a.scaled = { w, mask, paint: cx.getImageData(0, 0, w, h).data };
      } catch { a.unreadable = true; /* cross-origin art host: CSS filter fallback */ }
    }
    if (a.scaled) {
      const out = applyGrade(a.scaled.paint, a.scaled.mask, w, h, gradeFor(st), a.info);
      emberize(out, a.scaled.paint, w / IW, a.info.fires, a.info.sun ? a.scaled.mask : undefined);
      x.putImageData(out, 0, 0);
    } else { x.filter = filterFor(st); x.drawImage(a.img, 0, 0, w, h); x.filter = 'none'; }
  }

  private layout() {
    const r = this.el.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const win = this.el.parentElement;
    const pos = (win ? getComputedStyle(win).backgroundPosition : '62% 26%').split(/\s+/).map(v => parseFloat(v) / 100);
    const s = Math.max(r.width / IW, r.height / IH);
    const ox = (r.width - IW * s) * (pos[0] ?? 0.5), oy = (r.height - IH * s) * (pos[1] ?? 0.5);
    const dpr = Math.min(window.devicePixelRatio || 1, this.quality < 1 ? 1.5 : 2);
    this.view = { s, ox, oy, w: r.width, h: r.height, dpr };
    for (const b of this.bases) Object.assign(b.style, { left: `${ox}px`, top: `${oy}px`, width: `${IW * s}px`, height: `${IH * s}px` });
    const W = Math.round(r.width * dpr), H = Math.round(r.height * dpr);
    if (this.fx.width !== W || this.fx.height !== H) { this.fx.width = this.back.width = W; this.fx.height = this.back.height = H; }
    this.winLayers = undefined;
    const cur = this.bases[this.front];
    if (this.state && Math.abs(cur.width - this.gradeSize()[0]) > cur.width * 0.08) this.paintBase(cur, this.state);
    if (!this.animating) this.drawStill();
  }

  /** start / stop the loop according to visibility */
  private kick() {
    const want = this.ready && this.el.isConnected && !document.hidden && !this.reduced;
    if (want && !this.animating) {
      this.animating = true;
      this.last = performance.now();
      this.refresh(0); // catch up on a boundary passed while hidden (no fade: nobody was watching)
      this.raf = requestAnimationFrame(t => this.frame(t));
    } else if (!want && this.animating) {
      this.animating = false;
      cancelAnimationFrame(this.raf);
    }
    if (this.ready && this.el.isConnected && this.reduced) { this.refresh(0); this.drawStill(); }
  }

  private frame(t: number) {
    if (!this.el.isConnected || document.hidden) { this.animating = false; return; }
    this.raf = requestAnimationFrame(tt => this.frame(tt));
    if (this.frameCap && t - this.last < this.frameCap) return;
    const dt = Math.min(0.1, (t - this.last) / 1000);
    this.last = t;
    const now = t / 1000;
    // the schedule changes twice a day: look every 30 s, cross-fade slowly
    if (now - this.checkT > 30) { this.checkT = now; this.refresh(FADE_S); }
    const t0 = performance.now();
    for (const s of this.systems) { s.w += (s.target ? 1 : -1) * dt * this.fadeRate; s.w = clamp01(s.w); s.update(dt, now); }
    this.systems = this.systems.filter(s => s.target || s.w > 0);
    this.updateBirds(dt, now);
    this.draw(now, dt);
    this.ft.push(performance.now() - t0);
    if (this.ft.length > 600) this.ft.shift();
  }

  private drawStill() {
    if (!this.ready || !this.view.w || !this.state) return;
    for (const s of this.systems) { s.w = s.target; }
    this.systems = this.systems.filter(s => s.target);
    // still frame: clouds and lights only, no particles, birds or flashes
    const keep = this.systems.map(s => [s.parts, s.extras] as const);
    for (const s of this.systems) { s.parts = []; if (s.extraKind !== 'lantern') s.extras = []; }
    const b = this.birds; this.birds = [];
    this.draw(12.3, 0);
    this.birds = b;
    if (!this.reduced) this.systems.forEach((s, i) => { s.parts = keep[i][0]; s.extras = keep[i][1]; });
  }

  private updateBirds(dt: number, now: number) {
    const st = this.state!;
    const W = st.weather;
    const rate = W === 'storm' ? 0.35 : W === 'rain' || W === 'snow' ? 0.5 : W === 'fog' ? 0.6 : 1;
    if (now > this.nextFlock && this.birds.length < 16 * this.quality + 4) {
      this.nextFlock = now + rnd(5, 13) / rate;
      const bats = st.time === 'night' && (st.season === 'summer' || st.season === 'autumn') && Math.random() < 0.45;
      const kind: BirdKind = bats ? 'bat' : st.time === 'day' && Math.random() < 0.5 ? 'swift' : 'crow';
      const n = bats ? Math.round(rnd(3, 7)) : Math.round(rnd(1, 5));
      const dir = Math.random() < 0.5 ? 1 : -1;
      const depth = rnd(0, 1);
      const s0 = 0.5 + depth * 1.3;
      const y0 = rnd(40, depth < 0.4 ? 520 : 420);
      for (let i = 0; i < n; i++) {
        const s = s0 * rnd(0.8, 1.15);
        this.birds.push({
          x: dir > 0 ? -60 - i * rnd(30, 70) : IW + 60 + i * rnd(30, 70), y: y0 + rnd(-50, 50), vx: dir * (60 + 90 * depth) * rnd(0.9, 1.1) * (bats ? 1.3 : 1),
          vy: rnd(-6, 6), s, ph: rnd(0, 6.3), rate: kind === 'bat' ? rnd(14, 18) : kind === 'swift' ? rnd(10, 13) : rnd(5.5, 7.5), kind, back: depth < 0.4, bob: rnd(0, 6.3),
        });
      }
    }
    for (const b of this.birds) {
      b.ph += dt * b.rate * (b.kind === 'crow' && Math.sin(now * 0.8 + b.bob) > 0.55 ? 0.15 : 1); // crows glide now and then
      b.bob += dt;
      b.x += b.vx * dt;
      b.y += (b.vy + Math.sin(b.bob * (b.kind === 'bat' ? 5 : 1.3)) * (b.kind === 'bat' ? 40 : 8)) * dt;
    }
    this.birds = this.birds.filter(b => b.x > -400 && b.x < IW + 400);
  }

  private circling(now: number, back: boolean, ctx: CanvasRenderingContext2D, col: string) {
    const st = this.state!;
    if (st.weather === 'storm' || st.weather === 'rain') return;
    for (let i = 0; i < 3; i++) {
      const a = now * 0.22 + i * 2.1;
      const behind = Math.sin(a) < 0;
      if (behind !== back) continue;
      const b: Bird = { x: 1282 + Math.cos(a) * 190, y: 70 + Math.sin(a) * 34 + i * 14, vx: -Math.sin(a), vy: 0, s: behind ? 0.75 : 1.05, ph: now * 6.5 + i, rate: 0, kind: 'crow', back: behind, bob: 0 };
      ctx.save(); ctx.translate(b.x, b.y); drawBird(ctx, b, col); ctx.restore();
    }
  }

  private draw(now: number, dt: number) {
    const v = this.view;
    const fx = this.fx.getContext('2d')!, bk = this.back.getContext('2d')!;
    const T = [v.s * v.dpr, 0, 0, v.s * v.dpr, v.ox * v.dpr, v.oy * v.dpr] as const;
    const st = this.state!;
    const birdCol = st.time === 'night' ? 'rgba(4,6,14,.92)' : st.time === 'day' ? 'rgba(28,30,38,.85)' : 'rgba(30,14,30,.9)';
    // behind the tower: clouds there move a pixel or so a second, so this layer is redrawn every other frame
    // (every frame while lightning flashes)
    const redrawBack = !dt || this.frameNo++ % 2 === 0 || this.systems.some(s => s.flash(now) > 0 || s.flash(now - 0.1) > 0);
    if (redrawBack) {
    bk.setTransform(1, 0, 0, 1, 0, 0); bk.clearRect(0, 0, this.back.width, this.back.height);
    bk.setTransform(...T);
    for (const s of this.systems) s.drawBack(bk, now, s.w);
    bk.globalAlpha = 0.8;
    for (const b of this.birds) if (b.back) { bk.save(); bk.translate(b.x, b.y); drawBird(bk, b, birdCol); bk.restore(); }
    this.circling(now, true, bk, birdCol);
    bk.globalAlpha = 1;
    bk.globalCompositeOperation = 'destination-in';
    const clip = this.assets.get(this.shown ?? st.time)?.mask;
    if (clip) bk.drawImage(clip, 0, 0, IW, IH);
    bk.globalCompositeOperation = 'source-over';
    }
    // composite
    fx.setTransform(1, 0, 0, 1, 0, 0); fx.clearRect(0, 0, this.fx.width, this.fx.height);
    fx.drawImage(this.back, 0, 0);
    fx.setTransform(...T);
    this.circling(now, false, fx, birdCol);
    for (const b of this.birds) if (!b.back) { fx.save(); fx.translate(b.x, b.y); drawBird(fx, b, birdCol); fx.restore(); }
    const fc = this.fireCond(now);
    this.fires.draw(fx, now, dt, fc);
    for (const s of this.systems) s.drawFront(fx, now, s.w, dt);
    // fires bloom through fog and drizzle: a wide soft halo on top of the weather
    if (st.weather === 'fog' || st.weather === 'rain' || st.weather === 'snow') this.fires.pools(fx, now, fc, st.weather === 'fog' ? 0.55 : 0.3, 1.8);
    this.drawOverlays(now, dt);
  }

  /** what the current weather does to the fires */
  private fireCond(now: number): FireCond {
    const st = this.state!, W = st.weather;
    const wind = Math.min(1, ({ clear: 0.08, cloudy: 0.2, rain: 0.4, storm: 0.85, snow: 0.15, fog: 0.04 }[W]) + (st.season === 'autumn' ? 0.3 : 0));
    const wet = W === 'storm' ? 1 : W === 'rain' ? 0.6 : W === 'snow' ? 0.15 : 0;
    const light = (st.time === 'night' ? 1 : st.time === 'day' ? 0.3 : 0.62) * (W === 'fog' ? 1.25 : 1);
    let flash = 0;
    for (const s of this.systems) flash = Math.max(flash, s.flash(now) * s.w);
    return { wind, wet, light, day: st.time === 'day', flash };
  }

  // ---------------------------------------------------------------- torches on the frame and the tab banner
  private overlays: { cv: HTMLCanvasElement; iw: number; ih: number; layer: FireLayer; s: number }[] = [];
  private overlay(spec: { w: number; h: number; list: { x: number; y: number; w: number; h: number }[] }, cls: string): HTMLCanvasElement {
    const cv = document.createElement('canvas');
    cv.className = cls;
    const o = { cv, iw: spec.w, ih: spec.h, layer: new FireLayer(spec.list.map(f => ({ ...f, k: 'torch' })), 16, [1.75, 1.2]), s: 0 };
    this.overlays.push(o);
    new ResizeObserver(() => {
      const r = cv.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, this.quality < 1 ? 1.5 : 2);
      o.s = r.width ? (r.width / o.iw) * dpr : 0;
      const W = Math.round(r.width * dpr), H = Math.round(r.height * dpr);
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      if (!this.animating) this.drawStill();
    }).observe(cv);
    return cv;
  }
  private frameCv?: HTMLCanvasElement;
  private bannerCv?: HTMLCanvasElement;
  /** canvas over the ornate frame's two painted torches (hidden where the frame is) */
  frameFires(): HTMLElement { return (this.frameCv ??= this.overlay(meta.frameFires, 'sky-framefx')); }
  /** canvas over the two braziers painted on the tab banner */
  bannerFires(): HTMLElement { return (this.bannerCv ??= this.overlay(meta.bannerFires, 'sky-bannerfx')); }
  private drawOverlays(now: number, dt: number) {
    if (!this.state) return;
    // frame and banner art: they keep a night-time glow; only wind, rain and lightning reach them, softened
    const c = this.fireCond(now);
    const cond: FireCond = { ...c, light: Math.max(0.55, c.light), day: false, wind: c.wind * 0.5, wet: c.wet * 0.5 };
    for (const o of this.overlays) {
      if (!o.cv.isConnected || !o.s) continue;
      const x = o.cv.getContext('2d')!;
      x.setTransform(1, 0, 0, 1, 0, 0);
      x.clearRect(0, 0, o.cv.width, o.cv.height);
      x.setTransform(o.s, 0, 0, o.s, 0, 0);
      o.layer.draw(x, now, dt, cond);
    }
  }
  private fires!: FireLayer;
}

const SKY_EVENTS_DECOR: Record<string, Decor[]> = Object.fromEntries(SKY_EVENTS.map(e => [e.id, e.decor]));

let inst: TowerSky | undefined;
/** the one tower sky (created lazily the first time the tower tab renders) */
export function towerSky(): TowerSky {
  if (!inst) { inst = new TowerSky(); (window as unknown as { __towerSky: TowerSky }).__towerSky = inst; /* perf check: __towerSky.frameStats() */ }
  return inst;
}
