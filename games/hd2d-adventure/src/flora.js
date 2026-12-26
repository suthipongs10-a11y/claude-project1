// Trees, bushes, flowers and the grass field.
import * as THREE from 'three';
import { X0, Z0, SX, SZ, TOWN, sdMoat, inTown, heightAt, gradAt, sample, world, sdRegion, sdIsland, waterAt, sdGorge } from './map.js';
import { material, withShadow, U } from './shading.js';
import { colliders, features, Builder, SOLID, mat } from './props.js';
import { rng, clamp, lerp, smooth, noise, fbm, TAU } from './util.js';

const LEAF_VERT = /* glsl */`
attribute vec3 aCorner; attribute vec4 aLook; attribute vec4 aTint;   // corner xy + roll-free size, look = shade, height, sway, colour mode
varying vec3 vW, vN, vT; varying vec2 vUv; varying vec4 vLook; varying float vDepth;
void main() {
  vec4 c = instanceMatrix * vec4(position, 1.); float s = length(instanceMatrix[1].xyz); vN = normalize(mat3(instanceMatrix) * normal);
  float ph = instanceMatrix[3].x * .7 + instanceMatrix[3].z * .9, w = aLook.z;
  vec3 slow = vec3(sin(uTime * 1.1 + ph), 0., cos(uTime * .9 + ph * 1.3)) * w * .10;
  // leaves flutter; a drawn plant leans as one piece from its foot, so its few pixels hold still
  c.xyz += aLook.w > .5 ? slow * max(aCorner.y, 0.) * 1.3 : slow + vec3(sin(uTime * 1.9 + ph + position.y * 1.2 + position.x * 1.6), sin(uTime * 1.5 + position.z * 1.6), cos(uTime * 1.7 + position.x * 1.2)) * w * .018;
  vec3 r = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), u = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
  c.xyz += (r * aCorner.x + u * aCorner.y) * s; vW = c.xyz; vUv = uv; vLook = aLook; vT = aTint.rgb;
  vec4 mv = viewMatrix * c; vDepth = -mv.z; gl_Position = projectionMatrix * mv;
}`;
const LEAF_FRAG = /* glsl */`
uniform sampler2D tLeaf; varying vec3 vW, vN, vT; varying vec2 vUv; varying vec4 vLook;
void main() {
  vec4 t = texture2D(tLeaf, vUv); if (t.a < .5) discard;
  #ifdef DEPTH_PASS
  gl_FragColor = vec4(1.);
  #else
  vec3 n = normalize(vN), V = normalize(cameraPosition - vW); float sh = shadowAt(vW, n) * cloudAt(vW.xz);
  if (vLook.w > .5) { // drawn plants take the light the characters take: no glare on white petals
    gl_FragColor = finish(pow(t.rgb, vec3(1.12)) * (uSunCol * .33 * mix(.10, 1., sh) + uSky * .50 + uBounce * .42 + min(glowAt(vW, vec3(0., 1., 0.)) * .4, vec3(.9))) * 1.06, vW); return; }
  float lum = mix(t.r, texture2D(tLeaf, vUv, 1.6).r, .65); vec3 c = vT * /* light and dark leaves are read from a softer copy: single bright texels would twinkle */ mix(vec3(.36, .46, .56), vec3(1.42, 1.32, .94), smoothstep(.30, 1.08, lum));
  if (uIce > .5) c = mix(c, vec3(.60, .68, .80), smoothstep(.42, .74, n.y * .55 + lum * .42 + (vLook.x - .9) * .4) * .92);   // snow lies on the boughs
  float wrap = sat(dot(n, uSun) * .62 + .38), back = pow(sat(dot(-V, uSun)), 3.) * .7;
  vec3 L = uSunCol * (wrap * (.62 + .38 * lum) + back) * mix(.10, 1., sh) + ambient(n) * (.62 + .5 * vLook.y);
  gl_FragColor = finish(c * L * vLook.x, vW);
  #endif
}`;
export const LEAF = { vert: LEAF_VERT, frag: LEAF_FRAG, side: THREE.DoubleSide };

