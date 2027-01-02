// What a traveller does together with others: a swap between two people, the central market, the guilds. No part of it can be done in advance by a page,
// because the other side of it belongs to somebody else. Money and things come out of the traveller the server holds (hero.mjs), and so do his name and
// his level; what a page says is only what its player wants.
//
//   { t: 'a', a: 'deal', v: [{ do: 'yes', n: word of the trade, to: page of the other one, give: offer, get: offer }] }     { do: 'no', n }
//   { t: 'a', a: 'shop', v: [{ do: 'buy', to: page of the owner, L: [[key, how many, the price that was seen], ...] }] }
//                             { do: 'sell', to, L: [[key, how many, what the shop was seen to pay for one], ...] }   the other way round: what its owner has asked for
//   { t: 'a', a: 'fair', v: [{ do: 'look' | 'sell' | 'buy' | 'back' | 'take', ... }] }
//   { t: 'a', a: 'guild', v: [{ do: 'state' | 'board' | everything of src/clan.js, ... }] }
//
// Three books are written here one after the other: the travellers, and what belongs to everybody. So that a machine that stops in between neither doubles
// nor loses anything, every wish is written down in the traveller's own book first (t.fair.out), with a word that is used once. The other book remembers the
// word, too, and at the next beginning the two are compared. A swap is written down once for both, before either of them is.
import { advert, NO_SIGN } from '../src/ads.js';
import fs from 'node:fs/promises';
import path from 'node:path';
import { webcrypto } from 'node:crypto';
import { fitOffer, covers, fitsIn, swap, seal, toSell, toBuy, settled, collectAll, fairOf, word, isBasket, whyBasket, fromStall, whyWant, toStall, total } from '../src/trade.js';
import { ITEMS, base, give, FULL, RICH } from '../src/items.js';
import { score, COST, GIFT, TAG, THING, rung, worth, feeOf, layFor, net, title, line } from '../src/clan.js';
import { OATHS, GIFTED, left, pointsOf, toGuild, fromGuild } from '../src/bond.js';
import { STORIES } from '../src/acts.js';
import { good } from '../src/premium.js';
import { VEIL } from './accounts.mjs';
import { Bucket } from './limits.mjs';

globalThis.crypto ||= webcrypto; // Node 18
const FAR = 12 /* m between two who swap: 8 on the page, and both walk */, STAND = 12 /* m between a customer and the shop: 5 on the page, and the word where he is comes late */, YES = 90000 /* ms a yes holds */, PEER = /^[\w-]{8}$/, WORD = /^[a-z0-9]{12}$/;
const isObj = v => typeof v === 'object' && v !== null && !Array.isArray(v), int = (n, a, b) => Number.isSafeInteger(n) && n >= a && n <= b, no = (why, more) => ({ ...more, ok: false, why }), text = (s, n) => typeof s === 'string' && s.length <= n ? s : '';
/* what falls is worth something to the guild of everybody who had a part in it (wild.mjs tells of it) */ STORIES.push((w, ev) => { if (w.server && w.hero && ev.do === 'slay') w.game.guildPoints?.(w.hero, worth(ev.lv || 1)); });
const SLOW = 'กดถี่เกินไป รอสักครู่', BAD = 'คำสั่งไม่ถูกต้อง';

export class Deals {
  /** o: { dir, accounts, realm, log, hall() } */
  constructor(o) { this.o = o; this.dir = path.join(o.dir, 'deals'); this.n = 0; }
  get acts() { return { deal: (g, h, q) => this.often(h) ? isObj(q) ? this.deal(h, q) : no(BAD) : no(SLOW), shop: (g, h, q) => this.often(h) ? isObj(q) ? this.shop(h, q) : no(BAD) : no(SLOW), fair: (g, h, q) => this.often(h) ? this.turn(h, () => this.fair(h, isObj(q) ? q : {})) : no(SLOW), guild: (g, h, q) => this.often(h) ? this.turn(h, () => this.guild(h, isObj(q) ? q : {})) : no(SLOW) }; }
  /** one after the other for each traveller, also when his page is loaded anew in the middle of one */
  turn(h, fn) { const p = (h.turn || Promise.resolve()).then(fn); h.turn = p.catch(() => { }); return p; }
  often(h) { return (h.often ||= new Bucket(...this.o.game.o.often || [2, 40])).may(); }

