/**
 * Calibration of the power bar (core/powerCheck.ts POWER_BANDS), opt-in, never part of `vitest run`.
 *
 *   npm run power-calib -- [--n 60] [--json out.json]
 *
 * Same conventions as scripts/balance.ts (vite SSR bundle, worker threads, the real createBattle / simulate
 * path with the tower's party building and family synergies). For sample floors and every fight kind
 * (regular, elite at tier +4, mini-boss, big boss) it fields teams of every strength (natural-mix rarity,
 * level from 0.3x to 2x the floor, with and without typical gear, some carrying damage from earlier floors),
 * reads the power check of the battle before it runs, then runs it and records the result:
 *   win        the party won
 *   death      at least one knight ended the fight dead (in the tower that knight is gone for good; a loss is a wipe)
 * and prints win / death rates by power ratio (team ÷ enemy), overall and per fight kind, plus the thresholds
 * the data suggests: green = the lowest ratio from which every bin wins >= 95% with deaths <= 10%,
 * red = below the highest ratio under which every bin wins < 50%.
 */
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { cpus } from 'node:os';
import { writeFileSync } from 'node:fs';
import { createBattle, emptyBonus, simulate, type PartyMember } from '../src/core/battle';
import { CLASSES, ENCOUNTERS } from '../src/core/data';
import { rollKnight } from '../src/core/knight';
import { RARITY_ODDS, SUMMON_POOL } from '../src/core/meta';
import { Rng, seedState } from '../src/core/rng';
import { applySynergies } from '../src/core/synergy';
import * as ITEMS from '../src/core/items';
import { ARENA, createPvp, snapOf } from '../src/core/arena';
import { ARENA_BANDS, checkBattle, POWER_BANDS } from '../src/core/powerCheck';
import { stretchOf } from '../src/game/stretches';

type Kind = 'battle' | 'elite' | 'mini' | 'big' | 'arena';
interface Job { floor: number; kind: Kind; seed: string }
interface Res { floor: number; kind: Kind; ratio: number; win: boolean; death: boolean; dead: number }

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

/** a team of any strength for floor F: what a player of that progress might field */
function team(j: Job): { party: PartyMember[]; hurt: number[] } {
  const r = new Rng(seedState(`calib-${j.seed}`));
  const size = r.next() < 0.15 ? 3 + Math.floor(r.next() * 2) : 5;
  const ids = Array.from({ length: size }, () => r.pick(SUMMON_POOL));
  const slots = arrangeSlots(ids);
  // level: 0.3x .. 2x the floor (log-uniform), capped
  const lvl = Math.max(1, Math.min(100, Math.round(j.floor * Math.exp(Math.log(0.3) + r.next() * Math.log(2 / 0.3)))));
  const geared = r.next() < 0.65;
  const q = Math.min(4, Math.floor(r.next() * (1 + j.floor / 15)));
  const plus = Math.floor(r.next() * Math.min(10, 2 + j.floor / 8));
  const hurt = r.next() < 0.25; // carrying damage from earlier floors
  const party: PartyMember[] = ids.map((c, i) => {
    const k = rollKnight(r, c, `u${i}`, natRarity(r), lvl);
    const bonus = emptyBonus();
    if (geared) gearUp(bonus, c, q, plus, Math.max(1, Math.round(j.floor * (0.6 + r.next() * 0.5))), r);
    return { knight: k, slot: slots[i], bonus };
  });
  for (const m of party) applySynergies(m.bonus!, ids);
  return { party, hurt: party.map(() => (hurt ? 0.35 + r.next() * 0.6 : 1)) };
}

