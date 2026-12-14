/**
 * Measurement study (no rule changes): what decides a PvP win - displayed power, level, skill levels, gear, rarity?
 * Opt-in, never part of `vitest run`. Output is markdown tables (docs/POWER_STUDY_TH.md quotes them).
 *
 *   npm run power-study -- [--parts 1,2,3,4] [--modes lane,duel] [--scale 1] [--pool 160] [--workers 4]
 *
 * Fights use the real PvP sims through scripts/auditLib.ts `pvp()`:
 *   lane  "แบบแถว"  core/arena.ts createPvp(snapOf(A), snapOf(B)) + simulate(s, 100)   (5v5 lanes, 90 s, then HP share)
 *   duel  "แบบลาน"  core/isoPvp.ts createIsoPvp(snapOf(A), snapOf(B)) + fieldTick loop (iso field, 100 s, then HP share)
 * "Power" is the number the arena card shows: snapOf(team).power = core/arena.ts snapPower = sum of core/powerCheck.ts
 * unitPower over the five knights at full HP (no PvP rule tuning in it).
 *
 *   part 1  power as a predictor: pools of random legal teams at Lv.20 / 60 / 100, pairs drawn per power-ratio bucket
 *   part 2  mirror team, ONE factor changed on side A (level, skill levels, gear, rarity, awakening, ...)
 *   part 3  exact mirror (side bias) and the same pairing replayed with many seeds (is the result decided?)
 *   part 4  same power, different composition (roles / range)
 *
 * Sides are swapped half of the time in every cell, so the left/right (attacker/defender) bias cancels in the cell
 * and is reported on its own. A time-out is settled by HP share; a true tie goes to the right side (the game's rule).
 */
import { emptyBonus, type PartyMember } from '../src/core/battle';
import { CLASSES } from '../src/core/data';
import { Rng, seedState } from '../src/core/rng';
import { snapOf } from '../src/core/arena';
import { applySynergies } from '../src/core/synergy';
import { hasTree } from '../src/core/skilltree';
import type { Growth } from '../src/core/knight';
import type { Quality } from '../src/core/items';
import { buildKnight, arrange, drawTeam, pvp, serveWorker, runPool, isMainThread, MID, type Mode, type Stage } from './auditLib';

// ------------------------------------------------------------------ knight / team specs (plain JSON, sent to workers)
interface KSpec {
  c: string;
  st: Stage;
  /** skill level of the active skill / the ultimate and the branch picks (fixed per knight, so a level change moves nothing else) */
  skS: number; skU: number;
  pk: ('A' | 'B')[];
}
type Team = KSpec[];

function build(t: Team, prefix: string): PartyMember[] {
  const ids = t.map(k => k.c), slots = arrange(ids);
  const party = t.map((k, i) => {
    const { knight, bonus } = buildKnight(k.c, { ...k.st, skillLv: 1 }, { uuid: `${prefix}${i}${k.c}`, seed: 'ps' });
    if (hasTree(k.c) && (k.skS > 1 || k.skU > 1)) {
      const tr = (lv: number, o: number) => ({ lv, ...(lv >= 3 ? { b3: k.pk[o] } : {}), ...(lv >= 5 ? { b5: k.pk[o + 1] } : {}) });
      knight.sk = { s: tr(k.skS, 0), u: tr(k.skU, 2) };
    }
    return { knight, slot: slots[i], bonus } as PartyMember;
  });
  for (const m of party) applySynergies(m.bonus ?? emptyBonus(), ids);
  return party;
}
const powerOf = (t: Team) => snapOf(build(t, 'p')).power;

// ------------------------------------------------------------------ jobs
interface Job { mode: Mode; A: Team; B: Team; seed: string; swap: boolean }
interface Res { aWin: boolean; tie: boolean; time: boolean; left: boolean; t: number }
function run(j: Job): Res {
  // swap = A plays on the right (defender side)
  const L = build(j.swap ? j.B : j.A, 'l'), R = build(j.swap ? j.A : j.B, 'r');
  const r = pvp(j.mode, L, R, j.seed);
  const leftWins = r.aWin;
  return { aWin: j.swap ? !leftWins : leftWins, tie: r.by === 'tie', time: r.time, left: leftWins, t: r.t };
}
const argv = process.argv.slice(2);
const arg = (k: string, d: string) => { const i = argv.indexOf(`--${k}`); return i >= 0 ? argv[i + 1] : d; };
if (arg('workers', '')) process.env.AUDIT_WORKERS = arg('workers', '');
serveWorker(run);

