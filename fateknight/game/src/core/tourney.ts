/**
 * งานประลองของราชา (the King's Tournament): city-level knockout tournaments on the iso field (core/field/duel.ts),
 * held on a fixed schedule. Pure rules shared by the offline game (game/tourney.ts) and the server
 * (server/src/tourney.ts): the calendar, the knightly houses that fill a bracket, the bracket itself, the matches
 * (one iso duel each, from two frozen team snapshots and a seed: the same everywhere), placements, prizes, titles.
 *
 * Two tiers (TOURNEY.tiers):
 *  - ศึกประลองประจำเมือง (daily city trial): sign-up 06:00-19:30 Thai, 16 teams (32 if more than 16 real players
 *    sign up), rounds revealed every 10 minutes, the final at 20:40. No fee.
 *  - งานประลองของราชา (the weekly royal tournament): sign-up Thursday 06:00 - Saturday 20:45, 32 teams, rounds at
 *    21:00, 21:10 ... the final at 21:40. Fee: one arena ticket (given back on withdrawal before the lock).
 * The calendar is the arena's (06:00 Thai day, weeks from its Monday epoch), so the offline game and the server agree
 * on every date, and the houses that fill a bracket come from the tournament's id and a fixed seed alone: a bracket
 * with no real player is the same tournament offline and online.
 *
 * States of one tournament: upcoming (shown, sign-up not open yet) -> open -> locked (bracket drawn, first round soon)
 * -> running (one round revealed every 10 minutes) -> finished (champion crowned and announced).
 *
 * Owner's rules: players only watch (no input in a fight); nobody dies. A signed-up team is a frozen snapshot taken at
 * sign-up (re-signing before the lock replaces it), so whatever happens to the knights afterwards changes nothing.
 * Injuries: once, when the player's tournament is settled at the end, the knights that fell in the player's LAST match
 * (the one they went out in, or the final) become injured; earlier rounds leave no mark (a team is never knocked out
 * by logistics). Prizes are in-game goods only, fixed by placement, capped; summon odds and pity are not touched and
 * no prize is a top-rarity knight.
 */
import { ARENA, arenaDay, botSnap, dayStart, snapFaces, type ArenaSnap } from './arena';
import type { BattleState } from './battle';
import { fallenOf } from './field/duel';
import type { FieldState } from './field/field';
import { createIsoPvp, ISO_PVP } from './isoPvp';
import { Rng, seedState } from './rng';

export type Tier = 'royal' | 'daily';
export const TIERS: Tier[] = ['royal', 'daily'];
export type TState = 'upcoming' | 'open' | 'locked' | 'running' | 'finished';
export type Place = 'champion' | 'final' | 'semi' | 'quarter' | 'r16' | 'entry';

export interface TierDef {
  th: string; short: string;
  /** the bracket's usual size; a daily trial with more real players grows to `max` (sign-up closes when full) */
  size: number; max: number;
  /** minutes after the tournament day's 06:00: sign-up closes, first round */
  lockMin: number; startMin: number;
  /** the champion's title (ฉายา) */
  title: string;
  /** entry fee in arena tickets (0 = free) */
  fee: number;
  /** the houses' generated teams when no real player signed up: rating range (core/arena.ts botSnap scales level,
   *  rarity and gear with it). With real players the houses are scaled around them instead (TOURNEY.scale) */
  bots: [number, number];
}

