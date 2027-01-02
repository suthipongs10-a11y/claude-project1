// Dressing the traveller. Body, hair, masks, hats and weapons are separate sheets with the same skeleton (tools/bake_wear.cpp);
// whenever something is put on or taken off they are laid over each other once into one sheet, so the fighter is still drawn as a
// single card. The weapon also gets a sheet of its own, without what the head hides: that is the part that shines, standing or fighting.
import * as THREE from 'three';
import { ITEMS } from './items.js';
import { sheet } from './util.js';
import { flatly } from './wings.js';
import { WAYS } from './ways.js';
import { HANDS } from './pins.js';
import { TAU } from './util.js';
import { WAS as FORMER } from './trophies.js';
import { HUES, WAS, hairSheet } from './hair.js';
import { painted } from './pro.js';

const DIR = './assets/wear/', FULL = { wolf: 1, dragon: 1, stripes: 1, headset: 1, bunny: 1, floral: 1, tiara: 1, nimbus: 1, devil: 1, warcrown: 1, starcrown: 1, galecrown: 1, suncrown: 1, nightcrown: 1, forgecrown: 1, neko: 1, wyrmling: 1, chick: 1, pioneer: 1, arachnehelm: 1, arbiterhelm: 1, zenithhelm: 1 };   // ears, horns and what is only laid on it leave the hair alone, everything else presses it flat
/** the colour of the hair in the greater forms, darkest first, for those who have not chosen their own (hair.js); WAS = the colours it has on the sheets */
const HAIR = {
  knight: [0x76688a, 0xb0a4ac, 0xe0d6c4, 0xf8f0d6, 0xffffff], mage: [0x4a3a7c, 0x7e6cb4, 0xb4a4de, 0xdcd2f6, 0xffffff], archer: [0x3f7264, 0x86b488, 0xc6cc84, 0xf0e4a0, 0xfffad4], priest: [0x94704e, 0xc8a26c, 0xeed69c, 0xfff2c8, 0xfffff2], assassin: [0x565a85, 0x8a90b9, 0xb9c2de, 0xe2e8f5, 0xffffff], merchant: [0x6a1c1a, 0xa8381c, 0xe06428, 0xfa9a46, 0xffd894] };
/** where the pictures of somebody in the saddle are: the same layers, sitting, with all their moves in one sheet */
const RIDE = 'ride/';
/** the layers of a look, from the skin outwards: { n: sheet, pre: what stands before the names of its moves, dye, own }. Heads are shared by all
 *  classes and hold their moves in the saddle as well, and so do weapons; bodies have another sheet for those. own = made for this class only, so
 *  its moves have its names */
function layers(q, ride) {
  const j = q.job || 'novice', pre = ride ? 'ride:' : '', head = (n, dye, own) => n && { n, pre, dye, own: own || !!ride }, only = n => ({ n: (ride ? RIDE : '') + n, pre: '', own: true }), flat = q.hat && !FULL[FORMER[q.hat] || q.hat], own = q.hat && ITEMS[q.hat].cls;
  return [only(`body_${j}${q.adv ? q.god ? 3 : 2 : ''}_${q.sex}${j === 'novice' && q.dress ? '@' + q.dress : ''}`), q.hair ? { ...head(hairSheet(q.sex, q.hair, flat)), hue: q.hue } : flat || !q.adv ? head(`${flat ? 'flat' : 'hair'}_${q.sex}`, q.adv ? j : null) : head(`hair_${j}2_${q.sex}`, null, true), head(q.mask && `mask_${q.mask}`), head(q.mouth && `mouth_${q.mouth}`), q.hat ? head(ITEMS[q.hat].pro ? 'hat_straw@hat' : FORMER[q.hat] ? `hat_${FORMER[q.hat]}@${q.hat}` /* a hat that the divine fire has woken: the same sheet in other colours */ : `hat_${q.hat}`, null, !!own) : null, q.arm ? head(ITEMS[q.arm].pro ? 'arm_knuckle@arm' : `arm_${q.arm}${q.adv ? '_2' : ''}`, null, true) : null]; }
