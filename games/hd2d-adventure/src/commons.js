// The line between the pages when the game has no server of its own. As an artifact it has a room instead, shared by everybody who has the
// game open at this moment, and this speaks the same words as online.js: whoever holds one of the two need not know which.
//
// All of it goes through the one small object (4 KB at most) that a page keeps about itself and that all the others see: `me` what the page
// patches, `mv` where it stands, ten times a second, and `po` the last things it said, each with a number that counts up and each only for a few
// seconds. So nothing is lost when two of them fall into the same moment, and nothing is heard twice. The trades (net.js) write in the same object.
// What is meant for one page alone is seen by the others' pages, too: they only do not show it. On the game's own server it is really private.
import { later, every, drop } from './clock.js';
const LIFE = 4500 /* ms a word stays */, BYTES = 1700, WORDS = 14, FAR = 70, EAR = 40, LAND = /^[a-z0-9_-]{1,24}$/, ACT = /^[A-Za-z0-9_-]{1,16}$/, NEWS = /^[a-z]{1,8}$/, THING = /^[A-Za-z0-9_.+~-]{1,60}$/, size = s => new TextEncoder().encode(s).length;

/** the words of a stranger on one line: nothing that cannot be seen, turns the line around or piles up marks; at most n characters */
export const plain = (s, n = 160) => typeof s !== 'string' ? '' : [...s.slice(0, 2000).normalize('NFC').replace(/[\s\u2028\u2029]+/gu, ' ').replace(/[\p{Cc}\p{Co}\p{Cn}\p{Cs}\u2800]|(?![\u200d\ufe0f])[\p{Cf}\p{DI}]/gu, '').replace(/(\p{M}{4})\p{M}+/gu, '$1').trim()].slice(0, n).join('').trim();

export class Commons {
  constructor() { Object.assign(this, { room: null, state: 'wait', up: false, peer: null, by: null, n: 1, people: new Map(), near: new Map(), subs: new Map(), last: new Map(), loud: new Map(), box: [], no: 0, land: null, m: null, sent: '', moveAt: 0, says: 3, saysT: 0, began: false }); }
  on(kind, fn) { let S = this.subs.get(kind); if (!S) this.subs.set(kind, S = new Set()); S.add(fn); return () => S.delete(fn); }
  tell(kind, d) { for (const fn of [...this.subs.get(kind) || []]) try { fn(d); } catch (e) { setTimeout(() => { throw e; }); } }
  now() { return Date.now(); }
  /** asks for the room, once. It may take a minute until the answer is no; `state` says 'none' then */
  async start() {
    if (this.began) return; this.began = true; let r = null; try { r = await window.claude?.use?.('room'); } catch { /* the same as no */ } if (!r) { this.state = 'none'; this.tell('close', {}); return; } this.room = r;
    r.onPeers(({ peers }) => this.look(peers), () => { this.state = 'none'; this.up = false; this.room = null; drop(this.timer); const L = [...this.people.keys()]; this.people.clear(); this.near.clear(); if (L.length) this.tell('peers', { joined: [], left: L, updated: [] }); this.tell('close', {}); }); if (this.room) this.timer = every(() => this.beat(), 250); }
  beat() { const up = !!this.room.connected(); if (up !== this.up) { this.up = up; this.state = up ? 'on' : 'wait'; this.tell(up ? 'open' : 'close', { peer: this.peer, n: this.n }); } const t = Date.now(), old = this.box.length; this.box = this.box.filter(q => t - q.at < LIFE); if (this.box.length !== old) this.post(); this.around(); }

