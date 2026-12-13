import Phaser from 'phaser';
import type { AreaKind } from '../core/battle';
import { ENEMIES, ROSTER_KITS } from '../core/data';
import type { FxUnit } from './SkillFx';
import { crispKey, crispScale, type CrispName } from './CrispTex';

/**
 * Boss-kit effects (docs/BOSS_SKILL_RESEARCH_TH.md "ที่ทำจริง"), presentation only: never touches the
 * simulation or its rng.
 *
 *  - floor markers while a boss winds up an area move: a dashed rune ellipse on the ground where it will land
 *    (front row / back row / the whole party / around the boss, the last at the engine's true reach), filling
 *    up from the centre as the wind-up runs out, so the marker is also the timer
 *  - per-move impacts drawn from small crisp pixel sprites made here (thorn spikes, rocks and their shadows,
 *    shock rings, crescents, moons, flame tongues, contract glyphs), in the boss's own colours
 *  - hop markers (the next blow of a hunting move) and a small ring when a knight shrugs off boss control
 *
 * No soft glow blobs: everything is a 1-px-outlined pixel sprite or a thin vector line, drawn on the floor
 * (under the units) or briefly over them. Durations are simulation ms on scene tweens (the battle scene keeps
 * the tween clock at game speed), and every object is destroyed when its tween ends; at most CAP impact
 * sprites are alive at once.
 */
const FLOOR = -3;      // just above the floor decals, under every unit
const TOP = 4350;      // over the units, with the kit FX
const CAP = 70;

type Pal = { a: number; b: number };
/** the boss's colours per move family (a = main, b = accent) */
const EL_PAL: Record<string, Pal> = {
  fire: { a: 0xff7a2a, b: 0xffd060 }, ice: { a: 0x9ae0ff, b: 0xe8f8ff }, wind: { a: 0xa8f0c8, b: 0xe8fff4 }, water: { a: 0x4aa8ff, b: 0xa8e0ff },
  lightning: { a: 0xffe060, b: 0xfffbd0 }, earth: { a: 0xc89a60, b: 0xf0d8a0 }, dark: { a: 0xa060ff, b: 0xe0c8ff }, nature: { a: 0x6adf4a, b: 0xd8ff90 },
};
function palOf(skill: string): Pal {
  // the owner's painted bosses (core/roster.ts, ids N<creature>_<slot>): the colours of their element
  const rn = /^N(\d\d)_/.exec(skill);
  if (rn) return EL_PAL[ENEMIES[`B_N${rn[1]}`]?.element ?? 'fire'];
  // enrage moves (core/data.ts ENRAGE_AT) that leave their boss's usual colours for their element
  if (skill === 'GF_ALPHA_MAUL') return { a: 0xff3048, b: 0xffb0a0 };
  if (skill === 'MD_STONE_BLIZZARD') return { a: 0x9ae0ff, b: 0xe8f8ff };
  if (skill === 'FA_JUDGEMENT') return { a: 0xbfe8ff, b: 0xffe8a0 };
  if (skill === 'TK_BRIAR_BLEED' || skill === 'GF_BLOOD_MOON') return { a: 0xff3048, b: 0xffb0a0 };
  if (skill.startsWith('TK_') || skill.startsWith('E_THORN')) return { a: 0x6adf4a, b: 0xd8ff90 };
  if (skill.startsWith('BW_')) return { a: 0x8cf070, b: 0x4a9a30 };
  if (skill.startsWith('IB_')) return { a: 0xd09a50, b: 0xffe0a0 };
  if (skill.startsWith('GF_')) return { a: 0x9ad8ff, b: 0xe8f6ff };
  if (skill.startsWith('GG_')) return { a: 0xf0e4c4, b: 0xb0a284 };
  if (skill.startsWith('BM_')) return { a: 0xff7a2a, b: 0xffd060 };
  if (skill === 'MT_SHADE_VEIL' || skill === 'MT_DREAD_HOWL' || skill === 'MT_ECLIPSE_LUNGE') return { a: 0xa070ff, b: 0xe0c8ff };
  if (skill.startsWith('MT_')) return { a: 0xdde6ff, b: 0x9ab0e0 };
  if (skill.startsWith('CF_')) return { a: 0xffc850, b: 0xc060ff };
  // legend bosses (floors 45-80)
  if (skill.startsWith('HK_')) return { a: 0x6aff9a, b: 0xd0ffe0 };   // spectral ghost-fire green
  if (skill.startsWith('MD_')) return { a: 0x8ae070, b: 0xe8e0a0 };   // jade venom, stone-gold
  if (skill.startsWith('DR_')) return { a: 0xc8dcf0, b: 0x6affc8 };   // pale steel, soul green
  if (skill.startsWith('BK_')) return { a: 0xece0c0, b: 0xa070ff };   // bone, necro violet
  if (skill.startsWith('VL_')) return { a: 0xff2a48, b: 0xffb0c0 };   // blood
  if (skill.startsWith('FA_')) return { a: 0xb070ff, b: 0xffe8a0 };   // ruin violet, fallen gold
  if (skill.startsWith('PX_')) return { a: 0xff8a2a, b: 0xffe060 };   // fire, sun
  if (skill.startsWith('BD_')) return { a: 0xa060ff, b: 0xff6a3a };   // shadow flame, ember
  return { a: 0xff4030, b: 0xffc0a0 };
}

// ------------------------------------------------------------------ pixel sprites (white, tinted at use)
// rows of characters: '#' = outline (mid grey: the tint darkens it), 'o' = body (white), '+' = light grey
const ART: Record<string, string[]> = {
  thorn: [
    '...#...', '...#...', '..#o#..', '..#o#..', '..#o#..', '.#o+o#.', '.#o+o#.', '.#oo+#.',
    '#oo+oo#', '#o+oo+#', '#oo+oo#', '#######'],
  rock: [
    '...####.....', '..#oooo##...', '.#oo++ooo#..', '#oo+oooo+o#.', '#o+oooooooo#', '#oooo++oo+o#',
    '#o+ooooooo#.', '.#oo+oo+o#..', '..##ooo##...', '....###.....'],
  chip: ['#o#', 'o+o', '#o#'],
  crescent: [
    '......####......', '....##oooo#.....', '...#ooo####.....', '..#oo##.........', '.#oo#...........', '.#o#............',
    '#oo#............', '#o#.............', '#o#.............', '#oo#............', '.#o#............', '.#oo#...........',
    '..#oo##.........', '...#ooo####.....', '....##oooo#.....', '......####......'],
  moon: [
    '....#####....', '..##ooooo##..', '.#ooo+oooo+#.', '.#o+oooooooo#', '#ooooo++oooo#', '#oo+oo++oo+o#', '#oooooooooo#.',
    '#o+ooo+oooo#.', '.#ooooooo+o#.', '.#oo+ooooo#..', '..##ooooo##..', '....#####....'],
  glyph: [
    '....#####....', '..##.....##..', '.#....#....#.', '.#...#o#...#.', '#...#ooo#...#', '#..#o#o#o#..#', '#.#o##o##o#.#',
    '#...##o##...#', '#.....o.....#', '.#...#o#...#.', '.#..#ooo#..#.', '..##.....##..', '....#####....'],
  flame: ['...#...', '..#o#..', '..#o#..', '.#o+o#.', '.#oo+#.', '#oo+oo#', '#o+oo+#', '#oo+oo#', '.#ooo#.', '..###..'],
  shield: [
    '############', '#oooooooooo#', '#o++oooo++o#', '#o+oooooo+o#', '#oooo##oooo#', '#oooo##oooo#', '#o+oooooo+o#',
    '.#ooooooooo#', '.#o+oooo+o#.', '..#oooooo#..', '...#oooo#...', '....#oo#....', '.....##.....'],
  chev: ['#.......#', '##.....##', '#o#...#o#', '.#o#.#o#.', '..#o#o#..', '...#o#...', '....#....'],
  rune: ['.#.#.', '#o#o#', '.#o#.', '#o#o#', '.#.#.'],
  bat: ['#.......#', '##.....##', '#o#.#.#o#', '#oo#o#oo#', '.#ooooo#.', '..#o+o#..', '...###...'],
  feather: ['....##', '...#o#', '..#o+#', '.#o+o#', '.#oo#.', '#o+#..', '#o#...', '##....'],
  spear: ['..#..', '.#o#.', '.#o#.', '#o+o#', '.#o#.', '.#o#.', '.#+#.', '.#o#.', '.#o#.', '.#+#.', '.#o#.', '..#..'],
};

