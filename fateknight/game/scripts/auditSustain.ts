/**
 * Balance audit B4: sustain maths of the life-steal bruiser (docs/BALANCE_AUDIT_TH.md).
 *
 *   npm run audit-sustain -- [--n 20] [--stage max]
 *
 *  1. team fights (iso duel and lane arena): each bruiser team against each archetype team, both sides attacking n
 *     times. For the bruiser side's knights it measures, per second alive: damage coming in (HP lost + barrier
 *     soaked), healing (HP regained: life steal, regen, heals, kill heals), the ratio, how often a bruiser knight
 *     falls, and the share of its time spent under control (stun / stagger / silence / fear)
 *  2. one against one (lane arena, 90 s): a max bruiser (K012 tank, K043 dark) against every one of the 180 classes
 *     at the same stage on its own gear plan: how many can kill it, how many it kills, how many time out
 */
import { createPvp, snapOf } from '../src/core/arena';
import { createIsoPvp } from '../src/core/isoPvp';
import { tick, type BattleState, DT } from '../src/core/battle';
import { fieldTick, type FieldState } from '../src/core/field/field';
import { CLASSES } from '../src/core/data';
import { SUMMON_POOL } from '../src/core/meta';
import { applySynergies } from '../src/core/synergy';
import { team, buildKnight, MAX, LEG10, MID, type Stage, serveWorker, runPool, isMainThread, type Plan } from './auditLib';
import { BRUISERS, ARCHETYPES, ALL_TEAMS } from './auditTeams';

const STAGES: Record<string, Stage> = { max: MAX, leg10: LEG10, mid30: MID };
interface Job { kind: 'team' | 'solo'; mode: 'duel' | 'lane'; a: string; b: string; bruiserIsA: boolean; stage: string; seed: number; soloPlan?: Plan }
interface Res { win: boolean; time: boolean; inc: number; heal: number; alive: number; dead: number; knights: number; cc: number; t: number }

const CC = new Set(['stun', 'stagger', 'silence', 'fear']);
function run(j: Job): Res {
  const st = STAGES[j.stage];
  let A, B;
  if (j.kind === 'team') {
    const ta = ALL_TEAMS.find(x => x.id === j.a)!, tb = ALL_TEAMS.find(x => x.id === j.b)!;
    A = team(ta.ids, st, ta.plans, 'a', ta.id); B = team(tb.ids, st, tb.plans, 'b', tb.id);
  } else {
    const one = (c: string, plan: Plan | undefined, p: string) => { const k = buildKnight(c, st, { plan, uuid: p + c }); const m = { knight: k.knight, slot: 0, bonus: k.bonus }; applySynergies(m.bonus, [c]); return [m]; };
    A = one(j.a, j.soloPlan, 'a'); B = one(j.b, undefined, 'b');
  }
  const [P, Q] = j.bruiserIsA ? [A, B] : [B, A];
  const s: BattleState = j.mode === 'duel' ? createIsoPvp(snapOf(P), snapOf(Q), `sus|${j.a}|${j.b}|${j.seed}|${j.bruiserIsA}`) : createPvp(snapOf(P), snapOf(Q), `sus|${j.a}|${j.b}|${j.seed}|${j.bruiserIsA}`);
  const side = j.bruiserIsA ? 'p' : 'e';
  const mine = s.units.filter(u => u.side === side && !u.minion);
  let inc = 0, heal = 0, alive = 0, cc = 0;
  let n = 0;
  while (s.phase !== 'done' && n++ < 110 / DT) {
    const before = mine.map(u => u.hp);
    const ev = j.mode === 'duel' ? fieldTick(s as FieldState) : tick(s);
    const got = new Map<string, number>();
    for (const e of ev) if (e.t === 'damage') { const x = mine.find(u => u.id === e.unit); if (x) { got.set(x.id, (got.get(x.id) ?? 0) + e.amount); inc += e.amount + e.absorbed; } }
    mine.forEach((u, i) => {
      if (!u.alive && before[i] <= 0) return;
      alive += DT;
      if (u.statuses.some(x => CC.has(x.id))) cc += DT;
      const d = u.hp - before[i] + (got.get(u.id) ?? 0);
      if (d > 0 && u.alive) heal += d;
    });
  }
  const pv = s.pvp!;
  const win = j.bruiserIsA ? s.result === 'win' : s.result === 'loss';
  return { win, time: pv.end === 'time', inc, heal, alive, dead: mine.filter(u => !u.alive).length, knights: mine.length, cc, t: s.time };
}
serveWorker(run);

