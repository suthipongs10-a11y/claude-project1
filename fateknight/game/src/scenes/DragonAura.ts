import Phaser from 'phaser';
import { crispKey, crispScale, type CrispName } from './CrispTex';
import type { AuraPlace } from './KnightAura';

/**
 * The aura of the Fire and Ice Dragons (core/dragons.ts), drawn in the scene only: the simulation never reads any of it
 * (the burn and the chill that really happen are the dragon's own aura in core, EnemyDef.aura).
 *
 *   fire  a heat glow under the body that breathes, embers rising off the back and the flanks, flame tongues along the spine
 *   ice   a cold glow, frost shards that drift down and glint, mist banks sliding over the ground, four ice motes circling
 *
 * Like KnightAura: a fixed pool of additive images made once and moved every frame (no Graphics redraw, no allocation per
 * frame). `body` scales it to the scene (lane 1, iso ~0.56 x its boss scale); `lightFloor` draws it larger on the bright iso sand.
 */
const ADD = Phaser.BlendModes.ADD;
const TAU = Math.PI * 2;
export type DragonKind = 'fire' | 'ice';
export const DRAGON_AURA: Record<string, DragonKind> = { B_FIRE_DRAGON: 'fire', B_ICE_DRAGON: 'ice' };

interface Bit { img: Phaser.GameObjects.Image; ph: number; base: number; a: number; kind: 'glow' | 'ember' | 'tongue' | 'shard' | 'mist' | 'orb' }

export class DragonAura {
  private bits: Bit[] = [];
  private readonly col: { a: number; b: number; glow: number };

  constructor(scene: Phaser.Scene, layer: Phaser.GameObjects.Layer, readonly dragon: DragonKind, body = 1, seed = 0, lightFloor = false) {
    const fire = dragon === 'fire';
    this.col = fire ? { a: 0xff7a1a, b: 0xffd060, glow: 0xff3a10 } : { a: 0x9fe4ff, b: 0xffffff, glow: 0x4aa8ff };
    const k = body * (lightFloor ? 1.7 : 1);
    const mk = (kind: Bit['kind'], tex: CrispName, tint: number, px: number, a: number, ph: number) => {
      const img = scene.add.image(0, 0, crispKey(tex)).setBlendMode(ADD).setTintMode(Phaser.TintModes.OVERLAY).setTint(tint).setVisible(false);
      layer.add(img);
      this.bits.push({ img, ph, base: crispScale(scene, tex, px * k), a, kind });
    };
    mk('glow', 'soft', this.col.glow, 150, fire ? 0.6 : 0.65, seed);
    mk('glow', 'soft', this.col.a, 90, fire ? 0.5 : 0.55, seed + 1.7);
    if (fire) {
      for (let i = 0; i < 16; i++) mk('ember', i % 3 ? 'mote' : 'spark', i % 2 ? this.col.b : this.col.a, i % 3 ? 5 : 8, 0.95, seed + i / 16);
      for (let i = 0; i < 4; i++) mk('tongue', 'tongue', i % 2 ? this.col.b : this.col.a, 16, 0.75, seed + i * 0.8);
    } else {
      for (let i = 0; i < 12; i++) mk('shard', i % 2 ? 'spark' : 'mote', i % 3 ? this.col.b : this.col.a, i % 2 ? 9 : 6, 0.95, seed + i / 12);
      for (let i = 0; i < 5; i++) mk('mist', 'soft', 0xcfeeff, 90, 0.5, seed + i / 5);
      for (let i = 0; i < 4; i++) mk('orb', 'orb', this.col.a, 5, 0.9, seed + i / 4 * TAU);
    }
  }

  /** move the pool for time `t` (seconds) around a body standing at `p` (`h` = the body's drawn height) */
  update(t: number, p: AuraPlace) {
    if (!p.visible) { for (const b of this.bits) b.img.setVisible(false); return; }
    const rx = p.h * 0.55, ry = p.h * 0.14, cy = p.y - p.h * 0.45;
    let i = 0;
    for (const b of this.bits) {
      const n = i++;
      switch (b.kind) {
        case 'glow': {
          const br = 0.75 + 0.25 * Math.sin(t * 2.2 + b.ph * 3);
          b.img.setVisible(true).setPosition(p.x, cy + p.h * 0.05).setScale(b.base * (1 + 0.08 * Math.sin(t * 1.7 + b.ph))).setAlpha(b.a * br).setDepth(p.depth - 0.03);
          break;
        }
        case 'ember': {
          // rise from the back and flanks, sway, shrink and fade at the top
          const period = 1.3 + (n % 4) * 0.3, q = t / period + b.ph, k = q - Math.floor(q), cyc = Math.floor(q);
          const ox = Math.sin(cyc * 2.1 + n * 1.3) * rx * 0.9 + Math.sin(t * 2 + n) * 3;
          b.img.setVisible(true).setPosition(p.x + ox, p.y - p.h * 0.1 - k * p.h * 0.95).setScale(b.base * (1 - k * 0.55)).setRotation(k * 3)
            .setAlpha(Math.sin(k * Math.PI) * b.a).setDepth(p.depth + (Math.cos(cyc + n) > 0 ? 0.02 : -0.02));
          break;
        }
        case 'tongue': {
          const x = p.x + (n % 4 - 1.5) * rx * 0.35, fl = 0.8 + 0.3 * Math.sin(t * 7 + b.ph * 5);
          b.img.setVisible(true).setOrigin(0.5, 1).setPosition(x, cy - p.h * 0.18).setScale(b.base * 0.7, b.base * fl).setAlpha(b.a * (0.6 + 0.4 * Math.sin(t * 5 + b.ph))).setDepth(p.depth - 0.02);
          break;
        }
        case 'shard': {
          // drift down slowly, twinkle
          const period = 2.6 + (n % 3) * 0.5, q = t / period + b.ph, k = q - Math.floor(q), cyc = Math.floor(q);
          const ox = Math.sin(cyc * 1.9 + n * 2.1) * rx * 1.05;
          b.img.setVisible(true).setPosition(p.x + ox, cy - p.h * 0.55 + k * p.h * 1.0).setScale(b.base * (0.7 + 0.3 * Math.sin(t * 6 + n))).setRotation(t * 0.8 + n)
            .setAlpha(Math.sin(k * Math.PI) * b.a).setDepth(p.depth + (Math.cos(cyc + n) > 0 ? 0.02 : -0.02));
          break;
        }
        case 'mist': {
          const a = t * 0.35 + b.ph * TAU;
          b.img.setVisible(true).setPosition(p.x + Math.cos(a) * rx * 1.25, p.y - 2 + Math.sin(a) * ry).setScale(b.base * 1.4, b.base * 0.55).setAlpha(b.a * (0.7 + 0.3 * Math.sin(t + n)))
            .setDepth(p.depth + (Math.sin(a) > 0 ? 0.02 : -0.02));
          break;
        }
        case 'orb': {
          const a = b.ph + t * 1.1, s = Math.sin(a);
          b.img.setVisible(true).setPosition(p.x + Math.cos(a) * rx * 0.9, cy + s * ry * 1.4).setScale(b.base * (s > 0 ? 1 : 0.8)).setAlpha(b.a * (s > 0 ? 1 : 0.5)).setDepth(p.depth + (s > 0 ? 0.02 : -0.02));
          break;
        }
      }
    }
  }

  get size() { return this.bits.length; }

  destroy() { for (const b of this.bits) b.img.destroy(); this.bits = []; }
}
