// Chat rooms, as the old online games had them: somebody sits down, a sign with the name of his room pops up over his head, and whoever clicks it comes in and
// talks. The room belongs to the one who sits: when he gets up, goes away or is gone, it is over. Everything lives in the memory of the hall, nothing is stored;
// after the server was started anew the page of the owner opens his room again by itself (src/rooms.js).
//
// A page says { t: 'room', do: 'open' n, note, m | 'set' the same | 'join' id | 'say' s | 'leave' | 'kick' peer | 'look' }, and hears
//   in: all of a room he is in   who: who is in it now   say: words   set: its name, its board and how many may come   out: he is not in it any more, and why   no: that did not work, and why
import { Bucket } from './limits.mjs';
import { words } from './hall.mjs';

export const TITLE = 40, NOTE = 200, SIZE = [2, 20], STAY = 2.5 /* m: so far he may be from where he sat down */, HEAR = 18 /* m: who goes further is out of it */, COME = 14, LAST = 30 /* words that a newcomer still gets to read */;
const int = (n, a, b) => Number.isSafeInteger(n) && n >= a && n <= b, who = p => p.id || p.peer;

export class Rooms {
  /** hall: whose people they are. o: { ad(p, s, near) -> true: that is an advertisement, and he has been told; hush(p); heard(p, line) } = the options of the hall */
  constructor(hall) { this.hall = hall; this.o = hall.o; this.all = new Map() /* whose -> the room */; this.in = new Map() /* page -> the room it is in, its own as well */; this.t = 0; }
  name(p) { return words(p.p.name, 20) || 'นักเดินทาง'; }
  tell(p, k, o) { this.hall.whisper(p, { t: 'room', k, ...o }); }
  each(R, k, o) { for (const peer of R.men.keys()) { const p = this.hall.people.get(peer); if (p) this.tell(p, k, o); } }
  list(R) { return [...R.men].map(([peer, n]) => [peer, this.hall.people.has(peer) ? R.men.set(peer, n = this.name(this.hall.people.get(peer))) && n : n]); }
  /** all of it, for one who comes in or who has lost the thread */
  whole(p, R) { this.tell(p, 'in', { id: R.id, n: R.n, note: R.note, m: R.m, own: R.id === p.peer, men: this.list(R), L: R.L }); }
  /** what stands over the head of its owner; everybody hears of it with the rest of him */
  badge(p) { const R = this.all.get(p.peer); return R ? { n: R.n, c: R.men.size, m: R.m } : null; }
  sign(R) { const p = this.hall.people.get(R.id); if (p) this.hall.patch(p, {}); }

