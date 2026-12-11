/**
 * กิลด์ (guilds) and ศึกชิงปราสาท (the castle war). Pure rules shared by the server (server/src/guild.ts, the only place
 * real guilds and wars exist: they are online only) and the client (ui/guildUi.ts: the screens, and the offline
 * practice war). Docs: docs/GUILD_TH.md.
 *
 * Guilds: a name (3-16 characters, the chat's word filter, unique ignoring case), a tag (2-4 Latin letters / digits,
 * unique), an emblem drawn by code (a crest shape x a field colour x a trim colour: the tournament houses' shield,
 * ui/standard.ts). Leader, up to 2 officers, members; 20 members at most.
 *
 * The war: one castle for the whole city, fought twice a week (Wednesday and Sunday 21:00 Thai). Sign-up opens 24 h
 * before and closes 15 min before; a guild takes part when at least 3 of its members registered a team of five
 * healthy knights (frozen as a snapshot at the lock; a knight injured, retired or moved by then drops that team). The
 * guilds (not the holder) play a knock-out bracket seeded by power (byes to the top seeds), each match one guild battle
 * on the iso field (core/field/guildwar.ts: up to three teams a side). The holder of the castle defends it in a last
 * battle against the bracket winner; with no holder (or a holder that did not field 3 teams) the bracket winner takes
 * it. Everything is decided by the server from the snapshots and the war's seed (members need not be online) and
 * revealed by the clock; every battle can be watched again.
 *
 * Owner's rules: players only watch; nobody dies (a knight that fell in any battle of the war is injured once, at the
 * settlement); rewards are in-game goods fixed by how far a guild got, nothing is staked.
 */
import { ARENA, botSnap, dayStart, partyOfSnap, snapFaces, type ArenaSnap } from './arena';
import { botAtPower } from './brawl';
import type { Crest, House } from './tourney';
import { createGuildBattle, gwFallen, gwPrefix, gwWinner, GUILD_FIELD } from './field/guildwar';
import { hpShare, type BattleState } from './battle';
import type { FieldState } from './field/field';
import { Rng, seedState } from './rng';

// ------------------------------------------------------------------ guilds
export const GUILD = {
  th: 'กิลด์',
  name: { min: 3, max: 16 },
  tag: { min: 2, max: 4 },
  /** founding a guild: gold (about 2-3 climbs' worth of tower gold around floors 10-15) and the highest floor reached */
  createGold: 3000, minFloor: 10,
  maxMembers: 20, maxOfficers: 2,
  /** after leaving (or being kicked) an account waits this long before it may join or found another guild */
  leaveCooldownH: 24,
  /** a leader not seen this long hands the guild to the most senior officer (else member) */
  leaderIdleDays: 14,
  noticeMax: 120,
  /** join requests: open at once per account, sent per hour, waiting per guild */
  requests: { open: 3, perHour: 10, perGuild: 30 },
  /** the guild chat (server/src/guild.ts): length, one message per gap, per 5 minutes, kept */
  chat: { maxLen: 160, gapMs: 3000, per5min: 20, keep: 200 },
};
export type GuildRole = 'leader' | 'officer' | 'member';
export const ROLE_TH: Record<GuildRole, string> = { leader: 'หัวหน้ากิลด์', officer: 'รองหัวหน้า', member: 'สมาชิก' };

/** emblem palette: crest shapes x field colours x trim colours (indexes are what is stored) */
export const EMBLEM_CRESTS: Crest[] = ['lion', 'eagle', 'sword', 'tower', 'sun', 'moon', 'star', 'crown', 'key', 'axe', 'wave', 'flame'];
export const EMBLEM_FIELDS = ['#7a1d24', '#1e3a66', '#1f5a46', '#2a2050', '#5a0e14', '#14284a', '#3a1430', '#8a3a12', '#103a5a', '#4a3010', '#2a4a50', '#1a1a22'];
export const EMBLEM_TRIMS = ['#e8c15a', '#d8dee8', '#f0e6a0', '#f2e0b0', '#ffd060', '#a8e0f0', '#f0a0a0', '#b8e0a0'];
export interface Emblem { s: number; c1: number; c2: number }
export const emblemOk = (e: unknown): e is Emblem => {
  const x = e as Emblem;
  return !!x && typeof x === 'object' && [x.s, x.c1, x.c2].every(n => Number.isInteger(n)) && x.s >= 0 && x.s < EMBLEM_CRESTS.length
    && x.c1 >= 0 && x.c1 < EMBLEM_FIELDS.length && x.c2 >= 0 && x.c2 < EMBLEM_TRIMS.length;
};
/** an emblem as the tournament's painters want it (ui/standard.ts paintShield / paintCloth) */
export const emblemHouse = (e: Emblem): House => ({ c1: EMBLEM_FIELDS[e.c1] ?? EMBLEM_FIELDS[0], c2: EMBLEM_TRIMS[e.c2] ?? EMBLEM_TRIMS[0], crest: EMBLEM_CRESTS[e.s] ?? 'crown' });

