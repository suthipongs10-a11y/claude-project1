// The land: the river island in the east, and the plain before the city wall in the west. Terraces, ramps,
// river gorge, moat, paths. Everything (mesh, collision, water depth, grass, minimap) reads the same height
// grid, so what you see is what you stand on. The grid is a rectangle: x from X0 to X1, z from Z0 to Z1.
import { clamp, lerp, smooth, noise, fbm, sdPoly, toLine, curve } from './util.js';
import { REALMS } from './realms.js';
export { REALMS };

export const X0 = -170, Z0 = -68, SX = 238, SZ = 136, X1 = X0 + SX, Z1 = Z0 + SZ, CELL = 0.25, NX = SX / CELL + 1, NZ = SZ / CELL + 1;
export const SEA = 0, UPPER = 7.7, SPRING = 13.05;       // the three water levels

// x = east, z = south, metres
const REGION = {
  meadow: { h: 3.9, poly: [[-56, -26], [48, -26], [50, -6], [46, 8], [36, 11], [24, 12], [8, 13.5], [-6, 13], [-16, 14.5], [-30, 13], [-42, 16], [-56, 12]] },
  terrace: { h: 6.3, poly: [[-60, -14], [-34, -13], [-20, -9], [-16.5, -3], [-17.5, 3], [-24, 7], [-36, 6.5], [-60, 8]] },
  high: { h: 8.2, poly: [[-62, -64], [62, -64], [58, -20], [44, -19.5], [30, -21.5], [16, -23.5], [4, -22.5], [-10, -20.5], [-26, -21.5], [-40, -18], [-62, -17]] },
  // the west: a grassy knoll to jump from, and the crag that shelters the city
  knoll: { h: 6.4, poly: [[-150, 12], [-141, 8], [-131, 10], [-127, 17], [-130, 26], [-139, 30], [-149, 26], [-153, 19]] },
  crag: { h: 13, poly: [[-172, -74], [-60, -74], [-68, -57], [-84, -60], [-98, -61], [-122, -61], [-136, -60], [-160, -56]] },
  ridge: { h: 13.5, poly: [[-66, -66], [66, -66], [64, -45], [46, -44], [34, -47], [20, -43], [6, -42], [-8, -44], [-22, -40.5], [-38, -36], [-66, -32]] },
};
const ISLAND = [[-55, -56], [-20, -59], [20, -58], [50, -55], [58, -36], [56, -10], [56, 14], [55, 36], [42, 52], [14, 57], [-16, 56], [-40, 52], [-53, 38], [-57, 10], [-58, -24]];
// the plain and the city: joined to the island by a strip of low land
const MAINLAND = [[-68, -66], [-71, -30], [-70, 0], [-67, 12], [-58, 15.5], [-49, 17], [-45, 30], [-52, 37], [-66, 41], [-84, 48], [-112, 52], [-140, 49], [-154, 40], [-161, 12], [-162, -40], [-158, -66]];
/** the city: gate in the middle of the south wall. x, z = middle of the gate; w = half length of the wall; n = where the side walls end; h = ground */
export const TOWN = { x: -110, z: -28, w: 33, n: -55, h: 2.7, plaza: -42 };
const RAMPS = [
  { r: 'knoll', x: -129, z: 19, dx: 1, dz: 0, half: 1.9, w: 3.4 },
  { r: 'meadow', x: 5, z: 13.5, dx: 0, dz: 1, half: 2.0, w: 3.4 },
  { r: 'meadow', x: -46, z: 14, dx: 0, dz: 1, half: 2.2, w: 3.4 },
  { r: 'terrace', x: -28, z: 6.8, dx: 0, dz: 1, half: 1.7, w: 2.8 },
  { r: 'high', x: 39, z: -20, dx: 0, dz: 1, half: 2.2, w: 4.6 },
  { r: 'ridge', x: 40, z: -45, dx: 0, dz: 1, half: 2.0, w: 5.2 },
];
export const RIVER_HI = curve([[14.5, -39], [15.5, -34], [12.5, -29], [13.5, -25], [13.6, -19]], 6);
export const RIVER_LO = curve([[13.5, -20], [14.5, -12], [18, -4], [20.5, 3], [19.5, 10], [21, 17], [27, 25], [37, 32], [47, 41], [60, 50]], 6);
const POOLS = [{ x: 13.5, z: -18.8, r: 5.7, lo: 1 }, { x: 14.6, z: -38.2, r: 3.7 }, { x: 14.5, z: -49.5, r: 3.6, top: 1 }];

