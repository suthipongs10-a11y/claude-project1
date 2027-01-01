// Camera-facing pixel sprites that sit in the 3D world: depth and light come from an upright
// card at the feet, so they never sink into walls and still catch real shadows.
// Pure magenta (red = blue) in a sheet is a key: it becomes the owner's aura colour and glows.
import * as THREE from 'three';
import { material, SUN, ADD_BLEND } from './shading.js';
import { Wings } from './wings.js';

// the same card once more after every effect, so a fighter is never buried in light (stored depth is kept)
const OVER_BLEND = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.ConstantAlphaFactor, blendDst: THREE.OneMinusConstantAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
import { TAU } from './util.js';

export const PX = 32;      // sprite pixels per metre
const VERT = /* glsl */`
uniform vec3 uPos; uniform vec4 uDim; uniform vec2 uSquash; varying vec2 vPx; varying vec3 vW; varying float vDepth;
void main() {
  // the card has a row of corners at the height of the feet: what is drawn below them is ground nearer to us, what is above stands upright over them
  float v = abs(uv.y - .5) < .25 ? uDim.z / uDim.y : uv.y, even = (uDim.y - uDim.z) * uSquash.y * v;   // even: the height as it was before that row, for shadows and for people on their feet
  vPx = vec2(uv.x, 1. - v) * uDim.xy * ${PX.toFixed(1)}; float x = (uv.x - .5) * uDim.x * uSquash.x, y = (v * uDim.y - uDim.z) * uSquash.y;
  #ifdef DEPTH_PASS
  vec3 s = normalize(vec3(uSun.x, 0., uSun.z)), r = cross(vec3(0., 1., 0.), s); vW = uPos + r * x + vec3(0., even * 1.04, 0.); vDepth = 0.; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.);
  #else
  vec3 r = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), u = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]), f = vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]);
  vec4 mv = viewMatrix * vec4(uPos + r * x + u * y, 1.); gl_Position = projectionMatrix * mv;
  vW = uPos + r * x + vec3(0., (uDim.w > 0. ? max(y, 0.) : even) / max(.45, u.y), 0.); if (uDim.w > 0. && y < 0.) vW += normalize(vec3(f.x, 0., f.z)) * -y / max(.3, f.y); /* what lies below the feet in the picture of a creature, or of somebody who sits or lies, is ground nearer to us */ vec4 q = viewMatrix * vec4(vW + f * (.30 + .22 * uDim.w + LIFT), 1.); vDepth = -q.z; q = projectionMatrix * q; gl_Position.z = q.z / q.w * gl_Position.w;
  #endif
}`;
const CEL = /* glsl */`
uniform sampler2D tSheet; uniform vec2 uSheet; uniform vec4 uCut; uniform vec2 uOff;
/** the frame as if it had never been trimmed */
vec4 cel(vec2 p) { p -= uOff; if (min(p.x, p.y) < 0. || p.x > uCut.z || p.y > uCut.w) return vec4(0.); return texture2D(tSheet, (uCut.xy + p) / uSheet); }
`;
const FRAG = CEL + /* glsl */`
uniform vec4 uFlash, uCloth, uIll; uniform vec3 uAura, uHot, uTunic, uScarf, uHair; uniform float uSolve; varying vec2 vPx; varying vec3 vW;
void main() {
  // texel-snapped bilinear: hard pixels, but no shimmer at fractional zoom
  vec2 s = floor(vPx + .5), w = max(fwidth(vPx), vec2(1e-4)), p = s + clamp((vPx - s) / w, -.5, .5); vec4 t = cel(p); if (t.a < .5) discard;
  float melt = 1.; if (uSolve > 0.) { melt = texture2D(uNoise, floor(vPx) * .021).b * .8 + .2 * fract(sin(dot(floor(vPx), vec2(12.9898, 78.233))) * 43758.5453) - uSolve * 1.15 + .08; if (melt < 0.) discard; }
  #ifdef DEPTH_PASS
  gl_FragColor = vec4(1.);
  #else
  vec3 c = t.rgb / t.a; float key = smoothstep(.04, .09, min(c.r, c.b) - c.g) * (1. - smoothstep(.10, .22, abs(c.r - c.b))), lit = c.r, core = c.g;
  if (uCloth.a > 0.) { // other players wear other colours: teal cloth, red scarf and white hair are told apart by hue
    float l = max(c.r, max(c.g, c.b)), teal = smoothstep(1.35, 1.9, min(c.g, c.b) / (c.r + .004)), red = smoothstep(3.0, 4.2, c.r / (max(c.g, c.b) + .004)), pale = smoothstep(1.06, 1.16, c.b / (c.r + .004)) * smoothstep(.13, .3, l) * (1. - teal);
    c = mix(c, uTunic * l * 1.5, teal * (1. - key)); c = mix(c, uScarf * l, red * (1. - key)); c = mix(c, c * uHair, pale * (1. - key)); }
  float sh = shadowAt(vW, vec3(0., .4, 0.) + uSun * .6) * cloudAt(vW.xz);
  c = pow(c, vec3(1.12)); vec3 L = uSunCol * .345 * mix(.08, 1., sh) + uSky * .50 + uBounce * .42 + min(glowAt(vW + vec3(0., .4, 0.), vec3(0., .5, 0.)) * .4, vec3(1.1)) + uNight * .06; c *= L;
  c = mix(c, uAura * lit * 1.5 + uHot * core * 3.2, key); c = mix(c, dot(c, vec3(.3, .55, .15)) * uIll.rgb, uIll.a); /* ice and stone */ c = c * (1. + 1.6 * uFlash.a) + uFlash.rgb * uFlash.a * .08 * mix(1., .35, uNight); /* brighten and tint, so outlines and armour stay readable */
  c = mix(uHot * 2.2, c, smoothstep(.0, .12, melt)); gl_FragColor = vec4(c, vDepth);
  #endif
}`;
// tongues of light that climb off the silhouette, drawn on the sprite's own pixel grid
const FLAME = CEL + /* glsl */`
uniform vec3 uAura, uHot; uniform float uPower; varying vec2 vPx; varying vec3 vW;
float body(vec2 p) { return step(.5, cel(p).a); }
void main() {
  vec2 p = floor(vPx) + .5, q = p; float v = 0., near = max(max(body(p + vec2(1., 0.)), body(p - vec2(1., 0.))), max(body(p + vec2(0., 1.)), body(p - vec2(0., 1.)))), in0 = body(p);
  for (int i = 1; i < 9; i++) { float f = float(i), sway = sin(q.y * .22 + uTime * 7. + f * .6) * f * .28; float h = max(body(p + vec2(sway, f * 1.9)), max(body(p + vec2(sway + 2.6, f * 1.3)), body(p + vec2(sway - 2.6, f * 1.3))) * .72); v = max(v, h * (1. - f / 9.)); }
  float n = texture2D(uNoise, vec2(q.x * .031, q.y * .017 + uTime * .55)).g * .65 + texture2D(uNoise, vec2(q.x * .07 + .3, q.y * .04 + uTime * .9)).b * .35;
  float k = v * 1.35 * uPower - n * .95 + .12; k = floor(sat(k * 2.2) * 4. + .5) / 4.; k = max(k, near * .55 * min(1., uPower * 1.6)); k *= 1. - in0 * .93; if (k < .02) discard;
  gl_FragColor = vec4((uAura * k * .62 + uHot * k * k * k * .5) * min(1., uPower * 2.), sat(k * 1.1) * min(1., uPower * 2.) * mix(.8, .4, uNight));
}`;
const GHOST = CEL + /* glsl */`
uniform vec3 uAura; uniform float uPower, uInk; varying vec2 vPx; varying vec3 vW;
void main() { vec4 t = cel(floor(vPx) + .5); if (t.a < .5) discard; float l = dot(t.rgb, vec3(.35)); if (uInk > 0.) { float p = min(1., uPower * 1.6); gl_FragColor = vec4(uAura * (.05 + l * l * 2.4) * p, p * .9); return; } /* a double: dark, with burning blades */ gl_FragColor = vec4(uAura * (.18 + l) * uPower * .8, uPower * .6); }`;