const cellUV = (i, x, y) => [((i % 4) + clamp(x, 0.01, 0.99)) / 4, (Math.floor(i / 4) + clamp(y, 0.01, 0.99)) / 4];
export class Cards {
  constructor() { this.p = []; this.n = []; this.c = []; this.l = []; this.u = []; this.i = []; }
  quad(cell, P, N, C, L, flip) { const k = this.p.length / 3; for (let q = 0; q < 4; q++) { this.p.push(...P[q]); this.n.push(...N); this.c.push(...C[q], 0); this.l.push(...L); const x = q % 2, y = q >> 1; this.u.push(...cellUV(cell, flip ? 1 - x : x, y)); } this.i.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  /** billboard card centred at p */
  puff(cell, p, n, s, look, flip) { const h = s / 2; this.quad(cell, [p, p, p, p], n, [[-h, h], [h, h], [-h, -h], [h, -h]], look, flip); }
  geometry() { const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', this.p, 3], ['normal', this.n, 3], ['aCorner', this.c, 3], ['aLook', this.l, 4], ['uv', this.u, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); g.setIndex(this.i); return g; }
}
export const nrm = (x, y, z) => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
export function tube(b, pts, r0, r1, col, seg = 8) { // tapered, bent trunk
  for (let i = 0; i < pts.length - 1; i++) { const a = new THREE.Vector3(...pts[i]), c = new THREE.Vector3(...pts[i + 1]), d = c.clone().sub(a), L = d.length(), ra = lerp(r0, r1, i / (pts.length - 1)), rb = lerp(r0, r1, (i + 1) / (pts.length - 1)), g = new THREE.CylinderGeometry(rb, ra, L * 1.04, seg, 1, true), uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) { const u = uv.getX(k), v = uv.getY(k); uv.setXY(k, (v + i) * L * 0.5, u * 1.2); }
    b.add(g, new THREE.Matrix4().compose(a.add(c).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1)), col, 0); } }

