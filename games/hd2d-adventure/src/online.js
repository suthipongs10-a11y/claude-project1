// The line to the game's own server (server/), when there is one: who is here and where, words, and accounts with their saves. It only carries: it draws nothing
// and shows nothing. The server marks the page it hands out; without that mark (the page as an artifact, or from any other server) nothing in here
// sends anything: room() answers null, start() does nothing and the accounts say no.
//
//   const net = new Online();            one page has one line: every `new Online()` is the same one, and room() uses it, too
//   net.on('mv', a => ...)               'open' {peer, n, by}  'close' {code, wait, full}  'peers' {people, joined, left, updated} (lists of peers)
//     -> off()                           'mv' [[peer, x, y, z, heading, code, phase], ...]  'out' [peer, ...] out of sight, or gone  'do' {peer, k, h}
//                                        'say' {n: name, s, w, peer, at, mine, old}, my own words too, once the server has passed them on; old = said before I came
//                                        'n' how many are here  'new' the server has a newer game than this page
//   net.start()                          may be called again and again. Whoever listens to 'open' later hears of it at once, if it is open
//   net.up  net.peer  net.by  net.n  net.now()  net.people  net.near (peer -> [x, y, z, heading, code, phase])  net.lines (the last words)
//   net.patch({key: value or null})      my presence. Merged, kept, and told again after the line broke
//   net.move(land or null, [x, y, z, heading, code, phase])   as often as you like
//   net.act('s1', heading)  net.say(text, 'all' | 'land' | 'near') -> {ok} or {ok: false, why}
//   net.news('soul', 'slime')            what everybody should hear of (deeds.js); the others hear 'news' {peer, n: name, k, v}
//   net.to([peer, ...], kind, data)      to these pages alone; they hear 'to' {peer: who sent it, k: kind, d: data}
//
// The trades (net.js) write into the same presence: v s id name sex job adv lv wear land at busy ask no deal past. Use other names in patch(); where both say
// something under the same name, the trades' word counts, and when they take it back, yours is there again.
export const served = typeof document !== 'undefined' && !!document.querySelector('meta[name="phasai-server"]');

const KEEP = 15000 /* ms for which people stay when the line is down */, DEAD = 70000 /* the server says something every 25 s */, MOST = 32000, LINES = 60;
const at = (path, ws) => { const u = new URL(path, location.href); u.search = u.hash = ''; if (ws) u.protocol = u.protocol === 'https:' ? 'wss:' : 'ws:'; return u.href; };
const rnd = (a, b) => a + Math.random() * (b - a), size = s => new TextEncoder().encode(s).length, isObj = v => typeof v === 'object' && v !== null && !Array.isArray(v);
const KEY = /^[A-Za-z_][\w-]{0,31}$/, NO = ['constructor', 'prototype', '__proto__'];

let one = null;
export class Online {
  constructor() {
    if (one) return one; one = this; Object.assign(this, { up: false, peer: null, by: null, key: null, n: 0, skew: 0, people: new Map(), near: new Map(), lines: [], build: null, ws: null, began: false, tries: 0, heard: 0, saidT: 0, room: {}, mine: {}, told: new Map(), patchT: 0, patchAt: 0, where: null, sent: '', moveAt: 0, moveT: 0, says: 3, saysT: 0, change: null, seen: null, subs: new Map(), dog: 0, again: 0, gone: 0, old: null, token: null, left: false, quiet: false, toAt: 0 }); }

  // ---- listening
  on(kind, fn) { let S = this.subs.get(kind); if (!S) this.subs.set(kind, S = new Set()); S.add(fn); if (kind === 'open' && this.up) queueMicrotask(() => { if (S.has(fn) && this.up) this.call(fn, this.hello()); }); return () => S.delete(fn); }
  /** one listener that fails must not keep the others from hearing */
  call(fn, d) { try { fn(d); } catch (e) { setTimeout(() => { throw e; }); } }
  tell(kind, d) { for (const fn of [...this.subs.get(kind) || []]) this.call(fn, d); }
  hello() { return { peer: this.peer, n: this.n, by: this.by }; }
  now() { return Date.now() + this.skew; }

