// A sheet of pictures that carries the list of its own cuts, in a piece of the PNG named 'cuTs' (tools/sheets.py): one file for both, so they are
// never of different age and there are half as many to fetch.
const NAME = 0x63755473;
/** [cut list, picture]; the picture can be drawn onto a canvas, and has a width and a height. o = how to unpack it, see createImageBitmap */
export async function sheet(url, o) {
  const r = await fetch(url); if (!r.ok) throw new Error(url); const b = await r.arrayBuffer(), v = new DataView(b); let m = null;
  for (let p = 8, n; p + 12 <= b.byteLength && !m; p += 12 + n) { n = v.getUint32(p); if (v.getUint32(p + 4) === NAME) m = new Response(new Blob([b.slice(p + 8, p + 8 + n)]).stream().pipeThrough(new DecompressionStream('deflate'))).json(); }
  if (!m) throw new Error(url); const pic = new Blob([b], { type: 'image/png' }); return Promise.all([m, o ? createImageBitmap(pic, o).catch(() => createImageBitmap(pic)) : createImageBitmap(pic)]); }
