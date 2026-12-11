import Phaser from 'phaser';
import kitManifest from '../../public/assets/vfx/kits/kits.json';
import type { KitPart } from '../core/data';
import { KIT_FAMILIES, KIT_PAL, type KitFamily } from './kitPal';
import type { KitVar } from './kitVar';

export { KIT_FAMILIES, KIT_PAL, type KitFamily };

/**
 * Family FX kits (presentation only, never touches the simulation or its rng).
 *
 * Every knight family has six painted parts, `fx_<family>_<part>` (art/vfx_src/kits ->
 * art/vfx_kit.py -> assets/vfx/kits/*.webp + kits.json):
 *   strike - travels caster -> target (or is held as a cone for breaths)
 *   burst  - the impact pop on a target        guard - a shield face in front of the protected unit
 *   bless  - light descending onto an ally     bind  - a seal on the floor under a target
 *   ult    - the family's signature image, entering during the ultimate wind-up and finishing on the targets
 * (stored with alpha and drawn with normal blending; the crisp glints / rings around them stay additive light)
 * The paintings are the main thing a skill shows; the knight's own signature (sig/SigFx.ts) adds only its emblem and
 * thin accents. What keeps the knights of a family apart is how each one uses the paintings (kitVar.ts: count and
 * arrangement of the strike copies, the impact's shape and rhythm, a light tint, the ultimate's entrance and finish),
 * passed in through styled().
 *
 * Loading: only the families in the current fight are loaded, per fight (loadKits / pruneKits, called by the battle
 * scenes' preload). A part whose texture is missing falls back to a procedural stand-in built from the crisp pieces.
 *
 * All durations are simulation ms: the battle scene keeps the tween clock at game speed (x1/x2/x3)
 * and slow-motion, so effects stay in step with the fight at any speed.
 */

export const KIT_PARTS: KitPart[] = ['strike', 'burst', 'guard', 'bless', 'bind', 'ult'];

/** painted parts listed by kits.json: { family: { part: [w, h] } } */
const PAINTED = kitManifest as unknown as Partial<Record<KitFamily, Partial<Record<KitPart, [number, number]>>>>;
export const kitKey = (fam: KitFamily, part: KitPart) => `kit_${fam}_${part}`;
/** a tint halfway to white: shifts painted art toward a colour without darkening it much */
const mixWhite = (c: number) => (((((c >> 16) & 255) + 255) >> 1) << 16) | (((((c >> 8) & 255) + 255) >> 1) << 8) | (((c & 255) + 255) >> 1);
/** the painted kit images of these families: [texture key, url] */
export const kitFiles = (fams: Iterable<KitFamily>): [string, string][] => [...new Set(fams)].flatMap(fam =>
  Object.keys(PAINTED[fam] ?? {}).map(p => [kitKey(fam, p as KitPart), `assets/vfx/kits/fx_${fam}_${p}.webp`] as [string, string]));
/** GPU bytes of one family's painted kit (RGBA, as uploaded) */
export const kitBytes = (fam: KitFamily) => Object.values(PAINTED[fam] ?? {}).reduce((a, s) => a + (s ? s[0] * s[1] * 4 : 0), 0);

/**
 * Per fight: drop the kit textures of families this fight does not use (a phone keeps only what it draws), then queue
 * the missing ones on the scene's loader. Call from preload().
 */
export function loadKits(scene: Phaser.Scene, fams: Iterable<KitFamily>) {
  const want = new Set(fams);
  for (const fam of KIT_FAMILIES) {
    if (want.has(fam)) continue;
    for (const p of KIT_PARTS) if (scene.textures.exists(kitKey(fam, p))) scene.textures.remove(kitKey(fam, p));
  }
  const files = kitFiles(want).filter(([k]) => !scene.textures.exists(k));
  for (const [key, url] of files) scene.load.image(key, url);
  if (files.length) scene.load.once('complete', () => { for (const [k] of files) if (scene.textures.exists(k)) scene.textures.get(k).setFilter(Phaser.Textures.FilterMode.LINEAR); });
}

/** the kit a knight family draws with (every family has its own painted kit) */
export const asFamily = (f: string | undefined): KitFamily => ((KIT_FAMILIES as readonly string[]).includes(f ?? '') ? f as KitFamily : 'arcane');

/** signature glow texture per family for procedural stand-ins (used only while a painting is not loaded) */
const MOTIF: Record<KitFamily, { head: string; ult: string; mote: string }> = {
  dragon: { head: 'flame', ult: 'dhead_fire', mote: 'flame' },
  martial: { head: 'slash', ult: 'lion_gold', mote: 'shard' },
  guardian: { head: 'shard', ult: 'hexcell', mote: 'shard' },
  ranged: { head: 'leaf', ult: 'feather', mote: 'leaf' },
  holy: { head: 'feather', ult: 'wing', mote: 'feather' },
  dark: { head: 'claw', ult: 'sword_dark', mote: 'flame' },
  arcane: { head: 'shard', ult: 'runes', mote: 'orb' },
  elemental: { head: 'flame', ult: 'runes', mote: 'flame' },
  assassin: { head: 'claw', ult: 'sword_dark', mote: 'shard' },
  beast: { head: 'claw', ult: 'lion_gold', mote: 'leaf' },
  spirit: { head: 'feather', ult: 'wing', mote: 'orb' },
  summoner: { head: 'shard', ult: 'runes', mote: 'orb' },
  mounted: { head: 'slash', ult: 'lion_gold', mote: 'shard' },
  eastern: { head: 'slash', ult: 'dhead_fire', mote: 'leaf' },
  mechanical: { head: 'shard', ult: 'hexcell', mote: 'shard' },
  cosmic: { head: 'orb', ult: 'runes', mote: 'orb' },
  strategic: { head: 'shard', ult: 'hexcell', mote: 'feather' },
  mythical: { head: 'flame', ult: 'wing', mote: 'feather' },
};

