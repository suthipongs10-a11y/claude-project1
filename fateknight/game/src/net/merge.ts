/**
 * Pure helpers for choosing between two copies of a save (this device vs. the server).
 * Rule: keep the one with more progress; the other one is kept as a local backup, never dropped.
 */

/** the parts of a profile we look at; everything optional so a damaged blob does not throw */
export interface SaveLike {
  uid?: number;
  roster?: { level?: number }[];
  stats?: { highestFloor?: number; clears?: number; runs?: number; summons?: number };
  train?: { fights?: number };
}

const n = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);

/** [highest floor reached, tower clears, overall activity]; compared left to right */
export function progressOf(p: SaveLike | null | undefined): [number, number, number] {
  if (!p || typeof p !== 'object') return [-1, -1, -1];
  const s = p.stats ?? {};
  const levels = Array.isArray(p.roster) ? p.roster.reduce((a, k) => a + n(k?.level), 0) : 0;
  // uid grows with every knight / item ever created: a good proxy for time played
  const activity = n(p.uid) + n(s.runs) + n(s.summons) + n(p.train?.fights) + levels;
  return [n(s.highestFloor), n(s.clears), activity];
}

/** > 0 when a has more progress than b, < 0 when less, 0 when equal */
export function compareProgress(a: SaveLike | null | undefined, b: SaveLike | null | undefined): number {
  const x = progressOf(a), y = progressOf(b);
  for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return x[i] - y[i];
  return 0;
}

/** which copy to keep when both changed since the last sync; ties go to the server (one truth across devices) */
export const pickWinner = (local: SaveLike | null | undefined, server: SaveLike | null | undefined): 'local' | 'server' =>
  compareProgress(local, server) > 0 ? 'local' : 'server';

export interface Backup { at: number; reason: string; floor: number; data: string }
export const BACKUP_KEY = 'fateknight_profile_backups';
export const BACKUP_MAX = 3;

/** newest first, at most BACKUP_MAX; a copy that is already kept is not stored twice (its first label stays) */
export function addBackup(list: Backup[], b: Backup, max = BACKUP_MAX): Backup[] {
  if (list.some(x => x.data === b.data)) return list;
  return [b, ...list].slice(0, max);
}
