import Phaser from 'phaser';
import { audio } from '../audio/sfx';
import { COL, Vfx } from './Vfx';

/**
 * Per-skill effects for every non-basic, non-ultimate skill (heroes and enemies). Built from the
 * glow primitives in Vfx.ts, sized to ~40 px characters and placed on the body they belong to:
 * weapon trails follow the swing arc around the shoulder, impacts sit at the contact point, ground
 * effects lie on the floor under the feet. Durations are simulation ms (scene tweens follow game
 * speed), so wind-up effects end exactly when the engine resolves the skill.
 */
export interface FxUnit { x: number; y: number; face: 1 | -1; boss: boolean; side: 'p' | 'e' }

const BROWN = [0x8a6a4a, 0x5a4030, 0xc0a080];
const THORN = 0x6adf4a, BLOOD = 0xff3048, BONE = 0xeee6cf, LEAF = 0x8cf070;
/** card aura colours where a class's aura differs from its fx family (see the knight cards) */
const RUNE_GOLD = 0xffc850, SOUL_TEAL = 0x5ff0c8, AEGIS_TEAL = 0x5ff0c8, DUAL_VIOLET = 0xc38cff;

/** body centre height and the point on the body facing an attacker */
const midY = (u: FxUnit) => u.y - (u.boss ? 34 : 22);
const contactX = (t: FxUnit, from: FxUnit) => t.x - Math.sign(t.x - from.x || -from.face) * (t.boss ? 14 : 7);

export class SkillFx {
  constructor(private scene: Phaser.Scene, private vfx: Vfx) {}

  private get tw() { return this.scene.tweens; }

  // ------------------------------------------------------------------ building blocks
  /** weapon trail: a thin arc sweeping around the shoulder from `a0` to `a1` (radians, art facing right) */
  sweep(u: FxUnit, tint: number, r = 26, a0 = -2.0, a1 = 0.5, dur = 110, width = 1, oy = 30) {
    const cx = u.x + u.face * 2, cy = u.y - oy;
    const flip = u.face < 0;
    const s = r / 80;
    const ang = (a: number) => (flip ? Math.PI - a : a);
    const im = this.vfx.img('arc', cx, cy, { sx: s, sy: s * width, tint, rot: ang(a0), flip: false });
    if (flip) im.setFlipY(true);
    const core = this.vfx.img('arc', cx, cy, { sx: s * 0.97, sy: s * 0.97 * width, tint: 0xffffff, rot: ang(a0), alpha: 0.7 });
    if (flip) core.setFlipY(true);
    this.tw.add({ targets: [im, core], rotation: ang(a1), duration: dur, ease: 'Cubic.easeOut' });
    this.tw.add({ targets: [im, core], alpha: 0, delay: dur * 0.7, duration: dur * 1.4, onComplete: () => { im.destroy(); core.destroy(); } });
  }

  /** spikes erupting out of the ground (roots / thorns / bone), then sinking back */
  spikes(x: number, y: number, tint: number, n = 3, h = 22, spread = 12, delay = 0, hold = 380, lean = 0.35) {
    for (let i = 0; i < n; i++) {
      const k = n === 1 ? 0 : i / (n - 1) - 0.5;
      const sx = x + k * spread * 2 + ((i * 7) % 5 - 2), sy = y + ((i * 5) % 3 - 1) * 2;
      const hh = h * (0.7 + 0.3 * Math.cos(k * Math.PI));
      const im = this.vfx.img('thorn', sx, sy + 2, { sx: 0.22, sy: 0.01, tint, oy: 1, rot: k * lean * 2, depth: sy + 0.6, alpha: 0.95 });
      this.tw.add({ targets: im, scaleY: hh / 128, delay: delay + i * 35, duration: 120, ease: 'Back.easeOut' });
      this.tw.add({ targets: im, scaleY: 0.01, alpha: 0, delay: delay + i * 35 + 120 + hold, duration: 260, ease: 'Quad.easeIn', onComplete: () => im.destroy() });
    }
    this.vfx.after(delay, () => this.debris(x, y, BROWN, 6));
  }

