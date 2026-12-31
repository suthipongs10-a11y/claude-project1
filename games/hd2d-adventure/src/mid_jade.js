// หุบผาหยก: a land between two others, for gaining levels. No boss and no mini-boss lives here
// A valley in cliffs of jade. Below: the camp of the stone carvers, bamboo, a clear stream. In the middle the upper valley breaks off in a long green cliff, and
// the stream falls from it through a great ring of jade. Above: the statues, the stairs, and the gate behind which the dark gorge of the spiders begins.
import { MIDDLE, middle } from './middle_foes.js';

const JADE = ['#5fc79a', '#79d6ae', '#4fb48c', '#93e0bf'], PALE = '#cfe6d6', STONE = '#dfe6d8', GOLD = '#e2b24c', RED = '#b5402c', TILE = '#2f7f6a', INK = '#2c3432', WOOD = '#a9825a', AMBER = '#ffb45c', SILK = '#dcd6ea';
/** who stands where, in local metres (the plants keep clear of them, and of the view to them) */
const MOBS = [['panda', -20, 27, 4, 62], ['crane', 20, 28, 4], ['crane', -39, 38, 4], ['tigerling', 43, 29, 4], ['tigerling', -3, 14, 4], ['jadelizard', 19, 9, 4], ['jadelizard', -30, 5.5, 4], ['jadelizard', 41, 8.5, 4], ['jadelizard', -52, 9, 4], ['jadelion', -47, -18, 4], ['jadelion', -25, -22, 4], ['jadelion', 25, -20, 4], ['jadelion', 47, -17, 4], ['brood', 1, -23, 4], ['brood', 49, -37, 4], ['moth', -35, -41, 4], ['moth', 27, -41, 4]];
/** 1 where something tall would hide a camp or stand in it: the traveller looks from the south */
const shut = (x, z) => MOBS.some(([, a, b]) => Math.hypot(x - a, z - b) < 8.4 || (Math.abs(x - a) < 7.5 && z > b && z < b + 15));
const near0 = (x, z, r) => MOBS.some(([, a, b]) => Math.hypot(x - a, z - b) < r);
const FALL = [-13, -11.4], RING = [-13.4, -15.2];   // where the stream goes over the edge; the ring it runs through

const realm = k => {
  const { pts, road, near, curve, noise, S } = k;
  // the land bends every edge a little; bending the corners the same way beforehand puts them where they are written
  const bend = l => l.map(([x, z]) => [x + noise(x * 0.07, z * 0.07) * 2.6 + noise(x * 0.19 + 9, z * 0.19) * 1.05, z + noise(x * 0.07 + 40, z * 0.07 + 7) * 2.8 + noise(x * 0.19, z * 0.19 + 21) * 1.15]), poly = s => bend(pts(s)), at = l => l.map(([x, z, ...r]) => [x + S, z, ...r]);
  return {
    bounds: k.box, base: 1.5, roll: 0.5,
    coast: poly('-110,-90 110,-90 110,34 74,36 62,42 52,49 36,50 24,54 8,52 -8,55 -24,51.6 -42,54 -58,49 -70,42 -110,40'),
    regions: [
      { k: 'upper', h: 5.3, poly: poly('-110,-2 -62,-4 -50,-5.4 -38,-4.6 -28,-8 -19,-11.4 -12,-11.6 -5,-10.4 4,-9.6 14,-9 22,-7.4 30,-4 38,-3 50,-4.4 62,-2.6 110,-1 110,-90 -110,-90') },
      { k: 'court', h: 6.9, flat: 1, pave: 1, poly: pts('-9,-34 17,-34 18,-60 -10,-60') },
      { k: 'rimw', h: 13, poly: poly('-130,-90 -58,-90 -57,-52 -61,-42 -58,-31 -61,-20 -59.5,-8 -63,4 -60,14 -64,24 -61,34 -67,44 -130,46') },
      { k: 'rime', h: 14, poly: poly('130,-90 57,-90 56,-50 60,-40 58,-28 60,-14 57.4,-4 61,6 58,16 61.6,26 60,36 68,44 130,44') },
      { k: 'rimn', h: 16, poly: poly('-130,-90 130,-90 130,-46 60,-46 50,-49.6 38,-48 26,-51 19,-52 -11,-52 -20,-50.6 -32,-49 -44,-51 -58,-47 -130,-48') },
      { k: 'tooth', h: 9.4, poly: poly('8,-1.6 11,-9 17,-10.5 24,-9 26,-3.6 21,-0.6 14,0.2') }],
    ramps: [{ r: 'upper', x: 2 + S, z: -9.8, dx: 0, dz: 1, half: 3.2, w: 4.2 }, { r: 'upper', x: -47 + S, z: -5.2, dx: 0, dz: 1, half: 3.2, w: 4.0 }, { r: 'upper', x: 45 + S, z: -3.8, dx: 0, dz: 1, half: 3.2, w: 4.0 }, { r: 'court', x: 4 + S, z: -34, dx: 0, dz: 1, half: 4.2, w: 2.6 }, { r: 'court', x: -9.5 + S, z: -41, dx: 1, dz: 0, half: 3, w: 2.6 }, { r: 'court', x: 17.5 + S, z: -41, dx: 1, dz: 0, half: 3, w: 2.6 }],
    streams: [{ on: 'upper', level: 4.75, hw: 1.7, line: curve(pts('-13.6,-18.4 -13.2,-15 -13,-12 -13,-4'), 6), pool: [-13.6 + S, -18.6, 2.6], width: 4.0 }],
    cuts: [{ hw: 1.9, line: curve(pts('-13,-8 -12.4,-2 -15,5 -19,12 -28,16.4 -39,18.6 -48,22 -53,29 -55,38 -58,48 -62,66'), 6), pools: at([[-13, -6.6, 4.4], [-50, 25, 3.4]]), fords: at([[-14.6, 4.4, 3.2, 0.62], [-43, 20, 3.4, 0.62], [-28, 16.4, 2.6, 0.62]]) }],
    paths: [road(1.5, '0,42 0,33 2,24 6,14 3,4 2,-4 2,-16 3,-26 4,-34 4,-44'), road(1.25, '0,33 -9,32 -20,30 -31,30 -39,27 -43,20 -46,13 -47,4 -47,-8 -44,-13 -35,-20 -24,-26 -12,-29 3,-28'), road(1.25, '1,32 12,31 22,31.4 33,30 42,24 45,16 44,7 45,-4 45,-11 37,-19 25,-25 13,-28 3,-28'), road(1.1, '-45,14 -36,9 -26,7 -14.6,4.4 -5,7 4,9 13,12.6 24,12 34,8 44,9'), road(1.05, '-37,-19 -42,-28 -43,-36 -34,-44 -22,-42 -10,-41 4,-41'), road(1.05, '39,-18 44,-26 46,-34 40,-42 28,-44 18,-41 4,-41'), road(1.0, '-43,-34 -51,-37'), road(1.0, '-28,30 -28,17 -28,7')],
    clearings: at([[0, 41, 5.6], [2, -17, 2.6], [-51, -37, 2.4]]),
    camp: { x: S, z: 41, r: 9 }, keeper: [5, 40],
    warps: [{ id: 'in', name: 'ค่ายช่างสลักหยก', at: [-4.5, 38], to: [-2.6, 38.8] }, { id: 'deep', name: 'ปากเหวราตรี', at: [7.4, -38.4], to: [5, -37.4] }],
    zones: [{ id: 'camp', name: 'ค่ายช่างสลักหยก', note: 'เขตปลอดภัย มอนสเตอร์ไม่เข้ามา', css: '#ffd76a', at: (x, z) => near(x, z, 0, 41, 9) }, { id: 'gate', name: 'ลานประตูหยก', note: 'หลังประตูบานนี้คือเหวของแมงมุม', css: '#c9b4ff', at: (x, z) => x - S > -10 && x - S < 18 && z < -34 }, { id: 'upper', name: 'หุบผาชั้นบน', note: 'สิงโตหยกเลเวล 69 แมงมุมผลึกและผีเสื้อพิษเลเวล 71 ถึง 75', css: '#a8e8d0', at: (x, z) => z < -8 }, { id: 'all', name: 'หุบผาหยก', note: 'แพนด้า กระเรียน และพยัคฆ์ลายเมฆ ลึกเข้าไปคือกิ้งก่าผลึกหยกเลเวล 67', css: '#8fe6b4', at: () => true }],
    labels: [['ค่ายช่างสลักหยก', 0, 48], ['ป่าไผ่ริมธาร', -24, 34], ['ธารวงหยก', -13, -3], ['ลานผลึกเขียว', 30, 12], ['ลานสิงโตหยก', -38, -14], ['สวนรูปสลัก', 40, -22], ['ประตูหยก', 4, -46]],
    mobs: MOBS.map(q => [...q]), chest: [-52, -37.6], gems: [] };
};