/** a guild name as typed: characters allowed (letters of any script with their marks, digits, space . _ -), length in
 *  code points. The server also runs it through the chat's cleaner and word mask (a masked word = refused) */
export function nameShape(raw: string): string | undefined {
  const n = raw.normalize('NFC').replace(/\s+/g, ' ').trim();
  const len = [...n].length;
  if (len < GUILD.name.min || len > GUILD.name.max) return `ชื่อกิลด์ ${GUILD.name.min}-${GUILD.name.max} ตัวอักษร`;
  if (!/^[\p{L}\p{M}\p{N} ._-]+$/u.test(n)) return 'ชื่อกิลด์ใช้ได้เฉพาะตัวอักษร ตัวเลข เว้นวรรค . _ -';
  if (!/[\p{L}]/u.test(n)) return 'ชื่อกิลด์ต้องมีตัวอักษร';
  return undefined;
}
export const nameKey = (n: string) => n.normalize('NFC').replace(/\s+/g, ' ').trim().toLowerCase();
/** the tag: 2-4 Latin letters or digits (stored upper case), at least one letter */
export function tagShape(raw: string): string | undefined {
  const t = raw.trim().toUpperCase();
  if (!/^[A-Z0-9]{2,4}$/.test(t)) return `ตราย่อ ${GUILD.tag.min}-${GUILD.tag.max} ตัว (A-Z, 0-9)`;
  if (!/[A-Z]/.test(t)) return 'ตราย่อต้องมีตัวอักษรอย่างน้อย 1 ตัว';
  return undefined;
}

// ------------------------------------------------------------------ the war's calendar
const MIN = 6e4, H = 36e5;
export const WAR = {
  th: 'ศึกชิงปราสาท',
  /** war days: days after the arena week's Monday (2 = Wednesday, 6 = Sunday), at `startMin` after that day's 06:00 */
  days: [2, 6], startMin: 15 * 60,
  /** sign-up opens this long before the war, closes this long before */
  openH: 24, lockMin: 15,
  /** a guild takes part with at least this many registered teams; this many take the field per battle */
  minTeams: 3, squads: GUILD_FIELD.maxSquads, team: 5,
  /** guilds in the bracket at most (first to qualify; the holder defends outside it) */
  maxGuilds: 16,
  /** battles are revealed a round at a time, every `roundMin`; the castle battle always at start + `castleMin` */
  roundMin: 5, castleMin: 25,
  seed: 'fk-castle-war-1',
  title: 'เจ้าครองปราสาท',
  /**
   * Rewards (arena coins; gold counted in tower battles at the highest floor, capped at floor 80 like the tournament):
   *  - every member (at the settlement) of a guild that fought: `part` + `perWin` per battle won, gold `goldPerWin`
   *    per battle won; the guild holding the castle after the war adds `hold`
   *  - stipend: each arena day the castle is held, each member of the holding guild who opens the game that day
   */
  reward: { part: 10, perWin: 6, goldPerWin: 0.5, hold: { coin: 30, gold: 1 }, stipend: { coin: 12, gold: 0.5 } },
  prizeFloorCap: 80,
  hallKeep: 30,
  heraldHours: 48,
};
export interface WarMeta { wid: number; openAt: number; lockAt: number; startAt: number; endAt: number }
export type WarState = 'upcoming' | 'open' | 'locked' | 'running' | 'finished';
/** war number n: two per arena week from the arena's epoch Monday */
export function warMeta(n: number): WarMeta {
  const d = ARENA.season.epochDay + 7 * Math.floor(n / 2) + WAR.days[((n % 2) + 2) % 2];
  const startAt = dayStart(d) + WAR.startMin * MIN;
  return { wid: n, openAt: startAt - WAR.openH * H, lockAt: startAt - WAR.lockMin * MIN, startAt, endAt: startAt + WAR.castleMin * MIN };
}
/** the war the hub shows at `now`: the next one not finished yet */
export function focusWar(now: number): number {
  const week = Math.floor((now - dayStart(ARENA.season.epochDay)) / (7 * 864e5));
  for (let n = Math.max(0, 2 * week - 2); ; n++) if (warMeta(n).endAt > now) return n;
}
export const lastFinishedWar = (now: number): number => focusWar(now) - 1;
export function warState(m: WarMeta, now: number): WarState {
  return now < m.openAt ? 'upcoming' : now < m.lockAt ? 'open' : now < m.startAt ? 'locked' : now < m.endAt ? 'running' : 'finished';
}

