// Accounts and what they have stored: one JSON file for each, named after a hash of the name. Every change is written beside the old file, forced onto the disk
// and then put in its place, so a crash leaves either the old or the new one, never half of one. Nothing is answered before that has happened.
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { house, local } from './limits.mjs';
import { briefs } from '../src/cast.js';

const DAY = 864e5, LIFE = 60 * DAY, KEYS = 12 /* computers logged in at once */, SAVE = 262144, HOUR = 36e5;
const COST = { N: 32768, r: 8, p: 1 };
/** how old (ms) a kept version must be against the next younger one: the five reach from a moment ago to a week back */
const AGES = [0, 10 * 60e3, HOUR, DAY, 7 * DAY];
const sha = s => crypto.createHash('sha256').update(s).digest('hex'), isObj = v => typeof v === 'object' && v !== null && !Array.isArray(v), copy = v => JSON.parse(JSON.stringify(v));

export class No extends Error { constructor(status, code, why, more) { super(code); Object.assign(this, { status, code, why, more }); } }

/** the name as it is shown, or null */
export function name(s) { if (typeof s !== 'string' || s.length > 80) return null; s = s.normalize('NFC').trim(); return /^[A-Za-z0-9_\u0e01-\u0e3a\u0e40-\u0e4e]{3,20}$/.test(s) && !/^[\u0e31\u0e34-\u0e3a\u0e47-\u0e4e]|[\u0e31\u0e34-\u0e3a\u0e47-\u0e4e]{4}/.test(s) ? s : null; }
/** the same for all spellings that look the same: small letters, marks in a fixed order, am and ae in one piece or in two */
export const key = s => s.normalize('NFC').toLowerCase().replace(/\u0e33/g, '\u0e4d\u0e32').replace(/\u0e40\u0e40/g, '\u0e41').replace(/[\u0e31\u0e34-\u0e3a\u0e47-\u0e4e]+/g, m => [...new Set(m)].sort().join(''));
export const VEIL = /^[0-9a-f]{24}$/; /* no name of an account is that long */
export const idOf = n => sha('phasai:' + key(n)).slice(0, 40);
const secret = s => typeof s === 'string' && s.length <= 400 && [...s].length >= 6 && [...s].length <= 100 ? s.normalize('NFC') : null;

/** a save as it may be stored: a few named objects or null. Its inside is the game's business, only its size and depth are ours */
export function sane(saves) { if (!isObj(saves)) return null; const o = { me: null, lab: null }, K = Object.keys(saves); if (K.length > 8) return null; for (const k of K) { if (!/^[a-z]{1,12}$/.test(k) || k === 'constructor' || (saves[k] !== null && !isObj(saves[k]))) return null; o[k] = saves[k]; } let n = 50000; const walk = (v, d) => { if (typeof v !== 'object' || v === null) return true; if (d > 32 || --n < 0) return false; for (const k of Object.keys(v)) if (k === '__proto__' || !walk(v[k], d + 1)) return false; return true; }; return walk(o, 0) && Buffer.byteLength(JSON.stringify(o)) <= SAVE ? o : null; }

/** how one gets into an account, for the page */ const how = q => ({ google: !!q.g, pass: !!q.pw?.h });

export class Accounts {
  /** on(id, account or null, the guest it was, true = made just now): somebody else wants to hear of every change (count.mjs). barred(id): why somebody may not come in (somsee.mjs)
   *  o: { dir, tally, log, joins: new accounts an hour from one address, most: accounts in all, k: limits are multiplied by it (tests) } */
  constructor(o) { this.o = { joins: 20, most: 50000, ...o }; this.dir = path.join(o.dir, 'accounts'); this.locks = new Map(); this.seq = 0; this.busy = 0; this.queue = []; this.count = 0; this.blank = { s: crypto.randomBytes(16).toString('base64'), h: crypto.randomBytes(32).toString('base64'), ...COST }; }
  async open() {
    await fs.mkdir(this.dir, { recursive: true, mode: 0o700 }); /* the folder may lie inside the repository of the game, which is public: git leaves it alone */ await fs.writeFile(path.join(this.o.dir, '.gitignore'), '*\n', { flag: 'wx' }).catch(() => { }); for (const f of await fs.readdir(this.dir)) if (f.endsWith('.tmp')) await fs.rm(path.join(this.dir, f), { force: true }); else if (f.endsWith('.json')) this.count++;
    /* signs the names of pages in the hall, so that they stay the same over a restart */ const f = path.join(this.o.dir, 'secret'); let s = await fs.readFile(f).catch(() => null); if (s?.length !== 32) { s = crypto.randomBytes(32); await this.put(f, s); } return this.secret = s; }
  /** waits until everything is on the disk */
  async close() { while (this.locks.size) await Promise.all([...this.locks.values()]); }

