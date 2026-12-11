/**
 * The iso escort's backdrops (scenes/IsoBattleScene.ts in quest mode, core/field/escort.ts), painted by code onto one
 * canvas at screen resolution like scenes/colosseum.ts: flat bands of colour in the game's dark gothic palette, no soft
 * glows. Live lantern / torch flames are crisp tongues the scene adds at the points these return.
 *
 *  - road (CONVOY): a forest road at night. Sky with a hard pale moon, layered pine ridges behind the floor, the floor a
 *    mossy clearing with grass tufts and stones, the dirt road (ruts, pebbles) along the convoy's own path
 *    (escort.ts convoyPath), lantern posts along its far side, a signpost where it comes in and a log palisade gate
 *    where it leaves (the exit the cart must reach).
 *  - gate (HOLD): the square before a city gate at night. The city wall across the back with a gatehouse straight behind
 *    the floor (towers, a shut portcullis, crimson and gold banners, torches on the battlements), timber houses on both
 *    flanks, the floor of cobbles round a ring of flagstones where the cart stands.
 * Either can be replaced by a painted file (scenes/isoArt.ts, docs/ISO_QUEST_TH.md).
 */
import type { ColGeo } from './colosseum';

function rand(seed: number) {
  let h = seed >>> 0;
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; };
}
type G = CanvasRenderingContext2D;
const ell = (g: G, x: number, y: number, rx: number, ry: number) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); };

/** the floor's four corners (canvas px) and a path round it */
function diamondOf(geo: ColGeo) {
  const { P, L } = geo;
  const t = P(0, 0), r = P(L, 0), b = P(L, L), l = P(0, L);
  const path = (g: G) => { g.beginPath(); g.moveTo(t[0], t[1]); g.lineTo(r[0], r[1]); g.lineTo(b[0], b[1]); g.lineTo(l[0], l[1]); g.closePath(); };
  return { t, r, b, l, path };
}

/** the floor's slab: the two near faces, stone or earth courses */
function slab(g: G, geo: ColGeo, left: string, right: string, s = 18) {
  const { r, b, l } = diamondOf(geo);
  const face = (ax: number, ay: number, cx: number, cy: number, col: string) => {
    g.fillStyle = col; g.beginPath(); g.moveTo(ax, ay); g.lineTo(cx, cy); g.lineTo(cx, cy + s); g.lineTo(ax, ay + s); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(ax, ay + s / 2); g.lineTo(cx, cy + s / 2); g.stroke();
  };
  face(l[0], l[1], b[0], b[1], left);
  face(b[0], b[1], r[0], r[1], right);
}

/** a pine silhouette standing at (x, y), `h` tall; `lit` = the moonlit edge colour on its right */
function pine(g: G, x: number, y: number, h: number, body: string, lit?: string) {
  const w = h * 0.42, tiers = 4;
  g.fillStyle = '#0a0d0c'; g.fillRect(Math.round(x - h * 0.025), Math.round(y - h * 0.16), Math.max(2, Math.round(h * 0.05)), Math.round(h * 0.16));
  for (let i = 0; i < tiers; i++) {
    const top = y - h + i * h * 0.2, base = top + h * 0.38, ww = w * (0.45 + i * 0.2);
    g.fillStyle = body;
    g.beginPath(); g.moveTo(x, top); g.lineTo(x + ww, base); g.lineTo(x - ww, base); g.closePath(); g.fill();
    if (lit) { g.strokeStyle = lit; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x + 1, top + 2); g.lineTo(x + ww - 2, base - 1); g.stroke(); }
  }
}

