// The files of the game and nothing else. What may be asked for is written down as a shape: index.html, somsee.html (the page of the owner, with nothing in it that is secret), or letters, digits, dot, dash and underline below
// src, assets, vendor or web (the pictures and clips of the web site), no part of it beginning with a dot. Everything that does not look like that does not exist, however it is spelled.
import fs from 'node:fs/promises';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { promisify } from 'node:util';
import { Tongue, LANGS, said } from './tongue.mjs';

const SHAPE = /^\/(?:index\.html|somsee\.html|(?:src|assets|vendor|web)(?:\/[A-Za-z0-9_][A-Za-z0-9._-]*)+)$/, br = promisify(zlib.brotliCompress), gz = promisify(zlib.gzip);
/** what each kind is served as, and for how long a browser may use it without asking. A sheet of pictures belongs to the list of its cuts and to the code: were it
 *  kept for a day, an update would show everybody a day of wrong pictures. Asking costs next to nothing (304) */
const KIND = { '.html': ['text/html; charset=utf-8', 0, 1], '.js': ['text/javascript; charset=utf-8', 0, 1], '.mjs': ['text/javascript; charset=utf-8', 0, 1], '.json': ['application/json; charset=utf-8', 0, 1], '.webmanifest': ['application/manifest+json; charset=utf-8', 0, 1], '.css': ['text/css; charset=utf-8', 0, 1], '.txt': ['text/plain; charset=utf-8', 86400, 1], '.svg': ['image/svg+xml', 0, 1], '.png': ['image/png', 0, 0], '.webp': ['image/webp', 86400, 0], '.jpg': ['image/jpeg', 86400, 0], '.woff2': ['font/woff2', 86400, 0], '.mp3': ['audio/mpeg', 86400, 0], '.bin': ['application/octet-stream', 86400, 0] /* the sounds of the game */, '.mp4': ['video/mp4', 86400, 0], '.ogg': ['audio/ogg', 86400, 0] };
const KEEP = 160 << 20 /* bytes of files kept in memory */, BIG = 24 << 20;
/** the owner's page needs less than the game: nothing in the page itself may run */
export const PLAIN = `default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'`;
/** the texts that the server itself can send to a page: every one in these files. A page in another language gets them as a table (src/tongue.js) */
const SPEAK = [['server', /^(accounts|server|deal|hall|hero|wild|guard|cash|realm|somsee|google)\.mjs$/], ['src', /^(acts.*|commons|clan|craft|deeds|eggs|food|gear|gems|god|care|items|orders|premium|refine|riding|social|tonic|trade|wares|welcome)\.js$/]];
export const META = '<meta name="phasai-server" content="1"><link rel="icon" type="image/png" href="/web/img/app-192.png"><link rel="apple-touch-icon" href="/web/img/app-180.png"><link rel="manifest" href="/web/app.webmanifest"><meta name="theme-color" content="#16241d"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="God Class"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">';

