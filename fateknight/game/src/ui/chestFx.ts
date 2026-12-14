/**
 * Opening a treasure chest: the chest drops onto the screen and trembles while the answer is on its way, the lid
 * lifts with light pouring out, what it held bursts out in a fan, and each piece then runs to its counter in the
 * header, which counts up as it lands.
 *
 * Presentation only. The chest never decides or changes a reward: it is armed before the claim is sent and plays
 * whatever ui/gainFx.ts sees the profile gain afterwards. A refused claim just takes the chest off the screen.
 */
import { audio } from '../audio/sfx';
import { countUp, gainStage, type Gain } from './gainFx';
import './chest.css';

const MAX_ITEMS = 8;
const TREMBLE = 700, LIFT = 520, BURST = 620, GAP = 90, HOLD = 850, FLY = 520;

interface Live { layer: HTMLElement; t0: number; timers: number[]; finish?: () => void }
let live: Live | undefined;

const el = (cls: string, ...kids: (Node | string)[]) => { const d = document.createElement('div'); d.className = cls; d.append(...kids); return d; };
const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** take the chest off the screen (the claim was refused, or nothing came of it) */
export function chestCancel() {
  gainStage(undefined);
  const l = live;
  if (!l) return;
  live = undefined;
  l.timers.forEach(t => window.clearTimeout(t));
  l.layer.classList.add('out');
  window.setTimeout(() => l.layer.remove(), 260);
}

/**
 * Put a chest on the screen, waiting for the gains of the claim that is about to be sent.
 * `img` is the chest picture, `name` the chest's name shown under it.
 */
export function chestArm(name: string, img: string) {
  if (reduced() || typeof document === 'undefined' || typeof Element.prototype.animate !== 'function') return;
  chestCancel();
  const pic = (cls: string) => Object.assign(document.createElement('img'), { className: cls, src: img, alt: '', draggable: false });
  const box = el('chest-box', el('chest-in'), pic('chest-lid'), pic('chest-body'));
  const stageEl = el('chest-stage', el('chest-rays'), el('chest-glow'), el('chest-beam'), box, el('chest-name', name));
  const layer = el('chest-layer fk', el('chest-shade'), stageEl);
  document.body.append(layer);
  const me: Live = { layer, t0: performance.now(), timers: [] };
  live = me;
  const later = (fn: () => void, ms: number) => { me.timers.push(window.setTimeout(() => { if (live === me) fn(); }, ms)); };
  layer.addEventListener('click', () => me.finish?.());
  // no answer at all: do not leave the chest hanging over the game
  later(() => chestCancel(), 12000);

  gainStage((gains, top) => {
    if (live !== me) return;
    me.timers.forEach(t => window.clearTimeout(t));
    me.timers = [];
    // stones and gear lead, as in the usual pops
    const order = [...gains].sort((a, b) => Number(!!b.img) - Number(!!a.img));
    const show = order.slice(0, MAX_ITEMS);
    const landed = new Set<Gain>();
    const land = (g: Gain) => { if (landed.has(g)) return; landed.add(g); countUp(top, g, 0); };
    // the header already holds the new amounts: hold each counter at the old one until its piece lands
    for (const g of gains) {
      if (!g.key.startsWith('res:')) continue;
      const b = top.querySelector<HTMLElement>(`[data-res="${g.key.slice(4)}"] b`);
      if (b) b.textContent = String(g.from);
    }
    me.finish = () => { for (const g of gains) land(g); chestCancel(); };

    const wait = Math.max(0, TREMBLE - (performance.now() - me.t0));
    later(() => { layer.classList.add('open'); audio.play('sm_absorb', 0, 0.7); }, wait);
    later(() => {
      audio.play('holy', 0, 0.8);
      const r = box.getBoundingClientRect();
      const mx = r.left + r.width / 2, my = r.top + r.height * 0.36;
      const R = Math.min(window.innerWidth * 0.38, 230), n = show.length;
      show.forEach((g, i) => {
        const a = n === 1 ? 0 : (-1 + (2 * i) / (n - 1)) * Math.min(1.25, 0.34 * n);
        const bx = mx + Math.sin(a) * R, by = my - 40 - Math.cos(a) * R * 0.72 - (i % 2) * 26;
        const ic = Object.assign(document.createElement('img'), { src: g.img ?? iconSrc(top, g), alt: '', draggable: false, className: 'chest-ic' });
        const it = el('chest-it' + (g.img ? ' hot' : ''), ic, el('chest-n', g.item ? g.name : `+${g.n.toLocaleString('en-US')}`), g.item ? '' : el('chest-nm', g.name));
        it.style.setProperty('--gc', g.col ?? '#ffd878');
        layer.append(it);
        const at = (x: number, y: number, s: number) => `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${s})`;
        it.animate([
          { transform: at(mx, my, 0.15), opacity: 0 },
          { opacity: 1, offset: 0.2 },
          { transform: at(bx, by - 22, 1.22), opacity: 1, offset: 0.72 },
          { transform: at(bx, by, 1), opacity: 1 },
        ], { duration: BURST, delay: i * GAP, easing: 'cubic-bezier(.16,.84,.3,1)', fill: 'both' });
        const leave = BURST + (n - 1) * GAP + HOLD + i * 70;
        later(() => {
          layer.classList.add('fly');
          const chip = g.key.startsWith('res:') ? top.querySelector<HTMLElement>(`[data-res="${g.key.slice(4)}"]`) : null;
          const c = chip?.isConnected ? chip.getBoundingClientRect() : undefined;
          const tx = c ? c.left + c.width / 2 : bx, ty = c ? c.top + c.height / 2 : -40;
          const fly = it.animate([
            { transform: at(bx, by, 1), opacity: 1 },
            { transform: at(bx + (tx - bx) * 0.12, by + 26, 1.08), opacity: 1, offset: 0.22 },
            { transform: at(tx, ty, 0.32), opacity: 0.85 },
          ], { duration: FLY, easing: 'cubic-bezier(.5,0,.75,.4)', fill: 'forwards' });
          fly.onfinish = () => { it.remove(); if (live !== me) return; land(g); audio.play('sm_rune', 0, 0.45, i); };
        }, leave);
      });
      later(() => me.finish?.(), BURST + (n - 1) * GAP + HOLD + (n - 1) * 70 + FLY + 380);
    }, wait + LIFT);
  });
}

/** the icon the header shows for this resource (so the piece that flies is the one the counter carries) */
function iconSrc(top: HTMLElement, g: Gain): string {
  return top.querySelector<HTMLImageElement>(`[data-res="${g.key.slice(4)}"] img`)?.src ?? '';
}
