#!/usr/bin/env bash
# FATEKNIGHT — put a release built off-machine (pack.sh / the "Release tarball" workflow) live on the shared host.
#
#   sudo bash deploy-shared.sh fateknight-<id>.tar.gz     # needs fateknight-<id>.tar.gz.sha256 next to it
#   sudo bash deploy-shared.sh --rollback                 # back to the previous release (no migrations)
#   sudo bash deploy-shared.sh --list                     # releases on disk, current / previous marked
#
# Steps: verify the SHA-256 -> unpack to /opt/fateknight/releases/<id> (root-owned, read-only to the app)
#   -> check the native module loads -> online backup of the database (as the app user)
#   -> migrations (as the app user) -> switch the `current` symlink atomically -> restart fateknight.service
#   ONLY -> health check (must report the new id) -> on failure switch back to the previous release and
#   restart again -> keep the newest 3 releases. Prints the version before and after.
# Touches nothing outside /opt/fateknight, /var/lib/fateknight, /var/backups/fateknight and fateknight.service.
# Needs install-shared.sh to have run once. Never runs npm, a compiler or a build.
#
# Tests: ROOT_PREFIX=/tmp/x (paths under /tmp/x), SYSTEMCTL=<fake systemctl> (no systemd needed).
set -euo pipefail

P="${ROOT_PREFIX:-}"
SYSTEMCTL="${SYSTEMCTL:-systemctl}"
KEEP="${KEEP:-3}"
HEALTH_WAIT="${HEALTH_WAIT:-40}"   # seconds
OPT=$P/opt/fateknight; REL=$OPT/releases; ETC=$P/etc/fateknight
ENV_FILE=$ETC/server.env; MANIFEST=$ETC/.shared-host-install
BACKUPS=/var/backups/fateknight; DATA=/var/lib/fateknight
LOG=$OPT/deploy.log

die() { printf 'deploy: %s\n' "$*" >&2; exit 1; }
say() { printf '[%s] %s\n' "$(date -u +%FT%TZ)" "$*" | tee -a "$LOG" >&2; }

[ "$(id -u)" -eq 0 ] || die "run as root (sudo)"
[ -f "$MANIFEST" ] && [ -f "$ENV_FILE" ] || die "run install-shared.sh first (no $MANIFEST)"
APP_USER=$(sed -n 's/^app_user=//p' "$MANIFEST" | tail -n 1)
NODE=$(sed -n 's/^node=//p' "$MANIFEST" | tail -n 1)
PORT=$(sed -n 's/^PORT=//p' "$ENV_FILE" | tail -n 1)
[ -n "$APP_USER" ] && [ -x "$NODE" ] && [[ "$PORT" =~ ^[0-9]+$ ]] || die "incomplete settings in $MANIFEST / $ENV_FILE"
[ -n "$P" ] && DATA=$P$DATA && BACKUPS=$P$BACKUPS
touch "$LOG" 2>/dev/null || true

# one deploy at a time
exec 9>"$OPT/.deploy.lock"
flock -n 9 || die "another deploy is running"