  // ---- the line
  start() {
    if (!served || this.began) return; this.began = true; this.dog = setInterval(() => this.look(), 5000); this.open();
    /* a page that is left says so, or the others would see it stand there for a while */ addEventListener('pagehide', () => { this.left = true; this.drop(1000); }); addEventListener('pageshow', e => { if (e.persisted && this.left) { this.left = false; this.retry(0); } });
    const wake = () => { if (this.left) return; if (!this.ws) this.retry(0); else if (this.up) this.look(35000); }; addEventListener('online', wake); document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); }); }
  /** nothing heard for too long: the line is dead, only nobody has said so */
  look(limit = DEAD) { if (this.ws && Date.now() - this.heard > /* Date: the other clock may stand still while a computer sleeps */ (this.up ? limit : 15000)) this.drop(4002); }
  retry(ms) { clearTimeout(this.again); this.again = setTimeout(() => this.open(), ms); }
  open() {
    if (this.ws || this.left) return; clearTimeout(this.again); let ws; try { ws = new WebSocket(at('ws', true)); } catch { return this.retry(20000); } this.ws = ws; this.heard = Date.now(); let hiT = 0;
    ws.onopen = () => { hiT = Date.now(); const p = this.want(); this.told = new Map(Object.entries(p).map(([k, v]) => [k, JSON.stringify(v)])); const q = { t: 'hi', v: 1, p }, token = this.token = my.token; if (token) q.token = token; if (this.key) { q.peer = this.peer; q.key = this.key; q.last = this.toAt; } ws.send(JSON.stringify(q)); };
    ws.onmessage = e => { if (this.ws !== ws || typeof e.data !== 'string') return; this.heard = Date.now(); let q; try { q = JSON.parse(e.data); } catch { return; } if (q?.t === 'hi') this.welcome(q, hiT); else if (this.up) this.hear(q); };
    ws.onclose = e => { if (this.ws === ws) this.lost(e.code); }; }
  /** ends the line on our side, at once: a dead one would take its time */
  drop(code) { const ws = this.ws; if (!ws) return; try { ws.close(code); } catch { /* it was not even open */ } this.lost(code); }
  lost(code) {
    this.ws = null; const was = this.up; this.up = false; clearTimeout(this.patchT); clearTimeout(this.moveT); this.patchT = this.moveT = 0; if (was && performance.now() - this.saidT > 20000) this.tries = 0;
    /* 1012 = the server starts anew, 1013 = full, 1008 = we were too loud, 4000 = this page is too old, 4001 = our name went to another line */ if (code === 4001) this.key = null; const wait = code === 1012 && this.tries < 3 ? rnd(600, 3000) : code === 1013 ? rnd(12000, 20000) : code === 1008 ? rnd(20000, 40000) : code === 4000 ? 6e5 : Math.min(20000, 1000 * 2 ** this.tries) * rnd(0.7, 1.3); this.tries++;
    if (was) { clearTimeout(this.gone); this.gone = setTimeout(() => { if (!this.up) this.empty(); }, KEEP); } if (code === 4000) this.tell('new', {}); if (was || !this.quiet) { this.quiet = true; this.tell('close', { code, wait, full: code === 1013 }); } if (!this.left) this.retry(wait); }
  empty() { const L = [...this.people.keys()]; if (!L.length) return; this.people.clear(); this.near.clear(); for (const k of L) this.note('left', k); this.tell('out', L); }
  welcome(q, hiT) {
    if (typeof q.peer !== 'string') return; this.up = true; this.quiet = false; this.saidT = performance.now(); clearTimeout(this.gone); this.peer = q.peer; this.key = q.key || null; this.by = q.by || null; this.n = +q.n || 1; if (Number.isFinite(q.now)) this.skew = Math.round(q.now + (Date.now() - hiT) / 2 - Date.now()); this.seen = new Set(); this.sent = ''; /* the server tells anew who is close by; whom it does not name any more has gone meanwhile */ const old = this.old = new Set(this.near.keys()); if (old.size) setTimeout(() => { if (this.old !== old || !old.size) return; for (const k of old) this.near.delete(k); this.tell('out', [...old]); }, 1500);
    if (this.build && q.build && q.build !== this.build) this.tell('new', { build: q.build }); this.build ||= q.build || null; if (this.token !== my.token) this.whoAmI(); this.note(); this.tell('open', this.hello()); const last = this.lines.at(-1)?.at || 0; for (const l of Array.isArray(q.say) ? q.say : []) if (l.at > last) this.words(l, true); this.tell('n', this.n); this.sync(); this.go(); }
  hear(q) {
    switch (q?.t) {
      case 'ps': for (const [k, p, by] of q.a) { this.put(k, isObj(p) ? p : {}, by); this.seen?.add(k); } if (!q.more && this.seen) { for (const k of [...this.people.keys()]) if (!this.seen.has(k)) this.lose(k); this.seen = null; } break;
      case 'pr': { const o = this.people.get(q.peer), n = { ...o?.presence }; for (const k in q.p) if (q.p[k] === null) delete n[k]; else if (!NO.includes(k)) n[k] = q.p[k]; this.put(q.peer, n, q.by); this.seen?.add(q.peer); break; }
      case 'gone': this.lose(q.peer); break; case 'n': if (q.n !== this.n) { this.n = q.n; this.tell('n', q.n); } break;
      case 'mv': for (const [k, ...m] of q.a) { this.near.set(k, m); this.old?.delete(k); } this.tell('mv', q.a); break; case 'out': for (const k of q.a) this.near.delete(k); this.tell('out', q.a); break;
      case 'gu': this.tell('guild', {}); break;
      case 'news': this.tell('news', { peer: q.peer, k: String(q.k), v: String(q.v), n: String(q.n) }); break;
      case 'do': this.tell('do', { peer: q.peer, k: q.k, h: q.h }); break; case 'say': this.words(q, false); break; case 'to': if (q.at > this.toAt) this.toAt = q.at; this.tell('to', { peer: q.peer, k: q.k, d: q.d }); break; default: /* the traveller, the foes and the trades: link.js */ this.tell('game', q); } }
  put(peer, presence, by) { if (peer === this.peer) return; const o = this.people.get(peer); if (o) { o.presence = presence; o.by = by || null; } else this.people.set(peer, { peer, by: by || null, presence }); this.note(o ? 'updated' : 'joined', peer); }
  lose(peer) { if (!this.people.delete(peer)) return; this.near.delete(peer); this.note('left', peer); this.tell('out', [peer]); }
  words(q, old) { const l = { n: String(q.n), s: String(q.s), w: q.w === 'near' || q.w === 'land' ? q.w : 'all', peer: q.peer, at: q.at, mine: q.peer === this.peer, old }; this.lines.push(l); if (this.lines.length > LINES) this.lines.shift(); this.tell('say', l); }
  /** the list has changed: told a moment later and all at once */
  note(kind, peer) { if (!this.change) { this.change = { joined: new Set(), left: new Set(), updated: new Set() }; setTimeout(() => { const c = this.change; this.change = null; this.tell('peers', { people: this.people, joined: [...c.joined], left: [...c.left], updated: [...c.updated] }); }, 30); } if (kind) this.change[kind].add(peer); }
  out(q) { if (!this.up || this.ws?.readyState !== 1) return false; this.ws.send(JSON.stringify(q)); return true; }

  // ---- what I say about myself
  want() { return { ...this.mine, ...this.room }; }
  /** into one of the two layers; false = it would be too much, and then nothing has changed */
  lay(layer, p) { const n = { ...this[layer] }; for (const k of Object.keys(p)) { if (!KEY.test(k) || NO.includes(k)) continue; if (p[k] === null || p[k] === undefined) delete n[k]; else n[k] = JSON.parse(JSON.stringify(p[k])); } if (size(JSON.stringify(layer === 'mine' ? { ...n, ...this.room } : { ...this.mine, ...n })) > MOST) return false; this[layer] = n; if (this.up) this.sync(); return true; }
  patch(p) { return served && this.lay('mine', p); }
  /** tells what is not yet known, at most ten times a second */
  sync() { if (this.patchT || !this.up) return; this.patchT = setTimeout(() => { this.patchT = 0; if (!this.up) return; const w = this.want(), p = {}; let any = false; for (const k in w) { const s = JSON.stringify(w[k]); if (this.told.get(k) !== s) { this.told.set(k, s); p[k] = w[k]; any = true; } } for (const k of this.told.keys()) if (!(k in w)) { this.told.delete(k); p[k] = null; any = true; } if (any) { this.patchAt = performance.now(); this.out({ t: 'pr', p }); } }, Math.max(0, this.patchAt + 100 - performance.now())); }
  move(land, m) { if (!served) return; this.where = land ? { t: 'mv', l: land, m: m.map(v => Math.round(v * 1000) / 1000 || 0) } : { t: 'mv', l: null }; this.go(); }
  /** only what is new, ten times a second at most, and the same again every two seconds */
  go() { if (!this.up || !this.where || this.moveT) return; const s = JSON.stringify(this.where), t = performance.now() - this.moveAt, wait = (s === this.sent ? 2000 : 100) - t; if (wait > 0) { if (s !== this.sent) this.moveT = setTimeout(() => { this.moveT = 0; this.go(); }, wait); return; } this.sent = s; this.moveAt = performance.now(); this.out(this.where); }
  act(k, h = 0) { return this.out({ t: 'do', k, h: Math.round(h * 1000) / 1000 || 0 }); }
  say(text, where = 'all') { const s = String(text ?? '').trim(), now = performance.now(); if (!s) return { ok: false, why: '' }; if (!this.up) return { ok: false, why: 'ยังไม่ได้ต่อกับเซิร์ฟเวอร์' }; this.says = Math.min(3, this.says + (now - this.saysT) / 1300); this.saysT = now; if (this.says < 1) return { ok: false, why: 'พิมพ์เร็วไป รอสักครู่' }; this.says--; this.out({ t: 'say', s: [...s].slice(0, 200).join(''), w: where === 'near' || where === 'land' ? where : 'all' }); return { ok: true }; }
  news(k, v) { return this.out({ t: 'news', k, v }); }
  to(peers, k, d) { return peers.length ? this.out({ t: 'to', a: peers.slice(0, 8), k, d }) : false; }
  whoAmI() { this.by = my.token ? account.name : null; this.out({ t: 'me', token: my.token }); this.note(); }
}

