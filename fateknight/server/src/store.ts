/**
 * Authoritative profiles: one row per account, the game's Profile as JSON plus a revision number.
 * Every write is `UPDATE ... WHERE rev = <the rev it was based on>` inside a transaction, so two
 * writers can never both win (better-sqlite3 transactions are synchronous and serialised anyway).
 */
import { randomBytes } from 'node:crypto';
import type { DB } from './db.js';
import { KN, P, Q, RNG } from './shared.js';
import type { Profile } from './shared.js';
import { newSecretSeed } from './view.js';

export interface ProfileRow { rev: number; data: string; origin: string; created_at: number; updated_at: number }

export const loadRow = (db: DB, account: string) =>
  db.prepare('SELECT rev, data, origin, created_at, updated_at FROM profiles WHERE account_id = ?').get(account) as ProfileRow | undefined;

export function insertProfile(db: DB, account: string, p: Profile, origin: 'new' | 'import', now = Date.now()) {
  db.prepare('INSERT INTO profiles (account_id, rev, data, origin, created_at, updated_at, highest_floor) VALUES (?, 1, ?, ?, ?, ?, ?)')
    .run(account, JSON.stringify(p), origin, now, now, p.stats.highestFloor | 0);
}

/** write `p` as revision prevRev + 1; throws if someone else wrote in between */
export function saveProfile(db: DB, account: string, prevRev: number, p: Profile, now = Date.now()): number {
  const r = db.prepare('UPDATE profiles SET rev = ?, data = ?, updated_at = ?, highest_floor = ? WHERE account_id = ? AND rev = ?')
    .run(prevRev + 1, JSON.stringify(p), now, p.stats.highestFloor | 0, account, prevRev);
  if (r.changes !== 1) throw new Error('profile revision changed under a transaction');
  return prevRev + 1;
}

/** a fresh RNG state from the OS CSPRNG (never all zero: seedState hashes the input) */
export const freshRng = () => RNG.seedState(randomBytes(16).toString('hex'));

/** a brand-new game for an account: the offline starting save, with a server-secret seed */
export function newServerProfile(): Profile {
  const p = P.newProfile(newSecretSeed());
  p.rng = freshRng();
  return p;
}

/** bring a stored profile up to date before it is used or shown: old-save migration + the time-driven quest state */
export function normalise(p: Profile, now: number) {
  for (const k of p.roster) k.name = KN.heroName(k.classId, k.name);
  P.migrateProfile(p);
  Q.refreshQuests(p, now);
}
