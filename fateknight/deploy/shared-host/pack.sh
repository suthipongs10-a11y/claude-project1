#!/usr/bin/env bash
# FATEKNIGHT — build a release tarball OFF the server (GitHub Actions or any Linux x64 box with Node 22).
#
#   bash fateknight/deploy/shared-host/pack.sh [OUT_DIR]        (default OUT_DIR: ./release-out)
#
# Produces OUT_DIR/fateknight-<sha12>.tar.gz and OUT_DIR/fateknight-<sha12>.tar.gz.sha256.
# The tarball is complete: built server (dist/), production node_modules with the prebuilt better-sqlite3
# binary for linux-x64, the built game client (public/, precompressed), release.json + VERSION, and the
# shared-host scripts. The machine it is deployed to never runs npm, a compiler or a build: only `node`.
#
# Environment:
#   RUN_TESTS=1     also run typecheck + tests of game and server first (the workflow does)
#   ALLOW_DIRTY=1   pack uncommitted changes (the name gets a -dirty suffix); refused otherwise
#   SKIP_BUILD=1    reuse an existing game/dist and server/dist + server/public (local re-packs only)
set -euo pipefail

HERE=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
FK=$(cd "$HERE/../.." && pwd)                       # .../fateknight
OUT=$(mkdir -p "${1:-$PWD/release-out}" && cd "${1:-$PWD/release-out}" && pwd)

die() { printf 'pack: %s\n' "$*" >&2; exit 1; }
log() { printf '\n==> %s\n' "$*"; }

[ -f "$FK/game/package.json" ] && [ -f "$FK/server/package.json" ] || die "not a FATEKNIGHT checkout: $FK"
command -v node >/dev/null || die "node is not installed"
case "$(node -v)" in v22.*) ;; *) die "Node 22 is required (the server runs on Node 22), found $(node -v)";; esac
[ "$(uname -s)-$(uname -m)" = "Linux-x86_64" ] || die "build on Linux x86_64 so the packed node_modules match the server (found $(uname -s)-$(uname -m))"

SHA=$(git -C "$FK" rev-parse HEAD 2>/dev/null) || die "not a git checkout (the release id is the commit)"
ID=${SHA:0:12}
if [ -n "$(git -C "$FK" status --porcelain -- . 2>/dev/null)" ]; then
  [ "${ALLOW_DIRTY:-0}" = 1 ] || die "uncommitted changes under fateknight/ (commit them, or ALLOW_DIRTY=1 for a local test pack)"
  ID="$ID-dirty"
fi
NAME="fateknight-$ID"

# ---------------------------------------------------------------- build
if [ "${SKIP_BUILD:-0}" != 1 ]; then
  log "game client ($NAME)"
  (cd "$FK/game" && npm ci --no-audit --no-fund)
  if [ "${RUN_TESTS:-0}" = 1 ]; then (cd "$FK/game" && npx tsc --noEmit && npx vitest run); fi
  (cd "$FK/game" && npx vite build)

  log "server"
  (cd "$FK/server" && npm ci --no-audit --no-fund)
  if [ "${RUN_TESTS:-0}" = 1 ]; then (cd "$FK/server" && npx tsc --noEmit && npx vitest run); fi
  (cd "$FK/server" && npm run build && node scripts/prepare-public.mjs ../game/dist public)
fi
[ -f "$FK/server/dist/index.js" ] && [ -f "$FK/server/public/index.html" ] || die "build output missing"

# ---------------------------------------------------------------- stage
WORK=$(mktemp -d)
trap 'rm -rf "$WORK"' EXIT
STAGE="$WORK/$NAME"
log "staging $STAGE"
mkdir -p "$STAGE/server" "$STAGE/deploy"
cp -r "$FK/server/dist" "$FK/server/package.json" "$FK/server/package-lock.json" "$STAGE/server/"
rm -f "$STAGE/server/dist/bench.js"* "$STAGE/server/dist/load.js"*   # measurement tools, not part of a release
cp -r "$FK/server/public" "$STAGE/public"
cp "$HERE/install-shared.sh" "$HERE/deploy-shared.sh" "$HERE/nginx-fateknight.conf.example" "$HERE/nginx-fateknight-zones.conf.example" "$HERE/README_TH.md" "$STAGE/deploy/"