export function broadleaf(seed) { // crown made of flattened clumps, like layered cloud shapes
  const r = rng(seed), b = new Builder(), c = new Cards(), h = r.range(2.0, 2.7), lean = r.range(-0.35, 0.35), top = [lean, h, r.range(-0.2, 0.2)], blobs = [[top[0], h + 1.55, top[2], 1.55, 1.0]];
  tube(b, [[0, -0.4, 0], [lean * 0.2, h * 0.45, 0], [lean * 0.8, h * 0.85, top[2]], [top[0], h + 0.8, top[2]]], 0.30, 0.15, '#b9aa98'); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + r(); b.box(mat(Math.cos(a) * 0.26, 0.02, Math.sin(a) * 0.26, 0, -a, -0.5), 0.55, 0.16, 0.14, '#a89885'); }
  const n = 5 + Math.floor(r() * 2); for (let i = 0; i < n; i++) { const a = i / n * TAU + r.range(-0.3, 0.3), d = r.range(1.05, 1.65), y = h + r.range(0.15, 1.05), e = [top[0] + Math.cos(a) * d, y, top[2] + Math.sin(a) * d]; tube(b, [[lean * 0.7, h * 0.72, top[2]], [e[0] * 0.55, y - 0.35, e[2] * 0.55], e], 0.11, 0.05, '#a89885', 6); blobs.push([...e, r.range(0.95, 1.30), r.range(0.62, 0.85)]); }
  const cy = h + 0.9; for (const [x, y, z, R, sq] of blobs) { const m = Math.round(24 * R * R); for (let i = 0; i < m; i++) { const v = 1 - 2 * (i + 0.5) / m, a = i * 2.39996 + r(), q = Math.sqrt(1 - v * v), k = R * (0.72 + 0.22 * r()), p = [x + Math.cos(a) * q * k, y + v * k * sq, z + Math.sin(a) * q * k], out = nrm(p[0] - top[0], (p[1] - cy) * 1.1 + 0.25, p[2] - top[2]);
      const nn = nrm(Math.cos(a) * q * 0.9 + out[0], v * 1.1 + out[1] + 0.15, Math.sin(a) * q * 0.9 + out[2]), depth = clamp(Math.hypot(p[0] - top[0], p[1] - cy, p[2] - top[2]) / 2.4); c.puff(r() < 0.5 ? 0 : 1, p, nn, r.range(0.85, 1.2), [lerp(0.55, 1.08, depth) * (0.80 + 0.24 * smooth(-0.8, 0.6, v)) * r.range(0.9, 1.08), clamp(v * 0.5 + 0.5), 0.6 + depth * 0.6, 0], r() < 0.5); } }
  return { wood: b.geometry(), leaf: c.geometry(), r: 4.2, trunk: 0.34 };
}
export function pine(seed) { // stacked skirts of drooping branches
  const r = rng(seed), b = new Builder(), c = new Cards(), H = r.range(6.2, 7.4); tube(b, [[0, -0.4, 0], [0.04, H * 0.5, 0], [0, H * 0.96, 0]], 0.25, 0.05, '#a3907e');
  const L = 14; for (let i = 0; i < L; i++) { const t = i / (L - 1), y = lerp(1.35, H - 0.30, t ** 0.90), R = lerp(2.05, 0.50, t ** 0.9) * (i % 2 ? 0.93 : 1.05), n = Math.round(lerp(10, 5, t)), dr = lerp(0.50, 0.95, t) * R; for (let k = 0; k < n; k++) { const a = (k + (i % 2) * 0.5) / n * TAU + r.range(-0.12, 0.12), ca = Math.cos(a), sa = Math.sin(a), w = R * lerp(0.62, 0.72, t) * r.range(0.92, 1.1), q = R * r.range(0.94, 1.08), yy = y + r.range(-0.08, 0.08), P = (s, o) => [ca * o * q - sa * s * w, yy + 0.42 * R * (1 - o) - dr * o * 0.55, sa * o * q + ca * s * w]; const N = nrm(ca, 0.75, sa), sh = r.range(0.82, 1.08) * lerp(0.80, 1.10, t);
      c.quad(r() < 0.5 ? 2 : 3, [P(-1, 0.02), P(1, 0.02), P(-1, 1), P(1, 1)], N, [[0, 0], [0, 0], [0, 0], [0, 0]], [sh, 0.35 + t * 0.5, 0.35 + t * 0.7, 0], false); } }
  for (let k = 0; k < 3; k++) { const a = k * 1.05; c.quad(2, [[-0.3 * Math.cos(a), H + 0.35, -0.3 * Math.sin(a)], [0.3 * Math.cos(a), H + 0.35, 0.3 * Math.sin(a)], [-0.42 * Math.cos(a), H - 0.7, -0.42 * Math.sin(a)], [0.42 * Math.cos(a), H - 0.7, 0.42 * Math.sin(a)]], [0, 1, 0], [[0, 0], [0, 0], [0, 0], [0, 0]], [1.12, 0.9, 1, 0], false); }
  return { wood: b.geometry(), leaf: c.geometry(), r: 4.8, trunk: 0.28 };
}
export function bush(seed) { const r = rng(seed), c = new Cards(), R = 0.62; for (let i = 0; i < 26; i++) { const v = 1 - (i + 0.5) / 26 * 1.15, a = i * 2.39996, q = Math.sqrt(Math.max(0, 1 - v * v)); c.puff(i % 2, [Math.cos(a) * q * R, 0.30 + v * R * 0.62, Math.sin(a) * q * R], nrm(Math.cos(a) * q, v + 0.4, Math.sin(a) * q), r.range(0.55, 0.78), [lerp(0.62, 1.05, clamp(v + 0.3)) * r.range(0.9, 1.1), clamp(v), 0.35, 0], i % 3 === 0); } return { leaf: c.geometry(), r: 1.2 }; }
export function crossed(cell, w, h, mode, n = 3, sway = 0.35) { const c = new Cards(); for (let k = 0; k < n; k++) { const a = k / n * Math.PI, x = Math.cos(a) * w / 2, z = Math.sin(a) * w / 2; c.quad(cell, [[-x, h, -z], [x, h, z], [-x, -0.02, -z], [x, -0.02, z]], [0, 1, 0], [[0, 0], [0, 0], [0, 0], [0, 0]], [1, 0.8, sway, mode], k % 2); } return { leaf: c.geometry(), r: Math.max(w, h) }; }
/** one upright card that always faces the lens: reads as a drawn plant from every angle */
export function board(cell, w, h, mode, sway = 0.35) { const c = new Cards(), p = [0, 0, 0]; c.quad(cell, [p, p, p, p], [0, 1, 0], [[-w / 2, h], [w / 2, h], [-w / 2, -0.05], [w / 2, -0.05]], [1, 0.8, sway, mode], false); return { leaf: c.geometry(), r: Math.max(w, h) }; }
export function pad() { const c = new Cards(); c.quad(12, [[-0.7, 0.03, -0.7], [0.7, 0.03, -0.7], [-0.7, 0.03, 0.7], [0.7, 0.03, 0.7]], [0, 1, 0], [[0, 0], [0, 0], [0, 0], [0, 0]], [1, 0.8, 0.12, 1]); return { leaf: c.geometry(), r: 1 }; }

