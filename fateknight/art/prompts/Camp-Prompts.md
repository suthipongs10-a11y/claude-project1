# FATEKNIGHT — คำสั่งสร้างรูปลานค่ายอัศวิน (10 รูป: ฉากหลัง 3 แสง + พร็อพ 7)

แท็บ **ค่ายอัศวิน** มีฉากลานค่ายแบบมีชีวิตอยู่ด้านบน: อัศวินที่ผู้เล่นมีจริงเดินไปมา ฟันหุ่นฟาง ยิงเป้า ประลองกันในวงเชือก
นั่งพักรอบกองไฟ เข้าออกเต็นท์ (โค้ด: `game/src/ui/camp.ts`, ตำแหน่งทุกจุด: `game/src/ui/campPlan.ts`)
ตอนนี้ฉากทั้งหมดวาดด้วยโค้ดชั่วคราว (ท้องฟ้าไล่สี เนินเขา หอคอยไกล ๆ รั้วไม้ พื้นตามฤดู เต็นท์ หุ่นฟาง ฯลฯ) —
พอรูปจริงมาถึง **เกมสลับใช้เองทีละชิ้นโดยอัตโนมัติ** ชิ้นไหนยังไม่มาก็ใช้ของที่วาดด้วยโค้ดต่อไป

- ฉากเป็น **มุมมองด้านข้างแบบเวที** เหมือนฉากต่อสู้ (ตัวละครเดินซ้าย–ขวา ยืนลึก–ตื้นได้นิดหน่อย) **ไม่ใช่มุมมองจากด้านบน**
- โลกของฉากคือ 640×160 พิกเซลเกม วาดที่ 2 เท่า → **ภาพฉากหลัง 1280×320** (4:1) ทุกตัวเลขด้านล่างเป็นพิกเซลของภาพ 1280×320
  และเป็น **เปอร์เซ็นต์ของความกว้าง / ความสูงภาพ** (นับจากมุมซ้ายบน) — ส่งภาพใหญ่กว่านี้ได้ถ้าสัดส่วน 4:1 เป๊ะ
- **ขนาดอ้างอิง:** อัศวินหนึ่งตัวสูงประมาณ **120 px** (37% ของความสูงภาพ) เท้าอยู่ในแถบพื้น 72–94% ของความสูง
- อัศวิน ลูกธนู เวทมนตร์ ประกายไฟ แสงไฟวูบวาบ ฝน หิมะ หมอก เกม **ทำเองทั้งหมด** — ห้ามวาดคน ฝน หิมะ ลงในภาพ
- ห้ามมีตัวหนังสือ ลายน้ำ กรอบ
- วางไฟล์ใน `art/camp_src/` ตามชื่อหัวข้อ แล้วรัน `python3 art/item_pack.py --camp`
  (ย่อ/ตัดพื้นชมพูบานเย็น/แปลงเป็น webp และเปิดใช้เองตอน build) หรือรวมเป็น Zip เดียวส่งมา

**Style block (ต่อท้ายทุก prompt):**

```
Painterly pixel art matching the game's existing battle backdrops and knight sprites (crisp readable shapes, soft dithered shading, muted colours so the brightly coloured knights stand out in front), strict side view like a theatre stage, flat even ground, no characters, no people, no animals, no text, no letters, no watermark, no frame.
```

---

## ฉากหลัง (Background) — ภาพเดียวกัน 3 แสง

ทั้ง 3 ภาพต้องเป็น **องค์ประกอบเดียวกันทุกพิกเซล** ต่างกันแค่แสง (แนะนำสร้าง `day` ก่อน แล้วใช้เป็นภาพอ้างอิง edit เป็น dusk / night)
เกมเลือกภาพตามนาฬิกาเดียวกับท้องฟ้าหอคอย: กลางวัน → `day`, รุ่งอรุณและสนธยา → `dusk`, กลางคืน → `night`
แล้ววางทุกอย่างที่ขยับได้ทับลงไป **ช่องที่ระบุว่า "เว้นว่าง" ต้องเป็นพื้นเปล่า** เพราะเกมวางพร็อพ (หรือตัวละคร) ตรงนั้นเอง

### ตำแหน่งในภาพ (1280×320)

