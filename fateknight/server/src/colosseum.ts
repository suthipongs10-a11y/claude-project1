/**
 * The online สนามโคลอสเซียม (the Colosseum; rules in game/src/core/colosseum.ts), beside the brawl (src/brawl.ts) and built the
 * same way. It shares with the arena the player's row (name, its day roll-over), the frozen snapshots (arena_snaps) and the
 * other players' defence teams. Its own: the fights (colosseum_matches) and the ten gladiators of each
 * (colosseum_gladiators), migration 17.
 *
 * Gladiators: the player's chosen knight, ONE knight from other players' defence teams (the one nearest the player's knight's
 * power, within COLOSSEUM.spread of it; never hurt, never paid: a frozen snapshot), the rest generated at powers spread over
 * that range. Every knight is stored as a one-knight snapshot.
 *
 * Money: the fee is Gold, taken at entry inside the command's transaction (the ledger records the before / after of the
 * player's resources for every command, with the note below); the rewards are Gold + arena coins fixed by the outcome.
 * `shards` and `crystals` are never touched.
 *
 * As in the brawl the result never comes from the client: `colosseumFinish` re-runs the stored fight (the snapshots + the
 * server's seed) on the worker pool and settles with that. A claim is only compared, for the abuse signals.
 *
 * A fight left pending past ARENA.pendingMin is settled as abandoned: the fee is forfeited and nothing is paid (a refund
 * would let a client look at the outcome and walk away from a bad one; the brawl does the same with its ticket), and the
 * knight is hurt exactly as the REAL fight would have hurt it (src/abandon.ts: the server runs the stored fight).
 */
import { randomBytes } from 'node:crypto';
import { performance } from 'node:perf_hooks';
import type { CmdCtx, CmdDef, Outcome, PreCtx } from './commands.js';
import type { DB } from './db.js';
import { id, obj, none, battleClaim, int } from './schema.js';
import { A, CO, GA, GC, GI } from './shared.js';
import type { ArenaSnap, BattleState, Profile } from './shared.js';
import { arenaRow, getSnap, putSnap, LADDER_SEED, type PlayerRow } from './arena.js';
import { compare, summarize, type Claim } from './verify.js';
import { abandonLedger, abandonNote, lateFinal, settleOffline, simulateInline, simulateLate, type LatePre } from './abandon.js';

const { ARENA } = A;
const { COLOSSEUM } = CO;

export interface ColoMatchRow {
  id: number; account_id: string; day: number; seed: string; status: 'pending' | 'done' | 'abandoned'; fee: number;
  survived: number | null; boss_killed: number | null; survivors: number | null; coin: number | null; gold: number | null; injured: string | null;
  end_kind: string | null; boss: string | null; started_at: number; ended_at: number | null; verify_ms: number | null;
  /** migration 18 */
  tier: number; score: number | null; rank: number | null; items: string | null;
}
interface GladRow { match_id: number; ix: number; kind: CO.GladiatorKind; name: string; power: number; hash: string; account_id: string | null; rating: number | null }

const no = (msg: string): Outcome => ({ ok: false, ret: { ok: false, msg } satisfies CO.ColoRet });

// ------------------------------------------------------------------ rows
const pendingOf = (db: DB, account: string) => db.prepare("SELECT * FROM colosseum_matches WHERE account_id = ? AND status = 'pending'").get(account) as ColoMatchRow | undefined;
const countToday = (db: DB, account: string, day: number) => (db.prepare('SELECT COUNT(*) n FROM colosseum_matches WHERE account_id = ? AND day = ?').get(account, day) as { n: number }).n;
const gladiatorsOf = (db: DB, mid: number) => db.prepare('SELECT * FROM colosseum_gladiators WHERE match_id = ? ORDER BY ix').all(mid) as GladRow[];

function matchInit(db: DB, m: ColoMatchRow, replay = false): CO.ColoMatchInit | undefined {
  const gladiators: CO.Gladiator[] = [];
  for (const g of gladiatorsOf(db, m.id)) {
    const snap = getSnap(db, g.hash);
    if (!snap) return undefined;
    gladiators.push({ name: g.name, kind: g.kind, power: g.power, snap, ...(g.rating !== null ? { rating: g.rating } : {}) });
  }
  return { id: String(m.id), seed: m.seed, gladiators, tier: m.tier ?? 1, ...(replay ? { replay: true } : {}) };
}

