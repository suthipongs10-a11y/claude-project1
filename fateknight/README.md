# FATEKNIGHT: Tower of Soul — โฟลเดอร์งานเกม

แยกจากงานคลิป YouTube ในโฟลเดอร์ `projects/` โดยสิ้นเชิง

```
fateknight/
  docs/GDD_v1.0_TH.docx   # GDD ต้นฉบับ (RRStudioGame, 8 ธ.ค. 2026)
  docs/GDD_v1.0_TH.md     # แปลงเป็น markdown ไว้ค้น/อ้างอิง
  docs/TECH.md            # stack ที่เลือก (TypeScript + Phaser 4 + Electron/Steam) + โครงสร้างโค้ด + คำสั่ง
  art/                    # pixel-art generator (Python) → game/public/assets
  game/                   # ตัวเกม (Vite + Phaser 4 + TypeScript)
  README.md               # ไฟล์นี้: สรุปความเข้าใจ + checkpoint
```

## Checkpoint 7 — คลาสใหม่ 6 คลาส (รวม 12) + ระบบดึงศัตรู (P2 ส่วนที่สอง, 9 ธ.ค. 2026)

- อัศวินดาบคู่ (Tempest), อัศวินอีจิส (Aegis Bastion), อัศวินหน้าไม้ (Bolt Storm), อัศวินเซราฟ (Seraph Choir),
  อัศวินอาคม (Starfall + เผาไหม้), อัศวินมรณะ (Requiem ดูดเลือด + อ่อนแรง) พร้อม sprite, สกิล และท่าไม้ตายมีเอฟเฟกต์ของตัวเอง
- ตระกูล guardian **ดึงความสนใจศัตรู** (taunt) ทำให้ตัวโจมตีแนวหน้ารอดจากบอสมากขึ้น (จำลอง: รอด 2/16 → 15/16)
- ปรับ balance อัศวินดาบคู่ให้แรงขึ้น; ข้อความอัญเชิญ x10 เมื่อค่ายมีที่ว่างไม่พอบอกจำนวนช่องที่ต้องการชัดเจน
- เอฟเฟกต์จากรูปเปลี่ยนเป็น WebP 512px ลดขนาดเกมเหลือ ~1.9 MB (gzip)

## Checkpoint 6 — ฉากหอคอย + ชั้น 6–10 + Briar Warden + Synergy (P2 ส่วนแรก, 9 ธ.ค. 2026)

- ฉากต่อสู้ในหอคอย (`art/tower_bg.py`): ห้องโถงหิน ชั้น 1–4 • ห้องโถงที่ป่ากลืน (รากไม้/ตะไคร่/แสงสปอร์) ชั้น 6–9 • ดาดฟ้าหอคอยใต้จันทร์เต็มดวง (ชั้นบอส 5 และ 10)
- หอคอยยาว 10 ชั้นตาม GDD บท 15: 6 อีลิต • 7 เหตุการณ์ • 8 ปกติ/อีลิต • 9 จุดพัก + ดูข้อมูลบอสล่วงหน้า • 10 บอสใหญ่
- ชั้น 5 ล้ม Thorn Knight แล้วตั้ง **แคมป์**: ฟื้น HP 25% และกลับฐานฟรี (ของเข้าคลังทั้งหมด) หรือปีนต่อ
- ศัตรูใหม่ 4 ตัว: หมาป่าหนามพิษ, หมอผีสปอร์ (พิษทั้งทีม), ดรูอิดตะไคร่ (ฮีลศัตรู), ทหารยามหนาม (บังเพื่อน + รากรัดให้ช้า)
- บอส **Briar Warden**: ท่าเตือนก่อนใช้ หมุนเวียน 3 ท่า (Briar Cleave / Root Snare / Thorn Lance) และ phase ที่ HP 60% / 30% (Briar Bloom พิษทั้งทีม แล้วออกท่าถี่ขึ้น)
- **Synergy ตระกูล** (GDD บท 12) ที่ 2 / 3 / 5 ตัว ทั้ง 6 ตระกูล แสดงในหน้าจัดทัพ
- รางวัลพิชิตครั้งแรกแยกตามบอส
- Balance (จำลองผู้เล่นปีนต่อเนื่อง 12 seed): พิชิต Briar Warden ครั้งแรกส่วนใหญ่ใน run ที่ 3–6, ช้าสุด run ที่ 10, มี 1 seed ที่ทีมล้มที่ชั้น 5 แล้วไม่ฟื้น