const ADD = Phaser.BlendModes.ADD, NORMAL = Phaser.BlendModes.NORMAL;
const TOP = 4300;
/** the soft glow keys are drawn as crisp pieces (CrispTex.ts): orb -> diamond mote, flame -> flame tongue */
const crispOr = (k: string) => (k === 'orb' ? 'x_mote' : k === 'flame' ? 'x_tongue' : `g_${k}`);
/** at most this many kit objects alive at once (phones): optional layers are skipped above it */
const CAP = 44;
const TAU = Math.PI * 2;

export interface KitPos { x: number; y: number; face: 1 | -1; boss?: boolean }
/**
 * How the parts built inside styled() look: a skill-tree branch's tint / size (KitFx), the knight's way with its kit
 * (kitVar.ts) and `quiet` (a crowded fight's other teams: one copy, one beat, smaller).
 */
export interface KitLook { tint?: number; size?: number; v?: KitVar; quiet?: boolean }

interface Lasting { box: Phaser.GameObjects.Container; unit: string; until?: number; kind: 'guard' | 'bind'; key: string; baseScale: number }

export class FxKit {
  private live = 0;
  private lasting = new Map<string, Lasting>();

  constructor(private scene: Phaser.Scene, private layer: Phaser.GameObjects.Layer) {}

  private get tw() { return this.scene.tweens; }

  /**
   * body scale of the scene's units relative to the lane battle's knights (1 there). The iso field draws its units
   * at about half that size, so it sets this to shrink every part and the offsets the parts are placed at.
   */
  body = 1;

  private look?: KitLook;
  /** build parts inside `fn` with a branch's tint and size and the knight's way with its kit */
  styled<T>(look: KitLook | undefined, fn: () => T): T {
    if (!look) return fn();
    const prev = this.look;
    this.look = look;
    try { return fn(); } finally { this.look = prev; }
  }
  private get v() { return this.look?.v; }
  private get quiet() { return !!this.look?.quiet; }
  /** the knight's size factor for its painted pieces */
  private get vs() { return (this.v?.scale ?? 1) * (this.quiet ? 0.82 : 1); }

  painted(fam: KitFamily, part: KitPart) {
    return this.scene.textures.exists(kitKey(fam, part));
  }

  /**
   * One kit part as a container normalised to ~100 world px on its longest side (scale the box to
   * size it). Painted: the image itself. Procedural: layered glow textures in the family palette.
   */
  part(fam: KitFamily, part: KitPart, essential = true): Phaser.GameObjects.Container | undefined {
    if (!essential && this.live >= CAP) return undefined;
    const sc = this.scene, m = MOTIF[fam];
    const look = this.look;
    const pal = look?.tint !== undefined ? { ...KIT_PAL[fam], a: look.tint } : KIT_PAL[fam];
    const kids: Phaser.GameObjects.Image[] = [];
    // painted parts carry their own alpha (art/vfx_kit.py un-multiplies the light) and draw with normal blending, so they
    // keep their colours over a lit floor and overlapping pieces never sum to white; procedural stand-ins are light (ADD)
    const add = (key: string, w: number, h: number, tint = 0xffffff, alpha = 1, x = 0, y = 0, rot = 0) => {
      const im = sc.add.image(x, y, key).setBlendMode(key.startsWith('kit_') ? NORMAL : ADD).setTint(tint).setAlpha(alpha).setRotation(rot);
      if (key.startsWith('x_')) im.setTintMode(Phaser.TintModes.OVERLAY); // crisp pieces: grey ramp -> tint ramp
      im.setDisplaySize(w, h);
      kids.push(im);
      return im;
    };
    if (this.painted(fam, part)) {
      const t = sc.textures.get(kitKey(fam, part)).getSourceImage() as { width: number; height: number };
      const k = 100 / Math.max(t.width, t.height);
      // a branch colour on painted art: a slightly larger copy of the art itself in that colour behind it,
      // a crisp coloured rim that follows the painted shape (a plain tint only darkens the art)
      if (look?.tint !== undefined) add(kitKey(fam, part), t.width * k * 1.08, t.height * k * 1.08, look.tint, 0.6);
      add(kitKey(fam, part), t.width * k, t.height * k, look?.tint !== undefined ? mixWhite(look.tint) : look?.v?.hue ?? 0xffffff);
    } else {
      switch (part) {
        case 'strike':   // a bright streak with the family's head shape leading (travels to the right)
          add('g_streak', 100, 22, pal.a, 0.9, -10);
          add('g_streak', 70, 8, 0xffffff, 0.85, -4);
          add(crispOr(m.head), 34, 34, pal.b, 1, 34, 0, fam === 'dragon' || fam === 'holy' ? Math.PI / 2 : 0);
          add('x_spark', 30, 30, pal.a, 0.9, 36);
          break;
        case 'burst':
          add('x_rays', 100, 100, pal.a, 0.95);
          add('x_spark', 64, 64, pal.b, 0.95);
          add('x_ring', 46, 46, pal.a, 0.9);
          break;
        case 'guard':    // a hex shield face, seen front-on
          add('g_hexcell', 80, 100, pal.a, 0.75);
          add('g_hexcell', 56, 70, pal.b, 0.55);
          break;
        case 'bless':    // a column of light with a glyph
          add('x_pillar', 22, 100, pal.a, 0.85);
          add('x_spark', 40, 40, pal.b, 0.95, 0, -24);
          break;
        case 'bind':     // a seal (flattened onto the floor by the caller)
          add('g_runes', 100, 100, pal.a, 0.9);
          add('g_ring', 86, 86, pal.b, 0.7);
          break;
        case 'ult':      // the family motif, big, over a crisp sigil
          add('x_sigil_b', 100, 100, pal.a, 0.5);
          add(crispOr(m.ult), m.ult === 'sword_dark' ? 34 : 96, m.ult === 'sword_dark' ? 100 : m.ult === 'lion_gold' ? 62 : m.ult === 'dhead_fire' ? 68 : 96, pal.b, 0.95);
          add('g_ring', 92, 92, pal.a, 0.6);
          break;
      }
    }
    if (look?.size && look.size !== 1) for (const im of kids) { im.setScale(im.scaleX * look.size, im.scaleY * look.size); im.x *= look.size; im.y *= look.size; }
    const box = sc.add.container(0, 0, kids).setDepth(TOP);
    this.layer.add(box);
    this.live++;
    box.once('destroy', () => { this.live--; });
    return box;
  }

