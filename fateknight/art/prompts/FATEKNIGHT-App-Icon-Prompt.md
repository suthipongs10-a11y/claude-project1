# FATEKNIGHT — คำสั่งสร้างไอคอนแอป (หน้าจอโฮม iPhone / Android) 1 รูป

ไอคอนนี้คือรูปที่ขึ้นบนหน้าจอโฮมหลัง "เพิ่มไปยังหน้าจอโฮม" ต้องอ่านออกแม้เล็กแค่ 60 px — จึงต้องเป็นสัญลักษณ์เดียว ตัวใหญ่ ตัดกับพื้นชัด ไม่มีรายละเอียดยิบย่อยที่ขอบ

- ขนาด **1024 x 1024** สี่เหลี่ยมจัตุรัส **พื้นทึบเต็มภาพ** (ห้ามพื้นใส: iOS จะเติมดำ และจะตัดมุมโค้งให้เอง ไม่ต้องทำมุมมนมาเอง)
- **ห้ามมีตัวอักษร** ห้ามลายน้ำ ห้ามกรอบสี่เหลี่ยมมุมมน
- วางสัญลักษณ์ทั้งหมดไว้ใน **วงกลมกลางภาพ กว้างราว 70%** ของด้าน (Android อาจตัดไอคอนเป็นวงกลม เหลือแค่ 80% ตรงกลาง)
- โทนสีให้เข้ากับเกม: พื้นน้ำเงินกรมท่าเข้ม (#070b18 ถึง #263870) กับทอง (#f0c860) และเหล็กเงิน
- ตั้งชื่อไฟล์ `fateknight_icon.png`

```
App icon for a dark-fantasy knight game: a single bold emblem — a polished steel great helm of a holy knight with a gold-trimmed visor and a small gold cross on the brow, in front of two crossed longswords whose blades rise behind it to the upper left and upper right, all set inside a thin gold ring. Deep navy-blue background with soft gothic cathedral-window light rays fanning out from behind the helm and a subtle dark vignette at the edges. Strong silhouette and high contrast so it reads at very small sizes, emblem centered and kept inside the middle 70% of the image, nothing important near the edges. Highly detailed painterly pixel-art illustration in an ornate gothic knightly style with gold filigree, matching game UI icons. Square 1024x1024, fully opaque background filling the whole image, no text, no letters, no watermark, no rounded-corner frame, no border.
```

---

**ใส่ไอคอนใหม่เข้าเกม (คำสั่งเดียว):**

```
python3 fateknight/art/app_icon.py --from /path/to/fateknight_icon.png
```

สคริปต์จะครอปเป็นจัตุรัส ทำทุกขนาด (512 / 192 / maskable / 180 สำหรับ iPhone / favicon) และภาพหน้าโหลด (splash) ลง `fateknight/game/public/pwa/` ให้เอง จากนั้น build/deploy ตามปกติ — บน iPhone ต้องลบไอคอนเดิมออกจากหน้าจอโฮมแล้ว "เพิ่มไปยังหน้าจอโฮม" ใหม่ ไอคอนถึงจะเปลี่ยน
