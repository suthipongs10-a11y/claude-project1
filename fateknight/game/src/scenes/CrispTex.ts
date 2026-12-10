import Phaser from 'phaser';
import auraManifest from '../../public/assets/vfx/aura/aura.json';

/**
 * Crisp FX vocabulary (presentation only).
 *
 * Shaped light pieces drawn once at boot into small canvas textures: rings, shockwaves, rune circles,
 * flame tongues, an aura flame ring, a light pillar, ray bursts, sparks, crescents, motes, an orb core,
 * a ground crack. They replace the soft radial blobs (g_flare / g_orb / g_flame) that used to be scaled
 * up into shapeless fog over the pixel-art characters.
 *
 * Every texture is greyscale on transparent, painted as a 3-tone ramp: the outer edge ~0x50, the body
 * 0x80, the hot core 0xff, with only a 1-3 px glow past the hard edge. Drawn with ADD blend and the
 * OVERLAY tint mode (crispImg), a ramp like that renders as dark tint -> tint -> white-hot core, so one
 * tint gives a full colour ramp without a second white layer.
 *
 * Painted upgrades: when art/vfx_src/aura/<name>.png exists and art/vfx_aura.py has packed it,
 * assets/vfx/aura/aura.json lists it and BootScene loads it under the same key (`x_<name>`); the code
 * version below is then not drawn. Callers size pieces through `crispScale`, which maps the design size
 * of a piece (CRISP[name]) onto whatever texture is loaded, so a painted file of any resolution drops in.
 */

/** name -> design size [w, h] of the code-drawn texture (also the reference size for painted files) */
export const CRISP = {
  ring: [128, 128],        // thin hard ring
  shock: [128, 128],       // shockwave: hard leading edge, ramp trailing inward
  sigil_a: [256, 256],     // rune circle 1: double ring, glyph ticks, hexagram
  sigil_b: [256, 256],     // rune circle 2: ring, octagram, rune dots
  sigil_c: [256, 256],     // rune circle 3: thorned ring, triangle, crescent marks (foes / bosses)
  tongue: [32, 64],        // one flame tongue, base at the bottom
  auraring: [192, 112],    // flame tongues rising off an ellipse (an aura seen from the side), base at the bottom
  pillar: [48, 256],       // vertical light pillar with hard sides, base at the bottom
  rays: [128, 128],        // ray burst
  spark: [64, 64],         // 4-point star glint
  crescent: [128, 64],     // crescent slash arc (opening down, sweeping left -> right)
  mote: [16, 16],          // diamond mote
  plus: [16, 16],          // healing plus mote
  orb: [32, 32],           // projectile core: hard disc, bright rim, white centre
  crack: [128, 64],        // ground crack (seen from above, flattened by the caller)
  soft: [32, 32],          // the only soft piece: a small under-glow, never larger than the shape above it
} as const;
export type CrispName = keyof typeof CRISP;
export const CRISP_NAMES = Object.keys(CRISP) as CrispName[];
export const crispKey = (n: CrispName) => `x_${n}`;

/** painted aura pieces packed by art/vfx_aura.py: { name: [w, h] } */
const PAINTED = auraManifest as unknown as Record<string, [number, number]>;
/** a boss's own painted rune circle (`boss_<id>.png`, e.g. boss_briar_warden for B_BRIAR_WARDEN): replaces the
 *  generic thorned circle (sigil_c) under that boss while it telegraphs. Optional, no code version. */
export const bossSigilKey = (defId: string) => `x_boss_${defId.replace(/^B_/, '').toLowerCase()}`;
/** painted files to load at boot: [texture key, url] */
export const CRISP_FILES: [string, string][] = Object.keys(PAINTED)
  .filter(n => n in CRISP || /^boss_[a-z_]+$/.test(n)).map(n => [`x_${n}`, `assets/vfx/aura/${n}.webp`]);

/** scale factor that makes a piece `px` world px wide (its design width), whatever texture is loaded */
export function crispScale(scene: Phaser.Scene, n: CrispName, px: number): number {
  const src = scene.textures.get(crispKey(n)).getSourceImage() as { width: number };
  return px / (src.width || CRISP[n][0]);
}

const TAU = Math.PI * 2;
const G = (v: number, a = 1) => `rgba(${v},${v},${v},${a})`;
/** ramp tones (see the header) */
const EDGE = 0x50, BODY = 0x80, CORE = 0xff;

