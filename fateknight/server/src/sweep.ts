/**
 * กวาดชั้น online (game/src/game/sweep.ts has the rules; docs/HUB_FEATURES_TH.md): command `sweepRun {base}`.
 *
 * The client sends only which cleared block to sweep. Everything else is the server's:
 *  - `pre` (outside the transaction): a copy of the stored profile, normalised as the transaction will, with a
 *    fresh CSPRNG state, plays the whole sweep; every fight is run on the verification worker pool, one job per
 *    fight (other players' verifications interleave). It returns that RNG state and each fight's end state keyed
 *    by a hash of its start state.
 *  - `run` (inside the transaction, on the real row): the same sweep with the same RNG state, through the same
 *    game functions; each fight's end comes from the `pre` results when its start state hashes the same (always,
 *    unless the profile changed in between, which the revision check refuses anyway), else it is run inline.
 * Limits (game/sweep.ts SWEEP: per 06:00-Thai day, cooldown) live in the profile, so the server's own copy
 * enforces them. Rewards, deaths, drops are the ordinary tower code paths; the ledger row carries a note.
 */
import { createHash } from 'node:crypto';
import { performance } from 'node:perf_hooks';
import type { CmdDef, PreCtx } from './commands.js';
import { int, obj } from './schema.js';
import { SW } from './shared.js';
import type { BattleState, Profile } from './shared.js';
import { freshRng, loadRow, normalise } from './store.js';
import { runToEnd } from './verify.js';

interface SweepPre { rng: Profile['rng']; finals: Record<string, BattleState>; ms: number; fights: number }

const keyOf = (s: BattleState) => createHash('sha256').update(JSON.stringify(s)).digest('base64url');

export const SWEEP_COMMANDS: Record<string, CmdDef> = {
  sweepRun: {
    args: obj({ base: int(0, 1_000_000) }),
    pre: async (x: PreCtx, a: { base: number }): Promise<SweepPre | undefined> => {
      const row = loadRow(x.db, x.account);
      if (!row) return undefined;
      const p = JSON.parse(row.data) as Profile;
      normalise(p, x.now);
      const rng = freshRng();
      p.rng = rng;
      const finals: Record<string, BattleState> = {};
      const t0 = performance.now();
      let fights = 0;
      // a refused sweep (limits, not cleared, not green) never reaches a fight: no CPU spent
      await SW.sweepAsync(p, a.base, x.now, async s => {
        const k = keyOf(s);
        const f = await x.verify(s);
        finals[k] = f;
        fights++;
        return structuredClone(f);
      });
      return { rng, finals, ms: performance.now() - t0, fights };
    },
    run: (p, a: { base: number }, x) => {
      const pre = x.pre as SweepPre | undefined;
      if (pre) p.rng = pre.rng; // the CSPRNG state the pre step played with (fresh per command either way)
      let cached = 0, inline = 0;
      const r = SW.sweepSync(p, a.base, x.now, s => {
        const f = pre?.finals[keyOf(s)];
        if (f) { cached++; return f; }
        inline++;
        return runToEnd(s);
      });
      const note = `sweep base=${a.base} fights=${r.fights.length} stop=${r.stop ?? '-'} deaths=${r.reports.reduce((n, x2) => n + x2.fallen.length, 0)}`
        + ` verify=${Math.round(pre?.ms ?? 0)}ms cached=${cached}${inline ? ` inline=${inline}` : ''}`;
      return { ok: r.ok, ret: r, note: r.ok ? note : undefined };
    },
  },
};
