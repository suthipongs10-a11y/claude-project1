#!/usr/bin/env bash
# Puts the game onto a server of one's own, or brings it up to date (the same command again):
#   curl -fsSL https://raw.githubusercontent.com/suthipongs10-a11y/claude-project1/claude/happy-knuth-f9wv2y/games/hd2d-adventure/server/install.sh | sudo bash -s -- [domain]
# What it makes: /opt/phasai (programs), /etc/phasai (settings), /var/lib/phasai (accounts and saves, never deleted), /var/lib/phasai-web (certificates),
# /var/backups/phasai, the services phasai, phasai-web and phasai-backup, the command `phasai`. Nothing else on the machine is changed.
# Variables: PHASAI_REPO, PHASAI_BRANCH, PHASAI_DIR (folder of the game in the repository), PHASAI_EMAIL (told to the certificate authority).
# It deletes one folder only, /opt/phasai/tmp, written out in full wherever that happens: what has to go is moved in there first.
# Everything stands in functions and the last line calls them: a download that was cut off does nothing.
set -Eeuo pipefail
export LC_ALL=C.UTF-8 PATH="$PATH:/usr/local/sbin:/usr/sbin:/sbin"; umask 022

OPT=/opt/phasai ETC=/etc/phasai DATA=/var/lib/phasai WEB=/var/lib/phasai-web BACK=/var/backups/phasai UNITS=/etc/systemd/system TMP=/opt/phasai/tmp
STEP='เริ่มต้น' DOMAIN='' ALSO='' IP='' FRONT='' PORT='' REPO='' BRANCH='' SUB='' NODE_ARCH='' CADDY_ARCH='' COMMIT='' WEB_NEW=0 SECURE=0

if [ -t 1 ]; then B=$'\e[1m' G=$'\e[32m' Y=$'\e[33m' R=$'\e[31m' N=$'\e[0m'; else B='' G='' Y='' R='' N=''; fi
step() { STEP="$1"; printf '\n%s==> %s%s\n' "$B" "$1" "$N"; }
fine() { printf '    %s✓%s %s\n' "$G" "$N" "$1"; }
note() { printf '    %s\n' "$1"; }
warn() { printf '    %s! %s%s\n' "$Y" "$1" "$N"; }
# die "what is wrong" "what to do" ...
die() { trap - ERR; printf '\n%sติดตั้งไม่สำเร็จ: %s%s\n' "$R$B" "$1" "$N" >&2; shift; local l; for l in "$@"; do printf '  %s\n' "$l" >&2; done; exit 1; }
oops() { local code=$? line=$1; die "มีปัญหาในขั้น \"$STEP\" (บรรทัด $line รหัส $code)" 'ข้อความภาษาอังกฤษเหนือบรรทัดนี้บอกสาเหตุ' 'ส่วนใหญ่แก้ได้ด้วยการรันคำสั่งเดิมอีกครั้ง รันซ้ำได้ ไม่ทำให้ข้อมูลผู้เล่นหาย' 'ถ้ายังไม่หาย ให้ก๊อปข้อความทั้งหมดบนจอไปถามคนที่ช่วยดูแล'; }
get() { curl -fsSL --proto '=https' --tlsv1.2 --connect-timeout 15 --retry 4 --retry-delay 2 "$@"; }
sweep() { rm -rf /opt/phasai/tmp; }

# ---- is this a machine it can live on
check() {
  step 'ตรวจเครื่อง'; [ "$(uname -s)" = Linux ] || die 'ใช้ได้กับ Linux เท่านั้น'
  [ "$(id -u)" = 0 ] || die 'ต้องรันด้วยสิทธิ์ root' 'ใส่ sudo หน้าคำว่า bash เช่น  curl -fsSL ... | sudo bash'
  case "$(uname -m)" in x86_64 | amd64) NODE_ARCH=x64 CADDY_ARCH=amd64 ;; aarch64 | arm64) NODE_ARCH=arm64 CADDY_ARCH=arm64 ;; *) die "ยังไม่รองรับหน่วยประมวลผลแบบ $(uname -m)" 'ใช้ VPS แบบ x86-64 หรือ arm64' ;; esac
  [ -d /run/systemd/system ] || die 'เครื่องนี้ไม่ได้ใช้ systemd' 'ถ้าอยู่ในคอนเทนเนอร์ ให้ใช้วิธี Docker แทน (ดูไฟล์ README.md ในโฟลเดอร์ server)'
  local id='' ver='' like='' name=''; if [ -r /etc/os-release ]; then id=$(. /etc/os-release; echo "${ID:-}"); ver=$(. /etc/os-release; echo "${VERSION_ID:-}"); like=$(. /etc/os-release; echo "${ID_LIKE:-}"); name=$(. /etc/os-release; echo "${PRETTY_NAME:-$ID}"); fi; local major="${ver%%.*}"; [[ "$major" =~ ^[0-9]+$ ]] || major=999
  case "$id" in ubuntu) [ "$major" -ge 20 ] || die "$name เก่าเกินไป" 'ใช้ Ubuntu 20.04 ขึ้นไป (แนะนำ 24.04)' ;; debian) [ "$major" -ge 11 ] || die "$name เก่าเกินไป" 'ใช้ Debian 11 ขึ้นไป' ;; almalinux | rocky | rhel | centos | ol) [ "$major" -ge 8 ] || die "$name เก่าเกินไป" 'ใช้รุ่น 8 ขึ้นไป' ;; fedora) ;; *) case " $like " in *debian* | *ubuntu* | *rhel* | *fedora*) warn "$name ยังไม่เคยลอง แต่ใกล้เคียงกับระบบที่ใช้ได้ จะลองติดตั้งต่อ" ;; *) die "ไม่รู้จักระบบ ${name:-นี้}" 'ใช้ Ubuntu 20.04 ขึ้นไป หรือ Debian 11 ขึ้นไป' ;; esac ;; esac
  local libc; libc=$( (getconf GNU_LIBC_VERSION 2>/dev/null || true) | awk '{print $2}'); { [ -n "$libc" ] && [ "$(printf '%s\n2.28\n' "$libc" | sort -V | head -n1)" = 2.28 ]; } || die 'ระบบนี้เก่าหรือแปลกเกินไปสำหรับ Node 22' 'ใช้ Ubuntu 20.04 ขึ้นไป หรือวิธี Docker'
  local free d mem swap; for d in /opt /var/lib; do mkdir -p "$d"; free=$(df -Pm "$d" | awk 'NR==2{print $4}'); [ "$free" -ge 500 ] || die "พื้นที่ว่างเหลือ $free MB ต้องมีอย่างน้อย 500 MB" 'ลบไฟล์ที่ไม่ใช้ หรือเพิ่มขนาดดิสก์' 'ลองล้างของชั่วคราวก่อน:  apt-get clean  หรือ  dnf clean all'; done
  mem=$(awk '/^MemTotal/{print int($2/1024)}' /proc/meminfo); swap=$(awk '/^SwapTotal/{print int($2/1024)}' /proc/meminfo); [ "$mem" -ge 300 ] || die "หน่วยความจำมี $mem MB ต้องมีอย่างน้อย 512 MB"; fine "$name, $(uname -m), หน่วยความจำ $mem MB, ดิสก์ว่าง $free MB"; [ $((mem + swap)) -ge 700 ] || warn 'หน่วยความจำน้อย เล่นได้ไม่กี่สิบคนพร้อมกัน แนะนำ 1 GB ขึ้นไป'; }

