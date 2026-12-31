// The part of a strike that is a thing and not light: pixel flames, ice crystals, lightning, wind, holy light, shadow and dust
// that come out of the ground wherever a blow lands.
import * as THREE from 'three';
import { material, ADD_BLEND } from './shading.js';
import { groundAt } from './player.js';
import { clamp, TAU } from './util.js';

export const T = { SLASH: 0, RING: 1, CIRCLE: 2, CRACK: 3, WARN: 4, WAVE: 5, BUBBLE: 6, LANCE: 7, BOLT: 8, ORB: 9, STAR: 10, SWORD: 11, SWIRL: 12, ARROW: 13, RUNE: 14, CUT: 15 };
const R = Math.random, rr = (a, b) => a + R() * (b - a), int = n => Math.floor(R() * n);

// ---- colour ramps: outline, shade, middle, light, hot, core. One row per aura, then dust and mist
const E = [1, 1.1, 1.3, 1.45, 1.55, 1.9], D = [1, 1, 1, 1, 1, 1];
const RAMPS = [['4a0d05 b32608 f0570f ff9a26 ffd75e fff6cf', E], ['123a68 2a6fb0 58b4e6 9fe2fa d8f7ff ffffff', [1, 1, 1, 1.05, 1.25, 1.9]], ['2a1260 5426c4 7f48ff a884ff cdb6ff ffffff', E], ['2b0413 7d0d2b cf1c3f ff5a5a ffab8a fff0d8', E], ['5a3106 a8640c e8a21d ffcf4a ffeb9a fffbe6', E], ['0d3a1e 1f7a3a 3ec45c 8df07f d2ffb8 ffffff', E],
  ['4d3c28 6b5638 8f7650 b39a70 cbb48c e0cfae', D], ['5b86a8 86b0cc aed2e6 cfe8f4 e8f6fc ffffff', D],
  /* wind, holy, shadow, dark smoke */ ['0f3b2a 1f7f55 3fc288 8ff3b4 d2ffd9 ffffff', E], ['6b3c0c b8721a eda52c ffcc5a ffe9a0 fffbe0', [1, 1, 1.1, 1.15, 1.2, 1.6]], ['0c0714 2a1040 5a1f78 a83aa6 ff92dc fff2fb', E], ['0a0612 170a24 26123a 3a1c54 562c78 7c479e', D],
  /* poison */ ['1a2408 3f5a10 7d9c1c b9d334 e4f57a fbffd6', E]];
export const ROWS = RAMPS.length;
const lin = v => (v /= 255) < 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
export const rampTexture = () => { const d = new Float32Array(ROWS * 6 * 4); RAMPS.forEach(([s, k], y) => s.split(' ').forEach((h, x) => { for (let c = 0; c < 3; c++) d[(y * 6 + x) * 4 + c] = lin(parseInt(h.slice(c * 2, c * 2 + 2), 16)) * k[x]; d[(y * 6 + x) * 4 + 3] = 1; })); const t = new THREE.DataTexture(d, 6, ROWS, THREE.RGBAFormat, THREE.FloatType); t.magFilter = t.minFilter = THREE.NearestFilter; t.needsUpdate = true; return t; };

const VERT = /* glsl */`
attribute vec4 iA, iB, iC; attribute vec2 iD; varying vec2 vL, vD; varying vec4 vB, vC; varying float vRot; varying vec3 vW; varying float vDepth;
void main() {
  vec2 c = vec2(position.x * .5 * iB.z, (position.y * .5 + .5) * iB.w - iD.x); if (iA.w != 0.) c = position.xy * length(vec2(iB.z * .5, max(iD.x, iB.w - iD.x)));
  vL = c; vB = iB; vC = iC; vD = iD; vRot = iA.w; vW = iA.xyz; vec4 mv = viewMatrix * vec4(iA.xyz, 1.); mv.xy += c / 32.; vDepth = -mv.z; mv.z += .30; gl_Position = projectionMatrix * mv; }`;
