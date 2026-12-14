/**
 * ลานฝึก (training grounds): camp sparring and family trials. Neither can kill or injure anyone:
 * the knights' save records are only ever given EXP (and career encounters are not counted), so HP,
 * Death's Door and permadeath never leave the arena.
 *
 * Economy (see the numbers in the UI):
 * - ตราประลอง (training tokens): +1 for every tower battle won, kept up to TOKEN_CAP.
 *   A real spar costs 1; a practice spar is free but pays nothing (build testing).
 *   A trial stage is free until it is first cleared; replays cost 1.
 * - Spar EXP: a pool of SPAR_WIN_SHARE (winners) / SPAR_LOSE_SHARE (losers, and both on a draw) of a
 *   normal tower battle's team EXP at the participants' average level (capped at the highest floor
 *   reached), split within each team. Both shares together stay below the tower battle that earned the
 *   token, which also pays loot.
 * - Trials: see core/trials.ts.
 */
import { createBattle, type PartyMember } from '../core/battle';
import { battleExp, grantExp } from '../core/meta';
import { createSpar, sparWinner } from '../core/spar';
import { applySynergies } from '../core/synergy';
import {
  firstClearReward, stageEncounter, TEAM_MAX, trialExp, trialFamilies, trialGold, trialTeamBlock, TRIAL_STAGES, crestLevel,
  type TrialReward, type TrialStage,
} from '../core/trials';
import { bonusFor, bump, canFight, gearFxFor, knight, type KnightRec, type Profile, type Result } from './profile';
import { trialStone } from './stones';

export const TOKEN_CAP = 5;
export const SPAR_WIN_SHARE = 0.6;
export const SPAR_LOSE_SHARE = 0.3;

const fail = (msg: string): Result => ({ ok: false, msg });

// ------------------------------------------------------------------ tokens
/** a tower battle was won: one more token, up to the cap. Returns true if one was added. */
export function earnToken(p: Profile): boolean {
  if (p.train.tokens >= TOKEN_CAP) return false;
  p.train.tokens++;
  return true;
}

// ------------------------------------------------------------------ team sheets
type Sheet = 'sparA' | 'sparB' | 'trialTeam';

/** drop knights who left the roster (retired, absorbed, fallen) from every sheet */
export function cleanSheets(p: Profile) {
  const t = p.train;
  for (const key of ['sparA', 'sparB', 'trialTeam'] as Sheet[]) t[key] = t[key].map(u => (u && knight(p, u) ? u : null));
}

/** knights on a sheet that can take the field (severely injured knights sit out, as in the tower) */
export function sheetKnights(p: Profile, sheet: (string | null)[]): KnightRec[] {
  return sheet.map(u => (u ? knight(p, u) : undefined)).filter((k): k is KnightRec => !!k && canFight(k));
}

/**
 * Put a knight in a slot of a sheet (null clears it). Within a sheet the knight swaps with whoever is
 * there; in a spar a knight cannot be on both sides, so it leaves the other team.
 */
export function setSheet(p: Profile, sheet: Sheet, slot: number, uuid: string | null): Result {
  if (slot < 0 || slot >= TEAM_MAX) return fail('ไม่มีตำแหน่งนี้');
  const t = p.train;
  const list = t[sheet];
  if (uuid) {
    if (!knight(p, uuid)) return fail('ไม่พบอัศวิน');
    const prev = list.indexOf(uuid);
    if (prev >= 0) list[prev] = list[slot];
    if (sheet !== 'trialTeam') {
      const other = t[sheet === 'sparA' ? 'sparB' : 'sparA'];
      const i = other.indexOf(uuid);
      if (i >= 0) other[i] = null;
    }
  }
  list[slot] = uuid;
  return { ok: true };
}

/** copy the tower formation into a sheet (spar team A or the trial team) */
/**
 * The sheet `sheet` as it would be after `edit` ran on a scratch copy of the three team sheets (the profile itself is
 * not touched). Online, the training screen sends this as one `trainSheet` command: the server rebuilds the sheet slot
 * by slot with setSheet, which ends in the same state as `edit` did here.
 */
export function sheetAfter(p: Profile, sheet: Sheet, edit: (q: Profile) => unknown): (string | null)[] {
  const q = { ...p, train: { ...p.train, sparA: [...p.train.sparA], sparB: [...p.train.sparB], trialTeam: [...p.train.trialTeam] } } as Profile;
  edit(q);
  return Array.from({ length: TEAM_MAX }, (_, i) => q.train[sheet][i] ?? null);
}
export function sheetFromFormation(p: Profile, sheet: Sheet) {
  const t = p.train;
  t[sheet] = p.formation.map(u => (u && knight(p, u) ? u : null));
  if (sheet !== 'trialTeam') {
    const other = t[sheet === 'sparA' ? 'sparB' : 'sparA'];
    t[sheet === 'sparA' ? 'sparB' : 'sparA'] = other.map(u => (u && t[sheet].includes(u) ? null : u));
  }
}

