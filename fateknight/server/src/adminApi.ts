/**
 * The owner's web admin panel (/admin.html) talks to these. Every route needs a signed-in admin account
 * (accounts.is_admin: set by ADMIN_EMAILS at Google sign-in, or `admin grant-admin <account>` on the machine).
 * Everything that changes something is written to admin_log.
 */
import type { FastifyInstance } from 'fastify';
import type { Config } from './config.js';
import type { DB } from './db.js';
import { accountInfo, ban, ledger, unban } from './adminOps.js';
import { registerAdminPanel, type PanelDeps } from './adminPanel.js';
import { loadRow } from './store.js';
import { addMessage, cleanBody, thread } from './support.js';
import { nameOf } from './social.js';
import { hashTransferCode, newTransferCode, normaliseTransferCode } from './tokens.js';
import { ADMIN_MAIL_RES, adminSendMail } from './mail.js';
import { adminCancelListing } from './market.js';
import { adminCancelOrder } from './orders.js';
import { adminCancelJob } from './hire.js';
import { cancelOrder, completeOrder, listOrders, orderById, orderView, refundOrder, SHOP_PROVIDERS } from './shop.js';

const DAY = 86_400_000;
const ACC = /^a_[A-Za-z0-9_-]{4,80}$/;

export function logAdmin(db: DB, adminId: string, action: string, target?: string, detail?: unknown, now = Date.now()) {
  db.prepare('INSERT INTO admin_log (ts, admin_id, action, target, detail) VALUES (?, ?, ?, ?, ?)')
    .run(now, adminId, action, target ?? null, detail === undefined ? null : JSON.stringify(detail).slice(0, 2000));
}

export function setAdmin(db: DB, id: string, on: boolean) {
  const r = db.prepare('UPDATE accounts SET is_admin = ?, admin_via = ? WHERE id = ?').run(on ? 1 : 0, on ? 'cli' : null, id);
  if (r.changes !== 1) throw new Error(`no account ${id}`);
  return { account: id, admin: on };
}
export const admins = (db: DB) => db.prepare(
  "SELECT a.id, a.last_seen, a.admin_via AS via, (SELECT email FROM identities i WHERE i.account_id = a.id AND email IS NOT NULL LIMIT 1) AS email FROM accounts a WHERE a.is_admin = 1").all();

/** threads, the ones waiting for an answer first */
export function supportThreads(db: DB, limit = 100) {
  return db.prepare(`
    SELECT m.account_id AS account, MAX(m.id) AS last_id, MAX(m.ts) AS last_ts, COUNT(*) AS n,
           SUM(m.dir = 'in' AND m.seen = 0) AS unread,
           (SELECT dir FROM support_messages x WHERE x.account_id = m.account_id ORDER BY x.id DESC LIMIT 1) AS last_dir,
           (SELECT body FROM support_messages x WHERE x.account_id = m.account_id ORDER BY x.id DESC LIMIT 1) AS last_body
    FROM support_messages m GROUP BY m.account_id
    ORDER BY (last_dir = 'in') DESC, last_id DESC LIMIT ?`).all(limit) as
    { account: string; last_id: number; last_ts: number; n: number; unread: number; last_dir: string; last_body: string }[];
}