const FRAG = /* glsl */`
uniform sampler2D tFx, uRamp; varying vec2 vL, vD; varying vec4 vB, vC; varying float vRot; varying vec3 vW;
void main() {
  vec2 p = floor(vL) + .5; if (vRot != 0.) { float s = sin(vRot), c = cos(vRot); p = vec2(p.x * c - p.y * s, p.x * s + p.y * c); }   // turned on the pixel grid, so the pixels stay square to the screen
  p.x = p.x * vD.y + vB.z * .5; p.y += vD.x; if (p.y < 0.) discard; p.y += (1. - vC.z) * vB.w; if (p.x < 0. || p.x >= vB.z || p.y >= vB.w) discard;
  vec4 t = texture2D(tFx, (vB.xy + vec2(p.x, vB.w - p.y)) / vec2(1024., 2048.)); if (t.a < .5) discard; float tone = floor(t.r * 5. + .5);
  vec3 c = texture2D(uRamp, vec2((tone + .5) / 6., (vC.x + .5) / ${ROWS.toFixed(1)})).rgb, L = uSunCol * .345 + uSky * .5 + uBounce * .42 + min(glowAt(vW, vec3(0., 1., 0.)) * .4, vec3(.9));
  c *= mix(L, vec3(1.), max(vC.w, step(4.5, tone) * .8)); gl_FragColor = vec4(c * vC.y, vC.y);
}`;

/** what flies, falls or stands there by itself (rock, stuck, bird, wings, coin, sledge, cart, orb): one wants to know where it is */
const thing = ([x, y]) => x >= 512 && x < 928 || x === 352 && y === 64 || x >= 448 && x < 512 && y >= 288, FOE = 3 /* AURA.foe */;

export class Matter {
  constructor(scene, tex, ramp, max = 420) {
    const g = this.g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(2, 2); g.setAttribute('position', q.attributes.position); g.setIndex(q.index); this.a = {}; for (const [k, n] of [['iA', 4], ['iB', 4], ['iC', 4], ['iD', 2]]) { this.a[k] = new THREE.InstancedBufferAttribute(new Float32Array(max * n), n); this.a[k].setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, this.a[k]); } g.instanceCount = 0;
    tex.minFilter = tex.magFilter = THREE.NearestFilter; const m = new THREE.Mesh(g, material({ vert: VERT, frag: FRAG, uniforms: { tFx: { value: tex }, uRamp: { value: ramp } }, side: THREE.DoubleSide, ...ADD_BLEND })); m.frustumCulled = false; m.renderOrder = 9.5; scene.add(m);
    /* the same pieces once more, only for the lens: what is drawn there says how far away it is itself, or the blur of the hills behind it would lie on everything that stands high */
    const w = new THREE.Mesh(g, material({ vert: VERT, frag: FRAG.replace('gl_FragColor = vec4(c * vC.y, vC.y);', 'if (vC.y < .45) discard; gl_FragColor = vec4(0., 0., 0., vDepth);'), uniforms: m.material.uniforms, side: THREE.DoubleSide, ...ADD_BLEND, blendSrc: THREE.ZeroFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.ZeroFactor })); w.frustumCulled = false; w.renderOrder = 9.6; scene.add(w); this.max = max; this.list = []; this.at = 0; }
  /** cell [x,y,w,h] in the sheet; frames run once over its life, at `fps` (round and round with `loop`), or at random when `flick`; turn = spins, follow = sticks to someone, trail(b, dt) = leaves something behind; row = colour ramp, em = how much it shines by itself, grow = pushes out of the ground and sinks back */
  add(o) { const b = { t: -(o.delay || 0), life: 0.5, vx: 0, vy: 0, vz: 0, drag: 0, rot: 0, base: 0, frames: 1, row: 0, em: 1, a: 1, flip: 1, seed: R(), ...o }; const V = this.V, D = V?.mode ? V.dim() : null; b.who = V?.owner; b.k = D && b.row !== FOE ? thing(b.cell) ? D.thing : D.bits : 1; if (this.list.length < this.max) this.list.push(b); else this.list[this.at = (this.at + 1) % this.max] = b; return b; }
  clear() { this.list.length = 0; }
  update(dt) {
    const { iA, iB, iC, iD } = this.a, L = this.list; let n = 0, w = 0;
    for (let i = 0; i < L.length; i++) { const b = L[i]; b.t += dt; if (b.t >= b.life) continue; L[w++] = b; if (b.t < 0) continue;
      if (b.drag) { const k = Math.exp(-b.drag * dt); b.vx *= k; b.vy *= k; b.vz *= k; } b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.turn) b.rot += b.turn * dt; if (b.follow) { b.x = b.follow.x; b.y = b.follow.y + (b.dy || 0); b.z = b.follow.z; } if (b.trail) { if (this.V) this.V.who = b.who; b.trail(b, dt); if (this.V) this.V.who = null; } if (!b.k) continue;
      const [x, y, cw, ch] = b.cell, f = b.flick ? Math.floor((b.t * 17 + b.seed * 97) * 7.13) % b.frames : b.fps ? (b.loop ? Math.floor(b.t * b.fps) % b.frames : Math.min(b.frames - 1, Math.floor(b.t * b.fps))) : Math.min(b.frames - 1, Math.floor(b.t / b.life * b.frames)); let rise = 1; if (b.grow) { const q = clamp(b.t / 0.09); rise = b.t < 0.09 ? q * (2.1 - 1.1 * q) : clamp((b.life - b.t) / 0.14); }
      iA.array.set([b.x, b.y, b.z, b.rot], n * 4); iB.array.set([x + f * cw, y, cw, ch], n * 4); iC.array.set([b.row, b.a * b.k, rise, b.em], n * 4); iD.array.set([b.base, b.flip], n * 2); n++; }
    L.length = w; this.g.instanceCount = n; for (const k in this.a) { const a = this.a[k]; a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; } }
}