  /** cracks spreading on the floor (flattened), fading slowly */
  crack(x: number, y: number, tint: number, size = 1, dur = 700) {
    const im = this.vfx.img('crack', x, y, { sx: 0.05, sy: 0.02, tint, depth: y - 3, alpha: 0.9 });
    this.tw.add({ targets: im, scaleX: 0.42 * size, scaleY: 0.15 * size, duration: 120, ease: 'Expo.easeOut' });
    this.tw.add({ targets: im, alpha: 0, delay: dur * 0.5, duration: dur * 0.5, onComplete: () => im.destroy() });
  }

  /** chunks of floor kicked up on landing */
  debris(x: number, y: number, tint: number | number[] = BROWN, n = 8) {
    this.vfx.burst(x, y - 2, { tex: 'shard', n, tint, speed: [40, 120], angle: [205, 335], gravity: 420, life: [300, 520], scale: [0.4, 0.2], rotate: true });
  }

  /** bright directional spark where a blow or a bolt lands */
  spark(x: number, y: number, tint: number, dir: number, size = 1) {
    this.vfx.star(x, y, tint, 0.55 * size, 220);
    this.vfx.burst(x, y, { tex: 'streak', n: 5, tint: [tint, 0xffffff], speed: [80, 170], angle: dir > 0 ? [-35, 35] : [145, 215], life: [110, 220], scale: [0.25 * size, 0] });
  }

  /** a protective hex panel in front of a unit */
  shieldPanel(x: number, y: number, tint: number, dir: number, hold = 520) {
    const px = x + dir * 10;
    const im = this.vfx.img('hexcell', px, y - 24, { sx: 0.02, sy: 0.3, tint, alpha: 0.95, depth: y + 0.7 });
    this.tw.add({ targets: im, scaleX: 0.16, duration: 140, ease: 'Back.easeOut' });
    this.tw.add({ targets: im, alpha: 0.55, yoyo: true, repeat: 2, duration: hold / 6, delay: 140 });
    this.tw.add({ targets: im, alpha: 0, scaleX: 0.02, delay: 140 + hold, duration: 200, onComplete: () => im.destroy() });
    this.vfx.burst(px, y - 24, { n: 6, tint: [tint, 0xffffff], speed: [20, 60], life: [200, 360], scale: [0.35, 0], spread: 10 });
  }

  /** a dome of light closing over a unit, hex cells glinting on its surface */
  dome(x: number, y: number, tint: number, r = 20, delay = 0, hold = 600) {
    const cy = y - r * 0.9;
    // a crisp shell: the ring outline only (no fill over the body); hex cells glint on its surface
    const d = this.vfx.x('ring', x, cy, r * 2, { tint, alpha: 0 });
    const s = d.scaleX;
    d.setScale(s * 0.05);
    this.tw.add({ targets: d, scaleX: s, scaleY: s * 1.15, alpha: 0.95, delay, duration: 180, ease: 'Back.easeOut' });
    for (let i = 0; i < 4; i++) {
      const a = -Math.PI * (0.2 + 0.2 * i);
      this.vfx.after(delay + 120 + i * 70, () => {
        const h = this.vfx.img('hexcell', x + Math.cos(a) * r * 0.8, cy + Math.sin(a) * r * 0.9, { scale: 0.09, tint, alpha: 0.75 });
        this.tw.add({ targets: h, alpha: 0, scale: 0.12, duration: 320, onComplete: () => h.destroy() });
      });
    }
    this.tw.add({ targets: d, alpha: 0, delay: delay + 180 + hold, duration: 300, onComplete: () => d.destroy() });
    this.vfx.ring(x, y, tint, r * 1.4, 420);
  }

