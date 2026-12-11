/**
 * The PvP backdrop of the iso field (scenes/IsoBattleScene.ts, ลานประลองกลาดิเอเตอร์): a Roman-style colosseum
 * painted by code onto one canvas at screen resolution, in the game's palette (navy stone, gold filigree, crimson).
 * Presentation only.
 *
 *  - tiered stands all round (far rows rising behind the floor, the near rows in shadow) with a crowd suggested by
 *    small figures, lit warmer where the torches stand
 *  - the podium wall round the floor: a stone face with pilasters, two dark gates, team banners hanging from it
 *    (gold on the left where side A stands, crimson on the right where side B stands)
 *  - the floor: packed sand inside the wall; the playable diamond of fine raked sand with a stone kerb, the duel ring
 *    (an oval inscribed in the diamond) and the two teams' start arcs in their colours
 *  - torch posts on the wall top; their live flames are crisp tongues added by the scene (`COLOSSEUM_TORCHES`)
 * No soft glows anywhere: light is flat bands of colour.
 */

/** where things are, in canvas pixels (the scene's world x 2) */
export interface ColGeo {
  /** canvas size */
  W: number; H: number;
  /** floor point -> canvas point */
  P: (x: number, y: number) => [number, number];
  /** floor side in floor units */
  L: number;
  /** a floor circle of radius r: canvas half-width / half-height of its ellipse */
  rx: (r: number) => number; ry: (r: number) => number;
}

/** the podium wall's top ellipse (relative to the floor centre, canvas px) */
const WALL = { rx: 556, ry: 284, h: 34 };
/** torch posts on the wall top, by angle (degrees, 180..360 = the far half) */
const TORCH_ANG = [186, 214, 246, 294, 326, 354];
const BANNER_ANG: [number, 'a' | 'b'][] = [[200, 'a'], [230, 'a'], [262, 'a'], [278, 'b'], [310, 'b'], [340, 'b']];
export const TEAM_COL = { a: '#f0c860', b: '#ff5a6a', aDark: '#8a6526', bDark: '#8a1a2a' };

/** torch flame points (canvas px): the scene puts live crisp flames there */
export function colosseumTorches(geo: ColGeo): [number, number][] {
  const [cx, cy] = geo.P(geo.L / 2, geo.L / 2);
  return TORCH_ANG.map(a => {
    const t = a * Math.PI / 180;
    return [cx + WALL.rx * Math.cos(t), cy - WALL.h + WALL.ry * Math.sin(t) - 30];
  });
}

/** a small seeded generator (the painting is the same every time) */
function rand(seed: number) {
  let h = seed >>> 0;
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; };
}
const ell = (g: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); };

