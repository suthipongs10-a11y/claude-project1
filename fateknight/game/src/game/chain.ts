/**
 * สู้ต่อเนื่อง (continuous fight): a tower climb of one fight per floor, no merchant, events or rest stops (tower.ts
 * chainMap). The climb is an ordinary run (RunState.chain = true) settled by the very same finishBattle, so rewards,
 * drops, EXP, the farm limiter, first-clear rewards, permadeath and the retreat penalty are the normal ones.
 *
 * The one rule that differs is the strength of the foes: every enemy of a chain fight (bosses included) is built
 * CHAIN.enemy stronger (max HP and attack). It is applied where the run builds the fight (tower.ts nodeBattle), so the
 * client, the server's re-simulation and the power bars (powerGate.ts, core/powerCheck.ts) all see the same enemies.
 * The bonus is announced in the confirm dialog (chainEnemyLine, built from CHAIN.enemy); the risk bars include it.
 *
 * Pure rules only (no clock, no randomness): the server imports this file through tower.ts.
 */
import type { BattleState } from '../core/battle';
import type { BattleReport, RunState } from './tower';

export const CHAIN = {
  /** enemy max HP, attack and magic attack bonus of a chain fight (0.08 = +8%) */
  enemy: 0.08,
  /** the client's pause between a won fight and the next one (seconds) */
  countdownSec: 3,
  /** a living climber under this share of max HP (or at Death's Door) pauses the chain */
  lowHp: 0.3,
} as const;

/** the confirm dialog's line about the foes, built from the constant */
export const chainEnemyLine = () => `ศัตรูในโหมดนี้แข็งแกร่งกว่าปกติเล็กน้อย (HP และพลังโจมตี +${Math.round(CHAIN.enemy * 100)}%)`;

/** make every enemy of a freshly built chain fight stronger (the party and the rest of the state are untouched) */
export function chainScale(s: BattleState): BattleState {
  const m = 1 + CHAIN.enemy;
  for (const u of s.units) {
    if (u.side !== 'e') continue;
    u.maxHp = Math.round(u.maxHp * m);
    u.hp = Math.round(u.hp * m);
    u.patk = Math.round(u.patk * m);
    u.matk = Math.round(u.matk * m);
  }
  return s;
}

/** why the chain must stop and ask the player after a fight (undefined: it may go on by itself); `risk` (the next fight's bar is red) is decided by the UI, which reads the bar */
export type ChainStop = 'over' | 'fallen' | 'camp' | 'low' | 'risk';
export const CHAIN_STOP_TH: Record<ChainStop, string> = {
  over: 'การปีนจบแล้ว',
  fallen: 'มีอัศวินล้มในศึกที่แล้ว — หยุดให้ตัดสินใจก่อน',
  camp: 'ถึงแคมป์ — กลับฐานพร้อมของที่ได้ หรือสู้ต่อ',
  low: 'มีอัศวินเลือดต่ำหรืออยู่ที่ประตูมรณะ — หยุดให้ตัดสินใจก่อน',
  risk: 'ศึกถัดไปเสี่ยงสูง — หยุดให้ตัดสินใจก่อน',
};

/** a living climber at Death's Door or under CHAIN.lowHp of max HP */
export const chainLow = (run: RunState) =>
  run.members.some(m => !m.fallen && (m.ddUsed || (m.hp !== undefined && !!m.maxHp && m.hp < m.maxHp * CHAIN.lowHp)));

export function chainStop(run: RunState | undefined, rep: BattleReport): ChainStop | undefined {
  if (rep.runOver || !run || run.done) return 'over';
  if (rep.fallen.length) return 'fallen';
  if (rep.camp) return 'camp';
  if (chainLow(run)) return 'low';
  return undefined;
}