  /** what it costs, as in hall.mjs; 10 = no page of ours says that */
  hear(p, q) {
    const no = (why, what = q.do) => { this.tell(p, 'no', { do: what, why }); return 2; }, R = this.in.get(p.peer), T = p.talk ||= { does: new Bucket(1, 8), says: new Bucket(1, 5) };
    if (q.do === 'look') { if (!T.does.may()) return 3; if (R) this.whole(p, R); else this.tell(p, 'out', { why: 'gone' }); return 2; } if (q.do === 'leave') { if (R) this.leave(p, 'self'); return 1; }
    if (q.do === 'say') { const s = words(q.s, 160); if (!s) return 2; if (!R) { this.tell(p, 'out', { why: 'gone' }); return 2; } if (this.o.hush?.(p)) return 2; if (!T.says.may() || !p.line.home.tells.may()) { this.o.stopped?.(p, s, true); return no('พิมพ์เร็วไป รอสักครู่'); } if (this.o.ad?.(p, s, true)) return 3; const l = { peer: p.peer, n: this.name(p), s, at: Date.now() }; this.o.heard?.(p, { ...l, w: 'near' }); R.L.push(l); if (R.L.length > LAST) R.L.shift(); this.each(R, 'say', l); return 1; }
    if (q.do === 'kick') { if (!R || R.id !== p.peer || typeof q.peer !== 'string' || q.peer === p.peer || !R.men.has(q.peer)) return 3; const o = this.hall.people.get(q.peer); R.no.add(o ? who(o) : q.peer); if (o) this.leave(o, 'kick'); return 2; }
    if (q.do === 'join') {
      const W = typeof q.id === 'string' ? this.all.get(q.id) : null; if (!T.does.may()) return no('กดถี่เกินไป รอสักครู่'); if (!W) return no('ห้องนี้ปิดไปแล้ว'); if (R === W) { this.whole(p, W); return 2; } if (R?.id === p.peer) return no('ปิดห้องของคุณก่อน แล้วค่อยเข้าห้องคนอื่น'); if (W.no.has(who(p))) return no('เจ้าของห้องเชิญคุณออกไปแล้ว'); if (p.land !== W.l || Math.hypot(p.m[0] - W.at[0], p.m[2] - W.at[1]) > COME) return no('เดินเข้าไปใกล้ห้องก่อน'); if (W.men.size >= W.m) return no('ห้องเต็มแล้ว');
      if (R) this.leave(p, 'self'); W.men.set(p.peer, this.name(p)); this.in.set(p.peer, W); this.whole(p, W); this.news(W, { come: this.name(p), by: p.peer }); return 3; }
    if (q.do === 'open' || q.do === 'set') {
      const set = q.do === 'set'; if (set ? !R || R.id !== p.peer : R) return no(set ? 'ห้องนี้ปิดไปแล้ว' : R.id === p.peer ? 'คุณเปิดห้องอยู่แล้ว' : 'ออกจากห้องนี้ก่อน แล้วค่อยตั้งห้องของคุณ'); if (!int(q.m, ...SIZE)) return 10; const n = words(q.n, TITLE), note = words(q.note, NOTE); if (!/[\p{L}\p{N}]/u.test(n)) return no('ตั้งชื่อห้องก่อน'); if (!T.does.may()) return no('กดถี่เกินไป รอสักครู่'); if (!set && !p.land) return no('ยังตั้งห้องตรงนี้ไม่ได้ ลองใหม่อีกครั้ง'); if (this.o.hush?.(p)) return no('คุณถูกพักการพูดคุยอยู่ จึงยังตั้งห้องไม่ได้'); if (this.o.ad?.(p, n, false) || this.o.ad?.(p, note, false)) return no('ชื่อห้องหรือข้อความมีชื่อเว็บหรือลิงก์ แก้ก่อน');
      const at = Date.now(), line = s => this.o.heard?.(p, { n: this.name(p), s, w: 'room', peer: p.peer, at }); if (set) { if (n !== R.n) line(n); if (note && note !== R.note) line(note); Object.assign(R, { n, note, m: Math.max(q.m, R.men.size, 2) }); this.sign(R); this.each(R, 'set', { n: R.n, note: R.note, m: R.m }); return 2; }
      const W = { id: p.peer, n, note, m: q.m, men: new Map([[p.peer, this.name(p)]]), no: new Set(), L: [], l: p.land, at: [p.m[0], p.m[2]] }; this.all.set(p.peer, W); this.in.set(p.peer, W); this.sign(W); this.whole(p, W); line(n); if (note) line(note); return 3; }
    return 10; }
  news(R, o) { this.sign(R); this.each(R, 'who', { men: this.list(R), ...o }); }
  /** he is out of it: why = 'self', 'far', 'kick', 'gone' (not here at all any more). If it is his own, it is over for everybody */
  leave(p, why) { const R = this.in.get(p.peer); if (!R) return; if (R.id === p.peer) return this.shut(R, why); this.in.delete(p.peer); R.men.delete(p.peer); if (why !== 'gone') this.tell(p, 'out', { why }); this.news(R, { left: this.name(p), by: p.peer, ...(why === 'kick' ? { kick: 1 } : {}) }); }
  shut(R, why) { this.all.delete(R.id); for (const peer of R.men.keys()) { this.in.delete(peer); const p = this.hall.people.get(peer); if (p && !(peer === R.id && why === 'gone')) this.tell(p, 'out', { why: peer === R.id ? why : 'shut' }); } this.sign(R); }
  /** he has taken a step, or is in another land */
  moved(p) { const R = this.in.get(p.peer); if (!R) return; const own = R.id === p.peer; if (p.land !== R.l || Math.hypot(p.m[0] - R.at[0], p.m[2] - R.at[1]) > (own ? STAY : HEAR)) this.leave(p, 'far'); }
  /** now and then: whoever may not speak has no room either */
  tick(now) { if (now < this.t) return; this.t = now + 5000; for (const R of [...this.all.values()]) { const p = this.hall.people.get(R.id); if (!p) this.shut(R, 'gone'); else if (this.o.hush?.(p)) this.shut(R, 'hush'); } }
}
