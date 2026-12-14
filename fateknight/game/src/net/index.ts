/**
 * Entry point of the optional online layer. Everything is a no-op unless an API is configured:
 *  - build time: VITE_API_BASE=https://your-domain (the server origin; "/api/v1" is appended), or
 *  - run time: <meta name="fk-api" content="/api/v1">, injected by fateknight/server into index.html.
 * A build with neither (the Cloudflare Pages build, the basis of a later Steam version) makes zero network calls
 * and plays the local save exactly as before.
 *
 * When an API IS configured the game is online-only (closed beta): it only ever runs on a profile the server owns
 * (authority.ts, docs/SERVER_STAGE2_TH.md). There is no local play and no offline fallback:
 *  - the server cannot be reached, or the session is invalid: a blocking notice with a retry button (gate.ts);
 *  - the account has an online profile: it is loaded and played;
 *  - no online profile and no local save on this device: a new online profile is started at once;
 *  - no online profile but a local save on this device: a blocking choice (start fresh, or move the save up when
 *    the server accepts imports). The local save stays on the device, untouched, either way.
 * The stage-1 whole-save sync (cloud.ts, PUT /save) is not used by the game any more.
 */
import { onProfileSaved, PROFILE_KEY, useProfileKey, type Profile } from '../game/profile';
import { STATE_KEY, type Cloud } from './cloud';
import { Authority, type StateReply } from './authority';
import { gateBlock, gateChoose, gateClose, gateConnecting, linkStrip, type BlockKind } from './gate';
import { buildId, isOutdated, reloadForUpdate, showUpdatePrompt } from './update';

let auth: Authority | undefined;
let liveProfile: () => Profile | undefined = () => undefined;
let ui: { notify: (m: string, bad?: boolean) => void; changed: () => void } = { notify: () => {}, changed: () => {} };

/** the online profile's storage key (a cache of the server's view, rewritten from the server at every boot; never a source of truth) */
export const ONLINE_PROFILE_KEY = 'fateknight_online_v1';

export function apiRoot(): string | undefined {
  const env = import.meta.env?.VITE_API_BASE;
  if (env) return env.replace(/\/+$/, '') + '/api/v1';
  if (typeof document === 'undefined') return undefined;
  const meta = document.querySelector<HTMLMetaElement>('meta[name="fk-api"]')?.content;
  if (!meta) return undefined;
  try { return new URL(meta, location.href).href.replace(/\/+$/, ''); } catch { return undefined; }
}

/** the stage-1 cloud save sync (cloud.ts): never created by the game any more, kept for the server's stage-1 mode and its tests */
export const getCloud = (): Cloud | undefined => undefined;
/** the online (server-owned) mode, when this session runs in it */
export const getAuthority = () => auth;

/** App hands over its live profile and its toast/re-render (online mode patches the profile in place) */
export function bindGame(profile: () => Profile | undefined, notify: (m: string, bad?: boolean) => void, changed: () => void) {
  liveProfile = profile;
  ui = { notify, changed };
}

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
const tokenOf = (s: Store): string | undefined => {
  try { return JSON.parse(s.getItem(STATE_KEY) || '{}').token; } catch { return undefined; }
};

// ------------------------------------------------------------------ the boot decision (pure given its deps: tests drive it)
export interface BootDeps {
  api: string;
  fetch: typeof fetch;
  storage: Store;
  /** longest wait for one request */
  waitMs: number;
  build?: string;
}

/** what the page does next */
export type BootOutcome =
  | { kind: 'online'; state: StateReply }
  /** this device holds a local save and the account has no online profile: ask the player */
  | { kind: 'choose'; canImport: boolean }
  | { kind: 'blocked'; why: BlockKind }
  /** another release is live: reload (nothing has started yet) */
  | { kind: 'outdated' };

class Unreachable extends Error {}

