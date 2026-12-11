/**
 * Owner / support operations (used by the admin CLI, src/admin.ts). Every change is written to the ledger
 * as admin:<action> so a ban or an unban is as auditable as a trade.
 */
import type { DB } from './db.js';
import { ledgerOf, writeLedger } from './ledger.js';
import { openHolds } from './escrow.js';
import { guildOnBan } from './guild.js';

export interface AccountRow { id: string; kind: string; created_at: number; last_seen: number; banned: number; ban_reason: string | null; banned_at: number | null; ip_hash: string | null }
const account = (db: DB, id: string) => db.prepare('SELECT id, kind, created_at, last_seen, banned, ban_reason, banned_at, ip_hash FROM accounts WHERE id = ?').get(id) as AccountRow | undefined;

export function ban(db: DB, id: string, reason: string, opts: { ip?: boolean; now?: number } = {}) {
  const now = opts.now ?? Date.now();
  if (!reason.trim()) throw new Error('a reason is required');
  return db.transaction(() => {
    const a = account(db, id);
    if (!a) throw new Error(`no account ${id}`);
    db.prepare('UPDATE accounts SET banned = 1, ban_reason = ?, banned_at = ? WHERE id = ?').run(reason, now, id);
    // signed-in devices are cut off at once (requireAccount also refuses banned accounts)
    const sessions = db.prepare('DELETE FROM sessions WHERE account_id = ?').run(id).changes;
    // out of its guild at once (a leader's guild passes to the next in line; alone, it is disbanded)
    const guild = guildOnBan(db, id, now).guild;
    let ip: string | undefined;
    if (opts.ip && a.ip_hash) { banIp(db, a.ip_hash, `with account ${id}: ${reason}`, now); ip = a.ip_hash; }
    writeLedger(db, { account: id, cmd: 'admin:ban', ok: true, note: reason, args: { ip: !!ip }, ts: now });
    return { id, banned: true, reason, sessionsClosed: sessions, ipBanned: ip ?? null, leftGuild: guild };
  })();
}

export function unban(db: DB, id: string, note = '', now = Date.now()) {
  return db.transaction(() => {
    if (!account(db, id)) throw new Error(`no account ${id}`);
    db.prepare('UPDATE accounts SET banned = 0, ban_reason = NULL, banned_at = NULL WHERE id = ?').run(id);
    writeLedger(db, { account: id, cmd: 'admin:unban', ok: true, note, ts: now });
    return { id, banned: false };
  })();
}

export function banIp(db: DB, ipHash: string, reason: string, now = Date.now()) {
  if (!/^[0-9a-f]{32}$/.test(ipHash)) throw new Error('expected a 32-hex IP hash (see `account <id>`)');
  db.prepare('INSERT OR REPLACE INTO ip_bans (ip_hash, reason, created_at) VALUES (?, ?, ?)').run(ipHash, reason, now);
  writeLedger(db, { account: `ip:${ipHash}`, cmd: 'admin:ban-ip', ok: true, note: reason, ts: now });
  return { ipHash, banned: true };
}
export function unbanIp(db: DB, ipHash: string, now = Date.now()) {
  const n = db.prepare('DELETE FROM ip_bans WHERE ip_hash = ?').run(ipHash).changes;
  writeLedger(db, { account: `ip:${ipHash}`, cmd: 'admin:unban-ip', ok: n > 0, ts: now });
  return { ipHash, banned: false, existed: n > 0 };
}

/** everything the owner needs to decide about an account */
export function accountInfo(db: DB, id: string) {
  const a = account(db, id);
  if (!a) throw new Error(`no account ${id}`);
  const prof = db.prepare('SELECT rev, origin, created_at, updated_at, highest_floor, length(data) AS bytes FROM profiles WHERE account_id = ?').get(id);
  const signals = db.prepare('SELECT kind, COUNT(*) AS n, MAX(ts) AS last FROM signals WHERE account_id = ? GROUP BY kind ORDER BY n DESC').all(id);
  const sameIp = a.ip_hash ? (db.prepare('SELECT id, created_at, banned FROM accounts WHERE ip_hash = ? AND id != ? ORDER BY created_at DESC LIMIT 20').all(a.ip_hash, id)) : [];
  const ipBanned = a.ip_hash ? !!db.prepare('SELECT 1 FROM ip_bans WHERE ip_hash = ?').get(a.ip_hash) : false;
  const commands = db.prepare('SELECT COUNT(*) AS n, SUM(ok = 0) AS rejected FROM ledger WHERE account_id = ?').get(id);
  return { account: a, ipBanned, profile: prof ?? null, commands, signals, sameIp, holds: openHolds(db, id) };
}

export const ledger = (db: DB, id: string, limit = 50) => ledgerOf(db, id, Math.min(1000, Math.max(1, limit)));

/** signals, newest first; optionally one account / one kind; plus the accounts with the most signals */
export function signals(db: DB, o: { account?: string; kind?: string; limit?: number; sinceMs?: number } = {}) {
  const since = o.sinceMs ?? 0;
  const where = ['ts >= ?'];
  const args: unknown[] = [since];
  if (o.account) { where.push('account_id = ?'); args.push(o.account); }
  if (o.kind) { where.push('kind = ?'); args.push(o.kind); }
  const rows = db.prepare(`SELECT id, ts, account_id, ip_hash, kind, detail FROM signals WHERE ${where.join(' AND ')} ORDER BY id DESC LIMIT ?`).all(...args, Math.min(1000, o.limit ?? 50));
  const top = db.prepare(`SELECT account_id, kind, COUNT(*) AS n FROM signals WHERE ts >= ? AND account_id IS NOT NULL GROUP BY account_id, kind ORDER BY n DESC LIMIT 20`).all(since);
  return { rows, top };
}