// ------------------------------------------------------------------ the draw
/** one registered team as it fights: the owner's public id and name, the frozen team */
export interface WarTeam { pub: string; name: string; power: number; snap: ArenaSnap }
export interface WarGuild { gid: number; name: string; tag: string; emblem: Emblem; power: number; teams: WarTeam[] }
export interface WarDraw {
  wid: number;
  /** the guilds: challengers (in the bracket) and the defending holder */
  guilds: WarGuild[];
  /** bracket size (a power of two, 0 = no bracket) and its slots: an index into guilds, or null for a bye */
  size: number; slots: (number | null)[];
  /** the defending holder (index into guilds), when it fields enough teams */
  holder?: number;
  /** the holder before the war (a guild id), defending or not */
  holderGid?: number;
}
/** a guild's strength for seeding: its three strongest teams */
export const guildPower = (teams: { power: number }[]) => teams.slice().sort((a, b) => b.power - a.power).slice(0, WAR.squads).reduce((n, t) => n + t.power, 0);
/** teams in the order the guild fields them: strongest first (ties by owner's id) */
export const sortTeams = (teams: WarTeam[]) => teams.slice().sort((a, b) => b.power - a.power || (a.pub < b.pub ? -1 : a.pub > b.pub ? 1 : 0));

export function seedOrder(n: number): number[] {
  let o = [1];
  while (o.length < n) { const m = o.length * 2 + 1; o = o.flatMap(s => [s, m - s]); }
  return o;
}
/**
 * the draw at the lock: challengers seeded by power (ties by guild id), byes to the top seeds; the holder outside the
 * bracket. `challengers` are the qualified guilds (the caller caps them at WAR.maxGuilds, first to qualify).
 */
export function buildDraw(wid: number, challengers: WarGuild[], holder?: WarGuild, holderGid?: number): WarDraw {
  const prep = (g: WarGuild): WarGuild => ({ ...g, teams: sortTeams(g.teams), power: guildPower(g.teams) });
  const cs = challengers.map(prep).sort((a, b) => b.power - a.power || a.gid - b.gid);
  const guilds = [...cs, ...(holder ? [prep(holder)] : [])];
  let size = cs.length >= 2 ? 2 : cs.length;
  while (size < cs.length) size *= 2;
  const slots: (number | null)[] = size >= 2 ? seedOrder(size).map(sd => (sd <= cs.length ? sd - 1 : null)) : size === 1 ? [0] : [];
  return { wid, guilds, size, slots, ...(holder ? { holder: guilds.length - 1 } : {}), ...(holderGid !== undefined ? { holderGid } : {}) };
}
export const bracketRounds = (d: WarDraw) => (d.size >= 2 ? Math.round(Math.log2(d.size)) : 0);
/** rounds of battle in all: the bracket's, then the castle battle if the holder defends against a bracket winner */
export const totalRounds = (d: WarDraw) => bracketRounds(d) + (d.holder !== undefined && d.size ? 1 : 0);

/** one decided battle: guild indexes (a = upper slot = side A), the teams fielded (indexes into each guild's teams),
 *  the winner, how it ended, the HP shares, and the knights that fell per fielded team (their profile uuids) */