// ------------------------------------------------------------------ settling
/**
 * `final` = the fight run to its end (a reported one). `final` undefined = abandoned: nothing paid, the fee stays spent, and
 * with `real` (the stored fight run to its end by the server) the knights it hurt are hurt.
 */
export function settle(db: DB, p: Profile | undefined, m: ColoMatchRow, final: BattleState | undefined, now: number, verifyMs?: number, real?: BattleState): CO.ColoResult | undefined {
  let result: CO.ColoResult | undefined;
  let hurt: string[] = [];
  if (final && p) {
    result = CO.coloResult({ gladiators: gladiatorsOf(db, m.id), tier: m.tier }, final as never, p.stats.highestFloor);
    p.res.arenaCoin = (p.res.arenaCoin ?? 0) + result.reward.arenaCoin;
    p.res.gold += result.reward.gold;
    for (const k of CO.COLO_ITEMS) if (result.reward.items[k]) p.res[k] = (p.res[k] ?? 0) + result.reward.items[k]!;
    // surviving a tier opens the next one for the account
    if (result.survived && m.tier < CO.COLO_TIERS) db.prepare('UPDATE arena_players SET colo_tier = MAX(colo_tier, ?) WHERE account_id = ?').run(m.tier + 1, m.account_id);
    result.injured = GI.applyInjuries(p, CO.coloInjured(final));
    hurt = result.injured.map(x => x.uuid);
  } else if (!final && real && p) hurt = GI.applyInjuries(p, CO.coloInjured(real)).map(x => x.uuid);
  db.prepare('UPDATE colosseum_matches SET status = ?, score = ?, rank = ?, items = ?, survived = ?, boss_killed = ?, survivors = ?, coin = ?, gold = ?, injured = ?, end_kind = ?, boss = ?, ended_at = ?, verify_ms = ? WHERE id = ?')
    .run(result ? 'done' : 'abandoned', result?.rows[0].score ?? null, result?.rows[0].rank ?? null, JSON.stringify(result?.reward.items ?? {}), result ? +result.survived : 0, result ? +result.bossKilled : 0, result?.survivors ?? 0, result?.reward.arenaCoin ?? 0, result?.reward.gold ?? 0,
      JSON.stringify(hurt), result?.end ?? null, CO.bossOf(m.seed, m.tier), now, verifyMs ?? null, m.id);
  return result;
}

const lateRows = (db: DB, account: string, now: number) =>
  db.prepare("SELECT * FROM colosseum_matches WHERE account_id = ? AND status = 'pending' AND started_at < ?").all(account, now - ARENA.pendingMin * 6e4) as ColoMatchRow[];
/** the stored fight, ready to run (undefined when a gladiator's snapshot is gone) */
const fightOf = (db: DB, m: ColoMatchRow): BattleState | undefined => { const init = matchInit(db, m); return init ? CO.createColosseum(init) : undefined; };

/** settle a stale fight as abandoned on the player's profile `p`: the real fight's injuries land, once (the row leaves 'pending' in the same transaction) */
function abandonLate(db: DB, p: Profile, m: ColoMatchRow, now: number, pre?: unknown) {
  const { final: real, ms } = lateFinal(pre, m.id, () => fightOf(db, m));
  settle(db, p, m, undefined, now, Math.round(ms), real);
  const hurt = JSON.parse((db.prepare('SELECT injured FROM colosseum_matches WHERE id = ?').get(m.id) as { injured: string }).injured) as string[];
  abandonLedger(db, m.account_id, 'colosseumAbandon', now, abandonNote('colosseum', m.id, !!real, hurt, ms, ` tier=${m.tier} fee=${m.fee}`));
}

/** the player's row brought up to now (the arena's first); late pending fights settled as abandoned */
function coloRow(db: DB, account: string, p: Profile, now: number, pre?: unknown): PlayerRow | undefined {
  const lane = arenaRow(db, account, p, now);
  if (!lane) return undefined;
  for (const m of lateRows(db, account, now)) abandonLate(db, p, m, now, pre);
  return lane;
}