const theme = {
  // a clear morning: warm sun, cool green shade, a little mist of jade far away
  day: { uSunCol: [3.25, 2.80, 2.06], uSky: [0.40, 0.58, 0.72], uBounce: [0.22, 0.31, 0.24], uFog: [0.60, 0.80, 0.74] }, night: { uSunCol: [0.52, 0.84, 1.22], uSky: [0.13, 0.21, 0.33], uBounce: [0.07, 0.11, 0.13], uFog: [0.05, 0.10, 0.15] },
  uZenith: [0.16, 0.42, 0.66], uCloudC: [1.35, 1.30, 1.10], uFogK: 0.8,
  uCover: [0.150, 0.212, 0.092, 0.66], uCoverK: 0.78, uDirtT: [1.02, 1.06, 1.02], uRockT: [0.46, 1.02, 0.80],
  uBlade0: [0.050, 0.076, 0.030], uBlade1: [0.120, 0.184, 0.064], uBlade2: [0.290, 0.380, 0.140], grass: 0.9,
  uDeep: [0.008, 0.130, 0.125], uShallow: [0.090, 0.480, 0.390], uFoamC: [0.56, 0.74, 0.70],
  motes: { v: [0.34, -0.05, 0.22], c: [1.3, 2.0, 1.5, 0.7], s: 0.026, n: 1.1, leaf: [[1.0, 0.62, 0.66], [0.95, 0.82, 0.80]], glow: [0.7, 2.2, 1.5], em: 0 },
  map: { land: [142, 160, 96], path: [78, 48, 62], rock: [72, 136, 112], water: [[96, 200, 184], [40, 124, 126]], tree: ['#8fa84a', '#e0a8b4'], pave: [206, 222, 206], back: '#2c6b60' }, birds: 1, root: 2,
};

const grow = k => {
  const { S, THREE, Builder, mat, rng, smooth, noise, fbm, TAU, inland, sample, world, bush, crossed, board, pad, stones, like } = k, B = like('bamboo').model, W = like('webs').model, L = x => x - S;
  /** splinters of jade in the grass */
  const chips = seed => { const r = rng(seed), b = new Builder(); for (let i = 0; i < 5; i++) { const a = i * 2.4, d = i ? r.range(0.12, 0.34) : 0, h = r.range(0.22, 0.42) * (i ? 0.7 : 1.35), g = new THREE.CylinderGeometry(h * 0.05, h * 0.24, h, 6, 1).toNonIndexed(); g.computeVertexNormals(); b.add(g, mat(Math.cos(a) * d, h * 0.4, Math.sin(a) * d, Math.sin(a) * d * 1.4, 0, -Math.cos(a) * d * 1.4), r.pick(JADE), 2); } return { wood: b.geometry(), r: 0.8 }; };
  /** a tree right in front of a way would stand between the traveller and the eye */
  const front = (x, z) => { for (const d of [2.5, 4, 5.5, 7]) for (const u of [-1, 1]) if (sample(world.path, x + u, z - d) > 0.4) return true; return false; }, bars = (x, z, y) => shut(L(x), z) || !rim(y) && front(x, z);
  const south = z => smooth(-6, 14, z), rim = y => y > 9, floor = (x, z, y) => y < 9;
  return { model: { bam0: B.bam0, bam1: B.bam1, bam2: B.bam2, bam3: B.bam3, young0: B.young0, young1: B.young1, plum0: B.maple0, plum1: B.maple1, pine0: () => k.pine(5), dead0: W.dead0, dead1: W.dead1, few0: W.few1, glass0: W.glass0, bush: () => bush(3), sasa: () => crossed(4, 1.15, 0.62, 0), chip0: () => chips(4), chip1: () => chips(9), stone: () => stones(80, '#b9cfc0', 0.5), white: () => board(6, 0.95, 0.9, 1), violet: () => board(7, 0.95, 0.9, 1), reed: () => board(9, 1.2, 1.35, 1), pad: () => pad() },
    big: [
      ...[['bam0', 'bam1'], ['bam1', 'bam2'], ['bam0', 'bam3']].map(q => [q, ['#8fa63e', '#7d9a3c', '#a5ad48'], (x, z, y) => bars(x, z, y) ? 0 : rim(y) ? 0.62 * smooth(-20, 16, z) : (0.10 + 0.9 * smooth(-0.05, 0.3, noise(x * 0.05 + 2, z * 0.05 + 7))) * smooth(2, 20, z), 2.7, 0.9, [0.8, 1.08]]),
      [['young0', 'young1'], ['#86a040', '#94a548'], (x, z, y) => near0(L(x), z, 8) || shut(L(x), z) || sample(world.path, x, z - 2.6) > 0.3 ? 0 : 0.5 * south(z), 2.2, 0.42, [0.8, 1.2]],
      [['plum0', 'plum1'], ['#f3b6c2', '#f7cbd0', '#eea2b2', '#fbe2e0'], (x, z, y) => bars(x, z, y) ? 0 : rim(y) ? 0.20 : 0.20 * smooth(-44, -20, z) + 0.10, 4.8, 0.34, [0.85, 1.2]],
      [['pine0'], ['#2c5e4c', '#35694f', '#285444'], (x, z, y) => bars(x, z, y) ? 0 : rim(y) ? 0.75 * smooth(20, -24, z) : 0.16 * smooth(-10, -34, z), 3.3, 0.3, [0.85, 1.3]],
      [['dead0', 'dead1'], [], (x, z, y) => bars(x, z, y) ? 0 : 0.42 * smooth(-26, -40, z), 4.6, 0.3, [0.8, 1.15]],
      // the lights of the gorge: violet mushrooms and glass, more of them the farther north
      [['few0', 'glass0'], [], (x, z, y) => rim(y) || near0(L(x), z, 8) ? 0 : 0.95 * smooth(-22, -44, z), 2.3, 0.22, [0.8, 1.7]]],
    small: [[['bush'], ['#6f9a52', '#83a650', '#5b8a58', '#e59aa8'], 0.24, [0.45, 1.0], 1500], [['sasa'], ['#8aa250', '#769a50'], 0.44, [0.6, 1.15], 2300], [['chip0', 'chip1'], [], 0.24, [0.7, 1.6], 1700], [['white'], [], 0.22, [0.85, 1.0], 1300], [['violet'], [], 0.10, [0.85, 1.0], 900], [['stone'], [], 0.18, [0.7, 1.6], 1400]], bank: ['reed', 0.26], pads: 0.06 };
};

