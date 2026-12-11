/**
 * Server-authoritative game state (stage 2): the account's profile lives here and only changes through
 * commands (engine.ts). Routes:
 *   GET  /api/v1/state          the client view (secrets redacted) + revision
 *   POST /api/v1/state/new      start a fresh online game (account without a profile)
 *   POST /api/v1/state/import   one-time import of a local save (importSave.ts)
 *   POST /api/v1/cmd            apply one command {cmd, args, baseRev} with an Idempotency-Key header
 */
import type { FastifyInstance, FastifyReply } from 'fastify';
import type { Config } from './config.js';
import type { DB } from './db.js';
import { currentView, runCommand, type Engine } from './engine.js';
import { checkImport } from './importSave.js';
import { signal, writeLedger, snap } from './ledger.js';
import { PoolBusy } from './pool.js';
import { insertProfile, loadRow, newServerProfile, normalise } from './store.js';
import { SIM } from './commands.js';
import { viewJson } from './view.js';

const KEY_RE = /^[A-Za-z0-9_-]{8,100}$/;

/** per-account token bucket for commands (the IP limit in app.ts is the outer fence) */
class Buckets {
  private m = new Map<string, { n: number; t: number; flagged: number }>();
  constructor(private perMin: number) {}
  take(key: string, now = Date.now()): { ok: boolean; firstOver: boolean } {
    const b = this.m.get(key) ?? { n: this.perMin, t: now, flagged: 0 };
    b.n = Math.min(this.perMin, b.n + ((now - b.t) / 60_000) * this.perMin);
    b.t = now;
    this.m.set(key, b);
    if (b.n >= 1) { b.n -= 1; return { ok: true, firstOver: false }; }
    const firstOver = now - b.flagged > 60_000;
    if (firstOver) b.flagged = now;
    return { ok: false, firstOver };
  }
  sweep(now = Date.now()) { for (const [k, b] of this.m) if (now - b.t > 600_000) this.m.delete(k); }
}

