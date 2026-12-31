// หุบเขาน้ำพุร้อน: a land between two others, for gaining levels. No boss and no mini-boss lives here
// A snowy valley with fire somewhere far below it. Pools of milky turquoise water steam between the pines, white stone that the water has laid down over the years
// stands in steps on the western slope, a warm river runs from a waterfall through the middle. The camp is a wooden bath house with a bath under the open sky.
// Towards the north the snow gives way to black rock with a thin glow in its cracks. The water is harmless: one wades and swims in it.
import { MIDDLE, middle } from './middle_foes.js';

const CEDAR = '#9c7350', DARK = '#5a4032', PAPER = '#f4e2b8', INDIGO = '#34527e', RED = '#b03a2c', GOLD = '#e0b04a', SINTER = '#f3eee2', SNOW = '#e6eef7', STONE = '#c6ccd2', BLACK = '#4a454c', EMBER = '#ff8a3a', BAMBOO = '#b9a35c';
const CAMP = [-16, 39], BATH = [-28.6, 41.5, 3.1];
/** the pools in the ground: x, z, radius (the last is the one of the open-air bath) */
const POOLS = [[-42, 12.5, 4.3], [17.5, 22.5, 3.9], [-3, 20.5, 2.9], [35, -28, 3.3], BATH], FALL = [6, -28.6, 5.0];
const RIVER = '6,-30 3,-19 7,-8 17,-0.5 29,3 41,0 54,4 74,9', LINE = RIVER.split(' ').map(p => p.split(',').map(Number));
/** where one crosses it: x, z, which way the planks run, half length, half width of the dry ground */
const CROSS = [[4.6, -13.6, 0.16, 5.6, 3.4], [23, 1.2, 1.32, 5.4, 3.4], [47, 1.6, 1.80, 5.4, 3.6]];
/** the steps of white stone, from the edge of the western shelf down to the first pool: x, z, radius, height of the water above the ground of the valley */
const STEPS = [[-46.4, -6.8, 2.5, 5.05], [-41.6, -6.2, 2.0, 4.75], [-48.6, -3.2, 1.9, 4.25], [-44.2, -2.8, 2.6, 4.0], [-39.8, -2.6, 1.8, 3.65], [-46.6, 0.7, 2.1, 3.1], [-42.0, 1.0, 2.5, 2.8], [-38.2, 1.0, 1.6, 2.55], [-44.6, 4.2, 2.2, 2.2], [-40.2, 4.6, 2.2, 1.95], [-47.4, 5.6, 1.4, 1.8], [-42.8, 7.2, 1.5, 1.55]];
const MOBS = [['frost', 6, 32, 4], ['frost', -39, 29, 4], ['wolf', -55, 14, 4, 30], ['yeti', -20, 15, 4], ['yeti', 31, 32, 4], ['otter', 8, 10, 4], ['otter', 30, 14, 4], ['otter', 51, 19, 4], ['otter', -28, 0, 4],
  ['armadillo', -11, -10, 4], ['armadillo', -52, -16, 4], ['armadillo', 24, -11, 4], ['armadillo', 46, -15, 4], ['salamander', -25, -25, 4], ['salamander', 21, -26, 4], ['imp', -47, -37, 4], ['turtle', 47, -38, 4]];
