/**
 * ภารกิจ (quests): three tiers on top of normal play, built so a server can take the online part later
 * (docs/QUESTS_HIRE_DESIGN_TH.md).
 *
 *  - ส่วนตัว (personal): daily (4) and weekly (3) counters over normal play, read from p.stats.tally
 *    (profile.ts bump) against a snapshot taken when the day / week began; a weekly chest track.
 *  - เมือง (city): a board of 5 writs per half-day slot (06:00 / 18:00 Thai time, the living sky's slots);
 *    up to CITY_ACCEPTS a day may be accepted; ranks D..S follow the player's highest floor.
 *  - จักรวรรดิ (empire): rare writs (A..SS) from big bosses (first clear of each, EMPIRE_BOSS_CHANCE on
 *    repeats), the tower event 'imperial_courier' and, later, shop packs; they expire in 48-72 h.
 *
 * A writ (ใบภารกิจ) is generated from (account seed, slot or source, highest floor, owned families) alone,
 * never from the profile RNG, so a server can issue the same board or replace it. The reward belongs to the
 * writ and to its owner: publicWrit() strips it for anyone else (a contractor sees type, rank, foes,
 * modifiers and conditions only). Who owns a writ and who fights it are separate everywhere:
 * questParty / startQuest take the fighter's knights, settleOwner pays the owner, settleFighter
 * handles the fighter's knights (EXP, injuries) and mercenary points. Offline both are the same save.
 *
 * Quest battles never kill: a knight who falls in one is 'injured' (core/knight.ts LifeState) and is
 * healed at the barracks as usual. The tower's permadeath is untouched.
 *
 * Two battle forms: most writs are fought on the lane (แบบแถว, core/battle.ts); the escort jobs of type 'guard'
 * (คุ้มกันขบวน) on the iso field (แบบลาน, core/field/escort.ts). A guard writ takes a board place, an empire writ or a
 * tower drop with the odds in FIELD_WRIT, drawn on a stream derived from that writ's own key, so every other writ is
 * generated exactly as before. Its reward is rolled from the same table as any writ of its tier and rank; a won
 * escort adds a small bonus by the cart's HP left (ESCORT_BONUS). The same injury rules apply in both forms.
 */
import { MISSIONS, MODS, MOD_IDS, ROLES_ATTACK, ROLES_DEFENCE, RANGE_TH, famTh, rolesTh, createQuestBattle, isHealer, knightBlock, maxTeam, teamBlock, type Conditions, type TeamKnight, type MissionType, type ModId, type QuestBattle, type QuestSpec } from '../core/questBattle';
import { ESCORT, escortPlan, type CargoKind, type EscortBackdrop, type EscortMode } from '../core/field/escort';
import type { PartyMember } from '../core/battle';
import { CLASSES, ENCOUNTERS, ENEMIES } from '../core/data';
import { DEX_FAMILIES } from '../core/dex';
import { rollItem, type Item, type Quality } from '../core/items';
import { battleExp, grantExp } from '../core/meta';
import { REFINE, REFINE_ORE_TH } from '../core/refine';
import { Rng, seedState } from '../core/rng';
import { applySynergies } from '../core/synergy';
import { RARITY_TH } from '../core/knight';
import { slotAt, nextChange } from '../core/skySchedule';
import { bonusFor, bump, canFight, gearFxFor, knight, type KnightRec, type Profile, type Resources, type Result } from './profile';
import { addStones, seededFamily, stoneName } from './stones';
import { addRarityStones } from './rarityStones';
import { STRETCHES, stretchIndex, type StretchDef } from './stretches';

const fail = (msg: string): Result => ({ ok: false, msg });
/** the wall clock the tower hooks use (tests set a fixed one); every quest function also takes `now` */
let clock = () => Date.now();
export const questNow = () => clock();
export const setQuestClock = (fn: (() => number) | undefined) => { clock = fn ?? (() => Date.now()); };

// ------------------------------------------------------------------ ranks
export type Rank = 'D' | 'C' | 'B' | 'A' | 'S' | 'SS';
export const RANKS: Rank[] = ['D', 'C', 'B', 'A', 'S', 'SS'];
export const rankIx = (r: Rank) => RANKS.indexOf(r);
export type WritTier = 'city' | 'empire';
export const TIER_TH: Record<WritTier | 'personal', string> = { personal: 'ส่วนตัว', city: 'เมือง', empire: 'จักรวรรดิ' };
/** each tier's wax seal in /ui-art (art/quest_src/quest_seal_<tier>.png) */
export const TIER_SEAL: Record<WritTier | 'personal', string> = { personal: 'quest_seal_personal', city: 'quest_seal_city', empire: 'quest_seal_empire' };

/**
 * Quest-local foe strength per rank (HP and attack both, on top of the floor's own scaling). Fitted with
 * `npm run quest-balance` so a natural-mix party at level = highest floor wins about
 * D 90% / C 75% / B 60% / A 40% / S 20% / SS 5-10% for a party with no condition. Modifiers are paid for out of
 * the same budget (the foes get weaker by 1 + cost). Team conditions are NOT: since the owner's order (13 Dec) a
 * condition makes the quest harder and the foes keep their strength (rewards never depended on it).
 */
/** S and SS as fitted, before the owner's order below (kept for the record and the balance scripts) */
export const RANK_MUL_FIT = [1.56, 1.86, 2.09, 2.42, 3.08, 3.96];
/**
 * Owner's order (13 Dec): S writs were being cleared too early, so nobody would hire help. S foes are twice as
 * strong as fitted (x2), SS half as strong again (x1.5) and never below S x 1.1 so SS stays the harder rank.
 * These two ranks are now meant for a party well above its floor, or a hired one; D..A keep their fitted odds.
 */
export const RANK_HARD = [1, 1, 1, 1, 2, 1.5];
const hard = (fit: number[]) => { const m = fit.map((x, i) => Math.round(x * RANK_HARD[i] * 100) / 100); m[5] = Math.max(m[5], Math.round(m[4] * 1.1 * 100) / 100); return m; };
export const RANK_MUL = hard(RANK_MUL_FIT);
/**
 * The iso escort's own rank curve (type 'guard', core/field/escort.ts): D..A as RANK_MUL; a field fight compounds the
 * foes' strength over its waves (no rest between them), so S / SS rise less steeply to keep their odds
 * (`npm run iso-quest-balance`).
 */
export const GUARD_RANK_MUL = hard([1.56, 1.86, 2.09, 2.42, 2.0, 2.2]);
/** per mission type (fitted the same way: waves, wards and duels are not the same fight as one encounter) */
export const TYPE_MUL: Record<MissionType, number> = { hunt: 0.8, boss: 0.47, escort: 0.95, hold: 0.5, restrict: 1, twin: 0.48, duel: 0.22, ritual: 0.95, cart: 0.5, guard: 1.05 };
/** foe strength grows with (floor / 20) ^ FLOOR_TILT on top of the floor's own scaling (fitted with the rest) */
export const FLOOR_TILT = 0.15;
/** the highest floor a rank opens at on the city board (city D..S); empire writs are A..SS whatever the floor */
export const RANK_FLOOR = [0, 3, 8, 15, 25, 35];

// ------------------------------------------------------------------ time (Thai calendar, like ui/skySchedule.ts)
const pad = (n: number) => String(n).padStart(2, '0');
/** the quest day: it starts at 06:00 Thai time (the night belongs to the date it started on) */
export function questDay(ms: number): string {
  const s = slotAt(ms);
  return `${s.y}-${pad(s.m)}-${pad(s.d)}`;
}
/** the city board's slot: day + D (06:00-17:59) / N (18:00-05:59) */
export function boardSlot(ms: number): string {
  const s = slotAt(ms);
  return `${s.y}-${pad(s.m)}-${pad(s.d)}/${s.half}`;
}
/** the quest week: the Monday (quest day) it started on */
export function questWeek(ms: number): string {
  const s = slotAt(ms);
  const d = new Date(Date.UTC(s.y, s.m - 1, s.d));
  const dow = (d.getUTCDay() + 6) % 7; // Monday = 0
  const mon = new Date(d.getTime() - dow * 864e5);
  return `${mon.getUTCFullYear()}-${pad(mon.getUTCMonth() + 1)}-${pad(mon.getUTCDate())}`;
}
/** when the slot holding `ms` ends */
export const slotEnd = (ms: number) => nextChange(ms);
/** when the quest day holding `ms` ends (next 06:00 Thai time) */
export function dayEnd(ms: number): number {
  const s = slotAt(ms);
  return s.half === 'D' ? s.start + 24 * 36e5 : s.start + 12 * 36e5;
}

// ------------------------------------------------------------------ data model
export interface WritReward {
  gold: number; ore: number; crystals: number; expCrystals: number; fateStones: number; bossCore: number;
  items: Item[];
  /** family stones (family ids) */
  stones: string[];
  /**
   * HOOK (rarity-guarantee stones, หินการันตีระดับอัศวิน — being added to game/stones.ts on another branch):
   * how many the writ pays. claimWrit hands them to resolveRarityStones below, which must be wired to the
   * real stone grant when the branches merge. Optional: older writs have none.
   */
  rarityStones?: number;
  /** refine materials (core/refine.ts REFINE.sources.quest); optional: older writs have none */
  oreRare?: number; oreStar?: number; smithCharm?: number;
  /** a won iso escort (type 'guard'): the bonus its cart's HP left earned (ESCORT_BONUS), added by settleOwner */
  bonus?: { grade: EscortGrade; gold: number; ore: number };
}
/** how cleanly an escort was won: clean = the cart kept ESCORT.clean of its HP, fair = ESCORT.fair */
export type EscortGrade = 'clean' | 'fair';
export const ESCORT_GRADE_TH: Record<EscortGrade, string> = { clean: 'คุ้มกันไร้รอยขีดข่วน', fair: 'คุ้มกันสำเร็จ (บอบช้ำเล็กน้อย)' };
/** the modest bonus a won escort pays the owner on top of the writ: share of its gold, flat ore */
export const ESCORT_BONUS: Record<EscortGrade, { gold: number; ore: number }> = { clean: { gold: 0.2, ore: 2 }, fair: { gold: 0.1, ore: 1 } };
export const escortGrade = (left: number): EscortGrade | undefined => (left >= ESCORT.clean ? 'clean' : left >= ESCORT.fair ? 'fair' : undefined);
export type WritStatus = 'open' | 'accepted' | 'done' | 'claimed' | 'failed' | 'expired';

export interface Writ {
  id: string;
  tier: WritTier;
  rank: Rank;
  type: MissionType;
  title: string;
  lore: string;
  /** the battle: foes, modifiers, conditions (public) */
  spec: QuestSpec;
  /** owner-only: never shown to (or sent to) anyone else (publicWrit) */
  reward: WritReward;
  /** account that owns the writ and its reward (offline: the save's seed) */
  owner: string;
  issuedAt: number;
  expiresAt: number;
  attemptsLeft: number;
  status: WritStatus;
  /** where it came from: board:<slot>, boss:<id>, event:<id>@<floor>, gift */
  source: string;
  /** mercenary points the fighter earns on success */
  points: number;
  /** account that fought it last (offline: the owner) */
  fighter?: string;
  /**
   * ใบภารกิจปริศนา (MYSTERY): contents unknown until the fight starts. `seen` is set when its first fight starts
   * (startQuest / the hire board's start): from then on its rank, foes and title may be shown, the reward still not
   * until it is won. `sealed` marks a copy whose reward was blanked for the client (writView), never the real writ.
   */
  mystery?: { seen?: boolean; sealed?: boolean };
}
/** what a non-owner may see of a writ: everything but the reward */
export type PublicWrit = Omit<Writ, 'reward'>;
export function publicWrit(w: Writ): PublicWrit {
  const { reward: _hidden, ...pub } = w;
  return mysteryMask(JSON.parse(JSON.stringify(pub)) as PublicWrit);
}
/** the writ as `viewer` may see it: the owner sees the reward, everyone else does not */
export function writFor(w: Writ, viewer: string): Writ | PublicWrit {
  return viewer === w.owner ? w : publicWrit(w);
}
export const hasReward = (w: Writ | PublicWrit): w is Writ => 'reward' in w && !!(w as Writ).reward;

