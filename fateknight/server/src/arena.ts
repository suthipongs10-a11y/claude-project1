/**
 * The online arena (docs/ARENA_DESIGN_TH.md). The rules and numbers are the game's own (game/src/core/arena.ts);
 * this file keeps the state other players read in its own tables (db.ts migration 4) and pays into the profile.
 *
 *  - a player's arena row: rating, league counters, today's / this week's counters, the defence as attackers
 *    meet it (a frozen snapshot by hash), the three offered opponents
 *  - arena_snaps: frozen teams by hash (defences and attackers), so every match can be re-run and replayed
 *  - arena_matches: every attack, from its start (pending, the ticket already spent, both snapshots and the
 *    server's seed fixed) to its end (done, or abandoned = a loss after ARENA.pendingMin minutes)
 *  - generated players fill thin servers: one server-wide ladder per season (core/arena.ts `ladder`), their rating
 *    changes in arena_bot_adj. They only defend; they never attack a real player.
 *
 * The fight result is never taken from the client: `arenaFinish` re-runs the stored match on the worker pool
 * (outside the transaction, `pre`) and settles with that. A claim is only compared, for the abuse signals.
 *
 * Calendar: days turn at 06:00 Thai, seasons every 28 days. The season roll-over is lazy (the first arena command
 * of a new season rolls every row in one transaction); a day roll-over happens for a player at their next arena command.
 */
import { createHash, randomBytes } from 'node:crypto';
import { performance } from 'node:perf_hooks';
import type { CmdCtx, CmdDef, Outcome, PreCtx } from './commands.js';
import type { DB } from './db.js';
import { arr, bool, id, nullable, obj, none, battleClaim, type Check } from './schema.js';
import { A, GA } from './shared.js';
import type { ArenaRet, ArenaSnap, ArenaView, BattleState, BoardRow, FightResult, LogRow, MatchInit, OppCard, Profile, Sheet } from './shared.js';
import { compare, summarize, type Claim } from './verify.js';
import { titleOf, titlesByPub } from './tourney.js';
import { displayNameOf } from './profile.js';

const { ARENA } = A;
/** the server-wide generated ladder's seed (the same for every player; offline saves use their own seed) */
export const LADDER_SEED = 'server';
const botKey = (id: string) => `${LADDER_SEED}|${id}`;

// ------------------------------------------------------------------ rows
interface OppRef { id: string; name: string; rating: number; band: 'below' | 'near' | 'above'; acc?: string; key?: string; hash?: string }
export interface PlayerRow {
  account_id: string; pub: string; name: string; renames: number;
  rating: number; season: number; best: number; season_fights: number;
  day: number; fights_today: number; chest: number; refreshes: number;
  week: number; shop: string; def_sheet: string | null; def_hash: string | null; power: number;
  opps: string; opp_seq: number; season_claim: string | null; fights: number;
  created_at: number; updated_at: number;
  /** highest Colosseum tier unlocked (migration 18) */
  colo_tier?: number;
}
export interface MatchRow {
  id: number; attacker: string; defender: string; def_account: string | null; def_name: string;
  season: number; day: number; seed: string; att_hash: string; def_hash: string;
  rating_a: number; rating_d: number; status: 'pending' | 'done' | 'abandoned';
  won: number | null; delta_a: number | null; delta_d: number | null; end_kind: string | null;
  revenge_of: number | null; revenged: number; started_at: number; ended_at: number | null; verify_ms: number | null;
}

const no = (msg: string): Outcome => ({ ok: false, ret: { ok: false, msg } satisfies ArenaRet });
const yes = (r: ArenaRet, note?: string): Outcome => ({ ok: true, ret: r, ...(note ? { note } : {}) });
const unlocked = (p: Profile) => p.stats.highestFloor >= ARENA.unlockFloor;
const lockMsg = () => `อารีน่าเปิดเมื่อผ่านหอคอยชั้น ${ARENA.unlockFloor}`;

// ------------------------------------------------------------------ snapshots
export function putSnap(db: DB, s: ArenaSnap, now: number): string {
  const json = JSON.stringify(s);
  const hash = createHash('sha256').update(json).digest('base64url').slice(0, 24);
  db.prepare('INSERT OR IGNORE INTO arena_snaps (hash, data, created_at) VALUES (?, ?, ?)').run(hash, json, now);
  return hash;
}
export const getSnap = (db: DB, hash: string): ArenaSnap | undefined => {
  const r = db.prepare('SELECT data FROM arena_snaps WHERE hash = ?').get(hash) as { data: string } | undefined;
  return r ? (JSON.parse(r.data) as ArenaSnap) : undefined;
};

