// Trading with real people. There is no server of our own: everybody who has the page open at the same moment shares a "room", in which each
// page keeps one small object about itself (presence) that all the others see. Everything here is written in that object and nothing else is
// ever sent, so a lost, late or doubled update does no harm: the next one says the whole truth again.
//
// What a page says about itself
//   { v, s: counts up, id: the traveller, name, sex, job, adv, lv, wear: [hat, mask, mouth, weapon, plus, shield, cloak, attire of items.js], land, at: [x, z], busy: 0 | 1 trading |
//     2 cannot, ask: { to: a page, k: a fresh word } | null, no: the word of the request it turned down,
//     deal: { n, offer: [coins, [key, how many], ...], lock, yes, bind, done, cant } | null, past: [n, ...] }
//
// A trade, step by step
//   1 ask     A trade starts when two pages ask each other. Its name n is made of both fresh words, so nothing said in an older trade fits it.
//   2 lock    = the seals of both offers as I see them. It counts only while both sides wrote down the very same pair: whoever changes an
//             offer, even in the same instant, makes another pair, and every lock and every yes falls. No room in the bag = cant, and no lock.
//   3 yes     = I agree, with a number that is new each time I agree. It can still be taken back.
//   4 bind    One of the two is the FIRST (the smaller traveller id), the other the SECOND. When both said yes to the same pair, the second
//             writes the trade into its journal and answers with the first one's number. From here the second waits and may not change its mind.
//   5 done    The first sees its own current number come back: it writes "done" into its journal, swaps, saves and says done. If it had changed
//             its mind before, the number does not match and nothing happens. The second sees done, swaps in the same way and says done.
//   So each side swaps once for each n (the journal remembers it over a reload), and the first is never in doubt.
//
// When somebody disappears
//   Before bind: nothing has happened, the trade is off. The first after done: it is through, and it keeps n in `past` for a day, until it has
//   heard that the other one is through as well. The second between bind and done is the only one who cannot know. It waits a little, then it
//   KEEPS ITS OWN THINGS and stays ready: as soon as the first is seen again within a day, `past` tells whether the trade counts, and then it is
//   carried out late (if the things are still there), or forgotten.
//   What is left without a server: the first is through and never comes back (or comes back when the things of the second are gone). Then what the
//   second would have given exists twice and what it would have got is lost. Nobody ends up with less than before without having got what was
//   agreed, which is why it is this way round. And a page that was tampered with can say it has things it never had: each side can only check that
//   such things exist, that they fit into the bag, and that its own half is right.
//
// On the game's own server
//   The two pages find each other, show their offers and lock them as above, but 4 and 5 are not theirs: each says its yes to the server, with both offers
//   as it sees them, and the server swaps for both in one step when it has two that fit (server/deal.mjs). So there is no first and no second, nothing is
//   ever in doubt, and no journal is needed.
//
// Everything heard is a stranger's word: read() lets through only known fields of the right kind and size.
import { later, every, drop } from './clock.js';
import { none, WIDE, fitOffer, covers, fitsIn, swap, seal, signed, SHELF, WANT } from './trade.js';
import { tidy, item, base, plus, fits, valid } from './items.js';
import { isJob, TOP } from './jobs.js';
import { WAYS } from './ways.js';
import { hairOf } from './hair.js';

