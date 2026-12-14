/**
 * The online ลานประลองกลาดิเอเตอร์ (the iso field's PvP form; rules in game/src/core/isoPvp.ts), beside the lane
 * arena (src/arena.ts). It shares with it the player's arena row (name, tickets refilled by its day roll-over), the
 * frozen team snapshots (arena_snaps), the generated ladder and generated teams, and the other players' defence teams
 * as opponents. Its own: a rating row (iso_pvp_players, created on first use at 1000) and its matches
 * (iso_pvp_matches), migration 6.
 *
 * As in the lane arena the result never comes from the client: `isoFinish` re-runs the stored match (attacker and
 * defender snapshots + the server's seed) on the worker pool and settles with that: rating, reward, the wager (taken
 * when the fight started, paid back doubled on a win) and the injuries of the attacker's knights that went down. A
 * claim is only compared, for the abuse signals. The defender is a frozen snapshot: its owner's knights are never hurt.
 *
 * A fight left pending past ARENA.pendingMin is settled as abandoned: a loss for the rating, the wager lost, nothing paid,
 * and the attacker's knights the REAL fight hurts are hurt (src/abandon.ts: the server runs the stored fight; a win there is
 * still paid nothing). Abandoning a fight the client saw it would lose dodges nothing.
 */
import { randomBytes } from 'node:crypto';
import { performance } from 'node:perf_hooks';
import type { CmdCtx, CmdDef, Outcome, PreCtx } from './commands.js';
import type { DB } from './db.js';
import { arr, id, int, nullable, obj, none, bool, battleClaim, type Check } from './schema.js';
import { A, GA, GI, IP } from './shared.js';
import type { ArenaSnap, BattleState, OppCard, Profile, Sheet } from './shared.js';
import { arenaRow, getSnap, putSnap, LADDER_SEED, type PlayerRow } from './arena.js';
import { compare, summarize, type Claim } from './verify.js';
import { abandonLedger, abandonNote, lateFinal, settleOffline, simulateInline, simulateLate, type LatePre } from './abandon.js';

const { ARENA } = A;
const { ISO_PVP } = IP;
const botKey = (bid: string) => `${LADDER_SEED}|${bid}`;

export interface IsoRow { account_id: string; rating: number; season: number; best: number; day: number; fights_today: number; wagers_today: number; opps: string; opp_seq: number; fights: number; updated_at: number }
export interface IsoMatchRow {
  id: number; attacker: string; defender: string; def_account: string | null; def_name: string; season: number; day: number; seed: string;
  att_hash: string; def_hash: string; rating_a: number; rating_d: number; stake: number; status: 'pending' | 'done' | 'abandoned';
  won: number | null; delta_a: number | null; injured: string | null; end_kind: string | null; started_at: number; ended_at: number | null; verify_ms: number | null;
}
interface OppRef { id: string; name: string; rating: number; band: 'below' | 'near' | 'above'; acc?: string; key?: string }

const no = (msg: string): Outcome => ({ ok: false, ret: { ok: false, msg } satisfies IP.IsoRet });
const lockMsg = () => `ลานประลองเปิดพร้อมอารีน่า เมื่อผ่านหอคอยชั้น ${ARENA.unlockFloor}`;

// ------------------------------------------------------------------ generated ladder (the lane arena's, base ratings)
const LADDERS = new Map<number, A.LadderBot[]>();
function ladderOf(season: number): A.LadderBot[] {
  let l = LADDERS.get(season);
  if (!l) { l = A.ladder(LADDER_SEED, season); LADDERS.set(season, l); if (LADDERS.size > 3) LADDERS.delete(LADDERS.keys().next().value!); }
  return l;
}
function rankOf(db: DB, season: number, rating: number, account: string): number {
  const people = (db.prepare('SELECT COUNT(*) n FROM iso_pvp_players WHERE season = ? AND rating > ? AND account_id != ?').get(season, rating, account) as { n: number }).n;
  return 1 + people + ladderOf(season).filter(b => b.rating > rating).length;
}
const fieldSize = (db: DB, season: number) => (db.prepare('SELECT COUNT(*) n FROM iso_pvp_players WHERE season = ?').get(season) as { n: number }).n + ladderOf(season).length;