const cl = v => Math.max(0, Math.min(1, v)), toRiver = (x, z) => { let d = 99; for (let i = 0; i < LINE.length - 1; i++) { const [ax, az] = LINE[i], [bx, bz] = LINE[i + 1], ux = bx - ax, uz = bz - az, t = cl(((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz)); d = Math.min(d, Math.hypot(x - ax - ux * t, z - az - uz * t)); } return d; };
/** metres to the nearest edge of warm water, below zero in it */
const toWater = (x, z) => { let d = Math.min(toRiver(x, z) - 2.5, Math.hypot(x - FALL[0], z - FALL[1]) - FALL[2]); for (const [px, pz, r] of POOLS) d = Math.min(d, Math.hypot(x - px, z - pz) - r); return d; };
/** 0 in the snow of the south, 1 where the black rock begins */
const north = (x, z) => { const t = cl((-9 - z + Math.abs(x) * 0.05) / 34); return t * t * (3 - 2 * t); };

const realm = k => {
  const { pts, road, near, noise, smooth, curve, S } = k;
  // the land bends every edge a little; bending the corners the same way beforehand puts them where they are written
  const poly = s => pts(s).map(([x, z]) => [x + noise(x * 0.07, z * 0.07) * 2.6 + noise(x * 0.19 + 9, z * 0.19) * 1.05, z + noise(x * 0.07 + 40, z * 0.07 + 7) * 2.8 + noise(x * 0.19, z * 0.19 + 21) * 1.15]);
  return {
    bounds: k.box, base: 1.45, roll: 0.45,
    coast: pts('-60,-46 -36,-55 -8,-57 26,-56 54,-51 65,-34 60,-10 67,12 60,34 42,47 14,51 -14,52 -40,50 -60,40 -67,18 -61,-4 -68,-26'),
    regions: [
      { k: 'west', h: 4.7, poly: poly('-90,0 -60,0.5 -50,-3 -40,-4 -36,-11 -38,-24 -35,-38 -36,-72 -90,-72') },
      { k: 'east', h: 4.9, poly: poly('31,-72 33,-50 37,-37 42,-29 54,-26 90,-24 90,-72') },
      { k: 'falls', h: 6.7, poly: poly('-13,-72 -12,-46 -8,-36 0,-32 12,-32 20,-37 23,-48 24,-72') }],
    ramps: [{ r: 'west', x: -57.6, z: 0, dx: 0, dz: 1, half: 3.4, w: 4.8 }, { r: 'west', x: -37, z: -18, dx: 1, dz: 0, half: 3.8, w: 4.8 }, { r: 'west', x: -35.4, z: -43, dx: 1, dz: 0, half: 3.2, w: 4.6 }, { r: 'east', x: 47.5, z: -27.2, dx: 0, dz: 1, half: 3.8, w: 4.8 }, { r: 'falls', x: -11, z: -44, dx: -1, dz: 0, half: 3.2, w: 6.4 }].map(r => ({ ...r, x: r.x + S })) /* the map counts from its own middle: without S the slopes lie 51 m away and the edges stay walls */,
    streams: [{ on: 'falls', level: 6.0, hw: 1.8, line: curve(pts('5,-49 4,-42 6,-37 6,-24'), 6), pool: [5 + S, -49, 3.6], width: 4.2 }],
    cuts: [{ hw: 2.5, line: curve(pts(RIVER), 6), pools: [[FALL[0] + S, FALL[1], FALL[2]]], fords: CROSS.map(([x, z, , , r]) => [x + S, z, r + 0.9, 0.95]) }, ...POOLS.map(([x, z, r]) => ({ hw: 0, line: pts(`${x},${z} ${x + 1},${z}`), pools: [[x + S, z, r]] }))],
    paths: [road(1.3, '-16,40 -14,28 -10,20 -8,8 -8,-2 -4,-12 5,-13.6 16,-14 32,-16 44,-22 47,-28 47,-37'), road(1.1, '-14,28 -26,25 -40,24 -52,20 -58,10 -57.6,0 -55,-10 -45,-18 -37,-18 -26,-15 -8,-4'), road(1.0, '-14,28 0,28 16,29.5 27,24 25,12 23,1.2 22,-6 21,-14'), road(1.0, '27,24 42,22 48,12 47,1.6 46,-8 44,-16'), road(1.0, '-26,-15 -26,-28 -25,-40 -24,-47'), road(1.0, '-25,-42 -36,-43 -46,-40'), road(0.9, '-24,-44 -11,-44 -4,-47')],
    clearings: [[CAMP[0] + S, CAMP[1], 5.2], [-24 + S, -45, 3.2]],
    camp: { x: CAMP[0] + S, z: CAMP[1], r: 9 }, keeper: [-10.4, 38],
    warps: [{ id: 'in', name: 'ค่ายบ่อน้ำอุ่น', at: [-21, 36.2], to: [-18.8, 37.2] }, { id: 'deep', name: 'ปากหุบเขาไฟ', at: [-20.4, -43.4], to: [-22.6, -42.4] }],
    zones: [{ id: 'camp', name: 'ค่ายบ่อน้ำอุ่น', note: 'เขตปลอดภัย มอนสเตอร์ไม่เข้ามา', css: '#ffd76a', at: (x, z) => near(x, z, ...CAMP, 9) }, { id: 'all', name: 'หุบเขาน้ำพุร้อน', note: 'หิมะละลายรอบบ่อน้ำพุร้อน ไอน้ำลอยอ้อยอิ่ง มีแต่มอนสเตอร์ธรรมดา เหมาะกับการเก็บเลเวล', css: '#9fe0dc', at: () => true }],
    labels: [['ค่ายบ่อน้ำอุ่น', -16, 46], ['บันไดน้ำพุขาว', -44, 2], ['ธารน้ำอุ่น', 34, 4], ['ม่านน้ำตกไอน้ำ', 6, -36], ['ลานหินถ่าน', 32, -20], ['ลานเต่าไฟ', 48, -45], ['ปากหุบเขาไฟ', -24, -51]],
    mobs: MOBS.map(m => [...m]), chest: [-3, -50.5], gems: [] };
};

const theme = {
  day: { uSunCol: [2.62, 2.34, 1.92], uSky: [0.42, 0.58, 0.84], uBounce: [0.30, 0.37, 0.46], uFog: [0.64, 0.78, 0.86] }, night: { uSunCol: [0.44, 0.64, 1.16], uSky: [0.115, 0.175, 0.33], uBounce: [0.06, 0.085, 0.12], uFog: [0.05, 0.095, 0.165] },
  uZenith: [0.22, 0.46, 0.74], uCloudC: [1.16, 1.16, 1.18], uFogK: 1.1,
  uCover: [0.355, 0.420, 0.545, 1], uCoverK: 0.12, uDirtT: [0.90, 1.00, 1.28], uRockT: [0.78, 0.90, 1.12], uIce: 1,
  uBlade0: [0.075, 0.095, 0.050], uBlade1: [0.190, 0.225, 0.115], uBlade2: [0.420, 0.460, 0.270], grass: 0.11,
  uDeep: [0.012, 0.185, 0.225], uShallow: [0.130, 0.560, 0.540], uFoamC: [0.80, 0.92, 0.94],
  motes: { v: [0.35, -0.75, 0.2], c: [2.2, 2.4, 2.6, 0.85], s: 0.036, n: 2.2, leaf: null, glow: [0.7, 0.8, 1.0] },
  map: { land: [200, 212, 224], path: [-38, -34, -30], rock: [104, 110, 128], water: [[96, 206, 200], [40, 140, 156]], tree: ['#7f9a96', '#5f7f7c'], pave: [150, 200, 226], back: '#2f7f8c' }, birds: 0, root: 1,
};

const grow = k => {
  const { smooth, noise, fbm, S, stones, like, crossed, board, PINEC } = k, W = like('snow').model, V = like('volcano').model;
  const open = (x, z, f = 1) => { const u = x - S; if (toWater(u, z) < 1.6 || STEPS.some(q => Math.hypot(u - q[0], z - q[1]) < q[2] + 2)) return false; for (const m of MOBS) if (Math.abs(u - m[1]) < 7.6 && z - m[2] > -7.8 && z - m[2] < 7.6 + 5 * f) return false; for (const c of CROSS) if (Math.abs(u - c[0]) < 5 && z - c[1] > -5 && z - c[1] < 9) return false; return !(Math.hypot(u - CAMP[0], z - CAMP[1]) < 12.5 || (Math.abs(u - CAMP[0]) < 15 && z > 36) || (Math.abs(u + 24) < 7 && z < -38 && z > -52)); };
  const wood = (x, z) => smooth(-0.08, 0.22, fbm(x * 0.055 + 4, z * 0.055 + 9)), cold = (x, z) => 1 - north(x - S, z);
  return {
    model: { pine0: W.pine0, pine1: W.pine1, bare0: W.bare0, ice1: W.ice1, burnt0: V.burnt0, burnt1: V.burnt1, spike0: V.spike0, spike1: V.spike1, bush: W.bush, stone: () => stones(60, '#c9d2dc', 0.6), slag: () => stones(80, '#6f686e', 0), fern: () => crossed(4, 1.25, 0.72, 0), reed: () => board(9, 1.2, 1.35, 1) },
    big: [[['pine0', 'pine1'], PINEC, (x, z) => open(x, z, 1.3) ? (0.03 + 0.97 * cold(x, z)) * (0.20 + 0.80 * wood(x, z)) : 0, 3.0, 0.3, [0.8, 1.3]],
      [['burnt0', 'burnt1'], [], (x, z) => open(x, z) ? 0.26 * smooth(0.45, 0.85, 1 - cold(x, z)) : 0, 6, 0.32, [0.75, 1.1]],
      [['spike0', 'spike1'], [], (x, z) => open(x, z, 0.6) ? 0.24 * smooth(0.35, 0.8, 1 - cold(x, z)) * smooth(-0.1, 0.3, noise(x * 0.07 + 30, z * 0.07)) : 0, 5, 0.6, [0.6, 1.15]],
      [['bare0'], [], (x, z) => open(x, z) ? 0.03 : 0, 8, 0.3, [0.8, 1.1]], [['slag'], [], (x, z) => 0.34 * smooth(0.25, 0.7, 1 - cold(x, z)), 2.6, 0, [0.7, 1.5]], [['ice1'], [], (x, z) => open(x, z, 0) ? 0.06 * cold(x, z) * smooth(10, 26, z) : 0, 8, 0.5, [0.7, 1.1]]],
    small: [[['bush'], ['#41603f', '#4d6c42', '#5a7446'], 0.20, [0.45, 0.95], 1600], [['fern'], ['#5d7a44', '#6d8650'], 0.20, [0.6, 1.0], 1800], [['stone'], [], 0.13, [0.7, 1.6], 1200]],
    bank: ['reed', 0.10], pads: 0,
  };
};

// ---- what lies on the ground, over the snow: warm earth and moss round the water, the white stone it leaves behind, black rock in the north with a slow thin glow in its cracks

const SHEET_VERT = `attribute vec3 aK; varying vec3 vW, vN, vK; varying float vDepth; void main() { vW = position; vN = normal; vK = aK; vec4 mv = viewMatrix * vec4(position, 1.); vDepth = -mv.z; gl_Position = projectionMatrix * mv; }`;
const SHEET_FRAG = `varying vec3 vW, vN, vK; uniform sampler2D tGrass, tGrassN, tDirt;
void main() {
  vec4 m = texture2D(uMap, MAPUV(vW.xz)); vec2 u = vW.xz / 12.8, p = floor(vW.xz * 18.) / 18.; vec3 gn = texture2D(tGrassN, u).xyz, N = normalize(vN);
  float n = (texture2D(uNoise, p * .017 + .2).r - .5) * .9 + (texture2D(uNoise, p * .063 + .7).g - .5) * .5 + (gn.z - .5) * .28, fine = (texture2D(uNoise, p * .11).b - .5), road = smoothstep(.34, .62, m.r + (gn.z - .5) * .4);
  float level = smoothstep(.70, .84, N.y), th = smoothstep(.44, .60, vK.x + n) * (1. - road * .75) * level, bl = smoothstep(.44, .62, vK.z + n * 1.1) * (1. - road * .55) * level, si = smoothstep(.42, .56, vK.y + fine * .55);
  float a = max(max(th, bl), si); if (a < .02) discard;
  float g = dot(texture2D(tGrass, u * 1.1).rgb, vec3(.3, .6, .1)) * 7.6, d = dot(texture2D(tDirt, u * 1.3).rgb, vec3(.33)) * 5.4;
  vec3 c = mix(vec3(.150, .118, .080) * d, vec3(.112, .142, .058) * g, smoothstep(.52, .74, vK.x + n * .6 + .12));
  c = mix(c, vec3(.150, .138, .150) * mix(d, 1., .35), bl * (1. - th * .4));
  float band = sin(vK.y * 26. + fine * 3.) * .5 + .5, rim = smoothstep(.72, .46, vK.y + fine * .5); vec3 w = mix(vec3(.455, .445, .400), vec3(.400, .375, .310), band * .8); w = mix(w, vec3(.44, .30, .165), rim * .55); c = mix(c, w * (.88 + .2 * gn.z), si);
  float wet = smoothstep(.30, .0, vW.y); c *= 1. - .22 * wet * si;
  vec3 L = uSunCol * sat(dot(normalize(N + vec3((gn.x - .5) * .5, 0., (gn.y - .5) * .5)), uSun)) * shadowAt(vW, N) * cloudAt(vW.xz) + ambient(N) * m.g; vec2 q = vW.xz - uPlayer.xz; L *= 1. - .42 * smoothstep(.52, .08, length(q)) * step(abs(uPlayer.y - vW.y), 1.); vec3 o = c * L;
  vec2 e = floor(vW.xz * 20.) / 20.; float cr = abs(texture2D(uNoise, e * .038).b - texture2D(uNoise, e * .038 + .37).b), k = smoothstep(.024, .0, cr) * smoothstep(.50, .64, texture2D(uNoise, e * .013 + .2).r) * smoothstep(.62, .95, bl) * (1. - road) * (1. - si); o += vec3(1.75, .42, .06) * k * (.86 + .14 * sin(uTime * .5 + e.x * .15 + e.y * .1));
  gl_FragColor = vec4(fogged(o, vW) * a, a);
}`;
/** the water in the basins of the white steps: milky at the rim, deep turquoise in the middle, with a slow drift */
const WATER_VERT = `attribute vec2 aP; varying vec2 vP; varying vec3 vW; varying float vDepth; void main() { vP = aP; vW = position; vec4 mv = viewMatrix * vec4(position, 1.); vDepth = -mv.z; gl_Position = projectionMatrix * mv; }`;
const WATER_FRAG = `varying vec2 vP; varying vec3 vW;
void main() { float r = length(vP); vec2 p = floor(vW.xz * 20.) / 20.; float a = texture2D(uNoise, p * .09 + uTime * vec2(.006, .004)).b, b = texture2D(uNoise, p * .13 - uTime * vec2(.004, .007) + .4).a, w = smoothstep(.50, .62, a * .55 + b * .45);
  vec3 c = mix(uDeep * 1.7, uShallow, smoothstep(.10, .80, r + (a - .5) * .35)); c = mix(c, vec3(.62, .84, .80), smoothstep(.74, .99, r + (b - .5) * .2) * .75 + w * .13); vec3 V = normalize(cameraPosition - vW);
  vec3 o = c * (uSunCol * .42 * mix(.35, 1., shadowAt(vW, vec3(0., 1., 0.))) + uSky * .85) + min(glowAt(vW, vec3(0., 1., 0.)) * .12, vec3(.4)); o = mix(o, uFog, .05 + .4 * pow(1. - sat(V.y), 4.)); gl_FragColor = vec4(fogged(o, vW), 1.); }`;
/** breath of the pools: soft shreds that rise slowly, thin enough to see everybody through them. Each fades in and out at the ends of its way */
const STEAM_VERT = `attribute vec2 aC; attribute vec4 aS; varying vec2 vP; varying vec3 vW; varying float vA, vI, vDepth;
void main() { float t = fract(uTime * aS.y + aS.x); vP = aC; vI = aS.x * 7.; vA = sin(t * 3.14159) * aS.w; vec3 p = position + vec3(sin(t * 2.4 + aS.x * 20.) * .45 + t * .7, t * 2.5, cos(t * 2. + aS.x * 13.) * .3); float s = aS.z * (.65 + .75 * t); vec3 r = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), u = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]); p += (r * aC.x + u * aC.y * .8) * s; vW = p; vec4 mv = viewMatrix * vec4(p, 1.); vDepth = -mv.z; gl_Position = projectionMatrix * mv; }`;
const STEAM_FRAG = `varying vec2 vP; varying vec3 vW; varying float vA, vI;
void main() { float r = length(vP), n = texture2D(uNoise, vP * .16 + vec2(vI, vI * .37) + uTime * vec2(.004, -.011)).b * .6 + texture2D(uNoise, vP * .37 + vI + uTime * vec2(-.006, -.017)).a * .4, a = smoothstep(1., .10, r + (.5 - n) * .9) * smoothstep(.22, .60, n) * vA; a = floor(a * 40. + .5) / 40.; if (a < .01) discard; vec3 o = (uSunCol * .20 + uSky * .62 + uBounce * .2) + min(glowAt(vW, vec3(0., 1., 0.)) * .10, vec3(.3)); gl_FragColor = vec4(fogged(o, vW) * a, a); }`;
/** The first lines of every shader of the game (sun, noise, mist) are taken from a thing that already stands in the land */
function painter(k) {
  const { THREE, H, S, features } = k, lid = features.chest?.lid, home = lid?.parent, S0 = lid?.material, cut = S0?.fragmentShader?.indexOf('varying vec3 vW, vN, vC') ?? -1, cutV = S0?.vertexShader?.indexOf('attribute vec3 color') ?? -1; if (!home || cut < 1 || cutV < 1) return null;
  const make = (v, f, o = {}) => new THREE.ShaderMaterial({ uniforms: S0.uniforms, vertexShader: S0.vertexShader.slice(0, cutV) + v, fragmentShader: S0.fragmentShader.slice(0, cut) + f, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, ...o });
  const lay = (A, idx, m, order) => { const g = new THREE.BufferGeometry(); for (const [n, a, s] of A) g.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); if (idx) g.setIndex(idx); g.computeBoundingSphere(); g.boundingSphere.radius += 4; const q = new THREE.Mesh(g, m); q.renderOrder = order; home.add(q); };
  return {
    /** amount(x, z) = [warm earth, white stone, black rock], 0 = never, 1 = everywhere */
    sheet: amount => { const m = make(SHEET_VERT, SHEET_FRAG, { polygonOffset: true, polygonOffsetFactor: -1.5, polygonOffsetUnits: -6 }), E = 0.5, T = 18, n = T / E; for (let z0 = -60; z0 < 60; z0 += T) for (let x0 = -74; x0 < 74; x0 += T) {
      const P = [], N = [], K = [], I = [], id = new Map(), am = new Map(), A = (i, j) => { const q = j * (n + 1) + i; let a = am.get(q); if (!a) am.set(q, a = amount(x0 + i * E, z0 + j * E)); return a; };
      const vert = (i, j) => { const q = j * (n + 1) + i; if (id.has(q)) return id.get(q); const x = x0 + i * E + S, z = z0 + j * E, dx = H(x - E, z) - H(x + E, z), dz = H(x, z - E) - H(x, z + E), l = Math.hypot(dx, 2 * E, dz), v = P.length / 3; P.push(x, H(x, z) + 0.035, z); N.push(dx / l, 2 * E / l, dz / l); K.push(...A(i, j)); id.set(q, v); return v; };
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = A(i, j), b = A(i + 1, j + 1); if (Math.max(a[0], a[2], b[0], b[2]) < -0.25 && Math.max(a[1], b[1]) < 0.15 || H(x0 + i * E + S, z0 + j * E) < -2.6) continue; const p = vert(i, j), q = vert(i + 1, j), r = vert(i, j + 1), s = vert(i + 1, j + 1); if (Math.abs(P[p * 3 + 1] - P[s * 3 + 1]) < Math.abs(P[q * 3 + 1] - P[r * 3 + 1])) I.push(p, r, s, p, s, q); else I.push(p, r, q, q, r, s); }
      if (I.length) lay([['position', P, 3], ['normal', N, 3], ['aK', K, 3]], I, m, -2); } },
    /** discs of water: [points of the rim], middle */
    water: L => { const P = [], C = []; for (const { x, y, z, rim } of L) for (let i = 0; i < rim.length; i++) { const a = rim[i], b = rim[(i + 1) % rim.length], u = i / rim.length * Math.PI * 2, v = (i + 1) / rim.length * Math.PI * 2; P.push(x, y, z, b[0], y, b[2], a[0], y, a[2]); C.push(0, 0, Math.cos(v), Math.sin(v), Math.cos(u), Math.sin(u)); } if (P.length) lay([['position', P, 3], ['aP', C, 2]], null, make(WATER_VERT, WATER_FRAG), 1); },
    /** [x, y, z, size, strength] */
    steam: L => { const P = [], C = [], Q = [], I = []; L.forEach(([x, y, z, s, a], i) => { const v = P.length / 3, seed = (i * 0.618) % 1, sp = 0.055 + (i * 0.37 % 1) * 0.035; for (const [cx, cy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(x, y, z); C.push(cx, cy); Q.push(seed, sp, s, a); } I.push(v, v + 1, v + 2, v, v + 2, v + 3); }); if (I.length) lay([['position', P, 3], ['aC', C, 2], ['aS', Q, 4]], I, make(STEAM_VERT, STEAM_FRAG, { side: THREE.DoubleSide }), 5); } };
}