| สิ่งของ | x (px) | x (%) | y (px) | y (%) | ในภาพฉากหลัง? |
|---|---|---|---|---|---|
| ขอบฟ้า / โคนรั้วไม้ (พื้นเริ่ม) | — | — | 220 | 68.8 | วาด |
| ยอดรั้วไม้ (palisade) ยาวจาก x 80 ถึงขอบขวา | 80–1280 | 6.3–100 | 160 | 50 | วาด |
| แถบพื้นที่ตัวละครยืน (หลังสุด → หน้าสุด) | ทั้งภาพ | — | 232–300 | 72.5–93.8 | วาด (พื้นเรียบ ไม่มีของวาง) |
| ประตูหอคอย (หอหินที่ขอบซ้าย, ซุ้มประตูมืด + คบเพลิง) | 0–88 | 0–6.9 | 68–252 | 21–79 | วาด — แตะแล้วไปแท็บหอคอย |
| ซุ้มประตู (ช่องมืด) | 18–62 | 1.4–4.8 | 146–252 | 46–79 | วาด |
| คบเพลิงข้างประตู (จุดไฟ) | 80 | 6.3 | 176 | 55 | วาด (เกมเติมแสง) |
| หอคอยวิญญาณไกล ๆ หลังประตู (ยอดเรืองฟ้าอ่อน) | 96–140 | 7.5–11 | 0–196 | 0–61 | วาด |
| เต็นท์ซ้าย (ฐานกลางเต็นท์) | 140 | 10.9 | 234 | 73.1 | **เว้นว่าง** (พร็อพ `camp_tent`) |
| เสาตะเกียงข้างเต็นท์ซ้าย (ดวงตะเกียง) | 190 | 14.8 | 192 | 60 | วาด (เกมเติมแสง) |
| กระดานประกาศ (ฐาน) | 220 | 17.2 | 242 | 75.6 | **เว้นว่าง** (`camp_board`) |
| หุ่นฟาง 1 / 2 / 3 (ฐาน) | 340 / 400 / 464 | 26.6 / 31.3 / 36.3 | 246 / 286 / 246 | 76.9 / 89.4 / 76.9 | **เว้นว่าง** (`camp_dummy`) |
| วงเชือกประลอง: เสาซ้าย–ขวา, แถวหลัง–หน้า | 508–628 | 39.7–49.1 | 248–294 | 77.5–91.9 | วาดได้แค่ **ลานทรายวงรีบนพื้น** (กลาง x 568, y 270, กว้าง 128 สูง 44) — เสาและเชือกเกมวาดเอง |
| เสาธงอารีน่า (ฐาน) | 568 | 44.4 | 238 | 74.4 | **เว้นว่าง** (เกมวาดเพราะสีเปลี่ยนตามสถานะอารีน่า) |
| กองไฟ (ฐาน) | 744 | 58.1 | 274 | 85.6 | **เว้นว่าง** (`camp_fire`) |
| ทั่งตีเหล็ก (ฐาน) | 900 | 70.3 | 268 | 83.8 | **เว้นว่าง** (`camp_anvil`) |
| เตาหลอม + ปล่องควัน (ปากเตาเรืองส้ม) | 934–978 | 73–76.4 | 146–226 | 45.6–70.6 | วาด |
| ชั้นวางอาวุธข้างเตา | 984–1012 | 76.9–79 | 166–226 | 52–70.6 | วาด |
| เสาตะเกียงข้างเต็นท์ขวา (ดวงตะเกียง) | 996 | 77.8 | 192 | 60 | วาด (เกมเติมแสง) |
| เต็นท์ขวา (ฐานกลางเต็นท์) | 1044 | 81.6 | 234 | 73.1 | **เว้นว่าง** (`camp_tent`) |
| ถังไม้ 2 ใบ | 1100–1118 | 85.9–87.3 | 212–232 | 66–72.5 | วาด |
| เป้าธนู (ฐาน) | 1244 | 97.2 | 248 | 77.5 | **เว้นว่าง** (`camp_target`) |
| หินรูนเป้าเวท (ฐาน) | 1248 | 97.5 | 290 | 90.6 | **เว้นว่าง** (`camp_runestone`) |

ทางเดินที่คนเดินบ่อย: แถบพื้นสีอ่อนกว่าเล็กน้อยกลางภาพ y 252–280 (79–87.5%) ตลอดความกว้าง

### `camp_bg_day.png` — กลางวัน

```
A wide side-view pixel-art background of a knights' field camp at the foot of a dark gothic tower, 1280x320 (exactly 4:1), seen straight from the side like a stage. Lower third: a flat, evenly lit packed-earth and grass training ground (empty, nothing standing on it) with a slightly paler trodden path along the middle and a shallow oval of sand right of centre. Behind the ground, a tall wooden palisade of sharpened stakes runs from the left edge's stone gate tower to the right edge, with a few blue and red pennants with a gold cross hung on it. Far left: a square grey stone gate tower with crenellations, a dark arched doorway with an iron portcullis, a small red banner and a burning torch; behind it, far in the distance, the slender silhouette of a tall dark spire whose tip glows faintly cyan. On the right of centre against the palisade: a stone forge furnace with a chimney and a glowing orange mouth, a wooden weapon rack with spears beside it, two wooden barrels further right, and two iron lantern posts. Above the palisade: a line of dark pine trees, soft distant hills, and a bright clear midday sky with a few flat clouds. Keep the marked empty spots of the ground free (tents, notice board, training dummies, campfire, anvil and targets are separate pictures placed by the game).
+ Style block
```

### `camp_bg_dusk.png` — รุ่งอรุณ / สนธยา

```
Edit the day picture: keep every element in exactly the same position, size and perspective, pixel for pixel. Change only the light to a warm golden-hour dusk: sky graded from deep indigo at the top through rose and violet to orange at the horizon, long warm light from the right raking across the palisade and the ground, cool violet shadows, the furnace mouth, the torch and the lantern posts glowing warmly, the distant spire as a dark silhouette with a faint cyan glow at the tip.
+ Style block
```

