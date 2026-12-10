import Phaser from 'phaser';
import { crispKey, crispScale, prepareCrisp, type CrispName } from './CrispTex';

/**
 * Battle VFX built from shaped light: the crisp vocabulary in CrispTex.ts (rings, shockwaves, rune
 * circles, flame tongues, aura rings, pillars, ray bursts, sparks, motes) plus the shaped glow textures
 * from art/glow.py (slash, arc, claw, thorn, crack, feather, ...), all drawn with additive blending on
 * top of the pixel-art world. Soft radial glows are never the effect itself: at most a small, faint
 * under-layer no larger than the shape it supports, and never over a character's body.
 *
 * All durations are in *simulation* milliseconds: they run on scene tweens, whose timeScale the battle
 * scene keeps equal to game speed x slow-motion, so effects land exactly when the engine resolves the hit.
 */

export const GLOW_KEYS = [
  'flare', 'star', 'ring', 'slash', 'beam', 'runes', 'streak', 'orb', 'flame', 'shard', 'claw',
  'lion_gold', 'dhead_gold', 'dseg_gold', 'dtail_gold', 'dclaw_gold',
  'dhead_fire', 'dseg_fire', 'dtail_fire', 'dclaw_fire', 'sword_dark',
  'arc', 'thorn', 'feather', 'wing', 'hexcell', 'leaf', 'crack', 'petal',
] as const;


export const COL = {
  white: 0xffffff, gold: 0xffc850, fire: 0xff6a20, holy: 0x9fe8ff, arcane: 0xb47cff,
  dark: 0xc040ff, blood: 0xff2a48, poison: 0x7cf04a, heal: 0x8affa8, steel: 0xcfe0ff, red: 0xff4030,
};

const ADD = Phaser.BlendModes.ADD;
const OVERLAY = Phaser.TintModes.OVERLAY;
const TOP = 4300;

/**
 * Particle textures: the old soft blobs map onto crisp shapes (orb -> diamond mote, flame -> flame
 * tongue, flare -> spark) with a scale factor that keeps the visible size about the same.
 */
const PARTICLE: Record<string, [string, number]> = {
  orb: [crispKey('mote'), 1.1], flare: [crispKey('mote'), 1.3], flame: [crispKey('tongue'), 0.75],
  mote: [crispKey('mote'), 1], plus: [crispKey('plus'), 1], tongue: [crispKey('tongue'), 1], spark: [crispKey('spark'), 1],
};
const texOf = (t: string): [string, number] => PARTICLE[t] ?? [`g_${t}`, 1];

interface ImgOpts { scale?: number; sx?: number; sy?: number; tint?: number; alpha?: number; depth?: number; rot?: number; ox?: number; oy?: number; flip?: boolean }
interface BurstOpts { tex?: string; n?: number; tint?: number | number[]; speed?: [number, number]; life?: [number, number]; scale?: [number, number];
  angle?: [number, number]; gravity?: number; depth?: number; alpha?: number; spread?: number; rotate?: boolean }

/** a running telegraph aura (see Vfx.telegraph): `release()` fires the flash early, `stop()` ends it quietly */
export interface AuraHandle { follow(x: number, y: number): void; release(): void; stop(): void }

export class Vfx {
  private emitters = new Set<Phaser.GameObjects.Particles.ParticleEmitter>();
  timeScale = 1;

  constructor(private scene: Phaser.Scene, private layer: Phaser.GameObjects.Layer) {}

  static prepareTextures(scene: Phaser.Scene) {
    for (const k of GLOW_KEYS) scene.textures.get(`g_${k}`).setFilter(Phaser.Textures.FilterMode.LINEAR);
    prepareCrisp(scene);
  }

  update(scale: number) {
    this.timeScale = scale;
    for (const e of this.emitters) e.timeScale = scale;
  }

  clear() {
    for (const e of this.emitters) e.destroy();
    this.emitters.clear();
  }

  private get tw() { return this.scene.tweens; }

  // ------------------------------------------------------------------ primitives
  after(ms: number, fn: () => void) {
    this.tw.addCounter({ from: 0, to: 1, duration: Math.max(1, ms), onComplete: fn });
  }

