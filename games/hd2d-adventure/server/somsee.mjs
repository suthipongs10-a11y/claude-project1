// The page of the owner of this server (somsee.html): what is going on, words to everybody, presents, coupon codes, and what can be done for one player or
// about him. There is one key to it, made on the machine itself (phasai somsee); without one nobody gets in at all. The key is a number of 80 bits that
// nobody can guess, so its plain hash is enough on the disk, and whoever tries keys costs this server nothing.
//
// Presents and coupons go through the traveller's own book: what he has opened stands beside him in the same file as the things themselves (h.post), so that
// nothing comes twice and nothing gets lost, wherever the machine stops. What belongs to everybody lies in somsee.json.
//
// To the page:  POST /api/somsee { do, ... }          To the game:  { t: 'a', a: 'post', v: [{ do: 'look' | 'take' | 'code', ... }] }, { t: 'd', ev: [{ t: 'post', n }] }
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { No, idOf, name as nameOf } from './accounts.mjs';
import { words } from './hall.mjs';
import { house, local, Bucket } from './limits.mjs';
import { stage } from './count.mjs';
import { WATCH } from './guard.mjs';
import { TILL } from './cash.mjs';
import { valid, maker, base, item, give, label, split, FULL, RICH } from '../src/items.js';
import { mark } from '../src/ledger.js';
import { isJob, climb, TOP, JOBS, NOVICE } from '../src/jobs.js';

const MIN = 60e3, HOUR = 36e5, DAY = 864e5, STAY = 30 * DAY /* a computer stays signed in */, ID = /^[0-9a-f]{40}$/, COOKIE = '__Host-somsee', LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' /* 32 of them, none that looks like another */;
const own = (o, k) => Object.hasOwn(o, k), isObj = v => typeof v === 'object' && v !== null && !Array.isArray(v), int = (n, a, b) => Number.isSafeInteger(n) && n >= a && n <= b, sha = s => crypto.createHash('sha256').update(s).digest('hex'), id8 = () => crypto.randomBytes(8).toString('hex');
const same = (a, b) => typeof a === 'string' && typeof b === 'string' && a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b)), bad = why => { throw new No(400, 'bad', why); }, pick = n => Array.from({ length: n }, () => LETTERS[crypto.randomInt(32)]).join(''), num = n => Math.round(n).toLocaleString('en-US');
/** what somebody typed, as the key was written */
export const plainKey = s => typeof s === 'string' && s.length < 100 ? s.toUpperCase().replace(/[^A-Z0-9]/g, '') : '';
/** a new key for the owner's page, onto the disk; the old one and every computer that came in with it are out. It is told once and nowhere kept (admin.mjs) */
export async function newKey(A, dir) { const k = pick(16); await A.put(path.join(dir, 'somsee-key.json'), JSON.stringify({ h: sha('somsee:' + k), id: id8(), at: Date.now() })); return k.match(/.{4}/g).join('-'); }
/** a code as it is looked for: capital letters, no spaces */
export const codeOf = s => typeof s === 'string' && s.length < 100 ? s.normalize('NFC').toUpperCase().replace(/\s+/g, '') : '';
const CODE = /^[A-Z0-9\u0e01-\u0e3a\u0e40-\u0e4e_-]{4,24}$/, SLOW = 'ถี่เกินไป รอสักครู่', WRONG = 'มีคนใส่กุญแจผิด', AWAY = 'คนนี้ไม่มีอยู่แล้ว', TIGHT = 'ที่เก็บเต็มแล้ว ทำที่ว่างในกระเป๋าหรือคลังก่อน แล้วรับใหม่ได้';

export class Somsee {
  /** o: { dir, accounts, realm, game, hall() , count, tally, log, build, max, stay: tests } */
  constructor(o) { this.o = o; this.file = path.join(o.dir, 'somsee.json'); this.wait = []; this.said = []; this.q = null; this.tells = new Map(); }
  async open() {
    let q = {}; try { q = JSON.parse(await fs.readFile(this.file, 'utf8')); if (!isObj(q)) q = {}; } catch (e) { if (e.code !== 'ENOENT') { this.o.log('somsee.json could not be read and was put aside: ' + e.message); await fs.rename(this.file, `${this.file}.bad-${Date.now()}`); } }
    const L = k => Array.isArray(q[k]) ? q[k].filter(isObj) : [], O = k => isObj(q[k]) ? q[k] : {}; this.q = { in: L('in'), notes: L('notes'), gifts: L('gifts'), coupons: L('coupons'), log: L('log'), mute: O('mute'), ban: O('ban') }; for (const c of this.q.coupons) c.open = isObj(c.open) ? c.open : {};
    /* what was due while the machine stood still is not said hours later */ const now = Date.now(); for (const n of this.q.notes) if (!n.off && n.when && now - n.when > 10 * MIN) { if (n.every) n.when = this.next(n, now); else if (n.greet && n.until > now) { n.when = 0; n.said = 1; } else n.off = 'late'; }
    this.timer = setInterval(() => { try { this.tick(); } catch (e) { this.o.log('somsee: ' + e.stack); } }, 1000); this.timer.unref(); return this; }
  keep() { return new Promise((ok, no) => { this.wait.push([ok, no]); this.write(); }); }
  async write() { if (this.busy || !this.wait.length) return; this.busy = true; const W = this.wait; this.wait = []; try { await this.o.accounts.put(this.file, JSON.stringify(this.q)); W.forEach(w => w[0]()); } catch (e) { W.forEach(w => w[1](e)); } this.busy = false; this.write(); }
  later() { this.lateT ||= setTimeout(() => { this.lateT = 0; this.keep().catch(e => this.o.log('somsee: ' + e.message)); }, 5000).unref(); }
  async close() { clearInterval(this.timer); clearTimeout(this.lateT); await this.keep().catch(e => this.o.log('somsee: ' + e.message)); }

