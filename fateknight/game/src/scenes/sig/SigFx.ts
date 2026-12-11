import Phaser from 'phaser';
import { crispKey, crispScale, type CrispName } from '../CrispTex';
import { KNIGHT_SIG, sigOf, type Hit, type KnightSig, type SkillSig, type Travel } from './table';
import { emblemFrame, ensureSigTextures, pieceFrame, type PieceName } from './tex';

/**
 * Skill-signature composer (presentation only: it reads positions from its host and never touches the simulation).
 *
 * Plays a knight skill's own look from its signature (table.ts): the emblem in the cast circle, the travel shape from
 * the caster to its targets, the hit shape on each target in the skill's rhythm, the emblem large over the ultimate
 * and the knight's finisher. Support / guard / heal / summon skills get the same treatment with their own shapes
 * (shield faces, blessing pillars, rings, petals, stamps). Used by the lane battle (BattleScene, on top of the family
 * kit) and the iso field (IsoBattleScene); each scene gives it positions and its depth rules.
 *
 * Every piece is a crisp image (hard edges, ADD blend + OVERLAY tint of a grey ramp; the emblem also has a dark
 * normal-blend shade behind it so it reads on bright ground). Images are pooled and capped (`max`); optional pieces
 * are skipped once the pool runs high. Time is simulation ms: the scene calls update() with its scaled frame time, so
 * effects follow the game speed (x1 / x2 / x3, slow-motion, pause). Every effect starts at the battle event that
 * calls it and stays inside the skill's own windows (wind-up -> cast circle, release -> travel, damage -> hit).
 */
export interface SigPos { x: number; y: number; /** body height (world px) */ h: number; face: 1 | -1; boss?: boolean }
export interface SigHost { pos(id: string): SigPos | undefined }
export interface SigOpts {
  /** depth of an upright piece standing at world y, and of a piece lying flat on the floor at y */
  up(y: number): number; flat(y: number): number;
  /** pooled image cap */
  max?: number;
  /**
   * accent mode (default on): the family's painted kit leads (FxKit.ts), so the signature keeps only the knight's
   * emblem at full strength and draws its travel / hit shapes as thin, fainter accents (SLIM size, ACCENT_ALPHA)
   */
  slim?: boolean;
}
/** travel / hit shapes in accent mode: this much of their full size, this much of their alpha, the light form */
const SLIM = 0.62, ACCENT_ALPHA = 0.72;
/** a moving thing a travel shape is drawn along (melee: a lerp; ranged: the scene's projectile) */
interface Head { x: number; y: number; a: number; k: number; gone: boolean }
type Mover = () => Head;

const ADD = Phaser.BlendModes.ADD, NORMAL = Phaser.BlendModes.NORMAL;
const OVERLAY = Phaser.TintModes?.OVERLAY ?? 5, MULT = Phaser.TintModes?.MULTIPLY ?? 0;
const TAU = Math.PI * 2;
/** melee travel time (ms): the same as the family kit's strike, so both arrive together */
export const TRAVEL_MS = 130;
const EASE: Record<string, (k: number) => number> = {
  lin: k => k, in: k => k * k * k, out: k => 1 - (1 - k) ** 3, back: k => { const c = 1.7; return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2; },
};

interface Piece {
  img: Phaser.GameObjects.Image; free: boolean; gen: number;
  t: number; delay: number; dur: number;
  x0: number; y0: number; x1: number; y1: number; ease: (k: number) => number;
  w: number; ar: number; f0x: number; f0y: number; f1x: number; f1y: number; r0: number; r1: number;
  a: number; fin: number; fout: number; flat: boolean; base: number;
  upd?: (p: Piece, k: number) => void;
}
interface PutOpts {
  x: number; y: number; x1?: number; y1?: number; w: number; ar?: number;
  from?: number | [number, number]; to?: number | [number, number]; rot?: number; rot1?: number;
  alpha?: number; delay?: number; dur: number; fin?: number; fout?: number; ease?: keyof typeof EASE; easeFn?: (k: number) => number;
  flat?: boolean; tint: number; shade?: boolean; ox?: number; oy?: number; essential?: boolean;
  upd?: (p: Piece, k: number) => void;
}
type TexRef = CrispName | { piece: PieceName } | { emblem: string };

/** a small deterministic hash (jitter in lightning and shards is the same every time a skill plays) */
function hash(s: string, i = 0): number {
  let h = 2166136261 ^ i;
  for (let c = 0; c < s.length; c++) { h ^= s.charCodeAt(c); h = Math.imul(h, 16777619); }
  return ((h >>> 0) % 10000) / 10000;
}
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

export class SigFx {
  private pool: Piece[] = [];
  private live = 0;
  private jobs: { t: number; fn: () => void }[] = [];
  private seen = new Map<string, number>();
  private now = 0;
  /** most pieces alive at once since the last resetStats() (performance report) */
  peak = 0;
  /** signature hits played so far (the tester gallery times its snapshots on it) */
  hits = 0;
  readonly max: number;
  private readonly slim: boolean;
  /** alpha factor for code-drawn shapes (not emblems) while a travel / hit shape is being built */
  private dim = 1;

  constructor(private scene: Phaser.Scene, private layer: Phaser.GameObjects.Layer, private host: SigHost, private o: SigOpts) {
    this.max = o.max ?? 96;
    this.slim = o.slim ?? true;
  }

  /** draw the emblems of these knights into the shared atlas (call once when a fight starts) */
  prepare(classIds: Iterable<string>) { ensureSigTextures(this.scene, classIds); }

