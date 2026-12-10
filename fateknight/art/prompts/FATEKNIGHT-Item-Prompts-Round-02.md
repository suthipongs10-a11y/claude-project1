# FATEKNIGHT — คำสั่งสร้างไอคอนอุปกรณ์ รอบ 2 (อุปกรณ์ชุดขยาย)

รวม **80 รูป**: ไอคอนอุปกรณ์ใหม่จากการขยายระบบอุปกรณ์ (อาวุธ 8 ประเภทใหม่ โล่ หมวก เกราะ รองเท้า แหวนแบบใหม่ และชื่อใหม่ของของชั้นลึก)

## กติกา

- พื้นใส (PNG โปร่ง) เหมือนชุดเทพอัศวิน ถ้าทำไม่ได้ใช้พื้นชมพูบานเย็น #FF00FF
- ไอคอนอุปกรณ์ให้สไตล์เดียวกับไอคอนเดิมในเกม (ดูภาพ `current_item_icons.png` ใน zip) ของชิ้นเดียว เห็นเต็ม ไม่มีตัวหนังสือ ขนาด 1024x1024
- ของ Tier สูงควรดูหรูและเรืองแสงมากขึ้นตามลำดับ (Tier I-II เรียบ, III-V ประดับ, VI-VIII ระดับตำนาน)
- ตั้งชื่อไฟล์ตามหัวข้อ รวมเป็น Zip เดียว ส่งมาในแชตได้เลย — วางไฟล์ไว้ที่ `art/item_src/` แล้วรัน `python3 art/item_pack.py` เกมจะเปลี่ยนจากรูปสำรองเป็นรูปจริงเอง
- ระหว่างที่ยังไม่มีรูป เกมใช้รูปสำรองตามตารางด้านล่าง (`missingItemArt()` ใน `game/src/ui/forgeArt.ts` แสดงรายการเดียวกัน)

**Style block (ต่อท้ายทุก prompt):**

```
Game UI asset, highly detailed painterly pixel-art illustration in an ornate gothic knightly style: dark navy steel, polished gold filigree, blue stained-glass inlays, small red heraldic banners with a white cross, warm rim light, crisp dark outline. Single subject only, fully visible and not cropped, centered with empty margin, transparent background (if transparency is not possible use a flat solid pure magenta #FF00FF background), no floor, no cast shadow, no scenery, no text, no watermark
```

---

## ตาราง: ไอเทม → ไฟล์ → รูปสำรองตอนนี้

