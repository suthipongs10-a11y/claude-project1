// Shadow maps and post-processing: bloom, tilt-shift depth of field, filmic grade.
import * as THREE from 'three';
import { U, SUN } from './shading.js';

const BIAS = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
function shadowTarget(size) {
  const t = new THREE.WebGLRenderTarget(size, size, { depthBuffer: true, generateMipmaps: false, format: THREE.RedFormat /* the colour is never read */ }); t.depthTexture = new THREE.DepthTexture(size, size, THREE.UnsignedIntType); t.depthTexture.compareFunction = THREE.LessEqualCompare; t.depthTexture.minFilter = t.depthTexture.magFilter = THREE.LinearFilter; return t; }
function sunCamera(half) { const c = new THREE.OrthographicCamera(-half, half, half, -half, 1, 220); c.up.set(0, 1, 0); return c; }
function aim(cam, target, out) { cam.position.copy(target).addScaledVector(SUN, 110); cam.lookAt(target); cam.updateMatrixWorld(); cam.updateProjectionMatrix(); out.copy(BIAS).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse); }

const FS_VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const pass = (frag, uniforms, defines = {}) => new THREE.ShaderMaterial({ vertexShader: FS_VERT, fragmentShader: 'varying vec2 vUv;\n' + frag, uniforms, defines, depthTest: false, depthWrite: false });