/** a personal task (daily / weekly): progress = tally[key] now - tally[key] when the period began */
export interface TaskDef { id: string; key: TallyKey; n: number; name: string; reward: (F: number) => Partial<Resources> }
export type TallyKey = 'win' | 'elite' | 'boss' | 'enhance' | 'summon' | 'salvage' | 'fuse' | 'train' | 'event' | 'quest' | 'questHard';

export interface MercStats { points: number; ok: number; fail: number; byRank: Partial<Record<Rank, number>> }

export interface QuestBattleRec {
  writ: string;
  state: QuestBattle;
  /** uuids of the fighter's knights on the field */
  a: string[];
  /** the account fighting (offline: the owner) */
  fighter: string;
  /** กระดานรับจ้าง (online only): the hire job this fight is for, and the writ as the mercenary may see it (no reward) */
  hire?: number;
  pub?: PublicWrit;
}

/** the quest part of the save (Profile.quests); created / repaired by questSave() */
export interface QuestSave {
  v: 1;
  board?: { slot: string; floor: number; writs: Writ[] };
  /** accepted today (quest day) */
  accepts: { day: string; n: number };
  /** accepted city writs and empire writs held (any status until cleaned up) */
  held: Writ[];
  daily?: { day: string; ids: string[]; base: Partial<Record<TallyKey, number>>; claimed: string[] };
  weekly?: { week: string; base: Partial<Record<TallyKey, number>>; claimed: string[]; chest: number[]; pts: number };
  merc: MercStats;
  /** big bosses whose first clear already gave an empire writ */
  empireBoss: Record<string, boolean>;
  /** the day (UTC+7) the tower's imperial courier last handed over a writ: one a day */
  courierDay?: number;
  /** the quest team sheet (5 slots like the formation) */
  team: (string | null)[];
  battle?: QuestBattleRec;
  /** writs issued from sources other than the board (ids / seeds) */
  n: number;
  log: { title: string; rank: Rank; tier: WritTier; won: boolean; why: string; at: number }[];
}

export const CITY_ACCEPTS = 3;
export const BOARD_SIZE = 5;
export const CITY_ATTEMPTS = 2;
export const EMPIRE_ATTEMPTS = 3;
/** a repeat big-boss kill gives an empire writ this often (the first clear of each big boss always does) */
export const EMPIRE_BOSS_CHANCE = 0.03;
/** hours an empire writ lasts by rank (A, S, SS) */
export const EMPIRE_HOURS: Partial<Record<Rank, number>> = { A: 72, S: 60, SS: 48 };
/** an accepted city writ lasts until the end of the slot after the one it was taken in */
export const CITY_HOLD_SLOTS = 2;
const LOG_KEEP = 20;

export function newQuestSave(): QuestSave {
  return { v: 1, accepts: { day: '', n: 0 }, held: [], merc: { points: 0, ok: 0, fail: 0, byRank: {} }, empireBoss: {}, team: [null, null, null, null, null], n: 0, log: [] };
}
/** the save's quest state (created for old saves, malformed parts repaired) */
export function questSave(p: Profile): QuestSave {
  const q = (p.quests && typeof p.quests === 'object' ? p.quests : (p.quests = newQuestSave()));
  const d = newQuestSave();
  if (q.v !== 1) q.v = 1;
  if (!q.accepts || typeof q.accepts !== 'object') q.accepts = d.accepts;
  if (!Array.isArray(q.held)) q.held = [];
  if (!q.merc || typeof q.merc !== 'object') q.merc = d.merc;
  q.merc.byRank ??= {};
  q.merc.points = Math.max(0, Math.floor(Number(q.merc.points) || 0));
  if (!q.empireBoss || typeof q.empireBoss !== 'object') q.empireBoss = {};
  if (!Array.isArray(q.team) || q.team.length !== 5) q.team = d.team;
  q.n = Math.max(0, Math.floor(Number(q.n) || 0));
  if (!Array.isArray(q.log)) q.log = [];
  return q;
}

// ------------------------------------------------------------------ mercenary ranks (นักรับจ้าง)
/** `art`: the insignia picture in /ui-art (art/quest_src/merc_<n>.png); `glyph` is the text fallback */
export interface MercRank { n: number; name: string; title: string; pts: number; glyph: string; col: string; art: string }
export const MERC_RANKS: MercRank[] = [
  { n: 0, name: 'เด็กฝึกหัด', title: 'ผู้ถือดาบไม้', pts: 0, glyph: '✧', col: '#a7afc2', art: 'merc_0' },
  { n: 1, name: 'ดาบเร่', title: 'ผู้รับงานริมทาง', pts: 15, glyph: '⚔', col: '#7cd98a', art: 'merc_1' },
  { n: 2, name: 'นักล่าค่าหัว', title: 'ผู้ไล่ตามใบประกาศ', pts: 45, glyph: '✠', col: '#6aa8ff', art: 'merc_2' },
  { n: 3, name: 'ทหารรับจ้างเหล็กกล้า', title: 'โล่ที่ซื้อได้', pts: 110, glyph: '⛨', col: '#c07cff', art: 'merc_3' },
  { n: 4, name: 'อัศวินพเนจร', title: 'ดาบไร้ธง', pts: 230, glyph: '♞', col: '#ffb040', art: 'merc_4' },
  { n: 5, name: 'ขุนพลรับจ้าง', title: 'ผู้นำทัพให้เช่า', pts: 420, glyph: '♜', col: '#ff8a5a', art: 'merc_5' },
  { n: 6, name: 'เงาพยัคฆ์', title: 'ชื่อที่ศัตรูกระซิบ', pts: 700, glyph: '☬', col: '#ff5a8a', art: 'merc_6' },
  { n: 7, name: 'ตำนานดาบรับจ้าง', title: 'ผู้ที่จักรวรรดิต้องจ้างเอง', pts: 1100, glyph: '♛', col: '#fff2a0', art: 'merc_7' },
];
export function mercRank(points: number): { rank: MercRank; next?: MercRank; into: number; need: number } {
  let i = 0;
  while (i + 1 < MERC_RANKS.length && points >= MERC_RANKS[i + 1].pts) i++;
  const rank = MERC_RANKS[i], next = MERC_RANKS[i + 1];
  return { rank, next, into: points - rank.pts, need: next ? next.pts - rank.pts : 0 };
}
/** mercenary points a successful writ is worth */
export const WRIT_POINTS: Record<WritTier, Partial<Record<Rank, number>>> = {
  city: { D: 1, C: 2, B: 4, A: 7, S: 11 },
  empire: { A: 15, S: 24, SS: 38 },
};
export const successRate = (m: MercStats) => (m.ok + m.fail ? m.ok / (m.ok + m.fail) : 0);

// ------------------------------------------------------------------ generation
export interface GenCtx {
  /** account key (offline: the save's seed) */
  seed: string;
  /** highest floor reached */
  floor: number;
  /** families the owner has a fit knight in (family-restricted writs draw from these first) */
  families: string[];
  /** the owner's fit knights (class, rarity, level): a condition is only generated if a full legal party exists in it.
   *  Absent (tests, balance scripts) = only "some class could satisfy it" is checked */
  roster?: TeamKnight[];
  /** mystery writs: no conditions at all */
  bare?: boolean;
}
export function genCtx(p: Profile): GenCtx {
  const by = new Map<string, number>();
  for (const k of p.roster) if (canFight(k)) { const f = CLASSES[k.classId]?.family; if (f) by.set(f, (by.get(f) ?? 0) + 1); }
  const roster = p.roster.filter(canFight).map(k => ({ classId: k.classId, rarity: k.rarity, level: k.level }));
  return { seed: p.seed, floor: p.stats.highestFloor, families: [...by.keys()].sort(), roster };
}

/** the stat floor a quest is fought at (never the forgiving first floors) */
export const questFloor = (floor: number) => Math.max(4, floor);

interface ZoneFoes { melee: string[]; ranged: string[]; ritualist: string[] }
const ZONE_FOES: Record<string, ZoneFoes> = {
  woods: { melee: ['E_HOLLOW_SQUIRE', 'E_THORN_BEAST', 'E_BONE_GUARD', 'E_BRIAR_WOLF', 'E_THORN_SENTINEL'], ranged: ['E_GRAVE_ARCHER', 'E_SPORE_SHAMAN'], ritualist: ['E_MOSS_DRUID', 'E_SPORE_SHAMAN'] },
  wilds: { melee: ['E_GRAY_WOLF', 'E_TUSK_BOAR'], ranged: ['E_WILD_HUNTER', 'E_MOON_HOWLER'], ritualist: ['E_MOON_HOWLER'] },
  hollows: { melee: ['E_IMP', 'E_HELLHOUND', 'E_ASH_GUARD'], ranged: ['E_ASH_CULTIST'], ritualist: ['E_ASH_CULTIST'] },
  crypt: { melee: ['E_GHOUL', 'E_SHADE_WOLF'], ranged: ['E_CRYPT_ARCHER', 'E_MOON_ACOLYTE'], ritualist: ['E_MOON_ACOLYTE'] },
};
const encSlots = (id: string) => [...(ENCOUNTERS.find(e => e.id === id)?.slots ?? [null, null, null, null, null])];
const bossIn = (enc: string) => encSlots(enc).find(id => id && ENEMIES[id]?.boss) ?? undefined;

const CHAMPION_TITLES = ['ผู้กระหายเลือด', 'ผู้ไม่รู้จักตาย', 'ผู้กลืนวิญญาณ', 'ผู้คลั่งพายุ', 'ผู้ถูกสาปนิรันดร์', 'ผู้กินเหล็ก'];
const WARDS = [
  { classId: 'K031', name: 'นักบวชธุดงค์', lore: 'นักบวชชราต้องเดินผ่านดินแดนอันตรายไปยังวิหารปลายทาง เขารักษาได้ แต่ร่างกายบอบบาง' },
  { classId: 'K038', name: 'แม่มดสมุนไพร', lore: 'แม่มดหนุ่มพกยาหายากที่ทั้งเมืองรอ เธอยังพอสู้ได้ แต่ศัตรูได้กลิ่นยาของเธอ' },
  { classId: 'K001', name: 'องค์ชายพลัดถิ่น', lore: 'รัชทายาทที่ถูกไล่ล่า ฝีมือดาบพอตัว แต่หัวของเขามีค่าหัวสูงลิ่ว' },
];
const CART = { classId: 'K003', name: 'คนขับเกวียน', lore: 'เกวียนเสบียงของเมืองติดอยู่กลางทาง คนขับไม่ยอมทิ้งเกวียน และไม่ถือดาบสักเล่ม' };
/** the iso escort jobs (type 'guard'): the story picks the form (a rolling convoy or a stand round the cart), what is
 *  protected, the backdrop, and how many of the foes are raiders after the cart (the rest hunt the knights) */
