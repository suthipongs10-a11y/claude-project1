/**
 * Balance audit round 2, gear parity (docs/BALANCE_AUDIT_TH.md "รอบ 2" ข้อ 3): every role in its own best set.
 *
 *   npm run audit-gear -- [--stage leg10|max] [--n 300] [--set k=v] [--tune file.json]
 *
 *   matrix 1v1   duel, one knight a side: a random class of role R1 against a random class of role R2, both in their
 *                role's best gear plan at the stage (auditLib planFor: tier VIII, +10, sets) -> R1's win %
 *   matrix 5v5   duel, five different classes of R1 against five of R2 (mono-role teams: the extreme case)
 *   gain 1v1     the same class twice: full gear at the stage against "plain" gear (same tier, quality 1, +0, no sets)
 *                -> the geared copy's win %; and the max HP / attack ratio full / plain
 *   gain team    a mixed random team in which one knight of role R wears plain gear, against a mixed team all in full
 *                gear -> how much that one knight's gear is worth to the team (50% = nothing)
 */
import { CLASSES, type Role } from '../src/core/data';
import { Rng, seedState } from '../src/core/rng';
import { createPvp, snapOf } from '../src/core/arena';
import { applySynergies } from '../src/core/synergy';
import { applySets, pvp, team, buildKnight, MAX, LEG10, type Stage, serveWorker, runPool, isMainThread, ci, drawTeam } from './auditLib';

const STAGES: Record<string, Stage> = { max: MAX, leg10: LEG10 };
const arg = (k: string, d: string) => { const i = process.argv.indexOf(`--${k}`); return i >= 0 ? process.argv[i + 1] : d; };
applySets(arg('set', ''), arg('rules', ''));
const ROLES: Role[] = ['DPS', 'Tank', 'Support', 'Control', 'Summon', 'Hybrid'];
const byRole = (r: Role) => Object.keys(CLASSES).filter(c => CLASSES[c].role === r);
const plainOf = (st: Stage): Stage => ({ ...st, name: st.name + '-plain', gear: { tier: st.gear!.tier, quality: 1, plus: 0, sets: false } });

interface Job { kind: 'm1' | 'm5' | 'g1' | 'gt'; r1: Role; r2: Role; k: number; stage: string }
interface Res { kind: Job['kind']; r1: Role; r2: Role; win: boolean; time: boolean; hp?: number; atk?: number }
function pick(r: Rng, list: string[], n: number) { const p = list.slice(), o: string[] = []; for (let i = 0; i < n && p.length; i++) o.push(p.splice(Math.floor(r.next() * p.length), 1)[0]); return o; }
function run(j: Job): Res {
  const st = STAGES[j.stage], pl = plainOf(st);
  const r = new Rng(seedState(`gear|${j.kind}|${j.stage}|${j.r1}|${j.r2}|${j.k}`));
  const seed = `gear|${j.kind}|${j.r1}|${j.r2}|${j.k}`;
  if (j.kind === 'm1' || j.kind === 'm5') {
    const n = j.kind === 'm1' ? 1 : 5;
    const a = pick(r, byRole(j.r1), n), b = pick(r, byRole(j.r2), n);
    // sides at random (the duel's left side is not quite neutral)
    const flip = r.next() < 0.5;
    const A = team(a, st, undefined, 'a', seed + 'a'), B = team(b, st, undefined, 'b', seed + 'b');
    const x = flip ? pvp('duel', B, A, seed) : pvp('duel', A, B, seed);
    return { kind: j.kind, r1: j.r1, r2: j.r2, win: flip ? !x.aWin : x.aWin, time: x.time };
  }
  if (j.kind === 'g1') {
    const c = pick(r, byRole(j.r1), 1)[0];
    const flip = r.next() < 0.5;
    const A = team([c], st, undefined, 'a', seed + 'a'), B = team([c], pl, undefined, 'b', seed + 'b');
    const x = flip ? pvp('duel', B, A, seed) : pvp('duel', A, B, seed);
    // the stat ratio full / plain as the fight sees it (lane units: after the PvP rules)
    const s = createPvp(snapOf(A), snapOf(B), seed);
    const ua = s.units.find(u => u.side === 'p')!, ub = s.units.find(u => u.side === 'e')!;
    return { kind: 'g1', r1: j.r1, r2: j.r1, win: flip ? !x.aWin : x.aWin, time: x.time, hp: ua.maxHp / ub.maxHp, atk: Math.max(ua.patk, ua.matk) / Math.max(ub.patk, ub.matk) };
  }
  // gt: team A has one knight of role r1 in plain gear
  let a = drawTeam(r);
  const c = pick(r, byRole(j.r1).filter(x => !a.includes(x)), 1)[0];
  a = [c, ...a.slice(1)];
  const b = drawTeam(r);
  const A = team(a, st, undefined, 'a', seed + 'a');
  const plain = buildKnight(c, pl, { uuid: A[0].knight.uuid, seed: seed + 'a' });
  A[0] = { ...A[0], bonus: plain.bonus };
  applySynergies(A[0].bonus!, a); // team() gave the full-gear bonus its synergies; the plain one needs them too
  const B = team(b, st, undefined, 'b', seed + 'b');
  const flip = r.next() < 0.5;
  const x = flip ? pvp('duel', B, A, seed) : pvp('duel', A, B, seed);
  return { kind: 'gt', r1: j.r1, r2: j.r1, win: flip ? x.aWin : !x.aWin, time: x.time }; // win = the FULL team won
}
serveWorker(run);