// ------------------------------------------------------------------ generated players (server-wide ladder)
const LADDERS = new Map<number, A.LadderBot[]>();
function ladderOf(season: number): A.LadderBot[] {
  let l = LADDERS.get(season);
  if (!l) { l = A.ladder(LADDER_SEED, season); LADDERS.set(season, l); if (LADDERS.size > 3) LADDERS.delete(LADDERS.keys().next().value!); }
  return l;
}
function botAdj(db: DB, season: number): Map<string, number> {
  const rows = db.prepare('SELECT bot, adj FROM arena_bot_adj WHERE season = ?').all(season) as { bot: string; adj: number }[];
  return new Map(rows.map(r => [r.bot, r.adj]));
}
/** the generated players of a season with their ratings now */
function bots(db: DB, season: number): A.LadderBot[] {
  const adj = botAdj(db, season);
  return ladderOf(season).map(b => ({ ...b, rating: b.rating + (adj.get(b.id) ?? 0) }));
}
const isLadderBot = (id: string) => id.startsWith('bot:');

/** 1 + everyone (players and generated) rated above `rating` this season */
function rankOf(db: DB, season: number, rating: number, exclude?: string): number {
  const players = (db.prepare('SELECT COUNT(*) n FROM arena_players WHERE season = ? AND rating > ? AND pub != ?').get(season, rating, exclude ?? '') as { n: number }).n;
  return 1 + players + bots(db, season).filter(b => b.id !== exclude && b.rating > rating).length;
}
const fieldSize = (db: DB, season: number) => (db.prepare('SELECT COUNT(*) n FROM arena_players WHERE season = ?').get(season) as { n: number }).n + ladderOf(season).length;
const leagueOf = (db: DB, season: number, rating: number, id?: string) => A.leagueIx(rating, rankOf(db, season, rating, id));

// ------------------------------------------------------------------ calendar
/** the lazy season roll-over: every row moves to the current season (claim, soft reset) in this transaction */
export function rollSeason(db: DB, now: number) {
  const cur = A.seasonOf(now);
  const st = db.prepare('SELECT season FROM arena_season WHERE id = 1').get() as { season: number } | undefined;
  if (st && st.season >= cur) return;
  const rows = db.prepare('SELECT account_id, rating, season, best, season_fights, season_claim FROM arena_players WHERE season < ?').all(cur) as PlayerRow[];
  const up = db.prepare("UPDATE arena_players SET rating = ?, season = ?, best = ?, season_fights = 0, season_claim = ?, opps = '[]', updated_at = ? WHERE account_id = ?");
  for (const r of rows) {
    let rating = r.rating;
    for (let s = r.season; s < cur && s < r.season + 12; s++) rating = A.softReset(rating);
    // last season's reward waits for the player (an older unclaimed one is replaced only by a newer one)
    const claim = r.season_fights >= ARENA.season.minFights ? JSON.stringify({ season: r.season, league: r.best }) : r.season_claim;
    up.run(rating, cur, A.leagueIx(rating), claim, now, r.account_id);
  }
  db.prepare('INSERT INTO arena_season (id, season, rolled_at) VALUES (1, ?, ?) ON CONFLICT(id) DO UPDATE SET season = excluded.season, rolled_at = excluded.rolled_at').run(cur, now);
  db.prepare('DELETE FROM arena_bot_adj WHERE season < ?').run(cur - 1);
}

const loadPlayer = (db: DB, account: string) => db.prepare('SELECT * FROM arena_players WHERE account_id = ?').get(account) as PlayerRow | undefined;
function savePlayer(db: DB, r: PlayerRow, now: number) {
  r.updated_at = now;
  db.prepare(`UPDATE arena_players SET name = @name, renames = @renames, rating = @rating, season = @season, best = @best, season_fights = @season_fights,
    day = @day, fights_today = @fights_today, chest = @chest, refreshes = @refreshes, week = @week, shop = @shop, def_sheet = @def_sheet, def_hash = @def_hash,
    power = @power, opps = @opps, opp_seq = @opp_seq, season_claim = @season_claim, fights = @fights, updated_at = @updated_at WHERE account_id = @account_id`).run(r);
}

/** the auto defence (no explicit one set): today's strongest team, frozen as attackers will meet it */
function refreshAutoDefence(db: DB, p: Profile, r: PlayerRow, now: number) {
  if (r.def_sheet) return;
  const s = GA.teamSnap(p, GA.strongestSheet(p));
  if (!s.m.length) { r.def_hash = null; r.power = 0; return; }
  r.def_hash = putSnap(db, s, now);
  r.power = s.power;
}

/**
 * The player's arena row brought up to `now` (created on first use): season (all rows), day (tickets into the
 * profile, counters), week (shop), their own abandoned attack. Undefined while the arena is locked.
 */
