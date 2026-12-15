/**
 * คูปอง / โค้ดของขวัญ (migration 23). The owner makes a code in the admin panel; a player types it in the mailbox
 * (POST /api/v1/coupon/redeem {code}) and the reward arrives as system mail, claimed from the mailbox like any other
 * (mail.ts deliverSystemMail: the same ledger row + faucet book as the team's mail, faucet name 'coupon').
 *
 * One transaction decides everything: the coupon is on, inside its time window, the account is young enough (when the
 * coupon is for new accounts), the account has not redeemed it (coupon_redeems' primary key is that rule), and a
 * conditional UPDATE (`used < max_uses`) takes a use. better-sqlite3 transactions are synchronous, so two simultaneous
 * redeems of the last use are serialised: exactly one wins.
 *
 * What a player is told: "ใช้โค้ดนี้ไม่ได้" for every kind of failure (no such code, off, not started, expired, used up,
 * too old an account) so a code cannot be probed, except "ใช้โค้ดนี้ไปแล้ว" for a code this account already redeemed.
 * Tries are limited per account and per IP, and repeated wrong codes leave a `coupon_guess` signal.
 */
import type { FastifyInstance } from 'fastify';
import { randomInt } from 'node:crypto';
import type { Config } from './config.js';
import type { DB } from './db.js';
import { clientIp } from './net.js';
import { signal } from './ledger.js';
import { cleanGiftItems, cleanMailRes, deliverSystemMail, type GiftItem } from './mail.js';

const DAY = 86_400_000;
export const COUPON = { codeMin: 4, codeMax: 24, tryPerMin: 5, guessEvery: 5, guessWindowMs: 600_000 } as const;
export const NO_CODE = 'ใช้โค้ดนี้ไม่ได้';
export const USED_CODE = 'ใช้โค้ดนี้ไปแล้ว';
const CODE = /^[A-Z0-9]{4,24}$/;
/** the form a code is stored and compared in: upper-case, spaces and dashes (typing aids) dropped */
export const normaliseCode = (raw: string) => raw.normalize('NFKC').toUpperCase().replace(/[\s-]/g, '');
export const validCode = (c: string) => CODE.test(c);
/** a random code without look-alike characters (0/O, 1/I) */
export function randomCode(len = 10): string {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let i = 0; i < len; i++) s += abc[randomInt(abc.length)];
  return s;
}

export interface CouponRow {
  id: number; code: string; title: string; body: string; res: string; items: string; max_uses: number; used: number; starts_at: number | null; expires_at: number | null;
  new_accounts_days: number | null; enabled: number; created_by: string; created_at: number;
}
export interface CouponInput {
  code?: string; title: string; body?: string; res?: Record<string, number>; items?: unknown; maxUses?: number; startsAt?: number | null; expiresAt?: number | null;
  newAccountsDays?: number | null; enabled?: boolean;
}

