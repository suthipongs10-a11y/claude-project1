/**
 * Balance harness (opt-in, never part of `vitest run`).
 *
 *   npm run balance -- <report> [--n 40] [--json out.json]
 *
 * Bundles itself with vite (SSR build into .balance/) and fans the seeded fights out over worker
 * threads. Every fight goes through the real createBattle / simulate path with the tower's own party
 * building (no gear, no Fate, family synergies on), so what it measures is what the tower plays.
 *
 * Reports
 *   ref       reference party (K003 K001 K031 K021 K062) and natural-mix parties at the floor-10 boss
 *   knights   every knight swapped into the reference party: boss win rate + time to kill, per family
 *   families  mono-family parties (several seeded line-ups per family)
 *             both take --floor F (the big boss of floor F's stretch, with --level) and --fam a,b (only those
 *             families; families also prints one row per line-up; knights --only K005,K028 for just those knights);
 *             families --synfair gives the originals' line-up the mono-family synergies too (kits compared without the 5-of-a-family bonus)
 *   control   melee control knights vs bosses (break / delay) next to a plain damage dealer (--cands K033,K065 to pick)
 *   deep      natural-mix teams with level = floor at every stretch boss, plus rarity 1 / 4 teams
 *   awaken    ★5-awakened low-rarity teams vs one rarity higher at low levels (camp spar)
 *   arena     every family's mono team + mixed teams against each other in the arena fight (core/arena.ts) at an
 *             equal level (default L30 rarity 2 with typical gear; --level / --rarity), win matrix, teams over 65% /
 *             under 35% flagged, and the attacker / defender split (also each team against itself)
 *   bosses    every implemented boss at its intended level (natural mix)
 *   floors    every regular encounter of every stretch on its own floor (natural mix, level = floor)
 *   tower     every mini-boss and big boss from floor 5 (or --from F) to 100 at level = floor (natural mix + ref party),
 *             the content repeats past floor 40 with per-boss repeat scaling (core/battle.ts REPEAT)
 *   gimmick   the stretch minis and the Contract Fiend at level = floor, natural mix split by whether the
 *             boss's counter happened (shield-bearer on the team / stone shattered / twins felled together /
 *             contract torn)
 *   skills    skill levels / branches (core/skilltree.ts): each knight of the skill-tree families swapped into the
 *             reference party at level 1 vs skill Lv5 with every branch combination node by node (paired seeds),
 *             at the floor-10 boss and the floor-40 boss; plus whole parties of tree knights Lv1 vs Lv5 (TREE_PARTIES)
 *   gear      reference party + natural mix at the floor 10/20/30/40 big bosses, with typical gear vs none
 *             (--glvl 0.7: knights at level = floor x 0.7, where gear decides the fight; --gq 1:0 every floor's gear
 *             at quality 1, +0; BAL_WORKERS=2 in the environment caps the worker threads)
 *   all       everything above
 *
 * "natural mix": each knight's rarity is drawn from the summon odds (RARITY_ODDS) and its growth and
 * rolls come from rollKnight, exactly like a pull. Classes for natural-mix parties are drawn from the
 * whole pool and placed melee-front / ranged-back.
 */
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { cpus } from 'node:os';
import { writeFileSync } from 'node:fs';
import { BREAK, CREATURE_RULES, CAPS, createBattle, emptyBonus, FLOOR_SCALE, REPEAT, simulate, STONE, TUNE, TWIN, type PartyMember } from '../src/core/battle';
import { CLASSES, ENCOUNTERS, ENEMIES, MINIONS, SKILLS } from '../src/core/data';
import { rollKnight } from '../src/core/knight';
import { RARITY_ODDS, SUMMON_POOL } from '../src/core/meta';
import { Rng, seedState } from '../src/core/rng';
import { applySynergies } from '../src/core/synergy';
import { applyAwakening } from '../src/core/awakening';
import { createSpar, sparWinner } from '../src/core/spar';
import { stretchOf } from '../src/game/stretches';
import { depthEncounter } from '../src/game/depth';
import { MOB_DEEP, MOB_FAMILIES, MOB_STEPS } from '../src/core/mobs';
import { stageEncounter, TRIAL_STAGES, trialFamilies } from '../src/core/trials';
import { branchesAt, hasTree, TREE_NODES, type SkillProg } from '../src/core/skilltree';
import * as ITEMS from '../src/core/items';
import { ARENA, createPvp, snapOf } from '../src/core/arena';

// ------------------------------------------------------------------ jobs
interface TeamSpec {
  /** class ids in formation order; 'nat' = draw classes from the pool */
  classes: string[] | 'nat';
  level: number;
  /** fixed rarity, or 'nat' = summon odds per knight */
  rarity: number | 'nat';
  awaken?: number;
  /** force a growth grade (trials are tuned for growth B) */
  growth?: 'D' | 'C' | 'B' | 'A' | 'S';
  /** every roll 1.00 (awakening spars: only rarity / stars differ) */
  flat?: boolean;
  /** skill levels / branch picks per class id (core/skilltree.ts) */
  sk?: Record<string, SkillProg>;
  /** typical gear: every usable slot filled with a dropped item of this quality / enhancement (tier from the
   *  fight's floor), rolled from a seeded elite-drop stream; main hands re-rolled until the class can wield them */
  gear?: { q: number; plus: number; floor: number };
  /** family synergies from these class ids instead of the team's own (families --synfair) */
  syn?: string[];
}
interface Job { team: TeamSpec; enc: string; floor: number; seed: string; vs?: TeamSpec;
  /** with `vs`: an arena fight (core/arena.ts createPvp: snapshots, 90 s limit) instead of a camp spar */
  pvp?: boolean;
  /** run the fight the way tower.ts nodeBattle does: floor depth rules (retinue, wards, chiefs) via game/depth.ts */
  tower?: boolean;
  /** class id whose own output (damage + healing) is reported as Res.own */
  focus?: string }
interface Res { win: boolean; time: number; bossLeft: number; breaks?: number; held?: number;
  /** gimmick events by kind (block, stone, shatter, twin, pledge, torn, forfeit, ...) */
  gim?: Record<string, number>;
  /** the party fielded a shield-bearer (taunt knight) */
  taunt?: boolean;
  /** twin fights: the surviving twin's HP share when the first one fell (1 = the first never fell) */
  twinLeft?: number;
  /** the focus knight's damage + healing (its minions included) per second of fight */
  own?: number;
  /** arena: the attacking side (left) won / the fight hit the time limit / exact HP tie (goes to the defender) */
  attWon?: boolean; timeout?: boolean; tie?: boolean }

const REF = ['K003', 'K001', 'K031', 'K021', 'K062'];

function natRarity(r: Rng): number {
  let x = r.next() * 100;
  for (let i = 0; i < RARITY_ODDS.length; i++) { x -= RARITY_ODDS[i]; if (x < 0) return i; }
  return 0;
}

/** melee to the front slots, ranged to the back, keeping the given order otherwise */
export function arrange(ids: string[]): string[] {
  const melee = ids.filter(c => CLASSES[c].range === 'melee');
  const ranged = ids.filter(c => CLASSES[c].range !== 'melee');
  const out: (string | undefined)[] = [undefined, undefined, undefined, undefined, undefined];
  const front = [0, 1], back = [2, 3, 4];
  for (const c of melee) { const s = front.shift() ?? back.shift(); if (s !== undefined) out[s] = c; }
  for (const c of ranged) { const s = back.shift() ?? front.shift(); if (s !== undefined) out[s] = c; }
  return out.filter((x): x is string => !!x);
}

function buildTeam(t: TeamSpec, seed: string): PartyMember[] {
  const r = new Rng(seedState(`team-${seed}`));
  let ids = t.classes === 'nat' ? arrange(Array.from({ length: 5 }, () => r.pick(SUMMON_POOL))) : t.classes;
  const party: PartyMember[] = [];
  // keep formation slots: melee front first (0,1) then back (2,3,4), as arrange() orders them
  const order = arrangeSlots(ids);
  ids.forEach((c, i) => {
    const rarity = t.rarity === 'nat' ? natRarity(r) : t.rarity;
    const k = rollKnight(r, c, `u${i}`, rarity, t.level);
    if (t.growth) k.growth = t.growth;
    if (t.flat) for (const st of Object.keys(k.rolls)) (k.rolls as Record<string, number>)[st] = 1;
    if (t.sk?.[c]) k.sk = t.sk[c];
    const bonus = emptyBonus();
    if (t.awaken) applyAwakening(bonus, k, t.awaken);
    if (t.gear) gearUp(bonus, c, t.gear, `${seed}-${i}`);
    party.push({ knight: k, slot: order[i], bonus });
  });
  ids = party.map(m => m.knight.classId);
  for (const m of party) applySynergies(m.bonus!, t.syn ?? ids);
  return party;
}

