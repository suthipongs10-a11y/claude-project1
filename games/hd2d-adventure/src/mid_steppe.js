// ที่ราบสูงลมหนาว: a land between two others, for gaining levels. No boss and no mini-boss lives here
// A high steppe above a sea of clouds. In the south the last sand of the desert blows over dry straw grass, round the camp of felt tents; in the middle a great
// cairn with lines of prayer flags stands on its swell of ground; in the north the first snow lies in patches, a small tarn is frozen over, and two towers of
// stone hold the way up into the mountains. A plateau on either side, each with gentle ways up, so that nothing is a dead end.
import { MIDDLE, middle } from './middle_foes.js';

const FELT = '#efe6d4', SMOKE = '#cbbfa9', TIMBER = '#8a6547', DARK = '#5f4634', RUST = '#b4452e', TEAL = '#2f7f86', GOLD = '#e0b04a', STONE = '#f0eadd', TAN = '#e6c79c', SNOW = '#e4ecf6', ROPE = '#d9cbb0';
const FLAGS = ['#4f8fd8', '#f1efe6', '#cf4a3a', '#5aa86a', '#e9bd4e'];
const CAMP = [12, 40], OVOO = [-10, -4.5], TARN = [-5, -23, 5.6], GATE = [1, -47];
/** who stands where, in local metres: levels rise from the camp to the north, and from each camp the next ones are in sight. (The plants keep clear of the view to them) */
const MOBS = [['mummy', -10, 28, 4], ['scorpion', -31, 33, 4, 22], ['cactus', -49, 21, 4], ['cactus', 37, 27, 4], ['ram', -29, 14, 4], ['ram', -6, 10, 4], ['ram', 18, 14, 4], ['ram', 44, 8, 4],
  ['hawk', -51, 1, 4], ['hawk', -25, -6, 4], ['hawk', 5, -11, 4], ['hawk', 28, -5, 4], ['wolf', 51, -13, 4], ['wolf', -47, -18, 4], ['frost', -21, -28, 4], ['frost', 15, -30, 4], ['yeti', 38, -38, 4]];
/** 0 in the south, 1 where the snow begins to win */
const north = z => { const t = Math.max(0, Math.min(1, (4 - z) / 40)); return t * t * (3 - 2 * t); };

const realm = k => {
  const { pts, road, near, noise, smooth, S } = k;
  // the land bends every edge a little; bending the corners the same way beforehand puts them where they are written
  const poly = s => pts(s).map(([x, z]) => [x + noise(x * 0.07, z * 0.07) * 2.6 + noise(x * 0.19 + 9, z * 0.19) * 1.05, z + noise(x * 0.07 + 40, z * 0.07 + 7) * 2.8 + noise(x * 0.19, z * 0.19 + 21) * 1.15]);
  return {
    bounds: k.box, base: 4.0, roll: 0.4, lava: 'cloud' /* who steps off the edge is carried back by the wind */,
    // long swells, and the round rise under the cairn
    dunes: (x, z) => { const u = x - S, d = Math.hypot(u - OVOO[0], (z - OVOO[1]) * 1.15), c = Math.hypot(u - CAMP[0], z - CAMP[1]), t = Math.hypot(u - TARN[0], z - TARN[1]); return (noise(x * 0.033 + 3, z * 0.045 + 8) * 1.0 + noise(x * 0.075 + 20, z * 0.06) * 0.35) * smooth(7, 15, c) * smooth(6, 13, t) * smooth(6, 14, d) + 1.7 * smooth(10.5, 3, d); },
    coast: pts('-62,-43 -41,-55 -10,-56 22,-58 50,-54 65,-37 61,-15 68,6 62,28 47,43 24,52 -10,50 -40,52 -60,39 -67,16 -60,-3 -68,-24'),
    regions: [
      { k: 'west', h: 7.3, poly: poly('-90,11 -57,11.5 -45,9.5 -37,5 -34,-8 -36,-21 -41,-31 -36,-44 -33,-72 -90,-72') },
      { k: 'east', h: 7.6, poly: poly('24,-72 23,-47 26,-29 38,-26 52,-26.5 90,-31 90,-72') }],
    // wide grassy slopes: two up to each plateau
    ramps: [{ r: 'west', x: -51, z: 10.8, dx: 0, dz: 1, half: 3.6, w: 5.0 }, { r: 'west', x: -34.6, z: -13, dx: 1, dz: 0, half: 4.0, w: 5.0 }, { r: 'west', x: -38.4, z: -37.5, dx: 0.94, dz: 0.34, half: 3.6, w: 5.0 }, { r: 'east', x: 40, z: -26.2, dx: 0, dz: 1, half: 4.0, w: 5.0 }, { r: 'east', x: 24.4, z: -39, dx: -1, dz: 0, half: 3.8, w: 5.0 }].map(r => ({ ...r, x: r.x + S })) /* the map counts from its own middle: without S the slopes lie 51 m away and the edges stay walls */,
    ice: [[TARN[0] + S, TARN[1], TARN[2], 3.8]],
    paths: [road(1.4, '12,41 9,30 6,20 4,10 1,2 0,-6 2,-16 4,-26 2,-36 1,-46'), road(1.1, '6,20 -8,20 -22,22 -38,25 -48,18 -51,10 -51,-2 -45,-10 -34,-13 -22,-14 -8,-13 0,-8'), road(1.1, '10,33 22,28 32,20 38,10 40,-2 42,-14 40,-25 39,-34'), road(1.0, '4,-30 14,-37 24,-39 38,-38'), road(1.0, '2,-36 -10,-36 -26,-36 -38,-37 -49,-36')],
    clearings: [[CAMP[0] + S, CAMP[1], 5.4], [OVOO[0] + S, OVOO[1], 4.6], [GATE[0] + S, GATE[1], 3]],
    camp: { x: CAMP[0] + S, z: CAMP[1], r: 9 }, keeper: [16.8, 37.4],
    warps: [{ id: 'in', name: 'ค่ายกระโจมขนสัตว์', at: [7.2, 37.4], to: [9.2, 38.2] }, { id: 'deep', name: 'ทางขึ้นเขาหิมะ', at: [7.4, -42.6], to: [5.2, -41.6] }],
    zones: [{ id: 'camp', name: 'ค่ายกระโจมขนสัตว์', note: 'เขตปลอดภัย มอนสเตอร์ไม่เข้ามา', css: '#ffd76a', at: (x, z) => near(x, z, ...CAMP, 9) }, { id: 'all', name: 'ที่ราบสูงลมหนาว', note: 'ทุ่งหญ้าแห้งบนที่ราบสูง หิมะแรกเพิ่งโปรย มีแต่มอนสเตอร์ธรรมดา เหมาะกับการเก็บเลเวล', css: '#c9d8a8', at: () => true }],
    labels: [['ค่ายกระโจมขนสัตว์', 12, 47], ['กองหินธงลม', -10, -7], ['ทุ่งแพะภูผา', 26, 18], ['ผาหมาป่า', -48, -24], ['บึงน้ำแข็งน้อย', -6, -29], ['ไหล่เขาเยติ', 40, -45], ['ประตูลมเหนือ', 0, -52]],
    mobs: MOBS.map(m => [...m]), chest: [-52, -40], gems: [] };
};

