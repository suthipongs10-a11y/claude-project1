/**
 * รางวัลล็อกอินรายวัน online (game/src/game/login.ts has the rules and the reward table): commands `loginHome` and
 * `loginClaim`, no arguments.
 *
 * The server's own table is the truth of how far an account is in the month (db.ts migration 20, login_claims: one
 * row per account and game day). Before either command reads the profile, `p.login` is overwritten from that table, so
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

/** claims of the cycle holding `now`: how many and the latest game day (the truth `p.login` is set from) */
export function claimsOf(db: DB, account: string, now: number): { n: number; last: number } {
  const cycle = LG.loginCycle(now);
  const r = db.prepare('SELECT COUNT(*) AS n, COALESCE(MAX(day), 0) AS last FROM login_claims WHERE account_id = ? AND cycle = ?').get(account, cycle) as { n: number; last: number };
  // a claim of an earlier cycle on the same game day cannot exist (a day belongs to one cycle); `last` of an older cycle is irrelevant
  return r;
}

/** overwrite the profile's counter with the table's (only touches the profile when they differ) */
function sync(p: Profile, db: DB, account: string, now: number) {
  const { n, last } = claimsOf(db, account, now), cycle = LG.loginCycle(now);
  const cur = p.login;
  if (!n && !cur) return;
  if (!cur || cur.cycle !== cycle || cur.n !== n || cur.last !== last) p.login = { cycle, n, last };
}

export const LOGIN_COMMANDS: Record<string, CmdDef> = {
  loginHome: {
    args: none, mayNoop: true,
    run: (p, _a, x: CmdCtx) => {
      sync(p, x.db, x.account, x.now);
      return { ok: true, ret: { ok: true, msg: '', view: LG.loginView(p, x.now) } };
    },
  },
  loginClaim: {
    args: none,
    run: (p, _a, x: CmdCtx) => {
      sync(p, x.db, x.account, x.now);
      const before = { ...p.res };
      const r = LG.loginClaim(p, x.now);
      if (!r.ok) return no(r.msg);
      // the table row is the one-claim-per-day rule: a second claim of the same game day cannot get past it
      const day = A.arenaDay(x.now);
      const ins = x.db.prepare('INSERT OR IGNORE INTO login_claims (account_id, day, cycle, n, ts) VALUES (?, ?, ?, ?, ?)')
        .run(x.account, day, LG.loginCycle(x.now), r.day!, x.now);
      if (ins.changes !== 1) return no('วันนี้รับรางวัลล็อกอินไปแล้ว — มาใหม่ตอน 06:00');
      const a = emptyAssets();
      for (const k of LG.LOGIN_RES_KEYS) { const got = (p.res[k] ?? 0) - (before[k] ?? 0); if (got > 0) a.res[k] = got; } // what really arrived (tickets stop at the arena's ceiling)
      if (r.reward!.rarityStone !== undefined) a.rarityStones[r.reward!.rarityStone] = 1;
      fromFaucet(x.db, 'login_reward', a);
      return { ok: true, ret: r, note: `login cycle=${LG.loginCycle(x.now)} day=${r.day} arenaDay=${day}: ${LG.rewardText(r.reward!)}` };
    },
  },
};
