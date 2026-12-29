// Hand-placed set dressing: ruins, pots, barrels, fences, ladders, bridge, boulders, chest.
// Geometry is merged into a handful of meshes; each prop also registers its collider.
import * as THREE from 'three';
import { X0, Z0, heightAt, contour, crossing, normalOf, sdRegion, sdGorge, sdIsland, world, waterAt, sample, EDGES } from './map.js';
import { withShadow, material } from './shading.js';
import { ROCK, GRASSTEX, smoothNormals } from './terrain.js';
import { buildTown } from './town.js';
import { MONOLITH } from './places.js';
import { rng, clamp, lerp, smooth, noise, fbm, TAU } from './util.js';

const SOLID_VERT = /* glsl */`
attribute vec3 color; attribute vec2 aM; varying vec3 vW, vN, vC; varying vec2 vUv, vM; varying float vDepth;
void main() {
  vec4 w = vec4(position, 1.); vec3 n = normal;
  #ifdef USE_INSTANCING
  w = instanceMatrix * w; n = mat3(instanceMatrix) * n;
  #endif
  w = modelMatrix * w; vN = normalize(mat3(modelMatrix) * n); vW = w.xyz; vC = color; vUv = uv; vM = aM;
  vec4 mv = viewMatrix * w; vDepth = -mv.z; gl_Position = projectionMatrix * mv;
}`;
const SOLID_FRAG = /* glsl */`
varying vec3 vW, vN, vC; varying vec2 vUv, vM; uniform sampler2D tWood, tWoodN;` + ROCK + GRASSTEX + /* glsl */`
void main() {
  #ifdef DEPTH_PASS
  gl_FragColor = vec4(1.);
  #else
  vec3 N0 = normalize(vN), n = N0, c; if (!gl_FrontFacing) { N0 = -N0; n = N0; }
  float glow = 0.;
  if (vM.x < .5) { c = texture2D(tWood, vUv).rgb; vec2 m = texture2D(tWoodN, vUv).xy * 2. - 1.; n = normalize(N0 + vec3(m.x, m.y * .7, m.y) * .45); }
  else if (vM.x < 1.5) c = rockTex(vW, N0, n);
  else if (vM.x < 2.5) { float g = texture2D(uNoise, vW.xy * .31 + vW.z * .23).b; c = vec3(.85 + .3 * (floor(g * 6.) / 6.)); }
  else if (vM.x < 3.5) { c = vec3(1.); glow = 1.; }
  else if (vM.x < 4.5) { c = mix(vec3(.10, .16, .22), vec3(1.), uNight); glow = 2.; }                       // window panes and lanterns: glass by day, lit at night
  else if (vM.x < 5.5) { vec2 q = floor(vW.xz * 20.) / 20.; float g = texture2D(uNoise, q * .16 + uTime * vec2(.03, .05)).b + texture2D(uNoise, q * .23 - uTime * vec2(.04, .02)).a; c = vec3(.42 + .20 * step(1.08, g) + .45 * step(1.26, g)); }   // water in a basin
  else { vec3 m, r = rockTex(vW * 1.9, N0, m); c = vec3(.60, .575, .53) * (.70 + .30 * dot(r, vec3(1.8))); n = normalize(mix(N0, m, .45)); }   // dressed stone: the cliff's rock, paler and rubbed smooth
  c *= vC;
  if (vM.y > .02) { // moss and grass settle on upward faces
    vec3 gm, g = grassTex(vW.xz, gm); float k = smoothstep(.50, .72, N0.y * .62 + vM.y * .40 + (gm.z - .5) * .5 + (texture2D(uNoise, vW.xz * .06 + vW.y * .04).g - .5) * .55);
    c = mix(c, g * vec3(.88, .84, .76), k); n = normalize(mix(n, N0 + vec3(gm.x - .5, 0., gm.y - .5) * .7, k));
  }
  float sh = shadowAt(vW, N0) * cloudAt(vW.xz); float wet = smoothstep(.30, .02, vW.y) * step(vW.y, 2.) * step(.5, vM.x); c *= 1. - .45 * wet;
  vec3 L = uSunCol * sat(dot(n, uSun)) * sh + ambient(n);
  vec3 o = c * L; if (glow > 1.5) o = mix(c * L * .7 + uSky * .25, vC * (2.2 + .25 * sin(uTime * 3. + vW.x * 7.)), uNight); else if (glow > .5) o = vC * (1.6 + .5 * sin(uTime * 1.7 + vW.y * 3.));
  gl_FragColor = finish(o, vW);
  #endif
}`;
export const SOLID = { vert: SOLID_VERT, frag: SOLID_FRAG, side: THREE.DoubleSide };