  /** advance every live piece by `dt` simulation ms (0 while paused) */
  update(dt: number) {
    this.now += dt;
    if (this.jobs.length) {
      const due = this.jobs.filter(j => j.t <= this.now);
      if (due.length) { this.jobs = this.jobs.filter(j => j.t > this.now); for (const j of due) j.fn(); }
    }
    for (const p of this.pool) {
      if (p.free) continue;
      p.t += dt;
      if (p.t < p.delay) { p.img.setVisible(false); continue; }
      const k = Math.min(1, (p.t - p.delay) / p.dur), e = p.ease(k);
      const x = lerp(p.x0, p.x1, e), y = lerp(p.y0, p.y1, e);
      const fx = lerp(p.f0x, p.f1x, e), fy = lerp(p.f0y, p.f1y, e);
      const al = k < p.fin ? k / p.fin : k > p.fout ? (1 - k) / Math.max(1e-3, 1 - p.fout) : 1;
      p.img.setVisible(true).setPosition(x, y).setScale(p.base * fx, p.base * fy * p.ar).setRotation(lerp(p.r0, p.r1, e)).setAlpha(p.a * Math.max(0, al));
      p.upd?.(p, k);
      p.img.setDepth(p.flat ? this.o.flat(p.img.y) : this.o.up(p.img.y));
      if (k >= 1) this.release(p);
    }
  }

  clear() {
    for (const p of this.pool) if (!p.free) this.release(p);
    this.jobs = []; this.seen.clear();
  }
  resetStats() { this.peak = this.live; }
  get alive() { return this.live; }
  get pooled() { return this.pool.length; }

  // ------------------------------------------------------------------ pieces
  private later(ms: number, fn: () => void) { if (ms <= 0) fn(); else this.jobs.push({ t: this.now + ms, fn }); }
  private release(p: Piece) { p.free = true; p.upd = undefined; p.img.setVisible(false); this.live--; }
  /** room for optional pieces: the pool keeps its last quarter for the pieces a skill cannot do without */
  private roomy() { return this.live < this.max * 0.75; }

  private put(tex: TexRef, o: PutOpts): Piece | undefined {
    if (this.live >= this.max || (o.essential === false && !this.roomy())) return undefined;
    let p = this.pool.find(q => q.free);
    if (!p) {
      const img = this.scene.add.image(0, 0, '__DEFAULT').setVisible(false);
      this.layer.add(img);
      p = { img, free: true, gen: 0 } as Piece;
      this.pool.push(p);
    }
    const [key, frame] = typeof tex === 'string' ? [crispKey(tex), undefined] : 'piece' in tex ? pieceFrame(this.scene, tex.piece) : emblemFrame(this.scene, tex.emblem);
    p.img.setTexture(key, frame).setOrigin(o.ox ?? 0.5, o.oy ?? 0.5).setFlip(false, false);
    if (o.shade) p.img.setBlendMode(NORMAL).setTintMode(MULT).setTint(0x000000);
    else p.img.setBlendMode(ADD).setTintMode(OVERLAY).setTint(o.tint);
    const fw = typeof tex === 'string' ? 0 : p.img.frame.width;
    p.base = typeof tex === 'string' ? crispScale(this.scene, tex, o.w) : o.w / Math.max(1, fw);
    const f0 = o.from ?? 1, f1 = o.to ?? f0;
    Object.assign(p, {
      free: false, gen: p.gen + 1, t: 0, delay: o.delay ?? 0, dur: Math.max(1, o.dur), x0: o.x, y0: o.y, x1: o.x1 ?? o.x, y1: o.y1 ?? o.y,
      ease: o.easeFn ?? EASE[o.ease ?? 'out'], w: o.w, ar: o.ar ?? 1, f0x: typeof f0 === 'number' ? f0 : f0[0], f0y: typeof f0 === 'number' ? f0 : f0[1],
      f1x: typeof f1 === 'number' ? f1 : f1[0], f1y: typeof f1 === 'number' ? f1 : f1[1], r0: o.flat && (o.ar ?? 1) < 1 ? 0 : o.rot ?? 0, r1: o.flat && (o.ar ?? 1) < 1 ? 0 : o.rot1 ?? o.rot ?? 0, // a squashed floor piece cannot turn (it would tilt)
      a: (o.alpha ?? 1) * (o.shade ? 0.55 : 1) * (typeof tex !== 'string' && 'emblem' in tex ? 1 : this.dim), fin: o.fin ?? 0.12, fout: o.fout ?? 0.6, flat: !!o.flat, upd: o.upd,
    });
    p.img.setVisible(false).setDepth(p.flat ? this.o.flat(o.y) : this.o.up(o.y));
    this.live++;
    this.peak = Math.max(this.peak, this.live);
    return p;
  }

  /** an emblem with its dark shade behind it (both move together) */
  private emblem(classId: string, o: PutOpts): Piece[] {
    const out: (Piece | undefined)[] = [];
    if (!o.shade) out.push(this.put({ emblem: classId }, { ...o, w: o.w * 1.16, shade: true, essential: o.essential }));
    out.push(this.put({ emblem: classId }, o));
    return out.filter((p): p is Piece => !!p);
  }

  // ------------------------------------------------------------------ helpers
  private look(classId: string, skillId: string) {
    const s = sigOf(classId, skillId);
    return s ? { ...s, col: s.knight.accent[0], col2: s.knight.accent[1] } : undefined;
  }
  /** body scale of a unit (lane knight = 1) */
  private k(p: SigPos) { return Math.max(0.6, Math.min(1.8, p.h / 44)); }
  private mid(p: SigPos) { return p.y - p.h * 0.5; }
  /** a play-once gate per caster / skill / target (multi-hit skills and repeated ticks play their hit once) */
  private once(key: string, ms: number) {
    const last = this.seen.get(key);
    if (last !== undefined && this.now - last < ms) return false;
    this.seen.set(key, this.now);
    if (this.seen.size > 300) for (const [k, t] of this.seen) if (this.now - t > 4000) this.seen.delete(k);
    return true;
  }

