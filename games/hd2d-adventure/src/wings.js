// Wings on somebody's back. A pair is one sheet for everybody (tools/bake_wings.cpp): each picture is there twice, first what of the wings is
// behind the wearer, then what is in front, and the wearer's own card stands between the two. Where the back is in every picture of every
// body comes from pins.js. The wings beat with a clock of their own, slowly or quickly, after what the body is doing.
import * as THREE from 'three';
import { material, U } from './shading.js';
import { PINS } from './pins.js';
import { TAU, clamp } from './util.js';

const PX = 32 /* as in sprite.js */, RX = 64, RY = 60 /* the root of the wings in their pictures */;
/** what the wings do while the body does something: [move, how fast, one stroke first]. What is not here: idle */
const DO = {
  walk: ['idle', 1.3], run: ['run', 1], jump: ['glide', 1, 1], fall: ['glide', 1], backflip: ['glide', 1], plunge: ['dash', 1], dash: ['dash', 1], land: ['idle', 1.3], climb: ['fold', 1], mantle: ['fold', 1], swim: ['fold', 0.8], sit: ['rest', 1], rest: ['rest', 1],
  raise: ['idle', 1.3, 1], slashC: ['idle', 1.6, 1], castC: ['idle', 1.6, 1], stabC: ['idle', 1.6, 1], skyward: ['idle', 1.6, 1], aimed: ['idle', 1.6, 1], spinkick: ['glide', 1.4], slashA: ['idle', 1.6], slashB: ['idle', 1.6], castA: ['idle', 1.6], castB: ['idle', 1.6], stabA: ['idle', 1.6], stabB: ['idle', 1.6], shoot: ['idle', 1.6], punchA: ['idle', 1.6], punchB: ['idle', 1.6], kick: ['idle', 1.6] };
/** the same in the saddle, where sit is the quiet one */
const RIDE = { sit: ['idle', 1], gallop: ['run', 1], cheer: ['idle', 1.3, 1] }, STILL = ['idle', 1], SHUT = { fold: 1, rest: 1 }, FLAT = { 1: 'back', 2: 'face' };

/** what comes off a pair now and then: how it goes, and its colours. fall = feathers and petals, rise = embers and bubbles, hang = motes that stay where they are, snap = sparks */
const DUST = { knight: ['hang', '#fff2c0'], mage: ['hang', '#d8c8ff', '#ffffff'], archer: ['fall', '#d8ffd0'], priest: ['rise', '#fff6d0'], assassin: ['hang', '#c0a8ff'], merchant: ['rise', '#ffb45a', '#ffe08a'], fairy: ['hang', '#bff4ff', '#ffc0f0'], mech: ['fall', '#7fe8ff'], leaf: ['fall', '#b8f06a', '#fff2b0'], sakura: ['fall', '#ffb0d0', '#ff8ab8'], moon: ['fall', '#dcd0ff', '#ffb8e4'], drake: ['snap', '#8af4ff', '#a070ff'], solar: ['rise', '#ffd060', '#ff8a2c'], river: ['rise', '#a8ecff', '#ffffff'], wild: ['fall', '#8af0a8', '#7cc8ff'], crystal: ['hang', '#9cfce0', '#e8fffa'], dawn: ['rise', '#ffe6a0', '#ffd0b8'], dusk: ['fall', '#c878ff', '#ff90dc'], clock: ['fall', '#ffcf6a'], frost: ['fall', '#c8f0ff', '#8ad0ff'], ocean: ['rise', '#a8f4ff'], dragon: ['rise', '#ff8a3c', '#ffd060'], phoenix: ['rise', '#ffb83c', '#ff6a2c'], angel: ['fall', '#fff2cc'], fallen: ['fall', '#a884ff'], aurora: ['hang', '#7affc0', '#c090ff'], storm: ['snap', '#fff08a', '#8ac8ff'], blade: ['hang', '#c4dcff'], butterfly: ['fall', '#7ab8ff', '#ffd880'], seraph: ['fall', '#ffe28a', '#fff6dc'], bone: ['rise', '#6affc8'], demon: ['rise', '#ff4a5a', '#c02040'], garuda: ['fall', '#ffcc50', '#ff7a4a'], galaxy: ['hang', '#c8a0ff', '#ffffff', '#80c8ff'],
  godknight: ['hang', '#fff2c0', '#ffb060', '#ff6a5a'], godmage: ['hang', '#ffffff', '#8fd0ff', '#ffe08a'], godarcher: ['fall', '#b8ffc8', '#ffe88a', '#5af0a0'], godpriest: ['fall', '#ffffff', '#a8e4ff', '#ffe8a0'], godassassin: ['rise', '#a880ff', '#6a3cff', '#ffd880'], godmerchant: ['rise', '#ff8a30', '#ffd060', '#ff5018'] }, tint = new Map(), warm = css => { let c = tint.get(css); if (!c) { const q = new THREE.Color(css); tint.set(css, c = [q.r * 1.7, q.g * 1.7, q.b * 1.7]); } return c; }, P0 = new THREE.Vector3();

