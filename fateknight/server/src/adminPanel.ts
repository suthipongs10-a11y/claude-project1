/**
 * The admin panel's second half (migration 23): coupons, suspicious accounts / IP groups, server status, returning players
 * and the clear-name tool. Registered from adminApi.ts (registerAdminApi) so the same `requireAdmin` guard and `logAdmin`
 * apply; every route that changes something writes admin_log. Only IP *hashes* exist anywhere in the database, so only
 * hashes are shown.
 */
import type { FastifyInstance } from 'fastify';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import type { Config } from './config.js';
import type { DB } from './db.js';
import { banIp, unbanIp } from './adminOps.js';
import { couponRedeemers, createCoupon, listCoupons, setCouponEnabled } from './coupons.js';
import { ADMIN_MAIL_RES } from './mail.js';
import { clearDisplayName } from './profile.js';
import { nameOf } from './social.js';
import { A } from './shared.js';

const DAY = 86_400_000;

export interface PanelDeps {
  logAdmin: (db: DB, adminId: string, action: string, target?: string, detail?: unknown) => void;
  accountId: (req: { params: unknown }) => string | undefined;
  verifyStats: () => unknown;
  presenceCount: () => number;
  onNameChange: () => void;
  /** the hash of the caller's own IP (an admin cannot ban the address they are on) */
  ipHashOf: (req: never) => string;
  startedAt: number;
}

/** the Thai-calendar date label of an arena day (it starts 06:00 Thai) */
export const dayLabel = (day: number) => new Date(day * DAY).toISOString().slice(0, 10);

/** suspicious: IP hashes shared by many accounts, accounts ranked by signals */
export function suspects(db: DB, now: number) {
  const groups = (db.prepare(`SELECT ip_hash, COUNT(*) AS accounts, MAX(created_at) AS newest, SUM(banned) AS banned FROM accounts
      WHERE ip_hash IS NOT NULL GROUP BY ip_hash HAVING COUNT(*) >= 3 ORDER BY accounts DESC, newest DESC LIMIT 100`).all() as
    { ip_hash: string; accounts: number; newest: number; banned: number }[]).map(g => ({
    ipHash: g.ip_hash, accounts: g.accounts, newest: g.newest, banned: g.banned,
    ipBanned: !!db.prepare('SELECT 1 FROM ip_bans WHERE ip_hash = ?').get(g.ip_hash),
    list: (db.prepare('SELECT id, banned, created_at FROM accounts WHERE ip_hash = ? ORDER BY created_at DESC LIMIT 10').all(g.ip_hash) as { id: string; banned: number; created_at: number }[])
      .map(a => ({ id: a.id, name: nameOf(db, a.id), banned: a.banned, createdAt: a.created_at })),
  }));
  const rows = db.prepare(`SELECT account_id, kind, SUM(ts >= ?) AS n24, COUNT(*) AS n7 FROM signals WHERE ts >= ? AND account_id IS NOT NULL GROUP BY account_id, kind`)
    .all(now - DAY, now - 7 * DAY) as { account_id: string; kind: string; n24: number; n7: number }[];
  const by = new Map<string, { id: string; n24: number; n7: number; kinds: Record<string, { n24: number; n7: number }> }>();
  for (const r of rows) {
    const a = by.get(r.account_id) ?? { id: r.account_id, n24: 0, n7: 0, kinds: {} };
    a.n24 += r.n24; a.n7 += r.n7; a.kinds[r.kind] = { n24: r.n24, n7: r.n7 };
    by.set(r.account_id, a);
  }
  const ranked = [...by.values()].sort((a, b) => b.n24 - a.n24 || b.n7 - a.n7 || a.id.localeCompare(b.id)).slice(0, 50)
    .map(a => ({ ...a, name: nameOf(db, a.id), banned: !!db.prepare('SELECT banned FROM accounts WHERE id = ?').pluck().get(a.id) }));
  return { groups, accounts: ranked };
}