  // ------------------------------------------------------------------ entry points
  /** wind-up: the cast circle under the caster with the knight's emblem rising over it (`windMs` = the wind-up) */
  cast(classId: string, skillId: string, caster: string, windMs: number, lite = false) {
    const L = this.look(classId, skillId), c = this.host.pos(caster);
    if (!L || !c || lite) return;
    const k = this.k(c), dur = Math.max(160, windMs);
    const seal: TexRef = L.ult ? 'sigil_a' : { piece: 'seal' };
    this.put(seal, { x: c.x, y: c.y, w: (L.ult ? 64 : 40) * k, ar: 0.36, from: 0.4, to: 1.05, rot: 0, rot1: c.face * 1.4, alpha: this.slim ? 0.7 : 0.95, dur: dur + 160, fin: 0.15, fout: dur / (dur + 160), flat: true, tint: L.col });
    if (!L.ult) this.emblem(classId, { x: c.x + c.face * 3, y: c.y - c.h - 2 * k, y1: c.y - c.h - 10 * k, w: 15 * k, from: 0.4, to: 1, ease: 'out', dur: dur + 100, fin: 0.2, fout: dur / (dur + 100), tint: L.col });
  }

  /**
   * An ultimate's wind-up (`holdMs`): the knight's emblem rises large in front of the family image and holds,
   * then at 82% of the hold it rushes to the targets' centre (enemy ultimates) or flares over the caster.
   */
  ult(classId: string, skillId: string, caster: string, holdMs: number, center?: [number, number], lite = false) {
    const L = this.look(classId, skillId), c = this.host.pos(caster);
    if (!L || !c) return;
    const k = this.k(c), cy = c.y - c.h - (this.slim ? 14 : 2) * k, rel = Math.max(1, holdMs * 0.82);
    if (lite) return;
    // rises (back-eased) then holds until the release, where it is replaced by the rushing copy
    const rise = Math.min(380, holdMs * 0.4) / rel;
    const held = this.emblem(classId, { x: c.x - c.face * 6, y: cy + 16 * k, y1: cy, w: (this.slim ? 30 : 46) * k, from: 0.3, to: 1, easeFn: kk => kk < rise ? EASE.back(kk / rise) : 1,
      dur: rel + 40, fin: Math.min(0.3, rise * 0.5), fout: 1, tint: L.col });
    const hg = held.map(p => [p, p.gen] as const);
    this.later(rel, () => {
      for (const [p, g] of hg) if (!p.free && p.gen === g) this.release(p);
      const to = center ? [center[0], center[1] - c.h * 0.6] : [c.x - c.face * 6, cy - 10 * k];
      this.emblem(classId, { x: c.x - c.face * 6, y: cy, x1: to[0], y1: to[1], w: (this.slim ? 30 : 46) * k, from: 1, to: center ? 0.8 : 1.5, ease: center ? 'in' : 'out',
        dur: Math.max(80, holdMs * 0.18) + 200, fin: 0, fout: Math.max(80, holdMs * 0.18) / (Math.max(80, holdMs * 0.18) + 200), tint: L.col });
    });
    this.put('sigil_b', { x: c.x, y: c.y, w: 80 * k, ar: 0.36, from: 0.5, to: 1, rot: 0, rot1: -c.face * 2, alpha: this.slim ? 0.55 : 0.9, dur: holdMs + 200, fin: 0.1, fout: holdMs / (holdMs + 200), flat: true, tint: L.col2 });
  }

  /** a melee knight skill's release: its travel shape runs from the caster to each target (TRAVEL_MS) */
  travel(classId: string, skillId: string, caster: string, targets: string[], lite = false) {
    const L = this.look(classId, skillId), c = this.host.pos(caster);
    if (!L || !c) return;
    const k = this.k(c);
    const tg = targets.map(id => this.host.pos(id)).filter((p): p is SigPos => !!p).slice(0, lite ? 1 : 3);
    tg.forEach((t, i) => {
      const from: [number, number] = [c.x + c.face * 8 * k, this.mid(c) - 2];
      const dir = Math.sign(t.x - c.x) || c.face;
      const to: [number, number] = [t.x - dir * (t.boss ? 12 : 6), this.mid(t)];
      const t0 = this.now, dur = TRAVEL_MS;
      const mv: Mover = () => { const kk = Math.min(1, (this.now - t0) / dur), e = EASE.in(kk); return { x: lerp(from[0], to[0], e), y: lerp(from[1], to[1], e), a: Math.atan2(to[1] - from[1], to[0] - from[0]), k: kk, gone: kk >= 1 }; };
      this.shapeTravel(L.sig.travel, L, mv, from, { to, feet: [c.y, t.y], target: t }, dur, k * (L.ult ? 1.3 : 1), skillId + i, lite);
    });
  }

