/**
 * Depth harness (opt-in, never part of `vitest run`): how the tower plays past floor 40 for a party that has hit the
 * level cap (HANDOFF 9.12).
 *
 *   npm run depth -- [--n 60] [--level 100] [--gear none|fair|owner|good|full] [--floors "normal=98,118 big=100,120 mini=95,125"]
 *                    [--team owner|ref] [--set DEPTH_CURVE.3.2=1.8 ...] [--json out.json] [--trace big:100 [--seed s]]
 *
 * The party is the owner's: 2 tanks (rarity Common), 2 Legendary damage dealers, 1 Epic healer, every skill at Lv.5
 * with its branches picked (seeded per knight), gear by --gear (fair = incomplete mid-quality gear, the owner's
 * ~28,500 power at Lv.100). Fights go through the tower's own path (game/tower.ts depthEncounter + createBattle at
 * the floor). Prints per floor: win rate, mean fight time, mean share of the party's max HP left (winners) and how
 * many knights fell.
 */
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { cpus } from 'node:os';
import { writeFileSync } from 'node:fs';
import { BOSS_WALL, createBattle, emptyBonus, enemyStatFactor, REPEAT, simulate, TUNE, type PartyMember } from '../src/core/battle';
import { BOSS_DEPTH, CHIEF, CROWD, DEPTH_CURVE, NORMAL_BLOCK, NORMAL_TILT, RETINUE_STEPS, WARD_STEPS } from '../src/core/depth';
import { MOB_DEEP, MOB_FAMILIES, MOB_STAGGER, MOB_STEPS } from '../src/core/mobs';
import { CLASSES, ENCOUNTERS, ENEMIES, MINIONS, type EncounterDef } from '../src/core/data';
import { rollKnight, type SkillProg } from '../src/core/knight';
import { Rng, seedState } from '../src/core/rng';
import { applySynergies } from '../src/core/synergy';
import * as ITEMS from '../src/core/items';
import { sidePower } from '../src/core/powerCheck';
import { stretchOf } from '../src/game/stretches';
import { depthEncounter } from '../src/game/depth';

type Kind = 'normal' | 'elite' | 'mini' | 'big';
interface GearSpec { q: number; plus: number; floor: number; slots: number; set?: boolean }
interface Job { kind: Kind; floor: number; level: number; gear: GearSpec | null; team: 'owner' | 'ref'; seed: string }
interface Res { out: boolean; win: boolean; time: number; left: number; dead: number; power: number; foe: number }

const GEARS: Record<string, GearSpec | null> = {
  none: null,
  fair: { q: 2, plus: 3, floor: 50, slots: 4 },
  owner: { q: 3, plus: 9, floor: 80, slots: 6 },
  good: { q: 3, plus: 6, floor: 70, slots: 6 },
  full: { q: 4, plus: 9, floor: 80, slots: 6 },
};
const OWNER: [string, number][] = [['K003', 0], ['K008', 0], ['K064', 4], ['K023', 4], ['K031', 3]];
const REF: [string, number][] = [['K003', 2], ['K001', 2], ['K031', 2], ['K021', 2], ['K062', 2]];

