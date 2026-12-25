// Dressing the traveller. Body, hair, masks, hats and weapons are separate sheets with the same skeleton (tools/bake_wear.cpp);
// whenever something is put on or taken off they are laid over each other once into one sheet, so the fighter is still drawn as a
// single card. The weapon also gets a sheet of its own, without what the head hides: that is the part that shines, standing or fighting.
import * as THREE from 'three';
import { ITEMS } from './items.js';

const DIR = './assets/wear/', FULL = { wolf: 1, dragon: 1 };   // ears and horns leave the hair alone, everything else presses it flat
/** the colour of the hair in the greater forms, darkest first; WAS = the hair everybody starts with, as it is on the flat sheets */
const WAS = [0x4a2a26, 0x7a4632, 0xa96a3e, 0xd39a58, 0xf6cf8c], HAIR = {
  knight: [0x76688a, 0xb0a4ac, 0xe0d6c4, 0xf8f0d6, 0xffffff], mage: [0x4a3a7c, 0x7e6cb4, 0xb4a4de, 0xdcd2f6, 0xffffff], archer: [0x3f7264, 0x86b488, 0xc6cc84, 0xf0e4a0, 0xfffad4], priest: [0x94704e, 0xc8a26c, 0xeed69c, 0xfff2c8, 0xfffff2], assassin: [0x565a85, 0x8a90b9, 0xb9c2de, 0xe2e8f5, 0xffffff], merchant: [0x6a1c1a, 0xa8381c, 0xe06428, 0xfa9a46, 0xffd894] };
/** where the pictures of somebody in the saddle are: the same layers, sitting, with all their moves in one sheet */
const RIDE = 'ride/';
/** the layers of a look, from the skin outwards: { n: sheet, x: more moves of it, dye, own }. Heads are shared by all classes: the moves
 *  of mage, archer, priest and assassin are in a second sheet of each. own = made for this class only, so its moves have its names */
function layers(q, ride) {
  if (ride) return layers(q).map(l => l && { n: RIDE + l.n, dye: l.dye, own: true });
  const j = q.job || 'novice', x = j === 'novice' || j === 'knight' || j === 'merchant' ? null : '_x', head = (n, dye) => n && { n, x: x && n + x, dye }, only = n => ({ n, own: true }), flat = q.hat && !FULL[q.hat], own = q.hat && ITEMS[q.hat].cls;
  return [only(`body_${j}${q.adv ? 2 : ''}_${q.sex}`), flat || !q.adv ? head(`${flat ? 'flat' : 'hair'}_${q.sex}`, q.adv ? j : null) : only(`hair_${j}2_${q.sex}`), head(q.mask && `mask_${q.mask}`), head(q.mouth && `mouth_${q.mouth}`), q.hat ? own ? only(`hat_${q.hat}`) : head(`hat_${q.hat}`) : null, q.arm ? only(`arm_${q.arm}${q.adv ? '_2' : ''}`) : null]; }
const sheets = {}, canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const pull = n => Promise.all([fetch(`${DIR}${n}.json`).then(r => { if (!r.ok) throw new Error(n); return r.json(); }), new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error(n)); i.src = `${DIR}${n}.png`; })]), rest = ms => new Promise(r => setTimeout(r, ms));
/** a sheet; a bad connection gets two more tries, and after that a short pause before anybody may ask again */
const need = n => sheets[n]?.i ? Promise.resolve(sheets[n]) : (sheets[n] ||= { p: pull(n).catch(() => rest(700).then(() => pull(n))).catch(() => rest(1500).then(() => pull(n))).then(([m, i]) => Object.assign(sheets[n], { m, i })).catch(e => { setTimeout(() => { delete sheets[n]; }, 2000); throw Object.assign(e, { net: true }); }) }).p;
const files = (q, ride) => layers(q, ride).filter(Boolean).flatMap(l => [l.n, l.x]).filter(Boolean);
/** loads what a look needs; true once all of it is there */
export const ready = (q, ride) => Promise.all(files(q, ride).map(need)).then(() => true);
export const loaded = q => files(q).every(n => sheets[n]?.i);

/** the line round a shape, as the baker mixes it from the darkest shade: in the shadow, and on the lit side */
const line = (c, f) => (c >> 16) * f + 10 << 16 | (c >> 8 & 255) * f + 6 << 8 | (c & 255) * f + 16;
/** the same sheet with its hair dyed */
const dyed = (n, j) => { const S = sheets[n], to = HAIR[j]; if (!to) return S.i; if (S[j]) return S[j]; const c = S[j] = canvas(S.i.width, S.i.height), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(S.i, 0, 0); const d = g.getImageData(0, 0, c.width, c.height), p = d.data, m = new Map(WAS.map((v, i) => [v, to[i]])); for (const f of [0.5, 0.8]) m.set(line(WAS[0], f), line(to[0], f)); for (let i = 0; i < p.length; i += 4) { const v = m.get(p[i] << 16 | p[i + 1] << 8 | p[i + 2]); if (v !== undefined) { p[i] = v >> 16; p[i + 1] = v >> 8 & 255; p[i + 2] = v & 255; } } g.putImageData(d, 0, 0); return c; };
/** where a layer keeps every frame of a body: frame + 65536 when it is in the second sheet. A shared sheet knows a move by the name
 *  the body gives it (as); closed eyes change only the face (skip = how far into that move) */
