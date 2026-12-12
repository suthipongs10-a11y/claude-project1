import { defineConfig, loadEnv } from 'vite';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';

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

// __TESTER__ (docs/TESTER_TH.md): the tester shortcuts (?gift= links, ?mode=iso, ?sky=, ?safe=, __app.debugSummon /
// tourneyWarp / debugSky). On in `vite dev` and under vitest (both run as 'serve'), and in a build only with
// VITE_TESTER=1 (`VITE_TESTER=1 npx vite build`). Off, the code behind it is dropped from the bundle.
export default defineConfig(({ command, mode }) => {
  const tester = command === 'serve' || mode === 'test' || !!process.env.VITEST
    || (process.env.VITE_TESTER ?? loadEnv(mode, process.cwd(), 'VITE_').VITE_TESTER) === '1';
  return {
    base: './',
    define: { __SHEET_VER__: JSON.stringify(sheetVer), __ART_VER__: JSON.stringify(artVer), __TESTER__: JSON.stringify(tester) },
    plugins: [cssArtVer],
    // admin.html: the owner's admin panel, its own small page (src/admin/main.ts)
    build: { outDir: 'dist', assetsInlineLimit: 0, chunkSizeWarningLimit: 4000, rollupOptions: { input: { index: 'index.html', admin: 'admin.html' } } },
    test: { include: ['tests/**/*.test.ts'] },
  } as any;
});
