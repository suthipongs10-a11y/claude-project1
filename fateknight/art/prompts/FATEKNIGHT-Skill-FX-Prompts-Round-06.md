# FATEKNIGHT — คำสั่งสร้างรูปเอฟเฟกต์สกิลตามตระกูล (รอบ 6)

รอบนี้ 3 ตระกูล × 6 รูป = **18 รูป** (ตระกูลวิญญาณ อัญเชิญ และทหารม้า) ตระกูลที่เหลือจะส่งตามมาพร้อมอัศวินชุดถัดไป

## วิธีใส่รูปเข้าเกม

วางไฟล์ไว้ที่ `fateknight/art/vfx_src/kits/` แล้วรัน `python3 fateknight/art/vfx_kit.py` จากนั้น build เกมใหม่
ตระกูลจะเปลี่ยนมาใช้ชุดของตัวเองทันทีที่ **ครบทั้ง 6 รูป** ระหว่างที่ยังไม่ครบ เกมจะยืมชุดเดิมไปก่อน
(วิญญาณยืมชุดศักดิ์สิทธิ์, อัญเชิญยืมชุดเวทมนตร์, ทหารม้ายืมชุดนักรบ)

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
- PNG 1024×1024 ขึ้นไป ตั้งชื่อไฟล์ตามหัวข้อ เช่น `fx_spirit_strike.png` รวมเป็น Zip เดียว

**Style block (ต่อท้ายทุก prompt):**

```
Game VFX sprite, detailed 16-bit pixel art with soft glowing light, bright and luminous, isolated on a pure solid black background #000000, single effect only, fully visible and not cropped, centered, no ground, no shadow, no characters unless stated, no text, no watermark, 1024x1024
```

---

## ตระกูลวิญญาณ (`spirit`) — โทนสี: spectral teal and pale lilac ghost light, cold and translucent, with a few bone-white accents

แนวคิด: ทุกชิ้นเป็นแสงวิญญาณโปร่งแสง ควันหมอก โซ่ กระดูก และตะเกียงวิญญาณ ให้ความรู้สึกเย็นและเงียบ ไม่ใช่ความมืดแบบตระกูลความมืด

### `fx_spirit_strike.png` — โจมตี (พุ่ง/ฟัน/ยิง หันขวา)

```
A translucent ghostly sword slash flying from left to right, trailing wisps of spectral mist and faint wailing faces dissolving in its wake, a sharp pale edge at the right tip. Colour theme: spectral teal and pale lilac ghost light, cold and translucent, with a few bone-white accents.
+ Style block
```

### `fx_spirit_burst.png` — ระเบิดตอนโดน

```
A spectral impact burst: a ring of pale ghost flame bursting outward with shards of drifting bone, torn veil fragments and a cold white flash at the centre. Colour theme: spectral teal and pale lilac ghost light, cold and translucent, with a few bone-white accents.
+ Style block
```

### `fx_spirit_guard.png` — ป้องกัน (โล่/บาเรีย)

```
A front-facing barrier of overlapping translucent ghostly shields and rib-like bone arches, softly glowing, with mist curling around the rim. Colour theme: spectral teal and pale lilac ghost light, cold and translucent, with a few bone-white accents.
+ Style block
```

### `fx_spirit_bless.png` — สนับสนุน (ฮีล/บัฟ)

```
A gentle rising column of soul lights: small glowing spirit orbs and pale moth-like wisps floating upward around a soft beam, a hanging soul lantern at the top. Colour theme: spectral teal and pale lilac ghost light, cold and translucent, with a few bone-white accents.
+ Style block
```

### `fx_spirit_bind.png` — ควบคุม (ตรึง/ผนึก)

```
A circular grave seal seen from above: spectral chains rising from a cracked tombstone circle, ghostly hands reaching up from the ground to hold the target in place. Colour theme: spectral teal and pale lilac ghost light, cold and translucent, with a few bone-white accents.
+ Style block
```

### `fx_spirit_ult.png` — ท่าไม้ตาย (ภาพใหญ่ประจำตระกูล)

```
A colossal hooded wraith king made of spectral mist, side view facing right, raising a giant ghost scythe, a crown of pale fire and a trailing cloak of wailing spirits behind it. Colour theme: spectral teal and pale lilac ghost light, cold and translucent, with a few bone-white accents.
+ Style block
```

---

## ตระกูลอัญเชิญ (`summoner`) — โทนสี: violet sigil light with jade-green summoning fire and fine gold rune lines

