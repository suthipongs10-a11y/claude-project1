/**
 * อารีน่า (PVP arena): asynchronous fights against other players' frozen defence teams (docs/ARENA_DESIGN_TH.md).
 *
 * Pure rules shared by the offline game (game/arena.ts, generated opponents) and the server (server/src/arena.ts,
 * real players + generated fill): the one config table, leagues, rating maths, the arena calendar (day, week,
 * 28-day season, all on the quests' 06:00 Thai day), team snapshots, the fight itself and generated teams.
 *
 * The fight is an ordinary BattleState with `pvp` set (core/battle.ts): the attacker's knights on the left ('p'),
 * the defender's mirrored on the right ('e'), both run by the same AI, no Death's Door, rage on both sides, a time
 * limit decided on the HP share left. Everything comes from (attacker snapshot, defender snapshot, seed), so the
 * server re-runs it from its own stored copies to verify a reported result, and a replay is the same fight again.
 */
import { applyPvpRules, createBattle, emptyBonus, type BattleState, type Bonus, type GearFx, type PartyMember } from './battle';
import { CLASSES, type EncounterDef, type StatKey } from './data';
import { addItemBonus, addSetBonus, canEquip, CLASS_WEAPON, rollItem, SLOTS, type Item, type Quality } from './items';
import { rollKnight, type Growth, type KnightInstance, type SkillProg } from './knight';
import { LEVEL_CAP, SUMMON_POOL } from './meta';
import { Rng, seedState } from './rng';
import { hasTree } from './skilltree';
import { mirrorUnit } from './spar';
import { applySynergies } from './synergy';
import { unitPower } from './powerCheck';

// ------------------------------------------------------------------ the config table (every arena number lives here)
export const ARENA = {
  /** the arena opens once this tower floor has been cleared (a locked teaser before that) */
  unlockFloor: 10,
  /** fight: seconds of fight before the HP shares decide (core/battle.ts BattleState.pvp) */
  fight: { limit: 90 },
  /** arena tickets (a normal resource, res.arenaTicket): free ones each arena day, kept up to `cap`; extra tickets
   *  from rewards may go above it up to `max` */
  tickets: { daily: 5, cap: 10, max: 99 },
  /** opponent list: free refreshes per day, then this much gold each */
  refresh: { free: 3, gold: 80 },
  /** the same attacker may hit the same defender at most this often per arena day (a revenge ignores it once) */
  pairPerDay: 2,
  /** offered opponents by rating band, relative to the attacker's rating: [lowest, highest] */
  bands: { below: [-180, -50], near: [-45, 45], above: [50, 220] } as Record<'below' | 'near' | 'above', [number, number]>,
  /** an attack not reported within this many minutes counts as a loss (the ticket is spent at the start) */
  pendingMin: 15,
  /** battle log: last records of each kind kept (attacks, defences) */
  logKeep: 20,
  /** Elo: start, K, and the shares that make losing cheap for attackers and defenders */
  rating: { start: 1000, k: 32, attLoss: 1 / 3, defLoss: 0.5, defWin: 0.25, minWin: 1 },
  /** 28-day seasons from a Monday (06:00 Thai); at the end the rating is pulled toward `start` by `softReset` */
  season: { days: 28, epochDay: 20458 /* 2026-01-05 */, softReset: 0.5, minFights: 5 },
  /** rewards: arena coins (res.arenaCoin) and gold as a share of one tower battle's gold on the highest floor
   *  (25 + 8F, F at least 10) — see docs/ARENA_DESIGN_TH.md for how they compare with the tower and quests */
  reward: {
    win: { coin: 20, gold: 0.5 },
    loss: { coin: 6, gold: 0 },
    /** daily chest by current league (index = LEAGUES): coins, gold share, ore; claimable after >= 1 fight */
    daily: [
      { coin: 20, gold: 1, ore: 2 }, { coin: 25, gold: 1, ore: 2 }, { coin: 30, gold: 1.5, ore: 3 }, { coin: 35, gold: 1.5, ore: 3 },
      { coin: 40, gold: 2, ore: 4 }, { coin: 50, gold: 2, ore: 5 }, { coin: 60, gold: 3, ore: 6 },
    ],
    /** season reward by the best league reached that season (min `season.minFights` attacks). Rarity stones
     *  only in the top two leagues and never above rarity 5; summon odds and pity are not touched */
    season: [
      { shards: 100, ore: 10 },
      { shards: 200, ore: 20, oreRare: 2 },
      { shards: 300, ore: 30, oreRare: 4, stones: 1 },
      { shards: 450, ore: 40, oreRare: 6, oreStar: 1, stones: 1 },
      { shards: 600, ore: 50, oreRare: 8, oreStar: 2, stones: 2 },
      { shards: 800, ore: 60, oreRare: 10, oreStar: 3, stones: 2, rarity: 4 },
      { shards: 1000, ore: 80, oreRare: 12, oreStar: 4, stones: 3, rarity: 5 },
    ] as SeasonReward[],
  },
  /** generated opponents (offline always; online when the rating band has no real player) */
  bots: {
    /** level at rating 1000 and rating points per level */
    level0: 10, levelPer: 20,
    /** mean rarity: (rating - rarity0) / rarityPer, each knight floor(mean + random), at most rarityMax */
    rarity0: 700, rarityPer: 350, rarityMax: 5,
    /** gear from gearFrom: quality (rating - gearFrom) / gearPer (max 4), refine (rating - plusFrom) / plusPer (max 8) */
    gearFrom: 1050, gearPer: 250, plusFrom: 1100, plusPer: 120,
    /** offline ladder: this many generated players per season, ratings lo + span * u^curve */
    ladder: 300, lo: 750, span: 1900, curve: 2.6,
    /** offline: generated attacks on the player's defence per arena day (shown in the log, can be avenged) */
    defencesPerDay: 2,
  },
};