// ------------------------------------------------------------------ random legal teams (what players have at a stage)
interface Prof { lv: [number, number]; rar: [number, number]; aw: [number, number]; sk: [number, number]; tier: [number, number]; q: [number, number]; plus: [number, number]; sets: number; naked: number; crest: [number, number]; res: [number, number] }
const PROF: Record<number, Prof> = {
  20: { lv: [14, 26], rar: [0, 3], aw: [0, 1], sk: [1, 2], tier: [1, 3], q: [0, 2], plus: [0, 4], sets: 0, naked: 0.12, crest: [0, 0], res: [0, 1] },
  60: { lv: [45, 72], rar: [1, 5], aw: [0, 3], sk: [1, 4], tier: [3, 6], q: [1, 3], plus: [1, 8], sets: 0.4, naked: 0.05, crest: [0, 1], res: [0, 2] },
  100: { lv: [85, 100], rar: [2, 7], aw: [2, 5], sk: [2, 5], tier: [5, 8], q: [2, 5], plus: [3, 10], sets: 0.6, naked: 0.02, crest: [1, 2], res: [1, 3] },
};
const GROWTHS: Growth[] = ['D', 'C', 'B', 'A', 'S'];
const lerp = (r: [number, number], u: number) => r[0] + (r[1] - r[0]) * Math.max(0, Math.min(1, u));

/** a team's overall quality u in [0,1] sets how far into each range its knights are; each knight jitters around it */
function randomTeam(r: Rng, level: number, ids?: string[]): Team {
  const p = PROF[level], u = r.next();
  const cs = ids ?? drawTeam(r);
  return cs.map(c => {
    const j = () => u + (r.next() - 0.5) * 0.5;
    const rd = (range: [number, number]) => Math.round(lerp(range, j()));
    const skS = Math.max(1, rd(p.sk)), skU = Math.max(1, rd(p.sk));
    const naked = r.next() < p.naked;
    const st: Stage = {
      name: `r${level}`, level: rd(p.lv), rarity: rd(p.rar), growth: GROWTHS[Math.max(0, Math.min(4, Math.round(j() * 4 - 0.5 + (r.next() - 0.5))))],
      roll: 0.92 + 0.16 * Math.max(0, Math.min(1, j())), awaken: rd(p.aw), skillLv: 1,
      gear: naked ? undefined : { tier: rd(p.tier), quality: Math.max(0, Math.min(5, rd(p.q))) as Quality, plus: rd(p.plus), sets: r.next() < p.sets },
      fate: r.next() < 0.9, crest: rd(p.crest), research: rd(p.res),
    };
    return { c, st, skS, skU, pk: [r.next() < 0.5 ? 'A' : 'B', r.next() < 0.5 ? 'A' : 'B', r.next() < 0.5 ? 'A' : 'B', r.next() < 0.5 ? 'A' : 'B'] };
  });
}

/** a uniform team: every knight at exactly `st` with skill level `sk` (the mirror-study base) */
function uniformTeam(ids: string[], st: Stage, sk: number, seed: string): Team {
  const r = new Rng(seedState(`pk|${seed}`));
  return ids.map(c => ({ c, st, skS: sk, skU: sk, pk: [0, 1, 2, 3].map(() => (r.next() < 0.5 ? 'A' : 'B')) as ('A' | 'B')[] }));
}

// ------------------------------------------------------------------ statistics
const pct1 = (x: number) => (100 * x).toFixed(1);
/** 95% half-width in points */
const pm = (p: number, n: number) => (196 * Math.sqrt(Math.max(1e-9, p * (1 - p)) / Math.max(1, n))).toFixed(1);
const cell = (w: number, n: number) => `${pct1(w / n)} (±${pm(w / n, n)})`;
const BUCKETS: [number, number][] = [[1, 1.02], [1.02, 1.05], [1.05, 1.1], [1.1, 1.2], [1.2, 1.35], [1.35, 1.5], [1.5, 2], [2, 1e9]];
const bname = (b: [number, number]) => (b[1] > 1e8 ? '>2' : `${b[0].toFixed(2)}-${b[1].toFixed(2)}`);

async function fight(jobs: Job[]): Promise<Res[]> { return runPool<Job, Res>(jobs, 8); }

// ------------------------------------------------------------------ part 1: power as a predictor
interface Pair { a: Team; b: Team; pa: number; pb: number; stage: number }
interface Samp { stage: number; ratio: number; strongWin: boolean; tie: boolean; strongLeft: boolean }

