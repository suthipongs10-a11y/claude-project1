# FATEKNIGHT บนเครื่องที่ใช้ร่วมกับ EggPact — คู่มือสำหรับผู้ลงระบบ

ชุดนี้ (`fateknight/deploy/shared-host/`) ใช้ลง FATEKNIGHT บน **เครื่องที่มีเกมอื่นรันอยู่แล้ว** (เครื่อง EggPact: Ubuntu 24.04,
2 คอร์, RAM 3.8 GB, nginx ฟัง 80/443, รับ 80/443 จาก Cloudflare เท่านั้น) โดยไม่แตะของ EggPact เลย

> **ห้ามรัน `fateknight/deploy/install.sh` บนเครื่องนี้เด็ดขาด** — สคริปต์นั้นสำหรับเครื่องเปล่าที่ FATEKNIGHT อยู่เครื่องเดียว
> มันติดตั้ง Caddy บน 80/443, เขียนกฎ ufw ใหม่, ติดตั้ง fail2ban ฯลฯ ซึ่งจะชนกับ EggPact
> ชุดนี้ตรวจและ **ปฏิเสธการทำงาน** ถ้าเจอร่องรอยว่า `install.sh` เคยรันบนเครื่อง

ไม่มีขั้นตอนไหนในคู่มือนี้ที่บิลด์ ติดตั้งแพ็กเกจ หรือรัน `npm` บนเครื่อง — ไฟล์ที่บิลด์เสร็จแล้วมาจาก GitHub Actions

---

## 1. ชุดนี้แตะอะไร และไม่แตะอะไร

| สร้าง/แก้ (เฉพาะของ FATEKNIGHT) | ไม่แตะเลย |
|---|---|
| ผู้ใช้ระบบ `fateknight` (ไม่มี shell ล็อกอิน) | แพ็กเกจ (ไม่มี `apt`/`npm install` บนเครื่อง) |
| `/opt/fateknight/releases/<รุ่น>` + ลิงก์ `current`, `previous` (เจ้าของ root, แอปอ่านได้อย่างเดียว) | nginx config ของใคร และไม่ reload/restart nginx เอง |
| `/var/lib/fateknight` ฐานข้อมูล SQLite | ufw / iptables / fail2ban / Caddy |
| `/var/backups/fateknight` สำรองรายวัน | บริการอื่นทุกตัว (สั่ง restart เฉพาะ `fateknight.service`) |
| `/etc/fateknight/server.env` (root 0600, มี `SERVER_SECRET` ที่สุ่มบนเครื่อง) | พอร์ตอื่น: แอปฟังที่ `127.0.0.1:8100` เท่านั้น |
| `/etc/systemd/system/fateknight.service`, `fateknight-backup.service`, `fateknight-backup.timer` | ไฟล์/ผู้ใช้/ฐานข้อมูลของ EggPact |

ข้อจำกัดทรัพยากรใน `fateknight.service` (EggPact มาก่อนเสมอ):
`CPUQuota=50%` (ครึ่งคอร์), `CPUWeight=20`, `IOWeight=20`, `Nice=5`, `MemoryHigh≈595M`, `MemoryMax=700M`,
`TasksMax=128`, `OOMScoreAdjust=300` (ถ้า RAM หมด เคอร์เนลเลือกฆ่าเกมนี้ก่อน EggPact), `VERIFY_WORKERS=1`,
`IPAddressAllow=localhost` (คุยกับเครื่องตัวเองได้อย่างเดียว ไม่ออกเน็ต) และ hardening แบบเดียวกับชุดเดิม
(`ProtectSystem=strict`, `ProtectHome`, `NoNewPrivileges`, เขียนได้เฉพาะ `/var/lib/fateknight` และ `/var/backups/fateknight`)

งานสำรองรายวัน: `fateknight-backup.timer` เวลาราว 03:10–04:00 น. (สุ่มเลื่อน) จำกัด `CPUQuota=25%`, `IOSchedulingClass=idle`
สำรองแบบออนไลน์ (ไม่ต้องหยุดเกม) เก็บ 14 วัน แล้วค่อยลบบันทึก ledger ที่เก่ากว่า 90 วัน (`LEDGER_KEEP_DAYS`) ทีละน้อย

---

## 2. สิ่งที่ต้องมีก่อน

1. Node.js 22 แบบติดตั้งทั้งระบบ (ของ EggPact ที่ `/usr/bin/node` ใช้ได้) — ตรวจ: `node -v` ต้องขึ้น `v22.`
   (ถ้า node อยู่ใต้ `/home` หรือ `/root` เช่นติดตั้งผ่าน nvm สคริปต์จะปฏิเสธ เพราะบริการที่ล็อกไว้มองไม่เห็นโฟลเดอร์นั้น)
