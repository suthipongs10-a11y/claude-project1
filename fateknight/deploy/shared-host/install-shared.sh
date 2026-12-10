#!/usr/bin/env bash
# FATEKNIGHT — set up the game server on a machine that ALREADY RUNS OTHER SERVICES (the EggPact host).
#
#   sudo DOMAIN=fateknight.example.com bash install-shared.sh --dry-run    # show every action, change nothing
#   sudo DOMAIN=fateknight.example.com bash install-shared.sh              # do it (safe to re-run)
#   sudo bash install-shared.sh --uninstall [--purge-data]                 # remove what this script created
#
# Parameters (environment):
#   DOMAIN      the game's domain (required to install; used for ALLOWED_ORIGINS and the printed nginx block)
#   PORT        127.0.0.1 port of the game server (default 8100)
#   APP_USER    Linux user the server runs as (default fateknight; created as a system user if absent)
#   CPU_QUOTA   systemd CPUQuota of the server (default 50%)
#   MEM_MAX     systemd MemoryMax (default 700M); MEM_HIGH defaults to ~85% of it
#
# What it creates — and nothing else:
#   user APP_USER (system user, no login shell, no home dir of its own)
#   /opt/fateknight/releases            releases unpacked by deploy-shared.sh (root-owned, read-only to the app)
#   /var/lib/fateknight                 the SQLite database (APP_USER, 0750)
#   /var/backups/fateknight             daily backups (APP_USER, 0750)
#   /etc/fateknight/server.env          settings + a freshly generated SERVER_SECRET (root, 0600; kept if present)
#   /etc/systemd/system/fateknight.service, fateknight-backup.service, fateknight-backup.timer
#
# What it never does: install or remove packages, touch ufw/iptables/fail2ban/Caddy, edit or reload nginx,
# start/stop/restart any other service, open a port to the outside. The nginx server block is PRINTED for the
# machine's admin to review and place by hand. It refuses to run when it would collide with something that
# is already there (port in use, a fateknight unit or user it did not create, the dedicated-VPS install.sh).
#
# Tests: ROOT_PREFIX=/tmp/x puts every path under /tmp/x and skips useradd/chown/systemctl (no systemd needed).
set -euo pipefail

# ---------------------------------------------------------------- arguments
DRY=0; UNINSTALL=0; PURGE=0
for a in "$@"; do
  case "$a" in
    --dry-run) DRY=1 ;;
    --uninstall) UNINSTALL=1 ;;
    --purge-data) PURGE=1 ;;
    -h|--help) sed -n '2,30p' "$0"; exit 0 ;;
    *) echo "unknown argument: $a (see --help)" >&2; exit 2 ;;
  esac
done
[ "$PURGE" = 0 ] || [ "$UNINSTALL" = 1 ] || { echo "--purge-data only goes with --uninstall" >&2; exit 2; }

P="${ROOT_PREFIX:-}"                 # test root; empty on the real machine
TEST=0; [ -n "$P" ] && TEST=1
DOMAIN="${DOMAIN:-}"
PORT="${PORT:-8100}"
APP_USER="${APP_USER:-fateknight}"
CPU_QUOTA="${CPU_QUOTA:-50%}"
MEM_MAX="${MEM_MAX:-700M}"

OPT=/opt/fateknight; DATA=/var/lib/fateknight; BACKUPS=/var/backups/fateknight; ETC=/etc/fateknight
UNITS=/etc/systemd/system
ENV_FILE=$ETC/server.env
MANIFEST=$ETC/.shared-host-install
MARK='# managed-by: fateknight shared-host kit (deploy/shared-host/install-shared.sh) - re-run it instead of editing'
HERE=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)

