/**
 * The escorted cart of an iso escort quest (core/field/escort.ts), drawn by code: no sprite sheet. One canvas per
 * cargo, at twice world resolution (crisp at the iso scene's zoom 2), flat colours with hard edges, facing right (the
 * convoy rolls left to right on screen). The lantern panes are flat warm colour; the scene puts live crisp flame tongues
 * (scenes/CrispTex.ts) at `CART_ART[cargo].flames`, never a soft glow.
 *  - wagon: a supply / refugee wagon, plank bed, canvas tilt on hoops, a lantern on a post at the front
 *  - envoy: the King's envoy's carriage, navy lacquer with gold trim, a crest on the door, lit windows, two lanterns
 *  - relic: an open wagon with iron-bound chests and gem glints, a lantern at the front
 */
export type CartCargo = 'wagon' | 'envoy' | 'relic';
/** canvas size (2x world px), the ground anchor (canvas px) and the lantern flame points (world px from the anchor) */
export const CART_ART: Record<CartCargo, { w: number; h: number; ax: number; ay: number; flames: [number, number][]; gems?: [number, number][] }> = {
  wagon: { w: 144, h: 112, ax: 70, ay: 104, flames: [[28, -28]] },
  envoy: { w: 144, h: 120, ax: 70, ay: 112, flames: [[28, -29], [-22, -29]] },
  relic: { w: 144, h: 104, ax: 70, ay: 99, flames: [[28, -25]], gems: [[-10, -44], [-2, -44], [6, -44]] },
};
export const cartKey = (c: CartCargo) => `iso_cart_${c}`;

type G = CanvasRenderingContext2D;

/** a spoked wheel at (x, y) radius r, iron tyre and a hub */
function wheel(g: G, x: number, y: number, r: number) {
  g.fillStyle = '#16100a'; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#5a4028'; g.beginPath(); g.arc(x, y, r - 3, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#20160c'; g.beginPath(); g.arc(x, y, r - 6, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#6a4c30'; g.lineWidth = 2.5;
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * (r - 4), y + Math.sin(a) * (r - 4)); g.stroke(); }
  g.fillStyle = '#8a8070'; g.beginPath(); g.arc(x, y, 3.5, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#8a8070'; g.lineWidth = 1; g.beginPath(); g.arc(x, y, r - 1, Math.PI * 1.1, Math.PI * 1.5); g.stroke();
}
/** a lantern on a post whose foot is at (x, y): cage and pane (the flame is live) */
function lantern(g: G, x: number, y: number, h: number) {
  g.fillStyle = '#1e150c'; g.fillRect(x - 2, y - h, 4, h);
  g.fillStyle = '#1e150c'; g.fillRect(x - 2, y - h, 10, 3);
  const lx = x + 6, ly = y - h + 3;
  g.fillStyle = '#e8a040'; g.fillRect(lx - 4, ly + 4, 8, 10);
  g.fillStyle = '#ffe0a0'; g.fillRect(lx - 2, ly + 7, 4, 5);
  g.strokeStyle = '#120c06'; g.lineWidth = 2; g.strokeRect(lx - 5, ly + 3, 10, 12);
  g.fillStyle = '#120c06'; g.beginPath(); g.moveTo(lx - 7, ly + 3); g.lineTo(lx + 7, ly + 3); g.lineTo(lx, ly - 2); g.closePath(); g.fill();
}
function planks(g: G, x: number, y: number, w: number, h: number, a: string, b: string) {
  g.fillStyle = a; g.fillRect(x, y, w, h);
  g.strokeStyle = b; g.lineWidth = 1.5;
  for (let yy = y + 6; yy < y + h; yy += 6) { g.beginPath(); g.moveTo(x, yy); g.lineTo(x + w, yy); g.stroke(); }
  g.strokeStyle = '#120c06'; g.lineWidth = 2; g.strokeRect(x, y, w, h);
}

