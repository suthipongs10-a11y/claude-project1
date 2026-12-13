/**
 * Quest balance harness (opt-in, never part of `vitest run`).
 *
 *   npm run quest-balance -- [--floors 10,20,40] [--n 24] [--set RANK_MUL.3=1.0 TYPE_MUL.hunt=0.7]
 *
 * For every highest floor H, rank and mission type it generates --n writs exactly as the city board would
 * (game/quests.ts genSpec: zone, foes, modifiers, conditions, quest-local multipliers) and fights each with
 * a natural-mix party at level H (summon-odds rarity, no gear, no Fate, family synergies on) that obeys the
 * writ's team conditions, through the real createQuestBattle / questSimulate path. Prints win rates per
 * rank (target D 90 / C 75 / B 60 / A 40 / S 20 / SS 5-10) and per type x rank.
 *   --drop F   also: tower-dropped writs (absolute rank, DROP_FLOOR) fought by a party of level F
 */
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { cpus } from 'node:os';
import { writeFileSync } from 'node:fs';
import { emptyBonus, type PartyMember } from '../src/core/battle';
import { CLASSES } from '../src/core/data';
import { rollKnight } from '../src/core/knight';
import { RARITY_ODDS, SUMMON_POOL } from '../src/core/meta';
import { Rng, seedState } from '../src/core/rng';
import { applySynergies } from '../src/core/synergy';
import { createQuestBattle, knightBlock, maxTeam, questSimulate, type MissionType } from '../src/core/questBattle';
import { DROP_FLOOR, genSpec, RANK_MUL, RANKS, TYPE_MUL, type Rank } from '../src/game/quests';

const TYPES: MissionType[] = ['hunt', 'boss', 'escort', 'hold', 'restrict', 'twin', 'duel', 'ritual', 'cart'];
interface Job { floor: number; level: number; rank: number; type: MissionType; seed: string; sets: string[] }
interface Res { win: boolean; time: number; why: string; conds: string[]; nopool?: boolean }

function natRarity(r: Rng): number {
  let x = r.next() * 100;
  for (let i = 0; i < RARITY_ODDS.length; i++) { x -= RARITY_ODDS[i]; if (x < 0) return i; }
  return 0;
}

function applySets(sets: string[]) {
  for (const kv of sets) {
    const [path, v] = kv.split('=');
    const [obj, key] = path.split('.');
    const o = ({ RANK_MUL, TYPE_MUL } as Record<string, Record<string, number>>)[obj];
    if (o) o[key] = Number(v);
  }
}

function run(j: Job): Res {
  applySets(j.sets);
  const r = new Rng(seedState(`qb-${j.seed}`));
  const fams = [...new Set(SUMMON_POOL.map(c => CLASSES[c].family))];
  const { spec } = genSpec(r, { seed: j.seed, floor: j.floor, families: fams }, j.type, j.rank, j.rank >= 3);
  const c = spec.cond;
  let pool = SUMMON_POOL.filter(id => !knightBlock(c, { classId: id, rarity: 0, level: 1 }));
  const nopool = !pool.length;
  if (nopool) pool = SUMMON_POOL;
  const n = maxTeam(spec);
  const ids = Array.from({ length: n }, () => r.pick(pool));
  const melee = ids.filter(id => CLASSES[id].range === 'melee'), ranged = ids.filter(id => CLASSES[id].range !== 'melee');
  const slots = [0, 1, 2, 3, 4].filter(s => s !== spec.ward?.slot);
  const front = slots.filter(s => s < 2), back = slots.filter(s => s >= 2);
  const party: PartyMember[] = [];
  const place = (id: string, slot: number | undefined, i: number) => {
    if (slot === undefined) return;
    let rar = natRarity(r);
    if (c.rarityMax !== undefined) rar = Math.min(rar, c.rarityMax);
    const k = rollKnight(r, id, `u${i}`, rar, c.fixedLevel ?? j.level);
    party.push({ knight: k, slot, bonus: emptyBonus() });
  };
  melee.forEach((id, i) => place(id, front.shift() ?? back.shift(), i));
  ranged.forEach((id, i) => place(id, back.shift() ?? front.shift(), 10 + i));
  const cls = party.map(m => m.knight.classId);
  for (const m of party) applySynergies(m.bonus!, cls);
  const s = createQuestBattle(spec, party, j.seed);
  questSimulate(s);
  return { win: !!s.quest.done?.won, time: s.time, why: s.quest.done?.why ?? '', conds: Object.keys(spec.cond), nopool };
}

async function runAll(jobs: Job[]): Promise<Res[]> {
  const n = Math.max(1, Math.min(cpus().length, 6));
  const out: Res[] = new Array(jobs.length);
  let next = 0;
  await Promise.all(Array.from({ length: n }, () => new Promise<void>((done, fail) => {
    const w = new Worker(new URL(import.meta.url));
    const feed = () => {
      if (next >= jobs.length) { void w.terminate(); done(); return; }
      const start = next; next = Math.min(jobs.length, next + 8);
      w.postMessage({ start, jobs: jobs.slice(start, next) });
    };
    w.on('message', (m: { start: number; res: Res[] }) => { m.res.forEach((x, i) => (out[m.start + i] = x)); feed(); });
    w.on('error', fail);
    feed();
  })));
  return out;
}

