// Shared uniforms, GLSL and material factory. Every world material uses the same sun, shadow,
// cloud and fog code, and writes view depth into alpha for the depth of field.
import * as THREE from 'three';
import { NX, NZ, X0, Z0, SX, SZ, world } from './map.js';
import { noise } from './util.js';
import { THEMES } from './themes.js';

export const SUN = new THREE.Vector3(-0.60, 0.74, 0.34).normalize();
export const U = {
  uTime: { value: 0 }, uSun: { value: SUN }, uSunCol: { value: new THREE.Color(3.55, 2.72, 1.72) }, uSky: { value: new THREE.Color(0.42, 0.56, 0.78) }, uBounce: { value: new THREE.Color(0.32, 0.30, 0.17) },
  uFog: { value: new THREE.Color(0.52, 0.66, 0.74) }, uShadow: { value: null }, uShadowM: { value: new THREE.Matrix4() }, uShadowTexel: { value: 1 / 2048 }, uShadow2: { value: null }, uShadowM2: { value: new THREE.Matrix4() },
  uDyn: { value: null }, uDynM: { value: new THREE.Matrix4() }, uNoise: { value: null }, uMap: { value: null }, uFlow: { value: null }, uHeight: { value: null },
  uPlayer: { value: new THREE.Vector3() }, uCamDist: { value: 30 }, uAspect: { value: 1.7 },
  uNight: { value: 0 }, uGlowN: { value: 0 }, uGlowP: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) }, uGlowC: { value: Array.from({ length: 8 }, () => new THREE.Vector3()) },
  tGrass: { value: null }, tGrassN: { value: null }, tDirt: { value: null }, tDirtN: { value: null }, tRock: { value: null }, tRockN: { value: null }, tWood: { value: null }, tWoodN: { value: null }, tLeaf: { value: null },
};
for (const [k, v] of Object.entries(THEMES.home)) if (k[0] === 'u') U[k] = { value: Array.isArray(v) ? (v.length > 3 ? new THREE.Vector4(...v) : new THREE.Vector3(...v)) : v };

export const COMMON = /* glsl */`
uniform float uTime, uShadowTexel, uCamDist, uAspect, uNight; uniform vec3 uSun, uSunCol, uSky, uBounce, uFog, uPlayer;
uniform vec4 uCover; uniform vec3 uZenith, uCloudC, uDirtT, uRockT, uBlade0, uBlade1, uBlade2, uDeep, uShallow, uFoamC; uniform float uFogK, uCoverK, uIce, uVein, uRipple, uLiq, uSea;   // what the land looks like: themes.js
uniform mat4 uShadowM, uShadowM2, uDynM; uniform sampler2D uNoise, uMap;
#define MAPUV(p) (((p) - vec2(${X0.toFixed(1)}, ${Z0.toFixed(1)})) / vec2(${SX.toFixed(1)}, ${SZ.toFixed(1)}))
float sat(float v) { return clamp(v, 0., 1.); }
// falling edges (a > b) are undefined for the built-in, and used all over these shaders
float ss(float a, float b, float x) { float t = clamp((x - a) / (b - a), 0., 1.); return t * t * (3. - 2. * t); }
#define smoothstep ss
float macro(vec2 p) { return texture2D(uNoise, p * .0105).r * .65 + texture2D(uNoise, p * .041 + .3).g * .35; }
`;
export const FRAG = /* glsl */`
uniform highp sampler2DShadow uShadow, uShadow2, uDyn;
varying float vDepth;
bool inMap(vec3 c) { return c.x > .002 && c.y > .002 && c.x < .998 && c.y < .998; }
float sunMap(highp sampler2DShadow m, vec3 c) { float t = uShadowTexel; return (texture(m, vec3(c.xy + vec2(-.4, -1.2) * t, c.z)) + texture(m, vec3(c.xy + vec2(1.2, -.4) * t, c.z)) + texture(m, vec3(c.xy + vec2(.4, 1.2) * t, c.z)) + texture(m, vec3(c.xy + vec2(-1.2, .4) * t, c.z))) * .25; }
float shadowAt(vec3 p, vec3 n) {
  float ndl = sat(dot(n, uSun)); p += n * (.05 + .10 * (1. - ndl)) + uSun * .04;
  vec3 c = (uShadowM * vec4(p, 1.)).xyz; float s = 1.;
  // leaves sway, so their baked shadow does too
  c.xy += (texture2D(uNoise, p.xz * .045 + uTime * vec2(.017, .011)).ba - .5) * .0016;
  if (inMap(c)) s = sunMap(uShadow, c); else { c = (uShadowM2 * vec4(p, 1.)).xyz; if (inMap(c)) s = sunMap(uShadow2, c); }   // one map for the island, one for the plain and the city
  vec3 d = (uDynM * vec4(p, 1.)).xyz;
  if (d.x > 0. && d.y > 0. && d.x < 1. && d.y < 1. && d.z < 1.) s = min(s, texture(uDyn, d));
  return s;
}
// under the sea there are no clouds: the light that comes down through the waves draws a slow net on everything
float causticAt(vec2 p) { vec2 q = p + (texture2D(uNoise, p * .013 + uTime * vec2(.0016, -.0011)).ba - .5) * 5.; float a = texture2D(uNoise, q * .021 + uTime * vec2(.0030, .0019)).r, b = texture2D(uNoise, q * .026 - uTime * vec2(.0022, .0027) + .37).g; float l = 1. - abs(a - b) * 6.5; return .74 + .95 * smoothstep(.35, 1., l) * smoothstep(.2, .8, l); }
float cloudAt(vec2 p) { if (uSea > 0.) return mix(1., causticAt(p), uSea); float c = texture2D(uNoise, p * .0052 + uTime * vec2(.0021, .0013)).r; return mix(.50, 1., smoothstep(.40, .56, c)); }
// up to eight moving lights: auras, blades, explosions
uniform int uGlowN; uniform vec4 uGlowP[8]; uniform vec3 uGlowC[8];
vec3 glowAt(vec3 p, vec3 n) {
  vec3 g = vec3(0.);
  for (int i = 0; i < 8; i++) { if (i >= uGlowN) break; vec3 d = uGlowP[i].xyz - p; float q = dot(d, d) / (uGlowP[i].w * uGlowP[i].w); if (q < 1.) g += uGlowC[i] * (1. - q) * (1. - q) * (.4 + .6 * sat(dot(n, d) * inversesqrt(dot(d, d) + .01))); }
  return g;
}
#define ambient(n) (mix(uBounce, uSky, (n).y * .5 + .5) + glowAt(vW, n))
vec3 fogged(vec3 c, vec3 wp) {
  float d = max(0., vDepth - uCamDist - 14.); float f = 1. - exp(-d * .0085 * uFogK * mix(1.25, .7, sat(wp.y / 14.)));
  return mix(c, uFog, f * .92);
}
// clamped, so that no material can hand a broken number to the blur and the bloom
vec4 finish(vec3 c, vec3 wp) { return vec4(clamp(fogged(c, wp), 0., 60.), vDepth); }
`;

