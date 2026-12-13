/**
 * Calibration of the Colosseum (core/colosseum.ts): opt-in, never part of `vitest run`, deterministic (same seeds, same
 * table: same numbers).
 *
 *   npm run colosseum-balance -- [--n 200] [--bands 0,1,2,3] [--floor 100] [--from 0] [--cost 12]
 *       [--scale "[[400,6,0.05,20],...]"] [--set reward.survive.gold=1.1,fee=2] [--detail] [--tsv]
 *
 * For each power band of the player's knight (a fresh Lv.20 common, a Lv.60 rare, a Lv.100 epic with skills, a Lv.120
 * legend with gear) `n` fights are played the way the OFFLINE game plays them: the player's knight (a different class
 * every fight, drawn from the summon pool, built with the audit builders) among nine generated gladiators at 0.7x - 1.3x
 * of its power, against the boss the seed draws, scaled by COLOSSEUM.scale. Per band it prints:
 *   survivors    mean number of the ten standing at the end
 *   you          the player's knight standing at the end (the target: 25-40%, no band above ~60% or below ~10%)
 *   boss killed  fights the boss died in (target 20-40%) / ended by the time limit (target under a third) / by a wipe
 *   gold back    expected gold paid back as a share of the fee, from the outcome frequencies and the reward table
 *   by role      your survival by the knight's role (tank / melee / ranged / support)
 *   ms           mean simulation cost per fight (one thread)
 * `--cost N` also prints the cost of a brawl of 8 sides for the same machine (the server's yardstick, ~250 ms).
 */
import { performance } from 'node:perf_hooks';
import { snapOf } from '../src/core/arena';
import { DT, type PartyMember } from '../src/core/battle';
import { COLO_BOSSES, COLOSSEUM, coloBots, coloFee, coloResult, createColosseum, type ColoMatchInit, type ColoResult, type Gladiator } from '../src/core/colosseum';
import { CLASSES } from '../src/core/data';
import { fieldTick } from '../src/core/field/field';
import { createBrawl } from '../src/core/field/brawl';
import { SUMMON_POOL } from '../src/core/meta';
import { Rng, seedState } from '../src/core/rng';
import { buildKnight, fmt, isMainThread, pc, runPool, serveWorker, team, MAX, type Stage } from './auditLib';

const arg = (k: string, d: string) => { const i = process.argv.indexOf(`--${k}`); return i >= 0 ? process.argv[i + 1] : d; };
const has = (k: string) => process.argv.includes(`--${k}`);

// ------------------------------------------------------------------ knobs (every thread reads the same command line)
const sc = arg('scale', '');
if (sc) { COLOSSEUM.scale.length = 0; COLOSSEUM.scale.push(...(JSON.parse(sc) as [number, number, number, number][])); }
for (const kv of arg('set', '').split(',').filter(Boolean)) {
  const [k, v] = kv.split('=');
  const path = k.split('.');
  let o = COLOSSEUM as unknown as Record<string, unknown>;
  for (const p of path.slice(0, -1)) o = o[p] as Record<string, unknown>;
  o[path[path.length - 1]] = Number(v);
}

/** `--trim '{"B_X":{"hp":1.2,"atk":0.8}}'`: per-boss trims (the fit's candidates) */
const TR = arg('trim', '');
if (TR) Object.assign(COLOSSEUM.trim, JSON.parse(TR));
/** `--boss ID`: always this boss (the per-boss sweep) */
const FORCE = arg('boss', '');
if (FORCE) { COLO_BOSSES.length = 0; COLO_BOSSES.push(FORCE); }

