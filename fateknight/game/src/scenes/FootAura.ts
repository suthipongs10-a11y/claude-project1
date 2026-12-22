import Phaser from 'phaser';
import { crispKey } from './CrispTex';
import { FOOT_AURA, type FootTier } from './footAuraTiers';

/**
 * The light that spreads from under the feet of a knight of Legendary rarity and above (presentation only: battle, iso
 * arena, summoning temple; the camp draws the same tiers on its own canvas, ui/camp.ts). A sunburst turns on the ground,
 * leaves of light stand up all round it and lean outward, waves run out over the floor. Every tier has its own colours
 * and adds to the one below (the numbers: footAuraTiers.ts):
 *
 *   4 Legendary   gold            one sunburst, a low crown of light
 *   5 Mythic      crimson + rose  + a counter-turning seal, a taller crown, sparks climbing round the body
 *   6 Divine      white-gold + sky blue   + a second sunburst, a column of light behind the body
 *   7 Primordial  cyan + violet, its colours drifting   + a second, outer crown, a double helix of light, the widest floor
 *
 * A fixed pool of images made once and moved each frame.
 */
const ADD = Phaser.BlendModes.ADD;
const TAU = Math.PI * 2;
const mix = (a: number, b: number, k: number) => {
  const m = (s: number) => Math.round(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * k) << s;
  return m(16) | m(8) | m(0);
};

function paint(scene: Phaser.Scene, key: string, w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  if (scene.textures.exists(key)) return;
  const t = scene.textures.createCanvas(key, w, h);
  if (!t) return;
  draw(t.getContext());
  t.refresh();
  t.setFilter(Phaser.Textures.FilterMode.LINEAR);
}

function textures(scene: Phaser.Scene) {
  // the sunburst, seen from above: long and short rays out of a ring
  paint(scene, 'fa_burst', 256, 256, c => {
    c.translate(128, 128);
    const g0 = c.createRadialGradient(0, 0, 8, 0, 0, 74);
    g0.addColorStop(0, 'rgba(255,255,255,0.5)'); g0.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g0; c.beginPath(); c.arc(0, 0, 74, 0, TAU); c.fill();
    for (let i = 0; i < 24; i++) {
      const L = i % 4 === 0 ? 126 : i % 2 === 0 ? 104 : 84, half = i % 4 === 0 ? 7 : 4.5;
      const g = c.createLinearGradient(40, 0, L, 0);
      g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.3, 'rgba(255,255,255,0.95)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      c.save(); c.rotate(i / 24 * TAU); c.fillStyle = g;
      c.beginPath(); c.moveTo(40, -half * 0.4); c.lineTo(62, -half); c.lineTo(L, 0); c.lineTo(62, half); c.lineTo(40, half * 0.4); c.fill();
      c.restore();
    }
    c.strokeStyle = 'rgba(255,255,255,0.95)'; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, 60, 0, TAU); c.stroke();
  });
  // (the painted ring / glow pieces have black behind them, for adding only: these two lie on the ground as plain colour)
  paint(scene, 'fa_glow', 64, 64, c => {
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(0, 0, 64, 64);
  });
  paint(scene, 'fa_wave', 256, 256, c => {
    const g = c.createRadialGradient(128, 128, 84, 128, 128, 126);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.75, 'rgba(255,255,255,0.45)'); g.addColorStop(0.9, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(0, 0, 256, 256);
  });
  // the seal: two thin rings with sword points between them
  paint(scene, 'fa_seal', 256, 256, c => {
    c.translate(128, 128); c.strokeStyle = '#fff'; c.fillStyle = '#fff';
    c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 108, 0, TAU); c.stroke();
    c.lineWidth = 2; c.globalAlpha = 0.7; c.beginPath(); c.arc(0, 0, 88, 0, TAU); c.stroke(); c.globalAlpha = 1;
    for (let i = 0; i < 12; i++) {
      c.save(); c.rotate(i / 12 * TAU);
      const L = i % 3 === 0 ? 127 : 106, b = i % 3 === 0 ? 72 : 90;
      c.beginPath(); c.moveTo(b, 0); c.lineTo(98, -6); c.lineTo(L, 0); c.lineTo(98, 6); c.fill();
      c.restore();
    }
  });
  // one leaf of light: broad and bright at the ground, a bright spine, gone at the tip
  paint(scene, 'fa_leaf', 40, 160, c => {
    for (const [half, a] of [[18, 0.32], [10, 0.5], [3.5, 0.95]] as const) {
      const g = c.createLinearGradient(0, 160, 0, 0);
      g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.1, `rgba(255,255,255,${a})`); g.addColorStop(0.45, `rgba(255,255,255,${a * 0.6})`); g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g; c.beginPath(); c.moveTo(20 - half * 0.5, 160); c.quadraticCurveTo(20 - half * 1.3, 90, 20, 0); c.quadraticCurveTo(20 + half * 1.3, 90, 20 + half * 0.5, 160); c.fill();
    }
  });
  // the column behind a Divine or Primordial knight: light with fine vertical strands
  paint(scene, 'fa_column', 128, 256, c => {
    for (let x = 0; x < 128; x++) {
      const u = Math.abs(x - 63.5) / 64, s = 0.55 + 0.45 * Math.sin(x * 0.83) * Math.sin(x * 0.31 + 1);
      const g = c.createLinearGradient(0, 256, 0, 0), a = (1 - u * u) * s * 0.75;
      g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.08, `rgba(255,255,255,${a})`); g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g; c.fillRect(x, 0, 1, 256);
    }
  });
}