// ------------------------------------------------------------------ rows
const loadIso = (db: DB, account: string) => db.prepare('SELECT * FROM iso_pvp_players WHERE account_id = ?').get(account) as IsoRow | undefined;
function saveIso(db: DB, r: IsoRow, now: number) {
  r.updated_at = now;
  db.prepare(`UPDATE iso_pvp_players SET rating = @rating, season = @season, best = @best, day = @day, fights_today = @fights_today, wagers_today = @wagers_today,
    opps = @opps, opp_seq = @opp_seq, fights = @fights, updated_at = @updated_at WHERE account_id = @account_id`).run(r);
}

/** the player's row brought up to now (created on first use); the lane arena's row first (name, tickets) */
function isoRow(db: DB, account: string, p: Profile, now: number, pre?: unknown): { lane: PlayerRow; r: IsoRow } | undefined {
  const lane = arenaRow(db, account, p, now);
  if (!lane) return undefined;
  let r = loadIso(db, account);
  const season = A.seasonOf(now), day = A.arenaDay(now);
  if (!r) {
    db.prepare('INSERT INTO iso_pvp_players (account_id, rating, season, day, updated_at) VALUES (?, ?, ?, ?, ?)').run(account, ARENA.rating.start, season, day, now);
    r = loadIso(db, account)!;
  }
  if (r.season !== season) {
    for (let s = r.season; s < season && s < r.season + 12; s++) r.rating = A.softReset(r.rating);
    r.season = season; r.best = A.leagueIx(r.rating); r.opps = '[]';
  }
  if (r.day !== day) { r.day = day; r.fights_today = 0; r.wagers_today = 0; r.opps = '[]'; }
  for (const m of lateRows(db, account, now)) abandonLate(db, r, p, m, now, pre);
  saveIso(db, r, now);
  return { lane, r };
}

const leagueNow = (db: DB, r: IsoRow) => A.leagueIx(r.rating, rankOf(db, r.season, r.rating, r.account_id));
const capOf = (db: DB, p: Profile, r: IsoRow) => IP.wagerCap({ league: leagueNow(db, r), highestFloor: p.stats.highestFloor, coins: p.res.arenaCoin ?? 0, wagersToday: r.wagers_today });

// ------------------------------------------------------------------ settling
/**
 * `final` = the fight run to its end (a reported one). `final` undefined = abandoned: a loss, the stake lost, nothing paid,
 * and with `real` (the stored fight run to its end by the server, whoever won) the attacker's knights it hurt are hurt.
 */
