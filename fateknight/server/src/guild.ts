/**
 * ภาคี and ศึกชิงปราสาท online (rules and numbers: game/src/core/guildWar.ts; docs/GUILD_TH.md). Guilds exist only here.
 * Migration 9: guilds, members, join requests, leave cooldowns, the guild log, the war (entries, draws, battles, dues),
 * the castle and its hall, stipends, the guild chat.
 *
 *  - Guild commands go through the command table (src/commands.ts) like everything else: validated arguments, the
 *    ledger row of every command (the gold of a founding shows in its balances), refusals undo what they wrote.
 *  - The war is decided by the server alone. The minute timer (app.ts) calls guildWarTick:
 *      lock   (at lockAt + 2 s): every registered team is snapshotted from its owner's profile as it is THEN (a knight
 *             injured / retired / moved off the sheet, or an owner no longer in that guild, drops the team); the guilds
 *             with at least WAR.minTeams teams qualify (the first WAR.maxGuilds to qualify), the holder defends if it
 *             qualified; the draw is stored once (INSERT OR IGNORE).
 *      fight  (from startAt): the battles one at a time on the worker pool, each stored as soon as it is decided
 *             (INSERT OR IGNORE: the same battle from the same draw and seed is the same anywhere), so a restart in the
 *             middle continues where it stopped and nothing is decided twice differently.
 *      settle (at endAt, once all battles are stored): in one transaction guarded by settled_at IS NULL: the castle, the
 *             hall, the guilds' records, a system line in the world chat, and the dues (rewards for the CURRENT
 *             members of every guild that fought, injuries for the owners of the teams whose knights fell).
 *    Battles are revealed to clients by the clock (core/guildWar.ts revealAt), the castle battle at endAt.
 *  - Dues and the castle's daily stipend are paid into a player's profile by their own next guildHome (the client asks
 *    for it when the game opens), as the tournament settles a player's result in their own next command.
 *  - Nothing a client sends is a result: the client only reads views and replays.
 */
import type { FastifyInstance } from 'fastify';
import type { CmdCtx, CmdDef, Outcome } from './commands.js';
import type { DB } from './db.js';
import { arr, bool, freeText, id, int, nullable, obj, type Check } from './schema.js';
import { A, GA, GI, GT, GW, TM } from './shared.js';
import type { ArenaSnap, BattleState, Profile, Sheet } from './shared.js';
import { getSnap, putSnap } from './arena.js';
import { cleanText } from './chatText.js';
import { nameOf, postSystem, pubOf } from './social.js';
import { loadRow, normalise } from './store.js';
import { writeLedger } from './ledger.js';

const { GUILD, WAR } = GW;
type Role = GW.GuildRole;
const H = 36e5, DAY = 864e5;
const no = (msg: string): Outcome => ({ ok: false, ret: { ok: false, msg } satisfies GW.GuildRet });

// ------------------------------------------------------------------ rows
export interface GuildRow {
  id: number; name: string; name_key: string | null; tag: string; tag_key: string | null; emblem: string; notice: string; open: number;
  created_at: number; created_by: string | null; disbanded_at: number | null; war_w: number; war_l: number; castles: number;
}
interface MemberRow { account_id: string; guild_id: number; role: Role; joined_at: number; power: number }
const guildRow = (db: DB, gid: number) => db.prepare('SELECT * FROM guilds WHERE id = ?').get(gid) as GuildRow | undefined;
const liveGuild = (db: DB, gid: number) => db.prepare('SELECT * FROM guilds WHERE id = ? AND disbanded_at IS NULL').get(gid) as GuildRow | undefined;
export const memberOf = (db: DB, account: string) => db.prepare('SELECT * FROM guild_members WHERE account_id = ?').get(account) as MemberRow | undefined;
const membersOf = (db: DB, gid: number) => db.prepare('SELECT * FROM guild_members WHERE guild_id = ? ORDER BY joined_at, account_id').all(gid) as MemberRow[];
const countMembers = (db: DB, gid: number) => (db.prepare('SELECT COUNT(*) n FROM guild_members WHERE guild_id = ?').get(gid) as { n: number }).n;
const emblemOf = (g: GuildRow): GW.Emblem => JSON.parse(g.emblem) as GW.Emblem;
const log = (db: DB, gid: number, kind: string, account: string | null, detail: unknown, now: number) =>
  db.prepare('INSERT INTO guild_log (guild_id, ts, kind, account_id, detail) VALUES (?, ?, ?, ?, ?)').run(gid, now, kind, account, detail === undefined ? null : JSON.stringify(detail).slice(0, 500));
const cooldownOf = (db: DB, account: string, now: number) => (db.prepare('SELECT until FROM guild_cooldowns WHERE account_id = ? AND until > ?').get(account, now) as { until: number } | undefined)?.until;
const setCooldown = (db: DB, account: string, now: number) =>
  db.prepare('INSERT INTO guild_cooldowns (account_id, until) VALUES (?, ?) ON CONFLICT(account_id) DO UPDATE SET until = excluded.until').run(account, now + GUILD.leaveCooldownH * H);
const lastSeen = (db: DB, account: string) => (db.prepare('SELECT last_seen FROM accounts WHERE id = ?').get(account) as { last_seen: number } | undefined)?.last_seen ?? 0;
const highestFloor = (db: DB, account: string) => (db.prepare('SELECT highest_floor FROM profiles WHERE account_id = ?').get(account) as { highest_floor: number } | undefined)?.highest_floor ?? 0;
/** the member (account) whose public id this is (only members of `gid`; public ids are never reversed in general) */
function memberByPub(db: DB, gid: number, pub: string): MemberRow | undefined {
  return membersOf(db, gid).find(m => pubOf(db, m.account_id) === pub);
}
function requesterByPub(db: DB, gid: number, pub: string): string | undefined {
  const rows = db.prepare('SELECT account_id FROM guild_requests WHERE guild_id = ?').all(gid) as { account_id: string }[];
  return rows.find(r => pubOf(db, r.account_id) === pub)?.account_id;
}

// ------------------------------------------------------------------ names
/** a typed guild name: the shape (letters, digits, space . _ -), the chat's cleaner, no masked word */
export function checkName(raw: string): { ok: true; name: string } | { ok: false; why: string } {
  const shape = GW.nameShape(raw);
  if (shape) return { ok: false, why: shape };
  const c = cleanText(raw, GUILD.name.max);
  if (!c.ok) return { ok: false, why: c.why ?? 'ชื่อไม่ถูกต้อง' };
  if (c.text.includes('＊')) return { ok: false, why: 'ชื่อนี้มีคำไม่สุภาพ' };
  if (GW.nameShape(c.text)) return { ok: false, why: GW.nameShape(c.text)! };
  return { ok: true, name: c.text };
}
export function checkTag(raw: string): { ok: true; tag: string } | { ok: false; why: string } {
  const why = GW.tagShape(raw);
  if (why) return { ok: false, why };
  const tag = raw.trim().toUpperCase();
  const c = cleanText(tag, 8);
  if (!c.ok || c.text !== tag) return { ok: false, why: 'ตราย่อนี้ใช้ไม่ได้' };
  return { ok: true, tag };
}

// ------------------------------------------------------------------ leadership
/**
 * the guild has a leader who was seen in the last GUILD.leaderIdleDays: otherwise leadership passes to the most senior
 * officer seen in that time, else the most senior such member (the old leader, if still there, becomes a member).
 * A guild left with no member at all is disbanded.
 */
export function fixLeader(db: DB, gid: number, now: number): void {
  const ms = membersOf(db, gid);
  if (!ms.length) { disbandRow(db, gid, now, 'empty'); return; }
  const lead = ms.find(m => m.role === 'leader');
  const idle = (m: MemberRow) => lastSeen(db, m.account_id) < now - GUILD.leaderIdleDays * DAY;
  if (lead && !idle(lead)) return;
  const pick = ms.filter(m => m.role === 'officer' && !idle(m))[0] ?? ms.filter(m => m.role === 'member' && !idle(m))[0] ?? (lead ? undefined : ms[0]);
  if (!pick) return;
  if (lead) db.prepare("UPDATE guild_members SET role = 'member' WHERE account_id = ?").run(lead.account_id);
  db.prepare("UPDATE guild_members SET role = 'leader' WHERE account_id = ?").run(pick.account_id);
  log(db, gid, 'succession', pick.account_id, { from: lead?.account_id ?? null, why: lead ? 'idle' : 'no leader' }, now);
}

