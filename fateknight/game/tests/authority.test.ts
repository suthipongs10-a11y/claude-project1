import { describe, expect, it } from 'vitest';
import { Authority, NET_TH, patchInPlace, type StateReply } from '../src/net/authority';
import { newProfile, type Profile } from '../src/game/profile';

/** a scripted stand-in for POST /cmd and GET /state */
function harness(answers: ((body: { cmd: string; baseRev: number }, key: string) => { status: number; body?: unknown } | 'down')[], state?: () => StateReply) {
  const calls: { path: string; key?: string; body?: { cmd: string; baseRev: number } }[] = [];
  const notes: string[] = [];
  let changed = 0;
  const fetch = (async (url: string, init: RequestInit = {}) => {
    const path = url.replace('https://api.test/api/v1', '');
    const key = (init.headers as Record<string, string>)['idempotency-key'];
    const body = init.body ? JSON.parse(String(init.body)) : undefined;
    calls.push({ path, key, body });
    if (path === '/state') { const s = state!(); return { ok: true, status: 200, json: async () => s } as Response; }
    const next = answers.shift()!;
    const a = next(body, key);
    if (a === 'down') throw new TypeError('network down');
    return { ok: a.status < 400, status: a.status, json: async () => a.body } as Response;
  }) as typeof globalThis.fetch;
  let p: Profile | undefined;
  const auth = new Authority('https://api.test/api/v1', {
    fetch, token: () => 't', profile: () => p, notify: m => notes.push(m), changed: () => changed++, retryMs: [0, 0], recoverMs: 3_600_000, newKey: () => 'key-' + calls.length,
  });
  return { auth, calls, notes, get changed() { return changed; }, setProfile: (x: Profile) => { p = x; } };
}

const fresh = () => { const p = newProfile(); p.seed = 'pub-alias'; return p; };

describe('patchInPlace', () => {
  it('keeps the identity of surviving objects and id-keyed array elements', () => {
    const p = fresh();
    const k0 = p.roster[0];
    const res = p.res;
    const next = structuredClone(p);
    next.res.gold = 12345;
    next.roster.reverse();
    next.roster[next.roster.length - 1].level = 9;
    (next as unknown as { extra: number }).extra = 1;
    delete (next as Partial<Profile>).caches;
    patchInPlace(p, next);
    expect(p).toEqual(next);
    expect(p.res).toBe(res);
    expect(p.roster.find(k => k.uuid === k0.uuid)).toBe(k0);
    expect(k0.level).toBe(9);
  });
});

