// Effects made of things instead of light: pixel flames, ice crystals, lightning and dust ("elements"),
// or petals and leaves carried by the wind ("petals"). Each look is a table that says what a strike turns into.
import * as THREE from 'three';
import { material, ADD_BLEND } from './shading.js';
import { groundAt } from './player.js';
import { heightAt } from './map.js';
import { clamp, TAU } from './util.js';

export const T = { SLASH: 0, RING: 1, CIRCLE: 2, CRACK: 3, WARN: 4, WAVE: 5, BEAM: 6, LANCE: 7, BOLT: 8, ORB: 9, STAR: 10, SWORD: 11, SWIRL: 12 };
const R = Math.random, rr = (a, b) => a + R() * (b - a), int = n => Math.floor(R() * n);

// ---- colour ramps: outline, shade, middle, light, hot, core. Rows 0-5 burn, rows 6-11 are petals, the rest is dust
const E = [1, 1.1, 1.3, 1.45, 1.55, 1.9], P = [1, 1, 1, 1, 1.05, 1.15], D = [1, 1, 1, 1, 1, 1];
const RAMPS = [['4a0d05 b32608 f0570f ff9a26 ffd75e fff6cf', E], ['123a68 2a6fb0 58b4e6 9fe2fa d8f7ff ffffff', [1, 1, 1, 1.05, 1.25, 1.9]], ['2a1260 5426c4 7f48ff a884ff cdb6ff ffffff', E], ['2b0413 7d0d2b cf1c3f ff5a5a ffab8a fff0d8', E], ['5a3106 a8640c e8a21d ffcf4a ffeb9a fffbe6', E], ['0d3a1e 1f7a3a 3ec45c 8df07f d2ffb8 ffffff', E],
  ['5a0f08 9c1f10 d8441c f57f2c ffc36a ffe9b8', P], ['2f5c96 4f8ccb 86bfec c0e2fb eaf7ff ffffff', P], ['35206e 5c3cab 8a63d6 b893f2 e0ccff ffffff', P], ['3d0b1e 6e0f2c b01c40 e8406a ff9db0 ffe0e6', P], ['7a540e a8761a dca423 f7cf45 fff0a0 fffbe0', P], ['123f1e 1f6a30 3f9e46 7fce5a c8f59a f0ffd8', P],
  ['4d3c28 6b5638 8f7650 b39a70 cbb48c e0cfae', D], ['1c1614 2c2320 40332d 57463c 6d5a4d 8a7565', D], ['5b86a8 86b0cc aed2e6 cfe8f4 e8f6fc ffffff', D]];
export const ROWS = RAMPS.length;
const lin = v => (v /= 255) < 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
export const rampTexture = () => { const d = new Float32Array(ROWS * 6 * 4); RAMPS.forEach(([s, k], y) => s.split(' ').forEach((h, x) => { for (let c = 0; c < 3; c++) d[(y * 6 + x) * 4 + c] = lin(parseInt(h.slice(c * 2, c * 2 + 2), 16)) * k[x]; d[(y * 6 + x) * 4 + 3] = 1; })); const t = new THREE.DataTexture(d, 6, ROWS, THREE.RGBAFormat, THREE.FloatType); t.magFilter = t.minFilter = THREE.NearestFilter; t.needsUpdate = true; return t; };

const VERT = /* glsl */`
attribute vec4 iA, iB, iC, iD; varying vec2 vL; varying vec4 vB, vC, vD; varying float vRot; varying vec3 vW; varying float vDepth;
void main() {
  vec2 c = vec2(position.x * .5 * iB.z, (position.y * .5 + .5) * iB.w - iD.x); if (iA.w != 0.) c = position.xy * length(vec2(iB.z * .5, max(iD.x, iB.w - iD.x)));
  vL = c; vB = iB; vC = iC; vD = iD; vRot = iA.w; vW = iA.xyz; vec4 mv = viewMatrix * vec4(iA.xyz, 1.); mv.xy += c * vec2(1., iD.y) / 32.; vDepth = -mv.z; mv.z += .30; gl_Position = projectionMatrix * mv; }`;