say()  { printf '%s\n' "$*"; }
step() { printf '\n== %s\n' "$*"; }
die()  { printf 'REFUSED: %s\n' "$*" >&2; exit 1; }
# every change goes through one of these, so --dry-run shows all of them and runs none
act()  { if [ "$DRY" = 1 ]; then say "[dry-run] $*"; else say "+ $*"; "$@"; fi; }
sys()  { if [ "$TEST" = 1 ]; then say "[test root: skipped] $*"; else act "$@"; fi; }   # needs the real system
write_file() { # write_file <path> <mode> <owner:group> <content>   (content on stdin is not used: no secrets echoed)
  local path=$1 mode=$2 owner=$3 content=$4
  if [ "$DRY" = 1 ]; then
    say "[dry-run] write $path (mode $mode, $owner):"
    printf '%s\n' "$content" | sed -e 's/^SERVER_SECRET=.*/SERVER_SECRET=<kept or generated on the real run, never printed>/' -e 's/^/    | /'
    return
  fi
  say "+ write $path (mode $mode, $owner)"
  local tmp; tmp=$(mktemp "$(dirname "$P$path")/.fk-new.XXXXXX")
  printf '%s\n' "$content" > "$tmp"
  chmod "$mode" "$tmp"
  if [ "$TEST" = 0 ]; then chown "$owner" "$tmp"; fi
  mv -f "$tmp" "$P$path"
}
mkdir_owned() { # mkdir_owned <path> <mode> <owner:group>
  if [ "$DRY" = 1 ]; then say "[dry-run] install -d -m $2 -o ${3%%:*} -g ${3##*:} $1"; return; fi
  if [ "$TEST" = 1 ]; then say "+ install -d -m $2 $P$1   [owner $3 skipped in test root]"; install -d -m "$2" "$P$1"; return; fi
  act install -d -m "$2" -o "${3%%:*}" -g "${3##*:}" "$1"
}

# ---------------------------------------------------------------- checks shared by install and uninstall
[ "$DRY" = 1 ] || [ "$TEST" = 1 ] || [ "$(id -u)" -eq 0 ] || die "run as root (sudo), or with --dry-run to only look"
[[ "$APP_USER" =~ ^[a-z_][a-z0-9_-]{0,30}$ ]] || die "APP_USER '$APP_USER' is not a valid user name"
if [ "$TEST" = 0 ] && [ "$APP_USER" = root ]; then die "APP_USER must not be root"; fi

manifest_get() { [ -f "$P$MANIFEST" ] && sed -n "s/^$1=//p" "$P$MANIFEST" | tail -n 1; }

# ================================================================= uninstall
if [ "$UNINSTALL" = 1 ]; then
  [ -f "$P$MANIFEST" ] || die "no $MANIFEST: nothing here was installed by this kit (nothing removed)"
  M_USER=$(manifest_get app_user); M_CREATED=$(manifest_get created_user)
  [ -n "$M_USER" ] || die "$MANIFEST has no app_user line"
  step "uninstall (data is $([ "$PURGE" = 1 ] && echo 'DELETED (--purge-data)' || echo 'kept'))"
  for u in fateknight-backup.timer fateknight-backup.service fateknight.service; do
    f="$P$UNITS/$u"
    if [ -f "$f" ]; then
      grep -qF "$MARK" "$f" || die "$UNITS/$u was not written by this kit: not touching it"
      sys systemctl disable --now "$u"
      act rm -f "$f"
    fi
  done
  sys systemctl daemon-reload
  sys systemctl reset-failed fateknight.service fateknight-backup.service
  act rm -rf "$P$OPT"
  if [ "$PURGE" = 1 ]; then
    act rm -rf "$P$DATA" "$P$BACKUPS" "$P$ETC"
    if [ "$M_CREATED" = 1 ] && id "$M_USER" >/dev/null 2>&1; then sys userdel "$M_USER"; fi
    say "removed everything this kit created."
  else
    say ""
    say "kept (remove with --uninstall --purge-data):"
    say "  $DATA        database"
    say "  $BACKUPS     backups"
    say "  $ENV_FILE    settings incl. SERVER_SECRET (it belongs to the database: transfer codes and IP hashes use it)"
    say "  user $M_USER$([ "$M_CREATED" = 1 ] && echo ' (created by this kit)' || echo ' (existed before)')"
  fi
  say "nginx: remove the fateknight server block / zones file you placed, then 'nginx -t' and reload nginx yourself."
  exit 0
fi

