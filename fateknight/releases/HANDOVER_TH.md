# FATEKNIGHT — ข้อความส่งต่อให้ผู้ลงระบบบนเครื่อง EggPact

## ไฟล์
- `fateknight-532e3d77ae5e-flat.tar.gz` (อยู่ในโฟลเดอร์นี้ บนกิ่ง `claude/dreamy-ride-9od0sq`)
- sha256: `d57f307c16d87e706fa039faff210c2f9fa3d8551b4c2eb984f25c9e388d4bc8`
- เวอร์ชันที่ตรวจสุขภาพต้องตอบ: `532e3d77ae5e`

## โครงสร้าง (ชั้นบนสุด ไม่มีโฟลเดอร์ครอบ)
`dist/` (มี `index.js` `migrate.js` `backup.js` `admin.js` `verifyWorker.js`), `public/`, `node_modules/` (Linux x64, Node 22, มี better-sqlite3 แล้ว ไม่ต้องรัน `npm ci`), `package.json`, `package-lock.json`, `release.json`, `VERSION`

## ลำดับการลง
1. ตรวจ `sha256sum -c fateknight-532e3d77ae5e-flat.tar.gz.sha256` ต้องขึ้น OK
2. แตกไฟล์ไปที่ `/opt/fateknight/releases/532e3d77ae5e/` (เจ้าของ root, ผู้ใช้ `fateknight` อ่านได้อย่างเดียว)
3. ถ้ามีฐานข้อมูลอยู่แล้ว สำรองก่อน: `node dist/backup.js`
4. ในนามผู้ใช้ `fateknight` พร้อมค่าจาก `/etc/fateknight/env`: `node dist/migrate.js` (ฐานข้อมูลใหม่จะขึ้น `"from":0,"to":10`)
5. ชี้ `/opt/fateknight/current` ไปที่รุ่นใหม่ แล้ว restart เฉพาะ `fateknight.service`
6. ตรวจ `curl -s http://127.0.0.1:8100/api/v1/health` ต้องได้ `"ok":true` และ `"version":"532e3d77ae5e"`
7. ไม่ผ่าน ให้ชี้ `current` กลับรุ่นเดิมแล้ว restart (migration เป็นแบบเพิ่มอย่างเดียว รุ่นเก่าใช้ฐานข้อมูลใหม่ได้)

`WorkingDirectory` = โฟลเดอร์ที่แตกไฟล์ (`/opt/fateknight/current`) คำสั่งเริ่ม = `node dist/index.js`

## ค่าใน `/etc/fateknight/env`
```
NODE_ENV=production
HOST=127.0.0.1
PORT=8100
DATA_DIR=/var/lib/fateknight
BACKUP_DIR=/var/backups/fateknight
PUBLIC_DIR=./public
ALLOWED_ORIGINS=https://fateknight.com
COOKIE_SECURE=true
TRUST_LOCAL_PROXY=true
VERIFY_WORKERS=1
SERVER_SECRET=<สุ่มบนเครื่อง ห้ามส่งออกนอกเครื่อง ห้ามเปลี่ยนหลังมีผู้เล่น>
GOOGLE_CLIENT_ID=<ไม่บังคับ: Client ID จาก Google Cloud ของเจ้าของ ไม่ใช่ค่าลับ>
ADMIN_EMAILS=<ไม่บังคับ: อีเมล Google ของผู้ดูแล คั่นด้วยจุลภาค>
```
- รับ `true` / `1` / `yes` / `on`
- IP ผู้เล่น: เมื่อคำขอมาจาก 127.0.0.1 แอปอ่าน `X-Real-IP` ก่อน ถ้าไม่มีใช้ **ตัวสุดท้าย** ของ `X-Forwarded-For` แนะนำให้ nginx ตั้ง `proxy_set_header X-Real-IP $remote_addr;`
- ถ้าจะเปิดทั้ง `fateknight.com` และ `www.fateknight.com` ให้ nginx เปลี่ยนเส้นทาง www ไปชื่อหลัก