  // ---- a swap
  /** an offer as it was said, or null if a single thing in it is not as it should be */
  offer(q) { if (!isObj(q) || !int(q.gold, 0, RICH) || !isObj(q.items)) return null; const o = fitOffer(q), K = Object.keys(q.items); return K.length === Object.keys(o.items).length && K.every(k => o.items[k] === q.items[k]) ? o : null; }
  /** both have said yes to the same two offers: then it is done, here and now, for both */
  deal(h, q) {
    if (typeof q.n !== 'string' || !WORD.test(q.n)) return no(BAD); if (q.do === 'no') { if (h.yes?.n === q.n) h.yes = null; return { ok: true }; } const mine = this.offer(q.give), theirs = this.offer(q.get); if (q.do !== 'yes' || !mine || !theirs || typeof q.to !== 'string' || !PEER.test(q.to)) return no(BAD); if (!(mine.gold || theirs.gold || Object.keys(mine.items).length || Object.keys(theirs.items).length)) return no(BAD);
    h.yes = null; const f = this.other(q.to), why = this.may(h, f, mine, theirs); if (why) return no(why); h.yes = { n: q.n, to: f, give: mine, get: theirs, at: Date.now() }; const y = f.yes; if (!y || y.n !== q.n || y.to !== h || Date.now() - y.at > YES || seal(y.give) !== seal(theirs) || seal(y.get) !== seal(mine)) return { ok: true, wait: true }; return this.both(h, f, q.n, mine, theirs); }
  other(peer) { const p = this.o.hall().people.get(peer); return p && this.o.game.of(p); }
  may(h, f, mine, theirs) {
    if (!f || f === h || !f.t || !h.t) return 'อีกฝ่ายไม่ได้อยู่ในเกมแล้ว'; if (f.land !== h.land || Math.hypot(f.x - h.x, f.z - h.z) > FAR) return 'อยู่ไกลกันเกินไป เดินเข้ามาใกล้กันก่อน'; if (!covers(h.t, mine)) return 'ของหรือเหรียญของคุณมีไม่ครบ'; if (!covers(f.t, theirs)) return 'ของหรือเหรียญของอีกฝ่ายมีไม่ครบ'; if (!fitsIn(h.t, theirs, mine)) return 'กระเป๋าของคุณรับไม่ได้'; if (!fitsIn(f.t, mine, theirs)) return 'กระเป๋าของอีกฝ่ายรับไม่ได้'; return ''; }
  /** nobody else writes one of the two while this goes on. What is in memory is swapped in one step; on the disk one file says it for both before each of them does */
  both(h, f, n, mine, theirs) {
    const G = this.o.game; h.yes = f.yes = null; return this.pair(h, f, () => {
      const why = this.may(h, f, mine, theirs); if (why) return no(why); swap(h.t, mine, theirs, f.t.name); swap(f.t, theirs, mine, h.t.name);
      for (const [x, o] of [[h, theirs], [f, mine]]) { x.dirty = true; for (const k in o.items) G.story(x, { do: 'get', id: base(k) }); } /* told again if his line is just broken (hero.mjs) */ f.dealt = { t: 'dealt', n, give: theirs, get: mine, at: Date.now() }; f.push({ ev: [f.dealt] }); G.o.count?.add('deal'); return { ok: true, done: true, give: mine, get: theirs }; }); }
  /** fn changes both of them in memory, in one step, and says { ok } or why not */
  pair(h, f, fn) {
    const A = this.o.accounts, G = this.o.game, [a, b] = [h, f].sort((x, y) => x.id < y.id ? -1 : 1), file = path.join(this.dir, `${Date.now()}-${++this.n}.json`);
    return A.lock(a.id, () => A.lock(b.id, async () => {
      if (G.heroes.get(h.id) !== h || G.heroes.get(f.id) !== f) return no('อีกฝ่ายไม่ได้อยู่ในเกมแล้ว'); const r = fn(); if (!r.ok) return r;
      try { await fs.mkdir(this.dir, { recursive: true, mode: 0o700 }); await A.put(file, JSON.stringify([h, f].map(x => [x.id, x.book()]))); await G.put(h); await G.put(f); await fs.rm(file, { force: true }); } catch (e) { /* it counts all the same: both are written again soon */ h.dirty = f.dirty = true; this.o.log('deal: ' + e.stack); } return r; })); }

