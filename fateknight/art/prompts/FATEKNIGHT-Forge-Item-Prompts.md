# FATEKNIGHT — คำสั่งสร้างรูปช่างตีเหล็กและอุปกรณ์ที่ยังไม่มีรูปของตัวเอง

รวม **22 รูป**: ช่างตีเหล็กกับฉากตีเหล็ก 6 รูป และไอคอนอุปกรณ์ 16 รูป

## กติกา

- พื้นใส (PNG โปร่ง) เหมือนชุดเทพอัศวิน ถ้าทำไม่ได้ใช้พื้นชมพูบานเย็น #FF00FF
- ยกเว้น 2 รูปเอฟเฟ็ค (`fx_forge_strike`, `fx_forge_plus`) ใช้ **พื้นดำสนิท** เหมือนชุดเอฟเฟ็คสกิล
- ช่างตีเหล็ก 3 ท่าต้องเป็นคนเดียวกัน: สร้างท่ายืนพักก่อน แล้วใช้เป็นภาพอ้างอิงตอนสร้างอีกสองท่า
- ไอคอนอุปกรณ์ให้สไตล์เดียวกับไอคอนเดิมในเกม (ดูภาพ `current_item_icons.png` ใน zip) ของชิ้นเดียว เห็นเต็ม ไม่มีตัวหนังสือ
- ตั้งชื่อไฟล์ตามหัวข้อ รวมเป็น Zip เดียว ส่งมาในแชตได้เลย

**Style block (ต่อท้ายทุก prompt):**

```
Game UI asset, highly detailed painterly pixel-art illustration in an ornate gothic knightly style: dark navy steel, polished gold filigree, blue stained-glass inlays, small red heraldic banners with a white cross, warm rim light, crisp dark outline. Single subject only, fully visible and not cropped, centered with empty margin, transparent background (if transparency is not possible use a flat solid pure magenta #FF00FF background), no floor, no cast shadow, no scenery, no text, no watermark
```

---

## ช่างตีเหล็กและฉากตีเหล็ก

### `forge_smith_idle.png` — ช่างตีเหล็ก ยืนพัก (ภาพหลัก) (1024x1536)

```
The master blacksmith of the Knight City: a huge, broad-shouldered, powerfully built middle-aged man with a braided grey-black beard and a stern but kind face, wearing a heavy leather forge apron over ornate navy-and-gold knightly half-armour, one armoured pauldron, thick forge gloves, soot-marked muscular arms, tools on his belt. He stands facing the viewer in a confident wide stance, resting a massive ornate two-handed forging hammer (gold filigree head with a blue stained-glass core) on his shoulder. Full body from head to boots, heroic and imposing.
+ Style block
```

### `forge_smith_raise.png` — ช่างตีเหล็ก ยกค้อน (ก่อนตี) (1024x1536)

```
The same master blacksmith, same face, beard, apron, armour and hammer as the reference image, body turned slightly toward the lower right, both hands gripping the massive forging hammer raised high above his head at the top of a swing, muscles tensed, eyes fixed on a point at the lower right. Full body.
+ Style block
```

### `forge_smith_strike.png` — ช่างตีเหล็ก ตีลง (จังหวะกระแทก) (1024x1536)

```
The same master blacksmith, same face, beard, apron, armour and hammer as the reference image, at the moment of impact: bent forward, the massive forging hammer swung all the way down to the lower right at waist height, hammer head horizontal as if striking an anvil that is not shown, apron and beard swept by the motion. Full body. Do not draw the anvil or sparks.
+ Style block
```

### `forge_anvil_stage.png` — ทั่งสำหรับวางของ (มองเฉียงจากด้านหน้า) (1024x1024)

```
A grand ceremonial knightly anvil seen from the front at a slight downward angle so its wide flat top face is clearly visible and empty, ready for an item to be laid on it; dark steel body with gold filigree, blue stained-glass panels and two small red cross banners, standing on a banded oak stump. Symmetrical, the flat top surface centred in the upper third of the image.
+ Style block
```

