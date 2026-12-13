/**
 * สนามโคลอสเซียม (the Colosseum): "like in the films" — every player sends ONE knight, ten gladiators are dropped into
 * the arena together and a brutal boss is released against all of them. Whoever is still standing at the end survives.
 * A fourth/fifth form beside the Grand Melee (core/brawl.ts): the same asynchronous machinery (frozen snapshots of other
 * players' defence teams + generated bots, a seed the server draws, the server re-runs the fight and settles), but one
 * allied side against one boss on the iso field (core/field/field.ts).
 *
 * Pure rules shared by the offline game (game/colosseum.ts) and the server (server/src/colosseum.ts): the config table,
 * the fight from (ten single-knight snapshots, a seed), the boss pick and its scaling to the gladiators, the outcome and
 * its fixed rewards, the injuries, the generated gladiators.
 *
 * The fight reuses the field engine as it is. Nothing in core/field/*.ts or core/battle.ts was changed for it:
 *   - the ten gladiators are side 'p' (ids g0..g9, knight uuids `c<i>:<uuid>`; g0 is the player's), the boss and its
 *     retinue side 'e'; no PvP rules (this is a fight against a boss: nothing of PVP_RULES / `mirror` / `dealt` applies),
 *     no Death's Door (a fallen gladiator stays down: that is what "not surviving" means)
 *   - the boss is a normal tower big boss built by createBattle with `EncounterDef.deep`, so its kit, its two phases and
 *     rage, its ward (magic resist / reflect / the crowd rule) and its retinue are the tower's own (core/depth.ts); only
 *     its HP and attack are then set from the gladiators' power (COLOSSEUM.scale), and its retinue with it
 *   - the end is the field's wave end with ONE group that is already in: every gladiator down = loss ('wipe'), the boss
 *     (and any twin) dead = win ('clear'), `field.limit` = loss ('time'); the result card reads who is still standing
 *   - lane-only kits: none were left out. The ward, the retinue and the enrage live in battle.ts and run unchanged on the
 *     field; what the field cannot do (the lane's fixed rows) the boss never needed.
 *
 * Owner's rules as in the brawl: players only watch; a knight that falls is INJURED (core/knight.ts LifeState 'injured',
 * healed with gold in the camp), never killed; every reward is in-game currency fixed by the outcome alone (no wager, no
 * odds, no random payout); `shards` and `crystals` are never paid or charged; the entry fee is gold.
 */
import { arenaName, botSnap, partyOfSnap, snapFaces, snapPower, towerGold, type ArenaSnap } from './arena';
import { createBattle, type BattleState, type PartyMember, type Side } from './battle';
import { ENEMIES, isBigBoss, type EncounterDef } from './data';
import { FIELD, type Dir, type FieldState } from './field/field';
import { Rng, seedState } from './rng';