export function settle(db: DB, r: IsoRow, p: Profile | undefined, m: IsoMatchRow, final: BattleState | undefined, now: number, verifyMs?: number, real?: BattleState): IP.IsoFightResult {
  const won = !!final && final.result === 'win';
  const d = A.ratingDeltas(m.rating_a, m.rating_d, won);
  const before = r.rating, lb = leagueNow(db, r);
  r.rating = A.applyDelta(r.rating, d.att);
  // a real defender's own iso rating moves too (with the league-floor rule), if they have one
  let defDelta = 0;
  if (m.def_account) {
    const dr = loadIso(db, m.def_account);
    if (dr) { const nr = A.applyDelta(dr.rating, d.def, true); defDelta = nr - dr.rating; db.prepare('UPDATE iso_pvp_players SET rating = ?, updated_at = ? WHERE account_id = ?').run(nr, now, dr.account_id); }
  }
  const reward = final && p ? IP.isoReward(won, p.stats.highestFloor) : { arenaCoin: 0, gold: 0 };
  const payout = p ? IP.stakePayout(m.stake, won) : 0;
  if (p) { p.res.arenaCoin = (p.res.arenaCoin ?? 0) + reward.arenaCoin + payout; p.res.gold += reward.gold; }
  const injured = p && (final || real) ? GI.applyInjuries(p, IP.attackerFallen((final ?? real)!)) : [];
  r.best = Math.max(r.best, leagueNow(db, r));
  db.prepare('UPDATE iso_pvp_matches SET status = ?, won = ?, delta_a = ?, injured = ?, end_kind = ?, ended_at = ?, verify_ms = ? WHERE id = ?')
    .run(final ? 'done' : 'abandoned', won ? 1 : 0, r.rating - before, JSON.stringify(injured.map(x => x.uuid)), final?.pvp?.end ?? 'time', now, verifyMs ?? null, m.id);
  const opps = JSON.parse(r.opps) as OppRef[];
  const card = opps.find(o => o.id === m.defender);
  if (card && m.def_account) { card.rating += defDelta; r.opps = JSON.stringify(opps); }
  return {
    won, end: final?.pvp?.end ?? 'time', hpA: final?.pvp?.a ?? 0, hpB: final?.pvp?.b ?? 0,
    ...(final?.pvp?.by ? { by: final.pvp.by, da: final.pvp.da, db: final.pvp.db } : {}),
    before, after: r.rating, delta: r.rating - before, leagueBefore: lb, leagueAfter: leagueNow(db, r), reward,
    opp: { name: m.def_name, delta: defDelta }, stake: m.stake, payout, injured,
  };
}

const lateRows = (db: DB, account: string, now: number) =>
  db.prepare("SELECT * FROM iso_pvp_matches WHERE attacker = ? AND status = 'pending' AND started_at < ?").all(account, now - ARENA.pendingMin * 6e4) as IsoMatchRow[];
/** the stored fight, ready to run (undefined when a team snapshot is gone) */
const fightOf = (db: DB, m: IsoMatchRow): BattleState | undefined => {
  const att = getSnap(db, m.att_hash), def = getSnap(db, m.def_hash);
  return att && def ? IP.createIsoPvp(att, def, m.seed) : undefined;
};
const hurtOf = (db: DB, id: number) => JSON.parse((db.prepare('SELECT injured FROM iso_pvp_matches WHERE id = ?').get(id) as { injured: string }).injured) as string[];

/** settle a stale fight as abandoned on the player's profile `p`: the real fight's injuries land, once (the row leaves 'pending' in the same transaction) */
function abandonLate(db: DB, r: IsoRow, p: Profile, m: IsoMatchRow, now: number, pre?: unknown) {
  const { final: real, ms } = lateFinal(pre, m.id, () => fightOf(db, m));
  settle(db, r, p, m, undefined, now, Math.round(ms), real);
  abandonLedger(db, m.attacker, 'isoAbandon', now, abandonNote('iso', m.id, !!real, hurtOf(db, m.id), ms, ` stake=${m.stake}${real ? ` real=${real.result}` : ''}`));
}

// ------------------------------------------------------------------ views
function matchInit(db: DB, m: IsoMatchRow, lane: PlayerRow, replay = false): IP.IsoMatchInit | undefined {
  const att = getSnap(db, m.att_hash), def = getSnap(db, m.def_hash);
  if (!att || !def) return undefined;
  return {
    id: String(m.id), seed: m.seed, att, def, you: 'att', stake: m.stake, ...(replay ? { replay: true } : {}),
    a: { id: lane.pub, name: lane.name, rating: m.rating_a, league: A.leagueIx(m.rating_a), power: att.power },
    d: { id: m.defender, name: m.def_name, rating: m.rating_d, league: A.leagueIx(m.rating_d), power: def.power },
  };
}
function view(db: DB, p: Profile, lane: PlayerRow, r: IsoRow): IP.IsoView {
  const rank = rankOf(db, r.season, r.rating, r.account_id);
  const pending = db.prepare("SELECT * FROM iso_pvp_matches WHERE attacker = ? AND status = 'pending'").get(r.account_id) as IsoMatchRow | undefined;
  const pm = pending && matchInit(db, pending, lane);
  return {
    unlocked: true, name: lane.name, rating: r.rating, league: A.leagueIx(r.rating, rank), best: r.best, rank, total: fieldSize(db, r.season),
    season: r.season, seasonEndsAt: A.seasonEnd(r.season), dayEndsAt: A.dayStart(r.day + 1),
    fightsToday: r.fights_today, wagersToday: r.wagers_today, wagerCap: capOf(db, p, r), ...(pm ? { pending: pm } : {}),
  };
}
const pairCount = (db: DB, account: string, day: number, opp: string) =>
  (db.prepare('SELECT COUNT(*) n FROM iso_pvp_matches WHERE attacker = ? AND day = ? AND defender = ?').get(account, day, opp) as { n: number }).n;