const FRAG = /* glsl */`
uniform sampler2D tFx, uRamp; varying vec2 vL; varying vec4 vB, vC, vD; varying float vRot; varying vec3 vW;
void main() {
  vec2 p = floor(vL) + .5; if (vRot != 0.) { float s = sin(vRot), c = cos(vRot); p = vec2(p.x * c - p.y * s, p.x * s + p.y * c); }   // turned on the pixel grid, so the pixels stay square to the screen
  p.x = p.x * vD.z + vB.z * .5; p.y += vD.x; if (p.y < 0.) discard; p.y += (1. - vC.z) * vB.w; if (p.x < 0. || p.x >= vB.z || p.y >= vB.w) discard;
  vec4 t = texture2D(tFx, (vB.xy + vec2(p.x, vB.w - p.y)) / vec2(512., 576.)); if (t.a < .5) discard; float tone = floor(t.r * 5. + .5);
  vec3 c = texture2D(uRamp, vec2((tone + .5) / 6., (vC.x + .5) / ${ROWS.toFixed(1)})).rgb, L = uSunCol * .345 + uSky * .5 + uBounce * .42 + min(glowAt(vW, vec3(0., 1., 0.)) * .4, vec3(.9));
  c *= mix(L, vec3(1.), max(vC.w, step(4.5, tone) * .8)); gl_FragColor = vec4(c * vC.y, vC.y);
}`;

export class Matter {
  constructor(scene, tex, ramp, max = 640) {
    const g = this.g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(2, 2); g.setAttribute('position', q.attributes.position); g.setIndex(q.index); this.a = {}; for (const k of ['iA', 'iB', 'iC', 'iD']) { this.a[k] = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); this.a[k].setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, this.a[k]); } g.instanceCount = 0;
    tex.minFilter = tex.magFilter = THREE.NearestFilter; const m = new THREE.Mesh(g, material({ vert: VERT, frag: FRAG, uniforms: { tFx: { value: tex }, uRamp: { value: ramp } }, side: THREE.DoubleSide, ...ADD_BLEND })); m.frustumCulled = false; m.renderOrder = 9.5; scene.add(m); this.max = max; this.list = []; this.at = 0; }
  /** cell [x,y,w,h] in the sheet, frames + mode 'life' | 'flick' | 'spin', row = colour ramp, em = how much it shines by itself */
  add(o) { const b = { t: -(o.delay || 0), life: 0.5, vx: 0, vy: 0, vz: 0, g: 0, drag: 0, curl: 0, rot: 0, base: 0, frames: 1, mode: 'life', row: 0, em: 1, a: 1, flip: 1, seed: R(), ...o }; if (this.list.length < this.max) this.list.push(b); else this.list[this.at = (this.at + 1) % this.max] = b; return b; }
  clear() { this.list.length = 0; }
  update(dt) {
    const { iA, iB, iC, iD } = this.a; let n = 0, w = 0; const L = this.list;
    for (let i = 0; i < L.length; i++) { const b = L[i]; b.t += dt; if (b.t >= b.life) continue; L[w++] = b; if (b.t < 0) continue;
      if (b.follow) { b.x = b.follow.x; b.y = b.follow.y + (b.dy || 0); b.z = b.follow.z; } else if (!b.down) {
        if (b.curl) { const c = Math.cos(b.curl * dt), s = Math.sin(b.curl * dt), v = b.vx; b.vx = v * c - b.vz * s; b.vz = v * s + b.vz * c; } if (b.drag) { const k = Math.exp(-b.drag * dt); b.vx *= k; b.vz *= k; b.vy *= k; }
        b.vy -= b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.petal) { const q = b.t * 4.2 + b.seed * 40; b.x += Math.sin(q) * 0.55 * dt; b.z += Math.cos(q * 0.8) * 0.45 * dt; if (b.y < b.floor) { b.floor = Math.max(heightAt(b.x, b.z), b.floor - 9) + 0.05; if (b.y <= b.floor) { b.y = b.floor; b.down = true; } } } }
      const u = b.t / b.life; let [x, y, cw, ch] = b.cell, f = 0, rise = 1, a = b.a; if (b.mode === 'life') f = Math.min(b.frames - 1, Math.floor(u * b.frames)); else if (b.mode === 'flick') f = Math.floor((b.t * 17 + b.seed * 97) * 7.13) % b.frames; else if (b.mode === 'spin') f = b.down ? (b.seed < 0.5 ? 0 : 4) : Math.floor(b.t * b.fps + b.seed * 8) % 8; else if (b.mode === 'loop') f = 2 + Math.floor(b.t * 14) % 3;
      if (b.petal) { f += b.petal * 8 - 8; x = f % 32 * 16; y = 224 + Math.floor(f / 32) * 16; a *= clamp((1 - u) * 4); } else x += f * cw; if (b.grow) { const q = clamp(b.t / 0.09); rise = b.t < 0.09 ? q * (2.1 - 1.1 * q) : clamp((b.life - b.t) / 0.14); }
      iA.array.set([b.x, b.y, b.z, b.rot], n * 4); iB.array.set([x, y, cw, ch], n * 4); iC.array.set([b.row, a, rise, b.em], n * 4); iD.array.set([b.base, b.down ? 0.6 : 1, b.flip, 0], n * 4); n++; }
    L.length = w; this.g.instanceCount = n; for (const k in this.a) { this.a[k].clearUpdateRanges(); this.a[k].addUpdateRange(0, n * 4); this.a[k].needsUpdate = true; } }
}

