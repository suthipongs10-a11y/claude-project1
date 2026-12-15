/**
 * All runtime settings come from environment variables (on the VPS: /etc/fateknight/server.env,
 * root-only, written by deploy/install.sh). Nothing secret has a default in production.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

export interface Config {
  env: 'production' | 'development' | 'test';
  host: string;
  port: number;
  /** directory holding fateknight.sqlite3 */
  dataDir: string;
  /** built game (game/dist, precompressed by scripts/prepare-public.mjs); empty = API only */
  publicDir: string;
  /** exact origins allowed to call the API cross-origin (e.g. a separately hosted client) */
  allowedOrigins: string[];
  /** HMAC key for transfer codes (and anything else that must not be guessable from a DB copy) */
  secret: string;
  /** Secure flag on the session cookie (off only for plain-http local testing) */
  cookieSecure: boolean;
  /** largest accepted save blob, bytes of JSON */
  saveMaxBytes: number;
  /** trust X-Real-IP only when the TCP peer is loopback (Caddy / nginx on the same box) */
  trustLocalProxy: boolean;
  logLevel: string;
  /** rate limits (per minute unless noted); tests lower these */
  rate: { global: number; guestPerHour: number; redeemPer15m: number; savePutPerMin: number; cmdPerMin: number; importPerHour: number };
  /** abuse signal: more than this many new accounts from one IP in 24 h is logged */
  accountsPerIpDay: number;
  /** accept POST /state/import (a save made on the player's own device). Off in production unless ALLOW_IMPORT is set:
   *  the game is online-only there, and an imported save is the one way to start with things the server never issued */
  allowImport: boolean;
  /** closed-beta mode: the server owns every profile, so the stage-1 whole-save upload (PUT /save) is refused with `online_only`.
   *  Default ON in production, off in development and tests so the stage-1 code and its tests keep working (env ONLINE_ONLY). */
  onlineOnly: boolean;
  /** battle worker threads (0 = verify on the main thread; tests, tiny boxes) */
  verifyWorkers: number;
  /** session lifetime in days (sliding: refreshed on use) */
  sessionDays: number;
  transferCodeHours: number;
  /** release id: APP_VERSION, else the git sha in the release's release.json, else 'dev' */
  version: string;
  /**
   * public dirs of earlier releases: their hashed assets (/assets/name-HASH.js ...) are still served when
   * the live release does not have them, so a browser that loaded the previous index.html keeps working
   * during and after a deploy. undefined = find them next to the live release (releases/<id>/public).
   */
  publicFallbackDirs?: string[];
  /** where the nightly backup job writes (BACKUP_DIR, else <dataDir>/backups); the admin status page shows the newest file's time */
  backupDir: string;
  /** ledger + abuse-signal rows older than this many days are removed by the daily backup job (0 = keep all) */
  ledgerKeepDays: number;
  /** how long a command's answer is kept for replay to a client retrying with the same Idempotency-Key */
  idempotencyKeepHours: number;
  /** Google sign-in: the OAuth client id of the site (public, not a secret). Empty = Google sign-in is off */
  googleClientId: string;
  /** Google emails that become admins when they sign in (lower case). Admins can also be named with the admin CLI */
  adminEmails: string[];
  /** the shop (src/shop.ts) takes orders from every player. Off by default: no payment provider is connected, so only admins
   *  (test orders) can create one. Turn on only together with a real provider adapter */
  shopOpen: boolean;
  /** test seam: where Google's public keys come from */
  googleKeys?: import('./google.js').KeyFetcher;
}

/** release.json written by deploy/shared-host/pack.sh into the release root (one level above server/) */
export interface ReleaseInfo { id?: string; sha?: string; builtAt?: string; simHash?: string; clientBuild?: string }
export function readRelease(file?: string): ReleaseInfo | undefined {
  // nested tarball: release root is one level above server/; flat tarball: it is the working directory
  file ??= [resolve('../release.json'), resolve('./release.json')].find(f => existsSync(f)) ?? resolve('../release.json');
  try { return existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as ReleaseInfo) : undefined; } catch { return undefined; }
}
/** the release id the deploy scripts use (releases/<id>): release.json id, else the commit */
const releaseId = (r: ReleaseInfo | undefined) => r?.id || r?.sha;

