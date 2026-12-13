/**
 * Balance audit, round 2 yardstick (docs/BALANCE_AUDIT_TH.md "รอบ 2"): a MIXED field instead of the 14 mostly
 * single-type audit teams. Every fight draws two fresh random teams of five different classes from all 180 (gear plan
 * by role, scripts/auditLib.ts planFor; slots by auditLib arrange), so fights are independent and a class's row is a
 * plain binomial rate: how often a side that contains this class wins.
 *
 *   npm run audit-coverage -- [--stage now|mid|max] [--n 6000] [--modes lane,duel] [--out file.json] [--set k=v]
 *
 *   n         fights per mode (each fight gives one appearance to each of the 10 classes in it: n / 18 per class)
 *   sensible  rows restricted to fights where BOTH teams have at least one front-liner (a Tank-role or guardian-family
 *             knight: the ones that taunt, battle.ts knightUnit)
 *   out       a JSON summary (per class / family / role rates and counts) for before/after tables
 * Attacker = team A (lane 'p', duel left side); sides are drawn at random so the attacker share measures the mode.
 */
import { writeFileSync } from 'node:fs';
import { CLASSES } from '../src/core/data';
import { SUMMON_POOL } from '../src/core/meta';
import { Rng, seedState } from '../src/core/rng';
import { applySets, pvp, team, MAX, MID, NOW, LEG10, type Stage, type Mode, serveWorker, runPool, isMainThread, ci, drawTeam, frontLiner } from './auditLib';

const STAGES: Record<string, Stage> = { max: MAX, leg10: LEG10, mid: MID, mid30: MID, now: NOW };
const arg = (k: string, d: string) => { const i = process.argv.indexOf(`--${k}`); return i >= 0 ? process.argv[i + 1] : d; };
applySets(arg('set', ''), arg('rules', ''));


interface Job { mode: Mode; stage: string; k: number; tag: string }
interface Res { mode: Mode; a: string[]; b: string[]; aWin: boolean; time: boolean; t: number; by?: string }
function run(j: Job): Res {
  const r = new Rng(seedState(`cov|${j.tag}|${j.stage}|${j.mode}|${j.k}`));
  const a = drawTeam(r), b = drawTeam(r);
  const st = STAGES[j.stage];
  const x = pvp(j.mode, team(a, st, undefined, 'a', `cov${j.k}a`), team(b, st, undefined, 'b', `cov${j.k}b`), `cov|${j.tag}|${j.mode}|${j.k}`);
  return { mode: j.mode, a, b, aWin: x.aWin, time: x.time, t: x.t, by: x.by };
}
serveWorker(run);

type Acc = Map<string, { w: number; n: number }>;
const add = (m: Acc, k: string, win: boolean) => { const e = m.get(k) ?? { w: 0, n: 0 }; e.n++; if (win) e.w++; m.set(k, e); };
const rate = (e?: { w: number; n: number }) => (e && e.n ? e.w / e.n : NaN);
const p = (x: number) => (Number.isNaN(x) ? '—' : `${Math.round(100 * x)}`);