const theme = {
  day: { uSunCol: [2.72, 2.50, 2.18], uSky: [0.40, 0.56, 0.86], uBounce: [0.27, 0.28, 0.26], uFog: [0.60, 0.73, 0.88] }, night: { uSunCol: [0.54, 0.74, 1.24], uSky: [0.135, 0.195, 0.37], uBounce: [0.07, 0.085, 0.13], uFog: [0.045, 0.080, 0.165] },
  uZenith: [0.17, 0.38, 0.74], uCloudC: [1.22, 1.20, 1.18], uFogK: 0.95,
  uCover: [0.278, 0.220, 0.102, 0.92], uCoverK: 0.70, uDirtT: [1.10, 1.02, 0.92], uRockT: [0.98, 0.95, 0.96],
  uBlade0: [0.100, 0.078, 0.034], uBlade1: [0.250, 0.200, 0.086], uBlade2: [0.560, 0.470, 0.240], grass: 0.72,
  uLiq: 4, uDeep: [0.50, 0.62, 0.86], uShallow: [0.92, 1.00, 1.10], uFoamC: [1.20, 1.20, 1.18],
  motes: { v: [1.5, -0.10, 0.6], c: [1.9, 1.9, 1.8, 0.6], s: 0.026, n: 1.3, leaf: [[0.62, 0.50, 0.22], [0.80, 0.72, 0.46]], glow: [0.5, 0.7, 1.0] },
  map: { water: [[206, 220, 238], [172, 194, 224]], land: [178, 160, 100], path: [30, 14, 6], rock: [128, 120, 112], tree: ['#5f7a52', '#4c6a50'], pave: [150, 200, 226], back: '#8fb0cc' }, birds: 0.5, root: -1,
};

const grow = k => {
  const { THREE, Builder, Cards, mat, nrm, tube, rng, lerp, smooth, noise, fbm, TAU, S, stones, like, pine, crossed, PINEC } = k, D = like('desert').model, W = like('snow').model;
  /** a pine that has stood in the same wind all its life: the trunk leans, the flat boughs all stream one way */
  const bent = seed => { const r = rng(seed), b = new Builder(), c = new Cards(), h = r.range(3.0, 3.8), at = t => [h * 0.85 * t ** 1.6 + 0.14 * Math.sin(t * 5), h * t * (1 - 0.12 * t) - 0.35 * (1 - t), 0.18 * Math.sin(t * 4 + seed)]; tube(b, [0, 0.2, 0.4, 0.6, 0.8, 1].map(at), 0.27, 0.09, '#a58c74', 8);
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + r(); b.box(mat(Math.cos(a) * 0.26, 0.02, Math.sin(a) * 0.26, 0, -a, -0.5), 0.6, 0.15, 0.14, '#94806c'); }
    const shelf = (t, L, R, z) => { const p = at(t), e = [p[0] + L, p[1] + 0.22, p[2] + z]; tube(b, [p, [p[0] + L * 0.5, p[1] + 0.02, p[2] + z * 0.6], e], 0.09, 0.04, '#94806c', 5); const n = Math.round(30 * R); for (let i = 0; i < n; i++) { const a = i * 2.39996 + r(), q = Math.sqrt((i + 0.4) / n), x = Math.cos(a) * q * R * 1.55 + 0.25 * R, y = 0.26 * (1 - q * q) + (i % 3 ? 0.06 : -0.16), w = Math.sin(a) * q * R * 0.92; c.puff(i % 2, [e[0] + x, e[1] + y, e[2] + w], nrm(Math.cos(a) * q * 0.7 - 0.1, 0.85 - (i % 3 ? 0 : 0.7), Math.sin(a) * q * 0.7), r.range(0.52, 0.74), [(i % 3 ? 1.02 : 0.62) * r.range(0.88, 1.08), i % 3 ? 0.7 : 0.2, 0.55, 0], r() < 0.5); } };
    shelf(0.46, 1.15, 0.74, 0.62); shelf(0.62, 1.05, 0.70, -0.80); shelf(0.78, 1.15, 0.84, 0.36); shelf(0.98, 0.55, 0.92, -0.10); return { wood: b.geometry(), leaf: c.geometry(), r: h + 1.6 }; };
  // nothing tall where somebody fights, nor just south of it, where it would stand before the lens
  const open = (x, z, f = 1) => { const u = x - S; for (const m of MOBS) { const dx = Math.abs(u - m[1]), dz = z - m[2]; if (dx < 7.6 && dz > -7.8 && dz < 7.6 + 5 * f) return false; } return !(Math.hypot(u - CAMP[0], z - CAMP[1]) < 12 || Math.hypot(u - OVOO[0], z - OVOO[1]) < 11 || (Math.abs(u - GATE[0]) < 9 && z < -37) || (Math.abs(u - CAMP[0]) < 9 && z > 34)); };
  const wood = (x, z) => smooth(0.02, 0.34, fbm(x * 0.055 + 13, z * 0.055 + 2));
  return {
    model: { bent0: () => bent(5), bent1: () => bent(12), pineW0: () => pine(5), pineW1: () => pine(9), cact0: D.cact0, cact1: D.cact1, bare0: W.bare0, sage: () => k.bush(9), low: W.bush, dry: () => crossed(4, 1.15, 0.80, 0), tall0: () => crossed(4, 1.35, 1.25, 0, 3, 0.55), tall1: () => crossed(4, 1.0, 1.45, 0, 4, 0.6), sandstone: () => stones(40, '#e2b98c', 0), stone: () => stones(60, '#cdcac4', 0.35), edel: () => k.board(6, 0.78, 0.74, 1) },
    big: [[['bent0', 'bent1'], ['#3f6650', '#38594a', '#4b7050'], (x, z) => open(x, z, 0.8) ? (1 - 0.75 * north(z)) * (0.09 + 0.55 * wood(x, z)) : 0, 4.4, 0.34, [0.95, 1.4]],
      [['pineW0', 'pineW1'], ['#6f8f88', '#86a39e', '#5d7f74', '#9ab2b0'], (x, z) => open(x, z, 1.4) ? smooth(-8, -26, z) * (0.10 + 0.75 * wood(x + 30, z)) : 0, 3.4, 0.3, [0.8, 1.2]],
      [['cact0', 'cact1'], [], (x, z) => open(x, z, 0) ? 0.20 * smooth(12, 24, z) : 0, 7, 0.36, [0.7, 1.0]],
      [['bare0'], [], (x, z) => open(x, z) ? 0.03 : 0, 9, 0.3, [0.7, 1.0]]],
    small: [[['tall0', 'tall1'], ['#a68e52', '#98804a', '#b39c60'], 0.36, [0.6, 1.05], 2400], [['dry'], ['#b59a4e', '#a88c44', '#c2ab62'], 0.45, [0.6, 1.15], 2400], [['sage'], ['#8d9a5a', '#7f8a52', '#a39a5c'], 0.15, [0.45, 0.95], 1500], [['low'], ['#4f6f48', '#5b7a4e'], 0.07, [0.4, 0.8], 1200], [['stone'], [], 0.14, [0.7, 1.7], 1300], [['edel'], [], 0.05, [0.85, 1.0], 1100]],
  };
};

