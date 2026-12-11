import { defineConfig } from 'vite';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';

// content hash of every sprite sheet: the game asks for `sheet.webp?v=<hash>`, so a phone that cached an
// older sheet (fewer animation rows) under the same name fetches the new one instead of crashing on it
const dir = new URL('./public/assets/sprites/', import.meta.url);
const sheetVer: Record<string, string> = {};
for (const f of readdirSync(dir)) sheetVer[`sprites/${f}`] = createHash('sha1').update(readFileSync(new URL(f, dir))).digest('hex').slice(0, 8);

export default defineConfig({
  base: './',
  define: { __SHEET_VER__: JSON.stringify(sheetVer) },
  build: { outDir: 'dist', assetsInlineLimit: 0, chunkSizeWarningLimit: 4000 },
  test: { include: ['tests/**/*.test.ts'] },
} as any);