  /** a shaped glow texture from art/glow.py (`g_<key>`); the old blob keys are routed to crisp pieces */
  img(key: string, x: number, y: number, o: ImgOpts = {}): Phaser.GameObjects.Image {
    if (key === 'orb') return this.x('orb', x, y, 30 * (o.scale ?? 1), o);
    if (key === 'flare') return this.x('spark', x, y, 64 * (o.scale ?? 1), o);
    if (key === 'flame') return this.x('tongue', x, y, 40 * (o.scale ?? 1), o);
    const im = this.scene.add.image(x, y, `g_${key}`).setBlendMode(ADD)
      .setScale((o.sx ?? 1) * (o.scale ?? 1), (o.sy ?? 1) * (o.scale ?? 1))
      .setTint(o.tint ?? 0xffffff).setAlpha(o.alpha ?? 1).setDepth(o.depth ?? TOP).setRotation(o.rot ?? 0)
      .setOrigin(o.ox ?? 0.5, o.oy ?? 0.5).setFlipX(!!o.flip);
    this.layer.add(im);
    return im;
  }

  /**
   * A crisp piece `w` world px wide (sx / sy stretch it, `scale` is ignored). Tinted in OVERLAY mode so the
   * texture's grey ramp renders as deep tint -> tint -> white core.
   */
  x(name: CrispName, x: number, y: number, w: number, o: ImgOpts = {}): Phaser.GameObjects.Image {
    const s = crispScale(this.scene, name, w);
    const im = this.scene.add.image(x, y, crispKey(name)).setBlendMode(ADD)
      .setScale(s * (o.sx ?? 1), s * (o.sy ?? 1))
      .setTint(o.tint ?? 0xffffff).setTintMode(OVERLAY).setAlpha(o.alpha ?? 1).setDepth(o.depth ?? TOP).setRotation(o.rot ?? 0)
      .setOrigin(o.ox ?? 0.5, o.oy ?? 0.5).setFlipX(!!o.flip);
    this.layer.add(im);
    return im;
  }

  /** scale up + fade out, then destroy (shaped textures only) */
  pop(key: string, x: number, y: number, size: number, tint: number, dur = 300, o: ImgOpts = {}) {
    const im = this.img(key, x, y, { ...o, scale: size * 0.4, tint });
    const sx = im.scaleX, sy = im.scaleY;
    this.tw.add({ targets: im, scaleX: sx / 0.4, scaleY: sy / 0.4, duration: dur * 0.35, ease: 'Quad.easeOut' });
    this.tw.add({ targets: im, alpha: 0, delay: dur * 0.3, duration: dur * 0.7, onComplete: () => im.destroy() });
    return im;
  }

  /** a crisp piece that grows from `from` to `to` (x its width) while it fades out */
  xpop(name: CrispName, x: number, y: number, w: number, tint: number, dur: number, o: ImgOpts & { from?: number; to?: number; spin?: number } = {}) {
    const im = this.x(name, x, y, w, { ...o, tint });
    const sx = im.scaleX, sy = im.scaleY, f = o.from ?? 0.4, t = o.to ?? 1;
    im.setScale(sx * f, sy * f);
    this.tw.add({ targets: im, scaleX: sx * t, scaleY: sy * t, rotation: im.rotation + (o.spin ?? 0), duration: dur, ease: 'Cubic.easeOut' });
    this.tw.add({ targets: im, alpha: 0, delay: dur * 0.35, duration: dur * 0.65, onComplete: () => im.destroy() });
    return im;
  }

