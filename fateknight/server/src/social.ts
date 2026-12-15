/**
 * The tower leaderboard and the world chat (docs/HUB_FEATURES_TH.md). Light endpoints, not commands: they never
 * change a profile, so they write no ledger rows and no idempotency rows, and a 5-second chat poll stays a single
 * indexed SELECT.
 *
 *   GET  /api/v1/board/tower           top BOARD.top by highest floor won ONLINE (ties: who got there first) + own rank;
 *                                      the top list is cached for BOARD.cacheMs, the own rank is one indexed COUNT
 *   GET  /api/v1/chat?since=&dt=       messages after id `since` (first call: the last CHAT.first), ids an admin deleted
 *                                      after time `dt`; `peek=1`: only the newest id (the closed dock's unread badge)
 *   POST /api/v1/chat {text, cid}      post (CHAT rules below); a retried post (same cid) is stored once
 *   POST /api/v1/chat/report {id, reason?}  report a message (stored with a copy of it for the admin CLI)
 *
 * Board: a row is written when a server-verified tower fight is won on a floor above the account's row
 * (battleFinish, sweepRun: engine.ts calls noteProgress inside the command's transaction). An imported offline save
 * starts at 0: only floors won online count. The podium shows each top player's strongest knight at that moment.
 *
 * Chat rules (CHAT): online accounts with an online profile that reached floor CHAT.postMinFloor may post; everyone
 * signed in may read. Max CHAT.maxLen characters after cleaning (src/chatText.ts: plain text, invisible and control
 * characters stripped, links replaced, rude words masked). One message per CHAT.gapMs and CHAT.per5min per 5 minutes
 * per account; the same text at most twice in 5 minutes. Mutes and deletions come from the admin CLI; banned accounts
 * are already refused by requireAccount. A system line is posted when someone takes first place on the tower board
 * (at most one per CHAT.systemGapMs). Kept: the newest CHAT.keep messages and none older than CHAT.keepDays
 * (socialHousekeeping, nightly backup job).
 */
import { createHash } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import type { DB } from './db.js';
import { A, T } from './shared.js';
import type { Profile } from './shared.js';
import { cleanText, CHAT_MAX_LEN } from './chatText.js';
import { avatarOf, displayNameOf } from './profile.js';
import { loadRow } from './store.js';
import { titleOf, titlesByPub } from './tourney.js';

export const CHAT = {
  maxLen: CHAT_MAX_LEN, gapMs: 3_000, per5min: 20, sameText5min: 2,
  first: 50, page: 50, postMinFloor: 5,
  keep: 500, keepDays: 7,
  reportsPerHour: 10, reportKeepDays: 30, reasonMax: 100,
  systemGapMs: 10 * 60_000,
} as const;
export const BOARD = { top: 50, cacheMs: 60_000 } as const;

export interface BoardKnight { classId: string; rarity: number; level: number; name: string }
/** `title`: the tournament title the player holds (งานประลองของราชา, server/src/tourney.ts) */
export interface TowerRow { rank: number; id: string; name: string; floor: number; at: number; league?: number; knight?: BoardKnight; you?: true; title?: string; /** the profile picture (a knight class id) */ avatar?: string }
/** a piece of a structured system line: k = plain | who (the player, orange) | boss (green) | floor (blue); the client builds text nodes from them */
export interface ChatPart { k: 'plain' | 'who' | 'boss' | 'floor'; t: string }
export interface ChatMsg { id: number; t: number; from: string; name: string; league?: number; text: string; sys?: true; mine?: true; title?: string; avatar?: string; parts?: ChatPart[] }

