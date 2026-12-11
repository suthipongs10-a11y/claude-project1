# FATEKNIGHT — คำสั่งวาดภาพอสูรอัญเชิญ (ตระกูลอัญเชิญ)

ชุดนี้คืออสูรและบอสที่อัศวินตระกูลอัญเชิญเรียกออกมาช่วยสู้ ทั้งหมด 24 ตัว ชื่อและรูปร่างเป็นของเกมเราเอง
ระหว่างรอภาพ เกมจะใช้ตัวที่วาดด้วยโค้ดไปก่อน พอภาพมาเกมสลับเอง

แบ่งเป็น 4 กลุ่ม ส่งทีละกลุ่มก็ได้ รวมเป็น Zip แล้วส่งมาในแชต ตั้งชื่อไฟล์ตามหัวข้อ **ตัวพิมพ์เล็กทั้งหมด**

| กลุ่ม | คืออะไร | จำนวนตัว | รูปต่อตัว | รวม | ขนาดส่ง |
|---|---|---|---|---|---|
| A. บริวาร | ตัวเล็ก เดินไปตี (สกิลปกติ) | 8 | 2 (ยืน, โจมตี) | 16 | 1024×1024 |
| B. อสูรใหญ่ | ตัวใหญ่ มีท่าเฉพาะ (ท่าไม้ตาย) | 7 | 2 (ยืน, โจมตี) | 14 | 1024×1024 |
| C. ตำนาน | โผล่มาทำท่าใหญ่ครั้งเดียวแล้วหาย | 9 | 2 (ปรากฏ, ออกท่า) | 18 | ตามหัวข้อ |
| D. มุมหน้าและหลัง (ทำทีหลังได้) | ของกลุ่ม A และ B สำหรับลานมุมเฉียง | 15 | 2 (หน้า, หลัง) | 30 | 1024×1024 |

รวมกลุ่ม A–C = 48 รูป กลุ่ม D อีก 30 รูป ถ้ายังไม่มีกลุ่ม D เกมจะใช้ภาพด้านข้างในลานมุมเฉียงไปก่อน

---

## กติกาที่ต้องตรงทุกรูป

- **พื้นหลังโปร่งใส** ถ้าทำไม่ได้ให้ใช้ชมพูล้วน `#FF00FF` ทั้งภาพ ห้ามมีพื้น เงาบนพื้น ฉากหลัง ตัวอักษร ตัวเลข ลายน้ำ กรอบ
- **มีตัวละครตัวเดียวต่อรูป** เห็นเต็มตัว ไม่ถูกตัดขอบ เว้นขอบรอบตัวอย่างน้อย 6%
- **กลุ่ม A, B, D: เท้าอยู่ที่ 90% ของความสูงภาพ และตัวอยู่กลางภาพตามแนวนอน** (ตัวที่ลอย ให้จุดต่ำสุดอยู่ราว 80%) เกมใช้จุดนี้วางตัวลงบนพื้น
- **รูปยืนกับรูปโจมตีของตัวเดียวกันต้องเป็นตัวเดียวกันจริง ๆ**: ขนาดตัวเท่ากัน สีเดียวกัน ชุดเดียวกัน มุมกล้องเดียวกัน วิธีที่ได้ผลดีที่สุดคือสร้างรูปยืนก่อน แล้วใช้รูปนั้นเป็นภาพอ้างอิงตอนสร้างรูปโจมตี
- **ภาพด้านข้างหันหน้าไปทางขวาเสมอ** เกมกลับด้านเองเมื่ออยู่อีกฝั่ง
- เส้นขอบต้องคม ไม่มีแสงฟุ้งเบลอรอบตัว ไม่มีควันจางที่ลามออกนอกตัวไกล ๆ (แสงเรืองติดตัวได้ แต่ขอบต้องชัด)
- เอฟเฟกต์การโจมตี (ไฟ น้ำแข็ง พิษ) ในรูปโจมตี ให้มีแค่ที่ติดกับตัวหรืออาวุธ เอฟเฟกต์ที่พุ่งไปหาศัตรูเกมวาดเอง ยกเว้นกลุ่ม C ที่ระบุไว้ในหัวข้อ

**Style block S (ต่อท้ายทุก prompt ในกลุ่ม A, B, D):**