settings() {
  # what an earlier run has decided stays, unless something else is asked for now
  local old=''; if [ -r "$ETC/install.conf" ]; then old=$(conf DOMAIN) ALSO=$(conf ALSO) REPO=$(conf REPO) BRANCH=$(conf BRANCH) SUB=$(conf SUB) IP=$(conf IP); fi
  REPO="${PHASAI_REPO:-${REPO:-https://github.com/suthipongs10-a11y/claude-project1}}" BRANCH="${PHASAI_BRANCH:-${BRANCH:-claude/happy-knuth-f9wv2y}}" SUB="${PHASAI_DIR:-${SUB:-games/hd2d-adventure}}"; SUB="${SUB%/}"
  local d="${1:-}"; d="${d#http://}" d="${d#https://}"; d="${d%%/*}"; d="${d%%:*}"; d="${d%.}"; d=$(printf %s "$d" | tr '[:upper:]' '[:lower:]'); DOMAIN="$old"
  if [ -n "$d" ] && ! [[ "$d" =~ ^[0-9.]+$ ]]; then { [[ "$d" =~ ^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{0,61}[a-z0-9]$ ]] && [ ${#d} -le 253 ]; } || die "ชื่อโดเมน \"$d\" ไม่ถูกต้อง" 'ใส่แบบนี้  bash -s -- game.example.com  (ไม่ต้องมี https://)' 'โดเมนภาษาไทยให้ใช้รูปที่ขึ้นต้นด้วย xn--'; DOMAIN="$d"; fi
  [ -z "$old" ] || also "$old"; }
conf() { sed -n "s/^$1=//p" "$ETC/install.conf" | head -n1; }
# whoever plays under an old address keeps it: guests have their saves in the browser, under that very address
also() { local a k=''; for a in $ALSO "$1"; do case " $k $DOMAIN " in *" $a "*) ;; *) k="$k $a" ;; esac; done; ALSO="${k# }"; }

# ---- programs
packages() {
  step 'เตรียมโปรแกรมพื้นฐาน'; local need='' c; for c in git curl tar gzip; do command -v "$c" >/dev/null || need="$need $c"; done; [ -e /etc/ssl/certs/ca-certificates.crt ] || [ -e /etc/pki/tls/certs/ca-bundle.crt ] || [ -e /etc/pki/ca-trust/extracted/pem/tls-ca-bundle.pem ] || need="$need ca-certificates"
  if [ -z "$need" ]; then fine 'มีครบแล้ว'; return; fi; note "กำลังติดตั้ง$need"
  if command -v apt-get >/dev/null; then # a fresh machine is often busy updating itself: wait for it instead of failing
    local i; for i in 1 2 3 4 5 6; do if apt_ update; then break; fi; [ "$i" -lt 6 ] || die 'ดึงรายชื่อโปรแกรมของระบบไม่สำเร็จ' 'เครื่องที่เพิ่งสร้างมักกำลังอัปเดตตัวเอง รอ 5 นาทีแล้วรันคำสั่งเดิมอีกครั้ง'; note 'ระบบกำลังอัปเดตตัวเองอยู่ รอ 20 วินาที'; sleep 20; done
    # shellcheck disable=SC2086
    apt_ install --no-install-recommends $need
  elif command -v dnf >/dev/null; then # shellcheck disable=SC2086
    dnf -y -q install $need; else die 'ไม่พบ apt หรือ dnf' "ติดตั้งโปรแกรมเหล่านี้เองก่อน:$need"; fi; fine 'เรียบร้อย'; }
apt_() { DEBIAN_FRONTEND=noninteractive NEEDRESTART_MODE=a apt-get -y -qq -o DPkg::Lock::Timeout=300 -o Acquire::Retries=3 "$@" >/dev/null; }

game() {
  step 'ดึงตัวเกม'; local repo=$OPT/repo f head; export GIT_TERMINAL_PROMPT=0
  # 2 = the other side has answered, and there is no such branch; anything else is only a bad line
  f=0 head=''; git ls-remote --exit-code --heads "$REPO" "refs/heads/$BRANCH" >/dev/null 2>&1 || f=$?; if [ $f != 0 ]; then [ $f != 2 ] || head=$(git ls-remote --symref "$REPO" HEAD 2>/dev/null | sed -n 's#^ref: refs/heads/\(.*\)[[:space:]]HEAD$#\1#p') || true; [ -n "$head" ] || die "ติดต่อ $REPO ไม่ได้" 'ตรวจว่าเครื่องออกอินเทอร์เน็ตได้:  curl -I https://github.com' 'ถ้าได้ ให้รอสักครู่แล้วรันคำสั่งเดิมอีกครั้ง'; warn "ไม่มีสาขา $BRANCH แล้ว ใช้สาขา $head แทน"; BRANCH="$head"; fi
  # only this folder, only the newest state: a few ten MB instead of everything that ever was
  # a lock that is still there: an earlier run was killed in the middle. Then the folder is made anew
  if [ -z "$(find $repo/.git -name '*.lock' 2>/dev/null)" ] && git -C $repo rev-parse -q --verify HEAD >/dev/null 2>&1; then git -C $repo remote set-url origin "$REPO"; else [ ! -e $repo ] || mv $repo $TMP/repo; git init -q $repo; git -C $repo remote add origin "$REPO"; git -C $repo config remote.origin.promisor true; git -C $repo config remote.origin.partialclonefilter blob:none; git -C $repo sparse-checkout init --cone; fi
  git -C $repo sparse-checkout set "$SUB"; git -C $repo fetch -q --depth 1 --filter=blob:none origin "refs/heads/$BRANCH" || git -C $repo fetch -q --depth 1 origin "refs/heads/$BRANCH"; git -C $repo checkout -q -f --detach FETCH_HEAD; COMMIT=$(git -C $repo rev-parse --short=10 HEAD)
  for f in index.html somsee.html src/main.js server/server.mjs server/install.sh server/phasai; do [ -f "$repo/$SUB/$f" ] || die "ในสาขา $BRANCH ไม่มีไฟล์ $SUB/$f" 'ตรวจค่า PHASAI_BRANCH หรือรอให้ผู้พัฒนาอัปโหลดให้ครบแล้วลองใหม่'; done; fine "รุ่น $COMMIT ($(git -C $repo log -1 --format=%cd --date=format:'%Y-%m-%d %H:%M'))"; }

# our own Node: whatever is installed on the machine is left alone
own_node() {
  step 'ติดตั้ง Node 22 สำหรับเกม'; local base=https://nodejs.org/dist/latest-v22.x sums line sum file ver; if ! sums=$(get "$base/SHASUMS256.txt"); then if $OPT/node/bin/node -v >/dev/null 2>&1; then warn "ติดต่อ nodejs.org ไม่ได้ ใช้ตัวเดิม $($OPT/node/bin/node -v)"; return; fi; die 'ติดต่อ nodejs.org ไม่ได้' 'รอสักครู่แล้วรันคำสั่งเดิมอีกครั้ง'; fi
  line=$(printf '%s\n' "$sums" | grep -E "^[0-9a-f]{64}  node-v22\.[0-9]+\.[0-9]+-linux-$NODE_ARCH\.tar\.gz$" | head -n1) || die 'ไม่พบ Node สำหรับเครื่องแบบนี้'; sum="${line%% *}" file="${line##* }"; ver="${file#node-}"; ver="${ver%%-linux*}"
  if [ "$("$OPT/node-$ver/bin/node" -v 2>/dev/null || true)" != "$ver" ]; then get -o "$TMP/$file" "$base/$file"; (cd $TMP && printf '%s  %s\n' "$sum" "$file" | sha256sum -c --quiet -) || die 'ไฟล์ Node ที่โหลดมาไม่ตรงกับลายนิ้วมือของต้นทาง' 'รันคำสั่งเดิมอีกครั้ง ถ้ายังเป็นอยู่แปลว่ามีบางอย่างระหว่างทางแก้ไฟล์ อย่าฝืนใช้'
    mkdir -p $TMP/node; tar -xzf "$TMP/$file" -C $TMP/node --strip-components=1 --no-same-owner "${file%.tar.gz}/bin/node" "${file%.tar.gz}/LICENSE"; [ "$($TMP/node/bin/node -v)" = "$ver" ] || die 'Node ที่โหลดมารันบนเครื่องนี้ไม่ได้'; away "$OPT/node-$ver"; mv -T $TMP/node "$OPT/node-$ver"; fi
  point node "node-$ver"; fine "Node $ver"; }
# a name in /opt/phasai that leads to this version from now on, in one step
point() { ln -sfn "$2" "$OPT/$1.new"; mv -Tf "$OPT/$1.new" "$OPT/$1"; }
# out of the way: it goes with the folder of temporary things
away() { [ ! -e "$1" ] || mv -T "$1" "$(mktemp -d $TMP/old.XXXXXX)"; }

people() { step 'เตรียมผู้ใช้ของระบบและที่เก็บข้อมูล'; local u sh=/usr/sbin/nologin; [ -x $sh ] || sh=/sbin/nologin; for u in phasai:$DATA phasai-web:$WEB; do id "${u%%:*}" >/dev/null 2>&1 || useradd --system --user-group --no-create-home --home-dir "${u#*:}" --shell $sh "${u%%:*}"; done
  install -d -m 755 $ETC /usr/local/bin; install -d -m 750 -o phasai -g phasai $DATA; install -d -m 700 -o phasai-web -g phasai-web $WEB; install -d -m 700 $BACK; fine "ข้อมูลผู้เล่นอยู่ที่ $DATA"; }

# ---- addresses
private() { [[ "$1" =~ ^(10\.|127\.|169\.254\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[01])\.|100\.(6[4-9]|[7-9][0-9]|1[01][0-9]|12[0-7])\.|0\.) ]]; }
address() {
  step 'หาที่อยู่ของเครื่อง'; local ip='' u at; if command -v ip >/dev/null; then ip=$(ip -4 route get 1.1.1.1 2>/dev/null | sed -n 's/.* src \([0-9.]*\).*/\1/p' | head -n1) || true; fi
  # behind the provider's own router the machine does not know its address: ask outside
  if [ -z "$ip" ] || private "$ip"; then for u in https://api.ipify.org https://checkip.amazonaws.com https://icanhazip.com https://ifconfig.me/ip; do ip=$(curl -4 -fsS --max-time 8 "$u" 2>/dev/null | tr -d '[:space:]') || true; if [[ "$ip" =~ ^[0-9]{1,3}(\.[0-9]{1,3}){3}$ ]] && ! private "$ip"; then break; fi; ip=''; done; fi
  if [ -n "$ip" ]; then IP="$ip"; fi; if [ -n "$IP" ]; then fine "IP $IP"; else [ -n "$DOMAIN" ] || die 'หาที่อยู่ IP สาธารณะของเครื่องไม่พบ' 'ใส่ชื่อโดเมนที่ชี้มาเครื่องนี้ต่อท้ายคำสั่ง เช่น  bash -s -- game.example.com'; warn 'หาที่อยู่ IP สาธารณะไม่พบ ใช้เฉพาะโดเมน'; fi
  case "$DOMAIN" in '') DOMAIN="${IP//./-}.sslip.io"; note "ยังไม่มีโดเมน ใช้ชื่อฟรี $DOMAIN ซึ่งชี้มาที่เครื่องนี้อยู่แล้ว"; return ;; *.sslip.io) if [ -n "$IP" ] && [ "$DOMAIN" != "${IP//./-}.sslip.io" ]; then warn "IP ของเครื่องเปลี่ยนไปแล้ว ใช้ชื่อใหม่ ${IP//./-}.sslip.io"; DOMAIN="${IP//./-}.sslip.io"; fi; return ;; esac
  at=$(getent ahostsv4 "$DOMAIN" 2>/dev/null | awk '{print $1}' | sort -u | tr '\n' ' ') || true; if [ -z "$at" ]; then warn "โดเมน $DOMAIN ยังไม่ชี้ไปที่ไหน เพิ่มระเบียน A ให้ชี้มาที่ ${IP:-IP ของเครื่องนี้} (อาจใช้เวลาสักพัก แล้ว https จะเริ่มทำงานเอง)"; elif [ -n "$IP" ] && [[ " $at" != *" $IP "* ]]; then warn "โดเมน $DOMAIN ชี้ไปที่ ${at% } แต่เครื่องนี้คือ $IP แก้ระเบียน A ให้ตรงกัน (ถ้าใช้ Cloudflare ให้ปิดเมฆสีส้มเป็น DNS only)"; else fine "โดเมน $DOMAIN ชี้มาถูกแล้ว"; fi; }
