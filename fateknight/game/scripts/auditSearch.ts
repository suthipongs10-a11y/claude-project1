/**
 * Balance audit B2: search for the strongest team instead of testing one hypothesis (docs/BALANCE_AUDIT_TH.md).
 *
 *   npm run audit-search -- [--stage max|mid30|now] [--k 1500] [--m 12] [--top 30] [--field 100] [--mode duel|lane] [--check lane]
 *
 *  1. sample k random teams of five different classes from all 180 (gear plan by role; a third of the teams put
 *     their melee damage dealers and tanks on the life-steal "bruiser" plan), plus the 14 audit teams
 *  2. each plays m games against random others (sides drawn per game); strengths fitted by Bradley-Terry
 *  3. the top `top` play a full round robin (every ordered pair twice)
 *  4. the 10 best after a refit play a fixed reference field of `field` random teams (every one as attacker and as
 *     defender, two seeds): their win rate against the field, with the 95% half-width
 *  5. dominance check: does any of the top teams beat every other top team and every audit team (>= 50%)?
 * `--check lane` replays step 4 in the lane arena for the same ten teams.
 */
import { CLASSES } from '../src/core/data';
import { SUMMON_POOL } from '../src/core/meta';
import { Rng, seedState } from '../src/core/rng';
import { pvp, team, MAX, LEG10, MID, NOW, planFor, type Stage, type Mode, type Plan, serveWorker, runPool, isMainThread, ci } from './auditLib';
import { ALL_TEAMS } from './auditTeams';

const STAGES: Record<string, Stage> = { max: MAX, leg10: LEG10, mid30: MID, now: NOW };
interface T { id: string; ids: string[]; plans: (Plan | undefined)[] }
interface Job { mode: Mode; stage: string; a: T; b: T; seed: string }
interface Res { aWin: boolean; time: boolean }

function run(j: Job): Res {
  const r = pvp(j.mode, team(j.a.ids, STAGES[j.stage], j.a.plans, 'a', j.a.id), team(j.b.ids, STAGES[j.stage], j.b.plans, 'b', j.b.id), j.seed);
  return { aWin: r.aWin, time: r.time };
}
serveWorker(run);

const arg = (k: string, d: string) => { const i = process.argv.indexOf(`--${k}`); return i >= 0 ? process.argv[i + 1] : d; };

function sample(r: Rng, n: number, tag: string): T[] {
  const out: T[] = [];
  for (let i = 0; i < n; i++) {
    const pool = SUMMON_POOL.slice(), ids: string[] = [];
    for (let k = 0; k < 5; k++) ids.push(pool.splice(Math.floor(r.next() * pool.length), 1)[0]);
    const ls = r.next() < 0.33;
    const plans = ids.map(c => (ls && CLASSES[c].range === 'melee' && CLASSES[c].role !== 'Support' ? 'bruiser' as Plan : planFor(c)));
    out.push({ id: `${tag}${i}${ls ? 'L' : ''}`, ids, plans });
  }
  return out;
}

/** Bradley-Terry strengths (MM algorithm, one virtual draw against the mean as a prior) */
function bt(n: number, games: [number, number, boolean][]): number[] {
  const s = new Array(n).fill(1);
  const w = new Array(n).fill(0.5);
  const opp: [number, number][][] = Array.from({ length: n }, () => []);
  for (const [a, b, aw] of games) { if (aw) w[a]++; else w[b]++; opp[a].push([b, 1]); opp[b].push([a, 1]); }
  for (let it = 0; it < 300; it++) {
    for (let i = 0; i < n; i++) {
      let d = 1 / (s[i] + 1);
      for (const [j] of opp[i]) d += 1 / (s[i] + s[j]);
      s[i] = w[i] / d;
    }
    const g = Math.exp(s.reduce((a, x) => a + Math.log(x), 0) / n);
    for (let i = 0; i < n; i++) s[i] /= g;
  }
  return s;
}

