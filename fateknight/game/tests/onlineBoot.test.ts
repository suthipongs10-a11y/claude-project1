/**
 * Online-only boot (net/index.ts decideBoot / startNew / startImport): with an API configured the game only starts
 * on a server-owned profile. Nothing here may ever offer local play or send PUT /save.
 */
import { describe, expect, it } from 'vitest';
import { decideBoot, startImport, startNew, type BootDeps } from '../src/net';
import { STATE_KEY } from '../src/net/cloud';
import { PROFILE_KEY, newProfile } from '../src/game/profile';

const API = 'https://api.test/api/v1';

interface World {
  /** the account the token belongs to has an online profile */
  online?: boolean;
  allowImport?: boolean | 'absent';
  /** every request fails like a dead network */
  down?: boolean;
  meStatus?: number;
  stateStatus?: number;
  newStatus?: number;
  importStatus?: number;
  importBody?: unknown;
  outdated?: boolean;
}

function setup(w: World = {}, opts: { token?: boolean; local?: unknown } = {}) {
  const store = new Map<string, string>();
  if (opts.token) store.set(STATE_KEY, JSON.stringify({ token: 'tok', accountId: 'a1', rev: 0, dirty: false }));
  if (opts.local) store.set(PROFILE_KEY, JSON.stringify(opts.local));
  const storage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) };
  const calls: string[] = [];
  const view = { rev: 1, serverTime: 1, sim: {}, profile: newProfile('srv-view') };
  let online = !!w.online;
  const res = (status: number, body: unknown) => ({ ok: status < 400, status, json: async () => body }) as Response;
  const fetch = (async (url: string, init: RequestInit = {}) => {
    const path = url.replace(API, '');
    calls.push(`${init.method} ${path}`);
    if (w.down) throw new TypeError('network down');
    if (w.outdated) return res(409, { error: 'client_outdated' });
    if (path === '/auth/guest') return res(201, { accountId: 'a-new', token: 'tok-new' });
    if (path === '/me') {
      if (w.meStatus) return res(w.meStatus, {});
      return res(200, { accountId: 'a1', online: online ? { rev: 1, origin: 'new' } : null, ...(w.allowImport === 'absent' ? {} : { mode: { onlineOnly: true, allowImport: !!w.allowImport } }) });
    }
    if (path === '/state' && init.method === 'GET') return w.stateStatus ? res(w.stateStatus, {}) : res(200, view);
    if (path === '/state/new') { if (w.newStatus === 409) return res(409, { error: 'exists' }); online = true; return res(w.newStatus ?? 201, view); }
    if (path === '/state/import') return res(w.importStatus ?? 201, w.importBody ?? view);
    return res(404, {});
  }) as unknown as typeof globalThis.fetch;
  const deps: BootDeps = { api: API, fetch, storage, waitMs: 1000 };
  return { deps, store, calls };
}
const noSavePut = (calls: string[]) => expect(calls.some(c => c.startsWith('PUT'))).toBe(false);

describe('boot decision (API configured = online-only)', () => {
  it('an account with an online profile loads it', async () => {
    const s = setup({ online: true }, { token: true, local: newProfile('old-local') });
    const out = await decideBoot(s.deps);
    expect(out.kind).toBe('online');
    expect(s.calls).toEqual(['GET /me', 'GET /state']);
    noSavePut(s.calls);
  });

  it('a brand-new device creates a guest and goes straight to /state/new', async () => {
    const s = setup({});
    const out = await decideBoot(s.deps);
    expect(out.kind).toBe('online');
    expect(s.calls).toEqual(['POST /auth/guest', 'GET /me', 'POST /state/new']);
    expect(JSON.parse(s.store.get(STATE_KEY)!).token).toBe('tok-new');
    noSavePut(s.calls);
  });

  it('no online profile + a local save: a blocking choice, nothing is created, the local save is untouched', async () => {
    const local = newProfile('device-save');
    const s = setup({ allowImport: true }, { token: true, local });
    const raw = s.store.get(PROFILE_KEY);
    const out = await decideBoot(s.deps);
    expect(out).toEqual({ kind: 'choose', canImport: true });
    expect(s.calls).toEqual(['GET /me']);
    expect(s.store.get(PROFILE_KEY)).toBe(raw);
  });

  it('import is offered only when the server says it accepts imports (never guessed)', async () => {
    for (const [allow, want] of [[true, true], [false, false], ['absent', false]] as const) {
      const s = setup({ allowImport: allow }, { token: true, local: newProfile('x') });
      expect(await decideBoot(s.deps)).toEqual({ kind: 'choose', canImport: want });
    }
  });

  it('the server cannot be reached: blocked, never local play (with or without a local save or an online account)', async () => {
    for (const opts of [{}, { token: true }, { token: true, local: newProfile('x') }]) {
      const s = setup({ down: true, online: true }, opts);
      const out = await decideBoot(s.deps);
      expect(out).toEqual({ kind: 'blocked', why: 'offline' });
    }
  });

  it('an invalid session (401) is a blocked session notice, a server error a blocked server notice', async () => {
    expect(await decideBoot(setup({ meStatus: 401 }, { token: true, local: newProfile('x') }).deps)).toEqual({ kind: 'blocked', why: 'session' });
    expect(await decideBoot(setup({ meStatus: 500 }, { token: true }).deps)).toEqual({ kind: 'blocked', why: 'server' });
    expect(await decideBoot(setup({ online: true, stateStatus: 401 }, { token: true }).deps)).toEqual({ kind: 'blocked', why: 'session' });
    expect(await decideBoot(setup({ online: true, stateStatus: 503 }, { token: true, local: newProfile('x') }).deps)).toEqual({ kind: 'blocked', why: 'server' });
  });

  it('a page from another release reloads instead of starting', async () => {
    expect(await decideBoot(setup({ outdated: true }, { token: true }).deps)).toEqual({ kind: 'outdated' });
  });

  it('a lost race on /state/new plays the profile that exists', async () => {
    const s = setup({ newStatus: 409 }, { token: true });
    expect((await startNew(s.deps)).kind).toBe('online');
    expect(s.calls).toEqual(['POST /state/new', 'GET /state']);
  });
});

describe('moving the local save up', () => {
  it('sends the device save as is and leaves it on the device', async () => {
    const local = newProfile('device-save');
    const s = setup({}, { token: true, local });
    const raw = s.store.get(PROFILE_KEY);
    const r = await startImport(s.deps);
    expect(r.out?.kind).toBe('online');
    expect(s.calls).toEqual(['POST /state/import']);
    expect(s.store.get(PROFILE_KEY)).toBe(raw);
  });

  it('a refused import shows the server message and changes nothing', async () => {
    const s = setup({ importStatus: 422, importBody: { error: 'import_rejected', message: 'ย้ายเซฟไม่ได้: เกินเพดาน', details: ['a', 'b', 'c'] } }, { token: true, local: newProfile('x') });
    const raw = s.store.get(PROFILE_KEY);
    const r = await startImport(s.deps);
    expect(r.out).toBeUndefined();
    expect(r.error).toBe('ย้ายเซฟไม่ได้: เกินเพดาน (และอีก 2 ข้อ)');
    expect(s.store.get(PROFILE_KEY)).toBe(raw);
  });

  it('a dead network is an error message, not a way in', async () => {
    const s = setup({ down: true }, { token: true, local: newProfile('x') });
    const r = await startImport(s.deps);
    expect(r.out).toBeUndefined();
    expect(r.error).toMatch(/เชื่อมต่อ/);
  });
});