export function paintColosseum(g: CanvasRenderingContext2D, geo: ColGeo) {
  const { W, H, P, L } = geo;
  const rnd = rand(0x51a7);
  const [cx, cy] = P(L / 2, L / 2);

  // ---- night sky over the rim
  const sky = g.createLinearGradient(0, 0, 0, H * 0.5);
  sky.addColorStop(0, '#07060d'); sky.addColorStop(1, '#120c18');
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(220,215,255,${0.25 + rnd() * 0.4})`; g.fillRect(Math.floor(rnd() * W), Math.floor(rnd() * 120), 2, 2); }

  // ---- the stands: rows from the outermost in, each a ring of stone with a lit ledge and a crowd
  const ROWS = 10;
  const row = (i: number) => ({ x: cx, y: cy - WALL.h - 12 - i * 13, rx: WALL.rx + 22 + i * 44, ry: WALL.ry + 14 + i * 31 });
  const torches = colosseumTorches(geo);
  const lit = (x: number, y: number) => { let m = 0; for (const [tx, ty] of torches) m = Math.max(m, 1 - Math.hypot(x - tx, (y - ty) * 1.4) / 230); return Math.max(0, m); };
  const CLOTH = ['#6a2a30', '#2e4060', '#6a5a2a', '#3a5a3a', '#5a3a60', '#7a6a50', '#40303a', '#2a4a4a', '#704030'];
  const SKIN = ['#b08060', '#8a6048', '#c49a78', '#6e4a36'];
  for (let i = ROWS - 1; i >= 0; i--) {
    const r = row(i), inner = i ? row(i - 1) : { x: cx, y: cy - WALL.h, rx: WALL.rx, ry: WALL.ry };
    // the tier's stone, darker higher up; the near half (lower) in deep shadow
    const v = 30 + (i % 2) * 6 - i;
    g.fillStyle = `rgb(${v + 6},${v},${v + 14})`;
    ell(g, r.x, r.y, r.rx, r.ry); g.fill();
    // the seat ledge: a lit line along the tier's inner edge (far half only)
    g.strokeStyle = 'rgba(150,130,110,0.35)'; g.lineWidth = 2;
    g.beginPath(); g.ellipse(inner.x, inner.y - 2, inner.rx + 3, inner.ry + 3, 0, Math.PI, Math.PI * 2); g.stroke();
    // the crowd sitting on this tier
    const n = Math.round((r.rx + r.ry) * 0.21);
    for (let q = 0; q < n; q++) {
      const t = Math.PI + (q + rnd() * 0.6) / n * Math.PI * 2;
      const s = Math.sin(t), c = Math.cos(t);
      const k = 0.35 + rnd() * 0.3;
      const x = r.x + r.rx * c * (1 - k) + inner.rx * c * k + (rnd() - 0.5) * 3, y = r.y + r.ry * s * (1 - k) + inner.ry * s * k;
      if (y < 0 || y > H || x < -10 || x > W + 10) continue;
      const far = s < 0;
      if (!far && rnd() < 0.55) continue;
      const light = far ? 0.45 + 0.55 * lit(x, y) : 0.25;
      g.globalAlpha = Math.min(1, light + 0.15);
      // body and head (a few with an arm up: the crowd cheering)
      g.fillStyle = far ? CLOTH[Math.floor(rnd() * CLOTH.length)] : '#1a1620';
      g.fillRect(Math.round(x - 4), Math.round(y - 7), 8, 8);
      if (far && rnd() < 0.12) g.fillRect(Math.round(x + (rnd() < 0.5 ? -6 : 4)), Math.round(y - 14), 2, 7);
      g.fillStyle = far ? SKIN[Math.floor(rnd() * SKIN.length)] : '#241e28';
      g.beginPath(); g.arc(Math.round(x), Math.round(y - 10), 3.2, 0, Math.PI * 2); g.fill();
      g.globalAlpha = 1;
    }
    // stair aisles: radial dark bands every so often on the far half
    if (i < ROWS - 1) {
      g.strokeStyle = 'rgba(8,6,12,0.55)'; g.lineWidth = 3;
      for (let a = 0; a < 9; a++) {
        const t = Math.PI + (a + 0.5) / 9 * Math.PI;
        g.beginPath(); g.moveTo(r.x + r.rx * Math.cos(t), r.y + r.ry * Math.sin(t)); g.lineTo(inner.x + inner.rx * Math.cos(t), inner.y + inner.ry * Math.sin(t)); g.stroke();
      }
    }
  }
  // an arcade along the top of the stands: dark arches (the outer wall)
  const top = row(ROWS - 1);
  g.fillStyle = '#0c0a12';
  for (let a = 0; a < 30; a++) {
    const t = Math.PI + (a + 0.5) / 30 * Math.PI;
    const x = top.x + top.rx * 0.985 * Math.cos(t), y = top.y + top.ry * 0.985 * Math.sin(t);
    if (y < -40 || y > H) continue;
    g.beginPath(); g.moveTo(x - 9, y + 16); g.lineTo(x - 9, y); g.arc(x, y, 9, Math.PI, 0); g.lineTo(x + 9, y + 16); g.closePath(); g.fill();
  }

  // ---- the podium wall: its face shows on the far half above the floor's rim
  g.fillStyle = '#231d2c';
  ell(g, cx, cy - WALL.h, WALL.rx, WALL.ry); g.fill();
  // the wall's coping, gold-trimmed
  g.strokeStyle = '#3c3248'; g.lineWidth = 5;
  g.beginPath(); g.ellipse(cx, cy - WALL.h, WALL.rx, WALL.ry, 0, Math.PI, Math.PI * 2); g.stroke();
  g.strokeStyle = 'rgba(199,154,62,0.7)'; g.lineWidth = 1.5;
  g.beginPath(); g.ellipse(cx, cy - WALL.h + 3, WALL.rx - 1, WALL.ry - 1, 0, Math.PI, Math.PI * 2); g.stroke();
  // the floor: packed sand inside the wall (it covers the wall's lower half, leaving the far face as a band)
  g.fillStyle = '#4a3d2e';
  ell(g, cx, cy, WALL.rx, WALL.ry); g.fill();
  // pilasters and stone courses on the wall face
  const face = (t: number) => [cx + WALL.rx * Math.cos(t), cy - WALL.h + WALL.ry * Math.sin(t), cy + WALL.ry * Math.sin(t)] as const;
  g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = 1.5;
  for (let a = 0; a <= 48; a++) {
    const t = Math.PI + a / 48 * Math.PI;
    const [x, y0, y1] = face(t);
    g.beginPath(); g.moveTo(x, y0 + 3); g.lineTo(x, y1); g.stroke();
  }
  g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 1;
  for (const f of [0.4, 0.72]) { g.beginPath(); g.ellipse(cx, cy - WALL.h * (1 - f), WALL.rx, WALL.ry, 0, Math.PI, Math.PI * 2); g.stroke(); }
  // two dark gates in the wall, left and right (where the teams came in)
  for (const a of [192, 348]) {
    const t = a * Math.PI / 180;
    const [x, , y1] = face(t);
    g.fillStyle = '#07060b';
    g.beginPath(); g.moveTo(x - 13, y1); g.lineTo(x - 13, y1 - 20); g.arc(x, y1 - 20, 13, Math.PI, 0); g.lineTo(x + 13, y1); g.closePath(); g.fill();
    g.strokeStyle = '#4a4058'; g.lineWidth = 2; g.stroke();
    g.strokeStyle = 'rgba(90,80,100,0.8)'; g.lineWidth = 1.5; // portcullis bars
    for (let b = -9; b <= 9; b += 6) { g.beginPath(); g.moveTo(x + b, y1 - 30); g.lineTo(x + b, y1); g.stroke(); }
  }
  // banners hanging from the coping: gold on side A's half, crimson on side B's
  for (const [a, side] of BANNER_ANG) {
    const t = a * Math.PI / 180;
    const [x, y0] = face(t);
    const col = side === 'a' ? TEAM_COL.a : TEAM_COL.b, dark = side === 'a' ? TEAM_COL.aDark : TEAM_COL.bDark;
    const w = 15, h = 30;
    g.fillStyle = '#1a1420'; g.fillRect(x - w / 2 - 2, y0 - 2, w + 4, 3);
    g.fillStyle = dark;
    g.beginPath(); g.moveTo(x - w / 2, y0); g.lineTo(x + w / 2, y0); g.lineTo(x + w / 2, y0 + h); g.lineTo(x, y0 + h - 6); g.lineTo(x - w / 2, y0 + h); g.closePath(); g.fill();
    g.fillStyle = col;
    g.beginPath(); g.moveTo(x - w / 2 + 2, y0 + 1); g.lineTo(x + w / 2 - 2, y0 + 1); g.lineTo(x + w / 2 - 2, y0 + h - 3); g.lineTo(x, y0 + h - 8); g.lineTo(x - w / 2 + 2, y0 + h - 3); g.closePath(); g.fill();
    // the emblem: a sword (side A) / a lion's mane star (side B), in the dark tone
    g.fillStyle = dark;
    if (side === 'a') { g.fillRect(x - 1, y0 + 5, 2, 13); g.fillRect(x - 4, y0 + 15, 8, 2); }
    else { for (let s = 0; s < 6; s++) { const u = s / 6 * Math.PI * 2; g.fillRect(Math.round(x + Math.cos(u) * 4) - 1, Math.round(y0 + 12 + Math.sin(u) * 4) - 1, 2, 2); } g.fillRect(x - 1, y0 + 11, 2, 2); }
  }
  // torch posts on the coping (flames are live, added by the scene)
  for (const [tx, ty] of torches) {
    const by = ty + 30;
    g.fillStyle = '#16121d'; g.fillRect(tx - 3, by - 26, 6, 28);
    g.fillStyle = '#3a3140'; g.beginPath(); g.moveTo(tx - 9, by - 30); g.lineTo(tx + 9, by - 30); g.lineTo(tx + 5, by - 24); g.lineTo(tx - 5, by - 24); g.closePath(); g.fill();
    g.fillStyle = '#c79a3e'; g.fillRect(tx - 9, by - 31, 18, 2);
  }

  // ---- the floor
  // sand texture over the whole oval: speckles and long rake marks
  g.save();
  ell(g, cx, cy, WALL.rx - 1, WALL.ry - 1); g.clip();
  for (let i = 0; i < 2600; i++) {
    const x = cx + (rnd() - 0.5) * WALL.rx * 2, y = cy + (rnd() - 0.5) * WALL.ry * 2;
    g.fillStyle = rnd() < 0.5 ? 'rgba(120,98,70,0.55)' : 'rgba(40,30,22,0.5)';
    g.fillRect(Math.round(x), Math.round(y), 2, 1);
  }
  g.restore();
  // the playable diamond: fine sand, a little lighter, raked in rings round the middle
  const [lx, ly] = P(0, L), [bx, by2] = P(L, L), [rx2, ry2] = P(L, 0), [tx0, ty0] = P(0, 0);
  const diamond = () => { g.beginPath(); g.moveTo(tx0, ty0); g.lineTo(rx2, ry2); g.lineTo(bx, by2); g.lineTo(lx, ly); g.closePath(); };
  g.fillStyle = '#5c4b37'; diamond(); g.fill();
  g.save(); diamond(); g.clip();
  for (let i = 0; i < 2200; i++) {
    const x = lx + rnd() * (rx2 - lx), y = ty0 + rnd() * (by2 - ty0);
    g.fillStyle = rnd() < 0.5 ? 'rgba(140,116,84,0.5)' : 'rgba(48,36,26,0.45)';
    g.fillRect(Math.round(x), Math.round(y), 2, 1);
  }
  g.strokeStyle = 'rgba(30,22,16,0.22)'; g.lineWidth = 1.5;
  for (let r = 40; r < L * 0.75; r += 26) { ell(g, cx, cy, geo.rx(r), geo.ry(r)); g.stroke(); }
  // the teams' start arcs: a wash of each side's colour on its half of the ring (flat, no glow)
  const half = (col: string, from: number, to: number) => {
    g.fillStyle = col;
    g.beginPath(); g.ellipse(cx, cy, geo.rx(L * 0.5), geo.ry(L * 0.5), 0, from, to); g.ellipse(cx, cy, geo.rx(L * 0.2), geo.ry(L * 0.2), 0, to, from, true); g.closePath(); g.fill();
  };
  half('rgba(240,200,96,0.10)', Math.PI / 2, Math.PI * 1.5);
  half('rgba(255,90,106,0.10)', -Math.PI / 2, Math.PI / 2);
  g.restore();
  // the duel ring: an oval inscribed in the diamond, a stone kerb with a gold inlay, and the centre seal
  g.strokeStyle = '#2c2434'; g.lineWidth = 7;
  ell(g, cx, cy, geo.rx(L / 2) - 3, geo.ry(L / 2) - 2); g.stroke();
  g.strokeStyle = 'rgba(199,154,62,0.55)'; g.lineWidth = 1.5;
  ell(g, cx, cy, geo.rx(L / 2) - 3, geo.ry(L / 2) - 2); g.stroke();
  g.strokeStyle = 'rgba(236,224,200,0.28)'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(cx, cy - geo.ry(L * 0.5) + 6); g.lineTo(cx, cy + geo.ry(L * 0.5) - 6); g.stroke(); // the centre line between the halves
  for (const r of [34, 54]) { g.strokeStyle = r === 34 ? 'rgba(199,154,62,0.45)' : 'rgba(236,224,200,0.25)'; ell(g, cx, cy, geo.rx(r), geo.ry(r)); g.stroke(); }
  // crossed swords in the seal
  g.strokeStyle = 'rgba(199,154,62,0.6)'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(cx - 26, cy - 10); g.lineTo(cx + 26, cy + 10); g.moveTo(cx + 26, cy - 10); g.lineTo(cx - 26, cy + 10); g.stroke();
  // the diamond's stone kerb: blocks along its four edges
  const kerb = (ax: number, ay: number, bx3: number, by3: number) => {
    const n = 18;
    for (let i = 0; i < n; i++) {
      const t0 = i / n, t1 = (i + 1) / n;
      g.strokeStyle = i % 2 ? '#3a3046' : '#463a52'; g.lineWidth = 6;
      g.beginPath(); g.moveTo(ax + (bx3 - ax) * t0, ay + (by3 - ay) * t0); g.lineTo(ax + (bx3 - ax) * t1, ay + (by3 - ay) * t1); g.stroke();
    }
  };
  kerb(tx0, ty0, rx2, ry2); kerb(rx2, ry2, bx, by2); kerb(bx, by2, lx, ly); kerb(lx, ly, tx0, ty0);
  g.strokeStyle = 'rgba(199,154,62,0.35)'; g.lineWidth = 1;
  diamond(); g.stroke();
  // the near rim: the floor's front edge drops into shadow (the near stands below are dark)
  g.strokeStyle = '#120e16'; g.lineWidth = 6;
  g.beginPath(); g.ellipse(cx, cy, WALL.rx, WALL.ry, 0, 0, Math.PI); g.stroke();
}

/**
 * The King's box (งานประลองของราชา, IsoBattleScene `pvp.tourney`): a royal balcony on the far side of the stands,
 * straight behind the duel ring. Painted over a finished `paintColosseum` canvas, flat colours only (no glows):
 *  - a crimson canopy with gold scallops and a crown on its peak, on two gilded posts
 *  - the King on his throne and two guards with halberds under it, the balcony rail in gold
 *  - a long royal drape hanging down the podium wall below the box (crimson, gold border, the crown emblem)
 *  - two tall royal pennants either side
 */
export function paintRoyalBox(g: CanvasRenderingContext2D, geo: ColGeo) {
  const [cx, cy] = geo.P(geo.L / 2, geo.L / 2);
  const x = Math.round(cx), wallTop = Math.round(cy - WALL.h - WALL.ry); // the coping's far point
  const R = '#8a1a2a', RD = '#5a0e1a', GO = '#e0b050', GD = '#8a6526', ST = '#1c1724';
  const rect = (c: string, x0: number, y0: number, w: number, h: number) => { g.fillStyle = c; g.fillRect(Math.round(x0), Math.round(y0), Math.round(w), Math.round(h)); };
  // the box: a stone block cut into the stands above the coping
  const bw = 150, by = wallTop - 64, bh = 64;
  rect('#0d0a12', x - bw / 2 - 6, by - 6, bw + 12, bh + 8);
  rect(ST, x - bw / 2, by, bw, bh);
  // inside: a dark hall with a crimson back cloth
  rect('#2a0c14', x - bw / 2 + 8, by + 4, bw - 16, bh - 18);
  for (let i = 0; i < 9; i++) rect(i % 2 ? '#3a1220' : '#300e1a', x - bw / 2 + 8 + i * ((bw - 16) / 9), by + 4, (bw - 16) / 9, bh - 18);
  // the throne and the King (a crowned figure in purple and gold), two guards
  rect(GD, x - 13, by + 8, 26, 34); rect(GO, x - 13, by + 8, 26, 3); rect('#4a1030', x - 10, by + 12, 20, 26);
  rect('#5a2a7a', x - 8, by + 22, 16, 18); rect(GO, x - 8, by + 30, 16, 2); // robe, belt
  g.fillStyle = '#c49a78'; g.beginPath(); g.arc(x, by + 18, 4.5, 0, Math.PI * 2); g.fill(); // head
  rect(GO, x - 5, by + 10, 10, 3); for (const dx of [-5, -1, 3]) rect(GO, x + dx, by + 7, 2, 3); // crown
  for (const s of [-1, 1]) {
    const gx = x + s * 46;
    rect('#3a4258', gx - 4, by + 18, 8, 22); rect('#c8cede', gx - 3, by + 12, 6, 6); // guard, helm
    rect('#8a8070', gx + s * 7, by + 2, 2, 40); // halberd shaft
    g.fillStyle = '#d8dcea'; g.beginPath(); g.moveTo(gx + s * 7, by + 2); g.lineTo(gx + s * 13, by + 8); g.lineTo(gx + s * 7, by + 12); g.closePath(); g.fill();
  }
  // the balcony rail: gold top, balusters
  rect(GD, x - bw / 2 - 4, by + bh - 16, bw + 8, 14);
  rect(GO, x - bw / 2 - 4, by + bh - 17, bw + 8, 3);
  for (let i = 0; i < 15; i++) rect('#5a4420', x - bw / 2 + 4 + i * 10, by + bh - 13, 3, 10);
  // the canopy: posts, a crimson valance with gold scallops, a peaked roof with a crown on top
  for (const s of [-1, 1]) { rect(GD, x + s * (bw / 2 - 2) - 3, by - 30, 6, bh + 18); rect(GO, x + s * (bw / 2 - 2) - 3, by - 30, 2, bh + 18); }
  g.fillStyle = RD; g.beginPath(); g.moveTo(x - bw / 2 - 12, by - 22); g.lineTo(x, by - 52); g.lineTo(x + bw / 2 + 12, by - 22); g.closePath(); g.fill();
  g.fillStyle = R; g.beginPath(); g.moveTo(x - bw / 2 - 6, by - 24); g.lineTo(x, by - 47); g.lineTo(x + bw / 2 + 6, by - 24); g.closePath(); g.fill();
  rect(R, x - bw / 2 - 12, by - 24, bw + 24, 14);
  rect(GO, x - bw / 2 - 12, by - 25, bw + 24, 2);
  g.fillStyle = GO;
  for (let i = 0; i < 12; i++) { const sx = x - bw / 2 - 12 + (i + 0.5) * ((bw + 24) / 12); g.beginPath(); g.arc(sx, by - 10, (bw + 24) / 24, 0, Math.PI); g.fill(); }
  g.fillStyle = R;
  for (let i = 0; i < 12; i++) { const sx = x - bw / 2 - 12 + (i + 0.5) * ((bw + 24) / 12); g.beginPath(); g.arc(sx, by - 11, (bw + 24) / 24 - 2, 0, Math.PI); g.fill(); }
  // the crown on the peak
  const ky = by - 58;
  rect(GO, x - 12, ky + 6, 24, 6);
  g.fillStyle = GO; g.beginPath(); g.moveTo(x - 12, ky + 6); g.lineTo(x - 12, ky - 4); g.lineTo(x - 6, ky + 2); g.lineTo(x, ky - 8); g.lineTo(x + 6, ky + 2); g.lineTo(x + 12, ky - 4); g.lineTo(x + 12, ky + 6); g.closePath(); g.fill();
  rect('#ff5a6a', x - 2, ky + 7, 4, 4); rect('#7ad0ff', x - 9, ky + 7, 3, 3); rect('#7ad0ff', x + 6, ky + 7, 3, 3);
  // the royal drape down the podium wall under the box: crimson, gold border, the crown emblem, a swallowtail
  const dw = 64, dy = wallTop - 4, dh = WALL.h + 40;
  g.fillStyle = RD; g.beginPath(); g.moveTo(x - dw / 2 - 2, dy); g.lineTo(x + dw / 2 + 2, dy); g.lineTo(x + dw / 2 + 2, dy + dh + 2); g.lineTo(x, dy + dh - 12); g.lineTo(x - dw / 2 - 2, dy + dh + 2); g.closePath(); g.fill();
  g.fillStyle = R; g.beginPath(); g.moveTo(x - dw / 2 + 3, dy); g.lineTo(x + dw / 2 - 3, dy); g.lineTo(x + dw / 2 - 3, dy + dh - 4); g.lineTo(x, dy + dh - 17); g.lineTo(x - dw / 2 + 3, dy + dh - 4); g.closePath(); g.fill();
  rect(GO, x - dw / 2 - 2, dy, dw + 4, 3);
  for (let i = 0; i < 5; i++) rect('rgba(0,0,0,0.18)', x - dw / 2 + 8 + i * 12, dy + 3, 3, dh - 22); // folds
  const ey = dy + 22;
  rect(GO, x - 10, ey + 6, 20, 5);
  g.fillStyle = GO; g.beginPath(); g.moveTo(x - 10, ey + 6); g.lineTo(x - 10, ey - 3); g.lineTo(x - 5, ey + 2); g.lineTo(x, ey - 7); g.lineTo(x + 5, ey + 2); g.lineTo(x + 10, ey - 3); g.lineTo(x + 10, ey + 6); g.closePath(); g.fill();
  // two tall royal pennants either side of the box
  for (const s of [-1, 1]) {
    const px = x + s * (bw / 2 + 40), top = by - 70;
    rect('#2a2230', px - 2, top, 4, wallTop - top + 2);
    rect(GO, px - 3, top - 4, 6, 4);
    g.fillStyle = R; g.beginPath(); g.moveTo(px + 2 * s, top + 4); g.lineTo(px + s * 30, top + 12); g.lineTo(px + 2 * s, top + 20); g.closePath(); g.fill();
    g.fillStyle = GO; g.fillRect(Math.round(px + s * 4) - (s < 0 ? 2 : 0), top + 4, 2, 16);
  }
}
