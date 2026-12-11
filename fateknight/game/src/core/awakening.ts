/**
 * ตื่นด้วยพลังซ้ำ (awakening with duplicates): a knight absorbs another knight of the same class
 * to gain an awakening star, up to 5. Each star is one concrete step; the whole ladder is worth about
 * one rarity step and no more. A rarity step is +10% of the class base stats (rarityBase) plus +5%
 * skill power, so awakening is built from the same two parts:
 *
 *   ★1 base stats +3%     ★2 base stats +3%     ★3 the ultimate hits, heals and shields 5% harder
 *   ★4 base stats +2%     ★5 the ultimate starts the battle 5% charged
 *
 * Tuned with mirrored spars (core/spar.ts) of identical teams (rolls 1.00, growth B) at Lv.2 / 5 /
 * 10 / 30 (`npm run balance -- awaken`): a ★5 team beats the same team without stars ~95-100% of
 * the time, and against the same team one rarity higher it wins at most about half (Lv.5 r1★5 vs r2
 * ~53%, less at higher levels). ★3 / ★5 were 8% / 10% before the balance pass: at Lv.2-5 that let a
 * ★5 team beat the next rarity 60-70% of the time.
 *
 * Base stats here mean what rarity multiplies (class base x the knight's own rolls), so like rarity
 * the gain matters most early and fades against level growth later. Checked against the battle sim
 * in tests/training.test.ts (a fully awakened team must not beat the same team one rarity higher).
 *
 * Pure data + Bonus math: the profile operations live in game/awaken.ts.
 */
import type { Bonus } from './battle';
import { CLASSES, type StatKey } from './data';

export const AWAKEN_MAX = 5;

export interface AwakenStep {
  star: number;
  /** what this star adds, as shown before committing */
  text: string;
  /** the more interesting stars (ultimate, opening energy) are flagged for the UI */
  special?: boolean;
  gold: number;
  fateStones: number;
  /** share of base stats added by this star */
  basePct?: number;
  ultPower?: number;
  startEnergy?: number;
}

export const AWAKEN_STEPS: AwakenStep[] = [
  { star: 1, text: 'ค่าพลังพื้นฐานทุกค่า +3%', gold: 200, fateStones: 0, basePct: 0.03 },
  { star: 2, text: 'ค่าพลังพื้นฐานทุกค่า +3%', gold: 400, fateStones: 0, basePct: 0.03 },
  { star: 3, text: 'ท่าไม้ตายแรงขึ้น 5% (ดาเมจ ฮีล และโล่) · สายอัญเชิญ: ท่าไม้ตายเรียกตำนานเพิ่ม', special: true, gold: 600, fateStones: 1, ultPower: 0.05 },
  { star: 4, text: 'ค่าพลังพื้นฐานทุกค่า +2%', gold: 800, fateStones: 1, basePct: 0.02 },
  { star: 5, text: 'เริ่มศึกด้วยพลังท่าไม้ตาย 5%', special: true, gold: 1000, fateStones: 2, startEnergy: 0.05 },
];

/** awakening stars of a knight (saves from before awakening existed have none) */
export const awakenOf = (k: { awaken?: number }) => Math.max(0, Math.min(AWAKEN_MAX, k.awaken ?? 0));

/** the step the next absorption would give (undefined at ★5) */
export const nextAwaken = (k: { awaken?: number }): AwakenStep | undefined => AWAKEN_STEPS[awakenOf(k)];

/** total base-stat share of the first n stars */
export const awakenBasePct = (n: number) => AWAKEN_STEPS.filter(s => s.star <= n).reduce((a, s) => a + (s.basePct ?? 0), 0);

interface AwakenKnight { classId: string; rolls: Record<StatKey, number>; awaken?: number }

/** add every star the knight has reached (or `stars` if given: previews) to its battle Bonus */
export function applyAwakening(b: Bonus, k: AwakenKnight, stars = awakenOf(k)) {
  const c = CLASSES[k.classId];
  const pct = awakenBasePct(stars);
  if (pct && c) {
    for (const s of Object.keys(c.base) as StatKey[]) b.stats[s] = (b.stats[s] ?? 0) + c.base[s] * (k.rolls[s] ?? 1) * pct;
  }
  for (const s of AWAKEN_STEPS) {
    if (s.star > stars) break;
    if (s.ultPower) { b.ultPower = (b.ultPower ?? 0) + s.ultPower; b.legend = true; }
    if (s.startEnergy) b.startEnergy += s.startEnergy;
  }
}