async function part1(modes: Mode[], scale: number, poolN: number) {
  console.log('\n## Part 1 - power as a predictor (random legal teams)\n');
  const pools: Record<number, { t: Team; p: number }[]> = {};
  for (const lv of [20, 60, 100]) {
    const r = new Rng(seedState(`ps-pool-${lv}`));
    pools[lv] = Array.from({ length: poolN }, () => { const t = randomTeam(r, lv); return { t, p: powerOf(t) }; });
    const ps = pools[lv].map(x => x.p).sort((a, b) => a - b);
    console.log(`Lv.${lv} pool: ${poolN} teams, power ${ps[0]} / median ${ps[Math.floor(ps.length / 2)]} / ${ps[ps.length - 1]} (max÷min ${(ps[ps.length - 1] / ps[0]).toFixed(1)})`);
  }
  const rr = new Rng(seedState('ps-pairs'));
  const draw = (lv: number, lo: number, hi: number): Pair | undefined => {
    const P = pools[lv];
    for (let n = 0; n < 4000; n++) {
      const i = Math.floor(rr.next() * P.length), k = Math.floor(rr.next() * P.length);
      if (i === k) continue;
      const [s, w] = P[i].p >= P[k].p ? [P[i], P[k]] : [P[k], P[i]];
      const ratio = s.p / Math.max(1, w.p);
      if (ratio >= lo && ratio < hi) return { a: s.t, b: w.t, pa: s.p, pb: w.p, stage: lv };
    }
    return undefined;
  };
  for (const mode of modes) {
    const jobs: Job[] = [], meta: Pair[] = [], strat: boolean[] = [];
    // stratified: per stage and bucket; more fights in the buckets near 50%
    for (const lv of [20, 60, 100]) for (const b of BUCKETS) {
      const n = Math.round((b[0] < 1.1 ? 200 : 110) * scale);
      for (let i = 0; i < n; i++) {
        const pr = draw(lv, b[0], b[1]);
        if (!pr) break;
        meta.push(pr); strat.push(true);
        jobs.push({ mode, A: pr.a, B: pr.b, seed: `ps1|${mode}|${lv}|${bname(b)}|${i}`, swap: i % 2 === 1 });
      }
    }
    // natural: any two teams of the stage, for the overall accuracy
    for (const lv of [20, 60, 100]) for (let i = 0; i < Math.round(400 * scale); i++) {
      const P = pools[lv], x = Math.floor(rr.next() * P.length);
      let y = Math.floor(rr.next() * P.length); if (y === x) y = (y + 1) % P.length;
      const [s, w] = P[x].p >= P[y].p ? [P[x], P[y]] : [P[y], P[x]];
      meta.push({ a: s.t, b: w.t, pa: s.p, pb: w.p, stage: lv }); strat.push(false);
      jobs.push({ mode, A: s.t, B: w.t, seed: `ps1n|${mode}|${lv}|${i}`, swap: i % 2 === 1 });
    }
    const t0 = Date.now();
    const rs = await fight(jobs);
    const S: Samp[] = rs.map((r, i) => ({ stage: meta[i].stage, ratio: meta[i].pa / Math.max(1, meta[i].pb), strongWin: r.aWin, tie: r.tie, strongLeft: !jobs[i].swap }));
    const ST = S.filter((_, i) => strat[i]), NA = S.filter((_, i) => !strat[i]);
    console.log(`\n### ${mode} - ${rs.length} fights, ${((Date.now() - t0) / 1000).toFixed(0)} s\n`);
    console.log('Win rate of the higher-power team by power ratio (stronger power / weaker power). Stratified pairs, sides swapped half the time.\n');
    console.log('| ratio | n | stronger wins % (±95%) | Lv.20 | Lv.60 | Lv.100 |\n|---|---|---|---|---|---|');
    for (const b of BUCKETS) {
      const x = ST.filter(s => s.ratio >= b[0] && s.ratio < b[1]);
      const per = [20, 60, 100].map(lv => { const y = x.filter(s => s.stage === lv); return y.length ? `${pct1(y.filter(s => s.strongWin).length / y.length)} (n=${y.length})` : '-'; });
      console.log(`| ${bname(b)} | ${x.length} | ${cell(x.filter(s => s.strongWin).length, x.length)} | ${per.join(' | ')} |`);
    }
    // thresholds from a finer curve over ALL fights of the mode (stratified + natural)
    const all = S.slice().sort((a, b) => a.ratio - b.ratio);
    const first = (target: number) => {
      // smallest ratio r0 such that every fight at ratio >= r0 (in windows of 30 fights) has a win share >= target
      for (let i = 0; i + 30 <= all.length; i += 5) {
        let ok = true;
        for (let j = i; j + 30 <= all.length && ok; j += 5) if (all.slice(j, j + 30).filter(s => s.strongWin).length / 30 < target) ok = false;
        if (ok) return all[i].ratio;
      }
      return NaN;
    };
    const top = all.filter(s => s.ratio >= 1.5);
    console.log(`\nRatio from which the stronger team wins at least 75% / 90% / 99% (sliding windows of 30 fights, all higher windows must also reach it): ${[0.75, 0.9, 0.99].map(t => { const v = first(t); return Number.isNaN(v) ? 'not reached' : v.toFixed(2); }).join(' / ')}`);
    const loss = all.filter(s => !s.strongWin);
    const maxLoss = loss.length ? loss[loss.length - 1].ratio : 1;
    console.log(`Highest ratio at which the weaker team still won: ${maxLoss.toFixed(2)} (of ${all.length} fights, ${loss.length} won by the weaker side; ratio>=1.5: ${top.length} fights, ${top.filter(s => !s.strongWin).length} weaker wins; ratio>=2: ${all.filter(s => s.ratio >= 2).length} fights, ${all.filter(s => s.ratio >= 2 && !s.strongWin).length} weaker wins)`);
    console.log(`Overall accuracy of "higher power wins" over natural random pairs: ${cell(NA.filter(s => s.strongWin).length, NA.length)} (n=${NA.length}); per stage ${[20, 60, 100].map(lv => { const y = NA.filter(s => s.stage === lv); return `Lv.${lv} ${pct1(y.filter(s => s.strongWin).length / y.length)}`; }).join(', ')}; natural median ratio ${NA.map(s => s.ratio).sort((a, b) => a - b)[Math.floor(NA.length / 2)].toFixed(2)}`);
    const sl = S.filter(s => s.strongLeft), sr = S.filter(s => !s.strongLeft);
    console.log(`Side check: stronger team on the left wins ${cell(sl.filter(s => s.strongWin).length, sl.length)}, on the right ${cell(sr.filter(s => s.strongWin).length, sr.length)} (the left side is the attacker); ties given to the right: ${S.filter(s => s.tie).length}`);
  }
}