function oppCard(db: DB, r: IsoRow, o: OppRef): OppCard | undefined {
  let s: ArenaSnap | undefined, rating = o.rating, name = o.name;
  if (o.acc) {
    const d = db.prepare('SELECT name, def_hash FROM arena_players WHERE account_id = ?').get(o.acc) as { name: string; def_hash: string | null } | undefined;
    if (!d?.def_hash) return undefined;
    s = getSnap(db, d.def_hash);
    rating = loadIso(db, o.acc)?.rating ?? ARENA.rating.start; name = d.name;
  } else s = A.botSnap(o.key!, o.rating);
  if (!s) return undefined;
  return { id: o.id, name, rating, league: A.leagueIx(rating), power: s.power, faces: A.snapFaces(s), band: o.band, left: Math.max(0, ARENA.pairPerDay - pairCount(db, r.account_id, r.day, o.id)) };
}

/** three opponents by this form's rating: real players' defence teams first, then the generated ladder, then a fill-in */
function pickOpps(db: DB, r: IsoRow) {
  const used = new Set<string>();
  const out: OppRef[] = [];
  for (const band of ['below', 'near', 'above'] as const) {
    const [lo, hi] = ARENA.bands[band];
    const people = (db.prepare(`SELECT a.account_id, a.pub, a.name, COALESCE(i.rating, ?) AS rating FROM arena_players a LEFT JOIN iso_pvp_players i ON i.account_id = a.account_id
      WHERE a.account_id != ? AND a.def_hash IS NOT NULL AND COALESCE(i.rating, ?) BETWEEN ? AND ? ORDER BY random() LIMIT 12`)
      .all(ARENA.rating.start, r.account_id, ARENA.rating.start, r.rating + lo, r.rating + hi) as { account_id: string; pub: string; name: string; rating: number }[])
      .filter(x => !used.has(x.pub) && pairCount(db, r.account_id, r.day, x.pub) < ARENA.pairPerDay);
    if (people.length) { const x = people[0]; used.add(x.pub); out.push({ id: x.pub, name: x.name, rating: x.rating, band, acc: x.account_id }); continue; }
    const pool = ladderOf(r.season).filter(b => !used.has(b.id) && b.rating >= r.rating + lo && b.rating <= r.rating + hi && pairCount(db, r.account_id, r.day, b.id) < ARENA.pairPerDay);
    if (pool.length) { const b = pool[randomBytes(4).readUInt32BE() % pool.length]; used.add(b.id); out.push({ id: b.id, name: b.name, rating: b.rating, band, key: botKey(b.id) }); continue; }
    const fid = `x:${r.season}:${r.day}:${r.opp_seq}:${band}:${randomBytes(3).toString('hex')}`;
    out.push({ id: fid, name: A.arenaName(botKey(fid)), rating: Math.max(0, r.rating + Math.round((lo + hi) / 2)), band, key: botKey(fid) });
  }
  r.opps = JSON.stringify(out);
  r.opp_seq++;
}

