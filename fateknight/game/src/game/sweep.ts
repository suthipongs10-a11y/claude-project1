/**
 * กวาดชั้น (auto-sweep, docs/HUB_FEATURES_TH.md): climb a 10-floor block the player has already beaten, without
 * watching the fights. It is an ordinary climb played by rule, through the very same functions as a manual one
 * (tower.ts startRun / chooseNode / finishBattle / leaveShop / closeRun), so the fights, loot, EXP, drops,
 * first-clear rewards, quest counters and DEATHS are all real. Fights are resolved headlessly with the real
 * deterministic sim (offline: right here; online: the server runs every fight itself, server/src/sweep.ts).
 *
 * The path it takes on every floor (stated to the player on the card):
 *   - a regular fight if the floor has one, else the boss; never an elite, never a recovery fight
 *   - otherwise the rest spot (heals 40%); otherwise the merchant, left at once without buying
 *   - events are always skipped (another path is taken)
 * It stops at once, leaving the climb open on the map for the player to decide (go on by hand or retreat):
 *   - after any fight in which a knight died (or the party was wiped, which ends the climb)
 *   - before any fight whose power bar (core/powerCheck.ts, real HP at that moment) is not green
 * It may only start when the whole block checks green at full HP (game/powerGate.ts blockCheck).
 *
 * Limits (SWEEP): a few sweeps per day (06:00 Thai days, like the quests and the arena) and a short cooldown,
 * counted on the profile so the server enforces them with the same code.
 */
import { simulate, type BattleState } from '../core/battle';
import { arenaDay } from '../core/arena';
import type { PowerCheck } from '../core/powerCheck';
import { checkBattle } from '../core/powerCheck';
import { blockCheck } from './powerGate';
import type { Profile } from './profile';
import { summarizeFight, type FightSummary } from './battleSummary';
import { chooseNode, closeRun, finishBattle, floorNodes, leaveShop, maxStartBase, nodeBattle, SEGMENT, startRun, type BattleReport } from './tower';

/** sweep limits: per 06:00-Thai day, and seconds between two sweeps */
export const SWEEP = { perDay: 10, cooldownSec: 20 } as const;

export interface SweepSave { day: number; n: number; last: number }

export type SweepStop = 'cleared' | 'death' | 'wiped' | 'risk' | 'stuck';
export const STOP_TH: Record<SweepStop, string> = {
  cleared: 'กวาดครบทั้งช่วง — ของทั้งหมดเข้าคลังแล้ว',
  death: 'หยุดกวาด — มีอัศวินล้มในการต่อสู้ (ตายถาวร) การปีนยังเปิดอยู่: ไปต่อเองหรือถอนตัว',
  wiped: 'ทีมถูกกวาดล้าง — การปีนจบลง',
  risk: 'หยุดกวาดก่อนการต่อสู้ถัดไป — แถบพลังไม่เป็นสีเขียว (HP ลดลง) การปีนยังเปิดอยู่: ไปต่อเองหรือถอนตัว',
  stuck: 'หยุดกวาด — ชั้นนี้ไม่มีเส้นทางที่กวาดได้ เลือกเองต่อ',
};

export interface SweepResult {
  ok: boolean;
  msg: string;
  base: number;
  fights: FightSummary[];
  reports: BattleReport[];
  /** non-fight floors resolved by rule ("ชั้น 4: จุดพัก ฟื้น HP 40%") */
  passed: string[];
  stop?: SweepStop;
  /** the fight the sweep refused to enter (stop 'risk') */
  risk?: { floor: number; check: PowerCheck };
  /** the climb is still open (the player takes over on the map) */
  runOpen: boolean;
  /** relief kit message after a wipe (profile.reliefIfNeeded) */
  relief?: string;
}

const sweepSave = (p: Profile): SweepSave => (p.sweep ??= { day: 0, n: 0, last: 0 });
/** sweeps left today (06:00 Thai) */
export function sweepsLeft(p: Profile, now: number): number {
  const s = p.sweep;
  return !s || s.day !== arenaDay(now) ? SWEEP.perDay : Math.max(0, SWEEP.perDay - s.n);
}

/** why the block at `base` cannot be swept now (undefined = it can) */
export function sweepBlock(p: Profile, base: number, now: number): string | undefined {
  if (p.run) return 'กำลังปีนหอคอยอยู่ — จบการปีนก่อน';
  if (!Number.isInteger(base) || base < 0 || base % SEGMENT !== 0) return 'ชั้นเริ่มต้นไม่ถูกต้อง';
  if (base + SEGMENT > p.stats.highestFloor || base > maxStartBase(p)) return `กวาดได้เฉพาะช่วงที่พิชิตบอสใหญ่ชั้น ${base + SEGMENT} แล้ว`;
  if (sweepsLeft(p, now) <= 0) return `กวาดชั้นได้วันละ ${SWEEP.perDay} ครั้ง — ได้ใหม่เวลา 06:00`;
  const last = p.sweep?.last ?? 0;
  if (now - last < SWEEP.cooldownSec * 1000 && now >= last) return `รออีก ${Math.ceil((SWEEP.cooldownSec * 1000 - (now - last)) / 1000)} วินาทีก่อนกวาดครั้งถัดไป`;
  const bc = blockCheck(p, base);
  if (!bc.worst) return 'จัดทีมอย่างน้อย 1 คนที่พร้อมรบ';
  if (bc.worst.check.band !== 'green') return `แถบพลังของช่วงนี้ยังไม่เป็นสีเขียว (ศึกที่ยากที่สุด: ชั้น ${bc.worst.floor} พลัง ${bc.worst.check.team.toLocaleString('en-US')} / แนะนำ ${bc.worst.check.need.toLocaleString('en-US')})`;
  return undefined;
}

