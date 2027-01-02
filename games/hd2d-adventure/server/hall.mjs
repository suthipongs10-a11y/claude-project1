// Everybody who has the game open right now. Each page keeps one small object about itself (its presence) that all the others see; where people are goes to
// those close by, about ten times a second; words and gestures are passed on. Nothing in here is ever stored.
import crypto from 'node:crypto';
import { Bucket, house, local } from './limits.mjs';
import { Wire, frame } from './ws.mjs';
import { Rooms } from './rooms.mjs';

export const FAR = 70, EAR = 40, WIDE = 32768;
const EDGE = 3 /* m further until somebody is out of sight, so that nobody flickers on the border */, CROWD = 64 /* so many of the nearest are told */, LINES = 30, NAME = 20, PAST = 15000 /* ms for which words to one alone are kept, in case the line had just died */, SOON = new Set(['ps', 'px', 'bf', 'bh']) /* old after a second */;
const LAND = /^[a-z0-9_-]{1,24}$/, ACT = /^[A-Za-z0-9_-]{1,16}$/, NEWS = /^[a-z]{1,8}$/, THING = /^[A-Za-z0-9_.+~-]{1,60}$/, KEY = /^[A-Za-z_][\w-]{0,31}$/, NO = new Set(['__proto__', 'constructor', 'prototype']);
const isObj = v => typeof v === 'object' && v !== null && !Array.isArray(v), fine = v => typeof v === 'number' && v >= -1e4 && v <= 1e4;

/** a copy of what a stranger sent, without keys that could reach into a prototype; undefined = too deep or too much */
export function clean(v, deep = 10, left = { n: 6000 }) { if (typeof v !== 'object' || v === null) return v; if (!deep || (left.n -= 1) < 0) return undefined; if (Array.isArray(v)) { const o = []; for (const e of v) { if ((left.n -= 1) < 0) return undefined; const c = clean(e, deep - 1, left); if (c === undefined) return undefined; o.push(c); } return o; }
  const o = Object.create(null); for (const k of Object.keys(v)) { if ((left.n -= 1) < 0) return undefined; if (NO.has(k)) continue; const c = clean(v[k], deep - 1, left); if (c === undefined) return undefined; o[k] = c; } return o; }

/** words of a stranger on one line: nothing that cannot be seen, turns the line around or piles up marks; at most n characters, a picture made of several counts as several */
export function words(s, n) {
  if (typeof s !== 'string') return ''; s = s.slice(0, 4000).normalize('NFC').replace(/[\s\u2028\u2029]+/gu, ' ').replace(/[\p{Cc}\p{Co}\p{Cn}\p{Cs}\u2800]|(?![\u200d\ufe0f])[\p{Cf}\p{DI}]/gu, '');
  s = s.replace(/(?<![\p{Extended_Pictographic}\p{EMod}\ufe0f])\u200d|\u200d(?!\p{Extended_Pictographic})|(?<![\p{Emoji}])\ufe0f/gu, '').replace(/(\p{M}{4})\p{M}+/gu, '$1').replace(/ +/g, ' ').trim(); return [...s].slice(0, n).join('').trim(); }

export class Hall {
  /** o: { max people, house: most lines from one address, secret, build, who(token) -> promise of { id, name, guest } or null, game: what the lines say about playing (hero.mjs), hush(p) -> true: he may not speak for a while, heard(p, line): something was said to many, ad(p, s, near) -> true: that is an advertisement for another place, and he has been told, badge(account name) -> what the server itself says about somebody (his guild), under the key g, veil(account name) -> what the others get to see of it: half of a key must not stand on every screen, log(text), hi, ping, linger: ms } */
  constructor(o) { this.o = { veil: () => null, hi: 10000, ping: 25000, linger: 12000, heap: 1 << 20, patience: 12000, ...o }; this.people = new Map(); this.wires = new Set(); this.homes = new Map(); this.mail = []; this.lines = []; this.at = 0; this.mark = 0; this.told = 0; this.tellT = 0; this.beat = 0; this.pingT = Date.now(); this.rooms = new Rooms(this); this.timer = setInterval(() => { try { this.tick(); } catch (e) { this.o.log('hall: ' + e.stack); } }, 50); }
  get n() { return this.people.size; }
  sign(peer) { return crypto.createHmac('sha256', this.o.secret).update('peer:' + peer).digest('base64url').slice(0, 24); }

