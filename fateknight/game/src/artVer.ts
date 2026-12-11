/**
 * Art versioning. Every file under public/ keeps its name between releases, and browsers and the CDN cache
 * them by name; a repainted image would then be drawn by new code from an old cached copy (seen live: old
 * black-background effect sheets drawn without the additive blend, as black boxes). The build puts a short
 * content hash per public file in __ART_VER__ (vite.config.ts) and every request for such a file carries it
 * as `?v=<hash>`, so a changed file is a new URL and an unchanged one stays cached.
 *
 * Applied in three places: Phaser's loader (every texture / atlas / json), the `src` of <img> elements, and
 * the built CSS (vite.config.ts). Inline `url(...)` styles call `ver()` themselves.
 */
import Phaser from 'phaser';

declare const __ART_VER__: Record<string, string>;
const MAP: Record<string, string> = typeof __ART_VER__ !== 'undefined' ? __ART_VER__ : {};

/** `path` -> `path?v=<hash>` for a file of ours that has no query yet; anything else is returned untouched */
export function ver(u: string): string {
  if (typeof u !== 'string' || u.includes('?') || u.startsWith('data:') || u.startsWith('blob:')) return u;
  const v = MAP[u.replace(/^(?:\.?\/)+/, '')];
  return v ? `${u}?v=${v}` : u;
}

let installed = false;
export function installArtVer() {
  if (installed) return;
  installed = true;
  if (typeof HTMLImageElement !== 'undefined') {
    const d = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
    if (d?.set && d.get) {
      const set = d.set;
      Object.defineProperty(HTMLImageElement.prototype, 'src', { ...d, set(this: HTMLImageElement, v: string) { set.call(this, ver(String(v))); } });
    }
  }
  const L = Phaser.Loader.LoaderPlugin.prototype as unknown as { addFile(file: unknown): void };
  const add = L.addFile;
  L.addFile = function (this: unknown, file: unknown) {
    for (const f of (Array.isArray(file) ? file : [file]) as { url?: unknown }[]) if (f && typeof f.url === 'string') f.url = ver(f.url);
    return add.call(this, file);
  };
}
