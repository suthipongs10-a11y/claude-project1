// Deploy dist/ to Cloudflare Pages via the direct-upload API (single multipart request).
// Env: CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_API_TOKEN (Pages:Edit), optional CF_PAGES_PROJECT.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, extname } from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { hash } = require('blake3-wasm');
const dir = process.argv[2] || "dist";
const acc = process.env.CLOUDFLARE_ACCOUNT_ID;
const project = process.env.CF_PAGES_PROJECT || "fateknight";
const token = process.env.CLOUDFLARE_API_TOKEN || "proxy-injected";
const walk = d => readdirSync(d).flatMap(f => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const MIME = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json', '.woff': 'font/woff', '.woff2': 'font/woff2' };
const manifest = {};
const form = new FormData();
for (const f of walk(dir)) {
  const buf = readFileSync(f);
  const h = hash(buf.toString('base64') + extname(f).slice(1)).toString('hex').slice(0, 32);
  manifest['/' + relative(dir, f)] = h;
  form.append(h, new Blob([buf], { type: MIME[extname(f)] || 'application/octet-stream' }), h);
}
form.append('manifest', JSON.stringify(manifest));
form.append('branch', 'main');
const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${acc}/pages/projects/${project}/deployments`, {
  method: 'POST', headers: { Authorization: 'Bearer ${token}' }, body: form });
const j = await r.json();
console.log(r.status, j.success, JSON.stringify(j.errors), j.result?.url, j.result?.latest_stage?.status);