/** the sheet of a pair of wings: they are no layer, but stand behind and before all the others (wings.js) */
const span = q => q.wing ? 'wing_' + q.wing.slice(0, -4) : null;
const sheets = {}, canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const pull = n => sheet(`${DIR}${n}.png`, n.startsWith('wing_') || n === 'capes' ? { premultiplyAlpha: 'none' } : undefined), rest = ms => new Promise(r => setTimeout(r, ms));
/** a sheet; a bad connection gets two more tries, and after that a short pause before anybody may ask again */
const load = n => sheets[n]?.i ? Promise.resolve(sheets[n]) : n.includes('@') ? (sheets[n] ||= { p: load(n.split('@')[0]).then(S => Object.assign(sheets[n], { m: S.m, i: painted(S.i, n.split('@')[1]) })).catch(e => { delete sheets[n]; throw e; }) }).p /* another one in other colours */ : (sheets[n] ||= { p: pull(n).catch(() => rest(700).then(() => pull(n))).catch(() => rest(1500).then(() => pull(n))).then(([m, i]) => { m.pin = n.replace('body_', ''); /* the name of a body in pins.js */ return Object.assign(sheets[n], { m, i }); }).catch(e => { setTimeout(() => { delete sheets[n]; }, 2000); throw Object.assign(e, { net: true }); }) }).p;
/** sheets that only somebody who leafs through the catalogue has asked for: they are let go again */
const lent = new Set(), need = n => { lent.delete(n); return load(n); };
const files = (q, ride) => [...layers(q, ride).filter(Boolean).map(l => l.n), span(q), q.cape && 'capes', q.shield && 'shields'].filter(Boolean);
/** loads what a look needs; true once all of it is there */
export const ready = (q, ride) => Promise.all(files(q, ride).map(need)).then(() => true);
/** forgets what was only leafed through, but for the sheets of these looks */
export const shed = (...keep) => { const K = new Set(keep.flatMap(q => files(q))); for (const n of lent) if (!K.has(n) && sheets[n]?.i) { delete sheets[n]; lent.delete(n); } };
/** the same as ready() for a look that is only looked at */
export const browse = q => { shed(q); const L = files(q); for (const n of L.flatMap(n => n.includes('@') ? [n, n.split('@')[0]] : n) /* what is painted over comes with the sheet under it */) if (!sheets[n]) lent.add(n); return Promise.all(L.map(load)).then(() => true); };
/** the wings of legend are baked in two ramps of violet and rose; everybody has them in the colour of his way: the plates in it, what shines a little warmer and brighter */
const PLATE = [0x3a1c5c, 0x6c3aa0, 0x9c64d4, 0xc89cf4, 0xf0dcff], GLEAM = [0x5c1c4c, 0xa83c80, 0xe46cb0, 0xffa4d4, 0xffe0f4], C0 = new THREE.Color(), hsl = { h: 0, s: 0, l: 0 };
const ramp = (css, L, turn, k) => { C0.set(css).getHSL(hsl, THREE.SRGBColorSpace); return L.map(l => C0.setHSL((hsl.h + turn + 1) % 1, Math.min(1, hsl.s * k) * (l > 0.8 ? 0.85 : 1), l, THREE.SRGBColorSpace).getHex(THREE.SRGBColorSpace)); };
function tinted(S, job, way) { const W = WAYS[job]?.[way - 1], css = W?.css || ITEMS[job + 'wing'].css, key = 'way' + way; if (S[key]) return S[key]; const c = S[key] = canvas(S.i.width, S.i.height), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(S.i, 0, 0); const d = g.getImageData(0, 0, c.width, c.height), p = d.data, from = [], to = [];
  for (const [a, b] of [[PLATE, ramp(css, [0.17, 0.33, 0.5, 0.68, 0.88], 0, 0.72)], [GLEAM, ramp(css, [0.36, 0.54, 0.68, 0.82, 0.94], 0.03, 1.15)]]) { a.forEach((v, i) => { from.push(v); to.push(b[i]); }); for (const f of [0.5, 0.8]) { from.push(line(a[0], f)); to.push(line(b[0], f)); } }
  const F = from.map(v => [v >> 16, v >> 8 & 255, v & 255]), seen = new Map(), find = v => { let r = seen.get(v); if (r === undefined) { r = -1; let m = 8; /* the canvas rounds a little where a pixel is not opaque */ F.forEach((q, i) => { const e = Math.abs(q[0] - (v >> 16)) + Math.abs(q[1] - (v >> 8 & 255)) + Math.abs(q[2] - (v & 255)); if (e < m) { m = e; r = to[i]; } }); seen.set(v, r); } return r; };
  for (let i = 0; i < p.length; i += 4) if (p[i + 3]) { const v = find(p[i] << 16 | p[i + 1] << 8 | p[i + 2]); if (v >= 0) { p[i] = v >> 16; p[i + 1] = v >> 8 & 255; p[i + 2] = v & 255; } } g.putImageData(d, 0, 0); return c; }