// ---- what lies on the ground: snow, blown sand, the ice of the tarn. One thin sheet that follows the ground and takes the light and the shadows of the land
const SHEET_VERT = `attribute vec2 aK; varying vec3 vW, vN; varying vec2 vK; varying float vDepth; void main() { vW = position; vN = normal; vK = aK; vec4 mv = viewMatrix * vec4(position, 1.); vDepth = -mv.z; gl_Position = projectionMatrix * mv; }`;
const SHEET_FRAG = `varying vec3 vW, vN; varying vec2 vK; uniform sampler2D tGrassN;
void main() {
  vec4 m = texture2D(uMap, MAPUV(vW.xz)); vec3 gn = texture2D(tGrassN, vW.xz / 12.8).xyz; vec2 p = floor(vW.xz * 18.) / 18.; vec3 N = normalize(vN);
  float n = (texture2D(uNoise, p * .017 + .2).r - .5) * 1.15 + (texture2D(uNoise, p * .063 + .7).g - .5) * .55 + (gn.z - .5) * .30, road = smoothstep(.34, .62, m.r + (gn.z - .5) * .4), flat_ = smoothstep(.74, .86, N.y), ice = smoothstep(.42, .58, m.a);
  float sn = vK.x + n, sa = vK.y + n * .8, a = smoothstep(.46, .54, sn) * (1. - road * .92) * flat_, s = smoothstep(.30, .80, sa) * .85 * (1. - road * .5) * flat_ * (1. - a); a = max(a, ice);
  if (max(a, s) < .02) discard;
  vec3 c = vec3(.365, .420, .520) * mix(.84, 1.04, smoothstep(.46, .66, sn)) * (1. + (macro(vW.xz) - .5) * .16);
  if (ice > .01) { vec4 q = texture2D(uNoise, p * .045), g = texture2D(uNoise, p * .045 + .37); float cr = min(abs(q.b - g.b), abs(q.a - g.a) * 1.2); vec3 i = mix(vec3(.070, .200, .330), vec3(.150, .320, .455), q.r); i = mix(i, vec3(.42, .56, .68), smoothstep(.018, .005, cr) * .55); i = mix(i, c, smoothstep(.62, .80, texture2D(uNoise, p * .11).g + (1. - ice) * .6)); c = mix(c, i, ice); N = vec3(0., 1., 0.); }
  float u = (dot(vW.xz, vec2(.82, .57)) + (texture2D(uNoise, vW.xz * .021).r - .5) * 5.) * 7.2, w = (1. - smoothstep(.35, 1.4, fwidth(u))) * s; c = mix(vec3(.44, .275, .125) * (1. + sin(u) * .06 * w), c, a / max(a + s, 1e-3));
  vec3 L = uSunCol * sat(dot(N, uSun)) * shadowAt(vW, N) * cloudAt(vW.xz) + ambient(N) * mix(1., m.g, 1. - ice); vec2 q = vW.xz - uPlayer.xz; L *= 1. - .42 * smoothstep(.52, .08, length(q)) * step(abs(uPlayer.y - vW.y), 1.);
  float al = max(a, s); gl_FragColor = vec4(fogged(c * L, vW) * al, al);
}`;
/** lays it. amount(x, z) = [snow, sand] in local metres, 0 = never, 1 = everywhere. The first lines of every shader of the game (sun, noise, mist) are taken from a thing that already stands in the land */
function sheet(k, amount) {
  const { THREE, H, S, features } = k, lid = features.chest?.lid, home = lid?.parent, S0 = lid?.material, cut = S0?.fragmentShader?.indexOf('varying vec3 vW, vN, vC') ?? -1, cutV = S0?.vertexShader?.indexOf('attribute vec3 color') ?? -1; if (!home || cut < 1 || cutV < 1) return null;
  const m = new THREE.ShaderMaterial({ uniforms: S0.uniforms, vertexShader: S0.vertexShader.slice(0, cutV) + SHEET_VERT, fragmentShader: S0.fragmentShader.slice(0, cut) + SHEET_FRAG, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1.5, polygonOffsetUnits: -6, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
  const E = 0.5, T = 18, n = T / E; for (let z0 = -60; z0 < 60; z0 += T) for (let x0 = -74; x0 < 74; x0 += T) {
    const P = [], N = [], K = [], I = [], id = new Map(), vert = (i, j) => { const q = j * (n + 1) + i; if (id.has(q)) return id.get(q); const x = x0 + i * E + S, z = z0 + j * E, dx = H(x - E, z) - H(x + E, z), dz = H(x, z - E) - H(x, z + E), l = Math.hypot(dx, 2 * E, dz), v = P.length / 3; P.push(x, H(x, z) + 0.035, z); N.push(dx / l, 2 * E / l, dz / l); K.push(...amount(x - S, z)); id.set(q, v); return v; };
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = x0 + i * E, z = z0 + j * E, a = amount(x + 0.25, z + 0.25); if (Math.max(a[0], a[1]) < -0.35 || H(x + S, z) < 1.2) continue; const A = vert(i, j), B = vert(i + 1, j), C = vert(i, j + 1), Q = vert(i + 1, j + 1); if (Math.abs(P[A * 3 + 1] - P[Q * 3 + 1]) < Math.abs(P[B * 3 + 1] - P[C * 3 + 1])) I.push(A, C, Q, A, Q, B); else I.push(A, C, B, B, C, Q); }
    if (!I.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 2)); g.setIndex(I); g.computeBoundingSphere(); const q = new THREE.Mesh(g, m); q.renderOrder = -2; home.add(q); }
  return { S0, home, lid };
}

