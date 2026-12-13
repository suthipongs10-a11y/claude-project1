/**
 * Skill-tree audit (core/skilltree.ts): does every branch of every knight do something, and is any build far out
 * of line with the first 60 knights (K001-K060, the families opened first)?
 *
 *   npm run audit-tree -- [--only K061,K062 | --from K061 --to K180] [check] [--raw] [--dump] [--yard] [--seeds 6] [--out f.json]
 *
 *   check (default) for every knight, both tracks, both nodes and both picks (node 5 with the Lv3 pick either way):
 *           def    the resolved SkillDef (target + effects) differs from the same level with no pick at that node
 *           cast   a staged cast (scripts/treeProbe.ts stagedCast) lands differently from the cast without the pick
 *           A≠B    the two picks of a node differ from each other (def and cast)
 *           fight  a short tower fight (reference party with the knight swapped in, floor-10 boss at L10 and floor-40
 *                  boss at L40, one seed each, the other track at level 1) ends differently with the pick (any HP / tally
 *                  / length difference counts). A pick that changes the cast but no fight is listed as a warning:
 *                  it may only show against other foes (a cleanse with no ailment around, an execute nobody survives
 *                  long enough for)
 *           Any def / cast / A≠B failure is an error (exit code 1).
 *   --raw   also the role table's own pair on the plain class skill (rawBranch), before the per-knight swaps of
 *           TREE_ROLE / TREE_NODES: which branches would do nothing for the kit (what the swaps are for)
 *   --dump  each knight's role, skills (Thai name, target, effects) and its node pairs with names
 *   --yard  balance sanity: every knight at Lv1, at Lv5 with no picks and with each of the 16 pick combinations
 *           (s3 s5 u3 u5), in the same tower fights over `--seeds` paired seeds; per combination the team speed-up vs
 *           Lv1 (paired time-to-kill over seeds both won), the win-rate change and the knight's own output change;
 *           plus the staged-preview numbers (damage + heal + barrier of one skill cast and one ultimate cast, Lv5
 *           combo ÷ Lv1). The first 60 knights give the yardstick (distribution of each knight's best combo); a
 *           combination of a later knight is flagged when it is beyond the yardstick's maximum. Also per node
 *           the pair gap (mean speed-up of the builds taking A minus those taking B), flagged past the first 60's
 *           largest gap. With 6 seeds a build's speed-up carries several points of noise (a knight's Lv5 with no
 *           pick already spans -7% … +14% over the first 60): re-run flagged knights with --only and --seeds 24.
 */
import { writeFileSync } from 'node:fs';
import { applySkillNow } from '../src/core/battle';
import { CLASSES, SKILLS, type SkillDef } from '../src/core/data';
import type { SkillProg } from '../src/core/knight';
import { previewBattle } from '../src/core/preview';
import { SKILL_TH } from '../src/scenes/barks';
import { branchesAt, hasTree, resolveSkill, ROLE_TREE, type TrackKey } from '../src/core/skilltree';
import { stretchOf } from '../src/game/stretches';
import { isMainThread, runPool, serveWorker } from './auditLib';
import { fight, probeKnight, rawBranch, selfHarm, skillIdOf, stagedCast } from './treeProbe';

const argv = process.argv.slice(2);
const arg = (k: string, d: string) => { const i = argv.indexOf(`--${k}`); return i >= 0 ? argv[i + 1] : d; };
const has = (k: string) => argv.includes(`--${k}`);
const ALL = Object.keys(CLASSES).filter(hasTree).sort();
const scope = (): string[] => {
  const only = arg('only', '');
  if (only) return only.split(',');
  const from = arg('from', 'K001'), to = arg('to', 'K999');
  return ALL.filter(id => id >= from && id <= to);
};
const T: TrackKey[] = ['s', 'u'];
const FIGHTS: [string, string, number, number][] = [['F10', stretchOf(10).bigBoss, 10, 10], ['F40', stretchOf(40).bigBoss, 40, 40]];
const eff = (d: SkillDef) => JSON.stringify([d.target, d.effects]);

