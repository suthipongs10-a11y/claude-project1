// Diamonds: what somebody has of them, what he buys with them, and how they come to him. They are worth real money, so only this server knows how many there are:
// they stand beside the traveller in the same file as his bag (h.post), and a purchase is one writing of that file, or none.
//
// They come in two ways, both by the hand of the owner (somsee.html): a top-up for one account, or a card with a code that somebody types in. Either is first written
// into cash.json with a name of its own; his book remembers which of these names it has had. So each counts once, wherever the machine stops, and also when he is away.
// A payment service would do the same as the owner's page: call top() with a name of its own for the payment.
//
// While the game is being tried out everybody with an account may take some once (TRIAL in premium.js). Nobody paid for those: they are counted by themselves, never as income.
//
// To the game:  { t: 'a', a: 'cash', v: [{ do: 'look' } | { do: 'trial' } | { do: 'buy', id, n, c, v: what a service needs to know }] }, { t: 'd', ev: [{ t: 'cash', n, dia }] }. Cards go where the coupons go (somsee.mjs).
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { No } from './accounts.mjs';
import { words } from './hall.mjs';
import { Bucket } from './limits.mjs';
import { dayOf } from './count.mjs';
import { tidy } from '../src/items.js';
import { advert, NO_SIGN } from '../src/ads.js';
import { hairOf } from '../src/hair.js';
import { seatsOf } from '../src/cast.js';
import { widen } from '../src/jobs.js';
import { good, costOf, FULL, owned, torn, parts, titleOf, upTo, TRIAL } from '../src/premium.js';

const own = (o, k) => Object.hasOwn(o, k), isObj = v => typeof v === 'object' && v !== null && !Array.isArray(v), int = (n, a, b) => Number.isSafeInteger(n) && n >= a && n <= b, id8 = () => crypto.randomBytes(8).toString('hex'), num = n => Number(n).toLocaleString('en-US'), bad = s => { throw new No(400, 'bad', s); };
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', CARD = /^[A-HJ-NP-Z2-9]{12}$/, OP = /^[\w-]{8,40}$/, MIN = 60e3, DAY = 864e5, PURSE = 1e7 /* so many somebody can have */, MOST = 1e6 /* of one top-up */, TOPS = 5000, WAYS = ['date', 'on', 'off'], no = why => ({ ok: false, why });
const card = () => Array.from(crypto.randomBytes(12), b => LETTERS[b % 32]).join(''), shown = c => c.match(/.{4}/g).join('-');
/** a card as it was typed: capital letters, no signs in between; '' = this is none */
export const cardOf = s => { const c = typeof s === 'string' && s.length < 60 ? s.toUpperCase().replace(/[^A-Z0-9]/g, '') : ''; return CARD.test(c) ? c : ''; };