| ไอเทม | ประเภท | ช่วง Tier | ไฟล์ | รูปสำรองตอนนี้ |
|---|---|---|---|---|
| ดาบคำสัตย์เงิน | ดาบ | Tier III-V (ชั้น 21-50) | `item_sword_oath.png` | `item_sword` |
| ดาบสุริยันพิทักษ์ | ดาบ | Tier VI-VIII (ชั้น 51 ขึ้นไป) | `item_sword_sun.png` | `item_sword` |
| ดาบใหญ่ผ่าเถ้า | ดาบสองมือ | Tier III-V (ชั้น 21-50) | `item_greatsword_ash.png` | `item_greatsword` |
| ดาบใหญ่บัลลังก์มังกร | ดาบสองมือ | Tier VI-VIII (ชั้น 51 ขึ้นไป) | `item_greatsword_dragon.png` | `item_greatsword` |
| ธนูกาดำ | ธนู | Tier III-V (ชั้น 21-50) | `item_bow_raven.png` | `item_bow` |
| ธนูรุ่งอรุณไกล | ธนู | Tier VI-VIII (ชั้น 51 ขึ้นไป) | `item_bow_dawn.png` | `item_bow` |
| คทาพิพากษา | คทา | Tier III-V (ชั้น 21-50) | `item_mace_judgement.png` | `item_mace` |
| คทาตะวันศักดิ์สิทธิ์ | คทา | Tier VI-VIII (ชั้น 51 ขึ้นไป) | `item_mace_sun.png` | `item_mace` |
| ไม้เท้าวิญญาณ | ไม้เท้า | Tier III-V (ชั้น 21-50) | `item_staff_soul.png` | `item_staff` |
| ไม้เท้าดวงดาว | ไม้เท้า | Tier VI-VIII (ชั้น 51 ขึ้นไป) | `item_staff_star.png` | `item_staff` |
| ทวนคำปฏิญาณ | หอก | Tier III-V (ชั้น 21-50) | `item_lance_vow.png` | `item_lance_dragonscale` |
| ง้าวจันทร์เสี้ยว | หอก | Tier VI-VIII (ชั้น 51 ขึ้นไป) | `item_glaive_moon.png` | `item_lance_dragonscale` |
| ขวานเขี้ยวหมาป่า | ขวานศึก | Tier I-II (ชั้น 1-20) | `item_axe_wolf.png` | `item_axe_hellfire` |
| ขวานผ่ากระดูก | ขวานศึก | Tier III-V (ชั้น 21-50) | `item_axe_bone.png` | `item_axe_hellfire` |
| ขวานทลายประตู | ขวานศึก | Tier VI-VIII (ชั้น 51 ขึ้นไป) | `item_axe_gate.png` | `item_axe_hellfire` |
| กริชเขี้ยวเงียบ | กริช | Tier I-II (ชั้น 1-20) | `item_dagger.png` | `item_sword_squire` |
| มีดสั้นนักล่า | กริช | Tier I-II (ชั้น 1-20) | `item_dagger_hunter.png` | `item_sword_squire` |
| กริชพิษจันทร์ | กริช | Tier III-V (ชั้น 21-50) | `item_dagger_venom.png` | `item_sword_squire` |
| กริชคู่สนธยา | กริช | Tier VI-VIII (ชั้น 51 ขึ้นไป) | `item_dagger_dusk.png` | `item_sword_squire` |
| คาตานะเหล็กพับ | คาตานะ | Tier I-II (ชั้น 1-20) | `item_katana.png` | `item_sword` |
| คาตานะซากุระ | คาตานะ | Tier III-V (ชั้น 21-50) | `item_katana_sakura.png` | `item_sword` |
| คาตานะอัสนีสวรรค์ | คาตานะ | Tier VI-VIII (ชั้น 51 ขึ้นไป) | `item_katana_thunder.png` | `item_sword` |
| ค้อนศึกเหล็ก | ค้อนศึก | Tier I-II (ชั้น 1-20) | `item_hammer.png` | `item_hammer_ancient` |
| ค้อนระฆัง | ค้อนศึก | Tier III-V (ชั้น 21-50) | `item_hammer_bell.png` | `item_hammer_ancient` |
| ค้อนทลายพิภพ | ค้อนศึก | Tier VI-VIII (ชั้น 51 ขึ้นไป) | `item_hammer_world.png` | `item_hammer_ancient` |
| คัมภีร์รูน | คัมภีร์/ลูกแก้ว | Tier I-II (ชั้น 1-20) | `item_tome.png` | `item_staff_oak` |
| ลูกแก้วนักพรต | คัมภีร์/ลูกแก้ว | Tier I-II (ชั้น 1-20) | `item_orb.png` | `item_staff_oak` |
| คัมภีร์จันทร์ลึกลับ | คัมภีร์/ลูกแก้ว | Tier III-V (ชั้น 21-50) | `item_tome_moon.png` | `item_staff_oak` |
| ดวงตาผู้หยั่งรู้ | คัมภีร์/ลูกแก้ว | Tier VI-VIII (ชั้น 51 ขึ้นไป) | `item_orb_oracle.png` | `item_staff_oak` |
| ปืนรูนจารึก | ปืน/หน้าไม้ | Tier III-V (ชั้น 21-50) | `item_gun_rune.png` | `item_crossbow` |
| ปืนใหญ่ถ่านเพลิง | ปืน/หน้าไม้ | Tier VI-VIII (ชั้น 51 ขึ้นไป) | `item_cannon_ember.png` | `item_crossbow` |
| สนับมือเหล็ก | สนับมือ/กรงเล็บ | Tier I-II (ชั้น 1-20) | `item_fist.png` | `item_mace_pilgrim` |
| กรงเล็บพยัคฆ์ | สนับมือ/กรงเล็บ | Tier III-V (ชั้น 21-50) | `item_claw_tiger.png` | `item_mace_pilgrim` |
| ถุงมือไททัน | สนับมือ/กรงเล็บ | Tier VI-VIII (ชั้น 51 ขึ้นไป) | `item_gauntlet_titan.png` | `item_mace_pilgrim` |
| เคียวเก็บเกี่ยว | เคียว | Tier I-II (ชั้น 1-20) | `item_scythe.png` | `item_halberd_steel` |
| เคียวยมทูต | เคียว | Tier III-V (ชั้น 21-50) | `item_scythe_reaper.png` | `item_halberd_steel` |
| เคียวเก็บเกี่ยวสุดท้าย | เคียว | Tier VI-VIII (ชั้น 51 ขึ้นไป) | `item_scythe_last.png` | `item_halberd_steel` |
| ตะบองโซ่ดาว | อาวุธโซ่ | Tier I-II (ชั้น 1-20) | `item_flail.png` | `item_mace_pilgrim` |
| ใบมีดโซ่ขด | อาวุธโซ่ | Tier III-V (ชั้น 21-50) | `item_chainblade.png` | `item_mace_pilgrim` |
| โซ่ตรวนอเวจี | อาวุธโซ่ | Tier VI-VIII (ชั้น 51 ขึ้นไป) | `item_chain_abyss.png` | `item_mace_pilgrim` |
| โล่ปราการ | โล่ | Tier III-V (ชั้น 21-50) | `item_shield_wall.png` | `item_shield` |
| โล่อีจิส | โล่ | Tier VI-VIII (ชั้น 51 ขึ้นไป) | `item_shield_aegis.png` | `item_shield` |
| โล่กลมหนังวัว | โล่กลม | Tier I-II (ชั้น 1-20) | `item_buckler.png` | `item_shield_oak` |
| โล่กลมทองเหลือง | โล่กลม | Tier III-V (ชั้น 21-50) | `item_buckler_brass.png` | `item_shield_oak` |
| โล่กลมจันทรา | โล่กลม | Tier VI-VIII (ชั้น 51 ขึ้นไป) | `item_buckler_moon.png` | `item_shield_oak` |
| โล่สลักยันต์ | โล่ยันต์ | Tier I-II (ชั้น 1-20) | `item_ward.png` | `item_shield` |
| โล่กระจกศักดิ์สิทธิ์ | โล่ยันต์ | Tier III-V (ชั้น 21-50) | `item_ward_mirror.png` | `item_shield` |
| โล่แสงอรุณ | โล่ยันต์ | Tier VI-VIII (ชั้น 51 ขึ้นไป) | `item_ward_dawn.png` | `item_shield` |
| หมวกอัศวินขนนก | หมวก | Tier III-V (ชั้น 21-50) | `item_helm_plume.png` | `item_helm` |
| หมวกราชสีห์ทอง | หมวก | Tier VI-VIII (ชั้น 51 ขึ้นไป) | `item_helm_lion.png` | `item_helm` |
| หมวกเหล็กหน้ากาก | หมวกเกราะ | Tier I-II (ชั้น 1-20) | `item_greathelm.png` | `item_helm` |
| หมวกเกราะป้อม | หมวกเกราะ | Tier III-V (ชั้น 21-50) | `item_greathelm_tower.png` | `item_helm` |
| หมวกมังกรดำ | หมวกเกราะ | Tier VI-VIII (ชั้น 51 ขึ้นไป) | `item_greathelm_dragon.png` | `item_helm` |
| รัดเกล้าเงิน | มงกุฎ | Tier I-II (ชั้น 1-20) | `item_circlet.png` | `item_hood` |
| มงกุฎเสียงสะท้อน | มงกุฎ | Tier III-V (ชั้น 21-50) | `item_crown_echo.png` | `item_hood` |
| มงกุฎดาราจักร | มงกุฎ | Tier VI-VIII (ชั้น 51 ขึ้นไป) | `item_crown_star.png` | `item_hood` |
| เกราะเหล็กแผ่น | เกราะ | Tier III-V (ชั้น 21-50) | `item_armor_plate.png` | `item_armor` |
| เกราะอัศวินสุริยัน | เกราะ | Tier VI-VIII (ชั้น 51 ขึ้นไป) | `item_armor_sun.png` | `item_armor` |
| เสื้อคลุมนักเวท | เสื้อคลุมเวท | Tier I-II (ชั้น 1-20) | `item_robe_mage.png` | `item_robe` |
| เสื้อคลุมดวงดาว | เสื้อคลุมเวท | Tier III-V (ชั้น 21-50) | `item_robe_star.png` | `item_robe` |
| อาภรณ์ผู้หยั่งรู้ | เสื้อคลุมเวท | Tier VI-VIII (ชั้น 51 ขึ้นไป) | `item_robe_oracle.png` | `item_robe` |
| เสื้อหนังนักล่า | เกราะเบา | Tier I-II (ชั้น 1-20) | `item_leather_hunter.png` | `item_armor_leather` |
| เสื้อหนังเงา | เกราะเบา | Tier III-V (ชั้น 21-50) | `item_leather_shadow.png` | `item_armor_leather` |
| เกราะเกล็ดไวเวิร์น | เกราะเบา | Tier VI-VIII (ชั้น 51 ขึ้นไป) | `item_leather_wyvern.png` | `item_armor_leather` |
| รองเท้าลมกรด | รองเท้า | Tier III-V (ชั้น 21-50) | `item_boots_wind.png` | `item_boots` |
| รองเท้าก้าวดารา | รองเท้า | Tier VI-VIII (ชั้น 51 ขึ้นไป) | `item_boots_star.png` | `item_boots` |
| สนับแข้งเหล็ก | สนับแข้ง | Tier I-II (ชั้น 1-20) | `item_greaves.png` | `item_boots` |
| สนับแข้งป้อมปราการ | สนับแข้ง | Tier III-V (ชั้น 21-50) | `item_greaves_fort.png` | `item_boots` |
| สนับแข้งมังกร | สนับแข้ง | Tier VI-VIII (ชั้น 51 ขึ้นไป) | `item_greaves_dragon.png` | `item_boots` |
| รองเท้าผู้แสวงบุญ | รองเท้าผ้า | Tier I-II (ชั้น 1-20) | `item_sandals.png` | `item_boots_travel` |
| รองเท้าเดินเมฆ | รองเท้าผ้า | Tier III-V (ชั้น 21-50) | `item_sandals_cloud.png` | `item_boots_travel` |
| รองเท้าบัวสวรรค์ | รองเท้าผ้า | Tier VI-VIII (ชั้น 51 ขึ้นไป) | `item_sandals_lotus.png` | `item_boots_travel` |
| แหวนจันทร์กลวง | แหวน | Tier III-V (ชั้น 21-50) | `item_ring_moon.png` | `item_ring` |
| แหวนโชคชะตา | แหวน | Tier VI-VIII (ชั้น 51 ขึ้นไป) | `item_ring_fate.png` | `item_ring` |
| แหวนเหล็กนักรบ | แหวนนักรบ | Tier I-II (ชั้น 1-20) | `item_band.png` | `item_ring_thorn` |
| แหวนเลือดสิงห์ | แหวนนักรบ | Tier III-V (ชั้น 21-50) | `item_band_lion.png` | `item_ring_thorn` |
| แหวนราชันย์ศึก | แหวนนักรบ | Tier VI-VIII (ชั้น 51 ขึ้นไป) | `item_band_warlord.png` | `item_ring_thorn` |
| แหวนตราปราชญ์ | แหวนตรา | Tier I-II (ชั้น 1-20) | `item_signet.png` | `item_ring_shadow` |
| แหวนอัญมณีเวท | แหวนตรา | Tier III-V (ชั้น 21-50) | `item_signet_gem.png` | `item_ring_shadow` |
| แหวนดวงตาสวรรค์ | แหวนตรา | Tier VI-VIII (ชั้น 51 ขึ้นไป) | `item_signet_heaven.png` | `item_ring_shadow` |

