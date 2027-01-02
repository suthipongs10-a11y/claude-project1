// The dress of a professional traveller (welcome.js says who gets it). It is no new drawing: the sheets of the ordinary traveller, of the hat of straw and of
// the knuckles are taken, and their colours are changed when somebody wears it for the first time. The same colours are in the pictures of the bag (tools/bake_pro.py).
import { AWAKE } from './awake.js';   // the hats of the great bosses after the divine fire are painted in the same way

const hexa = s => s.split(' ').map(v => parseInt(v, 16)), line = (c, f) => (c >> 16) * f + 10 << 16 | (c >> 8 & 255) * f + 6 << 8 | (c & 255) * f + 16;
/** lightest first; the line round a shape is mixed from its darkest shade, as the baker does it */
const RAMPS = {
  /* the cloth: a tunic of deep teal, a scarf and hems of gold, trousers like the night */
  s: [['fffae6 f4e4c0 dcc094 b08c68 7a5a4c', 'c9fff0 7fe3d2 3fb5ad 26818a 1d4f66'], ['ffd49a faa45a e4743a b4472a 7a2a1c', 'fff6c4 ffe07a f2b63c c07c22 744312'], ['aebcd6 7c90b4 546690 38446c 23284a', '9d9cc4 6c6a9c 494877 332f58 211d3c']],
  /* shoes, belt and bag: red leather with a light edge */
  b: [['d69e67 ad6f45 a87048 824c33 7c4a34 57302a 522e2a', 'ffd9a0 d9694a c95a40 9c3636 8f3034 641f2c 5c1c2a']],
  hat: [['fff6c4 f8da80 dcb050 a87a34 6e4a24', 'b8fff0 5fd0c4 2f9ea2 1f6f80 174460'], ['ffba8e f27c56 d0443c 96242c 5c1420', 'fffbd8 ffe486 f5bb40 bd7a22 6f3f12']],
  arm: [['ffffff c8d6e0 8d9fb6 57647f', 'ffffff ffeb9c eeb544 a8671f'], ['cc9864 a06a40 76462f', '7fe3d2 3fa9a6 23707e']] };
/** what stands behind the @ in the name of a sheet -> which colour becomes which */
const MAPS = new Map(), mapOf = kind => { let m = MAPS.get(kind); if (!m) { m = new Map(); if (AWAKE[kind]) for (const [a, b] of AWAKE[kind]) { const A = hexa(a), B = hexa(b); A.forEach((v, i) => m.set(v, B[i])); for (const f of [0.5, 0.8]) m.set(line(A[0], f), line(B[0], f)); } else for (const k of kind === 'hat' || kind === 'arm' ? [kind] : kind) for (const [a, b] of RAMPS[k]) { const A = hexa(a), B = hexa(b); A.forEach((v, i) => m.set(v, B[i])); for (const f of [0.5, 0.8]) m.set(line(A.at(-1), f), line(B.at(-1), f)); } MAPS.set(kind, m); } return m; };
/** the picture i once more in these colours */
export function painted(i, kind) { const M = mapOf(kind), c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0); const d = g.getImageData(0, 0, c.width, c.height), p = d.data; for (let k = 0; k < p.length; k += 4) { if (!p[k + 3]) continue; const v = M.get(p[k] << 16 | p[k + 1] << 8 | p[k + 2]); if (v !== undefined) { p[k] = v >> 16; p[k + 1] = v >> 8 & 255; p[k + 2] = v & 255; } } g.putImageData(d, 0, 0); return c; }