export const TOURNEY = {
  /** the tournaments open with the arena (tower floor 10, or the arena tester link) */
  unlockFloor: ARENA.unlockFloor,
  /** a signed-up team: exactly this many knights, all healthy */
  team: 5,
  /** one round revealed every this many minutes */
  roundMin: 10,
  /** rounds of the largest bracket (32): the final is always revealed at start + (maxRounds - 1) x roundMin */
  maxRounds: 5,
  tiers: {
    royal: { th: 'งานประลองของราชา', short: 'ประลองของราชา', size: 32, max: 32, lockMin: 14 * 60 + 45, startMin: 15 * 60,
      title: 'ยอดอัศวินของราชา', fee: 1, bots: [1000, 1700] },
    daily: { th: 'ศึกประลองประจำเมือง', short: 'ประลองประจำเมือง', size: 16, max: 32, lockMin: 13 * 60 + 30, startMin: 14 * 60,
      title: 'ดาบแห่งนคร', fee: 0, bots: [900, 1500] },
  } as Record<Tier, TierDef>,
  /** royal: sign-up opens this many days after the arena week's Monday, the tournament is on day `royalDay` (Saturday) */
  royalOpenDay: 3, royalDay: 5,
  /** prize gold is counted in tower battles (core/arena.ts towerGold) at the highest floor, never above this floor */
  prizeFloorCap: 80,
  /** champions kept in the hall of fame (all tiers together) */
  hallKeep: 30,
  /** the herald keeps announcing a champion this long */
  heraldHours: 24,
  /** fixed seed of the houses and the match seeds (offline and server agree) */
  seed: 'fk-royal-tourney-1',
  /**
   * Houses scaled to the field (brackets drawn from Dec 2026; a stored bracket keeps its houses as drawn, since each
   * is stored as key + rating). With at least one real team, the houses' power is spread around the reference = the
   * median power of the real teams: house j of k (weakest first) aims at ref x knot(j / (k - 1)), knots piecewise
   * linear in the quantile, times a little jitter, then the rating whose team has that power is looked up
   * (scaledRating). A bracket with no real team keeps the tier's fixed range (`bots`), the same offline and online.
   * Tuned with `npm run tourney-balance` (scripts/tourneyBalance.ts).
   */
  scale: {
    // measured (scripts/tourneyBalance.ts): the player wins ~45% at equal power, ~28% at 1.1x, ~17% at 1.25x, ~7% at
    // 1.4x, so the top houses stop at ~1.2x (with 1.5x on top a lone player almost never takes a title)
    // result (n = 600 lone players per tier: weak / mid / strong): round one won 68.5% daily / 68.0% royal, title 4.8% / 2.0%
    // (fixed houses before: round one 64.8% / 52.0%, title 34.2% / 27.8%, all of it strong players; weak players ~0-2.5% round one)
    knots: [[0, 0.6], [0.3, 0.88], [0.75, 1.0], [0.95, 1.05], [1, 1.2]] as [number, number][],
    jitter: 0.04,
    /** a scaled house's rating stays inside this: 800 = level 1 commons (the floor: always a legal team), 2800 = level cap */
    rating: [800, 2800] as [number, number],
  },
};

// ------------------------------------------------------------------ calendar
export interface TMeta {
  tid: string; tier: Tier; n: number;
  /** when it becomes the one the hub shows, sign-up opens, sign-up closes, first round, final (all ms) */
  showAt: number; openAt: number; lockAt: number; startAt: number; endAt: number;
  roundMs: number;
}
const MIN = 6e4;
export const tidOf = (tier: Tier, n: number) => `${tier}:${n}`;
export function parseTid(tid: string): { tier: Tier; n: number } | undefined {
  const m = /^(royal|daily):(\d{1,7})$/.exec(tid);
  return m ? { tier: m[1] as Tier, n: Number(m[2]) } : undefined;
}

export function tourneyMeta(tier: Tier, n: number): TMeta {
  const T = TOURNEY.tiers[tier], roundMs = TOURNEY.roundMin * MIN;
  let showAt: number, openAt: number, day: number;
  if (tier === 'daily') { day = n; showAt = openAt = dayStart(day); }
  else {
    const d0 = ARENA.season.epochDay + 7 * n;
    showAt = dayStart(d0); openAt = dayStart(d0 + TOURNEY.royalOpenDay); day = d0 + TOURNEY.royalDay;
  }
  const startAt = dayStart(day) + T.startMin * MIN;
  return { tid: tidOf(tier, n), tier, n, showAt, openAt, lockAt: dayStart(day) + T.lockMin * MIN, startAt, endAt: startAt + (TOURNEY.maxRounds - 1) * roundMs, roundMs };
}
/** the tournament of this tier the hub shows at `now` (it stays shown until the next one's turn) */
export function focusN(tier: Tier, now: number): number {
  return tier === 'daily' ? arenaDay(now) : Math.floor((arenaDay(now) - ARENA.season.epochDay) / 7);
}
/** the latest tournament of this tier that has finished by `now` */
export function lastFinishedN(tier: Tier, now: number): number {
  const n = focusN(tier, now);
  return now >= tourneyMeta(tier, n).endAt ? n : n - 1;
}
export function tourneyState(m: TMeta, now: number): TState {
  return now < m.openAt ? 'upcoming' : now < m.lockAt ? 'open' : now < m.startAt ? 'locked' : now < m.endAt ? 'running' : 'finished';
}
export const roundsOf = (size: number) => Math.round(Math.log2(size));
/** when round r of a bracket with `rounds` rounds is revealed: the final is always at endAt */
export const revealAt = (m: TMeta, rounds: number, r: number) => m.endAt - (rounds - 1 - r) * m.roundMs;
/** rounds revealed by `now` (0..rounds) */
export function revealed(m: TMeta, rounds: number, now: number): number {
  let k = 0;
  while (k < rounds && now >= revealAt(m, rounds, k)) k++;
  return k;
}
/** "รอบ 16 ทีม", "รอบรองชนะเลิศ", "รอบชิงชนะเลิศ" */
export function roundName(rounds: number, r: number): string {
  const left = rounds - r;
  return left === 1 ? 'รอบชิงชนะเลิศ' : left === 2 ? 'รอบรองชนะเลิศ' : `รอบ ${2 ** left} ทีม`;
}