/** disband: the name and tag are free again, members leave (no cooldown for them), open war sign-ups go, the castle is vacated */
function disbandRow(db: DB, gid: number, now: number, why: string) {
  db.prepare('UPDATE guilds SET disbanded_at = ?, name_key = NULL, tag_key = NULL WHERE id = ? AND disbanded_at IS NULL').run(now, gid);
  db.prepare('DELETE FROM guild_members WHERE guild_id = ?').run(gid);
  db.prepare('DELETE FROM guild_requests WHERE guild_id = ?').run(gid);
  dropOpenEntries(db, gid, undefined, now);
  const c = castleRow(db);
  if (c?.guild_id === gid) {
    db.prepare("UPDATE guild_castle SET guild_id = NULL, since = ?, how = 'vacant' WHERE id = 1").run(now);
    const g = guildRow(db, gid);
    if (g) postSystem(db, `🏰 ภาคี ${g.name} [${g.tag}] ถูกยุบ — ปราสาทว่างลง`, now);
  }
  log(db, gid, 'disband', null, { why }, now);
}
/** sign-ups of wars not locked yet (of the whole guild, or of one account) */
function dropOpenEntries(db: DB, gid: number | undefined, account: string | undefined, now: number) {
  const n = GW.focusWar(now);
  if (now >= GW.warMeta(n).lockAt) return;
  if (account) db.prepare('DELETE FROM guild_war_entries WHERE wid = ? AND account_id = ?').run(n, account);
  else if (gid !== undefined) db.prepare('DELETE FROM guild_war_entries WHERE wid = ? AND guild_id = ?').run(n, gid);
}
/** an account leaves its guild (left / kicked / banned): its sign-up for the coming war goes, the guild keeps a leader */
function removeMember(db: DB, m: MemberRow, now: number, kind: 'leave' | 'kick' | 'ban', by?: string) {
  db.prepare('DELETE FROM guild_members WHERE account_id = ?').run(m.account_id);
  dropOpenEntries(db, undefined, m.account_id, now);
  if (kind !== 'ban') setCooldown(db, m.account_id, now);
  log(db, m.guild_id, kind, m.account_id, by ? { by } : undefined, now);
  if (m.role === 'leader' || !countMembers(db, m.guild_id)) fixLeader(db, m.guild_id, now);
}

// ------------------------------------------------------------------ castle
interface CastleRow { guild_id: number | null; wid: number | null; since: number | null; how: string | null }
const castleRow = (db: DB) => db.prepare('SELECT guild_id, wid, since, how FROM guild_castle WHERE id = 1').get() as CastleRow | undefined;
export function castleView(db: DB): GW.CastleView {
  const c = castleRow(db);
  const g = c?.guild_id ? liveGuild(db, c.guild_id) : undefined;
  if (!g) return c?.wid !== null && c?.wid !== undefined ? { wid: c.wid, how: c.how ?? 'vacant', ...(c.since ? { since: c.since } : {}) } : {};
  return { gid: g.id, name: g.name, tag: g.tag, emblem: emblemOf(g), since: c!.since ?? undefined, wid: c!.wid ?? undefined, how: c!.how ?? undefined };
}
/** public ids of the castle holder's members: the title beside their names (src/tourney.ts titlesByPub) */
export function castleMembers(db: DB): string[] {
  const c = castleRow(db);
  if (!c?.guild_id || !liveGuild(db, c.guild_id)) return [];
  return membersOf(db, c.guild_id).map(m => pubOf(db, m.account_id));
}

// ------------------------------------------------------------------ the war: draws (immutable once stored: cached)
interface StoredTeam { pub: string; name: string; power: number; h: string; acc: string }
interface StoredGuild extends Omit<GW.WarGuild, 'teams'> { teams: StoredTeam[] }
interface StoredDraw extends Omit<GW.WarDraw, 'guilds'> { guilds: StoredGuild[] }
interface Loaded { draw: GW.WarDraw; owners: string[][] }
const DRAWS = new WeakMap<DB, Map<number, Loaded>>();
function loadDraw(db: DB, wid: number): Loaded | undefined {
  let c = DRAWS.get(db);
  if (!c) { c = new Map(); DRAWS.set(db, c); }
  const hit = c.get(wid);
  if (hit) return hit;
  const row = db.prepare('SELECT draw FROM guild_wars WHERE wid = ?').get(wid) as { draw: string } | undefined;
  if (!row) return undefined;
  const st = JSON.parse(row.draw) as StoredDraw;
  const empty: ArenaSnap = { v: 1, m: [], power: 0 };
  const draw: GW.WarDraw = { ...st, guilds: st.guilds.map(g => ({ ...g, teams: g.teams.map(t => ({ pub: t.pub, name: t.name, power: t.power, snap: getSnap(db, t.h) ?? empty })) })) };
  const out = { draw, owners: st.guilds.map(g => g.teams.map(t => t.acc)) };
  c.set(wid, out);
  if (c.size > 8) c.delete(c.keys().next().value!);
  return out;
}
const battlesOf = (db: DB, wid: number) => (db.prepare('SELECT data FROM guild_war_battles WHERE wid = ? ORDER BY r, i').all(wid) as { data: string }[]).map(r => JSON.parse(r.data) as GW.WarBattle);

interface EntryRow { wid: number; account_id: string; guild_id: number; sheet: string; power: number; h: string | null; at: number; dropped: string | null }
const LOCK_GRACE = 2_000;

/** draw the war at its lock (idempotent: a stored draw is never redrawn) */
export function warLock(db: DB, wid: number, now: number): boolean {
  const m = GW.warMeta(wid);
  if (now < m.lockAt + LOCK_GRACE) return false;
  if (db.prepare('SELECT 1 FROM guild_wars WHERE wid = ?').get(wid)) return false;
  return db.transaction(() => {
    const entries = db.prepare('SELECT * FROM guild_war_entries WHERE wid = ? ORDER BY at, account_id').all(wid) as EntryRow[];
    const byGuild = new Map<number, { teams: StoredTeam[]; qualifiedAt?: number }>();
    for (const e of entries) {
      const g = liveGuild(db, e.guild_id);
      const mem = memberOf(db, e.account_id);
      let why: string | undefined;
      let snap: ArenaSnap | undefined;
      if (!g || !mem || mem.guild_id !== e.guild_id) why = 'ไม่ได้อยู่ในภาคีนี้ตอนปิดรับสมัคร';
      else {
        const row = loadRow(db, e.account_id);
        if (!row) why = 'ไม่มีโปรไฟล์';
        else {
          const p = JSON.parse(row.data) as Profile;
          normalise(p, now);
          const sheet = JSON.parse(e.sheet) as Sheet;
          why = GT.signupBlock(p, sheet);
          if (!why) snap = GA.teamSnap(p, sheet);
        }
      }
      if (why || !snap) { db.prepare('UPDATE guild_war_entries SET dropped = ? WHERE wid = ? AND account_id = ?').run(why ?? 'ทีมไม่ครบ', wid, e.account_id); continue; }
      const h = putSnap(db, snap, now);
      db.prepare('UPDATE guild_war_entries SET h = ?, power = ?, dropped = NULL WHERE wid = ? AND account_id = ?').run(h, snap.power, wid, e.account_id);
      db.prepare('INSERT OR IGNORE INTO guild_war_snaps (wid, hash) VALUES (?, ?)').run(wid, h);
      const x = byGuild.get(e.guild_id) ?? { teams: [] };
      x.teams.push({ pub: pubOf(db, e.account_id), name: nameOf(db, e.account_id), power: snap.power, h, acc: e.account_id });
      if (x.teams.length === WAR.minTeams) x.qualifiedAt = e.at;
      byGuild.set(e.guild_id, x);
    }
    const c = castleRow(db);
    const holderGid = c?.guild_id && liveGuild(db, c.guild_id) ? c.guild_id : undefined;
    const asGuild = (gid: number, teams: StoredTeam[]): GW.WarGuild => {
      const g = guildRow(db, gid)!;
      return { gid, name: g.name, tag: g.tag, emblem: emblemOf(g), power: 0, teams: teams.map(t => ({ ...t, snap: { v: 1, m: [], power: t.power } as ArenaSnap })) };
    };
    const qualified = [...byGuild.entries()].filter(([, x]) => x.qualifiedAt !== undefined);
    const holder = holderGid !== undefined ? qualified.find(([gid]) => gid === holderGid) : undefined;
    const challengers = qualified.filter(([gid]) => gid !== holderGid).sort((a, b) => a[1].qualifiedAt! - b[1].qualifiedAt! || a[0] - b[0]).slice(0, WAR.maxGuilds);
    const draw = GW.buildDraw(wid, challengers.map(([gid, x]) => asGuild(gid, x.teams)), holder ? asGuild(holder[0], holder[1].teams) : undefined, holderGid);
    // stored with the teams by snapshot hash and owner (the owner never leaves the server)
    const teamsOf = new Map<number, StoredTeam[]>([...byGuild.entries()].map(([gid, x]) => [gid, x.teams]));
    const stored: StoredDraw = { ...draw, guilds: draw.guilds.map(g => ({ ...g, teams: g.teams.map(t => teamsOf.get(g.gid)!.find(s => s.pub === t.pub)!) })) };
    db.prepare('INSERT OR IGNORE INTO guild_wars (wid, draw, locked_at) VALUES (?, ?, ?)').run(wid, JSON.stringify(stored), now);
    return true;
  })();
}

