/**
 * What the client may see of its own authoritative profile.
 *
 * The server profile carries two secrets the offline game keeps in the save:
 *  - `seed`: the account's key for every seeded roll (run seeds, shop stock, event outcomes, rarity-stone
 *    classes, quest boards, writ drops ...). Known to the client, all of those could be predicted.
 *  - `rng`: the profile RNG state (summons, fusion, item drops). The server also re-seeds it from the OS
 *    CSPRNG before every command (engine.ts), so even a leaked state is useless one command later.
 * The view replaces `rng` with zeros and every occurrence of the secret seed (it is embedded in run seeds,
 * writ owners and writ ids) with a stable public alias of the account. Incoming string arguments are mapped
 * back (alias -> seed) before the game functions see them.
 */
import { createHash, randomBytes } from 'node:crypto';
import type { Profile } from './shared.js';

/** secret seeds look like this; nothing else in a profile does (checked when the seed is created) */
export const newSecretSeed = () => 'srv-' + randomBytes(18).toString('base64url');
export const aliasOf = (accountId: string) => 'pub-' + createHash('sha256').update('alias:' + accountId).digest('base64url').slice(0, 16);

const swap = (s: string, from: string, to: string) => (from && s.includes(from) ? s.split(from).join(to) : s);

/** JSON of the client view of `p` (rng zeroed, secret seed replaced by the alias) */
export function viewJson(p: Profile, accountId: string): string {
  const json = JSON.stringify({ ...p, rng: [0, 0, 0, 0] });
  return swap(json, p.seed, aliasOf(accountId));
}
export const viewOf = (p: Profile, accountId: string): Profile => JSON.parse(viewJson(p, accountId));

/** any JSON-able value the client will see (command return values): same substitution */
export function redact<T>(v: T, p: Profile, accountId: string): T {
  if (v === undefined) return v;
  return JSON.parse(swap(JSON.stringify(v), p.seed, aliasOf(accountId)));
}

/** map client-supplied strings back to the real ids (alias -> secret seed), recursively */
export function unalias<T>(v: T, p: Profile, accountId: string): T {
  const a = aliasOf(accountId);
  const walk = (x: unknown): unknown => {
    if (typeof x === 'string') return swap(x, a, p.seed);
    if (Array.isArray(x)) return x.map(walk);
    if (x && typeof x === 'object') return Object.fromEntries(Object.entries(x).map(([k, y]) => [k, walk(y)]));
    return x;
  };
  return walk(v) as T;
}