// ------------------------------------------------------------------ houses (the teams that fill a bracket)
export type Crest = 'lion' | 'eagle' | 'sword' | 'tower' | 'sun' | 'moon' | 'star' | 'crown' | 'key' | 'axe' | 'wave' | 'flame';
export interface House { c1: string; c2: string; crest: Crest }
const HOUSES: [string, string, string, Crest][] = [
  ['สิงห์ทอง', '#7a1d24', '#e8c15a', 'lion'], ['พยัคฆ์เพลิง', '#8a3a12', '#f0b040', 'flame'], ['อินทรีเงิน', '#1e3a66', '#d8dee8', 'eagle'],
  ['มังกรนิล', '#14284a', '#6fb0e8', 'wave'], ['ราชสีห์ขาว', '#e8e2d0', '#8a1a2a', 'lion'], ['เหยี่ยวดำ', '#1a1a22', '#c9a24a', 'eagle'],
  ['กระทิงแดง', '#8a1420', '#f2e0b0', 'axe'], ['คชสารศิลา', '#4a4a52', '#e0c070', 'tower'], ['หงส์หยก', '#1f5a46', '#e8f0e0', 'star'],
  ['นาคราช', '#1d4a3a', '#d8b050', 'wave'], ['ครุฑผงาด', '#b07a10', '#5a1010', 'eagle'], ['หมาป่าหิมะ', '#d8e0ea', '#2a3a5a', 'moon'],
  ['ดาวเหนือ', '#101c3c', '#f0e6a0', 'star'], ['จันทร์เสี้ยว', '#2a2050', '#e0e4f0', 'moon'], ['ตะวันฉาย', '#c8741a', '#fff0c0', 'sun'],
  ['ดาบเพลิง', '#5a0e14', '#ff9a3a', 'sword'], ['หอคอยเหล็ก', '#3a4050', '#c0c8d8', 'tower'], ['กุหลาบชาด', '#7a1438', '#f0d0d8', 'flame'],
  ['ปีกทอง', '#2a1a40', '#e8c15a', 'eagle'], ['เกราะเพชร', '#20506a', '#e8f4ff', 'key'], ['หอกศิลา', '#5a4a3a', '#e8d8b0', 'sword'],
  ['โล่ทองคำ', '#1a3050', '#f0c860', 'crown'], ['ธงชาด', '#a01a1a', '#f6e8c0', 'star'], ['สายฟ้าฟาด', '#26264a', '#f8e870', 'flame'],
  ['คลื่นคราม', '#103a5a', '#a8e0f0', 'wave'], ['มงกุฎเงิน', '#3a1430', '#dcdce8', 'crown'], ['ภูผาดำ', '#22201e', '#b8a070', 'tower'],
  ['ลมกรด', '#2a4a50', '#e0f0e8', 'axe'], ['ไฟนิรันดร์', '#6a1a0a', '#ffd060', 'sun'], ['หมอกมรกต', '#1a4030', '#b8e0a0', 'moon'],
  ['เขี้ยวสมิง', '#4a3010', '#f0d090', 'lion'], ['กุญแจทอง', '#30203a', '#e8c15a', 'key'],
];
const CITIES = ['นครหลวง', 'เมืองเหนือ', 'ท่าคลื่น', 'ผาสูง', 'ทุ่งทอง', 'ป่าหมอก', 'หุบเขาเหล็ก', 'ด่านตะวันออก', 'ลุ่มน้ำนิล', 'เกาะมรกต', 'ปราการใต้', 'ทะเลทรายแดง'];
/** a player's colours: from their public id (the same on every screen) */
const FIELDS = ['#7a1d24', '#1e3a66', '#1f5a46', '#2a2050', '#5a0e14', '#14284a', '#3a1430', '#8a3a12', '#103a5a', '#4a3010', '#2a4a50', '#1a1a22'];
const TRIMS = ['#e8c15a', '#d8dee8', '#f0e6a0', '#f2e0b0', '#ffd060', '#a8e0f0'];
const CRESTS: Crest[] = ['lion', 'eagle', 'sword', 'tower', 'sun', 'moon', 'star', 'crown', 'key', 'axe', 'wave', 'flame'];
function shuffle<T>(r: Rng, a: T[]) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r.next() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } }
function hash(s: string): number { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return h >>> 0; }
export function houseOf(id: string): House {
  const h = hash('house|' + id);
  return { c1: FIELDS[h % FIELDS.length], c2: TRIMS[(h >>> 8) % TRIMS.length], crest: CRESTS[(h >>> 16) % CRESTS.length] };
}

