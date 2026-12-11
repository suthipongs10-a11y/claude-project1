/**
 * Boss kit balance harness (opt-in, never part of `vitest run`).
 *
 *   npm run boss-kits -- [--n 300] [--json out.json] [--deep | --deepOnly] [--only F10_BOSS] [--cmp base.json]
 *
 * Every boss encounter of the tower at its own floor (and with --deep also the repeat at floor + 40), fought by
 * seeded teams of three compositions: `ref` (shield knight, sword knight, paladin, bow knight, mage), `mix`
 * (natural-mix classes, as scripts/powerCalib.ts) and `glass` (natural mix with no tank and no healer). Team
 * strength spreads over the power bands (level 0.5x..2.6x the floor, with / without gear, some carrying damage)
 * so every band of core/powerCheck.ts gets samples. Same seeds always build the same teams, so two runs (before /
 * after a kit change) are compared fight by fight.
 *
 * Per boss and band it prints win rate and knight-death rate, and the fairness numbers: the largest share of a
 * knight's max HP one boss blow took (all fights, and fights at level ≥ floor with the knight at full HP), and
 * the longest a knight stayed stunned in one go.
 */
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { cpus } from 'node:os';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createBattle, emptyBonus, tick, type PartyMember } from '../src/core/battle';
import { CLASSES, ENCOUNTERS, ENEMIES } from '../src/core/data';
import { rollKnight } from '../src/core/knight';
import { RARITY_ODDS, SUMMON_POOL } from '../src/core/meta';
import { Rng, seedState } from '../src/core/rng';
import { applySynergies } from '../src/core/synergy';
import * as ITEMS from '../src/core/items';
import { bandOf, checkBattle, sidePower } from '../src/core/powerCheck';
import { stretchOf } from '../src/game/stretches';

type Comp = 'ref' | 'mix' | 'glass';
/** `key`: the boss slot (its first-pass encounter id): seeds and the --cmp pairing go by it, so a legend boss on a
 *  deep floor is compared with the old boss it replaced, against the same teams */
interface Job { enc: string; key: string; floor: number; comp: Comp; seed: string }
interface Res { enc: string; key?: string; floor: number; comp: Comp; ratio: number; win: boolean; death: boolean; dead: number; time: number;
  /** largest single boss blow as a share of the target's max HP, and the same counting only knights hit at full HP */
  /** the foe side's power at the start (core/powerCheck.ts sidePower): what the power bar weighs */
  foe?: number;
  hit: number; hitFull: number; hitSkill: string; lvl: number; stun: number; role: string;
  /** what dealt each knight's last blow (skill id, a status for damage over time, or the source's kind) */
  killers: string[] }

const REF = ['K003', 'K001', 'K031', 'K021', 'K062'];
const BOSS_ENC: [string, number][] = [['F5_BOSS', 5], ['F10_BOSS', 10], ['W5_BOSS', 15], ['W10_BOSS', 20], ['H5_BOSS', 25], ['H10_BOSS', 30], ['C5_BOSS', 35], ['C10_BOSS', 40]];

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
const soft = (c: string) => CLASSES[c].role === 'Tank' || CLASSES[c].family === 'guardian' || CLASSES[c].role === 'Support' || CLASSES[c].family === 'holy';

function team(j: Job): { party: PartyMember[]; hurt: number[]; lvl: number } {
  const r = new Rng(seedState(`bk-${j.comp}-${j.seed}`));
  let ids: string[];
  if (j.comp === 'ref') ids = REF.slice();
  else {
    const pool = j.comp === 'glass' ? SUMMON_POOL.filter(c => !soft(c)) : SUMMON_POOL;
    ids = Array.from({ length: 5 }, () => r.pick(pool));
  }
  const slots = arrangeSlots(ids);
  const lvl = Math.max(1, Math.min(100, Math.round(j.floor * Math.exp(Math.log(0.5) + r.next() * Math.log(2.6 / 0.5)))));
  const geared = r.next() < 0.6;
  const q = Math.min(4, Math.floor(r.next() * (1 + j.floor / 15)));
  const plus = Math.floor(r.next() * Math.min(10, 2 + j.floor / 8));
  const hurt = r.next() < 0.2;
  const party: PartyMember[] = ids.map((c, i) => {
    const k = rollKnight(r, c, `u${i}`, j.comp === 'ref' ? 2 : natRarity(r), lvl);
    const bonus = emptyBonus();
    if (geared) gearUp(bonus, c, q, plus, Math.max(1, Math.round(j.floor * (0.6 + r.next() * 0.5))), r);
    return { knight: k, slot: slots[i], bonus };
  });
  for (const m of party) applySynergies(m.bonus!, ids);
  return { party, hurt: party.map(() => (hurt ? 0.4 + r.next() * 0.55 : 1)), lvl };
}

