#!/usr/bin/env node
// The game on a machine of its own: the files, one line to everybody who plays, and accounts with their saves. Node 18 or newer, nothing to install.
//   node server.mjs --port=8080 --host=127.0.0.1 --data=./data        (or PORT, HOST, DATA, ROOT, BASE_ORIGINS, MAXP, PROXY as environment variables)
import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Tally, address, house, local, plain } from './limits.mjs';
import { Files } from './files.mjs';
import { Hall } from './hall.mjs';
import { Accounts, No } from './accounts.mjs';
import { Realm } from './realm.mjs';
import { Game } from './hero.mjs';
import { Deals } from './deal.mjs';
import { greet, refuse } from './ws.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url)), BODY = 524288, SMALL = 4096;
export const VERSION = '1.0.0';

/** o: port, host, data, root, origins [], max, proxy, house (lines from one address), joins, version; the rest is for tests */
export async function start(o = {}) {
  o = { port: 8080, host: '127.0.0.1', data: './data', root: path.join(HERE, '..'), origins: [], max: 500, proxy: 'loopback', house: 40, joins: 20, version: VERSION, grace: 8000, ...o };
  const log = o.log || (s => console.log(`${new Date().toISOString().slice(0, 19).replace('T', ' ')} ${String(s).replace(/[\x00-\x08\x0b-\x1f\x7f]/g, ' ')}`)), t0 = Date.now();
  fs.mkdirSync(o.data, { recursive: true, mode: 0o750 }); const files = new Files(path.resolve(o.root), log); await files.open();
  const tally = new Tally(), accounts = new Accounts({ dir: path.resolve(o.data), tally, log, joins: o.joins, ...o.accounts }), key = await accounts.open();
  const realm = await new Realm({ dir: path.resolve(o.data), accounts, log, touch: ids => { const S = new Set(ids); hall.touch(by => S.has(realm.id(by))); } }).open();
  const game = new Game({ accounts, realm, log, hall: () => hall, ...o.game }), deals = await new Deals({ dir: path.resolve(o.data), accounts, realm, log, game, hall: () => hall }).open(); Object.assign(game.extra, deals.acts); game.begins.push(h => deals.begin(h)); /* what falls is worth something to a guild */ game.guildPoints = (h, n) => deals.points(h, n);
  const hall = new Hall({ game, badge: by => realm.badge(by), max: o.max, house: o.house, secret: key, build: files.build, log, who: async t => { const w = await accounts.who(t); return w && { id: w.id, name: w.q.name, guest: !!w.q.guest }; }, ...o.hall });
  const own = new Set(o.origins.map(s => s.trim().toLowerCase().replace(/\/+$/, '')).filter(Boolean)); let ending = false, reading = 0;

  /** the page that asks must be ours: its origin is the name it was called by, or one of the list */
  const ours = req => { const s = String(req.headers.origin || '').toLowerCase(); if (!s) return false; if (own.has(s)) return true; const m = /^https?:\/\/([^/\s@]+)$/.exec(s); return !!m && m[1] === String(req.headers.host || '').toLowerCase(); };
  const HEAD = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin', 'X-Frame-Options': 'DENY', 'Cross-Origin-Resource-Policy': 'same-origin' };
  const json = (res, code, body, more = {}) => { const b = Buffer.from(JSON.stringify(body)); res.writeHead(code, { ...HEAD, 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': b.length, 'Cache-Control': 'no-store', ...more }); res.end(res.req.method === 'HEAD' ? undefined : b); };
  const text = (res, code, s, more = {}) => { res.writeHead(code, { ...HEAD, 'Content-Type': 'text/plain; charset=utf-8', 'Content-Length': Buffer.byteLength(s), ...more }); res.end(res.req.method === 'HEAD' ? undefined : s); };

  // ---- files
  async function serve(req, res, url) {
    if (req.method !== 'GET' && req.method !== 'HEAD') return text(res, 405, 'method', { Allow: 'GET, HEAD' }); if (url === '/favicon.ico') { res.writeHead(204, { ...HEAD, 'Cache-Control': 'public, max-age=86400' }); return res.end(); }
    let p; try { p = decodeURIComponent(url); } catch { return text(res, 400, 'bad address'); } const f = await files.get(p); if (!f) return text(res, 404, 'not found', { 'Cache-Control': 'no-cache' });
    const h = { ...HEAD, 'Cache-Control': f.cache, ETag: `W/"${f.tag}"` }; if (f.text) h.Vary = 'Accept-Encoding'; if (f.url === '/index.html') { /* 'self' does not mean ws: in older Safari, so the line is named as well */ const at = /^[\w.:[\]-]{1,255}$/.test(req.headers.host || '') ? ` ws://${req.headers.host} wss://${req.headers.host}` : ''; Object.assign(h, { 'Content-Security-Policy': files.csp + at, 'Cross-Origin-Opener-Policy': 'same-origin', 'Permissions-Policy': 'camera=(), microphone=(), geolocation=()' }); }
    const has = String(req.headers['if-none-match'] || ''); if (has === '*' || has.includes(`"${f.tag}"`)) { res.writeHead(304, h); return res.end(); } const [body, enc] = await files.body(f, req.headers['accept-encoding']); h['Content-Type'] = f.type; h['Content-Length'] = body.length; if (enc) h['Content-Encoding'] = enc; res.writeHead(200, h); res.end(req.method === 'HEAD' ? undefined : body); }

  // ---- accounts
  /** the body of a request as an object. Memory for all bodies together is limited, too */
  function body(req, most) { return new Promise((ok, no) => {
    const said = req.headers['content-length'], n = said === undefined ? most : +said; if (!(n <= most)) return no(new No(413, 'big', 'ข้อมูลใหญ่เกินไป')); const ip = address(req, o.proxy), at = house(ip), bodies = body.of ||= new Map(), mine = (bodies.get(at) || 0) + n; /* a body that is announced and never comes holds its place for a minute: one address gets only a small part of them */ if (reading + n > 48 << 20 || mine > (local(ip) ? 48 : 4) << 20) return no(new No(503, 'busy', 'เซิร์ฟเวอร์กำลังยุ่ง ลองใหม่อีกครั้ง')); reading += n; bodies.set(at, mine); let got = 0, L = [], over = false; const done = f => { if (over) return; over = true; reading -= n; const left = bodies.get(at) - n; if (left > 0) bodies.set(at, left); else bodies.delete(at); L = null; f(); };
    req.on('data', b => { if (over) return; got += b.length; if (got > most) return done(() => no(new No(413, 'big', 'ข้อมูลใหญ่เกินไป'))); L.push(b); }); req.on('end', () => { if (over) return; const all = Buffer.concat(L); done(() => { let q; try { q = JSON.parse(all.toString('utf8')); } catch { /* below */ } typeof q === 'object' && q !== null && !Array.isArray(q) ? ok(q) : no(new No(400, 'json', 'อ่านข้อมูลที่ส่งมาไม่ได้')); }); }); req.on('error', () => done(() => no(new No(400, 'cut', 'ข้อมูลมาไม่ครบ')))); req.on('close', () => done(() => no(new No(400, 'cut', 'ข้อมูลมาไม่ครบ')))); }); }
  const API = {
    '/api/crest': { GET: async req => realm.crests(req.url) },
    '/api/guest': { POST: async (req, ip) => { await body(req, SMALL); return accounts.guest(ip); } }, '/api/join': { POST: async (req, ip) => { const b = await body(req, SMALL), g = await bearer(req); if (g?.q.guest) await game.part(g.id); const r = await accounts.join(b, ip, g); /* a page that began to play as that guest in between plays on for nobody */ if (g?.q.guest) await game.part(g.id); return r; } }, '/api/login': { POST: async (req, ip) => accounts.login(await body(req, SMALL), ip) },
    '/api/logout': { POST: async (req, ip, w) => accounts.logout(w), key: true }, '/api/pass': { POST: async (req, ip, w) => { const r = await accounts.pass(w, await body(req, SMALL), ip); /* open lines of this account come back, and only with a key that still fits */ for (const p of hall.people.values()) if (p.by === w.q.name) p.line?.wire.close(1012, 'new password'); return r; }, key: true },
    '/api/save': { GET: async (req, ip, w) => accounts.load(w), PUT: async (req, ip, w) => { const wait = tally.hit(`s:${w.id}`, 60, 60e3); if (wait) throw new No(429, 'slow', 'บันทึกถี่เกินไป', { wait }); return accounts.store(w, await body(req, BODY)); }, key: true } };
  const bearer = req => { const m = /^Bearer ([\w.-]{1,120})$/.exec(req.headers.authorization || ''); return m && accounts.who(m[1]); };
  async function api(req, res, url) {
    try {
      const A = Object.hasOwn(API, url) && API[url]; if (!A) throw new No(404, 'none', 'ไม่มีคำสั่งนี้'); const f = /^[A-Z]+$/.test(req.method) && Object.hasOwn(A, req.method) && A[req.method]; if (!f) throw new No(405, 'method', 'ไม่มีคำสั่งนี้'); const ip = address(req, o.proxy), wait = tally.hit(`a:${house(ip)}`, 240 * (local(ip) ? 25 : 1), 60e3); if (wait) throw new No(429, 'slow', 'ถี่เกินไป รอสักครู่', { wait });
      /* another page cannot use a visitor's browser to try names and passwords here */ if (req.method !== 'GET') { if (req.headers.origin !== undefined && !ours(req)) throw new No(403, 'origin', 'เปิดจากหน้าเว็บอื่นไม่ได้'); if (url !== '/api/logout' && !/^application\/json\s*(;|$)/i.test(req.headers['content-type'] || '')) throw new No(415, 'type', 'รูปแบบข้อมูลไม่ถูกต้อง'); } if (/^(cross-site|same-site)$/.test(req.headers['sec-fetch-site'] || '') && !ours(req)) throw new No(403, 'origin', 'เปิดจากหน้าเว็บอื่นไม่ได้');
      let w = null; if (A.key) { w = await bearer(req); if (!w) throw new No(401, 'token', 'ต้องเข้าสู่ระบบใหม่'); } const r = await f(req, ip, w); json(res, 200, { ok: true, ...r });
    } catch (e) { const no = e instanceof No ? e : null; if (!no) log(`api ${req.method} ${url}: ${e.code || ''} ${e.stack}`); if (res.headersSent || res.destroyed) return; /* what is still coming is not wanted */ const cut = !req.complete; json(res, no?.status || 500, { ok: false, code: no?.code || 'error', why: no?.why || 'เซิร์ฟเวอร์มีปัญหา ข้อมูลเดิมยังอยู่ครบ ลองใหม่อีกครั้ง', ...no?.more }, { ...(no?.more?.wait && { 'Retry-After': no.more.wait }), ...(cut && { Connection: 'close' }) }); if (cut) { req.resume(); setTimeout(() => req.socket?.destroy(), 1000).unref(); } } }

  const server = http.createServer({ headersTimeout: 15000, requestTimeout: 60000, connectionsCheckingInterval: 5000, keepAliveTimeout: 75000, maxHeaderSize: 16384, ...o.http }, (req, res) => {
    res.on('error', () => { }); if (ending) res.setHeader('Connection', 'close'); /* behind a proxy all lines come from one place: count them by who asked on them last, or one address could hold them all */ const ip = address(req, o.proxy), at = house(ip), s = req.socket, lots = server.of ||= new Map(), add = (k, n) => { const v = (lots.get(k) || 0) + n; if (v > 0) lots.set(k, v); else lots.delete(k); }; if (!s.at) s.once('close', () => add(s.at, -1)); if (s.at !== at) { if (s.at) add(s.at, -1); add(s.at = at, 1); } if (lots.get(at) > 300 && !local(ip)) return text(res, 503, 'busy', { 'Retry-After': 5, Connection: 'close' }); const url = req.url.split(/[?#]/, 1)[0]; (url === '/healthz' ? Promise.resolve(json(res, 200, { ok: true, version: o.version, build: files.build, uptime: Math.round((Date.now() - t0) / 1000), players: hall.n })) : url.startsWith('/api/') ? api(req, res, url) : serve(req, res, url)).catch(e => { log('http: ' + e.stack); if (!res.headersSent) text(res, 500, 'error'); else res.destroy(); }); });
  server.maxConnections = o.max * 3 + 200; server.setTimeout(120000, s => s.destroy()); /* whoever stops reading */
  server.on('clientError', (e, s) => { if (s.writable && !s.destroyed && e.code !== 'ECONNRESET') s.end(`HTTP/1.1 ${e.code === 'HPE_HEADER_OVERFLOW' ? '431 Request Header Fields Too Large' : e.code === 'ERR_HTTP_REQUEST_TIMEOUT' ? '408 Request Timeout' : '400 Bad Request'}\r\nConnection: close\r\n\r\n`); setTimeout(() => s.destroy(), 200).unref(); });
  /* without a proxy in front, one address cannot take all the places */ const doors = new Map(); server.on('connection', s => { const a = house(plain(s.remoteAddress)); if (local(a) || o.proxy === 'private') return; const n = (doors.get(a) || 0) + 1; if (n > o.house * 3) return s.destroy(); doors.set(a, n); s.on('close', () => { const n = doors.get(a) - 1; if (n > 0) doors.set(a, n); else doors.delete(a); }); });
  server.on('upgrade', (req, socket, head) => { socket.on('error', () => { }); try { if (req.url.split('?', 1)[0] !== '/ws') return refuse(socket, 404, 'Not Found'); if (ending) return refuse(socket, 503, 'Service Unavailable'); if (!ours(req)) return refuse(socket, 403, 'Forbidden'); const ip = address(req, o.proxy); if (tally.hit(`w:${house(ip)}`, 60 * (local(ip) ? 25 : 1), 60e3)) return refuse(socket, 429, 'Too Many Requests'); if (greet(req, socket)) hall.enter(socket, head, ip); } catch (e) { log('upgrade: ' + e.stack); socket.destroy(); } });
  await new Promise((ok, no) => { server.once('error', no); server.listen(o.port, o.host, ok); }); const port = server.address().port; log(`phasai ${o.version} (${files.build}) on http://${o.host}:${port} data ${path.resolve(o.data)} accounts ${accounts.count}`); files.warm().catch(e => log('warm: ' + e.message));
  let last = 0; const old = setInterval(() => accounts.sweep().catch(e => log('sweep: ' + e.message)), 6 * 36e5); old.unref(); const tell = setInterval(() => { tally.sweep(); if (hall.n !== last) log(`${last = hall.n} online`); }, 300000); tell.unref();

  /** everything that has begun is finished, everybody is told to come back */
  let over = null; const stop = () => over ||= (async () => { ending = true; clearInterval(tell); clearInterval(old); await game.close(); hall.close(); const shut = new Promise(r => server.close(r)); server.closeIdleConnections?.(); const late = setTimeout(() => server.closeAllConnections?.(), o.grace); await shut; clearTimeout(late); await realm.close(); await accounts.close(); log('stopped'); })();
  return { port, server, hall, game, accounts, realm, files, stop, log };
}

const main = process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url);
if (main) {
  const arg = Object.fromEntries(process.argv.slice(2).map(a => /^--([a-z-]+)(?:=(.*))?$/.exec(a)).filter(Boolean).map(m => [m[1], m[2] ?? '1'])), E = process.env, get = (a, e, d) => arg[a] ?? (E[e] || d), num = (v, d, a, b) => { const n = Math.floor(+v); return n >= a && n <= b ? n : d; };
  if (arg.help) { console.log('node server.mjs [--port=8080] [--host=127.0.0.1] [--data=./data] [--root=..] [--origins=https://a,https://b] [--maxp=500] [--proxy=loopback|private|none]'); process.exit(0); } if (+process.versions.node.split('.')[0] < 18) { console.error('Node 18 or newer is needed'); process.exit(1); }
  let tune = {}; try { tune = JSON.parse(E.PHASAI_TUNE || '{}'); } catch { /* only for tests */ }
  const S = await start({ port: num(get('port', 'PORT', 8080), 8080, 0, 65535), host: get('host', 'HOST', '127.0.0.1'), data: get('data', 'DATA', './data'), root: get('root', 'ROOT', path.join(HERE, '..')), origins: String(get('origins', 'BASE_ORIGINS', '')).split(/[\s,]+/), max: num(get('maxp', 'MAXP', 500), 500, 1, 20000), house: num(E.HOUSE, 40, 1, 20000), joins: num(E.JOINS, 20, 1, 1e6), proxy: ['loopback', 'private', 'none'].includes(get('proxy', 'PROXY', '')) ? get('proxy', 'PROXY', '') : 'loopback', version: E.VERSION || VERSION, ...tune }).catch(e => { console.error('cannot start: ' + (e.code === 'EADDRINUSE' ? `port ${e.port} is taken` : e.message)); process.exit(1); });
  let n = 0; for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => { if (n++) process.exit(1); S.stop().then(() => process.exit(0), () => process.exit(1)); });
  /* one mistake must not throw everybody out: saves are written whole or not at all, so going on is safe */ process.on('uncaughtException', e => S.log('uncaught: ' + e?.stack)); process.on('unhandledRejection', e => S.log('unhandled: ' + (e?.stack || e)));
}
