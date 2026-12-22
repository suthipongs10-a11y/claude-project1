/**
 * Living knight camp (ค่ายอัศวิน): a side-view strip at the top of the camp tab where the knights the player owns
 * walk about, train at dummies and targets, spar, rest by the fire and go in and out of the tents.
 * Presentation only: it reads the profile (ui/campPlan.ts decides who is where) and never writes to it.
 *
 * Why a plain 2D canvas and not a Phaser scene: Phaser's one canvas is a fixed 1280x720 layer *behind* the HTML
 * hub (the hub backdrop, the summon altar, battles), while the camp is a strip *inside* the scrolling camp page,
 * above the roster grid. Putting it in Phaser would mean either a second Phaser game (a second WebGL context and
 * another copy of every texture) or tracking a scrolling DOM box with the shared canvas. A 1280x320 2D canvas
 * drawing at most 14 sprites at 30 fps costs very little, scrolls with the page for free, and reuses the sprite
 * sheets Phaser has already decoded (no new downloads).
 *
 * World: 640x160 (the battles' pixel scale: a knight is ~60 px tall), drawn at 2x so a painted background
 * (art/prompts/Camp-Prompts.md, 1280x320) keeps its detail. Layers, back to front:
 *   back    sky, far mountains and the tower, palisade, ground, tents, gate, notice board, furnace
 *           (pre-rendered once per sky state; or the painted `camp_bg_day|dusk|night` + painted props)
 *   world   knights and the props they stand among (dummies, targets, fire, anvil, front rope), sorted by depth;
 *           tinted for dusk / night, then lit by the fire, furnace and lanterns
 *   front   arrows, spells, sparks, rain / snow, fog
 *   DOM     name plate (hover) and speech bubbles, so Thai text stays sharp
 *
 * The loop only runs while the strip is in the document, on screen, open, and the page is visible; it stops
 * itself the frame after any of those ends. Reduced motion: no walking, no particles, a slow idle.
 */
import { SPRITES, type SheetMeta } from '../scenes/BootScene';
import { footLight } from './campAura';
import { walkHz } from '../scenes/walkGait';
import { CLASSES } from '../core/data';
import { RARITY_TH } from '../core/knight';
import type { SkyState } from '../core/skySchedule';
import { hasArt } from './forgeArt';
import {
  CAMP_CAP, CAMP_H, CAMP_W, campKnights, campOrder, campRng, DOORS, hashStr, pickActivity, PROPS, RING, rotation, SLOTS,
  type CampKnight, type CampPick, type PropId, type Slot, type StationId,
} from './campPlan';
import { barkPool } from './campBarks';
import './camp.css';

const R = 2; // canvas pixels per world pixel
const ART = '/ui-art/';
const UI_KEY = 'fk_camp_ui';
const LANTERN_R = PROPS.tentR.x - 24;
const RAR_COL = ['#b9b4c4', '#7cd98a', '#6aa8ff', '#c07cff', '#ffb040', '#ff5a8a', '#fff2a0', '#7ff3ff'];

export type CampTab = 'tower' | 'quest' | 'smith' | 'arena';
export interface CampHost {
  openKnight(uuid: string): void;
  goTab(t: CampTab): void;
  arenaOpen(): boolean;
  /** an already-decoded sprite sheet (Phaser's texture source), if there is one */
  sheet(key: string): CanvasImageSource | undefined;
  sky(): SkyState;
  /** a panel covers the hub (the knight sheet...): the camp pauses under it */
  covered(): boolean;
}
interface RosterLike { roster: { uuid: string; classId: string; name: string; rarity: number; level: number; life: string }[]; formation: (string | null)[]; fallen?: { uuid: string }[]; run?: { members: { uuid: string }[] } | null; seed: string }

interface CampUi { open: boolean; barks: boolean }
function loadUi(): CampUi {
  const d: CampUi = { open: true, barks: true };
  try { return { ...d, ...JSON.parse(localStorage.getItem(UI_KEY) ?? '{}') }; } catch { return d; }
}

type Anim = 'idle' | 'walk' | 'attack' | 'attack2' | 'skill' | 'cast' | 'guard' | 'hit' | 'kneel' | 'rise' | 'victory';
interface Actor {
  k: CampKnight;
  meta: SheetMeta;
  cols: number;
  x: number; y: number; face: 1 | -1;
  alpha: number; fade: number; // fade: +1 fading in, -1 fading out
  mode: 'walk' | 'act' | 'inside' | 'gone';
  pick?: CampPick;
  slot?: Slot;
  tx: number; ty: number;
  until: number;
  next: number;
  anim: Anim; aT: number; hold: boolean; onEnd?: () => void; onContact?: () => void; contactDone: boolean;
  phase: number; speed: number;
  r: () => number;
  prev?: StationId;
  leaving: boolean;
  sitting: boolean;
}
interface Shot { x0: number; y0: number; x1: number; y1: number; t: number; dur: number; kind: 'arrow' | 'orb'; col: string; hit: PropId }
interface Spark { x: number; y: number; vx: number; vy: number; life: number; max: number; col: string; g: number; s: number }
interface Bubble { a: Actor; el: HTMLElement; until: number }

const PROJ_COL: Record<string, string> = { BASIC_HOLY: '#ffe48a', BASIC_MAGIC: '#9fd8ff', BASIC_BONE: '#d8f0b0', BASIC_VOID: '#c68aff', BASIC_RAVEN: '#a0a0c8' };

