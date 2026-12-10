# FATEKNIGHT: งานวิจัยสกิลบอส / มินิบอส (อ้างอิงจากเกมดัง)

> หมายเหตุแหล่งข้อมูล: งานนี้เขียน **จากความจำ ไม่ได้ตรวจกับแหล่ง** ทั้งหมด (ไม่ได้ใช้ WebSearch/WebFetch ในรอบนี้) ชื่อสกิลและกลไกเป็นระดับ "ภาพรวมที่เกมเมอร์รู้กัน" ไม่มีตัวเลขเจาะจง ถ้าจะนำชื่อ/ตัวเลขไปอ้างในที่สาธารณะ ควรตรวจกับ wiki ก่อน แพตช์ของแต่ละเกมเปลี่ยนสกิลบ่อย
>
> ขอบเขตที่เข้าใจจากโค้ด (`game/src/core/data.ts`): Effect ที่มีอยู่แล้วคือ `damage` (มี `hits`, `pack`, `execute`, `ghost` ฯลฯ), `heal`, `status` (poison burn slow mark stun weaken curse stagger sunder silence doom blind fear rot), `barrier`, `guard`, `cleanse`, `selfCost`, `buff` (guard atk ward reflect shelter undying vigil regen riposte ...), `stagger` (break meter), `taunt`, `summon`, `pull`, `strip`, `energy`, `haste`, `rally`, `stone`, `detonate`, `pledge`. Target shape: `enemy_front / enemy_back / enemy_any_lowest / enemy_line2 / enemy_all / enemy_cone / ally_* / self`. สกิลมี `windup`, `dash`, `leapTo`, `anyRange`, `lane` (shield-bearer บล็อกชาร์จ), และบอสมี `pattern.cycle` + `phases`.
>
> ป้ายในเอกสาร: **[มีแล้ว]** = ทำได้ด้วย Effect ปัจจุบัน, **[ปรับเล็ก]** = ต้องเพิ่ม field/ตัวเลือกเล็กน้อยใน battle.ts, **[ใหม่]** = ต้องเพิ่ม Effect/กลไกใหม่ (เช่น ground zone, knockback, สุ่มเป้า)

---

## 1. ตารางสกิลอ้างอิง (50 รายการ)

ตัวย่อรูปทรง: วงรอบตัว = around-self circle, เส้น = line, กรวย = cone, ทั้งสนาม = whole field, เดี่ยว = single target, โซ่ = chain

