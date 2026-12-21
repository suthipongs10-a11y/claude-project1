// Lists every Thai text key of the game and the server:  node tools/i18n-extract.mjs > keys.json
// Output: [{ k: key, f: [files...] }] sorted by file, each key once.
import fs from 'node:fs';
import path from 'node:path';
import { scan } from './i18nScan.mjs';

const root = path.resolve(import.meta.dirname, '../..');
const dirs = ['game/src', 'server/src'];
const files = [];
const walk = d => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (/\.ts$/.test(e.name) && !/\.(test|d)\.ts$/.test(e.name)) files.push(p); } };
for (const d of dirs) walk(path.join(root, d));
files.sort();
const keys = new Map();
for (const f of files) {
  const rel = path.relative(root, f);
  for (const { key } of scan(fs.readFileSync(f, 'utf8'), f)) { if (!keys.has(key)) keys.set(key, []); const a = keys.get(key); if (!a.includes(rel)) a.push(rel); }
}
process.stdout.write(JSON.stringify([...keys].map(([k, f]) => ({ k, f })), null, 0));