```
Single game character sprite, detailed chunky pixel-art with hard clean edges and a dark 1-pixel-style outline, limited palette, no anti-aliasing blur, no soft glow halo, matching an ornate dark-gothic knight game. Full body fully inside the frame with margin, centred horizontally, feet resting at 90% of the image height. Flat even lighting from the upper left so it reads clearly at small size. Transparent background (or solid pure magenta #FF00FF), no ground, no cast shadow, no scenery, no text, no watermark, no frame.
```

**Style block L (ต่อท้ายทุก prompt ในกลุ่ม C):**

```
Single grand summoned creature for a game ultimate skill, highly detailed painterly pixel-art illustration with crisp hard edges, matching an ornate dark-gothic knight game, dramatic rim light in its own colours. The whole creature inside the frame with margin. Transparent background (or solid pure magenta #FF00FF), no scenery, no ground plane, no soft blurry glow spreading into the background, no text, no watermark, no frame.
```

---

## A. บริวาร (8 ตัว, 16 รูป, 1024×1024)

ตัวเล็ก สูงราวครึ่งหนึ่งถึงเท่าตัวอัศวิน ในภาพให้ตัวสูงราว 55–65% ของความสูงภาพ

### หมาป่าทมิฬ

`sm_wolf_dark_idle.png` — ท่ายืน (ด้านข้าง หันขวา)

```
A lean black dire wolf with ragged smoke-like fur along its spine, glowing violet eyes, pale fangs, a torn dark-iron collar with a broken chain. Side view facing right, relaxed ready stance. Palette: black, charcoal, violet glow.
+ Style block S
```

`sm_wolf_dark_atk.png` — ท่าโจมตี (ด้านข้าง หันขวา ใช้รูปยืนเป็นภาพอ้างอิง)

```
The exact same character as the reference image, same size, colours and side view facing right, now attacking: snarling, lunging forward with jaws wide open and one forepaw raised to strike. Palette: black, charcoal, violet glow.
+ Style block S
```

### หมาป่าน้ำแข็ง

`sm_wolf_frost_idle.png` — ท่ายืน (ด้านข้าง หันขวา)

```
A white-blue frost wolf with thick fur tipped in icicles, pale cyan eyes, frost breath curling from its muzzle, small ice crystals along its back. Side view facing right, relaxed ready stance. Palette: white, ice blue, cyan.
+ Style block S
```

`sm_wolf_frost_atk.png` — ท่าโจมตี (ด้านข้าง หันขวา ใช้รูปยืนเป็นภาพอ้างอิง)

```
The exact same character as the reference image, same size, colours and side view facing right, now attacking: leaping bite, jaws open, a short trail of frost behind its fangs. Palette: white, ice blue, cyan.
+ Style block S
```

### เหยี่ยวพายุ

`sm_storm_hawk_idle.png` — ท่ายืน (ด้านข้าง หันขวา)

```
A large hunting hawk with slate-grey and gold feathers, a small bronze helmet-like crest, bright yellow eyes, thin crackles of pale lightning on its wingtips. It hovers with wings half spread, talons hanging just above the ground line. Side view facing right, relaxed ready stance. Palette: slate grey, gold, pale yellow lightning.
+ Style block S
```

`sm_storm_hawk_atk.png` — ท่าโจมตี (ด้านข้าง หันขวา ใช้รูปยืนเป็นภาพอ้างอิง)

```
The exact same character as the reference image, same size, colours and side view facing right, now attacking: diving attack, wings swept back, talons thrust forward. Palette: slate grey, gold, pale yellow lightning.
+ Style block S
```

### โครงกระดูกพลธนู

`sm_bone_archer_idle.png` — ท่ายืน (ด้านข้าง หันขวา)

```
A skeleton archer in a rusted kettle helmet and tattered dark-green hooded mantle, a quiver on its back, holding a long bone-and-wood bow, faint green soul-fire in its eye sockets. Side view facing right, relaxed ready stance. Palette: bone white, rust, dark green, ghost green.
+ Style block S
```

`sm_bone_archer_atk.png` — ท่าโจมตี (ด้านข้าง หันขวา ใช้รูปยืนเป็นภาพอ้างอิง)

```
The exact same character as the reference image, same size, colours and side view facing right, now attacking: drawing the bow fully with a green-glowing arrow nocked, aiming forward. Palette: bone white, rust, dark green, ghost green.
+ Style block S
```