export const PATHS = [
  { w: 1.25, p: curve([[5, 24], [5, 14], [3.5, 7], [0, 2.5], [-5, -3], [-8, -10], [-4.5, -17], [-3.2, -20.4]]) },
  { w: 1.15, p: curve([[-14.5, 6.5], [-7, 6.5], [0, 2.5], [7, -0.5], [12, -3.4], [25, -5.6], [33, -8], [38.6, -14], [39, -20], [38, -27], [30, -31], [24, -33]]) },
  { w: 1.05, p: curve([[-14.5, 6.5], [-22, 11], [-30, 10.5], [-38, 11], [-46, 11], [-46, 20], [-40, 27]]) },
  { w: 1.35, p: curve([[-40, 27], [-28, 24], [-20.5, 20], [-8, 23.5], [5, 24], [14, 26], [18, 33], [12, 43]]) },
  { w: 1.0, p: curve([[-28, 10.5], [-28, 6.8], [-27, 2], [-23, -2.5]]) },
  { w: 1.2, p: curve([[-3.2, -23.6], [-2.5, -27], [1.5, -32], [-2, -37], [-9, -39], [-13.4, -40.4]]) },
  { w: 1.0, p: curve([[1.5, -32], [7, -33.5], [10, -34.5]]) },
  { w: 1.0, p: curve([[-2.5, -27], [-12, -28], [-24, -29], [-36, -26]]) },
  { w: 1.7, p: curve([[-40, 27], [-52, 29], [-64, 28], [-78, 22.5], [-92, 17], [-103, 8.5], [-109, -1], [-110, -12], [-110, -27]]) },
  { w: 1.0, p: curve([[-109, -1], [-117, 8], [-122, 16], [-133, 19], [-140, 20]]) },
  { w: 1.0, p: curve([[-92, 17], [-88, 8], [-85, -2], [-86, -9]]) },
  { w: 1.0, p: curve([[-122, 16], [-120, 27], [-112, 36], [-98, 38], [-84, 33], [-78, 22.5]]) },
  { w: 1.0, p: curve([[38, -27], [40, -36], [40, -45], [38, -52], [26, -51.5], [19, -50]]) },
];
const CLEARINGS = [[-23, -3, 2.6], [0, 2.5, 2.2], [4.6, -10.4, 3.0], [26, -5.6, 1.8], [12, 44, 3], [22, -34, 2]];

/** the land that is loaded: null = the island and its city, otherwise one of REALMS */
let cur = null; export const realm = () => cur;
/** how far you can walk */
export const bounds = { x0: X0, z0: Z0, x1: X1, z1: Z1 };
let wx = NaN, wz = NaN, wu = 0, wv = 0;   // the last spot asked for: half a dozen edges are measured from each one
const warp = (x, z) => { if (x !== wx || z !== wz) { wx = x; wz = z; wu = warpX(x, z); wv = warpZ(x, z); } };
const warpX = (x, z) => x + noise(x * 0.07, z * 0.07) * 2.6 + noise(x * 0.19 + 9, z * 0.19) * 1.05;
const warpZ = (x, z) => z + noise(x * 0.07 + 40, z * 0.07 + 7) * 2.8 + noise(x * 0.19, z * 0.19 + 21) * 1.15;

