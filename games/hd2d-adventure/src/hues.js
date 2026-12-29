// A slime shows by its colour how strong it is: the green one is level 1, the orange one level 2, the purple one level 4. They are all slimes (the same drops,
// quests, crystal and pages of the book); only the picture, the glow and the name over the head are others. Everything follows from kind and level, so no page
// has to be told by the server what colour a slime has. The green sheet is painted over when the first one of a colour comes: no file more to load.
import { AURA } from './kinds.js';
import { picture } from './look.js';

// the greens of assets/slime.png, from the brightest to the outline. The leaf on its head stays green
const GREEN = ['d6ff9a', '7fdc58', '3bb04a', '1b7a45', '0f4a3a', '16413e', '112b2d', '0a2a26'];
export const HUES = { slime: {
  2: { name: 'สไลม์ส้ม', au: AURA.fire, big: 1.06, to: ['fff0b8', 'ffb23c', 'f4761a', 'bd4715', '7a3018', '6b2c1c', '3b1c17', '361712'] },
  4: { name: 'สไลม์ม่วง', au: AURA.storm, big: 1.14, to: ['f4deff', 'd0a0ff', '9e60ea', '6b38b6', '3f2270', '3a2168', '231640', '1f123a'] } } };
/** what is special about one of this kind at this level, or null */
export const hueOf = (kind, lv) => HUES[kind]?.[lv] || null;
/** the name it goes by */
export const nameAt = (kind, lv, name) => hueOf(kind, lv)?.name || name;

const done = new Map(), rgb = h => [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
/** its picture: the sheet of its kind in other colours, made once */
export function coat(kind, lv, tex) {
  const H = hueOf(kind, lv); if (!H) return tex; const id = kind + lv; let t = done.get(id); if (t) return t;
  const im = tex.image, c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, c.width, c.height), q = d.data, to = new Map(GREEN.map((h, i) => { const [r, b, l] = rgb(h); return [r << 16 | b << 8 | l, rgb(H.to[i])]; }));
  for (let i = 0; i < q.length; i += 4) { const p = q[i + 3] && to.get(q[i] << 16 | q[i + 1] << 8 | q[i + 2]); if (p) { q[i] = p[0]; q[i + 1] = p[1]; q[i + 2] = p[2]; } }
  g.putImageData(d, 0, 0); done.set(id, t = picture(c)); return t; }