if (!isMainThread) {
  void workerData;
  parentPort!.on('message', (m: { start: number; jobs: Job[] }) => parentPort!.postMessage({ start: m.start, res: m.jobs.map(run) }));
}

const arg = (k: string) => { const i = process.argv.indexOf(k); return i >= 0 ? process.argv[i + 1] : undefined; };
const pct = (xs: Res[]) => (xs.length ? Math.round((100 * xs.filter(x => x.win).length) / xs.length) : 0);

async function main() {
  const floors = (arg('--floors') ?? '10,20,40').split(',').map(Number);
  const N = Number(arg('--n') ?? 24);
  const sets: string[] = [];
  for (let i = 0; i < process.argv.length; i++) if (process.argv[i] === '--set') sets.push(process.argv[i + 1]);
  applySets(sets);
  const drop = arg('--drop');
  const jobs: Job[] = [];
  for (const floor of floors) for (let rank = 0; rank < 6; rank++) for (const type of TYPES)
    for (let k = 0; k < N; k++) jobs.push({ floor, level: floor, rank, type, seed: `${floor}-${rank}-${type}-${k}`, sets });
  if (drop) for (let rank = 0; rank < 6; rank++) for (const type of TYPES)
    for (let k = 0; k < N; k++) jobs.push({ floor: DROP_FLOOR[RANKS[rank]], level: Number(drop), rank, type, seed: `drop-${rank}-${type}-${k}`, sets });
  const t0 = Date.now();
  const res = await runAll(jobs);
  console.log(`${jobs.length} fights in ${((Date.now() - t0) / 1000).toFixed(0)} s  (RANK_MUL ${RANK_MUL.join('/')})`);
  const by = (f: (j: Job) => boolean) => res.filter((_, i) => f(jobs[i]));
  const regular = (j: Job) => !j.seed.startsWith('drop');
  console.log('\nwin % per rank (all types)      ' + RANKS.join('     '));
  for (const floor of floors) console.log(`floor ${String(floor).padEnd(3)}                    ${RANKS.map((_, ri) => String(pct(by(j => regular(j) && j.floor === floor && j.rank === ri))).padStart(3) + '%').join('  ')}`);
  console.log(`all floors                   ${RANKS.map((_, ri) => String(pct(by(j => regular(j) && j.rank === ri))).padStart(3) + '%').join('  ')}`);
  const regs = (ri: number) => by(j => regular(j) && j.rank === ri);
  console.log('conditions per writ        ' + RANKS.map((_, ri) => (regs(ri).reduce((a, x) => a + x.conds.length, 0) / Math.max(1, regs(ri).length)).toFixed(2).padStart(5)).join(' '));
  const kinds = new Map<string, number>();
  for (const x of res) for (const k of x.conds) kinds.set(k, (kinds.get(k) ?? 0) + 1);
  console.log('condition kinds: ' + [...kinds.entries()].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(' | ') + `   (parties with no legal class in the summon pool: ${res.filter(x => x.nopool).length})`);
  console.log('\nwin % per type x rank (all floors)');
  for (const t of TYPES) console.log(`${t.padEnd(9)} ${RANKS.map((_, ri) => String(pct(by(j => regular(j) && j.type === t && j.rank === ri))).padStart(4)).join(' ')}   avg ${Math.round(by(j => regular(j) && j.type === t).reduce((a, x) => a + x.time, 0) / Math.max(1, by(j => regular(j) && j.type === t).length))} s`);
  if (drop) {
    console.log(`\ntower-dropped writs (absolute floors ${RANKS.map(r => `${r}${DROP_FLOOR[r as Rank]}`).join(' ')}) fought at level ${drop}`);
    console.log(RANKS.map((r, ri) => `${r} ${pct(by(j => !regular(j) && j.rank === ri))}%`).join('  '));
  }
  const jsonOut = arg('--json');
  if (jsonOut) {
    const cells: Record<string, number> = {};
    for (const t of TYPES) for (let ri = 0; ri < 6; ri++) cells[`${t}|${ri}`] = pct(by(j => regular(j) && j.type === t && j.rank === ri));
    writeFileSync(jsonOut, JSON.stringify({ rankMul: RANK_MUL, typeMul: TYPE_MUL, cells }));
  }
  const why = new Map<string, number>();
  for (const x of res) if (!x.win) why.set(x.why, (why.get(x.why) ?? 0) + 1);
  console.log('\nlosses by reason: ' + [...why.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => `${k || '?'} ${v}`).join(' | '));
}

if (isMainThread) void main();
