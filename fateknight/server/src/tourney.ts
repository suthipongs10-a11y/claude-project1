/**
 * The online งานประลองของราชา (the King's tournament; rules, calendar and prizes in game/src/core/tourney.ts, the
 * offline form in game/src/game/tourney.ts). Migration 7: sign-ups (tourney_entries), drawn and decided brackets
 * (tourneys), champions (tourney_champions: the title holders and the hall of fame).
 *
 *  - Sign-up (`tourneySignup`): while the tournament is open, with exactly five healthy knights; the team is frozen
 *    as a snapshot (arena_snaps) at once, re-signing replaces it, the royal tournament's fee (one arena ticket) is
 *    taken once and given back on withdrawal. Sign-up stops when the bracket's maximum is reached.
 *  - Draw and results (`tourneyBuildDue`): once the lock time has passed, the first request (any player's
 *    `tourneyHome`) or the minute timer (app.ts) draws the bracket from the entries (in sign-up order) plus the houses
 *    (the same as offline: core/tourney.ts), and decides every match on the worker pool (one iso duel each, the
 *    server's own seed from the tournament id), round by round. Stored once (INSERT OR IGNORE: two builders racing
 *    write the same thing). Nothing depends on when this runs, so a server that was down at the lock catches up on
 *    the next request with the same result. Rounds are revealed to clients by the clock only.
 *  - The end (`tourneyAnnounce`): at the final's time the champion is stored (title holder until the next champion of
 *    the tier) and the herald's line goes to the world chat.
 *  - Each player's own result is settled in their own next tourney command (their profile): placement, prize (fixed
 *    then), injuries of the knights that fell in their last match (never a death). The prize waits for
 *    `tourneyClaim`, paid once.
 */
import type { CmdDef, Outcome, PreCtx } from './commands.js';
import type { DB } from './db.js';
import { arr, id, int, none, nullable, obj, oneOf, type Check } from './schema.js';
import { createHash } from 'node:crypto';
import { A, GA, GI, GT, GW, TN } from './shared.js';
import type { ArenaSnap, BattleState, Profile, Sheet } from './shared.js';
import { arenaRow, getSnap, putSnap } from './arena.js';
import { postSystem } from './social.js';
import { avatarOf } from './profile.js';

const { TOURNEY } = TN;
type Tier = TN.Tier;
const no = (msg: string): Outcome => ({ ok: false, ret: { ok: false, msg } satisfies TN.TRet });
const lockMsg = () => `งานประลองเปิดพร้อมอารีน่า เมื่อผ่านหอคอยชั้น ${TOURNEY.unlockFloor}`;
const unlocked = (p: Profile) => p.stats.highestFloor >= A.ARENA.unlockFloor;

export interface EntryRow {
  tid: string; account_id: string; pub: string; name: string; snap_hash: string; power: number; fee: number; signed_at: number; updated_at: number;
  place: string | null; prize: string | null; injured: string | null; settled_at: number | null; claimed_at: number | null;
}
interface TourneyRow { tid: string; tier: string; n: number; bracket: string; results: string; built_at: number; verify_ms: number | null; announced_at: number | null }
/** a stored bracket entrant: a player's snapshot by hash, a house by key + rating */
type StoredEntrant = Omit<TN.TEntrant, 'snap'> & { h?: string };

// ------------------------------------------------------------------ brackets (immutable once stored: cached)
const BR = new WeakMap<DB, Map<string, { br: TN.Bracket; res: TN.MatchRes[][] }>>();
function loaded(db: DB, tid: string): { br: TN.Bracket; res: TN.MatchRes[][] } | undefined {
  let c = BR.get(db);
  if (!c) { c = new Map(); BR.set(db, c); }
  const hit = c.get(tid);
  if (hit) return hit;
  const row = db.prepare('SELECT bracket, results FROM tourneys WHERE tid = ?').get(tid) as Pick<TourneyRow, 'bracket' | 'results'> | undefined;
  if (!row) return undefined;
  const st = JSON.parse(row.bracket) as { tid: string; size: number; slots: StoredEntrant[] };
  const slots = st.slots.map(({ h, ...e }): TN.TEntrant => (h ? { ...e, snap: getSnap(db, h) ?? { v: 1, m: [], power: 0 } } : e));
  const out = { br: { tid: st.tid, size: st.size, slots }, res: JSON.parse(row.results) as TN.MatchRes[][] };
  c.set(tid, out);
  if (c.size > 16) c.delete(c.keys().next().value!);
  return out;
}