// ------------------------------------------------------------------ identity shown to other players
/** the public id: the arena's if the player has one, else a hash of the account (account ids are never shown) */
export function pubOf(db: DB, account: string): string {
  const a = db.prepare('SELECT pub FROM arena_players WHERE account_id = ?').get(account) as { pub: string } | undefined;
  return a?.pub ?? 't:' + createHash('sha256').update('tower|' + account).digest('base64url').slice(0, 16);
}
/** the name shown to other players: the one the player set (src/profile.ts), else the arena's generated name, else one generated the same way */
export function nameOf(db: DB, account: string): string {
  const own = displayNameOf(db, account);
  if (own) return own;
  const a = db.prepare('SELECT name FROM arena_players WHERE account_id = ?').get(account) as { name: string } | undefined;
  return a?.name ?? A.arenaName('acct|' + account);
}
function leagueOfAccount(db: DB, account: string): number | undefined {
  const a = db.prepare('SELECT rating FROM arena_players WHERE account_id = ?').get(account) as { rating: number } | undefined;
  return a ? A.leagueIx(a.rating) : undefined;
}
/** the knight that stands on the podium: the strongest of the formation (else of the roster) by level, then rarity */
export function strongestKnight(p: Profile): BoardKnight | undefined {
  const inForm = p.formation.map(u => p.roster.find(k => k.uuid === u)).filter((k): k is NonNullable<typeof k> => !!k);
  const pool = inForm.length ? inForm : p.roster;
  const k = [...pool].sort((a, b) => b.level - a.level || b.rarity - a.rarity || a.uuid.localeCompare(b.uuid))[0];
  return k ? { classId: k.classId, rarity: k.rarity, level: k.level, name: k.name } : undefined;
}

// ------------------------------------------------------------------ board
const avatarField = (db: DB, account: string): { avatar?: string } => { const a = avatarOf(db, account); return a ? { avatar: a } : {}; };
const cache = new WeakMap<DB, { at: number; rows: TowerRow[] }>();
let lastSystem = new WeakMap<DB, number>();

/** the highest tower floor a command WON on the server (undefined: none) */
export function floorWon(cmd: string, floorBefore: number | undefined, ret: unknown): number | undefined {
  if (cmd === 'battleFinish') return (ret as { won?: boolean } | undefined)?.won && floorBefore ? floorBefore : undefined;
  if (cmd === 'sweepRun') {
    const fs = (ret as { fights?: { floor: number; won: boolean }[] } | undefined)?.fights ?? [];
    const won = fs.filter(f => f.won).map(f => f.floor);
    return won.length ? Math.max(...won) : undefined;
  }
  return undefined;
}

/** after an accepted command (inside its transaction): a newly won floor moves the account up the board */
export function noteProgress(db: DB, account: string, cmd: string, floorBefore: number | undefined, ret: unknown, p: Profile, now: number) {
  const floor = floorWon(cmd, floorBefore, ret);
  if (!floor) return;
  const row = db.prepare('SELECT floor FROM tower_board WHERE account_id = ?').get(account) as { floor: number } | undefined;
  if (row && row.floor >= floor) return;
  // the first time past a big boss (every 10th floor): the board row only ever moves up, so each floor is announced once per account
  for (const f of bossFloorsWon(cmd, floorBefore, ret).filter(f => f > (row?.floor ?? 0))) postBossAnnouncement(db, account, f, now);
  const top = (db.prepare('SELECT MAX(floor) AS f FROM tower_board').get() as { f: number | null }).f ?? 0;
  const k = strongestKnight(p);
  db.prepare(`INSERT INTO tower_board (account_id, pub, floor, reached_at, knight, updated_at) VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(account_id) DO UPDATE SET floor = excluded.floor, reached_at = excluded.reached_at, knight = excluded.knight, updated_at = excluded.updated_at`)
    .run(account, pubOf(db, account), floor, now, k ? JSON.stringify(k) : null, now);
  cache.delete(db);
  // a new first place on the board: one server-made line in the chat (rate-limited server-wide)
  if (floor > top && top > 0 && now - (lastSystem.get(db) ?? 0) >= CHAT.systemGapMs) {
    lastSystem.set(db, now);
    postSystem(db, `⚑ ${nameOf(db, account)} ขึ้นอันดับ 1 หอคอย — ชั้น ${floor}`, now);
  }
}