export class Cash {
  /** o: { dir, accounts, game, count, tally, log } */
  constructor(o) { this.o = o; this.file = path.join(o.dir, 'cash.json'); this.wait = []; this.q = null; this.codes = new Map() /* code -> [its batch, its row] */; }
  async open() {
    let q = {}; try { q = JSON.parse(await fs.readFile(this.file, 'utf8')); if (!isObj(q)) q = {}; } catch (e) { if (e.code !== 'ENOENT') { this.o.log('cash.json could not be read and was put aside: ' + e.message); await fs.rename(this.file, `${this.file}.bad-${Date.now()}`); } }
    const L = k => Array.isArray(q[k]) ? q[k].filter(isObj) : [], O = k => isObj(q[k]) ? q[k] : {}; this.q = { trial: { way: WAYS.includes(O('trial').way) ? q.trial.way : 'date', n: int(O('trial').n, 0, 1e9) ? q.trial.n : 0, dia: int(O('trial').dia, 0, 1e15) ? q.trial.dia : 0 }, shut: q.shut === true, tops: L('tops'), cards: L('cards').filter(b => Array.isArray(b.L)), sold: O('sold'), days: O('days'), sum: { in: 0, out: 0, ...O('sum') } }; for (const b of this.q.cards) for (const r of b.L) this.codes.set(r[0], [b, r]); return this; }
  keep() { return new Promise((ok, no) => { this.wait.push([ok, no]); this.write(); }); }
  async write() { if (this.busy || !this.wait.length) return; this.busy = true; const W = this.wait; this.wait = []; try { await this.o.accounts.put(this.file, JSON.stringify(this.q)); W.forEach(w => w[0]()); } catch (e) { W.forEach(w => w[1](e)); } this.busy = false; this.write(); }
  soon() { return this.keep().catch(e => this.o.log('cash: ' + e.message)); }
  later() { this.lateT ||= setTimeout(() => { this.lateT = 0; this.soon(); }, 3000).unref(); }
  async close() { clearTimeout(this.lateT); await this.soon(); }
  /** the numbers of a day, for the owner. k: in, out */
  day(k, n) { const d = dayOf(Date.now()), D = this.q.days[d] ||= { in: 0, out: 0, buys: 0 }; D[k] += n; if (k === 'out') D.buys++; this.q.sum[k] += n; const L = Object.keys(this.q.days); if (L.length > 800) delete this.q.days[L.sort()[0]]; this.later(); }

