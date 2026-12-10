/**
 * Deploy safety: version skew between a page and the server (static.ts + app.ts), hashed assets of
 * earlier releases.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { mkdirSync, mkdtempSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ledgerRows, makeServer, signalsOf } from './helpers.js';
import { clientBuildOf, siblingPublicDirs } from '../src/static.js';

const dirs: string[] = [];
let close: (() => Promise<unknown>) | undefined;
afterEach(async () => {
  await close?.(); close = undefined;
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});
const tmp = () => { const d = mkdtempSync(join(tmpdir(), 'fk-rel-')); dirs.push(d); return d; };

/** a fake release: releases/<id>/public with an index.html naming one hashed bundle */
function release(root: string, id: string, hash: string) {
  const pub = join(root, 'releases', id, 'public');
  mkdirSync(join(pub, 'assets'), { recursive: true });
  const html = `<!doctype html><html><head><title>FK</title><script type="module" src="./assets/index-${hash}.js"></script></head><body></body></html>`;
  writeFileSync(join(pub, 'index.html'), html);
  writeFileSync(join(pub, 'assets', `index-${hash}.js`), `console.log(${JSON.stringify(id)})`);
  writeFileSync(join(pub, 'logo.png'), id);
  return { pub, html, build: clientBuildOf(html) };
}

describe('version skew', () => {
  it('index.html carries the build id; game-state calls from another build get 409 client_outdated (no ledger row, no signal)', async () => {
    const root = tmp();
    const r = release(root, 'b', 'BBBBBBBB');
    const s = await makeServer({ publicDir: r.pub }, { global: 100_000, cmdPerMin: 100_000 });
    close = () => s.app.close();
    const page = await s.app.inject({ url: '/' });
    expect(page.headers['cache-control']).toBe('no-cache');
    expect(page.body).toContain(`<meta name="fk-build" content="${r.build}">`);
    expect(page.body).toContain('<meta name="fk-api" content="/api/v1">');
    expect((await s.app.inject({ url: '/api/v1/health' })).json().build).toBe(r.build);

    const pl = await s.player();
    // same build, or no header at all (scripts, API-only clients): served
    const ok = await s.app.inject({ method: 'POST', url: '/api/v1/cmd', headers: { ...pl.h, 'idempotency-key': 'same-build-1', 'x-fk-build': r.build }, payload: { cmd: 'summon', args: { n: 1 }, baseRev: pl.rev } });
    expect(ok.statusCode).toBe(200);
    const rows = ledgerRows(s.db, pl.accountId).length;

    // another build: refused before anything runs
    for (const [method, url, payload] of [['POST', '/api/v1/cmd', { cmd: 'battleFinish', args: { claim: { result: 'win' } }, baseRev: 2 }], ['GET', '/api/v1/state', undefined], ['GET', '/api/v1/save', undefined]] as const) {
      const res = await s.app.inject({ method, url, headers: { ...pl.h, 'idempotency-key': 'old-build-1', 'x-fk-build': 'oldbuild0000' }, payload });
      expect(res.statusCode, url).toBe(409);
      expect(res.json()).toMatchObject({ error: 'client_outdated', build: r.build });
      expect(res.json().message).toBe('มีเวอร์ชันใหม่ — แตะเพื่อโหลดใหม่');
    }
    expect(ledgerRows(s.db, pl.accountId)).toHaveLength(rows);
    expect(signalsOf(s.db, pl.accountId)).toHaveLength(0);

    // login and /me stay open so the page can boot and show the prompt
    expect((await s.app.inject({ url: '/api/v1/me', headers: { ...pl.h, 'x-fk-build': 'oldbuild0000' } })).statusCode).toBe(200);
    expect((await s.app.inject({ method: 'POST', url: '/api/v1/auth/guest', headers: { 'x-fk-build': 'oldbuild0000', 'x-real-ip': '10.9.9.9' } })).statusCode).toBe(201);
  });

  it('without a built client (API only) there is no build check', async () => {
    const s = await makeServer();
    close = () => s.app.close();
    const pl = await s.player();
    const res = await s.app.inject({ url: '/api/v1/state', headers: { ...pl.h, 'x-fk-build': 'whatever' } });
    expect(res.statusCode).toBe(200);
    expect((await s.app.inject({ url: '/api/v1/health' })).json().build).toBeNull();
  });
});

