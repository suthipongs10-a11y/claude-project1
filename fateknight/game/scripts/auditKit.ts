/**
 * What each class does in the mixed field (docs/BALANCE_AUDIT_TH.md "รอบ 2"): per class, in random mixed fights
 * (auditLib drawTeam), its mean damage dealt and taken, healing done, share of the fight it stayed up, when it fell, and
 * its side's win rate. Damage is relative to the mean knight of the same fight (1.00 = an average knight's damage).
 *
 *   npm run audit-kit -- [--stage max|mid|now] [--n 1500] [--mode duel|lane] [--sort win|dmg|up] [--set k=v]
 */
import { CLASSES } from '../src/core/data';
import { Rng, seedState } from '../src/core/rng';
import { DT, simulate, type BattleState } from '../src/core/battle';
import { createPvp, snapOf } from '../src/core/arena';
import { createIsoPvp } from '../src/core/isoPvp';
import { fieldTick } from '../src/core/field/field';
import { applySets, team, MAX, MID, NOW, type Stage, serveWorker, runPool, isMainThread, drawTeam } from './auditLib';

const STAGES: Record<string, Stage> = { max: MAX, mid: MID, now: NOW };
const arg = (k: string, d: string) => { const i = process.argv.indexOf(`--${k}`); return i >= 0 ? process.argv[i + 1] : d; };
applySets(arg('set', ''), arg('rules', ''));

interface Job { mode: string; stage: string; k: number }
interface Row { c: string; dmg: number; taken: number; heal: number; up: number; win: boolean; hp: number }
function run(j: Job): Row[] {
  const r = new Rng(seedState(`kit|${j.stage}|${j.mode}|${j.k}`));
  const a = drawTeam(r), b = drawTeam(r), st = STAGES[j.stage];
  const pa = team(a, st, undefined, 'a', `kt${j.k}a`), pb = team(b, st, undefined, 'b', `kt${j.k}b`);
  const s: BattleState = j.mode === 'lane' ? createPvp(snapOf(pa), snapOf(pb), `kit|${j.k}`) : createIsoPvp(snapOf(pa), snapOf(pb), `kit|${j.k}`);
  const fell: Record<string, number> = {};
  if (j.mode === 'lane') simulate(s, 100);
  else { let i = 0; while (s.phase !== 'done' && i++ < 110 / DT) { for (const e of fieldTick(s as never)) if (e.t === 'death') fell[e.unit] = s.time; } }
  const ks = s.units.filter(u => !u.minion && CLASSES[u.defId]);
  const md = ks.reduce((n, u) => n + u.tally.dmg, 0) / ks.length || 1;
  const mt = ks.reduce((n, u) => n + (u.tally.taken ?? 0), 0) / ks.length || 1;
  const mh = ks.reduce((n, u) => n + u.maxHp, 0) / ks.length || 1;
  return ks.map(u => ({ c: u.defId, dmg: u.tally.dmg / md, taken: (u.tally.taken ?? 0) / mt, heal: u.tally.heal / mh, up: u.alive ? 1 : (fell[u.id] ?? s.time) / s.time,
    win: (s.result === 'win') === (u.side === 'p'), hp: u.maxHp / mh }));
}
serveWorker(run);

async function main() {
  const stage = arg('stage', 'max'), N = Number(arg('n', '1500')), mode = arg('mode', 'duel'), sort = arg('sort', 'win');
  const rs = (await runPool<Job, Row[]>(Array.from({ length: N }, (_, k) => ({ mode, stage, k })), 16)).flat();
  const by = new Map<string, Row[]>();
  for (const x of rs) by.set(x.c, [...(by.get(x.c) ?? []), x]);
  const m = (l: Row[], f: (x: Row) => number) => l.reduce((n, x) => n + f(x), 0) / l.length;
  const rows = [...by].map(([c, l]) => ({ c, n: l.length, win: m(l, x => +x.win), dmg: m(l, x => x.dmg), taken: m(l, x => x.taken), heal: m(l, x => x.heal), up: m(l, x => x.up), hp: m(l, x => x.hp) }));
  rows.sort((p, q) => (sort === 'dmg' ? q.dmg - p.dmg : sort === 'up' ? q.up - p.up : q.win - p.win));
  console.log(`# per class in mixed fights — stage ${stage}, ${mode}, ${N} fights, set ${arg('set', '-')}\n`);
  console.log('| class | family | role | range | n | side wins | damage (x mean) | taken (x mean) | healed (x mean max HP) | up (share of fight) | max HP (x mean) |\n|---|---|---|---|---|---|---|---|---|---|---|');
  for (const x of rows) console.log(`| ${x.c} | ${CLASSES[x.c].family} | ${CLASSES[x.c].role} | ${CLASSES[x.c].range} | ${x.n} | ${Math.round(100 * x.win)}% | ${x.dmg.toFixed(2)} | ${x.taken.toFixed(2)} | ${x.heal.toFixed(2)} | ${x.up.toFixed(2)} | ${x.hp.toFixed(2)} |`);
  const grp = (f: (c: string) => boolean) => { const l = rows.filter(x => f(x.c)); return `win ${Math.round(100 * l.reduce((n, x) => n + x.win, 0) / l.length)}% dmg ${(l.reduce((n, x) => n + x.dmg, 0) / l.length).toFixed(2)} taken ${(l.reduce((n, x) => n + x.taken, 0) / l.length).toFixed(2)} up ${(l.reduce((n, x) => n + x.up, 0) / l.length).toFixed(2)} hp ${(l.reduce((n, x) => n + x.hp, 0) / l.length).toFixed(2)}`; };
  console.log(`\nmelee DPS: ${grp(c => CLASSES[c].role === 'DPS' && CLASSES[c].range === 'melee')}`);
  console.log(`ranged DPS: ${grp(c => CLASSES[c].role === 'DPS' && CLASSES[c].range === 'ranged')}`);
  for (const r of ['Tank', 'Support', 'Control', 'Summon', 'Hybrid']) console.log(`${r}: ${grp(c => CLASSES[c].role === r)}`);
}
if (isMainThread) void main();