function run(j: Job): Res {
  if (j.kind === 'arena') {
    // two teams of the same progress (floor j.floor) but any strength; the attacker is the left side
    const a = snapOf(team({ ...j, seed: j.seed + 'a' }).party), d = snapOf(team({ ...j, seed: j.seed + 'd' }).party);
    const s = createPvp(a, d, `calib-pvp-${j.seed}`);
    simulate(s, ARENA.fight.limit + 5);
    return { floor: j.floor, kind: j.kind, ratio: a.power / Math.max(1, d.power), win: s.result === 'win', death: false, dead: 0 };
  }
  const st = stretchOf(j.floor);
  const l = ((j.floor - 1) % 10) + 1;
  const r = new Rng(seedState(`enc-${j.seed}`));
  const enc = j.kind === 'mini' ? st.miniBoss : j.kind === 'big' ? st.bigBoss : r.pick(st.enc[l] ?? st.enc[1]);
  const tier = j.kind === 'elite' ? j.floor + 4 : j.floor;
  const { party, hurt } = team(j);
  // carried damage: HP as a share of the knight's full HP (full HP read from a first build of the battle)
  const probe = createBattle(party, ENCOUNTERS.find(e => e.id === enc)!, tier, `calib-${j.seed}`);
  party.forEach((m, i) => { if (hurt[i] < 1) m.hp = Math.max(1, Math.floor(probe.units.find(u => u.id === `p${m.slot}`)!.maxHp * hurt[i])); });
  const s = createBattle(party, ENCOUNTERS.find(e => e.id === enc)!, tier, `calib-${j.seed}`);
  const c = checkBattle(s);
  simulate(s);
  const dead = s.units.filter(u => u.side === 'p' && !u.minion && !u.alive).length;
  return { floor: j.floor, kind: j.kind, ratio: c.ratio, win: s.result === 'win', death: dead > 0, dead };
}

async function runAll(jobs: Job[]): Promise<Res[]> {
  const n = Math.max(1, Math.min(Number(process.env.BAL_WORKERS) || cpus().length, 8));
  const out: Res[] = new Array(jobs.length);
  let next = 0;
  await Promise.all(Array.from({ length: n }, () => new Promise<void>((done, fail) => {
    const w = new Worker(new URL(import.meta.url));
    const feed = () => {
      if (next >= jobs.length) { void w.terminate(); done(); return; }
      const start = next; next = Math.min(jobs.length, next + 16);
      w.postMessage({ start, jobs: jobs.slice(start, next) });
    };
    w.on('message', (m: { start: number; res: Res[] }) => { m.res.forEach((x, i) => (out[m.start + i] = x)); feed(); });
    w.on('error', fail);
    feed();
  })));
  return out;
}
if (!isMainThread) parentPort!.on('message', (m: { start: number; jobs: Job[] }) => parentPort!.postMessage({ start: m.start, res: m.jobs.map(run) }));

// ------------------------------------------------------------------ report
const EDGES = [0, 0.4, 0.5, 0.6, 0.65, 0.7, 0.75, 0.8, 0.85, 0.9, 0.95, 1.0, 1.05, 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.75, 2, 2.5, 3, Infinity];
const pct = (x: number) => (Number.isFinite(x) ? `${Math.round(x * 100)}%` : '—');
function bins(rs: Res[]) {
  return EDGES.slice(0, -1).map((lo, i) => {
    const hi = EDGES[i + 1];
    const b = rs.filter(r => r.ratio >= lo && r.ratio < hi);
    return { lo, hi, n: b.length, win: b.filter(r => r.win).length / b.length, death: b.filter(r => r.death).length / b.length };
  });
}
function table(title: string, rs: Res[]) {
  console.log(`\n### ${title} (n=${rs.length})\n\n| ratio | n | win | death (any knight) | band now |\n|---|---|---|---|---|`);
  for (const b of bins(rs)) if (b.n) {
    const mid = Number.isFinite(b.hi) ? (b.lo + b.hi) / 2 : b.lo + 0.1;
    const band = mid >= POWER_BANDS.green ? 'green' : mid >= POWER_BANDS.yellow ? 'yellow' : mid >= POWER_BANDS.orange ? 'orange' : 'red';
    console.log(`| ${b.lo.toFixed(2)}–${Number.isFinite(b.hi) ? b.hi.toFixed(2) : '∞'} | ${b.n} | ${pct(b.win)} | ${pct(b.death)} | ${band} |`);
  }
}
function bandStats(rs: Res[]) {
  const out: Record<string, { n: number; win: number; death: number }> = {};
  for (const band of ['green', 'yellow', 'orange', 'red'] as const) {
    const b = rs.filter(r => (r.ratio >= POWER_BANDS.green ? 'green' : r.ratio >= POWER_BANDS.yellow ? 'yellow' : r.ratio >= POWER_BANDS.orange ? 'orange' : 'red') === band);
    out[band] = { n: b.length, win: b.filter(r => r.win).length / b.length, death: b.filter(r => r.death).length / b.length };
  }
  return out;
}
function suggest(rs: Res[]) {
  const bs = bins(rs).filter(b => b.n >= 20);
  let green = Infinity;
  for (let i = bs.length - 1; i >= 0; i--) { if (bs[i].win >= 0.95 && bs[i].death <= 0.1) green = bs[i].lo; else break; }
  let red = 0;
  for (const b of bs) { if (b.win < 0.5) red = b.hi; else break; }
  return { green, red };
}