let hall = null;
/** the room for the trades between people, as src/net.js knows it from the artifact; null without a server. It never dies: a broken line comes back */
export const room = () => hall ||= Promise.resolve(served ? make() : null);
function make() {
  const net = new Online(), subs = new Set(), cache = new WeakMap(); net.start(); let me = null, snap = Object.freeze([]);
  /* the same object as long as nothing has changed: whoever listens reads only what is new */
  const card = o => { const mine = !!o.by && o.by === net.by; let c = cache.get(o); if (!c || c.presence !== o.presence || c.by !== o.by || c.isMe !== mine) cache.set(o, c = Object.freeze({ peer: o.peer, by: o.by, isMe: mine, sameTab: false, kind: 'viewer', guest: !o.by, presence: o.presence, updatedAt: net.now() })); return c; };
  const own = () => { const p = net.want(); if (!me || me.peer !== net.peer || me.by !== net.by || JSON.stringify(me.presence) !== JSON.stringify(p)) me = Object.freeze({ peer: net.peer, by: net.by, isMe: true, sameTab: true, kind: 'viewer', guest: !net.by, presence: p, updatedAt: net.now() }); return me; };
  const peers = () => snap = Object.freeze([...net.peer ? [own()] : [], ...[...net.people.values()].map(card)]);
  net.on('peers', c => { const L = peers(), of = k => c[k].map(p => net.people.get(p)).filter(Boolean).map(card); for (const f of [...subs]) net.call(f, { peers: L, joined: of('joined'), left: c.left.map(peer => ({ peer })), updated: of('updated') }); });
  return { onPeers(f) { subs.add(f); if (net.peer) queueMicrotask(() => { if (subs.has(f)) net.call(f, { peers: peers(), joined: [], left: [], updated: [] }); }); return () => subs.delete(f); }, presence(p) { if (!isObj(p) || !net.lay('room', p)) return Promise.reject({ code: 'invalid_argument' }); net.note(); return Promise.resolve(); }, connected: () => net.up, peers: () => snap };
}