export interface SeasonReward { shards: number; ore: number; oreRare?: number; oreStar?: number; stones?: number; rarity?: number }

// ------------------------------------------------------------------ leagues
export type LeagueId = 'copper' | 'silver' | 'gold' | 'plat' | 'diamond' | 'legend' | 'god';
export interface LeagueDef { id: LeagueId; th: string; min: number; col: string; top?: number }
/** the last league also needs a top-`top` rank by rating */
export const LEAGUES: LeagueDef[] = [
  { id: 'copper', th: 'ทองแดง', min: 0, col: '#d08a56' },
  { id: 'silver', th: 'เงิน', min: 1100, col: '#c9d3e0' },
  { id: 'gold', th: 'ทอง', min: 1250, col: '#f0c860' },
  { id: 'plat', th: 'แพลทินัม', min: 1400, col: '#7fe0d0' },
  { id: 'diamond', th: 'เพชร', min: 1600, col: '#8fc6ff' },
  { id: 'legend', th: 'ตำนาน', min: 1850, col: '#c79bff' },
  { id: 'god', th: 'เทพอัศวิน', min: 2100, col: '#ff7a5a', top: 20 },
];
const TOP = LEAGUES.length - 1;
/** league index by rating and (for the top league) rank; without a rank the top league is never given */
export function leagueIx(rating: number, rank?: number): number {
  const top = LEAGUES[TOP];
  if (rating >= top.min && rank !== undefined && rank <= (top.top ?? 0)) return TOP;
  for (let i = TOP - 1; i > 0; i--) if (rating >= LEAGUES[i].min) return i;
  return 0;
}
/** a defence result never takes a player below this (the threshold of the league their rating stands in) */
export function leagueFloor(rating: number): number {
  for (let i = TOP; i > 0; i--) if (rating >= LEAGUES[i].min) return LEAGUES[i].min;
  return 0;
}
/** rating still needed for the next league by rating (undefined at the top threshold) */
export function nextLeague(rating: number): { ix: number; need: number } | undefined {
  for (let i = 1; i <= TOP; i++) if (rating < LEAGUES[i].min) return { ix: i, need: LEAGUES[i].min - rating };
  return undefined;
}

// ------------------------------------------------------------------ rating
export const expected = (ra: number, rb: number) => 1 / (1 + Math.pow(10, (rb - ra) / 400));
/**
 * Rating changes of one attack. Attacker: a normal Elo gain on a win, only `attLoss` of a normal loss.
 * Defender: `defLoss` of a normal loss when the defence falls, `defWin` of a normal gain when it holds.
 */
export function ratingDeltas(att: number, def: number, attWon: boolean): { att: number; def: number } {
  const R = ARENA.rating, e = expected(att, def);
  if (attWon) return { att: Math.max(R.minWin, Math.round(R.k * (1 - e))), def: -Math.round(R.k * (1 - e) * R.defLoss) };
  return { att: -Math.round(R.k * e * R.attLoss), def: Math.round(R.k * e * R.defWin) };
}
/** apply a rating change: never below 0; a defence loss never below the defender's league floor */
export function applyDelta(rating: number, delta: number, defence = false): number {
  const next = Math.max(0, rating + delta);
  return defence && delta < 0 ? Math.max(Math.min(rating, leagueFloor(rating)), next) : next;
}
/** the new season's rating: pulled toward the start rating */
export const softReset = (rating: number) => Math.round(ARENA.rating.start + (rating - ARENA.rating.start) * (1 - ARENA.season.softReset));