## Checkpoint 5 — เอฟเฟกต์จากรูปที่สร้างเอง ชุดแรก (9 ธ.ค. 2026)

- นำเข้ารูป 11 ภาพ (พื้นดำ) ผ่าน `art/vfx_import.py`: ครอปตามเนื้อภาพ กดสีดำให้สนิท ย่อด้านยาว 512px บันทึกเป็น WebP → `game/public/assets/vfx/`
  ต้นฉบับเก็บใน `art/vfx_src/`; ในเกมวาดแบบ additive (สีดำหายไป เหลือแต่แสง)
- อัศวินดาบ: สิงโตเพลิงปรากฏหลังผู้ใช้พร้อมออร่าไฟ → กระโจนพร้อมทางไฟ → ระเบิดเพลิงใส่เป้า + จอสั่น
- อัศวินรูน: ออร่าทอง → มังกรทองทะยานขึ้นฟ้าหายไป → วงเตือนบนพื้น → มังกรพุ่งดิ่งหัวลงกระแทกกลางกลุ่มศัตรู → ระเบิดทอง + จอสั่นแรง + แฟลช
- อัศวินทมิฬ: รอยแยกเรืองบนพื้นเตือนก่อน → ดาบเพลิงโลกันตร์ลอยลงจากฟ้า สั่น แล้วปักลงพื้น → พื้นแยก + ระเบิดไฟ + เศษหิน
- พาลาดิน: ใช้ออร่าทองวงใหญ่กลางทีมแทนมังกรแบบวาดโค้ด

## Checkpoint 4 — วงจร meta P1 ตาม GDD (9 ธ.ค. 2026)

- **ฐาน (Citadel)** UI ภาษาไทย 5 แท็บ: หอคอย (จัดทัพ 5 ช่อง), อัญเชิญ, ค่ายอัศวิน, ช่างตีเหล็ก, สุสาน — เซฟอัตโนมัติใน browser
- **อัญเชิญ** x1/x10 อัตรา 8 ระดับตาม GDD, pity 20 → มหากาพย์, 60 → ตำนาน
- **ค่ายอัศวิน**: ฝึกด้วยคริสตัล EXP (เลเวลสูงสุด 30), อุปกรณ์ 6 ช่อง (มือหลัก/รอง/หัว/เกราะ/รองเท้า/แหวน) มี affix,
  **Fate Tree** 6 สาย × 4 node (แต้ม = 1 + เลเวล/5, รีเซ็ตครั้งแรกฟรี), ประวัติอัศวิน, ปลดประจำการ
- **ช่างตีเหล็ก**: ตีบวก +1..+5 (+10%/ขั้น ไม่มีแตก), ย่อยของเป็นแร่
- **หอคอยแบบแผนที่**: ชั้น 1 สู้ • ชั้น 2 สู้/เหตุการณ์/อีลิต • ชั้น 3 สู้/อีลิต • ชั้น 4 พัก/พ่อค้า/เหตุการณ์ • ชั้น 5 บอส
  เหตุการณ์ 5 แบบ, ของที่หาได้ต้องกลับฐานถึงเข้าคลัง, ถอนตัวใช้ Recall Seal หรือเสีย 30%