type Ctx = CanvasRenderingContext2D;

/** stroke a path three times: glow edge, body, hot core */
function ramp(ctx: Ctx, path: () => void, w: number, glow = 2) {
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.shadowColor = G(EDGE); ctx.shadowBlur = glow;
  ctx.strokeStyle = G(EDGE); ctx.lineWidth = w; path(); ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = G(BODY); ctx.lineWidth = Math.max(1, w * 0.62); path(); ctx.stroke();
  ctx.strokeStyle = G(CORE); ctx.lineWidth = Math.max(0.8, w * 0.26); path(); ctx.stroke();
  ctx.restore();
}

/** fill a shape three times, each smaller toward the centre `c` */
function fillRamp(ctx: Ctx, shape: (k: number) => void, glow = 2) {
  ctx.save();
  ctx.shadowColor = G(EDGE); ctx.shadowBlur = glow;
  ctx.fillStyle = G(EDGE); shape(1); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = G(BODY); shape(0.7); ctx.fill();
  ctx.fillStyle = G(CORE); shape(0.36); ctx.fill();
  ctx.restore();
}

const circle = (ctx: Ctx, x: number, y: number, r: number) => () => { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); };

/** a tiny deterministic rng so the glyphs are the same every boot */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

/** a rune glyph of 2-3 strokes inside a w x h box centred on 0,0 (drawn rotated onto the ring) */
function glyph(ctx: Ctx, r: () => number, w: number, h: number) {
  ctx.beginPath();
  ctx.moveTo(0, -h / 2); ctx.lineTo(0, h / 2); // stem
  const k = Math.floor(r() * 4);
  if (k === 0) { ctx.moveTo(0, -h / 2); ctx.lineTo(w / 2, -h / 6); ctx.lineTo(0, h / 6); }
  else if (k === 1) { ctx.moveTo(-w / 2, -h / 4); ctx.lineTo(w / 2, h / 4); }
  else if (k === 2) { ctx.moveTo(0, -h / 6); ctx.lineTo(w / 2, -h / 2); ctx.moveTo(0, -h / 6); ctx.lineTo(-w / 2, -h / 2); }
  else { ctx.moveTo(-w / 2, 0); ctx.lineTo(w / 2, 0); ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h / 3); }
}

