# FATEKNIGHT — คำสั่งสร้างภาพเทพอัศวินประจำตระกูล (พิธีอัญเชิญ)

18 ตระกูล × 2 มุม = **36 ภาพ** ใช้แทนเทพชุดพิกเซลเรียบที่อยู่ในเกมตอนนี้ ระบบพิธีไม่ต้องแก้

## แต่ละองค์มี 2 มุม

| ไฟล์ | ใช้ตอนไหน |
|---|---|
| `deity_<ตระกูล>_front.png` | เทพองค์หลัก ยืนกลาง หันหน้าตรง ก้มมองแท่นอัญเชิญ |
| `deity_<ตระกูล>_side.png` | เทพที่มาร่วมให้พร ยืนข้างแท่น **หันตัวไปทางขวา** (ฝั่งขวาของจอ เกมจะกลับด้านภาพให้เอง) |

## กติกาที่ต้องตรงทุกภาพ

- พื้นหลังสีชมพูบานเย็นล้วน #FF00FF เรียบทั้งภาพ (ผมจะลบสีนี้ออกเอง) ถ้าเครื่องมือทำพื้นใสได้ ส่ง PNG พื้นใสมาแทนได้เลย ดีกว่า
- ห้ามใช้พื้นดำ เพราะเทพสีเข้ม (ราตรี เงา) จะหายไปกับพื้น
- เห็นเต็มตัว ไม่โดนตัดขอบ เว้นขอบว่างรอบตัว โดยเฉพาะปีกและอาวุธ
- ท่อนล่างจางเป็นหมอกแสง ไม่มีเท้า ไม่มีพื้น ไม่มีเงา ไม่มีตัวหนังสือ
- สองมุมของตระกูลเดียวกันต้องเป็นตัวเดียวกัน ชุด สี อาวุธตรงกัน (สร้างมุมหน้าก่อน แล้วใช้เป็นภาพอ้างอิงตอนสร้างมุมข้าง)
- ต้องดูต่างจากรูปปั้นอัศวินหินข้างแท่น และต่างกันทุกตระกูล
- PNG แนวตั้ง 1024×1536 ขึ้นไป ตั้งชื่อไฟล์ตามหัวข้อ รวมเป็น Zip เดียว

## วิธีใส่ภาพเข้าเกม

ส่ง Zip มาในแชตได้เลย ผมจะลบพื้นหลัง ย่อขนาด ตั้งจุดยึด (มือให้พร รัศมี) แล้วใส่แทนชุดเดิมให้ ส่งมาทีละบางตระกูลก็ได้ ตระกูลที่ยังไม่มีภาพใหม่จะใช้ชุดเดิมไปก่อน

**Style block (ต่อท้ายทุก prompt):**

```
Game character sprite, highly detailed 16-bit pixel art in the same painterly gothic-fantasy style as a premium pixel RPG, crisp clean pixels, rich shading, dark outline, majestic and divine, larger than life, softly glowing aura. The figure floats: from the knees down the body dissolves into mist and particles of light, no feet, no ground. Single character only, full figure fully visible and not cropped, centered with empty margin on all sides, isolated on a flat solid pure magenta background #FF00FF with no gradient, no pure magenta anywhere on the character, no floor, no cast shadow, no scenery, no text, no watermark, portrait 1024x1536
```

---

## ดราโกเนียส — เทพมังกรเพลิงกัลป์ (`dragon`) — โทนสี: crimson, ember orange and molten gold

### `deity_dragon_front.png` — มุมหน้า (องค์หลัก)

```
A towering dragon-knight god in crimson scale plate armour with a horned dragon helm, vast spread leathery dragon wings, a long tail of fire, holding a tall flame-bladed spear in the left hand. Behind the head floats a luminous halo shaped as a ring of fire. Front view, perfectly facing the viewer, symmetrical heroic stance, head bowed slightly as if looking down at an altar below, right hand raised open in blessing. Colour theme: crimson, ember orange and molten gold.
+ Style block
```