# does anybody listen on this port (a machine without IPv6 has no tcp6: that is no failure)
taken() { local p; p=$(printf ':%04X' "$1"); { cat /proc/net/tcp /proc/net/tcp6 2>/dev/null || true; } | awk -v p="$p" '$4 == "0A" && substr($2, length($2) - 4) == p { f = 1 } END { exit !f }'; }
alive() { systemctl is-active -q "$1" 2>/dev/null; }

# ---- what runs
# put <file> [mode]: writes stdin there in one step; true if that has changed something
put() { local new old=''; new=$(cat; printf .); if [ -f "$1" ]; then old=$(cat "$1"; printf .); fi; [ "$new" != "$old" ] || return 1; printf %s "${new%.}" >"$1.new"; chmod "${2:-644}" "$1.new"; mv -f "$1.new" "$1"; }
keep_env() { grep -q "^$1=" $ETC/phasai.env 2>/dev/null || printf '%s=%s\n' "$1" "$2" >>$ETC/phasai.env; }
release() { # a copy of its own for each version: the running one is not touched, and going back is one link
  local f; if [ ! -f "$OPT/game-$COMMIT/.version" ]; then mkdir -p $TMP/game; for f in index.html somsee.html src assets vendor lang web server; do cp -R "$OPT/repo/$SUB/$f" $TMP/game/; done; printf 'VERSION=%s\n' "$COMMIT" >$TMP/game/.version; chmod -R u=rwX,go=rX $TMP/game; away "$OPT/game-$COMMIT"; mv -T $TMP/game "$OPT/game-$COMMIT"; fi; point game "game-$COMMIT"; }

