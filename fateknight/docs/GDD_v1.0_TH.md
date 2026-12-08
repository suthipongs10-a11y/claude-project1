RRStudioGame / ORIGINAL IP

GAME DESIGN DOCUMENT

FATEKNIGHT

**TOWER OF SOUL**

SUMMON / TRAIN / ASCEND / PERISH

อัญเชิญอัศวิน สร้างตำนาน พิชิตหอคอย และเผชิญโชคชะตาที่ไม่มีวันย้อนกลับ

  -----------------------------------------------------------------------
  **รายการ**     **รายละเอียด**
  -------------- --------------------------------------------------------
  ประเภท         Dark Fantasy • Gacha Roguelite RPG • Strategic Auto
                 Battle / Turn-based

  แพลตฟอร์ม       Steam / Windows PC • Single-player offline

  ภาพ            2D Pixel Art แบบ side-view และฉากฐานทัพ

  เอกสาร         Master GDD v1.0 • 8 ธันวาคม 2026

  ขอบเขต         เกมเต็ม + แผนขยายระยะยาว + แผนพัฒนาทีละเฟส

  สถานะ          Design baseline --- ตัวเลขทุกระบบเป็นค่าตั้งต้นสำหรับทดสอบ
  -----------------------------------------------------------------------

Every knight is summoned. Not every knight returns.

ชื่อใช้ตามที่เจ้าของโครงการระบุ: FATEKNIGHT Tower of Soul (เอกพจน์)
ชื่อยังไม่ผ่านการตรวจสิทธิ์เชิงพาณิชย์ขั้นสุดท้าย

DESIGN BIBLE / 02

# สารบัญ / วิธีใช้เอกสาร

  -----------------------------------------------------------------------
  **บท / หน้า**                        **บท / หน้า**
  ----------------------------------- -----------------------------------
  03 01 วิสัยทัศน์และขอบเขต               22 20 UX, UI และการเข้าถึง

  04 02 โลก เรื่องราว และความลับ         23 21 Pixel Art, Animation และเสียง

  05 03 Gameplay loop และ session     24 22 สถาปัตยกรรมเทคนิคและข้อมูล

  06 04 ระบบอัญเชิญและความหายาก         25 23 Production scope และแผนแบ่งเฟส

  07 05 อัตลักษณ์และค่าสถานะอัศวิน          26 24 QA, Balance, Steam
                                      และความเสี่ยง

  08 06 เลเวล ยศ และการฝึกฝน           27 ภาคผนวก A1 สารานุกรมอัศวิน 001--020

  09 07 วิวัฒนาการและเส้นทางลับ           28 ภาคผนวก A2 สารานุกรมอัศวิน 021--040

  10 08 Mastery, Fate Tree และ Build  29 ภาคผนวก A3 สารานุกรมอัศวิน 041--060

  11 09 อุปกรณ์ 12 ช่องและการตีบวก        30 ภาคผนวก A4 สารานุกรมอัศวิน 061--080

  12 10 อาวุธ รูน และของต้องสาป          31 ภาคผนวก A5 สารานุกรมอัศวิน 081--100

  13 11 ระบบต่อสู้และลำดับเทิร์น            32 ภาคผนวก A6 สารานุกรมอัศวิน 101--120

  14 12 สถานะ การจัดทีม และคอมโบ        33 ภาคผนวก A7 สารานุกรมอัศวิน 121--140

  15 13 สกิลและระบบศัตรู                 34 ภาคผนวก A8 สารานุกรมอัศวิน 141--160

  16 14 Permadeath, บาดเจ็บ และถอนตัว   35 ภาคผนวก A9 สารานุกรมอัศวิน 161--180

  17 15 หอคอย 100 ชั้น / โครงสร้างโลก    36 ภาคผนวก B1 Fate Trait 01--30

  18 16 เหตุการณ์ เส้นทาง และภารกิจ       37 ภาคผนวก B2 Fate Trait 31--60

  19 17 ฐานทัพ Knight Citadel          38 ภาคผนวก C ตัวอย่างข้อมูลสำหรับ
                                      Prototype

  20 18 เศรษฐกิจและทรัพยากร             39 ภาคผนวก D Design decisions
                                      และเกณฑ์ล็อกระบบ

  21 19 สุสาน มรดก และการเล่นซ้ำ         
  -----------------------------------------------------------------------

วิธีใช้: ยึดกฎหลักในบทระบบเป็นหลักเมื่อรายละเอียดขัดกัน ตัวเลขเป็น baseline ที่ปรับได้หลัง
playtest. ใช้ ID คงที่สำหรับคลาส ไอเทม สกิล เหตุการณ์ และเซฟ ห้ามเปลี่ยน ID
เมื่อแปลชื่อ.

DESIGN BIBLE / 03

# 01 วิสัยทัศน์และขอบเขต

## Fantasy ของผู้เล่น

ผู้เล่นคือผู้พิทักษ์แท่นอัญเชิญแห่งป้อมปราการ ไม่ใช่อัศวินคนเดียว สร้างกองกำลังจากวิญญาณที่สุ่มมา
จัดทีม ปั้นอุปกรณ์ เลือกเส้นทางบนหอคอย และตัดสินใจว่าใครจะกลับบ้านหรือกลายเป็นตำนาน

## เสาหลัก 5 ข้อ

• ทุกคนเป็นอัศวิน: silhouette และรูปแบบการต่อสู้แตกต่างกันอย่างชัดเจน แม้เป็นสายรักษา
เวท หรือสนับสนุน

• ทุกการอัญเชิญมีความหมาย: ความหายากไม่ใช่คำตอบเดียว ศักยภาพและ synergy สำคัญ

• ทุกความเสี่ยงต้องอ่านได้: ผู้เล่นเห็นภัยก่อนตัดสินใจ
มีโอกาสถอยโดยไม่ต้องเสียทีมจากเหตุสุ่มที่คาดไม่ถึง

• ความตายถาวร แต่ความก้าวหน้าของบัญชีไม่หาย: มรดก ฐาน สูตร และบันทึกคงอยู่

• เล่นซ้ำด้วย build ที่ต่างกัน: เส้นทางหอคอย เหตุการณ์ การวิวัฒนาการ และทีมเปลี่ยนทุก
run

## ผู้เล่นเป้าหมาย

ผู้เล่น RPG สะสมฮีโร่, tactical auto-battler, roguelite และ dark fantasy
ที่ชอบทดลอง build โดยไม่ต้องออนไลน์หรือจ่ายเงินสุ่ม ออกแบบให้จบ session 15--35 นาที
และบันทึกคั่นได้

## สิ่งที่ไม่ทำในเกมหลัก

ไม่มี PvP, กาชาเงินจริง, daily FOMO, stamina ผูกเวลาโลกจริง, เซิร์ฟเวอร์บังคับ หรือ
resurrection ตัวเดิมหลัง Fallen. ไม่มีการคัดลอกตัวละครหรือชุดเกราะจาก IP อื่น

  -----------------------------------------------------------------------
  **ระดับขอบเขต**    **เป้าหมาย**
  ----------------- -----------------------------------------------------
  Prototype         6 คลาส / 5 ชั้น / loop ครบ

  Demo              18 คลาส / 20 ชั้น / 4 บอส

  Early full build  30--40 คลาส / 30 ชั้น

  1.0               60 คลาส / 100 ชั้น / 20 บอส

  Long-term         180 คลาสใน 18 ตระกูล + 20 คลาสใหม่ภายหลัง
  -----------------------------------------------------------------------

DESIGN BIBLE / 04

# 02 โลก เรื่องราว และความลับ

## โลกหลังการแตกสลาย

อาณาจักร Veyr ล่มสลายเมื่อหอคอย Soulspire ปรากฏขึ้นและดูดกลืนดวงวิญญาณ
กษัตริย์ทั้งหกสาบานร่วมกันว่าจะผนึกประตู แต่คำสาบานแตกออกเป็นตราประทับหกชิ้น ผู้เล่นรับบท
Keeper of the Last Oath ผู้ดูแล Citadel และแท่นอัญเชิญสุดท้าย

## ตัวละครและองค์กรต้นแบบ (ชื่อชั่วคราว)

• Keeper: ตัวแทนผู้เล่น ผู้ตัดสินใจว่าควรส่งวิญญาณใดขึ้นหอคอย

• Archivist Maera: บันทึกตำนานและแปลอักขระ; ให้คำใบ้การวิวัฒนาการ

• Forgekeeper Orun: ช่างตีเหล็กผู้มีอดีตเกี่ยวกับอัศวินจักรกล

• The Veiled Order: ผู้รักษาคำสัตย์เดิม แต่ซ่อนความจริงของหอคอย

• Ashen Covenant: ภาคีอัศวินต้องสาปที่ยอมแลกชีวิตเพื่อปิดผนึก

• The Hollow Regent: ศัตรูหลัก ราชันย์ผู้รวบรวมวิญญาณเพื่อต่ออายุโลก

## โครงเรื่อง 3 องก์

ชั้น 1--30: ค้นพบว่ามอนสเตอร์คือเศษวิญญาณของเหล่าอัศวิน; ชั้น 31--70:
รวบรวมตราประทับและพบภาคีที่ขัดแย้งกัน; ชั้น 71--100: พบผู้สร้างหอคอยและเลือกผนึก ทำลาย
หรือรักษาวงจรไว้

## วิธีเล่าเรื่อง

ใช้บทสนทนาสั้นที่ฐาน บันทึกบนผนังหอคอย ไอเทม lore และประวัติผู้ตาย ไม่บังคับ cutscene
ยาว. Codex เก็บชิ้นส่วนเนื้อเรื่องตาม ID; การเลือกตอนจบเปลี่ยนตัวปรับใน Endless
แต่ไม่ล็อกผู้เล่นจากเนื้อหาหลักอย่างถาวร

## ความลับสำหรับชุมชน

สูตรวิวัฒนาการที่มีคำใบ้, ห้องลับจาก relic, NPC ที่จำชื่ออัศวินผู้ล่วงลับ, บอสทางเลือก
และตราคำสัตย์ที่เปิดทางจบอื่น ไม่ใช้ความลับที่ต้องเดาสุ่มโดยไม่มีหลักฐาน

DESIGN BIBLE / 05

# 03 Gameplay loop และ session

## วงจรหลัก

SUMMON → ตรวจ Trait / Growth → TRAIN → EQUIP / BUILD → FORM PARTY →
ASCEND → LOOT / RETREAT → CITADEL → EVOLVE → ทำซ้ำ; ถ้าตายจริง: FALLEN →
LEGACY / RECOVERY → สร้างรุ่นถัดไป

## รอบแรก 15 นาที (เป้าหมาย onboarding)

• ได้อัศวินสอนเล่น 3 ตัว: Sword, Shield, Bow; อัญเชิญฟรีอีก 2 ตัว
เลือกธาตุและจัดทีมด้วยคำแนะนำ

• เล่นชั้น 1--2 เรียนรู้ targeting, guard, สกิลและเลือดสะสม; ชนะชั้น 3 ได้ relic
กับทรัพยากรฝึก

• ชั้น 4 เหตุการณ์เลือกความเสี่ยง; ชั้น 5 mini-boss แสดงเจตนาล่วงหน้าและให้จุดถอนตัว

• กลับฐาน อัปเลเวล ตีบวกอุปกรณ์ +1 เลือก Fate Point และอ่านสุสาน (ใช้ NPC ตัวอย่าง
ไม่บังคับให้เสียฮีโร่จริง)

## วงจรยาว

แต่ละ run เริ่มจาก checkpoint ที่ปลดล็อกแล้ว ผ่าน 5--10 ชั้นต่อช่วง. ระหว่างชั้น เลือก
node เช่น battle, elite, rest, event, shop. เลือกถอนตัวที่ camp หรือใช้ Recall
Seal ตามกฎ; loot จะถูกโอนเข้าคลังเมื่อกลับฐานสำเร็จ

## แรงจูงใจระยะสั้น / กลาง / ยาว

ระยะสั้น: ผ่านชั้นถัดไปและรับของ; ระยะกลาง: ปั้นทีมและหาสูตรวิวัฒนาการ; ระยะยาว: พิชิต
100 ชั้น, สะสม Codex, จบหลายแบบ, ทดลอง Endless และบันทึกตำนานอัศวิน

## กฎการออกจากเกม

หยุดเกมได้ตลอดนอก animation commit; ระหว่างต่อสู้บันทึก ณ ขอบเขต action ที่สมบูรณ์.
Resume กลับสู่ state เดิมรวม RNG ไม่ให้สุ่มซ้ำด้วยการปิดเกม.
ไม่ลงโทษผู้เล่นเพราะปิดเกมปกติ

  -----------------------------------------------------------------------
  **รอบ**                   **เป้าหมายเวลาตั้งต้น**
  ------------------------- ---------------------------------------------
  การอัญเชิญ / จัดทีม           1--3 นาที

  การต่อสู้ทั่วไป                30--90 วินาทีที่ x1

  บอส                       2--4 นาที

  Run ช่วง 5--10 ชั้น          15--35 นาที รวมตัดสินใจ

  เตรียมทีมใหม่หลัง wipe        ไม่เกิน 3--5 นาที เมื่อปลดล็อก catch-up
  -----------------------------------------------------------------------