/** the won floors of this command that end a stretch (a multiple of 10: the big boss), lowest first */
export function bossFloorsWon(cmd: string, floorBefore: number | undefined, ret: unknown): number[] {
  const fs = cmd === 'sweepRun' ? ((ret as { fights?: { floor: number; won: boolean }[] } | undefined)?.fights ?? []).filter(f => f.won).map(f => f.floor)
    : cmd === 'battleFinish' && (ret as { won?: boolean } | undefined)?.won && floorBefore ? [floorBefore] : [];
  return [...new Set(fs)].filter(f => f > 0 && f % T.SEGMENT === 0).sort((a, b) => a - b);
}
/** "ชื่อบอส" as the tower names it, Thai part only ("Briar Warden — ผู้พิทักษ์พงหนาม" -> "ผู้พิทักษ์พงหนาม") */
export function bossNameTh(floor: number): string {
  const n = T.bossPreview(floor).name;
  const i = n.indexOf('—');
  return (i >= 0 ? n.slice(i + 1) : n).trim();
}
export function postBossAnnouncement(db: DB, account: string, floor: number, now: number) {
  postSystem(db, [{ k: 'plain', t: '⚔ ' }, { k: 'who', t: nameOf(db, account) }, { k: 'plain', t: ' ปราบ ' }, { k: 'boss', t: bossNameTh(floor) },
    { k: 'plain', t: ' ที่ ' }, { k: 'floor', t: `ชั้น ${floor}` }, { k: 'plain', t: ' ได้แล้ว!' }], now);
}

export function dropBoardCache(db: DB) { cache.delete(db); }

export function boardTop(db: DB, now: number): TowerRow[] {
  const c = cache.get(db);
  if (c && now - c.at < BOARD.cacheMs) return c.rows;
  const titles = titlesByPub(db);
  const rows = (db.prepare('SELECT account_id, pub, floor, reached_at, knight FROM tower_board ORDER BY floor DESC, reached_at ASC, pub LIMIT ?').all(BOARD.top) as
    { account_id: string; pub: string; floor: number; reached_at: number; knight: string | null }[])
    .map((r, i): TowerRow => {
      const lg = leagueOfAccount(db, r.account_id);
      return { rank: i + 1, id: r.pub, name: nameOf(db, r.account_id), floor: r.floor, at: r.reached_at, ...(lg !== undefined ? { league: lg } : {}), ...(r.knight ? { knight: JSON.parse(r.knight) as BoardKnight } : {}), ...avatarField(db, r.account_id), ...titleOf(titles, r.pub) };
    });
  cache.set(db, { at: now, rows });
  return rows;
}

export function boardMe(db: DB, account: string): TowerRow | undefined {
  const r = db.prepare('SELECT pub, floor, reached_at, knight FROM tower_board WHERE account_id = ?').get(account) as { pub: string; floor: number; reached_at: number; knight: string | null } | undefined;
  if (!r) return undefined;
  const above = (db.prepare('SELECT COUNT(*) AS n FROM tower_board WHERE floor > ? OR (floor = ? AND (reached_at < ? OR (reached_at = ? AND pub < ?)))')
    .get(r.floor, r.floor, r.reached_at, r.reached_at, r.pub) as { n: number }).n;
  const lg = leagueOfAccount(db, account);
  return { rank: above + 1, id: r.pub, name: nameOf(db, account), floor: r.floor, at: r.reached_at, you: true, ...(lg !== undefined ? { league: lg } : {}), ...(r.knight ? { knight: JSON.parse(r.knight) as BoardKnight } : {}), ...avatarField(db, account), ...titleOf(titlesByPub(db), r.pub) };
}

// ------------------------------------------------------------------ chat
/** a server line: plain text, or structured parts (the text stored beside them is their plain join, for the admin log and old clients) */
export function postSystem(db: DB, what: string | ChatPart[], now: number) {
  const parts = typeof what === 'string' ? undefined : what;
  const text = (typeof what === 'string' ? what : what.map(x => x.t).join('')).slice(0, CHAT.maxLen);
  db.prepare("INSERT INTO chat_messages (ts, account_id, pub, name, text, kind, parts) VALUES (?, NULL, 'sys', 'ประกาศ', ?, 'system', ?)").run(now, text, parts ? JSON.stringify(parts) : null);
}