### อิมป์ไฟ

`sm_fire_imp_idle.png` — ท่ายืน (ด้านข้าง หันขวา)

```
A small crouching red imp with oversized ears, little curved horns, a barbed tail ending in a flame, ember cracks glowing on its skin, mischievous grin. Side view facing right, relaxed ready stance. Palette: crimson, ember orange, black horns.
+ Style block S
```

`sm_fire_imp_atk.png` — ท่าโจมตี (ด้านข้าง หันขวา ใช้รูปยืนเป็นภาพอ้างอิง)

```
The exact same character as the reference image, same size, colours and side view facing right, now attacking: throwing a fistful of fire forward with one arm fully extended, tail whipping up. Palette: crimson, ember orange, black horns.
+ Style block S
```

### หุ่นไขลาน

`sm_clockwork_doll_idle.png` — ท่ายืน (ด้านข้าง หันขวา)

```
A knee-high wind-up clockwork soldier doll of brass and painted wood, a big winding key in its back, a round porcelain face with a painted smile, a small tin shield and a blunt toy sword. Side view facing right, relaxed ready stance. Palette: brass, cream porcelain, faded red and teal paint.
+ Style block S
```

`sm_clockwork_doll_atk.png` — ท่าโจมตี (ด้านข้าง หันขวา ใช้รูปยืนเป็นภาพอ้างอิง)

```
The exact same character as the reference image, same size, colours and side view facing right, now attacking: banging its sword on its shield, leaning forward provocatively, the key mid-turn. Palette: brass, cream porcelain, faded red and teal paint.
+ Style block S
```

### โจรสลัดผี

`sm_ghost_pirate_idle.png` — ท่ายืน (ด้านข้าง หันขวา)

```
A translucent teal ghost pirate deckhand: tattered striped shirt, bandana, a cutlass in each hand, lower legs fading into mist, barnacles and seaweed on one shoulder. Side view facing right, relaxed ready stance. Palette: ghost teal, sea green, dull gold, bone.
+ Style block S
```

`sm_ghost_pirate_atk.png` — ท่าโจมตี (ด้านข้าง หันขวา ใช้รูปยืนเป็นภาพอ้างอิง)

```
The exact same character as the reference image, same size, colours and side view facing right, now attacking: cross-slashing with both cutlasses, body twisted into the swing. Palette: ghost teal, sea green, dull gold, bone.
+ Style block S
```

### ทหารโรมันวิญญาณ

`sm_spirit_legionary_idle.png` — ท่ายืน (ด้านข้าง หันขวา)

```
A spectral ancient legionary in segmented plate armour and a crested helmet, a tall rectangular shield with a laurel emblem, a short thrusting sword, body made of pale gold light with armour edges solid. Side view facing right, relaxed ready stance. Palette: pale gold, ivory, deep red crest.
+ Style block S
```

`sm_spirit_legionary_atk.png` — ท่าโจมตี (ด้านข้าง หันขวา ใช้รูปยืนเป็นภาพอ้างอิง)

```
The exact same character as the reference image, same size, colours and side view facing right, now attacking: braced behind the raised shield, thrusting the short sword forward past its edge. Palette: pale gold, ivory, deep red crest.
+ Style block S
```

---

## B. อสูรใหญ่ (7 ตัว, 14 รูป, 1024×1024)

ตัวใหญ่กว่าอัศวินชัดเจน ในภาพให้ตัวสูงราว 75–85% ของความสูงภาพ

### หมีศิลา

`sm_stone_bear_idle.png` — ท่ายืน (ด้านข้าง หันขวา)

```
A huge bear whose hide is slabs of grey granite with moss in the seams, amber crystal claws, a rune carved on its forehead glowing amber. Standing on four legs, heavy and wide. Side view facing right, relaxed ready stance. Palette: granite grey, moss green, amber.
+ Style block S
```

`sm_stone_bear_atk.png` — ท่าโจมตี (ด้านข้าง หันขวา ใช้รูปยืนเป็นภาพอ้างอิง)

```
The exact same character as the reference image, same size, colours and side view facing right, now attacking: reared up on its hind legs with both forepaws raised high, about to slam the ground. Palette: granite grey, moss green, amber.
+ Style block S
```

### โกเลมลาวา

`sm_lava_golem_idle.png` — ท่ายืน (ด้านข้าง หันขวา)

