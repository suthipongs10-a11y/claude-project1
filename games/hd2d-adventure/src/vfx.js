// Everything that glows: slash arcs, rings, magic circles, beams, lightning, sparks, and the
// real lights they throw on the ground. Two draw calls for the lot.
import * as THREE from 'three';
import { material, ADD_BLEND, U } from './shading.js';
import { clamp, lerp, TAU } from './util.js';
import { groundAt } from './player.js';

export const AURA = {
  fire: { id: 'fire', name: 'เพลิง', c: [2.8, 0.36, 0.03], hot: [2.7, 1.15, 0.24], css: '#ff8b3d' },
  frost: { id: 'frost', name: 'วารี', c: [0.06, 0.92, 2.9], hot: [0.75, 2.0, 2.8], css: '#5fcbff' },
  storm: { id: 'storm', name: 'อัสนี', c: [1.15, 0.20, 3.0], hot: [1.9, 1.2, 3.0], css: '#b78cff' },
  foe: { id: 'foe', c: [2.6, 0.10, 0.30], hot: [2.6, 1.0, 0.9], css: '#ff4a63' },
  gold: { id: 'gold', c: [2.5, 1.45, 0.28], hot: [2.7, 2.3, 1.3], css: '#ffd76a' },
  heal: { id: 'heal', c: [0.35, 2.3, 0.75], hot: [1.4, 2.7, 1.6], css: '#7dffa8' },
};
export const T = { SLASH: 0, RING: 1, CIRCLE: 2, CRACK: 3, WARN: 4, WAVE: 5, BEAM: 6, LANCE: 7, BOLT: 8, ORB: 9, STAR: 10, SWORD: 11, SWIRL: 12 };

/** Three ways to draw the same strikes. s = size and a = strength per shape (missing = `size` / `str`).
 *  fill, hot, cover: body colour, white core, how much of the scene is held back. thin: thickness of blade arcs.
 *  flat: blade arcs lie on the ground under the fighters. pixel: solid dithered pixels instead of soft light. */
export const LOOKS = [
  { id: 'line', name: 'เส้นคม', size: 0.72, str: 0.9, fill: 0.42, hot: 1.15, cover: 0.55, thin: 0.26, sparks: 0.45, spark: 0.8, light: 0.24, flame: 0.70, clear: 0.95, s: { [T.CIRCLE]: 0.58, [T.RING]: 0.68, [T.BEAM]: 0.40, [T.STAR]: 0.62, [T.SWORD]: 0.55, [T.CRACK]: 0.6, [T.SLASH]: 0.86, [T.WARN]: 1, [T.ORB]: 0.9 }, a: { [T.CIRCLE]: 0.55, [T.BEAM]: 0.42, [T.CRACK]: 0.35, [T.SLASH]: 2.1, [T.RING]: 0.75, [T.WARN]: 1.2, [T.SWIRL]: 0.35, [T.STAR]: 0.8 } },
  { id: 'ground', name: 'แสงใต้เท้า', size: 0.66, str: 0.75, fill: 0.95, hot: 0.40, cover: 0.65, thin: 0.75, flat: true, sparks: 0.22, spark: 0.75, light: 0.5, flame: 0.45, clear: 1, s: { [T.CIRCLE]: 0.66, [T.RING]: 0.74, [T.BEAM]: 0.28, [T.STAR]: 0.36, [T.SWORD]: 0.5, [T.SLASH]: 0.92, [T.CRACK]: 0.75, [T.WARN]: 1, [T.ORB]: 0.9 }, a: { [T.BEAM]: 0.18, [T.STAR]: 0.45, [T.BOLT]: 0.4, [T.SLASH]: 1.15, [T.CIRCLE]: 0.5, [T.CRACK]: 0.45, [T.RING]: 0.65, [T.WARN]: 0.75, [T.SWIRL]: 0.45 } },
  { id: 'pixel', name: 'ประกายพิกเซล', size: 0.70, str: 1, fill: 0.9, hot: 1, cover: 1, thin: 0.62, pixel: 1, sparks: 1.15, spark: 1.25, light: 0.22, flame: 0.60, clear: 0.95, s: { [T.CIRCLE]: 0.5, [T.RING]: 0.66, [T.BEAM]: 0.36, [T.STAR]: 0.55, [T.SWORD]: 0.5, [T.CRACK]: 0.55, [T.SLASH]: 0.84, [T.WARN]: 1, [T.ORB]: 0.9 }, a: { [T.CIRCLE]: 0.7, [T.BEAM]: 0.55, [T.CRACK]: 0.6, [T.SWIRL]: 0.5, [T.WARN]: 0.7 } },
];

