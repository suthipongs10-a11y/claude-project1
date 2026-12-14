/**
 * Calibration of the Colosseum (core/colosseum.ts): opt-in, never part of `vitest run`, deterministic (same seeds, same
 * table: same numbers).
 *
 *   npm run colosseum-balance -- [--n 60] [--bands 0,1,2,3,4,5] [--tiers 1,2,3,4,5] [--floor 100] [--from 0] [--cost 12]
 *       [--allies auto|bots|same] [--set tiers.3.atkMul=1.2,blend=0.5] [--scale "[[400,6,0.05,20],...]"] [--detail]
 *       [--roles] [--dump file.json] [--tsv]
 *
 * Six power bands of the player's knight (listed in power order below), five tiers. For each (band, tier) `n` fights are
 * played the way the OFFLINE game plays them: the player's knight (a different class every fight, drawn from the summon
 * pool, built with the audit builders) among nine others at 0.7x - 1.3x of its power (generated gladiators; for bands
 * above what the generated ladder reaches, knights of the player's own stage = a lobby of equals: `--allies auto`), against
 * the tier's boss, with the colosseum's bookkeeping (coloSimulate). Per cell it prints:
 *   survivors    mean number of the ten standing at the end (target 1.5-3.5)
 *   you          the player's knight standing at the end (target 20-40% on the tier that matches the band; no matched band
 *                below 8% or above 55%)
 *   boss killed  fights the boss died in (target 3-10%), time-outs, wipes
 *   gold back    expected gold paid back as a share of the fee (target 40-70%), item value in gold-equivalent per fight
 * `--roles` prints the role-score table over the matched cells (mean score per role, within +-12 of each other, and how
 * often each role holds rank 1). `--dump f` writes every gladiator's raw components for fitting COLOSSEUM.score.e.
 * `--cost N` also prints the cost of a brawl of 8 sides for the same machine (the server's yardstick, ~250 ms).
 */
import { performance } from 'node:perf_hooks';
import { snapOf } from '../src/core/arena';
import { DT, type PartyMember } from '../src/core/battle';
import { writeFileSync } from 'node:fs';
import { COLO_BOSSES, COLOSSEUM, ITEM_GOLD, coloBots, coloFee, coloResult, coloSimulate, createColosseum, itemValue, type ColoMatchInit, type ColoResult, type Gladiator } from '../src/core/colosseum';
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
const STAGES: { name: string; st: Stage; gen: boolean }[] = [
  { name: 'Lv.20 common (fresh)', gen: true, st: { name: 'c20', level: 20, rarity: 0, growth: 'C', roll: 1, awaken: 0, skillLv: 1, fate: false, crest: 0, research: 0 } },
  { name: 'Lv.40 uncommon', gen: true, st: { name: 'u40', level: 40, rarity: 1, growth: 'C', roll: 1, awaken: 0, skillLv: 2, gear: { tier: 2, quality: 1, plus: 2, sets: false }, fate: true, crest: 0, research: 0 } },
  { name: 'Lv.60 rare', gen: true, st: { name: 'r60', level: 60, rarity: 2, growth: 'B', roll: 1, awaken: 1, skillLv: 3, gear: { tier: 3, quality: 2, plus: 3, sets: false }, fate: true, crest: 0, research: 1 } },
  { name: 'Lv.80 epic', gen: true, st: { name: 'e80', level: 80, rarity: 3, growth: 'B', roll: 1, awaken: 1, skillLv: 4, gear: { tier: 4, quality: 2, plus: 4, sets: false }, fate: true, crest: 1, research: 1 } },
  { name: 'Lv.100 epic + skills', gen: false, st: { name: 'e100', level: 100, rarity: 3, growth: 'B', roll: 1, awaken: 2, skillLv: 5, gear: { tier: 5, quality: 3, plus: 5, sets: false }, fate: true, crest: 1, research: 2 } },
  { name: 'Lv.120 legend + gear', gen: false, st: { name: 'l120', level: 120, rarity: 4, growth: 'A', roll: 1.05, awaken: 3, skillLv: 5, gear: { tier: 8, quality: 4, plus: 10, sets: true }, fate: true, crest: 2, research: 3 } },
];
/** the tier whose ref is nearest the band's power (in log): where the band is "at home" */
const matched = (power: number) => COLOSSEUM.tiers.reduce((best, t, i) => Math.abs(Math.log(t.ref / power)) < Math.abs(Math.log(COLOSSEUM.tiers[best].ref / power)) ? i : best, 0) + 1;
/** `--allies same`: the other nine are knights of the player's own stage (a lobby of equals, e.g. online between strong players), not generated gladiators */
const ALLIES = arg('allies', 'auto');