2. พอร์ต 8100 ว่าง — ตรวจ: `ss -ltnp | grep 8100` ต้องไม่มีผลลัพธ์ (ใช้พอร์ตอื่นได้ด้วย `PORT=...`)
3. โดเมนของเกม (เช่น `fateknight.<โดเมนของเจ้าของ>`) อยู่บน Cloudflare
4. ไฟล์จาก GitHub (ขั้นที่ 3)

---

## 3. สร้างไฟล์รุ่น (ทำบน GitHub ไม่ใช่บนเครื่อง)

1. GitHub → repo → **Actions** → **FATEKNIGHT release tarball** → **Run workflow** → เลือกสาขา → Run
   (เวิร์กโฟลว์นี้ **บิลด์อย่างเดียว ไม่ส่งอะไรขึ้นเครื่อง** ไม่มีกุญแจ SSH ไม่มีรหัสลับ)
2. รอจนเขียว (~5–10 นาที: บิลด์ + เทสต์ + ทดลองเปิดเซิร์ฟเวอร์จากไฟล์ที่แพ็กด้วย node อย่างเดียว)
3. ดาวน์โหลด artifact `fateknight-release-<sha>` (zip) แตกออกจะได้
   - `fateknight-<id>.tar.gz` (ตัวเกม + เซิร์ฟเวอร์ + `node_modules` สำเร็จรูปสำหรับ Linux x64/Node 22)
   - `fateknight-<id>.tar.gz.sha256`
   - `fateknight/deploy/shared-host/` (สคริปต์ชุดนี้ + ตัวอย่าง nginx)

ทางเลือก: บนเครื่อง Linux x64 ที่มี Node 22 (ไม่ใช่เครื่อง EggPact) `bash fateknight/deploy/shared-host/pack.sh release-out`

---

## 4. ส่งไฟล์ขึ้นเครื่อง

จากเครื่องของผู้ลง (ใส่ชื่อจริงแทน `<id>` และ `<เครื่อง>`):

```
ssh <เครื่อง> 'sudo install -d -m 0700 /root/fateknight-upload'
scp fateknight-<id>.tar.gz fateknight-<id>.tar.gz.sha256 \
    fateknight/deploy/shared-host/install-shared.sh fateknight/deploy/shared-host/deploy-shared.sh \
    fateknight/deploy/shared-host/nginx-fateknight*.example  <เครื่อง>:/tmp/
ssh <เครื่อง>
sudo mv /tmp/fateknight-* /tmp/install-shared.sh /tmp/deploy-shared.sh /tmp/nginx-fateknight*.example /root/fateknight-upload/
sudo -i
cd /root/fateknight-upload
sha256sum -c fateknight-<id>.tar.gz.sha256        # ต้องขึ้น OK
```

---

## 5. ติดตั้งครั้งแรก (ครั้งเดียว)

ดูก่อนว่าจะทำอะไรบ้าง (ไม่เปลี่ยนอะไรเลย):

```
DOMAIN=fateknight.example.com bash install-shared.sh --dry-run
```

ถ้าเห็นด้วย ค่อยรันจริง:

```
DOMAIN=fateknight.example.com bash install-shared.sh
```

ค่าเปลี่ยนได้ (ใส่หน้าคำสั่ง): `PORT=8100 APP_USER=fateknight CPU_QUOTA=50% MEM_MAX=700M`

สคริปต์จะ **ปฏิเสธ** (และไม่เปลี่ยนอะไร) ถ้า: พอร์ตมีโปรแกรมอื่นใช้อยู่, มี `fateknight.service`/โฟลเดอร์/ผู้ใช้ชื่อเดียวกันที่ชุดนี้
ไม่ได้สร้าง, เจอร่องรอยของ `install.sh` แบบเครื่องเดี่ยว, ไม่มี systemd, ไม่มี Node 22 ที่ใช้ได้ — รันซ้ำได้ปลอดภัย
(`SERVER_SECRET` เดิมและบรรทัดที่เพิ่มเองใน `server.env` ถูกเก็บไว้)

ตอนจบสคริปต์ **พิมพ์** nginx config สองชิ้นออกมา (ใส่โดเมน/พอร์ตให้แล้ว) — ยังไม่ได้ติดตั้ง ดูขั้นที่ 7

---

## 6. ลงรุ่นแรก / ทุกครั้งที่อัปเดต

```
bash /root/fateknight-upload/deploy-shared.sh /root/fateknight-upload/fateknight-<id>.tar.gz
```

