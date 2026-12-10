import Phaser from 'phaser';
import type { AreaKind } from '../core/battle';
import type { FxUnit } from './SkillFx';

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
function palOf(skill: string): Pal {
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
};

const SHADE: Record<string, string> = { '#': '#8a8a8a', o: '#ffffff', '+': '#d4d4d4' };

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
    }
    // a moon rises over the lunar moves, a contract seal turns over the fiend
    if (e.skill === 'GF_BLOOD_MOON' || e.skill === 'MT_ECLIPSE' || e.skill === 'MT_MOON_STUN') this.moon(b, p.a, ms, e.skill === 'MT_ECLIPSE');
    if (e.skill === 'CF_DEBT' || e.skill === 'CF_FINAL_CLAUSE') this.seal(b, p, ms);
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
  private shadow(x: number, y: number, ms: number) {
    const g = this.gfx(FLOOR);
    g.fillStyle(0x0d0a12, 0.55).fillEllipse(0, 0, 30, 11).setPosition(x, y).setScale(0.2).setAlpha(0.3);
    this.tw.add({ targets: g, scale: 1, alpha: 1, duration: ms, ease: 'Quad.easeIn', onComplete: () => this.tw.add({ targets: g, alpha: 0, duration: 260, onComplete: () => g.destroy() }) });
    // the rock itself falls in the last moments and lands with the move
    const fall = Math.min(260, ms * 0.3);
    this.after(ms - fall, () => {
      const r = this.spr('rock', x, y - 150, 0xb8b0a0, y + 1);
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
    }
    return false;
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
