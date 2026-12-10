import { afterEach, describe, expect, it } from 'vitest';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { brotliCompressSync, gzipSync } from 'node:zlib';
import { makeServer, profile } from './helpers.js';
import { cacheControlFor, injectApiMeta } from '../src/static.js';
import { loadConfig } from '../src/config.js';

let close: (() => Promise<unknown>) | undefined;
afterEach(async () => { await close?.(); close = undefined; });
const setup = async (...a: Parameters<typeof makeServer>) => { const s = await makeServer(...a); close = () => s.app.close(); return s; };

describe('health, time, headers', () => {
  it('health reports ok with no caching', async () => {
    const { app } = await setup();
    const r = await app.inject({ url: '/api/v1/health' });
    expect(r.statusCode).toBe(200);
    expect(r.json()).toMatchObject({ ok: true });
    expect(r.headers['cache-control']).toBe('no-store');
  });

  it('time returns the server clock', async () => {
    const { app } = await setup();
    const before = Date.now();
    const t = (await app.inject({ url: '/api/v1/time' })).json();
    expect(t.now).toBeGreaterThanOrEqual(before);
    expect(new Date(t.iso).getTime()).toBe(t.now);
  });

  it('sends security headers', async () => {
    const { app } = await setup();
    const h = (await app.inject({ url: '/api/v1/health' })).headers;
    expect(h['content-security-policy']).toContain("default-src 'self'");
    expect(h['content-security-policy']).toContain("frame-ancestors 'none'");
    expect(h['x-content-type-options']).toBe('nosniff');
    expect(h['strict-transport-security']).toContain('max-age=');
    expect(h['referrer-policy']).toBe('strict-origin-when-cross-origin');
  });

  it('CORS only for configured origins', async () => {
    const { app } = await setup({ allowedOrigins: ['https://game.example'] });
    const ok = await app.inject({ method: 'OPTIONS', url: '/api/v1/save', headers: { origin: 'https://game.example', 'access-control-request-method': 'PUT' } });
    expect(ok.headers['access-control-allow-origin']).toBe('https://game.example');
    const no = await app.inject({ method: 'OPTIONS', url: '/api/v1/save', headers: { origin: 'https://evil.example', 'access-control-request-method': 'PUT' } });
    expect(no.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('limits request bodies outside the save route', async () => {
    const { app } = await setup();
    const r = await app.inject({ method: 'POST', url: '/api/v1/auth/transfer/redeem', payload: { code: 'x', pad: 'y'.repeat(40_000) } });
    expect(r.statusCode).toBe(413);
  });

  it('unknown API paths are JSON 404s', async () => {
    const { app } = await setup();
    const r = await app.inject({ url: '/api/v1/nope' });
    expect(r.statusCode).toBe(404);
    expect(r.json().error).toBe('not_found');
  });

  it('production refuses to start without a secret', () => {
    expect(() => loadConfig({ NODE_ENV: 'production' })).toThrow(/SERVER_SECRET/);
    expect(loadConfig({ NODE_ENV: 'production', SERVER_SECRET: 'x'.repeat(40) }).cookieSecure).toBe(true);
  });
});

describe('rate limiting', () => {
  it('limits guest creation per IP', async () => {
    const { app } = await setup({}, { guestPerHour: 3 });
    const mk = (ip: string) => app.inject({ method: 'POST', url: '/api/v1/auth/guest', headers: { 'x-real-ip': ip } });
    for (let i = 0; i < 3; i++) expect((await mk('1.2.3.4')).statusCode).toBe(201);
    const r = await mk('1.2.3.4');
    expect(r.statusCode).toBe(429);
    expect(r.json().error).toBe('rate_limited');
    expect((await mk('5.6.7.8')).statusCode).toBe(201); // another player is unaffected
  });

  it('limits transfer-code guessing per IP', async () => {
    const { app } = await setup({}, { redeemPer15m: 4 });
    const codes = [];
    for (let i = 0; i < 6; i++) codes.push((await app.inject({ method: 'POST', url: '/api/v1/auth/transfer/redeem', headers: { 'x-real-ip': '9.9.9.9' }, payload: { code: 'AAAA-BBBB-CCCC' } })).statusCode);
    expect(codes).toEqual([400, 400, 400, 400, 429, 429]);
  });

  it('limits save writes per session', async () => {
    const { app, guest, auth } = await setup({}, { savePutPerMin: 3 });
    const g = await guest();
    const out = [];
    for (let rev = 0; rev < 5; rev++) out.push((await app.inject({ method: 'PUT', url: '/api/v1/save', headers: auth(g.token), payload: { baseRev: rev, schema: 1, data: profile() } })).statusCode);
    expect(out).toEqual([200, 200, 200, 429, 429]);
  });

  it('global per-IP limit on the API', async () => {
    const { app } = await setup({}, { global: 5 });
    const codes = [];
    for (let i = 0; i < 7; i++) codes.push((await app.inject({ url: '/api/v1/time', headers: { 'x-real-ip': '7.7.7.7' } })).statusCode);
    expect(codes.slice(0, 5).every(c => c === 200)).toBe(true);
    expect(codes.slice(5)).toEqual([429, 429]);
  });
});

describe('static client', () => {
  it('cache rules', () => {
    expect(cacheControlFor('/index.html')).toBe('no-cache');
    expect(cacheControlFor('/assets/index-B-TJlF9Y.js')).toContain('immutable');
    expect(cacheControlFor('/assets/kanit-thai-600-normal-Bj6oiaDc.woff2')).toContain('immutable');
    expect(cacheControlFor('/assets/sprites/K001.png')).not.toContain('immutable');
    expect(cacheControlFor('/ui-art/bg_forge.webp')).toContain('max-age=3600');
  });

  it('injects the API meta tag exactly once', () => {
    const once = injectApiMeta('<html><head><title>x</title></head></html>');
    expect(once).toContain('<meta name="fk-api" content="/api/v1">');
    expect(injectApiMeta(once)).toBe(once);
  });

  it('serves index (no-cache, compressed) and precompressed hashed assets', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'fk-pub-'));
    try {
      mkdirSync(join(dir, 'assets'));
      writeFileSync(join(dir, 'index.html'), '<!DOCTYPE html><html><head><title>t</title></head><body>' + 'x'.repeat(2000) + '</body></html>');
      const js = 'console.log(1);'.repeat(200);
      writeFileSync(join(dir, 'assets', 'index-AbCdEf12.js'), js);
      writeFileSync(join(dir, 'assets', 'index-AbCdEf12.js.br'), brotliCompressSync(js));
      writeFileSync(join(dir, 'assets', 'index-AbCdEf12.js.gz'), gzipSync(js));
      const { app } = await setup({ publicDir: dir });

      const idx = await app.inject({ url: '/', headers: { 'accept-encoding': 'gzip' } });
      expect(idx.statusCode).toBe(200);
      expect(idx.headers['cache-control']).toBe('no-cache');
      expect(idx.headers['content-encoding']).toBe('gzip');
      const plain = await app.inject({ url: '/' });
      expect(plain.body).toContain('name="fk-api"');
      expect((await app.inject({ url: '/', headers: { 'if-none-match': String(plain.headers.etag) } })).statusCode).toBe(304);

      const a = await app.inject({ url: '/assets/index-AbCdEf12.js', headers: { 'accept-encoding': 'br, gzip' } });
      expect(a.statusCode).toBe(200);
      expect(a.headers['content-encoding']).toBe('br');
      expect(a.headers['cache-control']).toContain('immutable');
      expect(String(a.headers.vary)).toMatch(/accept-encoding/i);
      expect((await app.inject({ url: '/assets/index-AbCdEf12.js.br' })).statusCode).toBe(404);
      expect((await app.inject({ url: '/../package.json' })).statusCode).toBe(404);
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });
});
