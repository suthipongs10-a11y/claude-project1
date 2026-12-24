// Camera-facing pixel sprites that sit in the 3D world: depth and light come from an upright
// card at the feet, so they never sink into walls and still catch real shadows.
// Magenta in a sheet is a key: it becomes the owner's aura colour and glows.
import * as THREE from 'three';
import { material, SUN, ADD_BLEND } from './shading.js';

// the same card once more after every effect, so a fighter is never buried in light (stored depth is kept)
const OVER_BLEND = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.ConstantAlphaFactor, blendDst: THREE.OneMinusConstantAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
import { TAU } from './util.js';

export const PX = 32;      // sprite pixels per metre
const VERT = /* glsl */`
uniform vec3 uPos; uniform vec4 uCell, uDim; uniform vec2 uSquash; varying vec2 vPx; varying vec3 vW; varying float vDepth;
void main() {
  vPx = uCell.xy + vec2(uv.x, 1. - uv.y) * uCell.zw; float x = (uv.x - .5) * uDim.x * uSquash.x, y = (uv.y * uDim.y - uDim.z) * uSquash.y;
  #ifdef DEPTH_PASS
  vec3 s = normalize(vec3(uSun.x, 0., uSun.z)), r = cross(vec3(0., 1., 0.), s); vW = uPos + r * x + vec3(0., max(y, 0.) * 1.04, 0.); vDepth = 0.; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.);
  #else
  vec3 r = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), u = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]), f = vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]);
  vec4 mv = viewMatrix * vec4(uPos + r * x + u * y, 1.); gl_Position = projectionMatrix * mv;
  vW = uPos + r * x + vec3(0., max(y, 0.) / max(.45, u.y), 0.); vec4 q = viewMatrix * vec4(vW + f * (.30 + LIFT), 1.); vDepth = -q.z; q = projectionMatrix * q; gl_Position.z = q.z / q.w * gl_Position.w;
  #endif
}`;
const FRAG = /* glsl */`
uniform sampler2D tSheet; uniform vec2 uSheet; uniform vec4 uFlash, uCloth; uniform vec3 uAura, uHot, uTunic, uScarf, uHair; uniform float uSolve; varying vec2 vPx; varying vec3 vW;
void main() {
  // texel-snapped bilinear: hard pixels, but no shimmer at fractional zoom
  vec2 s = floor(vPx + .5), w = max(fwidth(vPx), vec2(1e-4)), p = s + clamp((vPx - s) / w, -.5, .5); vec4 t = texture2D(tSheet, p / uSheet); if (t.a < .5) discard;
  float melt = 1.; if (uSolve > 0.) { melt = texture2D(uNoise, floor(vPx) * .021).b * .8 + .2 * fract(sin(dot(floor(vPx), vec2(12.9898, 78.233))) * 43758.5453) - uSolve * 1.15 + .08; if (melt < 0.) discard; }
  #ifdef DEPTH_PASS
  gl_FragColor = vec4(1.);
  #else
  vec3 c = t.rgb / t.a; float key = smoothstep(.04, .09, min(c.r, c.b) - c.g), lit = c.r, core = c.g;
  if (uCloth.a > 0.) { // other players wear other colours: teal cloth, red scarf and white hair are told apart by hue
    float l = max(c.r, max(c.g, c.b)), teal = smoothstep(1.35, 1.9, min(c.g, c.b) / (c.r + .004)), red = smoothstep(3.0, 4.2, c.r / (max(c.g, c.b) + .004)), pale = smoothstep(1.06, 1.16, c.b / (c.r + .004)) * smoothstep(.13, .3, l) * (1. - teal);
    c = mix(c, uTunic * l * 1.5, teal * (1. - key)); c = mix(c, uScarf * l, red * (1. - key)); c = mix(c, c * uHair, pale * (1. - key)); }
  float sh = shadowAt(vW, vec3(0., .4, 0.) + uSun * .6) * cloudAt(vW.xz);
  c = pow(c, vec3(1.12)); vec3 L = uSunCol * .345 * mix(.08, 1., sh) + uSky * .50 + uBounce * .42 + min(glowAt(vW + vec3(0., .4, 0.), vec3(0., .5, 0.)) * .4, vec3(1.1)) + uNight * .06; c *= L;
  c = mix(c, uAura * lit * 1.5 + uHot * core * 3.2, key); c = c * (1. + 1.6 * uFlash.a) + uFlash.rgb * uFlash.a * .08 * mix(1., .35, uNight); /* brighten and tint, so outlines and armour stay readable */
  c = mix(uHot * 2.2, c, smoothstep(.0, .12, melt)); gl_FragColor = vec4(c, vDepth);
  #endif
}`;
// tongues of light that climb off the silhouette, drawn on the sprite's own pixel grid
const FLAME = /* glsl */`
uniform sampler2D tSheet; uniform vec2 uSheet; uniform vec4 uCell; uniform vec3 uAura, uHot; uniform float uPower; varying vec2 vPx; varying vec3 vW;
float body(vec2 p) { p = clamp(p, uCell.xy + .5, uCell.xy + uCell.zw - .5); return step(.5, texture2D(tSheet, p / uSheet).a); }
void main() {
  vec2 p = floor(vPx) + .5, q = p - uCell.xy; float v = 0., near = max(max(body(p + vec2(1., 0.)), body(p - vec2(1., 0.))), max(body(p + vec2(0., 1.)), body(p - vec2(0., 1.)))), in0 = body(p);
  for (int i = 1; i < 9; i++) { float f = float(i), sway = sin(q.y * .22 + uTime * 7. + f * .6) * f * .28; float h = max(body(p + vec2(sway, f * 1.9)), max(body(p + vec2(sway + 2.6, f * 1.3)), body(p + vec2(sway - 2.6, f * 1.3))) * .72); v = max(v, h * (1. - f / 9.)); }
  float n = texture2D(uNoise, vec2(q.x * .031, q.y * .017 + uTime * .55)).g * .65 + texture2D(uNoise, vec2(q.x * .07 + .3, q.y * .04 + uTime * .9)).b * .35;
  float k = v * 1.35 * uPower - n * .95 + .12; k = floor(sat(k * 2.2) * 4. + .5) / 4.; k = max(k, near * .55 * min(1., uPower * 1.6)); k *= 1. - in0 * .93; if (k < .02) discard;
  gl_FragColor = vec4((uAura * k * .62 + uHot * k * k * k * .5) * min(1., uPower * 2.), sat(k * 1.1) * min(1., uPower * 2.) * mix(.8, .4, uNight));
}`;
const GHOST = /* glsl */`
uniform sampler2D tSheet; uniform vec2 uSheet; uniform vec3 uAura; uniform float uPower; varying vec2 vPx; varying vec3 vW;
void main() { vec2 p = floor(vPx) + .5; if (texture2D(tSheet, p / uSheet).a < .5) discard; float l = dot(texture2D(tSheet, p / uSheet).rgb, vec3(.35)); gl_FragColor = vec4(uAura * (.18 + l) * uPower * .8, uPower * .6); }`;

