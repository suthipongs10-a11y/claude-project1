/**
 * How a player fares in งานประลองของราชา against the houses (core/tourney.ts), opt-in, never part of `vitest run`.
 *
 *   npm run tourney-balance -- [--n 200] [--tier daily|royal|both] [--fixed | --scaled]   (env TB_KNOTS: other knots, for tuning)
 *
 * Same conventions as scripts/isoBalance.ts (vite SSR bundle, worker threads). For a weak (just past the arena's
 * floor 10), a mid (floor ~30) and a strong (floor ~70) player it builds n different teams the way a player of that
 * progress might field them, enters each alone (the offline case: the team is the reference) into a different
 * tournament, draws the bracket twice — with the houses scaled around the player (now) and with the tier's fixed
 * range (before, or `--fixed` alone) — and plays the player's path through it with the real match seeds (only the
 * matches the player meets, and the ones deciding who they meet). Reports, per player and draw:
 *   R1 win   the player won their first match
 *   rounds   matches won on average (a 16 bracket has 4 rounds, a 32 bracket 5)
 *   title    the player won the tournament
 *   seed     the player's average seed, and the houses' power as multiples of the player's (min / median / max)
 */
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { cpus } from 'node:os';
import { emptyBonus, type PartyMember } from '../src/core/battle';
import { CLASSES } from '../src/core/data';
import { rollKnight } from '../src/core/knight';
import { RARITY_ODDS, SUMMON_POOL } from '../src/core/meta';
import { Rng, seedState } from '../src/core/rng';
import { applySynergies } from '../src/core/synergy';
import * as ITEMS from '../src/core/items';
import { snapOf } from '../src/core/arena';
import { fieldSimulate } from '../src/core/field/field';
import { ISO_PVP } from '../src/core/isoPvp';
import { buildBracket, createMatch, houseOf, matchSeed, roundsOf, seedOrder, tidOf, TOURNEY, type Bracket, type TEntrant, type Tier } from '../src/core/tourney';

// tuning: TB_KNOTS='[[0,0.6],[0.5,1],[1,1.5]]' tries other knots than TOURNEY.scale.knots (every worker reads it)
if (process.env.TB_KNOTS) TOURNEY.scale.knots = JSON.parse(process.env.TB_KNOTS) as [number, number][];

type Who = 'weak' | 'mid' | 'strong';
interface Job { who: Who; i: number; tier: Tier; fixed: boolean }
interface Res { who: Who; tier: Tier; fixed: boolean; power: number; won: number; rounds: number; title: boolean; seed: number; mults: number[]; fights: [ratio: number, win: boolean][] }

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
    if (r.next() < 0.15) continue; // a slot or two still empty
    let it = ITEMS.rollItem(r, `g-${slot}`, floor, 'elite', slot, q as ITEMS.Quality);
    for (let n = 0; n < 400 && !ITEMS.canEquip(classId, it); n++) it = ITEMS.rollItem(r, `g-${slot}`, floor, 'elite', slot, q as ITEMS.Quality);
    it.plus = plus;
    worn.push(it);
    ITEMS.addItemBonus(b, it);
  }
  ITEMS.addSetBonus(b, worn);
}

/** a player's five of this progress: level around the floor, the best rarities of a natural roster, typical gear */
const PROFILE: Record<Who, { floor: number; lv: [number, number]; rar: number; q: [number, number]; plus: [number, number]; geared: number }> = {
  weak: { floor: 11, lv: [7, 14], rar: 0, q: [0, 1], plus: [0, 2], geared: 0.5 },
  mid: { floor: 30, lv: [20, 34], rar: 1, q: [1, 2], plus: [2, 5], geared: 0.85 },
  strong: { floor: 70, lv: [55, 80], rar: 2, q: [2, 4], plus: [5, 9], geared: 1 },
};
function playerTeam(who: Who, i: number): PartyMember[] {
  const P = PROFILE[who];
  const r = new Rng(seedState(`tb-${who}-${i}`));
  const ids = Array.from({ length: 5 }, () => r.pick(SUMMON_POOL));
  const slots = arrangeSlots(ids);
  const span = (a: [number, number]) => a[0] + Math.floor(r.next() * (a[1] - a[0] + 1));
  const geared = r.next() < P.geared;
  const party: PartyMember[] = ids.map((c, k) => {
    // a player fields their best: the better of a few natural rolls, plus a bit with progress
    const rarity = Math.min(7, Math.max(natRarity(r), natRarity(r), natRarity(r)) + (r.next() < 0.5 ? P.rar : 0));
    const kn = rollKnight(r, c, `u${k}`, rarity, span(P.lv));
    const bonus = emptyBonus();
    if (geared) gearUp(bonus, c, span(P.q), span(P.plus), P.floor, r);
    return { knight: kn, slot: slots[k], bonus };
  });
  for (const m of party) applySynergies(m.bonus!, ids);
  return party;
}