const SV = /* glsl */`
attribute vec3 iR, iU, iP; attribute vec4 iC, iD, iQ; varying vec2 vQ; varying vec4 vC, vD, vK; varying vec3 vW; varying float vDepth;
void main() {
  vQ = position.xy; vC = iC; vD = iD; vK = iQ; vW = iP + iR * position.x + iU * position.y; vec4 mv = viewMatrix * vec4(vW, 1.); vDepth = -mv.z; gl_Position = projectionMatrix * mv;
  vec4 b = projectionMatrix * vec4(mv.xyz + vec3(0., 0., iD.w), 1.); gl_Position.z = b.z / b.w * gl_Position.w;   // drawn slightly in front of the ground it lies on
}`;
const SF = /* glsl */`
varying vec2 vQ; varying vec4 vC, vD, vK; varying vec3 vW; uniform vec4 uLook; uniform float uPix;
float b2(vec2 c) { c = mod(c, 2.); return (c.x * 2. + c.y * 3. - c.x * c.y * 4.) * .25; }
float bayer(vec2 c) { return b2(c) * .25 + b2(floor(c * .5)) + .03; }
float h1(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float line(float d, float w) { return smoothstep(w, w * .35, abs(d)); }
float seg(vec2 p, vec2 a, vec2 b, float w) { vec2 e = b - a, q = p - a; return smoothstep(w, w * .35, length(q - e * sat(dot(q, e) / dot(e, e)))); }
float tri(vec2 p, float a, float r, float w) { float k = 0.; for (int i = 0; i < 3; i++) { float u = a + float(i) * 2.0944, v = u + 2.0944; k = max(k, seg(p, vec2(cos(u), sin(u)) * r, vec2(cos(v), sin(v)) * r, w)); } return k; }
void main() {
  float ty = vK.x, t = vK.y, sd = vK.z, R = vK.w; vec2 p = (floor(vQ * R) + .5) / R; float r = length(p), a = atan(p.x, p.y), k = 0., hot = 0.;
  if (ty < .5) { // slash: the head runs ahead, the tail burns away
    float span = 1.95, head = mix(-span, span * 1.15, 1. - pow(1. - sat(t * 2.1), 2.4)), tail = mix(2.6, 1.5, t), u = (head - a) / tail; if (u < 0. || u > 1. || a < -span) discard;
    float th = uLook.w * .60 * smoothstep(0., .30, u) * pow(1. - u, .75) + .025, band = smoothstep(1. - th, 1. - th * .35, r) * smoothstep(1., .975, r); float n = texture2D(uNoise, vec2(a * .16 + sd, r * .85)).g * .6 + texture2D(uNoise, vec2(a * .05 + sd, r * 2.2)).b * .4;
    float burn = smoothstep(.0, .25, n + .55 - u * .5 - t * .95); k = band * burn * (1. - u * .55) * (1. - t * t); hot = step(r, 1.) * smoothstep(.84, .97, r) * (1. - u) * (1. - u) * burn * (1. - t) * .8 + smoothstep(.16, 0., u) * band * (1. - t) * .6;
  } else if (ty < 1.5) { // shock ring
    float w = mix(.34, .05, t), n = texture2D(uNoise, vec2(a * .32 + sd, t * .4)).g; k = smoothstep(1. - w, 1. - w * .15, r) * smoothstep(1., .985, r) * (.45 + n) * (1. - t); hot = smoothstep(1. - w * .4, .99, r) * step(r, 1.) * (1. - t) * .9; k += step(r, 1.) * pow(1. - t, 4.) * .35 * r;
  } else if (ty < 2.5) { // magic circle, drawn in by a sweeping hand
    float in0 = smoothstep(0., .22, t), out0 = smoothstep(1., .82, t), rot = uTime * .5 + sd, w = .016; float open = step(fract((a + 3.14159) / 6.28318 + sd), in0 * 1.02);
    k = max(max(line(r - .97, w), line(r - .90, w * .7)), max(line(r - .62, w), line(r - .30, w))); k = max(k, max(tri(p, rot, .62, w), tri(p, rot + 1.0472, .62, w))); k = max(k, tri(p, -rot * 1.6, .30, w));
    float sec = (a / 6.28318 + .5 + rot * .05) * 22., id = floor(sec); vec2 g = vec2(fract(sec), (r - .67) / .18); if (g.y > 0. && g.y < 1. && g.x > .18 && g.x < .82) { vec2 c = floor(vec2((g.x - .18) / .64 * 3., g.y * 5.)); if (h1(id * 7.3 + c.y * 3.1 + abs(c.x - 1.) * 5.7 + sd) > .48) k = max(k, .9); }
    k *= open * out0; hot = k * .35 * (.6 + .4 * sin(uTime * 9. + r * 14.)); k += step(r, .97) * (.07 + .16 * smoothstep(.5, .97, r)) * in0 * out0;
  } else if (ty < 3.5) { // glowing cracks
    float n = texture2D(uNoise, p * .19 + sd).b - texture2D(uNoise, p * .19 + sd + .37).b, m = texture2D(uNoise, p * .34 + sd).g - .5; k = (smoothstep(.055, .0, abs(n)) + smoothstep(.03, 0., abs(m)) * .7) * smoothstep(1., .25, r) * (1. - t); hot = k * smoothstep(.55, 0., r) * (1. - t); k += exp(-r * r * 5.) * pow(1. - t, 3.) * .8;
  } else if (ty < 4.5) { // danger zone that fills up
    k = line(r - .97, .03) * 1.4 + step(r, .97) * (.05 + .17 * step(r, t)) + line(r - t * .97, .035) * 1.1; k *= .75 + .25 * sin(uTime * 22.); hot = line(r - .97, .015) * .5;
  } else if (ty < 5.5) { // flying crescent, p.y points forward
    float o = length(p) - .96, i = length(p + vec2(0., .46)) - 1.02, m = smoothstep(0., -.05, o) * smoothstep(-.02, .10, i); float n = texture2D(uNoise, vec2(p.x * .5 + sd, p.y * .25 + uTime * 1.6)).g; k = m * (.55 + .8 * n); hot = m * smoothstep(-.17, -.02, o) * 1.1; float w = smoothstep(.95, .2, abs(p.x)) * smoothstep(-1., .4, p.y) * step(i, .02); k += w * smoothstep(.52, .75, n) * .55; k *= smoothstep(0., .08, t) * smoothstep(1., .75, t); hot *= smoothstep(1., .75, t);
  } else if (ty < 6.5) { // pillar of light
    float x = abs(p.x), y = p.y * .5 + .5, op = smoothstep(0., .12, t) * pow(1. - t, .8), w = .62 * op + .02, n = texture2D(uNoise, vec2(p.x * .22 + sd, y * .35 - uTime * .9)).g; k = (smoothstep(w, w * .2, x) * .55 + smoothstep(w * 1.5, 0., x) * .3 * n + step(.60, n) * smoothstep(1., .2, x) * .5) * smoothstep(1., .35, y) * op; hot = smoothstep(w * .42, 0., x) * smoothstep(.95, .2, y) * op;
  } else if (ty < 7.5) { // lance: point down, streaks above
    float y = p.y, x = abs(p.x), w = y < -.55 ? (y + 1.) / .45 * .30 : mix(.30, .10, (y + .55) / 1.55), m = smoothstep(w, w * .55, x); float g = seg(vec2(x, y), vec2(0., -.16), vec2(.62, -.02), .07); k = max(m, g) * smoothstep(1., -.1, y) + smoothstep(.9, 0., x) * .22 * smoothstep(1., -.3, y); hot = smoothstep(w * .5, 0., x) * smoothstep(.7, -.4, y); k *= 1. - t * t; hot *= 1. - t;
  } else if (ty < 8.5) { // lightning
    float y = p.y * .5 + .5, f = floor(uTime * 26.) + sd * 9., o = (texture2D(uNoise, vec2(y * .85 + f * .137, f * .31)).b - .5) * 1.5 * smoothstep(0., .18, y) + (texture2D(uNoise, vec2(y * 3.1 + f * .37, f * .17)).a - .5) * .5 * smoothstep(0., .1, y), d = abs(p.x - o), e = abs(p.x - o * -.7 - (y - .5) * .5); k = smoothstep(.30, .02, d) * .75 + smoothstep(.10, .02, e) * .5 * step(.35, y) * step(y, .85); hot = smoothstep(.085, .0, d) * 1.6; k *= pow(1. - t, .6); hot *= 1. - t;
  } else if (ty < 9.5) { // orb
    k = pow(sat(1. - r), 2.2) * 1.1 + smoothstep(.42, .30, r) * .8; hot = smoothstep(.34, .12, r) * 1.1; float q = abs(sin(a * 2. + uTime * 3. + sd)); k += pow(q, 14.) * sat(1. - r) * .5; k *= 1. - t * t;
  } else if (ty < 10.5) { // hit star
    float s = sin(sd * 40.), c = cos(sd * 40.); vec2 q = mat2(c, s, -s, c) * p; float g = max(smoothstep(.13 * (1. - abs(q.x)), 0., abs(q.y)) * step(abs(q.x), 1.), smoothstep(.09 * (1. - abs(q.y) * 1.4), 0., abs(q.x)) * step(abs(q.y), .72)); k = g + exp(-r * r * 11.) * .6; hot = smoothstep(.5, 1., g) * .7 + exp(-r * r * 40.); float f = 1. - t; k *= f * f; hot *= f * f;
  } else if (ty < 11.5) { // colossal sword, point down
    float x = abs(p.x), y = p.y, blade = y < -.80 ? (y + 1.) / .2 * .36 : .36, m = step(x, blade) * step(-1., y) * step(y, .38), g = step(x, .92 - (y - .38) * 1.5) * step(.38, y) * step(y, .47), h = step(x, .10) * step(.47, y) * step(y, .82), o = step(length(vec2(x, (y - .89) * 3.4)), .24); float edge = smoothstep(blade * .55, blade, x) * m, rune = step(.45, h1(floor(y * 26.) + floor(x * 14.) * 7.)) * step(x, .13) * m;
    k = m * .55 + edge * .9 + (g + h + o) * 1.1 + rune * .9; hot = edge * .8 + rune * .5 + g * .5; float n = texture2D(uNoise, vec2(p.x * .3 + sd, y * .4 + uTime)).g, gone = smoothstep(.62, 1., t); if (n < gone * 1.05) discard; k *= 1. - gone * .6;
  } else { // swirl gathering inwards
    float s = a + log(r + .04) * 2.6 + uTime * 9.; k = pow(.5 + .5 * sin(s * 3.), 5.) * smoothstep(1., .6, r) * smoothstep(.05, .35, r) * sin(3.14159 * t); hot = k * .5 * smoothstep(.6, .1, r); }
  k *= vC.a; hot *= vC.a; if (k + hot < .012) discard;
  if (uPix > .5) { // solid pixels in three tones; weak light breaks up into a dither instead of a haze
    float e = k * .75 + hot * .9, d = bayer(floor(vQ * R)); if (e < .15 + d * .60) discard; vec3 c = e > .95 ? vD.rgb * .85 : e > .50 ? mix(vC.rgb, vD.rgb, .35) * .8 : vC.rgb * .52; gl_FragColor = vec4(c * .95, .95); return; }
  k *= uLook.x; hot *= uLook.y; float hold = sat(k * .9 + hot) * uLook.z; gl_FragColor = vec4(vC.rgb * k * .52 + vD.rgb * hot * .60, hold * mix(1., .6, uNight));
}`;
const PV = /* glsl */`
attribute vec4 aA, aB; attribute vec4 aV; varying vec3 vC; varying vec2 vQ; varying vec3 vW; varying float vDepth;
void main() { vC = aB.rgb; vQ = position.xy; vW = aA.xyz; vec4 mv = viewMatrix * vec4(vW, 1.); vec2 d = (viewMatrix * vec4(aV.xyz, 0.)).xy; float l = length(d); vec2 u = l > .02 ? d / l : vec2(0., 1.); vec2 p = position.xy * aA.w; mv.xy += u * p.y * (1. + min(l * aV.w, 9.)) + vec2(u.y, -u.x) * p.x; vDepth = -mv.z; mv.z += .22; gl_Position = projectionMatrix * mv; }`;
const PF = /* glsl */`varying vec3 vC; varying vec2 vQ; varying vec3 vW; void main() { vec2 q = abs(floor(vQ * 4.) + .5) / 4.; float r = max(q.x + q.y * .55, q.y); if (r > 1.05) discard; gl_FragColor = vec4(vC * (r < .5 ? 1.5 : .6), r < .5 ? .8 : .5); }`;