  /** two wings unfolding behind a caster's shoulders */
  wings(u: FxUnit, tint: number, dur: number) {
    const y = u.y - 32;
    for (const side of [-1, 1]) {
      const w = this.vfx.img('wing', u.x - u.face * 2, y, { sx: 0.01, sy: 0.24, tint, alpha: 0.9, ox: 0.94, oy: 0.78, depth: u.y - 0.5 });
      if (side > 0) w.setFlipX(true).setOrigin(0.06, 0.78);
      this.tw.add({ targets: w, scaleX: 0.24, duration: Math.min(260, dur * 0.5), ease: 'Back.easeOut' });
      this.tw.add({ targets: w, angle: side * -8, yoyo: true, duration: dur * 0.35, delay: dur * 0.3 });
      this.tw.add({ targets: w, alpha: 0, delay: dur, duration: 300, onComplete: () => w.destroy() });
    }
  }

  /** feathers drifting down onto a unit */
  feathers(x: number, y: number, n = 4, tint = 0xfff2d0) {
    for (let i = 0; i < n; i++) {
      const fx = x + (i - n / 2) * 7, fy = y - 70 - (i % 2) * 10;
      const f = this.vfx.img('feather', fx, fy, { scale: 0.22, tint, alpha: 0, rot: (i % 2 ? 0.6 : -0.6) });
      this.tw.add({ targets: f, alpha: 0.95, duration: 120, delay: i * 60 });
      this.tw.add({ targets: f, y: y - 18, x: fx + (i % 2 ? 6 : -6), rotation: (i % 2 ? -0.5 : 0.5), delay: i * 60, duration: 620, ease: 'Sine.easeInOut' });
      this.tw.add({ targets: f, alpha: 0, delay: i * 60 + 520, duration: 220, onComplete: () => f.destroy() });
    }
  }

  /** warm light rising out of the ground under a unit: a hard-sided pillar behind the body, motes climbing */
  warmRise(x: number, y: number, tint: number, h = 46) {
    this.vfx.pillar(x, y, tint, 14, h, 680);
    this.vfx.ring(x, y, tint, 15, 420);
    this.vfx.burst(x, y - 6, { tex: 'mote', n: 8, tint: [tint, 0xfff2b0], speed: [8, 30], angle: [255, 285], gravity: -140, life: [500, 800], spread: 9, scale: [0.9, 0.2] });
  }

  /** leaves spiralling up around a unit */
  leaves(x: number, y: number, n = 6) {
    for (let i = 0; i < n; i++) {
      const p = { t: 0 };
      const l = this.vfx.img('leaf', x, y, { scale: 0.28, tint: i % 2 ? LEAF : 0xd0ff90, alpha: 0 });
      const ph = i / n * Math.PI * 2;
      this.tw.add({ targets: p, t: 1, delay: i * 45, duration: 700, ease: 'Sine.easeOut',
        onUpdate: () => {
          const a = ph + p.t * Math.PI * 2.2;
          l.setPosition(x + Math.cos(a) * 13 * (1 - p.t * 0.4), y - 4 - p.t * 44 + Math.sin(a) * 3);
          l.setDepth(y + (Math.sin(a) > 0 ? 0.6 : -0.6)).setRotation(a).setAlpha(Math.sin(p.t * Math.PI));
        },
        onComplete: () => l.destroy() });
    }
  }

