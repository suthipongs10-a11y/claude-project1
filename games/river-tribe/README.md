# เผ่าริมธาร (เดโม)

เกมสร้างหมู่บ้านและสำรวจ ภาพ 2.5D pixel art เล่นในเบราว์เซอร์ ไม่ต้องติดตั้งหรือ build

เปิด `index.html` ได้เลย หรือรันเซิร์ฟเวอร์ในโฟลเดอร์นี้

```bash
python3 -m http.server 8000
```

ผลประเมินเอกสารออกแบบอยู่ที่ [docs/evaluation-th.md](docs/evaluation-th.md)
แผนพัฒนาเป็นเกมออนไลน์อยู่ที่ [docs/online-plan-th.md](docs/online-plan-th.md)
แผนเพิ่มระบบเกม และสิ่งที่ทำแล้ว อยู่ที่ [docs/depth-plan-th.md](docs/depth-plan-th.md)
ผลประเมินระบบที่ขอเพิ่ม 7 อย่าง อยู่ที่ [docs/next-systems-th.md](docs/next-systems-th.md)
วิธีทำงานและข้อจำกัดของระบบเยี่ยมเพื่อนอยู่ที่ [docs/friends-th.md](docs/friends-th.md)

## โครงไฟล์

| ที่ | หน้าที่ |
|---|---|
| `js/rules.js` | กติกา ตัวเลข ด่าน เควส ไม่ผูกกับหน้าจอ |
| `js/gfx.js` `js/village.js` `js/battle.js` | กล้อง ฉากหมู่บ้าน ฉากต่อสู้ |
| `js/ui.js` `js/main.js` | แผงและหน้าต่าง, อินพุต เซฟ ลูปเกม |
| `js/social.js` | กติกาเพื่อนบ้าน ใช้ไฟล์เดียวกันทั้งหน้าเกมและเซิร์ฟเวอร์ |
| `js/friends.js` | แผงเพื่อน โหมดเยี่ยมหมู่บ้าน การติดต่อเซิร์ฟเวอร์ |
| `server/` | Cloudflare Worker กับ Durable Object หนึ่งก้อนต่อหมู่บ้าน |
| `js/audio.js` | เสียงสังเคราะห์สด ไม่มีไฟล์เสียง |
| `tools/art/` | ตัวเรนเดอร์ภาพ สร้างทุกไฟล์ใน `assets/` |

## ทดสอบ

```bash
node tests/balance.js
```

```bash
node tests/play.js
```

ไอคอนเหนืออาคาร การเลื่อนแผงด้วยนิ้ว และโฟกัสของแป้นพิมพ์

```bash
node tests/touch.js /tmp
```

กติกาครัว งานของคู่หู ด่านเข้ม สวน โจร ความคุ้มของอาหารแต่ละจาน โอกาสชิงผักคืนของแต่ละทีม ศัตรูด่านเข้มบังคับให้เปลี่ยนทีมจริงไหม และคืนเฝ้ายามบังคับให้แบ่งคนจริงไหม

```bash
node tests/rules.js && node tests/dishes.js && node tests/thief.js && node tests/enemies.js && node tests/night.js
```

สองตัวนี้ใช้ Playwright: ตัวแรกไล่หน้าจอ 4 ขนาด ตัวหลังเล่นผ่านปุ่มจริง แบ่งเป็นเจ็ดส่วน `ต้น` เป้าหมาย 1 ถึง 10 `กลาง` ถึง 16 `ครัว` ถึง 20 `ยาม` ถึง 23 `ซาก` 24 `เวร` 25 `เข้ม` ข้อสุดท้ายถึงฉากจบ รันพร้อมกันได้

```bash
node tests/browser.js /tmp
```

```bash
node tests/browser-play.js /tmp 390x844 ต้น
```

คืนเฝ้ายามในกรณีที่แพ้ ถอย ปิดหน้ากลางคืน และตั้งของช่วยเฝ้า

```bash
node tests/browser-night.js 390x844
```

ระบบเพื่อนบ้าน: ตัวแรกทดสอบกติกาล้วน ตัวหลังเปิดสองเครื่องเล่นกับเซิร์ฟเวอร์ที่รันอยู่

```bash
node tests/social.js
```

```bash
node tests/online.js /tmp http://localhost:8787/ 390x844
```

```bash
node tests/online-garden.js /tmp http://localhost:8787/ 390x844
```

ย้ายเครื่อง สองแท็บ ออฟไลน์ และผู้เล่นจากรุ่นก่อน

```bash
node tests/move.js /tmp http://localhost:8787/
```

กรณีที่เคยทำให้หมู่บ้านหาย แยกเป็นหกส่วน รันพร้อมกันได้

```bash
node tests/keep.js /tmp http://localhost:8787/ abcdef
```