/** one team in a bracket: a real player's frozen snapshot, or a house's generated team (key + rating) */
export interface TEntrant {
  id: string; name: string; power: number; house: House;
  /** a house's team: regenerated from this, never stored */
  bot?: { key: string; rating: number };
  /** a player's team as signed up */
  snap?: ArenaSnap;
}
const SNAPS = new Map<string, ArenaSnap>();
export function entrantSnap(e: TEntrant): ArenaSnap {
  if (e.snap) return e.snap;
  const k = `${e.bot!.key}|${e.bot!.rating}`;
  let s = SNAPS.get(k);
  if (!s) { s = botSnap(e.bot!.key, e.bot!.rating); SNAPS.set(k, s); if (SNAPS.size > 96) SNAPS.delete(SNAPS.keys().next().value!); }
  return s;
}

/** the houses of one tournament (deterministic from its id): ratings spread over the tier's range, in a seeded order */
export function tourneyHouses(tid: string, count: number): TEntrant[] {
  const p = parseTid(tid);
  const [lo, hi] = TOURNEY.tiers[p?.tier ?? 'daily'].bots;
  const r = new Rng(seedState(`${TOURNEY.seed}|${tid}|houses`));
  const order = HOUSES.map((_, i) => i);
  shuffle(r, order);
  const rate = Array.from({ length: count }, (_, i) => Math.round(lo + (hi - lo) * (count > 1 ? i / (count - 1) : 0.5) + (r.next() - 0.5) * 30));
  shuffle(r, rate);
  return Array.from({ length: count }, (_, i) => {
    const [name, c1, c2, crest] = HOUSES[order[i % HOUSES.length]];
    const id = `h:${order[i % HOUSES.length]}`;
    const key = `${TOURNEY.seed}|${tid}|${id}`;
    const e: TEntrant = { id, name: `ตระกูล${name} แห่ง${CITIES[Math.floor(r.next() * CITIES.length)]}`, power: 0, house: { c1, c2, crest }, bot: { key, rating: rate[i] } };
    e.power = entrantSnap(e).power;
    return e;
  });
}

// ------------------------------------------------------------------ houses scaled to the field
/**
 * botSnap power by rating: the median over 60 keys (measured Dec 2026), for the first guess of scaledRating only (the
 * house's own team is then measured), so a drift here after a balance change only costs precision, never parity.
 */
const BOT_CURVE: [number, number][] = [
  [800, 1184], [900, 1516], [1000, 1979], [1100, 3120], [1200, 3644], [1300, 4862], [1400, 5629], [1500, 6882], [1600, 8399], [1700, 10074],
  [1800, 12161], [1900, 14609], [2000, 16155], [2100, 19557], [2200, 21138], [2300, 24242], [2400, 25774], [2500, 27248], [2600, 28733],
  [2700, 30355], [2800, 31866],
];
export const curvePower = (rating: number): number => {
  const c = BOT_CURVE, x = Math.max(c[0][0], Math.min(c[c.length - 1][0], rating));
  const i = Math.min(c.length - 2, Math.floor((x - c[0][0]) / 100));
  const t = (x - c[i][0]) / 100;
  return Math.exp(Math.log(c[i][1]) * (1 - t) + Math.log(c[i + 1][1]) * t);
};
/** the rating whose median house team has this power (log-linear between the curve's points), inside TOURNEY.scale.rating */
export function curveRating(power: number): number {
  const c = BOT_CURVE, [lo, hi] = TOURNEY.scale.rating;
  let r: number;
  if (power <= c[0][1]) r = c[0][0];
  else if (power >= c[c.length - 1][1]) r = c[c.length - 1][0];
  else {
    let i = 0;
    while (c[i + 1][1] < power) i++;
    r = c[i][0] + 100 * (Math.log(power / c[i][1]) / Math.log(c[i + 1][1] / c[i][1]));
  }
  return Math.round(Math.max(lo, Math.min(hi, r)));
}
/** the reference strength of a bracket: the median power of its real teams */
export function refPower(people: TEntrant[]): number {
  const ps = people.map(e => e.power).sort((a, b) => a - b), n = ps.length;
  return n ? Math.round(n % 2 ? ps[(n - 1) / 2] : (ps[n / 2 - 1] + ps[n / 2]) / 2) : 0;
}
/** the multiple of the reference for quantile u (0 = the weakest house, 1 = the strongest) */
export function scaleAt(u: number): number {
  const k = TOURNEY.scale.knots;
  let i = 0;
  while (i < k.length - 2 && u > k[i + 1][0]) i++;
  const t = Math.max(0, Math.min(1, (u - k[i][0]) / (k[i + 1][0] - k[i][0])));
  return k[i][1] + (k[i + 1][1] - k[i][1]) * t;
}
/**
 * a house's rating for a target power: the curve's guess, then corrections from the house's own team (at most 5 teams
 * measured; bisecting once the target is bracketed, since gear and rarity thresholds make power jump with rating)
 */