// ---- accounts. join, login, logout, pass, pull and push all answer {ok: true, ...} or {ok: false, why: words for the player}, and never throw
const T = { token: 'phasai-token', name: 'phasai-name', rev: 'phasai-rev' }, mem = {};
const read = k => { try { return localStorage.getItem(T[k]); } catch { return mem[k] ?? null; } }, write = (k, v) => { mem[k] = v; try { v === null ? localStorage.removeItem(T[k]) : localStorage.setItem(T[k], v); } catch { /* a private window: as long as the page is open */ } };
/** what this browser knows of the stored saves: { name, rev: the version it has itself, late: something was not known to be stored, sid and n: which page sent the last one, and its how manieth it was } */
const memo = { get() { try { const q = JSON.parse(read('rev')); return q && q.name === account.name && Number.isSafeInteger(q.rev) ? q : null; } catch { return null; } }, set(rev, late, sid = my.sid || null, n = my.n) { write('rev', JSON.stringify({ name: account.name, rev, late, sid, n })); } };
const my = { token: served ? read('token') : null, sid: '', n: 0, /* the page that was open in this browser before this one */ prev: null, rev: 0, queue: null, busy: false, at: -1e9, timer: 0, fails: 0, jit: 1, leaving: false, rush: false, flight: null, held: null, stored: '', subs: new Set() };
/** name = who is logged in, or null. clash = { rev, saves } while another computer has stored something newer: nothing more is stored until settle() */
export const account = { name: served && my.token ? read('name') : null, clash: null,
  /** something is waiting to be stored */ get late() { return !!my.queue || my.busy; },
  /** fn(kind): 'in', 'out' logged in or out, also in another window; 'stored'; 'late' it does not get through and is tried again; 'old' this page is older than the save on the server; 'clash' */ on(fn) { my.subs.add(fn); return () => my.subs.delete(fn); },
  /** the game has put the saves of the last pull() into its own storage: from now on this browser has that version */ took() { if (this.name) memo.set(my.rev, false); },
  /** the end of a clash. true: what I play now replaces the newer one; false: I take the newer one (the game loads clash.saves, which this returns) */ settle(mine) { const c = this.clash; if (!c) return null; this.clash = null; my.rev = c.rev; if (mine) { if (my.held) { const s = my.held; my.held = null; push(s); } } else { my.held = null; memo.set(c.rev, false); } return c.saves; },
  join: (n, p) => join(n, p), login: (n, p) => login(n, p), logout: () => logout(), pass: (a, b) => pass(a, b), pull: () => pull(), push: s => push(s) };