// ---- building blocks. V = the Vfx, au = aura
const KIND = { fire: 0, frost: 1, storm: 2, foe: 0, gold: 0, heal: 0 };
const some = (V, n) => { const k = n * V.gain * (V.gain < 1 ? 0.75 : 1); return Math.floor(k) + (R() < k % 1 ? 1 : 0); }, flip = () => R() < 0.5 ? 1 : -1;
const floor = (x, z, y) => { const g = groundAt(x, z, y + 0.7).h; return Math.abs(g - y) < 1.5 ? g : null; };
/** the angle on screen of a direction in the world, 0 = up */
const lean = (V, x, y, z) => { const [a, b] = V.basis; return Math.atan2(x * a[0] + y * a[1] + z * a[2], x * b[0] + y * b[1] + z * b[2]) || 0.001; };
const flame = (V, x, y, z, au, size = 0, o) => V.matter.add({ x, y, z, cell: [0, size * 32, 32, 32], frames: 10, row: au.i, flip: flip(), life: rr(0.34, 0.5), vy: 0.35, ...o });
const pyre = (V, x, y, z, au, o) => V.matter.add({ x, y, z, cell: [0, 256, 48, 96], frames: 10, row: au.i, flip: flip(), life: 0.62, ...o });
const ice = (V, x, y, z, au, o = {}) => V.matter.add({ x, y, z, cell: [(o.v ?? int(8)) * 32, 96, 32, 32], row: au.i, flip: flip(), em: 0.35, grow: true, life: rr(0.4, 0.55), ...o });
const spire = (V, x, y, z, au, o = {}) => V.matter.add({ x, y, z, cell: [int(4) * 64, 352, 64, 96], row: au.i, flip: flip(), em: 0.35, grow: true, life: 0.75, ...o });
const zap = (V, x, y, z, au, o) => V.matter.add({ x, y, z, cell: [0, 128, 32, 32], frames: 12, mode: 'flick', base: 16, row: au.i, life: rr(0.12, 0.2), ...o });
const bolt = (V, x, y, z, au, o) => V.matter.add({ x, y, z, cell: [0, 448, 48, 128], frames: 8, mode: 'flick', row: au.i, life: 0.17, ...o });
const puff = (V, x, y, z, row, o) => V.matter.add({ x, y, z, cell: [256, 192, 32, 32], frames: 8, base: 12, row, em: 0, a: 0.42, flip: flip(), life: rr(0.4, 0.6), drag: 3, ...o });
const pop = (V, x, y, z, au, o) => { const k = KIND[au.id]; return k === 2 ? zap(V, x, y, z, au, { life: 0.16, ...o }) : V.matter.add({ x, y, z, cell: [0, k ? 160 : 192, 32, 32], frames: 8, base: 16, row: au.i, flip: flip(), life: k ? 0.26 : 0.3, ...o }); };
const petal = (V, x, y, z, vx, vy, vz, au, o) => V.matter.add({ x, y, z, vx, vy, vz, cell: [0, 224, 16, 16], petal: au.i + 1, mode: 'spin', fps: rr(8, 15), base: 8, row: 6 + au.i, em: 0.42, g: 1.5, drag: 1.9, life: rr(0.9, 1.7), flip: flip(), floor: y - 3, ...o });
/** one piece of whatever this aura is made of, standing on the ground */
const sprout = (V, x, z, y, au, o = {}, size = 0) => { const g = floor(x, z, y), k = KIND[au.id]; if (g === null) return; if (k === 1) ice(V, x, g - 0.06, z, au, o); else if (k === 2) zap(V, x, g + 0.32, z, au, { ...o, rot: 0 }); else flame(V, x, g - 0.05, z, au, size, { ...o, rot: 0 }); };
const DUST = [12, 14, 12];

