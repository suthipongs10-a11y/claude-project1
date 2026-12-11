# Sky Obby — เกม Roblox ที่สร้างด้วยโค้ดล้วน (ไม่ต้องเปิด Studio)

เกม obby 12 ด่าน แมพทั้งหมดถูกสร้างด้วยสคริปต์ตอนเซิร์ฟเวอร์เริ่ม
ทำงานแบบ: แก้โค้ดใน repo → `rojo build` → publish ผ่าน Open Cloud → เปิดเล่นจากแอป Roblox

## โครงสร้าง

```
default.project.json     # แผนผัง Rojo: ไฟล์ไหนไปอยู่ service ไหน
roblox.config            # Universe ID / Place ID (ไม่ใช่ความลับ)
scripts/publish.sh       # build + publish
src/shared/Config.luau   # ค่าปรับแต่ง: จำนวนด่าน, seed, ลำดับชนิดด่าน
src/server/init.server.luau   # ตัวเกม: เช็กพอยต์, ตาย/เกิด, เส้นชัย, เซฟ
src/server/MapBuilder.luau    # สร้างแมพ + ด่าน 7 ชนิด
src/client/init.client.luau   # HUD
```

ชนิดด่าน: Jumps (กระโดดแท่น), Lava (หินกลางลาวา), Beam (คานแคบ), Spinner (ไม้กวาดหมุน),
Disappear (แท่นหายตัว), Truss (ปีนโครงเหล็ก), Conveyor (สายพานไหลย้อน)

## ตั้งค่าครั้งแรก (ทำบนมือถือได้ ผ่านเบราว์เซอร์)

1. **สร้าง experience**: เข้า https://create.roblox.com → Creations → Create Experience
   (ถ้าบนมือถือไม่มีปุ่มสร้าง ให้เปิดเบราว์เซอร์โหมด "Desktop site")
2. **จด ID 2 ตัว** แล้วใส่ใน `roblox.config`
   - Universe ID: อยู่ใน URL หน้า experience → `.../experiences/<UniverseID>/overview`
   - Place ID: อยู่ในเมนู Places ของ experience (Start Place)
3. **สร้าง API key**: https://create.roblox.com/dashboard/credentials → Create API Key
   - Access Permissions → เลือก API system `universe-places` → เลือก experience ของคุณ → ติ๊ก **Write**
   - Accepted IP Addresses → ใส่ `0.0.0.0/0` (เครื่อง cloud ไม่มี IP ตายตัว)
   - กด Save & Generate Key แล้วคัดลอก key เก็บไว้ (แสดงครั้งเดียว)
4. **ใส่ key ให้ Claude**: บอก Claude ว่า "key พร้อมแล้ว" จะมีฟอร์มปลอดภัยเด้งให้วาง key
   — ห้ามพิมพ์ key ลงในแชตหรือ commit ลง repo
5. **ตั้งให้เล่นได้**: หน้า experience → Settings → Access → ตั้งเป็น Private (เล่นเองคนเดียว) หรือ Public

## Publish

```bash
./scripts/publish.sh           # ปล่อยเวอร์ชันจริง
./scripts/publish.sh --saved   # เซฟร่าง ไม่ปล่อย
```

จากนั้นเปิดแอป Roblox → หา experience ของตัวเอง → Play

## ข้อจำกัดที่ควรรู้

- โค้ดยังไม่เคยรันบน Roblox จริงจนกว่าจะ publish ครั้งแรก — รอบแรกอาจมีบั๊กให้แก้
- Claude มองไม่เห็นภาพในเกม ต้องอาศัยคุณเล่นแล้วเล่า/แคปจอมาให้
- error ฝั่งเซิร์ฟเวอร์ดูได้ที่ Creator Hub → experience → Monitoring → Error Report
  หรือกด F9 / พิมพ์ `/console` ในเกม
