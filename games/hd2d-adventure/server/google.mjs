// Coming in with a Google account. The page asks for a ticket, the browser goes to Google and comes back with a code, this server swaps the code for who it was, and the
// page fetches its key. Google is asked for nothing but a number that always means the same person: no address, no name. Of that number only a hash is kept.
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { No } from './accounts.mjs';
import { house, local } from './limits.mjs';

const WAIT = 10 * 60e3 /* how long somebody may take over there */, MOST = 5000, COOKIE = 'gate', AUTH = 'https://accounts.google.com/o/oauth2/v2/auth', TOKEN = 'https://oauth2.googleapis.com/token', ISS = ['https://accounts.google.com', 'accounts.google.com'], BACK = '/api/google/back';
const rnd = () => crypto.randomBytes(32).toString('base64url'), sha = s => crypto.createHash('sha256').update(s).digest('base64url'), same = (a, b) => typeof a === 'string' && typeof b === 'string' && a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
/** the two words of the owner's own Google project, as they look there */
export const ID = /^[\w.-]{10,200}\.apps\.googleusercontent\.com$/, SECRET = /^[\w-]{16,120}$/;

export class Google {
  /** o: { dir, accounts, tally, log, set() → { id, secret, on } what the owner has put in (somsee.mjs), open() may new accounts be made, last(id) before a guest becomes an account, auth, token: other addresses, for tests } */
  constructor(o) { this.o = o; this.dir = path.join(o.dir, 'google'); this.wait = new Map(); }
  async open() { await fs.mkdir(this.dir, { recursive: true, mode: 0o700 }); for (const f of await fs.readdir(this.dir)) if (f.endsWith('.tmp')) await fs.rm(path.join(this.dir, f), { force: true }); return this; }
  get on() { const s = this.o.set(); return !!(s?.on && s.id && s.secret); }
  /** where Google sends people back to: the name the game was opened by. Only names the owner has written down over there work */
  home(host) { host = String(host || '').toLowerCase(); if (!/^[a-z0-9.-]{1,253}(:\d{1,5})?$/.test(host)) throw new No(400, 'host', 'เปิดจากที่อยู่นี้ไม่ได้'); return `${/^(localhost|127\.0\.0\.1)(:|$)/.test(host) ? 'http' : 'https'}://${host}`; }
  cookie(host, v, s) { return `${COOKIE}=${v}; Path=/api/google; Max-Age=${s}; HttpOnly; SameSite=Lax${this.home(host).startsWith('https') ? '; Secure' : ''}`; }
  mine(req) { const m = /(?:^|;\s*)gate=([\w-]{43})(?:;|$)/.exec(req.headers.cookie || ''); return m ? m[1] : ''; }

  /** the first step: w = whose key the page has (or null), tie = this account is to be opened by Google as well from now on */
  begin(req, ip, w, tie) {
    const s = this.o.set(), now = Date.now(); if (!this.on) throw new No(403, 'closed', 'ตอนนี้ยังเข้าด้วย Google ไม่ได้'); if (tie && (!w || w.q.guest)) throw new No(401, 'token', 'ต้องเข้าสู่ระบบใหม่'); if (tie && w.q.g) throw new No(409, 'tied', 'บัญชีนี้ผูกกับ Google อยู่แล้ว');
    const wait = this.o.tally.hit(`o:${house(ip)}`, 40 * (local(ip) ? 25 : 1), 15 * 60e3); if (wait) throw new No(429, 'slow', 'ลองหลายครั้งเกินไป รอสักครู่แล้วลองใหม่', { wait }); for (const [k, e] of this.wait) if (now - e.at > WAIT || this.wait.size >= MOST) this.wait.delete(k); else break;
    const home = this.home(req.headers.host), key = rnd(), e = { at: now, state: rnd(), nonce: rnd(), proof: rnd(), back: home + BACK, tie: tie ? w.id : '' }; this.wait.set(sha(key), e); const u = new URL(this.o.auth || AUTH); for (const [k, v] of Object.entries({ client_id: s.id, redirect_uri: e.back, response_type: 'code', scope: 'openid', state: e.state, nonce: e.nonce, code_challenge: sha(e.proof), code_challenge_method: 'S256', prompt: 'select_account' })) u.searchParams.set(k, v);
    return { to: u.href, $head: { 'Set-Cookie': this.cookie(req.headers.host, key, WAIT / 1000) } }; }

