/**
 * บัตรศึก (Battle Pass) online (game/src/game/pass.ts has the rules and the reward tables; db.ts migration 21 has the tables).
 *
 * The server's own tables are the truth of an account's pass, exactly as login_claims is for the login calendar:
 *   pass_days     points counted per game day and source (the per-day cap is enforced here, in `notePass`)
 *   pass_claims   claimed levels (primary key = a level of a row is paid once, whatever the profile says)
 *   pass_premium  the premium of a season (written by a granted shop order, cut by a refund)
 * `p.pass` in the profile is OVERWRITTEN from them (`syncPass`) before every pass command and after every command that
 * counted points, so an imported / edited / rolled-back save can neither jump ahead nor pay a level twice.
 *
 * Points are counted by a hook the engine calls after every accepted command (`notePass`, called from engine.ts next to the
 * tower board's hook): it looks only at the command's own return value (game `passEventsOf`), which for a battle comes from
 * the server's re-simulation. No file of the login system is touched: the login claim is recognised by its command name.
 *
 * Commands: passHome (settle p.pass from the tables), passClaim {season, level, lane}, passClaimAll. A claim goes through the
 * game function (which marks what the market could list as account-bound) and into the faucet book 'pass_reward' so the
 * economy's books still balance. Family-pick stones are not part of those books: they are not tradeable and cannot be
 * held, listed, mailed or escrowed (nothing in escrow.ts / market.ts knows them).
 */
import type { CmdDef, Outcome } from './commands.js';
import type { DB } from './db.js';
import { emptyAssets, fromFaucet } from './econ.js';
import { int, none, obj, oneOf } from './schema.js';
import { A, PS } from './shared.js';
import type { Profile } from './shared.js';
import { loadRow, normalise, saveProfile } from './store.js';

type Save = NonNullable<Profile['pass']>;
const no = (msg: string): Outcome => ({ ok: false, ret: { ok: false, msg } });

/** the pass part of an account's profile as the tables say it is at `now` (undefined: nothing at all yet) */
export function passFromTables(db: DB, account: string, now: number): Save | undefined {
  const day = A.arenaDay(now), season = PS.passSeasonOfDay(day);
  const s: Save['s'] = {};
  for (const sn of [season - 1, season]) {
    if (sn < 1) continue;
    const pts = (db.prepare('SELECT COALESCE(SUM(pts), 0) AS n FROM pass_days WHERE account_id = ? AND season = ?').get(account, sn) as { n: number }).n;
    const claims = db.prepare('SELECT level, lane FROM pass_claims WHERE account_id = ? AND season = ? ORDER BY level').all(account, sn) as { level: number; lane: 'f' | 'p' }[];
    const prem = !!db.prepare('SELECT 1 FROM pass_premium WHERE account_id = ? AND season = ? AND revoked_at IS NULL').get(account, sn);
    if (!pts && !claims.length && !prem) continue;
    s[sn] = { pts, f: claims.filter(c => c.lane === 'f').map(c => c.level), p: claims.filter(c => c.lane === 'p').map(c => c.level), ...(prem ? { prem: true } : {}) };
  }
  const today: Save['today'] = {};
  for (const r of db.prepare('SELECT src, n FROM pass_days WHERE account_id = ? AND day = ?').all(account, day) as { src: PS.PassSource; n: number }[]) if (r.n > 0) today[r.src] = r.n;
  if (!Object.keys(s).length && !Object.keys(today).length) return undefined;
  return { day, today, s };
}

/** overwrite the profile's pass part from the tables (touches the profile only when they differ) */
export function syncPass(p: Profile, db: DB, account: string, now: number): void {
  const t = passFromTables(db, account, now);
  if (JSON.stringify(t) === JSON.stringify(p.pass)) return;
  if (t) p.pass = t; else delete p.pass;
}

/** count `n` events of `src` for `account` on the game day of `now`, up to the source's daily cap; returns the points added */
export function addPassEvents(db: DB, account: string, src: PS.PassSource, n: number, now: number): number {
  const day = A.arenaDay(now), season = PS.passSeasonOfDay(day);
  const have = (db.prepare('SELECT n FROM pass_days WHERE account_id = ? AND day = ? AND src = ?').get(account, day, src) as { n: number } | undefined)?.n ?? 0;
  const add = PS.passCounted(src, have, n);
  if (!add) return 0;
  const pts = add * PS.PASS_SOURCES[src].pts;
  db.prepare(`INSERT INTO pass_days (account_id, day, season, src, n, pts) VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT (account_id, day, src) DO UPDATE SET n = n + excluded.n, pts = pts + excluded.pts`).run(account, day, season, src, add, pts);
  return pts;
}