  // ---- on the side of the game
  get acts() { return { cash: (g, h, q) => { if (!isObj(q)) return no('คำสั่งไม่ถูกต้อง'); if (!(h.cashes ||= new Bucket(4, 30)).may()) return no('ถี่เกินไป รอสักครู่'); return q.do === 'look' ? this.look(h) : q.do === 'buy' ? this.buy(h, q) : q.do === 'trial' ? this.trial(h) : no('คำสั่งไม่ถูกต้อง'); } }; }
  look(h) { const P = h.post; return { ok: true, dia: P.dia, have: P.have, buys: P.buys.slice(-10).reverse(), name: !!h.name, ...this.gift(h), ...(this.q.shut ? { shut: 1 } : {}) }; }
  /** may they be taken now? */
  get giving() { const { way } = this.q.trial; return way === 'on' || way === 'date' && Date.now() >= TRIAL.from; }
  /** what his window says of them: how many, whether they can be taken, since when if not yet, and whether he has had his */
  gift(h) { const { way } = this.q.trial, got = h.post.have.includes('trial'); return way === 'off' && !got ? {} : { trial: { n: TRIAL.n, ...(got ? { got: 1 } : this.giving ? { on: 1 } : { from: TRIAL.from }) } }; }
  /** once for an account, whoever of it is played: its purse remembers it */
  trial(h) { const P = h.post, T = this.q.trial; if (this.q.shut) return no('ร้านเพชรปิดชั่วคราว'); if (P.have.includes('trial')) return no('บัญชีนี้รับเพชรทดสอบไปแล้ว'); if (!this.giving) return no('ตอนนี้ยังรับเพชรทดสอบไม่ได้'); if (!h.name) return no('ต้องสมัครบัญชีก่อนจึงจะรับเพชรทดสอบได้'); if (P.dia + TRIAL.n > PURSE) return no('มีเพชรมากเกินไปแล้ว');
    P.have.push('trial'); P.dia += TRIAL.n; h.dirty = true; T.n++; T.dia += TRIAL.n; this.later(); this.o.log(`trial: ${h.name} ${h.id.slice(0, 8)} took ${TRIAL.n}, has ${P.dia}`); return { ok: true, dia: P.dia, have: P.have, ...this.gift(h) }; }
  /** c = what the page said it costs, all together: nobody ever pays more than he was shown */
  buy(h, { id, n = 1, c, v }) {
    const P = h.post, t = h.t, q = typeof id === 'string' ? good(id) : null; if (this.q.shut) return no('ร้านเพชรปิดชั่วคราว'); if (!q || !int(n, 1, upTo(q)) || q.id === 'crest') return no('ร้านไม่มีของนี้แล้ว โหลดหน้านี้ใหม่ก่อน'); if (owned(t, q, P.have)) return no(q.sole ? 'แพ็กนี้ซื้อได้ครั้งเดียว และซื้อไปแล้ว' : q.most ? FULL[q.id] : 'มีชิ้นนี้อยู่แล้ว'); if (torn(t, q, P.have)) return no('มีบางชิ้นของชุดนี้แล้ว ซื้อเฉพาะชิ้นที่ยังขาดได้'); const cost = costOf(q, P.have) * n; if (cost !== c) return no('ราคาเปลี่ยนไปแล้ว โหลดหน้านี้ใหม่ก่อน'); if (P.dia < cost) return no('เพชรไม่พอ'); if (q.care) return this.care(h, q, cost, isObj(v) ? v : {});
    const items = q.items.map(([k, m]) => [k, m * n]); if (!this.o.som.room(h, items, 0)) return no('ที่เก็บเต็มแล้ว ทำที่ว่างในกระเป๋าหรือคลังก่อน'); /* from here on nothing can stop it half-way, and the file is written at once (hero.mjs, act) */ if (q.once) for (const i of parts(q)) if (!P.have.includes(i)) P.have.push(i); if (q.sole) P.have.push(q.id); this.paid(h, q.id, n, cost); const home = this.o.som.grant(h, items, 0, 'cash');
    return { ok: true, dia: P.dia, have: P.have, items, ...(home ? { home: 1 } : {}) }; }
  /** they leave his purse, and all the books hear of it. Also for what is sold elsewhere: the crest of a guild (deal.mjs) */
  paid(h, id, n, cost) { const P = h.post; P.dia -= cost; P.buys.push([Date.now(), id, n, cost]); if (P.buys.length > 60) P.buys.shift(); h.dirty = true; if (cost) { const s = this.q.sold[id] ||= [0, 0]; s[0] += n; s[1] += cost; this.day('out', cost); this.o.count.add('diaout', cost); } this.o.log(`shop: ${h.name || 'guest'} ${h.id.slice(0, 8)} bought ${id} x${n} for ${cost}, has ${P.dia}`); }
  /** something is done for him: other hair, another name, one more slot for a traveller, one more page for the buttons of all of them */
  care(h, q, cost, v) {
    const P = h.post, t = h.t, more = {}; if (q.id === 'hair') { const { hair, hue } = hairOf(v); if (!hair) return no('เลือกทรงผมก่อน'); if (hair === t.hair && hue === t.hue) return no('ทรงและสีนี้ใช้อยู่แล้ว'); t.hair = hair; t.hue = hue; }
    else if (q.id === 'name') { const s = typeof v.name === 'string' ? tidy(v.name, '') : ''; if (!s || !/[\p{L}\p{N}]/u.test(s)) return no('ใส่ชื่อใหม่ก่อน'); if (s === t.name) return no('ใช้ชื่อนี้อยู่แล้ว'); if (advert(s, this.o.game.guard?.bad)) return no(NO_SIGN); this.o.log(`name: ${h.name || 'guest'} ${h.id.slice(0, 8)} ${JSON.stringify(t.name)} -> ${JSON.stringify(s)}`); t.name = s; }
    else if (q.id === 'seat') { P.have.push('seat'); if (h.cast) while (h.cast.L.length < seatsOf({ me: { t, post: P } })) h.cast.L.push(null); more.seats = h.cast?.L.length; } else if (q.id === 'page') { P.have.push('page'); widen(t, P.have.filter(i => i === 'page').length); } else return no('ร้านไม่มีของนี้แล้ว โหลดหน้านี้ใหม่ก่อน');
    this.paid(h, q.id, 1, cost); this.o.game.show(h); return { ok: true, dia: P.dia, have: P.have, ...more }; }