const DRAW: Record<CrispName, (ctx: Ctx, w: number, h: number) => void> = {
  ring(ctx, w) { ramp(ctx, circle(ctx, w / 2, w / 2, w / 2 - 5), 4, 3); },

  shock(ctx, w) {
    const c = w / 2, R = c - 4;
    // trailing band: a hard-edged gradient ring falling off inward (shape, not fog)
    const g = ctx.createRadialGradient(c, c, R - 14, c, c, R);
    g.addColorStop(0, G(0, 0)); g.addColorStop(0.7, G(EDGE, 0.6)); g.addColorStop(1, G(BODY));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(c, c, R, 0, TAU); ctx.arc(c, c, R - 14, 0, TAU, true); ctx.fill();
    ramp(ctx, circle(ctx, c, c, R - 1), 4, 3);
  },

  sigil_a(ctx, w) {
    const c = w / 2, r = rng(11);
    ramp(ctx, circle(ctx, c, c, c - 6), 4, 3);
    ramp(ctx, circle(ctx, c, c, c - 30), 2.5, 2);
    ramp(ctx, circle(ctx, c, c, c - 78), 2, 2);
    // glyph band between the two outer rings
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * TAU;
      ctx.save(); ctx.translate(c + Math.cos(a) * (c - 18), c + Math.sin(a) * (c - 18)); ctx.rotate(a + Math.PI / 2);
      ramp(ctx, () => glyph(ctx, r, 9, 14), 2, 1.5);
      ctx.restore();
    }
    // hexagram
    const R = c - 32;
    for (const off of [0, Math.PI / 3]) {
      ramp(ctx, () => { ctx.beginPath(); for (let i = 0; i <= 3; i++) { const a = off - Math.PI / 2 + i / 3 * TAU; const x = c + Math.cos(a) * R, y = c + Math.sin(a) * R; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); } }, 2.5, 2);
    }
    // ticks on the outer ring
    for (let i = 0; i < 48; i++) {
      const a = i / 48 * TAU, l = i % 4 ? 3 : 7;
      ramp(ctx, () => { ctx.beginPath(); ctx.moveTo(c + Math.cos(a) * (c - 6), c + Math.sin(a) * (c - 6)); ctx.lineTo(c + Math.cos(a) * (c - 6 - l), c + Math.sin(a) * (c - 6 - l)); }, 1.6, 1);
    }
    fillRamp(ctx, k => { ctx.beginPath(); ctx.arc(c, c, 7 * k, 0, TAU); }, 2);
  },

  sigil_b(ctx, w) {
    const c = w / 2, r = rng(29);
    ramp(ctx, circle(ctx, c, c, c - 6), 3.5, 3);
    ramp(ctx, circle(ctx, c, c, c - 16), 1.8, 1);
    // octagram: two squares
    const R = c - 18;
    for (const off of [0, Math.PI / 4]) {
      ramp(ctx, () => { ctx.beginPath(); for (let i = 0; i <= 4; i++) { const a = off + i / 4 * TAU; const x = c + Math.cos(a) * R, y = c + Math.sin(a) * R; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); } }, 2.5, 2);
    }
    ramp(ctx, circle(ctx, c, c, R * 0.54), 2.5, 2);
    // rune dots at the eight star points + glyphs on the inner ring
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * TAU;
      fillRamp(ctx, k => { ctx.beginPath(); ctx.arc(c + Math.cos(a) * R, c + Math.sin(a) * R, 5 * k, 0, TAU); }, 2);
      ctx.save(); ctx.translate(c + Math.cos(a + TAU / 16) * R * 0.74, c + Math.sin(a + TAU / 16) * R * 0.74); ctx.rotate(a + TAU / 16 + Math.PI / 2);
      ramp(ctx, () => glyph(ctx, r, 10, 16), 2, 1.5);
      ctx.restore();
    }
    ramp(ctx, circle(ctx, c, c, 10), 2, 1);
  },

  sigil_c(ctx, w) {
    const c = w / 2;
    // thorned outer ring: a ring with hooked barbs pointing outward
    ramp(ctx, circle(ctx, c, c, c - 14), 4, 3);
    for (let i = 0; i < 18; i++) {
      const a = i / 18 * TAU, b = a + 0.12;
      ramp(ctx, () => { ctx.beginPath(); ctx.moveTo(c + Math.cos(a) * (c - 14), c + Math.sin(a) * (c - 14)); ctx.lineTo(c + Math.cos(b) * (c - 3), c + Math.sin(b) * (c - 3)); }, 2.5, 1.5);
    }
    ramp(ctx, circle(ctx, c, c, c - 34), 2, 2);
    // a downward and an upward triangle, inner ring
    const R = c - 36;
    for (const off of [-Math.PI / 2, Math.PI / 2]) {
      ramp(ctx, () => { ctx.beginPath(); for (let i = 0; i <= 3; i++) { const a = off + i / 3 * TAU; const x = c + Math.cos(a) * R, y = c + Math.sin(a) * R; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); } }, off < 0 ? 3 : 1.8, 2);
    }
    // crescent marks in the gaps between the outer rings
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * TAU + TAU / 12, x = c + Math.cos(a) * (c - 24), y = c + Math.sin(a) * (c - 24);
      ramp(ctx, () => { ctx.beginPath(); ctx.arc(x, y, 5, a + 0.6, a + Math.PI * 2 - 0.6); }, 2, 1);
    }
    ramp(ctx, circle(ctx, c, c, R * 0.42), 2.5, 2);
    fillRamp(ctx, k => { ctx.beginPath(); ctx.arc(c, c, 6 * k, 0, TAU); }, 2);
  },

  tongue(ctx, w, h) {
    // an S-curved flame tongue: wide rounded base, pointed tip leaning slightly
    const shape = (k: number) => {
      const bw = (w / 2 - 3) * k, by = h - 3, top = 3 + (h - 6) * (1 - k) * 0.55;
      ctx.beginPath();
      ctx.moveTo(w / 2, top);
      ctx.bezierCurveTo(w / 2 + bw * 0.35, top + (by - top) * 0.3, w / 2 + bw * 1.1, by - (by - top) * 0.35, w / 2 + bw * 0.55, by);
      ctx.quadraticCurveTo(w / 2, by + 2 * k, w / 2 - bw * 0.6, by);
      ctx.bezierCurveTo(w / 2 - bw * 1.05, by - (by - top) * 0.4, w / 2 - bw * 0.1, top + (by - top) * 0.35, w / 2, top);
      ctx.closePath();
    };
    fillRamp(ctx, shape, 2);
  },

  auraring(ctx, w, h) {
    // flame tongues standing on an ellipse: the back row taller (it shows above / beside the body), the
    // front row shorter and brighter; every tongue a hard-edged 3-tone shape leaning out from the centre
    const cx = w / 2, cy = h - 14, rx = w / 2 - 16, ry = 11;
    // a flame tongue: a fat belly near the base, a thin tip that curls to one side (`curl` -1..1)
    const tongue = (x: number, y: number, th: number, tw: number, lean: number, a: number, curl = 0.6) => {
      ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.rotate(lean);
      fillRamp(ctx, k => {
        const bw = tw / 2 * (0.35 + 0.65 * k), top = -th * (0.5 + 0.5 * k), tx = curl * tw * 0.55 * k;
        ctx.beginPath(); ctx.moveTo(tx, top);
        ctx.bezierCurveTo(tx * 0.2 + bw * 0.5, top * 0.7, bw * 1.35, top * 0.35, bw, 0);
        ctx.quadraticCurveTo(0, 3 * k, -bw, 0);
        ctx.bezierCurveTo(-bw * 1.3, top * 0.3, -bw * 0.1 + tx * 0.6, top * 0.62, tx, top);
        ctx.closePath();
      }, 2);
      ctx.restore();
    };
    const N = 18, r = rng(7);
    const back: number[] = [], front: number[] = [];
    for (let i = 0; i < N; i++) (Math.sin(i / N * TAU) < 0 ? back : front).push(i);
    for (const i of back) {
      const a = i / N * TAU, side = Math.abs(Math.cos(a));
      tongue(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, (h - 22) * (0.62 + 0.38 * (1 - side * 0.5) * (0.6 + r() * 0.4)), 17, Math.cos(a) * 0.3, 0.8, (r() - 0.5) * 1.8);
    }
    ramp(ctx, () => { ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, TAU); }, 3, 3);
    for (const i of front) {
      const a = i / N * TAU;
      tongue(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, (h - 22) * (0.32 + r() * 0.22), 15, Math.cos(a) * 0.35, 1, (r() - 0.5) * 1.8);
    }
  },

  pillar(ctx, w, h) {
    // hard-sided column, brightest down the middle, tapering out over the top third
    const fade = (x0: number, x1: number, v: number) => {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, G(v, 0)); g.addColorStop(0.35, G(v, 1)); g.addColorStop(1, G(v, 1));
      ctx.fillStyle = g; ctx.fillRect(x0, 0, x1 - x0, h);
    };
    ctx.save(); ctx.shadowColor = G(EDGE); ctx.shadowBlur = 3;
    fade(6, w - 6, EDGE);
    ctx.restore();
    fade(12, w - 12, BODY);
    fade(w / 2 - 4, w / 2 + 4, CORE);
    // edge lines: the crisp silhouette
    fade(6, 8, BODY); fade(w - 8, w - 6, BODY);
  },

  rays(ctx, w) {
    const c = w / 2;
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * TAU + (i % 2 ? 0.08 : 0), L = (i % 2 ? 0.62 : 1) * (c - 3), bw = i % 2 ? 2.5 : 4;
      ctx.save(); ctx.translate(c, c); ctx.rotate(a);
      fillRamp(ctx, k => { ctx.beginPath(); ctx.moveTo(6, -bw * k); ctx.lineTo(L * (0.6 + 0.4 * k), 0); ctx.lineTo(6, bw * k); ctx.closePath(); }, 2);
      ctx.restore();
    }
    fillRamp(ctx, k => { ctx.beginPath(); ctx.arc(c, c, 8 * k, 0, TAU); }, 2);
  },

  spark(ctx, w) {
    const c = w / 2;
    const star = (L: number, l: number, rot: number) => (k: number) => {
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = rot + i / 8 * TAU, d = i % 2 ? l * k : L * (0.55 + 0.45 * k);
        const x = c + Math.cos(a) * d, y = c + Math.sin(a) * d;
        if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
      }
      ctx.closePath();
    };
    ctx.save(); ctx.globalAlpha = 0.75; fillRamp(ctx, star(c * 0.5, 2.5, Math.PI / 4), 1.5); ctx.restore();
    fillRamp(ctx, star(c - 3, 4, -Math.PI / 2), 2);
  },

  crescent(ctx, w, h) {
    // a thick moon arc: outer circle minus an offset inner circle, pointed tips
    const cx = w / 2, R = w / 2 - 4, cy = R + 4;
    const shape = (k: number) => {
      ctx.beginPath();
      ctx.arc(cx, cy, R, Math.PI * 1.08, Math.PI * 1.92);
      ctx.arc(cx, cy + 10 + 12 * (1 - k), R - 4 - 8 * k, Math.PI * 1.86, Math.PI * 1.14, true);
      ctx.closePath();
    };
    fillRamp(ctx, shape, 2);
    void h;
  },

  mote(ctx, w) {
    const c = w / 2;
    fillRamp(ctx, k => { ctx.beginPath(); ctx.moveTo(c, c - 7 * k); ctx.lineTo(c + 4 * k, c); ctx.lineTo(c, c + 7 * k); ctx.lineTo(c - 4 * k, c); ctx.closePath(); }, 1.5);
  },

  plus(ctx, w) {
    const c = w / 2;
    fillRamp(ctx, k => { const a = 6 * k + 1, b = 2 * k + 0.6; ctx.beginPath(); ctx.rect(c - b, c - a, b * 2, a * 2); ctx.rect(c - a, c - b, a * 2, b * 2); }, 1.5);
  },

  orb(ctx, w) {
    const c = w / 2;
    ctx.save(); ctx.shadowColor = G(EDGE); ctx.shadowBlur = 3;
    ctx.fillStyle = G(0x40); ctx.beginPath(); ctx.arc(c, c, c - 5, 0, TAU); ctx.fill(); ctx.restore();
    ramp(ctx, circle(ctx, c, c, c - 6), 3, 1);
    fillRamp(ctx, k => { ctx.beginPath(); ctx.arc(c - 2, c - 2, 6 * k, 0, TAU); }, 1);
  },

  crack(ctx, w, h) {
    const r = rng(5), cx = w / 2, cy = h / 2;
    const branch = (x: number, y: number, a: number, len: number, wd: number, depth: number) => {
      const pts: [number, number][] = [[x, y]];
      let px = x, py = y;
      const n = 4;
      for (let i = 0; i < n; i++) { const aa = a + (r() - 0.5) * 0.9; px += Math.cos(aa) * len / n; py += Math.sin(aa) * len / n * 0.5; pts.push([px, py]); }
      ramp(ctx, () => { ctx.beginPath(); pts.forEach(([X, Y], i) => (i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y))); }, wd, 1.5);
      if (depth > 0) for (const [X, Y] of pts.slice(1, -1)) if (r() < 0.6) branch(X, Y, a + (r() < 0.5 ? -0.8 : 0.8), len * 0.45, wd * 0.6, depth - 1);
    };
    for (let i = 0; i < 6; i++) branch(cx, cy, i / 6 * TAU + r() * 0.4, w * 0.42, 3.2, 2);
  },

  soft(ctx, w) {
    const c = w / 2, g = ctx.createRadialGradient(c, c, 0, c, c, c);
    g.addColorStop(0, G(BODY)); g.addColorStop(1, G(0, 0));
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, w);
  },
};

/** draw every piece that has no painted file loaded; set linear filtering on all of them */
export function prepareCrisp(scene: Phaser.Scene) {
  for (const n of CRISP_NAMES) {
    const key = crispKey(n);
    if (!scene.textures.exists(key)) {
      const [w, h] = CRISP[n];
      const tex = scene.textures.createCanvas(key, w, h);
      if (!tex) continue;
      DRAW[n](tex.getContext(), w, h);
      tex.refresh();
    }
    scene.textures.get(key).setFilter(Phaser.Textures.FilterMode.LINEAR);
  }
  for (const [key] of CRISP_FILES) if (scene.textures.exists(key)) scene.textures.get(key).setFilter(Phaser.Textures.FilterMode.LINEAR);
}