/** may this account post now? (undefined = yes) */
export function postBlock(db: DB, account: string, now: number): { code: number; error: string; message: string; until?: number } | undefined {
  const m = db.prepare('SELECT until, reason FROM chat_mutes WHERE account_id = ? AND until > ?').get(account, now) as { until: number; reason: string } | undefined;
  if (m) return { code: 403, error: 'muted', message: `ถูกปิดการแชทชั่วคราว (${m.reason})`, until: m.until };
  const row = loadRow(db, account);
  if (!row) return { code: 403, error: 'no_profile', message: 'แชทได้เมื่อเล่นออนไลน์ (มีโปรไฟล์ออนไลน์)' };
  const hi = (JSON.parse(row.data) as Profile).stats.highestFloor | 0;
  if (hi < CHAT.postMinFloor) return { code: 403, error: 'locked', message: `ส่งข้อความได้เมื่อผ่านหอคอยชั้น ${CHAT.postMinFloor} (อ่านได้เลย)` };
  return undefined;
}

type MsgRow = { id: number; ts: number; account_id: string | null; pub: string | null; name: string; league: number | null; text: string; kind: string; parts: string | null; avatar: string | null };
const MSG_COLS = 'id, ts, account_id, pub, name, league, text, kind, parts, avatar';
const toMsg = (r: MsgRow, me: string, titles?: Map<string, string[]>): ChatMsg => ({
  id: r.id, t: r.ts, from: r.pub ?? '?', name: r.name, text: r.text, ...(titles && r.pub ? titleOf(titles, r.pub) : {}),
  ...(r.avatar ? { avatar: r.avatar } : {}), ...(r.parts ? { parts: JSON.parse(r.parts) as ChatPart[] } : {}),
  ...(r.league !== null ? { league: r.league } : {}), ...(r.kind === 'system' ? { sys: true as const } : {}), ...(r.account_id === me ? { mine: true as const } : {}),
});

export function readChat(db: DB, account: string, since: number, dt: number, now: number) {
  const cols = MSG_COLS;
  const rows = since > 0
    ? db.prepare(`SELECT ${cols} FROM chat_messages WHERE id > ? AND deleted_at IS NULL ORDER BY id LIMIT ?`).all(since, CHAT.page)
    : (db.prepare(`SELECT ${cols} FROM chat_messages WHERE deleted_at IS NULL ORDER BY id DESC LIMIT ?`).all(CHAT.first) as unknown[]).reverse();
  const del = dt > 0 ? (db.prepare('SELECT id FROM chat_messages WHERE deleted_at > ? ORDER BY deleted_at LIMIT 100').all(dt) as { id: number }[]).map(r => r.id) : [];
  const titles = titlesByPub(db);
  const msgs = (rows as MsgRow[]).map(r => toMsg(r, account, titles));
  const last = msgs.length ? msgs[msgs.length - 1].id : since;
  return { now, last, msgs, del };
}

export function postChat(db: DB, account: string, raw: unknown, cid: string | undefined, now: number, ipHash?: string):
  { ok: true; msg: ChatMsg } | { ok: false; code: number; error: string; message: string; until?: number } {
  const block = postBlock(db, account, now);
  if (block) return { ok: false, ...block };
  if (cid) {
    const dup = db.prepare(`SELECT ${MSG_COLS} FROM chat_messages WHERE account_id = ? AND cid = ?`).get(account, cid) as MsgRow | undefined;
    if (dup) return { ok: true, msg: toMsg(dup, account) };
  }
  const c = cleanText(raw, CHAT.maxLen);
  if (!c.ok) return { ok: false, code: 400, error: 'bad_text', message: c.why! };
  const recent = db.prepare('SELECT ts, text FROM chat_messages WHERE account_id = ? AND ts > ? ORDER BY ts DESC').all(account, now - 300_000) as { ts: number; text: string }[];
  if (recent[0] && now - recent[0].ts < CHAT.gapMs) return { ok: false, code: 429, error: 'rate_limited', message: `ส่งได้ทุก ${CHAT.gapMs / 1000} วินาที` };
  if (recent.length >= CHAT.per5min) return { ok: false, code: 429, error: 'rate_limited', message: `ส่งได้ไม่เกิน ${CHAT.per5min} ข้อความใน 5 นาที` };
  if (recent.filter(r => r.text === c.text).length >= CHAT.sameText5min) return { ok: false, code: 429, error: 'repeat', message: 'ข้อความซ้ำเกินไป' };
  const info = db.prepare('INSERT INTO chat_messages (ts, account_id, pub, name, league, text, kind, cid, ip_hash, avatar) VALUES (?, ?, ?, ?, ?, ?, \'player\', ?, ?, ?)')
    .run(now, account, pubOf(db, account), nameOf(db, account), leagueOfAccount(db, account) ?? null, c.text, cid ?? null, ipHash ?? null, avatarOf(db, account) ?? null);
  const r = db.prepare(`SELECT ${MSG_COLS} FROM chat_messages WHERE id = ?`).get(info.lastInsertRowid) as MsgRow;
  return { ok: true, msg: toMsg(r, account) };
}

