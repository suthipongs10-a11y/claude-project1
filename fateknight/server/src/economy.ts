/**
 * One entry point for the economy's time-driven work (docs/MARKET_TH.md): mail past its date, listings and buy
 * orders past theirs, hire jobs whose mercenary timed out. app.ts runs it with the 15-minute housekeeping; the
 * board / mailbox reads run it too, so a quiet server still settles everything the first time someone looks.
 */
import type { DB } from './db.js';
import { mailHousekeeping } from './mail.js';

export function economyHousekeeping(db: DB, now: number) {
  return { mail: mailHousekeeping(db, now) };
}