const v = x => ({ value: x }), vec = (a, b, c) => v(new THREE.Vector3(a, b, c));
export class Sprite {
  static all = []; static clear = 0.94; static flameK = 1;
  /** how firmly fighters are painted over the effects, and how strong their aura flames are */
  static look(clear, flame) { Sprite.clear = clear; Sprite.flameK = flame; for (const s of Sprite.all) s.over.material.blendAlpha = clear; }
  constructor(tex, { fw, fh, base, cols }, scene, dyn) {
    this.cols = cols; this.fw = fw; this.fh = fh; const s = 1 / PX, img = tex.image;
    this.u = { uPos: vec(), uDim: v(new THREE.Vector4(fw * s, fh * s, (fh - base) * s, 0)), uSquash: v(new THREE.Vector2(1, 1)), tSheet: v(tex), uSheet: v(new THREE.Vector2(img.width, img.height)), uFlash: v(new THREE.Vector4(7, 0.8, 0.8, 0)), uAura: vec(1, 1, 1), uHot: vec(2, 2, 2), uPower: v(0), uSolve: v(0), uCloth: v(new THREE.Vector4()), uTunic: vec(1, 1, 1), uScarf: vec(1, 1, 1), uHair: vec(1, 1, 1) };
    const g = Sprite.geo ||= new THREE.PlaneGeometry(1, 1); this.a = v(new THREE.Vector4(0, 0, fw, fh)); this.b = v(new THREE.Vector4(0, 0, fw, fh));
    this.mesh = new THREE.Mesh(g, material({ vert: VERT, frag: FRAG, uniforms: { ...this.u, uCell: this.a }, defines: { LIFT: '0.' } })); this.shadow = new THREE.Mesh(g, material({ vert: VERT, frag: FRAG, uniforms: { ...this.u, uCell: this.b }, depth: true, side: THREE.DoubleSide }));
    this.flame = new THREE.Mesh(g, material({ vert: VERT, frag: FLAME, uniforms: { ...this.u, uCell: this.a }, defines: { LIFT: '.02' }, ...ADD_BLEND })); this.flame.renderOrder = 8; this.flame.visible = false;
    this.over = new THREE.Mesh(g, material({ vert: VERT, frag: FRAG, uniforms: { ...this.u, uCell: this.a }, defines: { LIFT: '0.' }, ...OVER_BLEND, blendAlpha: Sprite.clear })); this.over.renderOrder = 12; Sprite.all.push(this);
    this.mesh.frustumCulled = this.shadow.frustumCulled = this.flame.frustumCulled = this.over.frustumCulled = false; this.pos = this.u.uPos.value; scene.add(this.mesh, this.flame, this.over); dyn.add(this.shadow); this.dir = 0; this.sunDir = 0; this.on = true; }
  static quant(theta, prev) { // nearest of 8 directions, with hysteresis so it does not flicker on a boundary
    const t = theta / (TAU / 8); let d = t - prev; d -= Math.round(d / 8) * 8; return Math.abs(d) < 0.62 ? prev : ((Math.round(t) % 8) + 8) % 8; }
  show(frame, heading, camYaw) { this.dir = Sprite.quant(heading - camYaw, this.dir); this.sunDir = Sprite.quant(heading - Math.atan2(SUN.x, SUN.z), this.sunDir); const put = (v, d) => { const i = frame * 8 + d; v.x = (i % this.cols) * this.fw; v.y = Math.floor(i / this.cols) * this.fh; }; put(this.a.value, this.dir); put(this.b.value, this.sunDir); this.flame.visible = this.on && this.u.uPower.value > 0.02; }
  aura(a, power) { this.u.uAura.value.set(...a.c); this.u.uHot.value.set(...a.hot); this.u.uPower.value = power * Sprite.flameK; }
  dress({ tunic, scarf, hair }) { this.u.uCloth.value.w = 1; this.u.uTunic.value.set(...tunic); this.u.uScarf.value.set(...scarf); this.u.uHair.value.set(...hair); }
  set visible(v) { this.on = v; this.mesh.visible = this.shadow.visible = this.over.visible = v; if (!v) this.flame.visible = false; }
  get visible() { return this.on; }
}
/** glowing after-images left behind by a dash */
export class Ghosts {
  constructor(scene, n = 14) { this.list = Array.from({ length: n }, () => { const u = { uPos: vec(), uDim: v(new THREE.Vector4()), uSquash: v(new THREE.Vector2(1, 1)), tSheet: v(null), uSheet: v(new THREE.Vector2(1, 1)), uCell: v(new THREE.Vector4()), uAura: vec(1, 1, 1), uPower: v(0) }; const m = new THREE.Mesh(Sprite.geo ||= new THREE.PlaneGeometry(1, 1), material({ vert: VERT, frag: GHOST, uniforms: u, defines: { LIFT: '-.05' }, ...ADD_BLEND })); m.frustumCulled = false; m.visible = false; m.renderOrder = 7; scene.add(m); return { u, m, t: 0, life: 1 }; }); this.i = 0; }
  add(s, life = 0.34, k = 1) { const g = this.list[this.i = (this.i + 1) % this.list.length]; g.u.uPos.value.copy(s.pos); g.u.uDim.value.copy(s.u.uDim.value); g.u.tSheet.value = s.u.tSheet.value; g.u.uSheet.value.copy(s.u.uSheet.value); g.u.uCell.value.copy(s.a.value); g.u.uAura.value.copy(s.u.uAura.value); g.t = 0; g.life = life; g.k = k; g.m.visible = true; }
  update(dt) { for (const g of this.list) if (g.m.visible) { g.t += dt; const k = 1 - g.t / g.life; if (k <= 0) g.m.visible = false; else g.u.uPower.value = k * k * g.k; } }
}