live_id()     { if [ -L "$OPT/current" ]; then basename "$(readlink -f "$OPT/current")"; else echo none; fi; }
previous_id() { [ -L "$OPT/previous" ] && basename "$(readlink -f "$OPT/previous")" || echo ""; }
health() { # prints the JSON of /api/v1/health, or nothing
  local url="http://127.0.0.1:$PORT/api/v1/health"
  if command -v curl >/dev/null; then curl -fsS --max-time 3 "$url" 2>/dev/null || true
  else "$NODE" -e "fetch('$url',{signal:AbortSignal.timeout(3000)}).then(r=>r.ok?r.text():'').then(t=>process.stdout.write(t),()=>{})"; fi
}
running_version() { health | sed -n 's/.*"version":"\([^"]*\)".*/\1/p'; }
wait_healthy() { # wait_healthy <id>: the server answers ok AND reports that release
  local id=$1 h
  for _ in $(seq 1 "$HEALTH_WAIT"); do
    h=$(health)
    if printf '%s' "$h" | grep -q '"ok":true' && printf '%s' "$h" | grep -q "\"version\":\"$id\""; then return 0; fi
    sleep 1
  done
  return 1
}
as_app() { # run in the release's server dir as the app user, with the service's settings
  local dir=$1; shift
  # shellcheck source=/dev/null
  ( set -a; . "$ENV_FILE"; set +a
    [ -z "$P" ] || { DATA_DIR=$DATA; BACKUP_DIR=$BACKUPS; export DATA_DIR BACKUP_DIR; }
    cd "$dir/server"
    if [ "$(id -un)" = "$APP_USER" ]; then "$@"; else runuser -u "$APP_USER" -- "$@"; fi )
}
switch_to() { # atomic: a new symlink renamed over the old one
  ln -sfn "$REL/$1" "$OPT/current.tmp"
  mv -Tf "$OPT/current.tmp" "$OPT/current"
}
complete() { [ -f "$REL/$1/server/dist/index.js" ] && [ -f "$REL/$1/public/index.html" ] && [ -f "$REL/$1/release.json" ] && [ -d "$REL/$1/server/node_modules" ]; }
releases_newest_first() { for d in "$REL"/*/; do [ -f "$d/.deployed-at" ] && printf '%s %s\n' "$(cat "$d/.deployed-at")" "$(basename "$d")"; done | sort -rn | awk '{print $2}'; }

restart_and_check() { # restart_and_check <id>
  "$SYSTEMCTL" restart fateknight.service 9>&-   # the unit must not inherit the deploy lock
  wait_healthy "$1"
}

# ---------------------------------------------------------------- --list / --rollback
case "${1:-}" in
  --list)
    cur=$(live_id); prev=$(previous_id)
    for r in $(releases_newest_first); do
      tag=""; [ "$r" = "$cur" ] && tag=" (current)"; [ "$r" = "$prev" ] && tag=" (previous)"
      printf '%s%s  built %s\n' "$r" "$tag" "$(sed -n 's/.*"builtAt": "\([^"]*\)".*/\1/p' "$REL/$r/release.json" 2>/dev/null)"
    done
    exit 0 ;;
  --rollback)
    cur=$(live_id); prev=$(previous_id)
    if [ -z "$prev" ] || [ "$prev" = "$cur" ] || ! complete "$prev"; then die "no previous release to go back to"; fi
    say "rollback: $cur -> $prev (no migrations are undone: they only ever add)"
    switch_to "$prev"; ln -sfn "$REL/$cur" "$OPT/previous"
    if restart_and_check "$prev"; then say "live: $prev"; exit 0; fi
    say "rollback FAILED health check: $("$SYSTEMCTL" status fateknight.service --no-pager 2>&1 | tail -n 5)"
    exit 1 ;;
  ''|-*) sed -n '2,16p' "$0"; exit 2 ;;
esac

# ---------------------------------------------------------------- deploy a tarball
TAR=$(readlink -f "$1")
[ -f "$TAR" ] || die "no such file: $1"
NAME=$(basename "$TAR" .tar.gz)
[[ "$NAME" =~ ^fateknight-([A-Za-z0-9._-]+)$ ]] || die "expected fateknight-<id>.tar.gz, got $(basename "$TAR")"
ID=${BASH_REMATCH[1]}
[ -f "$TAR.sha256" ] || die "missing $TAR.sha256 (download it together with the tarball)"
(cd "$(dirname "$TAR")" && sha256sum --quiet -c "$(basename "$TAR").sha256") || die "checksum does NOT match: do not deploy this file"
say "checksum ok: $(cut -d' ' -f1 "$TAR.sha256")"

BEFORE=$(live_id); BEFORE_RUNNING=$(running_version)
say "before: current=$BEFORE running=${BEFORE_RUNNING:-not answering}"

TARGET=$REL/$ID
NEW=0
if [ -d "$TARGET" ]; then
  [ "$ID" != "$BEFORE" ] || [ "${FORCE:-0}" = 1 ] || { say "$ID is already live (FORCE=1 to restart it anyway)"; exit 0; }
  complete "$ID" || die "$TARGET exists but is incomplete; remove it and retry"
  say "$ID is already unpacked: re-activating it"