export const V = 1, ASK = 30000;
import { TAG, title as guildName } from './clan.js';
import { partyOf } from './social.js';
const KEY = 'hd2d-barter', GRACE = 6000, WAIT = 25000, HOLD = 1200, DAY = 864e5, MANY = 300, KEEP = 24;
const ID = /^[a-z0-9]{8,24}$/, WORD = /^[a-z0-9]{6}$/, NAME = /^[a-z0-9]{12}$/, LAND = /^[a-z]{2,12}$/;
const str = (v, re) => typeof v === 'string' && re.test(v) ? v : null, int = (v, a, b) => Math.min(b, Math.max(a, Math.floor(typeof v === 'number' ? v : 0) || 0));
const word = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), b => (b % 36).toString(36)).join('');
const copy = o => ({ gold: o.gold, items: { ...o.items } });
/** an offer as it travels, and back */
const pack = o => [o.gold, ...Object.entries(o.items)];
const unpack = q => Array.isArray(q) ? fitOffer({ gold: q[0], items: Object.fromEntries(q.slice(1, 1 + WIDE).filter(e => Array.isArray(e) && typeof e[0] === 'string').map(e => [e[0], int(e[1], 0, 1e6)])) }) : null;
/** which things are not the same in two offers; 'gold' = the coins */
const changed = (a, b) => [...new Set([...Object.keys(a.items), ...Object.keys(b.items)])].filter(k => a.items[k] !== b.items[k]).concat(a.gold !== b.gold ? ['gold'] : []);
/** both offers on one line, the first one's in front, whoever writes it */
const pair = d => d.first ? `${seal(d.give)}~${seal(d.get)}` : `${seal(d.get)}~${seal(d.give)}`;

/** one page of the room, cleaned; null = nobody one could deal with */
/** a shop as somebody's page has heard of it, cleaned: { l: land, a: [x, z, heading], n: what the sign says, w: a stall of wood, L: [[key, how many, price], ...], W: the same for what its owner buys } */
const shopOf = q => { if (!q || typeof q !== 'object' || !str(q.l, LAND) || !Array.isArray(q.a) || q.a.length !== 3 || !q.a.every(v => Number.isFinite(v) && Math.abs(v) < 1e4)) return null; const rows = (R, most) => (Array.isArray(R) ? R : []).slice(0, most).filter(o => Array.isArray(o) && typeof o[0] === 'string' && o[0].length < 80 && valid(o[0]) && int(o[1], 0, 1e6) > 0 && int(o[2], 0, 1e12) > 0).map(o => [o[0], o[1], o[2]]), L = rows(q.L, SHELF), W = q.w === 1 ? rows(q.W, WANT) : []; return L.length || W.length ? { l: q.l, a: q.a.map(Number), n: signed(q.n), w: q.w === 1, L, W } : null; };
/** the room somebody has opened to talk in, as the server says it: { n: its name, c: how many are in it, m: how many may come } */
const roomOf = q => { const n = q && typeof q === 'object' && typeof q.n === 'string' ? [...q.n.replace(/\s+/g, ' ').trim()].slice(0, 40).join('') : ''; return n ? { n, c: int(q.c, 1, 99), m: int(q.m, 1, 99) } : null; };
export function read(p) {
  const q = p?.presence; if (!q || q.v !== V || p.kind === 'agent' || typeof p.peer !== 'string') return null; const id = str(q.id, ID); if (!id) return null;
  const job = isJob(q.job) ? q.job : null, high = !!job && q.adv === true && q.lv >= TOP /* a God: form and level, which the server vouches for */, W = Array.isArray(q.wear) ? q.wear : [], on = (i, slot) => { const I = typeof W[i] === 'string' && item(W[i]); return I && fits(W[i], slot) && base(W[i]) === W[i] && plus(W[i]) === 0 && (!I.cls || I.cls === (job || 'novice')) && (!I.adv || q.adv === true) && (!I.god || high) ? W[i] : null; }, worn = [on(1, 'mask'), on(2, 'mouth')], wing = [worn[1], worn[0]].find(k => item(k)?.wing) || null, [mask, mouth] = worn.map(k => item(k)?.wing ? null : k), at = Array.isArray(q.at) && q.at.length === 2 && q.at.every(v => Number.isFinite(v) && Math.abs(v) < 1e4) ? q.at : null, D = q.deal, offer = D && typeof D === 'object' ? unpack(D.offer) : null, n = offer && str(D.n, NAME), k = q.ask && typeof q.ask === 'object' ? str(q.ask.k, WORD) : null;
  return { peer: p.peer, by: typeof p.by === 'string' ? p.by : null, s: int(q.s, 0, 1e15), id, name: tidy(typeof q.name === 'string' ? q.name : ''), sex: q.sex === 'f' ? 'f' : 'm', job, adv: !!job && q.adv === true, lv: int(q.lv, 1, TOP), look: { sex: q.sex === 'f' ? 'f' : 'm', ...hairOf(q), job, adv: !!job && q.adv === true, god: high, hat: on(0, 'hat') || on(0, 'overhat'), mask, mouth, wing, arm: on(3, 'arm'), shield: on(5, 'shield'), cape: on(6, 'cape'), dress: !job && ['s', 'b', 'sb'].includes(W[7]) ? W[7] : '', plus: int(W[4], 0, 10), ...(item(wing)?.legend ? { way: q.adv === true ? int(q.way, 0, WAYS[job]?.length || 0) : 0 } : {}) }, way: job && q.adv === true ? int(q.way, 0, WAYS[job].length) : 0, ex: int(q.ex, 0, 3), land: str(q.land, LAND), at, busy: int(q.busy, 0, 2), pt: partyOf(q.pt), guild: q.g && typeof q.g === 'object' && str(q.g.i, TAG) && guildName(q.g.n) ? { i: q.g.i, n: guildName(q.g.n), l: int(q.g.l, 1, 10), r: int(q.g.r, 0, 2), h: str(q.g.h, /^[a-z0-9]{1,8}$/) || '0' } : null,
    ask: k && typeof q.ask.to === 'string' ? { to: q.ask.to, k } : null, no: str(q.no, WORD), past: (Array.isArray(q.past) ? q.past : []).slice(0, 8).filter(e => str(e, NAME)),
    shop: shopOf(q.shop), room: roomOf(q.rm), deal: n ? { n, offer, lock: typeof D.lock === 'string' && D.lock.length < 1400 /* eight things a side, the best of the best with two crystals and the mark of its maker in each */ ? D.lock : null, yes: int(D.yes, 0, 1e6), bind: int(D.bind, 0, 1e6), done: int(D.done, 0, 1e6), cant: D.cant === 1 } : null }; }