/** typical gear for one knight (see TeamSpec.gear); set bonuses too when the items module has them */
function gearUp(b: ReturnType<typeof emptyBonus>, classId: string, g: { q: number; plus: number; floor: number }, seed: string) {
  const r = new Rng(seedState(`gear-${seed}`));
  const w = ITEMS.CLASS_WEAPON[classId];
  const worn: ITEMS.Item[] = [];
  for (const slot of ITEMS.SLOTS) {
    if (slot === 'off' && !w.shield) continue;
    let it = ITEMS.rollItem(r, `g-${slot}`, g.floor, 'elite', slot, g.q as ITEMS.Quality);
    for (let n = 0; n < 400 && !ITEMS.canEquip(classId, it); n++) it = ITEMS.rollItem(r, `g-${slot}`, g.floor, 'elite', slot, g.q as ITEMS.Quality);
    it.plus = g.plus;
    worn.push(it);
    ITEMS.addItemBonus(b, it);
  }
  (ITEMS as unknown as { addSetBonus?: (b: unknown, items: ITEMS.Item[]) => void }).addSetBonus?.(b, worn);
}

/** slot per position for an arranged list: melee take 0,1 then overflow to 2..; ranged take 2,3,4 then 0,1 */
function arrangeSlots(ids: string[]): number[] {
  const front = [0, 1], back = [2, 3, 4];
  const res: number[] = [];
  for (const c of ids) {
    const melee = CLASSES[c].range === 'melee';
    res.push((melee ? front.shift() ?? back.shift() : back.shift() ?? front.shift())!);
  }
  return res;
}

function run(j: Job): Res {
  if (j.vs && j.pvp) {
    // A attacks on even seeds, defends on odd ones (the attacker / defender roles cancel out of A's win rate)
    const swap = /[13579]$/.test(j.seed);
    const a = snapOf(buildTeam(j.team, j.seed)), b = snapOf(buildTeam(j.vs, j.seed));
    const s = createPvp(swap ? b : a, swap ? a : b, `pvp-${j.seed}`);
    simulate(s, ARENA.fight.limit + 5);
    const attWon = s.result === 'win';
    return { win: attWon !== swap, time: s.time, bossLeft: 0, attWon, timeout: s.pvp?.end === 'time', tie: s.pvp?.a === s.pvp?.b };
  }
  if (j.vs) {
    // the same rolls on both sides: only rarity / awakening differ (sides swap every other seed)
    const swap = /[13579]$/.test(j.seed);
    const a = buildTeam(j.team, j.seed), b = buildTeam(j.vs, j.seed);
    const s = createSpar(swap ? b : a, swap ? a : b, j.seed);
    simulate(s);
    return { win: sparWinner(s) === (swap ? 'B' : 'A'), time: s.time, bossLeft: 0 };
  }
  const enc0 = ENCOUNTERS.find(e => e.id === j.enc)!;
  const enc = j.tower ? depthEncounter(enc0, j.floor, 'boss', `fight-${j.seed}`) : enc0;
  const s = createBattle(buildTeam(j.team, j.seed), enc, j.floor, `fight-${j.seed}`);
  const ev = simulate(s);
  const bossIds = new Set(s.units.filter(u => u.boss).map(u => u.id));
  const breaks = ev.filter(e => e.t === 'break' && e.pct >= 100 && bossIds.has(e.unit)).length;
  const boss = s.units.filter(u => u.side === 'e' && u.boss);
  const left = boss.length ? boss.reduce((a, u) => a + Math.max(0, u.hp), 0) / boss.reduce((a, u) => a + u.maxHp, 0) : 0;
  const gim: Record<string, number> = {};
  let twinLeft: number | undefined;
  const lastHp = new Map<string, number>();
  const twins = new Set(boss.filter(u => u.twin).map(u => u.id));
  for (const e of ev) {
    if (e.t === 'gimmick') gim[e.kind] = (gim[e.kind] ?? 0) + 1;
    if (e.t === 'damage' || e.t === 'heal') lastHp.set(e.unit, e.hp);
    if (e.t === 'death' && twins.has(e.unit) && twinLeft === undefined) {
      const o = boss.find(u => u.twin && u.id !== e.unit)!;
      twinLeft = (lastHp.get(o.id) ?? o.maxHp) / o.maxHp;
    }
  }
  if (boss.some(u => u.twin) && twinLeft === undefined) twinLeft = 1;
  const taunt = s.units.some(u => u.side === 'p' && u.taunt);
  let own: number | undefined;
  if (j.focus) {
    const f = s.units.find(u => u.side === 'p' && u.defId === j.focus && !u.minion)!;
    // output per second of the fight (a lost fight is cut short, so totals would mix power with survival)
    own = (f.tally.dmg + f.tally.heal + s.units.filter(u => u.minion?.owner === f.id).reduce((a, u) => a + u.tally.dmg, 0)) / Math.max(1, s.time);
  }
  return { ...(own !== undefined ? { own } : {}), win: s.result === 'win', time: s.time, bossLeft: left, breaks, gim, taunt, ...(twinLeft !== undefined ? { twinLeft } : {}) };
}

// ------------------------------------------------------------------ worker pool
async function runAll(jobs: Job[]): Promise<Res[]> {
  // BAL_WORKERS=2: fewer worker threads on a shared machine
  const n = Math.max(1, Math.min(Number(process.env.BAL_WORKERS) || cpus().length, 8));
  const out: Res[] = new Array(jobs.length);
  let next = 0;
  await Promise.all(Array.from({ length: n }, () => new Promise<void>((done, fail) => {
    const w = new Worker(new URL(import.meta.url), { workerData: { sets: SETS } });
    const feed = () => {
      if (next >= jobs.length) { w.terminate(); done(); return; }
      const start = next; next = Math.min(jobs.length, next + 16);
      w.postMessage({ start, jobs: jobs.slice(start, next) });
    };
    w.on('message', (m: { start: number; res: Res[] }) => { m.res.forEach((r, i) => (out[m.start + i] = r)); feed(); });
    w.on('error', fail);
    feed();
  })));
  return out;
}

/** --set TUNE.bossHp=3 BREAK.sec=2 ENEMY.B_BRIAR_WARDEN.hp=600 REPEAT.B_GRAYFANG.atk=1.1 CLASS.K141.base.STR=9 TIER.stat=0.35: try numbers without editing the source;
 *  --set TREE.K045.s3=curse/seal: try another branch pair at a knight's node (core/skilltree.ts TREE_NODES) */
let SETS: string[] = [];
function applySets(sets: string[]) {
  for (const kv of sets) {
    const [path, v] = kv.split('=');
    const parts = path.split('.');
    if (parts[0] === 'TREE') { (TREE_NODES[parts[1]] ??= {})[parts[2] as 's3'] = v.split('/') as [string, string]; continue; }
    let o: Record<string, unknown> = ({ TUNE, BREAK, FLOOR_SCALE, STONE, TWIN, REPEAT, ENEMY: ENEMIES, SKILL: SKILLS, CLASS: CLASSES, TIER: ITEMS.TIER_CURVE, CRE: CREATURE_RULES, CAPS, MINION: MINIONS, MOB_DEEP, MOB_FAMILIES, MOB_STEPS } as Record<string, unknown>)[parts[0]] as Record<string, unknown>;
    for (const k of parts.slice(1, -1)) o = (o[k] ??= {}) as Record<string, unknown>;
    o[parts[parts.length - 1]] = Number(v);
  }
}
if (!isMainThread) {
  applySets((workerData as { sets: string[] }).sets);
  parentPort!.on('message', (m: { start: number; jobs: Job[] }) => parentPort!.postMessage({ start: m.start, res: m.jobs.map(run) }));
}

// ------------------------------------------------------------------ stats
interface Agg { n: number; win: number; ttk: number; left: number; breaks: number }
function agg(rs: Res[]): Agg {
  const wins = rs.filter(r => r.win);
  return {
    n: rs.length,
    win: wins.length / rs.length,
    ttk: wins.length ? wins.reduce((a, r) => a + r.time, 0) / wins.length : NaN,
    left: rs.reduce((a, r) => a + r.bossLeft, 0) / rs.length,
    breaks: rs.reduce((a, r) => a + (r.breaks ?? 0), 0) / rs.length,
  };
}
const pct = (x: number) => `${Math.round(x * 100)}%`;
const sec = (x: number) => (Number.isFinite(x) ? `${x.toFixed(1)}s` : '—');