// ------------------------------------------------------------------ commands
type Ctx = { lane: PlayerRow; r: IsoRow };
const withRow = <T>(f: (p: Profile, a: T, x: CmdCtx, c: Ctx) => Outcome) => (p: Profile, a: T, x: CmdCtx): Outcome => {
  const c = isoRow(x.db, x.account, p, x.now, x.pre);
  if (!c) return no(lockMsg());
  return f(p, a, x, c);
};
const done = (x: CmdCtx, p: Profile, c: Ctx, out: IP.IsoRet, note?: string): Outcome => {
  saveIso(x.db, c.r, x.now);
  return { ok: true, ret: { ...out, view: view(x.db, p, c.lane, c.r) }, ...(note ? { note } : {}) };
};
const sheet5: Check = arr(nullable(id), 5, 5);
interface FinishPre extends LatePre { id: number; final?: BattleState; ms?: number }
/** every command of this mode settles a stale fight first: its real fight is run on the worker pool beforehand */
const latePre = async (x: PreCtx): Promise<LatePre> => ({ late: await simulateLate(x, lateRows(x.db, x.account, x.now), m => fightOf(x.db, m)) });
/** client speeds go up to x3 here; a result sooner than this is not a person watching */
const MAX_SPEED = 4;

export const ISO_COMMANDS: Record<string, CmdDef> = {
  isoHome: {
    args: none, mayNoop: true, pre: latePre,
    run: (p, _a, x) => {
      const c = isoRow(x.db, x.account, p, x.now, x.pre);
      if (!c) return { ok: true, ret: { ok: true, view: GI.lockedIsoView(x.now) } satisfies IP.IsoRet };
      return done(x, p, c, { ok: true });
    },
  },
  isoOpponents: {
    args: obj({ refresh: bool }), mayNoop: true, pre: latePre,
    run: withRow((p, a: { refresh: boolean }, x, c) => {
      if (a.refresh && JSON.parse(c.r.opps).length > 0) {
        if (p.res.gold < A.ARENA.refresh.gold) return no(`Gold ไม่พอ (ต้องใช้ ${A.ARENA.refresh.gold})`);
        p.res.gold -= A.ARENA.refresh.gold;
      }
      if (a.refresh || JSON.parse(c.r.opps).length === 0) pickOpps(x.db, c.r);
      let opps = (JSON.parse(c.r.opps) as OppRef[]).map(o => oppCard(x.db, c.r, o));
      if (opps.some(o => !o)) { pickOpps(x.db, c.r); opps = (JSON.parse(c.r.opps) as OppRef[]).map(o => oppCard(x.db, c.r, o)); }
      return done(x, p, c, { ok: true, opps: opps.filter((o): o is OppCard => !!o) });
    }),
  },
  isoStart: {
    args: obj({ opp: id, sheet: sheet5, stake: int(0, 100_000) }, ['stake']), pre: latePre,
    run: withRow((p, a: { opp: string; sheet: Sheet; stake?: number }, x, c) => {
      const { db } = x;
      if (p.run) return no('กำลังปีนหอคอยอยู่');
      if (db.prepare("SELECT 1 FROM iso_pvp_matches WHERE attacker = ? AND status = 'pending'").get(x.account)) return no('มีการประลองที่ยังไม่จบ');
      if ((p.res.arenaTicket ?? 0) < 1) return no('ตั๋วอารีน่าหมด — ได้ใหม่ทุกวันเวลา 06:00');
      const why = GI.isoSheetBlock(p, a.sheet);
      if (why) return no(why);
      const o = (JSON.parse(c.r.opps) as OppRef[]).find(z => z.id === a.opp);
      if (!o) return no('ไม่พบคู่ต่อสู้นี้ — รีเฟรชรายชื่อ');
      if (pairCount(db, x.account, c.r.day, o.id) >= ARENA.pairPerDay) return no(`ท้าคนเดิมได้วันละ ${ARENA.pairPerDay} ครั้ง`);
      const stake = a.stake ?? 0;
      const bad = IP.stakeBlock(stake, capOf(db, p, c.r));
      if (bad) return no(bad);
      let defAccount: string | null = null, defName = o.name, ratingD = o.rating, defSnap: ArenaSnap | undefined;
      if (o.acc) {
        const d = db.prepare('SELECT account_id, name, def_hash FROM arena_players WHERE account_id = ?').get(o.acc) as { account_id: string; name: string; def_hash: string | null } | undefined;
        if (!d?.def_hash) return no('ผู้เล่นนี้ไม่มีทีมป้องกันแล้ว — รีเฟรชรายชื่อ');
        defAccount = d.account_id; defName = d.name; ratingD = loadIso(db, o.acc)?.rating ?? ARENA.rating.start; defSnap = getSnap(db, d.def_hash);
      } else defSnap = A.botSnap(o.key!, o.rating);
      if (!defSnap || !defSnap.m.length) return no('ทีมของคู่ต่อสู้ไม่พร้อม');
      const attSnap = GA.teamSnap(p, a.sheet);
      p.res.arenaTicket--;
      if (stake > 0) { p.res.arenaCoin -= stake; c.r.wagers_today++; }
      c.r.fights++; c.r.fights_today++;
      const seed = 'iso|' + randomBytes(16).toString('hex');
      const info = db.prepare(`INSERT INTO iso_pvp_matches (attacker, defender, def_account, def_name, season, day, seed, att_hash, def_hash, rating_a, rating_d, stake, status, started_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)`)
        .run(x.account, o.id, defAccount, defName, c.r.season, c.r.day, seed, putSnap(db, attSnap, x.now), putSnap(db, defSnap, x.now), c.r.rating, ratingD, stake, x.now);
      const m = db.prepare('SELECT * FROM iso_pvp_matches WHERE id = ?').get(info.lastInsertRowid) as IsoMatchRow;
      return done(x, p, c, { ok: true, match: matchInit(db, m, c.lane)! });
    }),
  },
  isoFinish: {
    // the claim is required: the too-fast signal cannot be skipped by leaving it out
    args: obj({ id, claim: battleClaim }),
    pre: async (x: PreCtx, a: { id: string }): Promise<FinishPre> => {
      const mid = Number(a.id) || 0;
      const m = x.db.prepare("SELECT * FROM iso_pvp_matches WHERE id = ? AND attacker = ? AND status = 'pending'").get(mid, x.account) as IsoMatchRow | undefined;
      const late = await simulateLate(x, lateRows(x.db, x.account, x.now), l => fightOf(x.db, l));
      if (!m || x.now - m.started_at > ARENA.pendingMin * 6e4) return { id: mid, late };
      const fight = fightOf(x.db, m);
      if (!fight) return { id: mid, late };
      const t0 = performance.now();
      const final = await x.verify(fight);
      return { id: mid, final, ms: performance.now() - t0, late };
    },
    run: withRow((p, a: { id: string; claim: Claim }, x, c) => {
      const pre = x.pre as FinishPre | undefined;
      const m = x.db.prepare("SELECT * FROM iso_pvp_matches WHERE id = ? AND attacker = ? AND status = 'pending'").get(Number(a.id) || 0, x.account) as IsoMatchRow | undefined;
      if (!m || !pre || pre.id !== m.id || !pre.final) return no('ไม่มีการประลองที่รอผลอยู่');
      const server = summarize(pre.final);
      const diffs = compare(a.claim, server);
      if (diffs.length) x.signal('battle_mismatch', { cmd: 'isoFinish', match: m.id, diffs, server: { result: server.result, time: server.time } });
      if (x.now - m.started_at < (server.time * 1000) / MAX_SPEED) x.signal('battle_too_fast', { cmd: 'isoFinish', match: m.id, ms: x.now - m.started_at, gameSeconds: server.time });
      const result = settle(x.db, c.r, p, m, pre.final, x.now, Math.round(pre.ms ?? 0));
      const note = `iso #${m.id} vs ${m.defender} ${result.won ? 'win' : 'loss'} ${result.end} ${server.time}s ${result.delta >= 0 ? '+' : ''}${result.delta} stake=${m.stake} payout=${result.payout}`
        + ` injured=${result.injured.length} verify=${Math.round(pre.ms ?? 0)}ms${diffs.length ? ` mismatch: ${diffs.join('; ')}` : ''}`;
      return done(x, p, c, { ok: true, result, msg: result.won ? 'ชนะการประลอง!' : 'แพ้การประลอง' }, note);
    }),
  },
  isoLog: {
    args: none, mayNoop: true, pre: latePre,
    run: withRow((p, _a, x, c) => {
      const ms = x.db.prepare("SELECT * FROM iso_pvp_matches WHERE attacker = ? AND status != 'pending' ORDER BY started_at DESC LIMIT ?").all(x.account, ISO_PVP.logKeep) as IsoMatchRow[];
      const rows: IP.IsoLogRow[] = ms.map(m => ({ id: String(m.id), t: m.started_at, opp: { id: m.defender, name: m.def_name, rating: m.rating_d, league: A.leagueIx(m.rating_d) },
        won: m.won === 1, delta: m.delta_a ?? 0, stake: m.stake, injured: m.injured ? (JSON.parse(m.injured) as string[]).length : 0, ...(m.status === 'abandoned' ? { abandoned: true } : {}) }));
      return done(x, p, c, { ok: true, rows });
    }),
  },
  isoReplay: {
    args: obj({ id }), mayNoop: true, pre: latePre,
    run: withRow((p, a: { id: string }, x, c) => {
      const m = x.db.prepare('SELECT * FROM iso_pvp_matches WHERE id = ? AND attacker = ?').get(Number(a.id) || 0, x.account) as IsoMatchRow | undefined;
      if (!m) return no('ไม่พบบันทึกนี้');
      if (m.status !== 'done') return no('การประลองนี้ไม่ได้สู้จริง (หมดเวลา) — ไม่มีภาพย้อนหลัง');
      const match = matchInit(x.db, m, c.lane, true);
      if (!match) return no('ข้อมูลทีมของบันทึกนี้ไม่อยู่แล้ว');
      return done(x, p, c, { ok: true, match });
    }),
  },
};

