/**
 * Fairness and speed report of the grand melee (core/field/brawl.ts), opt-in, never part of `vitest run`.
 *
 *   npm run brawl-balance -- [--n 500] [--teams 4,6,8] [--from 0]
 *
 * Mirror brawls: every team is the same knights (one bot team per game, power drawn from 900..1800), so any edge one
 * team gets comes from where it stands or how the turn order treats it. For each team count it reports:
 *   winBySlot    share of wins by rim slot (where the team starts), with a chi-square against an even split
 *   winByTeam    share of wins by team index (0 is the player's team: ids, list order)
 *   placeBySlot  mean placing by rim slot (1 = first)
 *   time         mean seconds, and how many ran into the time cap (ranked by HP share then)
 *   ms/tick      mean simulation cost per 60 Hz tick (one worker thread each)
 */
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { cpus } from 'node:os';
import { botSnap, partyOfSnap } from '../src/core/arena';
import { DT } from '../src/core/battle';
import { fieldTick } from '../src/core/field/field';
import { BRAWL, brawlPlaces, createBrawl } from '../src/core/field/brawl';

interface Job { n: number; g: number }
interface Res { n: number; places: number[]; slots: number[]; time: number; capped: boolean; ticks: number; ms: number }

function run(j: Job): Res {
  const snap = botSnap(`fair${j.g}`, 900 + (j.g * 53) % 900);
  const teams = Array.from({ length: j.n }, (_, i) => partyOfSnap(snap, `t${i}:`));
  const s = createBrawl(teams, `fair-${j.n}-${j.g}`);
  const t0 = performance.now();
  let ticks = 0;
  while (s.phase !== 'done' && ticks < (BRAWL.limit + 10) / DT) { fieldTick(s); ticks++; }
  return { n: j.n, places: brawlPlaces(s), slots: s.field.brawl!.slots, time: s.time, capped: s.field.ended === 'time', ticks, ms: performance.now() - t0 };
}

async function runAll(jobs: Job[]): Promise<Res[]> {
  const n = Math.max(1, Math.min(Number(process.env.BAL_WORKERS) || cpus().length, 8));
  const out: Res[] = new Array(jobs.length);
  let next = 0;
  await Promise.all(Array.from({ length: n }, () => new Promise<void>((done, fail) => {
    const w = new Worker(new URL(import.meta.url));
    const feed = () => {
      if (next >= jobs.length) { void w.terminate(); done(); return; }
      const start = next; next = Math.min(jobs.length, next + 2);
      w.postMessage({ start, jobs: jobs.slice(start, next) });
    };
    w.on('message', (m: { start: number; res: Res[] }) => { m.res.forEach((x, i) => (out[m.start + i] = x)); feed(); });
    w.on('error', fail);
    feed();
  })));
  return out;
}
if (!isMainThread) parentPort!.on('message', (m: { start: number; jobs: Job[] }) => parentPort!.postMessage({ start: m.start, res: m.jobs.map(run) }));

const arg = (k: string, d: string) => { const i = process.argv.indexOf(`--${k}`); return i >= 0 ? process.argv[i + 1] : d; };
const f3 = (x: number) => x.toFixed(3);

async function main() {
  const G = Number(arg('n', '500')), from = Number(arg('from', '0'));
  const sizes = arg('teams', '4,6,8').split(',').map(Number);
  for (const n of sizes) {
    const jobs = Array.from({ length: G }, (_, i) => ({ n, g: from + i }));
    const res = await runAll(jobs);
    const win = new Array(n).fill(0), team = new Array(n).fill(0), place = new Array(n).fill(0);
    let time = 0, capped = 0, ticks = 0, ms = 0;
    for (const r of res) {
      win[r.slots[r.places[0]]]++; team[r.places[0]]++;
      r.places.forEach((ti, k) => (place[r.slots[ti]] += k + 1));
      time += r.time; if (r.capped) capped++; ticks += r.ticks; ms += r.ms;
    }
    const e = G / n, chi = (a: number[]) => a.reduce((s, x) => s + (x - e) ** 2 / e, 0);
    console.log(`teams=${n} brawls=${G}`);
    console.log(`  winBySlot   ${win.map(x => f3(x / G)).join(' ')}  chi2=${chi(win).toFixed(1)} (df ${n - 1})`);
    console.log(`  winByTeam   ${team.map(x => f3(x / G)).join(' ')}  chi2=${chi(team).toFixed(1)} (df ${n - 1})`);
    console.log(`  placeBySlot ${place.map(x => (x / G).toFixed(2)).join(' ')}`);
    console.log(`  time ${(time / G).toFixed(1)}s mean, ${capped} of ${G} hit the ${BRAWL.limit}s cap; ms/tick ${(ms / ticks).toFixed(4)}`);
  }
}
if (isMainThread) void main();
