/**
 * Accounts and sessions.
 *
 * Stage 1 has guest accounts only: an account is created silently and the device keeps an opaque
 * session token (HttpOnly cookie for same-origin play, bearer token for a client hosted elsewhere).
 * A one-time transfer code moves the account to another device.
 *
 * Google sign-in (when GOOGLE_CLIENT_ID is set) goes through POST /api/v1/auth/login/google: it attaches Google
 * to the guest account that is playing, or signs in to the account already attached to that Google user.
 * Other login methods (email / LINE): implement a LoginProvider and register it in PROVIDERS.
 */
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import type { Config } from './config.js';
import type { DB } from './db.js';
import { hashIp, hashToken, hashTransferCode, newAccountId, newToken, newTransferCode, normaliseTransferCode } from './tokens.js';
import { signal } from './ledger.js';
import { clientIp } from './net.js';
import { fetchGoogleKeys, verifyGoogleIdToken } from './google.js';
import { A } from './shared.js';

export const COOKIE = 'fk_sid';
const DAY = 86_400_000;

export interface Account { id: string; kind: string; created_at: number; last_seen: number; banned: number; is_admin: number }

declare module 'fastify' {
  interface FastifyRequest { account?: Account; sessionHash?: string; adminUntil?: number; authVia?: 'bearer' | 'cookie' }
}

/** a third-party login method */
export interface LoginProvider {
  id: 'email' | 'google' | 'line' | string;
  /** verify the client's proof (ID token, magic-link code, ...) and return the provider's stable subject */
  verify(body: unknown): Promise<{ subject: string; email?: string; name?: string } | { error: string }>;
}
export const PROVIDERS: Record<string, LoginProvider> = {};

export function createAccount(db: DB, now = Date.now(), ipHash?: string): string {
  const id = newAccountId();
  db.prepare('INSERT INTO accounts (id, kind, created_at, last_seen, ip_hash) VALUES (?, ?, ?, ?, ?)').run(id, 'guest', now, now, ipHash ?? null);
  return id;
}

export function issueSession(db: DB, cfg: Config, accountId: string, now = Date.now()) {
  const token = newToken();
  const expiresAt = now + cfg.sessionDays * DAY;
  db.prepare('INSERT INTO sessions (token_hash, account_id, created_at, last_used, expires_at) VALUES (?, ?, ?, ?, ?)')
    .run(hashToken(token), accountId, now, now, expiresAt);
  return { token, expiresAt };
}

export function findOrCreateByIdentity(db: DB, provider: string, subject: string, now = Date.now()): string {
  const row = db.prepare('SELECT account_id FROM identities WHERE provider = ? AND subject = ?').get(provider, subject) as { account_id: string } | undefined;
  if (row) return row.account_id;
  const id = createAccount(db, now);
  linkIdentity(db, id, provider, subject, now);
  return id;
}
export function linkIdentity(db: DB, accountId: string, provider: string, subject: string, now = Date.now(), who: { email?: string; name?: string } = {}) {
  db.prepare('INSERT INTO identities (provider, subject, account_id, created_at, email, name) VALUES (?, ?, ?, ?, ?, ?)')
    .run(provider, subject, accountId, now, who.email ?? null, who.name ?? null);
  db.prepare("UPDATE accounts SET kind = 'linked' WHERE id = ?").run(accountId);
}

function tokenOf(req: FastifyRequest): { token: string; via: 'bearer' | 'cookie' } | undefined {
  const h = req.headers.authorization;
  if (h && /^Bearer\s+/i.test(h)) return { token: h.replace(/^Bearer\s+/i, '').trim(), via: 'bearer' };
  const c = req.cookies?.[COOKIE];
  return c ? { token: c, via: 'cookie' } : undefined;
}

/** how long one Google confirmation opens the admin panel, and how old its token may be */
export const ADMIN_TTL = 30 * 60_000;
const ADMIN_FRESH = 5 * 60_000;

export function sendSession(reply: FastifyReply, cfg: Config, s: { token: string; expiresAt: number }) {
  reply.setCookie(COOKIE, s.token, {
    httpOnly: true, secure: cfg.cookieSecure, sameSite: 'strict', path: '/api/',
    maxAge: Math.floor((s.expiresAt - Date.now()) / 1000),
  });
}

/** how long after its last ping an account still counts as online */
export const PRESENCE_MS = 150_000;

