# ศึกษา: อะไรตัดสินแพ้ชนะใน PvP (พลัง เลเวล สกิล ของ)

เอกสารนี้เป็นผลวัดล้วน ๆ ไม่ได้เปลี่ยนกติกา ค่าคงที่ หรือเทสต์ใด ๆ สร้างซ้ำได้ด้วย `npm run power-study` (สคริปต์ `game/scripts/powerStudy.ts` ใช้ตัวสร้างอัศวิน/ของ/ผลจำลองชุดเดียวกับ `scripts/auditLib.ts`) ผลจำลองกำหนดแน่นอนตาม seed วัดทั้งหมดใช้เวลา ~17 นาที (4 แกน)

## วิธีวัด
- **แบบแถว** = `core/arena.ts createPvp(snapOf(A), snapOf(B))` + `simulate(s, 100)`; **แบบลาน** = `core/isoPvp.ts createIsoPvp(...)` + วน `fieldTick`
- **"พลัง"** = ตัวเลขที่การ์ดอารีน่าโชว์ = `snapOf(ทีม).power` = ผลรวม `unitPower` (`core/powerCheck.ts`) ของ 5 อัศวินที่เลือดเต็ม ไม่รวมกติกาปรับเฉพาะ PvP
- สลับข้างครึ่งหนึ่งของทุกช่อง ให้อคติซ้าย/ขวา (ผู้โจมตี/ผู้ป้องกัน) หักล้างกัน; ค่า ± คือช่วงเชื่อมั่น 95% เป็นจุดเปอร์เซ็นต์ (n=300 ที่ ~50% ≈ ±5.7)
- เสมอเวลาหมดตัดสินด้วยสัดส่วน HP (เสมอจริงให้ฝั่งขวา ไม่เคยเกิดในข้อมูล)

## ข้อจำกัด (อ่านก่อน)
- ทีมสุ่ม (ตอน 1) มาจากกลุ่ม 160 ทีมต่อช่วง Lv.20/60/100 ที่ผมออกแบบเอง ไม่ใช่ข้อมูลผู้เล่นจริง ช่วงพลังกว้างกว่าการจับคู่จริง (มัธยฐานอัตราส่วนของคู่สุ่ม 1.6) "ความแม่น 90%" จึงขึ้นกับความกว้างนี้ ใช้ตารางตามอัตราส่วนเป็นหลัก
- ตอน 2 ใช้ทีมของเต็มตามแผน (BiS ตามบทบาท) ไม่ใช่ของสุ่มแบบผู้เล่นจริง และฐาน Lv.40/Lv.80 เป็นฐานเดียวต่อเลเวล ปัจจัยอื่นอาจให้ผลต่างเมื่อฐานต่าง
- รีเพลย์ (ตอน 3) มีแค่ 16 คู่ต่อช่วงอัตราส่วน ถือเป็นภาพรวมหยาบ
- ตอน 4 จับคู่ที่พลังต่างไม่เกิน ±2% ด้วยเลเวลทีมสุ่ม ±15% รอบฐาน ทีมแบบอื่นที่ไม่อยู่ในรายการ (สัตว์อัญเชิญล้วน ฯลฯ) ไม่ได้วัด
- สกิลสโตน/ต้นไม้สกิล: ต้นไม้สกิล = เลเวลสกิล 1-5 ของท่าทั่วไป + ไม้ตาย (กิ่ง A/B ที่เลเวล 3 และ 5) อัปเกรดด้วยทอง + หินชะตา/แกนบอส/หินตระกูล (`core/skilltree.ts`) **ไม่นับในพลัง** ตัวเลขพลังไม่ขยับเลย

## 1. พลัง ทำนายผู้ชนะได้แค่ไหน (ตอน 1)
### lane - 4650 fights, 62 s

Win rate of the higher-power team by power ratio (stronger power / weaker power). Stratified pairs, sides swapped half the time.