const metaOf = (tid: string) => { const x = TN.parseTid(tid)!; return TN.tourneyMeta(x.tier, x.n); };
/** the tournaments a request may need: the shown and the last finished one of each tier */
const dueTids = (now: number) => TN.TIERS.flatMap(t => [...new Set([TN.lastFinishedN(t, now), TN.focusN(t, now)])].map(n => TN.tidOf(t, n)));
/** a sign-up racing the lock by a moment is in or out by its own clock: the draw waits this long after the lock */
const DRAW_GRACE = 2_000;

/** draw and decide every tournament whose lock has passed and that is not stored yet (idempotent) */
export async function tourneyBuildDue(db: DB, now: number, verify: (s: BattleState) => Promise<BattleState>, also: string[] = []): Promise<string[]> {
  const built: string[] = [];
  for (const tid of [...new Set([...dueTids(now), ...also])]) {
    const m = metaOf(tid);
    if (now < m.lockAt + DRAW_GRACE) continue;
    if (db.prepare('SELECT 1 FROM tourneys WHERE tid = ?').get(tid)) continue;
    const t0 = Date.now();
    const entries = db.prepare('SELECT * FROM tourney_entries WHERE tid = ? ORDER BY signed_at, account_id').all(tid) as EntryRow[];
    const people: TN.TEntrant[] = [];
    const hashOf = new Map<string, string>();
    for (const e of entries) {
      const snap = getSnap(db, e.snap_hash);
      if (!snap) continue;
      people.push({ id: e.pub, name: e.name, power: e.power, house: TN.houseOf(e.pub), snap });
      hashOf.set(e.pub, e.snap_hash);
    }
    const br = TN.buildBracket(tid, people);
    const res: TN.MatchRes[][] = [];
    for (let r = 0; r < TN.roundsOf(br.size); r++) {
      const pairs = TN.roundPairs(br, res, r)!;
      const finals = await Promise.all(pairs.map(([a, b], i) => verify(TN.createMatch(br.slots[a], br.slots[b], TN.matchSeed(tid, r, i)))));
      res.push(finals.map((f, i) => TN.matchResult(f, br.slots[pairs[i][0]], br.slots[pairs[i][1]])));
    }
    const stored = { tid, size: br.size, slots: br.slots.map(({ snap, ...e }): StoredEntrant => (snap ? { ...e, h: hashOf.get(e.id) } : e)) };
    const x = TN.parseTid(tid)!;
    const info = db.prepare('INSERT OR IGNORE INTO tourneys (tid, tier, n, bracket, results, built_at, verify_ms) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(tid, x.tier, x.n, JSON.stringify(stored), JSON.stringify(res), now, Date.now() - t0);
    if (info.changes) built.push(tid);
  }
  return built;
}

/** crown the champions whose final is due (once each): title, hall of fame, the herald's line in the world chat */
export function tourneyAnnounce(db: DB, now: number): TN.Champion[] {
  const out: TN.Champion[] = [];
  const rows = db.prepare('SELECT tid FROM tourneys WHERE announced_at IS NULL').all() as { tid: string }[];
  for (const { tid } of rows) {
    const m = metaOf(tid);
    if (now < m.endAt) continue;
    const t = loaded(db, tid);
    const c = t && TN.championOf(t.br, t.res);
    const claimed = db.prepare('UPDATE tourneys SET announced_at = ? WHERE tid = ? AND announced_at IS NULL').run(now, tid).changes;
    if (!c || !claimed) continue;
    const acc = c.bot ? null : (db.prepare('SELECT account_id FROM arena_players WHERE pub = ?').get(c.id) as { account_id: string } | undefined)?.account_id ?? null;
    db.prepare('INSERT OR IGNORE INTO tourney_champions (tid, tier, n, pub, account_id, name, title, data, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .run(tid, c.tier, c.n, c.id, acc, c.name, c.title, JSON.stringify(c), c.at);
    // a tournament long past (the server was down for days) is crowned quietly
    if (now - c.at < TOURNEY.heraldHours * 36e5) postSystem(db, `📯 ${TN.heraldText(c)}`, now);
    out.push(c);
  }
  return out;
}

/** the minute timer (app.ts) and every tourneyHome: draw what is due, then crown what is due */
export async function tourneyTick(db: DB, now: number, verify: (s: BattleState) => Promise<BattleState>) {
  const built = await tourneyBuildDue(db, now, verify);
  const crowned = db.transaction(() => tourneyAnnounce(db, now))();
  return { built, crowned: crowned.map(c => c.tid) };
}

// ------------------------------------------------------------------ titles (shown beside names: arena board, tower board, chat)
/** the current title holders: public id -> titles (royal first) */
export function titlesByPub(db: DB): Map<string, string[]> {
  const out = new Map<string, string[]>();
  for (const tier of TN.TIERS) {
    const r = db.prepare('SELECT pub, title FROM tourney_champions WHERE tier = ? ORDER BY n DESC LIMIT 1').get(tier) as { pub: string; title: string } | undefined;
    if (r) out.set(r.pub, [...(out.get(r.pub) ?? []), r.title]);
  }
  // ศึกชิงปราสาท (src/guild.ts): every member of the guild holding the castle (after the tournament titles)
  const rows = db.prepare(`SELECT m.account_id, a.pub FROM guild_castle c JOIN guilds g ON g.id = c.guild_id AND g.disbanded_at IS NULL
    JOIN guild_members m ON m.guild_id = g.id LEFT JOIN arena_players a ON a.account_id = m.account_id WHERE c.id = 1`).all() as { account_id: string; pub: string | null }[];
  for (const r of rows) {
    const pub = r.pub ?? 't:' + createHash('sha256').update('tower|' + r.account_id).digest('base64url').slice(0, 16); // social.ts pubOf
    out.set(pub, [...(out.get(pub) ?? []), GW.WAR.title]);
  }
  return out;
}
export const titleOf = (titles: Map<string, string[]>, pub: string): { title?: string } => {
  const t = titles.get(pub);
  return t?.length ? { title: t[0] } : {};
};

// ------------------------------------------------------------------ a player's own results
function settleMine(db: DB, account: string, p: Profile, now: number) {
  const rows = db.prepare('SELECT * FROM tourney_entries WHERE account_id = ? AND settled_at IS NULL').all(account) as EntryRow[];
  for (const e of rows) {
    const m = metaOf(e.tid);
    if (now < m.endAt) continue;
    const t = loaded(db, e.tid);
    if (!t) continue;
    const slot = t.br.slots.findIndex(s => s.id === e.pub);
    const pl = slot >= 0 ? TN.placeOf(t.br, t.res, slot) : undefined;
    const tier = TN.parseTid(e.tid)!.tier;
    const prize = pl ? TN.prizeFor(tier, pl.place, p.stats.highestFloor) : undefined;
    const injured = pl ? GI.applyInjuries(p, TN.lastFallen(t.res, pl.last)) : [];
    db.prepare('UPDATE tourney_entries SET place = ?, prize = ?, injured = ?, settled_at = ? WHERE tid = ? AND account_id = ?')
      .run(pl?.place ?? null, prize ? JSON.stringify(prize) : null, JSON.stringify(injured), now, e.tid, account);
  }
}

// ------------------------------------------------------------------ the view (same shape as offline)
function card(db: DB, account: string, tid: string, now: number, titles: Map<string, string[]>): TN.TCard {
  const x = TN.parseTid(tid)!, m = metaOf(tid);
  const me = db.prepare('SELECT * FROM tourney_entries WHERE tid = ? AND account_id = ?').get(tid, account) as EntryRow | undefined;
  const signed = (db.prepare('SELECT COUNT(*) n FROM tourney_entries WHERE tid = ?').get(tid) as { n: number }).n;
  const t = now >= m.lockAt ? loaded(db, tid) : undefined;
  const mySnap = me ? getSnap(db, me.snap_hash) : undefined;
  const tl = new Map<string, string>();
  if (t) for (const e of t.br.slots) { const v = titles.get(e.id); if (v?.length) tl.set(e.id, v[0]); }
  const result = me?.settled_at && me.place ? {
    place: me.place as TN.Place, prize: JSON.parse(me.prize!) as TN.Prize, claimed: !!me.claimed_at,
    injured: JSON.parse(me.injured ?? '[]') as { uuid: string; name: string }[],
  } : undefined;
  return {
    tid, tier: x.tier, n: x.n, state: TN.tourneyState(m, now), openAt: m.openAt, lockAt: m.lockAt, startAt: m.startAt, endAt: m.endAt, roundMs: m.roundMs,
    signed, max: TOURNEY.tiers[x.tier].max,
    ...(me && mySnap ? { me: { power: me.power, faces: A.snapFaces(mySnap), at: me.signed_at } } : {}),
    ...(t ? { bracket: TN.bracketView(t.br, t.res, m, now, me?.pub, tl) } : {}),
    ...(result ? { result } : {}),
  };
}
export function tourneyViewOf(db: DB, account: string, p: Profile, now: number): TN.TourneyView {
  const titles = titlesByPub(db);
  const cards = TN.TIERS.map(tier => card(db, account, TN.tidOf(tier, TN.focusN(tier, now)), now, titles));
  const open = db.prepare('SELECT tid FROM tourney_entries WHERE account_id = ? AND settled_at IS NOT NULL AND claimed_at IS NULL AND place IS NOT NULL ORDER BY tid').all(account) as { tid: string }[];
  for (const { tid } of open) if (!cards.some(c => c.tid === tid)) cards.unshift(card(db, account, tid, now, titles));
  // a champion who set a profile picture stands under the banner as that knight (client: ui/tourneyUi.ts standardEl)
  const mark = (c: TN.Champion, acc: string | null): TN.Champion => {
    const av = acc ? avatarOf(db, acc) : undefined;
    return { ...c, ...(acc === account ? { you: true as const } : {}), ...(av ? { avatar: av } : {}) };
  };
  const champs = TN.TIERS.map(tier => db.prepare('SELECT data, account_id FROM tourney_champions WHERE tier = ? ORDER BY n DESC LIMIT 1').get(tier) as { data: string; account_id: string | null } | undefined)
    .filter((r): r is { data: string; account_id: string | null } => !!r).map(r => mark(JSON.parse(r.data) as TN.Champion, r.account_id));
  const hall = (db.prepare('SELECT data, account_id FROM tourney_champions ORDER BY at DESC LIMIT ?').all(TOURNEY.hallKeep) as { data: string; account_id: string | null }[])
    .map(r => mark(JSON.parse(r.data) as TN.Champion, r.account_id));
  return { unlocked: unlocked(p), now, cards, champs, hall, herald: champs.filter(c => now >= c.at && now - c.at < TOURNEY.heraldHours * 36e5) };
}

// ------------------------------------------------------------------ commands
const sheet5: Check = arr(nullable(id), 5, 5);
const tierArg: Check = oneOf(...TN.TIERS);
const done = (db: DB, account: string, p: Profile, now: number, out: TN.TRet): Outcome => ({ ok: true, ret: { ...out, view: tourneyViewOf(db, account, p, now) } });

export const TOURNEY_COMMANDS: Record<string, CmdDef> = {
  tourneyHome: {
    args: none, mayNoop: true,
    // the catch-up: a lock that passed while nobody asked (or the server was down) is drawn now, the same as on time
    // (and an older tournament this player is still owed a result from, after a long outage)
    pre: async (x: PreCtx) => {
      const mine = (x.db.prepare('SELECT tid FROM tourney_entries WHERE account_id = ? AND settled_at IS NULL').all(x.account) as { tid: string }[]).map(r => r.tid);
      await tourneyBuildDue(x.db, x.now, x.verify, mine);
    },
    run: (p, _a, x) => {
      tourneyAnnounce(x.db, x.now);
      settleMine(x.db, x.account, p, x.now);
      return done(x.db, x.account, p, x.now, { ok: true });
    },
  },
  tourneySignup: {
    args: obj({ tier: tierArg, sheet: sheet5 }),
    run: (p, a: { tier: Tier; sheet: Sheet }, x) => {
      const { db, now } = x;
      if (!unlocked(p)) return no(lockMsg());
      const lane = arenaRow(db, x.account, p, now);
      if (!lane) return no(lockMsg());
      const tid = TN.tidOf(a.tier, TN.focusN(a.tier, now)), m = metaOf(tid);
      const st = TN.tourneyState(m, now);
      if (st !== 'open') return no(st === 'upcoming' ? `${TOURNEY.tiers[a.tier].th} ยังไม่เปิดรับสมัคร (เปิดวันพฤหัสบดี 06:00)` : 'ปิดรับสมัครแล้ว');
      const why = GT.signupBlock(p, a.sheet);
      if (why) return no(why);
      const prev = db.prepare('SELECT * FROM tourney_entries WHERE tid = ? AND account_id = ?').get(tid, x.account) as EntryRow | undefined;
      const fee = TOURNEY.tiers[a.tier].fee;
      if (!prev) {
        const n = (db.prepare('SELECT COUNT(*) n FROM tourney_entries WHERE tid = ?').get(tid) as { n: number }).n;
        if (n >= TOURNEY.tiers[a.tier].max) return no(`รับสมัครครบ ${TOURNEY.tiers[a.tier].max} ทีมแล้ว`);
        if (fee > 0 && (p.res.arenaTicket ?? 0) < fee) return no(`ค่าสมัคร: ตั๋วอารีน่า ${fee} ใบ`);
        if (fee > 0) p.res.arenaTicket -= fee;
      }
      const snap: ArenaSnap = GA.teamSnap(p, a.sheet);
      const h = putSnap(db, snap, now);
      if (prev) db.prepare('UPDATE tourney_entries SET snap_hash = ?, power = ?, name = ?, updated_at = ? WHERE tid = ? AND account_id = ?').run(h, snap.power, lane.name, now, tid, x.account);
      else db.prepare('INSERT INTO tourney_entries (tid, account_id, pub, name, snap_hash, power, fee, signed_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .run(tid, x.account, lane.pub, lane.name, h, snap.power, fee, now, now);
      return done(db, x.account, p, now, { ok: true, msg: prev ? 'เปลี่ยนทีมที่ส่งแข่งแล้ว — ใช้ทีมนี้ตอนปิดรับสมัคร' : `สมัคร${TOURNEY.tiers[a.tier].th}แล้ว!` });
    },
  },
  tourneyWithdraw: {
    args: obj({ tier: tierArg }),
    run: (p, a: { tier: Tier }, x) => {
      const tid = TN.tidOf(a.tier, TN.focusN(a.tier, x.now));
      const e = x.db.prepare('SELECT * FROM tourney_entries WHERE tid = ? AND account_id = ?').get(tid, x.account) as EntryRow | undefined;
      if (!e) return no('ยังไม่ได้สมัคร');
      if (TN.tourneyState(metaOf(tid), x.now) !== 'open') return no('ปิดรับสมัครแล้ว ถอนตัวไม่ได้');
      p.res.arenaTicket = (p.res.arenaTicket ?? 0) + e.fee;
      x.db.prepare('DELETE FROM tourney_entries WHERE tid = ? AND account_id = ?').run(tid, x.account);
      return done(x.db, x.account, p, x.now, { ok: true, msg: 'ถอนตัวแล้ว' });
    },
  },
  tourneyClaim: {
    args: obj({ tid: id }),
    run: (p, a: { tid: string }, x) => {
      settleMine(x.db, x.account, p, x.now);
      const e = x.db.prepare('SELECT * FROM tourney_entries WHERE tid = ? AND account_id = ?').get(a.tid, x.account) as EntryRow | undefined;
      if (!e?.settled_at || !e.prize) return no('ไม่มีรางวัลรอรับ');
      if (e.claimed_at) return no('รับรางวัลนี้ไปแล้ว');
      const got = GT.payPrize(p, JSON.parse(e.prize) as TN.Prize, `${a.tid}|${e.pub}`);
      x.db.prepare('UPDATE tourney_entries SET claimed_at = ? WHERE tid = ? AND account_id = ? AND claimed_at IS NULL').run(x.now, a.tid, x.account);
      return done(x.db, x.account, p, x.now, { ok: true, msg: 'รับรางวัลงานประลองแล้ว', got });
    },
    note: ret => { const g = (ret as TN.TRet | undefined)?.got; return g && `tourney prize ${JSON.stringify(g)}`; },
  },
  tourneyMatch: {
    args: obj({ tid: id, r: int(0, 4), i: int(0, 15) }), mayNoop: true,
    run: (_p, a: { tid: string; r: number; i: number }, x) => {
      if (!TN.parseTid(a.tid)) return no('ไม่พบงานประลองนี้');
      const t = loaded(x.db, a.tid);
      const pub = (x.db.prepare('SELECT pub FROM arena_players WHERE account_id = ?').get(x.account) as { pub: string } | undefined)?.pub;
      const match = t ? TN.matchInit(t.br, t.res, metaOf(a.tid), a.r, a.i, x.now, pub) : undefined;
      return match ? { ok: true, ret: { ok: true, match } satisfies TN.TRet } : no('ยังดูการแข่งขันนี้ไม่ได้');
    },
  },
};

/** housekeeping (daily backup job): sign-ups and brackets of long-finished tournaments (champions are kept) */
export function tourneyHousekeeping(db: DB, now: number, keepDays = 35): { entries: number; brackets: number } {
  const old = (db.prepare('SELECT tid FROM tourneys WHERE built_at < ? AND announced_at IS NOT NULL').all(now - keepDays * 864e5) as { tid: string }[]).map(r => r.tid);
  let entries = 0, brackets = 0;
  for (const tid of old) {
    entries += db.prepare('DELETE FROM tourney_entries WHERE tid = ? AND (claimed_at IS NOT NULL OR settled_at < ?)').run(tid, now - keepDays * 864e5).changes;
    brackets += db.prepare('DELETE FROM tourneys WHERE tid = ?').run(tid).changes;
  }
  BR.delete(db);
  return { entries, brackets };
}