/** signed distance to the edge of a terrace (negative on top of it) */
export function sdRegion(k, x, z) { warp(x, z); return sdPoly((cur ? cur.by[k] : REGION[k]).poly, wu, wv); }
/** the coast, island and mainland together */
export function sdIsland(x, z) { warp(x, z); const d = sdPoly(ISLAND, wu, wv); return x < -30 ? Math.min(d, sdPoly(MAINLAND, wu, wv)) : d; }
const box = (x, z, hx, hz) => { const a = Math.abs(x) - hx, b = Math.abs(z) - hz; return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0); };
/** the ditch before the wall, sea to sea, with a causeway left standing at the gate */
export function sdMoat(x, z) { if (x > -55) return 99; return Math.max(Math.abs(z - (TOWN.z + 6.6)) - 2.7 + noise(x * 0.45, z * 0.3) * 0.32, 3.1 - Math.abs(x - TOWN.x)); }
/** inside the city wall, or by the fire of a camp: monsters stay out */
export const inTown = (x, z) => cur ? Math.hypot(x - cur.camp.x, z - cur.camp.z) < cur.camp.r : Math.abs(x - TOWN.x) < TOWN.w && z < TOWN.z + 0.9;
/** paving: the square, the streets and the causeway */
function paveAt(x, z) { if (x > -70 || z > -10) return 0; const T = TOWN, e = noise(x * 0.8, z * 0.8) * 0.45, u = x - T.x; const d = Math.min(box(u, z - T.plaza, 12.4, 7.4) - 1.2, box(u, z + 36, 2.5, 21) - 0.4, box(u, z - T.plaza, 27, 1.5) - 0.4, box(Math.abs(u) - 24, z + 42, 1.2, 9.5) - 0.3); return smooth(0.45, -0.35, d + e) * smooth(-13, -17, z + e * 3); }
/** where you are, for the name on the screen and for rules that differ by place */
export const ZONES = [{ id: 'town', name: 'เมืองธารศิลา', note: 'เขตปลอดภัย HP และ SP ฟื้นเร็วขึ้น', css: '#ffd76a', at: inTown }, { id: 'field', name: 'ทุ่งหน้าเมือง', note: 'ตามถนนไปทางเหนือคือประตูเมือง', css: '#c9ec9a', at: x => x < -60 }, { id: 'isle', name: 'แดนผาสายน้ำ', note: 'ถนนฝั่งตะวันตกมุ่งหน้าสู่เมือง', css: '#aee6ff', at: () => true }];
export const zoneAt = (x, z) => (cur ? cur.zones : ZONES).find(q => q.at(x, z));
/** half-width of the step between two levels: small = cliff, large = slope you can walk up */
function edgeW(k, x, z) {
  let w = 0.34;
  for (const r of cur ? cur.ramps : RAMPS) if (r.r === k) {
    const lat = Math.abs((x - r.x) * r.dz - (z - r.z) * r.dx), lon = Math.abs((x - r.x) * r.dx + (z - r.z) * r.dz);
    w = Math.max(w, lerp(0.34, r.w, smooth(r.half + 1.5, r.half, lat) * smooth(12, 9, lon)));
  }
  return w;
}
const beach = (x, z) => smooth(4, 18, z + Math.max(0, x - 30) * 0.35);
const islandW = (x, z) => lerp(0.4, 7.5, beach(x, z));

function sdRiverLo(x, z) {
  const jig = noise(x * 0.42, z * 0.42) * 0.35, o = {}; let d = toLine(RIVER_LO, x, z, o) - (2.9 + smooth(28, 60, o.s) * 1.6) + jig;
  const p = POOLS[0]; const e = Math.hypot(x - p.x, z - p.z) - p.r + jig, k = 2, h = Math.max(k - Math.abs(d - e), 0) / k; return Math.min(d, e) - h * h * k * 0.25;
}
function sdRiverHi(x, z) {
  const jig = noise(x * 0.5 + 5, z * 0.5) * 0.3, d = toLine(RIVER_HI, x, z) - 2.05 + jig, p = POOLS[1], e = Math.hypot(x - p.x, z - p.z) - p.r + jig, k = 1.6, h = Math.max(k - Math.abs(d - e), 0) / k;
  return Math.min(d, e) - h * h * k * 0.25;
}
const sdSpring = (x, z) => { const p = POOLS[2]; return Math.min(Math.hypot(x - p.x, z - p.z) - p.r, toLine([[14.5, -49], [14.6, -40]], x, z) - 1.5) + noise(x * 0.5, z * 0.5) * 0.3; };

