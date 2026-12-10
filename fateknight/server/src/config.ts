/**
 * All runtime settings come from environment variables (on the VPS: /etc/fateknight/server.env,
 * root-only, written by deploy/install.sh). Nothing secret has a default in production.
 */
import { resolve } from 'node:path';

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
  /** trust X-Real-IP only when the TCP peer is loopback (Caddy on the same box) */
  trustLocalProxy: boolean;
  logLevel: string;
  /** rate limits (per minute unless noted); tests lower these */
  rate: { global: number; guestPerHour: number; redeemPer15m: number; savePutPerMin: number; cmdPerMin: number; importPerHour: number };
  /** abuse signal: more than this many new accounts from one IP in 24 h is logged */
  accountsPerIpDay: number;
  /** battle worker threads (0 = verify on the main thread; tests, tiny boxes) */
  verifyWorkers: number;
  /** session lifetime in days (sliding: refreshed on use) */
  sessionDays: number;
  transferCodeHours: number;
  version: string;
}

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
    verifyWorkers: num(e.VERIFY_WORKERS, env === 'test' ? 0 : 1),
    sessionDays: num(e.SESSION_DAYS, 400),
    transferCodeHours: num(e.TRANSFER_CODE_HOURS, 24),
    version: e.APP_VERSION || 'dev',
  };
}