// ---- building blocks. V = the Vfx, au = aura
const KIND = { fire: 0, frost: 1, storm: 2, foe: 0, gold: 0, heal: 0, wind: 3, holy: 4, shadow: 5, venom: 5, earth: 1, wood: 1, silk: 6 };
const some = (V, n) => { const k = n * V.gain * (V.gain < 1 ? 0.75 : 1); return Math.floor(k) + (R() < k % 1 ? 1 : 0); }, flip = () => R() < 0.5 ? 1 : -1;
const floor = (x, z, y) => { const g = groundAt(x, z, y + 0.7).h; return Math.abs(g - y) < 1.5 ? g : null; };
/** the angle on screen of a direction in the world, 0 = up */
const lean = (V, x, y, z) => { const [a, b] = V.basis; return Math.atan2(x * a[0] + y * a[1] + z * a[2], x * b[0] + y * b[1] + z * b[2]) || 0.001; };
const flame = (V, x, y, z, au, size = 0, o) => V.matter.add({ x, y, z, cell: [0, size * 32, 32, 32], frames: 10, row: au.i, flip: flip(), life: rr(0.34, 0.5), vy: 0.35, ...o });
const pyre = (V, x, y, z, au, o) => V.matter.add({ x, y, z, cell: [0, 192, 48, 96], frames: 10, row: au.i, flip: flip(), life: 0.62, ...o });
const ice = (V, x, y, z, au, o = {}) => V.matter.add({ x, y, z, cell: [(o.v ?? int(8)) * 32, 96, 32, 32], row: au.i, flip: flip(), em: 0.35, grow: true, life: rr(0.4, 0.55), ...o });
const spire = (V, x, y, z, au, o = {}) => V.matter.add({ x, y, z, cell: [int(4) * 64, 288, 64, 96], row: au.i, flip: flip(), em: 0.35, grow: true, life: 0.75, ...o });
const zap = (V, x, y, z, au, o) => V.matter.add({ x, y, z, cell: [0, 128, 32, 32], frames: 12, flick: true, base: 16, row: au.i, life: rr(0.12, 0.2), ...o });
const bolt = (V, x, y, z, au, o) => V.matter.add({ x, y, z, cell: [0, 384, 48, 128], frames: 8, flick: true, row: au.i, life: 0.17, ...o });
const puff = (V, x, y, z, row, o) => V.matter.add({ x, y, z, cell: [0, 160, 32, 32], frames: 8, base: 12, row, em: 0, a: 0.42, flip: flip(), life: rr(0.4, 0.6), drag: 3, ...o });
const leaf = (V, x, y, z, au, o) => V.matter.add({ x, y, z, cell: [320 + int(4) * 16, 16, 16, 16], base: 8, row: au.i, em: 0.55, rot: R() * TAU + 0.01, turn: rr(-9, 9), vx: rr(-1.4, 1.4), vz: rr(-1.4, 1.4), vy: rr(0.8, 2.4), drag: 1.6, life: rr(0.45, 0.8), ...o });
const plume = (V, x, y, z, au, o) => V.matter.add({ x, y, z, cell: [320 + int(4) * 16, 0, 16, 16], base: 8, row: au.i, rot: R() * TAU + 0.01, turn: rr(-1.6, 1.6), vx: rr(-0.4, 0.4), vz: rr(-0.4, 0.4), vy: rr(-0.5, -0.2), life: rr(0.9, 1.5), ...o });
const glint = (V, x, y, z, au, o) => V.matter.add({ x, y, z, cell: [400, 0, 16, 16], base: 8, row: au.i, vy: rr(0.6, 1.6), life: rr(0.3, 0.6), ...o });
const whirl = (V, x, y, z, au, o) => V.matter.add({ x, y, z, cell: [320, 32, 32, 32], frames: 6, fps: 20, loop: true, row: au.i, flip: flip(), life: rr(0.35, 0.55), ...o });
const tendril = (V, x, y, z, au, o) => V.matter.add({ x, y, z, cell: [256, 96, 32, 32], frames: 8, row: au.i, flip: flip(), life: rr(0.45, 0.65), ...o });
/** a shaft of light: `low` keeps only its foot */
const shaft = (V, x, y, z, au, o, low) => V.matter.add({ x, y, z, cell: low ? [256, 340, 24, 44] : [256, 288, 24, 96], frames: 8, base: 3, row: au.i, flip: flip(), life: low ? rr(0.35, 0.5) : 0.55, ...o });
// ---- whole things the classes throw, call or wear
export const cross = (V, x, y, z, au, o) => V.matter.add({ x, y, z, cell: [384, 0, 16, 16], base: 8, row: au.i, vy: 1.1, life: 0.8, ...o });
export const rock = (V, x, y, z, au, o) => V.matter.add({ x, y, z, cell: [352, 64, 32, 32], frames: 4, fps: 14, loop: true, base: 16, row: au.i, ...o });
export const stuck = (V, x, y, z, au, o) => V.matter.add({ x, y: y - 0.12, z, cell: [448 + int(2) * 16, 288 + int(2) * 32, 16, 32], row: au.i, em: 0.45, flip: flip(), grow: true, life: 1.1, ...o });
export const bird = (V, x, y, z, au, o) => V.matter.add({ x, y, z, cell: [512, 0, 128, 128], frames: 4, fps: 11, loop: true, base: 64, row: au.i, em: 0.62, ...o });
export const wings = (V, au, o) => V.matter.add({ x: 0, y: 0, z: 0, cell: [512, 128, 96, 80], frames: 5, fps: 13, base: 26, dy: 0.62, row: au.i, ...o });
/** a spinning coin; `cart` looks to the right (flip: -1 turns it round) and stands on the ground; `sledge` hangs head down with its striking side at y: let it fall with vy; `orb` is centred on x, y, z */
export const coin = (V, x, y, z, au, o) => V.matter.add({ x, y, z, cell: [832, 208, 16, 16], frames: 6, fps: 15, loop: true, base: 8, row: au.i, em: 0.55, vy: 1.4, life: 0.8, ...o });
export const sledge = (V, x, y, z, au, o) => V.matter.add({ x, y, z, cell: [512, 208, 96, 128], frames: 2, fps: 8, loop: true, base: 4, row: au.i, em: 0.55, life: 0.6, ...o });
export const cart = (V, x, y, z, au, o) => V.matter.add({ x, y, z, cell: [704, 208, 64, 48], frames: 2, fps: 9, loop: true, base: 2, row: au.i, em: 0.3, life: 1, ...o });
export const orb = (V, x, y, z, au, o) => V.matter.add({ x, y, z, cell: [704, 256, 32, 32], frames: 4, fps: 10, loop: true, base: 16, row: au.i, em: 0.9, life: 1, ...o });
export const heart = (V, x, y, z, au, o) => V.matter.add({ x, y, z, cell: [928, 208, 16, 16], base: 8, row: au.i, vy: 0.8, life: 0.9, ...o });
/** a small star that opens, shines and closes once */
export const twinkle = (V, x, y, z, au, o) => V.matter.add({ x, y, z, cell: [944, 208, 16, 16], frames: 4, base: 8, row: au.i, vy: rr(0.3, 0.9), life: rr(0.35, 0.6), ...o });
/** a crumb of the element in the air, streaming away from (dx, dy, dz) */
export const crumb = (V, x, y, z, au, d = [0, 1, 0], o = {}) => { const k = KIND[au.id]; if (k === 1) ice(V, x, y, z, au, { rot: lean(V, -d[0], -d[1], -d[2]), base: 12, life: rr(0.16, 0.26), grow: false, ...o }); else if (k === 2) zap(V, x, y, z, au, { rot: R() * TAU, ...o }); else if (k === 3) leaf(V, x, y, z, au, { vy: rr(-0.4, 0.8), ...o }); else if (k === 4) (R() < 0.3 ? plume : glint)(V, x, y, z, au, o); else if (k > 4) puff(V, x, y, z, au.i === 10 ? 11 : au.i, { a: 0.72, em: 0.4, life: rr(0.25, 0.4), ...o }); else flame(V, x, y, z, au, 0, { rot: lean(V, -d[0], -d[1], -d[2]), base: 7, vy: 0, life: rr(0.18, 0.28), ...o }); };
/** one piece of whatever this aura is made of, standing on the ground */
export const sprout = (V, x, z, y, au, o = {}, size = 0) => { const g = floor(x, z, y), k = KIND[au.id]; if (g === null) return; if (k === 1) ice(V, x, g - 0.06, z, au, o); else if (k === 2) zap(V, x, g + 0.32, z, au, { ...o, rot: 0 }); else if (k === 3) { if (R() < 0.3) whirl(V, x, g - 0.02, z, au, { ...o, rot: 0 }); else leaf(V, x, g + 0.15, z, au, { delay: o.delay }); } else if (k === 4) { if (R() < 0.4) shaft(V, x, g, z, au, { delay: o.delay }, true); else glint(V, x, g + 0.2, z, au, { delay: o.delay }); } else if (k === 5) tendril(V, x, g - 0.05, z, au, { ...o, rot: 0 }); else if (k === 6) puff(V, x, g, z, au.i, { delay: o.delay, a: 0.7 }); else flame(V, x, g - 0.05, z, au, size, { ...o, rot: 0 }); };