const arg = (k: string, d: string) => { const i = process.argv.indexOf(`--${k}`); return i >= 0 ? process.argv[i + 1] : d; };

async function main() {
  const N = Number(arg('n', '20')), stage = arg('stage', 'max');
  const jobs: Job[] = [];
  for (const mode of ['duel', 'lane'] as const) for (const br of BRUISERS) for (const ar of ARCHETYPES) for (let seed = 0; seed < N; seed++) for (const side of [true, false])
    jobs.push({ kind: 'team', mode, a: br.id, b: ar.id, bruiserIsA: side, stage, seed });
  const solos: [string, Plan][] = [['K012', 'bruiser'], ['K043', 'bruiser'], ['K175', 'bruiser']];
  for (const [c, plan] of solos) for (const b of SUMMON_POOL) for (const side of [true, false]) for (let seed = 0; seed < 2; seed++)
    jobs.push({ kind: 'solo', mode: 'lane', a: c, b, bruiserIsA: side, stage, seed, soloPlan: plan });
  const t0 = Date.now();
  const rs = await runPool<Job, Res>(jobs, 8);
  console.log(`# Sustain — stage ${stage}, ${rs.length} fights, ${((Date.now() - t0) / 1000).toFixed(0)} s\n`);
  for (const mode of ['duel', 'lane']) {
    console.log(`\n## ${mode}: bruiser team knights, per knight-second alive (n = ${2 * N} fights per cell)\n`);
    console.log('| bruiser team | vs | bruiser wins | in / s | heal / s | heal ÷ in | bruiser knights down per fight | time under control | time-outs |\n|---|---|---|---|---|---|---|---|---|');
    for (const br of BRUISERS) for (const ar of ARCHETYPES) {
      const x = rs.filter((r, i) => jobs[i].kind === 'team' && jobs[i].mode === mode && jobs[i].a === br.id && jobs[i].b === ar.id);
      const inc = x.reduce((s, r) => s + r.inc, 0), heal = x.reduce((s, r) => s + r.heal, 0), alive = x.reduce((s, r) => s + r.alive, 0), cc = x.reduce((s, r) => s + r.cc, 0);
      console.log(`| ${br.id} | ${ar.id} | ${Math.round(100 * x.filter(r => r.win).length / x.length)}% | ${Math.round(inc / alive)} | ${Math.round(heal / alive)} | ${(heal / Math.max(1, inc)).toFixed(2)} | ${(x.reduce((s, r) => s + r.dead, 0) / x.length).toFixed(2)} of 5 | ${Math.round(100 * cc / alive)}% | ${Math.round(100 * x.filter(r => r.time).length / x.length)}% |`);
    }
  }
  console.log('\n## One against one (lane arena, 90 s; each class attacks and defends, 2 seeds: 8 fights per class)\n');
  console.log('| bruiser | classes that beat it (>50%) | classes that ever kill it | it wins | time-outs | the classes that beat it |\n|---|---|---|---|---|---|');
  for (const [c, plan] of solos) {
    const x = rs.map((r, i) => [r, jobs[i]] as const).filter(([, j]) => j.kind === 'solo' && j.a === c);
    const by = new Map<string, Res[]>();
    for (const [r, j] of x) by.set(j.b, [...(by.get(j.b) ?? []), r]);
    const beat = [...by].filter(([, v]) => v.filter(r => !r.win).length / v.length > 0.5).map(([b]) => b);
    const kill = [...by].filter(([, v]) => v.some(r => r.dead > 0)).map(([b]) => b);
    const w = x.filter(([r]) => r.win).length / x.length, to = x.filter(([r]) => r.time).length / x.length;
    console.log(`| ${c} (${plan}) | ${beat.length} of ${by.size} | ${kill.length} | ${Math.round(100 * w)}% | ${Math.round(100 * to)}% | ${beat.map(b => `${b} ${CLASSES[b].name}`).join(', ')} |`);
  }
}
if (isMainThread) void main();
