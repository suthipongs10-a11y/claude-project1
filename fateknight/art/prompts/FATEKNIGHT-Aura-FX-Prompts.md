# FATEKNIGHT — คำสั่งสร้างรูปออร่าและเอฟเฟกต์แสงแบบคมชัด (Aura / Crisp FX)

รูปชุดนี้ใช้ **อัปเกรดหน้าตาเอฟเฟกต์พื้นฐานในการต่อสู้** ที่ตอนนี้เกมวาดเองด้วยโค้ด (วงแหวน คลื่นกระแทก วงเวทย์ เปลวไฟออร่า เสาแสง แสงแฉก ฯลฯ) ใช้ร่วมกันทุกตระกูลและทุกบอส — **เกมย้อมสีเอง** จึงวาดเป็น **สีขาว/เทาบนพื้นดำ** เท่านั้น

ตอนนี้ยังไม่มีรูปก็เล่นได้ปกติ (เกมใช้แบบที่โค้ดวาด) พอส่งรูปไหนมา เกมจะเปลี่ยนไปใช้รูปนั้นทันทีทีละชิ้น ไม่ต้องรอครบชุด

เอฟเฟกต์เหล่านี้คือสิ่งที่มาแทน "ก้อนแสงฟุ้งเบลอ" แบบเดิม (เช่นก้อนเขียวเบลอหน้าบอส Briar Warden) จึงต้อง **มีรูปทรงชัด ขอบคม มีแสงเรืองบางๆ แค่รอบขอบ** ห้ามเป็นหมอกหรือก้อนแสงนุ่มๆ

## กติกาที่ต้องตรงทุกรูป

- พื้นหลัง **ดำสนิท #000000** (หรือโปร่งใส) — ในเกมสีดำหายไป เหลือแต่แสง
- **ขาว / เทาเท่านั้น ห้ามมีสี** เกมจะแปลงเป็นขาวดำอยู่แล้ว และย้อมสีตามตระกูล/บอส: เทาเข้ม = สีเข้มของโทน, เทากลาง = สีหลัก, ขาว = แกนร้อนสว่างสุด → ใช้เทา 3 ระดับให้มีมิติ (ขอบเทาเข้ม, ตัวเทากลาง, แกนขาว)
- **ขอบคม อ่านรูปทรงออกตั้งแต่จอมือถือ** แสงเรืองรอบขอบไม่เกินประมาณ 2–3% ของขนาดรูป ห้ามหมอก ห้ามก้อนแสงฟุ้ง ห้ามควัน
- ภาพนิ่ง 1 ชิ้นต่อ 1 รูป เห็นครบ ไม่โดนตัดขอบ ไม่มีพื้น เงา ตัวหนังสือ ตัวละคร ลายน้ำ
- วงกลมทุกแบบ (วงแหวน วงเวทย์) **วาดมองจากด้านบนตรงๆ เป็นวงกลมกลม** (เกมบีบให้แบนเป็นวงบนพื้นเอง) วางกลางรูป
- ชิ้นที่ "ยืนบนพื้น" (เปลวไฟเดี่ยว, วงเปลวไฟออร่า, เสาแสง) ให้ **ฐานอยู่ขอบล่างของรูป** แสงพุ่งขึ้นข้างบน
- PNG 1024×1024 ขึ้นไป (สัดส่วนตามตาราง) ตั้งชื่อไฟล์ตรงตามหัวข้อ **ตัวพิมพ์เล็กทั้งหมด** รวมเป็น Zip เดียวส่งมาในแชต ส่งทีละกลุ่มก็ได้
- เกมย่อเองให้ด้านยาวสุดไม่เกินที่ระบุในตาราง (ไฟล์เล็ก โหลดเร็วบนมือถือ) ไม่ต้องย่อเอง

## วิธีนำเข้า (สำหรับผู้พัฒนา)

1. วางไฟล์ไว้ที่ `fateknight/art/vfx_src/aura/<ชื่อไฟล์>.png`
2. รัน `python3 fateknight/art/vfx_aura.py` → ได้ `game/public/assets/vfx/aura/<ชื่อ>.webp` + `aura.json`
3. build เกมใหม่ — ไฟล์ที่มีจะถูกใช้แทนแบบโค้ด (คีย์ `x_<ชื่อ>` ใน `game/src/scenes/CrispTex.ts`) ไฟล์ที่ไม่มี = ใช้แบบโค้ดเหมือนเดิม

