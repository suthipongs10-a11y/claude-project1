# FATEKNIGHT — คำสั่งสร้างรูปเอฟเฟกต์สกิลตามตระกูล (รอบ 8)

รอบนี้ 3 ตระกูล × 6 รูป = **18 รูป** (ตระกูลนักวางแผน และเทพตำนาน) ตระกูลที่เหลือจะส่งตามมาพร้อมอัศวินชุดถัดไป

## วิธีใส่รูปเข้าเกม

วางไฟล์ไว้ที่ `fateknight/art/vfx_src/kits/` แล้วรัน `python3 fateknight/art/vfx_kit.py` จากนั้น build เกมใหม่
ตระกูลจะเปลี่ยนมาใช้ชุดของตัวเองทันทีที่ **ครบทั้ง 6 รูป** ระหว่างที่ยังไม่ครบ เกมจะยืมชุดเดิมไปก่อน
(นักวางแผนยืมชุดผู้พิทักษ์, เทพตำนานยืมชุดมังกร)

## ชุดเอฟเฟกต์ 6 ชิ้นต่อตระกูล (เหมือนรอบ 4)

| ชิ้น | ใช้กับ |
|---|---|
| `strike` | โจมตี (พุ่ง/ฟัน/ยิง หันขวา) |
| `burst` | ระเบิดตอนโดน |
| `guard` | ป้องกัน (โล่/บาเรีย) |
| `bless` | สนับสนุน (ฮีล/บัฟ) |
| `bind` | ควบคุม (ตรึง/ผนึก) |
| `ult` | ท่าไม้ตาย (ภาพใหญ่ประจำตระกูล) |

## กติกาที่ต้องตรงทุกรูป

- พื้นหลังดำสนิท #000000 (ในเกมสีดำจะหายไป เหลือแต่แสง)
- ภาพนิ่ง 1 รูปต่อ 1 ชิ้น ไม่ต้องทำหลายเฟรม
- เห็นเต็ม ไม่โดนตัดขอบ ไม่มีพื้น เงา ตัวหนังสือ
- ชิ้น `strike` และ `ult` ที่มีทิศทาง ให้หันไปทางขวา
- PNG 1024×1024 ขึ้นไป ตั้งชื่อไฟล์ตามหัวข้อ เช่น `fx_strategic_strike.png` รวมเป็น Zip เดียว

**Style block (ต่อท้ายทุก prompt):**

```
Game VFX sprite, detailed 16-bit pixel art with soft glowing light, bright and luminous, isolated on a pure solid black background #000000, single effect only, fully visible and not cropped, centered, no ground, no shadow, no characters unless stated, no text, no watermark, 1024x1024
```

---

## ตระกูลนักวางแผน (`strategic`) — โทนสี: royal command blue and polished gold with parchment cream accents

แนวคิด: ทุกชิ้นเป็นภาษาภาพของกองทัพและการบัญชาการ ธงศึก ตราประจำทัพ หมากกระดานศึก ลูกศรแผนที่ ม้วนคัมภีร์ เฟืองช่างตีเหล็ก ขวดยาแปรธาตุ และโน้ตดนตรี ให้ความรู้สึกเป็นระเบียบและมีวินัย

### `fx_strategic_strike.png` — โจมตี (พุ่ง/ฟัน/ยิง หันขวา)

```
A gold-tipped tactical arrow drawn like a battle-map advance arrow, flying from left to right, trailing a thin blue command line and tiny chess-piece silhouettes. Colour theme: royal command blue and polished gold with parchment cream accents.
+ Style block
```

### `fx_strategic_burst.png` — ระเบิดตอนโดน

```
An impact burst of shattered blue heraldic shield fragments and gold sparks, with a small crossed-swords insignia flashing white at the centre. Colour theme: royal command blue and polished gold with parchment cream accents.
+ Style block
```

### `fx_strategic_guard.png` — ป้องกัน (โล่/บาเรีย)

```
A front-facing wall of three overlapping tower shields bearing a gold lion crest, linked by a glowing blue formation line. Colour theme: royal command blue and polished gold with parchment cream accents.
+ Style block
```

### `fx_strategic_bless.png` — สนับสนุน (ฮีล/บัฟ)

```
A rising column of warm gold light with a waving blue war banner at its top, floating musical notes and small healing potion bubbles drifting upward. Colour theme: royal command blue and polished gold with parchment cream accents.
+ Style block
```

### `fx_strategic_bind.png` — ควบคุม (ตรึง/ผนึก)

```
A circular battle-map seal seen from above: a gold compass rose with blue chains running from its points to pin the centre, small flag markers around the rim. Colour theme: royal command blue and polished gold with parchment cream accents.
+ Style block
```

### `fx_strategic_ult.png` — ท่าไม้ตาย (ภาพใหญ่ประจำตระกูล)

```
A colossal phantom army charge: rows of glowing blue spectral knights with gold banners surging to the right behind a giant commander standard, side view. Colour theme: royal command blue and polished gold with parchment cream accents.
+ Style block
```

---

## ตระกูลเทพตำนาน (`mythical`) — โทนสี: prismatic rose and pearl with radiant gold and a thin rainbow sheen

แนวคิด: ทุกชิ้นเป็นพลังระดับเทพ แสงปริซึมสีรุ้ง วงแหวนรูนศักดิ์สิทธิ์ ปีกขนนกแสง เปลวไฟสีกุหลาบ และสัญลักษณ์อนันต์ ให้ความรู้สึกยิ่งใหญ่และศักดิ์สิทธิ์เหนือทุกตระกูล

### `fx_mythical_strike.png` — โจมตี (พุ่ง/ฟัน/ยิง หันขวา)

```
A divine spear of prismatic light flying from left to right, its head of white-gold fire, a rainbow-sheened rose trail and drifting glowing feathers behind it. Colour theme: prismatic rose and pearl with radiant gold and a thin rainbow sheen.
+ Style block
```

### `fx_mythical_burst.png` — ระเบิดตอนโดน

```
A divine impact burst: a ring of rose-gold fire with prismatic shards and feathers exploding outward from a brilliant white star at the centre. Colour theme: prismatic rose and pearl with radiant gold and a thin rainbow sheen.
+ Style block
```

### `fx_mythical_guard.png` — ป้องกัน (โล่/บาเรีย)

```
A front-facing barrier of two great folded wings of pearl and gold feathers curving around a glowing rune circle. Colour theme: prismatic rose and pearl with radiant gold and a thin rainbow sheen.
+ Style block
```

### `fx_mythical_bless.png` — สนับสนุน (ฮีล/บัฟ)

```
A rising column of soft rose-gold light with a slowly turning halo ring above, glowing feathers and prismatic sparkles drifting upward. Colour theme: prismatic rose and pearl with radiant gold and a thin rainbow sheen.
+ Style block
```

### `fx_mythical_bind.png` — ควบคุม (ตรึง/ผนึก)

```
A circular divine seal seen from above: concentric gold rune rings with an infinity symbol at the centre, rose light chains locking inward. Colour theme: prismatic rose and pearl with radiant gold and a thin rainbow sheen.
+ Style block
```

### `fx_mythical_ult.png` — ท่าไม้ตาย (ภาพใหญ่ประจำตระกูล)

```
A colossal winged deity of rose fire and gold armour rising with arms spread, side view facing right, a prismatic halo behind its head and feathers storming around it. Colour theme: prismatic rose and pearl with radiant gold and a thin rainbow sheen.
+ Style block
```