/** a body's pictures: at = where the root of the wings is for picture * 8 + direction, in pixels beside the middle and above the feet; turn = how the back
 *  is turned against the figure; lies: 1 on the back, 2 on the face; does = [name of the move, what the wings do] */
const bodies = new Map();
export function frames(meta) {
  let q = bodies.get(meta.anims); if (q) return q; const s = PINS[meta.pin] || '', n = s.length / 5, cp = Math.cos(27 / 180 * Math.PI), sp = Math.sin(27 / 180 * Math.PI), c = i => s.charCodeAt(i) - 79; q = { at: new Int8Array(n * 16), turn: new Uint8Array(n), lies: new Uint8Array(n), does: [], n };
  for (let i = 0; i < n; i++) { const X = c(i * 5) / 2, Y = c(i * 5 + 1) / 2 + 20, Z = c(i * 5 + 2) / 2; q.turn[i] = +s[i * 5 + 3]; q.lies[i] = +s[i * 5 + 4]; for (let d = 0; d < 8; d++) { const a = d * TAU / 8, x = Math.cos(a), y = Math.sin(a); q.at[i * 16 + d * 2] = Math.round(X * x + Z * y); q.at[i * 16 + d * 2 + 1] = Math.round(Y * cp - (Z * x - X * y) * sp); } }
  const D = meta.pin?.startsWith('ride/') ? RIDE : DO; for (const k in meta.anims) { const a = meta.anims[k], w = Object.hasOwn(D, k) ? D[k] : STILL; for (let f = 0; f < a.frames; f++) q.does[a.start + f] = [k, w]; }
  bodies.set(meta.anims, q); return q; }