async function main() {
  const args = process.argv.slice(2);
  const N = Number(args[args.indexOf('--n') + 1]) || 60;
  const json = args.includes('--json') ? args[args.indexOf('--json') + 1] : undefined;
  const points: [number, Kind][] = [
    [1, 'battle'], [2, 'battle'], [3, 'elite'], [5, 'mini'], [6, 'battle'], [8, 'elite'], [10, 'big'],
    [13, 'battle'], [15, 'mini'], [17, 'elite'], [20, 'big'], [24, 'battle'], [28, 'elite'], [30, 'big'], [35, 'mini'],
    [37, 'battle'], [40, 'big'], [46, 'elite'], [52, 'battle'], [55, 'mini'], [60, 'big'], [68, 'battle'], [80, 'big'],
  ];
  const jobs: Job[] = [];
  if (args.includes('--arena')) {
    for (const floor of [12, 20, 30, 45, 60]) for (let i = 0; i < N * 2; i++) jobs.push({ floor, kind: 'arena', seed: `${floor}-arena-${i}` });
    const rs = await runAll(jobs);
    console.log(`# Arena power calibration — ${rs.length} fights (information only), bands now green ≥ ${ARENA_BANDS.green}, yellow ≥ ${ARENA_BANDS.yellow}, orange ≥ ${ARENA_BANDS.orange}`);
    console.log('\n| ratio (attacker ÷ defender power) | n | attacker win |\n|---|---|---|');
    for (const b of bins(rs)) if (b.n) console.log(`| ${b.lo.toFixed(2)}–${Number.isFinite(b.hi) ? b.hi.toFixed(2) : '∞'} | ${b.n} | ${pct(b.win)} |`);
    for (const band of ['green', 'yellow', 'orange', 'red'] as const) {
      const x = rs.filter(r => (r.ratio >= ARENA_BANDS.green ? 'green' : r.ratio >= ARENA_BANDS.yellow ? 'yellow' : r.ratio >= ARENA_BANDS.orange ? 'orange' : 'red') === band);
      console.log(`${band}: n=${x.length} attacker win ${pct(x.filter(r => r.win).length / x.length)}`);
    }
    return;
  }
  for (const [floor, kind] of points) for (let i = 0; i < N; i++) jobs.push({ floor, kind, seed: `${floor}-${kind}-${i}` });
  const t0 = Date.now();
  const rs = await runAll(jobs);
  console.log(`# Power bar calibration — ${rs.length} fights, ${((Date.now() - t0) / 1000).toFixed(0)} s, bands now green ≥ ${POWER_BANDS.green}, yellow ≥ ${POWER_BANDS.yellow}, orange ≥ ${POWER_BANDS.orange}`);
  table('All fights', rs);
  for (const k of ['battle', 'elite', 'mini', 'big'] as Kind[]) table(`Kind: ${k}`, rs.filter(r => r.kind === k));
  for (const [lo, hi] of [[1, 10], [11, 30], [31, 50], [51, 80]]) table(`Floors ${lo}-${hi}`, rs.filter(r => r.floor >= lo && r.floor <= hi));
  const bs = bandStats(rs);
  console.log('\n### By band (current thresholds)\n\n| band | fights | win | death |\n|---|---|---|---|');
  for (const [b, v] of Object.entries(bs)) console.log(`| ${b} | ${v.n} | ${pct(v.win)} | ${pct(v.death)} |`);
  console.log('\n### Per kind, by band\n\n| kind | green win / death | yellow | orange | red |\n|---|---|---|---|---|');
  for (const k of ['battle', 'elite', 'mini', 'big'] as Kind[]) {
    const v = bandStats(rs.filter(r => r.kind === k));
    console.log(`| ${k} | ${['green', 'yellow', 'orange', 'red'].map(b => `${pct(v[b].win)} / ${pct(v[b].death)} (n=${v[b].n})`).join(' | ')} |`);
  }
  const sg = suggest(rs);
  console.log(`\nSuggested from all fights: green ≥ ${sg.green}, red < ${sg.red}`);
  for (const k of ['battle', 'elite', 'mini', 'big'] as Kind[]) { const s = suggest(rs.filter(r => r.kind === k)); console.log(`  ${k}: green ≥ ${s.green}, red < ${s.red}`); }
  if (json) writeFileSync(json, JSON.stringify(rs));
}
if (isMainThread) void main();
