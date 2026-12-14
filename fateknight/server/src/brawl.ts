/**
 * The online ศึกตะลุมบอน (Grand Melee; rules in game/src/core/brawl.ts), beside the iso arena (src/isoArena.ts). It
 * shares with the arena the player's row (name, tickets refilled by its day roll-over), the frozen team snapshots
 * (arena_snaps) and the other players' defence teams as opponents. Its own: the brawls (brawl_matches) and the teams
 * of each (brawl_teams), migration 8.
 *
 * Opponents: other players' defence teams whose iso arena rating (src/isoArena.ts, 1000 if they have none) is near the
 * player's and whose power is within GRAND_MELEE.spread of the player's team, the rest generated at powers spread over
 * that range (core/brawl.ts botAtPower), exactly as the iso arena fills its bands. Every team is stored as a snapshot.
 *
 * As in the iso arena the result never comes from the client: `brawlFinish` re-runs the stored brawl (the snapshots +
 * the server's seed) on the worker pool and settles with that: the placing, its reward and the injuries of the
 * player's knights that went down. A claim is only compared, for the abuse signals. The other teams are frozen
 * snapshots: their owners' knights are never hurt.
 *
 * A brawl left pending past ARENA.pendingMin is settled as abandoned: last place, nothing paid, the ticket spent, but the
 * knights the REAL fight hurts are hurt (src/abandon.ts: the server runs the stored brawl; abandoning one the client saw
 * it would lose dodges nothing).
 */
import { randomBytes } from 'node:crypto';
import { performance } from 'node:perf_hooks';
import type { CmdCtx, CmdDef, Outcome, PreCtx } from './commands.js';
import type { DB } from './db.js';
import { arr, id, nullable, obj, none, oneOf, battleClaim, type Check } from './schema.js';
import { A, BR, GA, GB, GI, RNG } from './shared.js';
import type { ArenaSnap, BattleState, Profile, Sheet } from './shared.js';
import { arenaRow, getSnap, putSnap, LADDER_SEED, type PlayerRow } from './arena.js';
import { compare, summarize, type Claim } from './verify.js';
import { abandonLedger, abandonNote, lateFinal, settleOffline, simulateInline, simulateLate, type LatePre } from './abandon.js';

const { ARENA } = A;
const { GRAND_MELEE } = BR;

export interface BrawlMatchRow {
  id: number; account_id: string; day: number; n: number; seed: string; status: 'pending' | 'done' | 'abandoned';
  place: number | null; coin: number | null; gold: number | null; injured: string | null; end_kind: string | null; winner: string | null;
  started_at: number; ended_at: number | null; verify_ms: number | null;
}
interface TeamRow { match_id: number; ix: number; kind: BR.BrawlKind; name: string; power: number; hash: string; account_id: string | null; rating: number | null }

const no = (msg: string): Outcome => ({ ok: false, ret: { ok: false, msg } satisfies BR.BrawlRet });
/** how far (iso rating points) a real opponent may be from the player */
const RATING_WINDOW = 200;

// ------------------------------------------------------------------ rows
const pendingOf = (db: DB, account: string) => db.prepare("SELECT * FROM brawl_matches WHERE account_id = ? AND status = 'pending'").get(account) as BrawlMatchRow | undefined;
const countToday = (db: DB, account: string, day: number) => (db.prepare('SELECT COUNT(*) n FROM brawl_matches WHERE account_id = ? AND day = ?').get(account, day) as { n: number }).n;
const teamsOf = (db: DB, mid: number) => db.prepare('SELECT * FROM brawl_teams WHERE match_id = ? ORDER BY ix').all(mid) as TeamRow[];

function matchInit(db: DB, m: BrawlMatchRow, replay = false): BR.BrawlMatchInit | undefined {
  const teams: BR.BrawlTeam[] = [];
  for (const t of teamsOf(db, m.id)) {
    const snap = getSnap(db, t.hash);
    if (!snap) return undefined;
    teams.push({ name: t.name, kind: t.kind, power: t.power, snap, ...(t.rating !== null ? { rating: t.rating } : {}) });
  }
  return { id: String(m.id), seed: m.seed, teams, ...(replay ? { replay: true } : {}) };
}