let N = 40;
/** --level / --rarity for the knights, families and control reports */
let LEVEL = 10;
let RARITY: number | 'nat' = 2;
const OUT: Record<string, unknown> = {};

function seeds(tag: string, n = N) { return Array.from({ length: n }, (_, i) => `${tag}-${i}`); }

/** `seed`: share seeds between specs (paired comparisons: the same teams and fights, only one thing changed) */
async function batchRaw(specs: { key: string; job: Omit<Job, 'seed'>; seed?: string }[], n = N): Promise<Map<string, Res[]>> {
  const jobs: Job[] = [];
  const keys: string[] = [];
  for (const s of specs) for (const seed of seeds(s.seed ?? s.key, n)) { jobs.push({ ...s.job, seed }); keys.push(s.key); }
  const res = await runAll(jobs);
  const by = new Map<string, Res[]>();
  res.forEach((r, i) => { const k = keys[i]; if (!by.has(k)) by.set(k, []); by.get(k)!.push(r); });
  return by;
}

async function batch(specs: { key: string; job: Omit<Job, 'seed'>; seed?: string }[], n = N): Promise<Map<string, Agg>> {
  const by = await batchRaw(specs, n);
  const m = new Map<string, Agg>();
  for (const [k, v] of by) m.set(k, agg(v));
  return m;
}

const BOSS10 = 'F10_BOSS';
const families = () => {
  const by = new Map<string, string[]>();
  for (const id of SUMMON_POOL) { const f = CLASSES[id].family; by.set(f, [...(by.get(f) ?? []), id]); }
  return by;
};

// ------------------------------------------------------------------ reports
async function reportRef() {
  const pts: [string, TeamSpec, string, number][] = [];
  for (const L of [3, 5, 8, 10, 12]) {
    pts.push([`ref L${L} r2`, { classes: REF, level: L, rarity: 2 }, BOSS10, 10]);
    pts.push([`ref L${L} nat`, { classes: REF, level: L, rarity: 'nat' }, BOSS10, 10]);
    pts.push([`mix L${L} nat`, { classes: 'nat', level: L, rarity: 'nat' }, BOSS10, 10]);
  }
  for (const L of [3, 5, 8]) pts.push([`mix L${L} nat @F5`, { classes: 'nat', level: L, rarity: 'nat' }, 'F5_BOSS', 5]);
  const m = await batch(pts.map(([key, team, enc, floor]) => ({ key, job: { team, enc, floor } })));
  console.log('\n## Floor-10 / floor-5 boss: reference and natural-mix parties\n\n| party | win | ttk | boss HP left |\n|---|---|---|---|');
  for (const [k] of pts) { const a = m.get(k)!; console.log(`| ${k} | ${pct(a.win)} | ${sec(a.ttk)} | ${pct(a.left)} |`); }
  OUT.ref = Object.fromEntries(m);
}

/** the reference member a knight replaces: same role (tank / support / control), else the DPS of its range */
function swapFor(id: string): string {
  const c = CLASSES[id];
  if (c.role === 'Tank') return 'K003';
  if (c.role === 'Support') return 'K031';
  if (c.role === 'Control') return 'K062';
  return c.range === 'melee' ? 'K001' : 'K021';
}

async function reportKnights(level = LEVEL, rarity: number | 'nat' = RARITY, enc = BOSS10, floor = 10) {
  const specs: { key: string; job: Omit<Job, 'seed'> }[] = [];
  specs.push({ key: 'BASE', job: { team: { classes: REF, level, rarity }, enc, floor } });
  // --fam: only the knights of these families; --only K005,K028: only these knights (plus the base party)
  const pool = SUMMON_POOL.filter(id => (!FAMS || FAMS.includes(CLASSES[id].family)) && (!ONLY.length || ONLY.includes(id)));
  for (const id of pool) {
    if (REF.includes(id)) continue;
    const ids = REF.map(x => (x === swapFor(id) ? id : x));
    specs.push({ key: id, job: { team: { classes: arrange(ids), level, rarity }, enc, floor } });
  }
  const m = await batch(specs, Math.max(12, Math.round(N / 2)));
  const base = m.get('BASE')!;
  console.log(`\n## Knights swapped into the reference party (same role; L${level}, rarity ${rarity}, ${enc} @ floor ${floor})\n\nbase: win ${pct(base.win)}, ttk ${sec(base.ttk)}\n`);
  const fam = new Map<string, Agg[]>();
  const rows: string[] = [];
  for (const id of pool) {
    const a = REF.includes(id) ? base : m.get(id)!;
    const f = CLASSES[id].family;
    fam.set(f, [...(fam.get(f) ?? []), a]);
    rows.push(`| ${id} | ${CLASSES[id].name} | ${f} | ${CLASSES[id].role} | ${CLASSES[id].range} | ${pct(a.win)} | ${sec(a.ttk)} | ${((a.ttk / base.ttk - 1) * 100).toFixed(0)}% |`);
  }
  console.log('| family | knights | win | ttk | ttk vs base |\n|---|---|---|---|---|');
  const famRows: Record<string, { win: number; ttk: number }> = {};
  for (const [f, list] of fam) {
    const win = list.reduce((x, a) => x + a.win, 0) / list.length;
    const t = list.filter(a => Number.isFinite(a.ttk));
    const ttk = t.reduce((x, a) => x + a.ttk, 0) / Math.max(1, t.length);
    famRows[f] = { win, ttk };
    console.log(`| ${f} | ${list.length} | ${pct(win)} | ${sec(ttk)} | ${((ttk / base.ttk - 1) * 100).toFixed(0)}% |`);
  }
  const byRole = new Map<string, number[]>();
  for (const id of pool) { const a = REF.includes(id) ? base : m.get(id)!; if (Number.isFinite(a.ttk)) byRole.set(CLASSES[id].role, [...(byRole.get(CLASSES[id].role) ?? []), a.ttk]); }
  console.log('\n| role | knights | mean ttk |\n|---|---|---|');
  for (const [r, l] of byRole) console.log(`| ${r} | ${l.length} | ${sec(l.reduce((x, y) => x + y, 0) / l.length)} |`);
  console.log('\n<details><summary>per knight</summary>\n\n| id | name | family | role | range | win | ttk | vs base |\n|---|---|---|---|---|---|---|---|');
  for (const r of rows) console.log(r);
  console.log('\n</details>');
  OUT.knights = { base, families: famRows, knights: Object.fromEntries(m) };
}

/** the twelve original classes the roster started with, by role and range (role-matched counterparts) */
const ORIGINAL: Record<string, string[]> = {
  'Tank:melee': ['K003'], 'DPS:melee': ['K001', 'K004', 'K042', 'K043'], 'DPS:ranged': ['K021', 'K022', 'K064'],
  'Support:melee': ['K031', 'K019'], 'Support:ranged': ['K038'], 'Control:melee': ['K062'], 'Control:ranged': ['K062'],
};
function counterpart(ids: string[]): string[] {
  const used = new Map<string, number>();
  return ids.map(id => {
    const c = CLASSES[id];
    const role = c.role === 'Summon' || c.role === 'Hybrid' ? 'DPS' : c.role;
    const list = ORIGINAL[`${role}:${c.range}`] ?? ORIGINAL[`${role}:melee`] ?? ORIGINAL['DPS:melee'];
    const k = `${role}:${c.range}`;
    const n = used.get(k) ?? 0; used.set(k, n + 1);
    return list[n % list.length];
  });
}