/** the picture of the wings of a look, and what it is called */
const pair = q => { const S = sheets[span(q)]; return !S?.i ? null : ITEMS[q.wing].legend ? tinted(S, q.wing.slice(0, -4), q.way || 0) : S.i; };
export const wingId = q => q.wing ? q.wing + (ITEMS[q.wing].legend ? q.way || 0 : '') : null;
/** the wings of a look for Sprite.wing, once they are there: { id, tex, meta }, or null. Everybody who has such a pair shares one picture */
const wingOf = q => { const S = sheets[span(q)], i = pair(q); return i ? { id: wingId(q), tex: (S.tex ||= new Map()).get(i) || S.tex.set(i, picture(i)).get(i), meta: S.m } : null; };
/** a cloak hangs on the back like a pair of wings, and all cloaks are in one sheet (tools/bake_gear.cpp), one after the other */
const cloak = id => { const S = sheets.capes, m = S?.i && S.m; if (!m || !id) return null; const k = m.names.indexOf(id), n = m.half * 96; if (k < 0) return null; const { every, ...anims } = m.anims; return (S.each ||= {})[id] ||= { anims, half: m.half, cut: m.cut.slice(k * n, (k + 1) * n) }; };
const capeOf = q => { const meta = cloak(q.cape), S = sheets.capes; return meta && { id: q.cape, tex: S.tex ||= picture(S.i), meta }; };
/** all that is on the back of a look, for Sprite.back, once it is there */
export const backOf = q => ({ wing: wingOf(q), cape: capeOf(q) });
export const backId = q => [wingId(q), q.cape || ''].join();
/** the same as a promise, for the others in the world: nobody has to wait for it, or stays unseen without it; null = it did not come */
export const backsOf = q => Promise.all([span(q), q.cape && 'capes'].filter(Boolean).map(need)).then(() => backOf(q), () => null);
const there = q => files(q).every(n => sheets[n]?.i);
export const loaded = q => there(q) && (files(q).forEach(n => lent.delete(n)), true);

/** the line round a shape, as the baker mixes it from the darkest shade: in the shadow, and on the lit side */
const line = (c, f) => (c >> 16) * f + 10 << 16 | (c >> 8 & 255) * f + 6 << 8 | (c & 255) * f + 16;
/** which colour becomes which: from the hair on the sheets to another one, with the line around it */
const turns = to => { const m = new Map(WAS.map((v, i) => [v, to[i]])); for (const f of [0.5, 0.8]) m.set(line(WAS[0], f), line(to[0], f)); return m; }, TURN = HUES.map(([, to]) => turns(to)), recolour = (p, m) => { for (let i = 0; i < p.length; i += 4) { const v = m.get(p[i] << 16 | p[i + 1] << 8 | p[i + 2]); if (v !== undefined) { p[i] = v >> 16; p[i + 1] = v >> 8 & 255; p[i + 2] = v & 255; } } };
/** the hair in a small picture, d = its ImageData, in one of the colours of hair.js */
export const dye = (d, hue) => { if (hue > 1) recolour(d.data, TURN[hue - 1]); return d; };
/** a whole sheet in the colour somebody has chosen. There are so many of them that only the last few are kept */
const TINTS = new Map(), tint = (n, hue) => { const S = sheets[n]; if (!(hue > 1)) return S.i; const key = n + hue; let c = TINTS.get(key); if (c?.of !== S.i) { c = canvas(S.i.width, S.i.height); c.of = S.i; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(S.i, 0, 0); const d = g.getImageData(0, 0, c.width, c.height); recolour(d.data, TURN[hue - 1]); g.putImageData(d, 0, 0); } TINTS.delete(key); TINTS.set(key, c); if (TINTS.size > 6) TINTS.delete(TINTS.keys().next().value); return c; };
/** the same sheet with its hair dyed */
const dyed = (n, j) => { const S = sheets[n], to = HAIR[j]; if (!to) return S.i; if (S[j]) return S[j]; const c = S[j] = canvas(S.i.width, S.i.height), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(S.i, 0, 0); const d = g.getImageData(0, 0, c.width, c.height), p = d.data; recolour(p, turns(to)); g.putImageData(d, 0, 0); return c; };
/** where a layer keeps every frame of a body. A shared sheet knows a move by the name the body gives it (as); closed eyes change only
 *  the face (skip = how far into that move) */
