/**
 * SQLite (better-sqlite3) in WAL mode. One file, one process, synchronous queries: the
 * simplest thing that is reliable on a single small VPS. Schema changes are append-only
 * migrations tracked with PRAGMA user_version.
 */
import Database from 'better-sqlite3';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

export type DB = Database.Database;

/** append only — never edit a migration that has shipped */
export const MIGRATIONS: string[] = [
  // 1: accounts, sessions, transfer codes, cloud saves
  `
  CREATE TABLE accounts (
    id          TEXT PRIMARY KEY,
    kind        TEXT NOT NULL DEFAULT 'guest',   -- guest | linked (after email/Google/LINE is attached)
    created_at  INTEGER NOT NULL,
    last_seen   INTEGER NOT NULL,
    banned      INTEGER NOT NULL DEFAULT 0
  );
  -- seam for later login methods: one row per (provider, subject). Guests have none.
  CREATE TABLE identities (
    provider    TEXT NOT NULL,                   -- 'email' | 'google' | 'line' (not implemented in stage 1)
    subject     TEXT NOT NULL,                   -- provider's stable user id / normalised email
    account_id  TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    created_at  INTEGER NOT NULL,
    PRIMARY KEY (provider, subject)
  );
  CREATE INDEX identities_account ON identities(account_id);
  CREATE TABLE sessions (
    token_hash  TEXT PRIMARY KEY,                -- sha256(token); the token itself is never stored
    account_id  TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    created_at  INTEGER NOT NULL,
    last_used   INTEGER NOT NULL,
    expires_at  INTEGER NOT NULL
  );
  CREATE INDEX sessions_account ON sessions(account_id);
  CREATE INDEX sessions_expires ON sessions(expires_at);
  CREATE TABLE transfer_codes (
    code_hash   TEXT PRIMARY KEY,                -- HMAC(secret, code)
    account_id  TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    created_at  INTEGER NOT NULL,
    expires_at  INTEGER NOT NULL,
    used_at     INTEGER
  );
  CREATE INDEX transfer_account ON transfer_codes(account_id);
  CREATE TABLE saves (
    account_id  TEXT PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
    rev         INTEGER NOT NULL,
    schema      INTEGER NOT NULL,
    data        TEXT NOT NULL,
    size        INTEGER NOT NULL,
    updated_at  INTEGER NOT NULL,
    -- denormalised for future leaderboards / support tooling (not trusted, see docs/ONLINE_ROADMAP_TH.md)
    highest_floor INTEGER NOT NULL DEFAULT 0
  );
  -- the last few revisions per account, so support can roll a player back
  CREATE TABLE save_history (
    account_id  TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    rev         INTEGER NOT NULL,
    data        TEXT NOT NULL,
    updated_at  INTEGER NOT NULL,
    PRIMARY KEY (account_id, rev)
  );
  `,
];

export function migrate(db: DB): { from: number; to: number } {
  const from = db.pragma('user_version', { simple: true }) as number;
  for (let v = from; v < MIGRATIONS.length; v++) {
    db.transaction(() => {
      db.exec(MIGRATIONS[v]);
      db.pragma(`user_version = ${v + 1}`);
    })();
  }
  return { from, to: MIGRATIONS.length };
}

export function openDb(dataDir: string | ':memory:'): DB {
  let db: DB;
  if (dataDir === ':memory:') db = new Database(':memory:');
  else {
    mkdirSync(dataDir, { recursive: true });
    db = new Database(join(dataDir, 'fateknight.sqlite3'));
    db.pragma('journal_mode = WAL');
  }
  db.pragma('synchronous = NORMAL'); // safe with WAL: a power cut can lose the last commit, never corrupt
  db.pragma('foreign_keys = ON');
  db.pragma('busy_timeout = 5000');
  migrate(db);
  return db;
}