function paintWagon(g: G) {
  // the shaft forward, the bed, the tilt on its hoops, two wheels on the near side (the far pair peeks behind)
  g.fillStyle = '#2a1e12'; g.fillRect(96, 76, 40, 4); g.fillRect(130, 72, 6, 10);
  wheel(g, 44, 86, 15); wheel(g, 104, 86, 15);
  planks(g, 20, 62, 100, 22, '#6a4a2c', '#3a2816');
  g.fillStyle = '#8a6a3a'; g.fillRect(20, 60, 100, 4);
  // the tilt: three hoops of cream canvas with darker folds
  g.fillStyle = '#d8c8a0';
  g.beginPath(); g.moveTo(24, 62); g.lineTo(24, 36); g.quadraticCurveTo(70, 6, 116, 36); g.lineTo(116, 62); g.closePath(); g.fill();
  g.strokeStyle = '#9a8a68'; g.lineWidth = 2;
  for (const x of [48, 70, 92]) { g.beginPath(); g.moveTo(x, 62); g.lineTo(x, 24 + Math.abs(x - 70) * 0.32); g.stroke(); }
  g.strokeStyle = '#2a2014'; g.lineWidth = 2.5;
  g.beginPath(); g.moveTo(24, 62); g.lineTo(24, 36); g.quadraticCurveTo(70, 6, 116, 36); g.lineTo(116, 62); g.stroke();
  // the dark mouth of the tilt at the back, a rope lashing
  g.fillStyle = '#2a2218'; g.beginPath(); g.ellipse(24, 46, 5, 14, 0, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#6a5230'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(30, 54); g.lineTo(110, 54); g.stroke();
  wheel(g, 44, 88, 15); wheel(g, 104, 88, 15);
  lantern(g, 120, 98 - 18, 42);
}

function paintEnvoy(g: G) {
  g.fillStyle = '#2a1e12'; g.fillRect(100, 84, 38, 4);
  wheel(g, 40, 94, 16); wheel(g, 104, 94, 14);
  // the body: navy lacquer, a curved roof, gold trim and mouldings
  g.fillStyle = '#1c2a4a';
  g.beginPath(); g.moveTo(22, 80); g.lineTo(18, 44); g.quadraticCurveTo(70, 24, 122, 44); g.lineTo(118, 80); g.closePath(); g.fill();
  g.strokeStyle = '#0a0e1a'; g.lineWidth = 2.5; g.stroke();
  g.fillStyle = '#26365a'; g.fillRect(24, 48, 92, 6);
  g.strokeStyle = '#c79a3e'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(18, 44); g.quadraticCurveTo(70, 24, 122, 44); g.stroke();
  g.beginPath(); g.moveTo(22, 78); g.lineTo(118, 78); g.stroke();
  // roof rail and a small crown on the peak
  g.fillStyle = '#c79a3e'; g.fillRect(40, 30, 60, 2);
  g.fillRect(64, 20, 12, 6); for (const k of [64, 69, 74]) g.fillRect(k, 15, 2, 6);
  // two lit windows and the door with the crest between
  for (const x of [32, 92]) {
    g.fillStyle = '#e0a050'; g.fillRect(x, 50, 16, 16);
    g.fillStyle = '#ffd890'; g.fillRect(x + 3, 53, 6, 6);
    g.strokeStyle = '#c79a3e'; g.lineWidth = 2; g.strokeRect(x, 50, 16, 16);
    g.strokeStyle = '#0a0e1a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x + 8, 50); g.lineTo(x + 8, 66); g.stroke();
  }
  g.fillStyle = '#14203a'; g.fillRect(56, 48, 28, 30);
  g.strokeStyle = '#c79a3e'; g.lineWidth = 1.5; g.strokeRect(56, 48, 28, 30);
  // the crest: a gold shield with a red cross
  g.fillStyle = '#c79a3e'; g.beginPath(); g.moveTo(63, 54); g.lineTo(77, 54); g.lineTo(77, 63); g.lineTo(70, 70); g.lineTo(63, 63); g.closePath(); g.fill();
  g.fillStyle = '#8a1a2a'; g.fillRect(69, 55, 2, 13); g.fillRect(64, 59, 12, 2);
  wheel(g, 40, 96, 16); wheel(g, 104, 96, 14);
  // lanterns at both front / back corners
  lantern(g, 120, 82, 40);
  lantern(g, 20, 82, 40);
}

function paintRelic(g: G) {
  g.fillStyle = '#2a1e12'; g.fillRect(96, 72, 40, 4); g.fillRect(130, 68, 6, 10);
  wheel(g, 44, 82, 15); wheel(g, 104, 82, 15);
  planks(g, 20, 56, 100, 22, '#5a3e24', '#2e2012');
  g.fillStyle = '#7a5a34'; g.fillRect(20, 54, 100, 4);
  // three iron-bound chests stacked on the bed, gold locks, gems spilling at the lid of the open one
  const chest = (x: number, y: number, w: number, h: number, open = false) => {
    g.fillStyle = '#4a2e18'; g.fillRect(x, y, w, h);
    g.fillStyle = '#6a4424'; g.fillRect(x, y, w, 4);
    g.strokeStyle = '#1a1008'; g.lineWidth = 2; g.strokeRect(x, y, w, h);
    g.fillStyle = '#7a7480'; g.fillRect(x + 4, y, 3, h); g.fillRect(x + w - 7, y, 3, h);
    g.fillStyle = '#c79a3e'; g.fillRect(x + w / 2 - 3, y + h / 2 - 3, 6, 7);
    if (open) {
      g.fillStyle = '#3a2412'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.lineTo(x + w - 4, y - 12); g.lineTo(x + 4, y - 12); g.closePath(); g.fill();
      g.strokeStyle = '#1a1008'; g.stroke();
      for (const [dx, col] of [[6, '#5ad0e8'], [14, '#e05a7a'], [22, '#7ae06a'], [30, '#f0d060']] as const) { g.fillStyle = col; g.fillRect(x + dx, y - 4, 5, 4); }
    }
  };
  chest(26, 32, 40, 24); chest(70, 36, 42, 20); chest(40, 14, 36, 18, true);
  // a tarp half-pulled back over the rear chest
  g.fillStyle = '#5a5444'; g.beginPath(); g.moveTo(22, 56); g.lineTo(22, 34); g.lineTo(44, 28); g.lineTo(50, 56); g.closePath(); g.fill();
  g.strokeStyle = '#2a2618'; g.lineWidth = 2; g.stroke();
  wheel(g, 44, 84, 15); wheel(g, 104, 84, 15);
  lantern(g, 120, 76, 40);
}

/** paint a cargo's cart onto a fresh canvas */
export function paintCart(cargo: CartCargo): HTMLCanvasElement {
  const a = CART_ART[cargo];
  const cv = document.createElement('canvas');
  cv.width = a.w; cv.height = a.h;
  const g = cv.getContext('2d')!;
  // the cart's own dark contact shadow is the scene's (iso_shadow); here only the body
  if (cargo === 'wagon') paintWagon(g);
  else if (cargo === 'envoy') paintEnvoy(g);
  else paintRelic(g);
  return cv;
}