แนวคิด: ทุกชิ้นเป็นวงอัญเชิญ อักษรรูน ประตูมิติ และร่างสัตว์อัญเชิญที่กำลังก่อตัว เน้นเส้นเรขาคณิตคมชัด

### `fx_summoner_strike.png` — โจมตี (พุ่ง/ฟัน/ยิง หันขวา)

```
A summoned spirit-hound made of violet rune light lunging from left to right, its body half formed from glowing sigil lines and jade sparks, jaws open at the right tip. Colour theme: violet sigil light with jade-green summoning fire and fine gold rune lines.
+ Style block
```

### `fx_summoner_burst.png` — ระเบิดตอนโดน

```
A summoning-circle impact: a flat rune circle snapping open with a burst of violet light, jade flame tongues and spinning gold glyph fragments flying outward. Colour theme: violet sigil light with jade-green summoning fire and fine gold rune lines.
+ Style block
```

### `fx_summoner_guard.png` — ป้องกัน (โล่/บาเรีย)

```
A front-facing barrier of layered geometric summoning circles stacked like a shield, each ring etched with gold runes, a faint jade glow between the layers. Colour theme: violet sigil light with jade-green summoning fire and fine gold rune lines.
+ Style block
```

### `fx_summoner_bless.png` — สนับสนุน (ฮีล/บัฟ)

```
A gentle rising spiral of small floating rune glyphs and jade motes around a soft column of violet light, a small glowing familiar (fox-like spirit) curled at the base. Colour theme: violet sigil light with jade-green summoning fire and fine gold rune lines.
+ Style block
```

### `fx_summoner_bind.png` — ควบคุม (ตรึง/ผนึก)

```
A circular binding sigil seen from above with five glowing anchor runes and violet chains of light pulled taut across the centre like a locked pentacle. Colour theme: violet sigil light with jade-green summoning fire and fine gold rune lines.
+ Style block
```

### `fx_summoner_ult.png` — ท่าไม้ตาย (ภาพใหญ่ประจำตระกูล)

```
A colossal summoned guardian beast stepping out of a vast vertical portal of runes, side view facing right: a horned chimera of violet light and jade fire, gold rune bands around its legs. Colour theme: violet sigil light with jade-green summoning fire and fine gold rune lines.
+ Style block
```

---

## ตระกูลทหารม้า (`mounted`) — โทนสี: banner gold and charge red with warm dust and steel highlights

แนวคิด: ทุกชิ้นสื่อการบุกของทหารม้า หอกยาว ฝุ่นตลบ รอยเกือกม้า ธงรบ และม้าศึก ให้ความรู้สึกหนักแน่นและพุ่งไปข้างหน้า

### `fx_mounted_strike.png` — โจมตี (พุ่ง/ฟัน/ยิง หันขวา)

```
A lance charge streak flying from left to right: a long gleaming lance point leading a wedge of golden speed lines and kicked-up dust, a red pennant snapping behind it. Colour theme: banner gold and charge red with warm dust and steel highlights.
+ Style block
```

### `fx_mounted_burst.png` — ระเบิดตอนโดน

```
A heavy cavalry impact burst: a shockwave ring of dust and flying turf, golden sparks, splintered lance shards and horseshoe-shaped flashes around a bright centre. Colour theme: banner gold and charge red with warm dust and steel highlights.
+ Style block
```

### `fx_mounted_guard.png` — ป้องกัน (โล่/บาเรีย)

```
A front-facing barrier shaped like a row of tall cavalry kite shields locked together, gold trim and a red banner draped across the top, dust swirling at the base. Colour theme: banner gold and charge red with warm dust and steel highlights.
+ Style block
```

### `fx_mounted_bless.png` — สนับสนุน (ฮีล/บัฟ)

```
A gentle rising column of warm golden light with a waving red war banner at its centre, small glowing horseshoe and laurel motes floating upward. Colour theme: banner gold and charge red with warm dust and steel highlights.
+ Style block
```

### `fx_mounted_bind.png` — ควบคุม (ตรึง/ผนึก)

```
A circular ring of planted lances and crossed spears seen from above, a golden rope of light pulling tight between them, hoofprints glowing around the rim. Colour theme: banner gold and charge red with warm dust and steel highlights.
+ Style block
```

### `fx_mounted_ult.png` — ท่าไม้ตาย (ภาพใหญ่ประจำตระกูล)

```
A colossal spectral warhorse and knight charging to the right, made of golden light with a red banner streaming behind, hooves striking sparks and a wave of dust rolling from the charge. Colour theme: banner gold and charge red with warm dust and steel highlights.
+ Style block
```