export interface WarBattle {
  r: number; i: number; a: number; b: number; la: number[]; lb: number[];
  w: 0 | 1; end: 'ko' | 'time'; time: number; hpA: number; hpB: number;
  fa: string[][]; fb: string[][];
  castle?: true;
}
type Pair = [number | null, number | null];
const winnerOf = (p: Pair, b?: WarBattle): number | null | undefined => (p[0] === null ? p[1] : p[1] === null ? p[0] : b ? (b.w === 0 ? p[0] : p[1]) : undefined);
const find = (res: WarBattle[], r: number, i: number) => res.find(x => x.r === r && x.i === i);
/** the pairs of bracket round r (undefined while round r-1 is not complete) */
export function warPairs(d: WarDraw, res: WarBattle[], r: number): Pair[] | undefined {
  if (r === 0) return Array.from({ length: d.size / 2 }, (_, i) => [d.slots[2 * i], d.slots[2 * i + 1]] as Pair);
  const prev = warPairs(d, res, r - 1);
  if (!prev) return undefined;
  const win: (number | null)[] = [];
  for (let i = 0; i < prev.length; i++) {
    const w = winnerOf(prev[i], find(res, r - 1, i));
    if (w === undefined) return undefined;
    win.push(w);
  }
  return Array.from({ length: win.length / 2 }, (_, i) => [win[2 * i], win[2 * i + 1]] as Pair);
}
/** the bracket's winner (guild index), null = no bracket, undefined = not decided yet */
export function bracketWinner(d: WarDraw, res: WarBattle[]): number | null | undefined {
  if (!d.size) return null;
  if (d.size === 1) return d.slots[0];
  const R = bracketRounds(d);
  const last = warPairs(d, res, R - 1);
  if (!last) return undefined;
  return winnerOf(last[0], find(res, R - 1, 0));
}
/** battles a guild fought before round r (its rotation counter) */
const foughtBefore = (res: WarBattle[], g: number, r: number) => res.filter(x => x.r < r && (x.a === g || x.b === g)).length;
/**
 * the teams a guild fields (indexes into its sorted teams): the battle that decides the castle takes the three strongest;
 * every other battle rotates through the list, three at a time, starting where the guild's previous battle stopped
 * (a guild with more than three teams shows more of its members' teams over the bracket)
 */
export function lineup(n: number, k: number, deciding: boolean): number[] {
  const m = Math.min(WAR.squads, n);
  if (deciding || n <= WAR.squads) return Array.from({ length: m }, (_, i) => i);
  return Array.from({ length: m }, (_, i) => (WAR.squads * k + i) % n);
}
export interface NextBattle { r: number; i: number; a: number; b: number; la: number[]; lb: number[]; castle: boolean }
/** the next battle to decide (in order), or undefined when the war is complete */
export function nextBattle(d: WarDraw, res: WarBattle[]): NextBattle | undefined {
  const R = bracketRounds(d);
  const defends = d.holder !== undefined;
  for (let r = 0; r < R; r++) {
    const pairs = warPairs(d, res, r)!;
    for (let i = 0; i < pairs.length; i++) {
      const [a, b] = pairs[i];
      if (a === null || b === null || find(res, r, i)) continue;
      const deciding = r === R - 1 && !defends;
      const ga = d.guilds[a], gb = d.guilds[b];
      return { r, i, a, b, la: lineup(ga.teams.length, foughtBefore(res, a, r), deciding), lb: lineup(gb.teams.length, foughtBefore(res, b, r), deciding), castle: deciding };
    }
  }
  if (!defends) return undefined;
  const w = bracketWinner(d, res);
  if (w === null || w === undefined || find(res, R, 0)) return undefined;
  const h = d.holder!;
  // the castle battle: the challenger on side A, the defender on side B
  return { r: R, i: 0, a: w, b: h, la: lineup(d.guilds[w].teams.length, 0, true), lb: lineup(d.guilds[h].teams.length, 0, true), castle: true };
}
export const warComplete = (d: WarDraw, res: WarBattle[]) => !nextBattle(d, res);