  /**
   * A ranged knight skill's projectile: the travel shape rides `obj` (moved by the scene) to `target`. Returns the
   * function to call when the projectile is gone.
   */
  ride(classId: string, skillId: string, caster: string, obj: { x: number; y: number }, target: string, durMs: number, lite = false): () => void {
    const L = this.look(classId, skillId), c = this.host.pos(caster), t = this.host.pos(target);
    if (!L || !c) return () => {};
    const k = this.k(c), from: [number, number] = [obj.x, obj.y], t0 = this.now;
    let gone = false, px = obj.x, py = obj.y, a = t ? Math.atan2(this.mid(t) - obj.y, t.x - obj.x) : (c.face > 0 ? 0 : Math.PI);
    const mv: Mover = () => {
      const dx = obj.x - px, dy = obj.y - py;
      if (dx * dx + dy * dy > 0.01) a = Math.atan2(dy, dx);
      px = obj.x; py = obj.y;
      return { x: obj.x, y: obj.y, a, k: Math.min(1, (this.now - t0) / Math.max(1, durMs)), gone };
    };
    this.shapeTravel(L.sig.travel, L, mv, from, { to: t ? [t.x, this.mid(t)] : undefined, feet: [c.y, t?.y ?? c.y], target: t }, durMs, k * (L.ult ? 1.25 : 1), skillId, lite);
    return () => { gone = true; };
  }

  /** a knight skill's damage lands on `target`: its hit shape in its rhythm, the emblem in the hit, the ultimate's finisher */
  hit(classId: string, skillId: string, caster: string, target: string, o: { crit?: boolean; lite?: boolean } = {}) {
    const L = this.look(classId, skillId), t = this.host.pos(target);
    if (!L || !t) return;
    if (!this.once(`${caster}:${skillId}:${target}`, 260)) return;
    const first = this.once(`${caster}:${skillId}:*`, 260);
    if (!first && o.lite) return; // the light form plays on the first target only
    const c = this.host.pos(caster);
    const dir: 1 | -1 = c ? ((Math.sign(t.x - c.x) || -t.face) as 1 | -1) : (-t.face as 1 | -1);
    const k = this.k(t) * 1.35 * (o.crit ? 1.15 : 1) * (L.ult ? 1.2 : 1);
    const at: [number, number] = [t.x - dir * (t.boss ? 12 : 5), this.mid(t)];
    this.beats(L.sig, (dl, s, b) => this.shapeHit(L.sig.hit, L, at, t, dir, k * s, dl, skillId + b, !!o.lite || b > 0 && !first), !!o.lite);
    if (!o.lite && !['drop', 'stamp', 'aegis'].includes(L.sig.hit)) {
      // the knight's emblem flashes in the blow
      this.emblem(classId, { x: at[0] - dir * 2, y: at[1] - 10 * k, w: 12 * k, from: 1.5, to: 1, dur: 300, fin: 0.1, fout: 0.45, tint: L.col2, essential: false });
    }
    if (L.ult && first) this.finisher(classId, L, t, dir, k);
    this.hits++;
  }

  /**
   * an attack that deals no damage (a pure stun / slow / doom / pull): its hit shape lands on each target when the
   * travel arrives (`delayMs` after the strike), since no damage event will call hit()
   */
  land(classId: string, skillId: string, caster: string, targets: string[], delayMs: number, lite = false) {
    for (const id of targets.slice(0, lite ? 1 : 5)) this.later(delayMs, () => this.hit(classId, skillId, caster, id, { lite }));
  }

  /** an ally / self skill resolves (strike): travel from the caster to each ally, its hit shape on arrival */
  support(classId: string, skillId: string, caster: string, targets: string[], lite = false) {
    const L = this.look(classId, skillId), c = this.host.pos(caster);
    if (!L || !c) return;
    const k = this.k(c);
    const ids = [caster, ...targets.filter(id => id !== caster)].filter(id => targets.includes(id) || L.kind === 'self' || L.kind === 'summon').slice(0, lite ? 1 : 4);
    ids.forEach((id, i) => {
      const t = this.host.pos(id);
      if (!t) return;
      const self = id === caster;
      const from: [number, number] = [c.x + c.face * 6, this.mid(c) - 4];
      const to: [number, number] = [t.x, this.mid(t)];
      const t0 = this.now, dur = self ? 160 : 150;
      if (self) this.selfTravel(L.sig.travel, L, c, dur, k, lite);
      else {
        const mv: Mover = () => { const kk = Math.min(1, (this.now - t0) / dur), e = EASE.out(kk); return { x: lerp(from[0], to[0], e), y: lerp(from[1], to[1], e) - Math.sin(kk * Math.PI) * 8, a: Math.atan2(to[1] - from[1], to[0] - from[0]), k: kk, gone: kk >= 1 }; };
        this.shapeTravel(L.sig.travel, L, mv, from, { to, feet: [c.y, t.y], target: t }, dur, k, skillId + i, lite);
      }
      this.later(self ? 80 : dur - 20, () => {
        const q = this.host.pos(id) ?? t;
        this.beats(L.sig, (dl, s, b) => this.shapeHit(L.sig.hit, L, [q.x, this.mid(q)], q, q.face, this.k(q) * s * (L.ult ? 1.25 : 1), dl, skillId + id + b, lite || b > 0), lite);
        if (L.ult && i === 0) this.finisher(classId, L, q, q.face, this.k(q) * 1.2);
        this.hits++;
      });
    });
  }

  /** a summoned creature appears: its owner's emblem rises out of the summon circle */
  summoned(ownerClass: string, at: SigPos) {
    const ks = KNIGHT_SIG[ownerClass];
    if (!ks) return;
    const k = this.k(at);
    this.put({ piece: 'seal' }, { x: at.x, y: at.y, w: 34 * k, ar: 0.36, from: 1.3, to: 0.9, rot: 0, rot1: 1.5, dur: 700, flat: true, tint: ks.accent[0] });
    this.emblem(ownerClass, { x: at.x, y: at.y - 4, y1: at.y - at.h - 6 * k, w: 16 * k, from: 0.5, to: 1, dur: 620, fin: 0.15, fout: 0.6, tint: ks.accent[1] });
  }