### `fx_forge_strike.png` — ประกายไฟตอนค้อนกระแทก (พื้นดำ) (1024x1024)

```
A hammer-impact burst: a white-hot flash at the centre with a ring shockwave and a spray of orange-gold sparks and glowing metal flecks flying outward and upward. Pure solid black background #000000 instead of transparent, glowing additive light effect, no objects.
+ Style block
```

### `fx_forge_plus.png` — แสงเลื่อนขั้นสำเร็จ (พื้นดำ) (1024x1024)

```
A rising pillar of golden light with an ornate upward chevron crest, a halo ring and drifting gold motes, celebratory and holy. Pure solid black background #000000 instead of transparent, glowing additive light effect, no objects, no text or numbers.
+ Style block
```

---

## ไอคอนอุปกรณ์ที่ยังไม่มีรูปของตัวเอง (1024x1024)

### `item_sword_squire.png` — ดาบอัศวินฝึกหัด

```
A plain but well-made squire's arming sword with a simple gold crossguard, navy leather grip and a small blue gem pommel, blade pointing to the upper right. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_sword_thorn.png` — ดาบใบหนาม

```
A longsword whose dark blade edge is lined with thorn-like barbs and wrapped by a thin thorny vine, green-gold guard shaped like briars, blade pointing to the upper right. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_greatsword_cracked.png` — ดาบสองมือรอยร้าว

```
A massive two-handed greatsword with glowing blue cracks running through its ancient blade, heavy gold guard, long wrapped grip, blade pointing to the upper right. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_bow_hunter.png` — ธนูนักล่าป่า

```
A forest hunter's recurve bow of dark wood bound with leather, green cord and feather charms, a single arrow nocked. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_mace_pilgrim.png` — กระบองผู้แสวงบุญ

```
A pilgrim's flanged mace with a round studded iron head, a prayer ribbon and small holy medallion tied below the head, wooden haft. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_staff_oak.png` — คทาแก่นโอ๊ก

```
A druidic staff of twisted oak heartwood, the top curling around a glowing green-gold seed crystal, a few living leaves sprouting. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_lance_dragonscale.png` — หอกเกล็ดมังกร

```
A long knightly spear with a leaf-shaped blade, the upper shaft sheathed in overlapping crimson dragon scales, a small red pennant, pointing to the upper right. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_halberd_steel.png` — ง้าวเหล็กกล้า

```
A steel polearm with a broad curved glaive blade and a back spike on a long dark shaft with gold bands and a blue tassel, pointing to the upper right. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_axe_hellfire.png` — ขวานศึกนรกเพลิง

```
A heavy double-bladed battle axe of blackened steel with glowing molten-orange veins and ember-lit edges, horned gold fittings, head at the upper right. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_hammer_ancient.png` — ค้อนหินโบราณ

```
A huge two-handed war hammer whose head is a block of ancient carved stone bound in gold bands with faintly glowing blue runes, thick leather-wrapped haft, head at the upper right. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_shield_oak.png` — โล่ไม้โอ๊ก

```
A round oak plank shield with iron rim and a central iron boss, painted with a simple white cross on navy, front view. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_cap_leather.png` — หมวกหนัง

```
A sturdy brown leather cap-helm with stitched panels, small brass studs, cheek flaps and a thin gold brow band, three-quarter front view. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_armor_leather.png` — เกราะหนังเสริม

```
A reinforced leather cuirass with layered shoulder flaps, brass rivets, steel chest plates and a navy sash, front view. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_boots_travel.png` — รองเท้าเดินป่า

```
A pair of worn brown leather travelling boots with folded cuffs, laces and small brass buckles, side by side. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_ring_thorn.png` — แหวนหนาม

```
A ring of dark iron shaped like a twisted crown of thorns holding a small blood-red gem. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_ring_shadow.png` — แหวนหินเงา

```
A sleek silver ring set with a polished black shadow-stone that has a faint violet inner glow, wisps of shadow curling from it. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```