// ------------------------------------------------------------------ worker jobs (fights)
interface Job { id: string; code: string; fk: string; seed: number }
interface Res { win: boolean; time: number; own: number; sig: string }
/** 'L1', 'L5', or picks s3 s5 u3 u5 ('ABBA'); '-' = no pick there; '/s' or '/u' levels that track only */
function prog(code: string): SkillProg | undefined {
  if (code === 'L1') return undefined;
  if (code === 'L5') return { s: { lv: 5 }, u: { lv: 5 } };
  const [c, only] = code.split('/');
  const pk = (x: string) => (x === 'A' || x === 'B' ? x : undefined);
  const lvOf = (a: string, b: string) => (b !== '.' ? 5 : a !== '.' ? 3 : 1);
  const tr = (a: string, b: string) => ({ lv: lvOf(a, b), ...(pk(a) ? { b3: pk(a) } : {}), ...(pk(b) ? { b5: pk(b) } : {}) });
  return { ...(only !== 'u' ? { s: tr(c[0], c[1]) } : {}), ...(only !== 's' ? { u: tr(c[2], c[3]) } : {}) };
}
function run(j: Job): Res {
  const [, enc, floor, level] = FIGHTS.find(f => f[0] === j.fk)!;
  return fight(j.id, prog(j.code), enc, floor, level, `${j.id}-${j.fk}-${j.seed}`);
}
serveWorker(run);

// ------------------------------------------------------------------ dump
function dump(ids: string[]) {
  for (const id of ids) {
    const c = CLASSES[id];
    console.log(`\n## ${id} ${c.name} (${c.nameTh}) — ${c.family} / ${c.role} / ${c.range}${c.ultX ? ` / ultX ${c.ultX}` : ''}`);
    for (const t of T) {
      const sid = skillIdOf(id, t), d = SKILLS[sid];
      console.log(`- ${t} ${sid} «${SKILL_TH[sid] ?? ''}» ${d.target} cd${d.cooldown}: ${JSON.stringify(d.effects)}`);
      for (const node of [3, 5] as const) {
        const p = branchesAt(id, t, node);
        console.log(`    ${t}${node}: ${p ? p.map(x => `${x.key} «${x.nameTh}»`).join(' | ') : '—'}`);
      }
    }
  }
}

/** branches that only top up something the skill already does (a second silence on a sealing skill, team regen on
 *  a skill that already lays it...): not no-ops, but the swaps of the first 60 knights replaced these too */
type Pred = (d: SkillDef) => boolean;
const st = (s: string): Pred => d => d.effects.some(e => e.kind === 'status' && e.status === s);
const bf = (b: string, team?: boolean): Pred => d => d.effects.some(e => e.kind === 'buff' && e.buff === b && (!team || ['ally_all', 'ally_front'].includes(e.to ?? d.target)));
const dm = (k: string): Pred => d => d.effects.some(e => e.kind === 'damage' && !!(e as Record<string, unknown>)[k]);
const kind = (k: string, team?: boolean): Pred => d => d.effects.some(e => e.kind === k && (!team || ((e as { to?: string }).to ?? d.target) === 'ally_all'));
const SINGLE = ['enemy_front', 'enemy_any_lowest', 'enemy_back'];
const TOPUP: Record<string, Pred> = {
  seal: st('silence'), blind: st('blind'), curse: st('curse'), terror: st('fear'), doom: st('doom'), breaker: st('sunder'),
  spread: d => (SINGLE.includes(d.target) ? st('burn')(d) : d.target === 'enemy_all'), shock: d => (SINGLE.includes(d.target) || d.target === 'enemy_all' ? st('burn')(d) : false),
  execute: dm('execute'), exploit: dm('exploit'), leech: dm('drain'), blood: d => kind('selfCost')(d) || dm('rage')(d),
  regen: bf('regen'), regenfield: bf('regen', true), warcry: bf('atk', true), sanctum: bf('guard', true), mirror: bf('reflect'), thorns: bf('reflect', true),
  riposte: bf('riposte'), purify: kind('cleanse'), tempo: kind('haste'), battery: kind('energy'), aegis: kind('barrier', true),
  stance: d => d.effects.some(e => e.kind === 'barrier' && (e.to ?? d.target) === 'self'),
};