const tell = kind => { for (const f of [...my.subs]) try { f(kind); } catch (e) { setTimeout(() => { throw e; }); } };
/** guilds and the central market (server/realm.mjs): { ok, ... } or { ok: false, why, sure: the server has really said no } */
export const call = async (path, body) => { if (!my.token || !account.name) return { ok: false, out: true, why: served ? 'เข้าสู่ระบบด้วยบัญชีก่อน จึงจะใช้ส่วนนี้ได้' : NONE }; const r = await ask('POST', path, body); if (r.status === 401) exit(); return r.ok ? r : { ...r, sure: r.status === 409 || r.status === 400 }; };
/** the pictures of some guilds, for whoever wants to see them: { id: { em, h, n } } */
export const crests = async ids => { if (!served) return {}; try { const r = await fetch(at('api/crest') + '?i=' + ids.join(), { cache: 'no-store', credentials: 'omit' }); return (await r.json()).crests || {}; } catch { return {}; } };
const NET = 'ติดต่อเซิร์ฟเวอร์ไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองใหม่', OUT = 'ยังไม่ได้เข้าสู่ระบบ', NONE = 'หน้านี้ไม่มีเซิร์ฟเวอร์ จึงยังใช้บัญชีไม่ได้';
async function ask(method, path, body, o = {}) {
  if (!served) return { ok: false, why: NONE }; const stop = new AbortController(), t = setTimeout(() => stop.abort(), 25000), token = o.token ?? my.token, h = {}; if (token) h.Authorization = 'Bearer ' + token; if (body !== undefined) h['Content-Type'] = 'application/json';
  try { const r = await fetch(at('api/' + path), { method, headers: h, body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body), keepalive: !!o.keepalive, cache: 'no-store', credentials: 'omit', signal: stop.signal }); let q = null; try { q = await r.json(); } catch { /* not from our server: a proxy that finds nobody behind it */ } if (r.ok && isObj(q)) return { ...q, ok: true, status: r.status }; return { ...(isObj(q) ? q : {}), ok: false, status: r.status, why: q?.why || (r.status >= 500 ? 'เซิร์ฟเวอร์ยังไม่พร้อม รอสักครู่แล้วลองใหม่' : NET) }; } catch { return { ok: false, status: 0, why: NET }; } finally { clearTimeout(t); } }