  burst(x: number, y: number, o: BurstOpts = {}) {
    const life = o.life ?? [260, 520];
    const [tex, k] = texOf(o.tex ?? 'shard');
    const em = this.scene.add.particles(x, y, tex, {
      speed: { min: o.speed?.[0] ?? 40, max: o.speed?.[1] ?? 140 },
      angle: { min: o.angle?.[0] ?? 0, max: o.angle?.[1] ?? 360 },
      lifespan: { min: life[0], max: life[1] },
      scale: { start: (o.scale?.[0] ?? 0.5) * k, end: (o.scale?.[1] ?? 0) * k },
      alpha: { start: o.alpha ?? 1, end: 0 },
      gravityY: o.gravity ?? 0,
      tint: o.tint ?? 0xffffff,
      rotate: o.rotate ? { min: 0, max: 360 } : 0,
      blendMode: ADD,
      emitting: false,
    });
    if (o.spread) em.addEmitZone({ type: 'random', source: new Phaser.Geom.Circle(0, 0, o.spread), quantity: 1 } as Phaser.Types.GameObjects.Particles.EmitZoneData);
    em.setDepth(o.depth ?? TOP + 1);
    em.timeScale = this.timeScale;
    this.layer.add(em);
    this.emitters.add(em);
    em.explode(o.n ?? 12);
    this.after(life[1] + 50, () => { this.emitters.delete(em); em.destroy(); });
    return em;
  }

  /** continuous particle trail following a game object; call stop() on the result */
  trail(target: Phaser.GameObjects.Components.Transform, tex: string, tint: number | number[], scale = 0.45, freq = 22, life = 380, speed: [number, number] = [5, 30]) {
    const [key, k] = texOf(tex);
    const em = this.scene.add.particles(0, 0, key, {
      follow: target, frequency: freq, lifespan: life,
      speed: { min: speed[0], max: speed[1] }, angle: { min: 0, max: 360 },
      scale: { start: scale * k, end: 0 }, alpha: { start: 0.9, end: 0 }, tint, blendMode: ADD,
    });
    em.setDepth(TOP - 1);
    em.timeScale = this.timeScale;
    this.layer.add(em);
    this.emitters.add(em);
    return {
      em,
      stop: () => { em.stop(); this.after(life + 60, () => { this.emitters.delete(em); em.destroy(); }); },
    };
  }

  // ------------------------------------------------------------------ building blocks
  /**
   * A glint where light hits: a crisp 4-point spark that turns as it opens, a thin ring snapping out
   * around it. `size` 1 = the old character-sized flash (~34 px spark).
   */
  flare(x: number, y: number, tint: number, size = 1, dur = 280) {
    this.xpop('spark', x, y, 34 * size, tint, dur, { from: 0.35, to: 1, spin: 0.35, rot: ((x * 7) % 5) * 0.12 });
    if (size >= 0.3) this.xpop('ring', x, y, 30 * size, tint, dur * 0.9, { from: 0.3, to: 1, alpha: 0.85 });
  }

  /** a bright star glint (crits, ignitions) */
  star(x: number, y: number, tint: number, size = 1, dur = 360) {
    this.xpop('spark', x, y, 70 * size, tint, dur, { from: 0.3, to: 1, spin: 0.5 });
  }

  /** a ray burst: thin crisp rays around a point (big releases, breaks) */
  rays(x: number, y: number, tint: number, size = 1, dur = 360, depth?: number) {
    this.xpop('rays', x, y, 90 * size, tint, dur, { from: 0.35, to: 1.05, spin: 0.25, rot: ((x * 13) % 7) * 0.2, depth });
  }

  /** expanding ground ring (flattened for the side-view floor) */
  ring(x: number, y: number, tint: number, radius = 40, dur = 380, flat = 0.38) {
    const im = this.x('ring', x, y, radius * 2, { sy: flat, tint, depth: y + 1 });
    const sx = im.scaleX, sy = im.scaleY;
    im.setScale(sx * 0.1, sy * 0.1);
    this.tw.add({ targets: im, scaleX: sx, scaleY: sy, duration: dur, ease: 'Cubic.easeOut' });
    this.tw.add({ targets: im, alpha: 0, delay: dur * 0.35, duration: dur * 0.65, onComplete: () => im.destroy() });
  }

  /** upright shockwave ring around a point in the air */
  shock(x: number, y: number, tint: number, radius = 30, dur = 300, depth?: number) {
    this.xpop('shock', x, y, radius * 2, tint, dur, { from: 0.1, to: 1, depth });
  }

