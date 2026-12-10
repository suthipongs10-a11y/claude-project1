import { describe, expect, it } from 'vitest';
import { addBackup, BACKUP_KEY, compareProgress, pickWinner, progressOf } from '../src/net/merge';
import { Cloud, PENDING_KEY, STATE_KEY } from '../src/net/cloud';
import { apiRoot, bootCloud, getCloud } from '../src/net';

const KEY = 'fateknight_profile_v1';
const save = (floor: number, uid: number, extra: Record<string, unknown> = {}) => ({ v: 1, uid, stats: { highestFloor: floor, clears: 0, runs: 0, summons: 0 }, roster: [], ...extra });

/** a tiny stand-in for fateknight/server's guest + save endpoints */
function fakeServer() {
  const accounts = new Map<string, { rev: number; data: unknown }>();
  const tokens = new Map<string, string>();
  const calls: string[] = [];
  let n = 0;
  let down = false;
  const res = (status: number, body: unknown) => ({ ok: status < 400, status, json: async () => body }) as Response;
  const fetch = (async (url: string, init: RequestInit = {}) => {
    const path = url.replace('https://api.test/api/v1', '');
    calls.push(`${init.method} ${path}`);
    if (down) throw new TypeError('network down');
    const acct = tokens.get(String((init.headers as Record<string, string>)?.authorization ?? '').replace('Bearer ', ''));
    if (path === '/auth/guest') { const id = 'a' + ++n, t = 't' + n; tokens.set(t, id); accounts.set(id, { rev: 0, data: null }); return res(201, { accountId: id, token: t }); }
    if (!acct) return res(401, { error: 'unauthorized' });
    const a = accounts.get(acct)!;
    if (path === '/save' && init.method === 'GET') return res(200, { rev: a.rev, schema: a.data ? 1 : null, updatedAt: null, data: a.data });
    if (path === '/save' && init.method === 'PUT') {
      const b = JSON.parse(String(init.body));
      if (b.baseRev !== a.rev) return res(409, { error: 'conflict', server: a.data ? { rev: a.rev, schema: 1, updatedAt: 0, data: a.data } : null });
      a.rev++; a.data = b.data;
      return res(200, { rev: a.rev });
    }
    return res(404, {});
  }) as unknown as typeof globalThis.fetch;
  return { fetch, accounts, tokens, calls, setDown: (d: boolean) => { down = d; } };
}

function device(srv: ReturnType<typeof fakeServer>, store = new Map<string, string>()) {
  const storage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) };
  let reloads = 0;
  const mk = () => new Cloud('https://api.test/api/v1', { fetch: srv.fetch, storage, profileKey: KEY, reload: () => { reloads++; }, debounceMs: 1 });
  return { store, mk, reloads: () => reloads, local: () => JSON.parse(store.get(KEY) ?? 'null'), setLocal: (p: unknown) => store.set(KEY, JSON.stringify(p)) };
}

describe('online layer is off by default', () => {
  it('no API configured: no cloud, no requests', async () => {
    expect(apiRoot()).toBeUndefined();
    await bootCloud();
    expect(getCloud()).toBeUndefined();
  });
});

describe('progress comparison', () => {
  it('floor first, then clears, then activity', () => {
    expect(compareProgress(save(10, 1), save(5, 999))).toBeGreaterThan(0);
    expect(compareProgress(save(5, 10), save(5, 20))).toBeLessThan(0);
    expect(pickWinner(save(5, 20), save(5, 20))).toBe('server'); // tie -> server
    expect(pickWinner(save(6, 0), save(5, 20))).toBe('local');
    expect(progressOf(null)).toEqual([-1, -1, -1]);
    expect(progressOf({ stats: { highestFloor: 'x' as unknown as number } })[0]).toBe(0);
  });
  it('backups: newest first, deduplicated, capped', () => {
    let l = addBackup([], { at: 1, reason: 'a', floor: 1, data: 'A' });
    l = addBackup(l, { at: 2, reason: 'b', floor: 1, data: 'B' });
    l = addBackup(l, { at: 3, reason: 'a', floor: 1, data: 'A' });
    expect(l.map(b => b.data)).toEqual(['B', 'A']);
    expect(l[1].reason).toBe('a');
    for (let i = 0; i < 5; i++) l = addBackup(l, { at: 9, reason: 'x', floor: 0, data: 'X' + i });
    expect(l).toHaveLength(3);
  });
});

