// What came into the bag and what went out of it, and why. Every rule that moves things says so with mark(); whatever changed since the last
// word is written down as one entry, so that nothing is counted twice and nothing is forgotten. Rules only: chat.js puts it into words.
//
// An entry is { why, who, got: { key: n }, lost: { key: n }, gold: coins more (or less, below 0) }. Only a traveller that is watched has a book.
const books = new WeakMap(), page = t => ({ gold: t.gold, bag: { ...t.bag } });
/** from now on this traveller has a book; what it has already is not news */
export const watch = t => { if (t) books.set(t, { was: page(t), out: [] }); return t; };
const put = (o, p, s = 1) => { for (const k in p) if (!(o[k] = (o[k] || 0) + p[k] * s)) delete o[k]; return o; };
/** two entries about the same become one; what came and went again is neither */
export function join2(a, b) { const net = put(put({ ...a.got }, a.lost, -1), b.got); put(net, b.lost, -1); a.got = {}; a.lost = {}; for (const k in net) (net[k] > 0 ? a.got : a.lost)[k] = Math.abs(net[k]); a.gold += b.gold; return a; }
function write(b, e) { const l = b.out.at(-1); if (l && l.why === e.why && l.who === e.who) join2(l, e); else b.out.push(e); if (b.out.length > 40) b.out.shift(); }
/** everything that changed up to here happened for this reason, with this person */
export function mark(t, why = '', who = '') {
  const b = books.get(t); if (!b) return; const { was } = b, got = {}, lost = {}; let any = t.gold !== was.gold; for (const k in t.bag) { const d = t.bag[k] - (was.bag[k] || 0); if (d) { (d > 0 ? got : lost)[k] = Math.abs(d); any = true; } } for (const k in was.bag) if (!(k in t.bag)) { lost[k] = was.bag[k]; any = true; }
  if (!any) return; write(b, { why, who, got, lost, gold: t.gold - was.gold }); b.was = page(t); }
/** something that never went through the bag: sold off the stall, the coins wait in the box */
export const tellOf = (t, e) => { const b = books.get(t); if (b) write(b, { why: '', who: '', got: {}, lost: {}, gold: 0, ...e }); };
/** the entries since the last time */
export function news(t) { const b = books.get(t); if (!b) return []; mark(t); const L = b.out; if (L.length) b.out = []; return L.filter(e => e.gold || Object.keys(e.got).length || Object.keys(e.lost).length); }
/** the server has said what changed and why (E = its own entries): they are written down as they are, and what the bag looks like now is no news any more */
export function rebase(t, E = []) { const b = books.get(t); if (!b) return; for (const e of E) write(b, { why: e.why || '', who: e.who || '', got: { ...e.got }, lost: { ...e.lost }, gold: e.gold || 0 }); b.was = page(t); }