describe('Authority', () => {
  const start = (h: ReturnType<typeof harness>, p: Profile, rev = 3) => { h.setProfile(p); h.auth.adopt({ rev, serverTime: 0, profile: structuredClone(p) }); };

  it('a refused command tells the player why and never reaches the screen callback', async () => {
    // retreat answers a string; the refusal is an object. Handing it to the callback crashed the toast on the live site.
    const h = harness([b => ({ status: 200, body: { ok: false, rev: b.baseRev, ret: { ok: false, msg: 'มีเหตุการณ์ค้างอยู่' }, msg: 'มีเหตุการณ์ค้างอยู่', refused: true } })]);
    start(h, fresh());
    expect(await h.auth.run('retreat', { useSeal: false })).toBeUndefined();
    expect(h.notes).toEqual(['มีเหตุการณ์ค้างอยู่']);
    expect(h.auth.rev).toBe(3);
    expect(h.auth.status).toBe('online');
  });

  it('applies the server delta in place and tracks the revision', async () => {
    const h = harness([b => ({ status: 200, body: { ok: true, rev: b.baseRev + 1, ret: { ok: true, msg: 'ok' }, delta: { set: { res: { ...fresh().res, gold: 1 } }, del: [] } } })]);
    const p = fresh();
    const res = p.res;
    start(h, p);
    const r = await h.auth.run('enhance', { itemId: 'x' });
    expect(r?.ok).toBe(true);
    expect(h.auth.rev).toBe(4);
    expect(p.res).toBe(res);
    expect(p.res.gold).toBe(1);
    expect(h.calls[0].body).toEqual({ cmd: 'enhance', args: { itemId: 'x' }, baseRev: 3 });
    expect(h.auth.guard()).toBe('ok');
  });

  it('a lost answer is retried with the SAME idempotency key; offline in the end is reported', async () => {
    const h = harness([() => 'down', b => ({ status: 200, body: { ok: true, rev: b.baseRev + 1, ret: null } })]);
    start(h, fresh());
    await h.auth.run('summon', { n: 1 });
    expect(h.calls.map(c => c.key)).toEqual(['key-0', 'key-0']);
    const h2 = harness([() => 'down', () => 'down', () => 'down']);
    start(h2, fresh());
    expect(await h2.auth.run('summon', { n: 1 })).toBeUndefined();
    expect(h2.notes).toEqual([NET_TH.offline]);
    expect(h2.auth.status).toBe('offline');
  });

  it('out of sync -> the server copy is fetched and put under the UI', async () => {
    const server = fresh();
    server.res.gold = 777;
    const h = harness([() => ({ status: 409, body: { error: 'out_of_sync' } })], () => ({ rev: 9, serverTime: 1, profile: structuredClone(server) }));
    const p = fresh();
    start(h, p);
    expect(await h.auth.run('summon', { n: 1 })).toBeUndefined();
    expect(h.notes).toEqual([NET_TH.outOfSync]);
    expect(p.res.gold).toBe(777);
    expect(h.auth.rev).toBe(9);
    expect(h.changed).toBe(1);
  });

  it('a change made locally (not through a command) is reverted on save; a mid-fight battle state is left alone', () => {
    const h = harness([]);
    const p = fresh();
    start(h, p);
    p.res.gold += 99999; // e.g. a tester link or a screen that is not online yet
    p.quests = { ...(p.quests ?? {}), team: ['a', null, null, null, null] } as never; // a local choice: kept
    expect(h.auth.guard()).toBe('reverted');
    expect(p.res.gold).toBe(fresh().res.gold);
    expect(h.notes.length).toBe(1);
    expect(h.notes[0].startsWith(NET_TH.notOnline)).toBe(true);
  });

  it('the same data with its keys in another order is not a local change', () => {
    const h = harness([]);
    const p = fresh();
    start(h, p);
    const res = p.res as unknown as Record<string, number>;
    const keys = Object.keys(res).reverse();
    const copy = { ...res };
    for (const k of Object.keys(res)) delete res[k];
    for (const k of keys) res[k] = copy[k];
    expect(h.auth.guard()).toBe('ok');
    expect(h.notes).toEqual([]);
  });

  it('a change made behind the server while a command is out is reverted when the command completes', async () => {
    const p = fresh();
    const h = harness([b => { p.res.gold += 5; return { status: 200, body: { ok: true, rev: b.baseRev + 1, ret: null } }; }]);
    start(h, p);
    const gold = p.res.gold;
    await h.auth.run('summon', { n: 1 });
    await new Promise(r => setTimeout(r, 0));
    expect(p.res.gold).toBe(gold);
    expect(h.notes.length).toBe(1);
    expect(h.notes[0].startsWith(NET_TH.notOnline)).toBe(true);
  });

  it('one command at a time', async () => {
    let release!: () => void;
    const gate = new Promise<void>(r => { release = r; });
    const h = harness([]);
    start(h, fresh());
    (h.auth as unknown as { call: () => Promise<unknown> }).call = async () => { await gate; return { ok: true, rev: 4, ret: null }; };
    const a = h.auth.run('summon', { n: 1 });
    expect(await h.auth.run('summon', { n: 1 })).toBeUndefined();
    expect(h.notes).toEqual([NET_TH.wait]);
    release();
    expect((await a)?.ok).toBe(true);
  });

  it('a different command waits its turn instead of being dropped; both are answered, in order', async () => {
    let release!: () => void;
    const gate = new Promise<void>(r => { release = r; });
    const h = harness([]);
    start(h, fresh());
    const sent: string[] = [];
    let live = 0, most = 0;
    (h.auth as unknown as { call: (m: string, u: string, b: { cmd: string }) => Promise<unknown> }).call = async (_m, _u, b) => {
      sent.push(b.cmd); live++; most = Math.max(most, live);
      await gate; live--;
      return { ok: true, rev: 4, ret: b.cmd };
    };
    const a = h.auth.run('arenaHome'), b = h.auth.run('isoHome'), c = h.auth.run('isoHome');
    expect(await c).toBeUndefined(); // the same command again is a double press
    release();
    expect((await a)?.ret).toBe('arenaHome');
    expect((await b)?.ret).toBe('isoHome');
    expect(sent).toEqual(['arenaHome', 'isoHome']);
    expect(most).toBe(1);
    expect((await h.auth.run('isoHome'))?.ret).toBe('isoHome'); // free again afterwards
  });
});