/** decide every battle of a drawn war, one at a time (each on the worker pool), from `startAt` on; resumable */
export async function warFight(db: DB, wid: number, now: number, verify: (s: BattleState) => Promise<BattleState>): Promise<number> {
  const m = GW.warMeta(wid);
  if (now < m.startAt) return 0;
  const L = loadDraw(db, wid);
  if (!L) return 0;
  let n = 0;
  for (let guard = 0; guard < 64; guard++) {
    const res = battlesOf(db, wid);
    const nb = GW.nextBattle(L.draw, res);
    if (!nb) break;
    const t0 = Date.now();
    const final = await verify(GW.battleState(L.draw, nb));
    const b = GW.battleResult(nb, final);
    const info = db.prepare('INSERT OR IGNORE INTO guild_war_battles (wid, r, i, data, ms, at) VALUES (?, ?, ?, ?, ?, ?)').run(wid, nb.r, nb.i, JSON.stringify(b), Date.now() - t0, now);
    n += info.changes;
  }
  return n;
}

/** settle a complete war at its end (once): castle, hall, records, chat line, dues */
export function warSettle(db: DB, wid: number, now: number): boolean {
  const m = GW.warMeta(wid);
  if (now < m.endAt) return false;
  const L = loadDraw(db, wid);
  if (!L) return false;
  const res = battlesOf(db, wid);
  if (!GW.warComplete(L.draw, res)) return false;
  return db.transaction(() => {
    if (!db.prepare('UPDATE guild_wars SET settled_at = ? WHERE wid = ? AND settled_at IS NULL').run(now, wid).changes) return false;
    const d = L.draw;
    const after = GW.castleAfter(d, res);
    const before = castleRow(db);
    let gid = after.gid !== undefined && liveGuild(db, after.gid) ? after.gid : undefined;
    let how: string = after.how;
    if (after.gid !== undefined && gid === undefined) how = 'vacant';
    // a war with nobody in it changes nothing (an empty castle stays empty, the holder keeps it quietly)
    const quiet = !d.guilds.length;
    if (!quiet) {
      const changed = (before?.guild_id ?? null) !== (gid ?? null);
      db.prepare(`INSERT INTO guild_castle (id, guild_id, wid, since, how) VALUES (1, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET guild_id = excluded.guild_id, wid = excluded.wid, how = excluded.how, since = CASE WHEN ? THEN excluded.since ELSE guild_castle.since END`)
        .run(gid ?? null, wid, m.endAt, how, changed ? 1 : 0);
      db.prepare('UPDATE guild_wars SET castle_gid = ?, castle_how = ? WHERE wid = ?').run(gid ?? null, how, wid);
      if (gid !== undefined) {
        const g = guildRow(db, gid)!;
        db.prepare('INSERT OR IGNORE INTO guild_castle_hall (wid, guild_id, name, tag, emblem, at, how) VALUES (?, ?, ?, ?, ?, ?, ?)').run(wid, gid, g.name, g.tag, g.emblem, m.endAt, how);
        if (how === 'taken' || how === 'walkover') db.prepare('UPDATE guilds SET castles = castles + 1 WHERE id = ?').run(gid);
        if (now - m.endAt < WAR.heraldHours * H) {
          postSystem(db, how === 'held' ? `🏰 ภาคี ${g.name} [${g.tag}] ป้องกันปราสาทไว้ได้ใน${WAR.th}!`
            : how === 'kept' ? `🏰 ${WAR.th}: ไม่มีผู้ท้าชิง — ภาคี ${g.name} [${g.tag}] ครองปราสาทต่อ`
            : how === 'walkover' ? `🏰 ภาคี ${g.name} [${g.tag}] ยึดปราสาทที่ว่างอยู่โดยไม่มีผู้ท้าชิง` : `🏰 ภาคี ${g.name} [${g.tag}] ยึดปราสาทได้ใน${WAR.th}! ธงของภาคีโบกสะบัดหน้าหอคอยแล้ว`, now);
        }
      } else if (now - m.endAt < WAR.heraldHours * H && before?.guild_id) postSystem(db, `🏰 ${WAR.th}: ปราสาทว่างลง`, now);
    }
    // records
    for (const b of res) {
      const w = d.guilds[b.w === 0 ? b.a : b.b].gid, l = d.guilds[b.w === 0 ? b.b : b.a].gid;
      db.prepare('UPDATE guilds SET war_w = war_w + 1 WHERE id = ?').run(w);
      db.prepare('UPDATE guilds SET war_l = war_l + 1 WHERE id = ?').run(l);
    }
    // dues: rewards to the members of each guild that fought who were there before the lock; injuries to the owners of the fallen knights
    const due = new Map<string, { gid: number | null; wins: number; holds: number; fought: number; injured: string[] }>();
    d.guilds.forEach((g, gi) => {
      const rec = GW.guildRecord(res, gi);
      if (!rec.fought || !liveGuild(db, g.gid)) return;
      // only those who were in the guild when registration closed (or put a team in): joining a winning guild
      // while the war is on pays nothing
      const entered = new Set((db.prepare('SELECT account_id FROM guild_war_entries WHERE wid = ? AND guild_id = ?').all(wid, g.gid) as { account_id: string }[]).map(e => e.account_id));
      for (const mem of membersOf(db, g.gid)) {
        if (mem.joined_at >= m.lockAt && !entered.has(mem.account_id)) continue;
        due.set(mem.account_id, { gid: g.gid, wins: rec.wins, holds: gid === g.gid ? 1 : 0, fought: 1, injured: [] });
      }
    });
    for (const b of res) {
      const add = (g: number, l: number[], fallen: string[][]) => l.forEach((ti, j) => {
        const acc = L.owners[g][ti];
        if (!fallen[j]?.length || !acc) return;
        const x = due.get(acc) ?? { gid: null, wins: 0, holds: 0, fought: 0, injured: [] };
        for (const u of fallen[j]) if (!x.injured.includes(u)) x.injured.push(u);
        due.set(acc, x);
      });
      add(b.a, b.la, b.fa); add(b.b, b.lb, b.fb);
    }
    const ins = db.prepare('INSERT OR IGNORE INTO guild_war_dues (wid, account_id, guild_id, wins, holds, fought, injured) VALUES (?, ?, ?, ?, ?, ?, ?)');
    for (const [acc, x] of due) ins.run(wid, acc, x.gid, x.wins, x.holds, x.fought, JSON.stringify(x.injured));
    return true;
  })();
}

/** the minute timer (app.ts): lock, fight and settle whatever is due (the last war and the coming one) */
export async function guildWarTick(db: DB, now: number, verify: (s: BattleState) => Promise<BattleState>): Promise<{ locked: number[]; fought: number; settled: number[] }> {
  const ns = [...new Set([GW.lastFinishedWar(now), GW.focusWar(now)])].filter(n => n >= 0);
  // a war left unsettled by a long outage is caught up as well
  for (const r of db.prepare('SELECT wid FROM guild_wars WHERE settled_at IS NULL').all() as { wid: number }[]) if (!ns.includes(r.wid)) ns.unshift(r.wid);
  const locked: number[] = [], settled: number[] = [];
  let fought = 0;
  for (const wid of ns) {
    if (warLock(db, wid, now)) locked.push(wid);
    fought += await warFight(db, wid, now, verify);
    if (warSettle(db, wid, now)) settled.push(wid);
  }
  return { locked, fought, settled };
}