// ------------------------------------------------------------------ check
async function check(ids: string[]) {
  const errors: string[] = [], warns: string[] = [], rawNoop: string[] = [], rawTop: string[] = [], topNow: string[] = [];
  const jobs: Job[] = [];
  const cases: { id: string; t: TrackKey; node: 3 | 5; other: string; codes: [string, string, string] }[] = [];
  for (const id of ids) {
    if (!hasTree(id)) { errors.push(`${id}: no skill tree`); continue; }
    if (has('raw')) {
      const nodes = ROLE_TREE[CLASSES[id].role];
      for (const t of T) {
        const plain = stagedCast(id, SKILLS[skillIdOf(id, t)]);
        for (const node of [3, 5] as const) for (const b of nodes[`${t}${node}`]) {
          if (stagedCast(id, rawBranch(id, t, b)) === plain) rawNoop.push(`${id} ${t}${node} ${b}`);
          else if (TOPUP[b]?.(SKILLS[skillIdOf(id, t)])) rawTop.push(`${id} ${t}${node} ${b}`);
        }
      }
    }
    // the knight's current pairs: a pick that only tops up the skill
    for (const t of T) for (const node of [3, 5] as const) for (const ch of branchesAt(id, t, node)!) {
      if (TOPUP[ch.key]?.(SKILLS[skillIdOf(id, t)])) topNow.push(`${id} ${t}${node} ${ch.key}`);
    }
    for (const t of T) for (const node of [3, 5] as const) {
      const pair = branchesAt(id, t, node)!;
      if (pair[0].key === pair[1].key) errors.push(`${id} ${t}${node}: both picks are ${pair[0].key}`);
      for (const other of node === 3 ? [''] : ['A', 'B']) {
        const tr = (x?: 'A' | 'B') => ({ lv: node, ...(other ? { b3: other as 'A' | 'B' } : {}), ...(x ? { [node === 3 ? 'b3' : 'b5']: x } : {}) });
        const none = resolveSkill(id, t, tr()), a = resolveSkill(id, t, tr('A')), b = resolveSkill(id, t, tr('B'));
        const cn = stagedCast(id, none), ca = stagedCast(id, a), cb = stagedCast(id, b);
        const tag = `${id} ${t}${node}${other ? ` (Lv3 ${other})` : ''}`;
        if (eff(a) === eff(none)) errors.push(`${tag} A ${pair[0].key}: SkillDef unchanged`);
        if (eff(b) === eff(none)) errors.push(`${tag} B ${pair[1].key}: SkillDef unchanged`);
        if (ca === cn) errors.push(`${tag} A ${pair[0].key}: cast unchanged`);
        if (cb === cn) errors.push(`${tag} B ${pair[1].key}: cast unchanged`);
        if (eff(a) === eff(b) || ca === cb) errors.push(`${tag}: A and B land the same`);
        for (const [x, d] of [[0, a], [1, b]] as const) for (const h of selfHarm(id, none, d)) errors.push(`${tag} ${'AB'[x]} ${pair[x].key}: ${h}`);
        // fight codes: the track levelled to the node with these picks, the other track at Lv1
        const code = (x: string) => {
          const s3 = node === 3 ? x : other, s5 = node === 5 ? x : '.';
          return t === 's' ? `${s3 || '-'}${s5}../s` : `..${s3 || '-'}${s5}/u`;
        };
        const cs: [string, string, string] = [code('-'), code('A'), code('B')];
        cases.push({ id, t, node, other, codes: cs });
        for (const c of cs) for (const [fk] of FIGHTS) jobs.push({ id, code: c, fk, seed: 0 });
      }
    }
  }
  const uniq = [...new Map(jobs.map(j => [`${j.id}|${j.code}|${j.fk}`, j])).values()];
  const rs = await runPool<Job, Res>(uniq, 8);
  const got = new Map(uniq.map((j, i) => [`${j.id}|${j.code}|${j.fk}`, rs[i]]));
  for (const c of cases) {
    const pair = branchesAt(c.id, c.t, c.node)!;
    const sig = (code: string) => FIGHTS.map(([fk]) => got.get(`${c.id}|${code}|${fk}`)!.sig).join('#');
    const [n, a, b] = c.codes.map(sig);
    const tag = `${c.id} ${c.t}${c.node}${c.other ? ` (Lv3 ${c.other})` : ''}`;
    if (a === n) warns.push(`${tag} A ${pair[0].key}: no fight changed`);
    if (b === n) warns.push(`${tag} B ${pair[1].key}: no fight changed`);
    if (a === b) warns.push(`${tag}: A and B end both fights the same`);
  }
  console.log(`# Skill-tree check — ${ids.length} knights, ${cases.length * 2} picks (node 5 counted with each Lv3 pick), ${uniq.length} fights`);
  if (has('raw')) console.log(`\n## role-table branches that do nothing on the plain class skill (${rawNoop.length})\n${rawNoop.map(x => `- ${x}`).join('\n') || '- none'}`);
  if (has('raw')) console.log(`\n## role-table branches that only top up what the plain class skill already does (${rawTop.length})\n${rawTop.map(x => `- ${x}`).join('\n') || '- none'}`);
  console.log(`\n## current picks that only top up what the skill already does (${topNow.length}; allowed, listed for review)\n${topNow.map(x => `- ${x}`).join('\n') || '- none'}`);
  console.log(`\n## errors (${errors.length})\n${errors.map(x => `- ${x}`).join('\n') || '- none'}`);
  console.log(`\n## warnings: picks that change the cast but neither short fight (${warns.length})\n${warns.map(x => `- ${x}`).join('\n') || '- none'}`);
  if (errors.length) process.exitCode = 1;
}

