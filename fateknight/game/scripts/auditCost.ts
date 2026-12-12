/**
 * Simulation cost (the server re-runs every fight on one core): mean milliseconds of simulation per fight, single
 * thread, for a fixed set of mixed random teams (scripts/auditCoverage.ts drawTeam) at one stage.
 *
 *   npm run audit-cost -- [--stage max] [--lane 150] [--duel 150] [--brawl 12] [--sides 8] [--reps 3] [--set k=v]
 *
 * Team building is outside the timed part; each set is run `reps` times and the fastest repetition is reported
 * (the least disturbed by other work on the machine). Also printed: simulated seconds per fight and milliseconds per
 * simulated second, which separate "fights last longer" from "each tick costs more".
 */
import { performance } from 'node:perf_hooks';
import { Rng, seedState } from '../src/core/rng';
import { DT, tick } from '../src/core/battle';
import { createPvp, snapOf } from '../src/core/arena';
import { createIsoPvp } from '../src/core/isoPvp';
import { fieldTick } from '../src/core/field/field';
import { createBrawl } from '../src/core/field/brawl';
import { team, applySets, MAX, MID, NOW, type Stage } from './auditLib';
import { SUMMON_POOL } from '../src/core/meta';

const STAGES: Record<string, Stage> = { max: MAX, mid: MID, now: NOW };
const arg = (k: string, d: string) => { const i = process.argv.indexOf(`--${k}`); return i >= 0 ? process.argv[i + 1] : d; };
const st = STAGES[arg('stage', 'max')];
applySets(arg('set', ''));
const draw = (r: Rng) => { const pool = SUMMON_POOL.slice(), ids: string[] = []; for (let k = 0; k < 5; k++) ids.push(pool.splice(Math.floor(r.next() * pool.length), 1)[0]); return ids; };
const r = new Rng(seedState(`cost|${arg('stage', 'max')}`));
const NL = Number(arg('lane', '150')), ND = Number(arg('duel', '150')), NB = Number(arg('brawl', '12')), SIDES = Number(arg('sides', '8')), REPS = Number(arg('reps', '3'));
const pairs = Array.from({ length: Math.max(NL, ND) }, (_, k) => [team(draw(r), st, undefined, 'a', `c${k}a`), team(draw(r), st, undefined, 'b', `c${k}b`)]);
const brawls = Array.from({ length: NB }, (_, k) => Array.from({ length: SIDES }, (_, i) => team(draw(r), st, undefined, `t${i}:`, `b${k}${i}`)));

/** `fn` runs fight k and returns how many ticks it simulated. */
function timeIt(label: string, n: number, fn: (k: number) => number) {
  let best = Infinity, ticks = 0;
  for (let rep = 0; rep < REPS; rep++) {
    const t0 = performance.now();
    ticks = 0;
    for (let k = 0; k < n; k++) ticks += fn(k);
    best = Math.min(best, performance.now() - t0);
  }
  const sec = ticks * DT;
  console.log(`${label}: ${(best / n).toFixed(2)} ms per fight (n=${n}, best of ${REPS}); ${(sec / n).toFixed(1)} s simulated per fight, ${(best / sec).toFixed(3)} ms per simulated second`);
}
timeIt('lane', NL, k => { const s = createPvp(snapOf(pairs[k][0]), snapOf(pairs[k][1]), `cost-l${k}`); let i = 0; while (s.phase !== 'done' && i++ < 100 / DT) tick(s); return i; });
timeIt('duel', ND, k => { const s = createIsoPvp(snapOf(pairs[k][0]), snapOf(pairs[k][1]), `cost-d${k}`); let i = 0; while (s.phase !== 'done' && i++ < 110 / DT) fieldTick(s); return i; });
timeIt(`brawl ${SIDES} sides`, NB, k => { const s = createBrawl(brawls[k], `cost-b${k}`); let i = 0; while (s.phase !== 'done' && i++ < 160 / DT) fieldTick(s); return i; });