/** instanced set that only uploads what the camera can see */
export class Culled {
  constructor(scene, geo, def, items, shared) {
    this.items = items; const m = this.mesh = new THREE.InstancedMesh(geo, undefined, items.length); m.frustumCulled = false; if (def === LEAF) geo.setAttribute('aTint', this.tint = new THREE.InstancedBufferAttribute(new Float32Array(items.length * 4), 4));
    if (shared[def.vert]) { m.material = shared[def.vert].material; m.userData.depthMat = shared[def.vert].userData.depthMat; } else shared[def.vert] = withShadow(m, def); this.last = -1; this.fill(null); scene.add(m); }
  fill(fr, eye, far = 1e9) {
    const a = this.mesh.instanceMatrix.array, s = culled.s; let n = 0, sig = 0; for (let i = 0; i < this.items.length; i++) { const t = this.items[i]; if (fr) { s.center.set(t.x, t.y + t.r * 0.5, t.z); s.radius = t.r; if (Math.hypot(t.x - eye.x, t.z - eye.z) > far + t.r || !fr.intersectsSphere(s)) continue; } a.set(t.m, n * 16); if (this.tint) this.tint.array.set(t.tint, n * 4); n++; sig = (sig * 31 + i + 1) | 0; }
    this.mesh.count = n; if (sig !== this.last) { this.last = sig; this.mesh.instanceMatrix.needsUpdate = true; if (this.tint) this.tint.needsUpdate = true; } } }
const culled = { s: new THREE.Sphere() };
export const treeSpots = [];

