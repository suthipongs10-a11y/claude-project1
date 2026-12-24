// Camera-facing pixel sprites that sit in the 3D world: depth and light come from an upright
// card at the feet, so they never sink into walls and still catch real shadows.
import * as THREE from 'three';
import { material, SUN } from './shading.js';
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
  vW = uPos + r * x + vec3(0., max(y, 0.) / max(.45, u.y), 0.); vec4 q = viewMatrix * vec4(vW + f * .30, 1.); vDepth = -q.z; q = projectionMatrix * q; gl_Position.z = q.z / q.w * gl_Position.w;
  #endif
}`;
const FRAG = /* glsl */`
uniform sampler2D tSheet; uniform vec2 uSheet; uniform vec4 uFlash; varying vec2 vPx; varying vec3 vW;
void main() {
  // texel-snapped bilinear: hard pixels, but no shimmer at fractional zoom
  vec2 s = floor(vPx + .5), w = max(fwidth(vPx), vec2(1e-4)), p = s + clamp((vPx - s) / w, -.5, .5); vec4 t = texture2D(tSheet, p / uSheet); if (t.a < .5) discard;
  #ifdef DEPTH_PASS
  gl_FragColor = vec4(1.);
  #else
  vec3 c = t.rgb / t.a; float sh = shadowAt(vW, vec3(0., .4, 0.) + uSun * .6) * cloudAt(vW.xz);
  c = pow(c, vec3(1.12)); vec3 L = uSunCol * .345 * mix(.08, 1., sh) + uSky * .50 + uBounce * .42; c = mix(c * L, uFlash.rgb, uFlash.a); gl_FragColor = vec4(c, vDepth);
  #endif
}`;
export class Sprite {
  constructor(tex, { fw, fh, base, cols }, scene, dyn) {
    this.cols = cols; this.fw = fw; this.fh = fh; const s = 1 / PX, img = tex.image; this.u = { uPos: { value: new THREE.Vector3() }, uDim: { value: new THREE.Vector4(fw * s, fh * s, (fh - base) * s, 0) }, uSquash: { value: new THREE.Vector2(1, 1) }, tSheet: { value: tex }, uSheet: { value: new THREE.Vector2(img.width, img.height) }, uFlash: { value: new THREE.Vector4(1, 1, 1, 0) } };
    const g = Sprite.geo ||= new THREE.PlaneGeometry(1, 1); this.a = { value: new THREE.Vector4(0, 0, fw, fh) }; this.b = { value: new THREE.Vector4(0, 0, fw, fh) };
    this.mesh = new THREE.Mesh(g, material({ vert: VERT, frag: FRAG, uniforms: { ...this.u, uCell: this.a } })); this.shadow = new THREE.Mesh(g, material({ vert: VERT, frag: FRAG, uniforms: { ...this.u, uCell: this.b }, depth: true, side: THREE.DoubleSide })); this.mesh.frustumCulled = this.shadow.frustumCulled = false; this.pos = this.u.uPos.value; scene.add(this.mesh); dyn.add(this.shadow); this.dir = 0; this.sunDir = 0; }
  static quant(theta, prev) { // nearest of 8 directions, with hysteresis so it does not flicker on a boundary
    const t = theta / (TAU / 8); let d = t - prev; d -= Math.round(d / 8) * 8; return Math.abs(d) < 0.62 ? prev : ((Math.round(t) % 8) + 8) % 8; }
  show(frame, heading, camYaw) { this.dir = Sprite.quant(heading - camYaw, this.dir); this.sunDir = Sprite.quant(heading - Math.atan2(SUN.x, SUN.z), this.sunDir); const put = (v, d) => { const i = frame * 8 + d; v.x = (i % this.cols) * this.fw; v.y = Math.floor(i / this.cols) * this.fh; }; put(this.a.value, this.dir); put(this.b.value, this.sunDir); }
  set visible(v) { this.mesh.visible = this.shadow.visible = v; }
}
