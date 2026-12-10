/**
 * The forge stage of the Blacksmith tab: the master smith beside the anvil, the chosen item laid on the
 * anvil's top face, and the strike sequence for enhancing and fusing.
 *
 * Everything is placed from the anchors in forgeArt.ts on a 360x300 design box (percentages, so it scales
 * with the panel), and animated with the Web Animations API on a timeline that starts at `fx.t0`: a
 * re-render rebuilds the stage and seeks to the same moment, so the show never restarts. The result is
 * applied BEFORE the show (profile.enhance / profile.fuse); the show only replays it.
 */
import './forge.css';
import type { Item } from '../core/items';
import { ANVIL, FX, itemImg, liesFlat, SMITH } from './forgeArt';

const W = 360, H = 300;
/** the smith's height in the design box */
const SH = 330;
/** the smith's soles: just below the stage (the anvil stands nearer the viewer and hides his boots) */
const FLOOR = 318;
/** fusion materials hover here (design px from the face centre) before they fly in */
const MAT_AT = [[22, -136], [98, -104]];
const MAT_W = 54;

export interface ForgeShow {
  kind: 'enhance' | 'fuse';
  t0: number;
  strikes: number;
  /** "+3" or the new quality name */
  label: string;
  /** quality colour of the result */
  qc: string;
  /** fusion: the consumed materials' icons and quality colours */
  mats?: { img: string; qc: string }[];
}
export interface ShowTimes { impacts: number[]; reveal: number; end: number; flyEnd: number }

export const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
export const strikesForPlus = (plus: number) => plus >= 4 ? 3 : plus >= 2 ? 2 : 1;

/** when each thing happens (ms from t0). Reduced motion: a single flash and the result. */
export function showTimes(fx: Pick<ForgeShow, 'kind' | 'strikes'>, reduced = reducedMotion()): ShowTimes {
  if (reduced) return { impacts: [], reveal: 80, end: 1100, flyEnd: 0 };
  const flyEnd = fx.kind === 'fuse' ? 820 : 0;
  const start = flyEnd + 420; // the item is laid down, the smith takes his breath
  const impacts = Array.from({ length: fx.strikes }, (_, i) => start + 330 + i * 560);
  const reveal = impacts[impacts.length - 1] + 260;
  return { impacts, reveal, end: reveal + 1500, flyEnd };
}

// ------------------------------------------------------------------ layout (design px)
function layout() {
  const sw = SH * SMITH.aspect;
  const top = FLOOR - SMITH.feet * SH;
  const fy = top + SMITH.impact.y * SH;
  const f = ANVIL.face;
  // the anvil is sized so its top face is at the hammer's impact height and at most a little of the stump
  // is cut by the stage's lower edge (it stands nearer the viewer than the smith)
  const aw = Math.min(200, (H + 56 - fy) / Math.max(0.2, ANVIL.base - f.y));
  const faceW = aw * f.w;
  const right = (1 - f.x) * aw;
  const span = SMITH.impact.x * sw + right; // smith's left edge -> anvil's right edge
  const left = Math.max(-0.08 * sw, (W - span) / 2 - 6);
  const fx = left + SMITH.impact.x * sw;
  return { sw, top, left, fx, fy, aw, faceW, ax: fx - f.x * aw, ay: fy - f.y * aw / ANVIL.aspect };
}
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

