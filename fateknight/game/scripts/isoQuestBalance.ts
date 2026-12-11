/**
 * Iso escort quest balance (core/field/escort.ts, quest type 'guard'), opt-in, never part of `vitest run`.
 *
 *   npm run iso-quest-balance -- [--floors 10,20,40] [--n 30] [--set TYPE_MUL.guard=0.6]
 *       win % per rank for escort writs generated exactly as the board would (game/quests.ts genSpec), fought by a
 *       natural-mix party at level = highest floor (summon-odds rarity, no gear, no Fate, family synergies on) that
 *       obeys the writ's team conditions (the same party as scripts/questBalance.ts). Target as every quest type:
 *       D 90 / C 75 / B 60 / A 40 / S 20 / SS 5-10. Split by form (convoy / hold), with time, cart HP left, knights down.
 *
 *   npm run iso-quest-balance -- --bands [--n 40] [--json out.json]
 *       the power bar (game/powerGate.ts questCheck): teams of every strength (level 0.4x-2x the writ's floor, natural
 *       rarity, with and without typical gear, as scripts/powerCalib.ts) against lane writs and escort writs of every
 *       rank on sample floors. For each fight it reads the check before the fight and records the result:
 *         win   the quest was won        fell   at least one knight went down (quests injure, never kill)
 *       and prints, by band, win / fell rates for lane quests and for escorts with ESCORT.power as set, plus the share
 *       ESCORT.power that brings the escort's bands closest to the lane quests' (the band thresholds never move).
 */
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { cpus } from 'node:os';
import { writeFileSync } from 'node:fs';
import { emptyBonus, type PartyMember } from '../src/core/battle';
import { CLASSES } from '../src/core/data';
import { rollKnight } from '../src/core/knight';
import { RARITY_ODDS, SUMMON_POOL } from '../src/core/meta';
import { Rng, seedState } from '../src/core/rng';
import { applySynergies } from '../src/core/synergy';
import * as ITEMS from '../src/core/items';
import { bandOf, checkPowers, sidePower } from '../src/core/powerCheck';
import { createQuestBattle, isFieldQuest, isHealer, maxTeam, questSimulate, type MissionType, type QuestSpec } from '../src/core/questBattle';
import { ESCORT, escortFoePower, cartLeft } from '../src/core/field/escort';
import { genSpec, GUARD_RANK_MUL, RANKS, RANK_MUL, TYPE_MUL } from '../src/game/quests';
import { questStateCheck } from '../src/game/powerGate';

const LANE: MissionType[] = ['hunt', 'boss', 'escort', 'hold', 'restrict', 'twin', 'duel', 'ritual', 'cart'];
interface Job { kind: 'rank' | 'band'; floor: number; level: number; rank: number; type: MissionType; seed: string; sets: string[] }
interface Res { win: boolean; time: number; why: string; fell: number; mode?: string; left?: number; ratio?: number; raw?: number; team?: number; foe?: number }