| ratio | n | stronger wins % (±95%) | Lv.20 | Lv.60 | Lv.100 |
|---|---|---|---|---|---|
| 1.00-1.02 | 600 | 52.2 (±4.0) | 46.0 (n=200) | 56.0 (n=200) | 54.5 (n=200) |
| 1.02-1.05 | 600 | 55.5 (±4.0) | 59.5 (n=200) | 56.0 (n=200) | 51.0 (n=200) |
| 1.05-1.10 | 600 | 65.7 (±3.8) | 72.5 (n=200) | 59.5 (n=200) | 65.0 (n=200) |
| 1.10-1.20 | 330 | 76.4 (±4.6) | 84.5 (n=110) | 79.1 (n=110) | 65.5 (n=110) |
| 1.20-1.35 | 330 | 87.3 (±3.6) | 91.8 (n=110) | 91.8 (n=110) | 78.2 (n=110) |
| 1.35-1.50 | 330 | 93.0 (±2.7) | 96.4 (n=110) | 96.4 (n=110) | 86.4 (n=110) |
| 1.50-2.00 | 330 | 99.1 (±1.0) | 100.0 (n=110) | 100.0 (n=110) | 97.3 (n=110) |
| >2 | 330 | 99.7 (±0.6) | 100.0 (n=110) | 100.0 (n=110) | 99.1 (n=110) |

Ratio from which the stronger team wins at least 75% / 90% / 99% (sliding windows of 30 fights, all higher windows must also reach it): 1.24 / 1.39 / 2.03
Highest ratio at which the weaker team still won: 2.03 (of 4650 fights, 1019 won by the weaker side; ratio>=1.5: 1327 fights, 7 weaker wins; ratio>=2: 671 fights, 1 weaker wins)
Overall accuracy of "higher power wins" over natural random pairs: 90.7 (±1.6) (n=1200); per stage Lv.20 92.8, Lv.60 89.3, Lv.100 90.0; natural median ratio 1.61
Side check: stronger team on the left wins 77.2 (±1.7), on the right 79.0 (±1.7) (the left side is the attacker); ties given to the right: 0

### duel - 4650 fights, 45 s

Win rate of the higher-power team by power ratio (stronger power / weaker power). Stratified pairs, sides swapped half the time.

| ratio | n | stronger wins % (±95%) | Lv.20 | Lv.60 | Lv.100 |
|---|---|---|---|---|---|
| 1.00-1.02 | 600 | 53.3 (±4.0) | 50.0 (n=200) | 57.5 (n=200) | 52.5 (n=200) |
| 1.02-1.05 | 600 | 54.7 (±4.0) | 58.0 (n=200) | 55.0 (n=200) | 51.0 (n=200) |
| 1.05-1.10 | 600 | 62.8 (±3.9) | 65.0 (n=200) | 62.0 (n=200) | 61.5 (n=200) |
| 1.10-1.20 | 330 | 78.5 (±4.4) | 88.2 (n=110) | 75.5 (n=110) | 71.8 (n=110) |
| 1.20-1.35 | 330 | 91.8 (±3.0) | 98.2 (n=110) | 91.8 (n=110) | 85.5 (n=110) |
| 1.35-1.50 | 330 | 96.4 (±2.0) | 99.1 (n=110) | 99.1 (n=110) | 90.9 (n=110) |
| 1.50-2.00 | 330 | 99.1 (±1.0) | 100.0 (n=110) | 99.1 (n=110) | 98.2 (n=110) |
| >2 | 330 | 100.0 (±0.0) | 100.0 (n=110) | 100.0 (n=110) | 100.0 (n=110) |

Ratio from which the stronger team wins at least 75% / 90% / 99% (sliding windows of 30 fights, all higher windows must also reach it): 1.18 / 1.36 / 1.82
Highest ratio at which the weaker team still won: 1.82 (of 4650 fights, 989 won by the weaker side; ratio>=1.5: 1300 fights, 4 weaker wins; ratio>=2: 703 fights, 0 weaker wins)
Overall accuracy of "higher power wins" over natural random pairs: 91.6 (±1.6) (n=1200); per stage Lv.20 93.3, Lv.60 92.3, Lv.100 89.3; natural median ratio 1.57
Side check: stronger team on the left wins 78.5 (±1.7), on the right 78.9 (±1.7) (the left side is the attacker); ties given to the right: 0

