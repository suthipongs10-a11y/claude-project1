// Dressing the traveller. Body, hair, hats and weapons are separate sheets with the same frames (tools/bake_novice.cpp); whenever
// something is put on or taken off they are laid over each other once into one sheet, so the fighter is still drawn as a single card.
// The weapon also gets a sheet of its own, without what the head hides: that is the part that shines, standing or fighting.
import * as THREE from 'three';
import { ITEMS } from './items.js';

const DIR = './assets/wear/', FULL = { wolf: 1, dragon: 1 };   // ears and horns leave the hair alone, everything else presses it flat
/** the layers of a look, from the skin outwards */
const names = q => [`body_${q.sex}`, `${q.hat && !FULL[q.hat] ? 'flat' : 'hair'}_${q.sex}`, q.hat && `hat_${q.hat}`, q.arm && `arm_${q.arm}`];
const sheets = {}, canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const need = n => sheets[n]?.i ? Promise.resolve(sheets[n]) : (sheets[n] ||= { p: Promise.all([fetch(`${DIR}${n}.json`).then(r => { if (!r.ok) throw new Error(n); return r.json(); }), new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error(n)); i.src = `${DIR}${n}.png`; })]).then(([m, i]) => Object.assign(sheets[n], { m, i })).catch(e => { delete sheets[n]; throw e; }) }).p;
/** loads what a look needs; true once all of it is there */
export const ready = q => Promise.all(names(q).filter(Boolean).map(need)).then(() => true);
export const loaded = q => names(q).every(n => !n || sheets[n]?.i);

/** the same moment in a layer that has no picture of its own for it: closed eyes change only the face */
const frameOf = (body, m, f) => { const A = body.anims, B = m.anims; for (const k in A) { const a = A[k]; if (f < a.start || f >= a.start + a.frames) continue; const b = B[k]; return b ? b.start + f - a.start : B.idle.start + 4 + f - a.start; } return f; };
const maps = new Map(), mapOf = (body, n) => { let q = maps.get(n); if (!q) { const m = sheets[n].m, N = body.cut.length / 48; maps.set(n, q = Uint16Array.from({ length: N }, (_, f) => frameOf(body, m, f))); } return q; };

/** one sheet out of all layers: { tex, meta, arm: { tex, meta } | null }. meta is what Sprite.wear wants */
export function compose(q) {
  const [bn, hn, tn, an] = names(q), body = sheets[bn].m, n = body.cut.length / 6, L = [bn, hn, tn, an].map(k => k && { c: sheets[k].m.cut, i: sheets[k].i, f: k === bn ? null : mapOf(body, k) }), back = an && sheets[an].m.back;
  const at = (l, i) => ((l.f ? l.f[i >> 3] : i >> 3) * 8 + (i & 7)), box = new Int16Array(n * 4);
  for (let i = 0; i < n; i++) { let x0 = 999, y0 = 999, x1 = 0, y1 = 0; for (const l of L) { if (!l) continue; const k = at(l, i) * 6, c = l.c; x0 = Math.min(x0, c[k + 4]); y0 = Math.min(y0, c[k + 5]); x1 = Math.max(x1, c[k + 4] + c[k + 2]); y1 = Math.max(y1, c[k + 5] + c[k + 3]); } box.set([x0, y0, x1 - x0, y1 - y0], i * 4); }
  const W = 2048, cut = new Array(n * 6); let x = 0, y = 0, h = 0; for (const i of Array.from({ length: n }, (_, i) => i).sort((a, b) => box[b * 4 + 3] - box[a * 4 + 3] || box[b * 4 + 2] - box[a * 4 + 2])) { const [ox, oy, w, bh] = box.subarray(i * 4, i * 4 + 4); if (x + w + 1 > W) { x = 0; y += h; h = 0; } cut[i * 6] = x; cut[i * 6 + 1] = y; cut[i * 6 + 2] = w; cut[i * 6 + 3] = bh; cut[i * 6 + 4] = ox; cut[i * 6 + 5] = oy; x += w + 1; h = Math.max(h, bh + 1); }
  const c = canvas(W, y + h), g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  const put = (l, i) => { const k = at(l, i) * 6, m = l.c, o = i * 6; g.drawImage(l.i, m[k], m[k + 1], m[k + 2], m[k + 3], cut[o] + m[k + 4] - cut[o + 4], cut[o + 1] + m[k + 5] - cut[o + 5], m[k + 2], m[k + 3]); }, [B, H, T, A] = L;
  for (let i = 0; i < n; i++) { put(B, i); const under = A && back[at(A, i)] === '1'; if (under) put(A, i); put(H, i); if (T) put(T, i); if (A && !under) put(A, i); }
  const meta = { fw: body.fw, fh: body.fh, base: body.base, anims: body.anims, cut }; return { tex: picture(c), meta, arm: A ? blade(A, H, T, back, at, n, meta) : null }; }
