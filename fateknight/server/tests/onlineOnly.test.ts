import { afterEach, describe, expect, it } from 'vitest';
import { loadConfig } from '../src/config.js';
import { makeServer, profile } from './helpers.js';

let close: (() => Promise<unknown>) | undefined;
afterEach(async () => { await close?.(); close = undefined; });

const put = (s: Awaited<ReturnType<typeof makeServer>>, token: string) =>
  s.app.inject({ method: 'PUT', url: '/api/v1/save', headers: s.auth(token), payload: { baseRev: 0, schema: 1, data: profile() } });

describe('ONLINE_ONLY switch', () => {
  it('is the default in production only, and ONLINE_ONLY overrides it', () => {
    const prod = { NODE_ENV: 'production', SERVER_SECRET: 'x'.repeat(40) };
    expect(loadConfig({ ...prod }).onlineOnly).toBe(true);
    expect(loadConfig({ ...prod, ONLINE_ONLY: '0' }).onlineOnly).toBe(false);
    expect(loadConfig({ NODE_ENV: 'development' }).onlineOnly).toBe(false);
    expect(loadConfig({ NODE_ENV: 'test' }).onlineOnly).toBe(false);
    expect(loadConfig({ NODE_ENV: 'test', ONLINE_ONLY: 'true' }).onlineOnly).toBe(true);
  });

  it('refuses PUT /save with online_only (also for an account with no online profile) and stores nothing', async () => {
    const s = await makeServer({ onlineOnly: true });
    close = () => s.app.close();
    const g = await s.guest();
    const r = await put(s, g.token);
    expect(r.statusCode).toBe(403);
    expect(r.json().error).toBe('online_only');
    const got = await s.app.inject({ url: '/api/v1/save', headers: s.auth(g.token) });
    expect(got.json().data).toBeNull(); // nothing was stored
  });

  it('with the switch off the stage-1 upload still works', async () => {
    const s = await makeServer({ onlineOnly: false });
    close = () => s.app.close();
    const g = await s.guest();
    const r = await put(s, g.token);
    expect(r.statusCode).toBe(200);
    expect(r.json().rev).toBe(1);
  });

  it('GET /me tells the client the mode and whether import is allowed', async () => {
    const a = await makeServer({ onlineOnly: true, allowImport: false });
    const ga = await a.guest();
    const me = (await a.app.inject({ url: '/api/v1/me', headers: a.auth(ga.token) })).json();
    expect(me.mode).toEqual({ onlineOnly: true, allowImport: false });
    expect(me.online).toBeNull();
    await a.app.close();
    const b = await makeServer({ onlineOnly: false, allowImport: true });
    close = () => b.app.close();
    const gb = await b.guest();
    expect((await b.app.inject({ url: '/api/v1/me', headers: b.auth(gb.token) })).json().mode).toEqual({ onlineOnly: false, allowImport: true });
  });
});
