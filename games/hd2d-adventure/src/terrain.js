// Ground mesh, cliff walls, water surfaces and waterfalls.
import * as THREE from 'three';
import { X0, Z0, SX, SZ, CELL, NX, NZ, world, heightAt, sample, contour, normalOf, SEA, UPPER, SPRING, RIVER_HI, sdRegion, realm } from './map.js';
import { material, withShadow, U } from './shading.js';
import { clamp, lerp, smooth, noise, fbm, hash1, toLine } from './util.js';

const GROUND_VERT = /* glsl */`
varying vec3 vW, vN; varying float vDepth;
void main() { vW = position; vN = normal; vec4 mv = viewMatrix * vec4(position, 1.); vDepth = -mv.z; gl_Position = projectionMatrix * mv; }`;
// rock projected from the sides, shared by ground and cliff meshes
export const ROCK = /* glsl */`
uniform sampler2D tRock, tRockN;
vec3 rockTex(vec3 p, vec3 n, out vec3 nn) {
  vec3 w = pow(abs(n), vec3(4.)); w /= w.x + w.y + w.z; const float s = 1. / 7.;
  vec3 c = vec3(0.), b = vec3(0.);
  if (w.x > .05) { vec2 u = vec2(p.z, -p.y) * s; c += texture2D(tRock, u).rgb * w.x; vec2 m = texture2D(tRockN, u).xy * 2. - 1.; b += vec3(0., -m.y, m.x) * w.x; }
  if (w.y > .05) { vec2 u = p.xz * s; c += texture2D(tRock, u).rgb * w.y; vec2 m = texture2D(tRockN, u).xy * 2. - 1.; b += vec3(m.x, 0., m.y) * w.y; }
  if (w.z > .05) { vec2 u = vec2(p.x, -p.y) * s; c += texture2D(tRock, u).rgb * w.z; vec2 m = texture2D(tRockN, u).xy * 2. - 1.; b += vec3(m.x, -m.y, 0.) * w.z; }
  nn = normalize(n + b * .85); return c * uRockT;
}`;
export const GRASSTEX = /* glsl */`
uniform sampler2D tGrass, tGrassN;
vec3 grassTex(vec2 p, out vec3 nm) {
  vec2 u = p / 12.8, u2 = mat2(.8, .6, -.6, .8) * p / 21.; float m = macro(p);
  nm = texture2D(tGrassN, u).xyz; vec3 c = mix(texture2D(tGrass, u).rgb, texture2D(tGrass, u2).rgb, smoothstep(.42, .58, m));
  c *= mix(vec3(.80, .78, .80), vec3(1.34, 1.08, .92), smoothstep(.30, .70, m));
  // sand, snow, ash and dead grass keep the light and dark of the turf, not its green
  if (uCover.a > 0.) { float l = dot(c, vec3(.3, .6, .1)) * 7.6; c = mix(c, uCover.rgb * mix(1. + (m - .5) * .22, l, uCoverK), uCover.a); nm.xy = mix(nm.xy, vec2(.5), uCover.a * (1. - uCoverK) * .75); }
  return c;
}`;
const GROUND_FRAG = /* glsl */`
varying vec3 vW, vN; uniform sampler2D tDirt, tDirtN;` + ROCK + GRASSTEX + /* glsl */`
float hs(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
/** courses of cut stone, each a little different; the joints fade out before they get thinner than a pixel */
vec3 paving(vec2 p, out vec2 b) {
  p += (texture2D(uNoise, p * .11).rg - .5) * .16; float aa = max(fwidth(p.x), fwidth(p.y)), row = floor(p.y / .66), w = mix(.72, 1.15, hs(vec2(row, 3.))), x = p.x / w + hs(vec2(row, 7.)) * 3.; vec2 id = vec2(floor(x), row), f = vec2(fract(x) * w, fract(p.y / .66) * .66), e = min(f, vec2(w, .66) - f);
  float k = 1. - smoothstep(.05, .20, aa), d = min(e.x, e.y), gap = (1. - smoothstep(.022, .050 + aa, d)) * k, rim = (1. - smoothstep(.05, .13 + aa, d)) * k; float t = hs(id + 1.7);
  vec2 dir = vec2(e.x < e.y ? sign(f.x - w * .5) : 0., e.x < e.y ? 0. : sign(f.y - .33)); b = dir * rim * .55 + (texture2D(tRockN, p / 5.).xy * 2. - 1.) * .35;
  vec3 c = texture2D(tRock, p / 5. + id * .37).rgb * mix(vec3(1.02, 1.04, 1.10), vec3(1.30, 1.22, 1.10), t) * mix(.86, 1.16, hs(id + 9.1)); return mix(c, vec3(.085, .080, .060), gap * .82) * mix(vec3(1.), uRockT, .65);
}
/** the skin of a frozen lake: deep blue, with white cracks and drifts of snow */
vec3 frozen(vec2 p, float snow) { vec4 q = texture2D(uNoise, p * .045), g = texture2D(uNoise, p * .045 + .37), f = texture2D(uNoise, p * .17); float c = min(abs(q.b - g.b), abs(q.a - g.a) * 1.2), w = fwidth(p.x) * .02; vec3 i = mix(vec3(.10, .26, .42), vec3(.26, .47, .62), q.r); i = mix(i, vec3(.62, .76, .88), smoothstep(.020 + w, .006, c) * .75); return mix(i, vec3(.66, .74, .86), smoothstep(.56, .72, f.g * .6 + snow * .4)); }
void main() {
  #ifdef DEPTH_PASS
  gl_FragColor = vec4(1.);
  #else
  vec3 N0 = normalize(vN), gn; vec4 m = texture2D(uMap, MAPUV(vW.xz));
  vec3 gr = grassTex(vW.xz, gn); vec2 du = vW.xz / 12.8 * 1.12;
  vec3 dn = texture2D(tDirtN, du).xyz, di = texture2D(tDirt, du).rgb * uDirtT * mix(.80, 1.16, macro(vW.xz * 1.7 + 40.));
  float path = smoothstep(.40, .60, m.r + (dn.z - gn.z) * .45);              // blades overlap the edge of the path
  float fringe = smoothstep(.12, .42, m.r) * (1. - path);
  gr = mix(gr, gr * vec3(.86, .78, .62), fringe * (1. - uCover.a * .75));
  vec3 c = mix(gr, di, path); vec2 b = mix((gn.xy * 2. - 1.) * .55, (dn.xy * 2. - 1.) * .8, path);
  float laid = smoothstep(.42, .58, m.a + (gn.z - .5) * .35);                // paving stones, worn into the turf at the edges
  if (laid > .01 && uIce > .5) { c = mix(c, frozen(vW.xz, gn.z), laid); b *= 1. - laid * .9; }
  else if (laid > .01) { vec2 pb; vec3 ps = paving(vW.xz, pb); c = mix(c, ps, laid); b = mix(b, pb, laid); }
  float sand = smoothstep(.35, .65, m.b + (dn.z - .5) * .4) * step(vW.y, 2.);
  c = mix(c, di * vec3(1.42, 1.38, 1.30) + .03, sand); b = mix(b, (dn.xy * 2. - 1.) * .4, sand);
  vec3 n = normalize(N0 + vec3(b.x, 0., b.y));
  float st = smoothstep(.70, .58, N0.y + (gn.z - .5) * .16);
  if (st > .01) { vec3 rn; vec3 r = rockTex(vW, N0, rn) * vec3(.92, .84, .74); c = mix(c, r, st); n = normalize(mix(n, rn, st)); }
  if (uRipple > 0.) { // the wind draws ripples in open sand; they fade before they get thinner than a pixel
    float u = (dot(vW.xz, vec2(.82, .57)) + (texture2D(uNoise, vW.xz * .021).r - .5) * 5.) * 7.2, k = uRipple * (1. - smoothstep(.35, 1.4, fwidth(u))) * (1. - path * .7) * (1. - laid) * (1. - st) * smoothstep(.36, .60, macro(vW.xz * 1.4 + 9.)), s = sin(u); n = normalize(n + vec3(.82, 0., .57) * cos(u) * .20 * k); c *= 1. + s * .07 * k; }
  float wet = smoothstep(.22, -.05, vW.y) * step(vW.y, 3.) * step(.5, abs(uLiq - 1.)); c *= mix(1., .55, wet);
  float ao = m.g, sh = shadowAt(vW, N0) * cloudAt(vW.xz);
  vec3 L = uSunCol * sat(dot(n, uSun)) * sh + ambient(n) * ao;
  // contact shadow under the hero
  vec2 q = vW.xz - uPlayer.xz; float under = uPlayer.y - vW.y; L *= 1. - .42 * smoothstep(.52, .08, length(q)) * smoothstep(3., 0., under) * step(-.4, under);
  vec3 o = c * L;
  if (uVein > 0.) { // fire under the ash: thin glowing cracks in patches, and the light of the lava on its banks
    vec2 q = floor(vW.xz * 20.) / 20.; float w = abs(texture2D(uNoise, q * .038).b - texture2D(uNoise, q * .038 + .37).b), k = smoothstep(.030, .0, w) * smoothstep(.52, .66, texture2D(uNoise, q * .013 + .2).r) * (1. - path) * (1. - st) * uVein;
    o += vec3(2.3, .52, .06) * k * (.75 + .25 * sin(uTime * 1.3 + q.x * .4 + q.y * .3)) + c * vec3(5.2, 1.35, .22) * smoothstep(1.5, -.2, vW.y) * step(vW.y, 3.) * .55; }
  gl_FragColor = finish(o, vW);
  #endif
}`;