## แผนที่เปิด (ขั้นที่ 1)

หมู่บ้านต่อกับป่าฝั่งใต้เป็นแผนที่ผืนเดียว พาชาวบ้านสามคนข้ามสะพานออกไปปูทาง ข้ามเหว อ้อมภูเขา สู้กันบนแผนที่ และค้นพบสี่สถานที่ `world.html` คือเกมเดียวกันที่ใช้เซฟคนละชุด มีปุ่มเริ่มจากหมู่บ้านที่โตแล้ว ไว้ลองของก่อนขึ้นเว็บ

- `world/rules.js` กติกานอกหมู่บ้าน ไม่แตะหน้าจอ ของทุกอย่างเข้าออกคลังของหมู่บ้าน สภาพโลกเก็บใน `S.world` ราว 5 KB
- `world/world.js` วาดป่า หมอก การเดินทาง และศึก ลงในเฟรมเดียวกับหมู่บ้าน
- `world/setup.js` ขยายกรอบแผนที่ก่อนเกมเริ่ม  `world/start.js` หน้าแรกของหน้าทดลอง  `world/sample.js` หมู่บ้านตัวอย่างที่โตแล้ว
- เซิร์ฟเวอร์ตรวจ `S.world` ด้วย `Wild.clean` ตัวเดียวกับหน้าเกม และ `FMT` ใน `js/social.js` กันหน้ารุ่นเก่าที่เปิดค้างไว้เขียนทับ ถ้าเพิ่มช่องใหม่ในเซฟที่รุ่นก่อนไม่รู้จัก ให้เพิ่ม `FMT` อีกหนึ่ง
- `world.html` สร้างจาก `index.html` แก้หน้าเกมแล้วให้สร้างใหม่

```bash
node tools/world-page.mjs
```

สร้างแผ่นดิน (ราวนาทีครึ่ง) และภาพสิ่งของกับตัวละครใหม่

```bash
python3 tools/art/world.py ground
```

```bash
python3 tools/art/world.py props
```

ก่อนขึ้นเว็บทุกครั้ง ซ้อมเปลี่ยนรุ่นกลางคัน: เล่นค้างไว้กับรุ่นที่อยู่บนเว็บ แล้วสลับเป็นรุ่นนี้ที่ที่อยู่เดิม ตรวจว่าหมู่บ้านครบและแท็บรุ่นเก่าเขียนทับไม่ได้

```bash
node tests/upgrade-basin.js <commit ของรุ่นที่อยู่บนเว็บ>
```

`tests/upgrade.js` ทำอย่างเดียวกันสำหรับรุ่นก่อนมีแผนที่เปิด (เช่น `de9cb65`) เก็บไว้ตรวจว่าเซฟเก่ามากยังเปิดได้

บอตเล่นกติกาใน Node แล้วตามด้วยหน้าจอจริง

```bash
node tests/world.js
```

```bash
node tests/browser-world.js 390x844
```

แผนที่เปิดอยู่ร่วมกับระบบเดิม: ซูมบนจอคม คืนเฝ้ายาม ลิงบุก แผง การวางอาคาร คู่หู

```bash
node tests/browser-live.js
```

## ลุ่มน้ำร่วมกัน (ขั้นที่ 2)

สูงสุดแปดหมู่บ้านใช้แผนที่ผืนเดียวกัน ทาง ถนนเกวียน ตลาด และสะพานใหญ่เป็นของร่วม ใน `world.html` เพื่อนบ้านเป็นตัวจำลอง

- `world/basin/rules.js` กติกาฝั่งผู้เล่น เล่นต่อได้แม้เน็ตหลุด สภาพเก็บใน `S.basin`
- `world/basin/commons.js` ของร่วม ใช้ไฟล์เดียวกันทั้งบนเซิร์ฟเวอร์และในตัวจำลอง ปูทางกับปูหินรวมกันได้ไม่เกิน 600 ช่องต่อหมู่บ้านต่อวัน
- `world/basin/basin.js` หน้าจอของลุ่มน้ำ ใช้เครื่องวาดและศึกร่วมกับ `world/world.js`
- `world/basin/sim.js` เพื่อนบ้านจำลองของหน้าทดลอง ไม่ถูกแพ็กขึ้นเว็บจริง
- `server/basin.mjs` ลุ่มน้ำบนเซิร์ฟเวอร์ หนึ่งแห่งต่อหนึ่ง Durable Object

```bash
node tests/basin.js
```

```bash
node tests/browser-basin.js 390x844
```

จังหวะที่เคยพัง: กดสวนกัน เน็ตหลุด เสียที่นั่งกลางศึก

```bash
node tests/browser-basin-edge.js 390x844
```

