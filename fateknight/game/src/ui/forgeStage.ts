/**
 * The forge stage of the Blacksmith tab: the master smith behind the anvil, the chosen item laid on the
 * anvil's top face, and the strike sequence for enhancing and fusing.
 *
 * Everything is placed from the anchors in forgeArt.ts on a 360x300 design box (percentages, so it scales
 * with the panel): the anvil's face centre sits right under the strike pose's hammer sole, so every blow
 * lands on the item at any panel size. It is animated with the Web Animations API on a timeline that starts
 * at `fx.t0`: a re-render rebuilds the stage and seeks to the same moment, so the show never restarts. The
 * result is applied BEFORE the show (profile.enhance / profile.fuse); the show only replays it, and the
 * panel holds the old values until `reveal` (see countUp).
 */
import './forge.css';
import type { Item } from '../core/items';
import { ANVIL, FX, itemImg, liesFlat, SMITH } from './forgeArt';

const W = 360, H = 300;
/** the smith's height and top edge in the design box (his soles end just above the stage's lower edge) */
const SH = 294, TOP = 4;
/** the face centre sits this far below the hammer's sole, so the head comes down onto the item */
const LIFT = 4;
/** fusion materials hover here (design px from the face centre) before they fly in */
const MAT_AT = [[46, -98], [100, -58]];
const MAT_W = 52;
/** the strike pose's hammer head (and the end of its handle), in the pose's own box: drawn again in front of a laid weapon */
const HEAD_CLIP = 'inset(44% 0 29% 73%)';
/** hit colour of a failed refine attempt */
const FAIL_QC = '#ff4a3a';

/** beats of one blow (ms relative to the impact) */
const RAISE = 420, SWING = 80, HOLD = 130, RECOIL = 260, GAP = 680;

export interface ForgeShow {
  kind: 'enhance' | 'fuse';
  t0: number;
  strikes: number;
  /** "+3" or the new quality name */
  label: string;
  /** quality colour of the result */
  qc: string;
  /** quality colour before (fusion): the item keeps it until the reveal */
  qcFrom?: string;
  /** fusion: the consumed materials' icons and quality colours */
  mats?: { img: string; qc: string }[];
  /** a refine attempt that failed: no light pillar, a red flash, the item shudders and keeps its colour */
  fail?: boolean;
}
export interface ShowTimes { impacts: number[]; reveal: number; end: number; flyEnd: number }

export const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
export const strikesForPlus = (plus: number) => plus >= 4 ? 3 : plus >= 2 ? 2 : 1;
/** refine attempts above the safe levels take one more blow (+6 and up: 4) */
export const strikesForRefine = (to: number) => (to > 5 ? 4 : strikesForPlus(to));

/** when each thing happens (ms from t0). Reduced motion: a single flash and the result. */
export function showTimes(fx: Pick<ForgeShow, 'kind' | 'strikes'>, reduced = reducedMotion()): ShowTimes {
  if (reduced) return { impacts: [], reveal: 80, end: 1100, flyEnd: 0 };
  const flyEnd = fx.kind === 'fuse' ? 820 : 0;
  const start = flyEnd + 380; // the item is laid down, the smith takes his breath
  const impacts = Array.from({ length: fx.strikes }, (_, i) => start + RAISE + i * GAP);
  const reveal = impacts[impacts.length - 1] + 300;
  return { impacts, reveal, end: reveal + 1500, flyEnd };
}

/**
 * Show `from` until `at` (a performance.now() time), then count up to `to` over `ms`. Time based, so a
 * re-render picks the count up where it was. `fmt` formats the number.
 */
export function countUp(node: HTMLElement, from: number, to: number, at: number, ms = 650, fmt: (n: number) => string = String) {
  const tick = () => {
    const k = Math.max(0, Math.min(1, (performance.now() - at) / ms));
    const e = 1 - (1 - k) ** 3;
    node.textContent = fmt(Math.round(from + (to - from) * e));
    if (k < 1 && (node.isConnected || performance.now() < at)) requestAnimationFrame(tick);
  };
  tick();
}

// ------------------------------------------------------------------ layout (design px)
function layout() {
  const sw = SH * SMITH.aspect;
  const f = ANVIL.face;
  const fy = TOP + SMITH.impact.y * SH + LIFT;
  // the anvil stands nearer the viewer than the smith: its face at the blow's height, its stump cut a little by the stage edge
  const aw = Math.min(170, (H + 22 - fy) / Math.max(0.2, ANVIL.base - f.y));
  const faceW = aw * f.w;
  const right = (1 - f.x) * aw;
  const span = SMITH.impact.x * sw + right; // smith's left edge -> anvil's right edge
  const left = (W - span) / 2;
  const fx = left + SMITH.impact.x * sw;
  return { sw, left, fx, fy, aw, faceW, ax: fx - f.x * aw, ay: fy - f.y * aw / ANVIL.aspect };
}
type Layout = ReturnType<typeof layout>;
const pctX = (v: number) => `${(v / W) * 100}%`;
const pctY = (v: number) => `${(v / H) * 100}%`;