  slash(x: number, y: number, tint: number, size = 1, dir = 1, angle = 0, dur = 220) {
    const im = this.img('slash', x, y, { scale: size * 0.28, tint, flip: dir < 0, rot: angle * dir });
    im.setAlpha(0);
    this.tw.add({ targets: im, alpha: 1, duration: dur * 0.15 });
    this.tw.add({ targets: im, rotation: im.rotation + 0.5 * dir, scale: size * 0.34, duration: dur, ease: 'Quad.easeOut' });
    this.tw.add({ targets: im, alpha: 0, delay: dur * 0.45, duration: dur * 0.55, onComplete: () => im.destroy() });
    const core = this.img('slash', x, y, { scale: size * 0.22, tint: 0xffffff, flip: dir < 0, rot: angle * dir, alpha: 0.8 });
    this.tw.add({ targets: core, alpha: 0, rotation: core.rotation + 0.5 * dir, duration: dur * 0.6, onComplete: () => core.destroy() });
  }

  claw(x: number, y: number, tint: number, size = 1, dir = 1) {
    const im = this.img('claw', x, y, { scale: size * 0.3, tint, flip: dir < 0 });
    this.tw.add({ targets: im, scale: size * 0.38, alpha: 0, duration: 300, ease: 'Quad.easeOut', onComplete: () => im.destroy() });
  }

  /** a vertical pillar of light out of the ground: hard sides, opens wide, then narrows away */
  beam(x: number, groundY: number, tint: number, height = 150, width = 1, dur = 600) {
    const w = 20 * width;
    const im = this.x('pillar', x, groundY + 2, w, { sy: height / (w * 256 / 48), tint, oy: 1, depth: groundY + 0.5, alpha: 0.9 });
    const sx = im.scaleX;
    im.scaleX = sx * 0.2;
    this.tw.add({ targets: im, scaleX: sx, duration: dur * 0.2, ease: 'Quad.easeOut' });
    this.tw.add({ targets: im, scaleX: 0, alpha: 0, delay: dur * 0.45, duration: dur * 0.55, ease: 'Quad.easeIn', onComplete: () => im.destroy() });
    this.ring(x, groundY, tint, 16 * width + 8, dur * 0.6);
  }

  /** a light pillar standing on a unit for `dur` (buffs, heals, telegraph releases) */
  pillar(x: number, groundY: number, tint: number, w: number, h: number, dur: number, depth = groundY - 0.6) {
    const im = this.x('pillar', x, groundY + 2, w, { sy: h / (w * 256 / 48), tint, oy: 1, depth, alpha: 0 });
    const sx = im.scaleX;
    im.scaleX = sx * 0.3;
    this.tw.add({ targets: im, scaleX: sx, alpha: 0.85, duration: Math.min(180, dur * 0.3), ease: 'Back.easeOut' });
    this.tw.add({ targets: im, scaleX: 0, alpha: 0, delay: dur * 0.6, duration: dur * 0.4, ease: 'Quad.easeIn', onComplete: () => im.destroy() });
    return im;
  }

  /** rotating magic circle lying on the ground (a flattened container spins its child flat) */
  runes(x: number, y: number, tint: number, radius = 26, dur = 900, spin = 1, depth?: number, design: 'a' | 'b' | 'c' = 'a') {
    const im = this.x(`sigil_${design}`, 0, 0, radius * 2, { tint, depth: 0 });
    const box = this.scene.add.container(x, y, [im]).setDepth(depth ?? y - 3).setScale(0.2, 0.08).setAlpha(0);
    this.layer.add(box);
    this.tw.add({ targets: box, scaleX: 1, scaleY: 0.4, alpha: 1, duration: dur * 0.2, ease: 'Back.easeOut' });
    this.tw.add({ targets: im, rotation: spin * Math.PI, duration: dur });
    this.tw.add({ targets: box, alpha: 0, delay: dur * 0.7, duration: dur * 0.3, onComplete: () => box.destroy() });
    return box;
  }