async function reportFamilies(level = LEVEL, rarity: number | 'nat' = RARITY, enc = BOSS10, floor = 10) {
  const specs: { key: string; job: Omit<Job, 'seed'> }[] = [];
  const LINEUPS = 4;
  for (const [f, ids] of families()) {
    if (ids.length < 5 || (FAMS && !FAMS.includes(f))) continue;
    for (let i = 0; i < LINEUPS; i++) {
      const r = new Rng(seedState(`lineup-${f}-${i}`));
      const pool = ids.slice();
      const pick: string[] = [];
      while (pick.length < 5) pick.push(pool.splice(Math.floor(r.next() * pool.length), 1)[0]);
      const team = arrange(pick);
      specs.push({ key: `${f}#${i}`, job: { team: { classes: team, level, rarity }, enc, floor } });
      // --synfair: the originals fight with the mono-family line-up's synergies (kits compared, synergy left out)
      specs.push({ key: `${f}@${i}`, job: { team: { classes: arrange(counterpart(team)), level, rarity, ...(SYNFAIR ? { syn: team } : {}) }, enc, floor } });
    }
  }
  specs.push({ key: 'REF', job: { team: { classes: REF, level, rarity }, enc, floor } });
  const m = await batch(specs, Math.max(10, Math.round(N / 2)));
  console.log(`\n## Mono-family parties (L${level}, rarity ${rarity}, ${enc} @ ${floor}, ${LINEUPS} line-ups each)\n\n` +
    'ttk vs originals: each line-up against the same roles filled from the twelve original classes\n\n| family | win | ttk | originals win | originals ttk | ttk vs originals |\n|---|---|---|---|---|---|');
  const rows: Record<string, { win: number; ttk: number; owin: number; ottk: number; ratio: number }> = {};
  for (const [f] of families()) {
    const mono = [...m.entries()].filter(([k]) => k.startsWith(f + '#'));
    if (!mono.length) continue;
    let win = 0, owin = 0, tt = 0, ot = 0, na = 0, no = 0, nt = 0, ratio = 0;
    for (const [k, a] of mono) {
      const o = m.get(k.replace('#', '@'))!;
      win += a.win; owin += o.win;
      if (Number.isFinite(a.ttk)) { tt += a.ttk; na++; }
      if (Number.isFinite(o.ttk)) { ot += o.ttk; no++; }
      if (Number.isFinite(a.ttk) && Number.isFinite(o.ttk)) { ratio += a.ttk / o.ttk; nt++; }
    }
    const n = mono.length;
    rows[f] = { win: win / n, ttk: na ? tt / na : NaN, owin: owin / n, ottk: no ? ot / no : NaN, ratio: nt ? ratio / nt : NaN };
    const r = rows[f];
    console.log(`| ${f} | ${pct(r.win)} | ${sec(r.ttk)} | ${pct(r.owin)} | ${sec(r.ottk)} | ${((r.ratio - 1) * 100).toFixed(0)}% |`);
    // --fam: one row per line-up as well
    if (FAMS) for (const [k, a] of mono) {
      const o = m.get(k.replace('#', '@'))!, sp = specs.find(x => x.key === k)!, so = specs.find(x => x.key === k.replace('#', '@'))!;
      console.log(`|  ${k} ${(sp.job.team.classes as string[]).join(' ')} vs ${(so.job.team.classes as string[]).join(' ')} | ${pct(a.win)} | ${sec(a.ttk)} | ${pct(o.win)} | ${sec(o.ttk)} | ${((a.ttk / o.ttk - 1) * 100).toFixed(0)}% |`);
    }
  }
  const ref = m.get('REF')!;
  console.log(`| (reference party) | ${pct(ref.win)} | ${sec(ref.ttk)} | | | |`);
  OUT.families = rows;
}

/** --fam mechanical,holy: the families report for these families only (with one row per line-up) */
let FAMS: string[] | undefined;
let SYNFAIR = false;
/** --cands K033,K065: the control report for these knights only */
let CANDS: string[] | undefined;
async function reportControl(level = LEVEL, rarity: number | 'nat' = RARITY) {
  const specs: { key: string; job: Omit<Job, 'seed'> }[] = [];
  // the reference party's control slot (K062) filled by each candidate; K001 / K021 = a plain damage dealer instead
  const cands = CANDS ?? ['K062', 'K006', 'K014', 'K033', 'K029', 'K065', 'K074', 'K001', 'K021'];
  for (const enc of [BOSS10, 'F5_BOSS']) for (const c of cands) {
    const ids = arrange(REF.map(x => (x === 'K062' ? c : x)));
    specs.push({ key: `${enc}:${c}`, job: { team: { classes: ids, level, rarity }, enc, floor: enc === BOSS10 ? 10 : 5 } });
  }
  const m = await batch(specs);
  console.log(`\n## Control vs bosses (L${level}, rarity ${rarity}, in the reference party's control slot)\n\n| boss | knight | role | win | ttk | breaks / fight |\n|---|---|---|---|---|---|`);
  for (const s of specs) { const [enc, c] = s.key.split(':'); const a = m.get(s.key)!; console.log(`| ${enc} | ${c} ${CLASSES[c].name} | ${CLASSES[c].role} | ${pct(a.win)} | ${sec(a.ttk)} | ${a.breaks.toFixed(1)} |`); }
  OUT.control = Object.fromEntries(m);
}

/** gear: the reference party and natural-mix parties at the stretch big bosses with typical gear (and without) */
let GEAR_LVL = 1;
let GEAR_Q: number[] | undefined;
async function reportGear() {
  const specs: { key: string; job: Omit<Job, 'seed'>; seed?: string }[] = [];
  // --gq 1:0 : every floor's gear at this quality / enhancement instead of the typical ladder
  const pts: [number, number, number][] = [[10, 2, 2], [20, 2, 3], [30, 3, 3], [40, 3, 4]].map(([f, q, p]) => (GEAR_Q ? [f, GEAR_Q[0], GEAR_Q[1]] : [f, q, p]) as [number, number, number]);
  const lv = (f: number) => Math.max(1, Math.round(f * GEAR_LVL));
  for (const [f, q, plus] of pts) {
    const enc = stretchOf(f).bigBoss;
    for (const [tag, classes] of [['ref', REF], ['mix', 'nat']] as const) {
      specs.push({ key: `${tag} F${f} none`, seed: `${tag}${f}`, job: { team: { classes, level: lv(f), rarity: 2 }, enc, floor: f } });
      specs.push({ key: `${tag} F${f} gear`, seed: `${tag}${f}`, job: { team: { classes, level: lv(f), rarity: 2, gear: { q, plus, floor: f } }, enc, floor: f } });
    }
  }
  const raw = await batchRaw(specs);
  const m = new Map([...raw].map(([k, v]) => [k, agg(v)]));
  // team speed-up from gear: mean over the seeds both sides won of time(no gear) / time(gear) - 1
  const speed = (a: string, b: string) => {
    const both = raw.get(a)!.map((x, i) => [x, raw.get(b)![i]] as const).filter(([x, y]) => x.win && y.win);
    return both.length ? `${Math.round((both.reduce((s0, [x, y]) => s0 + x.time / y.time, 0) / both.length - 1) * 100)}%` : '—';
  };
  console.log(`\n## Typical gear at the stretch big bosses (level = floor x ${GEAR_LVL}, rarity 2, n=${N})\n\n| floor | level | gear | ref no gear | ref + gear (ttk) | ref speed-up | mix no gear | mix + gear (ttk) | mix speed-up |\n|---|---|---|---|---|---|---|---|---|`);
  for (const [f, q, plus] of pts) {
    const g = (k: string) => m.get(k)!;
    console.log(`| ${f} | ${lv(f)} | ${ITEMS.QUALITY_TH[q]} +${plus} | ${pct(g(`ref F${f} none`).win)} | ${pct(g(`ref F${f} gear`).win)} (${sec(g(`ref F${f} gear`).ttk)}) | ${speed(`ref F${f} none`, `ref F${f} gear`)} | ${pct(g(`mix F${f} none`).win)} | ${pct(g(`mix F${f} gear`).win)} (${sec(g(`mix F${f} gear`).ttk)}) | ${speed(`mix F${f} none`, `mix F${f} gear`)} |`);
  }
  OUT.gear = Object.fromEntries(m);
}

async function reportDeep() {
  const specs: { key: string; job: Omit<Job, 'seed'> }[] = [];
  const floors = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
  for (const f of floors) {
    const enc = stretchOf(f).bigBoss;
    specs.push({ key: `nat F${f}`, job: { team: { classes: 'nat', level: f, rarity: 'nat' }, enc, floor: f } });
    specs.push({ key: `r1 F${f}`, job: { team: { classes: 'nat', level: f, rarity: 1 }, enc, floor: f } });
    specs.push({ key: `r4 F${f}`, job: { team: { classes: 'nat', level: f, rarity: 4 }, enc, floor: f } });
    specs.push({ key: `ref F${f}`, job: { team: { classes: REF, level: f, rarity: 'nat' }, enc, floor: f } });
  }
  const m = await batch(specs);
  console.log('\n## Deep floors: level = floor, no gear (stretch big boss)\n\n| floor | boss | natural mix | ref party nat | rarity 1 | rarity 4 |\n|---|---|---|---|---|---|');
  for (const f of floors) {
    const g = (k: string) => m.get(`${k} F${f}`)!;
    const boss = ENCOUNTERS.find(e => e.id === stretchOf(f).bigBoss)!.slots.find(x => x && ENEMIES[x].boss)!;
    console.log(`| ${f} | ${ENEMIES[boss].name} | ${pct(g('nat').win)} (${sec(g('nat').ttk)}) | ${pct(g('ref').win)} | ${pct(g('r1').win)} | ${pct(g('r4').win)} |`);
  }
  OUT.deep = Object.fromEntries(m);
}

