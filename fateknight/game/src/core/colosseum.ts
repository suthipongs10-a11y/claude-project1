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
import { CLASSES, ENEMIES, SKILLS, isBigBoss, type EncounterDef, type Role, type StatusId } from './data';
import { DT } from './battle';
import { FIELD, fieldTick, type Dir, type FieldEvent, type FieldState } from './field/field';
import { FIRE_DRAGON, ICE_DRAGON } from './dragons';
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
  /**
   * THE five tiers (survival mode). Tier 1 is open; surviving a tier to the end (standing at the time limit or when the
   * boss dies) unlocks the next one for the account.
   *   ref      the gladiator power the tier is made for: the boss blends this with the lobby's own mean (COLOSSEUM.blend)
   *   hpMul / atkMul   the boss's HP and attack on top of the scale table (fitted by `npm run colosseum-balance`)
   *   fee      entry fee: gold as a multiple of one tower battle's gold on the player's highest floor (arena.ts towerGold)
   *   survive / kill   the fixed reward: gold as a multiple of the FEE, arena coins and items (p.res keys only)
   * Tier 4 is the Ice Dragon, tier 5 the Fire Dragon; tiers 1-3 draw from the thirty-eight old big bosses.
   */
  tiers: [
    { th: 'ลานฝึก', ref: 500, hpMul: 1.9, atkMul: 0.95, fee: 1,
      survive: { gold: 1.2, coin: 6, items: { fateStones: 1 } as Items }, kill: { gold: 3.0, coin: 18, items: { fateStones: 3, oreRare: 1 } as Items } },
    { th: 'ลานเลือด', ref: 1500, hpMul: 1.7, atkMul: 0.62, fee: 2,
      survive: { gold: 1.2, coin: 10, items: { fateStones: 2, oreRare: 1 } as Items }, kill: { gold: 3.0, coin: 30, items: { fateStones: 4, oreRare: 2, bossCore: 1 } as Items } },
    { th: 'หลุมกระดูก', ref: 3200, hpMul: 1.4, atkMul: 0.9, fee: 3.5,
      survive: { gold: 1.2, coin: 15, items: { fateStones: 2, oreRare: 1, bossCore: 1 } as Items }, kill: { gold: 3.0, coin: 45, items: { fateStones: 4, oreRare: 3, bossCore: 2 } as Items } },
    { th: 'ถ้ำน้ำแข็ง', ref: 6000, hpMul: 1.25, atkMul: 0.7, fee: 5.5,
      survive: { gold: 1.2, coin: 22, items: { oreRare: 2, bossCore: 1 } as Items }, kill: { gold: 3.0, coin: 66, items: { oreRare: 3, oreStar: 1, bossCore: 3 } as Items } },
    { th: 'ปล่องภูเขาไฟ', ref: 15000, hpMul: 1.0, atkMul: 0.46, fee: 8,
      survive: { gold: 1.2, coin: 30, items: { oreRare: 2, oreStar: 1, bossCore: 2 } as Items }, kill: { gold: 3.0, coin: 90, items: { oreStar: 2, bossCore: 4, smithCharm: 1 } as Items } },
  ] as TierDef[],
  /** a survivor who ranks 1 / 2 / 3 by role score among the survivors gets this much more: gold as a share of the fee, arena coins plain */
  rankBonus: [{ gold: 0.15, coin: 4 }, { gold: 0.1, coin: 3 }, { gold: 0.05, coin: 2 }] as { gold: number; coin: number }[],
  /** how much of the boss's strength follows the lobby's mean power rather than the tier's ref (0 = fixed to the tier, 1 = follows the lobby) */
  blend: 0.5,
  /**
   * Role score. Four raw components counted by the colosseum's own bookkeeping (coloTick; core/battle.ts is untouched):
   *   d  damage dealt to the boss and its retinue
   *   t  damage taken + damage soaked by barriers + (seconds the boss pulled on this gladiator, boss 1 / retinue 0.35) x 3% max HP
   *   s  healing + barrier given to OTHER gladiators + (buff % x max HP of the one buffed)
   *   c  seconds of control on the boss (1) and retinue (0.4) (stun/freeze 1, fear/silence/blind 0.8, slow/chill 0.5, weaken/sunder/curse/mark/rot 0.4) + the boss's break meter gained x 6 s
   * Each is divided by what that component is expected to be at this power and tier: E = exp(a + b ln(power) + c (tier-1)),
   * fitted over the balance run (HANDOFF 9.16); r = raw / E. DPS uses d, Tank t, Support s, Control c; Hybrid and Summon use
   * the stated mix of all four. score = 100 x Phi((ln r - mu) / sigma) with (mu, sigma) per role (`z`): the share of knights of the
   * same role that this one beat, so a Tank and a DPS who did equally well for their role score alike.
   */
  score: {
    e: { d: [2.7972, 0.9845, -0.5289], t: [1.3767, 1.114, -0.2027], s: [0.0307, 1.3006, -0.355], c: [1.4633, 0.3202, -0.4046] } as Record<'d' | 't' | 's' | 'c', [number, number, number]>,
    mix: { Hybrid: { d: 0.4, t: 0.2, s: 0.2, c: 0.2 }, Summon: { d: 0.5, t: 0.2, s: 0, c: 0.3 } } as Record<string, { d: number; t: number; s: number; c: number }>,
    /** per role: mean and spread of ln(r) over the balance run, so a score is the share of same-role gladiators that did worse (every role's scores are spread alike) */
    z: { DPS: [-0.677, 1.466], Tank: [-0.088, 0.716], Support: [-0.624, 1.468], Control: [-0.703, 1.583], Hybrid: [-0.886, 1.128], Summon: [-0.015, 0.875] } as Record<string, [number, number]>,
    hold: 0.03, brk: 6,
    cc: { stun: 1, freeze: 1, fear: 0.8, silence: 0.8, blind: 0.8, slow: 0.5, chill: 0.5, weaken: 0.4, sunder: 0.4, curse: 0.4, mark: 0.4, rot: 0.4 } as Partial<Record<StatusId, number>>,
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
export type GladiatorKind = 'you' | 'player' | 'bot' | 'guild';
/** one gladiator as both modes hand it out: the owner's name, a one-knight snapshot (the knight as it fights) */
export interface Gladiator { name: string; power: number; kind: GladiatorKind; snap: ArenaSnap; rating?: number }
/** one fight: everything needed to show it (and verify it); gladiator 0 is the player's; `tier` 1..5 (absent = 1) */
export interface ColoMatchInit { id: string; seed: string; gladiators: Gladiator[]; tier?: number; replay?: boolean }

export const COLO_TIERS = COLOSSEUM.tiers.length;
/** a tier number clamped to 1..5 */
export const tierOf = (t: number | undefined): number => Math.max(1, Math.min(COLO_TIERS, Math.floor(t ?? 1) || 1));

// ------------------------------------------------------------------ the boss
/** the big bosses of tiers 1-3: every enemy of the tower that has an enrage phase, except the two dragons (they own tiers 4 and 5) */
export const COLO_BOSSES: string[] = Object.values(ENEMIES).filter(e => isBigBoss(e) && e.id !== FIRE_DRAGON && e.id !== ICE_DRAGON).map(e => e.id).sort();

/** the boss of a fight: tier 4 the Ice Dragon, tier 5 the Fire Dragon, else drawn from the seed out of the pool */
export const bossOf = (seed: string, tier = 1): string => {
  const t = tierOf(tier);
  if (t === 4) return ICE_DRAGON;
  if (t === 5) return FIRE_DRAGON;
  return COLO_BOSSES[Math.floor(new Rng(seedState('colo-boss|' + seed)).next() * COLO_BOSSES.length)];
};

export interface BossScale { hp: number; atk: number; floor: number; mean: number }
/**
 * the boss's HP, attack and ward floor for gladiators of these powers on `tier`: the table (COLOSSEUM.scale) is read at
 * an effective power that blends the tier's ref with the lobby's mean (COLOSSEUM.blend), then the tier's multipliers apply
 */
export function bossScale(powers: number[], tier = 1): BossScale {
  const sum = powers.reduce((a, b) => a + b, 0), mean = sum / Math.max(1, powers.length);
  const td = COLOSSEUM.tiers[tierOf(tier) - 1], w = COLOSSEUM.blend;
  const eff = Math.exp(w * Math.log(td.ref) + (1 - w) * Math.log(Math.max(1, mean)));
  const T = COLOSSEUM.scale;
  const x = Math.log(eff);
  let row: [number, number, number];
  if (eff <= T[0][0]) row = [T[0][1], T[0][2], T[0][3]];
  else if (eff >= T[T.length - 1][0]) { const l = T[T.length - 1]; row = [l[1], l[2], l[3]]; }
  else {
    let i = 1;
    while (i < T.length - 1 && eff > T[i][0]) i++;
    const a = T[i - 1], b = T[i];
    const k = (x - Math.log(a[0])) / (Math.log(b[0]) - Math.log(a[0]));
    row = [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, a[3] + (b[3] - a[3]) * k];
  }
  return { hp: Math.max(1, Math.round(row[0] * sum * td.hpMul)), atk: Math.max(1, Math.round(row[1] * mean * td.atkMul)), floor: Math.max(1, Math.round(row[2])), mean };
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

/** the colosseum's own bookkeeping of one gladiator (all JSON-safe numbers; the role score reads it) */
export interface Track { d: number; taken: number; soak: number; hold: number; heal: number; shield: number; buff: number; cc: number; brk: number }
export interface ColoTrack { tier: number; tr: Record<string, Track>; app: Record<string, string>; brk: Record<string, number> }
export type ColoState = FieldState & { colo: ColoTrack };
const emptyTrack = (): Track => ({ d: 0, taken: 0, soak: 0, hold: 0, heal: 0, shield: 0, buff: 0, cc: 0, brk: 0 });

/**
 * The fight: `gladiators` (each ONE knight; the first is the player's) on side 'p' round the middle, the boss of `seed`
 * and `tier` (bossOf) released at the far corner with its retinue, scaled to the gladiators and the tier (bossScale).
 * Same snapshots + same seed + same tier = the same fight, byte for byte. The returned state carries `colo`, the
 * bookkeeping coloTick fills in.
 */
export function createColosseum(m: { gladiators: { snap: ArenaSnap }[]; seed: string; tier?: number }): ColoState {
  const n = m.gladiators.length;
  if (n < 1 || n > COLOSSEUM.size) throw new Error(`colosseum: ${n} gladiators`);
  const tier = tierOf(m.tier);
  const bossId = bossOf(m.seed, tier);
  const sc = bossScale(m.gladiators.map(g => g.snap.power), tier);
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
  const tr: Record<string, Track> = {};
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
    tr[u.id] = emptyTrack();
  }
  // the end: the field's wave end with the one group already in (every gladiator down = 'wipe', the boss dead = 'clear', the limit = 'time')
  return Object.assign(s, {
    field: { L: FIELD.L, waves: [{ boss: true, groups: [{ at: 0, edge: 0 as const, ids: [bossId], boss: true, done: true }] }], wave: 0, waveT: 0,
      kills: 0, total: 1, spawned: 1, zones: [], nextZone: 1, limit: COLOSSEUM.fight.limit },
    colo: { tier, tr, app: {}, brk: {} },
  }) as ColoState;
}

// ------------------------------------------------------------------ the bookkeeping (a pure reading of the field's own events and state)
/** skill effect kinds that count as support for the healer's / shielder's / buffer's credit */
const SUPPORT_KINDS = new Set(['heal', 'barrier', 'buff', 'cleanse', 'energy', 'haste', 'guard', 'rally']);
const supportSkill = (id: string | undefined): boolean => !!id && !!SKILLS[id]?.effects.some(e => SUPPORT_KINDS.has(e.kind));

/**
 * One tick of the fight with the bookkeeping: the field's own tick, then the credits read off its events and state.
 * Nothing here writes to the simulation (only to `s.colo`), so it plays exactly as fieldTick does; a state without
 * `colo` is just ticked.
 */
export function coloTick(s: FieldState): FieldEvent[] {
  const ev = fieldTick(s);
  const c = (s as Partial<ColoState>).colo;
  if (!c) return ev;
  const by = new Map(s.units.map(u => [u.id, u] as const));
  /** the gladiator a unit counts for (a minion counts for its summoner), if any */
  const gl = (id: string | undefined): string | undefined => {
    let u = id ? by.get(id) : undefined;
    for (let i = 0; u && u.minion && i < 4; i++) u = by.get(u.minion.owner);
    return u && u.side === GLADIATOR_SIDE && c.tr[u.id] ? u.id : undefined;
  };
  const K = COLOSSEUM.score;
  let act: string | undefined, skill: string | undefined;
  for (const e of ev) {
    switch (e.t) {
      case 'cast': case 'strike': case 'proj': act = gl(e.unit); skill = e.skill; break;
      case 'dive': case 'dash': act = gl(e.unit); break;
      case 'damage': {
        const v = by.get(e.unit), src = by.get(e.source);
        if (!v || !src) break;
        if (v.side === 'e' && src.side === GLADIATOR_SIDE) { const g = gl(src.id); if (g) c.tr[g].d += e.amount; }
        else if (v.side === GLADIATOR_SIDE && src.side === 'e') { const g = gl(v.id); if (g && g === v.id) { c.tr[g].taken += e.amount; c.tr[g].soak += e.absorbed; } }
        break;
      }
      case 'heal': { const g = gl(e.unit); if (act && g && g === e.unit && act !== g && supportSkill(skill)) c.tr[act].heal += e.amount; break; }
      case 'barrier': { const g = gl(e.unit); if (act && g && g === e.unit && act !== g && supportSkill(skill)) c.tr[act].shield += e.amount; break; }
      case 'buff': { const g = gl(e.unit), v = by.get(e.unit); if (act && g && v && e.on && act !== g && supportSkill(skill)) c.tr[act].buff += Math.max(0, e.pct) / 100 * v.maxHp * 0.5; break; }
      case 'status': {
        const v = by.get(e.unit);
        if (v && v.side === 'e' && e.on) { if (act) c.app[`${v.id}|${e.status}`] = act; else delete c.app[`${v.id}|${e.status}`]; }
        break;
      }
      case 'break': {
        const last = c.brk[e.unit] ?? 0;
        if (e.pct > last && act) c.tr[act].brk += (e.pct - last) / 100;
        c.brk[e.unit] = e.pct;
        break;
      }
      default: break;
    }
  }
  for (const u of s.units) {
    if (u.side !== 'e' || !u.alive) continue;
    const w = u.boss ? 1 : u.minion ? 0.25 : 0.4;
    const tg = u.target ? gl(u.target) : undefined;
    if (tg && by.get(u.target!)?.alive) c.tr[tg].hold += DT * (u.boss ? 1 : 0.35);
    for (const st of u.statuses) {
      const k = K.cc[st.id];
      if (!k) continue;
      const g = c.app[`${u.id}|${st.id}`];
      if (g && c.tr[g]) c.tr[g].cc += DT * k * w;
    }
  }
  return ev;
}

/** run a colosseum state to its end with the bookkeeping (what the offline game and the balance script use) */
export function coloSimulate(s: FieldState, maxSeconds = COLOSSEUM.fight.limit + 5): FieldEvent[] {
  const all: FieldEvent[] = [];
  for (let i = 0; i < maxSeconds / DT && s.phase !== 'done'; i++) for (const e of coloTick(s)) all.push(e);
  return all;
}

// ------------------------------------------------------------------ role scores
export type ColoRoleId = Role;
export interface ColoRaw { d: number; t: number; s: number; c: number }
/** the four raw components of a gladiator from its bookkeeping */
export function rawOf(tr: Track, maxHp: number): ColoRaw {
  const K = COLOSSEUM.score;
  return { d: tr.d, t: tr.taken + tr.soak + tr.hold * K.hold * maxHp, s: tr.heal + tr.shield + tr.buff, c: tr.cc + tr.brk * K.brk };
}
/** what a component is expected to be for a gladiator of this power on this tier */
export const expectedOf = (k: 'd' | 't' | 's' | 'c', power: number, tier: number): number => {
  const [a, b, c] = COLOSSEUM.score.e[k];
  return Math.exp(a + b * Math.log(Math.max(1, power)) + c * (tierOf(tier) - 1));
};
const ratio = (raw: ColoRaw, power: number, tier: number) => ({
  d: raw.d / expectedOf('d', power, tier), t: raw.t / expectedOf('t', power, tier),
  s: raw.s / expectedOf('s', power, tier), c: raw.c / expectedOf('c', power, tier),
});
/** the role score 0..100 of one gladiator (see COLOSSEUM.score) */
export function roleScore(role: Role, raw: ColoRaw, power: number, tier: number): number {
  const r = ratio(raw, power, tier), K = COLOSSEUM.score;
  const m = K.mix[role];
  const x = m ? m.d * r.d + m.t * r.t + m.s * r.s + m.c * r.c : role === 'Tank' ? r.t : role === 'Support' ? r.s : role === 'Control' ? r.c : r.d;
  const [mu, sigma] = K.z[role] ?? K.z.DPS;
  return Math.max(0, Math.min(100, Math.round(100 * normCdf((Math.log(Math.max(0.02, x)) - mu) / sigma))));
}
/** the standard normal CDF (Abramowitz-Stegun 7.1.26 for erf: plain arithmetic, the same on every machine) */
function normCdf(z: number): number {
  const t = 1 / (1 + 0.3275911 * Math.abs(z) / Math.SQRT2);
  const e = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-z * z / 2);
  return z >= 0 ? 0.5 * (1 + e) : 0.5 * (1 - e);
}
const fmt = (n: number) => Math.round(n).toLocaleString('en-US');
/** the one-line Thai reason under a score */
export function roleReason(role: Role, raw: ColoRaw, tr: Track): string {
  const dmg = `ทำดาเมจ ${fmt(raw.d)}`;
  const tank = `รับดาเมจ ${fmt(tr.taken + tr.soak)}`;
  const sup = `ฮีล ${fmt(tr.heal)} · โล่ ${fmt(tr.shield)}${tr.buff > 0 ? ` · บัฟ ${fmt(tr.buff)}` : ''}`;
  const ctl = `คุมบอส ${raw.c.toFixed(1)} วิ`;
  switch (role) {
    case 'Tank': return tank;
    case 'Support': return sup;
    case 'Control': return ctl;
    case 'DPS': return dmg;
    case 'Summon': return `${dmg} · ${ctl}`;
    default: {
      const best = Math.max(raw.t / 1, raw.s, raw.c * 500);
      return best === raw.t ? `${dmg} · ${tank}` : best === raw.s ? `${dmg} · ${sup}` : `${dmg} · ${ctl}`;
    }
  }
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
  /** damage it dealt */
  dmg: number;
  /** seconds into the fight it went down (undefined = standing at the end) */
  out?: number;
  /** role of its knight's class, role score 0..100, rank 1..n (survivors first, then by score) and the one-line reason */
  role: Role; score: number; rank: number; reason: string;
  raw: ColoRaw;
}
export type ColoEnd = 'boss' | 'wipe' | 'time';
export type ColoItem = 'fateStones' | 'bossCore' | 'oreRare' | 'oreStar' | 'smithCharm';
export const COLO_ITEMS: ColoItem[] = ['fateStones', 'bossCore', 'oreRare', 'oreStar', 'smithCharm'];
export type Items = Partial<Record<ColoItem, number>>;
export interface TierDef { th: string; ref: number; hpMul: number; atkMul: number; fee: number;
  survive: { gold: number; coin: number; items: Items }; kill: { gold: number; coin: number; items: Items } }
