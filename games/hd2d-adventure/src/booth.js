// A shop as it stands in the world: a small stall of wood with a striped roof, or a cloth on the ground with the goods on it. The one of the player (stall.js) and
// those of all the others (shops.js) are made here. What is sold and for how much is decided elsewhere.
import * as THREE from 'three';
import { icon, recent } from './items.js';
import { Builder, mat, SOLID, colliders } from './props.js';
import { withShadow, material, loadTexture, U, SUN } from './shading.js';
import { heightAt, X0, Z0, SX, SZ } from './map.js';
import { indexColliders } from './player.js';
import { PX } from './sprite.js';
import { clamp, FONT } from './util.js';

const WOOD = '#a08a74', DARK = '#6f5a48', PALE = '#d8c3a2', CREAM = '#f3e8d0', WARM = '#c4561c', IRON = '#33302e', GOLD = '#e9b94a';

// ---- the stall of wood. Local +z is the side of the customers; the middle of the counter is near the origin
/** the first goods stand side by side on the counter (how much room there is, y, z), and one more on the crate */
const DESK = [3.1, 0.975, 0.66], CRATE = [-2.02, 0.60, 0.42], PILE = 18; export const TRAY = [2.0, 0.66, 0.42];
function stand() {
  const b = new Builder(), box = (x, y, z, sx, sy, sz, c, k = 0, rx = 0, ry = 0, rz = 0) => b.box(mat(x, y, z, rx, ry, rz), sx, sy, sz, c, k), tone = i => ['#b39a80', '#a48b72', '#ac9379'][i % 3];
  // posts that reach into the ground, so that a slope leaves no gap under them
  for (const x of [-1.5, 1.5]) { box(x, 1.2, -0.85, 0.12, 3.1, 0.12, DARK); box(x, 0.98, 0.70, 0.12, 2.66, 0.12, DARK); }
  box(0, 0.34, 0.36, 2.84, 1.1, 0.86, DARK); for (let i = 0; i < 10; i++) box(-1.305 + i * 0.29, 0.34, 0.80, 0.275, 1.1, 0.06, tone(i)); box(0, 0.10, 0.84, 2.95, 0.10, 0.05, DARK);
  box(0, 0.925, 0.42, 3.24, 0.09, 1.12, PALE); box(0, 0.87, 0.985, 3.24, 0.05, 0.03, GOLD, 2);
  // a runner over the edge of the counter, and the striped roof with its flaps
  for (let i = 0; i < 9; i++) { const c = i % 2 ? CREAM : WARM, x = -1.44 + i * 0.36; box(x, 0.77, 0.99, 0.36, 0.17, 0.025, c, 2); box(x, 0.685, 0.99, 0.25, 0.25, 0.022, c, 2, 0, 0, Math.PI / 4); }
  for (let i = 0; i < 9; i++) { const c = i % 2 ? CREAM : WARM, x = -1.52 + i * 0.38; box(x, 2.64, -0.21, 0.38, 0.055, 1.94, i % 2 ? '#d2bf9b' : '#a5400f' /* it looks straight into the sun */, 2, 0.26); box(x, 2.29, 0.745, 0.38, 0.19, 0.035, c, 2); box(x, 2.195, 0.745, 0.265, 0.265, 0.03, c, 2, 0, 0, Math.PI / 4); }
  box(0, 2.35, 0.69, 3.2, 0.08, 0.08, DARK); box(0, 2.77, -0.88, 3.3, 0.08, 0.08, DARK); for (const x of [-1.72, 1.72]) box(x, 2.67, -0.21, 0.05, 0.08, 1.98, GOLD, 2, 0.26);
  // the board for the name (the letters are a sheet of their own in front of it)
  for (const x of [-0.95, 0.95]) box(x, 2.72, 0.30, 0.08, 0.5, 0.08, DARK); const m = mat(...BOARD), on = (x, y, z, sx, sy, sz, c, k = 0) => b.box(m.clone().multiply(mat(x, y, z)), sx, sy, sz, c, k); on(0, 0, -0.05, 2.56, 0.62, 0.07, '#5b4130'); for (const s of [-1, 1]) { on(0, s * 0.315, -0.02, 2.66, 0.055, 0.11, GOLD, 2); on(s * 1.30, 0, -0.02, 0.055, 0.62, 0.11, GOLD, 2); b.add(new THREE.OctahedronGeometry(0.085, 0), m.clone().multiply(mat(s * 1.30, 0.37, -0.02)), GOLD, 2); }
  // lanterns: glass by day, lit at night
  for (const x of [-1.5, 1.5]) { box(x, 2.24, 0.86, 0.045, 0.045, 0.34, IRON, 2); box(x, 2.14, 1.0, 0.025, 0.2, 0.025, IRON, 2); box(x, 1.90, 1.0, 0.19, 0.25, 0.19, '#ffcf7a', 4); for (const y of [1.755, 2.045]) box(x, y, 1.0, 0.26, 0.045, 0.26, IRON, 2); }
  // crates beside it: one for the coins, one full of fruit, and a sack
  const crate = (x, z, s, a, y = 0) => { const q = mat(x, y + s / 2, z, 0, a, 0), e = s * 0.13, o = (i, j, k, sx, sy, sz, c) => b.box(q.clone().multiply(mat(i, j, k)), sx, sy, sz, c); o(0, 0, 0, s * 0.92, s * 0.92, s * 0.92, WOOD); for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const u = i * s * 0.45, v = j * s * 0.45; o(u, 0, v, e, s, e, PALE); o(0, u, v, s, e, e, PALE); o(u, v, 0, e, e, s, PALE); } };
  crate(2.0, 0.42, 0.62, 0.12); crate(-2.02, 0.42, 0.58, -0.1); crate(-2.0, -0.38, 0.74, 0.16); for (let i = 0; i < 9; i++) b.add(new THREE.IcosahedronGeometry(0.115, 0), mat(-2.2 + (i % 3) * 0.2, 0.78 + (i * 7 % 3) * 0.02, -0.58 + Math.floor(i / 3) * 0.2, i, i * 2), ['#d8574e', '#e9a83c', '#c8433c'][i % 3], 2);
  b.add(new THREE.IcosahedronGeometry(0.34, 1), mat(2.02, 0.26, -0.36, 0, 0.4, 0, [1, 0.95, 0.92]), '#dcc79c', 2); b.add(new THREE.CylinderGeometry(0.15, 0.10, 0.16, 8), mat(2.02, 0.63, -0.36), '#dcc79c', 2); b.add(new THREE.CylinderGeometry(0.115, 0.115, 0.045, 8), mat(2.02, 0.56, -0.36), WARM, 2);
  box(TRAY[0], TRAY[1] - 0.02, TRAY[2], 0.54, 0.04, 0.44, DARK); for (const s of [-1, 1]) { box(TRAY[0] + s * 0.26, TRAY[1] + 0.02, TRAY[2], 0.04, 0.08, 0.44, WOOD); box(TRAY[0], TRAY[1] + 0.02, TRAY[2] + s * 0.21, 0.54, 0.08, 0.04, WOOD); }
  // brass scales at the back of the counter
  b.add(new THREE.CylinderGeometry(0.10, 0.12, 0.04, 8), mat(-0.72, 0.99, 0.08), GOLD, 2); box(-0.72, 1.22, 0.08, 0.035, 0.46, 0.035, GOLD, 2); box(-0.72, 1.44, 0.08, 0.56, 0.03, 0.03, GOLD, 2, 0, 0, 0.09); for (const s of [-1, 1]) { const y = 1.44 + s * 0.025; box(-0.72 + s * 0.26, y - 0.1, 0.08, 0.015, 0.2, 0.015, GOLD, 2); b.add(new THREE.CylinderGeometry(0.11, 0.07, 0.03, 8), mat(-0.72 + s * 0.26, y - 0.21, 0.08), GOLD, 2); }
  return b.geometry(); }
