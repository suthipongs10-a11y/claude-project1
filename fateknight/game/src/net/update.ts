/**
 * "A new version is out" (version skew during a deploy, server/src/static.ts + app.ts).
 *
 * The online server puts <meta name="fk-build"> into index.html; the client sends it back as X-FK-Build on
 * the calls that touch game state. When the server runs another release it answers 409 client_outdated, and
 * instead of a failed command (or a battle result the new rules disagree with) the player gets one tap-to-reload
 * banner. The Cloudflare Pages build has no such tag: it never sends the header and never sees this.
 */
export const UPDATE_TH = 'มีเวอร์ชันใหม่ — แตะเพื่อโหลดใหม่';

/** the build id of the page that is running (undefined outside the online server's index.html) */
export function buildId(): string | undefined {
  if (typeof document === 'undefined') return undefined;
  return document.querySelector<HTMLMetaElement>('meta[name="fk-build"]')?.content || undefined;
}

/** did the server say this page is from another release? */
export const isOutdated = (status: number, body: unknown) =>
  status === 409 && !!body && typeof body === 'object' && (body as { error?: unknown }).error === 'client_outdated';

let shown = false;
/** one banner at the top of the page; tapping it reloads (the server keeps all progress) */
export function showUpdatePrompt(): void {
  if (shown || typeof document === 'undefined' || !document.body) return;
  shown = true;
  const b = document.createElement('button');
  b.className = 'net-update';
  b.type = 'button';
  b.textContent = UPDATE_TH;
  b.addEventListener('click', () => location.reload());
  document.body.append(b);
}

/**
 * At boot, before the game has started, a mismatch can only mean the page raced a deploy: reload once
 * by itself. Returns false when it already did that a moment ago (then the banner is shown instead).
 */
export function reloadForUpdate(storage: Pick<Storage, 'getItem' | 'setItem'> = sessionStorage, reload = () => location.reload(), now = Date.now()): boolean {
  const KEY = 'fateknight_update_reload';
  const last = Number(storage.getItem(KEY) || 0);
  if (now - last < 60_000) { showUpdatePrompt(); return false; }
  storage.setItem(KEY, String(now));
  reload();
  return true;
}