const num = (v: string | undefined, d: number) => (v !== undefined && v !== '' && Number.isFinite(Number(v)) ? Number(v) : d);
const bool = (v: string | undefined, d: boolean) => (v === undefined || v === '' ? d : /^(1|true|yes|on)$/i.test(v));

export function loadConfig(e: NodeJS.ProcessEnv = process.env): Config {
  const env = (e.NODE_ENV === 'production' || e.NODE_ENV === 'test' ? e.NODE_ENV : 'development') as Config['env'];
  const secret = e.SERVER_SECRET ?? '';
  if (env === 'production' && secret.length < 32) {
    throw new Error('SERVER_SECRET must be set (>= 32 chars) in production — deploy/install.sh generates one in /etc/fateknight/server.env');
  }
  return {
    env,
    host: e.HOST || '127.0.0.1',
    port: num(e.PORT, 8080),
    dataDir: resolve(e.DATA_DIR || './data'),
    publicDir: e.PUBLIC_DIR === undefined ? resolve('./public') : e.PUBLIC_DIR ? resolve(e.PUBLIC_DIR) : '',
    allowedOrigins: (e.ALLOWED_ORIGINS || '').split(',').map(s => s.trim().replace(/\/$/, '')).filter(Boolean),
    secret: secret || 'dev-only-secret-do-not-use-in-production',
    cookieSecure: bool(e.COOKIE_SECURE, env === 'production'),
    saveMaxBytes: num(e.SAVE_MAX_BYTES, 1_000_000),
    trustLocalProxy: bool(e.TRUST_LOCAL_PROXY, true),
    logLevel: e.LOG_LEVEL || (env === 'test' ? 'silent' : 'info'),
    rate: {
      global: num(e.RATE_GLOBAL_PER_MIN, 300),
      guestPerHour: num(e.RATE_GUEST_PER_HOUR, 20),
      redeemPer15m: num(e.RATE_REDEEM_PER_15MIN, 10),
      savePutPerMin: num(e.RATE_SAVE_PUT_PER_MIN, 30),
      cmdPerMin: num(e.RATE_CMD_PER_MIN, 120),
      importPerHour: num(e.RATE_IMPORT_PER_HOUR, 5),
    },
    accountsPerIpDay: num(e.SIGNAL_ACCOUNTS_PER_IP_DAY, 5),
    allowImport: bool(e.ALLOW_IMPORT, env !== 'production'),
    onlineOnly: bool(e.ONLINE_ONLY, env === 'production'),
    verifyWorkers: num(e.VERIFY_WORKERS, env === 'test' ? 0 : 1),
    sessionDays: num(e.SESSION_DAYS, 400),
    transferCodeHours: num(e.TRANSFER_CODE_HOURS, 24),
    version: e.APP_VERSION || releaseId(readRelease(e.RELEASE_FILE ? resolve(e.RELEASE_FILE) : undefined)) || 'dev',
    publicFallbackDirs: e.PUBLIC_FALLBACK_DIRS === undefined ? undefined : e.PUBLIC_FALLBACK_DIRS.split(':').map(s => s.trim()).filter(Boolean).map(d => resolve(d)),
    backupDir: resolve(e.BACKUP_DIR || join(resolve(e.DATA_DIR || './data'), 'backups')),
    ledgerKeepDays: num(e.LEDGER_KEEP_DAYS, 90),
    idempotencyKeepHours: Math.max(1, num(e.IDEMPOTENCY_KEEP_HOURS, 6)),
    googleClientId: (e.GOOGLE_CLIENT_ID || '').trim(),
    shopOpen: bool(e.SHOP_OPEN, false),
    adminEmails: (e.ADMIN_EMAILS || '').split(',').map(x => x.trim().toLowerCase()).filter(Boolean),
  };
}