interface Job { band: number; tier: number; g: number }
interface GRow { role: string; power: number; alive: boolean; score: number; rank: number; d: number; t: number; s: number; c: number; me: boolean }
interface Res { band: number; tier: number; g: number; role: string; classId: string; power: number; mean: number; boss: string; end: ColoResult['end']; time: number; survivors: number; you: boolean; killed: boolean;
  top: boolean; hp: number; bossHp: number; ms: number; ticks: number; coin: number; gold: number; fee: number; itemGold: number; rows: GRow[] }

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
  const seed = `colo-bal|${j.band}|${j.tier}|${j.g}`;
  const same = ALLIES === 'same' || (ALLIES === 'auto' && !STAGES[j.band].gen);
  const others: Gladiator[] = same
    ? Array.from({ length: 9 }, (_, i) => {
      const c = SUMMON_POOL[Math.floor(new Rng(seedState(`${seed}|ally|${i}`)).next() * SUMMON_POOL.length)];
      const a = buildKnight(c, STAGES[j.band].st, { uuid: `al${i}`, seed: `${seed}|${i}` });
      const snap = snapOf([{ knight: a.knight, slot: 0, bonus: a.bonus }]);
      return { name: `al${i}`, kind: 'player' as const, power: snap.power, snap };
    })
    : coloBots(seed, mine.power, 9, COLOSSEUM.size, i => `${seed}|${i}`).map(b => ({ name: b.name, kind: 'bot' as const, power: b.snap.power, snap: b.snap, rating: b.rating }));
  const m: ColoMatchInit = { id: `b${j.g}`, seed, tier: j.tier, gladiators: [{ name: 'you', kind: 'you', power: mine.power, snap: mine }, ...others] };
  const t0 = performance.now();
  const s = createColosseum(m);
  coloSimulate(s, COLOSSEUM.fight.limit + 10);
  const ms = performance.now() - t0;
  const ticks = Math.round(s.time / DT);
  const r = coloResult(m, s, FLOOR);
  const boss = s.units.find(u => u.boss && u.side === 'e')!;
  const rows: GRow[] = r.rows.map(x => ({ role: x.role, power: x.power, alive: x.alive, score: x.score, rank: x.rank, d: x.raw.d, t: x.raw.t, s: x.raw.s, c: x.raw.c, me: x.ix === 0 }));
  return { band: j.band, tier: j.tier, g: j.g, role: CLASSES[classId].role, classId, power: mine.power, mean: m.gladiators.reduce((a, x) => a + x.power, 0) / m.gladiators.length, boss: boss.defId,
    end: r.end, time: r.time, survivors: r.survivors, you: r.survived, killed: r.bossKilled, top: r.top === 0, hp: r.rows[0].hp, bossHp: r.boss.hp, ms, ticks,
    coin: r.reward.arenaCoin, gold: r.reward.gold, fee: r.fee, itemGold: itemValue(r.reward.items, r.reward.arenaCoin), rows };
}
serveWorker(run);

const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);

