#!/usr/bin/env bash
# ############################################################################################################
# FRESH DEDICATED VPS ONLY — NEVER RUN THIS ON A SHARED MACHINE (e.g. the EggPact server).
# It installs Caddy on ports 80/443, rewrites the ufw firewall, installs fail2ban, changes journald limits and
# adds swap: it takes over the whole machine. For a machine that already runs other services use
# deploy/shared-host/ (install-shared.sh + deploy-shared.sh, README_TH.md) instead.
# ############################################################################################################
#
# FATEKNIGHT — one-time (and safely re-runnable) setup of a fresh Ubuntu 24.04 VPS.
#
#   sudo DOMAIN=example.online bash install.sh
#   sudo bash install.sh example.online
#
# Optional environment:
#   ACME_EMAIL=you@example.com   e-mail for Let's Encrypt expiry notices (optional)
#   BEHIND_CLOUDFLARE=1          the domain is proxied by Cloudflare (orange cloud): trust its
#                                CF-Connecting-IP header for the real player IP
#   WITH_WWW=1                   also serve www.DOMAIN (redirects to DOMAIN); needs a www DNS record
#   EXTRA_ORIGINS=https://a,https://b   other sites allowed to call the API (e.g. a Cloudflare Pages build)
#   REPO_URL=https://github.com/OWNER/REPO.git  BRANCH=release   for the pull-based update.sh
#   SSH_PORT=22                  if you moved sshd to another port
#
# What it does: unprivileged service user, Node 22, Caddy (automatic HTTPS), systemd service,
# ufw (SSH/80/443 only), unattended-upgrades, fail2ban for ssh, swap on small boxes, log limits,
# nightly database backup (14 days kept), a deploy user + key for GitHub Actions.
# It contains no secrets: the server secret is generated here into /etc/fateknight/server.env (root only).
set -euo pipefail

DOMAIN="${1:-${DOMAIN:-}}"
ACME_EMAIL="${ACME_EMAIL:-}"
BEHIND_CLOUDFLARE="${BEHIND_CLOUDFLARE:-0}"
WITH_WWW="${WITH_WWW:-0}"
EXTRA_ORIGINS="${EXTRA_ORIGINS:-}"
REPO_URL="${REPO_URL:-}"
BRANCH="${BRANCH:-release}"
SSH_PORT="${SSH_PORT:-22}"

APP_USER=fateknight          # runs the game server; owns the database
DEPLOY_USER=fkdeploy         # uploads releases; may only run fateknight-activate as root
ROOT=/opt/fateknight
DATA=/var/lib/fateknight
BACKUPS=/var/backups/fateknight
ETC=/etc/fateknight
PORT=8080

log() { printf '\n\033[1;33m==> %s\033[0m\n' "$*"; }
die() { printf '\033[1;31mERROR: %s\033[0m\n' "$*" >&2; exit 1; }

[ "$(id -u)" -eq 0 ] || die "run as root (sudo bash install.sh DOMAIN)"
# a machine that already serves something on 80/443, or has the shared-host kit, is not a fresh VPS
if [ -f /etc/fateknight/.shared-host-install ]; then die "this machine uses the shared-host kit (deploy/shared-host/): install.sh must not run here"; fi
if [ "${I_AM_ON_A_FRESH_DEDICATED_VPS:-0}" != 1 ] && { systemctl is-active --quiet nginx 2>/dev/null || systemctl is-active --quiet apache2 2>/dev/null; }; then
  die "nginx/apache is running here: this looks like a shared machine. Use deploy/shared-host/ instead (set I_AM_ON_A_FRESH_DEDICATED_VPS=1 only if you are sure)."