---

## Prompt ทีละรูป (1024x1024)

### `item_sword_oath.png` — ดาบคำสัตย์เงิน (ดาบ, Tier III-V (ชั้น 21-50))

```
An elegant knightly longsword with a bright silver blade engraved with oath runes, a gold crossguard shaped like clasped hands and a blue gem pommel. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_sword_sun.png` — ดาบสุริยันพิทักษ์ (ดาบ, Tier VI-VIII (ชั้น 51 ขึ้นไป))

```
A radiant holy longsword whose blade glows white-gold, a sunburst crossguard with gold rays, a blue stained-glass inlay in the fuller. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_greatsword_ash.png` — ดาบใหญ่ผ่าเถ้า (ดาบสองมือ, Tier III-V (ชั้น 21-50))

```
A huge ash-grey two-handed greatsword with a chipped heavy blade trailing embers and ash, blackened gold guard. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_greatsword_dragon.png` — ดาบใหญ่บัลลังก์มังกร (ดาบสองมือ, Tier VI-VIII (ชั้น 51 ขึ้นไป))

```
A colossal two-handed greatsword with a dragon-skull crossguard, crimson scale-patterned blade edge and a dragon-claw pommel holding a red gem. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_bow_raven.png` — ธนูกาดำ (ธนู, Tier III-V (ชั้น 21-50))