// the light of a weapon, on the weapon's own sheet: its shining parts burn, and a hard line of its colour runs around them
const BLADE = CEL + /* glsl */`
uniform vec3 uAura, uHot; uniform float uEdge, uHalo, uWhole, uSolve; varying vec2 vPx; varying vec3 vW;
float gem(vec4 t) { return step(.99, t.a); }   // look.js marks what shines by itself: only there the sheet is fully opaque
float part(vec2 p) { vec4 t = cel(p); return max(step(.5, t.a) * uWhole, gem(t)); }
void main() {
  vec2 p = floor(vPx) + .5; vec4 t = cel(p); float k = max(gem(t), uWhole * .42), a = 0., b = 0.; for (int i = 0; i < 4; i++) { vec2 d = i == 0 ? vec2(1., 0.) : i == 1 ? vec2(-1., 0.) : i == 2 ? vec2(0., 1.) : vec2(0., -1.); a = max(a, part(p + d)); b = max(b, max(part(p + d * 2.), part(p + d + d.yx))); }
  float run = smoothstep(.82, 1., sin((p.x - p.y) * .22 - uTime * 2.6)), beat = .88 + .12 * sin(uTime * 3.1), l = dot(t.rgb, vec3(.33));   // a gleam travels along it
  vec3 rim = uAura * uAura * .46 + uAura * .20 + uHot * .05, c = t.a > .5 ? k * (uAura * (.10 + l * .55) + uHot * (l * l * .55 + run * l * .7)) * uEdge : rim * max(a * uEdge, b * uHalo); c *= beat * (1. - uSolve); if (dot(c, vec3(1.)) < .02) discard;
  gl_FragColor = vec4(c, t.a > .5 ? 0. : max(a * uEdge, b * uHalo) * .75 * (1. - uSolve)); }`;

