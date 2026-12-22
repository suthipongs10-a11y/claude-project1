import Phaser from 'phaser';
import { crispKey, crispScale } from './CrispTex';
import { FootAura } from './FootAura';
import { KIT_PAL, type KitFamily } from './kitPal';

/**
 * The orbiting aura every knight wears in battle (presentation only, lane and iso).
 *
 * Small crisp lights (hard orbs) circle the body on a flattened ellipse: the half of the orbit behind the body is drawn under
 * the sprite (and dimmer), the half in front over it, so the lights read as going round the knight. A few motes rise
 * from the feet. Coloured by the knight's family (kitPal.ts); it grows with summon rarity 0..7:
 *
 *   rarity   ring motes  tails  feet motes          second ring (counter-rotating, tilted)
 *   0 .. 1   3           -      2                   -
 *   2 .. 3   4           yes    2 .. 3              -
 *   4 .. 5   5 .. 6      yes    3 (half in the rarity colour: the old Legendary+ sparks, now pooled)
 *   6 .. 7   6 .. 7      yes    4                   3 .. 4 motes
 *
 * Legendary and above (rarity 4..7) also stand in a spreading light no lower knight has, grander and in other colours
 * with each tier: scenes/FootAura.ts.
 *
 * Cheap by construction: a fixed pool of images per knight made once, moved every frame (no Graphics redraw, no
 * per-frame allocation). `quiet` (another team in a crowded brawl) keeps only two ring motes.
 */
const RING = [3, 3, 4, 4, 5, 6, 6, 7];
const FEET = [2, 2, 2, 3, 3, 3, 4, 4];
const RING2 = [0, 0, 0, 0, 0, 0, 3, 4];
/** rarity colours (the --r0..--r7 UI colours) */
const RARITY_COL = [0xb9b4c4, 0x7cd98a, 0x6aa8ff, 0xc07cff, 0xffb040, 0xff5a8a, 0xfff2a0, 0x7ff3ff];
const ADD = Phaser.BlendModes.ADD;
const TAU = Math.PI * 2;

interface Mote { img: Phaser.GameObjects.Image; ph: number; base: number; a: number }

export interface AuraPlace {
  /** feet (world px) */ x: number; y: number;
  /** body height (world px) */ h: number;
  /** the sprite's depth: back-half motes go just under it, front-half just over */ depth: number;
  visible: boolean;
}

export class KnightAura {
  private ring: Mote[] = [];
  private tails: Mote[] = [];
  private ring2: Mote[] = [];
  private feet: Mote[] = [];
  /** rarity 4+ only */
  private foot?: FootAura;
  private readonly spd: number;
  private readonly bright: number;

  /**
   * `body` = unit scale against a lane knight (iso ~0.56), `seed` = a per-knight phase so knights do not orbit in step,
   * `lightFloor` = the iso arena (bright sand, small far-off bodies): the lights are drawn larger there or they vanish.
   */
  constructor(scene: Phaser.Scene, layer: Phaser.GameObjects.Layer, fam: KitFamily, readonly rarity: number,
    body = 1, seed = 0, readonly quiet = false, lightFloor = false) {
    const r = Math.max(0, Math.min(7, rarity | 0));
    const pal = KIT_PAL[fam];
    this.spd = 1.5 + r * 0.08;
    this.bright = 0.8 + r * 0.03;
    // ring: small hard orbs of light; the second ring: four-point glints; the feet: rising diamond motes
    const mk = (tex: 'orb' | 'spark' | 'mote', tint: number, px: number, a: number, ph: number): Mote => {
      const img = scene.add.image(0, 0, crispKey(tex)).setBlendMode(ADD).setTintMode(Phaser.TintModes.OVERLAY).setTint(tint).setVisible(false);
      layer.add(img);
      return { img, ph, base: crispScale(scene, tex, px * body * (lightFloor ? 1.8 : 1)), a };
    };
    if (r >= 4) this.foot = new FootAura(scene, layer, r, seed, quiet, lightFloor);
    const nRing = quiet ? Math.min(2, RING[r]) : RING[r];
    const size = 4.8 + r * 0.25;
    for (let i = 0; i < nRing; i++) {
      const ph = seed + i / nRing * TAU;
      this.ring.push(mk('orb', i % 2 ? pal.b : pal.a, size, 1, ph));
      if (!quiet && r >= 2) this.tails.push(mk('orb', i % 2 ? pal.b : pal.a, size * 0.6, 0.55, ph - 0.3));
    }
    if (quiet) return;
    for (let i = 0; i < RING2[r]; i++) this.ring2.push(mk('spark', i % 2 ? RARITY_COL[r] : 0xffffff, size * 2.2, 0.9, -seed + i / RING2[r] * TAU));
    for (let i = 0; i < FEET[r]; i++) this.feet.push(mk('mote', r >= 4 && i % 2 ? RARITY_COL[r] : i % 2 ? pal.b : pal.a, size * 1.1, 0.9, seed * 0.37 + i / FEET[r]));
  }