function view(db: DB, lane: PlayerRow, now: number): CO.ColoView {
  const day = A.arenaDay(now);
  const pending = pendingOf(db, lane.account_id);
  const pm = pending && matchInit(db, pending);
  return { unlocked: true, tierOpen: lane.colo_tier ?? 1, name: lane.name, fightsToday: countToday(db, lane.account_id, day), dayEndsAt: A.dayStart(day + 1), ...(pm ? { pending: pm } : {}) };
}

// ------------------------------------------------------------------ the other gladiators
/**
 * Real players' knights: the player's own ภาคี (guild) members first, then other players, each from distinct players'
 * defence teams, the knight nearest `power`, within COLOSSEUM.spread of it (at most `max`). Bots fill what is left.
 */
function people(db: DB, account: string, power: number, max: number): { account: string; name: string; snap: ArenaSnap; guild: boolean }[] {
  if (max <= 0) return [];
  const [lo, hi] = COLOSSEUM.spread;
  const out: { account: string; name: string; snap: ArenaSnap; guild: boolean }[] = [];
  const seen = new Set<string>([account]);
  const take = (rows: { account_id: string; name: string; def_hash: string }[], guild: boolean) => {
    for (const r of rows) {
      if (out.length >= max) break;
      if (seen.has(r.account_id)) continue;
      const team = getSnap(db, r.def_hash);
      if (!team || !team.m.length) continue;
      const one = CO.nearestKnight(team, power);
      if (!one || one.snap.power < power * lo || one.snap.power > power * hi) continue;
      seen.add(r.account_id);
      out.push({ account: r.account_id, name: r.name, snap: one.snap, guild });
    }
  };
  take(db.prepare(`SELECT ap.account_id, ap.name, ap.def_hash FROM guild_members me JOIN guild_members gm ON gm.guild_id = me.guild_id
    JOIN arena_players ap ON ap.account_id = gm.account_id WHERE me.account_id = ? AND gm.account_id != ? AND ap.def_hash IS NOT NULL ORDER BY random() LIMIT 40`)
    .all(account, account) as never[], true);
  if (out.length < max) take(db.prepare('SELECT account_id, name, def_hash FROM arena_players WHERE account_id != ? AND def_hash IS NOT NULL ORDER BY random() LIMIT 40').all(account) as never[], false);
  return out;
}

// ------------------------------------------------------------------ commands
const withRow = <T>(f: (p: Profile, a: T, x: CmdCtx, lane: PlayerRow) => Outcome) => (p: Profile, a: T, x: CmdCtx): Outcome => {
  const lane = coloRow(x.db, x.account, p, x.now, x.pre);
  if (!lane) return no(GC.coloLockMsg());
  return f(p, a, x, lane);
};
const done = (x: CmdCtx, lane: PlayerRow, out: CO.ColoRet, note?: string): Outcome => ({ ok: true, ret: { ...out, view: view(x.db, lane, x.now) }, ...(note ? { note } : {}) });
interface FinishPre extends LatePre { id: number; final?: BattleState; ms?: number }
/** every command of this mode settles a stale fight first: its real fight is run on the worker pool beforehand */
const latePre = async (x: PreCtx): Promise<LatePre> => ({ late: await simulateLate(x, lateRows(x.db, x.account, x.now), m => fightOf(x.db, m)) });
/** client speeds go up to x3; a result sooner than this is not a person watching */
const MAX_SPEED = 4;