function arrangeSlots(ids: string[]): number[] {
  const front = [0, 1], back = [2, 3, 4];
  return ids.map(c => (CLASSES[c].range === 'melee' ? front.shift() ?? back.shift() : back.shift() ?? front.shift())!);
}
function gearUp(b: ReturnType<typeof emptyBonus>, classId: string, g: GearSpec, r: Rng) {
  const w = ITEMS.CLASS_WEAPON[classId];
  const worn: ITEMS.Item[] = [];
  let n = 0;
  for (const slot of ITEMS.SLOTS) {
    if (slot === 'off' && !w.shield) continue;
    if (n++ >= g.slots) break;
    let it = ITEMS.rollItem(r, `g-${slot}`, g.floor, 'elite', slot, g.q as ITEMS.Quality);
    for (let k = 0; k < 400 && !ITEMS.canEquip(classId, it); k++) it = ITEMS.rollItem(r, `g-${slot}`, g.floor, 'elite', slot, g.q as ITEMS.Quality);
    it.plus = g.plus;
    worn.push(it);
    ITEMS.addItemBonus(b, it);
  }
  ITEMS.addSetBonus(b, worn);
}
const picks = (r: Rng): SkillProg => {
  const p = () => (r.next() < 0.5 ? 'A' : 'B') as 'A' | 'B';
  return { s: { lv: 5, b3: p(), b5: p() }, u: { lv: 5, b3: p(), b5: p() } };
};
function team(j: Job): PartyMember[] {
  const r = new Rng(seedState(`depth-${j.seed}`));
  const spec = j.team === 'owner' ? OWNER : REF;
  const ids = spec.map(x => x[0]);
  const slots = arrangeSlots(ids);
  const party = spec.map(([c, rar], i) => {
    const k = rollKnight(r, c, `u${i}`, rar, j.level);
    k.sk = picks(r);
    if (j.team === 'owner') k.growth = 'A'; // keepers the owner trained to the cap: a good growth grade
    const bonus = emptyBonus();
    if (j.gear) gearUp(bonus, c, j.gear, r);
    return { knight: k, slot: slots[i], bonus } as PartyMember;
  });
  for (const m of party) applySynergies(m.bonus!, ids);
  return party;
}
/** the encounter of a fight kind on floor f, as the tower rolls it (floor template: local floors 1-4, 6-9 regular) */
export function encFor(kind: Kind, f: number, seed: string): { enc: EncounterDef; tier: number } {
  const st = stretchOf(f);
  const r = new Rng(seedState(`enc-${seed}`));
  const l = ((f - 1) % 10) + 1;
  let id: string;
  if (kind === 'big') id = st.bigBoss;
  else if (kind === 'mini') id = st.miniBoss;
  else id = r.pick(st.enc[l === 5 || l === 10 ? 8 : l]);
  const base = ENCOUNTERS.find(e => e.id === id)!;
  return { enc: depthEncounter(base, f, kind === 'elite' ? 'elite' : kind === 'normal' ? 'battle' : 'boss', `${seed}-${f}`), tier: kind === 'elite' ? f + 4 : f };
}
function run(j: Job): Res {
  const party = team(j);
  const { enc, tier } = encFor(j.kind, j.floor, j.seed);
  const s = createBattle(party, enc, tier, `d-${j.seed}-${j.floor}`);
  const power = sidePower(s, 'p'), foe = sidePower(s, 'e');
  simulate(s, 240);
  const ps = s.units.filter(u => u.side === 'p' && !u.minion);
  const left = ps.reduce((a, u) => a + Math.max(0, u.hp), 0) / ps.reduce((a, u) => a + u.maxHp, 0);
  return { out: s.result !== 'win' && s.time >= 149.5, win: s.result === 'win', time: s.time, left, dead: ps.filter(u => !u.alive).length, power, foe };
}
async function runAll(jobs: Job[]): Promise<Res[]> {
  const n = Math.max(1, Math.min(Number(process.env.BAL_WORKERS) || cpus().length, 8));
  const out: Res[] = new Array(jobs.length);
  let next = 0;
  await Promise.all(Array.from({ length: n }, () => new Promise<void>((done, fail) => {
    const w = new Worker(new URL(import.meta.url), { workerData: { sets: SETS } });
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
/** --set DEPTH_CURVE.3.2=1.8 CHIEF.hp=3 BOSS_DEPTH.5.1=1.3 BOSS_WALL.B_BLACK_DRAGON.hp=3 ENEMY.CH_THORN_WARDEN.hp=300 ...: try numbers without editing the source */
let SETS: string[] = [];
function applySets(sets: string[]) {
  for (const kv of sets) {
    const [path, v] = kv.split('=');
    const parts = path.split('.');
    let o: Record<string, unknown> = ({ DEPTH_CURVE, NORMAL_BLOCK, NORMAL_TILT, MOB_DEEP, MOB_FAMILIES, MOB_STEPS, MOB_STAGGER, CHIEF, CROWD, BOSS_DEPTH, RETINUE_STEPS, WARD_STEPS, BOSS_WALL, REPEAT, TUNE, ENEMY: ENEMIES, MINION: MINIONS } as Record<string, unknown>)[parts[0]] as Record<string, unknown>;
    for (const k of parts.slice(1, -1)) o = (o[k] ??= {}) as Record<string, unknown>;
    o[parts[parts.length - 1]] = Number(v);
  }
}
if (!isMainThread) {
  applySets((workerData as { sets: string[] }).sets);
  parentPort!.on('message', (m: { start: number; jobs: Job[] }) => parentPort!.postMessage({ start: m.start, res: m.jobs.map(run) }));
}

const pct = (x: number) => `${Math.round(x * 100)}%`;
/** --trace kind:floor: one fight, unit by unit (stats, damage dealt and taken), to see why a floor is easy or hard */
function trace(kind: Kind, f: number, level: number, gear: GearSpec | null, tm: 'owner' | 'ref', seed: string) {
  const j: Job = { kind, floor: f, level, gear, team: tm, seed };
  const party = team(j);
  const { enc, tier } = encFor(kind, f, seed);
  const s = createBattle(party, enc, tier, `d-${seed}-${f}`);
  const row = (u: (typeof s.units)[number]) => `${u.side}${u.slot} ${u.defId.padEnd(18)} hp ${String(u.maxHp).padStart(7)} patk ${String(u.patk).padStart(5)} matk ${String(u.matk).padStart(5)} arm ${String(u.armor).padStart(4)} res ${String(u.resist).padStart(4)} spd ${u.speed}`;
  console.log(`--- ${kind} floor ${f} tier ${tier} (enemy stat factor x${enemyStatFactor(tier).toFixed(2)})`);
  for (const u of s.units) console.log(row(u));
  const ev = simulate(s, 240);
  console.log(`result ${s.result} in ${s.time.toFixed(1)} s`);
  // the moves each foe really made (casts per skill), to see whether a kit is used and how often
  const casts: Record<string, number> = {};
  for (const e of ev) if (e.t === 'cast' && e.unit.startsWith('e')) casts[`${e.unit} ${s.units.find(u => u.id === e.unit)!.defId}: ${e.skill}`] = (casts[`${e.unit} ${s.units.find(u => u.id === e.unit)!.defId}: ${e.skill}`] ?? 0) + 1;
  for (const [k, n] of Object.entries(casts).sort()) console.log(`  cast ${k} x${n}`);
  for (const u of s.units) console.log(`${u.side}${u.slot} ${u.defId.padEnd(18)} dealt ${String(Math.round(u.tally.dmg)).padStart(8)} healed ${String(Math.round(u.tally.heal)).padStart(7)} hp left ${Math.max(0, Math.round(u.hp))}/${u.maxHp} ${u.alive ? '' : 'DEAD'}`);
}
async function main() {
  const args = process.argv.slice(2);
  const arg = (k: string, d: string) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
  if (args.includes('--trace')) {
    const [k, f] = arg('--trace', 'normal:98').split(':');
    trace(k as Kind, Number(f), Number(arg('--level', '100')), GEARS[arg('--gear', 'owner')] ?? null, arg('--team', 'owner') as 'owner' | 'ref', arg('--seed', 't1'));
    return;
  }
  args.forEach((a, i) => { if (a === '--set') SETS.push(args[i + 1]); });
  applySets(SETS);
  if (SETS.length) console.log('overrides:', SETS.join(' '));
  const N = Number(arg('--n', '60'));
  const level = Number(arg('--level', '100'));
  const gearName = arg('--gear', 'owner');
  const tm = arg('--team', 'owner') as 'owner' | 'ref';
  const gear = GEARS[gearName] ?? null;
  const spec: Partial<Record<Kind, number[]>> = {};
  const defaults = 'normal=98,118,148,188,198 big=100,120,150,190,200 mini=95,125,155,185,195';
  for (const part of arg('--floors', defaults).split(/\s+/)) { const [k, v] = part.split('='); spec[k as Kind] = v.split(',').map(Number); }
  const jobs: Job[] = [];
  for (const kind of ['normal', 'elite', 'mini', 'big'] as Kind[]) for (const f of spec[kind] ?? []) for (let i = 0; i < N; i++) jobs.push({ kind, floor: f, level, gear, team: tm, seed: `${kind}${f}-${i}` });
  const t0 = Date.now();
  const rs = await runAll(jobs);
  console.log(`# depth: team ${tm} Lv.${level} gear ${gearName}, n=${N}, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  console.log('| kind | floor | win | fight time | HP left (all) | knights down | party power | foe power | time-outs |\n|---|---|---|---|---|---|---|---|---|');
  let i = 0;
  for (const kind of ['normal', 'elite', 'mini', 'big'] as Kind[]) for (const f of spec[kind] ?? []) {
    const x = rs.slice(i, i + N); i += N;
    const avg = (g: (r: Res) => number) => x.reduce((a, r) => a + g(r), 0) / x.length;
    const wins = x.filter(r => r.win);
    const tw = wins.length ? wins.reduce((a, r) => a + r.time, 0) / wins.length : NaN;
    console.log(`| ${kind} | ${f} | ${pct(wins.length / x.length)} | ${Number.isFinite(tw) ? tw.toFixed(0) + 's' : '-'} | ${pct(avg(r => r.left))} | ${avg(r => r.dead).toFixed(1)} | ${Math.round(avg(r => r.power))} | ${Math.round(avg(r => r.foe))} | ${x.length - wins.length ? Math.round((100 * x.filter(r => r.out).length) / (x.length - wins.length)) + '% of losses' : '-'} |`);
  }
  if (args.includes('--json')) writeFileSync(arg('--json', 'depth.json'), JSON.stringify(rs));
}
if (isMainThread) void main();