const scene = k => {
  const { THREE, X, H, b, R, M, at, cone, clear, plan, mat, lerp, clamp, TAU, sample, world, waterAt, inland, cx, cz, rock, pot, barrel, crate, circle, boxCol, features, fire, log, tent, quad } = k, V3 = THREE.Vector3, C = THREE.CylinderGeometry, Ico = THREE.IcosahedronGeometry;
  const tone = (c, a = 0.9, z = 1.08) => { M.tint(c, a, z); return M.C.clone(); }, to = (m, x, y, z) => new V3(x, y, z).applyMatrix4(m).toArray();
  const cyl = (m, r0, r1, h, c, kd = 6, seg = 8, moss = 0) => b.add(new C(r1, r0, h, seg), m, c, kd, moss), ball = (m, r, c, kd = 6, dt = 1, moss = 0) => b.add(new Ico(r, dt), m, c, kd, moss);
  const tall = (x, z, a, hx, hz, top, base = 0) => features.tall.push({ x, z, ux: Math.cos(a), uz: -Math.sin(a), hx, hz, base, top });
  /** a round shape turned on the lathe: [radius, height] from the foot up */
  const turn = (m, p, c, kd = 6, seg = 12, moss = 0) => b.add(new THREE.LatheGeometry(p.map(q => new THREE.Vector2(...q)), seg), m, c, kd, moss);

  // ---- jade: six sides, dark at the foot, pale at the tip, with a light edge on every corner. The shades are painted into the corners of the shape
  const COL = Object.fromEntries(JADE.map(c => [c, new THREE.Color(c)]));
  const gem = (m, h, w, col = R.pick(JADE), kd = 2, lit = 1) => { const c = COL[col] || new THREE.Color(col), n = 6, A = [], mix = (f, q) => [(c.r * f + q) * lit, (c.g * f + q) * lit, (c.b * f + q) * lit]; for (let i = 0; i < n; i++) for (const e of [-0.14, 0.14]) A.push((i / n) * TAU + e);
    const p = (a, r, y) => new V3(Math.cos(a) * r * w, y * h, Math.sin(a) * r * w).applyMatrix4(m), up = i => 0.70 + 0.09 * Math.sin(i * 2.4), lo = mix(0.42, 0), mid = mix(0.95, 0.02), top = mix(1.25, 0.10), n1 = new V3(), n2 = new V3();
    for (let j = 0; j < A.length; j++) { const a = A[j], d = A[(j + 1) % A.length], edge = j % 2 === 0, i = j >> 1, y0 = up(i), y1 = up(edge ? i : (i + 1) % n), g = edge ? 1.35 : 0.86 + 0.22 * ((i * 5) % 3) / 2, F = [[p(a, 0.84, 0), p(a, 1, y0), p(d, 0.84, 0), lo, mid, lo], [p(d, 0.84, 0), p(a, 1, y0), p(d, 1, y1), lo, mid, mid], [p(a, 1, y0), p(a, 0.06, 1), p(d, 1, y1), mid, top, mid]];
      for (const [q, r, s, c0, c1, c2] of F) { n1.subVectors(r, q).cross(n2.subVectors(s, q)).normalize(); for (const [v, cc] of [[q, c0], [r, c1], [s, c2]]) { b.p.push(v.x, v.y, v.z); b.n.push(n1.x, n1.y, n1.z); b.c.push(cc[0] * g, cc[1] * g, cc[2] * g); b.u.push(0, 0); b.m.push(kd, 0); } } } };
  /** a group of pillars that lean away from the tallest. h = its height */
  const pillars = (x, z, h, n = 5, { y = H(x, z), solid = true, w = 0.17, glow = true } = {}) => { gem(mat(x, y - 0.4, z, (R() - 0.5) * 0.14, R() * 3, (R() - 0.5) * 0.14), h + 0.4, h * w * 0.9 + 0.16); const a0 = R() * TAU; for (let i = 1; i < n; i++) { const a = a0 + i / (n - 1) * TAU + (R() - 0.5) * 0.5, d = h * w * R.range(1.0, 1.55) + 0.15, t = h * R.range(0.32, 0.68), ln = R.range(0.12, 0.34), px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; gem(mat(px, y - 0.35, pz, Math.sin(a) * ln, 0, -Math.cos(a) * ln).multiply(mat(0, 0, 0, 0, R() * 3)), t + 0.3, t * w * 0.85 + 0.12); }
    if (glow) for (let i = 0; i < 3; i++) { const a = a0 + i * 2.1 + 0.6, d = h * w * 1.9 + 0.35; gem(mat(x + Math.cos(a) * d, y - 0.08, z + Math.sin(a) * d, Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4), R.range(0.4, 0.7), 0.13, '#4fd8a0', 3, 0.42); }
    if (solid) circle(x, z, h * w * 1.55 + 0.25, y - 1, y + h * 0.7); clear(x, z, h * w * 2 + 0.6); plan(x, z, 0.4, h * w * 1.2, h * w * 1.2, '#5fd0a4'); if (h > 4.4) tall(x, z, 0, h * w * 1.3, h * w * 1.3, y + h); };

  // ---- carved work
  /** a guardian lion on its plinth; s = 1: as tall as a traveller. m looks along +z. hand = which paw rests on the ball */
  const lion = (x, z, a, s = 1, { hand = 1, col = '#8fd8b4', y = H(x, z), moss = 0.12, foot = 0.9, rough = false } = {}) => { const m = mat(x, y, z, 0, a, 0, [s, s, s]), q = at(m), h = foot, c = tone(col, 0.94, 1.04), d = tone(col, 0.66, 0.74), l = tone(col, 1.14, 1.24), el = (u, v, w, r, sx, sy, sz, cc = c, dt = 2) => b.add(new Ico(r, dt), q(u, v, w).multiply(mat(0, 0, 0, 0, 0, 0, [sx, sy, sz])), cc, 6, moss);
    b.box(q(0, h * 0.14, 0), 1.7, h * 0.36, 2.1, tone(STONE), 6, 0.5); b.box(q(0, h * 0.52, 0), 1.36, h * 0.62, 1.76, tone(STONE, 0.8, 0.9), 6); b.box(q(0, h * 0.88, 0), 1.6, h * 0.22, 2.0, tone(STONE), 6, 0.35);
    if (rough) { b.add(new THREE.BoxGeometry(1.25, 1.5, 1.5, 1, 1, 1), q(0, h + 0.75, -0.05, 0, 0.1), c, 1); b.add(new THREE.BoxGeometry(1.0, 0.8, 0.9), q(0.05, h + 1.75, 0.2, 0.1, -0.12), c, 1); el(0, h + 1.8, 0.62, 0.42, 1, 0.95, 0.8); } else {
      el(0, h + 0.52, -0.42, 0.62, 0.95, 0.88, 1.0); el(0, h + 0.86, 0.10, 0.60, 0.92, 1.12, 0.82); /* haunches, chest */ for (const t of [-1, 1]) { el(t * 0.44, h + 0.30, -0.34, 0.40, 0.66, 0.86, 1.15); const ball0 = t === hand; b.beam(to(m, t * 0.34, h + 0.92, 0.32), to(m, t * 0.38, h + (ball0 ? 0.44 : 0.12), ball0 ? 0.74 : 0.52), 0.28 * s, 0.28 * s, c, 6); el(t * 0.38, h + (ball0 ? 0.50 : 0.12), ball0 ? 0.80 : 0.62, 0.20, 1.05, 0.72, 1.25, l, 1); if (ball0) el(t * 0.38, h + 0.20, 0.80, 0.24, 1, 0.95, 1, GOLD, 2); }
      el(0, h + 1.62, 0.34, 0.47, 1.06, 0.98, 0.98); el(0, h + 1.50, 0.70, 0.28, 1.18, 0.80, 1.0, l); el(0, h + 1.33, 0.72, 0.22, 1.1, 0.42, 0.95, d, 1); el(0, h + 1.62, 0.95, 0.10, 1.25, 0.8, 0.8, d, 1); b.box(q(0, h + 1.40, 0.95), 0.40, 0.05, 0.08, '#24302c', 2); for (const t of [-1, 1]) { el(t * 0.21, h + 1.74, 0.74, 0.085, 1, 1, 0.8, GOLD, 1); el(t * 0.22, h + 1.85, 0.74, 0.11, 1.4, 0.5, 0.7, l, 1); cone(q(t * 0.42, h + 1.98, 0.26, 0.2, 0, -t * 0.5), 0.13, 0.28, c, 6, 6); }
      for (let r = 0; r < 3; r++) for (let i = 0; i < 9 - r; i++) { const u = (i / (8 - r) - 0.5) * (4.3 - r * 0.5), rr = 0.50 + r * 0.11, yy = h + 1.62 + Math.cos(u) * rr * 0.95 - r * 0.14; el(Math.sin(u) * rr * 1.08, yy, 0.22 - r * 0.24, 0.155 + r * 0.014, 1, 1, 1, i % 2 ? d : l, 1); }   // the mane: rows of curls
      for (let i = 0; i < 7; i++) el(0.10 * Math.sin(i), h + 0.55 + i * 0.17, -0.98 + Math.sin(i * 0.6) * 0.12, 0.17 + 0.05 * Math.sin(i * 0.52), 1, 1, 1, i % 2 ? l : c, 1); const col1 = q(0, h + 1.17, 0.26, 0.32); b.add(new THREE.TorusGeometry(0.44, 0.075, 6, 16), col1.multiply(mat(0, 0, 0, Math.PI / 2)), GOLD, 2); el(0, h + 1.02, 0.70, 0.12, 1, 1.1, 1, GOLD, 1); }
    boxCol(x, z, a, 0.86 * s, 1.05 * s, y - 1, y + (h + 2) * s); clear(x, z, 1.7 * s); plan(x, z, a, 0.8 * s, 1.0 * s, '#8fd8b4'); if (s > 1.4) tall(x, z, a, 0.9 * s, 1.0 * s, y + (h + 2.1) * s); };
  /** a roof of green tiles whose ends sweep up: over a gate, w long and d deep, on m */
  const eaves = (m, w, d, h, c = TILE) => { const n = 12, up = u => 0.42 * Math.abs(u) ** 3 * h; for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const u0 = i / n * 2 - 1, u1 = (i + 1) / n * 2 - 1, P = (u, t) => to(m, u * w / 2 * lerp(1, 0.86, t), lerp(0, h, t * (0.55 + 0.45 * t)) + up(u), s * d / 2 * (1 - t)); for (let r = 0; r < 3; r++) { const q = [P(u0, r / 3), P(u1, r / 3), P(u1, (r + 1) / 3), P(u0, (r + 1) / 3)], A = new V3(...q[0]), e = new V3(...q[1]).sub(A), f = new V3(...q[3]).sub(A), nn = e.cross(f).normalize(); if (nn.y < 0) { nn.negate(); q.reverse(); } quad(q, nn.toArray(), tone(c, (i % 2 ? 0.86 : 1.06) - 0.06 * (2 - r), (i % 2 ? 0.9 : 1.1) - 0.06 * (2 - r)).toArray(), 2, 0); } b.beam(P(u0, 0), P(u1, 0), 0.10, 0.14, i % 2 ? GOLD : '#c9983c', 2); }
    for (let i = 0; i < n; i++) { const f = u => to(m, u * w / 2 * 0.86, h + up(u) + 0.06, 0); b.beam(f(i / n * 2 - 1), f((i + 1) / n * 2 - 1), 0.2, 0.24, tone(c, 0.6, 0.68), 2); } for (const s of [-1, 1]) b.box(m.clone().multiply(mat(s * w * 0.43, h + up(1) + 0.24, 0, 0, 0, -s * 0.5)), 0.16, 0.46, 0.2, GOLD, 2); };
  /** a carved gate over the way: two or four posts of pale jade, beams, a roof. w = between the posts */
  const gate = (x, z, a, w, h, { wings = false, moss = 0.2 } = {}) => { const ux = Math.cos(a), uz = -Math.sin(a), y = Math.min(H(x - ux * w / 2, z - uz * w / 2), H(x + ux * w / 2, z + uz * w / 2)), m = mat(x, y, z, 0, a, 0), q = at(m), s = h / 4.2, P = wings ? [[-w / 2 - 2.1 * s, 0.72], [-w / 2, 1], [w / 2, 1], [w / 2 + 2.1 * s, 0.72]] : [[-w / 2, 1], [w / 2, 1]];
    for (const [u, f] of P) { const hh = h * f; b.box(q(u, 0.36 * s, 0), 0.78 * s, 0.95 * s, 1.0 * s, tone(STONE), 6, moss + 0.3); cyl(q(u, hh / 2, 0), 0.27 * s, 0.24 * s, hh, tone('#a6dcc0'), 6, 10); for (const v of [0.86 * s, hh * 0.97]) cyl(q(u, v, 0), 0.31 * s, 0.31 * s, 0.13 * s, GOLD, 2, 10); circle(x + ux * u, z + uz * u, 0.42 * s, y - 1, y + hh); }
    const beam = (u0, u1, v, t, c) => b.box(q((u0 + u1) / 2, v, 0), u1 - u0, t, 0.3 * s, tone(c), 6); beam(-w / 2 - 0.35 * s, w / 2 + 0.35 * s, h * 0.76, 0.3 * s, '#8fd2b2'); beam(-w / 2, w / 2, h * 0.96, 0.24 * s, '#8fd2b2'); b.box(q(0, h * 0.86, 0), w * 0.34, 0.62 * s, 0.24 * s, INK, 2); b.box(q(0, h * 0.86, 0), w * 0.34 - 0.14, 0.46 * s, 0.32 * s, '#2f6a58', 2); for (const t of [-1, 0, 1]) b.add(new Ico(0.12 * s, 0), q(t * w * 0.10, h * 0.86, 0.17 * s), GOLD, 2); for (const t of [-1, 1]) b.add(new THREE.TorusGeometry(0.2 * s, 0.055 * s, 5, 12), q(t * w * 0.32, h * 0.86, 0), JADE[1], 2);
    eaves(q(0, h * 1.02, 0), w + 1.5 * s, 1.7 * s, 0.8 * s); if (wings) for (const t of [-1, 1]) { const u = t * (w / 2 + 1.05 * s); b.box(q(u, h * 0.60, 0), 2.0 * s, 0.26 * s, 0.26 * s, tone('#8fd2b2'), 6); eaves(q(u, h * 0.74, 0), 2.7 * s, 1.4 * s, 0.6 * s); }
    tall(x, z, a, w / 2 + 0.6, 0.8 * s, y + h + 0.9 * s, y + h * 0.7); clear(x, z, w / 2 + 0.6); plan(x, z, a, w / 2 + (wings ? 2.1 * s : 0.4), 0.4, '#a6e0c4'); };
  /** a lantern of pale stone with a warm light behind its windows */
  const lamp = (x, z, s = 1) => { const y = H(x, z), q = at(mat(x, y - 0.05, z, 0, R(), 0)), c = tone(STONE, 0.92, 1.04); cyl(q(0, 0.12 * s, 0), 0.40 * s, 0.34 * s, 0.26 * s, c, 6, 6, 0.4); cyl(q(0, 0.62 * s, 0), 0.16 * s, 0.13 * s, 0.86 * s, tone('#9fdabc'), 6, 6); cyl(q(0, 1.10 * s, 0), 0.17 * s, 0.35 * s, 0.18 * s, c, 6, 6); cyl(q(0, 1.37 * s, 0), 0.22 * s, 0.22 * s, 0.38 * s, AMBER, 4, 6); for (let i = 0; i < 6; i++) { const a = (i + 0.5) / 6 * TAU; b.box(q(Math.sin(a) * 0.24 * s, 1.37 * s, Math.cos(a) * 0.24 * s, 0, a, 0), 0.07 * s, 0.38 * s, 0.07 * s, c, 6); } cyl(q(0, 1.69 * s, 0), 0.52 * s, 0.13 * s, 0.30 * s, c, 6, 6, 0.6); ball(q(0, 1.90 * s, 0), 0.105 * s, JADE[1], 2, 0); circle(x, z, 0.36 * s, y - 1, y + 1.8 * s); clear(x, z, 0.6 * s); };
  /** steps laid on a slope from z0 (south) up to z1 */
  const steps = (x, z0, z1, w) => { const L = z0 - z1, n = Math.round(L / 0.36), e = w / 2; for (let i = 0; i < n; i++) { const z = z0 - (i + 0.5) / n * L, d = L / n * 0.5, y = Math.max(H(x, z), H(x, z - d), H(x - e * 0.8, z - d * 0.6), H(x + e * 0.8, z - d * 0.6)) + 0.08, m = Math.max(2, Math.round(w / 1.6)); let u = -e; for (let j = 0; j < m; j++) { const l = j === m - 1 ? e - u : w / m * R.range(0.86, 1.14); b.box(mat(x + u + l / 2, y - 0.12, z), l - 0.03, 0.34, L / n + 0.07, tone(STONE, 0.60, 0.74) /* they lie in the full sun: lighter, and the steps and whoever stands on them melt into white */, 6); u += l; } } for (const s of [-1, 1]) { const f = t => { const z = lerp(z0 + 0.3, z1 - 0.3, t); return [x + s * (e + 0.2), H(x, z) + 0.12, z]; }; for (let i = 0; i < 8; i++) b.beam(f(i / 8), f((i + 1) / 8), 0.4, 0.46, tone('#a9dcc2', 0.9, 1.0), 6); } };
  /** flat stones across a ford */
  const ford = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 1.15), nx = -(z1 - z0) / L, nz = (x1 - x0) / L; for (let i = 0; i <= n; i++) for (const s of [-0.62, 0.62]) { const t = i / n, x = X(lerp(x0, x1, t) + nx * s) + (R() - 0.5) * 0.25, z = lerp(z0, z1, t) + nz * s + (R() - 0.5) * 0.25, y = H(x, z); cyl(mat(x, y + 0.02, z, (R() - 0.5) * 0.06, R() * 3, 0), R.range(0.46, 0.6), R.range(0.42, 0.54), 0.2, tone(R() < 0.3 ? '#a9dcc2' : STONE, 0.86, 1.0), 6, 7); } clear(X((x0 + x1) / 2), (z0 + z1) / 2, L / 2); };
  /** a block of raw jade as it comes from the cliff, sawn on some sides */
  const block = (x, z, s, a = R() * 3, y = H(x, z), sit = 0) => { b.box(mat(x, y + s * 0.42 + sit, z, 0, a, 0), s * 1.3, s * 0.86, s, tone(R.pick(['#a8e4c8', '#8fd6b4', '#bdeed6']), 0.9, 1.05), 6); b.box(mat(x, y + s * 0.42 + sit, z, 0, a, 0).multiply(mat(-s * 0.68, 0, 0, 0, 0, 0.08)), s * 0.2, s * 0.8, s * 0.9, tone('#7a9a86'), 1); boxCol(x, z, a, s * 0.72, s * 0.5, y - 1, y + s * 0.85 + sit); clear(x, z, s * 0.9); };
  /** paper lamps on a string */
  const lamps = (A, Z, sag, n) => { const f = t => [lerp(A[0], Z[0], t), lerp(A[1], Z[1], t) - Math.sin(Math.PI * t) * sag, lerp(A[2], Z[2], t)]; for (let i = 0; i < 10; i++) b.beam(f(i / 10), f((i + 1) / 10), 0.035, 0.035, INK, 2); for (let i = 0; i < n; i++) { const [x, y, z] = f((i + 0.5) / n); cyl(mat(x, y - 0.26, z), 0.13, 0.19, 0.16, i % 2 ? '#e8b25a' : '#8fe0b8', 4, 8); cyl(mat(x, y - 0.12, z), 0.19, 0.13, 0.13, i % 2 ? '#e8b25a' : '#8fe0b8', 4, 8); cyl(mat(x, y - 0.04, z), 0.10, 0.10, 0.05, INK, 2, 8); } };
  /** an orb web between two things: threads as thick as a finger, so that they do not break up far away. m: its own x and y lie in the web */
  const web = (m, r, n = 11) => { const j = (i, d) => to(m, Math.cos(i / n * TAU + 0.2) * d * (1 + 0.14 * Math.sin(i * 2.7)), Math.sin(i / n * TAU + 0.2) * d * (1 + 0.14 * Math.sin(i * 2.7)), 0.12 * Math.sin(d / r * 3)); for (let i = 0; i < n; i++) { b.beam(to(m, 0, 0, 0), j(i, r * 1.22), 0.035, 0.035, SILK, 2); for (let q = 1; q < 6; q++) if ((i * 3 + q) % 13) b.beam(j(i, r * q / 5.4), j(i + 1, r * q / 5.4), 0.028, 0.028, SILK, 2); } };
  /** something wrapped in silk, hanging on a thread */
  const sack = (x, y, z, s, l) => { b.beam([x, y, z], [x, y + l, z], 0.03, 0.03, SILK, 2); turn(mat(x, y - s * 1.1, z, 0, R() * 3), [[0, 0], [0.24 * s, 0.12 * s], [0.34 * s, 0.42 * s], [0.28 * s, 0.76 * s], [0.12 * s, 1.0 * s], [0.03, 1.16 * s]], tone(SILK, 0.86, 1), 2, 9); for (let i = 0; i < 3; i++) b.add(new THREE.TorusGeometry((0.33 - i * 0.05) * s, 0.02, 4, 12), mat(x, y - s * (0.66 - i * 0.22), z, Math.PI / 2 + 0.25 * (i - 1), 0, 0), '#ffffff', 2); };

  // ---- the camp of the carvers: a tent, a workshop under a roof, a lion that is only half out of its block
  { tent(cx - 5.4, cz + 2.6, 0.62, '#3f8f78', '#efe6d2'); tent(cx + 1.2, cz + 6.0, 0.05, '#b5523c', '#efe6d2', 2.8, 2.8, 2.2); fire(cx - 0.4, cz + 0.2); log(cx - 2.2, cz + 1.6, 0.8, 1.6, 0.25, 0.2); log(cx + 1.5, cz + 1.5, -0.7, 1.6, 0.25, 0.2);
    const x = cx + 6.6, z = cz + 2.4, y = H(x, z), a = -0.42, q = at(mat(x, y, z, 0, a, 0)); for (const [u, w, h] of [[-1.7, -1.2, 2.9], [1.7, -1.2, 2.9], [-1.7, 1.2, 2.3], [1.7, 1.2, 2.3]]) { b.box(q(u, h / 2, w), 0.16, h, 0.16, WOOD); const p = new V3(u, 0, w).applyMatrix4(mat(x, 0, z, 0, a, 0)); circle(p.x, p.z, 0.14, y - 1, y + h); } for (let i = 0; i < 9; i++) b.box(q(-1.96 + i * 0.49, 2.72, 0, 0.24, 0, 0), 0.46, 0.09, 3.3, i % 2 ? '#3f8f78' : '#e9e2cf', 2); b.box(q(0.1, 0.42, -0.5), 2.4, 0.12, 0.8, WOOD); for (const u of [-0.9, 1.1]) b.box(q(u, 0.2, -0.5), 0.14, 0.42, 0.7, WOOD); boxCol(x + 0.2, z - 0.5, a, 1.2, 0.45, y - 1, y + 0.7);
    for (const [u, c, h] of [[-0.8, JADE[1], 0.26], [-0.3, GOLD, 0.16], [0.2, JADE[3], 0.34], [0.7, JADE[0], 0.2], [1.05, JADE[1], 0.3]]) turn(q(u, 0.48, -0.5), [[0, 0], [h * 0.5, 0.02], [h * 0.34, h * 0.4], [h * 0.52, h * 0.8], [h * 0.2, h * 1.15], [0, h * 1.2]], c, 2, 8); clear(x, z, 2.4); plan(x, z, a, 2.1, 1.6, '#3f8f78');
    lion(cx + 8.0, cz - 2.2, -0.5, 0.86, { rough: true, foot: 0.4 }); block(cx - 7.4, cz - 1.4, 1.1, 0.4); block(cx - 7.0, cz - 0.1 - 2.8, 0.75, 1.1); block(cx + 4.6, cz + 6.2, 0.9, 0.2); crate(cx - 3.0, cz + 5.0, 0.8, 0.3); crate(cx - 2.2, cz + 5.7, 0.6, 0.9); barrel(cx + 3.8, cz + 3.4, false, 0.4); pot(cx - 6.8, cz + 0.2, 1); pot(cx - 7.4, cz + 0.8, 0.8);
    // the merchant's cart, laden
    const mx = cx + 3.4, mz = cz - 4.6; void mx; void mz; const ex = cx - 1.0, ez = cz + 4.0, ey = H(ex, ez); void ex; void ez; void ey;
    const L0 = [cx - 5.6, cz - 4.4], L1 = [cx + 5.6, cz - 5.0], L2 = [cx - 8.6, cz + 2.2]; const post = ([u, w], h = 3.1) => { const yy = H(u, w); b.box(mat(u, yy + h / 2, w), 0.14, h, 0.14, WOOD); circle(u, w, 0.14, yy - 1, yy + h); clear(u, w, 0.4); return [u, yy + h - 0.1, w]; }; const A = post(L0), Z = post(L1), Y = post(L2); void Z; lamps(A, Y, 0.45, 5); }
  lamp(X(-2.4), 33.6); lamp(X(3.6), 33.8);
  gate(X(0.6), 30.2, 0.06, 4.6, 3.7);

  // ---- the great ring of jade: the stream runs through it before it falls
  { const x = X(RING[0]), z = RING[1], y = 4.75, r0 = 2.35, r1 = 4.7, cy = y + 3.5, m = mat(x, cy, z, 0, 0.0), sh = new THREE.Shape(); sh.absarc(0, 0, r1, 0, TAU, false); const ho = new THREE.Path(); ho.absarc(0, 0, r0, 0, TAU, true); sh.holes.push(ho); const g = new THREE.ExtrudeGeometry(sh, { depth: 0.62, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 2, curveSegments: 40 }); b.add(g, m.clone().multiply(mat(0, 0, -0.31)), '#86d8b2', 6);
    for (const s of [-1, 1]) { for (const [r, t] of [[r0 + 0.22, 0.09], [r1 - 0.24, 0.10]]) b.add(new THREE.TorusGeometry(r, t, 5, 48), m.clone().multiply(mat(0, 0, s * 0.44)), r < 3 ? GOLD : '#c4efd8', 2); for (let j = 0; j < 3; j++) { const n = 14 + j * 5, r = r0 + 0.66 + j * 0.56; for (let i = 0; i < n; i++) { const a = (i + j * 0.5) / n * TAU; b.add(new Ico(0.135, 1), m.clone().multiply(mat(Math.cos(a) * r, Math.sin(a) * r, s * 0.42, 0, 0, 0, [1, 1, 0.6])), j % 2 ? '#d2f3e0' : '#b6e8cd', 2); } } }
    for (const s of [-1, 1]) { const px = x + s * 4.3, yy = H(px, z); b.box(mat(px, yy + 0.9, z), 1.7, 2.8, 1.7, tone(STONE), 6, 0.3); b.box(mat(px, yy + 2.36, z), 2.0, 0.24, 2.0, tone('#a9dcc2'), 6); boxCol(px, z, 0, 0.95, 0.95, yy - 1.5, yy + 2.4); clear(px, z, 1.7); } tall(x, z, 0, r1, 0.5, cy + r1); plan(x, z, 0, r1, 0.5, '#8fe8c0'); clear(x, z, 3.4); }
  // pillars at both sides of the fall and round its pool
  pillars(X(-18.6), -8.2, 5.4, 6); pillars(X(-7.4), -8.0, 4.4, 6); pillars(X(-19.4), -2.4, 2.6, 5); pillars(X(-6.8), -2.6, 2.0, 5); pillars(X(-20.8), -14.6, 3.6, 5);

  // ---- up on the edge: the gate at the head of the main ramp, stairs on every ramp
  steps(X(2), -5.4, -13.8, 4.6); steps(X(-47), -1.0, -9.2, 4.2); steps(X(45), 0.2, -7.8, 4.2); steps(X(4), -31.4, -36.8, 7.0);
  gate(X(2), -3.6, 0, 5.2, 4.3); gate(X(-47), 1.2, 0, 4.8, 3.8); gate(X(45), 2.0, 0, 4.8, 3.8);   // at the foot of the stairs: a roof up on the edge would hide whoever fights behind it
  for (const s of [-1, 1]) { lion(X(2 + s * 4.6), -14.0, 0, 0.95, { hand: s }); lamp(X(2 + s * 4.6), -1.6); lamp(X(-47 + s * 4.2), 2.8, 0.95); lamp(X(45 + s * 4.2), 3.6, 0.95); }

  // ---- the court before the gorge: two great lions, and the gate cut into the cliff
  { const x = X(4), z = -49.9, y = H(x, -46); for (const s of [-1, 1]) lion(x + s * 7.6, -44.2, -s * 0.12, 2.3, { hand: -s, foot: 0.7 });
    const q = at(mat(x, y, z, 0, 0, 0)); b.box(q(0, 3.6, -0.6), 6.4, 7.4, 1.0, '#141c22', 2); for (const s of [-1, 1]) { b.box(q(s * 3.7, 3.7, 0), 1.7, 7.8, 1.9, tone('#9fd8ba'), 6); b.box(q(s * 3.7, 0.4, 0.2), 2.2, 1.0, 2.4, tone(STONE), 6, 0.2); for (let i = 0; i < 4; i++) b.add(new THREE.TorusGeometry(0.42, 0.10, 5, 14), q(s * 3.7, 1.9 + i * 1.35, 0.98), i % 2 ? GOLD : '#d2f3e0', 2); boxCol(x + s * 3.7, z, 0, 1.1, 1.2, y - 1, y + 7.5); }
    b.box(q(0, 7.9, 0), 11.0, 1.3, 2.1, tone('#9fd8ba'), 6); b.box(q(0, 7.9, 1.04), 3.6, 0.94, 0.16, '#1f5a4a', 2); for (let i = -2; i <= 2; i++) b.add(new Ico(0.2, 0), q(i * 0.62, 7.9, 1.16), GOLD, 2); eaves(q(0, 8.6, 0.2), 13.4, 3.6, 1.7); boxCol(x, z - 0.8, 0, 3.4, 0.6, y - 1, y + 7);
    // the leaves of the gate stand open; behind them it is dark, and somebody has already spun there
    for (const s of [-1, 1]) { b.box(q(s * 2.4, 3.1, 0.4, 0, s * 1.0, 0), 1.7, 6.2, 0.22, tone('#4f9a80'), 6); for (let i = 0; i < 6; i++) b.add(new Ico(0.13, 0), q(s * 2.3, 0.9 + i * 0.9, 0.62), GOLD, 2); } web(mat(x + 0.6, y + 4.3, z + 0.35, -0.05, 0, 0.3), 2.1, 13); web(mat(x + 5.4, y + 6.2, z + 1.4, -0.2, -0.5, 0.2), 1.3); sack(x - 1.4, y + 4.4, z + 0.5, 0.8, 2.6); sack(x + 1.9, y + 3.2, z + 0.6, 0.62, 3.4); tall(x, z, 0, 5.4, 1, y + 10); plan(x, z, 0, 5.4, 1.2, '#7ad0a8'); clear(x, z + 1, 5);
    for (const s of [-1, 1]) { lamp(x + s * 5.4, -35.6, 1.1); lamp(x + s * 10.4, -36.6, 1.1); } }

  // ---- pillars of green crystal over the whole valley. Never on a path, never before a camp
  const free = (x, z, r, south) => { if (H(x, z) > 9 || H(x, z) < 0.9 || waterAt(x, z) > -9 || inland(x, z) < 1.5 || near0(x - X(0), z, 8.0 + r) || Math.hypot(x - cx, z - cz) < 10.5 + r) return false; for (let a = 0; a < 8; a++) { const u = x + Math.cos(a * 0.785) * (r + 0.7), w = z + Math.sin(a * 0.785) * (r + 0.7); if (sample(world.path, u, w) > 0.12 || Math.abs(H(u, w) - H(x, z)) > 1.3) return false; } if (south && MOBS.some(([, a, c]) => Math.abs(x - X(a)) < 6.5 && z > c && z < c + 12)) return false; return !features.clear.some(c => Math.hypot(c[0] - x, c[1] - z) < c[2] + r); };
  for (const [x, z, h] of [[31, 18, 5.2], [34, 15.5, 3.0], [27, 2, 4.8], [31, 0, 3.2], [-40, 0.4, 4.2], [-20.6, 9.4, 2.6], [-57, 1, 3.6], [55, 16, 4.6], [53, 20, 2.8], [10, 20, 2.6], [-56, -27, 4.6], [-38, -28, 3.0], [-14, -25, 3.6], [15, -14, 4.0], [36, -10, 3.4], [55, -9, 4.8], [38, -30, 3.8], [13, -26, 2.2], [-22, -34, 4.2], [18, -31, 3.4], [54, -46, 4.0], [-24, -47, 3.8], [-9, 24, 2.4], [30, 38, 3.4], [-50, 45, 3.6]]) { const u = X(x); if (free(u, z, h * 0.27 + 0.3, h > 3.1)) pillars(u, z, h, 4 + (h > 3 ? 2 : 0)); }
  for (let i = 0, n = 0; i < 700 && n < 34; i++) { const x = X(R.range(-60, 60)), z = R.range(-47, 46), h = R.range(1.0, 2.5); if (free(x, z, h * 0.3 + 0.3, h > 2)) { pillars(x, z, h, 4); n++; } }
  // more of it grows out of the foot of the cliffs all round, where nobody walks
  for (let i = 0, n = 0; i < 900 && n < 44; i++) { const x = X(R.range(-64, 64)), z = R.range(-50, 40), y = H(x, z); if (y > 9 || y < 1 || waterAt(x, z) > -9) continue; let hi = 0; for (let a = 0; a < 8; a++) hi = Math.max(hi, H(x + Math.cos(a * 0.785) * 1.6, z + Math.sin(a * 0.785) * 1.6) - y); if (hi < 3 || H(x, z - 1.6) < y - 0.6 || sample(world.path, x, z) > 0.05 || near0(x - X(0), z, 7.6) || features.clear.some(c => Math.hypot(c[0] - x, c[1] - z) < c[2] + 0.6)) continue; pillars(x, z, R.range(1.6, 4.2), 5, { glow: n % 2 === 0 }); n++; }

  // ---- the garden of statues in the north-east, and the quarry in the north-west
  for (const [x, z, a, s, o] of [[35, -25, 0.5, 1.05, {}], [56, -26, -0.9, 1.1, {}], [-55.6, -10.6, 0.9, 1.0, {}], [-35.4, -11.6, -0.2, 1.05, { hand: -1 }], [16, -22, -0.3, 0.9, { rough: true, foot: 0.5 }]]) lion(X(x), z, a, s, o);
  for (const [x, z, s] of [[-54, -29.6, 1.5], [-52, -28.4, 1.0], [-55.6, -31.6, 1.1], [-49.4, -45.6, 1.3], [-51.6, -44.4, 0.9], [-29.6, -33.6, 0.9]]) if (Math.hypot(x + 35, z + 41) > 7.6) block(X(x), z, s);
  { const x = X(-53), z = -32.4, y = H(x, z); for (const s of [-1, 1]) { b.beam([x + s * 1.3, y - 0.2, z - 0.7], [x, y + 4.0, z], 0.17, 0.17, WOOD); b.beam([x + s * 1.3, y - 0.2, z + 0.7], [x, y + 4.0, z], 0.17, 0.17, WOOD); circle(x + s * 1.3, z, 0.8, y - 1, y + 2); } b.beam([x, y + 3.9, z], [x, y + 2.2, z], 0.05, 0.05, '#d6cfc3', 2); b.box(mat(x, y + 1.8, z, 0, 0.4), 1.1, 0.8, 0.8, JADE[0], 6); clear(x, z, 2.2); plan(x, z, 0, 1.4, 1, WOOD); }

  // ---- the stream: flat stones where the ways cross it
  ford(-18.4, 5.2, -10.6, 3.6); ford(-43.6, 24, -42.6, 16.2); ford(-28, 20, -28, 13);
  for (const [x, z] of [[-24.4, 19.6], [-34, 21.6], [-22, 15.4], [-48.4, 18.4], [-58, 33], [-50.6, 36]]) if (waterAt(X(x), z) < -9) rock(X(x), z, 0.7, 0.55, 0.6, { col: '#bfe0cc', moss: 0.5 });
  for (const [x, z] of [[-10, 31.6 + 2], [-34, 31.8], [14, 28.6 + 4.2], [31, 32.4], [47.6, 17], [-49.6, 14.6], [-9.2, 8.6], [9.4, 7.6], [38, -14.6], [-37.6, -16], [-6, -26.6], [8, -25], [-46, -30], [48.4, -27.4]]) if (!near0(x, z, 7.2) && waterAt(X(x), z) < -9 && sample(world.path, X(x), z) < 0.35) lamp(X(x), z);

  // ---- the first silk of the gorge: only in the far north
  for (const [x, z, a, r, h] of [[-22, -46.4, 0.1, 1.7, 2.3], [-46, -47, 0.35, 1.9, 2.5], [38.6, -46, -0.2, 1.8, 2.4], [55, -42.6, -0.9, 1.6, 2.2], [-56.4, -40, 1.1, 1.7, 2.3], [21.4, -46.6, 0.3, 1.5, 2.2]]) { const y = H(X(x), z); if (y > 9) continue; const m = mat(X(x), y + h, z, -0.12, a, 0.2), ca = Math.cos(a), sa = -Math.sin(a); web(m, r); for (const s of [-1, 1]) { const px = X(x) + ca * s * r * 1.25, pz = z + sa * s * r * 1.25; if (H(px, pz) < 9 && !features.clear.some(c => Math.hypot(c[0] - px, c[1] - pz) < c[2] + 0.3)) pillars(px, pz, h * 1.75, 3, { w: 0.10, glow: false }); } sack(X(x) + r * 0.5 * ca, y + h - 0.4, z + 0.3, 0.55, 1.4); clear(X(x), z, r + 0.4); }
  // rocks of the dark gorge already lie among the grass
  for (const [x, z, s] of [[-28, -47, 1.5], [36, -34.5, 1.2], [53, -31, 1.3], [-54, -21, 1.3], [20, -36, 1.3], [-12.6, -36.4, 1.2]]) if (!near0(x, z, 7.4) && sample(world.path, X(x), z) < 0.1 && H(X(x), z) < 9) rock(X(x), z, s, s * 0.9, s, { col: '#cfc6f4', moss: 0.2 });
};