  // ---- who may come in
  /** the key as it lies on the disk: the machine may have been given another one at any moment. null = there is none */
  async key() { try { const k = JSON.parse(await fs.readFile(path.join(this.o.dir, 'somsee-key.json'), 'utf8')); return /^[0-9a-f]{64}$/.test(k.h) && typeof k.id === 'string' ? k : null; } catch { return null; } }
  cookie(req) { for (const s of String(req.headers.cookie || '').split(';')) { const i = s.indexOf('='); if (s.slice(0, i).trim() === COOKIE) { const v = s.slice(i + 1).trim(); return /^[\w-]{43}$/.test(v) ? v : ''; } } return ''; }
  /** the entry of this computer, or null */
  entry(req, key) { const t = this.cookie(req), now = Date.now(); if (!t || !key) return null; const h = sha(t); return this.q.in.find(e => same(e.h, h) && e.key === key.id && now - e.seen < STAY) || null; }
  /** the page was opened in a way nobody in between can read. The browser itself says so, no page can change it */
  safe(req) { const s = String(req.headers.origin || '').toLowerCase(); return s.startsWith('https://') || /^http:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(s); }
  wear(v, age) { return { 'Set-Cookie': `${COOKIE}=${v}; Path=/; Max-Age=${age}; HttpOnly; Secure; SameSite=Strict` }; }
  note(s, ip) { this.q.log.unshift({ at: Date.now(), s, from: ip }); /* what strangers do at the door never pushes out what was done inside */ while (this.q.log.length > 300) { const i = this.q.log.findLastIndex(e => e.s === WRONG); this.q.log.splice(i < 0 ? -1 : i, 1); } this.o.log(`by the owner's page (${ip}): ${s}`); this.later(); }

  /** one wish of the page. Everything but the door itself asks for the cookie */
  async ask(b, req, ip) {
    /* a browser always says which page asks (server.mjs has looked whether it is ours); what says nothing is no browser */ if (!req.headers.origin) throw new No(403, 'origin', 'เปิดจากหน้าเว็บอื่นไม่ได้'); const key = await this.key(), me = this.entry(req, key), at = house(ip), k = local(ip) ? 25 : 1;
    if (b.do === 'state') return { set: !!key, in: !!me, safe: this.safe(req) };
    if (b.do === 'login') {
      if (!this.safe(req)) throw new No(403, 'safe', 'เปิดหน้านี้ด้วย https ก่อน แล้วค่อยใส่กุญแจ'); /* only wrong ones are counted: nobody who shares an address with the owner can keep him out */ if (!key || !same(sha('somsee:' + plainKey(b.key)), key.h)) { const T = this.o.tally, wait = T.hit(`som:${at}`, 8 * k, 15 * MIN); if (wait) throw new No(429, 'slow', `ใส่กุญแจผิดหลายครั้งเกินไป รออีก ${Math.ceil(wait / 60)} นาที`, { wait }); if (key && !T.hit(`soml:${at}`, 1, 10 * MIN) && !T.hit('soml', 10, HOUR)) this.note(WRONG, ip); if (key) this.o.guard?.mark('key', { ip }); throw new No(401, 'wrong', key ? 'กุญแจไม่ถูกต้อง' : 'ยังไม่ได้สร้างกุญแจ'); }
      const t = crypto.randomBytes(32).toString('base64url'), now = Date.now(); this.q.in = this.q.in.filter(e => e.key === key.id && now - e.seen < STAY).slice(-9); this.q.in.push({ h: sha(t), key: key.id, at: now, seen: now }); this.note('เข้าสู่หน้านี้', ip); /* on a full disk he gets in all the same: here he reads why nothing works */ await this.keep().catch(e => this.o.log('somsee: ' + e.message)); return { $head: this.wear(t, STAY / 1000) }; }
    if (!me) throw new No(401, 'key', 'ต้องใส่กุญแจก่อน'); this.o.guard?.hers(ip); const now = Date.now(), more = {}; if (now - me.seen > DAY) { me.seen = now; this.later(); more.$head = this.wear(this.cookie(req), STAY / 1000); }
    const f = typeof b.do === 'string' && own(DO, b.do) && DO[b.do]; if (!f) throw new No(404, 'none', 'ไม่มีคำสั่งนี้'); return { ...more, ...await f.call(this, b, ip, me) }; }

  // ---- words to everybody
  tell(s) { this.o.hall().shout({ t: 'news', peer: '', n: 'ประกาศ', k: 'say', v: s }); }
  one(p, s) { this.o.hall().whisper(p, { t: 'news', peer: '', n: 'ประกาศ', k: 'say', v: s, one: 1 }); }
  next(n, now) { const ms = n.every * MIN; return n.when + Math.max(1, Math.ceil((now - n.when) / ms + 1e-9)) * ms; }
  tick(now = Date.now()) { let said = false; for (const n of this.q.notes) { if (n.off) continue; if (n.until && now > n.until) { n.off = 'over'; this.later(); continue; } if (!n.when || now < n.when) continue; this.tell(n.s); said = true; n.said++; if (n.every) { n.when = this.next(n, now); if (n.until && n.when > n.until && !n.greet) n.off = 'over'; } else { n.when = 0; if (!n.greet) n.off = 'over'; } } if (said) this.keep().catch(e => this.o.log('somsee: ' + e.message)); /* at once, or it is said again after a fall */
    for (const [L, f] of [['mute', t => t], ['ban', b => b.until]]) for (const k in this.q[L]) { const t = f(this.q[L][k]); if (t && now > t) { delete this.q[L][k]; this.later(); } } }