## nginx / Cloudflare
- server block ของ `fateknight.com`: `proxy_pass http://127.0.0.1:8100;` ส่ง `Host`, `X-Real-IP`, `X-Forwarded-For`, `X-Forwarded-Proto https`; `client_max_body_size 1m`; timeout 35 วินาที
- ไม่ต้องบีบอัดซ้ำและไม่ต้องเพิ่ม Cache-Control (แอปส่ง .br/.gz และตั้ง header เอง)
- Cloudflare: DNS `fateknight.com` แบบ Proxied ชี้ IP เครื่อง, SSL/TLS = Full (strict), ห้ามตั้ง "Cache Everything"

## ทรัพยากร (เจ้าของเครื่องตัดสิน)
ค่าปัจจุบัน `CPUQuota=50%` `MemoryHigh=600M` `MemoryMax=700M` ใช้งานได้ (วัดไว้: 100 คนพร้อมกันใช้ CPU 25% ของ 1 คอร์ RAM ราว 250 MB)
เจ้าของต้องการให้ FATEKNIGHT เป็นเกมหลัก ถ้าเจ้าของอนุมัติให้ขยาย แนะนำ `CPUQuota=100%` `MemoryHigh=1300M` `MemoryMax=1500M` และ `VERIFY_WORKERS=2`

## ตรวจหลังลง
```
systemctl status fateknight --no-pager
curl -s http://127.0.0.1:8100/api/v1/health
curl -sI https://fateknight.com/ | head -5
journalctl -u fateknight -n 50 --no-pager
```
เปิด https://fateknight.com จากมือถือ แล้วดู `journalctl` ว่าช่อง `ip` เป็น IP ของมือถือ ไม่ใช่ 127.0.0.1 หรือ IP ของ Cloudflare

## สถานะการทดสอบ
แพ็กนี้ถูกแตกลงโฟลเดอร์เปล่า รัน `migrate.js`, เปิด `index.js` ด้วยค่าข้างบน, ตรวจสุขภาพผ่าน, หน้าเกมเปิดเป็นโหมดออนไลน์ และ `backup.js` เขียนไฟล์สำรองได้ ยังไม่เคยรันบนเครื่อง EggPact จริง

## ตั้งแต่รุ่น dd516c7e39fc
- มี migration 8 (เพิ่มตาราง `brawl_matches`, `brawl_teams` อย่างเดียว) เครื่องที่อยู่ขั้น 7 จะขึ้น `"from":7,"to":8`
- รุ่นเก่ายังรันบนฐานข้อมูลขั้น 8 ได้ ถอยกลับได้ตามเดิม

## อัปเดตด้วยคำสั่งเดียว (ไม่บังคับ)
ไฟล์ `fk-update.sh` ในโฟลเดอร์นี้ทำขั้น 1–7 ให้ครบ: ตรวจ sha256, แตกไฟล์, สำรองฐานข้อมูล, migrate, ชี้ `current`, restart เฉพาะ `fateknight.service`, ตรวจ health และถอยกลับรุ่นเดิมเองถ้า health ไม่ตอบเลขรุ่นใหม่ เก็บรุ่นล่าสุดไว้ 3 รุ่น

ติดตั้งครั้งเดียว (อ่านสคริปต์ก่อน): `install -m 755 fk-update.sh /usr/local/bin/fk-update`

ใช้: `sudo fk-update /path/fateknight-<รุ่น>-flat.tar.gz <sha256>`

ค่าเริ่มต้นที่สคริปต์ใช้ (แก้ด้วยตัวแปรแวดล้อมถ้าเครื่องต่างจากนี้): `FK_ROOT=/opt/fateknight` `FK_USER=fateknight` `FK_ENV=/etc/fateknight/env` `FK_SERVICE=fateknight.service` `FK_HEALTH=http://127.0.0.1:8100/api/v1/health` `FK_KEEP=3`

สถานะการทดสอบ: ผ่านในเครื่องพัฒนาด้วยโฟลเดอร์จำลอง (ลงใหม่, อัปจากขั้น 7 ไป 8, ถอยกลับเมื่อ health ไม่ผ่าน, sha256 ผิด) ยังไม่เคยรันบนเครื่องจริง และยังไม่ได้ทดสอบกับ `sudo -u` กับ `systemctl` จริง

