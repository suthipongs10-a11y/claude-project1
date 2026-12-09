# FATEKNIGHT — คำสั่งสร้างรูปเอฟเฟกต์สกิลตามตระกูล (รอบ 7)

รอบนี้ 3 ตระกูล × 6 รูป = **18 รูป** (ตระกูลตะวันออก จักรกล และจักรวาล) ตระกูลที่เหลือจะส่งตามมาพร้อมอัศวินชุดถัดไป

## วิธีใส่รูปเข้าเกม

วางไฟล์ไว้ที่ `fateknight/art/vfx_src/kits/` แล้วรัน `python3 fateknight/art/vfx_kit.py` จากนั้น build เกมใหม่
ตระกูลจะเปลี่ยนมาใช้ชุดของตัวเองทันทีที่ **ครบทั้ง 6 รูป** ระหว่างที่ยังไม่ครบ เกมจะยืมชุดเดิมไปก่อน
(ตะวันออกยืมชุดนักรบ, จักรกลยืมชุดผู้พิทักษ์, จักรวาลยืมชุดเวทมนตร์)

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
- PNG 1024×1024 ขึ้นไป ตั้งชื่อไฟล์ตามหัวข้อ เช่น `fx_eastern_strike.png` รวมเป็น Zip เดียว

**Style block (ต่อท้ายทุก prompt):**

```
Game VFX sprite, detailed 16-bit pixel art with soft glowing light, bright and luminous, isolated on a pure solid black background #000000, single effect only, fully visible and not cropped, centered, no ground, no shadow, no characters unless stated, no text, no watermark, 1024x1024
```

---

## ตระกูลตะวันออก (`eastern`) — โทนสี: lacquer red and rice-paper cream with gold leaf and a touch of ink black

แนวคิด: ทุกชิ้นใช้ภาษาภาพแบบเอเชียตะวันออก รอยพู่กันหมึก กลีบซากุระและดอกบัว เมฆมงคล ยันต์กระดาษ และประกายคมดาบ ไม่ใช่ไฟหรือเวทแบบตะวันตก

### `fx_eastern_strike.png` — โจมตี (พุ่ง/ฟัน/ยิง หันขวา)

```
A single razor-thin katana draw-cut flying from left to right, drawn like one sweeping ink brush stroke with a bright gold edge, cherry blossom petals torn along its trail. Colour theme: lacquer red and rice-paper cream with gold leaf and a touch of ink black.
+ Style block
```

### `fx_eastern_burst.png` — ระเบิดตอนโดน

```
An impact burst shaped like a splash of black ink and red lacquer, with scattering cherry petals, gold leaf flakes and a crisp white flash at the centre. Colour theme: lacquer red and rice-paper cream with gold leaf and a touch of ink black.
+ Style block
```

### `fx_eastern_guard.png` — ป้องกัน (โล่/บาเรีย)

```
A front-facing round barrier made of a large folding war fan opened wide, painted with a gold crest, framed by drifting auspicious cloud swirls. Colour theme: lacquer red and rice-paper cream with gold leaf and a touch of ink black.
+ Style block
```

### `fx_eastern_bless.png` — สนับสนุน (ฮีล/บัฟ)

```
A gentle rising column of soft gold light with a blooming pink lotus at its base, floating petals and small paper lanterns drifting upward. Colour theme: lacquer red and rice-paper cream with gold leaf and a touch of ink black.
+ Style block
```

### `fx_eastern_bind.png` — ควบคุม (ตรึง/ผนึก)

```
A circular seal seen from above made of paper talisman strips with red ink glyphs, linked by gold cords into a ring and pinning the centre. Colour theme: lacquer red and rice-paper cream with gold leaf and a touch of ink black.
+ Style block
```

### `fx_eastern_ult.png` — ท่าไม้ตาย (ภาพใหญ่ประจำตระกูล)

```
A colossal eastern dragon of red lacquer and gold scales coiling through auspicious clouds, side view rushing to the right, cherry petals and ink splashes in its wake. Colour theme: lacquer red and rice-paper cream with gold leaf and a touch of ink black.
+ Style block
```

---

## ตระกูลจักรกล (`mechanical`) — โทนสี: polished brass and copper with electric blue sparks and a little hot orange steam glow

แนวคิด: ทุกชิ้นเป็นเครื่องจักรไอน้ำและเฟือง ลูกสูบ ไอน้ำ ประกายไฟฟ้า และแผ่นเกราะหมุดย้ำ ให้ความรู้สึกหนักแน่นและแม่นยำ

