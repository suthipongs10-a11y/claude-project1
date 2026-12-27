// The shop of a merchant: a small stall that stands where he puts it up and sells by itself while he walks away, fights or sleeps.
// What is sold, how fast and for how much is decided in trade.js. Here it can be seen: the stall with the first goods on its counter,
// travellers who come and look (made up by the game), coins that pile up, and the window with the places, the prices and the money.
import * as THREE from 'three';
import { served } from './online.js';
import { canStall, PLACES, serve, catchUp, closeStall, patience, dear, lot, bid, ask } from './trade.js';
import { item, icon, recent, label, price, spare, order, stats, RICH, FULL } from './items.js';
import { FIRST, SECOND, title } from './jobs.js';
import { isSmith } from './craft.js';
import { Builder, mat, SOLID, colliders, features } from './props.js';
import { withShadow, material, loadTexture, U, SUN } from './shading.js';
import { heightAt, waterAt, inTown, REALMS, X0, Z0, SX, SZ } from './map.js';
import { WARPS } from './places.js';
import { indexColliders, groundAt } from './player.js';
import { Sprite, PX } from './sprite.js';
import { AURA } from './vfx.js';
import { angDiff, clamp, TAU, FONT } from './util.js';
import { $, el, css, num, coins, pic, named, gradeName, tile, button, stepper, Win } from './ui.js';

const R = Math.random, pick = a => a[Math.floor(R() * a.length)], CSS = '#f2b066', REACH = 4.6 /* as far as ROOM puts it, and a step more */, SIGHT = 30, WARPED = 14;
const WOOD = '#a08a74', DARK = '#6f5a48', PALE = '#d8c3a2', CREAM = '#f3e8d0', WARM = '#c4561c', IRON = '#33302e', GOLD = '#e9b94a';

// ---- the stall itself. Local +z is the side of the customers; the middle of the counter is near the origin
/** where it may go, seen from the feet of the one who puts it up: beside him first, then behind him, then a step farther off */
const ROOM = [[2.95, 0], [-2.95, 0], [0, -2.3], [2.7, -1.6], [-2.7, -1.6], [2.6, 1.6], [-2.6, 1.6], [4, 0], [-4, 0], [0, -3.6], [3.4, -2.8], [-3.4, -2.8], [3.4, 2.4], [-3.4, 2.4]];
/** the first goods stand side by side on the counter (how much room there is, y, z), and one more on the crate */
const DESK = [3.1, 0.975, 0.66], CRATE = [-2.02, 0.60, 0.42], TRAY = [2.0, 0.66, 0.42], PILE = 18;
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
/** in town, a few steps from the fountain: here is always room */
const TOWNSPOT = [-107, -52];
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
function paintSign(c, name) {
  const g = c.getContext('2d'), w = c.width, h = c.height, max = w - 46; g.fillStyle = '#4a3022'; g.fillRect(0, 0, w, h); g.globalAlpha = 0.16; g.fillStyle = '#1d120c'; for (let i = 0; i < 5; i++) g.fillRect(0, (i + 0.94) * h / 5, w, 3); g.globalAlpha = 1; g.strokeStyle = '#8a6040'; g.lineWidth = 3; g.strokeRect(7, 7, w - 14, h - 14);
  const L = letters(`ร้าน${name}`), font = n => { g.font = `600 ${n}px ${FONT}`; }; let size = 74, s = L.join(''); font(size); while (size > 50 && g.measureText(s).width > max) font(--size); while (L.length > 5 && g.measureText(s).width > max) { L.pop(); s = L.join('').trimEnd() + '…'; }
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 7; g.strokeStyle = '#1f120a'; const y = h / 2 + 5; g.strokeText(s, w / 2, y); g.fillStyle = '#ffe6ac'; g.fillText(s, w / 2, y); }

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
let sheet = null; const FILES = ['icons', 'souls'], place1 = key => icon(key) + (recent(key) ? 1000 : 0) /* the second strip lies under the first one */, pictures = () => sheet ||= Promise.all(FILES.map(f => loadTexture(`./assets/wear/${f}.png`, { nearest: false, mips: false, repeat: false }))).then(T => { const c = document.createElement('canvas'), w = c.width = Math.max(...T.map(t => t.image.width)), h = c.height = 30 * T.length, g = c.getContext('2d', { willReadFrequently: true }), seen = {}; T.forEach((t, i) => { g.drawImage(t.image, 0, i * 30); t.dispose(); }); const tex = new THREE.CanvasTexture(c); tex.flipY = false; tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
  return { tex, w, h, of: n => seen[n] ||= (() => { const i = n % 1000, v = n >= 1000 ? 30 : 0; if (i < 0 || (i + 1) * 30 > w) return null; const d = g.getImageData(i * 30, v, 30, 30).data; let a = 30, b = -1, t = 30, u = -1; for (let y = 0; y < 30; y++) for (let x = 0; x < 30; x++) if (d[(y * 30 + x) * 4 + 3] > 127) { a = Math.min(a, x); b = Math.max(b, x); t = Math.min(t, y); u = Math.max(u, y); } return b < 0 ? null : [i * 30 + a, v + t, b - a + 1, u - t + 1]; })() }; }).catch(e => { sheet = null; throw e; });

// ---- words
/** how soon it goes, in words: from the seconds one waits for a buyer */
const SPEED = [[60, 'ขายไว', 'good'], [200, 'ปานกลาง', 'stall-mid'], [1500, 'ช้า', 'stall-slow'], [Infinity, 'แทบไม่มีคนซื้อ', 'bad']], speed = (key, cost, gold) => { const t = dear(key, cost) ? Infinity : patience(cost, price(key), gold); return [...(SPEED.find(q => t < q[0]) || SPEED.at(-1)).slice(1), t]; };
const span = t => t < 90 ? `${Math.max(10, Math.round(t / 10) * 10)} วินาที` : t < 5400 ? `${Math.round(t / 60)} นาที` : 'กว่าชั่วโมง';
const HEAPS = [['ผลึกวิญญาณ', I => I.soul], ['แร่ตีบวก', I => I.ore || I.boost], ['อาวุธและเครื่องแต่งตัว', I => I.slot], ['อาหารและของกิน', I => I.dish || I.eat], ['ไข่และตะเกียง', I => I.egg || I.lamp], ['ของล่อมอนสเตอร์', I => I.lure], ['อุปกรณ์คู่หู', I => I.pslot], ['วัสดุและวัตถุดิบ', I => I.stuff || I.part || I.raw]], PARTS = [80, 100, 120, 150];
const COME = ['มีอะไรขายบ้างนะ', 'ขอดูหน่อย', 'ร้านน่ารักดี'], TAKE = ['เอาอันนี้', 'กำลังหาอยู่พอดี', 'ถูกใจเลย'], DEAR = ['แพงไปหน่อย', 'ขอคิดดูก่อน'], PASS = ['ไว้แวะมาใหม่', 'ขอเดินดูก่อน'];
/** where a stall stands, said with the nearest crystal: the land need not be loaded for it */
const place = S => { const home = S.land === 'home', L = home ? WARPS : REALMS[S.land]?.warps || [], w = L.reduce((a, b) => !a || Math.hypot(b.x - S.at[0], b.z - S.at[1]) < Math.hypot(a.x - S.at[0], a.z - S.at[1]) ? b : a, null); return `${w ? w.name : ''} ${home ? 'แดนผาสายน้ำ' : REALMS[S.land]?.name || ''}`.trim(); };
// other people wear other colours: tunic, scarf, hair
const DRESS = [{ tunic: [1.25, 0.62, 0.30], scarf: [0.35, 0.75, 0.55], hair: [0.55, 0.36, 0.22] }, { tunic: [0.40, 0.95, 0.52], scarf: [0.95, 0.78, 0.30], hair: [0.34, 0.30, 0.30] }, { tunic: [1.15, 0.42, 0.62], scarf: [0.92, 0.90, 0.85], hair: [0.95, 0.72, 0.36] }, { tunic: [0.72, 0.55, 1.20], scarf: [0.95, 0.52, 0.28], hair: [0.42, 0.26, 0.20] }, { tunic: [1.10, 0.98, 0.62], scarf: [0.36, 0.48, 0.95], hair: [0.75, 0.42, 0.24] }], SHEETS = ['hero', 'hero', 'mage', 'archer', 'priest', 'assassin'];