  // ---- lines
  /** a socket that speaks WebSocket from now on */
  enter(socket, head, ip) {
    /* many lines from one house share what is passed on to everybody else, or forty of them would be forty times as loud */ const at = house(ip), k = local(ip) ? 25 : 1, home = this.homes.get(at) || { n: 0, at, k, bytes: new Bucket(24576 * k, 262144 * k), says: new Bucket(3 * k, 12 * k), tells: new Bucket(3 * k, 12 * k), acts: new Bucket(40 * k, 80 * k), tos: new Bucket(40 * k, 120 * k) }, line = { p: null, home, wire: null, ip }, lot = ++home.n; this.homes.set(at, home);
    const wire = line.wire = new Wire(socket, null, { max: 65536, heap: this.o.heap, rate: 50, burst: 250, patience: this.o.patience, text: s => this.hear(line, s), fail: e => this.o.log('hall: ' + e.stack), drain: () => { if (line.p?.todo) this.list(line.p); }, end: (code, kicked) => { clearTimeout(line.timer); this.wires.delete(line); if (!--home.n) this.homes.delete(at); if (wire.why && !this.shut) { this.o.log(`closed ${ip} ${wire.why}`); const c = +wire.why.slice(0, 4); if (c === 1008 && wire.why.includes('too much')) this.o.odd?.(line, 'flood'); else if (c >= 1002 && c <= 1009 || c === 1008) this.o.odd?.(line, line.p ? 'junk' : 'door', wire.why); } const p = line.p; if (p && p.line === line) { p.line = null; p.todo = null; /* a page that said goodbye is gone; a line that broke may come back in a moment, and nobody has to notice */ if (kicked || (code && code !== 4002)) this.leave(p); else p.until = Date.now() + this.o.linger; } } });
    this.wires.add(line); line.timer = setTimeout(() => wire.close(1008, 'say hi first'), this.o.hi); if (lot > this.o.house * k) return wire.close(1013, 'too many from one address'); if (this.wires.size > this.o.max * 1.2 + 20) return wire.close(1013, 'full'); if (head?.length) wire.feed(head); }
  /** one message; the answer is what it costs on top. Rubbish is dear */
  hear(line, s) {
    let q; const junk = what => { this.o.odd?.(line, 'junk', what); return 10; }; try { q = JSON.parse(s); } catch { return junk('no JSON'); } if (!isObj(q)) return junk('no object'); const p = line.p; if (!p) { if (q.t !== 'hi' || line.hi) { line.wire.close(1008, 'say hi first'); return 0; } line.hi = true; this.greet(line, q); return 2; }
    switch (q.t) {
      case 'mv': return this.move(p, q); case 'pr': return (this.patch(p, q.p) ? 0.5 + s.length / 512 : 10) * (line.home.bytes.may(s.length) ? 1 : 8); case 'do': return this.act(p, q); case 'say': return this.say(p, q); case 'news': return 5 /* a page has no news to tell: see cry() */; case 'to': return this.to(p, q, s.length); case 'room': return this.rooms.hear(p, q);
      case 'me': { /* logged in or out while the page stays open. A token means that a whole account is read from the disk: all lines of one house together may ask for that only so often */ if (typeof q.token === 'string' && !(line.home.asks ||= new Bucket(line.home.says.rate / 2, line.home.says.rate * 10)).may()) return 60; line.wire.stop(); this.name(q.token).then(by => { if (this.people.get(p.peer) !== p) return; if (p.id !== by.id) this.o.game?.left(p); p.id = by.id; if (p.by !== by.by) this.patch(p, {}, p.by = by.by, true); this.whisper(p, { t: 'by', by: this.veil(by.by) }); }).finally(() => line.wire.go()); return 10; }
      default: return this.o.game?.hear(p, q) ?? junk(words(q.t, 16) || '?'); } }
  /** { by: the name of the account, id: whose it is } of a token; a guest has only the second */
  async name(token) { const none = { by: null, id: null }; if (typeof token !== 'string' || token.length > 200) return none; try { const w = await this.o.who(token); return !w ? none : typeof w === 'string' ? { by: w, id: null } : { by: w.guest ? null : w.name, id: w.id }; } catch (e) { this.o.log('who: ' + e.message); return none; } }