async function reportBosses() {
  const specs: { key: string; job: Omit<Job, 'seed'> }[] = [];
  const pts: { key: string; enc: string; floor: number; level: number }[] = [];
  for (let base = 0; base < 40; base += 10) {
    const st = stretchOf(base + 1);
    for (const [enc, f, lv] of [[st.miniBoss, base + 5, base === 0 ? 6 : base + 6], [st.bigBoss, base + 10, base === 0 ? 11 : base + 10]] as [string, number, number][]) {
      pts.push({ key: `${enc}@${f}`, enc, floor: f, level: lv });
    }
  }
  for (const p of pts) {
    specs.push({ key: p.key + ' nat', job: { team: { classes: 'nat', level: p.level, rarity: 'nat' }, enc: p.enc, floor: p.floor } });
    specs.push({ key: p.key + ' ref', job: { team: { classes: REF, level: p.level, rarity: 'nat' }, enc: p.enc, floor: p.floor } });
  }
  const m = await batch(specs);
  console.log('\n## Every implemented boss at its intended level (natural mix, no gear)\n\n| floor | boss | level | natural mix | ref party |\n|---|---|---|---|---|');
  for (const p of pts) {
    const boss = ENCOUNTERS.find(e => e.id === p.enc)!.slots.filter(x => x && ENEMIES[x].boss).map(x => ENEMIES[x!].name).join(' + ');
    const a = m.get(p.key + ' nat')!, b = m.get(p.key + ' ref')!;
    console.log(`| ${p.floor} | ${boss} | ${p.level} | ${pct(a.win)} (${sec(a.ttk)}) | ${pct(b.win)} (${sec(b.ttk)}) |`);
  }
  OUT.bosses = Object.fromEntries(m);
}

async function reportFloors() {
  const specs: { key: string; job: Omit<Job, 'seed'> }[] = [];
  const rows: { key: string; f: number; enc: string }[] = [];
  for (let base = 0; base < 40; base += 10) {
    const st = stretchOf(base + 1);
    for (const [l, ids] of Object.entries(st.enc)) for (const enc of ids) {
      const f = base + Number(l);
      rows.push({ key: `${enc}@${f}`, f, enc });
      specs.push({ key: `${enc}@${f}`, job: { team: { classes: 'nat', level: Math.max(1, Math.round(f * GEAR_LVL)), rarity: 'nat' }, enc, floor: f, tower: true } });
    }
  }
  const m = await batch(specs);
  console.log(`\n## Regular floors (natural mix, level = floor x ${GEAR_LVL}, full HP, no gear)\n\n| floor | encounter | win | ttk |\n|---|---|---|---|`);
  for (const r of rows) { const a = m.get(r.key)!; console.log(`| ${r.f} | ${r.enc} | ${pct(a.win)} | ${sec(a.ttk)} |`); }
  OUT.floors = Object.fromEntries(m);
}

const bossName = (enc: string) => ENCOUNTERS.find(e => e.id === enc)!.slots.filter(x => x && ENEMIES[x].boss).map(x => ENEMIES[x!].name).join(' + ');

/** every boss floor up to 100 at level = floor (the level cap): minis and big bosses, first pass and repeats */
async function reportTower(from = 5, top = 100) {
  const specs: { key: string; job: Omit<Job, 'seed'> }[] = [];
  const pts: { f: number; enc: string }[] = [];
  for (let f = Math.ceil(from / 5) * 5; f <= top; f += 5) {
    const st = stretchOf(f);
    const enc = f % 10 === 5 ? st.miniBoss : st.bigBoss;
    pts.push({ f, enc });
    specs.push({ key: `nat F${f}`, job: { team: { classes: 'nat', level: f, rarity: 'nat' }, enc, floor: f, tower: true } });
    specs.push({ key: `ref F${f}`, job: { team: { classes: REF, level: f, rarity: 'nat' }, enc, floor: f, tower: true } });
  }
  const m = await batch(specs);
  console.log(`\n## Tower bosses at level = floor (no gear, n=${N})\n\n| floor | kind | boss | natural mix | ref party |\n|---|---|---|---|---|`);
  for (const p of pts) {
    const a = m.get(`nat F${p.f}`)!, b = m.get(`ref F${p.f}`)!;
    console.log(`| ${p.f} | ${p.f % 10 === 5 ? 'mini' : 'big'} | ${bossName(p.enc)} | ${pct(a.win)} (${sec(a.ttk)}) | ${pct(b.win)} (${sec(b.ttk)}) |`);
  }
  OUT.tower = Object.fromEntries(m);
}

/** win rate of the fights where `has` holds vs the rest */
function split(rs: Res[], has: (r: Res) => boolean): string {
  const a = rs.filter(has), b = rs.filter(r => !has(r));
  const w = (l: Res[]) => (l.length ? `${pct(l.filter(r => r.win).length / l.length)} (n=${l.length})` : '—');
  return `${w(a)} | ${w(b)}`;
}

const TWIN_NOTES: string[] = [];
/** the minis' counters and the Contract Fiend: does doing the counter decide the fight? */
async function reportGimmick() {
  const pts: { key: string; enc: string; f: number; level: number }[] = [];
  for (const [enc, f] of [['W5_BOSS', 15], ['H5_BOSS', 25], ['C5_BOSS', 35], ['C10_BOSS', 40]] as [string, number][]) {
    for (const level of [f, f + 1]) pts.push({ key: `${enc}@${f} L${level}`, enc, f, level });
  }
  const specs: { key: string; job: Omit<Job, 'seed'> }[] = [];
  for (const p of pts) {
    specs.push({ key: p.key + ' nat', job: { team: { classes: 'nat', level: p.level, rarity: 'nat' }, enc: p.enc, floor: p.f } });
    specs.push({ key: p.key + ' ref', job: { team: { classes: REF, level: p.level, rarity: 'nat' }, enc: p.enc, floor: p.f } });
  }
  const m = await batchRaw(specs);
  console.log(`\n## Boss gimmicks (natural mix unless noted, no gear, n=${N} per row)\n\n| boss | level | win | ref party | counter | win with counter | win without | gimmick events / fight |\n|---|---|---|---|---|---|---|---|`);
  for (const p of pts) {
    const rs = m.get(p.key + ' nat')!, ref = m.get(p.key + ' ref')!;
    const a = agg(rs), b = agg(ref);
    const per: Record<string, number> = {};
    for (const r of rs) for (const [k, v] of Object.entries(r.gim ?? {})) per[k] = (per[k] ?? 0) + v / rs.length;
    const ev = Object.entries(per).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(', ');
    let counter = '', sp = '';
    if (p.enc === 'W5_BOSS') { counter = 'shield-bearer on team'; sp = split(rs, r => !!r.taunt); }
    if (p.enc === 'H5_BOSS') { counter = 'every stone shattered'; sp = split(rs, r => (r.gim?.stone ?? 0) > 0 && (r.gim?.shatter ?? 0) >= (r.gim?.stone ?? 0)); }
    if (p.enc === 'C5_BOSS') {
      // only fights where a twin fell (the rest never reached the link)
      const fell = rs.filter(r => (r.twinLeft ?? 1) < 1);
      counter = `twins felled together (other <35%; ${rs.length - fell.length} fights with no twin down)`;
      sp = split(fell, r => (r.twinLeft ?? 1) < 0.35);
      const bins = [0, 0.2, 0.4, 0.6, 0.8, 1.01].slice(1).map((hi, i, a) => {
        const lo = i ? a[i - 1] : 0;
        const l = fell.filter(r => r.twinLeft! >= lo && r.twinLeft! < hi);
        return `${Math.round(lo * 100)}-${Math.round(Math.min(1, hi) * 100)}%: ${l.length ? pct(l.filter(r => r.win).length / l.length) : '—'} (n=${l.length})`;
      });
      TWIN_NOTES.push(`${p.key}: survivor HP when the first twin fell → win ${bins.join(', ')}`);
    }
    if (p.enc === 'C10_BOSS') { counter = 'no forfeit paid'; sp = split(rs, r => !(r.gim?.forfeit ?? 0)); }
    console.log(`| ${bossName(p.enc)} @${p.f} | ${p.level} | ${pct(a.win)} (${sec(a.ttk)}) | ${pct(b.win)} | ${counter} | ${sp} | ${ev} |`);
  }
  if (TWIN_NOTES.length) console.log('\n' + TWIN_NOTES.join('\n'));
  OUT.gimmick = Object.fromEntries([...m].map(([k, v]) => [k, agg(v)]));
}

