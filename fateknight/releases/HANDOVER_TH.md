# FATEKNIGHT — ข้อความส่งต่อให้ผู้ลงระบบบนเครื่อง EggPact

## ไฟล์
- `fateknight-71e91e4ae97d-flat.tar.gz` (อยู่ในโฟลเดอร์นี้ บนกิ่ง `claude/dreamy-ride-9od0sq`)
- sha256: `c460d31922a738651942ff31461bd9bce648e6371f0f86a65f493c6a8b146d17`
- เวอร์ชันที่ตรวจสุขภาพต้องตอบ: `71e91e4ae97d`

## โครงสร้าง (ชั้นบนสุด ไม่มีโฟลเดอร์ครอบ)
`dist/` (มี `index.js` `migrate.js` `backup.js` `admin.js` `verifyWorker.js`), `public/`, `node_modules/` (Linux x64, Node 22, มี better-sqlite3 แล้ว ไม่ต้องรัน `npm ci`), `package.json`, `package-lock.json`, `release.json`, `VERSION`

## ลำดับการลง
1. ตรวจ `sha256sum -c fateknight-71e91e4ae97d-flat.tar.gz.sha256` ต้องขึ้น OK
2. แตกไฟล์ไปที่ `/opt/fateknight/releases/71e91e4ae97d/` (เจ้าของ root, ผู้ใช้ `fateknight` อ่านได้อย่างเดียว)
3. ถ้ามีฐานข้อมูลอยู่แล้ว สำรองก่อน: `node dist/backup.js`
4. ในนามผู้ใช้ `fateknight` พร้อมค่าจาก `/etc/fateknight/env`: `node dist/migrate.js` (ฐานข้อมูลใหม่จะขึ้น `"from":0,"to":7`)
5. ชี้ `/opt/fateknight/current` ไปที่รุ่นใหม่ แล้ว restart เฉพาะ `fateknight.service`
6. ตรวจ `curl -s http://127.0.0.1:8100/api/v1/health` ต้องได้ `"ok":true` และ `"version":"71e91e4ae97d"`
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
