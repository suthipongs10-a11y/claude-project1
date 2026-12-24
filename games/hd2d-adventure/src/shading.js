// Shared uniforms, GLSL and material factory. Every world material uses the same sun, shadow,
// cloud, fog and see-through code, and writes view depth into alpha for the depth of field.
import * as THREE from 'three';
import { N, SIZE, HALF, world } from './map.js';
import { noise } from './util.js';

export const SUN = new THREE.Vector3(-0.60, 0.74, 0.34).normalize();
export const U = {
  uTime: { value: 0 }, uSun: { value: SUN }, uSunCol: { value: new THREE.Color(3.55, 2.72, 1.72) }, uSky: { value: new THREE.Color(0.42, 0.56, 0.78) }, uBounce: { value: new THREE.Color(0.32, 0.30, 0.17) },
  uFog: { value: new THREE.Color(0.52, 0.66, 0.74) }, uShadow: { value: null }, uShadowM: { value: new THREE.Matrix4() }, uShadowTexel: { value: 1 / 2048 },
  uDyn: { value: null }, uDynM: { value: new THREE.Matrix4() }, uNoise: { value: null }, uMap: { value: null }, uFlow: { value: null }, uHeight: { value: null },
  uPlayer: { value: new THREE.Vector3() }, uPView: { value: new THREE.Vector4(0, 0, 30, 1) }, uSee: { value: 0 }, uCamDist: { value: 30 }, uAspect: { value: 1.7 },
  uNight: { value: 0 }, uGlowN: { value: 0 }, uGlowP: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) }, uGlowC: { value: Array.from({ length: 8 }, () => new THREE.Vector3()) },
  tGrass: { value: null }, tGrassN: { value: null }, tDirt: { value: null }, tDirtN: { value: null }, tRock: { value: null }, tRockN: { value: null }, tWood: { value: null }, tWoodN: { value: null }, tLeaf: { value: null },
};

export const COMMON = /* glsl */`
uniform float uTime, uShadowTexel, uSee, uCamDist, uAspect, uNight; uniform vec3 uSun, uSunCol, uSky, uBounce, uFog, uPlayer; uniform vec4 uPView;
uniform mat4 uShadowM, uDynM; uniform sampler2D uNoise, uMap;
#define MAPUV(p) (((p) + ${HALF.toFixed(1)}) / ${SIZE.toFixed(1)})
float sat(float v) { return clamp(v, 0., 1.); }
// falling edges (a > b) are undefined for the built-in, and used all over these shaders
float ss(float a, float b, float x) { float t = clamp((x - a) / (b - a), 0., 1.); return t * t * (3. - 2. * t); }
#define smoothstep ss
float macro(vec2 p) { return texture2D(uNoise, p * .0105).r * .65 + texture2D(uNoise, p * .041 + .3).g * .35; }
`;
export const FRAG = /* glsl */`
uniform highp sampler2DShadow uShadow, uDyn;
varying float vDepth;
float shadowAt(vec3 p, vec3 n) {
  float ndl = sat(dot(n, uSun)); p += n * (.05 + .10 * (1. - ndl)) + uSun * .04;
  vec3 c = (uShadowM * vec4(p, 1.)).xyz; float s = 1.;
  // leaves sway, so their baked shadow does too
  c.xy += (texture2D(uNoise, p.xz * .045 + uTime * vec2(.017, .011)).ba - .5) * .0016;
  if (c.x > 0. && c.y > 0. && c.x < 1. && c.y < 1.) {
    float t = uShadowTexel; s = 0.;
    s += texture(uShadow, vec3(c.xy + vec2(-.4, -1.2) * t, c.z)); s += texture(uShadow, vec3(c.xy + vec2(1.2, -.4) * t, c.z));
    s += texture(uShadow, vec3(c.xy + vec2(.4, 1.2) * t, c.z)); s += texture(uShadow, vec3(c.xy + vec2(-1.2, .4) * t, c.z)); s *= .25;
  }
  vec3 d = (uDynM * vec4(p, 1.)).xyz;
  if (d.x > 0. && d.y > 0. && d.x < 1. && d.y < 1. && d.z < 1.) s = min(s, texture(uDyn, d));
  return s;
}
float cloudAt(vec2 p) { float c = texture2D(uNoise, p * .0052 + uTime * vec2(.0021, .0013)).r; return mix(.50, 1., smoothstep(.40, .56, c)); }
// up to eight moving lights: auras, blades, explosions
uniform int uGlowN; uniform vec4 uGlowP[8]; uniform vec3 uGlowC[8];
vec3 glowAt(vec3 p, vec3 n) {
  vec3 g = vec3(0.);
  for (int i = 0; i < 8; i++) { if (i >= uGlowN) break; vec3 d = uGlowP[i].xyz - p; float q = dot(d, d) / (uGlowP[i].w * uGlowP[i].w); if (q < 1.) g += uGlowC[i] * (1. - q) * (1. - q) * (.4 + .6 * sat(dot(n, d) * inversesqrt(dot(d, d) + .01))); }
  return g;
}
#define ambient(n) (mix(uBounce, uSky, (n).y * .5 + .5) + glowAt(vW, n))
// dithered hole in whatever stands between the camera and the hero
void seeThrough(vec3 wp) {
  #ifndef DEPTH_PASS
  if (uSee > .01 && vDepth < uPView.z - .9 && wp.y > uPlayer.y + .55) {
    vec2 q = (gl_FragCoord.xy / uPView.w - uPView.xy); float r = length(q) / (.19 * uSee);
    float d = fract(dot(floor(gl_FragCoord.xy * .5), vec2(.7548776, .5698403)));
    if (r < .72 + d * .28) discard;
  }
  #endif
}
vec3 fogged(vec3 c, vec3 wp) {
  float d = max(0., vDepth - uCamDist - 14.); float f = 1. - exp(-d * .0085 * mix(1.25, .7, sat(wp.y / 14.)));
  return mix(c, uFog, f * .92);
}
vec4 finish(vec3 c, vec3 wp) { return vec4(fogged(c, wp), vDepth); }
`;