DESIGN BIBLE / 06

# 04 ระบบอัญเชิญและความหายาก

อัญเชิญด้วยทรัพยากรในเกมเท่านั้น ไม่ขายสกุลเงินด้วยเงินจริง. ทุกผลสุ่มระบุ class ID,
rarity, affinity, base roll, growth, traits, hidden fate, name,
appearance seed. เปิดดู pool และ odds ได้ก่อนกด.

  -------------------------------------------------------------------------
  **ระดับ**            **อัตรา**   **ผลเชิงออกแบบ**
  ------------------- ---------- ------------------------------------------
  I Common            40%        คลาสพื้นฐาน ใช้ทรัพยากรฝึกน้อย

  II Uncommon         25%        ค่าสถานะต้นเพิ่มเล็กน้อย

  III Rare            18%        โอกาส affix / trait ทางเลือก

  IV Epic             10%        สกิลเอกลักษณ์หรือช่อง build เร็วขึ้น

  V Legendary         5%         เริ่มต้นแข็งแรง ต้นทุนฝึกสูงขึ้น

  VI Mythic           1.5%       กลไกเฉพาะตัว ต้องมีจุดอ่อน

  VII Divine          0.45%      พลังพิเศษแบบมีเงื่อนไข

  VIII Primordial     0.05%      หายากสูงสุด ไม่ใช่ตัวชนะอัตโนมัติ
  -------------------------------------------------------------------------

## แท่นและกฎการสุ่ม

Normal: 100 Soul Shards/ครั้ง; x10 ใช้ 1,000 และทำธุรกรรมเดียว. Advanced: 1
Soul Crystal/ครั้ง ใช้ pool ที่ปลดล็อกและระบุ odds แยก. Class pool ปลดล็อกจาก
Codex/บอส; เลือกตระกูลเฉพาะผ่าน sigil ไม่ปรับ rarity odds โดยลับ

Pity เสนอ: Normal ไม่ได้ Epic+ 20 ครั้ง → ครั้งที่ 21 อย่างน้อย Epic; ไม่ได้
Legendary+ 60 ครั้ง → ครั้งที่ 61 อย่างน้อย Legendary (นับตามการสุ่มทีละตัว; pity
สูงมีสิทธิ์ก่อน). แสดง counter และผลที่ถูกแทนชัดเจน. ไม่เพิ่มโอกาส Primordial
นอกตารางโดยไม่แจ้ง

## การจัดการ roster

เริ่ม 12 ช่อง + ทีม 5 ตัว. ถ้าเต็มให้ขยายหรือปลดประจำการก่อนสุ่ม; ห้ามลบตัวอัตโนมัติ.
ตัวซ้ำเป็นบุคคลคนละ ID. ปลดประจำการได้ทรัพยากรเล็กน้อยและแยกบันทึกจาก Fallen;
ไม่ใช้เป็นทางฟาร์มมรดก

DESIGN BIBLE / 07

# 05 อัตลักษณ์และค่าสถานะอัศวิน

  --------------------------------------------------------------------------
  **ค่าสถานะ**   **บทบาท**
  ------------- ------------------------------------------------------------
  STR           โจมตีกายภาพและพลังทำลายเกราะ

  VIT           HP สูงสุดและต้านความบอบช้ำ

  DEF           ลดความเสียหายกายภาพ

  AGI           initiative, speed, evade

  INT           พลังสกิลเวทและสิ่งอัญเชิญ

  WIS           รักษา ต้านเวทและสถานะ

  DEX           ความแม่นยำและคริติคอล

  LUK           เหตุการณ์ / loot เล็กน้อย ไม่ควบคุมผลกาชา
  --------------------------------------------------------------------------

## Growth Potential (D / C / B / A / S)

สุ่มแยกจาก rarity: D 10%, C 30%, B 35%, A 20%, S 5%. แต่ละ stat มี class
base และ growth weight; เกรดคูณ growth 0.85 / 1.00 / 1.15 / 1.30 / 1.50
ตามลำดับ. Base roll ±10% ต่อค่าสถานะ (ปัดเป็นจำนวนเต็ม)

สูตรตั้งต้น: stat(L) = floor(base × rarityBase × roll + growth × (L−1) ×
potential + gear + mastery + fate bonuses). rarityBase ใช้ 1.00 ถึง 1.30
เท่านั้น; ไม่คูณการเติบโตทุกเลเวลเพื่อให้ Common S แข่งขันได้

HP = 100 + 12×VIT; Physical ATK = 10 + 2×STR; Magic ATK = 10 + 2×INT;
Armor = DEF×2; Resist = WIS×2. Speed = 50+AGI; Crit = clamp(5%+DEX×0.2%,
5%, 50%); โบนัส crit จาก gear ใช้เพดานเดียวกัน

## ธาตุและพลัง

6 ธาตุหลัก Fire \> Wind \> Earth \> Water \> Fire (ได้เปรียบ +20%, เสียเปรียบ
−15%); Light/Dark ทำความเสียหายต่อกัน +15%. Neutral ไม่เปลี่ยน. ขยาย Ice,
Thunder, Nature, Void, Astral, Metal เป็น school tag/สถานะ
ไม่เพิ่มวงจรแพ้ชนะจนกว่า balance ผ่าน

## ข้อมูลบุคคล

ชื่อ, title, วันอัญเชิญ, class path, affinity, growth, traits 1--2 ข้อ,
personality, scars, battle history, bond, equipment, level, mastery,
fate allocation และสถานะชีวิต. ชื่อเปลี่ยนได้; ID เปลี่ยนไม่ได้

DESIGN BIBLE / 08

# 06 เลเวล ยศ และการฝึกฝน

  ------------------------------------------------------------------------
  **เลเวล**   **ยศ / สิ่งปลดล็อก**
  ----------- ------------------------------------------------------------
  1--10       Initiate / สกิลแรกและ Fate Point

  11--20      Knight / สกิลที่สอง

  21--30      Veteran / วิวัฒนาการ I ที่ Lv.20+

  31--40      Elite / Passive slot

  41--50      Champion / วิวัฒนาการ II ที่ Lv.40+

  51--60      Master / Ultimate slot

  61--70      Grandmaster / mastery cap ขั้นสูง

  71--80      Legendary / Awakening ที่ Lv.70+

  81--90      Ascended / สกิลลับ

  91--100     Transcendent / Fate capstone
  ------------------------------------------------------------------------

## EXP และการเร่งปั้นรุ่นใหม่

EXP ไปเลเวลถัดไป = round(35 + 12L + 2L²) เมื่อ L \< 100; EXP จาก battle ชั้น
F = 35 + 12F + 2F² ต่อทีม × difficulty × enemy multiplier
(แบ่งตามผู้รอดชีวิตที่ร่วมต่อสู้). Mini-boss ×1.5, boss ×2.5. ค่าจริงต้องทดสอบเวลาไปถึง
Lv.100 ไม่ให้ grind เกินเป้าหมาย

Training Ground แลก Gold + EXP Crystal: หนึ่ง crystal = 500 EXP (ชนิดเล็ก);
ไม่ใช้เวลาจริง. Mentor: ตัวที่ Lv. สูงกว่าเป้าหมาย 15+ ให้โบนัสฝึก 20% (ไม่เสีย EXP).
Expedition ให้ EXP เมื่อเล่นจบจำนวน encounter ที่กำหนด

Catch-up: เมื่อผ่าน checkpoint สูงสุด F ให้ฝึกฟรีจนถึง min(60, floor(F×0.55))
สำหรับอัศวินใหม่ผ่าน Training Ground ที่อัปเกรดแล้ว; ไม่มอบ mastery, gear หรือ
evolution ฟรี. หากทีมหมดได้รับชุดกู้ชีพกองทัพ: 3 Common และ Gold พอฝึกถึงขั้นต่ำของ
checkpoint ก่อนหน้า

## ระดับแยกกัน

Rarity เป็นคุณภาพเริ่มต้น, Level เป็นประสบการณ์, Rank เป็นชื่อช่วงเลเวล, Evolution
เป็นคลาส/รูปแบบใหม่, Awakening เป็นการปรับสกิล และ Mastery เป็นความชำนาญ.
ห้ามใช้ชื่อ Legendary ของ rank สับสนกับ rarity ใน UI

DESIGN BIBLE / 09

# 07 วิวัฒนาการและเส้นทางลับ

มี 3 รูปแบบต่อสายหลัก (Base / Ascension I / Ascension II) และ Awakening
เป็นการเปลี่ยน VFX/สกิล ไม่บังคับสร้าง sprite ใหม่ทุกครั้ง. ใช้ graph แบบ directed
acyclic และให้ผู้เล่นเลือก branch ก่อนยืนยัน.

  -----------------------------------------------------------------------
  **เส้นทาง**                   **เงื่อนไขต้นแบบ**
  ---------------------------- ------------------------------------------
  Sword → Veteran → Holy →     ปกป้องเพื่อนจาก fatal 5 ครั้ง + Holy Seal
  Seraph                       

  Sword → Rune → Chrono        รวบรวมรูนโบราณ 7 ชิ้น + อ่านตำรา

  Sword → Dark → Death         ทำสัญญาที่ Soul Shrine ขณะมีชีวิต

  Lance → Dragon → Ancient     ชนะบอสมังกรด้วยตัวนี้ + Dragon Heart
  Dragon                       

  Shield → Bastion → Aegis     รับการโจมตีแทน 25 ครั้ง + Aegis Core

  Sword → Blood → Doom         ฆ่าศัตรูขณะ HP ต่ำกว่า 10% 30 ตัว (ไม่ฟาร์ม ally)

  Bow → Phantom Archer → Star  หลบสำเร็จ 100 ครั้ง + astral relic

  Frost → Crystal              ผ่านวิหารน้ำแข็งและ challenge เฉพาะ

  Rune → Fate → Fate Sovereign ตราแห่งโชคชะตา + เหตุการณ์ลับ 3 ชุด

  Divine → Godslayer           สังหารบอสเทพโดยมีส่วนร่วม
  -----------------------------------------------------------------------

## กฎปฏิบัติ

ต้องมีเลเวลถึง, condition flags, วัตถุดิบ และ gold. แสดง preview
stat/สกิล/อุปกรณ์ที่จะถอด. ยืนยันแล้วคง level, บุคคล, gear ที่ใช้ได้, trait, mastery
และประวัติ; ไม่คืนชีพ ไม่สุ่ม rarity ใหม่. Fate Point ที่ไม่สอดคล้อง class
ให้คืนเพื่อจัดใหม่

Ascension I: Lv.20 + 1 Fate Stone + 500 Gold; II: Lv.40 + 3 Fate Stone +
2,000 Gold; Awakening: Lv.70 + 1 Core + quest เฉพาะ (ค่าตั้งต้น). เงื่อนไขลับให้
Codex แสดงคำใบ้จากห้องหรือ NPC; ห้าม require ตัวที่ตายแล้ว

## การจัดเนื้อหา

คลาสในสารานุกรม 180 แบบเป็นคลัง archetype ไม่ใช่ทุกคลาสมี 3 branch แยกทั้งหมดตั้งแต่
1.0. กำหนด summonable/evolution-only ใน data. เริ่มต้นให้ 18 คลาสพื้นฐานสุ่มได้;
คลาสท้ายสายและบอสเฉพาะอยู่ในวิวัฒนาการเท่านั้น

DESIGN BIBLE / 10

# 08 Mastery, Fate Tree และ Build

  -----------------------------------------------------------------------
  **Mastery**          **วิธีได้รับ / ผล**
  -------------------- --------------------------------------------------
  Sword / Axe / Lance  โจมตีด้วยอาวุธประเภทนั้น → damage หรือ stagger
  / Hammer             

  Shield / Armor       block หรือรับ hit ที่มีภัยจริง → mitigation

  Bow / Crossbow       ยิงระยะไกล → accuracy / pierce

  Arcane / Summoning   ใช้เวท / minion action → potency

  Healing / Support    รักษา HP ที่หายจริงหรือ cleanse → healing

  Evasion / Critical   หลบหรือ crit สำเร็จ → โอกาสเล็กน้อย

  Survival / Boss      รอดจากภัยจริง / ชนะบอส → defensive / boss bonus
  Hunter               

  Explorer /           ผ่าน node ใหม่ / นำทีมชนะ → scouting / team aura
  Leadership           
  -----------------------------------------------------------------------