- **ตายแล้วตายเลย**: อุปกรณ์ผู้ตายเป็น cache กู้คืนได้ภายใน 3 run, ได้ Legacy Soul ไปวิจัย 4 หัวข้อที่สุสาน,
  บาดเจ็บ/สาหัส รักษาด้วยทองที่ค่าย, ทีมล้มหมดได้ชุดช่วยเหลือ
- Balance: ชั้น 1–3 ผ่อนให้มือใหม่; จำลอง 40 seed: อัญเชิญ 2 + ฝึก = ผ่านบอส 40/40, ใช้แค่ 3 ตัวเริ่มต้นไม่ฝึก = ไปได้ ~2 ชั้น
- ยังไม่ทำ (GDD ภายหลัง): กระดานภารกิจ, expedition, อัญเชิญขั้นสูง, อัปเกรดอาคาร, evolution/mastery, คลาสและชั้นเพิ่ม,
  เอฟเฟกต์จากรูปที่ผู้ใช้สร้าง (prompt อยู่ใน `fateknight_image_prompts.zip`)

## Checkpoint 3 — เอฟเฟกต์เรืองแสง + สัตว์อัญเชิญ (9 ธ.ค. 2026)

- แก้บั๊กสายประชิดวิ่งชนแต่ไม่ตี: ตอนสกิลพร้อมแต่เป้าของสกิลอยู่ไกล ยูนิตจะเดินหาเป้านั้นแทนการตีตัวที่อยู่ตรงหน้า
  ตอนนี้ตีตัวที่กำลังสู้อยู่แทน และระยะตีประชิดคิดแนวนอนเป็นหลัก; สายยิงเดินเข้าหาถ้าไม่มีเป้าในระยะ
- เอฟเฟกต์ชุดใหม่ `art/glow.py`: ภาพแสงนุ่มบนพื้นดำ วาดด้วย additive blend ทับตัวละคร pixel art
  (แสงฟุ้ง, ดาวประกาย, วงช็อก, ดาบแสง, เสาแสง, วงเวทหมุน, ลูกไฟ, เปลวไฟ, อนุภาค)
- ท่าไม้ตายเรียกสัตว์/อาวุธวิญญาณ ลงจังหวะดาเมจพอดี (ultimate wind-up 0.95 วิ):
  อัศวินดาบ = สิงโตทองคำกระโจน, อัศวินรูน = มังกรไฟพุ่งผ่านศัตรู, พาลาดิน = มังกรทองวนรอบทีม + เสาแสงฮีล,
  อัศวินทมิฬ = ดาบมืดยักษ์ตกจากฟ้า, อัศวินธนู = ฝนธนูทอง, อัศวินโล่ = วงเวทโล่ทองทุกคน
- Balance (จำลอง 30 run เต็ม): ฟื้น HP ระหว่างชั้น 35%, บอสสู้ ~40-65 วิ

## Checkpoint 2 — ต่อสู้แบบ real-time (9 ธ.ค. 2026)

ตามคำขอเจ้าของเกม: เปลี่ยนจากเทิร์นเบส (GDD บท 11) เป็น auto-battle แบบ real-time
- Engine ใหม่ใน `game/src/core/battle.ts`: tick คงที่ 60 Hz, deterministic (seed เดิม = ผลเดิม), save/resume จาก JSON ได้
- ยูนิตวิ่งเข้าหาเป้า, ล้อมเป้าแบบกระจายตำแหน่ง, ธนู/เวทยิงกระสุนจริงจากระยะไกล, โดนตีกระเด็น
- ใช้สกิลเองเมื่อ cooldown พร้อม, ultimate เมื่อพลังเต็ม (มี cut-in สโลว์โมชัน + ชื่อสกิล)
- บอส Thorn Knight: เตือนพื้นแดงก่อนพุ่งชาร์จ, rage หลัง 45 วิ
- FX ใหม่: ฝุ่นวิ่ง, พิษ, บัฟ, กรงเล็บ, shockwave, impact, เสาแสง, วงเวท, dark slash, ไฟ, aura ultimate;
  hit-stop + กล้องสั่นเมื่อตีหนัก, ตัวเลขดาเมจเด้ง, afterimage ตอนพุ่ง