  private kill(box: Phaser.GameObjects.Container) { if (box.active) box.destroy(); }
  /** shift every image of a part along its own x / y (so the box scales from an edge instead of its centre) */
  private anchor(box: Phaser.GameObjects.Container, dx: number, dy: number) {
    for (const c of box.list as Phaser.GameObjects.Image[]) { c.x += dx; c.y += dy; }
  }
  /** run `fn(k)` from 0 to 1 over `dur` after `delay` (simulation ms), then `done` */
  private drive(dur: number, delay: number, fn: (k: number) => void, done?: () => void, ease = 'Linear') {
    this.tw.addCounter({ from: 0, to: 1, duration: Math.max(1, dur), delay, ease, onUpdate: t => fn(t.getValue() ?? 0), onComplete: () => done?.() });
  }

  // ------------------------------------------------------------------ choreography
  /**
   * strike: the painting flies from `from` to `to` in the knight's arrangement (kitVar StrikeWay); `breath` holds it
   * as a cone from the mouth that opens toward the target. Flipped for leftward casts.
   */
  strike(fam: KitFamily, from: [number, number], to: [number, number], dur = 160, size = 1, breath = false, hold = 320) {
    const dx = to[0] - from[0], dy = to[1] - from[1];
    const flip = dx < 0, sx = flip ? -1 : 1;
    const ang = Math.atan2(dy, Math.abs(dx)) * sx;
    size *= this.body * this.vs;
    const way = this.quiet ? 'one' : this.v?.strike ?? 'one';
    if (breath || way === 'span') {
      // the cone / beam: anchored at the mouth, stretched to the target, flickering while held
      const len = Math.max(40, Math.hypot(dx, dy) + (breath ? 20 : 6));
      const box = this.part(fam, 'strike');
      if (!box) return;
      const th = breath ? 0.55 : 0.34;
      box.setPosition(from[0], from[1]).setRotation(ang).setScale(0.1 * sx, th * 0.45 * size).setAlpha(0);
      this.anchor(box, 50, 0); // grow from the root, not the centre
      const hd = breath ? hold : 110;
      this.tw.add({ targets: box, scaleX: (len / 100) * sx, scaleY: th * size, alpha: 1, duration: breath ? dur : dur * 0.6, ease: 'Cubic.easeOut' });
      this.tw.add({ targets: box, scaleY: th * 0.86 * size, duration: 60, yoyo: true, repeat: Math.max(1, Math.floor(hd / 120)), delay: dur * 0.6 });
      this.tw.add({ targets: box, alpha: 0, scaleY: th * 1.25 * size, delay: (breath ? dur : dur * 0.6) + hd, duration: 180, onComplete: () => this.kill(box) });
      return;
    }
    const L = 0.56 * size;
    /** one copy flying along `path(k)` -> [x, y]; it turns with the path's tangent */
    const fly = (path: (k: number) => [number, number], delay: number, a: number, s: number, essential: boolean, d = dur, stretch = 1) => {
      const box = this.part(fam, 'strike', essential);
      if (!box) return;
      const p0 = path(0);
      box.setPosition(p0[0], p0[1]).setScale(L * s * stretch * sx, L * s).setAlpha(0).setRotation(ang);
      let px = p0[0], py = p0[1];
      this.drive(d, delay, k => {
        const [x, y] = path(k);
        const tx = x - px, ty = y - py;
        if (tx * tx + ty * ty > 0.01) box.setRotation(Math.atan2(ty, Math.abs(tx)) * sx);
        px = x; py = y;
        box.setPosition(x, y).setAlpha(Math.min(a, k * 6 * a));
      }, () => { if (box.active) this.tw.add({ targets: box, alpha: 0, scaleX: box.scaleX * 1.3, duration: 120, onComplete: () => this.kill(box) }); }, 'Cubic.easeIn');
    };
    const line = (o = 0, lift = 0): ((k: number) => [number, number]) => {
      const n = Math.hypot(dx, dy) || 1, nx = -dy / n, ny = dx / n;
      return k => [from[0] + dx * k + nx * o, from[1] + dy * k + ny * o - Math.sin(k * Math.PI) * lift];
    };
    const B = this.body;
    switch (way) {
      case 'arc':      // one big copy on a high curve, a trail behind it
        fly(line(0, 26 * B), 0, 1, 1.12, true, dur * 1.1);
        fly(line(0, 26 * B), dur * 0.2, 0.45, 0.9, false, dur * 1.1);
        break;
      case 'lunge':    // stretched long and fast, three tight trails
        for (let i = 0; i < 3; i++) fly(line(), i * dur * 0.12, 1 - i * 0.3, 1 - i * 0.1, i === 0, dur * 0.8, 1.35);
        break;
      case 'twin': {   // two copies crossing over each other on the way
        const n = Math.hypot(dx, dy) || 1, nx = -dy / n, ny = dx / n;
        for (const s of [1, -1]) fly(k => { const o = s * 8 * B * (1 - 2 * k); return [from[0] + dx * k + nx * o, from[1] + dy * k + ny * o]; }, s > 0 ? 0 : dur * 0.1, 1, 0.82, true);
        break;
      }
      case 'fan':      // three copies fanned out, converging on the target
        for (const [i, o] of [0, -1, 1].entries()) fly(k => { const l = line(o * 16 * B * (1 - k))(k); return l; }, i * 30, i ? 0.75 : 1, i ? 0.7 : 1, i === 0);
        break;
      case 'rain': {   // copies diving from above-behind the target
        for (let i = 0; i < 3; i++) {
          const ox = (i - 1) * 12 * B, sx0 = to[0] - sx * 34 * B + ox, sy0 = to[1] - 78 * B;
          fly(k => [sx0 + (to[0] + ox * 0.3 - sx0) * k, sy0 + (to[1] - sy0) * k], i * 55, 1 - i * 0.15, 0.72, i === 0, dur * 0.9);
        }
        break;
      }
      case 'skim': {   // low along the floor, flattened, rising into the target at the end
        const fy0 = from[1] + 18 * B, fy1 = to[1] + 16 * B;
        fly(k => [from[0] + dx * k, fy0 + (fy1 - fy0) * k - Math.max(0, k - 0.7) / 0.3 * 16 * B], 0, 1, 0.95, true, dur * 1.05, 1.2);
        fly(k => [from[0] + dx * k, fy0 + (fy1 - fy0) * k], dur * 0.15, 0.4, 0.75, false, dur * 1.05, 1.2);
        break;
      }
      case 'weave': {  // two copies winding round each other
        const n = Math.hypot(dx, dy) || 1, nx = -dy / n, ny = dx / n;
        for (const s of [1, -1]) fly(k => { const o = s * Math.sin(k * Math.PI * 2) * 9 * B; return [from[0] + dx * k + nx * o, from[1] + dy * k + ny * o]; }, 0, s > 0 ? 1 : 0.8, 0.78, true);
        break;
      }
      case 'chain':    // three small copies in a row, arriving one after the other
        for (let i = 0; i < 3; i++) fly(line(), i * 45, 1 - i * 0.12, 0.66, i === 0, dur * 0.9);
        break;
      default:         // 'one': the painting and two fading trail copies
        fly(line(), 0, 1, 1, true);
        if (!this.quiet) { fly(line(), dur * 0.18, 0.5, 0.85, false); fly(line(), dur * 0.34, 0.25, 0.7, false); }
    }
  }

