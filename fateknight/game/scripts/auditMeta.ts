/**
 * Balance audit round 3 (docs/BALANCE_AUDIT_TH.md "รอบ 3"): the field an optimiser would build, and the best team of
 * every broad team style against it. Players choose teams, they do not draw them, so the mixed-field average of
 * scripts/auditCoverage.ts can hide a style that wins every time it is chosen.
 *
 *   npm run audit-meta -- --stage now|mid|max [--mode lane|duel] [--k 1000] [--m 8] [--top 50] [--out file.json]
 *   npm run audit-meta -- --owner --stage mid10|max [--mode lane|duel]      the owner's case (tanky life-steal teams)
 *   npm run audit-meta -- --stage max --mode guild3 --k 400 --m 6 --top 30 --styles 0 --focus balanced
 *       the guild-war field (three squads of one team per guild): skip the style search, and play the focus audit
 *       teams against the top of the field (overall, the top 10 together and each of the top 10)
 *
 * Search:
 *  1. k random teams of five different classes (a third with their melee non-supports on the life-steal "bruiser"
 *     gear plan, auditLib planFor for the rest) play m games each against random others; Bradley-Terry fit
 *  2. the best 60 play a round robin (every ordered pair once), refit; the best `top` (50) are the optimiser's field.
 *     They play each other once more (every pair: 4 games), which gives the unbeaten check
 *  3. the top 50 described by composition (front-liners, melee damage, assassins, archers, mages, healers, summoners;
 *     gear plan), and role / family / plan shares among their members against the random sample
 *  4. for each team style (STYLES) a constrained search: 150 random teams of the style, 12 games each against the
 *     field (common opponents and seeds), the best 8 play the whole field, then 3 rounds of hill climbing (swap one
 *     member or the gear plan, keeping the style), and the best plays the whole field 8 times (400 games, ±5)
 * Owner's case: tanky life-steal teams (bruiserTank, bruiserGuard, and the best "tanky" team a search finds against
 * the style teams) against, for each of ranged / mage / assassin / support, the style team the search finds that
 * beats them most often (200 games a cell, ±7).
 */
import { writeFileSync } from 'node:fs';
import { CLASSES } from '../src/core/data';
import { SUMMON_POOL } from '../src/core/meta';
import { Rng, seedState } from '../src/core/rng';
import { applySets, pvp, team, MAX, LEG10, MID, NOW, planFor, frontLiner, type Stage, type Mode, type Plan, serveWorker, runPool, isMainThread, ci } from './auditLib';
import { ALL_TEAMS } from './auditTeams';

/** the owner's mid-game case: Lv.30 knights in legendary tier III gear at +10 with its sets */
export const MID10: Stage = { ...MID, name: 'mid10', gear: { tier: 3, quality: 4, plus: 10, sets: true } };
const STAGES: Record<string, Stage> = { max: MAX, leg10: LEG10, mid: MID, mid30: MID, mid10: MID10, now: NOW };
const arg = (k: string, d: string) => { const i = process.argv.indexOf(`--${k}`); return i >= 0 ? process.argv[i + 1] : d; };
applySets(arg('set', ''), arg('rules', ''));

export interface T { id: string; ids: string[]; ls: boolean }
const plansOf = (t: T): Plan[] => t.ids.map(c => (t.ls && lsAble(c) ? 'bruiser' : planFor(c)));
const lsAble = (c: string) => CLASSES[c].range === 'melee' && CLASSES[c].role !== 'Support';
interface Job { mode: Mode; stage: string; a: T; b: T; seed: string }
interface Res { aWin: boolean; time: boolean; by?: string }
function run(j: Job): Res {
  const st = STAGES[j.stage];
  const r = pvp(j.mode, team(j.a.ids, st, plansOf(j.a), 'a', j.a.id), team(j.b.ids, st, plansOf(j.b), 'b', j.b.id), j.seed);
  return { aWin: r.aWin, time: r.time, by: r.by };
}
serveWorker(run);