const enter = (r, fresh) => { if (!r.ok) return { ok: false, code: r.code, why: r.why }; my.token = r.token; account.name = r.name; account.clash = null; my.held = null; my.stored = ''; write('name', r.name); memo.set(0, true, null, 0); write('token', r.token); /* the token last: other windows read the rest as soon as it changes. What lies in this browser may be somebody else's: until the player has chosen it counts as made from nothing, so a page that is closed before that asks again */ my.rev = memo.get()?.rev ?? 0; one?.up && one.whoAmI(); tell('in'); return { ok: true, name: r.name }; };
const exit = () => { if (!account.name && !my.token) return; my.token = null; account.name = null; account.clash = null; my.held = null; const q = my.queue; my.queue = null; clearTimeout(my.timer); my.timer = 0; q?.done.forEach(f => f({ ok: false, why: OUT })); write('token', null); write('name', null); one?.up && one.whoAmI(); tell('out'); };
/** whoever plays without an account is known to the server by this browser alone. true = there is a token */
export const guest = async () => { if (my.token) return true; const r = await ask('POST', 'guest', {}, { token: '' }); if (!r.ok) return false; my.token = r.token; account.name = null; write('name', null); write('token', r.token); one?.up && one.whoAmI(); return true; };
export const join = async (name, pass) => enter(await ask('POST', 'join', { name, pass }, { token: account.name ? '' : undefined }), true);
export const login = async (name, pass) => enter(await ask('POST', 'login', { name, pass }, { token: '' }), false);
/** what still waits is stored first, if that is possible at all */
export async function logout() { if (!my.token) return { ok: true }; if (account.late && !account.clash) { const q = my.queue || my.flight, p = new Promise(r => q.done.push(r)); my.rush = true; pump(); await Promise.race([p, new Promise(r => setTimeout(r, 4000))]); } const token = my.token; exit(); if (token) await ask('POST', 'logout', undefined, { token }); return { ok: true }; }
/** a new password: other computers have to log in again */
export const pass = async (old, now) => { if (!my.token) return { ok: false, why: served ? OUT : NONE }; const r = await ask('POST', 'pass', { old, pass: now }); if (r.status === 401) exit(); return r.ok ? { ok: true } : { ok: false, code: r.code, why: r.why }; };
/** the stored saves: { ok, rev, saves: { me, lab }, same, late }. same = nobody else has stored anything since this browser did: what it has itself is as new or
 *  newer. late = this browser had something that did not get through. Whoever has pulled has seen it: the next push replaces it */
export async function pull() { if (!my.token) return { ok: false, why: served ? OUT : NONE }; const r = await ask('GET', 'save'); if (r.status === 401) exit(); if (!r.ok) return { ok: false, why: r.why, code: r.code }; const m = memo.get(); if (r.name && r.name !== account.name) { account.name = r.name; write('name', r.name); } my.rev = r.rev; account.clash = null;
  /* a page that is closed sends its last save and never hears the answer: the server says whose it was, or every start would look like a second computer */ const own = !!r.sid && m?.sid === r.sid, late = !!m?.late && !(own && r.n >= m.n); if (own) memo.set(r.rev, late, m.sid, m.n); return { ok: true, rev: r.rev, saves: r.saves, at: r.at, same: own || m?.rev === r.rev, late: late || (!own && m?.rev > r.rev) /* the server was set back to a backup: what is here is newer */ }; }
/** without the times, which are never the same */
const heart = s => JSON.stringify(Object.entries(s || {}).map(([k, v]) => [k, isObj(v) ? { ...v, d: 0 } : v]));
/** stores { me, lab }, soon: only the newest counts, not oftener than every ten seconds, and again and again until it is there. The answer comes when this one or a
 *  later one is stored, or when it cannot be */
