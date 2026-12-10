/**
 * Tester link `?gift=campfull`: a varied roster so the living camp (ui/camp.ts) can be tried on the live offline
 * site: knights from every family, every role and range, rarities from common to primordial, a few injured and
 * one badly hurt, and a formation if there is none. Uses its own seeded stream, never the save's (summon odds and
 * the pity counters are untouched); the camp is widened to fit. Remove with the other tester links before launch.
 */
import { CLASSES } from '../core/data';
import { rollKnight } from '../core/knight';
import { SUMMON_POOL } from '../core/meta';
import { Rng, seedState } from '../core/rng';
import { canFight, dexMark, nextId, toRec, type KnightRec, type Profile } from './profile';

export const GIFT_CAMP = { knights: 40 };

export function giftCamp(p: Profile): KnightRec[] {
  const r = new Rng(seedState(`${p.seed}|gift-camp|${p.uid}`));
  // one class per family first (so every family shows up), then any class
  const byFam = new Map<string, string[]>();
  for (const id of SUMMON_POOL) { const f = CLASSES[id].family; byFam.set(f, [...(byFam.get(f) ?? []), id]); }
  const picks = [...byFam.values()].map(ids => r.pick(ids));
  while (picks.length < GIFT_CAMP.knights) picks.push(r.pick(SUMMON_POOL));
  const ks: KnightRec[] = [];
  picks.forEach((cls, i) => {
    const u = r.next();
    const rarity = u < 0.3 ? 0 : u < 0.5 ? 1 : u < 0.66 ? 2 : u < 0.78 ? 3 : u < 0.87 ? 4 : u < 0.93 ? 5 : u < 0.97 ? 6 : 7;
    const k = toRec(p, rollKnight(r, cls, nextId(p, 'k'), rarity, r.int(1, 30)));
    if (i % 9 === 4) k.life = 'injured';
    if (i === 13) k.life = 'severe';
    p.roster.push(k);
    dexMark(p, k.classId, k.rarity);
    ks.push(k);
  });
  p.rosterCap = Math.max(p.rosterCap, p.roster.length);
  if (!p.formation.some(Boolean)) {
    const ready = ks.filter(canFight).slice(0, 5);
    ready.forEach((k, i) => { p.formation[i] = k.uuid; });
  }
  return ks;
}