export const COLOSSEUM = {
  /** the form's Thai name */
  th: 'สนามโคลอสเซียม',
  /** gladiators on the one allied side (the player's knight + nine others) */
  size: 10,
  /** fight time limit (s): then whoever still stands has survived */
  fight: { limit: 120 },
  /** entries per arena day (no arena ticket: the gold fee is the price) */
  perDay: 3,
  /** the other gladiators' power as a share of the player's knight's: spread evenly over this range */
  spread: [0.7, 1.3] as [number, number],
  /** the entry fee: gold as a multiple of one tower battle's gold on the player's highest floor (arena.ts towerGold) */
  fee: 2,
  /**
   * Rewards, fixed by the outcome only. Gold as a multiple of one tower battle's gold (as the brawl and the iso duel pay),
   * arena coins plain:
   *   survive   standing at the end                          (any end: boss dead, time out)
   *   boss      the boss died AND you survived               (on top of `survive`)
   *   top       the most damage of the ten gladiators        (even if you fell)
   *   fallen    consolation of coins for a knight that went down (it is injured, never lost)
   */
  reward: {
    survive: { coin: 30, gold: 2 },
    boss: { coin: 25, gold: 2.4 },
    top: { coin: 8, gold: 0.05 },
    fallen: { coin: 6, gold: 0 },
  },
  /** how many fights the log keeps */
  logKeep: 20,
  /**
   * THE tuning table of the boss: rows of [mean gladiator power, hp, atk, floor], sorted by power, between which the
   * numbers are interpolated linearly in log(power).
   *   hp     boss max HP per point of the TEN gladiators' summed power (ten equal gladiators of power P: hp x 10 P)
   *   atk    boss attack per point of the gladiators' MEAN power
   *   floor  the tower floor the boss stands on for its ward and its retinue (core/depth.ts wardFor / retinueFor): the
   *          crowd rule, the reflect and the magic resist that grow with it, how many bodyguards it brings
   * Fitted by `npm run colosseum-balance` (HANDOFF 9.16).
   */
  scale: [
    // [mean power, hp, atk, floor]
    [500, 5, 1.45, 20],
    [1510, 6, 6.5, 40],
    [3125, 6, 11.5, 60],
    [4640, 5.5, 14, 80],
    [6060, 5, 14.2, 100],
    [7500, 4.5, 11, 110],
    [16000, 4.6, 14.5, 120],
  ] as [number, number, number, number][],
  /**
   * Per-boss trim on top of the table (multipliers of the boss's HP and attack; absent = 1): the thirty-eight big bosses
   * were built for one-on-five tower fights and ten attackers meet them very differently (a ward that punishes crowds, an
   * area move that catches a ring of gladiators), so each is brought to the table's average. Fitted by the script.
   */
  trim: {
    B_BRIAR_WARDEN: { atk: 0.7 },
    B_GRAYFANG: { atk: 0.8 },
    B_CONTRACT_FIEND: { atk: 1.4 },
    B_MEDUSA: { atk: 0.7 },
    B_BONE_KING: { atk: 1.25 },
    B_N07: { hp: 0.7, atk: 1.75 },
    B_N08: { atk: 1.12 },
    B_N11: { atk: 1.12 },
    B_N14: { hp: 0.5, atk: 0.7 },
    B_N15: { atk: 1.12 },
    B_N21: { hp: 0.7, atk: 1.4 },
    B_N23: { atk: 1.25 },
    B_N33: { atk: 1.4 },
    B_N34: { atk: 1.12 },
    B_N36: { atk: 1.4 },
    B_N38: { hp: 0.7, atk: 1.75 },
    B_N41: { atk: 1.12 },
    B_N43: { hp: 0.7, atk: 1.4 },
    B_N44: { hp: 0.5, atk: 0.7 },
    B_N54: { hp: 0.7, atk: 1.75 },
    B_N55: { atk: 1.25 },
    B_N58: { hp: 0.7, atk: 1.4 },
    // fitted at power 500 and at power 6000 separately (the ward and the retinue grow with the tower floor the table sets)
    B_BROODMOTHER: { atk: [1.25, 0.3] },
    B_FALLEN_ANGEL: { atk: [1, 0.8] },
    B_BLACK_DRAGON: { atk: [1, 0.6] },
    B_N05: { hp: [1.4, 1], atk: [0.8, 0.375] },
    B_N06: { hp: [1.4, 1], atk: [0.6, 0.2] },
    B_N09: { hp: [1, 0.7], atk: [1.3, 1.7] },
    B_N13: { atk: [0.8, 0.3] },
    B_N20: { atk: [1, 0.45] },
    B_N26: { hp: [1, 0.7], atk: [1, 0.45] },
    B_N29: { atk: [1, 1.3] },
    B_N56: { atk: [1, 1.3] },
  } as Record<string, { hp?: number | [number, number]; atk?: number | [number, number] }>,
  /** the boss: where it is released (floor units) and where the gladiators stand: a ring round the middle */
  boss: { x: 50, y: 50 },
  ring: 105,
};

// ------------------------------------------------------------------ types
export type GladiatorKind = 'you' | 'player' | 'bot';
/** one gladiator as both modes hand it out: the owner's name, a one-knight snapshot (the knight as it fights) */
export interface Gladiator { name: string; power: number; kind: GladiatorKind; snap: ArenaSnap; rating?: number }
/** one fight: everything needed to show it (and verify it); gladiator 0 is the player's */
export interface ColoMatchInit { id: string; seed: string; gladiators: Gladiator[]; replay?: boolean }