```
A black ravenwood longbow with raven-feather charms and silver tips shaped like raven heads, dark violet string. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_bow_dawn.png` — ธนูรุ่งอรุณไกล (ธนู, Tier VI-VIII (ชั้น 51 ขึ้นไป))

```
A tall ornate longbow of pale gold wood that glows like sunrise, sun-disc grip, a glowing golden arrow nocked. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_mace_judgement.png` — คทาพิพากษา (คทา, Tier III-V (ชั้น 21-50))

```
A heavy holy war mace with a winged gold head shaped like a stern judge's crown, blue stained-glass core, chain with a small scale of justice. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_mace_sun.png` — คทาตะวันศักดิ์สิทธิ์ (คทา, Tier VI-VIII (ชั้น 51 ขึ้นไป))

```
A gleaming gold sceptre-mace topped by a radiant sun disc with sharp rays, white light glowing from its centre. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_staff_soul.png` — ไม้เท้าวิญญาณ (ไม้เท้า, Tier III-V (ชั้น 21-50))

```
A pale bone-white staff topped by a cage holding a floating blue soul flame, ghostly wisps curling around it. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_staff_star.png` — ไม้เท้าดวงดาว (ไม้เท้า, Tier VI-VIII (ชั้น 51 ขึ้นไป))

```
A tall midnight-blue staff crowned with a ring of tiny orbiting stars around a bright star crystal, gold filigree. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_lance_vow.png` — ทวนคำปฏิญาณ (หอก, Tier III-V (ชั้น 21-50))

