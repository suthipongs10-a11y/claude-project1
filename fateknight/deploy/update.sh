#!/usr/bin/env bash
# Pull-based deploy on the VPS (alternative to the GitHub Actions workflow).
#
#   sudo fateknight-update     # installed by install.sh: git pull of REPO_URL/BRANCH into
#                              # /opt/fateknight/src/repo, then runs this script as the deploy user
#
# Runs as the unprivileged deploy user (fkdeploy), never as root: builds the game client and the
# server, stages a new release in /opt/fateknight/releases, then asks root (via the one sudo rule
# fkdeploy has) to activate it: backup, migrations, restart, health check, automatic rollback.
# Needs ~1.5 GB of memory (RAM + swap) for the client build.
set -euo pipefail
[ "$(id -un)" = fkdeploy ] || { echo "run as fkdeploy (use: sudo fateknight-update)"; exit 1; }
HERE=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
REPO=$(cd "$HERE/../.." && pwd)            # repository root (contains fateknight/)
FK="$REPO/fateknight"
REL=/opt/fateknight/releases
[ -f "$FK/game/package.json" ] && [ -f "$FK/server/package.json" ] || { echo "not a FATEKNIGHT checkout: $REPO"; exit 1; }

SHA=$(git -C "$REPO" rev-parse --short HEAD 2>/dev/null || echo local)
ID="$(date -u +%Y%m%d-%H%M%S)-$SHA"
echo "==> building $ID"
(cd "$FK/game" && npm ci --no-audit --no-fund && npx tsc --noEmit && npx vite build)
(cd "$FK/server" && npm ci --no-audit --no-fund && npm run build && node scripts/prepare-public.mjs ../game/dist public)

echo "==> staging release $REL/$ID"
mkdir -p "$REL/$ID/server"
cp -r "$FK/server/dist" "$FK/server/package.json" "$FK/server/package-lock.json" "$REL/$ID/server/"
cp -r "$FK/server/public" "$REL/$ID/public"
(cd "$REL/$ID/server" && npm ci --omit=dev --no-audit --no-fund)

sudo -n /usr/local/sbin/fateknight-activate "$ID"