  // ---- how they come to him
  /** a top-up. op = its name: the same one twice is one. Returns its row; it is on the disk when this comes back */
  async top({ op = id8(), to, who, dia, note = '', by = '' }) { const had = this.q.tops.find(e => e.id === op); if (had) return had; const e = { id: op, to, who, dia, note, by, at: Date.now(), got: 0 }; this.q.tops.push(e); while (this.q.tops.length > TOPS) { const i = this.q.tops.findIndex(e => e.got); if (i < 0) break; this.q.tops.splice(i, 1); } try { await this.keep(); } catch (x) { this.q.tops = this.q.tops.filter(o => o !== e); throw x; } this.day('in', dia); this.o.count.add('diain', dia); const h = this.o.game.heroes.get(to); if (h?.t) this.credit(h); return e; }
  /** all that waits for him. His own book knows which of them it has had */
  credit(h, quiet) {
    const P = h.post, L = this.q.tops.filter(e => !e.got && e.to === h.id); if (!L.length) return; let sum = 0; for (const e of L) if (!P.tops.includes(e.id)) { const n = Math.max(-P.dia, Math.min(PURSE - P.dia, e.dia)) /* a correction takes no more than there is */; P.dia += n; P.sum = Math.max(0, P.sum + n); P.tops.push(e.id); if (P.tops.length > 200) P.tops.shift(); sum += n; } h.dirty = true;
    this.o.game.store(h, true).then(r => { if (r === false) return; for (const e of L) e.got = Date.now(); this.later(); }, () => { }); const w = h.p?.line?.wire; if (sum) if (w && !w.shut && !quiet) h.push({ ev: [{ t: 'cash', n: sum, dia: P.dia }] }); else h.paid = (h.paid || 0) + sum; /* nobody hears it now: he is told when he is back (begun) */ }
  begin(h) { this.credit(h, true); }
  /** his page has him now: it may tell him what came while he was away */
  begun(h) { if (h.paid) h.push({ ev: [{ t: 'cash', n: h.paid, dia: h.post.dia }] }); h.paid = 0; }
  moved(from, to) { let n = 0; for (const e of this.q.tops) if (e.to === from) { e.to = to; n++; } if (n) this.soon(); }
  /** somebody types in a card: null = there is no such card. It is his from the moment it is marked, on the disk, together with its top-up */
  async use(h, s) {
    const c = cardOf(s), f = c && this.codes.get(c); if (!f) return null; const [b, r] = f, said = () => ({ ok: true, dia: b.dia, have: h.post.dia, title: b.note || 'บัตรเติมเพชร' }); if (r[1]) return r[1] === h.id && Date.now() - r[3] < 2 * MIN ? said() /* asked again after a broken line */ : no('บัตรนี้ถูกใช้ไปแล้ว'); if (b.off) return no('บัตรนี้ถูกยกเลิกแล้ว'); if (!h.name) return no('บัตรเติมเพชรใช้ได้เมื่อมีบัญชี สมัครบัญชีก่อนแล้วใส่ใหม่ เพชรจะได้ไม่หาย');
    r[1] = h.id; r[2] = h.name; r[3] = Date.now(); try { await this.top({ op: 'card-' + c, to: h.id, who: h.name, dia: b.dia, note: b.note, by: 'บัตร ' + shown(c) }); } catch (e) { r.length = 1; throw e; } return said(); }
}

