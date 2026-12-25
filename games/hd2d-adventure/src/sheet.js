// A sheet of pictures that carries the list of its own cuts, in a piece of the PNG named 'cuTs' (tools/sheets.py): one file for both, so they are
// never of different age and there are half as many to fetch.
const NAME = 0x63755473;
/** [cut list, picture]; the picture can be drawn onto a canvas, and has a width and a height */
export async function sheet(url) {
  const r = await fetch(url); if (!r.ok) throw new Error(url); const b = await r.arrayBuffer(), v = new DataView(b); let m = null;
  for (let p = 8, n; p + 12 <= b.byteLength && !m; p += 12 + n) { n = v.getUint32(p); if (v.getUint32(p + 4) === NAME) m = new Response(new Blob([b.slice(p + 8, p + 8 + n)]).stream().pipeThrough(new DecompressionStream('deflate'))).json(); }
  if (!m) throw new Error(url); return Promise.all([m, createImageBitmap(new Blob([b], { type: 'image/png' }))]); }
