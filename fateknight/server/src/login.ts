/**
 * รางวัลล็อกอินรายวัน online (game/src/game/login.ts has the rules and the reward table): commands `loginHome` and
 * `loginClaim`, no arguments.
 *
 * The server's own table is the truth of how far an account is in its calendar (db.ts migration 20, login_claims: one
 * row per account and game day; the `cycle` column holds the round number, the `n` column the calendar day paid). Before either command reads the profile, `p.login` is overwritten from that table, so
 * an imported or edited save cannot jump ahead and a profile rolled back by support cannot pay a day twice. The
 * table's primary key (account, day) is the "one claim per game day" rule itself: a replay with another idempotency
 * key, a double tap or a clock-edge retry hits it and is refused with nothing written. (The same request key is
 * answered from the stored answer by engine.ts before it gets here.)
 *
 * The day is the arena day (06:00 Thai) of the server's own clock (`x.now`). Guests claim like everyone else:
 * nothing here needs the market's trade gate. What is paid goes into the profile through the game function (the
 * ledger row of the command carries the balances before/after and a note naming the day) and into the 'login_reward'
 * faucet book so the economy's books (econ.ts) still balance.
 */
import type { CmdCtx, CmdDef, Outcome } from './commands.js';
import type { DB } from './db.js';
import { fromFaucet, emptyAssets } from './econ.js';
import { none } from './schema.js';
import { A, LG } from './shared.js';
import type { Profile } from './shared.js';

const no = (msg: string): Outcome => ({ ok: false, ret: { ok: false, msg } satisfies LGRet });
type LGRet = { ok: boolean; msg: string };

/** every claim the account ever made (all rows, whatever the `cycle` column holds) and the latest game day */
export function claimsOf(db: DB, account: string): { total: number; last: number } {
  return db.prepare('SELECT COUNT(*) AS total, COALESCE(MAX(day), 0) AS last FROM login_claims WHERE account_id = ?').get(account) as { total: number; last: number };
}

/**
 * Overwrite the profile's counter with the table's (only touches the profile when they differ). The table is the
 * truth: total claims t = round floor(t / 28), position t mod 28 (a finished round is kept as n = 28 until the next
 * claim). Rows of the first version (cycle column = the arena season) are plain claims here, so their count simply
 * is the player's position and nothing is paid twice or lost.
 */
function sync(p: Profile, db: DB, account: string) {
  const { total, last } = claimsOf(db, account);
  if (!total && !p.login) return;
  const L = LG.LOGIN.days;
  const want = !total ? { cycle: 0, n: 0, last: 0 } : total % L === 0 ? { cycle: total / L - 1, n: L, last } : { cycle: Math.floor(total / L), n: total % L, last };
  const cur = p.login;
  if (!cur || cur.cycle !== want.cycle || cur.n !== want.n || cur.last !== want.last) p.login = want;
}

export const LOGIN_COMMANDS: Record<string, CmdDef> = {
  loginHome: {
    args: none, mayNoop: true,
    run: (p, _a, x: CmdCtx) => {
      sync(p, x.db, x.account);
      return { ok: true, ret: { ok: true, msg: '', view: LG.loginView(p, x.now) } };
    },
  },
  loginClaim: {
    args: none,
    run: (p, _a, x: CmdCtx) => {
      sync(p, x.db, x.account);
      const before = { ...p.res };
      const r = LG.loginClaim(p, x.now);
      if (!r.ok) return no(r.msg);
      // the table row is the one-claim-per-day rule: a second claim of the same game day cannot get past it
      const day = A.arenaDay(x.now);
      const ins = x.db.prepare('INSERT OR IGNORE INTO login_claims (account_id, day, cycle, n, ts) VALUES (?, ?, ?, ?, ?)')
        .run(x.account, day, p.login!.cycle, r.day!, x.now);
      if (ins.changes !== 1) return no('วันนี้รับรางวัลล็อกอินไปแล้ว — มาใหม่ตอน 06:00');
      const a = emptyAssets();
      for (const k of LG.LOGIN_RES_KEYS) { const got = (p.res[k] ?? 0) - (before[k] ?? 0); if (got > 0) a.res[k] = got; } // what really arrived (tickets stop at the arena's ceiling)
      if (r.reward!.rarityStone !== undefined) a.rarityStones[r.reward!.rarityStone] = 1;
      fromFaucet(x.db, 'login_reward', a);
      return { ok: true, ret: r, note: `login round=${p.login!.cycle} day=${r.day} arenaDay=${day}: ${LG.rewardText(r.reward!)}` };
    },
  },
};