/** the battle party for a sheet: real gear, Fate, awakening, crest and the team's own synergies */
export function partyOf(p: Profile, sheet: (string | null)[]): PartyMember[] {
  const out: PartyMember[] = [];
  sheet.forEach((u, slot) => {
    const k = u ? knight(p, u) : undefined;
    if (k && canFight(k)) out.push({ knight: k, slot, bonus: bonusFor(p, k), gearFx: gearFxFor(p, k) });
  });
  const ids = out.map(x => x.knight.classId);
  for (const x of out) applySynergies(x.bonus!, ids);
  return out;
}

const baseBlock = (p: Profile): string | undefined =>
  p.run ? 'กำลังปีนหอคอยอยู่ — กลับฐานก่อน' : p.train.battle ? 'มีการต่อสู้ในลานฝึกค้างอยู่' : undefined;

// ------------------------------------------------------------------ sparring
/** floor-equivalent of a spar: the average level of everyone in it, capped at the highest floor reached */
export function sparLevel(p: Profile, ks: KnightRec[]): number {
  if (!ks.length) return 1;
  const avg = Math.round(ks.reduce((s, k) => s + k.level, 0) / ks.length);
  return Math.max(1, Math.min(avg, Math.max(1, p.stats.highestFloor)));
}

const expMul = (p: Profile) => 1 + 0.1 * (p.research.fallen_lessons ?? 0);

/** EXP per knight of each team if it wins / loses (or draws) the spar on the sheets now (the UI preview) */
export function sparPreview(p: Profile): { level: number; a: { win: number; lose: number }; b: { win: number; lose: number } } {
  const a = sheetKnights(p, p.train.sparA), b = sheetKnights(p, p.train.sparB);
  const level = sparLevel(p, [...a, ...b]);
  const pool = battleExp(level, 'battle') * expMul(p);
  const per = (n: number) => ({ win: n ? Math.floor((pool * SPAR_WIN_SHARE) / n) : 0, lose: n ? Math.floor((pool * SPAR_LOSE_SHARE) / n) : 0 });
  return { level, a: per(a.length), b: per(b.length) };
}

export function sparBlock(p: Profile, practice: boolean): string | undefined {
  const why = baseBlock(p);
  if (why) return why;
  cleanSheets(p);
  if (!sheetKnights(p, p.train.sparA).length || !sheetKnights(p, p.train.sparB).length) return 'จัดอัศวินพร้อมรบอย่างน้อยฝั่งละ 1 คน';
  if (!practice && p.train.tokens < 1) return 'ไม่มีตราประลอง — ชนะการต่อสู้ในหอคอยเพื่อรับตรา';
  return undefined;
}

export function startSpar(p: Profile, practice = false): Result {
  const why = sparBlock(p, practice);
  if (why) return fail(why);
  const t = p.train;
  if (!practice) t.tokens--;
  const a = partyOf(p, t.sparA), b = partyOf(p, t.sparB);
  const state = createSpar(a, b, `${p.seed}-spar${t.fights}`);
  t.fights++;
  t.battle = { kind: 'spar', state, a: a.map(m => m.knight.uuid), b: b.map(m => m.knight.uuid), ...(practice ? { practice } : {}) };
  return { ok: true };
}

// ------------------------------------------------------------------ trials
export const stageOf = (n: number): TrialStage | undefined => TRIAL_STAGES.find(s => s.n === n);
export const clearedOf = (p: Profile, family: string) => p.train.trials[family] ?? 0;

/** why this stage cannot be attempted with the current trial team (undefined = it can) */
export function trialBlock(p: Profile, family: string, n: number): string | undefined {
  const why = baseBlock(p);
  if (why) return why;
  if (!trialFamilies().some(f => f.id === family)) return 'ยังไม่มีอัศวินตระกูลนี้ให้อัญเชิญ';
  const st = stageOf(n);
  if (!st) return 'ไม่มีด่านนี้';
  const cleared = clearedOf(p, family);
  if (n > cleared + 1) return `ผ่านด่าน ${n - 1} ก่อน`;
  cleanSheets(p);
  const team = sheetKnights(p, p.train.trialTeam);
  const rule = trialTeamBlock(team.map(k => k.classId), family);
  if (rule) return rule;
  if (n <= cleared && p.train.tokens < 1) return 'ท้าทายซ้ำต้องใช้ตราประลอง 1 — ชนะการต่อสู้ในหอคอยเพื่อรับตรา';
  return undefined;
}