```
A hulking golem of black basalt plates with molten orange lava glowing in every joint, a furnace-like chest cavity, small head sunk between massive shoulders, dripping embers. Side view facing right, relaxed ready stance. Palette: basalt black, molten orange, yellow core.
+ Style block S
```

`sm_lava_golem_atk.png` — ท่าโจมตี (ด้านข้าง หันขวา ใช้รูปยืนเป็นภาพอ้างอิง)

```
The exact same character as the reference image, same size, colours and side view facing right, now attacking: one giant fist drawn far back, chest furnace flaring bright, lava splashing from the arm. Palette: basalt black, molten orange, yellow core.
+ Style block S
```

### อัศวินไร้หัวพันธะ

`sm_headless_rider_idle.png` — ท่ายืน (ด้านข้าง หันขวา)

```
A headless knight in dark steel plate riding an armoured black warhorse with smoke for a mane; green ghost-fire rises from the empty collar; he holds a long lance low and carries his own helmet under one arm. Side view facing right, relaxed ready stance. Palette: dark steel, black, ghost green.
+ Style block S
```

`sm_headless_rider_atk.png` — ท่าโจมตี (ด้านข้าง หันขวา ใช้รูปยืนเป็นภาพอ้างอิง)

```
The exact same character as the reference image, same size, colours and side view facing right, now attacking: full charge: horse stretched out galloping, lance levelled straight ahead, ghost-fire streaming back. Palette: dark steel, black, ghost green.
+ Style block S
```

### แม่มดหนองน้ำ

`sm_bog_witch_idle.png` — ท่ายืน (ด้านข้าง หันขวา)

```
A hunched swamp witch floating just above the ground: wide tattered hat hung with charms, long reed cloak dripping water, a crooked staff topped with a caged will-o-wisp, pale green skin, long fingers. Side view facing right, relaxed ready stance. Palette: bog green, muddy brown, sickly yellow light.
+ Style block S
```

`sm_bog_witch_atk.png` — ท่าโจมตี (ด้านข้าง หันขวา ใช้รูปยืนเป็นภาพอ้างอิง)

```
The exact same character as the reference image, same size, colours and side view facing right, now attacking: staff thrust forward, the caged wisp flaring, her other hand spreading a curse sign with green vapour. Palette: bog green, muddy brown, sickly yellow light.
+ Style block S
```

### นักรบบรรพกาล

`sm_ancient_warrior_idle.png` — ท่ายืน (ด้านข้าง หันขวา)

```
A towering ancient warrior, twice the height of a man: bronze muscle cuirass, horned bronze helmet hiding the face, weathered stone-grey skin with gold tattoos, a fur mantle, a colossal two-handed bronze greatsword resting on his shoulder. Side view facing right, relaxed ready stance. Palette: bronze, stone grey, gold, dark fur.
+ Style block S
```

`sm_ancient_warrior_atk.png` — ท่าโจมตี (ด้านข้าง หันขวา ใช้รูปยืนเป็นภาพอ้างอิง)

```
The exact same character as the reference image, same size, colours and side view facing right, now attacking: wide horizontal sweep of the greatsword, body rotated, mantle flying. Palette: bronze, stone grey, gold, dark fur.
+ Style block S
```

### งูเก้าหัวน้อย

`sm_hydra_small_idle.png` — ท่ายืน (ด้านข้าง หันขวา)

```
A swamp hydra with five serpent heads on long necks rising from one thick coiled body, dark teal scales with a pale yellow belly, each head with small horns and dripping venom. Side view facing right, relaxed ready stance. Palette: dark teal, pale yellow, toxic green venom.
+ Style block S
```

`sm_hydra_small_atk.png` — ท่าโจมตี (ด้านข้าง หันขวา ใช้รูปยืนเป็นภาพอ้างอิง)

```
The exact same character as the reference image, same size, colours and side view facing right, now attacking: all five heads lunging forward at different heights, mouths open spraying venom. Palette: dark teal, pale yellow, toxic green venom.
+ Style block S
```

### กัปตันเรือผี

`sm_ghost_captain_idle.png` — ท่ายืน (ด้านข้าง หันขวา)

```
A spectral pirate captain: tricorn hat with a tattered plume, long coat with tarnished gold braid, a skeletal face with a glowing teal eye, a hook hand, a flintlock pistol in the other, a ghostly parrot of blue flame on his shoulder. Side view facing right, relaxed ready stance. Palette: ghost teal, tarnished gold, deep navy.
+ Style block S
```