export const battleSeed = (wid: number, r: number, i: number) => `${WAR.seed}|w${wid}|b${r}.${i}`;
/** the field state of a battle (same draw + same r, i => the same battle everywhere) */
export function battleState(d: WarDraw, nb: Pick<NextBattle, 'r' | 'i' | 'a' | 'b' | 'la' | 'lb'>): FieldState {
  const sq = (g: number, l: number[], al: 0 | 1) => l.map((ti, j) => partyOfSnap(d.guilds[g].teams[ti].snap, gwPrefix(al, j)));
  return createGuildBattle(sq(nb.a, nb.la, 0), sq(nb.b, nb.lb, 1), battleSeed(d.wid, nb.r, nb.i));
}
const unprefix = (u: string) => u.replace(/^g[ab]\d:/, '');
/** the record of a finished battle */
export function battleResult(nb: NextBattle, final: BattleState): WarBattle {
  const s = final as FieldState;
  const per = (al: 0 | 1, n: number) => {
    const out: string[][] = Array.from({ length: n }, () => []);
    for (const u of gwFallen(s, al)) { const j = Number(u.charAt(2)); out[j]?.push(unprefix(u)); }
    return out;
  };
  return { r: nb.r, i: nb.i, a: nb.a, b: nb.b, la: nb.la, lb: nb.lb, w: gwWinner(s), end: s.field.ended === 'time' ? 'time' : 'ko', time: Math.round(s.time * 100) / 100,
    hpA: Math.round(hpShare(s, 'p') * 1000) / 1000, hpB: Math.round(hpShare(s, 'f1') * 1000) / 1000, fa: per(0, nb.la.length), fb: per(1, nb.lb.length), ...(nb.castle ? { castle: true as const } : {}) };
}
/** decide the next battle (`run` plays a field state to its end); false when the war is complete */
export async function decideNext(d: WarDraw, res: WarBattle[], run: (s: FieldState) => Promise<BattleState> | BattleState): Promise<boolean> {
  const nb = nextBattle(d, res);
  if (!nb) return false;
  res.push(battleResult(nb, await run(battleState(d, nb))));
  return true;
}

/** who holds the castle after a complete war (guild id; undefined = vacant), and how */
export function castleAfter(d: WarDraw, res: WarBattle[]): { gid?: number; how: 'held' | 'taken' | 'walkover' | 'kept' | 'vacant' } {
  const R = bracketRounds(d);
  const bw = bracketWinner(d, res);
  if (d.holder !== undefined && bw !== null && bw !== undefined) {
    const c = find(res, R, 0);
    if (!c) return { gid: d.holderGid, how: 'kept' };
    return c.w === 1 ? { gid: d.guilds[d.holder].gid, how: 'held' } : { gid: d.guilds[bw].gid, how: 'taken' };
  }
  if (bw === null || bw === undefined) return d.holderGid !== undefined ? { gid: d.holderGid, how: 'kept' } : { how: 'vacant' };
  // no defender: the bracket winner takes it (with no battle at all when it was the only guild)
  const fought = res.some(x => x.a === bw || x.b === bw);
  return { gid: d.guilds[bw].gid, how: fought ? 'taken' : 'walkover' };
}

/** the round a battle is revealed (the castle battle always at endAt) */
export function revealAt(m: WarMeta, d: WarDraw, r: number): number {
  const R = totalRounds(d);
  return m.endAt - (R - 1 - r) * WAR.roundMin * MIN;
}
export function revealedRounds(m: WarMeta, d: WarDraw, now: number): number {
  const R = totalRounds(d);
  let k = 0;
  while (k < R && now >= revealAt(m, d, k)) k++;
  return k;
}

// ------------------------------------------------------------------ rewards
export const prizeGold = (battles: number, highestFloor: number) => Math.round(battles * (25 + 8 * Math.min(WAR.prizeFloorCap, Math.max(10, highestFloor))) / 5) * 5;
/** what each member of a guild gets after a war: battles won, holding the castle after it */
export function warReward(wins: number, holds: boolean, highestFloor: number): { arenaCoin: number; gold: number } {
  const R = WAR.reward;
  return { arenaCoin: R.part + R.perWin * wins + (holds ? R.hold.coin : 0), gold: prizeGold(R.goldPerWin * wins + (holds ? R.hold.gold : 0), highestFloor) };
}
export const stipend = (highestFloor: number) => ({ arenaCoin: WAR.reward.stipend.coin, gold: prizeGold(WAR.reward.stipend.gold, highestFloor) });
/** battles a guild won in a war, and whether it fought at all */
export function guildRecord(res: WarBattle[], g: number): { fought: number; wins: number } {
  let fought = 0, wins = 0;
  for (const x of res) {
    if (x.a === g) { fought++; if (x.w === 0) wins++; }
    else if (x.b === g) { fought++; if (x.w === 1) wins++; }
  }
  return { fought, wins };
}

