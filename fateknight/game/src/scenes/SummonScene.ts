import Phaser from 'phaser';
import { audio } from '../audio/sfx';
import { SPRITES } from './BootScene';
import { faceKey, sheetMeta } from './sheets';
import { Vfx } from './Vfx';
import { KIT_PAL, asFamily } from './FxKit';
import { KnightAura } from './KnightAura';
import { CLASSES } from '../core/data';
import { DEITY, DEITY_FAMILIES, pickDeities, type DeityFamily, type DeityView } from './deities';

/**
 * Summoning altar. The backdrop is the owner's temple painting (/ui-art/bg_summon_temple.webp, 1600x900
 * drawn at 0.4 to fill the 640x360 world): two haloed god-knight statues flank a round rune dais under an
 * opening of starry sky. The scene only adds light on top of it: twinkling stars, blue spirit wisps,
 * brazier flicker, a slow pulse in the dais runes. Soul stones orbit the dais (tap one = x1), the crystal
 * above it is the x10. The App runs `summon()` first (the results are fixed before anything plays) and
 * then hands the pulls to `play()`.
 *
 * One ceremony, escalating with the best rarity in the batch (x10 = the same ceremony driven by its best
 * pull, the stones and the crystal all glide in together):
 *   all       the stones lift and glide into the dais on light trails -> the dais charges, its crosses
 *             light one by one -> the knight forms as a silhouette of light, then its colours burn in
 *   r2+       both statues awaken (halo, eyes, sword ignite) and send beams into the dais; the knight
 *             kneels and slowly rises; r3+ god rays from the sky
 *   r4+       the knight-deity of the pulled knight's family (art/deity_pack.py, scenes/deities.ts) descends
 *             in the sky opening, facing the altar, raises its power and drives it down into the dais
 *             (shockwave, runes blaze), then ascends as the knight appears
 *   r5+       a storm darkens the temple first and lightning strikes the statues awake; deities of other
 *             families stand with the primary one in a tiered choir, turned towards the altar (r5 two, r6
 *             four, r7 six)
 *   family stone (หินตระกูล, `pull.stone`): the stone that glides in wears the family colour, and the
 *             family's deity always descends: below Legendary as a lighter, smaller lone figure in place of
 *             the pillar; from Legendary up the normal ceremony (its family is already the primary one).
 *             Presentation only: the pull was decided before anything plays.
 * Durations (tap -> reveal at 1x): ~4.5 / 5 / 6 / 7 / 8.5 / 9.5 / 10.5 / 12 s for rarities 0..7.
 * Timeline time runs on the scene clock so a tap speeds everything up (time, tweens, anims and particles
 * share one rate) and skip jumps to the end.
 */

export interface SummonPull {
  uuid: string; classId: string; sprite: string; name: string; rarity: number; growth: string;
  pity?: 'epic' | 'legendary'; real: boolean;
  /** family of the หินตระกูล this pull used (presentation only) */
  stone?: string;
  /** this pull used a หินระดับ (presentation only: the stone that glides in wears the rarity colour) */
  rstone?: boolean;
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
/** the painting is 1600x900; everything below is in world units (painting px x 0.4) */
const BG = 0.4;
/** top face of the painted dais */
const DAIS = { x: 320, y: 230.5, rx: 80, ry: 8 };
/** the knight's feet on the dais top */
const AX = 320, AY = 234;
/** how flat a circle lying on the dais top is drawn (the painted top face's own height / width) */
const FLAT = DAIS.ry / DAIS.rx;
/** scale that makes a round texture span `frac` of the dais top's width, so nothing drawn on the top overhangs it */
const onDais = (img: { width: number }, frac = 0.95) => frac * 2 * DAIS.rx / img.width;
const ORBIT = { x: 320, y: 238, rx: 124, ry: 22 };
const CRYSTAL_Y = 146;
/** knight sprite scale (96px cells, ~58px tall bodies): integer so the pixels stay crisp */
const KS = 2;
/** statues: halo centre, face, sword guard and tip (left, right) */
const HALO = [[127, 40], [515, 40]];
const HALO_R = 16.5;
const FACE = [[135, 45], [508, 45]];
const GUARD = [[151, 110], [493, 110]];
const TIP = [[149, 186], [495, 186]];
/** painted fires: x, y, size (wall torches, pillar torches, the two big braziers) */
const FIRES: [number, number, number][] = [[14, 112, 0.6], [78, 193, 0.55], [36, 252, 1], [628, 112, 0.6], [564, 193, 0.55], [604, 252, 1]];
/** painted blue spirit flames among the ruins */
const WISPS: [number, number][] = [[205, 148], [169, 151], [430, 163], [471, 176], [440, 192], [199, 195], [390, 191], [235, 208], [417, 211]];
/** bright stars in the sky opening */
const STARS: [number, number][] = [[274.8, 25.6], [289.2, 6], [257.6, 32], [326, 7.6], [295.2, 12.8], [266, 11.6], [350, 44], [314, 16.8], [340.8, 29.6],
  [359.2, 46.8], [354, 10.8], [416.4, 22.4], [399.6, 38.4], [326.8, 40], [383.2, 44.8], [253.2, 10], [390, 46.4], [410.4, 25.6]];
/** the gold crosses around the dais side: they are the runes that light up */
const CROSSES: [number, number][] = [632, 665, 705, 752, 801, 850, 897, 937, 967].map(x => {
  const d = (x - 800) / 170;
  return [x * BG, 250.5 - 2.5 * d * d] as [number, number];
});
/** where the deities stand (world px). The painted figures (art/deity_pack.py) are drawn at `h` world px
 *  tall, placed by their belt anchor. The primary stands at the centre above the dais; the others form a
 *  tiered choir around it inside the sky opening, between the two statues (STAGE), each turned to face
 *  the altar (the right one mirrored): pair A low beside it, pair B higher and further out, pair C
 *  highest, behind its shoulders. Further back = smaller, dimmer and drawn behind the nearer ones. */
const MAIN: { belt: number; h: number }[] = [
  { belt: 0, h: 0 }, { belt: 0, h: 0 }, { belt: 0, h: 0 }, { belt: 0, h: 0 },
  { belt: 136, h: 238 }, { belt: 134, h: 232 }, { belt: 132, h: 226 }, { belt: 130, h: 220 },
];
interface Slot { dx: number; belt: number; h: number; z: number; tint: number }
const PAIR_A = (h: number, belt: number, dx: number): Slot => ({ dx, belt, h, z: 1.5, tint: 0xffffff });
const CHOIR: Slot[][] = [[], [], [], [], [],
  [PAIR_A(170, 164, 106)],
  [PAIR_A(146, 176, 104), { dx: 116, belt: 92, h: 118, z: 1, tint: 0xdcdcec }],
  [PAIR_A(134, 184, 102), { dx: 118, belt: 94, h: 112, z: 1, tint: 0xdcdcec }, { dx: 64, belt: 50, h: 88, z: 0.5, tint: 0xc4c4da }],
];
/** the gap between the statues the choir keeps inside (world x) */
const STAGE = [174, 466];
/** one deity on screen: its pieces live in a container (`c`, in texture px, scaled to world size) so it floats and bows as one */
interface Deity { fam: DeityFamily; c: Phaser.GameObjects.Container; body: Img; aura: Img; glow: Img; m: DeityView; flip: boolean; s: number; at: (k: keyof DeityView) => [number, number] }

// ------------------------------------------------------------------ pacing per rarity (ms at 1x)
const GLIDE = [950, 1000, 1050, 1100, 1150, 1200, 1250, 1300];
const CHARGE = [800, 850, 950, 1050, 1100, 1150, 1200, 1600];
const AWAKEN = [0, 0, 650, 850, 2000, 2500, 2800, 3200];
const PILLAR = [480, 560, 600, 750];
/** spirit: appear, lower its gaze, held blessing, raise, strike (fractions in spiritCall); it lingers LINGER after the strike */
const SPIRIT = [0, 0, 0, 0, 3500, 4300, 5300, 6200];
const LINGER = [0, 0, 0, 0, 1000, 1100, 1200, 1300];
/** a family stone below Legendary: a shorter descent of a smaller lone deity */
const SPIRIT_LIGHT = 2800, LINGER_LIGHT = 700;
const MAIN_LIGHT = { belt: 140, h: 200 };
const SIL = [750, 800, 800, 850, 900, 950, 1000, 1100];
const BURN = [800, 850, 900, 950, 1000, 1000, 1050, 1150];
const STEP = [0, 0, 110, 125, 140, 170, 185, 200];
const HOLD = [450, 550, 450, 450, 500, 750, 1000, 1300];
/** statues: top of each pedestal (light pillars rise from here) and the chest (wings of light open behind it) */
const PEDESTAL = [[132, 176], [508, 176]];
const CHEST = [[132, 72], [508, 72]];

const D = {
  bg: 0, dim: 4, cloud: 6, rays: 12, spirit: 16, statueFx: 30, wisp: 32, dais: 36, stoneBack: 44, altarFx: 52,
  shadow: 54, knight: 56, crystal: 58, stoneFront: 62, light: 100, top: 300, vig: 350,
};

type Timer = Phaser.Time.TimerEvent;
type Img = Phaser.GameObjects.Image;

/** mix a colour towards white */
const pale = (c: number, k: number) => {
  const m = (v: number) => Math.round(v + (255 - v) * k);
  return (m((c >> 16) & 255) << 16) | (m((c >> 8) & 255) << 8) | m(c & 255);
};

export class SummonScene extends Phaser.Scene {
  private layer!: Phaser.GameObjects.Layer;
  private vfx!: Vfx;
  private stones: { spr: Img; glow: Img; a: number }[] = [];
  private crystal!: Img;
  private crystalGlow!: Img;
  private crystalRing!: Img;
  /** per statue: halo flare, halo ring, outer halo ring (spikes), eye glint, sword glow */
  private statue: { flare: Img; ring: Img; spikes: Img; eye: Img; sword: Img }[] = [];
  private crosses: Img[] = [];
  private daisRunes!: Img;
  private daisGlow!: Img;
  private altarCircle!: Phaser.GameObjects.Container;
  private fires: { img: Img; base: number }[] = [];
  private wisps: Img[] = [];
  private stars: Img[] = [];
  private skyGlow!: Img;
  private dim!: Phaser.GameObjects.Rectangle;
  /** additive full-view flash (a camera flash would paint the screen solid) */
  private flashRect!: Phaser.GameObjects.Rectangle;
  private vig!: Img;
  private clouds: Img[] = [];
  /** light levels the ceremony tweens; update() turns them into alphas on top of the idle breathing */
  private lv = { dais: 0, runes: 0, fire: 1, sky: 0 };
  private st = [{ halo: 0, eye: 0, sword: 0 }, { halo: 0, eye: 0, sword: 0 }];
  private cross: { v: number }[] = [];
  private emitters = new Set<Phaser.GameObjects.Particles.ParticleEmitter>();
  /** objects that belong to the current cinematic; destroyed when returning to idle */
  private seq: Phaser.GameObjects.GameObject[] = [];
  private timers: Timer[] = [];
  private knight?: Phaser.GameObjects.Sprite;
  /** Legendary and above: the aura the knight will wear in battle (KnightAura.ts), lit once its colours have burnt in */
  private kAura?: KnightAura;
  private aura?: Phaser.GameObjects.Container;
  private kShadow?: Img;
  private kGlow?: Img;
  /** the light column the knight forms in (faded out as it arrives) */
  private column: Img[] = [];
  private spiritImgs: (Img | Phaser.GameObjects.Container)[] = [];
  /** the deities called by the current batch: [primary, ...others] */
  private deities: DeityFamily[] = [];
  private idle: SummonIdleState = { stones: 0, oneOk: false, tenOk: false };
  private orbitT = 0;
  private ambT = 0;
  private rate = 1;
  private stopUntil = 0;
  private camF = { x: W / 2, y: H / 2, z: 2 };
  phase: 'idle' | 'anim' | 'reveal' = 'idle';
  private pulls: SummonPull[] = [];
  private revealed = false;
  private tier: 'A' | 'B' | 'C' = 'A';
  private best = 0;
  /** test hook: slows the whole sequence for frame captures (1 = normal) */
  debugRate = 1;