`sm_ghost_captain_atk.png` — ท่าโจมตี (ด้านข้าง หันขวา ใช้รูปยืนเป็นภาพอ้างอิง)

```
The exact same character as the reference image, same size, colours and side view facing right, now attacking: pistol arm raised straight up giving the order to fire, coat billowing, hook pointing forward. Palette: ghost teal, tarnished gold, deep navy.
+ Style block S
```

---

## C. ตำนาน (9 ตัว, 18 รูป)

ตัวกลุ่มนี้ไม่เดินในสนาม เกมจะให้ภาพ "ปรากฏ" เลื่อนเข้ามากลางจอ แล้วสลับเป็นภาพ "ออกท่า" ตอนสกิลทำงาน จากนั้นจางหาย สองภาพของตัวเดียวกันจึงต้องขนาดและตำแหน่งตัวตรงกันมากที่สุด

### มังกรน้ำแข็ง (2048×1024)

`sl_ice_dragon_a.png` — ปรากฏ

```
An immense ice dragon seen from the side in flight, facing right: long sinuous body of pale blue crystal scales, huge translucent wings like sheets of ice, a crown of icicle horns, glowing white-cyan eyes, cold mist trailing from its wings. Pose: gliding with wings fully spread and jaws closed, neck curved, majestic. Palette: ice blue, white, cyan.
+ Style block L
```

`sl_ice_dragon_b.png` — ออกท่า (ใช้รูปปรากฏเป็นภาพอ้างอิง)

```
The exact same creature as the reference image, same size, position and colours: the same dragon, same angle, neck stretched forward and jaws wide open exhaling a broad cone of freezing breath filled with ice shards to the right. Palette: ice blue, white, cyan.
+ Style block L
```

### ขุนนรกเพลิง (1536×1536)

`sl_hellfire_lord_a.png` — ปรากฏ

```
A colossal demon lord of fire rising from the waist up out of a rift: obsidian-black skin with burning cracks, a crown of curved horns, wings of flame and smoke, a huge jagged greatsword of dark iron wreathed in fire held point-down in both hands, burning orange eyes. Pose: emerging, sword held upright before him, head lowered, menacing and still. Palette: obsidian black, deep red, orange fire.
+ Style block L
```

`sl_hellfire_lord_b.png` — ออกท่า (ใช้รูปปรากฏเป็นภาพอ้างอิง)

```
The exact same creature as the reference image, same size, position and colours: the same demon, same angle, driving the greatsword straight down into the ground at the bottom centre, a burning brand sigil flaring where it lands. Palette: obsidian black, deep red, orange fire.
+ Style block L
```

### ดาวตกแห่งชะตา (1536×1536)

`sl_fate_meteor_a.png` — ปรากฏ

```
A great meteor of dark star-iron wrapped in a spiral of gold and violet fire, with a carved celestial ring of constellations orbiting it; it comes diagonally from the top left towards the bottom centre. Pose: the meteor high in the frame, small, with a long bright tail and the ring intact. Palette: star-iron black, gold, violet.
+ Style block L
```

`sl_fate_meteor_b.png` — ออกท่า (ใช้รูปปรากฏเป็นภาพอ้างอิง)

```
The exact same creature as the reference image, same size, position and colours: the meteor huge and low at the bottom centre at the instant before impact, tail filling the frame, the ring shattering into star fragments. Palette: star-iron black, gold, violet.
+ Style block L
```

### ไททันถ้ำบรรพกาล (1536×1536)

`sl_cave_titan_a.png` — ปรากฏ

```
An original ancient cave titan (not based on any existing character): a massive hunched giant of layered grey-brown rock, a back covered with tall clusters of glowing teal crystal, a broad heavy jaw with stone tusks, small deep-set teal eyes, enormous forearms wider than its legs, stalactite-like spikes on its shoulders, moss and hanging roots. Pose: standing hunched facing the viewer at a three-quarter angle, fists on the ground, crystals softly glowing. Palette: rock grey-brown, teal crystal, moss green.
+ Style block L
```

`sl_cave_titan_b.png` — ออกท่า (ใช้รูปปรากฏเป็นภาพอ้างอิง)