## 2. ทีมเดิม เปลี่ยนปัจจัยเดียว (ตอน 2)
A = ทีมที่ถูกเปลี่ยน, B = ทีมฐาน; ทุกช่อง n=300-600 (ช่องที่ใกล้ 50% วัดเพิ่ม); ± ดูในตารางภาษาอังกฤษ/ค่าประมาณ ±4 จุดที่ n=600, ±5 ที่ n=300
ฐาน Lv.40: ระดับหายาก 3, growth B, ดาวตื่น 2, สกิล Lv.2, ของ tier 4 คุณภาพ 3 +5, Fate เต็ม, research 2, crest 1
### ฐาน Lv.40
| ปัจจัย | การเปลี่ยน | พลัง A/B | แถว: ชนะ% (n) | ลาน: ชนะ% (n) | แถว: แต้มเกิน 50 ต่อพลัง +1% | ลาน: ต่อพลัง +1% |
|---|---|---|---|---|---|---|
| row team beats column team (win % of the row, n) | C1 | C2 | C4 (C3) | C4 (C3) | C5 | C5 |
| C1 dmg5 (5 damage) | - | 12.1 (140) | 27.1 (140) (8.6 (140)) | 16.4 (140) (10.0 (140)) | 32.9 (140) | 38.6 (140) |
| C2 balanced (tank, healer, 3 dmg) | 87.9 (140) | - | 67.1 (140) (38.6 (140)) | 48.6 (140) (55.0 (140)) | 70.7 (140) | 70.7 (140) |
| C3 tank-heavy (3 tank, healer, dmg) | 91.4 (140) | 61.4 (140) | 37.9 (140) (-) | 28.6 (140) (-) | 87.9 (140) | 66.4 (140) |
| C4 ranged5 (all ranged) | 72.9 (140) | 32.9 (140) | - (62.1 (140)) | - (71.4 (140)) | 68.6 (140) | 75.0 (140) |
| C5 melee5 (all melee) | 67.1 (140) | 29.3 (140) | 31.4 (140) (12.1 (140)) | 25.0 (140) (33.6 (140)) | - | - |
| C6 support-control (2 healer, 2 control, dmg) | 86.4 (140) | 42.1 (140) | 46.4 (140) (41.4 (140)) | 34.3 (140) (75.0 (140)) | 67.1 (140) | 74.3 (140) |

ฐาน Lv.80: ระดับหายาก 4, growth A, ดาวตื่น 4, สกิล Lv.3, ของ tier 7 คุณภาพ 4 +7 ชุดเซ็ต, Fate เต็ม, research 3, crest 2
### ฐาน Lv.80
| ปัจจัย | การเปลี่ยน | พลัง A/B | แถว: ชนะ% (n) | ลาน: ชนะ% (n) | แถว: แต้มเกิน 50 ต่อพลัง +1% | ลาน: ต่อพลัง +1% |
|---|---|---|---|---|---|---|
| row team beats column team (win % of the row, n) | C1 | C2 | C4 (C3) | C4 (C3) | C5 | C5 |
| C1 dmg5 (5 damage) | - | 12.9 (140) | 20.7 (140) (0.0 (140)) | 9.3 (140) (1.4 (140)) | 28.6 (140) | 21.4 (140) |
| C2 balanced (tank, healer, 3 dmg) | 87.1 (140) | - | 46.4 (140) (27.9 (140)) | 37.9 (140) (45.0 (140)) | 66.4 (140) | 70.7 (140) |
| C3 tank-heavy (3 tank, healer, dmg) | 100.0 (140) | 72.1 (140) | 44.3 (140) (-) | 37.9 (140) (-) | 92.1 (140) | 77.1 (140) |
| C4 ranged5 (all ranged) | 79.3 (140) | 53.6 (140) | - (55.7 (140)) | - (62.1 (140)) | 78.6 (140) | 82.9 (140) |
| C5 melee5 (all melee) | 71.4 (140) | 33.6 (140) | 21.4 (140) (7.9 (140)) | 17.1 (140) (22.9 (140)) | - | - |
| C6 support-control (2 healer, 2 control, dmg) | 84.3 (140) | 57.9 (140) | 43.6 (140) (37.9 (140)) | 40.7 (140) (65.0 (140)) | 62.1 (140) | 73.6 (140) |

หมายเหตุ: ที่ Lv.80 "ตื่น +1/+2 ดาว" พลังไม่เปลี่ยนเพราะดาว 5 ให้แค่พลังไม้ตายเริ่มต้น 5% (ไม่เข้าสูตรพลัง) แต่ชนะ 56% ; "refine +3 steps" กับ "max +10" ที่ Lv.80 เหมือนกันเพราะฐานอยู่ที่ +7