### `deity_dragon_side.png` — มุมข้าง หันขวา (องค์ร่วมให้พร)

```
A towering dragon-knight god in crimson scale plate armour with a horned dragon helm, vast spread leathery dragon wings, a long tail of fire, holding a tall flame-bladed spear in the left hand. Behind the head floats a luminous halo shaped as a ring of fire. Three-quarter side view with the whole body and face turned toward the RIGHT side of the image, looking down and to the right at an altar, the near arm stretched out to the right with an open hand casting a blessing; same character, same armour, same colours and same weapon as the front view. Colour theme: crimson, ember orange and molten gold.
+ Style block
```

---

## วาลอร์ — เทพแห่งพันดาบ (`martial`) — โทนสี: polished steel, scarlet and gold

### `deity_martial_front.png` — มุมหน้า (องค์หลัก)

```
A war god in gleaming steel full plate with a red-plumed helm and long scarlet cape, a fan of many floating swords arrayed behind the back like wings, holding a great two-handed sword upright. Behind the head floats a luminous halo shaped as a wheel of radiating sword blades. Front view, perfectly facing the viewer, symmetrical heroic stance, head bowed slightly as if looking down at an altar below, right hand raised open in blessing. Colour theme: polished steel, scarlet and gold.
+ Style block
```

### `deity_martial_side.png` — มุมข้าง หันขวา (องค์ร่วมให้พร)

```
A war god in gleaming steel full plate with a red-plumed helm and long scarlet cape, a fan of many floating swords arrayed behind the back like wings, holding a great two-handed sword upright. Behind the head floats a luminous halo shaped as a wheel of radiating sword blades. Three-quarter side view with the whole body and face turned toward the RIGHT side of the image, looking down and to the right at an altar, the near arm stretched out to the right with an open hand casting a blessing; same character, same armour, same colours and same weapon as the front view. Colour theme: polished steel, scarlet and gold.
+ Style block
```

---

## ไอเจียส — เทพปราการทองคำ (`guardian`) — โทนสี: gold, ivory and sky blue

### `deity_guardian_front.png` — มุมหน้า (องค์หลัก)

```
A broad, immovable guardian god in heavy golden fortress armour with a crenellated crown-helm and blue mantle, bearing an enormous tower shield marked with a glowing cross. Behind the head floats a luminous halo shaped as a golden ring shaped like castle battlements. Front view, perfectly facing the viewer, symmetrical heroic stance, head bowed slightly as if looking down at an altar below, right hand raised open in blessing. Colour theme: gold, ivory and sky blue.
+ Style block
```

### `deity_guardian_side.png` — มุมข้าง หันขวา (องค์ร่วมให้พร)

```
A broad, immovable guardian god in heavy golden fortress armour with a crenellated crown-helm and blue mantle, bearing an enormous tower shield marked with a glowing cross. Behind the head floats a luminous halo shaped as a golden ring shaped like castle battlements. Three-quarter side view with the whole body and face turned toward the RIGHT side of the image, looking down and to the right at an altar, the near arm stretched out to the right with an open hand casting a blessing; same character, same armour, same colours and same weapon as the front view. Colour theme: gold, ivory and sky blue.
+ Style block
```

---

## ซิลวานัส — เทพพรานแห่งพงไพร (`ranged`) — โทนสี: forest green, bark brown and soft gold

### `deity_ranged_front.png` — มุมหน้า (องค์หลัก)

```
A slender hunter god in leaf-scale armour and a deep green hooded cloak with antlers growing from the hood, carrying an ornate longbow taller than the body, glowing fireflies and leaves drifting around. Behind the head floats a luminous halo shaped as a wreath of leaves and antlers. Front view, perfectly facing the viewer, symmetrical heroic stance, head bowed slightly as if looking down at an altar below, right hand raised open in blessing. Colour theme: forest green, bark brown and soft gold.
+ Style block
```