### `camp_bg_night.png` — กลางคืน

```
Edit the day picture: keep every element in exactly the same position, size and perspective, pixel for pixel. Change only the light to a calm moonlit night: deep navy sky with scattered stars and a small crescent moon high on the right, the ground, palisade and trees in cool dark blue tones but still readable, warm pools of light only around the gate torch, the two lantern posts and the glowing furnace mouth, the distant spire's windows lit and its tip glowing cyan.
+ Style block
```

หมายเหตุ: ภาพวาดเป็นฤดูเดียว (แนะนำปลายฤดูร้อน หญ้าเขียวอมน้ำตาล) — ฉากที่วาดด้วยโค้ดเปลี่ยนพื้นตามฤดู (หิมะในฤดูหนาว ใบไม้ร่วง)
ถ้าอยากได้ฤดูหนาวแบบวาดจริงด้วย ส่ง `camp_bg_day_winter.png` ฯลฯ มาเพิ่มได้ภายหลัง (ต้องต่อสายอีกบรรทัด)

---

## พร็อพ (Props) — วางทับฉากหลังโดยเกม

- พื้นใส ถ้าทำไม่ได้ใช้พื้นชมพูบานเย็น **#FF00FF** เรียบ ๆ
- มุมมองด้านข้างตรง แสงเดียวกับฉากกลางวัน (เกมย้อมสีให้เข้ากับยามเย็นและกลางคืนเอง)
- **ฐานของวัตถุคือขอบล่างของภาพ** (เกมวางกึ่งกลางล่างของภาพลงบนจุดฐานในตาราง) ไม่ต้องมีเงาบนพื้น เกมวาดเงาเอง
- ขนาดที่ใช้จริงในเกม (หลังย่อ) ระบุไว้ในวงเล็บ ส่งใหญ่กว่านั้นได้ เช่น 4–8 เท่า ในสัดส่วนเดียวกัน

**Style block ของพร็อพ:**

```
Single game prop, painterly pixel art matching the game's knight sprites, strict side view, fully visible and centred with the base touching the bottom edge of the picture, readable at small size, transparent background (if transparency is not possible use a flat solid pure magenta #FF00FF background), no floor, no cast shadow, no characters, no text, no watermark.
```

### `camp_dummy.png` — หุ่นฟางฝึกดาบ (64×96, สัดส่วน 2:3)

```
A straw training dummy on a wooden post with a short cross-arm, a burlap-wrapped straw body with a faded red cross painted on the chest, a round sack head, rope bindings, nicked and slashed from practice, standing on a small wooden foot. Seen from the side, slightly turned toward the left.
+ Style block ของพร็อพ
```

### `camp_target.png` — เป้าธนู (64×96, 2:3)

```
An archery target of woven straw with painted rings (white, red, gold bullseye) on a simple wooden easel, a hay bale at its foot, a few arrows stuck in it. Seen from the side and turned toward the left (the archers stand on the left), so the face shows as a tall oval.
+ Style block ของพร็อพ
```

### `camp_runestone.png` — หินรูนเป้าซ้อมเวท (48×72, 2:3)

```
A rough grey standing stone used as a magic practice target, scorched and chipped, with a carved rune circle on its face that glows soft cyan (#7FF3FF), a few moss patches.
+ Style block ของพร็อพ
```

### `camp_anvil.png` — ทั่งตีเหล็ก (48×36, 4:3)

```
A blacksmith's iron anvil with a long horn pointing right, standing on a thick oak stump bound with an iron band, a pair of tongs leaning on the stump.
+ Style block ของพร็อพ
```

### `camp_tent.png` — เต็นท์อัศวิน (120×96, 5:4)

```
A medieval A-frame knights' tent of heavy canvas in deep royal blue with a gold trim along the hem, the front flaps tied open showing a dark doorway in the middle (the door must be centred, its bottom on the bottom edge: knights walk in and out of it), guy ropes and pegs, a small gold pennant on the top pole.
+ Style block ของพร็อพ
```

(เกมใช้ภาพเดียวกันทั้งเต็นท์ซ้ายและขวา)

### `camp_board.png` — กระดานประกาศภารกิจ (64×72, 8:9)

```
A wooden notice board on two posts with a small plank roof, pinned with several parchment notices and wanted posters, one with a red wax seal.
+ Style block ของพร็อพ
```

### `camp_fire.png` — กองไฟ 4 เฟรม (แต่ละเฟรม 48×60, รวมเป็นแถบ 192×60)

```
A sprite strip of 4 animation frames side by side, equal width, of a campfire: a ring of grey stones, crossed burning logs, and orange-yellow flames with a white-hot core; the stones and logs identical and in the same place in every frame, only the flames change shape from frame to frame (a smooth flicker loop). Side view.
+ Style block ของพร็อพ
```

เกมยังวาดแสงไฟวูบวาบ ประกายไฟลอย และแสงส้มที่ส่องตัวละครรอบกองไฟเอง ไม่ต้องวาดแสงฟุ้งรอบ ๆ ลงในภาพ