const maps = new Map(), mapOf = (bn, l) => { const key = bn + '|' + l.n; let q = maps.get(key); if (!q) { const A = sheets[bn].m.anims, B = sheets[l.n].m.anims, N = sheets[bn].m.cut.length / 48; q = new Uint32Array(N); for (const k in A) { const a = A[k], w = l.pre + (l.own ? k : a.as || k), t = B[w] || B.idle, skip = l.own && B[w] ? 0 : a.skip || 0; for (let f = 0; f < a.frames; f++) q[a.start + f] = t.start + Math.min(t.frames - 1, f + skip); } maps.set(key, q); } return q; };
/** a layer ready to be drawn: its sheet, and where in it each frame of the body is. one = only a single picture is wanted: its hair gets its colour there (lay) */
const layer = (bn, l, one) => ({ c: sheets[l.n].m.cut, i: l.hue && !one ? tint(l.n, l.hue) : dyed(l.n, l.dye), turn: one && l.hue > 1 ? TURN[l.hue - 1] : null, f: l.n === bn ? null : mapOf(bn, l), back: sheets[l.n].m.back, gem: sheets[l.n].m.gem });
/** the shield on the left arm: two layers, what is seen of it before the body and what behind. Every shield is there in five tilts and eight directions, and
 *  where the arm is in each picture comes from pins.js */
function guard(bn, id) {
  const S = sheets.shields, B = sheets[bn].m, s = HANDS[B.pin], k = S?.i && s ? S.m.names.indexOf(id) : -1; if (k < 0) return null; const key = bn + '|' + id; if ((S.on ||= {})[key]) return S.on[key]; const n = s.length / 7, C = S.m.cut, F = { i: S.i, c: new Int16Array(n * 48), f: null }, K = { i: S.i, c: new Int16Array(n * 48), f: null }, cp = Math.cos(27 / 180 * Math.PI), sp = Math.sin(27 / 180 * Math.PI), at = i => s.charCodeAt(i) - 79;
  for (let i = 0; i < n; i++) { const o = i * 7, X = at(o) / 2, Y = at(o + 1) / 2 + 20, Z = at(o + 2) / 2, turn = +s[o + 3], bits = parseInt(s.slice(o + 5, o + 7), 16); for (let d = 0; d < 8; d++) { const a = d * TAU / 8, x = Math.cos(a), y = Math.sin(a), q = (k * 40 + +s[o + 4] * 8 + (d + turn) % 8) * 6, to = (bits >> d & 1 ? F : K).c, p = (i * 8 + d) * 6; to.set([C[q], C[q + 1], C[q + 2], C[q + 3], C[q + 4] - S.m.fw / 2 + B.fw / 2 + Math.round(X * x + Z * y), C[q + 5] - S.m.base + B.base - Math.round(Y * cp - (Z * x - X * y) * sp)], p); } }
  return S.on[key] = { front: F, back: K }; }
/** [picture, cut list, place in it] of a frame and direction */
const cell = (l, i) => [l.i, l.c, ((l.f ? l.f[i >> 3] : i >> 3) * 8 + (i & 7)) * 6];