export default {
  id: 'jade', name: 'หุบผาหยก', lv: [61, 75], css: '#8fe6b4', note: 'ผาหินหยกกับเสาผลึกเขียว ธารใสไหลผ่าน มีแต่มอนสเตอร์ธรรมดา เหมาะกับการเก็บเลเวล', stone: '#a9d8bc', dust: '#8ba890',
  who: MIDDLE.jade, kinds: middle.jade, realm, theme, grow, ladders: [], scene,
  folk: [
    { x: 3.6, z: 45, h: 0.3, name: 'พ่อค้าเร่', sheet: 'folk', who: 'smith', say: 'ยาฟื้นกับของจำเป็นมีครบ ของที่เก็บได้ก็เอามาขายข้าได้เลย' },
    { x: -4.0, z: 40.6, h: 0.5, name: 'ปู่หินเขียว', sheet: 'folk', who: 'elder', say: 'สิงโตหยกบนหุบผาชั้นบนเป็นฝีมือทวดของข้าเอง ธาตุเงาเจ็บที่สุดสำหรับมัน เห็นมันอ้าปากคำรามให้ถอยออกมาก่อนนะ' },
    { x: 6.4, z: 36.6, h: -0.4, name: 'มรกต ช่างฝึกหัด', sheet: 'folk', who: 'girl', route: [[6.4, 36.6], [2, 35.4], [-5.4, 35.6], [-1, 37]], say: 'กิ้งก่าผลึกหยกแพ้ไฟค่ะ มันพ่นสะเก็ดเป็นแผง เดินเลี่ยงไปข้าง ๆ แล้วค่อยเข้าไปตี' }],
};