/** a cloth on the ground, before the one who sits behind it (he sits at the origin and looks along +z) */
const MAT = [1.02 /* how far before him */, 2.1, 0.92], ROW = [1.9, 0.07, 0.98], SMALL = 0.62 /* the goods on it are lower than those on a counter: they must not hide him */;
function cloth() {
  const b = new Builder(), [v, w, d] = MAT, box = (x, y, z, sx, sy, sz, c, k = 2) => b.box(mat(x, y, z), sx, sy, sz, c, k); box(0, -0.10, v, w, 0.26, d, CREAM); for (let i = 0; i < 5; i++) box(-w / 2 + 0.13 + i * (w - 0.26) / 4, -0.095, v, 0.2, 0.262, d + 0.004, i % 2 ? '#d98a3c' : WARM);
  for (const s of [-1, 1]) { box(0, -0.088, v + s * (d / 2 - 0.05), w + 0.008, 0.262, 0.05, GOLD); for (let i = 0; i < 12; i++) box(-w / 2 + 0.09 + i * (w - 0.18) / 11, -0.11, v + s * (d / 2 + 0.05), 0.045, 0.25, 0.1, i % 2 ? CREAM : GOLD); }
  return b.geometry(); }
const BOARD = [0, 3.02, 0.40, -0.34];
/** coins in the tray, one after the other: as many of them are drawn as the money is worth */
function heap() { const b = new Builder(); let k = 0; for (let i = 0; i < PILE; i++) { const p = [[-0.13, -0.06], [0.05, 0.07], [0.15, -0.08], [-0.04, -0.09], [-0.14, 0.10], [0.17, 0.09]][i % 6], y = Math.floor(i / 6); b.add(new THREE.CylinderGeometry(0.075, 0.075, 0.03, 9), mat(TRAY[0] + p[0] + (i * 5 % 3 - 1) * 0.008, TRAY[1] + 0.02 + y * 0.033, TRAY[2] + p[1] + (i * 7 % 3 - 1) * 0.008), i % 2 ? '#ffd24f' : '#f0b93a', 2); if (!i) k = b.p.length / 3; } const g = b.geometry(); g.userData.one = k; return g; }