### `deity_ranged_side.png` — มุมข้าง หันขวา (องค์ร่วมให้พร)

```
A slender hunter god in leaf-scale armour and a deep green hooded cloak with antlers growing from the hood, carrying an ornate longbow taller than the body, glowing fireflies and leaves drifting around. Behind the head floats a luminous halo shaped as a wreath of leaves and antlers. Three-quarter side view with the whole body and face turned toward the RIGHT side of the image, looking down and to the right at an altar, the near arm stretched out to the right with an open hand casting a blessing; same character, same armour, same colours and same weapon as the front view. Colour theme: forest green, bark brown and soft gold.
+ Style block
```

---

## โซลาเรีย — เทพสุริยะสี่ปีก (`holy`) — โทนสี: white, radiant gold and pale yellow

### `deity_holy_front.png` — มุมหน้า (องค์หลัก)

```
A serene sun goddess-knight in white and gold armour with a long tabard bearing a cross, four great feathered wings, golden hair, holding a sun-topped sceptre. Behind the head floats a luminous halo shaped as a blazing sun disc. Front view, perfectly facing the viewer, symmetrical heroic stance, head bowed slightly as if looking down at an altar below, right hand raised open in blessing. Colour theme: white, radiant gold and pale yellow.
+ Style block
```

### `deity_holy_side.png` — มุมข้าง หันขวา (องค์ร่วมให้พร)

```
A serene sun goddess-knight in white and gold armour with a long tabard bearing a cross, four great feathered wings, golden hair, holding a sun-topped sceptre. Behind the head floats a luminous halo shaped as a blazing sun disc. Three-quarter side view with the whole body and face turned toward the RIGHT side of the image, looking down and to the right at an altar, the near arm stretched out to the right with an open hand casting a blessing; same character, same armour, same colours and same weapon as the front view. Colour theme: white, radiant gold and pale yellow.
+ Style block
```

---

## มอร์เดรด — เทพราตรีโลหิต (`dark`) — โทนสี: black, deep violet and blood red

### `deity_dark_front.png` — มุมหน้า (องค์หลัก)

```
A dread night god in spiked black plate with a horned crown-helm and glowing red eyes, tattered bat-like wings and a blood-red lined cape, holding a great scythe. Behind the head floats a luminous halo shaped as a dark eclipse ring with a red rim. Front view, perfectly facing the viewer, symmetrical heroic stance, head bowed slightly as if looking down at an altar below, right hand raised open in blessing. Colour theme: black, deep violet and blood red.
+ Style block
```

### `deity_dark_side.png` — มุมข้าง หันขวา (องค์ร่วมให้พร)

```
A dread night god in spiked black plate with a horned crown-helm and glowing red eyes, tattered bat-like wings and a blood-red lined cape, holding a great scythe. Behind the head floats a luminous halo shaped as a dark eclipse ring with a red rim. Three-quarter side view with the whole body and face turned toward the RIGHT side of the image, looking down and to the right at an altar, the near arm stretched out to the right with an open hand casting a blessing; same character, same armour, same colours and same weapon as the front view. Colour theme: black, deep violet and blood red.
+ Style block
```

---

## อาร์คาเนียส — เทพผู้จารึกรูน (`arcane`) — โทนสี: sapphire blue, violet and silver

### `deity_arcane_front.png` — มุมหน้า (องค์หลัก)

```
A tall rune-mage god in silver pauldrons and flowing sapphire robes with a pointed hood hiding the face except two glowing eyes, an open floating spellbook, holding a crescent-topped staff, runes orbiting. Behind the head floats a luminous halo shaped as concentric rune circles. Front view, perfectly facing the viewer, symmetrical heroic stance, head bowed slightly as if looking down at an altar below, right hand raised open in blessing. Colour theme: sapphire blue, violet and silver.
+ Style block
```