const maps = new Map(), mapOf = (bn, l) => { const key = bn + '|' + l.n; let q = maps.get(key); if (!q) { const A = sheets[bn].m.anims, B = sheets[l.n].m.anims, X = l.x && sheets[l.x].m.anims, N = sheets[bn].m.cut.length / 48; q = new Uint32Array(N); for (const k in A) { const a = A[k], w = l.own ? k : a.as || k, [t, o] = B[w] ? [B[w], 0] : X?.[w] ? [X[w], 65536] : [B.idle, 0], skip = l.own && B[k] ? 0 : a.skip || 0; for (let f = 0; f < a.frames; f++) q[a.start + f] = o + t.start + Math.min(t.frames - 1, f + skip); } maps.set(key, q); } return q; };
/** a layer ready to be drawn: its sheets, and where in them each frame of the body is */
const layer = (bn, l) => ({ c: [sheets[l.n].m.cut, l.x && sheets[l.x].m.cut], i: [dyed(l.n, l.dye), l.x && dyed(l.x, l.dye)], f: l.n === bn ? null : mapOf(bn, l), back: sheets[l.n].m.back, gem: sheets[l.n].m.gem });
/** [picture, cut list, place in it] of a frame and direction */
const cell = (l, i) => { const v = l.f ? l.f[i >> 3] : i >> 3, s = v >> 16; return [l.i[s], l.c[s], ((v & 65535) * 8 + (i & 7)) * 6]; };

/** one sheet out of all layers: { tex, meta, arm: { tex, meta } | null }. meta is what Sprite.wear wants. ride = sitting in the saddle, see rider.js */
export function compose(q, ride) {
  const N = layers(q, ride), bn = N[0].n, body = sheets[bn].m, n = body.cut.length / 6, L = N.map(l => l && layer(bn, l)), box = new Int16Array(n * 4);
  for (let i = 0; i < n; i++) { let x0 = 999, y0 = 999, x1 = 0, y1 = 0; for (const l of L) { if (!l) continue; const [, c, k] = cell(l, i); if (c[k + 2] < 2 && c[k + 3] < 2) continue; /* nothing of it to be seen */ x0 = Math.min(x0, c[k + 4]); y0 = Math.min(y0, c[k + 5]); x1 = Math.max(x1, c[k + 4] + c[k + 2]); y1 = Math.max(y1, c[k + 5] + c[k + 3]); } box.set([x0, y0, x1 - x0, y1 - y0], i * 4); }
  const W = 2048, cut = new Array(n * 6); let x = 0, y = 0, h = 0; for (const i of Array.from({ length: n }, (_, i) => i).sort((a, b) => box[b * 4 + 3] - box[a * 4 + 3] || box[b * 4 + 2] - box[a * 4 + 2])) { const [ox, oy, w, bh] = box.subarray(i * 4, i * 4 + 4); if (x + w + 1 > W) { x = 0; y += h; h = 0; } cut[i * 6] = x; cut[i * 6 + 1] = y; cut[i * 6 + 2] = w; cut[i * 6 + 3] = bh; cut[i * 6 + 4] = ox; cut[i * 6 + 5] = oy; x += w + 1; h = Math.max(h, bh + 1); }
  const c = canvas(W, y + h), g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  const put = (l, i) => { const [p, m, k] = cell(l, i), o = i * 6; g.drawImage(p, m[k], m[k + 1], m[k + 2], m[k + 3], cut[o] + m[k + 4] - cut[o + 4], cut[o + 1] + m[k + 5] - cut[o + 5], m[k + 2], m[k + 3]); }, [B, ...H] = L, A = H.pop();
  for (let i = 0; i < n; i++) { put(B, i); const under = A && behind(A, i); if (under) put(A, i); for (const l of H) if (l) put(l, i); if (A && !under) put(A, i); }
  const meta = { fw: body.fw, fh: body.fh, base: body.base, anims: body.anims, cut }; return { tex: picture(c), meta, arm: A ? blade(A, H, n, meta) : null }; }
