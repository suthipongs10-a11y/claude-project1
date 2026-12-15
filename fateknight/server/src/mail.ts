/**
 * กล่องจดหมาย (mailbox; docs/MARKET_TH.md). Everything the market, the buy orders and the hire board deliver arrives
 * here as mail with attachments, and the team can send system mail. The player claims it into the profile:
 *
 *   mailClaim {id} / mailClaimAll {}   commands (engine.ts): one transaction that credits the profile (rev + 1), stamps
 *                                      the mail claimed and writes the ledger row, so a mail is claimed exactly once
 *   GET /api/v1/mail                   the list (marks notices read)       GET /api/v1/mail/count   the badge
 *
 * Mail lives MAIL_DAYS days. Unclaimed attachments of expired mail never vanish silently: the sweep moves them to
 * the 'mail_expired' sink and writes a ledger line for the owner (a writ handed back expires with it; it is not a
 * countable asset).
 */
import type { FastifyInstance } from 'fastify';
import type { DB } from './db.js';
import type { CmdDef, Outcome } from './commands.js';
import { credit, type Assets } from './escrow.js';
import { emptyAssets, fromFaucet, isEmptyAssets, isResKey, toSink } from './econ.js';
import { writeLedger } from './ledger.js';
import { int, none, obj } from './schema.js';
import { ITEMS, Q, RNG } from './shared.js';
import type { Item, Profile, Writ } from './shared.js';

export const MAIL = { days: 30, listMax: 100, claimAllMax: 50, keepClaimedDays: 7 } as const;
const DAY = 86_400_000;

export interface MailRow {
  id: number; account_id: string; ts: number; kind: string; title: string; body: string; assets: string | null; writ: string | null;
  ref: string | null; read_at: number | null; claimed_at: number | null; expires_at: number; expired_at: number | null;
}
/** what the player sees of a mail (a returned writ as a short summary, never raw) */
export interface MailView {
  id: number; ts: number; kind: string; title: string; body: string; assets: Assets | null;
  writ: { title: string; rank: string; attemptsLeft: number; expiresAt: number } | null;
  read: boolean; claimed: boolean; expiresAt: number;
}