```
The exact same creature as the reference image, same size, position and colours: the same titan, same angle, both fists raised high over its head at the peak of a two-handed ground slam, crystals blazing, dust falling from its arms. Palette: rock grey-brown, teal crystal, moss green.
+ Style block L
```

### ราชันกระดูก (1536×1536)

`sl_bone_king_a.png` — ปรากฏ

```
A giant skeletal king seated on a floating throne of fused bones: a tall iron crown, a ragged royal purple mantle, ribcage holding a core of cold blue soul-fire, long sceptre topped with a skull. Pose: seated, sceptre resting across his knees, head tilted down, regal and ominous. Palette: bone ivory, royal purple, cold blue fire.
+ Style block L
```

`sl_bone_king_b.png` — ออกท่า (ใช้รูปปรากฏเป็นภาพอ้างอิง)

```
The exact same creature as the reference image, same size, position and colours: the same king, same angle, standing from the throne with the sceptre raised high, three streams of blue soul-fire pouring from it down to the bottom of the frame. Palette: bone ivory, royal purple, cold blue fire.
+ Style block L
```

### เทพีจันทรา (1536×1536)

`sl_moon_goddess_a.png` — ปรากฏ

```
A serene moon goddess spirit, translucent silver-white, floating: long flowing hair that becomes moonlight, a crescent-moon diadem, layered robes like drifting cloud, a large pale full-moon disc behind her as a halo, small moon-moths around her. Pose: hands folded at her chest, eyes closed, calm. Palette: silver white, pale blue, soft gold.
+ Style block L
```

`sl_moon_goddess_b.png` — ออกท่า (ใช้รูปปรากฏเป็นภาพอ้างอิง)

```
The exact same creature as the reference image, same size, position and colours: the same goddess, same angle, arms opened wide and palms down, soft crescent-shaped lights falling from her hands towards the bottom of the frame. Palette: silver white, pale blue, soft gold.
+ Style block L
```

### คราเคน (1536×1536)

`sl_kraken_a.png` — ปรากฏ

```
A deep-sea kraken bursting up through a ring of dark water at the bottom of the frame: a huge domed head with one great amber eye, barnacled dark teal skin with pale suckers, six thick tentacles. Pose: head just risen, tentacles coiled close and low around it, water streaming off. Palette: deep teal, abyss blue, amber eye, pale suckers.
+ Style block L
```

`sl_kraken_b.png` — ออกท่า (ใช้รูปปรากฏเป็นภาพอ้างอิง)

```
The exact same creature as the reference image, same size, position and colours: the same kraken, same angle, three tentacles shot high and curling inward to grasp, the others slamming outward, spray everywhere. Palette: deep teal, abyss blue, amber eye, pale suckers.
+ Style block L
```

### ฟีนิกซ์น้อย (1536×1536)

`sl_phoenix_small_a.png` — ปรากฏ

```
A graceful young phoenix facing the viewer in flight: feathers of gold shading to scarlet at the tips, a long trailing tail of three flame plumes, a small crest, kind bright eyes, sparks drifting from its wings. Pose: wings folded in a gentle downward glide, tail streaming upward. Palette: gold, scarlet, warm white.
+ Style block L
```

`sl_phoenix_small_b.png` — ออกท่า (ใช้รูปปรากฏเป็นภาพอ้างอิง)

```
The exact same creature as the reference image, same size, position and colours: the same phoenix, same angle, wings thrown fully open in a blaze, a ring of warm golden rebirth fire expanding beneath it. Palette: gold, scarlet, warm white.
+ Style block L
```

### เงาตนเอง (1024×1536)

`sl_shadow_self_a.png` — ปรากฏ

```
A faceless knight-shaped shadow made of dark violet smoke with a crisp bright outline, generic full plate silhouette with a cape and a longsword, two white slit eyes, wisps peeling off its edges. It must read as a living silhouette, not a specific character. Pose: standing upright facing right, sword lowered, wisps rising. Palette: deep violet, black, white outline.
+ Style block L
```

`sl_shadow_self_b.png` — ออกท่า (ใช้รูปปรากฏเป็นภาพอ้างอิง)

```
The exact same creature as the reference image, same size, position and colours: the same shadow, same angle, mid-lunge with the sword thrust forward and the cape and smoke streaming back. Palette: deep violet, black, white outline.
+ Style block L
```

---

