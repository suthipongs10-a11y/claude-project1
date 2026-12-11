/**
 * Effect bench (tester builds only, imported by tester.ts): watch fights between knights you name, as replays (the
 * save is not touched; the arena / brawl screens only switch to their log tab afterwards).
 *   __app.benchLane(['K001','K031',...5], ['K061',...5], 'seed')  — a 5 v 5 lane fight (both sides knights)
 *   __app.benchBrawl([['K001',...5], ... up to 8 teams], 'seed')   — an iso brawl (ศึกตะลุมบอน)
 *   __app.benchDuel(idsA, idsB, 'seed')                            — the iso gladiator duel
 *   __app.benchIso(floor, ids, 'seed', boss?)                      — the iso trial waves at a floor
 * A class id may carry a summon rarity, 'K051@6' (default 3): the knights' orbiting auras grow with it.
 * Used to look at the skill signatures in real fights and to measure them (docs/SKILL_FX_SIGNATURES_TH.md).
 */
import { CLASSES, ENEMIES } from '../core/data';
import { rollKnight } from '../core/knight';
import { Rng, seedState } from '../core/rng';
import { partyOfSnap, snapOf, type ArenaSnap } from '../core/arena';
import { isoBattle } from '../game/isoTrial';
import type { PartyMember } from '../core/battle';
import type { App } from './app';

/** `ids` are class ids, optionally with a summon rarity: 'K051@6' (default 3), e.g. to look at the knights' auras */
function snap(ids: string[], tag: string): ArenaSnap {
  const party: PartyMember[] = ids.map(s => s.split('@')).filter(([id]) => CLASSES[id]).slice(0, 5).map(([id, r], slot) => {
    const k = rollKnight(new Rng(seedState(`bench-${tag}-${id}`)), id, `${tag}-${slot}-${id}`, r === undefined ? 3 : Math.max(0, Math.min(7, Number(r) | 0)), 40);
    return { knight: { ...k, name: CLASSES[id].hero ?? CLASSES[id].name }, slot };
  });
  return snapOf(party);
}

export function benchLane(app: App, a: string[], b: string[], seed = 'bench') {
  const att = snap(a, 'a'), def = snap(b, 'b');
  app.launchArena({ id: 'bench', seed, att, def, you: 'att', replay: true,
    a: { id: 'bench-a', name: 'ทีมทดสอบ A', rating: 0, league: 0, power: att.power },
    d: { id: 'bench-b', name: 'ทีมทดสอบ B', rating: 0, league: 0, power: def.power } }, true);
}

export function benchBrawl(app: App, teams: string[][], seed = 'bench') {
  app.launchBrawl({ id: 'bench', seed, replay: true, teams: teams.map((ids, i) => {
    const s = snap(ids, `t${i}`);
    return { name: `ทีม ${i + 1}`, power: s.power, kind: i === 0 ? 'you' : 'bot', snap: s };
  }) }, true);
}

/** the iso gladiator duel (ลานประลองกลาดิเอเตอร์) between two named teams, as a replay */
export function benchDuel(app: App, a: string[], b: string[], seed = 'bench') {
  const att = snap(a, 'a'), def = snap(b, 'b');
  app.launchIsoPvp({ id: 'bench', seed, att, def, you: 'att', replay: true, stake: 0,
    a: { id: 'bench-a', name: 'ทีมทดสอบ A', rating: 0, league: 0, power: att.power },
    d: { id: 'bench-b', name: 'ทีมทดสอบ B', rating: 0, league: 0, power: def.power } }, true);
}

/** the iso trial waves (ลานประลอง ทดลอง) at `floor` with a named team and a fixed seed (read only, like launchIso) */
export function benchIso(app: App, floor: number, ids: string[], seed = 'bench', boss = false) {
  const party = partyOfSnap(snap(ids, 'p'));
  const st = isoBattle(party, floor, seed, { boss });
  const host = app as unknown as { isoFight?: object; closeModal(): void; root: HTMLElement; switchScene(k: string, d: object): void };
  host.isoFight = { st, floor, boss };
  host.closeModal();
  host.root.classList.add('hidden');
  host.switchScene('iso', { state: st, sheets: [...new Set(st.field.waves.flatMap(w => w.groups.flatMap(g => g.ids.map(id => ENEMIES[id].sprite))))],
    title: `ลานประลอง (ทดสอบเอฟเฟกต์) • ชั้น ${floor}`, sub: 'ไม่มีผลกับเซฟ' });
}