// where the blade is at angle q of a swing, and when it gets there: matches the arc drawn by the shader
const along = (s, q) => { const [a, f] = s.face, c = Math.cos(q), n = Math.sin(q); return [a.x * n + f.x * c, a.y * n + f.y * c, a.z * n + f.z * c]; };
const when = (s, q) => (1 - (1 - clamp((q + 1.95) / 4.19)) ** 0.4167) / 2.1 * s.life;
/** runs `fn` every `gap` seconds while the shape lives */
const every = (V, s, gap, fn) => { let w = 0; const g = V.gain; s.trail = dt => { w -= dt; const k = V.gain; V.gain = g; while (w <= 0) { w += gap; fn(); } V.gain = k; }; };

export const ELEMENTS = {
  [T.SLASH](V, s) { const k = KIND[s.au.id], n = some(V, k === 2 ? 5 : 9); for (let i = 0; i < n; i++) { const q = -1.5 + (i + R()) / n * 3.1, d = along(s, q), r = s.w * (k === 1 ? 0.80 : 0.88), o = { delay: when(s, q) }, x = s.x + d[0] * r, y = s.y + d[1] * r, z = s.z + d[2] * r;
    if (k === 2) zap(V, x, y, z, s.au, o); else if (k === 1) ice(V, x, y, z, s.au, { ...o, v: [0, 4, 7, 1][int(4)], rot: lean(V, ...d), life: rr(0.24, 0.34) }); else flame(V, x, y, z, s.au, R() < 0.35 ? 1 : 0, { ...o, rot: lean(V, d[0], d[1] + 0.75, d[2]), vx: d[0], vz: d[2], vy: 0.9 }); } },
  [T.RING](V, s) { const k = KIND[s.au.id], r = s.to || s.w, big = r > 2.6; for (const [u, m] of big ? [[0.55, 2.6], [0.96, 4.0]] : [[0.9, 4.2]]) { const n = Math.min(26, some(V, r * m * (k === 2 || s.au.i > 3 ? 0.6 : 1))), a0 = R() * TAU; for (let i = 0; i < n; i++) { const a = a0 + (i + R() * 0.5) / n * TAU, d = r * u * rr(0.9, 1.05), c = Math.cos(a), q = Math.sin(a); sprout(V, s.x + c * d, s.z + q * d, s.y, s.au, { delay: 0.02 + u * s.life * 0.28, rot: lean(V, c * 0.55, 1.2, q * 0.55) }, big && R() < 0.6 ? 1 : 0); } }
    for (let i = some(V, 2 + r); i--;) { const a = R() * TAU, c = Math.cos(a), q = Math.sin(a); puff(V, s.x + c * r * 0.3, s.y + 0.15, s.z + q * r * 0.3, DUST[k], { vx: c * r * 2, vz: q * r * 2, vy: 0.5, delay: R() * 0.06 }); } },
  [T.BEAM](V, s) { const k = KIND[s.au.id], y = s.base, tall = s.tall > 3 && (s.w0 > 0.5 || R() < 0.35); if (k === 2) { bolt(V, s.x, y, s.z, s.au); zap(V, s.x, y + 0.4, s.z, s.au, { life: 0.3 }); if (tall) bolt(V, s.x + rr(-0.6, 0.6), y, s.z + rr(-0.6, 0.6), s.au, { delay: 0.12 }); return; }
    if (tall) (k ? spire : pyre)(V, s.x, y - 0.1, s.z, s.au, { life: clamp(s.life * 1.4, 0.6, 1.1) }); for (let i = some(V, tall ? 3 : 4); i--;) { const a = R() * TAU, d = tall ? 0.9 : 0.55; sprout(V, s.x + Math.cos(a) * d, s.z + Math.sin(a) * d, y, s.au, { delay: R() * 0.12, rot: k ? lean(V, Math.cos(a) * 0.5, 1.2, Math.sin(a) * 0.5) : 0 }, 2); } },
  [T.STAR](V, s) { pop(V, s.x, s.y, s.z, s.au); if (s.w > 0.8) for (let i = some(V, 2); i--;) pop(V, s.x + rr(-0.6, 0.6), s.y + rr(-0.3, 0.6), s.z + rr(-0.4, 0.4), s.au, { delay: 0.03 + R() * 0.07 }); },
  [T.BOLT](V, s) { if (s.face === 'axis') return; bolt(V, s.x, s.y - s.tall, s.z, s.au, { life: 0.19 }); zap(V, s.x, s.y - s.tall + 0.3, s.z, s.au, { life: 0.26 }); },
  [T.SWIRL](V, s) { let a = R() * TAU; const flat = s.face === 'flat', k = KIND[s.au.id], r = flat ? s.w * 0.85 : 0.75; every(V, s, flat ? 0.035 : 0.05, () => { a += 0.9; const x = s.x + Math.cos(a) * r, z = s.z + Math.sin(a) * r; sprout(V, x, z, s.y - (flat ? 0 : 0.9), s.au, k === 1 ? { v: 7, life: 0.3 } : { life: 0.3 }); }); },
  [T.LANCE](V, s) { const k = KIND[s.au.id], y = -s.tall * 0.853; if (k === 1) V.matter.add({ follow: s, dy: y + 1.85, x: 0, y: -99, z: 0, cell: [256 + int(3) * 32, 352, 32, 64], rot: Math.PI, row: s.au.i, em: 0.4, life: s.life }); else if (k === 2) V.matter.add({ follow: s, dy: y + 0.4, x: 0, y: -99, z: 0, cell: [0, 128, 32, 32], frames: 12, mode: 'flick', base: 16, row: s.au.i, life: 0.3 }); else V.matter.add({ follow: s, dy: y - 0.1, x: 0, y: -99, z: 0, cell: [0, 64, 32, 32], mode: 'loop', row: s.au.i, life: s.life * 0.8, flip: flip() }); },
  [T.WAVE](V, s) { const k = KIND[s.au.id]; every(V, s, 0.032, () => { const q = rr(-0.75, 0.75) * s.w, r = s.face[0], y = s.y - 0.75; sprout(V, s.x + r.x * q, s.z + r.z * q, y, s.au, { life: k === 1 ? rr(0.45, 0.65) : rr(0.3, 0.5), rot: k === 1 ? lean(V, s.face[1].x * 0.7, 1, s.face[1].z * 0.7) : 0 }, R() < 0.3 ? 1 : 0); }); },
  [T.SWORD](V, s) { const k = KIND[s.au.id]; every(V, s, 0.045, () => { const y = s.y - s.h0 * rr(0.1, 1), x = rr(-0.5, 0.5) * s.w, r = V.basis[0]; if (k === 2) zap(V, s.x + r[0] * x, y, s.z + r[2] * x, s.au); else if (k === 0) flame(V, s.x + r[0] * x, y, s.z + r[2] * x, s.au, 1, { vy: 1.6 }); else if (R() < 0.3) pop(V, s.x + r[0] * x, y, s.z + r[2] * x, s.au); }); },
  motes(V, x, y, z, r, au, n) { const k = KIND[au.id]; for (let i = some(V, n * [0.28, 0.16, 0.13][k]); i--;) { const a = R() * TAU, d = Math.sqrt(R()) * r; if (k === 2) zap(V, x + Math.cos(a) * d, y + rr(0.2, 1.2), z + Math.sin(a) * d, au, { life: 0.11 }); else sprout(V, x + Math.cos(a) * d, z + Math.sin(a) * d, y, au, k ? { v: 7, life: 0.4 } : {}); } },
};