async function req<T>(d: BootDeps, method: string, path: string, body?: unknown, authed = true): Promise<{ status: number; body?: T }> {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), d.waitMs);
  try {
    const h: Record<string, string> = {};
    const tok = tokenOf(d.storage);
    if (authed && tok) h.authorization = `Bearer ${tok}`;
    if (d.build) h['x-fk-build'] = d.build;
    if (body !== undefined) h['content-type'] = 'application/json';
    let r: Response;
    try {
      r = await d.fetch(d.api + path, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body), signal: ctl.signal, cache: 'no-store', credentials: 'same-origin' });
    } catch { throw new Unreachable(); }
    return { status: r.status, body: (await r.json().catch(() => undefined)) as T | undefined };
  } finally { clearTimeout(t); }
}

/** a guest account for a device that has none (the token lives where cloud.ts and the account window keep it) */
async function ensureAccount(d: BootDeps): Promise<boolean> {
  if (tokenOf(d.storage)) return true;
  const g = await req<{ accountId: string; token: string }>(d, 'POST', '/auth/guest', undefined, false);
  if (g.status !== 201 || !g.body?.token) return false;
  d.storage.setItem(STATE_KEY, JSON.stringify({ token: g.body.token, accountId: g.body.accountId, rev: 0, dirty: false }));
  return true;
}

/** Decide how this page starts. Never returns a way to play without a server-owned profile. */
export async function decideBoot(d: BootDeps): Promise<BootOutcome> {
  try {
    if (!(await ensureAccount(d))) return { kind: 'blocked', why: 'server' };
    const me = await req<{ online: unknown; mode?: { allowImport?: boolean } }>(d, 'GET', '/me');
    if (isOutdated(me.status, me.body)) return { kind: 'outdated' };
    if (me.status === 401) return { kind: 'blocked', why: 'session' };
    if (me.status !== 200 || !me.body) return { kind: 'blocked', why: 'server' };
    const state = async (): Promise<BootOutcome> => {
      const s = await req<StateReply>(d, 'GET', '/state');
      if (s.status === 200 && s.body) return { kind: 'online', state: s.body };
      if (isOutdated(s.status, s.body)) return { kind: 'outdated' };
      return { kind: 'blocked', why: s.status === 401 ? 'session' : 'server' };
    };
    if (me.body.online) return await state();
    // no online profile yet
    if (!d.storage.getItem(PROFILE_KEY)) return await startNew(d);
    // `allowImport` comes from the server's own answer; an older server that does not say is treated as "no"
    return { kind: 'choose', canImport: me.body.mode?.allowImport === true };
  } catch (e) {
    if (e instanceof Unreachable) return { kind: 'blocked', why: 'offline' };
    return { kind: 'blocked', why: 'server' };
  }
}

/** start a fresh online profile on the account (a new device, or the player's choice) */
export async function startNew(d: BootDeps): Promise<BootOutcome> {
  try {
    const r = await req<StateReply>(d, 'POST', '/state/new', {});
    if (r.status === 201 && r.body) return { kind: 'online', state: r.body };
    if (isOutdated(r.status, r.body)) return { kind: 'outdated' };
    if (r.status === 409) { // another tab got there first: play that profile
      const s = await req<StateReply>(d, 'GET', '/state');
      if (s.status === 200 && s.body) return { kind: 'online', state: s.body };
    }
    return { kind: 'blocked', why: r.status === 401 ? 'session' : 'server' };
  } catch (e) { return { kind: 'blocked', why: e instanceof Unreachable ? 'offline' : 'server' }; }
}