  /** the first word of a page: who it is, and, if its line had broken, who it was: the key proves it, even after this server was started anew */
  greet(line, q) {
    const { wire } = line; if (q.v !== 1) return wire.close(4000, 'other version'); wire.stop(); this.name(q.token).then(({ by, id }) => {
      if (wire.shut) return; const was = typeof q.peer === 'string' && /^[\w-]{8}$/.test(q.peer) && typeof q.key === 'string' && same(q.key, this.sign(q.peer)) ? q.peer : null; let p = was && this.people.get(was); const fresh = !p;
      if (!p && this.people.size >= this.o.max) return wire.close(1013, 'full'); clearTimeout(line.timer); this.flush();
      if (p) { const old = p.line; p.line = line; p.until = 0; if (old) { old.p = null; old.wire.close(4001, 'another line took over'); } } else { let peer = was; while (!peer || this.people.has(peer)) peer = crypto.randomBytes(6).toString('base64url'); p = { peer, line, by, id, p: Object.create(null), json: '{}', land: null, m: null, text: '', stamp: 0, until: 0, mark: 0, box: [] /* what waits for this one alone */, past: [] /* the last things said to it alone */, seen: new Map(), todo: null, says: new Bucket(1 / 1.2, 4), acts: new Bucket(8, 8), tos: new Bucket(8, 30), tells: new Bucket(1, 5) }; }
      if (p.id !== id) { this.o.game?.left(p); p.id = id; } line.p = p; const { peer } = p, now = Date.now(); this.people.delete(peer); wire.send(frame(JSON.stringify({ t: 'hi', peer, key: this.sign(peer), n: this.people.size + 1, now, build: this.o.build, by: this.veil(by), say: this.lines }))); p.todo = new Set(this.people.keys()); this.people.set(peer, p); p.seen.clear(); this.list(p, true);
      /* a phone that went from one net to the other: what was said to it alone in between went into a dead line, and nobody noticed */ if (!fresh && Number.isSafeInteger(q.last)) for (const e of p.past) if (e.at > q.last && now - e.at < PAST) p.box.push(e.b);
      /* what the page is now, all of it: what is not in there any more goes */ const d = {}; for (const k in p.p) d[k] = null; /* whoever is new is told to the others even if there is nothing to say about them yet */ const news = fresh || p.by !== by; if (!(isObj(q.p) && this.patch(p, { ...d, ...q.p }, by, news)) && news) this.shout({ t: 'pr', peer, p: {}, by: this.veil(by) }, peer); p.by = by; }).catch(e => { this.o.log('greet: ' + e.stack); wire.close(1011, 'sorry'); }).finally(() => wire.go()); }
  /** tells a newcomer who is here, as fast as it can take it */
  list(p, first) { const w = p.line?.wire; while (w && !w.shut && p.todo && (first || p.todo.size) && w.waiting < 131072) { this.flush(); const L = []; let n = 0; for (const k of p.todo) { const q = this.people.get(k); p.todo.delete(k); if (!q) continue; const s = `["${q.peer}",${q.json},${JSON.stringify(this.veil(q.by))}]`; L.push(s); if ((n += s.length) > 49152) break; } first = false; w.send(frame(`{"t":"ps","a":[${L.join()}]${p.todo.size ? ',"more":1' : ''}}`)); } if (p.todo && !p.todo.size && !first) p.todo = null; }
  /** the guild of these people has changed: everybody sees it, and they themselves look again */
  touch(is) { for (const p of this.people.values()) if (p.by && is(p.by)) { this.patch(p, {}); p.box.push(frame('{"t":"gu"}')); } }
  /** the same for the same account, and nobody can tell from it what the account is called */
  veil(by) { return by ? this.o.veil(by) : null; }
  /** a word to this one alone */
  whisper(p, o) { p.box.push(frame(JSON.stringify(o))); }
  leave(p) { if (this.people.get(p.peer) !== p) return; this.rooms.leave(p, 'gone'); this.people.delete(p.peer); this.o.game?.left(p); this.shout({ t: 'gone', peer: p.peer }, p.peer); }