css('stall-css', `#stall{--sg:${CSS}}#stall .stall-top{display:flex;flex-wrap:wrap;align-items:center;gap:3px 14px;margin-bottom:9px;font-size:15.5px}#stall .stall-top b{margin-right:auto;font-weight:600;color:#ffe2a0}
#stall .stall-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,318px),1fr));gap:8px}#stall .stall-grid .card{display:grid;align-content:space-between;gap:6px;margin:0}#stall .stall-grid .row{gap:10px;line-height:1.45}#stall .stall-grid small{display:block;font-size:14.5px;color:rgba(251,243,223,.78)}#stall .stall-cost{text-align:right}
#stall .stall-pace{margin-right:auto;font-size:15px;font-weight:500}#stall .stall-mid{color:#ffe2a0}#stall .stall-slow{color:#ffc58a}#stall .acts{align-items:center;margin-top:0}#stall .stall-grid .acts button{padding:0 14px}
#stall .stall-add{display:grid;place-content:center;justify-items:center;min-height:96px;border:1.5px dashed rgba(242,176,102,.65);border-radius:8px;background:rgba(242,176,102,.07);font-weight:600;font-size:17px;color:#ffd9a6}#stall .stall-add small{font-weight:400}#stall .stall-add:hover:not(:disabled){background:rgba(242,176,102,.16)}#stall .stall-add:disabled{opacity:.6;cursor:default}
#stall .stall-sold{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr));gap:2px 18px}#stall .stall-sold .row{min-height:34px;border-bottom:1px solid rgba(251,243,223,.12)}
#stall .stall-line{display:flex;flex-wrap:wrap;align-items:center;gap:8px 10px;margin-top:4px}#stall .stall-line button:not(.step button){height:42px;padding:0 14px;border:1px solid var(--line);border-radius:4px;background:rgba(251,243,223,.08);font-weight:500}#stall .stall-line button[aria-pressed=true]:not(.step button){background:var(--gold);color:#1c1a10;border-color:transparent}#stall .step input{width:122px;text-align:center;appearance:textfield;-moz-appearance:textfield}#stall .step input::-webkit-inner-spin-button{display:none}
#stall .stall-head{margin-bottom:4px}#stall .stall-head h3{margin:0;font-size:19px}#stall .stall-head h3 small{margin-left:9px;font-size:14.5px;font-weight:400;color:rgba(251,243,223,.8)}#stall .stall-say{min-height:48px;margin-top:9px}#stall ul{margin:6px 0 0;padding-left:20px;font-size:15.5px;line-height:1.55}#stall .tile{min-width:0;font-size:14px;line-height:1.45}#stall .tile b{font-size:14px}#stall .tile u{left:3px;top:3px;transform:none;background:rgba(242,176,102,.94);color:#2a1606;font-size:12.5px}@media (max-width:560px){#stall .tiles{grid-template-columns:repeat(4,minmax(0,1fr))}}
@media (min-width:640px){#stall .stall-two{display:grid;grid-template-columns:1fr 1.35fr;gap:0 26px;align-items:start}#stall .stall-two h3{margin-top:8px}}@media (max-height:460px){#stall .stall-say{min-height:0;margin-top:5px}#stall .stall-add{min-height:72px}#stall .stall-head .ic{--s:45px}#stall .stall-two h3{margin-top:2px}}`);

export class Stall {
  constructor(h) { this.h = h; this.view = 'home'; this.guests = []; this.rain = []; this.cells = []; this.solid = []; this.v = new THREE.Vector3(); this.acc = 0; this.next = 3; this.hush = 0; this.T = null; this.sales = [] /* what the server says was sold and nobody has been seen buying yet */; this.salesT = 0; this.quiet(); this.w = new Win('stall', 'ร้านของฉัน', { wide: true, purse: () => h.T ? h.T.gold : null, fill: w => this.fill(w), closed: () => { this.view = 'home'; this.sure = false; } }); }
  get safe() { return this.w.shown; }
  get here() { const S = this.h.T?.stall; return !!S?.open && S.land === this.h.land.id; }
  get mark() { return this.g && this.here ? this.spotted : null; }
  get gain() { return stats(this.h.T).gold; }
  quiet() { this.fresh = { n: 0, coins: 0, key: null, many: false, out: false, slept: false }; }

