# FATEKNIGHT server (online stages 1 + 2)

Serves the built game and a small versioned JSON API: silent guest accounts, "move to another
device" transfer codes, and a cloud copy of the save. Owner-facing install guide (Thai):
[`../deploy/README_TH.md`](../deploy/README_TH.md). Next stages: [`../docs/ONLINE_ROADMAP_TH.md`](../docs/ONLINE_ROADMAP_TH.md).

> **Stage 1 saves are not cheat-proof**: the server stores whatever profile the client uploads after
> basic sanity checks. **Stage 2 online profiles are server-owned**: every change is a command the server
> runs with the game's own rules, its own RNG and its own battle re-simulation (design, API and migration:
> [`../docs/SERVER_STAGE2_TH.md`](../docs/SERVER_STAGE2_TH.md)). Only stage-2 profiles may carry value.

## Stack and why

| Piece | Choice | Why |
|---|---|---|
| Runtime | Node 22 LTS + TypeScript (typechecked with `tsc`, bundled with esbuild into `dist/`) | same language as the game: `src/shared.ts` imports the game's pure rules (`game/src/core`, `game/src/game`) directly, and the bundle carries them, so a release needs only `dist/` + npm runtime deps |
| HTTP | Fastify 5 (+ `@fastify/static`, `cookie`, `cors`, `helmet`, `rate-limit`) | small, fast, maintained by the Node core community; JSON-schema validation, body limits, `inject()` testing built in |
| Database | SQLite via `better-sqlite3`, WAL mode | one file, no extra daemon to run, patch or secure, tiny RAM footprint; thousands of save writes per second on one 2 GB VPS is far above stage-1 needs. Consistent online backups with the SQLite backup API. Moving to Postgres later is a contained change (`db.ts`, `auth.ts`, `save.ts`) if the game outgrows one machine |
| TLS / proxy | Caddy (set up by `deploy/install.sh`) | automatic Let's Encrypt certificates and renewals, HTTP/3, zero config to maintain |