- ปุ่มความเร็ว x1/x2/x3 + หยุด (คีย์ 1/2/3/Space)
- Deploy: https://fateknight.pages.dev

## Checkpoint 1 — P0/P1 battle prototype (8 ธ.ค. 2026)

เสร็จแล้ว:
- Stack: TypeScript + Phaser 4 + Vite; แพ็ก Steam ด้วย Electron + steamworks.js ในเฟส P6 (ดู docs/TECH.md)
- Pixel art generator: อัศวิน 6 คลาส (K001/K003/K021/K031/K062/K042), ศัตรู 4 แบบ, บอส Thorn Knight,
  ฉาก Whispering Woods, FX 7 ชุด; ทุกตัวมี idle/walk/attack/hit/guard/death
- BattleEngine deterministic ตาม GDD บท 11-14: initiative, energy/ultimate, cooldown, สูตรความเสียหาย/hit/crit,
  barrier, guard/intercept, poison/slow/mark/weaken, intent ศัตรู, boss pattern + rage, Death's Door, Fallen
- Tests ผ่าน: 100 seeded encounters ไม่ crash, replay hash ตรงกัน, resume จาก JSON กลางศึกได้ผลเดิม
- Mini-run 5 ชั้น: HP ต่อเนื่องระหว่างชั้น, ตายถาวร, สุสานอัศวิน, save/resume ใน localStorage
- Balance: ค่า GDD ดิบง่ายเกิน (ชนะ 100% ใน 2-5 รอบ) → เพิ่มตัวคูณ TUNE ใน battle.ts
  ผลปัจจุบัน: Lv.3 ชั้น 1 ≈ 4 รอบ, บอสชั้น 5 ≈ 12 รอบ เสียอัศวินเฉลี่ย ~1 ตัว

ถัดไป (P1 ที่เหลือตามภาคผนวก C): หน้าอัญเชิญ (กาชา + pity + odds), ฐาน Citadel (ฝึก/อุปกรณ์),
แผนที่หอคอยเลือก node + camp/ถอนตัว, Legacy Soul, recovery cache, manual override/target ในศึก, เสียง

## สรุปความเข้าใจ GDD (Checkpoint 0)

**เกมคืออะไร:** Dark fantasy Gacha Roguelite RPG บน Steam/PC เล่นออฟไลน์คนเดียว
ผู้เล่นเป็น "Keeper of the Last Oath" ไม่ได้เล่นเป็นอัศวินคนเดียว แต่คุมแท่นอัญเชิญ
สุ่มอัศวินจากวิญญาณ ปั้น จัดทีม 5 ตัว แล้วส่งขึ้นหอคอย Soulspire 100 ชั้น
อัศวินที่ตายแล้วตายถาวร แต่ความก้าวหน้าของบัญชียังอยู่ (ฐาน มรดก Codex สุสาน)
ขายขาดราว $9.99–14.99 ไม่มีกาชาเงินจริง ไม่มี PvP ไม่มี daily/stamina

**Core loop:** Summon → ดู Trait/Growth → Train → Equip → จัดทีม (หน้า 2/หลัง 3) →
ขึ้นหอคอย (เลือก node: battle/elite/event/shop/rest) → ถอนตัวที่ camp ทุก 5 ชั้นหรือใช้ Recall Seal →
กลับ Citadel → Evolve → วนใหม่ ถ้าตาย: Fallen → Legacy Soul → สร้างทีมรุ่นถัดไป
1 session = 15–35 นาที (5–10 ชั้น)

