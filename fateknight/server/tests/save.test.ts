import { afterEach, describe, expect, it } from 'vitest';
import { makeServer, profile } from './helpers.js';
import { validateProfile } from '../src/validate.js';

let close: (() => Promise<unknown>) | undefined;
afterEach(async () => { await close?.(); close = undefined; });
const setup = async (...a: Parameters<typeof makeServer>) => { const s = await makeServer(...a); close = () => s.app.close(); return s; };

describe('cloud save revisions', () => {
  it('starts empty, then stores revisions 1, 2, ...', async () => {
    const { app, guest, auth } = await setup();
    const g = await guest();
    const h = auth(g.token);
    const empty = await app.inject({ url: '/api/v1/save', headers: h });
    expect(empty.json()).toEqual({ rev: 0, schema: null, updatedAt: null, data: null });
    expect(empty.headers['cache-control']).toBe('no-store');

    const p1 = await app.inject({ method: 'PUT', url: '/api/v1/save', headers: h, payload: { baseRev: 0, schema: 1, data: profile() } });
    expect(p1.statusCode).toBe(200);
    expect(p1.json().rev).toBe(1);
    const p2 = await app.inject({ method: 'PUT', url: '/api/v1/save', headers: h, payload: { baseRev: 1, schema: 1, data: profile({ uid: 9 }) } });
    expect(p2.json().rev).toBe(2);

    const got = (await app.inject({ url: '/api/v1/save', headers: h })).json();
    expect(got.rev).toBe(2);
    expect(got.schema).toBe(1);
    expect(got.data.uid).toBe(9);
    expect((await app.inject({ url: '/api/v1/me', headers: h })).json().save.rev).toBe(2);
  });

  it('rejects a stale write with 409 and the server copy', async () => {
    const { app, guest, auth } = await setup();
    const g = await guest();
    const h = auth(g.token);
    await app.inject({ method: 'PUT', url: '/api/v1/save', headers: h, payload: { baseRev: 0, schema: 1, data: profile({ uid: 10 }) } });
    await app.inject({ method: 'PUT', url: '/api/v1/save', headers: h, payload: { baseRev: 1, schema: 1, data: profile({ uid: 20 }) } });
    // a second device still thinks rev 1 is current
    const stale = await app.inject({ method: 'PUT', url: '/api/v1/save', headers: h, payload: { baseRev: 1, schema: 1, data: profile({ uid: 15 }) } });
    expect(stale.statusCode).toBe(409);
    const body = stale.json();
    expect(body.error).toBe('conflict');
    expect(body.server.rev).toBe(2);
    expect(body.server.data.uid).toBe(20);
    // nothing was overwritten
    expect((await app.inject({ url: '/api/v1/save', headers: h })).json().data.uid).toBe(20);
    // after resolving, the client writes on top of the server revision
    const fixed = await app.inject({ method: 'PUT', url: '/api/v1/save', headers: h, payload: { baseRev: 2, schema: 1, data: profile({ uid: 21 }) } });
    expect(fixed.json().rev).toBe(3);
  });

  it('a first upload over an existing save conflicts (never overwrite a newer server save)', async () => {
    const { app, guest, auth } = await setup();
    const g = await guest();
    const h = auth(g.token);
    await app.inject({ method: 'PUT', url: '/api/v1/save', headers: h, payload: { baseRev: 0, schema: 1, data: profile() } });
    const r = await app.inject({ method: 'PUT', url: '/api/v1/save', headers: h, payload: { baseRev: 0, schema: 1, data: profile() } });
    expect(r.statusCode).toBe(409);
  });

  it('keeps a short history of previous revisions', async () => {
    const { app, db, guest, auth } = await setup();
    const g = await guest();
    const h = auth(g.token);
    for (let rev = 0; rev < 9; rev++) {
      const r = await app.inject({ method: 'PUT', url: '/api/v1/save', headers: h, payload: { baseRev: rev, schema: 1, data: profile({ uid: rev }) } });
      expect(r.statusCode).toBe(200);
    }
    const revs = (db.prepare('SELECT rev FROM save_history ORDER BY rev').all() as { rev: number }[]).map(r => r.rev);
    expect(revs).toEqual([4, 5, 6, 7, 8]);
  });

  it('saves are per account', async () => {
    const { app, guest, auth } = await setup();
    const a = await guest(), b = await guest();
    await app.inject({ method: 'PUT', url: '/api/v1/save', headers: auth(a.token), payload: { baseRev: 0, schema: 1, data: profile({ uid: 77 }) } });
    expect((await app.inject({ url: '/api/v1/save', headers: auth(b.token) })).json().rev).toBe(0);
  });

  it('requires a session', async () => {
    const { app } = await setup();
    expect((await app.inject({ method: 'PUT', url: '/api/v1/save', payload: { baseRev: 0, schema: 1, data: profile() } })).statusCode).toBe(401);
    expect((await app.inject({ url: '/api/v1/save' })).statusCode).toBe(401);
  });
});