service() {
  step 'ตั้งค่าเกมให้เปิดเองเสมอ'; local mem max prev d; if [ ! -f $ETC/phasai.env ]; then printf '# settings of the game server; after a change:  phasai restart\n' >$ETC/phasai.env; fi
  PORT=$(sed -n 's/^PORT=//p' $ETC/phasai.env | head -n1); if [ -z "$PORT" ] || { ! alive phasai.service && taken "$PORT"; }; then PORT=8080; while taken "$PORT"; do PORT=$((PORT + 1)); [ "$PORT" -lt 8180 ] || die 'ไม่มีพอร์ตว่างระหว่าง 8080 ถึง 8179'; done; sed -i '/^PORT=/d' $ETC/phasai.env; fi; keep_env PORT "$PORT"; keep_env HOST 127.0.0.1; keep_env MAXP 500; keep_env PROXY loopback
  # leave the machine room for itself: at most 60 % of the memory, 1 GB at most
  mem=$(awk '/^MemTotal/{print int($2/1024)}' /proc/meminfo); max=$((mem * 6 / 10)); [ "$max" -le 1024 ] || max=1024; [ "$max" -ge 220 ] || max=220
  put $UNITS/phasai.service <<UNIT || true
[Unit]
Description=Phasai game server
After=network-online.target
Wants=network-online.target
StartLimitIntervalSec=0

[Service]
User=phasai
Group=phasai
WorkingDirectory=$DATA
Environment=NODE_ENV=production DATA=$DATA ROOT=$OPT/game
EnvironmentFile=$ETC/phasai.env
EnvironmentFile=-$OPT/game/.version
ExecStart=$OPT/node/bin/node --max-old-space-size=$((max * 6 / 10)) $OPT/game/server/server.mjs
Restart=always
RestartSec=2
TimeoutStopSec=20
LimitNOFILE=65536
MemoryMax=${max}M
UMask=0077
NoNewPrivileges=yes
ProtectSystem=strict
ReadWritePaths=$DATA
ProtectHome=yes
PrivateTmp=yes
PrivateDevices=yes
ProtectKernelTunables=yes
ProtectKernelModules=yes
ProtectControlGroups=yes
RestrictAddressFamilies=AF_INET AF_INET6 AF_UNIX
RestrictNamespaces=yes
RestrictRealtime=yes
RestrictSUIDSGID=yes
LockPersonality=yes
CapabilityBoundingSet=
SystemCallArchitectures=native

[Install]
WantedBy=multi-user.target
UNIT
  put $UNITS/phasai-backup.service <<UNIT || true
[Unit]
Description=Backup of the accounts and saves of the Phasai game server

[Service]
Type=oneshot
ExecStart=/usr/local/bin/phasai backup
UMask=0077
NoNewPrivileges=yes
ProtectSystem=strict
ReadWritePaths=$BACK $DATA
ProtectHome=yes
PrivateTmp=yes
UNIT
  put $UNITS/phasai-backup.timer <<'UNIT' || true
[Unit]
Description=Daily backup of the Phasai game server

[Timer]
OnCalendar=*-*-* 04:17
RandomizedDelaySec=15min
Persistent=true

[Install]
WantedBy=timers.target
UNIT
  put /usr/local/bin/phasai 755 <"$OPT/repo/$SUB/server/phasai" || true; prev=$(readlink $OPT/game 2>/dev/null || true); release; label; systemctl daemon-reload; systemctl enable -q phasai.service phasai-backup.timer; systemctl restart phasai.service; systemctl start phasai-backup.timer
  if ! healthy; then journalctl -u phasai -n 25 --no-pager 2>/dev/null || true; if [ -n "$prev" ] && [ "$prev" != "game-$COMMIT" ] && [ -d "$OPT/$prev" ]; then point game "$prev"; systemctl restart phasai.service; if COMMIT="${prev#game-}" healthy; then die "รุ่นใหม่ $COMMIT เปิดไม่ขึ้น จึงกลับไปใช้รุ่นเดิมให้แล้ว" 'เกมยังเล่นได้ตามปกติ รอผู้พัฒนาแก้แล้วค่อยอัปเดตใหม่'; fi; fi; die 'เกมเปิดไม่ขึ้น' 'ดูสาเหตุ:  phasai logs' 'ลองใหม่:  phasai restart'; fi
  # the last version stays, in case one wants to go back; older ones go
  for d in $OPT/game-*; do case "${d##*/}" in "game-$COMMIT" | "$prev") ;; *) away "$d" ;; esac; done; for d in $OPT/node-*; do [ "${d##*/}" = "$(readlink $OPT/node)" ] || away "$d"; done; fine "เกมทำงานแล้วที่ 127.0.0.1:$PORT"; }