/** DAU, signup cohorts (came back exactly on day 1/3/7/14 after the signup day) and the regulars of the last 7 days */
export function retention(db: DB, now: number, days: number) {
  const today = A.arenaDay(now);
  const first = today - days + 1;
  const dau = (db.prepare('SELECT day, COUNT(*) AS n FROM activity_days WHERE day >= ? AND day <= ? GROUP BY day').all(first, today) as { day: number; n: number }[]);
  const dauMap = new Map(dau.map(r => [r.day, r.n]));
  const dauList = Array.from({ length: days }, (_, i) => ({ day: first + i, date: dayLabel(first + i), n: dauMap.get(first + i) ?? 0 }));
  const OFFS = [1, 3, 7, 14] as const;
  const sub = (k: number) => `SUM(EXISTS (SELECT 1 FROM activity_days x WHERE x.account_id = c.id AND x.day = c.cday + ${k}))`;
  const cohortRows = db.prepare(`SELECT c.cday AS day, COUNT(*) AS size, ${OFFS.map(k => `${sub(k)} AS d${k}`).join(', ')}
      FROM (SELECT id, (created_at + 3600000) / 86400000 AS cday FROM accounts WHERE created_at >= ?) c GROUP BY c.cday ORDER BY c.cday DESC`)
    .all((first * DAY) - 3_600_000) as ({ day: number; size: number } & Record<string, number>)[];
  // a figure is only known once that day has come (a cohort of yesterday has no day-3 yet): null, not 0
  const cohorts = cohortRows.map(r => ({ day: r.day, date: dayLabel(r.day), size: r.size,
    ...Object.fromEntries(OFFS.map(k => [`d${k}`, r.day + k <= today ? r[`d${k}`] : null])) }));
  const since = (db.prepare('SELECT MIN(day) AS d FROM activity_days').get() as { d: number | null }).d;
  const regulars = (db.prepare(`SELECT a.account_id AS id, COUNT(*) AS days, MAX(a.day) AS last,
      (SELECT highest_floor FROM profiles p WHERE p.account_id = a.account_id) AS floor
      FROM activity_days a WHERE a.day > ? AND a.day <= ? GROUP BY a.account_id HAVING COUNT(*) >= 3 ORDER BY days DESC, last DESC LIMIT 200`)
    .all(today - 7, today) as { id: string; days: number; last: number; floor: number | null }[])
    .map(r => ({ id: r.id, name: nameOf(db, r.id), days: r.days, lastDate: dayLabel(r.last), floor: r.floor }));
  return { today, date: dayLabel(today), days, trackedSince: since === null ? null : dayLabel(since), dau: dauList, cohorts, regulars };
}

const fileSize = (f: string) => { try { return statSync(f).size; } catch { return null; } };

export function status(db: DB, cfg: Config, d: Pick<PanelDeps, 'verifyStats' | 'presenceCount' | 'startedAt'>, now: number) {
  const mem = process.memoryUsage();
  const file = join(cfg.dataDir, 'fateknight.sqlite3');
  const real = cfg.env !== 'test';
  const pragma = (n: string) => db.pragma(n, { simple: true }) as number;
  let backup: { newest: number | null; file: string | null } | undefined;
  if (real && existsSync(cfg.backupDir)) {
    let best: { t: number; f: string } | undefined;
    for (const f of readdirSync(cfg.backupDir)) {
      if (!/^fateknight-\d{8}-\d{6}\.sqlite3\.gz$/.test(f)) continue;
      const t = statSync(join(cfg.backupDir, f)).mtimeMs;
      if (!best || t > best.t) best = { t, f };
    }
    backup = { newest: best ? Math.round(best.t) : null, file: best?.f ?? null };
  }
  const signals24h = Object.fromEntries((db.prepare('SELECT kind, COUNT(*) AS n FROM signals WHERE ts >= ? GROUP BY kind ORDER BY n DESC').all(now - DAY) as { kind: string; n: number }[]).map(r => [r.kind, r.n]));
  return {
    now, version: cfg.version, node: process.version, uptimeS: Math.round(process.uptime()), serverUptimeS: Math.round((now - d.startedAt) / 1000),
    memory: { rss: mem.rss, heapUsed: mem.heapUsed, heapTotal: mem.heapTotal },
    db: { fileBytes: real ? fileSize(file) : null, walBytes: real ? fileSize(`${file}-wal`) : null, pageSize: pragma('page_size'), pageCount: pragma('page_count'), freePages: pragma('freelist_count'), schemaVersion: pragma('user_version') },
    verify: d.verifyStats(),
    signals24h,
    // last_seen is written at most once an hour per session, so it undercounts: `presence` (open game pages that pinged) is the live figure
    online5m: (db.prepare('SELECT COUNT(*) AS n FROM accounts WHERE last_seen >= ?').get(now - 300_000) as { n: number }).n,
    presence: d.presenceCount(),
    activeToday: (db.prepare('SELECT COUNT(*) AS n FROM activity_days WHERE day = ?').get(A.arenaDay(now)) as { n: number }).n,
    ...(backup ? { backup } : {}),
  };
}