  // ------------------------------------------------------------------ rhythm
  /** call `fn(delayMs, scale, beatIndex)` for each beat of the rhythm */
  private beats(sig: SkillSig, fn: (delay: number, scale: number, beat: number) => void, lite: boolean) {
    const B: Record<string, [number, number][]> = {
      single: [[0, 1]], double: [[0, 0.9], [95, 0.8]], triple: [[0, 0.8], [65, 0.75], [130, 0.9]], delayed: [[0, 0.6], [150, 1.2]],
    };
    (lite ? B.single : B[sig.rhythm]).forEach(([d, s], i) => fn(d, s, i));
  }

  /** the ultimate's last word: the knight's emblem slammed on the first target, a ring of its colour on the floor */
  private finisher(classId: string, L: { col: number; col2: number }, t: SigPos, dir: number, k: number) {
    const y = this.mid(t);
    // accent mode: the family's ult painting finishes on the targets (FxKit.ult); the signature only stamps the emblem
    this.emblem(classId, { x: t.x, y: y - 6 * k, w: (this.slim ? 24 : 34) * k, from: 2.2, to: 1, ease: 'out', dur: 560, fin: 0.08, fout: 0.55, delay: this.slim ? 140 : 60, tint: L.col });
    if (!this.slim) this.put('shock', { x: t.x, y: t.y, w: 70 * k, ar: 0.4, from: 0.2, to: 1, dur: 420, delay: 60, flat: true, tint: L.col2, fout: 0.3 });
    void dir;
  }

