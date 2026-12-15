/**
 * The player's public profile: a display name (set ONCE) and a profile picture (a knight class from the collection
 * book). Both belong to the ACCOUNT (accounts.display_name / name_key / avatar, migration 22), not to the game
 * profile, so a screen never writes them into `p`: they have their own endpoints and the server is the only writer.
 *
 *   GET  /api/v1/profile              { name, avatar, canRename, owned: [classId], rules }
 *   POST /api/v1/profile/name {name}  set the name, once; refusals say why in Thai
 *   POST /api/v1/profile/avatar {classId}  a class the account owns (collection book, dexOf); any time
 *
 * Name rules (cleanDisplayName): 3-16 visible characters; it must come out of the chat cleaner (src/chatText.ts)
 * unchanged, so anything it would strip, replace or mask (control or invisible characters, markup, links, rude
 * words, squeezed spaces) refuses the name; no leading/trailing space; not the public alias `pub-` + 16 characters
 * (schema.ts freeText); not a reserved word; not taken (compared case-insensitively on the NFKC form).
 * Everywhere a name is shown (social.ts nameOf) the display name wins over the generated arena name.
 */
import type { FastifyInstance } from 'fastify';
import type { DB } from './db.js';
import { A, P, CLASSES } from './shared.js';
import type { Profile } from './shared.js';
import { cleanText } from './chatText.js';
import { loadRow } from './store.js';

export const NAME = { min: 3, max: 16 } as const;
const ALIAS = /pub-[A-Za-z0-9_-]{16}/;
const RESERVED = ['ประกาศ', 'ระบบ', 'ทีมงาน', 'ผู้ดูแล', 'แอดมิน', 'admin', 'system', 'gm', 'fateknight'];

/** the form names are compared in: look-alike (full-width, compatibility) forms folded, case ignored */
export const nameKey = (name: string) => name.normalize('NFKC').toLowerCase();

export type NameCheck = { ok: true; name: string } | { ok: false; error: string; message: string };
const bad = (error: string, message: string): NameCheck => ({ ok: false, error, message });

/** the rules that need no database */
export function cleanDisplayName(raw: unknown): NameCheck {
  if (typeof raw !== 'string') return bad('bad_name', 'ชื่อไม่ถูกต้อง');
  if (raw.length > NAME.max * 8) return bad('too_long', `ชื่อยาวเกิน ${NAME.max} ตัวอักษร`);
  if (/[\r\n\u2028\u2029]/.test(raw)) return bad('bad_name', 'ชื่อห้ามมีการขึ้นบรรทัดใหม่');
  const t = raw.normalize('NFC');
  if (t !== t.trim()) return bad('bad_name', 'ชื่อห้ามมีช่องว่างหน้าหรือหลังชื่อ');
  const c = cleanText(t, NAME.max * 8);
  // what the cleaner would change (strip, replace, mask, squeeze) means the typed name was not clean
  if (!c.ok || c.text !== t) return bad('bad_name', 'ชื่อมีอักขระหรือคำที่ใช้ไม่ได้ (ตัวอักษรซ่อน ลิงก์ คำไม่สุภาพ หรือเว้นวรรคซ้อน)');
  const n = [...t].length;
  if (n < NAME.min) return bad('too_short', `ชื่อสั้นเกินไป (อย่างน้อย ${NAME.min} ตัวอักษร)`);
  if (n > NAME.max) return bad('too_long', `ชื่อยาวเกิน ${NAME.max} ตัวอักษร`);
  if (ALIAS.test(t)) return bad('bad_name', 'ชื่อนี้ใช้ไม่ได้');
  if (RESERVED.includes(nameKey(t))) return bad('reserved', 'ชื่อนี้สงวนไว้');
  return { ok: true, name: t };
}

export interface ProfileCard { name: string | null; avatar: string | null; canRename: boolean }

export function profileOf(db: DB, account: string): ProfileCard {
  const r = db.prepare('SELECT display_name, avatar FROM accounts WHERE id = ?').get(account) as { display_name: string | null; avatar: string | null } | undefined;
  return { name: r?.display_name ?? null, avatar: r?.avatar ?? null, canRename: !r?.display_name };
}
/** the name the player chose, if any (cheap: one primary-key read) */
export const displayNameOf = (db: DB, account: string): string | undefined =>
  (db.prepare('SELECT display_name FROM accounts WHERE id = ?').get(account) as { display_name: string | null } | undefined)?.display_name ?? undefined;
export const avatarOf = (db: DB, account: string): string | undefined =>
  (db.prepare('SELECT avatar FROM accounts WHERE id = ?').get(account) as { avatar: string | null } | undefined)?.avatar ?? undefined;

/** the classes in this account's collection book (the player's profile is only READ here) */
export function ownedClasses(db: DB, account: string): string[] {
  const row = loadRow(db, account);
  if (!row) return [];
  return Object.keys(P.dexOf(JSON.parse(row.data) as Profile)).filter(id => Object.hasOwn(CLASSES, id)).sort();
}