| # | เกม | บอส/ฮีโร่ | สกิล | กลไก (รูปทรง + เอฟเฟกต์) | วิธี telegraph | ทำไมสนุก/อ่านง่าย |
|---|---|---|---|---|---|---|
| 1 | Ragnarok Online | Baphomet | Earthquake / Hell's Judgement ฯลฯ (สกิลอสูรเวทมนตร์ชุดใหญ่) | วงใหญ่รอบตัว/ทั้งจอ ดาเมจแรง | เอฟเฟกต์เวทปรากฏก่อนแล้วตามด้วยแรงกระแทก | MVP ที่ "ตีแรงเป็นจังหวะ" ผู้เล่นจำได้ทันที |
| 2 | Ragnarok Online | Dark Lord | Meteor Storm | อุกกาบาตตกสุ่มเป็นวงหลายจุดรอบเป้า ดาเมจ + stun | วงเงา/ไฟตกลงก่อน cast ยาว | ภาพอุกกาบาตเต็มจอ อ่านเป็น "ไคลแมกซ์" |
| 3 | Ragnarok Online | Dark Lord | Hell's Judgement | โจมตีทั้งจอครั้งเดียวหนัก ต้องมีเกราะ/HP พอ | cast bar + แสงแดงทั้งฉาก | ตรวจ "ทีมพร้อมไหม" มากกว่าตรวจฝีมือ |
| 4 | Ragnarok Online | Stormy Knight | Storm Gust / Wide Freeze | พายุหิมะวงใหญ่ ดาเมจน้ำแข็ง + แช่แข็ง (freeze) | พายุหมุนรอบตัวบอสก่อนปล่อย | CC หมู่ที่ "ทีมรับได้ด้วยการเตรียมต้าน" |
| 5 | Ragnarok Online | Osiris | Wide Stun/Silence + Power Up | ใช้ CC หมู่ (stun/silence) แล้วบัฟตัวเอง | ท่าชูมือ + ออร่าบัฟ | ผู้เล่นรู้ว่า "ช่วงนี้ตัวเองจะแรงขึ้น" |
| 6 | Ragnarok Online | Eddga | Power Up/Stone Curse ของ MVP สัตว์ | เรียกสัตว์รับใช้ + สาปหิน (petrify) | ออร่าสีเขียว/เทา | จังหวะ "ต้องเคลียร์ลูกน้อง" |
| 7 | Ragnarok Online | Moonlight Flower | Summon Slave (ลูกจิ้งจอก) + Sight-Sealing | เรียกลูกน้องเป็นระลอก + ใช้สกิลพื้นที่ | ท่าเรียกชัด | ธีมจันทร์/จิ้งจอกตรงกับ twin wolves ของเรา |
| 8 | Ragnarok Online | Orc Lord | War Cry / Bash หมู่ | ตะโกนทำ stun/fear รอบตัว ตีวงกว้าง | ท่าแหงนหน้าตะโกน | วงรอบตัวคลาสสิก อ่านจากท่าทาง |
| 9 | Ragnarok Online | Drake | Slave summon + โจมตีวง | เรียกลูกน้องผี (skeleton) แล้วตีวง | เรียกลูกน้องเป็นสัญญาณเฟส | ลูกน้องเป็น "ตัวเลือกให้ทีม AoE" |
| 10 | Ragnarok Online | Golden Thief Bug | Teleport/Ward ต้านเวท | วาร์ปหนี + ต้านเวทบางชนิด | ตัวมันเด้งหาย | บอสที่ "ต้องใช้ธาตุ/วิธีเฉพาะ" (counter ด้วยสร้างทีม) |
| 11 | Ragnarok Online | MVP ทั่วไป | Pulse Strike (ระเบิดพลังรอบตัว) | วงรอบตัว ดาเมจ + knockback | ตัวเรืองก่อนปล่อย | รอบตัวบอส = "อย่ายืนชิด" แต่ auto ก็รับดาเมจแทนได้ |
| 12 | Dota 2 | Centaur Warrunner | Hoof Stomp | วงรอบตัว stun สั้น + ดาเมจ | วงแสงโตขึ้นก่อนทุบ | ต้นแบบ "stun รอบตัว" ที่ผู้เล่นทั่วโลกรู้จัก |
| 13 | Dota 2 | Tidehunter | Ravage | วงใหญ่ทั้งจอใกล้ ๆ ตัว stun + ดาเมจ (ultimate) | คลื่นน้ำขยายเป็นวงรอบตัว | ultimate ที่จบการต่อสู้ได้ จึงเป็นสเปกเตเคิลหลัก |
| 14 | Dota 2 | Earthshaker | Echo Slam | ดาเมจกระจายตามจำนวนศัตรูใกล้ ๆ (ตัวเยอะ = เจ็บเยอะ) | คลื่นสะท้อนวิ่งออกจากตัว | "ผลลัพธ์ผูกกับจำนวนยูนิต" ตรงกับ pack/summon ของเรา |
| 15 | Dota 2 | Earthshaker | Fissure | เส้นกำแพงหินขวางเลน stun ตามเส้น | เส้นรอยแตกวิ่งตรงไปข้างหน้า | เส้น/เลนอ่านง่ายบนฉาก 2D lane |
| 16 | Dota 2 | Sven | Storm Hammer | โยนค้อนไปเป้าเดียว stun ทั้งวงรอบเป้า | ค้อนบินเห็นทางโคจร | single-target + AoE ที่จุดตก |
| 17 | Dota 2 | Sven | God's Strength | บัฟตัวเองให้แรงมาก ชั่วคราว | ออร่าแดง + ตัวใหญ่ขึ้น | เฟสโหด ชัดว่า "ตอนนี้ต้องทน" |
| 18 | Dota 2 | Magnus | Reverse Polarity | ดึงศัตรูรอบตัวเข้ามาติดตัว + stun | วงดึงดูดหมุนก่อนปล่อย | ภาพ "ดูดเข้า" สนุก ใช้ได้กับ pull ที่เรามี |
| 19 | Dota 2 | Lycan | Summon Wolves + Howl + Shapeshift | เรียกหมาป่า, หอนบัฟฝูง, แปลงร่าง | ท่าหอนชัด | ธีมหมาป่าตรง Grayfang |
| 20 | Dota 2 | Broodmother | Spawn Spiderlings | ตัวลูกเกิดเป็นระลอก ตายแล้วเกิดซ้ำ | ใยแมงมุม/ไข่ | ธีม brood ตรง Imp Broodmother |
| 21 | Dota 2 | Doom | Doom | silence + ตัดสกิล + DoT ใส่เป้าเดียว | ไอคอนบนหัวเป้า | counter ด้วย cleanse (เรามี doom/cleanse แล้ว) |
| 22 | Dota 2 | Roshan | Slam | วงรอบตัวดาเมจ + ตัว Roshan ใหญ่/บอสกลาง | ท่ายกแล้วทุบ | บอสกลางสนามที่ทีมต้องวางแผนจัดการ |
| 23 | League of Legends | Baron Nashor | Void Spike / Tail Slam | วงหน้า/หลัง ดาเมจ + ปล่อยลูกศัตรูย่อย | เงาเป็นวง/กรวยก่อนปล่อย | บอสเป้ารวมของทั้งทีม |
| 24 | League of Legends | Elemental Dragon | Breath / Sweep | กรวยลมหายใจ + เอฟเฟกต์ธาตุ | เอฟเฟกต์พ่นไฟชัด | ธาตุต่างกัน = ความรู้สึกต่างกัน |
| 25 | League of Legends | Rift Herald | Charge | พุ่งเป็นเส้นตรงชนกำแพง/ศัตรู | เส้นพุ่งเรืองก่อน | ต้นแบบ lane charge ของ Ironhide |
| 26 | League of Legends | Malphite | Unstoppable Force | พุ่งชนเป้า knock-up วงรอบจุดชน | ตัวเรืองแสงก่อนพุ่ง | knock-up วงรอบจุดตก |
| 27 | League of Legends | Malphite | Ground Slam | วงรอบตัว ดาเมจ + slow | วงขยายเล็กน้อย | slow รอบตัว อ่านง่าย |
| 28 | League of Legends | Alistar | Pulverize | วงรอบตัว knock-up + stun | วงแสงขยายสั้น ๆ | stun รอบตัว (เทียบ Hoof Stomp) |
| 29 | League of Legends | Sejuani | Glacial Prison / Permafrost | แช่แข็งเป้า/วงรอบตัวชะลอ | วงน้ำแข็งโผล่ | CC หมู่ที่ธีมน้ำแข็ง |
| 30 | League of Legends | Warwick | Infinite Duress / Blood Hunt | พุ่งตามเลือดต่ำ + suppress | ตัวพุ่งเร็วเห็นเส้นทาง | "ล่าตัวเลือดน้อย" ตรงกับ `enemy_any_lowest` |
| 31 | League of Legends | Elise | Spiderling summon / Cocoon | เรียกลูกน้อง + มัดเป้า | ใยโผล่ | summon + CC ผสม |
| 32 | World of Warcraft | Raid boss ทั่วไป | Cleave / Frontal cone | กรวยหน้าบอส ดาเมจแรง | พื้นเห็นกรวยแดง | ต้นแบบ "เล็งผิดทาง = เจ็บ" |
| 33 | World of Warcraft | Raid boss ทั่วไป | Tank swap debuff (stack) | ดีบัฟสะสมบนแท็งก์ ต้องสลับ | ไอคอน stack | ใน auto = ต้องมี cleanse/ทีมทน |
| 34 | World of Warcraft | Raid boss ทั่วไป | Enrage timer | ครบเวลา = บอสแรงสุดขีด | แถบ/ข้อความ | ทำให้ "DPS ต้องพอ" ไม่ใช่แค่ทนยาว |
| 35 | World of Warcraft | Raid boss ทั่วไป | Add phase (ลูกน้องเกิดระหว่างเฟส) | ลูกน้องโผล่ ต้องจัดการ/บอสอมตะชั่วคราว | ประตู/ไข่ | "เคลียร์ลูกน้องก่อน" เป็นเป้าชัด |
| 36 | World of Warcraft | Raid boss ทั่วไป | Soak / spread / bomb on player | ระเบิดตามผู้เล่น | วงใต้ตัว | **ส่วนมากต้องใช้ input** (ดูหมวดไม่เหมาะ) |
| 37 | Diablo | Diablo/Duriel/Belial | Nova / Bone Prison / Lightning Nova | วงรอบตัว/วงพื้นที่ ดาเมจ + ติดกับ | วงเรืองที่พื้น | ความรู้สึก "ARPG" เห็นเอฟเฟกต์แล้วรู้ |
| 38 | Diablo | Diablo | Apocalypse / Ring of Fire | กระสุน/วงไฟรอบตัวขยายออก | วงไฟขยาย | "คลื่นวงแหวน" อ่านง่ายบน 2D |
| 39 | Monster Hunter | Rathalos/Diablos/ฯลฯ | Tail spin / Charge / Roar | หางปัดวงหลัง, พุ่งตรง, คำรามทำ stun (roar) | ท่าก่อนปล่อยยาวชัด | ท่า "เตรียมตัว" ยาวทำให้ผู้ชมอ่านออก |
| 40 | Monster Hunter | มอนสเตอร์ทั่วไป | Enrage state (ตาแดง/ไอ) | เข้าโหมดเดือด เร็ว/แรงขึ้น + เปลี่ยนท่า | ตัว/ตาเปลี่ยนสี มีไอ | เฟสด้วย "ภาพ" ไม่ต้องอ่านตัวเลข |
| 41 | Hades | Megaera / Asterius / Hydra | Telegraphed lines + ของที่เกิดรอบสนาม | เส้นพุ่ง/วงพื้น/กระสุนวงแหวน | เส้นแดงบนพื้นก่อนทุกท่า | มาตรฐานทองคำของ telegraph บนพื้น 2D |
| 42 | Hades | บอสหลายเฟส | Phase transition + ลูกน้อง | เฟสใหม่เปลี่ยนชุดท่า + เรียกของ | โชว์คัตซีนสั้น ๆ | "เฟสเปลี่ยน = เรื่องราวเปลี่ยน" |
| 43 | Summoner's War | Dungeon boss | Stun/Silence หมู่ + Heal block | CC หมู่ + กันฮีล | ไอคอนสถานะ | auto-battle จริง: ผู้เล่นแก้ด้วย "สร้างทีม" ไม่ใช่ควบคุม |
| 44 | Summoner's War | Raid boss | Damage cap / weakness-based skills | ดาเมจต่อรอบมีเพดาน/ต้องใช้ธาตุ | ข้อความบอสบอก | เพดานดาเมจช่วยกันตายทีเดียว |
| 45 | AFK Arena | World boss / Wrizz | ท่าล็อกเป้า + ult โจมตีทั้งทีม | ult ทั้งทีม ต้องอัปทีมถึงรับไหว | แถบพลัง/ท่าเตรียม | auto 100%: กลยุทธ์อยู่ที่ "ก่อนสู้" |
| 46 | Lost Ark | Legion raid | Pattern bar (stagger / destruction) | ทำ gauge ให้ลดถึงศูนย์เพื่อ stagger/ทำลายส่วนบอส | แถบ stagger บนบอส | เรามีระบบ break meter (stagger) อยู่แล้ว |
| 47 | Final Fantasy XIV | Trial/raid | AoE ล้างทั้งทีมด้วยเวลาจำกัด ("raidwide") | ดาเมจทั้งทีมเป็นจังหวะ ต้องใช้ mitigation | ข้อความ + แถบ cast | "Raidwide + ใช้ mitigation" = ระบบ team build ตรง ๆ |
| 48 | Final Fantasy XIV | Trial/raid | Tankbuster | ดาเมจแรงใส่แท็งก์เดี่ยว | แถบ cast ชื่อท่า | ให้บทบาทแท็งก์เด่น (เรามี taunt/lane) |
| 49 | Dark Souls / Elden Ring | บอสทั่วไป | Slam + shockwave / Leap attack | ทุบพื้นเป็นคลื่นวงแหวน, กระโดดทับ | ท่าง้างยาว + เงาบนพื้น | animation ยาวทำให้อ่านออกโดยไม่มี UI |
| 50 | Dark Souls / Elden Ring | Phase 2 บอส | Phase transition (ฟื้น/เปลี่ยนรูป) | เพิ่มธาตุ/ท่าใหม่ เสียงดนตรีเปลี่ยน | คัตซีน + ดนตรี | ความตื่นเต้นจากการ "ตกใจแต่ก็รู้ตัวล่วงหน้า" |