// ------------------------------------------------------------------ the bands
const STAGES: { name: string; st: Stage }[] = [
  { name: 'Lv.20 common (fresh)', st: { name: 'c20', level: 20, rarity: 0, growth: 'C', roll: 1, awaken: 0, skillLv: 1, fate: false, crest: 0, research: 0 } },
  { name: 'Lv.60 rare', st: { name: 'r60', level: 60, rarity: 2, growth: 'B', roll: 1, awaken: 1, skillLv: 3, gear: { tier: 3, quality: 2, plus: 3, sets: false }, fate: true, crest: 0, research: 1 } },
  { name: 'Lv.100 epic + skills', st: { name: 'e100', level: 100, rarity: 3, growth: 'B', roll: 1, awaken: 2, skillLv: 5, gear: { tier: 5, quality: 3, plus: 5, sets: false }, fate: true, crest: 1, research: 2 } },
  { name: 'Lv.120 legend + gear', st: { name: 'l120', level: 120, rarity: 4, growth: 'A', roll: 1.05, awaken: 3, skillLv: 5, gear: { tier: 8, quality: 4, plus: 10, sets: true }, fate: true, crest: 2, research: 3 } },
  // between the four: checks that the table's interpolation holds (`--bands 4,5`)
  { name: '(check) Lv.40 uncommon', st: { name: 'u40', level: 40, rarity: 1, growth: 'C', roll: 1, awaken: 0, skillLv: 2, gear: { tier: 2, quality: 1, plus: 2, sets: false }, fate: true, crest: 0, research: 0 } },
  { name: '(check) Lv.80 epic', st: { name: 'e80', level: 80, rarity: 3, growth: 'B', roll: 1, awaken: 1, skillLv: 4, gear: { tier: 4, quality: 2, plus: 4, sets: false }, fate: true, crest: 1, research: 1 } },
];
/** `--allies same`: the other nine are knights of the player's own stage (a lobby of equals, e.g. online between strong players), not generated gladiators */
const SAME = arg('allies', '') === 'same';

interface Job { band: number; g: number }
interface Res { band: number; g: number; role: string; classId: string; power: number; mean: number; boss: string; end: ColoResult['end']; time: number; survivors: number; you: boolean; killed: boolean;
  top: boolean; hp: number; bossHp: number; ms: number; ticks: number; coin: number; gold: number; fee: number }

const FLOOR = Number(arg('floor', '100'));

/** the player's knight of fight g in band b */
function playerKnight(b: number, g: number): { party: PartyMember[]; classId: string } {
  const r = new Rng(seedState(`colo-bal|class|${b}|${g}`));
  const classId = SUMMON_POOL[Math.floor(r.next() * SUMMON_POOL.length)];
  const { knight, bonus } = buildKnight(classId, STAGES[b].st, { uuid: `you${g}`, seed: `${b}|${g}` });
  return { party: [{ knight, slot: 0, bonus }], classId };
}

function run(j: Job): Res {
  const { party, classId } = playerKnight(j.band, j.g);
  const mine = snapOf(party);
  const seed = `colo-bal|${j.band}|${j.g}`;
  const others: Gladiator[] = SAME
    ? Array.from({ length: 9 }, (_, i) => {
      const c = SUMMON_POOL[Math.floor(new Rng(seedState(`${seed}|ally|${i}`)).next() * SUMMON_POOL.length)];
      const a = buildKnight(c, STAGES[j.band].st, { uuid: `al${i}`, seed: `${seed}|${i}` });
      const snap = snapOf([{ knight: a.knight, slot: 0, bonus: a.bonus }]);
      return { name: `al${i}`, kind: 'player' as const, power: snap.power, snap };
    })
    : coloBots(seed, mine.power, 9, COLOSSEUM.size, i => `${seed}|${i}`).map(b => ({ name: b.name, kind: 'bot' as const, power: b.snap.power, snap: b.snap, rating: b.rating }));
  const m: ColoMatchInit = { id: `b${j.g}`, seed, gladiators: [{ name: 'you', kind: 'you', power: mine.power, snap: mine }, ...others] };
  const t0 = performance.now();
  const s = createColosseum(m);
  let ticks = 0;
  while (s.phase !== 'done' && ticks < (COLOSSEUM.fight.limit + 10) / DT) { fieldTick(s); ticks++; }
  const ms = performance.now() - t0;
  const r = coloResult(m, s, FLOOR);
  const boss = s.units.find(u => u.boss && u.side === 'e')!;
  return { band: j.band, g: j.g, role: CLASSES[classId].role, classId, power: mine.power, mean: m.gladiators.reduce((a, x) => a + x.power, 0) / m.gladiators.length, boss: boss.defId,
    end: r.end, time: r.time, survivors: r.survivors, you: r.survived, killed: r.bossKilled, top: r.top === 0, hp: r.rows[0].hp, bossHp: r.boss.hp, ms, ticks, coin: r.reward.arenaCoin, gold: r.reward.gold, fee: r.fee };
}
serveWorker(run);

const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);