  /** projectile body for ranged kit skills: the strike part, moved by the battle scene */
  projectile(fam: KitFamily, x: number, y: number, size = 1) {
    const box = this.part(fam, 'strike')!;
    box.setPosition(x, y).setScale(0.44 * size * this.body * this.vs);
    // rotation is set by the scene from the path; flipX handled by rotation (scene rotates by atan2)
    return { obj: box as unknown as Phaser.GameObjects.Image, done: () => this.tw.add({ targets: box, alpha: 0, duration: 90, onComplete: () => this.kill(box) }) };
  }

  /**
   * burst: the impact painting lands on (x, y) in the knight's way (kitVar BurstWay) and rhythm (one to three beats);
   * a crisp glint and a thin shockwave ring under the first beat. `dir` = the blow's direction (1 right, -1 left).
   */
  burst(fam: KitFamily, x: number, y: number, size = 1, dur = 320, dir: 1 | -1 = 1) {
    size *= this.body * this.vs;
    const v = this.v;
    const beats: [number, number][] = this.quiet || !v ? [[0, 1]] : v.beats;
    beats.forEach(([d, s], i) => { if (d <= 0) this.pop(fam, x, y, size * s, dur, dir, i); else this.drive(d, 0, () => {}, () => this.pop(fam, x, y, size * s, dur, dir, i)); });
    // a crisp white glint at the centre (no soft flash over the struck body) and a shockwave ring
    const flash = this.scene.add.image(x, y, 'x_spark').setBlendMode(ADD).setDepth(TOP + 1).setRotation(0.3).setDisplaySize(10 * size, 10 * size);
    this.layer.add(flash);
    this.tw.add({ targets: flash, alpha: 0, scaleX: flash.scaleX * 3, scaleY: flash.scaleY * 3, rotation: 0.8, duration: dur * 0.45, onComplete: () => flash.destroy() });
    if (this.live < CAP && !this.quiet) {
      const ring = this.scene.add.image(x, y, 'x_shock').setBlendMode(ADD).setTint(KIT_PAL[fam].a).setTintMode(Phaser.TintModes.OVERLAY).setDepth(TOP).setDisplaySize(4, 2.6).setAlpha(0.5);
      this.layer.add(ring);
      // kept thin, flattened to the floor and dim: several blows landing together must not add up to a white disc
      this.tw.add({ targets: ring, scaleX: ring.scaleX * 13 * size, scaleY: ring.scaleY * 13 * size, alpha: 0, duration: dur, ease: 'Cubic.easeOut', onComplete: () => ring.destroy() });
    }
  }