/** a ring of the element runs outwards along the ground */
export function shock(V, s) {
  const k = KIND[s.au.id], r = s.to || s.w, big = r > 2.6, gold = s.au.i === 4; if (!gold) for (const [u, m] of big ? [[0.55, 2.6], [0.96, 4.0]] : [[0.9, 4.2]]) { const n = Math.min(26, some(V, r * m * (k === 2 || s.au.i > 3 ? 0.6 : 1))), a0 = R() * TAU; for (let i = 0; i < n; i++) { const a = a0 + (i + R() * 0.5) / n * TAU, d = r * u * rr(0.9, 1.05), c = Math.cos(a), q = Math.sin(a); sprout(V, s.x + c * d, s.z + q * d, s.y, s.au, { delay: 0.02 + u * s.life * 0.28, rot: lean(V, c * 0.55, 1.2, q * 0.55) }, big && R() < 0.6 ? 1 : 0); } }
  for (let i = some(V, 2 + r); i--;) { const a = R() * TAU, c = Math.cos(a), q = Math.sin(a); puff(V, s.x + c * r * 0.3, s.y + 0.15, s.z + q * r * 0.3, k === 1 || k === 4 ? 7 : k === 5 ? 11 : 6, { vx: c * r * 2, vz: q * r * 2, vy: 0.5, delay: R() * 0.06 }); } }
