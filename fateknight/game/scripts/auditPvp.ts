/**
 * Balance audit B1(b): the audit teams (scripts/auditTeams.ts) against each other in every PvP mode
 * (docs/BALANCE_AUDIT_TH.md). Both sides are built at the same stage, so only the build differs.
 *
 *   npm run audit-pvp -- [--stage max|leg10|mid30|now] [--modes lane,duel,guild3] [--n 20] [--brawl 400]
 *
 *   lane     the lane arena (core/arena.ts createPvp, 90 s, then HP share)
 *   duel     the iso arena / King's Tournament match (core/isoPvp.ts createIsoPvp, 100 s, then HP share)
 *   guild3   castle siege battle: three squads of the same team per guild (core/field/guildwar.ts, 150 s)
 *   brawl    free-for-all of 4 different audit teams drawn at random (core/field/brawl.ts, 150 s): win share
 *
 * Every ordered pair (A attacks B and B attacks A) is played n times with different seeds. Prints the win-rate
 * matrix (row = the team, both sides pooled), each team's overall rate with its 95% half-width, and the time-out
 * share with who won the time-outs.
 */
import { applySets, pvp, team, MAX, LEG10, MID, NOW, type Stage, type Mode, serveWorker, runPool, isMainThread, ci, type PvpRes } from './auditLib';
import { ALL_TEAMS, teamById } from './auditTeams';
import { createBrawl, brawlPlaces } from '../src/core/field/brawl';
import { fieldTick } from '../src/core/field/field';
import { DT } from '../src/core/battle';
import { Rng, seedState } from '../src/core/rng';
import { writeFileSync } from 'node:fs';

const STAGES: Record<string, Stage> = { max: MAX, leg10: LEG10, mid30: MID, now: NOW };
interface Job { mode: Mode | 'brawl'; a: string; b: string; stage: string; seed: number; four?: string[] }
interface Res extends PvpRes { mode: string; a0: string; b0: string; places?: string[] }

function build(id: string, stage: string, prefix: string) {
  const t = teamById(id);
  return team(t.ids, STAGES[stage], t.plans, prefix, id);
}
function run(j: Job): Res {
  if (j.mode === 'brawl') {
    const teams = j.four!.map((id, i) => build(id, j.stage, `t${i}:`));
    const s = createBrawl(teams, `audit-brawl|${j.seed}`);
    let n = 0;
    while (s.phase !== 'done' && n++ < 160 / DT) fieldTick(s);
    return { mode: 'brawl', a0: '', b0: '', aWin: false, time: s.field.ended === 'time', t: s.time, a: 0, b: 0, places: brawlPlaces(s).map(i => j.four![i]) };
  }
  const r = pvp(j.mode, build(j.a, j.stage, 'a'), build(j.b, j.stage, 'b'), `audit|${j.mode}|${j.a}|${j.b}|${j.seed}`);
  return { ...r, mode: j.mode, a0: j.a, b0: j.b };
}
const arg = (k: string, d: string) => { const i = process.argv.indexOf(`--${k}`); return i >= 0 ? process.argv[i + 1] : d; };
applySets(arg('set', ''), arg('rules', ''));
serveWorker(run);

