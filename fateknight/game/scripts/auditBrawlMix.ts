/**
 * Balance audit round 2, ข้อ 4: the free-for-all (ศึกชิงจ้าว) and the guild war with MIXED random teams (the field of
 * scripts/auditCoverage.ts), instead of mirror teams (scripts/brawlBalance.ts measures the rim fairness).
 *
 *   npm run audit-brawlmix -- [--stage now|mid|max] [--n 300] [--sides 4,6,8] [--guild 300]
 *
 *   brawl N   N random teams; per team "type" (its most common role, ties to the first in ROLES order; and "has a
 *             front-liner") the share of brawls it won against the fair share 1/N; per class the same (top / bottom)
 *   guild3    three squads of one random team per alliance (auditLib pvp 'guild3'): time-outs, attacker share
 */
import { CLASSES, type Role } from '../src/core/data';
import { Rng, seedState } from '../src/core/rng';
import { createBrawl, brawlPlaces, BRAWL } from '../src/core/field/brawl';
import { fieldTick } from '../src/core/field/field';
import { DT } from '../src/core/battle';
import { applySets, pvp, team, MAX, MID, NOW, LEG10, type Stage, serveWorker, runPool, isMainThread, ci, drawTeam, frontLiner } from './auditLib';

const STAGES: Record<string, Stage> = { max: MAX, leg10: LEG10, mid: MID, now: NOW };
const arg = (k: string, d: string) => { const i = process.argv.indexOf(`--${k}`); return i >= 0 ? process.argv[i + 1] : d; };
applySets(arg('set', ''), arg('rules', ''));
const ROLES: Role[] = ['Tank', 'DPS', 'Support', 'Control', 'Summon', 'Hybrid'];
const typeOf = (ids: string[]) => {
  const n = ROLES.map(r => ids.filter(c => CLASSES[c].role === r).length);
  return ROLES[n.indexOf(Math.max(...n))];
};

interface Job { kind: 'brawl' | 'guild'; sides: number; k: number; stage: string }
interface Res { kind: Job['kind']; sides: number; teams: string[][]; winner: number; time: boolean; t: number }
function run(j: Job): Res {
  const st = STAGES[j.stage];
  const r = new Rng(seedState(`bmix|${j.kind}|${j.stage}|${j.sides}|${j.k}`));
  if (j.kind === 'guild') {
    const a = drawTeam(r), b = drawTeam(r);
    const x = pvp('guild3', team(a, st, undefined, 'a', `gm${j.k}a`), team(b, st, undefined, 'b', `gm${j.k}b`), `bmix|g|${j.k}`);
    return { kind: 'guild', sides: 2, teams: [a, b], winner: x.aWin ? 0 : 1, time: x.time, t: x.t };
  }
  const ids = Array.from({ length: j.sides }, () => drawTeam(r));
  const teams = ids.map((t, i) => team(t, st, undefined, `t${i}:`, `bm${j.k}t${i}`));
  const s = createBrawl(teams, `bmix|${j.sides}|${j.k}`);
  let n = 0;
  while (s.phase !== 'done' && n++ < (BRAWL.limit + 10) / DT) fieldTick(s);
  return { kind: 'brawl', sides: j.sides, teams: ids, winner: brawlPlaces(s)[0], time: s.field.ended === 'time', t: s.time };
}
serveWorker(run);

async function main() {
  const stage = arg('stage', 'max'), N = Number(arg('n', '300')), G = Number(arg('guild', '300'));
  const sides = arg('sides', '4,6,8').split(',').map(Number);
  const jobs: Job[] = [...sides.flatMap(sd => Array.from({ length: N }, (_, k) => ({ kind: 'brawl' as const, sides: sd, k, stage }))),
    ...Array.from({ length: G }, (_, k) => ({ kind: 'guild' as const, sides: 2, k, stage }))];
  const t0 = Date.now();
  const rs = await runPool<Job, Res>(jobs, 2);
  const p = (x: number) => `${Math.round(100 * x)}`;
  console.log(`# Mixed-team brawls and guild wars — stage ${stage}, ${((Date.now() - t0) / 1000).toFixed(0)} s\n`);
  for (const sd of sides) {
    const l = rs.filter(x => x.kind === 'brawl' && x.sides === sd);
    const to = l.filter(x => x.time).length;
    console.log(`## brawl ${sd} sides: ${l.length} brawls, time-outs ${p(to / l.length)}% (±${ci(to / l.length, l.length)}), mean ${(l.reduce((s, x) => s + x.t, 0) / l.length).toFixed(1)} s; fair share ${p(1 / sd)}%\n`);
    console.log(`| team type | teams | wins | win % | ± | vs fair share |\n|---|---|---|---|---|---|`);
    const acc = new Map<string, { w: number; n: number }>();
    const cls = new Map<string, { w: number; n: number }>();
    for (const x of l) x.teams.forEach((t, i) => {
      for (const key of [`most ${typeOf(t)}`, t.some(frontLiner) ? 'has a front-liner' : 'no front-liner']) { const e = acc.get(key) ?? { w: 0, n: 0 }; e.n++; if (i === x.winner) e.w++; acc.set(key, e); }
      for (const c of t) { const e = cls.get(c) ?? { w: 0, n: 0 }; e.n++; if (i === x.winner) e.w++; cls.set(c, e); }
    });
    for (const [k, e] of [...acc].sort((a, b) => b[1].w / b[1].n - a[1].w / a[1].n)) console.log(`| ${k} | ${e.n} | ${e.w} | ${p(e.w / e.n)} | ${ci(e.w / e.n, e.n)} | ×${(e.w / e.n * sd).toFixed(2)} |`);
    const cs = [...cls].filter(([, e]) => e.n >= 10).sort((a, b) => b[1].w / b[1].n - a[1].w / a[1].n);
    console.log(`\nclasses (≥10 appearances, ×fair share): top ${cs.slice(0, 8).map(([c, e]) => `${c} ×${(e.w / e.n * sd).toFixed(1)}`).join(', ')}; bottom ${cs.slice(-8).map(([c, e]) => `${c} ×${(e.w / e.n * sd).toFixed(1)}`).join(', ')}\n`);
  }
  const g = rs.filter(x => x.kind === 'guild');
  if (g.length) {
    const to = g.filter(x => x.time).length, a = g.filter(x => x.winner === 0).length;
    console.log(`## guild war (3 squads a side, mixed teams): ${g.length} wars, time-outs ${p(to / g.length)}% (±${ci(to / g.length, g.length)}), attacker alliance wins ${p(a / g.length)}% (±${ci(a / g.length, g.length)}), mean ${(g.reduce((s, x) => s + x.t, 0) / g.length).toFixed(1)} s`);
  }
}
if (isMainThread) void main();