// ------------------------------------------------------------------ settling
/**
 * `final` = the brawl run to its end (a reported one): placing, reward, injuries. `final` undefined = abandoned: last place,
 * nothing paid, and with `real` (the stored brawl run to its end by the server) the knights it hurt are hurt.
 */
export function settle(db: DB, p: Profile | undefined, m: BrawlMatchRow, final: BattleState | undefined, now: number, verifyMs?: number, real?: BattleState): BR.BrawlResult | undefined {
  let result: BR.BrawlResult | undefined;
  let hurt: string[] = [];
  if (final && p) {
    const teams = teamsOf(db, m.id);
    result = BR.brawlResult({ teams }, final as never, p.stats.highestFloor);
    p.res.arenaCoin = (p.res.arenaCoin ?? 0) + result.reward.arenaCoin;
    p.res.gold += result.reward.gold;
    result.injured = GI.applyInjuries(p, BR.brawlInjured(final));
    hurt = result.injured.map(x => x.uuid);
  } else if (!final && real && p) hurt = GI.applyInjuries(p, BR.brawlInjured(real)).map(x => x.uuid);
  db.prepare('UPDATE brawl_matches SET status = ?, place = ?, coin = ?, gold = ?, injured = ?, end_kind = ?, winner = ?, ended_at = ?, verify_ms = ? WHERE id = ?')
    .run(result ? 'done' : 'abandoned', result?.place ?? m.n, result?.reward.arenaCoin ?? 0, result?.reward.gold ?? 0, JSON.stringify(hurt),
      result?.end ?? null, result?.table[0].name ?? null, now, verifyMs ?? null, m.id);
  return result;
}

const lateRows = (db: DB, account: string, now: number) =>
  db.prepare("SELECT * FROM brawl_matches WHERE account_id = ? AND status = 'pending' AND started_at < ?").all(account, now - ARENA.pendingMin * 6e4) as BrawlMatchRow[];
/** the stored brawl, ready to run (undefined when a team snapshot is gone) */
const fightOf = (db: DB, m: BrawlMatchRow): BattleState | undefined => { const init = matchInit(db, m); return init ? BR.createGrandMelee(init) : undefined; };

/** settle a stale brawl as abandoned on the player's profile `p`: the real fight's injuries land, once (the row leaves 'pending' in the same transaction) */
function abandonLate(db: DB, p: Profile, m: BrawlMatchRow, now: number, pre?: unknown) {
  const { final: real, ms } = lateFinal(pre, m.id, () => fightOf(db, m));
  settle(db, p, m, undefined, now, Math.round(ms), real);
  const hurt = JSON.parse((db.prepare('SELECT injured FROM brawl_matches WHERE id = ?').get(m.id) as { injured: string }).injured) as string[];
  abandonLedger(db, m.account_id, 'brawlAbandon', now, abandonNote('brawl', m.id, !!real, hurt, ms, ` n=${m.n}`));
}

/** the player's row brought up to now (the arena's first: name, tickets); late pending brawls settled as abandoned */
function brawlRow(db: DB, account: string, p: Profile, now: number, pre?: unknown): PlayerRow | undefined {
  const lane = arenaRow(db, account, p, now);
  if (!lane) return undefined;
  for (const m of lateRows(db, account, now)) abandonLate(db, p, m, now, pre);
  return lane;
}

function view(db: DB, lane: PlayerRow, now: number): BR.BrawlView {
  const day = A.arenaDay(now);
  const pending = pendingOf(db, lane.account_id);
  const pm = pending && matchInit(db, pending);
  return { unlocked: true, name: lane.name, fightsToday: countToday(db, lane.account_id, day), dayEndsAt: A.dayStart(day + 1), ...(pm ? { pending: pm } : {}) };
}