const step = (h, to, sd, w) => lerp(h, to, smooth(w, -w, sd));
function homeHeight(x, z) {
  const u = fbm(x * 0.06, z * 0.06, 2);
  let h = 0.95 + u * 0.55 + fbm(x * 0.2, z * 0.2, 2) * 0.12;
  const big = u * 0.5 + fbm(x * 0.17 + 3, z * 0.17, 2) * 0.16;
  const sM = sdRegion('meadow', x, z), sH = sdRegion('high', x, z), sR = sdRegion('ridge', x, z), wH = edgeW('high', x, z), wR = edgeW('ridge', x, z);
  h = step(h, REGION.meadow.h + big, sM, edgeW('meadow', x, z));
  h = step(h, REGION.terrace.h + big * 0.7, sdRegion('terrace', x, z), edgeW('terrace', x, z));
  h = step(h, REGION.high.h + big * 0.9, sH, wH);
  if (sH < 1) { const s = sdRiverHi(x, z); if (s < 2) h = Math.min(h, lerp(h, 6.55 - clamp(-s * 0.25, 0, 0.5), smooth(0.95, -0.95, s) * smooth(0.34, -0.34, sH))); }
  const rTop = REGION.ridge.h + big * 0.9;
  h = step(h, rTop, sR, wR);
  if (sR < 1) { const s = sdSpring(x, z); if (s < 2) h = lerp(h, 12.1, smooth(0.8, -0.8, s) * smooth(0.34, -0.34, sR)); }
  if (x > -5) { // lower river: a gorge through the meadow, gentle banks across the lowland, never under the highland
    const s = sdRiverLo(x, z), wide = lerp(0.34, 1.9, smooth(0.5, 5, sM) ), k = smooth(wide, -wide, s) * smooth(-0.34, 0.34, sH);
    if (k > 0) h = lerp(h, -1.55 - clamp(-s * 0.22, 0, 0.6), k);
  }
  if (x < -44) { // the plain climbs gently towards the city; the city itself is level
    h = lerp(h, lerp(1.35, 2.45, smooth(26, -12, z)) + u * 0.75 + fbm(x * 0.2, z * 0.2, 2) * 0.12, smooth(-58, -74, x));
    h = lerp(h, TOWN.h, smooth(5, 0.5, box(x - TOWN.x, z + 47.4, TOWN.w + 2.5, 22.8)));
    h = step(h, REGION.knoll.h + big * 0.6, sdRegion('knoll', x, z), edgeW('knoll', x, z)); h = step(h, REGION.crag.h + big, sdRegion('crag', x, z), 0.34);
    const s = sdMoat(x, z); if (s < 1) h = lerp(h, -1.6 - clamp(-s * 0.2, 0, 0.4), smooth(0.34, -0.34, s));
  }
  return lerp(-4.6, h, smooth(islandW(x, z), -islandW(x, z), sdIsland(x, z)));
}