function scaledRating(key: string, target: number): number {
  const [lo0, hi0] = TOURNEY.scale.rating;
  let lo = lo0 - 1, hi = hi0 + 1; // ratings known to give less / more than the target
  let best = 0, err = Infinity;
  const tried = new Set<number>();
  let r = curveRating(target);
  for (let n = 0; n < 5 && !tried.has(r); n++) {
    tried.add(r);
    const p = houseSnap(key, r).power, e = Math.abs(Math.log(p / target));
    if (e < err) { best = r; err = e; }
    if (e < 0.03) break;
    if (p < target) lo = Math.max(lo, r); else hi = Math.min(hi, r);
    if (hi - lo <= 1) break;
    let next = curveRating(curvePower(r) * target / Math.max(1, p));
    if (next <= lo || next >= hi) next = lo < lo0 || hi > hi0 ? Math.max(lo0, Math.min(hi0, next)) : Math.round((lo + hi) / 2);
    r = next;
  }
  return best;
}
const houseSnap = (key: string, rating: number) => entrantSnap({ id: '', name: '', power: 0, house: { c1: '', c2: '', crest: 'lion' }, bot: { key, rating } });

/**
 * `count` houses scaled around `ref` (TOURNEY.scale), deterministic from the tournament id and ref: the same houses,
 * colours and names as tourneyHouses draws, other strengths.
 */
export function scaledHouses(tid: string, count: number, ref: number): TEntrant[] {
  const S = TOURNEY.scale;
  const r = new Rng(seedState(`${TOURNEY.seed}|${tid}|houses|scaled`));
  const order = HOUSES.map((_, i) => i);
  shuffle(r, order);
  const mult = Array.from({ length: count }, (_, i) => scaleAt(count > 1 ? i / (count - 1) : 0.5) * (1 + (r.next() - 0.5) * 2 * S.jitter));
  shuffle(r, mult);
  return Array.from({ length: count }, (_, i) => {
    const [name, c1, c2, crest] = HOUSES[order[i % HOUSES.length]];
    const id = `h:${order[i % HOUSES.length]}`;
    const key = `${TOURNEY.seed}|${tid}|${id}`;
    const e: TEntrant = { id, name: `ตระกูล${name} แห่ง${CITIES[Math.floor(r.next() * CITIES.length)]}`, power: 0, house: { c1, c2, crest },
      bot: { key, rating: scaledRating(key, Math.max(1, ref) * mult[i]) } };
    e.power = entrantSnap(e).power;
    return e;
  });
}

// ------------------------------------------------------------------ the bracket
export interface Bracket { tid: string; size: number; slots: TEntrant[] }
/** seed positions of a bracket: 1 meets the lowest seed, the top two can only meet in the final */
export function seedOrder(n: number): number[] {
  let o = [1];
  while (o.length < n) { const m = o.length * 2 + 1; o = o.flatMap(s => [s, m - s]); }
  return o;
}
/** the bracket size for this many real teams (they are capped at the tier's max by the sign-up) */
export const bracketSize = (tier: Tier, people: number) => (people <= TOURNEY.tiers[tier].size ? TOURNEY.tiers[tier].size : TOURNEY.tiers[tier].max);

/**
 * draw the bracket at the lock: real teams (in sign-up order) + houses to fill, seeded by power (ties by id). With real
 * teams the houses are scaled around them (scaledHouses); `fixed` = the tier's fixed range anyway (the balance script's
 * "before"). The bracket is stored once drawn (offline in the save, online in the tourneys table: houses as key + rating),
 * so a change here never touches a bracket already drawn.
 */