  // ---- what they say about themselves
  /** false = not taken: no object, too large, too deep */
  patch(p, q, by = p.by, any = false) {
    if (!isObj(q)) return false; /* nobody says by himself which guild he is of */ q = { ...q, g: this.o.badge?.(by) || null, rm: this.rooms.badge(p) /* nor that he has a chat room */ }; /* nor who he is, once the server has his traveller; nor that he has a shop: only the server can sell anything out of it */ const card = this.o.game?.of(p)?.card, v = q.v === undefined ? p.p.v : q.v; delete q.shop; if (card && v) Object.assign(q, card); else { /* not seen at the moment (the first page): all the same nobody has the name of somebody else, nor that of another place */ if (card) { if (q.name === undefined ? p.p.name : q.name !== null) q.name = card.name; } else if (typeof q.name === 'string' && this.o.foul?.(q.name)) delete q.name; if (p.p.shop) q.shop = null; } const d = Object.create(null), next = Object.assign(Object.create(null), p.p);
    for (const k of Object.keys(q)) { if (NO.has(k) || !KEY.test(k)) continue; if (q[k] === null) { if (k in next) { delete next[k]; d[k] = null; any = true; } continue; } const v = clean(q[k]); if (v === undefined) return false; if (JSON.stringify(v) === JSON.stringify(next[k])) continue; next[k] = d[k] = v; any = true; }
    if (!any) return true; if (Object.keys(next).length > 64) return false; const json = JSON.stringify(next); if (Buffer.byteLength(json) > WIDE) return false; p.p = next; p.json = json; this.shout({ t: 'pr', peer: p.peer, p: d, by: this.veil(by) }, p.peer); return true; }
  move(p, q) {
    if (q.l === null) { p.land = p.m = null; this.rooms.moved(p); return 0; } const m = q.m; if (typeof q.l !== 'string' || !LAND.test(q.l) || !Array.isArray(m) || m.length !== 6 || !m.every(fine)) return 10; const r = m.map(v => Math.round(v * 1000) / 1000 + 0), was = p.m; if (p.land === q.l && was && r.every((v, i) => v === was[i])) return 1; if (this.o.game?.moved(p, q.l, r) === false) return 1; p.land = q.l; p.m = r; p.stamp++; p.text = JSON.stringify([p.peer, ...r]); this.rooms.moved(p); return 1; }
  /** the people of the same land no further than r, p itself included */
  *near(p, r) { if (!p.land) return; for (const q of this.people.values()) if (q.land === p.land && Math.hypot(q.m[0] - p.m[0], q.m[2] - p.m[2]) <= r) yield q; }
  act(p, q) { if (typeof q.k !== 'string' || !ACT.test(q.k)) return 10; if (q.k === 'mvp' && this.o.game?.of(p)) return 0.5; /* who was the best is said by the server alone (wild.mjs, wx) */ if (q.k === 'god' && this.o.game) { /* the shield protects others too: only of a real God, and not more often than it can be called */ const g = this.o.game.of(p), now = Date.now(); if (!g?.t?.god || now < (g.aegisT || 0)) return 0.5; g.aegisT = now + 35000; } if (!p.acts.may() || !p.line.home.acts.may()) return 1; const b = frame(JSON.stringify({ t: 'do', peer: p.peer, k: q.k, h: fine(q.h) ? Math.round(q.h * 1000) / 1000 : 0 })); for (const o of this.near(p, FAR)) if (o !== p) o.box.push(b); return 0.5; }
  say(p, q) {
    const s = words(q.s, 160), w = q.w === 'near' || q.w === 'land' ? q.w : 'all'; if (!s) return 2; if (this.o.hush?.(p)) return 2; if (!p.says.may() || !p.line.home.says.may()) { this.o.stopped?.(p, s, w === 'near'); return 2; } if (this.o.ad?.(p, s, w === 'near')) return 3; const line = { n: words(p.p.name, NAME) || 'นักเดินทาง', s, w, peer: p.peer, at: Date.now() }; this.o.heard?.(p, line);
    if (w === 'near') { const b = frame(JSON.stringify({ t: 'say', ...line })); if (!p.land) p.box.push(b); for (const o of this.near(p, EAR)) o.box.push(b); return 1; } if (w === 'land') { const b = frame(JSON.stringify({ t: 'say', ...line })); if (!p.land) p.box.push(b); else for (const o of this.people.values()) if (o.land === p.land) o.box.push(b); return 1; } this.lines.push(line); if (this.lines.length > LINES) this.lines.shift(); this.shout({ t: 'say', ...line }); return 1; }

  /** a rare thing that happened to somebody, told to all the others: what kind, and to which thing or creature. Only the server says so (hero.mjs), never a page; the words are made by each page itself */
  cry(p, n, k, v) { this.shout({ t: 'news', peer: p?.peer || '', n: words(n, NAME) || 'นักเดินทาง', k, v }, p?.peer || ''); }