// ------------------------------------------------------------------ the boss
/** the big bosses the colosseum draws from: every enemy of the tower that has an enrage phase (the old eight + the thirty painted ones) */
export const COLO_BOSSES: string[] = Object.values(ENEMIES).filter(e => isBigBoss(e)).map(e => e.id).sort();

/** the boss of a fight, drawn from the seed */
export const bossOf = (seed: string): string => COLO_BOSSES[Math.floor(new Rng(seedState('colo-boss|' + seed)).next() * COLO_BOSSES.length)];

export interface BossScale { hp: number; atk: number; floor: number; mean: number }
/** the boss's HP, attack and ward floor for gladiators of these powers (COLOSSEUM.scale) */
export function bossScale(powers: number[]): BossScale {
  const sum = powers.reduce((a, b) => a + b, 0), mean = sum / Math.max(1, powers.length);
  const T = COLOSSEUM.scale;
  const x = Math.log(Math.max(1, mean));
  let k = 0, row: [number, number, number];
  if (mean <= T[0][0]) row = [T[0][1], T[0][2], T[0][3]];
  else if (mean >= T[T.length - 1][0]) { const l = T[T.length - 1]; row = [l[1], l[2], l[3]]; }
  else {
    let i = 1;
    while (i < T.length - 1 && mean > T[i][0]) i++;
    const a = T[i - 1], b = T[i];
    k = (x - Math.log(a[0])) / (Math.log(b[0]) - Math.log(a[0]));
    row = [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, a[3] + (b[3] - a[3]) * k];
  }
  return { hp: Math.max(1, Math.round(row[0] * sum)), atk: Math.max(1, Math.round(row[1] * mean)), floor: Math.max(1, Math.round(row[2])), mean };
}

/** a trim value at a mean power: a plain multiplier, or [at TRIM_LO, at TRIM_HI] interpolated in log(power) and held flat outside */
const TRIM_LO = 500, TRIM_HI = 6000;
export function trimAt(v: number | [number, number] | undefined, mean: number): number {
  if (v === undefined) return 1;
  if (typeof v === 'number') return v;
  const k = Math.max(0, Math.min(1, (Math.log(Math.max(1, mean)) - Math.log(TRIM_LO)) / (Math.log(TRIM_HI) - Math.log(TRIM_LO))));
  return v[0] + (v[1] - v[0]) * k;
}

// ------------------------------------------------------------------ the fight
const NO_FOES: EncounterDef = { id: 'COLOSSEUM-KNIGHT', slots: [null, null, null, null, null] };

/** a unit faces the middle of the floor (the field's four drawn facings) */
function faceIn(u: { x: number; y: number; dir?: Dir; face: number }) {
  const c = FIELD.L / 2, dx = c - u.x, dy = c - u.y;
  const sx = dx - dy, sy = dx + dy;
  u.dir = `${sy >= 0 ? 'S' : 'N'}${sx >= 0 ? 'E' : 'W'}` as Dir;
  u.face = sx >= 0 ? 1 : -1;
}
/** a seeded shuffle of 0..n-1 */
function shuffled(n: number, key: string): number[] {
  const r = new Rng(seedState(key));
  const k = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(r.next() * (i + 1)); [k[i], k[j]] = [k[j], k[i]]; }
  return k;
}

/** the side of the gladiators / of the boss */
export const GLADIATOR_SIDE: Side = 'p';
/** unit id and knight-uuid prefix of gladiator i */
export const gladiatorId = (i: number) => `g${i}`;
export const gladiatorPrefix = (i: number) => `c${i}:`;
/** the gladiator index of a unit id (a minion: pass its owner's id) */
export const gladiatorOf = (id: string): number | undefined => { const m = /^g(\d+)$/.exec(id); return m ? Number(m[1]) : undefined; };

/**
 * The fight: `gladiators` (each ONE knight; the first is the player's) on side 'p' round the middle, the boss of `seed`
 * (bossOf) released at the far corner with its retinue, scaled to the gladiators (bossScale). Same snapshots + same seed =
 * the same fight, byte for byte.
 */