  // ---- presents and codes, on the side of the game
  /** the acts of a page, for hero.mjs */
  get acts() { return { post: (g, h, q) => { if (!isObj(q)) return { ok: false, why: 'คำสั่งไม่ถูกต้อง' }; if (!(h.posts ||= new Bucket(2, 30)).may()) return { ok: false, why: SLOW }; if (q.do === 'look') return { ok: true, L: this.letters(h).map(g => ({ id: g.id, title: g.title, text: g.text, items: g.items, gold: g.gold, until: g.until })) }; if (q.do === 'take') return this.take(h, q.id); if (q.do === 'code') return this.turn(h, () => this.code(h, q.code)); return { ok: false, why: 'คำสั่งไม่ถูกต้อง' }; } }; }
  turn(h, fn) { const p = (h.postT || Promise.resolve()).then(fn); h.postT = p.catch(() => { }); return p; }
  fits(g, h, now = Date.now()) { if (g.off || now > g.until || own(h.post.got, g.id)) return false; const to = g.to; return to.ids ? to.ids.includes(h.id) : !((h.made || 0) > g.at) /* whoever only comes for it gets nothing: a new guest costs nobody anything */ && (to.kind === 'all' || (h.lv >= to.min && h.lv <= to.max && (!to.job || (to.job === 'novice' ? !h.t.job : h.t.job === to.job)) && (!to.god || !!h.t.god))); }
  letters(h) { return this.q.gifts.filter(g => this.fits(g, h)); }
  /** into the bag; what does not fit there goes into the store. true = something did */
  grant(h, items, gold, why) { const t = h.t; let home = false; mark(t); for (const [k, n] of items) { if (!valid(k)) continue; if ((t.bag[k] || 0) + n <= FULL) give(t, k, n); else { t.store[k] = Math.min(FULL, (t.store[k] || 0) + n); home = true; } } t.gold = Math.min(RICH, t.gold + gold); mark(t, why); h.dirty = true; for (const [k] of items) if (valid(k)) this.o.game.story(h, { do: 'get', id: base(k) }); return home; }
  /** is there a place for all of it, in the bag or in the store? What was given must be there to the last coin */
  room(h, items, gold) { const t = h.t; return t.gold + gold <= RICH && items.every(([k, n]) => !valid(k) || (t.bag[k] || 0) + n <= FULL || (t.store[k] || 0) + n <= FULL); }
  opened(o, h) { o.n++; o.last = [[h.t.name, Date.now()], ...(o.last || [])].slice(0, 100); this.later(); }
  take(h, id) { const g = this.q.gifts.find(g => g.id === id); if (!g || !this.fits(g, h)) return { ok: false, why: 'ของขวัญนี้รับไปแล้วหรือหมดเวลาแล้ว' }; if (!this.room(h, g.items, g.gold)) return { ok: false, why: TIGHT }; const now = Date.now(); h.post.got[g.id] = now; const home = this.grant(h, g.items, g.gold, 'post'); this.opened(g, h); this.o.count.add('gift'); return { ok: true, items: g.items, gold: g.gold, title: g.title, ...(home ? { home: 1 } : {}) }; }
  /** a code: first it is written down that one more of it is gone, then he gets it, then the note goes. Whatever is cut off in between is brought to its end when he comes back (mend) */
  async code(h, s) {
    const no = why => ({ ok: false, why }), code = codeOf(s), at = h.p?.line?.home, T = this.o.tally, t = `code:${h.id}`; /* only wrong ones count: a whole town may sit behind one address of a phone network */ const th = `codes:${at?.at}`; if (T.hit(t, 10, 10 * MIN) || (at && T.hit(th, 40 * at.k, 10 * MIN) && (T.back(t), true))) return no('ลองหลายครั้งเกินไป รอสักสิบนาทีแล้วลองใหม่'); { const r = await this.o.cash.use(h, s); /* a card with diamonds */ if (r) { T.back(t); if (at) T.back(th); return r; } } if (!CODE.test(code)) return no('โค้ดนี้ไม่ถูกต้อง'); this.mend(h); /* he asks again after a broken line: he has it already */ const had = h.after; h.after = null; if (had?.c.code === code && Date.now() - had.at < 2 * MIN) { const c = had.c; T.back(t); if (at) T.back(th); return { ok: true, items: c.items, gold: c.gold, title: c.title }; }
    const now = Date.now(), c = this.q.coupons.find(c => c.code === code); if (!c || !c.on || now < c.from) return no('ไม่มีโค้ดนี้'); if (c.until && now > c.until) return no('โค้ดนี้หมดเวลาแล้ว'); if (c.member && !h.name) return no('โค้ดนี้ใช้ได้เมื่อมีบัญชี สมัครบัญชีก่อนแล้วใส่ใหม่'); if (h.lv < c.min) return no(`โค้ดนี้ใช้ได้ตั้งแต่เลเวล ${c.min}`); if ((h.post.cup[c.id] || 0) + Object.values(c.open).filter(id => id === h.id).length >= c.each) return no(c.each > 1 ? 'ใช้โค้ดนี้ครบจำนวนแล้ว' : 'ใช้โค้ดนี้ไปแล้ว'); if (c.most && c.n >= c.most) return no('โค้ดนี้มีคนใช้ครบแล้ว'); if (!this.room(h, c.items, c.gold)) return no(TIGHT);
    T.back(t); if (at) T.back(th); const op = id8(); c.n++; c.open[op] = h.id; try { await this.keep(); } catch (e) { c.n--; delete c.open[op]; throw e; } if (this.o.game.heroes.get(h.id) !== h || !h.t) return no('ใส่โค้ดแล้ว เข้าเกมใหม่เพื่อรับของ'); const home = this.redeem(h, c, op); if (await this.o.game.store(h, true) !== false) delete c.open[op]; this.later(); return { ok: true, items: c.items, gold: c.gold, title: c.title, ...(home ? { home: 1 } : {}) }; }
  redeem(h, c, op) { const P = h.post; P.ops.push(op); if (P.ops.length > 40) P.ops.shift(); P.cup[c.id] = (P.cup[c.id] || 0) + 1; P.at[c.id] = Date.now(); const home = this.grant(h, c.items, c.gold, 'coupon'); c.last = [[h.t.name, Date.now()], ...(c.last || [])].slice(0, 100); this.later(); this.o.count.add('cup'); return home; }
  /** codes of his that were cut off by the end of the machine: his own book knows whether he has had them */
  mend(h) { for (const c of this.q.coupons) for (const op in c.open) if (c.open[op] === h.id) { if (!h.post.ops.includes(op)) { if (!this.room(h, c.items, c.gold)) continue; /* it waits until there is a place for it */ this.redeem(h, c, op); h.after = { c, at: Date.now() }; this.o.log(`a coupon of ${h.name || 'a guest'} was given after all`); } const done = r => { if (r === false) return; delete c.open[op]; this.later(); }; this.o.game.store(h, true).then(done, () => { }); } }
  /** somebody begins to play: before his page hears of him */
  begin(h) { return this.turn(h, () => { /* the machine fell just after he got his name: what was meant for the guest */ if (h.from && this.meant(h.from)) this.moved(h.from, h.id); this.mend(h); /* what nobody knows any more need not be remembered */ const G = new Set(this.q.gifts.map(g => g.id)), C = new Set(this.q.coupons.map(c => c.id)); for (const k in h.post.got) if (!G.has(k)) delete h.post.got[k]; for (const k in h.post.cup) if (!C.has(k)) { delete h.post.cup[k]; delete h.post.at[k]; } }); }
  /** and when it has: are there letters, and is there something everybody should read who comes in */
  begun(h, back) { const now = Date.now(), n = this.letters(h).length; if (n) h.push({ ev: [{ t: 'post', n }] }); if (back) return; for (const e of this.q.notes) if (e.greet && !e.off && !(e.when > now && !e.said) && (!e.until || now < e.until)) setTimeout(() => { if (h.p) this.one(h.p, e.s); }, 4000).unref(); }
  /** everybody who is here looks whether something new is for him */
  ring(g) { let n = 0; for (const h of this.o.game.heroes.values()) if (h.p && h.t && this.fits(g, h)) { n++; h.push({ ev: [{ t: 'post', n: this.letters(h).length }] }); } return n; }
  meant(id) { return this.q.gifts.some(g => g.to.ids?.includes(id)) || this.q.coupons.some(c => Object.values(c.open).includes(id)) || own(this.q.mute, id) || own(this.q.ban, id); }
  /** a guest has an account now: what was meant for him still is */
  moved(from, to) { for (const g of this.q.gifts) if (g.to.ids?.includes(from)) g.to.ids = g.to.ids.map(i => i === from ? to : i); for (const c of this.q.coupons) for (const op in c.open) if (c.open[op] === from) c.open[op] = to; for (const M of [this.q.mute, this.q.ban]) if (own(M, from)) { M[to] = M[from]; delete M[from]; } this.later(); }

