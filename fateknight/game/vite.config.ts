import { defineConfig, loadEnv } from 'vite';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';

// content hash of every sprite sheet: the game asks for `sheet.webp?v=<hash>`, so a phone that cached an
// older sheet (fewer animation rows) under the same name fetches the new one instead of crashing on it
const dir = new URL('./public/assets/sprites/', import.meta.url);
const sheetVer: Record<string, string> = {};
for (const f of readdirSync(dir)) sheetVer[`sprites/${f}`] = createHash('sha1').update(readFileSync(new URL(f, dir))).digest('hex').slice(0, 8);

// __TESTER__ (docs/TESTER_TH.md): the tester shortcuts (?gift= links, ?mode=iso, ?sky=, ?safe=, __app.debugSummon /
// tourneyWarp / debugSky). On in `vite dev` and under vitest (both run as 'serve'), and in a build only with
// VITE_TESTER=1 (`VITE_TESTER=1 npx vite build`). Off, the code behind it is dropped from the bundle.
export default defineConfig(({ command, mode }) => {
  const tester = command === 'serve' || mode === 'test' || !!process.env.VITEST
    || (process.env.VITE_TESTER ?? loadEnv(mode, process.cwd(), 'VITE_').VITE_TESTER) === '1';
  return {
    base: './',
    define: { __SHEET_VER__: JSON.stringify(sheetVer), __TESTER__: JSON.stringify(tester) },
    build: { outDir: 'dist', assetsInlineLimit: 0, chunkSizeWarningLimit: 4000 },
    test: { include: ['tests/**/*.test.ts'] },
  } as any;
});