### `deity_arcane_side.png` — มุมข้าง หันขวา (องค์ร่วมให้พร)

```
A tall rune-mage god in silver pauldrons and flowing sapphire robes with a pointed hood hiding the face except two glowing eyes, an open floating spellbook, holding a crescent-topped staff, runes orbiting. Behind the head floats a luminous halo shaped as concentric rune circles. Three-quarter side view with the whole body and face turned toward the RIGHT side of the image, looking down and to the right at an altar, the near arm stretched out to the right with an open hand casting a blessing; same character, same armour, same colours and same weapon as the front view. Colour theme: sapphire blue, violet and silver.
+ Style block
```

---

## เอเลเมนทาร์ — เทพผู้คุมสี่ธาตุ (`elemental`) — โทนสี: bronze gold with fire red, water blue, wind white and earth green

### `deity_elemental_front.png` — มุมหน้า (องค์หลัก)

```
A bronze-armoured god whose four limbs each carry an element: a flaming gauntlet, an arm of flowing water, shoulders wrapped in wind, greaves of stone and crystal, holding a crystal-tipped spear, four elemental orbs circling the head. Behind the head floats a luminous halo shaped as four orbs of fire, water, wind and earth joined in a ring. Front view, perfectly facing the viewer, symmetrical heroic stance, head bowed slightly as if looking down at an altar below, right hand raised open in blessing. Colour theme: bronze gold with fire red, water blue, wind white and earth green.
+ Style block
```

### `deity_elemental_side.png` — มุมข้าง หันขวา (องค์ร่วมให้พร)

```
A bronze-armoured god whose four limbs each carry an element: a flaming gauntlet, an arm of flowing water, shoulders wrapped in wind, greaves of stone and crystal, holding a crystal-tipped spear, four elemental orbs circling the head. Behind the head floats a luminous halo shaped as four orbs of fire, water, wind and earth joined in a ring. Three-quarter side view with the whole body and face turned toward the RIGHT side of the image, looking down and to the right at an altar, the near arm stretched out to the right with an open hand casting a blessing; same character, same armour, same colours and same weapon as the front view. Colour theme: bronze gold with fire red, water blue, wind white and earth green.
+ Style block
```

---

## นิกซ์ — เทพเงาจันทร์เสี้ยว (`assassin`) — โทนสี: midnight blue, black and crimson

### `deity_assassin_front.png` — มุมหน้า (องค์หลัก)

```
A lean shadow god in fitted dark leather and midnight-blue plate, face masked with two pale glowing eyes, a long crimson scarf streaming, a ring of floating daggers behind the back, twin curved blades. Behind the head floats a luminous halo shaped as a thin crescent moon. Front view, perfectly facing the viewer, symmetrical heroic stance, head bowed slightly as if looking down at an altar below, right hand raised open in blessing. Colour theme: midnight blue, black and crimson.
+ Style block
```

### `deity_assassin_side.png` — มุมข้าง หันขวา (องค์ร่วมให้พร)

```
A lean shadow god in fitted dark leather and midnight-blue plate, face masked with two pale glowing eyes, a long crimson scarf streaming, a ring of floating daggers behind the back, twin curved blades. Behind the head floats a luminous halo shaped as a thin crescent moon. Three-quarter side view with the whole body and face turned toward the RIGHT side of the image, looking down and to the right at an altar, the near arm stretched out to the right with an open hand casting a blessing; same character, same armour, same colours and same weapon as the front view. Colour theme: midnight blue, black and crimson.
+ Style block
```

---

## ลีโอการ์ — เทพราชสีห์แห่งป่า (`beast`) — โทนสี: tawny gold, amber and brown

### `deity_beast_front.png` — มุมหน้า (องค์หลัก)