// ------------------------------------------------------------------ the other teams
/** real players' defence teams near the player's iso rating and team power (at most `max`, distinct players) */
function people(db: DB, account: string, power: number, max: number): { account: string; name: string; rating: number; snap: ArenaSnap; hash: string }[] {
  if (max <= 0) return [];
  const mine = (db.prepare('SELECT rating FROM iso_pvp_players WHERE account_id = ?').get(account) as { rating: number } | undefined)?.rating ?? ARENA.rating.start;
  const rows = db.prepare(`SELECT a.account_id, a.name, a.def_hash, COALESCE(i.rating, ?) AS rating FROM arena_players a LEFT JOIN iso_pvp_players i ON i.account_id = a.account_id
    WHERE a.account_id != ? AND a.def_hash IS NOT NULL AND COALESCE(i.rating, ?) BETWEEN ? AND ? ORDER BY random() LIMIT 40`)
    .all(ARENA.rating.start, account, ARENA.rating.start, mine - RATING_WINDOW, mine + RATING_WINDOW) as { account_id: string; name: string; def_hash: string; rating: number }[];
  const [lo, hi] = GRAND_MELEE.spread;
  const out: { account: string; name: string; rating: number; snap: ArenaSnap; hash: string }[] = [];
  for (const r of rows) {
    if (out.length >= max) break;
    const snap = getSnap(db, r.def_hash);
    if (!snap || !snap.m.length || snap.power < power * lo || snap.power > power * hi) continue;
    out.push({ account: r.account_id, name: r.name, rating: r.rating, snap, hash: r.def_hash });
  }
  return out;
}

// ------------------------------------------------------------------ commands
const withRow = <T>(f: (p: Profile, a: T, x: CmdCtx, lane: PlayerRow) => Outcome) => (p: Profile, a: T, x: CmdCtx): Outcome => {
  const lane = brawlRow(x.db, x.account, p, x.now, x.pre);
  if (!lane) return no(GB.brawlLockMsg());
  return f(p, a, x, lane);
};
const done = (x: CmdCtx, lane: PlayerRow, out: BR.BrawlRet, note?: string): Outcome => ({ ok: true, ret: { ...out, view: view(x.db, lane, x.now) }, ...(note ? { note } : {}) });
const sheet5: Check = arr(nullable(id), 5, 5);
interface FinishPre extends LatePre { id: number; final?: BattleState; ms?: number }
/** every command of this mode settles a stale brawl first: its real fight is run on the worker pool beforehand */
const latePre = async (x: PreCtx): Promise<LatePre> => ({ late: await simulateLate(x, lateRows(x.db, x.account, x.now), m => fightOf(x.db, m)) });
/** client speeds go up to x3; a result sooner than this is not a person watching */
const MAX_SPEED = 4;