type Img = Phaser.GameObjects.Image;

export class FootAura {
  private readonly k: FootTier;
  private readonly floor: Phaser.GameObjects.Container;
  private readonly bursts: Img[] = [];
  private readonly seal?: Img;
  private readonly waves: Img[] = [];
  private readonly leaves: Img[] = [];
  private readonly outer: Img[] = [];
  private readonly sparks: Img[] = [];
  private readonly column?: Img;
  private readonly glow: Img;

  constructor(scene: Phaser.Scene, layer: Phaser.GameObjects.Layer, readonly rarity: number, private readonly seed = 0, quiet = false, private readonly lightFloor = false) {
    textures(scene);
    const k = this.k = FOOT_AURA[Math.max(4, Math.min(7, rarity)) - 4];
    // on the ground: plain colour (light added to pale sand would only turn white); what stands up is light
    const mk = (key: string, tint: number) => scene.add.image(0, 0, key).setTint(tint);
    const add = (key: string, tint: number) => { const i = mk(key, tint).setBlendMode(ADD).setVisible(false); layer.add(i); return i; };
    this.glow = mk('fa_glow', k.a);
    this.floor = scene.add.container(0, 0, [this.glow]).setVisible(false);
    layer.add(this.floor);
    const put = (i: Img) => { this.floor.add(i); return i; };
    for (let i = 0; i < (quiet ? 1 : k.bursts); i++) this.bursts.push(put(mk('fa_burst', i ? k.b : k.a)));
    if (quiet) return;
    if (k.seal) this.seal = put(mk('fa_seal', k.b));
    for (let i = 0; i < k.waves; i++) this.waves.push(put(mk('fa_wave', i % 2 ? k.b : k.a)));
    if (k.column) this.column = add('fa_column', k.b).setOrigin(0.5, 1);
    for (let i = 0; i < k.leaves; i++) this.leaves.push(add('fa_leaf', i % 3 === 2 ? k.b : k.a).setOrigin(0.5, 1));
    for (let i = 0; i < k.outer; i++) this.outer.push(add('fa_leaf', i % 2 ? k.b : k.a).setOrigin(0.5, 1));
    for (let i = 0; i < k.sparks; i++) this.sparks.push(add(crispKey(i % 2 ? 'spark' : 'orb'), i % 2 ? 0xffffff : k.a));
  }

