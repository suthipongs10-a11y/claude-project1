/**
 * Shared plumbing of the hub features (power bar, summary card + sweep, guide, board + chat;
 * docs/HUB_FEATURES_TH.md). app.ts hands over its DOM helpers once (initHubUi) and passes itself as the host,
 * like the other tab modules, so these files never import app.ts.
 */
import type { Item } from '../core/items';
import type { KnightRec, Profile, Resources, Result } from '../game/profile';
import { SPRITES } from '../scenes/BootScene';
import { sheetUrl } from '../scenes/sheets';
import { hasArt } from './forgeArt';

export type Child = Node | string | number | false | null | undefined;
export type ResKey = keyof Resources;
export interface HubKit {
  h: (tag: string, attrs?: Record<string, unknown>, ...kids: Child[]) => HTMLElement;
  res: (k: ResKey, size?: number) => HTMLElement;
  amt: (k: ResKey, n: Child, size?: number) => HTMLElement;
}
export interface HubHost {
  p: Profile;
  readonly online: boolean;
  tab: string;
  setTab(id: string): void;
  render(): void;
  showHub(): void;
  toast(msg: string, bad?: boolean): void;
  act(r: Result | string | undefined, okMsg?: string): void;
  openModal(build: () => HTMLElement, closable?: boolean): void;
  closeModal(): void;
  save(): void;
  itemCard(it: Item, onclick?: () => void, extra?: Child): HTMLElement;
  knightCard(k: KnightRec, onclick?: () => void, extra?: Child): HTMLElement;
  exec<T>(cmd: string, args: Record<string, unknown>, local: () => T, then?: (r: T) => void): void;
  call<T>(cmd: string, args: Record<string, unknown>, local: () => T): Promise<T | undefined>;
  endRun(): void;
  confirmRetreat(): void;
}

export let K: HubKit;
export const initHubUi = (kit: HubKit) => { K = kit; };

export const ART = '/ui-art/';
/** an illustrated hook: the painted file when delivered (art-manifest.json), else a CSS placeholder with the given look */
export function artOr(name: string, cls: string, fallback: Child = null): HTMLElement {
  return hasArt(name)
    ? K.h(`img.${cls}.has-art`, { src: `${ART}${name}.webp`, alt: '', draggable: false })
    : K.h(`span.${cls}.ph-art`, { 'aria-hidden': 'true', 'data-art': name }, fallback);
}

export const fmt = (n: number) => Math.round(n).toLocaleString('en-US');

/** a knight sprite playing its idle loop, turned toward the viewer (its front 3/4 sheet when there is one,
 *  docs/ISO_FACINGS.md; CSS steps over the sheet's idle row; no Phaser needed) */
export function idleSprite(sprite: string, size = 96): HTMLElement {
  const side = SPRITES[sprite];
  if (!side) return K.h('div.hub-sprite', { style: `width:${size}px;height:${size}px` });
  const m = side.faces?.f?.anims.idle ? side.faces.f : side;
  const a = m.anims.idle;
  const cols = Math.max(...Object.values(m.anims).map(x => x.frames));
  if (side.size && a.at) {   // a packed high detail sheet: the idle row is a strip of equal frames, shown whole (a plume or a pole may reach past the box)
    const k = size / 96 * 1.3 / (side.res ?? 1), [ax, ay, w, fh, dx, dy] = a.at, x0 = -ax * k, y0 = -ay * k;
    return K.h('div.hub-sprite-box', { style: `width:${size}px;height:${size}px`, 'data-rise': ((m.pivot[1] - dy) * k).toFixed(1) }, K.h('div.hub-sprite', {
      style: `position:absolute;left:${(size / 2 + (dx - m.pivot[0]) * k).toFixed(1)}px;top:${(size * 0.86 + (dy - m.pivot[1]) * k).toFixed(1)}px;width:${((w - 2) * k).toFixed(1)}px;height:${((fh - 2) * k).toFixed(1)}px;`
        + `image-rendering:auto;background-image:url(${sheetUrl(m.file)});background-size:${side.size[0] * k}px auto;`
        + `background-position:${x0}px ${y0}px;--x0:${x0}px;--y0:${y0}px;--fw:${w * k}px;--n:${a.frames};animation-duration:${(a.frames / (a.fps || 8)).toFixed(2)}s;animation-timing-function:steps(${a.frames})`,
    }));
  }
  const s = size / side.cell * 1.5; // the cell has wide margins: show the body larger (same body size in either sheet)
  const fw = m.cell * s;
  const x0 = -(m.pivot[0] * s - size / 2);
  const y0 = -(a.row * fw + m.pivot[1] * s - size * 0.86);
  return K.h('div.hub-sprite', {
    style: `width:${size}px;height:${size}px;background-image:url(${sheetUrl(m.file)});background-size:${cols * fw}px auto;`
      + `background-position:${x0}px ${y0}px;--x0:${x0}px;--y0:${y0}px;--fw:${fw}px;--n:${a.frames};animation-duration:${(a.frames / (a.fps || 8)).toFixed(2)}s;animation-timing-function:steps(${a.frames})`,
  });
}

/** small persistent UI settings of the hub features (this device only; never part of the save) */
const UI_KEY = 'fateknight_hub_ui_v1';
export interface HubUiPrefs { guideDone?: string[]; guideSkip?: boolean; guideSeen?: boolean; chatOpen?: boolean; /** the floating chat lines are off */ chatPopOff?: boolean; blocked?: string[]; chatSeen?: number; loginDay?: number }
export function uiPrefs(): HubUiPrefs {
  try { return JSON.parse(localStorage.getItem(UI_KEY) || '{}') as HubUiPrefs; } catch { return {}; }
}
export function setUiPrefs(patch: Partial<HubUiPrefs>) {
  try { localStorage.setItem(UI_KEY, JSON.stringify({ ...uiPrefs(), ...patch })); } catch { /* private mode: not remembered */ }
}