export function reportChat(db: DB, account: string, id: number, reason: unknown, now: number): { ok: boolean; code: number; message: string } {
  const m = db.prepare('SELECT id, ts, account_id, name, text, kind FROM chat_messages WHERE id = ?').get(id) as { id: number; ts: number; account_id: string | null; name: string; text: string; kind: string } | undefined;
  if (!m || m.kind === 'system') return { ok: false, code: 404, message: 'ไม่พบข้อความนี้' };
  if (m.account_id === account) return { ok: false, code: 400, message: 'รายงานข้อความของตัวเองไม่ได้' };
  const n = (db.prepare('SELECT COUNT(*) AS n FROM chat_reports WHERE reporter = ? AND ts > ?').get(account, now - 3_600_000) as { n: number }).n;
  if (n >= CHAT.reportsPerHour) return { ok: false, code: 429, message: 'รายงานถี่เกินไป ลองใหม่ภายหลัง' };
  const why = typeof reason === 'string' ? cleanText(reason, CHAT.reasonMax).text : '';
  const r = db.prepare('INSERT OR IGNORE INTO chat_reports (ts, message_id, reporter, reason, snapshot) VALUES (?, ?, ?, ?, ?)')
    .run(now, m.id, account, why || null, JSON.stringify({ account: m.account_id, name: m.name, text: m.text, ts: m.ts }));
  return { ok: true, code: 200, message: r.changes ? 'ส่งรายงานแล้ว ขอบคุณ' : 'รายงานข้อความนี้ไปแล้ว' };
}

// ------------------------------------------------------------------ routes
export function registerSocial(app: FastifyInstance, db: DB, ipHashOf: (req: never) => string) {
  app.get('/api/v1/board/tower', { preHandler: app.requireAccount }, async (req, reply) => {
    const now = Date.now();
    reply.header('cache-control', 'no-store');
    return { at: cache.get(db)?.at ?? now, top: boardTop(db, now), me: boardMe(db, req.account!.id) ?? null };
  });
  app.get('/api/v1/chat', {
    preHandler: app.requireAccount,
    schema: { querystring: { type: 'object', additionalProperties: false, properties: { since: { type: 'integer', minimum: 0 }, dt: { type: 'integer', minimum: 0 }, peek: { type: 'integer', minimum: 0, maximum: 1 } } } },
  }, async (req, reply) => {
    const q = req.query as { since?: number; dt?: number; peek?: number };
    const now = Date.now();
    reply.header('cache-control', 'no-store');
    if (q.peek) {
      const r = db.prepare('SELECT MAX(id) AS id FROM chat_messages WHERE deleted_at IS NULL').get() as { id: number | null };
      return { now, last: r.id ?? 0 };
    }
    const out = readChat(db, req.account!.id, q.since ?? 0, q.dt ?? 0, now);
    // the first read also says whether this account may post (and why not)
    if (!q.since) { const b = postBlock(db, req.account!.id, now); return { ...out, me: { canPost: !b, ...(b ? { why: b.message, ...(b.until ? { until: b.until } : {}) } : {}) } }; }
    return out;
  });
  app.post('/api/v1/chat', {
    preHandler: app.requireAccount,
    bodyLimit: 4_096,
    schema: { body: { type: 'object', required: ['text'], additionalProperties: false, properties: { text: { type: 'string', maxLength: CHAT.maxLen * 8 }, cid: { type: 'string', pattern: '^[A-Za-z0-9_-]{6,40}$' } } } },
  }, async (req, reply) => {
    const b = req.body as { text: string; cid?: string };
    const r = db.transaction(() => postChat(db, req.account!.id, b.text, b.cid, Date.now(), ipHashOf(req as never)))();
    if (!r.ok) {
      if (r.code === 429) reply.header('retry-after', '3');
      return reply.code(r.code).send({ error: r.error, message: r.message, ...(r.until ? { until: r.until } : {}) });
    }
    return reply.code(201).send({ ok: true, msg: r.msg });
  });
  app.post('/api/v1/chat/report', {
    preHandler: app.requireAccount,
    schema: { body: { type: 'object', required: ['id'], additionalProperties: false, properties: { id: { type: 'integer', minimum: 1 }, reason: { type: 'string', maxLength: 400 } } } },
  }, async (req, reply) => {
    const b = req.body as { id: number; reason?: string };
    const r = reportChat(db, req.account!.id, b.id, b.reason, Date.now());
    return reply.code(r.code).send(r.ok ? { ok: true, message: r.message } : { error: 'report_refused', message: r.message });
  });
}