  /** one beat of a burst */
  private pop(fam: KitFamily, x: number, y: number, size: number, dur: number, dir: 1 | -1, beat: number) {
    const way = this.quiet ? 'pop' : this.v?.burst ?? 'pop';
    const B = this.body;
    const rot = (((x * 13 + beat * 37) | 0) % 7) * 0.2 - 0.6;
    /** the standard pop: grows with a back-ease, then fades a little larger */
    const one = (px: number, py: number, s: number, r: number, delay = 0, essential = true, peak = 0.62) => {
      const box = this.part(fam, 'burst', essential);
      if (!box) return undefined;
      box.setPosition(px, py).setScale(0.12 * s).setRotation(r).setAlpha(0);
      this.tw.add({ targets: box, scale: peak * s, alpha: 1, duration: dur * 0.3, delay, ease: 'Back.easeOut' });
      this.tw.add({ targets: box, alpha: 0, scale: (peak + 0.12) * s, delay: delay + dur * 0.38, duration: dur * 0.62, onComplete: () => this.kill(box) });
      return box;
    };
    switch (way) {
      case 'cross':    // two copies crossed at an angle
        one(x - 3 * B, y, size * 0.85, -0.5);
        one(x + 3 * B, y, size * 0.85, 0.5, 45, false);
        break;
      case 'swell': {  // slow, wide swell
        const box = this.part(fam, 'burst');
        if (!box) return;
        box.setPosition(x, y).setScale(0.2 * size).setAlpha(0).setRotation(rot);
        this.tw.add({ targets: box, scale: 0.8 * size, alpha: 1, duration: dur * 0.6, ease: 'Sine.easeOut' });
        this.tw.add({ targets: box, alpha: 0, delay: dur * 0.55, duration: dur * 0.7, onComplete: () => this.kill(box) });
        break;
      }
      case 'scatter':  // the main pop and two splinters thrown off it
        one(x, y, size, rot);
        for (const s of [1, -1]) one(x + dir * 12 * B, y + s * 9 * B, size * 0.4, rot + s, 50, false);
        break;
      case 'ground': { // erupting up out of the floor under the target
        const box = this.part(fam, 'burst');
        if (!box) return;
        this.anchor(box, 0, -50);
        box.setPosition(x, y + 22 * B * Math.min(1.5, size)).setScale(0.5 * size, 0.08 * size).setAlpha(0);
        this.tw.add({ targets: box, scaleY: 0.72 * size, alpha: 1, duration: dur * 0.3, ease: 'Back.easeOut' });
        this.tw.add({ targets: box, alpha: 0, scaleX: 0.62 * size, delay: dur * 0.4, duration: dur * 0.6, onComplete: () => this.kill(box) });
        break;
      }
      case 'drop': {   // falls onto the target and pops
        const box = this.part(fam, 'burst');
        if (!box) return;
        box.setPosition(x, y - 40 * B).setScale(0.34 * size).setAlpha(0).setRotation(rot);
        this.tw.add({ targets: box, y, alpha: 1, duration: 110, ease: 'Cubic.easeIn',
          onComplete: () => { if (!box.active) return; this.tw.add({ targets: box, scale: 0.7 * size, duration: dur * 0.25, ease: 'Back.easeOut' }); this.tw.add({ targets: box, alpha: 0, delay: dur * 0.3, duration: dur * 0.55, onComplete: () => this.kill(box) }); } });
        break;
      }
      case 'implode': { // drawn in from large, then a small pop
        const box = this.part(fam, 'burst');
        if (!box) return;
        box.setPosition(x, y).setScale(0.85 * size).setAlpha(0).setRotation(rot);
        this.tw.add({ targets: box, scale: 0.2 * size, alpha: 1, rotation: rot - 1, duration: dur * 0.5, ease: 'Cubic.easeIn',
          onComplete: () => { if (!box.active) return; this.tw.add({ targets: box, scale: 0.5 * size, alpha: 0, duration: dur * 0.45, ease: 'Back.easeOut', onComplete: () => this.kill(box) }); } });
        break;
      }
      case 'stamp': {  // slammed down from large and held for a beat
        const box = this.part(fam, 'burst');
        if (!box) return;
        box.setPosition(x, y).setScale(1.1 * size).setAlpha(0).setRotation(0);
        this.tw.add({ targets: box, scale: 0.55 * size, alpha: 1, duration: dur * 0.22, ease: 'Cubic.easeIn' });
        this.tw.add({ targets: box, alpha: 0, delay: dur * 0.75, duration: dur * 0.5, onComplete: () => this.kill(box) });
        break;
      }
      case 'spin': {   // a slow turning bloom
        const box = one(x, y, size, rot, 0, true, 0.58);
        if (box) this.tw.add({ targets: box, rotation: rot + dir * 1.4, duration: dur * 1.1 });
        break;
      }
      case 'cone': {   // thrown forward past the target, stretched along the blow
        const box = this.part(fam, 'burst');
        if (!box) return;
        this.anchor(box, 50, 0);
        box.setPosition(x - dir * 6 * B, y).setScale(0.12 * size * dir, 0.5 * size).setAlpha(0);
        this.tw.add({ targets: box, scaleX: 0.78 * size * dir, alpha: 1, duration: dur * 0.3, ease: 'Cubic.easeOut' });
        this.tw.add({ targets: box, alpha: 0, scaleY: 0.6 * size, delay: dur * 0.35, duration: dur * 0.6, onComplete: () => this.kill(box) });
        break;
      }
      case 'flurry':   // three small pops around the body, one after another
        for (let i = 0; i < 3; i++) { const a = rot * 3 + i * TAU / 3; one(x + Math.cos(a) * 8 * B, y + Math.sin(a) * 7 * B, size * 0.5, a, i * 50, i === 0); }
        break;
      default:
        one(x, y, size, rot);
    }
  }