  // ---- the shop of a player. Its owner need not look: what lies there is for sale at the price that stands beside it
  /** why he cannot buy there; '' = he can. why = the same question about the basket itself: whyBasket for buying, whyWant for selling */
  closed(h, f, L, why = whyBasket) { if (!f || !f.t || !h.t || !f.shop) return 'ร้านนี้ปิดไปแล้ว'; if (f === h) return 'นี่คือร้านของคุณเอง'; const S = f.t.stall; if (S.land !== h.land || Math.hypot(S.at[0] - h.x, S.at[1] - h.z) > STAND) return 'อยู่ไกลจากร้านเกินไป เดินเข้ามาใกล้ก่อน'; return why(h.t, f.t, L); }
  shop(h, q) {
    if (q.do === 'sell') return this.sold(h, q); if (q.do !== 'buy' || typeof q.to !== 'string' || !PEER.test(q.to) || !isBasket(q.L)) return no(BAD); const L = q.L.map(e => [...e]), f = this.other(q.to), why = this.closed(h, f, L); if (why) return no(why); const G = this.o.game;
    return this.pair(h, f, () => { const why = this.closed(h, f, L); if (why) return no(why); const sum = total(L); if (!fromStall(h.t, f.t, L)) return no(BAD); h.dirty = f.dirty = true; for (const [k] of L) G.story(h, { do: 'get', id: base(k) }); G.story(h, { do: 'basket' }); f.push({ ev: [{ t: 'sold', L: L.map(([k, n, c]) => [k, n, n * c]), by: h.t.name }] }); G.show(f); G.o.count?.add('shop'); const r = { ok: true, L, sum }; /* in the book that is written now: whoever asks again after this server has died hears that he has it */ h.rs.push([h.i, r, 1]); return r; }); }
  /** somebody sells to the shop what its owner has asked for. The coins lie there already (trade.js, want); all of it is looked at again when nobody else can write one of the two: of two who
   *  bring the last one only the first is paid, and whoever has taken the wish back or packed up meanwhile buys nothing */
  sold(h, q) {
    if (typeof q.to !== 'string' || !PEER.test(q.to) || !isBasket(q.L)) return no(BAD); const L = q.L.map(e => [...e]), f = this.other(q.to), why = this.closed(h, f, L, whyWant); if (why) return no(why); const G = this.o.game;
    return this.pair(h, f, () => { const why = this.closed(h, f, L, whyWant); if (why) return no(why); const had = L.map(([k]) => f.t.store?.[k] || 0), sum = toStall(h.t, f.t, L); if (!sum) return no(BAD); h.dirty = f.dirty = true; for (const [k] of L) G.story(f, { do: 'get', id: base(k) }); f.push({ ev: [{ t: 'bought', L: L.map(([k, n, c]) => [k, n, n * c]), by: h.t.name, ...(L.some(([k], i) => (f.t.store?.[k] || 0) > had[i]) ? { home: 1 } : {}) }] }); G.show(f); G.o.count?.add('shop'); const r = { ok: true, L, sum }; h.rs.push([h.i, r, 1]); return r; }); }
  /** swaps that were cut off by the end of the machine: whoever was not written yet is written now */
  async open() {
    for (const f of (await fs.readdir(this.dir).catch(() => [])).sort()) { const file = path.join(this.dir, f); if (f.endsWith('.tmp')) { await fs.rm(file, { force: true }); continue; } let L = null; try { L = JSON.parse(await fs.readFile(file, 'utf8')); } catch (e) { this.o.log(`${file}: ${e.message}`); } for (const [id, me] of Array.isArray(L) ? L : []) await this.o.accounts.lock(id, async () => { const q = await this.o.accounts.read(id); if (q && !(q.saves?.me?.d?.[1] >= me.d[1]) && (!q.saves?.me?.t || q.saves.me.t.id === me.t?.id) /* never over another traveller of his */) { q.saves = { lab: null, ...q.saves, me }; await this.o.accounts.write(id, q); this.o.log(`a swap of ${q.name || 'a guest'} was written after all`); } }); await fs.rm(file, { force: true }); } return this; }