describe('hashed assets of earlier releases', () => {
  it('a bundle missing from the live release is served from the previous one; index.html and plain art are not', async () => {
    const root = tmp();
    const a = release(root, 'a', 'AAAAAAAA');
    const b = release(root, 'b', 'BBBBBBBB');
    // the previous release also had a stable-named file the new one dropped
    writeFileSync(join(a.pub, 'old-only.png'), 'x');
    const s = await makeServer({ publicDir: b.pub, publicFallbackDirs: [a.pub] });
    close = () => s.app.close();
    const own = await s.app.inject({ url: '/assets/index-BBBBBBBB.js' });
    expect(own.statusCode).toBe(200);
    expect(own.headers['cache-control']).toBe('public, max-age=31536000, immutable');
    const old = await s.app.inject({ url: '/assets/index-AAAAAAAA.js' });
    expect(old.statusCode).toBe(200);
    expect(old.body).toContain('"a"');
    expect(old.headers['cache-control']).toBe('public, max-age=31536000, immutable');
    expect((await s.app.inject({ url: '/old-only.png' })).statusCode).toBe(404);
    expect((await s.app.inject({ url: '/logo.png' })).body).toBe('b');
    expect((await s.app.inject({ url: '/assets/index-CCCCCCCC.js' })).statusCode).toBe(404);
    // never an old index.html: whatever path reaches it gets the live one, uncached
    const idx = await s.app.inject({ url: '/assets/../index.html' });
    expect(idx.headers['cache-control']).toBe('no-cache');
    expect(idx.body).toContain('index-BBBBBBBB.js');
  });

  it('finds sibling releases by itself (newest first) and only next to a releases/ dir', () => {
    const root = tmp();
    const a = release(root, 'a', 'AAAAAAAA');
    const b = release(root, 'b', 'BBBBBBBB');
    const c = release(root, 'c', 'CCCCCCCC');
    const t = Date.now() / 1000;
    utimesSync(join(root, 'releases', 'a'), t - 200, t - 200);
    utimesSync(join(root, 'releases', 'b'), t - 100, t - 100);
    expect(siblingPublicDirs(c.pub)).toEqual([b.pub, a.pub]);
    const loose = join(root, 'x', 'public');
    mkdirSync(loose, { recursive: true });
    expect(siblingPublicDirs(loose)).toEqual([]);
  });
});

import { clientIp } from '../src/net.js';
describe('clientIp behind the local proxy', () => {
  const req = (peer: string, headers: Record<string, string>) => ({ socket: { remoteAddress: peer }, ip: peer, headers }) as never;
  const cfg = { trustLocalProxy: true };
  it('uses X-Real-IP, else the last X-Forwarded-For entry, only from loopback', () => {
    expect(clientIp(req('127.0.0.1', { 'x-real-ip': '203.0.113.9', 'x-forwarded-for': '1.1.1.1' }), cfg)).toBe('203.0.113.9');
    expect(clientIp(req('127.0.0.1', { 'x-forwarded-for': '6.6.6.6, 203.0.113.9' }), cfg)).toBe('203.0.113.9');
    expect(clientIp(req('127.0.0.1', { 'x-forwarded-for': '203.0.113.9' }), cfg)).toBe('203.0.113.9');
    expect(clientIp(req('198.51.100.1', { 'x-forwarded-for': '203.0.113.9' }), cfg)).toBe('198.51.100.1');
    expect(clientIp(req('127.0.0.1', { 'x-forwarded-for': '203.0.113.9' }), { trustLocalProxy: false })).toBe('127.0.0.1');
  });
});