> ทุกแถวข้างต้น: **จากความจำ ไม่ได้ตรวจกับแหล่ง**

---

## 2. อนุกรมวิธาน: กลไกบอสที่เหมาะกับ auto-battle (ผู้เล่นคุมยูนิตไม่ได้)

หลักคิด: ผู้เล่น "ดู" และ "เตรียมก่อนสู้" เท่านั้น ดังนั้นกลไกที่ดีต้อง (1) เห็นก่อนว่ากำลังจะเกิดอะไร (2) ผลแพ้ชนะมาจากการสร้างทีม ไม่ใช่ปฏิกิริยา

### 2.1 ไม่เหมาะ (พึ่งการหลบ/การเคลื่อนที่ของผู้เล่น)
- **หลบวงพื้นด้วยการเดิน** (Hades, Dark Souls, FFXIV ground AoE): เราสั่งเดินไม่ได้ ผู้เล่นรู้สึกว่า "ตายเพราะ AI โง่"
- **กระจายตัว/รวมตัว (spread/stack/soak)** แบบ WoW/FFXIV
- **ระเบิดผูกกับผู้เล่นคนใดคนหนึ่งให้วิ่งหนี** (bomb on player)
- **จังหวะ parry/dodge roll/i-frame** (Souls)
- **ท่าที่ต้อง interrupt ด้วยมือแบบเฉพาะจังหวะ** (ไม่ต้องห้ามถ้าเป็น break meter อัตโนมัติ)
- **ท่าสุ่มเป้าที่ฆ่าได้ทันทีโดยไม่มีทางป้องกัน**

