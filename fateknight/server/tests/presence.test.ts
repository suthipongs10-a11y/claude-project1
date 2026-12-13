import { afterEach, describe, expect, it, vi } from 'vitest';
import { makeServer } from './helpers.js';
import { PRESENCE_MS } from '../src/auth.js';

let close: (() => Promise<unknown>) | undefined;
afterEach(async () => { vi.useRealTimers(); await close?.(); close = undefined; });

describe('players online', () => {
  it('needs a session', async () => {
    const s = await makeServer(); close = () => s.app.close();
    expect((await s.app.inject({ url: '/api/v1/presence' })).statusCode).toBe(401);
  });

  it('counts each account once and forgets one that stopped pinging', async () => {
    const s = await makeServer(); close = () => s.app.close();
    const a = await s.guest(), b = await s.guest();
    const ping = async (t: string) => (await s.app.inject({ url: '/api/v1/presence', headers: s.auth(t) })).json().online;
    expect(await ping(a.token)).toBe(1);
    expect(await ping(a.token)).toBe(1);
    expect(await ping(b.token)).toBe(2);
    vi.useFakeTimers({ toFake: ['Date'], now: Date.now() + PRESENCE_MS + 1000 });
    expect(await ping(b.token)).toBe(1);
  });
});