## รุ่น 532e3d77ae5e
- sha256 ของไฟล์ flat: `d57f307c16d87e706fa039faff210c2f9fa3d8551b4c2eb984f25c9e388d4bc8`
- **มี migration ใหม่ 1 ขั้น** (`"from":9,"to":10`): เพิ่มคอลัมน์ `accounts.is_admin`, `identities.email`, `identities.name` และตาราง `support_messages`, `admin_log` เป็นแบบเพิ่มอย่างเดียว รุ่นเก่ายังใช้ฐานข้อมูลนี้ได้ถ้าต้องถอยกลับ
- ค่า sim เท่าเดิม (`sim:059b670a731ae157`) กติกาการต่อสู้ไม่เปลี่ยน
- **ตัวแปรแวดล้อมใหม่ 2 ตัว (ไม่บังคับ ไม่ใช่ค่าลับ)** ใน `/etc/fateknight/env`:
  - `GOOGLE_CLIENT_ID` = Client ID ของ OAuth แบบ Web application ที่เจ้าของสร้างใน Google Cloud (Authorized JavaScript origins = `https://fateknight.com`) ถ้าไม่ตั้ง ปุ่ม Google จะไม่ขึ้น เกมเล่นแบบผู้เยี่ยมชมได้ตามเดิม
  - `ADMIN_EMAILS` = อีเมล Google ของผู้ดูแล คั่นด้วยจุลภาค บัญชีที่เข้าสู่ระบบด้วยอีเมลนี้จะได้สิทธิ์ผู้ดูแลเอง
- ถ้าตั้ง `GOOGLE_CLIENT_ID`: เซิร์ฟเวอร์ต้องออก HTTPS ไปที่ `www.googleapis.com` ได้ (ดึงกุญแจสาธารณะของ Google มาตรวจการเข้าสู่ระบบ) ถ้า unit จำกัดเครือข่ายขาออกไว้ต้องอนุญาตปลายทางนี้
- เมื่อเปิด Google แอปจะส่ง CSP ที่อนุญาต `accounts.google.com` และ `Cross-Origin-Opener-Policy: same-origin-allow-popups` เอง nginx/Cloudflare ไม่ต้องเพิ่ม header และอย่าเขียนทับ
- หน้าผู้ดูแล: `https://fateknight.com/admin.html` (ต้องเข้าสู่ระบบด้วยบัญชีที่เป็นผู้ดูแล ทุกคำสั่งตรวจสิทธิ์ที่เซิร์ฟเวอร์และบันทึกลง `admin_log`)
- คำสั่งใหม่ของ `node dist/admin.js`: `grant-admin <รหัสบัญชี>`, `revoke-admin <รหัสบัญชี>`, `admins`, `support [รหัสบัญชี]`, `support-reply <รหัสบัญชี> "<ข้อความ>"`
- ซ้อมอัปเดตจาก d4cfebedb635 บนเครื่องจำลองผ่าน: sha256 ok, สำรอง, migrate 9→10, health ตอบ `532e3d77ae5e`, บิลด์ผู้เล่นไม่มีทางลัดทดสอบ
- รวมรุ่น `d4cfebedb635` (ภาพ pixel ใหม่) ไว้แล้ว ลงข้ามได้

## รุ่น d4cfebedb635
- เปลี่ยนเฉพาะภาพ: ตัวอัศวินแบบ pixel ทั้ง 180 ตัว (K001–K180) ปรับให้ใกล้ภาพการ์ดขึ้น มีขอบเกราะ ประกายออร่า วงเวทหลังตัว และรูปหน้าในแถบ portrait ใหม่
- ค่า sim เท่ารุ่น befc432dac53 (`sim:059b670a731ae157`) กติกาและผลการต่อสู้ไม่เปลี่ยน หน้าเกมที่เปิดค้างไม่ต้องรีเฟรชเพราะ 409 แต่ต้องรีเฟรชเพื่อเห็นภาพใหม่
- ไม่มี migration ใหม่ (from 9 to 9) ไม่มีตัวแปรแวดล้อมใหม่
- ซ้อมอัปเดตจาก befc432dac53 บนเครื่องจำลองผ่าน: sha256 ok, สำรอง, migrate 9→9, health ตอบ `d4cfebedb635`