### 2.2 เหมาะ (อ่านเป็นสเปกเตเคิล + แก้ด้วยการสร้างทีม)
| กลุ่ม | ตัวอย่าง | ทีมแก้ด้วย |
|---|---|---|
| Raidwide เป็นจังหวะ | Hell's Judgement, Ravage, Earthquake | healer/barrier/guard buff; HP รวมของทีม |
| Tankbuster / ชาร์จเลน | Rift Herald charge, Lane Charge | taunt knight (เรามี `lane`) |
| CC รอบตัว (stun/slow/fear/silence) | Hoof Stomp, Pulverize, Wide Stun | tenacity/cleanse/ward; ทีมไม่พึ่งสกิลเดียว |
| Summon/add phase | Broodmother, Lycan, Drake | AoE/cleave; ฆ่าลูกน้องก่อน |
| Mark-then-explode (doom/pledge/detonate) | Doom, Contract | cleanse, ทำลาย barrier ทัน, ฆ่าลูกน้องก่อนระเบิด |
| Enrage/เฟสเดือด | Sven God's Strength, MH enrage | burst, shield, ใช้ ult ก่อนเฟส |
| Break meter / stagger | Lost Ark, Monster Hunter | ผู้ใช้ `stagger` / ไนต์ที่มี break |
| Damage cap / กันตายทีเดียว | Summoner's War | ออกแบบจากฝั่งบอส |
| ท่าที่ "ผลขึ้นกับตัวเลขในสนาม" | Echo Slam, pack howl | คุมจำนวนลูกน้อง/ศัตรูให้พอดี |
| ท่าเลือกเป้าตามกติกาอ่านได้ | Warwick (เลือดต่ำ), "ตัวหลังสุด" | วางตำแหน่ง/slot ล่วงหน้า |