สคริปต์ทำตามลำดับ และหยุดทันทีถ้าขั้นไหนพัง (ก่อนสลับรุ่น = ของเดิมไม่ถูกแตะ):
1. ตรวจ SHA-256 กับไฟล์ `.sha256`
2. แตกไฟล์ไปที่ `/opt/fateknight/releases/<id>` (เจ้าของ root, แอปอ่านได้อย่างเดียว)
3. ลองโหลดโมดูล SQLite ด้วย node ของเครื่อง ในนามผู้ใช้ `fateknight`
4. สำรองฐานข้อมูลแบบออนไลน์ไปที่ `/var/backups/fateknight` (ถ้ามีฐานข้อมูลแล้ว)
5. migration ฐานข้อมูล (ในนาม `fateknight`; แต่ละขั้นเป็น transaction)
6. สลับลิงก์ `current` แบบ atomic → `systemctl restart fateknight.service` (บริการเดียว)
7. ตรวจ `http://127.0.0.1:8100/api/v1/health` ต้องตอบ `ok` **และรายงานรุ่นใหม่** ภายใน 40 วินาที
8. ไม่ผ่าน → สลับกลับรุ่นก่อนหน้า restart อีกครั้ง ตรวจซ้ำ แล้วจบด้วย exit 1
9. ผ่าน → เก็บไว้ 3 รุ่นล่าสุด (ไม่ลบรุ่นปัจจุบัน/รุ่นก่อนหน้า) พิมพ์รุ่นก่อน/หลัง

บันทึกการลง: `/opt/fateknight/deploy.log` — ดูรุ่นที่มี: `bash deploy-shared.sh --list`

ระหว่างลงรุ่นใหม่ผู้เล่นไม่ต้องทำอะไร: เซิร์ฟเวอร์ยังเสิร์ฟไฟล์ JS/CSS ของรุ่นก่อนให้หน้าที่เปิดค้างอยู่ และหน้าเก่าที่ส่งคำสั่ง
มาจะได้ป้าย **"มีเวอร์ชันใหม่ — แตะเพื่อโหลดใหม่"** แทนการเล่นต่อด้วยกติการุ่นเก่า (ความคืบหน้าทั้งหมดอยู่บนเซิร์ฟเวอร์)

---

## 7. nginx (ผู้ดูแลเครื่องตรวจแล้ววางเอง)

ชุดนี้ไม่แตะ nginx เลย ผู้ดูแลเครื่องทำเอง:

1. **ใบรับรองระหว่าง Cloudflare กับเครื่อง** (Cloudflare SSL/TLS = Full (strict)) เลือกอย่างใดอย่างหนึ่ง
   - สร้าง Cloudflare Origin Certificate สำหรับชื่อนี้ (Cloudflare → SSL/TLS → Origin Server → Create certificate)
     เก็บเป็น `/etc/ssl/fateknight/origin.pem` และ `origin.key` (`chmod 600` ไฟล์ key, เจ้าของ root)
   - หรือถ้าใบรับรองที่ EggPact ใช้อยู่ครอบคลุมชื่อนี้แล้ว (เช่น wildcard) ใช้ path เดียวกับ EggPact
   (ไม่ได้สมมติว่า EggPact ทำแบบไหน — ดูจาก server block ของ EggPact)
2. `nginx-fateknight-zones.conf.example` → `/etc/nginx/conf.d/fateknight-zones.conf` (ระดับ http: `limit_req_zone fk_api` + `upstream fateknight_app`)
3. `nginx-fateknight.conf.example` → `/etc/nginx/sites-available/fateknight` + ลิงก์ใน `sites-enabled/`
   - คัดลอกบรรทัด `listen` จาก server block 443 ของ EggPact ให้ตรงกัน (nginx 1.24 ของ Ubuntu 24.04 ใช้ `listen 443 ssl http2;` แทน `http2 on;`)
   - อย่าใส่ `default_server`
4. `nginx -t` ต้องผ่าน แล้ว `systemctl reload nginx` (reload ไม่ใช่ restart)

สิ่งที่ server block ทำ: `proxy_pass` ไป `127.0.0.1:8100`, IP จริงของผู้เล่นจาก `CF-Connecting-IP` (เชื่อเฉพาะเมื่อมาจากช่วง IP ของ
Cloudflare ผ่าน `set_real_ip_from`) แล้วส่งต่อเป็น `X-Real-IP` — เซิร์ฟเวอร์เกมเชื่อหัวนี้เฉพาะเมื่อผู้ต่อคือ `127.0.0.1` จึงปลอมจากข้างนอกไม่ได้,
`client_max_body_size 1m`, timeout 35 วินาที, `limit_req` แยกโซน `fk_api` เฉพาะ `/api/`, log แยก
`/var/log/nginx/fateknight.{access,error}.log`, ไม่บีบอัดซ้ำ (เกมส่งไฟล์ .br/.gz ที่บีบไว้แล้ว), ไม่เพิ่ม Cache-Control
(เซิร์ฟเวอร์ตั้งเอง: `/assets/*` ที่มีแฮชในชื่อ = immutable 1 ปี, `index.html` = no-cache, API = no-store)