describe('save validation', () => {
  it('enforces the size cap', async () => {
    const { app, guest, auth } = await setup({ saveMaxBytes: 20_000 });
    const g = await guest();
    const big = profile({ items: Array.from({ length: 400 }, (_, i) => ({ id: 'i' + i, name: 'x'.repeat(60) })) });
    const r = await app.inject({ method: 'PUT', url: '/api/v1/save', headers: auth(g.token), payload: { baseRev: 0, schema: 1, data: big } });
    expect(r.statusCode).toBe(413);
    expect(r.json().error).toBe('too_large');
  });

  it('rejects malformed envelopes and wrong schema versions', async () => {
    const { app, guest, auth } = await setup();
    const g = await guest();
    const h = { ...auth(g.token), 'content-type': 'application/json' };
    const put = (payload: unknown) => app.inject({ method: 'PUT', url: '/api/v1/save', headers: h, payload: typeof payload === 'string' ? payload : JSON.stringify(payload) });
    expect((await put('{not json')).statusCode).toBe(400);
    expect((await put({ schema: 1, data: profile() })).statusCode).toBe(400);
    expect((await put({ baseRev: -1, schema: 1, data: profile() })).statusCode).toBe(400);
    expect((await put({ baseRev: 0, schema: 1, data: [1, 2] })).statusCode).toBe(400);
    const v2 = await put({ baseRev: 0, schema: 2, data: profile({ v: 2 }) });
    expect(v2.statusCode).toBe(422);
    expect(v2.json().details[0].path).toBe('schema');
  });

  it('rejects out-of-range numbers with a path', async () => {
    const { app, guest, auth } = await setup();
    const g = await guest();
    const bad = profile({ res: { ...profile().res, gold: 1e13 } });
    const r = await app.inject({ method: 'PUT', url: '/api/v1/save', headers: auth(g.token), payload: { baseRev: 0, schema: 1, data: bad } });
    expect(r.statusCode).toBe(422);
    expect(r.json().details).toContainEqual({ path: 'data.res.gold', msg: expect.any(String) });
  });

  it('validator: bounds, types and nesting', () => {
    expect(validateProfile(profile(), 1)).toEqual([]);
    expect(validateProfile(profile({ v: 2 }), 1).map(e => e.path)).toContain('data.v');
    expect(validateProfile(profile({ res: { gold: -5 } }), 1).map(e => e.path)).toContain('data.res.gold');
    expect(validateProfile(profile({ res: { gold: '5' } }), 1).map(e => e.path)).toContain('data.res.gold');
    expect(validateProfile(profile({ roster: {} }), 1).map(e => e.path)).toContain('data.roster');
    expect(validateProfile(profile({ roster: [1] }), 1).map(e => e.path)).toContain('data.roster[0]');
    expect(validateProfile(profile({ uid: 1.5 }), 1).map(e => e.path)).toContain('data.uid');
    expect(validateProfile(profile({ stats: { ...profile().stats, highestFloor: 5_000_000 } }), 1).map(e => e.path)).toContain('data.stats.highestFloor');
    expect(validateProfile(profile({ dex: { K001: 999 } }), 1).map(e => e.path)).toContain('data.dex.K001');
    let deep: unknown = 1;
    for (let i = 0; i < 60; i++) deep = { x: deep };
    expect(validateProfile(profile({ extra: deep }), 1).some(e => e.msg === 'nested too deeply')).toBe(true);
    expect(validateProfile(profile({ note: 'x'.repeat(30_000) }), 1).some(e => e.msg === 'string too long')).toBe(true);
    // unknown new fields from a newer client are fine
    expect(validateProfile(profile({ somethingNew: { a: [1, 2, 3] } }), 1)).toEqual([]);
  });
});
