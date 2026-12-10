/**
 * Serves the built game (game/dist copied + precompressed by scripts/prepare-public.mjs).
 *
 * Caching: Vite's hashed bundles (assets/name-HASH.js|css|woff2) are immutable for a year;
 * index.html is no-cache (always revalidated, so a deploy is picked up on the next load);
 * other art (sprites, ui-art, ...) has stable names, so it is cached for an hour and revalidated
 * by ETag. .br / .gz siblings are served when the browser accepts them.
 *
 * index.html gets <meta name="fk-api" content="/api/v1"> injected: that is how the client knows it
 * is running on the online server. The same build on Cloudflare Pages has no such tag, so the
 * online code stays switched off there and makes no network calls.
 *
 * Version skew during a deploy (docs: deploy/shared-host/README_TH.md):
 *  - index.html also gets <meta name="fk-build" content="BUILD">, BUILD being a hash of the built
 *    index.html (which names every hashed bundle, so it changes exactly when the client code does).
 *    The client sends it back as X-FK-Build; app.ts answers 409 client_outdated when it is not the
 *    server's, and the client asks the player to reload instead of running old rules against new ones.
 *  - hashed bundles that are not in the live release are looked up in the public dirs of earlier
 *    releases (cfg.publicFallbackDirs, by default the sibling releases/<id>/public), so a page that
 *    loaded the previous index.html can still fetch its own scripts. Only hashed names are served from
 *    there, never index.html or stable-named art.
 */
import fastifyStatic from '@fastify/static';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { brotliCompressSync, constants, gzipSync } from 'node:zlib';

export const HASHED = /\/assets\/[^/]+-[A-Za-z0-9_-]{8}\.(?:js|css|woff2?|ttf|png|webp|svg|json|wasm)$/;
/** request paths that may come from an earlier release (exactly /assets/<name>-<hash>.<ext>) */
const HASHED_URL = /^\/assets\/[^/]+-[A-Za-z0-9_-]{8}\.(?:js|css|woff2?|ttf|png|webp|svg|json|wasm)$/;
const IMMUTABLE = 'public, max-age=31536000, immutable';
const ART = 'public, max-age=3600, stale-while-revalidate=86400';

export function cacheControlFor(urlPath: string): string {
  if (urlPath.endsWith('.html') || urlPath.endsWith('/')) return 'no-cache';
  if (HASHED.test(urlPath)) return IMMUTABLE;
  return ART;
}

export function injectApiMeta(html: string, apiPath = '/api/v1', build?: string): string {
  let out = html;
  if (!out.includes('name="fk-api"')) out = out.replace(/<\/head>/i, m => `<meta name="fk-api" content="${apiPath}">\n${m}`);
  if (build && !out.includes('name="fk-build"')) out = out.replace(/<\/head>/i, m => `<meta name="fk-build" content="${build}">\n${m}`);
  return out;
}

/** the client build id: a hash of the index.html Vite wrote (before our meta tags) */
export const clientBuildOf = (indexHtml: string | Buffer) => createHash('sha256').update(indexHtml).digest('base64url').slice(0, 12);

/** public dirs of the other releases next to this one (newest first), when it lives in .../releases/<id>/public */
export function siblingPublicDirs(publicDir: string, max = 4): string[] {
  const rel = dirname(dirname(publicDir));
  if (basename(rel) !== 'releases') return [];
  const own = dirname(publicDir);
  try {
    return readdirSync(rel)
      .map(n => join(rel, n))
      .filter(d => d !== own && existsSync(join(d, 'public', 'assets')))
      .map(d => ({ d: join(d, 'public'), t: statSync(d).mtimeMs }))
      .sort((a, b) => b.t - a.t)
      .slice(0, max)
      .map(x => x.d);
  } catch { return []; }
}

export interface StaticInfo { build: string; fallbackDirs: string[] }

export async function registerStatic(app: FastifyInstance, publicDir: string, fallback?: string[]): Promise<StaticInfo | undefined> {
  if (!publicDir || !existsSync(join(publicDir, 'index.html'))) {
    app.log.warn({ publicDir }, 'no built client found; serving the API only');
    return undefined;
  }
  // pin this process to the release it started in, even if a `current` symlink is switched under it
  const root = realpathSync(publicDir);
  const fallbackDirs = (fallback ?? siblingPublicDirs(root)).filter(d => existsSync(d)).map(d => realpathSync(d)).filter(d => d !== root);
  const rawIndex = readFileSync(join(root, 'index.html'));
  const build = clientBuildOf(rawIndex);
  const html = Buffer.from(injectApiMeta(rawIndex.toString('utf8'), '/api/v1', build));
  const index = {
    raw: html,
    br: brotliCompressSync(html, { params: { [constants.BROTLI_PARAM_QUALITY]: 11 } }),
    gz: gzipSync(html, { level: 9 }),
    etag: `"${createHash('sha256').update(html).digest('base64url').slice(0, 20)}"`,
  };
  const sendIndex = (req: FastifyRequest, reply: FastifyReply) => {
    reply.header('cache-control', 'no-cache').header('etag', index.etag).header('vary', 'Accept-Encoding').type('text/html; charset=utf-8');
    if (req.headers['if-none-match'] === index.etag) return reply.code(304).send();
    const ae = String(req.headers['accept-encoding'] ?? '');
    if (/\bbr\b/.test(ae)) return reply.header('content-encoding', 'br').send(index.br);
    if (/\bgzip\b/.test(ae)) return reply.header('content-encoding', 'gzip').send(index.gz);
    return reply.send(index.raw);
  };
  app.get('/', sendIndex);
  app.get('/index.html', sendIndex);

  await app.register(fastifyStatic, {
    // tried in order: the live release first, then (hashed bundles only, see allowedPath) earlier ones
    root: [root, ...fallbackDirs],
    index: false,
    preCompressed: true,
    cacheControl: false,
    dotfiles: 'deny',
    // the .br / .gz siblings are an implementation detail; never serve them by their own name
    allowedPath: (p, r) => !/\.(br|gz)$/.test(p) && p !== '/index.html' && (r === root || HASHED_URL.test(p)),
    setHeaders: (reply, path) => {
      // the absolute file path ends like the URL (…/assets/name-HASH.js), whichever root it came from
      reply.header('cache-control', cacheControlFor(path.replace(/\\/g, '/').replace(/\.(br|gz)$/, '')));
    },
  });
  app.log.info({ publicDir: root, build, fallbackDirs }, 'serving the built client');
  return { build, fallbackDirs };
}