async function reportTrials() {
  const specs: { key: string; job: Omit<Job, 'seed'> }[] = [];
  const fams = trialFamilies();
  for (const st of TRIAL_STAGES) for (const f of fams) {
    const r = new Rng(seedState(`trial-${f.id}`));
    const pool = f.classes.slice();
    const pick: string[] = [];
    while (pick.length < Math.min(5, f.classes.length)) pick.push(pool.splice(Math.floor(r.next() * pool.length), 1)[0]);
    specs.push({ key: `${st.n}:${f.id}`, job: { team: { classes: arrange(pick), level: st.level, rarity: 2, growth: 'B' }, enc: stageEncounter(f.id, st).id, floor: st.tier } });
  }
  const m = await batch(specs, Math.max(8, Math.round(N / 4)));
  console.log('\n## Family trials (Rare, growth B, no gear; mono-family line-up per family)\n\n| stage | level | tier | win (mean over families) | worst family | best family |\n|---|---|---|---|---|---|');
  for (const st of TRIAL_STAGES) {
    const rows = fams.map(f => [f.id, m.get(`${st.n}:${f.id}`)!.win] as [string, number]).sort((a, b) => a[1] - b[1]);
    const mean = rows.reduce((x, r) => x + r[1], 0) / rows.length;
    console.log(`| ${st.n} ${st.name} | ${st.level} | ${st.tier} | ${pct(mean)} | ${rows[0][0]} ${pct(rows[0][1])} | ${rows[rows.length - 1][0]} ${pct(rows[rows.length - 1][1])} |`);
  }
  OUT.trials = Object.fromEntries(m);
}

/** trialfit: for each trial stage, the stat tier where a Rare growth-B mono-family team wins about TARGET */
async function fitTrials(target = 0.6) {
  const fams = trialFamilies();
  const lineup = (f: (typeof fams)[number]) => {
    const r = new Rng(seedState(`trial-${f.id}`));
    const pool = f.classes.slice();
    const pick: string[] = [];
    while (pick.length < Math.min(5, f.classes.length)) pick.push(pool.splice(Math.floor(r.next() * pool.length), 1)[0]);
    return arrange(pick);
  };
  console.log(`\n## Trial tiers fitted to ${pct(target)} (Rare, growth B, mono-family)\n\n| stage | level | old tier | fitted tier | win at fitted |\n|---|---|---|---|---|`);
  for (const st of TRIAL_STAGES) {
    const at = async (tier: number) => {
      const m = await batch(fams.map(f => ({ key: f.id, job: { team: { classes: lineup(f), level: st.level, rarity: 2, growth: 'B' as const }, enc: stageEncounter(f.id, st).id, floor: tier } })), Math.max(6, Math.round(N / 4)));
      return [...m.values()].reduce((x, a) => x + a.win, 0) / m.size;
    };
    let lo = 1, hi = 160;
    for (let i = 0; i < 7; i++) { const mid = Math.round((lo + hi) / 2); if ((await at(mid)) > target) lo = mid; else hi = mid; }
    const w = await at(lo);
    console.log(`| ${st.n} ${st.name} | ${st.level} | ${st.tier} | ${lo} | ${pct(w)} |`);
  }
}

async function reportAwaken() {
  const specs: { key: string; job: Omit<Job, 'seed'> }[] = [];
  for (const L of [2, 5, 10, 30]) for (const r of [0, 1, 2, 3, 4]) {
    const A = { classes: REF, level: L, rarity: r, awaken: 5, growth: 'B' as const, flat: true };
    specs.push({ key: `L${L} r${r}★5 vs r${r + 1}`, job: { team: A, vs: { classes: REF, level: L, rarity: r + 1, growth: 'B', flat: true }, enc: '', floor: 1 } });
    specs.push({ key: `L${L} r${r}★5 vs r${r}`, job: { team: A, vs: { classes: REF, level: L, rarity: r, growth: 'B', flat: true }, enc: '', floor: 1 } });
  }
  const m = await batch(specs);
  console.log('\n## Awakening (camp spar, reference party both sides)\n\n| match | A wins |\n|---|---|');
  for (const s of specs) console.log(`| ${s.key} | ${pct(m.get(s.key)!.win)} |`);
  OUT.awaken = Object.fromEntries(m);
}

/**
 * arena: every family's mono team and a few standard mixed teams against each other in the arena fight
 * (core/arena.ts: snapshots, mirrored defender, 90 s limit, HP-share time-out, tie -> defender), all at the same
 * level / rarity / typical gear. Side roles alternate by seed. Then each team against itself: the attacker /
 * defender split (no structural side advantage = about 50%, minus the exact ties the defender keeps).
 */
async function reportArena(level = 30, rarity = 2) {
  const gear = { q: 1, plus: 3, floor: level };
  const teams: [string, TeamSpec][] = [];
  for (const [f, ids] of families()) {
    if (ids.length < 5) continue;
    const r = new Rng(seedState(`arena-lineup-${f}`));
    const pool = ids.slice();
    const pick: string[] = [];
    while (pick.length < 5) pick.push(pool.splice(Math.floor(r.next() * pool.length), 1)[0]);
    teams.push([f, { classes: arrange(pick), level, rarity, growth: 'B', gear }]);
  }
  teams.push(['REF', { classes: REF, level, rarity, growth: 'B', gear }]);
  for (let i = 0; i < 3; i++) {
    const r = new Rng(seedState(`arena-mix-${i}`));
    teams.push([`MIX${i + 1}`, { classes: arrange(Array.from({ length: 5 }, () => r.pick(SUMMON_POOL))), level, rarity, growth: 'B', gear }]);
  }
  const specs: { key: string; job: Omit<Job, 'seed'> }[] = [];
  for (let i = 0; i < teams.length; i++) for (let j = i + 1; j < teams.length; j++)
    specs.push({ key: `${teams[i][0]}|${teams[j][0]}`, job: { team: teams[i][1], vs: teams[j][1], pvp: true, enc: '', floor: 1 } });
  for (const [k, t] of teams) specs.push({ key: `${k}|self`, job: { team: t, vs: t, pvp: true, enc: '', floor: 1 } });
  const raw = await batchRaw(specs);
  const names = teams.map(t => t[0]);
  const rate = (a: string, b: string) => {
    const k = raw.get(`${a}|${b}`), back = raw.get(`${b}|${a}`);
    if (k) return k.filter(r => r.win).length / k.length;
    return back ? 1 - back.filter(r => r.win).length / back.length : NaN;
  };
  console.log(`\n## Arena (L${level}, rarity ${rarity}, growth B, gear q${gear.q} +${gear.plus}; n=${N} per pair, sides alternate)\n`);
  console.log('| team | line-up | win vs all others | worst match-up | best match-up |\n|---|---|---|---|---|');
  const overall: Record<string, number> = {};
  for (const [a, t] of teams) {
    const rs = names.filter(b => b !== a).map(b => [b, rate(a, b)] as [string, number]).sort((x, y) => x[1] - y[1]);
    const mean = rs.reduce((s0, x) => s0 + x[1], 0) / rs.length;
    overall[a] = mean;
    const flag = mean > 0.65 ? ' ▲' : mean < 0.35 ? ' ▼' : '';
    console.log(`| ${a}${flag} | ${(t.classes as string[]).join(' ')} | ${pct(mean)} | ${rs[0][0]} ${pct(rs[0][1])} | ${rs[rs.length - 1][0]} ${pct(rs[rs.length - 1][1])} |`);
  }
  console.log(`\nflagged (>65% or <35% against the field): ${Object.entries(overall).filter(([, x]) => x > 0.65 || x < 0.35).map(([k, x]) => `${k} ${pct(x)}`).join(', ') || 'none'}`);
  // win matrix (row team's win rate against the column team)
  console.log(`\n### Win matrix (row vs column)\n\n| | ${names.join(' | ')} |\n|---|${names.map(() => '---').join('|')}|`);
  for (const a of names) console.log(`| ${a} | ${names.map(b => (a === b ? '—' : pct(rate(a, b)))).join(' | ')} |`);
  // sides: every fight of the report (mixed pairs and mirrors), by role
  const all = [...raw.values()].flat();
  const self = names.flatMap(k => raw.get(`${k}|self`)!);
  const share = (rs: Res[]) => rs.filter(r => r.attWon).length / rs.length;
  console.log(`\n### Attacker / defender\n\n| fights | attacker wins | timeouts | exact ties (defender keeps) | mean length |\n|---|---|---|---|---|`);
  for (const [label, rs] of [['all pairs', all], ['mirror (same team both sides)', self]] as const)
    console.log(`| ${label} (${rs.length}) | ${pct(share(rs))} | ${pct(rs.filter(r => r.timeout).length / rs.length)} | ${rs.filter(r => r.tie).length} | ${sec(rs.reduce((s0, r) => s0 + r.time, 0) / rs.length)} |`);
  OUT.arena = { overall, attackerShare: share(all), mirrorAttackerShare: share(self), ties: all.filter(r => r.tie).length, timeouts: all.filter(r => r.timeout).length / all.length };
}