// ------------------------------------------------------------------ what a class is in a team
const isMagic = (c: string) => CLASSES[c].base.INT > CLASSES[c].base.STR || CLASSES[c].basic === 'BASIC_MAGIC';
export type Cat = 'front' | 'healer' | 'summoner' | 'assassin' | 'archer' | 'mage' | 'melee';
export const CATS: Cat[] = ['front', 'melee', 'assassin', 'archer', 'mage', 'healer', 'summoner'];
export function catOf(c: string): Cat {
  const cl = CLASSES[c];
  if (frontLiner(c)) return 'front';
  if (cl.role === 'Support') return 'healer';
  if (cl.role === 'Summon') return 'summoner';
  if (cl.family === 'assassin') return 'assassin';
  if (cl.range === 'ranged') return isMagic(c) ? 'mage' : 'archer';
  return 'melee';
}
const count = (ids: string[], ...cs: Cat[]) => ids.filter(c => cs.includes(catOf(c))).length;
/** the broad team styles (a team can be of more than one) */
export const STYLES: Record<string, { th: string; is: (ids: string[]) => boolean; pool: Cat[]; min: number }> = {
  bruiser: { th: 'นักรบประชิด', is: ids => count(ids, 'front', 'melee') >= 4, pool: ['front', 'melee'], min: 4 },
  ranged: { th: 'สายยิง', is: ids => count(ids, 'archer') >= 3, pool: ['archer'], min: 3 },
  mage: { th: 'สายเวท', is: ids => count(ids, 'mage') >= 3, pool: ['mage'], min: 3 },
  assassin: { th: 'นักฆ่า/ระเบิด', is: ids => count(ids, 'assassin') >= 3 || (count(ids, 'assassin') >= 2 && count(ids, 'assassin', 'melee') >= 4), pool: ['assassin'], min: 3 },
  support: { th: 'ฮีล/ซัพพอร์ต', is: ids => count(ids, 'healer') >= 2, pool: ['healer'], min: 2 },
};
/** the owner's worry: three or more front-liners, all five melee, every one of them on life-steal gear */
const tanky = (ids: string[]) => count(ids, 'front') >= 3 && ids.every(c => CLASSES[c].range === 'melee');
const styleOf = (t: T) => Object.keys(STYLES).filter(k => STYLES[k].is(t.ids));

function drawFree(r: Rng, n = 5, from = SUMMON_POOL, have: string[] = []): string[] {
  const pool = from.filter(c => !have.includes(c)), ids = have.slice();
  while (ids.length < n && pool.length) ids.push(pool.splice(Math.floor(r.next() * pool.length), 1)[0]);
  return ids;
}
function sample(r: Rng, n: number, tag: string): T[] {
  return Array.from({ length: n }, (_, i) => { const ids = drawFree(r); const ls = r.next() < 0.33; return { id: `${tag}${i}${ls ? 'L' : ''}`, ids, ls }; });
}
function drawStyle(r: Rng, style: string, tag: string): T {
  if (style === 'tanky') {
    const fr = drawFree(r, 3 + Math.floor(r.next() * 3), SUMMON_POOL.filter(c => catOf(c) === 'front'));
    return { id: tag, ids: drawFree(r, 5, SUMMON_POOL.filter(c => CLASSES[c].range === 'melee' && CLASSES[c].role !== 'Support'), fr), ls: true };
  }
  const S = STYLES[style];
  const pool = SUMMON_POOL.filter(c => S.pool.includes(catOf(c)));
  for (;;) {
    const k = S.min + Math.floor(r.next() * (6 - S.min));
    const ids = drawFree(r, 5, SUMMON_POOL, drawFree(r, Math.min(k, pool.length), pool));
    if (S.is(ids)) return { id: tag, ids, ls: r.next() < 0.33 };
  }
}
function mutate(r: Rng, t: T, style: string, tag: string): T {
  const ok = style === 'tanky' ? tanky : STYLES[style].is;
  for (let tries = 0; tries < 200; tries++) {
    if (style !== 'tanky' && r.next() < 0.15) return { ...t, id: tag, ls: !t.ls };
    const i = Math.floor(r.next() * 5), ids = t.ids.slice();
    const pool = SUMMON_POOL.filter(c => !ids.includes(c) && (style !== 'tanky' || (CLASSES[c].range === 'melee' && CLASSES[c].role !== 'Support')));
    ids[i] = pool[Math.floor(r.next() * pool.length)];
    if (ok(ids)) return { id: tag, ids, ls: t.ls };
  }
  return { ...t, id: tag };
}

/** Bradley-Terry strengths (MM algorithm, one virtual draw against the mean as a prior) */
function bt(n: number, games: [number, number, boolean][]): number[] {
  const s = new Array(n).fill(1), w = new Array(n).fill(0.5);
  const opp: number[][] = Array.from({ length: n }, () => []);
  for (const [a, b, aw] of games) { if (aw) w[a]++; else w[b]++; opp[a].push(b); opp[b].push(a); }
  for (let it = 0; it < 300; it++) {
    for (let i = 0; i < n; i++) { let d = 1 / (s[i] + 1); for (const j of opp[i]) d += 1 / (s[i] + s[j]); s[i] = w[i] / d; }
    const g = Math.exp(s.reduce((a, x) => a + Math.log(x), 0) / n);
    for (let i = 0; i < n; i++) s[i] /= g;
  }
  return s;
}

export const desc = (t: T) => t.ids.map(c => `${c}${t.ls && lsAble(c) ? '*' : ''}`).join(' ');
const comp = (t: T) => CATS.map(c => [c, count(t.ids, c)] as const).filter(([, n]) => n).map(([c, n]) => `${c[0].toUpperCase()}${c.slice(1, 3)}${n}`).join(' ');
const pc = (x: number) => `${Math.round(100 * x)}`;