Cloudflare: DNS record ของชื่อเกม = Proxied (เมฆสีส้ม); **อย่าตั้ง "Cache Everything"** กับชื่อนี้

---

## 8. ตรวจว่าทำงาน

```
systemctl status fateknight --no-pager
curl -s http://127.0.0.1:8100/api/v1/health ; echo         # {"ok":true,"version":"<id>","build":"...",...}
curl -sI https://fateknight.example.com/ | head -5           # ผ่าน Cloudflare -> nginx -> เกม
journalctl -u fateknight -n 50 --no-pager                    # log ของเกม (บรรทัด command มี ip ของผู้เล่น)
systemctl show fateknight -p CPUQuotaPerSecUSec -p MemoryMax -p MemoryHigh -p CPUWeight
systemd-cgtop -1 | grep -E 'fateknight|eggpact'              # CPU/RAM ที่ใช้จริงตอนนี้
systemctl list-timers fateknight-backup.timer
ls -lh /var/backups/fateknight/
tail -n 5 /var/log/nginx/fateknight.access.log
```

IP จริง: เปิดเกมจากมือถือแล้วดู `journalctl -u fateknight -n 20` — ช่อง `ip` ต้องเป็น IP ของมือถือ ไม่ใช่ `127.0.0.1` หรือ IP ของ Cloudflare

---

## 9. ย้อนรุ่น

```
bash /root/fateknight-upload/deploy-shared.sh --rollback      # กลับไปรุ่นก่อนหน้า (restart + ตรวจ health)
```

migration ไม่ถูกย้อน (ทุก migration เป็นแบบเพิ่มอย่างเดียว รุ่นเก่าใช้ฐานข้อมูลใหม่ได้)

กู้ฐานข้อมูลจากไฟล์สำรอง (ทำเมื่อจำเป็นจริง ๆ เท่านั้น — ข้อมูลหลังเวลาสำรองจะหาย):

```
systemctl stop fateknight
cd /var/lib/fateknight
runuser -u fateknight -- sh -c 'gunzip -c /var/backups/fateknight/fateknight-YYYYMMDD-HHMMSS.sqlite3.gz > restore.sqlite3'
runuser -u fateknight -- mv fateknight.sqlite3 before-restore-$(date +%s).sqlite3
rm -f fateknight.sqlite3-wal fateknight.sqlite3-shm
runuser -u fateknight -- mv restore.sqlite3 fateknight.sqlite3
systemctl start fateknight && sleep 2 && curl -s http://127.0.0.1:8100/api/v1/health
```

---

## 10. ถอนการติดตั้ง

```
bash /root/fateknight-upload/install-shared.sh --uninstall                # ลบบริการ + /opt/fateknight; เก็บข้อมูลไว้
bash /root/fateknight-upload/install-shared.sh --uninstall --purge-data   # ลบทุกอย่างที่ชุดนี้สร้าง รวมข้อมูล สำรอง และผู้ใช้
```

`--uninstall` ลบเฉพาะสิ่งที่ชุดนี้สร้าง (อ่านจาก `/etc/fateknight/.shared-host-install`) ไม่ลบผู้ใช้ที่มีอยู่ก่อน
แบบไม่ใส่ `--purge-data` จะเก็บ `/var/lib/fateknight`, `/var/backups/fateknight`, `/etc/fateknight/server.env` (SERVER_SECRET คู่กับฐานข้อมูล)
และผู้ใช้ `fateknight` ไว้ — จากนั้นผู้ดูแลเครื่องลบไฟล์ nginx สองไฟล์ที่วางไว้ แล้ว `nginx -t && systemctl reload nginx`

---

## 11. ตัวเลขทรัพยากร (วัดจริง)

ดูตาราง load test และขนาดข้อมูลใน `fateknight/docs/EGGPACT_HOST_ANSWERS_TH.md` (ส่วน C)

---

## 12. สิ่งที่ยังไม่ได้ทดสอบ

ชุดนี้ทดสอบใน container ที่ไม่มี systemd และไม่มี nginx: `--dry-run`, การติดตั้งลงโฟลเดอร์จำลอง (`ROOT_PREFIX`), การลงรุ่น/ย้อนรุ่น/
rollback อัตโนมัติด้วย systemctl จำลอง, การเปิดเซิร์ฟเวอร์จาก tarball ด้วย node อย่างเดียว, `shellcheck`
**ยังไม่เคยรันบนเครื่อง EggPact จริง** — ครั้งแรกให้ใช้ `--dry-run` ก่อนเสมอ และดู `systemctl status` / `journalctl` หลังลงรุ่นแรก
(โดยเฉพาะ `IPAddressDeny`/`ProtectProc` ใน unit และ nginx config ที่ยังไม่เคยผ่าน `nginx -t` บนเครื่องนั้น)