## 3. กระจกเงาเป๊ะ และเล่นซ้ำ (ตอน 3)
### lane exact mirror (identical teams, fixed sides: A on the left)

- base Lv.40: left side wins 49.4 (±2.8) (n=1200); time-outs 1.8%; true ties (right wins) 0
- base Lv.80: left side wins 50.0 (±2.8) (n=1200); time-outs 1.6%; true ties (right wins) 0
- all: left (attacker) wins 49.7 (±2.0) (n=2400). Per team: 240 teams x 10 seeds; the share of teams where one side won every one of the 10 seeds: 3.3%

### duel exact mirror (identical teams, fixed sides: A on the left)

- base Lv.40: left side wins 48.8 (±2.8) (n=1200); time-outs 2.8%; true ties (right wins) 0
- base Lv.80: left side wins 46.2 (±2.8) (n=1200); time-outs 2.0%; true ties (right wins) 0
- all: left (attacker) wins 47.5 (±2.0) (n=2400). Per team: 240 teams x 10 seeds; the share of teams where one side won every one of the 10 seeds: 5.8%

### lane replays - the same pairing (stronger team on the left), 20 different seeds each

| ratio | pairs | fights | stronger wins % | pairs the stronger team won all 20 | pairs the weaker team won all 20 | pairs where the result flipped between seeds | fights that disagree with their pair's majority % |
|---|---|---|---|---|---|---|---|
| 1.00-1.02 | 16 | 320 | 51.6 | 4 | 4 | 8 (50.0%) | 15.9 |
| 1.02-1.05 | 16 | 320 | 54.4 | 3 | 2 | 11 (68.8%) | 16.9 |
| 1.05-1.10 | 16 | 320 | 62.2 | 4 | 1 | 11 (68.8%) | 15.3 |
| 1.10-1.20 | 16 | 320 | 71.9 | 5 | 0 | 11 (68.8%) | 13.1 |
| 1.20-1.35 | 16 | 320 | 88.8 | 10 | 0 | 6 (37.5%) | 7.5 |
| 1.35-1.50 | 16 | 320 | 100.0 | 16 | 0 | 0 (0.0%) | 0.0 |
| 1.50-2.00 | 16 | 320 | 98.8 | 15 | 0 | 1 (6.3%) | 1.3 |
| >2 | 16 | 320 | 100.0 | 16 | 0 | 0 (0.0%) | 0.0 |

### duel replays - the same pairing (stronger team on the left), 20 different seeds each

| ratio | pairs | fights | stronger wins % | pairs the stronger team won all 20 | pairs the weaker team won all 20 | pairs where the result flipped between seeds | fights that disagree with their pair's majority % |
|---|---|---|---|---|---|---|---|
| 1.00-1.02 | 16 | 320 | 48.1 | 5 | 6 | 5 (31.3%) | 6.9 |
| 1.02-1.05 | 16 | 320 | 76.3 | 9 | 2 | 5 (31.3%) | 5.6 |
| 1.05-1.10 | 16 | 320 | 59.7 | 3 | 0 | 13 (81.3%) | 20.9 |
| 1.10-1.20 | 16 | 320 | 71.9 | 7 | 0 | 9 (56.3%) | 14.4 |
| 1.20-1.35 | 16 | 320 | 90.9 | 11 | 1 | 4 (25.0%) | 2.8 |
| 1.35-1.50 | 16 | 320 | 95.0 | 15 | 0 | 1 (6.3%) | 1.3 |
| 1.50-2.00 | 16 | 320 | 100.0 | 16 | 0 | 0 (0.0%) | 0.0 |
| >2 | 16 | 320 | 100.0 | 16 | 0 | 0 (0.0%) | 0.0 |