```
A mighty lion-headed beast god with a huge flowing mane, fur-trimmed bronze armour, clawed gauntlets and a tusk necklace, holding a massive double-headed battle axe. Behind the head floats a luminous halo shaped as a ring of fangs and claws. Front view, perfectly facing the viewer, symmetrical heroic stance, head bowed slightly as if looking down at an altar below, right hand raised open in blessing. Colour theme: tawny gold, amber and brown.
+ Style block
```

### `deity_beast_side.png` — มุมข้าง หันขวา (องค์ร่วมให้พร)

```
A mighty lion-headed beast god with a huge flowing mane, fur-trimmed bronze armour, clawed gauntlets and a tusk necklace, holding a massive double-headed battle axe. Behind the head floats a luminous halo shaped as a ring of fangs and claws. Three-quarter side view with the whole body and face turned toward the RIGHT side of the image, looking down and to the right at an altar, the near arm stretched out to the right with an open hand casting a blessing; same character, same armour, same colours and same weapon as the front view. Colour theme: tawny gold, amber and brown.
+ Style block
```

---

## เอเธอเรีย — เทพผู้นำทางวิญญาณ (`spirit`) — โทนสี: teal, sea green and ghostly white

### `deity_spirit_front.png` — มุมหน้า (องค์หลัก)

```
A gentle spirit-guide goddess, semi-translucent, in teal robes and light armour with a deep hood, holding a tall crook staff with a hanging lantern, small ghostly wisps and soul-flames following. Behind the head floats a luminous halo shaped as a ring of drifting soul-flames. Front view, perfectly facing the viewer, symmetrical heroic stance, head bowed slightly as if looking down at an altar below, right hand raised open in blessing. Colour theme: teal, sea green and ghostly white.
+ Style block
```

### `deity_spirit_side.png` — มุมข้าง หันขวา (องค์ร่วมให้พร)

```
A gentle spirit-guide goddess, semi-translucent, in teal robes and light armour with a deep hood, holding a tall crook staff with a hanging lantern, small ghostly wisps and soul-flames following. Behind the head floats a luminous halo shaped as a ring of drifting soul-flames. Three-quarter side view with the whole body and face turned toward the RIGHT side of the image, looking down and to the right at an altar, the near arm stretched out to the right with an open hand casting a blessing; same character, same armour, same colours and same weapon as the front view. Colour theme: teal, sea green and ghostly white.
+ Style block
```

---

## เวย์ลา — เทพแห่งพันธสัญญา (`summoner`) — โทนสี: royal purple, gold and pale cyan

### `deity_summoner_front.png` — มุมหน้า (องค์หลัก)

```
A regal summoner goddess in purple robes and golden armour with a jewelled crown, holding a gem-topped sceptre, glowing summoning circles under each hand and small winged familiars flying around. Behind the head floats a luminous halo shaped as interlocked summoning circles. Front view, perfectly facing the viewer, symmetrical heroic stance, head bowed slightly as if looking down at an altar below, right hand raised open in blessing. Colour theme: royal purple, gold and pale cyan.
+ Style block
```

### `deity_summoner_side.png` — มุมข้าง หันขวา (องค์ร่วมให้พร)

```
A regal summoner goddess in purple robes and golden armour with a jewelled crown, holding a gem-topped sceptre, glowing summoning circles under each hand and small winged familiars flying around. Behind the head floats a luminous halo shaped as interlocked summoning circles. Three-quarter side view with the whole body and face turned toward the RIGHT side of the image, looking down and to the right at an altar, the near arm stretched out to the right with an open hand casting a blessing; same character, same armour, same colours and same weapon as the front view. Colour theme: royal purple, gold and pale cyan.
+ Style block
```

---

## เพกาซัส — เทพอัศวินม้าเหิน (`mounted`) — โทนสี: white, silver and scarlet

### `deity_mounted_front.png` — มุมหน้า (องค์หลัก)