fi
[ -n "$DOMAIN" ] || die "usage: sudo DOMAIN=example.online bash install.sh"
[[ "$DOMAIN" =~ ^[A-Za-z0-9]([A-Za-z0-9.-]*[A-Za-z0-9])?\.[A-Za-z]{2,}$ ]] || die "DOMAIN looks wrong: $DOMAIN (use the bare name, no https://)"
[[ "$SSH_PORT" =~ ^[0-9]+$ ]] || die "SSH_PORT must be a number"
if [ -r /etc/os-release ]; then
  # shellcheck disable=SC1091
  . /etc/os-release
  [ "${ID:-}" = ubuntu ] || echo "warning: made for Ubuntu 24.04, this is ${PRETTY_NAME:-unknown}"
fi
export DEBIAN_FRONTEND=noninteractive

# ---------------------------------------------------------------- packages
log "system packages"
apt-get update -y
apt-get install -y --no-install-recommends ca-certificates curl gnupg ufw fail2ban unattended-upgrades \
  rsync git sqlite3 logrotate python3-systemd build-essential python3 openssl debian-keyring debian-archive-keyring apt-transport-https
install -d -m 0755 /etc/apt/keyrings

if ! command -v node >/dev/null || ! node -v | grep -q '^v22\.'; then
  log "Node.js 22 (NodeSource)"
  curl -fsSL https://deb.nodesource.com/gpgkey/nodesource-repo.gpg.key | gpg --dearmor --yes -o /etc/apt/keyrings/nodesource.gpg
  echo "deb [signed-by=/etc/apt/keyrings/nodesource.gpg] https://deb.nodesource.com/node_22.x nodistro main" > /etc/apt/sources.list.d/nodesource.list
  apt-get update -y
  apt-get install -y nodejs
fi
node -v

if ! command -v caddy >/dev/null; then
  log "Caddy (official repository)"
  curl -fsSL 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor --yes -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  curl -fsSL 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' > /etc/apt/sources.list.d/caddy-stable.list
  apt-get update -y
  apt-get install -y caddy
fi
caddy version

# ---------------------------------------------------------------- automatic security updates
log "unattended-upgrades"
cat > /etc/apt/apt.conf.d/20auto-upgrades <<'EOF'
APT::Periodic::Update-Package-Lists "1";
APT::Periodic::Unattended-Upgrade "1";
APT::Periodic::AutocleanInterval "7";
EOF
systemctl enable --now unattended-upgrades >/dev/null 2>&1 || true

# ---------------------------------------------------------------- swap on small machines
MEM_KB=$(awk '/MemTotal/ {print $2}' /proc/meminfo)
if [ "$MEM_KB" -le 2200000 ] && ! swapon --show=NAME --noheadings | grep -q .; then
  log "2 GB swap file (RAM is $((MEM_KB / 1024)) MB)"
  if [ ! -f /swapfile ]; then
    fallocate -l 2G /swapfile || dd if=/dev/zero of=/swapfile bs=1M count=2048
    chmod 600 /swapfile
    mkswap /swapfile
  fi
  swapon /swapfile
  grep -q '^/swapfile ' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
  echo 'vm.swappiness=10' > /etc/sysctl.d/90-fateknight-swap.conf
  sysctl -q -p /etc/sysctl.d/90-fateknight-swap.conf
fi

# ---------------------------------------------------------------- firewall + fail2ban
log "firewall: only SSH ($SSH_PORT), 80, 443"
ufw default deny incoming >/dev/null
ufw default allow outgoing >/dev/null
ufw allow "$SSH_PORT"/tcp >/dev/null
ufw allow 80/tcp >/dev/null
ufw allow 443/tcp >/dev/null
ufw allow 443/udp >/dev/null   # HTTP/3
ufw --force enable >/dev/null
ufw status verbose | sed -n '1,20p'

log "fail2ban for ssh"
cat > /etc/fail2ban/jail.d/fateknight.local <<EOF
[sshd]
enabled  = true
port     = $SSH_PORT
backend  = systemd
maxretry = 5
findtime = 10m
bantime  = 1h
EOF
systemctl enable fail2ban >/dev/null 2>&1
systemctl restart fail2ban