export const PETALS = {
  [T.SLASH](V, s) { const n = some(V, 10); for (let i = 0; i < n; i++) { const q = -1.6 + (i + R()) / n * 3.3, d = along(s, q), e = along(s, q + 1.5708), r = s.w * rr(0.72, 1), v = rr(2.4, 5.2); petal(V, s.x + d[0] * r, s.y + d[1] * r, s.z + d[2] * r, e[0] * v + d[0] * 1.3, e[1] * v + rr(0.2, 1.4), e[2] * v + d[2] * 1.3, s.au, { delay: when(s, q), drag: 2.4 }); } },
  [T.RING](V, s) { const r = s.to || s.w, n = Math.min(26, some(V, r * (r > 2.6 ? 3.6 : 3))); for (let i = 0; i < n; i++) { const a = (i + R()) / n * TAU, c = Math.cos(a), q = Math.sin(a), v = r * rr(1.3, 2.5); petal(V, s.x + c * r * 0.25, s.y + rr(0.1, 0.5), s.z + q * r * 0.25, c * v, rr(0.6, 2.4), q * v, s.au, { drag: 2.6, curl: 1.5, delay: R() * 0.05 }); } },
  [T.CIRCLE](V, s) { every(V, s, 0.09, () => { const a = R() * TAU, d = s.w * rr(0.5, 1); petal(V, s.x + Math.cos(a) * d, s.y + 0.1, s.z + Math.sin(a) * d, -Math.sin(a) * 1.4, rr(1.4, 2.6), Math.cos(a) * 1.4, s.au, { curl: 1.6, g: 0.5, drag: 0.6 }); }); },
  [T.CRACK](V, s) { for (let i = some(V, s.w * 4); i--;) { const a = R() * TAU, d = Math.sqrt(R()) * s.w * 1.2; petal(V, s.x + Math.cos(a) * d, s.y + rr(0.3, 1.3), s.z + Math.sin(a) * d, rr(-0.6, 0.6), 0.2, rr(-0.6, 0.6), s.au, { life: rr(1.8, 3.2), delay: R() * 0.15 }); } },
  [T.BEAM](V, s) { for (let i = some(V, s.w0 < 0.4 ? 3 : 4 + s.tall * 1.4); i--;) { const a = R() * TAU, r = s.w * rr(0.9, 1.7) + 0.3, v = r * 5; petal(V, s.x + Math.cos(a) * r, s.base + rr(0, 0.5), s.z + Math.sin(a) * r, -Math.sin(a) * v, rr(1.5, 2.6) + s.tall * 0.5, Math.cos(a) * v, s.au, { curl: 5, g: 1, drag: 0.7, delay: R() * 0.25 }); } },
  [T.STAR](V, s) { for (let i = some(V, 1.5 + s.w * 1.5); i--;) { const a = R() * TAU, v = rr(1.5, 3.4); petal(V, s.x, s.y, s.z, Math.cos(a) * v, rr(0.6, 2.8), Math.sin(a) * v, s.au); } },
  [T.BOLT](V, s) { if (s.face === 'axis') return; for (let i = some(V, 7); i--;) petal(V, s.x + rr(-0.5, 0.5), s.y + rr(-1, 1) * s.tall, s.z + rr(-0.5, 0.5), 0, -2, 0, s.au, { curl: 4 }); },
  [T.SWIRL](V, s) { let a = R() * TAU; const flat = s.face === 'flat', r = flat ? s.w * 0.8 : 1.1; every(V, s, flat ? 0.04 : 0.04, () => { a += 1.1; const v = flat ? 7 : 4; petal(V, s.x + Math.cos(a) * r, s.y + rr(0, 0.8), s.z + Math.sin(a) * r, -Math.sin(a) * v, rr(0.4, 1.6), Math.cos(a) * v, s.au, { curl: v / r, drag: 0.8 }); }); },
  [T.LANCE](V, s) { every(V, s, 0.05, () => petal(V, s.x + rr(-0.2, 0.2), s.y + rr(-0.6, 1.6), s.z + rr(-0.2, 0.2), rr(-1, 1), rr(0, 1), rr(-1, 1), s.au, { life: rr(0.6, 1.1) })); },
  [T.WAVE](V, s) { every(V, s, 0.03, () => { const q = rr(-0.8, 0.8) * s.w, [r, f] = s.face; petal(V, s.x + r.x * q, s.y + rr(-0.4, 0.4), s.z + r.z * q, f.x * rr(3, 8), rr(0.2, 1.4), f.z * rr(3, 8), s.au, { curl: rr(-2, 2) }); }); },
  [T.SWORD](V, s) { every(V, s, 0.035, () => { const x = rr(-0.6, 0.6) * s.w, r = V.basis[0]; petal(V, s.x + r[0] * x, s.y + s.h0 * rr(-1, 0.6), s.z + r[2] * x, rr(-1.2, 1.2), rr(-0.4, 1), rr(-1.2, 1.2), s.au, { curl: 1.5 }); }); },
  motes(V, x, y, z, r, au, n, up) { for (let i = some(V, n * 0.42); i--;) { const a = R() * TAU, d = r * rr(0.7, 1.3) + 0.25, v = d * 3.4; petal(V, x + Math.cos(a) * d, y + rr(0, 0.5), z + Math.sin(a) * d, -Math.sin(a) * v, up * rr(0.5, 1), Math.cos(a) * v, au, { curl: 3.4, g: 0.6, drag: 0.5 }); } },
  burst(V, x, y, z, au, n, v) { for (let i = some(V, n * 0.28); i--;) { const a = R() * TAU, q = v * rr(0.3, 0.9); petal(V, x, y, z, Math.cos(a) * q, rr(0.5, 1) * v * 0.6, Math.sin(a) * q, au, { drag: 2.6 }); } },
};