interface EscortJob { mode: EscortMode; cargo: CargoKind; backdrop: EscortBackdrop; name: string; title: string; lore: string; raid: number; hp: number }
export const ESCORT_JOBS: EscortJob[] = [
  { mode: 'convoy', cargo: 'wagon', backdrop: 'road', name: 'เกวียนเสบียง', title: 'คุ้มกันขบวนเสบียงผ่านป่ากระซิบ', raid: 0.5, hp: 3,
    lore: 'ขบวนเสบียงของเมืองต้องข้ามป่ากระซิบก่อนค่ำ เสียงกระซิบในพุ่มไม้คือพวกที่ซุ่มรอปล้น — พาเกวียนไปให้ถึงประตูปลายทาง' },
  { mode: 'convoy', cargo: 'envoy', backdrop: 'road', name: 'รถม้าทูตหลวง', title: 'พิทักษ์ทูตของราชา', raid: 0.4, hp: 2.6,
    lore: 'ทูตของราชาถือสาส์นสันติภาพไปยังแดนเพื่อนบ้าน มีคนไม่อยากให้สาส์นนั้นไปถึง — คุ้มกันรถม้าข้ามทางป่าจนถึงด่านปลายทาง' },
  { mode: 'convoy', cargo: 'relic', backdrop: 'road', name: 'เกวียนอัญมณี', title: 'ปกป้องเกวียนอัญมณีจากโจร', raid: 0.7, hp: 2.8,
    lore: 'พ่อค้าขนหีบอัญมณีผ่านทางเปลี่ยว ข่าวรั่วถึงหูโจรทั้งแถบ — พวกมันอยากได้เกวียน ไม่ใช่หัวของพวกเจ้า' },
  { mode: 'hold', cargo: 'wagon', backdrop: 'gate', name: 'เกวียนผู้ลี้ภัย', title: 'ยืนหยัดหน้าประตูเมือง', raid: 0.5, hp: 3,
    lore: 'ประตูเมืองปิดตาย ขบวนผู้ลี้ภัยติดอยู่ด้านนอกจนกว่ารอกประตูจะซ่อมเสร็จ — ยืนหยัดรอบเกวียนจนศัตรูหมดทุกระลอก' },
  { mode: 'hold', cargo: 'envoy', backdrop: 'gate', name: 'รถม้าทูตหลวง', title: 'เฝ้ารถม้าทูตกลางลานเมือง', raid: 0.6, hp: 2.6,
    lore: 'ทูตต่างแดนรอเข้าเฝ้าที่ลานหน้าประตูวัง มือสังหารแฝงมากับฝูงชนและสัตว์ร้ายที่ถูกปล่อยเข้าเมือง — อย่าให้ใครแตะรถม้า' },
];

/** stretches the owner has reached (zones of their writs), weighted toward the current one */
function pickZone(r: Rng, floor: number): StretchDef {
  const top = Math.min(STRETCHES.length - 1, stretchIndex(Math.max(1, floor)));
  return STRETCHES[r.chance(0.55) || top === 0 ? top : r.int(0, top - 1)];
}

function pickMods(r: Rng, rank: number, n: number): ModId[] {
  const pool = MOD_IDS.filter(m => MODS[m].minRank <= rank);
  const out: ModId[] = [];
  while (out.length < n && pool.length) out.push(pool.splice(Math.floor(r.next() * pool.length), 1)[0]);
  return out;
}

/** modifiers per rank: D none ... SS three modifiers */
const MOD_COUNT = [[0, 0], [0, 1], [1, 1], [1, 2], [2, 2], [3, 3]];
/**
 * Conditions per rank [min, max] (D 0; C 0-1; B 1; A 1-2; S 2-3; SS 3): the extra one beyond the minimum comes half
 * the time. A restrict writ always carries one team condition of its own, counted in these.
 */
export const COND_COUNT: readonly (readonly [number, number])[] = [[0, 0], [0, 1], [1, 1], [1, 2], [2, 3], [3, 3]];
export const COND_EXTRA = 0.5;

type CondKind = 'noDeaths' | 'timeLimit' | 'maxKnights' | 'families' | 'family' | 'roles' | 'range' | 'rarity' | 'noHealer' | 'level';
/** draw weights of the kinds; a kind already on the writ, or one that contradicts it, is not offered again */
const COND_W: Record<CondKind, number> = { noDeaths: 1, timeLimit: 1, maxKnights: 1, families: 1, family: 1, roles: 1.2, range: 1, rarity: 0.7, noHealer: 0.7, level: 0.7 };
const COND_KINDS = Object.keys(COND_W) as CondKind[];
const TEAM_KINDS: CondKind[] = ['families', 'family', 'roles', 'range', 'rarity', 'noHealer', 'level'];
/** a single-family condition is a rank A matter and up */
const FAMILY_MIN_RANK = 3;

function condOpen(k: CondKind, type: MissionType, rank: number, c: Conditions): boolean {
  switch (k) {
    case 'noDeaths': return type !== 'duel' && !c.noDeaths;
    case 'timeLimit': return !(type === 'hold' || type === 'cart' || type === 'ritual' || type === 'guard') && !c.timeLimit;
    case 'maxKnights': return type !== 'duel' && !c.maxKnights;
    case 'families': return !c.families && !c.family;
    case 'family': return rank >= FAMILY_MIN_RANK && !c.families && !c.family;
    case 'roles': return !c.roles;
    case 'range': return !c.rangeOnly;
    case 'rarity': return c.rarityMax === undefined;
    case 'noHealer': return !c.noHealer;
    case 'level': return !c.fixedLevel;
  }
}

/** how many knights fit the per-knight conditions of `c` (static: classes that could, when the owner's roster is unknown) */
const fitCount = (c: Conditions, ctx: GenCtx) => (ctx.roster?.length ? ctx.roster : Object.keys(CLASSES).map(classId => ({ classId, rarity: 0, level: 1 }))).filter(k => !knightBlock(c, k)).length;
/** a full legal party exists: enough knights pass ALL conditions to fill min(party size, roster) */
/** knights that must pass every condition for a writ to be generated with them */
export const FEASIBLE_MIN = 2;
function feasible(spec: QuestSpec, c: Conditions, ctx: GenCtx): boolean {
  const fit = fitCount(c, ctx);
  if (!fit) return false;
  // the owner wants conditions to bite: a writ is fair as long as SOME party can go (two knights, or one where the
  // mission takes one); it does not have to be a full one. Going short-handed is part of the difficulty
  return !ctx.roster?.length || fit >= Math.min(FEASIBLE_MIN, maxTeam({ ...spec, cond: c }), ctx.roster.length);
}

/** one condition of a kind, drawn on the condition stream (undefined = none can be made from this roster) */
function drawCond(cr: Rng, k: CondKind, type: MissionType, rank: number, c: Conditions, spec: QuestSpec, ctx: GenCtx): Conditions | undefined {
  switch (k) {
    case 'noDeaths': return { noDeaths: true };
    case 'timeLimit': return { timeLimit: type === 'hunt' ? 150 : type === 'boss' || type === 'twin' ? 90 : 75 };
    case 'maxKnights': {
      // an escort keeps 3; two knights only for the harder ranks and for kinds that do not lean on a ward, a cart or a convoy
      const two = rank >= 4 && type !== 'escort' && type !== 'guard' && type !== 'cart';
      return { maxKnights: type === 'escort' ? 3 : cr.pick(two ? [2, 3, 4] : [3, 4]) };
    }
    case 'families': {
      const all = DEX_FAMILIES.map(([f]) => f).filter(f => f !== 'none');
      // families the owner can field first (so a small roster can still take it), topped up to two from all
      const pool = [...ctx.families];
      const fams: string[] = [];
      const want = pool.length >= 3 ? 3 : 2;
      while (fams.length < want && pool.length) fams.push(pool.splice(Math.floor(cr.next() * pool.length), 1)[0]);
      const rest = all.filter(f => !fams.includes(f));
      while (fams.length < 2 && rest.length) fams.push(rest.splice(Math.floor(cr.next() * rest.length), 1)[0]);
      return { families: fams.sort() };
    }
    case 'family': {
      // only a family the owner can fill a party from
      const need = Math.min(maxTeam({ ...spec, cond: c }), ctx.roster?.length ?? 5);
      const pool = ctx.families.filter(f => !ctx.roster?.length || ctx.roster.filter(x => CLASSES[x.classId]?.family === f).length >= need);
      return pool.length ? { family: cr.pick(pool) } : undefined;
    }
    case 'roles': return { roles: cr.chance(0.5) ? [...ROLES_DEFENCE] : [...ROLES_ATTACK] };
    case 'range': return { rangeOnly: cr.chance(0.5) ? 'melee' : 'ranged' };
    case 'rarity': return { rarityMax: ctx.floor >= 30 ? 3 : 2 };
    case 'noHealer': return { noHealer: true };
    case 'level': return { fixedLevel: Math.max(1, Math.round(questFloor(ctx.floor) * 0.9)) };
  }
}

/**
 * The conditions of a writ, drawn on a stream of their own (derived from the writ stream's state, which it does not
 * advance, so the rewards rolled after stay as the structure of the writ decides). Each one is kept only if the owner's
 * roster can still field a full legal party under all of them; a kind that cannot is dropped from the draw and another
 * is tried (bounded: each kind once), and when none fits the slot stays empty. Kinds that contradict each other
 * (a list of families with a single family) are never both offered; a contradiction through classes (defence line + ranged only)
 * fails `feasible` like any other.
 */
function genConds(from: Rng, ctx: GenCtx, spec: QuestSpec, rank: number): Conditions {
  const cond: Conditions = {};
  if (ctx.bare) return cond;
  const cr = new Rng(seedState(`${from.state.join(',')}|cond`));
  const type = spec.type;
  const [lo, hi] = COND_COUNT[rank];
  let want = lo + (hi > lo && cr.chance(COND_EXTRA) ? 1 : 0);
  if (type === 'restrict') want = Math.max(want, 1);
  let c: Conditions = {};
  for (let i = 0; i < want; i++) {
    // a restrict writ's first condition is always about who may go
    const kinds = (type === 'restrict' && i === 0 ? TEAM_KINDS : COND_KINDS).filter(k => condOpen(k, type, rank, c));
    while (kinds.length) {
      let t = cr.next() * kinds.reduce((a, k) => a + COND_W[k], 0), j = 0;
      for (; j < kinds.length - 1; j++) { t -= COND_W[kinds[j]]; if (t < 0) break; }
      const patch = drawCond(cr, kinds.splice(j, 1)[0], type, rank, c, spec, ctx);
      if (!patch) continue;
      const next = { ...c, ...patch };
      if (feasible(spec, next, ctx)) { c = next; break; }
    }
  }
  return Object.assign(cond, c);
}

/** the name of a restrict writ, from the team condition it carries */
function restrictTitle(c: Conditions): string {
  if (c.families) return `บททดสอบแห่ง${c.families.map(famTh).join('-')}`;
  if (c.family) return `บททดสอบแห่ง${famTh(c.family)}`;
  if (c.roles) return c.roles.includes('Tank') ? 'ศึกแนวป้องกัน' : 'ศึกสายโจมตี';
  if (c.rangeOnly) return c.rangeOnly === 'melee' ? 'ศึกประชิดตัว' : 'ศึกพลยิงไกล';
  if (c.rarityMax !== undefined) return 'ศึกของคนธรรมดา';
  if (c.noHealer) return 'ศึกไร้ผู้รักษา';
  return 'ศึกเสมอภาค';
}

