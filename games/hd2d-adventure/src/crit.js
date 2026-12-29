// Critical hits: pale gold numbers that fall onto a star, golden in its heart and red at the rim. Painted once, point by point, into small sheets and only copied afterwards.
const W = 12, H = 14, RIM = 2, M = RIM + 1, TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const FACE = { // four points thick and hardly any hole inside: fat figures that are read at once
  0: '..########..|.##########.|############|####....####|####....####|####....####|####....####|####....####|####....####|####....####|####....####|############|.##########.|..########..',
  1: '.....####...|...######...|.########...|.########...|.########...|.....####...|.....####...|.....####...|.....####...|.....####...|.....####...|.###########|.###########|.###########',
  2: '..########..|.##########.|############|####....####|........####|.......#####|......#####.|....######..|...######...|..#####.....|.#####......|############|############|############',
  3: '..########..|.##########.|############|####....####|........####|....#######.|....######..|....#######.|........####|........####|####....####|############|.##########.|..########..',
  4: '......#####.|.....######.|....#######.|...########.|..####.####.|.####..####.|####...####.|############|############|############|.......####.|.......####.|.......####.|.......####.',
  5: '############|############|############|####........|####........|##########..|###########.|############|........####|........####|####....####|############|.##########.|..########..',
  6: '...#######..|..#########.|.##########.|#####.......|####........|####.####...|###########.|############|####....####|####....####|####....####|############|.##########.|..########..',
  7: '############|############|############|.......#####|.......####.|......#####.|......####..|.....#####..|.....####...|....#####...|....####....|...#####....|...####.....|...####.....',
  8: '..########..|.##########.|############|####....####|####....####|.##########.|..########..|.##########.|####....####|####....####|####....####|############|.##########.|..########..',
  9: '..########..|.##########.|############|####....####|####....####|####....####|############|.###########|...####.####|........####|.......#####|.##########.|.#########..|..#######...',
  ',': '............|............|............|............|............|............|............|............|............|.####.......|.####.......|.####.......|..###.......|.###........' };
/** the gold from the top down, the lit upper edge, the shaded lower one, and what goes round it: dark, then red */
const GOLD = ['#ffffff', '#fffbe0', '#fff3b0', '#ffe884', '#ffdc5c'], LIT = '#ffffff', SHADE = '#e08a10', EDGE = ['#4a0208', '#c00c18'];
/** how long one stands there after the last blow joined in */
export const LIFE = 0.95;
const sheets = {}, cloth = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
/** one digit, or the comma */
function sign(ch) {
  if (sheets[ch]) return sheets[ch]; const rows = FACE[ch].split('|'), c = cloth(W + M * 2, H + M * 2), g = c.getContext('2d'), at = (x, y) => rows[y - M]?.[x - M] === '#', dot = (x, y, css) => { g.fillStyle = css; g.fillRect(x, y, 1, 1); };
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
    if (at(x, y)) { const v = (y - M) / (H - 1) * (GOLD.length - 1), b = Math.floor(v), f = v - b; dot(x, y, !at(x, y - 1) ? LIT : !at(x, y + 1) ? SHADE : GOLD[Math.min(GOLD.length - 1, b + (f > 0.66 || (f > 0.33 && (x + y) & 1) ? 1 : 0))]); /* two neighbours are mixed like threads */ continue; }
    let d = 9; for (let j = -RIM; j <= RIM; j++) for (let i = -RIM; i <= RIM; i++) if (at(x + i, y + j)) d = Math.min(d, Math.hypot(i, j)); if (d <= RIM + 0.3) dot(x, y, EDGE[d <= 1.5 ? 0 : 1]); }
  return sheets[ch] = { c, w: ch === ',' ? 6 : ch === '1' ? 12 : 13, in: ch === '1' ? 1 : 0, low: ch === ',' ? 2 : 0 /* the comma hangs below the line */ };
}
/** the star behind n signs: a golden heart, and from there outwards orange and then red, clear at the rim. [from this far out, this colour] */
const GLOW = [[0.93, '#5a0008'], [0.8, '#e00a18'], [0.68, '#f02a1a'], [0.56, '#ff5a1c'], [0.43, '#ff8a20'], [0.29, '#ffae2a'], [-1, '#ffd048']];
function star(n) {
  const key = 'star' + n; if (sheets[key]) return sheets[key]; const rx = 17 + n * 7.8, ry = 24, w = Math.ceil(rx * 2 + 4), h = ry * 2 + 4, c = cloth(w, h), g = c.getContext('2d'), P = 12 + (n >> 1) * 2;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (x + 0.5 - w / 2) / rx, dy = (y + 0.5 - h / 2) / ry, a = Math.atan2(dy, dx) / TAU * P + 0.25, side = Math.abs(a - Math.floor(a) - 0.5) * 2, tip = 0.88 + 0.12 * Math.sin(Math.floor(a + 1000) * 12.9 + n), d = Math.hypot(dx, dy) / (tip * (1 - 0.4 * side)); if (d > 1) continue;
    g.fillStyle = GLOW.find(q => d > q[0])[1]; g.fillRect(x, y, 1, 1); }
  return sheets[key] = c;
}
const long = L => L.reduce((n, S) => n + S.w, -1);
/** how much room it needs, in points */
export const room = o => [long([...o.s].map(sign)) + (o.bare ? 6 : 16), o.bare ? 20 : 33];
/** o = { s: what it says, t: age, b: time since the last blow joined in, left: what is left of its life, bare: without a star }; x, y = the middle, q = size of a point, all in points of the canvas.
 *  The number falls onto the picture out of the eye of the player, the star jumps up behind it, and every further blow makes both jump again. */
export function paint(g, o, x, y, q) {
  const t = o.t, L = [...o.s].map(sign), w = long(L), gone = clamp(o.left / 0.18), k = q * (1 + 0.2 * Math.max(0, 1 - o.b / 0.12)), B = star(L.length), u = clamp((t - 0.05) / 0.12), e = (1 + 1.9 * (u - 1) ** 3 + 0.9 * (u - 1) ** 2) * (0.7 + 0.3 * gone), shake = t > 0.09 && t < 0.26 ? Math.round(Math.sin(t * 110) * 1.4) * q : 0;
  g.save(); g.imageSmoothingEnabled = false; g.translate(Math.round(x) + shake, Math.round(y) - (1 - gone) * 9 * q);
  if (u > 0 && !o.bare) { g.globalAlpha = gone; g.save(); g.scale(k * e, k * e); g.drawImage(B, -B.width / 2, -B.height / 2); g.restore(); }
  const z = k * (t < 0.1 ? 2.1 - 1.1 * (t / 0.1) ** 2 : 1); g.scale(z, z); g.globalAlpha = gone * clamp(t / 0.05); let at = -w / 2; for (const S of L) { g.drawImage(S.c, at - S.in - M, -H / 2 - M + S.low); at += S.w; } g.restore();
}
