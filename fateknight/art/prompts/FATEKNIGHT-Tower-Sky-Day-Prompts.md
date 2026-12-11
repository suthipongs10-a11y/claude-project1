# FATEKNIGHT — ภาพหอคอยวิญญาณยามกลางวัน / รุ่งอรุณ / สนธยา (หน้าหอคอย)

ตอนนี้หน้าหอคอยใช้ภาพกลางคืนภาพเดียว (`ui-art/bg_tower_exterior.webp`) แล้วเกมปรับแสงเป็นกลางวัน
รุ่งอรุณ สนธยา ฝน หิมะ หมอก เอง (`src/ui/towerSky.ts`) ฉากกลางคืน ฝน พายุ หิมะ หมอก ออกมาดีแล้ว
แต่ **กลางวันแดดจ้า** ยังเป็นภาพกลางคืนที่ถูกปรับให้สว่าง ตัวหอคอยยังมีเงาและแสงไฟแบบกลางคืนอยู่
ถ้ามีภาพวาดกลางวันจริงที่องค์ประกอบตรงกัน จะสวยขึ้นมาก

## กติกาที่ต้องตรงทุกภาพ (สำคัญที่สุด)

- **ใช้ภาพเดิม `bg_tower_exterior.webp` เป็นภาพอ้างอิง (image-to-image / edit)** แล้วเปลี่ยนแค่แสงและท้องฟ้า
- หอคอย สะพาน รูปปั้น ภูเขา หน้าผา ต้องอยู่ **ตำแหน่งเดิมทุกพิกเซล** ห้ามขยับ ห้ามซูม ห้ามครอป
  (เกมใช้หน้ากากท้องฟ้าที่ลากตามรูปทรงหอคอยเดิม ถ้าขยับ เมฆจะลอยทับหอคอยผิดที่)
- ขนาด 1600×900 (16:9) หรือใหญ่กว่าในสัดส่วนเดิม
- ห้ามมีตัวหนังสือ ลายน้ำ กรอบ
- **ไม่ต้องวาดนก เมฆที่ลอย ฝน หิมะ** เกมทำเองและขยับได้ ท้องฟ้าให้มีเมฆบางๆ นิ่งๆ ได้
- ตำแหน่งดวงจันทร์เดิม (มุมบนกลาง ราว x 1036, y 75) ให้เป็นดวงอาทิตย์ หรือเว้นท้องฟ้าว่างไว้ก็ได้

## ภาพที่ต้องการ (เรียงตามความสำคัญ)

| ไฟล์ | ใช้ตอนไหน |
|---|---|
| `bg_tower_day.png` | กลางวันแดดจ้า ฟ้าใส (ฤดูร้อน/ใบไม้ผลิ) — สำคัญที่สุด |
| `bg_tower_dawn.png` | รุ่งอรุณ ฟ้าชมพูทอง |
| `bg_tower_dusk.png` | สนธยา ฟ้าส้มม่วง |

### 1) bg_tower_day.png

```
Edit this exact image: keep the tower, bridge, knight statues, banners, chains, cliffs, mountains and valley in exactly the same position, size and perspective, pixel for pixel. Change only the time of day to a bright, beautiful midday: clear deep-blue sky fading to pale blue at the horizon, a few soft white cumulus clouds, a radiant sun where the moon was (top centre) with gentle light bloom, warm sunlight falling from the upper left onto the grey stone of the tower, crisp sunlit highlights on the gold trims and the knight statues, soft blue shadows, the braziers burning faintly in daylight, the windows not glowing, green forested valley with a sparkling river and snow-capped mountains in clear air, light aerial haze toward the horizon. No birds, no text, no frame.
```

### 2) bg_tower_dawn.png

```
Edit this exact image: keep every building, statue, cliff and mountain in exactly the same position and perspective, pixel for pixel. Change only the light to an early dawn: sky graded from deep indigo at the top through rose pink to warm gold at the horizon, the sun just rising behind the mountains on the left, pink-gold rim light on the tower spires and on the edges of the clouds, the tower body still in cool blue shadow, morning mist lying in the valley, the windows and braziers still faintly lit. No birds, no text, no frame.
```

### 3) bg_tower_dusk.png

```
Edit this exact image: keep every building, statue, cliff and mountain in exactly the same position and perspective, pixel for pixel. Change only the light to a dramatic dusk: amber and orange sky at the horizon rising to violet and deep blue overhead, a low golden sun near the top centre partly behind thin clouds, long warm light on the tower's left faces and gold trims, deep purple shadows, the windows and braziers starting to glow, the first stars appearing at the top of the sky. No birds, no text, no frame.
```

**Style block (ต่อท้ายทุก prompt):**

```
Highly detailed 16-bit pixel art in the same painterly gothic-fantasy style as the reference image, crisp clean pixels, rich shading, majestic and awe-inspiring, landscape 1600x900.
```

## วิธีใส่ภาพเข้าเกม

ส่งภาพมาในแชตได้เลย ผมจะตรวจว่าหอคอยตรงตำแหน่งเดิม แปลงเป็น WebP ใส่ `ui-art/` แล้วให้ `towerSky.ts`
ใช้ภาพนี้เป็นพื้นตอนกลางวัน (แทนการปรับแสงภาพกลางคืน) ฝน หิมะ หมอก เมฆ นก ยังทำงานบนภาพใหม่เหมือนเดิม

**สถานะ (11 ธ.ค. 2026):** ได้ภาพครบทั้ง 3 ภาพแล้ว (`art/sky_src/`) ใส่เกมแล้วด้วย `art/tower_sky.py` — ดู README Checkpoint 18 (ท้องฟ้ามีชีวิต)