export class Pipeline {
  constructor(renderer, q) {
    this.lens = true; /* false: everything is sharp, far and near (power.js) */ this.r = renderer; this.q = q; this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.qs = new THREE.Scene(); this.qs.add(this.quad); this.qc = new THREE.Camera();
    this.sunRT = [shadowTarget(q.shadow), shadowTarget(q.shadow)]; this.sunCam = sunCamera(74); [U.uShadow.value, U.uShadow2.value] = this.sunRT.map(t => t.depthTexture); U.uShadowTexel.value = 1 / q.shadow;
    this.dynRT = shadowTarget(512); this.dynCam = sunCamera(11); U.uDyn.value = this.dynRT.depthTexture; this.dynScene = new THREE.Scene();
    const v = x => ({ value: x }), T = () => v(null);
    this.mBright = pass(`uniform sampler2D t; uniform vec2 px; void main() { vec3 c = vec3(0.); float w = 0.; for (int i = 0; i < 4; i++) { vec2 o = vec2(float(i % 2) * 2. - 1., float(i / 2) * 2. - 1.); vec3 s = clamp(texture2D(t, vUv + o * px).rgb, 0., 12.); float k = 1. / (1. + max(s.r, max(s.g, s.b))); c += s * k; w += k; } c /= w; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(.75, 2.1, l), 1.); }`, { t: T(), px: v(new THREE.Vector2()) });
    this.mDown = pass(`uniform sampler2D t; uniform vec2 px; void main() { vec3 c = texture2D(t, vUv).rgb * .25; c += (texture2D(t, vUv + px * vec2(1.4, .6)).rgb + texture2D(t, vUv + px * vec2(-1.4, -.6)).rgb + texture2D(t, vUv + px * vec2(-.6, 1.4)).rgb + texture2D(t, vUv + px * vec2(.6, -1.4)).rgb) * .1875; gl_FragColor = vec4(c, 1.); }`, { t: T(), px: v(new THREE.Vector2()) });
    this.mUp = pass(`uniform sampler2D t, b; uniform vec2 px; void main() { vec3 c = texture2D(t, vUv).rgb * 4.; for (int i = 0; i < 4; i++) { float a = float(i) * 1.5708; vec2 o = vec2(cos(a), sin(a)); c += texture2D(t, vUv + o * px * 1.5).rgb * 2. + texture2D(t, vUv + vec2(o.x - o.y, o.x + o.y) * px * 1.1).rgb; } gl_FragColor = vec4(texture2D(b, vUv).rgb + c / 16., 1.); }`, { t: T(), b: T(), px: v(new THREE.Vector2()) });
    const COC = `uniform float uFocus, uScale; float coc(float d) { float k = d - uFocus; return k > 0. ? clamp((k - 4.5 * uScale) / (18. * uScale), 0., 1.) : clamp((-k - 4. * uScale) / (9. * uScale), 0., 1.) * .8; }`;
    this.mHalf = pass(COC + `uniform sampler2D t; void main() { vec4 c = texture2D(t, vUv); gl_FragColor = vec4(clamp(c.rgb, 0., 6.), coc(c.a)); /* not min(): on some GPUs min(broken, 6) is 6, a white dot */ }`, { t: T(), uFocus: v(30), uScale: v(1) });
    this.mBlur = pass(`uniform sampler2D t; uniform vec2 px; uniform float uR; void main() { vec4 c0 = texture2D(t, vUv); float r = c0.a * uR; vec3 c = c0.rgb; float w = 1.; for (int i = 1; i < TAPS; i++) { float f = sqrt(float(i) / float(TAPS)), a = float(i) * 2.39996; vec4 s = texture2D(t, vUv + vec2(cos(a), sin(a)) * f * uR * px); float k = smoothstep(0., .25, s.a * uR - f * r + .15) * step(.004, s.a) + .0; k *= smoothstep(f * uR - 1.5, f * uR + .5, max(r, s.a * uR)); c += s.rgb * k; w += k; } gl_FragColor = vec4(c / w, c0.a); }`, { t: T(), px: v(new THREE.Vector2()), uR: v(9) }, { TAPS: q.taps });
    this.mFinal = pass(COC + `uniform sampler2D t, tB, tD; uniform float uTime, uAspect, uFade, uHurt, uNight, uFlash, uLens; uniform vec3 uFlashCol; uniform vec2 uSunUv;
      vec3 film(vec3 x) { return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
      void main() {
        vec4 s = texture2D(t, vUv); s.rgb = clamp(s.rgb, 0., 60.); vec4 d = texture2D(tD, vUv); float k = uLens * smoothstep(.02, .35, max(coc(s.a), d.a * .6)); vec3 c = mix(s.rgb, d.rgb, k);
        c += texture2D(tB, vUv).rgb * (.085 + .03 * uNight);
        vec2 p = (vUv - uSunUv) * vec2(uAspect, 1.); c += vec3(1., .74, .42) * .085 * (1. - uNight) * exp(-dot(p, p) * 1.1); c += uFlashCol * uFlash * (.35 + .65 * exp(-dot(vUv - .5, vUv - .5) * 5.));                       // warm haze from the sun side
        c = film(c * .80);
        float l = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(l), c, .98);
        c = mix(c, c * vec3(.86, 1.00, 1.10), (1. - smoothstep(0., .42, l)) * .55); c = mix(c, c * vec3(1.05, 1.01, .93), smoothstep(.35, .9, l));  // teal shadows, warm lights
        c = pow(c, vec3(1. / 2.2)); c = mix(c, c * c * (3. - 2. * c), .22);
        vec2 q = (vUv - .5) * vec2(mix(1., uAspect, .35), 1.); float vg = smoothstep(.98, .28, length(q)); c *= mix(.50, 1., vg);
        c = mix(c, vec3(.55, .05, .06), uHurt * (1. - vg * .85) * .8); c *= uFade;
        c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233)) + uTime) * 43758.5453) - .5) / 255.; gl_FragColor = vec4(c, 1.);
      }`, { t: T(), tB: T(), tD: T(), uFocus: v(30), uScale: v(1), uTime: U.uTime, uAspect: U.uAspect, uFade: v(1), uHurt: v(0), uNight: U.uNight, uFlash: v(0), uLens: v(1), uFlashCol: v(new THREE.Vector3(1, 1, 1)), uSunUv: v(new THREE.Vector2(0, 1)) });
  }
  resize(w, h) {
    this.w = w; this.h = h; for (const t of this.rts || []) t.dispose(); const mk = (w, h, o = {}) => new THREE.WebGLRenderTarget(Math.max(2, w | 0), Math.max(2, h | 0), { type: THREE.HalfFloatType, depthBuffer: false, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, ...o });
    this.main = mk(w, h, { depthBuffer: true, samples: this.q.msaa }); this.half = mk(w / 2, h / 2); this.blur = mk(w / 2, h / 2); this.dn = []; this.up = []; let a = w / 2, b = h / 2; for (let i = 0; i < 5; i++) { this.dn.push(mk(a, b)); if (i < 4) this.up.push(mk(a, b)); a /= 2; b /= 2; }
    this.rts = [this.main, this.half, this.blur, ...this.dn, ...this.up]; }
  /** a land never moves, so its shadows are drawn once, in two maps. at = where they look */
  bakeShadows(scene, at) {
    const back = [], vis = []; scene.traverse(o => { if (!o.isMesh) return; if (o.userData.depthMat) { back.push([o, o.material]); o.material = o.userData.depthMat; } else { vis.push([o, o.visible]); o.visible = false; } });
    const T = ['uShadow', 'uShadow2', 'uDyn'], keep = T.map(k => U[k].value); for (const k of T) U[k].value = null; [U.uShadowM, U.uShadowM2].forEach((m, i) => { aim(this.sunCam, new THREE.Vector3(at[i][0], 2, at[i][1]), m.value); this.r.setRenderTarget(this.sunRT[i]); this.r.clear(); this.r.render(scene, this.sunCam); }); this.r.setRenderTarget(null); T.forEach((k, i) => U[k].value = keep[i]);
    for (const [o, m] of back) o.material = m; for (const [o, v] of vis) o.visible = v; }
  draw(m, target) { this.quad.material = m; this.r.setRenderTarget(target); this.r.render(this.qs, this.qc); }
  render(scene, camera, focus, dist) {
    const r = this.r, F = this.mFinal.uniforms; aim(this.dynCam, U.uPlayer.value, U.uDynM.value); r.setRenderTarget(this.dynRT); r.clear(); r.render(this.dynScene, this.dynCam);
    r.setRenderTarget(this.main); r.clear(); r.render(scene, camera);
    const sc = dist / 28, px = (m, t) => m.uniforms.px.value.set(1 / t.width, 1 / t.height); this.mHalf.uniforms.t.value = this.main.texture; this.mHalf.uniforms.uFocus.value = F.uFocus.value = focus; this.mHalf.uniforms.uScale.value = F.uScale.value = sc; F.uLens.value = this.lens ? 1 : 0; if (this.lens) { this.draw(this.mHalf, this.half);
    this.mBlur.uniforms.t.value = this.half.texture; px(this.mBlur, this.half); this.mBlur.uniforms.uR.value = this.h / 1080 * 8.5; this.draw(this.mBlur, this.blur); }
    this.mBright.uniforms.t.value = this.main.texture; px(this.mBright, this.main); this.draw(this.mBright, this.dn[0]);
    for (let i = 1; i < 5; i++) { this.mDown.uniforms.t.value = this.dn[i - 1].texture; px(this.mDown, this.dn[i - 1]); this.draw(this.mDown, this.dn[i]); }
    for (let i = 3; i >= 0; i--) { const src = i === 3 ? this.dn[4] : this.up[i + 1]; this.mUp.uniforms.t.value = src.texture; this.mUp.uniforms.b.value = this.dn[i].texture; px(this.mUp, src); this.draw(this.mUp, this.up[i]); }
    F.t.value = this.main.texture; F.tB.value = this.up[0].texture; F.tD.value = this.blur.texture; this.draw(this.mFinal, null);
  }
}