## 4. พลังเท่ากัน แต่โครงทีมต่างกัน (ตอน 4)
แต่ละแถว = ชนะ% ของทีมแถวเหนือทีมคอลัมน์ ที่พลังต่างไม่เกิน ±2%
### lane, base Lv.40 - pairs matched to within ±2% power (2100 fights, 29 s)
| row team beats column team (win % of the row, n) | C1 | C2 | C3 | C4 | C5 | C6 | avg vs the others |
|---|---|---|---|---|---|---|---|
| C1 dmg5 (5 damage) | - | 12.1 (140) | 8.6 (140) | 27.1 (140) | 32.9 (140) | 13.6 (140) | 18.9 (±2.9) |
| C2 balanced (tank, healer, 3 dmg) | 87.9 (140) | - | 38.6 (140) | 67.1 (140) | 70.7 (140) | 57.9 (140) | 64.4 (±3.5) |
| C3 tank-heavy (3 tank, healer, dmg) | 91.4 (140) | 61.4 (140) | - | 37.9 (140) | 87.9 (140) | 58.6 (140) | 67.4 (±3.5) |
| C4 ranged5 (all ranged) | 72.9 (140) | 32.9 (140) | 62.1 (140) | - | 68.6 (140) | 53.6 (140) | 58.0 (±3.7) |
| C5 melee5 (all melee) | 67.1 (140) | 29.3 (140) | 12.1 (140) | 31.4 (140) | - | 32.9 (140) | 34.6 (±3.5) |
| C6 support-control (2 healer, 2 control, dmg) | 86.4 (140) | 42.1 (140) | 41.4 (140) | 46.4 (140) | 67.1 (140) | - | 56.7 (±3.7) |
Mean power ratio of the matched pairs 1.000; one pair of archetypes has ±~8 points at n=140 (in brackets); the row average (n ~700) has the ± shown.
### lane, base Lv.80 - pairs matched to within ±2% power (2100 fights, 27 s)
| row team beats column team (win % of the row, n) | C1 | C2 | C3 | C4 | C5 | C6 | avg vs the others |
|---|---|---|---|---|---|---|---|
| C1 dmg5 (5 damage) | - | 12.9 (140) | 0.0 (140) | 20.7 (140) | 28.6 (140) | 15.7 (140) | 15.6 (±2.7) |
| C2 balanced (tank, healer, 3 dmg) | 87.1 (140) | - | 27.9 (140) | 46.4 (140) | 66.4 (140) | 42.1 (140) | 54.0 (±3.7) |
| C3 tank-heavy (3 tank, healer, dmg) | 100.0 (140) | 72.1 (140) | - | 44.3 (140) | 92.1 (140) | 62.1 (140) | 74.1 (±3.2) |
| C4 ranged5 (all ranged) | 79.3 (140) | 53.6 (140) | 55.7 (140) | - | 78.6 (140) | 56.4 (140) | 64.7 (±3.5) |
| C5 melee5 (all melee) | 71.4 (140) | 33.6 (140) | 7.9 (140) | 21.4 (140) | - | 37.9 (140) | 34.4 (±3.5) |
| C6 support-control (2 healer, 2 control, dmg) | 84.3 (140) | 57.9 (140) | 37.9 (140) | 43.6 (140) | 62.1 (140) | - | 57.1 (±3.7) |
Mean power ratio of the matched pairs 1.000; one pair of archetypes has ±~8 points at n=140 (in brackets); the row average (n ~700) has the ± shown.
### duel, base Lv.40 - pairs matched to within ±2% power (2100 fights, 23 s)
| row team beats column team (win % of the row, n) | C1 | C2 | C3 | C4 | C5 | C6 | avg vs the others |
|---|---|---|---|---|---|---|---|
| C1 dmg5 (5 damage) | - | 28.6 (140) | 10.0 (140) | 16.4 (140) | 38.6 (140) | 19.3 (140) | 22.6 (±3.1) |
| C2 balanced (tank, healer, 3 dmg) | 71.4 (140) | - | 55.0 (140) | 48.6 (140) | 70.7 (140) | 42.1 (140) | 57.6 (±3.7) |
| C3 tank-heavy (3 tank, healer, dmg) | 90.0 (140) | 45.0 (140) | - | 28.6 (140) | 66.4 (140) | 25.0 (140) | 51.0 (±3.7) |
| C4 ranged5 (all ranged) | 83.6 (140) | 51.4 (140) | 71.4 (140) | - | 75.0 (140) | 65.7 (140) | 69.4 (±3.4) |
| C5 melee5 (all melee) | 61.4 (140) | 29.3 (140) | 33.6 (140) | 25.0 (140) | - | 25.7 (140) | 35.0 (±3.5) |
| C6 support-control (2 healer, 2 control, dmg) | 80.7 (140) | 57.9 (140) | 75.0 (140) | 34.3 (140) | 74.3 (140) | - | 64.4 (±3.5) |
Mean power ratio of the matched pairs 1.000; one pair of archetypes has ±~8 points at n=140 (in brackets); the row average (n ~700) has the ± shown.
### duel, base Lv.80 - pairs matched to within ±2% power (2100 fights, 20 s)
| row team beats column team (win % of the row, n) | C1 | C2 | C3 | C4 | C5 | C6 | avg vs the others |
|---|---|---|---|---|---|---|---|
| C1 dmg5 (5 damage) | - | 18.6 (140) | 1.4 (140) | 9.3 (140) | 21.4 (140) | 11.4 (140) | 12.4 (±2.4) |
| C2 balanced (tank, healer, 3 dmg) | 81.4 (140) | - | 45.0 (140) | 37.9 (140) | 70.7 (140) | 22.1 (140) | 51.4 (±3.7) |
| C3 tank-heavy (3 tank, healer, dmg) | 98.6 (140) | 55.0 (140) | - | 37.9 (140) | 77.1 (140) | 35.0 (140) | 60.7 (±3.6) |
| C4 ranged5 (all ranged) | 90.7 (140) | 62.1 (140) | 62.1 (140) | - | 82.9 (140) | 59.3 (140) | 71.4 (±3.3) |
| C5 melee5 (all melee) | 78.6 (140) | 29.3 (140) | 22.9 (140) | 17.1 (140) | - | 26.4 (140) | 34.9 (±3.5) |
| C6 support-control (2 healer, 2 control, dmg) | 88.6 (140) | 77.9 (140) | 65.0 (140) | 40.7 (140) | 73.6 (140) | - | 69.1 (±3.4) |
Mean power ratio of the matched pairs 1.000; one pair of archetypes has ±~8 points at n=140 (in brackets); the row average (n ~700) has the ± shown.