/** the laid item: weapons lie flat along the face (rotated 45° and squashed into the face's perspective), the rest stand on it */
function laidItem(it: Item, L: ReturnType<typeof layout>, qc: string): HTMLElement {
  const flat = liesFlat(it);
  const s = L.faceW * (flat ? 0.86 : it.slot === 'ring' ? 0.4 : it.slot === 'boots' ? 0.5 : 0.58);
  const squash = Math.min(0.66, 0.5 + ANVIL.face.d);
  const box = el('div', 'fs-item' + (flat ? ' flat' : ' stand'),
    `left:${pctX(L.fx)};top:${pctY(L.fy)};width:${pctX(s)};--qc:${qc};--sq:${squash}`,
    el('div', 'fs-shadow'),
    el('div', 'fs-lay', '', img('fs-icon', itemImg(it))));
  return box;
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
  const world = el('div', 'fs-world');
  const stage = el('div', 'fstage' + (play ? ' play' : '') + (o.item ? '' : ' empty'), `--qc:${o.show?.qc ?? o.qc}`, world);
  if (play && o.onSkip) { stage.addEventListener('click', o.onSkip); stage.title = 'แตะเพื่อข้าม'; }

  world.append(el('div', 'fs-floor'));
  // the smith: three stacked poses, idle breathing on the wrapper
  const smith = el('div', 'fs-smith', `left:${pctX(L.left)};top:${pctY(L.top)};width:${pctX(L.sw)};height:${pctY(SH)}`,
    img('fs-pose idle', SMITH.idle), img('fs-pose raise', SMITH.raise), img('fs-pose strike', SMITH.strike));
  world.append(smith);
  const anvilGlow = img('fs-glow', FX.glow, `left:${pctX(L.fx)};top:${pctY(L.fy)};width:${pctX(L.faceW * 1.5)}`);
  world.append(img('fs-anvil', ANVIL.src, `left:${pctX(L.ax)};top:${pctY(L.ay)};width:${pctX(L.aw)}`), anvilGlow);
  const item = o.item ? laidItem(o.item, L, o.qc) : null;
  if (item) world.append(item);
  // fusion: materials hover on either side above the anvil (preview), or fly into the item (show)
  const mats = (o.show?.mats ?? o.hover ?? []).map((m, i) => el('div', `fs-mat m${i}`,
    `left:${pctX(L.fx + MAT_AT[i][0])};top:${pctY(L.fy + MAT_AT[i][1])};width:${pctX(MAT_W)};--qc:${m.qc}`, img('', m.img)));
  world.append(...mats);
  if (!o.item && o.caption) stage.append(el('div', 'fs-cap', '', o.caption));
  if (!play) return stage;

  // ---------------------------------------------------------------- the show
  const fx = o.show!;
  const reduced = reducedMotion();
  const T = showTimes(fx, reduced);
  const spark = img('fs-spark', FX.strike, `left:${pctX(L.fx)};top:${pctY(L.fy)};width:${pctX(L.faceW * 1.9)}`);
  const pillar = img('fs-pillar', FX.plus, `left:${pctX(L.fx)};top:${pctY(L.fy)};width:${pctX(L.faceW * 2.4)}`);
  const num = el('div', 'fs-num' + (fx.kind === 'fuse' ? ' q' : ''), `left:${pctX(L.fx)};top:${pctY(Math.max(46, L.fy - 96))}`, fx.label);
  const flash = el('div', 'fs-flash');
  world.append(spark, pillar);
  stage.append(num, flash);

  const elapsed = Math.max(0, performance.now() - fx.t0);
  const anims: Animation[] = [];
  // fill 'forwards' (not 'both'): several timed bursts share one element, and a later one's backward fill would hide an earlier one
  const run = (e: Element, kf: Keyframe[], ms: number, delay = 0, easing = 'linear', fill: FillMode = 'forwards') => {
    const a = e.animate(kf, { duration: ms, delay, easing, fill });
    a.currentTime = elapsed;
    anims.push(a);
  };
  const qcGlow = (b: number, r: number) => `brightness(${b}) drop-shadow(0 0 ${r}px ${fx.qc})`;

  if (reduced) {
    run(flash, [{ opacity: 0 }, { opacity: 0.7 }, { opacity: 0 }], 600);
    run(num, [{ opacity: 0 }, { opacity: 1, offset: 0.1 }, { opacity: 1, offset: 0.85 }, { opacity: 0 }], T.end);
    if (item) run(item.querySelector('.fs-icon')!, [{ filter: qcGlow(1.8, 10) }, { filter: qcGlow(1, 4) }], 800);
    return stage;
  }

  // smith poses: idle -> (raise -> strike) x N -> idle after the reveal
  const changes: [number, 'idle' | 'raise' | 'strike'][] = [[0, 'idle']];
  for (const t of T.impacts) changes.push([t - 330, 'raise'], [t - 20, 'strike']);
  changes.push([T.reveal + 260, 'idle']);
  for (const pose of ['idle', 'raise', 'strike'] as const) {
    const kf: Keyframe[] = changes.map(([t, p]) => ({ offset: t / T.end, opacity: p === pose ? 1 : 0, easing: 'steps(1, end)' }));
    kf.push({ offset: 1, opacity: pose === 'idle' ? 1 : 0 });
    run(smith.querySelector(`.${pose}`)!, kf, T.end, 0, 'linear', 'both');
  }
  // the anvil wakes: heat glow under the item
  run(anvilGlow, [{ opacity: 0, scale: 0.5 }, { opacity: 0.85, scale: 1, offset: 0.12 }, { opacity: 0.7, offset: 0.8 }, { opacity: 0, scale: 1.2 }], T.end);
  // the item is laid on the anvil (fusion: the materials fly into it first)
  if (item) {
    const lay = item.querySelector('.fs-lay')!;
    const start = T.flyEnd;
    if (fx.kind === 'enhance') run(lay, [{ translate: '0 -70%', opacity: 0, scale: '1 1' }, { translate: '0 0', opacity: 1, scale: '1.08 0.84', offset: 0.7 }, { translate: '0 0', opacity: 1, scale: '1 1' }], 360, 40, 'cubic-bezier(.5,0,1,.6)', 'both');
    // jolt at each blow
    for (const t of T.impacts) run(lay, [{ scale: '1 1' }, { scale: '1.08 0.82' }, { scale: '1 1' }], 200, t, 'ease-out');
    // glow: heat after each blow, white-hot at the reveal, settling to the quality colour
    const icon = item.querySelector('.fs-icon')!;
    const kf: Keyframe[] = [{ offset: 0, filter: qcGlow(1, 4) }];
    for (const t of T.impacts) kf.push({ offset: t / T.end, filter: qcGlow(1.6, 10) }, { offset: Math.min(1, (t + 260) / T.end), filter: qcGlow(1.15, 6) });
    kf.push({ offset: T.reveal / T.end, filter: qcGlow(2.6, 18) }, { offset: Math.min(1, (T.reveal + 700) / T.end), filter: qcGlow(1.25, 9) }, { offset: 1, filter: qcGlow(1, 6) });
    run(icon, kf, T.end);
    if (start) run(item, [{ opacity: 0.35 }, { opacity: 1 }], 300, start - 200);
  }
  // each material spins into the item (offsets in % of its own box: design px / MAT_W)
  mats.forEach((m, i) => {
    const [dx, dy] = MAT_AT[i].map(v => (-v / MAT_W) * 100);
    run(m, [{ transform: 'translate(-50%, -50%)', opacity: 1 },
      { transform: `translate(calc(-50% + ${dx * 0.3}%), calc(-50% + ${dy * 0.3 - 25}%)) rotate(${i ? 120 : -120}deg) scale(1.1)`, opacity: 1, offset: 0.45 },
      { transform: `translate(calc(-50% + ${dx}%), calc(-50% + ${dy}%)) rotate(${i ? 300 : -300}deg) scale(.25)`, opacity: 0 }], T.flyEnd, 0, 'cubic-bezier(.45,0,.8,.6)');
  });
  if (fx.kind === 'fuse') run(flash, [{ opacity: 0 }, { opacity: 0.55 }, { opacity: 0 }], 360, T.flyEnd - 80);
  // impact: sparks, a short shake of the stage (not the page)
  for (const t of T.impacts) {
    run(spark, [{ opacity: 0, scale: 0.35 }, { opacity: 1, scale: 0.9, offset: 0.12 }, { opacity: 0, scale: 1.3 }], 460, t, 'ease-out');
    run(world, [{ translate: '0 0' }, { translate: '-1.5% 1.2%' }, { translate: '1.2% -0.8%' }, { translate: '-0.6% 0.4%' }, { translate: '0 0' }], 190, t);
  }
  // the reveal: light pillar, the number, a soft flash
  run(pillar, [{ opacity: 0, scale: '0.6 0.3' }, { opacity: 1, scale: '1 1', offset: 0.2 }, { opacity: 0.8, offset: 0.6 }, { opacity: 0, scale: '1.1 1.25' }], 1300, T.reveal - 60, 'ease-out');
  run(flash, [{ opacity: 0 }, { opacity: 0.4 }, { opacity: 0 }], 420, T.reveal - 40);
  run(num, [{ opacity: 0, scale: 2.6 }, { opacity: 1, scale: 0.9, offset: 0.12 }, { scale: 1.08, offset: 0.2 }, { scale: 1, offset: 0.28 },
    { opacity: 1, translate: '0 0', offset: 0.8 }, { opacity: 0, translate: '0 -18px' }], 1450, T.reveal, 'ease-out');
  return stage;
}