  // ---- time. T.stall.when is the moment up to which everything has been sold, and it only moves together with a sale: no second counts twice.
  // With a server it is the server that sells, all the time (acts_goods.js); what it sold comes as news, and the next visitor at the counter shows it
  heard({ L, slept }) { if (!this.h.T?.stall) return; if (slept) return this.news(L, true); this.sales.push(...L); }
  synced(C) { if (!C.has('stall')) { if (C.has('bag') && this.w.shown && this.view === 'pick') this.w.fill(); return; } const S = this.h.T?.stall; if (this.g ? !this.here : this.here) { this.up(); this.shade(); } this.look(); if (this.w.shown && this.view === 'home' && !this.sure) this.w.fill(); if (!S) this.quiet(); }
  /** the land or the character is a new one */
  enter() { const h = this.h, T = h.T; this.down(); if (this.T !== T) { this.T = T; this.quiet(); } if (!T) { this.shade(); return; } this.nap(); this.up(); this.shade(); this.acc = 0; this.next = 2.5; this.far = true; }
  begin() { const h = this.h; this.sales.length = 0; if (h.led) h.link.listen('sold', q => this.heard(q)); if (h.T) { this.nap(); this.look(); } }
  leave(quit) { this.down(); this.w.close(); if (quit) this.shade(); }
  /** nobody was here for a while */
  /** the server does the selling (or will do it in a moment: the line is only being made) */
  get led() { const h = this.h; return h.led || (served && h.who === 'me'); }
  nap() { const S = this.h.T.stall; if (this.led || !S?.open || !canStall(this.h.T)) return; this.news(catchUp(this.h.T, Date.now(), this.gain), true); }
  /** sells for the time since the last look at it. In another land it goes at the pace of an absent owner */
  trade() { if (this.led) return this.sales.splice(0); const T = this.h.T, S = T.stall, now = Date.now(), till = Math.max(now, S.when + this.acc * 1000) /* a slow machine cuts its frames short */, out = this.here ? serve(T, (till - S.when) / 1000, this.gain) : catchUp(T, till, this.gain); S.when = now; this.acc = 0; if (out.length && this.w.shown && this.view === 'home') this.w.fill(); return out; }
  news(L, slept) { const f = this.fresh; for (const [k, n, c] of L) { f.many ||= !!f.key && f.key !== k; f.key = k; f.n += n; f.coins += c; } if (L.length) { f.slept ||= !!slept; f.out = !this.h.T.stall.list.length; if (slept) this.hush = 0; } }
  say() { const f = this.fresh, S = this.h.T.stall; this.hush = 100; this.h.hud.hint(`${f.slept ? 'ตอนคุณไม่อยู่ ร้านขาย' : 'ร้านของคุณขาย'}${f.many ? 'ได้' : label(f.key)} ${num(f.n)} ชิ้น ${f.many ? 'รวม' : 'ได้'} ${num(f.coins)} เหรียญ${f.out ? ' ของหมดร้านแล้ว' : S.till ? ' เงินรออยู่ที่ร้าน' : ''}`, 6); this.quiet(); }

  update(g, dt) {
    const h = this.h, T = h.T, S = T?.stall, P = h.P; if (this.rain.length) this.shower(dt); if (!S) return;
    if (!canStall(T)) { /* a trial character took another trade: everything goes back into the bag */ if (S.open && !this.led) { closeStall(T); if (T.stall) T.stall.open = false; this.down(); this.shade(); h.gold(); } return; }
    if (!S.open) return; this.acc += dt; this.hush -= dt; if (this.guests.length) this.crowd(g);
    if (!this.led && Date.now() - S.when > 60000 + this.acc * 1000) { this.nap(); this.acc = 0; } /* the page was asleep */
    const d = this.g ? Math.hypot(P.x - S.at[0], P.z - S.at[1]) : 1e9, close = d < SIGHT;
    if (close && S.list.length && this.guests.length < 2 && !this.guests.some(q => q.do !== 'go') && (this.next -= dt) < 0) this.next = this.invite() ? 3 + R() * 5 : 2;
    if (this.led) { if (!this.sales.length) this.acc = 0; else if (this.acc > (close ? 28 : 2)) { this.acc = 0; this.news(this.trade()); } } else if (this.acc > (close ? 28 : 12)) this.news(this.trade()); if (this.fresh.n && this.hush < 0 && !(h.hud.hintT > 0) && !this.w.shown) this.say();
    if (!this.g) return; if (d > 6) this.far = true; else if (d < REACH && this.far && P.hearts > 0) { this.far = false; if (S.till) this.gather(); }
    if ((this.lookT = (this.lookT || 0) - dt) < 0) { this.lookT = 0.2; this.look(); }
    const n = U.uNight.value; if (n > 0.3 && d < 26) { this.lamp ||= h.vfx.light(...this.to(0, 1.1, 1.7), 5.2, [2.1, 1.05, 0.36], 0.4, 1e9); this.lamp.k = 0.42 * Math.min(1, (n - 0.3) * 3); } else if (this.lamp) { this.lamp.life = 0; this.lamp = null; } }