const scene = k => {
  const { THREE, b, R, H, X, mat, cone, clear, plan, tint, circle, boxCol, features, rock, crate, barrel, pot, fire, log, spike, TAU, T, lerp } = k, V = (m, x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(m).toArray(), cx = X(CAMP[0]), cz = CAMP[1], paint = painter(k), discs = [], puffs = [];
  const at = m => (x, y, z, rx = 0, ry = 0, rz = 0) => m.clone().multiply(mat(x, y, z, rx, ry, rz));
  const breathe = (x, z, r, y, n, a = 0.30, s = 1.5) => { for (let i = 0; i < n; i++) { const e = i * 2.39996 + x, d = Math.sqrt((i + 0.4) / n) * r * 0.85; puffs.push([x + Math.cos(e) * d, y + 0.3, z + Math.sin(e) * d, s * R.range(0.8, 1.25), a * 1.7 * R.range(0.75, 1.1)]); } };

  // ---- pieces
  /** a basin that the water has built for itself: a wall like a frozen curtain, a lip, and the pool inside */
  const basin = (x, z, r, y) => { const n = 40, s = x * 1.7 + z, f = a => r * (1 + 0.10 * Math.sin(2 * a + s) + 0.07 * Math.sin(3 * a + s * 2.1) + 0.035 * Math.sin(7 * a + s)), y0 = Math.min(H(x, z), H(x + r, z), H(x - r, z), H(x, z + r)) - 0.4, h = y - y0, fold = a => 0.05 * Math.sin(a * 17 + s) + 0.04 * Math.sin(a * 29);
    const ring = (q, v, w = 0) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU, e = f(a) * q + fold(a) * w; return [x + Math.cos(a) * e, y0 + v, z + Math.sin(a) * e]; });
    const rows = [[ring(1.14, 0, 1.5), '#c4b190'], [ring(1.05, h * 0.42, 1.4), '#d8c8a8'], [ring(0.985, h * 0.74, 1), '#e4d9c2'], [ring(1.03, h - 0.10, 0.6), SINTER], [ring(1.04, h + 0.05, 0.3), '#fffaf0'], [ring(0.95, h + 0.07, 0), '#fffaf0'], [ring(0.90, h - 0.16, 0), '#cfe9e2']];
    for (let j = 0; j < rows.length - 1; j++) { const P = [], A = rows[j][0], B = rows[j + 1][0]; for (let i = 0; i < n; i++) { const o = (i + 1) % n; P.push(...A[i], ...B[o], ...A[o], ...A[i], ...B[i], ...B[o]); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); b.add(g, mat(0, 0, 0), rows[j][1], j > 3 ? 2 : 6); }
    discs.push({ x, y: y - 0.05, z, rim: ring(0.93, 0) }); circle(x, z, r * 1.02, y0 - 1, y - 0.18); clear(x, z, r + 0.8); plan(x, z, 0.4, r * 0.72, r * 0.72, '#f4efe4'); plan(x, z, 0.4, r * 0.5, r * 0.5, '#6fd0c8'); };
  /** a lantern of stone with a cap of snow */
  const toro = (x, z, s = 1) => { const y = H(x, z), c = STONE; b.box(mat(x, y + 0.10 * s, z), 0.62 * s, 0.28 * s, 0.62 * s, c, 6); b.add(new THREE.CylinderGeometry(0.13 * s, 0.17 * s, 0.75 * s, 8), mat(x, y + 0.55 * s, z), c, 6); b.box(mat(x, y + 0.98 * s, z), 0.52 * s, 0.14 * s, 0.52 * s, c, 6); b.box(mat(x, y + 1.24 * s, z), 0.34 * s, 0.38 * s, 0.34 * s, '#ffcf7a', 4); for (const [u, w] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.box(mat(x + u * 0.18 * s, y + 1.24 * s, z + w * 0.18 * s), 0.08 * s, 0.40 * s, 0.08 * s, c, 6); const g = new THREE.CylinderGeometry(0.10 * s, 0.56 * s, 0.30 * s, 4, 1).toNonIndexed(); g.computeVertexNormals(); b.add(g, mat(x, y + 1.58 * s, z, 0, Math.PI / 4), c, 6); const e = new THREE.CylinderGeometry(0.06 * s, 0.48 * s, 0.20 * s, 4, 1).toNonIndexed(); e.computeVertexNormals(); b.add(e, mat(x, y + 1.68 * s, z, 0, Math.PI / 4), SNOW, 2); circle(x, z, 0.32 * s, y - 1, y + 1.7 * s); clear(x, z, 0.7); };
  const lamp = (x, z, c = '#ffcf7a', h = 2.3) => { const y = H(x, z); b.box(mat(x, y + h / 2 - 0.1, z), 0.15, h + 0.2, 0.15, DARK); b.box(mat(x, y + h, z), 0.9, 0.09, 0.09, DARK); for (const s of [-0.36]) { b.add(new THREE.SphereGeometry(0.19, 10, 8), mat(x + s, y + h - 0.36, z, 0, 0, 0, [1, 1.25, 1]), c, 4); b.add(new THREE.CylinderGeometry(0.09, 0.09, 0.05, 8), mat(x + s, y + h - 0.12, z), DARK, 2); } b.box(mat(x, y + h + 0.08, z), 0.3, 0.08, 0.3, SNOW, 2); circle(x, z, 0.18, y - 1, y + h); clear(x, z, 0.6); };
  /** a roof of dark shingles with snow on it, over w x d, from height h */
  const roof = (q, w, d, h, rise, over, c = '#5c4a46', cover = 0.92) => { const D = d / 2 + over, len = Math.hypot(D, rise), an = Math.atan2(rise, D), n = Math.max(4, Math.round(len / 0.40)); for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, lift = (1 - t) ** 2 * 0.22; b.box(q(0, h + rise * t + lift, s * D * (1 - t), s * (an - 0.10 - (1 - t) * 0.12)), w + over * 1.7, 0.12, len / n + 0.10, tint(c, 0.84, 1.14), 2, cover); } b.box(q(0, h + rise + 0.10, 0), w + over * 1.8, 0.24, 0.34, DARK, 2, cover); for (const s of [-1, 1]) { b.box(q(s * (w / 2 + over * 0.86), h + rise + 0.24, 0), 0.22, 0.34, 0.40, DARK, 2); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([s * w / 2, h, d / 2 + 0.05, s * w / 2, h, -d / 2 - 0.05, s * w / 2, h + rise * 0.94, 0], 3)); g.setIndex(s < 0 ? [1, 0, 2] : [0, 1, 2]); const f = g.toNonIndexed(); f.computeVertexNormals(); b.add(f, q(0, 0, 0), CEDAR, 2); } };
  /** the bath house: a long hall of cedar and paper under two roofs, with cloths before the door and a veranda */
  const house = (x, z, a) => { const y = H(x, z) - 0.05, m = mat(x, y, z, 0, a, 0), q = at(m), w = 7.6, d = 4.4, h = 2.5, box = (u, v, t, sx, sy, sz, c, kind = 0, ms = 0, rz = 0) => b.box(q(u, v, t, 0, 0, rz), sx, sy, sz, c, kind, ms);
    box(0, 0.10, 0.4, w + 1.0, 0.62, d + 2.0, '#aeb4ba', 6); for (let i = 0; i < 12; i++) box(-w / 2 - 0.3 + (i + 0.5) * (w + 0.6) / 12, 0.46, d / 2 + 0.75, (w + 0.6) / 12 - 0.03, 0.10, 1.30, tint('#b98d62', 0.88, 1.1)); box(0, h / 2 + 0.3, 0, w, h, d, '#8d6848');
    for (let i = 0; i <= 6; i++) for (const s of [-1, 1]) box(-w / 2 + i * w / 6, h / 2 + 0.3, s * (d / 2 + 0.05), 0.18, h, 0.18, DARK); for (const s of [-1, 1]) { box(0, h + 0.2, s * (d / 2 + 0.06), w + 0.3, 0.2, 0.2, DARK); box(0, 1.55, s * (d / 2 + 0.05), w, 0.10, 0.14, DARK); }
    for (const i of [0, 1, 4, 5]) { const u = -w / 2 + (i + 0.5) * w / 6; box(u, 1.48, d / 2 + 0.05, w / 6 - 0.24, 1.5, 0.08, PAPER, 4); for (const e of [-0.2, 0.2]) box(u + e, 1.48, d / 2 + 0.11, 0.05, 1.5, 0.04, DARK); for (const e of [0.98, 1.98]) box(u, e, d / 2 + 0.11, w / 6 - 0.24, 0.05, 0.04, DARK); box(u, 0.62, d / 2 + 0.07, w / 6 - 0.24, 0.32, 0.10, CEDAR); }
    box(0, 1.35, d / 2 + 0.02, w / 3 - 0.2, 2.0, 0.08, '#2a201c', 2); for (let i = 0; i < 4; i++) { const u = (i - 1.5) * 0.56; box(u, 1.98, d / 2 + 0.24, 0.52, 0.86, 0.04, INDIGO, 2); } /* the sign of the bath on the cloth: a bowl and three threads of steam */ box(0, 1.74, d / 2 + 0.28, 0.72, 0.07, 0.02, '#f2ead8', 2); for (const s of [-1, 1]) box(s * 0.36, 1.82, d / 2 + 0.28, 0.07, 0.2, 0.02, '#f2ead8', 2); for (const s of [-1, 0, 1]) { box(s * 0.2, 1.98, d / 2 + 0.28, 0.055, 0.17, 0.02, '#f2ead8', 2, 0, 0.35); box(s * 0.2, 2.13, d / 2 + 0.28, 0.055, 0.17, 0.02, '#f2ead8', 2, 0, -0.35); }
    for (const s of [-1, 1]) { for (const t of [-0.9, 0.9]) { box(s * (w / 2 + 0.05), 1.55, t, 0.08, 1.0, 0.9, PAPER, 4); box(s * (w / 2 + 0.10), 1.55, t, 0.05, 1.0, 0.06, DARK); box(s * (w / 2 + 0.10), 1.55, t, 0.05, 0.06, 0.9, DARK); } box(s * (w / 2 + 0.22), 1.3, d / 2 + 1.25, 0.16, 2.0, 0.16, DARK); b.add(new THREE.SphereGeometry(0.24, 12, 8), q(s * 1.75, 2.02, d / 2 + 0.95, 0, 0, 0).multiply(mat(0, 0, 0, 0, 0, 0, [1, 1.3, 1])), '#ff9a5a', 4); b.add(new THREE.CylinderGeometry(0.12, 0.12, 0.05, 8), q(s * 1.75, 2.34, d / 2 + 0.95), DARK, 2); }
    roof(q, w, d, h + 0.3, 1.75, 1.15); /* the little roof on top, where the steam goes out */ box(0, h + 2.35, 0, 2.6, 0.8, 1.2, '#8d6848'); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) box((i - 1.5) * 0.62, h + 2.45, s * 0.63, 0.42, 0.42, 0.05, '#2a201c', 2); { const p = at(q(0, h + 2.7, 0)); roof(p, 2.7, 1.2, 0, 0.62, 0.45); }
    boxCol(x, z, a, w / 2 + 0.25, d / 2 + 0.2, y - 1, y + h + 1); features.tall.push({ x, z, ux: Math.cos(a), uz: -Math.sin(a), hx: w / 2, hz: d / 2, base: 0, top: y + h + 2.6 }); clear(x, z, 5.4); plan(x, z, a, w / 2 + 0.6, d / 2 + 0.7, '#7d6458'); const [px, py, pz] = V(m, 0, h + 3.5, 0); breathe(px, pz, 1.0, py - 0.5, 4, 0.34, 1.3); };
  /** a walk of planks with rails and lamps, on the dry ground that crosses the river */
  const bridge = ([x0, z0, a, L]) => { const x = X(x0), z = z0, ux = Math.cos(a), uz = -Math.sin(a), n = Math.round(L * 2 / 0.36), w = 3.6, y = t => { const px = x + ux * t, pz = z + uz * t; return Math.max(H(px, pz), H(px - uz * 1.4, pz + ux * 1.4), H(px + uz * 1.4, pz - ux * 1.4)) + 0.05; }; for (let i = 0; i <= n; i++) { const t = -L + i / n * L * 2, px = x + ux * t, pz = z + uz * t; b.box(mat(px, y(t), pz, (R() - 0.5) * 0.02, a + (R() - 0.5) * 0.03, 0), 0.32, 0.10, w + (R() - 0.5) * 0.24, tint('#b48a62', 0.80, 1.12)); }
    for (const s of [-1, 1]) { let p = null; for (let i = 0; i <= 6; i++) { const t = -L + i / 6 * L * 2, px = x + ux * t - uz * s * (w / 2 + 0.05), pz = z + uz * t + ux * s * (w / 2 + 0.05), v = y(t), end = i === 0 || i === 6; b.box(mat(px, v + 0.30, pz, 0, a), end ? 0.24 : 0.15, end ? 1.9 : 1.5, end ? 0.24 : 0.15, DARK); b.box(mat(px, v + (end ? 1.28 : 1.07), pz, 0, a), end ? 0.32 : 0.2, 0.09, end ? 0.32 : 0.2, SNOW, 2); if (p) { b.beam([p[0], p[1] + 0.78, p[2]], [px, v + 0.78, pz], 0.09, 0.12, CEDAR); b.beam([p[0], p[1] + 0.42, p[2]], [px, v + 0.42, pz], 0.06, 0.09, CEDAR); const mx = (p[0] + px) / 2, mz = (p[2] + pz) / 2; boxCol(mx, mz, a, L / 6, 0.08, v - 1, v + 0.95, { thin: true }); } p = [px, v, pz]; } } for (const [t, s] of [[-L - 0.5, 1], [L + 0.5, -1]]) toro(x + ux * t - uz * s * 2.6, z + uz * t + ux * s * 2.6, 0.9); for (let t = -L; t <= L; t += 1.4) clear(x + ux * t, z + uz * t, 2.5); plan(x, z, a, L, w / 2, '#a57c58'); };
  const bucket = (x, z, s = 1, y = H(x, z)) => { b.add(new THREE.CylinderGeometry(0.24 * s, 0.20 * s, 0.30 * s, 12, 1, true), mat(x, y + 0.15 * s, z), '#d0a878', 0); b.add(new THREE.CircleGeometry(0.22 * s, 12), mat(x, y + 0.24 * s, z, -Math.PI / 2), '#7fd6cf', 2); b.add(new THREE.CylinderGeometry(0.245 * s, 0.235 * s, 0.05 * s, 12, 1, true), mat(x, y + 0.20 * s, z), DARK, 2); };
  /** a screen of bamboo canes */
  const screen = pts => { for (let j = 0; j < pts.length - 1; j++) { const [x0, z0] = pts[j], [x1, z1] = pts[j + 1], L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 0.17), a = Math.atan2(-(z1 - z0), x1 - x0); for (let i = 0; i <= n; i++) { const t = i / n, x = X(lerp(x0, x1, t)), z = lerp(z0, z1, t), y = H(x, z), h = 1.75 + R() * 0.12; b.add(new THREE.CylinderGeometry(0.075, 0.075, h, 6), mat(x, y + h / 2 - 0.1, z), tint(BAMBOO, 0.82, 1.14), 2); } for (const v of [0.55, 1.35]) b.beam([X(x0), H(X(x0), z0) + v, z0 + 0.09], [X(x1), H(X(x1), z1) + v, z1 + 0.09], 0.07, 0.07, DARK, 2); boxCol(X((x0 + x1) / 2), (z0 + z1) / 2, a, L / 2, 0.12, H(X(x0), z0) - 1, H(X(x0), z0) + 1.7); } };
  /** six-sided columns of black stone, pressed together, with a glow deep between them */
  const basalt = (x, z, n, r, h, { hot = true, snow = 0 } = {}) => { const y = H(x, z) - 0.3; for (let i = 0; i < n; i++) { const a = i * 2.39996 + x, d = Math.sqrt(i / n) * r, e = h * (1 - 0.62 * d / r) * R.range(0.78, 1.12), px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d, g = new THREE.CylinderGeometry(0.40, 0.42, e, 6, 1).toNonIndexed(); g.computeVertexNormals(); b.add(g, mat(px, y + e / 2, pz, 0, 0.3), tint(BLACK, 0.8, 1.25), 6, snow); } if (hot) for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + x, d = r * 0.98; b.box(mat(x + Math.cos(a) * d, y + 0.42, z + Math.sin(a) * d, 0, -a, 0), 0.34, 0.34, 0.12, '#d8571c', 3); } circle(x, z, r + 0.3, y - 1, y + h * 0.9); clear(x, z, r + 0.7); plan(x, z, 0.3, r * 0.8, r * 0.8, '#5a545c'); };

  // ---- the camp and its baths
  house(cx + 0.2, cz - 6.6, 0.02); fire(cx - 0.6, cz + 1.6); log(cx + 1.6, cz + 2.4, -0.8, 1.6, 0.25, 0.5); log(cx - 2.6, cz + 2.6, 0.8, 1.6, 0.25, 0.5); lamp(cx + 5.2, cz - 2.4); lamp(cx - 6.6, cz + 0.6); toro(cx - 3.2, cz - 2.8); toro(cx + 3.6, cz - 2.8); crate(cx + 7.0, cz + 2.6, 0.8, 0.4); barrel(cx + 6.6, cz + 1.4, false, 0.4); crate(cx + 7.4, cz + 3.6, 0.6, 0.9);
  { // his stand: a counter under a striped awning
    const x = cx + 4.0, z = cz + 4.6, y = H(x, z), q = at(mat(x, y, z, 0, -0.35, 0)); b.box(q(0, 0.45, 0), 2.3, 0.9, 0.8, CEDAR); b.box(q(0, 0.94, 0), 2.5, 0.10, 1.0, '#c79c70'); for (const [u, w] of [[-1.15, -0.5], [1.15, -0.5], [-1.15, 0.5], [1.15, 0.5]]) b.box(q(u, 1.1, w), 0.10, 2.3, 0.10, DARK); for (let i = 0; i < 7; i++) b.box(q((i - 3) * 0.38, 2.30, 0, 0.16), 0.37, 0.06, 1.7, i % 2 ? '#f2ead8' : RED, 2); for (let i = 0; i < 5; i++) b.add(new THREE.SphereGeometry(0.13, 8, 6), q(-0.8 + i * 0.4, 1.10, 0.1), ['#e8b04a', '#d85a4a', '#8fc06a', '#e8b04a', '#7fb8d8'][i], 2); boxCol(x, z, -0.35, 1.25, 0.55, y - 1, y + 1.1); clear(x, z, 1.8); plan(x, z, -0.35, 1.2, 0.8, RED); }
  { const [x0, z0, r] = BATH, x = X(x0); for (let i = 0; i < 19; i++) { const a = i / 19 * TAU + 0.1; if (Math.cos(a) > 0.86) continue; const px = x + Math.cos(a) * (r + 0.9), pz = z0 + Math.sin(a) * (r + 0.8), s = R.range(0.42, 0.68); rock(px, pz, s * 1.15, s * 0.8, s, { moss: 0.6, col: STONE }); } // stones all round, open towards the house, where the planks come down to the water
    for (let i = 0; i < 9; i++) { const px = x + r - 0.2 + i * 0.44; b.box(mat(px, Math.max(0.35, ...[-1, -0.5, 0, 0.5, 1].flatMap(v => [H(px - 0.2, z0 - 0.1 + v), H(px + 0.2, z0 - 0.1 + v)])) + 0.06, z0 - 0.1, 0, (R() - 0.5) * 0.04), 0.40, 0.10, 2.1, tint('#b48a62', 0.84, 1.1)); } screen([[x0 - r - 2.2, z0 + 1.8], [x0 - r - 2.0, z0 - 2.6], [x0 - 1.8, z0 - r - 2.0], [x0 + 2.6, z0 - r - 1.8]]); bucket(x + r + 1.6, z0 - 1.6); bucket(x + r + 2.1, z0 - 1.3, 0.8); lamp(x + r + 2.4, z0 + 1.7, '#ff9a5a'); breathe(x, z0, r, 0.1, 9, 0.30); }

  // ---- the white steps of the western slope
  STEPS.forEach(([x, z, r, y], i) => { basin(X(x), z, r, y); breathe(X(x), z, r, y, i % 2 ? 1 : 2, 0.24, 1.3); });
  // ---- the pools in the snow, the river and its fall
  for (const [x, z, r] of POOLS.slice(0, 4)) { breathe(X(x), z, r, 0.1, 9, 0.30, 1.7); for (let i = 0; i < 5; i++) { const a = i * 1.35 + x, d = r + 2.0, px = X(x) + Math.cos(a) * d, pz = z + Math.sin(a) * d; if (Math.sin(a) > 0.5 || k.sample(k.world.path, px, pz) > 0.1 || STEPS.some(q => Math.hypot(X(q[0]) - px, q[1] - pz) < q[2] + 1)) continue; const s = R.range(0.35, 0.7); rock(px, pz, s * 1.2, s * 0.8, s, { moss: 0.4, col: '#dfe0dc' }); } }
  breathe(X(FALL[0]), FALL[1] - 1.5, FALL[2], 0.4, 12, 0.36, 2.0); for (let i = 0; i < LINE.length - 1; i++) for (const t of [0.25, 0.75]) breathe(X(lerp(LINE[i][0], LINE[i + 1][0], t)), lerp(LINE[i][1], LINE[i + 1][1], t), 2.2, 0.1, 2, 0.24, 1.5); breathe(X(5), -48, 3.4, 6.0, 5, 0.26);
  CROSS.forEach(bridge);
  for (const [x, z] of [[-11.6, 27], [-23.4, 23.8], [-4, 7.6], [2.4, 26], [-40, 20.8], [22, 25.6], [-29, -14], [-22.6, -34]]) toro(X(x), z, 0.95);
  // ---- the way out to the fire: pillars of black stone on both sides, a little fire in bowls, and cairns of slag
  for (const [x, z, n, r, h] of [[-30.4, -48.6, 19, 1.7, 4.6], [-17.6, -49.2, 19, 1.7, 5.0], [-31.6, -44.4, 9, 1.1, 2.6], [-27.2, -52.2, 9, 1.2, 3.0], [-21, -52.4, 9, 1.2, 3.2], [27.4, -44.6, 14, 1.5, 3.8], [29.4, -20, 10, 1.2, 2.2], [58, -30, 14, 1.5, 3.4], [40.4, -48.4, 16, 1.7, 4.2], [53, -48, 12, 1.4, 3.2], [-58, -42, 14, 1.5, 3.4], [-60, -26, 9, 1.1, 2.2], [57.6, -8.6, 9, 1.1, 2.0], [-15.6, -30.4, 9, 1.1, 2.4]]) basalt(X(x), z, n, r, h);
  for (const s of [-1, 1]) { const x = X(-24 + s * 3.2), z = -46.6, y = H(x, z); b.add(new THREE.CylinderGeometry(0.20, 0.34, 1.0, 8), mat(x, y + 0.45, z), BLACK, 6); b.add(new THREE.CylinderGeometry(0.52, 0.28, 0.36, 10), mat(x, y + 1.08, z), '#33302e', 2); b.add(new THREE.CylinderGeometry(0.44, 0.40, 0.08, 10), mat(x, y + 1.24, z), EMBER, 3); circle(x, z, 0.42, y - 1, y + 1.3); clear(x, z, 0.8); features.fires.push({ x, y: y + 1.25, z, kind: 'fire' }); }
  for (const [x, z, h, w] of [[37.6, -44, 2.6, 1.0], [60, -18, 2.6, 1.0], [-55.6, -48, 2.4, 1.0], [14.8, -20.6, 1.7, 0.7]]) spike(X(x), z, h, w, '#453f48');
  for (const [x, z, s, c] of [[-60, 27, 1.7, '#d3dbe4'], [-31.6, 20.8, 1.2, '#d3dbe4'], [-14.6, 9.4, 1.1, '#d3dbe4'], [19.6, 38, 1.6, '#d3dbe4'], [43.6, 31, 1.6, '#d3dbe4'], [40.4, 9.4, 1.2, '#cfd6da'], [60, 9, 1.5, '#cfd6da'], [-18.8, -1.6, 1.3, '#cfd6da'], [34.4, -5.4, 1.3, '#a9a8ae'], [-20.4, -16.4, 1.2, '#a9a8ae'], [-43.6, -27.4, 1.5, '#a9a8ae'], [32, 45.4, 1.6, '#d3dbe4']]) rock(X(x), z, s * 1.1, s * 0.85, s, { moss: z < -14 ? 0.3 : 0.9, col: c });
  for (const m of MOBS) clear(X(m[1]), m[2], 1.2);

  if (paint) {
    paint.sheet((x, z) => { const d = toWater(x, z); let st = 99; for (const [sx, sz, r] of STEPS) st = Math.min(st, Math.hypot(x - sx, z - sz) - r); const up = z < -30 && H(x + k.S, z) > 5 ? Math.max(0, 5 - Math.hypot(x - 5, z + 46) * 0.5) : 0, e = Math.min(d, st + 0.4), c = Math.hypot(x - CAMP[0], z - CAMP[1]); let warm = 0, slag = 0; /* the ground of the white beasts is thawed and that of the fire beasts is burnt, so that they stand out from the snow */ for (const m of MOBS) { const q = Math.hypot(x - m[1], (z - m[2]) * 1.15); if (q > 14) continue; if (/yeti|frost|wolf/.test(m[0])) warm = Math.max(warm, 1.02 - q * 0.075); else if (/salam|armad/.test(m[0])) slag = Math.max(slag, 1.0 - q * 0.075); } return [Math.max(warm, 1.12 - Math.max(0, e) * 0.17, up * 0.3, 0.95 - c * 0.065), 1.06 - Math.max(0, e) * 0.32, Math.max(slag, -0.62 + 1.42 * north(x, z))]; });
    paint.water(discs); paint.steam(puffs); }
};