/** one writ's battle (pure: the same stream gives the same quest) */
export function genSpec(r: Rng, ctx: GenCtx, type: MissionType, rank: number, empire: boolean, zoneAt?: StretchDef): { spec: QuestSpec; title: string; lore: string } {
  const F = questFloor(ctx.floor);
  // a mystery writ names its place before anything else is known: its zone is drawn apart from the rank (mysteryWrit)
  const zone = zoneAt ?? pickZone(r, ctx.floor);
  const zf = ZONE_FOES[zone.id] ?? ZONE_FOES.woods;
  const regular = () => encSlots(r.pick([...(zone.enc[6] ?? []), ...(zone.enc[7] ?? []), ...(zone.enc[8] ?? []), ...(zone.enc[9] ?? [])]));
  const cond: Conditions = {};
  const [m0, m1] = MOD_COUNT[rank];
  const mods = pickMods(r, rank, m0 + (m1 > m0 && r.chance(0.5) ? 1 : 0));
  const spec: QuestSpec = { type, zone: zone.id, tier: F, hp: 1, atk: 1, waves: [], mods, cond };
  let title = '', lore = '';
  switch (type) {
    case 'hunt': {
      const target = r.pick(zf.melee);
      const n = 2 + (rank >= 2 ? 1 : 0) + (rank >= 4 ? 1 : 0);
      for (let w = 0; w < n; w++) spec.waves.push([target, target, r.chance(0.5) ? r.pick(zf.ranged) : null, null, w >= 1 ? target : null]);
      spec.target = { enemy: target, n: spec.waves.flat().filter(x => x === target).length };
      spec.ramp = 0.06;
      title = `กวาดล้าง${ENEMIES[target].nameTh}`;
      lore = `ฝูง${ENEMIES[target].nameTh}รุกล้ำเข้าใกล้หมู่บ้านแถบ${zone.zone} ล้มให้ครบ ${spec.target.n} ตัว — พวกมันมาเป็นระลอก ไม่มีเวลาพักแผล`;
      break;
    }
    case 'boss': {
      const big = rank >= 2 && (empire || r.chance(0.5));
      const enc = big ? zone.bigBoss : zone.miniBoss;
      spec.waves.push(encSlots(enc));
      const bid = bossIn(enc)!;
      const t = r.pick(CHAMPION_TITLES);
      spec.champion = { title: t, hp: 0.15, atk: 0.1 };
      title = `ล่าค่าหัว ${ENEMIES[bid].nameTh} "${t}"`;
      lore = `${ENEMIES[bid].nameTh}ตัวนี้แข็งแกร่งกว่าที่เคยพบในหอคอย (HP +15% พลังโจมตี +10%) ทางการตั้งค่าหัวไว้สูง`;
      break;
    }
    case 'escort': {
      const w = r.pick(WARDS);
      spec.waves.push(regular());
      spec.ward = { classId: w.classId, name: w.name, level: Math.max(1, F - 2), rarity: 2, slot: 3, fights: true, hp: 1.6, lure: 45 + 15 * rank };
      title = `คุ้มกัน${w.name}`;
      lore = w.lore;
      break;
    }
    case 'hold': {
      const n = 3 + (rank >= 3 ? 1 : 0);
      for (let w = 0; w < n; w++) spec.waves.push(regular());
      spec.every = 22; spec.holdSec = 22 * (n - 1) + 30; spec.ramp = 0.08;
      title = `ยืนหยัดที่ด่าน${zone.zone}`;
      lore = `ด่านหน้าของเมืองต้องไม่แตก ศัตรูบุกมาทุก ${spec.every} วิ แรงขึ้นทุกระลอก — ยืนให้ครบ ${spec.holdSec} วิ`;
      break;
    }
    case 'restrict': {
      spec.waves.push(regular());
      lore = 'สมาคมนักรบต้องการพิสูจน์ว่าฝีมือสำคัญกว่าโชค — จัดทีมตามเงื่อนไขเท่านั้น';
      break;
    }
    case 'twin': {
      if (zone.id === 'crypt') spec.waves.push(encSlots(zone.miniBoss));
      else { const b = bossIn(zone.miniBoss)!; spec.waves.push([b, b, null, null, null]); }
      spec.twin = true;
      spec.champion = { title: 'แฝด', hp: zone.id === 'crypt' ? 0 : -0.45, atk: zone.id === 'crypt' ? 0 : -0.15 };
      const names = [...new Set(spec.waves[0].filter((x): x is string => !!x).map(x => ENEMIES[x].nameTh))];
      title = `แฝดอสูร: ${names.join(' & ')}`;
      lore = 'สองร่างหนึ่งวิญญาณ ล้มตัวหนึ่งก่อน อีกตัวจะคลั่งและฟื้นตัว — ไล่ให้ใกล้ตายพร้อมกันแล้วปิดทีเดียว';
      break;
    }
    case 'duel': {
      const b = bossIn(zone.miniBoss)!;
      spec.waves.push([b, null, null, null, null]);
      spec.champion = { title: 'แชมเปี้ยน', hp: -0.55, atk: -0.35 };
      title = `ดวลกับแชมเปี้ยน ${ENEMIES[b].nameTh}`;
      lore = 'ลานประลองของเมืองท้าดวลตัวต่อตัว — ส่งอัศวินที่ดีที่สุดเพียงคนเดียว';
      break;
    }
    case 'ritual': {
      const rit = r.pick(zf.ritualist);
      spec.waves.push([r.pick(zf.melee), r.pick(zf.melee), r.pick(zf.ranged), rit, null]);
      spec.ritual = { slot: 3, sec: Math.max(22, 40 - 3 * rank) };
      title = `หยุดพิธีของ${ENEMIES[rit].nameTh}`;
      lore = `${ENEMIES[rit].nameTh}กำลังประกอบพิธีปลุกพลังมืด ล้มมันภายใน ${spec.ritual.sec} วิ แล้วสมุนจะแตกหนี — ช้ากว่านั้น ศัตรูทั้งหมดคลั่ง`;
      break;
    }
    case 'cart': {
      const n = 3;
      for (let w = 0; w < n; w++) spec.waves.push(regular());
      spec.every = 20; spec.holdSec = 20 * (n - 1) + 25; spec.ramp = 0.06;
      spec.ward = { classId: CART.classId, name: CART.name, level: Math.max(1, F), rarity: 1, slot: 3, fights: false, hp: 3, lure: 80 + 15 * rank };
      title = 'ปกป้องเกวียนเสบียง';
      lore = CART.lore;
      break;
    }
    case 'guard': {
      const job = r.pick(ESCORT_JOBS);
      const boss = rank >= 4 ? encSlots(zone.miniBoss).filter((x): x is string => !!x && !!ENEMIES[x]?.boss) : undefined;
      const plan = escortPlan(r, { melee: zf.melee, ranged: zf.ranged }, rank, job.mode, job.raid, boss);
      spec.field = { mode: job.mode, cargo: job.cargo, backdrop: job.backdrop, name: job.name, hp: job.hp, level: F, plan };
      // the card's foe list: each wave's foes
      spec.waves = plan.map(w => w.groups.flatMap(g => g.ids));
      spec.ramp = 0.05;
      title = job.title;
      lore = job.lore;
      break;
    }
  }
  Object.assign(cond, genConds(r, ctx, spec, rank));
  if (type === 'restrict') title = restrictTitle(cond);
  // modifiers are paid for out of the foes' strength; conditions are not (they only make the quest harder)
  const cost = mods.reduce((a, m) => a * (1 + MODS[m].cost), 1);
  // deeper floors give the party more tools than the foes gain (skills, gear, Fate): a mild floor tilt keeps a rank's odds level
  const tilt = Math.pow(questFloor(ctx.floor) / 20, FLOOR_TILT);
  const m = (type === 'guard' ? GUARD_RANK_MUL : RANK_MUL)[rank] * TYPE_MUL[type] * tilt / cost;
  spec.hp = Math.round(m * 1000) / 1000;
  spec.atk = Math.round(m * 1000) / 1000;
  return { spec, title, lore };
}

// ------------------------------------------------------------------ rewards
const round5 = (x: number) => Math.max(5, Math.round(x / 5) * 5);
/** one normal tower battle's gold on floor F (core/meta.ts battleLoot) */
const goldF = (F: number) => 25 + 8 * F;
/** reward table per tier and rank: gold in tower-battles of the floor, then fixed amounts and item qualities */
export const REWARD_TABLE: Record<WritTier, Partial<Record<Rank, { gold: number; ore: number; exp: number; crystals: number; fate: number; core: number; stone: number; items: [Quality, Quality][] }>>> = {
  // items: [quality, chance-of-one-step-better as quality index (same = none)] per item
  city: {
    D: { gold: 1, ore: 3, exp: 0, crystals: 0, fate: 0, core: 0, stone: 0, items: [[1, 2]] },
    C: { gold: 1.5, ore: 4, exp: 1, crystals: 0, fate: 0, core: 0, stone: 0, items: [[2, 2]] },
    B: { gold: 2, ore: 5, exp: 1, crystals: 0, fate: 0.3, core: 0, stone: 0, items: [[2, 3]] },
    A: { gold: 2.5, ore: 6, exp: 1, crystals: 1, fate: 0.5, core: 0, stone: 0, items: [[3, 3]] },
    S: { gold: 3, ore: 8, exp: 2, crystals: 1, fate: 1, core: 0, stone: 0, items: [[3, 4]] },
  },
  empire: {
    A: { gold: 4, ore: 10, exp: 2, crystals: 2, fate: 1, core: 0.3, stone: 0.08, items: [[4, 4]] },
    S: { gold: 5, ore: 12, exp: 3, crystals: 3, fate: 1, core: 1, stone: 0.15, items: [[4, 4], [3, 3]] },
    SS: { gold: 6, ore: 15, exp: 3, crystals: 4, fate: 2, core: 1, stone: 0.3, items: [[4, 5], [4, 4]] },
  },
};
/** chance an item's quality steps up to the second value of its pair */
const ITEM_UP = 0.25;

export function rollReward(r: Rng, tier: WritTier, rank: Rank, floor: number, writId: string): WritReward {
  const t = REWARD_TABLE[tier][rank] ?? REWARD_TABLE.city.D!;
  const F = questFloor(floor);
  const frac = (x: number) => Math.floor(x) + (r.chance(x - Math.floor(x)) ? 1 : 0);
  const rw: WritReward = {
    gold: round5(goldF(F) * t.gold), ore: t.ore, crystals: t.crystals, expCrystals: t.exp,
    fateStones: frac(t.fate), bossCore: frac(t.core), items: [], stones: [],
  };
  t.items.forEach(([q, up], i) => {
    const qq = (up > q && r.chance(ITEM_UP) ? up : q) as Quality;
    rw.items.push(rollItem(r, `qi-${writId}-${i}`, F, 'boss', undefined, qq));
  });
  if (t.stone && r.chance(t.stone)) rw.stones.push(seededFamily('', r));
  // drawn last so the rest of the reward stream stays as it was
  const rs = tier === 'empire' ? RARITY_STONE_CHANCE[rank] ?? 0 : 0;
  if (rs && r.chance(rs)) rw.rarityStones = 1;
  refineReward(rw, tier, rank, r);
  return rw;
}

/**
 * Refine ores / charm of a writ (REFINE.sources.quest, B rank and up). They roll on a stream derived from the
 * writ stream's current state without advancing it, so everything else on the board stays exactly as it was.
 */
function refineReward(rw: WritReward, tier: WritTier, rank: Rank, from: Rng) {
  const t = REFINE.sources.quest[tier]?.[rank];
  if (!t) return;
  const r = new Rng(seedState(`${from.state.join(',')}|refine`));
  const frac = (x = 0) => Math.floor(x) + (r.chance(x - Math.floor(x)) ? 1 : 0);
  const rare = frac(t.rare), star = frac(t.star), charm = frac(t.charm);
  if (rare) rw.oreRare = rare;
  if (star) rw.oreStar = star;
  if (charm) rw.smithCharm = charm;
}