healthy() { local i; for i in $(seq 1 40); do if [[ "$(curl -fsS --noproxy '*' --max-time 3 "http://127.0.0.1:$PORT/healthz" 2>/dev/null || true)" == *"\"version\":\"$COMMIT\""* ]]; then return 0; fi; sleep 0.5; done; return 1; }
# SELinux (Alma, Rocky, Fedora): files that came by a detour carry the wrong label
label() { if command -v restorecon >/dev/null; then restorecon -R $OPT $ETC $DATA $WEB /usr/local/bin/phasai $UNITS 2>/dev/null || true; fi; }

# ---- https in front
own_caddy() {
  local v='' url=https://github.com/caddyserver/caddy/releases file sum have; have=$($OPT/bin/caddy version 2>/dev/null | awk '{print $1}') || true; mkdir -p $OPT/bin
  v=$(get -o /dev/null -I -w '%{url_effective}' "$url/latest" 2>/dev/null | sed -n 's#.*/tag/v\(2\.[0-9]*\.[0-9]*\)$#\1#p') || true
  if [ -n "$v" ] && [ "$have" = "v$v" ]; then return 0; fi
  if [ -n "$v" ]; then file="caddy_${v}_linux_$CADDY_ARCH.tar.gz"; if get -o "$TMP/$file" "$url/download/v$v/$file" && sum=$(get "$url/download/v$v/caddy_${v}_checksums.txt" | awk -v f="$file" '$2 == f { print $1 }') && [ "${#sum}" = 128 ]; then (cd $TMP && printf '%s  %s\n' "$sum" "$file" | sha512sum -c --quiet -) || die 'ไฟล์ Caddy ที่โหลดมาไม่ตรงกับลายนิ้วมือของต้นทาง' 'รันคำสั่งเดิมอีกครั้ง ถ้ายังเป็นอยู่อย่าฝืนใช้'; tar -xzf "$TMP/$file" -C $TMP --no-same-owner caddy; if take_caddy $TMP/caddy; then return 0; fi; fi; fi
  if [ -n "$have" ]; then warn "โหลด Caddy รุ่นใหม่ไม่ได้ ใช้ตัวเดิม $have"; return 0; fi; note 'โหลด Caddy จากต้นทางไม่ได้ ลองของระบบแทน'
  # the distribution's package, but only the program in it: its service would want the same ports
  if command -v apt-get >/dev/null; then apt_ update || true; if (cd $TMP && apt-get -qq -o APT::Sandbox::User=root download caddy >/dev/null 2>&1) && dpkg-deb -x $TMP/caddy_*.deb $TMP/deb; then take_caddy $TMP/deb/usr/bin/caddy; return; fi
  elif command -v dnf >/dev/null; then if dnf -y -q install caddy >/dev/null 2>&1; then take_caddy "$(command -v caddy)"; return; fi; fi; return 1; }
take_caddy() { chmod 755 "$1" && "$1" version >/dev/null 2>&1 || return 1; install -m 755 "$1" $OPT/bin/caddy.new; mv -f $OPT/bin/caddy.new $OPT/bin/caddy; WEB_NEW=1; }
hosts() { local a; printf %s "$DOMAIN"; for a in $ALSO; do [ "$a" = "$DOMAIN" ] || printf ', %s' "$a"; done; }
# www in front of the name leads to the game, if it points here too. Not a second address: guests have their traveller under one name only
www() { local w="www.$DOMAIN" at; case "$DOMAIN" in www.* | *.sslip.io) return 0 ;; esac; case " $ALSO " in *" $w "*) return 0 ;; esac; at=$(getent ahostsv4 "$w" 2>/dev/null | awk '{print $1}') || true; if { [ -n "$IP" ] && printf '%s\n' "$at" | grep -qxF "$IP"; } || { [ -z "$at" ] && grep -qF "$w {" $ETC/Caddyfile 2>/dev/null; }; then printf '\n%s {\n\tredir https://%s{uri}\n}\n' "$w" "$DOMAIN"; fi; }
# the web site of the game and the address where it is played (web.mjs): each as soon as it points here. A name that is served already stays when the lookup only fails
SITE=''
site() { local a at k=''; case "${SITE:=$(sed -n 's/^SITE=//p' $ETC/phasai.env 2>/dev/null | head -n1 || true)}" in '') SITE=godclassonline.com ;; esac; for a in "$SITE" "play.$SITE" "www.$SITE"; do case " $DOMAIN $ALSO $([[ "$DOMAIN" == www.* ]] || echo "www.$DOMAIN") " in *" $a "*) continue ;; esac; at=$(getent ahostsv4 "$a" 2>/dev/null | awk '{print $1}') || true
  if { [ -n "$IP" ] && printf '%s\n' "$at" | grep -qxF "$IP"; } || { [ -z "$at" ] && grep -qE "^([^{]*, )?${a//./\\.}(,| \{)" $ETC/Caddyfile 2>/dev/null; }; then k="$k $a"; fi; done; [ -z "$k" ] || { k="${k# }"; printf '\n%s {\n\timport game\n}\n' "${k// /, }"; }; }
