# FATEKNIGHT — คำสั่งสร้างรูประบบภารกิจ (32 รูป)

รูปสำหรับแท็บ "ภารกิจ": ตราประทับ 3 ระดับ (ส่วนตัว / เมือง / จักรวรรดิ), ป้ายแรงก์ D–SS (6), เครื่องหมายยศนักรับจ้าง (8) และไอคอนประเภทภารกิจ (9) + ม้วนใบภารกิจ 6 รูป

ตอนนี้เกมใช้ตัวอักษร/สัญลักษณ์แทนอยู่ (ป้ายแรงก์เป็นกรอบสี, ยศเป็นสัญลักษณ์ยูนิโค้ด, ไอคอนประเภทยืมรูปโหนดหอคอย) ได้รูปแล้วแค่วางไฟล์ตามชื่อ แล้วเปลี่ยนใน `src/ui/questUi.ts`

- พื้นใสเหมือนชุดไอคอนอุปกรณ์ ถ้าทำไม่ได้ใช้พื้นชมพูบานเย็น #FF00FF
- แต่ละชุดต้อง **ทรงเดียวกัน** ต่างกันแค่สีและสัญลักษณ์ แนะนำสร้างรูปแรกของชุดก่อน แล้วใช้เป็นภาพอ้างอิง
- รูปจะแสดงเล็กมาก (22–40 px บน iPhone) ต้องอ่านออกจากรูปทรงและสี ไม่ใช่รายละเอียด
- ตั้งชื่อไฟล์ตามหัวข้อ รวมเป็น Zip เดียว

**Style block (ต่อท้ายทุก prompt):**

```
Game UI icon, highly detailed painterly pixel-art illustration in an ornate gothic knightly style with gold filigree, single object only, centered, fully visible with empty margin, bold readable silhouette that still reads at 32 pixels, transparent background (if transparency is not possible use a flat solid pure magenta #FF00FF background), no floor, no cast shadow, no text, no letters, no watermark, 1024x1024
```

> ป้ายแรงก์ต้องมีตัวอักษร D / C / B / A / S / SS — ให้สร้างรูป **ไม่มีตัวอักษร** แล้วเกมจะวางตัวอักษรทับเอง (ฟอนต์เกม) ตัวอักษรจาก AI มักเพี้ยน

---

## 1. ตราประทับระดับภารกิจ (3)

### `quest_seal_personal.png` — ตราภารกิจส่วนตัว

```
A small round wax seal in warm bronze-brown wax pressed with an emblem of a single sword crossed with a quill, a short strip of plain parchment ribbon under it, modest and homely. Same seal shape as the other quest seals in the set; only the wax colour, the emblem and the richness differ.
+ Style block
```

### `quest_seal_city.png` — ตราภารกิจเมือง (กระดานเมือง)

```
A round wax seal in deep crimson wax pressed with an emblem of a city gate between two towers, two red silk ribbons hanging below, a thin iron ring around the seal. Same seal shape as the other quest seals in the set; only the wax colour, the emblem and the richness differ.
+ Style block
```

### `quest_seal_empire.png` — ตราภารกิจจักรวรรดิ

```
A large round wax seal in royal purple wax with flecks of gold pressed with an emblem of a crowned double-headed eagle, set in a gold filigree ring with small rubies, long purple and gold ribbons hanging below, a faint golden glow. Same seal shape as the other quest seals in the set; only the wax colour, the emblem and the richness differ; this one is the most precious.
+ Style block
```

## 2. ป้ายแรงก์ D–SS (6) — ไม่มีตัวอักษร

ทรงเดียวกันทั้งชุด: โล่หกเหลี่ยมเล็กขอบโลหะ ตรงกลางว่างไว้ให้เกมวางตัวอักษร ยิ่งแรงก์สูงขอบยิ่งหรูและเรืองแสง

### `rank_D.png`

```
A small hexagonal badge plate with a plain empty dark centre, rim of dull grey iron with rivets, worn and simple. Same badge shape as the other rank badges in the set; only the rim metal, colour and ornament differ.
+ Style block
```

### `rank_C.png`

```
A small hexagonal badge plate with a plain empty dark centre, rim of polished steel with a thin emerald green enamel inlay line. Same badge shape as the other rank badges in the set; only the rim metal, colour and ornament differ.
+ Style block
```

### `rank_B.png`

```
A small hexagonal badge plate with a plain empty dark centre, rim of silver with sapphire blue enamel and two small engraved laurel leaves. Same badge shape as the other rank badges in the set; only the rim metal, colour and ornament differ.
+ Style block
```

### `rank_A.png`

```
A small hexagonal badge plate with a plain empty dark centre, rim of silver-gold with violet amethyst enamel, laurel engraving and a small gem at the top point, faint violet glow. Same badge shape as the other rank badges in the set; only the rim metal, colour and ornament differ.
+ Style block
```

### `rank_S.png`

```
A small hexagonal badge plate with a plain empty dark centre, rim of bright gold with amber orange enamel, small flame-like gold flourishes at the corners and a topaz at the top point, warm orange glow. Same badge shape as the other rank badges in the set; only the rim metal, colour and ornament differ.
+ Style block
```

### `rank_SS.png`

```
A small hexagonal badge plate with a plain empty dark centre, rim of blackened gold with blood red enamel, two small dark wings spreading from the sides, a tiny crown above and a glowing ruby, crimson aura and drifting embers. Same badge shape as the other rank badges in the set; only the rim metal, colour and ornament differ; this one is the most menacing.
+ Style block
```

## 3. เครื่องหมายยศนักรับจ้าง (8)

ทรงเดียวกันทั้งชุด: เข็มกลัดโลหะทรงโล่ห้าเหลี่ยม (ตามกรอบในเกม) มีสัญลักษณ์ตรงกลาง ยศสูงวัสดุยิ่งหรู สีตามยศในเกม

