# FATEKNIGHT — คำสั่งสร้างรูปชุดระบบใหม่ (10 รูป: สรุปผลหลังจบชั้น 4 + คู่มือ 2 + แชท 1 + อันดับ 3)

รูปชุดนี้ใช้กับ 4 ระบบที่กำลังสร้าง:

1. **แถบเตือนพลังก่อนส่งทีม** — ไม่ต้องใช้รูป (วาดด้วยโค้ด สีเขียว เหลือง ส้ม แดง)
2. **การ์ดสรุปผลหลังจบชั้น** — เหรียญตัวเด่น (MVP) ริบบิ้นผ่านครั้งแรก ป้ายชนะ ป้ายแพ้
3. **คู่มือแบบพาไปที่ปุ่มจริง** — ภาพครึ่งตัวของผู้แนะนำ และไอคอนปุ่มคู่มือ
4. **แชทรวมและหน้าอันดับ** — ไอคอนแชท แท่นอันดับ 3 ขั้น ถ้วยรางวัลอันดับ 1–3 (ในเกมจะเอาอัศวินตัวเก่งของผู้เล่น 3 อันดับแรกไปยืนบนแท่น)

ระหว่างรอรูป เกมใช้รูปชั่วคราวจากของเดิม พอรูปจริงมาถึงเกมสลับใช้เอง

- พื้นใสเหมือนชุดไอคอนอื่น ถ้าทำไม่ได้ใช้พื้นชมพูบานเย็น #FF00FF
- ห้ามมีตัวอักษร ตัวเลข หรือลายน้ำในรูป (เกมเขียนข้อความเอง)
- ตั้งชื่อไฟล์ตามหัวข้อ แล้วรวมเป็น Zip เดียวส่งมาได้เลย

**Style block (ต่อท้ายทุก prompt):**

```
Game UI art, highly detailed painterly pixel-art illustration in an ornate gothic knightly style, dark navy and gold palette with crimson accents, single subject only, centered, fully visible with empty margin, strong rim light, transparent background (if transparency is not possible use a flat solid pure magenta #FF00FF background), no floor, no cast shadow, no text, no letters, no numbers, no watermark, 1024x1024
```

---

## การ์ดสรุปผลหลังจบชั้น

### `result_mvp.png` — เหรียญตัวเด่นของชั้น (แสดง 24–48 px ข้างชื่ออัศวิน)

```
A knightly medal of honour seen straight from the front: a radiant gold eight-pointed star medallion with a small sapphire in the centre, hanging from a short crimson ribbon with gold edges, laurel leaves around the star. Bright, heroic, clearly readable as "the best one" at 24 pixels.
+ Style block
```

### `result_first_clear.png` — ริบบิ้นผ่านครั้งแรก (แสดง 32–64 px ที่มุมการ์ด)

```
A rosette award ribbon seen from the front: a round pleated crimson rosette with a gold tower emblem embossed in the middle, two short swallow-tailed ribbon ends hanging below, tiny gold sparkles. Festive but noble, readable at 32 pixels.
+ Style block
```

### `result_banner_victory.png` — ป้ายชนะ (ภาพกว้าง แสดงเต็มหัวการ์ด)

```
A wide horizontal victory banner: a long crimson heraldic scroll banner with gold trim and swallow-tailed ends, a gold laurel wreath and two crossed longswords behind its centre, small gold stars rising above. The middle of the banner is a plain empty band (the game writes the word there). Triumphant warm golden light. Wide composition, 1536x512.
+ Style block (replace 1024x1024 with 1536x512)
```

### `result_banner_defeat.png` — ป้ายแพ้ (ภาพกว้าง ขนาดและทรงเดียวกับป้ายชนะ)

```
A wide horizontal defeat banner with the same shape and size as the victory banner: a torn, faded grey-blue heraldic scroll banner with tarnished silver trim and frayed swallow-tailed ends, a broken longsword and a cracked shield behind its centre, a few falling ash flakes. The middle of the banner is a plain empty band. Cold dim moonlight, sombre but dignified. Wide composition, 1536x512.
+ Style block (replace 1024x1024 with 1536x512)
```

---

## คู่มือ

### `guide_npc.png` — ผู้แนะนำ (ภาพครึ่งตัว แสดง 96–200 px ข้างกล่องคำแนะนำ)

```
Bust portrait, chest up, of an old veteran knight-chronicler who guides new knights: kind weathered face, short grey beard, one eye with a faint scar, wearing a dark navy hooded mantle over worn steel pauldrons with gold trim, holding a thick leather-bound tome against his chest and a quill in the other hand, a small lantern glow lighting his face from below. Looking at the viewer with a calm encouraging half-smile, body turned three-quarters to the right. Portrait framing with the subject filling most of the frame.
+ Style block
```

### `icon_guide.png` — ไอคอนปุ่มคู่มือ (แสดง 20–40 px)

```
An open leather-bound guide book with gold corners seen from slightly above, a glowing gold compass-star rising from its pages. Simple strong silhouette, readable at 20 pixels.
+ Style block
```

---

## แชทรวมและหน้าอันดับ

### `icon_chat.png` — ไอคอนแชท (แสดง 20–40 px)

```
A rolled parchment message scroll tied with a crimson ribbon and gold wax seal, with a small brass herald's horn crossing behind it. Simple strong silhouette, readable at 20 pixels, clearly different from a quest notice.
+ Style block
```

### `board_podium.png` — แท่นอันดับ 3 ขั้น (ภาพกว้าง อัศวินของผู้เล่นจะยืนบนแต่ละขั้น)

```
A wide three-step champions' podium seen straight from the front at eye level: carved dark stone blocks with gold inlay and crimson cloth drapes, the centre step is the tallest, the left step is medium height, the right step is the lowest. The top surface of each step is flat, empty and clearly visible (characters will stand there). A plain blank gold plaque on the front of each step (no numbers). Two tall banner poles with crimson banners at the far left and right, soft golden spotlight from above. Wide composition, 1536x768, the three top surfaces at about 38%, 50% and 62% of the image height (centre highest).
+ Style block (replace 1024x1024 with 1536x768)
```

### `board_trophy_1.png` — ถ้วยอันดับ 1 (แสดง 20–48 px ข้างชื่อ)

```
A grand champion's trophy seen from the front: a tall ornate gold chalice-shaped cup with two wing-shaped handles, a small crown on the lid, a sapphire set in the front, standing on a short dark stone base. Radiant gold rim light, the most precious of a set of three.
+ Style block
```

### `board_trophy_2.png` และ `board_trophy_3.png` — ถ้วยอันดับ 2 และ 3 (ชุดเดียวกับอันดับ 1)

```
[Use board_trophy_1.png as the reference image] The same trophy shape, angle and size in the frame, but made of polished silver with cool blue-white highlights, no crown on the lid, a plain silver stud instead of the sapphire. Clearly second place.
+ Style block
```

```
[Use board_trophy_1.png as the reference image] The same trophy shape, angle and size in the frame, but made of warm bronze with darker brown recesses, no crown on the lid, no gem, simpler handles. Clearly third place.
+ Style block
```