```
A very long knightly lance with a slim spear head, the shaft wrapped in white oath ribbons and a red cross pennant. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_glaive_moon.png` — ง้าวจันทร์เสี้ยว (หอก, Tier VI-VIII (ชั้น 51 ขึ้นไป))

```
A polearm glaive with a large silver crescent-moon blade, navy shaft with gold bands, faint moonlight glow. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_axe_wolf.png` — ขวานเขี้ยวหมาป่า (ขวานศึก, Tier I-II (ชั้น 1-20))

```
A one-headed war axe whose blade is shaped like a snarling wolf head, grey fur wrapped around the haft. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_axe_bone.png` — ขวานผ่ากระดูก (ขวานศึก, Tier III-V (ชั้น 21-50))

```
A brutal great axe with a blade carved from a giant bone and an iron edge, leather and teeth bindings. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_axe_gate.png` — ขวานทลายประตู (ขวานศึก, Tier VI-VIII (ชั้น 51 ขึ้นไป))

```
An enormous double-bitted siege axe with a heavy iron blade studded with rivets, gold reinforcement bands, built to smash gates. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_dagger.png` — กริชเขี้ยวเงียบ (กริช, Tier I-II (ชั้น 1-20))

```
A slim black-steel dagger with a curved fang-shaped blade and a dark leather grip, silent assassin style. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_dagger_hunter.png` — มีดสั้นนักล่า (กริช, Tier I-II (ชั้น 1-20))

```
A practical hunter's short knife with a broad steel blade, antler handle and leather sheath strap. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_dagger_venom.png` — กริชพิษจันทร์ (กริช, Tier III-V (ชั้น 21-50))

```
A wavy-bladed dagger dripping glowing green venom, a moon-shaped silver guard and purple wrapped grip. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_dagger_dusk.png` — กริชคู่สนธยา (กริช, Tier VI-VIII (ชั้น 51 ขึ้นไป))

```
A matched pair of twin daggers with dusk-purple blades fading to orange at the edges, crossed in an X. Item icon, single object, a pair, side by side.
+ Style block
```

### `item_katana.png` — คาตานะเหล็กพับ (คาตานะ, Tier I-II (ชั้น 1-20))

```
A Japanese katana with a folded-steel blade showing a wavy temper line, black-and-gold tsuba and dark blue wrapped hilt, blade pointing up-right. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_katana_sakura.png` — คาตานะซากุระ (คาตานะ, Tier III-V (ชั้น 21-50))

```
A katana with a pale pink blade and drifting cherry-blossom petals, a flower-shaped gold tsuba and white wrapped hilt. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_katana_thunder.png` — คาตานะอัสนีสวรรค์ (คาตานะ, Tier VI-VIII (ชั้น 51 ขึ้นไป))

```
A katana crackling with blue-white lightning along its blade, a storm-cloud tsuba and gold-wrapped hilt. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_hammer.png` — ค้อนศึกเหล็ก (ค้อนศึก, Tier I-II (ชั้น 1-20))

```
A two-handed iron war hammer with a heavy square head, spike on the back and leather-wrapped long haft. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_hammer_bell.png` — ค้อนระฆัง (ค้อนศึก, Tier III-V (ชั้น 21-50))

```
A massive war hammer whose head is a bronze church bell banded with gold, chain and red cross pennant. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_hammer_world.png` — ค้อนทลายพิภพ (ค้อนศึก, Tier VI-VIII (ชั้น 51 ขึ้นไป))