caddyfile() { : "${PHASAI_EMAIL:=$(sed -n 's/^\temail //p' $ETC/Caddyfile 2>/dev/null | head -n1 || true)}"; cat <<CONF
# written by the installer of the game; a change is overwritten by the next update
{
	admin off
$([ -z "${PHASAI_EMAIL:-}" ] || printf '\temail %s\n' "$PHASAI_EMAIL")
	servers {
		protocols h1 h2
		timeouts {
			read_header 15s
			idle 3m
		}
	}
}

(game) {
	reverse_proxy 127.0.0.1:$PORT {
		# the game starts anew after an update: wait for it instead of showing an error
		lb_try_duration 15s
		lb_try_interval 250ms
		transport http {
			keepalive 60s
		}
	}
}

$(hosts) {
	import game
}
$(www)
$(site)
$([ -z "$IP" ] || printf '\nhttp://%s {\n\timport game\n}\n' "$IP")
CONF
}
front() {
  step 'เปิด https'; local busy='' p who='โปรแกรมอื่น'; if ! alive phasai-web.service; then for p in 80 443; do if taken $p; then busy="$busy $p"; fi; done; fi
  if [ -n "$busy" ]; then FRONT=other; systemctl disable -q --now phasai-web.service 2>/dev/null || true; if pgrep -x nginx >/dev/null; then who=nginx; elif pgrep -x 'apache2|httpd' >/dev/null; then who=apache; fi; warn "พอร์ต$busy มี $who ใช้อยู่ จะไม่ไปยุ่งกับมัน ต้องบอกให้มันส่งต่อมาที่เกมเอง (วิธีอยู่ท้ายนี้)"; return; fi
  FRONT=caddy; own_caddy || die 'โหลด Caddy (ตัวทำ https) ไม่ได้' "ตัวเกมทำงานแล้วที่ 127.0.0.1:$PORT แต่ยังเปิดจากข้างนอกไม่ได้" 'รอสักครู่แล้วรันคำสั่งเดิมอีกครั้ง'
  if caddyfile | put $ETC/Caddyfile; then WEB_NEW=1; fi; HOME=$TMP XDG_DATA_HOME=$TMP XDG_CONFIG_HOME=$TMP $OPT/bin/caddy validate --config $ETC/Caddyfile --adapter caddyfile >$TMP/caddy.log 2>&1 || { cat $TMP/caddy.log >&2; die 'ค่าตั้งของ https ไม่ผ่านการตรวจ' 'แจ้งผู้พัฒนาพร้อมข้อความข้างบน'; }
  if put $UNITS/phasai-web.service <<UNIT
[Unit]
Description=HTTPS in front of the Phasai game server
After=network-online.target phasai.service
Wants=network-online.target
StartLimitIntervalSec=0

[Service]
Type=notify
User=phasai-web
Group=phasai-web
Environment=HOME=$WEB XDG_DATA_HOME=$WEB XDG_CONFIG_HOME=$WEB
ExecStart=$OPT/bin/caddy run --config $ETC/Caddyfile --adapter caddyfile
Restart=always
RestartSec=3
TimeoutStopSec=10
LimitNOFILE=65536
AmbientCapabilities=CAP_NET_BIND_SERVICE
CapabilityBoundingSet=CAP_NET_BIND_SERVICE
NoNewPrivileges=yes
ProtectSystem=strict
ReadWritePaths=$WEB
ProtectHome=yes
PrivateTmp=yes
PrivateDevices=yes
ProtectKernelTunables=yes
ProtectKernelModules=yes
ProtectControlGroups=yes
RestrictNamespaces=yes
RestrictRealtime=yes
RestrictSUIDSGID=yes
LockPersonality=yes

[Install]
WantedBy=multi-user.target
UNIT
  then WEB_NEW=1; fi
  label; systemctl daemon-reload; systemctl enable -q phasai-web.service; if [ $WEB_NEW = 1 ] || ! alive phasai-web.service; then systemctl restart phasai-web.service || { journalctl -u phasai-web -n 25 --no-pager 2>/dev/null || true; die 'ตัวทำ https เปิดไม่ขึ้น' 'ดูสาเหตุ:  phasai logs'; }; fi; fine "Caddy $($OPT/bin/caddy version | awk '{print $1}')"; firewall; }
