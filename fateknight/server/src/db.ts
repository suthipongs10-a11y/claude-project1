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
  // 4: the arena (src/arena.ts, docs/ARENA_DESIGN_TH.md). Ratings, defences and matches live here, not in the
  // profile JSON, because other players read them; the resources it pays (tickets, coins, gold ...) stay in the profile.
  `
  CREATE TABLE arena_players (
    account_id   TEXT PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
    pub          TEXT NOT NULL UNIQUE,            -- public id other players see ('p:' + random)
    name         TEXT NOT NULL,                   -- generated display name (no typed text)
    renames      INTEGER NOT NULL DEFAULT 0,
    rating       INTEGER NOT NULL,
    season       INTEGER NOT NULL,
    best         INTEGER NOT NULL DEFAULT 0,      -- best league index this season
    season_fights INTEGER NOT NULL DEFAULT 0,
    day          INTEGER NOT NULL,                -- arena day of the counters below (06:00 Thai)
    fights_today INTEGER NOT NULL DEFAULT 0,
    chest        INTEGER NOT NULL DEFAULT 0,      -- today's chest claimed
    refreshes    INTEGER NOT NULL DEFAULT 0,
    week         INTEGER NOT NULL,
    shop         TEXT NOT NULL DEFAULT '{}',      -- this week's purchases per item
    def_sheet    TEXT,                            -- JSON sheet of an explicit defence (NULL = the strongest team)
    def_hash     TEXT,                            -- arena_snaps.hash of the defence as attackers meet it
    power        INTEGER NOT NULL DEFAULT 0,      -- defence power (shown only)
    opps         TEXT NOT NULL DEFAULT '[]',      -- the three offered opponents
    opp_seq      INTEGER NOT NULL DEFAULT 0,
    season_claim TEXT,                            -- {season, league} waiting to be claimed
    fights       INTEGER NOT NULL DEFAULT 0,
    created_at   INTEGER NOT NULL,
    updated_at   INTEGER NOT NULL
  );
  CREATE INDEX arena_players_rating ON arena_players(rating);
  -- frozen teams (defences and attackers), shared by hash
  CREATE TABLE arena_snaps (
    hash        TEXT PRIMARY KEY,
    data        TEXT NOT NULL,
    created_at  INTEGER NOT NULL
  );
  CREATE TABLE arena_matches (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    attacker    TEXT NOT NULL,                    -- account id
    defender    TEXT NOT NULL,                    -- public id of a player, or a generated player's id
    def_account TEXT,                             -- account id of a real defender (NULL for generated ones)
    def_name    TEXT NOT NULL,
    season      INTEGER NOT NULL,
    day         INTEGER NOT NULL,
    seed        TEXT NOT NULL,                    -- server CSPRNG
    att_hash    TEXT NOT NULL,
    def_hash    TEXT NOT NULL,
    rating_a    INTEGER NOT NULL,
    rating_d    INTEGER NOT NULL,
    status      TEXT NOT NULL,                    -- pending | done | abandoned
    won         INTEGER,
    delta_a     INTEGER,
    delta_d     INTEGER,
    end_kind    TEXT,                             -- ko | time
    revenge_of  INTEGER,                          -- the lost defence this attack avenges (free of the pair limit)
    revenged    INTEGER NOT NULL DEFAULT 0,
    started_at  INTEGER NOT NULL,
    ended_at    INTEGER,
    verify_ms   INTEGER
  );
  CREATE INDEX arena_matches_attacker ON arena_matches(attacker, started_at);
  CREATE INDEX arena_matches_defender ON arena_matches(def_account, started_at);
  CREATE INDEX arena_matches_pair ON arena_matches(attacker, day, defender);
  CREATE INDEX arena_matches_pending ON arena_matches(status, started_at);
  -- generated players' rating changes this season (server-wide ladder)
  CREATE TABLE arena_bot_adj (
    season      INTEGER NOT NULL,
    bot         TEXT NOT NULL,
    adj         INTEGER NOT NULL,
    PRIMARY KEY (season, bot)
  );
  -- one row: the season every player row has been rolled to
  CREATE TABLE arena_season (
    id          INTEGER PRIMARY KEY CHECK (id = 1),
    season      INTEGER NOT NULL,
    rolled_at   INTEGER NOT NULL
  );
  `,
  // 5: the tower leaderboard and the world chat (src/social.ts, docs/HUB_FEATURES_TH.md)
  `
  -- highest tower floor WON ONLINE (server-verified fights only; an imported save starts at 0), first to reach it ranks higher
  CREATE TABLE tower_board (
    account_id  TEXT PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
    pub         TEXT NOT NULL UNIQUE,            -- public id other players see
    floor       INTEGER NOT NULL,
    reached_at  INTEGER NOT NULL,
    knight      TEXT,                            -- JSON {classId, rarity, level, name}: the strongest knight at that moment (podium)
    updated_at  INTEGER NOT NULL
  );
  CREATE INDEX tower_board_rank ON tower_board(floor DESC, reached_at ASC);
  CREATE TABLE chat_messages (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    ts          INTEGER NOT NULL,
    account_id  TEXT,                            -- NULL for system lines
    pub         TEXT,                            -- sender's public id (client block list)
    name        TEXT NOT NULL,
    league      INTEGER,                         -- arena league index when posted (badge), NULL = none
    text        TEXT NOT NULL,                   -- cleaned plain text (src/chatText.ts)
    kind        TEXT NOT NULL DEFAULT 'player',  -- player | system
    cid         TEXT,                            -- client message id: a retried post is stored once
    deleted_at  INTEGER,                         -- removed by an admin (clients drop it on their next poll)
    ip_hash     TEXT
  );
  CREATE INDEX chat_ts ON chat_messages(ts);
  CREATE INDEX chat_account ON chat_messages(account_id, ts);
  CREATE UNIQUE INDEX chat_cid ON chat_messages(account_id, cid) WHERE cid IS NOT NULL;
  CREATE INDEX chat_deleted ON chat_messages(deleted_at) WHERE deleted_at IS NOT NULL;
  CREATE TABLE chat_reports (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    ts          INTEGER NOT NULL,
    message_id  INTEGER NOT NULL,
    reporter    TEXT NOT NULL,
    reason      TEXT,
    -- a copy of what was reported (the message itself may be pruned or deleted before anyone looks)
    snapshot    TEXT NOT NULL,
    UNIQUE (message_id, reporter)
  );
  CREATE INDEX chat_reports_ts ON chat_reports(ts);
  CREATE TABLE chat_mutes (
    account_id  TEXT PRIMARY KEY,
    until       INTEGER NOT NULL,
    reason      TEXT NOT NULL,
    created_at  INTEGER NOT NULL
  );
  `,
  // 6: ลานประลองกลาดิเอเตอร์, the iso field's PvP form (src/isoArena.ts). Its own rating and matches; the name,
  // tickets, team snapshots (arena_snaps) and opponents' defence teams are the lane arena's.
  `
  CREATE TABLE iso_pvp_players (
    account_id   TEXT PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
    rating       INTEGER NOT NULL,
    season       INTEGER NOT NULL,
    best         INTEGER NOT NULL DEFAULT 0,
    day          INTEGER NOT NULL,
    fights_today INTEGER NOT NULL DEFAULT 0,
    wagers_today INTEGER NOT NULL DEFAULT 0,
    opps         TEXT NOT NULL DEFAULT '[]',
    opp_seq      INTEGER NOT NULL DEFAULT 0,
    fights       INTEGER NOT NULL DEFAULT 0,
    updated_at   INTEGER NOT NULL
  );
  CREATE INDEX iso_pvp_players_rating ON iso_pvp_players(season, rating);
  CREATE TABLE iso_pvp_matches (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    attacker    TEXT NOT NULL,
    defender    TEXT NOT NULL,                    -- public id of a player, or a generated player's id
    def_account TEXT,
    def_name    TEXT NOT NULL,
    season      INTEGER NOT NULL,
    day         INTEGER NOT NULL,
    seed        TEXT NOT NULL,                    -- server CSPRNG
    att_hash    TEXT NOT NULL,                    -- arena_snaps
    def_hash    TEXT NOT NULL,
    rating_a    INTEGER NOT NULL,
    rating_d    INTEGER NOT NULL,
    stake       INTEGER NOT NULL DEFAULT 0,       -- arena coins taken at the start (the house matches it 1:1)
    status      TEXT NOT NULL,                    -- pending | done | abandoned
    won         INTEGER,
    delta_a     INTEGER,
    injured     TEXT,                             -- JSON uuids of the attacker's knights left injured
    end_kind    TEXT,
    started_at  INTEGER NOT NULL,
    ended_at    INTEGER,
    verify_ms   INTEGER
  );
  CREATE INDEX iso_pvp_matches_attacker ON iso_pvp_matches(attacker, started_at);
  CREATE INDEX iso_pvp_matches_pair ON iso_pvp_matches(attacker, day, defender);
  CREATE INDEX iso_pvp_matches_pending ON iso_pvp_matches(status, started_at);
  `,
  // 7: งานประลองของราชา (src/tourney.ts): sign-ups (the team frozen in arena_snaps), the drawn and decided brackets,
  // the champions (title holders and the hall of fame)
  `
  CREATE TABLE tourney_entries (
    tid         TEXT NOT NULL,                    -- 'royal:<week>' | 'daily:<day>' (core/tourney.ts)
    account_id  TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    pub         TEXT NOT NULL,                    -- the arena's public id (the bracket shows it)
    name        TEXT NOT NULL,
    snap_hash   TEXT NOT NULL,                    -- arena_snaps: the team as signed up
    power       INTEGER NOT NULL,
    fee         INTEGER NOT NULL DEFAULT 0,       -- arena tickets paid (given back on withdrawal)
    signed_at   INTEGER NOT NULL,
    updated_at  INTEGER NOT NULL,
    place       TEXT,                             -- settled at the end: champion | final | semi | quarter | r16 | entry
    prize       TEXT,                             -- JSON prize, fixed when settled
    injured     TEXT,                             -- JSON knights injured in the last match
    settled_at  INTEGER,
    claimed_at  INTEGER,
    PRIMARY KEY (tid, account_id)
  );
  CREATE INDEX tourney_entries_account ON tourney_entries(account_id, settled_at);
  CREATE TABLE tourneys (
    tid          TEXT PRIMARY KEY,
    tier         TEXT NOT NULL,
    n            INTEGER NOT NULL,
    bracket      TEXT NOT NULL,                   -- JSON: entrants (players by snapshot hash, houses by key + rating)
    results      TEXT NOT NULL,                   -- JSON: every match decided at the draw (revealed by the clock)
    built_at     INTEGER NOT NULL,
    verify_ms    INTEGER,
    announced_at INTEGER
  );
  CREATE TABLE tourney_champions (
    tid        TEXT PRIMARY KEY,
    tier       TEXT NOT NULL,
    n          INTEGER NOT NULL,
    pub        TEXT NOT NULL,                     -- a player's public id or a house id
    account_id TEXT,
    name       TEXT NOT NULL,
    title      TEXT NOT NULL,
    data       TEXT NOT NULL,                     -- JSON Champion (house colours, lead knight)
    at         INTEGER NOT NULL
  );
  CREATE INDEX tourney_champions_tier ON tourney_champions(tier, n);
  CREATE INDEX tourney_champions_at ON tourney_champions(at);
  `,
  // 8: ศึกตะลุมบอน (src/brawl.ts): the brawls and the teams in each (every team frozen in arena_snaps). Additive only.
  `
  CREATE TABLE brawl_matches (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    account_id  TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    day         INTEGER NOT NULL,                 -- arena day (the daily limit counts these)
    n           INTEGER NOT NULL,                 -- teams in the brawl
    seed        TEXT NOT NULL,                    -- server CSPRNG
    status      TEXT NOT NULL,                    -- pending | done | abandoned
    place       INTEGER,                          -- the player's placing (1 = winner)
    coin        INTEGER,
    gold        INTEGER,
    injured     TEXT,                             -- JSON uuids of the player's knights left injured
    end_kind    TEXT,                             -- ko | time
    winner      TEXT,                             -- the winning team's name
    started_at  INTEGER NOT NULL,
    ended_at    INTEGER,
    verify_ms   INTEGER
  );
  CREATE INDEX brawl_matches_account ON brawl_matches(account_id, day);
  CREATE INDEX brawl_matches_pending ON brawl_matches(status, started_at);
  CREATE TABLE brawl_teams (
    match_id    INTEGER NOT NULL REFERENCES brawl_matches(id) ON DELETE CASCADE,
    ix          INTEGER NOT NULL,                 -- 0 = the player's team
    kind        TEXT NOT NULL,                    -- you | player | bot
    name        TEXT NOT NULL,
    power       INTEGER NOT NULL,
    hash        TEXT NOT NULL,                    -- arena_snaps
    account_id  TEXT,                             -- a real player's team: its owner (never hurt: a frozen snapshot)
    rating      INTEGER,
    PRIMARY KEY (match_id, ix)
  );
  CREATE INDEX brawl_teams_hash ON brawl_teams(hash);
  `,
  // 9: กิลด์ and ศึกชิงปราสาท (src/guild.ts, docs/GUILD_TH.md). Additive only.
  `
  CREATE TABLE guilds (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    name        TEXT NOT NULL,
    name_key    TEXT UNIQUE,                      -- lower-case name; NULL once disbanded (the name is free again)
    tag         TEXT NOT NULL,
    tag_key     TEXT UNIQUE,                      -- NULL once disbanded
    emblem      TEXT NOT NULL,                    -- JSON {s, c1, c2}: crest shape, field and trim colour indexes
    notice      TEXT NOT NULL DEFAULT '',
    open        INTEGER NOT NULL DEFAULT 0,       -- 1 = anyone may join without a request
    created_at  INTEGER NOT NULL,
    created_by  TEXT,
    disbanded_at INTEGER,
    war_w       INTEGER NOT NULL DEFAULT 0,
    war_l       INTEGER NOT NULL DEFAULT 0,
    castles     INTEGER NOT NULL DEFAULT 0
  );
  CREATE TABLE guild_members (
    account_id  TEXT PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
    guild_id    INTEGER NOT NULL REFERENCES guilds(id),
    role        TEXT NOT NULL,                    -- leader | officer | member
    joined_at   INTEGER NOT NULL,
    power       INTEGER NOT NULL DEFAULT 0        -- the member's formation power when last seen (shown in the list)
  );
  CREATE INDEX guild_members_guild ON guild_members(guild_id, role);
  CREATE TABLE guild_requests (
    guild_id    INTEGER NOT NULL REFERENCES guilds(id),
    account_id  TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    at          INTEGER NOT NULL,
    PRIMARY KEY (guild_id, account_id)
  );
  CREATE INDEX guild_requests_account ON guild_requests(account_id);
  CREATE TABLE guild_cooldowns (account_id TEXT PRIMARY KEY, until INTEGER NOT NULL);
  CREATE TABLE guild_log (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    guild_id    INTEGER NOT NULL,
    ts          INTEGER NOT NULL,
    kind        TEXT NOT NULL,                    -- create | join | request | reject | leave | kick | ban | promote | demote | transfer | succession | notice | disband | admin-rename
    account_id  TEXT,
    detail      TEXT
  );
  CREATE INDEX guild_log_guild ON guild_log(guild_id, ts);
  CREATE INDEX guild_log_account ON guild_log(account_id, kind, ts);
  CREATE TABLE guild_war_entries (
    wid         INTEGER NOT NULL,
    account_id  TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    guild_id    INTEGER NOT NULL,
    sheet       TEXT NOT NULL,                    -- JSON sheet of five knight uuids (snapshotted at the lock)
    power       INTEGER NOT NULL,
    h           TEXT,                             -- arena_snaps hash: at sign-up (shown), replaced at the lock
    at          INTEGER NOT NULL,
    dropped     TEXT,                             -- why the team did not make it at the lock
    PRIMARY KEY (wid, account_id)
  );
  CREATE INDEX guild_war_entries_guild ON guild_war_entries(wid, guild_id);
  CREATE TABLE guild_wars (
    wid         INTEGER PRIMARY KEY,
    draw        TEXT NOT NULL,                    -- JSON: guilds, teams (snapshot hash + owner), bracket, holder
    locked_at   INTEGER NOT NULL,
    settled_at  INTEGER,
    castle_gid  INTEGER,
    castle_how  TEXT
  );
  CREATE TABLE guild_war_snaps (wid INTEGER NOT NULL, hash TEXT NOT NULL, PRIMARY KEY (wid, hash));
  CREATE TABLE guild_war_battles (
    wid         INTEGER NOT NULL,
    r           INTEGER NOT NULL,
    i           INTEGER NOT NULL,
    data        TEXT NOT NULL,                    -- JSON WarBattle (core/guildWar.ts)
    ms          INTEGER,
    at          INTEGER NOT NULL,
    PRIMARY KEY (wid, r, i)
  );
  CREATE TABLE guild_war_dues (
    wid         INTEGER NOT NULL,
    account_id  TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    guild_id    INTEGER,
    wins        INTEGER NOT NULL,
    holds       INTEGER NOT NULL,
    fought      INTEGER NOT NULL,                 -- 1 = a member of a guild that fought: paid a reward
    injured     TEXT NOT NULL,                    -- JSON knight uuids of this account that fell
    paid_at     INTEGER,
    got         TEXT,
    PRIMARY KEY (wid, account_id)
  );
  CREATE INDEX guild_war_dues_open ON guild_war_dues(account_id, paid_at);
  CREATE TABLE guild_castle (id INTEGER PRIMARY KEY CHECK (id = 1), guild_id INTEGER, wid INTEGER, since INTEGER, how TEXT);
  CREATE TABLE guild_castle_hall (wid INTEGER PRIMARY KEY, guild_id INTEGER NOT NULL, name TEXT NOT NULL, tag TEXT NOT NULL, emblem TEXT NOT NULL, at INTEGER NOT NULL, how TEXT NOT NULL);
  CREATE TABLE guild_stipends (account_id TEXT NOT NULL, day INTEGER NOT NULL, guild_id INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (account_id, day));
  CREATE TABLE guild_chat (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    guild_id    INTEGER NOT NULL,
    ts          INTEGER NOT NULL,
    account_id  TEXT,
    pub         TEXT NOT NULL,
    name        TEXT NOT NULL,
    text        TEXT NOT NULL,
    cid         TEXT,
    deleted_at  INTEGER
  );
  CREATE INDEX guild_chat_guild ON guild_chat(guild_id, id);
  CREATE INDEX guild_chat_account ON guild_chat(account_id, ts);
  `,
  // 10: Google sign-in details, admin accounts and their action log, messages to the team
  `
  ALTER TABLE accounts ADD COLUMN is_admin INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE identities ADD COLUMN email TEXT;      -- the provider's verified email (shown to admins and to the owner of the account)
  ALTER TABLE identities ADD COLUMN name TEXT;
  CREATE TABLE support_messages (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    account_id  TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    ts          INTEGER NOT NULL,
    dir         TEXT NOT NULL CHECK (dir IN ('in', 'out')),   -- in: from the player; out: the team's reply
    body        TEXT NOT NULL,
    seen        INTEGER NOT NULL DEFAULT 0,       -- in: an admin opened it; out: the player opened it
    admin_id    TEXT                              -- who replied (out only)
  );
  CREATE INDEX support_account ON support_messages(account_id, id);
  CREATE INDEX support_unseen ON support_messages(dir, seen, id);
  CREATE TABLE admin_log (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    ts          INTEGER NOT NULL,
    admin_id    TEXT NOT NULL,
    action      TEXT NOT NULL,
    target      TEXT,
    detail      TEXT
  );
  `,
  // 11: กล่องจดหมาย (src/mail.ts, docs/MARKET_TH.md): every delivery from the market and the hire board, and the team's
  // system mail, waits here until the player claims it. Unclaimed attachments of expired mail go to a sink (src/econ.ts).
  // Faucets: value that enters circulation from outside a profile (admin mail, a hired writ's reward), counted so the
  // books still balance: profiles + open holds + unclaimed mail + sinks - faucets is constant. Additive only.
  `
  CREATE TABLE mail (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    account_id  TEXT NOT NULL,
    ts          INTEGER NOT NULL,
    kind        TEXT NOT NULL,                   -- system | market_* | order_* | hire_*
    title       TEXT NOT NULL,
    body        TEXT NOT NULL,
    assets      TEXT,                            -- JSON {res, items, stones, rarityStones}; null = a notice
    writ        TEXT,                            -- JSON writ handed back to its owner (hire board); never shown raw
    ref         TEXT,                            -- listing / order / job / admin action it came from
    read_at     INTEGER,
    claimed_at  INTEGER,
    expires_at  INTEGER NOT NULL,
    expired_at  INTEGER                          -- set when the expiry sweep moved the attachments to the sink
  );
  CREATE INDEX mail_account ON mail(account_id, id);
  CREATE INDEX mail_due ON mail(expires_at) WHERE claimed_at IS NULL AND expired_at IS NULL;
  CREATE TABLE faucets (
    name        TEXT PRIMARY KEY,
    assets      TEXT NOT NULL                    -- JSON {res, items, stones, rarityStones} (items: count only)
  );
  `,
  // 12: ตลาดกลาง (src/market.ts): sell listings (the goods sit in an escrow hold) and the trade log the admin page and the
  // abuse signals read. Additive only.
  `
  CREATE TABLE market_listings (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    seller      TEXT NOT NULL,
    hold_id     TEXT NOT NULL,                   -- holds.id: what is still for sale
    kind        TEXT NOT NULL,                   -- item | res | stone | rstone
    key         TEXT NOT NULL,                   -- item base id / resource key / stone family / rarity
    cat         TEXT NOT NULL,                   -- filter: gear slot | res | stone | rstone
    name        TEXT NOT NULL,                   -- display + search (server-made)
    item        TEXT,                            -- JSON item (gear): what the buyer gets
    qty         INTEGER NOT NULL,                -- units left
    qty0        INTEGER NOT NULL,
    unit_price  INTEGER NOT NULL,                -- Gold per unit
    created_at  INTEGER NOT NULL,
    expires_at  INTEGER NOT NULL,
    status      TEXT NOT NULL,                   -- open | sold | cancelled | expired
    closed_at   INTEGER,
    seller_ip   TEXT
  );
  CREATE INDEX market_listings_open ON market_listings(status, cat, unit_price);
  CREATE INDEX market_listings_seller ON market_listings(seller, status);
  CREATE INDEX market_listings_due ON market_listings(expires_at) WHERE status = 'open';
  CREATE TABLE market_trades (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    ts          INTEGER NOT NULL,
    src         TEXT NOT NULL,                   -- listing | order
    ref         INTEGER NOT NULL,
    seller      TEXT NOT NULL,
    buyer       TEXT NOT NULL,
    kind        TEXT NOT NULL,
    key         TEXT NOT NULL,
    pkey        TEXT NOT NULL,                   -- what the price-median signal compares within
    name        TEXT NOT NULL,
    qty         INTEGER NOT NULL,
    unit_price  INTEGER NOT NULL,
    total       INTEGER NOT NULL,
    fee         INTEGER NOT NULL,
    seller_ip   TEXT,
    buyer_ip    TEXT
  );
  CREATE INDEX market_trades_ts ON market_trades(ts);
  CREATE INDEX market_trades_pair ON market_trades(seller, buyer, ts);
  CREATE INDEX market_trades_buyer ON market_trades(buyer, ts);
  CREATE INDEX market_trades_pkey ON market_trades(pkey, id);
  `,
  // 13: กันปั๊มทองหลายไอดี (src/guard.ts): who has passed the trade gate (kept, so pruning the ledger never locks anyone
  // out again) and every player-to-player value move, for the rolling 24 h caps
  `
  CREATE TABLE econ_gate (
    account_id  TEXT PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
    passed_at   INTEGER NOT NULL
  );
  CREATE TABLE econ_flows (
    id      INTEGER PRIMARY KEY AUTOINCREMENT,
    ts      INTEGER NOT NULL,
    kind    TEXT NOT NULL,                       -- listing | order | hire
    ref     INTEGER NOT NULL,
    payer   TEXT NOT NULL,
    payee   TEXT NOT NULL,
    gold    INTEGER NOT NULL                     -- net Gold the payee received (0 = goods only / notice)
  );
  CREATE INDEX econ_flows_payee ON econ_flows(payee, ts);
  CREATE INDEX econ_flows_payer ON econ_flows(payer, ts);
  `,
  // 14: ตั้งรับซื้อ (src/orders.ts): buy orders; the Gold for every unit still wanted sits in an escrow hold
  `
  CREATE TABLE market_orders (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    buyer        TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    hold_id      TEXT NOT NULL,
    kind         TEXT NOT NULL,                  -- item | res | stone | rstone
    key          TEXT NOT NULL,                  -- base item id (gear) / resource key / stone family / rarity
    cat          TEXT NOT NULL,
    name         TEXT NOT NULL,
    min_quality  INTEGER NOT NULL DEFAULT 0,
    min_tier     INTEGER NOT NULL DEFAULT 1,
    qty          INTEGER NOT NULL,               -- still wanted
    qty0         INTEGER NOT NULL,
    unit_price   INTEGER NOT NULL,
    created_at   INTEGER NOT NULL,
    expires_at   INTEGER NOT NULL,
    status       TEXT NOT NULL,                  -- open | filled | cancelled | expired
    closed_at    INTEGER,
    buyer_ip     TEXT
  );
  CREATE INDEX market_orders_open ON market_orders(status, cat, unit_price);
  CREATE INDEX market_orders_buyer ON market_orders(buyer, status);
  CREATE INDEX market_orders_due ON market_orders(status, expires_at);
  `,
  // 15: กระดานรับจ้าง (src/hire.ts): a posted writ (its real JSON, reward included, and what everyone else may see of
  // it), the wage hold and the mercenary's deposit hold; per-account mercenary record for the board
  `
  CREATE TABLE hire_jobs (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    owner         TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    writ_id       TEXT NOT NULL,
    writ          TEXT NOT NULL,                 -- the real writ (owner only, never served to anyone else)
    pub           TEXT NOT NULL,                 -- publicWrit with the owner's seed replaced by the owner's alias
    title         TEXT NOT NULL,
    rank          TEXT NOT NULL,
    tier          TEXT NOT NULL,
    wage          INTEGER NOT NULL,
    wage_hold     TEXT NOT NULL,
    deposit       INTEGER NOT NULL,
    deposit_hold  TEXT,
    fighter       TEXT,                          -- the mercenary who took it (kept after it closes)
    status        TEXT NOT NULL,                 -- open | taken | fighting | won | lost | cancelled | expired
    created_at    INTEGER NOT NULL,
    taken_at      INTEGER,
    deadline      INTEGER,                       -- start the fight before this
    expires_at    INTEGER NOT NULL,              -- the writ's own end
    closed_at     INTEGER,
    updated_at    INTEGER NOT NULL,
    owner_ip      TEXT,
    fighter_ip    TEXT,
    result        TEXT
  );
  CREATE INDEX hire_jobs_open ON hire_jobs(status, wage);
  CREATE INDEX hire_jobs_owner ON hire_jobs(owner, status);
  CREATE INDEX hire_jobs_fighter ON hire_jobs(fighter, status);
  CREATE TABLE hire_stats (
    account_id  TEXT PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
    ok          INTEGER NOT NULL DEFAULT 0,
    fail        INTEGER NOT NULL DEFAULT 0,
    abandoned   INTEGER NOT NULL DEFAULT 0
  );
  `,
  // 16: ป้ายประกาศจักรวรรดิ (src/hire.ts): requirements, the guarantee deposit level, mystery jobs, and the events the
  // cooldowns / signals count (an abandoned job re-opens and forgets its fighter, so they are kept here)
  `
  ALTER TABLE hire_jobs ADD COLUMN mystery INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE hire_jobs ADD COLUMN dep_pct INTEGER NOT NULL DEFAULT 5;   -- the guarantee deposit, % of the wage
  ALTER TABLE hire_jobs ADD COLUMN req TEXT;                             -- JSON {floor, jobs, rate, allowNew}
  CREATE TABLE hire_events (
    id       INTEGER PRIMARY KEY AUTOINCREMENT,
    ts       INTEGER NOT NULL,
    kind     TEXT NOT NULL,          -- abandon | no_start | timeout | loss_comp | cancel
    job      INTEGER NOT NULL,
    owner    TEXT NOT NULL,
    fighter  TEXT,
    gold     INTEGER NOT NULL DEFAULT 0  -- Gold that reached the owner (deposit share), after the caps
  );
  CREATE INDEX hire_events_fighter ON hire_events(fighter, ts);
  CREATE INDEX hire_events_owner ON hire_events(owner, kind, ts);
  `,
  // 17: สนามโคลอสเซียม (src/colosseum.ts): the fights (one knight each against a boss) and the ten gladiators of each (every
  // knight frozen in arena_snaps). The entry fee is Gold, taken when the fight is entered. Additive only.
  `
  CREATE TABLE colosseum_matches (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    account_id  TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    day         INTEGER NOT NULL,                 -- arena day (the daily limit counts these)
    seed        TEXT NOT NULL,                    -- server CSPRNG
    status      TEXT NOT NULL,                    -- pending | done | abandoned
    fee         INTEGER NOT NULL,                 -- Gold taken at entry
    survived    INTEGER,                          -- the player's knight was standing at the end
    boss_killed INTEGER,
    survivors   INTEGER,
    coin        INTEGER,
    gold        INTEGER,
    injured     TEXT,                             -- JSON uuids of the player's knights left injured
    end_kind    TEXT,                             -- boss | wipe | time
    boss        TEXT,                             -- the boss's enemy id
    started_at  INTEGER NOT NULL,
    ended_at    INTEGER,
    verify_ms   INTEGER
  );
  CREATE INDEX colosseum_matches_account ON colosseum_matches(account_id, day);
  CREATE INDEX colosseum_matches_pending ON colosseum_matches(status, started_at);
  CREATE TABLE colosseum_gladiators (
    match_id    INTEGER NOT NULL REFERENCES colosseum_matches(id) ON DELETE CASCADE,
    ix          INTEGER NOT NULL,                 -- 0 = the player's knight
    kind        TEXT NOT NULL,                    -- you | player | bot
    name        TEXT NOT NULL,
    power       INTEGER NOT NULL,
    hash        TEXT NOT NULL,                    -- arena_snaps (a one-knight snapshot)
    account_id  TEXT,                             -- a real player's knight: its owner (never hurt: a frozen snapshot)
    rating      INTEGER,
    PRIMARY KEY (match_id, ix)
  );
  CREATE INDEX colosseum_gladiators_hash ON colosseum_gladiators(hash);
  `,
  // 18: Colosseum survival tiers (src/colosseum.ts): the tier of each fight, the player's role score / rank / the items paid, and
  // the highest tier an account has unlocked. Additive only (new columns with defaults, nothing dropped or rewritten).
  `
  ALTER TABLE colosseum_matches ADD COLUMN tier  INTEGER NOT NULL DEFAULT 1;
  ALTER TABLE colosseum_matches ADD COLUMN score INTEGER;
  ALTER TABLE colosseum_matches ADD COLUMN rank  INTEGER;
  ALTER TABLE colosseum_matches ADD COLUMN items TEXT;               -- JSON: the item rewards paid (p.res keys)
  ALTER TABLE arena_players     ADD COLUMN colo_tier INTEGER NOT NULL DEFAULT 1;  -- highest tier unlocked (1..5)
  `,
  // 19: ร้านค้า (src/shop.ts): the orders ledger and what an order leaves behind. No real payment exists yet: an order is
  // completed only by an admin test grant (src/shop.ts completeOrder). Additive only; no foreign key to accounts, so an
  // order stays on record whatever happens to the account.
  //  shop_orders        one row per purchase attempt. status: created | paid | granted | refunded | cancelled | failed.
  //                     (provider, provider_ref) is UNIQUE: one provider reference completes at most one order.
  //  shop_grants        one row per order that has been granted. order_id is the PRIMARY KEY, so even a bug in the status
  //                     logic cannot grant an order twice.
  //  shop_entitlements  what a player holds: the monthly pass (start, end, last game day claimed) and the once-only packs.
  `
  CREATE TABLE shop_orders (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    account_id   TEXT NOT NULL,
    product_id   TEXT NOT NULL,
    price        INTEGER NOT NULL,                 -- the price of the moment, in whole units of currency
    currency     TEXT NOT NULL,
    status       TEXT NOT NULL CHECK (status IN ('created', 'paid', 'granted', 'refunded', 'cancelled', 'failed')),
    provider     TEXT NOT NULL,                    -- 'test' (admin only) until a real provider is connected
    provider_ref TEXT,                             -- set when the provider reports payment
    created_at   INTEGER NOT NULL,
    updated_at   INTEGER NOT NULL,
    paid_at      INTEGER,
    granted_at   INTEGER,
    refunded_at  INTEGER,
    closed_at    INTEGER,                          -- cancelled / failed
    marked_by    TEXT,                             -- who or what made the last status change: admin:<id> | provider:<name> | player | system
    note         TEXT,
    contents     TEXT                              -- JSON of what the order granted (the catalogue of that day)
  );
  CREATE UNIQUE INDEX shop_orders_ref ON shop_orders(provider, provider_ref);
  CREATE INDEX shop_orders_account ON shop_orders(account_id, id DESC);
  CREATE INDEX shop_orders_status ON shop_orders(status, id DESC);
  CREATE TABLE shop_grants (
    order_id   INTEGER PRIMARY KEY REFERENCES shop_orders(id),
    account_id TEXT NOT NULL,
    ts         INTEGER NOT NULL
  );
  CREATE TABLE shop_entitlements (
    account_id     TEXT NOT NULL,
    product_id     TEXT NOT NULL,
    start_at       INTEGER NOT NULL,
    end_at         INTEGER NOT NULL,               -- a once-only pack: 0 (it never runs out)
    last_claim_day INTEGER NOT NULL DEFAULT 0,     -- the game day (06:00 Thai) of the last daily claim
    order_id       INTEGER NOT NULL,               -- the latest order behind it
    revoked_at     INTEGER,                        -- a refund ended it
    updated_at     INTEGER NOT NULL,
    PRIMARY KEY (account_id, product_id)
  );
  `,
  // 20: รางวัลล็อกอินรายวัน (src/login.ts): one row per account and game day claimed. The primary key is the "one claim
  // per game day" rule itself (a replay, a double tap or a rolled-back profile cannot pay a day twice) and `n` is the
  // calendar day (1..28) it paid, which the server counts to know how far the account is in the month. Additive only.
  `
  CREATE TABLE login_claims (
    account_id  TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    day         INTEGER NOT NULL,        -- arena day (06:00 Thai) the claim was made
    cycle       INTEGER NOT NULL,        -- the 28-day month it belongs to (core/arena season epoch)
    n           INTEGER NOT NULL,        -- calendar day paid (1..28)
    ts          INTEGER NOT NULL,
    PRIMARY KEY (account_id, day)
  );
  CREATE INDEX login_claims_cycle ON login_claims(account_id, cycle);
  `,
  // 21: บัตรศึก / Battle Pass (src/pass.ts): the server's own count of pass points (one row per account, game day and source:
  // the primary key plus the per-day cap in code is the "small daily cap" rule), the claimed levels (the primary key is the
  // "a level of a row is paid once" rule) and the premium of a season (one row per account and season; a refund sets
  // revoked_at). p.pass in the profile is overwritten from these tables before and after every pass command. Additive only.
  `
  CREATE TABLE pass_days (
    account_id  TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    day         INTEGER NOT NULL,        -- arena day (06:00 Thai)
    season      INTEGER NOT NULL,        -- the 28-day arena season the day belongs to (1 = the epoch's)
    src         TEXT NOT NULL CHECK (src IN ('tower', 'arena', 'quest', 'login')),
    n           INTEGER NOT NULL,        -- events counted that day (never above the source's cap)
    pts         INTEGER NOT NULL,        -- points they paid
    PRIMARY KEY (account_id, day, src)
  );
  CREATE INDEX pass_days_season ON pass_days(account_id, season);
  CREATE TABLE pass_claims (
    account_id  TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    season      INTEGER NOT NULL,
    level       INTEGER NOT NULL CHECK (level BETWEEN 1 AND 28),
    lane        TEXT NOT NULL CHECK (lane IN ('f', 'p')),   -- free / premium row
    ts          INTEGER NOT NULL,
    PRIMARY KEY (account_id, season, level, lane)
  );
  CREATE TABLE pass_premium (
    account_id  TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    season      INTEGER NOT NULL,
    order_id    INTEGER NOT NULL,        -- the shop order behind it (shop_orders.id)
    created_at  INTEGER NOT NULL,
    revoked_at  INTEGER,                 -- a refund ended it
    PRIMARY KEY (account_id, season)
  );
  CREATE INDEX pass_premium_order ON pass_premium(order_id);
  `,
  // 22: โปรไฟล์ผู้เล่น (src/profile.ts): the display name (set once, unique ignoring case and look-alike forms) and the
  // avatar (a knight class id) live on the ACCOUNT, never in the game profile. chat_messages gains the avatar at post
  // time and `parts`, the structured pieces of a system line (the boss announcement: name / boss / floor colours).
  // Additive only: old rows keep NULLs.
  `
  ALTER TABLE accounts ADD COLUMN display_name TEXT;
  ALTER TABLE accounts ADD COLUMN name_key TEXT;
  ALTER TABLE accounts ADD COLUMN avatar TEXT;
  ALTER TABLE accounts ADD COLUMN name_set_at INTEGER;
  CREATE UNIQUE INDEX accounts_name_key ON accounts(name_key) WHERE name_key IS NOT NULL;
  ALTER TABLE chat_messages ADD COLUMN parts TEXT;
  ALTER TABLE chat_messages ADD COLUMN avatar TEXT;
  `,
  // 23: คูปอง / activity (src/coupons.ts, src/adminPanel.ts): gift codes the owner makes (the reward is system mail, claimed from the
  // mailbox like any other) and one row per account and game day an account was seen (the returning-players report).
  // coupon_redeems' primary key is the "once per account" rule itself. Additive only.
  `
  CREATE TABLE coupons (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    code        TEXT NOT NULL UNIQUE,          -- A-Z0-9, 4-24, stored upper-case
    title       TEXT NOT NULL,
    body        TEXT NOT NULL DEFAULT '',
    res         TEXT NOT NULL DEFAULT '{}',    -- JSON {resKey: n}, keys limited to ADMIN_MAIL_RES
    max_uses    INTEGER NOT NULL DEFAULT 0,    -- 0 = unlimited
    used        INTEGER NOT NULL DEFAULT 0,
    starts_at   INTEGER,
    expires_at  INTEGER,
    new_accounts_days INTEGER,                 -- only accounts younger than this many days
    enabled     INTEGER NOT NULL DEFAULT 1,
    created_by  TEXT NOT NULL,
    created_at  INTEGER NOT NULL
  );
  CREATE TABLE coupon_redeems (
    coupon_id   INTEGER NOT NULL REFERENCES coupons(id),
    account_id  TEXT NOT NULL,
    ts          INTEGER NOT NULL,
    ip_hash     TEXT,
    PRIMARY KEY (coupon_id, account_id)
  );
  CREATE TABLE activity_days (
    account_id  TEXT NOT NULL,
    day         INTEGER NOT NULL,              -- arena day (06:00 Thai)
    PRIMARY KEY (account_id, day)
  ) WITHOUT ROWID;
  `,
  // 24: coupons may carry items (rolled fresh for each redeemer: mail.ts GiftItem). Additive only.
  `
  ALTER TABLE coupons ADD COLUMN items TEXT NOT NULL DEFAULT '[]';   -- JSON [{floor, quality, slot?}]
  `,
  // 25: ห้องประลอง (src/rooms.ts): rooms players open themselves (size, power ceiling, Gold stake). A seat keeps the
  //     player's frozen team (arena_snaps) and the escrow hold of the stake; duel_room_uses counts fights per arena day.
  `
  CREATE TABLE duel_rooms (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    code        TEXT NOT NULL UNIQUE,
    public      INTEGER NOT NULL,
    size        INTEGER NOT NULL,                -- players a side
    cap         INTEGER NOT NULL,                -- team power ceiling (0 = none)
    stake       INTEGER NOT NULL,                -- Gold each player puts in
    owner       TEXT NOT NULL,
    status      TEXT NOT NULL,                   -- open | done | cancelled | expired
    seed        TEXT,                            -- drawn by the server when the last seat is taken
    created_at  INTEGER NOT NULL,
    expires_at  INTEGER NOT NULL,
    closed_at   INTEGER,
    result      TEXT                             -- JSON: winner, fights, Gold per account
  );
  CREATE INDEX duel_rooms_status ON duel_rooms(status, id DESC);
  CREATE TABLE duel_room_seats (
    room_id     INTEGER NOT NULL,
    side        TEXT NOT NULL,                   -- a | b
    seat        INTEGER NOT NULL,
    account_id  TEXT NOT NULL,
    name        TEXT NOT NULL,
    snap_hash   TEXT NOT NULL,
    power       INTEGER NOT NULL,
    ip_hash     TEXT,
    hold_id     TEXT,                            -- the stake's escrow hold (NULL in a friendly room)
    joined_at   INTEGER NOT NULL,
    PRIMARY KEY (room_id, side, seat),
    UNIQUE (room_id, account_id)
  );
  CREATE INDEX duel_room_seats_account ON duel_room_seats(account_id, room_id);
  CREATE TABLE duel_room_uses (
    account_id  TEXT NOT NULL,
    day         INTEGER NOT NULL,
    n           INTEGER NOT NULL,
    PRIMARY KEY (account_id, day)
  );
  `,
  // 26: the admin panel asks for Google again (auth.ts requireAdmin): until when a session may use it, and where the right came from
  `
  ALTER TABLE sessions ADD COLUMN admin_until INTEGER;   -- this session confirmed with Google; admin routes answer until then
  ALTER TABLE accounts ADD COLUMN admin_via TEXT;        -- 'email' (ADMIN_EMAILS) | 'cli' (grant-admin) | NULL (older, unknown)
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
