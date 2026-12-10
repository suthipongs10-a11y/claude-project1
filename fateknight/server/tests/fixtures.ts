/**
 * Game-state fixtures built with the game's own functions (shared by tests and scripts/bench.ts).
 */
import { ITEMS, META, P, Q, RNG, T } from '../src/shared.js';
import type { Profile } from '../src/shared.js';

/** a played save: 33 knights, the best five at `level` in the formation with gear of the floor's tier */
export function veteran(seed: string, floor: number, level = Math.max(1, Math.min(META.LEVEL_CAP, floor))): Profile {
  const p = P.newProfile(seed);
  p.rosterCap = 40;
  p.res.shards += 3000;
  for (let i = 0; i < 3; i++) P.summon(p, 10);
  for (const k of p.roster) while (k.level < level) META.grantExp(k, META.expToNext(k.level) - k.xp);
  const best = [...p.roster].sort((a, b) => b.rarity - a.rarity || a.uuid.localeCompare(b.uuid)).slice(0, 5);
  best.sort((a, b) => +(P.knight(p, a.uuid)!.classId > P.knight(p, b.uuid)!.classId) - 0.5);
  p.formation = best.map(k => k.uuid);
  let n = 0;
  for (const k of best) {
    for (const slot of ITEMS.SLOTS) {
      const it = ITEMS.rollItem(new RNG.Rng(RNG.seedState(`${seed}|gear|${n}`)), `gx${n++}`, Math.max(1, floor), 'elite', slot);
      if (!ITEMS.canEquip(k.classId, it)) continue;
      p.items.push(it);
      P.equip(p, k.uuid, it.id);
    }
  }
  p.stats.highestFloor = floor;
  p.stats.runs = Math.max(1, Math.ceil(floor / 3));
  p.stats.clears = Math.floor(floor / 10);
  p.res.gold = 2000 + 100 * floor;
  p.res.ore = 50 + 5 * floor;
  return p;
}

/** start a run on the stretch holding `floor` and open the fight at that floor (kind: battle / elite / boss) */
export function towerFight(p: Profile, floor: number, which: 'battle' | 'boss' = 'battle') {
  const base = Math.floor((floor - 1) / T.SEGMENT) * T.SEGMENT;
  const err = T.startRun(p, base);
  if (err) throw new Error(err);
  const run = p.run!;
  run.floor = floor;
  const nodes = T.floorNodes(run);
  const idx = nodes.findIndex(n => n.kind === which || (which === 'battle' && (n.kind === 'battle' || n.kind === 'elite')));
  const e = T.chooseNode(p, Math.max(0, idx));
  if (e) throw new Error(e);
  if (!run.battle) throw new Error(`no battle at floor ${floor}`);
  return run.battle.state;
}

/** accept the first board writ and start its battle (owner = fighter = this save) */
export function questFight(p: Profile, now: number) {
  Q.refreshQuests(p, now);
  const q = Q.questSave(p);
  for (const w of q.board!.writs) {
    if (!Q.acceptWrit(p, w.id, now).ok) continue;
    Q.autoQuestTeam(p, Q.writOf(p, w.id)!);
    const r = Q.startQuest(p, p, w.id, now);
    if (r.ok) return q.battle!.state;
  }
  throw new Error('no quest could start');
}