# ---------------------------------------------------------------- users and directories
log "users and directories"
id "$APP_USER" >/dev/null 2>&1 || useradd --system --home-dir "$DATA" --shell /usr/sbin/nologin "$APP_USER"
id "$DEPLOY_USER" >/dev/null 2>&1 || useradd --create-home --shell /bin/bash "$DEPLOY_USER"
install -d -m 0755 -o root -g root "$ROOT"
install -d -m 0755 -o "$DEPLOY_USER" -g "$DEPLOY_USER" "$ROOT/releases" "$ROOT/src"
install -d -m 0750 -o "$APP_USER" -g "$APP_USER" "$DATA" "$BACKUPS"
install -d -m 0700 -o root -g root "$ETC"
install -d -m 0755 /var/log/fateknight /var/log/caddy
chown caddy:caddy /var/log/caddy 2>/dev/null || true

# ---------------------------------------------------------------- secrets / config (root only)
log "configuration in $ETC (root only)"
ENV_FILE="$ETC/server.env"
touch "$ENV_FILE"; chmod 600 "$ENV_FILE"; chown root:root "$ENV_FILE"
SECRET=$(grep -E '^SERVER_SECRET=' "$ENV_FILE" | cut -d= -f2- || true)
[ -n "$SECRET" ] || SECRET=$(openssl rand -hex 32)
ORIGINS="https://$DOMAIN"
[ "$WITH_WWW" = 1 ] && ORIGINS="$ORIGINS,https://www.$DOMAIN"
[ -n "$EXTRA_ORIGINS" ] && ORIGINS="$ORIGINS,$EXTRA_ORIGINS"
# keep any lines the owner added by hand; rewrite only the keys we manage
TMP=$(mktemp)
grep -vE '^(NODE_ENV|HOST|PORT|DATA_DIR|PUBLIC_DIR|ALLOWED_ORIGINS|SERVER_SECRET|COOKIE_SECURE|TRUST_LOCAL_PROXY|LOG_LEVEL)=' "$ENV_FILE" > "$TMP" || true
{
  echo "NODE_ENV=production"
  echo "HOST=127.0.0.1"
  echo "PORT=$PORT"
  echo "DATA_DIR=$DATA"
  echo "PUBLIC_DIR=$ROOT/current/public"
  echo "ALLOWED_ORIGINS=$ORIGINS"
  echo "SERVER_SECRET=$SECRET"
  echo "COOKIE_SECURE=true"
  echo "TRUST_LOCAL_PROXY=true"
  echo "LOG_LEVEL=info"
  cat "$TMP"
} > "$ENV_FILE"
rm -f "$TMP"
unset SECRET
touch "$ETC/release.env"; chmod 644 "$ETC/release.env"
{
  echo "DOMAIN=$DOMAIN"
  echo "REPO_URL=$REPO_URL"
  echo "BRANCH=$BRANCH"
} > "$ETC/deploy.env"
chmod 600 "$ETC/deploy.env"

# ---------------------------------------------------------------- systemd: app + nightly backup
log "systemd units"
cat > /etc/systemd/system/fateknight.service <<EOF
[Unit]
Description=FATEKNIGHT game server
After=network-online.target
Wants=network-online.target
ConditionPathExists=$ROOT/current/server/dist/index.js

[Service]
Type=simple
User=$APP_USER
Group=$APP_USER
EnvironmentFile=$ENV_FILE
EnvironmentFile=-$ETC/release.env
WorkingDirectory=$ROOT/current/server
ExecStart=/usr/bin/node dist/index.js
Restart=always
RestartSec=2
TimeoutStopSec=20
MemoryMax=1G
LimitNOFILE=65536
# hardening: read-only system, no privilege gain, writes only to the data + backup dirs
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=true
PrivateTmp=true
PrivateDevices=true
ProtectKernelTunables=true
ProtectKernelModules=true
ProtectControlGroups=true
ProtectClock=true
ProtectHostname=true
RestrictSUIDSGID=true
RestrictNamespaces=true
RestrictRealtime=true
LockPersonality=true
CapabilityBoundingSet=
ReadWritePaths=$DATA $BACKUPS