export function registerAdminApi(app: FastifyInstance, db: DB, cfg: Config, x: Pick<PanelDeps, 'verifyStats' | 'presenceCount' | 'onNameChange' | 'startedAt' | 'ipHashOf'>) {
  const pre = { preHandler: app.requireAdmin };
  const idOf = (req: { params: unknown }) => {
    const id = (req.params as { id: string }).id;
    return ACC.test(id) && db.prepare('SELECT 1 FROM accounts WHERE id = ?').get(id) ? id : undefined;
  };
  const noAcc = { error: 'not_found', message: 'no such account' };
  app.addHook('onSend', async (req, reply) => { if (req.url.startsWith('/api/v1/admin/')) reply.header('cache-control', 'no-store'); });

  app.get('/api/v1/admin/overview', pre, async () => {
    const now = Date.now();
    const one = (sql: string, ...a: unknown[]) => (db.prepare(sql).get(...a) as { n: number }).n;
    return {
      version: cfg.version, now,
      accounts: one('SELECT COUNT(*) AS n FROM accounts'),
      linked: one("SELECT COUNT(DISTINCT account_id) AS n FROM identities"),
      online: one('SELECT COUNT(*) AS n FROM profiles'),
      active24h: one('SELECT COUNT(*) AS n FROM accounts WHERE last_seen > ?', now - DAY),
      active7d: one('SELECT COUNT(*) AS n FROM accounts WHERE last_seen > ?', now - 7 * DAY),
      new24h: one('SELECT COUNT(*) AS n FROM accounts WHERE created_at > ?', now - DAY),
      banned: one('SELECT COUNT(*) AS n FROM accounts WHERE banned = 1'),
      supportWaiting: supportThreads(db, 1000).filter(t => t.last_dir === 'in').length,
      googleOn: !!cfg.googleClientId,
    };
  });

  app.get('/api/v1/admin/accounts', {
    ...pre,
    schema: { querystring: { type: 'object', properties: {
      q: { type: 'string', maxLength: 100 }, filter: { type: 'string', enum: ['all', 'linked', 'guest', 'banned', 'admin'] },
      limit: { type: 'integer', minimum: 1, maximum: 100 }, offset: { type: 'integer', minimum: 0, maximum: 1_000_000 } } } },
  }, async req => {
    const { q = '', filter = 'all', limit = 50, offset = 0 } = req.query as { q?: string; filter?: string; limit?: number; offset?: number };
    const where: string[] = [];
    const args: unknown[] = [];
    const term = q.trim().toLowerCase();
    if (term) {
      const like = `%${term.replace(/[\\%_]/g, c => '\\' + c)}%`;
      where.push(`(lower(a.id) LIKE ? ESCAPE '\\' OR EXISTS (SELECT 1 FROM identities i WHERE i.account_id = a.id AND (lower(i.email) LIKE ? ESCAPE '\\' OR lower(i.name) LIKE ? ESCAPE '\\'))
        OR EXISTS (SELECT 1 FROM arena_players p WHERE p.account_id = a.id AND lower(p.name) LIKE ? ESCAPE '\\'))`);
      args.push(like, like, like, like);
    }
    if (filter === 'linked') where.push('EXISTS (SELECT 1 FROM identities i WHERE i.account_id = a.id)');
    if (filter === 'guest') where.push('NOT EXISTS (SELECT 1 FROM identities i WHERE i.account_id = a.id)');
    if (filter === 'banned') where.push('a.banned = 1');
    if (filter === 'admin') where.push('a.is_admin = 1');
    const w = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const total = (db.prepare(`SELECT COUNT(*) AS n FROM accounts a ${w}`).get(...args) as { n: number }).n;
    const rows = db.prepare(`
      SELECT a.id, a.kind, a.created_at, a.last_seen, a.banned, a.is_admin,
             (SELECT email FROM identities i WHERE i.account_id = a.id AND email IS NOT NULL LIMIT 1) AS email,
             (SELECT highest_floor FROM profiles p WHERE p.account_id = a.id) AS floor
      FROM accounts a ${w} ORDER BY a.last_seen DESC LIMIT ? OFFSET ?`).all(...args, limit, offset) as Record<string, unknown>[];
    return { total, rows: rows.map(r => ({ ...r, name: nameOf(db, r.id as string) })) };
  });

  app.get('/api/v1/admin/accounts/:id', pre, async (req, reply) => {
    const id = idOf(req);
    if (!id) return reply.code(404).send(noAcc);
    const identities = db.prepare('SELECT provider, email, name, created_at FROM identities WHERE account_id = ?').all(id);
    const sessions = (db.prepare('SELECT COUNT(*) AS n FROM sessions WHERE account_id = ? AND expires_at > ?').get(id, Date.now()) as { n: number }).n;
    const isAdmin = !!(db.prepare('SELECT is_admin FROM accounts WHERE id = ?').get(id) as { is_admin: number }).is_admin;
    const info = accountInfo(db, id);
    const row = loadRow(db, id);
    const res = row ? (JSON.parse(row.data) as { res?: Record<string, number> }).res ?? {} : null;
    const display = db.prepare('SELECT display_name, name_set_at FROM accounts WHERE id = ?').get(id) as { display_name: string | null; name_set_at: number | null };
    const recentSignals = db.prepare('SELECT id, ts, kind, detail FROM signals WHERE account_id = ? ORDER BY id DESC LIMIT 50').all(id);
    const recentLedger = ledger(db, id, 50).map(l => ({ id: l.id, ts: l.ts, cmd: l.cmd, ok: !!l.ok, args: l.args, revBefore: l.rev_before, revAfter: l.rev_after,
      resBefore: l.res_before, resAfter: l.res_after, itemsIn: l.items_in, itemsOut: l.items_out, ref: l.ref, note: l.note }));
    return { ...info, name: nameOf(db, id), displayName: display.display_name, nameSetAt: display.name_set_at, resources: res, highestFloor: (info.profile as { highest_floor?: number } | null)?.highest_floor ?? null,
      identities, sessions, isAdmin, support: thread(db, id, 100), recentSignals, recentLedger };
  });

  app.post('/api/v1/admin/accounts/:id/ban', {
    ...pre, schema: { body: { type: 'object', required: ['reason'], properties: { reason: { type: 'string', minLength: 1, maxLength: 300 }, ip: { type: 'boolean' } } } },
  }, async (req, reply) => {
    const id = idOf(req);
    if (!id) return reply.code(404).send(noAcc);
    if (id === req.account!.id) return reply.code(400).send({ error: 'bad_request', message: 'ระงับบัญชีของตัวเองไม่ได้' });
    const b = req.body as { reason: string; ip?: boolean };
    const r = ban(db, id, b.reason, { ip: !!b.ip });
    logAdmin(db, req.account!.id, 'ban', id, b);
    return r;
  });
  app.post('/api/v1/admin/accounts/:id/unban', {
    ...pre, schema: { body: { type: 'object', properties: { note: { type: 'string', maxLength: 300 } } } },
  }, async (req, reply) => {
    const id = idOf(req);
    if (!id) return reply.code(404).send(noAcc);
    const note = (req.body as { note?: string } | null)?.note ?? '';
    const r = unban(db, id, note);
    logAdmin(db, req.account!.id, 'unban', id, { note });
    return r;
  });
  /** sign every device out of an account (lost phone, shared code) */
  app.post('/api/v1/admin/accounts/:id/signout', pre, async (req, reply) => {
    const id = idOf(req);
    if (!id) return reply.code(404).send(noAcc);
    if (id === req.account!.id) return reply.code(400).send({ error: 'bad_request', message: 'ใช้ปุ่มออกจากระบบของตัวเองแทน' });
    const n = db.prepare('DELETE FROM sessions WHERE account_id = ?').run(id).changes;
    logAdmin(db, req.account!.id, 'signout', id, { sessions: n });
    return { ok: true, sessions: n };
  });
  /** a move-device code made for the player (they lost the device and wrote in): whoever holds it gets the account */
  app.post('/api/v1/admin/accounts/:id/transfer', pre, async (req, reply) => {
    const id = idOf(req);
    if (!id) return reply.code(404).send(noAcc);
    const now = Date.now();
    const code = newTransferCode();
    const expiresAt = now + cfg.transferCodeHours * 3_600_000;
    db.transaction(() => {
      db.prepare('DELETE FROM transfer_codes WHERE account_id = ? AND used_at IS NULL').run(id);
      db.prepare('INSERT INTO transfer_codes (code_hash, account_id, created_at, expires_at) VALUES (?, ?, ?, ?)')
        .run(hashTransferCode(cfg.secret, normaliseTransferCode(code)!), id, now, expiresAt);
    })();
    logAdmin(db, req.account!.id, 'transfer_code', id);
    return { code, expiresAt };
  });

  app.get('/api/v1/admin/support', pre, async () => ({ threads: supportThreads(db).map(t => ({ ...t, last_body: t.last_body.slice(0, 140), name: nameOf(db, t.account) })) }));
  app.get('/api/v1/admin/support/:id', pre, async (req, reply) => {
    const id = idOf(req);
    if (!id) return reply.code(404).send(noAcc);
    db.prepare("UPDATE support_messages SET seen = 1 WHERE account_id = ? AND dir = 'in' AND seen = 0").run(id);
    return { account: id, name: nameOf(db, id), messages: thread(db, id, 200) };
  });
  app.post('/api/v1/admin/support/:id/reply', {
    ...pre, schema: { body: { type: 'object', required: ['body'], properties: { body: { type: 'string', maxLength: 2000 } } } },
  }, async (req, reply) => {
    const id = idOf(req);
    if (!id) return reply.code(404).send(noAcc);
    const body = cleanBody((req.body as { body: string }).body);
    if (!body) return reply.code(400).send({ error: 'bad_request', message: 'ข้อความว่างหรือยาวเกินไป' });
    const m = addMessage(db, id, 'out', body, req.account!.id);
    logAdmin(db, req.account!.id, 'support_reply', id, { id: m.id });
    return reply.code(201).send({ message: m });
  });

  /** จดหมายระบบ: text (+ optional resources: a faucet, written to the ledger and the 'admin_mail' faucet) to one account or all */
  app.post('/api/v1/admin/mail', {
    ...pre, schema: { body: { type: 'object', required: ['to', 'title', 'body'], additionalProperties: false, properties: {
      to: { type: 'string', maxLength: 90 }, title: { type: 'string', minLength: 1, maxLength: 120 }, body: { type: 'string', maxLength: 2000 },
      res: { type: 'object', additionalProperties: { type: 'integer', minimum: 0, maximum: 1_000_000_000 } },
      items: { type: 'array', maxItems: 5, items: { type: 'object', required: ['floor', 'quality'], additionalProperties: false, properties: { floor: { type: 'integer', minimum: 1, maximum: 80 }, quality: { type: 'integer', minimum: 0, maximum: 5 }, slot: { type: 'string', maxLength: 10 } } } } } } },
  }, async (req, reply) => {
    const b = req.body as { to: string; title: string; body: string; res?: Record<string, number>; items?: unknown[] };
    if (b.to !== 'all' && !(ACC.test(b.to) && db.prepare('SELECT 1 FROM accounts WHERE id = ?').get(b.to))) return reply.code(404).send(noAcc);
    const title = cleanBody(b.title), body = cleanBody(b.body) ?? '';
    if (!title) return reply.code(400).send({ error: 'bad_request', message: 'ต้องมีหัวเรื่อง' });
    for (const k of Object.keys(b.res ?? {})) if (!(ADMIN_MAIL_RES as readonly string[]).includes(k)) return reply.code(400).send({ error: 'bad_request', message: `แนบ ${k} ไม่ได้` });
    try {
      const r = adminSendMail(db, req.account!.id, { to: b.to, title, body, res: b.res, items: b.items });
      logAdmin(db, req.account!.id, 'mail', b.to === 'all' ? undefined : b.to, { to: b.to, title, res: b.res ?? {}, items: b.items ?? [], sent: r.sent, faucet: r.faucet.res });
      return reply.code(201).send({ ok: true, ...r });
    } catch (e) { return reply.code(400).send({ error: 'bad_request', message: (e as Error).message }); }
  });

  // ---- ตลาด/จ้าง: recent trades and hires with both accounts, what is open, the economy's signals, sinks and faucets
  app.get('/api/v1/admin/market', pre, async () => {
    const named = <T extends Record<string, unknown>>(rows: T[], ...cols: string[]) =>
      rows.map(r => ({ ...r, ...Object.fromEntries(cols.map(c => [`${c}_name`, r[c] ? nameOf(db, r[c] as string) : null])) }));
    const trades = named(db.prepare('SELECT id, ts, src, ref, seller, buyer, kind, key, name, qty, unit_price, total, fee, seller_ip = buyer_ip AS same_ip FROM market_trades ORDER BY id DESC LIMIT 100').all() as Record<string, unknown>[], 'seller', 'buyer');
    const listings = named(db.prepare("SELECT id, seller, kind, key, name, qty, qty0, unit_price, created_at, expires_at FROM market_listings WHERE status = 'open' ORDER BY id DESC LIMIT 100").all() as Record<string, unknown>[], 'seller');
    const orders = named(db.prepare("SELECT id, buyer, kind, key, name, qty, qty0, unit_price, created_at, expires_at FROM market_orders WHERE status = 'open' ORDER BY id DESC LIMIT 100").all() as Record<string, unknown>[], 'buyer');
    const signals = db.prepare("SELECT id, ts, account_id, kind, detail FROM signals WHERE kind LIKE 'market_%' OR kind LIKE 'hire_%' ORDER BY id DESC LIMIT 100").all();
    const books = (t: string) => Object.fromEntries((db.prepare(`SELECT name, assets FROM ${t}`).all() as { name: string; assets: string }[]).map(r => [r.name, JSON.parse(r.assets)]));
    const hires = named(db.prepare('SELECT id, status, owner, fighter, rank, mystery, title, wage, deposit, dep_pct, result, created_at, updated_at, owner_ip = fighter_ip AS same_ip FROM hire_jobs ORDER BY updated_at DESC LIMIT 100').all() as Record<string, unknown>[], 'owner', 'fighter');
    return { trades, listings, orders, hires, signals, sinks: books('sinks'), faucets: books('faucets') };
  });
  // ---- ฟาร์มหอคอย: the bot-farming signals (src/farmWatch.ts) and the too-fast fights, newest first, with the account's name
  app.get('/api/v1/admin/farm', pre, async () => {
    const rows = db.prepare("SELECT id, ts, account_id, kind, detail FROM signals WHERE kind IN ('farm_heavy', 'farm_marathon', 'battle_too_fast') ORDER BY id DESC LIMIT 200").all() as Record<string, unknown>[];
    return { signals: rows.map(r => ({ ...r, name: r.account_id ? nameOf(db, r.account_id as string) : null })) };
  });
  const cancelBody = { schema: { body: { type: 'object', properties: { reason: { type: 'string', maxLength: 300 } } } } };
  app.post('/api/v1/admin/market/listing/:n/cancel', { ...pre, ...cancelBody }, async (req, reply) => {
    const n = Number((req.params as { n: string }).n);
    const reason = ((req.body as { reason?: string } | null)?.reason ?? '').trim();
    try {
      const r = adminCancelListing(db, n, reason);
      logAdmin(db, req.account!.id, 'market_cancel_listing', undefined, { listing: n, reason });
      return r;
    } catch (e) { return reply.code(400).send({ error: 'bad_request', message: (e as Error).message }); }
  });

  app.post('/api/v1/admin/market/order/:n/cancel', { ...pre, ...cancelBody }, async (req, reply) => {
    const n = Number((req.params as { n: string }).n);
    const reason = ((req.body as { reason?: string } | null)?.reason ?? '').trim();
    try {
      const r = adminCancelOrder(db, n, reason);
      logAdmin(db, req.account!.id, 'market_cancel_order', undefined, { order: n, reason });
      return r;
    } catch (e) { return reply.code(400).send({ error: 'bad_request', message: (e as Error).message }); }
  });

  app.post('/api/v1/admin/market/hire/:n/cancel', { ...pre, ...cancelBody }, async (req, reply) => {
    const n = Number((req.params as { n: string }).n);
    const reason = ((req.body as { reason?: string } | null)?.reason ?? '').trim();
    try {
      const r = adminCancelJob(db, n, reason);
      logAdmin(db, req.account!.id, 'hire_cancel_job', undefined, { job: n, reason });
      return r;
    } catch (e) { return reply.code(400).send({ error: 'bad_request', message: (e as Error).message }); }
  });

  // ---- ร้านค้า (src/shop.ts): the orders ledger. Completing an order here is the TEST provider only (no real payment exists)
  app.get('/api/v1/admin/shop/orders', {
    ...pre, schema: { querystring: { type: 'object', properties: {
      status: { type: 'string', enum: ['created', 'paid', 'granted', 'refunded', 'cancelled', 'failed'] }, account: { type: 'string', maxLength: 100 },
      limit: { type: 'integer', minimum: 1, maximum: 200 }, offset: { type: 'integer', minimum: 0, maximum: 1_000_000 } } } },
  }, async req => {
    const q = req.query as { status?: string; account?: string; limit?: number; offset?: number };
    const r = listOrders(db, q);
    return { total: r.total, rows: r.rows.map(o => ({ ...orderView(o), account: o.account_id, name: nameOf(db, o.account_id), providerRef: o.provider_ref, markedBy: o.marked_by, note: o.note, updatedAt: o.updated_at })) };
  });
  const orderId = (req: { params: unknown }) => Number((req.params as { n: string }).n);
  app.post('/api/v1/admin/shop/orders/:n/test-complete', pre, async (req, reply) => {
    const id = orderId(req);
    const adapter = SHOP_PROVIDERS.test;
    const v = adapter.verify({ orderId: id }, { db, adminId: req.account!.id });
    if ('reject' in v) return reply.code(400).send({ error: 'bad_request', message: v.reject });
    const r = completeOrder(db, v, { provider: adapter.id, by: `admin:${req.account!.id}` });
    logAdmin(db, req.account!.id, 'shop_test_complete', v.accountId, { order: id, ok: r.ok, already: r.already, status: r.status, error: r.error });
    if (!r.ok && !r.already) return reply.code(400).send({ error: 'bad_request', message: r.error ?? 'not completed', status: r.status });
    return r;
  });
  app.post('/api/v1/admin/shop/orders/:n/refund', { ...pre, ...cancelBody }, async (req, reply) => {
    const id = orderId(req);
    const reason = ((req.body as { reason?: string } | null)?.reason ?? '').trim();
    const r = refundOrder(db, id, { by: `admin:${req.account!.id}`, reason });
    logAdmin(db, req.account!.id, 'shop_refund', orderById(db, id)?.account_id, { order: id, reason, ok: r.ok, already: r.already });
    if (!r.ok) return reply.code(400).send({ error: 'bad_request', message: r.error });
    return r;
  });
  app.post('/api/v1/admin/shop/orders/:n/cancel', pre, async (req, reply) => {
    const id = orderId(req);
    const r = cancelOrder(db, id, { by: `admin:${req.account!.id}` });
    logAdmin(db, req.account!.id, 'shop_cancel', orderById(db, id)?.account_id, { order: id, ok: r.ok });
    if (!r.ok) return reply.code(400).send({ error: 'bad_request', message: r.error });
    return r;
  });

  registerAdminPanel(app, db, cfg, { ...x, logAdmin, accountId: idOf });

  app.get('/api/v1/admin/log', pre, async () => ({ rows: db.prepare('SELECT id, ts, admin_id, action, target, detail FROM admin_log ORDER BY id DESC LIMIT 200').all() }));
}