// ---- the name on the board: a sheet of canvas in the light of the land
const SIGN = { side: THREE.DoubleSide, vert: /* glsl */`
varying vec3 vW, vN; varying vec2 vUv; varying float vDepth;
void main() { vec4 w = modelMatrix * vec4(position, 1.), mv = viewMatrix * w; vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vUv = uv; vDepth = -mv.z; gl_Position = projectionMatrix * mv; }`, frag: /* glsl */`
varying vec3 vW, vN; varying vec2 vUv; uniform sampler2D tSign;
void main() { vec3 c = texture2D(tSign, vUv).rgb, L = uSunCol * sat(dot(vN, uSun)) * shadowAt(vW, vN) * cloudAt(vW.xz) + ambient(vN); gl_FragColor = finish(mix(c * L, c * 1.3, uNight * .8), vW); }` };
const cut = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter('th', { granularity: 'grapheme' }) : null, letters = s => cut ? [...cut.segment(s)].map(q => q.segment) : [...s];
/** what hangs beside the name on the board of a merchant: a coin, or the hammer of a Black Smith */
const COIN = (g, x, y) => { g.lineWidth = 4; g.strokeStyle = '#7d4e0c'; g.fillStyle = '#ffdc6b'; g.beginPath(); g.arc(x, y, 21, 0, 7); g.fill(); g.stroke(); g.lineWidth = 2.5; g.strokeStyle = '#b9801c'; g.beginPath(); g.arc(x, y, 14, 0, 7); g.stroke(); g.fillStyle = '#b9801c'; g.fillRect(x - 5, y - 5, 10, 10); g.fillStyle = '#fff6cf'; g.beginPath(); g.arc(x - 9, y - 10, 4, 0, 7); g.fill(); },
  HAMMER = (g, x, y, s) => { g.save(); g.translate(x, y); g.rotate(s * 0.6); g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = '#3c1408'; for (const [c, a, b, w, h] of [['#8a4a22', -4, -12, 8, 40], ['#5c6b76', -19, -26, 38, 19]]) { g.fillStyle = c; g.beginPath(); g.rect(a, b, w, h); g.stroke(); g.fill(); } g.fillStyle = '#c4d2da'; g.fillRect(-19, -26, 38, 6); g.restore(); };