  /** the second: the browser is back. Answers where it goes from here */
  async back(req) {
    const q = new URL(req.url, 'http://x').searchParams, k = sha(this.mine(req)), e = this.wait.get(k); /* a link that somebody else began would bring this visitor into the other's account: only the browser that asked may come back */ if (!e || Date.now() - e.at > WAIT || !same(q.get('state') || '', e.state) || e.sub || e.busy) return '/?g=old'; e.busy = true;
    try { if (q.get('error') || !q.get('code')) { this.wait.delete(k); return '/?g=no'; } e.sub = await this.swap(e, q.get('code')); return '/?g=1'; } catch (x) { this.wait.delete(k); this.o.log(`google: ${x.message}`); return '/?g=bad'; } }
  /** the code for a number. The answer comes straight from Google over a line of our own, so its signature need not be looked at (OpenID Connect Core 3.1.3.7) */
  async swap(e, code) {
    const s = this.o.set(), r = await fetch(this.o.token || TOKEN, { method: 'POST', redirect: 'error', signal: AbortSignal.timeout(12000), headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ code, client_id: s.id, client_secret: s.secret, redirect_uri: e.back, grant_type: 'authorization_code', code_verifier: e.proof }) }), q = await r.json().catch(() => ({})); if (!r.ok) throw new Error(`refused ${r.status} ${String(q.error || '').slice(0, 60)}`);
    let t; try { t = JSON.parse(Buffer.from(String(q.id_token).split('.')[1], 'base64url').toString('utf8')); } catch { throw new Error('no id'); } if (!ISS.includes(t.iss) || t.aud !== s.id || !(t.exp * 1000 > Date.now() - 60e3) || !same(t.nonce, e.nonce) || typeof t.sub !== 'string' || !/^[\x21-\x7e]{1,255}$/.test(t.sub)) throw new Error('wrong id'); return t.sub; }

  /** the last: the page of the same browser fetches its key. from = the guest it is until now */
  async done(req, ip, w) {
    const k = sha(this.mine(req)), e = this.wait.get(k); if (!e?.sub || Date.now() - e.at > WAIT) throw new No(410, 'old', 'การเข้าด้วย Google หมดเวลาแล้ว ลองใหม่อีกครั้ง'); this.wait.delete(k); const A = this.o.accounts, $head = { 'Set-Cookie': this.cookie(req.headers.host, '', 0) }, g = crypto.createHmac('sha256', A.secret).update('google:' + e.sub).digest('hex').slice(0, 40), file = path.join(this.dir, g + '.json');
    return A.lock('g:' + g, async () => {
      /* who this is, if he has been here. An account that is gone, or belongs to somebody else by now, counts as none */ let id = null, n = ''; try { ({ id, n } = JSON.parse(await fs.readFile(file, 'utf8'))); } catch (x) { if (x.code !== 'ENOENT' && !(x instanceof SyntaxError)) throw x; } const has = typeof id === 'string' && /^[0-9a-f]{40}$/.test(id) ? await A.read(id) : null, known = has?.g === g;
      if (e.tie) { if (!w || w.id !== e.tie) throw new No(401, 'token', 'ต้องเข้าสู่ระบบใหม่'); if (known && id !== e.tie) throw new No(409, 'other', 'Google นี้ผูกกับบัญชีอื่นในเกมแล้ว'); await A.put(file, JSON.stringify({ id: e.tie, n: w.q.name })); await A.tie(w, g); return { tied: true, name: w.q.name, google: true, $head }; }
      if (known) { const why = A.barred?.(id); if (why) throw new No(403, 'ban', why); return { ...await A.enter(id, ip, n), $head }; }
      if (!this.o.open()) throw new No(403, 'closed', 'ตอนนี้ปิดรับสมัครบัญชีใหม่ชั่วคราว'); n = await A.free('Google_'); /* the file first: if the machine stops in between it points to nobody, and he is asked in anew */ return { ...await A.make(n, { pw: {}, g }, ip, w, w && (() => this.o.last(w.id)), id => A.put(file, JSON.stringify({ id, n }))), fresh: true, $head }; }); }
}