function natRarity(r: Rng): number {
  let x = r.next() * 100;
  for (let i = 0; i < RARITY_ODDS.length; i++) { x -= RARITY_ODDS[i]; if (x < 0) return i; }
  return 0;
}
function applySets(sets: string[]) {
  for (const kv of sets) {
    const [path, v] = kv.split('=');
    const [obj, key] = path.split('.');
    const o = ({ RANK_MUL, GUARD_RANK_MUL, TYPE_MUL, ESCORT } as unknown as Record<string, Record<string, number>>)[obj];
    if (o) o[key] = Number(v);
  }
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

/** a party that obeys the writ's team rules: natural mix at `level` (rank runs), or any strength (band runs) */
function partyFor(spec: QuestSpec, j: Job, r: Rng): PartyMember[] {
  const c = spec.cond;
  let pool = SUMMON_POOL.filter(id => (!c.families || c.families.includes(CLASSES[id].family)) && (!c.noHealer || !isHealer(id)));
  if (!pool.length) pool = SUMMON_POOL;
  const n = maxTeam(spec);
  const ids = Array.from({ length: n }, () => r.pick(pool));
  const melee = ids.filter(id => CLASSES[id].range === 'melee'), ranged = ids.filter(id => CLASSES[id].range !== 'melee');
  const slots = [0, 1, 2, 3, 4].filter(s => s !== spec.ward?.slot);
  const front = slots.filter(s => s < 2), back = slots.filter(s => s >= 2);
  const band = j.kind === 'band';
  const lvl = band ? Math.max(1, Math.min(100, Math.round(j.floor * Math.exp(Math.log(0.4) + r.next() * Math.log(2 / 0.4))))) : j.level;
  const geared = band && r.next() < 0.65;
  const q = Math.min(4, Math.floor(r.next() * (1 + j.floor / 15)));
  const plus = Math.floor(r.next() * Math.min(10, 2 + j.floor / 8));
  const party: PartyMember[] = [];
  const place = (id: string, slot: number | undefined, i: number) => {
    if (slot === undefined) return;
    let rar = natRarity(r);
    if (c.rarityMax !== undefined) rar = Math.min(rar, c.rarityMax);
    const k = rollKnight(r, id, `u${i}`, rar, c.fixedLevel ?? lvl);
    const bonus = emptyBonus();
    if (geared) gearUp(bonus, id, q, plus, Math.max(1, Math.round(j.floor * (0.6 + r.next() * 0.5))), r);
    party.push({ knight: k, slot, bonus });
  };
  melee.forEach((id, i) => place(id, front.shift() ?? back.shift(), i));
  ranged.forEach((id, i) => place(id, back.shift() ?? front.shift(), 10 + i));
  const cls = party.map(m => m.knight.classId);
  for (const m of party) applySynergies(m.bonus!, cls);
  return party;
}

function run(j: Job): Res {
  applySets(j.sets);
  const r = new Rng(seedState(`iqb-${j.seed}`));
  const fams = [...new Set(SUMMON_POOL.map(c => CLASSES[c].family))];
  const { spec } = genSpec(r, { seed: j.seed, floor: j.floor, families: fams }, j.type, j.rank, j.rank >= 3);
  const party = partyFor(spec, j, r);
  const s = createQuestBattle(spec, party, j.seed);
  let ratio: number | undefined, raw: number | undefined, team: number | undefined, foe: number | undefined;
  if (j.kind === 'band') {
    if (isFieldQuest(s)) { team = sidePower(s, 'p'); foe = escortFoePower(s); raw = team / Math.max(1, foe); ratio = checkPowers(team, foe * ESCORT.power, 'quest').ratio; }
    else ratio = questStateCheck(s).ratio;
  }
  questSimulate(s, 900);
  const fell = s.units.filter(u => u.side === 'p' && u.knightUuid && !u.alive).length;
  return { win: !!s.quest.done?.won, time: s.time, why: s.quest.done?.why ?? '', fell, mode: spec.field?.mode, left: isFieldQuest(s) ? cartLeft(s) : undefined, ratio, raw, team, foe };
}

async function runAll(jobs: Job[]): Promise<Res[]> {
  const n = Math.max(1, Math.min(Number(process.env.BAL_WORKERS) || cpus().length, 8));
  const out: Res[] = new Array(jobs.length);
  let next = 0;
  await Promise.all(Array.from({ length: n }, () => new Promise<void>((done, fail) => {
    const w = new Worker(new URL(import.meta.url));
    const feed = () => {
      if (next >= jobs.length) { void w.terminate(); done(); return; }
      const start = next; next = Math.min(jobs.length, next + 6);
      w.postMessage({ start, jobs: jobs.slice(start, next) });
    };
    w.on('message', (m: { start: number; res: Res[] }) => { m.res.forEach((x, i) => (out[m.start + i] = x)); feed(); });
    w.on('error', fail);
    feed();
  })));
  return out;
}
if (!isMainThread) parentPort!.on('message', (m: { start: number; jobs: Job[] }) => parentPort!.postMessage({ start: m.start, res: m.jobs.map(run) }));

const arg = (k: string) => { const i = process.argv.indexOf(k); return i >= 0 ? process.argv[i + 1] : undefined; };
const pc = (x: number) => (Number.isFinite(x) ? `${Math.round(x * 100)}%` : '—');
const BANDS = ['green', 'yellow', 'orange', 'red'] as const;

function bandTable(rs: Res[], ratio: (x: Res) => number) {
  const out: Record<string, { n: number; win: number; fell: number }> = {};
  for (const b of BANDS) {
    const x = rs.filter(r => bandOf(ratio(r)) === b);
    out[b] = { n: x.length, win: x.filter(r => r.win).length / x.length, fell: x.filter(r => r.fell > 0).length / x.length };
  }
  return out;
}

async function main() {
  const sets: string[] = [];
  for (let i = 0; i < process.argv.length; i++) if (process.argv[i] === '--set') sets.push(process.argv[i + 1]);
  applySets(sets);
  const t0 = Date.now();
  if (process.argv.includes('--bands')) {
    const N = Number(arg('--n') ?? 40);
    const floors = (arg('--floors') ?? '8,15,25,40,60').split(',').map(Number);
    const jobs: Job[] = [];
    for (const floor of floors) for (let rank = 0; rank < 6; rank++) {
      for (let k = 0; k < N; k++) jobs.push({ kind: 'band', floor, level: floor, rank, type: 'guard', seed: `b-${floor}-${rank}-g-${k}`, sets });
      for (let k = 0; k < Math.ceil(N / 2); k++) for (const type of LANE) if ((k + LANE.indexOf(type)) % 3 === 0) jobs.push({ kind: 'band', floor, level: floor, rank, type, seed: `b-${floor}-${rank}-${type}-${k}`, sets });
    }
    const res = await runAll(jobs);
    const guard = res.filter((_, i) => jobs[i].type === 'guard'), lane = res.filter((_, i) => jobs[i].type !== 'guard');
    console.log(`# Quest power bar: ${res.length} fights (${lane.length} lane, ${guard.length} escort) in ${((Date.now() - t0) / 1000).toFixed(0)} s, ESCORT.power ${ESCORT.power}`);
    const L = bandTable(lane, r => r.ratio!), G = bandTable(guard, r => r.ratio!);
    console.log('\n| band | lane quests: fights / win / a knight fell | escorts (แบบลาน): fights / win / a knight fell |\n|---|---|---|');
    for (const b of BANDS) console.log(`| ${b} | ${L[b].n} / ${pc(L[b].win)} / ${pc(L[b].fell)} | ${G[b].n} / ${pc(G[b].win)} / ${pc(G[b].fell)} |`);
    for (const mode of ['convoy', 'hold']) {
      const M = bandTable(guard.filter(r => r.mode === mode), r => r.ratio!);
      console.log(`  ${mode.padEnd(6)} ${BANDS.map(b => `${b} ${M[b].n}: ${pc(M[b].win)} / ${pc(M[b].fell)}`).join(' | ')}`);
    }
    // the share that matches the lane's per-band win and fall rates best (weighted by the lane band's size)
    let best = { k: ESCORT.power, err: Infinity };
    for (let k = 0.08; k <= 1.2001; k += 0.01) {
      const T = bandTable(guard, r => r.raw! / k);
      let err = 0;
      for (const b of BANDS) if (T[b].n >= 8 && L[b].n) err += (Math.pow(T[b].win - L[b].win, 2) + 0.5 * Math.pow(T[b].fell - L[b].fell, 2)) * Math.sqrt(T[b].n);
      // a band with no escorts in it is no use: punish shares that empty one
      for (const b of BANDS) if (T[b].n < 8) err += 0.5;
      if (err < best.err) best = { k: Math.round(k * 100) / 100, err };
    }
    const T = bandTable(guard, r => r.raw! / best.k);
    console.log(`\nbest ESCORT.power ≈ ${best.k}: ${BANDS.map(b => `${b} ${T[b].n}: ${pc(T[b].win)} / ${pc(T[b].fell)}`).join(' | ')}`);
    const json = arg('--json');
    if (json) writeFileSync(json, JSON.stringify({ jobs, res }));
    return;
  }
  const floors = (arg('--floors') ?? '10,20,40').split(',').map(Number);
  const N = Number(arg('--n') ?? 30);
  const jobs: Job[] = [];
  for (const floor of floors) for (let rank = 0; rank < 6; rank++) for (let k = 0; k < N; k++) jobs.push({ kind: 'rank', floor, level: floor, rank, type: 'guard', seed: `${floor}-${rank}-guard-${k}`, sets });
  const res = await runAll(jobs);
  console.log(`${jobs.length} escort fights in ${((Date.now() - t0) / 1000).toFixed(0)} s (TYPE_MUL.guard ${TYPE_MUL.guard}, GUARD_RANK_MUL ${GUARD_RANK_MUL.join('/')})`);
  const by = (f: (j: Job, r: Res) => boolean) => res.filter((x, i) => f(jobs[i], x));
  const win = (xs: Res[]) => (xs.length ? `${Math.round((100 * xs.filter(x => x.win).length) / xs.length)}%` : '—');
  console.log('\nwin % per rank          ' + RANKS.map(r => r.padStart(4)).join(' '));
  for (const floor of floors) console.log(`floor ${String(floor).padEnd(3)}               ${RANKS.map((_, ri) => win(by(j => j.floor === floor && j.rank === ri)).padStart(4)).join(' ')}`);
  for (const mode of ['convoy', 'hold']) console.log(`${mode.padEnd(23)} ${RANKS.map((_, ri) => win(by((j, x) => x.mode === mode && j.rank === ri)).padStart(4)).join(' ')}`);
  console.log(`all                     ${RANKS.map((_, ri) => win(by(j => j.rank === ri)).padStart(4)).join(' ')}`);
  const avg = (xs: Res[], f: (x: Res) => number) => (xs.length ? xs.reduce((a, x) => a + f(x), 0) / xs.length : 0);
  for (const mode of ['convoy', 'hold']) {
    const xs = by((_, x) => x.mode === mode);
    console.log(`${mode}: ${xs.length} fights, avg ${Math.round(avg(xs, x => x.time))} s, cart HP left on a win ${pc(avg(xs.filter(x => x.win), x => x.left ?? 0))}, a knight fell in ${pc(xs.filter(x => x.fell).length / xs.length)}, clean (≥${ESCORT.clean * 100}%) wins ${pc(xs.filter(x => x.win && (x.left ?? 0) >= ESCORT.clean).length / Math.max(1, xs.filter(x => x.win).length))}`);
  }
  const why = new Map<string, number>();
  for (const x of res) if (!x.win) why.set(x.why, (why.get(x.why) ?? 0) + 1);
  console.log('losses by reason: ' + [...why.entries()].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(' | '));
}
if (isMainThread) void main();