// ---- the lands beyond: the same clay, shaped by the tables in realms.js
const sdCut = (c, x, z) => { const jig = noise(x * 0.42, z * 0.42) * 0.35; let d = (c.hw ? toLine(c.line, x, z) - c.hw : 99) + jig; for (const [px, pz, r] of c.pools || []) { const e = Math.hypot(x - px, z - pz) - r + jig, k = 2, h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.min(d, e) - h * h * k * 0.25; } return d; };
const sdStream = (s, x, z) => { const jig = noise(x * 0.5 + 5, z * 0.5) * 0.3, d = toLine(s.line, x, z) - s.hw + jig, [px, pz, r] = s.pool, e = Math.hypot(x - px, z - pz) - r + jig, k = 1.6, h = Math.max(k - Math.abs(d - e), 0) / k; return Math.min(d, e) - h * h * k * 0.25; };
const coastW = (x, z) => 0.4 + 5.5 * smooth(0.05, 0.45, noise(x * 0.03 + 4, z * 0.03 + 9));      // cliffs here, a beach there
function landHeight(D, x, z) {
  warp(x, z); const sc = D.coast ? sdPoly(D.coast, wu, wv) : -99; if (sc > 7) return -4.6;
  const u = fbm(x * 0.06, z * 0.06, 2), big = u * 0.5 + fbm(x * 0.17 + 3, z * 0.17, 2) * 0.16; let h = D.base + u * D.roll + fbm(x * 0.2, z * 0.2, 2) * 0.12 + (D.dunes ? D.dunes(x, z) : 0), hold = 99;
  if (D.out) { const o = Math.max(bounds.x0 - x, x - bounds.x1, bounds.z0 - z, z - bounds.z1); if (o > 0) h = lerp(h, 1.2, smooth(0, 14, o)); }
  for (const r of D.regions) { const q = r.bb; if (wu < q[0] - 6.1 || wv < q[1] - 6.1 || wu > q[2] + 6.1 || wv > q[3] + 6.1) continue; /* far away: s > 6 without counting */ const s = sdPoly(r.poly, wu, wv); if (s > 6) { continue; } h = step(h, r.h + big * (r.flat ? 0.9 * (1 - r.flat) : 0.9) + (D.dunes && !r.flat ? D.dunes(x, z) * 0.35 : 0), s, edgeW(r.k, x, z)); if (!r.down) hold = Math.min(hold, s); else if (s < 0) hold = 99; }
  for (const s of D.streams || []) { const sR = sdPoly(D.by[s.on].poly, wu, wv); if (sR < 1) { const q = sdStream(s, x, z); if (q < 2) h = Math.min(h, lerp(h, s.level - 1.15 - clamp(-q * 0.25, 0, 0.5), smooth(0.95, -0.95, q) * smooth(0.34, -0.34, sR))); } }
  for (const c of D.cuts || []) { const s = sdCut(c, x, z); if (s < 2.5) { const wide = c.hw ? 1.1 : 1.9, k = smooth(wide, -wide, s) * smooth(-0.34, 0.34, hold); let bed = -1.55 - clamp(-s * 0.22, 0, 0.6); for (const [fx, fz, r, up = -0.28] of c.fords || []) bed = lerp(bed, up + u * 0.2, smooth(r + 1.2, r - 1.2, Math.hypot(x - fx, z - fz) + noise(x * 0.6, z * 0.6) * 0.5)); if (k > 0) h = lerp(h, Math.min(h, bed), k); } }
  for (const [ix, iz, r, y] of D.ice || []) h = lerp(h, y, smooth(1.6, -0.6, Math.hypot(x - ix, z - iz) - r + noise(x * 0.25, z * 0.25) * 1.6));
  if (D.coast) { const w = coastW(x, z); h = lerp(-4.6, h, smooth(w, -w, sc)); } return h;
}
/** laid stone in the ruins, or the ice of a frozen lake */
function landPave(D, x, z) { let k = 0; for (const [ix, iz, r] of D.ice || []) k = Math.max(k, smooth(0.5, -0.5, Math.hypot(x - ix, z - iz) - r + noise(x * 0.25, z * 0.25) * 1.6)); warp(x, z); if (D.laid) k = Math.max(k, D.laid(x, z)); for (const r of D.regions) if (r.pave && wu > r.bb[0] - 1 && wv > r.bb[1] - 1 && wu < r.bb[2] + 1 && wv < r.bb[3] + 1) { const s = sdPoly(r.poly, wu, wv); if (s < 1) k = Math.max(k, smooth(-0.9, -2.0, s + noise(x * 0.3, z * 0.3) * 1.5) * smooth(-0.62, -0.34, noise(x * 0.11 + 9, z * 0.11) + noise(x * 0.5, z * 0.5) * 0.25)); } return k; }

export const world = {};
let H = null; const fresh = () => { const n = NX * NZ; Object.assign(world, { height: new Float32Array(n), path: new Float32Array(n), rock: new Float32Array(n), water: new Float32Array(n), pave: new Float32Array(n), mapTex: new Uint8Array(n * 4), flowTex: new Uint8Array(n * 4), falls: [] }); H = world.height; };
for (const id in REALMS) { const D = REALMS[id]; D.by = Object.fromEntries(D.regions.map(r => [r.k, r])); for (const r of D.regions) { const x = r.poly.map(p => p[0]), z = r.poly.map(p => p[1]); r.bb = [Math.min(...x), Math.min(...z), Math.max(...x), Math.max(...z)]; } }
/** everything that reads the land from here on reads this one */
export function useLand(id, w) { cur = REALMS[id] || null; wx = NaN; const b = cur?.bounds || [X0, Z0, X1, Z1]; [bounds.x0, bounds.z0, bounds.x1, bounds.z1] = b; if (w) { Object.assign(world, w); H = world.height; } world.id = cur ? id : 'home'; world.edges = cur ? cur.edges ||= edgesOf(cur) : EDGES; }

