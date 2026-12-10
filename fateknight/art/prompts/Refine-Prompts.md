# FATEKNIGHT — คำสั่งสร้างรูปวัสดุตีบวก (4 รูป: แร่ 3 + ยันต์ 1)

ระบบตีบวกแบบ Ragnarok: +1 ถึง +5 สำเร็จแน่นอนและใช้แร่เหล็กกล้าเดิม (`res_ore` มีรูปแล้ว), +6 ถึง +8 ใช้ **แร่โอริเดียน**, +9 ถึง +10 ใช้ **แร่ดาวตก** และมี **ยันต์ช่างตีเหล็ก** ไว้กันไอเทมลดขั้นเมื่อตีไม่ติด ทั้งหมดเป็นไอคอนทรัพยากรเล็ก ๆ (แสดงที่ 16–22 px บนแถบบนสุดและบนทั่ง) และในอนาคตจะซื้อขายในตลาดผู้เล่นได้ จึงต้อง **อ่านออกจากรูปทรงและสีตั้งแต่ขนาดเล็กมาก**

ตอนนี้เกมใช้รูปชั่วคราว: แร่เหล็กกล้าย้อมสีฟ้า (โอริเดียน), ย้อมสีม่วง (ดาวตก) และ Recall Seal ย้อมสีทอง (ยันต์) — พอรูปจริงมาถึง เกมจะสลับใช้เองโดยอัตโนมัติ

- พื้นใสเหมือนชุดไอคอนอุปกรณ์ ถ้าทำไม่ได้ใช้พื้นชมพูบานเย็น #FF00FF
- แร่ 3 ก้อนต้องเป็น **ชุดเดียวกัน** (ก้อนแร่ดิบมีผลึกงอกออกมา มุมมองเดียวกัน ขนาดในกรอบเท่ากัน) ต่างกันที่วัสดุ สี และความหรูหรา: เหล็กกล้า (ธรรมดา) < โอริเดียน (หายาก) < ดาวตก (หายากมาก) — แนะนำสร้างแร่โอริเดียนก่อน แล้วใช้เป็นภาพอ้างอิงให้แร่ดาวตก และเทียบกับ `res_ore` ของเดิม
- ต้องไม่เหมือนหินตระกูล (คริสตัลหยดน้ำในกรอบทอง) และหินระดับ (อัญมณีเจียระไนทรงกลมในกรอบเงิน): แร่เป็น **ก้อนหินดิบไม่มีกรอบ**
- ยันต์ต้องไม่เหมือน Recall Seal (ตราประทับกลม) — ยันต์เป็น **แผ่นกระดาษ/หนังยาวแนวตั้ง** มีตราค้อนและทั่ง
- ตั้งชื่อไฟล์ตามหัวข้อ วางใน `art/stone_src/` แล้วรัน `python3 art/item_pack.py` (ย่อเป็น 128×128 webp และเปิดใช้เองตอน build) หรือรวมเป็น Zip เดียวส่งมา

**Style block (ต่อท้ายทุก prompt):**

```
Game UI resource icon, highly detailed painterly pixel-art illustration in an ornate gothic knightly style, single object only, centered, fully visible with empty margin, readable as a silhouette at 20 pixels, strong rim light, transparent background (if transparency is not possible use a flat solid pure magenta #FF00FF background), no floor, no cast shadow, no text, no numbers, no watermark, 1024x1024
```

---

### `res_ore_oridian.png` — แร่โอริเดียน (หายาก • ตีบวก +6 ถึง +8 • สีฟ้าน้ำแข็ง #4FD6FF)

```
A fist-sized chunk of raw dark slate rock seen at a three-quarter angle from slightly above, split open to show a cluster of five or six sharp hexagonal crystals growing out of it in icy azure blue (#4FD6FF), the crystals glowing softly from inside with thin white veins of light, a few tiny blue sparks floating just above the tips, a faint cold blue rim light around the rock. Same rock shape, angle and size in the frame as the other refine ores in the set; only the crystal material and colour differ.
+ Style block
```

### `res_ore_meteor.png` — แร่ดาวตก (หายากมาก • ตีบวก +9 ถึง +10 • สีม่วงดาราจักร #C07CFF กับประกายทอง)

```
A fist-sized chunk of black meteorite iron seen at a three-quarter angle from slightly above, its surface pitted and scorched with molten orange seams, split open to show a cluster of five or six crystals of deep galaxy violet (#C07CFF) with tiny golden star specks suspended inside them like a night sky, a thin trail of cooling embers and two small four-point gold sparkles above the crystals, a faint violet and gold rim light. Same rock shape, angle and size in the frame as the other refine ores in the set; only the crystal material and colour differ, and it should look clearly rarer and more precious than the blue oridian ore.
+ Style block
```

### `res_ore_steel.png` — แร่เหล็กกล้า (ธรรมดา • ตีบวก +1 ถึง +5 • สีเหล็กเทาอมฟ้า #A7AFC2) *(ไม่บังคับ — ใช้แทน `res_ore` เดิมถ้าอยากให้ทั้งชุดเข้ากัน)*

```
A fist-sized chunk of raw grey stone seen at a three-quarter angle from slightly above, split open to show a cluster of five or six blunt metallic crystals of polished blue-grey steel (#A7AFC2) with bright silver highlights on their edges, no glow, a faint cool rim light. Same rock shape, angle and size in the frame as the other refine ores in the set; it is the plain, common one of the three.
+ Style block
```

> ถ้าส่ง `res_ore_steel.png` มา ให้แจ้งด้วย: ไฟล์นี้จะไม่ถูกใช้แทน `res_ore` อัตโนมัติ (ต้องเปลี่ยนชื่อไฟล์เป็น `res_ore.png` ก่อนรัน item_pack.py)

### `res_smith_charm.png` — ยันต์ช่างตีเหล็ก (หายาก • กันไอเทมลดขั้นเมื่อตีไม่ติด • ทอง #FFCF4A บนกระดาษสีงาช้าง)

```
A tall narrow paper talisman charm hanging vertically, aged ivory parchment with torn soft edges, a crimson silk cord and a small brass ring at the top, the centre painted with a bold golden (#FFCF4A) emblem of a blacksmith hammer crossed over an anvil inside a protective circle of runes, small red wax seal pressed at the bottom, the emblem glowing faintly as if blessed, a thin warm gold rim light around the whole charm. Ornate gothic knightly style, not an oriental script: runes are abstract shapes, no readable letters.
+ Style block
```