export function push(saves) {
  if (!my.token) return Promise.resolve({ ok: false, why: served ? OUT : NONE }); if (account.clash) { my.held = saves; return Promise.resolve({ ok: false, clash: true, why: 'มีข้อมูลที่ใหม่กว่าจากอีกเครื่องหนึ่ง' }); } const text = JSON.stringify(saves), h = heart(saves); if (h === my.stored && !my.queue && !my.busy) return Promise.resolve({ ok: true, rev: my.rev });
  if (!my.sid) { my.sid = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => (b % 36).toString(36)).join(''); my.prev = memo.get()?.sid || null; leave(); } const done = my.queue?.done || []; my.queue = { text, h, done, n: ++my.n }; memo.set(memo.get()?.rev ?? my.rev, true); const p = new Promise(r => done.push(r)); if (my.leaving) my.rush = true; pump(); return p; }
const body = q => `{"rev":${Math.max(my.rev, memo.get()?.rev ?? 0)},"sid":"${my.sid}","n":${q.n},"saves":${q.text}}`;
async function pump() {
  if (my.busy || !my.queue || account.clash) return; const wait = my.rush ? 0 : my.at + (my.fails ? Math.min(60000, 2000 * 2 ** my.fails) * my.jit : 10000) - performance.now(); if (wait > 0) { my.timer ||= setTimeout(() => { my.timer = 0; pump(); }, wait); return; } clearTimeout(my.timer); my.timer = 0; my.rush = false;
  const q = my.flight = my.queue, name = account.name, b = body(q); my.queue = null; my.busy = true; my.at = performance.now(); my.jit = rnd(0.8, 1.3); q.kept = my.leaving && b.length < 60000 && size(b) < 60000 /* all that browsers let outlive a page */; const r = await ask('PUT', 'save', b, { keepalive: q.kept }); const late = my.flight !== q; /* a newer one was sent while this one was on its way: that one counts */ if (!late) { my.busy = false; my.flight = null; } if (account.name !== name) return q.done.forEach(f => f({ ok: false, why: OUT })); const end = a => q.done.forEach(f => f(a));
  if (late) { if (r.ok) end({ ok: true, rev: r.rev }); else if (my.queue || my.flight) (my.queue || my.flight).done.push(...q.done); else end({ ok: false, why: r.why }); return; }
  if (r.ok) { my.fails = 0; my.rev = r.rev; my.stored = q.h; memo.set(r.rev, !!my.queue); end({ ok: true, rev: r.rev }); tell('stored'); }
  else if (r.status === 401) { end({ ok: false, why: r.why }); exit(); }
  else if (r.status === 409 && r.sid && r.sid === my.prev) { /* no other computer: the last word of the page before this one, which came in after this one had begun. What is here went on from it */ my.rev = r.rev; if (my.queue) my.queue.done.push(...q.done); else my.queue = q; my.rush = true; }
  else if (r.status === 409) { /* the newest of mine is kept until somebody decides */ my.held = JSON.parse((my.queue || q).text); const a = { ok: false, clash: true, rev: r.rev, saves: r.saves, why: r.why }; end(a); my.queue?.done.forEach(f => f(a)); my.queue = null; my.rev = r.rev; account.clash = { rev: r.rev, saves: r.saves }; tell('clash'); }
  else if (r.status === 400 || r.status === 413) { end({ ok: false, why: r.why }); my.fails = 0; if (r.code === 'old') tell('old'); }
  else { my.fails = Math.min(6, my.fails + 1); if (my.queue) my.queue.done.push(...q.done); else my.queue = q; if (r.wait) my.jit = Math.max(1, r.wait * 1000 / (2000 * 2 ** my.fails)); tell('late'); }
  if (my.queue) pump(); }
/** the page is being left: what waits goes now, in a request that outlives the page. Whatever the game pushes in this last moment goes the same way */
function leave() { const go = () => { my.leaving = true; if (my.busy && (my.queue || !my.flight.kept)) { /* the one under way may die with the page: it is said again. The server knows it by its number */ my.busy = false; my.queue ||= { ...my.flight, done: [] }; } my.rush = true; pump(); }; addEventListener('pagehide', go); document.addEventListener('visibilitychange', () => { if (document.hidden) go(); else my.leaving = false; }); addEventListener('pageshow', () => { my.leaving = false; }); }
if (served) addEventListener('storage', e => { /* logged in or out in another window */ if (e.key !== T.token && e.key !== null) return; const t = read('token'); if (t === my.token) return; tell('moved'); if (!t) exit(); else { my.token = t; account.name = read('name'); my.rev = memo.get()?.rev ?? 0; account.clash = null; my.stored = ''; one?.up && one.whoAmI(); tell('in'); } });
