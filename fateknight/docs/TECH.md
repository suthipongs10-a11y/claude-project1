# การตัดสินใจด้านเทคนิค (แทน Godot ตาม GDD บท 22)

## Stack ที่เลือก

| ชั้น | เครื่องมือ | เหตุผล |
|---|---|---|
| ภาษา | **TypeScript** | type-safe, ใช้ได้ทั้ง logic, test, UI ในภาษาเดียว |
| Rendering | **Phaser 4** (WebGL) | engine 2D ที่ออกแบบมาสำหรับ pixel art: nearest filtering, integer zoom, sprite animation, tween, camera shake/flash |
| Build | **Vite** | build เร็ว, dev server สำหรับเปิดเล่นทันที |
| Test | **Vitest** | ทดสอบ simulation แบบ headless (100 seeded encounters, determinism, resume) |
| Steam (P6) | **Electron + steamworks.js** | แพ็กเกมเว็บเป็น .exe สำหรับ Windows; ใช้ achievements / Steam Cloud ผ่าน Steamworks SDK. เกม Steam หลายเกมใช้เส้นทางนี้ (เช่น เกมที่สร้างด้วย Phaser/HTML5 แล้วห่อด้วย Electron) |
| Pixel art | **Python + Pillow (generator ของ Claude)** | วาด sprite ด้วยโค้ดจาก rig กระดูก + ชิ้นเกราะ/อาวุธ + ชุดสี → ได้ PNG sheet + JSON ตาม asset manifest ของ GDD บท 21 |

**ทำไมไม่ใช้ Godot:** ผู้เล่นทดสอบผ่านเบราว์เซอร์ได้ทันที (แม้บนมือถือ) ระหว่างพัฒนา, ทุกขั้นรันและตรวจได้ในเครื่อง cloud
(build, test, screenshot), และยังแพ็กลง Steam ได้ด้วย Electron. โครงสร้างยังยึดหลักใน GDD บท 22 ครบ:
simulation แยกจาก presentation, data-driven, seeded RNG, save state เป็น JSON.

## โครงสร้างโค้ด

```
fateknight/
  art/                     # pixel-art generator (Python)
    pixel.py               # ระบบวาด: mask → shading 4 โทน (แสงซ้ายบน) → outline อัตโนมัติ
    rig.py                 # rig มนุษย์ side-view: IK ขา/แขน, หมวก 9 แบบ, อาวุธ 9 แบบ, โล่ 3 แบบ
    anims.py               # ท่า idle / walk / attack / hit / guard / death ต่อสไตล์อาวุธ
    characters.py          # สเปกคลาส/ศัตรู (เพิ่มคลาสใหม่ = เพิ่มข้อมูล ไม่ต้องวาดใหม่)
    beast.py               # rig สัตว์สี่ขา (Thorn Beast)
    background.py          # ฉาก 640×360 แบบ layer + dithering
    fx.py                  # FX 32px (slash, spark, arrow, bolt, holy, soul, ring, dust, poison, buff, claw) + 64px (fxl)
    glow.py                # VFX เรืองแสง (ไม่ใช่ pixel): additive บนพื้นดำ, สิงโต/มังกร/ดาบวิญญาณ
    build_all.py           # สร้างทุกอย่างลง game/public/assets
  game/
    src/core/              # simulation ล้วน ไม่มี Phaser (test ได้)
      rng.ts               # sfc32 seeded, state serializable
      data.ts              # คลาส / สกิล / ศัตรู / encounter (ภาคผนวก C)
      knight.ts            # สูตร stat, growth, rarity (บท 05)
      battle.ts            # BattleEngine real-time: fixed tick 60 Hz, advance(s, sec), event stream, Bonus (gear/fate/research)
      items.ts             # อุปกรณ์ 6 ช่อง, affix, ตีบวก +1..+5 (ไม่มีแตก)
      fate.ts              # Fate Tree 6 สาย × 4 node
      meta.ts              # อัญเชิญ+pity, EXP curve, loot, Legacy Soul, research
    src/game/profile.ts    # เซฟผู้เล่น (localStorage fateknight_profile_v1) + action ทั้งหมดของฐาน
    src/game/tower.ts      # run หอคอย: แผนที่ node ต่อชั้น, event/shop/rest, ถอนตัว, permadeath + cache กู้ของ
    src/scenes/            # Phaser: Boot, Hub (ฉากฐาน), Battle (เล่น event ตาม BattleInit), Vfx.ts
    src/ui/                # UI ฐาน/แผนที่เป็น HTML DOM ทับ canvas (app.ts, ui.css) — ข้อความไทยคมชัด, รองรับมือถือ
    tests/                 # vitest
```

## คำสั่ง

```bash
cd fateknight/game
npm install
npm run art      # สร้าง sprite ใหม่ทั้งหมด (ต้องมี python3 + pillow + numpy)
npm run dev      # เปิดเล่นที่ localhost
npm test         # ทดสอบ simulation
npm run build    # build ลง dist/
```

## ข้อกำหนด pixel art ที่ใช้จริง

- World 640×360 render ด้วย zoom ×2 (1280×720) และ Scale.FIT; UI/ข้อความอยู่บนกล้องแยกที่ความละเอียดเต็ม ทำให้ภาษาไทยคมชัด
- Knight cell 96×96 (ตัวสูง ~52px), boss 144×144 (rig scale ×1.5), pivot ที่เท้าคงที่ทุกเฟรม
- ฝั่งผู้เล่นหันขวา ศัตรูใช้ flip (ยังไม่มีตรา/โล่ที่ต้องห้าม mirror ในชุดนี้)
- Palette: material ramp 4 โทนต่อวัสดุ + outline #0d0a12 + glow cyan/purple/red/gold ตาม art direction

## Deploy (Cloudflare Pages)

- เว็บ: https://fateknight.pages.dev (project `fateknight`)
- คำสั่ง: `CLOUDFLARE_ACCOUNT_ID=<id> CLOUDFLARE_API_TOKEN=<token Pages:Edit> npm run deploy`
- `scripts/deploy-cf.mjs` ฝังทุกไฟล์ใน dist/ ลงใน `_worker.js` ไฟล์เดียว (Pages advanced mode) แล้วส่งด้วย API token
  ไม่ใช้ `wrangler pages deploy` เพราะใน cloud session proxy ใส่ token ให้เองและไปทับ JWT ที่ wrangler ใช้ตอนอัปโหลดไฟล์
  (อัปโหลดแบบนั้นแล้วทุกไฟล์ได้ HTTP 500). ขนาดตอนนี้ ~0.8 MB gzip จากเพดาน 3 MB ของแผนฟรี
- ถ้า deploy จากเครื่องตัวเอง (ไม่มี proxy) ใช้ `npx wrangler pages deploy dist --project-name fateknight` ได้ตามปกติ