const M4 = THREE.Matrix4, V3 = THREE.Vector3, Q = THREE.Quaternion, E3 = THREE.Euler;
export const mat = (x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => new M4().compose(new V3(x, y, z), new Q().setFromEuler(new E3(rx, ry, rz, 'YXZ')), Array.isArray(s) ? new V3(...s) : new V3(s, s, s));

export class Builder {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.m = []; }
  add(geo, m4, col, kind = 2, moss = 0, uvScale = null) {
    const g = geo.index ? geo.toNonIndexed() : geo, P = g.attributes.position, Nn = g.attributes.normal, UV = g.attributes.uv, v = new V3(), nm = new THREE.Matrix3().getNormalMatrix(m4), c = new THREE.Color(col);
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(m4); this.p.push(v.x, v.y, v.z); v.fromBufferAttribute(Nn, i).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z);
      this.c.push(c.r, c.g, c.b); this.m.push(kind, moss); const s = uvScale || [1, 1]; this.u.push(UV ? UV.getX(i) * s[0] : 0, UV ? UV.getY(i) * s[1] : 0);
    }
    return this;
  }
  box(m4, sx, sy, sz, col, kind = 0, moss = 0) { // wood grain runs along the longest side
    const g = new THREE.BoxGeometry(sx, sy, sz).toNonIndexed(), P = g.attributes.position, Nn = g.attributes.normal, uv = [], ax = sx >= sy && sx >= sz ? 0 : sy >= sz ? 1 : 2, o = (this.p.length * 0.137) % 1;
    for (let i = 0; i < P.count; i++) { const a = P.getComponent(i, ax), k = [0, 1, 2].filter(q => q !== ax && Math.abs(Nn.getComponent(i, q)) < 0.5)[0] ?? 0; uv.push(a * 0.32 + o, P.getComponent(i, k) * 0.9 + o * 3); }
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return this.add(g, m4, col, kind, moss);
  }
  /** beam from a to b */
  beam(a, b, w, h, col, kind = 0) { const A = new V3(...a), B = new V3(...b), d = B.clone().sub(A), L = d.length(), q = new Q().setFromUnitVectors(new V3(1, 0, 0), d.normalize()); return this.box(new M4().compose(A.add(B).multiplyScalar(0.5), q, new V3(1, 1, 1)), L, h, w, col, kind); }
  geometry() { const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', this.p, 3], ['normal', this.n, 3], ['color', this.c, 3], ['uv', this.u, 2], ['aM', this.m, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); g.computeBoundingSphere(); return g; }
}
/** a lumpy, flat-faced boulder */
export function boulder(seed, sx = 1, sy = 0.8, sz = 1, detail = 3) {
  const g = new THREE.IcosahedronGeometry(1, detail), P = g.attributes.position, r = rng(seed), cuts = [...Array(9)].map(() => { const v = new V3(r() - 0.5, (r() - 0.35) * 0.9, r() - 0.5).normalize(); return [v, 0.70 + r() * 0.20]; }), v = new V3();
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); for (const [n, d] of cuts) { const k = v.dot(n) - d; if (k > 0) v.addScaledVector(n, -k * 0.92); } v.multiplyScalar(1 + noise(v.x * 2.3 + seed, v.y * 2.3 + v.z * 1.9) * 0.10); P.setXYZ(i, v.x * sx, v.y * sy, v.z * sz); }
  const q = g.index ? g.toNonIndexed() : g; smoothNormals(q, 0.45); return q;
}

export const colliders = [];              // {x,z,r,top,base,dome?} circles and {x,z,ux,uz,hx,hz,top,base} boxes
const circle = (x, z, r, base, top, o = {}) => colliders.push({ x, z, r, base, top, ...o });
const boxCol = (x, z, a, hx, hz, base, top, o = {}) => colliders.push({ x, z, ux: Math.cos(a), uz: -Math.sin(a), hx, hz, r: Math.hypot(hx, hz), base, top, box: true, ...o });
/** clear the table for another land; `keep` takes what is on it now */
export function resetProps(from) { colliders.length = 0; for (const k in features) features[k] = Array.isArray(features[k]) ? [] : null; if (from) { for (const c of from.colliders) colliders.push(c); Object.assign(features, from.features); } }
export const keepProps = () => ({ colliders: colliders.slice(), features: { ...features } });
export const features = { ladders: [], gems: [], chest: null, slimes: [], clear: [], bridge: null, glow: [], plan: [], folk: [], warps: [], tall: [], fires: [], runs: [], herd: [], mill: null, fountain: null, mast: null };