  // ------------------------------------------------------------------ travel shapes
  private shapeTravel(tr: Travel, L: { col: number; col2: number; sig: SkillSig }, mv: Mover, from: [number, number],
    dst: { to?: [number, number]; feet: [number, number]; target?: SigPos }, dur: number, k: number, seed: string, lite: boolean) {
    if (!this.slim) return this.travelShape(tr, L, mv, from, dst, dur, k, seed, lite);
    this.dim = ACCENT_ALPHA;
    try { this.travelShape(tr, L, mv, from, dst, dur, k * SLIM, seed, true); } finally { this.dim = 1; }
  }
  private travelShape(tr: Travel, L: { col: number; col2: number; sig: SkillSig }, mv: Mover, from: [number, number],
    dst: { to?: [number, number]; feet: [number, number]; target?: SigPos }, dur: number, k: number, seed: string, lite: boolean) {
    const col = L.col, col2 = L.col2;
    const life = dur + 140;
    const fout = dur / life;
    // a piece riding the head: offset along (-back) and across (side) the travel direction
    const ride = (tex: TexRef, w: number, o: Partial<PutOpts> & { back?: number; side?: (kk: number) => number; spin?: number; turn?: number; lift?: (kk: number) => number } = {}) => this.put(tex, {
      x: from[0], y: from[1], w, dur: life, fin: 0.05, fout, tint: col, ...o,
      upd: (p, kk) => {
        const h = mv(), ca = Math.cos(h.a), sa = Math.sin(h.a), b = o.back ?? 0, sd = o.side?.(h.k) ?? 0;
        p.img.setPosition(h.x - ca * b - sa * sd, h.y - sa * b + ca * sd - (o.lift?.(h.k) ?? 0));
        p.img.setRotation(o.spin ? p.t * o.spin : h.a + (o.turn ?? 0));
        if (h.gone && kk < fout) { p.t = Math.max(p.t, p.delay + fout * p.dur); }
      },
    });
    /** a piece stretched between the origin and the head (beams, thrusts, speed lines) */
    const span = (tex: TexRef, thick: number, o: Partial<PutOpts> & { pulse?: number } = {}) => this.put(tex, {
      x: from[0], y: from[1], w: 64, ox: 0, dur: life, fin: 0.04, fout, tint: col, ...o,
      upd: (p, kk) => {
        const h = mv(), d = Math.hypot(h.x - from[0], h.y - from[1]);
        p.img.setPosition(from[0], from[1]).setRotation(Math.atan2(h.y - from[1], h.x - from[0]));
        p.img.setDisplaySize(Math.max(2, d), thick * (o.pulse ? 1 + Math.sin(p.t / 30) * o.pulse : 1) * (kk > fout ? 1 - (kk - fout) / (1 - fout) * 0.7 : 1));
        if (h.gone && kk < fout) p.t = Math.max(p.t, p.delay + fout * p.dur);
      },
    });
    switch (tr) {
      case 'arc':
        ride('crescent', 30 * k, { turn: Math.PI / 2, ar: 0.9 });
        if (!lite) ride('crescent', 24 * k, { turn: Math.PI / 2, back: 9 * k, alpha: 0.5, tint: col2, essential: false });
        break;
      case 'thrust':
        span({ piece: 'bar' }, 7 * k);
        ride({ piece: 'tip' }, 18 * k, { tint: col2 });
        break;
      case 'arrow':
        ride({ piece: 'arrow' }, 24 * k);
        if (!lite) { ride({ piece: 'bar' }, 14 * k, { back: 14 * k, side: () => 2.5 * k, alpha: 0.6, tint: col2, ar: 0.4, essential: false }); ride({ piece: 'bar' }, 14 * k, { back: 14 * k, side: () => -2.5 * k, alpha: 0.6, tint: col2, ar: 0.4, essential: false }); }
        break;
      case 'orb':
        ride('orb', 12 * k);
        if (!lite) ride('ring', 20 * k, { spin: 0.02, tint: col2, ar: 0.6, essential: false });
        break;
      case 'beam':
        span({ piece: 'bar' }, 9 * k, { pulse: 0.3 });
        ride('spark', 18 * k, { spin: 0.012, tint: col2 });
        break;
      case 'wave': {
        // ripples popping along the floor from the caster's feet toward the target's, a crest riding the head
        const n = lite ? 2 : 4, to = dst.to ?? [from[0] + 60, from[1]];
        for (let i = 0; i < n; i++) {
          const kk = (i + 1) / (n + 1), x = lerp(from[0], to[0], kk), y = lerp(dst.feet[0], dst.feet[1], kk);
          this.put('shock', { x, y, w: (14 + i * 4) * k, ar: 0.4, from: 0.3, to: 1, dur: 260, delay: dur * kk, flat: true, tint: i % 2 ? col2 : col, fout: 0.3, essential: i < 2 });
          if (!lite) this.put({ piece: 'shard' }, { x, y: y - 2, y1: y - 12 * k, w: 7 * k, rot: (hash(seed, i) - 0.5) * 1.2, dur: 240, delay: dur * kk, tint: col2, essential: false });
        }
        ride('crescent', 22 * k, { turn: Math.PI / 2, ar: 0.7, lift: () => -6 * k });
        break;
      }
      case 'chain': {
        const n = lite ? 3 : 6;
        for (let i = 0; i < n; i++) this.put({ piece: 'link' }, {
          x: from[0], y: from[1], w: 11 * k, ar: i % 2 ? 0.45 : 1, dur: life, fin: 0.05, fout, tint: i % 2 ? col2 : col, essential: i < 3,
          upd: (p, kk) => { const h = mv(), f = (i + 0.5) / n; p.img.setPosition(lerp(from[0], h.x, f), lerp(from[1], h.y, f)).setRotation(h.a); if (h.gone && kk < fout) p.t = Math.max(p.t, p.delay + fout * p.dur); },
        });
        ride({ piece: 'tip' }, 14 * k, { tint: col });
        break;
      }
      case 'rain': {
        // pieces dropping onto the target from above, the last landing with the hit
        const t = dst.target, n = lite ? 2 : 4;
        if (t) for (let i = 0; i < n; i++) {
          const ox = (hash(seed, i) - 0.5) * 26 * k, land = this.mid(t) + (hash(seed, i + 9) - 0.5) * 10;
          const fall = 150, d0 = Math.max(0, dur - fall - (n - 1 - i) * 40);
          this.put(i % 2 ? { piece: 'shard' } : { piece: 'arrow' }, { x: t.x + ox + 10 * k, y: land - 80 * k, x1: t.x + ox, y1: land, w: 16 * k, rot: Math.PI / 2 + 0.12, ease: 'in', dur: fall + 60, delay: d0, fin: 0.1, fout: fall / (fall + 60), tint: i % 2 ? col2 : col, essential: i < 2 });
        }
        ride('mote', 8 * k, { alpha: 0.8, lift: kk => Math.sin(kk * Math.PI) * 22 * k });
        break;
      }
      case 'disc':
        ride({ piece: 'disc' }, 18 * k, { spin: 0.045, lift: kk => Math.sin(kk * Math.PI) * 6 * k });
        if (!lite) ride({ piece: 'disc' }, 18 * k, { spin: 0.045, back: 8 * k, alpha: 0.35, tint: col2, essential: false, lift: kk => Math.sin(kk * Math.PI) * 6 * k });
        break;
      case 'twin':
        ride({ piece: 'tip' }, 16 * k, { side: kk => Math.sin(kk * Math.PI * 2) * 6 * k + 4 * k });
        ride({ piece: 'tip' }, 16 * k, { side: kk => -Math.sin(kk * Math.PI * 2) * 6 * k - 4 * k, tint: col2 });
        break;
      case 'dash':
        span({ piece: 'bar' }, 3 * k, { alpha: 0.6, tint: col2 });
        for (let i = 0; i < (lite ? 1 : 3); i++) ride({ piece: 'chevron' }, (14 - i * 2) * k, { back: (4 + i * 10) * k, alpha: 1 - i * 0.28, tint: i % 2 ? col2 : col, essential: i === 0 });
        break;
      case 'throw':
        ride({ piece: 'blade' }, 22 * k, { spin: 0.05, lift: kk => Math.sin(kk * Math.PI) * 14 * k });
        break;
      case 'spiral':
        ride('orb', 9 * k);
        for (let i = 0; i < (lite ? 1 : 3); i++) ride('mote', 8 * k, { tint: col2, essential: i === 0, side: kk => Math.sin(kk * Math.PI * 4 + i * TAU / 3) * 8 * k, back: Math.cos(i * TAU / 3) * 4 * k });
        break;
      case 'bolt': {
        // a jagged line of hard segments re-laid every frame from the origin to the head, flickering
        const n = lite ? 3 : 5;
        const pts = Array.from({ length: n + 1 }, (_, i) => (i === 0 || i === n ? 0 : (hash(seed, i) - 0.5) * 16 * k));
        for (let i = 0; i < n; i++) this.put({ piece: 'bar' }, {
          x: from[0], y: from[1], w: 64, ox: 0, dur: life, fin: 0.02, fout, tint: i % 2 ? col2 : col, essential: i < 3,
          upd: (p, kk) => {
            const h = mv(), ca = Math.cos(h.a), sa = Math.sin(h.a);
            const P = (j: number) => { const f = j / n, x = lerp(from[0], h.x, f), y = lerp(from[1], h.y, f); return [x - sa * pts[j], y + ca * pts[j]]; };
            const [ax, ay] = P(i), [bx, by] = P(i + 1);
            p.img.setPosition(ax, ay).setRotation(Math.atan2(by - ay, bx - ax)).setDisplaySize(Math.hypot(bx - ax, by - ay) + 1, 5 * k);
            p.img.setAlpha(p.img.alpha * (0.65 + 0.35 * ((Math.floor(p.t / 40) + i) % 2)));
            if (h.gone && kk < fout) p.t = Math.max(p.t, p.delay + fout * p.dur);
          },
        });
        ride('spark', 14 * k, { tint: col2, spin: 0.02 });
        break;
      }
    }
  }