export type SetResult = { ok: true; card: ProfileCard } | { ok: false; code: number; error: string; message: string };

/** set the name, once. The arena row (if any) takes the name too: arena, iso arena, brawl, colosseum read it from there */
export function setDisplayName(db: DB, account: string, raw: unknown, now: number): SetResult {
  return db.transaction((): SetResult => {
    if (displayNameOf(db, account)) return { ok: false, code: 403, error: 'name_locked', message: 'ตั้งชื่อได้ครั้งเดียว — ชื่อนี้เปลี่ยนไม่ได้แล้ว' };
    const c = cleanDisplayName(raw);
    if (!c.ok) return { ok: false, code: 400, error: c.error, message: c.message };
    const key = nameKey(c.name);
    if (db.prepare('SELECT 1 FROM accounts WHERE name_key = ?').get(key)) return { ok: false, code: 409, error: 'name_taken', message: 'ชื่อนี้มีผู้ใช้แล้ว' };
    try {
      db.prepare('UPDATE accounts SET display_name = ?, name_key = ?, name_set_at = ? WHERE id = ? AND display_name IS NULL').run(c.name, key, now, account);
    } catch { return { ok: false, code: 409, error: 'name_taken', message: 'ชื่อนี้มีผู้ใช้แล้ว' }; }
    db.prepare('UPDATE arena_players SET name = ?, updated_at = ? WHERE account_id = ?').run(c.name, now, account);
    return { ok: true, card: profileOf(db, account) };
  })();
}

/**
 * Admin: take the name away so the player can choose again (setDisplayName allows it once more). The arena row goes back to the
 * generated name it would have had without a typed one (the same rule as arena.ts: the random name, or the rename-N name).
 */
export function clearDisplayName(db: DB, account: string, now: number): { ok: true; was: string } | { ok: false; message: string } {
  return db.transaction((): { ok: true; was: string } | { ok: false; message: string } => {
    const was = displayNameOf(db, account);
    if (!was) return { ok: false, message: 'บัญชีนี้ยังไม่ได้ตั้งชื่อ' };
    db.prepare('UPDATE accounts SET display_name = NULL, name_key = NULL, name_set_at = NULL WHERE id = ?').run(account);
    const r = db.prepare('SELECT pub, renames FROM arena_players WHERE account_id = ?').get(account) as { pub: string; renames: number } | undefined;
    if (r) db.prepare('UPDATE arena_players SET name = ?, updated_at = ? WHERE account_id = ?').run(A.arenaName(r.renames > 0 ? `${r.pub}|rename|${r.renames}` : r.pub), now, account);
    return { ok: true, was };
  })();
}

export function setAvatar(db: DB, account: string, classId: unknown): SetResult {
  if (typeof classId !== 'string' || !Object.hasOwn(CLASSES, classId)) return { ok: false, code: 400, error: 'bad_avatar', message: 'ไม่พบอัศวินตระกูลนี้' };
  if (!ownedClasses(db, account).includes(classId)) return { ok: false, code: 403, error: 'not_owned', message: 'เลือกได้เฉพาะอัศวินที่เคยมีในสมุดสะสม' };
  db.prepare('UPDATE accounts SET avatar = ? WHERE id = ?').run(classId, account);
  return { ok: true, card: profileOf(db, account) };
}

export function registerProfile(app: FastifyInstance, db: DB, onChange: () => void) {
  app.get('/api/v1/profile', { preHandler: app.requireAccount }, async (req, reply) => {
    reply.header('cache-control', 'no-store');
    return { ...profileOf(db, req.account!.id), owned: ownedClasses(db, req.account!.id), rules: NAME };
  });
  app.post('/api/v1/profile/name', {
    preHandler: app.requireAccount,
    bodyLimit: 1_024,
    schema: { body: { type: 'object', required: ['name'], additionalProperties: false, properties: { name: { type: 'string', maxLength: NAME.max * 8 } } } },
  }, async (req, reply) => {
    const r = setDisplayName(db, req.account!.id, (req.body as { name: string }).name, Date.now());
    if (!r.ok) return reply.code(r.code).send({ error: r.error, message: r.message });
    onChange();
    return { ok: true, ...r.card };
  });
  app.post('/api/v1/profile/avatar', {
    preHandler: app.requireAccount,
    bodyLimit: 1_024,
    schema: { body: { type: 'object', required: ['classId'], additionalProperties: false, properties: { classId: { type: 'string', maxLength: 40 } } } },
  }, async (req, reply) => {
    const r = setAvatar(db, req.account!.id, (req.body as { classId: string }).classId);
    if (!r.ok) return reply.code(r.code).send({ error: r.error, message: r.message });
    onChange();
    return { ok: true, ...r.card };
  });
}
