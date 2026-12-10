/**
 * การ์ดสรุปหลังจบชั้น (floor-end summary card, docs/HUB_FEATURES_TH.md): per-knight numbers of a finished tower
 * fight and the fight's MVP, read from the battle's final state. Pure and presentation only: it reads the
 * counters the engine keeps (Unit.tally: damage dealt, healing, kills, and `taken`, damage taken) and never
 * changes a state, a report or a reward.
 *
 * MVP score = damage dealt + healing done + 0.5 × damage taken (MVP_WEIGHTS). Damage and healing count fully;
 * damage taken counts half, so a front-liner who soaked the boss for the team scores, but standing in the fire
 * alone does not beat the knight who ended the fight. A summoner's minions add their damage and kills to it.
 * Ties go to the earlier formation slot. A fallen knight can still be the MVP (shown with the cross).
 */
import type { BattleState } from '../core/battle';
import { emptyLoot, type Loot } from '../core/meta';
import type { BattleReport } from './tower';

export const MVP_WEIGHTS = { dmg: 1, heal: 1, taken: 0.5 } as const;

export interface KnightLine {
  uuid: string; name: string; classId: string; slot: number;
  dmg: number; taken: number; heal: number; kills: number;
  /** standing at the end of the fight */
  alive: boolean;
  score: number;
}
export interface FightSummary {
  floor: number;
  /** the map node fought (battle / elite / boss / recovery) */
  kind: string;
  won: boolean;
  /** game seconds */
  time: number;
  rows: KnightLine[];
  /** uuid of the MVP (undefined: nobody did anything, e.g. an instant wipe) */
  mvp?: string;
}

export const mvpScore = (r: Pick<KnightLine, 'dmg' | 'heal' | 'taken'>) => r.dmg * MVP_WEIGHTS.dmg + r.heal * MVP_WEIGHTS.heal + r.taken * MVP_WEIGHTS.taken;

/** the knights' lines of a finished battle (minions folded into their summoner) */
export function knightLines(s: BattleState): KnightLine[] {
  const rows: KnightLine[] = [];
  for (const u of s.units) {
    if (u.side !== 'p' || u.minion || !u.knightUuid) continue;
    const mine = s.units.filter(m => m.minion?.owner === u.id);
    const dmg = Math.round(u.tally.dmg + mine.reduce((a, m) => a + m.tally.dmg, 0));
    const kills = u.tally.kills + mine.reduce((a, m) => a + m.tally.kills, 0);
    const r = { uuid: u.knightUuid, name: u.name, classId: u.defId, slot: u.slot, dmg, taken: Math.round(u.tally.taken ?? 0), heal: Math.round(u.tally.heal), kills, alive: u.alive, score: 0 };
    r.score = Math.round(mvpScore(r));
    rows.push(r);
  }
  return rows.sort((a, b) => a.slot - b.slot);
}

/** the MVP of a set of lines: highest score, ties to the earlier slot; none when nobody scored */
export function mvpOf(rows: KnightLine[]): string | undefined {
  let best: KnightLine | undefined;
  for (const r of rows) if (r.score > 0 && (!best || r.score > best.score || (r.score === best.score && r.slot < best.slot))) best = r;
  return best?.uuid;
}

export function summarizeFight(s: BattleState, floor: number, kind: string): FightSummary {
  const rows = knightLines(s);
  return { floor, kind, won: s.result === 'win', time: Math.round(s.time * 10) / 10, rows, mvp: mvpOf(rows) };
}

/** several fights (a sweep) as one card: per-knight totals, summed loot / EXP / items, every death */
export interface Totals {
  fights: number; won: number; time: number;
  rows: KnightLine[];
  mvp?: string;
  loot: Loot;
  /** EXP per knight summed over the fights it survived (reports give EXP per surviving knight) */
  exp: number;
  items: number;
  levelUps: string[];
  fallen: BattleReport['fallen'];
  firstClear: boolean;
  floors: [number, number];
}

export function combine(fights: FightSummary[], reports: BattleReport[]): Totals {
  const by = new Map<string, KnightLine>();
  for (const f of fights) for (const r of f.rows) {
    const t = by.get(r.uuid);
    if (!t) { by.set(r.uuid, { ...r }); continue; }
    t.dmg += r.dmg; t.taken += r.taken; t.heal += r.heal; t.kills += r.kills; t.alive = r.alive;
  }
  const rows = [...by.values()].map(r => ({ ...r, score: Math.round(mvpScore(r)) })).sort((a, b) => a.slot - b.slot);
  // a knight who fell in an earlier fight is not in the later ones: their last line says alive=false already
  const loot = emptyLoot();
  for (const rep of reports) for (const k of Object.keys(rep.loot) as (keyof Loot)[]) loot[k] += rep.loot[k] ?? 0;
  return {
    fights: fights.length, won: fights.filter(f => f.won).length, time: Math.round(fights.reduce((a, f) => a + f.time, 0) * 10) / 10,
    rows, mvp: mvpOf(rows), loot,
    exp: reports.reduce((a, r) => a + r.exp, 0), items: reports.reduce((a, r) => a + r.items.length, 0),
    levelUps: reports.flatMap(r => r.levelUps), fallen: reports.flatMap(r => r.fallen), firstClear: reports.some(r => r.firstClear),
    floors: [fights[0]?.floor ?? 0, fights[fights.length - 1]?.floor ?? 0],
  };
}