const SHADE: Record<string, string> = { '#': '#8a8a8a', o: '#ffffff', '+': '#d4d4d4' };

/** every big boss's enrage move (core/data.ts, the phase at ENRAGE_AT): a red crown of rays over the boss through the wind-up */
export const ENRAGE_MOVES = new Set(['BW_WRATH_ROOTS', 'GF_ALPHA_MAUL', 'BM_HELLSTORM', 'CF_FORECLOSURE', 'MD_STONE_BLIZZARD', 'BK_OSSUARY', 'FA_JUDGEMENT', 'BD_SKYFALL',
  // the painted big bosses: the last move of each kit (core/roster.ts)
  ...Object.values(ROSTER_KITS).filter(k => k.length === 7).map(k => k[6])]);

export interface BossHost {
  pos(id: string): FxUnit | undefined;
}

type Tel = { unit: string; skill: string; target: string; dur: number; area?: AreaKind; radius?: number; targets?: string[]; hop?: boolean };

export class BossFx {
  private live = 0;
  private rocks: Phaser.GameObjects.Image[] = [];

  constructor(private scene: Phaser.Scene, private layer: Phaser.GameObjects.Layer, private host: BossHost) {
    BossFx.prepare(scene);
  }

  /** the pixel sprites, made once per game */
  static prepare(scene: Phaser.Scene) {
    for (const [k, rows] of Object.entries(ART)) {
      const key = `bfx_${k}`;
      if (scene.textures.exists(key)) continue;
      const w = Math.max(...rows.map(r => r.length)), h = rows.length;
      const tex = scene.textures.createCanvas(key, w, h);
      if (!tex) continue;
      const ctx = tex.getContext();
      rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) { const c = SHADE[r[x]]; if (c) { ctx.fillStyle = c; ctx.fillRect(x, y, 1, 1); } } });
      tex.refresh();
    }
  }

  private get tw() { return this.scene.tweens; }

  private after(ms: number, fn: () => void) {
    this.tw.addCounter({ from: 0, to: 1, duration: Math.max(1, ms), onComplete: fn });
  }

  private spr(key: string, x: number, y: number, tint: number, depth = TOP): Phaser.GameObjects.Image | undefined {
    if (this.live >= CAP) return undefined;
    this.live++;
    const im = this.scene.add.image(Math.round(x), Math.round(y), `bfx_${key}`).setTint(tint).setDepth(depth);
    im.once('destroy', () => { this.live--; });
    this.layer.add(im);
    return im;
  }

  private gfx(depth: number): Phaser.GameObjects.Graphics {
    const g = this.scene.add.graphics().setDepth(depth);
    this.layer.add(g);
    return g;
  }

  /** a crisp light piece (CrispTex: grey ramp, ADD blend + OVERLAY tint), `w` world px wide */
  private x(name: CrispName, x: number, y: number, w: number, tint: number, depth = TOP): Phaser.GameObjects.Image | undefined {
    if (this.live >= CAP) return undefined;
    this.live++;
    const s = crispScale(this.scene, name, w);
    const im = this.scene.add.image(Math.round(x), Math.round(y), crispKey(name)).setBlendMode(Phaser.BlendModes.ADD)
      .setScale(s).setTint(tint).setTintMode(Phaser.TintModes.OVERLAY).setDepth(depth);
    im.once('destroy', () => { this.live--; });
    this.layer.add(im);
    return im;
  }

  /** a crisp piece that grows (from -> to of its width) while it fades out; `sy` flattens it onto the floor */
  private xpop(name: CrispName, x: number, y: number, w: number, tint: number, dur = 360, o: { from?: number; sy?: number; spin?: number; depth?: number; delay?: number; rot?: number } = {}) {
    const im = this.x(name, x, y, w, tint, o.depth);
    if (!im) return;
    const s = im.scaleX, f = o.from ?? 0.35, sy = o.sy ?? 1;
    im.setScale(s * f, s * f * sy).setRotation(o.rot ?? 0).setAlpha(o.delay ? 0 : 1);
    const d = o.delay ?? 0;
    if (d) this.tw.add({ targets: im, alpha: 1, duration: 1, delay: d });
    this.tw.add({ targets: im, scaleX: s, scaleY: s * sy, rotation: (o.rot ?? 0) + (o.spin ?? 0), duration: dur, delay: d, ease: 'Cubic.easeOut' });
    this.tw.add({ targets: im, alpha: 0, delay: d + dur * 0.4, duration: dur * 0.6, onComplete: () => im.destroy() });
  }

  /** crisp flame tongues standing up out of the floor along an ellipse */
  private tongues(x: number, y: number, rx: number, ry: number, n: number, col: number, h = 26, delay = 0, hold = 260) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + 0.4;
      const px = x + Math.cos(a) * rx, py = y + Math.sin(a) * ry;
      const t = this.x('tongue', px, py, h / 2, col, py);
      if (!t) return;
      const s = t.scaleX;
      t.setOrigin(0.5, 1).setScale(s, 0).setAngle(Math.cos(a) * 12);
      this.tw.add({ targets: t, scaleY: s * (0.8 + ((i * 37) % 10) / 25), duration: 110, delay: delay + (i % 4) * 35, ease: 'Back.easeOut' });
      this.tw.add({ targets: t, scaleY: 0, alpha: 0, duration: 220, delay: delay + hold + (i % 4) * 35, onComplete: () => t.destroy() });
    }
  }

  /** a light column dropping onto a point (crisp pillar, base on the floor) */
  private pillar(x: number, y: number, col: number, w = 22, h = 120, delay = 0) {
    const p = this.x('pillar', x, y + 2, w, col, y + 2);
    if (!p) return;
    const s = p.scaleX, sy = crispScale(this.scene, 'pillar', 48) * h / 256; // design 48 x 256: height set on its own
    p.setOrigin(0.5, 1).setScale(s * 0.3, sy).setAlpha(0);
    this.tw.add({ targets: p, alpha: 1, scaleX: s, duration: 90, delay, ease: 'Quad.easeOut' });
    this.tw.add({ targets: p, alpha: 0, scaleX: s * 0.2, duration: 260, delay: delay + 200, onComplete: () => p.destroy() });
    this.xpop('ring', x, y, w * 2.6, col, 320, { sy: 0.4, depth: FLOOR + 1, delay: delay + 60 });
  }

  /** a crisp piece flying from a to b, then a small burst where it lands */
  private fly(name: CrispName | 'bat' | 'feather', ax: number, ay: number, bx: number, by: number, col: number, w: number, dur: number, delay = 0, land?: () => void) {
    const im = name === 'bat' || name === 'feather' ? this.spr(name, ax, ay, col) : this.x(name, ax, ay, w, col);
    if (!im) return;
    if (name === 'bat' || name === 'feather') im.setScale(w);
    im.setAlpha(0).setFlipX(bx < ax);
    if (name === 'tongue') im.setFlipX(false).setRotation(Math.atan2(by - ay, bx - ax) - Math.PI / 2); // tip trails the flight
    this.tw.add({ targets: im, alpha: 1, duration: 60, delay });
    this.tw.add({ targets: im, x: bx, y: by, duration: dur, delay, ease: 'Quad.easeIn', onComplete: () => { im.destroy(); land?.(); } });
  }

  /** a thin straight line of light from a to b that flashes and fades (a gaze, a beam) */
  private line(ax: number, ay: number, bx: number, by: number, col: number, dur = 300, width = 2) {
    const g = this.gfx(TOP);
    g.lineStyle(width + 2, col, 0.55).lineBetween(ax, ay, bx, by);
    g.lineStyle(width, 0xffffff, 0.9).lineBetween(ax, ay, bx, by);
    this.tw.add({ targets: g, alpha: 0, duration: dur, delay: dur * 0.3, onComplete: () => g.destroy() });
  }

  // ------------------------------------------------------------------ primitives
  /** dashed ellipse outline (thin vector line) */
  private dashed(g: Phaser.GameObjects.Graphics, cx: number, cy: number, rx: number, ry: number, col: number, alpha: number, dash = 7, phase = 0) {
    const per = Math.PI * (3 * (rx + ry) - Math.sqrt((3 * rx + ry) * (rx + 3 * ry)));
    const n = Math.max(12, Math.round(per / dash));
    g.lineStyle(1, col, alpha);
    for (let i = phase; i < n; i += 2) {
      const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2;
      g.lineBetween(cx + Math.cos(a0) * rx, cy + Math.sin(a0) * ry, cx + Math.cos(a1) * rx, cy + Math.sin(a1) * ry);
    }
  }

  /** a thin shock ring that races outward and fades */
  ring(x: number, y: number, rx: number, ry: number, col: number, dur = 380, from = 0.25, depth = FLOOR + 1) {
    const g = this.gfx(depth);
    this.tw.addCounter({
      from, to: 1, duration: dur, ease: 'Cubic.easeOut',
      onUpdate: tw => {
        const k = tw.getValue() ?? 1;
        g.clear();
        g.lineStyle(2, col, 1 - (k - from) / (1 - from) * 0.85);
        g.strokeEllipse(x, y, rx * 2 * k, ry * 2 * k);
        g.lineStyle(1, 0xffffff, 0.6 * (1 - k));
        g.strokeEllipse(x, y, rx * 2 * k - 4, ry * 2 * k - 2);
      },
      onComplete: () => g.destroy(),
    });
  }

  /** spikes / flames / glyphs popping up out of the floor along an ellipse */
  private sprout(key: string, x: number, y: number, rx: number, ry: number, n: number, col: number, delay = 0, hold = 260, scale = 1) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + 0.3;
      const px = x + Math.cos(a) * rx * (0.85 + ((i * 37) % 10) / 60), py = y + Math.sin(a) * ry * (0.85 + ((i * 53) % 10) / 60);
      const s = this.spr(key, px, py, col, py);
      if (!s) return;
      s.setOrigin(0.5, 1).setScale(scale, 0);
      this.tw.add({ targets: s, scaleY: scale, duration: 90, delay: delay + (i % 4) * 30, ease: 'Back.easeOut' });
      this.tw.add({ targets: s, scaleY: 0, alpha: 0, duration: 200, delay: delay + hold + (i % 4) * 30, onComplete: () => s.destroy() });
    }
  }

  /** pixel chips thrown up and falling back */
  private chips(x: number, y: number, col: number, n = 6, key = 'chip') {
    for (let i = 0; i < n; i++) {
      const s = this.spr(key, x, y - 4, col);
      if (!s) return;
      const dx = (i - (n - 1) / 2) * 7 + ((i * 13) % 5) - 2, up = 14 + ((i * 29) % 12);
      this.tw.add({ targets: s, x: x + dx, duration: 420, ease: 'Linear' });
      this.tw.add({ targets: s, y: y - 4 - up, duration: 180, ease: 'Quad.easeOut', yoyo: true, onComplete: () => s.destroy() });
      this.tw.add({ targets: s, angle: (i % 2 ? 1 : -1) * 180, duration: 420 });
    }
  }

  /** a crescent arc slashed across a point */
  private crescent(x: number, y: number, col: number, face: number, scale = 1.4, rot = 0, dur = 260) {
    const s = this.spr('crescent', x, y, col);
    if (!s) return;
    s.setScale(scale * 0.6).setFlipX(face < 0).setAngle(rot - face * 40).setAlpha(1);
    this.tw.add({ targets: s, scale, angle: rot + face * 30, duration: dur * 0.5, ease: 'Cubic.easeOut' });
    this.tw.add({ targets: s, alpha: 0, duration: dur * 0.5, delay: dur * 0.5, onComplete: () => s.destroy() });
  }

  /** arcs rolling out from a howling / roaring mouth */
  private waves(x: number, y: number, face: number, col: number, n = 3, reach = 90) {
    for (let i = 0; i < n; i++) {
      const s = this.spr('crescent', x, y, col);
      if (!s) return;
      s.setFlipX(face < 0).setScale(0.6, 0.9).setAlpha(0);
      this.tw.add({ targets: s, x: x + face * reach, scaleX: 1.2, scaleY: 2.2, alpha: { from: 1, to: 0 }, duration: 520, delay: i * 120, ease: 'Quad.easeOut', onComplete: () => s.destroy() });
    }
  }

  // ------------------------------------------------------------------ telegraphs
  /** floor marker (and per-move wind-up touches) for a boss's telegraph */
  telegraph(e: Tel) {
    const b = this.host.pos(e.unit);
    if (!b) return;
    const p = palOf(e.skill);
    const ms = e.dur * 1000;
    if (e.hop) {
      const t = this.host.pos(e.target);
      if (t) this.hopMark(t, p.a, ms);
      return;
    }
    if (e.area) {
      const ts = (e.targets ?? []).map(id => this.host.pos(id)).filter((x): x is FxUnit => !!x);
      if (e.area === 'around') this.marker(b.x, b.y, (e.radius ?? 95) + 10, ((e.radius ?? 95) + 10) / 1.6, p, ms, true);
      else if (ts.length) {
        const xs = ts.map(t => t.x), ys = ts.map(t => t.y);
        const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
        const pad = e.area === 'all' ? 30 : 24;
        this.marker((x0 + x1) / 2, (y0 + y1) / 2 - 2, Math.max(44, (x1 - x0) / 2 + pad), Math.max(20, (y1 - y0) / 2 + pad * 0.7), p, ms, e.area === 'all');
      }
      if (e.skill === 'GG_ROCK_FALL') for (const t of ts) this.shadow(t.x, t.y, ms);
      // meteors: a burning rock over every knight, its shadow growing until it lands
      if (e.skill === 'BM_HELLSTORM') for (const t of ts) this.shadow(t.x, t.y, ms, 0xff7a2a);
    }
    // a moon rises over the lunar moves, a contract seal turns over the fiend
    if (e.skill === 'GF_BLOOD_MOON' || e.skill === 'MT_ECLIPSE' || e.skill === 'MT_MOON_STUN') this.moon(b, p.a, ms, e.skill === 'MT_ECLIPSE');
    if (e.skill === 'CF_DEBT' || e.skill === 'CF_FINAL_CLAUSE' || e.skill === 'CF_FORECLOSURE') this.seal(b, p, ms);
    if (ENRAGE_MOVES.has(e.skill)) {
      // the enrage move: a red crown of rays swells over the boss; lightning marks its first target
      this.charge('rays', b.x, b.y - (b.boss ? 96 : 60), 0xff3a2a, ms, 80);
      if (e.skill === 'MD_STONE_BLIZZARD') this.charge('spark', b.x + b.face * 8, b.y - (b.boss ? 74 : 46), p.a, ms, 40);
      if (e.skill === 'FA_JUDGEMENT') { const t = this.host.pos(e.target); if (t) this.hopMark(t, p.a, ms); }
      if (e.skill === 'BD_SKYFALL' || e.skill === 'BW_WRATH_ROOTS' || e.skill === 'BK_OSSUARY' || e.skill === 'GF_ALPHA_MAUL')
        this.charge('sigil_c', b.x, b.y, p.a, ms, 2 * ((e.radius ?? 120) + 10), 1 / 1.6, FLOOR + 0.5);
    }
    // legend bosses: a wind-up piece on the boss that grows over the wind-up (the floor marker is the timer)
    const head = b.y - (b.boss ? 74 : 46);
    if (e.skill === 'MD_PETRIFY_GAZE' || e.skill === 'MD_GORGON_GLARE') this.charge('spark', b.x + b.face * 8, head, p.b, ms, e.skill === 'MD_GORGON_GLARE' ? 44 : 30);
    if (e.skill === 'BD_CATACLYSM' || e.skill === 'PX_SUPERNOVA' || e.skill === 'FA_HEAVEN_FALL' || e.skill === 'HK_NIGHT_RIDE')
      this.charge('rays', b.x, head - 16, p.a, ms, 70);
    if (e.skill === 'BD_SHADOW_BREATH' || e.skill === 'BD_SHADOW_BREATH_BACK') this.charge('spark', b.x + b.face * 34, b.y - 58, p.a, ms, 26);
    if (e.skill === 'BK_RAISE_DEAD' || e.skill === 'BK_BONE_THRONE' || e.skill === 'BK_REASSEMBLE' || e.skill === 'VL_BLOOD_FEAST')
      this.charge('sigil_c', b.x, b.y, p.b, ms, 110, 0.4, FLOOR + 0.5);
  }

  /** a crisp piece swelling and turning on the boss for the length of the wind-up */
  private charge(name: CrispName, x: number, y: number, col: number, ms: number, w: number, sy = 1, depth = TOP) {
    const im = this.x(name, x, y, w, col, depth);
    if (!im) return;
    const s = im.scaleX;
    im.setScale(s * 0.2, s * 0.2 * sy).setAlpha(0.6);
    this.tw.add({ targets: im, scaleX: s, scaleY: s * sy, alpha: 1, rotation: name === 'spark' ? 0 : 1.2, duration: ms, ease: 'Sine.easeIn' });
    this.after(ms + 40, () => this.tw.add({ targets: im, alpha: 0, scaleX: s * 1.3, scaleY: s * 1.3 * sy, duration: 200, onComplete: () => im.destroy() }));
  }

  private marker(x: number, y: number, rx: number, ry: number, p: Pal, ms: number, double: boolean) {
    const g = this.gfx(FLOOR);
    this.dashed(g, x, y, rx, ry, p.a, 0.95);
    if (double) this.dashed(g, x, y, rx - 5, ry - 3, p.b, 0.6, 4, 1);
    // runes stamped on the rim
    const runes: Phaser.GameObjects.Image[] = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
      const r = this.spr('rune', x + Math.cos(a) * rx, y + Math.sin(a) * ry, p.b, FLOOR + 0.5);
      if (r) runes.push(r);
    }
    // the fill grows from the centre: when it reaches the rim, the move lands
    const fill = this.gfx(FLOOR - 0.5);
    fill.fillStyle(p.a, 0.2).fillEllipse(0, 0, rx * 2, ry * 2).setPosition(x, y).setScale(0.05);
    this.tw.add({ targets: fill, scale: 1, duration: ms, ease: 'Linear' });
    this.tw.add({ targets: g, alpha: 0.45, duration: 220, yoyo: true, repeat: -1 });
    this.after(ms + 60, () => {
      this.tw.killTweensOf(g);
      this.tw.add({ targets: [g, fill, ...runes], alpha: 0, duration: 160, onComplete: () => { g.destroy(); fill.destroy(); for (const r of runes) r.destroy(); } });
    });
  }

  private hopMark(t: FxUnit, col: number, ms: number) {
    const top = t.y - (t.boss ? 90 : 58);
    const c = this.spr('chev', t.x, top - 8, col);
    if (c) {
      c.setAlpha(0);
      this.tw.add({ targets: c, y: top, alpha: 1, duration: 120 });
      this.tw.add({ targets: c, alpha: 0, duration: 120, delay: Math.max(150, ms - 60), onComplete: () => c.destroy() });
    }
    const g = this.gfx(FLOOR);
    this.dashed(g, t.x, t.y, 20, 9, col, 0.95, 5);
    this.after(ms, () => g.destroy());
  }

  /** a rock's shadow darkening and growing on the floor until the rock lands */
  private shadow(x: number, y: number, ms: number, rock = 0xb8b0a0) {
    const g = this.gfx(FLOOR);
    g.fillStyle(0x0d0a12, 0.55).fillEllipse(0, 0, 30, 11).setPosition(x, y).setScale(0.2).setAlpha(0.3);
    this.tw.add({ targets: g, scale: 1, alpha: 1, duration: ms, ease: 'Quad.easeIn', onComplete: () => this.tw.add({ targets: g, alpha: 0, duration: 260, onComplete: () => g.destroy() }) });
    // the rock itself falls in the last moments and lands with the move
    const fall = Math.min(260, ms * 0.3);
    this.after(ms - fall, () => {
      const r = this.spr('rock', x, y - 150, rock, y + 1);
      if (!r) return;
      r.setScale(1.6).setOrigin(0.5, 1).setAngle((x * 7) % 40 - 20).setData('gy', y + 2);
      this.rocks.push(r);
      this.tw.add({ targets: r, y: y + 2, angle: r.angle + 30, duration: fall, ease: 'Quad.easeIn' });
      r.once('destroy', () => { const i = this.rocks.indexOf(r); if (i >= 0) this.rocks.splice(i, 1); });
      this.tw.add({ targets: r, alpha: 0, duration: 260, delay: fall + 420, onComplete: () => r.destroy() });
    });
  }

  /** rocks still in the air when the move lands drop the rest of the way at once */
  private landRocks() {
    for (const r of this.rocks) {
      const gy = r.getData('gy') as number;
      if (r.y >= gy - 1) continue;
      this.tw.killTweensOf(r);
      this.tw.add({ targets: r, y: gy, duration: 50, ease: 'Quad.easeIn' });
      this.tw.add({ targets: r, alpha: 0, duration: 260, delay: 500, onComplete: () => r.destroy() });
    }
  }

  private moon(b: FxUnit, col: number, ms: number, eclipse: boolean) {
    const y = b.y - (b.boss ? 104 : 70);
    const m = this.spr('moon', b.x, y + 10, col);
    if (!m) return;
    m.setScale(1.5).setAlpha(0);
    this.tw.add({ targets: m, y, alpha: 1, duration: Math.min(400, ms * 0.4), ease: 'Quad.easeOut' });
    let sh: Phaser.GameObjects.Image | undefined;
    if (eclipse) {
      // the shadow slides over the moon as the wind-up runs out
      sh = this.spr('moon', b.x - 22, y, 0x1a1430);
      if (sh) { sh.setScale(1.5).setAlpha(0); this.tw.add({ targets: sh, x: b.x + 2, alpha: 1, duration: ms, ease: 'Sine.easeIn' }); }
    }
    this.after(ms + 80, () => this.tw.add({ targets: [m, ...(sh ? [sh] : [])], alpha: 0, y: y - 6, duration: 260, onComplete: () => { m.destroy(); sh?.destroy(); } }));
  }

  private seal(b: FxUnit, p: Pal, ms: number) {
    const n = 6, rx = 34, ry = 14, y = b.y - 2;
    const gs: Phaser.GameObjects.Image[] = [];
    for (let i = 0; i < n; i++) {
      const s = this.spr('glyph', b.x, y, i % 2 ? p.b : p.a, FLOOR + 0.6);
      if (s) gs.push(s);
    }
    this.tw.addCounter({
      from: 0, to: 1, duration: ms,
      onUpdate: tw => {
        const k = tw.getValue() ?? 0;
        gs.forEach((s, i) => {
          const a = (i / n) * Math.PI * 2 + k * Math.PI * 1.5;
          s.setPosition(Math.round(b.x + Math.cos(a) * rx * (0.6 + 0.4 * k)), Math.round(y + Math.sin(a) * ry * (0.6 + 0.4 * k)));
        });
      },
      onComplete: () => { for (const s of gs) this.tw.add({ targets: s, alpha: 0, y: s.y - 12, duration: 240, onComplete: () => s.destroy() }); },
    });
  }

  // ------------------------------------------------------------------ impacts
  /** the move's own impact; false when this move has no boss-kit look (the scene's default plays) */
  strike(skill: string, c: FxUnit, ts: FxUnit[]): boolean {
    const p = palOf(skill);
    const mid = (t: FxUnit) => t.y - (t.boss ? 34 : 22);
    switch (skill) {
      case 'TK_THORN_RING': case 'BW_GRASP': {
        const r = skill === 'TK_THORN_RING' ? 90 : 100;
        this.ring(c.x, c.y, r + 10, (r + 10) / 1.6, p.a);
        this.sprout('thorn', c.x, c.y, r * 0.8, r * 0.8 / 1.6, 12, p.a, 0, 320, skill === 'BW_GRASP' ? 2.2 : 1.9);
        for (const t of ts) this.sprout('thorn', t.x, t.y, 10, 5, 3, p.b, 60, 260, 1.6);
        return true;
      }
      case 'TK_RUSTED_GUARD': {
        const s = this.spr('shield', c.x + c.face * 16, mid(c), 0xc07a40);
        if (s) {
          s.setScale(0.5).setFlipX(c.face < 0);
          this.tw.add({ targets: s, scale: 2, duration: 160, ease: 'Back.easeOut' });
          this.tw.add({ targets: s, alpha: 0, duration: 300, delay: 700, onComplete: () => s.destroy() });
        }
        this.ring(c.x, c.y, 30, 12, 0xc07a40, 300);
        return true;
      }
      case 'TK_BRIAR_BLEED':
        for (const t of ts) { this.sprout('thorn', t.x, t.y, 16, 7, 5, p.a, 0, 300, 1.8); this.crescent(t.x, mid(t), p.b, c.face, 1.2, 90); }
        return true;
      case 'IB_STOMP':
        this.ring(c.x, c.y, 115, 72, p.a, 420);
        this.ring(c.x, c.y, 80, 50, p.b, 300, 0.4);
        this.chips(c.x + c.face * 30, c.y, 0x8a6a4a, 8, 'chip');
        this.chips(c.x - c.face * 10, c.y, 0x6a5040, 4, 'rock');
        return true;
      case 'IB_DOUBLE_CHARGE':
        for (const t of ts) { this.ring(t.x, t.y, 34, 14, p.a, 300); this.chips(t.x, t.y, 0x8a6a4a, 5); }
        return true;
      case 'GF_TERROR_HOWL': case 'MT_DREAD_HOWL':
        this.waves(c.x + c.face * 30, c.y - (c.boss ? 64 : 40), c.face, p.a, 4, 140);
        for (const t of ts) this.ring(t.x, t.y, 16, 7, p.a, 300, 0.4);
        return true;
      case 'MT_MOON_STUN':
        this.waves(c.x + c.face * 26, c.y - 50, c.face, p.a, 3, 80);
        this.ring(c.x, c.y, 105, 66, p.a, 380);
        return true;
      case 'GF_BLOOD_MOON': case 'MT_ECLIPSE_LUNGE': case 'MT_SHADE_VEIL':
        for (const t of ts) {
          this.crescent(t.x, mid(t), p.a, c.face, 1.6, 0);
          this.crescent(t.x, mid(t) + 4, p.b, c.face, 1.1, 30, 220);
        }
        return true;
      case 'MT_CRESCENT': case 'MT_ECLIPSE':
        for (const t of ts) this.crescent(t.x, mid(t), p.a, c.face, 1.8, -10, 300);
        if (ts.length) this.ring((ts[0].x + ts[ts.length - 1].x) / 2, ts[0].y, 40, 14, p.b, 300);
        return true;
      case 'GG_ROCK_FALL':
        // the rocks were dropped by the telegraph (shadow) and land now
        this.landRocks();
        for (const t of ts) { this.ring(t.x, t.y, 30, 11, p.b, 280, 0.3); this.chips(t.x, t.y, 0x9a9282, 5); }
        return true;
      case 'BM_INFERNAL_ROAR':
        this.waves(c.x + c.face * 30, c.y - 70, c.face, p.b, 2, 70);
        this.ring(c.x, c.y, 115, 72, p.a, 420);
        this.sprout('flame', c.x, c.y, 80, 50, 12, p.a, 0, 320, 1.4);
        this.sprout('flame', c.x, c.y, 50, 32, 8, p.b, 80, 260, 1.1);
        return true;
      case 'CF_DEBT':
        this.ring(c.x, c.y, 110, 69, p.a, 400);
        for (const t of ts) {
          const g = this.spr('glyph', c.x, c.y - 40, p.b);
          if (!g) continue;
          g.setScale(1.2);
          this.tw.add({ targets: g, x: t.x, y: mid(t), duration: 200, ease: 'Quad.easeIn', onComplete: () => {
            this.ring(t.x, t.y, 18, 8, p.a, 260, 0.4);
            this.tw.add({ targets: g, alpha: 0, scale: 2, duration: 200, onComplete: () => g.destroy() });
          } });
        }
        return true;
      // ---------------------------------------------------------------- legend bosses
      case 'HK_REAPING_CLEAVE': case 'DR_SCYTHE_SWEEP': case 'BK_BONE_CLEAVE': case 'FA_RUIN_BLADE': case 'BD_CLAW_REND':
        for (const t of ts) {
          this.xpop('crescent', t.x, mid(t), 54, p.a, 300, { rot: c.face * 0.5, spin: -c.face * 0.6, from: 0.6 });
          if (skill === 'BD_CLAW_REND') { this.xpop('crescent', t.x - 6, mid(t) - 8, 44, p.b, 260, { rot: c.face * 0.7, spin: -c.face * 0.5, delay: 60 }); this.xpop('crescent', t.x + 6, mid(t) + 8, 44, p.a, 260, { rot: c.face * 0.3, spin: -c.face * 0.5, delay: 120 }); }
          if (skill === 'BK_BONE_CLEAVE') this.chips(t.x, t.y, 0xece0c0, 5);
        }
        if (skill === 'DR_SCYTHE_SWEEP' && ts.length) this.ring((ts[0].x + ts[ts.length - 1].x) / 2, ts[0].y, 50, 16, p.b, 300);
        return true;
      case 'HK_WAILING_HEAD': case 'DR_DEATH_KNELL':
        this.waves(c.x + c.face * 30, c.y - (c.boss ? 70 : 44), c.face, p.a, 4, 150);
        for (const t of ts) { this.xpop('ring', t.x, t.y, 40, p.a, 340, { sy: 0.4, depth: FLOOR + 1 }); this.xpop('spark', t.x, mid(t) - 10, 20, p.b, 260); }
        return true;
      case 'HK_SPECTRAL_CHARGE': case 'PX_FLAME_DIVE': case 'VL_BLOOD_FANG':
        for (const t of ts) {
          this.xpop('shock', t.x, t.y, 70, p.a, 360, { sy: 0.42, depth: FLOOR + 1 });
          this.xpop('spark', t.x, mid(t), 34, p.b, 240);
          if (skill === 'PX_FLAME_DIVE') this.tongues(t.x, t.y, 22, 9, 7, p.a, 26);
          if (skill === 'VL_BLOOD_FANG') { this.xpop('crescent', t.x, mid(t), 40, p.a, 240, { rot: 0.8, spin: -0.5 }); this.drain(t, c, p.a, 4); }
          if (skill === 'HK_SPECTRAL_CHARGE') this.xpop('crescent', t.x, mid(t), 60, p.b, 300, { rot: c.face * 0.4, spin: -c.face * 0.7 });
        }
        return true;
      case 'HK_HELLFIRE_RING': case 'PX_SOLAR_FLARE': case 'VL_CRIMSON_NOVA': case 'FA_HALO_OF_RUIN': case 'MD_COIL_LASH': case 'DR_GRAVE_GRASP': case 'BK_GRAVE_QUAKE': case 'BD_TAIL_SLAM':
      case 'BW_MIREQUAKE': case 'GF_GALE_SLAM': case 'BM_MAGMA_SLAM': case 'MD_FROST_COIL': case 'FA_THUNDER_PILLAR': case 'BD_BLACKFIRE_NOVA': case 'E_CHIEF_SLAM': case 'MS_QUAKE_STOMP': {
        const r = skill === 'BD_TAIL_SLAM' ? 115 : skill === 'DR_GRAVE_GRASP' || skill === 'BK_GRAVE_QUAKE' || skill === 'FA_HALO_OF_RUIN' ? 105 : 100;
        this.ring(c.x, c.y, r + 10, (r + 10) / 1.6, p.a, 420);
        this.xpop('shock', c.x, c.y, (r + 10) * 2, p.a, 420, { sy: 1 / 1.6, depth: FLOOR + 1, from: 0.2 });
        if (skill === 'HK_HELLFIRE_RING') this.tongues(c.x, c.y, r * 0.8, r * 0.8 / 1.6, 14, p.a, 34);
        if (skill === 'PX_SOLAR_FLARE') this.xpop('rays', c.x, c.y - 50, 150, p.b, 420, { spin: 0.4 });
        if (skill === 'FA_HALO_OF_RUIN') { this.xpop('ring', c.x, c.y - 96, 60, p.b, 420, { sy: 0.35 }); this.xpop('rays', c.x, c.y - 50, 130, p.a, 400, { spin: -0.3 }); }
        if (skill === 'VL_CRIMSON_NOVA') for (const t of ts) this.drain(t, c, p.a, 3);
        if (skill === 'MD_COIL_LASH') this.xpop('crescent', c.x, c.y - 10, 150, p.a, 340, { sy: 0.5, spin: c.face * 2.4 });
        if (skill === 'DR_GRAVE_GRASP') for (const t of ts) this.sprout('spear', t.x, t.y, 12, 5, 3, p.a, 0, 300, 1.6);
        if (skill === 'BK_GRAVE_QUAKE' || skill === 'BD_TAIL_SLAM' || skill === 'BW_MIREQUAKE' || skill === 'BM_MAGMA_SLAM' || skill === 'E_CHIEF_SLAM' || skill === 'MS_QUAKE_STOMP') { this.xpop('crack', c.x, c.y, 170, p.b, 520, { sy: 0.4, depth: FLOOR + 0.8, from: 0.5 }); this.chips(c.x + c.face * 30, c.y, 0x8a7a6a, 8, 'chip'); }
        for (const t of ts) this.xpop('ring', t.x, t.y, 34, p.b, 300, { sy: 0.4, depth: FLOOR + 1 });
        return true;
      }
      case 'HK_NIGHT_RIDE': case 'PX_SUPERNOVA': case 'PX_REBIRTH': case 'BD_CATACLYSM': case 'FA_HEAVEN_FALL':
        this.xpop('shock', c.x, c.y, 300, p.a, 520, { sy: 0.45, depth: FLOOR + 1, from: 0.1 });
        this.xpop('rays', c.x, c.y - 60, 170, p.b, 460, { spin: 0.5 });
        for (const [i, t] of ts.entries()) {
          if (skill === 'FA_HEAVEN_FALL' || skill === 'BD_CATACLYSM') this.pillar(t.x, t.y, skill === 'BD_CATACLYSM' ? p.a : p.b, 20, 140, i * 50);
          if (skill === 'PX_SUPERNOVA' || skill === 'PX_REBIRTH' || skill === 'BD_CATACLYSM') this.tongues(t.x, t.y, 18, 7, 6, skill === 'BD_CATACLYSM' ? p.b : p.a, 24, 80 + i * 40);
          if (skill === 'HK_NIGHT_RIDE') { this.xpop('ring', t.x, t.y, 40, p.a, 340, { sy: 0.4, depth: FLOOR + 1, delay: i * 40 }); this.xpop('spark', t.x, mid(t) - 10, 22, p.b, 260, { delay: i * 40 }); }
        }
        if (skill === 'PX_REBIRTH') this.pillar(c.x, c.y, p.b, 40, 200);
        return true;
      case 'MD_SERPENT_BITE':
        for (const t of ts) { this.xpop('spark', t.x, mid(t), 34, p.a, 240); this.xpop('crescent', t.x, mid(t) - 6, 30, p.b, 220, { rot: 3.14, from: 0.7 }); this.xpop('crescent', t.x, mid(t) + 6, 30, p.b, 220, { from: 0.7 }); }
        return true;
      case 'MD_VENOM_SPIT': case 'FA_BLACK_PILLARS': case 'PX_FIRE_RAIN': case 'BK_BONE_SPEAR': case 'BD_SHADOW_BREATH': case 'BD_SHADOW_BREATH_BACK':
        for (const [i, t] of ts.entries()) {
          if (skill === 'MD_VENOM_SPIT') this.fly('orb', c.x + c.face * 20, c.y - 60, t.x, mid(t), p.a, 12, 220, i * 50, () => { this.xpop('ring', t.x, t.y, 34, p.a, 300, { sy: 0.4, depth: FLOOR + 1 }); this.xpop('spark', t.x, mid(t), 22, p.b, 220); });
          if (skill === 'FA_BLACK_PILLARS') this.pillar(t.x, t.y, p.a, 24, 150, i * 70);
          if (skill === 'PX_FIRE_RAIN') { this.fly('tongue', t.x + 18, t.y - 150, t.x, t.y - 6, p.a, 14, 220, i * 60, () => this.tongues(t.x, t.y, 16, 6, 5, p.a, 22)); }
          if (skill === 'BK_BONE_SPEAR') this.sprout('spear', t.x, t.y, 14, 6, 4, p.a, i * 40, 320, 2);
          if (skill === 'BD_SHADOW_BREATH' || skill === 'BD_SHADOW_BREATH_BACK') {
            for (let k = 0; k < 4; k++) this.fly('tongue', c.x + c.face * 40, c.y - 56, t.x, mid(t), k % 2 ? p.b : p.a, 16, 200, k * 45 + i * 20);
            this.tongues(t.x, t.y, 18, 7, 5, p.a, 24, 200);
          }
        }
        return true;
      case 'MD_PETRIFY_GAZE': case 'MD_GORGON_GLARE': {
        const ex = c.x + c.face * 8, ey = c.y - (c.boss ? 74 : 46);
        this.xpop('rays', ex, ey, 90, p.b, 360, { spin: 0.3 });
        for (const t of ts) {
          this.line(ex, ey, t.x, mid(t), 0xd8d8e0, 300);
          this.xpop('crack', t.x, t.y, 60, 0xc8c8d8, 520, { sy: 0.45, depth: FLOOR + 0.8, from: 0.6 });
          this.xpop('ring', t.x, mid(t), 30, 0xd8d8e0, 300);
        }
        return true;
      }
      case 'PX_WING_BLAZE': case 'BD_WING_GUST':
        this.waves(c.x + c.face * 30, c.y - 60, c.face, p.a, 4, 150);
        for (const t of ts) { this.xpop('crescent', t.x, mid(t), 46, p.b, 280, { rot: c.face * 1.5, from: 0.6 }); if (skill === 'PX_WING_BLAZE') this.tongues(t.x, t.y, 14, 6, 4, p.a, 20, 60); else this.chips(t.x, t.y, 0x8a7a6a, 3); }
        return true;
      case 'DR_SOUL_HARVEST': case 'DR_FINAL_REAPING': case 'VL_BLOOD_FEAST':
        for (const t of ts) {
          this.xpop('crescent', t.x, mid(t), 58, p.a, 300, { rot: c.face * 0.6, spin: -c.face * 0.8, from: 0.6 });
          this.drain(t, c, p.b, 4);
        }
        return true;
      case 'BK_RAISE_DEAD': case 'BK_BONE_THRONE':
        this.xpop('sigil_c', c.x, c.y, 150, p.b, 700, { sy: 0.4, depth: FLOOR + 0.5, from: 0.6, spin: 1 });
        for (let i = 0; i < 3; i++) this.pillar(c.x + (i - 1) * 40, c.y + (i % 2 ? 10 : -6), p.b, 14, 70, i * 60);
        return true;
      case 'BK_REASSEMBLE': case 'VL_MIST_FORM': case 'BD_ENRAGE':
        this.xpop('ring', c.x, c.y, 120, p.a, 460, { sy: 0.4, depth: FLOOR + 1 });
        this.xpop(skill === 'BD_ENRAGE' ? 'rays' : 'shock', c.x, c.y - 50, 110, p.b, 420, { spin: 0.4 });
        return true;
      // ---------------------------------------------------------------- enrage moves (below 30% HP)
      case 'BW_WRATH_ROOTS': case 'GF_ALPHA_MAUL': case 'BK_OSSUARY': case 'BD_SKYFALL': {
        const r = skill === 'BD_SKYFALL' ? 130 : skill === 'GF_ALPHA_MAUL' ? 120 : 125;
        this.ring(c.x, c.y, r + 10, (r + 10) / 1.6, p.a, 460);
        this.ring(c.x, c.y, r * 0.7, r * 0.7 / 1.6, p.b, 340, 0.4);
        this.xpop('shock', c.x, c.y, (r + 10) * 2, p.a, 460, { sy: 1 / 1.6, depth: FLOOR + 1, from: 0.2 });
        this.xpop('crack', c.x, c.y, r * 1.6, p.b, 560, { sy: 0.4, depth: FLOOR + 0.8, from: 0.5 });
        if (skill === 'BW_WRATH_ROOTS') { this.sprout('thorn', c.x, c.y, r * 0.85, r * 0.85 / 1.6, 16, p.a, 0, 380, 2.6); this.sprout('thorn', c.x, c.y, r * 0.5, r * 0.5 / 1.6, 10, p.b, 80, 320, 2); }
        if (skill === 'BK_OSSUARY') { this.sprout('spear', c.x, c.y, r * 0.85, r * 0.85 / 1.6, 14, p.a, 0, 380, 2.2); this.xpop('sigil_c', c.x, c.y, r * 2, p.b, 600, { sy: 0.4, depth: FLOOR + 0.5, from: 0.6, spin: 1 }); }
        if (skill === 'BD_SKYFALL') { this.tongues(c.x, c.y, r * 0.8, r * 0.8 / 1.6, 16, p.b, 36); this.xpop('rays', c.x, c.y - 60, 180, p.a, 460, { spin: 0.5 }); }
        if (skill === 'GF_ALPHA_MAUL') this.waves(c.x + c.face * 30, c.y - 64, c.face, p.a, 3, 120);
        this.chips(c.x + c.face * 30, c.y, 0x8a7a6a, 8, 'chip');
        this.chips(c.x - c.face * 20, c.y, 0x6a5a4a, 4, 'rock');
        for (const t of ts) {
          this.xpop('ring', t.x, t.y, 36, p.b, 320, { sy: 0.4, depth: FLOOR + 1 });
          if (skill === 'BW_WRATH_ROOTS') this.sprout('thorn', t.x, t.y, 12, 5, 3, p.b, 60, 300, 1.8);
          if (skill === 'BK_OSSUARY') this.sprout('spear', t.x, t.y, 12, 5, 3, p.a, 40, 320, 1.8);
          if (skill === 'GF_ALPHA_MAUL') this.crescent(t.x, mid(t), p.a, c.face, 1.6, 0);
        }
        return true;
      }
      case 'BM_HELLSTORM':
        // the meteors were dropped by the telegraph (shadows) and land now
        this.landRocks();
        for (const [i, t] of ts.entries()) {
          this.xpop('shock', t.x, t.y, 70, p.a, 360, { sy: 0.42, depth: FLOOR + 1, delay: i * 30 });
          this.tongues(t.x, t.y, 20, 8, 6, i % 2 ? p.b : p.a, 28, 40 + i * 30);
          this.chips(t.x, t.y, 0x6a3a2a, 4, 'chip');
        }
        return true;
      case 'CF_FORECLOSURE':
        this.xpop('sigil_c', c.x, c.y, 200, p.b, 700, { sy: 0.4, depth: FLOOR + 0.5, from: 0.5, spin: -1 });
        for (const [i, t] of ts.entries()) {
          this.pillar(t.x, t.y, i % 2 ? p.a : p.b, 22, 150, i * 60);
          this.fly('mote', t.x, t.y - 30, c.x, c.y - 44, p.b, 14, 420, 200 + i * 60);
        }
        return true;
      case 'MD_STONE_BLIZZARD':
        this.xpop('rays', c.x + c.face * 8, c.y - 74, 110, p.b, 420, { spin: 0.4 });
        for (const [i, t] of ts.entries()) {
          for (let k = 0; k < 4; k++) this.fly('mote', t.x - 50 + k * 22, t.y - 170, t.x + (k - 1.5) * 6, mid(t), k % 2 ? p.b : p.a, 12, 300, i * 40 + k * 50);
          this.xpop('crack', t.x, t.y, 60, p.a, 560, { sy: 0.45, depth: FLOOR + 0.8, from: 0.6, delay: 200 });
          this.xpop('spark', t.x, mid(t), 34, p.b, 300, { delay: 220 + i * 30 });
          this.xpop('ring', t.x, t.y, 38, p.a, 320, { sy: 0.4, depth: FLOOR + 1, delay: 200 });
        }
        return true;
      case 'FA_JUDGEMENT':
        for (const t of ts) {
          this.bolt(t.x, t.y - 180, t.x, mid(t), p.a);
          this.xpop('shock', t.x, t.y, 70, p.a, 320, { sy: 0.42, depth: FLOOR + 1 });
          this.xpop('spark', t.x, mid(t), 40, p.b, 260);
        }
        return true;
      case 'VL_BAT_SWARM': case 'FA_FEATHER_STORM':
        for (const [i, t] of ts.entries()) for (let k = 0; k < 2; k++) {
          const key = skill === 'VL_BAT_SWARM' ? 'bat' : 'feather';
          const ax = skill === 'VL_BAT_SWARM' ? c.x + c.face * 20 : t.x - 30 + k * 30, ay = skill === 'VL_BAT_SWARM' ? c.y - 70 : t.y - 140;
          this.fly(key, ax, ay - k * 10, t.x + (k ? 8 : -8), mid(t), k ? p.b : p.a, 1.6, 260, i * 40 + k * 70, () => this.xpop('spark', t.x, mid(t), 16, p.b, 200));
        }
        return true;
    }
    return false;
  }

  /** a jagged bolt of lightning from the sky (thin vector line, white core) that flashes and fades */
  private bolt(ax: number, ay: number, bx: number, by: number, col: number) {
    const g = this.gfx(TOP);
    const n = 7, pts: [number, number][] = [];
    for (let i = 0; i <= n; i++) {
      const k = i / n, j = i === 0 || i === n ? 0 : ((i * 37 + Math.round(bx)) % 17) - 8;
      pts.push([ax + (bx - ax) * k + j, ay + (by - ay) * k]);
    }
    for (const [w, c, a] of [[4, col, 0.6], [2, 0xffffff, 0.95]] as [number, number, number][]) {
      g.lineStyle(w, c, a);
      for (let i = 0; i < n; i++) g.lineBetween(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
    }
    this.tw.add({ targets: g, alpha: 0, duration: 220, delay: 120, onComplete: () => g.destroy() });
  }

  /** life (motes) pulled from a knight back into the boss */
  private drain(t: FxUnit, c: FxUnit, col: number, n: number) {
    for (let i = 0; i < n; i++) this.fly('mote', t.x + (i - n / 2) * 6, t.y - 26 - (i % 2) * 8, c.x, c.y - 44, col, 12, 380, 80 + i * 60);
  }

  /** the minions are pulled back into the Bone King: bone motes flying home */
  reform(from: FxUnit, to: FxUnit) {
    for (let i = 0; i < 4; i++) this.fly('mote', from.x + (i - 2) * 5, from.y - 20 - (i % 2) * 6, to.x, to.y - 44, i % 2 ? 0xa070ff : 0xece0c0, 12, 420, i * 50);
    this.xpop('ring', from.x, from.y, 36, 0xa070ff, 300, { sy: 0.4, depth: FLOOR + 1 });
  }

  /** the phoenix falls into its ember egg / hatches out of it */
  egg(b: FxUnit, hatch: boolean): Phaser.GameObjects.Image | undefined {
    if (hatch) {
      this.pillar(b.x, b.y, 0xffe060, 44, 220);
      this.xpop('shock', b.x, b.y, 220, 0xff8a2a, 500, { sy: 0.42, depth: FLOOR + 1, from: 0.1 });
      this.xpop('rays', b.x, b.y - 50, 160, 0xffe060, 460, { spin: 0.6 });
      this.tongues(b.x, b.y, 50, 20, 12, 0xff8a2a, 36);
      return undefined;
    }
    this.xpop('shock', b.x, b.y, 140, 0xff8a2a, 420, { sy: 0.42, depth: FLOOR + 1 });
    // a ring of standing flame tongues held round the egg until it hatches (caller destroys it)
    const a = this.x('auraring', b.x, b.y + 4, 96, 0xff8a2a, b.y + 5);
    a?.setOrigin(0.5, 1).setAlpha(0.95);
    if (a) this.tw.add({ targets: a, alpha: 0.6, duration: 380, yoyo: true, repeat: -1 });
    return a;
  }

  /** a knight shrugs off a boss's stun / fear (BOSS_CC.immune) */
  resist(t: FxUnit) {
    this.ring(t.x, t.y, 22, 9, 0xbfe8ff, 320, 0.5, FLOOR + 1);
    const s = this.spr('shield', t.x, t.y - (t.boss ? 70 : 46), 0xbfe8ff);
    if (s) { s.setAlpha(0.9); this.tw.add({ targets: s, y: s.y - 10, alpha: 0, duration: 520, onComplete: () => s.destroy() }); }
  }

  /** thrown back by a boss's blow: skid dust at the feet */
  push(t: FxUnit, from: FxUnit) {
    const dir = Math.sign(t.x - from.x) || 1;
    for (let i = 0; i < 3; i++) {
      const s = this.spr('chip', t.x - dir * (4 + i * 6), t.y - 2, 0xa89880, t.y + 1);
      if (!s) return;
      this.tw.add({ targets: s, x: s.x - dir * 10, y: s.y - 4, alpha: 0, duration: 300, delay: i * 40, onComplete: () => s.destroy() });
    }
  }
}