/** one sheet out of all layers: { tex, meta, arm: { tex, meta } | null }. meta is what Sprite.wear wants. ride = sitting in the saddle, see rider.js */
export function compose(q, ride) {
  const N = layers(q, ride), bn = N[0].n, body = sheets[bn].m, n = body.cut.length / 6, G = q.shield ? guard(bn, q.shield) : null, L = [...N.map(l => l && layer(bn, l)), G?.front, G?.back], box = new Int16Array(n * 4);
  for (let i = 0; i < n; i++) { let x0 = 999, y0 = 999, x1 = 0, y1 = 0; for (const l of L) { if (!l) continue; const [, c, k] = cell(l, i); if (c[k + 2] < 2 && c[k + 3] < 2) continue; /* nothing of it to be seen */ x0 = Math.min(x0, c[k + 4]); y0 = Math.min(y0, c[k + 5]); x1 = Math.max(x1, c[k + 4] + c[k + 2]); y1 = Math.max(y1, c[k + 5] + c[k + 3]); } box.set([x0, y0, x1 - x0, y1 - y0], i * 4); }
  const W = 2048, cut = new Array(n * 6); let x = 0, y = 0, h = 0; for (const i of Array.from({ length: n }, (_, i) => i).sort((a, b) => box[b * 4 + 3] - box[a * 4 + 3] || box[b * 4 + 2] - box[a * 4 + 2])) { const [ox, oy, w, bh] = box.subarray(i * 4, i * 4 + 4); if (x + w + 1 > W) { x = 0; y += h; h = 0; } cut[i * 6] = x; cut[i * 6 + 1] = y; cut[i * 6 + 2] = w; cut[i * 6 + 3] = bh; cut[i * 6 + 4] = ox; cut[i * 6 + 5] = oy; x += w + 1; h = Math.max(h, bh + 1); }
  const c = canvas(W, y + h), g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  const put = (l, i) => { const [p, m, k] = cell(l, i), o = i * 6; if (m[k + 2] && m[k + 3]) g.drawImage(p, m[k], m[k + 1], m[k + 2], m[k + 3], cut[o] + m[k + 4] - cut[o + 4], cut[o + 1] + m[k + 5] - cut[o + 5], m[k + 2], m[k + 3]); }, [B, ...H] = L.slice(0, N.length), A = H.pop();
  for (let i = 0; i < n; i++) { if (G) put(G.back, i); put(B, i); const under = A && behind(A, i); if (under) put(A, i); for (const l of H) if (l) put(l, i); if (G) put(G.front, i); if (A && !under) put(A, i); }
  const meta = { fw: body.fw, fh: body.fh, base: body.base, anims: body.anims, cut, pin: body.pin }; return { tex: picture(c), meta, arm: A ? blade(A, G ? [...H, G.front] : H, n, meta) : null }; }
/** is the weapon behind the head in this one */
const behind = (A, i) => A.back[A.f[i >> 3] * 8 + (i & 7)] === '1';
function blade(A, H, n, meta) {
  const I = A.i, C = A.c, c = canvas(I.width, I.height), g = c.getContext('2d', { willReadFrequently: true }), cut = new Array(n * 6), seen = new Set(); g.drawImage(I, 0, 0); g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < n; i++) { const k = cell(A, i)[2]; for (let j = 0; j < 6; j++) cut[i * 6 + j] = C[k + j]; const at = C[k] + ',' + C[k + 1]; if (!behind(A, i) || seen.has(at)) continue; seen.add(at); const [X, Y, W, Q, ox, oy] = C.slice(k, k + 6);
    for (const l of H) { if (!l) continue; const [pic, m, p] = cell(l, i), x0 = Math.max(ox, m[p + 4]), y0 = Math.max(oy, m[p + 5]), x1 = Math.min(ox + W, m[p + 4] + m[p + 2]), y1 = Math.min(oy + Q, m[p + 5] + m[p + 3]); if (x1 > x0 && y1 > y0) g.drawImage(pic, m[p] + x0 - m[p + 4], m[p + 1] + y0 - m[p + 5], x1 - x0, y1 - y0, X + x0 - ox, Y + y0 - oy, x1 - x0, y1 - y0); } }
  const d = g.getImageData(0, 0, c.width, c.height), p = d.data, gem = new Set(A.gem || []); for (let i = 0; i < p.length; i += 4) if (p[i + 3]) p[i + 3] = gem.has(p[i] << 16 | p[i + 1] << 8 | p[i + 2]) || p[i] === p[i + 2] && p[i] > p[i + 1] + 40 ? 255 : 235; g.putImageData(d, 0, 0);   // fully opaque = it shines, see BLADE in sprite.js
  return { tex: picture(c), meta: { ...meta, cut } }; }
/** a texture of a canvas, or of a picture that came with a sheet */
export const picture = c => { const t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.anisotropy = 4; return t; };

