/**
 * "ติดต่อทีมงาน": a player writes to the team, an admin answers from the admin panel. One thread per account.
 * Plain text only; the pages show it with textContent.
 */
import type { FastifyInstance } from 'fastify';
import type { DB } from './db.js';

export const SUPPORT_MAX = 1000;
const PER_HOUR = 5;
const PER_DAY = 20;
export interface SupportMsg { id: number; ts: number; dir: 'in' | 'out'; body: string }

/** trim, drop control characters (keep line breaks), cap the length */
export function cleanBody(v: unknown): string | undefined {
  if (typeof v !== 'string') return undefined;
  // eslint-disable-next-line no-control-regex
  const s = v.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, '').replace(/\n{3,}/g, '\n\n').trim();
  return s && s.length <= SUPPORT_MAX ? s : undefined;
}

export const thread = (db: DB, account: string, limit = 50): SupportMsg[] =>
  (db.prepare('SELECT id, ts, dir, body FROM support_messages WHERE account_id = ? ORDER BY id DESC LIMIT ?').all(account, limit) as SupportMsg[]).reverse();

export function addMessage(db: DB, account: string, dir: 'in' | 'out', body: string, adminId?: string, now = Date.now()): SupportMsg {
  const r = db.prepare('INSERT INTO support_messages (account_id, ts, dir, body, admin_id) VALUES (?, ?, ?, ?, ?)').run(account, now, dir, body, adminId ?? null);
  return { id: Number(r.lastInsertRowid), ts: now, dir, body };
}

export function registerSupport(app: FastifyInstance, db: DB) {
  app.get('/api/v1/support', { preHandler: app.requireAccount }, async (req, reply) => {
    const id = req.account!.id;
    db.prepare("UPDATE support_messages SET seen = 1 WHERE account_id = ? AND dir = 'out' AND seen = 0").run(id);
    reply.header('cache-control', 'no-store');
    return { messages: thread(db, id), max: SUPPORT_MAX };
  });
  app.post('/api/v1/support', {
    preHandler: app.requireAccount,
    schema: { body: { type: 'object', required: ['body'], properties: { body: { type: 'string', maxLength: SUPPORT_MAX * 2 } } } },
  }, async (req, reply) => {
    const id = req.account!.id;
    const body = cleanBody((req.body as { body: string }).body);
    if (!body) return reply.code(400).send({ error: 'bad_request', message: `ข้อความต้องยาว 1–${SUPPORT_MAX} ตัวอักษร` });
    const now = Date.now();
    const n = db.prepare("SELECT SUM(ts > ?) AS h, COUNT(*) AS d FROM support_messages WHERE account_id = ? AND dir = 'in' AND ts > ?")
      .get(now - 3_600_000, id, now - 86_400_000) as { h: number | null; d: number };
    if ((n.h ?? 0) >= PER_HOUR || n.d >= PER_DAY) return reply.code(429).send({ error: 'rate_limited', message: 'ส่งข้อความบ่อยเกินไป ลองใหม่ภายหลัง' });
    return reply.code(201).send({ message: addMessage(db, id, 'in', body, undefined, now) });
  });
}
