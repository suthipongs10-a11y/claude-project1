// Copy the built game (game/dist) into the server's public dir and write .br / .gz siblings for
// text assets, so the server can send precompressed files without spending CPU per request.
// game/dist itself is never modified (the Cloudflare deploy reads it as-is).
// Usage: node scripts/prepare-public.mjs <from: ../game/dist> <to: public>
import { cpSync, existsSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { brotliCompressSync, constants, gzipSync } from 'node:zlib';

const [from = '../game/dist', to = 'public'] = process.argv.slice(2);
const src = resolve(from), dst = resolve(to);
if (!existsSync(join(src, 'index.html'))) { console.error(`no index.html in ${src} — run "npx vite build" in fateknight/game first`); process.exit(1); }
if (src === dst) { console.error('refusing to precompress in place'); process.exit(1); }

rmSync(dst, { recursive: true, force: true });
cpSync(src, dst, { recursive: true });

const COMPRESS = new Set(['.js', '.css', '.html', '.json', '.svg', '.txt', '.xml', '.wasm', '.ttf']);
const walk = d => readdirSync(d).flatMap(f => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
let n = 0, raw = 0, br = 0;
for (const f of walk(dst)) {
  if (!COMPRESS.has(extname(f)) || statSync(f).size < 1024) continue;
  const buf = readFileSync(f);
  const b = brotliCompressSync(buf, { params: { [constants.BROTLI_PARAM_QUALITY]: 11, [constants.BROTLI_PARAM_SIZE_HINT]: buf.length } });
  const g = gzipSync(buf, { level: 9 });
  if (b.length < buf.length * 0.95) writeFileSync(f + '.br', b);
  if (g.length < buf.length * 0.95) writeFileSync(f + '.gz', g);
  n++; raw += buf.length; br += b.length;
}
console.log(`public ready: ${dst} (${n} text files precompressed, ${(raw / 1e6).toFixed(2)} MB -> ${(br / 1e6).toFixed(2)} MB brotli)`);