### `fx_mechanical_strike.png` — โจมตี (พุ่ง/ฟัน/ยิง หันขวา)

```
A piston-driven brass drill bolt flying from left to right, spinning with electric blue arcs, a trail of steam puffs and tiny flying gears behind it. Colour theme: polished brass and copper with electric blue sparks and a little hot orange steam glow.
+ Style block
```

### `fx_mechanical_burst.png` — ระเบิดตอนโดน

```
A mechanical impact burst: a ring of steam and electric blue sparks, scattered gears, bolts and springs flying outward from a hot orange core. Colour theme: polished brass and copper with electric blue sparks and a little hot orange steam glow.
+ Style block
```

### `fx_mechanical_guard.png` — ป้องกัน (โล่/บาเรีย)

```
A front-facing barrier of interlocking hexagonal brass plates riveted together, a large turning cog at the centre and blue energy glowing through the seams. Colour theme: polished brass and copper with electric blue sparks and a little hot orange steam glow.
+ Style block
```

### `fx_mechanical_bless.png` — สนับสนุน (ฮีล/บัฟ)

```
A gentle rising column of soft blue repair light with small floating wrenches, gears and glowing oil drops, a little clockwork bird hovering at the top. Colour theme: polished brass and copper with electric blue sparks and a little hot orange steam glow.
+ Style block
```

### `fx_mechanical_bind.png` — ควบคุม (ตรึง/ผนึก)

```
A circular trap seen from above: a ring of brass clamps and chains with an electric blue cage of crackling lines snapping shut over the centre. Colour theme: polished brass and copper with electric blue sparks and a little hot orange steam glow.
+ Style block
```

### `fx_mechanical_ult.png` — ท่าไม้ตาย (ภาพใหญ่ประจำตระกูล)

```
A colossal brass war golem with a glowing furnace chest and electric blue eyes, side view striding to the right, steam bursting from its joints and gears turning in its arms. Colour theme: polished brass and copper with electric blue sparks and a little hot orange steam glow.
+ Style block
```

---

## ตระกูลจักรวาล (`cosmic`) — โทนสี: deep nebula violet and indigo with white starlight and a faint rose-gold glow

แนวคิด: ทุกชิ้นเป็นอวกาศ ดวงดาว เนบิวลา วงโคจร ดาวตก และหลุมดำเล็กๆ ให้ความรู้สึกกว้างใหญ่และลึกลับ

### `fx_cosmic_strike.png` — โจมตี (พุ่ง/ฟัน/ยิง หันขวา)

```
A blazing comet streaking from left to right, a white-hot star core leading a long violet nebula tail full of tiny glittering stars. Colour theme: deep nebula violet and indigo with white starlight and a faint rose-gold glow.
+ Style block
```

### `fx_cosmic_burst.png` — ระเบิดตอนโดน

```
A cosmic impact burst: a small supernova ring of violet and rose-gold light with scattered stardust and a bright white star flash at the centre. Colour theme: deep nebula violet and indigo with white starlight and a faint rose-gold glow.
+ Style block
```

### `fx_cosmic_guard.png` — ป้องกัน (โล่/บาเรีย)

```
A front-facing barrier shaped like a glowing planetary ring and orbit lines around a faint sphere, constellations sparkling across its surface. Colour theme: deep nebula violet and indigo with white starlight and a faint rose-gold glow.
+ Style block
```

### `fx_cosmic_bless.png` — สนับสนุน (ฮีล/บัฟ)

```
A gentle rising column of soft starlight with small floating stars and crescent moons spiralling upward, a faint aurora curtain behind. Colour theme: deep nebula violet and indigo with white starlight and a faint rose-gold glow.
+ Style block
```

### `fx_cosmic_bind.png` — ควบคุม (ตรึง/ผนึก)

```
A circular gravity seal seen from above: orbit rings and constellation lines closing around a tiny swirling black hole at the centre. Colour theme: deep nebula violet and indigo with white starlight and a faint rose-gold glow.
+ Style block
```

### `fx_cosmic_ult.png` — ท่าไม้ตาย (ภาพใหญ่ประจำตระกูล)

```
A colossal celestial titan made of a starry night sky silhouette, side view facing right, holding a burning planet, nebula clouds swirling around its body. Colour theme: deep nebula violet and indigo with white starlight and a faint rose-gold glow.
+ Style block
```