export function buildBracket(tid: string, people: TEntrant[], fixed = false): Bracket {
  const { tier } = parseTid(tid)!;
  const size = bracketSize(tier, people.length);
  const real = people.slice(0, size); // in sign-up order: the first `size` (the sign-up stops there anyway)
  const houses = real.length && !fixed ? scaledHouses(tid, size - real.length, refPower(real)) : tourneyHouses(tid, size).slice(0, size - real.length);
  const all = [...real, ...houses]
    .sort((a, b) => b.power - a.power || a.id.localeCompare(b.id));
  const slots: TEntrant[] = new Array(size);
  seedOrder(size).forEach((seed, pos) => { slots[pos] = all[seed - 1]; });
  return { tid, size, slots };
}
/** seed number (1 = strongest) of the entrant at a slot */
export const seedOfSlot = (size: number, pos: number) => seedOrder(size)[pos];

/** one decided match: the winner (0 = side A, the upper slot), how, and who fell on each side (real teams only) */
export interface MatchRes { w: 0 | 1; end: 'ko' | 'time'; hpA: number; hpB: number; fa?: string[]; fb?: string[] }
export const matchSeed = (tid: string, r: number, i: number) => `${TOURNEY.seed}|${tid}|m${r}.${i}`;
/** the duel of a match: the upper slot's team on the left ('p'), the lower one's on the right ('e') */
export const createMatch = (a: TEntrant, b: TEntrant, seed: string): FieldState => createIsoPvp(entrantSnap(a), entrantSnap(b), seed);
export function matchResult(final: BattleState, a: TEntrant, b: TEntrant): MatchRes {
  const res: MatchRes = { w: final.result === 'win' ? 0 : 1, end: final.pvp?.end ?? 'time', hpA: final.pvp?.a ?? 0, hpB: final.pvp?.b ?? 0 };
  if (!a.bot) res.fa = fallenOf(final, 'p').map(u => u.replace(/^a:/, ''));
  if (!b.bot) res.fb = fallenOf(final, 'e').map(u => u.replace(/^d:/, ''));
  return res;
}
/** the slot indexes meeting in round r (round 0: neighbours; later: the winners of the two matches below) */
export function roundPairs(br: Bracket, res: MatchRes[][], r: number): [number, number][] | undefined {
  if (r === 0) return Array.from({ length: br.size / 2 }, (_, i) => [2 * i, 2 * i + 1]);
  const prev = roundPairs(br, res, r - 1);
  const pr = res[r - 1];
  if (!prev || !pr || pr.length < prev.length) return undefined;
  const win = prev.map(([a, b], i) => (pr[i].w === 0 ? a : b));
  return Array.from({ length: win.length / 2 }, (_, i) => [win[2 * i], win[2 * i + 1]]);
}
/** the next match to decide (in order), or undefined when the bracket is complete */
export function nextMatch(br: Bracket, res: MatchRes[][]): { r: number; i: number; a: number; b: number } | undefined {
  const rounds = roundsOf(br.size);
  for (let r = 0; r < rounds; r++) {
    const pairs = roundPairs(br, res, r)!;
    const done = res[r]?.length ?? 0;
    if (done < pairs.length) return { r, i: done, a: pairs[done][0], b: pairs[done][1] };
  }
  return undefined;
}
/** decide one match (same seed => same fight anywhere); `run` plays a duel to its end */
export function decide(br: Bracket, res: MatchRes[][], run: (s: FieldState) => BattleState): boolean {
  const m = nextMatch(br, res);
  if (!m) return false;
  const a = br.slots[m.a], b = br.slots[m.b];
  (res[m.r] ??= []).push(matchResult(run(createMatch(a, b, matchSeed(br.tid, m.r, m.i))), a, b));
  return true;
}
export const complete = (br: Bracket, res: MatchRes[][]) => !nextMatch(br, res);
export function championSlot(br: Bracket, res: MatchRes[][]): number | undefined {
  const rounds = roundsOf(br.size);
  const f = roundPairs(br, res, rounds - 1);
  const r = res[rounds - 1]?.[0];
  return f && r ? (r.w === 0 ? f[0][0] : f[0][1]) : undefined;
}

