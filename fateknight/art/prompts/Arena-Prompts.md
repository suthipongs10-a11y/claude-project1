# FATEKNIGHT — คำสั่งสร้างรูปอารีน่า (11 รูป: ตราลีก 7 + เหรียญ 1 + ตั๋ว 1 + ฉากสนาม 1 + ไอคอนแท็บ 1)

อารีน่าคือสนามประลองแบบ async: ผู้เล่นตั้ง **ทีมป้องกัน** ไว้ให้คนอื่นมาท้า และใช้ **ตั๋วอารีน่า** ไปท้าทีมป้องกันของคนอื่น ไต่ 7 ลีก (ทองแดง → เงิน → ทอง → แพลทินัม → เพชร → ตำนาน → เทพอัศวิน) ทุก 28 วันจบฤดูกาลรับรางวัลตามลีกสูงสุด ชนะได้ **เหรียญอารีน่า** ไว้แลกของในร้านค้าอารีน่า (รายละเอียดระบบ: `docs/ARENA_DESIGN_TH.md`)

ตอนนี้เกมใช้รูปชั่วคราวทั้งหมด: ตราลีกเป็นโล่ CSS สีตามลีกมีเลขลีก, เหรียญอารีน่าเป็นถุงทองย้อมสีฟ้า, ตั๋วเป็น Recall Seal ย้อมสีชมพู, ฉากต่อสู้ใช้ห้องโถง (`battle_hall`) และไอคอนแท็บใช้ไอคอนด่านศัตรูชั้นยอด (`node_elite`) — พอรูปจริงมาถึง ตราลีก เหรียญ ตั๋ว และไอคอนแท็บ **เกมสลับใช้เองโดยอัตโนมัติ** (ฉากสนามต้องต่อสายอีก 3 บรรทัด ดูหัวข้อฉากด้านล่าง)

- พื้นใสเหมือนชุดไอคอนอื่น ถ้าทำไม่ได้ใช้พื้นชมพูบานเย็น #FF00FF (ยกเว้นฉากสนามซึ่งเป็นภาพเต็มกรอบ)
- **ตราลีก 7 ใบต้องเป็นชุดเดียวกัน**: ทรงโล่เดียวกัน มุมมองตรงหน้า ขนาดในกรอบเท่ากัน มีช่องว่างรอบเท่ากัน ต่างกันที่วัสดุ สี และความหรูหราที่เพิ่มขึ้นทีละขั้น — แนะนำสร้าง **ทอง** ก่อนแล้วใช้เป็นภาพอ้างอิงให้ใบอื่น ไม่มีตัวอักษรหรือตัวเลขบนตรา (เกมเขียนชื่อลีกข้าง ๆ เอง)
- ตราลีกแสดงที่ 20–64 px (แถวอันดับ, การ์ดคู่ประลอง, หน้าสนามประลอง) จึงต้องอ่านลีกออกจากสีและรูปทรงตั้งแต่ 20 px
- เหรียญและตั๋วเป็นไอคอนทรัพยากรเล็ก (16–24 px บนแถบบนสุด) ต้องไม่เหมือนถุงทอง (Gold), Recall Seal (ตราประทับกลม), หินตระกูล (คริสตัลหยดน้ำในกรอบทอง) หรือหินระดับ (อัญมณีกลมในกรอบเงิน)
- ตั้งชื่อไฟล์ตามหัวข้อ แล้ววาง:
  - ตราลีก + ไอคอนแท็บ → `art/quest_src/` (ตราลีกทั้ง 7 ใบตัดกรอบร่วมกันเป็น 138×160, ไอคอนแท็บ 128×128)
  - เหรียญ + ตั๋ว → `art/stone_src/` (ย่อเป็น 128×128)
  - จากนั้นรัน `python3 art/item_pack.py` (แปลงเป็น webp และเปิดใช้เองตอน build) หรือรวมเป็น Zip เดียวส่งมา

**Style block (ต่อท้ายทุก prompt ยกเว้นฉากสนาม):**

```
Game UI icon, highly detailed painterly pixel-art illustration in an ornate gothic knightly style, single object only, centered, fully visible with empty margin, front view, readable as a silhouette at 20 pixels, strong rim light, transparent background (if transparency is not possible use a flat solid pure magenta #FF00FF background), no floor, no cast shadow, no text, no letters, no numbers, no watermark, 1024x1024
```

---

## ตราลีก (League badges) — ชุดเดียวกัน 7 ใบ

**ทรงร่วมของทั้งชุด (ใส่ในทุก prompt ของตราลีก):**

```
A heraldic heater-shield badge seen straight from the front, slightly taller than wide, with a raised bevelled rim, two crossed longswords behind the shield whose hilts show at the top corners and whose tips show at the bottom corners, a central emblem embossed on the shield face. Same shield outline, angle, proportions and size in the frame as every other league badge in the set; only the materials, colours, emblem and ornaments differ, and each league above looks clearly more precious than the one below.
```

### `arena_league_copper.png` — ลีกทองแดง (เริ่มต้น • #D08A56)

```
[shared shape] Material: worn hammered copper with green verdigris in the recesses, plain iron swords, the emblem is a simple embossed sword pointing down. Modest, battered, a beginner's badge, soft warm copper rim light.
+ Style block
```

### `arena_league_silver.png` — ลีกเงิน (#C9D3E0)

```
[shared shape] Material: polished silver with cool blue-white highlights, steel swords, the emblem is a sword with a small laurel sprig on each side. Clean and bright but simple, cool silver rim light.
+ Style block
```