export function arenaRow(db: DB, account: string, p: Profile, now: number): PlayerRow | undefined {
  rollSeason(db, now);
  let r = loadPlayer(db, account);
  if (!r) {
    if (!unlocked(p)) return undefined;
    const pub = 'p:' + randomBytes(9).toString('base64url');
    db.prepare(`INSERT INTO arena_players (account_id, pub, name, rating, season, day, week, created_at, updated_at) VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?)`)
      .run(account, pub, displayNameOf(db, account) ?? A.arenaName(pub), ARENA.rating.start, A.seasonOf(now), A.arenaWeek(now), now, now);
    r = loadPlayer(db, account)!;
    refreshAutoDefence(db, p, r, now);
  }
  const day = A.arenaDay(now);
  if (r.day !== day) {
    const days = r.day ? Math.max(1, day - r.day) : 1;
    const t = p.res.arenaTicket ?? 0;
    if (t < ARENA.tickets.cap) p.res.arenaTicket = Math.min(ARENA.tickets.cap, t + ARENA.tickets.daily * days);
    r.day = day; r.fights_today = 0; r.chest = 0; r.refreshes = 0; r.opps = '[]';
  }
  const week = A.arenaWeek(now);
  if (r.week !== week) { r.week = week; r.shop = '{}'; }
  const late = db.prepare("SELECT * FROM arena_matches WHERE attacker = ? AND status = 'pending' AND started_at < ?").all(account, now - ARENA.pendingMin * 6e4) as MatchRow[];
  for (const m of late) settle(db, r, undefined, m, undefined, now);
  savePlayer(db, r, now);
  return r;
}

// ------------------------------------------------------------------ settling a match
/**
 * Apply a finished (or abandoned: `final` undefined) attack: both ratings (the defender's with the league-floor
 * rule, from the ratings fixed at the start, onto their rating now), the attacker's reward, the match row.
 * `p` is the attacker's profile (undefined for an abandoned match: a loss pays nothing).
 */
export function settle(db: DB, att: PlayerRow, p: Profile | undefined, m: MatchRow, final: BattleState | undefined, now: number, verifyMs?: number): FightResult {
  const won = !!final && final.result === 'win';
  const d = A.ratingDeltas(m.rating_a, m.rating_d, won);
  const before = att.rating, lb = leagueOf(db, att.season, att.rating, att.pub);
  att.rating = A.applyDelta(att.rating, d.att);
  let defDelta = 0;
  if (m.def_account) {
    const dr = loadPlayer(db, m.def_account);
    if (dr) {
      const nr = A.applyDelta(dr.rating, d.def, true);
      defDelta = nr - dr.rating;
      dr.rating = nr;
      if (dr.season === att.season) dr.best = Math.max(dr.best, leagueOf(db, dr.season, nr, dr.pub));
      db.prepare('UPDATE arena_players SET rating = ?, best = ?, updated_at = ? WHERE account_id = ?').run(dr.rating, dr.best, now, dr.account_id);
    }
  } else if (isLadderBot(m.defender) && m.season === att.season) {
    const cur = bots(db, m.season).find(b => b.id === m.defender);
    if (cur) {
      defDelta = A.applyDelta(cur.rating, d.def, true) - cur.rating;
      db.prepare('INSERT INTO arena_bot_adj (season, bot, adj) VALUES (?, ?, ?) ON CONFLICT(season, bot) DO UPDATE SET adj = adj + excluded.adj').run(m.season, m.defender, defDelta);
    }
  }
  const reward = final && p ? A.fightReward(won, p.stats.highestFloor) : { arenaCoin: 0, gold: 0 };
  if (p) { p.res.arenaCoin = (p.res.arenaCoin ?? 0) + reward.arenaCoin; p.res.gold += reward.gold; }
  db.prepare('UPDATE arena_matches SET status = ?, won = ?, delta_a = ?, delta_d = ?, end_kind = ?, ended_at = ?, verify_ms = ? WHERE id = ?')
    .run(final ? 'done' : 'abandoned', won ? 1 : 0, att.rating - before, defDelta, final?.pvp?.end ?? 'time', now, verifyMs ?? null, m.id);
  if (m.revenge_of) db.prepare('UPDATE arena_matches SET revenged = 1 WHERE id = ?').run(m.revenge_of);
  att.best = Math.max(att.best, leagueOf(db, att.season, att.rating, att.pub));
  // the offered card of that opponent shows the new rating
  const opps = JSON.parse(att.opps) as OppRef[];
  const card = opps.find(o => o.id === m.defender);
  if (card) { card.rating += defDelta; att.opps = JSON.stringify(opps); }
  return {
    won, end: final?.pvp?.end ?? 'time', hpA: final?.pvp?.a ?? 0, hpB: final?.pvp?.b ?? 0,
    ...(final?.pvp?.by ? { by: final.pvp.by, da: final.pvp.da, db: final.pvp.db } : {}),
    before, after: att.rating, delta: att.rating - before, leagueBefore: lb, leagueAfter: leagueOf(db, att.season, att.rating, att.pub), reward,
    opp: { name: m.def_name, delta: defDelta },
  };
}

