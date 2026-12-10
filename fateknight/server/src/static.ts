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
 */
import fastifyStatic from '@fastify/static';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { brotliCompressSync, constants, gzipSync } from 'node:zlib';

export const HASHED = /\/assets\/[^/]+-[A-Za-z0-9_-]{8}\.(?:js|css|woff2?|ttf|png|webp|svg|json|wasm)$/;
const IMMUTABLE = 'public, max-age=31536000, immutable';
const ART = 'public, max-age=3600, stale-while-revalidate=86400';

export function cacheControlFor(urlPath: string): string {
  if (urlPath.endsWith('.html') || urlPath.endsWith('/')) return 'no-cache';
  if (HASHED.test(urlPath)) return IMMUTABLE;
  return ART;
}

export function injectApiMeta(html: string, apiPath = '/api/v1'): string {
  const tag = `<meta name="fk-api" content="${apiPath}">`;
  return html.includes('name="fk-api"') ? html : html.replace(/<\/head>/i, m => `${tag}\n${m}`);
}

export async function registerStatic(app: FastifyInstance, publicDir: string) {
  const indexPath = join(publicDir, 'index.html');
  if (!publicDir || !existsSync(indexPath)) {
    app.log.warn({ publicDir }, 'no built client found; serving the API only');
    return;
  }
  const html = Buffer.from(injectApiMeta(readFileSync(indexPath, 'utf8')));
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
    root: publicDir,
    index: false,
    preCompressed: true,
    cacheControl: false,
    dotfiles: 'deny',
    // the .br / .gz siblings are an implementation detail; never serve them by their own name
    allowedPath: p => !/\.(br|gz)$/.test(p) && p !== '/index.html',
    setHeaders: (reply, path) => {
      const url = path.slice(publicDir.length).replace(/\\/g, '/').replace(/\.(br|gz)$/, '');
      reply.header('cache-control', cacheControlFor(url));
    },
  });
}