Mastery 0--10; คะแนนต่อระดับ 20×(ระดับถัดไป) จาก action ที่มีผลจริง จำกัด gain ต่อ
encounter เพื่อกัน exploit. Bonus ต่อหมวดสูงสุด 10%; ไม่ให้การต่อสู้ยืดเวลาเองสร้าง
mastery ไม่จำกัด.

  -----------------------------------------------------------------------
  **Fate Path**    **ตัวอย่าง node ขั้น 1 → 2 → 3**
  ---------------- ------------------------------------------------------
  War              +STR → crit on kill → Armor Breaker

  Guardian         +VIT → intercept → Last Bastion

  Shadow           +AGI → dodge counter → Phantom Step

  Divinity         +WIS → cleanse shield → Sacred Oath

  Arcane           +INT → cooldown reduction → Rune Cascade

  Doom             +damage เมื่อ HP ต่ำ → self-cost → Final Bargain
  -----------------------------------------------------------------------

## การลงทุนแต้ม

ได้ 1 Fate Point ทุก 5 เลเวล (20 แต้มที่ Lv.100). node ขั้น 1/2/3 ใช้ 1/2/3 แต้ม;
ต้องลงทุนใน path 2/5 แต้มก่อนเปิดขั้นถัดไป. แต่ละ path มี 8 node, capstone 1;
เลือกข้ามสายได้. Respec เฉพาะฐาน ใช้ Gold = 100 + 20×จำนวนแต้มที่ใช้; ครั้งแรกฟรี

## ตัวอย่าง Build

Death Knight สาย Tank: Guardian + Doom, โล่, lifesteal; สาย DPS: War +
Doom, ดาบใหญ่, crit; สาย support: Arcane + Divinity, debuff และ sustain.
ทุก Build ต้องมี trade-off และ counter

DESIGN BIBLE / 11

# 09 อุปกรณ์ 12 ช่องและการตีบวก

  -----------------------------------------------------------------------
  **ช่อง**            **ตัวอย่าง / ข้อจำกัด**
  ------------------ ----------------------------------------------------
  Head               หมวก / ต้านสถานะ

  Amulet             เครื่องราง / affix เวท

  Cape               ผ้าคลุม / evade

  Main hand          อาวุธหลัก; ตรวจ weapon proficiency

  Off-hand           โล่ / อาวุธรอง; ล็อกเมื่อใช้อาวุธสองมือ

  Armor              เกราะตัว / armor

  Gloves             ถุงมือ / speed, crit

  Belt               เข็มขัด / potion modifier

  Boots              รองเท้า / initiative

  Ring I / Ring II   แหวน 2 ช่อง; unique ไม่ซ้ำ

  Soul Core          แก่นวิญญาณ / class passive
  -----------------------------------------------------------------------

## Loot และการคราฟต์

Item tier I--VIII สอดคล้องความลึกของหอคอย ไม่เท่ากับ rarity ฮีโร่. ไอเทมมี base
stats, 0--3 affix, 0--2 rune sockets, set tag, binding และ unique ID.
คลังเริ่ม 100 ช่อง; overflow ไปกล่องชั่วคราวเมื่อกลับฐาน ไม่ลบไอเทมอัตโนมัติ

ตีบวก +1 ถึง +5 เพิ่ม base 5% ต่อขั้น; +6 ถึง +9 เปิด affix; +10 ถึง +12 เพิ่ม
socket/พลัง; +13 ถึง +15 awakening. สำเร็จแน่นอนโดยใช้วัสดุและ Gold ที่เพิ่มขึ้น:
cost = round(80×1.45\^ระดับใหม่×itemTier). ไม่แตกจาก RNG
เพื่อไม่ซ้ำซ้อนกับการตายถาวร

รูน 1--5 ดาว: สุ่ม affix ได้เฉพาะในขอบเขต tier. ใส่/ถอดที่ฐานโดยใช้ Rune Dust;
แสดง stat ก่อนและหลัง. Set 2/4 ชิ้นให้โบนัสเฉพาะ เช่น Ashen Guard: shield +10%
/ intercept grant barrier

## กฎอุปกรณ์เมื่อเสียชีวิต

ไอเทมที่ติดตัว Fallen จะเข้า recovery cache ของชั้นนั้น ไม่กลับคลังทันที.
มรดกเป็นทรัพยากรคนละประเภท ไม่สร้างไอเทมซ้ำ. ของที่ถอนใส่คลังแล้วปลอดภัย

DESIGN BIBLE / 12

# 10 อาวุธ รูน และของต้องสาป

  --------------------------------------------------------------------------
  **ประเภท**   **บทบาทและตัวอย่างอาวุธ**
  ------------ -------------------------------------------------------------
  01--05       Sword: Iron Oath / Greatsword: Ash Cleaver / Rapier: Needle /
               Dual blades: Twin Dusk / Dagger: Quiet Fang

  06--10       Spear: Long Vow / Lance: Dragon Pike / Halberd: Gatebreaker /
               Glaive: Moon Edge / Trident: Tide Fork

  11--15       Axe: Wolfbite / Greataxe: Bone Splitter / Hammer: Bell /
               Mace: Judgement / Flail: Chain Star

  16--20       Gauntlet: Iron Fist / Shield: Aegis / Tower shield: Wall /
               Bow: Ravenwood / Longbow: Far Dawn

  21--25       Crossbow: Bolt Oath / Javelin: Sky Pin / Ballista: Siege Horn
               / Cannon: Ember Tube / Pistol: Rune Shot

  26--30       Staff: Soul Rod / Spellblade: Sigil Edge / Scythe: Last
               Harvest / Chainblade: Coil / Relic focus: Oracle Eye
  --------------------------------------------------------------------------

## สายรูน 12 แบบ

War (ATK), Guard (Armor), Vital (HP), Swift (Speed), Precision
(Accuracy), Fury (Crit), Arcane (Magic), Grace (Heal), Ward (Resist),
Leech (lifesteal), Echo (summon), Fate (ผลตามเงื่อนไข). Rune family
เดียวกันซ้อนผลแบบ additive และใช้เพดาน stat

## ตัวอย่างไอเทมเอกลักษณ์

• Black Requiem: ดาบสาย Dark; โจมตีเพิ่มเมื่อ HP ต่ำ แต่ลด healing received 20%

• Dragonheart Pike: หอก; เพิ่ม damage ต่อบอสมังกร 20%; ต้องใช้สองมือ

• Aegis of the Last Oath: โล่; intercept ครั้งแรกของรอบสร้าง barrier 10%
maxHP

• Crown of Echoes: หมวก; สิ่งอัญเชิญมี HP เพิ่ม 15% แต่ลด Speed 5

• Hollow Moon Ring: หลบสำเร็จฟื้น energy 5; ไม่เกิน 1 ครั้งต่อรอบ

## ของต้องสาป / การปลดคำสาป

Cursed affix แจ้งผลดีและผลเสียก่อนสวม เช่น +25% damage แต่เสีย 3% maxHP ต่อรอบ.
ไม่ทำให้ตัวตายจากการเปิดหน้าจอโดยไม่รู้; ผลเกิดใน encounter ตามลำดับ turn. ชำระ
curse ที่ Soul Temple ด้วย Gold และวัสดุ; บางชิ้นเลือกทำลาย curse แลกพลังที่หายไป

## ขอบเขตข้อมูล

1.0 วางเป้า 150 ไอเทมพื้นฐาน (รวม 120 อาวุธ/รุ่นย่อยเป้าหมายเป็นส่วนหนึ่งตาม
production budget); สูตรและ affix สร้างความหลากหลายโดยไม่ต้องวาดทุก
combination

DESIGN BIBLE / 13

# 11 ระบบต่อสู้และลำดับเทิร์น

## รูปแบบที่เลือก

Strategic Auto Battle แบบ discrete turn-based; ทีม 5 ตัว (หน้า 2 / หลัง 3)
vs ศัตรู 1--5 ตัว. ผู้เล่นควบคุมการจัดตำแหน่ง สกิล priority, targeting, ultimate,
item และถอนตัว. เปิด manual action override แบบหยุดเกมได้ ไม่บังคับ reflex.
ตำแหน่งหน้าได้รับการเล็งก่อน ยกเว้น ranged, flank หรือ taunt

## ลำดับรอบ

1\) Start round: tick cooldown, energy +10, แจ้ง intent ศัตรู; 2) สร้าง
initiative = Speed + modifier, tie-break stable ID; 3) ประมวลผล action
ทีละตัว ตรวจ actor ยังมีชีวิต; 4) hit → damage → barrier → HP → death check →
triggers; 5) End round: tick DOT/HoT, ลด duration, ตรวจผลชนะ/แพ้. จำกัด
chain trigger depth 8 เพื่อกัน loop

## สูตรความเสียหายตั้งต้น

Damage = max(1,
floor(ATK×skillCoef×100/(100+Armor)×element×crit×modifiers)) กายภาพ;
เวทใช้ Magic ATK และ Resist แทน. Crit multiplier เริ่ม 1.5, cap 2.5; hit
chance clamp(90% + (DEX−targetAGI)×0.5%, 60%, 100%); dodge cap 35%,
reduction cap 75%. Healing = floor((10+2×WIS)×coef×healMod). Preview
แสดงช่วงความเสียหาย

## Energy, cooldown และสกิล

Energy 0--100; +10 ต้นรอบ, +10 basic attack, +5 เมื่อรับ hit (ครั้งเดียวต่อ
action). Ultimate ใช้ 100; สกิลทั่วไป cooldown 2--4 รอบ. Active 2 + passive
1 + ultimate 1; basic attack ฟรี. อัศวิน Lv. ต่ำปลดล็อกช่องตาม progression.
Summon minion จำกัด 2/ทีมและไม่ใช้ roster slot

## AI และการควบคุม

เลือก target policy: nearest/front, lowest HP, highest threat, boss,
protect ally. Priority preset: aggressive, balanced, defensive, healer.
Auto ultimate เปิด/ปิดรายตัว; ปุ่ม x1/x2/x3, pause, inspect, battle log. AI
เลือกจาก action ที่ legal และคะแนน utility, tie-break deterministic

DESIGN BIBLE / 14

# 12 สถานะ การจัดทีม และคอมโบ

  -----------------------------------------------------------------------
  **สถานะ**            **กฎ baseline**
  -------------------- --------------------------------------------------
  Burn / Poison /      เสีย HP ท้ายรอบ 3 รอบ; stack สูงสุด 3 ต่อชนิด
  Bleed                

  Freeze / Stun        ข้าม action 1 ครั้ง; elite/boss ใช้ resistance meter

  Slow / Haste         Speed −/+20% เป็นเวลา 2 รอบ

  Blind / Mark         hit −20% / damage taken +15% 2 รอบ

  Taunt / Guard        บังคับ target ที่ legal / รับความเสียหายแทน 1 action

  Barrier / Regen      ดูด damage ก่อน HP / ฟื้นท้ายรอบ

  Silence / Curse      ห้าม active เวท / healing received −30%

  Armor Break / Weaken Armor −25% / ATK −20% 2 รอบ

  Death's Door         HP = 1 หลัง lethal ครั้งแรกตามกฎบท 14
  -----------------------------------------------------------------------

## กฎสถานะ

แหล่งเดียวกัน refresh duration ไม่คูณผลซ้ำ ยกเว้น stack ที่ระบุ. cleanse ลบ debuff
1--2 แบบตามสกิล; dispel ลบบัฟ. Boss มี break meter 100: CC เพิ่ม 25--40,
ครบทำให้ stagger 1 action แล้วรีเซ็ต; ห้าม stun lock. DOT ไม่ crit และส่ง
lethal เข้า death pipeline เดียวกัน

## Synergy (ตัวอย่าง threshold 2/3/5)

นับสมาชิกที่มีชีวิตตาม primary family; tag รองใช้คอมโบสกิลแต่ไม่ double count
synergy. 2 ตัว = โบนัสเล็ก, 3 = กลไกพิเศษ, 5 = โบนัสเพิ่มอย่างจำกัด.
เมื่อผู้เล่นตายปรับ synergy หลัง action จบ ไม่ย้อน damage ที่เกิดแล้ว

  -----------------------------------------------------------------------
  **ตระกูล 3 ตัว**          **โบนัสตัวอย่าง**
  ----------------------- -----------------------------------------------
  Holy / Dark             ฟื้น 3% maxHP ต้นรอบ / lifesteal +8%

  Dragon / Guardian       damage บอส +12% / intercept share 15%

  Assassin / Elemental    crit +8% / elemental damage +10%

  Spirit / Summoner       echo ชั่วคราว 1 ครั้ง / minion power +15%

  Mechanical / Mythical   ซ่อม barrier 5% / ultimate damage +10%
  -----------------------------------------------------------------------

ทดสอบทีมตัวอย่าง: Shield + Holy + Bow + Rune + Dragon (สมดุล); Blood +
Death + Dark + Guardian + Medic (sustain); Summoner + Echo + Golem +
Banner + Shield (minion). ไม่ให้ 5 ตัวตระกูลเดียวเป็นคำตอบทุกชั้น.

DESIGN BIBLE / 15