/** fine: 0 = a board of dark wood, 1 = the gold plate of a merchant, 2 = that of a Black Smith, framed in red with rubies in its corners */
function paintSign(c, name, fine = 0) {
  const g = c.getContext('2d'), w = c.width, h = c.height; let max = w - 46;
  if (fine) { const f = g.createLinearGradient(0, 0, 0, h); for (const [k, q] of [[0, '#fff3c4'], [0.42, '#f6cd62'], [0.56, '#e6ab38'], [1, '#c07f1e']]) f.addColorStop(k, q); g.fillStyle = f; g.fillRect(0, 0, w, h); g.globalAlpha = 0.34; g.fillStyle = '#fffbe2'; for (const x of [70, 118, 372]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (x === 118 ? 14 : 34), 0); g.lineTo(x + (x === 118 ? -20 : 0), h); g.lineTo(x - 34, h); g.fill(); } g.globalAlpha = 1; const line = (d, n, q) => { g.strokeStyle = q; g.lineWidth = n; g.strokeRect(d, d, w - 2 * d, h - 2 * d); }; if (fine > 1) { line(6, 12, '#8f1f22'); line(13, 3, '#fff0b4'); } else { line(6, 5, '#8a5710'); line(11, 2.5, '#fff3c0'); }
    if (fine > 1) for (const x of [15, w - 15]) for (const y of [15, h - 15]) { g.save(); g.translate(x, y); g.rotate(Math.PI / 4); g.fillStyle = '#ffe9a0'; g.fillRect(-9, -9, 18, 18); g.fillStyle = '#e23a45'; g.fillRect(-6, -6, 12, 12); g.fillStyle = '#ffb3b0'; g.fillRect(-5, -5, 5, 5); g.restore(); } }
  else { g.fillStyle = '#4a3022'; g.fillRect(0, 0, w, h); g.globalAlpha = 0.16; g.fillStyle = '#1d120c'; for (let i = 0; i < 5; i++) g.fillRect(0, (i + 0.94) * h / 5, w, 3); g.globalAlpha = 1; g.strokeStyle = '#8a6040'; g.lineWidth = 3; g.strokeRect(7, 7, w - 14, h - 14); }
  const L = letters(name), font = n => { g.font = `600 ${n}px ${FONT}`; }; let size = 74, s = L.join(''); if (fine) { font(54); const room = w - 170; if (g.measureText(s).width <= room) { max = room; for (const x of [-1, 1]) (fine > 1 ? HAMMER : COIN)(g, w / 2 + x * (w / 2 - 52), h / 2, x); } /* a long name needs their place */ }
  font(size); while (size > 50 && g.measureText(s).width > max) font(--size); while (L.length > 5 && g.measureText(s).width > max) { L.pop(); s = L.join('').trimEnd() + '…'; }
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; const y = h / 2 + 5; g.lineWidth = fine ? 8 : 7; g.strokeStyle = fine ? 'rgba(255,246,206,.9)' : '#1f120a'; g.strokeText(s, w / 2, y); g.fillStyle = fine ? fine > 1 ? '#6d1016' : '#5a3305' : '#ffe6ac'; g.fillText(s, w / 2, y); }

// ---- the goods: pictures of the bag on the grid of the figures (32 to a metre). They face the lens but have the depth of an upright card, like every figure
const GOODS = { vert: /* glsl */`
attribute vec2 aC; varying vec2 vPx; varying vec3 vW; varying float vDepth;
void main() { vec3 o = (modelMatrix * vec4(position, 1.)).xyz; vPx = uv;
  #ifdef DEPTH_PASS
  vec3 s = normalize(vec3(uSun.x, 0., uSun.z)), r = cross(vec3(0., 1., 0.), s); vW = o + r * aC.x + vec3(0., aC.y, 0.); vDepth = 0.; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.);
  #else
  vec3 r = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), u = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]), f = vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]); gl_Position = projectionMatrix * viewMatrix * vec4(o + r * aC.x + u * aC.y, 1.);
  vW = o + r * aC.x + vec3(0., aC.y / max(.45, u.y), 0.); vec4 q = viewMatrix * vec4(vW + f * .30, 1.); vDepth = -q.z; q = projectionMatrix * q; gl_Position.z = q.z / q.w * gl_Position.w;
  #endif
}`, frag: /* glsl */`
varying vec2 vPx; varying vec3 vW; uniform sampler2D tIcons; uniform vec2 uSheet;
void main() { vec2 s = floor(vPx + .5), w = max(fwidth(vPx), vec2(1e-4)), p = s + clamp((vPx - s) / w, -.5, .5); vec4 t = texture2D(tIcons, p / uSheet); if (t.a < .5) discard;
  #ifdef DEPTH_PASS
  gl_FragColor = vec4(1.);
  #else
  vec3 c = pow(t.rgb / t.a, vec3(1.12)), L = uSunCol * .345 * mix(.25, 1., shadowAt(vW, vec3(0., .4, 0.) + uSun * .6) * cloudAt(vW.xz)) + uSky * .50 + uBounce * .42 + min(glowAt(vW + vec3(0., .4, 0.), vec3(0., .5, 0.)) * .4, vec3(1.1)) + uNight * .10; gl_FragColor = vec4(c * L, vDepth);
  #endif
}` };
/** the pictures as a texture, and where in each of them something is drawn: so a thing stands on the wood and does not float over it */
let sheet = null; const ACROSS = 60 /* pictures in a row: as one long strip they would be wider than a texture may be (8192, on phones 4096) */, FILES = ['icons', 'souls'], place1 = key => icon(key) + (recent(key) ? 1000 : 0) /* the second strip lies under the first one, both folded into rows */, pictures = () => sheet ||= Promise.all(FILES.map(f => loadTexture(`./assets/wear/${f}.png`, { nearest: false, mips: false, repeat: false }))).then(T => { const c = document.createElement('canvas'), many = T.map(t => t.image.width / 30), from = [], w = c.width = ACROSS * 30, h = c.height = 30 * many.reduce((a, n) => (from.push(a), a + Math.ceil(n / ACROSS)), 0), g = c.getContext('2d', { willReadFrequently: true }), seen = {}; T.forEach((t, i) => { for (let r = 0; r * ACROSS < many[i]; r++) g.drawImage(t.image, -r * w, (from[i] + r) * 30); t.dispose(); }); const tex = new THREE.CanvasTexture(c); tex.flipY = false; tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
  return { tex, w, h, of: n => seen[n] ||= (() => { const i = n % 1000, k = n >= 1000 ? 1 : 0, x0 = i % ACROSS * 30, v = (from[k] + Math.floor(i / ACROSS)) * 30; if (i < 0 || i >= many[k]) return null; const d = g.getImageData(x0, v, 30, 30).data; let a = 30, b = -1, t = 30, u = -1; for (let y = 0; y < 30; y++) for (let x = 0; x < 30; x++) if (d[(y * 30 + x) * 4 + 3] > 127) { a = Math.min(a, x); b = Math.max(b, x); t = Math.min(t, y); u = Math.max(u, y); } return b < 0 ? null : [x0 + a, v + t, b - a + 1, u - t + 1]; })() }; }).catch(e => { sheet = null; throw e; });

