import Phaser from 'phaser';
import kitManifest from '../../public/assets/vfx/kits/kits.json';
import type { KitPart } from '../core/data';

/**
 * Family FX kits (presentation only, never touches the simulation or its rng).
 *
 * Every knight family has six painted parts, `fx_<family>_<part>` (art/vfx_src/kits ->
 * art/vfx_kit.py -> assets/vfx/kits/*.webp + kits.json), drawn with additive blend:
 *   strike - travels caster -> target (or is held as a cone for breaths)
 *   burst  - the impact pop on a target        guard - a shield face in front of the protected unit
 *   bless  - light descending onto an ally     bind  - a seal on the floor under a target
 *   ult    - the family's signature image, entering behind the caster during the ultimate wind-up
 * Until a part is painted, a procedural stand-in is built from the `g_*` glow textures tinted to
 * the family palette, so the choreography below is final and the paintings drop straight in.
 *
 * All durations are simulation ms: the battle scene keeps the tween clock at game speed (x1/x2/x3)
 * and slow-motion, so effects stay in step with the fight at any speed.
 */

export const KIT_FAMILIES = ['dragon', 'martial', 'guardian', 'ranged', 'holy', 'dark', 'arcane',
  'elemental', 'assassin', 'beast', 'spirit', 'summoner', 'mounted', 'eastern', 'mechanical', 'cosmic', 'strategic', 'mythical'] as const;
export type KitFamily = (typeof KIT_FAMILIES)[number];
/** the seven families painted first; every other family borrows one of these until its own six images exist */
const BASE_KITS: readonly KitFamily[] = ['dragon', 'martial', 'guardian', 'ranged', 'holy', 'dark', 'arcane'];
/** which painted kit a family borrows until its own set is imported (closest look) */
const KIT_BORROW: Partial<Record<KitFamily, KitFamily>> = {
  elemental: 'arcane', assassin: 'dark', beast: 'ranged', spirit: 'holy', summoner: 'arcane', mounted: 'martial',
  eastern: 'martial', mechanical: 'guardian', cosmic: 'arcane', strategic: 'guardian', mythical: 'dragon',
};
export const KIT_PARTS: KitPart[] = ['strike', 'burst', 'guard', 'bless', 'bind', 'ult'];

/** a = main colour, b = accent (also used for motes / flashes) */
export const KIT_PAL: Record<KitFamily, { a: number; b: number }> = {
  dragon: { a: 0xff5a1e, b: 0xffc850 },     // molten orange-red + gold
  martial: { a: 0xd8e2f4, b: 0xff2a48 },    // steel silver + crimson
  guardian: { a: 0xffd060, b: 0xf4efe2 },   // gold + stone white
  ranged: { a: 0x3ad890, b: 0xfff0a0 },     // emerald + pale gold
  holy: { a: 0xfff2c0, b: 0x7fc8ff },       // white-gold + sky blue
  dark: { a: 0x9a3ae0, b: 0xff2040 },       // violet-black + blood red
  arcane: { a: 0x4aa8ff, b: 0xb47cff },     // electric blue + violet
  elemental: { a: 0xff8a30, b: 0x6ad8ff },  // fire orange + frost cyan
  assassin: { a: 0x5a4aff, b: 0xd0e0ff },   // indigo shadow + pale moonlight
  beast: { a: 0xc88a40, b: 0x90e060 },      // amber fur + wild green
  spirit: { a: 0x6af0d8, b: 0xd8c8ff },     // spectral teal + pale lilac
  summoner: { a: 0xb060ff, b: 0x60f0c0 },   // violet sigil + jade
  mounted: { a: 0xe8c070, b: 0xff6040 },    // banner gold + charge red
  eastern: { a: 0xff4050, b: 0xf0e0b0 },    // lacquer red + rice-paper cream
  mechanical: { a: 0xffa030, b: 0x60d0ff },  // brass + electric blue
  cosmic: { a: 0x6a60ff, b: 0xfff0ff },     // nebula violet + starlight
  strategic: { a: 0x60a0ff, b: 0xffd870 },  // command blue + gold
  mythical: { a: 0xff60c0, b: 0xffe080 },   // prismatic rose + gold
};

/** painted parts listed by kits.json: { family: { part: [w, h] } } */
const PAINTED = kitManifest as unknown as Partial<Record<KitFamily, Partial<Record<KitPart, [number, number]>>>>;
export const kitKey = (fam: KitFamily, part: KitPart) => `kit_${fam}_${part}`;
/** a tint halfway to white: shifts painted art toward a colour without darkening it much */
const mixWhite = (c: number) => (((((c >> 16) & 255) + 255) >> 1) << 16) | (((((c >> 8) & 255) + 255) >> 1) << 8) | (((c & 255) + 255) >> 1);
/** every painted kit image to load: [texture key, url] */
export const KIT_FILES: [string, string][] = Object.entries(PAINTED).flatMap(([fam, parts]) =>
  Object.keys(parts ?? {}).map(p => [kitKey(fam as KitFamily, p as KitPart), `assets/vfx/kits/fx_${fam}_${p}.webp`] as [string, string]));

