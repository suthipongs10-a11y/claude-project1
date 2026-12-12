/**
 * Balance audit round 3: refit the PvP per-class tuning table (battle.ts PVP_TUNE) on the mixed field of
 * scripts/auditCoverage.ts, inside a hard cap. Each round draws fresh random teams (a new tag), measures every class's
 * win rate at the now (Lv.8), mid (Lv.30) and max (Lv.100) stages in the lane and the duel, and moves each class's two
 * anchors towards 50%:
 *   lo += gain * (0.7 * (50% - now) + 0.3 * (50% - mid)),  hi += gain * (0.8 * (50% - max) + 0.2 * (50% - mid))
 * then clamps them to +-cap. The gain shrinks by `decay` each round (the noise of one round is +-5 points a class).
 *
 *   npm run audit-fit -- [--from current|zero|file.json] [--rounds 6] [--n 3000] [--gain 1.5] [--decay 0.8] [--cap 0.25]
 *                        [--out tune.json] [--stages now,mid,max]
 * Writes the table as JSON (the `--tune` file every audit script reads) after every round.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { CLASSES } from '../src/core/data';
import { Rng, seedState } from '../src/core/rng';
import { PVP_TUNE } from '../src/core/battle';
import { applySets, pvp, team, MAX, MID, NOW, type Stage, type Mode, serveWorker, runPool, isMainThread, drawTeam } from './auditLib';

const STAGES: Record<string, Stage> = { max: MAX, mid: MID, now: NOW };
const arg = (k: string, d: string) => { const i = process.argv.indexOf(`--${k}`); return i >= 0 ? process.argv[i + 1] : d; };
applySets(arg('set', ''), arg('rules', ''));

interface Job { mode: Mode; stage: string; k: number; tag: string; tune: Record<string, [number, number]> }
interface Res { a: string[]; b: string[]; aWin: boolean; time: boolean }
let lastTune = '';
function run(j: Job): Res {
  // every job carries the table of its round (workers keep theirs between jobs)
  const key = JSON.stringify(j.tune);
  if (key !== lastTune) { for (const c of Object.keys(PVP_TUNE)) delete PVP_TUNE[c]; Object.assign(PVP_TUNE, j.tune); lastTune = key; }
  const r = new Rng(seedState(`fit|${j.tag}|${j.stage}|${j.mode}|${j.k}`));
  const a = drawTeam(r), b = drawTeam(r);
  const st = STAGES[j.stage];
  const x = pvp(j.mode, team(a, st, undefined, 'a', `f${j.k}a`), team(b, st, undefined, 'b', `f${j.k}b`), `fit|${j.tag}|${j.mode}|${j.k}`);
  return { a, b, aWin: x.aWin, time: x.time };
}
serveWorker(run);

async function main() {
  const from = arg('from', 'current'), rounds = Number(arg('rounds', '6')), N = Number(arg('n', '3000'));
  let gain = Number(arg('gain', '1.5'));
  const decay = Number(arg('decay', '0.8')), cap = Number(arg('cap', '0.25')), out = arg('out', 'tune.json');
  const stages = arg('stages', 'now,mid,max').split(',');
  const ids = Object.keys(CLASSES);
  const tune: Record<string, [number, number]> = {};
  const src: Record<string, [number, number]> = from === 'current' ? { ...PVP_TUNE } : from === 'zero' ? {} : JSON.parse(readFileSync(from, 'utf8'));
  const clamp = (x: number) => Math.round(100 * Math.max(-cap, Math.min(cap, x))) / 100;
  for (const c of ids) { const t = src[c] ?? [0, 0]; tune[c] = [clamp(t[0]), clamp(t[1])]; }
  for (let round = 0; round < rounds; round++) {
    const tag = `${arg('tag', 'r3fit')}${round}`;
    const jobs: Job[] = stages.flatMap(stage => (['lane', 'duel'] as Mode[]).flatMap(mode => Array.from({ length: N }, (_, k) => ({ mode, stage, k, tag, tune }))));
    const t0 = Date.now();
    const rs = await runPool<Job, Res>(jobs, 16);
    const rate: Record<string, Record<string, number>> = {};
    let off = 0;
    for (const [si, stage] of stages.entries()) {
      const m = rs.slice(si * 2 * N, (si + 1) * 2 * N);
      const acc = new Map<string, { w: number; n: number }>();
      for (const x of m) for (const [side, win] of [[x.a, x.aWin], [x.b, !x.aWin]] as [string[], boolean][]) for (const c of side) { const e = acc.get(c) ?? { w: 0, n: 0 }; e.n++; if (win) e.w++; acc.set(c, e); }
      rate[stage] = Object.fromEntries(ids.map(c => { const e = acc.get(c); return [c, e && e.n ? e.w / e.n : 0.5]; }));
      const outside = ids.filter(c => Math.abs(rate[stage][c] - 0.5) > 0.1).length;
      off += outside;
      console.log(`round ${round} ${stage}: classes outside 40-60 (lane+duel pooled) ${outside}; sd ${(100 * Math.sqrt(ids.reduce((n, c) => n + (rate[stage][c] - 0.5) ** 2, 0) / ids.length)).toFixed(1)} pts; time-outs ${(100 * m.filter(x => x.time).length / m.length).toFixed(1)}%`);
    }
    const d = (st: string, c: string) => (rate[st] ? 0.5 - rate[st][c] : 0);
    for (const c of ids) {
      const mid = rate.mid ? d('mid', c) : 0, wl = rate.mid ? 0.7 : 1, wh = rate.mid ? 0.8 : 1;
      tune[c] = [clamp(tune[c][0] + gain * (wl * d('now', c) + (1 - wl) * mid)), clamp(tune[c][1] + gain * (wh * d('max', c) + (1 - wh) * mid))];
    }
    gain *= decay;
    const atCap = ids.filter(c => Math.abs(tune[c][0]) >= cap - 1e-9 || Math.abs(tune[c][1]) >= cap - 1e-9);
    const over15 = ids.filter(c => Math.max(Math.abs(tune[c][0]), Math.abs(tune[c][1])) > 0.15);
    console.log(`round ${round} done in ${((Date.now() - t0) / 1000).toFixed(0)} s: total off ${off}; at the cap ${atCap.length} (${atCap.join(' ')}); beyond 15% ${over15.length}`);
    writeFileSync(out, JSON.stringify(Object.fromEntries(ids.filter(c => tune[c][0] || tune[c][1]).map(c => [c, tune[c]]))));
    writeFileSync(out.replace(/\.json$/, '') + '.rates.json', JSON.stringify(rate));
  }
}
if (isMainThread) void main();
