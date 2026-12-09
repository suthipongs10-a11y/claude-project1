import Phaser from 'phaser';
import meta from '../../public/assets/summon/summon.json';
import { audio } from '../audio/sfx';
import { SPRITES } from './BootScene';
import { Vfx } from './Vfx';

/**
 * Summoning altar (art/summon_art.py). The idle screen is an open-roofed temple at night: soul stones
 * orbit a rune altar between two winged god-knight statues, the central crystal floats above it.
 * Tapping a stone summons once, the crystal ten times; the App runs `summon()` first (the results
 * are fixed before anything plays) and then hands the pulls to `play()`.
 *
 * The cinematic has three tiers chosen by the best rarity in the batch:
 *   A (Common, Uncommon ~3 s)      stones gather -> altar glows -> flash, the knight stands on the altar
 *   B (Rare, Epic, Legendary ~5 s)  runes light one by one -> pillar of light in the rarity colour ->
 *                                   the knight kneels, head bowed -> slowly rises
 *   C (Mythic, Divine, Primordial ~9 s) the scene darkens, storm clouds roll in, lightning strikes the
 *                                   statues -> a spotlight from the sky -> the knight plunges, slams onto
 *                                   the altar (hit-stop, shockwave) -> kneels -> rises
 * The scene only stages results; it never decides them. Timeline time runs on the scene clock so a tap
 * speeds everything up (time, tweens, anims and particles share one rate) and skip jumps to the end.
 */

export interface SummonPull {
  uuid: string; classId: string; sprite: string; name: string; rarity: number; growth: string;
  pity?: 'epic' | 'legendary'; real: boolean;
}
export interface SummonIdleState {
  stones: number;          // soul stones on screen (affordable single summons, max 10)
  oneOk: boolean;          // a single summon is possible
  tenOk: boolean;          // the crystal (x10) is possible
}

export const RARITY_COL = [0xb9b4c4, 0x7cd98a, 0x6aa8ff, 0xc07cff, 0xffb040, 0xff5a8a, 0xfff2a0, 0x7ff3ff];
export const tierOf = (r: number): 'A' | 'B' | 'C' => (r >= 5 ? 'C' : r >= 2 ? 'B' : 'A');

const ADD = Phaser.BlendModes.ADD;
const W = 640, H = 360;
const AX = meta.altar.x, AY = meta.altar.y;          // knight's feet on the altar top
const ORBIT = { x: AX, y: 244, rx: 128, ry: 28 };
const CRYSTAL_Y = 168;
const SX = meta.statues.x as number[];
const SY = meta.statues.y;
const ST_SIZE = meta.statues.size as number[];
const ST_ORG = meta.statues.origin as number[];
/** helm (eyes) height above the statue's feet, for lightning strikes */
const ST_HEAD = Math.round(ST_SIZE[1] * ST_ORG[1] * 0.86);

const D = {
  sky: 0, cloudBack: 10, temple: 20, statue: 30, statueFx: 31, dais: 36, stoneBack: 44, altar: 50, altarFx: 52,
  knight: 56, crystal: 58, stoneFront: 62, dim: 80, lit: 90, light: 100, top: 300, vig: 350,
};

type Timer = Phaser.Time.TimerEvent;

export class SummonScene extends Phaser.Scene {
  private layer!: Phaser.GameObjects.Layer;
  private vfx!: Vfx;
  private stones: { spr: Phaser.GameObjects.Image; glow: Phaser.GameObjects.Image; a: number }[] = [];
  private crystal!: Phaser.GameObjects.Image;
  private crystalGlow!: Phaser.GameObjects.Image;
  private crystalRing!: Phaser.GameObjects.Image;
  private statues: Phaser.GameObjects.Image[] = [];
  private statueGlow: Phaser.GameObjects.Image[] = [];
  private statueLit: Phaser.GameObjects.Image[] = [];
  private altar!: Phaser.GameObjects.Image;
  private runes: Phaser.GameObjects.Image[] = [];
  private runeGlow: Phaser.GameObjects.Image[] = [];
  private altarCircle!: Phaser.GameObjects.Container;
  private dim!: Phaser.GameObjects.Rectangle;
  private vig!: Phaser.GameObjects.Image;
  private clouds: Phaser.GameObjects.Image[] = [];
  private flames: Phaser.GameObjects.Image[] = [];
  private emitters = new Set<Phaser.GameObjects.Particles.ParticleEmitter>();
  /** objects that belong to the current cinematic; destroyed when returning to idle */
  private seq: Phaser.GameObjects.GameObject[] = [];
  private timers: Timer[] = [];
  private knight?: Phaser.GameObjects.Sprite;
  private aura?: Phaser.GameObjects.Container;
  private idle: SummonIdleState = { stones: 0, oneOk: false, tenOk: false };
  private orbitT = 0;
  private rate = 1;
  private stopUntil = 0;
  phase: 'idle' | 'anim' | 'reveal' = 'idle';
  private pulls: SummonPull[] = [];
  private revealed = false;
  private tier: 'A' | 'B' | 'C' = 'A';
  /** test hook: slows the whole sequence for frame captures (1 = normal) */
  debugRate = 1;

  constructor() {
    super('summon');
  }

  init(data: { idle?: SummonIdleState }) {
    if (data?.idle) this.idle = data.idle;
  }

  preload() {
    const img = ['sky', 'temple', 'altar', 'statue', 'statue_glow', 'stone', 'crystal', 'cloud0', 'cloud1',
      'bolt0', 'bolt1', 'bolt2', 'cone', 'shock', 'rays', 'vignette'];
    for (const k of img) if (!this.textures.exists(`sm_${k}`)) this.load.image(`sm_${k}`, `assets/summon/${k}.png`);
    if (!this.textures.exists('sm_runes')) this.load.spritesheet('sm_runes', 'assets/summon/runes.png', { frameWidth: meta.altar.rune[0], frameHeight: meta.altar.rune[1] });
  }