/**
 * housekeeping (daily backup job, its own process): abandoned fights of players who never came back (the real fight of each is
 * run here, outside any transaction, then settled in one short write transaction that also writes the injuries onto the
 * player's stored profile), old finished matches. `ms` = the time the real fights took, in all.
 */
export function isoHousekeeping(db: DB, now: number, keepDays = 35): { abandoned: number; matches: number; injured: number; ms: number } {
  const late = db.prepare("SELECT * FROM iso_pvp_matches WHERE status = 'pending' AND started_at < ?").all(now - ARENA.pendingMin * 6e4) as IsoMatchRow[];
  let injured = 0, ms = 0;
  for (const m of late) {
    const sim = simulateInline(() => fightOf(db, m));
    ms += sim.ms;
    settleOffline(db, m.attacker, now, 'isoAbandon', p => {
      if (!db.prepare("SELECT 1 FROM iso_pvp_matches WHERE id = ? AND status = 'pending'").get(m.id)) return undefined;
      const r = loadIso(db, m.attacker);
      if (!r) { db.prepare("UPDATE iso_pvp_matches SET status = 'abandoned', won = 0, ended_at = ? WHERE id = ?").run(now, m.id); return abandonNote('iso', m.id, false, [], sim.ms, ' no rating row'); }
      settle(db, r, p, m, undefined, now, Math.round(sim.ms), sim.final);
      saveIso(db, r, now);
      const hurt = hurtOf(db, m.id);
      injured += hurt.length;
      return abandonNote('iso', m.id, !!sim.final, hurt, sim.ms, ` stake=${m.stake} housekeeping${p ? '' : ' (no profile)'}`);
    });
  }
  return db.transaction(() => {
    const matches = db.prepare("DELETE FROM iso_pvp_matches WHERE status != 'pending' AND started_at < ?").run(now - keepDays * 864e5).changes;
    return { abandoned: late.length, matches, injured, ms: Math.round(ms) };
  })();
}