## ตารางไฟล์

| ไฟล์ | ใช้ทำอะไรในเกม | สัดส่วน / ขนาดส่ง | ในเกมย่อเหลือด้านยาวสุด | จุดยึด |
|---|---|---|---|---|
| `auraring.png` | วงเปลวไฟออร่ารอบเท้า ลุกขึ้นหลังตัวละคร (บอสเตรียมท่าใหญ่, เปลี่ยนเฟส, ท่าไม้ตาย, ออร่าอุปกรณ์ +5) | 12:7 เช่น 1536×896 | 384 px | ฐานล่าง |
| `tongue.png` | เปลวไฟเดี่ยว 1 ลิ้น (อนุภาคไฟ, ไฟลุกรอบตัว) | 1:2 เช่น 512×1024 | 128 px | ฐานล่าง |
| `pillar.png` | เสาแสงพุ่งขึ้นจากพื้น (ฮีล, พร, ปลดท่าบอส, เทพลงมา) | 3:16 เช่น 384×2048 (หรือ 1024×1024 เสาตั้งกลาง) | 512 px | ฐานล่าง |
| `shock.png` | คลื่นกระแทกวงกลมขยายออก | 1:1 1024×1024 | 256 px | กลาง |
| `ring.png` | วงแหวนเส้นบาง (วงบนพื้น, โดม, ขอบสัญลักษณ์) | 1:1 1024×1024 | 256 px | กลาง |
| `sigil_a.png` | วงเวทย์แบบ 1: วงคู่ + อักษรรูน + ดาวหกแฉก (วงร่ายของอัศวิน, วงในของบอส) | 1:1 1024×1024 | 512 px | กลาง |
| `sigil_b.png` | วงเวทย์แบบ 2: วงแหวน + ดาวแปดแฉก (สี่เหลี่ยมซ้อน) + จุดรูน (ออร่าบัฟ, แท่นอัญเชิญ) | 1:1 1024×1024 | 512 px | กลาง |
| `sigil_c.png` | วงเวทย์แบบ 3: วงหนาม + สามเหลี่ยมคว่ำ/หงาย + เสี้ยวจันทร์ (บอส/ศัตรูเตรียมท่า, เปลี่ยนเฟส) | 1:1 1024×1024 | 512 px | กลาง |
| `rays.png` | แสงแฉกรอบจุด (ระเบิดท่าใหญ่, BREAK, หลังรัศมีเทพ, คริสตัลอัญเชิญ) | 1:1 1024×1024 | 256 px | กลาง |
| `spark.png` | ประกายดาว 4 แฉก (จุดที่โดนตี, คริติคอล, ประกายบนอาวุธ) | 1:1 1024×1024 | 128 px | กลาง |
| `crescent.png` | เสี้ยวแสงรูปจันทร์เสี้ยว (รอยฟัน) โค้งคว่ำ ปลายแหลม | 2:1 1024×512 | 256 px | กลาง |
| `crack.png` | รอยแตกบนพื้นมองจากด้านบน แตกออกจากจุดกลาง | 2:1 1024×512 | 256 px | กลาง |
| `mote.png` | ละอองแสงรูปเพชรเล็ก (อนุภาคลอยขึ้น) | 1:1 512×512 | 32 px | กลาง |
| `plus.png` | ละอองรูปกากบาท + (อนุภาคฮีล) | 1:1 512×512 | 32 px | กลาง |
| `orb.png` | ลูกแสงกระสุนเวท ขอบวงคม แกนขาว (ไม่ใช่ก้อนฟุ้ง) | 1:1 512×512 | 64 px | กลาง |
| `boss_<id>.png` | (ไม่บังคับ) วงเวทย์ประจำบอส ใช้แทน `sigil_c` ใต้บอสตัวนั้นตอนเตรียมท่า | 1:1 1024×1024 | 512 px | กลาง |