const v = x => ({ value: x }), vec = (a, b, c) => v(new THREE.Vector3(a, b, c));
/** one card for all of them, with three rows of corners: see VERT */
const card = () => Sprite.geo ||= new THREE.PlaneGeometry(1, 1, 1, 2);
export class Sprite {
  constructor(tex, meta, scene, dyn) {
    this.u = { uPos: vec(), uDim: v(new THREE.Vector4()), uSquash: v(new THREE.Vector2(1, 1)), tSheet: v(null), uSheet: v(new THREE.Vector2()), uFlash: v(new THREE.Vector4(7, 0.8, 0.8, 0)), uIll: v(new THREE.Vector4(1, 1, 1, 0)), uAura: vec(1, 1, 1), uHot: vec(2, 2, 2), uPower: v(0), uSolve: v(0), uCloth: v(new THREE.Vector4()), uTunic: vec(1, 1, 1), uScarf: vec(1, 1, 1), uHair: vec(1, 1, 1) };
    const g = card(); const cut = () => ({ uCut: v(new THREE.Vector4()), uOff: v(new THREE.Vector2()) }); this.a = cut(); this.b = cut(); this.wear(tex, meta);
    this.mesh = new THREE.Mesh(g, material({ vert: VERT, frag: FRAG, uniforms: { ...this.u, ...this.a }, defines: { LIFT: '0.' } })); this.shadow = new THREE.Mesh(g, material({ vert: VERT, frag: FRAG, uniforms: { ...this.u, ...this.b }, depth: true, side: THREE.DoubleSide }));
    this.flame = new THREE.Mesh(g, material({ vert: VERT, frag: FLAME, uniforms: { ...this.u, ...this.a }, defines: { LIFT: '.02' }, ...ADD_BLEND })); this.flame.renderOrder = 8; this.flame.visible = false;
    this.over = new THREE.Mesh(g, material({ vert: VERT, frag: FRAG, uniforms: { ...this.u, ...this.a }, defines: { LIFT: '0.' }, ...OVER_BLEND, blendAlpha: 0.95 })); this.over.renderOrder = 12;
    this.mesh.frustumCulled = this.shadow.frustumCulled = this.flame.frustumCulled = this.over.frustumCulled = false; this.pos = this.u.uPos.value; scene.add(this.mesh, this.flame, this.over); dyn.add(this.shadow); this.dir = 0; this.sunDir = 0; this.on = true; }
  /** put on another sheet: the same fighter, another class */
  wear(tex, meta) { const s = 1 / PX, img = tex.image; this.meta = meta; this.u.tSheet.value = tex; this.u.uSheet.value.set(img.width, img.height); this.u.uDim.value.set(meta.fw * s, meta.fh * s, (meta.fh - meta.base) * s, this.u.uDim.value.w); this.u.uCloth.value.w = 0; }
  /** the weapon's own light: arm = { tex, meta } of look.js, edge = the line around it, halo = a second one outside, whole = all of it shines and not only its crystal */
  arm(arm, { edge = 0, halo = 0, whole = 0 } = {}) {
    if (!arm || edge <= 0) { this.blade && (this.blade.visible = false); this.lit = null; return; } this.lit = arm.meta;
    if (!this.blade) { this.c = { uCut: v(new THREE.Vector4()), uOff: v(new THREE.Vector2()) }; this.w = { tSheet: v(null), uSheet: v(new THREE.Vector2()), uEdge: v(0), uHalo: v(0), uWhole: v(0) }; this.blade = new THREE.Mesh(Sprite.geo, material({ vert: VERT, frag: BLADE, uniforms: { ...this.u, ...this.c, ...this.w }, defines: { LIFT: '.02' }, ...ADD_BLEND })); this.blade.renderOrder = 13; /* after the card has been drawn again */ this.blade.frustumCulled = false; this.mesh.parent.add(this.blade); }
    const w = this.w; w.tSheet.value = arm.tex; w.uSheet.value.set(arm.tex.image.width, arm.tex.image.height); w.uEdge.value = edge; w.uHalo.value = halo; w.uWhole.value = whole; this.blade.visible = this.on; }
  /** wings and a cloak on the back (backOf in look.js). body = the cut list of whoever wears them */
  back({ wing, cape } = {}, body = this.meta) { if (wing && !this.wings) this.wings = new Wings(this); this.wings?.set(wing, body); if (cape && !this.cape) this.cape = new Wings(this, '.016'); this.cape?.set(cape, body); this.backId = [wing?.id, cape?.id || ''].join(); }
  /** where the middle of the weapon is right now */
  tip(yaw, out) { const c = this.c; if (!this.lit || (c.uCut.value.z < 2 && c.uCut.value.w < 2)) return null; /* nothing of it to be seen from here */ const x = (c.uOff.value.x + c.uCut.value.z / 2 - this.meta.fw / 2) / PX, y = (this.meta.base - c.uOff.value.y - c.uCut.value.w / 2) / PX; return out.set(this.pos.x + Math.cos(yaw) * x, this.pos.y + y, this.pos.z - Math.sin(yaw) * x); }
  put(c, frame, dir, q = this.meta.cut) { const k = (frame * 8 + dir) * 6; c.uCut.value.set(q[k], q[k + 1], q[k + 2], q[k + 3]); c.uOff.value.set(q[k + 4], q[k + 5]); }
  static quant(theta, prev) { // nearest of 8 directions, with hysteresis so it does not flicker on a boundary
    const t = theta / (TAU / 8); let d = t - prev; d -= Math.round(d / 8) * 8; return Math.abs(d) < 0.62 ? prev : ((Math.round(t) % 8) + 8) % 8; }
  show(frame, heading, camYaw) { this.dir = Sprite.quant(heading - camYaw, this.dir); this.sunDir = Sprite.quant(heading - Math.atan2(SUN.x, SUN.z), this.sunDir); this.put(this.a, frame, this.dir); this.put(this.b, frame, this.sunDir); if (this.lit) this.put(this.c, frame, this.dir, this.lit.cut); this.wings?.show(frame, this.dir, this.sunDir); this.cape?.show(frame, this.dir, this.sunDir); this.flame.visible = this.on && this.u.uPower.value > 0.02; }
  /** flat on the ground, or sitting on it: see VERT */
  set low(v) { this.u.uDim.value.w = +v; }
  aura(a, power) { this.u.uAura.value.set(...a.c); this.u.uHot.value.set(...a.hot); this.u.uPower.value = power * 0.7; }
  dress({ tunic, scarf, hair }) { this.u.uCloth.value.w = 1; this.u.uTunic.value.set(...tunic); this.u.uScarf.value.set(...scarf); this.u.uHair.value.set(...hair); }
  set visible(v) { this.on = v; this.mesh.visible = this.shadow.visible = this.over.visible = v; if (this.blade) this.blade.visible = v && !!this.lit; if (this.wings) this.wings.on = v; if (this.cape) this.cape.on = v; if (!v) this.flame.visible = false; }
  get visible() { return this.on; }
  /** out of the world for good; the picture stays, others may wear it */
  remove() { for (const m of [this.mesh, this.shadow, this.flame, this.over, this.blade]) if (m) { m.parent?.remove(m); m.material.dispose(); } this.wings?.remove(); this.cape?.remove(); this.on = false; }
}
/** glowing after-images left behind by a dash */
export class Ghosts {
  constructor(scene, n = 22) { this.list = Array.from({ length: n }, () => { const u = { uPos: vec(), uDim: v(new THREE.Vector4()), uSquash: v(new THREE.Vector2(1, 1)), tSheet: v(null), uSheet: v(new THREE.Vector2(1, 1)), uCut: v(new THREE.Vector4()), uOff: v(new THREE.Vector2()), uAura: vec(1, 1, 1), uPower: v(0), uInk: v(0) }; const m = new THREE.Mesh(card(), material({ vert: VERT, frag: GHOST, uniforms: u, defines: { LIFT: '-.05' }, ...ADD_BLEND })); m.frustumCulled = false; m.visible = false; m.renderOrder = 7; scene.add(m); return { u, m, t: 0, life: 1 }; }); this.i = 0; }
  /** `at` = { x, y, z, frame, heading, yaw }: a copy that stands somewhere else, in another pose */
  add(s, life = 0.34, k = 1, at) { const g = this.list[this.i = (this.i + 1) % this.list.length]; g.u.uPos.value.copy(at || s.pos); g.u.uInk.value = at ? 1 : 0; g.u.uDim.value.copy(s.u.uDim.value); g.u.tSheet.value = s.u.tSheet.value; g.u.uSheet.value.copy(s.u.uSheet.value); if (at) s.put(g.u, at.frame, Sprite.quant(at.heading - at.yaw, 0)); else { g.u.uCut.value.copy(s.a.uCut.value); g.u.uOff.value.copy(s.a.uOff.value); } g.u.uAura.value.copy(s.u.uAura.value); g.t = 0; g.life = life; g.k = k; g.m.visible = true; }
  update(dt) { for (const g of this.list) if (g.m.visible) { g.t += dt; const k = 1 - g.t / g.life; if (k <= 0) g.m.visible = false; else g.u.uPower.value = k * k * g.k; } }
}