function el(tag: string, cls: string, style = '', ...kids: (Node | string | null)[]): HTMLElement {
  const e = document.createElement(tag);
  e.className = cls;
  if (style) e.setAttribute('style', style);
  for (const k of kids) if (k !== null) e.append(k);
  return e;
}
function img(cls: string, src: string, style = ''): HTMLImageElement {
  const i = el('img', cls, style) as HTMLImageElement;
  i.src = src; i.alt = ''; i.draggable = false;
  return i;
}
/** an fx image whose anchor (0..1 of its box) is pinned to the design point (x, y) */
function anchored(cls: string, src: string, x: number, y: number, w: number, at: { x: number; y: number }) {
  return img(cls, src, `left:${pctX(x)};top:${pctY(y)};width:${pctX(w)};translate:-${at.x * 100}% -${at.y * 100}%;transform-origin:${at.x * 100}% ${at.y * 100}%`);
}

/** the laid item: weapons lie flat along the face (turned level and squashed into the face's perspective), the rest stand on it */
function laidItem(it: Item, L: Layout, qc: string): HTMLElement {
  const flat = liesFlat(it);
  const s = L.faceW * (flat ? 0.8 : it.slot === 'ring' ? 0.46 : it.slot === 'boots' ? 0.52 : 0.6);
  return el('div', 'fs-item' + (flat ? ' flat' : ' stand'),
    `left:${pctX(L.fx)};top:${pctY(L.fy)};width:${pctX(s)};--qc:${qc}`,
    el('div', 'fs-shadow'),
    el('div', 'fs-lay', '', img('fs-icon', itemImg(it))));
}

export interface StageOpts {
  item?: Item;
  /** quality colour of the item on the anvil */
  qc: string;
  /** fusion preview: the chosen materials hover beside the anvil */
  hover?: { img: string; qc: string }[];
  show?: ForgeShow;
  onSkip?: () => void;
  caption?: string;
}