  // ---- where it may stand
  /** from the stall's own directions into the world: u to its right, v to the customers */
  to(u, v, y = 0) { const [x, z, a] = this.h.T.stall.at, s = Math.sin(a), c = Math.cos(a); return [x + c * u + s * v, this.y + y, z - s * u + c * v]; }
  /** '' = it can stand at x, z looking along a, else why not */
  check(x, z, a) {
    const s = Math.sin(a), c = Math.cos(a), y = heightAt(x, z); for (const u of [-2.3, -1.1, 0, 1.1, 2.3]) for (const v of [-1.1, 0, 1.1, 2.4]) if (Math.abs(heightAt(x + c * u + s * v, z - s * u + c * v) - y) > 0.26) return 'พื้นไม่เรียบ';
    for (let i = 0; i < 12; i++) { const X = x + Math.sin(i / 12 * TAU) * 3, Z = z + Math.cos(i / 12 * TAU) * 3; if (waterAt(X, Z) > heightAt(X, Z)) return 'ใกล้น้ำเกินไป'; }
    for (const f of this.h.land.folk.list) { if (Math.hypot(f.x - x, f.z - z) < 3) return 'ใกล้ผู้คนเกินไป'; const L = f.route; if (L) for (let i = 0; i < L.length; i++) { const [p, q] = L[i], [m, n] = L[(i + 1) % L.length], dx = m - p, dz = n - q, t = clamp(((x - p) * dx + (z - q) * dz) / (dx * dx + dz * dz || 1)); if (Math.hypot(p + dx * t - x, q + dz * t - z) < 2.4) return 'มีคนเดินผ่านประจำ'; } }
    for (const w of features.warps) if (Math.hypot(w.to[0] - x, w.to[1] - z) < 2.8) return 'ขวางหน้าคริสตัล';
    for (const q of colliders) { const dx = q.x - x, dz = q.z - z; if (Math.abs(dx) > q.r + 5 || Math.abs(dz) > q.r + 5 || q.top < y + 0.2 || q.base > y + 3) continue; if (q.top > y + 1.8 && q.r > 1.2) { const e = q.box ? Math.hypot(Math.max(0, Math.abs(dx * q.ux + dz * q.uz) - q.hx), Math.max(0, Math.abs(dx * q.uz - dz * q.ux) - q.hz)) : Math.hypot(dx, dz) - q.r; if (e < 3) return 'ใกล้กำแพงเกินไป'; } const r = (q.box ? Math.max(q.hx, q.hz) : q.r) + (q.tree ? 0.8 : 0), u = dx * c - dz * s, v = dx * s + dz * c; if (Math.abs(u) < 2.4 + r && v > -1.1 - r && v < 1.9 + r) return 'มีของขวางอยู่'; }
    return ''; }
  /** does nothing tall stand between it and the lens: a tree or a house would hide the counter */
  seen(x, z, a) { const s = Math.sin(a), c = Math.cos(a), y = heightAt(x, z); return !colliders.some(q => { if (q.top < y + 2.2) return false; const dx = q.x - x, dz = q.z - z, v = dx * s + dz * c, r = q.tree ? 2.8 : q.r; return v > 0 && v - r < (q.tree ? 5.5 : q.top - y - 1) && Math.abs(dx * c - dz * s) < 1.6 + r; }); }
  /** beside you, on the side where there is room, or behind you: { at } or { why } */
  spot() {
    const h = this.h, P = h.P, a = Math.round(h.cam.yaw % TAU * 100) / 100, k = [Math.round(P.x * 4), Math.round(P.z * 4), a, h.land.id].join(); if (this.memo?.k === k && h.time - this.memo.t < 1.5) return this.memo.r; const s = Math.sin(a), c = Math.cos(a); let why = '';
    if (P.state !== 'ground' || Math.abs(P.y - heightAt(P.x, P.z)) > 0.3) why = 'ยืนบนพื้นราบก่อน'; else if (!(h.land.id === 'home' && inTown(P.x, P.z)) && !features.warps.some(w => Math.hypot(w.x - P.x, w.z - P.z) < WARPED)) why = 'ตั้งร้านได้ในเมืองธารศิลา หรือใกล้คริสตัลวาร์ปของทุกแดน';
    let at = null, seen = false; if (!why) for (const [u, v] of ROOM) { if (seen) break; const x = P.x + c * u + s * v, z = P.z - s * u + c * v, no = this.check(x, z, a); if (no) { why ||= no; continue; } seen = this.seen(x, z, a); if (!at || seen) at = [x, z, a].map(q => Math.round(q * 100) / 100); }
    this.memo = { k, t: h.time, r: at ? { at } : { why } }; return this.memo.r; }
  /** the nearest place around the next crystal where there is room, and where to stand beside it; null = none */
  free() {
    const h = this.h, P = h.P, a = Math.round(h.cam.yaw % TAU * 100) / 100, s = Math.sin(a), c = Math.cos(a), W = features.warps, w = h.land.id === 'home' && inTown(P.x, P.z) ? W.find(k => k.id === 'square') : W.reduce((a, b) => !a || Math.hypot(b.x - P.x, b.z - P.z) < Math.hypot(a.x - P.x, a.z - P.z) ? b : a, null), N = h.land.nav, fits = (x, z) => ROOM.map(([u, v]) => [x + c * u + s * v, z - s * u + c * v]).filter(q => !this.check(...q, a)); let some = null; if (!w) return null; if (w.id === 'square' && fits(...TOWNSPOT).length) return TOWNSPOT;
    for (let d = 2; d < 13; d++) for (let i = 0; i < 4 * d; i++) { const x = w.x + Math.sin(i / d * TAU / 4) * d, z = w.z + Math.cos(i / d * TAU / 4) * d, k = Math.floor(x - X0) + Math.floor(z - Z0) * SX; if (N.f[k]) continue; const L = fits(x, z); if (L.some(q => this.seen(...q, a))) return [x, z]; if (L.length) some ||= [x, z]; } return some; }
  use() {
    const h = this.h, T = h.T, S = T?.stall; if (!T || !canStall(T)) return null; if (!S?.open) { const q = this.spot(); return q.at ? { d: 6, label: 'ตั้งร้าน', css: CSS, go: () => this.set() } : h.land.id === 'home' && inTown(h.P.x, h.P.z) ? { d: 6, label: 'ตั้งร้าน', sub: 'หาที่ว่าง', css: CSS, go: () => this.open() } : null; }
    if (!this.g) return null; const d = Math.hypot(h.P.x - S.at[0], h.P.z - S.at[1]); return d < REACH ? { d: Math.max(0.2, d - 1.4), label: 'ร้านของฉัน', sub: S.till ? `${num(S.till)} เหรียญ` : S.list.length ? '' : 'ยังไม่มีของ', css: CSS, go: () => this.open() } : null; }
  /** puts it up right here */
  set() { const h = this.h, T = h.T, q = this.spot(); if (!q.at) { h.hud.hint(q.why, 3.5); return false; } if (!h.act('stallUp', q.at)) return false; this.acc = 0; this.next = 3; this.far = false; this.memo = null; this.up(); this.shade(); this.pop = 0; const [x, , z] = this.to(0, 0); h.sound.cloth(); h.sound.anvil(false); h.vfx.ring(x, this.y, z, 2.6, AURA.gold, 0.4, 0.8); h.fx.dust(x, this.y, z, 14, 1.6); h.note(); h.vfx.after(0.75, () => { if (this.here && !document.querySelector('dialog[open]')) this.open(); }); return true; }