// ------------------------------------------------------------------ skill levels / branches
/** a knight's tracks at Lv5 with the picks spelled s3 s5 u3 u5 (e.g. 'ABBA'); 'L1' = untouched */
const prog = (code: string): SkillProg | undefined => {
  if (code === 'L1') return undefined;
  if (code === 'L5') return { s: { lv: 5 }, u: { lv: 5 } };
  // 'AB-A': '-' = level 5 with no pick at that node; a '/s' or '/u' suffix levels that track only
  const [c, only] = code.split('/');
  const pk = (x: string) => (x === 'A' || x === 'B' ? x : undefined);
  const tr = (a: string, b: string) => ({ lv: 5, ...(pk(a) ? { b3: pk(a) } : {}), ...(pk(b) ? { b5: pk(b) } : {}) });
  return { ...(only !== 'u' ? { s: tr(c[0], c[1]) } : {}), ...(only !== 's' ? { u: tr(c[2], c[3]) } : {}) };
};
const SK_NODES = ['s3', 's5', 'u3', 'u5'];
const flip = (code: string, i: number) => code.slice(0, i) + (code[i] === 'A' ? 'B' : 'A') + code.slice(i + 1);
/** the tree party: one knight per role from the skill-tree families */
const TREE_PARTY = ['K003', 'K001', 'K005', 'K021', 'K006'];
/** whole parties of tree knights, by report key: the first three families (PARTY), then the holy / dark /
 *  elemental knights in two line-ups of one tank, two damage dealers, a support and a control */
const TREE_PARTIES: Record<string, string[]> = {
  PARTY: TREE_PARTY,
  PARTY2: ['K047', 'K032', 'K031', 'K035', 'K052'],
  PARTY3: ['K040', 'K044', 'K039', 'K046', 'K060'],
};
const partySeed = (key: string, fk: string) => `${key === 'PARTY' ? 'party' : key.toLowerCase()}-${fk}`;
/** --only K001,K021: limit the skills report to these knights */
let ONLY: string[] = [];
/** --l10 12: fight the floor-10 boss at this level instead of 10 (off the win-rate cliff of a weak swap party) */
let L10 = 10;
/** --l40 44: the same for the floor-40 boss */
let L40 = 40;

async function reportSkills() {
  const tree = SUMMON_POOL.filter(hasTree).filter(id => !ONLY.length || ONLY.includes(id));
  const fights: [string, string, number, number][] = [['F10', BOSS10, 10, L10], ['F40', stretchOf(40).bigBoss, 40, L40]];
  const codes = ['L1', 'L5', 'AAAA', 'BAAA', 'ABAA', 'AABA', 'AAAB', 'BBBB'];
  const specs: { key: string; job: Omit<Job, 'seed'>; seed?: string }[] = [];
  for (const id of tree) for (const [fk, enc, floor, level] of fights) {
    const ids = arrange(REF.includes(id) ? REF : REF.map(x => (x === swapFor(id) ? id : x)));
    for (const code of codes) {
      const p = prog(code);
      specs.push({ key: `${id} ${fk} ${code}`, seed: `${id}-${fk}`, job: { team: { classes: ids, level, rarity: RARITY, ...(p ? { sk: { [id]: p } } : {}) }, enc, floor, focus: id } });
    }
  }
  for (const [pk, members] of Object.entries(TREE_PARTIES)) for (const [fk, enc, floor, level] of fights) for (const code of ['L1', 'L5', 'AAAA', 'BBBB', 'ABAB', 'BABA']) {
    const p = prog(code);
    specs.push({ key: `${pk} ${fk} ${code}`, seed: partySeed(pk, fk), job: { team: { classes: arrange(members), level, rarity: RARITY, ...(p ? { sk: Object.fromEntries(members.map(c => [c, p])) } : {}) }, enc, floor } });
  }
  const raw = await batchRaw(specs);
  const A = (k: string) => agg(raw.get(k)!);
  const own = (k: string) => { const r = raw.get(k)!; return r.reduce((a, x) => a + (x.own ?? 0), 0) / r.length; };
  /** paired TTK ratio: mean over seeds both configs won of time(b) / time(a) */
  const pairT = (a: string, b: string) => {
    const ra = raw.get(a)!, rb = raw.get(b)!;
    const both = ra.map((x, i) => [x, rb[i]] as const).filter(([x, y]) => x.win && y.win);
    return both.length ? both.reduce((s0, [x, y]) => s0 + y.time / x.time, 0) / both.length : NaN;
  };
  const d = (x: number) => (Number.isFinite(x) ? `${x >= 0 ? '+' : ''}${(x * 100).toFixed(0)}` : '—');
  console.log(`\n## Skill levels and branches (rarity ${RARITY}, n=${N} paired seeds per cell; F10 = ${BOSS10} at L${L10}, F40 = ${stretchOf(40).bigBoss} at L${L40})`);
  console.log('\nBranch nodes: win-rate difference B − A in points / TTK ratio B ÷ A − 1 in % / boss HP left B − A in points (other nodes held at A; skill Lv5)\n');
  console.log('| knight | role | fight | L1 win | Lv5 AAAA win | s3 | s5 | u3 | u5 | worst |Δwin| | L5 vs L1 team TTK | L5 vs L1 own output | best-build win |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|');
  const worst: number[] = [], gains: { id: string; fk: string; ttk: number; own: number }[] = [];
  const summary: Record<string, unknown> = {};
  for (const id of tree) for (const [fk] of fights) {
    const k = (c: string) => `${id} ${fk} ${c}`;
    const base = A(k('AAAA'));
    const cells = SK_NODES.map((_, i) => { const f = flip('AAAA', i); const b = A(k(f)); return { dw: b.win - base.win, dt: pairT(k('AAAA'), k(f)) - 1, dl: b.left - base.left }; });
    const w = Math.max(...cells.map(c => Math.abs(c.dw)));
    worst.push(w);
    // strongest full build vs level 1 (the best of AAAA / single flips / BBBB)
    const builds = codes.filter(c => c !== 'L1');
    const best = builds.reduce((b, c) => (own(k(c)) > own(k(b)) ? c : b), builds[0]);
    const tt = 1 / pairT(k('L1'), k(best)) - 1, ow = own(k(best)) / own(k('L1')) - 1;
    gains.push({ id, fk, ttk: tt, own: ow });
    summary[`${id} ${fk}`] = { cells, l1: A(k('L1')), aaaa: base, best, ttkGain: tt, ownGain: ow };
    console.log(`| ${id} ${CLASSES[id].name} | ${CLASSES[id].role} | ${fk} | ${pct(A(k('L1')).win)} | ${pct(base.win)} | ${cells.map(c => `${d(c.dw)}pp / ${d(c.dt)}% / ${d(c.dl)}hp`).join(' | ')} | ${(w * 100).toFixed(0)}pp | ${d(tt)}% (${best}) | ${d(ow)}% | ${pct(A(k(best)).win)} |`);
  }
  const mean = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length;
  console.log(`\nworst node |Δwin| per knight: mean ${(mean(worst) * 100).toFixed(1)}pp, max ${(Math.max(...worst) * 100).toFixed(0)}pp`);
  const fin = gains.filter(g => Number.isFinite(g.ttk));
  const dps = gains.filter(g => CLASSES[g.id].role === 'DPS');
  console.log(`full Lv5 build vs Lv1 (best build per knight): team speed-up mean ${d(mean(fin.map(g => g.ttk)))}% max ${d(Math.max(...fin.map(g => g.ttk)))}% (${fin.length} cells with paired wins); `
    + `DPS own output per second mean ${d(mean(dps.map(g => g.own)))}% max ${d(Math.max(...dps.map(g => g.own)))}%`);
  for (const [pk, members] of Object.entries(TREE_PARTIES)) {
    console.log(`\n### A whole party of skill-tree knights${pk === 'PARTY' ? '' : ` (${pk})`} (${members.join(' ')})\n\n| fight | build | win | ttk | speed vs L1 (paired) |\n|---|---|---|---|---|`);
    for (const [fk] of fights) for (const code of ['L1', 'L5', 'AAAA', 'BBBB', 'ABAB', 'BABA']) {
      const a = A(`${pk} ${fk} ${code}`);
      console.log(`| ${fk} | ${code} | ${pct(a.win)} | ${sec(a.ttk)} | ${code === 'L1' ? '—' : d(1 / pairT(`${pk} ${fk} L1`, `${pk} ${fk} ${code}`) - 1) + '%'} |`);
    }
  }
  void branchesAt;
  OUT.skills = summary;
}