[Install]
WantedBy=multi-user.target
EOF

cat > /etc/systemd/system/fateknight-backup.service <<EOF
[Unit]
Description=FATEKNIGHT nightly database backup
ConditionPathExists=$DATA/fateknight.sqlite3

[Service]
Type=oneshot
User=$APP_USER
Group=$APP_USER
EnvironmentFile=$ENV_FILE
WorkingDirectory=$ROOT/current/server
ExecStart=/usr/bin/node dist/backup.js $BACKUPS 14
# off-box copy: put an executable script at $ETC/backup-hook.sh (runs as root, gets the backup dir)
ExecStartPost=+/bin/sh -c 'if [ -x $ETC/backup-hook.sh ]; then $ETC/backup-hook.sh $BACKUPS; fi'
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=true
PrivateTmp=true
ReadWritePaths=$DATA $BACKUPS
EOF

cat > /etc/systemd/system/fateknight-backup.timer <<'EOF'
[Unit]
Description=FATEKNIGHT nightly database backup (03:30 Thailand time)

[Timer]
OnCalendar=*-*-* 20:30:00 UTC
RandomizedDelaySec=10m
Persistent=true

[Install]
WantedBy=timers.target
EOF

if [ ! -f "$ETC/backup-hook.sh.example" ]; then
  cat > "$ETC/backup-hook.sh.example" <<'EOF'
#!/bin/sh
# Copy the newest backup off this machine. Rename to backup-hook.sh and chmod 700 to enable.
# Example with rclone (configure a remote first: `rclone config`, e.g. Backblaze B2 / Google Drive / S3):
#   newest=$(ls -1t "$1"/fateknight-*.sqlite3.gz | head -n 1)
#   rclone copy "$newest" myremote:fateknight-backups/ --log-level ERROR
# Example with rsync to another server you own (set up an SSH key for root first):
#   rsync -a --delete "$1"/ backup@other-host:fateknight-backups/
exit 0
EOF
  chmod 600 "$ETC/backup-hook.sh.example"
fi