async function main() {
  const stage = arg('stage', 'leg10'), N = Number(arg('n', '300'));
  const jobs: Job[] = [];
  for (const r1 of ROLES) for (const r2 of ROLES) for (let k = 0; k < N; k++) jobs.push({ kind: 'm1', r1, r2, k, stage });
  for (const r1 of ROLES) for (const r2 of ROLES) for (let k = 0; k < Math.ceil(N / 3); k++) jobs.push({ kind: 'm5', r1, r2, k, stage });
  for (const r1 of ROLES) for (let k = 0; k < N; k++) jobs.push({ kind: 'g1', r1, r2: r1, k, stage });
  for (const r1 of ROLES) for (let k = 0; k < N * 2; k++) jobs.push({ kind: 'gt', r1, r2: r1, k, stage });
  const t0 = Date.now();
  const rs = await runPool<Job, Res>(jobs, 8);
  console.log(`# Gear parity — stage ${stage} (${STAGES[stage].gear!.tier} tier, quality ${STAGES[stage].gear!.quality}, +${STAGES[stage].gear!.plus}), ${((Date.now() - t0) / 1000).toFixed(0)} s\n`);
  const pc = (w: number, n: number) => (n ? `${Math.round(100 * w / n)}` : '—');
  for (const [kind, title, n] of [['m1', '1v1 duel', N], ['m5', '5v5 duel, mono-role teams', Math.ceil(N / 3)]] as const) {
    console.log(`## ${title}: row role's win % against column role (n = ${n} per cell, ±${ci(0.5, n)})\n\n| role | ${ROLES.join(' | ')} | mean |\n|---|${ROLES.map(() => '---|').join('')}---|`);
    for (const r1 of ROLES) {
      let W = 0, Nn = 0;
      const cells = ROLES.map(r2 => { const l = rs.filter(x => x.kind === kind && x.r1 === r1 && x.r2 === r2); const w = l.filter(x => x.win).length; if (r1 !== r2) { W += w; Nn += l.length; } return pc(w, l.length); });
      console.log(`| ${r1} | ${cells.join(' | ')} | ${pc(W, Nn)} |`);
    }
    const all = rs.filter(x => x.kind === kind);
    console.log(`\ntime-outs ${pc(all.filter(x => x.time).length, all.length)}%\n`);
  }
  console.log(`## gain from full gear (${STAGES[stage].gear!.quality === 5 ? 'mythic' : 'legendary'} +${STAGES[stage].gear!.plus}, sets) over plain gear (same tier, quality 1, +0, no set)\n`);
  console.log(`| role | 1v1 full beats plain % | ± | max HP full/plain | attack full/plain | team: full team beats the team with one plain knight % | ± |\n|---|---|---|---|---|---|---|`);
  for (const r1 of ROLES) {
    const g = rs.filter(x => x.kind === 'g1' && x.r1 === r1), t = rs.filter(x => x.kind === 'gt' && x.r1 === r1);
    const mean = (k: 'hp' | 'atk') => (g.reduce((s, x) => s + (x[k] ?? 0), 0) / g.length).toFixed(2);
    const gw = g.filter(x => x.win).length, tw = t.filter(x => x.win).length;
    console.log(`| ${r1} | ${pc(gw, g.length)} | ${ci(gw / g.length, g.length)} | ${mean('hp')} | ${mean('atk')} | ${pc(tw, t.length)} | ${ci(tw / t.length, t.length)} |`);
  }
}
if (isMainThread) void main();
