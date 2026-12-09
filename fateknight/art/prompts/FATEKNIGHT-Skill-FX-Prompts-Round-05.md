# FATEKNIGHT — คำสั่งสร้างรูปเอฟเฟกต์สกิลตามตระกูล (รอบ 5)

รอบนี้ 3 ตระกูล × 6 รูป = **18 รูป** (ตระกูลธาตุ ลอบสังหาร และสัตว์ร้าย) ตระกูลที่เหลือจะส่งตามมาพร้อมอัศวินชุดถัดไป

## วิธีใส่รูปเข้าเกม

วางไฟล์ไว้ที่ `fateknight/art/vfx_src/kits/` แล้วรัน `python3 fateknight/art/vfx_kit.py` จากนั้น build เกมใหม่
ตระกูลจะเปลี่ยนมาใช้ชุดของตัวเองทันทีที่ **ครบทั้ง 6 รูป** ระหว่างที่ยังไม่ครบ เกมจะยืมชุดเดิมไปก่อน
(ธาตุยืมชุดเวทมนตร์, ลอบสังหารยืมชุดความมืด, สัตว์ร้ายยืมชุดยิงไกล)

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
- PNG 1024×1024 ขึ้นไป ตั้งชื่อไฟล์ตามหัวข้อ เช่น `fx_elemental_strike.png` รวมเป็น Zip เดียว

**Style block (ต่อท้ายทุก prompt):**

```
Game VFX sprite, detailed 16-bit pixel art with soft glowing light, bright and luminous, isolated on a pure solid black background #000000, single effect only, fully visible and not cropped, centered, no ground, no shadow, no characters unless stated, no text, no watermark, 1024x1024
```

---

## ตระกูลธาตุ (`elemental`) — โทนสี: four elements in one set: fire orange, frost cyan, tide teal and storm gold, balanced and clearly separated

แนวคิด: ทุกชิ้นรวมไฟ น้ำแข็ง น้ำ ลม/สายฟ้า และหิน ไว้ด้วยกันอย่างเป็นระเบียบ เหมือนวงล้อธาตุ ไม่ใช่สีมั่ว

### `fx_elemental_strike.png` — โจมตี (พุ่ง/ฟัน/ยิง หันขวา)

```
A braided elemental lance flying from left to right, made of four twisting strands: fire, ice shards, a water ribbon and a crackling lightning thread, merging into one bright point at the right tip. Colour theme: four elements in one set: fire orange, frost cyan, tide teal and storm gold, balanced and clearly separated.
+ Style block
```

### `fx_elemental_burst.png` — ระเบิดตอนโดน

```
An elemental impact burst split into four quarters: flame tongues, frost crystals, a splash of water and jagged lightning sparks, with flying pebbles and a white-hot centre. Colour theme: four elements in one set: fire orange, frost cyan, tide teal and storm gold, balanced and clearly separated.
+ Style block
```

### `fx_elemental_guard.png` — ป้องกัน (โล่/บาเรีย)

```
A front-facing round barrier of floating hexagonal rock plates bound together by thin frost and water rims, a faint ember glow in the gaps. Colour theme: four elements in one set: fire orange, frost cyan, tide teal and storm gold, balanced and clearly separated.
+ Style block
```

### `fx_elemental_bless.png` — สนับสนุน (ฮีล/บัฟ)

```
A gentle rising spiral of four coloured elemental motes (ember, snowflake, water droplet, leaf) around a soft column of teal healing light, small sprouting leaves at the base. Colour theme: four elements in one set: fire orange, frost cyan, tide teal and storm gold, balanced and clearly separated.
+ Style block
```

### `fx_elemental_bind.png` — ควบคุม (ตรึง/ผนึก)

```
A circular elemental seal seen from above with four quadrant glyphs for fire, ice, water and storm, frost crystals and stone spikes closing in from the rim like a trap. Colour theme: four elements in one set: fire orange, frost cyan, tide teal and storm gold, balanced and clearly separated.
+ Style block
```

### `fx_elemental_ult.png` — ท่าไม้ตาย (ภาพใหญ่ประจำตระกูล)

```
A colossal elemental titan made of living elements, side view facing right: a body of cracked stone with lava seams, a mane of fire, one arm of ice, a cloak of swirling water and lightning crackling between its horns. Colour theme: four elements in one set: fire orange, frost cyan, tide teal and storm gold, balanced and clearly separated.
+ Style block
```

---

## ตระกูลลอบสังหาร (`assassin`) — โทนสี: deep indigo shadow with pale silver moonlight and a thin poison-green accent