export async function buildMap(progress, id = 'home') {
  fresh(); useLand(id); const D = cur, rawHeight = D ? (x, z) => landHeight(D, x, z) : homeHeight, pave0 = D ? (x, z) => landPave(D, x, z) : paveAt, spots = D ? D.clearings : CLEARINGS, reach = D ? [D.bounds[0] - 6, D.bounds[1] - 6, D.bounds[2] + 6, D.bounds[3] + 6] : null;
  const near = (D ? D.paths : PATHS).map(p => ({ ...p, box: p.p.reduce((b, q) => [Math.min(b[0], q[0]), Math.min(b[1], q[1]), Math.max(b[2], q[0]), Math.max(b[3], q[1])], [1e9, 1e9, -1e9, -1e9]) }));
  for (let j = 0; j < NZ; j++) {
    if (j % 32 === 0) await progress(j / NZ);
    for (let i = 0; i < NX; i++) {
      const x = i * CELL + X0, z = j * CELL + Z0, k = j * NX + i; if (D && !D.out && (x < reach[0] || z < reach[1] || x > reach[2] || z > reach[3])) { H[k] = -4.6; continue; } H[k] = rawHeight(x, z);
      let m = 0; const e = noise(x * 0.9, z * 0.9) * 0.30 + noise(x * 0.27, z * 0.27) * 0.42;
      for (const p of near) { const b = p.box; if (x < b[0] - 3 || z < b[1] - 3 || x > b[2] + 3 || z > b[3] + 3) continue; m = Math.max(m, smooth(p.w + 0.75, p.w - 0.65, toLine(p.p, x, z) + e)); }
      for (const c of spots) m = Math.max(m, smooth(c[2] + 0.8, c[2] - 0.8, Math.hypot(x - c[0], z - c[1]) + e * 1.3) * 0.95);
      world.path[k] = Math.max(m, world.pave[k] = pave0(x, z));
    }
  }
  // steepness, ambient occlusion next to walls, sand, flow
  const T = world.mapTex, F = world.flowTex, o = {}, at = (i, j) => H[clamp(j, 0, NZ - 1) * NX + clamp(i, 0, NX - 1)];
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const k = j * NX + i, x = i * CELL + X0, z = j * CELL + Z0, h = H[k];
    const g = Math.hypot(at(i + 1, j) - at(i - 1, j), at(i, j + 1) - at(i, j - 1)) / (2 * CELL);
    world.rock[k] = smooth(0.95, 1.6, g);
    let occ = 0, drop = 0; for (let a = 0; a < 8; a++) for (const r of [3, 6]) { const d = at(i + Math.round(Math.cos(a * 0.785) * r), j + Math.round(Math.sin(a * 0.785) * r)) - h; occ += clamp(d / 2.5); drop = Math.max(drop, -d); }
    T[k * 4] = world.path[k] * 255; T[k * 4 + 1] = (1 - clamp(occ / 7) * 0.62) * 255;
    T[k * 4 + 2] = clamp(smooth(0.75, 0.15, h + noise(x * 0.5, z * 0.5) * 0.25)) * 255; T[k * 4 + 3] = world.pave[k] * 255;
    let lvl = h < SEA ? SEA : -99; if (D) { let fx = 0, fz = 0, foam = 0; for (const s of D.streams || []) if (h > 3 && h < s.level && sdRegion(s.on, x, z) < 0.1 && sdStream(s, x, z) < 0.9) { lvl = s.level; toLine(s.line, x, z, o); fx = o.tx * smooth(4, 0.5, o.d); fz = o.tz * smooth(4, 0.5, o.d); foam = smooth(3, 0, Math.hypot(x - s.line.at(-1)[0], z - s.line.at(-1)[1]) - 8) * 0.4; } if (lvl === SEA && h > -4) for (const c of D.cuts || []) if (c.hw) { toLine(c.line, x, z, o); if (o.d < 8) { const w = smooth(6.5, 1, o.d); fx = o.tx * w; fz = o.tz * w; if (D.streams) foam = smooth(4.8, 0.4, Math.hypot(x - c.pools[0][0], z - c.pools[0][1])); } } world.water[k] = lvl; F[k * 4] = fx * 127 + 128; F[k * 4 + 1] = fz * 127 + 128; F[k * 4 + 2] = clamp(foam) * 255; F[k * 4 + 3] = 255; continue; }
    if (h > 5 && h < UPPER && x > 5 && x < 24 && z < -18 && sdRegion('high', x, z) < 0.1 && sdRiverHi(x, z) < 0.9) lvl = UPPER;
    if (h > 11 && h < SPRING && sdRegion('ridge', x, z) < 0.1 && sdSpring(x, z) < 0.9) lvl = SPRING;
    world.water[k] = lvl;
    let fx = 0, fz = 0, foam = 0;
    if (x < -5) { /* the river is far away: still water */ } else if (sdRegion('high', x, z) > -0.4) {
      toLine(RIVER_LO, x, z, o); const w = smooth(6.5, 1, o.d) * smooth(74, 52, o.s); fx = o.tx * w; fz = o.tz * w;
      foam = smooth(4.8, 0.4, Math.hypot(x - 13.4, z + 20));
    } else { toLine(RIVER_HI, x, z, o); fx = o.tx * smooth(4, 0.5, o.d); fz = o.tz * smooth(4, 0.5, o.d); foam = smooth(4, 0.4, Math.hypot(x - 14.6, z + 41)) + smooth(3, 0, z + 24.6 + 3) * 0.4; }
    F[k * 4] = fx * 127 + 128; F[k * 4 + 1] = fz * 127 + 128; F[k * 4 + 2] = clamp(foam) * 255; F[k * 4 + 3] = 255;
  }
}

