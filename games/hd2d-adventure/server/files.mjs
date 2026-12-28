// The files of the game and nothing else. What may be asked for is written down as a shape: index.html, somsee.html (the page of the owner, with nothing in it that is secret), or letters, digits, dot, dash and underline below
// src, assets or vendor, no part of it beginning with a dot. Everything that does not look like that does not exist, however it is spelled.
import fs from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { promisify } from 'node:util';

const SHAPE = /^\/(?:index\.html|somsee\.html|(?:src|assets|vendor)(?:\/[A-Za-z0-9_][A-Za-z0-9._-]*)+)$/, br = promisify(zlib.brotliCompress), gz = promisify(zlib.gzip);
/** what each kind is served as, and for how long a browser may use it without asking. A sheet of pictures belongs to the list of its cuts and to the code: were it
 *  kept for a day, an update would show everybody a day of wrong pictures. Asking costs next to nothing (304) */
const KIND = { '.html': ['text/html; charset=utf-8', 0, 1], '.js': ['text/javascript; charset=utf-8', 0, 1], '.mjs': ['text/javascript; charset=utf-8', 0, 1], '.json': ['application/json; charset=utf-8', 0, 1], '.css': ['text/css; charset=utf-8', 0, 1], '.txt': ['text/plain; charset=utf-8', 86400, 1], '.svg': ['image/svg+xml', 0, 1], '.png': ['image/png', 0, 0], '.webp': ['image/webp', 86400, 0], '.jpg': ['image/jpeg', 86400, 0], '.woff2': ['font/woff2', 86400, 0], '.mp3': ['audio/mpeg', 86400, 0], '.ogg': ['audio/ogg', 86400, 0] };
const KEEP = 160 << 20 /* bytes of files kept in memory */, BIG = 24 << 20;
/** the owner's page needs less than the game: nothing in the page itself may run */
export const PLAIN = `default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'`;
export const META = '<meta name="phasai-server" content="1">';

export class Files {
  constructor(root, log) { this.root = root; this.log = log; this.map = new Map(); this.load = new Map(); this.held = 0; this.csp = ''; this.build = ''; }
  /** the name of this state of the game: the same as long as no code has changed */
  async open() { this.real = await fs.realpath(this.root); const h = crypto.createHash('sha256'); h.update(await fs.readFile(path.join(this.real, 'index.html'))); for (const f of (await fs.readdir(path.join(this.real, 'src'))).sort()) if (f.endsWith('.js')) h.update(f).update(await fs.readFile(path.join(this.real, 'src', f))); this.build = h.digest('hex').slice(0, 10); await this.get('/'); }
  /** a file by the path of an address, or null */
  async get(url) {
    if (url === '/') url = '/index.html'; if (url === '/somsee') url = '/somsee.html'; if (url.length > 200 || !SHAPE.test(url)) return null; const kind = KIND[path.extname(url)]; if (!kind) return null; const at = path.join(this.real, url); let s; try { s = await fs.stat(at); } catch { return null; } if (!s.isFile() || s.size > BIG) return null;
    const old = this.map.get(url); if (old && old.t === s.mtimeMs && old.n === s.size) return old; let p = this.load.get(url); if (!p) { p = this.take(url, at, s, kind).finally(() => this.load.delete(url)); this.load.set(url, p); } return p; }
  async take(url, at, s, [type, age, text]) {
    /* a link that leads out of the game is not followed */ let real; try { real = await fs.realpath(at); } catch { return null; } if (!real.startsWith(this.real + path.sep)) return null; let raw = await fs.readFile(real); if (url === '/index.html') raw = this.page(raw.toString('utf8'));
    const f = { url, type, text, raw, t: s.mtimeMs, n: s.size, tag: crypto.createHash('sha256').update(raw).digest('base64url').slice(0, 20), cache: age ? `public, max-age=${age}` : 'no-cache', br: null, gz: null }, old = this.map.get(url); if (old) { this.map.delete(url); this.held -= old.raw.length; } if (this.held + raw.length <= KEEP) { this.map.set(url, f); this.held += raw.length; } return f; }
  /** the first page, with the mark that tells the game it has a server, and the rules for what it may load: scripts inside the page are named by their hash */
  page(s) {
    s = s.replace(/\r\n?/g, '\n'); const at = /<meta charset=[^>]*>/i.exec(s) || /<head[^>]*>/i.exec(s), i = at ? at.index + at[0].length : 0; s = s.slice(0, i) + '\n' + META + s.slice(i); const hash = []; for (const [, a, body] of s.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) if (!/\bsrc\s*=/i.test(a) && body.trim()) hash.push(`'sha256-${crypto.createHash('sha256').update(body).digest('base64')}'`);
    this.csp = `default-src 'none'; script-src 'self' ${[...new Set(hash)].join(' ')}; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; media-src 'self' data: blob:; worker-src 'self' blob:; manifest-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'; connect-src 'self' data: blob:`; return Buffer.from(s); }
  /** the body in the smallest form the browser takes. Pressed once, on another thread, and kept with the file */
  async body(f, accept) { if (!f.text || f.raw.length < 600) return [f.raw, '']; const can = e => new RegExp(`(^|,)\\s*${e}\\s*(;\\s*q=(?!0(\\.0*)?\\s*(,|$))[\\d.]+\\s*)?(,|$)`, 'i').test(accept || ''); try { if (can('br')) return [await (f.br ||= br(f.raw, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 9, [zlib.constants.BROTLI_PARAM_SIZE_HINT]: f.raw.length } })), 'br']; if (can('gzip')) return [await (f.gz ||= gz(f.raw, { level: 9 })), 'gzip']; } catch (e) { this.log('press: ' + e.message); f.br = f.gz = null; } return [f.raw, '']; }
  /** gets the code ready before the first visitor asks */
  async warm() { for (const d of ['src', 'vendor']) for (const n of await fs.readdir(path.join(this.real, d)).catch(() => [])) { const f = await this.get(`/${d}/${n}`); if (f) await this.body(f, 'br'); } }
}