// ------------------------------------------------------------------ yardstick
const COMBOS = Array.from({ length: 16 }, (_, i) => [3, 2, 1, 0].map(b => ((i >> b) & 1 ? 'B' : 'A')).join(''));
/** damage + heal + barrier of one cast on the plain preview dummies (core/preview.ts) */
function previewValue(id: string, sk: SkillProg | undefined, which: 'skill' | 'ult'): number {
  const s = previewBattle({ knight: probeKnight(id, sk), slot: 0 }, which, `yard-${id}`);
  s.units.find(u => u.id === 'p0')!.crit = 0;
  const ev = applySkillNow(s, 'p0', skillIdOf(id, which === 'skill' ? 's' : 'u'));
  let v = 0;
  for (const e of ev) if ((e.t === 'damage' || e.t === 'heal' || e.t === 'barrier') && 'amount' in e) v += e.amount as number;
  return v;
}
async function yard(ids: string[]) {
  const S = Number(arg('seeds', '6'));
  const codes = ['L1', 'L5', ...COMBOS];
  const jobs: Job[] = [];
  for (const id of ids) for (const code of codes) for (const [fk] of FIGHTS) for (let seed = 0; seed < S; seed++) jobs.push({ id, code, fk, seed });
  const t0 = Date.now();
  const rs = await runPool<Job, Res>(jobs, 8);
  const got = new Map(jobs.map((j, i) => [`${j.id}|${j.code}|${j.fk}|${j.seed}`, rs[i]]));
  const cell = (id: string, code: string, fk: string) => Array.from({ length: S }, (_, s) => got.get(`${id}|${code}|${fk}|${s}`)!);
  const mean = (l: number[]) => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : NaN);
  interface Row { id: string; fk: string; code: string; speed: number; dWin: number; own: number; pv: number }
  const rows: Row[] = [];
  for (const id of ids) {
    const pv1 = previewValue(id, undefined, 'skill') + previewValue(id, undefined, 'ult');
    for (const [fk] of FIGHTS) {
      const l1 = cell(id, 'L1', fk);
      for (const code of codes.slice(1)) {
        const c = cell(id, code, fk);
        const both = l1.map((x, i) => [x, c[i]] as const).filter(([x, y]) => x.win && y.win);
        const speed = both.length ? mean(both.map(([x, y]) => x.time / y.time)) - 1 : NaN;
        const own = mean(c.map(x => x.own)) / Math.max(1e-9, mean(l1.map(x => x.own))) - 1;
        const dWin = mean(c.map(x => (x.win ? 1 : 0))) - mean(l1.map(x => (x.win ? 1 : 0)));
        const p = prog(code);
        // a kit whose casts deal / heal / shield almost nothing at Lv1 (a minion call, a pure self-guard) has no
        // meaningful preview ratio
        const pv = pv1 < 50 ? NaN : (previewValue(id, p, 'skill') + previewValue(id, p, 'ult')) / pv1 - 1;
        rows.push({ id, fk, code, speed, dWin, own, pv });
      }
    }
  }
  const pc = (x: number) => (Number.isFinite(x) ? `${x >= 0 ? '+' : ''}${(100 * x).toFixed(0)}%` : '—');
  const old = rows.filter(r => r.id <= 'K060'), neu = rows.filter(r => r.id > 'K060');
  const q = (l: number[], p: number) => { const s = l.filter(Number.isFinite).sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(p * (s.length - 1)))] : NaN; };
  const stat = (l: number[]) => `min ${pc(q(l, 0))} · p10 ${pc(q(l, 0.1))} · median ${pc(q(l, 0.5))} · p90 ${pc(q(l, 0.9))} · max ${pc(q(l, 1))}`;
  const metrics: [keyof Row, string][] = [['speed', 'team speed-up vs Lv1 (paired TTK)'], ['dWin', 'win-rate change vs Lv1 (points)'], ['own', 'own output per second vs Lv1'], ['pv', 'staged preview value (skill + ult cast) vs Lv1']];
  console.log(`# Skill-tree yardstick — ${ids.length} knights × ${codes.length - 1} builds × ${FIGHTS.length} fights × ${S} seeds (${jobs.length} fights, ${((Date.now() - t0) / 1000).toFixed(0)} s)`);
  const lim: Record<string, [number, number]> = {};
  for (const [m, label] of metrics) {
    const all = (rs0: Row[]) => rs0.filter(r => r.code !== 'L5').map(r => r[m] as number);
    console.log(`\n### ${label}\n- K001–K060 every combo (${all(old).length}): ${stat(all(old))}\n- K061+ every combo (${all(neu).length}): ${stat(all(neu))}`);
    for (const fk of FIGHTS.map(f => f[0])) {
      const o = old.filter(r => r.fk === fk && r.code !== 'L5').map(r => r[m] as number);
      lim[`${m}|${fk}`] = [q(o, 0), q(o, 1)];
    }
  }
  const flags: string[] = [];
  for (const r of neu) {
    if (r.code === 'L5') continue;
    for (const [m] of metrics) {
      if (m === 'dWin') continue; // win-rate cliffs depend on the party, not the build: reported, not flagged
      const [lo, hi] = lim[`${m}|${r.fk}`];
      const v = r[m] as number;
      if (Number.isFinite(v) && (v > hi || v < lo)) flags.push(`${r.id} ${r.fk} ${r.code} ${m} ${pc(v)} (K001–K060 range ${pc(lo)} … ${pc(hi)})`);
    }
  }
  // pair balance: per node, the mean speed-up of the builds taking A minus those taking B (same other picks
  // averaged in); a pair far apart has one branch that is simply better
  const gaps: { id: string; fk: string; node: string; gap: number }[] = [];
  for (const id of ids) for (const [fk] of FIGHTS) ['s3', 's5', 'u3', 'u5'].forEach((node, n) => {
    const rr = rows.filter(r => r.id === id && r.fk === fk && r.code !== 'L5' && Number.isFinite(r.speed));
    const a = rr.filter(r => r.code[n] === 'A').map(r => r.speed), b = rr.filter(r => r.code[n] === 'B').map(r => r.speed);
    if (a.length && b.length) gaps.push({ id, fk, node, gap: mean(a) - mean(b) });
  });
  const gOld = gaps.filter(g => g.id <= 'K060').map(g => Math.abs(g.gap)), gNew = gaps.filter(g => g.id > 'K060').map(g => Math.abs(g.gap));
  console.log(`\n### node pair gap |speed-up of A builds − B builds|\n- K001–K060 (${gOld.length}): ${stat(gOld)}\n- K061+ (${gNew.length}): ${stat(gNew)}`);
  const gMax = q(gOld, 1);
  for (const g of gaps.filter(x => x.id > 'K060' && Number.isFinite(gMax) && Math.abs(x.gap) > gMax)) flags.push(`${g.id} ${g.fk} node ${g.node} pair gap ${pc(g.gap)} (K001–K060 max ${pc(gMax)})`);
  console.log(`\n## flagged builds of K061+ outside the K001–K060 range (${flags.length})\n${flags.map(x => `- ${x}`).join('\n') || '- none'}`);
  // per-knight summary (best / worst combo by team speed-up at each fight)
  console.log('\n## per knight: best combo (speed-up) and range over combos, F10 / F40\n\n| knight | role | F10 best | F10 range | F40 best | F40 range | own range | preview range |\n|---|---|---|---|---|---|---|---|');
  for (const id of ids) {
    const part = (fk: string) => {
      const rr = rows.filter(r => r.id === id && r.fk === fk && r.code !== 'L5');
      const best = rr.reduce((b, r) => (r.speed > b.speed ? r : b), rr[0]);
      const sp = rr.map(r => r.speed).filter(Number.isFinite);
      return `${best.code} ${pc(best.speed)} | ${pc(Math.min(...sp))} … ${pc(Math.max(...sp))}`;
    };
    const rr = rows.filter(r => r.id === id && r.code !== 'L5');
    console.log(`| ${id} | ${CLASSES[id].role} | ${part('F10')} | ${part('F40')} | ${pc(Math.min(...rr.map(r => r.own)))} … ${pc(Math.max(...rr.map(r => r.own)))} | ${pc(q(rr.map(r => r.pv), 0))} … ${pc(q(rr.map(r => r.pv), 1))} |`);
  }
  const out = arg('out', '');
  if (out) writeFileSync(out, JSON.stringify({ seeds: S, rows, lim }, null, 1));
}

async function main() {
  const ids = scope();
  if (has('dump')) { dump(ids); return; }
  if (has('yard')) { await yard(ids); return; }
  await check(ids);
}
if (isMainThread) void main();