// ------------------------------------------------------------------ calendar (06:00 Thai days, like the quests)
const DAY = 864e5;
/** arena day number (days since 1970 of the 06:00-Thai day holding `ms`) */
export const arenaDay = (ms: number) => Math.floor((ms + 36e5) / DAY);
/** when arena day `d` starts (ms epoch) */
export const dayStart = (d: number) => d * DAY - 36e5;
/** arena season number (1 = the one starting on the epoch day) */
export const seasonOf = (ms: number) => Math.floor((arenaDay(ms) - ARENA.season.epochDay) / ARENA.season.days) + 1;
export const seasonEnd = (season: number) => dayStart(ARENA.season.epochDay + season * ARENA.season.days);
/** arena week (Monday 06:00 Thai): shop limits */
export const arenaWeek = (ms: number) => Math.floor((arenaDay(ms) - ARENA.season.epochDay) / 7);

// ------------------------------------------------------------------ rewards
/** one normal tower battle's gold on floor F (core/meta.ts battleLoot), F at least 10 */
export const towerGold = (highestFloor: number) => 25 + 8 * Math.max(10, highestFloor);
const round5 = (x: number) => Math.round(x / 5) * 5;
export function fightReward(won: boolean, highestFloor: number): { arenaCoin: number; gold: number } {
  const r = won ? ARENA.reward.win : ARENA.reward.loss;
  return { arenaCoin: r.coin, gold: round5(towerGold(highestFloor) * r.gold) };
}
export function dailyReward(league: number, highestFloor: number): { arenaCoin: number; gold: number; ore: number } {
  const r = ARENA.reward.daily[Math.max(0, Math.min(TOP, league))];
  return { arenaCoin: r.coin, gold: round5(towerGold(highestFloor) * r.gold), ore: r.ore };
}
export const seasonReward = (league: number): SeasonReward => ARENA.reward.season[Math.max(0, Math.min(TOP, league))];

// ------------------------------------------------------------------ shop
export type ShopId = 'gold' | 'ore' | 'oreRare' | 'oreStar' | 'charm' | 'exp' | 'stone';
export interface ShopDef { id: ShopId; th: string; price: number; week: number; give: Partial<Record<'gold' | 'ore' | 'oreRare' | 'oreStar' | 'smithCharm' | 'expCrystals', number>>; stone?: boolean }
/** arena shop (arena coins), limits per arena week. The stone is a family stone of the buyer's choice */
export const SHOP: ShopDef[] = [
  { id: 'gold', th: 'ถุงทอง', price: 40, week: 5, give: { gold: 600 } },
  { id: 'ore', th: 'แร่เหล็กกล้า ×10', price: 40, week: 5, give: { ore: 10 } },
  { id: 'oreRare', th: 'แร่โอริเดียน', price: 60, week: 4, give: { oreRare: 1 } },
  { id: 'oreStar', th: 'แร่ดาวตก', price: 220, week: 1, give: { oreStar: 1 } },
  { id: 'charm', th: 'ยันต์ช่างตีเหล็ก', price: 400, week: 1, give: { smithCharm: 1 } },
  { id: 'exp', th: 'EXP Crystal', price: 50, week: 3, give: { expCrystals: 1 } },
  { id: 'stone', th: 'หินตระกูล (เลือกตระกูลเอง)', price: 450, week: 1, give: {}, stone: true },
];
export const shopItem = (id: string) => SHOP.find(s => s.id === id);

// ------------------------------------------------------------------ snapshots
/** a knight as frozen in a team snapshot (no XP, always healthy: the arena is a sport, nobody gets hurt) */
export interface SnapKnight { uuid: string; classId: string; name: string; rarity: number; growth: Growth; rolls: Record<StatKey, number>; level: number; sk?: SkillProg }
/** one fighter: the knight, its slot, its whole battle bonus (gear, Fate, research, awakening, crest, synergies) */
export interface SnapMember { k: SnapKnight; slot: number; b: Partial<Bonus>; fx?: GearFx }
/** a frozen team: what a defender put up (or an attacker fielded) at that moment, verifiable later */
export interface ArenaSnap { v: 1; m: SnapMember[]; power: number }