export function forgeStage(o: StageOpts): HTMLElement {
  const L = layout();
  const play = !!o.show;
  const fx = o.show;
  const qcFrom = fx?.qcFrom ?? fx?.qc ?? o.qc;
  const world = el('div', 'fs-world');
  const stage = el('div', 'fstage' + (play ? ' play' : '') + (o.item ? '' : ' bare'), `--qc:${qcFrom}`, world);
  if (play && o.onSkip) { stage.addEventListener('click', o.onSkip); stage.title = 'แตะเพื่อข้าม'; }

  world.append(el('div', 'fs-floor'));
  // the smith: three stacked poses (idle breathing on the wrapper)
  const box = `left:${pctX(L.left)};top:${pctY(TOP)};width:${pctX(L.sw)};height:${pctY(SH)}`;
  const smith = el('div', 'fs-smith', box, img('fs-pose idle', SMITH.idle), img('fs-pose raise', SMITH.raise), img('fs-pose strike', SMITH.strike));
  world.append(smith);
  const anvilGlow = img('fs-glow', FX.glow, `left:${pctX(L.fx)};top:${pctY(L.fy)};width:${pctX(L.faceW * 1.5)}`);
  world.append(img('fs-anvil', ANVIL.src, `left:${pctX(L.ax)};top:${pctY(L.ay)};width:${pctX(L.aw)}`), anvilGlow);
  const item = o.item ? laidItem(o.item, L, qcFrom) : null;
  if (item) world.append(item);
  // a weapon lies flat, so the hammer head comes down in FRONT of it: the strike pose's head again, above the item
  const front = play && o.item && liesFlat(o.item) ? el('div', 'fs-smith front', box, img('fs-pose strike', SMITH.strike, `clip-path:${HEAD_CLIP}`)) : null;
  if (front) world.append(front);
  // fusion: materials hover above the anvil (preview), or fly into the item (show)
  const mats = (fx?.mats ?? o.hover ?? []).map((m, i) => el('div', `fs-mat m${i}`,
    `left:${pctX(L.fx + MAT_AT[i][0])};top:${pctY(L.fy + MAT_AT[i][1])};width:${pctX(MAT_W)};--qc:${m.qc}`, img('', m.img)));
  world.append(...mats);
  if (!o.item && o.caption) stage.append(el('div', 'fs-cap', '', o.caption));
  if (!fx) return stage;

  // ---------------------------------------------------------------- the show
  const reduced = reducedMotion();
  const T = showTimes(fx, reduced);
  const sparkW = L.faceW * 1.7, pillarW = L.faceW * 1.45;
  const spark = anchored('fs-spark', FX.strike, L.fx, L.fy, sparkW, FX.strikeAt);
  const pillar = anchored('fs-pillar', FX.plus, L.fx, L.fy + 6, pillarW, FX.plusAt);
  // a failed refine: the hit colour is red and the item ends in its own colour again
  const hitQc = fx.fail ? FAIL_QC : fx.qc, endQc = fx.fail ? qcFrom : fx.qc;
  const num = el('div', 'fs-num' + (fx.kind === 'fuse' ? ' q' : '') + (fx.fail ? ' fail' : ''), `left:${pctX(L.fx)};top:${pctY(L.fy - pillarW * 0.72)};--qc:${hitQc}`, fx.label);
  const flash = el('div', 'fs-flash', `--qc:${hitQc};--fx:${pctX(L.fx)};--fy:${pctY(L.fy)}`);
  world.append(pillar, spark);
  stage.append(num, flash);

  const elapsed = Math.max(0, performance.now() - fx.t0);
  // fill 'forwards' (not 'both'): several timed bursts share one element, and a later one's backward fill would hide an earlier one
  const run = (e: Element, kf: Keyframe[], ms: number, delay = 0, easing = 'linear', fill: FillMode = 'forwards') => {
    const a = e.animate(kf, { duration: ms, delay, easing, fill });
    a.currentTime = elapsed;
  };
  const glow = (c: string, b: number, r: number) => `brightness(${b}) drop-shadow(0 0 ${r}px ${c})`;

  if (reduced) {
    run(flash, [{ opacity: 0 }, { opacity: 0.7 }, { opacity: 0 }], 600);
    run(num, [{ opacity: 0 }, { opacity: 1, offset: 0.1 }, { opacity: 1, offset: 0.85 }, { opacity: 0 }], T.end);
    if (item) run(item.querySelector('.fs-icon')!, [{ filter: glow(hitQc, 1.8, 10) }, { filter: glow(endQc, 1, 4) }], 800);
    return stage;
  }
  const at = (t: number) => Math.max(0, Math.min(1, t / T.end));

  // smith poses: idle -> (raise -> strike) x N -> idle after the reveal
  const changes: [number, 'idle' | 'raise' | 'strike'][] = [[0, 'idle']];
  T.impacts.forEach((t, i) => {
    changes.push([t - RAISE, 'raise'], [t - SWING, 'strike']);
    if (i === T.impacts.length - 1) changes.push([T.reveal + 1000, 'idle']);
  });
  for (const pose of ['idle', 'raise', 'strike'] as const) {
    const kf: Keyframe[] = changes.map(([t, p]) => ({ offset: at(t), opacity: p === pose ? 1 : 0, easing: 'steps(1, end)' }));
    kf.push({ offset: 1, opacity: pose === 'idle' ? 1 : 0 });
    for (const e of world.querySelectorAll(`.fs-pose.${pose}`)) run(e, kf, T.end, 0, 'linear', 'both');
  }
  // the body: wind up (lean back, sink), a fast slam down, hold on the blow, recoil to rest
  const rig: Keyframe[] = [{ offset: 0, translate: '0 0', rotate: '0deg' }];
  for (const t of T.impacts) {
    rig.push(
      { offset: at(t - RAISE), translate: '0 0', rotate: '0deg', easing: 'cubic-bezier(.2,.7,.3,1)' },
      { offset: at(t - SWING - 10), translate: '-1.6% 1%', rotate: '-1.8deg', easing: 'steps(1, end)' },
      { offset: at(t - SWING), translate: '0.6% -3.2%', rotate: '-2.6deg', easing: 'cubic-bezier(.7,0,1,.5)' },
      { offset: at(t), translate: '0.4% 0.9%', rotate: '0.5deg', easing: 'linear' },
      { offset: at(t + HOLD), translate: '0.3% 0.7%', rotate: '0.4deg', easing: 'cubic-bezier(.3,0,.3,1)' },
      { offset: at(t + RECOIL), translate: '0 0', rotate: '0deg' });
  }
  rig.push({ offset: 1, translate: '0 0', rotate: '0deg' });
  for (const s of [smith, front]) if (s) run(s, rig, T.end, 0, 'linear', 'both');

  // the anvil wakes: heat glow under the item
  run(anvilGlow, [{ opacity: 0, scale: 0.5 }, { opacity: 0.85, scale: 1, offset: 0.12 }, { opacity: 0.7, offset: 0.8 }, { opacity: 0, scale: 1.2 }], T.end);
  // the item is laid on the anvil (fusion: the materials fly into it first)
  if (item) {
    const lay = item.querySelector('.fs-lay')!;
    if (fx.kind === 'enhance') run(lay, [{ translate: '0 -70%', opacity: 0, scale: '1 1' }, { translate: '0 0', opacity: 1, scale: '1.08 0.84', offset: 0.7 }, { translate: '0 0', opacity: 1, scale: '1 1' }], 360, 40, 'cubic-bezier(.5,0,1,.6)', 'both');
    // jolt at each blow
    for (const t of T.impacts) run(lay, [{ scale: '1 1' }, { scale: '1.1 0.78' }, { scale: '1 1' }], 220, t, 'ease-out');
    // glow: the old quality colour, heat after each blow, white-hot at the reveal, then the new quality colour
    const icon = item.querySelector('.fs-icon')!;
    const kf: Keyframe[] = [{ offset: 0, filter: glow(qcFrom, 1, 4) }];
    for (const t of T.impacts) kf.push({ offset: at(t), filter: glow(qcFrom, 1.7, 10) }, { offset: at(t + 260), filter: glow(qcFrom, 1.15, 6) });
    kf.push({ offset: at(T.reveal - 1), filter: glow(qcFrom, 1.15, 6) }, { offset: at(T.reveal), filter: glow(hitQc, fx.fail ? 1.4 : 2.6, 18) },
      { offset: at(T.reveal + 700), filter: glow(hitQc, fx.fail ? 0.8 : 1.25, 9) }, { offset: 1, filter: glow(endQc, 1, 4) });
    run(icon, kf, T.end);
    // a failed attempt: the item shudders on the anvil
    if (fx.fail) run(lay, [{ translate: '0 0' }, { translate: '-7% 0' }, { translate: '6% 0' }, { translate: '-4% 0' }, { translate: '3% 0' }, { translate: '0 0' }], 420, T.reveal, 'ease-out');
    if (T.flyEnd) run(item, [{ opacity: 0.35 }, { opacity: 1 }], 300, T.flyEnd - 200);
  }
  // each material spins into the item (offsets in % of its own box: design px / MAT_W)
  mats.forEach((m, i) => {
    const [dx, dy] = MAT_AT[i].map(v => (-v / MAT_W) * 100);
    run(m, [{ transform: 'translate(-50%, -50%)', opacity: 1 },
      { transform: `translate(calc(-50% + ${dx * 0.3}%), calc(-50% + ${dy * 0.3 - 25}%)) rotate(${i ? 120 : -120}deg) scale(1.1)`, opacity: 1, offset: 0.45 },
      { transform: `translate(calc(-50% + ${dx}%), calc(-50% + ${dy}%)) rotate(${i ? 300 : -300}deg) scale(.25)`, opacity: 0 }], T.flyEnd, 0, 'cubic-bezier(.45,0,.8,.6)');
  });
  if (T.flyEnd) run(flash, [{ opacity: 0 }, { opacity: 0.55 }, { opacity: 0 }], 360, T.flyEnd - 80);
  // impact: the strike burst on the face, a short shake of the stage (not the page); the last blow hits hardest
  T.impacts.forEach((t, i) => {
    const big = i === T.impacts.length - 1 ? 1.15 : 1;
    run(spark, [{ opacity: 0, scale: 0.3 }, { opacity: 1, scale: 0.85 * big, offset: 0.1 }, { opacity: 0.9, scale: 1 * big, offset: 0.35 }, { opacity: 0, scale: 1.2 * big }], 480, t - 10, 'ease-out');
    run(world, [{ translate: '0 0' }, { translate: `-${1.4 * big}% ${1.2 * big}%` }, { translate: '1.1% -0.7%' }, { translate: '-0.5% 0.3%' }, { translate: '0 0' }], 200, t);
  });
  // the reveal: the light pillar rises from the face behind the number, a soft flash
  if (!fx.fail) run(pillar, [{ opacity: 0, scale: '0.5 0.15' }, { opacity: 1, scale: '1 1', offset: 0.18 }, { opacity: 0.85, scale: '1 1.04', offset: 0.6 }, { opacity: 0, scale: '1.05 1.15' }], 1400, T.reveal - 80, 'ease-out');
  run(flash, [{ opacity: 0 }, { opacity: 0.45 }, { opacity: 0 }], 420, T.reveal - 40);
  run(num, [{ opacity: 0, scale: 2.6 }, { opacity: 1, scale: 0.9, offset: 0.12 }, { scale: 1.08, offset: 0.2 }, { scale: 1, offset: 0.28 },
    { opacity: 1, translate: '0 0', offset: 0.8 }, { opacity: 0, translate: '0 -18px' }], 1450, T.reveal, 'ease-out');
  return stage;
}