  // ---- the central market
  who(h) { const { name, job, sex, adv } = h.t; return { id: h.id, by: h.name, name, lv: h.lv, job, sex, adv: !!adv, fee: feeOf(h.t) }; }
  async fair(h, q) {
    if (!h.name) return no('', { out: true }); const R = this.o.realm, F = R.fair, t = h.t, rev = int(q.rev, 0, 1e15) ? q.rev : 0, look = () => F.look({ id: h.id }, rev); await this.mend(h); let r = { ok: true };
    switch (q.do) {
      case 'look': break;
      case 'sell': { if (typeof q.k !== 'string' || !THING.test(q.k) || !int(q.n, 1, FULL) || !int(q.c, 1, RICH)) return no(BAD); /* he pays what he has seen, and a page from before there was anything to pay shows him nothing */ const pay = layFor(t, q.n * q.c); if (q.p !== pay) return no(q.p === undefined ? 'ตลาดกลางมีค่าวางขายแล้ว รีเฟรชหน้าเกมก่อน แล้วลองใหม่' : 'ค่าวางขายเปลี่ยนไปแล้ว ดูใหม่อีกครั้ง', look()); if (t.gold < pay) return no('เหรียญไม่พอจ่ายค่าวางขาย', look()); /* said before anything is taken, else it would go and come back */ if ([...F.rows.values()].filter(r => r.by === h.id).length >= F.o.lots) return no(`ฝากขายได้ครั้งละ ${F.o.lots} รายการ`, look()); if (F.rows.size >= F.o.most) return no('ตลาดเต็มแล้ว ลองใหม่ภายหลัง', look()); const o = toSell(t, q.k, q.n, q.c); r = o ? await this.book(h, o) : no('ของชิ้นนี้มีไม่ครบแล้ว'); break; }
      case 'buy': { const o = typeof q.id === 'string' && F.rows.get(q.id); if (!o) return no('ของชิ้นนี้ขายไปแล้ว', look()); if (!int(q.n, 1, FULL)) return no(BAD); if (q.c !== o.c) return no('ราคาเปลี่ยนไปแล้ว ดูใหม่อีกครั้ง', look()); if ((t.bag[o.k] || 0) + q.n > FULL && (t.store[o.k] || 0) + q.n > FULL) return no('ที่เก็บเต็มแล้ว'); const w = toBuy(t, o.id, o.k, q.n, o.c); const all = q.n * o.c, fee = o.bot ? 0 : all - net(all, o.f); r = w ? await this.book(h, w) : no('เหรียญไม่พอ'); if (r.ok) { this.o.game.o.count?.add('fair'); if (fee > 0) this.o.game.o.count?.book([{ why: 'fee', gold: -fee }]); r.got = await this.take(h, 'got'); } break; }
      case 'back': r = F.act(this.who(h), { do: 'back', id: q.id }, Date.now(), word); if (r.ok) { await R.keep(); r.got = await this.take(h, 'back'); } break;
      case 'take': r.got = await this.take(h); break;
      default: return no(BAD); } return { ...look(), ...r }; }
  /** what he gives is his no longer and is on the disk like that; then the market has it; then the wish is forgotten */
  async book(h, o) { const G = this.o.game, R = this.o.realm; if (await G.store(h, true) === false) return no(BAD); /* another traveller of his has taken the place: the wish went over to him, and begin() asks after it */ const r = R.fair.act(this.who(h), o, Date.now(), word); if (r.ok) await R.keep(); settled(h.t, o, r.ok); h.dirty = true; return r.ok ? { ok: true } : no(r.why); }
  /** the letters of the box go into the bag and the purse; the market forgets them when they are on the disk there. kind: only those */
  async take(h, kind) { const R = this.o.realm, L = (R.fair.box.get(h.id) || []).filter(m => !kind || m.t === kind).slice(0, 200), had = new Set(fairOf(h.t).got), ids = collectAll(h.t, L); if (!ids.length) return []; const got = L.filter(m => ids.includes(m.id) && !had.has(m.id)); h.dirty = true; for (const m of got) if (m.t !== 'sold') this.o.game.story(h, { do: 'get', id: base(m.k) }); /* another traveller of his is there already: what he has fetched lies in the box still */ if (await this.o.game.store(h, true) === false) return []; R.fair.act({ id: h.id }, { do: 'took', ids }, Date.now()); await R.keep(); return got.map(m => [m.t, m.k, m.n, m.g]); }
  /** wishes that were cut off in the middle: whoever keeps the other book knows whether they count */
  async mend(h) {
    const L = fairOf(h.t).out; if (!L.length) return; const R = this.o.realm; for (const o of [...L]) if (o.do === 'guild') this.settle(h, o, R.clans.all.has(o.op) || [...R.clans.all.values()].some(g => g.gifts.includes(o.op))); else { const r = R.fair.act(this.who(h), o, Date.now(), word); if (r.ok) await R.keep(); settled(h.t, o, r.ok); } h.dirty = true; }