```
A cavalier god in white-and-silver armour riding a magnificent winged white horse in barding, wings spread wide, holding a lance with a red pennant; horse and rider both clearly readable, the horse's legs fading into cloud and light. Behind the head floats a luminous halo shaped as a ring of feathers and a horseshoe. Front view, perfectly facing the viewer, symmetrical heroic stance, head bowed slightly as if looking down at an altar below, right hand raised open in blessing. Colour theme: white, silver and scarlet.
+ Style block
```

### `deity_mounted_side.png` — มุมข้าง หันขวา (องค์ร่วมให้พร)

```
A cavalier god in white-and-silver armour riding a magnificent winged white horse in barding, wings spread wide, holding a lance with a red pennant; horse and rider both clearly readable, the horse's legs fading into cloud and light. Behind the head floats a luminous halo shaped as a ring of feathers and a horseshoe. Three-quarter side view with the whole body and face turned toward the RIGHT side of the image, looking down and to the right at an altar, the near arm stretched out to the right with an open hand casting a blessing; same character, same armour, same colours and same weapon as the front view. Colour theme: white, silver and scarlet.
+ Style block
```

---

## เรียวจิน — เทพซามูไรจันทร์เสี้ยว (`eastern`) — โทนสี: lacquer red, black, ivory and gold

### `deity_eastern_front.png` — มุมหน้า (องค์หลัก)

```
A samurai god in ornate red-and-black lamellar armour with a crescent-crested kabuto and a fierce mempo mask, ivory hakama, holding a long katana, a red sun disc behind the head. Behind the head floats a luminous halo shaped as a red rising-sun disc. Front view, perfectly facing the viewer, symmetrical heroic stance, head bowed slightly as if looking down at an altar below, right hand raised open in blessing. Colour theme: lacquer red, black, ivory and gold.
+ Style block
```

### `deity_eastern_side.png` — มุมข้าง หันขวา (องค์ร่วมให้พร)

```
A samurai god in ornate red-and-black lamellar armour with a crescent-crested kabuto and a fierce mempo mask, ivory hakama, holding a long katana, a red sun disc behind the head. Behind the head floats a luminous halo shaped as a red rising-sun disc. Three-quarter side view with the whole body and face turned toward the RIGHT side of the image, looking down and to the right at an altar, the near arm stretched out to the right with an open hand casting a blessing; same character, same armour, same colours and same weapon as the front view. Colour theme: lacquer red, black, ivory and gold.
+ Style block
```

---

## แม็กนัสเกียร์ — เทพจักรกลทองเหลือง (`mechanical`) — โทนสี: brass, copper, steel grey and furnace orange

### `deity_mechanical_front.png` — มุมหน้า (องค์หลัก)

```
A clockwork automaton god built of brass plates, rivets, pistons and exposed turning gears with a single glowing lens eye, steam venting from the shoulders, holding a colossal forge hammer. Behind the head floats a luminous halo shaped as a great toothed cogwheel. Front view, perfectly facing the viewer, symmetrical heroic stance, head bowed slightly as if looking down at an altar below, right hand raised open in blessing. Colour theme: brass, copper, steel grey and furnace orange.
+ Style block
```

### `deity_mechanical_side.png` — มุมข้าง หันขวา (องค์ร่วมให้พร)

```
A clockwork automaton god built of brass plates, rivets, pistons and exposed turning gears with a single glowing lens eye, steam venting from the shoulders, holding a colossal forge hammer. Behind the head floats a luminous halo shaped as a great toothed cogwheel. Three-quarter side view with the whole body and face turned toward the RIGHT side of the image, looking down and to the right at an altar, the near arm stretched out to the right with an open hand casting a blessing; same character, same armour, same colours and same weapon as the front view. Colour theme: brass, copper, steel grey and furnace orange.
+ Style block
```

---

## แอสเทรีย — เทพแห่งดวงดาว (`cosmic`) — โทนสี: deep indigo, violet and starlight white

### `deity_cosmic_front.png` — มุมหน้า (องค์หลัก)