### `arena_league_gold.png` — ลีกทอง (#F0C860) *(สร้างใบนี้ก่อน ใช้อ้างอิงทั้งชุด)*

```
[shared shape] Material: rich yellow gold with engraved filigree along the rim, gilded swords, the emblem is a sword inside a full laurel wreath, one small red gem set at the top of the rim. Noble and confident, warm golden rim light.
+ Style block
```

### `arena_league_plat.png` — ลีกแพลทินัม (#7FE0D0)

```
[shared shape] Material: pale platinum with a faint sea-green (#7FE0D0) sheen, the rim inlaid with a thin line of teal enamel, platinum swords, the emblem is a winged sword inside a laurel wreath, three small teal gems along the top of the rim. Elegant and cool, soft teal rim light.
+ Style block
```

### `arena_league_diamond.png` — ลีกเพชร (#8FC6FF)

```
[shared shape] Material: white gold set with faceted ice-blue diamond panels (#8FC6FF) in the shield face that catch the light, crystal-edged swords, the emblem is a winged sword over a cut diamond, small diamond studs all around the rim, a few tiny four-point sparkles. Brilliant and precious, bright blue-white rim light.
+ Style block
```

### `arena_league_legend.png` — ลีกตำนาน (#C79BFF)

```
[shared shape] Material: dark violet enamel (#C79BFF highlights) framed in ornate gold, a small royal crown resting on top of the rim, the swords wreathed in faint violet flame, the emblem is a rampant lion holding a sword, amethyst gems along the rim, a soft violet aura behind the badge. Majestic and mythic, violet and gold rim light.
+ Style block
```

### `arena_league_god.png` — ลีกเทพอัศวิน (สูงสุด • เฉพาะ 20 อันดับแรก • #FF7A5A)

```
[shared shape] Material: radiant gold and crimson-orange enamel (#FF7A5A), a tall ornate crown with a halo ring floating above the rim, a pair of small feathered angel wings spreading from the sides of the shield, the swords glowing white-hot, the emblem is a knight's helm with a burning sun behind it, ruby gems along the rim, golden light rays fanning out behind the badge. The rarest and most splendid badge of the set, fiery gold rim light.
+ Style block
```

---

## ทรัพยากร

### `res_arena_coin.png` — เหรียญอารีน่า (ได้จากการประลอง • แลกของในร้านค้าอารีน่า • สีฟ้าเหล็กกับทอง #6FD3FF)

```
A single thick round coin seen at a slight three-quarter angle so its edge shows, made of blued steel (#6FD3FF highlights) with a raised gold rim, the face embossed with two crossed swords over a small heater shield, a ring of tiny engraved laurel leaves around the face, the edge milled. Clearly a coin (not a medal and not a gem), clearly different from a plain gold coin by its steel-blue face.
+ Style block
```

### `res_arena_ticket.png` — ตั๋วอารีน่า (ใช้ท้าประลอง 1 ครั้ง • สีแดงเลือดหมูกับทอง #FF7A8A)

```
A rectangular parchment entry ticket held slightly tilted, its short ends cut in a notched swallowtail, a deep crimson (#FF7A8A highlights) wax seal stamped in the centre with a crossed-swords mark, a thin gold border printed around the edge, a torn perforated stub on one end. Clearly a ticket or pass (not a scroll and not a round seal).
+ Style block
```

---

## ไอคอนแท็บ

### `tab_arena.png` — แท็บอารีน่า (เข้าชุดกับ `tab_tower`, `tab_summon`, `tab_barracks`, `tab_forge`, `tab_crypt`)

```
A round medallion icon in the same style as the other tab icons of the game (a gothic stone-and-gold roundel with a dark blue enamel field), the field showing two crossed longswords in front of a small round arena colosseum with banners on its walls, a laurel wreath around the lower half of the roundel. Same size, framing and roundel style as the existing tab icons; it must stay readable at 26 pixels.
+ Style block
```

---

## ฉากสนาม (ภาพพื้นหลังการต่อสู้)

### `battle_arena.png` — สนามประลอง (1280×720, ภาพเต็มกรอบ ไม่ใช่ไอคอน)

```
A side-view pixel-art battle backdrop of a grand gothic tournament arena at dusk, seen straight from the side like a stage: a wide flat sand-and-flagstone fighting floor across the lower third (the fighters stand on it, so keep it clear and evenly lit), behind it a curved stone colosseum wall with tiers of shadowy spectator stands, hanging red and gold banners with crossed-swords crests, two tall braziers burning at the far left and far right edges, a dusk sky with a few stars above the wall. Painterly pixel art matching the game's existing battle backdrops (the castle hall and the deep dungeon), muted enough that bright characters stand out in front of it, no characters, no text, no watermark, 1280x720.
```

ฉากนี้ไม่ได้ผ่าน `item_pack.py`: วางเป็น `game/public/assets/bg/battle_arena.webp` (1280×720 เหมือนฉากอื่น) แล้วต่อสาย 3 บรรทัด — เพิ่ม `'battle_arena'` ใน `BATTLE_BG` (`game/src/scenes/BootScene.ts`), เพิ่มค่าไฟ/หมอกใน `BACKDROP` (`game/src/scenes/BattleScene.ts`, ลอกจาก `battle_hall` ได้) และเปลี่ยน `bg: 'battle_hall'` เป็น `bg: 'battle_arena'` ใน `launchArena` (`game/src/ui/app.ts`)