```
A titanic war hammer with a head of cracked dark stone glowing with molten orange fissures, gold runes on the haft. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_tome.png` — คัมภีร์รูน (คัมภีร์/ลูกแก้ว, Tier I-II (ชั้น 1-20))

```
A thick spellbook bound in navy leather with gold corner guards and a glowing blue rune on the cover, slightly open with floating pages. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_orb.png` — ลูกแก้วนักพรต (คัมภีร์/ลูกแก้ว, Tier I-II (ชั้น 1-20))

```
A clear crystal orb with a swirling blue mist inside, held in a gold claw stand, small and handheld. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_tome_moon.png` — คัมภีร์จันทร์ลึกลับ (คัมภีร์/ลูกแก้ว, Tier III-V (ชั้น 21-50))

```
A mysterious silver-bound grimoire with a crescent-moon clasp and glowing violet moon runes, pages fluttering open. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_orb_oracle.png` — ดวงตาผู้หยั่งรู้ (คัมภีร์/ลูกแก้ว, Tier VI-VIII (ชั้น 51 ขึ้นไป))

```
A floating golden orb shaped like an all-seeing eye with a blue iris, ornate gold rings orbiting it. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_gun_rune.png` — ปืนรูนจารึก (ปืน/หน้าไม้, Tier III-V (ชั้น 21-50))

```
A long rune rifle with a dark wooden stock, brass barrel engraved with glowing blue runes, gothic gold fittings. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_cannon_ember.png` — ปืนใหญ่ถ่านเพลิง (ปืน/หน้าไม้, Tier VI-VIII (ชั้น 51 ขึ้นไป))

```
A short hand cannon of black iron with a flared muzzle glowing with embers, gold dragon ornament, carried on a strap. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_fist.png` — สนับมือเหล็ก (สนับมือ/กรงเล็บ, Tier I-II (ชั้น 1-20))

```
A pair of iron knuckle gauntlets with studded fists and navy leather cuffs, side by side. Item icon, single object, a pair, side by side.
+ Style block
```

### `item_claw_tiger.png` — กรงเล็บพยัคฆ์ (สนับมือ/กรงเล็บ, Tier III-V (ชั้น 21-50))

```
A tiger-claw gauntlet with three long curved steel claws, orange-and-black striped leather and a gold tiger head on the back. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_gauntlet_titan.png` — ถุงมือไททัน (สนับมือ/กรงเล็บ, Tier VI-VIII (ชั้น 51 ขึ้นไป))

```
A huge armored titan gauntlet of dark steel and gold plates with glowing blue joints, a clenched fist. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_scythe.png` — เคียวเก็บเกี่ยว (เคียว, Tier I-II (ชั้น 1-20))

```
A farmer's war scythe with a long curved iron blade and a worn wooden snath, simple and grim. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_scythe_reaper.png` — เคียวยมทูต (เคียว, Tier III-V (ชั้น 21-50))

```
A reaper's black scythe with a long jagged dark blade, skull ornament at the joint and a tattered black ribbon. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_scythe_last.png` — เคียวเก็บเกี่ยวสุดท้าย (เคียว, Tier VI-VIII (ชั้น 51 ขึ้นไป))

```
A grand ornate scythe with a pale crescent blade glowing faint blue-white, gold filigree shaft and hourglass ornament. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_flail.png` — ตะบองโซ่ดาว (อาวุธโซ่, Tier I-II (ชั้น 1-20))

```
A knight's flail: short handle, iron chain and a spiked star-shaped iron ball. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_chainblade.png` — ใบมีดโซ่ขด (อาวุธโซ่, Tier III-V (ชั้น 21-50))

```
A coiled chain-blade: a sickle blade attached to a long coiled iron chain wrapped in a loop. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_chain_abyss.png` — โซ่ตรวนอเวจี (อาวุธโซ่, Tier VI-VIII (ชั้น 51 ขึ้นไป))

```
Heavy black shackle chains glowing with violet abyss fire, ending in a hooked spike, coiled in a loop. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_shield_wall.png` — โล่ปราการ (โล่, Tier III-V (ชั้น 21-50))

```
A tall rectangular tower shield of dark steel with gold rim and a stone-wall emblem, red cross banner hanging. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_shield_aegis.png` — โล่อีจิส (โล่, Tier VI-VIII (ชั้น 51 ขึ้นไป))

