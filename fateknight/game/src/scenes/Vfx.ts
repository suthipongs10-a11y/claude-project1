import Phaser from 'phaser';

/**
 * Glow VFX: soft light textures (art/glow.py, black background) drawn with additive blending
 * on top of the pixel-art world. All durations are in *simulation* milliseconds: they run on
 * scene tweens, whose timeScale the battle scene keeps equal to game speed x slow-motion,
 * so summons land exactly when the engine resolves the hit.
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
const TOP = 4300;

interface ImgOpts { scale?: number; sx?: number; sy?: number; tint?: number; alpha?: number; depth?: number; rot?: number; ox?: number; oy?: number; flip?: boolean }
interface BurstOpts { tex?: string; n?: number; tint?: number | number[]; speed?: [number, number]; life?: [number, number]; scale?: [number, number];
  angle?: [number, number]; gravity?: number; depth?: number; alpha?: number; spread?: number; rotate?: boolean }

export class Vfx {
  private emitters = new Set<Phaser.GameObjects.Particles.ParticleEmitter>();
  timeScale = 1;

  constructor(private scene: Phaser.Scene, private layer: Phaser.GameObjects.Layer) {}

  static prepareTextures(scene: Phaser.Scene) {
    for (const k of GLOW_KEYS) scene.textures.get(`g_${k}`).setFilter(Phaser.Textures.FilterMode.LINEAR);
  }

  update(scale: number) {
    this.timeScale = scale;
    for (const e of this.emitters) e.timeScale = scale;
  }

  clear() {
    for (const e of this.emitters) e.destroy();
    this.emitters.clear();
  }

  // ------------------------------------------------------------------ primitives
  after(ms: number, fn: () => void) {
    this.scene.tweens.addCounter({ from: 0, to: 1, duration: Math.max(1, ms), onComplete: fn });
  }

  img(key: string, x: number, y: number, o: ImgOpts = {}): Phaser.GameObjects.Image {
    const im = this.scene.add.image(x, y, `g_${key}`).setBlendMode(ADD)
      .setScale((o.sx ?? 1) * (o.scale ?? 1), (o.sy ?? 1) * (o.scale ?? 1))
      .setTint(o.tint ?? 0xffffff).setAlpha(o.alpha ?? 1).setDepth(o.depth ?? TOP).setRotation(o.rot ?? 0)
      .setOrigin(o.ox ?? 0.5, o.oy ?? 0.5).setFlipX(!!o.flip);
    this.layer.add(im);
    return im;
  }

  /** scale up + fade out, then destroy */
  pop(key: string, x: number, y: number, size: number, tint: number, dur = 300, o: ImgOpts = {}) {
    const im = this.img(key, x, y, { ...o, scale: size * 0.4, tint });
    const sx = im.scaleX / (size * 0.4), sy = im.scaleY / (size * 0.4);
    this.scene.tweens.add({ targets: im, scaleX: size * sx, scaleY: size * sy, duration: dur * 0.35, ease: 'Quad.easeOut' });
    this.scene.tweens.add({ targets: im, alpha: 0, delay: dur * 0.3, duration: dur * 0.7, onComplete: () => im.destroy() });
    return im;
  }

  burst(x: number, y: number, o: BurstOpts = {}) {
    const life = o.life ?? [260, 520];
    const em = this.scene.add.particles(x, y, `g_${o.tex ?? 'shard'}`, {
      speed: { min: o.speed?.[0] ?? 40, max: o.speed?.[1] ?? 140 },
      angle: { min: o.angle?.[0] ?? 0, max: o.angle?.[1] ?? 360 },
      lifespan: { min: life[0], max: life[1] },
      scale: { start: o.scale?.[0] ?? 0.5, end: o.scale?.[1] ?? 0 },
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
  trail(target: Phaser.GameObjects.Components.Transform, tex: string, tint: number | number[], scale = 0.45, freq = 22, life = 380) {
    const em = this.scene.add.particles(0, 0, `g_${tex}`, {
      follow: target, frequency: freq, lifespan: life,
      speed: { min: 5, max: 30 }, angle: { min: 0, max: 360 },
      scale: { start: scale, end: 0 }, alpha: { start: 0.9, end: 0 }, tint, blendMode: ADD,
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
  flare(x: number, y: number, tint: number, size = 1, dur = 280) {
    size *= 0.55; // 128px texture vs ~40px characters: keep glows character-sized
    this.pop('flare', x, y, size, tint, dur);
    this.pop('flare', x, y, size * 0.45, 0xffffff, dur * 0.8);
  }

  star(x: number, y: number, tint: number, size = 1, dur = 360) {
    const im = this.pop('star', x, y, size * 0.5, tint, dur);
    this.scene.tweens.add({ targets: im, rotation: 0.5, duration: dur });
    this.pop('star', x, y, size * 0.25, 0xffffff, dur * 0.8);
  }

  /** expanding ground ring (flattened for the side-view floor) */
  ring(x: number, y: number, tint: number, radius = 40, dur = 380, flat = 0.38) {
    const im = this.img('ring', x, y, { sx: 0.05, sy: 0.05 * flat, tint, depth: y + 1 });
    const s = radius / 112;
    this.scene.tweens.add({ targets: im, scaleX: s, scaleY: s * flat, duration: dur, ease: 'Cubic.easeOut' });
    this.scene.tweens.add({ targets: im, alpha: 0, delay: dur * 0.35, duration: dur * 0.65, onComplete: () => im.destroy() });
  }

  /** upright shockwave ring around a point in the air */
  shock(x: number, y: number, tint: number, radius = 30, dur = 300) {
    const im = this.img('ring', x, y, { scale: 0.05, tint });
    this.scene.tweens.add({ targets: im, scale: radius / 112, duration: dur, ease: 'Cubic.easeOut' });
    this.scene.tweens.add({ targets: im, alpha: 0, delay: dur * 0.3, duration: dur * 0.7, onComplete: () => im.destroy() });
  }

  slash(x: number, y: number, tint: number, size = 1, dir = 1, angle = 0, dur = 220) {
    const im = this.img('slash', x, y, { scale: size * 0.28, tint, flip: dir < 0, rot: angle * dir });
    im.setAlpha(0);
    this.scene.tweens.add({ targets: im, alpha: 1, duration: dur * 0.15 });
    this.scene.tweens.add({ targets: im, rotation: im.rotation + 0.5 * dir, scale: size * 0.34, duration: dur, ease: 'Quad.easeOut' });
    this.scene.tweens.add({ targets: im, alpha: 0, delay: dur * 0.45, duration: dur * 0.55, onComplete: () => im.destroy() });
    const core = this.img('slash', x, y, { scale: size * 0.22, tint: 0xffffff, flip: dir < 0, rot: angle * dir, alpha: 0.8 });
    this.scene.tweens.add({ targets: core, alpha: 0, rotation: core.rotation + 0.5 * dir, duration: dur * 0.6, onComplete: () => core.destroy() });
  }

  claw(x: number, y: number, tint: number, size = 1, dir = 1) {
    const im = this.img('claw', x, y, { scale: size * 0.3, tint, flip: dir < 0 });
    this.scene.tweens.add({ targets: im, scale: size * 0.38, alpha: 0, duration: 300, ease: 'Quad.easeOut', onComplete: () => im.destroy() });
  }

  beam(x: number, groundY: number, tint: number, height = 150, width = 1, dur = 600) {
    const im = this.img('beam', x, groundY + 6, { sx: 0.1 * width, sy: height / 384, tint, oy: 1, depth: TOP - 2 });
    this.scene.tweens.add({ targets: im, scaleX: 0.42 * width, duration: dur * 0.2, ease: 'Quad.easeOut' });
    this.scene.tweens.add({ targets: im, scaleX: 0, alpha: 0, delay: dur * 0.45, duration: dur * 0.55, ease: 'Quad.easeIn', onComplete: () => im.destroy() });
    this.pop('flare', x, groundY - 4, 0.5 * width, tint, dur * 0.8, { sy: 0.5 });
  }

  /** rotating magic circle lying on the ground (a flattened container spins its child flat) */
  runes(x: number, y: number, tint: number, radius = 26, dur = 900, spin = 1, depth?: number) {
    const s = radius / 128;
    const im = this.scene.add.image(0, 0, 'g_runes').setBlendMode(ADD).setTint(tint).setScale(s);
    const box = this.scene.add.container(x, y, [im]).setDepth(depth ?? y - 3).setScale(0.2, 0.08).setAlpha(0);
    this.layer.add(box);
    this.scene.tweens.add({ targets: box, scaleX: 1, scaleY: 0.4, alpha: 1, duration: dur * 0.2, ease: 'Back.easeOut' });
    this.scene.tweens.add({ targets: im, rotation: spin * Math.PI, duration: dur });
    this.scene.tweens.add({ targets: box, alpha: 0, delay: dur * 0.7, duration: dur * 0.3, onComplete: () => box.destroy() });
    return box;
  }

  // ------------------------------------------------------------------ composite effects
  /**
   * Hit spark at the contact point, sized to the struck unit (`size` 1 = a ~40 px character).
   * Kept small and short so the attacker's contact pose stays readable through it.
   */
  hit(x: number, y: number, tint: number, heavy = false, crit = false, size = 1, dir = 0) {
    this.flare(x, y, tint, (heavy ? 0.5 : 0.28) * size, heavy ? 220 : 150);
    const ang: [number, number] = dir > 0 ? [-60, 60] : dir < 0 ? [120, 240] : [0, 360];
    this.burst(x, y, { tex: 'shard', n: heavy ? 9 : 4, tint: [tint, 0xffffff], speed: [50, heavy ? 150 : 100], angle: ang, scale: [(heavy ? 0.45 : 0.35) * size, 0], life: [120, 280] });
    if (heavy) this.shock(x, y, tint, 16 * size, 200);
    if (crit) this.star(x, y, 0xfff2b0, 0.45 * size, 220); // ~30 px: a glint, not a cover
  }

  heal(x: number, y: number) {
    this.pop('flare', x, y - 16, 0.3, COL.heal, 380, { sy: 1.4 }); // soft: the healed body stays readable
    this.burst(x, y - 4, { tex: 'shard', n: 10, tint: [COL.heal, 0xfff2b0], speed: [10, 40], angle: [250, 290], gravity: -120, life: [500, 800], scale: [0.55, 0], spread: 10 });
  }

  soul(x: number, y: number) {
    const o = this.img('orb', x, y, { scale: 0.7, tint: COL.holy });
    const tr = this.trail(o, 'orb', COL.holy, 0.4, 30, 500);
    this.scene.tweens.add({ targets: o, y: y - 70, x: x + 8, alpha: 0, duration: 1300, ease: 'Sine.easeOut', onComplete: () => { tr.stop(); o.destroy(); } });
  }

  aura(x: number, groundY: number, tint: number, dur = 800) {
    this.runes(x, groundY, tint, 30, dur, 1.5);
    this.beam(x, groundY, tint, 70, 0.8, dur * 0.7);
    this.burst(x, groundY - 10, { tex: 'shard', n: 22, tint: [tint, 0xffffff], speed: [20, 70], angle: [240, 300], gravity: -160, life: [400, 800], spread: 16, scale: [0.6, 0] });
  }

  /** projectile glow: returns the object the scene moves, plus a cleanup */
  projectile(kind: 'arrow' | 'rune' | 'gold' | 'poison', x: number, y: number) {
    const tint = kind === 'rune' ? COL.arcane : kind === 'gold' ? COL.gold : kind === 'poison' ? COL.poison : COL.steel;
    if (kind === 'poison') {
      const orb = this.img('orb', x, y, { scale: 0.6, tint });
      const tr = this.trail(orb, 'flame', [tint, 0x2a6a1a], 0.35, 24, 320);
      return { obj: orb, done: () => { tr.stop(); orb.destroy(); } };
    }
    const head = kind === 'rune' ? this.img('orb', x, y, { scale: 0.75, tint }) : this.img('streak', x, y, { sx: 0.32, sy: 0.5, tint, ox: 0.8 });
    const tr = this.trail(head, kind === 'rune' ? 'orb' : 'shard', [tint, 0xffffff], kind === 'rune' ? 0.45 : 0.3, kind === 'rune' ? 18 : 30, kind === 'rune' ? 300 : 200);
    return { obj: head, done: () => { tr.stop(); head.destroy(); } };
  }

  // ------------------------------------------------------------------ impacts
  /** big landing explosion used by most ultimates */
  impact(x: number, groundY: number, tint: number, size = 1) {
    const hy = groundY - 22;
    this.flare(x, hy, tint, 1.25 * size, 420);
    this.star(x, hy, tint, 1.8 * size, 460);
    this.ring(x, groundY, tint, 70 * size, 460);
    this.ring(x, groundY, 0xffffff, 40 * size, 300);
    this.shock(x, hy, tint, 46 * size, 360);
    this.burst(x, hy, { tex: 'shard', n: 30, tint: [tint, 0xffffff], speed: [80, 260], scale: [0.7, 0], life: [300, 650] });
    this.burst(x, groundY - 4, { tex: 'flare', n: 10, tint, speed: [30, 120], angle: [190, 350], scale: [0.5, 0], life: [300, 600], alpha: 0.6 });
  }

}