/** skcodes --only K006 [--codes L1,L5,AAAA,A---/s] [--fk F40] [--l10 12]: any builds of the given knights, paired vs L1 */
let CODES: string[] = [];
let FK: string[] = [];
async function reportSkCodes() {
  const fights = ([['F10', BOSS10, 10, L10], ['F40', stretchOf(40).bigBoss, 40, L40]] as [string, string, number, number][]).filter(f => !FK.length || FK.includes(f[0]));
  const codes = ['L1', ...(CODES.length ? CODES : ['L5', 'AAAA', 'BBBB']).filter(c => c !== 'L1')];
  const specs: { key: string; job: Omit<Job, 'seed'>; seed?: string }[] = [];
  for (const id of ONLY) for (const [fk, enc, floor, level] of fights) {
    // 'PARTY' (PARTY2, PARTY3): that tree party, every member on the build; 'PARTY:K006': the party with only K006 on it
    const party = id.startsWith('PARTY');
    const pk = id.split(':')[0];
    const members = TREE_PARTIES[pk] ?? TREE_PARTY;
    const lev = id.includes(':') ? [id.split(':')[1]] : members;
    const ids = arrange(party ? members : REF.includes(id) ? REF : REF.map(x => (x === swapFor(id) ? id : x)));
    for (const code of codes) {
      const p = prog(code);
      const sk = p ? (party ? Object.fromEntries(lev.map(c => [c, p])) : { [id]: p }) : undefined;
      specs.push({ key: `${id} ${fk} ${code}`, seed: party ? partySeed(pk, fk) : `${id}-${fk}`, job: { team: { classes: ids, level, rarity: RARITY, ...(sk ? { sk } : {}) }, enc, floor, ...(party ? {} : { focus: id }) } });
    }
  }
  const raw = await batchRaw(specs);
  const own = (k: string) => { const r = raw.get(k)!; return r.reduce((a, x) => a + (x.own ?? 0), 0) / r.length; };
  const pairT = (a: string, b: string) => {
    const ra = raw.get(a)!, rb = raw.get(b)!;
    const both = ra.map((x, i) => [x, rb[i]] as const).filter(([x, y]) => x.win && y.win);
    return both.length ? both.reduce((s0, [x, y]) => s0 + y.time / x.time, 0) / both.length : NaN;
  };
  const d = (x: number) => (Number.isFinite(x) ? `${x >= 0 ? '+' : ''}${(x * 100).toFixed(1)}` : '—');
  console.log(`\n## Skill builds (n=${N} paired seeds)\n\n| knight | fight | build | win | ttk | boss HP left | team speed vs L1 | own output vs L1 |\n|---|---|---|---|---|---|---|---|`);
  for (const id of ONLY) for (const [fk] of fights) for (const code of codes) {
    const k = `${id} ${fk} ${code}`, l1 = `${id} ${fk} L1`, a = agg(raw.get(k)!);
    console.log(`| ${id} | ${fk} | ${code} | ${pct(a.win)} | ${sec(a.ttk)} | ${(a.left * 100).toFixed(1)}% | ${code === 'L1' ? '—' : d(1 / pairT(l1, k) - 1) + '%'} | ${id.startsWith('PARTY') || code === 'L1' ? '—' : d(own(k) / own(l1) - 1) + '%'} |`);
  }
}

/** trace <ids,comma> <enc> <floor> [--level L --rarity R] [--n seeds]: who dies when, per seed */
async function trace(args: string[]) {
  const [ids, enc, floor] = args;
  for (const seed of seeds('trace', Math.min(N, 12))) {
    const s = createBattle(buildTeam({ classes: ids.split(','), level: LEVEL, rarity: RARITY }, seed), ENCOUNTERS.find(e => e.id === enc)!, Number(floor), `fight-${seed}`);
    const ev = simulate(s);
    const deaths: string[] = [];
    let t = 0;
    const byUnit = new Map(s.units.map(u => [u.id, u]));
    for (const e of ev) {
      if (e.t === 'rage') t = 0;
      if (e.t === 'death') deaths.push(`${byUnit.get(e.unit)?.defId ?? e.unit}`);
    }
    void t;
    const dmg = s.units.filter(u => u.side === 'p').map(u => `${u.defId}:${Math.round(u.tally.dmg / 1000)}k/${Math.round(u.tally.heal / 1000)}h`).join(' ');
    console.log(`${seed} ${s.result} ${s.time.toFixed(1)}s deaths=[${deaths.join(',')}] ${dmg}`);
  }
}

async function main() {
  const args = process.argv.slice(2);
  const ni = args.indexOf('--n');
  if (ni >= 0) N = Number(args[ni + 1]);
  const ji = args.indexOf('--json');
  args.forEach((a, i) => { if (a === '--set') SETS.push(args[i + 1]); });
  const li = args.indexOf('--level'); if (li >= 0) LEVEL = Number(args[li + 1]);
  const gi = args.indexOf('--glvl'); if (gi >= 0) GEAR_LVL = Number(args[gi + 1]);
  const ri = args.indexOf('--rarity'); if (ri >= 0) RARITY = args[ri + 1] === 'nat' ? 'nat' : Number(args[ri + 1]);
  const setVals = new Set(args.filter((_, i) => ['--set', '--level', '--rarity', '--floor', '--fam', '--from', '--cands', '--only', '--l10', '--l40', '--codes', '--fk', '--glvl', '--gq'].includes(args[i - 1])));
  const what = args.find(a => !a.startsWith('--') && !setVals.has(a) && !(ni >= 0 && a === args[ni + 1]) && !(ji >= 0 && a === args[ji + 1])) ?? 'ref';
  if (SETS.length) console.log('overrides:', SETS.join(' '));
  const t0 = Date.now();
  const all = what === 'all';
  if (what === 'trialfit') { await fitTrials(); return; }
  if (what === 'trace') { await trace(args.slice(args.indexOf('trace') + 1)); return; }
  if (all || what === 'ref') await reportRef();
  if (all || what === 'bosses') await reportBosses();
  if (all || what === 'floors') await reportFloors();
  // --floor F: the knights / families reports at the big boss of floor F's stretch instead of the floor-10 boss
  const fl = args.indexOf('--floor'), FL = fl >= 0 ? Number(args[fl + 1]) : 10;
  const fa = args.indexOf('--fam'); if (fa >= 0) FAMS = args[fa + 1].split(',');
  SYNFAIR = args.includes('--synfair');
  const oi = args.indexOf('--only'); if (oi >= 0 && what === 'knights') ONLY = args[oi + 1].split(',');
  if (all || what === 'knights') await reportKnights(LEVEL, RARITY, stretchOf(FL).bigBoss, FL);
  if (all || what === 'families') await reportFamilies(LEVEL, RARITY, stretchOf(FL).bigBoss, FL);
  if (all || what === 'control') { const ci = args.indexOf('--cands'); if (ci >= 0) CANDS = args[ci + 1].split(','); await reportControl(); }
  if (all || what === 'deep') await reportDeep();
  if (all || what === 'gear') {
    const qi = args.indexOf('--gq'); if (qi >= 0) GEAR_Q = args[qi + 1].split(':').map(Number);
    await reportGear();
  }
  if (all || what === 'tower') { const fi = args.indexOf('--from'); await reportTower(fi >= 0 ? Number(args[fi + 1]) : 5); }
  if (all || what === 'gimmick') await reportGimmick();
  if (all || what === 'awaken') await reportAwaken();
  if (all || what === 'arena') await reportArena(LEVEL === 10 && li < 0 ? 30 : LEVEL, typeof RARITY === 'number' && ri >= 0 ? RARITY : 2);
  if (what === 'skcodes') {
    const g = (f: string) => { const i = args.indexOf(f); return i >= 0 ? args[i + 1].split(',') : []; };
    ONLY = g('--only'); CODES = g('--codes'); FK = g('--fk'); if (g('--l10').length) L10 = Number(g('--l10')[0]); if (g('--l40').length) L40 = Number(g('--l40')[0]);
    await reportSkCodes();
  }
  if (all || what === 'skills') { const oi = args.indexOf('--only'); if (oi >= 0) ONLY = args[oi + 1].split(','); const l = args.indexOf('--l10'); if (l >= 0) L10 = Number(args[l + 1]); const l4 = args.indexOf('--l40'); if (l4 >= 0) L40 = Number(args[l4 + 1]); await reportSkills(); }
  if (all || what === 'trials') await reportTrials();
  if (ji >= 0) writeFileSync(args[ji + 1], JSON.stringify(OUT, null, 1));
  console.log(`\n(${((Date.now() - t0) / 1000).toFixed(0)} s, n=${N} per point)`);
}

if (isMainThread) void main();