/** a bonus without its zero fields (snapshots are stored and sent a lot) */
export function packBonus(b: Bonus): Partial<Bonus> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(b)) {
    if (k === 'stats') {
      const st = Object.fromEntries(Object.entries(v as Record<string, number>).filter(([, x]) => x));
      if (Object.keys(st).length) out.stats = st;
    } else if (v) out[k] = v;
  }
  return out as Partial<Bonus>;
}
export const unpackBonus = (b: Partial<Bonus> | undefined): Bonus => ({ ...emptyBonus(), ...b, stats: { ...(b?.stats ?? {}) } });

/** party members -> snapshot (the members' bonuses must already carry their synergies) */
export function snapOf(party: PartyMember[]): ArenaSnap {
  const m: SnapMember[] = party.map(x => {
    const k = x.knight;
    const sk: SnapKnight = { uuid: k.uuid, classId: k.classId, name: k.name, rarity: k.rarity, growth: k.growth, rolls: { ...k.rolls }, level: k.level };
    if (k.sk) sk.sk = JSON.parse(JSON.stringify(k.sk));
    return { k: sk, slot: x.slot, b: packBonus(x.bonus ?? emptyBonus()), ...(x.gearFx ? { fx: { ...x.gearFx } } : {}) };
  }).sort((a, b) => a.slot - b.slot);
  const snap: ArenaSnap = { v: 1, m, power: 0 };
  snap.power = snapPower(snap);
  return snap;
}

/** snapshot -> battle party; `prefix` keeps two teams' knight ids apart (every account numbers its knights alike) */
export function partyOfSnap(s: ArenaSnap, prefix = ''): PartyMember[] {
  return s.m.map(x => ({
    knight: { ...(JSON.parse(JSON.stringify(x.k)) as SnapKnight), uuid: prefix + x.k.uuid, xp: 0, life: 'healthy' } as KnightInstance,
    slot: x.slot, bonus: unpackBonus(x.b), ...(x.fx ? { gearFx: { ...x.fx } } : {}),
  }));
}

const NO_FOES: EncounterDef = { id: 'ARENA', slots: [null, null, null, null, null] };

/** rough fighting power of a snapshot (shown for information; matchmaking never uses it) */
export function snapPower(s: ArenaSnap): number {
  const st = createBattle(partyOfSnap(s), NO_FOES, 1, 'power');
  let sum = 0;
  for (const u of st.units) sum += unitPower(u); // the game's one power formula (core/powerCheck.ts)
  return Math.round(sum);
}

/** what a card shows of a team: class, level, rarity per slot */
export const snapFaces = (s: ArenaSnap) => s.m.map(x => ({ classId: x.k.classId, level: x.k.level, rarity: x.k.rarity, slot: x.slot, name: x.k.name }));

// ------------------------------------------------------------------ the fight
/** the arena fight: attacker on the left ('p'), defender mirrored on the right ('e'), same seed => same fight */
export function createPvp(att: ArenaSnap, def: ArenaSnap, seed: string): BattleState {
  const pa = partyOfSnap(att, 'a:'), pd = partyOfSnap(def, 'd:');
  const s = createBattle(pa, NO_FOES, 1, seed);
  const b = createBattle(pd, NO_FOES, 1, seed);
  s.units.push(...b.units.map(mirrorUnit));
  for (const u of s.units) { u.ddCharges = 0; u.deathsDoor = false; }
  s.mirror = true;
  s.pvp = { limit: ARENA.fight.limit };
  applyPvpRules(s, [pa, pd]);
  return s;
}
/** the attacker won a finished arena fight (undefined while it runs) */
export const pvpWon = (s: BattleState): boolean | undefined => (s.phase === 'done' ? s.result === 'win' : undefined);

// ------------------------------------------------------------------ names (Thai-styled, no player-typed text anywhere)
const NAME_A = ['ศิลา', 'พายุ', 'อัคนี', 'เมฆา', 'ธารา', 'สายฟ้า', 'ราชสีห์', 'เหยี่ยวดำ', 'จันทรา', 'สุริยา', 'วายุ', 'นาคา', 'กาฬ', 'เพชรา',
  'นิลกาฬ', 'ไพรวัลย์', 'อรุณ', 'รัตติกาล', 'พสุธา', 'ภูผา', 'คีรี', 'อสนี', 'เพลิง', 'พยัคฆ์', 'ครุฑ', 'หิรัญ', 'มหิงสา', 'ตะวัน', 'ธนู', 'กุญชร'];