const fullyPainted = (f: KitFamily) => KIT_PARTS.every(p => PAINTED[f]?.[p]);
/** the kit a knight family draws with: its own once all six of its images are imported (kits.json),
 *  otherwise the painted kit it borrows (base families keep their own kit, painted or procedural) */
export const asFamily = (f: string | undefined): KitFamily => {
  if (!(KIT_FAMILIES as readonly string[]).includes(f ?? '')) return 'arcane';
  const fam = f as KitFamily;
  return BASE_KITS.includes(fam) || fullyPainted(fam) ? fam : KIT_BORROW[fam] ?? 'arcane';
};

/** signature glow texture per family for procedural strike heads and ultimates */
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

const ADD = Phaser.BlendModes.ADD;
const TOP = 4300;
/** the soft glow keys are drawn as crisp pieces (CrispTex.ts): orb -> diamond mote, flame -> flame tongue */
const crispOr = (k: string) => (k === 'orb' ? 'x_mote' : k === 'flame' ? 'x_tongue' : `g_${k}`);
/** at most this many kit objects alive at once (phones): optional layers are skipped above it */
const CAP = 40;

export interface KitPos { x: number; y: number; face: 1 | -1; boss?: boolean }

interface Lasting { box: Phaser.GameObjects.Container; unit: string; until?: number; kind: 'guard' | 'bind'; key: string; baseScale: number }

export class FxKit {
  private live = 0;
  private lasting = new Map<string, Lasting>();

  constructor(private scene: Phaser.Scene, private layer: Phaser.GameObjects.Layer) {}

  private get tw() { return this.scene.tweens; }