  // ---- files
  file(id) { return path.join(this.dir, id + '.json'); }
  /** null = there is no such account. A file that cannot be read is an error, never a free name */
  async read(id) { let s; try { s = await fs.readFile(this.file(id), 'utf8'); } catch (e) { if (e.code === 'ENOENT') return null; throw e; } const q = JSON.parse(s); if (!isObj(q) || !isObj(q.pw) || typeof q.name !== 'string') throw new Error('damaged account ' + id); return q; }
  async write(id, q, neu) { await this.put(this.file(id), JSON.stringify(q)); this.on?.(id, q, null, neu); }
  async put(file, data) { const tmp = `${file}.${process.pid}.${++this.seq}.tmp`; try { const h = await fs.open(tmp, 'wx', 0o600); try { await h.writeFile(data); await h.sync(); } finally { await h.close(); } await fs.rename(tmp, file); } catch (e) { await fs.rm(tmp, { force: true }).catch(() => { }); throw e; } /* the new name, too, has to reach the disk */ try { const d = await fs.open(path.dirname(file)); try { await d.sync(); } finally { await d.close(); } } catch { /* some file systems cannot */ } }
  /** one after the other for each account: two at once would lose one of the two changes */
  lock(id, fn) { const p = (this.locks.get(id) || Promise.resolve()).then(fn), q = p.catch(() => { }).then(() => { if (this.locks.get(id) === q) this.locks.delete(id); }); this.locks.set(id, q); return p; }

  // ---- passwords
  /** slow on purpose, so only two at a time and not too many waiting: the game goes on meanwhile */
  async scrypt(pass, pw) { if (this.busy >= 2) { if (this.queue.length >= 40) throw new No(503, 'busy', 'ตอนนี้มีคนเข้าพร้อมกันเยอะมาก รอสักครู่แล้วลองใหม่'); await new Promise(r => this.queue.push(r)); } else this.busy++; try { return await new Promise((ok, no) => crypto.scrypt(pass, Buffer.from(pw.s, 'base64'), 32, { N: pw.N, r: pw.r, p: pw.p, maxmem: 256 * pw.N * pw.r }, (e, k) => e ? no(e) : ok(k))); } finally { const next = this.queue.shift(); if (next) next(); else this.busy--; } }
  async seal(pass) { const pw = { s: crypto.randomBytes(16).toString('base64'), ...COST }; pw.h = (await this.scrypt(pass, pw)).toString('base64'); return pw; }
  /** somebody nobody knows takes exactly as long as a wrong password */
  async fits(q, pass) { const own = !!q?.pw?.h /* who comes with Google only has none */, pw = own ? q.pw : this.blank, h = await this.scrypt(pass, pw); return crypto.timingSafeEqual(h, Buffer.from(pw.h, 'base64')) && own; }
  /** counts a try before it is known whether it is right, or a hundred at once would all get through; ok() takes it back.
   *  A name can be tried by the whole world only so often, but whoever has been logged in from this address is not kept out by that */
  guess(id, ip, q) { const T = this.o.tally, at = house(ip), k = (this.o.k || 1) * (local(ip) ? 25 : 1), L = [[`p:${at}`, 25 * k, 15 * 60e3], [`q:${id}:${at}`, 8 * k, 15 * 60e3]]; if (!q?.keys?.some(e => e.ip === this.trace(ip))) L.push([`n:${id}`, 60 * k, HOUR]); const got = []; for (const [n, max, ms] of L) { const wait = T.hit(n, max, ms); if (wait) { got.forEach(e => T.back(e)); throw new No(429, 'slow', `ใส่รหัสผิดหลายครั้งเกินไป รออีก ${span(wait)} แล้วลองใหม่`, { wait }); } got.push(n); } return () => got.forEach(e => T.back(e)); }
  /** what the pages of others get to see instead of the name of an account, with which one logs in. Without the secret of this server nobody finds the name that belongs to it */
  veil(n) { return typeof n !== 'string' || !n ? null : VEIL.test(n) ? n : crypto.createHmac('sha256', this.secret).update('who:' + key(n)).digest('hex').slice(0, 24); }
  trace(ip) { return crypto.createHmac('sha256', this.secret).update('ip:' + house(ip)).digest('hex').slice(0, 16); }