/** win rate of each candidate against a set of opponents, every one `reps` times on each side (common seeds) */
async function vsField(mode: Mode, stage: string, cands: T[], field: T[], reps: number, tag: string): Promise<number[]> {
  const jobs: Job[] = [];
  for (const a of cands) for (let k = 0; k < field.length; k++) for (let r = 0; r < reps; r++) {
    jobs.push({ mode, stage, a, b: field[k], seed: `${tag}|${k}|${r}|a` }, { mode, stage, a: field[k], b: a, seed: `${tag}|${k}|${r}|b` });
  }
  const res = await runPool<Job, Res>(jobs, 8);
  const per = field.length * reps * 2;
  return cands.map((_, i) => res.slice(i * per, (i + 1) * per).filter((x, q) => (q % 2 === 0) === x.aWin).length / per);
}
/** each candidate against `g` opponents drawn from the field (the same draws for every candidate) */
async function vsSome(mode: Mode, stage: string, cands: T[], field: T[], g: number, tag: string): Promise<number[]> {
  const r = new Rng(seedState(`some|${tag}`));
  const picks = Array.from({ length: g }, () => [Math.floor(r.next() * field.length), r.next() < 0.5] as const);
  const jobs: Job[] = cands.flatMap(a => picks.map(([k, att], q) => (att ? { mode, stage, a, b: field[k], seed: `${tag}|${q}` } : { mode, stage, a: field[k], b: a, seed: `${tag}|${q}` })));
  const res = await runPool<Job, Res>(jobs, 8);
  return cands.map((_, i) => res.slice(i * g, (i + 1) * g).filter((x, q) => picks[q][1] === x.aWin).length / g);
}
/** the best team of a style against `field` the search can find */
async function bestOfStyle(mode: Mode, stage: string, style: string, field: T[], seedTeams: T[], tag: string, n0 = 150, finalReps = 4) {
  const r = new Rng(seedState(`style|${tag}|${style}`));
  const cands = [...seedTeams, ...Array.from({ length: n0 }, (_, i) => drawStyle(r, style, `${style}${i}`))];
  const w0 = await vsSome(mode, stage, cands, field, 12, `${tag}|${style}|0`);
  const short = cands.map((t, i) => [t, w0[i]] as const).sort((a, b) => b[1] - a[1]).slice(0, 8).map(x => x[0]);
  const rp = Math.max(1, Math.round(25 / field.length));
  const w1 = await vsField(mode, stage, short, field, rp, `${tag}|${style}|1`);
  let best = short[w1.indexOf(Math.max(...w1))], bw = Math.max(...w1);
  for (let round = 0; round < 3; round++) {
    const muts = Array.from({ length: 10 }, (_, i) => mutate(r, best, style, `${style}m${round}.${i}`));
    const wm = await vsField(mode, stage, muts, field, rp, `${tag}|${style}|1`);
    const i = wm.indexOf(Math.max(...wm));
    if (wm[i] > bw) { best = muts[i]; bw = wm[i]; }
  }
  const [fw] = await vsField(mode, stage, [best], field, finalReps, `${tag}|${style}|final`);
  return { team: best, win: fw, n: field.length * finalReps * 2, short: short.map((t, i) => [t, w1[i]] as const) };
}