  // ---- hearing
  look(peers) {
    const c = { joined: [], left: [], updated: [] }, here = new Set(), heard = []; for (const p of peers) { if (p.sameTab) { this.peer = p.peer; this.by = p.by; continue; } if (p.kind === 'agent') continue; here.add(p.peer); const o = this.people.get(p.peer), q = p.presence || {}; if (o && o.raw === q) continue; const { mv, po, ...rest } = q, sig = JSON.stringify(rest); this.people.set(p.peer, { peer: p.peer, by: p.by || null, presence: rest, raw: q, sig, mv }); if (!o) c.joined.push(p.peer); else if (o.sig !== sig) c.updated.push(p.peer); heard.push([p.peer, po]); }
    for (const k of [...this.people.keys()]) if (!here.has(k)) { this.people.delete(k); this.last.delete(k); if (this.near.delete(k)) this.tell('out', [k]); c.left.push(k); } if (c.joined.length || c.left.length || c.updated.length) this.tell('peers', { people: this.people, ...c }); if (here.size + 1 !== this.n) { this.n = here.size + 1; this.tell('n', this.n); }
    this.around(); for (const [k, po] of heard) try { this.read(k, po); } catch (e) { console.warn(e); /* one page that writes rubbish must not make me deaf for those behind it */ } }
  /** who stands close by in the same land */
  around() { const mv = [], out = []; for (const [k, o] of this.people) { const q = o.mv, m = Array.isArray(q) && q.length === 7 && q[0] === this.land && q.slice(1).every(v => typeof v === 'number' && Math.abs(v) < 1e4) ? q.slice(1) : null, old = this.near.get(k); if (!m || !this.m || Math.hypot(m[0] - this.m[0], m[2] - this.m[2]) > FAR + (old ? 3 : 0)) { if (old) { this.near.delete(k); out.push(k); } continue; } if (old?.q === q) continue; m.q = q; this.near.set(k, m); mv.push([k, ...m]); } if (out.length) this.tell('out', out); if (mv.length) this.tell('mv', mv); }
  /** what one page said since the last time. Of somebody I have never seen before only what is meant for me: the rest is old */
  read(peer, po) { const was = this.last.get(peer), L = Array.isArray(po) ? po.slice(-24) : []; let top = was ?? 0; for (const e of L) { if (!Array.isArray(e) || !Number.isSafeInteger(e[0]) || e[0] <= (was ?? 0)) continue; top = Math.max(top, e[0]); const [, to, k, d] = e; if (typeof k !== 'string' || !ACT.test(k)) continue; if (Array.isArray(to)) { if (!to.includes(this.peer)) continue; if (typeof d?.s === 'string') { const s = plain(d.s); if (s && this.may(peer)) this.tell('to', { peer, k, d: { ...d, s } }); } else this.tell('to', { peer, k, d }); continue; } if (was === undefined) continue; if (k === 'do') { if (Array.isArray(d) && typeof d[0] === 'string' && typeof d[1] === 'number' && this.near.has(peer)) this.tell('do', { peer, k: d[0], h: d[1] || 0 }); } else if (k === 'say' && d && this.may(peer)) this.words(peer, d); else if (k === 'news' && Array.isArray(d) && NEWS.test(d[0]) && THING.test(d[1]) && this.people.has(peer) && this.may(peer)) this.tell('news', { peer, k: d[0], v: d[1], n: plain(this.people.get(peer).presence.name, 20) || 'นักเดินทาง' }); } this.last.set(peer, top); }
  /** so many words of one page are passed on: seven at once, one a second */
  may(peer) { const t = Date.now(), q = this.loud.get(peer) || { n: 7, t }; q.n = Math.min(7, q.n + (t - q.t) / 1000); q.t = t; if (this.loud.size > 500) this.loud.clear(); this.loud.set(peer, q); if (q.n < 1) return false; q.n--; return true; }
  words(peer, d) { const s = plain(d.s), w = d.w === 'land' || d.w === 'near' ? d.w : 'all', o = this.people.get(peer), m = this.near.get(peer); if (!s || !o || (w === 'land' && (!this.land || d.l !== this.land)) || (w === 'near' && !(m && this.m && Math.hypot(m[0] - this.m[0], m[2] - this.m[2]) < EAR))) return; this.tell('say', { n: plain(o.presence.name, 20) || 'นักเดินทาง', s, w, peer, at: Date.now(), mine: false, old: false }); }

  // ---- speaking
  put(p) { return this.room ? Promise.resolve(this.room.presence(p)).then(() => true, () => false) : Promise.resolve(false); }
  patch(p) { this.put(p); return !!this.room; }
  move(land, m) { this.land = land && LAND.test(land) ? land : null; this.m = this.land ? m.map(v => Math.round(v * 100) / 100 || 0) : null; this.go(); }
  go() { if (!this.up || this.moveT) return; const mv = this.land ? [this.land, ...this.m] : null, s = JSON.stringify(mv), wait = 100 - (performance.now() - this.moveAt); if (s === this.sent) return; if (wait > 0) { this.moveT = later(() => { this.moveT = 0; this.go(); }, wait); return; } this.sent = s; this.moveAt = performance.now(); this.put({ mv }); }
  post() { this.postT ||= setTimeout(() => { this.postT = 0; const L = this.box.map(q => q.e); this.put({ po: L.length ? L : null }); }, 40); }
  word(to, k, d) { if (!this.room) return false; if (k === 'bf') this.box = this.box.filter(q => q.e[2] !== 'bf' || q.e[3].b !== d.b || q.e[3].f); /* sums: only the newest counts, and that it fell */ /* a short break is no reason: what I say stays there for some seconds and is seen when the line is back */ this.box.push({ at: Date.now(), e: [this.no = Math.max(this.no + 1, Date.now() - 17e11) /* counts on after a line that broke */, to, k, d] }); while (this.box.length > WORDS || (this.box.length > 1 && size(JSON.stringify(this.box.map(q => q.e))) > BYTES)) this.box.shift(); this.post(); return true; }
  act(k, h = 0) { return this.word(0, 'do', [k, Math.round(h * 100) / 100 || 0]); }
  /** something everybody should hear of, see deeds.js. It is not told back to me */
  news(k, v) { return this.up && this.word(0, 'news', [k, v]); }
  /** to some pages alone: a list of peers */
  to(peers, k, d) { return peers.length ? this.word(peers.slice(0, 8), k, d) : false; }
  say(text, where = 'all') { const s = plain(String(text ?? '')), now = performance.now(), w = where === 'land' || where === 'near' ? where : 'all'; if (!s) return { ok: false, why: '' }; if (this.state === 'none') return { ok: false, alone: true, why: '' }; if (!this.up) return { ok: false, why: 'กำลังเชื่อมต่อ รอสักครู่' }; this.says = Math.min(3, this.says + (now - this.saysT) / 1300); this.saysT = now; if (this.says < 1) return { ok: false, why: 'พิมพ์เร็วไป รอสักครู่' }; this.says--; this.word(0, 'say', { s, w, ...(w === 'land' ? { l: this.land } : {}) }); this.tell('say', { n: '', s, w, peer: this.peer, at: Date.now(), mine: true, old: false }); return { ok: true }; }
}