/** a lantern on a post: frame only (the flame is live); returns the flame point */
function lanternPost(g: G, x: number, y: number, h = 58): [number, number] {
  g.fillStyle = '#1a1410'; g.fillRect(x - 3, y - h, 6, h);
  g.fillStyle = '#2c2218'; g.fillRect(x - 3, y - h, 2, h);
  g.fillStyle = '#1a1410'; g.fillRect(x - 3, y - h, 16, 3); // the arm
  const lx = x + 11, ly = y - h + 4;
  g.strokeStyle = '#3a2e22'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(lx, ly - 1); g.lineTo(lx, ly + 4); g.stroke();
  // the cage: dark iron round a flat warm pane
  g.fillStyle = '#e8a040'; g.fillRect(lx - 4, ly + 6, 8, 11);
  g.fillStyle = '#ffd890'; g.fillRect(lx - 2, ly + 9, 4, 6);
  g.strokeStyle = '#141008'; g.lineWidth = 2; g.strokeRect(lx - 5, ly + 5, 10, 13);
  g.fillStyle = '#141008'; g.beginPath(); g.moveTo(lx - 7, ly + 5); g.lineTo(lx + 7, ly + 5); g.lineTo(lx, ly); g.closePath(); g.fill();
  return [lx, ly + 15];
}

