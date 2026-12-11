/**
 * Balance fix experiments (docs/BALANCE_AUDIT_TH.md "หลังแก้"): one audit team against the others with a named
 * variant of the rules patched in (data or engine knobs), to find out what drives a team's results.
 *
 *   npm run audit-exp -- --team summoner --stage now --variant base,noTaunt --n 20 [--modes lane,duel]
 *
 * Variants patch the live data tables (MINIONS / SKILLS) in every worker before the fights; each variant runs in
 * its own process (the patches are global).
 */
import { applySets, pvp, team, MAX, LEG10, MID, NOW, type Stage, type Mode, serveWorker, runPool, isMainThread, ci } from './auditLib';
import { ALL_TEAMS, teamById } from './auditTeams';
import { MINIONS, SKILLS } from '../src/core/data';

const STAGES: Record<string, Stage> = { max: MAX, leg10: LEG10, mid30: MID, now: NOW };
const arg = (k: string, d: string) => { const i = process.argv.indexOf(`--${k}`); return i >= 0 ? process.argv[i + 1] : d; };

/** every summon effect in the class skills */
const summonEffects = () => Object.values(SKILLS).flatMap(sk => sk.effects.filter(e => e.kind === 'summon') as { kind: 'summon'; hpPct: number; atkPct: number; sec: number }[]);
const VARIANTS: Record<string, () => void> = {
  base: () => {},
  noTaunt: () => { for (const m of Object.values(MINIONS)) delete m.taunt; },
  noGuard: () => { for (const m of Object.values(MINIONS)) delete m.guard; },
  noMinion: () => { for (const sk of Object.values(SKILLS)) sk.effects = sk.effects.filter(e => e.kind !== 'summon'); },
  halfHp: () => { for (const e of summonEffects()) e.hpPct /= 2; },
  halfAtk: () => { for (const e of summonEffects()) e.atkPct /= 2; },
  soft: () => { for (const m of Object.values(MINIONS)) m.tough = Math.min(m.tough ?? 0.7, 0.35); },
  noLegend: () => { for (const sk of Object.values(SKILLS)) sk.effects = sk.effects.filter(e => e.kind !== 'legend'); },
  noBarrier: () => { for (const sk of Object.values(SKILLS)) sk.effects = sk.effects.filter(e => e.kind !== 'barrier'); },
  noDrain: () => { for (const sk of Object.values(SKILLS)) for (const e of sk.effects) if (e.kind === 'damage') delete e.drain; },
  onlyNoMinion: () => { for (const sk of Object.values(SKILLS)) if (sk.effects.some(e => e.kind === 'summon') && !sk.ultimate) sk.when = 'no_minion'; },
};
for (const v of arg('variant', 'base').split('+')) VARIANTS[v]();
applySets(arg('set', ''), arg('rules', ''));

interface Job { mode: Mode; a: string; b: string; stage: string; seed: number }
interface Res { mode: string; a0: string; b0: string; aWin: boolean; time: boolean; t: number }
function run(j: Job): Res {
  const ta = teamById(j.a), tb = teamById(j.b);
  const r = pvp(j.mode, team(ta.ids, STAGES[j.stage], ta.plans, 'a', j.a), team(tb.ids, STAGES[j.stage], tb.plans, 'b', j.b), `audit|${j.mode}|${j.a}|${j.b}|${j.seed}`);
  return { mode: j.mode, a0: j.a, b0: j.b, aWin: r.aWin, time: r.time, t: r.t };
}
serveWorker(run);

async function main() {
  const stage = arg('stage', 'now'), N = Number(arg('n', '20'));
  const modes = arg('modes', 'lane,duel').split(',') as Mode[];
  const focus = arg('team', 'summoner').split(',');
  const ids = ALL_TEAMS.map(t => t.id);
  const jobs: Job[] = [];
  for (const mode of modes) for (const f of focus) for (const o of ids) if (o !== f) for (let seed = 0; seed < N; seed++) {
    jobs.push({ mode, a: f, b: o, stage, seed });
    jobs.push({ mode, a: o, b: f, stage, seed });
  }
  const rs = await runPool<Job, Res>(jobs, 4);
  console.log(`# variant ${arg('variant', 'base')} set ${arg('set', '-')} stage ${stage}, ${rs.length} fights`);
  for (const f of focus) for (const mode of modes) {
    const m = rs.filter(x => x.mode === mode && (x.a0 === f || x.b0 === f));
    const w = m.filter(x => (x.a0 === f) === x.aWin).length;
    const cells = ids.filter(o => o !== f).map(o => {
      const c = m.filter(x => x.a0 === o || x.b0 === o);
      return `${o} ${Math.round(100 * c.filter(x => (x.a0 === f) === x.aWin).length / c.length)}`;
    });
    console.log(`${f} ${mode}: ${Math.round(100 * w / m.length)}% ±${ci(w / m.length, m.length)} (n=${m.length}, time-outs ${Math.round(100 * m.filter(x => x.time).length / m.length)}%) | ${cells.join(', ')}`);
  }
}
if (isMainThread) void main();