## คำตอบสั้น ๆ ให้เจ้าของ
1. **ตัวเลขเดียวที่ทำนายผู้ชนะดีที่สุดคือพลัง** แต่ไม่ละเอียดพอเมื่อต่างกันน้อย: ต่ำกว่า 5% แทบเสมอ (52-56%), 10-20% ชนะ ~76-78%, 35-50% ชนะ ~93-96%, เกิน 1.5 เท่า ~99% (ไม่ถึง 100% ทุกคู่: คู่ที่อัตราส่วน ≥1.5 แพ้ได้ 4-7 ใน ~1,300 ศึก)
2. **พลังไม่ได้ตัดสิน 100%** ที่อัตราส่วนต่ำกว่า ~1.35 ผลพลิกได้ตาม seed: คู่เดิมเล่นซ้ำ 20 seed ผลพลิกในครึ่งถึงสองในสามของคู่ที่อัตราส่วน 1.0-1.2 ทีมเหมือนกันเป๊ะ (กระจกเงา) ไม่มีใครชนะครบ 10 seed ใน 94-97% ของทีม ฝั่งซ้ายชนะ ~48-50% (อคติข้าง ≤ ~2.5 จุด)
3. **เลเวลเดียวกัน ทีมเดียวกัน แต่ปัจจัยต่าง**: เลเวลมากกว่า +1 ชนะ ~54-61%, +5 ชนะ 79-91%, +10 ชนะ 86-98%; สกิลสูงกว่า 2 ระดับชนะ ~70-77% โดยตัวเลขพลังไม่เปลี่ยนเลย (สกิลทั้งทีมสูงสุดชนะ 70-88%, ต่ำสุด Lv.1 แพ้ ~75%)
4. **ต่อพลัง +1% ที่ได้ แต้มเฉลี่ยที่ปัจจัยให้**: เลเวล/refine/คุณภาพ/ระดับหายาก ให้ ~3-6 แต้มต่อ +1% ในช่วงเล็ก สกิลและดาวตื่นให้ผลโดยพลังไม่ขยับ (ราคาจริงสูงกว่าตัวเลข), ของเต็มเทียบตัวเปล่าให้พลัง ×2-2.4 และชนะ 100% แต่เมื่อนับต่อ +1% พลังได้แค่ ~0.4-0.5 แต้ม เพราะชนะอิ่มตัวที่ 100% ไปแล้ว
5. **โครงทีมสำคัญเท่า ๆ กับพลัง**: ที่พลังเท่ากัน ทีมตีล้วน 5 คนชนะเฉลี่ย 12-23% ขณะที่ทีมแทงก์หนัก/ยิงล้วน/ซัพพอร์ต-คุม ชนะ 57-74%