```
A legendary round-topped kite shield of polished gold and navy with a radiant sun-and-wings emblem, blue gem centre. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_buckler.png` — โล่กลมหนังวัว (โล่กลม, Tier I-II (ชั้น 1-20))

```
A small round buckler of hardened cowhide stretched on a wooden frame with an iron boss. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_buckler_brass.png` — โล่กลมทองเหลือง (โล่กลม, Tier III-V (ชั้น 21-50))

```
A small round brass buckler with concentric rings, a spiked boss and engraved knot patterns. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_buckler_moon.png` — โล่กลมจันทรา (โล่กลม, Tier VI-VIII (ชั้น 51 ขึ้นไป))

```
A small round silver buckler shaped like a full moon with a crescent emblem and soft blue glow. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_ward.png` — โล่สลักยันต์ (โล่ยันต์, Tier I-II (ชั้น 1-20))

```
A heater shield painted with glowing protective sigils and talisman paper strips hanging from it. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_ward_mirror.png` — โล่กระจกศักดิ์สิทธิ์ (โล่ยันต์, Tier III-V (ชั้น 21-50))

```
A shield whose face is a polished holy mirror reflecting light, framed in gold filigree with stained-glass edges. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_ward_dawn.png` — โล่แสงอรุณ (โล่ยันต์, Tier VI-VIII (ชั้น 51 ขึ้นไป))

```
A shield shining with dawn light: white-gold face with a rising-sun emblem and rays spreading to the rim. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_helm_plume.png` — หมวกอัศวินขนนก (หมวก, Tier III-V (ชั้น 21-50))

```
A knight's visored helmet of navy steel with a tall white-and-red feather plume and gold trim. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_helm_lion.png` — หมวกราชสีห์ทอง (หมวก, Tier VI-VIII (ชั้น 51 ขึ้นไป))

```
An ornate gold helmet shaped like a roaring lion's head with a mane-like crest. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_greathelm.png` — หมวกเหล็กหน้ากาก (หมวกเกราะ, Tier I-II (ชั้น 1-20))

```
A closed iron great helm with a cross-shaped visor slit and riveted plates. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_greathelm_tower.png` — หมวกเกราะป้อม (หมวกเกราะ, Tier III-V (ชั้น 21-50))

```
A massive fortress-like great helm with battlement ridges on top and thick steel plates. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_greathelm_dragon.png` — หมวกมังกรดำ (หมวกเกราะ, Tier VI-VIII (ชั้น 51 ขึ้นไป))

```
A black dragon helm with horns sweeping back, scaled plates and glowing red eye slits. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_circlet.png` — รัดเกล้าเงิน (มงกุฎ, Tier I-II (ชั้น 1-20))

```
A slender silver circlet with a small blue gem at the front, delicate leaf engravings. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_crown_echo.png` — มงกุฎเสียงสะท้อน (มงกุฎ, Tier III-V (ชั้น 21-50))

```
A silver crown with ring-shaped points that emit faint ghostly echo ripples of blue light. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_crown_star.png` — มงกุฎดาราจักร (มงกุฎ, Tier VI-VIII (ชั้น 51 ขึ้นไป))

```
A crown of dark blue metal with star-shaped points and a swirling galaxy gem at the front. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_armor_plate.png` — เกราะเหล็กแผ่น (เกราะ, Tier III-V (ชั้น 21-50))

```
A heavy steel plate cuirass with pauldrons, riveted plates and a red cross tabard. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_armor_sun.png` — เกราะอัศวินสุริยัน (เกราะ, Tier VI-VIII (ชั้น 51 ขึ้นไป))

```
A gleaming white-gold plate armour chest piece with a sunburst emblem and blue stained-glass inlays. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_robe_mage.png` — เสื้อคลุมนักเวท (เสื้อคลุมเวท, Tier I-II (ชั้น 1-20))

```
A navy mage robe with a high collar, gold rune embroidery and a rope belt with a small pouch. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_robe_star.png` — เสื้อคลุมดวงดาว (เสื้อคลุมเวท, Tier III-V (ชั้น 21-50))

```
A deep-blue robe embroidered with silver constellations that softly glow. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_robe_oracle.png` — อาภรณ์ผู้หยั่งรู้ (เสื้อคลุมเวท, Tier VI-VIII (ชั้น 51 ขึ้นไป))

```
A flowing white-and-gold oracle robe with an eye emblem on the chest and floating golden thread. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_leather_hunter.png` — เสื้อหนังนักล่า (เกราะเบา, Tier I-II (ชั้น 1-20))