/** empire writs that may pay a rarity-guarantee stone (see WritReward.rarityStones) */
export const RARITY_STONE_CHANCE: Partial<Record<Rank, number>> = { S: 0.1, SS: 0.25 };
/** the หินระดับ an empire writ pays, by its rank: S -> ตำนาน (4), SS -> เทพนิยาย (5). The Divine stone and the
 *  top rarity never come from quests. */
export const RSTONE_OF_RANK: Partial<Record<string, number>> = { S: 4, SS: 5 };
/** the rarity of the หินระดับ a writ of this rank pays */
export const rarityStoneOfRank = (rank: string) => RSTONE_OF_RANK[rank] ?? 4;
export function resolveRarityStones(p: Profile, n: number, rank: string): string {
  const r = rarityStoneOfRank(rank);
  addRarityStones(p, r, n);
  return `หินระดับ${RARITY_TH[r]} ×${n}`;
}

/** a reward as plain lines (owner's sealed card, toasts). `rank` names the rarity stone the writ pays */
export function rewardLines(rw: WritReward, rank?: string): string[] {
  const out: string[] = [];
  if (rw.gold) out.push(`${rw.gold} Gold`);
  if (rw.ore) out.push(`แร่ ${rw.ore}`);
  if (rw.expCrystals) out.push(`EXP Crystal ${rw.expCrystals}`);
  if (rw.crystals) out.push(`Soul Crystal ${rw.crystals}`);
  if (rw.fateStones) out.push(`Fate Stone ${rw.fateStones}`);
  if (rw.bossCore) out.push(`แก่นจ้าวหนาม ${rw.bossCore}`);
  for (const f of rw.stones) out.push(stoneName(f));
  if (rw.rarityStones) out.push(`หินระดับ${RARITY_TH[rarityStoneOfRank(rank ?? 'S')]} ×${rw.rarityStones}`);
  if (rw.oreRare) out.push(`${REFINE_ORE_TH.oreRare} ${rw.oreRare}`);
  if (rw.oreStar) out.push(`${REFINE_ORE_TH.oreStar} ${rw.oreStar}`);
  if (rw.smithCharm) out.push(`${REFINE_ORE_TH.smithCharm} ${rw.smithCharm}`);
  for (const it of rw.items) out.push(it.name);
  if (rw.bonus) out.push(`โบนัส${ESCORT_GRADE_TH[rw.bonus.grade]}: ${rw.bonus.gold} Gold, แร่ ${rw.bonus.ore}`);
  return out;
}

// ------------------------------------------------------------------ writs
const CITY_TYPES: MissionType[] = ['hunt', 'boss', 'escort', 'hold', 'restrict', 'twin', 'duel', 'ritual', 'cart'];
const EMPIRE_TYPES: MissionType[] = ['boss', 'twin', 'hold', 'ritual', 'escort', 'hunt', 'cart'];
/**
 * How often an iso escort (type 'guard', แบบลาน) takes a writ's place: one of the five board places, an empire writ,
 * a tower drop. Drawn on a stream derived from the writ's own key (never the board's / the writ's stream), so the
 * other writs stay exactly as they were; the escort keeps the place's id, rank, tier, times and source.
 */
export const FIELD_WRIT = { board: 0.6, empire: 0.25, drop: 0.2 };
function asEscort(ctx: GenCtx, w: Writ, key: string, chance: number): Writ {
  const r = new Rng(seedState(`${key}|field`));
  if (!r.chance(chance)) return w;
  return makeWrit(ctx, r, w.tier, w.rank, w.id, w.issuedAt, w.expiresAt, w.source, 'guard');
}

/** the highest city rank open at this floor */
export const cityTop = (floor: number) => Math.min(4, RANK_FLOOR.filter(f => floor >= f).length - 1);

export function makeWrit(ctx: GenCtx, r: Rng, tier: WritTier, rank: Rank, id: string, issuedAt: number, expiresAt: number, source: string, type?: MissionType, zoneAt?: StretchDef): Writ {
  const ri = rankIx(rank);
  const mt = type ?? r.pick(tier === 'empire' ? EMPIRE_TYPES : CITY_TYPES);
  const g = genSpec(r, ctx, mt, ri, tier === 'empire', zoneAt);
  return {
    id, tier, rank, type: mt, title: g.title, lore: g.lore, spec: g.spec,
    reward: rollReward(r, tier, rank, ctx.floor, id),
    owner: ctx.seed, issuedAt, expiresAt, attemptsLeft: tier === 'empire' ? EMPIRE_ATTEMPTS : CITY_ATTEMPTS,
    status: 'open', source, points: WRIT_POINTS[tier][rank] ?? 1,
  };
}

/** the city board of one slot: a pure function of (account, slot, highest floor, families) */
export function cityBoard(ctx: GenCtx, slot: string, issuedAt: number, expiresAt: number): Writ[] {
  const r = new Rng(seedState(`${ctx.seed}|board|${slot}`));
  const top = cityTop(ctx.floor);
  // a spread around the player's level: two at the top rank, the rest one and two below (never below D)
  const ranks = [top, top, Math.max(0, top - 1), Math.max(0, top - 1), Math.max(0, top - 2)];
  const types = [...CITY_TYPES];
  const out = ranks.map((ri, i) => {
    // no two writs of the same type on one board
    const t = types.splice(Math.floor(r.next() * types.length), 1)[0];
    return makeWrit(ctx, r, 'city', RANKS[ri], `c-${slot}-${i}`, issuedAt, expiresAt, `board:${slot}`, t);
  });
  // an escort on the iso field may take one of the places (its own stream: the board above is untouched)
  const f = new Rng(seedState(`${ctx.seed}|board|${slot}|field`));
  if (f.chance(FIELD_WRIT.board)) {
    const i = f.int(0, out.length - 1);
    out[i] = asEscort(ctx, out[i], `${ctx.seed}|board|${slot}|${i}`, 1);
  }
  return out;
}

/** an empire writ from a source (rank A..SS weighted by the floor); id and stream from the source key */
export function empireWrit(ctx: GenCtx, key: string, now: number): Writ {
  const r = new Rng(seedState(`${ctx.seed}|empire|${key}`));
  const x = r.next();
  const rank: Rank = ctx.floor >= 35 && x < 0.2 ? 'SS' : ctx.floor >= 20 && x < 0.55 ? 'S' : 'A';
  const hours = EMPIRE_HOURS[rank] ?? 48;
  return asEscort(ctx, makeWrit(ctx, r, 'empire', rank, `e-${key}`, now, now + hours * 36e5, key), `${ctx.seed}|empire|${key}`, FIELD_WRIT.empire);
}

// ------------------------------------------------------------------ refresh (board, expiry, personal periods)
/** bring the quest state up to `now`: today's board, expired writs, the daily / weekly periods */
export function refreshQuests(p: Profile, now: number) {
  const q = questSave(p);
  const slot = boardSlot(now);
  if (!q.board || q.board.slot !== slot) {
    const ctx = genCtx(p);
    q.board = { slot, floor: ctx.floor, writs: cityBoard(ctx, slot, slotAt(now).start, slotEnd(now)) };
  }
  // a board writ already accepted stays taken
  for (const w of q.board.writs) if (q.held.some(h => h.id === w.id)) w.status = 'accepted';
  for (const w of q.held) {
    if ((w.status === 'accepted' || w.status === 'open') && now >= w.expiresAt && q.battle?.writ !== w.id) w.status = 'expired';
  }
  // drop finished writs after a while (claimed / failed / expired linger one day for the log on the card)
  q.held = q.held.filter(w => !((w.status === 'claimed' || w.status === 'failed' || w.status === 'expired') && now >= w.expiresAt + 864e5));
  const day = questDay(now);
  if (q.accepts.day !== day) q.accepts = { day, n: 0 };
  const tally = p.stats.tally ?? {};
  const snap = () => Object.fromEntries(TALLY_KEYS.map(k => [k, tally[k] ?? 0])) as Partial<Record<TallyKey, number>>;
  if (!q.daily || q.daily.day !== day) q.daily = { day, ids: dailyIds(p.seed, day), base: snap(), claimed: [] };
  const week = questWeek(now);
  if (!q.weekly || q.weekly.week !== week) q.weekly = { week, base: snap(), claimed: [], chest: [], pts: 0 };
}

// ------------------------------------------------------------------ personal (daily / weekly)
export const TALLY_KEYS: TallyKey[] = ['win', 'elite', 'boss', 'enhance', 'summon', 'salvage', 'fuse', 'train', 'event', 'quest', 'questHard'];
const G = (F: number, m: number) => round5(goldF(F) * m);
export const DAILY: TaskDef[] = [
  { id: 'd_win', key: 'win', n: 5, name: 'ชนะการต่อสู้ในหอคอย 5 ครั้ง', reward: F => ({ gold: G(F, 0.8), ore: 2 }) },
  { id: 'd_elite', key: 'elite', n: 2, name: 'ชนะศัตรูชั้นยอดหรือบอส 2 ครั้ง', reward: F => ({ gold: G(F, 0.6), expCrystals: 1 }) },
  { id: 'd_enhance', key: 'enhance', n: 1, name: 'ตีบวกอุปกรณ์ 1 ครั้ง', reward: () => ({ ore: 4 }) },
  { id: 'd_summon', key: 'summon', n: 1, name: 'อัญเชิญอัศวิน 1 ครั้ง', reward: F => ({ gold: G(F, 0.5) }) },
  { id: 'd_train', key: 'train', n: 1, name: 'ประลองหรือทดสอบที่ลานฝึก 1 ครั้ง', reward: () => ({ expCrystals: 1 }) },
  { id: 'd_salvage', key: 'salvage', n: 3, name: 'ย่อยสลายไอเทม 3 ชิ้น', reward: () => ({ ore: 3 }) },
  { id: 'd_quest', key: 'quest', n: 1, name: 'ทำภารกิจเมืองสำเร็จ 1 ครั้ง', reward: F => ({ gold: G(F, 0.6), ore: 2 }) },
  { id: 'd_event', key: 'event', n: 1, name: 'ผ่านเหตุการณ์ในหอคอย 1 ครั้ง', reward: F => ({ gold: G(F, 0.5) }) },
];
export const WEEKLY: TaskDef[] = [
  { id: 'w_win', key: 'win', n: 30, name: 'ชนะการต่อสู้ในหอคอย 30 ครั้ง', reward: F => ({ gold: G(F, 3), ore: 8 }) },
  { id: 'w_boss', key: 'boss', n: 3, name: 'ล้มบอสในหอคอย 3 ตัว', reward: F => ({ gold: G(F, 2), expCrystals: 2 }) },
  { id: 'w_quest', key: 'quest', n: 6, name: 'ทำภารกิจเมืองหรือจักรวรรดิสำเร็จ 6 ครั้ง', reward: () => ({ ore: 8, crystals: 1 }) },
];
export const DAILY_COUNT = 4;
/** weekly chest track: points from claimed tasks (daily 1, weekly 3) */
export const DAILY_PTS = 1, WEEKLY_PTS = 3;
export const CHESTS: { pts: number; name: string; reward: (F: number) => Partial<Resources>; item?: Quality }[] = [
  { pts: 8, name: 'หีบเหล็ก', reward: F => ({ gold: G(F, 2), ore: 6 }) },
  { pts: 18, name: 'หีบเงิน', reward: () => ({ expCrystals: 2, fateStones: 1 }) },
  { pts: 30, name: 'หีบทองจักรวรรดิ', reward: () => ({ crystals: 2 }), item: 3 },
];