  constructor() {
    super('summon');
  }

  init(data: { idle?: SummonIdleState }) {
    if (data?.idle) this.idle = data.idle;
  }

  preload() {
    const img = ['stone', 'crystal', 'bolt0', 'bolt1', 'bolt2', 'shock', 'rays', 'vignette'];
    for (const k of img) if (!this.textures.exists(`sm_${k}`)) this.load.image(`sm_${k}`, `assets/summon/${k}.png`);
    for (const f of DEITY_FAMILIES) {
      for (const v of ['f', 's']) if (!this.textures.exists(`dy_${f}_${v}`)) this.load.image(`dy_${f}_${v}`, `assets/summon/deity/${f}_${v}.webp`);
    }
  }

  create() {
    // the deities are paintings drawn at 1:1 and below (and scaled by the bow / float): smooth, not nearest
    for (const f of DEITY_FAMILIES) for (const v of ['f', 's']) this.textures.get(`dy_${f}_${v}`).setFilter(Phaser.Textures.FilterMode.LINEAR);
    for (const k of ['bolt0', 'bolt1', 'bolt2', 'shock', 'rays', 'vignette']) this.textures.get(`sm_${k}`).setFilter(Phaser.Textures.FilterMode.LINEAR);
    this.makeShadowTexture();
    this.layer = this.add.layer();
    this.vfx = new Vfx(this, this.layer);
    this.stones = []; this.statue = []; this.crosses = []; this.cross = []; this.fires = []; this.wisps = []; this.stars = [];
    this.clouds = []; this.seq = []; this.timers = []; this.column = []; this.spiritImgs = []; this.emitters.clear();
    this.lv = { dais: 0, runes: 0, fire: 1, sky: 0 };
    this.st = [{ halo: 0, eye: 0, sword: 0 }, { halo: 0, eye: 0, sword: 0 }];
    this.knight = undefined; this.aura = undefined; this.kShadow = undefined; this.kGlow = undefined;
    this.phase = 'idle'; this.revealed = false;
    this.setRate(1);
    this.cameras.main.setBounds(0, 0, W, H);
    this.view(2, W / 2, H / 2);
    audio.music('summon');

    const L = <T extends Phaser.GameObjects.GameObject>(o: T): T => { this.layer.add(o); return o; };
    const glow = (key: string, x: number, y: number, tint: number, sx: number, sy = sx, depth: number = D.light) =>
      L(this.add.image(x, y, `g_${key}`).setBlendMode(ADD).setTint(tint).setScale(sx, sy).setAlpha(0).setDepth(depth));

    // a blurred, slightly larger copy behind the painting fills the edges a camera shake uncovers
    L(this.add.image(W / 2, H / 2, 'bg_summon').setDisplaySize(W * 1.12, H * 1.12).setTint(0x8a8a9a).setDepth(D.bg - 1));
    L(this.add.image(0, 0, 'bg_summon').setOrigin(0).setDisplaySize(W, H).setDepth(D.bg));
    // darkness for the storm sits right on the painting, so every light drawn above it stays bright
    this.dim = L(this.add.rectangle(W / 2, H / 2, W + 40, H + 40, 0x04030a, 0).setDepth(D.dim));
    // storm darkness waits off-screen beside the sky opening (r5+ rolls it in): soft black masses, so the
    // painted clouds stay the only cloud art and simply sink into the dark
    for (let i = 0; i < 6; i++) {
      const c = L(this.add.image(i % 2 ? W + 260 : -260, 4 + (i >> 1) * 22, 'sm_shadow').setScale(4.6 - (i >> 1) * 0.6, 1.7 - (i >> 1) * 0.2)
        .setDepth(D.cloud + i).setAlpha(0.8).setVisible(false));
      this.clouds.push(c);
    }
    // the sky opening: a faint breathing glow and twinkling stars
    this.skyGlow = glow('flare', 322, 24, 0x5a7cff, 2.6, 1.1, D.rays);
    for (const [x, y] of STARS) {
      const s = glow('star', x, y, 0xdfe8ff, 0.05 + Math.random() * 0.05, undefined, D.rays);
      this.stars.push(s);
      this.tweens.add({ targets: s, alpha: { from: 0, to: 0.5 + Math.random() * 0.5 }, duration: 900 + Math.random() * 1600, delay: Math.random() * 3000,
        yoyo: true, repeat: -1, repeatDelay: Math.random() * 2500, ease: 'Sine.easeInOut' });
    }
    // statues: halo, eyes and sword can ignite
    for (let i = 0; i < 2; i++) {
      const [hx, hy] = HALO[i], [fx, fy] = FACE[i], [gx, gy] = GUARD[i], [tx, ty] = TIP[i];
      const flare = L(this.add.image(hx, hy, 'x_rays').setBlendMode(ADD).setTint(0xffd890).setTintMode(Phaser.TintModes.OVERLAY).setScale(0.42).setAlpha(0).setDepth(D.statueFx));
      const ring = glow('ring', hx, hy, 0xffd890, HALO_R / 112, HALO_R / 112, D.statueFx + 1);
      const spikes = glow('ring', hx, hy, 0xffe8b0, HALO_R * 1.5 / 112, HALO_R * 1.5 / 112, D.statueFx + 1);
      const eye = glow('star', fx, fy, 0xffffff, 0.12, 0.12, D.statueFx + 2);
      const len = Math.hypot(tx - gx, ty - gy);
      const sword = glow('beam', gx, gy, 0xbfe8ff, 0.16, len / 384, D.statueFx).setOrigin(0.5, 0).setRotation(Math.atan2(-(tx - gx), ty - gy));
      this.statue.push({ flare, ring, spikes, eye, sword });
    }
    // fires flicker (update), blue wisps breathe
    for (const [x, y, k] of FIRES) {
      this.fires.push({ img: glow('flare', x, y, 0xff8a3a, 0.9 * k, 0.9 * k, D.wisp), base: 0.32 });
      this.fires.push({ img: glow('flare', x, y + 2, 0xffd890, 0.32 * k, 0.32 * k, D.wisp), base: 0.5 });
    }
    for (const [x, y] of WISPS) this.wisps.push(glow('flare', x, y, 0x4a8cff, 0.2, 0.26, D.wisp));
    // spirit wisps drift up from the blue flames, embers from the braziers
    this.track(this.add.particles(0, 0, 'x_mote', {
      emitZone: { type: 'random', source: this.pointsZone(WISPS, 4, 3) } as Phaser.Types.GameObjects.Particles.EmitZoneData,
      lifespan: { min: 2200, max: 3600 }, speedY: { min: -14, max: -5 }, speedX: { min: -4, max: 4 },
      scale: { start: 0.22, end: 0 }, alpha: { start: 0.75, end: 0 }, tint: [0x5aa0ff, 0x8fd0ff, 0x3a6cff], frequency: 260, blendMode: ADD,
    }).setDepth(D.wisp + 1));
    this.track(this.add.particles(0, 0, 'x_mote', {
      emitZone: { type: 'random', source: this.pointsZone([[36, 246], [604, 246]], 10, 3) } as Phaser.Types.GameObjects.Particles.EmitZoneData,
      lifespan: { min: 900, max: 1600 }, speedY: { min: -40, max: -18 }, speedX: { min: -8, max: 8 },
      scale: { start: 0.12, end: 0 }, alpha: { start: 1, end: 0 }, tint: [0xffb040, 0xffe0a0, 0xff7a2a], frequency: 200, blendMode: ADD,
    }).setDepth(D.wisp + 1));
    // the dais: a glow on its top face, the inlaid rune circle, the gold crosses round its side
    this.daisGlow = glow('flare', DAIS.x, DAIS.y, 0x7ff3ff, 1.5, 0.22, D.dais);
    const dr = this.add.container(DAIS.x, DAIS.y + 0.5).setDepth(D.dais).setScale(1, 0.17);
    this.daisRunes = this.add.image(0, 0, 'g_runes').setBlendMode(ADD).setTint(0x6fdcff).setScale(0.55).setAlpha(0);
    dr.add(this.daisRunes); L(dr);
    this.tweens.add({ targets: this.daisRunes, rotation: Math.PI * 2, duration: 80000, repeat: -1 });
    for (const [x, y] of CROSSES) {
      this.crosses.push(glow('flare', x, y, 0xffc860, 0.2, 0.26, D.dais + 1));
      this.cross.push({ v: 0 });
    }
    this.altarCircle = this.add.container(AX, DAIS.y).setDepth(D.altarFx).setScale(1, FLAT);
    const ac = this.add.image(0, 0, 'g_mc_knight').setBlendMode(ADD).setTint(0x7ff3ff).setAlpha(0);
    ac.setScale(onDais(ac));
    this.altarCircle.add(ac); L(this.altarCircle);
    this.tweens.add({ targets: ac, rotation: -Math.PI * 2, duration: 30000, repeat: -1 });
    // central crystal (x10)
    this.crystalGlow = L(this.add.image(AX, CRYSTAL_Y, 'x_rays').setBlendMode(ADD).setTint(0x6ab8ff).setTintMode(Phaser.TintModes.OVERLAY).setScale(1.2).setAlpha(0.55).setDepth(D.crystal - 1));
    this.tweens.add({ targets: this.crystalGlow, rotation: Math.PI * 2, duration: 40000, repeat: -1 });
    this.crystalRing = L(this.add.image(AX, CRYSTAL_Y + 44, 'g_ring').setBlendMode(ADD).setTint(0x7ff3ff).setScale(0.28, 0.06).setAlpha(0.5).setDepth(D.crystal - 1));
    this.crystal = L(this.add.image(AX, CRYSTAL_Y, 'sm_crystal').setScale(1.5).setDepth(D.crystal));
    this.crystal.setInteractive(new Phaser.Geom.Rectangle(-10, -10, this.crystal.width + 20, this.crystal.height + 20), Phaser.Geom.Rectangle.Contains);
    this.crystal.on('pointerdown', (ptr: Phaser.Input.Pointer) => this.tap(10, -1, ptr));
    this.crystal.on('pointerover', () => { if (this.phase === 'idle') this.crystalGlow.setScale(1.5); });
    this.crystal.on('pointerout', () => this.crystalGlow.setScale(1.2));
    // a few dust motes in the moonlight
    this.track(this.add.particles(0, 0, 'x_mote', {
      x: { min: 120, max: 520 }, y: { min: 120, max: 290 }, lifespan: 5000, speedY: { min: -9, max: -3 }, speedX: { min: -4, max: 4 },
      scale: { start: 0.14, end: 0 }, alpha: { start: 0.5, end: 0 }, tint: [0x7ff3ff, 0xfff2b0, 0x9fb4ff], frequency: 320, blendMode: ADD,
    }).setDepth(D.light));
    this.vig = L(this.add.image(W / 2, H / 2, 'sm_vignette').setDisplaySize(W + 48, H + 28).setDepth(D.vig).setAlpha(0.3));
    this.flashRect = L(this.add.rectangle(W / 2, H / 2, W + 80, H + 80, 0xffffff, 0).setBlendMode(ADD).setDepth(D.vig + 1));

    this.buildStones();
    this.events.once('shutdown', () => this.cleanup());
    this.game.events.emit('summon-ready');
  }