// ---- small flat pictures of the same person: title screen, bag, and the round button in the corner
const PAD = 8, buf = canvas(96, 96), bx = buf.getContext('2d', { willReadFrequently: true }), sil = canvas(96, 96), sx = sil.getContext('2d'), pot = canvas(96, 96), px = pot.getContext('2d', { willReadFrequently: true });
function lay(g, l, i, x = PAD, y = PAD) { const [p, c, k] = cell(l, i); if (l.turn) { const w = c[k + 2], h = c[k + 3]; if (!w || !h) return; px.clearRect(0, 0, 96, 96); px.drawImage(p, c[k], c[k + 1], w, h, 0, 0, w, h); const d = px.getImageData(0, 0, w, h); recolour(d.data, l.turn); px.putImageData(d, 0, 0); g.drawImage(pot, 0, 0, w, h, x + c[k + 4], y + c[k + 5], w, h); return; } if (c[k + 2] && c[k + 3]) g.drawImage(p, c[k], c[k + 1], c[k + 2], c[k + 3], x + c[k + 4], y + c[k + 5], c[k + 2], c[k + 3]); }
function edge(l, i, css, r, a) { sx.globalCompositeOperation = 'source-over'; sx.clearRect(0, 0, 96, 96); lay(sx, l, i); sx.globalCompositeOperation = 'source-in'; sx.fillStyle = css; sx.fillRect(0, 0, 96, 96); bx.globalAlpha = a; for (const [x, y] of [[r, 0], [-r, 0], [0, r], [0, -r]]) bx.drawImage(sil, x, y); bx.globalAlpha = 1; }
/** draws a look on g: anim and frame f of it, direction d (0 = towards us), k screen pixels to a pixel, feet at x, y. false = not loaded yet */
export function paint(g, q, anim, f, d, k, x, y) {
  if (!there(q)) return false; const N = layers(q), bn = N[0].n, a = sheets[bn].m.anims[anim] || sheets[bn].m.anims.idle, i = (a.start + f % a.frames) * 8 + d, [B, ...H] = N.map(l => l && layer(bn, l, true)), A = H.pop(); bx.globalCompositeOperation = 'source-over'; bx.clearRect(0, 0, 96, 96); const G = q.shield ? guard(bn, q.shield) : null; if (G) lay(bx, G.back, i); lay(bx, B, i);
  const arm = () => { const I = ITEMS[q.arm], p = q.plus || 0; if (p >= 7) edge(A, i, I.css, 2, 0.28); if (p >= 4 || I.glow) edge(A, i, I.css, 1, p >= 7 ? 0.95 : 0.6); lay(bx, A, i); }, under = A && behind(A, i);
  if (under) arm(); for (const l of H) if (l) lay(bx, l, i); if (G) lay(bx, G.front, i); if (A && !under) arm(); if (q.arm || q.adv || q.job) ink(q);
  const X = Math.round(x - (40 + PAD) * k), Y = Math.round(y - (68 + PAD) * k), S = sheets[span(q)], hang = [q.cape && [cloak(q.cape), sheets.capes.i], S && [S.m, pair(q)]].filter(Boolean).map(([m, pic]) => [m, pic, flatly(m, sheets[bn].m, anim, f, d)]), wing = ([m, pic, W], b) => { const C = m.cut, j = W[b], p = j * 6; if (C[p + 2] > 1 || C[p + 3] > 1) g.drawImage(pic, C[p], C[p + 1], C[p + 2], C[p + 3], X + (40 + PAD + W[2] + C[p + 4]) * k, Y + (68 + PAD - W[3] + C[p + 5]) * k, C[p + 2] * k, C[p + 3] * k); };
  g.imageSmoothingEnabled = false; for (const w of [...hang].reverse()) wing(w, 0); g.drawImage(buf, X, Y, 96 * k, 96 * k); for (const w of hang) wing(w, 1); return true; }
/** pure magenta in a sheet stands for the colour of the aura: the game paints it on the card, here it is done by hand */
function ink(q) { const css = ITEMS[q.arm]?.css || '#8fdcff', c = [1, 3, 5].map(i => parseInt(css.slice(i, i + 2), 16)), d = bx.getImageData(0, 0, 96, 96), p = d.data; let any = false; for (let i = 0; i < p.length; i += 4) if (p[i + 3] && p[i] === p[i + 2] && p[i] > p[i + 1] + 40) { const l = p[i] / 255, w = p[i + 1] / 255; for (let j = 0; j < 3; j++) p[i + j] = Math.min(255, c[j] * l * 0.9 + 255 * w); any = true; } if (any) bx.putImageData(d, 0, 0); }
