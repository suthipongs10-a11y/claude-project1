/**
 * Ranged vs melee in detail (docs/BALANCE_AUDIT_TH.md "รอบ 2"): in mixed random fights (scripts/auditCoverage.ts
 * drawTeam), for every ranged knight: when the first enemy melee knight first reaches it (body contact, 40 px on the
 * floor / lane), what share of its time alive it spent free (no enemy melee within 60 px), its damage, and whether it
 * outlived the fight. Archers (ranged family, the ARCH.ranged tools) are reported apart from the other ranged knights.
 *
 *   npm run audit-range -- [--stage max|mid|now] [--n 600] [--modes lane,duel] [--set arch.ranged.step=0]
 */
import { CLASSES } from '../src/core/data';
import { Rng, seedState } from '../src/core/rng';
import { DT, tick, type BattleState, type Unit } from '../src/core/battle';
import { createPvp, snapOf } from '../src/core/arena';
import { createIsoPvp } from '../src/core/isoPvp';
import { fieldTick } from '../src/core/field/field';
import { applySets, team, MAX, MID, NOW, type Stage, serveWorker, runPool, isMainThread, drawTeam } from './auditLib';

const STAGES: Record<string, Stage> = { max: MAX, mid: MID, now: NOW };
const arg = (k: string, d: string) => { const i = process.argv.indexOf(`--${k}`); return i >= 0 ? process.argv[i + 1] : d; };
applySets(arg('set', ''), arg('rules', ''));

interface Job { mode: 'lane' | 'duel'; stage: string; k: number }
interface Row { cls: string; arch: boolean; contact: number; free: number; alive: number; dmg: number; dmgShare: number; survived: boolean; won: boolean }
function run(j: Job): Row[] {
  const r = new Rng(seedState(`range|${j.stage}|${j.mode}|${j.k}`));
  const a = drawTeam(r), b = drawTeam(r), st = STAGES[j.stage];
  const pa = team(a, st, undefined, 'a', `rg${j.k}a`), pb = team(b, st, undefined, 'b', `rg${j.k}b`);
  const s: BattleState = j.mode === 'lane' ? createPvp(snapOf(pa), snapOf(pb), `range|${j.k}`) : createIsoPvp(snapOf(pa), snapOf(pb), `range|${j.k}`);
  const lane = j.mode === 'lane';
  const d = (x: Unit, y: Unit) => (lane ? Math.hypot(x.x - y.x, (x.y - y.y) * 1.6) : Math.hypot(x.x - y.x, x.y - y.y));
  const rangedK = s.units.filter(u => !u.minion && !u.melee);
  const contact: Record<string, number> = {}, free: Record<string, number> = {}, alive: Record<string, number> = {};
  for (let i = 0; i < 110 / DT && s.phase !== 'done'; i++) {
    if (lane) tick(s); else fieldTick(s as never);
    for (const u of rangedK) {
      if (!u.alive) continue;
      alive[u.id] = (alive[u.id] ?? 0) + DT;
      let near = Infinity;
      for (const f of s.units) if (f.alive && f.side !== u.side && f.melee && !f.minion) near = Math.min(near, d(u, f) - f.bw - u.bw);
      if (near < 60) { if (contact[u.id] === undefined && near < 40) contact[u.id] = s.time; } else free[u.id] = (free[u.id] ?? 0) + DT;
    }
  }
  const dmgSide: Record<string, number> = {};
  for (const u of s.units) if (!u.minion) dmgSide[u.side] = (dmgSide[u.side] ?? 0) + u.tally.dmg;
  return rangedK.map(u => ({ cls: u.defId, arch: CLASSES[u.defId].family === 'ranged', contact: contact[u.id] ?? Infinity, free: free[u.id] ?? 0, alive: alive[u.id] ?? 0,
    dmg: u.tally.dmg, dmgShare: u.tally.dmg / Math.max(1, dmgSide[u.side]), survived: u.alive, won: (s.result === 'win') === (u.side === 'p') }));
}
serveWorker(run);

async function main() {
  const stage = arg('stage', 'max'), N = Number(arg('n', '600'));
  const modes = arg('modes', 'lane,duel').split(',') as ('lane' | 'duel')[];
  const jobs: Job[] = modes.flatMap(mode => Array.from({ length: N }, (_, k) => ({ mode, stage, k })));
  const rs = await runPool<Job, Row[]>(jobs, 16);
  console.log(`# ranged knights in mixed fights — stage ${stage}, ${N} fights per mode, set ${arg('set', '-')}\n`);
  console.log('| mode | who | knights | reached by melee | median time to contact (s) | free share of time alive | damage share of its side | survived | side won |\n|---|---|---|---|---|---|---|---|---|');
  modes.forEach((mode, mi) => {
    const rows = rs.slice(mi * N, (mi + 1) * N).flat();
    for (const [who, list] of [['archers (ranged family)', rows.filter(x => x.arch)], ['other ranged', rows.filter(x => !x.arch)]] as [string, Row[]][]) {
      const reached = list.filter(x => Number.isFinite(x.contact)).map(x => x.contact).sort((p, q) => p - q);
      const med = reached.length ? reached[Math.floor(reached.length / 2)] : NaN;
      const m = (f: (x: Row) => number) => list.reduce((s, x) => s + f(x), 0) / Math.max(1, list.length);
      console.log(`| ${mode} | ${who} | ${list.length} | ${Math.round(100 * reached.length / Math.max(1, list.length))}% | ${med.toFixed(1)} | ${Math.round(100 * m(x => x.free / Math.max(DT, x.alive)))}% | ${Math.round(100 * m(x => x.dmgShare))}% | ${Math.round(100 * m(x => +x.survived))}% | ${Math.round(100 * m(x => +x.won))}% |`);
    }
  });
}
if (isMainThread) void main();