ชื่อไฟล์วงประจำบอส: `boss_thorn_knight.png`, `boss_briar_warden.png`, `boss_ironhide.png`, `boss_grayfang.png`, `boss_gargoyle.png`, `boss_broodmother.png`, `boss_lunar_fang.png`, `boss_umbral_fang.png`, `boss_contract_fiend.png`

**Style block (ต่อท้ายทุก prompt):**

```
Game VFX sprite sheet element, crisp clean shapes with sharp edges and only a thin tight glow along the edges, pure white and light grey only (monochrome, no colour at all), three clear brightness levels (dark grey outer edge, mid grey body, white-hot core), isolated on a pure solid black background #000000, single element only, fully visible and not cropped, no fog, no soft blurry glow, no smoke, no ground, no shadow, no characters, no text, no watermark
```

---

## ออร่าและแสงที่ยืนบนพื้น

### `auraring.png` — วงเปลวไฟออร่า (1536×896)

```
A ring of stylised flame tongues standing on a thin flat ellipse seen from a low side angle, like a magical fire aura around a warrior's feet: about 16-18 sharp curling flame tongues, the back row taller and slightly dimmer, the front row shorter and brighter, each tongue a clean shape with a fat base and a thin tip that curls to one side, the ellipse line crisp. The base of the ring touches the bottom edge of the image, flames rising upward, empty space in the middle where a character will stand.
+ Style block
```

### `tongue.png` — เปลวไฟเดี่ยว (512×1024)

```
One single stylised flame tongue, a clean teardrop-like shape with a rounded wide base at the bottom edge of the image and a sharp pointed tip curling slightly to the right, layered inside: dark grey rim, mid grey body, small white-hot core near the base.
+ Style block
```

### `pillar.png` — เสาแสง (384×2048 หรือ 1024×1024)

```
A tall vertical pillar of light rising from the bottom edge of the image, perfectly straight hard parallel sides, a thin white-hot core line down the centre, mid grey body, dark grey edge bands, a few small horizontal rune ticks along the sides, fading out only at the very top.
+ Style block
```

## วงแหวนและคลื่น (วาดมองจากด้านบน วงกลมกลม)

### `ring.png` — วงแหวนเส้นบาง (1024×1024)

```
A single perfectly round thin ring of light seen from straight above, an even crisp line with a white core and grey rim, empty black inside.
+ Style block
```

### `shock.png` — คลื่นกระแทก (1024×1024)

```
A circular shockwave seen from straight above: a hard bright leading edge on the outside of the circle and a short band of light trailing inward that falls off in two or three clean steps, a few small chips of light breaking off the outer edge, empty black centre.
+ Style block
```

## วงเวทย์ 3 แบบ (มองจากด้านบน วงกลมกลม)

### `sigil_a.png` — วงเวทย์อัศวิน (1024×1024)

```
An ordered knightly magic circle seen from straight above: a double outer ring with a band of 16 small angular rune glyphs between the rings, fine tick marks around the outermost ring, a six-pointed star (two interlocked triangles) touching the inner ring, a small solid dot in the exact centre. Clean thin lines, perfectly symmetric.
+ Style block
```

### `sigil_b.png` — วงเวทย์พร / แท่น (1024×1024)

```
A radiant blessing magic circle seen from straight above: an outer ring with a thin second ring just inside, an eight-pointed star made of two overlapping squares, a small round rune bead at each of the eight star points, small rune glyphs between the points, an inner circle and a small ring in the centre. Clean thin lines, perfectly symmetric.
+ Style block
```

### `sigil_c.png` — วงเวทย์บอส / ศัตรู (1024×1024)

```
A menacing thorned magic circle seen from straight above: a thick outer ring with 18 hooked barbs pointing outward and slightly clockwise, a thinner second ring inside, a bold downward triangle and a thin upward triangle overlapping, six small crescent marks in the gap between the rings, a small ring and a dot in the centre. Sharp aggressive shapes, perfectly round overall.
+ Style block
```

## ประกายและแสงแฉก

### `rays.png` — แสงแฉก (1024×1024)