else
  # members must all live under fateknight-<id>/ (no absolute paths, no ..)
  tar -tzf "$TAR" | awk -v n="$NAME/" 'index($0, n) != 1 || $0 ~ /(^|\/)\.\.(\/|$)/ { bad=1; print "bad member: " $0 } END { exit bad }' >&2 \
    || die "unexpected paths in the tarball"
  STAGE=$(mktemp -d "$REL/.incoming.XXXXXX")
  trap 'rm -rf "$STAGE"' EXIT
  tar -xzf "$TAR" -C "$STAGE" --no-same-owner --no-same-permissions
  [ -d "$STAGE/$NAME" ] || die "tarball has no $NAME/ directory"
  grep -q "\"id\": \"$ID\"" "$STAGE/$NAME/release.json" || die "release.json does not name id $ID"
  chown -R root:root "$STAGE/$NAME"
  chmod -R u=rwX,go=rX "$STAGE/$NAME"
  mv -T "$STAGE/$NAME" "$TARGET"
  NEW=1
  complete "$ID" || { rm -rf "$TARGET"; die "the tarball is missing parts (server/dist, public, node_modules or release.json)"; }
fi
cleanup_new() { if [ "$NEW" = 1 ] && [ "$(live_id)" != "$ID" ]; then rm -rf "$TARGET"; fi; }

# the native module must load with this machine's node, as the app user, before anything changes
if ! as_app "$TARGET" "$NODE" -e "const D=require('better-sqlite3'); new D(':memory:').close()" >/dev/null; then
  cleanup_new; die "better-sqlite3 does not load on this machine (node $("$NODE" -v)); nothing was changed"
fi

# online backup first (the server keeps running), from the release that wrote the data if there is one
if [ -f "$DATA/fateknight.sqlite3" ]; then
  FROM=$TARGET; complete "$BEFORE" 2>/dev/null && FROM=$REL/$BEFORE
  say "backup before deploy"
  as_app "$FROM" "$NODE" dist/backup.js "$BACKUPS" 14 | tee -a "$LOG" >&2 || { cleanup_new; die "backup failed; nothing was changed"; }
fi
say "migrations ($ID)"
as_app "$TARGET" "$NODE" dist/migrate.js | tee -a "$LOG" >&2 || { cleanup_new; die "migrations failed (each one is a transaction: the database is unchanged); the old release is still live"; }

# ---------------------------------------------------------------- switch + restart + check
OLD_PREV=$(previous_id)
date +%s > "$TARGET/.deployed-at"
switch_to "$ID"
if [ -n "$BEFORE" ] && [ "$BEFORE" != none ] && [ "$BEFORE" != "$ID" ]; then ln -sfn "$REL/$BEFORE" "$OPT/previous"; fi
say "switched current -> $ID; restarting fateknight.service"
if restart_and_check "$ID"; then
  say "live: $ID"
else
  say "health check FAILED for $ID"
  "$SYSTEMCTL" status fateknight.service --no-pager 2>&1 | tail -n 15 | tee -a "$LOG" >&2 || true
  command -v journalctl >/dev/null && [ -z "$P" ] && journalctl -u fateknight.service -n 30 --no-pager 2>&1 | tee -a "$LOG" >&2 || true
  if [ -n "$BEFORE" ] && [ "$BEFORE" != none ] && [ "$BEFORE" != "$ID" ] && complete "$BEFORE"; then
    say "rolling back to $BEFORE"
    switch_to "$BEFORE"
    rm -f "$TARGET/.deployed-at"
    if [ -n "$OLD_PREV" ] && complete "$OLD_PREV"; then ln -sfn "$REL/$OLD_PREV" "$OPT/previous"; else rm -f "$OPT/previous"; fi
    if restart_and_check "$BEFORE"; then
      say "rolled back: $BEFORE is live again"
      if [ "$NEW" = 1 ]; then rm -rf "$TARGET"; say "removed the failed release $ID (the tarball is unchanged)"; fi
    else say "ROLLBACK ALSO FAILED: check 'systemctl status fateknight' now"; fi
  else
    say "no previous release to roll back to"
  fi
  exit 1
fi

# ---------------------------------------------------------------- keep the newest $KEEP (never current or previous)
cur=$(live_id); prev=$(previous_id); n=0
for r in $(releases_newest_first); do
  n=$((n + 1))
  if [ "$n" -gt "$KEEP" ] && [ "$r" != "$cur" ] && [ "$r" != "$prev" ]; then say "removing old release $r"; rm -rf "${REL:?}/$r"; fi
done
# leftovers of interrupted deploys
find "$REL" -maxdepth 1 -name '.incoming.*' -mmin +60 -exec rm -rf {} + 2>/dev/null || true

AFTER=$(running_version)
say "after: current=$(live_id) running=$AFTER (was ${BEFORE_RUNNING:-not answering})"