/** light that adds up, and leaves the stored depth alone. Alpha says how much of the scene behind it is held back, which keeps the colour rich in full daylight */
export const ADD_BLEND = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
let DAY = THEMES.home.day, NIGHT = THEMES.home.night, dusk = 0, mood = 0;
/** 0 = midday, 1 = moonlight */
export function setMood(k) { mood = k; U.uNight.value = Math.max(k, dusk); for (const n in DAY) U[n].value.setRGB(...DAY[n].map((v, i) => v + (NIGHT[n][i] - v) * k)); }

/** the light and the colours of another land */
export function setTheme(T) { SUN.set(...(T.sun || [-0.60, 0.74, 0.34])).normalize(); DAY = T.day; NIGHT = T.night; dusk = T.dusk; for (const k in T) if (k[0] === 'u') { if (Array.isArray(T[k])) U[k].value.set(...T[k]); else U[k].value = T[k]; } setMood(mood); }

const loader = new THREE.TextureLoader();
export async function loadTexture(url, { srgb = true, nearest = true, repeat = true, mips = true, flipY = false } = {}) {
  const t = await loader.loadAsync(url); t.flipY = flipY; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = t.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.magFilter = nearest ? THREE.NearestFilter : THREE.LinearFilter;
  t.minFilter = mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.generateMipmaps = mips; t.anisotropy = 4; return t;
}
const dataTex = (d, w, h, f, type, wrap) => { const t = new THREE.DataTexture(d, w, h, f, type); t.magFilter = t.minFilter = THREE.LinearFilter; t.wrapS = t.wrapT = wrap || THREE.ClampToEdgeWrapping; t.needsUpdate = true; return t; };

/** the land as pictures the shaders can read */
export function buildDataTextures() {
  U.uMap.value = dataTex(world.mapTex, NX, NZ, THREE.RGBAFormat, THREE.UnsignedByteType); U.uFlow.value = dataTex(world.flowTex, NX, NZ, THREE.RGBAFormat, THREE.UnsignedByteType);
  const h = new Uint16Array(NX * NZ); for (let i = 0; i < h.length; i++) h[i] = THREE.DataUtils.toHalfFloat(world.height[i]);
  U.uHeight.value = dataTex(h, NX, NZ, THREE.RedFormat, THREE.HalfFloatType);
  if (!U.uNoise.value) buildNoise(); return [U.uMap.value, U.uFlow.value, U.uHeight.value];
}
function buildNoise() { // four independent tiling noises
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