// ------------------------------------------------------------------ what the server hands to the UI
export interface GuildBrief { gid: number; name: string; tag: string; emblem: Emblem; members: number; open: boolean; wins: number; losses: number; castles: number; holds?: true; power?: number }
export interface MemberView { pub: string; name: string; role: GuildRole; floor: number; power: number; seen: number; joined: number; you?: true; war?: true; title?: string }
export interface RequestView { pub: string; name: string; floor: number; power: number; at: number }
export interface CastleView { gid?: number; name?: string; tag?: string; emblem?: Emblem; since?: number; wid?: number; how?: string }
export interface HallRow { wid: number; gid: number; name: string; tag: string; emblem: Emblem; at: number; how: string }
export interface WarTeamView { pub: string; name: string; power: number; faces: ReturnType<typeof snapFaces>; you?: true }
export interface WarBattleView { r: number; i: number; a: number; b: number; w?: 0 | 1; end?: 'ko' | 'time'; hpA?: number; hpB?: number; castle?: true; la: number[]; lb: number[] }
export interface WarGuildView { gid: number; name: string; tag: string; emblem: Emblem; power: number; teams: number; mine?: true; holder?: true }
export interface WarCard {
  wid: number; state: WarState; openAt: number; lockAt: number; startAt: number; endAt: number;
  /** before the lock: guilds with enough teams so far; my guild's registered teams */
  qualified?: number; myTeams?: WarTeamView[]; registered?: boolean;
  /** after the lock: the draw (round 0 pairs always), the battles revealed so far */
  draw?: { size: number; rounds: number; revealed: number; guilds: WarGuildView[]; slots: (number | null)[]; holder?: number; battles: WarBattleView[]; nextAt?: number };
  /** after the end */
  castle?: CastleView;
}
export interface GuildView {
  online: true; now: number;
  /** may found / join a guild (floor, cooldown) and why not */
  canFound: boolean; why?: string; cooldownUntil?: number;
  guild?: GuildBrief & { notice: string; role: GuildRole; roster: MemberView[]; requests?: RequestView[] };
  /** guilds I asked to join */
  asked: number[];
  castle: CastleView;
  war: WarCard;
  /** the last finished war (results, replays) */
  last?: WarCard;
  hall: HallRow[];
  /** paid in this call (stipend, war rewards) and injuries applied */
  paid?: { arenaCoin: number; gold: number; why: string }[];
  injured?: { uuid: string; name: string }[];
}
export interface GuildRet { ok: boolean; msg?: string; view?: GuildView; list?: GuildBrief[]; match?: WarMatchInit; members?: MemberView[]; guild?: GuildBrief & { notice: string } }

// ------------------------------------------------------------------ a battle as the iso scene shows it
export interface WarSideInit { name: string; tag: string; emblem: Emblem; squads: { name: string; power: number; snap: ArenaSnap; you?: true }[]; mine?: true }
export interface WarMatchInit { title: string; sub: string; seed: string; a: WarSideInit; b: WarSideInit; replay?: true; practice?: true; castle?: true }
/** the winning side of a finished guild battle (0 = A) */
export const gwWinnerOf = (s: FieldState): 0 | 1 => gwWinner(s);
export const warMatchState = (m: WarMatchInit): FieldState =>
  createGuildBattle(m.a.squads.map((s, j) => partyOfSnap(s.snap, gwPrefix(0, j))), m.b.squads.map((s, j) => partyOfSnap(s.snap, gwPrefix(1, j))), m.seed);