/** night sky with stars and a hard moon (a flat disc with a darker ring: no halo) */
function sky(g: G, geo: ColGeo, rnd: () => number, top: string, bottom: string, moon?: [number, number, number]) {
  const { W, H } = geo;
  const s = g.createLinearGradient(0, 0, 0, H * 0.6);
  s.addColorStop(0, top); s.addColorStop(1, bottom);
  g.fillStyle = s; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(220,215,255,${0.2 + rnd() * 0.45})`; g.fillRect(Math.floor(rnd() * W), Math.floor(rnd() * 200), 2, 2); }
  if (moon) {
    const [mx, my, mr] = moon;
    g.fillStyle = '#3a3a52'; ell(g, mx, my, mr + 4, mr + 4); g.fill();
    g.fillStyle = '#d8d4c0'; ell(g, mx, my, mr, mr); g.fill();
    g.fillStyle = '#bdb8a2'; for (const [dx, dy, r] of [[-8, -5, 6], [7, 8, 4], [10, -9, 3], [-4, 10, 3]]) { ell(g, mx + dx, my + dy, r, r); g.fill(); }
  }
}

// ------------------------------------------------------------------ the forest road (convoy)
/**
 * The forest road. `road` = the convoy's path in floor units (escort.ts convoyPath). Returns the points (canvas px)
 * where live flames go: the lanterns along the road and on the exit gate.
 */
export function paintEscortRoad(g: G, geo: ColGeo, road: [number, number][]): [number, number][] {
  const { W, H, P } = geo;
  const rnd = rand(0x70ad);
  const flames: [number, number][] = [];
  const d = diamondOf(geo);
  sky(g, geo, rnd, '#06070d', '#0f1418', [1010, 70, 22]);
  // far ridges: two bands of hills, then ranks of pines standing on the far edges of the floor
  const ridge = (y0: number, amp: number, col: string) => {
    g.fillStyle = col; g.beginPath(); g.moveTo(0, H);
    for (let x = 0; x <= W; x += 16) g.lineTo(x, y0 + Math.sin(x / 140 + amp) * amp * 6 + Math.sin(x / 47) * 4);
    g.lineTo(W, H); g.closePath(); g.fill();
  };
  ridge(190, 3, '#0c1216'); ridge(230, 5, '#0a0f12');
  // pines behind the floor: along the two far edges (top-left and top-right), back rank darker
  for (const rank of [0, 1, 2]) {
    for (let i = 0; i <= 26; i++) {
      const t = (i + rnd() * 0.8) / 26;
      const leftEdge = t < 0.5;
      const k = leftEdge ? t * 2 : (t - 0.5) * 2;
      const [ax, ay] = leftEdge ? d.l : d.t, [bx, by] = leftEdge ? d.t : d.r;
      const x = ax + (bx - ax) * k, y = ay + (by - ay) * k - 10 - rank * 22;
      const h = 70 + rnd() * 50 + rank * 12;
      pine(g, x + (rnd() - 0.5) * 20, y, h, rank === 2 ? '#0b1411' : rank === 1 ? '#0e1914' : '#122019', rank === 0 ? 'rgba(130,150,150,0.28)' : undefined);
    }
  }
  // the clearing (the floor): moss and earth, a lighter centre
  d.path(g); g.fillStyle = '#1f2a1f'; g.fill();
  g.save(); d.path(g); g.clip();
  for (let i = 0; i < 1400; i++) {
    const x = d.l[0] + rnd() * (d.r[0] - d.l[0]), y = d.t[1] + rnd() * (d.b[1] - d.t[1]);
    g.fillStyle = rnd() < 0.5 ? 'rgba(70,92,58,0.5)' : 'rgba(14,20,14,0.55)';
    g.fillRect(Math.round(x), Math.round(y), 3, 2);
  }
  // grass tufts (three blades), leaf litter
  for (let i = 0; i < 260; i++) {
    const x = d.l[0] + rnd() * (d.r[0] - d.l[0]), y = d.t[1] + rnd() * (d.b[1] - d.t[1]);
    g.strokeStyle = rnd() < 0.5 ? '#3c5a34' : '#2c4428'; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(x - 3, y); g.lineTo(x - 5, y - 6); g.moveTo(x, y); g.lineTo(x, y - 8); g.moveTo(x + 3, y); g.lineTo(x + 5, y - 6); g.stroke();
  }
  // the road: a band of packed dirt along the convoy's path, carried past both corners off the floor
  const pts = road.map(([x, y]) => P(x, y));
  const first = pts[0], last = pts[pts.length - 1];
  const line = () => { g.beginPath(); g.moveTo(first[0] - 260, first[1]); for (const [x, y] of pts) g.lineTo(x, y); g.lineTo(last[0] + 260, last[1]); };
  g.lineJoin = 'round'; g.lineCap = 'round';
  g.strokeStyle = '#15120e'; g.lineWidth = 66; line(); g.stroke();
  g.strokeStyle = '#3a2f24'; g.lineWidth = 56; line(); g.stroke();
  g.strokeStyle = '#47392b'; g.lineWidth = 34; line(); g.stroke();
  // two wheel ruts
  for (const off of [-10, 10]) {
    g.strokeStyle = 'rgba(22,17,12,0.75)'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(first[0] - 260, first[1] + off); for (const [x, y] of pts) g.lineTo(x, y + off); g.lineTo(last[0] + 260, last[1] + off); g.stroke();
  }
  // pebbles on the road
  for (let i = 0; i < 160; i++) {
    const j = Math.floor(rnd() * (pts.length - 1)), k = rnd();
    const x = pts[j][0] + (pts[j + 1][0] - pts[j][0]) * k, y = pts[j][1] + (pts[j + 1][1] - pts[j][1]) * k + (rnd() - 0.5) * 44;
    g.fillStyle = rnd() < 0.5 ? '#5e5040' : '#231c15'; g.fillRect(Math.round(x), Math.round(y), 3, 2);
  }
  // a few stones and stumps on the clearing (off the road)
  for (let i = 0; i < 16; i++) {
    const x = d.l[0] + 80 + rnd() * (d.r[0] - d.l[0] - 160), y = d.t[1] + 60 + rnd() * (d.b[1] - d.t[1] - 120);
    if (Math.abs(y - first[1]) < 70) continue;
    if (rnd() < 0.5) { g.fillStyle = '#2e2e34'; ell(g, x, y, 9, 5); g.fill(); g.fillStyle = '#44444c'; ell(g, x - 2, y - 2, 6, 3); g.fill(); }
    else { g.fillStyle = '#2a1e14'; g.fillRect(x - 6, y - 7, 12, 8); g.fillStyle = '#5a4430'; ell(g, x, y - 7, 6, 2.5); g.fill(); }
  }
  g.restore();
  // the floor's rim: a root-and-earth kerb, its near faces as banks of earth
  slab(g, geo, '#1a1510', '#120f0b');
  g.strokeStyle = '#2c2a1c'; g.lineWidth = 3; d.path(g); g.stroke();
  // lantern posts along the far side of the road (three), flames live
  for (const t of [0.3, 0.55, 0.8]) {
    const i = Math.round(t * (pts.length - 1));
    const [x, y] = pts[i];
    flames.push(lanternPost(g, x, y - 42));
  }
  // where it comes in: a leaning signpost by the left corner
  {
    const [x, y] = [first[0] - 34, first[1] - 40];
    g.fillStyle = '#21180f'; g.fillRect(x - 2, y - 40, 5, 44);
    g.fillStyle = '#4a3622'; g.beginPath(); g.moveTo(x - 20, y - 38); g.lineTo(x + 14, y - 40); g.lineTo(x + 22, y - 33); g.lineTo(x + 14, y - 27); g.lineTo(x - 20, y - 26); g.closePath(); g.fill();
    g.strokeStyle = '#1a120a'; g.lineWidth = 1.5; g.stroke();
  }
  // where it leaves: a log palisade with a gate over the road (the exit), lanterns on its posts
  {
    const [x, y] = last;
    const gx = x + 70;
    // palisade runs either side of the gate, stakes with pointed tops
    for (let i = -7; i <= 7; i++) {
      if (Math.abs(i) <= 1) continue;
      const sx = gx + i * 13, sy = y - Math.abs(i) * 7 + 22, h = 58 + (i % 2) * 6;
      g.fillStyle = i % 2 ? '#3a2a1a' : '#2f2216';
      g.beginPath(); g.moveTo(sx - 6, sy); g.lineTo(sx - 6, sy - h); g.lineTo(sx, sy - h - 9); g.lineTo(sx + 6, sy - h); g.lineTo(sx + 6, sy); g.closePath(); g.fill();
      g.strokeStyle = '#150f09'; g.lineWidth = 1.5; g.stroke();
    }
    // two gate towers
    for (const s of [-1, 1]) {
      const tx = gx + s * 28, ty = y + 26;
      g.fillStyle = '#2a1e12'; g.fillRect(tx - 10, ty - 100, 20, 100);
      g.fillStyle = '#3e2c1a'; g.fillRect(tx - 10, ty - 100, 6, 100);
      g.strokeStyle = '#140e08'; g.lineWidth = 1.5;
      for (let k = 1; k < 6; k++) { g.beginPath(); g.moveTo(tx - 10, ty - k * 18); g.lineTo(tx + 10, ty - k * 18); g.stroke(); }
      g.fillStyle = '#1d150d'; g.beginPath(); g.moveTo(tx - 15, ty - 100); g.lineTo(tx + 15, ty - 100); g.lineTo(tx, ty - 122); g.closePath(); g.fill();
      flames.push(lanternPost(g, tx + (s < 0 ? -16 : 4), ty - 60, 28));
    }
    // the lintel with a hanging banner (gold on navy: the city's colours) and the open gate (dark)
    g.fillStyle = '#0a0806'; g.fillRect(gx - 18, y - 46, 36, 72);
    g.fillStyle = '#3a2a1a'; g.fillRect(gx - 40, y - 62, 80, 12);
    g.strokeStyle = '#150f09'; g.lineWidth = 1.5; g.strokeRect(gx - 40, y - 62, 80, 12);
    g.fillStyle = '#1c2a4a'; g.beginPath(); g.moveTo(gx - 9, y - 50); g.lineTo(gx + 9, y - 50); g.lineTo(gx + 9, y - 24); g.lineTo(gx, y - 30); g.lineTo(gx - 9, y - 24); g.closePath(); g.fill();
    g.fillStyle = '#c79a3e'; g.fillRect(gx - 1, y - 46, 2, 12); g.fillRect(gx - 5, y - 42, 10, 2);
  }
  // near trees in front of the floor's lower corners (dark, framing the scene)
  for (const [x, y, h] of [[40, 720, 260], [110, 735, 210], [1240, 720, 270], [1170, 740, 220]] as const) pine(g, x, y, h, '#070a09');
  return flames;
}

// ------------------------------------------------------------------ the city gate square (hold)
/** The square before a city gate. Returns the torch points (canvas px) for live flames. */
export function paintCitySquare(g: G, geo: ColGeo): [number, number][] {
  const { W, P, L } = geo;
  const rnd = rand(0x6a7e);
  const flames: [number, number][] = [];
  const d = diamondOf(geo);
  sky(g, geo, rnd, '#07060c', '#120f18', [210, 64, 18]);
  // the city wall across the back: stone courses, crenellations
  const wallTop = 120, wallBot = 300;
  g.fillStyle = '#1d1a26'; g.fillRect(0, wallTop, W, wallBot - wallTop);
  g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = 1.5;
  for (let y = wallTop + 16; y < wallBot; y += 16) {
    g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke();
    for (let x = ((y / 16) % 2) * 22; x < W; x += 44) { g.beginPath(); g.moveTo(x, y - 16); g.lineTo(x, y); g.stroke(); }
  }
  g.fillStyle = '#26222f';
  for (let x = 0; x < W; x += 30) g.fillRect(x, wallTop - 14, 18, 14);
  g.fillStyle = 'rgba(150,140,170,0.18)'; g.fillRect(0, wallTop, W, 3);
  // the gatehouse straight behind the floor's far corner: two towers, an arch with a shut portcullis
  const [cx] = d.t;
  for (const s of [-1, 1]) {
    const tx = cx + s * 120;
    g.fillStyle = '#24202e'; g.fillRect(tx - 46, 50, 92, wallBot - 50);
    g.fillStyle = '#2c2838'; g.fillRect(tx - 46, 50, 14, wallBot - 50);
    g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = 1.5;
    for (let y = 66; y < wallBot; y += 16) { g.beginPath(); g.moveTo(tx - 46, y); g.lineTo(tx + 46, y); g.stroke(); }
    g.fillStyle = '#2e2a3a'; for (let x = tx - 46; x < tx + 46; x += 23) g.fillRect(x, 34, 14, 16);
    // an arrow slit with a warm light inside, and the tower's banner (crimson with a gold crown)
    g.fillStyle = '#d08a3a'; g.fillRect(tx - 2, 78, 4, 18);
    const by = 116;
    g.fillStyle = '#5a1420'; g.beginPath(); g.moveTo(tx - 18, by); g.lineTo(tx + 18, by); g.lineTo(tx + 18, by + 70); g.lineTo(tx, by + 58); g.lineTo(tx - 18, by + 70); g.closePath(); g.fill();
    g.fillStyle = '#8a1a2a'; g.beginPath(); g.moveTo(tx - 15, by + 2); g.lineTo(tx + 15, by + 2); g.lineTo(tx + 15, by + 64); g.lineTo(tx, by + 53); g.lineTo(tx - 15, by + 64); g.closePath(); g.fill();
    g.fillStyle = '#c79a3e'; g.fillRect(tx - 18, by - 2, 36, 3);
    g.fillRect(tx - 8, by + 26, 16, 5); for (const k of [-8, -1, 6]) g.fillRect(tx + k, by + 19, 2, 7);
  }
  // the arch and the portcullis
  g.fillStyle = '#08070c';
  g.beginPath(); g.moveTo(cx - 54, wallBot); g.lineTo(cx - 54, 190); g.arc(cx, 190, 54, Math.PI, 0); g.lineTo(cx + 54, wallBot); g.closePath(); g.fill();
  g.strokeStyle = '#3e3850'; g.lineWidth = 5; g.stroke();
  g.strokeStyle = 'rgba(199,154,62,0.6)'; g.lineWidth = 1.5;
  g.beginPath(); g.arc(cx, 190, 60, Math.PI, 0); g.stroke();
  g.strokeStyle = '#3a3346'; g.lineWidth = 3;
  for (let x = cx - 44; x <= cx + 44; x += 14) { g.beginPath(); g.moveTo(x, 150); g.lineTo(x, wallBot); g.stroke(); }
  for (let y = 170; y < wallBot; y += 22) { g.beginPath(); g.moveTo(cx - 50, y); g.lineTo(cx + 50, y); g.stroke(); }
  // torches on brackets along the wall (flames live)
  for (const x of [120, 330, 950, 1160, cx - 72, cx + 72]) {
    const y = x === cx - 72 || x === cx + 72 ? 200 : 230;
    g.fillStyle = '#16121d'; g.fillRect(x - 2, y - 4, 4, 20);
    g.fillStyle = '#3a3140'; g.beginPath(); g.moveTo(x - 7, y - 6); g.lineTo(x + 7, y - 6); g.lineTo(x + 4, y); g.lineTo(x - 4, y); g.closePath(); g.fill();
    g.fillStyle = '#c79a3e'; g.fillRect(x - 7, y - 7, 14, 2);
    flames.push([x, y - 6]);
  }
  // timber houses on both flanks, in front of the wall (gables, lit windows, dark beams)
  const house = (x: number, base: number, w: number, h: number, wall: string) => {
    g.fillStyle = wall; g.fillRect(x, base - h, w, h);
    g.strokeStyle = '#1a120c'; g.lineWidth = 3;
    g.strokeRect(x, base - h, w, h);
    g.beginPath(); g.moveTo(x, base - h * 0.5); g.lineTo(x + w, base - h * 0.5); g.moveTo(x + w / 2, base - h); g.lineTo(x + w / 2, base); g.stroke();
    g.lineWidth = 2; g.beginPath(); g.moveTo(x, base - h * 0.5); g.lineTo(x + w / 2, base - h); g.moveTo(x + w, base - h * 0.5); g.lineTo(x + w / 2, base - h); g.stroke();
    g.fillStyle = '#2a1c18'; g.beginPath(); g.moveTo(x - 8, base - h); g.lineTo(x + w / 2, base - h - w * 0.45); g.lineTo(x + w + 8, base - h); g.closePath(); g.fill();
    g.strokeStyle = '#120c0a'; g.lineWidth = 2; g.stroke();
    // windows: some lit (flat warm), some dark
    for (const [fx, fy] of [[0.25, 0.3], [0.75, 0.3], [0.25, 0.72], [0.75, 0.72]]) {
      const lit = rnd() < 0.55;
      g.fillStyle = lit ? '#e0a050' : '#0c0a10'; g.fillRect(x + w * fx - 6, base - h * (1 - fy) - 7, 12, 14);
      g.strokeStyle = '#1a120c'; g.lineWidth = 2; g.strokeRect(x + w * fx - 6, base - h * (1 - fy) - 7, 12, 14);
    }
  };
  house(-10, 380, 120, 150, '#4a3a2c'); house(118, 340, 110, 130, '#3e3226'); house(236, 300, 96, 110, '#463628');
  house(W - 110, 380, 120, 150, '#463628'); house(W - 228, 340, 110, 130, '#4a3a2c'); house(W - 332, 300, 96, 110, '#3e3226');
  // the square (the floor): cobbles, warm grey, with a ring of flagstones round the middle where the cart stands
  d.path(g); g.fillStyle = '#34303a'; g.fill();
  g.save(); d.path(g); g.clip();
  const N = 26, T = L / N;
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const jx = (rnd() - 0.5) * T * 0.25, jy = (rnd() - 0.5) * T * 0.25;
    const [x, y] = P(i * T + T / 2 + jx, j * T + T / 2 + jy);
    const v = 52 + Math.floor(rnd() * 22);
    g.fillStyle = `rgb(${v + 4},${v},${v + 8})`;
    ell(g, x, y, geo.rx(T * 0.42), geo.ry(T * 0.42)); g.fill();
    g.fillStyle = 'rgba(255,240,220,0.07)'; ell(g, x - 1, y - 1.5, geo.rx(T * 0.3), geo.ry(T * 0.22)); g.fill();
  }
  const [mx, my] = P(L / 2, L / 2);
  g.fillStyle = '#4a4452'; ell(g, mx, my, geo.rx(78), geo.ry(78)); g.fill();
  g.strokeStyle = '#26222c'; g.lineWidth = 2;
  for (let a = 0; a < 16; a++) { const t = a / 16 * Math.PI * 2; g.beginPath(); g.moveTo(mx + Math.cos(t) * geo.rx(40), my + Math.sin(t) * geo.ry(40)); g.lineTo(mx + Math.cos(t) * geo.rx(78), my + Math.sin(t) * geo.ry(78)); g.stroke(); }
  ell(g, mx, my, geo.rx(40), geo.ry(40)); g.stroke();
  g.strokeStyle = 'rgba(199,154,62,0.5)'; g.lineWidth = 2; ell(g, mx, my, geo.rx(78), geo.ry(78)); g.stroke();
  // a drain channel and scattered straw
  for (let i = 0; i < 90; i++) {
    const x = d.l[0] + rnd() * (d.r[0] - d.l[0]), y = d.t[1] + rnd() * (d.b[1] - d.t[1]);
    g.strokeStyle = 'rgba(190,160,90,0.55)'; g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + 5 + rnd() * 4, y + (rnd() - 0.5) * 3); g.stroke();
  }
  g.restore();
  slab(g, geo, '#24202c', '#1a1720');
  g.strokeStyle = '#4a4058'; g.lineWidth = 3; d.path(g); g.stroke();
  g.strokeStyle = 'rgba(199,154,62,0.35)'; g.lineWidth = 1; d.path(g); g.stroke();
  // braziers at the floor's left and right corners (like the trial hall's)
  for (const [px, py] of [[d.l[0] - 12, d.l[1]], [d.r[0] + 12, d.r[1]]]) {
    g.fillStyle = '#211c2b'; g.fillRect(px - 18, py - 88, 36, 88);
    g.fillStyle = '#2d2739'; g.fillRect(px - 18, py - 88, 36, 8);
    g.fillStyle = '#3a3140'; g.beginPath(); g.moveTo(px - 30, py - 100); g.lineTo(px + 30, py - 100); g.lineTo(px + 18, py - 84); g.lineTo(px - 18, py - 84); g.closePath(); g.fill();
    g.fillStyle = '#c79a3e'; g.fillRect(px - 30, py - 102, 60, 4);
    flames.push([px, py - 98]);
  }
  return flames;
}

// ------------------------------------------------------------------ marks over a painted backdrop
export type FloorMarks = 'trial' | 'pvp' | 'road' | 'gate' | 'brawl';
/**
 * The game's own floor marks, painted on a transparent canvas laid over a painted backdrop (scenes/isoArt.ts): the
 * diamond's kerb everywhere (where units may stand), and per kind the trial's seal rings, the duel ring with the two
 * teams' start arcs and centre line (PvP), the convoy's dirt road along its path (road), the ring the cart stands in
 * (gate), the brawl's great ring with each team's start in its colour (`teams`: floor angle round the middle, colour).
 * Flat strokes, no glows.
 */
export function paintFloorMarks(g: G, geo: ColGeo, kind: FloorMarks, road?: [number, number][], teams?: { a: number; col: string }[]) {
  const { P, L } = geo;
  const d = diamondOf(geo);
  const [cx, cy] = P(L / 2, L / 2);
  if (kind === 'road' && road) {
    const pts = road.map(([x, y]) => P(x, y));
    const line = () => { g.beginPath(); g.moveTo(pts[0][0] - 40, pts[0][1]); for (const [x, y] of pts) g.lineTo(x, y); g.lineTo(pts[pts.length - 1][0] + 40, pts[pts.length - 1][1]); };
    g.save(); d.path(g); g.clip();
    g.lineJoin = 'round'; g.lineCap = 'round';
    g.strokeStyle = 'rgba(20,14,8,0.45)'; g.lineWidth = 62; line(); g.stroke();
    g.strokeStyle = 'rgba(92,70,46,0.55)'; g.lineWidth = 50; line(); g.stroke();
    g.strokeStyle = 'rgba(120,94,62,0.35)'; g.lineWidth = 28; line(); g.stroke();
    for (const off of [-10, 10]) {
      g.strokeStyle = 'rgba(24,18,12,0.6)'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(pts[0][0] - 40, pts[0][1] + off); for (const [x, y] of pts) g.lineTo(x, y + off); g.lineTo(pts[pts.length - 1][0] + 40, pts[pts.length - 1][1] + off); g.stroke();
    }
    g.restore();
  }
  if (kind === 'pvp') {
    // the duel ring, the teams' start arcs (gold left, crimson right) and the centre line
    const half = (col: string, from: number, to: number) => {
      g.fillStyle = col;
      g.beginPath(); g.ellipse(cx, cy, geo.rx(L * 0.5), geo.ry(L * 0.5), 0, from, to); g.ellipse(cx, cy, geo.rx(L * 0.2), geo.ry(L * 0.2), 0, to, from, true); g.closePath(); g.fill();
    };
    half('rgba(240,200,96,0.10)', Math.PI / 2, Math.PI * 1.5);
    half('rgba(255,90,106,0.10)', -Math.PI / 2, Math.PI / 2);
    g.strokeStyle = 'rgba(20,14,20,0.55)'; g.lineWidth = 6;
    ell(g, cx, cy, geo.rx(L / 2) - 3, geo.ry(L / 2) - 2); g.stroke();
    g.strokeStyle = 'rgba(199,154,62,0.6)'; g.lineWidth = 1.5;
    ell(g, cx, cy, geo.rx(L / 2) - 3, geo.ry(L / 2) - 2); g.stroke();
    g.strokeStyle = 'rgba(236,224,200,0.25)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(cx, cy - geo.ry(L * 0.5) + 6); g.lineTo(cx, cy + geo.ry(L * 0.5) - 6); g.stroke();
    for (const r of [34, 54]) { g.strokeStyle = r === 34 ? 'rgba(199,154,62,0.45)' : 'rgba(236,224,200,0.22)'; ell(g, cx, cy, geo.rx(r), geo.ry(r)); g.stroke(); }
  }
  if (kind === 'brawl') {
    // the great ring the fight is held in, a start band per team in its colour, the seal in the middle
    const at = (r: number, a: number) => P(L / 2 + Math.cos(a) * r, L / 2 + Math.sin(a) * r);
    const n = teams?.length ?? 0;
    for (const t of teams ?? []) {
      const w = Math.PI / n * 0.62;
      g.fillStyle = t.col; g.globalAlpha = 0.13;
      g.beginPath();
      for (let i = 0; i <= 12; i++) { const [x, y] = at(232, t.a - w + 2 * w * i / 12); if (i) g.lineTo(x, y); else g.moveTo(x, y); }
      for (let i = 12; i >= 0; i--) { const [x, y] = at(128, t.a - w + 2 * w * i / 12); g.lineTo(x, y); }
      g.closePath(); g.fill();
      g.globalAlpha = 0.7; g.strokeStyle = t.col; g.lineWidth = 2;
      g.beginPath();
      for (let i = 0; i <= 12; i++) { const [x, y] = at(236, t.a - w + 2 * w * i / 12); if (i) g.lineTo(x, y); else g.moveTo(x, y); }
      g.stroke();
      g.globalAlpha = 1;
    }
    g.strokeStyle = 'rgba(20,14,20,0.55)'; g.lineWidth = 6;
    ell(g, cx, cy, geo.rx(250), geo.ry(250)); g.stroke();
    g.strokeStyle = 'rgba(199,154,62,0.6)'; g.lineWidth = 1.5;
    ell(g, cx, cy, geo.rx(250), geo.ry(250)); g.stroke();
    for (const r of [34, 80]) { g.strokeStyle = r === 34 ? 'rgba(199,154,62,0.45)' : 'rgba(236,224,200,0.18)'; g.lineWidth = 2; ell(g, cx, cy, geo.rx(r), geo.ry(r)); g.stroke(); }
  }
  if (kind === 'trial') {
    g.strokeStyle = 'rgba(199,154,62,0.22)'; g.lineWidth = 2;
    for (const r of [70, 110]) { ell(g, cx, cy, geo.rx(r), geo.ry(r)); g.stroke(); }
  }
  if (kind === 'gate') {
    g.strokeStyle = 'rgba(20,16,24,0.5)'; g.lineWidth = 5; ell(g, cx, cy, geo.rx(78), geo.ry(78)); g.stroke();
    g.strokeStyle = 'rgba(199,154,62,0.55)'; g.lineWidth = 2; ell(g, cx, cy, geo.rx(78), geo.ry(78)); g.stroke();
  }
  // the kerb: a dark band with a thin gold inlay along the diamond's edge (where the floor ends)
  g.strokeStyle = 'rgba(16,12,20,0.6)'; g.lineWidth = 5; d.path(g); g.stroke();
  g.strokeStyle = 'rgba(199,154,62,0.45)'; g.lineWidth = 1.25; d.path(g); g.stroke();
}
