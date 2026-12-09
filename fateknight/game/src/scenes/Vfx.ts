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

/** hand-generated VFX paintings (art/vfx_src -> art/vfx_import.py -> assets/vfx/*.jpg), black bg, drawn ADD */
export const PIC_KEYS = [
  'lion_fire', 'fx_fire_aura', 'fx_fire_dash', 'fx_fire_explosion',
  'dragon_gold_rise', 'dragon_gold_dive', 'fx_gold_aura', 'fx_gold_explosion',
  'sword_hellfire', 'fx_hellfire_crack', 'fx_hellfire_impact',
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
    for (const k of [...GLOW_KEYS, ...PIC_KEYS]) scene.textures.get(`g_${k}`).setFilter(Phaser.Textures.FilterMode.LINEAR);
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

  // ------------------------------------------------------------------ ultimates / summons
  /** golden lion: materialises behind the caster, leaps onto the target, explodes on landing at `land` ms */
  lion(cx: number, cy: number, tx: number, ty: number, land: number) {
    const dir = tx >= cx ? 1 : -1;
    const sc = 0.34;
    this.aura(cx, cy, COL.gold, land * 0.6);
    const L = this.img('lion_gold', cx - dir * 30, cy - 36, { scale: sc * 0.6, alpha: 0, flip: dir < 0 });
    const tr = this.trail(L, 'shard', [COL.gold, 0xfff2b0], 0.55, 14, 420);
    const tr2 = this.trail(L, 'flare', COL.gold, 0.35, 40, 300);
    const rise = land * 0.38;
    this.scene.tweens.add({ targets: L, alpha: 1, scale: sc, y: cy - 46, duration: rise, ease: 'Back.easeOut' });
    // roar ring while it gathers
    this.after(rise * 0.7, () => this.shock(L.x + dir * 40, L.y - 10, COL.gold, 34, 300));
    const p = { k: 0 };
    const x0 = cx - dir * 30, y0 = cy - 46, x1 = tx - dir * 18, y1 = ty - 30;
    this.scene.tweens.add({
      targets: p, k: 1, delay: rise, duration: land - rise, ease: 'Quad.easeIn',
      onUpdate: () => {
        L.x = x0 + (x1 - x0) * p.k;
        L.y = y0 + (y1 - y0) * p.k - Math.sin(p.k * Math.PI) * 40;
        L.setRotation(dir * (p.k - 0.5) * 0.5);
      },
      onComplete: () => {
        this.impact(tx, ty, COL.gold, 1.4);
        this.scene.tweens.add({ targets: L, x: L.x + dir * 40, alpha: 0, scale: sc * 1.4, duration: 320, ease: 'Quad.easeOut', onComplete: () => { tr.stop(); tr2.stop(); L.destroy(); } });
      },
    });
  }

  // ------------------------------------------------------------------ painted summons (PIC_KEYS)
  /** world-space scale so a painting's longest side is `size` px */
  private fit(key: string, size: number) {
    const f = this.scene.textures.get(`g_${key}`).getSourceImage() as { width: number; height: number };
    return size / Math.max(f.width, f.height);
  }

  /** painted aura: fades in under a unit, breathes, fades out */
  picAura(key: 'fx_fire_aura' | 'fx_gold_aura', x: number, groundY: number, size: number, dur: number) {
    const sc = this.fit(key, size);
    const a = this.img(key, x, groundY + size * 0.08, { scale: sc * 0.6, alpha: 0, oy: 1, depth: TOP - 1 });
    this.scene.tweens.add({ targets: a, alpha: 0.95, scale: sc, duration: Math.min(260, dur * 0.3), ease: 'Back.easeOut' });
    this.scene.tweens.add({ targets: a, scaleY: sc * 1.08, scaleX: sc * 0.96, yoyo: true, repeat: -1, duration: 170, ease: 'Sine.easeInOut' });
    this.scene.tweens.add({ targets: a, alpha: 0, delay: dur, duration: 300, onComplete: () => { this.scene.tweens.killTweensOf(a); a.destroy(); } });
    return a;
  }

  /** painted explosion: punch in, overshoot, fade */
  picBoom(key: string, x: number, y: number, size: number, o: { ox?: number; oy?: number; flip?: boolean; dur?: number; rot?: number } = {}) {
    const sc = this.fit(key, size), dur = o.dur ?? 650;
    const b = this.img(key, x, y, { scale: sc * 0.35, ox: o.ox, oy: o.oy, flip: o.flip, rot: o.rot });
    this.scene.tweens.add({ targets: b, scale: sc, duration: dur * 0.22, ease: 'Expo.easeOut' });
    this.scene.tweens.add({ targets: b, scale: sc * 1.15, alpha: 0, delay: dur * 0.35, duration: dur * 0.65, ease: 'Quad.easeIn', onComplete: () => b.destroy() });
    return b;
  }

  private shake(ms: number, k: number) { this.scene.cameras.main.shake(ms / Math.max(0.2, this.timeScale), k); }

  /** K001: blazing lion gathers behind the knight, then charges in a fire streak and detonates */
  fireLion(cx: number, cy: number, tx: number, ty: number, land: number) {
    const dir = tx >= cx ? 1 : -1, flip = dir < 0;
    this.picAura('fx_fire_aura', cx, cy, 64, land * 0.8);
    const sc = this.fit('lion_fire', 110);
    // appears high behind the knight so it has a runway even when the target is in melee range
    const x0 = cx - dir * 56, y0 = cy - 74, x1 = tx - dir * 34, y1 = ty - 34;
    const L = this.img('lion_fire', x0, y0 + 30, { scale: sc * 0.5, alpha: 0, flip });
    const gather = land * 0.45;
    this.scene.tweens.add({ targets: L, alpha: 1, scale: sc, y: y0, duration: gather, ease: 'Back.easeOut' });
    this.after(gather * 0.6, () => this.shock(x0 + dir * 50, y0, COL.fire, 34, 260));
    // fire streak painting stretching from the start point to the lion
    const dsc = this.fit('fx_fire_dash', 1);
    const dash = this.img('fx_fire_dash', x0, y0, { sx: 0.01, sy: dsc * 120, alpha: 0, ox: flip ? 0.05 : 0.95, flip });
    const p = { k: 0 };
    this.scene.tweens.add({
      targets: p, k: 1, delay: gather, duration: land - gather, ease: 'Cubic.easeIn',
      onStart: () => { dash.setAlpha(1); },
      onUpdate: () => {
        L.x = x0 + (x1 - x0) * p.k; L.y = y0 + (y1 - y0) * p.k - Math.sin(p.k * Math.PI) * 18;
        L.setRotation(dir * p.k * 0.35);
        dash.x = L.x - dir * 10; dash.y = L.y + 6; dash.setRotation(L.rotation);
        dash.scaleX = dsc * Math.max(8, Math.hypot(L.x - x0, L.y - y0) + 40);
      },
      onComplete: () => {
        this.picBoom('fx_fire_explosion', tx - dir * 22, ty - 22, 115, { ox: flip ? 0.75 : 0.25, flip, dur: 700 });
        this.flare(tx, ty - 22, COL.fire, 0.9, 360);
        this.ring(tx, ty, COL.fire, 44, 420);
        this.burst(tx, ty - 20, { tex: 'flame', n: 16, tint: [0xffd060, COL.fire, 0xff2010], speed: [50, 160], life: [300, 700], scale: [0.7, 0], gravity: -60 });
        this.shake(260, 0.012);
        this.scene.tweens.add({ targets: L, x: L.x + dir * 50, alpha: 0, scale: sc * 1.3, duration: 300, ease: 'Quad.easeOut', onComplete: () => L.destroy() });
        this.scene.tweens.add({ targets: dash, alpha: 0, duration: 320, onComplete: () => dash.destroy() });
      },
    });
  }

  /** K062: golden dragon soars up out of the sigil, vanishes into the sky, then dives head-first into the enemy line */
  goldDragon(cx: number, cy: number, tx: number, ty: number, land: number, hits: [number, number][]) {
    const dir = tx >= cx ? 1 : -1, flip = dir < 0;
    this.picAura('fx_gold_aura', cx, cy, 72, land * 0.55);
    const rsc = this.fit('dragon_gold_rise', 125);
    const R = this.img('dragon_gold_rise', cx, cy - 20, { scale: rsc * 0.4, alpha: 0, oy: 0.85, flip });
    const tr = this.trail(R, 'shard', [COL.gold, 0xfff2b0], 0.45, 18, 420);
    const rise = land * 0.5;
    this.scene.tweens.add({ targets: R, alpha: 1, scale: rsc, duration: rise * 0.35, ease: 'Back.easeOut' });
    this.scene.tweens.add({ targets: R, y: -60, delay: rise * 0.3, duration: rise * 0.7, ease: 'Cubic.easeIn',
      onComplete: () => { tr.stop(); R.destroy(); } });
    this.after(rise * 0.35, () => this.shock(cx, cy - 50, COL.gold, 28, 300));
    // dive: head is the lower-right of the painting; put the origin on the head so it strikes the target
    const dsc = this.fit('dragon_gold_dive', 165);
    const sx = tx - dir * 220, sy = -120;
    const D = this.img('dragon_gold_dive', sx, sy, { scale: dsc, alpha: 0, ox: flip ? 0.13 : 0.87, oy: 0.9, flip });
    const tr2 = this.trail(D, 'flare', COL.gold, 0.6, 14, 320);
    const dive = land * 0.22;
    // warning glint where it will land
    this.after(land - dive - 120, () => this.ring(tx, ty, COL.gold, 34, 300));
    this.scene.tweens.add({ targets: D, alpha: 1, x: tx, y: ty - 18, delay: land - dive, duration: dive, ease: 'Quad.easeIn',
      onComplete: () => {
        tr2.stop();
        this.picBoom('fx_gold_explosion', tx, ty - 20, 150, { dur: 720, flip });
        this.impact(tx, ty, COL.gold, 1.0);
        hits.forEach(([x, y]) => this.ring(x, y, COL.gold, 28, 400));
        this.shake(340, 0.014);
        this.scene.cameras.main.flash(160, 255, 230, 150);
        this.scene.tweens.add({ targets: D, alpha: 0, scale: dsc * 1.1, duration: 260, onComplete: () => D.destroy() });
      } });
  }

  /** K042: hellfire greatsword descends from the sky, hangs, then impales the ground */
  hellSword(x: number, groundY: number, land: number) {
    const sc = this.fit('sword_hellfire', 140);
    // warning crack glow on the ground
    const warn = this.img('fx_hellfire_crack', x, groundY, { scale: this.fit('fx_hellfire_crack', 90), alpha: 0, depth: TOP - 2 });
    this.scene.tweens.add({ targets: warn, alpha: 0.5, duration: land * 0.6, yoyo: false });
    const sw = this.img('sword_hellfire', x, groundY - 260, { scale: sc, alpha: 0, oy: 0.97 });
    const tr = this.trail(sw, 'flame', [0xffa040, COL.fire, 0xc01010], 0.45, 22, 380);
    this.scene.tweens.add({ targets: sw, alpha: 1, y: groundY - 150, duration: land * 0.55, ease: 'Sine.easeOut' });
    this.scene.tweens.add({ targets: sw, angle: { from: -3, to: 3 }, yoyo: true, repeat: 2, duration: land * 0.08 });
    this.scene.tweens.add({ targets: sw, y: groundY + 14, delay: land * 0.78, duration: land * 0.22, ease: 'Cubic.easeIn',
      onComplete: () => {
        tr.stop(); warn.destroy();
        const crack = this.img('fx_hellfire_crack', x, groundY + 2, { scale: this.fit('fx_hellfire_crack', 80), depth: TOP - 2 });
        this.scene.tweens.add({ targets: crack, scale: this.fit('fx_hellfire_crack', 160), duration: 180, ease: 'Expo.easeOut' });
        this.scene.tweens.add({ targets: crack, alpha: 0, delay: 900, duration: 700, onComplete: () => crack.destroy() });
        this.picBoom('fx_hellfire_impact', x, groundY + 6, 160, { oy: 0.85, dur: 800 });
        this.flare(x, groundY - 18, COL.fire, 0.9, 380);
        this.burst(x, groundY - 6, { tex: 'flame', n: 14, tint: [0xffa040, COL.fire, 0xc01010], speed: [25, 90], angle: [200, 340], gravity: -80, life: [400, 900], scale: [0.7, 0], spread: 30 });
        this.burst(x, groundY - 10, { tex: 'shard', n: 12, tint: [0xff6020, 0x401010], speed: [80, 200], angle: [200, 340], gravity: 400, life: [400, 800], scale: [0.5, 0.1] });
        this.shake(360, 0.015);
        this.scene.tweens.add({ targets: sw, alpha: 0, delay: 350, duration: 450, onComplete: () => sw.destroy() });
      } });
  }

  // ------------------------------------------------------------------ P2 class ultimates
  /** K004: blades whirl around every target, three cuts each */
  tempest(cx: number, cy: number, targets: [number, number][], land: number) {
    this.aura(cx, cy, COL.red, land * 0.7);
    targets.forEach(([x, y], i) => {
      for (let k = 0; k < 3; k++) {
        this.after(land - 220 + k * 90 + i * 20, () => this.slash(x, y - 22, k % 2 ? COL.steel : COL.red, 1.2, k % 2 ? -1 : 1, -0.6 + k * 0.6, 220));
      }
      this.after(land, () => { this.ring(x, y, COL.red, 30, 380); this.burst(x, y - 22, { tex: 'shard', n: 10, tint: [COL.red, 0xffffff], speed: [60, 160], life: [200, 400] }); });
    });
  }

  /** K064: arcane meteors fall onto every target */
  starfall(cx: number, cy: number, targets: [number, number][], land: number) {
    this.runes(cx, cy, COL.arcane, 26, land, 2);
    this.beam(cx, cy, COL.arcane, 120, 0.7, land * 0.6);
    targets.forEach(([x, y], i) => {
      const fall = 380, t0 = land - fall - (targets.length - 1 - i) * 40;
      this.after(Math.max(0, t0 - 250), () => this.ring(x, y, COL.arcane, 22, 300));
      const m = this.img('orb', x - 90, y - 230, { scale: 0.9, tint: COL.arcane, alpha: 0 });
      const core = this.img('orb', x - 90, y - 230, { scale: 0.4, tint: 0xffffff, alpha: 0 });
      const tr = this.trail(m, 'flame', [COL.arcane, 0x6a3ad0, 0xffffff], 0.5, 12, 360);
      this.scene.tweens.add({ targets: [m, core], alpha: 1, x: x, y: y - 14, delay: Math.max(0, t0), duration: fall, ease: 'Quad.easeIn',
        onComplete: () => {
          tr.stop(); m.destroy(); core.destroy();
          this.flare(x, y - 16, COL.arcane, 1.1, 360);
          this.shock(x, y - 16, COL.arcane, 26, 300);
          this.ring(x, y, COL.arcane, 40, 420);
          this.burst(x, y - 10, { tex: 'shard', n: 12, tint: [COL.arcane, 0xffffff], speed: [60, 180], angle: [190, 350], life: [250, 500] });
        } });
    });
    this.after(land, () => this.shake(220, 0.01));
  }

  /** K043: a soul-scythe cut, then the victim's soul streams back into the knight */
  requiem(cx: number, cy: number, tx: number, ty: number, land: number) {
    this.runes(tx, ty, COL.dark, 32, land + 600, -2);
    this.after(land - 160, () => this.slash(tx, ty - 26, COL.dark, 2.0, cx < tx ? 1 : -1, -0.9, 300));
    this.after(land - 40, () => this.slash(tx, ty - 20, COL.blood, 1.6, cx < tx ? -1 : 1, 0.7, 260));
    this.after(land, () => {
      this.flare(tx, ty - 22, COL.dark, 1.1, 380);
      this.shake(200, 0.01);
      for (let i = 0; i < 6; i++) {
        const o = this.img('orb', tx, ty - 22, { scale: 0.35, tint: i % 2 ? COL.dark : COL.blood });
        this.scene.tweens.add({ targets: o, x: cx, y: cy - 24, delay: 120 + i * 70, duration: 420, ease: 'Sine.easeIn',
          onUpdate: (tw) => { o.y -= Math.sin(tw.progress * Math.PI) * 1.6; },
          onComplete: () => { o.destroy(); this.flare(cx, cy - 24, COL.blood, 0.4, 200); } });
      }
    });
  }

  /** K038: golden feathers drift over the team, then pillars of light */
  choir(cx: number, cy: number, allies: [number, number][], land: number) {
    this.picAura('fx_gold_aura', cx, cy, 70, land);
    for (const [x, y] of allies) {
      this.burst(x, y - 90, { tex: 'shard', n: 8, tint: [0xffffff, COL.gold], speed: [5, 25], angle: [80, 100], gravity: 30, life: [700, 1100], spread: 26, scale: [0.6, 0.2] });
      this.after(land, () => { this.beam(x, y, COL.gold, 140, 0.9, 700); this.ring(x, y, COL.holy, 26, 420); });
    }
  }

  /** K019: a golden shield dome over every ally */
  aegis(cx: number, cy: number, allies: [number, number][], land: number) {
    this.picAura('fx_gold_aura', cx, cy, 64, land);
    for (const [x, y] of allies) {
      const dome = this.img('ring', x, y - 18, { sx: 0.05, sy: 0.05, tint: COL.gold, alpha: 0 });
      this.scene.tweens.add({ targets: dome, alpha: 0.9, scaleX: 0.3, scaleY: 0.36, delay: land * 0.7, duration: land * 0.3, ease: 'Back.easeOut',
        onComplete: () => {
          this.shock(x, y - 18, COL.gold, 24, 300);
          this.scene.tweens.add({ targets: dome, alpha: 0, delay: 500, duration: 400, onComplete: () => dome.destroy() });
        } });
    }
  }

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

  /**
   * Serpent dragon made of a head, a chain of body segments and a tail following a spline.
   * `hitAt` = arc-length fraction reached exactly at `land` ms; the rest of the path plays after.
   */
  dragon(kind: 'gold' | 'fire', pts: [number, number][], land: number, after: number, size = 1, onPass?: (x: number, y: number) => void, passPts: [number, number][] = [], landPt?: [number, number]) {
    const spline = new Phaser.Curves.Spline(pts.flat());
    const N = 400;
    const P: { x: number; y: number }[] = [];
    const S: number[] = [0];
    for (let i = 0; i <= N; i++) {
      const v = spline.getPoint(i / N);
      P.push({ x: v.x, y: v.y });
      if (i) S.push(S[i - 1] + Math.hypot(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y));
    }
    const total = S[N];
    const at = (s: number) => {
      s = Phaser.Math.Clamp(s, 0, total);
      let lo = 0, hi = N;
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S[m] < s) lo = m; else hi = m; }
      const f = (s - S[lo]) / Math.max(1e-6, S[hi] - S[lo]);
      return { x: P[lo].x + (P[hi].x - P[lo].x) * f, y: P[lo].y + (P[hi].y - P[lo].y) * f, a: Math.atan2(P[hi].y - P[lo].y, P[hi].x - P[lo].x) };
    };
    const arcOf = (pt: [number, number]) => {
      let best = 0, bd = 1e9;
      for (let i = 0; i <= N; i++) { const d = Math.hypot(P[i].x - pt[0], P[i].y - pt[1]); if (d < bd) { bd = d; best = i; } }
      return S[best];
    };
    const sLand = landPt ? arcOf(landPt) : total * 0.7;
    const passS = passPts.map(p => ({ s: arcOf(p), p, done: false }));

    const SEG = 20, spacing = 10 * size;
    const segs: Phaser.GameObjects.Image[] = [];
    const tail = this.img(`dtail_${kind}`, pts[0][0], pts[0][1], { scale: 0.32 * size, alpha: 0, depth: TOP - 3 });
    for (let i = SEG - 1; i >= 0; i--) {
      const k = 1 - i / SEG;
      segs[i] = this.img(`dseg_${kind}`, pts[0][0], pts[0][1], { scale: (0.28 + 0.28 * k) * size, alpha: 0, depth: TOP - 3 });
    }
    const claws = [3, 9].map(i => this.img(`dclaw_${kind}`, pts[0][0], pts[0][1], { scale: 0.3 * size, alpha: 0, depth: TOP - 3 }));
    const head = this.img(`dhead_${kind}`, pts[0][0], pts[0][1], { scale: 0.3 * size, alpha: 0, depth: TOP - 2 });
    const tint = kind === 'fire' ? COL.fire : COL.gold;
    const tr = this.trail(head, kind === 'fire' ? 'flame' : 'shard', kind === 'fire' ? [0xffd060, COL.fire, 0xff3010] : [COL.gold, 0xfff2b0], kind === 'fire' ? 0.5 : 0.5, 16, 520);
    const tr2 = this.trail(segs[Math.floor(SEG / 2)], kind === 'fire' ? 'flame' : 'shard', tint, 0.4, 30, 420);

    const place = (o: Phaser.GameObjects.Image, s: number, vis: boolean, flipY = true) => {
      const q = at(s);
      o.setPosition(q.x, q.y).setRotation(q.a);
      if (flipY) o.setFlipY(Math.cos(q.a) < 0);
      o.setAlpha(vis ? Math.min(1, o.alpha + 0.12) : 0);
    };
    const st = { s: 0 };
    const update = () => {
      const s = st.s;
      place(head, s, true);
      segs.forEach((g, i) => place(g, s - (i + 1) * spacing, s - (i + 1) * spacing > 0));
      claws.forEach((c, j) => { const ss = s - ([3, 9][j] + 1) * spacing; place(c, ss, ss > 0); c.y += 8 * size; c.rotation += 0.6; });
      const ts = s - (SEG + 1.2) * spacing;
      place(tail, ts, ts > 0);
      for (const p of passS) if (!p.done && s >= p.s) { p.done = true; onPass?.(p.p[0], p.p[1]); }
    };
    const end = total + (SEG + 2) * spacing;
    this.scene.tweens.add({ targets: st, s: sLand, duration: land, ease: 'Sine.easeIn', onUpdate: update });
    this.scene.tweens.add({
      targets: st, s: end, delay: land, duration: after, ease: 'Sine.easeOut', onUpdate: update,
      onComplete: () => { tr.stop(); tr2.stop(); [head, tail, ...segs, ...claws].forEach(o => this.scene.tweens.add({ targets: o, alpha: 0, duration: 200, onComplete: () => o.destroy() })); },
    });
  }

  /** giant spectral sword falling onto a target */
  sword(x: number, groundY: number, land: number) {
    this.runes(x, groundY, COL.dark, 34, land + 400, -1.5);
    const sw = this.img('sword_dark', x, groundY - 300, { scale: 0.42, oy: 1, alpha: 0, depth: TOP });
    const tr = this.trail(sw, 'flame', [COL.dark, 0x6020a0], 0.4, 26, 360);
    this.scene.tweens.add({ targets: sw, alpha: 1, y: groundY - 170, duration: land * 0.55, ease: 'Sine.easeOut' });
    this.scene.tweens.add({ targets: sw, y: groundY + 8, delay: land * 0.75, duration: land * 0.25, ease: 'Cubic.easeIn',
      onComplete: () => {
        this.impact(x, groundY, COL.dark, 1.3);
        this.burst(x, groundY - 6, { tex: 'flame', n: 18, tint: [COL.dark, 0x8030ff], speed: [20, 90], angle: [200, 340], gravity: -60, life: [400, 800], scale: [0.6, 0], spread: 14 });
        this.scene.tweens.add({ targets: sw, alpha: 0, delay: 250, duration: 350, onComplete: () => { tr.stop(); sw.destroy(); } });
      } });
  }

  /** rain of golden arrows onto every target */
  volley(cx: number, cy: number, targets: [number, number][], land: number) {
    this.aura(cx, cy, COL.gold, land);
    const sig = this.img('runes', cx + 10, cy - 50, { sx: 0.05, sy: 0.25, tint: COL.gold });
    this.scene.tweens.add({ targets: sig, scaleX: 0.1, alpha: 0, delay: land * 0.6, duration: land * 0.5, onComplete: () => sig.destroy() });
    for (const [tx, ty] of targets) {
      for (let i = 0; i < 6; i++) {
        const delay = land * 0.2 + i * 60;
        const ox = (Math.random() - 0.5) * 30, oy = (Math.random() - 0.5) * 10;
        const ex = tx + ox, ey = ty - 18 + oy;
        const sx = ex - 120, sy = ey - 220;
        const ar = this.img('streak', sx, sy, { sx: 0.8, sy: 1.1, tint: COL.gold, ox: 0.85, rot: Math.atan2(ey - sy, ex - sx), alpha: 0 });
        this.scene.tweens.add({ targets: ar, x: ex, y: ey, alpha: 1, delay, duration: land - delay, ease: 'Quad.easeIn',
          onComplete: () => { this.flare(ex, ey, COL.gold, 0.7, 260); this.ring(ex, ty, COL.gold, 18, 260); this.burst(ex, ey, { n: 5, tint: [COL.gold, 0xffffff], speed: [40, 120], life: [150, 300] }); ar.destroy(); } });
      }
    }
  }

  /** golden rune shields on every ally */
  bulwark(allies: [number, number][], land: number) {
    for (const [x, y] of allies) {
      this.runes(x, y, COL.gold, 22, land + 500, 2);
      const dome = this.img('flare', x, y - 18, { sx: 0.32, sy: 0.42, tint: COL.holy, alpha: 0 });
      this.scene.tweens.add({ targets: dome, alpha: 0.5, scaleX: 0.45, delay: land * 0.6, duration: land * 0.4, onComplete: () => {
        this.shock(x, y - 18, COL.holy, 22, 300);
        this.burst(x, y - 20, { n: 10, tint: [COL.holy, COL.gold], speed: [40, 100], life: [250, 450] });
        this.scene.tweens.add({ targets: dome, alpha: 0, duration: 500, onComplete: () => dome.destroy() });
      } });
    }
  }
}