/** how far an entrant got, and its last match (round, index, side) */
export function placeOf(br: Bracket, res: MatchRes[][], slot: number): { place: Place; last: { r: number; i: number; side: 0 | 1 } } | undefined {
  const rounds = roundsOf(br.size);
  for (let r = 0; r < rounds; r++) {
    const pairs = roundPairs(br, res, r);
    if (!pairs || !res[r] || res[r].length < pairs.length) return undefined;
    const i = pairs.findIndex(([a, b]) => a === slot || b === slot);
    if (i < 0) return undefined;
    const side = pairs[i][0] === slot ? 0 : 1;
    const won = res[r][i].w === side;
    if (!won || r === rounds - 1) {
      const left = rounds - r; // teams left in that round = 2^left
      const place: Place = won ? 'champion' : left === 1 ? 'final' : left === 2 ? 'semi' : left === 3 ? 'quarter' : left === 4 ? 'r16' : 'entry';
      return { place, last: { r, i, side } };
    }
  }
  return undefined;
}
/** the knights (uuids) of an entrant that fell in its last match: these become injured (game/tourney.ts) */
export function lastFallen(res: MatchRes[][], last: { r: number; i: number; side: 0 | 1 }): string[] {
  const m = res[last.r]?.[last.i];
  return (last.side === 0 ? m?.fa : m?.fb) ?? [];
}

// ------------------------------------------------------------------ prizes
export interface PrizeDef { coin: number; gold: number; shards: number; item?: 2 | 3 }
/** by tier and place: arena coins, gold in tower battles (see goldOf), soul shards, an item roll of a fixed quality */
export const PRIZES: Record<Tier, Record<Place, PrizeDef>> = {
  royal: {
    champion: { coin: 200, gold: 8, shards: 150, item: 3 }, final: { coin: 140, gold: 5, shards: 100, item: 2 }, semi: { coin: 90, gold: 3, shards: 60 },
    quarter: { coin: 50, gold: 1.5, shards: 30 }, r16: { coin: 30, gold: 1, shards: 0 }, entry: { coin: 15, gold: 0, shards: 0 },
  },
  daily: {
    champion: { coin: 60, gold: 3, shards: 30, item: 2 }, final: { coin: 40, gold: 2, shards: 20 }, semi: { coin: 25, gold: 1, shards: 10 },
    quarter: { coin: 15, gold: 0.5, shards: 0 }, r16: { coin: 10, gold: 0, shards: 0 }, entry: { coin: 8, gold: 0, shards: 0 },
  },
};
export const PLACE_TH: Record<Place, string> = { champion: 'แชมป์', final: 'รองแชมป์', semi: 'รอบรองชนะเลิศ', quarter: 'รอบ 8 ทีม', r16: 'รอบ 16 ทีม', entry: 'ผู้เข้าร่วม' };
export interface Prize { arenaCoin: number; gold: number; shards: number; item?: 2 | 3 }
const round5 = (x: number) => Math.round(x / 5) * 5;
/** one tower battle's gold at the highest floor (core/arena.ts towerGold), the floor capped */
export const prizeGold = (battles: number, highestFloor: number) => round5(battles * (25 + 8 * Math.min(TOURNEY.prizeFloorCap, Math.max(10, highestFloor))));
export function prizeFor(tier: Tier, place: Place, highestFloor: number): Prize {
  const d = PRIZES[tier][place];
  return { arenaCoin: d.coin, gold: prizeGold(d.gold, highestFloor), shards: d.shards, ...(d.item ? { item: d.item } : {}) };
}
/** the largest prize there is (tests: nothing pays more) */
export const PRIZE_CAP = { arenaCoin: 200, gold: prizeGold(8, 1e9), shards: 150 };

// ------------------------------------------------------------------ champions
export interface Lead { classId: string; rarity: number; level: number; name: string }
export interface Champion {
  tid: string; tier: Tier; n: number;
  id: string; name: string; title: string; house: House; lead?: Lead; power: number; at: number;
  bot?: true; you?: true;
}
/** the knight that stands under the champion's standard: the strongest of the team by level, then rarity */
export function leadOf(s: ArenaSnap): Lead | undefined {
  const k = [...s.m].sort((a, b) => b.k.level - a.k.level || b.k.rarity - a.k.rarity || a.slot - b.slot)[0]?.k;
  return k ? { classId: k.classId, rarity: k.rarity, level: k.level, name: k.name } : undefined;
}
export function championOf(br: Bracket, res: MatchRes[][]): Champion | undefined {
  const slot = championSlot(br, res);
  if (slot === undefined) return undefined;
  const e = br.slots[slot], p = parseTid(br.tid)!;
  const lead = leadOf(entrantSnap(e));
  return { tid: br.tid, tier: p.tier, n: p.n, id: e.id, name: e.name, title: TOURNEY.tiers[p.tier].title, house: e.house, power: e.power,
    at: tourneyMeta(p.tier, p.n).endAt, ...(lead ? { lead } : {}), ...(e.bot ? { bot: true as const } : {}) };
}
/** the herald's words */
export const heraldText = (c: Champion) => `ราชาประกาศ: ${c.name} คว้าชัย${TOURNEY.tiers[c.tier].th} ได้รับฉายา “${c.title}”!`;

