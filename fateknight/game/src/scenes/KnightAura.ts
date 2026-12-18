import Phaser from 'phaser';
import { crispKey, crispScale } from './CrispTex';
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
 * Legendary and above (rarity 4..7) also wear the prestige aura, which no lower knight has, so a high knight is
 * recognised at a glance on either side of the field: a ring of light on the ground under the feet in the rarity
 * colour, rings of energy bursting outward from it, thin beams of light shooting up out of it, and from Mythic up
 * tongues of energy rising behind the body. Each tier adds to the one below:
 *
 *   rarity      ground ring  burst rings  beams  rising energy
 *   4 Legendary yes          1            3      -
 *   5 Mythic    yes          2            4      yes
 *   6 Divine    yes          2            5      yes (taller), white inner ring
 *   7 Primordial yes         3            7      yes (tallest), white inner ring
 *
 * Cheap by construction: a fixed pool of images per knight made once, moved every frame (no Graphics redraw, no
 * per-frame allocation). `quiet` (another team in a crowded brawl) keeps only two ring motes.
 */
const RING = [3, 3, 4, 4, 5, 6, 6, 7];
const FEET = [2, 2, 2, 3, 3, 3, 4, 4];
const RING2 = [0, 0, 0, 0, 0, 0, 3, 4];
/** the prestige aura (rarity 4+): burst rings and beams per rarity */
const BURST = [0, 0, 0, 0, 1, 2, 2, 3];
const BEAMS = [0, 0, 0, 0, 3, 4, 5, 7];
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
  /** rarity 4+ only: the ground ring (and a white inner one), the bursting rings, the beams, the rising energy */
  private ground: Phaser.GameObjects.Image[] = [];
  private burst: Phaser.GameObjects.Image[] = [];
  private beams: Mote[] = [];
  private flame?: Phaser.GameObjects.Image;
  private pool?: Phaser.GameObjects.Image;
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
    if (r >= 4) {
      const col = RARITY_COL[r];
      const raw = (tex: 'ring' | 'shock' | 'soft' | 'pillar' | 'auraring', tint: number) => {
        const img = scene.add.image(0, 0, crispKey(tex)).setBlendMode(ADD).setTintMode(Phaser.TintModes.OVERLAY).setTint(tint).setVisible(false);
        layer.add(img);
        return img;
      };
      this.pool = raw('soft', col);
      this.ground.push(raw('ring', col));
      if (!quiet) {
        if (r >= 6) this.ground.push(raw('ring', 0xffffff));
        for (let i = 0; i < BURST[r]; i++) this.burst.push(raw('shock', col));
        for (let i = 0; i < BEAMS[r]; i++) this.beams.push({ img: raw('pillar', i % 3 === 2 ? 0xffffff : col).setOrigin(0.5, 1), ph: seed * 0.61 + i / BEAMS[r], base: 1, a: 1 });
        if (r >= 5) this.flame = raw('auraring', col).setOrigin(0.5, 1);
      }
    }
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
    if (!p.visible) { for (const g of all) for (const m of g) m.img.setVisible(false); this.hidePrestige(); return; }
    this.drawPrestige(t, p);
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

  private hidePrestige() {
    for (const i of this.ground) i.setVisible(false);
    for (const i of this.burst) i.setVisible(false);
    for (const m of this.beams) m.img.setVisible(false);
    this.flame?.setVisible(false);
    this.pool?.setVisible(false);
  }
  /** the Legendary+ aura: everything hangs off an ellipse of light on the ground under the feet */
  private drawPrestige(t: number, p: AuraPlace) {
    if (!this.ground.length) return;
    const r = this.rarity, tier = r - 4;
    // wider than the rune seal every unit stands on, so the ring of light reads as its own thing
    const W = p.h * (1.3 + tier * 0.1), H = W * 0.3, under = p.depth - 0.03;
    const pulse = 0.5 + 0.5 * Math.sin(t * 3.1 + this.spd * 7);
    this.pool?.setVisible(true).setPosition(p.x, p.y).setDisplaySize(W * 1.05, H * 1.05).setAlpha(0.3 + tier * 0.05 + 0.12 * pulse).setDepth(under - 0.01);
    this.ground[0].setVisible(true).setPosition(p.x, p.y).setDisplaySize(W, H).setAlpha(0.85 + 0.15 * pulse).setDepth(under);
    this.ground[1]?.setVisible(true).setPosition(p.x, p.y).setDisplaySize(W * 0.7, H * 0.7).setAlpha(0.55 + 0.4 * (1 - pulse)).setDepth(under);
    // energy bursting outward: each wave grows from the feet past the ground ring and fades
    const n = this.burst.length;
    for (let i = 0; i < n; i++) {
      const q = t / 1.4 + i / n, k = q - Math.floor(q), s = 0.35 + k * (1.1 + tier * 0.1);
      this.burst[i].setVisible(true).setPosition(p.x, p.y).setDisplaySize(W * s, H * s).setAlpha((1 - k) * 0.9).setDepth(under);
    }
    // beams shooting up out of the ring: thin, fast, each at its own place on the ellipse
    for (let i = 0; i < this.beams.length; i++) {
      const m = this.beams[i], period = 0.7 + (i % 4) * 0.12;
      const q = t / period + m.ph, k = q - Math.floor(q), cyc = Math.floor(q);
      const a = cyc * 2.39996 + i * 1.3, bx = Math.cos(a) * W * 0.42, by = Math.sin(a) * H * 0.42;
      const len = p.h * (0.5 + tier * 0.08) * (0.5 + 0.5 * Math.sin(k * Math.PI));
      m.img.setVisible(true).setPosition(p.x + bx, p.y + by - k * p.h * (0.9 + tier * 0.12)).setDisplaySize(Math.max(2, p.h * 0.06), len)
        .setAlpha(Math.min(1, Math.sin(k * Math.PI) * 1.2)).setDepth(p.depth + (by > 0 ? 0.02 : -0.02));
    }
    this.flame?.setVisible(true).setPosition(p.x, p.y + H * 0.25).setDisplaySize(W * 0.9, p.h * (0.85 + tier * 0.14) * (0.93 + 0.07 * Math.sin(t * 9)))
      .setAlpha(Math.min(1, 0.6 + tier * 0.08 + 0.15 * pulse)).setDepth(p.depth - 0.025);
  }

  /** how many images this aura owns (performance report) */
  get size() { return this.ring.length + this.tails.length + this.ring2.length + this.feet.length + this.ground.length + this.burst.length + this.beams.length + (this.flame ? 1 : 0) + (this.pool ? 1 : 0); }

  destroy() {
    for (const g of [this.ring, this.tails, this.ring2, this.feet]) for (const m of g) m.img.destroy();
    this.ring = []; this.tails = []; this.ring2 = []; this.feet = [];
    for (const i of this.ground) i.destroy();
    for (const i of this.burst) i.destroy();
    for (const m of this.beams) m.img.destroy();
    this.flame?.destroy();
    this.pool?.destroy();
    this.ground = []; this.burst = []; this.beams = []; this.flame = undefined; this.pool = undefined;
  }
}