/** what this browser remembers of its trades: { n, me, who, by, name, first, give, get, at, state: 'bound' | 'free' (in doubt) | 'done' | 'void', sure: the
 *  other one is known to be through, ack: the other one knows that I am } */
class Book {
  constructor(store) { this.store = store; this.mem = []; }
  all() { let L; try { L = JSON.parse(this.store().getItem(KEY) || '[]'); } catch { return this.mem; } return (Array.isArray(L) ? L : []).slice(-KEEP * 2).map(e => { const give = fitOffer(e?.give), get = fitOffer(e?.get); return give && get && str(e.n, NAME) && str(e.me, ID) && str(e.who, ID) && Number.isFinite(e.at) && ['bound', 'free', 'done', 'void'].includes(e.state) ? { n: e.n, me: e.me, who: e.who, by: typeof e.by === 'string' ? e.by : null, peer: typeof e.peer === 'string' ? e.peer : null, name: tidy(e.name), first: e.first === true, give, get, at: e.at, state: e.state, sure: e.sure === true, ack: e.ack === true } : null; }).filter(Boolean); }
  put(e) { const L = this.all().filter(q => q.me !== e.me || q.n !== e.n); L.push(e); while (L.length > KEEP) { const i = L.findIndex(q => q.state === 'void' || (q.state === 'done' && q.ack)); L.splice(Math.max(0, i), 1); } this.mem = L; try { this.store().setItem(KEY, JSON.stringify(L)); } catch { /* a private window: then only as long as the page is open */ } }
  state(e) { return this.all().find(q => q.me === e.me && q.n === e.n)?.state; }
}