```
A hunter's green-brown leather jerkin with straps, fur collar and quiver strap. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_leather_shadow.png` — เสื้อหนังเงา (เกราะเบา, Tier III-V (ชั้น 21-50))

```
A sleek black leather armour with a hood and violet trim, light and silent. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_leather_wyvern.png` — เกราะเกล็ดไวเวิร์น (เกราะเบา, Tier VI-VIII (ชั้น 51 ขึ้นไป))

```
A light armour of green wyvern scales over leather, with spiky shoulder scales. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_boots_wind.png` — รองเท้าลมกรด (รองเท้า, Tier III-V (ชั้น 21-50))

```
A pair of light leather boots with small white wings at the ankles and swirling wind lines. Item icon, single object, a pair, side by side.
+ Style block
```

### `item_boots_star.png` — รองเท้าก้าวดารา (รองเท้า, Tier VI-VIII (ชั้น 51 ขึ้นไป))

```
A pair of navy armoured boots with silver star patterns and faint starlight trailing from the soles. Item icon, single object, a pair, side by side.
+ Style block
```

### `item_greaves.png` — สนับแข้งเหล็ก (สนับแข้ง, Tier I-II (ชั้น 1-20))

```
A pair of plain iron greaves (shin guards) with leather straps, side by side. Item icon, single object, a pair, side by side.
+ Style block
```

### `item_greaves_fort.png` — สนับแข้งป้อมปราการ (สนับแข้ง, Tier III-V (ชั้น 21-50))

```
A pair of heavy fortress greaves of thick steel with gold rivets and knee guards shaped like towers. Item icon, single object, a pair, side by side.
+ Style block
```

### `item_greaves_dragon.png` — สนับแข้งมังกร (สนับแข้ง, Tier VI-VIII (ชั้น 51 ขึ้นไป))

```
A pair of dragon-scale greaves with claw-shaped toe caps and red scale plates. Item icon, single object, a pair, side by side.
+ Style block
```

### `item_sandals.png` — รองเท้าผู้แสวงบุญ (รองเท้าผ้า, Tier I-II (ชั้น 1-20))

```
A pair of simple pilgrim sandals of leather and rope with a small prayer bead charm. Item icon, single object, a pair, side by side.
+ Style block
```

### `item_sandals_cloud.png` — รองเท้าเดินเมฆ (รองเท้าผ้า, Tier III-V (ชั้น 21-50))

```
A pair of soft white cloth shoes resting on small swirling clouds. Item icon, single object, a pair, side by side.
+ Style block
```

### `item_sandals_lotus.png` — รองเท้าบัวสวรรค์ (รองเท้าผ้า, Tier VI-VIII (ชั้น 51 ขึ้นไป))

```
A pair of elegant celestial shoes with lotus-petal toes in pink and gold. Item icon, single object, a pair, side by side.
+ Style block
```

### `item_ring_moon.png` — แหวนจันทร์กลวง (แหวน, Tier III-V (ชั้น 21-50))

```
A silver ring set with a hollow crescent-moon frame around a pale blue glowing stone. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_ring_fate.png` — แหวนโชคชะตา (แหวน, Tier VI-VIII (ชั้น 51 ขึ้นไป))

```
A gold ring with a small spinning wheel of fate set with three tiny gems. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_band.png` — แหวนเหล็กนักรบ (แหวนนักรบ, Tier I-II (ชั้น 1-20))

```
A thick plain iron warrior's band with hammered texture. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_band_lion.png` — แหวนเลือดสิงห์ (แหวนนักรบ, Tier III-V (ชั้น 21-50))

```
A heavy gold ring with a lion head holding a blood-red ruby in its jaws. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_band_warlord.png` — แหวนราชันย์ศึก (แหวนนักรบ, Tier VI-VIII (ชั้น 51 ขึ้นไป))

```
A massive warlord ring of dark steel and gold shaped like a crown with crossed swords. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_signet.png` — แหวนตราปราชญ์ (แหวนตรา, Tier I-II (ชั้น 1-20))

```
A silver signet ring with an engraved owl seal of a scholar. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_signet_gem.png` — แหวนอัญมณีเวท (แหวนตรา, Tier III-V (ชั้น 21-50))

```
A gold ring set with a faceted glowing violet arcane gem and tiny rune engravings. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```

### `item_signet_heaven.png` — แหวนดวงตาสวรรค์ (แหวนตรา, Tier VI-VIII (ชั้น 51 ขึ้นไป))

```
A white-gold ring with an eye-shaped sapphire that glows like the sky. Item icon, single object, diagonal composition filling most of the square.
+ Style block
```
