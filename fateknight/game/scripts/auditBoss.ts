/**
 * Balance audit B1(a): how deep into the endless tower a maxed knight / team goes (docs/BALANCE_AUDIT_TH.md).
 *
 *   npm run audit-boss -- [--n 4] [--to 600] [--step 20] [--solo]
 *
 * For every audit team (scripts/auditTeams.ts) at the true maximum (MAX) and at the owner's case (LEG10: Legendary
 * knights, full legendary-quality tier VIII set +10), it fights the big boss of every `step`-th floor (stretchOf(F)
 * .bigBoss at floor F, the real createBattle / simulate path, the tower's 150 s limit) with n seeds per floor.
 * With --solo it fights one knight alone instead (the first member of a few teams, no synergy).
 *
 * Reported per team: highest floor won in >= 50% of seeds ("boss tier"), highest floor won in every seed with no
 * knight down ("clean tier"), and at floors 100 / 200 the win rate, mean time to kill and mean HP left.
 */
import { stretchOf } from '../src/game/stretches';
import { bossFight, team, MAX, LEG10, MID, type Stage, serveWorker, runPool, isMainThread, buildKnight, type Plan } from './auditLib';
import { ALL_TEAMS } from './auditTeams';
import { applySynergies } from '../src/core/synergy';

interface Job { team: string; stage: string; floor: number; seed: number; solo?: string; plan?: Plan }
interface Res { team: string; stage: string; floor: number; win: boolean; t: number; hp: number; dead: number }
const STAGES: Record<string, Stage> = { max: MAX, leg10: LEG10, mid30: MID };

function run(j: Job): Res {
  const st = STAGES[j.stage];
  let party;
  if (j.solo) {
    const b = buildKnight(j.solo, st, { plan: j.plan });
    party = [{ knight: b.knight, slot: 0, bonus: b.bonus }];
    applySynergies(party[0].bonus, [j.solo]);
  } else {
    const t = ALL_TEAMS.find(x => x.id === j.team)!;
    party = team(t.ids, st, t.plans, '', j.team);
  }
  const enc = stretchOf(j.floor).bigBoss;
  const r = bossFight(party, enc, j.floor, `boss|${j.team}|${j.floor}|${j.seed}`);
  return { team: j.team, stage: j.stage, floor: j.floor, win: r.win, t: r.t, hp: r.hpLeft, dead: r.dead };
}
serveWorker(run);

const arg = (k: string, d: string) => { const i = process.argv.indexOf(`--${k}`); return i >= 0 ? process.argv[i + 1] : d; };

async function main() {
  const N = Number(arg('n', '4')), TO = Number(arg('to', '600')), STEP = Number(arg('step', '20'));
  const solo = process.argv.includes('--solo');
  const floors: number[] = [];
  for (let f = 10; f <= TO; f += f < 100 ? 10 : STEP) floors.push(f);
  const jobs: Job[] = [];
  const units: { team: string; stage: string; solo?: string; plan?: Plan }[] = [];
  if (solo) {
    for (const [c, plan] of [['K012', 'bruiser'], ['K003', 'bruiser'], ['K043', 'bruiser'], ['K175', 'bruiser'], ['K177', 'dps'], ['K064', 'caster'], ['K031', 'support'], ['K021', 'dps']] as [string, Plan][])
      for (const stage of ['max', 'leg10']) units.push({ team: `solo-${c}-${plan}`, stage, solo: c, plan });
  } else for (const t of ALL_TEAMS) for (const stage of ['max', 'leg10']) units.push({ team: t.id, stage });
  for (const u of units) for (const floor of floors) for (let seed = 0; seed < N; seed++) jobs.push({ ...u, floor, seed });
  const t0 = Date.now();
  const rs = await runPool<Job, Res>(jobs, 4);
  console.log(`# Boss depth — ${rs.length} fights (n=${N} seeds per floor, floors ${floors[0]}..${TO}), ${((Date.now() - t0) / 1000).toFixed(0)} s\n`);
  console.log('| team | stage | boss tier (win >=50%) | clean tier (all win, nobody down) | floor 100: win / time / HP left | floor 200: win / time / HP left | first floor with 0 wins |\n|---|---|---|---|---|---|---|');
  for (const u of units) {
    const mine = rs.filter(r => r.team === u.team && r.stage === u.stage);
    const at = (f: number) => mine.filter(r => r.floor === f);
    let tier = 0, clean = 0, zero = 0, cleanRun = true;
    for (const f of floors) {
      const x = at(f);
      const w = x.filter(r => r.win).length / x.length;
      if (w >= 0.5) tier = f;
      // clean tier: every floor up to here won in every seed with nobody down
      cleanRun = cleanRun && x.every(r => r.win && r.dead === 0);
      if (cleanRun) clean = f;
      if (!zero && w === 0) zero = f;
    }
    const cell = (f: number) => { const x = at(f); if (!x.length) return '—'; const w = x.filter(r => r.win); return `${Math.round(100 * w.length / x.length)}% / ${w.length ? (w.reduce((n, r) => n + r.t, 0) / w.length).toFixed(0) + ' s' : '—'} / ${Math.round(100 * x.reduce((n, r) => n + r.hp, 0) / x.length)}%`; };
    console.log(`| ${u.team} | ${u.stage} | ${tier} | ${clean} | ${cell(100)} | ${cell(200)} | ${zero || `>${TO}`} |`);
  }
  if (process.argv.includes('--json')) console.log(JSON.stringify(rs));
}
if (isMainThread) void main();