// ------------------------------------------------------------------ a player's dues and stipend (their own guildHome)
function payDues(db: DB, account: string, p: Profile, now: number): { paid: NonNullable<GW.GuildView['paid']>; injured: { uuid: string; name: string }[] } {
  const paid: NonNullable<GW.GuildView['paid']> = [];
  const injured: { uuid: string; name: string }[] = [];
  const rows = db.prepare('SELECT * FROM guild_war_dues WHERE account_id = ? AND paid_at IS NULL ORDER BY wid').all(account) as
    { wid: number; guild_id: number | null; wins: number; holds: number; fought: number; injured: string }[];
  for (const r of rows) {
    let got: { arenaCoin: number; gold: number } | undefined;
    if (r.fought) {
      got = GW.warReward(r.wins, !!r.holds, p.stats.highestFloor);
      p.res.arenaCoin = (p.res.arenaCoin ?? 0) + got.arenaCoin;
      p.res.gold += got.gold;
      paid.push({ ...got, why: `${WAR.th} ครั้งที่ ${r.wid}: ชนะ ${r.wins} ศึก${r.holds ? ' • ครองปราสาท' : ''}` });
    }
    const inj = GI.applyInjuries(p, JSON.parse(r.injured) as string[]);
    injured.push(...inj);
    db.prepare('UPDATE guild_war_dues SET paid_at = ?, got = ? WHERE wid = ? AND account_id = ?').run(now, JSON.stringify({ ...(got ?? {}), injured: inj.length }), r.wid, account);
  }
  // the castle's stipend: once per arena day for each member of the holding guild who opens the game
  const mem = memberOf(db, account), c = castleRow(db);
  if (mem && c?.guild_id === mem.guild_id && liveGuild(db, mem.guild_id)) {
    const day = A.arenaDay(now);
    if (db.prepare('INSERT OR IGNORE INTO guild_stipends (account_id, day, guild_id, at) VALUES (?, ?, ?, ?)').run(account, day, mem.guild_id, now).changes) {
      const s = GW.stipend(p.stats.highestFloor);
      p.res.arenaCoin = (p.res.arenaCoin ?? 0) + s.arenaCoin;
      p.res.gold += s.gold;
      paid.push({ ...s, why: 'เบี้ยเลี้ยงผู้ครองปราสาทประจำวัน' });
    }
  }
  return { paid, injured };
}

// ------------------------------------------------------------------ views
function brief(db: DB, g: GuildRow, holder?: number | null): GW.GuildBrief {
  return { gid: g.id, name: g.name, tag: g.tag, emblem: emblemOf(g), members: countMembers(db, g.id), open: !!g.open, wins: g.war_w, losses: g.war_l, castles: g.castles,
    ...(holder === g.id ? { holds: true as const } : {}) };
}
const faces = (s: ArenaSnap) => A.snapFaces(s);
function warCard(db: DB, wid: number, now: number, mine?: MemberRow, myPub?: string): GW.WarCard {
  const m = GW.warMeta(wid);
  const state = GW.warState(m, now);
  const card: GW.WarCard = { wid, state, openAt: m.openAt, lockAt: m.lockAt, startAt: m.startAt, endAt: m.endAt };
  const L = now >= m.lockAt ? loadDraw(db, wid) : undefined;
  if (!L) {
    const q = db.prepare('SELECT guild_id, COUNT(*) n FROM guild_war_entries WHERE wid = ? GROUP BY guild_id').all(wid) as { guild_id: number; n: number }[];
    card.qualified = q.filter(x => x.n >= WAR.minTeams).length;
    if (mine) {
      const es = db.prepare('SELECT * FROM guild_war_entries WHERE wid = ? AND guild_id = ? ORDER BY power DESC, at').all(wid, mine.guild_id) as EntryRow[];
      card.myTeams = es.map(e => {
        const pub = pubOf(db, e.account_id), s = e.h ? getSnap(db, e.h) : undefined;
        return { pub, name: nameOf(db, e.account_id), power: e.power, faces: s ? faces(s) : [], ...(e.account_id === mine.account_id ? { you: true as const } : {}) };
      });
      card.registered = es.some(e => e.account_id === mine.account_id);
    }
    return card;
  }
  const d = L.draw, res = battlesOf(db, wid);
  const R = GW.totalRounds(d), rev = GW.revealedRounds(m, d, now);
  const shown = res.filter(b => b.r < rev);
  // pairs of every round known from what is shown (round 0 always)
  const battles: GW.WarBattleView[] = [];
  for (let r = 0; r < GW.bracketRounds(d); r++) {
    const pairs = GW.warPairs(d, shown, r);
    if (!pairs) break;
    pairs.forEach(([a, b], i) => {
      if (a === null || b === null) return;
      const x = shown.find(y => y.r === r && y.i === i);
      battles.push({ r, i, a, b, la: x?.la ?? [], lb: x?.lb ?? [], ...(x ? { w: x.w, end: x.end, hpA: x.hpA, hpB: x.hpB } : {}) });
    });
  }
  const cb = res.find(b => b.castle && b.r === GW.bracketRounds(d));
  if (d.holder !== undefined) {
    const bw = GW.bracketWinner(d, shown);
    if (bw !== null && bw !== undefined) {
      const x = cb && cb.r < rev ? cb : undefined;
      battles.push({ r: GW.bracketRounds(d), i: 0, a: bw, b: d.holder, la: x?.la ?? [], lb: x?.lb ?? [], castle: true, ...(x ? { w: x.w, end: x.end, hpA: x.hpA, hpB: x.hpB } : {}) });
    }
  }
  card.draw = {
    size: d.size, rounds: R, revealed: rev, slots: d.slots, ...(d.holder !== undefined ? { holder: d.holder } : {}), battles,
    ...(rev < R ? { nextAt: GW.revealAt(m, d, rev) } : {}),
    guilds: d.guilds.map((g, gi) => ({ gid: g.gid, name: g.name, tag: g.tag, emblem: g.emblem, power: g.power, teams: g.teams.length,
      ...(mine && g.gid === mine.guild_id ? { mine: true as const } : {}), ...(gi === d.holder ? { holder: true as const } : {}) })),
  };
  if (mine) {
    const gi = d.guilds.findIndex(g => g.gid === mine.guild_id);
    if (gi >= 0) card.myTeams = d.guilds[gi].teams.map(t => ({ pub: t.pub, name: t.name, power: t.power, faces: faces(t.snap), ...(t.pub === myPub ? { you: true as const } : {}) }));
    card.registered = !!db.prepare('SELECT 1 FROM guild_war_entries WHERE wid = ? AND account_id = ? AND dropped IS NULL AND h IS NOT NULL').get(wid, mine.account_id);
  }
  if (state === 'finished') {
    const w = db.prepare('SELECT castle_gid, castle_how, settled_at FROM guild_wars WHERE wid = ?').get(wid) as { castle_gid: number | null; castle_how: string | null; settled_at: number | null };
    if (w.settled_at) {
      const g = w.castle_gid ? guildRow(db, w.castle_gid) : undefined;
      card.castle = g ? { gid: g.id, name: g.name, tag: g.tag, emblem: emblemOf(g), how: w.castle_how ?? undefined, wid } : { how: w.castle_how ?? 'vacant', wid };
    }
  }
  return card;
}