  // ---- who may not speak, who may not play
  /** is this page's player silent for a while? He is told so, once a minute */
  hush(p) { const t = p.id && own(this.q.mute, p.id) ? this.q.mute[p.id] : 0, now = Date.now(); if (!(t > now)) return false; if (now - (p.hushT || 0) > MIN) { p.hushT = now; this.one(p, `คุณถูกพักการพูดคุยไว้อีก ${span(t - now)}`); } return true; }
  /** why this account may not come in; null = it may */
  barred(id) { const b = own(this.q.ban, id) ? this.q.ban[id] : null; if (!b || (b.until && Date.now() > b.until)) return null; return `บัญชีนี้ถูกระงับ${b.until ? `อีก ${span(b.until - Date.now())}` : ''}${b.why ? ` เพราะ${b.why}` : ''}`; }
  heard(p, line) { this.said.push({ at: line.at, id: p.id || '', n: line.n, s: line.s, w: line.w, land: p.land || '' }); if (this.said.length > 200) this.said.shift(); }

  // ---- what comes from the page, looked at piece by piece
  things(b) { const L = b.items ?? []; if (!Array.isArray(L) || L.length > 12) bad('ใส่ของได้ไม่เกิน 12 อย่าง'); const seen = new Set(), items = L.map(e => { const [k, n] = Array.isArray(e) ? e : []; if (typeof k !== 'string' || k.length > 60 || !valid(k) || maker(k)) bad('มีของที่เกมไม่รู้จัก'); if (!int(n, 1, FULL)) bad(`จำนวนต้องอยู่ระหว่าง 1 ถึง ${FULL}`); if (seen.has(k)) bad('มีของอย่างเดียวกันสองแถว รวมเป็นแถวเดียว'); seen.add(k); return [k, n]; }); const gold = b.gold ?? 0; if (!int(gold, 0, 1e8)) bad('เหรียญใส่ได้ 0 ถึง 100,000,000'); if (!items.length && !gold) bad('ยังไม่ได้ใส่ของหรือเหรียญ'); return { items, gold }; }
  text(s, n, what) { const t = words(s, n + 1); if (!t) bad(`ยังไม่ได้ใส่${what}`); if ([...t].length > n) bad(`${what}ยาวได้ไม่เกิน ${n} ตัว`); return t; }
  time(v, what) { if (v === undefined || v === null || v === 0) return 0; if (!int(v, 1, 9e15)) bad(`${what}ไม่ถูกต้อง`); if (v < Date.now() - MIN) bad(`${what}ผ่านไปแล้ว`); if (v > Date.now() + 400 * DAY) bad(`${what}ไกลเกินไป`); return v; }
  tale(q) { return [...q.items.map(([k, n]) => `${label(k)} ${num(n)}`), ...(q.gold ? [`${num(q.gold)} เหรียญ`] : [])].join(', '); }
  /** the accounts that are meant by these names: of accounts, of travellers, or ids */
  async names(L) { if (!Array.isArray(L) || !L.length || L.length > 50) bad('ใส่ชื่อผู้รับ 1 ถึง 50 คน'); const out = new Set(), lost = [], twins = []; for (const s of L) { const v = typeof s === 'string' ? s.trim().slice(0, 80) : ''; if (!v) continue; if (ID.test(v) && await this.o.accounts.read(v)) { out.add(v); continue; } const n = nameOf(v), id = n && idOf(n), a = id && await this.o.accounts.read(id); if (a && !a.guest) { out.add(id); continue; } const low = v.toLowerCase(), M = [...this.o.count.who].filter(([, e]) => e.tn && e.tn.toLowerCase() === low); if (M.length === 1) out.add(M[0][0]); else (M.length ? twins : lost).push(v); } if (lost.length) throw new No(400, 'who', `ไม่พบ ${lost.join(', ')}`); if (twins.length) throw new No(400, 'who', `มีตัวละครชื่อ ${twins.join(', ')} หลายคน ใช้ชื่อบัญชี หรือส่งจากหน้าของผู้เล่นคนนั้น`); if (!out.size) bad('ใส่ชื่อผู้รับ 1 ถึง 50 คน'); return [...out]; }
  async acc(id) { if (typeof id !== 'string' || !ID.test(id)) throw new No(404, 'gone', AWAY); const q = await this.o.accounts.read(id); if (!q) throw new No(404, 'gone', AWAY); return q; }
  called(q) { return q.guest ? `${q.saves?.me?.t?.name || 'คนที่ยังไม่มีตัวละคร'} (ยังไม่สมัคร)` : q.name; }
  /** all lines of an account */
  *lines(id) { for (const p of this.o.hall().people.values()) if (p.id === id) yield p; }
  live(id) { const h = this.o.game.heroes.get(id); return h?.t ? h : null; }
}

