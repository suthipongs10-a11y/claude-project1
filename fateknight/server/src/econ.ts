/**
 * Shared bookkeeping of the player economy (mail, market, buy orders, hire board; docs/MARKET_TH.md).
 *
 * The invariant every module here keeps, for every asset (each resource key, each stone family, each rarity stone and
 * every item by content):
 *
 *   sum over profiles + open holds + unclaimed mail + sinks - faucets   is constant
 *
 * Sinks take value out of circulation (fees, attachments of mail that expired unclaimed); faucets put value in from
 * outside any profile (the team's system mail, the reward of a writ a mercenary completed). Both are kept as totals so
 * tests/economy.test.ts can check the books after thousands of random operations.
 */
import type { DB } from './db.js';
import type { Assets } from './escrow.js';
import { addCounts } from './escrow.js';

export const emptyAssets = (): Assets => ({ res: {}, items: [], stones: {}, rarityStones: {} });
export const isEmptyAssets = (a: Assets | undefined | null) =>
  !a || (!Object.keys(a.res ?? {}).length && !(a.items ?? []).length && !Object.keys(a.stones ?? {}).length && !Object.keys(a.rarityStones ?? {}).length);

/** every resource key a profile has (game/profile.ts Resources): what mail may ever credit */
export const RES_KEYS = ['gold', 'shards', 'crystals', 'expCrystals', 'ore', 'legacy', 'recallSeals', 'fateStones', 'bossCore',
  'oreRare', 'oreStar', 'smithCharm', 'arenaCoin', 'arenaTicket'] as const;
export const isResKey = (k: string) => (RES_KEYS as readonly string[]).includes(k);

/** a sink / faucet total: resources, stones, rarity stones as counts; items by count (their content is in the ledger) */
interface Book { res: Record<string, number>; stones: Record<string, number>; rarityStones: Record<string, number>; items: number }
const parseBook = (s: string | undefined): Book => {
  const b = s ? JSON.parse(s) as Partial<Book> : {};
  return { res: b.res ?? {}, stones: b.stones ?? {}, rarityStones: b.rarityStones ?? {}, items: b.items ?? 0 };
};
function addBook(db: DB, table: 'sinks' | 'faucets', name: string, a: Assets) {
  if (isEmptyAssets(a)) return;
  const row = db.prepare(`SELECT assets FROM ${table} WHERE name = ?`).get(name) as { assets: string } | undefined;
  const b = parseBook(row?.assets);
  addCounts(b.res, a.res);
  addCounts(b.stones, a.stones);
  addCounts(b.rarityStones, a.rarityStones);
  b.items += a.items.length;
  db.prepare(`INSERT OR REPLACE INTO ${table} (name, assets) VALUES (?, ?)`).run(name, JSON.stringify(b));
}
/** value leaves circulation (never the escrow's 'fees' sink, which keeps its older resources-only shape) */
export const toSink = (db: DB, name: 'market_fee' | 'hire_fee' | 'mail_expired' | 'hire_forfeit_over_cap' | 'room_fee' | 'room_forfeit_over_cap', a: Assets) => addBook(db, 'sinks', name, a);
/** value enters circulation from outside any profile */
export const fromFaucet = (db: DB, name: 'admin_mail' | 'coupon' | 'quest_reward' | 'shop_order' | 'login_reward' | 'pass_reward', a: Assets) => addBook(db, 'faucets', name, a);

/** the economy's fee: 5% of a gold amount, rounded down, at least 1 (never more than the amount itself) */
export const FEE = { pct: 0.05, min: 1 } as const;
export const feeOf = (gold: number) => Math.min(gold, Math.max(FEE.min, Math.floor(gold * FEE.pct)));

export const gold = (n: number): Assets => ({ res: n > 0 ? { gold: n } : {}, items: [], stones: {}, rarityStones: {} });

/** is this account banned (it cannot reach the API, but its listings / orders / jobs are still on the boards) */
export const isBanned = (db: DB, account: string) => !!db.prepare('SELECT banned FROM accounts WHERE id = ?').pluck().get(account);
/** the account has a server-owned profile (the economy is for online-authority profiles only) */
export const hasProfile = (db: DB, account: string) => !!db.prepare('SELECT 1 FROM profiles WHERE account_id = ?').get(account);