async function main() {
  const stage = arg('stage', 'max'), N = Number(arg('n', '6000')), tag = arg('tag', 'r2');
  const modes = arg('modes', 'lane,duel').split(',') as Mode[];
  const jobs: Job[] = modes.flatMap(mode => Array.from({ length: N }, (_, k) => ({ mode, stage, k, tag })));
  const t0 = Date.now();
  const rs = await runPool<Job, Res>(jobs, 16);
  const secs = (Date.now() - t0) / 1000;
  console.log(`# Mixed-field coverage — stage ${stage}, ${N} fights per mode (${modes.join(', ')}), ${secs.toFixed(0)} s (${(1000 * secs / rs.length).toFixed(1)} ms per fight over the pool)\n`);
  const cls: Record<string, Acc> = {}, fam: Record<string, Acc> = {}, role: Record<string, Acc> = {};
  const keys = [...modes, ...modes.map(m => `${m}:s`)];
  for (const k of keys) { cls[k] = new Map(); fam[k] = new Map(); role[k] = new Map(); }
  const summary: Record<string, unknown> = { stage, n: N, modes };
  for (const mode of modes) {
    const m = rs.filter(x => x.mode === mode);
    const sens = m.filter(x => x.a.some(frontLiner) && x.b.some(frontLiner));
    const to = m.filter(x => x.time).length, att = m.filter(x => x.aWin).length;
    console.log(`${mode}: ${m.length} fights, time-outs ${p(to / m.length)}% (±${ci(to / m.length, m.length)}), attacker wins ${p(att / m.length)}% (±${ci(att / m.length, m.length)}), decided by damage ${m.filter(x => x.by === 'dmg').length}, exact ties ${m.filter(x => x.by === 'tie').length}, mean fight ${(m.reduce((s, x) => s + x.t, 0) / m.length).toFixed(1)} s; sensible fights (both sides have a front-liner) ${sens.length}`);
    summary[mode] = { timeouts: to / m.length, attacker: att / m.length, ties: m.filter(x => x.by === 'tie').length, mean: m.reduce((s, x) => s + x.t, 0) / m.length };
    for (const [k, list] of [[mode, m], [`${mode}:s`, sens]] as [string, Res[]][]) for (const x of list) for (const [side, win] of [[x.a, x.aWin], [x.b, !x.aWin]] as [string[], boolean][]) {
      for (const c of side) add(cls[k], c, win);
      for (const f of new Set(side.map(c => CLASSES[c].family))) add(fam[k], f, win);
      for (const r of new Set(side.map(c => CLASSES[c].role))) add(role[k], r, win);
    }
  }
  const head = keys.map(k => `${k.replace(':s', ' sensible')} | ±`).join(' | ');
  const row = (acc: Record<string, Acc>, id: string) => keys.map(k => { const e = acc[k].get(id); return `${p(rate(e))} | ${e ? ci(rate(e), e.n) : '—'}`; }).join(' | ');
  const both = (acc: Record<string, Acc>, id: string) => { let w = 0, n = 0; for (const md of modes) { const e = acc[md].get(id); if (e) { w += e.w; n += e.n; } } return n ? w / n : NaN; };
  const dump = (acc: Record<string, Acc>) => Object.fromEntries([...acc[modes[0]].keys()].map(id => [id, Object.fromEntries(keys.map(k => [k, acc[k].get(id) ?? { w: 0, n: 0 }]))]));

  console.log(`\n## families (side contains at least one; win %)\n\n| family | ${head} | n (${modes[0]}) |\n|---|${keys.map(() => '---|---|').join('')}---|`);
  for (const f of [...fam[modes[0]].keys()].sort((a, b) => both(fam, b) - both(fam, a))) console.log(`| ${f} | ${row(fam, f)} | ${fam[modes[0]].get(f)!.n} |`);
  console.log(`\n## roles\n\n| role | ${head} | n (${modes[0]}) |\n|---|${keys.map(() => '---|---|').join('')}---|`);
  for (const r of [...role[modes[0]].keys()].sort((a, b) => both(role, b) - both(role, a))) console.log(`| ${r} | ${row(role, r)} | ${role[modes[0]].get(r)!.n} |`);

  const ids = SUMMON_POOL.slice().sort((a, b) => both(cls, b) - both(cls, a));
  const line = (c: string) => `| ${c} | ${CLASSES[c].name} | ${CLASSES[c].family} | ${CLASSES[c].role} | ${CLASSES[c].range} | ${row(cls, c)} | ${p(both(cls, c))} |`;
  const th = `| class | name | family | role | range | ${head} | all |\n|---|---|---|---|---|${keys.map(() => '---|---|').join('')}---|`;
  console.log(`\n## top 15 classes (both modes pooled)\n\n${th}`);
  for (const c of ids.slice(0, 15)) console.log(line(c));
  console.log(`\n## bottom 15 classes\n\n${th}`);
  for (const c of ids.slice(-15)) console.log(line(c));
  const out = (lo: number, hi: number) => ids.filter(c => modes.some(md => { const x = rate(cls[md].get(c)); return x < lo || x > hi; }));
  console.log(`\nclasses outside 40-60% in any mode: ${out(0.4, 0.6).length} (${out(0.4, 0.6).map(c => `${c} ${modes.map(md => p(rate(cls[md].get(c)))).join('/')}`).join(', ')})`);
  const famOut = [...fam[modes[0]].keys()].filter(f => modes.some(md => { const x = rate(fam[md].get(f)); return x < 0.45 || x > 0.55; }));
  console.log(`families outside 45-55% in any mode: ${famOut.length} (${famOut.map(f => `${f} ${modes.map(md => p(rate(fam[md].get(f)))).join('/')}`).join(', ')})`);
  // round 8: the pooled rate with one decimal (a class at 60.4 rounds to 60 in the table)
  const pooled = ids.filter(c => both(cls, c) < 0.4 || both(cls, c) > 0.6);
  console.log(`classes outside 40-60% pooled (both modes): ${pooled.length} (${pooled.map(c => `${c} ${(100 * both(cls, c)).toFixed(1)}`).join(', ')})`);
  console.log(`\n## all classes\n\n${th}`);
  for (const c of ids) console.log(line(c));
  summary.cls = dump(cls); summary.fam = dump(fam); summary.role = dump(role);
  const o = arg('out', '');
  if (o) writeFileSync(o, JSON.stringify(summary));
}
if (isMainThread) void main();