// ------------------------------------------------------------------ colours of the light
type RGB = [number, number, number];
const hex = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const css = (c: RGB, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
type Lit = 'day' | 'dusk' | 'night';
const litOf = (s: SkyState): Lit => (s.time === 'night' ? 'night' : s.time === 'day' ? 'day' : 'dusk');

/** sky gradient [top, middle, horizon]; the same colours the tower sky grades its painting with */
function skyCols(s: SkyState): [RGB, RGB, RGB] {
  const W = s.weather;
  if (s.time === 'night') {
    const T: Record<string, string[]> = {
      clear: ['#060a1c', '#121a3a', '#28325e'], cloudy: ['#0b0e18', '#181d2c', '#283042'], rain: ['#090c14', '#151a26', '#232a38'],
      storm: ['#07080f', '#11141e', '#1e2330'], snow: ['#151c2c', '#243049', '#41506e'], fog: ['#1c2230', '#2c3444', '#3e4858'],
    };
    return (s.event === 'loykrathong' ? ['#0a0f2a', '#1a2350', '#3a3a6a'] : T[W]).map(hex) as [RGB, RGB, RGB];
  }
  if (s.time === 'dawn') return ['#34477f', '#c98aa6', '#ffd59e'].map(hex) as [RGB, RGB, RGB];
  if (s.time === 'dusk') return ['#22275c', '#a04c78', '#ff9d58'].map(hex) as [RGB, RGB, RGB];
  const D: Record<string, string[]> = {
    clear: ['#3a7ad3', '#6fa7e4', '#bfe0f4'], cloudy: ['#7c8898', '#99a4b1', '#c4cbd2'], rain: ['#545e6a', '#6b7682', '#97a1aa'],
    storm: ['#262c36', '#3a434e', '#626c76'], snow: ['#8e9cad', '#b3bfcb', '#dce3ea'], fog: ['#b6bec6', '#c4cbd1', '#d3d8dd'],
  };
  return D[W].map(hex) as [RGB, RGB, RGB];
}
/** the tint laid over the knights and props (source-atop: it never touches the sky behind them) */
function worldTint(s: SkyState): [string, number][] {
  const W = s.weather;
  const grey = W === 'storm' ? 0.26 : W === 'rain' ? 0.16 : W === 'cloudy' || W === 'fog' ? 0.1 : W === 'snow' ? 0.06 : 0;
  if (s.time === 'night') return [['#080e28', W === 'clear' ? 0.56 : 0.62]];
  if (s.time === 'dusk') return [['#2a1838', 0.24], ['#ff8a40', 0.1]];
  if (s.time === 'dawn') return [['#2a2448', 0.16], ['#ffb080', 0.1]];
  return grey ? [['#3a4458', grey]] : [];
}
const SEASON_GROUND: Record<string, { grass: string; dirt: string; path: string; tuft: string; speck: string[] }> = {
  spring: { grass: '#4b7238', dirt: '#5e4a33', path: '#7a6446', tuft: '#6a9a48', speck: ['#f0a0c0', '#f4e070'] },
  summer: { grass: '#557a2c', dirt: '#6a5034', path: '#86694a', tuft: '#78a03c', speck: ['#f4e070'] },
  autumn: { grass: '#6e6430', dirt: '#5e4430', path: '#7e6246', tuft: '#9a7a34', speck: ['#d86a2a', '#e8a03a', '#a8401c'] },
  winter: { grass: '#c9d3df', dirt: '#8a8e9a', path: '#a8aebb', tuft: '#e8eef6', speck: ['#ffffff'] },
};

// ------------------------------------------------------------------ the view
let inst: CampView | undefined;
/** the one camp view, created the first time the camp tab is shown */
export function campView(host: CampHost): CampView {
  if (!inst) { inst = new CampView(host); (window as unknown as { __camp: CampView }).__camp = inst; }
  return inst;
}

/** something that paused the camp has gone (a panel closed): carry on */
export function campKick() { inst?.kick(); }
/** the tower sky's debug override changed: the camp follows it at once (if it exists) */
export function campSkyChanged() { inst?.skyChanged(); }

export class CampView {
  readonly el: HTMLElement;
  private bar: HTMLElement;
  private scroll: HTMLElement;
  private stage: HTMLElement;
  private cv: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private wl: HTMLCanvasElement;
  private wctx: CanvasRenderingContext2D;
  private bg: HTMLCanvasElement;
  private ov: HTMLElement;
  private plate: HTMLElement;
  private ui = loadUi();
  readonly reduced: boolean;
  private frameMs: number;
  private s = 1; // css px per world px
  private onScreen = true;
  private raf = 0;
  running = false;
  private last = 0;
  private t = 0; // camp time (s): only advances while drawing
  private sky?: SkyState;
  private skyKey = '';
  private skyCheck = 0;
  private lit: Lit = 'day';
  private seed = 1;
  private pool: CampKnight[] = [];
  private order: CampKnight[] = [];
  private want = new Set<string>();
  private actors = new Map<string, Actor>();
  private step = 0;
  private nextRot = 0;
  private held = new Map<string, Actor>(); // slot id -> holder
  private props: Record<string, { flash: number; wob: number }> = {};
  private shots: Shot[] = [];
  private sparks: Spark[] = [];
  private drops: { x: number; y: number; v: number; l: number }[] = [];
  private bubbles: Bubble[] = [];
  private nextBark = 6;
  private recentBarks: string[] = [];
  private ring = { turn: 0, next: 0, bouts: 0 };
  private hover?: { a?: Actor; prop?: string };
  private flashT = 0;
  private imgs = new Map<string, HTMLImageElement | null>();
  private ft: number[] = [];
  frames = 0;
  private centred = false;
  private scrollX = 0;

  constructor(private host: CampHost) {
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const coarse = matchMedia('(pointer: coarse)').matches;
    this.frameMs = this.reduced ? 1000 / 8 : 1000 / (coarse ? 25 : 31);
    this.el = document.createElement('div');
    this.el.className = 'camp panel';
    this.bar = document.createElement('div');
    this.bar.className = 'camp-bar';
    this.scroll = document.createElement('div');
    this.scroll.className = 'camp-scroll';
    this.stage = document.createElement('div');
    this.stage.className = 'camp-stage';
    this.cv = document.createElement('canvas');
    this.cv.width = CAMP_W * R; this.cv.height = CAMP_H * R;
    this.cv.setAttribute('aria-label', 'ลานค่ายอัศวิน: อัศวินของคุณกำลังฝึกและพักผ่อน แตะที่อัศวินเพื่อดูรายละเอียด');
    this.cv.setAttribute('role', 'img');
    this.ctx = this.cv.getContext('2d')!;
    this.wl = document.createElement('canvas');
    this.wl.width = this.cv.width; this.wl.height = this.cv.height;
    this.wctx = this.wl.getContext('2d')!;
    this.bg = document.createElement('canvas');
    this.bg.width = this.cv.width; this.bg.height = this.cv.height;
    this.ov = document.createElement('div');
    this.ov.className = 'camp-ov';
    this.plate = document.createElement('div');
    this.plate.className = 'camp-plate';
    this.ov.append(this.plate);
    this.stage.append(this.cv, this.ov);
    this.scroll.append(this.stage);
    this.el.append(this.bar, this.scroll);
    this.renderBar();
    new ResizeObserver(() => this.layout()).observe(this.scroll);
    new IntersectionObserver(es => { this.onScreen = es.some(e => e.isIntersecting); this.kick(); }).observe(this.scroll);
    document.addEventListener('visibilitychange', () => this.kick());
    this.cv.addEventListener('pointermove', e => this.onMove(e));
    this.cv.addEventListener('pointerleave', () => this.setHover(undefined));
    this.cv.addEventListener('click', e => this.onClick(e));
    // the page re-renders by replacing its elements, which resets a scroll box: keep where the player scrolled to
    // (only scrolls the player makes count: re-inserting the box resets it to 0 and fires a scroll event too)
    let touched = 0;
    for (const ev of ['pointerdown', 'touchstart', 'wheel']) this.scroll.addEventListener(ev, () => { touched = performance.now(); }, { passive: true });
    this.scroll.addEventListener('scroll', () => { if (performance.now() - touched < 1500 && this.scroll.clientWidth) { this.scrollX = this.scroll.scrollLeft; touched = performance.now(); } }, { passive: true });
  }

  // ---------------------------------------------------------------- host side
  /** the persistent element, moved into the freshly rendered camp page on every render */
  mount(p: RosterLike): HTMLElement {
    this.sync(p);
    requestAnimationFrame(() => { this.layout(); this.kick(); });
    return this.el;
  }

  /** follow the roster: who is in camp, who is in the formation */
  sync(p: RosterLike) {
    const day = Math.floor(Date.now() / 864e5);
    const seed = hashStr(`${p.seed}|camp|${day}`);
    const pool = campKnights(p);
    const sig = pool.map(k => `${k.uuid}:${k.hurt}:${k.team ? 1 : 0}:${k.rarity}:${k.name}:${k.level}`).join(',');
    if (seed === this.seed && sig === this.poolSig) return;
    this.poolSig = sig;
    if (!this.sky) this.checkSky();
    this.seed = seed;
    this.pool = pool;
    this.order = campOrder(pool, seed);
    const by = new Map(pool.map(k => [k.uuid, k]));
    for (const [u, a] of this.actors) {
      const k = by.get(u);
      if (!k) { this.remove(a); continue; } // retired or gone: leaves at once
      a.k = k;
    }
    this.applyRotation(!this.actors.size);
  }
  private poolSig = '';

  /** the sky override changed (__app.debugSky): look again now instead of at the next 2 s check */
  skyChanged() { this.skyCheck = this.t; if (!this.running && this.el.isConnected) this.drawFrame(0); }

  stats() {
    const a = [...this.ft].sort((x, y) => x - y);
    return { frames: this.frames, n: a.length, avg: a.reduce((x, y) => x + y, 0) / (a.length || 1), p95: a[Math.floor(a.length * 0.95)] ?? 0, running: this.running, actors: this.visibleCount(), pool: this.pool.length };
  }

  private save() { try { localStorage.setItem(UI_KEY, JSON.stringify(this.ui)); } catch { /* private mode */ } }

  private renderBar() {
    const b = (label: string, title: string, on: () => void, cls = '') => {
      const x = document.createElement('button');
      x.className = 'camp-btn' + cls; x.textContent = label; x.title = title;
      x.addEventListener('click', on);
      return x;
    };
    const ttl = document.createElement('span');
    ttl.className = 'camp-ttl';
    ttl.textContent = 'ลานค่าย';
    const sub = document.createElement('span');
    sub.className = 'camp-sub';
    sub.textContent = this.ui.open ? 'แตะอัศวินเพื่อดูรายละเอียด • แตะประตู กระดาน ทั่ง หรือธงเพื่อไปที่นั่น' : 'ซ่อนฉากไว้';
    const btns = document.createElement('span');
    btns.className = 'camp-btns';
    if (this.ui.open) btns.append(b(this.ui.barks ? '💬 คำพูด: เปิด' : '💬 คำพูด: ปิด', 'เปิด/ปิดคำพูดของอัศวินในฉาก', () => { this.ui.barks = !this.ui.barks; if (!this.ui.barks) this.clearBubbles(); this.save(); this.renderBar(); }, this.ui.barks ? '.on' : ''));
    btns.append(b(this.ui.open ? '▴ ซ่อนฉาก' : '▾ แสดงฉาก', this.ui.open ? 'ซ่อนฉากลานค่าย (จำไว้ในเครื่องนี้)' : 'แสดงฉากลานค่าย', () => { this.ui.open = !this.ui.open; this.save(); this.renderBar(); this.kick(); }));
    this.bar.replaceChildren(ttl, sub, btns);
    this.el.classList.toggle('closed', !this.ui.open);
  }

  private layout() {
    const h = this.scroll.clientHeight;
    if (!h) return;
    this.s = h / CAMP_H;
    // the wide layout is exactly 4:1 (CSS): fill it; a narrow one (phones held upright) scrolls sideways
    const w = CAMP_W * this.s;
    this.stage.style.width = w <= this.scroll.clientWidth + 1 ? '100%' : `${Math.round(w)}px`;
    // sharp pixels when the canvas is shown at its own size or larger; smooth when it is scaled down
    this.cv.classList.toggle('px', this.s * (devicePixelRatio || 1) >= R - 0.05);
    // a strip narrower than the camp scrolls sideways: start at the fire
    if (this.scroll.scrollWidth > this.scroll.clientWidth + 4) {
      if (!this.centred) { this.centred = true; this.scrollX = PROPS.fire.x * this.s - this.scroll.clientWidth / 2; }
      this.scroll.scrollLeft = this.scrollX;
    }
    if (!this.running) this.drawFrame(0);
  }

  // ---------------------------------------------------------------- loop
  private shouldRun() { return this.el.isConnected && this.ui.open && this.onScreen && !document.hidden && !this.host.covered(); }
  kick() {
    if (this.running || !this.shouldRun()) return;
    this.running = true;
    this.last = performance.now();
    this.raf = requestAnimationFrame(n => this.loop(n));
  }
  private loop(now: number) {
    if (!this.shouldRun()) { this.running = false; this.clearBubbles(); this.setHover(undefined); return; }
    this.raf = requestAnimationFrame(n => this.loop(n));
    const el = now - this.last;
    if (el < this.frameMs - 2) return;
    this.last = now;
    const t0 = performance.now();
    this.drawFrame(Math.min(0.1, el / 1000));
    this.frames++;
    this.ft.push(performance.now() - t0);
    if (this.ft.length > 240) this.ft.shift();
  }
  /** stop at once (tests / perf checks); the next kick starts again */
  stop() { cancelAnimationFrame(this.raf); this.running = false; }

  private drawFrame(dt: number) {
    if (this.t >= this.skyCheck) { this.skyCheck = this.t + 2; this.checkSky(); }
    if (!this.sky) return;
    this.t += dt;
    if (dt) this.update(dt);
    this.draw();
  }

  private checkSky() {
    const s = this.host.sky();
    // (the arena banner is painted into the back layer: repaint when the arena opens)
    const key = `${s.time}|${s.weather}|${s.season}|${s.event ?? ''}|${this.host.arenaOpen() ? 1 : 0}`;
    if (key === this.skyKey) return;
    this.sky = s; this.skyKey = key; this.lit = litOf(s);
    this.drops = [];
    this.paintBack(); // night falling: each knight's plan picks it up when its current activity ends
  }

  // ---------------------------------------------------------------- roster rotation
  private visibleCount() { let n = 0; for (const a of this.actors.values()) if (a.mode !== 'gone') n++; return n; }

  /** who should be out now; first = place them straight at their stations (opening the tab), else walk in/out */
  private applyRotation(first = false) {
    this.want = new Set(rotation(this.order, CAMP_CAP, this.step));
    for (const a of this.actors.values()) if (!this.want.has(a.k.uuid) && !a.leaving) { a.leaving = true; a.until = Math.min(a.until, this.t + 1 + a.r() * 3); }
    const fresh = this.order.filter(k => this.want.has(k.uuid) && !this.actors.has(k.uuid));
    for (const k of fresh) {
      if (this.visibleCount() >= CAMP_CAP) break;
      const a = this.newActor(k);
      if (first || !this.actors.size || this.reduced) this.placeAt(a);
      else this.enterFromTent(a);
    }
    this.nextRot = this.t + 22 + campRng(this.seed + this.step)() * 10;
  }

  private newActor(k: CampKnight): Actor {
    const meta = SPRITES[k.sprite] ?? SPRITES['knight_k001_base'];
    const r = campRng(hashStr(k.uuid) ^ this.seed);
    const w = meta.anims.walk;
    const [lo, hi] = w.hz ?? [w.fps / w.frames, w.fps / w.frames];
    // a pace whose cadence sits inside the sheet's range, so the planted foot does not skate
    const speed = (w.stride ?? 40) * (lo + (hi - lo) * (0.1 + 0.35 * r()));
    const a: Actor = {
      k, meta, cols: Math.max(...Object.values(meta.anims).map(x => x.frames)),
      x: 0, y: 0, face: 1, alpha: 1, fade: 0, mode: 'act', tx: 0, ty: 0, until: 0, next: 0,
      anim: 'idle', aT: r() * 2, hold: false, contactDone: false, phase: 0, speed, r, leaving: false, sitting: false,
    };
    this.actors.set(k.uuid, a);
    return a;
  }

  private free(): Slot[] { return SLOTS.filter(s => !this.held.has(s.id)); }
  private night() { return this.sky?.time === 'night'; }
  private sparWaiting() { const a = this.held.get('spar0'), b = this.held.get('spar1'); return !!a !== !!b; }

  private choose(a: Actor): CampPick {
    if (this.reduced) {
      // no walking: a calm spot where the knight can stay
      const st: StationId[] = ['fire', 'board', 'watch', 'sentry', 'wander', 'forge', 'dummy', 'range', 'spar'];
      for (const want of st) {
        const s = this.free().find(x => x.st === want && (!x.kinds || x.kinds.includes(a.k.kind)) && (!x.night || this.night()));
        if (s) return { st: want, slot: s, dur: 1e9 };
      }
      return { st: 'tent', door: DOORS[0], dur: 1e9 };
    }
    return pickActivity(a.k, this.free(), !!this.night(), a.r, a.prev, this.sparWaiting());
  }
  private reserve(a: Actor, p: CampPick) {
    if (a.slot) this.held.delete(a.slot.id);
    a.pick = p; a.slot = p.slot; a.prev = p.st;
    if (p.slot) this.held.set(p.slot.id, a);
  }

  /** opening the tab: everyone is already somewhere, part way through what they are doing */
  private placeAt(a: Actor) {
    const p = this.choose(a);
    this.reserve(a, p);
    const s = p.slot ?? p.door!;
    a.x = s.x; a.y = s.y; a.face = p.slot?.face ?? 1;
    a.until = this.t + p.dur * (0.3 + 0.7 * a.r());
    a.alpha = 1; a.fade = 0;
    if (p.st === 'tent') { a.mode = 'inside'; a.alpha = 0; return; }
    this.startAct(a, true);
  }
  private enterFromTent(a: Actor) {
    const d = DOORS[Math.floor(a.r() * DOORS.length)];
    a.x = d.x; a.y = d.y; a.alpha = 0; a.fade = 1;
    this.nextActivity(a);
  }
  private remove(a: Actor) {
    if (a.slot) this.held.delete(a.slot.id);
    a.mode = 'gone';
    this.actors.delete(a.k.uuid);
    for (const b of this.bubbles) if (b.a === a) b.until = 0;
    if (this.hover?.a === a) this.setHover(undefined);
  }

  /** the current activity is over: leave camp, or pick the next and walk there */
  private nextActivity(a: Actor) {
    if (a.leaving) {
      if (a.slot) { this.held.delete(a.slot.id); a.slot = undefined; }
      const d = DOORS.reduce((m, x) => (Math.abs(x.x - a.x) < Math.abs(m.x - a.x) ? x : m));
      a.pick = { st: 'tent', door: d, dur: 0 };
      this.walkTo(a, d.x, d.y);
      return;
    }
    const p = this.choose(a);
    this.reserve(a, p);
    const s = p.slot ?? p.door!;
    this.walkTo(a, s.x, s.y);
  }
  private walkTo(a: Actor, x: number, y: number) {
    a.tx = x; a.ty = y;
    if (Math.hypot(x - a.x, y - a.y) < 1) { this.arrive(a); return; }
    a.mode = 'walk'; this.play(a, 'walk');
  }
  private arrive(a: Actor) {
    const p = a.pick!;
    a.x = a.tx; a.y = a.ty;
    if (p.st === 'tent') {
      a.fade = -1; // walks in: fades at the door
      a.mode = 'act'; this.play(a, 'idle');
      a.until = this.t + 0.6;
      return;
    }
    a.face = p.slot?.face ?? a.face;
    a.until = this.t + p.dur;
    this.startAct(a, false);
  }
  private startAct(a: Actor, already: boolean) {
    a.mode = 'act';
    a.sitting = false;
    a.next = this.t + (already ? a.r() * 2 : 0.4 + a.r() * 0.8);
    const st = a.pick!.st;
    if (st === 'fire' && (a.k.hurt || a.r() < 0.7)) {
      a.sitting = true;
      if (already || this.reduced) { this.play(a, 'kneel'); a.aT = 99; a.hold = true; }
      else this.play(a, 'kneel', { hold: true });
    } else this.play(a, 'idle');
  }

  // ---------------------------------------------------------------- animation
  private play(a: Actor, anim: Anim, o: { hold?: boolean; onEnd?: () => void; onContact?: () => void } = {}) {
    const has = a.meta.anims[anim] ? anim : anim === 'cast' || anim === 'skill' ? 'attack' : 'idle';
    a.anim = has as Anim; a.aT = 0; a.hold = !!o.hold; a.onEnd = o.onEnd; a.onContact = o.onContact; a.contactDone = false;
    if (has !== 'walk') a.phase = 0;
  }
  private frameOf(a: Actor): number {
    const m = a.meta.anims[a.anim];
    if (a.anim === 'walk') return Math.floor(a.phase * m.frames) % m.frames;
    const f = Math.floor(a.aT * m.fps);
    return a.anim === 'idle' || a.anim === 'victory' ? f % m.frames : Math.min(m.frames - 1, f);
  }
  private tickAnim(a: Actor, dt: number) {
    const m = a.meta.anims[a.anim];
    if (a.anim === 'walk') { a.phase += dt * walkHz(m, a.speed); return; }
    a.aT += dt;
    if (a.anim === 'idle' || (a.anim === 'victory' && !a.onEnd)) return;
    const f = Math.floor(a.aT * m.fps);
    if (!a.contactDone && f >= (m.contact ?? Math.floor(m.frames / 2))) { a.contactDone = true; a.onContact?.(); }
    if (f >= m.frames && !a.hold) {
      const end = a.onEnd;
      this.play(a, 'idle');
      end?.();
    }
  }

  // ---------------------------------------------------------------- update
  private update(dt: number) {
    if (!this.reduced && this.t >= this.nextRot) { this.step++; this.applyRotation(); }
    // a knight who left made room: the next one in the rotation comes out of a tent
    if (!this.reduced && this.visibleCount() < Math.min(CAMP_CAP, this.want.size)) {
      const k = this.order.find(x => this.want.has(x.uuid) && !this.actors.has(x.uuid));
      if (k) this.enterFromTent(this.newActor(k));
    }
    for (const a of [...this.actors.values()]) this.updateActor(a, dt);
    for (const p of Object.values(this.props)) { p.flash = Math.max(0, p.flash - dt * 4); p.wob = Math.max(0, p.wob - dt * 1.6); }
    this.updateFx(dt);
    if (this.ui.barks) this.updateBarks();
    for (const b of this.bubbles) this.placeBubble(b);
    if (this.hover?.a) this.placePlate();
  }

  private updateActor(a: Actor, dt: number) {
    if (a.fade) {
      a.alpha += a.fade * dt / 0.6;
      if (a.alpha >= 1) { a.alpha = 1; a.fade = 0; }
      if (a.alpha <= 0) {
        a.alpha = 0; a.fade = 0;
        if (a.leaving) { this.remove(a); return; }
        a.mode = 'inside'; a.until = this.t + (a.pick?.dur ?? 8);
      }
    }
    this.tickAnim(a, dt);
    if (a.mode === 'inside') {
      if (this.t >= a.until) { if (a.leaving) { this.remove(a); return; } a.fade = 1; this.nextActivity(a); }
      return;
    }
    if (a.mode === 'walk') {
      const dx = a.tx - a.x, dy = a.ty - a.y, d = Math.hypot(dx, dy), stepLen = a.speed * dt;
      if (Math.abs(dx) > 0.5) a.face = dx > 0 ? 1 : -1;
      if (d <= stepLen) this.arrive(a);
      else { a.x += (dx / d) * stepLen; a.y += (dy / d) * stepLen; }
      return;
    }
    // acting
    if (a.fade < 0) return; // stepping into a tent
    const busy = a.anim !== 'idle' && !(a.anim === 'kneel' && a.hold);
    if (this.t >= a.until && !busy) {
      if (a.sitting && !this.reduced) { a.sitting = false; this.play(a, 'rise', { onEnd: () => this.nextActivity(a) }); return; }
      if (!this.reduced) this.nextActivity(a);
      return;
    }
    if (this.reduced || busy || this.t < a.next) return;
    this.act(a);
  }

  /** one beat of the activity at the station */
  private act(a: Actor) {
    const st = a.pick!.st, r = a.r;
    const slot = a.slot;
    const again = (lo: number, hi: number) => { a.next = this.t + lo + r() * (hi - lo); };
    if (st === 'dummy' && slot?.aim) {
      const u = r();
      const anim: Anim = u < 0.55 ? 'attack' : u < 0.88 ? 'attack2' : 'skill';
      this.play(a, anim, { onContact: () => this.hitProp(slot.aim!, 1), onEnd: () => again(0.4, 1.3) });
    } else if (st === 'range' && slot?.aim) {
      const caster = a.k.kind === 'caster';
      this.play(a, caster ? 'cast' : 'attack', { onContact: () => this.shoot(a, slot.aim as PropId), onEnd: () => again(0.9, 2.2) });
    } else if (st === 'spar') {
      const me = slot!.id === 'spar0' ? 0 : 1;
      const foe = this.held.get(me ? 'spar0' : 'spar1');
      const ready = foe && foe.mode === 'act' && foe.pick?.st === 'spar' && foe.fade >= 0;
      if (!ready) { // shadow practice while waiting for a partner
        if (r() < 0.5) this.play(a, 'attack', { onEnd: () => again(1.6, 3.2) }); else again(1, 2);
        return;
      }
      if (this.ring.turn !== me || this.t < this.ring.next) { again(0.15, 0.3); return; }
      if (foe.anim !== 'idle') { again(0.15, 0.3); return; }
      const big = r() < 0.25;
      this.play(a, big ? 'attack2' : 'attack', {
        onContact: () => {
          if (foe.anim === 'idle' && foe.mode === 'act') this.play(foe, r() < 0.72 ? 'guard' : 'hit');
          this.spark(PROPS.ring.x, a.y - 28, 3, '#ffe8b0');
        },
        onEnd: () => {
          this.ring.bouts++;
          this.ring.turn = 1 - me; this.ring.next = this.t + 0.5 + r() * 0.8;
          // now and then a bout ends with a little salute
          if (this.ring.bouts % 7 === 0) {
            this.play(a, 'victory', { onEnd: () => again(0.5, 1) });
            this.ring.next += 1.6;
            // the onlookers cheer
            for (const id of ['watch0', 'watch1']) { const w = this.held.get(id); if (w && w.mode === 'act' && w.anim === 'idle') this.play(w, 'victory', { onEnd: () => { w.next = this.t + 1; } }); }
          }
          else again(0.3, 0.6);
        },
      });
    } else if (st === 'forge') {
      if (slot?.aim === 'anvil' && r() < 0.6) this.play(a, 'attack', { onContact: () => { this.hitProp('anvil', 0.6); this.spark(PROPS.anvil.x + 2, PROPS.anvil.y - 9, 6, '#ffc060'); }, onEnd: () => again(1.5, 3.5) });
      else again(2, 4);
    } else if (st === 'sentry') {
      // on watch: a shield check now and then
      if (r() < 0.3) this.play(a, 'guard', { onEnd: () => again(4, 8) }); else again(3, 6);
    } else if (st === 'wander' || st === 'board' || st === 'watch') {
      if (st === 'wander' && r() < 0.35) a.face = a.face === 1 ? -1 : 1;
      again(2.5, 5);
    } else again(3, 6);
  }

  private hitProp(id: string, amt: number) {
    const p = (this.props[id] ??= { flash: 0, wob: 0 });
    p.flash = 1; p.wob = Math.min(1.2, p.wob + amt);
    if (id.startsWith('dummy')) this.spark(PROPS[id as PropId].x, PROPS[id as PropId].y - 26, 4, '#f4e2a0');
  }
  private shoot(a: Actor, aim: PropId) {
    const tg = PROPS[aim];
    const caster = a.k.kind === 'caster';
    const col = caster ? (PROJ_COL[CLASSES[a.k.classId]?.basic ?? ''] ?? '#9fd8ff') : '#e8dcc0';
    const x0 = a.x + 14 * a.face, y0 = a.y - 31;
    const y1 = tg.y - (aim === 'target1' ? 22 : 14) + (a.r() - 0.5) * 4;
    this.shots.push({ x0, y0, x1: tg.x - 4, y1, t: 0, dur: caster ? 0.42 : 0.24, kind: caster ? 'orb' : 'arrow', col, hit: aim });
  }
  private spark(x: number, y: number, n: number, col: string) {
    if (this.reduced || this.sparks.length > 60) return;
    for (let i = 0; i < n; i++) this.sparks.push({ x, y, vx: (Math.random() - 0.5) * 50, vy: -20 - Math.random() * 40, life: 0, max: 0.3 + Math.random() * 0.3, col, g: 120, s: 1 });
  }

  private updateFx(dt: number) {
    for (const s of this.shots) {
      s.t += dt;
      if (s.t >= s.dur) {
        this.hitProp(s.hit, 0.3);
        this.spark(s.x1, s.y1, s.kind === 'orb' ? 6 : 3, s.kind === 'orb' ? s.col : '#e8d8a0');
      }
    }
    this.shots = this.shots.filter(s => s.t < s.dur);
    for (const p of this.sparks) { p.life += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
    this.sparks = this.sparks.filter(p => p.life < p.max);
    // embers from the fire
    if (!this.reduced && Math.random() < dt * (this.lit === 'night' ? 5 : 2.5) && this.sparks.length < 60) {
      this.sparks.push({ x: PROPS.fire.x + (Math.random() - 0.5) * 6, y: PROPS.fire.y - 10, vx: (Math.random() - 0.5) * 8, vy: -18 - Math.random() * 14, life: 0, max: 0.9 + Math.random() * 0.8, col: '#ffb050', g: -4, s: 1 });
    }
    // weather
    const W = this.sky!.weather;
    if (!this.reduced && (W === 'rain' || W === 'storm' || W === 'snow')) {
      const snow = W === 'snow', n = W === 'storm' ? 90 : snow ? 60 : 60;
      while (this.drops.length < n) this.drops.push({ x: Math.random() * (CAMP_W + 40), y: Math.random() * CAMP_H, v: snow ? 12 + Math.random() * 12 : 170 + Math.random() * 80, l: snow ? 1 + (Math.random() < 0.3 ? 1 : 0) : 5 + Math.random() * 3 });
      for (const d of this.drops) {
        d.y += d.v * dt; d.x -= (snow ? 6 + Math.sin(this.t + d.v) * 6 : d.v * 0.18) * dt;
        if (d.y > CAMP_H) { d.y = -6; d.x = Math.random() * (CAMP_W + 40); }
      }
      if (W === 'storm' && Math.random() < dt * 0.08) this.flashT = 0.25;
    }
    this.flashT = Math.max(0, this.flashT - dt);
  }

  // ---------------------------------------------------------------- barks
  private updateBarks() {
    this.bubbles = this.bubbles.filter(b => { if (this.t < b.until) return true; b.el.remove(); return false; });
    if (this.t < this.nextBark || this.bubbles.length >= 2) return;
    this.nextBark = this.t + 7 + Math.random() * 9;
    const live = [...this.actors.values()].filter(a => a.mode === 'act' && a.alpha > 0.9 && a.pick && a.pick.st !== 'tent' && !this.bubbles.some(b => b.a === a));
    if (!live.length) return;
    const a = live[Math.floor(Math.random() * live.length)];
    const pool = barkPool({ st: a.pick!.st, night: !!this.night(), hurt: !!a.k.hurt, team: a.k.team, family: a.k.family }).filter(l => !this.recentBarks.includes(l));
    if (!pool.length) { this.recentBarks = []; return; }
    const line = pool[Math.floor(Math.random() * pool.length)];
    this.recentBarks.push(line);
    if (this.recentBarks.length > 14) this.recentBarks.shift();
    const el = document.createElement('div');
    el.className = 'camp-bubble';
    el.textContent = line;
    this.ov.append(el);
    const b = { a, el, until: this.t + 3.6 };
    this.bubbles.push(b);
    this.placeBubble(b);
  }
  private placeBubble(b: Bubble) {
    if (b.a.mode === 'gone' || b.a.alpha < 0.3) { b.until = 0; return; }
    b.el.style.transform = `translate(${Math.round(b.a.x * this.s)}px, ${Math.round((b.a.y - 62) * this.s)}px) translate(-50%, -100%)`;
  }
  private clearBubbles() { for (const b of this.bubbles) b.el.remove(); this.bubbles = []; }

  // ---------------------------------------------------------------- pointer
  private toWorld(e: MouseEvent): [number, number] {
    const r = this.cv.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * CAMP_W, ((e.clientY - r.top) / r.height) * CAMP_H];
  }
  private hit(x: number, y: number, touch: boolean): { a?: Actor; prop?: string } | undefined {
    const pad = touch ? 4 : 0;
    const vis = [...this.actors.values()].filter(a => a.mode !== 'inside' && a.mode !== 'gone' && a.alpha > 0.4).sort((p, q) => q.y - p.y);
    for (const a of vis) {
      const wide = a.k.family === 'mounted' ? 20 : 11;
      if (Math.abs(x - a.x) <= wide + pad && y <= a.y + 3 + pad && y >= a.y - 58 - pad) return { a };
    }
    const box = (x0: number, y0: number, x1: number, y1: number) => x >= x0 - pad && x <= x1 + pad && y >= y0 - pad && y <= y1 + pad;
    if (box(0, 34, 44, 126)) return { prop: 'gate' };
    if (box(97, 88, 124, 122)) return { prop: 'board' };
    if (box(PROPS.anvil.x - 13, 116, PROPS.anvil.x + 13, 138)) return { prop: 'anvil' };
    if (box(PROPS.banner.x - 10, 64, PROPS.banner.x + 12, 121)) return { prop: 'banner' };
    return undefined;
  }
  private onMove(e: PointerEvent) {
    if (e.pointerType === 'touch') return;
    const [x, y] = this.toWorld(e);
    this.setHover(this.hit(x, y, false));
  }
  private onClick(e: MouseEvent) {
    const [x, y] = this.toWorld(e);
    const touch = (e as PointerEvent).pointerType === 'touch' || matchMedia('(pointer: coarse)').matches;
    const h = this.hit(x, y, touch);
    if (!h) return;
    if (h.a) { this.setHover(touch ? undefined : h); this.host.openKnight(h.a.k.uuid); return; }
    if (h.prop === 'gate') this.host.goTab('tower');
    else if (h.prop === 'board') this.host.goTab('quest');
    else if (h.prop === 'anvil') this.host.goTab('smith');
    else if (h.prop === 'banner') {
      if (this.host.arenaOpen()) this.host.goTab('arena');
      else this.setHover(h);
    }
  }
  private setHover(h?: { a?: Actor; prop?: string }) {
    this.hover = h;
    this.cv.style.cursor = h ? 'pointer' : '';
    if (!h) { this.plate.classList.remove('on'); return; }
    if (h.a) {
      const k = h.a.k;
      this.plate.style.setProperty('--rc', RAR_COL[k.rarity] ?? RAR_COL[0]);
      this.plate.replaceChildren(
        Object.assign(document.createElement('b'), { textContent: k.name }),
        Object.assign(document.createElement('span'), { textContent: `${'★'.repeat(k.rarity + 1)} ${RARITY_TH[k.rarity]} • ${CLASSES[k.classId]?.nameTh ?? ''} • Lv.${k.level}${k.team ? ' • ในทัพ' : ''}${k.hurt ? ' • บาดเจ็บ' : ''}` }));
      this.placePlate();
    } else {
      const LBL: Record<string, string> = { gate: 'ประตูหอคอย → ไปหอคอย', board: 'กระดานประกาศ → ไปภารกิจ', anvil: 'ทั่งตีเหล็ก → ไปช่างตีเหล็ก',
        banner: this.host.arenaOpen() ? 'ธงอารีน่า → ไปอารีน่า' : 'ธงอารีน่า (เปิดเมื่อผ่านหอคอยชั้น 10)' };
      const pos: Record<string, [number, number]> = { gate: [24, 40], board: [110, 86], anvil: [PROPS.anvil.x, 114], banner: [PROPS.banner.x, 64] };
      this.plate.style.setProperty('--rc', '#c79a3e');
      this.plate.replaceChildren(Object.assign(document.createElement('b'), { textContent: LBL[h.prop!] }));
      const [px, py] = pos[h.prop!];
      this.plate.style.transform = this.plateXf(px, py);
    }
    this.plate.classList.add('on');
  }
  private plateXf(x: number, y: number) {
    const w = this.plate.offsetWidth || 120, sw = CAMP_W * this.s;
    const cx = Math.min(sw - w / 2 - 2, Math.max(w / 2 + 2, x * this.s));
    return `translate(${Math.round(cx)}px, ${Math.round(Math.max(2, y * this.s))}px) translate(-50%, -100%)`;
  }
  private placePlate() { const a = this.hover?.a; if (a) this.plate.style.transform = this.plateXf(a.x, Math.max(30, a.y - 60)); }

  // ---------------------------------------------------------------- painted art (optional)
  /** a delivered painting from /ui-art, or undefined (then the code-drawn stand-in is used) */
  private art(name: string): HTMLImageElement | undefined {
    if (!hasArt(name)) return undefined;
    let im = this.imgs.get(name);
    if (im === undefined) {
      im = new Image();
      im.decoding = 'async';
      im.onload = () => { if (name.startsWith('camp_bg') || name === 'camp_tent' || name === 'camp_board') this.paintBack(); };
      im.onerror = () => this.imgs.set(name, null);
      im.src = `${ART}${name}.webp`;
      this.imgs.set(name, im);
    }
    return im && im.complete && im.naturalWidth ? im : undefined;
  }
  private sheet(key: string, file: string): CanvasImageSource | undefined {
    const s = this.host.sheet(key);
    if (s) return s;
    let im = this.imgs.get('sheet:' + key);
    if (im === undefined) { im = new Image(); im.src = `assets/${file}`; this.imgs.set('sheet:' + key, im); }
    return im && im.complete && im.naturalWidth ? im : undefined;
  }

  // ---------------------------------------------------------------- drawing
  private draw() {
    const c = this.ctx, s = this.sky!;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    c.drawImage(this.bg, 0, 0);
    if (this.flashT > 0) { c.fillStyle = `rgba(220,230,255,${this.flashT * 1.2})`; c.fillRect(0, 0, this.cv.width, this.cv.height); }
    const tint = worldTint(s);
    const w = tint.length ? this.wctx : c;
    if (tint.length) { w.setTransform(1, 0, 0, 1, 0, 0); w.clearRect(0, 0, this.wl.width, this.wl.height); }
    w.setTransform(R, 0, 0, R, 0, 0);
    w.imageSmoothingEnabled = false;
    // depth-sorted world: knights and the props among them
    type D = { y: number; f: () => void };
    const list: D[] = [
      { y: PROPS.dummy1.y, f: () => this.drawDummy(w, 'dummy1') },
      { y: PROPS.dummy2.y, f: () => this.drawDummy(w, 'dummy2') },
      { y: PROPS.dummy3.y, f: () => this.drawDummy(w, 'dummy3') },
      { y: PROPS.target1.y, f: () => this.drawTarget(w) },
      { y: PROPS.target2.y, f: () => this.drawRune(w) },
      { y: PROPS.fire.y, f: () => this.drawFire(w) },
      { y: PROPS.anvil.y, f: () => this.drawAnvil(w) },
      { y: RING.front + 0.5, f: () => this.drawFrontRope(w) },
    ];
    for (const a of this.actors.values()) if (a.mode !== 'inside' && a.alpha > 0) list.push({ y: a.y, f: () => this.drawActor(w, a) });
    list.sort((p, q) => p.y - q.y);
    for (const d of list) d.f();
    if (tint.length) {
      w.setTransform(1, 0, 0, 1, 0, 0);
      w.globalCompositeOperation = 'source-atop';
      for (const [col, al] of tint) { w.fillStyle = css(hex(col), al); w.fillRect(0, 0, this.wl.width, this.wl.height); }
      w.globalCompositeOperation = 'source-over';
      c.drawImage(this.wl, 0, 0);
    }
    c.setTransform(R, 0, 0, R, 0, 0);
    this.drawLights(c);
    this.drawFx(c);
  }

  private drawActor(c: CanvasRenderingContext2D, a: Actor) {
    const m = a.meta, img = this.sheet(a.k.sprite, m.file);
    const x = Math.round(a.x), y = Math.round(a.y);
    c.globalAlpha = a.alpha;
    c.fillStyle = 'rgba(0,0,0,0.32)';
    c.beginPath(); c.ellipse(x, y + 0.5, a.k.family === 'mounted' ? 16 : 10, 2.6, 0, 0, Math.PI * 2); c.fill();
    if (img) {
      const an = m.anims[a.anim], f = this.frameOf(a);
      // a packed high detail sheet (scenes/sheets.ts): its own frame box, drawn at half size
      const k = 1 / (m.res ?? 1), [ax, ay, fw, fh, dx, dy] = an.each?.[f] ?? an.at ?? [0, an.row * m.cell, m.cell, m.cell, 0, 0];
      const sx = an.each ? ax : ax + f * fw, px = (dx - m.pivot[0]) * k, py = y + (dy - m.pivot[1]) * k;
      c.imageSmoothingEnabled = !!m.res;
      const blit = () => {
        if (a.face === 1) c.drawImage(img, sx, ay, fw, fh, x + px, py, fw * k, fh * k);
        else { c.save(); c.translate(x, 0); c.scale(-1, 1); c.drawImage(img, sx, ay, fw, fh, px, py, fw * k, fh * k); c.restore(); }
      };
      const high = a.k.rarity >= 4 && a.mode !== 'inside', ft = this.t + a.phase * 6;
      if (high) footLight(c, x, y, 60, a.k.rarity, ft, a.alpha, false);
      blit();
      if (high) footLight(c, x, y, 60, a.k.rarity, ft, a.alpha, true);
      if (this.hover?.a === a) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.28 * a.alpha; blit(); c.globalCompositeOperation = 'source-over'; c.globalAlpha = a.alpha; }
      c.imageSmoothingEnabled = false;
    }
    if (a.k.team) {
      // a small gold pennant over the formation's knights
      const px = x - 2 * a.face, py = y - 64;
      c.fillStyle = '#5a4020'; c.fillRect(px, py, 1, 9);
      c.fillStyle = '#f0c860';
      c.beginPath(); c.moveTo(px + 1, py); c.lineTo(px + 1 + 6 * a.face, py + 2); c.lineTo(px + 1, py + 4); c.fill();
    }
    c.globalAlpha = 1;
  }

  private prop(id: string) { return (this.props[id] ??= { flash: 0, wob: 0 }); }

  private drawDummy(c: CanvasRenderingContext2D, id: 'dummy1' | 'dummy2' | 'dummy3') {
    const { x, y } = PROPS[id], st = this.prop(id);
    const ang = st.wob * Math.sin(this.t * 22) * 0.12;
    c.fillStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.ellipse(x, y + 0.5, 8, 2.2, 0, 0, Math.PI * 2); c.fill();
    c.save(); c.translate(x, y); c.rotate(ang);
    const im = this.art('camp_dummy');
    if (im) { c.imageSmoothingEnabled = true; c.drawImage(im, -16, -48, 32, 48); c.imageSmoothingEnabled = false; }
    else {
      c.fillStyle = '#4a3420'; c.fillRect(-1, -36, 3, 36); // post
      c.fillStyle = '#5e4228'; c.fillRect(-9, -29, 19, 3); // arms
      c.fillStyle = '#c9a86a'; c.fillRect(-5, -33, 11, 17); // straw body
      c.fillStyle = '#a8854c'; c.fillRect(-5, -33, 2, 17); c.fillRect(-5, -21, 11, 2);
      c.fillStyle = '#9a3a2a'; c.fillRect(-1, -29, 3, 8); c.fillRect(-3, -26, 7, 2); // painted cross
      c.fillStyle = '#d6b878'; c.fillRect(-3, -41, 7, 8); // head
      c.fillStyle = '#8a6a3c'; c.fillRect(-4, -42, 9, 2);
      c.fillStyle = '#5e4228'; c.fillRect(-6, -2, 13, 2); // foot
    }
    if (st.flash > 0) { c.globalCompositeOperation = 'lighter'; c.fillStyle = `rgba(255,240,200,${st.flash * 0.55})`; c.fillRect(-6, -42, 13, 27); c.globalCompositeOperation = 'source-over'; }
    c.restore();
  }
  private drawTarget(c: CanvasRenderingContext2D) {
    const { x, y } = PROPS.target1, st = this.prop('target1');
    c.fillStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.ellipse(x, y + 0.5, 10, 2.4, 0, 0, Math.PI * 2); c.fill();
    const im = this.art('camp_target');
    if (im) { c.imageSmoothingEnabled = true; c.drawImage(im, x - 16, y - 48, 32, 48); c.imageSmoothingEnabled = false; }
    else {
      c.fillStyle = '#c9a45a'; c.fillRect(x - 8, y - 9, 16, 9); // hay bale
      c.fillStyle = '#a8843e'; c.fillRect(x - 8, y - 5, 16, 1); c.fillRect(x - 8, y - 9, 16, 1);
      c.fillStyle = '#4a3420'; c.fillRect(x + 2, y - 34, 2, 26); c.fillRect(x - 5, y - 30, 2, 22); // easel
      // the face turned toward the shooters
      const ring = (rx: number, ry: number, col: string) => { c.fillStyle = col; c.beginPath(); c.ellipse(x - 2, y - 22, rx, ry, 0, 0, Math.PI * 2); c.fill(); };
      ring(5, 11, '#e8e0cc'); ring(4, 8.5, '#b8322a'); ring(3, 6, '#e8e0cc'); ring(2, 3.5, '#b8322a'); ring(1, 1.6, '#f0c860');
    }
    if (st.flash > 0) { c.globalCompositeOperation = 'lighter'; c.fillStyle = `rgba(255,230,170,${st.flash * 0.6})`; c.beginPath(); c.ellipse(x - 2, y - 22, 6, 12, 0, 0, Math.PI * 2); c.fill(); c.globalCompositeOperation = 'source-over'; }
  }
  private drawRune(c: CanvasRenderingContext2D) {
    const { x, y } = PROPS.target2, st = this.prop('target2');
    c.fillStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.ellipse(x, y + 0.5, 9, 2.4, 0, 0, Math.PI * 2); c.fill();
    const im = this.art('camp_runestone');
    if (im) { c.imageSmoothingEnabled = true; c.drawImage(im, x - 12, y - 36, 24, 36); c.imageSmoothingEnabled = false; }
    else {
      c.fillStyle = '#5a6070'; c.beginPath(); c.moveTo(x - 7, y); c.lineTo(x - 6, y - 20); c.lineTo(x - 2, y - 27); c.lineTo(x + 4, y - 25); c.lineTo(x + 7, y - 14); c.lineTo(x + 7, y); c.fill();
      c.fillStyle = '#737a8c'; c.fillRect(x - 5, y - 20, 3, 18);
      c.fillStyle = '#3e4352'; c.fillRect(x + 4, y - 14, 3, 14);
    }
    const g = 0.35 + st.flash * 0.65 + 0.1 * Math.sin(this.t * 2);
    c.fillStyle = `rgba(127,243,255,${g})`;
    c.fillRect(x - 1, y - 19, 2, 9); c.fillRect(x - 3, y - 16, 6, 2); c.fillRect(x - 2, y - 11, 1, 2); c.fillRect(x + 1, y - 11, 1, 2);
  }
  private drawFire(c: CanvasRenderingContext2D) {
    const { x, y } = PROPS.fire;
    const im = this.art('camp_fire');
    if (im) {
      // a strip of 4 frames side by side (stones, logs and flames all painted)
      const f = this.reduced ? 0 : Math.floor(this.t * 9) % 4, fw = im.naturalWidth / 4;
      c.imageSmoothingEnabled = true; c.drawImage(im, f * fw, 0, fw, im.naturalHeight, x - 12, y - 30 + 3, 24, 30); c.imageSmoothingEnabled = false;
      return;
    }
    c.fillStyle = '#4a4a52'; // stones
    for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; c.fillRect(Math.round(x + Math.cos(a) * 9) - 2, Math.round(y + Math.sin(a) * 2.5) - 2, 4, 3); }
    c.fillStyle = '#3a2614'; c.fillRect(x - 8, y - 3, 16, 3); c.fillStyle = '#5a3a1e'; c.fillRect(x - 6, y - 5, 12, 2);
    const t = this.reduced ? 0.4 : this.t;
    const fl = (k: number) => 0.75 + 0.25 * Math.sin(t * (9 + k) + k * 1.7) * Math.sin(t * (5.3 + k * 0.7));
    const tongue = (w: number, h: number, col: string, dx: number) => { c.fillStyle = col; c.beginPath(); c.moveTo(x - w + dx, y - 3); c.quadraticCurveTo(x - w * 0.6 + dx, y - h * 0.6, x + dx + Math.sin(t * 7 + w) * 1.5, y - h); c.quadraticCurveTo(x + w * 0.6 + dx, y - h * 0.6, x + w + dx, y - 3); c.fill(); };
    tongue(7, 15 * fl(0), '#d8461c', -1);
    tongue(5, 13 * fl(1), '#ff7a20', 2);
    tongue(4, 10 * fl(2), '#ffb040', 0);
    tongue(2, 6 * fl(3), '#fff0b0', 0.5);
  }
  private drawAnvil(c: CanvasRenderingContext2D) {
    const { x, y } = PROPS.anvil, st = this.prop('anvil');
    c.fillStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.ellipse(x, y + 0.5, 9, 2.2, 0, 0, Math.PI * 2); c.fill();
    const im = this.art('camp_anvil');
    if (im) { c.imageSmoothingEnabled = true; c.drawImage(im, x - 12, y - 18, 24, 18); c.imageSmoothingEnabled = false; }
    else {
      c.fillStyle = '#5a3e24'; c.fillRect(x - 5, y - 8, 10, 8); // stump
      c.fillStyle = '#6e5030'; c.fillRect(x - 5, y - 8, 10, 1);
      c.fillStyle = '#2c2f38'; c.fillRect(x - 3, y - 11, 6, 3); c.fillRect(x - 8, y - 14, 15, 3); // body and face
      c.fillStyle = '#2c2f38'; c.beginPath(); c.moveTo(x + 7, y - 14); c.lineTo(x + 11, y - 13); c.lineTo(x + 7, y - 11); c.fill(); // horn
      c.fillStyle = '#6a7080'; c.fillRect(x - 8, y - 14, 15, 1);
    }
    if (st.flash > 0) { c.globalCompositeOperation = 'lighter'; c.fillStyle = `rgba(255,190,90,${st.flash * 0.7})`; c.fillRect(x - 8, y - 15, 16, 3); c.globalCompositeOperation = 'source-over'; }
  }
  private drawFrontRope(c: CanvasRenderingContext2D) {
    const y = RING.front, x0 = RING.x0, x1 = RING.x1;
    c.fillStyle = '#4a3420'; c.fillRect(x0 - 1, y - 14, 3, 14); c.fillRect(x1 - 1, y - 14, 3, 14);
    c.fillStyle = '#c8a870';
    for (let x = x0 + 2; x < x1 - 1; x++) { const sag = Math.sin(((x - x0) / (x1 - x0)) * Math.PI); c.fillRect(x, Math.round(y - 12 + sag * 2), 1, 1); c.fillRect(x, Math.round(y - 7 + sag * 1.5), 1, 1); }
  }

  private drawLights(c: CanvasRenderingContext2D) {
    const lit = this.lit, W = this.sky!.weather;
    const k = lit === 'night' ? 1 : lit === 'dusk' ? 0.55 : 0.16;
    const glow = (x: number, y: number, r: number, col: RGB, a: number) => {
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, css(col, a)); g.addColorStop(1, css(col, 0));
      c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
    };
    c.globalCompositeOperation = 'lighter';
    const f = this.reduced ? 1 : 0.85 + 0.15 * Math.sin(this.t * 11) * Math.sin(this.t * 4.3);
    glow(PROPS.fire.x, PROPS.fire.y - 8, 70 * (0.6 + 0.4 * k), [255, 140, 50], 0.42 * k * f + 0.06);
    glow(PROPS.fire.x, PROPS.fire.y - 6, 18, [255, 200, 120], 0.35 * f);
    if (k > 0.3) {
      glow(PROPS.furnace.x - 4, PROPS.furnace.y - 6, 30, [255, 120, 40], 0.35 * k * f);
      for (const [lx, ly] of [[95, 98], [LANTERN_R, 98], [40, 90]]) glow(lx, ly, 22, [255, 190, 90], 0.4 * k * (0.9 + 0.1 * Math.sin(this.t * 6 + lx)));
    }
    if (W === 'fog') { c.globalCompositeOperation = 'source-over'; const g = c.createLinearGradient(0, 70, 0, CAMP_H); const col: RGB = lit === 'night' ? [60, 70, 92] : [200, 206, 214]; g.addColorStop(0, css(col, 0)); g.addColorStop(0.5, css(col, 0.28)); g.addColorStop(1, css(col, 0.12)); c.fillStyle = g; c.fillRect(0, 0, CAMP_W, CAMP_H); }
    c.globalCompositeOperation = 'source-over';
  }

  private drawFx(c: CanvasRenderingContext2D) {
    for (const s of this.shots) {
      const u = s.t / s.dur, x = s.x0 + (s.x1 - s.x0) * u, y = s.y0 + (s.y1 - s.y0) * u - Math.sin(u * Math.PI) * (s.kind === 'arrow' ? 4 : 2);
      if (s.kind === 'arrow') {
        c.fillStyle = s.col; c.fillRect(Math.round(x) - 5, Math.round(y), 6, 1);
        c.fillStyle = '#ffffff'; c.fillRect(Math.round(x) - 6, Math.round(y) - 1, 2, 1); c.fillRect(Math.round(x) - 6, Math.round(y) + 1, 2, 1);
      } else {
        c.globalCompositeOperation = 'lighter';
        const g = c.createRadialGradient(x, y, 0, x, y, 6); g.addColorStop(0, s.col); g.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = g; c.fillRect(x - 6, y - 6, 12, 12);
        c.fillStyle = '#ffffff'; c.fillRect(Math.round(x) - 1, Math.round(y) - 1, 2, 2);
        c.globalCompositeOperation = 'source-over';
      }
    }
    c.globalCompositeOperation = 'lighter';
    for (const p of this.sparks) { c.globalAlpha = 1 - p.life / p.max; c.fillStyle = p.col; c.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s); }
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
    const W = this.sky!.weather;
    if (this.drops.length) {
      const snow = W === 'snow';
      c.fillStyle = snow ? 'rgba(240,246,255,0.85)' : this.lit === 'night' ? 'rgba(150,170,210,0.35)' : 'rgba(200,215,235,0.45)';
      for (const d of this.drops) {
        if (snow) c.fillRect(Math.round(d.x), Math.round(d.y), d.l, d.l);
        else for (let i = 0; i < d.l; i++) c.fillRect(Math.round(d.x + i * 0.2), Math.round(d.y + i), 1, 1);
      }
    }
  }

  // ---------------------------------------------------------------- the back layer (once per sky state)
  private paintBack() {
    const s = this.sky;
    if (!s) return;
    const c = this.bg.getContext('2d')!;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, this.bg.width, this.bg.height);
    c.setTransform(R, 0, 0, R, 0, 0);
    c.imageSmoothingEnabled = true;
    const painted = this.art(`camp_bg_${this.lit}`);
    if (painted) c.drawImage(painted, 0, 0, CAMP_W, CAMP_H); // a painting carries its own light
    else { this.paintSky(c, s); this.paintFar(c, s); }
    // the camp itself (ground, palisade, tents...) is drawn in daylight colours, then takes the same tint as the knights
    const w = this.wctx;
    w.setTransform(1, 0, 0, 1, 0, 0);
    w.clearRect(0, 0, this.wl.width, this.wl.height);
    w.setTransform(R, 0, 0, R, 0, 0);
    w.imageSmoothingEnabled = false;
    if (!painted) this.paintGround(w, s);
    this.paintBackProps(w, s, !!painted);
    w.setTransform(1, 0, 0, 1, 0, 0);
    w.globalCompositeOperation = 'source-atop';
    for (const [col, al] of worldTint(s)) { w.fillStyle = css(hex(col), al); w.fillRect(0, 0, this.wl.width, this.wl.height); }
    w.globalCompositeOperation = 'source-over';
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(this.wl, 0, 0);
    // lit windows and lanterns stay bright through the night tint
    c.setTransform(R, 0, 0, R, 0, 0);
    if (s.time !== 'day') {
      c.fillStyle = '#ffd070';
      for (const lx of [95, LANTERN_R]) c.fillRect(lx - 1, 96, 3, 3);
      c.fillStyle = '#ffc060'; c.fillRect(39, 87, 4, 3);
      if (!painted) { c.fillStyle = '#ff8a30'; c.fillRect(PROPS.furnace.x - 5, PROPS.furnace.y - 10, 10, 6); }
      // lamplight inside the tents
      if (s.time === 'night' && !this.art('camp_tent')) for (const t of [PROPS.tentL, PROPS.tentR]) { c.fillStyle = 'rgba(255,170,80,0.5)'; c.beginPath(); c.moveTo(t.x - 6, t.y); c.lineTo(t.x, t.y - 18); c.lineTo(t.x + 6, t.y); c.fill(); }
    }
    if (!this.running) this.draw();
  }

  private paintSky(c: CanvasRenderingContext2D, s: SkyState) {
    const [top, mid, low] = skyCols(s);
    const g = c.createLinearGradient(0, 0, 0, 110);
    g.addColorStop(0, css(top)); g.addColorStop(0.55, css(mid)); g.addColorStop(1, css(low));
    c.fillStyle = g; c.fillRect(0, 0, CAMP_W, 112);
    const r = campRng(77);
    if (s.time === 'night' && (s.weather === 'clear' || s.weather === 'snow' || s.event)) {
      for (let i = 0; i < 70; i++) { c.fillStyle = `rgba(230,236,255,${0.3 + r() * 0.6})`; c.fillRect(Math.floor(r() * CAMP_W), Math.floor(r() * 70), 1, 1); }
      const full = s.event === 'loykrathong';
      const halo = c.createRadialGradient(520, 26, 0, 520, 26, 22);
      halo.addColorStop(0, 'rgba(200,215,255,0.28)'); halo.addColorStop(1, 'rgba(200,215,255,0)');
      c.fillStyle = halo; c.fillRect(498, 4, 44, 44);
      c.fillStyle = '#e8eeff'; c.beginPath(); c.arc(520, 26, 7, 0, Math.PI * 2); c.fill();
      // a crescent: the dark limb in the sky's own colour at that height
      if (!full) { c.fillStyle = css(mix(top, mid, 0.42)); c.beginPath(); c.arc(523.5, 23.5, 6.2, 0, Math.PI * 2); c.fill(); }
    } else if (s.time !== 'night' && s.weather === 'clear') {
      const sx = s.time === 'dawn' ? 120 : s.time === 'dusk' ? 560 : 470, sy = s.time === 'day' ? 22 : 70;
      const gg = c.createRadialGradient(sx, sy, 0, sx, sy, 40);
      gg.addColorStop(0, 'rgba(255,248,220,0.7)'); gg.addColorStop(1, 'rgba(255,248,220,0)');
      c.fillStyle = gg; c.fillRect(sx - 40, sy - 40, 80, 80);
      c.fillStyle = s.time === 'day' ? '#fffbe8' : '#ffd8a0'; c.beginPath(); c.arc(sx, sy, 7, 0, Math.PI * 2); c.fill();
    }
    // a few flat clouds
    if (s.weather !== 'clear' || s.time === 'day') {
      const cc = mix(mid, s.time === 'night' ? [40, 44, 60] : [255, 255, 255], s.weather === 'clear' ? 0.55 : 0.25);
      const n = s.weather === 'clear' ? 4 : 9;
      for (let i = 0; i < n; i++) {
        const x = r() * CAMP_W, y = 8 + r() * 46, w = 30 + r() * 60;
        c.fillStyle = css(cc, s.weather === 'clear' ? 0.55 : 0.7);
        c.fillRect(Math.round(x), Math.round(y), Math.round(w), 3);
        c.fillRect(Math.round(x + w * 0.2), Math.round(y - 3), Math.round(w * 0.5), 3);
      }
    }
  }

  private paintFar(c: CanvasRenderingContext2D, s: SkyState) {
    const [, mid, low] = skyCols(s);
    const night = s.time === 'night';
    const far = mix(low, mid, 0.5), dark = night ? [10, 12, 24] as RGB : [40, 48, 70] as RGB;
    const r = campRng(5);
    // two ranges of hills
    for (const [k, base, amp] of [[0.35, 92, 14], [0.6, 100, 10]] as const) {
      c.fillStyle = css(mix(far, dark, k));
      c.beginPath(); c.moveTo(0, 112);
      let y: number = base;
      for (let x = 0; x <= CAMP_W; x += 8) { y = Math.max(base - amp, Math.min(base + 4, y + (r() - 0.5) * 7)); c.lineTo(x, y); }
      c.lineTo(CAMP_W, 112); c.fill();
    }
    // the soul tower in the distance, behind the gate
    const tc = mix(far, dark, 0.75);
    c.fillStyle = css(tc);
    c.fillRect(52, 18, 16, 80); c.fillRect(49, 30, 22, 4); c.fillRect(48, 60, 24, 4);
    c.beginPath(); c.moveTo(50, 18); c.lineTo(60, 2); c.lineTo(70, 18); c.fill();
    for (let i = 0; i < 4; i++) c.fillRect(52 + i * 5, 14, 2, 4);
    const win = night ? 'rgba(255,200,110,0.95)' : s.time === 'day' ? 'rgba(255,240,200,0.0)' : 'rgba(255,190,120,0.6)';
    c.fillStyle = win;
    for (const [wx, wy] of [[58, 24], [61, 40], [57, 52], [62, 70], [58, 84]]) c.fillRect(wx, wy, 2, 3);
    if (night) { const g = c.createRadialGradient(60, 10, 0, 60, 10, 14); g.addColorStop(0, 'rgba(127,243,255,0.5)'); g.addColorStop(1, 'rgba(127,243,255,0)'); c.fillStyle = g; c.fillRect(46, -4, 28, 28); }
    // a line of pines just beyond the palisade (snow-capped in winter)
    const pine = mix(far, dark, 0.88), cap = s.season === 'winter' ? mix([232, 238, 246], dark, night ? 0.6 : 0.1) : undefined;
    for (let x = 30; x < CAMP_W + 8; x += 5 + Math.floor(r() * 7)) {
      const ph = 10 + Math.floor(r() * 14), base = 98;
      c.fillStyle = css(pine);
      c.beginPath(); c.moveTo(x - ph * 0.32, base); c.lineTo(x, base - ph); c.lineTo(x + ph * 0.32, base); c.fill();
      if (cap) { c.fillStyle = css(cap); c.beginPath(); c.moveTo(x - 2, base - ph + 5); c.lineTo(x, base - ph); c.lineTo(x + 2, base - ph + 5); c.fill(); }
    }
  }

  private paintGround(c: CanvasRenderingContext2D, s: SkyState) {
    const gcol = SEASON_GROUND[s.season];
    const r = campRng(11);
    // palisade
    for (let x = 40; x < CAMP_W; x += 6) {
      const top = 80 + Math.floor(r() * 5);
      c.fillStyle = (x / 6) % 2 ? '#5a3e24' : '#4e3520';
      c.fillRect(x, top, 6, 114 - top);
      c.fillStyle = '#6e4e30'; c.fillRect(x, top, 1, 114 - top);
      c.fillStyle = '#4e3520'; c.beginPath(); c.moveTo(x, top); c.lineTo(x + 3, top - 4); c.lineTo(x + 6, top); c.fill();
    }
    c.fillStyle = '#3e2a18'; c.fillRect(40, 96, CAMP_W - 40, 3);
    // the order's pennants hung on the palisade
    for (const [px, col] of [[160, '#2d3f73'], [338, '#7a2a2a'], [420, '#2d3f73'], [600, '#7a2a2a']] as const) {
      c.fillStyle = col; c.fillRect(px - 4, 86, 9, 13);
      c.beginPath(); c.moveTo(px - 4, 99); c.lineTo(px, 103); c.lineTo(px + 5, 99); c.fill();
      c.fillStyle = '#f0c860'; c.fillRect(px - 4, 86, 9, 1); c.fillRect(px, 90, 1, 6); c.fillRect(px - 2, 92, 5, 1);
    }
    if (s.season === 'winter') { c.fillStyle = '#e8eef6'; for (let x = 40; x < CAMP_W; x += 6) c.fillRect(x, 79 + Math.floor(campRng(x)() * 5), 6, 2); }
    // ground band
    c.fillStyle = gcol.dirt; c.fillRect(0, 110, CAMP_W, 50);
    c.fillStyle = gcol.grass; c.fillRect(0, 110, CAMP_W, 12); c.fillRect(0, 150, CAMP_W, 10);
    // a trodden path along the middle
    c.fillStyle = gcol.path;
    for (let x = 0; x < CAMP_W; x += 4) c.fillRect(x, 126 + Math.round(Math.sin(x / 50) * 2), 4, 14);
    c.fillStyle = 'rgba(0,0,0,0.18)'; c.fillRect(0, 110, CAMP_W, 3);
    for (let i = 0; i < 160; i++) {
      const x = Math.floor(r() * CAMP_W), y = 111 + Math.floor(r() * 48);
      if (y > 124 && y < 142 && r() < 0.8) continue;
      c.fillStyle = r() < 0.08 ? gcol.speck[Math.floor(r() * gcol.speck.length)] : gcol.tuft;
      c.fillRect(x, y, 1, 2); if (r() < 0.5) c.fillRect(x + 1, y + 1, 1, 1);
    }
    // sand inside the sparring ring
    c.fillStyle = s.season === 'winter' ? 'rgba(160,150,130,0.55)' : 'rgba(210,180,120,0.5)';
    c.beginPath(); c.ellipse(PROPS.ring.x, PROPS.ring.y + 1, 32, 11, 0, 0, Math.PI * 2); c.fill();
  }

  /** the static props that stand behind every knight (also over a painted background, unless painted themselves) */
  private paintBackProps(c: CanvasRenderingContext2D, s: SkyState, painted: boolean) {
    const night = s.time === 'night';
    if (!painted) {
      this.paintGate(c, night);
      // furnace and weapon rack by the forge
      const fx = PROPS.furnace.x, fy = PROPS.furnace.y;
      c.fillStyle = '#4a4650'; c.fillRect(fx - 11, fy - 24, 22, 24); c.fillStyle = '#5c5864'; c.fillRect(fx - 11, fy - 24, 22, 2);
      c.fillStyle = '#3a3640'; c.fillRect(fx - 4, fy - 40, 8, 16);
      c.fillStyle = '#1a1010'; c.fillRect(fx - 6, fy - 13, 12, 9);
      c.fillStyle = night ? '#ff8a30' : '#d0521c'; c.fillRect(fx - 5, fy - 10, 10, 6);
      c.fillStyle = '#4a3420'; c.fillRect(fx + 14, fy - 22, 2, 22); c.fillRect(fx + 26, fy - 22, 2, 22); c.fillRect(fx + 13, fy - 18, 16, 2);
      c.fillStyle = '#a8b0c0'; for (let i = 0; i < 4; i++) c.fillRect(fx + 16 + i * 3, fy - 30, 1, 28);
      // barrels and crates
      for (const [bx, by] of [[550, 116], [559, 116], [30, 140]] as const) { c.fillStyle = '#6a4a2a'; c.fillRect(bx - 4, by - 10, 8, 10); c.fillStyle = '#3e2a18'; c.fillRect(bx - 4, by - 8, 8, 1); c.fillRect(bx - 4, by - 3, 8, 1); }
      c.fillStyle = '#7a5a34'; c.fillRect(150, 108, 12, 9); c.fillStyle = '#5a4020'; c.fillRect(150, 108, 12, 1); c.fillRect(155, 108, 1, 9);
      // lantern posts by the tents
      for (const lx of [95, LANTERN_R]) { c.fillStyle = '#3a2a1a'; c.fillRect(lx, 98, 1, 20); c.fillStyle = night || s.time !== 'day' ? '#ffd070' : '#8a7a5a'; c.fillRect(lx - 1, 96, 3, 3); }
    }
    this.paintTent(c, PROPS.tentL.x, PROPS.tentL.y, '#2d3f73', '#1e2a50', '#f0c860', night);
    this.paintTent(c, PROPS.tentR.x, PROPS.tentR.y, '#7a2a2a', '#561c1c', '#f0c860', night);
    this.paintBoard(c);
    this.paintBanner(c);
    // back half of the sparring ring: posts and two ropes
    const y = RING.back, x0 = RING.x0, x1 = RING.x1;
    c.fillStyle = '#4a3420'; c.fillRect(x0 - 1, y - 13, 3, 13); c.fillRect(x1 - 1, y - 13, 3, 13);
    c.fillStyle = '#b09060';
    for (let x = x0 + 2; x < x1 - 1; x++) { c.fillRect(x, y - 11, 1, 1); c.fillRect(x, y - 6, 1, 1); }
    for (let i = 0; i <= 10; i++) { const yy = y + (RING.front - y) * (i / 10); c.fillRect(x0 - 1 - i * 0.2, Math.round(yy - 11), 1, 1); c.fillRect(x1 + 1 + i * 0.2, Math.round(yy - 11), 1, 1); }
  }

  private paintGate(c: CanvasRenderingContext2D, night: boolean) {
    c.fillStyle = '#5a5a66'; c.fillRect(0, 40, 42, 86);
    c.fillStyle = '#6c6c78'; c.fillRect(0, 40, 42, 2); for (let x = 0; x < 42; x += 8) c.fillRect(x, 34, 5, 6);
    c.fillStyle = '#4a4a56'; for (let yy = 46; yy < 124; yy += 7) for (let x = (yy / 7) % 2 ? 0 : 4; x < 42; x += 9) c.fillRect(x, yy, 7, 1);
    c.fillStyle = '#14141c'; c.fillRect(9, 84, 22, 42); c.beginPath(); c.arc(20, 84, 11, Math.PI, 0); c.fill();
    c.fillStyle = '#3a3a44'; for (let x = 11; x < 31; x += 4) c.fillRect(x, 76, 1, 30); c.fillRect(9, 92, 22, 1); c.fillRect(9, 100, 22, 1);
    c.fillStyle = '#7a2a2a'; c.fillRect(33, 52, 7, 14); c.fillStyle = '#f0c860'; c.fillRect(35, 56, 3, 3);
    c.fillStyle = '#3a2a1a'; c.fillRect(40, 90, 2, 6); c.fillStyle = night ? '#ffc060' : '#e07a30'; c.fillRect(39, 87, 4, 3);
  }
  private paintTent(c: CanvasRenderingContext2D, x: number, y: number, col: string, shade: string, trim: string, night: boolean) {
    const im = this.art('camp_tent');
    if (im) { c.imageSmoothingEnabled = true; c.drawImage(im, x - 30, y - 48, 60, 48); c.imageSmoothingEnabled = false; return; }
    c.fillStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.ellipse(x, y + 1, 30, 3, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = col; c.beginPath(); c.moveTo(x - 28, y); c.lineTo(x, y - 38); c.lineTo(x + 28, y); c.fill();
    c.fillStyle = shade; c.beginPath(); c.moveTo(x, y - 38); c.lineTo(x + 28, y); c.lineTo(x + 8, y); c.fill();
    c.fillStyle = trim; for (let i = -26; i < 26; i += 4) c.fillRect(x + i, y - 3, 2, 2);
    c.fillStyle = night ? '#3a2a18' : '#0e0a10'; c.beginPath(); c.moveTo(x - 8, y); c.lineTo(x, y - 22); c.lineTo(x + 8, y); c.fill();
    c.fillStyle = '#3a2a1a'; c.fillRect(x, y - 46, 1, 9);
    c.fillStyle = trim; c.fillRect(x + 1, y - 46, 5, 3);
  }
  private paintBoard(c: CanvasRenderingContext2D) {
    const { x, y } = PROPS.board;
    const im = this.art('camp_board');
    if (im) { c.imageSmoothingEnabled = true; c.drawImage(im, x - 16, y - 36, 32, 36); c.imageSmoothingEnabled = false; return; }
    c.fillStyle = '#4a3420'; c.fillRect(x - 9, y - 30, 2, 30); c.fillRect(x + 7, y - 30, 2, 30);
    c.fillStyle = '#6e5030'; c.fillRect(x - 11, y - 30, 22, 16); c.fillStyle = '#5a3e24'; c.fillRect(x - 12, y - 32, 24, 3);
    c.fillStyle = '#e8dcc0'; c.fillRect(x - 9, y - 27, 6, 7); c.fillRect(x - 1, y - 28, 5, 6); c.fillRect(x + 5, y - 26, 4, 8); c.fillRect(x - 6, y - 19, 7, 4);
    c.fillStyle = '#b83a2a'; c.fillRect(x + 1, y - 24, 2, 2);
    c.fillStyle = '#8a7a5a'; c.fillRect(x - 8, y - 25, 4, 1); c.fillRect(x - 8, y - 23, 3, 1); c.fillRect(x + 6, y - 23, 2, 1);
  }
  private paintBanner(c: CanvasRenderingContext2D) {
    const { x, y } = PROPS.banner;
    const open = this.host.arenaOpen();
    c.fillStyle = '#3a2a1a'; c.fillRect(x, y - 52, 2, 52); c.fillRect(x - 8, y - 50, 18, 2);
    c.fillStyle = '#f0c860'; c.fillRect(x, y - 55, 2, 3);
    c.fillStyle = open ? '#8a2020' : '#4a3a3a'; c.fillRect(x - 7, y - 48, 16, 22);
    c.beginPath(); c.moveTo(x - 7, y - 26); c.lineTo(x + 1, y - 21); c.lineTo(x + 9, y - 26); c.fill();
    c.fillStyle = open ? '#f0c860' : '#8a7a6a';
    for (let i = 0; i < 9; i++) { c.fillRect(x - 4 + i, y - 44 + i, 1, 1); c.fillRect(x + 5 - i, y - 44 + i, 1, 1); }
    c.fillRect(x - 7, y - 48, 16, 1);
  }
}