export interface MailInput { kind: string; title: string; body: string; assets?: Assets; writ?: Writ; ref?: string }
/** put a mail in `to`'s box (inside the caller's transaction) */
export function sendMail(db: DB, to: string, m: MailInput, now: number): number {
  const a = m.assets && !isEmptyAssets(m.assets) ? m.assets : undefined;
  const r = db.prepare('INSERT INTO mail (account_id, ts, kind, title, body, assets, writ, ref, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .run(to, now, m.kind, m.title.slice(0, 120), m.body.slice(0, 1000), a ? JSON.stringify(a) : null, m.writ ? JSON.stringify(m.writ) : null, m.ref ?? null, now + MAIL.days * DAY);
  return Number(r.lastInsertRowid);
}

const viewOf = (r: MailRow): MailView => {
  const w = r.writ ? JSON.parse(r.writ) as Writ : undefined;
  return {
    id: r.id, ts: r.ts, kind: r.kind, title: r.title, body: r.body, assets: r.assets ? JSON.parse(r.assets) as Assets : null,
    writ: w ? { title: Q.writTitle(w), rank: Q.writRank(w), attemptsLeft: w.attemptsLeft, expiresAt: w.expiresAt } : null,
    read: !!r.read_at, claimed: !!r.claimed_at, expiresAt: r.expires_at,
  };
};
const hasAttachment = (r: Pick<MailRow, 'assets' | 'writ'>) => !!(r.assets || r.writ);

/** the box: unclaimed first (newest first), then what was claimed in the last few days */
export function mailList(db: DB, account: string, now: number): MailView[] {
  const rows = db.prepare(`SELECT * FROM mail WHERE account_id = ? AND expired_at IS NULL AND expires_at > ?
      AND (claimed_at IS NULL OR claimed_at > ?) ORDER BY (claimed_at IS NULL) DESC, id DESC LIMIT ?`)
    .all(account, now, now - MAIL.keepClaimedDays * DAY, MAIL.listMax) as MailRow[];
  return rows.map(viewOf);
}
/** the badge: attachments waiting + notices not read yet */
export function mailCount(db: DB, account: string, now: number): { unclaimed: number; unread: number } {
  const r = db.prepare(`SELECT SUM(claimed_at IS NULL AND (assets IS NOT NULL OR writ IS NOT NULL)) AS c,
      SUM(read_at IS NULL AND claimed_at IS NULL) AS u FROM mail WHERE account_id = ? AND expired_at IS NULL AND expires_at > ?`).get(account, now) as { c: number | null; u: number | null };
  return { unclaimed: r.c ?? 0, unread: r.u ?? 0 };
}

/** credit mail attachments into `p` (the engine's copy); returns what came in, for the message */
function claimInto(db: DB, account: string, p: Profile, rows: MailRow[], now: number): { n: number; got: Assets; writs: string[] } {
  const got = emptyAssets();
  const writs: string[] = [];
  const q = Q.questSave(p);
  for (const r of rows) {
    if (r.assets) {
      const a = JSON.parse(r.assets) as Assets;
      for (const k of Object.keys(a.res)) if (!isResKey(k)) delete a.res[k]; // never a key the profile does not have
      credit(p, a);
      for (const [k, n] of Object.entries(a.res)) got.res[k] = (got.res[k] ?? 0) + n;
      for (const [k, n] of Object.entries(a.stones)) got.stones[k] = (got.stones[k] ?? 0) + n;
      for (const [k, n] of Object.entries(a.rarityStones)) got.rarityStones[k] = (got.rarityStones[k] ?? 0) + n;
      got.items.push(...a.items);
    }
    if (r.writ) {
      const w = JSON.parse(r.writ) as Writ;
      if (!q.held.some(h => h.id === w.id)) { q.held.push(w); writs.push(Q.writTitle(w)); }
    }
    const c = db.prepare('UPDATE mail SET claimed_at = ?, read_at = COALESCE(read_at, ?) WHERE id = ? AND account_id = ? AND claimed_at IS NULL AND expired_at IS NULL').run(now, now, r.id, account);
    if (c.changes !== 1) throw new Error('mail claimed twice');
  }
  return { n: rows.length, got, writs };
}

const RES_TH: Record<string, string> = { gold: 'Gold', shards: 'หินวิญญาณ', crystals: 'Soul Crystal', expCrystals: 'EXP Crystal', ore: 'แร่', recallSeals: 'Recall Seal',
  fateStones: 'Fate Stone', bossCore: 'แก่นจ้าวหนาม', oreRare: 'แร่โอริเดียน', oreStar: 'แร่ดาวตก', smithCharm: 'ยันต์ช่างตีเหล็ก', arenaCoin: 'เหรียญอารีน่า', arenaTicket: 'ตั๋วอารีน่า', legacy: 'Legacy Soul' };
export function assetsLine(a: Assets): string {
  const out: string[] = [];
  for (const [k, n] of Object.entries(a.res)) out.push(`${RES_TH[k] ?? k} ${n.toLocaleString('en-US')}`);
  for (const [k, n] of Object.entries(a.stones)) out.push(`หินตระกูล ${k} ×${n}`);
  for (const [k, n] of Object.entries(a.rarityStones)) out.push(`หินระดับ ${k} ×${n}`);
  if (a.items.length) out.push(a.items.length === 1 ? a.items[0].name : `อุปกรณ์ ${a.items.length} ชิ้น`);
  return out.join(', ');
}

const fail = (msg: string): Outcome => ({ ok: false, ret: { ok: false, msg } });
const due = (db: DB, account: string, now: number, ids?: number[]) =>
  (ids
    ? db.prepare(`SELECT * FROM mail WHERE account_id = ? AND id IN (${ids.map(() => '?').join(',')}) AND claimed_at IS NULL AND expired_at IS NULL AND expires_at > ?`).all(account, ...ids, now)
    : db.prepare('SELECT * FROM mail WHERE account_id = ? AND claimed_at IS NULL AND expired_at IS NULL AND expires_at > ? AND (assets IS NOT NULL OR writ IS NOT NULL) ORDER BY id LIMIT ?').all(account, now, MAIL.claimAllMax)) as MailRow[];

export const MAIL_COMMANDS: Record<string, CmdDef> = {
  /** รับของ: one mail's attachments into the profile (a notice is just marked read) */
  mailClaim: {
    args: obj({ id: int(1, Number.MAX_SAFE_INTEGER) }),
    run: (p, a: { id: number }, x) => {
      const rows = due(x.db, x.account, x.now, [a.id]);
      if (!rows.length) return fail('ไม่พบจดหมายนี้ หรือรับของไปแล้ว');
      const r = claimInto(x.db, x.account, p, rows, x.now);
      const line = [assetsLine(r.got), ...r.writs.map(t => `ใบภารกิจ "${t}" กลับเข้าแฟ้ม`)].filter(Boolean).join(' • ');
      return { ok: true, ret: { ok: true, msg: hasAttachment(rows[0]) ? `รับของแล้ว: ${line || '—'}` : 'อ่านแล้ว', claimed: 1 }, note: `mail claim #${a.id} ${line}` };
    },
  },
  /** รับทั้งหมด: every mail with attachments (up to MAIL.claimAllMax at once) */
  mailClaimAll: {
    args: none,
    run: (p, _a, x) => {
      const rows = due(x.db, x.account, x.now);
      if (!rows.length) return fail('ไม่มีของรอรับ');
      const r = claimInto(x.db, x.account, p, rows, x.now);
      const line = [assetsLine(r.got), ...r.writs.map(t => `ใบภารกิจ "${t}" กลับเข้าแฟ้ม`)].filter(Boolean).join(' • ');
      return { ok: true, ret: { ok: true, msg: `รับของจาก ${r.n} ฉบับ: ${line || '—'}`, claimed: r.n }, note: `mail claim all [${rows.map(m => m.id).join(',')}] ${line}` };
    },
  },
};

/**
 * Expiry: unclaimed attachments of mail past its date go to the 'mail_expired' sink, with a ledger line for the owner.
 * Runs from the 15-minute housekeeping (app.ts) and before every mailbox read. Returns how many expired.
 */
export function mailHousekeeping(db: DB, now: number): number {
  return db.transaction(() => {
    const rows = db.prepare('SELECT * FROM mail WHERE claimed_at IS NULL AND expired_at IS NULL AND expires_at <= ? LIMIT 500').all(now) as MailRow[];
    for (const r of rows) {
      db.prepare('UPDATE mail SET expired_at = ? WHERE id = ?').run(now, r.id);
      if (!hasAttachment(r)) continue;
      const a = r.assets ? JSON.parse(r.assets) as Assets : emptyAssets();
      toSink(db, 'mail_expired', a);
      const w = r.writ ? JSON.parse(r.writ) as Writ : undefined;
      writeLedger(db, { account: r.account_id, cmd: 'mail_expire', ok: true, ref: `mail:${r.id}`, ts: now,
        note: `sink mail_expired: ${assetsLine(a) || '—'}${w ? ` • writ ${w.id} dropped` : ''}${a.items.length ? ` • items ${a.items.map(i => i.id).join(',')}` : ''}` });
    }
    // claimed / expired mail is history after a while (the ledger keeps the record)
    db.prepare('DELETE FROM mail WHERE (claimed_at IS NOT NULL AND claimed_at < ?) OR (expired_at IS NOT NULL AND expired_at < ?)').run(now - 90 * DAY, now - 90 * DAY);
    return rows.length;
  })();
}

// ------------------------------------------------------------------ the team's system mail
/** resources the team may attach to a system mail (a faucet: written to the 'admin_mail' faucet and the ledger) */
export const ADMIN_MAIL_RES = ['gold', 'shards', 'crystals', 'expCrystals', 'ore', 'fateStones', 'bossCore', 'recallSeals', 'oreRare', 'oreStar', 'smithCharm', 'arenaCoin'] as const;
export interface AdminMail { to: string | 'all'; title: string; body: string; res?: Record<string, number>; items?: unknown }
/** validate an attachment against ADMIN_MAIL_RES (shared by admin mail and coupons) */
export function cleanMailRes(input: Record<string, number> | undefined): Record<string, number> {
  const res: Record<string, number> = {};
  for (const [k, n] of Object.entries(input ?? {})) {
    if (!(ADMIN_MAIL_RES as readonly string[]).includes(k)) throw new Error(`cannot attach ${k}`);
    if (!Number.isInteger(n) || n < 0 || n > 1e9) throw new Error(`bad amount ${k}`);
    if (n) res[k] = n;
  }
  return res;
}
/** an item the team attaches: rolled fresh for every recipient (tier from `floor`, the quality as asked, the slot when given) */
export interface GiftItem { floor: number; quality: number; slot?: string }
export const GIFT_ITEMS = { max: 5, floorMax: 80 } as const;
export function cleanGiftItems(input: unknown): GiftItem[] {
  if (input === undefined || input === null) return [];
  if (!Array.isArray(input) || input.length > GIFT_ITEMS.max) throw new Error(`แนบอุปกรณ์ได้ไม่เกิน ${GIFT_ITEMS.max} ชิ้น`);
  return input.map((x: Partial<GiftItem>) => {
    const floor = Number(x?.floor), quality = Number(x?.quality);
    if (!Number.isInteger(floor) || floor < 1 || floor > GIFT_ITEMS.floorMax) throw new Error('ชั้นของอุปกรณ์ต้องอยู่ระหว่าง 1 ถึง 80');
    if (!Number.isInteger(quality) || quality < 0 || quality > 5) throw new Error('คุณภาพอุปกรณ์ไม่ถูกต้อง');
    if (x.slot !== undefined && x.slot !== '' && !(ITEMS.SLOTS as string[]).includes(x.slot)) throw new Error('ช่องอุปกรณ์ไม่ถูกต้อง');
    return { floor, quality, ...(x.slot ? { slot: x.slot } : {}) };
  });
}
/** the item of one recipient: its own stream (mail ref + account + position + time), so no two recipients share a roll */
const rollGift = (g: GiftItem, seed: string): Item =>
  ITEMS.rollItem(new RNG.Rng(RNG.seedState(seed)), 'gift', g.floor, 'boss', g.slot as ITEMS.Slot | undefined, g.quality as ITEMS.Quality);

/**
 * The one path a team-made grant takes to a mailbox (system mail and coupons): a 'system' mail with the resources and
 * items attached, a ledger row per account naming the faucet, and the faucet's book. Call inside the caller's transaction.
 * Items get their real ids when the mail is claimed (escrow gives every incoming item a fresh id of the profile).
 */
export function deliverSystemMail(db: DB, accounts: string[], m: { title: string; body: string; res: Record<string, number>; items?: GiftItem[]; ref: string; ledgerCmd: string; faucet: 'admin_mail' | 'coupon'; label: string }, now: number): Assets {
  const total = emptyAssets();
  const gifts = m.items ?? [];
  for (const acc of accounts) {
    const a: Assets = { ...emptyAssets(), res: { ...m.res }, items: gifts.map((g, i) => rollGift(g, `gift|${m.ref}|${acc}|${i}|${now}`)) };
    const id = sendMail(db, acc, { kind: 'system', title: m.title, body: m.body, assets: a, ref: m.ref }, now);
    for (const [k, n] of Object.entries(m.res)) total.res[k] = (total.res[k] ?? 0) + n;
    total.items.push(...a.items);
    if (Object.keys(m.res).length || a.items.length) writeLedger(db, { account: acc, cmd: m.ledgerCmd, ok: true, ref: `mail:${id}`, ts: now, args: { res: m.res, ...(gifts.length ? { items: gifts } : {}) },
      note: `faucet ${m.faucet} (${m.label}): ${assetsLine(a)}${a.items.length ? ` • items ${a.items.map(it => `${it.name} T${it.tier} Q${it.quality}`).join(', ')}` : ''}` });
  }
  fromFaucet(db, m.faucet, total);
  return total;
}
export function adminSendMail(db: DB, adminId: string, m: AdminMail, now = Date.now()): { sent: number; faucet: Assets } {
  const res = cleanMailRes(m.res);
  const items = cleanGiftItems(m.items);
  return db.transaction(() => {
    const to = m.to === 'all'
      ? (db.prepare('SELECT p.account_id AS id FROM profiles p JOIN accounts a ON a.id = p.account_id WHERE a.banned = 0').pluck().all() as string[])
      : (db.prepare('SELECT account_id FROM profiles WHERE account_id = ?').pluck().all(m.to) as string[]);
    if (!to.length) throw new Error(m.to === 'all' ? 'no online profiles' : 'this account has no online profile');
    const total = deliverSystemMail(db, to, { title: m.title, body: m.body, res, items, ref: `admin:${adminId}`, ledgerCmd: 'admin:mail', faucet: 'admin_mail', label: `system mail from ${adminId}` }, now);
    return { sent: to.length, faucet: total };
  })();
}

// ------------------------------------------------------------------ routes
export function registerMail(app: FastifyInstance, db: DB) {
  const noProfile = { error: 'no_profile', message: 'กล่องจดหมายใช้ได้กับบัญชีที่เล่นออนไลน์บนเซิร์ฟเวอร์เท่านั้น' };
  const qHas = db.prepare('SELECT 1 FROM profiles WHERE account_id = ?');
  app.get('/api/v1/mail', { preHandler: app.requireAccount }, async (req, reply) => {
    const id = req.account!.id;
    reply.header('cache-control', 'no-store');
    if (!qHas.get(id)) return reply.code(409).send(noProfile);
    const now = Date.now();
    mailHousekeeping(db, now);
    const list = mailList(db, id, now);
    // opening the box reads the notices (mail without attachments)
    db.prepare('UPDATE mail SET read_at = ? WHERE account_id = ? AND read_at IS NULL AND assets IS NULL AND writ IS NULL').run(now, id);
    return { now, days: MAIL.days, mail: list };
  });
  app.get('/api/v1/mail/count', { preHandler: app.requireAccount }, async (req, reply) => {
    reply.header('cache-control', 'no-store');
    if (!qHas.get(req.account!.id)) return { unclaimed: 0, unread: 0, online: false };
    return { ...mailCount(db, req.account!.id, Date.now()), online: true };
  });
}