const X = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(), R = Math.random;
const instanced = (n, names) => { const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(2, 2); g.setAttribute('position', q.attributes.position); g.setIndex(q.index); const a = {}; for (const [k, s] of Object.entries(names)) { a[k] = new THREE.InstancedBufferAttribute(new Float32Array(n * s), s); a[k].setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a[k]); } g.instanceCount = 0; return [g, a]; };

export class Vfx {
  constructor(scene, { sparks = 1300, shapes = 180 } = {}) {
    [this.sg, this.sa] = instanced(shapes, { iR: 3, iU: 3, iP: 3, iC: 4, iD: 4, iQ: 4 }); [this.pg, this.pa] = instanced(sparks, { aA: 4, aB: 4, aV: 4 }); this.maxS = shapes; this.maxP = sparks;
    this.uLook = { value: new THREE.Vector4(1, 1, 1, 1) }; this.uPix = { value: 0 }; this.setLook(0);
    const m = new THREE.Mesh(this.sg, material({ vert: SV, frag: SF, uniforms: { uLook: this.uLook, uPix: this.uPix }, side: THREE.DoubleSide, ...ADD_BLEND })), p = new THREE.Mesh(this.pg, material({ vert: PV, frag: PF, side: THREE.DoubleSide, ...ADD_BLEND })); m.frustumCulled = p.frustumCulled = false; m.renderOrder = 9; p.renderOrder = 10; scene.add(m, p);
    this.shapes = []; this.lights = []; this.P = new Float32Array(sparks * 14); this.pn = 0; this.head = 0; this.later = []; this.flash = 0; this.flashCol = [1, 1, 1]; this.gain = 1; }
  setLook(i) { const L = this.look = LOOKS[i]; this.uLook.value.set(L.fill, L.hot, L.cover, L.thin); this.uPix.value = L.pixel || 0; }
  // ---- primitives
  /** o: type, x,y,z, w,h (half sizes), face 'cam' | 'up' (stands, turns to camera) | 'flat' | [right, up], aura or c + c2, life, grow, a (strength), follow */
  shape(o) { if (this.shapes.length >= this.maxS) this.shapes.shift(); const au = o.aura || AURA.gold, s = { t: 0, life: 0.4, w: 1, h: 0, face: 'cam', c: au.c, c2: au.hot, a: 1, grow: 0, seed: R(), bias: 0.35, spin: 0, ...o }; s.h ||= s.w; const L = this.look, k = L.s[s.type] ?? L.size; s.a *= this.gain * (L.a[s.type] ?? L.str); s.off = s.face === 'up' ? -s.h * (1 - k) : 0; s.w *= k; if (s.face !== 'axis') s.h *= k; if (s.to) s.to *= k; s.w0 = s.w; s.h0 = s.h; this.shapes.push(s); return s; }
  light(x, y, z, r, c, k = 1, life = 0.3, follow) { const l = { x, y, z, r, c, k: life > 1e6 ? k : k * this.gain * this.look.light, life, t: 0, follow }; this.lights.push(l); return l; }
  spark(x, y, z, vx, vy, vz, c, size = 0.05, life = 0.5, { g = 0, drag = 2.5, k = 1 } = {}) { const f = this.look.sparks; if (f < 1 && R() > f) return; size *= this.look.spark; const i = this.head * 14, P = this.P; this.head = (this.head + 1) % this.maxP; this.pn = Math.min(this.maxP, this.pn + 1); P[i] = x; P[i + 1] = y; P[i + 2] = z; P[i + 3] = vx; P[i + 4] = vy; P[i + 5] = vz; P[i + 6] = c[0] * k; P[i + 7] = c[1] * k; P[i + 8] = c[2] * k; P[i + 9] = size; P[i + 10] = P[i + 11] = life; P[i + 12] = g; P[i + 13] = drag; }
  after(s, fn) { const g = this.gain; this.later.push([s, () => { this.gain = g; fn(); this.gain = 1; }]); }
  // ---- phrases
  burst(x, y, z, au, n = 14, v = 6, o = {}) { for (let i = 0; i < n; i++) { const a = R() * TAU, b = (R() - 0.3) * 1.5, s = v * (0.35 + R() * 0.8), h = Math.cos(b) * s; this.spark(x, y, z, Math.cos(a) * h, Math.sin(b) * s + 1.2, Math.sin(a) * h, R() < 0.3 ? au.hot : au.c, 0.035 + R() * 0.035, 0.25 + R() * 0.4, { g: 9, drag: 2.2, ...o }); } }
  motes(x, y, z, r, au, n = 6, up = 2.2) { for (let i = 0; i < n; i++) { const a = R() * TAU, d = Math.sqrt(R()) * r; this.spark(x + Math.cos(a) * d, y + R() * 0.4, z + Math.sin(a) * d, (R() - 0.5) * 0.6, up * (0.5 + R()), (R() - 0.5) * 0.6, au.c, 0.03 + R() * 0.035, 0.6 + R() * 0.7, { drag: 0.5 }); } }
  slash(x, y, z, h, au, { tilt = 0, r = 2.1, flip = false, life = 0.3, a = 1.25, lift = 0 } = {}) { if (this.look.flat) { tilt = 0; y = groundAt(x, z, y).h + 0.12; life *= 1.15; } const s = flip ? -1 : 1, f = new THREE.Vector3(Math.sin(h), lift, Math.cos(h)).normalize(), side = new THREE.Vector3(Math.cos(h), 0, -Math.sin(h)).multiplyScalar(s * Math.cos(tilt)).addScaledVector(Y, Math.sin(tilt)); this.shape({ type: T.SLASH, x, y, z, w: r, face: [side, f], aura: au, life, a, grow: 0.12, bias: 0.5 }); this.light(x + f.x, y + 0.3, z + f.z, 4.6, au.c, 0.9, 0.22);
    for (let i = 0; i < 9; i++) { const q = (R() - 0.5) * 2.4, dx = f.x * Math.cos(q) - side.x * Math.sin(q), dz = f.z * Math.cos(q) - side.z * Math.sin(q); this.spark(x + dx * r * 0.85, y + (R() - 0.4) * 0.5 - side.y * Math.sin(q) * r * 0.8, z + dz * r * 0.85, dx * 3 + (R() - 0.5) * 2, R() * 2.4, dz * 3 + (R() - 0.5) * 2, au.c, 0.04, 0.3 + R() * 0.25, { g: 3 }); } }
  ring(x, y, z, r, au, life = 0.5, a = 1.2) { this.shape({ type: T.RING, x, y: y + 0.08, z, w: r * 0.2, face: 'flat', aura: au, life, a, to: r, bias: 0.7 }); }
  circle(x, y, z, r, au, life = 1.4, a = 1) { return this.shape({ type: T.CIRCLE, x, y: y + 0.06, z, w: r, face: 'flat', aura: au, life, a, bias: 0.6 }); }
  crack(x, y, z, r, au, life = 1.2, a = 1.3) { this.shape({ type: T.CRACK, x, y: y + 0.05, z, w: r, face: 'flat', aura: au, life, a, bias: 0.6 }); }
  warn(x, y, z, r, life) { return this.shape({ type: T.WARN, x, y: y + 0.07, z, w: r, face: 'flat', aura: AURA.foe, life, a: 0.75, bias: 0.7 }); }
  beam(x, y, z, w, h, au, life = 0.6, a = 1.2) { this.shape({ type: T.BEAM, x, y: y + h - 0.1, z, w, h, face: 'up', aura: au, life, a }); }
  star(x, y, z, r, au, life = 0.18, a = 1.4) { this.shape({ type: T.STAR, x, y, z, w: r, aura: au, life, a, bias: 0.8 }); }
  bolt(x, y, z, h, au, life = 0.24, w = 0.9) { this.shape({ type: T.BOLT, x, y: y + h / 2, z, w, h: h / 2, face: 'up', aura: au, life, a: 1.6 }); }
  arc(a, b, au, life = 0.2) { const d = X.set(b.x - a.x, b.y - a.y, b.z - a.z), l = d.length() || 1; this.shape({ type: T.BOLT, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2, w: 0.45, h: l / 2, face: 'axis', axis: d.clone().divideScalar(l), aura: au, life, a: 1.5, bias: 0.8 }); }
  hit(x, y, z, au, big = 0) { this.star(x, y, z, 0.85 + big * 0.6, au, 0.17 + big * 0.06, 1.1); this.burst(x, y, z, au, 7 + big * 14, 5 + big * 4); this.light(x, y, z, 2.6 + big * 2.2, au.c, 0.5 + big * 0.6, 0.16 + big * 0.12); }
  blast(x, y, z, r, au, k = 1) { this.ring(x, y, z, r, au, 0.45 + r * 0.03, 1.3); this.crack(x, y, z, r * 0.8, au, 1.3); this.beam(x, y, z, r * 0.32, r * 0.75, au, 0.45, 1.2 * k); this.star(x, y + 0.6, z, r * 0.6, au, 0.22, 1.4); this.burst(x, y + 0.3, z, au, 18 + r * 7, 5 + r * 1.3); this.motes(x, y, z, r * 0.8, au, 8 + r * 3, 3); this.light(x, y + 1, z, r * 2.2, au.c, 3 * k, 0.45); }
  // ---- per frame
  update(dt, cam, player) {
    for (let i = this.later.length; i--;) { const l = this.later[i]; if ((l[0] -= dt) <= 0) { this.later.splice(i, 1); l[1](); } }
    const e = cam.matrixWorld.elements, right = [e[0], e[1], e[2]], up = [e[4], e[5], e[6]], A = this.sa; let n = 0;
    this.shapes = this.shapes.filter(s => (s.t += dt) < s.life && !s.dead);
    for (const s of this.shapes) { const t = s.t / s.life; if (s.follow) { s.x = s.follow.x; s.y = s.follow.y + (s.dy || 0); s.z = s.follow.z; } if (s.tick) s.tick(s, dt); let w = s.to ? lerp(s.w0, s.to, 1 - (1 - t) ** 3) : s.w * (1 + s.grow * t), h = s.to ? w : s.h * (1 + s.grow * t), r = right, u = up;
      if (s.face === 'flat') { r = [1, 0, 0]; u = [0, 0, -1]; } else if (s.face === 'up') { X.set(e[0], 0, e[2]).normalize(); r = [X.x, 0, X.z]; u = [0, 1, 0]; } else if (s.face === 'axis') { Z.set(cam.position.x - s.x, cam.position.y - s.y, cam.position.z - s.z); X.crossVectors(s.axis, Z).normalize(); r = [X.x, X.y, X.z]; u = [s.axis.x, s.axis.y, s.axis.z]; } else if (Array.isArray(s.face)) { r = s.face[0].toArray(); u = s.face[1].toArray(); }
      A.iR.array.set([r[0] * w, r[1] * w, r[2] * w], n * 3); A.iU.array.set([u[0] * h, u[1] * h, u[2] * h], n * 3); A.iP.array.set([s.x, s.y + s.off, s.z], n * 3); A.iC.array.set([...s.c, s.a], n * 4); A.iD.array.set([...s.c2, s.bias], n * 4); A.iQ.array.set([s.type, Math.min(t, 0.999), s.seed, Math.max(10, Math.min(96, Math.max(w, h) * (this.look.pixel ? 15 : 24)))], n * 4); n++; }
    this.sg.instanceCount = n; for (const k in A) A[k].needsUpdate = true;
    const P = this.P, B = this.pa, a = B.aA.array, b = B.aB.array, v = B.aV.array; let m = 0;
    for (let i = 0; i < this.pn; i++) { const o = i * 14; if (P[o + 10] <= 0) continue; P[o + 10] -= dt; const k = Math.exp(-P[o + 13] * dt); P[o + 3] *= k; P[o + 5] *= k; P[o + 4] = P[o + 12] ? P[o + 4] - P[o + 12] * dt : P[o + 4] * k; P[o] += P[o + 3] * dt; P[o + 1] += P[o + 4] * dt; P[o + 2] += P[o + 5] * dt; const q = clamp(P[o + 10] / P[o + 11]); a[m * 4] = P[o]; a[m * 4 + 1] = P[o + 1]; a[m * 4 + 2] = P[o + 2]; a[m * 4 + 3] = P[o + 9] * (0.35 + 0.65 * q); b[m * 4] = P[o + 6] * q; b[m * 4 + 1] = P[o + 7] * q; b[m * 4 + 2] = P[o + 8] * q; v[m * 4] = P[o + 3]; v[m * 4 + 1] = P[o + 4]; v[m * 4 + 2] = P[o + 5]; v[m * 4 + 3] = 0.55; m++; }
    this.pg.instanceCount = m; B.aA.needsUpdate = B.aB.needsUpdate = B.aV.needsUpdate = true;
    // the eight lights that matter most right now
    this.lights = this.lights.filter(l => (l.t += dt) < l.life); const L = []; for (const l of this.lights) { if (l.follow) { l.x = l.follow.x; l.y = l.follow.y + 1; l.z = l.follow.z; } const k = l.k * (l.life > 1e6 ? 1 : (1 - l.t / l.life)); L.push([k * l.r / (4 + Math.hypot(l.x - player.x, l.z - player.z)), l, k]); } L.sort((p, q) => q[0] - p[0]); const N = Math.min(this.maxL ?? 8, L.length); for (let i = 0; i < N; i++) { const [, l, k] = L[i]; U.uGlowP.value[i].set(l.x, l.y, l.z, l.r); U.uGlowC.value[i].set(l.c[0] * k, l.c[1] * k, l.c[2] * k); } U.uGlowN.value = N;
    this.flash = Math.max(0, this.flash - dt * 3.2); }
}
Vfx.prototype.dirR = h => new THREE.Vector3(Math.cos(h), 0, -Math.sin(h)); Vfx.prototype.dirF = h => new THREE.Vector3(Math.sin(h), 0, Math.cos(h));