/* reading a module takes a while: in between everybody else is answered */ const rest = () => new Promise(ok => setImmediate(ok));
export class Files {
  constructor(root, log) { this.root = root; this.log = log; this.map = new Map(); this.load = new Map(); this.held = 0; this.build = ''; this.tongue = null; this.twins = new Map(); }
  /** the name of this state of the game: the same as long as no code has changed */
  async open() { this.real = await fs.realpath(this.root); const h = crypto.createHash('sha256'); h.update(await fs.readFile(path.join(this.real, 'index.html'))); /* without its words the game speaks Thai to everybody */ try { this.tongue = new Tongue(this.real); h.update(await fs.readFile(path.join(this.real, 'lang', 'words.json'))).update(await fs.readFile(new URL('./tongue.mjs', import.meta.url))); } catch (e) { this.log('languages: ' + e.message); } for (const f of (await fs.readdir(path.join(this.real, 'src'))).sort()) if (f.endsWith('.js')) h.update(f).update(await fs.readFile(path.join(this.real, 'src', f))); this.build = h.digest('hex').slice(0, 10); await this.get('/'); }
  /** a file by the path of an address, or null */
  async get(url, lang = 'th') {
    /* /en/src/… is the code in English. Everything else there is the same for all */ const m = /^\/(en|zh)(\/(?:src|assets|vendor)\/.*)$/.exec(url); if (m) { url = m[2]; lang = m[1]; } else if (url === '/') url = '/index.html'; else lang = url === '/index.html' ? lang : 'th'; if (url === '/somsee') url = '/somsee.html'; if (url.length > 200 || !SHAPE.test(url)) return null; const kind = KIND[path.extname(url)]; if (!kind) return null; const at = path.join(this.real, url);
    if (lang !== 'th' && (!this.tongue || (url !== '/index.html' && !/^\/src\/[^/]+\.js$/.test(url)))) lang = 'th'; const name = url; if (lang !== 'th') url = `/${lang}${url}`; let s; try { s = await fs.stat(at); } catch { return null; } if (!s.isFile() || s.size > BIG) return null;
    const old = this.map.get(url); if (old && old.t === s.mtimeMs && old.n === s.size) return old; let p = this.load.get(url); if (!p) { p = this.take(url, at, s, kind, name, lang).finally(() => this.load.delete(url)); this.load.set(url, p); } return p; }
  async take(url, at, s, [type, age, text], name, lang) {
    /* a link that leads out of the game is not followed */ let real; try { real = await fs.realpath(at); } catch { return null; } if (!real.startsWith(this.real + path.sep)) return null; let raw = await fs.readFile(real), csp = ''; if (name === '/index.html') [raw, csp] = this.page(raw.toString('utf8'), lang); else if (lang !== 'th') raw = Buffer.from(await this.twin(name, raw.toString('utf8'), lang, s.mtimeMs));
    const f = { url, name, csp, type, text, raw, t: s.mtimeMs, n: s.size, tag: crypto.createHash('sha256').update(raw).digest('base64url').slice(0, 20), cache: age ? `public, max-age=${age}` : 'no-cache', br: null, gz: null }, old = this.map.get(url); if (old) { this.map.delete(url); this.held -= old.raw.length; } if (this.held + raw.length <= KEEP) { this.map.set(url, f); this.held += raw.length; } return f; }
  /** the first page, with the mark that tells the game it has a server, and the rules for what it may load: scripts inside the page are named by their hash */
  page(s, lang = 'th') {
    s = s.replace(/\r\n?/g, '\n'); if (lang !== 'th') s = this.tongue.html(s, lang).replace('src="./src/main.js"', `src="./${lang}/src/main.js"`); const at = /<meta charset=[^>]*>/i.exec(s) || /<head[^>]*>/i.exec(s), i = at ? at.index + at[0].length : 0; s = s.slice(0, i) + '\n' + META + s.slice(i); const hash = []; for (const [, a, body] of s.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) if (!/\bsrc\s*=/i.test(a) && body.trim()) hash.push(`'sha256-${crypto.createHash('sha256').update(body).digest('base64')}'`);
    return [Buffer.from(s), `default-src 'none'; script-src 'self' ${[...new Set(hash)].join(' ')}; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; media-src 'self' data: blob:; worker-src 'self' blob:; manifest-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'; connect-src 'self' data: blob:`]; }
  /** a module of the game in another language. Both languages come out of one reading, so the second is kept until it is asked for */
  async twin(name, s, lang, t) {
    const old = this.twins.get(name); if (old?.t === t && old[lang] !== undefined) { const q = old[lang]; delete old[lang]; return q; } let q; await rest(); try { q = this.tongue.code(s); const K = name === '/src/tongue.js' && await (this.keys ||= this.speak()); if (K) for (const l in q) q[l] = q[l].replace('/* the server puts its table here */ {}', () => JSON.stringify(said(this.tongue, K, l)).replace(/[\u2028\u2029]/g, '')); } catch (e) { this.log(`languages: ${name} stays Thai: ${e.message}`); q = { en: s, zh: s }; } const out = q[lang]; delete q[lang]; this.twins.set(name, { t, ...q }); return out; }
  async speak() { const K = new Set(); for (const [d, like] of SPEAK) for (const f of readdirSync(path.join(this.real, d)).filter(f => like.test(f))) { await rest(); this.tongue.code(readFileSync(path.join(this.real, d, f), 'utf8'), k => K.add(k)); } return K; }
  /** something that is put together while the server runs, to be sent like a file */
  own(name, s, type = 'text/html; charset=utf-8') { const raw = Buffer.from(s); return { url: name, name, csp: '', type, text: 1, raw, tag: crypto.createHash('sha256').update(raw).digest('base64url').slice(0, 20), cache: 'no-cache', br: null, gz: null }; }
  /** the body in the smallest form the browser takes. Pressed once, on another thread, and kept with the file */
  async body(f, accept) { if (!f.text || f.raw.length < 600) return [f.raw, '']; const can = e => new RegExp(`(^|,)\\s*${e}\\s*(;\\s*q=(?!0(\\.0*)?\\s*(,|$))[\\d.]+\\s*)?(,|$)`, 'i').test(accept || ''); try { if (can('br')) return [await (f.br ||= br(f.raw, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 9, [zlib.constants.BROTLI_PARAM_SIZE_HINT]: f.raw.length } })), 'br']; if (can('gzip')) return [await (f.gz ||= gz(f.raw, { level: 9 })), 'gzip']; } catch (e) { this.log('press: ' + e.message); f.br = f.gz = null; } return [f.raw, '']; }
  /** gets the code ready before the first visitor asks */
  async warm() { for (const d of ['src', 'vendor']) for (const n of await fs.readdir(path.join(this.real, d)).catch(() => [])) { const f = await this.get(`/${d}/${n}`); if (f) await this.body(f, 'br'); }
    if (this.tongue) for (const l of LANGS.slice(1)) for (const n of ['', ...await fs.readdir(path.join(this.real, 'src')).catch(() => [])]) { const f = await this.get(n ? `/${l}/src/${n}` : '/', l); if (f) await this.body(f, 'br'); } }
}
