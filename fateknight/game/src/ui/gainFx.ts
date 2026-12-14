/**
 * "You got this": whenever the profile shown on the hub holds more of something than at the last render
 * (a resource, a family / rarity stone, a new piece of gear), its icon pops up glowing with the amount, then
 * runs up to the header and fades; the header counter of that resource counts up to the new value.
 *
 * It only compares two snapshots of the profile, so every source is covered (quests, arena, shop, sweep,
 * tower loot brought home, mail ...) and nothing in the game rules knows about it. Presentation only.
 */
import type { Profile } from '../game/profile';
import type { Item } from '../core/items';
import { stoneName } from '../game/stones';
import { RSTONE_COL, rarityStoneArt, rarityStoneName } from '../game/rarityStones';
import { itemImg, rarityStoneImg, stoneImg } from './forgeArt';
import { QCSS } from './itemUi';

interface Snap { uid: string; n: Map<string, number>; items: Set<string> }
export interface Gain { key: string; n: number; from: number; name: string; img?: string; col?: string; item?: boolean }

const MAX_POPS = 6;
let prev: Snap | undefined;
type Stage = (gains: Gain[], top: HTMLElement, icon: (k: string, size: number) => HTMLElement) => void;
let stage: Stage | undefined;
/** the next gains are played by `fn` instead of the usual pops (undefined = back to the usual pops) */
export const gainStage = (fn: Stage | undefined) => { stage = fn; };

function snap(p: Profile): Snap {
  const n = new Map<string, number>();
  for (const [k, v] of Object.entries(p.res)) if (typeof v === 'number') n.set(`res:${k}`, v);
  for (const [k, v] of Object.entries(p.stones ?? {})) n.set(`stone:${k}`, v);
  for (const [k, v] of Object.entries(p.rarityStones ?? {})) n.set(`rstone:${k}`, v);
  return { uid: String(p.seed ?? ''), n, items: new Set(p.items.map(i => i.id)) };
}

/** forget the last snapshot (another account, a fresh load): the next render shows no gains */
export const gainReset = () => { prev = undefined; };

/** what the profile gained since the last call; resource names and icons come from the hub */
export function gainsSince(p: Profile, resName: (k: string) => string | undefined): Gain[] {
  const cur = snap(p), old = prev;
  prev = cur;
  if (!old || old.uid !== cur.uid) return [];
  const out: Gain[] = [];
  for (const [key, v] of cur.n) {
    const from = old.n.get(key) ?? 0, d = v - from;
    if (d <= 0) continue;
    const [kind, id] = key.split(':');
    if (kind === 'res') { const name = resName(id); if (name) out.push({ key, n: d, from, name }); }
    else if (kind === 'stone') out.push({ key, n: d, from, name: stoneName(id), img: stoneImg(id), col: '#7ff3ff' });
    else { const r = Number(id); out.push({ key, n: d, from, name: rarityStoneName(r), img: rarityStoneImg(rarityStoneArt(r)), col: RSTONE_COL[r] }); }
  }
  const fresh = p.items.filter(i => !old.items.has(i.id));
  // a whole inventory appearing at once is a load or a resync, not a reward
  if (fresh.length && fresh.length <= 12) for (const it of fresh as Item[]) {
    out.push({ key: `item:${it.id}`, n: 1, from: 0, name: it.name, img: itemImg(it), col: QCSS[it.quality], item: true });
  }
  return out;
}

const el = (cls: string, ...kids: (Node | string)[]) => { const d = document.createElement('div'); d.className = cls; d.append(...kids); return d; };

/**
 * Play the gains: pops stacked in the middle of the screen that run up to the header, and the header chips
 * (elements carrying `data-res`) counting up. `icon(k)` builds a resource icon the same way the header does.
 */
export function playGains(gains: Gain[], top: HTMLElement, icon: (k: string, size: number) => HTMLElement) {
  if (!gains.length) return;
  // a chest is waiting on screen for exactly these gains: it plays them itself (ui/chestFx.ts)
  if (stage) { const s = stage; stage = undefined; return s(gains, top, icon); }
  const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  // stones and gear first: the good things lead
  const order = [...gains].sort((a, b) => Number(!!b.img) - Number(!!a.img));
  const show = order.slice(0, MAX_POPS), rest = order.length - show.length;
  const layer = el('gain-layer fk');
  show.forEach((g, i) => {
    const ic = g.img ? Object.assign(document.createElement('img'), { src: g.img, alt: '', draggable: false }) : icon(g.key.slice(4), 44);
    ic.classList.add('gain-ic');
    const pop = el('gain-pop' + (g.img ? ' hot' : ''), ic, el('gain-n', g.item ? g.name : `+${g.n.toLocaleString('en-US')}`), g.item ? '' : el('gain-nm', g.name));
    pop.style.setProperty('--gc', g.col ?? '#ffd878');
    pop.style.setProperty('--i', String(i));
    pop.style.setProperty('--row', String(i - (show.length - 1) / 2));
    layer.append(pop);
  });
  if (rest > 0) { const more = el('gain-pop more', el('gain-nm', `และอีก ${rest} อย่าง`)); more.style.setProperty('--i', String(show.length)); more.style.setProperty('--row', String(show.length - (show.length - 1) / 2)); layer.append(more); }
  document.body.append(layer);
  const total = 1500 + show.length * 110;
  window.setTimeout(() => layer.remove(), total + 200);

  if (!reduce) for (const g of gains) countUp(top, g, 750);
}

/** the header counter of a gained resource runs from the old value to the new one, starting after `delay` ms */
export function countUp(top: HTMLElement, g: Gain, delay: number) {
  if (!g.key.startsWith('res:')) return;
  const chip = top.querySelector<HTMLElement>(`[data-res="${g.key.slice(4)}"] b`);
  if (!chip) return;
  const to = g.from + g.n;
  chip.textContent = String(g.from);
  const t0 = performance.now() + delay, dur = 650;
  const step = (now: number) => {
    if (!chip.isConnected) return;                      // the header was redrawn: it already shows the final value
    const k = Math.min(1, Math.max(0, (now - t0) / dur));
    chip.textContent = String(Math.round(g.from + (to - g.from) * (1 - (1 - k) * (1 - k))));
    if (k === 0) return void requestAnimationFrame(step);
    chip.parentElement?.classList.add('gain-bump');
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
