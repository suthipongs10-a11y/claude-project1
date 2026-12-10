# FATEKNIGHT — คำสั่งสร้างภาพประกอบเหตุการณ์ในหอคอย (9 รูป)

หน้าต่างเหตุการณ์ (src/ui/eventUi.ts) ตอนนี้ใช้ไอคอน `node_event` เดียวกันทุกเหตุการณ์ ภาพชุดนี้คือ **ภาพประจำหมวด** 1 รูปต่อ 1 หมวด (เหตุการณ์มี 43 แบบ แบ่งเป็น 9 หมวด) วางแทนไอคอนมุมซ้ายบนของหน้าต่าง ให้ผู้เล่นรู้ทันทีว่ากำลังเจอเหตุการณ์แบบไหน ทุกรูปต้องเป็น **กรอบหกเหลี่ยมแบบเดียวกับไอคอนเส้นทาง** (node_battle / node_event) จะได้เป็นชุดเดียวกัน

- พื้นใสเหมือนไอคอนเส้นทาง ถ้าทำไม่ได้ใช้พื้นชมพูบานเย็น #FF00FF
- แนะนำสร้างรูปแรกก่อน แล้วใช้เป็นภาพอ้างอิงให้รูปอื่นกรอบเดียวกัน
- ตั้งชื่อไฟล์ตามหัวข้อ รวมเป็น Zip เดียว (ปลายทาง: public/ui-art/ เป็น .webp)

**Style block (ต่อท้ายทุก prompt):**

```
Game UI icon, highly detailed painterly pixel-art illustration in an ornate gothic knightly style, a scene framed inside an upright hexagonal stone-and-gold frame with small candles and stained-glass accents at the top, exactly like the other tower path icons in the set, dark fantasy mood, centered, fully visible with empty margin, transparent background (if transparency is not possible use a flat solid pure magenta #FF00FF background), no text, no watermark, 1024x1024
```

---

### `event_gamble.png` — เสี่ยงโชค (วงพนันกระดูก, หีบที่หายใจได้, รอยแยกเวลา, สะพานเชือก, ไพ่ชะตา)

```
Inside the frame: three bone dice made of knuckle bones tumbling over a green ghost-fire, one die showing a glowing skull face, warm gold and sickly green light.
+ Style block
```

### `event_trade.png` — แลกเปลี่ยน (หีบต้องสาป, แท่นบูชาเลือด, นายหน้าค้าเลือด, สายแร่, หอสมุด, ห้องกระจก)

```
Inside the frame: an old brass balance scale, one pan holding a vial of red blood and the other a small heap of gold coins, set on a stone altar with dripping candle wax.
+ Style block
```

### `event_blessing.png` — พรและคำสาป (ศาลเจ้า, รูปสลัก, เทวรูปต้องสาป, ธารน้ำค้าง, โบสถ์เงียบ, แม่มด)

```
Inside the frame: a faceless stone warrior statue with sword and shield, half of it bathed in warm holy gold light and the other half cracked and wrapped in thin red curse smoke.
+ Style block
```

### `event_party.png` — ขึ้นกับทีม (ประตูรูน, คลังโจร, วิญญาณหลงทาง, ไข่มังกร, ม้าศึก)

```
Inside the frame: a heavy stone door carved with glowing blue runes, a keyhole shaped like a family crest, five small coloured sigils (sword, shield, bow, sun, rune) floating in front of it.
+ Style block
```

### `event_merchant.png` — พ่อค้าและช่าง (ช่างตีเหล็กวิญญาณ, กล่องปริศนา, ช่างสลักรูน)

```
Inside the frame: a translucent ghostly blacksmith's hammer striking a glowing anvil with no fire under it, sparks of pale blue soul-light, a stack of sealed wooden boxes in the background.
+ Style block
```

### `event_knight.png` — อัศวิน (อัศวินพเนจร, นักดาบท้าดวล)

```
Inside the frame: a lone wandering knight in a weathered cloak sitting by a small campfire, sharpening a sword, the crest on his shield scratched away, night sky behind.
+ Style block
```

### `event_lore.png` — ตำนาน (รากหนาม, สุสานจ่าฝูง, ไข่อิมป์, สัญญาว่างชื่อ, เงาผู้ล่วงลับ)

```
Inside the frame: an ancient carved stone mural of a huge horned boss silhouette looming over tiny knights, lit by a single torch, faint red eyes glowing in the carving.
+ Style block
```

### `event_jackpot.png` — หายาก (ดาวตก, บัลลังก์ชะตา, อีกาทองคำ)

```
Inside the frame: a falling star fragment embedded in cracked stone floor, radiating brilliant gold and violet light with sparkles, a golden crow perched on the frame's edge.
+ Style block
```

### `event_chain.png` — ต่อเนื่อง (อัศวินบาดเจ็บ, แผนที่ขาดครึ่ง, ค่ายนักล่าจ้าว และภาคต่อ)

```
Inside the frame: a torn parchment map with a dotted path leading upward to a red X, a broken chain link and a knight's signet ring lying on it, candlelight.
+ Style block
```