const scene = k => {
  const { THREE, b, R, H, X, mat, cone, clear, plan, tint, circle, boxCol, features, rock, crate, barrel, pot, fire, log, post, bones, fallen, ruin, TAU, M, T } = k, V = (m, x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(m).toArray(), cx = X(CAMP[0]), cz = CAMP[1], cloth = new k.b.constructor();
  const lay = sheet(k, (x, z) => { const d = Math.hypot(x - CAMP[0], z - CAMP[1]); return [-0.62 + 1.42 * north(z) + 0.18 * Math.max(0, Math.min(1, (-34 - z) / 14)), -0.42 + 1.12 * Math.max(0, Math.min(1, (z - 6) / 26)) - 0.55 * Math.max(0, 1 - d / 13)]; });

  // ---- pieces
  /** one flag or scarf that hangs from a line: a strip in four parts that sways slowly. The second number of aM says how far (below zero, so no grass grows on it) */
  const flag = (x, y, z, a, w, h, c) => { const co = new THREE.Color(c), ca = Math.cos(a) * w / 2, sa = -Math.sin(a) * w / 2, n = 3; for (let i = 0; i < n; i++) { const y0 = y - h * i / n, y1 = y - h * (i + 1) / n, q0 = -0.01 - i / n, q1 = -0.01 - (i + 1) / n, P = [[-1, y0, q0], [-1, y1, q1], [1, y1, q1], [-1, y0, q0], [1, y1, q1], [1, y0, q0]]; for (const [s, v, q] of P) { cloth.p.push(x + ca * s, v, z + sa * s); cloth.n.push(Math.sin(a) * 0.5, 0.75, Math.cos(a) * 0.5); cloth.c.push(co.r, co.g, co.b); cloth.u.push(0, 0); cloth.m.push(2, q); } } };
  /** a line of prayer flags between two points, sagging a little */
  const line = (p, q, { every = 0.62, sag = 0.45, w = 0.42, h = 0.44, off = 0 } = {}) => { const L = Math.hypot(q[0] - p[0], q[2] - p[2]), n = Math.max(3, Math.round(L / every)), a = Math.atan2(-(q[2] - p[2]), q[0] - p[0]), at = t => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t - Math.sin(t * Math.PI) * sag, p[2] + (q[2] - p[2]) * t]; for (let i = 0; i < n; i++) { const A = at(i / n), B = at((i + 1) / n), C = at((i + 0.5) / n); b.beam(A, B, 0.03, 0.03, ROPE, 2); if (i || n < 6) flag(C[0], C[1] - 0.02, C[2], a, w, h, FLAGS[(i + off) % 5]); } };
  const pole = (x, z, h, c = TIMBER) => { const y = H(x, z); b.box(mat(x, y + h / 2 - 0.2, z, 0, R()), 0.13, h + 0.4, 0.13, c); b.add(new THREE.IcosahedronGeometry(0.13, 1), mat(x, y + h + 0.08, z), GOLD, 2); circle(x, z, 0.16, y - 1, y + h); return [x, y + h - 0.12, z]; };
  /** a round tent of white felt on a lattice, with a painted door, ropes, and a ring at the top that lets the light out */
  const ger = (x, z, a, r = 2.3, { band = RUST, door = '#c25a2c', stove = true } = {}) => { const y = H(x, z) - 0.05, m = mat(x, y, z, 0, a, 0), q = (u, v, t, rx = 0, ry = 0, rz = 0) => m.clone().multiply(mat(u, v, t, rx, ry, rz)), h = 1.55, up = 1.15, n = 28, cr = 0.48;
    b.add(new THREE.CylinderGeometry(r + 0.10, r + 0.18, 0.24, n), q(0, 0.10, 0), '#a08a70', 2); b.add(new THREE.CylinderGeometry(r, r * 1.02, h, n, 1, true), q(0, h / 2 + 0.1, 0), FELT, 2);
    b.add(new THREE.CylinderGeometry(cr, r + 0.16, up, n, 3, true), q(0, h + 0.1 + up / 2 - 0.02, 0), FELT, 2); b.add(new THREE.CylinderGeometry(r + 0.17, r + 0.10, 0.16, n, 1, true), q(0, h + 0.06, 0), SMOKE, 2);
    b.add(new THREE.CylinderGeometry(r + 0.03, r + 0.04, 0.34, n, 1, true), q(0, h - 0.18, 0), band, 2); for (let i = 0; i < 18; i++) { const e = (i + 0.5) / 18 * TAU; if (Math.abs(Math.atan2(Math.sin(e), Math.cos(e))) < 0.34) continue; b.box(q(Math.sin(e) * (r + 0.05), h - 0.18, Math.cos(e) * (r + 0.05), 0, e).multiply(mat(0, 0, 0, 0, 0, Math.PI / 4)), 0.17, 0.17, 0.04, GOLD, 2); }
    for (const v of [0.55, 0.95]) b.add(new THREE.CylinderGeometry(r + 0.035, r + 0.045, 0.05, n, 1, true), q(0, v, 0), '#a4835c', 2);
    for (let i = 0; i < 10; i++) { const e = (i + 0.5) / 10 * TAU, s = Math.sin(e), c = Math.cos(e); b.beam(V(m, s * (cr + 0.03), h + 0.12 + up, c * (cr + 0.03)), V(m, s * (r + 0.2), h + 0.13, c * (r + 0.2)), 0.045, 0.045, '#a4835c', 2); }
    b.add(new THREE.TorusGeometry(cr, 0.09, 6, 18), q(0, h + 0.1 + up, 0, Math.PI / 2), DARK, 2); b.add(new THREE.CircleGeometry(cr, 18), q(0, h + 0.07 + up, 0, -Math.PI / 2), '#ffcf7a', 4); for (let i = 0; i < 3; i++) b.box(q(0, h + 0.17 + up, 0, 0, i * Math.PI / 3), cr * 2, 0.06, 0.06, DARK, 2);
    b.box(q(0, 0.86, r + 0.04), 1.14, 1.62, 0.20, DARK); b.box(q(0, 0.82, r + 0.12), 0.92, 1.42, 0.12, door); for (const s of [-1, 1]) { b.box(q(s * 0.23, 0.82, r + 0.19), 0.34, 1.22, 0.04, '#d8803c', 2); b.box(q(s * 0.23, 0.95, r + 0.215), 0.18, 0.18, 0.03, GOLD, 2); b.box(q(s * 0.62, 0.9, r + 0.08), 0.10, 1.7, 0.24, TEAL, 2); } b.box(q(0, 1.70, r + 0.08), 1.36, 0.14, 0.30, TEAL, 2);
    if (stove) { const e = 2.5, u = Math.sin(e) * r * 0.55, w = Math.cos(e) * r * 0.55; b.add(new THREE.CylinderGeometry(0.10, 0.10, 1.5, 8), q(u, h + 0.95, w), '#4b4a52', 2); b.add(new THREE.CylinderGeometry(0.16, 0.16, 0.08, 8), q(u, h + 1.72, w), '#4b4a52', 2); const [px, py, pz] = V(m, u, h + 1.8, w); features.fires.push({ x: px, y: py, z: pz, kind: 'smoke' }); }
    circle(x, z, r + 0.15, y - 1, y + h + 0.8); features.tall.push({ x, z, ux: 1, uz: 0, hx: r, hz: r, base: 0, top: y + h + up }); clear(x, z, r + 0.7); plan(x, z, a, r * 0.8, r * 0.8, '#f6efe0'); };
  /** stones laid one on another by those who came past */
  const cairn = (x, z, h, r, { top = '', snow = 0, col = STONE } = {}) => { const y0 = H(x, z) - 0.2; let y = y0, i = 0; while (y < y0 + h) { const t = (y - y0) / h, w = r * (1 - t * 0.62), e = k.lerp(0.42, 0.24, t) * R.range(0.85, 1.15), n = t > 0.82 ? 1 : Math.max(3, Math.round(w * 4.2)); if (n === 1) T.rock(x, z, w * 1.05, e, w, { y: y + e * 0.3, col, moss: snow ? 0.9 : 0, ghost: true, detail: 2 }); else for (let j = 0; j < n; j++) { const a = (j + (i % 2) * 0.5) / n * TAU + R() * 0.3; T.rock(x + Math.cos(a) * w * 0.62, z + Math.sin(a) * w * 0.62, w * R.range(0.42, 0.56), e * 0.95, w * R.range(0.42, 0.56), { y: y + e * 0.2, col: tint(col, 0.82, 1.12), moss: 0, ghost: true, detail: 2 }); } y += e * 1.12; i++; } if (snow) b.add(new THREE.IcosahedronGeometry(r * 0.44, 1), mat(x, y - 0.02, z, 0, 0, 0, [1, 0.42, 1]), SNOW, 2); circle(x, z, r, y0 - 1, y0 + h); clear(x, z, r + 0.4); void top; return y; };
  /** a carved stone of the old riders */
  const stele = (x, z, h, a, c = '#aeb2b4') => { const y = H(x, z) - 0.25, m = mat(x, y, z, (R() - 0.5) * 0.10, a, (R() - 0.5) * 0.12), q = (u, v, t, rz = 0) => m.clone().multiply(mat(u, v, t, 0, 0, rz)); b.box(q(0, h / 2, 0), 0.62, h, 0.34, c, 6, 0.12); b.box(q(0.06, h + 0.02, 0, 0.2), 0.52, 0.24, 0.32, c, 6, 0.4); b.add(new THREE.TorusGeometry(0.17, 0.035, 5, 14), q(0, h * 0.80, 0.18), '#6f7478', 2); for (let i = 0; i < 3; i++) { b.box(q(-0.02, h * (0.60 - i * 0.14), 0.18, 0.5), 0.42, 0.045, 0.03, '#6f7478', 2); b.box(q(0.10, h * (0.63 - i * 0.14), 0.18, -0.7), 0.22, 0.04, 0.03, '#6f7478', 2); } b.box(q(0, h * 0.20, 0), 0.65, 0.09, 0.37, '#6f7478', 2); circle(x, z, 0.42, y - 1, y + h); clear(x, z, 0.9); };
  /** a two-wheeled cart with a cloth over it */
  const cart = (x, z, a, c = TEAL) => { const y = H(x, z), m = mat(x, y, z, 0, a, 0), q = (u, v, t, rx = 0, ry = 0, rz = 0) => m.clone().multiply(mat(u, v, t, rx, ry, rz)); for (const s of [-1, 1]) { b.add(new THREE.TorusGeometry(0.56, 0.07, 6, 18), q(0, 0.58, s * 0.82), DARK, 2); b.add(new THREE.CylinderGeometry(0.12, 0.12, 0.2, 8), q(0, 0.58, s * 0.82, Math.PI / 2), TIMBER, 2); for (let i = 0; i < 4; i++) b.box(q(0, 0.58, s * 0.82, 0, 0, i * Math.PI / 4), 1.06, 0.07, 0.06, TIMBER); } b.box(q(0, 0.82, 0), 2.3, 0.12, 1.36, TIMBER); for (const s of [-1, 1]) { b.box(q(0, 1.05, s * 0.64), 2.3, 0.34, 0.08, TIMBER); b.box(q(s * 1.12, 1.05, 0), 0.08, 0.34, 1.3, TIMBER); b.beam(V(m, 1.1, 0.82, s * 0.45), V(m, 2.5, 0.28, s * 0.3), 0.09, 0.09, DARK); }
    for (let i = 0; i < 4; i++) { const u = -1.0 + i * 0.66; let p = null; for (let j = 0; j <= 6; j++) { const e = j / 6 * Math.PI, w = V(m, u, 1.18 + Math.sin(e) * 0.95, Math.cos(e) * 0.66); if (p) b.beam(p, w, 0.06, 0.06, DARK); p = w; } } for (let j = 0; j < 8; j++) { const e = (j + 0.5) / 8 * Math.PI; b.box(q(0, 1.18 + Math.sin(e) * 0.98, Math.cos(e) * 0.69, -e + Math.PI / 2), 2.1, 0.04, 0.32, j % 2 ? FELT : c, 2); } boxCol(x, z, a, 1.25, 0.95, y - 1, y + 2.1); clear(x, z, 2.2); plan(x, z, a, 1.2, 0.8, c); };
  /** woollen rug laid out on the grass */
  const rug = (x, z, a, w, d, c, e = GOLD) => { const y = H(x, z) + 0.03; b.box(mat(x, y, z, 0, a), w, 0.05, d, c, 2); b.box(mat(x, y + 0.012, z, 0, a), w * 0.84, 0.05, d * 0.74, e, 2); b.box(mat(x, y + 0.024, z, 0, a), w * 0.74, 0.05, d * 0.58, c, 2); for (const s of [-0.22, 0, 0.22]) b.box(mat(x, y + 0.036, z, 0, a).multiply(mat(s * w, 0, 0, 0, Math.PI / 4)), d * 0.22, 0.05, d * 0.22, FELT, 2); };
  const hay = (x, z, s = 1) => { const y = H(x, z); b.add(new THREE.SphereGeometry(0.95 * s, 14, 8, 0, TAU, 0, Math.PI / 2), mat(x, y - 0.05, z, 0, 0, 0, [1, 1.15, 1]), '#d9b863', 2); for (let i = 0; i < 22; i++) { const a = i * 2.4, v = R() * 1.3; b.box(mat(x + Math.cos(a) * Math.cos(v) * 0.95 * s, y + Math.sin(v) * 1.08 * s, z + Math.sin(a) * Math.cos(v) * 0.95 * s, 0, -a, v - 1.2), 0.05, 0.42, 0.05, '#ecd48a', 2); } circle(x, z, 0.9 * s, y - 1, y + 1.0 * s); clear(x, z, 1.2 * s); };

  // ---- the camp of felt tents: a half ring open to the south, so the lens looks into it
  ger(cx - 5.6, cz - 1.2 + 4.4, 0.75, 2.2, { band: TEAL, door: '#b4452e' }); ger(cx + 0.6, cz - 6.2, 0.05, 2.5); ger(cx + 6.6, cz + 2.4, -0.75, 2.2, { band: '#4a6fb0', door: '#c25a2c' });
  fire(cx - 0.4, cz + 0.4); log(cx - 2.3, cz + 0.2, 1.3, 1.5, 0.24, 0, '#a58a6c'); rug(cx + 1.7, cz + 1.4, 0.3, 1.9, 1.2, RUST); rug(cx - 1.0, cz + 2.8, -0.2, 1.8, 1.15, TEAL, FELT); pot(cx - 2.6, cz + 1.9, 0.9); pot(cx + 3.2, cz + 0.2, 0.8);
  cart(cx + 2.2, cz + 6.6, 0.15); crate(cx + 4.6, cz + 5.6, 0.75, 0.3); barrel(cx - 7.4, cz + 5.8, false, 0.4); crate(cx - 2.6, cz + 7.6, 0.7, 0.9); post(cx + 4.8, cz - 6.0, '#ffcf7a', DARK, 2.4); post(cx - 4.0, cz - 5.4, '#ffcf7a', DARK, 2.4);
  { const p = [[-7.6, -2.6], [-3.6, -8.6], [5.2, -8.8], [8.8, -2.6]].map(([u, w]) => pole(cx + u, cz + w, 3.5)); line(p[0], p[1], { off: 1 }); line(p[1], p[2], { sag: 0.30, off: 3 }); line(p[2], p[3], { off: 2 }); }
  // the fold beside it
  T.fence([[24.4, 45.6], [22.6, 43.2], [22.2, 40.2], [23.8, 37.6], [26.8, 36.6], [29.8, 37.6], [31.2, 40.2, 1], [30.6, 43.2], [28.2, 45.6], [24.4, 45.6]].map(([x, z, s]) => [X(x), z, s])); hay(X(25.6), 41.2, 1.0); hay(X(27.6), 39.4, 0.7);

  // ---- the great cairn: every traveller adds a stone and ties a scarf
  { const x = X(OVOO[0]), z = OVOO[1], y = H(x, z); for (const [r, h, n] of [[2.6, 0.5, 15], [2.0, 0.95, 12], [1.45, 1.4, 9], [0.95, 1.85, 6], [0.5, 2.25, 3]]) for (let j = 0; j < n; j++) { const a = j / n * TAU + r; T.rock(x + Math.cos(a) * r * 0.86, z + Math.sin(a) * r * 0.86, R.range(0.42, 0.62), R.range(0.36, 0.5), R.range(0.42, 0.62), { y: y + h - 0.42, col: tint(STONE, 0.8, 1.14), moss: 0, ghost: true, detail: 2 }); }
    b.add(new THREE.CylinderGeometry(0.4, 2.3, 2.3, 14, 1), mat(x, y + 0.95, z), '#8f8a82', 6); circle(x, z, 2.75, y - 1, y + 2.0); clear(x, z, 3.4); plan(x, z, 0.4, 1.9, 1.9, '#d9d4ca'); plan(x, z, 0.4, 0.9, 0.9, '#5b93d6');
    b.box(mat(x, y + 3.9, z), 0.17, 4.6, 0.17, TIMBER); b.add(new THREE.IcosahedronGeometry(0.20, 1), mat(x, y + 6.3, z), GOLD, 2); b.add(new THREE.TorusGeometry(0.34, 0.05, 6, 16), mat(x, y + 5.85, z, 0.5), GOLD, 2);
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; b.beam([x + Math.cos(a) * 0.5, y + 2.0, z + Math.sin(a) * 0.5], [x + Math.cos(a) * 1.25, y + 3.5 + (i % 3) * 0.3, z + Math.sin(a) * 1.25], 0.06, 0.06, '#94806c'); flag(x + Math.cos(a) * 1.2, y + 3.4 + (i % 3) * 0.3, z + Math.sin(a) * 1.2, a, 0.20, 1.15, i % 3 === 2 ? '#f1efe6' : i % 2 ? '#4f8fd8' : '#78b0ea'); } for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.3; flag(x + Math.cos(a) * 0.12, y + 5.0 - (i % 2) * 0.7, z + Math.sin(a) * 0.12, a, 0.22, 1.5, i % 2 ? '#4f8fd8' : '#78b0ea'); }
    // six lines go out from the mast; those towards the south end low, so that nothing hangs before the lens
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, px = x + Math.cos(a) * 7.6, pz = z + Math.sin(a) * 6.6, e = pole(px, pz, Math.sin(a) > 0.4 ? 2.0 : 2.7); line([x, y + 5.5, z], e, { sag: 0.7, off: i, every: 0.66 }); }
    for (const [u, w, c] of [[2.9, 1.5, '#e9bd4e'], [-1.2, 3.1, '#cf4a3a'], [0.6, 3.3, '#e4ecf6']]) { const px = x + u, pz = z + w, py = H(px, pz); b.add(new THREE.CylinderGeometry(0.22, 0.14, 0.14, 10), mat(px, py + 0.07, pz), GOLD, 2); b.add(new THREE.SphereGeometry(0.14, 8, 5), mat(px, py + 0.15, pz), c, 2); } }

  // ---- the gate of the north wind: two towers of stones with lines of flags high over the way
  { const g = [-1, 1].map(s => { const x = X(GATE[0] + s * 4.6), z = GATE[1]; const y = cairn(x, z, 4.4, 1.35, { snow: 1, col: '#e2e8f0' }); b.box(mat(x, y + 0.5, z), 0.12, 1.4, 0.12, TIMBER); return [x, y + 1.0, z]; }); line(g[0], g[1], { sag: 0.7, off: 1 }); line([g[0][0], g[0][1] - 0.55, g[0][2] - 0.35], [g[1][0], g[1][1] - 0.55, g[1][2] - 0.35], { sag: 0.7, off: 3 }); const e = pole(X(GATE[0] - 9.4), GATE[1] + 1.4, 2.4), f = pole(X(GATE[0] + 9.4), GATE[1] + 0.8, 2.4); line(e, g[0], { off: 2 }); line(g[1], f, { off: 4 }); }

  // ---- the stones of the old riders, on the western plateau, with the chest
  for (const [x, z, h, a] of [[-55.4, -42.4, 2.5, 0.35], [-52.6, -43.8, 3.0, 0.1], [-49.6, -43.4, 2.2, -0.15], [-57, -39.2, 1.9, 0.6]]) stele(X(x), z, h, a); for (const [x, z, h] of [[-30.5, 7.5, 1.8], [34, -9.5, 2.1]]) stele(X(x), z, h, 0.1, '#b9b2a4');
  for (const [x, z, h, r, sn] of [[10.4, 21.6, 1.3, 0.62], [-19, 19.4, 1.1, 0.55], [-54.6, 11.6, 1.6, 0.7], [-29.4, -15.8, 1.4, 0.62], [44.6, -22.8, 1.7, 0.74, 1], [35.2, -21.8, 1.3, 0.6, 1], [27.2, -43, 1.5, 0.66, 1], [-33.4, -40.2, 1.5, 0.66, 1], [6.8, -18.4, 1.2, 0.55, 1], [35, 14.4, 1.2, 0.56]]) cairn(X(x), z, h, r, { snow: sn });
  // ---- what the desert left in the south: bones, a broken wall, warm rock
  bones(X(-20), 37.5, 0.5, 1.0); bones(X(50), 31, 2.3, 0.85); ruin(X(-44), 36.5, X(-38.5), 38.4, t => 1.5 - Math.abs(t - 0.35) * 1.6, TAN); ruin(X(-38.2), 39.6, X(-37.6), 43, t => 1.0 - t * 0.7, TAN); fallen(X(-41), 41.6, 0.5, 3, 0.36, TAN);
  for (const [x, z, s, c] of [[-22, 29.4, 1.3, '#f0cfa6'], [-58.5, 27, 1.8, '#f0cfa6'], [50.6, 19, 1.7, '#eccba2'], [27.4, 33.4, 1.2, '#eccba2'], [-38.4, 21.4, 1.1, '#e8cdb0'], [8.4, 3, 1.4, '#dcd3c6'], [33.6, 1.6, 1.3, '#dcd3c6'], [-37.8, 13.8, 1.4, '#dcd3c6'], [57, -3, 1.7, '#d6d2cc'], [-17.4, -17.6, 1.4, '#d2d6da'], [21.4, -19.4, 1.5, '#d2d6da'], [-12, -40.4, 1.6, '#cfd6de'], [59, -24, 1.4, '#d2d6da'], [-61, -30, 1.7, '#cfd6de'], [51.4, -45, 1.9, '#cfd6de'], [18.6, -47.6, 1.5, '#cfd6de']]) rock(X(x), z, s * 1.15, s * 0.8, s, { moss: z < -10 ? 0 : 0.35, col: c });
  // ---- far peaks that rise out of the clouds. Nobody comes there; they stand to the north and the sides only
  for (const [x, z, h, r] of [[-40, -84, 30, 15], [-12, -92, 40, 20], [22, -88, 34, 17], [56, -82, 27, 14], [-88, -58, 24, 13], [94, -50, 26, 14], [-98, -6, 17, 10], [102, 0, 18, 10]]) { const n = 9, y = -3, at = (w, f, c, o) => { const g = new THREE.CylinderGeometry(w * 0.05, w, f, n, 5).toNonIndexed(), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const px = P.getX(i), py = P.getY(i), pz = P.getZ(i), e = 1 + 0.34 * k.lerp(-1, 1, (Math.sin(px * 1.7 + pz * 0.9 + x) + Math.sin(pz * 1.3 - px * 0.6 + py * 0.5 + z)) * 0.25 + 0.5) * Math.min(1, (f / 2 - py) / f * 2); P.setXYZ(i, px * e, py + (py > -f / 2 + 0.1 && py < f / 2 - 0.1 ? Math.sin(px * 2.1 + pz) * f * 0.03 : 0), pz * e); } g.computeVertexNormals(); b.add(g, mat(X(x), y + o + f / 2, z, 0, x), c, 2); }; at(r, h, '#8b97ab', 0); at(r * 0.56, h * 0.53, SNOW, h * 0.485); }
  for (const m of MOBS) clear(X(m[1]), m[2], 1.2);

  // the flags hang in one mesh of their own that sways in the wind
  if (lay) { const { S0, home, lid } = lay, m = new THREE.ShaderMaterial({ uniforms: S0.uniforms, defines: S0.defines, side: THREE.DoubleSide, fragmentShader: S0.fragmentShader, vertexShader: S0.vertexShader.replace('vW = w.xyz;', 'float q = max(-aM.y, 0.); w.xyz += vec3(.80, .10, .52) * q * q * (.16 + .10 * sin(uTime * 1.25 + w.x * .9 + w.z * .7) + .04 * sin(uTime * 2.1 + w.x * 2.3)); vW = w.xyz;') }), f = new THREE.Mesh(cloth.geometry(), m); f.userData.depthMat = lid.userData.depthMat; home.add(f); }
};