  /** a self skill's travel: the shape gathers around the caster itself */
  private selfTravel(tr: Travel, L: { col: number; col2: number }, c: SigPos, dur: number, k: number, lite: boolean) {
    if (!this.slim) return this.selfShape(tr, L, c, dur, k, lite);
    this.dim = ACCENT_ALPHA;
    try { this.selfShape(tr, L, c, dur, k * SLIM, true); } finally { this.dim = 1; }
  }
  private selfShape(tr: Travel, L: { col: number; col2: number }, c: SigPos, dur: number, k: number, lite: boolean) {
    const m = this.mid(c);
    switch (tr) {
      case 'wave': case 'beam':
        this.put('shock', { x: c.x, y: c.y, w: 56 * k, ar: 0.4, from: 0.2, to: 1, dur: dur + 200, flat: true, tint: L.col, fout: 0.4 });
        break;
      case 'disc':
        for (let i = 0; i < (lite ? 1 : 2); i++) this.put({ piece: 'disc' }, { x: c.x, y: m, w: 14 * k, dur: dur + 260, tint: i ? L.col2 : L.col,
          upd: (p, kk) => { const a = kk * TAU * 1.5 + i * Math.PI; p.img.setPosition(c.x + Math.cos(a) * 18 * k, m + Math.sin(a) * 6 * k).setRotation(p.t * 0.04).setDepth(this.o.up(c.y + Math.sin(a) * 2)); } });
        break;
      case 'rain': case 'bolt':
        for (let i = 0; i < (lite ? 1 : 3); i++) this.put(tr === 'bolt' ? 'spark' : { piece: 'shard' }, { x: c.x + (i - 1) * 9 * k, y: m - 60 * k, y1: m - 6 * k, w: 12 * k, rot: Math.PI / 2 * (tr === 'rain' ? 1 : 0), ease: 'in', dur: dur, delay: i * 40, tint: i % 2 ? L.col2 : L.col, fout: 0.8 });
        break;
      default: // spiral / orb / twin / chain: motes winding up around the body
        for (let i = 0; i < (lite ? 2 : 4); i++) this.put(i % 2 ? 'mote' : 'orb', { x: c.x, y: c.y, w: (i % 2 ? 9 : 7) * k, dur: dur + 260, tint: i % 2 ? L.col2 : L.col, essential: i < 2,
          upd: (p, kk) => { const a = kk * TAU * 1.2 + i * TAU / 4, r = 14 * k * (1 - kk * 0.3); p.img.setPosition(c.x + Math.cos(a) * r, c.y - kk * c.h * 1.1 + Math.sin(a) * 4 * k).setDepth(this.o.up(c.y + Math.sin(a) * 2)); } });
    }
  }