export class Net {
  /** o: { use() -> promise of the room or null, me() -> { id, name, sex, job, adv, lv, wear, land, x, z } or null when nobody may be seen, T() the traveller,
   *  keep() store the traveller now, led() does a server hold the travellers, ready() has it said how things stand since the line is there, ask(q, then) a word to it about a trade, news(kind, data) something the player should hear of, store() the storage, k: all times are multiplied by it } */
  constructor(o) { Object.assign(this, { o, k: o.k || 1, room: null, state: 'wait', on: false, peer: null, peers: [], dirty: false, cache: new Map(), list: [], asks: [], mine: null, no: null, deal: null, id: null, twin: false, s: 0, sent: {}, back: 0, mute: new Map(), used: new Set(), owed: [], past: [], pastT: -1e9, spot: null, spotT: -1e9, soonT: 0 }); this.book = new Book(o.store || (() => localStorage)); }
  /** asks for the room, once. It may take a minute until the answer is no */
  async open() { if (this.opened) return; this.opened = true; let room = null; try { room = await this.o.use(); } catch { /* the same as no */ } if (!room) { this.state = 'none'; return; } this.room = room; this.state = 'on'; const dead = () => { if (this.deal) this.doubt('gone'); this.state = 'none'; this.on = false; this.room = null; drop(this.timer); this.drop(); this.list = this.asks = []; }; room.onPeers(({ peers }) => { this.peers = peers; this.dirty = true; this.soon(60 * this.k); }, dead); if (this.room) this.timer = every(() => this.tick(), Math.max(4, 250 * this.k)); }
  get led() { return !!this.o.led?.(); }
  soon(ms = 0) { this.soonT ||= later(() => { this.soonT = 0; this.tick(); }, ms); }

  // ---- what the player does
  /** requests that wait for an answer: [{ who, until }] */
  get calls() { const now = performance.now(); return this.asks.filter(a => now < a.until); }
  /** can I trade with real people right now */
  get able() { return !!this.room && this.on && !!this.id && !!this.peer && !this.twin; }
  ask(peer) { const w = this.list.find(q => q.peer === peer), now = performance.now(); if (this.deal?.done) this.end(); if (!w || !this.able || this.deal || w.busy) return false; this.mine = { to: peer, k: word(), who: w, until: now + ASK * this.k }; this.soon(); return true; }
  unask() { if (!this.deal) this.mine = null; this.soon(); }
  accept(peer) { const a = this.calls.find(q => q.who.peer === peer); if (this.deal?.done) this.end(); if (!a || !this.able || this.deal) return false; this.mine = { to: peer, k: word(), who: a.who, until: performance.now() + ASK * this.k }; this.soon(); return true; }
  /** not now; whoever keeps asking is not heard for longer and longer */
  decline(peer) { const a = this.asks.find(q => q.who.peer === peer); if (!a) return; const m = this.mute.get(peer) || { n: 0 }; this.mute.set(peer, { ...m, n: m.n + 1, until: performance.now() + 15000 * this.k * 2 ** Math.min(8, m.n) }); this.no = a.k; this.used.add(a.k); this.asks = this.asks.filter(q => q !== a); this.soon(); }
  /** is my side fixed */
  get fixed() { const d = this.deal; return !d || !!d.bind || !!d.done; }
  offer(o) { const d = this.deal, q = fitOffer(o); if (this.fixed || !q) return false; d.give = q; d.lock = null; d.yes = 0; this.unsay(); this.soon(); return true; }
  lock() { const d = this.deal; if (this.fixed || !d.met || d.cant || d.theyCant || performance.now() < d.hold || !(d.give.gold || d.get.gold || Object.keys({ ...d.give.items, ...d.get.items }).length)) return false; d.lock = pair(d); this.soon(); return true; }
  unlock() { const d = this.deal; if (this.fixed) return false; d.lock = null; d.yes = 0; this.unsay(); this.soon(); return true; }
  yes() { const d = this.deal; if (this.fixed || !d.lock || !d.theyLock) return false; d.yes = ++d.r; if (this.led) this.vow(); this.soon(); return true; }
  /** my yes for the server, to exactly these two offers. It holds there for a while only, so it is said again as long as the other one is willing, too */
  vow() { const d = this.deal, S = d.lock; d.said = performance.now(); this.o.ask({ do: 'yes', n: d.n, to: d.who.peer, give: copy(d.give), get: copy(d.get) }, r => { if (r?.done) return this.dealt(d.n, r.give, r.get); if (this.deal !== d || d.done || d.lock !== S || !d.yes || r?.ok) return; d.said = 0; d.lock = null; d.yes = 0; this.o.news('not', { who: d.who, why: r?.why || '' }); this.soon(); }); }
  /** what I agreed to a moment ago holds no longer */
  unsay() { const d = this.deal; if (!d?.said) return; d.said = 0; this.o.ask({ do: 'no', n: d.n }, () => { }); }
  /** the server has swapped: my things are what they are now */
  dealt(n, give, get) { const d = this.deal, on = d?.n === n && !d.done; if (this.last === n) return; this.last = n; const e = { ...(on ? this.entry(d, 'done') : { n, name: '' }), give, get, ack: true }; if (on) { d.e = e; d.said = 0; d.bind = d.done = 1; d.doneT = performance.now(); } this.o.keep(); this.o.news('done', { e, late: !on }); this.soon(); }
  /** I do not want to go on. Once bound, the trade finds its end without me looking */
  quit() { const d = this.deal; if (!d) return this.unask(); if (d.bind && !d.done) d.quiet = true; else this.end(); this.soon(); }

