# FATEKNIGHT: Tower of Soul — โฟลเดอร์งานเกม

แยกจากงานคลิป YouTube ในโฟลเดอร์ `projects/` โดยสิ้นเชิง

```
fateknight/
  docs/GDD_v1.0_TH.docx   # GDD ต้นฉบับ (RRStudioGame, 8 ธ.ค. 2026)
  docs/GDD_v1.0_TH.md     # แปลงเป็น markdown ไว้ค้น/อ้างอิง
  README.md               # ไฟล์นี้: สรุปความเข้าใจ + checkpoint
```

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
