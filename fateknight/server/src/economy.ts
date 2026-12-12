/**
 * One entry point for the economy's time-driven work (docs/MARKET_TH.md): mail past its date, listings and buy
 * orders past theirs, hire jobs whose mercenary timed out. app.ts runs it with the 15-minute housekeeping; the
 * board / mailbox reads run it too, so a quiet server still settles everything the first time someone looks.
 */
import type { DB } from './db.js';
import { mailHousekeeping } from './mail.js';
import { marketHousekeeping } from './market.js';
import { ordersHousekeeping } from './orders.js';
import { hireHousekeeping } from './hire.js';

export function economyHousekeeping(db: DB, now: number) {
  // listings first: what they hand back arrives as fresh mail
  const market = marketHousekeeping(db, now);
  const orders = ordersHousekeeping(db, now);
  const hire = hireHousekeeping(db, now);
  return { market, orders, hire, mail: mailHousekeeping(db, now) };
}