export function createColosseum(m: { gladiators: { snap: ArenaSnap }[]; seed: string }): FieldState {
  const n = m.gladiators.length;
  if (n < 1 || n > COLOSSEUM.size) throw new Error(`colosseum: ${n} gladiators`);
  const bossId = bossOf(m.seed);
  const sc = bossScale(m.gladiators.map(g => g.snap.power));
  const enc: EncounterDef = { id: 'COLOSSEUM', slots: [bossId, null, null, null, null], deep: sc.floor };
  const s = createBattle([], enc, sc.floor, m.seed) as BattleState;
  // the boss and its bodyguards: HP and attack from the gladiators' power (the bodyguards are shares of the boss's, so the same factors)
  const boss = s.units.find(u => u.boss && u.side === 'e')!;
  const trim = COLOSSEUM.trim[bossId], mean = sc.mean;
  const kh = sc.hp * trimAt(trim?.hp, mean) / boss.maxHp, ka = sc.atk * trimAt(trim?.atk, mean) / Math.max(1, boss.patk);
  for (const u of s.units) {
    if (u.side !== 'e') continue;
    u.maxHp = u.hp = Math.max(1, Math.floor(u.maxHp * kh));
    u.patk = Math.max(1, Math.floor(u.patk * ka)); u.matk = Math.max(1, Math.floor(u.matk * ka));
    if (u.barrier) u.barrier = Math.floor(u.barrier * kh);
  }
  const guards = s.units.filter(u => u.side === 'e' && u !== boss);
  const { x: bx, y: by } = COLOSSEUM.boss;
  const place = (u: BattleState['units'][number], x: number, y: number) => { u.x = u.homeX = x; u.y = u.homeY = y; u.vx = 0; u.vy = 0; faceIn(u); };
  place(boss, bx, by);
  guards.forEach((u, i) => {
    // a row in front of the boss, toward the middle of the floor
    const lat = (i - (guards.length - 1) / 2) * 24, fwd = 30 + (i % 2) * 14;
    place(u, bx + (fwd - lat) * Math.SQRT1_2, by + (fwd + lat) * Math.SQRT1_2);
  });
  // the gladiators on a ring: who stands where is drawn from the seed, and so is the order the engine walks them in
  const c = FIELD.L / 2, spot = shuffled(n, 'colo-ring|' + m.seed);
  const rot = new Rng(seedState('colo-rot|' + m.seed)).next() * 2 * Math.PI / n;
  for (const i of shuffled(n, 'colo-list|' + m.seed)) {
    const party: PartyMember[] = partyOfSnap(m.gladiators[i].snap, gladiatorPrefix(i));
    const k = createBattle(party, NO_FOES, 1, m.seed).units.find(u => u.knightUuid)!;
    const a = Math.PI / 4 + rot + (2 * Math.PI * spot[i]) / n;
    const u = { ...k, id: gladiatorId(i), side: GLADIATOR_SIDE };
    u.x = u.homeX = c + Math.cos(a) * COLOSSEUM.ring; u.y = u.homeY = c + Math.sin(a) * COLOSSEUM.ring;
    u.vx = 0; u.vy = 0;
    faceIn(u);
    u.ddCharges = 0; u.deathsDoor = false;
    s.units.push(u);
  }
  // the end: the field's wave end with the one group already in (every gladiator down = 'wipe', the boss dead = 'clear', the limit = 'time')
  return Object.assign(s, {
    field: { L: FIELD.L, waves: [{ boss: true, groups: [{ at: 0, edge: 0 as const, ids: [bossId], boss: true, done: true }] }], wave: 0, waveT: 0,
      kills: 0, total: 1, spawned: 1, zones: [], nextZone: 1, limit: COLOSSEUM.fight.limit },
  }) as FieldState;
}

