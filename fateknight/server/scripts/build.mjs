// Build the server into dist/ with esbuild.
//
// Why a bundler: the server imports the game's own rules from ../game/src (core/*, game/*), which are
// written for Vite (extension-less imports). esbuild resolves them like Vite does and inlines them,
// so dist/ is self-contained: a release needs only dist/ + package.json + node_modules (npm packages
// stay external and are installed with `npm ci --omit=dev` on the VPS, as before).
//
//   node scripts/build.mjs            -> dist/{index,migrate,backup,admin,verifyWorker}.js
//   node scripts/build.mjs bench      -> also dist/bench.js (battle verification timing, scripts/bench.ts)
//   node scripts/build.mjs load       -> also dist/load.js (simulated players against a real server, scripts/load.ts)
//   node scripts/build.mjs chat       -> also dist/chatBench.js (chat polling and board cost, scripts/chatBench.ts)
import { build } from 'esbuild';
import { rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const outdir = join(root, 'dist');
const entries = Object.fromEntries(['index', 'migrate', 'backup', 'admin', 'verifyWorker'].map(n => [n, join(root, 'src', `${n}.ts`)]));
if (process.argv.includes('bench')) entries.bench = join(root, 'scripts', 'bench.ts');
if (process.argv.includes('load')) entries.load = join(root, 'scripts', 'load.ts');
if (process.argv.includes('chat')) entries.chatBench = join(root, 'scripts', 'chatBench.ts');

rmSync(outdir, { recursive: true, force: true });
await build({
  entryPoints: entries,
  outdir,
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node22',
  packages: 'external', // fastify, better-sqlite3, ... come from node_modules at run time
  sourcemap: true,
  legalComments: 'none',
  logLevel: 'warning',
  // the game's modules are pure; this keeps a stray browser global from slipping into the server bundle
  define: { 'import.meta.env': '{}' },
});
console.log(JSON.stringify({ msg: 'server built', outdir, entries: Object.keys(entries) }));