const desc = (t: T) => t.ids.map((c, i) => `${c}${t.plans[i] === 'bruiser' ? '*' : ''}`).join(' ');
const fams = (t: T) => { const m = new Map<string, number>(); for (const c of t.ids) m.set(CLASSES[c].family, (m.get(CLASSES[c].family) ?? 0) + 1); return [...m].sort((a, b) => b[1] - a[1]).map(([f, k]) => `${f}${k > 1 ? '×' + k : ''}`).join('+'); };
const roles = (t: T) => t.ids.map(c => CLASSES[c].role[0]).join('');

async function main() {
  const stage = arg('stage', 'max'), K = Number(arg('k', '1500')), M = Number(arg('m', '12')), TOP = Number(arg('top', '30')), F = Number(arg('field', '100'));
  const mode = arg('mode', 'duel') as Mode, check = arg('check', '');
  const r = new Rng(seedState(`search|${stage}`));
  const audit: T[] = ALL_TEAMS.map(t => ({ id: t.id, ids: t.ids, plans: t.plans ?? t.ids.map(() => undefined) }));
  const teams = [...audit, ...sample(r, K, 's')];
  const t0 = Date.now();
  // 1-2: random games
  const pairs: [number, number][] = [];
  for (let i = 0; i < teams.length; i++) for (let g = 0; g < Math.ceil(M / 2); g++) {
    let j = Math.floor(r.next() * teams.length); if (j === i) j = (j + 1) % teams.length;
    pairs.push(r.next() < 0.5 ? [i, j] : [j, i]);
  }
  const res1 = await runPool<Job, Res>(pairs.map(([a, b], k) => ({ mode, stage, a: teams[a], b: teams[b], seed: `s1|${stage}|${k}` })), 8);
  const games: [number, number, boolean][] = pairs.map(([a, b], k) => [a, b, res1[k].aWin]);
  let s = bt(teams.length, games);
  const top = s.map((x, i) => [x, i] as [number, number]).sort((a, b) => b[0] - a[0]).slice(0, TOP).map(x => x[1]);
  console.error(`phase 1 done ${pairs.length} games ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  // 3: round robin of the top
  const rr: [number, number][] = [];
  for (const a of top) for (const b of top) if (a !== b) { rr.push([a, b]); rr.push([a, b]); }
  const res2 = await runPool<Job, Res>(rr.map(([a, b], k) => ({ mode, stage, a: teams[a], b: teams[b], seed: `s2|${stage}|${k}` })), 8);
  const rrGames: [number, number, boolean][] = rr.map(([a, b], k) => [a, b, res2[k].aWin]);
  // also the top against every audit team (both sides, 2 seeds)
  const av: [number, number][] = [];
  for (const a of top) for (let b = 0; b < audit.length; b++) if (a !== b) { av.push([a, b]); av.push([b, a]); av.push([a, b]); av.push([b, a]); }
  const res2b = await runPool<Job, Res>(av.map(([a, b], k) => ({ mode, stage, a: teams[a], b: teams[b], seed: `s2b|${stage}|${k}` })), 8);
  const avGames: [number, number, boolean][] = av.map(([a, b], k) => [a, b, res2b[k].aWin]);
  s = bt(teams.length, [...games, ...rrGames, ...avGames]);
  const ten = top.slice().sort((a, b) => s[b] - s[a]).slice(0, 10);
  console.error(`phase 2 done ${rr.length + av.length} games ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  // 4: the ten against a fixed field
  const field = sample(new Rng(seedState(`field|${stage}`)), F, 'f');
  const fieldJobs = (md: Mode): Job[] => ten.flatMap(a => field.flatMap((f, k) => [0, 1].flatMap(sd => [
    { mode: md, stage, a: teams[a], b: f, seed: `s4|${md}|${a}|${k}|${sd}` }, { mode: md, stage, a: f, b: teams[a], seed: `s4r|${md}|${a}|${k}|${sd}` }])));
  const fj = fieldJobs(mode);
  const res4 = await runPool<Job, Res>(fj, 8);
  const per = 4 * F;
  // matchup table within top + audit
  const wr = (a: number, b: number) => {
    const g = [...rrGames, ...avGames].filter(([x, y]) => (x === a && y === b) || (x === b && y === a));
    return g.length ? g.filter(([x, , w]) => (x === a) === w).length / g.length : NaN;
  };
  console.log(`# Strongest-team search — stage ${stage}, mode ${mode}: ${teams.length} teams (${audit.length} audit + ${K} random), ${pairs.length} random games, round robin of top ${TOP} (${rr.length} games) + top vs audit (${av.length}), top 10 vs a field of ${F} (${fj.length} games). ${((Date.now() - t0) / 1000).toFixed(0)} s\n`);
  console.log('| # | team (classes; * = life-steal plan) | families | roles | BT strength | vs field (n) | ±95% | RR win (top) | losing matchups (top + audit) | worst matchup |\n|---|---|---|---|---|---|---|---|---|---|');
  const pool = [...new Set([...top, ...audit.map((_, i) => i)])];
  let dominant: string[] = [];
  ten.forEach((a, k) => {
    const mine = res4.slice(k * per, (k + 1) * per);
    const w = mine.filter((x, q) => (q % 2 === 0) === x.aWin).length / per;
    const rrA = rrGames.filter(([x, y]) => x === a || y === a);
    const rrW = rrA.filter(([x, , ww]) => (x === a) === ww).length / Math.max(1, rrA.length);
    const opp = pool.filter(b => b !== a).map(b => [b, wr(a, b)] as [number, number]).filter(([, p]) => !Number.isNaN(p));
    const losing = opp.filter(([, p]) => p < 0.5);
    const worst = opp.sort((x, y) => x[1] - y[1])[0];
    if (!losing.length) dominant.push(teams[a].id);
    console.log(`| ${k + 1} | ${desc(teams[a])} | ${fams(teams[a])} | ${roles(teams[a])} | ${s[a].toFixed(2)} | ${Math.round(100 * w)}% (${per}) | ${ci(w, per)} | ${Math.round(100 * rrW)}% | ${losing.length} of ${opp.length} | ${worst ? `${Math.round(100 * worst[1])}% vs ${worst[0] < audit.length ? teams[worst[0]].id : desc(teams[worst[0]])}` : '—'} |`);
  });
  console.log(`\ndominant (no losing matchup among top ${TOP} + audit teams): ${dominant.join(', ') || 'none'}`);
  const tos = [...res1, ...res2, ...res2b, ...res4].filter(x => x.time).length, all = res1.length + res2.length + res2b.length + res4.length;
  console.log(`time-outs: ${Math.round(100 * tos / all)}% of ${all} games`);
  // audit teams' rank
  const rank = s.map((x, i) => [x, i] as [number, number]).sort((a, b) => b[0] - a[0]).map(x => x[1]);
  console.log(`\naudit teams by BT rank (of ${teams.length}): ${audit.map((t, i) => `${t.id} #${rank.indexOf(i) + 1}`).join(', ')}`);
  const lsTop = top.filter(i => teams[i].id.endsWith('L')).length;
  console.log(`life-steal-plan teams in the top ${TOP}: ${lsTop} (share of the random sample ~33%)`);
  const famCount = new Map<string, number>();
  for (const i of top) for (const c of teams[i].ids) famCount.set(CLASSES[c].family, (famCount.get(CLASSES[c].family) ?? 0) + 1);
  console.log(`families in the top ${TOP} (members): ${[...famCount].sort((a, b) => b[1] - a[1]).map(([f, n]) => `${f} ${n}`).join(', ')}`);
  const clsCount = new Map<string, number>();
  for (const i of top) for (const c of teams[i].ids) clsCount.set(c, (clsCount.get(c) ?? 0) + 1);
  console.log(`classes seen 3+ times in the top ${TOP}: ${[...clsCount].filter(([, n]) => n >= 3).sort((a, b) => b[1] - a[1]).map(([c, n]) => `${c} ${CLASSES[c].name} ×${n}`).join(', ')}`);
  if (check) {
    const cj = fieldJobs(check as Mode);
    const res5 = await runPool<Job, Res>(cj, 8);
    console.log(`\n## the same ten in ${check} vs the same field (n=${per} each)\n`);
    ten.forEach((a, k) => { const mine = res5.slice(k * per, (k + 1) * per); const w = mine.filter((x, q) => (q % 2 === 0) === x.aWin).length / per; console.log(`- #${k + 1} ${desc(teams[a])}: ${Math.round(100 * w)}% ±${ci(w, per)}`); });
  }
}
if (isMainThread) void main();