export function guildViewOf(db: DB, account: string, p: Profile, now: number): GW.GuildView {
  const mem = memberOf(db, account);
  const cd = cooldownOf(db, account, now);
  const why = p.stats.highestFloor < GUILD.minFloor ? `ตั้งหรือเข้าภาคีได้เมื่อผ่านหอคอยชั้น ${GUILD.minFloor}` : cd ? 'เพิ่งออกจากภาคี — รอครบ 24 ชั่วโมงก่อน' : undefined;
  const castle = castleView(db);
  const myPub = pubOf(db, account);
  let guild: GW.GuildView['guild'];
  if (mem) {
    const g = guildRow(db, mem.guild_id)!;
    const wid = GW.focusWar(now);
    const titles = new Set(castleMembers(db));
    const reg = new Set((db.prepare('SELECT account_id FROM guild_war_entries WHERE wid = ? AND guild_id = ?').all(wid, g.id) as { account_id: string }[]).map(r => r.account_id));
    const members = membersOf(db, g.id).map(x => {
      const pub = pubOf(db, x.account_id);
      return { pub, name: nameOf(db, x.account_id), role: x.role, floor: highestFloor(db, x.account_id), power: x.power, seen: lastSeen(db, x.account_id), joined: x.joined_at,
        ...(x.account_id === account ? { you: true as const } : {}), ...(reg.has(x.account_id) ? { war: true as const } : {}), ...(titles.has(pub) ? { title: WAR.title } : {}) } satisfies GW.MemberView;
    });
    const order: Record<Role, number> = { leader: 0, officer: 1, member: 2 };
    members.sort((a, b) => order[a.role] - order[b.role] || b.power - a.power || a.joined - b.joined);
    const requests = mem.role !== 'member' ? (db.prepare('SELECT account_id, at FROM guild_requests WHERE guild_id = ? ORDER BY at').all(g.id) as { account_id: string; at: number }[])
      .map(r => ({ pub: pubOf(db, r.account_id), name: nameOf(db, r.account_id), floor: highestFloor(db, r.account_id), power: requestPower(db, r.account_id), at: r.at })) : undefined;
    guild = { ...brief(db, g, castle.gid), notice: g.notice, role: mem.role, roster: members, ...(requests ? { requests } : {}) };
  }
  const asked = (db.prepare('SELECT guild_id FROM guild_requests WHERE account_id = ?').all(account) as { guild_id: number }[]).map(r => r.guild_id);
  const n = GW.focusWar(now);
  const lastN = GW.lastFinishedWar(now);
  const hall = (db.prepare('SELECT * FROM guild_castle_hall ORDER BY wid DESC LIMIT ?').all(WAR.hallKeep) as { wid: number; guild_id: number; name: string; tag: string; emblem: string; at: number; how: string }[])
    .map(r => ({ wid: r.wid, gid: r.guild_id, name: r.name, tag: r.tag, emblem: JSON.parse(r.emblem) as GW.Emblem, at: r.at, how: r.how }));
  const last = lastN >= 0 && db.prepare('SELECT 1 FROM guild_wars WHERE wid = ?').get(lastN) ? warCard(db, lastN, now, mem, myPub) : undefined;
  return { online: true, now, canFound: !mem && !why, ...(why ? { why } : {}), ...(cd ? { cooldownUntil: cd } : {}), ...(guild ? { guild } : {}), asked, castle,
    war: warCard(db, n, now, mem, myPub), ...(last ? { last } : {}), hall };
}
/** a requester's power as the leader sees it: their formation's (from their profile, read only) */
function requestPower(db: DB, account: string): number {
  const row = loadRow(db, account);
  if (!row) return 0;
  try { return TM.teamPower(JSON.parse(row.data) as Profile).total; } catch { return 0; }
}

// ------------------------------------------------------------------ commands
const textArg = (max: number): Check => freeText(max * 4);
const emblemArg: Check = obj({ s: int(0, GW.EMBLEM_CRESTS.length - 1), c1: int(0, GW.EMBLEM_FIELDS.length - 1), c2: int(0, GW.EMBLEM_TRIMS.length - 1) });
const gidArg = int(1, 1e9);
const sheet5: Check = arr(nullable(id), 5, 5);
const done = (x: CmdCtx, p: Profile, out: GW.GuildRet, extra?: Pick<GW.GuildView, 'paid' | 'injured'>): Outcome =>
  ({ ok: true, ret: { ...out, view: { ...guildViewOf(x.db, x.account, p, x.now), ...(extra ?? {}) } } satisfies GW.GuildRet });
const need = (x: CmdCtx, roles: Role[]): { m: MemberRow } | { err: Outcome } => {
  const m = memberOf(x.db, x.account);
  if (!m) return { err: no('ยังไม่ได้อยู่ในภาคี') };
  if (!roles.includes(m.role)) return { err: no(roles.length === 1 ? 'เฉพาะหัวหน้าภาคี' : 'เฉพาะหัวหน้าและรองหัวหน้า') };
  return { m };
};
function joinBlock(db: DB, account: string, p: Profile, now: number): string | undefined {
  if (p.stats.highestFloor < GUILD.minFloor) return `เข้าภาคีได้เมื่อผ่านหอคอยชั้น ${GUILD.minFloor}`;
  if (memberOf(db, account)) return 'อยู่ในภาคีอยู่แล้ว';
  const cd = cooldownOf(db, account, now);
  if (cd) return `เพิ่งออกจากภาคี — เข้าภาคีใหม่ได้อีก ${Math.ceil((cd - now) / H)} ชั่วโมง`;
  return undefined;
}
function addMember(db: DB, gid: number, account: string, role: Role, p: Profile | undefined, now: number) {
  db.prepare('INSERT INTO guild_members (account_id, guild_id, role, joined_at, power) VALUES (?, ?, ?, ?, ?)').run(account, gid, role, now, p ? TM.teamPower(p).total : 0);
  db.prepare('DELETE FROM guild_requests WHERE account_id = ?').run(account);
  log(db, gid, 'join', account, { role }, now);
}