const play = (s: Parameters<typeof fieldSimulate>[0]) => { fieldSimulate(s, ISO_PVP.fight.limit + 5); return s; };

/** the player's path through the bracket: winners of the subtrees they meet decided with the real seeds */
function path(br: Bracket, me: number): { won: number; rounds: number; fights: [number, boolean][] } {
  const rounds = roundsOf(br.size);
  const memo = new Map<string, number>();
  // winner slot of the block of 2^(r+1) slots starting at lo (the match of round r, index lo >> (r + 1))
  const winner = (lo: number, r: number): number => {
    if (r < 0) return lo;
    const k = `${lo}|${r}`;
    const hit = memo.get(k);
    if (hit !== undefined) return hit;
    const a = winner(lo, r - 1), b = winner(lo + 2 ** r, r - 1);
    const s = play(createMatch(br.slots[a], br.slots[b], matchSeed(br.tid, r, lo >> (r + 1))));
    const w = s.result === 'win' ? a : b;
    memo.set(k, w);
    return w;
  };
  let won = 0;
  const fights: [number, boolean][] = [];
  for (let r = 0; r < rounds; r++) {
    const lo = (me >> (r + 1)) << (r + 1);
    const half = 2 ** r, mine = me - lo < half ? lo : lo + half, other = mine === lo ? lo + half : lo;
    const opp = winner(other, r - 1);
    const win = winner(lo, r) === me;
    fights.push([br.slots[opp].power / br.slots[me].power, win]);
    if (!win) break;
    won++;
  }
  return { won, rounds, fights };
}

function run(j: Job): Res {
  const snap = snapOf(playerTeam(j.who, j.i));
  const me: TEntrant = { id: 'me', name: 'me', power: snap.power, house: houseOf('me'), snap };
  // a different tournament for every sample (daily n / royal n far from any real date's pins)
  const tid = tidOf(j.tier, 5000 + j.i * 7 + (j.who === 'weak' ? 0 : j.who === 'mid' ? 1 : 2));
  const br = buildBracket(tid, [me], j.fixed);
  const slot = br.slots.findIndex(e => e.id === 'me');
  const { won, rounds, fights } = path(br, slot);
  const mults = br.slots.filter(e => e.bot).map(e => e.power / snap.power).sort((a, b) => a - b);
  return { who: j.who, tier: j.tier, fixed: j.fixed, power: snap.power, won, rounds, title: won === rounds, seed: seedOrder(br.size)[slot], mults, fights };
}

async function runAll(jobs: Job[]): Promise<Res[]> {
  const n = Math.max(1, Math.min(Number(process.env.BAL_WORKERS) || cpus().length, 8));
  const out: Res[] = new Array(jobs.length);
  let next = 0;
  await Promise.all(Array.from({ length: n }, () => new Promise<void>((done, fail) => {
    const w = new Worker(new URL(import.meta.url));
    const feed = () => {
      if (next >= jobs.length) { void w.terminate(); done(); return; }
      const start = next; next = Math.min(jobs.length, next + 2);
      w.postMessage({ start, jobs: jobs.slice(start, next) });
    };
    w.on('message', (m: { start: number; res: Res[] }) => { m.res.forEach((x, i) => (out[m.start + i] = x)); feed(); });
    w.on('error', fail);
    feed();
  })));
  return out;
}
if (!isMainThread) parentPort!.on('message', (m: { start: number; jobs: Job[] }) => parentPort!.postMessage({ start: m.start, res: m.jobs.map(run) }));