export function registerAuth(app: FastifyInstance, db: DB, cfg: Config) {
  const qSession = db.prepare(
    'SELECT s.token_hash, s.last_used, s.expires_at, s.admin_until, a.* FROM sessions s JOIN accounts a ON a.id = s.account_id WHERE s.token_hash = ?');
  const qTouch = db.prepare('UPDATE sessions SET last_used = ?, expires_at = ? WHERE token_hash = ?');
  const qSeen = db.prepare('UPDATE accounts SET last_seen = ? WHERE id = ?');
  // one row per account and game day it made an authenticated request (activity_days, the returning-players report):
  // an in-memory guard keeps it to one INSERT OR IGNORE per account per day per process
  const qActive = db.prepare('INSERT OR IGNORE INTO activity_days (account_id, day) VALUES (?, ?)');
  const activeToday = new Set<string>();
  let activeDay = -1;
  const markActive = (id: string, now: number) => {
    const day = A.arenaDay(now);
    if (day !== activeDay) { activeToday.clear(); activeDay = day; }
    if (activeToday.has(id)) return;
    activeToday.add(id);
    qActive.run(id, day);
  };

  /** preHandler for routes that need a signed-in account */
  const requireAccount = async (req: FastifyRequest, reply: FastifyReply) => {
    const t = tokenOf(req);
    if (!t || t.token.length > 200) return reply.code(401).send({ error: 'unauthorized', message: 'no session' });
    const h = hashToken(t.token);
    const row = qSession.get(h) as (Account & { token_hash: string; last_used: number; expires_at: number; admin_until: number | null }) | undefined;
    const now = Date.now();
    if (!row || row.expires_at < now) return reply.code(401).send({ error: 'unauthorized', message: 'session expired or unknown' });
    if (row.banned) return reply.code(403).send({ error: 'forbidden', message: 'account disabled' });
    // cookie-authenticated writes must come from our own page (SameSite=Strict already blocks most CSRF)
    if (t.via === 'cookie' && req.method !== 'GET' && req.method !== 'HEAD') {
      const origin = req.headers.origin;
      let sameHost = false;
      try { sameHost = !!origin && new URL(origin).host === req.headers.host; } catch { /* malformed Origin */ }
      if (origin && !sameHost && !cfg.allowedOrigins.includes(origin)) return reply.code(403).send({ error: 'forbidden', message: 'bad origin' });
    }
    // sliding expiry, written at most once an hour per session
    if (now - row.last_used > 3_600_000) {
      qTouch.run(now, now + cfg.sessionDays * DAY, h);
      qSeen.run(now, row.id);
    }
    markActive(row.id, now);
    req.account = { id: row.id, kind: row.kind, created_at: row.created_at, last_seen: row.last_seen, banned: row.banned, is_admin: row.is_admin };
    req.sessionHash = h;
    req.adminUntil = row.admin_until ?? 0;
    req.authVia = t.via;
  };
  app.decorate('requireAccount', requireAccount);
  // A right that came from ADMIN_EMAILS ends when the email leaves the list (the list is read at start-up, so here is
  // soon enough). Rights given with the admin CLI stay until `revoke-admin`; older rows whose email is on the list become 'email'.
  for (const a of db.prepare(`SELECT id, admin_via FROM accounts WHERE is_admin = 1 AND (admin_via IS NULL OR admin_via = 'email')`).all() as { id: string; admin_via: string | null }[]) {
    const listed = (db.prepare('SELECT email FROM identities WHERE account_id = ? AND email IS NOT NULL').all(a.id) as { email: string }[]).some(i => cfg.adminEmails.includes(i.email));
    if (listed) db.prepare("UPDATE accounts SET admin_via = 'email' WHERE id = ?").run(a.id);
    else if (a.admin_via === 'email') {
      db.prepare('UPDATE accounts SET is_admin = 0, admin_via = NULL WHERE id = ?').run(a.id);
      app.log.warn({ account: a.id }, 'admin right removed: email no longer in ADMIN_EMAILS');
    }
  }
  /**
   * preHandler for the admin panel: a signed-in account marked as admin (ADMIN_EMAILS, or the admin CLI) whose session
   * confirmed with Google in the last ADMIN_TTL (POST /admin/verify). A session got any other way (a transfer code, a
   * browser left signed in) is an ordinary player until then. Without GOOGLE_CLIENT_ID (development) there is nothing to
   * confirm with, so the mark alone counts.
   */
  const requireAdmin = async (req: FastifyRequest, reply: FastifyReply) => {
    await requireAccount(req, reply);
    if (reply.sent) return;
    if (!req.account?.is_admin) return reply.code(403).send({ error: 'forbidden', message: 'admin only' });
    if (!cfg.googleClientId) return;
    if (!req.adminUntil || req.adminUntil <= Date.now()) return reply.code(403).send({ error: 'admin_verify', message: 'ยืนยันตัวตนด้วย Google ก่อนใช้หน้าผู้ดูแล' });
    reply.header('x-admin-until', String(req.adminUntil));
  };
  app.decorate('requireAdmin', requireAdmin);
  /** the account behind the request's session, if it has a live one (login may or may not come with one) */
  const sessionAccount = (req: FastifyRequest): Account | undefined => {
    const t = tokenOf(req);
    if (!t || t.token.length > 200) return undefined;
    const row = qSession.get(hashToken(t.token)) as (Account & { expires_at: number }) | undefined;
    return row && row.expires_at >= Date.now() && !row.banned ? row : undefined;
  };

  const providers: Record<string, LoginProvider> = { ...PROVIDERS };
  if (cfg.googleClientId) {
    providers.google = {
      id: 'google',
      verify: body => verifyGoogleIdToken((body as { credential?: unknown } | null)?.credential, cfg.googleClientId, cfg.googleKeys ?? fetchGoogleKeys),
    };
  }
  /** what the page needs to offer sign-in (public values only) */
  app.get('/api/v1/auth/config', async (_req, reply) => {
    reply.header('cache-control', 'no-store');
    return { google: cfg.googleClientId || null };
  });

  const ipKey = (req: FastifyRequest) => clientIp(req, cfg);

  app.post('/api/v1/auth/guest', {
    config: { rateLimit: { max: cfg.rate.guestPerHour, timeWindow: '1 hour', keyGenerator: ipKey } },
  }, async (req, reply) => {
    const ipHash = hashIp(cfg.secret, clientIp(req, cfg));
    const now = Date.now();
    const id = createAccount(db, now, ipHash);
    // abuse signal: many fresh accounts from one address (log only; schools and mobile carriers share IPs)
    const n = (db.prepare('SELECT COUNT(*) AS n FROM accounts WHERE ip_hash = ? AND created_at > ?').get(ipHash, now - 86_400_000) as { n: number }).n;
    if (n > cfg.accountsPerIpDay) signal(db, 'accounts_per_ip', { account: id, ipHash, detail: { last24h: n } });
    const s = issueSession(db, cfg, id);
    sendSession(reply, cfg, s);
    return reply.code(201).send({ accountId: id, token: s.token, expiresAt: s.expiresAt });
  });

  // who is playing right now: each open game page pings once a minute; an account counts for PRESENCE_MS after
  // its last ping. Kept in memory only (a restart starts the count again; pages re-ping within a minute).
  const seen = new Map<string, number>();
  app.get('/api/v1/presence', { preHandler: requireAccount }, async (req, reply) => {
    const now = Date.now();
    seen.set(req.account!.id, now);
    let online = 0;
    for (const [id, t] of seen) { if (t < now - PRESENCE_MS) seen.delete(id); else online++; }
    reply.header('cache-control', 'no-store');
    return { online };
  });

  app.get('/api/v1/me', { preHandler: requireAccount }, async req => {
    const a = req.account!;
    const save = db.prepare('SELECT rev, updated_at FROM saves WHERE account_id = ?').get(a.id) as { rev: number; updated_at: number } | undefined;
    const ids = db.prepare('SELECT provider, email, name FROM identities WHERE account_id = ?').all(a.id) as { provider: string; email: string | null; name: string | null }[];
    const unread = (db.prepare("SELECT COUNT(*) AS n FROM support_messages WHERE account_id = ? AND dir = 'out' AND seen = 0").get(a.id) as { n: number }).n;
    const online = db.prepare('SELECT rev, origin FROM profiles WHERE account_id = ?').get(a.id) as { rev: number; origin: string } | undefined;
    return { accountId: a.id, kind: a.kind, createdAt: a.created_at, providers: ids.map(i => i.provider), email: ids.find(i => i.email)?.email ?? null,
      isAdmin: !!a.is_admin, supportUnread: unread, save: save ? { rev: save.rev, updatedAt: save.updated_at } : null,
      online: online ? { rev: online.rev, origin: online.origin } : null,
      // what the client may offer before an account has an online profile: never guessed from failures
      mode: { onlineOnly: cfg.onlineOnly, allowImport: cfg.allowImport } };
  });

  app.post('/api/v1/auth/logout', { preHandler: requireAccount }, async (req, reply) => {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(req.sessionHash);
    reply.clearCookie(COOKIE, { path: '/api/' });
    return { ok: true };
  });

  // ---- transfer codes: "ย้ายเครื่อง"
  app.post('/api/v1/auth/transfer', {
    preHandler: requireAccount,
    config: { rateLimit: { max: 10, timeWindow: '1 hour', keyGenerator: ipKey } },
  }, async req => {
    const now = Date.now();
    const code = newTransferCode();
    const expiresAt = now + cfg.transferCodeHours * 3_600_000;
    db.transaction(() => {
      // one live code per account: a new one replaces any unused older one
      db.prepare('DELETE FROM transfer_codes WHERE account_id = ? AND used_at IS NULL').run(req.account!.id);
      db.prepare('INSERT INTO transfer_codes (code_hash, account_id, created_at, expires_at) VALUES (?, ?, ?, ?)')
        .run(hashTransferCode(cfg.secret, normaliseTransferCode(code)!), req.account!.id, now, expiresAt);
    })();
    return { code, expiresAt };
  });

  app.post('/api/v1/auth/transfer/redeem', {
    config: { rateLimit: { max: cfg.rate.redeemPer15m, timeWindow: '15 minutes', keyGenerator: ipKey } },
    schema: { body: { type: 'object', required: ['code'], properties: { code: { type: 'string', maxLength: 40 } } } },
  }, async (req, reply) => {
    const norm = normaliseTransferCode((req.body as { code: string }).code);
    const bad = () => reply.code(400).send({ error: 'invalid_code', message: 'รหัสไม่ถูกต้องหรือหมดอายุแล้ว' });
    if (!norm) return bad();
    const now = Date.now();
    const h = hashTransferCode(cfg.secret, norm);
    const result = db.transaction(() => {
      const row = db.prepare('SELECT account_id, expires_at, used_at FROM transfer_codes WHERE code_hash = ?').get(h) as { account_id: string; expires_at: number; used_at: number | null } | undefined;
      if (!row || row.used_at || row.expires_at < now) return undefined;
      const upd = db.prepare('UPDATE transfer_codes SET used_at = ? WHERE code_hash = ? AND used_at IS NULL').run(now, h);
      if (upd.changes !== 1) return undefined; // lost a race with another redeem
      return { accountId: row.account_id, ...issueSession(db, cfg, row.account_id, now) };
    })();
    if (!result) return bad();
    req.log.info({ account: result.accountId }, 'transfer code redeemed');
    sendSession(reply, cfg, result);
    return { accountId: result.accountId, token: result.token, expiresAt: result.expiresAt };
  });

  // ---- third-party login (Google). One call covers the three cases a player can be in:
  //  - playing as a guest, this Google user is new here   -> Google is attached to the guest account ("linked")
  //  - this Google user already has an account            -> sign in to it ("switched"; asks first when another account is playing)
  //  - no session at all, new Google user                  -> a new account ("created")
  app.post('/api/v1/auth/login/:provider', {
    config: { rateLimit: { max: 20, timeWindow: '15 minutes', keyGenerator: ipKey } },
    schema: { body: { type: 'object', properties: { credential: { type: 'string', maxLength: 4096 }, switch: { type: 'boolean' } } } },
  }, async (req, reply) => {
    const p = providers[(req.params as { provider: string }).provider];
    if (!p) return reply.code(404).send({ error: 'provider_disabled', message: 'login method not available yet' });
    const r = await p.verify(req.body);
    if ('error' in r) return reply.code(401).send({ error: 'login_failed', message: r.error });
    const now = Date.now();
    const cur = sessionAccount(req);
    const admin = !!r.email && cfg.adminEmails.includes(r.email);
    const touch = (accountId: string) => {
      db.prepare('UPDATE identities SET email = ?, name = ? WHERE provider = ? AND subject = ?').run(r.email ?? null, r.name ?? null, p.id, r.subject);
      // a right given with the CLI stays a CLI one
      if (admin) db.prepare("UPDATE accounts SET admin_via = CASE WHEN is_admin = 1 AND admin_via = 'cli' THEN 'cli' ELSE 'email' END, is_admin = 1 WHERE id = ?").run(accountId);
    };
    const owner = db.prepare('SELECT a.id, a.banned FROM identities i JOIN accounts a ON a.id = i.account_id WHERE i.provider = ? AND i.subject = ?')
      .get(p.id, r.subject) as { id: string; banned: number } | undefined;
    if (owner) {
      if (owner.banned) return reply.code(403).send({ error: 'forbidden', message: 'account disabled' });
      touch(owner.id);
      if (cur?.id === owner.id) return { status: 'same', accountId: owner.id };
      if (cur && !(req.body as { switch?: boolean }).switch) {
        return reply.code(409).send({ error: 'has_account', message: 'บัญชี Google นี้มีข้อมูลเกมอยู่แล้ว' });
      }
      const s = issueSession(db, cfg, owner.id, now);
      sendSession(reply, cfg, s);
      req.log.info({ account: owner.id, provider: p.id }, 'signed in');
      return { status: 'switched', accountId: owner.id, token: s.token, expiresAt: s.expiresAt };
    }
    if (cur) {
      if (db.prepare('SELECT 1 FROM identities WHERE account_id = ? AND provider = ?').get(cur.id, p.id)) {
        return reply.code(409).send({ error: 'already_linked', message: 'บัญชีนี้ผูกกับ Google อีกบัญชีหนึ่งอยู่แล้ว' });
      }
      // whoever holds an admin's session (a leaked transfer code) must not attach a Google of their own and pass /admin/verify with it
      if (cur.is_admin && !admin) return reply.code(409).send({ error: 'admin_link', message: 'บัญชีผู้ดูแลผูก Google ใหม่ไม่ได้ ให้ถอนสิทธิ์ผู้ดูแลก่อน' });
      linkIdentity(db, cur.id, p.id, r.subject, now, r);
      touch(cur.id);
      req.log.info({ account: cur.id, provider: p.id }, 'identity linked');
      return { status: 'linked', accountId: cur.id };
    }
    const id = createAccount(db, now, hashIp(cfg.secret, clientIp(req, cfg)));
    linkIdentity(db, id, p.id, r.subject, now, r);
    touch(id);
    const s = issueSession(db, cfg, id, now);
    sendSession(reply, cfg, s);
    return reply.code(201).send({ status: 'created', accountId: id, token: s.token, expiresAt: s.expiresAt });
  });

  // ---- the admin panel's second check: a fresh Google sign-in by the very Google user this account is linked to
  app.post('/api/v1/admin/verify', {
    preHandler: requireAccount,
    config: { rateLimit: { max: 20, timeWindow: '15 minutes', keyGenerator: ipKey } },
    schema: { body: { type: 'object', required: ['credential'], properties: { credential: { type: 'string', maxLength: 4096 } } } },
  }, async (req, reply) => {
    const id = req.account!.id;
    if (!req.account!.is_admin) return reply.code(403).send({ error: 'forbidden', message: 'admin only' });
    if (!cfg.googleClientId) return reply.code(404).send({ error: 'provider_disabled', message: 'login method not available yet' });
    const r = await verifyGoogleIdToken((req.body as { credential: string }).credential, cfg.googleClientId, cfg.googleKeys ?? fetchGoogleKeys);
    const now = Date.now();
    const no = (why: string, message: string) => {
      req.log.warn({ account: id, why }, 'admin verify refused');
      return reply.code(403).send({ error: 'verify_failed', message });
    };
    if ('error' in r) return no(r.error, 'ยืนยันกับ Google ไม่สำเร็จ ลองใหม่อีกครั้ง');
    if (!r.issuedAt || Math.abs(now - r.issuedAt) > ADMIN_FRESH) return no('stale token', 'การยืนยันนี้เก่าเกินไป กดปุ่ม Google ใหม่อีกครั้ง');
    if (!db.prepare("SELECT 1 FROM identities WHERE account_id = ? AND provider = 'google' AND subject = ?").get(id, r.subject)) {
      return no('other google user', 'บัญชี Google นี้ไม่ใช่บัญชีที่ผูกกับผู้ดูแลคนนี้');
    }
    const until = now + ADMIN_TTL;
    db.transaction(() => {
      db.prepare('UPDATE sessions SET admin_until = ? WHERE token_hash = ?').run(until, req.sessionHash);
      db.prepare("INSERT INTO admin_log (ts, admin_id, action) VALUES (?, ?, 'verify')").run(now, id);
    })();
    return { ok: true, until };
  });

  /** accounts that pinged within PRESENCE_MS (in memory) */
  const presenceCount = () => { const now = Date.now(); let n = 0; for (const t of seen.values()) if (t >= now - PRESENCE_MS) n++; return n; };
  return { requireAccount, requireAdmin, ipKey, presenceCount };
}

declare module 'fastify' {
  interface FastifyInstance {
    requireAccount: (req: FastifyRequest, reply: FastifyReply) => Promise<unknown>;
    requireAdmin: (req: FastifyRequest, reply: FastifyReply) => Promise<unknown>;
  }
}