export const COLOSSEUM_COMMANDS: Record<string, CmdDef> = {
  colosseumHome: {
    args: none, mayNoop: true, pre: latePre,
    run: (p, _a, x) => {
      const lane = coloRow(x.db, x.account, p, x.now, x.pre);
      if (!lane) return { ok: true, ret: { ok: true, view: GC.lockedColoView(x.now) } satisfies CO.ColoRet };
      return done(x, lane, { ok: true });
    },
  },
  colosseumEnter: {
    args: obj({ knight: id, tier: int(1, 5) }, ['tier']), pre: latePre,
    run: withRow((p, a: { knight: string; tier?: number }, x, lane) => {
      const { db } = x;
      const day = A.arenaDay(x.now);
      const tier = a.tier ?? 1;
      const fee = CO.coloFee(p.stats.highestFloor, CO.tierOf(tier));
      const why = GC.colosseumBlock(p, { knight: a.knight, pending: !!pendingOf(db, x.account), fightsToday: countToday(db, x.account, day), fee, tier, tierOpen: lane.colo_tier ?? 1 });
      if (why) return no(why);
      const mine = GA.teamSnap(p, [a.knight, null, null, null, null]);
      const hex = randomBytes(16).toString('hex');
      const seed = 'colo|' + hex;
      const real = people(db, x.account, mine.power, COLOSSEUM.size - 1);
      const bots = CO.coloBots(seed, mine.power, COLOSSEUM.size - 1 - real.length, COLOSSEUM.size, i => `${LADDER_SEED}|colo|${hex}|${i}`);
      p.res.gold -= fee;
      const info = db.prepare("INSERT INTO colosseum_matches (account_id, day, seed, status, fee, started_at, tier) VALUES (?, ?, ?, 'pending', ?, ?, ?)").run(x.account, day, seed, fee, x.now, tier);
      const mid = Number(info.lastInsertRowid);
      const ins = db.prepare('INSERT INTO colosseum_gladiators (match_id, ix, kind, name, power, hash, account_id, rating) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
      ins.run(mid, 0, 'you', lane.name, mine.power, putSnap(db, mine, x.now), x.account, null);
      const others = [...real.map(r => ({ kind: (r.guild ? 'guild' : 'player') as 'guild' | 'player', name: r.name, power: r.snap.power, snap: r.snap, acc: r.account as string | null, rating: null as number | null })),
        ...bots.map(b => ({ kind: 'bot' as const, name: b.name, power: b.snap.power, snap: b.snap, acc: null, rating: b.rating as number | null }))];
      others.forEach((o, i) => ins.run(mid, i + 1, o.kind, o.name, o.power, putSnap(db, o.snap, x.now), o.acc, o.rating));
      const m = db.prepare('SELECT * FROM colosseum_matches WHERE id = ?').get(mid) as ColoMatchRow;
      return done(x, lane, { ok: true, match: matchInit(db, m)! }, `colosseum #${mid} tier=${tier} fee=${fee} players=${real.length} guild=${real.filter(r => r.guild).length} power=${mine.power}`);
    }),
  },
  colosseumFinish: {
    // the claim is required: the too-fast signal cannot be skipped by leaving it out
    args: obj({ id, claim: battleClaim }),
    pre: async (x: PreCtx, a: { id: string }): Promise<FinishPre> => {
      const mid = Number(a.id) || 0;
      const m = x.db.prepare("SELECT * FROM colosseum_matches WHERE id = ? AND account_id = ? AND status = 'pending'").get(mid, x.account) as ColoMatchRow | undefined;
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
      const m = x.db.prepare("SELECT * FROM colosseum_matches WHERE id = ? AND account_id = ? AND status = 'pending'").get(Number(a.id) || 0, x.account) as ColoMatchRow | undefined;
      if (!m || !pre || pre.id !== m.id || !pre.final) return no('ไม่มีศึกในสนามโคลอสเซียมที่รอผลอยู่');
      const server = summarize(pre.final);
      const diffs = compare(a.claim, server);
      if (diffs.length) x.signal('battle_mismatch', { cmd: 'colosseumFinish', match: m.id, diffs, server: { result: server.result, time: server.time } });
      if (x.now - m.started_at < (server.time * 1000) / MAX_SPEED) x.signal('battle_too_fast', { cmd: 'colosseumFinish', match: m.id, ms: x.now - m.started_at, gameSeconds: server.time });
      const result = settle(x.db, p, m, pre.final, x.now, Math.round(pre.ms ?? 0))!;
      const note = `colosseum #${m.id} tier=${m.tier} fee=${m.fee} ${result.end} survived=${result.survived} survivors=${result.survivors}/${result.n} ${server.time}s coin=${result.reward.arenaCoin} gold=${result.reward.gold} items=${JSON.stringify(result.reward.items)} rank=${result.rows[0].rank} score=${result.rows[0].score}`
        + ` injured=${result.injured.length} verify=${Math.round(pre.ms ?? 0)}ms${diffs.length ? ` mismatch: ${diffs.join('; ')}` : ''}`;
      return done(x, lane, { ok: true, result, msg: result.survived ? (result.bossKilled ? 'โค่นบอสแล้ว และคุณรอด!' : 'คุณรอดชีวิต!') : 'อัศวินล้มในสนาม — บาดเจ็บ ไม่ตายถาวร' }, note);
    }),
  },
  colosseumLog: {
    args: none, mayNoop: true, pre: latePre,
    run: withRow((_p, _a, x, lane) => {
      const ms = x.db.prepare("SELECT * FROM colosseum_matches WHERE account_id = ? AND status != 'pending' ORDER BY started_at DESC, id DESC LIMIT ?").all(x.account, COLOSSEUM.logKeep) as ColoMatchRow[];
      const rows: CO.ColoLogRow[] = ms.map(m => ({ id: String(m.id), t: m.started_at, tier: m.tier ?? 1, rank: m.rank ?? 0, score: m.score ?? 0, items: m.items ? (JSON.parse(m.items) as CO.Items) : {}, survived: !!m.survived, bossKilled: !!m.boss_killed, survivors: m.survivors ?? 0, coin: m.coin ?? 0,
        gold: m.gold ?? 0, fee: m.fee, injured: !!m.injured && (JSON.parse(m.injured) as string[]).length > 0, boss: m.boss ?? '', ...(m.status === 'abandoned' ? { abandoned: true } : {}) }));
      return done(x, lane, { ok: true, rows });
    }),
  },
  colosseumReplay: {
    args: obj({ id }), mayNoop: true, pre: latePre,
    run: withRow((_p, a: { id: string }, x, lane) => {
      const m = x.db.prepare('SELECT * FROM colosseum_matches WHERE id = ? AND account_id = ?').get(Number(a.id) || 0, x.account) as ColoMatchRow | undefined;
      if (!m) return no('ไม่พบบันทึกนี้');
      if (m.status !== 'done') return no('ศึกนี้ไม่ได้สู้จริง (หมดเวลา) — ไม่มีภาพย้อนหลัง');
      const match = matchInit(x.db, m, true);
      if (!match) return no('ข้อมูลของบันทึกนี้ไม่อยู่แล้ว');
      return done(x, lane, { ok: true, match });
    }),
  },
};