แนวคิด: เงียบ เร็ว คม เน้นเส้นบาง ๆ ใบมีด ควัน และแสงจันทร์ ต่างจากตระกูลความมืดที่หนักและแดง

### `fx_assassin_strike.png` — โจมตี (พุ่ง/ฟัน/ยิง หันขวา)

```
A razor-thin dagger slash streaking from left to right with an afterimage of three fading shadow blades and a silver moonlight edge, a wisp of black smoke behind. Colour theme: deep indigo shadow with pale silver moonlight and a thin poison-green accent.
+ Style block
```

### `fx_assassin_burst.png` — ระเบิดตอนโดน

```
A sharp critical-hit burst: an X of two thin silver cuts over a small dark indigo pop, tiny shards and a few drops of green venom flying out. Colour theme: deep indigo shadow with pale silver moonlight and a thin poison-green accent.
+ Style block
```

### `fx_assassin_guard.png` — ป้องกัน (โล่/บาเรีย)

```
A front-facing veil of drifting indigo smoke and mist with a faint silver silhouette slipping sideways out of it, a dodge afterimage rather than a solid shield. Colour theme: deep indigo shadow with pale silver moonlight and a thin poison-green accent.
+ Style block
```

### `fx_assassin_bless.png` — สนับสนุน (ฮีล/บัฟ)

```
A crescent moon of silver light above a slim rising column of indigo mist with small feathers and a raven-eye glint, a focus and stealth aura. Colour theme: deep indigo shadow with pale silver moonlight and a thin poison-green accent.
+ Style block
```

### `fx_assassin_bind.png` — ควบคุม (ตรึง/ผนึก)

```
A ring of thrown daggers stuck point-down in a circle seen from above, thin silver wires stretched between them like a snare, green poison glowing at the centre. Colour theme: deep indigo shadow with pale silver moonlight and a thin poison-green accent.
+ Style block
```

### `fx_assassin_ult.png` — ท่าไม้ตาย (ภาพใหญ่ประจำตระกูล)

```
A giant hooded shadow assassin lunging to the right with two long daggers crossed, cloak dissolving into a flock of shadow ravens, a full silver moon behind, only glowing eyes visible under the hood. Colour theme: deep indigo shadow with pale silver moonlight and a thin poison-green accent.
+ Style block
```

---

## ตระกูลสัตว์ร้าย (`beast`) — โทนสี: warm amber and russet fur tones with wild green spirit light

แนวคิด: สัญชาตญาณป่า กรงเล็บ เขี้ยว รอยข่วน วิญญาณสัตว์ (สิงโต หมาป่า เสือ หมี อินทรี งู)

### `fx_beast_strike.png` — โจมตี (พุ่ง/ฟัน/ยิง หันขวา)

```
Three huge parallel claw slashes raking from left to right, amber light with torn green spirit wisps and flying fur-like sparks. Colour theme: warm amber and russet fur tones with wild green spirit light.
+ Style block
```

### `fx_beast_burst.png` — ระเบิดตอนโดน

```
A savage bite impact: two curved rows of glowing fangs snapping shut around a bright amber pop, with a green shockwave ring and scattered sparks. Colour theme: warm amber and russet fur tones with wild green spirit light.
+ Style block
```

### `fx_beast_guard.png` — ป้องกัน (โล่/บาเรีย)

```
A front-facing round barrier shaped like a thick bear-hide shield of glowing fur and bone ridges, a faint bear paw emblem in the centre. Colour theme: warm amber and russet fur tones with wild green spirit light.
+ Style block
```

### `fx_beast_bless.png` — สนับสนุน (ฮีล/บัฟ)

```
A rising column of green spirit light with a translucent wolf head howling upward at the top, leaves and paw-print motes spiralling around it, a pack-call aura. Colour theme: warm amber and russet fur tones with wild green spirit light.
+ Style block
```

### `fx_beast_bind.png` — ควบคุม (ตรึง/ผนึก)

```
A coiled spirit serpent and thorny vines wrapping around a glowing circle seen from above, the serpent's head biting its own tail to lock the seal. Colour theme: warm amber and russet fur tones with wild green spirit light.
+ Style block
```

### `fx_beast_ult.png` — ท่าไม้ตาย (ภาพใหญ่ประจำตระกูล)

```
A colossal spirit lion made of amber light and green wild energy, side view leaping to the right with claws out and mane blazing, ghostly wolf, eagle and serpent spirits trailing behind it. Colour theme: warm amber and russet fur tones with wild green spirit light.
+ Style block
```