export default {
  id: 'steppe', name: 'ที่ราบสูงลมหนาว', lv: [21, 31], css: '#c9d8a8', note: 'ทุ่งหญ้าแห้งบนที่ราบสูง หิมะแรกเพิ่งโปรย มีแต่มอนสเตอร์ธรรมดา เหมาะกับการเก็บเลเวล', stone: '#c8ccd2', dust: '#b5ab92',
  who: MIDDLE.steppe, kinds: middle.steppe, realm, theme, grow, ladders: [], scene,
  folk: [{ x: 14.8, z: 44.4, h: 0.3, name: 'พ่อค้าเร่', sheet: 'folk', who: 'smith', say: 'ยาฟื้นกับของจำเป็นมีครบ ของที่เก็บได้ก็เอามาขายข้าได้เลย' },
    { x: 8.8, z: 40.6, h: 0.7, name: 'ย่าอุ่นใจ', sheet: 'folk', who: 'elder', say: 'แพะภูผาก้มเขาเมื่อไร ให้หลบไปด้านข้าง ถ้ามันพุ่งไปชนหินหรือหน้าผาจะมึนอยู่พักหนึ่ง แพะเป็นธาตุดิน แพ้ไฟนะหลาน' },
    { x: 14.2, z: 33.4, h: 0.1, name: 'พรานธงฟ้า', sheet: 'folk', who: 'guard', say: 'เหยี่ยวพายุหนาวเป็นธาตุลม แพ้ธาตุดิน ถัดขึ้นไปในหิมะ หมาป่า ภูตเหมันต์ และเยติ แพ้ธาตุลมกันทั้งนั้น' },
    { x: 24.2, z: 34.8, h: 0.2, name: 'เจ้าปุยเมฆ', sheet: 'folk', who: 'dog', route: [[24.2, 34.8], [20.4, 36.2], [19.6, 40.4], [21, 35.4]], say: 'โฮ่ง โฮ่ง' }],
};