  // ------------------------------------------------------------------ hit shapes
  private shapeHit(h: Hit, L: { col: number; col2: number; knight: KnightSig }, at: [number, number], t: SigPos, dir: number, k: number, delay: number, seed: string, lite: boolean) {
    if (!this.slim) return this.hitShape(h, L, at, t, dir, k, delay, seed, lite);
    this.dim = ACCENT_ALPHA;
    try { this.hitShape(h, L, at, t, dir, k * SLIM, delay, seed, true); } finally { this.dim = 1; }
  }
  private hitShape(h: Hit, L: { col: number; col2: number; knight: KnightSig }, at: [number, number], t: SigPos, dir: number, k: number, delay: number, seed: string, lite: boolean) {
    const [x, y] = at, col = L.col, col2 = L.col2, cls = L.knight.classId;
    switch (h) {
      case 'star':
        this.put('spark', { x, y, w: 30 * k, from: 0.2, to: 1, rot: 0, rot1: 0.8, dur: 260, delay, tint: col, fout: 0.45 });
        if (!lite) this.put('rays', { x, y, w: 40 * k, from: 0.3, to: 1, dur: 220, delay, tint: col2, fout: 0.3, essential: false });
        break;
      case 'cross':
        for (let i = 0; i < 2; i++) this.put({ piece: 'bar' }, { x, y, w: 34 * k, ar: 0.5, from: [0.1, 1], to: [1, 0.6], rot: (i ? -1 : 1) * Math.PI / 4, dur: 240, delay: delay + i * 55, tint: i ? col2 : col, fout: 0.4, ease: 'out' });
        break;
      case 'pillar':
        this.put('pillar', { x: t.x, y: t.y + 2, w: 16 * k, ar: 1.3, from: [1, 0.05], to: [0.8, 1], oy: 1, dur: 420, delay, tint: col, fout: 0.5 });
        if (!lite) this.put('ring', { x: t.x, y: t.y, w: 26 * k, ar: 0.38, from: 0.4, to: 1.1, dur: 380, delay, flat: true, tint: col2, fout: 0.4, essential: false });
        break;
      case 'ring':
        this.put('ring', { x, y, w: 26 * k, from: 0.2, to: 1.1, dur: 300, delay, tint: col, fout: 0.4 });
        if (!lite) this.put('shock', { x: t.x, y: t.y, w: 44 * k, ar: 0.4, from: 0.2, to: 1, dur: 360, delay, flat: true, tint: col2, fout: 0.35, essential: false });
        break;
      case 'shards':
        for (let i = 0; i < (lite ? 3 : 6); i++) {
          const a = (dir > 0 ? 0 : Math.PI) + (hash(seed, i) - 0.5) * 2.2, d = (18 + hash(seed, i + 7) * 14) * k;
          this.put({ piece: 'shard' }, { x, y, x1: x + Math.cos(a) * d, y1: y + Math.sin(a) * d + 6 * k, w: (8 + hash(seed, i + 3) * 5) * k, rot: a, rot1: a + (hash(seed, i + 5) - 0.5) * 4, dur: 340, delay, tint: i % 2 ? col2 : col, fout: 0.5, essential: i < 3 });
        }
        break;
      case 'spikes':
        for (let i = 0; i < (lite ? 2 : 4); i++) {
          const ox = (i - 1.5) * 8 * k + (hash(seed, i) - 0.5) * 4, lean = (i - 1.5) * 0.18;
          this.put({ piece: 'spike' }, { x: t.x + ox, y: t.y + 2 + (i % 2) * 2, w: 10 * k, ar: 2.4, from: [1, 0.05], to: [1, 1 - Math.abs(i - 1.5) * 0.15], rot: lean, oy: 1, dur: 420, delay: delay + i * 30, tint: i % 2 ? col2 : col, fout: 0.55, ease: 'back', essential: i < 2 });
        }
        break;
      case 'drop':
        // the knight's own emblem falls onto the target and slams
        this.emblem(cls, { x, y: y - 34 * k, y1: y - 4 * k, w: 22 * k, from: [0.8, 1.2], to: 1, ease: 'in', dur: 300, delay, fin: 0.1, fout: 0.55, tint: col });
        if (!lite) this.put('shock', { x: t.x, y: t.y, w: 44 * k, ar: 0.4, from: 0.2, to: 1, dur: 300, delay: delay + 90, flat: true, tint: col2, fout: 0.3, essential: false });
        break;
      case 'implode':
        this.put('ring', { x, y, w: 46 * k, from: 1, to: 0.05, ease: 'in', dur: 260, delay, tint: col, fin: 0.2, fout: 0.9 });
        for (let i = 0; i < (lite ? 2 : 5); i++) {
          const a = i / 5 * TAU + hash(seed, i), r = 22 * k;
          this.put('mote', { x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, x1: x, y1: y, w: 8 * k, rot: a + Math.PI / 2, ease: 'in', dur: 230, delay, tint: col2, fout: 0.85, essential: i < 2 });
        }
        if (!lite) this.put('spark', { x, y, w: 18 * k, from: 0.2, to: 1, dur: 200, delay: delay + 220, tint: col, fout: 0.3, essential: false });
        break;
      case 'stamp':
        // the emblem stamped on the target like a seal, a square of hard light around it
        this.emblem(cls, { x, y: y - 4 * k, w: 22 * k, from: 1.9, to: 1, ease: 'out', dur: 520, delay, fin: 0.05, fout: 0.6, tint: col });
        if (!lite) this.put({ piece: 'seal' }, { x: t.x, y: t.y, w: 30 * k, ar: 0.38, from: 1.4, to: 1, dur: 500, delay, flat: true, tint: col2, fout: 0.5, essential: false });
        break;
      case 'petals': {
        const feather = /wing|raven|eagle|phoenix|batwing|wings6|seraph/.test(cls) || ['K038', 'K077', 'K095', 'K099', 'K123', 'K048', 'K082'].includes(cls);
        for (let i = 0; i < (lite ? 3 : 7); i++) {
          const a = i / 7 * TAU + hash(seed, i), d = (16 + hash(seed, i + 4) * 10) * k;
          this.put({ piece: feather ? 'feather' : 'petal' }, { x, y, x1: x + Math.cos(a) * d, y1: y + Math.sin(a) * d * 0.7 + 10 * k, w: 9 * k, rot: a, rot1: a + 2, dur: 520, delay, tint: i % 2 ? col2 : col, fout: 0.5, essential: i < 3 });
        }
        break;
      }
      case 'cone':
        for (let i = 0; i < (lite ? 1 : 3); i++) {
          const a = (dir > 0 ? 0 : Math.PI) + (i - 1) * 0.42;
          this.put({ piece: 'wedge' }, { x, y, w: 34 * k, ar: 0.5, from: [0.1, 0.6], to: [1, 1], rot: a, ox: 0, dur: 260, delay: delay + Math.abs(i - 1) * 25, tint: i === 1 ? col : col2, fout: 0.4, essential: i === 1 });
        }
        break;
      case 'multi':
        for (let i = 0; i < (lite ? 2 : 4); i++) {
          const a = (hash(seed, i) - 0.5) * 2.6 + (i % 2 ? Math.PI / 2 : 0);
          this.put({ piece: 'bar' }, { x: x + (hash(seed, i + 3) - 0.5) * 8 * k, y: y + (hash(seed, i + 6) - 0.5) * 10 * k, w: 30 * k, ar: 0.45, from: [0.1, 1], to: [1, 0.4], rot: a, dur: 170, delay: delay + i * 40, tint: i % 2 ? col2 : col, fout: 0.35, essential: i < 2 });
        }
        break;
      case 'aegis': {
        // a shield face snapping up in front of the unit (toward its foes) with the emblem in it
        const fx = t.x + t.face * 11 * k, fy = this.mid(t) - 2;
        this.put({ piece: 'hexshield' }, { x: fx, y: fy, w: 32 * k, ar: 1.15, from: [0.05, 1], to: [0.7, 1], dur: 620, delay, tint: col, fout: 0.65, ease: 'back' });
        // the knight's own emblem fills the shield face, so two guard skills of one family still read apart
        if (!lite) this.emblem(cls, { x: fx, y: fy, w: 19 * k, from: [0.05, 1], to: [0.85, 1], dur: 680, delay: delay + 40, tint: col2, fout: 0.6, ease: 'back', essential: false });
        break;
      }
    }
  }
}
