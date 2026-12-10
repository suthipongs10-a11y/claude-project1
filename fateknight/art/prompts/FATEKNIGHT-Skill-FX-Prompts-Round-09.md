# FATEKNIGHT — คำสั่งสร้างรูปเอฟเฟกต์ทางแยกสกิล (รอบ 9)

รูปชุดนี้ใช้กับ **ทางแยกของสกิล** ที่ผู้เล่นเลือกตอนอัพสกิล Lv.3 และ Lv.5 รวม **30 รูป** ใช้ร่วมกันทุกตระกูล (เกมจะย้อมสีตามตระกูลของอัศวินให้เอง) จึงไม่ต้องทำซ้ำตามตระกูล

ตอนนี้ทางแยกแต่ละทางต่างกันแค่สี ขนาด และวงแสง พอมีรูปชุดนี้ ทางแยกแต่ละทางจะมีสัญลักษณ์ของตัวเองซ้อนขึ้นตอนสกิลทำงาน

## กติกาที่ต้องตรงทุกรูป (เหมือนรอบ 4–8)

- พื้นหลังดำสนิท #000000 (ในเกมสีดำจะหายไป เหลือแต่แสง)
- ภาพนิ่ง 1 รูปต่อ 1 ชิ้น เห็นเต็ม ไม่โดนตัดขอบ ไม่มีพื้น เงา ตัวหนังสือ ตัวละคร
- ชิ้นที่มีทิศทาง ให้พุ่งไปทางขวา
- PNG 1024×1024 ขึ้นไป ตั้งชื่อไฟล์ตามหัวข้อ เช่น `fx_branch_pierce.png` รวมเป็น Zip เดียว ส่งมาในแชตได้เลย ส่งทีละกลุ่มก็ได้

**Style block (ต่อท้ายทุก prompt):**

```
Game VFX sprite, detailed 16-bit pixel art with soft glowing light, bright and luminous, isolated on a pure solid black background #000000, single effect only, fully visible and not cropped, centered, no ground, no shadow, no characters, no text, no watermark, 1024x1024
```

---

## โจมตี (DPS)

### `fx_branch_pierce.png` — เจาะเกราะ

```
A long needle-thin lance of light punching left to right straight through a cracked round shield, shards flying out the back. Colour theme: warm white and amber.
+ Style block
```

### `fx_branch_wound.png` — เปิดแผล / ไฟลุก

```
Three overlapping diagonal slash wounds glowing from inside with licking flames and dripping embers. Colour theme: orange and red.
+ Style block
```

### `fx_branch_spread.png` — กระจายเป้า

```
One bolt of light entering from the left and splitting into three diverging bolts fanning out to the right. Colour theme: pale blue-white.
+ Style block
```

### `fx_branch_blood.png` — เดิมพันเลือด

```
A crimson blade-shaped surge wrapped in spiralling blood droplets and a broken heart-shaped ring, pointing right. Colour theme: blood red and dark crimson.
+ Style block
```

### `fx_branch_exploit.png` — ซ้ำแผลเก่า

```
A violet crosshair mark locking onto a cluster of small debuff sigils (skull, drop, chain, flame) with a sharp spike stabbing the centre. Colour theme: violet and magenta.
+ Style block
```

### `fx_branch_execute.png` — ปลิดชีพ

```
A huge guillotine-like crescent blade of light falling vertically with a red skull flash at the impact point. Colour theme: scarlet and white.
+ Style block
```

### `fx_branch_sunder.png` — ทลายเกราะ

```
A breastplate silhouette shattering into heavy fragments with a hammer-blow shockwave ring. Colour theme: orange and steel grey.
+ Style block
```

### `fx_branch_echo.png` — สองจังหวะ

```
Two identical crossing slash arcs, the second a fainter delayed ghost copy offset behind the first. Colour theme: pale gold.
+ Style block
```

### `fx_branch_shock.png` — คลื่นกระแทก

```
A wide ground-level circular shockwave ring expanding outward with dust-like light particles and rising flame tongues. Colour theme: golden yellow.
+ Style block
```

---

## ป้องกัน (Tank)

### `fx_branch_bulwark.png` — โล่หนา

