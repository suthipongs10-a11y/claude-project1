/**
 * A knight's portrait cut from the small portrait atlas (art/portrait_atlas.py: every 96 px unit's idle frame in one
 * image, so a list of 180 knights does not decode 180 sheets). app.ts draws its knight lists with it and the profile
 * picture (chat, board, profile panel) uses the same art. Presentation only: never reads or writes the profile.
 */
import { ver } from '../artVer';
import { CLASSES } from '../core/data';
import { SPRITES } from '../scenes/BootScene';
import portraitAtlas from './portraits.json';
import portraitHd from './portraitsHd.json';

const PORTRAITS = portraitAtlas as { cell: number; cols: number; index: Record<string, number> };

export function portraitEl(sprite: string, scale = 1, size = 48): HTMLElement {
  const m = SPRITES[sprite];
  const e = document.createElement('div');
  e.className = 'portrait';
  if (!m) { e.setAttribute('style', `width:${size}px;height:${size}px`); return e; }
  // the high detail knights have their own atlas, one square figure per cell (art/hd_install.py)
  const hd = (portraitHd as { index: Record<string, number> }).index[sprite];
  if (hd !== undefined) {
    const w = size * scale, off = (size - w) / 2;
    e.setAttribute('style', `width:${size}px;height:${size}px;image-rendering:auto;background-image:url(${ver('assets/portraits_hd.webp')});background-size:${portraitHd.cols * w}px auto;`
      + `background-position:${off - (hd % portraitHd.cols) * w}px ${off - Math.floor(hd / portraitHd.cols) * w}px`);
    return e;
  }
  const s = (size / m.cell) * scale;
  // crop around the body: the sprite cell has empty margins, so zoom in a little
  const zoom = 1.6;
  const px = m.cell * s * zoom;
  const at = PORTRAITS.index[sprite];
  const [file, cols, col, row] = at !== undefined && m.cell === PORTRAITS.cell
    ? ['portraits.webp', PORTRAITS.cols, at % PORTRAITS.cols, Math.floor(at / PORTRAITS.cols)]
    : [m.file, Math.max(...Object.values(m.anims).map(a => a.frames)), 0, m.anims.idle.row];
  e.setAttribute('style', `width:${size}px;height:${size}px;background-image:url(${ver(`assets/${file}`)});background-size:${cols * px}px auto;` +
    `background-position:${-(col * px + m.pivot[0] * s * zoom - size / 2)}px ${-(row * px + (m.pivot[1] - 34) * s * zoom - size / 2)}px`);
  return e;
}

/** the profile picture of a player: that knight class's painted card in a round frame (a plain disc when there is none) */
export function avatarEl(classId: string | undefined | null, size = 24): HTMLElement {
  const c = classId ? CLASSES[classId] : undefined;
  const e = document.createElement('span');
  e.className = 'avatar' + (c ? '' : ' none');
  e.setAttribute('style', `width:${size}px;height:${size}px`);
  e.setAttribute('aria-hidden', 'true');
  // the painted card of the class, cropped to head and shoulders (every class has one in assets/cards)
  if (c) e.style.backgroundImage = `url(${ver(`assets/cards/${classId}.webp`)})`;
  return e;
}