/** bilinear ground height */
export function heightAt(x, z) { return sample(H, x, z); }
export function sample(A, x, z) {
  const u = clamp((x - X0) / CELL, 0, NX - 1.001), v = clamp((z - Z0) / CELL, 0, NZ - 1.001), i = u | 0, j = v | 0, fu = u - i, fv = v - j, k = j * NX + i;
  return (A[k] * (1 - fu) + A[k + 1] * fu) * (1 - fv) + (A[k + NX] * (1 - fu) + A[k + NX + 1] * fu) * fv;
}
export function gradAt(x, z, e = 0.3) { return [(heightAt(x + e, z) - heightAt(x - e, z)) / (2 * e), (heightAt(x, z + e) - heightAt(x, z - e)) / (2 * e)]; }
/** water surface above this spot, or -Infinity */
export function waterAt(x, z) {
  if (x < X0 + 1 || x > X1 - 1 || z < Z0 + 1 || z > Z1 - 1) return cur?.out ? -Infinity : SEA;
  const w = world.water[Math.round((z - Z0) / CELL) * NX + Math.round((x - X0) / CELL)]; return w < -50 ? -Infinity : w;
}
export const flowAt = (x, z) => { const i = clamp(Math.round((x - X0) / CELL), 0, NX - 1), j = clamp(Math.round((z - Z0) / CELL), 0, NZ - 1), k = (j * NX + i) * 4, F = world.flowTex; return [(F[k] - 128) / 127, (F[k + 1] - 128) / 127]; };

/** walk from a to b until the sign of f changes; returns the crossing and the outward normal of f */
/** how far inside the shore, for props that must not stand on the edge */
export const inland = (x, z) => { if (!cur) return -sdIsland(x, z); if (!cur.coast) return 99; warp(x, z); return -sdPoly(cur.coast, wu, wv); };
export function crossing(f, a, b) {
  const n = 200, s = Math.sign(f(a[0], a[1])); let t1 = 1;
  for (let i = 1; i <= n; i++) { const t = i / n; if (Math.sign(f(lerp(a[0], b[0], t), lerp(a[1], b[1], t))) !== s) { t1 = t; break; } }
  const x = lerp(a[0], b[0], t1), z = lerp(a[1], b[1], t1), nrm = normalOf(f, x, z, 0.7); return { x, z, nx: nrm[0], nz: nrm[1] };
}
export function normalOf(f, x, z, e = 0.4) { const a = f(x + e, z) - f(x - e, z), b = f(x, z + e) - f(x, z - e), l = Math.hypot(a, b) || 1; return [a / l, b / l]; }