```
A burst of 12 thin straight light rays radiating from a small bright centre, alternating long and short rays, each ray a sharp tapered spike, a small solid round core in the middle.
+ Style block
```

### `spark.png` — ประกายดาว 4 แฉก (1024×1024)

```
A four-pointed star glint with long sharp vertical and horizontal points and four much shorter diagonal points, a tiny white-hot centre, crisp needle-like tips.
+ Style block
```

### `crescent.png` — เสี้ยวรอยฟัน (1024×512)

```
A crescent-moon shaped slash arc opening downward, thick in the middle and tapering to two needle-sharp tips at the left and right, a white-hot inner edge and a grey outer edge, like the trail of a sword swing.
+ Style block
```

### `crack.png` — รอยแตกบนพื้น (1024×512)

```
Ground cracks seen from straight above, six jagged crack lines splitting outward from one central point with a few short side branches, glowing from inside, thin and sharp, no rubble.
+ Style block
```

## อนุภาคเล็ก

### `mote.png` — ละอองเพชร (512×512)

```
One small diamond-shaped mote of light, a tall narrow rhombus with sharp points, white core, grey rim.
+ Style block
```

### `plus.png` — ละอองฮีล (512×512)

```
One small plus-sign shaped mote of light with slightly rounded arm ends, white core, grey rim, like a healing sparkle.
+ Style block
```

### `orb.png` — ลูกแสงกระสุน (512×512)

```
A small magic bolt orb seen head-on: a crisp bright outer ring, a dim grey inside, and a small white-hot core slightly off-centre toward the upper left. Hard round edge, no soft halo.
+ Style block
```

## (ไม่บังคับ) วงเวทย์ประจำบอส

ใช้ใต้บอสตอนเตรียมท่าใหญ่แทน `sigil_c` วาดมองจากด้านบน วงกลมกลม ขาว/เทาบนดำเหมือนกัน (เกมย้อมเป็นสีประจำบอสเอง)

### `boss_briar_warden.png` — ผู้พิทักษ์พงหนาม

```
A druidic boss magic circle seen from straight above: an outer ring woven from thorned briar vines, rose-bud knots at six points, a ring of leaf-shaped runes inside, a six-petal flower star in the centre.
+ Style block
```

### `boss_thorn_knight.png` — อัศวินหนาม

```
A boss magic circle seen from straight above: a ring of crossed thorn spears pointing outward, a broken inner ring, a sword-shaped star of four long blades in the centre.
+ Style block
```

### `boss_ironhide.png` — ราชาหมูป่าเกราะเหล็ก

```
A boss magic circle seen from straight above: a heavy riveted iron ring, four curved tusk shapes pointing inward, hoof-print runes around the inner ring, a shield boss in the centre.
+ Style block
```

### `boss_grayfang.png` — เขี้ยวเทา

```
A boss magic circle seen from straight above: a ring of fang shapes pointing inward like a wolf's jaw, claw-scratch runes around the inner ring, a howling crescent moon in the centre.
+ Style block
```

### `boss_gargoyle.png` — การ์กอยล์

```
A boss magic circle seen from straight above: a cracked stone ring with gothic arch notches, bat-wing shapes at four points, square stone runes inside, a carved eye in the centre.
+ Style block
```

### `boss_broodmother.png` — แม่รังอิมป์

```
A boss magic circle seen from straight above: a ring of small egg shapes, a web-like pattern of lines linking them, imp horn runes inside, a spiral in the centre.
+ Style block
```

### `boss_lunar_fang.png` — เขี้ยวจันทรา

```
A boss magic circle seen from straight above: a ring of moon phases (new to full) around the edge, fang marks between them, a full moon disc with a single slash across it in the centre.
+ Style block
```

### `boss_umbral_fang.png` — เขี้ยวเงา

```
A boss magic circle seen from straight above: a ring of shadow fangs, an eclipse ring (a dark disc with a bright rim) in the centre, sharp jagged runes between them.
+ Style block
```

### `boss_contract_fiend.png` — ปีศาจสัญญา

```
A boss magic circle seen from straight above: a ring of chain links, a scroll seal with a broken wax mark at the top, contract-script runes around the inner ring, a horned sigil in the centre.
+ Style block
```