// ------------------------------------------------------------------ views
function matchInit(db: DB, m: MatchRow, viewer: string, replay = false): MatchInit | undefined {
  const att = getSnap(db, m.att_hash), def = getSnap(db, m.def_hash);
  if (!att || !def) return undefined;
  const a = db.prepare('SELECT pub, name FROM arena_players WHERE account_id = ?').get(m.attacker) as { pub: string; name: string } | undefined;
  return {
    id: String(m.id), seed: m.seed, att, def, you: m.attacker === viewer ? 'att' : 'def',
    ...(m.revenge_of ? { revenge: true } : {}), ...(replay ? { replay: true } : {}),
    a: { id: a?.pub ?? '?', name: a?.name ?? '?', rating: m.rating_a, league: A.leagueIx(m.rating_a), power: att.power },
    d: { id: m.defender, name: m.def_name, rating: m.rating_d, league: A.leagueIx(m.rating_d), power: def.power },
  };
}

function view(db: DB, p: Profile, r: PlayerRow): ArenaView {
  const rank = rankOf(db, r.season, r.rating, r.pub);
  const def = r.def_hash ? getSnap(db, r.def_hash) : undefined;
  const pending = db.prepare("SELECT * FROM arena_matches WHERE attacker = ? AND status = 'pending'").get(r.account_id) as MatchRow | undefined;
  const pm = pending && matchInit(db, pending, r.account_id);
  return {
    unlocked: unlocked(p), name: r.name, rating: r.rating, league: A.leagueIx(r.rating, rank), best: r.best, rank, total: fieldSize(db, r.season),
    season: r.season, seasonEndsAt: A.seasonEnd(r.season), dayEndsAt: A.dayStart(r.day + 1),
    fightsToday: r.fights_today, chestClaimed: !!r.chest, refreshesUsed: r.refreshes,
    defence: { set: !!r.def_sheet, power: def?.power ?? 0, faces: def ? A.snapFaces(def) : [] },
    ...(r.season_claim ? { seasonClaim: JSON.parse(r.season_claim) as { season: number; league: number } } : {}),
    ...(pm ? { pending: pm } : {}),
    shop: JSON.parse(r.shop), seasonFights: r.season_fights,
  };
}

/** today's attacks by this attacker on one opponent (revenges do not count) */
const pairCount = (db: DB, account: string, day: number, opp: string) =>
  (db.prepare('SELECT COUNT(*) n FROM arena_matches WHERE attacker = ? AND day = ? AND defender = ? AND revenge_of IS NULL').get(account, day, opp) as { n: number }).n;

function oppCard(db: DB, r: PlayerRow, o: OppRef): OppCard | undefined {
  let s: ArenaSnap | undefined, rating = o.rating, name = o.name;
  if (o.acc) {
    const d = loadPlayer(db, o.acc);
    if (!d || !d.def_hash) return undefined;
    s = getSnap(db, d.def_hash);
    rating = d.rating; name = d.name;
  } else s = A.botSnap(o.key!, o.rating);
  if (!s) return undefined;
  return {
    id: o.id, name, rating, league: leagueOf(db, r.season, rating, o.id), power: s.power, faces: A.snapFaces(s), band: o.band,
    left: Math.max(0, ARENA.pairPerDay - pairCount(db, r.account_id, r.day, o.id)),
  };
}

/** three opponents: real players with a defence in each rating band first, then generated ones, then a fill-in */
function pickOpps(db: DB, r: PlayerRow) {
  const used = new Set<string>();
  const out: OppRef[] = [];
  const ladder = bots(db, r.season);
  for (const band of ['below', 'near', 'above'] as const) {
    const [lo, hi] = ARENA.bands[band];
    const people = (db.prepare(`SELECT account_id, pub, name, rating FROM arena_players WHERE season = ? AND account_id != ? AND def_hash IS NOT NULL
      AND rating BETWEEN ? AND ? ORDER BY random() LIMIT 12`).all(r.season, r.account_id, r.rating + lo, r.rating + hi) as PlayerRow[])
      .filter(x => !used.has(x.pub) && pairCount(db, r.account_id, r.day, x.pub) < ARENA.pairPerDay);
    if (people.length) { const x = people[0]; used.add(x.pub); out.push({ id: x.pub, name: x.name, rating: x.rating, band, acc: x.account_id }); continue; }
    const pool = ladder.filter(b => !used.has(b.id) && b.rating >= r.rating + lo && b.rating <= r.rating + hi && pairCount(db, r.account_id, r.day, b.id) < ARENA.pairPerDay);
    if (pool.length) {
      const b = pool[randomBytes(4).readUInt32BE() % pool.length];
      used.add(b.id);
      out.push({ id: b.id, name: b.name, rating: b.rating, band, key: botKey(b.id) });
      continue;
    }
    const fid = `x:${r.season}:${r.day}:${r.opp_seq}:${band}:${randomBytes(3).toString('hex')}`;
    const rating = Math.max(0, r.rating + Math.round((lo + hi) / 2));
    out.push({ id: fid, name: A.arenaName(botKey(fid)), rating, band, key: botKey(fid) });
  }
  r.opps = JSON.stringify(out);
  r.opp_seq++;
}