/** the engine's hook (inside the command's transaction, after it was accepted): count what the command's result stands for */
export function notePass(db: DB, account: string, cmd: string, ret: unknown, p: Profile, now: number): void {
  const ev = PS.passEventsOf(cmd, ret);
  if (!ev.length) return;
  let added = 0;
  for (const e of ev) added += addPassEvents(db, account, e.src, e.n, now);
  if (added) syncPass(p, db, account, now);
}

/** put a season's premium on an account (a granted shop order). False when it already has one for that season. */
export function grantPremium(db: DB, account: string, season: number, orderId: number, now: number): boolean {
  return db.prepare('INSERT OR IGNORE INTO pass_premium (account_id, season, order_id, created_at) VALUES (?, ?, ?, ?)').run(account, season, orderId, now).changes === 1;
}
export const premiumRow = (db: DB, account: string, season: number) =>
  db.prepare('SELECT order_id, revoked_at FROM pass_premium WHERE account_id = ? AND season = ?').get(account, season) as { order_id: number; revoked_at: number | null } | undefined;
/** a refund: the premium behind this order ends (claimed rewards stay claimed; unclaimed premium levels can no longer be claimed) */
export const revokePremium = (db: DB, orderId: number, now: number): number =>
  db.prepare('UPDATE pass_premium SET revoked_at = ? WHERE order_id = ? AND revoked_at IS NULL').run(now, orderId).changes;

/** re-settle an account's stored profile from the tables (after a grant or a refund that happened outside a command) */
export function resyncProfile(db: DB, account: string, now: number): void {
  const row = loadRow(db, account);
  if (!row) return;
  const p = JSON.parse(row.data) as Profile;
  normalise(p, now);
  const before = JSON.stringify(p.pass);
  syncPass(p, db, account, now);
  if (JSON.stringify(p.pass) !== before) saveProfile(db, account, row.rev, p, now);
}

// ------------------------------------------------------------------ claims
function record(p: Profile, x: { db: DB; account: string; now: number }, r: PS.PassClaimRet, before: Record<string, number>): Outcome {
  const ins = x.db.prepare('INSERT OR IGNORE INTO pass_claims (account_id, season, level, lane, ts) VALUES (?, ?, ?, ?, ?)');
  for (const c of r.claimed ?? []) {
    // the table row is the "paid once" rule: a level that is already in it cannot get past here
    if (ins.run(x.account, c.season, c.level, c.lane, x.now).changes !== 1) return no('รับด่านนี้ไปแล้ว');
  }
  const a = emptyAssets();
  const res = p.res as unknown as Record<string, number>;
  for (const k of PS.PASS_RES_KEYS) { const got = (res[k] ?? 0) - (before[k] ?? 0); if (got > 0) a.res[k] = got; } // what really arrived (tickets stop at the arena's ceiling)
  const pick: Record<number, number> = {};
  for (const g of r.got ?? []) {
    if (g.rarityStone !== undefined) a.rarityStones[g.rarityStone] = (a.rarityStones[g.rarityStone] ?? 0) + 1;
    if (g.pickStone !== undefined) pick[g.pickStone] = (pick[g.pickStone] ?? 0) + 1;
  }
  fromFaucet(x.db, 'pass_reward', a);
  const list = (r.claimed ?? []).map(c => `s${c.season}:${c.level}${c.lane}`).join(',');
  const picks = Object.entries(pick).map(([k, n]) => ` pickStone${k}x${n}`).join('');
  return { ok: true, ret: r, note: `pass claim ${list}: ${PS.passRewardText(PS.passSum(r.got ?? []))}${picks}` };
}

export const PASS_COMMANDS: Record<string, CmdDef> = {
  /** settle p.pass from the tables (the client calls it when the pass window opens); changes nothing else */
  passHome: {
    args: none, mayNoop: true,
    run: (p, _a, x) => { syncPass(p, x.db, x.account, x.now); return { ok: true, ret: { ok: true, msg: '' } }; },
  },
  passClaim: {
    args: obj({ season: int(1, 10_000), level: int(1, 28), lane: oneOf('f', 'p') }),
    run: (p, a: { season: number; level: number; lane: 'f' | 'p' }, x) => {
      syncPass(p, x.db, x.account, x.now);
      const before = { ...(p.res as unknown as Record<string, number>) };
      const r = PS.passClaim(p, a, x.now);
      return r.ok ? record(p, x, r, before) : no(r.msg);
    },
  },
  passClaimAll: {
    args: none,
    run: (p, _a, x) => {
      syncPass(p, x.db, x.account, x.now);
      const before = { ...(p.res as unknown as Record<string, number>) };
      const r = PS.passClaimAll(p, x.now);
      return r.ok ? record(p, x, r, before) : no(r.msg);
    },
  },
};