function run(j: Job): Res {
  const { party, hurt, lvl } = team(j);
  const enc = ENCOUNTERS.find(e => e.id === j.enc)!;
  const probe = createBattle(party, enc, j.floor, `bk-${j.seed}`);
  party.forEach((m, i) => { if (hurt[i] < 1) m.hp = Math.max(1, Math.floor(probe.units.find(u => u.id === `p${m.slot}`)!.maxHp * hurt[i])); });
  const s = createBattle(party, enc, j.floor, `bk-${j.seed}`);
  const c = checkBattle(s);
  const foe = sidePower(s, 'e');
  const bosses = new Set(s.units.filter(u => u.boss).map(u => u.id));
  let hit = 0, hitFull = 0, hitSkill = '', role = '';
  const stunAt: Record<string, number> = {};
  let stun = 0;
  const killers: string[] = [];
  const hpBefore: Record<string, number> = {};
  while (s.phase !== 'done' && s.time < 160) {
    for (const u of s.units) hpBefore[u.id] = u.hp;
    const ev = tick(s);
    for (const e of ev) {
      if (e.t === 'damage' && e.hp <= 0) {
        const u = s.units.find(x => x.id === e.unit)!;
        if (u.side === 'p' && !u.minion && !u.alive) {
          const src = s.units.find(x => x.id === e.source);
          killers.push(e.dot ? `dot:${e.dot}` : src?.minion ? `minion:${src.defId}` : e.skill ?? (e.reflect ? 'reflect' : '?'));
        }
      }
      if (e.t === 'damage' && bosses.has(e.source) && !e.dot && !e.reflect && e.skill) {
        const u = s.units.find(x => x.id === e.unit)!;
        if (u.side !== 'p' || u.minion) continue;
        const sh = (e.amount + e.absorbed) / u.maxHp;
        if (sh > hit) { hit = sh; hitSkill = e.skill; role = CLASSES[u.defId]?.role ?? ''; }
        if (hpBefore[u.id] >= u.maxHp && sh > hitFull) hitFull = sh;
      } else if (e.t === 'status' && e.status === 'stun') {
        const u = s.units.find(x => x.id === e.unit)!;
        if (u.side !== 'p') continue;
        if (e.on) stunAt[u.id] ??= s.time;
        else if (stunAt[u.id] !== undefined) { stun = Math.max(stun, s.time - stunAt[u.id]); delete stunAt[u.id]; }
      }
    }
  }
  const dead = s.units.filter(u => u.side === 'p' && !u.minion && !u.alive).length;
  return { enc: j.enc, key: j.key, floor: j.floor, comp: j.comp, foe, ratio: c.ratio, win: s.result === 'win', death: dead > 0, dead, time: s.time, hit, hitFull, hitSkill, lvl, stun, role, killers };
}