export default {
  id: 'hotspring', name: 'หุบเขาน้ำพุร้อน', lv: [29, 39], css: '#9fe0dc', note: 'หิมะละลายรอบบ่อน้ำพุร้อน ไอน้ำลอยอ้อยอิ่ง มีแต่มอนสเตอร์ธรรมดา เหมาะกับการเก็บเลเวล', stone: '#c9d2dc', dust: '#a9b4bc',
  who: MIDDLE.hotspring, kinds: middle.hotspring, realm, theme, grow, ladders: [], scene,
  folk: [{ x: -14.1, z: 44.0, h: -0.2 /* beside his stand, not behind it: the awning would hide him and whoever buys */, name: 'พ่อค้าเร่', sheet: 'folk', who: 'smith', say: 'ยาฟื้นกับของจำเป็นมีครบ ของที่เก็บได้ก็เอามาขายข้าได้เลย' },
    { x: -18.6, z: 41.8, h: 0.6, name: 'ป้าไออุ่น', sheet: 'folk', who: 'lady', say: 'แช่น้ำให้หายเหนื่อยก่อนนะจ๊ะ น้ำที่นี่อุ่นสบายไม่มีอันตราย ออกไปแล้วระวังนากสาดน้ำใส่ เห็นวงแดงให้เดินออกมา' },
    { x: -13.2, z: 30.6, h: 0.1, name: 'ลุงคนตักน้ำแร่', sheet: 'folk', who: 'farmer', say: 'นาก หมาป่า ภูตเหมันต์ และเยติ เป็นธาตุน้ำ แพ้ธาตุลม ส่วนอาร์มาดิลโลกับพวกในหินดำทางเหนือเป็นธาตุไฟ แพ้ธาตุน้ำ' }],
};