## รุ่น befc432dac53
- sha256 ของไฟล์ flat: `a6cd22777d1472bb17883b7763a6950e358d9c792cdf4d7c9813e346243e80ec`
- ไม่มี migration ใหม่ (`"from":9,"to":9`) ไม่มีตัวแปรแวดล้อมใหม่
- **กติกาการต่อสู้ PvP เปลี่ยน** (ค่า sim ใหม่ `059b670a731ae157`): ผู้เล่นที่เปิดหน้าเกมรุ่นเก่าค้างไว้จะได้คำตอบ 409 และต้องรีเฟรชหน้า เป็นเรื่องปกติ
- เนื้อหา: ปรับสมดุล PvP รอบ 2–3 (สกิลเวทแช่แข็ง/หนืด/สตั๊น/ทำลายโล่ แนวหลังผลักตัวประชิด ดาเมจหมู่ลดตามจำนวนเป้า ดู `docs/BALANCE_RULES_TH.md`) หอคอยและภารกิจไม่เปลี่ยน
- เวลาคำนวณต่อศึก PvP เพิ่มขึ้นบ้าง (ดวลระดับสูงสุดราว 17 → 22 มิลลิวินาที ตะลุมบอน 8 ฝ่ายราว 205 → 254 มิลลิวินาที วัดบนเครื่องพัฒนา)
- รวมงานของรุ่น `e9fa8a05ba45` และ `b733fd77640a` ไว้แล้ว ลงรุ่นนี้ข้ามสองรุ่นนั้นได้เลย
- ลงบน fateknight.com แล้ว (เจ้าของยืนยัน) ไฟล์รุ่นก่อนหน้า (`e9fa8a05ba45` `b733fd77640a` `b1255bc2a0ef`) ถูกลบออกจากโฟลเดอร์นี้

## รุ่น e9fa8a05ba45
- sha256 ของไฟล์ flat: `2fd34aa390df31807f61238f603ebd4fa409c79670f1fda4e9274fdbc45ab838`
- ไม่มี migration ใหม่ (`"from":9,"to":9`) ไม่มีตัวแปรแวดล้อมใหม่
- **กติกาการต่อสู้เปลี่ยน** (ค่า sim ใหม่ `95c67945603d3c8b`): ผู้เล่นที่เปิดหน้าเกมรุ่นเก่าค้างไว้จะได้คำตอบ 409 และต้องรีเฟรชหน้า เป็นเรื่องปกติ
- เนื้อหา: ปรับสมดุล PvP รอบแรก (ตัดสินหมดเวลาด้วยดาเมจ ช่วงชี้ขาด เพดานโล่/เกราะ ภูมิต้านการควบคุม ดู `docs/BALANCE_RULES_TH.md`) และคำพูดเยาะเย้ยชุดใหม่ของอัศวิน
- รวมงานของรุ่น `b733fd77640a` (แก้ภาพเก่าค้างแคช) ไว้แล้ว ลงรุ่นนี้ข้ามรุ่นนั้นได้เลย
- ไฟล์รุ่น `b733fd77640a` และ `b1255bc2a0ef` ยังเก็บไว้ในโฟลเดอร์นี้ จนกว่าจะยืนยันว่ารุ่นใหม่ลงสำเร็จ