/** the ground breaks open under a flying crescent */
export function furrow(V, s) {
  let w = 0; const k = KIND[s.au.id], gain = V.gain, [r, f] = s.face; s.trail = dt => { const g = V.gain; V.gain = gain; for (w -= dt; w <= 0; w += 0.032 / gain) { const q = rr(-0.75, 0.75) * s.w; sprout(V, s.x + r.x * q, s.z + r.z * q, s.y - 0.75, s.au, { life: k === 1 ? rr(0.45, 0.65) : rr(0.3, 0.5), rot: k === 1 ? lean(V, f.x * 0.7, 1, f.z * 0.7) : 0 }, R() < 0.3 ? 1 : 0); } V.gain = g; }; }
/** a column out of the ground: a pyre, a spire of ice or a lightning strike */
export function erupt(V, x, y, z, w, h, au, life) {
  const k = KIND[au.id], tall = h > 3 && (w > 0.5 || R() < 0.35); if (k === 2) { bolt(V, x, y - 0.1, z, au); zap(V, x, y + 0.3, z, au, { life: 0.3 }); if (tall) bolt(V, x + rr(-0.6, 0.6), y - 0.1, z + rr(-0.6, 0.6), au, { delay: 0.12 }); return; }
  if (k > 2) { // wind twists up, light comes down, shadow reaches out
    if (k === 3) { whirl(V, x, y - 0.05, z, au, { life: life * 0.9 }); if (tall) { whirl(V, x, y + 0.85, z, au, { life: life * 0.8, delay: 0.06 }); whirl(V, x, y + 1.7, z, au, { life: life * 0.6, delay: 0.12 }); } } else if (k === 4) shaft(V, x, y, z, au, { life: clamp(life, 0.45, 0.8) }, !tall && h < 1.6); else for (let i = tall ? 3 : 2; i--;) tendril(V, x + rr(-0.3, 0.3), y - 0.05, z + rr(-0.3, 0.3), au, { delay: i * 0.05, life: clamp(life, 0.4, 0.7) });
    for (let i = some(V, tall ? 5 : 3); i--;) { const a = R() * TAU, d = R() * 0.6; crumb(V, x + Math.cos(a) * d, y + rr(0.2, tall ? 1.8 : 0.9), z + Math.sin(a) * d, au, undefined, { delay: R() * 0.15 }); } return; }
  if (tall) (k ? spire : pyre)(V, x, y - 0.2, z, au, { life: clamp(life * 1.4, 0.6, 1.1) }); for (let i = some(V, tall ? 3 : 4); i--;) { const a = R() * TAU, d = tall ? 0.9 : 0.55; sprout(V, x + Math.cos(a) * d, z + Math.sin(a) * d, y, au, { delay: R() * 0.12, rot: k ? lean(V, Math.cos(a) * 0.5, 1.2, Math.sin(a) * 0.5) : 0 }, 2); } }