describe('cloud sync', () => {
  it('first run: creates a guest and uploads the existing local save', async () => {
    const srv = fakeServer();
    const d = device(srv);
    d.setLocal(save(7, 40));
    const c = d.mk();
    await c.boot();
    expect(c.status).toBe('synced');
    expect(srv.calls).toEqual(['POST /auth/guest', 'GET /save', 'PUT /save']);
    expect([...srv.accounts.values()][0]).toMatchObject({ rev: 1, data: save(7, 40) });
    expect(JSON.parse(d.store.get(STATE_KEY)!)).toMatchObject({ rev: 1, dirty: false });
  });

  it('later saves are pushed after a debounce; nothing is sent when nothing changed', async () => {
    const srv = fakeServer();
    const d = device(srv);
    d.setLocal(save(1, 1));
    const c = d.mk();
    await c.boot();
    const before = srv.calls.length;
    await c.flush();
    expect(srv.calls.length).toBe(before);
    d.setLocal(save(2, 5));
    c.markDirty();
    expect(c.status).toBe('pending');
    await new Promise(r => setTimeout(r, 20));
    await c.flush();
    expect([...srv.accounts.values()][0]).toMatchObject({ rev: 2, data: save(2, 5) });
    expect(c.status).toBe('synced');
  });

  it('never overwrites a newer server save: the one with more progress wins, the other is backed up', async () => {
    const srv = fakeServer();
    const a = device(srv);
    a.setLocal(save(3, 10));
    const ca = a.mk();
    await ca.boot();
    // a second device on the same account (as after a transfer), which plays further
    const b = device(srv);
    b.store.set(STATE_KEY, a.store.get(STATE_KEY)!);
    b.setLocal(save(3, 10));
    const cb = b.mk();
    await cb.boot();
    b.setLocal(save(9, 50)); cb.markDirty(); await cb.flush();
    expect([...srv.accounts.values()][0].rev).toBe(2);

    // device A, behind, makes a small change and tries to upload on top of rev 1
    ca.gameRunning = true;
    a.setLocal(save(3, 11)); ca.markDirty(); await ca.flush();
    expect(srv.accounts.get('a1')!.data).toEqual(save(9, 50)); // server copy kept
    expect(a.reloads()).toBe(1); // A reloads to pick it up
    const pending = JSON.parse(a.store.get(PENDING_KEY)!);
    expect(pending.data).toEqual(save(9, 50));
    const backups = JSON.parse(a.store.get(BACKUP_KEY)!);
    expect(JSON.parse(backups[0].data)).toEqual(save(3, 11)); // A's own progress is not lost
    // after the reload the pending copy becomes the local save
    const ca2 = a.mk();
    await ca2.boot();
    expect(a.local()).toEqual(save(9, 50));
    expect(a.store.has(PENDING_KEY)).toBe(false);
  });

  it('when the local copy has more progress it is uploaded over the server copy, which is backed up', async () => {
    const srv = fakeServer();
    const a = device(srv);
    a.setLocal(save(2, 5));
    await a.mk().boot();
    srv.accounts.get('a1')!.rev = 5; // someone else wrote a weaker save
    srv.accounts.get('a1')!.data = save(1, 2);
    a.setLocal(save(4, 9));
    const c = a.mk();
    c.markDirty();
    await c.boot();
    expect(srv.accounts.get('a1')).toMatchObject({ rev: 6, data: save(4, 9) });
    const backups = JSON.parse(a.store.get(BACKUP_KEY)!);
    expect(JSON.parse(backups[0].data)).toEqual(save(1, 2));
  });

  it('a device with no local changes simply takes the newer server copy at boot', async () => {
    const srv = fakeServer();
    const a = device(srv);
    a.setLocal(save(2, 5));
    await a.mk().boot();
    srv.accounts.get('a1')!.rev = 2;
    srv.accounts.get('a1')!.data = save(2, 6);
    const c = a.mk();
    await c.boot();
    expect(a.local()).toEqual(save(2, 6));
    expect(c.rev).toBe(2);
    expect(a.reloads()).toBe(0);
  });

  it('offline: keeps playing locally, reports offline, uploads when back', async () => {
    const srv = fakeServer();
    const d = device(srv);
    d.setLocal(save(1, 1));
    srv.setDown(true);
    const c = d.mk();
    await c.boot();
    expect(c.status).toBe('offline');
    expect(d.local()).toEqual(save(1, 1));
    srv.setDown(false);
    await c.flush();
    expect(c.status).toBe('synced');
    expect([...srv.accounts.values()][0].data).toEqual(save(1, 1));
  });

  it('transfer redeem replaces this device save (after backing it up) via a reload', async () => {
    const srv = fakeServer();
    const old = device(srv);
    old.setLocal(save(8, 30));
    await old.mk().boot();
    const fresh = device(srv);
    fresh.setLocal(save(1, 2));
    const c = fresh.mk();
    await c.boot(); // its own guest account
    // stub the redeem endpoint: hand out device A's account
    const origFetch = srv.fetch;
    const fetch = (async (url: string, init: RequestInit) => {
      if (url.endsWith('/auth/transfer/redeem')) return { ok: true, status: 200, json: async () => ({ accountId: 'a1', token: 't1' }) } as Response;
      return origFetch(url, init);
    }) as typeof globalThis.fetch;
    const c2 = new Cloud('https://api.test/api/v1', { fetch, storage: { getItem: k => fresh.store.get(k) ?? null, setItem: (k, v) => void fresh.store.set(k, v), removeItem: k => void fresh.store.delete(k) }, profileKey: KEY, reload: () => {} });
    c2.gameRunning = true;
    await c2.redeemTransferCode('AAAA-BBBB-CCCC');
    c2.markDirty(); // the old in-memory game saving before the reload must not upload
    await c2.flush();
    expect(srv.accounts.get('a1')!.data).toEqual(save(8, 30));
    await fresh.mk().boot();
    expect(fresh.local()).toEqual(save(8, 30));
    const backups = JSON.parse(fresh.store.get(BACKUP_KEY)!);
    expect(backups.some((b: { data: string }) => JSON.parse(b.data).uid === 2)).toBe(true);
  });
});