// ------------------------------------------------------------------ part 2: mirror, one factor changed
const BASES: { lv: number; st: Stage; sk: number }[] = [
  { lv: 40, sk: 2, st: { ...MID, name: 'b40', level: 40, rarity: 3, growth: 'B', roll: 1.0, awaken: 2, gear: { tier: 4, quality: 3, plus: 5, sets: false }, fate: true, crest: 1, research: 2 } },
  { lv: 80, sk: 3, st: { ...MID, name: 'b80', level: 80, rarity: 4, growth: 'A', roll: 1.0, awaken: 4, gear: { tier: 7, quality: 4, plus: 7, sets: true }, fate: true, crest: 2, research: 3 } },
];
type Mut = (t: Team) => Team;
const all = (f: (k: KSpec) => KSpec): Mut => t => t.map(f);
const withSt = (f: (s: Stage, k: KSpec) => Partial<Stage>): Mut => all(k => ({ ...k, st: { ...k.st, ...f(k.st, k) } }));
const gearOf = (s: Stage) => s.gear ?? { tier: 1, quality: 1 as Quality, plus: 0, sets: false };
interface Fac { group: string; name: string; mut: (b: { lv: number; st: Stage; sk: number }) => Mut | undefined }
const FACTORS: Fac[] = [
  ...[1, 3, 5, 10, 20].map((d): Fac => ({ group: 'level', name: `+${d} levels (all 5)`, mut: b => (b.lv + d > 100 ? undefined : withSt(s => ({ level: s.level + d }))) })),
  { group: 'skill', name: '+1 level on all skills (skill + ultimate)', mut: () => all(k => ({ ...k, skS: Math.min(5, k.skS + 1), skU: Math.min(5, k.skU + 1) })) },
  { group: 'skill', name: '+2 levels on all skills', mut: () => all(k => ({ ...k, skS: Math.min(5, k.skS + 2), skU: Math.min(5, k.skU + 2) })) },
  { group: 'skill', name: 'max (Lv.5) on all skills', mut: () => all(k => ({ ...k, skS: 5, skU: 5 })) },
  { group: 'skill', name: 'max (Lv.5) on the active skill only', mut: () => all(k => ({ ...k, skS: 5 })) },
  { group: 'skill', name: 'max (Lv.5) on the ultimate only', mut: () => all(k => ({ ...k, skU: 5 })) },
  { group: 'skill', name: 'Lv.1 on all skills (vs base)', mut: () => all(k => ({ ...k, skS: 1, skU: 1 })) },
  ...[3, 6, 9].map((n): Fac => ({ group: 'gear', name: `refine +${n} on all pieces (base +0)`, mut: () => withSt(s => ({ gear: { ...gearOf(s), plus: n } })) })),
  { group: 'gear', name: 'refine +1 step on all pieces (from base)', mut: () => withSt(s => ({ gear: { ...gearOf(s), plus: Math.min(10, gearOf(s).plus + 1) } })) },
  { group: 'gear', name: 'refine +3 steps on all pieces (from base)', mut: () => withSt(s => ({ gear: { ...gearOf(s), plus: Math.min(10, gearOf(s).plus + 3) } })) },
  { group: 'gear', name: 'refine max +10 on all pieces (from base)', mut: () => withSt(s => ({ gear: { ...gearOf(s), plus: 10 } })) },
  { group: 'gear', name: 'quality +1 tier on all pieces', mut: () => withSt(s => ({ gear: { ...gearOf(s), quality: Math.min(5, gearOf(s).quality + 1) as Quality } })) },
  { group: 'gear', name: 'item tier +1 on all pieces', mut: () => withSt(s => ({ gear: { ...gearOf(s), tier: gearOf(s).tier + 1 } })) },
  { group: 'gear', name: 'set bonuses ON vs OFF (4-piece sets)', mut: () => withSt(s => ({ gear: { ...gearOf(s), sets: true } })) },
  { group: 'gear', name: 'FULL gear vs NO gear (A has gear, B naked)', mut: () => t => t.map(k => ({ ...k, st: { ...k.st, gear: gearOf(k.st) } })) },
  { group: 'rarity', name: 'rarity +1 tier on all five', mut: () => withSt(s => ({ rarity: Math.min(7, s.rarity + 1) })) },
  { group: 'rarity', name: 'rarity +2 tiers on all five', mut: () => withSt(s => ({ rarity: Math.min(7, s.rarity + 2) })) },
  { group: 'rarity', name: 'rarity +1 tier on ONE knight', mut: () => t => t.map((k, i) => (i === 0 ? { ...k, st: { ...k.st, rarity: Math.min(7, k.st.rarity + 1) } } : k)) },
  { group: 'other', name: 'awakening +1 star on all five', mut: () => withSt(s => ({ awaken: Math.min(5, s.awaken + 1) })) },
  { group: 'other', name: 'awakening +2 stars on all five', mut: () => withSt(s => ({ awaken: Math.min(5, s.awaken + 2) })) },
  { group: 'other', name: 'awakening 5 stars vs 0 stars', mut: () => withSt(() => ({ awaken: 5 })) },
  { group: 'other', name: 'growth grade +1 (e.g. B to A)', mut: () => withSt(s => ({ growth: GROWTHS[Math.min(4, GROWTHS.indexOf(s.growth) + 1)] })) },
  { group: 'other', name: 'stat rolls 1.00 to 1.10', mut: () => withSt(() => ({ roll: 1.1 })) },
  { group: 'other', name: 'Fate points spent vs none', mut: () => withSt(() => ({ fate: true })) },
  { group: 'other', name: 'research 0 to 3', mut: () => withSt(() => ({ research: 3 })) },
  { group: 'other', name: 'crest 0 to 2', mut: () => withSt(() => ({ crest: 2 })) },
];
/** factors whose base side B is NOT the plain base (the comparison is against a stripped team) */
const BASE_FIX: Record<string, Mut> = {
  'set bonuses ON vs OFF (4-piece sets)': withSt(s => ({ gear: { ...gearOf(s), sets: false } })),
  'FULL gear vs NO gear (A has gear, B naked)': withSt(() => ({ gear: undefined })),
  'awakening 5 stars vs 0 stars': withSt(() => ({ awaken: 0 })),
  'Fate points spent vs none': withSt(() => ({ fate: false })),
  'research 0 to 3': withSt(() => ({ research: 0 })),
  'crest 0 to 2': withSt(() => ({ crest: 0 })),
  'Lv.1 on all skills (vs base)': all(k => ({ ...k, skS: 3, skU: 3 })),
};
for (const n of [3, 6, 9]) BASE_FIX[`refine +${n} on all pieces (base +0)`] = withSt(s => ({ gear: { ...gearOf(s), plus: 0 } }));