export function buildFlora(scene) {
  treeSpots.length = 0;
  const R = rng(2024), sets = [], shared = {}, kinds = {}, put = (k, x, z, s, tint, o = {}) => { const y = (o.y ?? heightAt(x, z)) - (o.sink ?? 0.05), a = o.a ?? R() * TAU, m = mat(x, y, z, o.rx ?? 0, a, o.rz ?? 0, o.even ? [s, s, s] : [s * R.range(0.94, 1.06), s, s * R.range(0.94, 1.06)]); (kinds[k] ||= []).push({ m: m.elements, x, y, z, r: 1, s, tint: [...tint, 0] }); };
  const col = (h, v = 0.12) => { const c = new THREE.Color(h), k = R.range(1 - v, 1 + v); return [c.r * k, c.g * k, c.b * k * R.range(0.9, 1.05)]; };
  const free = (x, z, r) => { const y = heightAt(x, z), [gx, gz] = gradAt(x, z, 0.6); if (y < 0.75 || Math.hypot(gx, gz) > 0.55 || sample(world.path, x, z) > 0.12 || waterAt(x, z) > -9) return false; for (const c of features.clear) if (Math.hypot(c[0] - x, c[1] - z) < c[2] + r) return false; for (const c of colliders) if (Math.hypot(c.x - x, c.z - z) < c.r + r) return false; for (const g of features.gems) if (Math.hypot(g[0] - x, g[1] - z) < 0.6 + r) return false; return true; };
  const roomy = (x, z, d) => treeSpots.every(t => Math.hypot(t.x - x, t.z - z) > d), pathNear = (x, z, r) => { for (let a = 0; a < 6; a++) if (sample(world.path, x + Math.cos(a * 1.047) * r, z + Math.sin(a * 1.047) * r) > 0.4) return true; return false; };
  const LEAFC = ['#50692a', '#5d732c', '#46622c', '#6b7a30'], PINEC = ['#2e5338', '#345c3a', '#274a35'], FALLC = ['#c8752a', '#d08d2e', '#b9602a'];
  const tree = (k, x, z, s, tint) => { const v = k === 'pine' ? R.pick(['pine0', 'pine1']) : R.pick(['leaf0', 'leaf1', 'leaf2']); put(v, x, z, s, tint); const y = heightAt(x, z), r = (k === 'pine' ? 0.30 : 0.36) * s; colliders.push({ x, z, r, base: y - 1, top: y + 3.4 * s, tree: true }); treeSpots.push({ x, z, y, s, pine: k === 'pine' }); };
  // composed spots first: they frame the reference views
  for (const [k, x, z, s, c] of [['leaf', -13, -15.5, 1.15], ['leaf', 16.5, -14.5, 1.25], ['leaf', -12.4, -2, 1.0], ['pine', 1.6, -26, 1.15], ['pine', 8.2, -21.2, 1.0], ['pine', 21, -25.5, 1.2], ['leaf', -6.6, -26.4, 1.1], ['leaf', -10.5, -24.8, 1.2, 1], ['pine', -14.5, -31, 1.1], ['leaf', -9.8, -33, 1.2], ['leaf', 6, -37.5, 1.1], ['leaf', -14, 19.4, 1.1], ['pine', -26.5, 19.4, 1.1], ['leaf', 25.6, -1, 1.15], ['leaf', 33.5, -15, 1.1, 1]]) if (free(x, z, 0.5)) tree(k, x, z, s, c ? col(R.pick(FALLC)) : k === 'pine' ? col(R.pick(PINEC)) : col(R.pick(LEAFC)));
  for (let i = 0; i < 5200; i++) {
    const x = R.range(-60, 60), z = R.range(-60, 56), y = heightAt(x, z), hi = y > 7, dens = hi ? 0.34 + 0.5 * smooth(-0.15, 0.4, fbm(x * 0.05, z * 0.05)) + (x < -6 ? 0.3 : 0) : y > 5.4 ? 0.25 : 0.07 + 0.42 * smooth(0.10, 0.45, fbm(x * 0.055 + 8, z * 0.055)); if (R() > dens * 0.55 || !free(x, z, 0.8) || pathNear(x, z, 1.5) || !roomy(x, z, hi ? 2.9 : 3.7) || sdIsland(x, z) > -2 || Math.hypot(x, z - 3) < 9) continue;
    const pn = noise(x * 0.045 + 3, z * 0.045 + 11) + (y > 11 ? 0.35 : 0) > 0.12, au = !pn && noise(x * 0.08 + 31, z * 0.08) > 0.38; tree(pn ? 'pine' : 'leaf', x, z, R.range(0.92, 1.35), col(R.pick(pn ? PINEC : au ? FALLC : LEAFC))); }
  for (let i = 0; i < 2600; i++) { const x = R.range(-60, 60), z = R.range(-60, 56); if (R() > 0.10 + 0.5 * smooth(0.1, 0.5, noise(x * 0.12, z * 0.12)) || !free(x, z, 0.35) || !roomy(x, z, 1.0)) continue; put('bush', x, z, R.range(0.6, 1.25), col(R.pick([...LEAFC, '#76853a']))); }
  // flowers: clumps with room around them, so each one reads as a plant. Their own dice, or everything placed after them would move
  const D = rng(77), beds = new Map(), bed = (k, x, z) => { const i = Math.round(x), j = Math.round(z); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const q of beds.get((i + a) * 999 + j + b) || []) if (Math.hypot(q[0] - x, q[1] - z) < 0.86) return; const c = i * 999 + j; (beds.get(c) || beds.set(c, []).get(c)).push([x, z]); put(k + (k !== 'red' && D() < 0.45 ? '2' : ''), x, z, D.range(0.92, 1.06), [1, 1, 1], { a: 0, even: true }); };
  for (let i = 0; i < 9000; i++) { const x = R.range(-60, 60), z = R.range(-58, 56), f = noise(x * 0.16 + 60, z * 0.16), y = heightAt(x, z); if (f < 0.26 || R() > 0.55 || !free(x, z, 0.1)) continue; const near = Math.hypot(x - 5.6, z + 28.4) < 3, k = near || noise(x * 0.06, z * 0.06 + 90) > 0.30 ? 'violet' : noise(x * 0.07 + 50, z * 0.07) > 0.22 ? 'yellow' : noise(x * 0.07, z * 0.07 + 30) > 0.34 ? 'red' : 'white'; R(); R(); R(); R(); if (near || D() < 0.62) bed(k, x, z); }
  for (let i = 0; i < 26; i++) { const a = R() * TAU, d = 0.9 + R() * 1.3; R(); R(); R(); R(); bed('violet', 5.6 + Math.cos(a) * d, -28.4 + Math.sin(a) * d); }
  for (let i = 0; i < 4200; i++) { const x = R.range(-60, 60), z = R.range(-60, 56); if (R() > 0.16 || !free(x, z, 0.15)) continue; const shade = treeSpots.some(t => Math.hypot(t.x - x, t.z - z) < 2.4); if (shade || R() < 0.22) put(shade && R() < 0.2 ? 'shroom' : 'fern', x, z, R.range(0.65, 1.15), col('#5f7a34')); }
  for (let i = 0; i < 9000; i++) { const x = R.range(5, 58), z = R.range(-46, 52), y = heightAt(x, z), w = waterAt(x, z), g = sdGorge(x, z); if (w > -9 && w - y < 0.55 && w - y > 0.02 && g < 1.2 && R() < 0.25 && z > 13) put('reed', x, z, R.range(0.8, 1.25), [1, 1, 1], { y }); else if (w > -9 && w - y > 0.5 && R() < 0.02 && (z > 14 && g < 0.2 && g > -1.6)) put('pad', x, z, R.range(0.6, 1.1), [1, 1, 1], { y: w }); }
  // ivy on cliff faces
  for (const r of features.runs) for (let i = 8; i < r.p.length - 8; i++) { const q = r.p[i]; if (R() > 0.10 * smooth(-0.1, 0.4, noise(q.x * 0.2, q.z * 0.2)) || q.bot < -2 || features.ladders.some(l => Math.hypot(l.x - q.x, l.z - q.z) < 1.3)) continue; const s = R.range(0.8, 1.4), h = R.range(0.9, Math.min(2.2, q.top - q.bot)), m = new THREE.Matrix4().makeBasis(new THREE.Vector3(-q.nz * s, 0, q.nx * s), new THREE.Vector3(q.nx * -0.22, h, q.nz * -0.22), new THREE.Vector3(q.nx, 0, q.nz)); m.setPosition(q.x + q.nx * 0.60, q.top + 0.10, q.z + q.nz * 0.60); (kinds.ivy ||= []).push({ m: m.elements, x: q.x, y: q.top - 1, z: q.z, r: 1.6, s: 1, tint: [...col('#4d6a2c'), 0] }); }
  // the west, after everything on the island, so that nothing there moves. Trees gather in groves away from the roads; the view of the wall stays open
  for (const [k, x, z, s, c] of [['leaf', -122.3, -51.6, 1.15, 1], ['leaf', -95.2, -52.6, 1.1], ['leaf', -137.5, -51.5, 1.2], ['leaf', -82.5, -51.5, 1.2, 1], ['pine', -140, -33, 1.0], ['pine', -80, -33.4, 1.0], ['leaf', -120.5, -5.4, 1.15], ['leaf', -100.6, 2.8, 1.2, 1], ['leaf', -72.4, 24.2, 1.1], ['leaf', -146.5, 23.5, 1.25, 1]]) if (free(x, z, 0.4)) tree(k, x, z, s, c ? col(R.pick(FALLC)) : k === 'pine' ? col(R.pick(PINEC)) : col(R.pick(LEAFC)));
  const W = TOWN, open = (x, z) => (Math.abs(x - W.x) < 24 && z > W.z && z < 0) || inTown(x, z);
  for (let i = 0; i < 4200; i++) { const x = R.range(-164, -60), z = R.range(-66, 54), y = heightAt(x, z), grove = smooth(0.02, 0.34, fbm(x * 0.05 + 21, z * 0.05 + 4)); if (R() > (y > 9 ? 0.5 : 0.03 + 0.42 * grove) || open(x, z) || (y > 9 && Math.abs(x - W.x) < 13) || !free(x, z, 0.8) || pathNear(x, z, 1.8) || !roomy(x, z, 3.4) || sdIsland(x, z) > -2.4 || sdMoat(x, z) < 1.4 || Math.hypot(x + 128, z + 3) < 9) continue; const pn = y > 9 || noise(x * 0.045 + 3, z * 0.045 + 11) > 0.22, au = !pn && noise(x * 0.08 + 31, z * 0.08) > 0.36; tree(pn ? 'pine' : 'leaf', x, z, R.range(0.92, 1.35), col(R.pick(pn ? PINEC : au ? FALLC : LEAFC))); }
  for (let i = 0; i < 2200; i++) { const x = R.range(-164, -60), z = R.range(-66, 54); if (R() > 0.06 + 0.5 * smooth(0.12, 0.5, noise(x * 0.12, z * 0.12)) || !free(x, z, 0.35) || !roomy(x, z, 1.0) || (inTown(x, z) && R() < 0.5)) continue; put('bush', x, z, R.range(0.6, 1.2), col(R.pick([...LEAFC, '#76853a']))); }
  for (let i = 0; i < 7000; i++) { const x = R.range(-164, -60), z = R.range(-56, 54), f = noise(x * 0.14 + 60, z * 0.14), city = inTown(x, z); if ((f < 0.24 && !city) || R() > (city ? 0.3 : 0.5) || !free(x, z, 0.1)) continue; bed(noise(x * 0.06, z * 0.06 + 90) > 0.24 ? 'violet' : noise(x * 0.07 + 50, z * 0.07) > 0.05 ? 'yellow' : noise(x * 0.07, z * 0.07 + 30) > 0.2 ? 'red' : 'white', x, z); }
  for (let i = 0; i < 2400; i++) { const x = R.range(-164, -60), z = R.range(-66, 54); if (R() > 0.2 || !free(x, z, 0.15) || !(treeSpots.some(t => Math.hypot(t.x - x, t.z - z) < 2.4) || R() < 0.15)) continue; put(R() < 0.12 ? 'shroom' : 'fern', x, z, R.range(0.65, 1.15), col('#5f7a34')); }
  for (let i = 0; i < 900; i++) { const x = R.range(-160, -70), z = W.z + 6.6 + R.range(-2, 2), w = waterAt(x, z); if (R() < 0.10 && w > -9 && w - heightAt(x, z) > 0.7 && noise(x * 0.2, z * 0.2) > 0) put('pad', x, z, R.range(0.6, 1.05), [1, 1, 1], { y: w }); }
  const ivy = () => { const c = new Cards(); c.quad(5, [[-0.6, 0, 0], [0.6, 0, 0], [-0.6, -1, 0], [0.6, -1, 0]], [0, 0.35, 1], [[0, 0], [0, 0], [0, 0], [0, 0]], [0.95, 0.4, 0.10, 0]); return { leaf: c.geometry(), r: 1.6 }; };
  const model = { leaf0: broadleaf(11), leaf1: broadleaf(27), leaf2: broadleaf(58), pine0: pine(5), pine1: pine(9), bush: bush(3), white: board(6, 1, 0.95, 1), white2: board(13, 1, 0.95, 1), violet: board(7, 1, 0.95, 1), violet2: board(14, 1, 0.95, 1), yellow: board(8, 1, 0.95, 1), yellow2: board(15, 1, 0.95, 1), red: board(11, 1, 0.95, 1), fern: crossed(4, 1.25, 0.72, 0), shroom: board(10, 0.44, 0.44, 1, 0), reed: board(9, 1.2, 1.35, 1), pad: pad(), ivy: ivy() };
  for (const k in kinds) { for (const t of kinds[k]) if (k !== 'ivy') t.r = model[k].r * t.s; if (model[k].wood) sets.push(new Culled(scene, model[k].wood, SOLID, kinds[k], shared)); sets.push(new Culled(scene, model[k].leaf, LEAF, kinds[k], shared)); }
  return { update: (fr, eye, far) => { for (const s of sets) s.fill(fr, eye, far); } };
}