## API (`/api/v1`)

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/health` | – | `{ ok, version, uptimeS }`; 503 if the DB is unreachable |
| GET | `/time` | – | `{ now, iso }` server clock (future: tower sky schedule, events) |
| POST | `/auth/guest` | – | create a guest account → `201 { accountId, token, expiresAt }` + `fk_sid` cookie (HttpOnly, Secure, SameSite=Strict, Path=/api/) |
| GET | `/me` | session | `{ accountId, kind, createdAt, providers, save: { rev, updatedAt } \| null }` |
| POST | `/auth/logout` | session | end this session |
| POST | `/auth/transfer` | session | new one-time transfer code `{ code: "XXXX-XXXX-XXXX", expiresAt }` (24 h; replaces any unused older code) |
| POST | `/auth/transfer/redeem` | – | `{ code }` → new session on that account (`400 invalid_code` if wrong/used/expired) |
| POST | `/auth/login/:provider`, `/auth/link/:provider` | –/session | seam for email / Google / LINE; `404 provider_disabled` in stage 1 |
| GET | `/save` | session | `{ rev, schema, updatedAt, data }` (`rev: 0, data: null` when none) |
| PUT | `/save` | session | `{ baseRev, schema, data }` → `{ rev, updatedAt }`; **409** `{ error: "conflict", server: {...} }` if `baseRev` is not the current revision; 413 too large; 422 failed validation; **409 `authoritative`** once the account has an online profile |
| GET | `/state` | session | stage 2: `{ rev, serverTime, sim, profile }` (client view: RNG zeroed, secret seed aliased); 404 `no_profile` |
| POST | `/state/new` | session | stage 2: fresh online profile → 201 view; 409 `exists` |
| POST | `/state/import` | session | stage 2: one-time move of a local save `{ schema, data }` → 201 view + `dropped`; 422 `import_rejected` (+ `details`), 409 `exists` / `already_imported`; 5 per IP hash per hour |
| POST | `/cmd` | session + `Idempotency-Key` | stage 2: `{ cmd, args, baseRev }` → `{ ok, rev, ret, msg, delta: { set, del }, verify? }`; 400 `bad_args`/`unknown_command`, 409 `out_of_sync`/`idempotency_conflict`, 429, 503 `busy`. Command table: `src/commands.ts` |

Session = `Authorization: Bearer <token>` or the `fk_sid` cookie. Tokens are 256-bit random,
stored only as SHA-256; transfer codes (60-bit, Crockford base32) only as HMAC-SHA256 with
`SERVER_SECRET`. Sessions slide: 400 days from last use.

Errors are always `{ error, message }`. Rate limits (per minute unless noted, configurable by
env): 300 API calls per IP, 20 guest accounts per IP per hour, 10 transfer redeems per IP per
15 min, 10 transfer codes per hour, 30 save writes per session. Bodies: 16 KB, save route 1 MB + envelope.

Save concurrency: every successful PUT increments `rev`; a PUT must name the revision it was
based on, so a device that missed another device's write is told (409) instead of overwriting it.
The last 5 revisions per account are kept in `save_history` for support roll-backs.

## Static files

`node scripts/prepare-public.mjs ../game/dist public` copies the built game and writes `.br` /
`.gz` siblings (game/dist is not modified, so the Cloudflare deploy is unaffected).
Cache-Control: Vite's hashed `assets/*-HASH.*` → `immutable, 1 year`; `index.html` → `no-cache`
(ETag); other art → `1 hour, stale-while-revalidate 1 day`. `index.html` gets
`<meta name="fk-api" content="/api/v1">` injected, which is what switches the client's online
layer on (`game/src/net`). Without it (Cloudflare build) the client makes no API calls at all.

## Run locally

```bash
cd fateknight/game && npm ci && npx vite build
cd ../server && npm ci && npm run build && npm run public
COOKIE_SECURE=false PORT=8787 DATA_DIR=./data node dist/index.js   # open http://localhost:8787
npx tsc --noEmit && npx vitest run                                  # tests (in-memory DB)
```

## Configuration (environment; on the VPS: `/etc/fateknight/server.env`, root-only)

| Var | Default | |
|---|---|---|
| `NODE_ENV` | development | `production` requires `SERVER_SECRET` |
| `SERVER_SECRET` | – | ≥ 32 chars; generated by install.sh. Changing it invalidates open transfer codes only |
| `HOST` / `PORT` | 127.0.0.1 / 8080 | keep it on loopback behind Caddy |
| `DATA_DIR` | ./data | holds `fateknight.sqlite3` (+ `-wal`, `-shm`) |
| `PUBLIC_DIR` | ./public | built client; empty = API only |
| `ALLOWED_ORIGINS` | – | comma list for cross-origin API use (CORS + CSP connect-src) |
| `COOKIE_SECURE` | true in production | |
| `TRUST_LOCAL_PROXY` | true | believe `X-Real-IP` only from 127.0.0.1/::1 (Caddy) |
| `SAVE_MAX_BYTES` | 1000000 | |
| `VERIFY_WORKERS` | 1 (0 in tests) | battle re-simulation worker threads (0 = inline on the main thread) |
| `RATE_CMD_PER_MIN` / `RATE_IMPORT_PER_HOUR` | 120 / 5 | per account / per IP hash |
| `SIGNAL_ACCOUNTS_PER_IP_DAY` | 5 | log an `accounts_per_ip` signal above this |
| `RATE_*`, `SESSION_DAYS`, `TRANSFER_CODE_HOURS`, `LOG_LEVEL`, `APP_VERSION` | see `src/config.ts` | |

Logs are JSON lines (pino) to stdout → journald; tokens, cookies and `?code=` are redacted;
static file requests are not logged. SIGTERM: stop accepting, finish in-flight requests,
checkpoint the WAL, exit (systemd `TimeoutStopSec=20`).

Scripts: `node dist/migrate.js` (also runs on start; migrations are append-only, tracked by
`PRAGMA user_version`), `node dist/backup.js <dir> <keepDays>` (online backup + integrity check +
gzip + prune), `npm run admin -- <ban|unban|ban-ip|unban-ip|account|ledger|signals> ...` (on the VPS:
`sudo fateknight-admin ...`), `npm run bench` (CPU cost of a battle re-simulation).