// ------------------------------------------------------------------ commands
type Run<T> = (p: Profile, a: T, x: CmdCtx) => Outcome;
/** every arena command: the row brought up to now first; locked -> refused */
const withRow = <T>(f: (p: Profile, a: T, x: CmdCtx, r: PlayerRow) => Outcome): Run<T> => (p, a, x) => {
  const r = arenaRow(x.db, x.account, p, x.now);
  if (!r) return no(lockMsg());
  return f(p, a, x, r);
};
const done = (x: CmdCtx, p: Profile, r: PlayerRow, out: ArenaRet, note?: string): Outcome => {
  savePlayer(x.db, r, x.now);
  return yes({ ...out, view: view(x.db, p, r) }, note);
};

const sheet5: Check = arr(nullable(id), 5, 5);

interface FinishPre { id: number; final?: BattleState; ms?: number }

export const ARENA_COMMANDS: Record<string, CmdDef> = {
  arenaHome: {
    args: none, mayNoop: true,
    run: (p, _a, x) => {
      const r = arenaRow(x.db, x.account, p, x.now);
      if (!r) return yes({ ok: true, view: GA.lockedArenaView(x.now) });
      refreshAutoDefence(x.db, p, r, x.now);
      return done(x, p, r, { ok: true });
    },
  },
  arenaRename: {
    args: none,
    run: withRow((p, _a, x, r) => {
      if (displayNameOf(x.db, x.account)) return no('คุณตั้งชื่อผู้เล่นเองแล้ว — ชื่อในอารีน่าใช้ชื่อนั้น');
      if (r.renames >= GA.RENAME_MAX) return no(`เปลี่ยนชื่อได้ ${GA.RENAME_MAX} ครั้ง`);
      r.renames++;
      r.name = A.arenaName(`${r.pub}|rename|${r.renames}`);
      return done(x, p, r, { ok: true, msg: `ชื่อใหม่: ${r.name}` });
    }),
  },
  arenaDefence: {
    args: obj({ sheet: nullable(sheet5) }), mayNoop: true,
    run: withRow((p, a: { sheet: Sheet | null }, x, r) => {
      if (a.sheet === null) {
        r.def_sheet = null;
        refreshAutoDefence(x.db, p, r, x.now);
        return done(x, p, r, { ok: true, msg: 'ใช้ทีมที่แข็งแกร่งที่สุดเป็นทีมป้องกันอัตโนมัติ' });
      }
      const why = GA.sheetBlock(p, a.sheet);
      if (why) return no(why);
      const s = GA.teamSnap(p, a.sheet);
      r.def_sheet = JSON.stringify(a.sheet);
      r.def_hash = putSnap(x.db, s, x.now);
      r.power = s.power;
      return done(x, p, r, { ok: true, msg: 'บันทึกทีมป้องกันแล้ว — ผู้ท้าจะเจอทีมนี้ตามที่เป็นตอนนี้' });
    }),
  },
  arenaOpponents: {
    args: obj({ refresh: bool }), mayNoop: true,
    run: withRow((p, a: { refresh: boolean }, x, r) => {
      if (a.refresh) {
        const free = r.refreshes < ARENA.refresh.free;
        if (!free && p.res.gold < ARENA.refresh.gold) return no(`Gold ไม่พอ (ต้องใช้ ${ARENA.refresh.gold})`);
        if (!free) p.res.gold -= ARENA.refresh.gold;
        r.refreshes++;
        pickOpps(x.db, r);
      } else if (JSON.parse(r.opps).length === 0) pickOpps(x.db, r);
      let opps = (JSON.parse(r.opps) as OppRef[]).map(o => oppCard(x.db, r, o));
      // someone offered dropped their defence (or left): offer a fresh three
      if (opps.some(o => !o)) { pickOpps(x.db, r); opps = (JSON.parse(r.opps) as OppRef[]).map(o => oppCard(x.db, r, o)); }
      return done(x, p, r, { ok: true, opps: opps.filter((o): o is OppCard => !!o) });
    }),
  },
  arenaStart: {
    args: obj({ opp: id, sheet: sheet5, revenge: id }, ['opp', 'revenge']),
    run: withRow((p, a: { opp?: string; sheet: Sheet; revenge?: string }, x, r) => {
      const { db } = x;
      if (db.prepare("SELECT 1 FROM arena_matches WHERE attacker = ? AND status = 'pending'").get(x.account)) return no('มีการประลองที่ยังไม่จบ');
      if ((p.res.arenaTicket ?? 0) < 1) return no('ตั๋วอารีน่าหมด — ได้ใหม่ทุกวันเวลา 06:00');
      const why = GA.sheetBlock(p, a.sheet);
      if (why) return no(why);
      let defender: string, defAccount: string | null = null, defName: string, ratingD: number, defSnap: ArenaSnap | undefined, revengeOf: number | null = null;
      if (a.revenge) {
        const e = db.prepare("SELECT * FROM arena_matches WHERE id = ? AND def_account = ? AND status = 'done'").get(Number(a.revenge) || 0, x.account) as MatchRow | undefined;
        if (!e || e.won !== 1 || e.revenged) return no('แก้แค้นรายการนี้ไม่ได้');
        const them = loadPlayer(db, e.attacker);
        if (!them || !them.def_hash) return no('ผู้เล่นนี้ยังไม่มีทีมป้องกัน');
        defender = them.pub; defAccount = them.account_id; defName = them.name; ratingD = them.rating; defSnap = getSnap(db, them.def_hash); revengeOf = e.id;
      } else {
        const o = (JSON.parse(r.opps) as OppRef[]).find(z => z.id === a.opp);
        if (!o) return no('ไม่พบคู่ต่อสู้นี้ — รีเฟรชรายชื่อ');
        if (pairCount(db, x.account, r.day, o.id) >= ARENA.pairPerDay) return no(`ท้าคนเดิมได้วันละ ${ARENA.pairPerDay} ครั้ง`);
        defender = o.id; defName = o.name;
        if (o.acc) {
          const d = loadPlayer(db, o.acc);
          if (!d || !d.def_hash) return no('ผู้เล่นนี้ไม่มีทีมป้องกันแล้ว — รีเฟรชรายชื่อ');
          defAccount = d.account_id; defName = d.name; ratingD = d.rating; defSnap = getSnap(db, d.def_hash);
        } else {
          const b = isLadderBot(o.id) ? bots(db, r.season).find(z => z.id === o.id) : undefined;
          ratingD = b?.rating ?? o.rating;
          defSnap = A.botSnap(o.key!, ratingD);
        }
      }
      if (!defSnap || !defSnap.m.length) return no('ทีมของคู่ต่อสู้ไม่พร้อม');
      const attSnap = GA.teamSnap(p, a.sheet);
      p.res.arenaTicket--;
      r.fights++; r.fights_today++; r.season_fights++;
      const seed = 'arena|' + randomBytes(16).toString('hex');
      const info = db.prepare(`INSERT INTO arena_matches (attacker, defender, def_account, def_name, season, day, seed, att_hash, def_hash, rating_a, rating_d, status, revenge_of, started_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)`)
        .run(x.account, defender, defAccount, defName, r.season, r.day, seed, putSnap(db, attSnap, x.now), putSnap(db, defSnap, x.now), r.rating, ratingD, revengeOf, x.now);
      const m = db.prepare('SELECT * FROM arena_matches WHERE id = ?').get(info.lastInsertRowid) as MatchRow;
      return done(x, p, r, { ok: true, match: matchInit(db, m, x.account)! });
    }),
  },
  arenaFinish: {
    // the claim is required: the too-fast signal cannot be skipped by leaving it out
    args: obj({ id, claim: battleClaim }),
    // the server's own run of the stored match (worker pool, outside the transaction)
    pre: async (x: PreCtx, a: { id: string }): Promise<FinishPre> => {
      const mid = Number(a.id) || 0;
      const m = x.db.prepare("SELECT * FROM arena_matches WHERE id = ? AND attacker = ? AND status = 'pending'").get(mid, x.account) as MatchRow | undefined;
      if (!m || x.now - m.started_at > ARENA.pendingMin * 6e4) return { id: mid };
      const att = getSnap(x.db, m.att_hash), def = getSnap(x.db, m.def_hash);
      if (!att || !def) return { id: mid };
      const t0 = performance.now();
      const final = await x.verify(A.createPvp(att, def, m.seed));
      return { id: mid, final, ms: performance.now() - t0 };
    },
    run: withRow((p, a: { id: string; claim: Claim }, x, r) => {
      const pre = x.pre as FinishPre | undefined;
      const m = x.db.prepare("SELECT * FROM arena_matches WHERE id = ? AND attacker = ? AND status = 'pending'").get(Number(a.id) || 0, x.account) as MatchRow | undefined;
      if (!m || !pre || pre.id !== m.id || !pre.final) return no('ไม่มีการประลองที่รอผลอยู่');
      const server = summarize(pre.final);
      const diffs = compare(a.claim, server);
      if (diffs.length) x.signal('battle_mismatch', { cmd: 'arenaFinish', match: m.id, diffs, server: { result: server.result, time: server.time } });
      const tooFast = x.now - m.started_at < (server.time * 1000) / ARENA_MAX_SPEED;
      if (tooFast) x.signal('battle_too_fast', { cmd: 'arenaFinish', match: m.id, ms: x.now - m.started_at, gameSeconds: server.time });
      const result = settle(x.db, r, p, m, pre.final, x.now, Math.round(pre.ms ?? 0));
      const note = `arena #${m.id} vs ${m.defender} ${result.won ? 'win' : 'loss'} ${result.end} ${server.time}s ${result.delta >= 0 ? '+' : ''}${result.delta}`
        + ` verify=${Math.round(pre.ms ?? 0)}ms${diffs.length ? ` mismatch: ${diffs.join('; ')}` : ''}`;
      return done(x, p, r, { ok: true, result, msg: result.won ? 'ชนะการประลอง!' : 'แพ้การประลอง' }, note);
    }),
  },
  arenaDaily: {
    args: none,
    run: withRow((p, _a, x, r) => {
      if (r.chest) return no('รับหีบประจำวันไปแล้ว');
      if (r.fights_today < 1) return no('ประลองอย่างน้อย 1 ครั้งวันนี้ก่อน');
      const g = A.dailyReward(leagueOf(x.db, r.season, r.rating, r.pub), p.stats.highestFloor);
      p.res.arenaCoin += g.arenaCoin; p.res.gold += g.gold; p.res.ore += g.ore;
      r.chest = 1;
      return done(x, p, r, { ok: true, msg: `หีบประจำวัน: เหรียญอารีน่า ${g.arenaCoin}, ${g.gold} Gold, แร่ ${g.ore}`, got: { ...g } });
    }),
  },
  arenaSeason: {
    args: none,
    run: withRow((p, _a, x, r) => {
      if (!r.season_claim) return no('ไม่มีรางวัลฤดูกาลรอรับ');
      const c = JSON.parse(r.season_claim) as { season: number; league: number };
      const got = GA.paySeason(p, c.league, `${r.pub}|${c.season}`);
      r.season_claim = null;
      return done(x, p, r, { ok: true, msg: `รับรางวัลฤดูกาลที่ ${c.season} แล้ว`, got });
    }),
  },
  arenaShop: {
    args: obj({ id, family: id }, ['family']),
    run: withRow((p, a: { id: string; family?: string }, x, r) => {
      const shop = JSON.parse(r.shop) as Record<string, number>;
      const why = GA.shopBlock(p, a.id, shop[a.id] ?? 0, a.family);
      if (why) return no(why);
      const got = GA.payShop(p, a.id, a.family);
      shop[a.id] = (shop[a.id] ?? 0) + 1;
      r.shop = JSON.stringify(shop);
      return done(x, p, r, { ok: true, msg: `ซื้อ ${A.shopItem(a.id)!.th} แล้ว`, got });
    }),
  },
  arenaBoard: {
    args: none, mayNoop: true,
    run: withRow((p, _a, x, r) => {
      const top = x.db.prepare('SELECT pub, name, rating FROM arena_players WHERE season = ? ORDER BY rating DESC, pub LIMIT ?').all(r.season, GA.BOARD_TOP) as { pub: string; name: string; rating: number }[];
      const all = [...top.map(t => ({ id: t.pub, name: t.name, rating: t.rating, you: t.pub === r.pub })), ...bots(x.db, r.season).map(b => ({ id: b.id, name: b.name, rating: b.rating, you: false }))]
        .sort((u, v) => v.rating - u.rating || +v.you - +u.you || u.id.localeCompare(v.id)).slice(0, GA.BOARD_TOP);
      const titles = titlesByPub(x.db);
      const board: BoardRow[] = all.map((u, i) => ({ rank: i + 1, id: u.id, name: u.name, rating: u.rating, league: A.leagueIx(u.rating, i + 1), ...(u.you ? { you: true } : {}), ...titleOf(titles, u.id) }));
      const rank = rankOf(x.db, r.season, r.rating, r.pub);
      const me: BoardRow = { rank, id: r.pub, name: r.name, rating: r.rating, league: A.leagueIx(r.rating, rank), you: true, ...titleOf(titles, r.pub) };
      return done(x, p, r, { ok: true, board, me });
    }),
  },
  arenaLog: {
    args: none, mayNoop: true,
    run: withRow((p, _a, x, r) => {
      const att = x.db.prepare("SELECT * FROM arena_matches WHERE attacker = ? AND status != 'pending' ORDER BY started_at DESC LIMIT ?").all(x.account, ARENA.logKeep) as MatchRow[];
      const def = x.db.prepare("SELECT * FROM arena_matches WHERE def_account = ? AND status = 'done' ORDER BY started_at DESC LIMIT ?").all(x.account, ARENA.logKeep) as MatchRow[];
      const rows: LogRow[] = [];
      for (const m of att) rows.push({ id: String(m.id), t: m.started_at, kind: 'att', opp: { id: m.defender, name: m.def_name, rating: m.rating_d, league: A.leagueIx(m.rating_d) }, won: m.won === 1, delta: m.delta_a ?? 0, seed: '' });
      for (const m of def) {
        const them = x.db.prepare('SELECT pub, name FROM arena_players WHERE account_id = ?').get(m.attacker) as { pub: string; name: string } | undefined;
        rows.push({
          id: String(m.id), t: m.started_at, kind: 'def', opp: { id: them?.pub ?? '?', name: them?.name ?? '?', rating: m.rating_a, league: A.leagueIx(m.rating_a) },
          won: m.won !== 1, delta: m.delta_d ?? 0, seed: '', ...(m.won === 1 && !m.revenged && them ? { canRevenge: true } : {}), ...(m.revenged ? { revenged: true } : {}),
        });
      }
      rows.sort((u, v) => v.t - u.t);
      return done(x, p, r, { ok: true, rows });
    }),
  },
  arenaReplay: {
    args: obj({ id }), mayNoop: true,
    run: withRow((p, a: { id: string }, x, r) => {
      const m = x.db.prepare('SELECT * FROM arena_matches WHERE id = ? AND (attacker = ? OR def_account = ?)').get(Number(a.id) || 0, x.account, x.account) as MatchRow | undefined;
      if (!m) return no('ไม่พบบันทึกนี้');
      if (m.status !== 'done') return no('การประลองนี้ไม่ได้สู้จริง (หมดเวลา) — ไม่มีภาพย้อนหลัง');
      const match = matchInit(x.db, m, x.account, true);
      if (!match) return no('ข้อมูลทีมของบันทึกนี้ไม่อยู่แล้ว');
      return done(x, p, r, { ok: true, match });
    }),
  },
};
/** client battle speed options go up to x2; an arena result sooner than this is not a person watching (engine.ts MAX_SPEED) */
const ARENA_MAX_SPEED = 4;