  /** soft round shadow (the glow textures are additive-only) */
  private makeShadowTexture() {
    if (this.textures.exists('sm_shadow')) return;
    const c = this.textures.createCanvas('sm_shadow', 64, 64);
    if (!c) return;
    const ctx = c.getContext();
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(0,0,0,0.85)'); g.addColorStop(0.55, 'rgba(0,0,0,0.5)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
    c.refresh();
    c.setFilter(Phaser.Textures.FilterMode.LINEAR);
  }

  /** particle emit zone picking a random point around one of `pts` */
  private pointsZone(pts: [number, number][], jx: number, jy: number) {
    return {
      getRandomPoint: (p: Phaser.Types.Math.Vector2Like) => {
        const [x, y] = pts[Math.floor(Math.random() * pts.length)];
        p.x = x + (Math.random() * 2 - 1) * jx; p.y = y + (Math.random() * 2 - 1) * jy;
        return p;
      },
    } as unknown as Phaser.Types.GameObjects.Particles.RandomZoneSource;
  }

  // ------------------------------------------------------------------ idle state
  setIdle(s: SummonIdleState) {
    this.idle = s;
    if (this.phase === 'idle' && this.sys.isActive()) this.buildStones();
  }

  private makeStone() {
    const glow = this.add.image(0, 0, 'x_spark').setBlendMode(ADD).setTint(0x5fe6ff).setTintMode(Phaser.TintModes.OVERLAY).setScale(0.35).setAlpha(0.7).setDepth(D.stoneFront);
    const spr = this.add.image(0, 0, 'sm_stone').setScale(1.5).setDepth(D.stoneFront);
    this.layer.add(glow); this.layer.add(spr);
    return { spr, glow };
  }