async function runAll(jobs: Job[]): Promise<Res[]> {
  const n = Math.max(1, Math.min(Number(process.env.BAL_WORKERS) || cpus().length, 8));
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
if (!isMainThread) parentPort!.on('message', (m: { start: number; jobs: Job[] }) => parentPort!.postMessage({ start: m.start, res: m.jobs.map(run) }));

const pct = (x: number) => (Number.isFinite(x) ? `${Math.round(x * 100)}` : '—');
const BANDS = ['green', 'yellow', 'orange', 'red'] as const;

function stats(rs: Res[]) {
  const o: Record<string, { n: number; win: number; death: number }> = {};
  for (const b of BANDS) {
    const x = rs.filter(r => bandOf(r.ratio) === b);
    o[b] = { n: x.length, win: x.filter(r => r.win).length / x.length, death: x.filter(r => r.death).length / x.length };
  }
  return o;
}

async function main() {
  const args = process.argv.slice(2);
  const N = Number(args[args.indexOf('--n') + 1]) || 300;
  const json = args.includes('--json') ? args[args.indexOf('--json') + 1] : undefined;
  const cmp = args.includes('--cmp') ? args[args.indexOf('--cmp') + 1] : undefined;
  const only = args.includes('--only') ? args[args.indexOf('--only') + 1].split(',') : undefined;
  const deep = args.includes('--deep');
  /** --deepOnly: only the deep floors (f + 40) */
  const deepOnly = args.includes('--deepOnly');
  /** --classic: the old bosses met again on the deep floors (the tower before the legend bosses), for a baseline */
  const classic = args.includes('--classic');
  const jobs: Job[] = [];
  for (const [enc, f] of BOSS_ENC) {
    if (only && !only.includes(enc)) continue;
    for (const floor of deepOnly ? [f + 40] : deep ? [f, f + 40] : [f]) {
      // the encounter the tower really holds there (legend bosses on the second pass)
      const st = stretchOf(floor);
      const real = classic ? enc : floor % 10 === 0 ? st.bigBoss : st.miniBoss;
      for (const comp of ['ref', 'mix', 'glass'] as Comp[]) for (let i = 0; i < N; i++) jobs.push({ enc: real, key: enc, floor, comp, seed: `${enc}-${floor}-${i}` });
    }
  }
  const t0 = Date.now();
  const rs = await runAll(jobs);
  const base: Res[] | undefined = cmp && existsSync(cmp) ? JSON.parse(readFileSync(cmp, 'utf8')) : undefined;
  console.log(`# Boss kits — ${rs.length} fights, ${((Date.now() - t0) / 1000).toFixed(0)} s${base ? ` (compared with ${cmp})` : ''}`);
  console.log('\nwin% / death% per power band (n); with --cmp: now (Δ vs baseline)\n');
  console.log('| boss | floor | foe power | green | yellow | orange | red | max hit (full HP, lvl≥floor) | longest stun |\n|---|---|---|---|---|---|---|---|---|');
  const K = (r: Res) => r.key ?? r.enc;
  const groups = [...new Set(rs.map(r => `${K(r)}@${r.floor}`))];
  for (const g of groups) {
    const [key, fl] = g.split('@');
    const x = rs.filter(r => K(r) === key && r.floor === +fl);
    const enc = x[0].enc;
    const st = stats(x);
    const bs = base ? stats(base.filter(r => K(r) === key && r.floor === +fl)) : undefined;
    const cell = (b: typeof BANDS[number]) => {
      const v = st[b];
      if (!v.n) return '—';
      const d = bs?.[b];
      const dd = d && d.n ? ` (${v.win - d.win >= 0 ? '+' : ''}${pct(v.win - d.win)} / ${v.death - d.death >= 0 ? '+' : ''}${pct(v.death - d.death)})` : '';
      return `${pct(v.win)} / ${pct(v.death)}${dd} n${v.n}`;
    };
    const ref = x.filter(r => r.lvl >= r.floor);
    const hm = ref.reduce((a, r) => Math.max(a, r.hitFull), 0);
    const hAll = x.reduce((a, r) => (r.hit > a.hit ? r : a), x[0]);
    const boss = ENCOUNTERS.find(e => e.id === enc)!.slots.filter(Boolean).filter(id => ENEMIES[id!].boss).map(id => ENEMIES[id!].name).join(' + ');
    const fp = (rr: Res[]) => rr.reduce((a, r) => a + (r.foe ?? 0), 0) / Math.max(1, rr.length);
    const bx = base?.filter(r => K(r) === key && r.floor === +fl);
    const fpc = `${Math.round(fp(x))}${bx?.length && bx[0].foe ? ` (${Math.round((fp(x) / fp(bx) - 1) * 100)}%)` : ''}`;
    console.log(`| ${boss} | ${fl} | ${fpc} | ${BANDS.map(cell).join(' | ')} | ${pct(hm)}% (all: ${pct(hAll.hit)}% ${hAll.hitSkill} on ${hAll.role}) | ${Math.max(...x.map(r => r.stun)).toFixed(2)} s |`);
  }
  console.log('\n### Per composition (all bands): win / death\n\n| boss@floor | ref | mix | glass |\n|---|---|---|---|');
  for (const g of groups) {
    const [key, fl] = g.split('@');
    const cells = (['ref', 'mix', 'glass'] as Comp[]).map(c => {
      const x = rs.filter(r => K(r) === key && r.floor === +fl && r.comp === c);
      const b = base?.filter(r => K(r) === key && r.floor === +fl && r.comp === c);
      const w = x.filter(r => r.win).length / x.length, d = x.filter(r => r.death).length / x.length;
      const bw = b?.length ? b.filter(r => r.win).length / b.length : undefined, bd = b?.length ? b.filter(r => r.death).length / b.length : undefined;
      return `${pct(w)} / ${pct(d)}${bw !== undefined ? ` (${pct(w - bw)} / ${pct(d - bd!)})` : ''}`;
    });
    console.log(`| ${g} | ${cells.join(' | ')} |`);
  }
  if (json) writeFileSync(json, JSON.stringify(rs));
}
if (isMainThread) void main();