describe('version skew in cloud save sync', () => {
  it('a client_outdated answer stops syncing and asks for a reload (the local save is kept)', async () => {
    const store = new Map<string, string>();
    const storage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) };
    store.set(KEY, JSON.stringify(save(3, 1)));
    const seen: string[] = [];
    const fetch = (async (url: string, init: RequestInit = {}) => {
      const path = url.replace('https://api.test/api/v1', '');
      seen.push(`${init.method} ${path} ${(init.headers as Record<string, string>)['x-fk-build'] ?? '-'}`);
      if (path === '/auth/guest') return { ok: true, status: 201, json: async () => ({ accountId: 'a1', token: 't1' }) } as Response;
      return { ok: false, status: 409, json: async () => ({ error: 'client_outdated', build: 'NEW' }) } as Response;
    }) as unknown as typeof globalThis.fetch;
    let outdated = 0;
    const c = new Cloud('https://api.test/api/v1', { fetch, storage, profileKey: KEY, reload: () => {}, debounceMs: 1, build: 'OLD', outdated: () => outdated++ });
    await c.boot();
    expect(outdated).toBe(1);
    expect(c.status).toBe('error');
    expect(seen).toEqual(['POST /auth/guest OLD', 'GET /save OLD']);
    // later local saves are not sent from this page any more
    c.markDirty();
    await c.flush();
    expect(seen).toHaveLength(2);
    expect(JSON.parse(store.get(KEY)!)).toEqual(save(3, 1));
  });

  it('boot reload guard: reloads once by itself, then shows the banner instead of looping', async () => {
    const { reloadForUpdate } = await import('../src/net/update');
    const s = new Map<string, string>();
    const st = { getItem: (k: string) => s.get(k) ?? null, setItem: (k: string, v: string) => void s.set(k, v) };
    let reloads = 0;
    expect(reloadForUpdate(st, () => reloads++, 1_000_000)).toBe(true);
    expect(reloadForUpdate(st, () => reloads++, 1_030_000)).toBe(false);
    expect(reloads).toBe(1);
    expect(reloadForUpdate(st, () => reloads++, 1_100_000)).toBe(true);
    expect(reloads).toBe(2);
  });
});
