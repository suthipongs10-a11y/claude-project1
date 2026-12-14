/**
 * Battle verification: the server re-runs a fight it issued itself, from the initial state it stored
 * (its own seed, its own copy of the party), with the game's own tick functions. Battles are fully
 * automatic (no player input reaches the sim), so the outcome depends on nothing the client sends; the
 * client's claim is only compared, for the abuse signals. Rewards always come from the server's run.
 */
import { B, CO, FF, QB } from './shared.js';
import type { BattleState } from './shared.js';

export type BattleKind = 'tower' | 'quest' | 'training';

/** what a client reports about the end of a fight (all of it optional except the result) */
export interface Claim {
  result: 'win' | 'loss';
  /** game seconds when it ended */
  time?: number;
  /** player-side units at the end */
  units?: { id: string; hp: number; alive: boolean }[];
}
export interface Summary { result: 'win' | 'loss'; ticks: number; time: number; units: { id: string; hp: number; alive: boolean }[] }

/** hard stop far beyond any legal fight (150 s tower limit; quests with waves run longer) */
const MAX_TICKS = 60 * 60 * 20;

/** run a battle state (a fresh copy) to its end and return the final state */
export function runToEnd(initial: BattleState): BattleState {
  const s = structuredClone(initial);
  const quest = QB.isQuestBattle(s);
  // an iso field fight (the PvP duel, core/field/duel.ts) runs on the field's own tick; a quest fought on the field
  // (the escort, core/field/escort.ts) is a quest first: questTick runs the field's tick inside its own rules
  const field = FF.isField(s);
  // a Colosseum fight keeps the role-score bookkeeping (CO.coloTick = the field's tick + counters that only write s.colo)
  const colo = field && !!(s as { colo?: unknown }).colo;
  for (let i = 0; i < MAX_TICKS && s.phase !== 'done'; i++) {
    if (quest) QB.questTick(s); else if (colo) CO.coloTick(s as never); else if (field) FF.fieldTick(s as never); else B.tick(s);
  }
  if (s.phase !== 'done') throw new Error('battle did not end');
  return s;
}

export function summarize(s: BattleState): Summary {
  return {
    result: s.result === 'win' ? 'win' : 'loss',
    ticks: Math.round(s.time / B.DT),
    time: Math.round(s.time * 100) / 100,
    units: s.units.filter(u => u.side === 'p').map(u => ({ id: u.id, hp: Math.round(u.hp), alive: u.alive })),
  };
}

/** differences between a claim and the server's run (empty = they agree) */
export function compare(claim: Claim, server: Summary): string[] {
  const out: string[] = [];
  if (claim.result !== server.result) out.push(`result ${claim.result} != ${server.result}`);
  if (claim.time !== undefined && Math.abs(claim.time - server.time) > 0.05) out.push(`time ${claim.time} != ${server.time}`);
  if (claim.units) {
    const by = new Map(server.units.map(u => [u.id, u]));
    for (const u of claim.units) {
      const s = by.get(u.id);
      if (!s) { out.push(`unknown unit ${u.id}`); continue; }
      if (s.alive !== u.alive) out.push(`${u.id} alive ${u.alive} != ${s.alive}`);
      else if (Math.abs(s.hp - Math.round(u.hp)) > 1) out.push(`${u.id} hp ${Math.round(u.hp)} != ${s.hp}`);
    }
  }
  return out.slice(0, 8);
}