interface CellRes { w: number; n: number; ties: number; ratios: number[]; rightWins: number }

async function part2(modes: Mode[], scale: number) {
  console.log('\n## Part 2 - mirror team, ONE factor changed on side A\n');
  const M = Math.round(60 * scale);
  for (const mode of modes) for (const base of BASES) {
    const r = new Rng(seedState(`ps-mirror-${base.lv}`));
    const comps = Array.from({ length: M }, () => drawTeam(r));
    const bases = comps.map((ids, i) => uniformTeam(ids, base.st, base.sk, `m${base.lv}|${i}`));
    const facs = FACTORS.map(f => ({ f, mut: f.mut(base) })).filter(x => x.mut) as { f: Fac; mut: Mut }[];
    const mk = (f: Fac, mut: Mut, round: number) => {
      const jobs: Job[] = [], pw: number[] = [];
      for (let i = 0; i < M; i++) {
        const B = BASE_FIX[f.name] ? BASE_FIX[f.name](bases[i]) : bases[i];
        const A = mut(bases[i]);
        if (round === 0) pw.push(powerOf(A) / Math.max(1, powerOf(B)));
        for (let k = 0; k < 5; k++) jobs.push({ mode, A, B, seed: `ps2|${mode}|${base.lv}|${i}|${round * 5 + k}`, swap: k % 2 === 1 });
      }
      return { jobs, pw };
    };
    const t0 = Date.now();
    const out: { f: Fac; c: CellRes }[] = [];
    // round 0 for all factors in one pool run
    const plan = facs.map(x => ({ ...x, ...mk(x.f, x.mut, 0) }));
    const rs = await fight(plan.flatMap(p => p.jobs));
    let off = 0;
    const c0: CellRes[] = plan.map(p => {
      const x = rs.slice(off, off + p.jobs.length); off += p.jobs.length;
      return { w: x.filter(y => y.aWin).length, n: x.length, ties: x.filter(y => y.tie).length, ratios: p.pw, rightWins: 0 };
    });
    // round 1: near-50% cells get 300 more fights
    const more = plan.map((p, i) => ({ p, i, c: c0[i] })).filter(x => Math.abs(x.c.w / x.c.n - 0.5) < 0.15);
    const jobs2: Job[] = [];
    for (const x of more) jobs2.push(...mk(x.p.f, x.p.mut, 1).jobs);
    const rs2 = await fight(jobs2);
    off = 0;
    for (const x of more) { const y = rs2.slice(off, off + M * 5); off += M * 5; c0[x.i].w += y.filter(z => z.aWin).length; c0[x.i].n += y.length; c0[x.i].ties += y.filter(z => z.tie).length; }
    plan.forEach((p, i) => out.push({ f: p.f, c: c0[i] }));
    console.log(`\n### ${mode}, base Lv.${base.lv} (${M} random five-class teams, ${rs.length + rs2.length} fights, ${((Date.now() - t0) / 1000).toFixed(0)} s). Base: rarity ${base.st.rarity}, growth ${base.st.growth}, ★${base.st.awaken}, skill Lv.${base.sk}, gear tier ${base.st.gear!.tier} quality ${base.st.gear!.quality} +${base.st.gear!.plus}${base.st.gear!.sets ? ' sets' : ''}, Fate, research ${base.st.research}, crest ${base.st.crest}\n`);
    console.log('| factor | change | power ratio A/B (mean) | n | A win % (±95%) | win-rate points above 50 per +1% power |\n|---|---|---|---|---|---|');
    for (const { f, c } of out) {
      const ratio = c.ratios.reduce((a, b) => a + b, 0) / c.ratios.length;
      const wr = c.w / c.n;
      const per = ratio > 1.004 ? (((wr - 0.5) * 100) / ((ratio - 1) * 100)).toFixed(2) : 'power does not change';
      console.log(`| ${f.group} | ${f.name} | ${ratio.toFixed(3)} | ${c.n} | ${cell(c.w, c.n)} | ${per} |`);
    }
  }
}