# only what is needed, and only if a firewall is on; the provider's own one cannot be seen from here
firewall() {
  local ufw=0 r; if command -v ufw >/dev/null && [[ "$(LC_ALL=C ufw status 2>/dev/null || true)" == 'Status: active'* ]]; then ufw=1; ufw allow 80/tcp >/dev/null; ufw allow 443/tcp >/dev/null; fine 'เปิดพอร์ต 80 และ 443 ใน ufw แล้ว'; fi
  if command -v firewall-cmd >/dev/null && firewall-cmd --state >/dev/null 2>&1; then firewall-cmd -q --permanent --add-service=http; firewall-cmd -q --permanent --add-service=https; firewall-cmd -q --reload; fine 'เปิดพอร์ต 80 และ 443 ใน firewalld แล้ว'
  elif [ $ufw = 0 ] && command -v iptables >/dev/null; then r=$(iptables -S INPUT 2>/dev/null || true); if grep -Eq '^-P INPUT DROP|^-A INPUT -j (REJECT|DROP)' <<<"$r" && ! grep -Eq 'dports? [0-9,]*\b80\b.*ACCEPT' <<<"$r"; then warn 'เครื่องนี้มีกฎ iptables ที่กันพอร์ต 80 และ 443 อยู่ (พบบ่อยใน Oracle Cloud) เปิดเองด้วยคำสั่งนี้:'; note 'sudo iptables -I INPUT -p tcp -m multiport --dports 80,443 -j ACCEPT && sudo netfilter-persistent save'; fi; fi; }

remember() { put $ETC/install.conf <<CONF || true
DOMAIN=$DOMAIN
ALSO=$ALSO
IP=$IP
REPO=$REPO
BRANCH=$BRANCH
SUB=$SUB
FRONT=$FRONT
CONF
}