  update(t: number, p: { x: number; y: number; h: number; depth: number; visible: boolean }, power = 1) {
    const all = [this.leaves, this.outer, this.sparks];
    this.floor.setVisible(p.visible);
    this.column?.setVisible(p.visible);
    if (!p.visible) { for (const g of all) for (const i of g) i.setVisible(false); return; }
    const k = this.k, h = p.h, R = h * k.radius, F = 0.3, T = t + this.seed * 1.7, lit = Math.min(1.25, power * (this.lightFloor ? 1.1 : 1));
    const breathe = 0.5 + 0.5 * Math.sin(T * 2.4), drift = k.drift ? 0.5 + 0.5 * Math.sin(T * 0.9) : 0;
    const ca = drift ? mix(k.a, k.b, drift * 0.75) : k.a, cb = drift ? mix(k.b, 0xffffff, drift * 0.35) : k.b;
    // everything on the ground lives in one flattened container, so it can turn as if seen from the side
    this.floor.setPosition(p.x, p.y).setScale(1, F).setDepth(p.depth - 0.04);
    const flat = (i: Img, d: number, a: number, rot = 0) => i.setDisplaySize(d, d).setAlpha(Math.min(1, a * lit)).setRotation(rot);
    flat(this.glow.setTint(ca), R * 2.3, 0.4 + 0.12 * breathe);
    this.bursts.forEach((b, i) => flat(b.setTint(i ? cb : ca), R * (i ? 1.75 : 2.5) * (1 + 0.04 * breathe), i ? 0.75 : 0.9, (i ? -1 : 1) * T * (0.5 + i * 0.25)));
    if (this.seal) flat(this.seal.setTint(cb), R * 2.05, 0.8, -T * 0.7);
    this.waves.forEach((w, i) => { const q = (T / 1.7 + i / this.waves.length) % 1; flat(w, R * (0.7 + q * 2.3), (1 - q) * (1 - q)); });
    // the crown: leaves of light round the ellipse, leaning outward; those in front are lower and fainter, so the body stays clear
    const crown = (g: Img[], rad: number, tall: number, spin: number, wide: number, al: number) => {
      for (let i = 0; i < g.length; i++) {
        const a = i / g.length * TAU + T * spin, c = Math.cos(a), s = Math.sin(a), front = s > 0;
        const beat = 0.72 + 0.28 * Math.sin(T * 3.3 + i * 2.4), H = h * tall * beat * (front ? 0.5 : 1);
        g[i].setVisible(true).setPosition(p.x + c * rad, p.y + s * rad * F).setDisplaySize(h * wide, H).setRotation(c * 0.42)
          .setAlpha(Math.min(1, (front ? 0.5 : 0.85) * al * lit)).setDepth(p.depth + (front ? 0.015 : -0.03));
        if (drift) g[i].setTint(i % 2 ? cb : ca);
      }
    };
    crown(this.leaves, R * 0.8, k.tall, 0.55, 0.2, 1);
    crown(this.outer, R * 1.2, k.tall * 0.55, -0.4, 0.15, 0.8);
    this.column?.setPosition(p.x, p.y + R * F * 0.4).setDisplaySize(R * 1.5, h * k.column * (0.96 + 0.04 * Math.sin(T * 5))).setAlpha(Math.min(1, (0.36 + 0.1 * breathe) * lit)).setDepth(p.depth - 0.035).setTint(cb);
    // sparks climb round the body on a helix (two strands at the top tier)
    const n = this.sparks.length;
    for (let i = 0; i < n; i++) {
      const q = (T / 2.6 + i / n) % 1, a = q * TAU * 1.5 + (k.helix && i % 2 ? Math.PI : 0) + T * 0.6, s = Math.sin(a), w = R * (0.75 - q * 0.25);
      const d = h * (i % 2 ? 0.17 : 0.075) * (1 - q * 0.35);
      this.sparks[i].setVisible(true).setPosition(p.x + Math.cos(a) * w, p.y + s * w * F - q * h * 1.15).setDisplaySize(d, d)
        .setAlpha(Math.min(1, Math.sin(q * Math.PI) * (s > 0 ? 1 : 0.55) * lit)).setDepth(p.depth + (s > 0 ? 0.02 : -0.02));
    }
  }

  get size() { return 1 + this.bursts.length + this.waves.length + this.leaves.length + this.outer.length + this.sparks.length + (this.seal ? 1 : 0) + (this.column ? 1 : 0); }

  destroy() {
    this.floor.destroy(true);
    this.column?.destroy();
    for (const g of [this.leaves, this.outer, this.sparks]) for (const i of g) i.destroy();
  }
}
