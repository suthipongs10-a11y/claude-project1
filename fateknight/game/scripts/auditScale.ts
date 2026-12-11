/**
 * Balance audit B3: how much of a knight's power is gear, level, rarity (docs/BALANCE_AUDIT_TH.md).
 *
 *   npm run audit-scale -- [--n 40]
 *
 *  1. per knight and stage: max HP, armour, resist, attack, crit; "effective HP" (HP x (100 + armour) / 100 against
 *     physical, with resist against magic, the mean of both) and a damage figure (best attack x crit factor x true
 *     damage), and their product, relative to the maximum
 *  2. head to head: the same team (balanced, bruiserMix) built at two stages, iso duel and lane arena, each side
 *     attacking n times
 */
import { knightUnit } from '../src/core/battle';
import { pvp, team, buildKnight, MAX, LEG10, MID, NOW, type Stage, serveWorker, runPool, isMainThread, ci, type Mode, type Plan } from './auditLib';
import { ALL_TEAMS } from './auditTeams';

const S = (o: Partial<Stage> & { name: string }): Stage => ({ ...MAX, ...o });
export const STAGES: Record<string, Stage> = {
  max: MAX,
  'div+0': S({ name: 'div+0', gear: { tier: 8, quality: 5, plus: 0, sets: true } }),
  'leg+10 (r7)': S({ name: 'leg+10 (r7)', gear: { tier: 8, quality: 4, plus: 10, sets: true } }),
  leg10: LEG10,
  'epic+6 nosets (r7)': S({ name: 'epic+6 nosets (r7)', gear: { tier: 8, quality: 3, plus: 6, sets: false } }),
  // a committed active player at the cap: Epic knight, growth B, average rolls, ★2, skills Lv.3, epic tier VIII +6, no full set
  typical: S({ name: 'typical', rarity: 3, growth: 'B', roll: 1.0, awaken: 2, skillLv: 3, gear: { tier: 8, quality: 3, plus: 6, sets: false }, crest: 1, research: 2 }),
  'typical+rare+3': S({ name: 'typical+rare+3', rarity: 3, growth: 'B', roll: 1.0, awaken: 2, skillLv: 3, gear: { tier: 8, quality: 2, plus: 3, sets: false }, crest: 1, research: 2 }),
  'midgear (r7)': S({ name: 'midgear (r7)', gear: { tier: 4, quality: 2, plus: 5, sets: false } }),
  'naked (r7)': S({ name: 'naked (r7)', gear: undefined }),
  'naked r0 C L100': S({ name: 'naked r0 C L100', rarity: 0, growth: 'C', roll: 1.0, awaken: 0, skillLv: 1, gear: undefined, crest: 0, research: 0 }),
  'max gear r0 C': S({ name: 'max gear r0 C', rarity: 0, growth: 'C', roll: 1.0, awaken: 0, skillLv: 1 }),
  mid30: MID,
  now: NOW,
};

interface Job { a: string; b: string; team: string; mode: Mode; seed: number }
interface Res { aWin: boolean; time: boolean }
function run(j: Job): Res {
  const t = ALL_TEAMS.find(x => x.id === j.team)!;
  const r = pvp(j.mode, team(t.ids, STAGES[j.a], t.plans, 'a', 'x'), team(t.ids, STAGES[j.b], t.plans, 'b', 'x'), `scale|${j.a}|${j.b}|${j.team}|${j.mode}|${j.seed}`);
  return { aWin: r.aWin, time: r.time };
}
serveWorker(run);

const arg = (k: string, d: string) => { const i = process.argv.indexOf(`--${k}`); return i >= 0 ? process.argv[i + 1] : d; };

async function main() {
  const N = Number(arg('n', '40'));
  console.log('# Scaling\n\n## Per knight (effective HP x damage, relative to the same knight at max)\n');
  console.log('| knight (plan) | stage | maxHp | armor | resist | best atk | crit | EHP | damage | EHP x dmg vs max |\n|---|---|---|---|---|---|---|---|---|---|');
  for (const [c, plan] of [['K012', 'bruiser'], ['K043', 'bruiser'], ['K177', 'dps'], ['K064', 'caster'], ['K031', 'support']] as [string, Plan][]) {
    const fig = (st: Stage) => {
      const b = buildKnight(c, st, { plan });
      const u = knightUnit({ knight: b.knight, slot: 0, bonus: b.bonus });
      const ehp = u.maxHp * ((100 + u.armor) / 100 + (100 + u.resist) / 100) / 2 + u.barrier;
      const dmg = Math.max(u.patk, u.matk) * (1 + u.crit * (0.5 + u.mod.critDmg)) * (1 + (u.mod.trueDmg ?? 0)) * (1 + (u.mod.skill ?? 0));
      return { u, ehp, dmg };
    };
    const top = fig(MAX);
    for (const [k, st] of Object.entries(STAGES)) {
      const f = fig(st);
      console.log(`| ${c} (${plan}) | ${k} | ${f.u.maxHp} | ${f.u.armor} | ${f.u.resist} | ${Math.max(f.u.patk, f.u.matk)} | ${Math.round(f.u.crit * 100)}% | ${Math.round(f.ehp)} | ${Math.round(f.dmg)} | ${(100 * f.ehp * f.dmg / (top.ehp * top.dmg)).toFixed(1)}% |`);
    }
  }
  const pairs: [string, string][] = [['max', 'div+0'], ['max', 'leg+10 (r7)'], ['max', 'leg10'], ['max', 'epic+6 nosets (r7)'], ['max', 'typical'], ['max', 'typical+rare+3'],
    ['max', 'midgear (r7)'], ['max', 'naked (r7)'], ['max', 'max gear r0 C'], ['naked (r7)', 'max gear r0 C'], ['leg10', 'typical'], ['typical', 'typical+rare+3'], ['max', 'mid30']];
  const jobs: Job[] = [];
  for (const tm of ['balanced', 'bruiserMix']) for (const mode of ['duel', 'lane'] as Mode[]) for (const [a, b] of pairs) for (let s = 0; s < N; s++) {
    jobs.push({ a, b, team: tm, mode, seed: s }); jobs.push({ a: b, b: a, team: tm, mode, seed: s });
  }
  const rs = await runPool<Job, Res>(jobs, 8);
  console.log(`\n## Head to head: same team, two stages (n = ${2 * N} fights per cell, each side attacking ${N})\n`);
  console.log('| team | mode | stronger | weaker | stronger wins | ±95% | time-outs |\n|---|---|---|---|---|---|---|');
  let k = 0;
  for (const tm of ['balanced', 'bruiserMix']) for (const mode of ['duel', 'lane']) for (const [a, b] of pairs) {
    const x = rs.slice(k, k + 2 * N); k += 2 * N;
    const w = x.filter((r, q) => (q % 2 === 0) === r.aWin).length / x.length;
    console.log(`| ${tm} | ${mode} | ${a} | ${b} | ${Math.round(100 * w)}% | ${ci(w, x.length)} | ${Math.round(100 * x.filter(r => r.time).length / x.length)}% |`);
  }
}
if (isMainThread) void main();