// ---------------------------------------------------------------- grass
const BLADE_VERT = /* glsl */`
attribute vec4 aP, aS; varying vec3 vW, vC; varying float vDepth, vH, vTip; ` + /* glsl */`
void main() {
  float c = cos(aP.w), s = sin(aP.w); vec3 p = position; p.xz *= aS.y; p.y *= aS.x; p.xz = mat2(c, s, -s, c) * p.xz; float t = uv.y; vH = t; vTip = aS.z;
  vec3 w = aP.xyz + p; float g = texture2D(uNoise, w.xz * .018 - uTime * vec2(.035, .022)).a, g2 = sin(uTime * 2.6 + w.x * 1.7 + w.z * 1.3 + aP.w * 3.);
  float b = t * t * aS.x; w.xz += vec2(.80, .52) * ((g - .42) * 1.15 + g2 * .07) * b;
  vec2 d = w.xz - uPlayer.xz; float q = length(d) + .001, push = smoothstep(.85, .12, q) * smoothstep(1.3, .2, abs(w.y - uPlayer.y)); w.xz += d / q * push * .42 * t; w.y -= push * t * aS.x * .55;
  vW = w; vC = mix(vec3(.80, .78, .80), vec3(1.34, 1.08, .92), smoothstep(.30, .70, macro(aP.xz)));
  vec4 mv = viewMatrix * vec4(w, 1.); vDepth = -mv.z; gl_Position = projectionMatrix * mv;
}`;
const BLADE_FRAG = /* glsl */`
varying vec3 vW, vC; varying float vH, vTip;
void main() {
  // at the edge of a blade, multisampling reads vH a little outside 0..1; pow() of a negative number is not a number on real GPUs, and one such pixel blurs into a white blob
  float h = sat(vH); vec3 n = vec3(0., 1., 0.), V = normalize(cameraPosition - vW); float sh = shadowAt(vW, n) * cloudAt(vW.xz);
  vec3 c = mix(uBlade0, mix(uBlade1, uBlade2, sat(vTip)), pow(h, 1.15)) * vC;
  float back = pow(sat(dot(-V, uSun) + .25), 2.) * .8; float occ = mix(.58, 1.06, h);
  vec3 L = uSunCol * (sat(uSun.y) * .92 + back * h) * sh + ambient(n) * .95; gl_FragColor = finish(c * L * occ, vW);
}`;
export function buildGrass(scene, thin = 1) {
  const R = rng(77), V = [], T = [], I = []; const blades = 7;
  for (let k = 0; k < blades; k++) { const a = k / blades * TAU + R() * 0.7, r = 0.03 + R() * 0.11, h = 0.62 + R() * 0.42, lean = 0.10 + R() * 0.24, w = 0.030 + R() * 0.012, cx = Math.cos(a), sx = Math.sin(a), fa = a + 1.2 + R() * 0.8, fx = Math.cos(fa) * w, fz = Math.sin(fa) * w, q = V.length / 3; const P = (t, s) => { V.push(cx * (r + lean * t * t) + fx * s, h * t - 0.03, sx * (r + lean * t * t) + fz * s); T.push(0, t); }; P(0, -1); P(0, 1); P(0.55, -0.72); P(0.55, 0.72); P(1, 0); I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2, q + 2, q + 3, q + 4); }
  const pos = new THREE.Float32BufferAttribute(V, 3), uv = new THREE.Float32BufferAttribute(T, 2), mt = material({ vert: BLADE_VERT, frag: BLADE_FRAG, side: THREE.DoubleSide }), chunks = [], C = 8, st = 0.27;
  const blocked = new Map(); for (const c of colliders) { if (c.thin || c.tree) continue; const k = Math.floor(c.x / 4) + ',' + Math.floor(c.z / 4); (blocked.get(k) || blocked.set(k, []).get(k)).push(c); }
  const hit = (x, z) => { const i = Math.floor(x / 4), j = Math.floor(z / 4); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const c of blocked.get((i + a) + ',' + (j + b)) || []) if (Math.hypot(c.x - x, c.z - z) < c.r * 0.82 && (!c.box || c.x > -58 || (Math.abs((x - c.x) * c.ux + (z - c.z) * c.uz) < c.hx + 0.12 && Math.abs(-(x - c.x) * c.uz + (z - c.z) * c.ux) < c.hz + 0.12))) return true; return false; };
  for (let cj = 0; cj < SZ / C; cj++) for (let ci = 0; ci < SX / C; ci++) {
    const P = [], S = []; let y0 = 1e9, y1 = -1e9; const x0 = ci * C + X0, z0 = cj * C + Z0;
    for (let j = 0; j < C / st; j++) for (let i = 0; i < C / st; i++) {
      const x = x0 + (i + R()) * st, z = z0 + (j + R()) * st; if (thin < 1 && R() > thin * smooth(-0.35, 0.35, noise(x * 0.09 + 40, z * 0.09))) continue; const y = heightAt(x, z); if (y < 0.55) continue; const pa = sample(world.path, x, z); if (pa > 0.30 + R() * 0.28 || sample(world.rock, x, z) > 0.3 || waterAt(x, z) > -9 || hit(x, z)) continue;
      const tall = smooth(0.10, 0.42, noise(x * 0.17 + 5, z * 0.17) + noise(x * 0.6, z * 0.6) * 0.35 + (sample(world.path, x + 1, z) + sample(world.path, x - 1, z) > 0.8 ? -0.35 : 0)), cl = features.clear.some(c => Math.hypot(c[0] - x, c[1] - z) < c[2] * 0.7); if (cl && R() < 0.6) continue;
      const big = !cl && tall > 0.45 && R() < 0.45 + tall * 0.4; const h = big ? R.range(0.55, 0.95) * (0.7 + tall * 0.45) : R.range(0.16, 0.32); P.push([x, y, z, R() * TAU, h, big ? R.range(1.0, 1.35) : R.range(1.1, 1.6), clamp((big ? 0.55 : 0.18) + R() * 0.45)]); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    if (!P.length) continue; for (let i = P.length - 1; i > 0; i--) { const k = Math.floor(R() * (i + 1)); [P[i], P[k]] = [P[k], P[i]]; }
    const a = new Float32Array(P.length * 4), s = new Float32Array(P.length * 4); P.forEach((p, i) => { a.set(p.slice(0, 4), i * 4); s.set([p[4], p[5], p[6], 0], i * 4); });
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', pos); g.setAttribute('uv', uv); g.setIndex(I); g.setAttribute('aP', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('aS', new THREE.InstancedBufferAttribute(s, 4)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(x0 + C / 2, (y0 + y1) / 2 + 0.3, z0 + C / 2), Math.hypot(C * 0.72, (y1 - y0) / 2 + 0.8)); const m = new THREE.Mesh(g, mt); m.layers.set(0); scene.add(m); chunks.push({ m, g, n: P.length, x: x0 + C / 2, z: z0 + C / 2 });
  }
  return { update(p, dens, reach) { for (const c of chunks) { const d = Math.hypot(c.x - p.x, c.z - p.z), k = dens * smooth(reach, reach * 0.45, d); c.m.visible = k > 0.02; c.g.instanceCount = Math.floor(c.n * k); } }, chunks };
}