const WOOD = '#b5ada3', DARK = '#857b71', PALE = '#d6cfc3';
/** what every land is furnished with. Each piece lays its shape into the Builder and registers what you can bump into; R = the land's own dice */
export function toolsFor(b, R, scene) {
  const H = heightAt;
  const rock = (x, z, sx, sy, sz, o = {}) => {
    const y = o.y ?? H(x, z), g = boulder(Math.floor(R() * 1e6), sx, sy, sz, o.detail ?? (Math.max(sx, sz) > 1.2 ? 4 : 3)); b.add(g, mat(x, y + sy * (o.up ?? 0.35), z, 0, R() * TAU, 0), o.col ?? '#e6ddd2', 1, o.moss ?? 0.55);
    if (!o.ghost) circle(x, z, (sx + sz) / 2 * 0.90, y - 1, y + sy * (0.35 + 0.80), { dome: true, cy: y + sy * (o.up ?? 0.35), sy: sy * 0.9 }); };
  const ladder = (name, a, c, lift = 0) => {
    const q = crossing((x, z) => sdRegion(name, x, z), a, c); if (q.nx * (c[0] - a[0]) + q.nz * (c[1] - a[1]) < 0) { q.nx *= -1; q.nz *= -1; }
    const top = H(q.x - q.nx * 0.8, q.z - q.nz * 0.8), bot = H(q.x + q.nx * 1.5, q.z + q.nz * 1.5), bx = q.x + q.nx * 1.30, bz = q.z + q.nz * 1.30, tx = q.x + q.nx * 0.50, tz = q.z + q.nz * 0.50, sx = -q.nz, sz = q.nx, w = 0.40;
    const P = (t, s) => [lerp(bx, tx, t) + sx * s, lerp(bot - 0.2, top + 0.75, t), lerp(bz, tz, t) + sz * s];
    for (const s of [-w, w]) b.beam(P(0, s), P(1, s), 0.12, 0.12, PALE);
    const n = Math.round((top - bot + 0.6) / 0.34); for (let i = 1; i <= n; i++) b.beam(P(i / (n + 0.6), -w - 0.09), P(i / (n + 0.6), w + 0.09), 0.085, 0.085, WOOD);
    features.ladders.push({ x: q.x, z: q.z, nx: q.nx, nz: q.nz, top, bot }); features.clear.push([q.x, q.z, 1.6]); };
  /** posts and rails along the points [x, z, skip]. firm = the auto mode walks round it as well (then the posts have to stand 2 m apart or more) */
  const fence = (pts, firm) => {
    let prev = null; for (const [x, z, skip] of pts) {
      if (skip) { prev = null; continue; } const y = H(x, z), t = (R() - 0.5) * 0.16, tz = (R() - 0.5) * 0.16, h = 0.95 + R() * 0.12; b.box(mat(x, y + h / 2 - 0.12, z, t, R() * 3, tz), 0.17, h + 0.24, 0.17, WOOD); b.box(mat(x + t * 0.05, y + h - 0.02, z, t, R() * 3, tz), 0.21, 0.08, 0.21, PALE);
      if (prev) { for (const k of [0.38, 0.74]) { const j = () => (R() - 0.5) * 0.10; if (R() < 0.93) b.beam([prev[0], prev[1] + k + j(), prev[2]], [x, y + k + j(), z], 0.07, 0.13, k > 0.5 ? PALE : WOOD); }
        const mx = (prev[0] + x) / 2, mz = (prev[2] + z) / 2, L = Math.hypot(x - prev[0], z - prev[2]); const a = Math.atan2(-(z - prev[2]), x - prev[0]), lo = Math.min(y, prev[1]), hi = Math.max(y, prev[1]) + 0.9; if (firm) boxCol(mx, mz, a + Math.PI / 2, 0.10, L / 2, lo, hi, { thin: true }); else boxCol(mx, mz, a, L / 2, 0.10, lo, hi, { thin: true }); }
      prev = [x, y, z]; } };
  const along = (name, inset, keep) => { for (const l of contour((x, z) => sdRegion(name, x, z) + inset, 1.7)) fence(l.map(([x, z]) => [x, z, !keep(x, z) || H(x, z) < 1 || Math.abs(sdGorge(x, z)) < 0.9 || sample(world.path, x, z) > 0.2 || features.ladders.some(q => Math.hypot(q.x - x, q.z - z) < 1.9) || sdIsland(x, z) > -1.6])); };
  const pot = (x, z, s = 1, tip = 0, y = H(x, z)) => {
    const pr = [[0, 0], [0.20, 0], [0.33, 0.14], [0.37, 0.32], [0.30, 0.50], [0.19, 0.58], [0.22, 0.64], [0.27, 0.67], [0.25, 0.70], [0.17, 0.66], [0.15, 0.5], [0, 0.42]].map(p => new THREE.Vector2(p[0] * s, p[1] * s)), a = R() * TAU;
    const g = new THREE.LatheGeometry(pr, 14), c = R.pick(['#b06a3e', '#a4603a', '#bd7a48', '#96583a']); b.add(g, mat(x, y + (tip ? 0.3 * s : 0), z, 0, a, tip ? 1.45 : 0), c, 2);
    b.add(new THREE.CylinderGeometry(0.345 * s, 0.372 * s, 0.07 * s, 14, 1, true), mat(x, y + (tip ? 0.3 * s : 0), z, 0, a, tip ? 1.45 : 0).multiply(mat(0, 0.38 * s, 0)), '#e0b27a', 2); circle(x, z, 0.34 * s, y - 0.5, y + (tip ? 0.55 : 0.68) * s); };
  const barrel = (x, z, lie, yaw, y = H(x, z)) => {
    const g = new THREE.LatheGeometry([[0, 0], [0.30, 0], [0.37, 0.22], [0.39, 0.45], [0.37, 0.68], [0.30, 0.90], [0.26, 0.90], [0.26, 0.84], [0, 0.84]].map(p => new THREE.Vector2(...p)), 14); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) { const u = uv.getX(i), v = uv.getY(i); uv.setXY(i, v * 0.35, u * 1.6); }
    const m = lie ? mat(x, y + 0.36, z, Math.PI / 2, yaw, 0).multiply(mat(0, -0.45, 0)) : mat(x, y, z, 0, yaw, 0); b.add(g, m, '#d2bfa4', 0); for (const [h, r] of [[0.13, 0.345], [0.32, 0.388], [0.60, 0.388], [0.78, 0.345]]) b.add(new THREE.CylinderGeometry(r, r, 0.06, 14, 1, true), m.clone().multiply(mat(0, h, 0)), '#4b4a52', 2);
    if (lie) b.add(new THREE.CircleGeometry(0.255, 14), m.clone().multiply(mat(0, 0.845, 0, -Math.PI / 2)), '#1d120d', 2); circle(x, z, 0.40, y - 0.5, y + (lie ? 0.74 : 0.9)); };
  const crate = (x, z, s, a, y = H(x, z)) => { b.box(mat(x, y + s / 2, z, 0, a, 0), s * 0.92, s * 0.92, s * 0.92, WOOD); for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { b.box(mat(x, y + s / 2, z, 0, a, 0).multiply(mat(i * s * 0.45, 0, j * s * 0.45)), 0.11, s, 0.11, PALE); b.box(mat(x, y + s / 2, z, 0, a, 0).multiply(mat(0, i * s * 0.45, j * s * 0.45)), s, 0.11, 0.11, PALE); b.box(mat(x, y + s / 2, z, 0, a, 0).multiply(mat(i * s * 0.45, j * s * 0.45, 0)), 0.11, 0.11, s, PALE); } boxCol(x, z, a, s / 2, s / 2, y - 0.5, y + s); };
  const chest = (x, z, a) => {
    const y = H(x, z), BL = '#3d5fb0', GD = '#e0b04a', m = mat(x, y, z, 0, a, 0), box = (q, sx, sy, sz, c, k = 0) => b.box(m.clone().multiply(q), sx, sy, sz, c, k);
    box(mat(0, 0.24, 0), 0.98, 0.46, 0.62, BL); for (const s of [-1, 0, 1]) box(mat(s * 0.44, 0.24, 0), 0.10, 0.50, 0.67, GD, 2); box(mat(0, 0.46, 0), 1.02, 0.06, 0.66, GD, 2); box(mat(0, 0.03, 0), 1.02, 0.07, 0.66, GD, 2);
    const l = new Builder(), arc = new THREE.CylinderGeometry(0.31, 0.31, 0.98, 12, 1, false, 0, Math.PI), T = mat(0, 0, 0.31, 0, 0, Math.PI / 2); l.add(arc, T, BL, 0); for (const s of [-1, 0, 1]) l.add(new THREE.CylinderGeometry(0.335, 0.335, 0.10, 12, 1, false, 0, Math.PI), mat(s * 0.44, 0, 0.31, 0, 0, Math.PI / 2), GD, 2); l.box(mat(0, 0.02, 0.64), 0.18, 0.22, 0.07, '#f2cf6a', 2);
    const lid = withShadow(new THREE.Mesh(l.geometry()), SOLID); lid.position.set(x - Math.sin(a) * 0.31, y + 0.49, z - Math.cos(a) * 0.31); lid.rotation.order = 'YXZ'; lid.rotation.y = a; scene.add(lid); boxCol(x, z, a, 0.5, 0.33, y - 0.5, y + 0.78);
    features.chest = { x, z, y, lid, open: false }; features.clear.push([x, z, 1.4]);
  
  };
  /** loose rock at the foot of the cliffs, and around the lip and the pool of a waterfall */
  const feet = runs => {
    for (const { p, name } of runs) for (let i = 6; i < p.length - 6; i += 5 + Math.floor(R() * 13)) { const q = p[i], s = 0.22 + R() ** 2 * 0.75, d = 0.75 + s * 0.6 + R() * 0.4, x = q.x + q.nx * d, z = q.z + q.nz * d; if (sample(world.path, x, z) > 0.3 || features.ladders.some(l => Math.hypot(l.x - x, l.z - z) < 1.8) || (name === 'coast' && R() < 0.5)) continue; rock(x, z, s * 1.15, s * (0.7 + R() * 0.5), s, { ghost: s < 0.35, moss: H(x, z) < 0 ? 0.1 : 0.55 }); } };
  const lips = () => {
    for (const f of world.falls) { const sx = -f.dz, sz = f.dx, l = Math.hypot(sx, sz); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const w = (f.w / 2 + 0.25 + R() * 0.5) * s / l, bk = 0.3 + i * 0.75; rock(f.lx + sx * w - f.dx * bk, f.lz + sz * w - f.dz * bk, 0.42 + R() * 0.3, 0.5 + R() * 0.25, 0.45, { y: f.top - 0.5, up: 0.4, moss: 0.3 }); } for (let i = 0; i < 7; i++) { const w = (R() - 0.5) * f.w * 1.5; rock(f.x + sx * w / l + f.dx * (0.6 + R() * 1.6), f.z + sz * w / l + f.dz * (0.6 + R() * 1.6), 0.35 + R() * 0.35, 0.4 + R() * 0.3, 0.35 + R() * 0.3, { y: f.y - 0.42, up: 0.35, moss: 0.05, ghost: true }); } } };
  return { b, R, H, mat, boxCol, circle, rock, ladder, fence, along, pot, barrel, crate, chest, feet, lips, features };
}
/** split by region so off-screen props are culled */
export function layProps(scene, b) {
  const cells = new Map(), P = b.p; for (let i = 0; i < P.length; i += 9) { const k = Math.floor((P[i] - X0) / 34) * 10 + Math.floor((P[i + 2] - Z0) / 34); if (!cells.has(k)) cells.set(k, new Builder()); const o = cells.get(k); for (let v = 0; v < 9; v++) { o.p.push(P[i + v]); o.n.push(b.n[i + v]); o.c.push(b.c[i + v]); } for (let v = 0; v < 6; v++) { o.u.push(b.u[i / 3 * 2 + v]); o.m.push(b.m[i / 3 * 2 + v]); } }
  let first; for (const o of cells.values()) { const m = new THREE.Mesh(o.geometry()); if (!first) first = withShadow(m, SOLID); else { m.material = first.material; m.userData.depthMat = first.userData.depthMat; } scene.add(m); }
}
export function buildProps(scene, runs) {
  const R = rng(99), b = new Builder(), H = heightAt, tools = toolsFor(b, R, scene), { rock, ladder, fence, along, pot, barrel, crate, chest, feet, lips } = tools;


  // ---- ladders: placed wherever the path meets the cliff
  ladder('high', [-3.2, -25], [-3.2, -17]); ladder('meadow', [-20.5, 9], [-20.5, 20]); ladder('ridge', [-13.4, -46], [-13.4, -37]);

  // ---- fences follow the cliff edges, with gaps for ramps and ladders
  along('meadow', 1.15, (x, z) => z > 8 && x > -18.5 && x < 17 && !(x > 1.5 && x < 8.8)); along('meadow', 1.15, (x, z) => z > 8 && x > -42 && x < -31);
  along('terrace', 1.0, (x, z) => x > -25 && z > -9 && z < 4); along('high', 1.1, (x, z) => x > 21 && x < 35 && z < -17); along('high', 1.1, (x, z) => x > -24 && x < -7 && z < -17);

  // ---- bridge across the gorge
  {
    const c = [18.2, -4.4], d = [0.985, -0.172], W = crossing(sdGorge, c, [c[0] - d[0] * 9, c[1] - d[1] * 9]), Eo = crossing(sdGorge, c, [c[0] + d[0] * 9, c[1] + d[1] * 9]);
    const ax = W.x - d[0] * 1.3, az = W.z - d[1] * 1.3, bx = Eo.x + d[0] * 1.3, bz = Eo.z + d[1] * 1.3, L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, crest = (x, z, s) => { let m = -9; for (let i = 0; i <= 12; i++) for (const q of [-0.9, 0, 0.9]) m = Math.max(m, H(x + ux * s * i * 0.15 - uz * q, z + uz * s * i * 0.15 + ux * q)); return m; }, ya = crest(ax, az, 1) + 0.10, yb = crest(bx, bz, -1) + 0.10, w = 0.95, ang = Math.atan2(-uz, ux);
    const yAt = t => lerp(ya, yb, t) - Math.sin(Math.PI * clamp((t - 0.16) / 0.68)) * 0.30, n = Math.round(L / 0.36);
    for (let i = 0; i <= n; i++) { const t = i / n, p = 1 + (R() - 0.5) * 0.12; b.box(mat(ax + ux * L * t, yAt(t) + (R() - 0.5) * 0.025, az + uz * L * t, 0, ang + (R() - 0.5) * 0.05, (yAt(Math.min(1, t + 0.02)) - yAt(Math.max(0, t - 0.02))) / (0.04 * L)), 0.30, 0.09, w * 2 * p, R() < 0.3 ? PALE : WOOD); }
    for (const s of [-1, 1]) {
      const px = -uz * s * w, pz = ux * s * w; for (const [x, y, z] of [[ax, ya, az], [bx, yb, bz]]) { b.box(mat(x + px, y + 0.55, z + pz), 0.22, 1.5, 0.22, DARK); b.box(mat(x + px, y + 1.32, z + pz), 0.28, 0.10, 0.28, PALE); circle(x + px, z + pz, 0.16, y - 1, y + 1.3); }
      for (const [k, sag] of [[1.12, 0.45], [0.62, 0.30]]) for (let i = 0; i < 14; i++) { const f = t => [ax + px + ux * L * t, lerp(ya, yb, t) + k - Math.sin(Math.PI * t) * (sag + 0.3), az + pz + uz * L * t]; b.beam(f(i / 14), f((i + 1) / 14), 0.05, 0.05, '#c9ab7c'); if (k > 1 && i % 2) { const q = f(i / 14); b.beam(q, [q[0], yAt(i / 14), q[2]], 0.035, 0.035, '#b59a70'); } }
      b.beam([ax + px * 0.8, ya - 0.10, az + pz * 0.8], [bx + px * 0.8, yb - 0.10, bz + pz * 0.8], 0.12, 0.14, DARK);
    }
    features.bridge = { ax, az, ux, uz, L, w, y: yAt }; features.clear.push([ax, az, 1.8], [bx, bz, 1.8]);
  }

  // ---- ruined house with clay pots
  {
    const cx = 4.8, cz = -10.6, a = -0.20, y0 = H(cx, cz), T = (x, z) => [cx + x * Math.cos(a) + z * Math.sin(a), cz - x * Math.sin(a) + z * Math.cos(a)], tone = () => new THREE.Color('#d9dde2').multiplyScalar(0.82 + R() * 0.3);
    const wall = (x0, z0, x1, z1, prof) => { const L = Math.hypot(x1 - x0, z1 - z0), an = Math.atan2(-(z1 - z0), x1 - x0) + a, bh = 0.34; let maxTop = 0;
      for (let r = 0; r < 12; r++) { let s = r % 2 ? -0.28 : 0; while (s < L) { const w = 0.46 + R() * 0.34, m = Math.max(0, s), e = Math.min(L, s + w), t = (m + e) / 2 / L; s += w; if (e - m < 0.12 || (r + 0.5) * bh > prof(t) + (R() - 0.5) * 0.3) continue;
          const [x, z] = T(lerp(x0, x1, t), lerp(z0, z1, t)); b.box(mat(x, y0 + r * bh + bh / 2 - 0.12, z, (R() - 0.5) * 0.04, an + (R() - 0.5) * 0.05, (R() - 0.5) * 0.03), e - m - 0.035, bh - 0.03, 0.46 + R() * 0.07, tone(), 1, r * bh > prof(t) - 0.5 ? 0.75 : 0.2); maxTop = Math.max(maxTop, r * bh + bh); } }
      const seg = Math.max(1, Math.round(L / 0.8)); for (let i = 0; i < seg; i++) { const t = (i + 0.5) / seg, h = prof(t); if (h > 0.3) { const [x, z] = T(lerp(x0, x1, t), lerp(z0, z1, t)); boxCol(x, z, an, L / seg / 2, 0.26, y0 - 1, y0 + Math.floor(h / bh + 0.5) * bh - 0.12); } } };
    wall(-2.6, -2.1, 2.6, -2.1, t => 2.5 - 1.6 * Math.abs(t - 0.25) - (t > 0.55 && t < 0.72 ? 1.3 : 0)); wall(-2.6, -2.1, -2.6, 1.9, t => 2.1 - t * 1.75); wall(2.6, -2.1, 2.6, 1.9, t => t > 0.42 && t < 0.70 ? 0 : t > 0.7 ? 2.7 - (t - 0.7) * 2 : 1.7 - t); wall(-2.6, 1.9, -0.9, 1.9, t => 0.7 - t * 0.5);
    { const [x, z] = T(2.6, 0.12); b.box(mat(x, y0 + 2.62, z, 0, a + Math.PI / 2, 0.03), 1.9, 0.30, 0.52, '#d4d8dc', 1, 0.8); }
    for (let i = 0; i < 9; i++) { const [x, z] = T((R() - 0.5) * 7, 2.4 + R() * 1.4); b.box(mat(x, H(x, z) + 0.08, z, R() * 0.5, R() * 3, R() * 0.4), 0.45, 0.28, 0.38, tone(), 1, 0.4); }
    [[-1.9, -1.35], [-1.15, -1.45], [-0.4, -1.35], [0.4, -1.5]].forEach(([x, z]) => pot(...T(x, z), 1.0)); [[-1.5, 2.75], [-0.72, 2.85], [0.1, 2.72]].forEach(([x, z]) => pot(...T(x, z), 1.12)); pot(...T(1.3, 0.8), 0.95, 1);
    features.clear.push([cx, cz, 4.0]); features.gems.push([...T(0.9, 0.2), 0], [...T(-2.6, -2.1), 2.2]);
  }
  pot(-10.8, 9.6, 1.05); pot(-10.1, 10.1, 0.9); pot(29.5, -9.8, 1.1); pot(30.2, -9.2, 0.9);

  // ---- barrels in the lane below the cliff
  for (let i = 0; i < 5; i++) { const x = 9.6 + i * 0.92, z = 18.3 + Math.sin(i * 2.1) * 0.12; barrel(x, z, true, (R() - 0.5) * 0.2); } barrel(14.4, 18.6, false, 1); barrel(-2.2, -17.0, false, 0.4); barrel(-1.4, -17.4, false, 1.9); barrel(27.8, -8.4, false, 0.2);
  crate(14.0, 17.2, 0.85, 0.3); crate(28.9, -7.6, 0.9, 0.5); crate(28.5, -10.6, 0.8, 1.2); crate(-15.6, -38.2, 0.8, 0.2);

  chest(-22.8, -3.4, 0.5);   // on its terrace; the lid is a separate, animated mesh

  // ---- standing stone with a glowing rune
  {
    const x = 5.6, z = -28.4, y = H(x, z), g = boulder(4242, 0.62, 1.75, 0.46, 4); b.add(g, mat(x, y + 0.95, z, 0.03, 0.4, -0.05), '#c9c3c9', 1, 0.45); circle(x, z, 0.6, y - 1, y + 2.5);
    for (const [dy, dx, w, h, r] of [[1.62, 0, 0.30, 0.06, 0.7], [1.62, 0, 0.30, 0.06, -0.7], [1.22, 0, 0.06, 0.46, 0], [0.92, 0, 0.24, 0.06, 0]]) b.box(mat(x, y, z, 0.03, 0.4, -0.05).multiply(mat(dx, dy, 0.43, 0, 0, r)), w, h, 0.05, '#a77bff', 3); features.glow.push([x, y + 1.3, z]); features.clear.push([x, z, 0.8]);
    for (let i = 0; i < 6; i++) { const q = i / 6 * TAU; rock(x + Math.cos(q) * 1.5, z + Math.sin(q) * 1.5, 0.22 + R() * 0.12, 0.22, 0.24, { ghost: true }); } features.gems.push([x + 0.9, z + 1.1, 0]);
  }
  // ---- the ring of stones on the high ground in the west: the old golem's home (places.js). The stones stand far enough apart for him, too
  {
    const { x: cx, z: cz } = MONOLITH, Q = rng(48) /* dice of its own: nothing else in the land moves for it */; features.clear.push([cx, cz, 13], [cx, cz + 9, 10]);
    for (let i = 0; i < 9; i++) { const a = (i + 0.5) / 9 * TAU, x = cx + Math.cos(a) * 7.6, z = cz + Math.sin(a) * 6 /* between the cliff behind and the drop in front */, y = H(x, z), h = i % 3 === 1 ? 0.8 : 1.5 + Q() * 0.6, yaw = Math.atan2(cx - x, cz - z), m = mat(x, y, z, 0.05 - Q() * 0.12, yaw, (Q() - 0.5) * 0.14); b.add(boulder(4300 + i, 0.6, h, 0.42, 4), m.clone().multiply(mat(0, h * 0.55, 0)), '#a9a6b4', 1, 0.5); circle(x, z, 0.62, y - 1, y + h * 1.4);
      if (h > 1) { for (const [dx, dy, w, l, r] of [[0, 1.15, 0.06, 0.62, 0], [0.1, 1.3, 0.05, 0.26, -0.8], [-0.1, 1.02, 0.05, 0.26, -0.8], [0, 0.72, 0.2, 0.05, 0]]) b.box(m.clone().multiply(mat(dx, h * 0.45 * dy + 0.1, 0.41, 0, 0, r)), w, l * h * 0.5, 0.06, '#7fe6ff', 3); if (i % 3 === 0) features.glow.push([x, y + 1.2, z]); } }
    /* a floor of old slabs, a third of them gone */ for (const [n, r, s] of [[1, 0, 1.5], [7, 1.75, 1.35], [13, 3.35, 1.3], [19, 4.95, 1.25]]) for (let i = 0; i < n; i++) { if (r > 2 && Q() < 0.34) continue; const a = i / n * TAU + r, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; b.box(mat(x, H(x, z) - 0.03, z, (Q() - 0.5) * 0.05, -a + (Q() - 0.5) * 0.2, (Q() - 0.5) * 0.05), s, 0.14, s * 0.92, ['#8f8d9b', '#9d9aa6', '#83818f'][Math.floor(Q() * 3)], 1, 0.25); }
  }
  // ---- fallen trunk, sign, stepping stones
  { const x = -17.5, z = -26, y = H(x, z), g = new THREE.CylinderGeometry(0.34, 0.42, 4.6, 11, 6), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) { const u = uv.getX(i), v = uv.getY(i); uv.setXY(i, v * 1.4, u * 1.5); } b.add(g, mat(x, y + 0.34, z, 0, -0.5, Math.PI / 2 - 0.05), DARK, 0, 0.5); for (let i = -4; i <= 4; i++) circle(x + Math.cos(0.5) * i * 0.52, z + Math.sin(0.5) * i * 0.52, 0.38, y - 1, y + 0.72); features.gems.push([x, z, 0.8]); }
  { const x = 2.4, z = 4.6, y = H(x, z); b.box(mat(x, y + 0.65, z, 0, 0.2, 0.03), 0.12, 1.5, 0.12, DARK); b.box(mat(x + 0.12, y + 1.18, z + 0.08, 0, 0.35, 0.04), 0.95, 0.26, 0.07, PALE); b.box(mat(x - 0.10, y + 0.88, z + 0.08, 0, -0.35, -0.05), 0.85, 0.24, 0.07, PALE); circle(x, z, 0.14, y - 1, y + 1.4); }
  for (let i = 0; i < 6; i++) { const t = i / 5, x = lerp(18.4, 25.2, t), z = lerp(22.6, 18.4, t) + (R() - 0.5) * 0.4; rock(x, z, 0.62, 0.60, 0.62, { y: -0.18, up: 0, moss: 0.3, detail: 3 }); colliders[colliders.length - 1].top = 0.34; colliders[colliders.length - 1].flat = true; }

  // ---- boulders: the big mossy one below the cliff, cliff feet, river banks, waterfall lip
  rock(-5.4, 16.2, 2.5, 1.9, 1.6, { moss: 0.8 }); rock(-7.8, 16.7, 1.3, 1.1, 1.1, { moss: 0.7 }); rock(-3.1, 16.9, 0.9, 0.7, 0.8, { moss: 0.6 }); rock(-20, 23.6, 1.6, 1.5, 1.3); rock(33, 18, 1.9, 1.6, 1.6); rock(-31, -10.5, 1.4, 1.2, 1.2); rock(24, -28, 1.5, 1.6, 1.3); rock(-41, -24.5, 1.7, 1.8, 1.4); rock(8, 48, 1.8, 1.3, 1.5); rock(-30, 44, 1.6, 1.3, 1.4);
  feet(runs); lips();



  // ---- gems: the easy ones on paths, the rest reward climbing and swimming
  const G = features.gems; for (const [x, z, d = 0] of [[-1.4, 2.1], [-0.5, 3.2], [-7.6, -8], [5, 18.4], [-15, 20], [-33, 25.6], [15, 33], [12, 45], [-8, 36], [-23, -11], [-38, -2], [-46, 3], [-32, -27], [-44, -44], [-13.4, -45.5], [2, -50], [31, -52], [48, -50], [43, -8], [31, 4], [40, 24], [21, -38.5], [-46, 40], [30, 38]]) G.push([x, z, d]);
  const f0 = world.falls[0]; G.push([f0.lx + f0.dx * 0.9, f0.lz + f0.dz * 0.9, 0.5]);           // behind the big waterfall
  features.slimes.push([4.8, -2.6], [-9.5, 3.4], [-24, 25], [27, -13], [-8, -31], [31, -30], [-30, 34], [8, 36], [-36, 1]);

  // the west: the city, its wall and the farmland
  buildTown(b, tools);
  layProps(scene, b);


}