/** what the owner's page may ask for; this = Somsee */
export const TILL = {
  cash() { const { q } = this.o.cash; return { open: !q.shut, trial: { ...q.trial, on: this.o.cash.giving, from: TRIAL.from, each: TRIAL.n }, sum: q.sum, days: Object.entries(q.days).map(([t, d]) => ({ t: +t, ...d })).sort((a, b) => a.t - b.t).slice(-60), sold: Object.entries(q.sold).filter(([id]) => good(id)).map(([id, [n, dia]]) => ({ id, name: titleOf(good(id)), n, dia })).sort((a, b) => b.dia - a.dia), tops: q.tops.slice(-100).reverse(), cards: [...q.cards].reverse().map(({ L, ...b }) => ({ ...b, n: L.length, used: L.filter(r => r[1]).length })) }; },
  async 'cash-top'({ id, names, dia, note, op }, ip) { const C = this.o.cash; if (!int(dia, -MOST, MOST) || !dia) bad(`เพชรใส่ได้ 1 ถึง ${num(MOST)} หรือติดลบเพื่อหักออก`); if (op !== undefined && !(typeof op === 'string' && OP.test(op))) bad('คำสั่งไม่ถูกต้อง'); const to = id ?? (await this.names(names))[0], a = await this.acc(to); if (names?.length > 1) bad('เติมได้ทีละคน'); if (a.guest) bad('คนนี้ยังไม่ได้สมัครบัญชี ให้สมัครก่อน เพชรจะได้ไม่หาย'); const w = words(note ?? '', 60), was = C.q.tops.some(e => e.id === op), e = await C.top({ op, to, who: a.name, dia, note: w, by: 'somsee' }); if (!was) this.note(`${dia > 0 ? 'เติม' : 'หัก'}เพชร ${num(Math.abs(dia))} ${dia > 0 ? 'ให้' : 'จาก'} ${a.name}${w ? ` (${w})` : ''}`, ip); return { id: e.id, who: a.name, dia: this.live(to)?.post.dia ?? null }; },
  async 'cash-cards'({ dia, n, note }, ip) { const C = this.o.cash; if (!int(dia, 1, MOST)) bad(`เพชรต่อใบใส่ได้ 1 ถึง ${num(MOST)}`); if (!int(n, 1, 500)) bad('สร้างได้ครั้งละ 1 ถึง 500 ใบ'); if (C.codes.size + n > 50000) bad('มีบัตรมากเกินไปแล้ว'); const b = { id: id8(), dia, note: words(note ?? '', 40), at: Date.now(), off: false, L: [] }; while (b.L.length < n) { const c = card(); if (C.codes.has(c)) continue; const r = [c]; b.L.push(r); C.codes.set(c, [b, r]); } C.q.cards.push(b); try { await C.keep(); } catch (e) { C.q.cards = C.q.cards.filter(o => o !== b); for (const [c] of b.L) C.codes.delete(c); throw e; } this.note(`สร้างบัตรเติมเพชร ${num(n)} ใบ ใบละ ${num(dia)} เพชร${b.note ? ` (${b.note})` : ''}`, ip); return { id: b.id, L: b.L.map(r => shown(r[0])) }; },
  'cash-codes'({ id }) { const b = this.o.cash.q.cards.find(b => b.id === id); if (!b) throw new No(404, 'gone', 'ไม่มีบัตรชุดนี้แล้ว'); return { L: b.L.map(r => [shown(r[0]), r[2] || null, r[3] || 0]) }; },
  async 'cash-off'({ id, on }, ip) { const b = this.o.cash.q.cards.find(b => b.id === id); if (!b) throw new No(404, 'gone', 'ไม่มีบัตรชุดนี้แล้ว'); b.off = on !== true; this.note(`${b.off ? 'ยกเลิก' : 'เปิดใช้'}บัตรเติมเพชร${b.note ? ` "${b.note}"` : ''} ใบละ ${num(b.dia)} ที่ยังไม่ได้ใช้`, ip); await this.o.cash.keep(); return {}; },
  /** the diamonds of the trial: by the date, from now on, or not at all */
  async 'cash-trial'({ way }, ip) { if (!WAYS.includes(way)) bad('คำสั่งไม่ถูกต้อง'); this.o.cash.q.trial.way = way; this.note({ date: 'เพชรทดสอบ: เปิดตามวันที่ตั้งไว้', on: 'เพชรทดสอบ: เปิดให้รับทันที', off: 'เพชรทดสอบ: หยุดแจก' }[way], ip); await this.o.cash.keep(); return {}; },
  async 'cash-open'({ on }, ip) { this.o.cash.q.shut = on !== true; this.note(on === true ? 'เปิดร้านเพชร' : 'ปิดร้านเพชรชั่วคราว', ip); await this.o.cash.keep(); return {}; },
};