const pct = (x: number) => `${(x * 100).toFixed(1)}%`;
/** 95% interval half-width of a rate */
const ci = (p: number, n: number) => `±${(196 * Math.sqrt(p * (1 - p) / Math.max(1, n))).toFixed(1)}`;

async function main() {
  const args = process.argv.slice(2);
  const N = Number(args[args.indexOf('--n') + 1]) || 200;
  const tierArg = args.includes('--tier') ? args[args.indexOf('--tier') + 1] : 'both';
  const tiers: Tier[] = tierArg === 'both' ? ['daily', 'royal'] : [tierArg as Tier];
  const gens = args.includes('--fixed') ? [true] : args.includes('--scaled') ? [false] : [true, false];
  const jobs: Job[] = [];
  for (const who of ['weak', 'mid', 'strong'] as Who[]) for (const tier of tiers) for (const fixed of gens) for (let i = 0; i < N; i++) jobs.push({ who, i, tier, fixed });
  const t0 = Date.now();
  const rs = await runAll(jobs);
  console.log(`# King's tournament vs the houses — ${rs.length} brackets, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  console.log('One real player (the offline case: the player is the reference). fixed = houses from the tier range (before); scaled = houses around the player (now).\n');
  console.log('| player | tier | houses | n | player power (median) | R1 win | avg rounds won | title | avg seed | houses ÷ player (min / median / max) |');
  console.log('|---|---|---|---|---|---|---|---|---|---|');
  for (const who of ['weak', 'mid', 'strong'] as Who[]) for (const tier of tiers) for (const fixed of gens) {
    const b = rs.filter(r => r.who === who && r.tier === tier && r.fixed === fixed);
    if (!b.length) continue;
    const n = b.length;
    const r1 = b.filter(r => r.won >= 1).length / n, title = b.filter(r => r.title).length / n;
    const pw = b.map(r => r.power).sort((a, c) => a - c)[Math.floor(n / 2)];
    const med = (f: (r: Res) => number) => { const a = b.map(f).sort((x, y) => x - y); return a[Math.floor(a.length / 2)]; };
    console.log(`| ${who} | ${tier} | ${fixed ? 'fixed' : 'scaled'} | ${n} | ${pw} | ${pct(r1)} ${ci(r1, n)} | ${(b.reduce((s, r) => s + r.won, 0) / n).toFixed(2)} / ${b[0].rounds} | ${pct(title)} ${ci(title, n)} | ${(b.reduce((s, r) => s + r.seed, 0) / n).toFixed(1)} | ${med(r => r.mults[0]).toFixed(2)} / ${med(r => r.mults[Math.floor(r.mults.length / 2)]).toFixed(2)} / ${med(r => r.mults[r.mults.length - 1]).toFixed(2)} |`);
  }
  // every player together, per draw (all three are at the reference when alone)
  console.log('\n| houses | tier | n | R1 win | avg rounds won | title |\n|---|---|---|---|---|---|');
  for (const fixed of gens) for (const tier of tiers) {
    const b = rs.filter(r => r.fixed === fixed && r.tier === tier), n = b.length;
    const r1 = b.filter(r => r.won >= 1).length / n, title = b.filter(r => r.title).length / n;
    console.log(`| ${fixed ? 'fixed' : 'scaled'} | ${tier} | ${n} | ${pct(r1)} ${ci(r1, n)} | ${(b.reduce((s, r) => s + r.won, 0) / n).toFixed(2)} | ${pct(title)} ${ci(title, n)} |`);
  }
  // how the player does against a house by the house's power ÷ the player's (every match played above)
  const bins = [0, 0.7, 0.8, 0.9, 0.95, 1, 1.05, 1.1, 1.2, 1.3, 1.5, 99];
  const fs = rs.flatMap(r => r.fights);
  console.log('\n| opponent ÷ player | matches | player wins |\n|---|---|---|');
  for (let i = 0; i + 1 < bins.length; i++) {
    const b = fs.filter(([x]) => x >= bins[i] && x < bins[i + 1]);
    if (b.length) console.log(`| ${bins[i]}–${bins[i + 1] === 99 ? '' : bins[i + 1]} | ${b.length} | ${pct(b.filter(f => f[1]).length / b.length)} |`);
  }
}
if (isMainThread) void main();