### `merc_0.png` — เด็กฝึกหัด (เทา)

```
A pentagonal shield-shaped mercenary insignia pin made of rough grey iron, centre emblem of a small wooden practice sword, a frayed cloth tag. Same insignia shape as the other mercenary insignia in the set; only the material, colour and centre emblem differ.
+ Style block
```

### `merc_1.png` — ดาบเร่ (เขียว)

```
A pentagonal shield-shaped mercenary insignia pin of worn bronze with green enamel, centre emblem of a single short sword over a road milestone. Same insignia shape as the other mercenary insignia in the set; only the material, colour and centre emblem differ.
+ Style block
```

### `merc_2.png` — นักล่าค่าหัว (ฟ้า)

```
A pentagonal shield-shaped mercenary insignia pin of steel with blue enamel, centre emblem of a nailed wanted-poster parchment pierced by a dagger. Same insignia shape as the other mercenary insignia in the set; only the material, colour and centre emblem differ.
+ Style block
```

### `merc_3.png` — ทหารรับจ้างเหล็กกล้า (ม่วง)

```
A pentagonal shield-shaped mercenary insignia pin of dark polished steel with violet enamel, centre emblem of a riveted kite shield with a coin stamped on it. Same insignia shape as the other mercenary insignia in the set; only the material, colour and centre emblem differ.
+ Style block
```

### `merc_4.png` — อัศวินพเนจร (ส้มทอง)

```
A pentagonal shield-shaped mercenary insignia pin of silver and gold with amber enamel, centre emblem of a knight's horse head (chess knight) with a torn banner without a crest. Same insignia shape as the other mercenary insignia in the set; only the material, colour and centre emblem differ.
+ Style block
```

### `merc_5.png` — ขุนพลรับจ้าง (ส้มแดง)

```
A pentagonal shield-shaped mercenary insignia pin of gold with coral red enamel and laurel border, centre emblem of a fortress tower with two crossed spears behind it. Same insignia shape as the other mercenary insignia in the set; only the material, colour and centre emblem differ.
+ Style block
```

### `merc_6.png` — เงาพยัคฆ์ (ชมพูแดง)

```
A pentagonal shield-shaped mercenary insignia pin of blackened gold with crimson-pink enamel, centre emblem of a snarling tiger head half in shadow with glowing eyes, wisps of dark smoke. Same insignia shape as the other mercenary insignia in the set; only the material, colour and centre emblem differ.
+ Style block
```

### `merc_7.png` — ตำนานดาบรับจ้าง (ทองขาว)

```
A pentagonal shield-shaped mercenary insignia pin of radiant white gold with pale gold enamel, small gems along the rim and a tiny crown above, centre emblem of a sword driven through a crown, bright holy glow. Same insignia shape as the other mercenary insignia in the set; only the material, colour and centre emblem differ; this one is legendary.
+ Style block
```

## 4. ไอคอนประเภทภารกิจ (9)

ทรงเดียวกันทั้งชุด: แผ่นป้ายกลมเล็กทองเหลือง พื้นน้ำเงินเข้ม สัญลักษณ์ตรงกลาง

| ไฟล์ | ประเภท | สัญลักษณ์ |
|---|---|---|
| `qtype_hunt.png` | กำจัด | three claw slashes over a crossed sword and axe |
| `qtype_boss.png` | ล่าบอส | a horned monster skull with a crown |
| `qtype_escort.png` | คุ้มกัน | a shield protecting a small robed figure |
| `qtype_hold.png` | ยืนหยัด | a planted banner on a wall with an hourglass |
| `qtype_restrict.png` | เงื่อนไขทีม | a balance scale over a padlock |
| `qtype_twin.png` | แฝดอสูร | two wolf heads, one sun-gold one moon-silver, joined by a chain |
| `qtype_duel.png` | ดวลเดี่ยว | two swords clashing point to point with a spark |
| `qtype_ritual.png` | หยุดพิธีกรรม | a glowing ritual circle with candles and a dagger through it |
| `qtype_cart.png` | ปกป้องเกวียน | a covered wagon wheel with an arrow stuck in it |

Prompt (เปลี่ยน `<SYMBOL>` ตามตาราง):

```
A small round brass medallion with a deep navy enamel field and a raised gold emblem of <SYMBOL>. Same medallion shape as the other mission-type icons in the set; only the emblem differs.
+ Style block
```

## 5. ม้วนใบภารกิจ (6)

### `writ_city.png` / `writ_city_open.png` — ใบภารกิจเมือง ปิด / เปิด

```
A rolled parchment scroll tied with a crimson ribbon and sealed with a crimson wax city-gate seal. (open version: the same parchment unrolled flat, blank faint text lines, broken crimson seal at the bottom)
+ Style block
```

### `writ_empire.png` / `writ_empire_open.png` — ราชโองการจักรวรรดิ ปิด / เปิด

```
A rolled vellum scroll with gold end-caps, tied with purple and gold cord, sealed with a purple wax seal of a crowned double-headed eagle, faint golden glow. (open version: the same vellum unrolled flat with gold-leaf border, blank faint text lines, broken purple seal at the bottom)
+ Style block
```

### `writ_found.png` — ใบภารกิจที่พบในหอคอย

```
A torn and blood-spattered parchment scroll half burnt at one edge, tied with frayed twine, a cracked wax seal, as if taken from a fallen courier.
+ Style block
```

### `chest_weekly.png` — หีบรางวัลประจำสัปดาห์

```
A small iron-bound wooden chest with a domed lid, a bronze wax seal hanging from the lock, a few gold coins and a blue ore chunk peeking out.
+ Style block
```