/**
 * housekeeping (daily backup job, its own process): abandoned fights of players who never came back (the real fight of each is
 * run here, outside any transaction, then settled in one short write transaction that also writes the injuries onto the
 * player's stored profile), old finished fights. `ms` = the time the real fights took, in all.
 */
export function colosseumHousekeeping(db: DB, now: number, keepDays = 35): { abandoned: number; matches: number; injured: number; ms: number } {
  const late = db.prepare("SELECT * FROM colosseum_matches WHERE status = 'pending' AND started_at < ?").all(now - ARENA.pendingMin * 6e4) as ColoMatchRow[];
  let injured = 0, ms = 0;
  for (const m of late) {
    const sim = simulateInline(() => fightOf(db, m));
    ms += sim.ms;
    settleOffline(db, m.account_id, now, 'colosseumAbandon', p => {
      if (!db.prepare("SELECT 1 FROM colosseum_matches WHERE id = ? AND status = 'pending'").get(m.id)) return undefined;
      settle(db, p, m, undefined, now, Math.round(sim.ms), sim.final);
      const hurt = JSON.parse((db.prepare('SELECT injured FROM colosseum_matches WHERE id = ?').get(m.id) as { injured: string }).injured) as string[];
      injured += hurt.length;
      return abandonNote('colosseum', m.id, !!sim.final, hurt, sim.ms, ` tier=${m.tier} fee=${m.fee} housekeeping${p ? '' : ' (no profile)'}`);
    });
  }
  return db.transaction(() => {
    const old = "SELECT id FROM colosseum_matches WHERE status != 'pending' AND started_at < ?";
    db.prepare(`DELETE FROM colosseum_gladiators WHERE match_id IN (${old})`).run(now - keepDays * 864e5);
    const matches = db.prepare("DELETE FROM colosseum_matches WHERE status != 'pending' AND started_at < ?").run(now - keepDays * 864e5).changes;
    return { abandoned: late.length, matches, injured, ms: Math.round(ms) };
  })();
}