export function registerState(app: FastifyInstance, db: DB, cfg: Config, engine: Engine, ipHashOf: (req: never) => string) {
  const buckets = new Buckets(cfg.rate.cmdPerMin);
  const timer = setInterval(() => buckets.sweep(), 300_000);
  timer.unref();
  app.addHook('onClose', async () => clearInterval(timer));

  const sendView = (reply: FastifyReply, code: number, rev: number, view: string, extra: Record<string, unknown> = {}) => {
    reply.header('cache-control', 'no-store');
    const more = Object.keys(extra).length ? ',' + JSON.stringify(extra).slice(1, -1) : '';
    return reply.code(code).type('application/json; charset=utf-8')
      .send(`{"rev":${rev},"serverTime":${Date.now()},"sim":${JSON.stringify(SIM)},"profile":${view}${more}}`);
  };

  app.get('/api/v1/state', { preHandler: app.requireAccount }, async (req, reply) => {
    const v = currentView(db, req.account!.id);
    if (!v) return reply.code(404).send({ error: 'no_profile', message: 'no online profile yet' });
    return sendView(reply, 200, v.rev, v.view);
  });

  app.post('/api/v1/state/new', {
    preHandler: app.requireAccount,
    schema: { body: { type: 'object', additionalProperties: false, properties: {} } },
  }, async (req, reply) => {
    const id = req.account!.id;
    const now = Date.now();
    const out = db.transaction(() => {
      if (loadRow(db, id)) return undefined;
      const p = newServerProfile();
      normalise(p, now);
      insertProfile(db, id, p, 'new', now);
      writeLedger(db, { account: id, cmd: 'new', ok: true, revAfter: 1, after: snap(p), ipHash: ipHashOf(req as never), ts: now });
      return p;
    })();
    if (!out) return reply.code(409).send({ error: 'exists', message: 'this account already has an online profile' });
    req.log.info({ account: id }, 'online profile created');
    return sendView(reply, 201, 1, viewJson(out, id));
  });

  app.post('/api/v1/state/import', {
    preHandler: app.requireAccount,
    bodyLimit: cfg.saveMaxBytes + 16_384,
    config: { rateLimit: { max: cfg.rate.importPerHour, timeWindow: '1 hour', keyGenerator: req => ipHashOf(req as never) } },
    schema: {
      body: {
        type: 'object', required: ['schema', 'data'], additionalProperties: false,
        properties: { schema: { type: 'integer' }, data: { type: 'object' } },
      },
    },
  }, async (req, reply) => {
    const id = req.account!.id;
    const ipHash = ipHashOf(req as never);
    if (!cfg.allowImport) return reply.code(403).send({ error: 'import_closed', message: 'ปิดการย้ายเซฟจากเครื่องแล้ว — เริ่มบัญชีออนไลน์ใหม่ได้เลย' });
    const { schema, data } = req.body as { schema: number; data: unknown };
    if (Buffer.byteLength(JSON.stringify(data)) > cfg.saveMaxBytes) return reply.code(413).send({ error: 'too_large', message: 'save too large' });
    if (loadRow(db, id)) return reply.code(409).send({ error: 'exists', message: 'this account already has an online profile' });
    const r = checkImport(data, schema);
    if (!r.ok || !r.profile) {
      signal(db, 'import_rejected', { account: id, ipHash, detail: r.errors.slice(0, 5) });
      writeLedger(db, { account: id, cmd: 'import', ok: false, ipHash, note: r.errors.slice(0, 5).join('; ') });
      return reply.code(422).send({ error: 'import_rejected', message: 'ย้ายเซฟไม่ได้: ' + (r.errors[0] ?? 'ข้อมูลไม่ถูกต้อง'), details: r.errors });
    }
    const p = r.profile;
    const now = Date.now();
    const done = db.transaction(() => {
      if (loadRow(db, id)) return 'exists';
      const dup = db.prepare(`SELECT account_id FROM imports WHERE fingerprint IN (${r.fingerprints.map(() => '?').join(',')})`).get(...r.fingerprints) as { account_id: string } | undefined;
      if (dup) return 'duplicate';
      normalise(p, now);
      insertProfile(db, id, p, 'import', now);
      for (const f of r.fingerprints) db.prepare('INSERT INTO imports (fingerprint, account_id, created_at) VALUES (?, ?, ?)').run(f, id, now);
      writeLedger(db, { account: id, cmd: 'import', ok: true, revAfter: 1, after: snap(p), ref: r.fingerprints[0], ipHash, ts: now,
        note: [`dropped writs ${r.dropped.writs}`, ...r.notes].join('; ') });
      if (r.notes.length) signal(db, 'import_soft', { account: id, ipHash, detail: r.notes });
      return 'ok';
    })();
    if (done === 'exists') return reply.code(409).send({ error: 'exists', message: 'this account already has an online profile' });
    if (done === 'duplicate') {
      signal(db, 'import_rejected', { account: id, ipHash, detail: ['duplicate'] });
      return reply.code(409).send({ error: 'already_imported', message: 'เซฟนี้ถูกย้ายขึ้นออนไลน์ไปแล้ว' });
    }
    req.log.info({ account: id, dropped: r.dropped, notes: r.notes }, 'local save imported');
    return sendView(reply, 201, 1, viewJson(p, id), { dropped: r.dropped });
  });

  app.post('/api/v1/cmd', {
    preHandler: app.requireAccount,
    bodyLimit: 32_768,
    schema: {
      body: {
        type: 'object', required: ['cmd', 'args', 'baseRev'], additionalProperties: false,
        properties: { cmd: { type: 'string', maxLength: 40 }, args: { type: 'object' }, baseRev: { type: 'integer', minimum: 0 } },
      },
      headers: { type: 'object', required: ['idempotency-key'], properties: { 'idempotency-key': { type: 'string', maxLength: 100 } } },
    },
  }, async (req, reply) => {
    const id = req.account!.id;
    const ipHash = ipHashOf(req as never);
    const key = req.headers['idempotency-key'] as string;
    if (!KEY_RE.test(key)) return reply.code(400).send({ error: 'bad_request', message: 'Idempotency-Key: 8-100 of [A-Za-z0-9_-]' });
    const lim = buckets.take(id);
    if (!lim.ok) {
      if (lim.firstOver) signal(db, 'flood', { account: id, ipHash, detail: { perMin: cfg.rate.cmdPerMin } });
      reply.header('retry-after', '5');
      return reply.code(429).send({ error: 'rate_limited', message: 'คำสั่งถี่เกินไป ลองใหม่อีกครู่' });
    }
    const { cmd, args, baseRev } = req.body as { cmd: string; args: unknown; baseRev: number };
    const t0 = performance.now();
    try {
      const a = await runCommand(engine, { account: id, ipHash, cmd, args, baseRev, key });
      req.log.info({ account: id, cmd, status: a.status, ok: a.body.ok, rev: a.body.rev, replay: a.replay || undefined, ms: Math.round(performance.now() - t0) }, 'command');
      if (a.replay) reply.header('idempotent-replay', 'true');
      reply.header('cache-control', 'no-store');
      return reply.code(a.status).send(a.body);
    } catch (err) {
      if (err instanceof PoolBusy) { reply.header('retry-after', '2'); return reply.code(503).send({ error: 'busy', message: 'เซิร์ฟเวอร์กำลังตรวจผลการต่อสู้จำนวนมาก ลองใหม่อีกครู่' }); }
      throw err;
    }
  });
}