  // ---- tokens: <file>.<32 random bytes>; the file knows only a hash of the second part
  issue(q, id, ip) { const t = crypto.randomBytes(32).toString('base64url'), now = Date.now(); q.keys = (q.keys || []).filter(e => e.until > now).slice(-(KEYS - 1)); q.keys.push({ h: sha(t), at: now, until: now + LIFE, ip: this.trace(ip) }); q.seen = now; return `${id}.${t}`; }
  find(q, t) { const h = Buffer.from(sha(t)), now = Date.now(); let hit = null; for (const e of q.keys || []) if (e.until > now && typeof e.h === 'string' && e.h.length === 64 && crypto.timingSafeEqual(Buffer.from(e.h), h)) hit = e; return hit; }
  /** { id, q, e } of a token, or null. Whoever comes keeps it for another 60 days, noted once a day */
  async who(token) {
    const m = /^([0-9a-f]{40})\.([A-Za-z0-9_-]{43})$/.exec(token || ''); if (!m) return null; const [, id, t] = m, q = await this.read(id), e = q && this.find(q, t); if (!e || this.barred?.(id)) return null;
    if (e.until - Date.now() < LIFE - DAY) await this.lock(id, async () => { const q = await this.read(id), e = q && this.find(q, t); if (e) { e.until = Date.now() + LIFE; q.seen = Date.now(); await this.write(id, q); } }).catch(() => { }); return { id, q, e, t }; }