  /**
   * guard: a shield face slides in from the protected unit's front and snaps into place, then stays for `holdMs`
   * (a clear, steady shell; it pulses whenever it absorbs a hit, pulse()); then cracks and fades. One per unit.
   */
  guard(fam: KitFamily, unit: string, p: KitPos, holdMs = 900) {
    const key = `guard:${unit}`;
    const old = this.lasting.get(key);
    if (old) { this.lasting.delete(key); this.crackOut(old.box); }
    const box = this.part(fam, 'guard');
    if (!box) return;
    const B = this.body, s = (p.boss ? 0.7 : 0.48) * B * this.vs;
    const gx = p.x + p.face * 13 * B, gy = p.y - (p.boss ? 34 : 22) * B;
    box.setPosition(gx + p.face * 14 * B, gy).setScale(s * 0.2, s * 1.1).setAlpha(0).setDepth(p.y + 2);
    this.tw.add({ targets: box, x: gx, scaleX: s * 0.82, scaleY: s, alpha: 1, duration: 140, ease: 'Back.easeOut' });
    const L: Lasting = { box, unit, kind: 'guard', key, baseScale: s };
    this.lasting.set(key, L);
    // after the snap it settles to a steady shell (still clearly a shield) so a long guard never hides the fight
    this.tw.add({ targets: box, alpha: 0.62, duration: 260, delay: 200, ease: 'Quad.easeOut',
      onComplete: () => { if (box.active) this.tw.add({ targets: box, alpha: 0.46, duration: 800, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' }); } });
    this.scene.tweens.addCounter({ from: 0, to: 1, duration: Math.max(200, holdMs), onComplete: () => {
      if (this.lasting.get(key) === L) { this.lasting.delete(key); this.crackOut(box); }
    } });
  }

  /** a lasting guard / bind on this unit flashes (absorbed hit / blocked debuff) */
  pulse(unit: string) {
    const L = this.lasting.get(`guard:${unit}`);
    if (!L || !L.box.active) return false;
    const s = L.baseScale;
    this.tw.add({ targets: L.box, scaleX: s * 0.88, scaleY: s * 1.12, duration: 60, yoyo: true });
    L.box.setAlpha(0.95);
    const f = this.scene.add.image(L.box.x, L.box.y, 'x_shock').setBlendMode(ADD).setDepth(L.box.depth + 0.1).setDisplaySize(16, 20);
    this.layer.add(f);
    this.tw.add({ targets: f, alpha: 0, scaleX: f.scaleX * 2.4, scaleY: f.scaleY * 2.4, duration: 180, onComplete: () => f.destroy() });
    return true;
  }

  endGuard(unit: string) {
    const L = this.lasting.get(`guard:${unit}`);
    if (L) { this.lasting.delete(L.key); this.crackOut(L.box); }
  }

  private crackOut(box: Phaser.GameObjects.Container) {
    if (!box.active) return;
    this.tw.killTweensOf(box);
    // crack: a quick jitter, then it splits outward and fades
    this.tw.add({ targets: box, x: box.x + 1.5, duration: 40, yoyo: true, repeat: 1 });
    this.tw.add({ targets: box, scaleX: box.scaleX * 1.25, scaleY: box.scaleY * 0.8, alpha: 0, delay: 90, duration: 220, ease: 'Quad.easeIn', onComplete: () => this.kill(box) });
  }

  /**
   * bless: the light comes down from above onto the unit (a tall painting, unlike the guard's shield face that slides
   * in from the side), holds over it, then motes rise off it and a small seal settles at its feet
   */
  bless(fam: KitFamily, p: KitPos, dur = 620) {
    const box = this.part(fam, 'bless');
    const B = this.body;
    const top = p.y - (p.boss ? 120 : 84) * B, mid = p.y - (p.boss ? 44 : 30) * B;
    const s = (p.boss ? 0.78 : 0.56) * B * this.vs;
    if (box) {
      box.setPosition(p.x, top).setScale(s * 0.7, s * 1.25).setAlpha(0).setDepth(p.y + 3);
      this.tw.add({ targets: box, y: mid, scaleX: s, scaleY: s, alpha: 1, duration: dur * 0.38, ease: 'Cubic.easeOut' });
      this.tw.add({ targets: box, alpha: 0, scaleX: s * 0.6, scaleY: s * 1.15, y: mid - 8 * B, delay: dur * 0.55, duration: dur * 0.5, onComplete: () => this.kill(box) });
    }
    if (!this.quiet && this.live < CAP) {
      const seal = this.part(fam, 'bind', false);
      if (seal) {
        const ss = (p.boss ? 0.6 : 0.36) * B;
        seal.setPosition(p.x, p.y).setDepth(p.y - 3).setScale(ss * 0.4, ss * 0.4 * 0.38).setAlpha(0);
        this.tw.add({ targets: seal, scaleX: ss, scaleY: ss * 0.38, alpha: 0.75, duration: dur * 0.35, delay: dur * 0.25, ease: 'Back.easeOut' });
        this.tw.add({ targets: seal, alpha: 0, delay: dur * 0.75, duration: dur * 0.45, onComplete: () => this.kill(seal) });
      }
    }
    const pal = KIT_PAL[fam], n = this.quiet ? 2 : this.live < CAP ? 5 : 2;
    for (let i = 0; i < n; i++) {
      const key = crispOr(MOTIF[fam].mote);
      const m = this.scene.add.image(p.x + (i - 2) * 5 * B, p.y - 4 * B, key).setBlendMode(ADD).setTint(i % 2 ? pal.a : pal.b).setDepth(p.y + 3);
      if (key.startsWith('x_')) m.setTintMode(Phaser.TintModes.OVERLAY).setDisplaySize(6 * B, (key === 'x_tongue' ? 12 : 6) * B); else m.setScale(0.14 * B);
      this.layer.add(m);
      this.tw.add({ targets: m, y: p.y - (40 + (i % 3) * 10) * B, alpha: 0, delay: dur * 0.3 + i * 50, duration: 600, ease: 'Sine.easeOut', onComplete: () => m.destroy() });
    }
  }

  /**
   * bind: stamps flat on the floor under the unit, spins, tightens (scale settles inward) and lasts
   * `holdMs` (the status duration); follow() keeps it under a moving unit, release() ends it early.
   */
  bind(fam: KitFamily, unit: string, p: KitPos, holdMs = 900, tag = 'bind') {
    const key = `${tag}:${unit}`;
    const old = this.lasting.get(key);
    if (old) { this.lasting.delete(key); this.kill(old.box); }
    const box = this.part(fam, 'bind');
    if (!box) return;
    const s = (p.boss ? 0.86 : 0.54) * this.body * this.vs;
    box.setPosition(p.x, p.y).setDepth(p.y - 3).setScale(s * 1.5, s * 1.5 * 0.38).setAlpha(0);
    this.tw.add({ targets: box, scaleX: s, scaleY: s * 0.38, alpha: 1, duration: 160, ease: 'Back.easeOut' });
    for (const c of box.list as Phaser.GameObjects.Image[]) this.tw.add({ targets: c, rotation: c.rotation + Math.PI * 2 * p.face, duration: 2400, repeat: -1 });
    // tightening: a slow squeeze inward while it lasts
    this.tw.add({ targets: box, scaleX: s * 0.86, scaleY: s * 0.86 * 0.38, duration: 700, yoyo: true, repeat: -1, delay: 160, ease: 'Sine.easeInOut' });
    const L: Lasting = { box, unit, kind: 'bind', key, baseScale: s };
    this.lasting.set(key, L);
    this.scene.tweens.addCounter({ from: 0, to: 1, duration: Math.max(200, holdMs), onComplete: () => { if (this.lasting.get(key) === L) this.release(unit, tag); } });
  }

  release(unit: string, tag = 'bind') {
    const L = this.lasting.get(`${tag}:${unit}`);
    if (!L) return;
    this.lasting.delete(L.key);
    this.tw.killTweensOf(L.box);
    this.tw.add({ targets: L.box, alpha: 0, scaleX: L.box.scaleX * 1.3, scaleY: L.box.scaleY * 1.3, duration: 220, onComplete: () => this.kill(L.box) });
  }

  /** keep lasting effects on their units (called every frame by the battle scene) */
  follow(pos: (unit: string) => KitPos | undefined) {
    for (const L of this.lasting.values()) {
      const p = pos(L.unit);
      if (!p) { this.lasting.delete(L.key); this.kill(L.box); continue; }
      if (L.kind === 'bind') L.box.setPosition(p.x, p.y).setDepth(p.y - 3);
      else L.box.setPosition(p.x + p.face * 13 * this.body, p.y - (p.boss ? 34 : 22) * this.body).setDepth(p.y + 2);
    }
  }

  /**
   * ult: the family painting enters large during the wind-up in the knight's way (kitVar UltIn: rises behind the
   * caster, descends from above, sweeps in from behind, or spins in) and holds, breathing and turning slightly (camera
   * fixed: emphasis comes from the painting, a dimmed arena and a light shake). At 82% of `holdMs` it finishes
   * (UltOut): slams onto the targets' centre, pierces through them, or eclipses over them; a painted seal opens on the
   * floor and the impact painting bursts there. Without `target` (an ally ultimate) it flares up over the caster.
   */
  ult(fam: KitFamily, p: KitPos, holdMs: number, target?: [number, number]) {
    const box = this.part(fam, 'ult');
    if (!box) return;
    const v = this.v, B = this.body, s = (p.boss ? 1.3 : 0.95) * B * this.vs, fx = p.face < 0 ? -1 : 1;
    const cy = p.y - 46 * B, x0 = p.x - p.face * 6 * B;
    const way = this.quiet ? 'rise' : v?.ultIn ?? 'rise';
    const inMs = Math.min(400, holdMs * 0.42);
    box.setDepth(p.y - 1).setAlpha(0);
    switch (way) {
      case 'descend':
        box.setPosition(x0, cy - 62 * B).setScale(s * 1.15 * fx, s * 1.15);
        this.tw.add({ targets: box, y: cy, scaleX: s * fx, scaleY: s, alpha: 0.9, duration: inMs, ease: 'Cubic.easeOut' });
        break;
      case 'sweep':
        box.setPosition(x0 - p.face * 60 * B, cy).setScale(s * 0.7 * fx, s * 0.7);
        this.tw.add({ targets: box, x: x0, scaleX: s * fx, scaleY: s, alpha: 0.9, duration: inMs, ease: 'Quart.easeOut' });
        break;
      case 'spin':
        box.setPosition(x0, cy).setScale(0.2 * fx, 0.2).setRotation(-p.face * 1.4);
        this.tw.add({ targets: box, rotation: 0, scaleX: s * fx, scaleY: s, alpha: 0.9, duration: inMs, ease: 'Back.easeOut' });
        break;
      default: // rise
        box.setPosition(x0, cy + 22 * B).setScale(0.3 * fx, 0.3);
        this.tw.add({ targets: box, y: cy, scaleX: s * fx, scaleY: s, alpha: 0.9, duration: inMs, ease: 'Back.easeOut' });
    }
    const tilt = (v?.ultTilt ?? 0.06) * p.face;
    this.tw.add({ targets: box, scaleY: s * 1.05, rotation: tilt, duration: 260, yoyo: true, repeat: -1, delay: inMs, ease: 'Sine.easeInOut' });
    this.scene.cameras.main.shake(Math.min(500, holdMs * 0.6), 0.0018);
    // release into the targets
    this.scene.tweens.addCounter({ from: 0, to: 1, duration: Math.max(1, holdMs * 0.82), onComplete: () => {
      if (!box.active) return;
      this.tw.killTweensOf(box);
      box.setRotation(0);
      const rel = Math.max(60, holdMs * 0.18);
      if (!target) {
        this.tw.add({ targets: box, y: box.y - 18 * B, alpha: 0, scaleX: box.scaleX * 1.45, scaleY: box.scaleY * 1.45, duration: 300, onComplete: () => this.kill(box) });
        return;
      }
      const [tx, ty] = target, hy = ty - 26 * B;
      const out = this.quiet ? 'slam' : v?.ultOut ?? 'slam';
      const land = () => this.finish(fam, tx, ty, s);
      if (out === 'pierce') {
        // straight through the targets and out the far side
        const ddx = tx - box.x, ddy = hy - box.y, n = Math.hypot(ddx, ddy) || 1;
        this.tw.add({ targets: box, x: tx, y: hy, scaleX: s * 0.8 * fx, scaleY: s * 0.8, duration: rel, ease: 'Cubic.easeIn', onComplete: () => {
          land();
          if (box.active) this.tw.add({ targets: box, x: tx + ddx / n * 70 * B, y: hy + ddy / n * 70 * B, alpha: 0, duration: 200, ease: 'Linear', onComplete: () => this.kill(box) });
        } });
      } else if (out === 'eclipse') {
        // hangs over the targets, swelling, while the seal and the impact open under it
        this.tw.add({ targets: box, x: tx, y: hy - 18 * B, duration: rel, ease: 'Sine.easeInOut', onComplete: () => {
          land();
          if (box.active) this.tw.add({ targets: box, scaleX: box.scaleX * 1.3, scaleY: box.scaleY * 1.3, alpha: 0, duration: 420, ease: 'Quad.easeOut', onComplete: () => this.kill(box) });
        } });
      } else {
        this.tw.add({ targets: box, x: tx, y: hy, scaleX: s * 0.72 * fx, scaleY: s * 0.72, duration: rel, ease: 'Cubic.easeIn', onComplete: () => {
          land();
          if (box.active) this.tw.add({ targets: box, alpha: 0, scaleX: box.scaleX * 1.6, scaleY: box.scaleY * 1.6, duration: 240, onComplete: () => this.kill(box) });
        } });
      }
    } });
  }

  /** an ultimate's finish on the floor at (x, y): the family seal opening flat (the damage events pop the impacts) */
  private finish(fam: KitFamily, x: number, y: number, s: number) {
    const seal = this.part(fam, 'bind');
    if (seal) {
      seal.setPosition(x, y).setDepth(y - 3).setScale(s * 0.3, s * 0.3 * 0.38).setAlpha(1);
      this.tw.add({ targets: seal, scaleX: s * 1.05, scaleY: s * 1.05 * 0.38, duration: 260, ease: 'Cubic.easeOut' });
      this.tw.add({ targets: seal, alpha: 0, delay: 260, duration: 420, onComplete: () => this.kill(seal) });
    }
  }

  clear() {
    for (const L of this.lasting.values()) this.kill(L.box);
    this.lasting.clear();
  }
}