log "production node_modules (npm ci --omit=dev, linux-x64 / Node 22)"
(cd "$STAGE/server" && npm ci --omit=dev --no-audit --no-fund)
# better-sqlite3 ships prebuilt N-API binaries for every platform plus the SQLite sources: keep linux-x64 only
B="$STAGE/server/node_modules/better-sqlite3"
[ -f "$B/prebuilds/linux-x64.node" ] || die "better-sqlite3 has no prebuilt linux-x64 binary"
find "$B/prebuilds" -type f ! -name 'linux-x64.node' -delete
rm -rf "$B/deps" "$B/src" "$B/build" "$B/binding.gyp"
# the native module must load here, from the staged tree, with nothing else on the path
(cd "$STAGE/server" && node -e "const D=require('better-sqlite3'); const d=new D(':memory:'); if (d.prepare('select sqlite_version() v').get().v < '3') process.exit(1); d.close()") \
  || die "better-sqlite3 does not load from the staged node_modules"

# ---------------------------------------------------------------- release.json / VERSION
log "release.json"
BUILT_AT=$(date -u +%Y-%m-%dT%H:%M:%SZ)
# shellcheck disable=SC2016  # JavaScript, not shell
FK="$FK" STAGE="$STAGE" SHA="$SHA" ID="$ID" BUILT_AT="$BUILT_AT" node --input-type=module -e '
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
const { FK, STAGE, SHA, ID, BUILT_AT } = process.env;
const walk = d => readdirSync(d).sort().flatMap(f => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
// the game rules the server re-runs (battle sim, tower, quests, items, data): same hash = same outcomes
const sim = createHash("sha256");
for (const dir of ["game/src/core", "game/src/game"]) for (const f of walk(join(FK, dir))) sim.update(relative(FK, f) + "\0").update(readFileSync(f));
// what the server puts in <meta name="fk-build"> (server/src/static.ts clientBuildOf)
const clientBuild = createHash("sha256").update(readFileSync(join(STAGE, "public/index.html"))).digest("base64url").slice(0, 12);
const pub = createHash("sha256");
for (const f of walk(join(STAGE, "public"))) pub.update(relative(STAGE, f) + "\0").update(readFileSync(f));
const rel = { id: ID, sha: SHA, builtAt: BUILT_AT, node: process.version, platform: "linux-x64",
  simHash: sim.digest("hex").slice(0, 16), clientBuild, publicHash: pub.digest("hex").slice(0, 16) };
writeFileSync(join(STAGE, "release.json"), JSON.stringify(rel, null, 2) + "\n");
writeFileSync(join(STAGE, "VERSION"), `${ID} ${BUILT_AT} sim:${rel.simHash} client:${clientBuild}\n`);
console.log(JSON.stringify(rel));
'
# the server reports this id at /api/v1/health (config.ts readRelease)
grep -q "\"id\": \"$ID\"" "$STAGE/release.json" || die "release.json not written"

# ---------------------------------------------------------------- tarball + checksum
log "tarball"
TAR="$OUT/$NAME.tar.gz"
# reproducible-ish: fixed order, owner and mtime (the commit time)
MTIME=$(git -C "$FK" log -1 --format=%ct 2>/dev/null || date +%s)
tar --sort=name --owner=0 --group=0 --numeric-owner --mtime="@$MTIME" -C "$WORK" -czf "$TAR" "$NAME"
(cd "$OUT" && sha256sum "$NAME.tar.gz" > "$NAME.tar.gz.sha256")
# FLAT=1: also write a flat tarball (dist/ public/ node_modules/ package*.json release.json VERSION at the
# top level, no wrapping folder) for hosts that run their own install/unit files. Run with PUBLIC_DIR=./public.
if [ "${FLAT:-0}" = 1 ]; then
  F="$WORK/flat"; mkdir -p "$F"
  cp -r "$STAGE/server/dist" "$STAGE/server/node_modules" "$STAGE/server/package.json" "$STAGE/server/package-lock.json" "$STAGE/public" "$STAGE/release.json" "$STAGE/VERSION" "$F/"
  tar --sort=name --owner=0 --group=0 --numeric-owner --mtime="@$MTIME" -C "$F" -czf "$OUT/$NAME-flat.tar.gz" .
  (cd "$OUT" && sha256sum "$NAME-flat.tar.gz" > "$NAME-flat.tar.gz.sha256")
  echo "  $OUT/$NAME-flat.tar.gz"
fi
SIZE=$(du -h "$TAR" | cut -f1)
UNPACKED=$(du -sh "$STAGE" | cut -f1)
log "done"
echo "  $TAR  ($SIZE, unpacked $UNPACKED)"
echo "  $TAR.sha256"
cat "$OUT/$NAME.tar.gz.sha256"