/** is the weapon behind the head in this one */
const behind = (A, i) => A.back[(A.f[i >> 3] & 65535) * 8 + (i & 7)] === '1';
function blade(A, H, n, meta) {
  const I = A.i[0], C = A.c[0], c = canvas(I.width, I.height), g = c.getContext('2d', { willReadFrequently: true }), cut = new Array(n * 6), seen = new Set(); g.drawImage(I, 0, 0); g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < n; i++) { const k = cell(A, i)[2]; for (let j = 0; j < 6; j++) cut[i * 6 + j] = C[k + j]; const at = C[k] + ',' + C[k + 1]; if (!behind(A, i) || seen.has(at)) continue; seen.add(at); const [X, Y, W, Q, ox, oy] = C.slice(k, k + 6);
    for (const l of H) { if (!l) continue; const [pic, m, p] = cell(l, i), x0 = Math.max(ox, m[p + 4]), y0 = Math.max(oy, m[p + 5]), x1 = Math.min(ox + W, m[p + 4] + m[p + 2]), y1 = Math.min(oy + Q, m[p + 5] + m[p + 3]); if (x1 > x0 && y1 > y0) g.drawImage(pic, m[p] + x0 - m[p + 4], m[p + 1] + y0 - m[p + 5], x1 - x0, y1 - y0, X + x0 - ox, Y + y0 - oy, x1 - x0, y1 - y0); } }
  const d = g.getImageData(0, 0, c.width, c.height), p = d.data, gem = new Set(A.gem || []); for (let i = 0; i < p.length; i += 4) if (p[i + 3]) p[i + 3] = gem.has(p[i] << 16 | p[i + 1] << 8 | p[i + 2]) || p[i] === p[i + 2] && p[i] > p[i + 1] + 40 ? 255 : 235; g.putImageData(d, 0, 0);   // fully opaque = it shines, see BLADE in sprite.js
  return { tex: picture(c), meta: { ...meta, cut } }; }
export const picture = c => { const t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.anisotropy = 4; return t; };

// ---- small flat pictures of the same person: title screen, bag, and the round button in the corner
const PAD = 8, buf = canvas(96, 96), bx = buf.getContext('2d', { willReadFrequently: true }), sil = canvas(96, 96), sx = sil.getContext('2d');
function lay(g, l, i, x = PAD, y = PAD) { const [p, c, k] = cell(l, i); g.drawImage(p, c[k], c[k + 1], c[k + 2], c[k + 3], x + c[k + 4], y + c[k + 5], c[k + 2], c[k + 3]); }
function edge(l, i, css, r, a) { sx.globalCompositeOperation = 'source-over'; sx.clearRect(0, 0, 96, 96); lay(sx, l, i); sx.globalCompositeOperation = 'source-in'; sx.fillStyle = css; sx.fillRect(0, 0, 96, 96); bx.globalAlpha = a; for (const [x, y] of [[r, 0], [-r, 0], [0, r], [0, -r]]) bx.drawImage(sil, x, y); bx.globalAlpha = 1; }
/** draws a look on g: anim and frame f of it, direction d (0 = towards us), k screen pixels to a pixel, feet at x, y. false = not loaded yet */
export function paint(g, q, anim, f, d, k, x, y) {
  if (!loaded(q)) return false; const N = layers(q), bn = N[0].n, a = sheets[bn].m.anims[anim] || sheets[bn].m.anims.idle, i = (a.start + f % a.frames) * 8 + d, [B, ...H] = N.map(l => l && layer(bn, l)), A = H.pop(); bx.globalCompositeOperation = 'source-over'; bx.clearRect(0, 0, 96, 96); lay(bx, B, i);
  const arm = () => { const I = ITEMS[q.arm], p = q.plus || 0; if (p >= 7) edge(A, i, I.css, 2, 0.28); if (p >= 4 || I.glow) edge(A, i, I.css, 1, p >= 7 ? 0.95 : 0.6); lay(bx, A, i); }, under = A && behind(A, i);
  if (under) arm(); for (const l of H) if (l) lay(bx, l, i); if (A && !under) arm(); if (q.arm || q.adv || q.job) ink(q);
  g.imageSmoothingEnabled = false; g.drawImage(buf, Math.round(x - (40 + PAD) * k), Math.round(y - (68 + PAD) * k), 96 * k, 96 * k); return true; }
/** pure magenta in a sheet stands for the colour of the aura: the game paints it on the card, here it is done by hand */
function ink(q) { const css = ITEMS[q.arm]?.css || '#8fdcff', c = [1, 3, 5].map(i => parseInt(css.slice(i, i + 2), 16)), d = bx.getImageData(0, 0, 96, 96), p = d.data; let any = false; for (let i = 0; i < p.length; i += 4) if (p[i + 3] && p[i] === p[i + 2] && p[i] > p[i + 1] + 40) { const l = p[i] / 255, w = p[i + 1] / 255; for (let j = 0; j < 3; j++) p[i + j] = Math.min(255, c[j] * l * 0.9 + 255 * w); any = true; } if (any) bx.putImageData(d, 0, 0); }