  /** spores bursting around a unit: small hard pods popping at its sides, a ring on the floor, motes drifting */
  cloud(x: number, y: number, tint: number, size = 1) {
    this.vfx.ring(x, y, tint, 20 * size, 480);
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * Math.PI * 2 + 0.3;
      // pods sit around the silhouette's edge, never on the face / chest
      const px = x + Math.cos(a) * 15 * size, py = y - 18 - Math.sin(a) * 12 * size;
      const c = this.vfx.x('orb', px, py, 6 * size, { tint, alpha: 0 });
      const s0 = c.scaleX;
      c.setScale(s0 * 0.2);
      this.tw.add({ targets: c, scale: s0, alpha: 1, y: py - 4, delay: i * 50, duration: 220, ease: 'Back.easeOut' });
      this.tw.add({ targets: c, alpha: 0, scale: s0 * 1.6, delay: 320 + i * 50, duration: 200, onComplete: () => c.destroy() });
      this.vfx.after(320 + i * 50, () => this.vfx.burst(px, py, { tex: 'mote', n: 3, tint: [tint, 0xd0ff90], speed: [20, 50], life: [200, 380], scale: [0.7, 0] }));
    }
    this.vfx.burst(x, y - 10, { tex: 'mote', n: 8, tint: [tint, 0xd0ff90, 0x3a7a20], speed: [6, 28], gravity: -30, life: [500, 900], spread: 14 * size, scale: [0.8, 0] });
  }

  /** binding: rings tightening around the body */
  bind(x: number, y: number, tint: number) {
    for (let i = 0; i < 3; i++) {
      const r = this.vfx.img('ring', x, y - 10 - i * 11, { sx: 0.2, sy: 0.07, tint, alpha: 0 });
      this.tw.add({ targets: r, scaleX: 0.1, scaleY: 0.035, alpha: 0.95, delay: i * 70, duration: 200, ease: 'Back.easeIn' });
      this.tw.add({ targets: r, alpha: 0, delay: 500 + i * 70, duration: 300, onComplete: () => r.destroy() });
    }
  }

  /** motes pulled from one point into another (soul drain, gathering energy) */
  stream(x0: number, y0: number, x1: number, y1: number, tint: number | number[], n = 7, dur = 380, delay = 0) {
    const tints = Array.isArray(tint) ? tint : [tint];
    for (let i = 0; i < n; i++) {
      const o = this.vfx.x('mote', x0, y0, 9, { tint: tints[i % tints.length], alpha: 0 });
      const mx = (x0 + x1) / 2 + ((i * 13) % 21 - 10), my = Math.min(y0, y1) - 8 - (i % 3) * 6;
      const k = { t: 0 };
      this.tw.add({ targets: k, t: 1, delay: delay + i * 40, duration: dur, ease: 'Sine.easeIn',
        onStart: () => o.setAlpha(1),
        onUpdate: () => { const a = 1 - k.t; o.setPosition(a * a * x0 + 2 * a * k.t * mx + k.t * k.t * x1, a * a * y0 + 2 * a * k.t * my + k.t * k.t * y1); },
        onComplete: () => o.destroy() });
    }
  }

  /** a gathering of light into a point during a wind-up */
  gather(x: number, y: number, tint: number, dur: number, r = 18) {
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2;
      const o = this.vfx.x('mote', x + Math.cos(a) * r, y + Math.sin(a) * r, 9, { tint, alpha: 0, rot: a + Math.PI / 2 });
      this.tw.add({ targets: o, x, y, alpha: 1, delay: i * dur * 0.06, duration: dur * 0.6, ease: 'Quad.easeIn', onComplete: () => o.destroy() });
    }
    // the gathered point: a small hard orb inside a turning spark (grows to ~16 px)
    const c = this.vfx.x('orb', x, y, 10, { tint, alpha: 0.95 });
    const k = this.vfx.x('spark', x, y, 22, { tint, alpha: 0.9 });
    const cs = c.scaleX, ks = k.scaleX;
    c.setScale(cs * 0.2); k.setScale(ks * 0.2);
    this.tw.add({ targets: c, scale: cs, duration: dur, ease: 'Quad.easeIn', onComplete: () => c.destroy() });
    this.tw.add({ targets: k, scale: ks, rotation: 1.2, duration: dur, ease: 'Quad.easeIn', onComplete: () => k.destroy() });
  }

  /** a flower of petals opening around a point */
  bloom(x: number, y: number, tint: number, r = 1, n = 10, dur = 900) {
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2;
      const p = this.vfx.img('petal', x, y, { sx: 0.3 * r, sy: 0.01, tint: i % 2 ? tint : 0xff7ab8, oy: 1, rot: a, alpha: 0.9 });
      this.tw.add({ targets: p, scaleY: 0.55 * r, delay: i * 20, duration: 260, ease: 'Back.easeOut' });
      this.tw.add({ targets: p, rotation: a + 0.5, alpha: 0, delay: dur * 0.55, duration: dur * 0.45, onComplete: () => p.destroy() });
    }
    this.vfx.flare(x, y, tint, 0.8 * r, dur * 0.6);
  }

  // ------------------------------------------------------------------ per-skill: wind-up (cast event)
  /** effects that run during the engine wind-up; `ms` = wind-up in simulation ms */
  windup(skill: string, u: FxUnit, targets: FxUnit[], ms: number): boolean {
    const hand = { x: u.x + u.face * 12, y: u.y - 30 };
    switch (skill) {
      case 'SK_SWORD_01': // blade glint at the top of the crouch
        this.vfx.after(ms * 0.15, () => this.vfx.star(u.x - u.face * 4, u.y - 44, COL.gold, 0.45, 240));
        break;
      case 'SK_DARK_01': // blood is drawn up into the blade
        this.stream(u.x, u.y - 18, u.x - u.face * 2, u.y - 44, [BLOOD, COL.dark], 6, ms * 0.5);
        break;
      case 'SK_BOW_01': case 'SK_XBOW_01': // energy gathers at the string / bolt tip
        this.gather(hand.x + u.face * 4, hand.y + 2, skill === 'SK_BOW_01' ? COL.gold : COL.steel, ms * 0.9, 16);
        break;
      case 'SK_HOLY_01': { // a halo kindles above the paladin's raised hand
        const h = this.vfx.img('ring', u.x + u.face * 4, u.y - 52, { sx: 0.01, sy: 0.004, tint: COL.gold, alpha: 0.95 });
        this.tw.add({ targets: h, scaleX: 0.1, scaleY: 0.035, duration: ms * 0.5, ease: 'Back.easeOut' });
        this.tw.add({ targets: h, alpha: 0, delay: ms, duration: 200, onComplete: () => h.destroy() });
        break;
      }
      case 'SK_RUNE_01': // the tablet's runes gather gold light at the raised mace
        this.gather(hand.x + u.face * 4, hand.y - 4, RUNE_GOLD, ms * 0.9, 14);
        break;
      case 'SK_ARC_01':
        this.gather(u.x + u.face * 6, u.y - 50, COL.arcane, ms * 0.95, 22);
        break;
      case 'SK_SERAPH_01':
        this.wings(u, 0xfff2d0, ms + 200);
        break;
      case 'SK_DEATH_01':
        if (targets[0]) this.vfx.runes(targets[0].x, targets[0].y, SOUL_TEAL, 20, ms + 500, -1.5);
        break;
      case 'SK_AEGIS_01': case 'SK_SHIELD_01': case 'E_BONEGUARD':
        this.vfx.flare(u.x + u.face * 8, u.y - 26, skill === 'E_BONEGUARD' ? BONE : skill === 'SK_AEGIS_01' ? AEGIS_TEAL : COL.holy, 0.35, ms);
        break;
      case 'E_SPORE_CLOUD': // the shaman inhales spores into its staff
        this.gather(hand.x, hand.y - 10, COL.poison, ms * 0.9, 16);
        break;
      case 'E_MOSS_MEND':
        if (targets[0]) this.vfx.runes(targets[0].x, targets[0].y, LEAF, 16, ms + 400, 1);
        break;
      case 'E_ROOT_SLAM':
        this.vfx.after(ms * 0.3, () => this.crack(u.x + u.face * 18, u.y, THORN, 0.5, ms));
        break;
      // boss telegraphs: show where the move will land for the whole wind-up
      case 'BW_ROOT_SNARE':
        for (const t of targets) this.crack(t.x, t.y, THORN, 0.6, ms + 200);
        break;
      case 'BW_THORN_LANCE':
        if (targets[0]) this.vfx.ring(targets[0].x, targets[0].y, THORN, 26, ms);
        this.vfx.burst(u.x + u.face * 30, u.y - 4, { tex: 'shard', n: 8, tint: BROWN, speed: [10, 40], angle: [220, 320], gravity: 200, life: [300, 500] });
        break;
      case 'BW_BRIAR_BLOOM':
        this.gather(u.x, u.y - 60, 0xff7ab8, ms * 0.95, 30);
        break;
      case 'BW_BRIAR_CLEAVE': case 'E_THORN_CHARGE':
        this.vfx.after(ms * 0.5, () => this.vfx.star(u.x + u.face * 10, u.y - 60, THORN, 0.6, 260));
        break;
      default: return false;
    }
    return true;
  }

  // ------------------------------------------------------------------ per-skill: release (strike event)
  /** returns true when the skill's look is fully handled here (the scene skips its generic fx) */
  strike(skill: string, u: FxUnit, targets: FxUnit[]): boolean {
    const t0 = targets[0];
    const f = u.face;
    switch (skill) {
      case 'SK_SWORD_01': { // overhead leap cleave: golden arc over the shoulder, landing cracks the floor
        this.sweep(u, COL.gold, 30, -2.3, 0.7, 120, 1.1);
        this.crack(u.x + f * 10, u.y, COL.gold, 0.55);
        this.debris(u.x + f * 8, u.y);
        if (t0) this.spark(contactX(t0, u), midY(t0), COL.gold, f, t0.boss ? 1.3 : 1);
        audio.play('heavy');
        return true;
      }
      case 'SK_DARK_01': { // blood bargain: a crimson cut and its mirror, blood falling
        this.sweep(u, BLOOD, 30, -2.3, 0.7, 120, 1.1);
        this.crack(u.x + f * 10, u.y, COL.dark, 0.5);
        if (t0) {
          const x = contactX(t0, u), y = midY(t0);
          this.vfx.slash(x, y, BLOOD, 0.8, f, -0.4, 220);
          this.vfx.after(70, () => this.vfx.slash(x, y, COL.dark, 0.7, -f, 0.6, 200));
          this.vfx.burst(x, y, { tex: 'orb', n: 8, tint: [BLOOD, 0x801020], speed: [30, 90], angle: [190, 350], gravity: 380, life: [300, 520], scale: [0.3, 0.1] });
        }
        audio.play('heavy');
        return true;
      }
      case 'SK_DUAL_01': { // two quick cuts, opposite directions
        this.sweep(u, DUAL_VIOLET, 24, -1.9, 0.6, 80, 0.8);
        this.vfx.after(90, () => { this.sweep(u, COL.steel, 24, 0.8, -1.6, 80, 0.8); audio.play('slash'); });
        if (t0) {
          const x = contactX(t0, u), y = midY(t0);
          this.spark(x, y + 2, DUAL_VIOLET, f, 0.8);
          this.vfx.after(90, () => this.spark(x, y - 4, COL.steel, f, 0.8));
        }
        audio.play('slash');
        return true;
      }
      case 'SK_SHIELD_01': case 'E_BONEGUARD': { // a shield panel forms in front of the protected ally
        const bone = skill === 'E_BONEGUARD';
        for (const t of targets) {
          const dir = t.side === 'p' ? 1 : -1;
          if (bone) this.spikes(t.x + dir * 12, t.y, BONE, 3, 20, 6, 0, 420, 0.2);
          else this.shieldPanel(t.x, t.y, COL.holy, dir);
        }
        audio.play('barrier');
        return true;
      }
      case 'SK_AEGIS_01': // a dome over every ally
        targets.forEach((t, i) => this.dome(t.x, t.y, AEGIS_TEAL, t.boss ? 30 : 20, i * 50));
        audio.play('barrier');
        return true;
      case 'SK_HOLY_01': // warm light rising, a cross glint
        for (const t of targets) {
          this.warmRise(t.x, t.y, COL.gold);
          this.vfx.after(120, () => this.vfx.star(t.x, t.y - 46, 0xfff2b0, 0.5, 320));
        }
        audio.play('holy');
        return true;
      case 'SK_SERAPH_01':
        for (const t of targets) { this.feathers(t.x, t.y, 3); this.vfx.after(380, () => this.warmRise(t.x, t.y, 0xfff2b0, 34)); }
        audio.play('holy');
        return true;
      case 'SK_DEATH_01': { // a dark cut, then the soul is pulled out toward the knight
        if (!t0) return false;
        this.sweep(u, SOUL_TEAL, 26, -1.6, 0.6, 110, 0.9);
        const x = contactX(t0, u), y = midY(t0);
        this.vfx.slash(x, y, SOUL_TEAL, 0.8, f, 0.2, 220);
        this.stream(t0.x, y, u.x, u.y - 26, [SOUL_TEAL, 0x2a8a78, 0xffffff], 8, 420, 80);
        audio.play('heavy');
        return true;
      }
      case 'E_BITE': case 'E_REND': { // pounce: claw rake + spurt; rend adds a second rake
        if (!t0) return false;
        const x = contactX(t0, u), y = midY(t0);
        this.vfx.claw(x, y, COL.blood, 0.8, f);
        if (skill === 'E_REND') this.vfx.after(80, () => this.vfx.claw(x, y + 4, COL.poison, 0.7, -f));
        this.vfx.burst(x, y, { tex: 'orb', n: 6, tint: [BLOOD, COL.poison], speed: [30, 80], angle: [200, 340], gravity: 360, life: [260, 480], scale: [0.28, 0.1] });
        this.debris(u.x, u.y, BROWN, 5);
        audio.play('bite');
        return true;
      }
      case 'E_ROOT_SLAM': { // fist into the floor: roots burst up around the target
        this.crack(u.x + f * 14, u.y, THORN, 0.7);
        this.debris(u.x + f * 14, u.y, BROWN, 8);
        if (t0) this.spikes(t0.x, t0.y, THORN, 4, 24, 13, 60);
        audio.play('heavy');
        return true;
      }
      case 'E_THORN_CHARGE': case 'BW_BRIAR_CLEAVE': { // boss charge: huge thorned arc + thorns along the dash line
        this.sweep(u, THORN, 44, -2.4, 0.8, 140, 1.3, 46);
        this.crack(u.x + f * 16, u.y, THORN, 1);
        this.debris(u.x + f * 16, u.y, BROWN, 12);
        for (let i = 1; i <= 4; i++) this.spikes(u.x - f * i * 18, u.y + ((i % 2) ? 4 : -4), THORN, 2, 18, 5, i * 40, 260);
        if (t0) this.spark(contactX(t0, u), midY(t0), THORN, f, 1.2);
        audio.play('heavy');
        return true;
      }
      case 'E_SPORE_CLOUD': case 'BW_ROOT_SNARE': case 'BW_BRIAR_BLOOM':
        // anyRange spells land on everyone at strike time
        // the shaman's spores fly as projectiles: a puff at the staff now, a cloud on each arrival
        if (skill === 'E_SPORE_CLOUD') this.cloud(u.x + u.face * 14, u.y - 14, COL.poison, 0.6);
        if (skill === 'BW_ROOT_SNARE') targets.forEach((t, i) => this.spikes(t.x, t.y, THORN, 5, 30, 14, i * 50, 500));
        if (skill === 'BW_BRIAR_BLOOM') {
          this.bloom(u.x, u.y - 40, THORN, 1.0, 12, 1100);
          targets.forEach((t, i) => this.vfx.after(150 + i * 60, () => {
            this.spikes(t.x, t.y, THORN, 3, 22, 10, 0, 420);
            this.cloud(t.x, t.y, 0xff7ab8, 0.8);
            this.petalRain(t.x, t.y);
          }));
          this.scene.cameras.main.shake(260, 0.008);
        }
        audio.play('poison');
        return true;
      case 'BW_THORN_LANCE': { // a lance of thorns runs along the floor to the back line and impales
        if (!t0) return false;
        const n = 8;
        for (let i = 1; i <= n; i++) {
          const k = i / n;
          const x = u.x + (t0.x - u.x) * k, y = u.y + (t0.y - u.y) * k;
          this.spikes(x, y, THORN, 2, 12 + 14 * k, 4, i * 35, 220, 0.5);
        }
        this.vfx.after(n * 35 + 40, () => {
          this.spikes(t0.x, t0.y, THORN, 1, 46, 0, 0, 520);
          this.spark(t0.x, t0.y - 24, THORN, f, 1.2);
          audio.play('heavy');
        });
        audio.play('dash');
        return true;
      }
      case 'E_MOSS_MEND':
        for (const t of targets) { this.leaves(t.x, t.y); this.warmRise(t.x, t.y, LEAF, 34); }
        audio.play('heal');
        return true;
    }
    return false;
  }

  private petalRain(x: number, y: number) {
    for (let i = 0; i < 4; i++) {
      const p = this.vfx.img('petal', x - 12 + i * 8, y - 80, { scale: 0.14, tint: 0xff7ab8, alpha: 0.9, rot: i });
      this.tw.add({ targets: p, y: y - 10, x: p.x + (i % 2 ? 8 : -8), rotation: i + 2, duration: 700 + i * 60, ease: 'Sine.easeIn', onComplete: () => p.destroy() });
    }
  }

  // ------------------------------------------------------------------ per-skill: projectiles
  /** a projectile body for skills with their own look (scene moves `obj`; call `done` on arrival) */
  projectile(skill: string, x: number, y: number): { obj: Phaser.GameObjects.Image; done: () => void } | undefined {
    switch (skill) {
      case 'SK_BOW_01': case 'SK_XBOW_01': {
        const heavy = skill === 'SK_XBOW_01';
        const tint = heavy ? COL.steel : COL.gold;
        const head = this.vfx.img('streak', x, y, { sx: heavy ? 0.5 : 0.42, sy: heavy ? 0.9 : 0.6, tint, ox: 0.85 });
        const tr = this.vfx.trail(head, 'streak', [tint, 0xffffff], heavy ? 0.35 : 0.28, 12, 220);
        if (heavy) { this.vfx.burst(x, y, { tex: 'shard', n: 4, tint: 0x9a9aa8, speed: [10, 30], life: [300, 500], scale: [0.3, 0], alpha: 0.6 }); }
        return { obj: head, done: () => { tr.stop(); head.destroy(); } };
      }
      case 'SK_ARC_01': {
        const o = this.vfx.x('orb', x, y, 13, { tint: COL.arcane });
        this.tw.add({ targets: o, angle: 360, duration: 400, repeat: -1 });
        const tr = this.vfx.trail(o, 'mote', [COL.arcane, 0xffffff], 0.75, 26, 240, [2, 12]);
        return { obj: o, done: () => { tr.stop(); o.destroy(); } };
      }
    }
    return undefined;
  }

  /** a projectile of this skill arrives (the damage event at its target) */
  arrive(skill: string, t: FxUnit, from: FxUnit) {
    const y = midY(t), dir = Math.sign(t.x - from.x) || 1;
    switch (skill) {
      case 'SK_BOW_01': this.spark(t.x - dir * 5, y, COL.gold, dir, 0.9); break;
      case 'SK_XBOW_01':
        this.spark(t.x - dir * 5, y, COL.steel, dir, 1.2);
        this.vfx.burst(t.x, y, { tex: 'shard', n: 6, tint: [0xffffff, COL.steel], speed: [100, 180], angle: dir > 0 ? [-20, 20] : [160, 200], life: [120, 240], scale: [0.4, 0] });
        audio.play('heavy', 0, 0.7);
        break;
      case 'SK_RUNE_01': this.bind(t.x, t.y, RUNE_GOLD); this.vfx.runes(t.x, t.y, RUNE_GOLD, 18, 800, 2); break;
      case 'SK_ARC_01': this.vfx.shock(t.x, y, COL.arcane, 14, 240); this.vfx.star(t.x, y, COL.arcane, 0.5, 220); break;
      case 'E_SPORE_CLOUD': this.cloud(t.x, t.y, COL.poison); break;
      default: return false;
    }
    return true;
  }
}