/** start: limits counted, the climb begun (the same startRun as the gate button) */
export function sweepBegin(p: Profile, base: number, now: number): SweepResult {
  const r: SweepResult = { ok: false, msg: '', base, fights: [], reports: [], passed: [], runOpen: false };
  const why = sweepBlock(p, base, now);
  if (why) { r.msg = why; return r; }
  const s = sweepSave(p);
  const day = arenaDay(now);
  if (s.day !== day) { s.day = day; s.n = 0; }
  s.n++; s.last = now;
  const e = startRun(p, base);
  if (e) { r.msg = e; return r; }
  r.ok = true; r.runOpen = true;
  return r;
}

/**
 * Walk the open climb up to its next fight: non-fight floors are resolved by rule. Returns the battle state the
 * caller must run to its end (then call sweepSettle), or undefined when the sweep has stopped (r.stop set).
 */
export function sweepNext(p: Profile, r: SweepResult): BattleState | undefined {
  for (let guard = 0; guard < 3 * SEGMENT; guard++) {
    const run = p.run;
    if (!run || run.done) { r.runOpen = !!run && !run.done; r.stop ??= 'cleared'; return undefined; }
    const nodes = floorNodes(run);
    const fight = nodes.findIndex(n => n.kind === 'battle');
    const boss = nodes.findIndex(n => n.kind === 'boss');
    const at = fight >= 0 ? fight : boss;
    if (at >= 0) {
      const check = checkBattle(nodeBattle(p, run, nodes[at]));
      if (check.band !== 'green') { r.stop = 'risk'; r.risk = { floor: run.floor, check }; r.runOpen = true; return undefined; }
      const e = chooseNode(p, at);
      if (e || !run.battle) { r.stop = 'stuck'; r.runOpen = true; return undefined; }
      return run.battle.state;
    }
    const rest = nodes.findIndex(n => n.kind === 'rest');
    const shop = nodes.findIndex(n => n.kind === 'shop');
    const floor = run.floor;
    if (rest >= 0) { chooseNode(p, rest); r.passed.push(`ชั้น ${floor}: จุดพัก ฟื้น HP 40%`); continue; }
    if (shop >= 0) { chooseNode(p, shop); leaveShop(p); r.passed.push(`ชั้น ${floor}: ผ่านพ่อค้าวิญญาณ (ไม่ซื้อ)`); continue; }
    r.stop = 'stuck'; r.runOpen = true;
    return undefined;
  }
  r.stop = 'stuck'; r.runOpen = !!p.run && !p.run.done;
  return undefined;
}

/** settle the fight sweepNext opened with its finished state (the real finishBattle); false = the sweep stops */
export function sweepSettle(p: Profile, r: SweepResult, final: BattleState, now?: number): boolean {
  const run = p.run!;
  const b = run.battle!;
  b.state = final;
  const sum = summarizeFight(final, b.floor, b.node.kind);
  const rep = finishBattle(p, { now, sweep: true }); // `now` decides the farm counter's day (game/farm.ts); undefined = the tower clock
  r.fights.push(sum);
  r.reports.push(rep);
  if (rep.runOver === 'wiped') { r.stop = 'wiped'; return false; }
  if (rep.fallen.length) { r.stop = 'death'; r.runOpen = !p.run?.done; return false; }
  if (rep.runOver === 'cleared') { r.stop = 'cleared'; return false; }
  return true;
}

/** a finished climb is closed right away (as the "กลับฐาน" button does); a stopped one stays open */
export function sweepEnd(p: Profile, r: SweepResult): SweepResult {
  if (p.run?.done) { r.relief = closeRun(p); r.runOpen = false; } else r.runOpen = !!p.run;
  r.msg = STOP_TH[r.stop ?? 'stuck'];
  return r;
}

/** run one tower fight to its end in place (tower fights end by FIGHT_LIMIT: the same end as server/src/verify.ts runToEnd) */
export const runFight = (s: BattleState): BattleState => { simulate(s); return s; };

/** the whole sweep with a synchronous fight runner (offline, tests, and the server's settle step with its cached results) */
export function sweepSync(p: Profile, base: number, now: number, fight: (s: BattleState) => BattleState): SweepResult {
  const r = sweepBegin(p, base, now);
  if (!r.ok) return r;
  for (let s = sweepNext(p, r); s; s = sweepSettle(p, r, fight(s), now) ? sweepNext(p, r) : undefined) { /* one fight per turn */ }
  return sweepEnd(p, r);
}

/** the same with an async runner (the UI yields between fights; the server's pre step uses its worker pool) */
export async function sweepAsync(p: Profile, base: number, now: number, fight: (s: BattleState) => Promise<BattleState>): Promise<SweepResult> {
  const r = sweepBegin(p, base, now);
  if (!r.ok) return r;
  for (let s = sweepNext(p, r); s; s = sweepSettle(p, r, await fight(s), now) ? sweepNext(p, r) : undefined) { /* one fight per turn */ }
  return sweepEnd(p, r);
}