// ------------------------------------------------------------------ outcome, rewards
/** one gladiator of a finished fight */
export interface ColoRow {
  ix: number; name: string; kind: GladiatorKind; power: number;
  /** the knight (class id, name) */
  classId: string; knight: string;
  alive: boolean;
  /** share of its max HP left */
  hp: number;
  /** damage it dealt (the top damage bonus) */
  dmg: number;
  /** seconds into the fight it went down (undefined = standing at the end) */
  out?: number;
}
export type ColoEnd = 'boss' | 'wipe' | 'time';
export interface ColoReward { arenaCoin: number; gold: number; parts: { survive: boolean; boss: boolean; top: boolean; fallen: boolean } }
export interface ColoResult {
  /** how it ended: the boss died / every gladiator went down / the time ran out */
  end: ColoEnd;
  time: number;
  survived: boolean;
  bossKilled: boolean;
  survivors: number; n: number;
  /** the gladiator with the most damage dealt (index) */
  top: number;
  boss: { id: string; name: string; hp: number };
  rows: ColoRow[];
  fee: number;
  reward: ColoReward;
  /** the player's knight when it went down and is now injured (filled in by the save side) */
  injured: { uuid: string; name: string }[];
}

/** the entry fee in gold (a multiple of one tower battle's gold on the highest floor, as the brawl's gold) */
export const coloFee = (highestFloor: number): number => Math.round(towerGold(highestFloor) * COLOSSEUM.fee / 5) * 5;

/** what an outcome pays: fixed by the outcome alone (the player is gladiator 0) */
export function coloReward(o: { survived: boolean; bossKilled: boolean; top: boolean }, highestFloor: number): ColoReward {
  const R = COLOSSEUM.reward, tg = towerGold(highestFloor);
  const g = (share: number) => Math.round(tg * share / 5) * 5;
  let arenaCoin = 0, gold = 0;
  if (o.survived) { arenaCoin += R.survive.coin; gold += g(R.survive.gold); if (o.bossKilled) { arenaCoin += R.boss.coin; gold += g(R.boss.gold); } }
  else { arenaCoin += R.fallen.coin; gold += g(R.fallen.gold); }
  if (o.top) { arenaCoin += R.top.coin; gold += g(R.top.gold); }
  return { arenaCoin, gold, parts: { survive: o.survived, boss: o.survived && o.bossKilled, top: o.top, fallen: !o.survived } };
}

/** the result of a finished fight for the player (gladiator 0); the injury is filled in by the save side */
export function coloResult(m: { gladiators: Pick<Gladiator, 'name' | 'kind' | 'power'>[] }, s: FieldState, highestFloor: number): ColoResult {
  const rows: ColoRow[] = m.gladiators.map((g, i) => {
    const u = s.units.find(x => x.id === gladiatorId(i))!;
    return { ix: i, name: g.name, kind: g.kind, power: g.power, classId: u.defId, knight: u.name, alive: u.alive,
      hp: Math.round(Math.max(0, u.alive ? u.hp : 0) / u.maxHp * 1000) / 1000, dmg: Math.round(u.tally.dmg),
      ...(u.alive ? {} : { out: Math.round((u.gone ?? s.time) * 10) / 10 }) };
  });
  let top = 0;
  rows.forEach((r, i) => { if (r.dmg > rows[top].dmg) top = i; });
  const b = s.units.find(u => u.boss && u.side === 'e')!;
  const bossKilled = s.result === 'win';
  const survivors = rows.filter(r => r.alive).length;
  const survived = rows[0].alive;
  const end: ColoEnd = bossKilled ? 'boss' : s.field.ended === 'time' ? 'time' : 'wipe';
  return { end, time: Math.round(s.time * 100) / 100, survived, bossKilled, survivors, n: rows.length, top,
    boss: { id: b.defId, name: ENEMIES[b.defId]?.nameTh ?? b.name, hp: Math.round(Math.max(0, b.alive ? b.hp : 0) / b.maxHp * 1000) / 1000 },
    rows, fee: coloFee(highestFloor), reward: coloReward({ survived, bossKilled, top: top === 0 }, highestFloor), injured: [] };
}

/** the player's knights (their profile uuids) that went down in a finished fight: only the one gladiator 0 fielded */
export const coloInjured = (s: BattleState): string[] =>
  s.units.filter(u => u.id === gladiatorId(0) && !u.alive && u.knightUuid).map(u => u.knightUuid!.replace(gladiatorPrefix(0), ''));