  // ---- the round: read, act, say
  tick() {
    if (!this.room) return; const me = this.o.me(), now = performance.now(); this.on = !!this.room.connected() && (!this.o.ready || !!this.o.ready()) /* or the empty table of the other one is seen before the word that the swap is done */;
    if ((me?.id || null) !== this.id) { this.drop(); this.id = me?.id || null; this.pastT = this.spotT = -1e9; this.owed = this.id ? this.book.all().filter(e => e.me === this.id && (e.state === 'bound' || e.state === 'free')) : []; this.dirty = true; } if (this.led) this.owed = [];
    if (this.dirty) this.look(); if (me) { this.invite(now); if (this.deal) this.step(now); if (this.owed.length && this.on && !this.twin) this.late(now); } this.tell(me, now); }
  /** who is here. Only what changed is read again, and at most so and so many, however fast somebody talks */
  look() { this.dirty = false; const L = [], seen = new Set(); let twin = false; for (const p of this.peers.slice(0, MANY)) { if (p.sameTab) { this.peer = p.peer; continue; } seen.add(p.peer); let c = this.cache.get(p.peer); if (!c || c.raw !== p.presence) { let w = null; try { w = read(p); } catch { /* rubbish */ } c = { raw: p.presence, w: w && c?.w && w.s < c.w.s ? c.w /* an older word that came late */ : w }; this.cache.set(p.peer, c); } if (!c.w) continue; if (c.w.id === this.id) twin ||= !!p.isMe; else L.push(c.w); } for (const k of this.cache.keys()) if (!seen.has(k)) { this.cache.delete(k); this.mute.delete(k); } this.list = L; this.twin = twin; }
  invite(now) {
    const m = this.mine, old = this.asks; this.asks = [];
    for (const w of this.twin ? [] : this.list) { if (!this.peer || w.ask?.to !== this.peer || this.used.has(w.ask.k)) continue; if (m?.to === w.peer) { if (!this.deal) this.start(w, now); continue; } if (now < this.mute.get(w.peer)?.until) continue; let a = old.find(q => q.k === w.ask.k && q.who.peer === w.peer); if (!a) { a = { k: w.ask.k, until: now + ASK * this.k }; const q = this.mute.get(w.peer) || { n: 0, until: 0 }; if (!this.deal && !(now < q.heard)) { q.heard = now + ASK / 2 * this.k; this.mute.set(w.peer, q); this.o.news('ask', w); } } a.who = w; this.asks.push(a); }
    if (!m || this.deal) return; const w = this.list.find(q => q.peer === m.to), why = this.twin ? 'twin' : !w ? 'gone' : w.no === m.k ? 'no' : w.busy ? (w.busy === 2 ? 'no' : 'busy') : now > m.until ? 'late' : ''; if (why) { this.mine = null; this.o.news('off', { why, who: m.who }); } }
  start(w, now) { const m = this.mine, first = this.id < w.id; this.deal = { n: first ? m.k + w.ask.k : w.ask.k + m.k, k: w.ask.k, who: w, first, give: none(), get: none(), seen: seal(none()), lock: null, yes: 0, r: 0, bind: 0, done: 0, cant: false, theyLock: false, theyYes: false, theyCant: false, met: false, since: now, hold: 0, lost: 0, e: null, quiet: false }; if (this.used.size > 400) this.used.clear(); this.o.news('open', this.deal); }
  /** the trade is over for this page; why = what the player is told */
  end(why) { const d = this.deal; if (!d) return; this.unsay(); this.used.add(d.k); this.deal = this.mine = null; if (why && !d.quiet) this.o.news('end', { why, who: d.who }); }
  /** nobody knows how it ended: my things stay with me, and the journal stays open */
  doubt(why) { const d = this.deal; if (d.bind && !d.done) { d.e.state = 'free'; this.book.put(d.e); this.owed.push(d.e); d.quiet = false; this.end('unsure'); } else this.end(d.done ? '' : why); }
  /** at once and without a word: another traveller, or none */
  drop() { const d = this.deal; if (d) d.quiet = true; if (d?.bind && !d.done) { d.e.state = 'free'; this.book.put(d.e); this.owed.push(d.e); } this.end(); this.mine = null; this.asks = []; }