  /** flame tongues licking up around a unit's feet, behind its body (depth just under the sprite) */
  tongues(x: number, groundY: number, tint: number, n = 6, r = 12, h = 22, dur = 520, depth = groundY - 0.6) {
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2 + 0.4;
      const tx = x + Math.cos(a) * r, ty = groundY + Math.sin(a) * r * 0.32;
      const front = Math.sin(a) > 0.2;
      const t = this.x('tongue', tx, ty, h * 0.5, { tint, oy: 1, depth: front ? groundY + 0.4 : depth, alpha: front ? 0.75 : 1, rot: Math.cos(a) * 0.25 });
      const sx = t.scaleX, sy = t.scaleY;
      t.setScale(sx * 0.6, 0.01);
      const d = i * dur * 0.06;
      this.tw.add({ targets: t, scaleY: sy * (front ? 0.6 : 1), scaleX: sx, delay: d, duration: dur * 0.3, ease: 'Back.easeOut' });
      this.tw.add({ targets: t, y: ty - h * 0.35, scaleY: 0.01, alpha: 0, delay: d + dur * 0.45, duration: dur * 0.5, ease: 'Quad.easeIn', onComplete: () => t.destroy() });
    }
  }

  // ------------------------------------------------------------------ composite effects
  /**
   * Hit spark at the contact point, sized to the struck unit (`size` 1 = a ~40 px character).
   * Kept small and short so the attacker's contact pose stays readable through it.
   */
  hit(x: number, y: number, tint: number, heavy = false, crit = false, size = 1, dir = 0) {
    this.xpop('spark', x, y, (heavy ? 30 : 20) * size, tint, heavy ? 220 : 150, { from: 0.4, to: 1, spin: 0.3, rot: ((x * 7) % 5) * 0.15 });
    const ang: [number, number] = dir > 0 ? [-60, 60] : dir < 0 ? [120, 240] : [0, 360];
    this.burst(x, y, { tex: 'shard', n: heavy ? 9 : 4, tint: [tint, 0xffffff], speed: [50, heavy ? 150 : 100], angle: ang, scale: [(heavy ? 0.45 : 0.35) * size, 0], life: [120, 280] });
    if (heavy) this.shock(x, y, tint, 16 * size, 200);
    if (crit) this.star(x, y, 0xfff2b0, 0.45 * size, 220); // ~30 px: a glint, not a cover
  }

  /** heal: a thin pillar rising behind the body, green plus-motes climbing out of the ground */
  heal(x: number, y: number) {
    this.pillar(x, y, COL.heal, 12, 46, 520);
    this.ring(x, y, COL.heal, 16, 420);
    this.burst(x, y - 4, { tex: 'plus', n: 7, tint: [COL.heal, 0xfff2b0], speed: [10, 30], angle: [255, 285], gravity: -110, life: [500, 800], scale: [0.85, 0.3], spread: 11 });
  }

  /** a departing soul: a small hard orb drifting up, shedding diamond motes */
  soul(x: number, y: number) {
    const o = this.x('orb', x, y, 11, { tint: COL.holy });
    const tr = this.trail(o, 'mote', [COL.holy, 0xffffff], 0.6, 45, 500, [4, 14]);
    this.tw.add({ targets: o, y: y - 70, x: x + 8, alpha: 0, duration: 1300, ease: 'Sine.easeOut', onComplete: () => { tr.stop(); o.destroy(); } });
  }

  /**
   * Power-up aura on a unit: a rune circle under the feet, a ring of flame tongues rising around the
   * body (drawn behind the sprite), motes climbing out of it.
   */
  aura(x: number, groundY: number, tint: number, dur = 800) {
    this.runes(x, groundY, tint, 26, dur, 1.5, undefined, 'b');
    this.auraRing(x, groundY, tint, 44, 40, dur);
    this.burst(x, groundY - 6, { tex: 'mote', n: 12, tint: [tint, 0xffffff], speed: [15, 45], angle: [250, 290], gravity: -120, life: [400, 800], spread: 14, scale: [1, 0.3] });
  }

  /** the aura flame ring standing on the floor behind a unit: rises, flickers, sinks */
  auraRing(x: number, groundY: number, tint: number, w = 44, h = 40, dur = 800, depth = groundY - 0.6) {
    const im = this.x('auraring', x, groundY + 4, w, { sy: h / (w * 112 / 192), tint, oy: 1, depth, alpha: 0 });
    const sx = im.scaleX, sy = im.scaleY;
    im.setScale(sx * 0.8, sy * 0.1);
    this.tw.add({ targets: im, scaleX: sx, scaleY: sy, alpha: 1, duration: Math.min(220, dur * 0.3), ease: 'Back.easeOut' });
    this.tw.add({ targets: im, scaleY: sy * 0.86, duration: 110, yoyo: true, repeat: Math.max(0, Math.floor(dur / 240) - 1), delay: Math.min(220, dur * 0.3), ease: 'Sine.easeInOut' });
    this.tw.add({ targets: im, alpha: 0, scaleY: sy * 1.2, delay: dur * 0.72, duration: dur * 0.28, onComplete: () => im.destroy() });
    return im;
  }

  /**
   * Boss telegraph / wind-up aura, held for `dur` (sim ms) and released with a flash:
   *  - a thorned rune circle on the floor that opens and brightens as the cast completes, an inner
   *    circle counter-turning inside it;
   *  - a ring of flame tongues rising around the silhouette, behind the sprite, growing taller;
   *  - motes and single tongues climbing off it, more as the cast nears;
   *  - on release: a crisp ray burst, a shockwave and a pillar flash.
   * Every piece sits on the floor or behind the body: the boss stays fully visible through it.
   */
  telegraph(x: number, groundY: number, tint: number, dur: number, size = 1, sigil?: string): AuraHandle {
    const objs: Phaser.GameObjects.GameObject[] = [];
    const R = 56 * size;
    const outer = this.x('sigil_c', 0, 0, R * 2, { tint, alpha: 0.7 });
    // a boss's own painted circle, when one is packed (CrispTex bossSigilKey)
    if (sigil && this.scene.textures.exists(sigil)) outer.setTexture(sigil).setDisplaySize(R * 2, R * 2);
    const inner = this.x('sigil_a', 0, 0, R * 1.3, { tint, alpha: 0.6 });
    inner.setScale(inner.scaleX * 0.15);
    const box = this.scene.add.container(x, groundY, [outer, inner]).setDepth(groundY - 3).setScale(0.6, 0.6 * 0.36);
    this.layer.add(box);
    objs.push(box);
    // the circle opens to full size and brightens over the wind-up: reads as a charge meter
    this.tw.add({ targets: box, scaleX: 1, scaleY: 0.36, duration: dur * 0.85, ease: 'Sine.easeOut' });
    this.tw.add({ targets: outer, alpha: 1, rotation: 0.9, duration: dur, ease: 'Quad.easeIn' });
    // the inner circle grows from the centre to fill the outer one: a charge meter on the floor
    this.tw.add({ targets: inner, alpha: 1, rotation: -1.6, scale: inner.scaleX / 0.15, duration: dur, ease: 'Sine.easeIn' });
    const ring = this.x('auraring', x, groundY + 8 * size, 150 * size, { sy: 1, tint, oy: 1, depth: groundY - 0.6, alpha: 0.6 });
    const rs = ring.scaleX;
    ring.setScale(rs, rs * 0.45);
    objs.push(ring);
    this.tw.add({ targets: ring, alpha: 1, scaleY: rs * 1.05, duration: dur * 0.9, ease: 'Sine.easeIn' });
    // flicker on top of the growth (scaleX only, so it never fights the rise); a mirrored copy fading in and
    // out against it makes the tongues shift like fire
    this.tw.add({ targets: ring, scaleX: rs * 0.93, duration: 120, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    const ring2 = this.x('auraring', x, groundY + 8 * size, 140 * size, { sy: 1, tint, oy: 1, depth: groundY - 0.65, alpha: 0, flip: true });
    const rs2 = ring2.scaleX;
    ring2.setScale(rs2, rs2 * 0.5);
    objs.push(ring2);
    this.tw.add({ targets: ring2, scaleY: rs2 * 1.15, duration: dur * 0.9, ease: 'Sine.easeIn' });
    this.tw.add({ targets: ring2, alpha: 0.55, duration: 170, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    // motes and loose tongues rising behind the body, denser toward the release
    const em = this.scene.add.particles(x, groundY - 4, crispKey('mote'), {
      frequency: 90, lifespan: { min: 500, max: 800 }, speedY: { min: -60, max: -30 }, speedX: { min: -8, max: 8 },
      scale: { start: 1.1, end: 0.2 }, alpha: { start: 1, end: 0 }, tint: [tint, 0xffffff], blendMode: ADD,
      emitZone: { type: 'random', source: new Phaser.Geom.Ellipse(0, 0, 110 * size, 18 * size), quantity: 1 } as Phaser.Types.GameObjects.Particles.EmitZoneData,
    });
    em.setDepth(groundY - 0.7);
    em.timeScale = this.timeScale;
    this.layer.add(em);
    this.emitters.add(em);
    this.tw.addCounter({ from: 90, to: 35, duration: dur, onUpdate: (t) => { em.frequency = t.getValue() ?? 60; } });
    let done = false;
    const end = (flash: boolean) => {
      if (done) return;
      done = true;
      em.stop();
      this.after(820, () => { this.emitters.delete(em); em.destroy(); });
      for (const o of objs) this.tw.killTweensOf(o);
      this.tw.killTweensOf(outer); this.tw.killTweensOf(inner);
      this.tw.add({ targets: [box, ring, ring2], alpha: 0, duration: flash ? 260 : 200, onComplete: () => { box.destroy(); ring.destroy(); ring2.destroy(); } });
      if (!flash) return;
      const cx = box.x, gy = box.y;
      // behind the body: the silhouette stays readable against the burst
      this.rays(cx, gy - 34 * size, tint, 1.3 * size, 380, gy - 0.7);
      this.shock(cx, gy - 34 * size, tint, 60 * size, 340, gy - 0.7);
      this.ring(cx, gy, tint, 80 * size, 420);
      this.pillar(cx, gy, tint, 26 * size, 120 * size, 380, gy - 0.6);
    };
    this.after(dur, () => end(true));
    return {
      follow: (nx, ny) => { if (!done) { box.setPosition(nx, ny); ring.setPosition(nx, ny + 8 * size); ring2.setPosition(nx, ny + 8 * size); em.setPosition(nx, ny - 4); } },
      release: () => end(true),
      stop: () => end(false),
    };
  }

  /** projectile bodies: returns the object the scene moves, plus a cleanup */
  projectile(kind: 'arrow' | 'rune' | 'gold' | 'poison', x: number, y: number) {
    const tint = kind === 'rune' ? COL.arcane : kind === 'gold' ? COL.gold : kind === 'poison' ? COL.poison : COL.steel;
    if (kind === 'poison' || kind === 'rune') {
      // a small hard orb with a thin ring, shedding a short line of diamond motes (no smear)
      const orb = this.x('orb', x, y, kind === 'rune' ? 12 : 10, { tint });
      this.tw.add({ targets: orb, angle: 360, duration: 500, repeat: -1 });
      const tr = this.trail(orb, 'mote', kind === 'poison' ? [tint, 0x2a8a1a] : [tint, 0xffffff], 0.7, 34, 240, [2, 10]);
      return { obj: orb, done: () => { tr.stop(); orb.destroy(); } };
    }
    const head = this.img('streak', x, y, { sx: 0.32, sy: 0.5, tint, ox: 0.8 });
    const tr = this.trail(head, 'mote', [tint, 0xffffff], 0.5, 34, 180, [2, 10]);
    return { obj: head, done: () => { tr.stop(); head.destroy(); } };
  }

  // ------------------------------------------------------------------ impacts
  /** big landing explosion used by most ultimates, breaks and boss deaths */
  impact(x: number, groundY: number, tint: number, size = 1) {
    const hy = groundY - 22;
    // the big shapes open behind the struck body; only a short glint sits in front of it
    this.rays(x, hy, tint, 1.1 * size, 460, groundY - 0.7);
    this.shock(x, hy, tint, 50 * size, 360, groundY - 0.7);
    this.star(x, hy, tint, 0.55 * size, 300);
    this.ring(x, groundY, tint, 70 * size, 460);
    this.ring(x, groundY, 0xffffff, 40 * size, 300);
    this.tongues(x, groundY, tint, 7, 20 * size, 34 * size, 520, groundY - 0.6);
    this.burst(x, hy, { tex: 'shard', n: 24, tint: [tint, 0xffffff], speed: [80, 260], scale: [0.7, 0], life: [300, 650] });
    this.burst(x, groundY - 4, { tex: 'mote', n: 10, tint, speed: [30, 120], angle: [190, 350], scale: [1.2, 0], life: [300, 600] });
  }

}