describe('version skew (a new release went live while this page was open)', () => {
  it('sends the page build id; a client_outdated answer asks for a reload: no retry, no resync, no error toast', async () => {
    const calls: { path: string; headers: Record<string, string> }[] = [];
    const notes: string[] = [];
    let outdated = 0;
    const fetch = (async (url: string, init: RequestInit = {}) => {
      calls.push({ path: url.replace('https://api.test/api/v1', ''), headers: init.headers as Record<string, string> });
      return { ok: false, status: 409, json: async () => ({ error: 'client_outdated', message: 'มีเวอร์ชันใหม่ — แตะเพื่อโหลดใหม่', build: 'NEW' }) } as Response;
    }) as typeof globalThis.fetch;
    const p = fresh();
    const auth = new Authority('https://api.test/api/v1', {
      fetch, token: () => 't', profile: () => p, notify: m => notes.push(m), changed: () => {}, retryMs: [0, 0], build: 'OLD', outdated: () => outdated++,
    });
    auth.adopt({ rev: 3, serverTime: 0, profile: structuredClone(p) });
    expect(await auth.run('battleFinish', { claim: { result: 'win' } })).toBeUndefined();
    expect(calls).toHaveLength(1);
    expect(calls[0].path).toBe('/cmd');
    expect(calls[0].headers['x-fk-build']).toBe('OLD');
    expect(outdated).toBe(1);
    expect(notes).toEqual([]);
    expect(auth.status).toBe('error');
    expect(await auth.resync()).toBe(false);
    expect(outdated).toBe(2);
  });

  it('no build id (Cloudflare Pages build / API-only): no header', async () => {
    let headers: Record<string, string> = {};
    const fetch = (async (_url: string, init: RequestInit = {}) => { headers = init.headers as Record<string, string>; return { ok: true, status: 200, json: async () => ({ ok: true, rev: 4, ret: null }) } as Response; }) as typeof globalThis.fetch;
    const p = fresh();
    const auth = new Authority('https://api.test/api/v1', { fetch, token: () => 't', profile: () => p, notify: () => {}, changed: () => {} });
    auth.adopt({ rev: 3, serverTime: 0, profile: structuredClone(p) });
    await auth.run('summon', { n: 1 });
    expect('x-fk-build' in headers).toBe(false);
  });
});

describe('link lost and recovery (online-only: the visible "ขาดการเชื่อมต่อ" state)', () => {
  /** a server that can be switched off; answers GET /state with the given profile, GET /health with ok */
  function link(server: Profile) {
    let up = true, status = 200;
    const seen: string[] = [];
    const fetch = (async (url: string, init: RequestInit = {}) => {
      const path = url.replace('https://api.test/api/v1', '');
      seen.push(`${init.method} ${path}`);
      if (!up) throw new TypeError('network down');
      const body = path === '/state' ? { rev: 9, serverTime: 1, profile: structuredClone(server) } : path === '/health' ? { ok: true } : {};
      return { ok: status < 400, status, json: async () => body } as Response;
    }) as typeof globalThis.fetch;
    const p = fresh();
    let expired = 0, changed = 0;
    const auth = new Authority('https://api.test/api/v1', {
      fetch, token: () => 't', profile: () => p, notify: () => {}, changed: () => changed++, retryMs: [], recoverMs: 5, expired: () => expired++,
    });
    auth.adopt({ rev: 3, serverTime: 0, profile: structuredClone(p) });
    return { auth, p, seen, setUp: (v: boolean) => { up = v; }, setStatus: (v: number) => { status = v; }, get expired() { return expired; }, get changed() { return changed; } };
  }
  const until = async (f: () => boolean) => { for (let i = 0; i < 200 && !f(); i++) await new Promise(r => setTimeout(r, 5)); expect(f()).toBe(true); };

  it('a failed probe marks the link lost; when the server answers again the state is fetched and the status is online', async () => {
    const server = fresh();
    server.res.gold = 4242;
    const l = link(server);
    const states: string[] = [];
    l.auth.onStatus(s => states.push(s));
    l.setUp(false);
    await l.auth.probe();
    expect(l.auth.status).toBe('offline');
    expect(l.auth.linkLost).toBe(true);
    l.setUp(true);
    await until(() => l.auth.status === 'online');
    expect(l.auth.linkLost).toBe(false);
    expect(l.p.res.gold).toBe(4242); // the server's profile is back under the UI
    expect(l.auth.rev).toBe(9);
    expect(states).toEqual(['offline', 'online']);
    l.auth.stop();
  });

  it('keeps asking while the server stays away, and a probe on a healthy link changes nothing', async () => {
    const l = link(fresh());
    await l.auth.probe();
    expect(l.auth.status).toBe('online');
    l.setUp(false);
    await l.auth.probe();
    const before = l.seen.length;
    await until(() => l.seen.length >= before + 2); // at least two failed resync tries
    expect(l.auth.status).toBe('offline');
    l.auth.stop();
  });

  it('an invalid session stops the retries and tells the page (the page blocks)', async () => {
    const l = link(fresh());
    l.setStatus(401);
    expect(await l.auth.resync()).toBe(false);
    expect(l.expired).toBe(1);
    const n = l.seen.length;
    await new Promise(r => setTimeout(r, 40));
    expect(l.seen.length).toBe(n); // no automatic retry
    expect(l.auth.linkLost).toBe(false);
  });
});
