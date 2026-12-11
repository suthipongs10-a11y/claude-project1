/**
 * Rough balance report of the iso arena prototype (core/field/field.ts), opt-in, never part of `vitest run`.
 *
 *   npm run iso-balance -- [--n 40] [--floors 1,10,20,40,80] [--noboss] [--perf]
 *
 * Same conventions as scripts/powerCalib.ts (vite SSR bundle, worker threads, teams of every strength built the way the
 * tower builds a party). For each floor it fields teams from 0.3x to 2x the floor's level, with and without gear,
 * reads the power band the tower would show for that floor's lane fight (core/powerCheck.ts), then plays the floor's
 * arena fight (game/isoTrial.ts: waves, elites, the boss on a boss floor) and reports, by band:
 *   win        the party cleared every wave
 *   downed     knights down at the end (out of the party)
 *   time       seconds the fight took, and how many ran into the time cap
 * --perf also times the simulation: ms per tick with 5 knights and 60 foes standing at once.
 */
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { cpus } from 'node:os';
import { createBattle, emptyBonus, type PartyMember } from '../src/core/battle';
import { CLASSES, ENCOUNTERS } from '../src/core/data';
import { rollKnight } from '../src/core/knight';
import { RARITY_ODDS, SUMMON_POOL } from '../src/core/meta';
import { Rng, seedState } from '../src/core/rng';
import { applySynergies } from '../src/core/synergy';
import * as ITEMS from '../src/core/items';
import { checkBattle, POWER_BANDS } from '../src/core/powerCheck';
import { stretchOf } from '../src/game/stretches';
import { FIELD, createField, fieldSimulate, fieldTick, type FieldState, type WaveDef } from '../src/core/field/field';
import { isBossFloor, isoBattle, floorPool } from '../src/game/isoTrial';

interface Job { floor: number; seed: string; boss?: boolean }
interface Res { floor: number; ratio: number; win: boolean; dead: number; size: number; time: number; capped: boolean; kills: number; total: number; peak: number; ms: number }

function natRarity(r: Rng): number {
  let x = r.next() * 100;
  for (let i = 0; i < RARITY_ODDS.length; i++) { x -= RARITY_ODDS[i]; if (x < 0) return i; }
  return 0;
}
function arrangeSlots(ids: string[]): number[] {
  const front = [0, 1], back = [2, 3, 4];
  return ids.map(c => (CLASSES[c].range === 'melee' ? front.shift() ?? back.shift() : back.shift() ?? front.shift())!);
}
function gearUp(b: ReturnType<typeof emptyBonus>, classId: string, q: number, plus: number, floor: number, r: Rng) {
  const w = ITEMS.CLASS_WEAPON[classId];
  const worn: ITEMS.Item[] = [];
  for (const slot of ITEMS.SLOTS) {
    if (slot === 'off' && !w.shield) continue;
    let it = ITEMS.rollItem(r, `g-${slot}`, floor, 'elite', slot, q as ITEMS.Quality);
    for (let n = 0; n < 400 && !ITEMS.canEquip(classId, it); n++) it = ITEMS.rollItem(r, `g-${slot}`, floor, 'elite', slot, q as ITEMS.Quality);
    it.plus = plus;
    worn.push(it);
    ITEMS.addItemBonus(b, it);
  }
  ITEMS.addSetBonus(b, worn);
}

/** a team of any strength for floor F (scripts/powerCalib.ts team(), always 5 knights, never pre-hurt) */
export function team(floor: number, seed: string): PartyMember[] {
  const r = new Rng(seedState(`iso-${seed}`));
  const ids = Array.from({ length: 5 }, () => r.pick(SUMMON_POOL));
  const slots = arrangeSlots(ids);
  const lvl = Math.max(1, Math.min(100, Math.round(floor * Math.exp(Math.log(0.3) + r.next() * Math.log(2 / 0.3)))));
  const geared = r.next() < 0.65;
  const q = Math.min(4, Math.floor(r.next() * (1 + floor / 15)));
  const plus = Math.floor(r.next() * Math.min(10, 2 + floor / 8));
  const party: PartyMember[] = ids.map((c, i) => {
    const k = rollKnight(r, c, `u${i}`, natRarity(r), lvl);
    const bonus = emptyBonus();
    if (geared) gearUp(bonus, c, q, plus, Math.max(1, Math.round(floor * (0.6 + r.next() * 0.5))), r);
    return { knight: k, slot: slots[i], bonus };
  });
  for (const m of party) applySynergies(m.bonus!, ids);
  return party;
}

/** the band the tower shows for this floor's lane fight with this party */
function towerRatio(party: PartyMember[], floor: number, seed: string): number {
  const st = stretchOf(floor);
  const l = ((floor - 1) % 10) + 1;
  const enc = l === 5 ? st.miniBoss : l === 10 ? st.bigBoss : (st.enc[l] ?? st.enc[1])[0];
  return checkBattle(createBattle(party, ENCOUNTERS.find(e => e.id === enc)!, floor, seed)).ratio;
}

function run(j: Job): Res {
  const party = team(j.floor, j.seed);
  const ratio = towerRatio(party, j.floor, j.seed);
  const s = isoBattle(party, j.floor, `bal-${j.seed}`, j.boss === undefined ? {} : { boss: j.boss });
  let peak = 0, ticks = 0;
  const t0 = performance.now();
  while (s.phase !== 'done' && ticks < (FIELD.limit + 5) * 60) {
    fieldTick(s);
    ticks++;
    if (ticks % 30 === 0) { let n = 0; for (const u of s.units) if (u.alive && u.side === 'e') n++; peak = Math.max(peak, n); }
  }
  const ms = (performance.now() - t0) / Math.max(1, ticks);
  const dead = s.units.filter(u => u.side === 'p' && !u.minion && !u.alive).length;
  return { floor: j.floor, ratio, win: s.result === 'win', dead, size: party.length, time: s.time, capped: s.field.ended === 'time',
    kills: s.field.kills, total: s.field.total, peak, ms };
}