# ================================================================= install: refuse anything that could collide
step "checks (nothing has been changed yet)"
[ -n "$DOMAIN" ] || die "DOMAIN is required, e.g. DOMAIN=fateknight.example.com"
[[ "$DOMAIN" =~ ^[A-Za-z0-9]([A-Za-z0-9.-]*[A-Za-z0-9])?\.[A-Za-z]{2,}$ ]] || die "DOMAIN looks wrong: $DOMAIN (bare host name, no https://)"
[[ "$PORT" =~ ^[0-9]+$ ]] && [ "$PORT" -ge 1024 ] && [ "$PORT" -le 65535 ] || die "PORT must be a number in 1024-65535"
[ "$PORT" != 8091 ] || die "PORT 8091 belongs to EggPact on this machine; use 8100"
[[ "$CPU_QUOTA" =~ ^[0-9]{1,3}%$ ]] || die "CPU_QUOTA must look like 50%"
[[ "$MEM_MAX" =~ ^([0-9]+)([MG])$ ]] || die "MEM_MAX must look like 700M or 1G"
MEM_MB=${BASH_REMATCH[1]}; [ "${BASH_REMATCH[2]}" = G ] && MEM_MB=$((MEM_MB * 1024))
[ "$MEM_MB" -ge 256 ] || die "MEM_MAX below 256M is too small for the server"
MEM_HIGH="${MEM_HIGH:-$((MEM_MB * 85 / 100))M}"
# V8 heap below the cgroup limit, so the process garbage-collects instead of being OOM-killed
HEAP_MB=$((MEM_MB * 55 / 100))

if [ "$TEST" = 0 ] && [ ! -d /run/systemd/system ]; then
  if [ "$DRY" = 1 ]; then say "WARNING: systemd is not running here (a real run would stop at this point)"; else die "systemd is not running here"; fi
fi