/** today's daily tasks: DAILY_COUNT of DAILY, fixed by the account and the day */
export function dailyIds(seed: string, day: string): string[] {
  const r = new Rng(seedState(`${seed}|daily|${day}`));
  const pool = DAILY.map(d => d.id);
  const out: string[] = [];
  while (out.length < DAILY_COUNT) out.push(pool.splice(Math.floor(r.next() * pool.length), 1)[0]);
  return out;
}

export interface TaskView { def: TaskDef; have: number; done: boolean; claimed: boolean; period: 'daily' | 'weekly' }
export function taskViews(p: Profile): { daily: TaskView[]; weekly: TaskView[] } {
  const q = questSave(p);
  const tally = p.stats.tally ?? {};
  const prog = (d: TaskDef, base: Partial<Record<TallyKey, number>>) => Math.max(0, (tally[d.key] ?? 0) - (base[d.key] ?? 0));
  const daily = (q.daily?.ids ?? []).map(id => DAILY.find(d => d.id === id)).filter((d): d is TaskDef => !!d).map(def => {
    const have = Math.min(def.n, prog(def, q.daily!.base));
    return { def, have, done: have >= def.n, claimed: q.daily!.claimed.includes(def.id), period: 'daily' as const };
  });
  const weekly = WEEKLY.map(def => {
    const have = q.weekly ? Math.min(def.n, prog(def, q.weekly.base)) : 0;
    return { def, have, done: have >= def.n, claimed: !!q.weekly?.claimed.includes(def.id), period: 'weekly' as const };
  });
  return { daily, weekly };
}

function grant(p: Profile, g: Partial<Resources>) {
  for (const [k, v] of Object.entries(g)) (p.res as unknown as Record<string, number>)[k] = ((p.res as unknown as Record<string, number>)[k] ?? 0) + (v ?? 0);
}
export const resLine = (g: Partial<Resources>) => Object.entries(g).filter(([, v]) => v).map(([k, v]) => `${RES_TH[k as keyof Resources] ?? k} ${v}`).join(', ');
const RES_TH: Partial<Record<keyof Resources, string>> = { ...REFINE_ORE_TH, gold: 'Gold', ore: 'แร่', expCrystals: 'EXP Crystal', crystals: 'Soul Crystal', fateStones: 'Fate Stone', bossCore: 'แก่นจ้าวหนาม', shards: 'หินวิญญาณ' };

export function claimTask(p: Profile, id: string): Result {
  const v = taskViews(p);
  const t = [...v.daily, ...v.weekly].find(x => x.def.id === id);
  if (!t) return fail('ไม่พบภารกิจนี้');
  if (t.claimed) return fail('รับรางวัลไปแล้ว');
  if (!t.done) return fail(`ยังไม่ครบ (${t.have}/${t.def.n})`);
  const q = questSave(p);
  const g = t.def.reward(questFloor(p.stats.highestFloor));
  grant(p, g);
  if (t.period === 'daily') q.daily!.claimed.push(id); else q.weekly!.claimed.push(id);
  if (q.weekly) q.weekly.pts += t.period === 'daily' ? DAILY_PTS : WEEKLY_PTS;
  return { ok: true, msg: `ได้รับ ${resLine(g)}` };
}

export function claimChest(p: Profile, i: number): Result {
  const q = questSave(p);
  const c = CHESTS[i];
  if (!c || !q.weekly) return fail('ไม่พบหีบ');
  if (q.weekly.chest.includes(i)) return fail('เปิดหีบนี้ไปแล้ว');
  if (q.weekly.pts < c.pts) return fail(`ต้องมีแต้ม ${c.pts} (ตอนนี้ ${q.weekly.pts})`);
  const F = questFloor(p.stats.highestFloor);
  const g = c.reward(F);
  grant(p, g);
  q.weekly.chest.push(i);
  let msg = resLine(g);
  if (c.item !== undefined) {
    const r = new Rng(seedState(`${p.seed}|chest|${q.weekly.week}|${i}`));
    const it = rollItem(r, `qi-chest-${q.weekly.week}-${i}`, F, 'boss', undefined, c.item);
    p.items.push(it);
    msg += `, ${it.name}`;
  }
  return { ok: true, msg: `${c.name}: ${msg}` };
}

// ------------------------------------------------------------------ city: accept
export function acceptBlock(p: Profile, id: string, now: number): string | undefined {
  const q = questSave(p);
  const w = q.board?.writs.find(x => x.id === id);
  if (!w) return 'ไม่พบใบภารกิจนี้บนกระดาน';
  if (w.status !== 'open' || q.held.some(h => h.id === id)) return 'รับไปแล้ว';
  if (now >= w.expiresAt) return 'ใบภารกิจหมดเวลาแล้ว';
  if (q.accepts.day === questDay(now) && q.accepts.n >= CITY_ACCEPTS) return `รับภารกิจเมืองได้วันละ ${CITY_ACCEPTS} ใบ (รีเซ็ต 06:00)`;
  return undefined;
}
export function acceptWrit(p: Profile, id: string, now: number): Result {
  refreshQuests(p, now);
  const why = acceptBlock(p, id, now);
  if (why) return fail(why);
  const q = questSave(p);
  const w = q.board!.writs.find(x => x.id === id)!;
  w.status = 'accepted';
  const held: Writ = JSON.parse(JSON.stringify(w));
  held.expiresAt = slotEnd(now) + (CITY_HOLD_SLOTS - 1) * 12 * 36e5;
  q.held.push(held);
  q.accepts.n++;
  return { ok: true, msg: `รับ "${w.title}" แล้ว — ใบภารกิจอยู่ในแฟ้มของคุณ` };
}

/** give a writ up: it counts as failed (no reward, success rate drops) */
export function abandonWrit(p: Profile, id: string): Result {
  const q = questSave(p);
  const w = q.held.find(x => x.id === id);
  if (!w || (w.status !== 'accepted' && w.status !== 'open')) return fail('สละไม่ได้');
  if (q.battle?.writ === id) return fail('กำลังต่อสู้อยู่');
  w.status = 'failed';
  q.merc.fail++;
  return { ok: true, msg: 'สละใบภารกิจแล้ว' };
}

// ------------------------------------------------------------------ empire: sources
/** add an empire writ to the save (no duplicates of the same id) */
export function grantWrit(p: Profile, w: Writ): Writ | undefined {
  const q = questSave(p);
  if (q.held.some(h => h.id === w.id)) return undefined;
  w.status = 'accepted';
  q.held.push(w);
  return w;
}
/** a big boss fell (tower.ts finishBattle): its first clear (per boss) always, later kills EMPIRE_BOSS_CHANCE */
export function empireFromBoss(p: Profile, bossId: string, runSeed: string, floor: number, now: number): Writ | undefined {
  const q = questSave(p);
  const ctx = genCtx(p);
  if (!q.empireBoss[bossId]) {
    q.empireBoss[bossId] = true;
    return grantWrit(p, empireWrit(ctx, `boss:${bossId}`, now));
  }
  const r = new Rng(seedState(`${runSeed}|empire|f${floor}`));
  if (!r.chance(EMPIRE_BOSS_CHANCE)) return undefined;
  return grantWrit(p, empireWrit(ctx, `boss:${bossId}@${runSeed}`, now));
}
/** the tower event 'imperial_courier' (events.ts) */
export function empireFromEvent(p: Profile, runSeed: string, floor: number, now: number): Writ | undefined {
  const q = questSave(p), day = Math.floor((now + 7 * 3_600_000) / 86_400_000);
  if (q.courierDay === day) return undefined; // one courier writ a day: the event cannot be farmed by hunting for it
  const w = grantWrit(p, empireWrit(genCtx(p), `event:courier@${runSeed}-${floor}`, now));
  if (w) q.courierDay = day;
  return w;
}

// ------------------------------------------------------------------ tower drops (absolute rank)
/**
 * Writs found in the tower: every player finds different ones. The rank is rolled from DROP_RANK_ODDS,
 * independent of the finder's progress (a fresh player can hold an SS they cannot clear: they will hire
 * someone later), and the quest is ABSOLUTE: generated as if the holder stood on DROP_FLOOR[rank]
 * (an SS is a floor-45 fight with three modifiers whoever holds it). D-B drops are city writs, A-S are
 * empire writs half the time, SS always. Drops last DROP_DAYS and the file holds at most HELD_CAP live writs.
 * The roll uses its own stream derived from the run seed and floor (the run's loot stream is untouched).
 */
export const DROP_RANK_ODDS: Record<Rank, number> = { D: 40, C: 28, B: 17, A: 9, S: 4.5, SS: 1.5 };
export const DROP_FLOOR: Record<Rank, number> = { D: 6, C: 12, B: 20, A: 28, S: 36, SS: 45 };
export const DROP_CHANCE = { battle: 0.03, elite: 0.08, boss: 0.15, event: 0.05 };
export const DROP_DAYS = 7;
export const HELD_CAP = 10;
/** writs that still count against the cap (not finished, not expired) */
export const liveWrits = (q: QuestSave) => q.held.filter(w => w.status === 'accepted' || w.status === 'open' || w.status === 'done');

export function dropRank(x: number): Rank {
  const tot = RANKS.reduce((a, r) => a + DROP_RANK_ODDS[r], 0);
  let t = x * tot;
  for (const r of RANKS) { t -= DROP_RANK_ODDS[r]; if (t < 0) return r; }
  return 'D';
}
/** the writ a drop would be (pure: account, run seed, floor, node) */
export function droppedWrit(p: Profile, runSeed: string, floor: number, node: string, now: number): Writ {
  const key = `drop:${runSeed}-f${floor}-${node}`;
  const r = new Rng(seedState(`${p.seed}|${key}`));
  const rank = dropRank(r.next());
  const ri = rankIx(rank);
  const tier: WritTier = ri >= 5 || (ri >= 3 && r.chance(0.5)) ? 'empire' : 'city';
  const ctx = { ...genCtx(p), floor: DROP_FLOOR[rank] };
  return asEscort(ctx, makeWrit(ctx, r, tier, rank, `d-${runSeed}-f${floor}-${node}`, now, now + DROP_DAYS * 864e5, key), `${p.seed}|${key}`, FIELD_WRIT.drop);
}
/** a won tower node may drop a writ (tower.ts finishBattle / eventChoose); undefined = none or the file is full */
/** `lootShare` < 1 cuts the chance of a repeat-farmed fight (game/farm.ts); the same single roll is compared */
export function towerDrop(p: Profile, runSeed: string, floor: number, node: keyof typeof DROP_CHANCE, now: number, lootShare = 1): Writ | undefined {
  const r = new Rng(seedState(`${runSeed}|writdrop|f${floor}|${node}`));
  if (!r.chance(DROP_CHANCE[node] * lootShare)) return undefined;
  if (liveWrits(questSave(p)).length >= HELD_CAP) return undefined;
  // MYSTERY.share of the drops are mystery writs: decided on a stream of its own, so the drop roll above and the
  // ordinary drop (droppedWrit) are exactly what they were
  return grantWrit(p, isMysteryDrop(runSeed, floor, node) ? mysteryWrit(p, runSeed, floor, node, now) : droppedWrit(p, runSeed, floor, node, now));
}

