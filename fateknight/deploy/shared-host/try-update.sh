#!/usr/bin/env bash
# FATEKNIGHT: rehearse an update on the development machine before the release is handed over.
#
#   bash deploy/shared-host/try-update.sh <rig-dir> <fateknight-VERSION-flat.tar.gz>
#
# Builds (or reuses) a throw-away copy of the host layout under <rig-dir>, runs fk-update.sh against
# it exactly as the real machine would (sha256 -> unpack -> backup -> migrate -> switch -> restart ->
# health), then checks that the served client is a player build (no tester shortcuts) and stops the
# test server again. Nothing outside <rig-dir> is touched. Port: $RIG_PORT (default 8124).
# Keep <rig-dir> between releases to rehearse a real upgrade (old database, old release folder).
set -euo pipefail

[ $# -eq 2 ] || { echo "usage: try-update.sh <rig-dir> <flat tarball>" >&2; exit 1; }
RIG="$(mkdir -p "$1" && cd "$1" && pwd)"; TAR="$(cd "$(dirname "$2")" && pwd)/$(basename "$2")"
HERE="$(cd "$(dirname "$0")" && pwd)"
PORT="${RIG_PORT:-8124}"
[ -f "$TAR" ] || { echo "no such file: $TAR" >&2; exit 1; }
[ -f "$TAR.sha256" ] || { echo "no $TAR.sha256 next to the tarball" >&2; exit 1; }
SHA="$(cut -d' ' -f1 "$TAR.sha256")"

mkdir -p "$RIG/root/releases" "$RIG/d" "$RIG/b"
if [ ! -f "$RIG/env" ]; then
  cat > "$RIG/env" <<EOF
NODE_ENV=production
HOST=127.0.0.1
PORT=$PORT
DATA_DIR=$RIG/d
BACKUP_DIR=$RIG/b
PUBLIC_DIR=./public
COOKIE_SECURE=false
SERVER_SECRET=$(head -c 32 /dev/urandom | od -An -tx1 | tr -d ' \n')
EOF
fi
cat > "$RIG/restart.sh" <<EOF
#!/bin/bash
[ -f "$RIG/pid" ] && kill \$(cat "$RIG/pid") 2>/dev/null; sleep 0.5
cd "$RIG/root/current" && (env \$(xargs -d '\n' < "$RIG/env") node dist/index.js > "$RIG/srv.log" 2>&1 & echo \$! > "$RIG/pid")
EOF
chmod +x "$RIG/restart.sh"
stop() { [ -f "$RIG/pid" ] && kill "$(cat "$RIG/pid")" 2>/dev/null || true; }
trap stop EXIT

FK_ROOT="$RIG/root" FK_ENV="$RIG/env" FK_HEALTH="http://127.0.0.1:$PORT/api/v1/health" \
  FK_RESTART="$RIG/restart.sh" FK_AS=env bash "$HERE/fk-update.sh" "$TAR" "$SHA"

echo "==> VERSION: $(cat "$RIG/root/current/VERSION")"
JS="$(curl -s "http://127.0.0.1:$PORT/" | grep -o 'assets/index-[^"]*\.js' | head -n 1)"
[ -n "$JS" ] || { echo "try-update: the page has no client bundle" >&2; exit 1; }
N="$(curl -s "http://127.0.0.1:$PORT/$JS" | grep -c -e soul10000 -e campfull -e benchLane || true)"
[ "$N" = "0" ] || { echo "try-update: the client bundle contains tester shortcuts ($N lines)" >&2; exit 1; }
echo "==> player build is clean (no tester shortcuts); test server stopped"