export function buildTerrain(scene) {
  const cs = 17, def = { vert: GROUND_VERT, frag: GROUND_FRAG };
  let first = null;
  for (let cj = 0; cj < SZ / cs; cj++) for (let ci = 0; ci < SX / cs; ci++) {
    const i0 = Math.round(ci * cs / CELL), j0 = Math.round(cj * cs / CELL), full = Math.round(cs / CELL);
    let mx = -1e9, mn = 1e9, steep = 0; for (let j = 0; j <= full; j += 2) for (let i = 0; i <= full; i += 2) { const k = (j0 + j) * NX + i0 + i; mx = Math.max(mx, world.height[k]); mn = Math.min(mn, world.height[k]); steep = Math.max(steep, world.rock[k]); }
    if (mx < -4.4) continue;
    const st = steep > 0.4 ? 1 : 2, m = full / st + 1, pos = new Float32Array(m * m * 3), nor = new Float32Array(m * m * 3), idx = [];
    const gap = realm()?.hollow /* a bridge: one stands on it, but its arches are open */, h = (i, j) => gap?.(i * CELL + X0, j * CELL + Z0) ? -4.6 : world.height[clamp(j, 0, NZ - 1) * NX + clamp(i, 0, NX - 1)];
    for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) {
      const gi = i0 + i * st, gj = j0 + j * st, k = (j * m + i) * 3; pos[k] = gi * CELL + X0; pos[k + 1] = h(gi, gj); pos[k + 2] = gj * CELL + Z0;
      const nx = h(gi - 1, gj) - h(gi + 1, gj), nz = h(gi, gj - 1) - h(gi, gj + 1), l = Math.hypot(nx, 2 * CELL, nz); nor[k] = nx / l; nor[k + 1] = 2 * CELL / l; nor[k + 2] = nz / l;
      if (i < m - 1 && j < m - 1) { const a = j * m + i, b = a + 1, c = a + m, d = c + 1; if (Math.abs(pos[k + 1] - h(gi + st, gj + st)) < Math.abs(h(gi + st, gj) - h(gi, gj + st))) idx.push(a, c, d, a, d, b); else idx.push(a, c, b, b, c, d); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(idx); g.computeBoundingSphere();
    const mesh = new THREE.Mesh(g); if (!first) first = withShadow(mesh, def); else { mesh.material = first.material; mesh.userData.depthMat = first.userData.depthMat; }
    scene.add(mesh);
  }
}

// ---------------------------------------------------------------- cliffs
/** contour samples that really are cliffs: {x,z,nx,nz,top,bot} grouped into runs */
export function cliffRuns() {
  const runs = [];
  for (const e of world.edges) for (const l of contour(e.f, 0.26)) {
    let run = []; const flush = () => { if (run.length > 8) runs.push({ name: e.name, p: run }); run = []; };
    for (const [x, z] of l) {
      const [nx, nz] = normalOf(e.f, x, z, 0.8), top = Math.max(heightAt(x - nx * 0.75, z - nz * 0.75), heightAt(x - nx * 1.2, z - nz * 1.2)), bot = heightAt(x + nx * 0.75, z + nz * 0.75);
      if (top - bot > 0.75 && e.w(x, z) < 0.8) run.push({ x, z, nx, nz, top, bot }); else flush();
    }
    flush();
  }
  return runs;
}

/** a chamfered, slightly eroded stone block; front face looks along +z, the hidden back is dropped */
function stone(b, m4, w, h, d, tint, moss, seed) {
  const g = new THREE.BoxGeometry(w, h, d, Math.max(2, Math.round(w / 0.4)), Math.max(2, Math.round(h / 0.45)), 2).toNonIndexed(), P = g.attributes.position, r = Math.min(0.20, w * 0.2, h * 0.2), hx = w / 2 - r, hy = h / 2 - r, hz = d / 2 - r, v = new THREE.Vector3(), out = [], ao = [];
  for (let i = 0; i < P.count; i += 3) {
    if (P.getZ(i) < -d / 2 + 1e-4 && P.getZ(i + 1) < -d / 2 + 1e-4 && P.getZ(i + 2) < -d / 2 + 1e-4) continue;
    for (let k = 0; k < 3; k++) {
      const x = P.getX(i + k), y = P.getY(i + k), z = P.getZ(i + k), qx = clamp(x, -hx, hx), qy = clamp(y, -hy, hy), qz = clamp(z, -hz, hz), nx = x - qx, ny = y - qy, nz = z - qz, l = Math.hypot(nx, ny, nz) || 1, e = r + noise(x * 1.3 + seed, y * 1.1 + z) * 0.13 + noise(x * 3.7, y * 3.1 + z * 2.7 + seed) * 0.05;
      v.set(qx + nx / l * e, qy + ny / l * e, qz + nz / l * e).applyMatrix4(m4); out.push(v.x, v.y, v.z); ao.push(lerp(0.50, 1, smooth(-d * 0.35, d * 0.42, z)) * (0.80 + 0.20 * smooth(-h / 2, 0, y)));
    }
  }
  for (let i = 0, q = 0; i < out.length; i += 3, q++) { b.p.push(out[i], out[i + 1], out[i + 2]); const t = ao[q]; b.c.push(tint[0] * t, tint[1] * t, tint[2] * t); b.m.push(1, moss); }
}
export function buildCliffs(scene, runs, solidDef) {
  const cells = new Map(), cell = (x, z) => { const k = Math.floor((x - X0) / 22.7) + ',' + Math.floor((z - Z0) / 22.7); let o = cells.get(k); if (!o) cells.set(k, o = { p: [], c: [], m: [] }); return o; }; let seed = 0;
  const M = new THREE.Matrix4(), E = new THREE.Euler(0, 0, 0, 'YXZ'), O = new THREE.Vector3(), Qn = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1);
  for (const { p, name } of runs) {
    const n = p.length, nm = p.map((_, i) => { let a = 0, b = 0; for (let k = -4; k <= 4; k++) { const q = p[clamp(i + k, 0, n - 1)]; a += q.nx; b += q.nz; } const l = Math.hypot(a, b) || 1; return [a / l, b / l]; });
    // backing wall: a dark, recessed sheet that closes the gaps between the stones and turfs the rim
    const rows = 9, grid = [];
    for (let i = 0; i < n; i++) { const q = p[i], [nx, nz] = nm[i], line = [], fade = Math.min(1, i / 4, (n - 1 - i) / 4);
      for (let r = 0; r <= rows; r++) { const v = r / 6; let y, off, ao, ms; if (v <= 1) { y = lerp(q.bot - 0.5, q.top, v); off = lerp(0.44, 0.06, v) + noise(i * 0.3 + seed, y * 0.9) * 0.10 * fade; ao = lerp(0.42, 0.62, v); ms = 0.1; } else { const t = (r - 6) / (rows - 6); off = lerp(0.12, -0.9, t); y = Math.max(q.top + 0.05 - t * t * 0.1, heightAt(q.x + nx * off, q.z + nz * off) + 0.03 - 0.05 * t); ao = 1; ms = 1; } line.push([q.x + nx * off, y, q.z + nz * off, ao, ms]); }
      grid.push(line); }
    for (let i = 0; i < n - 1; i++) { const o = cell(p[i].x, p[i].z), a0 = grid[i][3], b0 = grid[i + 1][3], up = (b0[0] - a0[0]) * -nm[i][1] + (b0[2] - a0[2]) * nm[i][0] > 0; for (let r = 0; r < rows; r++) { const A = grid[i][r], B = grid[i + 1][r], D = grid[i][r + 1], F = grid[i + 1][r + 1]; for (const t of up ? [A, D, B, B, D, F] : [A, B, D, B, F, D]) { o.p.push(t[0], t[1], t[2]); o.c.push(t[3], t[3] * 0.97, t[3] * 0.93); o.m.push(1, t[4]); } } }
    // stones: uneven columns, each split into stacked blocks that step in and out
    const ds = 0.26; let s = 1;
    while (s < n - 1) {
      seed++; const h1 = hash1(seed), h2 = hash1(seed + 0.37), h3 = hash1(seed + 0.71), w = lerp(0.55, 1.9, h1 ** 1.5), c = Math.min(n - 2, s + w / ds / 2), i = Math.round(c), q = p[i], [nx, nz] = nm[i], wet = world.falls.some(f => Math.abs((q.x - f.lx) * -f.dz + (q.z - f.lz) * f.dx) < f.w / 2 + 0.7 && Math.hypot(q.x - f.lx, q.z - f.lz) < 5), yb = Math.max(q.bot - 0.45, -1.6), crown = wet ? -0.5 : lerp(-0.48, 0.08, h2), yt = q.top + crown, H = yt - yb; s += w / ds * 0.90; if (H < 0.6) continue;
      const k = clamp(Math.round(H / lerp(1.3, 2.5, h3)), 1, 7); let y = yb; const cuts = []; for (let b = 0; b < k; b++) cuts.push(0.65 + hash1(seed + b * 0.13)); const sum = cuts.reduce((a, b) => a + b, 0);
      for (let b = 0; b < k; b++) {
        const h = H * cuts[b] / sum, v = (y + h / 2 - q.bot) / Math.max(1, q.top - q.bot), j = hash1(seed * 1.7 + b), front = lerp(0.46, 0.06, clamp(v)) + 0.02 + j * (wet ? 0.05 : 0.34) + (b === 0 && !wet ? 0.08 : 0) - (wet ? 0.18 : 0), d = 1.1, g = lerp(0.80, 1.10, hash1(seed + b * 0.61)), warm = hash1(seed + b * 0.17) * 0.08;
        E.set((hash1(seed + b) - 0.5) * 0.12, Math.atan2(nx, nz) + (hash1(seed * 2.3 + b) - 0.5) * 0.30, (hash1(seed + b * 3.3) - 0.5) * 0.09); O.set(q.x + nx * (front - d / 2), y + h / 2, q.z + nz * (front - d / 2)); M.compose(O, Qn.setFromEuler(E), one);
        stone(cell(q.x, q.z), M, w * lerp(1.0, 1.16, hash1(seed + b * 0.9)), h * 1.06, d, [g + warm, g, g - warm], b === k - 1 ? 0.62 : 0.22, seed); y += h;
      }
    }
  }
  let first = null;
  for (const o of cells.values()) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(o.c, 3)); g.setAttribute('aM', new THREE.Float32BufferAttribute(o.m, 2));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(o.p.length / 3 * 2), 2)); smoothNormals(g, 0.35); g.computeBoundingSphere();
    const mesh = new THREE.Mesh(g); if (!first) first = withShadow(mesh, solidDef); else { mesh.material = first.material; mesh.userData.depthMat = first.userData.depthMat; }
    scene.add(mesh);
  }
}
/** face normals blended with position-welded ones: rounded but still faceted rock */
export function smoothNormals(g, k) {
  const p = g.attributes.position.array, n = new Float32Array(p.length), acc = new Map(), key = i => Math.round(p[i] * 200) + '_' + Math.round(p[i + 1] * 200) + '_' + Math.round(p[i + 2] * 200), keys = [];
  for (let i = 0; i < p.length; i += 9) {
    const ax = p[i + 3] - p[i], ay = p[i + 4] - p[i + 1], az = p[i + 5] - p[i + 2], bx = p[i + 6] - p[i], by = p[i + 7] - p[i + 1], bz = p[i + 8] - p[i + 2]; let x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l;
    for (let v = 0; v < 9; v += 3) { n[i + v] = x; n[i + v + 1] = y; n[i + v + 2] = z; const q = key(i + v); keys.push(q); let a = acc.get(q); if (!a) acc.set(q, a = [0, 0, 0]); a[0] += x; a[1] += y; a[2] += z; }
  }
  for (let i = 0, q = 0; i < p.length; i += 3, q++) { const a = acc.get(keys[q]), l = Math.hypot(...a) || 1; let x = lerp(n[i], a[0] / l, k), y = lerp(n[i + 1], a[1] / l, k), z = lerp(n[i + 2], a[2] / l, k); const m = Math.hypot(x, y, z) || 1; n[i] = x / m; n[i + 1] = y / m; n[i + 2] = z / m; }
  g.setAttribute('normal', new THREE.BufferAttribute(n, 3));
}