// ------------------------------------------------------------------ housekeeping and admin
/** nightly (backup job): keep the newest CHAT.keep messages and nothing older than CHAT.keepDays; old reports; ended mutes */
export function socialHousekeeping(db: DB, now: number): { messages: number; reports: number; mutes: number } {
  return db.transaction(() => {
    const cut = db.prepare('SELECT id FROM chat_messages ORDER BY id DESC LIMIT 1 OFFSET ?').get(CHAT.keep - 1) as { id: number } | undefined;
    let messages = db.prepare('DELETE FROM chat_messages WHERE ts < ?').run(now - CHAT.keepDays * 864e5).changes;
    if (cut) messages += db.prepare('DELETE FROM chat_messages WHERE id < ?').run(cut.id).changes;
    const reports = db.prepare('DELETE FROM chat_reports WHERE ts < ?').run(now - CHAT.reportKeepDays * 864e5).changes;
    const mutes = db.prepare('DELETE FROM chat_mutes WHERE until < ?').run(now).changes;
    return { messages, reports, mutes };
  })();
}

export function chatMute(db: DB, account: string, minutes: number, reason: string, now = Date.now()) {
  if (!(minutes > 0)) throw new Error('minutes must be > 0');
  const until = now + Math.round(minutes * 6e4);
  db.prepare('INSERT INTO chat_mutes (account_id, until, reason, created_at) VALUES (?, ?, ?, ?) ON CONFLICT(account_id) DO UPDATE SET until = excluded.until, reason = excluded.reason, created_at = excluded.created_at')
    .run(account, until, reason, now);
  return { account, mutedUntil: new Date(until).toISOString(), reason };
}
export function chatUnmute(db: DB, account: string) {
  return { account, removed: db.prepare('DELETE FROM chat_mutes WHERE account_id = ?').run(account).changes };
}
/** delete one message, or with `all` every message of its author from the last 24 h */
export function chatDelete(db: DB, id: number, opts: { all?: boolean } = {}, now = Date.now()) {
  const m = db.prepare('SELECT account_id FROM chat_messages WHERE id = ?').get(id) as { account_id: string | null } | undefined;
  if (!m) throw new Error(`no message ${id}`);
  const n = opts.all && m.account_id
    ? db.prepare('UPDATE chat_messages SET deleted_at = ? WHERE account_id = ? AND ts > ? AND deleted_at IS NULL').run(now, m.account_id, now - 864e5).changes
    : db.prepare('UPDATE chat_messages SET deleted_at = ? WHERE id = ? AND deleted_at IS NULL').run(now, id).changes;
  return { deleted: n, account: m.account_id };
}
export function chatReports(db: DB, sinceMs = 0, limit = 50) {
  return (db.prepare('SELECT r.id, r.ts, r.message_id, r.reporter, r.reason, r.snapshot, (SELECT COUNT(*) FROM chat_reports x WHERE x.message_id = r.message_id) AS reports FROM chat_reports r WHERE r.ts >= ? ORDER BY r.id DESC LIMIT ?')
    .all(sinceMs, limit) as { snapshot: string }[]).map(r => ({ ...r, snapshot: JSON.parse(r.snapshot) }));
}
export function chatLog(db: DB, account: string, limit = 50) {
  return db.prepare('SELECT id, ts, name, text, deleted_at FROM chat_messages WHERE account_id = ? ORDER BY id DESC LIMIT ?').all(account, limit);
}

/** tests: forget the per-process caches */
export function resetSocialCaches() { lastSystem = new WeakMap(); }