  create() {
    for (const k of ['bolt0', 'bolt1', 'bolt2', 'cone', 'shock', 'rays', 'vignette']) this.textures.get(`sm_${k}`).setFilter(Phaser.Textures.FilterMode.LINEAR);
    this.layer = this.add.layer();
    this.vfx = new Vfx(this, this.layer);
    this.stones = []; this.statues = []; this.statueGlow = []; this.statueLit = []; this.runes = []; this.runeGlow = [];
    this.clouds = []; this.flames = []; this.seq = []; this.timers = []; this.emitters.clear();
    this.knight = undefined; this.aura = undefined; this.phase = 'idle'; this.revealed = false;
    this.setRate(1);
    const cam = this.cameras.main;
    cam.setBounds(0, 0, W, H);
    this.view(2, W / 2, H / 2);
    audio.music('hub');

    const L = (o: Phaser.GameObjects.GameObject) => { this.layer.add(o); return o; };
    L(this.add.image(0, 0, 'sm_sky').setOrigin(0).setDepth(D.sky));
    // storm clouds wait off-screen above the temple (tier C rolls them in)
    for (let i = 0; i < 6; i++) {
      const c = this.add.image(i % 2 ? W + 420 : -420, 18 + (i >> 1) * 26, `sm_cloud${i % 2}`).setScale(2).setDepth(D.cloudBack + i)
        .setTint(0x4a4468).setAlpha(0.98).setFlipX(i % 3 === 0).setVisible(false);
      L(c); this.clouds.push(c);
    }
    L(this.add.image(0, 0, 'sm_temple').setOrigin(0).setDepth(D.temple));
    // statues: left faces the altar (right), right one is mirrored
    SX.forEach((x, i) => {
      const flip = i === 1;
      const ox = flip ? 1 - ST_ORG[0] : ST_ORG[0];
      const s = this.add.image(x, SY, 'sm_statue').setOrigin(ox, ST_ORG[1]).setFlipX(flip).setDepth(D.statue);
      const lit = this.add.image(x, SY, 'sm_statue').setOrigin(ox, ST_ORG[1]).setFlipX(flip).setDepth(D.statueFx)
        .setTint(0xffffff).setTintMode(Phaser.TintModes.ADD).setAlpha(0);
      const g = this.add.image(x, SY, 'sm_statue_glow').setOrigin(ox, ST_ORG[1]).setFlipX(flip).setDepth(D.statueFx + 1)
        .setBlendMode(ADD).setTint(0x7ff3ff).setAlpha(0.35);
      L(s); L(lit); L(g);
      this.statues.push(s); this.statueLit.push(lit); this.statueGlow.push(g);
      // a faint breathing glow in the statues' eyes
      this.tweens.add({ targets: g, alpha: 0.6, duration: 2200 + i * 300, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    });
    // braziers
    for (const x of [40, 600]) {
      const f = this.add.image(x, 262, 'g_flame').setOrigin(0.5, 0.9).setBlendMode(ADD).setTint(0xff8a3a).setScale(0.42, 0.5).setDepth(D.light);
      const f2 = this.add.image(x, 262, 'g_flame').setOrigin(0.5, 0.9).setBlendMode(ADD).setTint(0xffe0a0).setScale(0.2, 0.26).setDepth(D.light);
      const p = this.add.image(x, 262, 'g_flare').setBlendMode(ADD).setTint(0xff7a2a).setScale(0.9).setAlpha(0.35).setDepth(D.light);
      L(f); L(f2); L(p);
      this.flames.push(f, f2);
      this.tweens.add({ targets: [f, f2], scaleY: '*=1.18', duration: 140 + x / 20, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      this.tweens.add({ targets: p, alpha: 0.22, duration: 260, yoyo: true, repeat: -1 });
    }
    // dais glow on the floor around the altar: a slowly turning flattened rune circle
    const dais = this.add.container(AX, 286).setDepth(D.dais).setScale(1, 0.26);
    const dc = this.add.image(0, 0, 'g_runes').setBlendMode(ADD).setTint(0x4fd6e0).setAlpha(0.2).setScale(1.5);
    dais.add(dc); L(dais);
    this.tweens.add({ targets: dc, rotation: Math.PI * 2, duration: 60000, repeat: -1 });
    // altar + its lightable runes
    this.altar = this.add.image(AX, AY, 'sm_altar').setOrigin(meta.altar.origin[0], meta.altar.origin[1]).setDepth(D.altar);
    L(this.altar);
    meta.altar.runes.forEach(([rx, ry], i) => {
      const gl = this.add.image(AX + rx, AY + ry, 'g_orb').setBlendMode(ADD).setAlpha(0).setScale(0.55).setDepth(D.altarFx);
      const r = this.add.image(Math.round(AX + rx), Math.round(AY + ry), 'sm_runes', i).setBlendMode(ADD).setAlpha(0).setDepth(D.altarFx + 1);
      L(gl); L(r); this.runeGlow.push(gl); this.runes.push(r);
    });
    // magic circle on the altar top (flattened, turning)
    this.altarCircle = this.add.container(AX, AY).setDepth(D.altarFx).setScale(1, 0.25);
    const ac = this.add.image(0, 0, 'g_mc_knight').setBlendMode(ADD).setTint(0x7ff3ff).setScale(0.68).setAlpha(0.25);
    this.altarCircle.add(ac); L(this.altarCircle);
    this.tweens.add({ targets: ac, rotation: -Math.PI * 2, duration: 30000, repeat: -1 });
    // central crystal (x10)
    this.crystalGlow = this.add.image(AX, CRYSTAL_Y, 'g_flare').setBlendMode(ADD).setTint(0x6ab8ff).setScale(0.9).setAlpha(0.55).setDepth(D.crystal - 1);
    this.crystalRing = this.add.image(AX, CRYSTAL_Y + 30, 'g_ring').setBlendMode(ADD).setTint(0x7ff3ff).setScale(0.2, 0.05).setAlpha(0.5).setDepth(D.crystal - 1);
    this.crystal = this.add.image(AX, CRYSTAL_Y, 'sm_crystal').setDepth(D.crystal);
    L(this.crystalGlow); L(this.crystalRing); L(this.crystal);
    this.crystal.setInteractive(new Phaser.Geom.Rectangle(-10, -10, this.crystal.width + 20, this.crystal.height + 20), Phaser.Geom.Rectangle.Contains);
    this.crystal.on('pointerdown', () => this.tap(10, -1));
    this.crystal.on('pointerover', () => { if (this.phase === 'idle') this.crystalGlow.setScale(1.15); });
    this.crystal.on('pointerout', () => this.crystalGlow.setScale(0.9));
    // dust motes drifting up through the moonlight
    this.track(this.add.particles(0, 0, 'g_orb', {
      x: { min: 60, max: 580 }, y: { min: 140, max: 330 }, lifespan: 5000, speedY: { min: -10, max: -3 }, speedX: { min: -4, max: 4 },
      scale: { start: 0.18, end: 0 }, alpha: { start: 0.6, end: 0 }, tint: [0x7ff3ff, 0xfff2b0, 0x9fb4ff], frequency: 180, blendMode: ADD,
    }).setDepth(D.light));
    // darkness + vignette for the storm
    this.dim = this.add.rectangle(W / 2, H / 2, W + 40, H + 40, 0x04030a, 0).setDepth(D.dim);
    this.vig = this.add.image(W / 2, H / 2, 'sm_vignette').setDisplaySize(W, H).setDepth(D.vig).setAlpha(0.55);
    L(this.dim); L(this.vig);

    this.buildStones();
    this.events.once('shutdown', () => this.cleanup());
    this.game.events.emit('summon-ready');
  }

  // ------------------------------------------------------------------ idle state
  setIdle(s: SummonIdleState) {
    this.idle = s;
    if (this.phase === 'idle' && this.sys.isActive()) this.buildStones();
  }

  private buildStones() {
    for (const s of this.stones) { s.spr.destroy(); s.glow.destroy(); }
    this.stones = [];
    const n = Math.max(0, Math.min(10, this.idle.stones));
    for (let i = 0; i < n; i++) {
      const glow = this.add.image(0, 0, 'g_orb').setBlendMode(ADD).setTint(0x5fe6ff).setScale(0.9).setAlpha(0.7).setDepth(D.stoneFront);
      const spr = this.add.image(0, 0, 'sm_stone').setDepth(D.stoneFront);
      spr.setInteractive(new Phaser.Geom.Rectangle(-8, -8, spr.width + 16, spr.height + 16), Phaser.Geom.Rectangle.Contains);
      const idx = i;
      spr.on('pointerdown', () => this.tap(1, idx));
      spr.on('pointerover', () => { if (this.phase === 'idle' && this.idle.oneOk) glow.setScale(1.4).setAlpha(1); });
      spr.on('pointerout', () => glow.setScale(0.9).setAlpha(0.7));
      this.layer.add(glow); this.layer.add(spr);
      this.stones.push({ spr, glow, a: (i / n) * Math.PI * 2 });
    }
    const off = !this.idle.oneOk;
    for (const s of this.stones) { s.spr.setTint(off ? 0x6a6878 : 0xffffff); s.glow.setVisible(!off); }
    const tenOff = !this.idle.tenOk;
    this.crystal.setTint(tenOff ? 0x6a6878 : 0xffffff);
    this.crystalGlow.setAlpha(tenOff ? 0.12 : 0.55);
    this.crystalRing.setVisible(!tenOff);
    this.placeStones();
  }

  private tap(n: 1 | 10, idx: number) {
    if (this.phase !== 'idle') return;
    this.game.events.emit('summon-tap', n, idx);
  }

  private placeStones() {
    this.stones.forEach((s, i) => {
      const a = s.a + this.orbitT * 0.25;
      const x = ORBIT.x + Math.cos(a) * ORBIT.rx;
      const y = ORBIT.y + Math.sin(a) * ORBIT.ry + Math.sin(this.orbitT * 1.6 + i * 1.3) * 3;
      const front = Math.sin(a) > -0.15;
      s.spr.setPosition(Math.round(x), Math.round(y)).setDepth(front ? D.stoneFront : D.stoneBack);
      s.glow.setPosition(x, y).setDepth((front ? D.stoneFront : D.stoneBack) - 0.5);
    });
  }

  update(_t: number, dt: number) {
    const k = dt / 1000;
    if (this.phase === 'idle') {
      this.orbitT += k;
      this.placeStones();
      const bob = Math.round(Math.sin(this.orbitT * 1.3) * 3);
      if (this.crystal.visible) {
        this.crystal.y = CRYSTAL_Y + bob;
        this.crystalGlow.y = CRYSTAL_Y + bob;
        this.crystalRing.setScale(0.2 + Math.sin(this.orbitT * 2) * 0.02, 0.05);
      }
    }
    // hit-stop / speed-up rate
    const r = (performance.now() < this.stopUntil ? 0.03 : this.rate) * this.debugRate;
    if (this.time.timeScale !== r) this.applyRate(r);
  }

  // ------------------------------------------------------------------ timeline plumbing
  private setRate(r: number) { this.rate = r; this.applyRate(r * this.debugRate); }
  private applyRate(r: number) {
    this.time.timeScale = r;
    this.tweens.timeScale = r;
    this.anims.globalTimeScale = r;
    this.vfx?.update(r);
    for (const e of this.emitters) e.timeScale = r;
  }
  /** player tapped during the cinematic: run the rest at triple speed */
  speedUp() { if (this.phase === 'anim') this.setRate(3); }

  private at(ms: number, fn: () => void) {
    const t = this.time.delayedCall(ms, fn);
    this.timers.push(t);
    return t;
  }
  private own<T extends Phaser.GameObjects.GameObject>(o: T): T {
    this.layer.add(o);
    this.seq.push(o);
    return o;
  }
  private track<T extends Phaser.GameObjects.Particles.ParticleEmitter>(e: T): T {
    this.layer.add(e);
    this.emitters.add(e);
    e.timeScale = this.time.timeScale;
    return e;
  }
  private seqEmitter(e: Phaser.GameObjects.Particles.ParticleEmitter, lifeMs = 0) {
    this.track(e);
    this.seq.push(e);
    if (lifeMs) this.at(lifeMs, () => { e.stop(); });
    return e;
  }

  /** camera cut at an integer zoom, clamped so the view stays inside the 640x360 world */
  private view(z: number, x: number, y: number) {
    const cam = this.cameras.main;
    cam.setZoom(z);
    const hw = 640 / z, hh = 360 / z;
    cam.centerOn(Math.round(Phaser.Math.Clamp(x, hw, W - hw)), Math.round(Phaser.Math.Clamp(y, hh, H - hh)));
  }
  /** slow pan at the current zoom */
  private pan(x: number, y: number, ms: number) {
    const cam = this.cameras.main;
    const hw = 640 / cam.zoom, hh = 360 / cam.zoom;
    const tx = Phaser.Math.Clamp(x, hw, W - hw) - cam.width / 2, ty = Phaser.Math.Clamp(y, hh, H - hh) - cam.height / 2;
    this.tweens.add({ targets: cam, scrollX: tx, scrollY: ty, duration: ms, ease: 'Sine.easeInOut' });
  }
  private shake(ms: number, k: number) { this.cameras.main.shake(ms / this.rate, k); }
  private flash(ms: number, col = 0xffffff) {
    this.cameras.main.flash(ms / this.rate, (col >> 16) & 255, (col >> 8) & 255, col & 255);
  }
  private hitStop(ms: number) { this.stopUntil = performance.now() + ms / Math.max(1, this.rate); }

  // ------------------------------------------------------------------ the cinematic
  /** stage a batch whose results were already decided; resolves when the reveal should appear */
  play(pulls: SummonPull[], stoneIdx: number) {
    if (this.phase !== 'idle' || !pulls.length) return;
    this.pulls = pulls;
    this.phase = 'anim';
    this.revealed = false;
    this.setRate(1);
    audio.music('off');
    const best = pulls.reduce((a, b) => (b.rarity > a.rarity ? b : a), pulls[0]);
    this.tier = tierOf(best.rarity);
    const col = RARITY_COL[best.rarity];
    const ten = pulls.length > 1;
    // beat 1: the stones streak into the altar with light trails
    this.gather(ten ? this.stones.map((_, i) => i) : [stoneIdx >= 0 ? stoneIdx : 0], ten);
    const t0 = ten ? 700 : 480;
    if (this.tier === 'A') this.tierA(best, col, t0);
    else if (this.tier === 'B') this.tierB(best, col, t0);
    else this.tierC(best, col, t0);
  }

  private gather(idx: number[], ten: boolean) {
    const tx = AX, ty = AY - 8;
    const flying = idx.map(i => this.stones[i]).filter(Boolean);
    // a ten-pull draws the crystal in as well
    if (ten) {
      this.tweens.add({ targets: [this.crystal, this.crystalGlow], y: ty - 4, scale: 0.4, duration: 560, delay: 120, ease: 'Cubic.easeIn' });
      this.tweens.add({ targets: [this.crystal, this.crystalGlow, this.crystalRing], alpha: 0, duration: 120, delay: 580 });
    } else {
      this.tweens.add({ targets: [this.crystal, this.crystalGlow, this.crystalRing], alpha: 0, y: '-=20', duration: 400 });
    }
    audio.play('sm_gather', 0, ten ? 1 : 0.8);
    // the stones that stay behind sink into the dark so nothing floats in front of the knight
    for (const s of this.stones) {
      if (flying.includes(s)) continue;
      s.spr.disableInteractive();
      this.tweens.add({ targets: [s.spr, s.glow], alpha: 0, y: '+=6', duration: 520, delay: 200, ease: 'Sine.easeIn' });
    }
    flying.forEach((s, k) => {
      const x0 = s.spr.x, y0 = s.spr.y;
      const mx = (x0 + tx) / 2 + (x0 < tx ? -20 : 20), my = Math.min(y0, ty) - 40 - Math.random() * 20;
      s.spr.setDepth(D.light + 1); s.glow.setDepth(D.light).setScale(1.1).setAlpha(1);
      s.spr.disableInteractive();
      const trail = this.vfx.trail(s.spr, 'orb', [0x7ff3ff, 0xffffff, 0x5fa8ff], 0.42, 14, 420);
      this.seq.push(trail.em);
      const st = this.own(this.add.image(x0, y0, 'g_streak').setBlendMode(ADD).setTint(0x9ff6ff).setScale(0.6, 0.5).setOrigin(0.85, 0.5).setDepth(D.light));
      const p = { t: 0 };
      let px = x0, py = y0;
      this.tweens.add({
        targets: p, t: 1, duration: 420, delay: k * 28, ease: 'Cubic.easeIn',
        onUpdate: () => {
          const a = 1 - p.t;
          const x = a * a * x0 + 2 * a * p.t * mx + p.t * p.t * tx, y = a * a * y0 + 2 * a * p.t * my + p.t * p.t * ty;
          s.spr.setPosition(Math.round(x), Math.round(y)); s.glow.setPosition(x, y);
          st.setPosition(x, y).setRotation(Math.atan2(y - py, x - px)).setScale(0.4 + p.t * 0.9, 0.5);
          px = x; py = y;
        },
        onComplete: () => {
          trail.stop(); st.destroy();
          s.spr.setVisible(false); s.glow.setVisible(false);
          this.vfx.flare(tx, ty, 0x9ff6ff, ten ? 0.7 : 1.1, 260);
          if (k === flying.length - 1) { audio.play('sm_absorb'); this.shake(120, 0.003); }
        },
      });
    });
  }

  /** a soft glow that grows on the altar top while power builds */
  private altarGlow(col: number, ms: number, scale = 1.6) {
    const g = this.own(this.add.image(AX, AY - 2, 'g_flare').setBlendMode(ADD).setTint(col).setScale(0.3, 0.15).setAlpha(0).setDepth(D.light));
    this.tweens.add({ targets: g, alpha: 0.9, scaleX: scale, scaleY: scale * 0.45, duration: ms, ease: 'Sine.easeIn' });
    const c = this.altarCircle.list[0] as Phaser.GameObjects.Image;
    this.tweens.add({ targets: c, alpha: 0.9, duration: ms });
    c.setTint(col);
    return g;
  }

  private motesUp(col: number, ms: number, freq = 50, spread = 50) {
    this.seqEmitter(this.add.particles(AX, AY - 4, 'g_orb', {
      x: { min: -spread, max: spread }, y: { min: -4, max: 4 }, lifespan: { min: 700, max: 1300 },
      speedY: { min: -90, max: -30 }, speedX: { min: -10, max: 10 }, scale: { start: 0.35, end: 0 },
      alpha: { start: 1, end: 0 }, tint: [col, 0xffffff], frequency: freq, blendMode: ADD,
    }).setDepth(D.light + 2), ms);
  }

  private spawnKnight(p: SummonPull, anim: 'idle' | 'kneel' | 'fall', frame = 0) {
    const m = SPRITES[p.sprite];
    const k = this.own(this.add.sprite(AX, AY, p.sprite, 0).setOrigin(m.pivot[0] / m.cell, m.pivot[1] / m.cell).setDepth(D.knight));
    if (anim === 'idle') k.play(`${p.sprite}:idle`);
    else if (anim === 'fall') k.play(`${p.sprite}:fall`);
    else this.knightFrame(k, p, 'kneel', frame);
    this.knight = k;
    return k;
  }
  private knightFrame(k: Phaser.GameObjects.Sprite, p: SummonPull, anim: 'kneel' | 'rise', i: number) {
    const m = SPRITES[p.sprite];
    const cols = Math.max(...Object.values(m.anims).map(a => a.frames));
    k.anims.stop();
    k.setFrame(m.anims[anim].row * cols + i);
  }
  /** glow-in: the body burns in the rarity colour and cools to its own colours */
  private burnIn(k: Phaser.GameObjects.Sprite, col: number, ms: number) {
    k.setTintMode(Phaser.TintModes.ADD).setTint(col);
    const c = { v: 1 };
    this.tweens.add({ targets: c, v: 0, duration: ms, ease: 'Quad.easeOut', onUpdate: () => {
      const r = Math.round(((col >> 16) & 255) * c.v), g = Math.round(((col >> 8) & 255) * c.v), b = Math.round((col & 255) * c.v);
      k.setTint((r << 16) | (g << 8) | b);
    }, onComplete: () => { k.clearTint(); k.setTintMode(Phaser.TintModes.MULTIPLY); } });
  }
  /** slow rise from the kneel to the proud stance */
  private rise(p: SummonPull, col: number, t: number, step: number) {
    const times = [0, 1.4, 2.6, 3.5, 4.3, 5.2, 6.4, 7.4].map(x => t + x * step);
    times.forEach((tt, i) => this.at(tt, () => {
      if (!this.knight) return;
      this.knightFrame(this.knight, p, 'rise', i);
      if (i === 1) audio.play('sm_rise');
      if (i === 5) {
        // proud stance: a glint on the raised weapon, a ring of light at the feet
        this.vfx.star(AX + 3, AY - 46, col, 1.1, 700);
        this.vfx.star(AX + 3, AY - 46, 0xffffff, 0.6, 500);
        this.vfx.ring(AX, AY, col, 60, 600);
        this.burst(AX, AY - 18, col, 26, 120);
        audio.play('sm_glint');
      }
    }));
    return times[times.length - 1];
  }
  private burst(x: number, y: number, col: number, n = 20, speed = 120, tex = 'shard') {
    return this.vfx.burst(x, y, { tex, n, tint: [col, 0xffffff], speed: [speed * 0.3, speed], life: [400, 900], scale: [0.45, 0], depth: D.light + 4 });
  }
  private auraOn(col: number, big: boolean) {
    const c = this.own(this.add.container(AX, AY).setDepth(D.altarFx + 1).setScale(1, 0.26));
    const a = this.add.image(0, 0, 'g_mc_knight').setBlendMode(ADD).setTint(col).setScale(0.05).setAlpha(0.95);
    c.add(a);
    this.tweens.add({ targets: a, scale: 0.62, duration: 500, ease: 'Back.easeOut' });
    this.tweens.add({ targets: a, rotation: Math.PI * 2, duration: 9000, repeat: -1 });
    if (big) {
      const b = this.add.image(0, 0, 'g_mc_crown').setBlendMode(ADD).setTint(col).setScale(0.05).setAlpha(0.8);
      c.add(b);
      this.tweens.add({ targets: b, scale: 0.85, duration: 700, ease: 'Back.easeOut' });
      this.tweens.add({ targets: b, rotation: -Math.PI * 2, duration: 14000, repeat: -1 });
    }
    this.aura = c;
  }
  private done(ms: number) {
    this.at(ms, () => this.finish());
  }
  private finish() {
    if (this.revealed) return;
    this.revealed = true;
    this.phase = 'reveal';
    this.setRate(1);
    this.game.events.emit('summon-reveal', this.pulls, this.tier);
  }

  // ---------------------------------------------------------- tier A: a simple, bright arrival (~3 s)
  private tierA(p: SummonPull, col: number, t0: number) {
    const tint = p.rarity === 0 ? 0xd8e4ff : col;
    this.at(t0, () => {
      this.altarGlow(tint, 1000, 1.3);
      this.motesUp(tint, 1000, 70, 40);
      audio.play('sm_charge', 0, 0.5, 0);
      this.shake(900, 0.0015);
    });
    this.at(t0 + 700, () => this.shake(300, 0.003));
    this.at(t0 + 1050, () => {
      this.flash(260);
      const k = this.spawnKnight(p, 'idle');
      this.burnIn(k, tint, 500);
      this.vfx.flare(AX, AY - 20, tint, 1.6, 500);
      this.vfx.ring(AX, AY, tint, 50, 500);
      this.burst(AX, AY - 18, tint, 16, 100);
      this.auraOn(tint, false);
      audio.play('sm_appear', 0, 0.7, 0);
      this.view(3, AX, AY - 24);
    });
    this.done(t0 + 2050);
  }

  // ---------------------------------------------------------- tier B: runes, a pillar of light, the kneel (~5 s)
  private tierB(p: SummonPull, col: number, t0: number) {
    let glow: Phaser.GameObjects.Image;
    this.at(t0, () => {
      this.view(3, AX - 50, AY - 30);
      this.pan(AX + 50, AY - 30, 1350);
      glow = this.altarGlow(col, 1500, 1.4);
      audio.play('sm_charge', 0, 0.8, 1);
    });
    // runes light one by one, the shaking grows
    for (let i = 0; i < 8; i++) {
      this.at(t0 + 120 + i * 160, () => {
        this.runes[i].setTint(col).setAlpha(1);
        this.runeGlow[i].setTint(col).setAlpha(0.9);
        this.vfx.flare(this.runes[i].x, this.runes[i].y, col, 0.35, 220);
        audio.play('sm_rune', 0, 0.8, i);
        this.shake(170, 0.001 + i * 0.0006);
      });
    }
    const tp = t0 + 1550;
    // the pillar of light erupts in the rarity colour
    this.at(tp, () => {
      this.view(2, W / 2, H / 2);
      const beam = this.own(this.add.image(AX, AY + 6, 'g_beam').setOrigin(0.5, 1).setBlendMode(ADD).setTint(col).setScale(0.2, 0).setDepth(D.light + 3));
      const core = this.own(this.add.image(AX, AY + 6, 'g_beam').setOrigin(0.5, 1).setBlendMode(ADD).setTint(0xffffff).setScale(0.08, 0).setDepth(D.light + 4));
      const wide = this.own(this.add.image(AX, AY + 6, 'g_beam').setOrigin(0.5, 1).setBlendMode(ADD).setTint(col).setScale(0.6, 0).setAlpha(0.45).setDepth(D.light + 2));
      this.tweens.add({ targets: beam, scaleY: 1.05, scaleX: 0.95, duration: 260, ease: 'Cubic.easeOut' });
      this.tweens.add({ targets: core, scaleY: 1.05, scaleX: 0.3, duration: 220, ease: 'Cubic.easeOut' });
      this.tweens.add({ targets: wide, scaleY: 1.05, scaleX: 2.2, duration: 420, ease: 'Cubic.easeOut' });
      this.tweens.add({ targets: [beam, core], scaleX: '*=1.12', duration: 90, yoyo: true, repeat: 8, delay: 260 });
      this.vfx.flare(AX, AY, col, 3, 700);
      this.vfx.ring(AX, AY + 4, col, 110, 700);
      this.burst(AX, AY - 10, col, 30, 220);
      for (const r of this.runes) this.tweens.add({ targets: r, alpha: 0.5, duration: 80, yoyo: true, repeat: 5 });
      this.seqEmitter(this.add.particles(AX, AY, 'g_orb', {
        x: { min: -14, max: 14 }, lifespan: 900, speedY: { min: -320, max: -160 }, scale: { start: 0.5, end: 0 },
        alpha: { start: 1, end: 0 }, tint: [col, 0xffffff], frequency: 18, blendMode: ADD,
      }).setDepth(D.light + 5), 1000);
      this.shake(900, 0.007);
      audio.play('sm_pillar', 0, 1, 1);
      // fade the pillar into the arrival
      this.at(950, () => {
        this.tweens.add({ targets: [beam, core, wide], scaleX: 0.02, alpha: 0, duration: 380, ease: 'Cubic.easeIn' });
        if (glow) this.tweens.add({ targets: glow, alpha: 0.4, duration: 400 });
      });
    });
    const ta = tp + 1080;
    // the knight kneels on the altar, head bowed, then slowly rises
    this.at(ta, () => {
      this.flash(220);
      const k = this.spawnKnight(p, 'kneel', 2);
      this.burnIn(k, col, 900);
      this.vfx.flare(AX, AY - 14, col, 1.8, 500);
      this.vfx.ring(AX, AY, col, 70, 600);
      this.auraOn(col, p.rarity >= 4);
      this.motesUp(col, 2200, 90, 30);
      audio.play('sm_appear', 0, 0.9, 1);
      this.view(3, AX, AY - 26);
    });
    this.at(ta + 120, () => this.knightFrame(this.knight!, p, 'kneel', 3));
    const end = this.rise(p, col, ta + 650, 150);
    this.done(end + 500);
  }

  // ---------------------------------------------------------- tier C: the storm and the fall from the sky (~9 s)
  private tierC(p: SummonPull, col: number, t0: number) {
    const glow = { g: undefined as Phaser.GameObjects.Image | undefined };
    this.at(t0, () => {
      glow.g = this.altarGlow(0xdfe8ff, 2600, 1.2);
      audio.play('sm_charge', 0, 1, 2);
      audio.play('sm_wind', 0, 1);
      // darkness falls, the storm rolls in from both sides
      this.tweens.add({ targets: this.dim, fillAlpha: 0.5, duration: 1600 });
      this.tweens.add({ targets: this.vig, alpha: 1, duration: 1600 });
      this.clouds.forEach((c, i) => {
        c.setVisible(true);
        const tx = [70, 560, 210, 420, 330, 120][i];
        this.tweens.add({ targets: c, x: tx, duration: 1700 + i * 140, ease: 'Cubic.easeOut' });
      });
      this.tweens.add({ targets: this.flames, alpha: 0.35, duration: 1200 });
      this.shake(1800, 0.0012);
    });
    // lightning strikes the god-knight statues, again and again
    const strikes: [number, number, number?][] = [[1000, 0], [1500, 1], [2050, 0, 3], [2550, 1, 3], [3050, 2]];
    for (const [dt, who, zoom] of strikes) {
      this.at(t0 + dt, () => {
        if (zoom) this.view(zoom, SX[who], SY - ST_HEAD + 30);
        else this.view(2, W / 2, H / 2);
        if (who === 2) { this.strike(0, col); this.strike(1, col); } else this.strike(who, col);
      });
    }
    // the runes blaze in the rarity colour: the first real hint
    this.at(t0 + 3050, () => {
      this.runes.forEach((r, i) => { r.setTint(col).setAlpha(1); this.runeGlow[i].setTint(col).setAlpha(1); });
      glow.g?.setTint(col);
      (this.altarCircle.list[0] as Phaser.GameObjects.Image).setTint(col);
    });
    // the clouds part and a spotlight comes down from the sky
    const ts = t0 + 3600;
    let cone: Phaser.GameObjects.Image;
    let cone2: Phaser.GameObjects.Image;
    this.at(ts, () => {
      this.view(2, W / 2, H / 2);
      this.clouds.forEach((c, i) => this.tweens.add({ targets: c, x: c.x + (c.x < AX ? -60 : 60), duration: 900, ease: 'Sine.easeOut', delay: i * 30 }));
      cone = this.own(this.add.image(AX, -12, 'sm_cone').setOrigin(0.5, 0).setBlendMode(ADD).setTint(col).setScale(0.9, 0).setAlpha(0.9).setDepth(D.light));
      cone2 = this.own(this.add.image(AX, -12, 'sm_cone').setOrigin(0.5, 0).setBlendMode(ADD).setTint(0xffffff).setScale(0.35, 0).setAlpha(0.6).setDepth(D.light + 1));
      const rays = this.own(this.add.image(AX, -10, 'sm_rays').setOrigin(0.5, 0).setBlendMode(ADD).setTint(col).setScale(1.6, 0).setAlpha(0.55).setDepth(D.light - 1));
      cone.setAlpha(0); cone2.setAlpha(0);
      this.tweens.add({ targets: [cone, cone2], scaleY: (AY + 18) / 360, duration: 620, ease: 'Cubic.easeIn' });
      this.tweens.add({ targets: cone, alpha: 0.9, duration: 520 });
      this.tweens.add({ targets: cone2, alpha: 0.6, duration: 520 });
      this.tweens.add({ targets: rays, scaleY: 1.2, duration: 900, ease: 'Sine.easeOut' });
      this.tweens.add({ targets: rays, alpha: 0.3, duration: 1200, yoyo: true, repeat: -1, delay: 900 });
      const pool = this.own(this.add.image(AX, AY + 2, 'g_flare').setBlendMode(ADD).setTint(col).setScale(0.2, 0.06).setAlpha(0).setDepth(D.light));
      this.tweens.add({ targets: pool, alpha: 1, scaleX: 2.4, scaleY: 0.55, duration: 700, delay: 500 });
      this.tweens.add({ targets: this.dim, fillAlpha: 0.62, duration: 600 });
      audio.play('sm_spot', 0, 1, 2);
    });
    // a star at the top of the light: it is the knight, falling
    const tf = ts + 1050;
    this.at(tf - 250, () => { this.vfx.star(AX, 14, col, 1.2, 600); audio.play('sm_fall'); });
    const fallMs = 760;
    this.at(tf, () => {
      const k = this.spawnKnight(p, 'fall');
      // drawn above the spotlight so the silhouette reads against the light
      k.setY(-26).setDepth(D.light + 5);
      this.burnIn(k, col, fallMs * 0.8);
      const tr = this.vfx.trail(k, 'orb', [col, 0xffffff], 0.6, 10, 360);
      this.seq.push(tr.em);
      const streak = this.own(this.add.image(AX, -30, 'g_beam').setOrigin(0.5, 1).setBlendMode(ADD).setTint(col).setScale(0.18, 0.2).setDepth(D.lit + 1));
      this.tweens.add({
        targets: k, y: AY, duration: fallMs, ease: 'Quad.easeIn',
        onUpdate: () => { streak.setPosition(AX, k.y - 20).setScale(0.18, Math.min(0.9, (k.y + 40) / 300)); },
        onComplete: () => { tr.stop(); streak.destroy(); this.land(p, col, cone, cone2, glow.g); },
      });
      for (let i = 1; i < 6; i++) this.at(i * (fallMs / 6), () => this.afterimage(k, col));
    });
    const tl = tf + fallMs;
    // rise in close-up, then pull back
    this.at(tl + 950, () => this.view(4, AX, AY - 22));
    const end = this.rise(p, col, tl + 1500, 170);
    this.at(tl + 1500 + 4.3 * 170, () => this.view(3, AX, AY - 34));
    this.at(end + 150, () => {
      this.view(3, AX, AY - 40);
      // final forks of lightning frame the newcomer
      this.bolt(AX - 78, AY + 16, col, 0.85);
      this.bolt(AX + 84, AY + 14, col, 0.8);
      this.flash(120, col);
      audio.play('sm_thunder', 0, 0.7);
    });
    this.done(end + 900);
  }

  private afterimage(k: Phaser.GameObjects.Sprite, col: number) {
    const g = this.own(this.add.sprite(k.x, k.y, k.texture.key, k.frame.name).setOrigin(k.originX, k.originY)
      .setTint(col).setTintMode(Phaser.TintModes.ADD).setAlpha(0.5).setDepth(D.lit));
    this.tweens.add({ targets: g, alpha: 0, duration: 260, onComplete: () => g.destroy() });
  }

  /** the slam: hit-stop, flash, shockwave, dust, cracked altar, then the knight kneels */
  private land(p: SummonPull, col: number, cone?: Phaser.GameObjects.Image, cone2?: Phaser.GameObjects.Image, glow?: Phaser.GameObjects.Image) {
    const k = this.knight!;
    this.knightFrame(k, p, 'kneel', 0);
    k.setDepth(D.light + 5);
    this.hitStop(190);
    this.flash(200);
    this.shake(700, 0.014);
    audio.play('sm_land');
    const sw = this.own(this.add.image(AX, AY + 2, 'sm_shock').setBlendMode(ADD).setTint(col).setScale(0.05, 0.015).setDepth(D.light + 6));
    this.tweens.add({ targets: sw, scaleX: 3.2, scaleY: 0.85, alpha: 0, duration: 900, ease: 'Cubic.easeOut' });
    const sw2 = this.own(this.add.image(AX, AY + 2, 'sm_shock').setBlendMode(ADD).setTint(0xffffff).setScale(0.05, 0.015).setDepth(D.light + 6));
    this.tweens.add({ targets: sw2, scaleX: 1.8, scaleY: 0.48, alpha: 0, duration: 600, ease: 'Cubic.easeOut' });
    const cr = this.own(this.add.image(AX, AY, 'g_crack').setBlendMode(ADD).setTint(col).setScale(0.9, 0.24).setDepth(D.altarFx + 2));
    this.tweens.add({ targets: cr, alpha: 0.35, duration: 1600, delay: 300 });
    this.vfx.flare(AX, AY - 10, 0xffffff, 2.2, 450);
    this.vfx.flare(AX, AY - 10, col, 3.4, 800);
    this.burst(AX, AY - 4, col, 40, 260);
    // dust and debris thrown off the altar
    this.vfx.burst(AX, AY, { tex: 'orb', n: 34, tint: [0x8a7f9a, 0x5a5168, 0xb0a6c0], speed: [60, 200], angle: [190, 350], life: [500, 1000], scale: [0.6, 0], gravity: 260, depth: D.light + 3, alpha: 0.7 });
    this.vfx.burst(AX, AY, { tex: 'shard', n: 18, tint: [0xc8c0d8, 0x6a6278], speed: [80, 260], angle: [200, 340], life: [500, 900], scale: [0.35, 0], gravity: 520, depth: D.light + 3 });
    this.statueLit.forEach(s => { s.setTint(col).setAlpha(0.6); this.tweens.add({ targets: s, alpha: 0, duration: 500 }); });
    for (const r of this.runes) { r.setTint(0xffffff); this.at(300, () => r.setTint(col)); }
    // the spotlight narrows and softens so the kneeling knight is not washed out
    if (cone) this.tweens.add({ targets: cone, scaleX: '*=0.6', alpha: 0.32, duration: 1000, delay: 200 });
    if (cone2) this.tweens.add({ targets: cone2, scaleX: '*=0.4', alpha: 0.12, duration: 1000, delay: 200 });
    if (glow) this.tweens.add({ targets: glow, alpha: 0.5, duration: 600 });
    this.auraOn(col, true);
    this.at(160, () => this.knightFrame(k, p, 'kneel', 1));
    this.at(330, () => this.knightFrame(k, p, 'kneel', 2));
    this.at(900, () => this.knightFrame(k, p, 'kneel', 3));
    this.motesUp(col, 4200, 60, 26);
    // a swirl of motes around the kneeling knight
    this.seqEmitter(this.add.particles(AX, AY - 18, 'g_orb', {
      emitZone: { type: 'edge', source: new Phaser.Geom.Ellipse(0, 0, 70, 22), quantity: 40 } as Phaser.Types.GameObjects.Particles.EmitZoneData,
      lifespan: 900, speedY: { min: -40, max: -12 }, scale: { start: 0.3, end: 0 }, alpha: { start: 1, end: 0 },
      tint: [col, 0xffffff], frequency: 30, blendMode: ADD,
    }).setDepth(D.light + 2), 3600);
  }

  /** lightning bolt from the sky to (x, y) */
  private bolt(x: number, y: number, col: number, k = 1) {
    const b = this.own(this.add.image(x, y, `sm_bolt${Math.floor(Math.random() * 3)}`).setOrigin(0.5, 1).setBlendMode(ADD)
      .setTint(0xffffff).setScale(k * 0.9, (y + 30) / 356).setFlipX(Math.random() < 0.5).setDepth(D.light + 8));
    const b2 = this.own(this.add.image(x, y, b.texture.key).setOrigin(0.5, 1).setBlendMode(ADD).setTint(col)
      .setScale(k * 1.6, (y + 30) / 356).setFlipX(b.flipX).setAlpha(0.8).setDepth(D.light + 7));
    this.tweens.add({ targets: [b, b2], alpha: 0.15, duration: 50, yoyo: true, repeat: 2, onComplete: () => {
      this.tweens.add({ targets: [b, b2], alpha: 0, duration: 220, onComplete: () => { b.destroy(); b2.destroy(); } });
    } });
    this.vfx.flare(x, y, col, 1.6, 400);
    this.burst(x, y, col, 14, 160);
  }

  private strike(i: number, col: number) {
    const x = SX[i] + (i === 0 ? 6 : -6), y = SY - ST_HEAD;
    this.bolt(x, y, col, 1);
    this.flash(140, 0xd8e0ff);
    this.shake(260, 0.006);
    audio.play('sm_thunder', 0, 1);
    // the statue is lit by the strike; its eyes and blade keep burning in the rarity colour
    this.statueLit[i].setTint(0xffffff).setAlpha(0.9);
    this.tweens.add({ targets: this.statueLit[i], alpha: 0, duration: 420 });
    this.tweens.killTweensOf(this.statueGlow[i]);
    this.statueGlow[i].setTint(col).setAlpha(1);
    // clouds flicker
    for (const c of this.clouds) {
      c.setTint(0xc4c0f0);
      this.at(70, () => c.setTint(0x4a4468));
    }
  }

  // ------------------------------------------------------------------ skip / back to idle
  /** jump to the end state: the knight standing proud on the altar, reveal immediately */
  skip() {
    if (this.phase !== 'anim') return;
    const p = this.pulls.reduce((a, b) => (b.rarity > a.rarity ? b : a), this.pulls[0]);
    const col = RARITY_COL[p.rarity];
    for (const t of this.timers) t.remove(false);
    this.timers = [];
    this.stopUntil = 0;
    for (const o of this.seq) if (o !== this.knight && o !== this.aura) o.destroy();
    this.seq = this.seq.filter(o => o === this.knight || o === this.aura);
    if (!this.knight) this.spawnKnight(p, 'kneel', 3);
    this.tweens.killTweensOf(this.knight!);
    this.knight!.setPosition(AX, AY).setAlpha(1).clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
    if (this.tier === 'A') this.knight!.play(`${p.sprite}:idle`); else this.knightFrame(this.knight!, p, 'rise', 7);
    if (!this.aura) this.auraOn(col, p.rarity >= 4);
    this.view(2, W / 2, H / 2);
    for (const s of this.stones) { s.spr.setVisible(false); s.glow.setVisible(false); }
    this.crystal.setAlpha(0); this.crystalGlow.setAlpha(0); this.crystalRing.setAlpha(0);
    if (this.tier === 'C') {
      this.dim.fillAlpha = 0.5; this.vig.setAlpha(1);
      this.clouds.forEach((c, i) => { this.tweens.killTweensOf(c); c.setVisible(true).setX([0, 630, 180, 460, 330, 60][i]).setTint(0x4a4468); });
      this.runes.forEach((r, i) => { r.setTint(col).setAlpha(1); this.runeGlow[i].setTint(col).setAlpha(1); });
    }
    this.finish();
  }

  /** after the reveal: the knight dissolves into light, the storm clears, new stones take their orbit */
  toIdle(s: SummonIdleState) {
    this.idle = s;
    for (const t of this.timers) t.remove(false);
    this.timers = [];
    const k = this.knight;
    if (k) {
      const col = RARITY_COL[this.pulls[0] ? Math.max(...this.pulls.map(x => x.rarity)) : 0];
      this.vfx.flare(k.x, k.y - 18, col, 1.4, 400);
      this.burst(k.x, k.y - 18, col, 18, 90, 'orb');
    }
    for (const o of this.seq) o.destroy();
    this.seq = [];
    this.knight = undefined; this.aura = undefined;
    this.setRate(1);
    this.view(2, W / 2, H / 2);
    this.tweens.add({ targets: this.dim, fillAlpha: 0, duration: 900 });
    this.tweens.add({ targets: this.vig, alpha: 0.55, duration: 900 });
    this.tweens.add({ targets: this.flames, alpha: 1, duration: 900 });
    this.clouds.forEach((c, i) => this.tweens.add({ targets: c, x: i % 2 ? W + 420 : -420, duration: 1400, ease: 'Cubic.easeIn', onComplete: () => c.setVisible(false) }));
    this.runes.forEach((r, i) => { this.tweens.add({ targets: [r, this.runeGlow[i]], alpha: 0, duration: 700 }); });
    this.statueGlow.forEach((g, i) => { g.setTint(0x7ff3ff); this.tweens.add({ targets: g, alpha: 0.35, duration: 800, onComplete: () => this.tweens.add({ targets: g, alpha: 0.6, duration: 2200 + i * 300, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' }) }); });
    const c = this.altarCircle.list[0] as Phaser.GameObjects.Image;
    c.setTint(0x7ff3ff); this.tweens.add({ targets: c, alpha: 0.25, duration: 800 });
    this.crystal.setPosition(AX, CRYSTAL_Y).setScale(1).setAlpha(0);
    this.crystalGlow.setPosition(AX, CRYSTAL_Y).setScale(0.9);
    this.crystalRing.setAlpha(0);
    this.tweens.add({ targets: [this.crystal, this.crystalRing], alpha: 1, duration: 700 });
    this.tweens.add({ targets: this.crystalGlow, alpha: s.tenOk ? 0.55 : 0.12, duration: 700 });
    this.phase = 'idle';
    this.pulls = [];
    this.buildStones();
    for (const st of this.stones) {
      st.spr.setAlpha(0); st.glow.setAlpha(0);
      this.tweens.add({ targets: st.spr, alpha: 1, duration: 600 });
      this.tweens.add({ targets: st.glow, alpha: 0.7, duration: 600 });
    }
    audio.music('hub');
  }

  private cleanup() {
    for (const t of this.timers) t.remove(false);
    this.timers = [];
    this.emitters.clear();
    this.anims.globalTimeScale = 1;
    this.stopUntil = 0;
    this.phase = 'idle';
  }
}