  /** move the motes for time `t` (seconds) around a body standing at `p` */
  update(t: number, p: AuraPlace) {
    const all = [this.ring, this.tails, this.ring2, this.feet];
    if (!p.visible) { for (const g of all) for (const m of g) m.img.setVisible(false); this.foot?.update(t, p); return; }
    this.foot?.update(t, p);
    // the orbit follows the body's drawn height (lane knight 44 px: 13 x 3.6), so it clears the silhouette in iso too
    const rx = p.h * 0.3, ry = p.h * 0.082, cy = p.y - p.h * 0.42;
    const orbit = (m: Mote, a: number, ox: number, oy: number, rx0: number, ry0: number, tilt: number, aMul: number) => {
      const c = Math.cos(a), s = Math.sin(a);
      const x = c * rx0, y = s * ry0 + c * rx0 * tilt;
      const front = s > 0;
      // brightest as it passes in front, dim at the back; it narrows at the sides (seen edge-on)
      const lit = (front ? 1 : 0.45) * (0.75 + 0.25 * Math.abs(s));
      m.img.setVisible(true).setPosition(ox + x, oy + y).setScale(m.base * (front ? 1 : 0.8))
        .setAlpha(Math.min(1, this.bright * lit * m.a * aMul)).setDepth(p.depth + (front ? 0.02 : -0.02));
    };
    for (const m of this.ring) orbit(m, m.ph + t * this.spd, p.x, cy, rx, ry, 0, 1);
    for (const m of this.tails) orbit(m, m.ph + t * this.spd, p.x, cy, rx, ry, 0, 1);
    for (const m of this.ring2) orbit(m, m.ph - t * this.spd * 1.3, p.x, cy - p.h * 0.12, rx * 1.15, ry * 1.4, 0.22, 1);
    for (let i = 0; i < this.feet.length; i++) {
      const m = this.feet[i], period = 1.6 + (i % 3) * 0.25;
      const q = t / period + m.ph, k = q - Math.floor(q), cyc = Math.floor(q);
      const ox = Math.sin(cyc * 2.3 + i * 1.7) * rx * 0.8;
      m.img.setVisible(true).setPosition(p.x + ox, p.y - 1 - k * p.h * 0.55).setScale(m.base * (1 - k * 0.4)).setRotation(0)
        .setAlpha(Math.sin(k * Math.PI) * this.bright * 0.9).setDepth(p.depth + (Math.cos(cyc * 1.3 + i) > 0 ? 0.02 : -0.02));
    }
  }

  /** how many images this aura owns (performance report) */
  get size() { return this.ring.length + this.tails.length + this.ring2.length + this.feet.length + (this.foot?.size ?? 0); }

  destroy() {
    for (const g of [this.ring, this.tails, this.ring2, this.feet]) for (const m of g) m.img.destroy();
    this.ring = []; this.tails = []; this.ring2 = []; this.feet = [];
    this.foot?.destroy(); this.foot = undefined;
  }
}
