/**
 * Accounts and sessions.
 *
 * Stage 1 has guest accounts only: an account is created silently and the device keeps an opaque
 * session token (HttpOnly cookie for same-origin play, bearer token for a client hosted elsewhere).
 * A one-time transfer code moves the account to another device.
 *
 * Seam for later login methods (email / Google / LINE): implement a LoginProvider, register it in
 * PROVIDERS, and it gets POST /api/v1/auth/login/:provider (sign in or create) and
 * POST /api/v1/auth/link/:provider (attach to the current guest account) for free — see
 * findOrCreateByIdentity / linkIdentity below and the `identities` table.
 */
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import type { Config } from './config.js';
import type { DB } from './db.js';
import { hashIp, hashToken, hashTransferCode, newAccountId, newToken, newTransferCode, normaliseTransferCode } from './tokens.js';
import { signal } from './ledger.js';
import { clientIp } from './net.js';

export const COOKIE = 'fk_sid';
const DAY = 86_400_000;

export interface Account { id: string; kind: string; created_at: number; last_seen: number; banned: number }

declare module 'fastify' {
  interface FastifyRequest { account?: Account; sessionHash?: string; authVia?: 'bearer' | 'cookie' }
}

/** a third-party login method (not implemented in stage 1) */
export interface LoginProvider {
  id: 'email' | 'google' | 'line' | string;
  /** verify the client's proof (ID token, magic-link code, ...) and return the provider's stable subject */
  verify(body: unknown): Promise<{ subject: string } | { error: string }>;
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
export function linkIdentity(db: DB, accountId: string, provider: string, subject: string, now = Date.now()) {
  db.prepare('INSERT INTO identities (provider, subject, account_id, created_at) VALUES (?, ?, ?, ?)').run(provider, subject, accountId, now);
  db.prepare("UPDATE accounts SET kind = 'linked' WHERE id = ?").run(accountId);
}

function tokenOf(req: FastifyRequest): { token: string; via: 'bearer' | 'cookie' } | undefined {
  const h = req.headers.authorization;
  if (h && /^Bearer\s+/i.test(h)) return { token: h.replace(/^Bearer\s+/i, '').trim(), via: 'bearer' };
  const c = req.cookies?.[COOKIE];
  return c ? { token: c, via: 'cookie' } : undefined;
}

export function sendSession(reply: FastifyReply, cfg: Config, s: { token: string; expiresAt: number }) {
  reply.setCookie(COOKIE, s.token, {
    httpOnly: true, secure: cfg.cookieSecure, sameSite: 'strict', path: '/api/',
    maxAge: Math.floor((s.expiresAt - Date.now()) / 1000),
  });
}

export function registerAuth(app: FastifyInstance, db: DB, cfg: Config) {
  const qSession = db.prepare(
    'SELECT s.token_hash, s.last_used, s.expires_at, a.* FROM sessions s JOIN accounts a ON a.id = s.account_id WHERE s.token_hash = ?');
  const qTouch = db.prepare('UPDATE sessions SET last_used = ?, expires_at = ? WHERE token_hash = ?');
  const qSeen = db.prepare('UPDATE accounts SET last_seen = ? WHERE id = ?');

  /** preHandler for routes that need a signed-in account */
  const requireAccount = async (req: FastifyRequest, reply: FastifyReply) => {
    const t = tokenOf(req);
    if (!t || t.token.length > 200) return reply.code(401).send({ error: 'unauthorized', message: 'no session' });
    const h = hashToken(t.token);
    const row = qSession.get(h) as (Account & { token_hash: string; last_used: number; expires_at: number }) | undefined;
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
    req.account = { id: row.id, kind: row.kind, created_at: row.created_at, last_seen: row.last_seen, banned: row.banned };
    req.sessionHash = h;
    req.authVia = t.via;
  };
  app.decorate('requireAccount', requireAccount);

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

  app.get('/api/v1/me', { preHandler: requireAccount }, async req => {
    const a = req.account!;
    const save = db.prepare('SELECT rev, updated_at FROM saves WHERE account_id = ?').get(a.id) as { rev: number; updated_at: number } | undefined;
    const ids = db.prepare('SELECT provider FROM identities WHERE account_id = ?').all(a.id) as { provider: string }[];
    const online = db.prepare('SELECT rev, origin FROM profiles WHERE account_id = ?').get(a.id) as { rev: number; origin: string } | undefined;
    return { accountId: a.id, kind: a.kind, createdAt: a.created_at, providers: ids.map(i => i.provider), save: save ? { rev: save.rev, updatedAt: save.updated_at } : null,
      online: online ? { rev: online.rev, origin: online.origin } : null };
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

  // ---- third-party login seam (no providers registered in stage 1)
  app.post('/api/v1/auth/login/:provider', async (req, reply) => {
    const p = PROVIDERS[(req.params as { provider: string }).provider];
    if (!p) return reply.code(404).send({ error: 'provider_disabled', message: 'login method not available yet' });
    const r = await p.verify(req.body);
    if ('error' in r) return reply.code(401).send({ error: 'login_failed', message: r.error });
    const id = findOrCreateByIdentity(db, p.id, r.subject);
    const s = issueSession(db, cfg, id);
    sendSession(reply, cfg, s);
    return { accountId: id, token: s.token, expiresAt: s.expiresAt };
  });
  app.post('/api/v1/auth/link/:provider', { preHandler: requireAccount }, async (req, reply) => {
    const p = PROVIDERS[(req.params as { provider: string }).provider];
    if (!p) return reply.code(404).send({ error: 'provider_disabled', message: 'login method not available yet' });
    const r = await p.verify(req.body);
    if ('error' in r) return reply.code(401).send({ error: 'login_failed', message: r.error });
    try { linkIdentity(db, req.account!.id, p.id, r.subject); } catch { return reply.code(409).send({ error: 'already_linked' }); }
    return { ok: true };
  });

  return { requireAccount, ipKey };
}

declare module 'fastify' {
  interface FastifyInstance { requireAccount: (req: FastifyRequest, reply: FastifyReply) => Promise<unknown> }
}
