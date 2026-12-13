/**
 * Entry point of the optional online layer. Everything is a no-op unless an API is configured:
 *  - build time: VITE_API_BASE=https://your-domain (the server origin; "/api/v1" is appended), or
 *  - run time: <meta name="fk-api" content="/api/v1">, injected by fateknight/server into index.html.
 * The Cloudflare Pages build has neither, so it makes zero network calls and behaves as before.
 *
 * Two modes once an API is configured:
 *  - stage 1 (cloud.ts): the local save is the game's and is backed up to the server (PUT /save);
 *  - stage 2 (authority.ts): the account has an ONLINE profile that the server owns. Every change is a
 *    server command; the game's profile lives under its own storage key (ONLINE_PROFILE_KEY) and the offline
 *    save is left alone. Without a connection at boot the game falls back to the offline save, which is a
 *    separate profile and is never uploaded into the online account.
 */
import { onProfileSaved, PROFILE_KEY, useProfileKey, type Profile } from '../game/profile';
import { Cloud, STATE_KEY } from './cloud';
import { Authority, type StateReply } from './authority';
import { buildId, isOutdated, reloadForUpdate, showUpdatePrompt } from './update';

let cloud: Cloud | undefined;
let auth: Authority | undefined;
let liveProfile: () => Profile | undefined = () => undefined;
let ui: { notify: (m: string, bad?: boolean) => void; changed: () => void } = { notify: () => {}, changed: () => {} };

/** the online profile's storage key (a cache of the server's view; never read as a source of truth) */
export const ONLINE_PROFILE_KEY = 'fateknight_online_v1';
/** set while this device's account has an online profile: without a connection the game plays offline instead */
export const ONLINE_FLAG_KEY = 'fateknight_online_flag';

/** this tab already tried to start a new player online (never loops on a failing server) */
const AUTO_ONLINE_KEY = 'fateknight_auto_online';

export function apiRoot(): string | undefined {
  const env = import.meta.env?.VITE_API_BASE;
  if (env) return env.replace(/\/+$/, '') + '/api/v1';
  if (typeof document === 'undefined') return undefined;
  const meta = document.querySelector<HTMLMetaElement>('meta[name="fk-api"]')?.content;
  if (!meta) return undefined;
  try { return new URL(meta, location.href).href.replace(/\/+$/, ''); } catch { return undefined; }
}

export const getCloud = () => cloud;
/** the online (server-owned) mode, when this session runs in it */
export const getAuthority = () => auth;
/** the account is online but the server could not be reached at boot: this session plays the offline save */
export let offlineFallback = false;

/** App hands over its live profile and its toast/re-render (online mode patches the profile in place) */
export function bindGame(profile: () => Profile | undefined, notify: (m: string, bad?: boolean) => void, changed: () => void) {
  liveProfile = profile;
  ui = { notify, changed };
}

const token = (): string | undefined => {
  try { return JSON.parse(localStorage.getItem(STATE_KEY) || '{}').token; } catch { return undefined; }
};

/** the page's build id goes with every call that touches game state (version skew, net/update.ts) */
const build = buildId();
const buildHeader = (): Record<string, string> => (build ? { 'x-fk-build': build } : {});

async function get<T>(api: string, path: string, waitMs: number): Promise<{ status: number; body?: T }> {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), waitMs);
  try {
    const r = await fetch(api + path, { headers: { authorization: `Bearer ${token()}`, ...buildHeader() }, signal: ctl.signal, cache: 'no-store', credentials: 'same-origin' });
    return { status: r.status, body: await r.json().catch(() => undefined) };
  } finally { clearTimeout(t); }
}

/** start online mode with a state the server sent */
function goOnline(api: string, s: StateReply) {
  useProfileKey(ONLINE_PROFILE_KEY);
  localStorage.setItem(ONLINE_PROFILE_KEY, JSON.stringify(s.profile));
  localStorage.setItem(ONLINE_FLAG_KEY, '1');
  auth = new Authority(api, {
    fetch: (...a) => fetch(...a), token, profile: () => liveProfile(),
    notify: (m, bad) => ui.notify(m, bad), changed: () => ui.changed(),
    build, outdated: showUpdatePrompt,
  });
  auth.adopt(s);
  const a = auth;
  onProfileSaved(() => { a.guard(); });
}

