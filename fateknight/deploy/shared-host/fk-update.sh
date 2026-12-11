#!/usr/bin/env bash
# FATEKNIGHT: install one flat release tarball on the shared host and switch to it.
#
#   sudo fk-update <path-to-fateknight-VERSION-flat.tar.gz> <sha256>
#
# Steps: check the sha256 -> unpack to $FK_ROOT/releases/VERSION -> back up the database -> migrate ->
# point `current` at the new release -> restart ONLY the fateknight service -> health check.
# If the health check does not answer with the new version, `current` goes back to the previous
# release and the service is restarted again (migrations are additive, the old release runs on the new
# database). It touches nothing outside $FK_ROOT and the one service.
#
# The values below match the layout already on the machine; override them from the environment if it differs.
set -euo pipefail

FK_ROOT="${FK_ROOT:-/opt/fateknight}"
FK_USER="${FK_USER:-fateknight}"
FK_ENV="${FK_ENV:-/etc/fateknight/env}"
FK_SERVICE="${FK_SERVICE:-fateknight.service}"
FK_HEALTH="${FK_HEALTH:-http://127.0.0.1:8100/api/v1/health}"
FK_KEEP="${FK_KEEP:-3}"                       # how many releases to keep on disk
FK_RESTART="${FK_RESTART:-systemctl restart $FK_SERVICE}"
FK_AS="${FK_AS:-sudo -u $FK_USER}"            # how to run a command as the game's user

say() { printf '==> %s\n' "$*"; }
die() { printf 'fk-update: %s\n' "$*" >&2; exit 1; }

[ $# -eq 2 ] || die "usage: fk-update <tarball> <sha256>"
TAR="$1"; WANT="$2"
[ -f "$TAR" ] || die "no such file: $TAR"
[ -f "$FK_ENV" ] || die "no env file at $FK_ENV"
printf '%s' "$WANT" | grep -Eq '^[0-9a-f]{64}$' || die "the sha256 must be 64 hex characters"

GOT="$(sha256sum "$TAR" | cut -d' ' -f1)"
[ "$GOT" = "$WANT" ] || die "sha256 mismatch: file has $GOT"
say "sha256 ok"

VER="$(tar -xzOf "$TAR" VERSION 2>/dev/null || tar -xzOf "$TAR" ./VERSION 2>/dev/null || true)"
VER="$(printf '%s' "$VER" | head -n 1 | cut -d' ' -f1)"   # first word of VERSION is the release id
printf '%s' "$VER" | grep -Eq '^[0-9a-f]{12}$' || die "the tarball has no usable VERSION file (is it the -flat tarball?)"
NEW="$FK_ROOT/releases/$VER"
PREV="$(readlink -f "$FK_ROOT/current" 2>/dev/null || true)"
say "version $VER (current: ${PREV:-none})"

if [ -d "$NEW" ]; then
  say "release folder already exists, reusing it"
else
  TMP="$FK_ROOT/releases/.incoming-$VER.$$"
  mkdir -p "$TMP"
  trap 'rm -rf "$TMP"' EXIT
  tar -xzf "$TAR" -C "$TMP" --no-same-owner
  [ -f "$TMP/dist/index.js" ] && [ -f "$TMP/dist/migrate.js" ] || die "unexpected tarball layout"
  chmod -R a+rX,go-w "$TMP"
  mv "$TMP" "$NEW"
  trap - EXIT
  say "unpacked to $NEW"
fi

# run a node script of a release as the game's user with the service's env
run_node() { # <release dir> <script>
  (cd "$1" && $FK_AS env $(grep -Ev '^\s*(#|$)' "$FK_ENV" | xargs -d '\n') node "$2")
}

if [ -n "$PREV" ] && [ -f "$PREV/dist/backup.js" ]; then
  say "backing up the database"
  run_node "$PREV" dist/backup.js | tail -n 1
fi

say "migrating"
run_node "$NEW" dist/migrate.js | tail -n 1

ln -sfn "$NEW" "$FK_ROOT/current.new" && mv -Tf "$FK_ROOT/current.new" "$FK_ROOT/current"
say "restarting $FK_SERVICE"
$FK_RESTART

ok=""
for _ in $(seq 1 20); do
  sleep 1
  if curl -fsS --max-time 3 "$FK_HEALTH" 2>/dev/null | grep -q "\"version\":\"$VER\""; then ok=1; break; fi
done

if [ -z "$ok" ]; then
  printf 'fk-update: health check did not report version %s\n' "$VER" >&2
  if [ -n "$PREV" ] && [ -d "$PREV" ] && [ "$PREV" != "$NEW" ]; then
    ln -sfn "$PREV" "$FK_ROOT/current.new" && mv -Tf "$FK_ROOT/current.new" "$FK_ROOT/current"
    $FK_RESTART
    die "rolled back to $(basename "$PREV"); the new release stays in $NEW for inspection"
  fi
  die "no previous release to roll back to"
fi
say "health ok: $(curl -fsS --max-time 3 "$FK_HEALTH")"

# keep the newest $FK_KEEP releases (never the one in use)
ls -1dt "$FK_ROOT"/releases/*/ 2>/dev/null | tail -n +"$((FK_KEEP + 1))" | while read -r d; do
  d="${d%/}"
  [ "$d" = "$NEW" ] || [ "$d" = "$PREV" ] || { rm -rf "$d"; say "removed old release $(basename "$d")"; }
done
say "done: $VER is live"