function blade(A, H, T, back, at, n, meta) {
  const c = canvas(A.i.width, A.i.height), g = c.getContext('2d'), cut = new Array(n * 6), seen = new Set(); g.drawImage(A.i, 0, 0); g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < n; i++) { const w = at(A, i), k = w * 6; for (let j = 0; j < 6; j++) cut[i * 6 + j] = A.c[k + j]; if (back[w] !== '1' || seen.has(w)) continue; seen.add(w); const [X, Y, W, Q, ox, oy] = A.c.slice(k, k + 6);
    for (const l of [H, T]) { if (!l) continue; const p = at(l, i) * 6, m = l.c, x0 = Math.max(ox, m[p + 4]), y0 = Math.max(oy, m[p + 5]), x1 = Math.min(ox + W, m[p + 4] + m[p + 2]), y1 = Math.min(oy + Q, m[p + 5] + m[p + 3]); if (x1 > x0 && y1 > y0) g.drawImage(l.i, m[p] + x0 - m[p + 4], m[p + 1] + y0 - m[p + 5], x1 - x0, y1 - y0, X + x0 - ox, Y + y0 - oy, x1 - x0, y1 - y0); } }
  return { tex: picture(c), meta: { ...meta, cut } }; }
const picture = c => { const t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.anisotropy = 4; return t; };

// ---- small flat pictures of the same person: title screen, bag, and the round button in the corner
const PAD = 8, buf = canvas(96, 96), bx = buf.getContext('2d'), sil = canvas(96, 96), sx = sil.getContext('2d');
function lay(g, n, f, d, x = PAD, y = PAD) { const s = sheets[n], k = (f * 8 + d) * 6, c = s.m.cut; g.drawImage(s.i, c[k], c[k + 1], c[k + 2], c[k + 3], x + c[k + 4], y + c[k + 5], c[k + 2], c[k + 3]); }
function edge(n, f, d, css, r, a) { sx.globalCompositeOperation = 'source-over'; sx.clearRect(0, 0, 96, 96); lay(sx, n, f, d); sx.globalCompositeOperation = 'source-in'; sx.fillStyle = css; sx.fillRect(0, 0, 96, 96); bx.globalAlpha = a; for (const [x, y] of [[r, 0], [-r, 0], [0, r], [0, -r]]) bx.drawImage(sil, x, y); bx.globalAlpha = 1; }
/** draws a look on g: anim and frame f of it, direction d (0 = towards us), k screen pixels to a pixel, feet at x, y. false = not loaded yet */
export function paint(g, q, anim, f, d, k, x, y) {
  if (!loaded(q)) return false; const [bn, hn, tn, an] = names(q), body = sheets[bn].m, a = body.anims[anim], F = a.start + f % a.frames; bx.globalCompositeOperation = 'source-over'; bx.clearRect(0, 0, 96, 96); lay(bx, bn, F, d);
  const arm = () => { const w = mapOf(body, an)[F], I = ITEMS[q.arm], p = q.plus || 0; if (p >= 7) edge(an, w, d, I.css, 2, 0.28); if (p >= 4 || I.glow) edge(an, w, d, I.css, 1, p >= 7 ? 0.95 : 0.6); lay(bx, an, w, d); }, under = an && sheets[an].m.back[mapOf(body, an)[F] * 8 + d] === '1';
  if (under) arm(); lay(bx, hn, mapOf(body, hn)[F], d); if (tn) lay(bx, tn, mapOf(body, tn)[F], d); if (an && !under) arm();
  g.imageSmoothingEnabled = false; g.drawImage(buf, Math.round(x - (40 + PAD) * k), Math.round(y - (68 + PAD) * k), 96 * k, 96 * k); return true; }