async function meta() {
  const stage = arg('stage', 'max'), mode = arg('mode', 'lane') as Mode;
  const K = Number(arg('k', '1000')), M = Number(arg('m', '8')), TOP = Number(arg('top', '50'));
  const r = new Rng(seedState(`meta|${stage}`));
  const t0 = Date.now();
  const audit: T[] = ALL_TEAMS.map(t => ({ id: t.id, ids: t.ids, ls: !!t.plans?.includes('bruiser') }));
  const samp = sample(r, K, 's');
  const teams = [...audit, ...samp];
  const pairs: [number, number][] = [];
  for (let i = 0; i < teams.length; i++) for (let g = 0; g < Math.ceil(M / 2); g++) {
    let j = Math.floor(r.next() * teams.length); if (j === i) j = (j + 1) % teams.length;
    pairs.push(r.next() < 0.5 ? [i, j] : [j, i]);
  }
  const res1 = await runPool<Job, Res>(pairs.map(([a, b], k) => ({ mode, stage, a: teams[a], b: teams[b], seed: `m1|${k}` })), 8);
  const games: [number, number, boolean][] = pairs.map(([a, b], k) => [a, b, res1[k].aWin]);
  let s = bt(teams.length, games);
  const top60 = s.map((x, i) => [x, i] as const).sort((a, b) => b[0] - a[0]).slice(0, TOP + 10).map(x => x[1]);
  const rr: [number, number][] = [];
  for (const a of top60) for (const b of top60) if (a !== b) rr.push([a, b]);
  const res2 = await runPool<Job, Res>(rr.map(([a, b], k) => ({ mode, stage, a: teams[a], b: teams[b], seed: `m2|${k}` })), 8);
  const rrG: [number, number, boolean][] = rr.map(([a, b], k) => [a, b, res2[k].aWin]);
  s = bt(teams.length, [...games, ...rrG]);
  const topI = top60.slice().sort((a, b) => s[b] - s[a]).slice(0, TOP);
  const rr2: [number, number][] = [];
  for (const a of topI) for (const b of topI) if (a !== b) rr2.push([a, b]);
  const res3 = await runPool<Job, Res>(rr2.map(([a, b], k) => ({ mode, stage, a: teams[a], b: teams[b], seed: `m3|${k}` })), 8);
  const allRR: [number, number, boolean][] = [...rrG, ...rr2.map(([a, b], k) => [a, b, res3[k].aWin] as [number, number, boolean])];
  const pairW = (a: number, b: number) => { const g = allRR.filter(([x, y]) => (x === a && y === b) || (x === b && y === a)); return g.filter(([x, , w]) => (x === a) === w).length / Math.max(1, g.length); };
  const top = topI.map(i => teams[i]);
  const rrWin = topI.map(a => topI.filter(b => b !== a).reduce((n, b) => n + pairW(a, b), 0) / (TOP - 1));
  const losing = topI.map(a => topI.filter(b => b !== a && pairW(a, b) < 0.5).length);
  console.error(`search done ${((Date.now() - t0) / 1000).toFixed(0)} s`);

  // ---- composition of the field
  console.log(`# Optimiser's field — stage ${stage}, mode ${mode}: ${teams.length} teams (${audit.length} audit + ${K} random), ${pairs.length} random games, round robin of the best ${TOP + 10} (${rr.length}), the best ${TOP} once more (${rr2.length})\n`);
  console.log(`| # | team (* = life-steal plan) | make-up | styles | RR win in top ${TOP} | losing pairs |\n|---|---|---|---|---|---|`);
  top.forEach((t, k) => console.log(`| ${k + 1} | ${desc(t)} | ${comp(t)} | ${styleOf(t).join(',') || '—'} | ${pc(rrWin[k])}% | ${losing[k]} |`));
  const unbeaten = top.filter((_, k) => losing[k] === 0).map(t => t.id);
  console.log(`\nunbeaten in the top ${TOP} (>= 50% against all ${TOP - 1} others, 4 games a pair): ${unbeaten.join(', ') || 'none'}`);
  const share = (ts: T[], key: (c: string, t: T) => string) => { const m = new Map<string, number>(); let n = 0; for (const t of ts) for (const c of t.ids) { const k = key(c, t); m.set(k, (m.get(k) ?? 0) + 1); n++; } return new Map([...m].map(([k, v]) => [k, v / n])); };
  const tables: Record<string, Record<string, [number, number]>> = {};
  const over: string[] = [];
  for (const [name, key] of [['role', (c: string) => CLASSES[c].role], ['family', (c: string) => CLASSES[c].family], ['category', (c: string) => catOf(c)],
    ['plan (member)', (c: string, t: T) => (t.ls && lsAble(c) ? 'life-steal' : planFor(c))]] as [string, (c: string, t: T) => string][]) {
    const a = share(top, key), b = share(samp, key);
    const ks = [...new Set([...a.keys(), ...b.keys()])].sort((x, y) => (a.get(y) ?? 0) / (b.get(y) ?? 1) - (a.get(x) ?? 0) / (b.get(x) ?? 1));
    tables[name] = Object.fromEntries(ks.map(k => [k, [a.get(k) ?? 0, b.get(k) ?? 0]]));
    console.log(`\n${name}: share of members, top ${TOP} vs random sample (×ratio)\n\n| ${name} | top ${TOP} | sample | × |\n|---|---|---|---|`);
    for (const k of ks) { const x = (a.get(k) ?? 0) / (b.get(k) ?? 1); if (x > 2) over.push(`${name} ${k} ×${x.toFixed(2)}`); console.log(`| ${k} | ${pc(a.get(k) ?? 0)}% | ${pc(b.get(k) ?? 0)}% | ${x.toFixed(2)} |`); }
  }
  const lsTeams = top.filter(t => t.ls).length / TOP, lsSamp = samp.filter(t => t.ls).length / samp.length;
  if (lsTeams / lsSamp > 2) over.push(`life-steal plan teams ×${(lsTeams / lsSamp).toFixed(2)}`);
  console.log(`\nlife-steal-plan teams: top ${TOP} ${pc(lsTeams)}% vs sample ${pc(lsSamp)}% (×${(lsTeams / lsSamp).toFixed(2)})`);
  const mean = (f: (t: T) => number) => (top.reduce((n, t) => n + f(t), 0) / TOP).toFixed(2) + ' vs ' + (samp.reduce((n, t) => n + f(t), 0) / samp.length).toFixed(2);
  console.log(`members per team, top ${TOP} vs sample: ${CATS.map(c => `${c} ${mean(t => count(t.ids, c))}`).join('; ')}`);
  const top10 = new Map<string, number>(); for (const t of top.slice(0, 10)) for (const c of t.ids) top10.set(c, (top10.get(c) ?? 0) + 1);
  const most = [...top10].sort((a, b) => b[1] - a[1]);
  console.log(`classes in the top 10 more than once: ${most.filter(([, n]) => n > 1).map(([c, n]) => `${c} ×${n}`).join(', ') || 'none'}`);
  console.log(`over twice the sample share: ${over.join('; ') || 'none'}`);

  // ---- the audit teams in this field: their rank by strength, and (--focus a,b) their win rate against the top
  const rank = teams.map((_, i) => i).sort((a, b) => s[b] - s[a]);
  console.log(`\naudit teams by strength rank of ${teams.length}: ${audit.map(t => `${t.id} #${rank.indexOf(teams.indexOf(t)) + 1}`).join(', ')}`);
  const focus = arg('focus', '').split(',').filter(Boolean);
  const focusOut: Record<string, unknown> = {};
  if (focus.length) {
    const ft = focus.map(id => audit.find(t => t.id === id)!).filter(Boolean);
    const reps = Number(arg('freps', '2'));
    const fw = await vsField(mode, stage, ft, top, reps, `meta|${stage}|${mode}|focus`);
    for (const [i, t] of ft.entries()) {
      focusOut[t.id] = { win: fw[i], n: top.length * reps * 2 };
      console.log(`focus ${t.id}: wins ${pc(fw[i])}% (±${ci(fw[i], top.length * reps * 2)}) of ${top.length * reps * 2} games against the top ${TOP}`);
      const each = await vsField(mode, stage, top.slice(0, 10).map(o => o), [t], reps * 2, `meta|${stage}|${mode}|f1`);
      console.log(`  each of the top 10 against it: ${top.slice(0, 10).map((o, k) => `#${k + 1} ${desc(o)} ${pc(each[k])}%`).join('; ')}`);
    }
  }
  if (arg('styles', '1') === '0') {
    const to = [...res1, ...res2, ...res3].filter(x => x.time).length, all = res1.length + res2.length + res3.length;
    console.log(`\ntime-outs ${(100 * to / all).toFixed(1)}% of ${all} search games; attacker wins ${pc(res1.filter(x => x.aWin).length / res1.length)}%; ${((Date.now() - t0) / 1000).toFixed(0)} s`);
    const o = arg('out', '');
    if (o) writeFileSync(o, JSON.stringify({ stage, mode, top: top.map((t, k) => ({ t: desc(t), ids: t.ids, ls: t.ls, rr: rrWin[k], losing: losing[k] })), unbeaten, tables, top10: most, over, focus: focusOut, auditRank: Object.fromEntries(audit.map(t => [t.id, rank.indexOf(teams.indexOf(t)) + 1])) }));
    return;
  }

  // ---- the best team of each style against the field
  console.log(`\n## best team per style against the top ${TOP} (search: 150 style teams + the field's own, 12 games each; best 8 vs the field; 3 rounds of hill climbing; final ${TOP * 8} games)\n`);
  console.log(`| style | best team | make-up | win vs top ${TOP} | ±95% | style teams in top ${TOP} |\n|---|---|---|---|---|---|`);
  const styles: Record<string, { team: string; win: number; n: number }> = {};
  for (const st of Object.keys(STYLES)) {
    const own = top.filter(t => STYLES[st].is(t.ids));
    const b = await bestOfStyle(mode, stage, st, top, own.slice(0, 5), `meta|${stage}|${mode}`);
    styles[st] = { team: desc(b.team), win: b.win, n: b.n };
    console.log(`| ${st} | ${desc(b.team)} | ${comp(b.team)} | ${pc(b.win)}% | ${ci(b.win, b.n)} | ${own.length} |`);
  }
  const tq = await bestOfStyle(mode, stage, 'tanky', top, [], `meta|${stage}|${mode}`);
  styles.tanky = { team: desc(tq.team), win: tq.win, n: tq.n };
  console.log(`| tanky life-steal (owner) | ${desc(tq.team)} | ${comp(tq.team)} | ${pc(tq.win)}% | ${ci(tq.win, tq.n)} | ${top.filter(t => tanky(t.ids) && t.ls).length} |`);
  const to = [...res1, ...res2, ...res3].filter(x => x.time).length, all = res1.length + res2.length + res3.length;
  console.log(`\ntime-outs ${(100 * to / all).toFixed(1)}% of ${all} search games; attacker wins ${pc(res1.filter(x => x.aWin).length / res1.length)}%; exact ties ${[...res1, ...res2, ...res3].filter(x => x.by === 'tie').length}; ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  const o = arg('out', '');
  if (o) writeFileSync(o, JSON.stringify({ stage, mode, top: top.map((t, k) => ({ t: desc(t), ids: t.ids, ls: t.ls, rr: rrWin[k], losing: losing[k] })), unbeaten, tables, lsTeams, lsSamp,
    top10: most, over, styles, timeouts: to / all }));
}

async function owner() {
  const stage = arg('stage', 'max'), mode = arg('mode', 'lane') as Mode;
  const t0 = Date.now();
  const r = new Rng(seedState(`owner|${stage}`));
  const fixed: T[] = ['bruiserTank', 'bruiserGuard'].map(id => { const d = ALL_TEAMS.find(t => t.id === id)!; return { id, ids: d.ids, ls: true }; });
  // a gauntlet of style teams to find the strongest tanky team against
  const gaunt: T[] = Object.keys(STYLES).filter(s => s !== 'bruiser').flatMap(s => Array.from({ length: 10 }, (_, i) => drawStyle(r, s, `g${s}${i}`)));
  const tq = await bestOfStyle(mode, stage, 'tanky', gaunt, fixed, `owner|${stage}|${mode}|tank`, 100, 2);
  const tanks = [...fixed, { ...tq.team, id: 'tankySearch' }];
  console.log(`# Owner's case — stage ${stage}, mode ${mode}\n\ntanky teams (all on life-steal gear): ${tanks.map(t => `${t.id}: ${desc(t)}`).join('; ')}\n`);
  console.log(`| style \\ vs | ${tanks.map(t => t.id).join(' | ')} | the style team |\n|---|${tanks.map(() => '---|').join('')}---|`);
  const out: Record<string, unknown> = { stage, mode, tanks: tanks.map(desc) };
  for (const st of ['ranged', 'mage', 'assassin', 'support']) {
    // the style team that beats the tanky teams most often
    const b = await bestOfStyle(mode, stage, st, tanks, [], `owner|${stage}|${mode}|${st}`, 150, 1);
    const cells: number[] = [];
    for (const t of tanks) cells.push((await vsField(mode, stage, [b.team], [t], 100, `owner|cell|${st}|${t.id}`))[0]);
    out[st] = { team: desc(b.team), cells };
    console.log(`| ${st} | ${cells.map(c => `${pc(c)}%`).join(' | ')} | ${desc(b.team)} (${comp(b.team)}) |`);
  }
  console.log(`\n(each cell 200 games, ±7; the style team's win rate) ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  const o = arg('out', '');
  if (o) writeFileSync(o, JSON.stringify(out));
}

/**
 * The owner's case without the searches (minutes instead of a quarter hour): the tanky teams against fixed style
 * teams, by default the counters `--owner --stage max` found in round 5 (docs/BALANCE_AUDIT_TH.md "รอบ 5").
 *   npm run audit-meta -- --owner-fixed [--stage max] [--mode lane] [--reps 20] [--counters "K022 K023 ...;K155 ..."]
 * `*` after a class: it wears life-steal gear. Prints the tanky team's win rate (the owner's target: 20-50%).
 */
async function ownerFixed() {
  const stage = arg('stage', 'max'), mode = arg('mode', 'lane') as Mode, reps = Number(arg('reps', '20'));
  const parse = (x: string, id: string): T => { const w = x.trim().split(/\s+/); return { id, ids: w.map(c => c.replace('*', '')), ls: w.some(c => c.endsWith('*')) }; };
  const tanks: T[] = ['K012* K088* K003* K175* K020*', 'K012* K003* K020* K011* K017*', 'K020* K011* K158* K015 K115*'].map((x, i) => parse(x, ['bruiserTank', 'bruiserGuard', 'tankySearch'][i]));
  const cs = arg('counters', 'K022 K023 K024 K019 K002;K155 K062 K046 K009* K115*;K075 K080 K078 K072 K109;K108 K066 K042 K024 K067').split(';').map((x, i) => parse(x, `c${i}`));
  console.log(`# Owner's case, fixed teams — stage ${stage}, mode ${mode}, ${reps * 2} games a cell (tanky team's win %)\n`);
  console.log(`| tanky \\ vs | ${cs.map(desc).join(' | ')} |\n|---|${cs.map(() => '---|').join('')}`);
  for (const t of tanks) {
    const per: number[] = [];
    for (let k = 0; k < cs.length; k++) per.push((await vsField(mode, stage, [t], [cs[k]], reps, `ownerfix|${stage}|${mode}|${t.id}|${k}`))[0]);
    console.log(`| ${t.id} (${desc(t)}) | ${per.map(x => `${pc(x)}%`).join(' | ')} |`);
  }
}

/**
 * Round 7: is any team overpowered? A hill-climbing search from several starting families for the 5-knight team that
 * wins most against the 14 audit teams AND a mixed field (random teams of five, gear by role).
 *   npm run audit-meta -- --op --stage now|mid30|max [--mode lane|duel] [--starts free:a,bruiser:b,...]
 *                         [--n0 40] [--rounds 8] [--muts 10] [--field 24] [--final 4] [--out file.json]
 * Each start draws `n0` teams of its family (free = any five; a STYLES key or tanky = that style), scores them
 * against the search field (the 14 audit teams + `field` mixed teams, one game a side each), then climbs `rounds`
 * times from the best: `muts` mutations (one member swapped for any other class, or the life-steal plan toggled), the
 * best of them kept when it scores higher. The best team of each start is then measured afresh: the 14 audit teams
 * `final` games a side each, and 60 NEW mixed teams (not the search field) one game a side each.
 */
async function opSearch() {
  const stage = arg('stage', 'max'), mode = arg('mode', 'lane') as Mode;
  const starts = arg('starts', 'free:a,free:b,bruiser:c,tanky:d,mage:e,assassin:f,ranged:g,support:h').split(',').map(x => x.split(':'));
  const n0 = Number(arg('n0', '40')), rounds = Number(arg('rounds', '8')), nm = Number(arg('muts', '10')), nf = Number(arg('field', '24')), fin = Number(arg('final', '4'));
  const t0 = Date.now();
  const audit: T[] = ALL_TEAMS.map(t => ({ id: t.id, ids: t.ids, ls: !!t.plans?.includes('bruiser') }));
  const rf = new Rng(seedState(`opfield|${stage}`));
  const mixed: T[] = Array.from({ length: nf }, (_, i) => ({ id: `mx${i}`, ids: drawFree(rf), ls: false }));
  const fresh: T[] = Array.from({ length: 60 }, (_, i) => ({ id: `fx${i}`, ids: drawFree(rf), ls: false }));
  const field = [...audit, ...mixed];
  const mut = (r: Rng, t: T, tag: string): T => {
    if (r.next() < 0.15 && t.ids.some(lsAble)) return { id: tag, ids: t.ids, ls: !t.ls };
    const ids = t.ids.slice(), pool = SUMMON_POOL.filter(c => !ids.includes(c));
    ids[Math.floor(r.next() * 5)] = pool[Math.floor(r.next() * pool.length)];
    return { id: tag, ids, ls: t.ls };
  };
  const results: { start: string; team: T; vsAudit: number; nA: number; vsMixed: number; nM: number; lose: string[]; per: number[] }[] = [];
  for (const [fam, sd] of starts) {
    const r = new Rng(seedState(`op|${stage}|${mode}|${fam}|${sd}`));
    const cands: T[] = Array.from({ length: n0 }, (_, i) => fam === 'free' ? { id: `c${i}`, ids: drawFree(r), ls: r.next() < 0.33 } : drawStyle(r, fam, `c${i}`));
    const w0 = await vsField(mode, stage, cands, field, 1, `op|${stage}|${mode}|${fam}${sd}|0`);
    let bi = w0.indexOf(Math.max(...w0)), best = cands[bi], bw = w0[bi];
    for (let k = 0; k < rounds; k++) {
      const muts = Array.from({ length: nm }, (_, i) => mut(r, best, `m${k}.${i}`));
      const wm = await vsField(mode, stage, muts, field, 1, `op|${stage}|${mode}|${fam}${sd}|${k + 1}`);
      // the incumbent is re-scored on the same seeds, so a lucky first score does not freeze the climb
      const [wb] = await vsField(mode, stage, [best], field, 1, `op|${stage}|${mode}|${fam}${sd}|${k + 1}`);
      bw = (bw + wb) / 2;
      const i = wm.indexOf(Math.max(...wm));
      if (wm[i] > bw) { best = muts[i]; bw = wm[i]; }
    }
    const each: number[] = [];
    for (const a of audit) each.push((await vsField(mode, stage, [best], [a], fin, `opfin|${stage}|${mode}|${a.id}`))[0]);
    const [vm] = await vsField(mode, stage, [best], fresh, 1, `opfin|${stage}|${mode}|fresh`);
    const vA = each.reduce((x, y) => x + y, 0) / each.length;
    const lose = audit.filter((_, k) => each[k] < 0.5).map(a => a.id);
    results.push({ start: `${fam}:${sd}`, team: best, vsAudit: vA, nA: audit.length * fin * 2, vsMixed: vm, nM: fresh.length * 2, lose, per: each });
    console.error(`${fam}:${sd} ${desc(best)} audit ${pc(vA)} mixed ${pc(vm)} (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
  }
  results.sort((a, b) => (b.vsAudit + b.vsMixed) - (a.vsAudit + a.vsMixed));
  console.log(`# OP search — stage ${stage}, mode ${mode}: ${starts.length} starts x (${n0} + ${rounds} x ${nm}) candidates, search field 14 audit + ${nf} mixed (1 game a side)\n`);
  console.log(`| start | team (* = life-steal plan) | make-up | vs 14 audit (n) | ± | vs 60 new mixed (n) | ± | audit teams it loses to (<50%) |\n|---|---|---|---|---|---|---|---|`);
  for (const x of results) console.log(`| ${x.start} | ${desc(x.team)} | ${comp(x.team)} | ${pc(x.vsAudit)}% (${x.nA}) | ${ci(x.vsAudit, x.nA)} | ${pc(x.vsMixed)}% (${x.nM}) | ${ci(x.vsMixed, x.nM)} | ${x.lose.map(id => `${id} ${pc(x.per[audit.findIndex(a => a.id === id)])}`).join(', ') || '—'} |`);
  console.log(`\n${((Date.now() - t0) / 1000).toFixed(0)} s`);
  const o = arg('out', '');
  if (o) writeFileSync(o, JSON.stringify({ stage, mode, results: results.map(x => ({ ...x, team: desc(x.team), ids: x.team.ids, ls: x.team.ls })) }));
}

/**
 * Round 7: a round robin among given teams (e.g. the best of each --op start), `reps` games a side per pair.
 *   npm run audit-meta -- --rr "K001 K002 K003 K004 K005;K012* ..." [--stage max] [--mode lane] [--reps 4]
 */
async function roundRobin() {
  const stage = arg('stage', 'max'), mode = arg('mode', 'lane') as Mode, reps = Number(arg('reps', '4'));
  const ts: T[] = arg('rr', '').split(';').filter(Boolean).map((x, i) => { const w = x.trim().split(/\s+/); return { id: `t${i}`, ids: w.map(c => c.replace('*', '')), ls: w.some(c => c.endsWith('*')) }; });
  const m: number[][] = ts.map(() => ts.map(() => NaN));
  for (let i = 0; i < ts.length; i++) for (let j = i + 1; j < ts.length; j++) {
    const [w] = await vsField(mode, stage, [ts[i]], [ts[j]], reps, `rr|${stage}|${mode}|${i}|${j}`);
    m[i][j] = w; m[j][i] = 1 - w;
  }
  console.log(`# round robin — stage ${stage}, mode ${mode}, ${reps * 2} games a pair (row team's win %)\n`);
  console.log(`| # | team | ${ts.map((_, i) => i + 1).join(' | ')} | mean |\n|---|---|${ts.map(() => '---|').join('')}---|`);
  ts.forEach((t, i) => { const row = m[i].filter(x => !Number.isNaN(x)); console.log(`| ${i + 1} | ${desc(t)} | ${m[i].map(x => (Number.isNaN(x) ? '—' : pc(x))).join(' | ')} | ${pc(row.reduce((a, b) => a + b, 0) / row.length)}% |`); });
}

/**
 * Round 8: given teams measured the way --op measures its finalists: the 14 audit teams `final` games a side each and
 * the same 60 new mixed teams (`mreps` games a side each).
 *   npm run audit-meta -- --eval "K064 K102 K070 K174 K089;K012* ..." [--stage now] [--mode duel] [--final 4] [--mreps 1]
 */
async function evalTeams() {
  const stage = arg('stage', 'max'), mode = arg('mode', 'lane') as Mode, fin = Number(arg('final', '4')), mr = Number(arg('mreps', '1'));
  const nf = Number(arg('field', '24'));
  const ts: T[] = arg('eval', '').split(';').filter(Boolean).map((x, i) => { const w = x.trim().split(/\s+/); return { id: `t${i}`, ids: w.map(c => c.replace('*', '')), ls: w.some(c => c.endsWith('*')) }; });
  const audit: T[] = ALL_TEAMS.map(t => ({ id: t.id, ids: t.ids, ls: !!t.plans?.includes('bruiser') }));
  const rf = new Rng(seedState(`opfield|${stage}`));
  Array.from({ length: nf }, () => drawFree(rf));
  const fresh: T[] = Array.from({ length: 60 }, (_, i) => ({ id: `fx${i}`, ids: drawFree(rf), ls: false }));
  console.log(`# eval — stage ${stage}, mode ${mode}: 14 audit x ${fin * 2} games, 60 new mixed x ${mr * 2} games\n`);
  console.log(`| team | vs 14 audit (n) | ± | vs 60 mixed (n) | ± | audit teams it loses to (<50%) / per team |\n|---|---|---|---|---|---|`);
  for (const t of ts) {
    const each: number[] = [];
    for (const a of audit) each.push((await vsField(mode, stage, [t], [a], fin, `opfin|${stage}|${mode}|${a.id}`))[0]);
    const [vm] = await vsField(mode, stage, [t], fresh, mr, `opfin|${stage}|${mode}|fresh`);
    const vA = each.reduce((x, y) => x + y, 0) / each.length, nA = audit.length * fin * 2, nM = 60 * mr * 2;
    console.log(`| ${desc(t)} | ${pc(vA)}% (${nA}) | ${ci(vA, nA)} | ${pc(vm)}% (${nM}) | ${ci(vm, nM)} | ${audit.map((a, k) => `${a.id} ${pc(each[k])}`).join(', ')} |`);
  }
}

if (isMainThread) void (process.argv.includes('--eval') ? evalTeams() : process.argv.includes('--rr') ? roundRobin() : process.argv.includes('--op') ? opSearch() : process.argv.includes('--owner-fixed') ? ownerFixed() : process.argv.includes('--owner') ? owner() : meta());