// ---------------------------------------------------------------- water
const WATER_VERT = /* glsl */`
varying vec3 vW; varying float vDepth; attribute float aLevel; varying float vLevel;
void main() { vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vLevel = aLevel; vec4 mv = viewMatrix * w; vDepth = -mv.z; gl_Position = projectionMatrix * mv; }`;
const WATER_FRAG = /* glsl */`
varying vec3 vW; varying float vLevel; uniform sampler2D uFlow, uHeight;
vec2 wave(vec2 p) { return texture2D(uNoise, p).ba - .5; }
void main() {
  vec2 mu = MAPUV(vW.xz); bool inside = mu.x > 0. && mu.y > 0. && mu.x < 1. && mu.y < 1.;
  float far = smoothstep(60., 160., vDepth), h = inside ? texture2D(uHeight, mu).r : -4.6, d = vLevel - h; if ((d < -.02 && uLiq < 3.5 /* clouds are under the bridges, too */) || (vLevel > 1. && d > 1.95)) discard;
  vec3 f3 = texture2D(uFlow, mu).rgb; vec2 fl = inside ? (f3.rg - .50196) * 2. : vec2(0.); float foamy = inside ? f3.b : 0.;
  vec2 px = floor(vW.xz * 24.) / 24.;                        // pixel-grained surface
  fl = fl * 1.5 + vec2(.10, .06); float t0 = fract(uTime * .45), t1 = fract(uTime * .45 + .5), k = abs(t0 * 2. - 1.);
  vec2 a = wave((px - fl * t0 * 1.6) * .11), b = wave((px - fl * t1 * 1.6) * .11 + .37), c = wave((px - fl * t0 * 1.6) * .034 + uTime * .004), e = wave((px - fl * t1 * 1.6) * .034 + .61);
  vec2 w = mix(a, b, k) * .75 + mix(c, e, k) * .7; w *= mix(1., .35, far) * (1. + length(fl) * .45);
  if (uLiq > .5 && uLiq < 1.5) { // lava: a dark skin that keeps tearing open
    float v = mix(a.x + a.y, b.x + b.y, k) * .8 + mix(c.x + c.y, e.x + e.y, k) * 1.1, heat = floor(sat(.52 - v * 1.5 + smoothstep(.7, .0, d) * .5 + foamy * .4) * 6. + .5) / 6.;
    vec3 o = mix(vec3(.055, .018, .016), vec3(.62, .085, .018), smoothstep(.0, .35, heat)); o = mix(o, vec3(2.1, .52, .06), smoothstep(.35, .68, heat)); o = mix(o, vec3(3.3, 1.65, .34), smoothstep(.70, 1., heat)); gl_FragColor = vec4(fogged(o * (.92 + .08 * sin(uTime * 1.1 + vW.x * .2)), vW), 1.); return; }
  if (uLiq > 3.5) { // no water at all: a sea of cloud. Slow, round, bright where the sun reaches it, lilac in its hollows
    vec2 q = vW.xz * .0098 + uTime * vec2(.0011, .0006), u = texture2D(uNoise, vW.xz * .0041 - uTime * .0005).ba - .5, s = uSun.xz * .020; q += u * .30;
    #define CLOUD(p) (texture2D(uNoise, p).r * .62 + texture2D(uNoise, (p) * 3.1 + u).g * .27 + texture2D(uNoise, (p) * 8.3 - u).b * .11 * (1. - far))
    float o = CLOUD(q), up = CLOUD(q + s), lit = sat(.52 + (o - up) * 3.4), tall = smoothstep(.34, .62, o), sh4 = mix(.62, 1., shadowAt(vW, vec3(0., 1., 0.)));
    lit = floor(sat(lit * .72 + tall * .42 - .08) * 9. + .5) / 9.; vec3 k4 = mix(uDeep, uShallow, smoothstep(.05, .75, lit)); k4 = mix(k4, uFoamC, smoothstep(.72, 1., lit));
    k4 = mix(k4, uFoamC, smoothstep(1.1, .0, d) * .5); gl_FragColor = vec4(fogged(k4 * (uSunCol * .25 * sh4 + uSky * .78), vW), 1.); return; }
  if (uLiq > 1.5 && uLiq < 2.5 && !inside) { // the desert goes on to the horizon
    vec2 q = texture2D(uNoise, vW.xz * .004).rg; vec3 o = uCover.rgb * (.85 + .3 * q.r); gl_FragColor = vec4(fogged(o * (uSunCol * (.62 + .2 * q.g) + uSky * .8), vW), 1.); return; }
  vec3 n = normalize(vec3(w.x * 1.1, 1., w.y * 1.1)), V = normalize(cameraPosition - vW);
  float sh = shadowAt(vW, vec3(0., 1., 0.)) * cloudAt(vW.xz);
  vec3 col = mix(uShallow, uDeep, 1. - exp(-d * .85));
  col *= (uSunCol * .36 * sat(dot(n, uSun)) * sh + uSky * .75);
  float fr = pow(1. - sat(dot(n, V)), 4.); col = mix(col, uFog * 1.02 * mix(.75, 1., sh), .06 + .68 * fr);
  float sp = pow(sat(dot(n, normalize(uSun + V))), 180.); col += uSunCol * step(.28, sp) * .9 * sh;
  float band = mix(a.x + a.y, b.x + b.y, k); // foam: thin moving lines at the bank, churn below the falls
  float edge = smoothstep(.34, .0, d + band * .55 + sin(uTime * 1.6 + vW.x * .7 + vW.z * .5) * .045);
  float lines = smoothstep(.045, .02, abs(fract(d * 1.5 - uTime * .16 + band * .5) - .5) * .5) * smoothstep(1.15, .25, d) * .42;
  float streak = smoothstep(.23, .30, band * (.50 + length(fl) * .32)) * (.10 + .42 * length(fl));
  float churn = smoothstep(.60, .18, 1. - foamy * .92 + band * 1.5);
  float foam = sat(max(edge, max(lines, max(streak * .45, churn)))); foam = floor(foam * 4. + .5) / 4.;
  if (uLiq > 2.5 && d > .5) { // sheets of drifting ice
    vec2 q = floor((vW.xz + vec2(sin(uTime * .05), cos(uTime * .04)) * .6) * 12.) / 12.; float i = texture2D(uNoise, q * .017 + .1).b * .62 + texture2D(uNoise, q * .046).g * .38, crack = abs(texture2D(uNoise, q * .034).a - texture2D(uNoise, q * .034 + .37).a), floe = step(.535, i) * step(.012, crack) * smoothstep(.5, 1.1, d);
    if (floe > .5) { float rim = step(i, .548) + step(crack, .020); gl_FragColor = vec4(fogged(mix(vec3(.62, .72, .86), vec3(.24, .42, .58), min(rim, 1.)) * (uSunCol * .74 * sh + uSky * .8), vW), 1.); return; } }
  col = mix(col, uFoamC * (uSunCol * .24 * sh + uSky * .70), foam * (1. - far * .8));
  col += glowAt(vW, n) * vec3(.10, .13, .15);
  float al = mix(.42, .96, smoothstep(0., 1.5, d)); al = max(al, foam * .95); al = max(al, fr);
  gl_FragColor = vec4(fogged(col, vW), al);
}`;
const FALL_VERT = /* glsl */`
varying vec3 vW; varying float vDepth; varying vec2 vUv; varying vec3 vN;
void main() { vUv = uv; vN = normal; vec3 p = position; p.xz += normal.xz * sin(uTime * 3. + uv.y * 7. + uv.x * 9.) * .03; vW = p; vec4 mv = viewMatrix * vec4(p, 1.); vDepth = -mv.z; gl_Position = projectionMatrix * mv; }`;
const FALL_FRAG = /* glsl */`
varying vec3 vW, vN; varying vec2 vUv; uniform float uLayer, uLen, uW;
void main() {
  vec2 u = vec2(vUv.x * uW, vUv.y); vec2 g = floor(u * vec2(20., 14.)) / vec2(20., 14.);        // u.x across in metres, u.y metres fallen
  float sp = uTime * (3.4 + uLayer * 1.3) , fall = smoothstep(.4, 1.6, vUv.y);
  float a = texture2D(uNoise, vec2(g.x * .22 + uLayer * .37, (g.y - sp) * .020)).g, b = texture2D(uNoise, vec2(g.x * .61 + .5, (g.y - sp * 1.25) * .036)).b, c = texture2D(uNoise, vec2(g.x * .09, (g.y - sp * .8) * .05)).a;
  float s = a * .55 + b * .45; float white = smoothstep(.36, .72, s + fall * .05 + smoothstep(.55, 1., vUv.y / uLen) * .12); white = floor(white * 6. + .5) / 6.;
  float ex = min(vUv.x, 1. - vUv.x) * uW, edge = smoothstep(.0, .55, ex + (c - .5) * 1.1);
  float al = mix(.80, .97, white) * step(.35, edge); if (uLayer > .5) al *= step(.60, s + fall * .02); if (al < .05) discard;
  float sh = shadowAt(vW, vN) * cloudAt(vW.xz) * .75 + .25;
  vec3 col = mix(mix(vec3(.05, .24, .32), vec3(.22, .47, .56), smoothstep(0., .5, white)), vec3(.80, .90, .94), smoothstep(.35, 1., white)) * (uSunCol * .20 * sh + uSky * .62);
  if (uLiq > .5 && uLiq < 1.5) col = mix(mix(vec3(.30, .035, .012), vec3(1.7, .34, .04), smoothstep(0., .5, white)), vec3(3.1, 1.45, .28), smoothstep(.45, 1., white));
  gl_FragColor = vec4(fogged(col, vW), al);
}`;
const WATER_BLEND = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
export { WATER_BLEND };