export const GUILD_COMMANDS: Record<string, CmdDef> = {
  /** the guild screen (and the castle banner): also pays this player's dues and today's stipend */
  guildHome: {
    args: obj({}), mayNoop: true,
    run: (p, _a, x) => {
      const mem = memberOf(x.db, x.account);
      if (mem) {
        fixLeader(x.db, mem.guild_id, x.now);
        x.db.prepare('UPDATE guild_members SET power = ? WHERE account_id = ?').run(TM.teamPower(p).total, x.account);
      }
      const { paid, injured } = payDues(x.db, x.account, p, x.now);
      return done(x, p, { ok: true }, { ...(paid.length ? { paid } : {}), ...(injured.length ? { injured } : {}) });
    },
    note: ret => { const v = (ret as GW.GuildRet | undefined)?.view; return v?.paid?.length || v?.injured?.length ? `guild dues ${JSON.stringify(v.paid ?? [])} injured=${v.injured?.length ?? 0}` : undefined; },
  },
  guildList: {
    args: obj({ q: textArg(GUILD.name.max) }, ['q']), mayNoop: true,
    run: (p, a: { q?: string }, x) => {
      const q = (a.q ?? '').normalize('NFC').trim().toLowerCase().replace(/[%_\\]/g, '');
      const holder = castleRow(x.db)?.guild_id ?? null;
      const rows = (q
        ? x.db.prepare("SELECT * FROM guilds WHERE disbanded_at IS NULL AND (name_key LIKE ? OR tag_key LIKE ?) ORDER BY castles DESC, war_w DESC, id LIMIT 30").all(`%${q}%`, `%${q.toUpperCase()}%`)
        : x.db.prepare('SELECT * FROM guilds WHERE disbanded_at IS NULL ORDER BY (id = ?) DESC, war_w DESC, castles DESC, id DESC LIMIT 30').all(holder)) as GuildRow[];
      for (const g of rows) fixLeader(x.db, g.id, x.now);
      const list = rows.filter(g => liveGuild(x.db, g.id)).map(g => brief(x.db, g, holder));
      return { ok: true, ret: { ok: true, list } satisfies GW.GuildRet };
    },
  },
  guildCreate: {
    args: obj({ name: textArg(GUILD.name.max), tag: textArg(GUILD.tag.max), emblem: emblemArg, open: bool }),
    run: (p, a: { name: string; tag: string; emblem: GW.Emblem; open: boolean }, x) => {
      const { db, now } = x;
      const why = joinBlock(db, x.account, p, now);
      if (why) return no(why.replace('เข้าภาคีได้', 'ตั้งภาคีได้'));
      if (p.res.gold < GUILD.createGold) return no(`Gold ไม่พอ (ต้องใช้ ${GUILD.createGold.toLocaleString('en-US')})`);
      const n = checkName(a.name);
      if (!n.ok) return no(n.why);
      const t = checkTag(a.tag);
      if (!t.ok) return no(t.why);
      if (db.prepare('SELECT 1 FROM guilds WHERE name_key = ?').get(GW.nameKey(n.name))) return no('ชื่อภาคีนี้มีผู้ใช้แล้ว');
      if (db.prepare('SELECT 1 FROM guilds WHERE tag_key = ?').get(t.tag)) return no('ตราย่อนี้มีผู้ใช้แล้ว');
      p.res.gold -= GUILD.createGold;
      const info = db.prepare('INSERT INTO guilds (name, name_key, tag, tag_key, emblem, open, created_at, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
        .run(n.name, GW.nameKey(n.name), t.tag, t.tag, JSON.stringify(a.emblem), a.open ? 1 : 0, now, x.account);
      const gid = Number(info.lastInsertRowid);
      addMember(db, gid, x.account, 'leader', p, now);
      log(db, gid, 'create', x.account, { name: n.name, tag: t.tag, gold: GUILD.createGold }, now);
      return { ...done(x, p, { ok: true, msg: `ก่อตั้งภาคี ${n.name} [${t.tag}] แล้ว!` }), note: `guild create #${gid} ${t.tag} gold=-${GUILD.createGold}` };
    },
  },
  guildJoin: {
    args: obj({ gid: gidArg }),
    run: (p, a: { gid: number }, x) => {
      const { db, now } = x;
      const why = joinBlock(db, x.account, p, now);
      if (why) return no(why);
      const g = liveGuild(db, a.gid);
      if (!g) return no('ไม่พบภาคีนี้');
      fixLeader(db, g.id, now);
      if (countMembers(db, g.id) >= GUILD.maxMembers) return no(`ภาคีเต็มแล้ว (${GUILD.maxMembers} คน)`);
      if (g.open) { addMember(db, g.id, x.account, 'member', p, now); return done(x, p, { ok: true, msg: `เข้าร่วมภาคี ${g.name} แล้ว!` }); }
      if (db.prepare('SELECT 1 FROM guild_requests WHERE guild_id = ? AND account_id = ?').get(g.id, x.account)) return no('ส่งคำขอไปแล้ว — รอหัวหน้าภาคีตอบ');
      const open = (db.prepare('SELECT COUNT(*) n FROM guild_requests WHERE account_id = ?').get(x.account) as { n: number }).n;
      if (open >= GUILD.requests.open) return no(`ส่งคำขอค้างไว้ได้ไม่เกิน ${GUILD.requests.open} ภาคี`);
      const hour = (db.prepare("SELECT COUNT(*) n FROM guild_log WHERE kind = 'request' AND account_id = ? AND ts > ?").get(x.account, now - H) as { n: number }).n;
      if (hour >= GUILD.requests.perHour) return no('ส่งคำขอถี่เกินไป ลองใหม่ภายหลัง');
      const waiting = (db.prepare('SELECT COUNT(*) n FROM guild_requests WHERE guild_id = ?').get(g.id) as { n: number }).n;
      if (waiting >= GUILD.requests.perGuild) return no('ภาคีนี้มีคำขอรออยู่มากแล้ว ลองใหม่ภายหลัง');
      db.prepare('INSERT INTO guild_requests (guild_id, account_id, at) VALUES (?, ?, ?)').run(g.id, x.account, now);
      log(db, g.id, 'request', x.account, undefined, now);
      return done(x, p, { ok: true, msg: `ส่งคำขอเข้าภาคี ${g.name} แล้ว` });
    },
  },
  guildCancel: {
    args: obj({ gid: gidArg }),
    run: (p, a: { gid: number }, x) => {
      if (!x.db.prepare('DELETE FROM guild_requests WHERE guild_id = ? AND account_id = ?').run(a.gid, x.account).changes) return no('ไม่มีคำขอนี้');
      return done(x, p, { ok: true, msg: 'ยกเลิกคำขอแล้ว' });
    },
  },
  guildAnswer: {
    args: obj({ pub: id, accept: bool }),
    run: (p, a: { pub: string; accept: boolean }, x) => {
      const r = need(x, ['leader', 'officer']);
      if ('err' in r) return r.err;
      const { db, now } = x;
      const acc = requesterByPub(db, r.m.guild_id, a.pub);
      if (!acc) return no('ไม่พบคำขอนี้');
      if (!a.accept) { db.prepare('DELETE FROM guild_requests WHERE guild_id = ? AND account_id = ?').run(r.m.guild_id, acc); log(db, r.m.guild_id, 'reject', acc, { by: x.account }, now); return done(x, p, { ok: true, msg: 'ปฏิเสธคำขอแล้ว' }); }
      if (countMembers(db, r.m.guild_id) >= GUILD.maxMembers) return no(`ภาคีเต็มแล้ว (${GUILD.maxMembers} คน)`);
      const row = loadRow(db, acc);
      const prof = row ? (JSON.parse(row.data) as Profile) : undefined;
      const why = prof ? joinBlock(db, acc, prof, now) : 'ผู้เล่นนี้ไม่มีโปรไฟล์ออนไลน์';
      if (why) { db.prepare('DELETE FROM guild_requests WHERE guild_id = ? AND account_id = ?').run(r.m.guild_id, acc); return no(`รับไม่ได้: ${why}`); }
      if (db.prepare('SELECT banned FROM accounts WHERE id = ?').pluck().get(acc)) return no('บัญชีนี้ถูกระงับ');
      addMember(db, r.m.guild_id, acc, 'member', prof, now);
      return done(x, p, { ok: true, msg: `รับ ${nameOf(db, acc)} เข้าภาคีแล้ว` });
    },
  },
  guildLeave: {
    args: obj({}),
    run: (p, _a, x) => {
      const m = memberOf(x.db, x.account);
      if (!m) return no('ยังไม่ได้อยู่ในภาคี');
      if (m.role === 'leader') {
        if (countMembers(x.db, m.guild_id) > 1) return no('หัวหน้าภาคีต้องโอนตำแหน่งก่อนออก (หรือยุบภาคี)');
        disbandRow(x.db, m.guild_id, x.now, 'leader left alone');
        setCooldown(x.db, x.account, x.now);
        return done(x, p, { ok: true, msg: 'ออกจากภาคีและยุบภาคีแล้ว' });
      }
      removeMember(x.db, m, x.now, 'leave');
      return done(x, p, { ok: true, msg: `ออกจากภาคีแล้ว — เข้าภาคีใหม่ได้หลัง ${GUILD.leaveCooldownH} ชั่วโมง` });
    },
  },
  guildKick: {
    args: obj({ pub: id }),
    run: (p, a: { pub: string }, x) => {
      const r = need(x, ['leader', 'officer']);
      if ('err' in r) return r.err;
      const t = memberByPub(x.db, r.m.guild_id, a.pub);
      if (!t) return no('ไม่พบสมาชิกนี้');
      if (t.account_id === x.account) return no('ใช้ "ออกจากภาคี" แทน');
      if (t.role === 'leader' || (t.role === 'officer' && r.m.role !== 'leader')) return no('ไม่มีสิทธิ์เชิญสมาชิกคนนี้ออก');
      removeMember(x.db, t, x.now, 'kick', x.account);
      return done(x, p, { ok: true, msg: `เชิญ ${nameOf(x.db, t.account_id)} ออกจากภาคีแล้ว` });
    },
  },
  guildRole: {
    args: obj({ pub: id, role: (v, path) => (v === 'officer' || v === 'member' ? undefined : `${path}: officer | member`) }),
    run: (p, a: { pub: string; role: 'officer' | 'member' }, x) => {
      const r = need(x, ['leader']);
      if ('err' in r) return r.err;
      const t = memberByPub(x.db, r.m.guild_id, a.pub);
      if (!t || t.role === 'leader') return no('ไม่พบสมาชิกนี้');
      if (t.role === a.role) return no('ตำแหน่งเดิมอยู่แล้ว');
      if (a.role === 'officer' && (x.db.prepare("SELECT COUNT(*) n FROM guild_members WHERE guild_id = ? AND role = 'officer'").get(r.m.guild_id) as { n: number }).n >= GUILD.maxOfficers)
        return no(`มีรองหัวหน้าได้ไม่เกิน ${GUILD.maxOfficers} คน`);
      x.db.prepare('UPDATE guild_members SET role = ? WHERE account_id = ?').run(a.role, t.account_id);
      log(x.db, r.m.guild_id, a.role === 'officer' ? 'promote' : 'demote', t.account_id, { by: x.account }, x.now);
      return done(x, p, { ok: true, msg: a.role === 'officer' ? 'แต่งตั้งรองหัวหน้าแล้ว' : 'ปลดเป็นสมาชิกแล้ว' });
    },
  },
  guildTransfer: {
    args: obj({ pub: id }),
    run: (p, a: { pub: string }, x) => {
      const r = need(x, ['leader']);
      if ('err' in r) return r.err;
      const t = memberByPub(x.db, r.m.guild_id, a.pub);
      if (!t || t.account_id === x.account) return no('ไม่พบสมาชิกนี้');
      const officers = (x.db.prepare("SELECT COUNT(*) n FROM guild_members WHERE guild_id = ? AND role = 'officer' AND account_id != ?").get(r.m.guild_id, t.account_id) as { n: number }).n;
      x.db.prepare("UPDATE guild_members SET role = 'leader' WHERE account_id = ?").run(t.account_id);
      x.db.prepare('UPDATE guild_members SET role = ? WHERE account_id = ?').run(officers < GUILD.maxOfficers ? 'officer' : 'member', x.account);
      log(x.db, r.m.guild_id, 'transfer', t.account_id, { from: x.account }, x.now);
      return done(x, p, { ok: true, msg: `โอนหัวหน้าภาคีให้ ${nameOf(x.db, t.account_id)} แล้ว` });
    },
  },
  guildDisband: {
    args: obj({ confirm: textArg(GUILD.name.max) }),
    run: (p, a: { confirm: string }, x) => {
      const r = need(x, ['leader']);
      if ('err' in r) return r.err;
      const g = guildRow(x.db, r.m.guild_id)!;
      if (countMembers(x.db, g.id) > 1 && GW.nameKey(a.confirm) !== g.name_key) return no('พิมพ์ชื่อภาคีให้ตรงเพื่อยืนยันการยุบ');
      disbandRow(x.db, g.id, x.now, 'leader');
      setCooldown(x.db, x.account, x.now);
      return done(x, p, { ok: true, msg: `ยุบภาคี ${g.name} แล้ว` });
    },
  },
  guildSettings: {
    args: obj({ notice: textArg(GUILD.noticeMax), open: bool, emblem: emblemArg }, ['notice', 'open', 'emblem']),
    run: (p, a: { notice?: string; open?: boolean; emblem?: GW.Emblem }, x) => {
      const r = need(x, ['leader', 'officer']);
      if ('err' in r) return r.err;
      if ((a.open !== undefined || a.emblem) && r.m.role !== 'leader') return no('เฉพาะหัวหน้าภาคี');
      const { db, now } = x;
      if (a.notice !== undefined) {
        const t = a.notice.trim() ? cleanText(a.notice, GUILD.noticeMax) : { ok: true, text: '' };
        if (!t.ok) return no(t.why ?? 'ข้อความไม่ถูกต้อง');
        const recent = (db.prepare("SELECT COUNT(*) n FROM guild_log WHERE guild_id = ? AND kind = 'notice' AND ts > ?").get(r.m.guild_id, now - H) as { n: number }).n;
        if (recent >= 20) return no('แก้ประกาศถี่เกินไป ลองใหม่ภายหลัง');
        db.prepare('UPDATE guilds SET notice = ? WHERE id = ?').run(t.text, r.m.guild_id);
        log(db, r.m.guild_id, 'notice', x.account, undefined, now);
      }
      if (a.open !== undefined) db.prepare('UPDATE guilds SET open = ? WHERE id = ?').run(a.open ? 1 : 0, r.m.guild_id);
      if (a.emblem) db.prepare('UPDATE guilds SET emblem = ? WHERE id = ?').run(JSON.stringify(a.emblem), r.m.guild_id);
      return done(x, p, { ok: true, msg: 'บันทึกแล้ว' });
    },
  },
  guildInfo: {
    args: obj({ gid: gidArg }), mayNoop: true,
    run: (_p, a: { gid: number }, x) => {
      const g = liveGuild(x.db, a.gid);
      if (!g) return no('ไม่พบภาคีนี้');
      const titles = new Set(castleMembers(x.db));
      const members = membersOf(x.db, g.id).map(m => { const pub = pubOf(x.db, m.account_id); return { pub, name: nameOf(x.db, m.account_id), role: m.role, floor: highestFloor(x.db, m.account_id), power: m.power, seen: 0, joined: m.joined_at, ...(titles.has(pub) ? { title: WAR.title } : {}) }; });
      return { ok: true, ret: { ok: true, guild: { ...brief(x.db, g, castleRow(x.db)?.guild_id), notice: g.notice }, members } satisfies GW.GuildRet };
    },
  },
  // ---------------------------------------------------------------- the war
  warRegister: {
    args: obj({ sheet: sheet5 }),
    run: (p, a: { sheet: Sheet }, x) => {
      const { db, now } = x;
      const m = memberOf(db, x.account);
      if (!m) return no('ต้องอยู่ในภาคีก่อนลงทะเบียน');
      const wid = GW.focusWar(now), meta = GW.warMeta(wid);
      const st = GW.warState(meta, now);
      if (st !== 'open') return no(st === 'upcoming' ? 'ยังไม่เปิดลงทะเบียน (เปิด 24 ชั่วโมงก่อนศึก)' : 'ปิดลงทะเบียนแล้ว');
      const why = GT.signupBlock(p, a.sheet);
      if (why) return no(why);
      const snap = GA.teamSnap(p, a.sheet);
      const h = putSnap(db, snap, now);
      const prev = db.prepare('SELECT at FROM guild_war_entries WHERE wid = ? AND account_id = ?').get(wid, x.account) as { at: number } | undefined;
      db.prepare(`INSERT INTO guild_war_entries (wid, account_id, guild_id, sheet, power, h, at) VALUES (?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(wid, account_id) DO UPDATE SET guild_id = excluded.guild_id, sheet = excluded.sheet, power = excluded.power, h = excluded.h`)
        .run(wid, x.account, m.guild_id, JSON.stringify(a.sheet), snap.power, h, prev?.at ?? now);
      return done(x, p, { ok: true, msg: prev ? 'เปลี่ยนทีมแล้ว — ทีมจะถูกบันทึกตอนปิดลงทะเบียน' : `ลงทะเบียนทีมสำหรับ${WAR.th}แล้ว!` });
    },
  },
  warWithdraw: {
    args: obj({}),
    run: (p, _a, x) => {
      const wid = GW.focusWar(x.now);
      if (GW.warState(GW.warMeta(wid), x.now) !== 'open') return no('ปิดลงทะเบียนแล้ว ถอนไม่ได้');
      if (!x.db.prepare('DELETE FROM guild_war_entries WHERE wid = ? AND account_id = ?').run(wid, x.account).changes) return no('ยังไม่ได้ลงทะเบียน');
      return done(x, p, { ok: true, msg: 'ถอนทีมแล้ว' });
    },
  },
  warReplay: {
    args: obj({ wid: int(0, 1e6), r: int(0, 8), i: int(0, 15) }), mayNoop: true,
    run: (_p, a: { wid: number; r: number; i: number }, x) => {
      const L = loadDraw(x.db, a.wid);
      if (!L) return no('ไม่พบศึกนี้');
      const b = battlesOf(x.db, a.wid).find(y => y.r === a.r && y.i === a.i);
      if (!b || b.r >= GW.revealedRounds(GW.warMeta(a.wid), L.draw, x.now)) return no('ยังดูศึกนี้ไม่ได้');
      const mem = memberOf(x.db, x.account);
      return { ok: true, ret: { ok: true, match: GW.warMatchInit(L.draw, b, mem?.guild_id, pubOf(x.db, x.account)) } satisfies GW.GuildRet };
    },
  },
};

// ------------------------------------------------------------------ the guild chat (light endpoints like the world chat)
export function registerGuildChat(app: FastifyInstance, db: DB) {
  const C = GUILD.chat;
  app.get('/api/v1/guild/chat', {
    preHandler: app.requireAccount,
    schema: { querystring: { type: 'object', additionalProperties: false, properties: { since: { type: 'integer', minimum: 0 } } } },
  }, async (req, reply) => {
    reply.header('cache-control', 'no-store');
    const m = memberOf(db, req.account!.id);
    if (!m) return reply.code(403).send({ error: 'no_guild', message: 'ยังไม่ได้อยู่ในภาคี' });
    const since = (req.query as { since?: number }).since ?? 0;
    const cols = 'id, ts, account_id, pub, name, text';
    const rows = (since > 0 ? db.prepare(`SELECT ${cols} FROM guild_chat WHERE guild_id = ? AND id > ? AND deleted_at IS NULL ORDER BY id LIMIT 50`).all(m.guild_id, since)
      : (db.prepare(`SELECT ${cols} FROM guild_chat WHERE guild_id = ? AND deleted_at IS NULL ORDER BY id DESC LIMIT 50`).all(m.guild_id) as unknown[]).reverse()) as
      { id: number; ts: number; account_id: string; pub: string; name: string; text: string }[];
    const msgs = rows.map(r => ({ id: r.id, t: r.ts, from: r.pub, name: r.name, text: r.text, ...(r.account_id === req.account!.id ? { mine: true } : {}) }));
    return { now: Date.now(), last: msgs.length ? msgs[msgs.length - 1].id : since, msgs };
  });
  app.post('/api/v1/guild/chat', {
    preHandler: app.requireAccount, bodyLimit: 4096,
    schema: { body: { type: 'object', required: ['text'], additionalProperties: false, properties: { text: { type: 'string', maxLength: C.maxLen * 8 }, cid: { type: 'string', pattern: '^[A-Za-z0-9_-]{6,40}$' } } } },
  }, async (req, reply) => {
    const account = req.account!.id;
    const b = req.body as { text: string; cid?: string };
    const r = db.transaction(() => postGuildChat(db, account, b.text, b.cid, Date.now()))();
    if (!r.ok) return reply.code(r.code).send({ error: r.error, message: r.message });
    return reply.code(201).send({ ok: true, msg: r.msg });
  });
}
export function postGuildChat(db: DB, account: string, raw: unknown, cid: string | undefined, now: number):
  { ok: true; msg: { id: number; t: number; from: string; name: string; text: string; mine: true } } | { ok: false; code: number; error: string; message: string } {
  const C = GUILD.chat;
  const m = memberOf(db, account);
  if (!m) return { ok: false, code: 403, error: 'no_guild', message: 'ยังไม่ได้อยู่ในภาคี' };
  const mute = db.prepare('SELECT 1 FROM chat_mutes WHERE account_id = ? AND until > ?').get(account, now);
  if (mute) return { ok: false, code: 403, error: 'muted', message: 'ถูกปิดการแชทชั่วคราว' };
  if (cid) {
    const dup = db.prepare('SELECT id, ts, pub, name, text FROM guild_chat WHERE account_id = ? AND cid = ?').get(account, cid) as { id: number; ts: number; pub: string; name: string; text: string } | undefined;
    if (dup) return { ok: true, msg: { id: dup.id, t: dup.ts, from: dup.pub, name: dup.name, text: dup.text, mine: true } };
  }
  const c = cleanText(raw, C.maxLen);
  if (!c.ok) return { ok: false, code: 400, error: 'bad_text', message: c.why! };
  const recent = db.prepare('SELECT ts FROM guild_chat WHERE account_id = ? AND ts > ? ORDER BY ts DESC').all(account, now - 300_000) as { ts: number }[];
  if (recent[0] && now - recent[0].ts < C.gapMs) return { ok: false, code: 429, error: 'rate_limited', message: `ส่งได้ทุก ${C.gapMs / 1000} วินาที` };
  if (recent.length >= C.per5min) return { ok: false, code: 429, error: 'rate_limited', message: `ส่งได้ไม่เกิน ${C.per5min} ข้อความใน 5 นาที` };
  const pub = pubOf(db, account), name = nameOf(db, account);
  const info = db.prepare('INSERT INTO guild_chat (guild_id, ts, account_id, pub, name, text, cid) VALUES (?, ?, ?, ?, ?, ?, ?)').run(m.guild_id, now, account, pub, name, c.text, cid ?? null);
  return { ok: true, msg: { id: Number(info.lastInsertRowid), t: now, from: pub, name, text: c.text, mine: true } };
}

// ------------------------------------------------------------------ admin, bans, housekeeping
/** a banned account leaves its guild at once (a leader's guild passes on by succession; alone it is disbanded) and its requests go */
export function guildOnBan(db: DB, account: string, now: number) {
  db.prepare('DELETE FROM guild_requests WHERE account_id = ?').run(account);
  const m = memberOf(db, account);
  if (!m) return { guild: null };
  if (m.role === 'leader') {
    // the leader's place goes to the most senior officer, else member (seen or not), before the ban removes them
    const next = membersOf(db, m.guild_id).filter(x => x.account_id !== account).sort((a, b) => (a.role === 'officer' ? 0 : 1) - (b.role === 'officer' ? 0 : 1) || a.joined_at - b.joined_at)[0];
    if (next) db.prepare("UPDATE guild_members SET role = 'leader' WHERE account_id = ?").run(next.account_id);
    db.prepare("UPDATE guild_members SET role = 'member' WHERE account_id = ?").run(account);
  }
  removeMember(db, { ...m, role: 'member' }, now, 'ban');
  return { guild: m.guild_id };
}
export function adminGuildRename(db: DB, gid: number, name: string, tag?: string, now = Date.now()) {
  return db.transaction(() => {
    const g = liveGuild(db, gid);
    if (!g) throw new Error(`no guild ${gid}`);
    const n = checkName(name);
    if (!n.ok) throw new Error(n.why);
    if (db.prepare('SELECT 1 FROM guilds WHERE name_key = ? AND id != ?').get(GW.nameKey(n.name), gid)) throw new Error('name taken');
    let t = g.tag;
    if (tag) { const c = checkTag(tag); if (!c.ok) throw new Error(c.why); if (db.prepare('SELECT 1 FROM guilds WHERE tag_key = ? AND id != ?').get(c.tag, gid)) throw new Error('tag taken'); t = c.tag; }
    db.prepare('UPDATE guilds SET name = ?, name_key = ?, tag = ?, tag_key = ? WHERE id = ?').run(n.name, GW.nameKey(n.name), t, t, gid);
    log(db, gid, 'admin-rename', null, { from: [g.name, g.tag], to: [n.name, t] }, now);
    writeLedger(db, { account: `guild:${gid}`, cmd: 'admin:guild-rename', ok: true, note: `${g.name} [${g.tag}] -> ${n.name} [${t}]`, ts: now });
    return { gid, name: n.name, tag: t };
  })();
}
export function adminGuildDisband(db: DB, gid: number, reason: string, now = Date.now()) {
  if (!reason.trim()) throw new Error('a reason is required');
  return db.transaction(() => {
    const g = liveGuild(db, gid);
    if (!g) throw new Error(`no guild ${gid}`);
    const members = countMembers(db, gid);
    disbandRow(db, gid, now, `admin: ${reason}`);
    writeLedger(db, { account: `guild:${gid}`, cmd: 'admin:guild-disband', ok: true, note: reason, ts: now });
    return { gid, disbanded: true, members };
  })();
}
export function adminGuildInfo(db: DB, gid: number) {
  const g = guildRow(db, gid);
  if (!g) throw new Error(`no guild ${gid}`);
  return { guild: g, members: membersOf(db, gid), requests: db.prepare('SELECT * FROM guild_requests WHERE guild_id = ?').all(gid),
    log: db.prepare('SELECT * FROM guild_log WHERE guild_id = ? ORDER BY id DESC LIMIT 50').all(gid), castle: castleRow(db) ?? null };
}
/** nightly (backup job): old wars (draws, battles, dues paid), old chat and log lines; the hall and the castle are kept */
export function guildHousekeeping(db: DB, now: number, keepDays = 35) {
  return db.transaction(() => {
    const cut = now - keepDays * DAY;
    const old = (db.prepare('SELECT wid FROM guild_wars WHERE settled_at IS NOT NULL AND settled_at < ?').all(cut) as { wid: number }[]).map(r => r.wid);
    for (const wid of old) {
      db.prepare('DELETE FROM guild_war_battles WHERE wid = ?').run(wid);
      db.prepare('DELETE FROM guild_war_snaps WHERE wid = ?').run(wid);
      db.prepare('DELETE FROM guild_war_entries WHERE wid = ?').run(wid);
      db.prepare('DELETE FROM guild_wars WHERE wid = ?').run(wid);
    }
    const dues = db.prepare('DELETE FROM guild_war_dues WHERE paid_at IS NOT NULL AND paid_at < ?').run(cut).changes;
    const chat = db.prepare('DELETE FROM guild_chat WHERE ts < ?').run(now - 7 * DAY).changes;
    const logs = db.prepare('DELETE FROM guild_log WHERE ts < ?').run(now - 90 * DAY).changes;
    const stip = db.prepare('DELETE FROM guild_stipends WHERE at < ?').run(cut).changes;
    db.prepare('DELETE FROM guild_cooldowns WHERE until < ?').run(now);
    DRAWS.delete(db);
    return { wars: old.length, dues, chat, logs, stipends: stip };
  })();
}
/** tests: forget the cached draws */
export const resetGuildCaches = (db: DB) => DRAWS.delete(db);