async function main() {
  const N = Number(arg('n', '200')), from = Number(arg('from', '0'));
  const bands = arg('bands', '0,1,2,3').split(',').map(Number);
  const jobs: Job[] = bands.flatMap(b => Array.from({ length: N }, (_, g) => ({ band: b, g: from + g })));
  const res = await runPool<Job, Res>(jobs, 2);
  console.log(`colosseum balance: n=${N} per band, highest floor ${FLOOR} (fee ${coloFee(FLOOR)} gold), scale ${JSON.stringify(COLOSSEUM.scale)}`);
  for (const b of bands) {
    const R = res.filter(x => x.band === b);
    const n = R.length, f = (p: (x: Res) => boolean) => R.filter(p).length / n;
    const sv = mean(R.map(x => x.survivors)), you = f(x => x.you), kill = f(x => x.killed), tm = f(x => x.end === 'time'), wipe = f(x => x.end === 'wipe');
    const back = mean(R.map(x => x.gold)) / mean(R.map(x => x.fee));
    const ok = (v: boolean) => (v ? 'ok ' : 'MISS');
    console.log(`\n${STAGES[b].name}: player power mean ${fmt(mean(R.map(x => x.power)))}, gladiators mean ${fmt(mean(R.map(x => x.mean)))}`);
    console.log(`  survivors ${sv.toFixed(2)} of 10 [2-4 ${ok(sv >= 2 && sv <= 4)}]   you survive ${pc(you)} [25-40% ${ok(you >= 0.25 && you <= 0.4)}; band 10-60% ${ok(you >= 0.1 && you <= 0.6)}]`);
    console.log(`  boss killed ${pc(kill)} [20-40% ${ok(kill >= 0.2 && kill <= 0.4)}]   time limit ${pc(tm)} [<33% ${ok(tm < 1 / 3)}]   wipe ${pc(wipe)}   mean time ${mean(R.map(x => x.time)).toFixed(1)} s`);
    console.log(`  outcomes: survive ${pc(you)}, survive+boss ${pc(f(x => x.you && x.killed))}, top damage ${pc(f(x => x.top))}   gold back ${pc(back)} of the fee [50-70% ${ok(back >= 0.5 && back <= 0.7)}]   coins +${mean(R.map(x => x.coin)).toFixed(1)}`);
    const roles = [...new Set(R.map(x => x.role))].sort();
    console.log(`  you survive by role: ${roles.map(ro => { const q = R.filter(x => x.role === ro); return `${ro} ${pc(q.filter(x => x.you).length / q.length)} (${q.length})`; }).join(', ')}`);
    console.log(`  ms per fight ${mean(R.map(x => x.ms)).toFixed(0)} (max ${Math.max(...R.map(x => x.ms)).toFixed(0)}), ${mean(R.map(x => x.ticks)).toFixed(0)} ticks`);
    if (has('detail')) {
      const bosses = [...new Set(R.map(x => x.boss))].sort();
      console.log(`  by boss (fights, you, killed): ${bosses.map(id => { const q = R.filter(x => x.boss === id); return `${id} ${q.length} ${pc(q.filter(x => x.you).length / q.length)} ${pc(q.filter(x => x.killed).length / q.length)}`; }).join(' | ')}`);
    }
    if (has('tsv')) console.log(`TSV\t${b}\t${sv.toFixed(3)}\t${you.toFixed(3)}\t${kill.toFixed(3)}\t${tm.toFixed(3)}\t${back.toFixed(3)}`);
  }
  const cost = Number(arg('cost', '0'));
  if (cost) {
    const t = Array.from({ length: cost }, (_, k) => { const r = new Rng(seedState(`colo-cost|${k}`)); return Array.from({ length: 8 }, (_, i) => team(Array.from({ length: 5 }, () => SUMMON_POOL[Math.floor(r.next() * SUMMON_POOL.length)]), MAX, undefined, `t${i}:`, `c${k}${i}`)); });
    let ms = 0;
    for (let k = 0; k < cost; k++) { const t0 = performance.now(); const s = createBrawl(t[k], `colo-cost-${k}`); let i = 0; while (s.phase !== 'done' && i++ < 160 / DT) fieldTick(s); ms += performance.now() - t0; }
    console.log(`\nbrawl of 8 sides (max stage, single thread): ${(ms / cost).toFixed(0)} ms per fight (n=${cost})`);
  }
}
if (isMainThread) void main();