/** iso-line f=0 as evenly spaced, smoothed polylines (marching squares on a half-metre grid) */
export function contour(f, ds = 0.3, cell = 0.5) {
  const M = Math.round(SX / cell), L = Math.round(SZ / cell), W = M + 1, V = new Float32Array(W * (L + 1)), pt = new Map(), adj = new Map();
  for (let j = 0; j <= L; j++) for (let i = 0; i <= M; i++) V[j * W + i] = f(i * cell + X0, j * cell + Z0) || 1e-6;
  const link = (a, b) => { (adj.get(a) || adj.set(a, []).get(a)).push(b); (adj.get(b) || adj.set(b, []).get(b)).push(a); };
  for (let j = 0; j < L; j++) for (let i = 0; i < M; i++) {
    const a = V[j * W + i], b = V[j * W + i + 1], c = V[(j + 1) * W + i + 1], d = V[(j + 1) * W + i], e = [], x = i * cell + X0, z = j * cell + Z0;
    const add = (key, px, pz) => { pt.set(key, [px, pz]); e.push(key); };
    if (a * b < 0) add((j * W + i) * 2, x + cell * a / (a - b), z); if (b * c < 0) add((j * W + i + 1) * 2 + 1, x + cell, z + cell * b / (b - c));
    if (d * c < 0) add(((j + 1) * W + i) * 2, x + cell * d / (d - c), z + cell); if (a * d < 0) add((j * W + i) * 2 + 1, x, z + cell * a / (a - d));
    if (e.length === 2) link(e[0], e[1]); else if (e.length === 4) { link(e[0], e[1]); link(e[2], e[3]); }
  }
  const seen = new Set(), lines = [], walk = (s, first) => { const l = [pt.get(s)]; seen.add(s); let c = first; while (c !== undefined && !seen.has(c)) { seen.add(c); l.push(pt.get(c)); c = adj.get(c).find(n => !seen.has(n)); } return l; };
  for (const [k, n] of adj) if (n.length === 1 && !seen.has(k)) lines.push(walk(k, n[0]));
  for (const [k, n] of adj) if (!seen.has(k)) { const l = walk(k, n[0]); l.push(l[0]); lines.push(l); }
  return lines.filter(l => l.length > 6).map(l => {
    for (let q = 0; q < 2; q++) l = l.map((p, i) => i && i < l.length - 1 ? [(l[i - 1][0] + 2 * p[0] + l[i + 1][0]) / 4, (l[i - 1][1] + 2 * p[1] + l[i + 1][1]) / 4] : p);
    const o = [l[0]]; let need = ds; for (let i = 1; i < l.length; i++) { let a = l[i - 1], L = Math.hypot(l[i][0] - a[0], l[i][1] - a[1]), at = 0; while (L - at >= need) { at += need; const t = at / L; o.push([lerp(a[0], l[i][0], t), lerp(a[1], l[i][1], t)]); need = ds; } need -= L - at; }
    return o;
  });
}
export const EDGES = [
  ...['meadow', 'terrace', 'high', 'ridge'].map(k => ({ f: (x, z) => sdRegion(k, x, z), w: (x, z) => edgeW(k, x, z), name: k })),
  { f: (x, z) => -sdRiverLo(x, z), w: (x, z) => lerp(0.34, 1.9, smooth(0.5, 5, sdRegion('meadow', x, z))), name: 'gorge' },
  { f: sdIsland, w: islandW, name: 'coast' },
  ...['knoll', 'crag'].map(k => ({ f: (x, z) => sdRegion(k, x, z), w: (x, z) => edgeW(k, x, z), name: k })), { f: (x, z) => -sdMoat(x, z), w: () => 0.34, name: 'moat' },
];
function edgesOf(D) { return [...D.regions.map(r => ({ f: r.down ? (x, z) => -sdRegion(r.k, x, z) : (x, z) => sdRegion(r.k, x, z), w: (x, z) => edgeW(r.k, x, z), name: r.k })), ...(D.cuts || []).filter(c => c.hw).map(c => ({ f: (x, z) => -sdCut(c, x, z), w: () => 1.1, name: 'gorge' })), ...(D.coast ? [{ f: (x, z) => { warp(x, z); return sdPoly(D.coast, wu, wv); }, w: coastW, name: 'coast' }] : [])]; }
export const sdGorge = sdRiverLo;