// ------------------------------------------------------------------ ใบภารกิจปริศนา (mystery writs)
/**
 * A writ whose contents are unknown until its fight starts. Only the place, the party size, the time left and the
 * attempts left are shown before that. The true writ is an ordinary one: its rank comes from MYSTERY.rankOdds, the same
 * for every account (it never reads the finder's strength); the fight is ABSOLUTE like any tower drop (DROP_FLOOR of
 * that rank); the zone is drawn on a stream of its own, uniform over the zones, so the place says nothing about the
 * rank; the mission kind is drawn from one list for every rank (MYSTERY.types) and the writ carries no conditions
 * (GenCtx.bare), so the kind and the party size say nothing either. Its reward is the true rank's reward × MYSTERY.rewardMul on Gold and materials; the summon currency
 * (Soul Crystal), items and stones are what that rank's writ gives, never multiplied.
 * The game's ranks run D..SS; mystery writs never roll D (the table starts at C, as specified).
 */
export const MYSTERY = {
  /** share of tower writ drops that are mystery writs */
  share: 0.15,
  /** the true rank, in percent (the same for every account) */
  rankOdds: { C: 35, B: 25, A: 20, S: 13, SS: 7 } as Partial<Record<Rank, number>>,
  rewardMul: 1.25,
  attempts: 2,
  /** one list for every rank (no duel / restrict: those exist only on city writs and would tell C/B from the rest) */
  types: ['boss', 'twin', 'hold', 'ritual', 'escort', 'hunt', 'cart'] as MissionType[],
  title: 'ใบภารกิจปริศนา',
  lore: 'ไม่มีใครรู้ว่าข้างในคืออะไร — อาจเป็นงานธรรมดา หรือระดับ SS',
} as const;
export function mysteryRank(x: number): Rank {
  const ranks = RANKS.filter(r => MYSTERY.rankOdds[r]);
  const tot = ranks.reduce((a, r) => a + (MYSTERY.rankOdds[r] ?? 0), 0);
  let t = x * tot;
  for (const r of ranks) { t -= MYSTERY.rankOdds[r] ?? 0; if (t < 0) return r; }
  return ranks[ranks.length - 1];
}
/** is the drop of (run, floor, node) a mystery writ: its own stream, never the drop roll's */
export const isMysteryDrop = (runSeed: string, floor: number, node: string) =>
  new Rng(seedState(`${runSeed}|writdrop|f${floor}|${node}|mystery`)).chance(MYSTERY.share);
/** the mystery writ a drop would be (pure: account, run seed, floor, node) */
export function mysteryWrit(p: Profile, runSeed: string, floor: number, node: string, now: number): Writ {
  const key = `mystery:${runSeed}-f${floor}-${node}`;
  const r = new Rng(seedState(`${p.seed}|${key}`));
  const rank = mysteryRank(r.next());
  const ri = rankIx(rank);
  const tier: WritTier = ri >= 3 ? 'empire' : 'city';
  const ctx = { ...genCtx(p), floor: DROP_FLOOR[rank], bare: true };
  const zones = STRETCHES.filter(z => ZONE_FOES[z.id]);
  const zr = new Rng(seedState(`${p.seed}|${key}|zone`));
  const zone = zones[zr.int(0, zones.length - 1)];
  const type = MYSTERY.types[zr.int(0, MYSTERY.types.length - 1)];
  const w = makeWrit(ctx, r, tier, rank, `m-${runSeed}-f${floor}-${node}`, now, now + DROP_DAYS * 864e5, `drop:${key}`, type, zone);
  w.reward = mysteryReward(w.reward);
  w.attemptsLeft = MYSTERY.attempts;
  w.mystery = {};
  return w;
}
/** the true rank's reward × MYSTERY.rewardMul on Gold and materials; Soul Crystal, items and stones as they were */
export function mysteryReward(rw: WritReward): WritReward {
  const m = (n: number | undefined) => Math.round((n ?? 0) * MYSTERY.rewardMul);
  const out: WritReward = { ...rw, gold: round5(rw.gold * MYSTERY.rewardMul), ore: m(rw.ore), expCrystals: m(rw.expCrystals), fateStones: m(rw.fateStones), bossCore: m(rw.bossCore) };
  if (rw.oreRare) out.oreRare = m(rw.oreRare);
  if (rw.oreStar) out.oreStar = m(rw.oreStar);
  if (rw.smithCharm) out.smithCharm = m(rw.smithCharm);
  return out;
}
/** a mystery writ whose fight has not started yet: nothing but the place, party size, times and attempts may be shown */
export const mysteryHidden = (w: Pick<Writ, 'mystery'>) => !!w.mystery && !w.mystery.seen;
/** a mystery writ whose reward must stay hidden (not yet won) */
export const mysterySealed = (w: Pick<Writ, 'mystery' | 'status'>) => !!w.mystery && w.status !== 'done' && w.status !== 'claimed';
const blankReward = (): WritReward => ({ gold: 0, ore: 0, crystals: 0, expCrystals: 0, fateStones: 0, bossCore: 0, items: [], stones: [] });
/** the place a writ names (the zone of its fight) */
export const writPlace = (w: Pick<Writ, 'spec'>) => STRETCHES.find(z => z.id === w.spec.zone)?.zone ?? '';
/**
 * The parts of a writ that may be shown while its contents are hidden. Everything else is replaced: the rank by '?',
 * the title and lore by the mystery's own, the fight by a stub holding only the mission kind, the zone, the ward's
 * place in the line (it takes a slot: the party size) and nothing that grows with the rank.
 */
function mysteryStub<T extends PublicWrit>(w: T): T {
  const s = w.spec;
  const ward = s.ward ? { classId: s.ward.classId, name: s.ward.name, slot: s.ward.slot, fights: s.ward.fights, level: 0, rarity: 0, hp: 0, lure: 0 } : undefined;
  return {
    ...w, rank: '?' as Rank, tier: 'empire', title: MYSTERY.title, lore: MYSTERY.lore, points: 0,
    spec: { type: s.type, zone: s.zone, tier: 0, hp: 0, atk: 0, waves: [], mods: [], cond: {}, ...(ward ? { ward } : {}) },
  };
}
/** hide what a mystery writ may not show yet (a no-op on any other writ); the reward is handled by writView */
export function mysteryMask<T extends PublicWrit>(w: T): T {
  return w.mystery && mysteryHidden(w) ? mysteryStub(w) : w;
}
/**
 * The writ as the client may hold it (server/src/view.ts sends this for every held writ; the offline UI shows the same):
 * a mystery writ before its fight is a stub, after it the real writ with its reward blanked until it is won. Any other
 * writ is returned as it is (the same object).
 */
export function writView(w: Writ): Writ {
  if (!w.mystery) return w;
  const hidden = mysteryHidden(w), sealed = mysterySealed(w);
  if (!hidden && !sealed) return w;
  const c = JSON.parse(JSON.stringify(w)) as Writ;
  const out = hidden ? mysteryStub(c) : c;
  if (sealed) { out.reward = blankReward(); out.mystery = { ...out.mystery, sealed: true }; }
  return out;
}
/** the title a writ may be named by in logs, toasts and mail (a hidden mystery writ by the mystery's own) */
export const writTitle = (w: Pick<Writ, 'title' | 'mystery'>) => (mysteryHidden(w) ? MYSTERY.title : w.title);
export const writRank = (w: Pick<Writ, 'rank' | 'mystery'>) => (mysteryHidden(w) ? '?' : w.rank);

// ------------------------------------------------------------------ fighting
export const writOf = (p: Profile, id: string) => questSave(p).held.find(w => w.id === id);

/** the fighter's party for a spec: real gear, Fate, synergies; the ward's slot stays free; fixed level applied */
export function questParty(fighter: Profile, spec: QuestSpec, sheet: (string | null)[]): PartyMember[] {
  const out: PartyMember[] = [];
  sheet.forEach((u, slot) => {
    const k0 = u ? knight(fighter, u) : undefined;
    if (!k0 || !canFight(k0) || spec.ward?.slot === slot) return;
    const k = spec.cond.fixedLevel ? { ...k0, level: spec.cond.fixedLevel } : k0;
    out.push({ knight: k, slot, bonus: bonusFor(fighter, k0), gearFx: gearFxFor(fighter, k0) });
  });
  const ids = out.map(x => x.knight.classId);
  for (const x of out) applySynergies(x.bonus!, ids);
  return out;
}
const sheetKnights = (p: Profile, sheet: (string | null)[], spec?: QuestSpec) =>
  sheet.map((u, slot) => ({ k: u ? knight(p, u) : undefined, slot })).filter(x => x.k && canFight(x.k) && spec?.ward?.slot !== x.slot).map(x => x.k!);

/** why the fighter cannot start this writ with this sheet (undefined = can) */
export function questBlock(owner: Profile, fighter: Profile, writId: string, sheet: (string | null)[], now: number): string | undefined {
  const w = writOf(owner, writId);
  if (!w) return 'ไม่พบใบภารกิจ';
  if (w.status !== 'accepted') return w.status === 'done' ? 'ทำสำเร็จแล้ว — รับรางวัลได้' : 'ใบภารกิจนี้ใช้ไม่ได้แล้ว';
  if (now >= w.expiresAt) return 'ใบภารกิจหมดเวลาแล้ว';
  if (w.attemptsLeft <= 0) return 'ไม่เหลือโอกาสแล้ว';
  if (fighter.run) return 'กำลังปีนหอคอยอยู่ — กลับฐานก่อน';
  if (fighter.train.battle) return 'มีการต่อสู้ในลานฝึกค้างอยู่';
  if (questSave(fighter).battle) return 'มีภารกิจที่กำลังต่อสู้ค้างอยู่';
  const named = sheet.filter(u => !!u);
  if (new Set(named).size !== named.length) return 'อัศวินซ้ำในทีม';
  const team = sheetKnights(fighter, sheet, w.spec);
  if (!team.length) {
    const open = { ...w.spec, cond: { ...w.spec.cond, maxKnights: undefined } };
    const any = fighter.roster.some(k => canFight(k) && !teamBlock(open, [{ classId: k.classId, rarity: k.rarity, level: k.level }]));
    return any ? 'ยังไม่ได้จัดทีม' : 'ไม่มีอัศวินที่พร้อมรบและเข้าเงื่อนไขของภารกิจนี้';
  }
  return teamBlock(w.spec, team.map(k => ({ classId: k.classId, rarity: k.rarity, level: k.level })));
}

/**
 * Start a writ's battle. `owner` holds the writ; `fighter` brings the knights (the same save offline,
 * a contractor's later). The battle is kept on the fighter's save so a reload resumes it.
 */
export function startQuest(owner: Profile, fighter: Profile, writId: string, now: number, sheet = questSave(fighter).team): Result {
  refreshQuests(owner, now);
  const why = questBlock(owner, fighter, writId, sheet, now);
  if (why) return fail(why);
  const w = writOf(owner, writId)!;
  const fq = questSave(fighter);
  const party = questParty(fighter, w.spec, sheet);
  fq.n++;
  const state = createQuestBattle(w.spec, party, `${w.owner}|${w.id}|${fighter.seed}|${fq.n}`);
  w.fighter = fighter.seed;
  // a mystery writ's contents are known from its first fight on (its foes are on the field anyway)
  if (w.mystery) w.mystery.seen = true;
  fq.battle = { writ: w.id, state, a: party.map(m => m.knight.uuid), fighter: fighter.seed };
  return { ok: true };
}