# 13 สกิลและระบบศัตรู

  -----------------------------------------------------------------------
  **Skill ID / ชื่อ**         **ผลตั้งต้น**
  ------------------------- ---------------------------------------------
  SK_SWORD_01 / Cleave      Physical 1.35× 1 เป้า; ถ้ามี Mark เพิ่ม 15%; CD2

  SK_SHIELD_01 / Intercept  ปกป้อง ally ต่ำสุด 1 action; barrier 10% HP; CD3

  SK_BOW_01 / Piercing Bolt 1.1× 2 เป้าแนวเดียวกัน; ignore armor 15%; CD2

  SK_HOLY_01 / Sacred Mend  heal 1.2× WIS power + cleanse 1; CD3

  SK_RUNE_01 / Sigil Bind   Magic 0.9× + Slow 2 รอบ; CD2

  SK_DARK_01 / Blood        1.7× damage; self-cost 5% maxHP; CD3
  Bargain                   

  SK_DRAGON_U / Dragonfall  Ultimate 2.0× AoE; Burn 2 รอบ; energy 100

  SK_FATE_U / Rewrite       Ultimate ยกเลิก debuff 2 + barrier ทีม 12%;
                            ไม่ย้อนความตาย

  SK_ECHO_01 / Echo Legion  สร้าง minion 40% base stats 3 รอบ; CD4

  SK_COMMAND_01 / Rally     ATK ทีม +12% 2 รอบ; CD3
  -----------------------------------------------------------------------

## โครงสร้างข้อมูลสกิล

id, name_key, family, tags, target_shape, coefficient, damage_type,
cost, cooldown, priority, conditions, effects\[\], animation_id, VFX_id,
SFX_id, tooltip_key. ใช้ effect primitives (damage, heal, status, summon,
modify, move, guard, cleanse) เพื่อสร้างสกิลใหม่โดยไม่แก้ engine

## ศัตรู 8 บทบาท

Bruiser (กายภาพ), Tank (บังหน้า), Assassin (ล้วงหลัง), Archer (ระยะไกล),
Caster (AOE), Hexer (debuff), Healer (sustain), Summoner (เพิ่มลูกน้อง).
แต่ละภูมิภาคใช้ 4--6 archetype พร้อม 1 modifier; 1.0 เป้าหมาย 50--70 enemy
variants

## บอส

มี intent เปิดเผยก่อนโจมตี, pattern 3--5 ท่า, phase ที่ HP 60/30%, counter
ที่ไม่ผูกกับคลาสเดียว. Rage หลัง 12 รอบเพื่อกัน stall; ทุก 3 รอบเพิ่ม damage 10% (cap
50%). ห้าม one-shot โดยไม่แจ้งภัย. Reward รับได้ครั้งแรกและ repeat pool ที่ต่ำกว่า

DESIGN BIBLE / 16

# 14 Permadeath, บาดเจ็บ และถอนตัว

## สถานะชีวิต