const DO = {
  logout(b, ip, me) { this.q.in = this.q.in.filter(e => e !== me); this.note('ออกจากหน้านี้', ip); return { $head: this.wear('', 0) }; },
  'logout-all'(b, ip) { this.q.in = []; this.note('ให้ทุกเครื่องออกจากหน้านี้', ip); return { $head: this.wear('', 0) }; },
  async look() {
    const { count: C, game, guard: G } = this.o, H = [...game.heroes.values()].filter(h => h.p && h.t), hall = this.o.hall(), tell = f => { const M = new Map(); for (const h of H) M.set(f(h), (M.get(f(h)) || 0) + 1); return [...M].sort((a, b) => b[1] - a[1]); }, host = { ...await C.host(), build: this.o.build, max: this.o.max }, day = C.series('day').L, W = [], warn = (k, s, bad = false) => W.push({ k, s, bad }), GB = 2 ** 30, now = Date.now();
    if (host.disk && (host.disk.free < GB || host.disk.free < host.disk.total * 0.05)) warn('disk', `ดิสก์เหลือ ${(host.disk.free / GB).toFixed(1)} GB ถ้าเต็มจะบันทึกข้อมูลผู้เล่นไม่ได้`, true); else if (host.disk && host.disk.free < host.disk.total * 0.15) warn('disk', `ดิสก์เหลือ ${(host.disk.free / GB).toFixed(1)} GB`); if (host.limit && host.rss > host.limit * 0.85) warn('mem', 'เกมใช้หน่วยความจำใกล้เต็มแล้ว', true); if (host.lag.high > 120) warn('lag', `เซิร์ฟเวอร์ตอบช้า ช้าสุด ${num(host.lag.max)} มิลลิวินาที`, host.lag.high > 400); if (hall.n > this.o.max * 0.9) warn('full', `คนเกือบเต็มแล้ว รับได้ ${num(this.o.max)} คน`, true);
    { const L = host.boots.filter(b => now - b.at < DAY && !b.clean).length; if (L) warn('boot', `เกมหยุดเองแล้วเปิดใหม่ ${L} ครั้งใน 24 ชั่วโมงนี้`, L > 2); } if (host.backup ? now - host.backup.at > 36 * HOUR : host.up > 36 * 3600) warn('backup', host.backup ? `ไม่ได้สำรองข้อมูลมา ${span(now - host.backup.at)}` : 'ยังไม่เห็นการสำรองข้อมูล ลองสั่ง phasai backup บนเครื่อง', true); if (C.d.err) warn('err', `วันนี้มีข้อผิดพลาดในบันทึก ${num(C.d.err)} ครั้ง`); { const n = this.q.log.filter(e => now - e.at < DAY && e.s === WRONG).length; if (n) warn('key', `มีคนใส่กุญแจของหน้านี้ผิดใน 24 ชั่วโมงนี้ จาก ${n} ที่`); }
    if (G) { const n = G.worry(); if (n) warn('watch', `มีผู้เล่นน่าสงสัย ${num(n)} คน ดูที่หน้าตรวจตรา`, true); if (G.shut) warn('shut', G.shut.on ? 'ปิดปรับปรุงอยู่ ยังไม่มีใครเข้าเล่นได้' : G.shut.again ? 'กำลังนับถอยหลังเปิดเซิร์ฟเวอร์ใหม่' : 'กำลังนับถอยหลังปิดปรับปรุง', true); if (!G.rules.join || !G.rules.guest) warn('rules', !G.rules.join && !G.rules.guest ? 'ไม่รับคนใหม่เลย ทั้งแบบสมัครและไม่สมัคร' : !G.rules.join ? 'ปิดรับสมัครบัญชีใหม่อยู่' : 'ไม่รับคนใหม่ที่ยังไม่สมัคร'); }
    return { now, host, ...(G ? { shut: G.shut, rules: G.rules, again: !!this.o.restart } : {}), on: { n: H.length, open: hall.n, guests: H.filter(h => !h.name).length, auto: H.filter(h => h.auto).length, lines: hall.wires.size, top: C.d.top, best: C.best }, people: C.people(), today: day.at(-1), yesterday: day.find(r => r.t === day.at(-1).t - DAY) || null, lands: tell(h => h.land), jobs: tell(h => h.t.job || 'novice'), lvs: tell(h => stage(h.lv)).sort((a, b) => a[0] - b[0]), warn: W }; },
  series({ by }) { if (!['min', 'hour', 'day'].includes(by)) bad('คำสั่งไม่ถูกต้อง'); return this.o.count.series(by); },
  money({ days }) { if (!int(days, 1, 30)) bad('คำสั่งไม่ถูกต้อง'); return this.o.count.money(days); },
  online() { return { L: [...this.o.game.heroes.values()].filter(h => h.p && h.t).map(h => ({ id: h.id, name: h.name || null, tn: h.t.name, lv: h.lv, job: h.t.job || null, adv: !!h.t.adv, god: !!h.t.god, sex: h.t.sex, land: h.land, at: h.since, auto: !!h.auto, gold: h.t.gold, mute: this.q.mute[h.id] || 0 })) }; },
  chat() { return { L: this.said }; },
  census({ again }) { const C = this.o.count, c = C.census; if (again === true && !c.busy && Date.now() - c.at > (C.o.fast ? 0 : MIN)) C.scan().catch(e => this.o.log('stats: ' + e.stack)); return { busy: c.busy, done: c.done, of: c.of, at: c.at, T: c.at ? C.all(this.o.realm) : null }; },
  find(b) {
    const q = typeof b.q === 'string' ? b.q.trim().toLowerCase().slice(0, 40) : '', S = { seen: (e, id) => this.live(id) ? 9e15 : e.seen, lv: (e, id) => this.live(id)?.lv || e.lv, gold: (e, id) => this.live(id)?.t.gold || e.gold, made: e => e.made }, f = typeof b.sort === 'string' && own(S, b.sort) ? S[b.sort] : S.seen, page = int(b.page, 0, 1e5) ? b.page : 0; const now = Date.now();
    const L = [...this.o.count.who].filter(([id, e]) => (!q || (e.name || '').toLowerCase().includes(q) || (e.tn || '').toLowerCase().includes(q) || id === q) && (!b.on || this.o.game.heroes.get(id)?.p) && (!b.bad || own(this.q.ban, id) || own(this.q.mute, id))).map(([id, e]) => [id, e, f(e, id)]).sort((x, y) => y[2] - x[2]);
    return { n: L.length, page, L: L.slice(page * 30, page * 30 + 30).map(([id, e]) => ({ ...this.o.count.one(id, e), adv: this.live(id) ? !!this.live(id).t.adv : e.adv, seen: e.seen, made: e.made, on: !!this.live(id)?.p, ban: this.barred(id) ? this.q.ban[id].until || 1 : 0, mute: this.q.mute[id] > now ? this.q.mute[id] : 0 })) }; },
  async who({ id }) {
    const q = await this.acc(id), h = this.live(id), me = h ? h.save() : q.saves?.me, t = me?.t, lv = me?.l?.[0] || 1, P = h?.post || me?.post, B = this.q.ban[id], when = L => Object.entries(L || {}), got = [...when(P?.got).map(([k, at]) => [at, this.q.gifts.find(g => g.id === k)?.title, 'gift']), ...when(P?.at).map(([k, at]) => [at, this.q.coupons.find(c => c.id === k)?.code, 'cup'])].filter(e => e[1]).sort((a, b) => b[0] - a[0]).slice(0, 50), g = this.o.realm.clans.mine(id), bag = o => Object.entries(isObj(o) ? o : {});
    return { id, name: q.guest ? null : q.name, ...(this.o.guard ? (e => ({ score: e ? this.o.guard.score(e) : 0, marks: e ? this.o.guard.marks(e) : [], ips: e ? Object.entries(e.ip).map(([net, v]) => ({ net, ip: v[0], from: v[1], at: v[2] })).sort((a, b) => b.at - a.at) : [], rate: this.o.guard.rate(id) }))(this.o.guard.who.get(id)) : {}), made: q.made, seen: h?.p ? Date.now() : q.seen, on: !!h?.p, land: h?.land || me?.r || null, at: h ? [Math.round(h.x), Math.round(h.z)] : null, ban: B && this.barred(id) ? { until: B.until, why: B.why } : null, mute: this.q.mute[id] > Date.now() ? this.q.mute[id] : 0, tn: t?.name || null, ...(t ? { sex: t.sex, lv, exp: lv >= TOP ? 0 : Math.min(1, (me.l[1] || 0) / climb(lv)), job: t.job || null, adv: !!t.adv, god: !!t.god, gold: t.gold, st: t.st, wear: ['arm', 'shield', 'hat', 'mask', 'mouth', 'armor', 'cape', 'shoes', 'ring', 'ring2'].filter(s => t[s]).map(s => [s, t[s]]), bag: bag(t.bag), store: bag(t.store), pets: (t.pets || []).map(p => ({ k: p.k, n: p.name, lv: p.lv })), stall: !!t.stall?.open, till: t.stall?.till || 0, kills: Object.values(t.book || {}).reduce((s, n) => s + n, 0) } : {}), dia: P?.dia || 0, diasum: P?.sum || 0, buys: (P?.buys || []).slice(-20).reverse(), wait: this.o.cash.q.tops.filter(e => !e.got && e.to === id).reduce((s, e) => s + e.dia, 0) /* comes to him when he plays */, guild: g ? { n: g.n, r: g.men.find(m => m.id === id).r } : null, saves: (q.old || []).map(o => ({ rev: o.rev, at: o.at, tn: o.saves?.me?.t?.name || null, lv: o.saves?.me?.l?.[0] || 0, gold: o.saves?.me?.t?.gold || 0 })), got }; },

  // ---- about one player
  async kick({ id }, ip) { const q = await this.acc(id); if (!this.live(id)?.p) bad('คนนี้ไม่ได้อยู่ในเกม'); await this.o.game.rest(id); await this.o.game.part(id); this.note(`ให้ ${this.called(q)} ออกจากเกม`, ip); return {}; },
  async mute({ id, min }, ip) { const q = await this.acc(id); if (!int(min, 0, 60 * 24 * 365)) bad('เวลาไม่ถูกต้อง'); if (min) { this.q.mute[id] = Date.now() + min * MIN; for (const p of this.lines(id)) p.hushT = 0; } else delete this.q.mute[id]; this.note(min ? `พักการพูดของ ${this.called(q)} ${span(min * MIN)}` : `ให้ ${this.called(q)} พูดได้แล้ว`, ip); await this.keep(); return {}; },
  async ban({ id, hours, why }, ip) { const q = await this.acc(id); if (!int(hours, 0, 24 * 3650)) bad('เวลาไม่ถูกต้อง'); const w = words(why, 80); this.q.ban[id] = { until: hours ? Date.now() + hours * HOUR : 0, why: w, at: Date.now() }; await this.keep(); await this.o.game.rest(id); await this.o.game.part(id); for (const p of [...this.lines(id)]) p.line?.wire.close(1012, 'come back'); this.note(`ระงับบัญชี ${this.called(q)} ${hours ? span(hours * HOUR) : 'ไม่มีกำหนด'}${w ? ` เพราะ${w}` : ''}`, ip); return {}; },
  async free({ id }, ip) { const q = await this.acc(id); delete this.q.ban[id]; this.note(`ปลดระงับ ${this.called(q)}`, ip); await this.keep(); return {}; },
  /** somebody who is stuck: he stands in the town when he presses 'play' again */
  async home({ id }, ip) { await this.acc(id); await this.o.game.rest(id); const A = this.o.accounts, q = await A.lock(id, async () => { await this.o.game.part(id, true); const q = await A.read(id); if (!q?.saves?.me) bad('คนนี้ยังไม่มีตัวละคร'); q.saves.me.r = 'home'; delete q.saves.me.p; await A.write(id, q); return q; }); this.note(`พา ${this.called(q)} กลับเมือง`, ip); return {}; },
  async pass({ id }, ip) { const A = this.o.accounts, q0 = await this.acc(id); if (q0.guest) bad('คนนี้ยังไม่ได้สมัครบัญชี จึงไม่มีรหัสผ่าน'); const pass = pick(10).toLowerCase(), pw = await A.seal(pass); await A.lock(id, async () => { const q = await A.read(id); if (!q) throw new No(404, 'gone', AWAY); q.pw = pw; q.keys = []; await A.write(id, q); }); for (const p of [...this.lines(id)]) p.line?.wire.close(1012, 'new password'); this.note(`ตั้งรหัสผ่านใหม่ให้ ${this.called(q0)}`, ip); return { pass }; },

  // ---- words to everybody
  notes() { return { L: [...this.q.notes].reverse() }; },
  async note(b, ip) {
    const s = this.text(b.s, 160, 'ข้อความ'), when = this.time(b.when, 'เวลาเริ่ม'), until = this.time(b.until, 'เวลาสิ้นสุด'), every = b.every ?? 0, greet = b.greet === true, now = Date.now(); if (every && !int(every, 5, 1440)) bad('ประกาศซ้ำได้ทุก 5 ถึง 1,440 นาที'); if (every && !until) bad('ประกาศซ้ำต้องมีเวลาสิ้นสุด'); if (greet && !until) bad('ประกาศสำหรับคนที่เพิ่งเข้าเกมต้องมีเวลาสิ้นสุด'); if (until && until <= (when || now)) bad('เวลาสิ้นสุดต้องอยู่หลังเวลาเริ่ม'); if (this.q.notes.filter(n => !n.off).length >= 30) bad('มีประกาศที่ยังทำงานอยู่ 30 รายการแล้ว หยุดบางรายการก่อน');
    const n = { id: id8(), s, at: now, when: when || (every ? now + every * MIN : 0), every, until, greet, said: 0, off: false }; if (!when) { this.tell(s); n.said = 1; if (!every && !greet) n.off = 'over'; } this.q.notes.push(n); /* the oldest that are over go */ while (this.q.notes.length > 100) { const i = this.q.notes.findIndex(n => n.off); this.q.notes.splice(Math.max(0, i), 1); } this.note(`ประกาศ${when ? 'ล่วงหน้า' : ''}: ${s}`, ip); await this.keep(); return { id: n.id }; },
  async 'note-off'({ id }, ip) { const n = this.q.notes.find(n => n.id === id); if (!n) throw new No(404, 'gone', 'ไม่มีประกาศนี้แล้ว'); n.off ||= 'stop'; this.note(`หยุดประกาศ: ${n.s}`, ip); await this.keep(); return {}; },

  // ---- presents
  gifts() { return { L: [...this.q.gifts].reverse().map(({ to: { ids, ...to }, ...g }) => ({ ...g, to: { ...to, ...(ids ? { many: ids.length } : {}) } })) }; },
  async gift(b, ip) {
    const title = this.text(b.title, 40, 'หัวข้อ'), text = words(b.text ?? '', 300), q = this.things(b), t = isObj(b.to) ? b.to : {}, days = b.days, now = Date.now(); if (!int(days, 1, 90)) bad('เก็บไว้ให้รับได้ 1 ถึง 90 วัน'); let to; if (t.kind === 'all') to = { kind: 'all' }; else if (t.kind === 'online') { to = { kind: 'online', ids: [...this.o.game.heroes.values()].filter(h => h.p && h.t).map(h => h.id) }; if (!to.ids.length) bad('ตอนนี้ไม่มีใครอยู่ในเกม'); } else if (t.kind === 'names') { const ids = await this.names(t.names), L = []; for (const i of ids) L.push(this.called(await this.acc(i))); to = { kind: 'names', names: L, ids }; } else if (t.kind === 'some') { const { min = 1, max = 120 } = t; if (!int(min, 1, 120) || !int(max, min, 120)) bad('ช่วงเลเวลไม่ถูกต้อง'); if (t.job && t.job !== 'novice' && !isJob(t.job)) bad('ไม่มีอาชีพนี้'); to = { kind: 'some', min, max, ...(t.job ? { job: t.job } : {}), ...(t.god === true ? { god: true } : {}) }; } else bad('ยังไม่ได้เลือกผู้รับ');
    const g = { id: id8(), title, text, ...q, to, at: now, until: now + days * DAY, n: 0, last: [], off: false }, meant = to.ids ? to.ids.length : [...this.o.count.who.values()].filter(e => e.tn && (to.kind === 'all' || (e.lv >= to.min && e.lv <= to.max && (!to.job || (e.job || 'novice') === to.job) && (!to.god || e.god)))).length; if (this.q.gifts.filter(g => !g.off && now < g.until).length >= 100) bad('มีของขวัญที่ยังรับได้ 100 รายการแล้ว หยุดบางรายการก่อน'); this.q.gifts.push(g); while (this.q.gifts.length > 300) { const i = this.q.gifts.findIndex(g => g.off || now > g.until); this.q.gifts.splice(Math.max(0, i), 1); }
    try { await this.keep(); } catch (e) { this.q.gifts = this.q.gifts.filter(o => o !== g); throw e; } this.note(`ส่งของขวัญ "${title}" (${this.tale(q)}) ให้${{ all: 'ทุกคน', online: `คนที่ออนไลน์ ${num(meant)} คน`, some: `เลเวล ${to.min}-${to.max}${to.job ? ` ${(JOBS[to.job] || NOVICE).name}` : ''}${to.god ? ' ระดับ God' : ''}` }[to.kind] || ' ' + to.names.join(', ')}`, ip); this.ring(g); return { id: g.id, n: meant }; },
  async 'gift-off'({ id }, ip) { const g = this.q.gifts.find(g => g.id === id); if (!g) throw new No(404, 'gone', 'ไม่มีของขวัญนี้แล้ว'); g.off = true; this.note(`หยุดแจกของขวัญ "${g.title}"`, ip); await this.keep(); return {}; },

  // ---- coupon codes
  coupons() { return { L: [...this.q.coupons].reverse().map(({ open, ...c }) => c) }; },
  async coupon(b, ip) {
    const code = b.code ? codeOf(b.code) : pick(10), title = this.text(b.title, 40, 'ชื่อคูปอง'), q = this.things(b), most = b.most ?? 0, each = b.each ?? 1, min = b.min ?? 1, now = Date.now(); if (!CODE.test(code)) bad('โค้ดใช้ได้ 4 ถึง 24 ตัว เป็นตัวอักษรไทย A-Z ตัวเลข ขีดกลาง หรือขีดล่าง'); if (!int(most, 0, 1e6)) bad('จำนวนทั้งหมดไม่ถูกต้อง'); if (!int(each, 1, 100)) bad('จำนวนต่อคนต้องอยู่ระหว่าง 1 ถึง 100'); if (!int(min, 1, 120)) bad('เลเวลไม่ถูกต้อง'); const from = this.time(b.from, 'เวลาเริ่ม'), until = this.time(b.until, 'เวลาสิ้นสุด'); if (until && until <= (from || now)) bad('เวลาสิ้นสุดต้องอยู่หลังเวลาเริ่ม');
    if (this.q.coupons.some(c => c.code === code)) throw new No(409, 'taken', 'มีโค้ดนี้อยู่แล้ว'); if (this.q.coupons.length >= 500) { const i = this.q.coupons.findIndex(c => !Object.keys(c.open).length && (!c.on || (c.until && now > c.until))); if (i < 0) bad('มีคูปอง 500 รายการแล้ว ปิดบางรายการก่อน'); this.q.coupons.splice(i, 1); }
    const c = { id: id8(), code, title, ...q, most, each, min, member: b.member !== false, from: from || now, until, at: now, n: 0, last: [], on: true, open: {} }; this.q.coupons.push(c); try { await this.keep(); } catch (e) { this.q.coupons = this.q.coupons.filter(o => o !== c); throw e; } this.note(`สร้างคูปอง ${code} (${this.tale(q)})${most ? ` ใช้ได้ ${num(most)} ครั้ง` : ''}`, ip); return { id: c.id, code }; },
  async 'coupon-on'({ id, on }, ip) { const c = this.q.coupons.find(c => c.id === id); if (!c) throw new No(404, 'gone', 'ไม่มีคูปองนี้แล้ว'); c.on = on === true; this.note(`${c.on ? 'เปิด' : 'ปิด'}คูปอง ${c.code}`, ip); await this.keep(); return {}; },

  log() { return { L: this.q.log }; },
  lines({ bad: only }) { const L = [...this.o.count.lines].reverse(); return { L: (only ? L.filter(e => e.bad) : L).map(e => ({ at: e.at, s: e.s, bad: !!e.bad })) }; },
};
const span = ms => { const m = Math.max(1, Math.ceil(ms / MIN)); return m < 90 ? `${m} นาที` : m < 60 * 48 ? `${Math.round(m / 60)} ชั่วโมง` : `${Math.round(m / 1440)} วัน`; };
Object.assign(DO, WATCH, TILL);