export interface ColoReward { arenaCoin: number; gold: number; items: Items; parts: { survive: boolean; boss: boolean; rank: number; fallen: boolean } }
export interface ColoResult {
  /** how it ended: the boss died / every gladiator went down / the time ran out */
  end: ColoEnd;
  time: number;
  tier: number;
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

/** the entry fee in gold of `tier` (a multiple of one tower battle's gold on the highest floor, as the brawl's gold) */
export const coloFee = (highestFloor: number, tier = 1): number => Math.round(towerGold(highestFloor) * COLOSSEUM.tiers[tierOf(tier) - 1].fee / 5) * 5;

/** gold-equivalent of an item (the arena shop's own prices; fate stones and boss cores are the yardstick's assumptions, HANDOFF 9.16) */
export const ITEM_GOLD: Record<ColoItem | 'arenaCoin', number> = { arenaCoin: 15, fateStones: 1500, bossCore: 3300, oreRare: 900, oreStar: 3300, smithCharm: 6000 };
export const itemValue = (items: Items, coin = 0): number => COLO_ITEMS.reduce((a, k) => a + (items[k] ?? 0) * ITEM_GOLD[k], coin * ITEM_GOLD.arenaCoin);

/**
 * What an outcome pays, fixed by the outcome, the tier and the rank alone: a fallen gladiator gets nothing; a survivor the
 * tier's survive reward; a survivor who also saw the boss die the kill reward instead; a survivor ranked 1-3 a small bonus.
 */
export function coloReward(o: { survived: boolean; bossKilled: boolean; rank: number }, highestFloor: number, tier = 1): ColoReward {
  const td = COLOSSEUM.tiers[tierOf(tier) - 1], fee = coloFee(highestFloor, tier);
  if (!o.survived) return { arenaCoin: 0, gold: 0, items: {}, parts: { survive: false, boss: false, rank: 0, fallen: true } };
  const r = o.bossKilled ? td.kill : td.survive, b = o.rank >= 1 && o.rank <= 3 ? COLOSSEUM.rankBonus[o.rank - 1] : undefined;
  return { arenaCoin: r.coin + (b?.coin ?? 0), gold: Math.round(fee * (r.gold + (b?.gold ?? 0)) / 5) * 5, items: { ...r.items },
    parts: { survive: true, boss: o.bossKilled, rank: b ? o.rank : 0, fallen: false } };
}

/** the result of a finished fight for the player (gladiator 0); the injury is filled in by the save side */
export function coloResult(m: { gladiators: Pick<Gladiator, 'name' | 'kind' | 'power'>[]; tier?: number }, s: FieldState, highestFloor: number): ColoResult {
  const tier = tierOf(m.tier ?? (s as Partial<ColoState>).colo?.tier);
  const tr = (s as Partial<ColoState>).colo?.tr ?? {};
  const rows: ColoRow[] = m.gladiators.map((g, i) => {
    const u = s.units.find(x => x.id === gladiatorId(i))!;
    const role = CLASSES[u.defId]?.role ?? 'DPS';
    const t = tr[u.id] ?? emptyTrack(), raw = rawOf(t, u.maxHp);
    const rr = (x: ColoRaw): ColoRaw => ({ d: Math.round(x.d), t: Math.round(x.t), s: Math.round(x.s), c: Math.round(x.c * 10) / 10 });
    return { ix: i, name: g.name, kind: g.kind, power: g.power, classId: u.defId, knight: u.name, alive: u.alive,
      hp: Math.round(Math.max(0, u.alive ? u.hp : 0) / u.maxHp * 1000) / 1000, dmg: Math.round(u.tally.dmg),
      ...(u.alive ? {} : { out: Math.round((u.gone ?? s.time) * 10) / 10 }),
      role, score: roleScore(role, raw, g.power, tier), rank: 0, reason: roleReason(role, raw, t), raw: rr(raw) };
  });
  [...rows].sort((a, b) => Number(b.alive) - Number(a.alive) || b.score - a.score || a.ix - b.ix).forEach((r, i) => { r.rank = i + 1; });
  let top = 0;
  rows.forEach((r, i) => { if (r.dmg > rows[top].dmg) top = i; });
  const b = s.units.find(u => u.boss && u.side === 'e')!;
  const bossKilled = s.result === 'win';
  const survivors = rows.filter(r => r.alive).length;
  const survived = rows[0].alive;
  const end: ColoEnd = bossKilled ? 'boss' : s.field.ended === 'time' ? 'time' : 'wipe';
  return { end, time: Math.round(s.time * 100) / 100, tier, survived, bossKilled, survivors, n: rows.length, top,
    boss: { id: b.defId, name: ENEMIES[b.defId]?.nameTh ?? b.name, hp: Math.round(Math.max(0, b.alive ? b.hp : 0) / b.maxHp * 1000) / 1000 },
    rows, fee: coloFee(highestFloor, tier), reward: coloReward({ survived, bossKilled, rank: rows[0].rank }, highestFloor, tier), injured: [] };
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
export interface ColoLogRow { id: string; t: number; tier: number; rank: number; score: number; items: Items; survived: boolean; bossKilled: boolean; survivors: number; coin: number; gold: number; fee: number; injured: boolean; boss: string; abandoned?: boolean }
export interface ColoView {
  unlocked: boolean;
  /** the highest tier this account may enter (1..5) */
  tierOpen: number;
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