export interface QuestReport {
  writ: PublicWrit;
  tier: WritTier;
  won: boolean;
  why: string;
  time: number;
  rows: { uuid: string; name: string; classId: string; dmg: number; heal: number; kills: number; standing: boolean; injured: boolean; exp: number; levelUp?: number }[];
  attemptsLeft: number;
  points: number;
  rankUp?: string;
  /** the writ is done and its reward waits for the owner to claim */
  claimable: boolean;
  /** an iso escort: the cart's HP left (share) and the grade a win earned */
  cart?: { name: string; left: number; grade?: EscortGrade };
  /** a hired fight (server/src/hire.ts): what the mercenary was paid (only on a server-verified win) and the deposit back */
  hire?: { wage: number; fee: number; net: number; deposit: number; depositLost?: number };
}

/** EXP a won quest gives the fighter's team (shared): half a tower battle at the quest's floor, a bit more by rank */
export const questExp = (w: Pick<Writ, 'spec' | 'rank'>) => Math.round(battleExp(w.spec.tier, 'battle') * (0.4 + 0.1 * rankIx(w.rank)));

/** the fighter's side of a finished quest: injuries (never death), EXP, mercenary record */
export function settleFighter(fighter: Profile, w: Writ, won: boolean): Omit<QuestReport, 'writ' | 'tier' | 'why' | 'attemptsLeft' | 'claimable'> {
  const fq = questSave(fighter);
  const b = fq.battle!;
  const s = b.state;
  const rows: QuestReport['rows'] = [];
  for (const uuid of b.a) {
    const k = knight(fighter, uuid), u = s.units.find(x => x.knightUuid === uuid);
    if (!k || !u) continue;
    const injured = !u.alive && k.life === 'healthy';
    if (injured) k.life = 'injured';
    rows.push({ uuid, name: k.name, classId: k.classId, dmg: u.tally.dmg, heal: u.tally.heal, kills: u.tally.kills, standing: u.alive, injured, exp: 0 });
  }
  let rankUp: string | undefined;
  let points = 0;
  if (won) {
    const each = rows.length ? Math.floor(questExp(w) / rows.length) : 0;
    for (const r of rows) {
      const k = knight(fighter, r.uuid)!;
      r.exp = each;
      if (grantExp(k, each)) r.levelUp = k.level;
    }
    const before = mercRank(fq.merc.points).rank.n;
    points = w.points;
    fq.merc.points += points;
    fq.merc.ok++;
    fq.merc.byRank[w.rank] = (fq.merc.byRank[w.rank] ?? 0) + 1;
    const after = mercRank(fq.merc.points).rank;
    if (after.n > before) rankUp = after.name;
    bumpTally(fighter, 'quest');
    if (rankIx(w.rank) >= 3) bumpTally(fighter, 'questHard');
  }
  return { won, time: Math.round(s.time), rows, points, ...(rankUp ? { rankUp } : {}) };
}

/** the owner's side: the writ's state (attempts, done / failed); the reward waits for claimWrit */
export function settleOwner(owner: Profile, w: Writ, won: boolean, fighterQ: QuestSave, cartLeft?: number) {
  void owner;
  // a won escort on the field: a modest bonus by how much of the cart got through (the owner's, sealed with the reward)
  const grade = won && w.spec.field && cartLeft !== undefined ? escortGrade(cartLeft) : undefined;
  if (grade && w.reward) w.reward.bonus = { grade, gold: round5(w.reward.gold * ESCORT_BONUS[grade].gold), ore: ESCORT_BONUS[grade].ore };
  if (won) w.status = 'done';
  else {
    w.attemptsLeft--;
    if (w.attemptsLeft <= 0) { w.status = 'failed'; fighterQ.merc.fail++; }
  }
}

/** settle the finished quest battle (offline: owner = fighter = this save) */
export function finishQuest(p: Profile): QuestReport | undefined {
  const q = questSave(p);
  const b = q.battle;
  if (!b || b.state.phase !== 'done') return undefined;
  const w = writOf(p, b.writ);
  const done = b.state.quest.done ?? { won: b.state.result === 'win', why: '' };
  if (!w) { q.battle = undefined; return undefined; }
  const f = settleFighter(p, w, done.won);
  settleOwner(p, w, done.won, q, done.left);
  q.log.unshift({ title: w.title, rank: w.rank, tier: w.tier, won: done.won, why: done.why, at: w.issuedAt });
  q.log.length = Math.min(q.log.length, LOG_KEEP);
  q.battle = undefined;
  const cart = w.spec.field ? { name: w.spec.field.name, left: done.left ?? 0, ...(done.won && escortGrade(done.left ?? 0) ? { grade: escortGrade(done.left ?? 0) } : {}) } : undefined;
  return { ...f, writ: publicWrit(w), tier: w.tier, why: done.why, attemptsLeft: w.attemptsLeft, claimable: w.status === 'done', ...(cart ? { cart } : {}) };
}

/** abandon a quest battle that cannot be shown: it counts as a lost attempt */
export function dropQuestBattle(p: Profile) {
  const q = questSave(p);
  const w = q.battle ? writOf(p, q.battle.writ) : undefined;
  if (w) settleOwner(p, w, false, q);
  q.battle = undefined;
}

/** the owner opens the sealed writ: everything in it goes to the save */
export function claimWrit(p: Profile, id: string): Result {
  const w = writOf(p, id);
  if (!w) return fail('ไม่พบใบภารกิจ');
  if (w.owner !== p.seed) return fail('รางวัลเป็นของเจ้าของใบภารกิจเท่านั้น');
  if (w.status !== 'done') return fail(w.status === 'claimed' ? 'รับรางวัลไปแล้ว' : 'ภารกิจยังไม่สำเร็จ');
  const rw = w.reward;
  p.res.gold += rw.gold; p.res.ore += rw.ore; p.res.crystals += rw.crystals; p.res.expCrystals += rw.expCrystals;
  p.res.fateStones += rw.fateStones; p.res.bossCore += rw.bossCore;
  p.res.oreRare = (p.res.oreRare ?? 0) + (rw.oreRare ?? 0); p.res.oreStar = (p.res.oreStar ?? 0) + (rw.oreStar ?? 0);
  p.res.smithCharm = (p.res.smithCharm ?? 0) + (rw.smithCharm ?? 0);
  for (const it of rw.items) p.items.push(JSON.parse(JSON.stringify(it)));
  for (const f of rw.stones) addStones(p, f, 1);
  if (rw.rarityStones) resolveRarityStones(p, rw.rarityStones, w.rank);
  if (rw.bonus) { p.res.gold += rw.bonus.gold; p.res.ore += rw.bonus.ore; }
  w.status = 'claimed';
  return { ok: true, msg: `เปิดผนึกใบภารกิจ: ${rewardLines(rw, w.rank).join(', ')}` };
}

// ------------------------------------------------------------------ badges / helpers for the UI
/** anything the player can collect right now (red dot on the tab) */
export function claimableCount(p: Profile, now: number): number {
  refreshQuests(p, now);
  const q = questSave(p);
  const v = taskViews(p);
  const tasks = [...v.daily, ...v.weekly].filter(t => t.done && !t.claimed).length;
  const writs = q.held.filter(w => w.status === 'done').length;
  const chests = q.weekly ? CHESTS.filter((c, i) => q.weekly!.pts >= c.pts && !q.weekly!.chest.includes(i)).length : 0;
  return tasks + writs + chests;
}

/** fill the quest sheet for a writ: the formation first (if allowed), then the strongest allowed knights */
export function autoQuestTeam(p: Profile, w: Writ) {
  const q = questSave(p);
  const spec = w.spec;
  const allowed = (k: KnightRec) => canFight(k) && !teamBlock({ ...spec, cond: { ...spec.cond, maxKnights: undefined } }, [{ classId: k.classId, rarity: k.rarity, level: k.level }]);
  const pick = p.roster.filter(allowed).sort((a, b) => b.level - a.level || b.rarity - a.rarity);
  const n = maxTeam(spec);
  const chosen = pick.slice(0, n);
  chosen.sort((a, b) => +(CLASSES[a.classId].range !== 'melee') - +(CLASSES[b.classId].range !== 'melee'));
  const slots = [0, 1, 2, 3, 4].filter(s => s !== spec.ward?.slot);
  const sheet: (string | null)[] = [null, null, null, null, null];
  chosen.forEach((k, i) => { if (slots[i] !== undefined) sheet[slots[i]] = k.uuid; });
  q.team = sheet;
}

/** a one-line readout of a writ's conditions (card) */
export function condLines(c: Conditions): string[] {
  const out: string[] = [];
  if (c.noDeaths) out.push('ห้ามมีผู้ล้ม (ประตูมรณะยังช่วยได้)');
  if (c.timeLimit) out.push(`ต้องชนะภายใน ${c.timeLimit} วิ`);
  if (c.maxKnights) out.push(`ลงสนามได้ไม่เกิน ${c.maxKnights} คน`);
  if (c.families) out.push(`เฉพาะตระกูล ${c.families.map(famTh).join(', ')}`);
  if (c.family) out.push(`เฉพาะตระกูล${famTh(c.family)}เท่านั้น`);
  if (c.roles) out.push(`เฉพาะสาย${rolesTh(c.roles)}`);
  if (c.rangeOnly) out.push(`เฉพาะ${RANGE_TH[c.rangeOnly]}`);
  if (c.rarityMax !== undefined) out.push(`เฉพาะอัศวินระดับ${RARITY_TH[c.rarityMax]}หรือต่ำกว่า`);
  if (c.noHealer) out.push('ห้ามมีผู้รักษา');
  if (c.fixedLevel) out.push(`ทุกคนสู้ที่ Lv.${c.fixedLevel}`);
  return out;
}
/** foes of a writ for the card (names with counts, boss first) */
export function foeLines(spec: QuestSpec): string[] {
  const count = new Map<string, number>();
  for (const w of spec.waves) for (const id of w) if (id) count.set(id, (count.get(id) ?? 0) + 1);
  return [...count.entries()].sort((a, b) => +!!ENEMIES[b[0]].boss - +!!ENEMIES[a[0]].boss)
    .map(([id, n]) => `${ENEMIES[id].nameTh}${n > 1 ? ` ×${n}` : ''}`);
}
export const missionOf = (t: MissionType) => MISSIONS[t];
export { isHealer };

/** cumulative counters for personal tasks (kept in p.stats.tally) */
export const bumpTally = (p: Profile, key: TallyKey, n = 1) => bump(p, key, n);

/** tester link ?gift=escort: two iso escort writs in the file, one convoy and one hold, at the player's top city rank
 *  (remove before launch) */
export function giftEscort(p: Profile, now: number): Writ[] {
  const q = questSave(p);
  const ctx = genCtx(p);
  const rank = RANKS[cityTop(ctx.floor)];
  const out: Writ[] = [];
  for (const mode of ['convoy', 'hold'] as const) {
    for (let i = 0; i < 60; i++) {
      q.n++;
      const r = new Rng(seedState(`${ctx.seed}|gift-escort|${q.n}`));
      const w = makeWrit(ctx, r, 'city', rank, `g-escort-${q.n}`, now, now + DROP_DAYS * 864e5, `gift:escort:${q.n}`, 'guard');
      if (w.spec.field?.mode !== mode) continue;
      const g = grantWrit(p, w);
      if (g) out.push(g);
      break;
    }
  }
  return out;
}

/** tester link ?gift=quests: one empire writ now and a fresh board (remove before launch) */
export function giftQuests(p: Profile, now: number): Writ | undefined {
  const q = questSave(p);
  q.n++;
  const w = grantWrit(p, empireWrit(genCtx(p), `gift:${q.n}`, now));
  q.board = undefined;
  q.accepts = { day: questDay(now), n: 0 };
  refreshQuests(p, now);
  return w;
}