## รุ่น b733fd77640a
- sha256 ของไฟล์ flat: `df4d4ac6f8e025a1ad58ec16b1bdc288904c8bfa87fb3c823cc2c94eb8eade6e`
- ไม่มี migration ใหม่ (`"from":9,"to":9`) ไม่มีตัวแปรแวดล้อมใหม่ ไม่มีการเปลี่ยนฝั่งเซิร์ฟเวอร์ กติกาการต่อสู้ไม่เปลี่ยน
- แก้ปัญหาภาพเก่าค้างแคช: ทุกไฟล์ภาพถูกเรียกเป็น `ชื่อไฟล์?v=<เลขตามเนื้อไฟล์>` จึงไม่ต้องล้างแคช Cloudflare หลังอัปเดต
- ไฟล์รุ่น `b1255bc2a0ef` ยังเก็บไว้ในโฟลเดอร์นี้ จนกว่าจะยืนยันว่ารุ่นนี้ลงสำเร็จ

## รุ่น b1255bc2a0ef
- sha256 ของไฟล์ flat: `d115187e65a51a7c3f220309a3d2459c98a1efb1f0c8951daf5ca95180fd985f` (ไฟล์ราว 56 MB ใหญ่ขึ้นจากภาพชุดใหม่)
- ไม่มี migration ใหม่ (`"from":9,"to":9`) ไม่มีตัวแปรแวดล้อมใหม่ ไม่มีการเปลี่ยนฝั่งเซิร์ฟเวอร์
- กติกาการต่อสู้ไม่เปลี่ยน (ค่า sim เท่ารุ่น e23dfbc63fff) เปลี่ยนเฉพาะหน้าจอ: เอฟเฟกต์สกิลจากภาพวาด ออร่าอัศวิน ภาพหน้าบอส ไอคอนหินตระกูล ไอคอนแอป ท้องฟ้าหอคอย ปุ่มรักษา

## รุ่น e23dfbc63fff
- sha256 ของไฟล์ flat: `eae0ccac77a371afe8b41c54c73c02cf7f60ccc42f1cd3c3ed11fca92bda8332`
- ไม่มี migration ใหม่ (`"from":9,"to":9`) ไม่มีตัวแปรแวดล้อมใหม่
- กติกาการต่อสู้ของตระกูลอัญเชิญเปลี่ยน (อสูรอัญเชิญ 3 ชั้น) ผู้เล่นที่เปิดหน้าเกมรุ่นเก่าค้างไว้จะได้คำตอบ 409 และต้องรีเฟรชหน้า เป็นเรื่องปกติ
- รวมงานของรุ่น `18033a98166e` ไว้แล้ว ลงรุ่นนี้ข้ามรุ่นนั้นได้เลย
- ลงบน fateknight.com แล้ว (ผู้ดูแลยืนยัน: health ok, 27 บัญชี) ไฟล์รุ่นก่อนหน้าถูกลบออกจากโฟลเดอร์นี้

## รุ่น 18033a98166e
- sha256 ของไฟล์ flat: `8f6157e7caa9ef6f03ea349f73fada6ea11a238f8ffe19ee9ecf32d912a0ea68`
- ไม่มี migration ใหม่ เครื่องที่อยู่ขั้น 9 จะขึ้น `"from":9,"to":9`
- เปลี่ยนเฉพาะฝั่งหน้าจอ (เอฟเฟกต์สกิลของอัศวิน 180 คน และเอฟเฟกต์ในลานประลอง) ไม่มีตัวแปรแวดล้อมใหม่

## รุ่น e5afdbbcadec
- มี migration 9 (เพิ่มตารางกิลด์และศึกชิงปราสาทอย่างเดียว) เครื่องที่อยู่ขั้น 8 จะขึ้น `"from":8,"to":9`
- การย้ายเซฟจากเครื่องผู้เล่น (`POST /api/v1/state/import`) ปิดเป็นค่าเริ่มต้นใน production ตอบ 403 ไม่ต้องตั้งค่าอะไรเพิ่ม (เปิดได้ด้วย `ALLOW_IMPORT=true` แต่ไม่แนะนำ)
- เซิร์ฟเวอร์มีตัวจับเวลาเพิ่มหนึ่งตัว (ทุก 60 วินาที) สำหรับศึกชิงปราสาท พุธและอาทิตย์ 21:00 เวลาไทย ช่วงนั้นจะใช้ worker หนึ่งตัวราว 20 วินาที