// ------------------------------------------------------------------ part 3: exact mirror + replays
async function part3(modes: Mode[], scale: number, poolN: number) {
  console.log('\n## Part 3 - exact mirror and replays\n');
  for (const mode of modes) {
    const r = new Rng(seedState('ps-exact'));
    const jobs: Job[] = [];
    const M = Math.round(120 * scale), R = 10;
    for (const base of BASES) for (let i = 0; i < M; i++) {
      const t = uniformTeam(drawTeam(r), base.st, base.sk, `x${base.lv}|${i}`);
      for (let k = 0; k < R; k++) jobs.push({ mode, A: t, B: t, seed: `ps3|${mode}|${base.lv}|${i}|${k}`, swap: false });
    }
    const rs = await fight(jobs);
    const half = rs.length / BASES.length;
    console.log(`### ${mode} exact mirror (identical teams, fixed sides: A on the left)\n`);
    BASES.forEach((b, i) => { const x = rs.slice(i * half, (i + 1) * half); console.log(`- base Lv.${b.lv}: left side wins ${cell(x.filter(y => y.aWin).length, x.length)} (n=${x.length}); time-outs ${pct1(x.filter(y => y.time).length / x.length)}%; true ties (right wins) ${x.filter(y => y.tie).length}`); });
    console.log(`- all: left (attacker) wins ${cell(rs.filter(y => y.aWin).length, rs.length)} (n=${rs.length}). Per team: ${M * 2} teams x ${R} seeds; the share of teams where one side won every one of the ${R} seeds: ${(() => { let u = 0; for (let i = 0; i < rs.length; i += R) { const w = rs.slice(i, i + R).filter(y => y.aWin).length; if (w === 0 || w === R) u++; } return pct1(u / (rs.length / R)); })()}%\n`);
  }
  // replays: the same pairing, 20 seeds, sides fixed (stronger left)
  const pools: Record<number, { t: Team; p: number }[]> = {};
  for (const lv of [20, 60, 100]) {
    const r = new Rng(seedState(`ps-pool-${lv}`));
    pools[lv] = Array.from({ length: poolN }, () => { const t = randomTeam(r, lv); return { t, p: powerOf(t) }; });
  }
  const rr = new Rng(seedState('ps-replay'));
  for (const mode of modes) {
    const jobs: Job[] = [], idx: { b: number; pair: number }[] = [];
    const K = 20, PAIRS = Math.max(6, Math.round(16 * scale));
    let pairNo = 0;
    BUCKETS.forEach((b, bi) => {
      for (let n = 0; n < PAIRS; n++) {
        const lv = [20, 60, 100][n % 3], P = pools[lv];
        let found: { s: { t: Team; p: number }; w: { t: Team; p: number } } | undefined;
        for (let tries = 0; tries < 4000 && !found; tries++) {
          const i = Math.floor(rr.next() * P.length), k = Math.floor(rr.next() * P.length);
          if (i === k) continue;
          const [s, w] = P[i].p >= P[k].p ? [P[i], P[k]] : [P[k], P[i]];
          const ratio = s.p / Math.max(1, w.p);
          if (ratio >= b[0] && ratio < b[1]) found = { s, w };
        }
        if (!found) continue;
        for (let k = 0; k < K; k++) { jobs.push({ mode, A: found.s.t, B: found.w.t, seed: `ps3r|${mode}|${pairNo}|${k}`, swap: false }); idx.push({ b: bi, pair: pairNo }); }
        pairNo++;
      }
    });
    const rs = await fight(jobs);
    console.log(`### ${mode} replays - the same pairing (stronger team on the left), ${K} different seeds each\n`);
    console.log('| ratio | pairs | fights | stronger wins % | pairs the stronger team won all 20 | pairs the weaker team won all 20 | pairs where the result flipped between seeds | fights that disagree with their pair\'s majority % |\n|---|---|---|---|---|---|---|---|');
    BUCKETS.forEach((b, bi) => {
      const ps = new Map<number, boolean[]>();
      rs.forEach((x, i) => { if (idx[i].b === bi) { const a = ps.get(idx[i].pair) ?? []; a.push(x.aWin); ps.set(idx[i].pair, a); } });
      const L = [...ps.values()];
      if (!L.length) return;
      const wins = L.map(a => a.filter(Boolean).length);
      const all20 = wins.filter(w => w === K).length, none = wins.filter(w => w === 0).length;
      const flips = L.length - all20 - none;
      const dis = wins.reduce((s, w) => s + Math.min(w, K - w), 0);
      console.log(`| ${bname(b)} | ${L.length} | ${L.length * K} | ${pct1(wins.reduce((a, w) => a + w, 0) / (L.length * K))} | ${all20} | ${none} | ${flips} (${pct1(flips / L.length)}%) | ${pct1(dis / (L.length * K))} |`);
    });
    console.log('');
  }
}