กฎเหล็ก: ทุกท่าหนักต้อง **มี windup ที่เห็นได้ + ชื่อท่าโผล่ + ทีมที่เตรียมมาดีรอดได้**

---

## 3. ชุดท่าที่เสนอสำหรับบอสทั้ง 9

หมายเหตุ: "เดิม" = มีใน data.ts อยู่แล้ว (เก็บไว้) ส่วนท่าใหม่ระบุแรงบันดาลใจจากตารางข้อ 1 (เลข #) สีเอฟเฟกต์เสนอตาม `fx` ที่มี (heavy/poison/bite/rune/dark/shield) หรือโทนสีใหม่

### 3.1 Thorn Knight (มินิ, ชั้น 5) อัศวินหนามที่ถูกป่ากัดกร่อน
ปัจจุบัน: `E_THORN_CHARGE` (dash + poison) ทุก 3 วินาที (ท่าเดียว) จึงควรเพิ่มให้เป็นบอสจริง
1. **Thorn Charge** [เดิม] พุ่งใส่แถวหน้า + poison. อนิเมชัน: พุ่งเป็นเส้นพร้อมเศษหนามกระเด็น, สีเขียวเข้ม
2. **Thorn Ring** (แรงบันดาลใจ #38 Ring/#11 Pulse) วงหนามผุดรอบตัว ดาเมจเบา + slow แถวหน้า (`enemy_front` + `slow`) [มีแล้ว] อนิเมชัน: หนามโผล่จากพื้นเป็นวงแล้วหดกลับ, เขียว-น้ำตาล
3. **Rusted Guard** (#17) ตั้งการ์ด เสริม `guard` ให้ตัวเอง 2 วินาที ผู้เล่นเห็นว่า "ช่วงนี้อย่าเปลืองสกิลแรง" [มีแล้ว] อนิเมชัน: เกราะสนิมเรือง, ส้ม-เทา
4. **Briar Bleed** เฟส 50%: ติด poison แบบสะสมใส่ทั้งแถวหน้า (`damage` เบา + `poison stacks`) [มีแล้ว], อนิเมชัน: เลือดเป็นหนามพุ่งจากอก, เขียวสด
Ultimate (ย่อม): ไม่ต้องมี (มินิบอส) ใช้ท่า 4 เป็นจุดไฮไลต์เฟส

### 3.2 Briar Warden (บอสใหญ่, ชั้น 10) ผู้พิทักษ์พงหนามหัวเขา
ปัจจุบัน: Briar Cleave, Root Snare, Thorn Lance, Briar Bloom (phase 60% / 30%)
1. **Briar Cleave** [เดิม] ตีแถวหน้า + poison
2. **Root Snare** [เดิม] ทั้งทีม slow เบา. อนิเมชัน: รากพุ่งจากพื้นใต้ทุกคน, เขียว-น้ำตาล
3. **Thorn Lance** [เดิม] แทงตัวหลัง
4. **Entangling Grasp (stun รอบตัว)** (#12 Hoof Stomp, #28 Pulverize) บอสกระทืบพื้น รากรัดเฉพาะแถวหน้า stun 1 วินาที + ดาเมจ [มีแล้ว: `enemy_front` + `stun`] อนิเมชัน: วงเขียวขยายจากเท้า แล้วรากโผล่ตามตำแหน่งอัศวิน
5. **Ultimate: Wild Bloom / Verdant Judgement** (#2/#3 Meteor/Judgement) cast ยาว 2.0 วินาที หนามผุดทั่วสนาม ดาเมจทั้งทีมแรง + poison สะสม (เดิม `BW_BRIAR_BLOOM` อัปเป็นท่า ult ชัดเจน) [มีแล้ว] อนิเมชัน: ดอกไม้ยักษ์บานใต้บอส กลีบเรืองเขียว-ชมพู แล้วละอองพิษพุ่ง; โชว์ชื่อท่าตรงกลางจอ
เฟส: 60% = ปล่อย Bloom ครั้งแรก + เร็วขึ้น, 30% = "ป่าคลั่ง" สลับ Entangling Grasp บ่อยขึ้น

### 3.3 Ironhide (มินิ, ชั้น 15) ราชาหมูป่าเกราะเหล็ก
ปัจจุบัน: Lane Charge (+ stun), Tusk Gore, Mud Roll, Iron Fury (50%)
1. **Lane Charge** [เดิม] พุ่งตัวหลังข้ามแถวหน้า (taunt ขวางได้)
2. **Tusk Gore** [เดิม] แทงแถวหน้า + sunder
3. **Mud Roll** [เดิม] กลิ้งโคลนทั้งทีม slow + blind บางส่วน
4. **Earthshatter Stomp** (#12/#22 Roshan Slam) กระทืบรอบตัว stun สั้นแถวหน้า (`enemy_front` + `stun` 1s) [มีแล้ว] อนิเมชัน: ฝุ่นวงแหวนแตก, น้ำตาลดิน-ส้ม
5. **Iron Fury** [เดิม] ที่ 50%: บัฟ guard+atk. เพิ่ม: ที่เฟสนี้ Lane Charge ถี่ขึ้น 2 ครั้งต่อเนื่อง ("Double Charge", #25) [ปรับเล็ก: ใส่ใน cycle]; อนิเมชัน: ไอน้ำพุ่งจากจมูก ตาแดง, เหล็กแดงเรือง

### 3.4 Grayfang (บอสใหญ่, ชั้น 20) จ่าฝูงหมาป่า
ปัจจุบัน: Pounce, Rending Bite, Pack Howl, Call the Pack (60%/30%)
1. **Pounce** [เดิม] กระโดดใส่ตัวหลัง + weaken
2. **Rending Bite** [เดิม] กัด 2 ครั้ง + sunder
3. **Pack Howl** [เดิม] rally ตามจำนวนลูกฝูง (#19 Lycan Howl)
4. **Terrifying Howl (fear รอบตัว)** (#8 War Cry) หอนทำ fear ทั้งทีม 60% ติดสถานะ, (`enemy_all` + `fear chance`) [มีแล้ว] อนิเมชัน: คลื่นเสียงเป็นวงแหวน, ฟ้าเทา
5. **Ultimate: Blood Moon Hunt** (#30 Warwick + #19) ที่ 30%: ดวงจันทร์แดงขึ้น เรียกลูกฝูง + ล่าตัวเลือดน้อยสุดหลายครั้ง (`enemy_any_lowest` ต่อเนื่อง 3 ครั้ง + `mark`) [ปรับเล็ก: multi-hit คนละเป้า], อนิเมชัน: เงาจันทร์แดง, ตาแดงสว่าง
เฟส: 60% เรียกฝูงรอบแรก, 30% เรียกฝูง + Blood Moon

### 3.5 Gargoyle (มินิ, ชั้น 25) การ์กอยล์ศิลา
ปัจจุบัน: Diving Claw, Wing Buffet, Stone Form, Petrifying Shriek (50%)
1. **Diving Claw** [เดิม] ถลาตัวหลัง + weaken
2. **Wing Buffet** [เดิม] ปีกตีทั้งทีม slow
3. **Stone Form** [เดิม] กลายเป็นหินฟื้นเลือด (ต้องแตก break meter) (#46 Lost Ark stagger)
4. **Petrifying Shriek** [เดิม] fear/slow 50%
5. **Rock Fall** (#2 Meteor) ก้อนหินตกใส่สองแถวหน้า ดาเมจ + stun 1 วินาที [มีแล้ว: `enemy_line2`/`enemy_front` + `stun`] อนิเมชัน: เงากลมบนพื้น 1 วินาที แล้วหินตก, เทาศิลา

### 3.6 Imp Broodmother (บอสใหญ่, ชั้น 30) แม่รังอิมป์
ปัจจุบัน: Spawn Brood, Hellfire Spit, Detonate, Hatch the Clutch (50%)
1. **Spawn Brood** [เดิม] เรียกอิมป์ (#20 Broodmother)
2. **Hellfire Spit** [เดิม] ถุยไฟใส่ตัวหลัง + burn
3. **Detonate** [เดิม] ลูกอิมป์ระเบิด (#14 Echo Slam: แรงขึ้นกับจำนวนลูก) — ดี เก็บไว้
4. **Infernal Roar (stun รอบตัว)** (#13 Ravage) คำรามไฟรอบตัว ดาเมจ + stun สั้นแถวหน้า [มีแล้ว] อนิเมชัน: วงไฟขยาย, ส้ม-แดง
5. **Ultimate: Hellspawn Nest** ที่ 50% ไข่ทั่วสนามเรืองแดง (telegraph 2 วินาที) ทุกฟองฟักเป็นอิมป์ 3 ตัวพร้อมกัน แล้วบอสใช้ Detonate ต่อ (Hatch + Detonate เป็นคอมโบ) [มีแล้ว: ผสมท่าเดิม] อนิเมชัน: ไข่เรืองแดงแตก, ควันดำ
เฟสเสริม: ที่ 25% บอสเข้า Enrage: Spawn ถี่ขึ้น

### 3.7 Lunar Fang (มินิ, ชั้น 35) เขี้ยวจันทรา (ฝาแฝดแสง)
ปัจจุบัน: Moon Fang, Shadow Lunge, Twin Howl, TWIN link (ตัวหนึ่งตาย อีกตัว enrage+heal)
1. **Moon Fang** [เดิม] กัดแถวหน้า + weaken
2. **Crescent Sweep** (#39 Tail spin) กวาดโค้งจันทร์รอบตัวสองแถวหน้า ดาเมจ [มีแล้ว: `enemy_front` หรือ `enemy_line2`] อนิเมชัน: เสี้ยวพระจันทร์สีขาว-ฟ้า
3. **Twin Howl** [เดิม] เฟส 50%
4. **Moonlight Stun** (#12) หอนแสงจันทร์ stun 1 วินาทีแถวหน้า [มีแล้ว]
5. ท่าเสริมกับ Umbral: **Eclipse Link** เมื่อสองตัวมีชีวิต ท่า Twin Howl ฟื้นเลือดแบ่งกัน (มีอยู่แล้วแบบ `heal`+`buff`)

### 3.8 Umbral Fang (มินิ, ชั้น 35) เขี้ยวเงาจันทร์ (ฝาแฝดเงา)
1. **Shadow Lunge** [เดิม] พุ่งตัวหลัง + mark
2. **Moon Fang** [เดิม]
3. **Shade Veil** (#10 Teleport) หายตัวเข้าเงา (barrier/dr ชั่วคราวให้ตัวเอง `barrier` หรือ `guard`) แล้วโผล่ตีตัวหลัง [มีแล้ว] อนิเมชัน: ตัวจางเป็นหมอกดำ, ม่วง-ดำ
4. **Dread Howl (fear)** (#8) fear ทั้งทีม โอกาสบางส่วน [มีแล้ว]
5. **Eclipse Strike (ท่า ult คู่)** เมื่อสองตัวยังมีชีวิตทั้งคู่ จะ "ซิงก์" ใช้ท่าพร้อมกัน: Lunar กวาดหน้า, Umbral พุ่งหลัง ในเฟรมเดียว (ทีมต้องมีทั้งแท็งก์และ healer) [ปรับเล็ก: ตั้ง `first` ให้ตรงกัน]; อนิเมชัน: จันทร์เต็มดวงถูกเงาบัง, ขาว/ม่วง

### 3.9 Contract Fiend (บอสใหญ่, ชั้น 40) ปีศาจพันธสัญญา
ปัจจุบัน: Soul Lash, Sign Contract (pledge + Forfeit), Hellbrand (doom), Final Clause (40%)
1. **Soul Lash** [เดิม] เฆี่ยนสองแถว + silence (#21 Doom silence)
2. **Sign Contract** [เดิม] barrier ต้องทำลายภายใน 10 วินาที ไม่งั้นฟื้นเลือด + Forfeit ทั้งทีม (#3, #34 enrage timer) — ดีมาก เก็บไว้
3. **Hellbrand** [เดิม] doom ใส่เป้าเลือดต่ำ (cleanse แก้ได้)
4. **Debt Collector (stun รอบตัว)** บอสกระทืบเซ็นสัญญาลงพื้น stun 1 วินาที + curse แถวหน้า [มีแล้ว]. อนิเมชัน: ตัวอักษรสัญญาสีทองเรืองบนพื้นแล้วระเบิด
5. **Ultimate: Final Clause / Penalty Clause** ที่ 40%: pledge ที่ใหญ่ขึ้น + ระหว่างนั้นเรียก Pact Imp 2 ตัว (ใช้ `M_IMP` ที่มีอยู่) ถ้าทำลาย barrier ไม่ทันจะเกิด Forfeit รุนแรง [มีแล้ว/ปรับเล็ก] อนิเมชัน: กระดาษสัญญาลอยรอบบอส, ม่วง-ทอง
เฟส: 40% เข้า Final Clause และ cycle เร็วขึ้น

---

## 4. ท่ามินิบอสแบบใช้ซ้ำได้ (ชั้น x5 หลังชั้น 40)

| ท่า | ผล (Effect ที่ใช้) | Telegraph | แรงบันดาลใจ |
|---|---|---|---|
| Shockwave Stomp | แถวหน้า damage + stun 1s `enemy_front` [มีแล้ว] | ท่ายกเท้า 0.8s + เงาวงบนพื้น | #12, #28 |
| Lane Charge | พุ่งตัวหลังข้ามแถวหน้า (`lane`) [มีแล้ว] | ลูกศรเส้นสีแดง | #25 |
| Call Adds | summon 2 ตัว [มีแล้ว] | ท่าชูมือ + วงเรียก | #7, #19, #20 |
| Warcry Enrage | บัฟ atk ตัวเอง + `rally` [มีแล้ว] | ออร่าแดง | #17 |
| Guard Stance | `guard` 2s (ทีมควรเก็บ burst) [มีแล้ว] | เกราะเรือง | #33 |
| Mark & Pounce | `mark` + พุ่งใส่เป้านั้น [มีแล้ว] | ไอคอนเหนือหัว | #30 |
| Raid Pulse | ทั้งทีมดาเมจเบา + debuff `enemy_all` [มีแล้ว] | แถบ cast | #47 |
| Self-Heal Channel | `heal` + ต้อง `stagger` ขัด [ปรับเล็ก] | ลำแสงเขียว | #46 |
| Detonate Adds | ลูกน้องระเบิด [มีแล้ว `detonate`] | ลูกน้องเรืองแดง | #14 |
| Cursed Pledge | pledge ย่อส่วน [มีแล้ว] | barrier บนตัว | Contract Fiend |

---

## 5. ความเสี่ยง: ความยุติธรรมในเกม permadeath

| ความเสี่ยง | ทำไมไม่แฟร์ | วิธีแก้ |
|---|---|---|
| ท่า one-shot เลือกเป้าสุ่ม | อัศวินตายถาวรจากดวง | จำกัดดาเมจต่อท่าไม่เกินสัดส่วนของ HP เป้า (damage cap ต่อ hit), เลือดเต็มต้องรอดได้เสมอ |
| stun ต่อเนื่อง (stun-lock) | ทีมไม่ได้ทำอะไรก่อนตาย | ใช้ break/tenacity ที่มีอยู่, ห้าม stun คนเดิมซ้ำภายในช่วงหนึ่ง, stun ไม่เกิน 1–1.5 วินาที |
| ท่าหนักไม่มี telegraph | ผู้เล่นเรียนรู้ไม่ได้ | ทุกท่าหนัก windup ≥ 0.8–2.0s, ชื่อท่าโผล่, วงเงา/เส้นบนพื้น, เสียงเตือน |
| ลูกน้องเกิดถี่เกิน + ระเบิด | ถูกท่วมแบบหลบไม่ได้ | จำกัด `teamMax`, ลูกน้องมีเวลาชีวิต (`sec`), detonate ให้ดาเมจจำกัด |
| ท่าผูกกับ "ตัวเลือกเลือดต่ำ" ทุกครั้ง | ล่าฆ่าตัวเดิมจนตายซ้ำ | จำกัดความถี่ (ทุก 2 รอบ), มี `mark` ให้เห็นก่อน, healer ช่วยได้ |
| เฟส enrage ซ้อนหลายอย่างพร้อมกัน | อัตราตายพุ่ง | เปลี่ยนทีละอย่าง, บอกผ่านชื่อเฟส |
| เฟสโหดมาก่อนทีมมีโอกาสรับมือ | ตายก่อนรู้ | เฟสแรกให้ทีมเห็นท่าหนักอย่างน้อยหนึ่งครั้งในรูปเบา |
| ท่า DoT/curse ล้างไม่ได้ | ทีมที่ไม่มี cleanse ตัน | ให้แต่ละท่า counter ได้อย่างน้อยหนึ่งทาง (tank/ฮีลเลอร์/cleanse/barrier/ward) และมี hint ในหน้าเตรียมทีม |
| ปรับยากเกินในบอสเดียว | ชั้นสูงกลายเป็นคอขวด | ปรับจากจำนวนท่าก่อนปรับค่าตัวเลข; ตั้ง cooldown/`every` ที่ผู้เล่นอ่านจังหวะได้ |

หลักสำคัญ: (1) **ทุกท่าอันตรายต้องมีคำตอบจากการสร้างทีม** (taunt/lane ต่อชาร์จ, healer/barrier ต่อ raidwide, cleanse ต่อ doom/curse, AoE ต่อลูกน้อง, burst/stagger ต่อ stone/pledge) (2) **เห็นก่อนเสมอ** (3) **ไม่มีการตายจากท่าเดียวหากทีมเต็มเลือด** (4) ปรับสมดุลด้วย simulation หลายรอบก่อนปล่อย

---

## ภาคผนวก: สิ่งที่ต้องเพิ่มใน engine ถ้าต้องการเต็มรูปแบบ [ใหม่/ปรับเล็ก]
- ground zone ค้างพื้น (DoT field) สำหรับ Thorn Ring / Infernal Roar แบบมีวงคงอยู่
- knockback/knock-up จริง (ตอนนี้มี `pull`, `stagger` แต่ไม่มี push)
- multi-target สุ่ม/วนเป้า (Blood Moon Hunt, Meteor)
- การซิงก์ท่าระหว่างแฝด (ตั้งเวลา `first` ให้ตรง)
- stun cooldown ต่อเป้าเพื่อกัน stun-lock (ถ้ายังไม่มีใน `battle.ts`)