```
A star goddess-knight whose armour and cloak are filled with a night sky of stars and nebulae, a crown of light rays, planetary orbit rings circling the waist with small planets, holding a star-tipped staff. Behind the head floats a luminous halo shaped as an orbiting ring of stars and planets. Front view, perfectly facing the viewer, symmetrical heroic stance, head bowed slightly as if looking down at an altar below, right hand raised open in blessing. Colour theme: deep indigo, violet and starlight white.
+ Style block
```

### `deity_cosmic_side.png` — มุมข้าง หันขวา (องค์ร่วมให้พร)

```
A star goddess-knight whose armour and cloak are filled with a night sky of stars and nebulae, a crown of light rays, planetary orbit rings circling the waist with small planets, holding a star-tipped staff. Behind the head floats a luminous halo shaped as an orbiting ring of stars and planets. Three-quarter side view with the whole body and face turned toward the RIGHT side of the image, looking down and to the right at an altar, the near arm stretched out to the right with an open hand casting a blessing; same character, same armour, same colours and same weapon as the front view. Colour theme: deep indigo, violet and starlight white.
+ Style block
```

---

## ทักติคัส — เทพแม่ทัพสวรรค์ (`strategic`) — โทนสี: royal blue, gold and parchment cream

### `deity_strategic_front.png` — มุมหน้า (องค์หลัก)

```
A heavenly general god in a blue commander's coat over gold armour with epaulettes, a red sash and a white-plumed helm, holding a tall war banner bearing a tower crest, glowing chess pieces floating beside. Behind the head floats a luminous halo shaped as a laurel wreath with crossed batons. Front view, perfectly facing the viewer, symmetrical heroic stance, head bowed slightly as if looking down at an altar below, right hand raised open in blessing. Colour theme: royal blue, gold and parchment cream.
+ Style block
```

### `deity_strategic_side.png` — มุมข้าง หันขวา (องค์ร่วมให้พร)

```
A heavenly general god in a blue commander's coat over gold armour with epaulettes, a red sash and a white-plumed helm, holding a tall war banner bearing a tower crest, glowing chess pieces floating beside. Behind the head floats a luminous halo shaped as a laurel wreath with crossed batons. Three-quarter side view with the whole body and face turned toward the RIGHT side of the image, looking down and to the right at an altar, the near arm stretched out to the right with an open hand casting a blessing; same character, same armour, same colours and same weapon as the front view. Colour theme: royal blue, gold and parchment cream.
+ Style block
```

---

## ไอริสเซีย — เทพตำนานรุ้งพิสุทธิ์ (`mythical`) — โทนสี: rose, gold and soft rainbow light

### `deity_mythical_front.png` — มุมหน้า (องค์หลัก)

```
A radiant legendary goddess in rose-and-gold armour with a great fan of phoenix-like feathers spreading behind in soft rainbow colours, a faceless serene helm of light, holding a prism-tipped sceptre. Behind the head floats a luminous halo shaped as a prismatic rainbow ring. Front view, perfectly facing the viewer, symmetrical heroic stance, head bowed slightly as if looking down at an altar below, right hand raised open in blessing. Colour theme: rose, gold and soft rainbow light.
+ Style block
```

### `deity_mythical_side.png` — มุมข้าง หันขวา (องค์ร่วมให้พร)

```
A radiant legendary goddess in rose-and-gold armour with a great fan of phoenix-like feathers spreading behind in soft rainbow colours, a faceless serene helm of light, holding a prism-tipped sceptre. Behind the head floats a luminous halo shaped as a prismatic rainbow ring. Three-quarter side view with the whole body and face turned toward the RIGHT side of the image, looking down and to the right at an altar, the near arm stretched out to the right with an open hand casting a blessing; same character, same armour, same colours and same weapon as the front view. Colour theme: rose, gold and soft rainbow light.
+ Style block
```

---
