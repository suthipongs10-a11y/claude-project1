// The light of those who went very far. From level 100 on it turns round their feet and streams away over the ground; at level 120, the
// last there is, it changes its colour, and two ribbons and three stars go round the whole body as well.
//
// Three cards for each figure: the one on the ground bends with it, the other two stand up like the figure itself, one behind and one before
// it, on the same grid of pixels. All of it stays thin and low, so that nobody is buried in his own glory.
import * as THREE from 'three';
import { material, ADD_BLEND } from './shading.js';
import { TOP, LEGEND } from './jobs.js';
import { clamp, damp } from './util.js';

export const stageOf = lv => lv >= TOP ? 2 : lv >= LEGEND ? 1 : 0;
/** a = the body of the light, b = its brightest parts, c = the second ribbon */
const COLOUR = [null, { a: [0.06, 0.80, 2.60], b: [0.80, 2.10, 2.80], c: [0.30, 1.80, 1.60], css: '#5fd0ff' }, { a: [2.70, 1.20, 0.10], b: [2.80, 2.20, 0.90], c: [1.70, 0.22, 2.70], css: '#ffcf5a' }];
export const cssOf = s => COLOUR[s]?.css;

const HEAD = /* glsl */`uniform vec4 uAt; uniform float uK, uStage, uClock, uWide, uBend; uniform vec3 uA, uB, uC; `;
const GROUND_V = HEAD + /* glsl */`
uniform sampler2D uHeight; varying vec2 vM; varying vec3 vW; varying float vDepth;
void main() {
  vM = vec2(position.x, -position.y) * uWide; vW = uAt.xyz + vec3(vM.x, 0., vM.y); float h = texture2D(uHeight, MAPUV(vW.xz)).r; vW.y += uBend * clamp(h - uAt.y, -.9, .7) + .06;
  vec4 mv = viewMatrix * vec4(vW, 1.); vDepth = -mv.z; gl_Position = projectionMatrix * mv; vec4 b = projectionMatrix * vec4(mv.xyz + vec3(0., 0., .55), 1.); gl_Position.z = b.z / b.w * gl_Position.w;
}`;
const TOOLS = /* glsl */`
const float TAU = 6.28318; float h1(float n) { return fract(sin(n * 127.1) * 43758.5453); }
void put(float k, float hot, vec3 col) { k = floor(sat(k) * 5. + .5) / 5.; hot = floor(sat(hot) * 4. + .5) / 4.; if (k + hot < .05) discard; float s = uK; gl_FragColor = vec4((col * k * .80 + uB * hot * .75) * s, sat(k * .85 + hot * .3) * s * mix(1., .55, uNight)); }
`;
const GROUND_F = HEAD + TOOLS + /* glsl */`
varying vec2 vM; varying vec3 vW;
void main() {
  float G = 22., R = uWide; vec2 p = (floor(vM * G) + .5) / G; float r = length(p), a = atan(p.x, p.y), t = uClock, two = step(1.5, uStage); if (r > R || r < .24) discard;
  float fade = smoothstep(.26, .52, r) * pow(1. - r / R, .8);
  // arms that turn and run outwards
  float n = 5. + two * 3. /* an even number, or the two colours do not meet */, f = fract(a * n / TAU + t * .55 - 1.55 * log(r)), arm = 1. - abs(f - .5) * 2., w = texture2D(uNoise, vec2(floor(a * n * 3. / TAU + 40.) * .13, r * .30 - t * .42)).g; float k = smoothstep(.50, .95, arm) * smoothstep(.30, .62, w) * fade * 1.25, hot = smoothstep(.90, 1., arm) * smoothstep(.42, .70, w) * fade;
  // darts shot away from the feet, each at its own moment
  float N = 20. + two * 6., q = a * N / TAU + t * .35, id = mod(floor(q), N), side = abs(fract(q) - .5) * 2., life = fract(t * (.55 + .5 * h1(id + 2.)) + h1(id + 5.)), head = mix(.45, R * .98, 1. - pow(1. - life, 1.8)), tail = head - .42 * (1. - life * .6), dart = step(r, head) * smoothstep(tail, head, r) * step(side, .20 + .10 / r) * (1. - life);
  k += dart * .8; hot += dart * smoothstep(.6, 1., dart) * .8;
  // the ring they come from, and for the last level a star inside a circle that turns the other way
  float px = 1.1 / G, ring0 = step(abs(r - .50), px * .62) * step(.28, fract(a * 6. / TAU - t * .8)); k += ring0 * .55; hot += ring0 * .35;
  if (two > .5) { float s = -t * .5, cs = cos(s), sn = sin(s); vec2 v = mat2(cs, sn, -sn, cs) * p; float l = 0.; for (int i = 0; i < 4; i++) { float b = float(i) * TAU / 8.; l = max(l, step(abs(abs(dot(v, vec2(cos(b), sin(b)))) - .80), px * .55)); } l *= step(r, 1.12); l = max(l, step(abs(r - 1.16), px * .62)); k += l * .42; hot += l * .10; }
  vec3 col = mix(uA, uC, two * step(.5, fract(floor(a * n / TAU + t * .55 - 1.55 * log(r)) * .5)) * .85); put(k, hot, col);
}`;
const BODY_V = HEAD + /* glsl */`
uniform float uFront; varying vec2 vM; varying float vSp, vDepth;
void main() {
  float S = uAt.w, x = position.x * 1.25 * S, y = mix(-.75, 2.75, uv.y) * S; vec3 r = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), u = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]), f = vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]), g = normalize(vec3(f.x, 0., f.z));
  vM = vec2(x, y); vSp = f.y; gl_Position = projectionMatrix * viewMatrix * vec4(uAt.xyz + r * x + u * y, 1.);
  // as deep in the world as the light it shows: half a step before the figure, or half a step behind it
  vec3 w = uAt.xyz + r * x + vec3(0., max(y, 0.) / max(.45, u.y), 0.) + g * (uFront > 0. ? .62 : -.34) * S; if (y < 0.) w += g * -y / max(.3, f.y); vec4 q = viewMatrix * vec4(w, 1.); vDepth = -q.z; q = projectionMatrix * q; gl_Position.z = q.z / q.w * gl_Position.w;
}`;
const BODY_F = HEAD + TOOLS + /* glsl */`
uniform float uFront; varying vec2 vM; varying float vSp;
/** where the line of sight meets a round wall of radius r: height above the ground and angle; .x < -8 = it passes by */
vec2 wall(vec2 m, float r, float side) { float c = r * r - m.x * m.x; if (c < 0.) return vec2(-9., 0.); c = sqrt(c); return vec2(m.y - side * c * vSp, atan(m.x, -side * c)); }
void main() {
  float S = uAt.w, G = 32., side = -uFront, t = uClock, k = 0., hot = 0., v = 0.; vec2 m = (floor(vM * G) + .5) / G / S;
  // a low crown of light that leans outwards and shoots up from the ring on the ground
  vec2 q = wall(m, .56, side); if (q.x > -8.) q = wall(m, .56 + .40 * clamp(q.x, 0., .8), side);
  if (q.x > 0. && q.x < .9) { float two = step(1.5, uStage), N = 22., a = q.y * N / TAU + t * .55, id = mod(floor(a), N), s = abs(fract(a) - .5) * 2., life = fract(t * (.7 + .6 * h1(id + 3.)) + h1(id + 11.)), len = (.34 + .50 * h1(id + 7.)) * (1. + .25 * two), head = life * 1.25 * len, d = step(q.x, head) * smoothstep(head - len * .75, head, q.x) * step(s, .62 - .40 * q.x / len) * (1. - life * life); k += d * .95; hot += d * d * .55; k += exp(-q.x * 9.) * .30; }
  if (uStage > 1.5) {
    const float H = 2.15, W = 3.0;
    for (int i = 0; i < 2; i++) { // two ribbons wind their way up
      float e = float(i), h = clamp(m.y, 0., H); q = wall(m, .74 - .10 * h / H, side); if (q.x > .05 && q.x < H) { float r = .74 - .10 * q.x / H, d = abs(mod(q.y + q.x * W - t * 2.5 + e * TAU * .5 + TAU * .5, TAU) - TAU * .5) / sqrt(1. / (r * r) + W * W), run = fract(e * .5 + t * .62 - q.x / H), b = smoothstep(.05, .45, q.x) * smoothstep(H, H - .6, q.x), th = .026 + .044 * pow(1. - run, 2.); float l = step(d, th) * b * (.36 + .64 * pow(1. - run, 1.6)); if (l > k * .8) { v = e; k = max(k, l); } hot += step(d, th * .5) * b * pow(1. - run, 2.5); } }
    for (int i = 0; i < 3; i++) for (int j = 0; j < 4; j++) { // three stars with short tails go round the shoulders
      float e = float(i), th = t * 1.9 + e * TAU / 3. - float(j) * .11, c = cos(th); if (c * uFront < 0.) continue; vec2 d = abs(m - vec2(sin(th) * .88, 1.02 + .30 * sin(t * .9 + e * 2.1) - c * .88 * vSp)); float z = j == 0 ? max(step(d.x, .05) * step(d.y, .05), max(step(d.x, .015), step(d.y, .015)) * step(max(d.x, d.y), .11)) : step(max(d.x, d.y), .036 - float(j) * .006) * (.75 - float(j) * .18); k = max(k, z); hot = max(hot, j == 0 ? z : 0.); }
  }
  put(k * (uFront > 0. ? .85 : 1.), hot, mix(uA, uC, v));
}`;