  /** skill-tree branch look (KitFx.tint / size) applied to every part built while it is set (see styled) */
  private look?: { tint?: number; size?: number };
  /** build parts inside `fn` with a branch's tint and size */
  styled<T>(look: { tint?: number; size?: number } | undefined, fn: () => T): T {
    if (!look || (look.tint === undefined && look.size === undefined)) return fn();
    const prev = this.look;
    this.look = look;
    try { return fn(); } finally { this.look = prev; }
  }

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
    const add = (key: string, w: number, h: number, tint = 0xffffff, alpha = 1, x = 0, y = 0, rot = 0) => {
      const im = sc.add.image(x, y, key).setBlendMode(ADD).setTint(tint).setAlpha(alpha).setRotation(rot);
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
      if (look?.tint !== undefined) add(kitKey(fam, part), t.width * k * 1.08, t.height * k * 1.08, look.tint, 0.7);
      add(kitKey(fam, part), t.width * k, t.height * k, look?.tint !== undefined ? mixWhite(look.tint) : 0xffffff);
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
        case 'ult':      // the family motif, big, over a soft halo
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

  // ------------------------------------------------------------------ choreography
  /**
   * strike: swept from `from` to `to` with an accelerating ease and two trailing copies; `breath`
   * holds it as a cone from the mouth that opens toward the target. Flipped for leftward casts.
   */
  strike(fam: KitFamily, from: [number, number], to: [number, number], dur = 160, size = 1, breath = false, hold = 320) {
    const dx = to[0] - from[0], dy = to[1] - from[1];
    const flip = dx < 0;
    const ang = Math.atan2(dy, Math.abs(dx)) * (flip ? -1 : 1);
    if (breath) {
      const len = Math.max(40, Math.hypot(dx, dy) + 20);
      const box = this.part(fam, 'strike');
      if (!box) return;
      // the cone: anchored at the mouth, stretched to the target, flickering while held
      box.setPosition(from[0], from[1]).setRotation(ang).setScale(0.1 * (flip ? -1 : 1), 0.25 * size).setAlpha(0);
      for (const c of box.list as Phaser.GameObjects.Image[]) c.x += 50; // grow from the root, not the centre
      this.tw.add({ targets: box, scaleX: (len / 100) * (flip ? -1 : 1), scaleY: 0.55 * size, alpha: 1, duration: dur, ease: 'Cubic.easeOut' });
      this.tw.add({ targets: box, scaleY: 0.48 * size, duration: 70, yoyo: true, repeat: Math.max(1, Math.floor(hold / 140)), delay: dur });
      this.tw.add({ targets: box, alpha: 0, scaleY: 0.7 * size, delay: dur + hold, duration: 200, onComplete: () => this.kill(box) });
      return;
    }
    const L = 0.42 * size;
    const mk = (delay: number, a: number, s: number, essential: boolean) => {
      const box = this.part(fam, 'strike', essential);
      if (!box) return;
      box.setPosition(from[0], from[1]).setRotation(ang).setScale(L * s * (flip ? -1 : 1), L * s).setAlpha(0);
      this.tw.add({ targets: box, alpha: a, duration: 40, delay });
      this.tw.add({ targets: box, x: to[0], y: to[1], duration: dur, delay, ease: 'Cubic.easeIn',
        onComplete: () => this.tw.add({ targets: box, alpha: 0, scaleX: box.scaleX * 1.3, duration: 120, onComplete: () => this.kill(box) }) });
    };
    mk(0, 1, 1, true);
    mk(dur * 0.18, 0.5, 0.85, false);   // trail copies
    mk(dur * 0.34, 0.25, 0.7, false);
  }

  /** projectile body for ranged kit skills: the strike part, moved by the battle scene */
  projectile(fam: KitFamily, x: number, y: number, size = 1) {
    const box = this.part(fam, 'strike')!;
    box.setPosition(x, y).setScale(0.34 * size);
    // rotation is set by the scene from the path; flipX handled by rotation (scene rotates by atan2)
    return { obj: box as unknown as Phaser.GameObjects.Image, done: () => this.tw.add({ targets: box, alpha: 0, duration: 90, onComplete: () => this.kill(box) }) };
  }

  /** burst: pop + white flash + an expanding shockwave ring */
  burst(fam: KitFamily, x: number, y: number, size = 1, dur = 320) {
    const box = this.part(fam, 'burst');
    if (box) {
      box.setPosition(x, y).setScale(0.12 * size).setRotation(((x * 13) % 7) * 0.2);
      this.tw.add({ targets: box, scale: 0.5 * size, duration: dur * 0.3, ease: 'Back.easeOut' });
      this.tw.add({ targets: box, alpha: 0, scale: 0.6 * size, delay: dur * 0.35, duration: dur * 0.65, onComplete: () => this.kill(box) });
    }
    // a crisp white glint at the centre (no soft flash over the struck body) and a shockwave ring
    const flash = this.scene.add.image(x, y, 'x_spark').setBlendMode(ADD).setDepth(TOP + 1).setRotation(0.3).setDisplaySize(10 * size, 10 * size);
    this.layer.add(flash);
    this.tw.add({ targets: flash, alpha: 0, scaleX: flash.scaleX * 3, scaleY: flash.scaleY * 3, rotation: 0.8, duration: dur * 0.45, onComplete: () => flash.destroy() });
    if (this.live < CAP) {
      const ring = this.scene.add.image(x, y, 'x_shock').setBlendMode(ADD).setTint(KIT_PAL[fam].a).setTintMode(Phaser.TintModes.OVERLAY).setDepth(TOP).setDisplaySize(4, 4);
      this.layer.add(ring);
      this.tw.add({ targets: ring, scaleX: ring.scaleX * 18 * size, scaleY: ring.scaleY * 18 * size, alpha: 0, duration: dur, ease: 'Cubic.easeOut', onComplete: () => ring.destroy() });
    }
  }

  /**
   * guard: snaps into place in front of the protected unit and stays for `holdMs`, pulsing whenever
   * it absorbs a hit (pulse()); then cracks and fades. One per unit (a new guard refreshes it).
   */
  guard(fam: KitFamily, unit: string, p: KitPos, holdMs = 900) {
    const key = `guard:${unit}`;
    const old = this.lasting.get(key);
    if (old) { this.lasting.delete(key); this.crackOut(old.box); }
    const box = this.part(fam, 'guard');
    if (!box) return;
    const s = (p.boss ? 0.62 : 0.4);
    box.setPosition(p.x + p.face * 13, p.y - (p.boss ? 34 : 22)).setScale(s * 1.6, s * 1.6).setAlpha(0).setDepth(p.y + 2);
    this.tw.add({ targets: box, scaleX: s * 0.8, scaleY: s, alpha: 0.9, duration: 110, ease: 'Back.easeOut' });
    const L: Lasting = { box, unit, kind: 'guard', key, baseScale: s };
    this.lasting.set(key, L);
    // after the snap it settles to a faint shell so a long guard never hides the fight
    this.tw.add({ targets: box, alpha: 0.42, duration: 260, delay: 160, ease: 'Quad.easeOut',
      onComplete: () => { if (box.active) this.tw.add({ targets: box, alpha: 0.28, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' }); } });
    this.scene.tweens.addCounter({ from: 0, to: 1, duration: Math.max(200, holdMs), onComplete: () => {
      if (this.lasting.get(key) === L) { this.lasting.delete(key); this.crackOut(box); }
    } });
  }

  /** a lasting guard / bind on this unit flashes (absorbed hit / blocked debuff) */
  pulse(unit: string) {
    const L = this.lasting.get(`guard:${unit}`);
    if (!L || !L.box.active) return false;
    const s = L.baseScale;
    this.tw.add({ targets: L.box, scaleX: s * 1.05, scaleY: s * 1.25, duration: 60, yoyo: true });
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

  /** bless: descends onto the unit from above, then motes rise off it */
  bless(fam: KitFamily, p: KitPos, dur = 520) {
    const box = this.part(fam, 'bless');
    const top = p.y - (p.boss ? 110 : 70), mid = p.y - (p.boss ? 40 : 26);
    const s = p.boss ? 0.6 : 0.42;
    if (box) {
      box.setPosition(p.x, top).setScale(s).setAlpha(0).setDepth(p.y + 3);
      this.tw.add({ targets: box, y: mid, alpha: 1, duration: dur * 0.4, ease: 'Cubic.easeOut' });
      this.tw.add({ targets: box, alpha: 0, scaleX: s * 1.3, delay: dur * 0.45, duration: dur * 0.55, onComplete: () => this.kill(box) });
    }
    const pal = KIT_PAL[fam], n = this.live < CAP ? 5 : 2;
    for (let i = 0; i < n; i++) {
      const key = crispOr(MOTIF[fam].mote);
      const m = this.scene.add.image(p.x + (i - 2) * 5, p.y - 4, key).setBlendMode(ADD).setTint(i % 2 ? pal.a : pal.b).setDepth(p.y + 3);
      if (key.startsWith('x_')) m.setTintMode(Phaser.TintModes.OVERLAY).setDisplaySize(6, key === 'x_tongue' ? 12 : 6); else m.setScale(0.14);
      this.layer.add(m);
      this.tw.add({ targets: m, y: p.y - 40 - (i % 3) * 10, alpha: 0, delay: dur * 0.3 + i * 50, duration: 600, ease: 'Sine.easeOut', onComplete: () => m.destroy() });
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
    const s = (p.boss ? 0.8 : 0.48);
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
      else L.box.setPosition(p.x + p.face * 13, p.y - (p.boss ? 34 : 22)).setDepth(p.y + 2);
    }
  }

  /**
   * ult: the family image rises large behind the caster during the wind-up and holds with a slow
   * breathing pulse (camera fixed: emphasis comes from the image, a dimmed arena and a light shake),
   * then releases: it rushes toward the targets' centre and bursts there exactly at `holdMs`.
   */
  ult(fam: KitFamily, p: KitPos, holdMs: number, target?: [number, number]) {
    const box = this.part(fam, 'ult');
    if (!box) return;
    const s = p.boss ? 1.3 : 0.9;
    const cy = p.y - 44;
    box.setPosition(p.x - p.face * 6, cy + 20).setScale(0.3 * (p.face < 0 ? -1 : 1), 0.3).setAlpha(0).setDepth(p.y - 1);
    this.tw.add({ targets: box, y: cy, scaleX: s * (p.face < 0 ? -1 : 1), scaleY: s, alpha: 0.8, duration: Math.min(380, holdMs * 0.4), ease: 'Back.easeOut' });
    this.tw.add({ targets: box, scaleY: s * 1.06, duration: 220, yoyo: true, repeat: -1, delay: Math.min(380, holdMs * 0.4), ease: 'Sine.easeInOut' });
    this.scene.cameras.main.shake(Math.min(500, holdMs * 0.6), 0.0018);
    // release into the targets
    this.scene.tweens.addCounter({ from: 0, to: 1, duration: Math.max(1, holdMs * 0.82), onComplete: () => {
      this.tw.killTweensOf(box);
      if (target) {
        this.tw.add({ targets: box, x: target[0], y: target[1] - 24, scaleX: s * 0.7 * (p.face < 0 ? -1 : 1), scaleY: s * 0.7, duration: Math.max(60, holdMs * 0.18), ease: 'Cubic.easeIn',
          onComplete: () => this.tw.add({ targets: box, alpha: 0, scaleX: box.scaleX * 1.6, scaleY: box.scaleY * 1.6, duration: 240, onComplete: () => this.kill(box) }) });
      } else {
        this.tw.add({ targets: box, alpha: 0, scaleX: box.scaleX * 1.5, scaleY: box.scaleY * 1.5, duration: 260, onComplete: () => this.kill(box) });
      }
    } });
  }

  clear() {
    for (const L of this.lasting.values()) this.kill(L.box);
    this.lasting.clear();
  }
}