export function startTrial(p: Profile, family: string, n: number): Result {
  const why = trialBlock(p, family, n);
  if (why) return fail(why);
  const t = p.train;
  const st = stageOf(n)!;
  if (n <= clearedOf(p, family)) t.tokens--;
  const party = partyOf(p, t.trialTeam);
  // a trial is fought like a tower floor of its tier: one Death's Door each, foes at the stage's stat tier
  const state = createBattle(party, stageEncounter(family, st), st.tier, `${p.seed}-trial-${family}-${n}-${t.fights}`);
  t.fights++;
  t.trialFamily = family;
  t.battle = { kind: 'trial', state, a: party.map(m => m.knight.uuid), b: [], family, stage: n };
  return { ok: true };
}

// ------------------------------------------------------------------ settling
export interface TrainingReport {
  kind: 'spar' | 'trial';
  practice?: boolean;
  /** spar: A / B / draw; trial: A = cleared, B = failed */
  winner: 'A' | 'B' | 'draw';
  time: number;
  /** per knight, both sides: what they did and what they got */
  rows: { uuid: string; name: string; classId: string; side: 'A' | 'B'; dmg: number; heal: number; kills: number; standing: boolean; exp: number; levelUp?: number }[];
  family?: string;
  stage?: number;
  firstClear?: TrialReward;
  gold?: number;
  crestLevel?: number;
  /** family of the หินตระกูล given by this first clear (the last stage) */
  stone?: string;
}

/**
 * Settle the finished training battle: EXP (and trial rewards) only. HP, Death's Door and deaths in
 * the arena are thrown away with the battle state; life state, career and gear are untouched.
 */
export function finishTraining(p: Profile): TrainingReport | undefined {
  const b = p.train.battle;
  if (!b || b.state.phase !== 'done') return undefined;
  const s = b.state;
  const unitOf = (uuid: string) => s.units.find(u => u.knightUuid === uuid);
  let winner: TrainingReport['winner'];
  if (b.kind === 'spar') winner = sparWinner(s) ?? 'draw';
  else winner = s.result === 'win' ? 'A' : 'B';
  if (!b.practice) bump(p, 'train');
  const rep: TrainingReport = { kind: b.kind, winner, time: Math.round(s.time), rows: [], ...(b.practice ? { practice: true } : {}) };
  const row = (uuid: string, side: 'A' | 'B') => {
    const k = knight(p, uuid), u = unitOf(uuid);
    if (!k || !u) return;
    rep.rows.push({ uuid, name: k.name, classId: k.classId, side, dmg: u.tally.dmg, heal: u.tally.heal, kills: u.tally.kills, standing: u.alive, exp: 0 });
  };
  for (const u of b.a) row(u, 'A');
  for (const u of b.b) row(u, 'B');
  const give = (side: 'A' | 'B', pool: number) => {
    const rows = rep.rows.filter(r => r.side === side);
    const each = rows.length ? Math.floor(pool / rows.length) : 0;
    for (const r of rows) {
      const k = knight(p, r.uuid)!;
      r.exp = each;
      const up = grantExp(k, each);
      if (up) r.levelUp = k.level;
    }
  };
  if (b.kind === 'spar') {
    if (!b.practice) {
      const ks = rep.rows.map(r => knight(p, r.uuid)!);
      const pool = battleExp(sparLevel(p, ks), 'battle') * expMul(p);
      give('A', pool * (winner === 'A' ? SPAR_WIN_SHARE : SPAR_LOSE_SHARE));
      give('B', pool * (winner === 'B' ? SPAR_WIN_SHARE : SPAR_LOSE_SHARE));
    }
  } else if (winner === 'A') {
    const fam = b.family!, n = b.stage!, st = stageOf(n)!;
    rep.family = fam; rep.stage = n;
    give('A', trialExp(st) * expMul(p));
    rep.gold = trialGold(st);
    p.res.gold += rep.gold;
    if (n > clearedOf(p, fam)) {
      const r = firstClearReward(n);
      p.res.fateStones += r.fateStones;
      p.res.expCrystals += r.expCrystals;
      p.train.trials[fam] = n;
      rep.firstClear = r;
      if (r.crest) rep.crestLevel = crestLevel(n);
      rep.stone = trialStone(p, fam, n);
    }
  } else { rep.family = b.family; rep.stage = b.stage; }
  p.train.battle = undefined;
  return rep;
}

/** abandon a training battle that cannot be shown (e.g. a knight in it vanished): nothing is paid back */
export function dropTraining(p: Profile) {
  p.train.battle = undefined;
}