```
A thick double-layered heraldic shield of light with heavy riveted rim and a second shield plate forming in front. Colour theme: steel blue and white.
+ Style block
```

### `fx_branch_reflect.png` — สะท้อนดาเมจ

```
A mirror-bright faceted shield with incoming arrows of light bouncing back off it toward the right. Colour theme: icy blue-white.
+ Style block
```

### `fx_branch_riposte.png` — สวนกลับ

```
A shield tilting aside while a fast sword thrust shoots out from behind it to the right, with a counter spark. Colour theme: amber and white.
+ Style block
```

### `fx_branch_regen.png` — ฟื้นฟูตัวเอง

```
A rising column of soft green leaves and plus-shaped motes coiling upward around an empty centre. Colour theme: fresh green.
+ Style block
```

### `fx_branch_fortress.png` — ป้อมปราการ

```
A translucent dome of light built from hexagonal stone-like panels with small battlements on top. Colour theme: cyan and white.
+ Style block
```

### `fx_branch_ward.png` — เกราะคุ้มกันเพื่อน

```
A row of three small guardian wards, each a floating rune disc with a keyhole emblem. Colour theme: soft violet.
+ Style block
```

### `fx_branch_undying.png` — ไม่ยอมล้ม

```
A cracked heart of light held together by glowing red chains, with a defiant burst of sparks. Colour theme: crimson and gold.
+ Style block
```

---

## สนับสนุน (Support)

### `fx_branch_mend.png` — รักษาแรงขึ้น

```
A large blooming flower of healing light with a bright cross at its centre and petals drifting upward. Colour theme: white and soft green.
+ Style block
```

### `fx_branch_cleanse.png` — ชำระล้าง

```
A falling veil of clear water-like light washing dark specks away into sparkling bubbles. Colour theme: aqua and white.
+ Style block
```

### `fx_branch_haste.png` — เร่งคูลดาวน์

```
A glowing clock face with hands spinning fast and wing-like speed streaks on both sides. Colour theme: sky blue.
+ Style block
```

### `fx_branch_energy.png` — เติมพลังท่าไม้ตาย

```
A bright lightning-bolt core feeding five small orbs of light arranged in an arc. Colour theme: golden yellow.
+ Style block
```

### `fx_branch_valor.png` — เพิ่มพลังโจมตี

```
An upward-pointing sword of light crowned by a flaring red war banner and rising chevrons. Colour theme: red and gold.
+ Style block
```

### `fx_branch_aegis.png` — ลดดาเมจทั้งทีม

```
A wide low arc of overlapping translucent shields like a shield wall seen from the front. Colour theme: pale cyan.
+ Style block
```

---

## ควบคุม (Control)

### `fx_branch_bind.png` — ตรึงแน่น

```
Heavy glowing chains bursting from a ground sigil and wrapping tightly around an empty centre. Colour theme: violet and steel.
+ Style block
```

### `fx_branch_silence.png` — ใบ้

```
A glowing seal with a crossed-out rune clamped by two wax-seal ribbons. Colour theme: purple and white.
+ Style block
```

### `fx_branch_gather.png` — ดึงรวม

```
A spiral vortex with curved hook-chains pulling inward toward the centre. Colour theme: indigo and teal.
+ Style block
```

### `fx_branch_blind.png` — ตาบอด

```
A burst of thick dark smoke with a slashed closed-eye emblem in the centre. Colour theme: smoky grey and pale yellow.
+ Style block
```

### `fx_branch_stagger.png` — เสียจังหวะ

```
A jagged cracked-glass impact star with tilted dizzy stars orbiting. Colour theme: white and yellow.
+ Style block
```

### `fx_branch_curse.png` — คำสาป

```
A dripping hex sigil with a thorned ring and three small floating skull motes. Colour theme: sickly green and black-violet.
+ Style block
```

### `fx_branch_doom.png` — ตราชะตาขาด

```
An hourglass of light almost run out, encircled by a ring of roman-numeral ticks with a blade hanging above. Colour theme: amber and deep red.
+ Style block
```

### `fx_branch_fear.png` — หวาดกลัว

```
A looming ghostly horned face made of smoke with hollow glowing eyes, scattering small fleeing sparks. Colour theme: pale violet and black.
+ Style block
```

---