**ระบบหลัก:**
| ระบบ | ใจความ |
|---|---|
| กาชา | 8 rarity (Common 40% … Primordial 0.05%), Shard 100/ครั้ง, pity 20→Epic, 60→Legendary, เปิดดู odds ได้ |
| ค่าสถานะ | STR VIT DEF AGI INT WIS DEX LUK + Growth D–S แยกจาก rarity (Common เกรด S ต้องแข่งได้) |
| ธาตุ | Fire>Wind>Earth>Water>Fire (+20%/−15%), Light↔Dark +15% |
| เลเวล/ยศ | Lv 1–100, 10 ยศ, Fate Point ทุก 5 เลเวล, Fate Tree 6 สาย |
| วิวัฒนาการ | Base → Ascension I (Lv20) → II (Lv40) → Awakening (Lv70), มีเส้นทางลับตามเงื่อนไขการเล่น |
| อุปกรณ์ | 12 ช่อง, ตีบวก +1~+15 สำเร็จ 100% (ไม่แตก), รูน 12 สาย, ของต้องสาปแจ้งผลก่อนสวม |
| ต่อสู้ | Auto turn-based แบบ deterministic, initiative = Speed, Energy 0–100 → Ultimate, เปลี่ยน AI/target/manual override ได้, ศัตรูโชว์ intent ล่วงหน้า |
| ความตาย | Healthy→Injured→Severe→Fallen, Death's Door 1 ครั้ง/run (HP เหลือ 1), ของติดตัวเข้า recovery cache กู้ได้ 3 run |
| หอคอย | 10 ภูมิภาค × 10 ชั้น, mini-boss ชั้น 5, boss ชั้น 10 + checkpoint, โครงชั้นตายตัว + seeded generation |
| ฐาน | 12 อาคาร Lv1–5 ไม่มีเวลารอจริง |
| เนื้อเรื่อง | อาณาจักร Veyr, ตราประทับ 6 ชิ้น, ศัตรูหลัก Hollow Regent, 3 องก์ หลายฉากจบ |

**เทคนิค (ตาม GDD):** Godot 4.x + GDScript, data-driven (JSON/CSV), แยก BattleEngine
(simulation) ออกจากการแสดงผลชัดเจน, seeded RNG แยก stream, save แบบ atomic + transaction ID

**Pixel Art (ส่วนที่ Claude รับผิดชอบ):**
- Viewport 640×360 ขยาย integer scale เป็น 720p/1080p, filter แบบ nearest
- Knight cell 96×96, boss 192×192 ถึง 384×256, pivot/baseline คงที่
- side-view: ฝั่งผู้เล่นหันขวา ศัตรูหันซ้าย
- Animation: idle/walk/attack 6–8 เฟรม, hit/guard 4–6, skill/ultimate/death 6–10
- ทำแบบ modular: body rig + weapon/armor layer + palette variant เพื่อให้ขยายเป็นหลายคลาสได้
- โทน Gothic medieval, UI หิน/เหล็ก/ทองหม่น, แสงวิญญาณสี cyan/purple, ห้ามฝังตัวอักษรใน sprite
- ชื่อไฟล์ `knight_<class_id>_<form>_<anim>_fNN.png` + atlas + metadata JSON

**ขอบเขตจริง:** P0 Foundation → **P1 Playable loop (6 คลาส, 5 ชั้น)** → P2 Vertical slice
→ P3 Demo (18 คลาส / 20 ชั้น) → … → 1.0 (60 คลาส / 100 ชั้น) → 180 คลาสระยะยาว
GDD ระบุให้พิสูจน์ loop ก่อน แล้วค่อยลงทุนกับภาพจำนวนมาก

**6 คลาส Prototype (ภาคผนวก C):** K001 Sword, K003 Shield, K021 Bow, K031 Paladin,
K062 Rune, K042 Dark + ศัตรู 4 แบบ (Hollow Squire, Thorn Beast, Grave Archer, Bone Guard)
+ mini-boss Thorn Knight (ชั้น 5)