  private buildStones() {
    for (const s of this.stones) { s.spr.destroy(); s.glow.destroy(); }
    this.stones = [];
    const n = Math.max(0, Math.min(10, this.idle.stones));
    for (let i = 0; i < n; i++) {
      const { spr, glow } = this.makeStone();
      spr.setInteractive(new Phaser.Geom.Rectangle(-8, -8, spr.width + 16, spr.height + 16), Phaser.Geom.Rectangle.Contains);
      const idx = i;
      spr.on('pointerdown', (ptr: Phaser.Input.Pointer) => this.tap(1, idx, ptr));
      spr.on('pointerover', () => { if (this.phase === 'idle' && this.idle.oneOk) glow.setScale(0.5).setAlpha(1); });
      spr.on('pointerout', () => glow.setScale(0.35).setAlpha(0.7));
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

  /**
   * Phaser also hit-tests presses that land on the page over the canvas (its window listeners), which is how the
   * altar is reached under the hub layer. A press on anything else drawn over it (a window, a button, a toast)
   * is not a press on the altar: without this a tile in the stone window used the altar stone under it, a normal
   * summon instead of the stone the player chose.
   */
  private onAltar(ptr: Phaser.Input.Pointer) {
    const t = ptr.event?.target as HTMLElement | null;
    return !t || t === this.game.canvas || !!t.classList?.contains('sm-mode');
  }

  private tap(n: 1 | 10, idx: number, ptr: Phaser.Input.Pointer) {
    if (this.phase !== 'idle' || !this.onAltar(ptr)) return;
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
    this.ambT += k;
    const T = this.ambT;
    if (this.kAura) {
      const kn = this.knight;
      if (!kn || !kn.active) { this.kAura.destroy(); this.kAura = undefined; }
      else this.kAura.update(T, { x: kn.x, y: kn.y, h: 60 * KS, depth: kn.depth, visible: kn.visible && kn.alpha >= 0.99 });
    }
    if (this.phase === 'idle') {
      this.orbitT += k;
      this.placeStones();
      const bob = Math.round(Math.sin(this.orbitT * 1.3) * 3);
      if (this.crystal.visible) {
        this.crystal.y = CRYSTAL_Y + bob;
        this.crystalGlow.y = CRYSTAL_Y + bob;
        this.crystalRing.setScale(0.28 + Math.sin(this.orbitT * 2) * 0.02, 0.06);
      }
    }
    // the still painting breathes: fires flicker, wisps pulse, the dais runes and the halos glow slowly
    this.fires.forEach((f, i) => f.img.setAlpha(f.base * this.lv.fire * (0.78 + 0.14 * Math.sin(T * 9.1 + i * 2.3) + 0.08 * Math.sin(T * 23 + i))));
    this.wisps.forEach((w, i) => w.setAlpha(0.32 + 0.12 * Math.sin(T * 3.1 + i * 1.7)));
    this.skyGlow.setAlpha(0.1 + 0.04 * Math.sin(T * 0.6) + this.lv.sky);
    this.daisRunes.setAlpha(0.1 + 0.07 * Math.sin(T * 0.8) + this.lv.runes * 0.75);
    this.daisGlow.setAlpha(0.08 + 0.04 * Math.sin(T * 0.8) + this.lv.dais);
    this.crosses.forEach((c, i) => c.setAlpha(0.06 + 0.06 * Math.max(0, Math.sin(T * 0.9 - i * 0.55)) + this.cross[i].v));
    this.statue.forEach((s, i) => {
      const br = 0.5 + 0.5 * Math.sin(T * 0.7 + i * 1.4);
      const l = this.st[i];
      s.flare.setAlpha(0.1 + 0.06 * br + l.halo * 0.45);
      s.ring.setAlpha(0.12 + 0.1 * br + l.halo * 0.75);
      s.spikes.setAlpha(0.03 * br + l.halo * 0.5);
      s.eye.setAlpha(l.eye);
      s.sword.setAlpha(0.04 + 0.04 * br + l.sword * 0.8);
    });
    // camera focus (tweened on the scene clock)
    this.applyCam();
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
  private img(key: string, x: number, y: number, tint: number, sx: number, sy = sx, depth: number = D.light, alpha = 1) {
    const im = this.own(this.add.image(x, y, key.startsWith('sm_') || key.startsWith('x_') ? key : `g_${key}`).setBlendMode(ADD).setTint(tint).setScale(sx, sy).setAlpha(alpha).setDepth(depth));
    if (key.startsWith('x_')) im.setTintMode(Phaser.TintModes.OVERLAY); // crisp pieces (CrispTex.ts): grey ramp -> tint ramp
    return im;
  }

  /** camera cut */
  private view(z: number, x: number, y: number) {
    this.tweens.killTweensOf(this.camF);
    this.camF.x = x; this.camF.y = y; this.camF.z = z;
    this.applyCam();
  }
  /** slow camera move (scene clock, so a tap speeds it up too) */
  private push(z: number, x: number, y: number, ms: number, ease = 'Sine.easeInOut') {
    this.tweens.killTweensOf(this.camF);
    this.tweens.add({ targets: this.camF, x, y, z, duration: ms, ease });
  }
  private applyCam() {
    const cam = this.cameras.main, { x, y, z } = this.camF;
    const hw = 640 / z, hh = 360 / z;
    if (cam.zoom !== z) cam.setZoom(z);
    cam.centerOn(Phaser.Math.Clamp(x, hw, W - hw), Phaser.Math.Clamp(y, hh, H - hh));
  }
  private shake(ms: number, k: number) { this.cameras.main.shake(ms / this.rate, k); }
  private flash(ms: number, col = 0xffffff, a = 0.75) {
    const r = this.flashRect;
    this.tweens.killTweensOf(r);
    r.setFillStyle(col, a);
    this.tweens.add({ targets: r, fillAlpha: 0, duration: ms * 1.6, ease: 'Quad.easeOut' });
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
    const R = this.best = Math.max(0, Math.min(7, best.rarity));
    this.tier = tierOf(R);
    const ten = pulls.length > 1;
    // a family stone always calls its family's deity (a lighter lone descent below Legendary)
    const fam = !ten && best.stone && (DEITY_FAMILIES as readonly string[]).includes(best.stone) ? best.stone as DeityFamily : undefined;
    this.deities = R < 4 && fam ? [fam] : pickDeities(pulls, best);
    const col = RARITY_COL[R];
    // a rarity stone plays the normal ceremony of its rarity; only the stone that glides in is its own
    const rst = !ten && !fam && !!best.rstone;
    // the stones (and for x10 the crystal) glide into the dais; a family / rarity stone is a stone of its colour
    let t = this.gather(fam || rst ? [] : ten ? this.stones.map((_, i) => i) : [stoneIdx >= 0 ? stoneIdx : 0], ten, R, fam ? KIT_PAL[fam].a : rst ? col : undefined);
    if (R >= 5) this.storm(t - 300);
    t = this.charge(R, col, t);
    if (R >= 2) t = this.awaken(R, col, t);
    t = R >= 4 ? this.spiritCall(R, col, t) : fam ? this.spiritCall(R, col, t, true) : this.pillar(R, col, t);
    t = this.arrive(best, R, col, t);
    this.at(t, () => this.finish());
  }

  /** the stones lift, then glide along an arc into the dais on light trails; returns the arrival time */
  private gather(idx: number[], ten: boolean, R: number, tint?: number): number {
    const tx = AX, ty = DAIS.y - 6;
    const lift = 320, glide = GLIDE[R], stag = ten ? 55 : 0;
    let flying = idx.map(i => this.stones[i]).filter(Boolean);
    for (const s of this.stones) s.spr.disableInteractive();
    if (!flying.length) {
      // nothing on screen to fly (debug or a stale idle state): a stone rises from the front of the orbit
      const s = this.makeStone();
      this.seq.push(s.spr, s.glow);
      s.spr.setPosition(ORBIT.x, ORBIT.y + ORBIT.ry); s.glow.setPosition(ORBIT.x, ORBIT.y + ORBIT.ry);
      flying = [{ ...s, a: 0 }];
      if (tint !== undefined) { s.spr.setTint(pale(tint, 0.25)); s.glow.setTint(tint).setScale(0.5); }
    }
    const arrive = lift + glide + (flying.length - 1) * stag;
    // a ten-pull draws the crystal down as well; a single pull sends it up out of the way
    if (ten) {
      this.tweens.add({ targets: this.crystalGlow, scale: 2, alpha: 1, duration: lift });
      this.tweens.add({ targets: [this.crystal, this.crystalGlow], y: ty - 4, duration: arrive - 200, delay: 200, ease: 'Sine.easeInOut' });
      this.tweens.add({ targets: this.crystal, scale: 0.6, duration: arrive - 200, delay: 200, ease: 'Sine.easeIn' });
      this.tweens.add({ targets: [this.crystal, this.crystalGlow, this.crystalRing], alpha: 0, duration: 200, delay: arrive - 150 });
    } else {
      this.tweens.add({ targets: [this.crystal, this.crystalGlow, this.crystalRing], alpha: 0, y: '-=24', duration: 700, ease: 'Sine.easeIn' });
    }
    audio.play('sm_gather', 0, ten ? 1 : 0.8, (lift + glide) / 1000);
    // the stones that stay behind sink into the dark so nothing floats in front of the knight
    for (const s of this.stones) {
      if (flying.includes(s)) continue;
      this.tweens.add({ targets: [s.spr, s.glow], alpha: 0, y: '+=6', duration: 600, delay: 200, ease: 'Sine.easeIn' });
    }
    flying.forEach((s, k) => {
      const d0 = k * stag;
      s.spr.setDepth(D.light + 1); s.glow.setDepth(D.light);
      this.tweens.add({ targets: [s.spr, s.glow], y: '-=12', duration: lift, delay: d0, ease: 'Sine.easeOut' });
      this.tweens.add({ targets: s.glow, scale: 1.9, alpha: 1, duration: lift, delay: d0 });
      this.at(d0 + lift, () => {
        const x0 = s.spr.x, y0 = s.spr.y;
        const mx = (x0 + tx) / 2 + (x0 < tx ? -28 : 28), my = Math.min(y0, ty) - 64 - Math.random() * 24;
        const trail = this.vfx.trail(s.spr, 'orb', [0x7ff3ff, 0xffffff, 0x5fa8ff], 0.5, ten ? 26 : 14, 750);
        this.seq.push(trail.em);
        const st = this.img('streak', x0, y0, 0x9ff6ff, 0.3, 0.5, D.light).setOrigin(0.85, 0.5);
        const p = { t: 0 };
        let px = x0, py = y0;
        this.tweens.add({
          targets: p, t: 1, duration: glide, ease: 'Sine.easeInOut',
          onUpdate: () => {
            const a = 1 - p.t;
            const x = a * a * x0 + 2 * a * p.t * mx + p.t * p.t * tx, y = a * a * y0 + 2 * a * p.t * my + p.t * p.t * ty;
            const sp = Math.hypot(x - px, y - py);
            s.spr.setPosition(Math.round(x), Math.round(y)); s.glow.setPosition(x, y);
            if (sp > 0.01) st.setPosition(x, y).setRotation(Math.atan2(y - py, x - px));
            st.setScale(0.25 + Math.min(1.2, sp * 0.18), 0.5);
            px = x; py = y;
          },
          onComplete: () => {
            trail.stop(); st.destroy();
            s.spr.setVisible(false); s.glow.setVisible(false);
            this.vfx.flare(tx, ty, 0x9ff6ff, ten ? 0.7 : 1.2, 320);
            if (k === flying.length - 1) {
              audio.play('sm_absorb');
              this.shake(160, 0.003);
              this.vfx.ring(AX, DAIS.y, 0x9ff6ff, 70, 600, 0.12);
            }
          },
        });
      });
    });
    return arrive + (ten ? 120 : 0);
  }

  /** the dais charges: a glow builds on its top, the crosses light one by one, motes rise */
  private charge(R: number, col: number, t: number): number {
    const ms = CHARGE[R];
    const tint = R === 0 ? 0xd8e4ff : col;
    this.at(t, () => {
      audio.play('sm_charge', 0, 0.5 + R * 0.07, R < 2 ? 0 : R < 5 ? 1 : 2);
      this.daisGlow.setTint(tint); this.daisRunes.setTint(tint);
      this.tweens.add({ targets: this.lv, dais: 0.45 + R * 0.08, runes: 0.35 + R * 0.08, duration: ms, ease: 'Sine.easeIn' });
      const c = this.altarCircle.list[0] as Img;
      c.setTint(tint);
      this.tweens.add({ targets: c, alpha: 0.35 + R * 0.06, duration: ms });
      this.motesUp(tint, ms + 600, Math.max(30, 90 - R * 8), 56);
      this.shake(ms, 0.0008 + R * 0.0004);
      if (R >= 2 && R < 5) this.push(2.5, AX, AY - 62, ms + 200);
      // a growing flare in the middle of the dais
      // a rune circle opening on the dais top (the container lies it flat; the circle turns inside it)
      const gi = this.add.image(0, 0, 'x_sigil_b').setBlendMode(ADD).setTint(tint).setTintMode(Phaser.TintModes.OVERLAY).setScale(0.12);
      const g = this.own(this.add.container(AX, DAIS.y, [gi]).setDepth(D.altarFx + 1).setScale(1, FLAT).setAlpha(0));
      this.tweens.add({ targets: g, alpha: 0.9, duration: ms, ease: 'Sine.easeIn' });
      this.tweens.add({ targets: gi, scale: onDais(gi, Math.min(0.95, 0.6 + R * 0.05)), rotation: 1.2, duration: ms, ease: 'Sine.easeIn' });
    });
    // the crosses round the side light from both ends towards the front
    const n = CROSSES.length;
    const order = [...Array(n).keys()].sort((a, b) => Math.abs(b - (n - 1) / 2) - Math.abs(a - (n - 1) / 2));
    order.forEach((i, k) => this.at(t + 80 + (k / n) * ms * 0.85, () => {
      this.crosses[i].setTint(R === 0 ? 0xffd890 : col);
      this.tweens.add({ targets: this.cross[i], v: 0.55 + R * 0.06, duration: 220 });
      this.vfx.flare(CROSSES[i][0], CROSSES[i][1], col, 0.35 + R * 0.03, 260);
      if (R >= 2) audio.play('sm_rune', 0, 0.7, k);
    }));
    return t + ms;
  }

  /** the statues awaken: halos flare, eyes and swords ignite, beams of light run into the dais */
  private awaken(R: number, col: number, t: number): number {
    const ms = AWAKEN[R];
    if (R < 4) {
      this.at(t, () => { this.push(2, W / 2, H / 2, 600); this.ignite(0, col, R); });
      this.at(t + ms * 0.22, () => this.ignite(1, col, R));
      this.at(t + ms * 0.5, () => { this.statueBeam(0, col, R); this.statueBeam(1, col, R); });
      if (R >= 3) this.at(t + ms * 0.55, () => this.godRays(col, R, ms));
      return t + ms;
    }
    // r4+: a staged awakening. The halos flare in three steps (r5+: lightning strikes them), light climbs
    // the swords, wings of light open behind the statues, pillars rise from the pedestals, then the beams
    // pulse into the dais.
    this.at(t, () => this.push(2, W / 2, H / 2, 600));
    const steps: [number, number, number][] = R === 4 ? [[0, 0, 0.4], [0.08, 1, 0.4], [0.16, 0, 0.7], [0.22, 1, 0.7], [0.3, 0, 1], [0.34, 1, 1]]
      : R === 5 ? [[0, 0, 0.5], [0.12, 1, 0.5], [0.24, 2, 1]]
      : R === 6 ? [[0, 0, 0.5], [0.1, 1, 0.5], [0.2, 2, 0.8], [0.3, 2, 1]]
      : [[0, 0, 0.4], [0.08, 1, 0.4], [0.16, 0, 0.7], [0.22, 1, 0.7], [0.3, 2, 1]];
    for (const [f, who, lvl] of steps) this.at(t + f * ms, () => {
      for (const i of who === 2 ? [0, 1] : [who]) R >= 5 ? this.strike(i, col, lvl) : this.ignite(i, col, R, lvl);
    });
    this.at(t + ms * 0.4, () => { this.swordClimb(0, col); this.swordClimb(1, col); });
    this.at(t + ms * 0.5, () => { this.statueWings(0, col, R); this.statueWings(1, col, R); });
    this.at(t + ms * 0.58, () => { this.pedestalPillar(0, col, R); this.pedestalPillar(1, col, R); });
    this.at(t + ms * 0.66, () => {
      for (const i of [0, 1]) this.beamTo(GUARD[i][0], GUARD[i][1], AX + (i ? 12 : -12), DAIS.y - 4, col, R, 6 + R);
    });
    this.at(t + ms * 0.7, () => this.godRays(col, R, ms * 0.5));
    return t + ms;
  }

  /** a halo flares up to `lvl` of its full strength */
  private ignite(i: number, col: number, R: number, lvl = 1) {
    const s = this.statue[i];
    for (const o of [s.flare, s.ring, s.spikes, s.sword]) o.setTint(col);
    s.eye.setTint(pale(col, 0.6));
    const big = (0.7 + R * 0.08) * lvl;
    this.tweens.add({ targets: this.st[i], halo: big, eye: lvl, sword: lvl >= 1 ? big : this.st[i].sword, duration: 380, ease: 'Cubic.easeOut' });
    s.spikes.setScale(HALO_R * (0.9 + lvl * 0.2) / 112);
    this.tweens.add({ targets: s.spikes, scale: HALO_R * (1.1 + lvl * (0.25 + R * 0.05)) / 112, duration: 700, ease: 'Back.easeOut' });
    const [hx, hy] = HALO[i];
    this.vfx.flare(hx, hy, col, (0.5 + R * 0.05) * (0.5 + lvl * 0.5), 500);
    if (lvl >= 1) this.vfx.ring(hx, hy, col, HALO_R * 3, 600, 1);
    this.vfx.star(FACE[i][0], FACE[i][1], pale(col, 0.5), 0.3 + lvl * 0.2, 500);
    audio.play('sm_glint', 0, 0.5 + lvl * 0.3);
    audio.play('sm_rune', 0, 0.6, Math.round(2 + lvl * 4) + i);
  }

  /** light climbs a statue's blade from the tip to the hilt */
  private swordClimb(i: number, col: number) {
    const [gx, gy] = GUARD[i], [tx, ty] = TIP[i];
    const bead = this.img('x_spark', tx, ty, col, 0.5, 0.5, D.statueFx + 3, 0.95);
    const tr = this.vfx.trail(bead, 'orb', [col, 0xffffff], 0.3, 20, 500);
    this.seq.push(tr.em);
    this.tweens.add({ targets: bead, x: gx, y: gy, duration: 700, ease: 'Sine.easeInOut', onComplete: () => {
      tr.stop(); bead.destroy();
      this.vfx.star(gx, gy, pale(col, 0.4), 0.6, 500);
    } });
    this.tweens.add({ targets: this.st[i], sword: 1.3, duration: 700 });
  }

  /** a wing of light: a fan of feathers rooted at (x, y), opening outwards on `side`; `len` = longest feather in px */
  private featherWing(x: number, y: number, side: number, len: number, col: number, alpha: number, depth: number, ms: number) {
    const n = 6, out: Img[] = [];
    for (let j = 0; j < n; j++) {
      const f = j / (n - 1);
      const sy = len * (1 - 0.45 * f) / 72, sx = Math.max(0.35, sy * 0.55);
      const rot = side * (0.35 + f * 1.15);
      const w = this.img('feather', x, y, j ? col : pale(col, 0.3), sx, sy * 0.25, depth, 0).setOrigin(0.5, 1).setRotation(side * 0.15);
      this.tweens.add({ targets: w, rotation: rot, scaleY: sy, alpha: alpha * (1 - 0.35 * f), duration: ms, delay: j * 40, ease: 'Back.easeOut' });
      this.tweens.add({ targets: w, rotation: rot - side * (0.05 + f * 0.06), duration: 1300, yoyo: true, repeat: -1, delay: ms + j * 40, ease: 'Sine.easeInOut' });
      out.push(w);
    }
    return out;
  }

  /** a pair of wings of light opens behind a statue */
  private statueWings(i: number, col: number, R: number) {
    const [cx, cy] = CHEST[i];
    const len = 78 + (R - 4) * 8;
    for (const side of [-1, 1]) this.column.push(...this.featherWing(cx + side * 8, cy + 4, side, len, col, 0.8 + (R - 4) * 0.05, D.statueFx - 1, 900));
    audio.play('sm_rise', 0, 0.4);
  }

  /** a pillar of light rises from a statue's pedestal into the sky */
  private pedestalPillar(i: number, col: number, R: number) {
    const [x, y] = PEDESTAL[i];
    // a narrow bright shaft with a white core, so it reads as a pillar over the statue rather than a tint
    const p = this.img('beam', x, y, col, 0.34 + (R - 4) * 0.04, 0, D.statueFx - 2, 1).setOrigin(0.5, 1);
    const c = this.img('beam', x, y, pale(col, 0.5), 0.1, 0, D.statueFx - 2, 0.9).setOrigin(0.5, 1);
    this.tweens.add({ targets: [p, c], scaleY: (y + 10) / 384, duration: 700, ease: 'Cubic.easeOut' });
    this.tweens.add({ targets: [p, c], alpha: '*=0.6', duration: 600, yoyo: true, repeat: -1, delay: 700, ease: 'Sine.easeInOut' });
    this.column.push(c);
    this.vfx.flare(x, y, col, 1.1, 500);
    this.column.push(p);
  }

  /** a statue's beam (r2/r3: a single shot) */
  private statueBeam(i: number, col: number, R: number) {
    this.beamTo(GUARD[i][0], GUARD[i][1], AX + (i ? 12 : -12), DAIS.y - 4, col, R, 1);
  }

  /** a beam of light from (sx, sy) to (tx, ty) with `pulses` beads of light running down it */
  private beamTo(sx: number, sy: number, tx: number, ty: number, col: number, R: number, pulses: number, gap = 380) {
    const len = Math.hypot(tx - sx, ty - sy), rot = Math.atan2(-(tx - sx), ty - sy);
    const w = 0.1 + Math.min(R, 6) * 0.02;
    const b = this.img('beam', sx, sy, col, w, 0, D.light - 2, 0.7).setOrigin(0.5, 0).setRotation(rot);
    const c = this.img('beam', sx, sy, 0xffffff, w * 0.35, 0, D.light - 1, 0.7).setOrigin(0.5, 0).setRotation(rot);
    this.tweens.add({ targets: [b, c], scaleY: len / 384 * 1.05, duration: 420, ease: 'Cubic.easeIn' });
    this.tweens.add({ targets: [b, c], alpha: '*=0.5', duration: gap / 2, yoyo: true, repeat: -1, delay: 420 });
    this.column.push(b, c);
    for (let k = 0; k < pulses; k++) this.at(k * gap, () => {
      if (!b.active) return;
      const bead = this.img('x_spark', sx, sy, col, k ? 0.32 : 0.45, k ? 0.32 : 0.45, D.light);
      this.tweens.add({ targets: bead, x: tx, y: ty, duration: 420, ease: 'Cubic.easeIn', onComplete: () => {
        bead.destroy();
        this.vfx.flare(tx, ty, col, k ? 0.4 + Math.min(R, 5) * 0.03 : 0.8 + R * 0.04, 360);
        if (k === 0 && tx > AX) { this.shake(260, 0.003 + R * 0.0005); audio.play('sm_absorb', 0, 0.7); }
        else if (k && tx > AX) audio.play('sm_rune', 0, 0.35, k % 8);
      } });
    });
  }

  /** screen-wide rays from the sky opening */
  private godRays(col: number, R: number, ms: number) {
    const rays = this.img('sm_rays', 322, -14, col, 2.2 + (R - 3) * 0.3, 0, D.rays + 1, 0).setOrigin(0.5, 0);
    this.tweens.add({ targets: rays, scaleY: 1.6, alpha: 0.32 + (R - 3) * 0.05, duration: Math.max(600, ms), ease: 'Sine.easeOut' });
    this.tweens.add({ targets: rays, rotation: { from: -0.04, to: 0.04 }, duration: 3000, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.tweens.add({ targets: this.lv, sky: 0.25, duration: 800 });
    this.skyGlow.setTint(col);
  }

  /** r5+: darkness falls, the fires shrink, storm clouds roll over the sky opening */
  private storm(t: number) {
    this.at(t, () => {
      audio.play('sm_wind', 0, 1);
      this.tweens.add({ targets: this.dim, fillAlpha: 0.5, duration: 1600 });
      this.tweens.add({ targets: this.vig, alpha: 0.95, duration: 1600 });
      this.tweens.add({ targets: this.lv, fire: 0.35, duration: 1400 });
      for (const s of this.stars) this.tweens.add({ targets: s, scale: 0, duration: 1200 });
      this.clouds.forEach((c, i) => {
        c.setVisible(true);
        const tx = [210, 430, 250, 390, 290, 350][i];
        this.tweens.add({ targets: c, x: tx, duration: 1800 + i * 150, ease: 'Cubic.easeOut' });
      });
      this.shake(1800, 0.0012);
    });
  }

  /** the light column the knight forms in, for rarities below the spirit */
  private pillar(R: number, col: number, t: number): number {
    const ms = PILLAR[R];
    const tint = R === 0 ? 0xd8e4ff : col;
    this.at(t, () => {
      const k = [0.45, 0.6, 0.85, 1][R];
      const y = DAIS.y + 2;
      const beam = this.img('beam', AX, y, tint, 0.2 * k, 0, D.light + 3, 0.85).setOrigin(0.5, 1);
      const core = this.img('beam', AX, y, 0xffffff, 0.08 * k, 0, D.light + 4, 0.9).setOrigin(0.5, 1);
      const wide = this.img('beam', AX, y, tint, 0.6 * k, 0, D.light + 2, 0.4).setOrigin(0.5, 1);
      const h = (y + 10) / 384;
      this.tweens.add({ targets: beam, scaleY: h, scaleX: 0.95 * k, duration: 420, ease: 'Cubic.easeOut' });
      this.tweens.add({ targets: core, scaleY: h, scaleX: 0.3 * k, duration: 360, ease: 'Cubic.easeOut' });
      this.tweens.add({ targets: wide, scaleY: h, scaleX: 2.2 * k, duration: 600, ease: 'Cubic.easeOut' });
      this.tweens.add({ targets: [beam, core], scaleX: '*=1.1', duration: 110, yoyo: true, repeat: -1, delay: 420 });
      this.column.push(beam, core, wide);
      this.vfx.flare(AX, DAIS.y, tint, 1.6 + R * 0.5, 700);
      this.vfx.ring(AX, DAIS.y + 2, tint, 70 + R * 20, 800, 0.14);
      this.burst(AX, DAIS.y - 10, tint, 12 + R * 6, 120 + R * 40);
      this.seqEmitter(this.add.particles(AX, DAIS.y, 'x_mote', {
        x: { min: -14, max: 14 }, lifespan: 1000, speedY: { min: -260, max: -120 }, scale: { start: 0.45, end: 0 },
        alpha: { start: 1, end: 0 }, tint: [tint, 0xffffff], frequency: 40 - R * 6, blendMode: ADD,
      }).setDepth(D.light + 5), ms + 800);
      this.shake(500 + R * 150, 0.002 + R * 0.0015);
      audio.play('sm_pillar', 0, 0.45 + R * 0.18, 1);
      if (R >= 2) this.view(2, W / 2, H / 2 - 10);
    });
    return t + ms;
  }

  /** a knight-deity descends: it condenses out of light as a whole. First a faint, slightly larger ghost in its
   *  family colour hangs over the dais (the additive aura plus a wider haze), the painted figure barely showing
   *  through; then the body thickens to solid (by `o.ms`) while the ghost draws in onto it and settles into the
   *  idle rim glow, the light behind its halo swelling. It drifts down into place, then floats there.
   *  `h` is its height in world px; the container works in texture px, scaled (and mirrored) to fit. */
  private deity(fam: DeityFamily, view: 'f' | 's', x: number, belt: number, h: number,
    o: { flip?: boolean; tint?: number; depth: number; ms: number; rise?: number }): Deity {
    const m = DEITY[fam][view], [w, th] = m.size, flip = !!o.flip;
    const pal = KIT_PAL[fam], s = h / th;
    const [bx, by] = m.belt;
    const c = this.own(this.add.container(x, belt + (o.rise ?? 26)).setDepth(o.depth).setScale(flip ? -s : s, s));
    // children sit in texture px with the belt anchor at the container origin
    const ox = -bx + w / 2, oy = -by + th / 2;
    const [hx, hy] = [m.halo[0] - bx, m.halo[1] - by];
    const key = `dy_${fam}_${view}`;
    // light behind the painted halo (the halo itself is in the painting): a soft backlight, no second ring
    const glow = this.add.image(hx, hy, 'x_rays').setBlendMode(ADD).setTint(pal.b).setTintMode(Phaser.TintModes.OVERLAY).setAlpha(0).setScale(w * 0.0046);
    // the apparition: a wide soft haze and the rim-glow copy, flat family colour, a little larger than the figure
    const haze = this.add.image(ox, oy, key).setBlendMode(ADD)
      .setTint(pale(pal.a, 0.35)).setTintMode(Phaser.TintModes.FILL).setAlpha(0).setScale(1.14);
    const aura = this.add.image(ox, oy, key).setBlendMode(ADD)
      .setTint(pal.a).setTintMode(Phaser.TintModes.FILL).setAlpha(0).setScale(1.08);
    const body = this.add.image(ox, oy, key).setAlpha(0).setScale(1.02);
    if (o.tint !== undefined && o.tint !== 0xffffff) body.setTint(o.tint);
    c.add([glow, haze, aura, body]);
    const ms = o.ms;
    // 1) the ghost gathers: coloured light in the figure's shape, the painted body only a faint image inside it
    this.tweens.add({ targets: haze, alpha: 0.22, duration: ms * 0.35, ease: 'Sine.easeOut' });
    this.tweens.add({ targets: aura, alpha: 0.42, duration: ms * 0.35, ease: 'Sine.easeOut' });
    this.tweens.add({ targets: body, alpha: 0.14, delay: ms * 0.1, duration: ms * 0.2, ease: 'Sine.easeOut', onComplete: () =>
      // 2) it condenses: the figure fills in to solid and draws in to its true size, solid at ms
      this.tweens.add({ targets: body, alpha: 1, scale: 1, duration: ms * 0.7, ease: 'Sine.easeInOut' }) });
    // the ghost draws in onto the figure and fades into its idle rim glow
    this.tweens.add({ targets: haze, alpha: 0, scale: 1.04, delay: ms * 0.4, duration: ms * 0.6, ease: 'Sine.easeInOut', onComplete: () => haze.destroy() });
    this.tweens.add({ targets: aura, alpha: 0.12, scale: 1.02, delay: ms * 0.4, duration: ms * 0.6, ease: 'Sine.easeInOut', onComplete: () =>
      this.tweens.add({ targets: aura, alpha: 0.24, scale: 1.045, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' }) });
    this.tweens.add({ targets: glow, alpha: view === 'f' ? 0.5 : 0.35, duration: o.ms, ease: 'Sine.easeOut', onComplete: () =>
      this.tweens.add({ targets: glow, alpha: '*=0.7', scale: '*=0.92', duration: 1500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' }) });
    // descend into place, then float
    this.tweens.add({ targets: c, y: belt, duration: o.ms * 1.4, ease: 'Sine.easeOut', onComplete: () =>
      this.tweens.add({ targets: c, y: belt - 3, duration: 1700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' }) });
    this.spiritImgs.push(c);
    const at = (k: keyof DeityView): [number, number] => {
      const p = m[k] as [number, number];
      return [c.x + (p[0] - bx) * c.scaleX, c.y + (p[1] - by) * c.scaleY];
    };
    return { fam, c, body, aura, glow, m, flip, s, at };
  }

  /** the choir for rarity R: world x, belt and height of every other deity, in pairs (left, right) */
  private choir(R: number, fams: DeityFamily[]): { x: number; belt: number; h: number; z: number; tint: number; flip: boolean }[] {
    return fams.slice(1).map((f, i) => {
      const sl = CHOIR[R][i >> 1], right = (i & 1) === 1;
      const m = DEITY[f].s, s = sl.h / m.size[1];
      // the side figure faces the altar; its back (texture x 0 .. belt) points outwards: keep it clear of the statues
      const back = m.belt[0] * s;
      const x = right ? Math.min(AX + sl.dx, STAGE[1] - back) : Math.max(AX - sl.dx, STAGE[0] + back);
      return { x, belt: sl.belt, h: sl.h, z: sl.z, tint: sl.tint, flip: right };
    });
  }

  /** r4+: the deity of the pulled knight's family descends over the dais, lowers its gaze, holds its blessing,
   *  then raises its power and drives it down; r5+ deities of other families stand with it (2, 4, 6).
   *  `light` (a family stone below Legendary): the same descent, alone, smaller, shorter and softer. */
  private spiritCall(R: number, col: number, t: number, light = false): number {
    if (light) R = 4;
    const ms = light ? SPIRIT_LIGHT : SPIRIT[R];
    const linger = light ? LINGER_LIGHT : LINGER[R];
    const amp = light ? 0.4 : 1;
    const appear = ms * 0.3, gaze = ms * 0.17, hold = ms * 0.18, raise = ms * 0.17, descend = ms - appear - gaze - hold - raise;
    const fams = this.deities.length ? this.deities : pickDeities([], { uuid: '', classId: '', rarity: R });
    const prim = fams[0], pc = KIT_PAL[prim].a;
    const M = light ? MAIN_LIGHT : MAIN[R], pm = DEITY[prim].f, ps = M.h / pm.size[1];
    const slots = light ? [] : this.choir(R, fams);
    let main!: Deity;
    const flank: Deity[] = [];
    this.at(t, () => {
      audio.play('sm_spirit', 0, (0.6 + (R - 4) * 0.12) * (light ? 0.7 : 1), (ms + linger + 1200) / 1000);
      this.push(2, W / 2, H / 2, 700);
      // the clouds part for it
      if (R >= 5) this.clouds.forEach((c, i) => this.tweens.add({ targets: c, x: c.x + (c.x < AX ? -90 : 90), duration: 1400, ease: 'Sine.easeInOut', delay: i * 40 }));
      this.tweens.add({ targets: this.lv, sky: (R === 7 ? 0.6 : 0.4 + (R - 4) * 0.06), duration: appear });
      this.skyGlow.setTint(pc);
      // a hard-sided shaft of light from the sky behind it (no soft backlight)
      const back = this.img('x_pillar', AX, M.belt + M.h * 0.25, pc, 0.6, (M.belt + M.h * 0.25 + 20) / 256, D.spirit - 4, 0).setOrigin(0.5, 1);
      this.tweens.add({ targets: back, scaleX: 2.6 + (R - 4) * 0.3, alpha: 0.3, duration: appear, ease: 'Sine.easeOut' });
      this.spiritImgs = [back];
      if (R === 7) {
        // a second, counter-turning fan of rays: the sky opening blazes
        const rays = this.img('sm_rays', 322, -14, pale(col, 0.3), 3.2, 0, D.rays + 2, 0).setOrigin(0.5, 0);
        this.tweens.add({ targets: rays, scaleY: 1.8, alpha: 0.3, duration: appear, ease: 'Sine.easeOut' });
        this.tweens.add({ targets: rays, rotation: { from: 0.05, to: -0.05 }, duration: 2600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        this.spiritImgs.push(rays);
        for (const [dt, bx] of [[0.2, 236], [0.5, 410], [0.8, 300]]) this.at(appear * dt, () => { this.bolt(bx, 70, col, 0.6); this.flash(120, 0xd8e0ff, 0.25); audio.play('sm_thunder', 0, 0.6); });
      }
      main = this.deity(prim, 'f', AX, M.belt, M.h, { depth: D.spirit + 2, ms: appear });
      // the others arrive in pairs, nearest first, each from its own shaft of light
      slots.forEach((s, i) => this.at(appear * (0.22 + (i >> 1) * 0.16) + (i & 1) * 90, () => {
        const f = fams[i + 1], fc = KIT_PAL[f].a;
        const top = s.belt - s.h * 0.55;
        const sky = this.img('beam', s.x, s.belt + s.h * 0.2, fc, 0.22 * s.h / 150, 0, D.spirit - 3, 0.45).setOrigin(0.5, 1);
        this.tweens.add({ targets: sky, scaleY: (s.belt + s.h * 0.2 + 10) / 384, duration: 300, ease: 'Cubic.easeOut', onComplete: () =>
          this.tweens.add({ targets: sky, alpha: 0, scaleX: 0.03, duration: 700, ease: 'Sine.easeIn' }) });
        this.vfx.flare(s.x, top + s.h * 0.15, fc, 0.6 * s.h / 150, 500);
        flank.push(this.deity(f, 's', s.x, s.belt, s.h, { flip: s.flip, tint: s.tint, depth: D.spirit + s.z, ms: appear * 0.8, rise: 18 * s.h / 150 }));
        audio.play('sm_glint', 0, 0.5);
      }));
      // motes drift up around it, mist curls at its feet
      const hw = pm.size[0] * ps * 0.38, hemY = M.belt + (pm.hem[1] - pm.belt[1]) * ps;
      this.seqEmitter(this.add.particles(AX, M.belt - 30, 'x_mote', {
        x: { min: -hw, max: hw }, y: { min: -80, max: 80 }, lifespan: { min: 1200, max: 2200 },
        speedY: { min: -26, max: -8 }, speedX: { min: -6, max: 6 }, scale: { start: 0.24, end: 0 }, alpha: { start: 0.8, end: 0 },
        tint: [pc, 0xffffff, pale(pc, 0.5)], frequency: Math.max(35, 80 - (R - 4) * 14), blendMode: ADD,
      }).setDepth(D.spirit + 4), ms + linger);
      this.seqEmitter(this.add.particles(AX, hemY - 6, 'x_mote', {
        x: { min: -hw * 0.6, max: hw * 0.6 }, lifespan: 1800, speedX: { min: -14, max: 14 }, speedY: { min: -16, max: -4 },
        scale: { start: 0.9, end: 0.2 }, alpha: { start: 0.7, end: 0 }, tint: [pc, 0xffffff], frequency: 150, blendMode: ADD,
      }).setDepth(D.spirit + 1.8), ms + linger);
      this.shake(appear, (0.0015 + (R - 4) * 0.0005) * amp);
    });
    // it lowers its gaze to the dais: the figure bows a little towards it and the light behind its halo swells
    this.at(t + appear, () => {
      this.tweens.add({ targets: main.c, y: '+=10', duration: gaze, ease: 'Sine.easeInOut' });
      const swell = this.add.image(main.glow.x, main.glow.y, 'x_ring').setBlendMode(ADD).setTint(KIT_PAL[prim].b).setTintMode(Phaser.TintModes.OVERLAY).setScale(main.glow.scale * 0.8).setAlpha(0);
      main.c.addAt(swell, 1);
      this.tweens.add({ targets: swell, alpha: 0.6, scale: main.glow.scale * 1.4, duration: gaze * 0.5, yoyo: true, ease: 'Sine.easeInOut', onComplete: () => swell.destroy() });
      // its gaze lands on the dais: the crosses answer
      for (const c of this.cross) this.tweens.add({ targets: c, v: 1.1, duration: 300, yoyo: true });
      this.vfx.ring(AX, DAIS.y, col, 110, 900, 0.14);
      audio.play('sm_rune', 0, 0.7, 4);
      this.game.events.emit('summon-deity', fams.map(f => ({ fam: f, name: DEITY[f].name, title: DEITY[f].title, col: KIT_PAL[f].a })));
    });
    // the held blessing: soft rings of light spread from its heart (behind it, so the figure stays clear),
    // the blessing hand shines
    this.at(t + appear + gaze, () => {
      const [cx, cy] = main.at('chest');
      const n = 3 + (R >= 6 ? 1 : 0);
      for (let k = 0; k < n; k++) this.at(k * hold / n, () => {
        const r = (80 + k * 22 + (R - 4) * 10) / 112;
        const ring = this.img('ring', cx, cy, pc, 0.1, 0.1, D.spirit + 1.8, 0.5);
        this.tweens.add({ targets: ring, scale: r, duration: 1000, ease: 'Cubic.easeOut' });
        this.tweens.add({ targets: ring, alpha: 0, delay: 250, duration: 750, onComplete: () => ring.destroy() });
        this.vfx.ring(AX, DAIS.y, col, 60 + k * 20, 700, 0.14);
        audio.play('sm_rune', 0, 0.45, 5 + k);
      });
      const [bx, by] = main.at('bless');
      this.vfx.flare(bx, by, pc, 0.5, 700);
      this.vfx.star(bx, by, pale(pc, 0.5), 0.5, 600);
      this.tweens.add({ targets: main.aura, alpha: 0.5, duration: hold * 0.4, yoyo: true, ease: 'Sine.easeInOut' });
      audio.play('sm_glint', 0, 0.8);
      // r6+: the other deities send their blessing from their outstretched hands onto the dais
      if (R >= 6) flank.forEach((f, i) => {
        const [sx, sy] = f.at('bless');
        this.vfx.flare(sx, sy, KIT_PAL[f.fam].a, 0.35, 500);
        this.beamTo(sx, sy, AX + (f.flip ? 1 : -1) * (14 + (i >> 1) * 10), DAIS.y - 2, KIT_PAL[f.fam].a, R, 3 + R - 6, 320);
      });
    });
    // it raises its power: its weapon flashes, a star of light gathers in its blessing hand and lifts overhead
    let orb!: Img, star!: Img;
    this.at(t + appear + gaze + hold, () => {
      const [hx, hy] = main.at('bless');
      const [tx, ty] = main.at('tip');
      this.vfx.star(tx, ty, pale(pc, 0.5), 0.7, 600);
      this.tweens.add({ targets: main.c, y: '-=18', duration: raise, ease: 'Sine.easeInOut' });
      const [hlx, hly] = main.at('halo');
      const oy = Math.max(18, hly - 18 - M.h * 0.12);
      // kept small and below full strength so it reads as a star, not a white blot
      orb = this.img('x_orb', hx, hy, pc, 0.2, 0.2, D.light + 6, 0.9);
      star = this.img('star', hx, hy, pale(pc, 0.5), 0.05, 0.05, D.light + 7, 0.6);
      // it gathers in the hand first, then lifts over the halo
      this.tweens.add({ targets: orb, scale: 0.75 + (R - 4) * 0.08, duration: raise, ease: 'Sine.easeIn' });
      this.tweens.add({ targets: star, scale: 0.22 + (R - 4) * 0.03, rotation: 2, duration: raise, ease: 'Sine.easeIn' });
      this.tweens.add({ targets: [orb, star], y: oy, x: hlx, duration: raise * 0.6, delay: raise * 0.4, ease: 'Sine.easeInOut' });
      this.seqEmitter(this.add.particles(0, 0, 'x_mote', {
        follow: orb, emitZone: { type: 'edge', source: new Phaser.Geom.Circle(0, 0, 26), quantity: 24 } as Phaser.Types.GameObjects.Particles.EmitZoneData,
        lifespan: 380, speed: 0, scale: { start: 0.26, end: 0 }, alpha: { start: 0.8, end: 0 }, tint: [pc, 0xffffff], frequency: 30, blendMode: ADD,
      }).setDepth(D.light + 5), raise);
      // r5: the two deities at its side send their light from their hands to the star
      if (R === 5) flank.forEach(f => { const [sx, sy] = f.at('bless'); this.beamTo(sx, sy, hlx, oy, KIT_PAL[f.fam].a, R, 3, 300); });
      audio.play('sm_rise', 0, 0.8);
      this.shake(raise, (0.002 + (R - 4) * 0.0008) * amp);
    });
    // and drives it down into the dais
    this.at(t + appear + gaze + hold + raise, () => {
      const y0 = orb.y;
      const col2 = this.img('beam', AX, DAIS.y, col, 0.36, 0, D.light + 3, 0.45).setOrigin(0.5, 1);
      const core2 = this.img('beam', AX, DAIS.y, 0xffffff, 0.1, 0, D.light + 4, 0.45).setOrigin(0.5, 1);
      this.column.push(col2, core2);
      const tr = this.vfx.trail(orb, 'orb', [pc, 0xffffff], 0.6, 12, 500);
      this.seq.push(tr.em);
      this.tweens.add({ targets: [orb, star], x: AX, y: DAIS.y - 6, duration: descend, ease: 'Cubic.easeIn',
        onUpdate: () => { const hh = (orb.y - y0) / 384; col2.setScale(col2.scaleX, Math.max(0, (DAIS.y - y0) / 384 - hh)); col2.setY(DAIS.y); core2.setScale(0.1, col2.scaleY); },
        onComplete: () => { tr.stop(); orb.destroy(); star.destroy(); this.impact(R, col, amp); },
      });
      this.tweens.add({ targets: [col2, core2], alpha: 0.6, duration: descend });
      this.at(descend * 0.4, () => this.tweens.add({ targets: [col2], scaleX: 0.75 + (R - 4) * 0.06, duration: descend * 0.6 }));
      // every deity bows with the strike
      this.tweens.add({ targets: [main.c, ...flank.map(f => f.c)], y: '+=14', duration: descend, ease: 'Cubic.easeIn' });
      audio.play('sm_fall', 0, 0.8);
    });
    // they linger over the newcomer, then ascend and fade while the knight forms
    this.at(t + ms + linger, () => {
      const imgs = this.spiritImgs;
      for (const o of imgs) this.tweens.killTweensOf(o);
      this.tweens.add({ targets: imgs, alpha: 0, y: '-=30', duration: 1500 + (R - 4) * 200, ease: 'Sine.easeIn' });
      this.tweens.add({ targets: this.lv, sky: 0.12, duration: 1500 });
      this.game.events.emit('summon-deity', []);
    });
    return t + ms;
  }

  /** the power lands: flash, shockwave, the runes blaze */
  private impact(R: number, col: number, amp = 1) {
    this.flash(180 + R * 20, pale(col, 0.6), 0.4 * amp);
    this.shake(600 + R * 80, (0.006 + (R - 4) * 0.003) * amp);
    if (R >= 6) this.hitStop(120 + (R - 6) * 60);
    audio.play('sm_land', 0, 0.5 + (R - 4) * 0.15);
    for (const [k, c, d] of [[3.2 + R * 0.2, col, 900], [1.8, 0xffffff, 600]] as const) {
      const sw = this.img('sm_shock', AX, DAIS.y + 1, c, 0.05, 0.01, D.light + 6);
      this.tweens.add({ targets: sw, scaleX: k, scaleY: k * 0.18, alpha: 0, duration: d, ease: 'Cubic.easeOut' });
    }
    // kept below blow-out: more rarity adds reach (shockwaves, rays), not more white
    for (const [c, k, a, d] of [[col, 1.5 + (R - 4) * 0.12, 0.6, 900], [0xffffff, 0.55, 0.55, 420]] as const) {
      const g = this.img('x_rays', AX, DAIS.y - 8, c, k * 0.6, k * 0.6, D.light + 5, a);
      this.tweens.add({ targets: g, scale: k, rotation: 0.4, alpha: 0, duration: d, ease: 'Cubic.easeOut', onComplete: () => g.destroy() });
    }
    this.burst(AX, DAIS.y - 4, col, 30 + (R - 4) * 8, 260);
    this.vfx.burst(AX, DAIS.y, { tex: 'orb', n: 26, tint: [0x8a7f9a, 0x5a5168, 0xb0a6c0], speed: [60, 200], angle: [190, 350], life: [500, 1000], scale: [0.6, 0], gravity: 260, depth: D.light + 3, alpha: 0.6 });
    this.crosses.forEach((c, i) => { c.setTint(0xffffff); this.cross[i].v = 1.4; this.at(300, () => c.setTint(col)); });
    this.daisGlow.setTint(col); this.daisRunes.setTint(col);
    this.lv.dais = 1.4; this.lv.runes = 1.3;
    this.tweens.add({ targets: this.lv, dais: 0.8, runes: 0.9, duration: 1200, delay: 200 });
    this.tweens.add({ targets: this.cross, v: 0.9, duration: 1200, delay: 300 });
    for (const st of this.st) { st.halo = 1.6; this.tweens.add({ targets: st, halo: 1, duration: 900 }); }
  }

  /** the knight forms on the dais: a silhouette of light that builds from the feet up, then its colours burn in */
  private arrive(p: SummonPull, R: number, col: number, t: number): number {
    const Si = SIL[R], Bu = BURN[R], kneel = R >= 2;
    const tint = R === 0 ? 0xd8e4ff : col;
    const { m } = this.look(p);
    const cell = m.cell;
    let sil!: Phaser.GameObjects.Sprite, rim!: Phaser.GameObjects.Sprite;
    this.at(t, () => {
      const k = this.spawnKnight(p, kneel ? 'kneel' : 'idle', 2).setAlpha(0);
      k.anims.pause();
      const frame = k.frame.name;
      const mk = (sc: number) => this.own(this.add.sprite(AX, AY, k.texture.key, frame).setOrigin(k.originX, k.originY).setScale(sc));
      rim = mk(this.ks(p) * 1.05).setTint(tint).setTintMode(Phaser.TintModes.FILL).setBlendMode(ADD).setAlpha(0.8).setDepth(D.knight - 1);
      sil = mk(this.ks(p)).setTint(0xffffff).setTintMode(Phaser.TintModes.FILL).setDepth(D.knight + 1);
      const edge = this.img('streak', AX, AY, pale(tint, 0.5), 0.55, 0.6, D.knight + 2, 0.9);
      const v = { k: 0 };
      const yb = m.pivot[1] + 2, yt = m.res ? 40 : 18;
      const show = () => {
        const y0 = Math.round(yb - (yb - yt) * v.k) - (v.k >= 1 ? yt : 0);
        sil.setCrop(0, y0, cell, cell - y0); rim.setCrop(0, y0, cell, cell - y0);
        edge.setY(AY - (m.pivot[1] - y0) * this.ks(p));
      };
      show();
      this.tweens.add({ targets: v, k: 1, duration: Si * 0.85, ease: 'Sine.easeInOut', onUpdate: show, onComplete: () => edge.destroy() });
      this.kShadow = this.own(this.add.image(AX, AY + 1, 'sm_shadow').setScale(0.3, 0.06).setAlpha(0).setDepth(D.shadow));
      this.kGlow = this.img('x_ring', AX, DAIS.y, tint, 0.1, 0.1 * FLAT, D.shadow + 0.5, 0);
      const gk = onDais(this.kGlow, 0.9);
      this.tweens.add({ targets: this.kShadow, alpha: 0.75, scaleX: 1.15, scaleY: 0.13, duration: Si });
      this.tweens.add({ targets: this.kGlow, alpha: 0.8, scaleX: gk, scaleY: gk * FLAT, duration: Si });
      this.seqEmitter(this.add.particles(AX, AY, 'x_mote', {
        emitZone: { type: 'edge', source: new Phaser.Geom.Ellipse(0, 0, 70, 12), quantity: 30 } as Phaser.Types.GameObjects.Particles.EmitZoneData,
        lifespan: 900, speedY: { min: -60, max: -20 }, scale: { start: 0.3, end: 0 }, alpha: { start: 1, end: 0 },
        tint: [tint, 0xffffff], frequency: 45, blendMode: ADD,
      }).setDepth(D.light + 2), Si + Bu * 0.6);
      audio.play('sm_rise', 0, 0.5);
      this.push(2.5, AX, AY - 50, Si + Bu + 400);
    });
    // the colours burn in
    this.at(t + Si, () => {
      const k = this.knight!;
      k.setAlpha(1);
      if (!kneel) this.flourish(k, p, Bu);
      this.burnIn(k, tint, Bu);
      this.tweens.add({ targets: sil, alpha: 0, duration: Bu * 0.7, ease: 'Sine.easeIn' });
      this.tweens.add({ targets: rim, alpha: 0, duration: Bu, ease: 'Sine.easeIn' });
      for (const c of this.column) { this.tweens.killTweensOf(c); this.tweens.add({ targets: c, alpha: 0, scaleX: c.scaleX * 0.2, duration: Bu * 0.8, ease: 'Cubic.easeIn' }); }
      this.tweens.add({ targets: this.kGlow!, alpha: 0.45, duration: Bu });
      this.flash(160 + R * 20, R >= 4 ? pale(col, 0.7) : 0xffffff, Math.min(0.5, 0.35 + R * 0.05));
      this.vfx.flare(AX, AY - 30, tint, 1.6 + Math.min(R, 4) * 0.25, 600);
      this.vfx.ring(AX, AY, tint, 60 + R * 10, 700, 0.2);
      this.burst(AX, AY - 30, tint, 14 + R * 3, 100 + R * 15);
      this.auraOn(tint, R >= 4);
      audio.play('sm_appear', 0, 0.7 + R * 0.04, R < 2 ? 0 : R < 5 ? 1 : 2);
      this.shake(200 + R * 40, 0.002 + R * 0.0005);
    });
    if (!kneel) return t + Si + Bu + HOLD[R];
    this.at(t + Si + 140, () => this.knightFrame(this.knight!, p, 'kneel', 3));
    const step = STEP[R];
    const end = this.rise(p, tint, t + Si + Bu * 0.5, step);
    // once risen and revealed it greets the player: the flourish, then its idle
    this.at(end + HOLD[R] + 300, () => { if (this.knight) this.flourish(this.knight, p); });
    if (R >= 5) this.at(t + Si + Bu * 0.5 + 4.3 * step, () => this.push(2.5, AX, AY - 66, 900));
    if (R === 7) this.at(end + 200, () => {
      // final forks of lightning frame the newcomer
      this.bolt(AX - 96, DAIS.y + 20, col, 0.85);
      this.bolt(AX + 100, DAIS.y + 18, col, 0.8);
      this.flash(160, col, 0.45);
      audio.play('sm_thunder', 0, 0.7);
    });
    return end + HOLD[R];
  }

  private motesUp(col: number, ms: number, freq = 50, spread = 50) {
    this.seqEmitter(this.add.particles(AX, DAIS.y - 2, 'x_mote', {
      x: { min: -spread, max: spread }, y: { min: -3, max: 3 }, lifespan: { min: 800, max: 1500 },
      speedY: { min: -80, max: -26 }, speedX: { min: -8, max: 8 }, scale: { start: 0.35, end: 0 },
      alpha: { start: 1, end: 0 }, tint: [col, 0xffffff], frequency: freq, blendMode: ADD,
    }).setDepth(D.light + 2), ms);
  }

  /** the newcomer faces the player: its front sheet (`<key>@f`, docs/ISO_FACINGS.md) when loaded, else the side sheet */
  private look(p: SummonPull) {
    const f = faceKey(p.sprite, 'f');
    const fm = this.textures.exists(f) ? sheetMeta(f) : undefined;
    const m = (fm?.pivot ? fm : SPRITES[p.sprite]) as { cell: number; res?: number; pivot: [number, number]; anims: Record<string, { row: number; frames: number }> };
    return { tex: fm?.pivot ? f : p.sprite, m };
  }
  /** scale of the newcomer's sprite: a high detail sheet has two px per world px */
  private ks(p: SummonPull) { return KS / (this.look(p).m.res ?? 1); }
  private spawnKnight(p: SummonPull, anim: 'idle' | 'kneel', frame = 0) {
    const { tex, m } = this.look(p);
    const k = this.own(this.add.sprite(AX, AY, tex, 0).setOrigin(m.pivot[0] / m.cell, m.pivot[1] / m.cell).setScale(this.ks(p)).setDepth(D.knight));
    if (anim === 'idle') k.play(`${tex}:idle`);
    else this.knightFrame(k, p, 'kneel', frame);
    this.knight = k;
    this.kAura?.destroy();
    this.kAura = p.rarity >= 4 && CLASSES[p.classId] ? new KnightAura(this, this.layer, asFamily(CLASSES[p.classId].family), p.rarity) : undefined;
    return k;
  }
  private knightFrame(k: Phaser.GameObjects.Sprite, p: SummonPull, anim: 'kneel' | 'rise', i: number) {
    const { m } = this.look(p);
    const cols = Math.max(...Object.values(m.anims).map(a => a.frames));
    k.anims.stop();
    k.setFrame(m.anims[anim].row * cols + i);
  }
  /** a flourish for the player (the victory row, once), then the idle */
  private flourish(k: Phaser.GameObjects.Sprite, p: SummonPull, delay = 0) {
    const { tex } = this.look(p);
    const idle = `${tex}:idle`, vic = `${tex}:victory`;
    if (!this.anims.exists(vic)) { k.play(idle); return; }
    k.play(idle);
    this.at(delay, () => {
      if (this.knight !== k || !k.active) return;
      k.play({ key: vic, repeat: 1 });
      k.chain(idle);
    });
  }
  /** where the raised weapon catches the light: the highest opaque pixel of the knight's current frame
   *  (falls back to the side sheet's fixed spot) */
  private glintAt(k: Phaser.GameObjects.Sprite): [number, number] {
    if (!k.texture.key.includes('@') && k.frame.realWidth < 200) return [AX + 3 * KS, AY - 50 * KS];
    const cell = k.frame.realWidth, S = k.scaleX, ox = k.originX * cell, oy = k.originY * cell;
    for (let y = 0; y < cell; y++) for (let x = 0; x < cell; x++) {
      if (this.textures.getPixelAlpha(x, y, k.texture.key, k.frame.name) > 128) return [AX + (x - ox) * S, AY + (y - oy + 2) * S];
    }
    return [AX + 3 * KS, AY - 50 * KS];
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
        const [gx, gy] = this.glintAt(this.knight);
        this.vfx.star(gx, gy, col, 1.3, 700);
        this.vfx.star(gx, gy, 0xffffff, 0.7, 500);
        this.vfx.ring(AX, AY, col, 80, 700, 0.2);
        this.burst(AX, AY - 36, col, 26, 140);
        audio.play('sm_glint');
      }
    }));
    return times[times.length - 1];
  }
  private burst(x: number, y: number, col: number, n = 20, speed = 120, tex = 'shard') {
    return this.vfx.burst(x, y, { tex, n, tint: [col, 0xffffff], speed: [speed * 0.3, speed], life: [400, 900], scale: [0.45, 0], depth: D.light + 4 });
  }
  private auraOn(col: number, big: boolean) {
    const c = this.own(this.add.container(AX, DAIS.y).setDepth(D.altarFx + 1).setScale(1, FLAT));
    const a = this.add.image(0, 0, 'g_mc_knight').setBlendMode(ADD).setTint(col).setScale(0.05).setAlpha(0.95);
    c.add(a);
    this.tweens.add({ targets: a, scale: onDais(a, big ? 0.68 : 0.95), duration: 600, ease: 'Back.easeOut' });
    this.tweens.add({ targets: a, rotation: Math.PI * 2, duration: 9000, repeat: -1 });
    if (big) {
      const b = this.add.image(0, 0, 'g_mc_crown').setBlendMode(ADD).setTint(col).setScale(0.05).setAlpha(0.8);
      c.add(b);
      this.tweens.add({ targets: b, scale: onDais(b), duration: 800, ease: 'Back.easeOut' });
      this.tweens.add({ targets: b, rotation: -Math.PI * 2, duration: 14000, repeat: -1 });
    }
    this.aura = c;
  }
  private finish() {
    if (this.revealed) return;
    this.revealed = true;
    this.phase = 'reveal';
    this.setRate(1);
    this.game.events.emit('summon-reveal', this.pulls, this.tier);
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

  /** lightning strikes a statue's halo: it ignites in the rarity colour */
  private strike(i: number, col: number, lvl = 1) {
    const [x, y] = HALO[i];
    this.bolt(x, y, col, 0.8);
    this.flash(160, 0xd8e0ff, 0.28);
    this.shake(260, 0.006);
    audio.play('sm_thunder', 0, 1);
    this.ignite(i, col, this.best, lvl);
    // the sky lights up behind the storm
    const s0 = this.lv.sky;
    this.lv.sky = 0.55;
    this.tweens.add({ targets: this.lv, sky: s0, duration: 360, ease: 'Quad.easeOut' });
  }

  // ------------------------------------------------------------------ skip / back to idle
  private clearSeq(keep: Phaser.GameObjects.GameObject[] = []) {
    for (const o of this.seq) {
      if (keep.includes(o)) continue;
      this.tweens.killTweensOf(o);
      if (o instanceof Phaser.GameObjects.Particles.ParticleEmitter) this.emitters.delete(o);
      o.destroy();
    }
    this.seq = this.seq.filter(o => keep.includes(o));
    this.column = []; this.spiritImgs = [];
  }

  /** jump to the end state: the knight standing proud on the dais, reveal immediately */
  skip() {
    if (this.phase !== 'anim') return;
    const p = this.pulls.reduce((a, b) => (b.rarity > a.rarity ? b : a), this.pulls[0]);
    const R = this.best, col = RARITY_COL[R], tint = R === 0 ? 0xd8e4ff : col;
    for (const t of this.timers) t.remove(false);
    this.timers = [];
    this.stopUntil = 0;
    this.game.events.emit('summon-deity', []);
    this.clearSeq([this.knight, this.aura, this.kShadow, this.kGlow].filter(Boolean) as Phaser.GameObjects.GameObject[]);
    if (!this.knight) this.spawnKnight(p, 'kneel', 3);
    const k = this.knight!;
    this.tweens.killTweensOf(k);
    k.setPosition(AX, AY).setAlpha(1).clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
    if (R < 2) k.play(`${this.look(p).tex}:idle`); else this.knightFrame(k, p, 'rise', 7);
    if (!this.aura) this.auraOn(tint, R >= 4);
    if (!this.kShadow) this.kShadow = this.own(this.add.image(AX, AY + 1, 'sm_shadow').setDepth(D.shadow));
    if (!this.kGlow) this.kGlow = this.img('x_ring', AX, AY, tint, 1, 1, D.shadow + 0.5);
    this.tweens.killTweensOf([this.kShadow, this.kGlow]);
    this.kShadow.setScale(1.15, 0.13).setAlpha(0.75);
    { const gk = onDais(this.kGlow, 0.9); this.kGlow.setScale(gk, gk * FLAT).setAlpha(0.45); }
    // settle every light at its end-of-ceremony level
    this.tweens.killTweensOf([this.lv, ...this.st, ...this.cross, this.dim, this.vig, this.flashRect, ...this.clouds, this.crystal, this.crystalGlow, this.crystalRing]);
    this.flashRect.fillAlpha = 0;
    this.daisGlow.setTint(tint); this.daisRunes.setTint(tint);
    this.lv.dais = 0.45 + R * 0.08; this.lv.runes = 0.35 + R * 0.08;
    this.crosses.forEach((c, i) => { c.setTint(R === 0 ? 0xffd890 : col); this.cross[i].v = 0.55 + R * 0.06; });
    (this.altarCircle.list[0] as Img).setTint(tint).setAlpha(0.35 + R * 0.06);
    if (R >= 2) this.statue.forEach((s, i) => {
      for (const o of [s.flare, s.ring, s.spikes, s.sword]) o.setTint(col);
      s.eye.setTint(pale(col, 0.6));
      Object.assign(this.st[i], { halo: 0.7 + R * 0.08, eye: 1, sword: 0.7 + R * 0.08 });
    });
    this.view(2, W / 2, H / 2);
    for (const s of this.stones) { this.tweens.killTweensOf([s.spr, s.glow]); s.spr.setVisible(false); s.glow.setVisible(false); }
    this.crystal.setAlpha(0); this.crystalGlow.setAlpha(0); this.crystalRing.setAlpha(0);
    if (R >= 5) {
      this.dim.fillAlpha = 0.5; this.vig.setAlpha(0.95); this.lv.fire = 0.35;
      this.clouds.forEach((c, i) => c.setVisible(true).setX([110, 530, 160, 480, 220, 420][i]));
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
      const col = RARITY_COL[this.best];
      this.vfx.flare(k.x, k.y - 36, col, 1.6, 400);
      this.burst(k.x, k.y - 36, col, 18, 90, 'orb');
    }
    this.clearSeq();
    this.knight = undefined; this.aura = undefined; this.kShadow = undefined; this.kGlow = undefined;
    this.setRate(1);
    this.view(2, W / 2, H / 2);
    this.tweens.killTweensOf([this.lv, ...this.st, ...this.cross, this.dim, this.vig, this.flashRect, ...this.clouds]);
    this.flashRect.fillAlpha = 0;
    this.tweens.add({ targets: this.dim, fillAlpha: 0, duration: 900 });
    this.tweens.add({ targets: this.vig, alpha: 0.3, duration: 900 });
    this.tweens.add({ targets: this.lv, dais: 0, runes: 0, fire: 1, sky: 0, duration: 900 });
    this.tweens.add({ targets: this.st, halo: 0, eye: 0, sword: 0, duration: 900 });
    this.tweens.add({ targets: this.cross, v: 0, duration: 900 });
    for (const st of this.stars) this.tweens.add({ targets: st, scale: 0.05 + Math.random() * 0.05, duration: 900 });
    this.clouds.forEach((c, i) => this.tweens.add({ targets: c, x: i % 2 ? W + 260 : -260, duration: 1400, ease: 'Cubic.easeIn', onComplete: () => c.setVisible(false) }));
    this.time.delayedCall(950, () => {
      if (this.phase !== 'idle') return;
      this.skyGlow.setTint(0x5a7cff); this.daisGlow.setTint(0x7ff3ff); this.daisRunes.setTint(0x6fdcff);
      for (const c of this.crosses) c.setTint(0xffc860);
      for (const st of this.statue) { for (const o of [st.flare, st.ring]) o.setTint(0xffd890); st.spikes.setTint(0xffe8b0); st.sword.setTint(0xbfe8ff); }
    });
    const c = this.altarCircle.list[0] as Img;
    this.tweens.add({ targets: c, alpha: 0, duration: 800 });
    this.crystal.setPosition(AX, CRYSTAL_Y).setScale(1.5).setAlpha(0);
    this.crystalGlow.setPosition(AX, CRYSTAL_Y).setScale(1.2);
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
    audio.music('summon');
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