  /** to a few pages alone: whispers, friends, parties. What it means is the pages' business; the words in it are cleaned like all others */
  to(p, q, n) { if (!Array.isArray(q.a) || !q.a.length || q.a.length > 8 || typeof q.k !== 'string' || !ACT.test(q.k) || n > 900) return 10; const d = clean(q.d, 5, { n: 80 }); if (d === undefined) return 10; /* a whisper costs as much as a word to everybody */ if (isObj(d) && 's' in d && (this.o.hush?.(p) || !(d.s = words(d.s, 160)) || ((!p.tells.may() || !p.line.home.tells.may()) && (this.o.stopped?.(p, '') /* what one whispers is nobody else's business */, true)) || this.o.ad?.(p, d.s, true))) return 2; if (!p.tos.may() || !p.line.home.tos.may()) return 2; const at = this.at = Math.max(this.at + 1, Date.now()), b = frame(JSON.stringify({ t: 'to', peer: p.peer, k: q.k, d: d ?? null, at })), keep = !SOON.has(q.k) || (q.k === 'bf' && isObj(d) && !!d.f) /* that a boss fell */; for (const k of new Set(q.a)) { const o = typeof k === 'string' && k !== p.peer && this.people.get(k); if (!o) continue; o.box.push(b); if (keep) { while (o.past.length >= 30 || at - o.past[0]?.at > PAST) o.past.shift(); o.past.push({ at, b }); } } return 0.5; }

  // ---- sending
  /** to everybody but the one it is about. It leaves with the next beat, together with the rest: one packet instead of many */
  shout(o, about = '') { this.mail.push({ about, b: frame(JSON.stringify(o)) }); }
  flush() {
    const M = this.mail; this.mail = []; const all = M.length ? Buffer.concat(M.map(m => m.b)) : null, about = new Set(M.map(m => m.about));
    for (const p of this.people.values()) { const box = p.box; if (box.length) p.box = []; if (!p.line || (!all && !box.length)) continue; /* a newcomer hears of the others by the list */ const own = !all ? [] : !about.has(p.peer) && !p.todo ? [all] : M.filter(m => !m.about || (m.about !== p.peer && !p.todo?.has(m.about))).map(m => m.b), out = [...box, ...own]; if (out.length) p.line.wire.send(out.length > 1 ? Buffer.concat(out) : out[0]); } }
  tick() {
    const now = Date.now(); for (const p of this.people.values()) if (!p.line && now > p.until) this.leave(p); this.rooms.tick(now); const n = this.people.size; if (n !== this.told && now - this.tellT > 1000) { this.told = n; this.tellT = now; this.shout({ t: 'n', n }); }
    if (now - this.pingT > this.o.ping) { /* a word every so often, too: a page cannot see pings and would not know that its line is dead */ this.pingT = now; for (const { wire } of this.wires) if (now - wire.heard > this.o.ping * 2.2) wire.socket.destroy(); else wire.ping(); if (n) this.shout({ t: 'n', n }); }
    if (++this.beat & 1 && n) this.batch(); this.flush(); }
  /** where the others are: only what changed since the last time this one was told */
  batch() {
    const lands = new Map(), R = FAR * FAR, E = (FAR + EDGE) ** 2; for (const p of this.people.values()) if (p.land) { const L = lands.get(p.land); if (L) L.push(p); else lands.set(p.land, [p]); }
    for (const p of this.people.values()) { const w = p.line?.wire; if (!w || (!p.land && !p.seen.size) || w.waiting > 65536 /* it lags: later, and then only the newest */) continue; const mark = ++this.mark, a = [], out = []; let L = [];
      if (p.land) { const [x, , z] = p.m; for (const q of lands.get(p.land)) { if (q === p) continue; const dx = q.m[0] - x, dz = q.m[2] - z, d = dx * dx + dz * dz; if (d > E) continue; const old = p.seen.has(q.peer); if (d <= R || old) L.push([old ? d * 0.8 : d, q]); } if (L.length > CROWD) L = L.sort((a, b) => a[0] - b[0]).slice(0, CROWD); }
      for (const [, q] of L) { q.mark = mark; if (p.seen.get(q.peer) !== q.stamp) { p.seen.set(q.peer, q.stamp); a.push(q.text); } } for (const k of p.seen.keys()) { const q = this.people.get(k); if (q?.mark === mark) continue; p.seen.delete(k); if (q) out.push(k); }
      if (out.length) p.box.push(frame(JSON.stringify({ t: 'out', a: out }))); if (a.length) p.box.push(frame(`{"t":"mv","a":[${a.join()}]}`)); } }
  /** the server goes down for a moment: 1012 tells the pages to come back */
  close() { this.flush(); this.shut = true; clearInterval(this.timer); for (const { wire } of [...this.wires]) wire.close(1012, 'restart'); }
}
const same = (a, b) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && crypto.timingSafeEqual(x, y); };