/** the shadows of a land are drawn once, when one comes into it: when a stall was put up or taken down they are drawn anew. Where the two maps look is read out of them */
const at = new THREE.Vector3(); export const bake = h => h.pipe.bakeShadows(h.scene, [U.uShadowM, U.uShadowM2].map(m => { const p = at.set(0.5, 0.5, 0).applyMatrix4(m.value.clone().invert()), k = (p.y - 2) / SUN.y; return [p.x - SUN.x * k, p.z - SUN.z * k]; }));

export class Booth {
  /** o: { at: [x, z, heading], name: what the board says, fine: 1 = the gold board of a merchant, 2 = that of a Black Smith, rug, clear: it is no wall for anybody (a stall that comes up around somebody would hold him fast) } */
  constructor(h, o) {
    const [x, z, a] = o.at, y = this.y = heightAt(x, z), s = Math.sin(a), c = Math.cos(a), G = this.g = new THREE.Group(); Object.assign(this, { h, at: o.at, rug: !!o.rug, name: o.name, cells: [], solid: [], shown: null, keys: [] }); G.position.set(x, y, z); G.rotation.y = a;
    if (this.rug) G.add(new THREE.Mesh(cloth(), material(SOLID))); else {
      G.add(withShadow(new THREE.Mesh(stand(), SOLID), SOLID)); this.coins = withShadow(new THREE.Mesh(heap(), SOLID), SOLID); this.coins.visible = false; G.add(this.coins);
      const cv = document.createElement('canvas'); cv.width = 512; cv.height = 114; this.canvas = cv; this.fine = o.fine || 0; const tex = this.sign = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; this.call(o.name); const m = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 0.557), material({ ...SIGN, uniforms: { tSign: { value: tex } } })); m.matrixAutoUpdate = false; m.matrix.copy(mat(...BOARD)); G.add(m);
      if (!o.clear) this.wall(); }
    h.scene.add(G); pictures().then(p => { if (this.g) { this.pics = p; this.stock(this.keys); } }).catch(() => { }); }
  /** from its own directions into the world: u to its right, v to the customers */
  to(u, v, y = 0) { const [x, z, a] = this.at, s = Math.sin(a), c = Math.cos(a); return [x + c * u + s * v, this.y + y, z - s * u + c * v]; }
  /** what the board says */
  call(name, fine = this.fine) { this.name = name; this.fine = fine; const tex = this.sign; if (!tex) return; paintSign(this.canvas, name, fine); tex.needsUpdate = true; document.fonts?.load(`600 60px ${FONT}`, name).then(() => { if (this.sign === tex && this.name === name && this.fine === fine) { paintSign(this.canvas, name, fine); tex.needsUpdate = true; } }).catch(() => { }); }
  /** solid for the hero, and a wall for everybody who looks for a way */
  wall() {
    const [x, z, a] = this.at, y = this.y, s = Math.sin(a), c = Math.cos(a), col = q => { colliders.push(q); this.solid.push(q); }; col({ x: x + s * 0.02, z: z + c * 0.02, ux: c, uz: -s, hx: 1.62, hz: 0.98, r: 1.9, base: y - 1, top: y + 2.9, box: true }); for (const [u, v, r, t] of [[2.0, 0.42, 0.38, 0.62], [-2.02, 0.42, 0.36, 0.58], [-2.0, -0.38, 0.45, 0.8], [2.02, -0.36, 0.34, 0.6]]) col({ x: x + c * u + s * v, z: z - s * u + c * v, r, base: y - 1, top: y + t }); indexColliders();
    const N = this.nav = this.h.land.nav; for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const X = Math.floor(x - X0) + i, Z = Math.floor(z - Z0) + j; if (X < 0 || Z < 0 || X >= SX || Z >= SZ) continue; const dx = X + X0 + 0.5 - x, dz = Z + Z0 + 0.5 - z, u = dx * c - dz * s, v = dx * s + dz * c, k = X + Z * SX; if (Math.abs(u) < 2.6 && v > -1.3 && v < 1.25 && N.f[k] !== 1) { this.cells.push([k, N.f[k]]); N.f[k] = 1; } } }
  /** the goods that lie there: their keys. Drawn anew only if they are others than before */
  stock(keys) {
    this.keys = keys; if (!this.g || !this.pics) return; const L = keys.slice(0, 5).map(place1), key = L.join(); if (key === this.shown) return; this.shown = key; this.bare(); const Q = L.map(i => this.pics.of(i)).filter(Boolean); if (!Q.length) return; const h = this.h, [room, top, deep] = this.rug ? ROW : DESK, z = this.rug ? SMALL : 1, p = [], c = [], u = []; let n = 0, w = 0; while (n < Q.length && w + Q[n][2] * z / PX + n * 0.05 < room) w += Q[n++][2] * z / PX;
    const gap = (room - w) / n; let at = (gap - room) / 2; Q.slice(0, this.rug ? n : n + 1).forEach(([x, y, w, t], i) => { const o = i < n ? [at + w * z / PX / 2, top, deep] : CRATE; at += w * z / PX + gap; for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { p.push(...o); c.push((a - 0.5) * w * z / PX, b * t * z / PX); u.push(x + a * w, y + (1 - b) * t); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(c, 2)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); const o = { ...GOODS, side: THREE.DoubleSide, uniforms: { tIcons: { value: this.pics.tex }, uSheet: { value: new THREE.Vector2(this.pics.w, this.pics.h) } } };
    this.goods = new THREE.Mesh(g, material(o)); this.dark = new THREE.Mesh(g, material({ ...o, depth: true })); this.goods.frustumCulled = this.dark.frustumCulled = false; this.g.add(this.goods); this.g.updateMatrixWorld(true); this.dark.matrixAutoUpdate = false; this.dark.matrix.copy(this.g.matrixWorld); h.pipe.dynScene.add(this.dark); }
  bare() { if (!this.goods) return; this.g?.remove(this.goods); this.h.pipe.dynScene.remove(this.dark); this.goods.geometry.dispose(); this.goods.material.dispose(); this.dark.material.dispose(); this.goods = this.dark = null; }
  /** the coins in the tray */
  till(coins) { if (!this.coins) return; const n = coins ? clamp(Math.round(3 + 2.1 * Math.log2(1 + coins / 40)), 3, PILE) : 0; this.coins.visible = n > 0; this.coins.geometry.setDrawRange(0, n * this.coins.geometry.userData.one); }
  /** seen or not: one that is far away costs nothing */
  see(on) { if (this.g.visible === on) return; this.g.visible = on; if (this.dark) this.dark.visible = on; }
  /** out of the world, without a trace */
  remove() {
    if (!this.g) return; this.bare(); this.h.scene.remove(this.g); this.g.traverse(o => { if (!o.isMesh) return; o.geometry.dispose(); o.material.dispose(); o.userData.depthMat?.dispose(); }); this.sign?.dispose(); this.g = this.sign = this.coins = null; for (const [k, f] of this.cells) this.nav.f[k] = f; this.cells.length = 0; let n = 0; for (const q of this.solid) { const i = colliders.indexOf(q); if (i >= 0) { colliders.splice(i, 1); n++; } } this.solid.length = 0; if (n) indexColliders(); }
}