# Node 22+, at a system path (ProtectHome=true hides /home and /root from the service)
NODE_BIN=$(command -v node || true)
[ -n "$NODE_BIN" ] || die "node is not installed (this kit installs no packages; EggPact's Node 22 is expected at /usr/bin/node)"
NODE_BIN=$(readlink -f "$NODE_BIN")
NODE_MAJOR=$("$NODE_BIN" -p 'process.versions.node.split(".")[0]')
[ "$NODE_MAJOR" -ge 22 ] || die "Node >= 22 is required, found $("$NODE_BIN" -v) at $NODE_BIN"
case "$NODE_BIN" in /home/*|/root/*) die "node resolves to $NODE_BIN (under a home dir, e.g. nvm): the hardened service cannot see it. A system-wide Node 22 is needed." ;; esac
say "node: $NODE_BIN ($("$NODE_BIN" -v))"

# the dedicated-VPS installer must never have run here
for f in /usr/local/sbin/fateknight-activate /etc/sudoers.d/fateknight-deploy; do
  [ ! -e "$P$f" ] || die "$f exists: the dedicated-VPS install.sh ran on this machine. Stop and ask the machine's admin."
done
if [ -f "$P/etc/caddy/Caddyfile" ] && grep -q 'fateknight' "$P/etc/caddy/Caddyfile"; then
  die "/etc/caddy/Caddyfile mentions fateknight (dedicated install.sh). Stop and ask the machine's admin."
fi

# anything named fateknight that this kit did not create
if [ ! -f "$P$MANIFEST" ]; then
  for d in "$OPT" "$ETC"; do [ ! -e "$P$d" ] || die "$d already exists and was not created by this kit"; done
  for u in fateknight.service fateknight-backup.service fateknight-backup.timer; do
    [ ! -e "$P$UNITS/$u" ] || die "$UNITS/$u already exists and was not created by this kit"
  done
  if id "$APP_USER" >/dev/null 2>&1 && [ "${ALLOW_EXISTING_USER:-0}" != 1 ]; then
    die "user $APP_USER already exists (not created by this kit). Pick another APP_USER, or ALLOW_EXISTING_USER=1 if it is meant for this game."
  fi
  CREATED_USER=$(id "$APP_USER" >/dev/null 2>&1 && echo 0 || echo 1)
  [ "$TEST" = 0 ] || CREATED_USER=0
else
  M_USER=$(manifest_get app_user)
  [ "$M_USER" = "$APP_USER" ] || die "installed earlier with APP_USER=$M_USER; uninstall first to change it"
  CREATED_USER=$(manifest_get created_user); CREATED_USER=${CREATED_USER:-0}
  for u in fateknight.service fateknight-backup.service fateknight-backup.timer; do
    [ ! -e "$P$UNITS/$u" ] || grep -qF "$MARK" "$P$UNITS/$u" || die "$UNITS/$u was changed to something this kit did not write"
  done
fi

# the port: free, or held by our own server (a re-run)
listeners() { # pids listening on TCP port $1 (any address); empty when free
  if command -v ss >/dev/null; then
    ss -Hltnp "sport = :$1" 2>/dev/null | grep -o 'pid=[0-9]*' | cut -d= -f2 | sort -u
    ss -Hltn "sport = :$1" 2>/dev/null | grep -q . && echo '?'
  else
    local hex f; hex=$(printf '%04X' "$1")
    # state 0A = LISTEN in /proc/net/tcp{,6}
    for f in /proc/net/tcp /proc/net/tcp6; do
      [ -r "$f" ] && awk -v p=":$hex" '$2 ~ p"$" && $4 == "0A" { found=1 } END { if (found) print "?" }' "$f"
    done
    return 0
  fi
}
L=$(listeners "$PORT" | sort -u | tr '\n' ' ')
if [ -n "${L// /}" ]; then
  OURS=0
  for pid in $L; do
    [ "$pid" = '?' ] && continue
    [ "$(ps -o user= -p "$pid" 2>/dev/null | tr -d ' ')" = "$APP_USER" ] && OURS=1
  done
  # without ss (no pids) a re-run is recognised by our own service being the one that is active
  if [ "$OURS" = 0 ] && [ "$L" = '? ' ] && [ -f "$P$MANIFEST" ] && [ "$TEST" = 0 ] && [ "$(manifest_get port)" = "$PORT" ] \
     && systemctl is-active --quiet fateknight.service; then OURS=1; fi
  if [ "$OURS" = 1 ] && [ -f "$P$MANIFEST" ]; then say "port $PORT: in use by our own server (re-run) - fine"
  else die "port $PORT is already in use by another program (pids: $L). Choose a free PORT."; fi
else
  say "port $PORT: free"
fi
say "all checks passed"

# ================================================================= install
step "user and directories"
if [ "$CREATED_USER" = 1 ] && ! id "$APP_USER" >/dev/null 2>&1; then
  sys useradd --system --user-group --no-create-home --home-dir "$DATA" --shell /usr/sbin/nologin "$APP_USER"
else
  say "user $APP_USER: exists"
fi
if [ "$DRY" = 0 ] && [ "$TEST" = 1 ]; then install -d "$P/etc" "$P/opt" "$P/var/lib" "$P/var/backups" "$P$UNITS"; fi
mkdir_owned "$OPT" 0755 root:root
mkdir_owned "$OPT/releases" 0755 root:root
mkdir_owned "$DATA" 0750 "$APP_USER:$APP_USER"
mkdir_owned "$BACKUPS" 0750 "$APP_USER:$APP_USER"
mkdir_owned "$ETC" 0700 root:root

step "settings: $ENV_FILE (root only)"
SECRET=""; EXTRA=""
if [ -f "$P$ENV_FILE" ]; then
  SECRET=$(sed -n 's/^SERVER_SECRET=//p' "$P$ENV_FILE" | tail -n 1)
  # keep lines the admin added by hand; only the keys below are managed here
  EXTRA=$(grep -vE '^(NODE_ENV|HOST|PORT|DATA_DIR|PUBLIC_DIR|ALLOWED_ORIGINS|SERVER_SECRET|COOKIE_SECURE|TRUST_LOCAL_PROXY|LOG_LEVEL|VERIFY_WORKERS|BACKUP_DIR|BACKUP_KEEP_DAYS|LEDGER_KEEP_DAYS|NODE_OPTIONS)=' "$P$ENV_FILE" || true)
  [ -n "$SECRET" ] && say "SERVER_SECRET: kept"
fi
if [ -z "$SECRET" ]; then
  if [ "$DRY" = 1 ]; then SECRET=dry-run
  else SECRET=$(od -An -N32 -tx1 /dev/urandom | tr -d ' \n'); say "SERVER_SECRET: generated (64 hex chars, not shown)"; fi
fi
[ "$DRY" = 1 ] || [ ${#SECRET} -ge 32 ] || die "could not produce a SERVER_SECRET"
ENV_CONTENT="# FATEKNIGHT server settings - managed by deploy/shared-host/install-shared.sh (other lines are kept)
NODE_ENV=production
HOST=127.0.0.1
PORT=$PORT
DATA_DIR=$DATA
PUBLIC_DIR=$OPT/current/public
ALLOWED_ORIGINS=https://$DOMAIN
SERVER_SECRET=$SECRET
COOKIE_SECURE=true
TRUST_LOCAL_PROXY=true
LOG_LEVEL=info
VERIFY_WORKERS=1
BACKUP_DIR=$BACKUPS
BACKUP_KEEP_DAYS=14
LEDGER_KEEP_DAYS=90
NODE_OPTIONS=--max-old-space-size=$HEAP_MB"
[ -z "$EXTRA" ] || ENV_CONTENT="$ENV_CONTENT
$(printf '%s\n' "$EXTRA" | grep -v '^# FATEKNIGHT server settings')"
write_file "$ENV_FILE" 0600 root:root "$ENV_CONTENT"
unset SECRET ENV_CONTENT

step "systemd units"
HARDEN="NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=true
PrivateTmp=true
PrivateDevices=true
ProtectKernelTunables=true
ProtectKernelModules=true
ProtectKernelLogs=true
ProtectControlGroups=true
ProtectClock=true
ProtectHostname=true
ProtectProc=invisible
RestrictSUIDSGID=true
RestrictNamespaces=true
RestrictRealtime=true
RestrictAddressFamilies=AF_INET AF_INET6 AF_UNIX
LockPersonality=true
SystemCallArchitectures=native
CapabilityBoundingSet=
AmbientCapabilities=
UMask=0027
ReadWritePaths=$DATA $BACKUPS"

write_file "$UNITS/fateknight.service" 0644 root:root "$MARK
[Unit]
Description=FATEKNIGHT game server (shared host, 127.0.0.1:$PORT)
After=network-online.target
Wants=network-online.target
ConditionPathExists=$OPT/current/server/dist/index.js
StartLimitIntervalSec=300
StartLimitBurst=10

[Service]
Type=simple
User=$APP_USER
Group=$APP_USER
EnvironmentFile=$ENV_FILE
WorkingDirectory=$OPT/current/server
ExecStart=$NODE_BIN dist/index.js
Restart=on-failure
RestartSec=3
TimeoutStopSec=20
KillMode=mixed
# the other game on this machine always comes first
CPUQuota=$CPU_QUOTA
CPUWeight=20
IOWeight=20
Nice=5
MemoryHigh=$MEM_HIGH
MemoryMax=$MEM_MAX
TasksMax=128
LimitNOFILE=8192
OOMScoreAdjust=300
# only nginx on this machine talks to it; it calls nothing outside
IPAddressDeny=any
IPAddressAllow=localhost
$HARDEN

[Install]
WantedBy=multi-user.target"

write_file "$UNITS/fateknight-backup.service" 0644 root:root "$MARK
[Unit]
Description=FATEKNIGHT daily database backup, then ledger retention
ConditionPathExists=$DATA/fateknight.sqlite3
ConditionPathExists=$OPT/current/server/dist/backup.js

[Service]
Type=oneshot
User=$APP_USER
Group=$APP_USER
EnvironmentFile=$ENV_FILE
WorkingDirectory=$OPT/current/server
ExecStart=$NODE_BIN dist/backup.js $BACKUPS 14 --prune
CPUQuota=25%
CPUWeight=10
IOWeight=10
IOSchedulingClass=idle
Nice=10
MemoryMax=300M
IPAddressDeny=any
$HARDEN"

write_file "$UNITS/fateknight-backup.timer" 0644 root:root "$MARK
[Unit]
Description=FATEKNIGHT daily database backup (night, Thailand time, randomised)

[Timer]
OnCalendar=*-*-* 20:10:00 UTC
RandomizedDelaySec=50min
Persistent=true

[Install]
WantedBy=timers.target"

write_file "$MANIFEST" 0600 root:root "# what deploy/shared-host/install-shared.sh created (used by --uninstall)
app_user=$APP_USER
created_user=$CREATED_USER
port=$PORT
domain=$DOMAIN
node=$NODE_BIN
installed_at=$(date -u +%FT%TZ)"

sys systemctl daemon-reload
# enabled so it comes back after a reboot; it only starts once deploy-shared.sh has put a release in place
sys systemctl enable fateknight.service
sys systemctl enable --now fateknight-backup.timer

# ================================================================= nginx: printed, never installed
step "nginx (NOT installed - for the machine's admin to review and place)"
render() { sed -e "s/fateknight\.example\.com/$DOMAIN/g" -e "s/127\.0\.0\.1:8100/127.0.0.1:$PORT/g" "$1"; }
for f in nginx-fateknight-zones.conf.example nginx-fateknight.conf.example; do
  if [ -f "$HERE/$f" ]; then
    say "----- $f  ->  see README_TH.md for where it goes -----"
    render "$HERE/$f"
  else
    say "($f not found next to this script)"
  fi
done
say "-----"
say ""
say "done. Next: bash deploy-shared.sh fateknight-<id>.tar.gz   (it starts the server and checks it)"
say "check: systemctl status fateknight   journalctl -u fateknight -n 50   curl -s http://127.0.0.1:$PORT/api/v1/health"