const NAME_B = ['ผู้กล้า', 'ไร้เงา', 'แห่งทิศเหนือ', 'ดาบคู่', 'ผู้พิทักษ์', 'ไร้พ่าย', 'ใจเหล็ก', 'จอมยุทธ์', 'แห่งหุบเขา', 'ทมิฬ', 'เฝ้าประตู',
  'ดาบเดียว', 'ไม่หลับ', 'แห่งบูรพา', 'พเนจร', 'เลือดเย็น', 'คืนเดือนมืด', 'หมัดเหล็ก', 'ใบไม้ร่วง', 'แห่งผาสูง'];
const TITLE = ['เซอร์', 'ท่าน', 'ขุน', 'หมื่น'];
/** a display name from a seed (players get one too; re-rolling picks another) */
export function arenaName(seed: string): string {
  const r = new Rng(seedState('arena-name|' + seed));
  const a = r.pick(NAME_A), x = r.next();
  if (x < 0.6) return a + r.pick(NAME_B);
  if (x < 0.85) return `${a}${10 + Math.floor(r.next() * 90)}`;
  return r.pick(TITLE) + a;
}

// ------------------------------------------------------------------ generated teams
const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));
/** generated team's level at a rating */
/** generated teams stop at Lv.100 (the PvP tuning tables end there) even though knights can reach LEVEL_CAP */
export const BOT_LEVEL_MAX = 100;
export const botLevel = (rating: number) => clamp(Math.round(ARENA.bots.level0 + (rating - 1000) / ARENA.bots.levelPer), 1, Math.min(BOT_LEVEL_MAX, LEVEL_CAP));

/**
 * A generated defence team for `key` at `rating`: deterministic (same key + rating = same team), scaled by rating
 * (level, rarity, gear and refine, skill levels), placed melee-front, with the team's own synergies.
 */
export function botSnap(key: string, rating: number): ArenaSnap {
  const B = ARENA.bots;
  const r = new Rng(seedState('arena-bot|' + key));
  const level = botLevel(rating);
  const mean = clamp((rating - B.rarity0) / B.rarityPer, 0, B.rarityMax);
  const ids: string[] = [];
  for (let i = 0; i < 5; i++) ids.push(r.pick(SUMMON_POOL));
  const front = [0, 1], back = [2, 3, 4];
  const slots = ids.map(c => (CLASSES[c].range === 'melee' ? front.shift() ?? back.shift() : back.shift() ?? front.shift())!);
  const q = rating >= B.gearFrom ? clamp(Math.floor((rating - B.gearFrom) / B.gearPer), 0, 4) : -1;
  const plus = q >= 0 ? clamp(Math.floor((rating - B.plusFrom) / B.plusPer), 0, 8) : 0;
  const party: PartyMember[] = ids.map((c, i) => {
    const rarity = clamp(Math.floor(mean + r.next()), 0, B.rarityMax);
    const k = rollKnight(r, c, `b${i}`, rarity, level);
    if (hasTree(c) && level >= 12) {
      const lv = clamp(1 + Math.floor(level / 12), 1, 5);
      const pickB = () => (r.next() < 0.5 ? 'A' : 'B') as 'A' | 'B';
      const tr = () => ({ lv, ...(lv >= 3 ? { b3: pickB() } : {}), ...(lv >= 5 ? { b5: pickB() } : {}) });
      k.sk = { s: tr(), u: tr() };
    }
    const bonus = emptyBonus();
    let fx: GearFx | undefined;
    if (q >= 0) {
      const w = CLASS_WEAPON[c];
      const worn: Item[] = [];
      for (const slot of SLOTS) {
        if (slot === 'off' && !w.shield) continue;
        let it = rollItem(r, `g${i}${slot}`, Math.max(1, level), 'elite', slot, q as Quality);
        for (let n = 0; n < 60 && !canEquip(c, it); n++) it = rollItem(r, `g${i}${slot}`, Math.max(1, level), 'elite', slot, q as Quality);
        it.plus = plus;
        worn.push(it);
        addItemBonus(bonus, it);
      }
      addSetBonus(bonus, worn);
      fx = { wPlus: plus, wQuality: q, setMin: plus, setFull: true };
    }
    return { knight: k, slot: slots[i], bonus, ...(fx ? { gearFx: fx } : {}) };
  });
  const cls = party.map(x => x.knight.classId);
  for (const x of party) applySynergies(x.bonus!, cls);
  return snapOf(party);
}

