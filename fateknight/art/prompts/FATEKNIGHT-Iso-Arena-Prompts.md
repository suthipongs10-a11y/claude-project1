# FATEKNIGHT — คำสั่งสร้างภาพประกอบลานประลองมุมเฉียง (22 รูป)

ชุดนี้ใช้กับการต่อสู้แบบลานมุมเฉียงทั้งหมด: ลานประลองกลาดิเอเตอร์ (PvP), งานประลองของราชา, ลานทดลอง และภารกิจแบบลาน
ตอนนี้ทุกอย่างในฉากวาดด้วยโค้ด รูปชุดนี้จะมาแทนให้สวยขึ้น ระหว่างรอ เกมใช้แบบโค้ดไปก่อน พอรูปมาเกมสลับเอง

แบ่งเป็น 4 กลุ่ม ส่งทีละกลุ่มก็ได้ รวมเป็น Zip แล้วส่งมาในแชต ตั้งชื่อไฟล์ตามหัวข้อ **ตัวพิมพ์เล็กทั้งหมด**

| กลุ่ม | จำนวน | ขนาดส่ง | พื้นหลัง |
|---|---|---|---|
| A. ฉากสนามเต็มจอ | 6 | 2560×1440 (16:9) | ทึบ เต็มกรอบ |
| B. ของประกอบในสนาม | 6 | ตามหัวข้อ | โปร่งใส (หรือชมพู #FF00FF ล้วน) |
| C. งานประลองของราชา | 6 | ตามหัวข้อ | ตามหัวข้อ |
| D. ไอคอนและปุ่ม | 4 | 1024×1024 | โปร่งใส (หรือชมพู #FF00FF ล้วน) |

---

## กติกาสำคัญของฉากสนาม (กลุ่ม A) — ต้องตรงทุกรูป

เกมวางตัวละครลงบน "ลานรูปเพชร" ตำแหน่งตายตัว กล้องไม่ขยับ รูปพื้นหลังจึงต้องเว้นพื้นตรงนี้ให้ว่างและตรงตำแหน่ง:

- ภาพ 16:9 มองจากมุมสูงเฉียงลงมา (isometric 2:1 แบบเกมวางแผน) **กล้องนิ่ง ไม่มีมุมเอียงซ้ายขวา**
- **จุดกึ่งกลางลานอยู่ที่ 50% ของความกว้าง และ 60% ของความสูง** (ต่ำกว่ากลางภาพเล็กน้อย)
- **พื้นลานต้องเป็นวงรีแบนกว้างอย่างน้อย 88% ของความกว้างภาพ และสูงอย่างน้อย 80% ของความสูงภาพ** รอบจุดกึ่งกลางนั้น ขอบล่างของวงรีเลยขอบล่างของภาพออกไปได้
- **พื้นลานต้องว่างและเรียบ**: ไม่มีตัวละคร ไม่มีเสา ไม่มีสิ่งของ ไม่มีลวดลายใหญ่กลางลาน (ลายพื้นจาง ๆ ได้) เพราะเกมจะวาดเส้นขอบเพชร วงประลอง ตัวละคร และเอฟเฟกต์ทับเอง
- พื้นลานต้อง **สีไม่จัดและค่อนข้างมืดสม่ำเสมอ** ให้ตัวละครพิกเซลกับตัวเลขอ่านง่าย
- ของตกแต่งทั้งหมด (อัฒจันทร์ กำแพง ธง คบเพลิง) อยู่ **รอบนอกวงรี** โดยครึ่งบนของภาพเห็นมากสุด
- **แถบบนสุดของภาพ 18% ต้องมืดและเรียบ** เพราะมีแถบรูปอัศวินกับปุ่มทับ
- ห้ามมีตัวอักษร ตัวเลข ลายน้ำ กรอบ

**Style block A (ต่อท้ายทุก prompt ในกลุ่ม A):**

```
Game battle backdrop, highly detailed painterly pixel-art illustration matching an ornate dark-gothic knight game, classic 2:1 isometric high-angle view looking down at an arena floor, camera perfectly level with no roll. The arena floor is a wide flat ellipse centred at 50% of the width and 60% of the height, at least 88% of the image width and 80% of the image height, completely EMPTY and evenly lit, muted and fairly dark so small bright sprites read clearly on it. All architecture and decoration sit OUTSIDE the ellipse, mostly in the upper half. The top 18% of the image is dark and plain. Crisp hard-edged shapes and flat bands of light, no fog, no soft bloom, no lens flare. No characters on the floor, no text, no letters, no numbers, no watermark, no frame. 16:9, 2560x1440.
```

---

## A. ฉากสนามเต็มจอ (6 รูป)

### `iso_colosseum_night.png` — โคลอสเซียมยามค่ำ (ท้าประลอง PvP ทั่วไป)

```
A grand Roman-style colosseum at night seen from inside: packed sand arena floor, a low stone podium wall around it with carved pilasters and two dark iron gates (one far left, one far right), tiers of stone stands rising behind filled with a crowd of tiny cheering spectators, arcades of round arches at the top, gold banners hanging on the left half and crimson banners on the right half, iron braziers with bright orange flames on the wall top, deep navy starry sky above. Palette: navy stone, warm sand, gold and crimson accents.
+ Style block A
```

### `iso_colosseum_royal.png` — โคลอสเซียมวันงานประลองของราชา (สว่าง หรูกว่า)

```
The same grand colosseum dressed for a royal tournament at golden-hour dusk: fresh pale sand floor, the podium wall draped with long royal purple and gold cloth, a magnificent royal box at the top centre of the stands with a golden canopy, a throne and royal standards, flower petals and ribbons along the wall, every tier full of a festive crowd with tiny flags, rows of golden torches, sky glowing amber to deep violet. Feels like the most important day of the city.
+ Style block A
```

### `iso_colosseum_final.png` — รอบชิงชนะเลิศ (กลางคืน ไฟสปอตสีทอง)

```
The grand colosseum for the championship final at deep night: dark sand floor ringed by a circle of tall golden fire braziers on the podium wall, giant gold laurel wreath emblems carved on the wall, long black and gold banners, the crowd in shadow holding thousands of tiny points of candle light, the royal box at the top centre glowing gold, black sky with a huge pale full moon behind the top arcade. Solemn, epic, tense.
+ Style block A
```

### `iso_trial_hall.png` — โถงฝึกในหอคอย (ลานทดลอง / ภารกิจฝ่าฝูงศัตรู)

```
A vast gothic hall inside a dark tower: floor of large cracked navy-grey stone slabs with a faint worn gold seal, surrounded by tall pointed stone arches and pillars fading into darkness, iron braziers with orange flames at the far corners, torn dark blue banners with a sword-and-laurel crest, chains and broken statues of knights along the walls, cold moonlight from a high rose window at the top centre. Lonely and ominous.
+ Style block A
```

### `iso_escort_road.png` — ลานทางหลวงกลางป่า (ภารกิจคุ้มกันขบวน)

```
A wide clearing on an old forest highway at dusk: packed dirt and worn cobblestone floor with faint wheel ruts, surrounded by huge dark twisted trees, thorny undergrowth, a broken stone milestone and an overturned crate at the far edges, hanging lanterns on a wooden signpost at the top, glowing eyes far back between the trees, cold blue mist only outside the clearing. A place for an ambush.
+ Style block A
```

### `iso_city_square.png` — ลานเมืองหน้าประตูปราสาท (ภารกิจป้องกันเมือง / กิลด์วอร์ในอนาคต)

```
A fortified medieval city square at night in front of a great castle gate: floor of large grey flagstones with a faint circular compass pattern, surrounded by tall half-timbered houses with lit windows, market stalls pushed to the edges, the massive castle gate with a raised portcullis and two guard towers at the top centre, heraldic banners in navy and gold, street lanterns, citizens watching from balconies far back. Proud and defiant.
+ Style block A
```

---

## B. ของประกอบในสนาม (6 รูป, พื้นโปร่งใส)

**Style block B (ต่อท้ายทุก prompt ในกลุ่ม B):**

```
Single game prop, highly detailed painterly pixel-art illustration matching an ornate dark-gothic knight game, seen from a 2:1 isometric high angle (same view as the arena), fully visible and centred with the base touching the bottom edge of the picture, crisp hard edges, readable at small size, transparent background (if transparency is not possible use a flat solid pure magenta #FF00FF background), no floor, no cast shadow, no characters, no text, no watermark.
```

### `iso_prop_brazier.png` — กระถางไฟเหล็ก (512×1024)

```
A tall wrought-iron arena brazier on a stone base, bowl of burning coals with a clear stylised orange flame of three sharp tongues.
+ Style block B
```

### `iso_prop_gate.png` — ประตูเหล็กทางเข้านักสู้ (1024×1024)

```
A heavy arched stone gateway of a colosseum with a raised iron portcullis, dark tunnel behind, lion-head carvings on both sides, two small torches.
+ Style block B
```

### `iso_prop_banner_gold.png` — ธงฝั่งซ้าย สีทอง (512×1024)

```
A tall hanging war banner on a dark iron pole, rich gold cloth with a navy border and a plain navy shield shape in the middle (no emblem, no letters), tattered lower edge, slight wave.
+ Style block B
```

### `iso_prop_banner_crimson.png` — ธงฝั่งขวา สีแดง (512×1024)

```
A tall hanging war banner on a dark iron pole, deep crimson cloth with a black border and a plain black shield shape in the middle (no emblem, no letters), tattered lower edge, slight wave.
+ Style block B
```

### `iso_prop_wagon.png` — เกวียนเสบียง (ของที่ต้องคุ้มกันในภารกิจ) (1024×1024)

```
A sturdy covered supply wagon with iron-bound wheels, canvas cover in dark blue with gold trim, crates and barrels visible at the back, a hanging lantern, no horse.
+ Style block B
```

### `iso_prop_royal_box.png` — ที่ประทับของราชา (วางบนอัฒจันทร์ด้านบน) (1536×1024)

```
A royal viewing box of a colosseum: carved stone balcony with a golden canopy on four pillars, royal purple curtains tied back, an empty ornate throne in the centre, two tall royal standards in purple and gold (no letters), gold laurel wreath on the balcony front.
+ Style block B
```

---

## C. งานประลองของราชา (6 รูป)

### `tourney_banner_champion.png` — ธงแชมป์หน้าหอคอย (768×1536, พื้นโปร่งใส)

เกมจะพิมพ์ชื่อและฉายาผู้ชนะ และวางรูปอัศวินตัวเอกทับลงบนธงเอง **ช่วงกลางธงต้องว่าง**

```
A magnificent tall champion's standard on a golden pole topped with a laurel-wreathed crown finial: long vertical banner of deep royal purple with a wide ornate gold border, gold tassels and a swallow-tail lower edge, a large EMPTY plain dark panel in the middle third of the cloth (space for a portrait and a name), small gold laurel wreath above the empty panel, gentle wave in the cloth. Highly detailed painterly pixel-art illustration, ornate dark-gothic knight game, front view, fully visible, crisp edges, transparent background (if transparency is not possible use a flat solid pure magenta #FF00FF background), no text, no letters, no numbers, no watermark.
```

### `tourney_herald_scroll.png` — แถบประกาศของราชา (2048×512, พื้นโปร่งใส)

เกมพิมพ์ข้อความประกาศทับเอง **ช่วงกลางต้องว่าง**

```
A wide horizontal royal proclamation scroll for a game announcement bar: aged parchment unrolled between two golden rods with crown finials, a red wax royal seal with ribbons at the left end, a small golden herald trumpet with a purple pennant at the right end, the whole middle of the parchment EMPTY and plain for text. Highly detailed painterly pixel-art illustration, ornate dark-gothic knight game, front view, crisp edges, transparent background (if transparency is not possible use a flat solid pure magenta #FF00FF background), no text, no letters, no numbers, no watermark.
```

### `tourney_trophy.png` — ถ้วยรางวัลแชมป์ (1024×1024, พื้นโปร่งใส)

```
A grand golden champion's trophy cup with two handles shaped like winged knights, a sapphire set in the front, a laurel wreath around the base, standing on a dark marble plinth, strong rim light. Highly detailed painterly pixel-art illustration, ornate dark-gothic knight game, single object, centred, fully visible with empty margin, transparent background (if transparency is not possible use a flat solid pure magenta #FF00FF background), no text, no letters, no numbers, no watermark.
```

### `tourney_title_crest.png` — ตราฉายาแชมป์ (แสดงข้างชื่อผู้เล่น) (1024×1024, พื้นโปร่งใส)

```
A small heraldic crest for a tournament champion: a golden crown above two crossed swords inside a laurel wreath, royal purple enamel centre, bold simple shapes readable as a silhouette at 20 pixels, strong rim light. Highly detailed painterly pixel-art illustration, ornate dark-gothic knight game, single object, centred, front view, transparent background (if transparency is not possible use a flat solid pure magenta #FF00FF background), no text, no letters, no numbers, no watermark.
```

### `tourney_bracket_bg.png` — พื้นหลังหน้าสายการแข่งขัน (2560×1440, ทึบ)

เกมวาดสายแข่งและชื่อทับเอง ภาพต้อง **มืดและเรียบ** ตรงกลาง

```
A dark royal war-room wall for a tournament bracket screen: deep navy stone wall with a very faint large gold laurel wreath and crown emblem in the centre at low contrast, ornate gold filigree only in the four corners, a strip of royal purple cloth along the top edge, soft even darkness across the whole middle so overlaid text stays readable. Highly detailed painterly pixel-art illustration, ornate dark-gothic knight game, flat front view, no characters, no text, no letters, no numbers, no watermark, 16:9, 2560x1440.
```

### `tourney_king.png` — ภาพราชาเจ้าของงาน (หน้าลงชื่อและประกาศผล) (1024×1024, พื้นทึบสีเข้ม)

```
Portrait of a stern old warrior king hosting a tournament: silver beard, heavy golden crown with sapphires, royal purple mantle with ermine collar over dark gilded plate armour, one gauntleted hand resting on the pommel of a greatsword, seated on a throne, head-and-shoulders bust, three-quarter view facing right, dramatic gold rim light, dark throne-room background with banners (opaque). Highly detailed painterly pixel-art illustration matching an ornate gothic knight card game, square 1:1, no text, no letters, no numbers, no frame, no watermark.
```

---

## D. ไอคอนและปุ่ม (4 รูป, 1024×1024, พื้นโปร่งใส)

**Style block D (ต่อท้ายทุก prompt ในกลุ่ม D):**

```
Game UI icon, highly detailed painterly pixel-art illustration in an ornate gothic knightly style, single object only, centered, fully visible with empty margin, front view, readable as a silhouette at 20 pixels, strong rim light, transparent background (if transparency is not possible use a flat solid pure magenta #FF00FF background), no floor, no cast shadow, no text, no letters, no numbers, no watermark, 1024x1024
```

### `arena_mode_lane.png` — ปุ่มโหมด "แบบแถว (เดิม)"

```
Two knights facing each other in profile with swords crossed between them, navy and gold.
+ Style block D
```

### `arena_mode_field.png` — ปุ่มโหมด "แบบลาน (ใหม่)"

```
A small oval colosseum seen from above at an angle with a gold laurel wreath around it and two tiny crossed swords in the middle of the sand.
+ Style block D
```

### `arena_mode_tourney.png` — ปุ่ม "งานประลองของราชา"

```
A golden royal crown resting on a purple cushion above a small trophy cup, with two crossed herald trumpets behind.
+ Style block D
```

### `arena_wager.png` — ไอคอนเดิมพัน (เหรียญอารีน่าสองกอง)

```
Two neat stacks of steel-blue and gold arena coins facing each other with a small pair of crossed swords between them.
+ Style block D
```

---

## หมายเหตุ

- ถ้าจะทำก่อนแค่บางรูป แนะนำลำดับ: `iso_colosseum_night` → `iso_colosseum_royal` → `tourney_banner_champion` → `tourney_herald_scroll` → `iso_trial_hall`
- รูปฉากสนาม ถ้าวงรีพื้นลานเล็กหรือเยื้องกว่าที่กำหนด ตัวละครจะไปยืนทับกำแพงหรืออัฒจันทร์ ให้สร้างใหม่จนพื้นลานกว้างและอยู่ตรงตำแหน่ง
- รูปหน้าบอสและรูปออร่าเป็นคนละชุด ดูไฟล์ `FATEKNIGHT-Boss-Portrait-Prompts.md` และ `FATEKNIGHT-Aura-FX-Prompts.md`
- **วางไฟล์กลุ่ม A ที่ไหน:** ใส่ไฟล์ PNG ชื่อตามหัวข้อไว้ที่ `art/iso_src/` (เช่น `art/iso_src/iso_escort_road.png`) แล้วรัน `python3 art/iso_backdrops.py` สคริปต์จะย่อเป็น 1280×720 เขียน `game/public/assets/iso/<ชื่อ>.webp` และรายชื่อใน `iso.json` เกมใช้รูปที่มีในรายชื่อ ที่เหลือยังวาดด้วยโค้ด (ตำแหน่งลานเพชรที่ต้องตรง: `docs/ISO_QUEST_TH.md`)