  // ---- what can be asked for
  /** no room for one more: the last of the disk belongs to those who play already */
  async full() { if (this.count >= this.o.most) return true; const d = await fs.statfs?.(this.dir).catch(() => null); return !!d && d.bavail * d.bsize < 256 << 20; }
  /** one IPv6 customer often has 65536 networks (a /48): together they may use up only a part of what the whole world has */
  wide(kind, at, max) { const m = at.endsWith('::/64') && at.split(':').slice(0, 3).join(':'); return m ? this.o.tally.hit(`${kind}:${m}`, max, HOUR) : 0; }
  /** somebody who plays without a name: an account that only this browser knows. Months without a visit, and it is gone */
  async guest(ip) { const T = this.o.tally, at = house(ip), k = (this.o.k || 1) * (local(ip) ? 25 : 1), w = T.hit(`g:${at}`, 30 * k, HOUR) || this.wide('g6', at, 300 * k) || T.hit('g', 1500 * k, HOUR); if (w) throw new No(429, 'slow', `มีคนเริ่มเล่นใหม่จากที่นี่หลายคนแล้ว รออีก ${span(w)}`, { wait: w }); if (await this.full()) throw new No(503, 'full', 'เซิร์ฟเวอร์รับผู้เล่นใหม่เพิ่มไม่ได้แล้ว'); const id = crypto.randomBytes(20).toString('hex'), now = Date.now(), q = { v: 1, name: '', guest: true, made: now, pw: {}, keys: [], rev: 0, at: 0, saves: { me: null, lab: null }, old: [] }, token = this.issue(q, id, ip); await this.write(id, q, true); this.count++; return { token, name: null }; }
  /** guests nobody has seen for a long time make room */
  async sweep() { for (const f of await fs.readdir(this.dir)) { if (!f.endsWith('.json')) continue; const file = path.join(this.dir, f), s = await fs.stat(file).catch(() => null); if (!s || Date.now() - s.mtimeMs < 30 * DAY) continue; const id = f.slice(0, -5); await this.lock(id, async () => { const q = await this.read(id).catch(() => null); if (q?.guest && Date.now() - (q.seen || q.made) > (q.saves?.me ? 90 : 30) * DAY) { await fs.rm(file, { force: true }); this.count--; this.on?.(id, null); } }); } }
  /** from = the guest who joins: his traveller comes along. last = what has to be written into his file before that; from then on nobody else writes it */
  async join(b, ip, from, last) {
    const n = name(b.name), pass = secret(b.pass); if (!n) throw new No(400, 'name', 'ชื่อใช้ได้ 3 ถึง 20 ตัว เป็นตัวอักษรไทย a-z ตัวเลข 0-9 หรือ _ และไม่มีเว้นวรรค'); if (!pass) throw new No(400, 'pass', 'รหัสผ่านต้องยาว 6 ถึง 100 ตัว'); if (key(n) === key(pass)) throw new No(400, 'pass', 'รหัสผ่านต้องไม่เหมือนชื่อ');
    const T = this.o.tally, at = house(ip), k = (this.o.k || 1) * (local(ip) ? 25 : 1), w = T.hit(`t:${at}`, 60 * k, HOUR); if (w) throw new No(429, 'slow', `ลองหลายครั้งเกินไป รออีก ${span(w)}`, { wait: w });
    return this.make(n, { pass }, ip, from, last); }
  /** the account itself. how: { pass } or { pw: {}, g } for one that is opened by Google (google.mjs). first(id): what has to be on the disk before it */
  async make(n, { pass, ...more }, ip, from, last, first) {
    const id = idOf(n), T = this.o.tally, at = house(ip), k = (this.o.k || 1) * (local(ip) ? 25 : 1); let w = 0;
    return this.lock(id, async () => { if (await this.read(id)) throw new No(409, 'taken', 'มีคนใช้ชื่อนี้แล้ว ลองชื่ออื่น'); if (await this.full()) throw new No(503, 'full', 'เซิร์ฟเวอร์รับบัญชีใหม่เพิ่มไม่ได้แล้ว'); w = T.hit(`j:${at}`, this.o.joins * k, HOUR) || this.wide('j6', at, Math.max(150, this.o.joins) * k) || T.hit('j', 600 * k, HOUR); if (w) throw new No(429, 'slow', `มีการสมัครจากที่นี่หลายบัญชีแล้ว รออีก ${span(w)}`, { wait: w });
      const now = Date.now(), q = { v: 1, name: n, made: now, pw: pass ? await this.seal(pass) : {}, ...more, keys: [], rev: 0, at: 0, saves: { me: null, lab: null }, old: [] }, token = this.issue(q, id, ip); await first?.(id); if (from?.q.guest) await this.lock(from.id, async () => { await last?.(); const g = await this.read(from.id); if (!g?.guest) return; q.saves = g.saves; q.old = g.old; q.was = g.made; /* he has been here longer than his name */ q.from = from.id; /* and what was meant for him then still is (somsee.mjs) */ if (g.kept) q.kept = g.kept; /* one file that gets another name: wherever the machine stops, the traveller is there once. Until the end it counts as a guest (login) */ await this.write(from.id, { ...q, name: '', guest: true, keys: [...g.keys, ...q.keys] }); await fs.rename(this.file(from.id), this.file(id)); this.count--; this.on?.(id, q, from.id); }); await this.write(id, q, true); this.count++; this.o.log(`join ${n}`); return { token, name: n, ...how(q) }; }); }
  /** a name nobody has yet, for somebody who has not chosen one */
  async free(word) { for (let i = 0; i < 40; i++) { const n = word + crypto.randomInt(1e5, 1e6 * 10 ** (i >> 3)); if (!await this.read(idOf(n))) return n; } throw new Error('no free name'); }
  /** somebody we know for certain by other means than a password */
  async enter(id, ip, n) { return this.lock(id, async () => { const q = await this.read(id); if (!q) throw new No(404, 'gone', 'ไม่มีบัญชีนี้แล้ว'); if (q.guest) { /* the machine stopped just when he joined: as in login() */ delete q.guest; q.name = n; } const token = this.issue(q, id, ip); await this.write(id, q); this.o.log(`login ${q.name}`); return { token, name: q.name, ...how(q) }; }); }
  /** Google opens this account, too, from now on */
  async tie(w, g) { return this.lock(w.id, async () => { const q = await this.read(w.id); if (!q || !this.find(q, w.t)) throw new No(401, 'token', 'ต้องเข้าสู่ระบบใหม่'); q.g = g; await this.write(w.id, q); this.o.log(`google opens ${q.name}`); }); }
  async login(b, ip) {
    const n = name(b.name), pass = secret(b.pass), no = () => new No(401, 'wrong', 'ชื่อหรือรหัสผ่านไม่ถูกต้อง'); if (!n || !pass) throw no(); const id = idOf(n), q = await this.read(id), ok = this.guess(id, ip, q); if (!await this.fits(q, pass)) { this.o.log(`wrong password from ${ip}`); this.wrong?.(ip); throw no(); } ok(); { const why = this.barred?.(id); if (why) throw new No(403, 'ban', why); }
    return this.lock(id, async () => { const q = await this.read(id); if (!q) throw no(); if (q.guest) { /* the machine stopped just when he joined */ delete q.guest; q.name = n; } const token = this.issue(q, id, ip); await this.write(id, q); this.o.log(`login ${q.name}`); return { token, name: q.name, ...how(q) }; }); }
  async logout(w) { return this.lock(w.id, async () => { const q = await this.read(w.id), e = q && this.find(q, w.t); if (e) { e.until = 0; /* the key is dead, but the place stays known: see guess() */ await this.write(w.id, q); } return {}; }); }
  /** a new password; every other computer has to log in again */
  async pass(w, b, ip) { if (w.q.guest) throw new No(403, 'guest', 'ยังไม่มีบัญชี สมัครบัญชีก่อนแล้วจึงตั้งรหัสผ่านได้'); const pass = secret(b.pass); if (!pass) throw new No(400, 'pass', 'รหัสผ่านใหม่ต้องยาว 6 ถึง 100 ตัว'); if (key(w.q.name) === key(pass)) throw new No(400, 'pass', 'รหัสผ่านต้องไม่เหมือนชื่อ'); const ok = this.guess(w.id, ip, w.q); if (!await this.fits(w.q, secret(b.old) || '')) throw new No(403, 'wrong', 'รหัสผ่านเดิมไม่ถูกต้อง'); ok(); const pw = await this.seal(pass); return this.lock(w.id, async () => { const q = await this.read(w.id), e = q && this.find(q, w.t); if (!e) throw new No(401, 'token', 'ต้องเข้าสู่ระบบใหม่'); q.pw = pw; q.keys = [e]; await this.write(w.id, q); this.o.log(`new password ${q.name}`); return {}; }); }
  /** sid, n: which page wrote it and its how manieth: a page that was closed before it heard the answer finds its own work again by that */
  load(w) { const { q } = w; const { cast, ...saves } = q.saves || {}; return { rev: q.rev, saves, seats: briefs(copy(q.saves || {})) /* the travellers of the account, for the first page */, name: q.name, ...how(q), at: q.at, sid: q.sid || null, n: q.n || 0 }; }
  /** b: { rev: the version this one was made from, saves, sid, n: optional, which page wrote it and its how manieth. A page whose answer got lost asks again: that is no quarrel } */
  async store(w, b) {
    /* a page from before the server kept the travellers: 'stored' would be a lie, and he would play on for hours for nothing. It shows him this text */ if (b.saves?.me) throw new No(400, 'old', 'หน้าเกมนี้เป็นรุ่นเก่า โหลดหน้านี้ใหม่ก่อนเล่นต่อ');
    const saves = sane(b.saves), rev = b.rev; if (!saves || !Number.isSafeInteger(rev) || rev < 0) throw new No(400, 'save', 'ข้อมูลเกมที่ส่งมาไม่ถูกต้อง'); const sid = typeof b.sid === 'string' && /^[\w-]{8,32}$/.test(b.sid) ? b.sid : null, n = Number.isSafeInteger(b.n) ? b.n : 0;
    return this.lock(w.id, async () => { const q = await this.read(w.id); if (!q || !this.find(q, w.t)) throw new No(401, 'token', 'ต้องเข้าสู่ระบบใหม่');
      const mine = sid && q.sid === sid; if (mine && n && n <= q.n) return { rev: q.rev }; /* the traveller itself is the server's own business (hero.mjs): only the one that tries out the classes comes from the page */ saves.me = q.saves?.me || null; delete saves.cast; if (q.saves?.cast) saves.cast = q.saves.cast; if (JSON.stringify(q.saves) !== JSON.stringify(saves)) { q.saves = saves; q.rev = Math.max(q.rev, rev) + 1; } q.at = q.seen = Date.now(); q.sid = sid; q.n = n; await this.write(w.id, q); return { rev: q.rev }; }); }
  /** the version that is replaced goes into the first drawer; what lay there moves on if the next drawer's is old enough to make room. Each has a number of its own, by which the owner finds it again
   *  (admin.mjs): q.rev is what the pages compare, and that stands still while the server writes */
  keep(q) { const O = Array.isArray(q.old) ? q.old : [], L = []; q.kept = Math.max(q.kept || 0, ...O.map(o => +o?.rev || 0)) + 1; let x = { rev: q.kept, at: q.at, saves: q.saves }; for (let i = 0; i < AGES.length; i++) { const y = O[i]; if (!x) { if (y) L.push(y); continue; } if (!y) { L.push(x); x = null; } else if (x.at - y.at >= AGES[i]) { L.push(x); x = y; } else { L.push(y); x = null; } } q.old = L; }
}
const span = s => s < 90 ? `${s} วินาที` : `${Math.ceil(s / 60)} นาที`;