export function registerAdminPanel(app: FastifyInstance, db: DB, cfg: Config, d: PanelDeps) {
  const pre = { preHandler: app.requireAdmin };
  const bad = (message: string) => ({ error: 'bad_request', message });
  const noAcc = { error: 'not_found', message: 'no such account' };
  const intOrNull = { type: ['integer', 'null'], minimum: 0, maximum: 4_102_444_800_000 } as const;

  // ---- coupons
  const couponView = (c: ReturnType<typeof listCoupons>[number]) => ({ id: c.id, code: c.code, title: c.title, body: c.body, res: JSON.parse(c.res) as Record<string, number>, items: JSON.parse(c.items || '[]') as unknown[],
    maxUses: c.max_uses, used: c.used, startsAt: c.starts_at, expiresAt: c.expires_at, newAccountsDays: c.new_accounts_days, enabled: !!c.enabled, createdBy: c.created_by, createdAt: c.created_at });
  app.get('/api/v1/admin/coupons', pre, async () => ({ rows: listCoupons(db).map(couponView), resKeys: ADMIN_MAIL_RES }));
  app.post('/api/v1/admin/coupons', {
    ...pre, schema: { body: { type: 'object', required: ['title', 'res'], additionalProperties: false, properties: {
      code: { type: 'string', maxLength: 40 }, title: { type: 'string', minLength: 1, maxLength: 120 }, body: { type: 'string', maxLength: 1000 },
      res: { type: 'object', additionalProperties: { type: 'integer', minimum: 0, maximum: 1_000_000_000 } },
      items: { type: 'array', maxItems: 5, items: { type: 'object', required: ['floor', 'quality'], additionalProperties: false, properties: { floor: { type: 'integer', minimum: 1, maximum: 80 }, quality: { type: 'integer', minimum: 0, maximum: 5 }, slot: { type: 'string', maxLength: 10 } } } },
      maxUses: { type: 'integer', minimum: 0, maximum: 10_000_000 }, startsAt: intOrNull, expiresAt: intOrNull,
      newAccountsDays: { type: ['integer', 'null'], minimum: 1, maximum: 3650 }, enabled: { type: 'boolean' } } } },
  }, async (req, reply) => {
    try {
      const c = createCoupon(db, req.account!.id, req.body as never);
      d.logAdmin(db, req.account!.id, 'coupon_create', undefined, { id: c.id, code: c.code, res: JSON.parse(c.res), items: JSON.parse(c.items || '[]'), maxUses: c.max_uses, startsAt: c.starts_at, expiresAt: c.expires_at, newAccountsDays: c.new_accounts_days });
      return reply.code(201).send({ ok: true, coupon: couponView(c) });
    } catch (e) { return reply.code(400).send(bad((e as Error).message)); }
  });
  for (const on of [true, false]) {
    app.post(`/api/v1/admin/coupons/:n/${on ? 'enable' : 'disable'}`, pre, async (req, reply) => {
      const n = Number((req.params as { n: string }).n);
      if (!Number.isInteger(n) || !setCouponEnabled(db, n, on)) return reply.code(404).send({ error: 'not_found', message: 'no such coupon' });
      d.logAdmin(db, req.account!.id, on ? 'coupon_enable' : 'coupon_disable', undefined, { id: n });
      return { ok: true, enabled: on };
    });
  }
  app.get('/api/v1/admin/coupons/:n/redeems', pre, async (req, reply) => {
    const n = Number((req.params as { n: string }).n);
    if (!Number.isInteger(n) || !db.prepare('SELECT 1 FROM coupons WHERE id = ?').get(n)) return reply.code(404).send({ error: 'not_found', message: 'no such coupon' });
    return { rows: couponRedeemers(db, n).map(r => ({ account: r.account_id, name: nameOf(db, r.account_id), ts: r.ts, ipHash: r.ip_hash })) };
  });

  // ---- suspicious
  app.get('/api/v1/admin/suspects', pre, async () => suspects(db, Date.now()));
  const ipParam = { params: { type: 'object', required: ['hash'], properties: { hash: { type: 'string', pattern: '^[0-9a-f]{32}$' } } } };
  app.post('/api/v1/admin/ip/:hash/ban', {
    ...pre, schema: { ...ipParam, body: { type: 'object', properties: { reason: { type: 'string', maxLength: 300 } } } },
  }, async (req, reply) => {
    const hash = (req.params as { hash: string }).hash;
    if (hash === d.ipHashOf(req as never)) return reply.code(400).send(bad('นี่คือ IP ที่คุณกำลังใช้อยู่ — ระงับแล้วจะเข้าหน้านี้ไม่ได้'));
    const reason = ((req.body as { reason?: string } | null)?.reason ?? '').trim() || 'banned from the admin panel';
    const r = banIp(db, hash, reason);
    d.logAdmin(db, req.account!.id, 'ip_ban', undefined, { ipHash: hash, reason });
    return r;
  });
  app.post('/api/v1/admin/ip/:hash/unban', { ...pre, schema: ipParam }, async (req) => {
    const hash = (req.params as { hash: string }).hash;
    const r = unbanIp(db, hash);
    d.logAdmin(db, req.account!.id, 'ip_unban', undefined, { ipHash: hash, existed: r.existed });
    return r;
  });

  // ---- clear name
  app.post('/api/v1/admin/accounts/:id/clear-name', pre, async (req, reply) => {
    const id = d.accountId(req);
    if (!id) return reply.code(404).send(noAcc);
    const r = clearDisplayName(db, id, Date.now());
    if (!r.ok) return reply.code(400).send(bad(r.message));
    d.onNameChange();
    d.logAdmin(db, req.account!.id, 'clear_name', id, { was: r.was });
    return { ok: true, was: r.was, name: nameOf(db, id) };
  });

  // ---- status, returning players
  app.get('/api/v1/admin/status', pre, async () => status(db, cfg, d, Date.now()));
  app.get('/api/v1/admin/retention', {
    ...pre, schema: { querystring: { type: 'object', properties: { days: { type: 'integer', minimum: 1, maximum: 90 } } } },
  }, async req => retention(db, Date.now(), (req.query as { days?: number }).days ?? 30));
}
