/**
 * กระดานอันดับหอคอย offline: there is no other player without a server, so the board shows the player among the
 * arena's generated players (core/arena.ts ladder: deterministic per save and season), and the UI labels it as an
 * offline sample. Their floors follow their arena rating. Pure (tests/hubUi.test.ts).
 */
import { arenaName, botSnap, ladder, seasonOf } from '../core/arena';
import { CLASSES } from '../core/data';
import type { BoardReply, TowerRow } from '../net/social';
import type { Profile } from './profile';

/** the offline sample: the player among the arena's generated players (deterministic per save and season) */
export function offlineBoard(p: Profile, now = Date.now()): BoardReply {
  const season = seasonOf(now);
  const bots = ladder(p.seed, season);
  const rows: TowerRow[] = bots.map((b, i) => ({
    rank: 0, id: b.id, name: b.name,
    floor: Math.max(1, Math.round(2 + ((b.rating - 750) / 1900) * 78)),
    at: now - 3_600_000 * (1 + ((i * 7919) % 500)),
  }));
  const strongest = [...p.roster].sort((a, b) => b.level - a.level || b.rarity - a.rarity)[0];
  const me: TowerRow = {
    rank: 0, id: 'me', name: p.arena?.name ?? arenaName(p.seed), floor: p.stats.highestFloor, at: now, you: true,
    ...(strongest ? { knight: { classId: strongest.classId, rarity: strongest.rarity, level: strongest.level, name: strongest.name } } : {}),
  };
  const all = [...rows, ...(me.floor > 0 ? [me] : [])].sort((a, b) => b.floor - a.floor || a.at - b.at);
  all.forEach((r, i) => { r.rank = i + 1; });
  for (const r of all.slice(0, 3)) {
    if (r.you || r.knight) continue;
    const s = botSnap(`${p.seed}|${r.id}`, bots.find(b => b.id === r.id)!.rating);
    const k = [...s.m].sort((a, b) => b.k.level - a.k.level || b.k.rarity - a.k.rarity)[0]?.k;
    if (k) r.knight = { classId: k.classId, rarity: k.rarity, level: k.level, name: CLASSES[k.classId]?.nameTh ?? '' };
  }
  return { at: now, top: all.slice(0, 50), me: me.floor > 0 ? all.find(r => r.you)! : null };
}