const VERT = () => /* glsl */`
uniform vec3 uPos; uniform vec4 uDim; uniform vec2 uSquash; uniform vec4 uPart[2]; uniform vec2 uAt[2]; varying vec2 vPx, vQ; varying vec3 vW; varying float vDepth;
/** where the wearer's own card stands at height y (VERT in sprite.js), and how deep it is there: in the picture, and in metres */
float evenAt(float y) { return max(0., (y + uDim.z * uSquash.y) * (uDim.y - uDim.z) / uDim.y); }
#ifndef DEPTH_PASS
vec2 deep(float y, float lift) {
  vec3 u = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]), f = vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]), p = uPos + vec3(0., (uDim.w > 0. ? max(y, 0.) : evenAt(y)) / max(.45, u.y), 0.);
  if (uDim.w > 0. && y < 0.) p += normalize(vec3(f.x, 0., f.z)) * -y / max(.3, f.y); vec4 q = viewMatrix * vec4(p + f * (.30 + .22 * uDim.w + lift), 1.); float d = -q.z; q = projectionMatrix * q; return vec2(q.z / q.w, d); }
#endif
void main() {
  // two small cards, as large as what is on them: position.z = which. Everything in pixels beside the middle and above the feet of the wearer. A row of corners stands at the feet, see VERT in sprite.js
  int i = position.z < .5 ? 0 : 1; vec4 c = uPart[i]; float top = uAt[i].y, low = top - c.w, h = position.y < .25 ? low : position.y > .75 ? top : clamp(0., low, top);
  vQ = vec2(uAt[i].x + position.x * c.z, h); vPx = c.xy + vec2(position.x * c.z, top - h); float x = vQ.x / ${PX.toFixed(1)} * uSquash.x, y = h / ${PX.toFixed(1)} * uSquash.y, even = evenAt(y);
  #ifdef DEPTH_PASS
  vec3 s = normalize(vec3(uSun.x, 0., uSun.z)), r = cross(vec3(0., 1., 0.), s); vW = uPos + r * x + vec3(0., even * 1.04, 0.); vDepth = 0.; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.);
  #else
  vec3 r = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), u = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]), f = vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]);
  gl_Position = projectionMatrix * viewMatrix * vec4(uPos + r * x + u * y, 1.);
  vW = uPos + r * x + vec3(0., (uDim.w > 0. ? max(y, 0.) : even) / max(.45, u.y), 0.); if (uDim.w > 0. && y < 0.) vW += normalize(vec3(f.x, 0., f.z)) * -y / max(.3, f.y);
  // as deep as the wearer's card at the same height, and only a little behind or before it. That card has corners at its feet and at its two ends and is straight between them: so are we, else its back would show through the wings here and there, more so the nearer the camera
  float lift = i == 0 ? -LIFT : LIFT, end = y < 0. ? -uDim.z * uSquash.y : (uDim.y - uDim.z) * uSquash.y; vec2 a = deep(0., lift), q = abs(end) < 1e-3 ? a : mix(a, deep(end, lift), y / end); vDepth = q.y; gl_Position.z = q.x * gl_Position.w;
  #endif
}`;
const FRAG = /* glsl */`
uniform sampler2D tWing; uniform vec2 uSize; uniform vec4 uFlash, uIll; uniform vec3 uHot; uniform float uSolve; varying vec2 vPx, vQ; varying vec3 vW;
void main() {
  vec2 s = floor(vPx + .5), w = max(fwidth(vPx), vec2(1e-4)), p = s + clamp((vPx - s) / w, -.5, .5); vec4 t = texture2D(tWing, p / uSize); if (t.a < .5) discard;
  float melt = 1.; if (uSolve > 0.) { melt = texture2D(uNoise, floor(vQ) * .021).b * .8 + .2 * fract(sin(dot(floor(vQ), vec2(12.9898, 78.233))) * 43758.5453) - uSolve * 1.15 + .08; if (melt < 0.) discard; }
  #ifdef DEPTH_PASS
  gl_FragColor = vec4(1.);
  #else
  // what shines by itself is a little less than opaque in the sheet. Asked for the middle of the pixel, so that no edge of a pixel is taken for it
  float a = texture2D(tWing, (floor(vPx) + .5) / uSize).a, lit = step(.86, a) * step(a, .97); vec3 o = t.rgb * mix(1., .92, lit) / t.a, c = pow(o, vec3(1.12));
  float sh = shadowAt(vW, vec3(0., .4, 0.) + uSun * .6) * cloudAt(vW.xz); c *= uSunCol * .345 * mix(.08, 1., sh) + uSky * .50 + uBounce * .42 + min(glowAt(vW + vec3(0., .4, 0.), vec3(0., .5, 0.)) * .4, vec3(1.1)) + uNight * .06;
  float run = smoothstep(.45, 1., sin((abs(vQ.x) * .8 - vQ.y) * .085 - uTime * 1.7));   // a slow gleam from the root out to the tips
  float tame = 1. - .5 * smoothstep(.5, .95, dot(o, vec3(.3, .6, .1)));   // what is nearly white already must not burn out: its feathers are still to be seen by day
  c = mix(c, max(c, (o * o * (.35 + .9 * run) + o * (1.25 + .55 * run)) * tame), lit); c = mix(c, dot(c, vec3(.3, .55, .15)) * uIll.rgb, uIll.a); c = c * (1. + 1.6 * uFlash.a) + uFlash.rgb * uFlash.a * .08 * mix(1., .35, uNight);
  c = mix(uHot * 2.2, c, smoothstep(.0, .12, melt)); gl_FragColor = vec4(c, vDepth);
  #endif
}`;
let geo = null; const v = x => ({ value: x });
/** two cards with three rows of corners each */
function cards() { if (geo) return geo; const p = [], n = []; for (let z = 0; z < 2; z++) { const o = p.length / 3; for (const y of [0, 0.5, 1]) p.push(0, y, z, 1, y, z); for (const r of [0, 2]) n.push(o + r, o + r + 1, o + r + 3, o + r, o + r + 3, o + r + 2); } geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setIndex(n); return geo; }

