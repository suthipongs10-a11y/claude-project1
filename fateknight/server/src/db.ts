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
  // 2: server-authoritative profiles, append-only ledger, idempotency, escrow holds, abuse signals, bans
  `
  ALTER TABLE accounts ADD COLUMN ban_reason TEXT;
  ALTER TABLE accounts ADD COLUMN banned_at INTEGER;
  ALTER TABLE accounts ADD COLUMN ip_hash TEXT;      -- HMAC of the IP the account was created from
  CREATE INDEX accounts_ip ON accounts(ip_hash, created_at);

  -- the authoritative game state: the same Profile object the client uses, plus server-only secrets
  -- inside it (seed, rng) that are never sent to the client (see src/view.ts)
  CREATE TABLE profiles (
    account_id    TEXT PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
    rev           INTEGER NOT NULL,
    data          TEXT NOT NULL,
    origin        TEXT NOT NULL,                 -- 'new' | 'import'
    created_at    INTEGER NOT NULL,
    updated_at    INTEGER NOT NULL,
    highest_floor INTEGER NOT NULL DEFAULT 0
  );

  -- every state change (and every rejected command) of every account; never updated or deleted.
  -- No foreign key on purpose: the audit trail outlives a deleted account.
  CREATE TABLE ledger (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    ts          INTEGER NOT NULL,
    account_id  TEXT NOT NULL,
    cmd         TEXT NOT NULL,                   -- command name, or import / hold / release / transfer / admin:*
    args        TEXT,                            -- JSON (as received, after validation)
    ok          INTEGER NOT NULL,
    rev_before  INTEGER,
    rev_after   INTEGER,
    res_before  TEXT,                            -- JSON {res, stones, rarityStones} before
    res_after   TEXT,                            -- ... and after (null when nothing changed)
    items_in    TEXT,                            -- JSON array of item ids that appeared
    items_out   TEXT,                            -- ... and disappeared
    knights_in  TEXT,
    knights_out TEXT,
    ref         TEXT,                            -- escrow hold id / battle id / import fingerprint
    ip_hash     TEXT,
    idem_key    TEXT,
    note        TEXT
  );
  CREATE INDEX ledger_account ON ledger(account_id, id);
  CREATE INDEX ledger_ref ON ledger(ref);
  CREATE TRIGGER ledger_no_update BEFORE UPDATE ON ledger BEGIN SELECT RAISE(ABORT, 'ledger is append-only'); END;
  CREATE TRIGGER ledger_no_delete BEFORE DELETE ON ledger BEGIN SELECT RAISE(ABORT, 'ledger is append-only'); END;

  -- a retried request (same Idempotency-Key) gets the stored answer instead of running again
  CREATE TABLE idempotency (
    account_id  TEXT NOT NULL,
    key         TEXT NOT NULL,
    cmd         TEXT NOT NULL,
    args_hash   TEXT NOT NULL,
    status      INTEGER NOT NULL,
    response    TEXT NOT NULL,
    created_at  INTEGER NOT NULL,
    PRIMARY KEY (account_id, key)
  );
  CREATE INDEX idempotency_created ON idempotency(created_at);

  -- escrow: assets taken out of a profile and held for a deal (market listing, hire wage, ...)
  CREATE TABLE holds (
    id          TEXT PRIMARY KEY,
    account_id  TEXT NOT NULL,
    ref         TEXT NOT NULL,                   -- what it is for, e.g. 'market:listing:<id>'
    assets      TEXT NOT NULL,                   -- JSON {res, items, stones, rarityStones}
    status      TEXT NOT NULL,                   -- 'held' | 'released' | 'transferred'
    to_account  TEXT,
    fee         TEXT,                            -- JSON assets moved to the fee sink on transfer
    created_at  INTEGER NOT NULL,
    settled_at  INTEGER
  );
  CREATE INDEX holds_account ON holds(account_id, status);
  CREATE INDEX holds_ref ON holds(ref);
  -- fees leave circulation here (kept, so the books always balance)
  CREATE TABLE sinks (
    name        TEXT PRIMARY KEY,
    assets      TEXT NOT NULL
  );

  -- the start of each server-issued battle (too-fast results are a signal)
  CREATE TABLE battles (
    account_id  TEXT NOT NULL,
    kind        TEXT NOT NULL,                   -- 'tower' | 'quest' | 'training'
    started_at  INTEGER NOT NULL,
    PRIMARY KEY (account_id, kind)
  );

  -- abuse signals: log only, reviewed by the owner (npm run admin -- signals)
  CREATE TABLE signals (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    ts          INTEGER NOT NULL,
    account_id  TEXT,
    ip_hash     TEXT,
    kind        TEXT NOT NULL,
    detail      TEXT
  );
  CREATE INDEX signals_account ON signals(account_id, kind);
  CREATE INDEX signals_kind ON signals(kind, ts);

  CREATE TABLE ip_bans (
    ip_hash     TEXT PRIMARY KEY,
    reason      TEXT NOT NULL,
    created_at  INTEGER NOT NULL
  );

  -- one import per local save, ever (fingerprint of the save's own seed)
  CREATE TABLE imports (
    fingerprint TEXT PRIMARY KEY,
    account_id  TEXT NOT NULL,
    created_at  INTEGER NOT NULL
  );
  `,
  // 3: ledger retention (src/retention.ts). Rows stay append-only for everyone else; the daily backup job
  // may remove rows older than LEDGER_KEEP_DAYS, and only inside its own transaction, by putting the cutoff
  // in ledger_prune_gate (empty at all other times, so no other writer can ever delete a ledger row).
  `
  CREATE TABLE ledger_prune_gate (before_ts INTEGER NOT NULL);
  DROP TRIGGER ledger_no_delete;
  CREATE TRIGGER ledger_no_delete BEFORE DELETE ON ledger
    WHEN NOT EXISTS (SELECT 1 FROM ledger_prune_gate WHERE OLD.ts < before_ts)
    BEGIN SELECT RAISE(ABORT, 'ledger is append-only'); END;
  CREATE INDEX signals_ts ON signals(ts);
  `,
];

export function migrate(db: DB): { from: number; to: number } {
  const from = db.pragma('user_version', { simple: true }) as number;
  if (from === 0) setupNewFile(db);
  for (let v = from; v < MIGRATIONS.length; v++) {
    db.transaction(() => {
      db.exec(MIGRATIONS[v]);
      db.pragma(`user_version = ${v + 1}`);
    })();
  }
  return { from, to: MIGRATIONS.length };
}

/**
 * A brand-new file: let retention (retention.ts) give pages back a little at a time with PRAGMA
 * incremental_vacuum, never a full VACUUM. SQLite only allows this before the first table exists and
 * before the file switches to WAL, so call it right after opening; older files just reuse their free pages.
 */
export function setupNewFile(db: DB) {
  if ((db.pragma('user_version', { simple: true }) as number) === 0 && !db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table'").get()) {
    db.pragma('auto_vacuum = INCREMENTAL');
  }
}

export function openDb(dataDir: string | ':memory:'): DB {
  let db: DB;
  if (dataDir === ':memory:') db = new Database(':memory:');
  else {
    mkdirSync(dataDir, { recursive: true });
    db = new Database(join(dataDir, 'fateknight.sqlite3'));
    setupNewFile(db);
    db.pragma('journal_mode = WAL');
  }
  db.pragma('synchronous = NORMAL'); // safe with WAL: a power cut can lose the last commit, never corrupt
  db.pragma('foreign_keys = ON');
  db.pragma('busy_timeout = 5000');
  migrate(db);
  return db;
}