/** light that adds up, and leaves the stored depth alone. Alpha says how much of the scene behind it is held back, which keeps the colour rich in full daylight */
export const ADD_BLEND = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
const DAY = { uSunCol: [3.55, 2.72, 1.72], uSky: [0.42, 0.56, 0.78], uBounce: [0.32, 0.30, 0.17], uFog: [0.52, 0.66, 0.74] }, NIGHT = { uSunCol: [0.36, 0.58, 1.18], uSky: [0.085, 0.14, 0.31], uBounce: [0.04, 0.06, 0.11], uFog: [0.035, 0.07, 0.15] };
/** 0 = midday, 1 = moonlight */
export function setMood(k) { U.uNight.value = k; for (const n in DAY) U[n].value.setRGB(...DAY[n].map((v, i) => v + (NIGHT[n][i] - v) * k)); }

const loader = new THREE.TextureLoader();
export async function loadTexture(url, { srgb = true, nearest = true, repeat = true, mips = true, flipY = false } = {}) {
  const t = await loader.loadAsync(url); t.flipY = flipY; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = t.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.magFilter = nearest ? THREE.NearestFilter : THREE.LinearFilter;
  t.minFilter = mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.generateMipmaps = mips; t.anisotropy = 4; return t;
}
const dataTex = (d, w, h, f, type, wrap) => { const t = new THREE.DataTexture(d, w, h, f, type); t.magFilter = t.minFilter = THREE.LinearFilter; t.wrapS = t.wrapT = wrap || THREE.ClampToEdgeWrapping; t.needsUpdate = true; return t; };

export function buildDataTextures() {
  U.uMap.value = dataTex(world.mapTex, N, N, THREE.RGBAFormat, THREE.UnsignedByteType); U.uFlow.value = dataTex(world.flowTex, N, N, THREE.RGBAFormat, THREE.UnsignedByteType);
  const h = new Uint16Array(N * N); for (let i = 0; i < h.length; i++) h[i] = THREE.DataUtils.toHalfFloat(world.height[i]);
  U.uHeight.value = dataTex(h, N, N, THREE.RedFormat, THREE.HalfFloatType);
  // four independent tiling noises
  const S = 256, d = new Uint8Array(S * S * 4), per = (x, y, f, o) => { // blend four shifted copies so the edges meet
    const u = x / S, v = y / S, a = (i, j) => noise((u + i) * f + o, (v + j) * f + o * 1.7); return a(0, 0) * (1 - u) * (1 - v) + a(-1, 0) * u * (1 - v) + a(0, -1) * (1 - u) * v + a(-1, -1) * u * v; };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const k = (y * S + x) * 4; for (let c = 0; c < 4; c++) { const o = c * 31.7 + 3, f = [5, 9, 14, 14][c]; d[k + c] = Math.max(0, Math.min(255, 128 + 118 * (per(x, y, f, o) + 0.5 * per(x, y, f * 2, o + 5) + 0.25 * per(x, y, f * 4, o + 9)))); } }
  const t = dataTex(d, S, S, THREE.RGBAFormat, THREE.UnsignedByteType, THREE.RepeatWrapping); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; U.uNoise.value = t;
}

/** builds a material; pass depth:true for the matching shadow-pass version */
export function material({ vert, frag, uniforms = {}, defines = {}, depth = false, ...opt }) {
  return new THREE.ShaderMaterial({ uniforms: { ...U, ...uniforms }, defines: depth ? { ...defines, DEPTH_PASS: 1 } : defines, vertexShader: COMMON + vert, fragmentShader: COMMON + FRAG + frag, ...opt });
}
/** colour + depth pair; the depth version is swapped in while the shadow map renders */
export function withShadow(mesh, def) { mesh.material = material(def); mesh.userData.depthMat = material({ ...def, depth: true, transparent: false, side: THREE.DoubleSide }); return mesh; }
