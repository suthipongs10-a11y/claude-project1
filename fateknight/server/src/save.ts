/**
 * Cloud save: the whole client profile as one JSON blob per account, with a revision number.
 *
 * Optimistic concurrency: a PUT names the revision it was based on (baseRev). If the server has
 * moved on (another device saved), the write is rejected with 409 and the server copy, and the
 * client decides which one to keep (it keeps the one with more progress and backs up the other).
 * The server never silently overwrites a newer save.
 */
import type { FastifyInstance } from 'fastify';
import type { Config } from './config.js';
import type { DB } from './db.js';
import { summarise, validateProfile } from './validate.js';

const KEEP_HISTORY = 5;

interface SaveRow { rev: number; schema: number; data: string; updated_at: number }

export function registerSave(app: FastifyInstance, db: DB, cfg: Config) {
  const qGet = db.prepare('SELECT rev, schema, data, updated_at FROM saves WHERE account_id = ?');
  const qInsert = db.prepare('INSERT INTO saves (account_id, rev, schema, data, size, updated_at, highest_floor) VALUES (?, ?, ?, ?, ?, ?, ?)');
  const qUpdate = db.prepare('UPDATE saves SET rev = ?, schema = ?, data = ?, size = ?, updated_at = ?, highest_floor = ? WHERE account_id = ? AND rev = ?');
  const qHist = db.prepare('INSERT OR REPLACE INTO save_history (account_id, rev, data, updated_at) VALUES (?, ?, ?, ?)');
  const qTrim = db.prepare('DELETE FROM save_history WHERE account_id = ? AND rev <= ?');
  const qOnline = db.prepare('SELECT 1 FROM profiles WHERE account_id = ?');

  /** the stored blob is already JSON: splice it in instead of parse + re-stringify */
  const envelope = (r: SaveRow) => `{"rev":${r.rev},"schema":${r.schema},"updatedAt":${r.updated_at},"data":${r.data}}`;

  app.get('/api/v1/save', { preHandler: app.requireAccount }, async (req, reply) => {
    const r = qGet.get(req.account!.id) as SaveRow | undefined;
    reply.header('cache-control', 'no-store');
    if (!r) return { rev: 0, schema: null, updatedAt: null, data: null };
    return reply.type('application/json; charset=utf-8').send(envelope(r));
  });

  app.put('/api/v1/save', {
    preHandler: app.requireAccount,
    bodyLimit: cfg.saveMaxBytes + 16_384,
    config: {
      rateLimit: {
        max: cfg.rate.savePutPerMin, timeWindow: '1 minute',
        // per session token when present (one player behind a shared IP is not throttled by others)
        keyGenerator: req => req.headers.authorization ?? req.cookies?.fk_sid ?? req.ip,
      },
    },
    schema: {
      body: {
        type: 'object', required: ['baseRev', 'schema', 'data'],
        properties: { baseRev: { type: 'integer', minimum: 0 }, schema: { type: 'integer' }, data: { type: 'object' } },
      },
    },
  }, async (req, reply) => {
    // closed beta: the server owns every profile, a device never uploads a save (the client does not send this in that mode)
    if (cfg.onlineOnly) return reply.code(403).send({ error: 'online_only', message: 'this server is online-only: saves are not uploaded, changes go through /api/v1/cmd' });
    const { baseRev, schema, data } = req.body as { baseRev: number; schema: number; data: Record<string, unknown> };
    // stage 2: once an account is server-authoritative, a whole-save upload can never replace it
    if (qOnline.get(req.account!.id)) return reply.code(409).send({ error: 'authoritative', message: 'this account is played online: changes go through /api/v1/cmd' });
    const json = JSON.stringify(data);
    const size = Buffer.byteLength(json);
    if (size > cfg.saveMaxBytes) return reply.code(413).send({ error: 'too_large', message: `save is ${size} bytes, limit ${cfg.saveMaxBytes}` });
    const errs = validateProfile(data, schema);
    if (errs.length) return reply.code(422).send({ error: 'invalid_save', message: 'save failed validation', details: errs.slice(0, 10) });

    const id = req.account!.id;
    const now = Date.now();
    const { highestFloor } = summarise(data);
    const out = db.transaction(() => {
      const cur = qGet.get(id) as SaveRow | undefined;
      const curRev = cur?.rev ?? 0;
      if (baseRev !== curRev) return { conflict: cur };
      const rev = curRev + 1;
      if (!cur) qInsert.run(id, rev, schema, json, size, now, highestFloor);
      else {
        qHist.run(id, cur.rev, cur.data, cur.updated_at);
        qTrim.run(id, cur.rev - KEEP_HISTORY);
        qUpdate.run(rev, schema, json, size, now, highestFloor, id, curRev);
      }
      return { rev };
    })();
    if ('conflict' in out) {
      const c = out.conflict;
      req.log.info({ account: id, baseRev, serverRev: c?.rev ?? 0 }, 'save conflict');
      const server = c ? envelope(c) : 'null';
      return reply.code(409).type('application/json; charset=utf-8')
        .send(`{"error":"conflict","message":"server has a newer save","server":${server}}`);
    }
    return { rev: out.rev, updatedAt: now };
  });
}