ผ่านเซิร์ฟเวอร์จริง ต้องเปิด `cd server && npm run dev` ไว้ก่อน

```bash
node tests/online-basin.js
```

```bash
node tests/online-basin-ui.js
```

## ทะเลสาบและท่าเรือ (ขั้นที่ 3)

เดินต่อจากท่าเรือร้างในป่าไปถึงทะเลสาบ สร้างท่า ล่องแพ ซ่อมเรือใหญ่ หลบหรือสู้เรือโจร แล้วค้าขายกับท่าเพื่อนบ้าน เล่นคนเดียว ใช้คนกับคลังของหมู่บ้าน

- `world/lake/rules.js` กติกาทั้งทะเลสาบ ต่อยอดจาก `world/rules.js` สภาพเก็บใน `S.lake`
- `world/lake/lake.js` หน้าจอของทะเลสาบ ใช้เครื่องวาดและศึกร่วมกับ `world/world.js`
- `python3 tools/art/lake.py ground` หรือ `props` สร้างทะเลสาบและภาพใหม่ลง `world/art/lake`
- `RIVER_LAKE=off` ตอนแพ็กเซิร์ฟเวอร์ ปิดทะเลสาบโดยเซฟไม่หาย

```bash
node tests/lake.js
```

ชุดหน้าจอแบ่งเป็นสามส่วน `a` `b` `c` รันพร้อมกันได้

```bash
node tests/browser-lake.js 390x844 a
```

ซ้อมขึ้นรุ่นและถอยรุ่น

```bash
node tests/upgrade-lake.js <commit ของรุ่นที่อยู่บนเว็บ>
```

## ต้นแบบแผนที่เปิด

`explore.html` เป็นหน้าทดลองแยกจากเกมจริง ใช้เซฟคนละชุด และไม่ถูกแพ็กขึ้นเว็บจริง ส่งทีมสามคนข้ามสะพาน ปูทางเข้าไปในหมอก ตั้งแคมป์ แล้วสู้กันบนแผนที่ตรงนั้น

- `explore/zone-rules.js` กติกาทั้งโซน ไม่แตะหน้าจอ
- `explore/explore.js` หน้าจอ กล้อง หมอก และศึก
- `python3 tools/art/zone.py ground` หรือ `props` สร้างแผ่นดินและภาพใหม่

```bash
node tests/explore.js
```

```bash
node tests/browser-explore.js 390x844
```

## ต้นแบบท่าเรือ

`dock.html` เป็นหน้าทดลองของขั้นที่ 3 แยกจากเกมจริง ใช้เซฟคนละชุด และไม่ถูกแพ็กขึ้นเว็บ

- `dock/rules.js` กติกาท่า แพ เรือใหญ่ น้ำเชี่ยว และเรือโจร ไม่แตะหน้าจอ
- `dock/dock.js` หน้าจอ กล้อง หมอก เรือ และศึกบนดาดฟ้า
- ภาพใช้ชุดเดียวกับเกมจริงใน `world/art/lake`

```bash
node tests/dock.js
```

```bash
node tests/browser-dock.js 390x844 a
```

ชุดหน้าจอแบ่งเป็นสามส่วน `a` `b` `c` รันพร้อมกันได้

## เล่นแบบมีเพื่อน

เล่นออนไลน์ได้ที่ https://river-tribe.tanakonp99.workers.dev

เปิด `index.html` ตรง ๆ จะเล่นได้คนเดียว ระบบเพื่อนต้องรันผ่านเซิร์ฟเวอร์ ลองในเครื่องตัวเองแบบนี้

```bash
cd server && npm install && npm run dev
```

ขึ้นเว็บจริง (ต้องล็อกอิน Cloudflare ด้วย `npx wrangler login` ก่อน)

```bash
cd server && npm run deploy
```

ครั้งแรกที่ลุ่มน้ำขึ้นเว็บให้ทำสองรอบ รอบแรกปิดลุ่มน้ำไว้ แต่อ่านและเก็บเซฟที่มีลุ่มน้ำได้

```bash
cd server && RIVER_BASIN=off npm run deploy
```

ดูว่าหมู่บ้านเดิมเล่นได้ปกติ แล้วรันคำสั่งขึ้นเว็บธรรมดาอีกครั้งเพื่อเปิดลุ่มน้ำ ถ้าเปิดแล้วมีปัญหา ให้ถอยด้วยคำสั่งของรอบแรก อย่าถอยไปรุ่นก่อนหน้านั้น เพราะรุ่นเก่าไม่รู้จักเซฟที่มีลุ่มน้ำ

## สร้างภาพใหม่

ต้องมี Python กับ `numpy numba scipy pillow` ส่วนที่เลือกได้: `ground world people battle ui pantry scenes river farm bandit night`

```bash
python3 tools/art/build.py world
```