async function main() {
  const N = Number(arg('n', '60')), from = Number(arg('from', '0'));
  const bands = arg('bands', '0,1,2,3,4,5').split(',').map(Number);
  const tiers = arg('tiers', '1,2,3,4,5').split(',').map(Number);
  const jobs: Job[] = bands.flatMap(b => tiers.flatMap(t => Array.from({ length: N }, (_, g) => ({ band: b, tier: t, g: from + g }))));
  const res = await runPool<Job, Res>(jobs, 2);
  console.log(`colosseum balance: n=${N} per cell, highest floor ${FLOOR}, tiers ${COLOSSEUM.tiers.map((t, i) => `${i + 1}:fee ${coloFee(FLOOR, i + 1)} hp x${t.hpMul} atk x${t.atkMul}`).join(' | ')}; blend ${COLOSSEUM.blend}, limit ${COLOSSEUM.fight.limit} s`);
  console.log(`item yardstick (gold-eq): ${Object.entries(ITEM_GOLD).map(([k, v]) => `${k} ${v}`).join(', ')}`);
  const ok = (v: boolean) => (v ? 'ok ' : 'MISS');
  const matchedCells: Res[] = [];
  for (const b of bands) {
    const mt = matched(mean(res.filter(x => x.band === b).map(x => x.power)));
    console.log(`\n== ${STAGES[b].name}: player power mean ${fmt(mean(res.filter(x => x.band === b).map(x => x.power)))}, home tier ${mt}, lobby ${ALLIES === 'auto' ? (STAGES[b].gen ? 'generated' : 'equals') : ALLIES}`);
    console.log('  tier  n   survivors  you     boss killed  time-out  wipe   gold back  items (gold-eq/fight)  boss HP left (mean/p10)  ms');
    for (const t of tiers) {
      const R = res.filter(x => x.band === b && x.tier === t);
      if (!R.length) continue;
      const n = R.length, f = (p: (x: Res) => boolean) => R.filter(p).length / n;
      const sv = mean(R.map(x => x.survivors)), you = f(x => x.you), kill = f(x => x.killed), tm = f(x => x.end === 'time'), wipe = f(x => x.end === 'wipe');
      const back = mean(R.map(x => x.gold)) / mean(R.map(x => x.fee)), itg = mean(R.map(x => x.itemGold));
      const home = t === mt;
      if (home) matchedCells.push(...R);
      const flag = home ? `  [surv 1.5-3.5 ${ok(sv >= 1.5 && sv <= 3.5)} you 20-40 ${ok(you >= 0.2 && you <= 0.4)} band 8-55 ${ok(you >= 0.08 && you <= 0.55)} kill 3-10 ${ok(kill >= 0.03 && kill <= 0.1)} back 40-70 ${ok(back >= 0.4 && back <= 0.7)}]` : '';
      console.log(`  ${home ? '*' : ' '}${t}   ${String(n).padStart(3)}  ${sv.toFixed(2).padStart(6)}    ${pc(you).padStart(5)}   ${pc(kill).padStart(5)}        ${pc(tm).padStart(5)}    ${pc(wipe).padStart(5)}  ${pc(back).padStart(5)}      ${fmt(itg).padStart(8)}             ${pc(mean(R.map(x => x.bossHp))).padStart(5)}/${pc([...R.map(x => x.bossHp)].sort((a, b) => a - b)[Math.floor(n * 0.1)]).padStart(5)}           ${mean(R.map(x => x.ms)).toFixed(0)}${flag}`);
      if (has('detail')) {
        const roles = [...new Set(R.map(x => x.role))].sort();
        console.log(`      you survive by role: ${roles.map(ro => { const q = R.filter(x => x.role === ro); return `${ro} ${pc(q.filter(x => x.you).length / q.length)} (${q.length})`; }).join(', ')}`);
        const bosses = [...new Set(R.map(x => x.boss))].sort();
        console.log(`      by boss (fights, you, killed): ${bosses.map(id => { const q = R.filter(x => x.boss === id); return `${id} ${q.length} ${pc(q.filter(x => x.you).length / q.length)} ${pc(q.filter(x => x.killed).length / q.length)}`; }).join(' | ')}`);
      }
      if (has('tsv')) console.log(`TSV\t${b}\t${t}\t${sv.toFixed(3)}\t${you.toFixed(3)}\t${kill.toFixed(3)}\t${tm.toFixed(3)}\t${back.toFixed(3)}\t${itg.toFixed(0)}`);
    }
  }
  if (has('roles')) {
    // every gladiator of every fight on its band's home tier (the ten knights of a fight)
    const rows = matchedCells.flatMap(x => x.rows.map(r => ({ ...r, tier: x.tier })));
    const fights = matchedCells.length;
    const roles = [...new Set(rows.map(r => r.role))].sort();
    console.log(`\nrole scores over the home tiers (${fights} fights, ${rows.length} gladiators)`);
    console.log('  role      n     mean   survivors  fallen   rank-1 share (of fights)  rank-1 per 100 of the role');
    const means: number[] = [];
    for (const ro of roles) {
      const q = rows.filter(r => r.role === ro);
      const sv = q.filter(r => r.alive), fl = q.filter(r => !r.alive);
      const r1 = q.filter(r => r.rank === 1).length;
      means.push(mean(q.map(r => r.score)));
      console.log(`  ${ro.padEnd(8)} ${String(q.length).padStart(5)}  ${mean(q.map(r => r.score)).toFixed(1).padStart(5)}   ${mean(sv.map(r => r.score)).toFixed(1).padStart(6)}    ${mean(fl.map(r => r.score)).toFixed(1).padStart(5)}    ${pc(r1 / fights).padStart(6)}                   ${(100 * r1 / q.length).toFixed(1)}`);
    }
    const spread = Math.max(...means) - Math.min(...means);
    console.log(`  spread of the role means ${spread.toFixed(1)} points [within 12: ${ok(spread <= 12)}]; every role reaches rank 1: ${ok(roles.every(ro => rows.some(r => r.role === ro && r.rank === 1)))}`);
  }
  const dump = arg('dump', '');
  if (dump) {
    writeFileSync(dump, JSON.stringify(res.flatMap(x => x.rows.map(r => ({ band: x.band, tier: x.tier, ...r })))));
    console.log(`\ndumped ${res.length * 10} gladiator rows to ${dump}`);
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