export const BRAWL_COMMANDS: Record<string, CmdDef> = {
  brawlHome: {
    args: none, mayNoop: true, pre: latePre,
    run: (p, _a, x) => {
      const lane = brawlRow(x.db, x.account, p, x.now, x.pre);
      if (!lane) return { ok: true, ret: { ok: true, view: GB.lockedBrawlView(x.now) } satisfies BR.BrawlRet };
      return done(x, lane, { ok: true });
    },
  },
  brawlStart: {
    args: obj({ sheet: sheet5, n: oneOf(...GRAND_MELEE.sizes) }), pre: latePre,
    run: withRow((p, a: { sheet: Sheet; n: number }, x, lane) => {
      const { db } = x;
      const day = A.arenaDay(x.now);
      const why = GB.brawlBlock(p, { sheet: a.sheet, n: a.n, pending: !!pendingOf(db, x.account), fightsToday: countToday(db, x.account, day) });
      if (why) return no(why);
      const mine = GA.teamSnap(p, a.sheet);
      const hex = randomBytes(16).toString('hex');
      const seed = 'brawl|' + hex;
      const real = people(db, x.account, mine.power, a.n - 1);
      const bots = GB.brawlBots(seed, mine.power, a.n - real.length, i => `${LADDER_SEED}|brawl|${hex}|${i}`);
      p.res.arenaTicket--;
      const info = db.prepare("INSERT INTO brawl_matches (account_id, day, n, seed, status, started_at) VALUES (?, ?, ?, ?, 'pending', ?)").run(x.account, day, a.n, seed, x.now);
      const mid = Number(info.lastInsertRowid);
      const ins = db.prepare('INSERT INTO brawl_teams (match_id, ix, kind, name, power, hash, account_id, rating) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
      ins.run(mid, 0, 'you', lane.name, mine.power, putSnap(db, mine, x.now), x.account, null);
      // the others in a seeded order (real players are not always the first rows)
      const others = [...real.map(r => ({ kind: 'player' as const, name: r.name, power: r.snap.power, hash: r.hash, acc: r.account as string | null, rating: r.rating })),
        ...bots.map(b => ({ kind: 'bot' as const, name: b.name, power: b.snap.power, hash: putSnap(db, b.snap, x.now), acc: null, rating: b.rating }))];
      const r = new RNG.Rng(RNG.seedState(seed + '|teams'));
      for (let i = others.length - 1; i > 0; i--) { const j = Math.floor(r.next() * (i + 1)); [others[i], others[j]] = [others[j], others[i]]; }
      others.forEach((o, i) => ins.run(mid, i + 1, o.kind, o.name, o.power, o.hash, o.acc, o.rating));
      const m = db.prepare('SELECT * FROM brawl_matches WHERE id = ?').get(mid) as BrawlMatchRow;
      return done(x, lane, { ok: true, match: matchInit(db, m)! }, `brawl #${mid} n=${a.n} players=${real.length} power=${mine.power}`);
    }),
  },
  brawlFinish: {
    // the claim is required: the too-fast signal cannot be skipped by leaving it out
    args: obj({ id, claim: battleClaim }),
    pre: async (x: PreCtx, a: { id: string }): Promise<FinishPre> => {
      const mid = Number(a.id) || 0;
      const m = x.db.prepare("SELECT * FROM brawl_matches WHERE id = ? AND account_id = ? AND status = 'pending'").get(mid, x.account) as BrawlMatchRow | undefined;
      const late = await simulateLate(x, lateRows(x.db, x.account, x.now), l => fightOf(x.db, l));
      if (!m || x.now - m.started_at > ARENA.pendingMin * 6e4) return { id: mid, late };
      const fight = fightOf(x.db, m);
      if (!fight) return { id: mid, late };
      const t0 = performance.now();
      const final = await x.verify(fight);
      return { id: mid, final, ms: performance.now() - t0, late };
    },
    run: withRow((p, a: { id: string; claim: Claim }, x, lane) => {
      const pre = x.pre as FinishPre | undefined;
      const m = x.db.prepare("SELECT * FROM brawl_matches WHERE id = ? AND account_id = ? AND status = 'pending'").get(Number(a.id) || 0, x.account) as BrawlMatchRow | undefined;
      if (!m || !pre || pre.id !== m.id || !pre.final) return no('ไม่มีศึกตะลุมบอนที่รอผลอยู่');
      const server = summarize(pre.final);
      const diffs = compare(a.claim, server);
      if (diffs.length) x.signal('battle_mismatch', { cmd: 'brawlFinish', match: m.id, diffs, server: { result: server.result, time: server.time } });
      if (x.now - m.started_at < (server.time * 1000) / MAX_SPEED) x.signal('battle_too_fast', { cmd: 'brawlFinish', match: m.id, ms: x.now - m.started_at, gameSeconds: server.time });
      const result = settle(x.db, p, m, pre.final, x.now, Math.round(pre.ms ?? 0))!;
      const note = `brawl #${m.id} n=${m.n} place=${result.place} ${result.end} ${server.time}s coin=${result.reward.arenaCoin} gold=${result.reward.gold}`
        + ` injured=${result.injured.length} verify=${Math.round(pre.ms ?? 0)}ms${diffs.length ? ` mismatch: ${diffs.join('; ')}` : ''}`;
      return done(x, lane, { ok: true, result, msg: result.place === 1 ? 'ชนะศึกตะลุมบอน!' : `จบอันดับ ${result.place} จาก ${result.n}` }, note);
    }),
  },
  brawlLog: {
    args: none, mayNoop: true, pre: latePre,
    run: withRow((_p, _a, x, lane) => {
      const ms = x.db.prepare("SELECT * FROM brawl_matches WHERE account_id = ? AND status != 'pending' ORDER BY started_at DESC, id DESC LIMIT ?").all(x.account, GRAND_MELEE.logKeep) as BrawlMatchRow[];
      const rows: BR.BrawlLogRow[] = ms.map(m => ({ id: String(m.id), t: m.started_at, n: m.n, place: m.place ?? m.n, coin: m.coin ?? 0, gold: m.gold ?? 0,
        injured: m.injured ? (JSON.parse(m.injured) as string[]).length : 0, winner: m.winner ?? '', ...(m.status === 'abandoned' ? { abandoned: true } : {}) }));
      return done(x, lane, { ok: true, rows });
    }),
  },
  brawlReplay: {
    args: obj({ id }), mayNoop: true, pre: latePre,
    run: withRow((_p, a: { id: string }, x, lane) => {
      const m = x.db.prepare('SELECT * FROM brawl_matches WHERE id = ? AND account_id = ?').get(Number(a.id) || 0, x.account) as BrawlMatchRow | undefined;
      if (!m) return no('ไม่พบบันทึกนี้');
      if (m.status !== 'done') return no('ศึกนี้ไม่ได้สู้จริง (หมดเวลา) — ไม่มีภาพย้อนหลัง');
      const match = matchInit(x.db, m, true);
      if (!match) return no('ข้อมูลทีมของบันทึกนี้ไม่อยู่แล้ว');
      return done(x, lane, { ok: true, match });
    }),
  },
};

/**
 * housekeeping (daily backup job, its own process): abandoned brawls of players who never came back (the real fight of each
 * is run here, outside any transaction, then settled in one short write transaction that also writes the injuries onto the
 * player's stored profile), old finished brawls. `ms` = the time the real fights took, in all.
 */
export function brawlHousekeeping(db: DB, now: number, keepDays = 35): { abandoned: number; matches: number; injured: number; ms: number } {
  const late = db.prepare("SELECT * FROM brawl_matches WHERE status = 'pending' AND started_at < ?").all(now - ARENA.pendingMin * 6e4) as BrawlMatchRow[];
  let injured = 0, ms = 0;
  for (const m of late) {
    const sim = simulateInline(() => fightOf(db, m));
    ms += sim.ms;
    settleOffline(db, m.account_id, now, 'brawlAbandon', p => {
      if (!db.prepare("SELECT 1 FROM brawl_matches WHERE id = ? AND status = 'pending'").get(m.id)) return undefined;
      settle(db, p, m, undefined, now, Math.round(sim.ms), sim.final);
      const hurt = JSON.parse((db.prepare('SELECT injured FROM brawl_matches WHERE id = ?').get(m.id) as { injured: string }).injured) as string[];
      injured += hurt.length;
      return abandonNote('brawl', m.id, !!sim.final, hurt, sim.ms, ` n=${m.n} housekeeping${p ? '' : ' (no profile)'}`);
    });
  }
  return db.transaction(() => {
    const old = "SELECT id FROM brawl_matches WHERE status != 'pending' AND started_at < ?";
    db.prepare(`DELETE FROM brawl_teams WHERE match_id IN (${old})`).run(now - keepDays * 864e5);
    const matches = db.prepare("DELETE FROM brawl_matches WHERE status != 'pending' AND started_at < ?").run(now - keepDays * 864e5).changes;
    return { abandoned: late.length, matches, injured, ms: Math.round(ms) };
  })();
}