// ------------------------------------------------------------------ housekeeping (daily backup job, retention.ts)
/**
 * Abandoned attacks of players who never came back are settled (a loss; the defender gains), old finished matches
 * dropped (kept: the last ARENA.logKeep of each side are what the log shows, ~35 days covers them for any active
 * player), and snapshots nothing points at any more removed.
 */
export function arenaHousekeeping(db: DB, now: number, keepDays = 35): { abandoned: number; matches: number; snaps: number } {
  return db.transaction(() => {
    const late = db.prepare("SELECT * FROM arena_matches WHERE status = 'pending' AND started_at < ?").all(now - ARENA.pendingMin * 6e4) as MatchRow[];
    for (const m of late) {
      const r = loadPlayer(db, m.attacker);
      if (!r) { db.prepare("UPDATE arena_matches SET status = 'abandoned', won = 0, ended_at = ? WHERE id = ?").run(now, m.id); continue; }
      settle(db, r, undefined, m, undefined, now);
      savePlayer(db, r, now);
    }
    const matches = db.prepare("DELETE FROM arena_matches WHERE status != 'pending' AND started_at < ?").run(now - keepDays * 864e5).changes;
    const snaps = db.prepare(`DELETE FROM arena_snaps WHERE created_at < ? AND hash NOT IN (SELECT def_hash FROM arena_players WHERE def_hash IS NOT NULL)
      AND hash NOT IN (SELECT att_hash FROM arena_matches) AND hash NOT IN (SELECT def_hash FROM arena_matches)
      AND hash NOT IN (SELECT att_hash FROM iso_pvp_matches) AND hash NOT IN (SELECT def_hash FROM iso_pvp_matches)
      AND hash NOT IN (SELECT snap_hash FROM tourney_entries) AND hash NOT IN (SELECT hash FROM brawl_teams) AND hash NOT IN (SELECT hash FROM colosseum_gladiators)
      AND hash NOT IN (SELECT hash FROM guild_war_snaps) AND hash NOT IN (SELECT h FROM guild_war_entries WHERE h IS NOT NULL)
      AND hash NOT IN (SELECT snap_hash FROM duel_room_seats)`).run(now - 864e5).changes;
    return { abandoned: late.length, matches, snaps };
  })();
}