// ------------------------------------------------------------------ the other gladiators
/** one knight of a team snapshot as a snapshot of its own (its battle bonus, with the team's synergies, as frozen) */
export function oneKnight(snap: ArenaSnap, ix: number): ArenaSnap {
  const mem = snap.m[ix];
  const s: ArenaSnap = { v: 1, m: [JSON.parse(JSON.stringify(mem))], power: 0 };
  s.power = snapPower(s);
  return s;
}

/** the member of `snap` whose power is nearest `target` (and its snapshot) */
export function nearestKnight(snap: ArenaSnap, target: number): { ix: number; snap: ArenaSnap } | undefined {
  let best: { ix: number; snap: ArenaSnap } | undefined;
  snap.m.forEach((_, ix) => {
    const one = oneKnight(snap, ix);
    if (!best || Math.abs(one.power - target) < Math.abs(best.snap.power - target)) best = { ix, snap: one };
  });
  return best;
}

/** which member of a generated team key's roster fights as its gladiator (fixed per key) */
const botIx = (key: string, n: number) => Math.floor(new Rng(seedState('colo-bot-ix|' + key)).next() * n);

/** the gladiator of a generated team `key` at `rating` */
export function botGladiator(key: string, rating: number): { rating: number; snap: ArenaSnap } {
  const team = botSnap(key, rating);
  return { rating, snap: oneKnight(team, botIx(key, team.m.length)) };
}

/**
 * A generated gladiator for `key` whose power is as near `target` as the generated ladder allows (the knights of generated
 * teams grow with their rating, so the rating is searched; deterministic: same key + target = same knight).
 */
export function botGladiatorAtPower(key: string, target: number): { rating: number; snap: ArenaSnap } {
  let lo = 300, hi = 3400;
  let best = botGladiator(key, lo);
  if (best.snap.power >= target) return best;
  for (let i = 0; i < 13 && hi - lo > 4; i++) {
    const mid = Math.round((lo + hi) / 2);
    const g = botGladiator(key, mid);
    if (Math.abs(g.snap.power - target) < Math.abs(best.snap.power - target)) best = g;
    if (g.snap.power < target) lo = mid; else hi = mid;
  }
  return best;
}

/** the power each of the other n-1 gladiators aims at: spread evenly over COLOSSEUM.spread of the player's knight's, in the order `order` */
export function coloTargets(power: number, n: number, order: number[]): number[] {
  const [a, b] = COLOSSEUM.spread;
  const k = n - 1;
  const steps = Array.from({ length: k }, (_, i) => (k === 1 ? 1 : a + (b - a) * i / (k - 1)));
  return order.map(i => Math.max(1, Math.round(power * steps[i % k])));
}

/** the generated gladiators of a fight: `count` of them at powers spread round `power`, in an order drawn from `seed` */
export function coloBots(seed: string, power: number, count: number, total: number, keyOf: (i: number) => string): { key: string; rating: number; snap: ArenaSnap; name: string }[] {
  // the spread covers all the (total - 1) other places; real players take some of them, the bots the rest (the last ones)
  const targets = coloTargets(power, total, shuffled(total - 1, seed + '|order'));
  return targets.slice(total - 1 - count).map((target, i) => {
    const key = keyOf(i);
    const { rating, snap } = botGladiatorAtPower(key, target);
    return { key, rating, snap, name: arenaName(key) };
  });
}

// ------------------------------------------------------------------ what both modes hand to the UI
export interface ColoLogRow { id: string; t: number; survived: boolean; bossKilled: boolean; survivors: number; coin: number; gold: number; fee: number; injured: boolean; boss: string; abandoned?: boolean }
export interface ColoView {
  unlocked: boolean;
  name: string;
  fightsToday: number; dayEndsAt: number;
  pending?: ColoMatchInit;
}
export interface ColoRet {
  ok: boolean;
  msg?: string;
  view?: ColoView;
  match?: ColoMatchInit;
  result?: ColoResult;
  rows?: ColoLogRow[];
}

/** a gladiator card for the UI (the face of its knight) */
export const coloFaces = (g: Gladiator) => snapFaces(g.snap);