/** move this device's local save up (the server checks it); an error message (Thai) when it was refused. The local save is never changed. */
export async function startImport(d: BootDeps): Promise<{ out?: BootOutcome; error?: string }> {
  const raw = d.storage.getItem(PROFILE_KEY);
  let data: { v?: number } | undefined;
  try { data = raw ? JSON.parse(raw) : undefined; } catch { data = undefined; }
  if (!data || typeof data !== 'object') return { error: 'อ่านเซฟในเครื่องนี้ไม่ได้' };
  try {
    const r = await req<StateReply & { message?: string; details?: string[] }>(d, 'POST', '/state/import', { schema: data.v ?? 1, data });
    if (r.status === 201 && r.body) return { out: { kind: 'online', state: r.body } };
    if (isOutdated(r.status, r.body)) return { out: { kind: 'outdated' } };
    const b = r.body;
    if (b?.message) return { error: b.message + ((b.details?.length ?? 0) > 1 ? ` (และอีก ${b.details!.length - 1} ข้อ)` : '') };
    return { error: 'ย้ายเซฟไม่สำเร็จ ลองใหม่อีกครั้ง' };
  } catch { return { error: 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ ลองใหม่อีกครั้ง' }; }
}

// ------------------------------------------------------------------ the page side
/** start online mode with a state the server sent */
function goOnline(api: string, s: StateReply) {
  useProfileKey(ONLINE_PROFILE_KEY);
  localStorage.setItem(ONLINE_PROFILE_KEY, JSON.stringify(s.profile));
  const a = auth = new Authority(api, {
    fetch: (...x) => fetch(...x), token: () => tokenOf(localStorage), profile: () => liveProfile(),
    notify: (m, bad) => ui.notify(m, bad), changed: () => ui.changed(),
    build, outdated: showUpdatePrompt,
    // the session is gone: nothing can be sent any more, so the page blocks (a reload asks the server again)
    expired: () => gateBlock('session', { retry: () => location.reload(), reset: forgetSession }),
  });
  a.adopt(s);
  onProfileSaved(() => { a.guard(); });
  // "ขาดการเชื่อมต่อ": shown while the server cannot be reached; the Authority asks again by itself and puts the server's profile back
  a.onStatus(() => linkStrip(a.linkLost, () => void a.resync()));
  // an idle page notices a lost link too (one tiny request now and then), and a returning network is tried at once
  setInterval(() => { if (document.visibilityState !== 'hidden') void a.probe(); }, 20_000);
  addEventListener('online', () => { if (a.linkLost) void a.resync(); });
}

/** forget this device's session token (never the local save): the next load starts a new guest account */
function forgetSession() {
  try { localStorage.removeItem(STATE_KEY); } catch { /* private mode */ }
  location.reload();
}

/** the page's build id goes with every call that touches game state (version skew, net/update.ts) */
const build = buildId();

const never = () => new Promise<void>(() => {});

/**
 * Call before the game reads its save. Resolves only when the game may start on a server-owned profile;
 * in every other case it stays pending behind a blocking screen (the game never starts).
 */
export async function bootCloud(waitMs = 8000): Promise<void> {
  const api = apiRoot();
  if (!api || auth) return;
  const deps: BootDeps = { api, fetch: (...x) => fetch(...x), storage: localStorage, waitMs, build };
  gateConnecting(true);
  const out = await decideBoot(deps);
  gateConnecting(false);
  return act(api, deps, out);
}

function act(api: string, deps: BootDeps, out: BootOutcome): Promise<void> {
  switch (out.kind) {
    case 'online':
      gateClose();
      goOnline(api, out.state);
      return Promise.resolve();
    case 'outdated':
      // this page raced a deploy: reload once into the new release (nothing has started yet), else the banner
      if (!reloadForUpdate()) showUpdatePrompt();
      return never();
    case 'blocked':
      gateBlock(out.why, { retry: () => location.reload(), reset: forgetSession });
      return never();
    case 'choose':
      return new Promise<void>(done => {
        const finish = (o: BootOutcome | undefined): string | undefined => {
          if (!o) return undefined;
          if (o.kind === 'online') { gateClose(); goOnline(api, o.state); done(); return undefined; }
          if (o.kind === 'outdated') { void act(api, deps, o); return undefined; }
          return 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ ลองใหม่อีกครั้ง';
        };
        gateChoose({
          canImport: out.canImport,
          onNew: async () => finish(await startNew(deps)),
          onImport: async () => { const r = await startImport(deps); return r.error ?? finish(r.out); },
        });
      });
  }
}