async function main() {
  const stage = arg('stage', 'max'), N = Number(arg('n', '20')), NB = Number(arg('brawl', '0'));
  const modes = arg('modes', 'lane,duel,guild3').split(',').filter(Boolean) as Mode[];
  const ids = (arg('teams', '') || ALL_TEAMS.map(t => t.id).join(',')).split(',');
  const jobs: Job[] = [];
  for (const mode of modes) {
    const n = mode === 'guild3' ? Math.max(2, Math.round(N / 3)) : N;
    for (const a of ids) for (const b of ids) if (a !== b) for (let seed = 0; seed < n; seed++) jobs.push({ mode, a, b, stage, seed });
  }
  const r = new Rng(seedState(`brawl-draw|${stage}`));
  for (let g = 0; g < NB; g++) {
    const pool = ids.slice(), four: string[] = [];
    for (let k = 0; k < 4; k++) four.push(pool.splice(Math.floor(r.next() * pool.length), 1)[0]);
    jobs.push({ mode: 'brawl', a: '', b: '', stage, seed: g, four });
  }
  const t0 = Date.now();
  const summary: Record<string, unknown> = { stage, n: N };
  const rs = await runPool<Job, Res>(jobs, 4);
  console.log(`# PvP matrix — stage ${stage}, ${rs.length} fights, ${((Date.now() - t0) / 1000).toFixed(0)} s\n`);
  for (const mode of modes) {
    const m = rs.filter(x => x.mode === mode);
    const n = mode === 'guild3' ? Math.max(2, Math.round(N / 3)) : N;
    console.log(`\n## ${mode} (each ordered pair x${n}; cell = row team's win rate over ${2 * n} fights, both sides)\n`);
    console.log(`| team \\ vs | ${ids.join(' | ')} | overall | ±95% | time-outs | row wins its time-outs |`);
    console.log(`|---|${ids.map(() => '---|').join('')}---|---|---|---|`);
    const rows: [string, number][] = [];
    for (const a of ids) {
      const cells = ids.map(b => {
        if (a === b) return '—';
        const f = m.filter(x => (x.a0 === a && x.b0 === b) || (x.a0 === b && x.b0 === a));
        const w = f.filter(x => (x.a0 === a) === x.aWin).length;
        return `${Math.round(100 * w / f.length)}`;
      });
      const mine = m.filter(x => x.a0 === a || x.b0 === a);
      const wins = mine.filter(x => (x.a0 === a) === x.aWin).length;
      const to = mine.filter(x => x.time);
      const toW = to.filter(x => (x.a0 === a) === x.aWin).length;
      const p = wins / mine.length;
      rows.push([a, p]);
      console.log(`| ${a} | ${cells.join(' | ')} | ${Math.round(100 * p)}% | ${ci(p, mine.length)} | ${Math.round(100 * to.length / mine.length)}% | ${to.length ? Math.round(100 * toW / to.length) + '%' : '—'} |`);
    }
    const all = m.length, tos = m.filter(x => x.time);
    // who wins time-outs: the side with more HP share, by construction; report how often the defender (b) took it
    console.log(`\nfights ${all}, time-outs ${tos.length} (${Math.round(100 * tos.length / all)}%), mean fight ${(m.reduce((s, x) => s + x.t, 0) / all).toFixed(1)} s; attacker side wins ${Math.round(100 * m.filter(x => x.aWin).length / all)}%`);
    const full = tos.filter(x => x.a >= 0.95 && x.b >= 0.95), tie = tos.filter(x => x.a === x.b);
    console.log(`time-outs decided by damage dealt (HP shares within the margin): ${m.filter(x => x.by === 'dmg').length}; true ties (HP and damage equal, defender wins): ${m.filter(x => x.by === 'tie').length}`);
    const lose = ids.map(a => [a, ids.filter(b => b !== a && (() => { const f = m.filter(x => (x.a0 === a && x.b0 === b) || (x.a0 === b && x.b0 === a)); return f.filter(x => (x.a0 === a) === x.aWin).length / f.length < 0.5; })()).length] as const);
    console.log(`losing matchups per team: ${lose.map(([a, n]) => `${a} ${n}`).join(', ')}`);
    const winM = ids.map(a => [a, ids.filter(b => b !== a && (() => { const f = m.filter(x => (x.a0 === a && x.b0 === b) || (x.a0 === b && x.b0 === a)); return f.filter(x => (x.a0 === a) === x.aWin).length / f.length > 0.5; })()).length] as const);
    console.log(`winning matchups per team (> 50%): ${winM.map(([a, n]) => `${a} ${n}`).join(', ')}`);
    summary[mode] = { rate: Object.fromEntries(rows), lose: Object.fromEntries(lose), win: Object.fromEntries(winM), timeouts: tos.length / all, attacker: m.filter(x => x.aWin).length / all, ties: m.filter(x => x.by === 'tie').length,
      cells: Object.fromEntries(ids.map(a => [a, Object.fromEntries(ids.filter(b => b !== a).map(b => { const f = m.filter(x => (x.a0 === a && x.b0 === b) || (x.a0 === b && x.b0 === a)); return [b, f.filter(x => (x.a0 === a) === x.aWin).length / f.length]; }))])) };
    console.log(`time-outs with both sides still >=95% HP: ${full.length} (${Math.round(100 * full.length / Math.max(1, tos.length))}% of time-outs); exact HP-share ties (defender wins): ${tie.length}; mean HP share at a time-out: winner ${(100 * tos.reduce((s, x) => s + Math.max(x.a, x.b), 0) / Math.max(1, tos.length)).toFixed(0)}%, loser ${(100 * tos.reduce((s, x) => s + Math.min(x.a, x.b), 0) / Math.max(1, tos.length)).toFixed(0)}%`);
    const und = ids.filter(a => ids.every(b => a === b || (() => { const f = m.filter(x => (x.a0 === a && x.b0 === b) || (x.a0 === b && x.b0 === a)); return f.filter(x => (x.a0 === a) === x.aWin).length / f.length >= 0.5; })()));
    console.log(`teams with no losing matchup (>=50% vs every other): ${und.join(', ') || 'none'}`);
    console.log(`ranking: ${rows.sort((x, y) => y[1] - x[1]).map(([a, p]) => `${a} ${Math.round(100 * p)}%`).join(', ')}`);
  }
  const br = rs.filter(x => x.mode === 'brawl');
  if (br.length) {
    console.log(`\n## brawl: ${br.length} four-team free-for-alls (teams drawn at random), first place share (expected 25%)\n`);
    console.log('| team | games | 1st | ±95% | mean place |\n|---|---|---|---|---|');
    for (const a of ids) {
      const g = br.filter(x => x.places!.includes(a));
      const w = g.filter(x => x.places![0] === a).length;
      const pl = g.reduce((s, x) => s + x.places!.indexOf(a) + 1, 0) / Math.max(1, g.length);
      console.log(`| ${a} | ${g.length} | ${Math.round(100 * w / Math.max(1, g.length))}% | ${ci(w / Math.max(1, g.length), g.length)} | ${pl.toFixed(2)} |`);
    }
    console.log(`time-outs ${Math.round(100 * br.filter(x => x.time).length / br.length)}%`);
  }
  const o = arg('out', '');
  if (o) writeFileSync(o, JSON.stringify(summary));
}
if (isMainThread) void main();
