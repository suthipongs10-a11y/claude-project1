/**
 * How much CPU does verifying one battle cost? `node scripts/build.mjs bench && node dist/bench.js [n]`
 * Re-runs typical tower fights (floors 1-60, regular and boss) and quest fights with the server's own
 * runToEnd, prints ms per verification (median / p95 / max) and a capacity estimate per core.
 */
import { performance } from 'node:perf_hooks';
import { runToEnd } from '../src/verify.js';
import { questFight, towerFight, veteran } from '../tests/fixtures.js';
import { A } from '../src/shared.js';
import type { BattleState } from '../src/shared.js';

const N = Number(process.argv[2] || 6);
const stats = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const q = (f: number) => s[Math.min(s.length - 1, Math.floor(f * s.length))];
  return { n: s.length, medianMs: +q(0.5).toFixed(2), p95Ms: +q(0.95).toFixed(2), maxMs: +s[s.length - 1].toFixed(2), meanMs: +(s.reduce((a, b) => a + b, 0) / s.length).toFixed(2) };
};
const time = (st: BattleState) => { const t0 = performance.now(); const end = runToEnd(st); return { ms: performance.now() - t0, sec: end.time }; };

// warm up the JIT like a long-running server would be
for (let i = 0; i < 5; i++) time(towerFight(veteran(`warm${i}`, 12), 12));

const groups: Record<string, number[]> = {};
const secs: Record<string, number[]> = {};
const add = (k: string, r: { ms: number; sec: number }) => { (groups[k] ??= []).push(r.ms); (secs[k] ??= []).push(r.sec); };
for (let i = 0; i < N; i++) {
  for (const f of [3, 8, 15, 27, 38, 55]) add('tower regular', time(towerFight(veteran(`b${i}f${f}`, f), f, 'battle')));
  for (const f of [5, 10, 20, 30, 40, 60]) add('tower boss', time(towerFight(veteran(`b${i}x${f}`, f), f, 'boss')));
  for (const f of [8, 20, 35]) add('quest', time(questFight(veteran(`q${i}f${f}`, f), Date.UTC(2026, 11, 10, 3) + i * 43_200_000)));
  // arena: two five-knight teams near the same rating, up to the 90 s limit (src/arena.ts arenaFinish)
  for (const r of [1000, 1300, 1600, 2000, 2400]) add('arena', time(A.createPvp(A.botSnap(`ba${i}r${r}`, r), A.botSnap(`bd${i}r${r}`, r + 40), `bench|${i}|${r}`)));
}
const out: Record<string, unknown> = {};
for (const k of Object.keys(groups)) out[k] = { ...stats(groups[k]), gameSecondsMedian: stats(secs[k]).medianMs };
const all = Object.values(groups).flat();
const mean = all.reduce((a, b) => a + b, 0) / all.length;
console.log(JSON.stringify({ node: process.version, perVerification: out, overall: stats(all), verificationsPerCoreSecond: Math.floor(1000 / mean) }, null, 2));
