/**
 * ร้านค้า: what each product gives, set against what a player earns per day from play (docs: HANDOFF_TH.md, หัวข้อร้านค้า).
 *
 *   npm run shop-income
 *
 * An ESTIMATE from the game's own reward formulas (core/meta.ts battleLoot, game/quests.ts DAILY, core/arena.ts
 * dailyReward / fightReward), not a measurement of real accounts. Assumptions, all printed with the table:
 *  - "Lv.N" = a team of Lv.N knights whose highest tower floor is about N (the floor's reference level is the floor itself)
 *  - one day = one 06:00 Thai game day; the repeat-farming limiter pays 100% for the first 30 repeat fights
 *  - เบา (light): 4 daily tasks, the arena daily chest + 5 attacks (half won), 20 fights by hand on cleared floors
 *    (15 regular, 4 elite, 1 boss)
 *  - จริงจัง (active): the same + 10 sweeps of the top cleared block (each: 8 regular fights + the 2 boss floors, paid in
 *    full) + 10 more fights by hand (30 in all)
 *  - left out (so the income is UNDER-counted): weekly tasks and chests, city / empire writs, first-clear rewards,
 *    drops of gear (gear is sold for gold), the hire board, events
 *  - not counted at all, because no product sells it: shards, crystals, fate stones, boss cores, rarity stones
 */
import { battleLoot } from '../src/core/meta';
import { dailyReward, fightReward } from '../src/core/arena';
import { DAILY } from '../src/game/quests';
import { PASS, PASS_FREE, PASS_PREMIUM, PASS_SHARDS_CAP, passTotals } from '../src/game/pass';
import { PRODUCTS, SHOP_RES, bundleLine, type Bundle } from '../src/core/shop';

type Inc = Record<string, number>;
const add = (a: Inc, b: Inc, k = 1) => { for (const [r, n] of Object.entries(b)) a[r] = (a[r] ?? 0) + n * k; return a; };
const fights = (F: number, regular: number, elite: number, boss: number): Inc => {
  const t: Inc = {};
  add(t, battleLoot(F, 'normal') as unknown as Inc, regular);
  add(t, battleLoot(F, 'elite') as unknown as Inc, elite);
  add(t, battleLoot(F, 'boss') as unknown as Inc, boss);
  return t;
};
/** the average reward of one daily task, times the 4 a player is dealt (every task done) */
const dailyTasks = (F: number): Inc => {
  const t: Inc = {};
  for (const d of DAILY) add(t, d.reward(F) as unknown as Inc, 4 / DAILY.length);
  return t;
};
const arena = (F: number): Inc => {
  const d = dailyReward(3, F), w = fightReward(true, F);
  return { gold: d.gold + 2.5 * w.gold, ore: d.ore };
};
const light = (F: number): Inc => add(add(add({}, fights(F, 15, 4, 1)), dailyTasks(F)), arena(F));
const active = (F: number): Inc => add(add(add(light(F), fights(F - 5, 8, 0, 2), 10), fights(F, 8, 2, 0)), {});

const fmt = (n: number) => Math.round(n).toLocaleString('en-US');
const cols = [...SHOP_RES];
const row = (label: string, i: Inc) => `${label.padEnd(34)}${cols.map(c => fmt(i[c] ?? 0).padStart(10)).join('')}`;
console.log(`${''.padEnd(34)}${cols.map(c => c.padStart(10)).join('')}`);
const levels = [60, 100];
for (const F of levels) {
  console.log(`-- Lv.${F} (floor ~${F})`);
  console.log(row('income / day, light', light(F)));
  console.log(row('income / day, active', active(F)));
  for (const p of PRODUCTS) {
    if (p.daily) {
      console.log(row(`${p.id} daily claim`, p.daily as Inc));
      const share = (b: Bundle, i: Inc) => cols.map(c => (b[c] ? `${c} ${((b[c]! / (i[c] || 1)) * 100).toFixed(0)}%` : '')).filter(Boolean).join(', ');
      console.log(`    as a share of a light day: ${share(p.daily, light(F))}`);
      console.log(`    as a share of an active day: ${share(p.daily, active(F))}`);
      const month = add(add({}, p.daily as Inc, 30), p.grant as Inc);
      console.log(row(`${p.id} 30 days in all`, month));
      console.log(row('income x 30 days, light', Object.fromEntries(Object.entries(light(F)).map(([k, v]) => [k, v * 30]))));
    } else if (p.kind === 'season' || p.rarityStones) {
      console.log(`${p.id}: no resources in its grant (${p.kind === 'season' ? 'premium row of the Battle Pass, see below' : 'one each of the four rarity stones, account-bound'})`);
    } else {
      console.log(row(`${p.id} (once)`, p.grant as Inc));
      const days = (i: Inc) => cols.filter(c => p.grant[c]).map(c => `${c} = ${((p.grant[c]! / (i[c] || 1))).toFixed(1)} days`).join(', ');
      console.log(`    light-day equivalents: ${days(light(F))}`);
      console.log(`    active-day equivalents: ${days(active(F))}`);
    }
  }
}
console.log('\ncontents:');
for (const p of PRODUCTS) console.log(`${p.id}: grant [${bundleLine(p.grant)}]${p.daily ? ` daily [${bundleLine(p.daily)}]` : ''}`);

// ---- Battle Pass: what each row pays in a whole season against 28 days of a light player's income ----
// Method: the free row and the premium row are summed from PASS_FREE / PASS_PREMIUM (passTotals); the income is the 'light'
// player's day above (15 regular + 4 elite + 1 boss fights, the daily tasks and the arena) times the 28 days of a season.
// A light day is the generous yardstick (an ordinary player does at least that on the days they play at all).
console.log(`\n== Battle Pass, ${PASS.days} days; shards cap free ${PASS_SHARDS_CAP.f} / premium ${PASS_SHARDS_CAP.p} ==`);
const passRes = (lane: 'f' | 'p'): Inc => passTotals(lane).res;
const gold = (rows: readonly { gold: number }[]) => rows.reduce((n, r) => n + r.gold, 0);
for (const F of levels) {
  const season = add({}, light(F), PASS.days);
  console.log(`-- Lv.${F}: ${PASS.days} days of light income`);
  console.log(row('income x 28 days, light', season));
  const free = passRes('f'), prem = passRes('p');
  console.log(row('pass free row (all 28 levels)', free));
  console.log(row('pass premium row (all 28 levels)', prem));
  const pct = (a: Inc) => cols.filter(c => a[c] && season[c]).map(c => `${c} ${((a[c]! / season[c]) * 100).toFixed(1)}%`).join(', ');
  console.log(`    free row as a share of the season's light income: ${pct(free)}`);
  console.log(`    premium row as a share of it:                     ${pct(prem)}`);
  console.log(`    premium / free: ${cols.filter(c => free[c] && prem[c]).map(c => `${c} x${(prem[c]! / free[c]!).toFixed(1)}`).join(', ')} (gold ${gold(PASS_PREMIUM)} vs ${gold(PASS_FREE)})`);
}
const pk = passTotals('p').pick, rs = passTotals('f').rarity;
console.log(`rarity stones (free): ${JSON.stringify(rs)}; family-pick stones (premium): ${JSON.stringify(pk)}; none of them is in the income above (the comparison is for the resources)`);