  // ---- the guilds
  settle(h, o, ok) { if (fromGuild(h.t, o, ok, Date.now())) h.dirty = true; }
  async guild(h, q) {
    const R = this.o.realm, C = R.clans, now = Date.now(), me = this.who(h); if (q.do === 'board') return { ok: true, board: C.board() }; if (!h.name) return no('', { out: true }); const state = () => { const s = C.state(me, now), V = this.o.accounts; /* with the name of his account somebody logs in: the others get only a sign for it */ for (const m of s.guild?.men || []) m.a = V.veil(m.a); for (const m of s.guild?.asks || []) m.a = null; this.fill(h); return s; }; if (q.do === 'state') return state(); if (q.do === 'work') return no(BAD);
    const w = { do: q.do }; for (const k of ['g', 'n', 'em', 's', 'id', 'k']) if (k in q) w[k] = text(q[k], 600); if ('r' in q) w.r = int(q.r, 0, 9) ? q.r : -1;
    if (w.do === 'invite') { const p = typeof q.by === 'string' && VEIL.test(q.by) && [...this.o.hall().people.values()].find(p => p.by && this.o.accounts.veil(p.by) === q.by), to = p && R.id(p.by); if (!to) return no('คนนี้ไม่ได้เล่นด้วยบัญชี จึงยังเข้ากิลด์ไม่ได้'); w.to = to; }
    /* and the words of the owner's own list, which no page knows */ for (const s of [title(w.n), line(w.s, 120)]) if (s && advert(s, this.o.game.guard?.bad)) return { ...no(NO_SIGN), ...pick(state()) };
    let pay = 0, L = [], u = 0; if (w.do === 'make') { pay = COST; L = [['oath', OATHS]]; } if (w.do === 'offer') { if (!GIFTED.includes(w.k) || !int(q.x, 1, FULL)) return no(BAD); u = w.x = pointsOf(w.k, q.x); if (!u) return no('ของที่เลือกยังไม่ครบแต้ม'); if (u > left(h.t, now)) return no('วันนี้บริจาคของครบแล้ว พรุ่งนี้มาใหม่ได้'); L = [[w.k, q.x]]; } if (w.do === 'gift') { if (!int(q.gold, GIFT, 1e9)) return no(`บริจาคอย่างน้อย ${GIFT} เหรียญ`); pay = w.gold = Math.floor(q.gold / GIFT) * GIFT; }
    /* the first change of a crest is free, every other one costs diamonds: as many as he was shown (q.c) */ let dia = 0; if (w.do === 'crest') { const g = C.mine(h.id); if (g && g.em === w.em) return { ...no('ใช้ตรานี้อยู่แล้ว'), ...pick(state()) }; dia = g?.re ? good('crest').price : 0; if ((q.c || 0) !== dia) return { ...no('ราคาเปลี่ยนไปแล้ว ลองใหม่อีกครั้ง'), ...pick(state()) }; if (h.post.dia < dia) return { ...no('เพชรไม่พอ'), ...pick(state()) }; if (dia && this.o.cash?.q.shut) return { ...no('ร้านเพชรปิดชั่วคราว'), ...pick(state()) }; }
    let o = null; if (pay || u) { if (fairOf(h.t).out.length) await this.mend(h); if (h.t.gold < pay) return no(`เหรียญไม่พอ ต้องใช้ ${pay.toLocaleString('en')} เหรียญ`); for (const [k, n] of L) if ((h.t.bag[k] || 0) < n) return no(`${ITEMS[k].name}ไม่พอ ต้องใช้ ${n}`); if (w.do !== 'make' ? !C.mine(h.id) : C.mine(h.id)) return { ...no(w.do !== 'make' ? 'ยังไม่ได้อยู่ในกิลด์' : 'อยู่ในกิลด์อยู่แล้ว'), ...pick(state()) }; o = toGuild(h.t, { c: pay, L, u }); if (!o) return no(BAD); w.op = o.op; /* another traveller of his took the place in the meantime: the wish went over to him, and with it the gold comes back (mend) */ if (await this.o.game.store(h, true) === false) return no(BAD); }
    const r = C.act(me, w, now); if (r.ok && dia) this.o.cash.paid(h, 'crest', 1, dia); if (r.ok) await R.keep(); if (o) this.settle(h, o, r.ok); if (r.touched) this.touch(r.touched.filter(id => id !== h.id)); if (r.ok) this.o.realm.o.touch([h.id]); return { ...pick(state()), ...(r.ok ? { ok: true, up: r.up, ...(dia ? { dia: h.post.dia } : {}) } : no(r.why)) }; }
  /** a foe fell: its worth goes to the guild of whoever fought. n = points (worth(lv) of src/clan.js for one foe) */
  points(h, n) { const C = this.o.realm.clans, g = h.name ? C.mine(h.id) : null, m = g?.men.find(m => m.id === h.id); if (!m || !(n > 0)) return 0; n = Math.min(1000, Math.floor(n)); const was = rung(g.x); g.x = Math.min(1e9, g.x + n); score(m, n, Date.now()); this.o.realm.later(); if (rung(g.x) > was) this.touch(g.men.map(m => m.id)); return n; }
  /** what stands in the traveller's own book about his guild, for his numbers and over his head. Only from here */
  fill(h) { const g = h.name ? this.o.realm.clans.mine(h.id) : null, m = g?.men.find(m => m.id === h.id), q = m ? { i: g.id, n: g.n, em: g.em, l: rung(g.x), r: m.r, ...(Object.keys(g.sk || {}).length ? { sk: { ...g.sk } } : {}) } : null, was = h.t.guild; if (JSON.stringify(q) === JSON.stringify(was ?? null)) return false; if (q && was && was.i === q.i) { for (const k in was) if (!(k in q)) delete was[k]; Object.assign(was, q); } else h.t.guild = q; h.dirty = true; return true; }
  /** these people should look again: their guild is not what it was */
  touch(ids) { const S = [...new Set(ids)]; if (!S.length) return; for (const id of S) { const h = this.o.game.heroes.get(id); if (h?.t && this.fill(h) && h.p) h.push(); } this.o.realm.o.touch(S); }

  /** somebody begins to play: what was cut off is brought to its end, and what only the server knows is put in */
  begin(h) { return this.turn(h, () => this.started(h)); }
  async started(h) {
    const F = h.t.fair; if (F?.here) { /* the little market of a page that had no server: whatever lay there comes back */ const { rows, box } = F.here; for (const r of Array.isArray(rows) ? rows : []) if (r.by === h.t.id && !r.bot) this.back(h.t, r.k, r.n); collectAll(h.t, box?.[h.t.id] || []); F.here = null; } if (F?.out.length) { if (h.name) await this.mend(h); } this.fill(h); }
  back(t, k, n) { if ((t.bag[k] || 0) + n <= FULL) give(t, k, n); else t.store[k] = Math.min(FULL, (t.store[k] || 0) + n); }
}
const pick = s => 'guild' in s ? { guild: s.guild, calls: s.calls } : {};