  // ---- in the world
  up() {
    const h = this.h, T = h.T, S = T?.stall; this.down(); if (!S?.open || S.land !== h.land.id || !canStall(T)) return; const [x, z, a] = S.at, y = this.y = heightAt(x, z), s = Math.sin(a), c = Math.cos(a), G = this.g = new THREE.Group(); G.position.set(x, y, z); G.rotation.y = a; this.spotted = { x, z, css: CSS, name: 'ร้านของฉัน' }; this.pop = 1;
    G.add(withShadow(new THREE.Mesh(stand(), SOLID), SOLID)); this.coins = withShadow(new THREE.Mesh(heap(), SOLID), SOLID); G.add(this.coins);
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 114; paintSign(cv, T.name); const tex = this.sign = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 0.557), material({ ...SIGN, uniforms: { tSign: { value: tex } } })); m.matrixAutoUpdate = false; m.matrix.copy(mat(...BOARD)); G.add(m); document.fonts?.load(`600 60px ${FONT}`, 'ร้าน' + T.name).then(() => { if (this.sign === tex) { paintSign(cv, T.name); tex.needsUpdate = true; } }).catch(() => { });
    h.scene.add(G); this.shown = null; this.look(); pictures().then(p => { if (this.g === G) { this.pics = p; this.shown = null; this.look(); } }).catch(() => { });
    // solid for the hero, and a wall for everybody who looks for a way
    const col = q => { colliders.push(q); this.solid.push(q); }; col({ x: x + s * 0.02, z: z + c * 0.02, ux: c, uz: -s, hx: 1.62, hz: 0.98, r: 1.9, base: y - 1, top: y + 2.9, box: true }); for (const [u, v, r, t] of [[2.0, 0.42, 0.38, 0.62], [-2.02, 0.42, 0.36, 0.58], [-2.0, -0.38, 0.45, 0.8], [2.02, -0.36, 0.34, 0.6]]) col({ x: x + c * u + s * v, z: z - s * u + c * v, r, base: y - 1, top: y + t }); indexColliders();
    const N = this.nav = h.land.nav; for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const X = Math.floor(x - X0) + i, Z = Math.floor(z - Z0) + j; if (X < 0 || Z < 0 || X >= SX || Z >= SZ) continue; const dx = X + X0 + 0.5 - x, dz = Z + Z0 + 0.5 - z, u = dx * c - dz * s, v = dx * s + dz * c, k = X + Z * SX; if (Math.abs(u) < 2.6 && v > -1.3 && v < 1.25 && N.f[k] !== 1) { this.cells.push([k, N.f[k]]); N.f[k] = 1; } } }
  /** out of the world, without a trace */
  down() {
    const h = this.h; for (const q of this.guests) q.s?.remove(); this.guests.length = this.rain.length = 0; if (this.lamp) { this.lamp.life = 0; this.lamp = null; } this.stock(null); if (!this.g) return;
    h.scene.remove(this.g); this.g.traverse(o => { if (!o.isMesh) return; o.geometry.dispose(); o.material.dispose(); o.userData.depthMat?.dispose(); }); this.sign.dispose(); this.g = this.sign = this.coins = null; this.cast = this.drawn; for (const [k, f] of this.cells) this.nav.f[k] = f; this.cells.length = 0; let n = 0; for (const q of this.solid) { const i = colliders.indexOf(q); if (i >= 0) { colliders.splice(i, 1); n++; } } this.solid.length = 0; if (n) indexColliders(); }
  /** the shadows of a land are drawn once, when one comes into it: a stall that was put up or taken down has them drawn anew. Where the two maps look is read out of them */
  shade() { const h = this.h; if (!this.g && this.cast !== h.land) return; this.cast = null; this.drawn = h.land; h.pipe.bakeShadows(h.scene, [U.uShadowM, U.uShadowM2].map(m => { const p = this.v.set(0.5, 0.5, 0).applyMatrix4(m.value.clone().invert()), k = (p.y - 2) / SUN.y; return [p.x - SUN.x * k, p.z - SUN.z * k]; })); }
  /** what lies on the counter and in the tray */
  look() {
    const S = this.h.T?.stall; if (!this.g || !S) return; const n = S.till ? clamp(Math.round(3 + 2.1 * Math.log2(1 + S.till / 40)), 3, PILE) : 0; this.coins.visible = n > 0; this.coins.geometry.setDrawRange(0, n * this.coins.geometry.userData.one); const L = S.list.slice(0, 5).map(q => place1(q[0])), key = L.join(); if (key === this.shown || !this.pics) return; this.shown = key; this.stock(L); }
  stock(L) {
    const h = this.h; if (this.goods) { this.g?.remove(this.goods); h.pipe.dynScene.remove(this.dark); this.goods.geometry.dispose(); this.goods.material.dispose(); this.dark.material.dispose(); this.goods = this.dark = null; } const Q = (L || []).map(i => this.pics.of(i)).filter(Boolean); if (!Q.length) return; const p = [], c = [], u = []; let n = 0, w = 0; while (n < Q.length && w + Q[n][2] / PX + n * 0.05 < DESK[0]) w += Q[n++][2] / PX;
    const gap = (DESK[0] - w) / n; let at = (gap - DESK[0]) / 2; Q.slice(0, n + 1).forEach(([x, y, w, t], i) => { const o = i < n ? [at + w / PX / 2, DESK[1], DESK[2]] : CRATE; at += w / PX + gap; for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { p.push(...o); c.push((a - 0.5) * w / PX, b * t / PX); u.push(x + a * w, y + (1 - b) * t); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(c, 2)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); const o = { ...GOODS, side: THREE.DoubleSide, uniforms: { tIcons: { value: this.pics.tex }, uSheet: { value: new THREE.Vector2(this.pics.w, this.pics.h) } } };
    this.goods = new THREE.Mesh(g, material(o)); this.dark = new THREE.Mesh(g, material({ ...o, depth: true })); this.goods.frustumCulled = this.dark.frustumCulled = false; this.g.add(this.goods); this.g.updateMatrixWorld(true); this.dark.matrixAutoUpdate = false; this.dark.matrix.copy(this.g.matrixWorld); h.pipe.dynScene.add(this.dark); }

  // ---- the travellers who come to look
  /** a way on foot that a stranger would take, as few straight lines as will do; null = there is none */
  way(x0, z0, x1, z1) { const N = this.h.land.nav, p = N.path(x0, z0, x1, z1); if (!p.whole || p.length < 3 || p.cost > 30 || p.some((c, i) => N.f[c] === 2 || (i && Math.abs(N.h[c] - N.h[p[i - 1]]) > 0.8))) return null; const q = p.map(c => [c % SX + X0 + 0.5, Math.floor(c / SX) + Z0 + 0.5]), out = []; q[0] = [x0, z0]; for (let i = 0; i < q.length - 1;) { let j = q.length - 1; while (j > i + 1 && !N.clear(...q[i], ...q[j])) j--; out.push(q[i = j]); } out[out.length - 1] = [x1, z1]; return out; }
  invite() {
    const h = this.h, S = h.T.stall, [x, z, a] = S.at, u = this.guests.some(q => q.u < 0) ? 0.5 + R() * 0.5 : -1 + R() * 1.6, [X, , Z] = this.to(u, 2.15), i = Math.min(S.list.length - 1, Math.floor(R() * S.list.length)); for (let k = 0; k < 6; k++) { const b = a + (R() - 0.5) * 3, d = 9 + R() * 4, x0 = x + Math.sin(b) * d, z0 = z + Math.cos(b) * d, w = this.way(x0, z0, X, Z); if (!w) continue;
      const sheet = pick(SHEETS), q = { do: 'come', x: x0, z: z0, y: heightAt(x0, z0), h: Math.atan2(w[0][0] - x0, w[0][1] - z0), way: w, back: [[x0, z0], ...w.slice(0, -1)].reverse(), leg: 0, step: 0, t: 0, in: 0, u, v: 1.9 + R() * 0.5, key: S.list[i][0], s: null, words: '', wt: 0 }; this.guests.push(q); h.need(sheet).then(() => { if (!this.guests.includes(q)) return; q.s = new Sprite(h.tex[sheet], h.meta[sheet], h.scene, h.pipe.dynScene); if (sheet === 'hero') q.s.dress(pick(DRESS)); q.s.aura(pick([AURA.frost, AURA.wind, AURA.holy, AURA.fire]), 0); q.s.u.uSolve.value = 1; }).catch(() => { q.in = -1; }); return true; } return false; }
  tell(q, s, t = 2) { q.words = s; q.wt = t; }
  crowd(dt) {
    const h = this.h, T = h.T, S = T.stall, yaw = h.cam.yaw; for (const q of this.guests) { q.t += dt; q.wt -= dt; let moving = false; if (!q.s) continue; q.in = q.do === 'go' && q.leg >= q.way.length ? q.in - dt * 2.4 : Math.min(1, q.in + dt * 2.4);
      if (q.do === 'look') { const to = Math.atan2(S.at[0] - q.x, S.at[1] - q.z); q.h += angDiff(q.h, to) * (1 - Math.exp(-8 * dt)); if (q.t > q.wait && !q.done) { q.done = true; this.decide(q); } if (q.done && q.t > q.wait + (q.got ? 1.5 : 0.9)) { q.do = 'go'; q.way = q.back; q.leg = 0; } }
      else if (q.leg < q.way.length) { const [x, z] = q.way[q.leg], dx = x - q.x, dz = z - q.z, d = Math.hypot(dx, dz), m = q.v * dt; moving = true; q.h += angDiff(q.h, Math.atan2(dx, dz)) * (1 - Math.exp(-9 * dt)); if (d <= m) { q.x = x; q.z = z; q.leg++; if (q.leg === q.way.length && q.do === 'come') { q.do = 'look'; q.t = 0; q.wait = 1.7 + R() * 1.6; this.tell(q, pick(COME)); } } else { q.x += dx / d * m; q.z += dz / d * m; } q.step = (q.step + m / 1.5) % 1; q.y = groundAt(q.x, q.z, q.y + 0.5).h; }
      const A = q.s.meta.anims, b = A.blink, i = Math.floor(q.t * A.idle.fps), c = i % A.idle.frames, wink = Math.floor(i / 12) % 3 === 1 && (c === 4 || c === 5), hop = q.got && q.t - q.wait < 0.42 ? Math.sin((q.t - q.wait) / 0.42 * Math.PI) * 0.34 : 0; q.s.pos.set(q.x, q.y + hop, q.z); q.s.u.uSolve.value = 1 - clamp(q.in); q.s.show(hop ? A.jump.start + 2 : moving ? A.walk.start + Math.floor(q.step * A.walk.frames) : wink ? b.start + (b.frames > 2 ? c : c - 4) : A.idle.start + c, q.h, yaw); }
    this.guests = this.guests.filter(q => { const gone = q.in < 0 || (q.do === 'go' && !q.s); if (gone) q.s?.remove(); return !gone; }); }
  /** the one at the counter makes up his mind: what was sold since the last one looked goes with him */
  decide(q) {
    const h = this.h, T = h.T, S = T.stall, P = h.P, L = this.trade(); if (!L.length) { const o = S.list.find(o => o[0] === q.key); this.tell(q, pick(o && o[2] > price(o[0]) * 1.25 ? DEAR : PASS), 1.7); return; }
    q.got = true; const sum = L.reduce((s, o) => s + o[2], 0), d = Math.hypot(P.x - S.at[0], P.z - S.at[1]), [x, y, z] = this.to(0, 0.4, 3.55); this.tell(q, pick(TAKE), 1.7); if (d < SIGHT) h.overlay.text(x, y, z, `+${num(sum)} เหรียญ`, '#ffd457', 0.86); if (d < 14) h.sound.coin(); const [cx, cy, cz] = this.to(q.u, 0.95, 1.35); h.vfx.star(cx, cy, cz, 0.34, AURA.gold, 0.16, 0.8); h.vfx.motes(cx, cy - 0.2, cz, 0.18, AURA.gold, 5, 1.3); this.look(); if (!S.list.length) { this.news(L); this.hush = Math.min(this.hush, 1); } }

  // ---- coins
  gather() { const h = this.h, n = h.act('till'), P = h.P; if (!n) return 0; h.gold(); h.note(); this.look(); if (this.g) { const [x, y, z] = this.to(TRAY[0], TRAY[2], TRAY[1] + 0.1); for (let i = 0; i < Math.min(9, 3 + Math.floor(Math.log2(1 + n / 20))); i++) this.rain.push({ t: -i * 0.07, x: x + (R() - 0.5) * 0.3, y, z: z + (R() - 0.5) * 0.2, up: 0.7 + R() * 0.5 }); } h.sound.orb(); h.overlay.text(P.x, P.y + 2.3, P.z, `+${num(n)} เหรียญ`, '#ffd457', 0.86); return n; }
  shower(dt) { this.rain = this.rain.filter(q => { const was = q.t; q.t += dt; if (was < 0.5 && q.t >= 0.5) this.h.sound.orb(); return q.t < 0.5; }); }
  draw(o, cam) {
    const g = o.g, P = this.h.P; for (const q of this.rain) { if (q.t < 0) continue; const k = q.t / 0.5, e = k * k * (3 - 2 * k), p = o.at(cam, q.x + (P.x - q.x) * e, q.y + (P.y + 1 - q.y) * e + Math.sin(k * Math.PI) * q.up, q.z + (P.z - q.z) * e); if (!p) continue; o.dirty = true; const r = 4.6 * o.u; g.globalAlpha = 1; for (const [c, s, d] of [['#7d4e0c', r + 1.4, 0], ['#ffd457', r, 0], ['#fff3b8', r * 0.34, r * 0.3]]) { g.fillStyle = c; g.beginPath(); g.arc(p[0] - d, p[1] - d, s, 0, 7); g.fill(); } }
    for (const q of this.guests) { if (!q.s || q.wt <= 0 || !q.words) continue; const p = o.at(cam, q.x, q.y + 2.25, q.z); if (!p) continue; o.dirty = true; g.globalAlpha = clamp(q.wt * 4); g.font = `500 ${Math.round(Math.max(13, 14.5 * o.u))}px ${FONT}`; g.lineWidth = 3.4; g.strokeStyle = 'rgba(8,14,11,.85)'; g.fillStyle = '#fff6e2'; g.strokeText(q.words, p[0], p[1]); g.fillText(q.words, p[0], p[1]); g.globalAlpha = 1; } }

  // ---- the window
  open() { const h = this.h; if (!h.T || !h.playing || h.busy) return; h.alone('stall'); this.view = 'home'; this.sure = false; this.w.show(); this.w.body.scrollTop = 0; }
  go(view, y = 0) { this.view = view; this.sure = false; this.w.fill(); this.w.body.scrollTop = y; }
  fill(w) { const T = this.h.T; if (!T) return; const S = T.stall; w.foot.className = 'wf'; if (!canStall(T)) return this.howto(w); if (!S?.open) return this.ground(w); if (this.view === 'pick') return this.shelf(w); if (this.view === 'edit' && this.e) return this.tag(w); this.counter(w); }
  acts(w, ...L) { const d = el('div', 'acts'); d.append(...L.filter(Boolean)); w.foot.append(d); }
  /** somebody who is no merchant: what it is, and how to become one */
  howto(w) {
    const h = this.h, T = h.T, lv = h.F.level, free = h.who === 'try', B = w.body; w.title('ร้านของพ่อค้า'); B.append(el('p', '', 'อาชีพพ่อค้าตั้งร้านขายของเองได้')); const ul = el('ul'); for (const t of ['วางขายของในกระเป๋าได้ 6 อย่าง และตั้งราคาเอง ได้เงินมากกว่าขายให้ร้านค้า', 'เดินไปสู้มอนสเตอร์หรือปิดเกม ร้านก็ยังขายต่อ', `เลเวล ${SECOND} เลื่อนเป็นแบล็กสมิธ วางได้ 8 อย่าง และสร้างอาวุธขายเองได้`]) ul.append(el('li', '', t)); B.append(ul, el('h3', '', 'วิธีเป็นพ่อค้า'));
    if (T.job && !free) { B.append(el('p', '', `คุณเป็น${title(T)}แล้ว เปลี่ยนสายไม่ได้ แต่ยังขายของให้ร้านค้า และแลกของกับคนอื่นได้`), el('p', 'dim', 'อยากลองเป็นพ่อค้า กลับไปหน้าแรกแล้วเลือกตัวทดลอง')); return this.acts(w, button('แลกของกับคนอื่น', () => { w.close(); h.barter.open(); }, 'main')); }
    B.append(el('p', '', lv < FIRST ? `ถึงเลเวล ${FIRST} แล้วไปหาครูพ่อค้าที่ลานน้ำพุในเมืองธารศิลา ตอนนี้เลเวล ${lv}` : 'เลเวลถึงแล้ว เลือกอาชีพพ่อค้ากับครูพ่อค้าที่ลานน้ำพุในเมืองธารศิลา')); this.acts(w, button('ดูอาชีพพ่อค้า', () => { w.close(); $('tCls').click(); }, 'main')); }
  /** a merchant without a stall */
  ground(w) {
    const h = this.h, S = h.T.stall, q = this.spot(), B = w.body; w.title('ตั้งร้าน'); B.append(el('p', '', 'เลือกที่โล่งพื้นเรียบ แล้วตั้งร้านได้เลย ร้านขายของให้เองตลอดเวลา แม้คุณจะเดินไปที่อื่น')); const ul = el('ul'); for (const t of ['ในเมืองธารศิลา หรือใกล้คริสตัลวาร์ปของทุกแดน', 'ห่างผู้คน กำแพง และน้ำราว 3 เมตร']) ul.append(el('li', '', t)); B.append(ul); if (S?.list.length) B.append(el('p', 'dim', `มีของค้างอยู่ในร้าน ${S.list.length} อย่าง ตั้งร้านแล้วจะกลับมาวางให้เหมือนเดิม`));
    B.append(el('p', q.at ? 'good' : 'bad', q.at ? 'ตรงนี้ตั้งร้านได้' : `ตรงนี้ตั้งไม่ได้ ${q.why}`)); this.acts(w, q.at ? button('ตั้งร้านตรงนี้', () => { w.close(); this.set(); }, 'main') : button('พาไปที่ว่าง', () => { const to = this.free(); w.close(); if (to) h.warp({ to }); else h.hud.hint('แถวนี้ไม่มีที่ว่างพอ ลองไปที่คริสตัลอื่น', 4); }, 'main'), h.land.id !== 'home' && button('ไปเมืองธารศิลา', () => { w.close(); h.travel('home', TOWNSPOT); })); }
  /** is the owner close enough to touch the goods */
  near(S) { return this.here && Math.hypot(this.h.P.x - S.at[0], this.h.P.z - S.at[1]) < 9; }
  counter(w) {
    const h = this.h, T = h.T, S = T.stall, B = w.body, close = this.near(S), max = PLACES(T), gold = this.gain; w.title('ร้านของฉัน'); const top = el('div', 'stall-top'); top.append(el('b', '', `ที่ ${place(S)}`), el('span', 'dim', `วางของ ${S.list.length} จาก ${max} ที่`)); B.append(top);
    const grid = el('div', 'stall-grid'); for (const [key, n, cost] of S.list) { const [t, c] = speed(key, cost, gold), I = item(key), d = el('div', 'card'), r = el('div', 'row'), f = el('div', 'fill'), p = el('div', 'stall-cost'), a = el('div', 'acts'), nm = named(key), gr = gradeName(key); f.append(nm, el('small', '', `เหลือ ${num(n)} ชิ้น${gr ? ` ระดับ${gr}` : ''}`)); p.append(coins(cost), el('small', '', 'ต่อชิ้น')); r.append(pic(key), f, p); a.append(el('span', 'stall-pace ' + c, t)); if (close) a.append(button('แก้ราคา', () => this.edit(key)), button('เก็บคืน', () => this.back(key))); a.querySelectorAll('button').forEach(b => b.setAttribute('aria-label', `${b.textContent} ${I.name}`)); d.append(r, a); grid.append(d); }
    if (close) { const left = max - S.list.length, b = button('', () => this.go('pick'), 'stall-add', !left); b.append(el('span', '', left ? '+ วางของ' : 'วางเต็มทุกที่แล้ว'), el('small', '', left ? `ว่างอีก ${left} ที่` : isSmith(T) ? 'เก็บของบางอย่างคืนก่อน' : 'เป็นแบล็กสมิธแล้ววางได้ 8 ที่')); grid.append(b); } else if (!S.list.length) grid.append(el('p', 'dim', 'ไม่มีของวางขายอยู่')); B.append(grid);
    B.append(el('h3', '', 'ขายไปแล้ว')); if (S.sold.length) { const L = el('div', 'stall-sold'); for (const [key, n, c] of S.sold) { const r = el('div', 'row'), f = el('span', 'fill'); f.append(named(key, n)); r.append(pic(key, 'sm'), f, coins(c)); L.append(r); } B.append(L); } else B.append(el('p', 'dim', 'ยังไม่มีรายการ'));
    B.append(el('p', 'dim', 'คนที่มาซื้อเป็นลูกค้าจำลองของเกม ไม่ใช่ผู้เล่นจริง ยิ่งตั้งราคาใกล้ราคากลางยิ่งขายไว ตอนคุณอยู่แดนอื่นหรือปิดเกม ร้านขายช้าลงครึ่งหนึ่ง และปิดเกมนับให้ไม่เกิน 4 ชั่วโมง'));
    const m = S.till, away = button(this.sure ? 'กดอีกครั้งเพื่อเก็บร้าน' : 'เก็บร้าน', () => { if (!this.sure) { this.sure = true; w.fill(); return; } this.pack(); }, this.sure ? 'sure' : '');
    if (close) this.acts(w, m ? button(`เก็บเงิน ${num(m)} เหรียญ`, () => { this.gather(); w.fill(); }, 'main') : button('วางของ', () => this.go('pick'), 'main', S.list.length >= max), isSmith(T) && button('โต๊ะตีเหล็ก', () => { w.close(); h.bench.open(); }), away); else { if (m) w.foot.append(el('p', '', `มีเงินรอเก็บ ${num(m)} เหรียญ`)); this.acts(w, button('ไปที่ร้าน', () => this.visit(), 'main'), isSmith(T) && button('โต๊ะตีเหล็ก', () => { w.close(); h.bench.open(); }), away); } }
  /** brings you to the front of it, wherever it stands */
  visit() { const h = this.h, S = h.T.stall, [x, z, a] = S.at, to = [x + Math.sin(a) * 2.5, z + Math.cos(a) * 2.5]; this.w.close(); if (S.land === h.land.id) h.warp({ to }); else h.travel(S.land, to); }
  /** takes one thing off the counter. By its key: something may have been sold since the window was drawn */
  back(key) { const h = this.h, T = h.T, i = T.stall.list.findIndex(o => o[0] === key); if (i < 0) return this.w.fill(); if (!h.act('stallBack', key)) h.hud.hint(`กระเป๋าใส่${label(key)}ได้ไม่เกิน ${FULL} ชิ้น`, 4); else { h.sound.cloth(); h.note(); } this.look(); this.w.fill(); }
  pack() { const h = this.h, T = h.T, r = h.act('stallDown'), m = r?.coins || 0, n = r?.n || 0, ok = r?.all; if (!r) return this.w.fill(); h.gold(); this.sure = false; h.note(); if (!ok) { const L = T.stall.list.map(o => label(o[0])); this.look(); h.sound.cloth(); this.w.fill(); this.w.foot.prepend(el('p', 'bad', `กระเป๋าเต็ม ยังเหลือ${L.join(' ')}อยู่ในร้าน ขายหรือใช้ของในกระเป๋าก่อน แล้วค่อยเก็บร้านอีกครั้ง`)); return; }
    if (this.g) { const [x, , z] = [this.g.position.x, 0, this.g.position.z]; h.fx.dust(x, this.y, z, 16, 1.7); } this.w.close(); this.down(); this.shade(); this.quiet(); h.sound.cloth(); h.hud.hint(`เก็บร้านแล้ว${n ? ' ของกลับเข้ากระเป๋าครบ' : ''}${m ? ` ได้เงิน ${num(m)} เหรียญ` : ''}`, 5); }
  /** what of the bag could be sold */
  shelf(w) {
    const T = this.h.T, S = T.stall, B = w.body, keys = Object.keys(T.bag).filter(k => spare(T, k) > 0).sort(order), on = new Set(S.list.map(o => o[0])), full = S.list.length >= PLACES(T); w.title('เลือกของที่จะขาย'); this.acts(w, button(on.size ? `ดูร้าน วางแล้ว ${S.list.length} จาก ${PLACES(T)} ที่` : 'กลับ', () => this.go('home'), on.size ? 'main' : '')); if (!keys.length) { B.append(el('p', 'dim', 'ไม่มีของว่างในกระเป๋า ของที่ใส่อยู่ขายไม่ได้ ไปล่ามอนสเตอร์หรือซื้อของจากร้านในเมืองก่อน')); return; }
    for (const [name, is] of HEAPS) { const L = keys.filter(k => is(item(k))); if (!L.length) continue; const d = el('div', 'tiles'); d.append(...L.map(k => { const b = tile(k, { n: spare(T, k), all: true, note: on.has(k) ? 'ขายอยู่' : '', dim: full && !on.has(k), click: () => this.edit(k) }); b.disabled = full && !on.has(k); return b; })); B.append(el('h3', '', name), d); } }
  /** the amount and the price of one thing: e = { key, n, cost } */
  edit(key) { const T = this.h.T, o = T.stall.list.find(o => o[0] === key), had = o ? o[1] : 0; if (!o && spare(T, key) < 1) return this.go('home'); this.e = { key, n: o ? had : Math.min(FULL, spare(T, key)), cost: o ? o[2] : price(key), from: this.view, y: this.w.body.scrollTop, had: !!o }; this.go('edit'); }
  tag(w) {
    const h = this.h, T = h.T, S = T.stall, e = this.e, B = w.body, usual = price(e.key), gold = this.gain, max = () => Math.min(FULL, spare(T, e.key) + (S.list.find(o => o[0] === e.key)?.[1] || 0)), gr = gradeName(e.key); w.title(e.had ? 'แก้ราคาและจำนวน' : 'ตั้งราคา'); const head = el('div', 'row stall-head'), f = el('div', 'fill'), nm = named(e.key, 0, 'h3'); if (gr) nm.append(el('small', '', `ระดับ${gr}`)); f.append(nm, el('p', 'dim', `ราคากลาง ${num(usual)} เหรียญ ร้านค้ารับซื้อแค่ ${num(bid(e.key, gold))} เหรียญ`)); head.append(pic(e.key, 'lg'), f); B.append(head);
    const say = el('div', 'card stall-say'), quick = PARTS.map(p => { const c = Math.min(RICH, Math.max(1, Math.round(usual * p / 100))), b = button(`${p}%`, () => { e.cost = c; show(); }); b.dataset.c = c; b.setAttribute('aria-label', `ตั้งราคา ${p}% เท่ากับ ${num(c)} เหรียญ`); return b; }), inp = el('input'); inp.type = 'number'; inp.inputMode = 'numeric'; inp.min = 1; inp.max = RICH; inp.setAttribute('aria-label', 'ราคาต่อชิ้น เหรียญ');
    const many = stepper(() => e.n, n => { e.n = n; show(); }, max), cost = stepper(() => e.cost, n => { e.cost = n; show(); }, () => RICH, Math.max(1, Math.round(usual * 0.05))), put = button(e.had ? 'บันทึก' : 'วางขาย', () => this.put(), 'main'), show = typed => { if (!typed) inp.value = e.cost; many.show(); const ok = e.cost >= 1; for (const b of quick) b.setAttribute('aria-pressed', +b.dataset.c === e.cost); put.disabled = !ok; if (!ok) { say.replaceChildren(el('p', 'bad', 'ใส่ราคาตั้งแต่ 1 เหรียญขึ้นไป')); return; } const [t, c, sec] = speed(e.key, e.cost, gold), k = lot(usual), p = el('p'); p.append(el('b', c, t)); if (sec < 1500) p.append(` ราว ${span(sec)}ต่อลูกค้าหนึ่งคน${k > 1 ? ` คนละไม่เกิน ${k} ชิ้น` : ''}`); say.replaceChildren(p, el('p', 'dim', `ขายหมดได้ ${num(e.cost * e.n)} เหรียญ`)); };
    cost.querySelector('b').replaceWith(inp); inp.oninput = () => { const v = Math.floor(+inp.value); e.cost = inp.value && v >= 1 ? Math.min(RICH, v) : 0; show(true); }; inp.onchange = () => { e.cost ||= 1; show(); }; inp.onkeydown = k => { if (k.key === 'Enter') { k.preventDefault(); inp.blur(); } };
    const two = el('div', 'stall-two'), l = el('div'), r = el('div'), a = el('div', 'stall-line'), b = el('div', 'stall-line'), c = el('div', 'stall-line'), all = button('ทั้งหมด', () => { e.n = max(); show(); }); all.disabled = max() < 2; a.append(many, all); b.append(...quick); c.append(cost, el('span', 'dim', 'เหรียญต่อชิ้น')); l.append(el('h3', '', `จำนวน (มี ${num(max())} ชิ้น)`), a); r.append(el('h3', '', 'ราคาต่อชิ้น'), b, c); two.append(l, r); B.append(two, say); this.acts(w, put, button('กลับ', () => e.from === 'pick' ? this.go('pick', e.y) : this.go('home'))); show(); }
  /** out it goes. What lies there already comes back first, so that the whole heap has one price and keeps its place */
  put() { const h = this.h, T = h.T, S = T.stall, e = this.e, r = h.act('stallPut', e.key, e.n, e.cost); if (!r?.ok) h.hud.hint(e.had ? 'ของชิ้นนี้ขายไปแล้ว' : 'วางเพิ่มไม่ได้แล้ว', 3); else { h.sound.cloth(); this.next = Math.min(this.next, 3); } h.note(); this.look(); if (e.from === 'pick' && S.list.length < PLACES(T)) this.go('pick', e.y); /* the next one */ else this.go('home'); }
}