/** everybody with the same pair shares one picture; a while after the last of them is gone it leaves the graphics card (and comes back by itself when it is wanted again) */
const users = new Map(), hold = t => users.set(t, (users.get(t) || 0) + 1), free = t => { users.set(t, users.get(t) - 1); setTimeout(() => { if (!users.get(t)) { users.delete(t); t.dispose(); } }, 4000); };

export class Wings {
  /** S = the sprite of the wearer: its place, its light and its melting away are ours too. lift = how far before and behind him: a cloak is nearer to him than wings */
  constructor(S, lift = '.03') {
    const { uPos, uDim, uSquash, uFlash, uIll, uHot, uSolve } = S.u, own = { uPos, uDim, uSquash, uFlash, uIll, uHot, uSolve, tWing: v(null), uSize: v(new THREE.Vector2(1, 1)) }, part = () => ({ uPart: v([new THREE.Vector4(), new THREE.Vector4()]), uAt: v([new THREE.Vector2(), new THREE.Vector2()]) }); this.u = own; this.a = part(); this.b = part(); this.S = S;
    const make = (at, o) => { const m = new THREE.Mesh(cards(), material({ vert: VERT(), frag: FRAG, uniforms: { ...own, ...at }, defines: { LIFT: lift }, side: THREE.DoubleSide, ...o })); m.frustumCulled = false; m.visible = false; return m; }; this.mesh = make(this.a); this.shadow = make(this.b, { depth: true }); S.mesh.parent.add(this.mesh); S.shadow.parent.add(this.shadow);
    this.id = this.tex = null; this.k = 'idle'; this.t = Math.random(); this.was = ''; this.way = 1; this.next = ''; this.time = 0; this.d = 0; this.f = 0; this.x = this.y = 0; }
  /** w = { id, tex, meta } (look.js) or null; body = the cut list of whoever wears them */
  set(w, body) { if (this.tex !== (w?.tex || null)) { if (w) hold(w.tex); if (this.tex) free(this.tex); this.tex = w?.tex || null; } this.id = w?.id || null; if (w) { this.meta = w.meta; this.body = frames(body); if (!this.body.n) this.id = null; this.u.tWing.value = w.tex; this.u.uSize.value.set(w.tex.image.width, w.tex.image.height); } this.on = this.S.on; }
  set on(on) { this.mesh.visible = this.shadow.visible = on && !!this.id; }
  /** the next moment of the wings for picture frame of the body */
  step(frame) {
    const now = U.uTime.value, dt = clamp(now - this.time, 0, 0.1), A = this.meta.anims, [name, [want, speed, stroke]] = this.body.does[frame] || ['', STILL], flat = FLAT[this.body.lies[frame]], long = k => A[k].frames / A[k].fps; this.time = now;
    const go = (k, u = 0) => { this.k = k; this.t = u; }; if (stroke && name !== this.was && !SHUT[this.k] && this.k !== 'open' && !(this.k === 'beat' && this.t < 0.6)) go('beat'); this.was = name; if (flat) { go(flat); return; }
    this.t += dt * (this.k === 'beat' || this.k === 'open' ? 1 : speed) / long(this.k);   // t: 0..1 inside a move
    if (this.k === 'open') { if (!!SHUT[want] === (this.way > 0)) { this.way = -this.way; this.t = 1 - Math.min(1, this.t); } if (this.t < 1) return; go(want); return; }
    if (this.k === 'beat') { if (this.t < 1 && !SHUT[want] && want !== 'dash') return; if (!SHUT[want]) { go(want); return; } }
    if (!!SHUT[want] !== !!SHUT[this.k]) { this.way = SHUT[want] ? -1 : 1; go('open'); return; } if (this.k !== want) this.k = want; /* at the same point of its round */ this.t %= 1; }
  /** picture frame of the body seen from dir, and from the sun. at, sunAt: where the middle and the feet of the body are, for whoever sits on something */
  show(frame, dir, sunDir, at = NONE, sunAt = at) {
    if (!this.id) return; this.step(frame); const a = this.meta.anims[this.k], n = a.frames, i = a.start + Math.min(n - 1, Math.floor(clamp(this.k === 'open' && this.way < 0 ? 0.999 - this.t : this.t) * n)), C = this.meta.cut, H = this.meta.half, B = this.body, turn = B.turn[frame];
    const put = (q, d, o) => { const x = o[0] + B.at[frame * 16 + d * 2], y = o[1] + B.at[frame * 16 + d * 2 + 1], w = (d + turn) % 8; for (const j of [0, 1]) { const k = ((i + j * H) * 8 + w) * 6, none = C[k + 2] < 2 && C[k + 3] < 2; q.uPart.value[j].set(C[k], C[k + 1], none ? 0 : C[k + 2], none ? 0 : C[k + 3]); q.uAt.value[j].set(x + C[k + 4] - RX, y + RY - C[k + 5]); } return [x, y, w]; };
    [this.x, this.y, this.d] = put(this.a, dir, at); put(this.b, sunDir, sunAt); this.f = i; }
  /** some place on the wings, for a feather that falls or an ember that rises; false = nothing of them to be seen */
  spot(yaw, out, r = Math.random) { if (!this.mesh.visible) return false; const j = +(r() < 0.5), c = this.a.uPart.value[j].z > 6 ? j : 1 - j, P = this.a.uPart.value[c], O = this.a.uAt.value[c]; if (P.z < 6) return false; const x = (O.x + P.z * (0.12 + 0.76 * r())) / PX, y = (O.y - P.w * (0.15 + 0.6 * r())) / PX, p = this.S.pos; out.set(p.x + Math.cos(yaw) * x, p.y + y, p.z - Math.sin(yaw) * x); return true; }
  /** one or two small things a second leave the wings (the effects let about half of the sparks through), more while they beat. They stay behind the wearer's back and never hide anybody */
  dust(dt, yaw, vfx, much = 1) {
    const q = DUST[this.id?.replace(/wing\d?$/, '')], r = Math.random; if (!q || this.u.uSolve.value > 0.3 /* somebody who hides */ || !(r() < dt * much * (SHUT[this.k] || this.k === 'back' || this.k === 'face' ? 1.5 : this.k === 'idle' ? 5 : 11)) || !this.spot(yaw, P0)) return; const c = warm(q[1 + Math.floor(r() * (q.length - 1))]), way = q[0], s = (r() - 0.5);
    if (way === 'fall') vfx.spark(P0.x, P0.y, P0.z, s * 0.5, -0.16 - r() * 0.2, (r() - 0.5) * 0.5, c, 0.034 + r() * 0.018, 0.9 + r() * 0.6, { g: 0.5, drag: 1.6 }); else if (way === 'rise') vfx.spark(P0.x, P0.y, P0.z, s * 0.3, 0.45 + r() * 0.5, (r() - 0.5) * 0.3, c, 0.03 + r() * 0.02, 0.6 + r() * 0.5, { drag: 0.8 }); else if (way === 'snap') vfx.spark(P0.x, P0.y, P0.z, s * 1.6, r() * 0.9, (r() - 0.5) * 1.6, c, 0.032, 0.22 + r() * 0.16, { drag: 3 }); else vfx.spark(P0.x, P0.y, P0.z, s * 0.16, 0.08, (r() - 0.5) * 0.16, c, 0.026 + r() * 0.022, 0.8 + r() * 0.7, { drag: 0.6 }); }
  remove() { if (this.tex) free(this.tex); this.tex = null; for (const m of [this.mesh, this.shadow]) { m.parent?.remove(m); m.material.dispose(); } this.id = null; }
}
const NONE = [0, 0];

/** for flat pictures: which picture of a pair goes with picture f of a body's move, and where its root is: [picture under the body, picture over it, x, y] */
export function flatly(meta, body, anim, f, d) { const B = frames(body), a = body.anims[anim] || body.anims.idle, i = a.start + f % a.frames, lies = FLAT[B.lies[i]], w = B.does[i]?.[1] || STILL, A = meta.anims[lies || (w[2] ? 'beat' : w[0])], j = (A.start + f % A.frames) * 8 + (d + B.turn[i]) % 8; return [j, j + meta.half * 8, B.at[i * 16 + d * 2] - RX, B.at[i * 16 + d * 2 + 1] + RY]; }