# ---------------------------------------------------------------- logs
log "log limits"
install -d /etc/systemd/journald.conf.d
cat > /etc/systemd/journald.conf.d/fateknight.conf <<'EOF'
[Journal]
SystemMaxUse=500M
MaxRetentionSec=30day
EOF
systemctl restart systemd-journald
cat > /etc/logrotate.d/fateknight <<'EOF'
/var/log/fateknight/*.log {
  weekly
  rotate 8
  compress
  missingok
  notifempty
  copytruncate
}
EOF

# ---------------------------------------------------------------- Caddy: HTTPS + reverse proxy
log "Caddy for https://$DOMAIN"
CF_BLOCK=""
if [ "$BEHIND_CLOUDFLARE" = 1 ]; then
  CF_V4=$(curl -fsS --max-time 10 https://www.cloudflare.com/ips-v4 || true)
  CF_V6=$(curl -fsS --max-time 10 https://www.cloudflare.com/ips-v6 || true)
  # fallback: Cloudflare's published ranges at the time of writing
  [ -n "$CF_V4" ] || CF_V4="173.245.48.0/20 103.21.244.0/22 103.22.200.0/22 103.31.4.0/22 141.101.64.0/18 108.162.192.0/18 190.93.240.0/20 188.114.96.0/20 197.234.240.0/22 198.41.128.0/17 162.158.0.0/15 104.16.0.0/13 104.24.0.0/14 172.64.0.0/13 131.0.72.0/22"
  [ -n "$CF_V6" ] || CF_V6="2400:cb00::/32 2606:4700::/32 2803:f800::/32 2405:b500::/32 2405:8100::/32 2a06:98c0::/29 2c0f:f248::/32"
  CF_RANGES=$(echo "$CF_V4 $CF_V6" | tr '\n' ' ' | tr -s ' ')
  CF_BLOCK="	servers {
		trusted_proxies static $CF_RANGES
		client_ip_headers CF-Connecting-IP X-Forwarded-For
	}"
fi
EMAIL_LINE=""
[ -n "$ACME_EMAIL" ] && EMAIL_LINE="	email $ACME_EMAIL"
WWW_BLOCK=""
[ "$WITH_WWW" = 1 ] && WWW_BLOCK="www.$DOMAIN {
	redir https://$DOMAIN{uri} permanent
}"

GLOBAL=""
[ -n "$EMAIL_LINE$CF_BLOCK" ] && GLOBAL="{
$EMAIL_LINE
$CF_BLOCK
}"

cat > /etc/caddy/Caddyfile <<EOF
# generated by fateknight/deploy/install.sh — re-run the script instead of editing by hand
$GLOBAL

$DOMAIN {
	encode zstd gzip
	request_body {
		max_size 2MB
	}
	reverse_proxy 127.0.0.1:$PORT {
		header_up X-Real-IP {client_ip}
	}
	log {
		output file /var/log/caddy/fateknight-access.log {
			roll_size 50MiB
			roll_keep 10
			roll_keep_for 720h
		}
		format json
	}
}

$WWW_BLOCK
EOF
caddy fmt --overwrite /etc/caddy/Caddyfile >/dev/null 2>&1 || true
caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile
systemctl enable caddy >/dev/null 2>&1
systemctl reload caddy || systemctl restart caddy

# ---------------------------------------------------------------- deploy helpers (root-owned)
log "deploy helpers in /usr/local/sbin"
cat > /usr/local/sbin/fateknight-activate <<'EOF'
#!/usr/bin/env bash
# fateknight-activate <release-id> | --rollback | --list
# Switches /opt/fateknight/current to a release in /opt/fateknight/releases, after a backup and the
# database migrations, restarts the server and checks /api/v1/health. Rolls back by itself if unhealthy.
set -euo pipefail
ROOT=/opt/fateknight; REL=$ROOT/releases; APP_USER=fateknight
ENV_FILE=/etc/fateknight/server.env
LOG=/var/log/fateknight/deploy.log
say() { echo "[$(date -u +%FT%TZ)] $*" | tee -a "$LOG"; }
current=$(readlink -f "$ROOT/current" 2>/dev/null || true)
releases() { find "$REL" -mindepth 1 -maxdepth 1 -type d -printf '%T@ %f\n' | sort -n | awk '{print $2}'; }
case "${1:-}" in
  --list) releases | while read -r r; do [ "$REL/$r" = "$current" ] && echo "* $r (current)" || echo "  $r"; done; exit 0 ;;
  --rollback)
    [ -n "$current" ] || { echo "nothing deployed yet"; exit 1; }
    # the newest complete release that is older than the live one
    id=$(releases | awk -v cur="$(basename "$current")" '$0 == cur { exit } { print }' | while read -r r; do [ -f "$REL/$r/server/dist/index.js" ] && [ -d "$REL/$r/server/node_modules" ] && echo "$r"; done | tail -n 1)
    [ -n "$id" ] || { echo "no previous release to roll back to"; exit 1; }
    say "rollback requested: $(basename "$current") -> $id" ;;
  ''|-*) echo "usage: fateknight-activate <release-id> | --rollback | --list"; exit 2 ;;
  *) id=$1 ;;
esac
[[ "$id" =~ ^[A-Za-z0-9._-]+$ ]] || { echo "bad release id"; exit 2; }
target="$REL/$id"
[ -f "$target/server/dist/index.js" ] && [ -d "$target/server/node_modules" ] && [ -f "$target/public/index.html" ] || { echo "incomplete release: $target"; exit 1; }

run_as_app() { ( set -a; . "$ENV_FILE"; set +a; cd "$target/server"; runuser -u "$APP_USER" -- "$@" ); }
if [ -f /var/lib/fateknight/fateknight.sqlite3 ]; then
  say "backup before deploy"
  run_as_app /usr/bin/node dist/backup.js /var/backups/fateknight 14 | tee -a "$LOG"
fi
say "migrations ($id)"
run_as_app /usr/bin/node dist/migrate.js | tee -a "$LOG"

ln -sfn "$target" "$ROOT/current.tmp" && mv -Tf "$ROOT/current.tmp" "$ROOT/current"
echo "APP_VERSION=$id" > /etc/fateknight/release.env
systemctl daemon-reload
systemctl enable fateknight >/dev/null 2>&1
systemctl restart fateknight
for _ in $(seq 1 30); do
  if curl -fsS --max-time 2 http://127.0.0.1:8080/api/v1/health >/dev/null 2>&1; then
    say "live: $id"
    # keep the 5 newest releases (never the live one)
    releases | head -n -5 | while read -r r; do [ "$REL/$r" != "$(readlink -f "$ROOT/current")" ] && rm -rf "${REL:?}/$r"; done
    exit 0
  fi
  sleep 1
done
say "health check FAILED for $id"
journalctl -u fateknight -n 30 --no-pager | tee -a "$LOG" || true
if [ -n "$current" ] && [ "$current" != "$target" ]; then
  ln -sfn "$current" "$ROOT/current.tmp" && mv -Tf "$ROOT/current.tmp" "$ROOT/current"
  echo "APP_VERSION=$(basename "$current")" > /etc/fateknight/release.env
  systemctl restart fateknight
  say "rolled back to $(basename "$current")"
fi
exit 1
EOF

cat > /usr/local/sbin/fateknight-restore <<'EOF'
#!/usr/bin/env bash
# fateknight-restore <backup.sqlite3.gz>  — put a backup back as the live database.
# The current database is kept as /var/backups/fateknight/pre-restore-<time>.sqlite3.gz first.
set -euo pipefail
src=${1:-}
[ -f "$src" ] || { echo "usage: fateknight-restore /var/backups/fateknight/fateknight-YYYYMMDD-HHMMSS.sqlite3.gz"; ls -1t /var/backups/fateknight/*.gz 2>/dev/null | head; exit 2; }
DB=/var/lib/fateknight/fateknight.sqlite3
tmp=$(mktemp /var/lib/fateknight/restore.XXXXXX)
gunzip -c "$src" > "$tmp"
[ "$(sqlite3 "$tmp" 'PRAGMA integrity_check;')" = ok ] || { rm -f "$tmp"; echo "backup file is damaged"; exit 1; }
systemctl stop fateknight
if [ -f "$DB" ]; then
  sqlite3 "$DB" 'PRAGMA wal_checkpoint(TRUNCATE);' >/dev/null || true
  gzip -c "$DB" > "/var/backups/fateknight/pre-restore-$(date -u +%Y%m%d-%H%M%S).sqlite3.gz"
fi
rm -f "$DB-wal" "$DB-shm"
mv -f "$tmp" "$DB"
chown fateknight:fateknight "$DB"; chmod 640 "$DB"
systemctl start fateknight
sleep 2
curl -fsS http://127.0.0.1:8080/api/v1/health && echo && echo "restored from $src"
EOF

cat > /usr/local/sbin/fateknight-update <<'EOF'
#!/usr/bin/env bash
# pull-based deploy: fetch the release branch, then build + stage as the deploy user (never as root;
# the only root step is fateknight-activate, which fkdeploy may run through sudo)
set -euo pipefail
. /etc/fateknight/deploy.env
SRC=/opt/fateknight/src/repo
[ -n "${REPO_URL:-}" ] || { echo "set REPO_URL in /etc/fateknight/deploy.env first"; exit 1; }
cd /opt/fateknight/src
if [ ! -d "$SRC/.git" ]; then runuser -u fkdeploy -- git clone --depth 1 --branch "${BRANCH:-release}" "$REPO_URL" "$SRC"; fi
runuser -u fkdeploy -- git -C "$SRC" fetch --depth 1 origin "${BRANCH:-release}"
runuser -u fkdeploy -- git -C "$SRC" reset --hard FETCH_HEAD
exec runuser -u fkdeploy -- bash "$SRC/fateknight/deploy/update.sh"
EOF
cat > /usr/local/sbin/fateknight-admin <<'EOF'
#!/usr/bin/env bash
# fateknight-admin <command> ...  — the server's admin CLI (dist/admin.js) on the live database, as the app user.
#   fateknight-admin ban <accountId> "<reason>" [--ip]   |  unban <accountId> ["<note>"]
#   fateknight-admin ban-ip <ipHash> "<reason>"          |  unban-ip <ipHash>
#   fateknight-admin account <accountId>                 |  ledger <accountId> [limit]
#   fateknight-admin signals [--account id] [--kind k] [--hours h] [--limit n]
set -euo pipefail
cd /opt/fateknight/current/server
exec runuser -u fateknight -- env DATA_DIR=/var/lib/fateknight /usr/bin/node dist/admin.js "$@"
EOF
chmod 700 /usr/local/sbin/fateknight-admin
chmod 755 /usr/local/sbin/fateknight-activate /usr/local/sbin/fateknight-restore /usr/local/sbin/fateknight-update

echo "$DEPLOY_USER ALL=(root) NOPASSWD: /usr/local/sbin/fateknight-activate" > /etc/sudoers.d/fateknight-deploy
chmod 440 /etc/sudoers.d/fateknight-deploy
visudo -cf /etc/sudoers.d/fateknight-deploy >/dev/null

# ---------------------------------------------------------------- deploy key for GitHub Actions
KEY=/root/fateknight-github-deploy-key
install -d -m 700 -o "$DEPLOY_USER" -g "$DEPLOY_USER" "/home/$DEPLOY_USER/.ssh"
AUTH="/home/$DEPLOY_USER/.ssh/authorized_keys"
NEW_KEY=0
if [ ! -f "$KEY" ]; then
  ssh-keygen -q -t ed25519 -N '' -C "github-actions-deploy@$DOMAIN" -f "$KEY"
  NEW_KEY=1
fi
touch "$AUTH"
grep -qF "$(cut -d' ' -f2 "$KEY.pub")" "$AUTH" || echo "restrict $(cat "$KEY.pub")" >> "$AUTH"
chown "$DEPLOY_USER:$DEPLOY_USER" "$AUTH"; chmod 600 "$AUTH"

systemctl daemon-reload
systemctl enable --now fateknight-backup.timer >/dev/null
[ -e "$ROOT/current" ] && systemctl restart fateknight || true

# ---------------------------------------------------------------- summary
IP=$(curl -fsS --max-time 5 https://api.ipify.org 2>/dev/null || hostname -I | awk '{print $1}')
log "done"
cat <<EOF

  Domain ........ https://$DOMAIN   (DNS A record must point to $IP)
  Service ....... systemctl status fateknight    logs: journalctl -u fateknight -f
  Backups ....... $BACKUPS  (nightly, 14 days)   restore: fateknight-restore <file>
  Releases ...... fateknight-activate --list | --rollback
  Secrets ....... $ENV_FILE (root only)

  GitHub repository secrets (Settings > Secrets and variables > Actions > New repository secret):
    VPS_HOST      $IP
    VPS_USER      $DEPLOY_USER
    VPS_SSH_KEY   the whole private key below, including the BEGIN/END lines
  optional, pins this server's identity (recommended):
    VPS_KNOWN_HOSTS  the line(s) below
EOF
k=/etc/ssh/ssh_host_ed25519_key.pub; if [ -f "$k" ]; then echo "    $IP $(cut -d' ' -f1-2 "$k")"; fi
if [ "$NEW_KEY" = 1 ]; then
  echo
  echo "  ---- VPS_SSH_KEY (shown once; also saved in $KEY, delete it after adding the secret) ----"
  cat "$KEY"
else
  echo
  echo "  The deploy key already existed: sudo cat $KEY   (delete the file once GitHub has it)"
fi
echo
echo "  Next: push to the 'release' branch or run the 'Deploy to VPS' workflow on GitHub."