export function buildWater(scene) {
  const mat = material({ vert: WATER_VERT, frag: WATER_FRAG, ...WATER_BLEND });
  const add = (g, level, order) => { g.setAttribute('aLevel', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(level), 1)); const m = new THREE.Mesh(g, mat); m.renderOrder = order; m.frustumCulled = level !== SEA; scene.add(m); return m; };
  const sea = new THREE.PlaneGeometry(1600, 1600, 8, 8).rotateX(-Math.PI / 2); sea.translate(0, SEA, 0); add(sea, SEA, 1);
  const patch = (x0, z0, x1, z1, y) => { const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, y, (z0 + z1) / 2); return g; };
  world.falls = []; const D = realm();
  // find the lips by walking the river until the terrace edge
  const lip = (f, line) => { for (let i = 0; i < line.length - 1; i++) { for (let k = 0; k < 20; k++) { const t = k / 20, x = lerp(line[i][0], line[i + 1][0], t), z = lerp(line[i][1], line[i + 1][1], t); if (f(x, z) > -0.25) { const dx = line[i + 1][0] - line[i][0], dz = line[i + 1][1] - line[i][1], l = Math.hypot(dx, dz), [nx, nz] = normalOf(f, x, z, 1.4); return { x, z, dx: dx / l * 0.3 + nx * 0.7, dz: dz / l * 0.3 + nz * 0.7 }; } } } };
  const fallMesh = (L, y0, y1, width) => {
    const l = Math.hypot(L.dx, L.dz), dx = L.dx / l, dz = L.dz / l, sx = -dz, sz = dx, H = y0 - y1, up = 1.3, rows = 26, cols = 10, len = up + H + 1.0;
    for (let q = 0; q < 2; q++) {
      const pos = [], nor = [], uv = [], idx = [];
      for (let r = 0; r <= rows; r++) for (let c = 0; c <= cols; c++) {
        const s = r / rows * len, w = (c / cols - 0.5); let fwd, y, ny; if (s < up) { fwd = s - up; y = y0 + 0.03; ny = 1; } else { const f = Math.min((s - up) / H, 1.03); fwd = 1.35 * Math.sqrt(f) + 0.12 * f + q * 0.16; y = y0 + 0.03 - f * H; ny = 0.15; if (s - up < 0.5) y = y0 + 0.03 - ((s - up) / 0.5) ** 1.5 * 0.5 * Math.min(1, f * H / 0.5); }
        const bulge = Math.cos(w * Math.PI) * 0.35 * smooth(up - 0.5, up + 1, s), wd = width * (1 + 0.10 * smooth(up, len, s));
        pos.push(L.x + dx * (fwd + bulge) + sx * w * wd, y, L.z + dz * (fwd + bulge) + sz * w * wd); nor.push(dx * (1 - ny), ny, dz * (1 - ny)); uv.push(c / cols, s);
        if (r < rows && c < cols) { const a = r * (cols + 1) + c; idx.push(a, a + cols + 1, a + 1, a + 1, a + cols + 1, a + cols + 2); }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
      const m = new THREE.Mesh(g, material({ vert: FALL_VERT, frag: FALL_FRAG, uniforms: { uLayer: { value: q }, uLen: { value: len }, uW: { value: width } }, side: THREE.DoubleSide, ...WATER_BLEND })); m.renderOrder = 3 + q; scene.add(m);
    }
    world.falls.push({ x: L.x + dx * 1.3, z: L.z + dz * 1.3, y: y1, top: y0, dx, dz, w: width, lx: L.x, lz: L.z });
  };
  if (D) { for (const s of D.streams || []) { const f = (x, z) => sdRegion(s.on, x, z), L = lip(f, s.line); if (!L) continue; const X = s.line.map(p => p[0]).concat(s.pool[0] - s.pool[2], s.pool[0] + s.pool[2]), Z = s.line.map(p => p[1]).concat(s.pool[1] - s.pool[2]), x0 = Math.min(...X) - 4, x1 = Math.max(...X) + 4, z0 = Math.min(...Z) - 4; add(patch(x0, z0, x1, L.z + 1.5, s.level), s.level, 2); fallMesh(L, s.level, SEA, s.width); } return; }
  const hi = (x, z) => sdRegion('high', x, z), ri = (x, z) => sdRegion('ridge', x, z);
  const L2 = lip(hi, RIVER_HI), L1 = lip(ri, [[14.5, -49], [14.6, -40], [14.6, -36]]);
  add(patch(6, -45.5, 23, L2.z + 1.5, UPPER), UPPER, 2).userData.clip = 1; add(patch(8, -54, 21, L1.z + 1, SPRING), SPRING, 2);
  fallMesh(L2, UPPER, SEA, 4.7); fallMesh(L1, SPRING, UPPER, 3.0);
}