export function createCoupon(db: DB, adminId: string, i: CouponInput, now = Date.now()): CouponRow {
  const code = i.code === undefined || i.code === '' ? randomCode() : normaliseCode(i.code);
  if (!validCode(code)) throw new Error(`โค้ดต้องเป็น A-Z หรือ 0-9 ยาว ${COUPON.codeMin}-${COUPON.codeMax} ตัว`);
  const res = cleanMailRes(i.res);
  const items = cleanGiftItems(i.items);
  if (!Object.keys(res).length && !items.length) throw new Error('คูปองต้องมีของแนบอย่างน้อย 1 อย่าง');
  const title = i.title.trim(), body = (i.body ?? '').trim();
  if (!title) throw new Error('ต้องมีหัวเรื่อง');
  if (i.startsAt && i.expiresAt && i.expiresAt <= i.startsAt) throw new Error('เวลาหมดอายุต้องหลังเวลาเริ่ม');
  if (db.prepare('SELECT 1 FROM coupons WHERE code = ?').get(code)) throw new Error('มีโค้ดนี้อยู่แล้ว');
  const r = db.prepare(`INSERT INTO coupons (code, title, body, res, items, max_uses, starts_at, expires_at, new_accounts_days, enabled, created_by, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .run(code, title.slice(0, 120), body.slice(0, 1000), JSON.stringify(res), JSON.stringify(items), i.maxUses ?? 0, i.startsAt ?? null, i.expiresAt ?? null, i.newAccountsDays ?? null, i.enabled === false ? 0 : 1, adminId, now);
  return db.prepare('SELECT * FROM coupons WHERE id = ?').get(Number(r.lastInsertRowid)) as CouponRow;
}
export const listCoupons = (db: DB) => db.prepare('SELECT * FROM coupons ORDER BY id DESC LIMIT 500').all() as CouponRow[];
export const setCouponEnabled = (db: DB, id: number, on: boolean) => db.prepare('UPDATE coupons SET enabled = ? WHERE id = ?').run(on ? 1 : 0, id).changes === 1;
export const couponRedeemers = (db: DB, id: number) =>
  db.prepare('SELECT account_id, ts, ip_hash FROM coupon_redeems WHERE coupon_id = ? ORDER BY ts DESC LIMIT 500').all(id) as { account_id: string; ts: number; ip_hash: string | null }[];

export type Redeem = { ok: true; title: string } | { ok: false; code: number; error: string; message: string };
const refuse = (error = 'coupon_unusable', message = NO_CODE, code = 400): Redeem => ({ ok: false, code, error, message });

/** the whole decision, one transaction (see the header) */
export function redeemCoupon(db: DB, account: { id: string; created_at: number }, ipHash: string | null, raw: string, now = Date.now()): Redeem {
  const code = normaliseCode(raw);
  if (!validCode(code)) return refuse();
  return db.transaction((): Redeem => {
    const c = db.prepare('SELECT * FROM coupons WHERE code = ?').get(code) as CouponRow | undefined;
    if (!c || !c.enabled) return refuse();
    if ((c.starts_at && now < c.starts_at) || (c.expires_at && now >= c.expires_at)) return refuse();
    if (c.new_accounts_days != null && now - account.created_at > c.new_accounts_days * DAY) return refuse();
    if (db.prepare('SELECT 1 FROM coupon_redeems WHERE coupon_id = ? AND account_id = ?').get(c.id, account.id)) return refuse('coupon_used', USED_CODE, 409);
    if (!db.prepare('SELECT 1 FROM profiles WHERE account_id = ?').get(account.id)) return refuse('no_profile', 'ใช้โค้ดได้กับบัญชีที่เล่นออนไลน์บนเซิร์ฟเวอร์เท่านั้น', 409);
    if (db.prepare('UPDATE coupons SET used = used + 1 WHERE id = ? AND (max_uses = 0 OR used < max_uses)').run(c.id).changes !== 1) return refuse();
    db.prepare('INSERT INTO coupon_redeems (coupon_id, account_id, ts, ip_hash) VALUES (?, ?, ?, ?)').run(c.id, account.id, now, ipHash);
    deliverSystemMail(db, [account.id], { title: c.title, body: c.body, res: JSON.parse(c.res) as Record<string, number>, items: JSON.parse(c.items || '[]') as GiftItem[], ref: `coupon:${c.id}`, ledgerCmd: 'coupon:redeem', faucet: 'coupon', label: `coupon ${c.code}` }, now);
    return { ok: true, title: c.title };
  })();
}

export function registerCoupons(app: FastifyInstance, db: DB, cfg: Config, ipHashOf: (req: never) => string) {
  const tries = new Map<string, number[]>();   // account -> times of its recent tries
  const wrong = new Map<string, { n: number; since: number }>();
  app.post('/api/v1/coupon/redeem', {
    preHandler: app.requireAccount,
    bodyLimit: 1_024,
    config: { rateLimit: { max: COUPON.tryPerMin, timeWindow: '1 minute', keyGenerator: (req: Parameters<typeof clientIp>[0]) => `coupon:${clientIp(req, cfg)}` } },
    schema: { body: { type: 'object', required: ['code'], additionalProperties: false, properties: { code: { type: 'string', maxLength: 64 } } } },
  }, async (req, reply) => {
    reply.header('cache-control', 'no-store');
    const a = req.account!;
    const now = Date.now();
    const recent = (tries.get(a.id) ?? []).filter(t => t > now - 60_000);
    if (recent.length >= COUPON.tryPerMin) {
      tries.set(a.id, recent);
      return reply.code(429).send({ error: 'rate_limited', message: 'ลองโค้ดบ่อยเกินไป รอสักครู่แล้วลองใหม่' });
    }
    recent.push(now);
    tries.set(a.id, recent);
    if (tries.size > 5000) for (const [k, v] of tries) if (!v.some(t => t > now - 60_000)) tries.delete(k);
    const ip = ipHashOf(req as never);
    const r = redeemCoupon(db, a, ip, (req.body as { code: string }).code, now);
    if (r.ok) { wrong.delete(a.id); return { ok: true, message: `ได้รับของขวัญ "${r.title}" แล้ว — ไปรับที่กล่องจดหมาย`, title: r.title }; }
    if (r.error === 'coupon_unusable') {
      const w = wrong.get(a.id);
      const cur = !w || w.since < now - COUPON.guessWindowMs ? { n: 0, since: now } : w;
      cur.n++;
      wrong.set(a.id, cur);
      if (cur.n % COUPON.guessEvery === 0) signal(db, 'coupon_guess', { account: a.id, ipHash: ip, detail: { wrong: cur.n, windowMin: COUPON.guessWindowMs / 60_000 } });
    }
    return reply.code(r.code).send({ error: r.error, message: r.message });
  });
}