/** a stored battle as a match init (both modes) */
export function warMatchInit(d: WarDraw, b: WarBattle, mineGid?: number, youPub?: string): WarMatchInit {
  const side = (g: number, l: number[]): WarSideInit => {
    const G = d.guilds[g];
    return { name: G.name, tag: G.tag, emblem: G.emblem, ...(G.gid === mineGid ? { mine: true as const } : {}),
      squads: l.map(ti => { const t = G.teams[ti]; return { name: t.name, power: t.power, snap: t.snap, ...(youPub && t.pub === youPub ? { you: true as const } : {}) }; }) };
  };
  const R = bracketRounds(d);
  const title = b.castle ? 'ศึกชิงปราสาท • ศึกตัดสิน' : roundName(R, b.r);
  return { title, sub: `${d.guilds[b.a].name} ปะทะ ${d.guilds[b.b].name}`, seed: battleSeed(d.wid, b.r, b.i), a: side(b.a, b.la), b: side(b.b, b.lb), replay: true, ...(b.castle ? { castle: true as const } : {}) };
}
export function roundName(R: number, r: number): string {
  if (r >= R) return 'ศึกป้องกันปราสาท';
  const left = R - r;
  return left === 1 ? 'รอบชิงชนะเลิศ' : left === 2 ? 'รอบรองชนะเลิศ' : `รอบ ${2 ** left} กิลด์`;
}

// ------------------------------------------------------------------ the practice war (offline and online: nothing is saved)
const PRACTICE_NAMES = ['กองพันหมาป่า', 'ภราดรเหล็ก', 'ธงชาดแดง', 'อัศวินจันทร์', 'พยัคฆ์ราตรี', 'ปีกทองคำ', 'ขุนศึกเหนือ', 'โล่ศิลา'];
const PRACTICE_TAGS = ['WOLF', 'IRON', 'RED', 'MOON', 'NITE', 'GOLD', 'NRTH', 'ROCK'];
/**
 * a practice battle: the player's team with two generated allies (at the player's power) against a generated guild of
 * three teams (0.9x-1.1x). No castle, no reward, no injury: it only shows the form. `k` = which practice (a counter).
 */
export function practiceMatch(mine: { name: string; snap: ArenaSnap }, k: number, seedKey: string): WarMatchInit {
  const r = new Rng(seedState(`${seedKey}|practice|${k}`));
  const pick = () => Math.floor(r.next() * PRACTICE_NAMES.length);
  const ia = pick(); let ib = pick(); if (ib === ia) ib = (ib + 1) % PRACTICE_NAMES.length;
  const p = Math.max(1, mine.snap.power);
  const team = (key: string, mult: number, nm: string) => { const b = botAtPower(`${seedKey}|pw|${k}|${key}`, p * mult); return { name: nm, power: b.snap.power, snap: b.snap }; };
  const em = (): Emblem => ({ s: Math.floor(r.next() * EMBLEM_CRESTS.length), c1: Math.floor(r.next() * EMBLEM_FIELDS.length), c2: Math.floor(r.next() * EMBLEM_TRIMS.length) });
  return {
    title: 'ศึกซ้อม (ไม่มีรางวัล)', sub: 'ทีมคุณ + พันธมิตร 2 ทีม ปะทะกิลด์จำลอง', seed: `${seedKey}|practice|${k}`, practice: true,
    a: { name: PRACTICE_NAMES[ia], tag: PRACTICE_TAGS[ia], emblem: em(), mine: true, squads: [
      { name: mine.name, power: mine.snap.power, snap: mine.snap, you: true }, team('a1', 1, 'พันธมิตร 1'), team('a2', 1, 'พันธมิตร 2')] },
    b: { name: PRACTICE_NAMES[ib], tag: PRACTICE_TAGS[ib], emblem: em(), squads: [team('b0', 1.1, 'ทัพหน้า'), team('b1', 1, 'ทัพกลาง'), team('b2', 0.9, 'ทัพหลัง')] },
  };
}
/** generated war teams (tests, tester tools): a guild of `n` teams around `rating` */
export function botGuild(key: string, gid: number, n: number, rating: number): WarGuild {
  const teams = Array.from({ length: n }, (_, i) => { const snap = botSnap(`${key}|${i}`, rating); return { pub: `b:${gid}:${i}`, name: `ทีม ${i + 1}`, power: snap.power, snap }; });
  return { gid, name: `กิลด์ ${gid}`, tag: `G${gid}`.slice(0, 4), emblem: { s: gid % 12, c1: gid % 12, c2: gid % 8 }, power: guildPower(teams), teams };
}
