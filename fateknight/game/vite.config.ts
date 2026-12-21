import { defineConfig, loadEnv } from 'vite';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { scan, THAI } from './tools/i18nScan.mjs';

// content hash of every sprite sheet: the game asks for `sheet.webp?v=<hash>`, so a phone that cached an
// older sheet (fewer animation rows) under the same name fetches the new one instead of crashing on it
const dir = new URL('./public/assets/sprites/', import.meta.url);
const sheetVer: Record<string, string> = {};
for (const f of readdirSync(dir)) sheetVer[`sprites/${f}`] = createHash('sha1').update(readFileSync(new URL(f, dir))).digest('hex').slice(0, 8);

// content hash of every public file (src/artVer.ts): asked for as `file?v=<hash>`, so a repainted image is a new
// URL for browsers and the CDN, and an unchanged one stays cached
const pub = new URL('./public/', import.meta.url);
const artVer: Record<string, string> = {};
(function walk(rel: string) {
  for (const e of readdirSync(new URL(rel, pub), { withFileTypes: true })) {
    if (e.isDirectory()) walk(`${rel}${e.name}/`);
    else if (!/\.(webmanifest|html|txt)$/.test(e.name)) artVer[rel + e.name] = createHash('sha1').update(readFileSync(new URL(rel + e.name, pub))).digest('hex').slice(0, 7);
  }
})('');
/** the built CSS refers to public art as url(../ui-art/x.webp): give those the same ?v= */
const cssArtVer = {
  name: 'fk-css-art-ver',
  generateBundle(_o: unknown, bundle: Record<string, { type: string; fileName: string; source?: string | Uint8Array }>) {
    for (const f of Object.values(bundle)) {
      if (f.type !== 'asset' || !f.fileName.endsWith('.css') || typeof f.source !== 'string') continue;
      f.source = f.source.replace(/url\((["']?)(?:\.\.\/|\/)((?:ui-art|assets|pwa)\/[^)"'?#]+)\1\)/g, (m, _q, p) => artVer[p] ? m.replace(p, `${p}?v=${artVer[p]}`) : m);
    }
  },
};

/**
 * Two languages (src/i18n.ts): wrap the Thai literals of presentation code in L(key, ...values).
 * Not core, game (shared with the server: their text must be the same in every language), admin, or i18n itself;
 * the exception is core/guide.ts (see below).
 */
const SRC = path.resolve(import.meta.dirname, 'src');
const i18nWrap = {
  name: 'fk-i18n-wrap',
  enforce: 'pre' as const,
  transform(code: string, id: string) {
    const file = id.split('?')[0]!;
    if (!file.endsWith('.ts') || !file.startsWith(SRC + path.sep) || !THAI.test(code)) return null;
    const rel = path.relative(SRC, file).split(path.sep).join('/');
    // core/guide.ts is the one core file that is wrapped: it only writes the words of the skill and class guides
    // (never read by the battle or sent to the server), and it joins them from parts no dictionary entry can cover
    if ((/^(core|game|admin|i18n)\//.test(rel) && rel !== 'core/guide.ts') || rel === 'i18n.ts') return null;
    const found = scan(code, file);
    if (!found.length) return null;
    // literals can sit inside the holes of a template literal: render a range with its own inner literals replaced
    const render = (from: number, to: number): string => {
      let out = '', at = from;
      for (const f of found) {
        if (f.start < at || f.end > to) continue;
        out += code.slice(at, f.start) + `__L(${[JSON.stringify(f.key), ...f.exprs.map((e: { start: number; end: number }) => render(e.start, e.end))].join(', ')})`;
        at = f.end;
      }
      return out + code.slice(at, to);
    };
    let up = path.relative(path.dirname(file), path.join(SRC, 'i18n')).split(path.sep).join('/');
    if (!up.startsWith('.')) up = './' + up;
    return { code: `import { L as __L } from ${JSON.stringify(up)};\n` + render(0, code.length), map: null };
  },
};

// __TESTER__ (docs/TESTER_TH.md): the tester shortcuts (?gift= links, ?mode=iso, ?sky=, ?safe=, __app.debugSummon /
// tourneyWarp / debugSky). On in `vite dev` and under vitest (both run as 'serve'), and in a build only with
// VITE_TESTER=1 (`VITE_TESTER=1 npx vite build`). Off, the code behind it is dropped from the bundle.
export default defineConfig(({ command, mode }) => {
  const tester = command === 'serve' || mode === 'test' || !!process.env.VITEST
    || (process.env.VITE_TESTER ?? loadEnv(mode, process.cwd(), 'VITE_').VITE_TESTER) === '1';
  return {
    base: './',
    define: { __SHEET_VER__: JSON.stringify(sheetVer), __ART_VER__: JSON.stringify(artVer), __TESTER__: JSON.stringify(tester) },
    plugins: [i18nWrap, cssArtVer],
    // admin.html: the owner's admin panel, its own small page (src/admin/main.ts)
    build: { outDir: 'dist', assetsInlineLimit: 0, chunkSizeWarningLimit: 4000, rollupOptions: { input: { index: 'index.html', admin: 'admin.html' } } },
    test: { include: ['tests/**/*.test.ts'] },
  } as any;
});