async function runAll(jobs: Job[]): Promise<Res[]> {
  const n = Math.max(1, Math.min(Number(process.env.BAL_WORKERS) || cpus().length, 8));
  const out: Res[] = new Array(jobs.length);
  let next = 0;
  await Promise.all(Array.from({ length: n }, () => new Promise<void>((done, fail) => {
    const w = new Worker(new URL(import.meta.url));
    const feed = () => {
      if (next >= jobs.length) { void w.terminate(); done(); return; }
      const start = next; next = Math.min(jobs.length, next + 4);
      w.postMessage({ start, jobs: jobs.slice(start, next) });
    };
    w.on('message', (m: { start: number; res: Res[] }) => { m.res.forEach((x, i) => (out[m.start + i] = x)); feed(); });
    w.on('error', fail);
    feed();
  })));
  return out;
}
if (!isMainThread) parentPort!.on('message', (m: { start: number; jobs: Job[] }) => parentPort!.postMessage({ start: m.start, res: m.jobs.map(run) }));

const pct = (x: number) => (Number.isFinite(x) ? `${Math.round(x * 100)}%` : '—');
const bandOf = (r: number) => (r >= POWER_BANDS.green ? 'green' : r >= POWER_BANDS.yellow ? 'yellow' : r >= POWER_BANDS.orange ? 'orange' : 'red');

/** ms per tick with 5 knights and `foes` foes standing at once (a single wave of that size, all in at the start) */
function perf(foes: number, floor: number): { ms: number; alive: number } {
  const party = team(floor, 'perf');
  for (const m of party) m.knight.level = Math.max(m.knight.level, floor * 2); // a team that survives the whole measure
  const pool = floorPool(floor);
  const waves: WaveDef[] = [{ groups: [0, 1, 2, 3].map(e => ({ at: 0, edge: e as 0, ids: Array.from({ length: foes / 4 }, (_, i) => pool[i % pool.length]) })) }];
  const s: FieldState = createField(party, waves, floor, 'perf');
  for (let i = 0; i < 120; i++) fieldTick(s); // everyone in and engaged
  let alive = 0;
  for (const u of s.units) if (u.alive && u.side === 'e') alive++;
  const N = 600;
  const t0 = performance.now();
  for (let i = 0; i < N && s.phase !== 'done'; i++) fieldTick(s);
  return { ms: (performance.now() - t0) / N, alive };
}

async function main() {
  const args = process.argv.slice(2);
  const N = Number(args[args.indexOf('--n') + 1]) || 40;
  const floors = args.includes('--floors') ? args[args.indexOf('--floors') + 1].split(',').map(Number) : [1, 10, 20, 40, 80];
  if (args.includes('--perf')) {
    for (const foes of [20, 40, 60, 80]) {
      const p = perf(foes, 20);
      console.log(`perf: 5 knights + ${foes} foes spawned (${p.alive} standing at the start of the measure): ${p.ms.toFixed(3)} ms / tick`);
    }
    return;
  }
  const jobs: Job[] = [];
  // --noboss: waves only, even on boss floors (to see how much of a floor's difficulty is its boss)
  const boss = args.includes('--noboss') ? false : undefined;
  for (const floor of floors) for (let i = 0; i < N; i++) jobs.push({ floor, seed: `${floor}-${i}`, boss });
  const t0 = Date.now();
  const rs = await runAll(jobs);
  console.log(`# Iso arena balance (prototype) — ${rs.length} fights, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  console.log('Band = the tower power bar for that floor\'s lane fight with the same team. downed = knights down at the end (of 5).\n');
  console.log('| floor | band | fights | win | avg downed | any downed | avg time (s) | time-outs | kills / foes | peak foes alive | ms / tick |');
  console.log('|---|---|---|---|---|---|---|---|---|---|---|');
  for (const floor of floors) for (const band of ['green', 'yellow', 'orange', 'red']) {
    const b = rs.filter(r => r.floor === floor && bandOf(r.ratio) === band);
    if (!b.length) continue;
    const avg = (f: (r: Res) => number) => b.reduce((n, r) => n + f(r), 0) / b.length;
    console.log(`| ${floor}${isBossFloor(floor) && boss !== false ? ' (boss)' : ''} | ${band} | ${b.length} | ${pct(avg(r => +r.win))} | ${avg(r => r.dead).toFixed(1)} | ${pct(avg(r => +(r.dead > 0)))} | ${avg(r => r.time).toFixed(0)} | ${b.filter(r => r.capped).length} | ${avg(r => r.kills).toFixed(0)} / ${avg(r => r.total).toFixed(0)} | ${Math.max(...b.map(r => r.peak))} | ${avg(r => r.ms).toFixed(3)} |`);
  }
  console.log('\n| band | fights | win | avg downed |\n|---|---|---|---|');
  for (const band of ['green', 'yellow', 'orange', 'red']) {
    const b = rs.filter(r => bandOf(r.ratio) === band);
    if (b.length) console.log(`| ${band} | ${b.length} | ${pct(b.filter(r => r.win).length / b.length)} | ${(b.reduce((n, r) => n + r.dead, 0) / b.length).toFixed(1)} |`);
  }
}
if (isMainThread) void main();