// ------------------------------------------------------------------ what both modes hand to the UI
export interface TEntrantView { id: string; name: string; power: number; house: House; seed: number; faces: ReturnType<typeof snapFaces>; bot?: true; you?: true; title?: string }
export interface TMatchView { a: number; b: number; w?: 0 | 1; end?: 'ko' | 'time'; hpA?: number; hpB?: number }
export interface TResult { place: Place; prize: Prize; claimed: boolean; injured: { uuid: string; name: string }[] }
export interface TCard {
  tid: string; tier: Tier; n: number; state: TState;
  openAt: number; lockAt: number; startAt: number; endAt: number; roundMs: number;
  /** real teams signed up (offline: you or nobody) and the most there can be */
  signed: number; max: number;
  /** your sign-up */
  me?: { power: number; faces: ReturnType<typeof snapFaces>; at: number };
  /** after the lock: everyone, and the matches revealed so far (round 0 pairings always) */
  bracket?: { size: number; rounds: number; revealed: number; entrants: TEntrantView[]; matches: TMatchView[][]; nextAt?: number };
  result?: TResult;
}
export interface TourneyView {
  unlocked: boolean; now: number;
  cards: TCard[];
  /** the title holders (the last finished tournament of each tier) */
  champs: Champion[];
  hall: Champion[];
  /** champions announced in the last TOURNEY.heraldHours */
  herald: Champion[];
  /** offline tester link only: the tournament clock runs this far ahead of the real one */
  warp?: number;
  /** offline: matches still being worked out (call again) */
  busy?: true;
}
/** one match to show in the iso scene */
export interface TMatchInit {
  tid: string; r: number; i: number; seed: string; rounds: number;
  a: { name: string; power: number; seed: number; house: House; snap: ArenaSnap; you?: true };
  b: { name: string; power: number; seed: number; house: House; snap: ArenaSnap; you?: true };
}
export interface TRet {
  ok: boolean; msg?: string;
  view?: TourneyView;
  match?: TMatchInit;
  got?: Record<string, number | string>;
}

/** the public card of a bracket (round 0 always, later rounds as revealed) */
export function bracketView(br: Bracket, res: MatchRes[][], m: TMeta, now: number, you?: string, titles?: Map<string, string>): NonNullable<TCard['bracket']> {
  const rounds = roundsOf(br.size);
  const rev = revealed(m, rounds, now);
  const matches: TMatchView[][] = [];
  for (let r = 0; r < rounds; r++) {
    const pairs = roundPairs(br, res, r);
    if (!pairs || (r > 0 && r > rev)) break;
    matches.push(pairs.map(([a, b], i) => {
      const x = r < rev ? res[r]?.[i] : undefined;
      return { a, b, ...(x ? { w: x.w, end: x.end, hpA: Math.round(x.hpA * 100) / 100, hpB: Math.round(x.hpB * 100) / 100 } : {}) };
    }));
  }
  const order = seedOrder(br.size);
  return {
    size: br.size, rounds, revealed: rev, matches, ...(rev < rounds ? { nextAt: revealAt(m, rounds, rev) } : {}),
    entrants: br.slots.map((e, pos) => {
      const t = titles?.get(e.id);
      return { id: e.id, name: e.name, power: e.power, house: e.house, seed: order[pos], faces: snapFaces(entrantSnap(e)), ...(e.bot ? { bot: true as const } : {}),
        ...(you && e.id === you ? { you: true as const } : {}), ...(t ? { title: t } : {}) };
    }),
  };
}
/** a revealed match as the iso scene shows it */
export function matchInit(br: Bracket, res: MatchRes[][], m: TMeta, r: number, i: number, now: number, you?: string): TMatchInit | undefined {
  const rounds = roundsOf(br.size);
  if (r < 0 || r >= revealed(m, rounds, now)) return undefined;
  const pair = roundPairs(br, res, r)?.[i];
  if (!pair || !res[r]?.[i]) return undefined;
  const order = seedOrder(br.size);
  const side = (pos: number) => {
    const e = br.slots[pos];
    return { name: e.name, power: e.power, seed: order[pos], house: e.house, snap: entrantSnap(e), ...(you && e.id === you ? { you: true as const } : {}) };
  };
  return { tid: br.tid, r, i, seed: matchSeed(br.tid, r, i), rounds, a: side(pair[0]), b: side(pair[1]) };
}
export const matchState = (m: TMatchInit): FieldState => createIsoPvp(m.a.snap, m.b.snap, m.seed);
export { ISO_PVP };