/**
 * Call before the game reads its save. Resolves quickly: at most `waitMs`, after which the game
 * starts with the local save and syncing carries on in the background.
 */
export async function bootCloud(waitMs = 4000): Promise<void> {
  const api = apiRoot();
  if (!api || cloud || auth) return;
  // stage 2: does this account have an online profile?
  if (token()) {
    try {
      const me = await get<{ online: unknown }>(api, '/me', waitMs);
      if (me.status === 200 && me.body?.online) {
        const s = await get<StateReply>(api, '/state', waitMs);
        if (s.status === 200 && s.body) return goOnline(api, s.body);
        // this page raced a deploy: reload once into the new release (nothing has started yet)
        if (isOutdated(s.status, s.body) && reloadForUpdate()) return new Promise<void>(() => {});
        throw new Error('state');
      }
      if (me.status === 200) localStorage.removeItem(ONLINE_FLAG_KEY);
    } catch {
      if (localStorage.getItem(ONLINE_FLAG_KEY)) { offlineFallback = true; return; } // never sync the offline save into it
    }
  }
  // a brand-new player (no save on this device yet) starts straight in online mode, see below
  const fresh = !localStorage.getItem(PROFILE_KEY);
  const c: Cloud = cloud = new Cloud(api, {
    fetch: (...a) => fetch(...a), storage: localStorage, profileKey: PROFILE_KEY, reload: () => location.reload(),
    // at boot (nothing started yet) reload once by itself; once the game runs, ask with the banner
    build, outdated: () => { if (c.gameRunning || !reloadForUpdate()) showUpdatePrompt(); },
  });
  onProfileSaved(() => c.markDirty());
  const hidden = () => { if (document.visibilityState === 'hidden') void c.flush(); };
  document.addEventListener('visibilitychange', hidden);
  addEventListener('pagehide', () => void c.flush());
  addEventListener('online', () => void c.flush());
  await Promise.race([c.boot(), new Promise(r => setTimeout(r, waitMs))]);
  // New player: no local save, and the account the server just gave (or already had) holds no save either. Start a
  // server-owned profile at once, so the market, mail, ภาคี and the arena work without the player moving up by hand.
  // Tried once per tab; on any failure the game carries on with a local save as before.
  if (fresh && !localStorage.getItem(PROFILE_KEY) && c.status === 'synced' && !sessionStorage.getItem(AUTO_ONLINE_KEY)) {
    sessionStorage.setItem(AUTO_ONLINE_KEY, '1');
    if (!(await goOnlineFrom('new'))) return new Promise<void>(() => {}); // the page reloads into online mode
  }
  c.gameRunning = true; // a slow boot that finishes later must not swap the save under the running game
}

/**
 * Turn this account online, once: either move the offline save up (the server checks it and keeps a ledger
 * entry 'import'), or start a fresh online profile. The page reloads into online mode on success.
 * Returns an error message (Thai) on failure.
 */
export async function goOnlineFrom(kind: 'import' | 'new'): Promise<string | undefined> {
  const c = cloud;
  if (!c) return 'ไม่ได้เชื่อมต่อเซิร์ฟเวอร์';
  let body: unknown = {};
  if (kind === 'import') {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return 'ไม่มีเซฟในเครื่องนี้';
    const data = JSON.parse(raw);
    body = { schema: data.v ?? 1, data };
  }
  try {
    await c.flush(); // the stage-1 copy on the server matches what is moved (it stays there as the account's last backup)
    await c.call('POST', kind === 'import' ? '/state/import' : '/state/new', body);
  } catch (e) {
    const b = (e as { body?: { message?: string; details?: string[] } }).body;
    if (b?.message) return b.message + ((b.details?.length ?? 0) > 1 ? ` (และอีก ${b.details!.length - 1} ข้อ)` : '');
    return 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ (ออฟไลน์?)';
  }
  localStorage.setItem(ONLINE_FLAG_KEY, '1');
  c.freezeAndReload();
  return undefined;
}