## D. มุมหน้าและหลัง ของกลุ่ม A และ B (15 ตัว, 30 รูป, 1024×1024) — ทำทีหลังได้

ใช้ในลานมุมเฉียง ซึ่งตัวละครหันได้ 4 ทิศ ใช้รูปยืนด้านข้างของตัวนั้นเป็นภาพอ้างอิงทุกครั้ง ท่าเดียวคือท่ายืนพร้อมสู้

- **มุมหน้า:** ตัวหันเฉียงเข้าหาผู้ชมไปทางขวาล่าง (three-quarter front view, facing down-right)
- **มุมหลัง:** ตัวหันเฉียงออกจากผู้ชมไปทางขวาบน (three-quarter back view, facing up-right)

**prompt มุมหน้า** (แทน `<ชื่อ>` ด้วยคำบรรยายตัวนั้นจากกลุ่ม A หรือ B):

```
The exact same character as the reference image, same size and colours, in a ready stance seen in three-quarter FRONT view from slightly above, body turned towards the viewer and to the lower right.
+ Style block S
```

**prompt มุมหลัง:**

```
The exact same character as the reference image, same size and colours, in a ready stance seen in three-quarter BACK view from slightly above, body turned away from the viewer towards the upper right, showing its back.
+ Style block S
```

ชื่อไฟล์:

| ตัว | มุมหน้า | มุมหลัง |
|---|---|---|
| หมาป่าทมิฬ | `sm_wolf_dark_front.png` | `sm_wolf_dark_back.png` |
| หมาป่าน้ำแข็ง | `sm_wolf_frost_front.png` | `sm_wolf_frost_back.png` |
| เหยี่ยวพายุ | `sm_storm_hawk_front.png` | `sm_storm_hawk_back.png` |
| โครงกระดูกพลธนู | `sm_bone_archer_front.png` | `sm_bone_archer_back.png` |
| อิมป์ไฟ | `sm_fire_imp_front.png` | `sm_fire_imp_back.png` |
| หุ่นไขลาน | `sm_clockwork_doll_front.png` | `sm_clockwork_doll_back.png` |
| โจรสลัดผี | `sm_ghost_pirate_front.png` | `sm_ghost_pirate_back.png` |
| ทหารโรมันวิญญาณ | `sm_spirit_legionary_front.png` | `sm_spirit_legionary_back.png` |
| หมีศิลา | `sm_stone_bear_front.png` | `sm_stone_bear_back.png` |
| โกเลมลาวา | `sm_lava_golem_front.png` | `sm_lava_golem_back.png` |
| อัศวินไร้หัวพันธะ | `sm_headless_rider_front.png` | `sm_headless_rider_back.png` |
| แม่มดหนองน้ำ | `sm_bog_witch_front.png` | `sm_bog_witch_back.png` |
| นักรบบรรพกาล | `sm_ancient_warrior_front.png` | `sm_ancient_warrior_back.png` |
| งูเก้าหัวน้อย | `sm_hydra_small_front.png` | `sm_hydra_small_back.png` |
| กัปตันเรือผี | `sm_ghost_captain_front.png` | `sm_ghost_captain_back.png` |

---

## หมายเหตุ

- ส่งกลุ่มไหนก่อนก็ได้ แนะนำลำดับ C → A → B → D เพราะกลุ่ม C ใช้ภาพตรง ๆ ได้ผลสวยที่สุดและเห็นผลเร็วสุด
- กลุ่ม A และ B เกมจะย่อภาพลงให้เข้ากับตัวอัศวินพิกเซลในสนาม และขยับตัวด้วยโค้ด (ขยับขึ้นลงตอนเดิน พุ่งตอนตี สลับเป็นรูปโจมตีตอนออกท่า) จึงมีแค่สองท่า การเดินจะไม่ละเอียดเท่าอัศวินที่มีหลายเฟรม
- ถ้ารูปยืนกับรูปโจมตีของตัวไหนออกมาไม่เหมือนกัน ส่งมาเฉพาะรูปยืนก็ได้ เกมจะใช้รูปยืนรูปเดียวแล้วขยับด้วยโค้ด
- ไททันถ้ำบรรพกาลต้องเป็นดีไซน์ใหม่ของเราเอง อย่าใส่ชื่อเกมหรือชื่อตัวละครของเกมอื่นลงใน prompt