# ---- does it answer, and what to do now
answers() { [[ "$(curl -fsS --noproxy '*' --max-time 8 "$@" 2>/dev/null || true)" == *'"ok":true'* ]]; }
finish() {
  step 'ตรวจว่าเปิดได้จริง'; local i line='────────────────────────────────────────────────────────────'; if [ $FRONT = caddy ]; then if [ -n "$IP" ]; then if answers --retry 5 --retry-connrefused -H "Host: $IP" http://127.0.0.1/healthz; then fine "http://$IP ตอบแล้ว"; else warn "http://$IP ยังไม่ตอบ"; fi; fi; note 'กำลังขอใบรับรอง https (ไม่เกิน 2 นาที)'; for i in $(seq 1 "${PHASAI_WAIT:-40}"); do if answers --resolve "$DOMAIN:443:127.0.0.1" "https://$DOMAIN/healthz"; then SECURE=1; break; fi; sleep 3; done; if [ $SECURE = 1 ]; then fine "https://$DOMAIN ตอบแล้ว"; fi; else answers "http://127.0.0.1:$PORT/healthz" && fine 'ตัวเกมตอบแล้ว'; fi
  printf '\n%s%s%s\n' "$G" "$line" "$N"; if [ $FRONT = other ]; then printf '  %sเกมทำงานแล้ว%s แต่ต้องต่อกับเว็บเซิร์ฟเวอร์เดิมของเครื่องก่อน\n' "$B" "$N"; elif [ $SECURE = 1 ]; then printf '  %sเกมพร้อมเล่นแล้ว เปิดที่%s\n\n      %shttps://%s%s\n' "$B" "$N" "$B$G" "$DOMAIN" "$N"; else printf '  %sเกมทำงานแล้ว แต่ https ยังไม่พร้อม%s\n\n' "$B" "$N"; [ -z "$IP" ] || printf '      ลองเปิด   %shttp://%s%s\n' "$B" "$IP" "$N"; printf '      ที่อยู่จริง  https://%s\n' "$DOMAIN"; fi; printf '%s%s%s\n' "$G" "$line" "$N"
  if [ $FRONT = other ]; then other_web; elif [ $SECURE != 1 ]; then printf '\nสาเหตุที่พบบ่อย\n  1. ผู้ให้บริการ VPS มีไฟร์วอลล์ของตัวเอง: เข้าหน้าเว็บของเขา เปิด TCP 80 และ 443 ขาเข้า\n  2. โดเมนยังไม่ชี้มาที่ %s\n  แก้แล้วไม่ต้องติดตั้งใหม่ ระบบลองขอใบรับรองเองเรื่อย ๆ ดูผลด้วย  phasai status\n' "${IP:-เครื่องนี้}"; fi
  printf '\nคำสั่งที่ใช้บ่อย\n  phasai status    ดูว่าทำงานอยู่ไหม มีกี่คน\n  phasai update    อัปเดตเกม\n  phasai backup    สำรองข้อมูลเดี๋ยวนี้ (ระบบทำเองทุกวันอยู่แล้ว)\n  phasai help      คำสั่งทั้งหมด\n\n'; }
other_web() { cat <<CONF

ถ้าเป็น nginx สร้างไฟล์ /etc/nginx/conf.d/phasai.conf ใส่ข้อความนี้ แล้วรัน  sudo nginx -t && sudo systemctl reload nginx

map \$http_upgrade \$phasai_connection { default upgrade; '' ''; }
server {
    listen 80;$([ ! -e /proc/net/tcp6 ] || printf '\n    listen [::]:80;')
    server_name $DOMAIN;
    client_max_body_size 1m;
    location / {
        proxy_pass http://127.0.0.1:$PORT;
        proxy_http_version 1.1;
        proxy_set_header Host \$http_host;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection \$phasai_connection;
        proxy_read_timeout 3600s;
    }
}

จากนั้นขอ https ด้วย  sudo certbot --nginx -d $DOMAIN
(บน Alma, Rocky, Fedora ให้รัน  sudo setsebool -P httpd_can_network_connect 1  ด้วย)

ถ้าเป็น Apache 2.4.47 ขึ้นไป เปิด mod_proxy กับ mod_proxy_http แล้วใส่ใน VirtualHost ของ $DOMAIN

    ProxyPreserveHost On
    ProxyPass / http://127.0.0.1:$PORT/ upgrade=websocket
CONF
}

# a name of the web site points here since a moment ago: only https has to learn it, the game goes on. Called by `phasai auto run`
names() { settings; PORT=$(sed -n 's/^PORT=//p' $ETC/phasai.env | head -n1); [ -n "$PORT" ] && [ "$(conf FRONT)" = caddy ] || return 0; local n=$ETC/Caddyfile.next; caddyfile >$n; if cmp -s $n $ETC/Caddyfile; then rm -f /etc/phasai/Caddyfile.next; return 0; fi
  if ! HOME=$OPT XDG_DATA_HOME=$OPT/.caddy XDG_CONFIG_HOME=$OPT/.caddy $OPT/bin/caddy validate --config $n --adapter caddyfile >/dev/null 2>&1; then rm -f /etc/phasai/Caddyfile.next; echo 'ค่าตั้งของ https ไม่ผ่านการตรวจ ใช้ของเดิมต่อ'; return 0; fi; chmod 644 $n; mv -f $n $ETC/Caddyfile; label; systemctl restart phasai-web.service; echo 'เพิ่มชื่อเว็บใหม่เข้า https แล้ว'; }

main() {
  if [ "${PHASAI_STAGE:-}" = names ]; then names; return; fi
  trap 'oops $LINENO' ERR; exec </dev/null # nothing in here may read the rest of the script
  if [ -z "${PHASAI_STAGE:-}" ]; then check; else check >/dev/null; fi; settings "${1:-}"; mkdir -p $OPT; sweep; mkdir -m 700 $TMP; trap sweep EXIT
  if [ -z "${PHASAI_STAGE:-}" ]; then packages; game # what was just fetched knows best how it wants to be set up
    install -m 755 "$OPT/repo/$SUB/server/install.sh" $OPT/install.sh; trap - EXIT; export PHASAI_STAGE=2 PHASAI_BRANCH="$BRANCH" PHASAI_REPO="$REPO" PHASAI_DIR="$SUB"; exec bash $OPT/install.sh "$DOMAIN"; fi
  COMMIT=$(git -C $OPT/repo rev-parse --short=10 HEAD); own_node; people; address; service; front; remember; finish; }

{ main "$@"; exit; }
