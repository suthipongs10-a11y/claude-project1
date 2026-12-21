# FATEKNIGHT — เครดิตของที่นำมาใช้ / third-party credits

ไฟล์เสียงใน `game/public/assets/sfx/` มาจากชุดเสียงฟรีต่อไปนี้ (ดาวน์โหลด 13 ธ.ค. 2026) ทุกชุดเป็น CC0 1.0 (สาธารณสมบัติ ไม่บังคับให้เครดิต แต่เราให้เครดิตในคู่มือในเกม หัวข้อ "เครดิตเสียง")

| ไฟล์ในเกม | ชุดต้นทาง | ผู้สร้าง | สัญญาอนุญาต | ที่มา |
|---|---|---|---|---|
| `clash1..10.mp3` | 20 Sword Sound Effects (Attacks and Clashes) — sword_clash.1..10 | StarNinjas | CC0 1.0 | https://opengameart.org/content/20-sword-sound-effects-attacks-and-clashes |
| `blade1..10.mp3` | 20 Sword Sound Effects (Attacks and Clashes) — sword.1..10 | StarNinjas | CC0 1.0 | (หน้าเดียวกัน) |
| `swish1..13.mp3` | Swishes Sound Pack — swish-1..13 | artisticdude | CC0 1.0 | https://opengameart.org/content/swishes-sound-pack |
| `bite1..3.mp3` | RPG Sound Pack — NPC/beetle/bite-small*.wav | artisticdude | CC0 1.0 | https://opengameart.org/content/rpg-sound-pack |
| `bow1.mp3` | Battle Sound Effects — Bow.wav (ชุดนี้ให้เลือกหลายสัญญาอนุญาต เราใช้ตาม CC0) | artisticdude | CC0 1.0 | https://opengameart.org/content/battle-sound-effects |
| `magic1..2.mp3` | 80 CC0 RPG SFX — spell_01, spell_02 | rubberduck | CC0 1.0 | https://opengameart.org/content/80-cc0-rpg-sfx |
| `heal1..8.mp3` | Cure Magic — Cure1..8 (ตัดให้ยาวไม่เกิน 1.4 วินาที พร้อมเฟดท้าย) | Someoneman | CC0 1.0 | https://opengameart.org/content/cure-magic |
| `fire1..5`, `ice1..5`, `lightning1..5`, `water1..3.mp3` | Basic Spell Impacts (Fire / Ice / Lightning / Water Spell Impact) — ได้มาจากชุดรวม "150 Combat Sound Effects" ของ untamedpixels ซึ่งระบุต้นทางใน LICENSES.txt (ตัดเหลือ 1.15 วินาที พร้อมเฟดท้าย) | lentikula | CC0 1.0 | https://lentikula.itch.io/freecc0-basic-spell-impacts-sfx • https://opengameart.org/content/150-combat-sound-effects |
| `wind1..3`, `earth1..3`, `nature1..3.mp3` | Druid Spell Impacts (Wind / Earth / Plant Spell Impact) — จากชุดรวมเดียวกัน | lentikula | CC0 1.0 | https://lentikula.itch.io/druid-spell-impacts |

การแปลง: ตัดความเงียบหัวท้าย ปรับความดังให้เท่ากัน รวมเป็นโมโน 44.1 kHz แล้วเข้ารหัส MP3 (ffmpeg) ไม่ได้แก้เนื้อเสียง

วิธีเพิ่มเสียงใหม่: ใช้ได้เฉพาะไฟล์ที่สัญญาอนุญาตให้ใช้เชิงพาณิชย์ (CC0 หรือ CC-BY) → วางไฟล์ `<ชื่อ><ลำดับ>.mp3` ใน `game/public/assets/sfx/` → เพิ่มใน `RECORDED` ของ `game/src/audio/sfx.ts` และเรียก `this.sample('<ชื่อ>', ...)` ในเสียงที่ต้องการ → เพิ่มแถวในตารางนี้และในคู่มือ (`game/src/ui/guideUi.ts` หัวข้อ "เครดิตเสียง") ถ้าเป็น CC-BY ต้องใส่ชื่อผู้สร้างตามที่เขากำหนด

## เพลงประกอบ (`game/public/assets/music/`)

| ไฟล์ | ใช้ที่ | ที่มา |
|---|---|---|
| `title.mp3` `hub.mp3` `summon.mp3` `battle.mp3` `boss.mp3` `victory.mp3` `defeat.mp3` | หน้าแรก / ป้อม / อัญเชิญ / ต่อสู้ / บอส / ชนะ / แพ้ | เจ้าของเกมสร้างด้วยเครื่องมือสร้างเพลงจาก prompt ใน `art/prompts/FATEKNIGHT-Music-Prompts.md` แล้วส่งไฟล์มา 21 ธ.ค. 2026 • **ชื่อเครื่องมือและเงื่อนไขสิทธิ์ใช้เชิงพาณิชย์: รอเจ้าของระบุ** |

การแปลง: ตัดความเงียบหัวท้ายแบบไม่เข้ารหัสใหม่ (เสียงเท่าต้นฉบับ 192 kbps) ลบ metadata • `victory.mp3` ใช้เฉพาะช่วง 1.15–33.85 วินาทีของต้นฉบับ (หลังจากนั้นต้นฉบับเงียบ 58 วินาทีแล้วมีเสียงสั้น ๆ ท้ายไฟล์)

