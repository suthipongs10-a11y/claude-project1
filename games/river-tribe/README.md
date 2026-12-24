# เผ่าริมธาร (เดโม)

เกมสร้างหมู่บ้านและสำรวจ ภาพ 2.5D pixel art เล่นในเบราว์เซอร์ ไม่ต้องติดตั้งหรือ build

เปิด `index.html` ได้เลย หรือรันเซิร์ฟเวอร์ในโฟลเดอร์นี้

```bash
python3 -m http.server 8000
```

ผลประเมินเอกสารออกแบบอยู่ที่ [docs/evaluation-th.md](docs/evaluation-th.md)
แผนพัฒนาเป็นเกมออนไลน์อยู่ที่ [docs/online-plan-th.md](docs/online-plan-th.md)

## โครงไฟล์

| ที่ | หน้าที่ |
|---|---|
| `js/rules.js` | กติกา ตัวเลข ด่าน เควส ไม่ผูกกับหน้าจอ |
| `js/gfx.js` `js/village.js` `js/battle.js` | กล้อง ฉากหมู่บ้าน ฉากต่อสู้ |
| `js/ui.js` `js/main.js` | แผงและหน้าต่าง, อินพุต เซฟ ลูปเกม |
| `js/audio.js` | เสียงสังเคราะห์สด ไม่มีไฟล์เสียง |
| `tools/art/` | ตัวเรนเดอร์ภาพ สร้างทุกไฟล์ใน `assets/` |

## ทดสอบ

```bash
node tests/balance.js
```

```bash
node tests/play.js
```

สองตัวนี้ใช้ Playwright: ตัวแรกไล่หน้าจอ 4 ขนาด ตัวหลังเล่นจนจบเดโมผ่านปุ่มจริง

```bash
node tests/browser.js /tmp
```

```bash
node tests/browser-play.js /tmp 390x844
```

## สร้างภาพใหม่

ต้องมี Python กับ `numpy numba scipy pillow` ส่วนที่เลือกได้: `ground world people battle ui scenes`

```bash
python3 tools/art/build.py world
```