/** the offline season ladder: generated players and their season ratings (deterministic per save and season) */
export interface LadderBot { id: string; name: string; rating: number }
export function ladder(seed: string, season: number): LadderBot[] {
  const B = ARENA.bots;
  const r = new Rng(seedState(`arena-ladder|${seed}|${season}`));
  const out: LadderBot[] = [];
  for (let i = 0; i < B.ladder; i++) {
    const id = `bot:${season}:${i}`;
    out.push({ id, name: arenaName(`${seed}|${id}`), rating: Math.round(B.lo + B.span * Math.pow(r.next(), B.curve)) });
  }
  return out;
}

// ------------------------------------------------------------------ what both modes hand to the UI
/** one side of a match as the UI shows it */
export interface SideInfo { id: string; name: string; rating: number; league: number; power: number }
/** everything needed to show (and verify) one fight */
export interface MatchInit {
  id: string;
  seed: string;
  att: ArenaSnap;
  def: ArenaSnap;
  a: SideInfo;
  d: SideInfo;
  /** the viewer's side (a replay of a defence shows the viewer on the right) */
  you: 'att' | 'def';
  revenge?: boolean;
  replay?: boolean;
}
/** an offered opponent */
export interface OppCard { id: string; name: string; rating: number; league: number; power: number; faces: ReturnType<typeof snapFaces>; band: 'below' | 'near' | 'above'; left: number }
/** one battle-log record */
export interface LogRow {
  id: string; t: number; kind: 'att' | 'def';
  /** the other side */
  opp: { id: string; name: string; rating: number; league: number };
  won: boolean; delta: number; seed: string;
  /** a lost defence that can still be avenged (once, free of the per-day pair limit) */
  canRevenge?: boolean;
  revenged?: boolean;
}
export interface BoardRow { rank: number; id: string; name: string; rating: number; league: number; you?: boolean; /** tournament title held (งานประลองของราชา) */ title?: string }
/** the arena home screen */
export interface ArenaView {
  unlocked: boolean;
  name: string;
  rating: number; league: number; best: number; rank: number; total: number;
  season: number; seasonEndsAt: number;
  dayEndsAt: number;
  fightsToday: number; chestClaimed: boolean; refreshesUsed: number;
  defence: { set: boolean; power: number; faces: ReturnType<typeof snapFaces> };
  /** last season's reward, waiting to be claimed */
  seasonClaim?: { season: number; league: number };
  /** an attack started and not reported yet */
  pending?: MatchInit;
  shop: Partial<Record<ShopId, number>>;
  seasonFights: number;
}
export interface FightResult {
  won: boolean;
  /** how it ended (time-out or knock-out) and the HP shares left */
  end: 'ko' | 'time';
  hpA: number; hpB: number;
  /** a time-out with HP shares within PVP_RULES.margin: settled by damage dealt ('dmg') or a true tie ('tie', the
   *  defender wins); da / db = damage each side dealt. Optional: results stored before the rule have none */
  by?: 'dmg' | 'tie'; da?: number; db?: number;
  before: number; after: number; delta: number;
  leagueBefore: number; leagueAfter: number;
  reward: { arenaCoin: number; gold: number };
  opp: { name: string; delta: number };
}

/**
 * How a PvP fight that ran out of time was settled, in Thai, for the result screens (lane / iso / tournament):
 * the HP shares left, and when they were within PVP_RULES.margin the damage each side dealt (or the true tie).
 * `p`: BattleState.pvp or a FightResult's fields; `limit`: the fight's length in seconds.
 */
export function timeoutText(limit: number, p: { a?: number; b?: number; by?: 'dmg' | 'tie'; da?: number; db?: number }): string {
  const pc = (x?: number) => `${Math.round((x ?? 0) * 100)}%`;
  const hp = `พลังชีวิตที่เหลือ ${pc(p.a)} ต่อ ${pc(p.b)}`;
  const n = (x?: number) => Math.round(x ?? 0).toLocaleString('en-US');
  if (p.by === 'dmg') return `หมดเวลา ${limit} วินาที — ${hp} (ใกล้กันมาก) จึงตัดสินด้วยดาเมจที่ทำได้ ${n(p.da)} ต่อ ${n(p.db)}`;
  if (p.by === 'tie') return `หมดเวลา ${limit} วินาที — ${hp} และดาเมจเท่ากันพอดี ${n(p.da)} ต่อ ${n(p.db)} ฝ่ายป้องกันชนะ`;
  return `หมดเวลา ${limit} วินาที — ${hp}`;
}