const v = x => ({ value: x }), ground = new THREE.PlaneGeometry(2, 2, 14, 14), card = new THREE.PlaneGeometry(2, 2);
export class Halo {
  /** the light of one figure; it is there as soon as somebody calls show() */
  constructor(scene) {
    this.u = { uAt: v(new THREE.Vector4()), uK: v(0), uStage: v(1), uClock: v(Math.random() * 40), uWide: v(1.8), uBend: v(1), uA: v(new THREE.Vector3()), uB: v(new THREE.Vector3()), uC: v(new THREE.Vector3()) }; this.k = 0; this.s = 1; this.stage = 0; const u = this.u, add = (g, vert, frag, order, more = {}) => { const m = new THREE.Mesh(g, material({ vert, frag, uniforms: { ...u, ...more }, side: THREE.DoubleSide, ...ADD_BLEND })); m.frustumCulled = false; m.renderOrder = order; m.visible = false; scene.add(m); return m; };
    this.list = [add(ground, GROUND_V, GROUND_F, 6), add(card, BODY_V, BODY_F, 7, { uFront: v(-1) }), add(card, BODY_V, BODY_F, 14 /* after the figure has been drawn once more */, { uFront: v(1) })]; }
  /** stage 0 to 2 (stageOf), x y z = its feet, power 0 to 1, size = 1 for somebody on foot, soil = the height of the ground there */
  show(dt, stage, x, y, z, power, size, soil) {
    if (stage && stage !== this.stage) { this.stage = stage; const C = COLOUR[stage], u = this.u; u.uStage.value = stage; u.uA.value.set(...C.a); u.uB.value.set(...C.b); u.uC.value.set(...C.c); }
    this.k = damp(this.k, stage ? power : 0, 5, dt); this.s = damp(this.s, size, 6, dt); const u = this.u, on = this.k > 0.02; for (const m of this.list) m.visible = on; if (!on) return; u.uClock.value += dt; u.uK.value = this.k; u.uAt.value.set(x, y, z, this.s); u.uWide.value = (this.stage > 1 ? 2.0 : 1.75) * (0.4 + 0.6 * this.s); u.uBend.value = 1 - clamp((Math.abs(y - soil) - 0.25) * 4); /* on a bridge or in the air it stays flat */ }
  hide() { this.k = 0; for (const m of this.list) m.visible = false; }
  remove() { for (const m of this.list) { m.parent?.remove(m); m.material.dispose(); } }
}