Healthy → Injured (บาดเจ็บจาก node/จบศึก HP ต่ำกว่า 30%) → Severe Injury
(ผ่าน Death's Door) → Fallen. Exhausted และ Cursed เป็น flags
แยกจากสถานะชีวิต. Injured ลด maxHP 10%, Severe ลด 20% และห้ามออกศึกจนรักษา.
Infirmary ใช้ Gold/ยาและจบ 1--2 encounter ที่ฐาน (ไม่ใช้เวลาจริง)

## Death's Door

เมื่อ lethal ครั้งแรกของ run ให้ HP = 1 และ Death's Door flag; ไม่ใช้กับ lethal
ที่เกิดจากการยืนยันสังเวยโดยชัดแจ้ง. ผู้เล่นเห็น pause warning; ally ช่วย Guard /
Heal ได้ แต่ flag ไม่รีเซ็ตจนกลับฐาน. lethal ครั้งถัดไป = Fallen; heal ไม่คืนสิทธิ์.
Deathless trait ให้ charge เพิ่ม 1 ต่อ run แต่ไม่สามารถคืนชีพหลัง Fallen

## ถอนตัวและผลแพ้

Camp ทุก 5 ชั้น: ถอนฟรี เก็บ loot ที่ได้และอัศวินรอด. ระหว่าง battle ใช้ Recall Seal
1 ชิ้นและต้องรอดจนจบรอบปัจจุบัน; ไม่มี seal ให้สั่งถอนแบบมีโทษ 1 รอบ (ศัตรูได้ action
ตามปกติ) และเสีย loot ที่ยังไม่ bank 30%. ผู้เล่นเห็นความเสี่ยงก่อนกด. ถ้า wipe จะเสีย
loot ที่ยังไม่ bank ทั้งหมด; ของ/เงินในคลังปลอดภัย

## บันทึกความตาย

เมื่อ Fallen ให้ atomic transaction: mark dead → ถอด gear ไป cache →
บันทึกสาเหตุ/ชั้น/เวลา/สถิติ → คำนวณ legacy ครั้งเดียว → ถอนจาก formation/roster.
ตัวตายไม่มีทางกลับเป็นคนเดิม; Spectral summon เป็น entity ชั่วคราว ไม่ใช่ฮีโร่เดิม

## Recovery และ anti-frustration

Cache อยู่ 3 run ถัดไปนับเฉพาะ run ที่เข้า segment นั้น; ส่งทีมไป node
พิเศษที่ชั้นเดิมหรือช่วง checkpoint ใกล้เคียง. กู้สำเร็จได้อุปกรณ์คืนตามรายการ (ไม่
duplicate); หากหมดอายุ salvage 20% ของมูลค่า. ใช้ UI แจ้งวันหมดอายุเป็นจำนวน
run. ไม่ต้องต่อสู้ซ้ำจากชั้น 1

  -----------------------------------------------------------------------
  **โหมด**              **กฎ**
  --------------------- -------------------------------------------------
  Standard (ค่าเริ่มต้น)    Death's Door 1 ครั้ง / run; recovery cache

  Iron Oath             ไม่มี Death's Door ยกเว้น trait; ไม่มี item recovery;
                        save slot แยก

  Story / Practice      ฝึกระบบใน slot แยก ไม่มีผลต่อ progression หลัก
  -----------------------------------------------------------------------

DESIGN BIBLE / 17

# 15 หอคอย 100 ชั้น / โครงสร้างโลก

  -----------------------------------------------------------------------
  **ชั้น**    **ภูมิภาค / ภัยหลัก**                    **บอสที่ชั้นท้าย**
  --------- ------------------------------------ ------------------------
  01--10    Whispering Woods • poison / beast    10 Briar Warden

  11--20    Crypt of Oaths • undead / curse      20 Bone Marshal

  21--30    Iron Catacombs • armor / traps       30 Iron Colossus

  31--40    Frozen Sanctum • freeze / slow       40 Frost Matriarch

  41--50    Sunken Cathedral • tide / silence    50 Drowned Saint

  51--60    Abyssal Court • fear / sacrifice     60 Abyss Duke

  61--70    Clockwork Citadel • constructs /     70 Clockwork Tyrant
            shields                              

  71--80    Dragon Dominion • breath / burn      80 Ancient Wyrm

  81--90    Astral Labyrinth • teleport /        90 Starless Oracle
            gravity                              

  91--100   Throne of Souls • mixed / fate       100 Hollow Regent
  -----------------------------------------------------------------------

## สูตรการสร้างชั้น

ทุกช่วง 10 ชั้น: 1 normal, 2 branch event/combat, 3 normal, 4 shop/rest, 5
mini-boss + camp, 6 elite, 7 event, 8 normal/elite, 9 rest + boss
preview, 10 main boss + checkpoint. ใช้ seeded generation เลือก enemy
formation, modifiers, reward และ event; ชั้น boss คง theme/pattern หลัก

## Mini-boss ทั้ง 10 (ชั้น 5,15,\...95)

Thorn Knight, Grave Twins, Chain Sentinel, Ice Revenant, Tide Watcher,
Blood Inquisitor, Gear Hound, Wyvern Guard, Void Archer, Oathbreaker.
แต่ละตัวสอนภัยหลักของบอสถัดไป เช่น freeze meter หรือ armor break

## Checkpoint และระดับยาก

เปิดชั้น 1 และ checkpoint 11/21/\...91 หลังชนะบอสที่ 10/20/\...90.
เลือกกลับไปช่วงก่อนหน้าได้ แต่ reward repeat ลด. ศัตรู tier F: stat factor = 1 +
0.045(F−1) + 0.0007(F−1)²; ปรับตาม encounter template ไม่ scale ตาม rarity
ผู้เล่น. เงื่อนไขเข้า segment แสดง recommended power, counters และ item supply
ไม่บังคับ power gate

DESIGN BIBLE / 18

# 16 เหตุการณ์ เส้นทาง และภารกิจ

50 event templates เป้าหมาย 1.0; ด้านล่างคือ 20 แกนหลักพร้อมผลที่ใช้สร้าง variant.
ระบบมี requirement, choice text, preview, outcome, follow-up flag และ
loot table. ความเสี่ยงทุกทางแสดงก่อนยืนยัน; ไม่สุ่ม permadeath โดยไม่มีทางเลือก.

  -----------------------------------------------------------------------
  **เหตุการณ์**           **ตัวเลือกและผลตัวอย่าง**
  --------------------- -------------------------------------------------
  Lost Shrine           บริจาค shard เพื่อ cleanse / ผ่านไป

  Cursed Chest          เปิดรับ relic + curse ที่แจ้ง / ไม่เปิด

  Wounded Knight        ใช้ยาเพื่อช่วย / ได้ข่าวหรือ companion ชั่วคราว

  Blacksmith Ghost      ซ่อม gear ด้วย gold / แลก rune

  Soul Merchant         ซื้อจาก pool ตามชั้น / เก็บเงิน

  Broken Bridge         ใช้ rope / สู้ elite ทางอ้อม

  Ancient Library       เลือกสูตร rune / คำใบ้วิวัฒนาการ

  Blood Altar           สละ HP ที่ระบุเพื่อ buff / ปฏิเสธ

  Hall of Mirrors       สู้เงาทีมเพื่อรับ reward / เลี่ยง

  Fallen Banner         กู้ตรา order / ได้ synergy boon

  Sealed Door           ใช้ key เพื่อเปิด side room / ข้าม

  Forgotten Grave       อ่านประวัติและรับ legacy clue / จากไป

  Dragon Egg            ปกป้องไข่ 2 รอบ / แลก heart fragment

  Time Rift             เลือกย้อน cooldown หรือฟื้น potion (ไม่ย้อน death)

  Silent Chapel         ปิด magic 1 encounter แลก relic / ปฏิเสธ

  Trial of Courage      ผ่าน challenge แบบไม่มี potion / ทางปกติ

  Astral Cartographer   จ่าย gold เพื่อเปิดแผนที่ node ถัดไป

  Supply Wagon          เลือกระหว่างยา / วัสดุคราฟต์ / shard

  Echo of the Fallen    พบ memory ของผู้ตาย; เปิด recovery clue

  Final Oath            เลือกสัญญาเปลี่ยนบอส pattern + ending flag
  -----------------------------------------------------------------------

Quest board: 3 ประเภท (hunt, recovery, exploration) รับได้ 3 งานพร้อมกัน
ไม่หมุนตามวันจริง. เปลี่ยนเมื่อจบ run. Reward ครั้งแรกสูงกว่า repeat และไม่มี deadline
จริง.

DESIGN BIBLE / 19

# 17 ฐานทัพ Knight Citadel

  -----------------------------------------------------------------------
  **อาคาร**             **หน้าที่ / ผลอัปเกรด**
  --------------------- -------------------------------------------------
  Summoning Hall        เปิด pool / banner / pity UI

  Training Ground       EXP conversion / mentor / catch-up

  Blacksmith            คราฟต์ / salvage / enhancement cap

  Arcane Library        สูตรสกิล / mastery / evolution clues

  Soul Temple           รูน / cleanse / Awakening

  Infirmary             รักษา injury / ลดต้นทุนพักฟื้น

  Knight Barracks       ช่อง roster / preset team

  Alchemy Lab           ยา / EXP crystal / Recall Seal

  Hall of Relics        คลัง relic / codex bonus

  Expedition Hall       งานสำรวจ / วัสดุ / เควส

  Hall of Fallen        สุสาน / Legacy Soul / memorial

  Tower Gate            checkpoint / route selection / Endless
  -----------------------------------------------------------------------

## การอัปเกรดฐาน

อาคาร level 1--5. ราคา baseline level ใหม่ N: Gold = 250×N², shard/วัสดุ =
20×N ตามประเภท; unlock milestone ชั้น 5/10/20/40/70. ไม่มีเวลารอจริง. UI
แสดงประโยชน์ตัวเลขและเงื่อนไขก่อนกด. ไม่เพิ่ม rarity odds โดยไม่ประกาศ

## Expedition

ส่ง reserve 1--3 ตัว (ไม่ใช่ทีมปัจจุบัน) ทำงานระยะ 1--3 encounter ที่ผู้เล่นเล่นจบ;
กลับมาพร้อมทรัพยากรและ EXP. ภารกิจทั่วไปปลอดภัย; challenge เสี่ยง injury
พร้อมแจ้งโอกาส ไม่ตายถาวรจากภารกิจเบื้องหลัง. ยกเลิกได้โดยเสีย reward

## ระบบถาวรและการจัดการ

คลัง gold/material/recipes, presets 5 ทีม, sort/filter, lock favorite,
compare gear, batch training, batch salvage ที่มี confirmation. อัศวินที่ lock
ห้าม retire/sacrifice แต่ไม่คุ้มกันความตายใน battle. แสดงความพร้อมทีมก่อนเริ่ม run

DESIGN BIBLE / 20

# 18 เศรษฐกิจและทรัพยากร

  -----------------------------------------------------------------------
  **ทรัพยากร**           **แหล่ง / ทางใช้**
  --------------------- -------------------------------------------------
  Gold                  battle, quests, salvage / train, craft, upgrades,
                        shop

  Soul Shard            battle, milestones / summon ปกติ 100

  Soul Crystal          boss, achievement / advanced summon

  EXP Crystal           training, expedition / EXP

  Fate Stone            elite, boss / evolution

  Awakening Core        boss tier สูง / awakening

  Rune Dust             salvage, rune trial / rune upgrade, reroll

  Ancient Relic         event, boss / hidden class, unique forge

  Tower Key             quest, checkpoint / side dungeon

  Legacy Soul           ผลงาน Fallen / permanent research

  Ore / Cloth / Bone    drop, expedition / equipment recipes

  Recall Seal / Potion  alchemy, shop / retreat / battle consumables
  -----------------------------------------------------------------------

## Reward baseline

ชั้น F normal: Gold = 25+8F, shard = 8+floor(F/5), EXP ตามบท 06; elite
×1.5, mini ×2, boss ×3 (EXP ใช้ multiplier แยก). Loot roll ปกติ 35%, elite
70%, boss 100%; first clear boss ได้ Soul Crystal 1 และ Fate Stone 1.
แสดง reward ก่อนเลือกเส้นทาง

ตัวอย่างตัวอย่าง run 5 encounter: normal 3 ครั้ง + elite 1 + mini 1 ได้ shard
ประมาณ 54--57; quest สอนเล่น +100 shard ทำให้ summon ได้เร็ว.
เป้าหมายหลังปลดล็อกฐาน: 1--3 normal summons ต่อ run ที่ผ่านครบช่วง. ปรับจริงจาก
telemetry ไม่ลด reward เพียงเพื่อยืดเวลา

## ป้องกันการติดหล่ม

ชุดอัศวินฟรีเมื่อไม่มีทีม, ฝึก catch-up, recycle gear, ไม่มีค่าเข้าหอคอยหลัก, repeat
loot ขั้นต่ำ, ไม่มีดอกเบี้ย/ค่าใช้จ่ายตามเวลา. การซื้อขั้นสูงต้องไม่บังคับกาชาเพิ่มจนเล่นไม่ได้.
กำหนด cap โบนัส legacy เพื่อไม่ให้ฟาร์มตายคุ้มกว่าเล่นรอด

DESIGN BIBLE / 21

# 19 สุสาน มรดก และการเล่นซ้ำ

## Hall of Fallen Knights

บันทึกชื่อ, portrait seed, class/evolution, rarity, level, trait,
วันอัญเชิญ/เสียชีวิต, ชั้นสูงสุด, ฆ่าศัตรู/บอส, damage/heal/guard, สาเหตุ, เพื่อนร่วมทีม
และ item cache ID. Sort by level, class, honor; favorite memorial 20
ตัวและมี archive ทั้งหมด (ใช้ข้อมูล compact ไม่ต้องเก็บ sprite ซ้ำ)

## Legacy Soul

สูตร baseline = floor(level/10) + bossKillsUnique×2 +
floor(highestFloor/10) + honorMilestones (สูงสุด 30 ต่อชีวิต). ต้องมีอย่างน้อย 5
encounters ที่มีส่วนร่วม และได้รางวัลตาม unique achievement ต่อบุคคล. การ
retire/สังเวยที่ตั้งใจไม่ให้ legacy ปกติ. จ่ายครั้งเดียวด้วย fallen ID; ห้าม replay
transaction

## การใช้มรดก

ปลดล็อก codex/สูตรเฉพาะ, mentor research, โบนัสประเภทเล็ก ๆ. โบนัส stat
legacy รวมสูงสุด 15% ต่อ stat, ไม่เพิ่ม rarity chance. Research เช่น Dark Oath
+1% ATK Dark ต่อขั้น สูงสุด 3 ขั้น; Sword Memory +2% mastery gain สูงสุด 10%;
ไม่ส่งคืนอัศวินตัวเดิม

## Codex และความสำเร็จ

แสดง discovered / summoned / evolved / fallen; silhouette สำหรับของไม่พบ;
บันทึก boss patterns, relic, event endings, evolution clues. Achievement
เช่น First Oath, First Fallen, Common Legend (Common ถึงชั้น 100), No
Retreat, Six Orders, Relic Hunter. ไม่บังคับ Primordial 0.05% เพื่อจบ 100%
achievement

## Endgame

Endless เปิดเมื่อจบชั้น 100; ทุก 10 ชั้นเลือก curse modifier 1 ใน 3; ทุก 25 ชั้นมี
remix boss. New Journey เป็น save slot ใหม่พร้อม codex unlock เชิง cosmetic
เท่านั้น หรือเลือก NG+ modifier โดยชัดเจน. ไม่มี leaderboard ออนไลน์ใน 1.0; local
records, seed challenge แบบแชร์รหัสได้

DESIGN BIBLE / 22

# 20 UX, UI และการเข้าถึง

  -----------------------------------------------------------------------
  **หน้าจอ**             **ความสามารถหลัก**
  --------------------- -------------------------------------------------
  Title / Save          New, Continue, 3 slots, Settings, Credits

  Citadel Hub           อาคาร 12 แห่ง + notification ตามเงื่อนไข

  Summoning             pool, odds, pity, skip animation, reveal, compare

  Roster                filter, sort, lock, inspect, batch train, retire

  Knight Detail         stats, gear, skill, mastery, Fate Tree, evolution

  Forge / Alchemy       recipe, compare, material count, confirmation

  Formation             2 front / 3 back, presets, synergy preview, AI

  Tower Map             route, danger, reward, checkpoint, retreat

  Battle                intent, HP/energy, pause, speed, skill, log, item

  Results               loot banked/unbanked, EXP, injury, Fallen,
                        choices

  Hall / Codex          memorial, unlock progress, clue, records

  Settings              language, controls, graphics, audio,
                        accessibility
  -----------------------------------------------------------------------

## ข้อกำหนดการใช้งาน

Desktop mouse/keyboard เป็นหลัก; controller หลัง vertical slice. Tab/arrow
navigate, Enter ยืนยัน, Esc ย้อน/พักเกม; hotkeys ปรับได้. Tooltip stat
และสูตรแบบสั้น/ละเอียด. UI scale 80--150%, contrast, icon+text
ไม่ใช้สีอย่างเดียว, screen shake toggle, reduced flash, speed toggle,
readable font และ skip summon animation

## Localization

เริ่ม TH/EN; text key แยกจาก code, plural/context, ไม่มีตัวอักษรฝังใน sprite.
เตรียม CJK และ ID/PT-BR/ES ตาม demand. ตรวจ text overflow และฟอนต์ทุกภาษา.
ชื่อเฉพาะคง glossary. ไม่แปล code ID

## ความปลอดภัยของการตัดสินใจ

ยืนยันก่อน retire, สังเวย, ตีบวกระดับสูง, ใช้ rare relic, ถอนตัวเสีย loot.
แสดงสิ่งที่จะเสีย/ได้รับ. autosave icon ชัด ไม่ขัดจังหวะ combat. UI ไม่ซ่อน odds
หรือใช้ real-money dark patterns

DESIGN BIBLE / 23

# 21 Pixel Art, Animation และเสียง

## Art direction

Dark fantasy Gothic / medieval ผสมธีมตระกูลแบบควบคุม palette. อัศวินมี
silhouette อ่านได้จากระยะไกล: helmet, shoulder, weapon, cape, stance;
ตัวระดับสูงเพิ่มรายละเอียด/FX ไม่ขยายทุกตัวจนอ่านสนามไม่ออก. UI หิน เหล็ก ทองหม่น
แสงวิญญาณ cyan/purple; ใช้สีธาตุร่วมกับสัญลักษณ์

## ขนาดและ pipeline

Base viewport 640×360, integer scale เป็น 1280×720 / 1920×1080; UI
ปรับสเกลอิสระ. Knight sprite cell 96×96 (boss 192×192 ถึง 384×256);
baseline/pivot คงที่. 6--8 frame idle/walk/attack, 4--6 hit/guard, 6--10
skill/ultimate/death; reuse body rig/weapon layers และ FX atlas
เพื่อคุมภาระ. Facing ฝั่งผู้เล่นไปขวา ศัตรูไปซ้าย; ห้าม mirror โล่/ตราที่ผิดด้านโดยไม่ตรวจ

## Combat feel

Anticipation → impact frame → recovery; hit stop 40--70ms เฉพาะจุดสำคัญ,
shake toggle, slash trail, damage numbers, telegraph ก่อนท่าบอส,
อนิเมชันไม่เป็นตัวกำหนดผล simulation. Death's Door มี cue ชัด; Fallen
fade/วิญญาณออกแบบไม่ต้อง gore

## Asset manifest

ต่อคลาส: portrait 1, idle/walk/basic/skill/hit/guard/death/ultimate, icon
4, weapon/armor layers ตามต้องการ, palette variants, VFX/SFX refs.
Naming: knight\_\<class_id\>\_\<form\>\_\<anim\>\_fNN.png; atlas +
metadata JSON; PNG alpha, nearest filtering, ไม่ฝังข้อความ

## Sound

เพลงฐานสงบหม่น, หอคอย 10 biome motifs แบบวนลูป, boss intensity layers,
summon reveal, armor clang, weapon family impacts, healing, death bell.
Separate buses Master/Music/SFX/UI; ducking สั้นเมื่อ ultimate; volume
sliders. ใช้เสียงที่มีสิทธิ์เชิงพาณิชย์และเก็บ license provenance

DESIGN BIBLE / 24

# 22 สถาปัตยกรรมเทคนิคและข้อมูล

## เอนจินและโครงสร้าง

Godot 4.x 2D / GDScript typed เป็นข้อเสนอเริ่มต้น; เลือกรุ่น stable ณ
วันที่เริ่มโครงการและ lock version. Offline-first, data-driven, ไม่มี backend
สำหรับ core gameplay. Scene: Boot → MainMenu → Citadel → TowerMap →
Battle → Results. Autoload: SaveService, DataRegistry, RNGService,
Audio, Locale, SceneRouter

## แยก simulation จาก presentation

BattleEngine รับ immutable snapshot + command + seed state → ส่ง
events/delta/result. UI/animation subscribe event queue; ห้ามแก้ HP โดย
animation. TurnController ใช้ state machine INIT → ROUND_START → ACTOR →
RESOLVE → ROUND_END → WIN/LOSS/RETREAT. ใช้ seeded RNG streams แยก
summon/loot/map/combat เพื่อ replay และเทสต์

## Data schema (หลัก)

KnightInstance: uuid, class_id, rarity, affinity, growth, stat_rolls,
trait_ids, level, xp, equipment_ids, skill_ids, mastery, fate_nodes,
life_state, flags, history. ClassDef: id, family, roles, weapon_tags,
base/growth, skills, evolution_edges, asset_refs. ItemInstance: uuid,
def_id, tier, enhance, affixes, sockets, owner_id. Run: run_id,
seed/state, floor, route, formation, HP/energy, pending loot, encounter
state

Save: schema_version, profile, roster, inventory, base_levels, unlocks,
pity, fallen, legacy_tx_ids, run, RNG states, quest state. IDs ใช้ stable
string; definitions JSON/CSV → validation → Godot Resources. ใช้
integer/fixed rounding ตามสูตรกลาง; validate missing refs, duplicate IDs,
invalid graph, odds sum 100

## Save และความทนทาน

เขียน temp file → flush → atomic replace; เก็บ backup 2 รุ่นและ checksum
สำหรับ corruption (ไม่อ้างว่าเป็น anti-cheat). transaction ID สำหรับ
summon/death/reward/gear recovery ป้องกันซ้ำ. Resume action boundary;
migration schema version; test kill-process ในทุก transaction. Steam
Cloud optional sync เมื่อออกเกม ตรวจ conflict ให้เลือก ไม่ overwrite เงียบ

## เป้าหมาย performance

60 FPS ที่ 1080p บน PC ระดับเริ่มต้นเป้าหมาย; ทดสอบจริงบนเครื่องขั้นต่ำก่อนประกาศ
spec. Pool VFX, atlas batching, limit active minions/particles, ไม่สร้าง
node ใน hot loop. ไม่ต้องมี server สำหรับเกมหลัก

DESIGN BIBLE / 25

# 23 Production scope และแผนแบ่งเฟส

  -----------------------------------------------------------------------
  **เฟส**           **งานหลัก / เกณฑ์ผ่าน**
  ----------------- -----------------------------------------------------
  P0 Foundation     repo, data schema, scene, deterministic battle, save;
                    test 100 seeded encounters ไม่ crash

  P1 Playable loop  6 คลาส, 5 ชั้น, summon, train, gear, combat, death,
                    legacy; เล่น 3 run จบโดยไม่ติดหล่ม

  P2 Vertical slice 12 คลาส, 10 ชั้น, 1 biome ครบ, 2 บอส, UI/FX/audio
                    representative; 30 นาที loop สนุก

  P3 Demo           18 คลาส, 20 ชั้น, 4 บอส, 5 อาคารทำงาน, TH/EN, tutorial;
                    QA + feedback จากผู้เล่นจริง

  P4 Alpha          30--40 คลาส, 30 ชั้น, ทุกอาคาร, mastery, evolution,
                    traits, recovery; ระบบครบ end-to-end

  P5 Content 1.0    60 คลาส, 100 ชั้น, 20 บอส, 150 items, 50 events, 60
                    traits; balance & localization

  P6 Release        save migration, accessibility, achievements, store
  candidate         assets, bug triage, performance

  P7 Expansion      180 archetypes, 18 families, 100+ traits, Endless
                    remix, 20 คลาสใหม่เมื่อมี capacity
  -----------------------------------------------------------------------

## กฎการทำงานทีละเฟส

แต่ละเฟสมี playable build, changelog, data snapshot, test checklist, asset
manifest, known issues. ห้ามเริ่มสร้างภาพ 180 ตัวก่อน P2 combat feel ผ่าน. ทำ
prototype ด้วย placeholder ก่อน แล้วแทน art ผ่าน asset ID. Gate จากผลทดสอบ
ไม่ใช่จำนวนหน้าจอที่สร้าง

## งานที่ทำได้ขนานกัน

Design: สูตรและ data; Programmer: simulation/save/UI; Art: 6 ตัวต้นแบบ +
VFX; Audio: core SFX; QA: seeds/edge cases. ใช้ git + branch review,
semantic version, build zip พร้อมไฟล์เปิดเล่น, ไม่มี dependency install
สำหรับผู้เล่นปลายทาง

## ขอบเขตใหญ่ระยะยาว

18 ตระกูล ×10 = 180; ต่อไป 20 ตระกูล ×10 = 200. รูปลักษณ์สูงสุด 600 หากทำ 3 form
ต่อคลาส (เป้าหมาย ไม่ใช่งาน 1.0). 400+ สกิลและ 500 gear variants เป็น content
roadmap; reuse primitives และ art layers

DESIGN BIBLE / 26

# 24 QA, Balance, Steam และความเสี่ยง

## Test matrix

• Summon: 1M rolls แบบ offline ตรวจ odds/pity/pool/slot/atomic; ตรวจ
probability sum และแต่ละ tier ไม่ต่ำกว่าที่ประกาศ

• Combat: lethal, DOT, simultaneous death, guard chains, reflect, minion
cap, boss stagger, speed/tie, all targets dead, round limit;
deterministic replay hash

• Progression: XP overflow, level 100, evolve invalid, gear 2H, respec,
stat cap, rarity/level labels, trait conflicts

• Economy/save: gold ไม่ติดลบ, full inventory, crash during
summon/death/reward, cache expired, migration, corrupted save, cloud
conflict

• UX: 720p/1080p/1440p, ไทย/อังกฤษยาว, keyboard only, reduced motion,
speed/pause, controller ถ้า scope ผ่าน

## KPI สำหรับ playtest (เป้าหมาย ไม่ใช่ข้อมูลตลาด)

Tutorial completion ≥80%; median first run 15--25 นาที; team rebuild หลัง
wipe ≤5 นาที; ผู้เล่นอธิบายสาเหตุการตายได้ ≥80%; ทดสอบอย่างน้อย 10--20 คนช่วง demo
และเก็บเหตุผลที่เลิก. ใช้ optional telemetry แบบยินยอม หรือแบบฟอร์ม ไม่บังคับออนไลน์

## Steam และธุรกิจ

ขายขาดเป้าหมาย USD 9.99--14.99 (ทดสอบ positioning/region pricing); demo
ฟรี; ไม่มี microtransaction สุ่ม. เตรียม capsule, trailer gameplay,
screenshots, TH/EN copy, achievements และ cloud optional. ตรวจ
Steamworks release rules ณ ตอนส่งจริง;
ชื่อและเครื่องหมายการค้าต้องตรวจซ้ำก่อนเปิดร้าน

## ความเสี่ยงและการแก้

Scope creep → phase gate; grind → catch-up; loss aversion →
retreat/readable danger; gacha rarity dominates →
growth/utility/counters; art load → modular sprites; stale builds →
deterministic tests; RNG exploit → save transaction; legal/IP → original
names/assets และ license records. บันทึก open decisions และแก้ GDD
ก่อนเปลี่ยนระบบ

DESIGN BIBLE / 27

# ภาคผนวก A1 สารานุกรมอัศวิน 001--020

ชื่อ archetype ชั่วคราว • กลไกสกิลตัวอย่าง • ไม่ใช่ตัวละครจาก IP อื่น

## 01 Martial Knights / อาวุธกายภาพ

  -------------------------------------------------------------------------
  **ID / Class**             **Role**   **กลไก signature**
  -------------------------- ---------- -----------------------------------
  K001 Sword Knight          DPS        Cleave: ฟันเป้าหมายและเพิ่มผลเมื่อ Mark

  K002 Greatsword Knight     DPS        Heavy Sweep: ฟันหมู่แลก speed

  K003 Shield Knight         Tank       Intercept: ปกป้องพันธมิตร

  K004 Dualblade Knight      DPS        Twin Cut: โจมตีสองครั้ง

  K005 Lance Knight          DPS        Pierce: ทะลุเกราะแนวหน้า

  K006 Halberd Knight        Control    Hook: ดึงศัตรูหลังมาหน้า

  K007 Axe Knight            DPS        Sunder: ลด armor

  K008 Hammer Knight         Control    Crush: เพิ่ม stagger

  K009 Flail Knight          DPS        Chain Swing: ลดผล block

  K010 Gauntlet Knight       DPS        Combo Fist: สะสม combo
  -------------------------------------------------------------------------

## 02 Guardian Knights / ผู้พิทักษ์

  -------------------------------------------------------------------------
  **ID / Class**             **Role**   **กลไก signature**
  -------------------------- ---------- -----------------------------------
  K011 Guardian Knight       Tank       Guardian Oath: รับ hit แทน

  K012 Fortress Knight       Tank       Fortify: armor สูงแต่ speed ต่ำ

  K013 Iron Knight           Tank       Iron Skin: ลด physical damage

  K014 Sentinel Knight       Tank       Watch: counter เมื่อ ally โดน

  K015 Bastion Knight        Tank       Wall: barrier ให้แนวหน้า

  K016 Royal Guard           Tank       Royal Escort: ปกป้องหัวหน้าทีม

  K017 Tower Knight          Tank       Tower Shield: ลด ranged damage

  K018 Mirror Knight         Tank       Reflect: สะท้อนบางส่วน มี cap

  K019 Aegis Knight          Support    Aegis Dome: barrier ทีม

  K020 Immortal Knight       Tank       Last Stand: ward ก่อน lethal ไม่ชุบชีวิต
  -------------------------------------------------------------------------

Role เป็นตัวตั้งต้น; class family, ธาตุ, rarity และ evolution eligibility
เป็นข้อมูลคนละช่อง. ตัวอย่างสกิลต้องผ่าน balance ก่อน production.

DESIGN BIBLE / 28

# ภาคผนวก A2 สารานุกรมอัศวิน 021--040

ชื่อ archetype ชั่วคราว • กลไกสกิลตัวอย่าง • ไม่ใช่ตัวละครจาก IP อื่น

## 03 Ranged Knights / ระยะไกล

  -------------------------------------------------------------------------
  **ID / Class**             **Role**   **กลไก signature**
  -------------------------- ---------- -----------------------------------
  K021 Bow Knight            DPS        Piercing Bolt: ยิงสองเป้าแนวเดียว

  K022 Crossbow Knight       DPS        Heavy Bolt: เจาะ armor

  K023 Longbow Knight        DPS        Far Shot: เล็งแนวหลัง

  K024 Javelin Knight        DPS        Throw: mark ศัตรู

  K025 Ballista Knight       DPS        Siege Shot: เจาะแนวหน้า มี windup

  K026 Gun Knight            DPS        Rune Shot: โจมตีแม่นแต่ reload

  K027 Cannon Knight         DPS        Blast: splash และ cooldown สูง

  K028 Arcane Archer Knight  DPS        Spell Arrow: magic projectile

  K029 Chainblade Knight     Control    Chain Pull: ดึงเป้า

  K030 Phantom Archer        DPS        Ghost Shot: ข้าม guard บางส่วน
  -------------------------------------------------------------------------

## 04 Holy Knights / ศักดิ์สิทธิ์

  -------------------------------------------------------------------------
  **ID / Class**             **Role**   **กลไก signature**
  -------------------------- ---------- -----------------------------------
  K031 Paladin               Support    Sacred Mend: รักษาและ cleanse

  K032 Crusader              DPS        Holy Strike: โบนัสต่อ undead

  K033 Templar               Control    Spell Seal: silence

  K034 Dawn Knight           Support    Dawn Aura: regen ทีม

  K035 Radiant Knight        DPS        Light Ray: โจมตีแนวเดียว

  K036 Judgment Knight       DPS        Verdict: เพิ่ม damage ต่อ cursed

  K037 Oracle Knight         Support    Foresee: แสดง intent เพิ่ม + ward

  K038 Seraph Knight         Support    Seraph Wings: heal หมู่

  K039 Saint Knight          Support    Purify: ลบ debuff 2

  K040 Divine Knight         Hybrid     Divine Oath: barrier แล้ว counter
  -------------------------------------------------------------------------

Role เป็นตัวตั้งต้น; class family, ธาตุ, rarity และ evolution eligibility
เป็นข้อมูลคนละช่อง. ตัวอย่างสกิลต้องผ่าน balance ก่อน production.

DESIGN BIBLE / 29

# ภาคผนวก A3 สารานุกรมอัศวิน 041--060

ชื่อ archetype ชั่วคราว • กลไกสกิลตัวอย่าง • ไม่ใช่ตัวละครจาก IP อื่น

## 05 Dark Knights / ทมิฬ

  -------------------------------------------------------------------------
  **ID / Class**             **Role**   **กลไก signature**
  -------------------------- ---------- -----------------------------------
  K041 Black Knight          DPS        Black Cleave: bonus ต่อเป้า HP ต่ำ

  K042 Dark Knight           DPS        Blood Bargain: self-cost เพิ่ม damage

  K043 Death Knight          Hybrid     Soul Drain: lifesteal

  K044 Blood Knight          DPS        Blood Edge: damage ตาม HP ที่หาย

  K045 Doom Knight           Control    Doom Mark: delayed damage

  K046 Abyss Knight          DPS        Abyss Gate: magic AoE

  K047 Dread Knight          Control    Dread Aura: weaken

  K048 Fallen Knight         Hybrid     Broken Oath: buff จาก debuff ตนเอง

  K049 Cursed Knight         DPS        Curseblade: curse แลกพลัง

  K050 Executioner Knight    DPS        Finisher: bonus ต่อ HP ต่ำ ไม่ instant
                                        kill boss
  -------------------------------------------------------------------------

## 06 Elemental Knights / ธาตุ

  -------------------------------------------------------------------------
  **ID / Class**             **Role**   **กลไก signature**
  -------------------------- ---------- -----------------------------------
  K051 Flame Knight          DPS        Ember Cut: burn

  K052 Frost Knight          Control    Frostbind: freeze / break meter

  K053 Tide Knight           Support    Tide Shift: heal และ slow

  K054 Storm Knight          DPS        Gale Chain: โจมตีหลายเป้า

  K055 Thunder Knight        DPS        Thunder Arc: เพิ่ม stagger

  K056 Earth Knight          Tank       Stone Skin: armor buff

  K057 Nature Knight         Support    Root Mend: regen / root

  K058 Magma Knight          DPS        Magma Pool: burn AoE

  K059 Crystal Knight        Tank       Crystal Shell: barrier เมื่อถูก crit

  K060 Sand Knight           Control    Sandstorm: blind
  -------------------------------------------------------------------------

Role เป็นตัวตั้งต้น; class family, ธาตุ, rarity และ evolution eligibility
เป็นข้อมูลคนละช่อง. ตัวอย่างสกิลต้องผ่าน balance ก่อน production.

DESIGN BIBLE / 30

# ภาคผนวก A4 สารานุกรมอัศวิน 061--080

ชื่อ archetype ชั่วคราว • กลไกสกิลตัวอย่าง • ไม่ใช่ตัวละครจาก IP อื่น

## 07 Arcane Knights / เวทมนตร์

  -------------------------------------------------------------------------
  **ID / Class**             **Role**   **กลไก signature**
  -------------------------- ---------- -----------------------------------
  K061 Spell Knight          DPS        Spellblade: magic strike

  K062 Rune Knight           Control    Sigil Bind: slow

  K063 Mana Knight           Support    Mana Flow: energy ally

  K064 Arcane Knight         DPS        Arcane Burst: magic AoE

  K065 Eldritch Knight       Control    Unseen Seal: curse และ weaken

  K066 Chrono Knight         Support    Time Shift: ลด CD ไม่ย้อน death

  K067 Gravity Knight        Control    Gravity Well: slow หมู่

  K068 Void Knight           DPS        Void Lance: ignore resist บางส่วน

  K069 Dimension Knight      Control    Rift Step: สลับตำแหน่ง legal

  K070 Fate Knight           Support    Rewrite: cleanse และ ward
  -------------------------------------------------------------------------

## 08 Assassin Knights / ลอบสังหาร

  -------------------------------------------------------------------------
  **ID / Class**             **Role**   **กลไก signature**
  -------------------------- ---------- -----------------------------------
  K071 Shadow Knight         DPS        Shadowstep: flank

  K072 Assassin Knight       DPS        Weak Point: crit vs marked

  K073 Phantom Knight        DPS        Phase Dodge: evade 1 hit

  K074 Silent Knight         Control    Silent Cut: silence

  K075 Night Knight          DPS        Nightfall: bonus เมื่อศัตรู blind

  K076 Venom Knight          DPS        Venom Blade: poison stack

  K077 Raven Knight          Support    Scout: mark เป้าหลัง

  K078 Reaper Knight         DPS        Harvest: ฟื้น energy เมื่อ kill

  K079 Blink Knight          DPS        Blink Strike: bypass front

  K080 Mist Knight           Control    Mist Veil: blind และ evade
  -------------------------------------------------------------------------

Role เป็นตัวตั้งต้น; class family, ธาตุ, rarity และ evolution eligibility
เป็นข้อมูลคนละช่อง. ตัวอย่างสกิลต้องผ่าน balance ก่อน production.

DESIGN BIBLE / 31

# ภาคผนวก A5 สารานุกรมอัศวิน 081--100

ชื่อ archetype ชั่วคราว • กลไกสกิลตัวอย่าง • ไม่ใช่ตัวละครจาก IP อื่น

## 09 Dragon Knights / มังกร

  -------------------------------------------------------------------------
  **ID / Class**             **Role**   **กลไก signature**
  -------------------------- ---------- -----------------------------------
  K081 Dragon Knight         DPS        Dragonfall: burn AoE

  K082 Wyvern Knight         DPS        Dive: ตีแนวหลัง

  K083 Dracolich Knight      Summon     Bone Wyrm: minion ชั่วคราว

  K084 Inferno Dragon Knight DPS        Inferno: burn stack

  K085 Frost Dragon Knight   Control    Frost Breath: slow หมู่

  K086 Thunder Dragon Knight DPS        Thunder Dive: stagger

  K087 Abyss Dragon Knight   DPS        Abyss Breath: curse หมู่

  K088 Ancient Dragon Knight Tank       Ancient Scales: reduction

  K089 Celestial Dragon      Support    Sky Blessing: ward ทีม
  Knight                                

  K090 Dragon Emperor        Hybrid     Dragon Command: buff dragon ally
  -------------------------------------------------------------------------

## 10 Beast Knights / สัตว์อสูร

  -------------------------------------------------------------------------
  **ID / Class**             **Role**   **กลไก signature**
  -------------------------- ---------- -----------------------------------
  K091 Lion Knight           Support    Lion Roar: ATK ทีม

  K092 Wolf Knight           DPS        Pack Hunt: combo กับ ally

  K093 Tiger Knight          DPS        Pounce: flank crit

  K094 Bear Knight           Tank       Bear Guard: HP / guard

  K095 Eagle Knight          DPS        Sky Hunt: mark ranged

  K096 Serpent Knight        Control    Coil: slow และ poison

  K097 Spider Knight         Control    Web: immobilize / break

  K098 Scorpion Knight       DPS        Sting: poison เจาะเกราะ

  K099 Phoenix Knight        Support    Ash Ward: ป้องกัน lethal ไม่คืน Fallen

  K100 Hydra Knight          DPS        Many Fangs: multi-hit
  -------------------------------------------------------------------------

Role เป็นตัวตั้งต้น; class family, ธาตุ, rarity และ evolution eligibility
เป็นข้อมูลคนละช่อง. ตัวอย่างสกิลต้องผ่าน balance ก่อน production.

DESIGN BIBLE / 32

# ภาคผนวก A6 สารานุกรมอัศวิน 101--120

ชื่อ archetype ชั่วคราว • กลไกสกิลตัวอย่าง • ไม่ใช่ตัวละครจาก IP อื่น

## 11 Spirit Knights / วิญญาณ

  -------------------------------------------------------------------------
  **ID / Class**             **Role**   **กลไก signature**
  -------------------------- ---------- -----------------------------------
  K101 Ghost Knight          Tank       Phase: ลด physical รอบหนึ่ง

  K102 Wraith Knight         DPS        Spirit Drain: ดูด energy

  K103 Skeleton Knight       Tank       Bone Armor: barrier

  K104 Revenant Knight       DPS        Vengeance: bonus เมื่อ ally fallen

  K105 Spectral Knight       DPS        Spirit Blade: magic damage

  K106 Lich Knight           Summon     Bone Servant: เรียกลูกน้อง

  K107 Dullahan Knight       Control    Headless Charge: fear

  K108 Soul Knight           Support    Soul Link: share heal

  K109 Hollow Knight\*       Tank       Empty Shell: ต้าน curse

  K110 Grave Knight          Control    Grave Seal: ลด healing
  -------------------------------------------------------------------------

## 12 Summoner Knights / อัญเชิญ

  -------------------------------------------------------------------------
  **ID / Class**             **Role**   **กลไก signature**
  -------------------------- ---------- -----------------------------------
  K111 Summoner Knight       Summon     Call: เรียก spirit

  K112 Spiritcaller Knight   Summon     Spirit Chorus: support minion

  K113 Beastmaster Knight    Summon     Beast Bond: beast minion

  K114 Necromancer Knight    Summon     Bone Legion: undead minion

  K115 Puppet Knight         Summon     Marionette: minion guard

  K116 Golem Knight          Summon     Stone Golem: tank minion

  K117 Demoncaller Knight    Summon     Demon Pact: minion แลก HP

  K118 Echo Knight           Summon     Echo: clone พลังลดลง

  K119 Legion Knight         Summon     Legion Call: 2 minion อ่อน

  K120 Ancestral Knight      Summon     Ancestor Ward: spirit barrier
  -------------------------------------------------------------------------

\* Hollow Knight เป็นชื่อเกมที่มีอยู่แล้ว: ให้เปลี่ยนชื่อ archetype ก่อนเผยแพร่ เช่น
Empty Shell Knight (ยังไม่ตรวจสิทธิ์ชื่อใหม่).

DESIGN BIBLE / 33

# ภาคผนวก A7 สารานุกรมอัศวิน 121--140

ชื่อ archetype ชั่วคราว • กลไกสกิลตัวอย่าง • ไม่ใช่ตัวละครจาก IP อื่น

## 13 Mounted Knights / พาหนะ

  -------------------------------------------------------------------------
  **ID / Class**             **Role**   **กลไก signature**
  -------------------------- ---------- -----------------------------------
  K121 Cavalier              DPS        Charge: bonus ต้นรอบ

  K122 Heavy Cavalier        Tank       Armored Charge: guard + hit

  K123 Pegasus Knight        Support    Sky Escort: ปกป้องแนวหลัง

  K124 Griffin Knight        DPS        Gryphon Dive: flank

  K125 Nightmare Knight      Control    Nightmare Ride: fear

  K126 Mammoth Knight        Tank       Trample: stagger แนวหน้า

  K127 Raptor Knight         DPS        Raptor Rush: multi-hit

  K128 Chariot Knight        DPS        Chariot Sweep: AoE แนวหน้า

  K129 Unicorn Knight        Support    Purity Ride: cleanse

  K130 Leviathan Knight      Hybrid     Sea Charge: tide barrier
  -------------------------------------------------------------------------

## 14 Eastern Knights / ตะวันออก

  -------------------------------------------------------------------------
  **ID / Class**             **Role**   **กลไก signature**
  -------------------------- ---------- -----------------------------------
  K131 Samurai Knight        DPS        Iaijutsu: burst ต้นรอบ

  K132 Ronin Knight          DPS        Lone Blade: bonus เมื่อ ally น้อย

  K133 Oni Knight            DPS        Oni Smash: stagger

  K134 Shogun Knight         Support    War Command: buff formation

  K135 Jade Knight           Tank       Jade Shell: ward

  K136 Imperial Knight       Tank       Imperial Guard: intercept

  K137 Qi Knight             Hybrid     Qi Surge: self heal + magic strike

  K138 Heaven Sword Knight   DPS        Sky Sword: ranged magic

  K139 Lotus Knight          Support    Lotus Bloom: cleanse และ regen

  K140 Asura Knight          DPS        Asura Fury: multi-hit self-cost
  -------------------------------------------------------------------------

Role เป็นตัวตั้งต้น; class family, ธาตุ, rarity และ evolution eligibility
เป็นข้อมูลคนละช่อง. ตัวอย่างสกิลต้องผ่าน balance ก่อน production.

DESIGN BIBLE / 34

# ภาคผนวก A8 สารานุกรมอัศวิน 141--160

ชื่อ archetype ชั่วคราว • กลไกสกิลตัวอย่าง • ไม่ใช่ตัวละครจาก IP อื่น

## 15 Mechanical Knights / จักรกล

  -------------------------------------------------------------------------
  **ID / Class**             **Role**   **กลไก signature**
  -------------------------- ---------- -----------------------------------
  K141 Steel Knight          Tank       Steel Plate: armor buff

  K142 Steam Knight          DPS        Steam Burst: splash

  K143 Clockwork Knight      Support    Gear Shift: speed buff

  K144 Cyber Knight          Control    Disrupt: ลด energy

  K145 Plasma Knight         DPS        Plasma Edge: magic pierce

  K146 Titan Knight          Tank       Titan Frame: HP และ stagger resist

  K147 Automaton Knight      DPS        Auto Strike: counter จำกัด

  K148 Nano Knight           Support    Repair: heal / barrier

  K149 Quantum Knight        Control    Quantum Step: เปลี่ยนตำแหน่ง

  K150 Omega Knight          DPS        Overload: burst แลก cooldown
  -------------------------------------------------------------------------

## 16 Cosmic Knights / จักรวาล

  -------------------------------------------------------------------------
  **ID / Class**             **Role**   **กลไก signature**
  -------------------------- ---------- -----------------------------------
  K151 Solar Knight          DPS        Solar Flare: burn / blind

  K152 Lunar Knight          Support    Moon Ward: resist buff

  K153 Star Knight           DPS        Starfall: magic multi-target

  K154 Eclipse Knight        Hybrid     Eclipse: light/dark switch

  K155 Astral Knight         Support    Astral Map: reveal route bonus

  K156 Nebula Knight         Control    Nebula Veil: blind หมู่

  K157 Comet Knight          DPS        Comet Rush: burst / stagger

  K158 Galaxy Knight         DPS        Galaxy Spiral: damage แบ่งหลายเป้า

  K159 Black Hole Knight     Control    Singularity: pull / slow

  K160 Eternal Knight        Tank       Eternal Ward: ลด DOT
  -------------------------------------------------------------------------

Role เป็นตัวตั้งต้น; class family, ธาตุ, rarity และ evolution eligibility
เป็นข้อมูลคนละช่อง. ตัวอย่างสกิลต้องผ่าน balance ก่อน production.

DESIGN BIBLE / 35

# ภาคผนวก A9 สารานุกรมอัศวิน 161--180

ชื่อ archetype ชั่วคราว • กลไกสกิลตัวอย่าง • ไม่ใช่ตัวละครจาก IP อื่น

## 17 Strategic Knights / บัญชาการ

  -------------------------------------------------------------------------
  **ID / Class**             **Role**   **กลไก signature**
  -------------------------- ---------- -----------------------------------
  K161 Commander Knight      Support    Rally: ATK ทีม

  K162 Banner Knight         Support    Banner: aura ตามตำแหน่ง

  K163 Warlord Knight        Support    War Cry: buff crit

  K164 Tactician Knight      Support    Tactical Shift: initiative ally

  K165 Alchemist Knight      Support    Elixir: heal / cleanse

  K166 Medic Knight          Support    Field Aid: heal เป้า HP ต่ำ

  K167 Smith Knight          Support    Temper: armor / weapon buff

  K168 Bard Knight           Support    War Hymn: energy regen

  K169 Chainmaster Knight    Control    Chain Lock: taunt / slow

  K170 Oath Knight           Support    Oath Bond: shared barrier
  -------------------------------------------------------------------------

## 18 Mythical Knights / ตำนาน

  -------------------------------------------------------------------------
  **ID / Class**             **Role**   **กลไก signature**
  -------------------------- ---------- -----------------------------------
  K171 Chaos Knight          DPS        Chaos Edge: สุ่ม effect จาก pool
                                        ที่แสดง

  K172 Order Knight          Control    Law Seal: ปิดบัฟ 1 รอบ

  K173 Genesis Knight        Summon     Genesis: construct minion

  K174 Apocalypse Knight     DPS        Final Hour: delayed AoE

  K175 Primordial Knight     Hybrid     First Flame: switch stance

  K176 Destiny Knight        Support    Destiny Mark: ally crit guarantee 1
                                        hit

  K177 Godslayer Knight      DPS        Godbreak: boss break bonus

  K178 Worldbreaker Knight   DPS        World Cleave: AoE + armor break

  K179 Infinity Knight       Support    Infinite Echo: ลด CD จำกัด 1 ครั้ง/รอบ

  K180 Sovereign Knight      Hybrid     Sovereign Oath: buff ทีม + guard
  -------------------------------------------------------------------------

Role เป็นตัวตั้งต้น; class family, ธาตุ, rarity และ evolution eligibility
เป็นข้อมูลคนละช่อง. ตัวอย่างสกิลต้องผ่าน balance ก่อน production.

DESIGN BIBLE / 36

# ภาคผนวก B1 Fate Trait 01--30

  -----------------------------------------------------------------------
  **ID / Trait**         **ผลตั้งต้น**
  ---------------------- ------------------------------------------------
  T001 Fearless          ไม่ติด fear

  T002 Chosen One        เปิดคำใบ้ evolution ลับ

  T003 Dragon Slayer     damage มังกร +10%

  T004 Bloodline         โบนัส legacy +1 เมื่อผ่านเกณฑ์

  T005 Doomed            damage +12%, healing received −15%

  T006 Prodigy           EXP +15%

  T007 Lucky Soul        loot roll +3 จุดเปอร์เซ็นต์ (cap 100%)

  T008 Born Leader       ATK ally +3% ไม่ซ้อนชื่อเดียวกัน

  T009 Avenger           ally Fallen ใน run: damage +10% 2 รอบ

  T010 Lone Wolf         เหลือคนเดียว: ATK +15%

  T011 Unbreakable       armor +8% เมื่อ HP ต่ำกว่า 40%

  T012 Mysterious Fate   เปิด event clue เฉพาะ

  T013 Deathless         Death's Door เพิ่ม 1 charge ต่อ run

  T014 Coward            ถอนตัวได้เร็วขึ้น 1 action; ไม่หนีเอง

  T015 Unlucky           loot −2 จุดเปอร์เซ็นต์; event ทางเลือกพิเศษ
  -----------------------------------------------------------------------

  -----------------------------------------------------------------------
  **ID / Trait**         **ผลตั้งต้น**
  ---------------------- ------------------------------------------------
  T016 Berserker         HP ต่ำกว่า 30%: damage +15%

  T017 God Vessel        เปิด path สู่ Divine ตามเงื่อนไข

  T018 Quick Learner     mastery gain +15%

  T019 Iron Will         ต้าน silence +15%

  T020 Swift Foot        speed +5%

  T021 Sharp Eye         accuracy +5 จุดเปอร์เซ็นต์

  T022 Keen Edge         crit +4 จุดเปอร์เซ็นต์

  T023 Stone Heart       maxHP +8%

  T024 Soft Heart        heal done +8%, ATK −3%

  T025 Night Watch       เริ่ม battle energy +10

  T026 Shield Brother    intercept barrier +5% HP

  T027 Runescribe        magic damage +6%

  T028 Hunter            damage elite +8%

  T029 Steady Hand       ลดผล blind 50%

  T030 Relic Seeker      พบคำใบ้ relic เพิ่มใน event
  -----------------------------------------------------------------------

DESIGN BIBLE / 37

# ภาคผนวก B2 Fate Trait 31--60

  -----------------------------------------------------------------------
  **ID / Trait**         **ผลตั้งต้น**
  ---------------------- ------------------------------------------------
  T031 Fireborn          ต้าน burn +20%

  T032 Frostblood        ต้าน freeze +20%

  T033 Tidebound         heal received +8%

  T034 Stormtouched      speed +8 เมื่อใช้ thunder skill

  T035 Earthbound        armor +6%, speed −3%

  T036 Lightbearer       cleanse ครั้งแรกให้ barrier 5%

  T037 Dark Pact         lifesteal +5%, resist −5%

  T038 Beast Friend      minion beast HP +10%

  T039 Echo Soul         minion duration +1 รอบ (cap 4)

  T040 Banner Heart      support skill energy +5 จำกัด 1/รอบ

  T041 Veteran           damage taken −5% ใน boss รอบแรก

  T042 Fragile           HP −10%, crit +6 จุดเปอร์เซ็นต์

  T043 Reckless          damage +8%, armor −8%

  T044 Patient           รอบที่ 4 ขึ้นไป: damage +6%

  T045 Restless          speed +8%, exhaustion cost เพิ่ม
  -----------------------------------------------------------------------

  -----------------------------------------------------------------------
  **ID / Trait**         **ผลตั้งต้น**
  ---------------------- ------------------------------------------------
  T046 Scholar           research reward เพิ่มเล็กน้อยเมื่อจบ quest

  T047 Forge Adept       ต้นทุน upgrade ของตัวนี้ −5% (ไม่ซ้อน)

  T048 Healer's Vow      heal เมื่อ ally HP ต่ำกว่า 30% +10%

  T049 Quiet Step        evade +4 จุดเปอร์เซ็นต์

  T050 Oathkeeper        guard ลด damage เพิ่ม 5%

  T051 Curse Eater       เมื่อ cleanse ตนเองฟื้น energy 5

  T052 Poisoned Blood    โจมตีครั้งแรกติด poison 1 รอบ

  T053 Blood Debt        heal received −10%, lifesteal +8%

  T054 Tactician         initiative +8 ต้นรอบแรก

  T055 Grave Memory      เปิดบันทึกผู้ตายเฉพาะเหตุการณ์

  T056 Soul Saver        กู้ cache ลดต้นทุน key 1 ครั้ง/run

  T057 Lucky Escape      ลด loot penalty จากถอนตัว 10 จุดเปอร์เซ็นต์

  T058 Deep Focus        ultimate damage +8%, basic −5%

  T059 Stubborn          ต้าน forced movement +20%

  T060 Last Lantern      ally Death's Door ครั้งแรก: barrier 5% HP
  -----------------------------------------------------------------------

Trait 1--2 ต่ออัศวิน; สุ่มโดยไม่ซ้ำและห้ามคู่ขัดกัน (Fearless/Coward, Lone Wolf/Born
Leader ตาม design rule). ค่าและอัตราแยกเป็น data. Personality เป็น flavor +
event choice เท่านั้น ไม่ทำให้สูญเสียการควบคุมโดยไม่แจ้ง.

DESIGN BIBLE / 38

# ภาคผนวก C ตัวอย่างข้อมูลสำหรับ Prototype

  --------------------------------------------------------------------------
  **คลาส**          **Role**   **STR/VIT/DEF/AGI**    **INT/WIS/DEX/LUK**
  ----------------- ---------- ---------------------- ----------------------
  K001 Sword        DPS        14/12/10/12            5/7/12/8

  K003 Shield       Tank       9/18/17/7              4/9/8/8

  K021 Bow          DPS        12/9/7/15              5/6/17/8

  K031 Paladin      Support    8/13/12/9              8/17/8/8

  K062 Rune         Control    6/10/8/12              18/10/11/8

  K042 Dark         DPS        17/11/9/11             10/5/10/8
  --------------------------------------------------------------------------

Growth ต่อเลเวล: stat หลัก 1.2; stat รอง 0.8; ที่เหลือ 0.4 (ก่อน potential).
Demo เพิ่ม Lance, Greatsword, Axe, Hammer, Guardian, Fortress, Crossbow,
Flame, Frost, Blood, Shadow, Dragon. เลือกจาก pool ที่ผ่าน unlock; ทั้ง 18
เป็นจุดเริ่มต้น ไม่ใช่รายชื่อถาวร.

  ------------------------------------------------------------------------
  **ศัตรูชั้นต้น**          **HP / ATK /      **พฤติกรรม**
                       Armor**           
  -------------------- ----------------- ---------------------------------
  Hollow Squire        130 / 24 / 12     ตีแนวหน้า

  Thorn Beast          100 / 30 / 8      poison 1 stack

  Grave Archer         90 / 26 / 7       เล็งแนวหลัง

  Bone Guard           180 / 18 / 25     guard ally

  Thorn Knight (F5)    450 / 38 / 24     intent charge รอบ 3; break meter
  ------------------------------------------------------------------------

## เงื่อนไขผ่าน P1 ที่ตรวจได้

เริ่ม save ใหม่, summon 5 ตัว, train 1 ตัว, equip 1 ชิ้น, จัด formation, ผ่าน 5
ชั้น, ถอนตัวเก็บ loot, ทำ run ที่มี Fallen, ตรวจสุสานและ legacy, กู้ไอเทม,
สร้างทีมทดแทน, ปิดเปิดระหว่าง turn แล้ว state ตรงกัน. ใช้ placeholder sprites ได้
แต่ combat feedback ต้องอ่านได้

## ข้อมูลที่ต้องสร้างต่อเมื่อเข้าสู่ content production

กำหนดตัวเลข per-class ครบ 180, skill variants 400+, gear database, loot
weights, event variants 50, boss AI scripts, dialogue และ asset sheets
เป็น data packs แยก. เอกสารนี้กำหนดระบบและแนวทาง ไม่ใช่ database ที่ balance
เสร็จหรือเกมที่สร้างแล้ว

DESIGN BIBLE / 39

# ภาคผนวก D Design decisions และเกณฑ์ล็อกระบบ

  -----------------------------------------------------------------------
  **เรื่อง**            **Baseline ที่ใช้ / สิ่งต้องยืนยัน**
  ------------------- ---------------------------------------------------
  ชื่อเกม               ใช้ FATEKNIGHT Tower of Soul ตามคำขอ;
                      ตรวจสิทธิ์และชื่อซ้ำก่อนประกาศ

  Combat              5 ตัว, auto turn-based + manual override; ทดสอบเทียบ
                      manual เต็มรูปแบบใน P1

  Permadeath          Death's Door ครั้งแรก/รอบการขึ้นหอคอย; Iron Oath
                      แยกโหมด

  Rarity              8 ระดับตามตารางล่าสุด; Pity และ Growth เป็น baseline
                      ใหม่

  Evolution           3 forms + awakening; ไม่บังคับทุกคลาสมี 3 สายตั้งแต่ 1.0

  Release roster      60 archetypes / 100 ชั้น; 180 เป็น master catalog
                      ระยะยาว

  Monetization        ขายขาด offline; ไม่มีการซื้อผลสุ่มด้วยเงินจริง

  Art                 Pixel Art modular; ขนาด 96×96 ตั้งต้น ให้เทสต์
                      readability ก่อนล็อก

  Economy             ปรับสูตรจาก playtest; ไม่ยืนยันว่าตัวเลขผ่าน balance

  Content naming      ชื่อคลาส generic / working titles; ห้ามคัดลอก IP
                      และต้องตรวจชื่อเฉพาะ
  -----------------------------------------------------------------------

## Definition of Done ต่อ feature

Design rule ชัด → data validation ผ่าน → UI แสดง preview/result →
save/resume ผ่าน → unit/integration tests ผ่าน → QA บน build จริง →
localization keys ครบ → feedback ชัด → changelog และ known issues.
Feature ยังไม่เสร็จหากมีแต่ mockup

## ลำดับเริ่มงานที่แนะนำ

เริ่ม P0/P1: battle simulation, summon, train, gear, tower 5 ชั้น,
death/legacy, save. ทดสอบ loop ว่าผู้เล่นอยากกลับมาเล่นหลังเสียฮีโร่หรือไม่
ก่อนทำภาพจริงจำนวนมาก. เมื่อผ่านจึงเพิ่ม vertical slice และค่อยขยาย content

## บันทึกเอกสาร

GDD v1.0 รวบรวมข้อเสนอจากการสนทนาและออกแบบรายละเอียดเพิ่มเพื่อให้ implement ได้.
ทุกตัวเลขเป็น design hypothesis.
ไม่ใช่การสำรวจอัศวินทุกชนิดในประวัติศาสตร์หรือการรับรองตลาด.
ไม่มีการตรวจชื่อ/เครื่องหมายการค้าขั้นสุดท้ายในเอกสารฉบับนี้