  step(now) {
    const d = this.deal, w = this.on && this.list.find(q => q.peer === d.who.peer); if (!w) { d.lost ||= now; if (now - d.lost > GRACE * this.k) this.doubt('gone'); return; } d.lost = 0; if (this.twin && !d.bind) return this.end('twin');
    if (w.id !== d.who.id || w.ask?.to !== this.peer || w.ask.k !== d.k) return this.shut(w);
    const t = w.deal?.n === d.n ? w.deal : null; if (!t) { if (d.met) this.shut(w); else if (now - d.since > GRACE * 2 * this.k) this.end('gone'); return; } d.met = true;
    if (d.done) { if (d.first && t.done) this.ack(d.e); if (now - d.doneT > (d.e.ack ? 1500 : WAIT) * this.k) this.end(); return; }
    const s = seal(t.offer); if (s !== d.seen) { const keys = changed(d.get, t.offer), was = !!d.lock; d.get = t.offer; d.seen = s; d.hold = now + HOLD * this.k; if (d.bind) this.loose(); d.lock = null; d.yes = 0; this.unsay(); this.o.news('change', { keys, was }); }
    const S = pair(d); d.theyLock = t.lock === S; d.theyYes = d.theyLock && t.yes > 0; d.theyCant = t.cant;
    if (d.bind) { if (t.done === d.bind) this.through(); else if (!d.theyLock || t.yes !== d.bind) { this.loose(); d.lock = null; d.yes = 0; } else if (now - d.boundT > WAIT * this.k) this.doubt(); return; }
    const T = this.o.T(); d.cant = !covers(T, d.give) || !fitsIn(T, d.get, d.give); if (d.cant || d.lock !== S) { d.lock = null; d.yes = 0; this.unsay(); } if (!d.yes || !d.theyYes) return; if (this.led) { if (now - d.said > 3000 * this.k) this.vow(); return; }
    if (!d.first) { d.e = this.entry(d, 'bound'); this.book.put(d.e); d.bind = t.yes; d.boundT = now; }
    else if (t.bind === d.yes) { d.e = this.entry(d, 'done'); d.done = d.yes; d.doneT = now; this.pastT = -1e9; this.book.put(d.e); swap(T, d.give, d.get, d.who.name); this.o.keep(); this.o.news('done', { e: d.e, late: false }); } }
  entry(d, state) { return { n: d.n, me: this.id, who: d.who.id, by: d.who.by, peer: d.who.peer, name: d.who.name, first: d.first, give: copy(d.give), get: copy(d.get), at: Date.now(), state, sure: false, ack: false }; }
  /** the first one took its yes back before my word reached it */
  loose() { const d = this.deal; d.e.state = 'void'; this.book.put(d.e); d.bind = 0; d.e = null; d.quiet && this.end(); }
  /** the first one is through: now me */
  through() { const d = this.deal; d.e.sure = true; const r = this.settle(d.e); if (r) { d.done = d.bind; d.doneT = performance.now(); if (r === true) this.o.news('done', { e: d.e, late: false }); } else { d.e.state = 'free'; this.book.put(d.e); this.owed.push(d.e); this.end(); this.o.news('owed', { e: d.e }); d.e.told = true; } }
  /** they closed the table */
  shut(w) { const d = this.deal; if (d.done) this.end(); else if (!d.bind) this.end('left'); else if (w.past.includes(d.n)) { this.through(); this.end(); } else { this.loose(); this.end('left'); } }
  ack(e) { if (!e.ack) { e.ack = true; this.book.put(e); this.pastT = -1e9; } }
  /** my half of a trade that counts, once and never again: true = now, 'old' = it was done before, false = not possible at the moment */
  settle(e) { const T = this.o.T(); if (e.me !== this.id) return false; if (this.book.state(e) === 'done') { e.state = 'done'; return 'old'; } if (!covers(T, e.give) || !fitsIn(T, e.get, e.give)) return false; e.state = 'done'; this.book.put(e); swap(T, e.give, e.get, e.name); this.o.keep(); this.pastT = -1e9; return true; }
  /** the pages that may speak for the other side of a trade: the very page as long as it is here, else those with the same id (and the same account, where the platform tells it) */
  theirs(e) { const L = this.list.filter(q => q.id === e.who && (!e.by || !q.by || e.by === q.by)), p = L.filter(q => q.peer === e.peer); return p.length ? p : L; }
  /** trades that stayed open: has the other one come back, and what does it say */
  late(now) { for (const e of this.owed) { if (Date.now() - e.at > DAY) { e.state = 'void'; this.book.put(e); continue; } if (!e.sure) { const L = this.theirs(e); /* a page of theirs that crashed is still here for a while, and knows nothing */ if (!L.length || this.deal?.n === e.n) continue; if (L.some(w => w.past.includes(e.n) || (w.deal?.n === e.n && w.deal.done))) { e.sure = true; this.book.put(e); } else if (L.some(w => w.deal?.n === e.n)) continue; else { e.seen ||= now; if (now - e.seen > 60000 * this.k) { e.state = 'void'; this.book.put(e); } continue; } } const r = this.settle(e); if (r === true) this.o.news('done', { e, late: true }); else if (!r && !e.told) { e.told = true; this.o.news('owed', { e }); } } this.owed = this.owed.filter(e => e.state === 'bound' || e.state === 'free'); }
  /** writes down what changed about me; nothing at all is said of a trial traveller */
  tell(me, now) {
    if (now - this.spotT > 3000 * this.k) { this.spotT = now; this.spot = me && [Math.round(me.x), Math.round(me.z)]; } if (now - this.pastT > 5000 * this.k) { this.pastT = now; const t = Date.now(), L = this.id ? this.book.all().filter(e => e.me === this.id && e.state === 'done' && !e.ack && t - e.at < (e.first ? DAY : 120000)) : []; for (const e of L) if (e.first && this.theirs(e).some(q => q.past.includes(e.n))) this.ack(e); this.past = L.filter(e => !e.ack).slice(-6).map(e => e.n); }
    const d = this.deal, q = me ? { v: V, id: me.id, name: me.name, sex: me.sex, hair: me.hair || 0, hue: me.hue || 0, job: me.job, adv: !!me.adv, lv: me.lv, way: me.way || 0, ex: me.ex || 0, wear: me.wear, land: me.land, at: this.spot, busy: this.twin || me.away ? 2 : d && !d.done ? 1 : 0, ask: this.mine && { to: this.mine.to, k: this.mine.k }, no: this.no, deal: d && { n: d.n, offer: pack(d.give), lock: d.lock, yes: d.yes, bind: d.bind, done: d.done, cant: d.cant ? 1 : 0 }, past: this.past } : { v: null, id: null, name: null, sex: null, hair: null, hue: null, job: null, adv: null, lv: null, way: null, ex: null, wear: null, land: null, at: null, busy: null, ask: null, no: null, deal: null, past: null };
    if (now < this.back) return; const patch = {}; let any = false; for (const k in q) { const s = JSON.stringify(q[k] ?? null); if (s !== (this.sent[k] ?? 'null')) { patch[k] = q[k] ?? null; this.sent[k] = s; any = true; } } if (!any) return; patch.s = ++this.s;
    Promise.resolve(this.room.presence(patch)).catch(() => { for (const k in this.sent) this.sent[k] = ''; /* say it all again */ this.back = performance.now() + 1000 * this.k; }); }
}