// ------------------------------------------------------------------ part 4: same power, different composition
type Arch = { id: string; pick: (r: Rng) => string[] };
function archetypes(): Arch[] {
  const ids = Object.keys(CLASSES);
  const by = (f: (c: string) => boolean) => ids.filter(f);
  const role = (x: string) => by(c => CLASSES[c].role === x);
  const dmg = by(c => CLASSES[c].role === 'DPS' || CLASSES[c].role === 'Hybrid');
  const draw = (r: Rng, groups: string[][]) => { const out: string[] = []; for (const g of groups) { let c: string; let n = 0; do c = g[Math.floor(r.next() * g.length)]; while (out.includes(c) && n++ < 50); out.push(c); } return out; };
  return [
    { id: 'dmg5 (5 damage)', pick: r => draw(r, [dmg, dmg, dmg, dmg, dmg]) },
    { id: 'balanced (tank, healer, 3 dmg)', pick: r => draw(r, [role('Tank'), role('Support'), dmg, dmg, dmg]) },
    { id: 'tank-heavy (3 tank, healer, dmg)', pick: r => draw(r, [role('Tank'), role('Tank'), role('Tank'), role('Support'), dmg]) },
    { id: 'ranged5 (all ranged)', pick: r => draw(r, Array(5).fill(by(c => CLASSES[c].range === 'ranged'))) },
    { id: 'melee5 (all melee)', pick: r => draw(r, Array(5).fill(by(c => CLASSES[c].range === 'melee'))) },
    { id: 'support-control (2 healer, 2 control, dmg)', pick: r => draw(r, [role('Support'), role('Support'), role('Control'), role('Control'), dmg]) },
  ];
}
async function part4(modes: Mode[], scale: number) {
  console.log('\n## Part 4 - same power, different composition\n');
  const A = archetypes();
  for (const mode of modes) for (const base of BASES) {
    const r = new Rng(seedState(`ps-arch-${base.lv}`));
    // team levels jitter +-15% around the base so the archetypes' power ranges overlap; every other factor is the base's
    const pool = A.map(a => Array.from({ length: Math.round(260 * scale) }, (_, i) => {
      const lvl = Math.max(1, Math.min(100, Math.round(base.st.level * (0.85 + 0.3 * r.next()))));
      const t = uniformTeam(a.pick(r), { ...base.st, level: lvl }, base.sk, `a${base.lv}|${a.id}|${i}`);
      return { t, p: powerOf(t) };
    }));
    const jobs: Job[] = [], meta: { x: number; y: number; ratio: number }[] = [];
    const per = Math.round(140 * scale);
    for (let x = 0; x < A.length; x++) for (let y = x + 1; y < A.length; y++) {
      let n = 0;
      for (let tries = 0; tries < 20000 && n < per; tries++) {
        const p = pool[x][Math.floor(r.next() * pool[x].length)], q = pool[y][Math.floor(r.next() * pool[y].length)];
        const ratio = p.p / q.p;
        if (Math.abs(ratio - 1) > 0.02) continue;
        jobs.push({ mode, A: p.t, B: q.t, seed: `ps4|${mode}|${base.lv}|${x}|${y}|${n}`, swap: n % 2 === 1 }); meta.push({ x, y, ratio }); n++;
      }
    }
    const t0 = Date.now();
    const rs = await fight(jobs);
    console.log(`### ${mode}, base Lv.${base.lv} - pairs matched to within ±2% power (${rs.length} fights, ${((Date.now() - t0) / 1000).toFixed(0)} s)\n`);
    console.log('| row team beats column team (win % of the row, n) | ' + A.map((_, j) => `C${j + 1}`).join(' | ') + ' | avg vs the others |\n|---|' + A.map(() => '---').join('|') + '|---|');
    const tot = A.map(() => ({ w: 0, n: 0 }));
    const lines = A.map((a, x) => {
      const cells = A.map((_, y) => {
        if (x === y) return '-';
        const fs = rs.map((z, i) => ({ z, m: meta[i] })).filter(o => (o.m.x === x && o.m.y === y) || (o.m.x === y && o.m.y === x));
        if (!fs.length) return 'n/a';
        const w = fs.filter(o => (o.m.x === x) === o.z.aWin).length;
        tot[x].w += w; tot[x].n += fs.length;
        return `${pct1(w / fs.length)} (${fs.length})`;
      });
      return `| C${x + 1} ${a.id} | ${cells.join(' | ')} | ${tot[x].n ? cell(tot[x].w, tot[x].n) : '-'} |`;
    });
    console.log(lines.join('\n'));
    console.log(`\nMean power ratio of the matched pairs ${(meta.reduce((s, m) => s + m.ratio, 0) / Math.max(1, meta.length)).toFixed(3)}; one pair of archetypes has ±~8 points at n=140 (in brackets); the row average (n ~700) has the ± shown.\n`);
  }
}

// ------------------------------------------------------------------ main
async function main() {
  const parts = arg('parts', '1,2,3,4').split(',');
  const modes = arg('modes', 'lane,duel').split(',') as Mode[];
  const scale = Number(arg('scale', '1')), poolN = Number(arg('pool', '160'));
  const t0 = Date.now();
  console.log(`# Power study - modes ${modes.join(', ')} (lane = core/arena.ts createPvp, duel = core/isoPvp.ts createIsoPvp), scale ${scale}`);
  if (parts.includes('1')) await part1(modes, scale, poolN);
  if (parts.includes('2')) await part2(modes, scale);
  if (parts.includes('3')) await part3(modes, scale, poolN);
  if (parts.includes('4')) await part4(modes, scale);
  console.log(`\nTotal run time ${((Date.now() - t0) / 60000).toFixed(1)} min`);
}
if (isMainThread) void main();
