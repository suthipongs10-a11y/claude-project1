/**
 * Entry point of the optional online layer. Everything is a no-op unless an API is configured:
 *  - build time: VITE_API_BASE=https://your-domain (the server origin; "/api/v1" is appended), or
 *  - run time: <meta name="fk-api" content="/api/v1">, injected by fateknight/server into index.html.
 * The Cloudflare Pages build has neither, so it makes zero network calls and behaves as before.
 */
import { onProfileSaved, PROFILE_KEY } from '../game/profile';
import { Cloud } from './cloud';

let cloud: Cloud | undefined;

export function apiRoot(): string | undefined {
  const env = import.meta.env?.VITE_API_BASE;
  if (env) return env.replace(/\/+$/, '') + '/api/v1';
  if (typeof document === 'undefined') return undefined;
  const meta = document.querySelector<HTMLMetaElement>('meta[name="fk-api"]')?.content;
  if (!meta) return undefined;
  try { return new URL(meta, location.href).href.replace(/\/+$/, ''); } catch { return undefined; }
}

export const getCloud = () => cloud;

/**
 * Call before the game reads its save. Resolves quickly: at most `waitMs`, after which the game
 * starts with the local save and syncing carries on in the background.
 */
export async function bootCloud(waitMs = 4000): Promise<void> {
  const api = apiRoot();
  if (!api || cloud) return;
  cloud = new Cloud(api, { fetch: (...a) => fetch(...a), storage: localStorage, profileKey: PROFILE_KEY, reload: () => location.reload() });
  const c = cloud;
  onProfileSaved(() => c.markDirty());
  const hidden = () => { if (document.visibilityState === 'hidden') void c.flush(); };
  document.addEventListener('visibilitychange', hidden);
  addEventListener('pagehide', () => void c.flush());
  addEventListener('online', () => void c.flush());
  await Promise.race([c.boot(), new Promise(r => setTimeout(r, waitMs))]);
  c.gameRunning = true; // a slow boot that finishes later must not swap the save under the running game
}
