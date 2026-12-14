# เซิร์ฟเวอร์ขั้นที่ 2 — โปรไฟล์ที่เซิร์ฟเวอร์เป็นเจ้าของ (Server-authoritative)

> สถานะ: ธ.ค. 2026 • โค้ด: `fateknight/server/src` (`commands.ts`, `engine.ts`, `verify.ts`, `importSave.ts`, `escrow.ts`, `admin.ts`)
> และ `fateknight/game/src/net/authority.ts` • แผนรวม: [`ONLINE_ROADMAP_TH.md`](ONLINE_ROADMAP_TH.md)

## 1. หลักการ

- **ค่าที่มีมูลค่าเกิดบนเซิร์ฟเวอร์เท่านั้น** — เงิน หิน ไอเทม อัศวิน ผลอัญเชิญ ผลตีบวก ผลต่อสู้ และรางวัล
  ทุกอย่างคำนวณบนสำเนาโปรไฟล์ของเซิร์ฟเวอร์ ด้วยฟังก์ชันเกมชุดเดียวกับฝั่งผู้เล่น (ไม่เขียนกฎซ้ำ)
- **ไคลเอนต์ส่งแค่ "เจตนา"** (คำสั่ง + อาร์กิวเมนต์เล็ก ๆ) ไม่ส่ง seed ไม่ส่งผลลัพธ์ ไม่ส่งยอดเงิน
- **ทุกคำสั่งเป็น transaction เดียว** มีเลขรุ่น (`rev`), idempotency key และแถวใน ledger ที่แก้/ลบไม่ได้
- **โหมดออฟไลน์ยังเล่นได้** แต่เป็นโปรไฟล์ในเครื่องที่แยกขาด และไม่มีทางส่งขึ้นบัญชีออนไลน์ได้
  (ยกเว้นการย้ายเซฟครั้งเดียวตอนเปิดโหมดออนไลน์ ซึ่งผ่านการตรวจเข้ม)
- Cloudflare Pages build ไม่เปลี่ยน: ถ้าไม่มี `VITE_API_BASE` หรือ `<meta name="fk-api">` ส่วนออนไลน์จะไม่ทำงานเลย

## 2. ใช้กฎเกมร่วมกัน (shared rules)

- `server/src/shared.ts` import ตรงจาก `game/src/core/*` และ `game/src/game/*` (relative path) ไม่คัดลอกโค้ด
- `tsc --noEmit` (moduleResolution `Bundler`) ตรวจชนิดทั้งสองฝั่ง; **esbuild** รวมโค้ดเป็น `server/dist/*.js`
  (npm packages เป็น external) → release ใช้แค่ `dist/` + `npm ci --omit=dev` เหมือนเดิม
  — `deploy/update.sh` และ workflow `deploy-vps.yml` เรียก `npm run build` อยู่แล้วจึงไม่ต้องแก้ขั้นตอน
- ย้าย `ui/skySchedule.ts` → `core/skySchedule.ts` (เหลือ re-export ที่เดิม) เพราะภารกิจใช้ตารางท้องฟ้า
- เทสต์ `server/tests/ops.test.ts` เดินกราฟ import ของ `shared.ts` ทุกไฟล์: ห้ามมี `phaser`, `document.`, `window.`,
  ไฟล์ใน `ui/` หรือ `scenes/` (ยกเว้น `scenes/barks.ts` ที่เป็นตารางข้อความล้วน)

## 3. ข้อมูล (SQLite, migration v2)

| ตาราง | ใช้ทำอะไร |
|---|---|
| `profiles` | โปรไฟล์ออนไลน์ (JSON ทั้งก้อน) + `rev` + `origin` (`new`/`import`) — เขียนแบบ `UPDATE … WHERE rev = ?` |
| `ledger` | append-only (trigger ห้าม UPDATE/DELETE ยกเว้นงานเก็บย้อนหลัง: งานสำรองรายวันลบแถวที่เก่ากว่า `LEDGER_KEEP_DAYS` = 90 วัน หลังสำรองสำเร็จ ทีละ 500 แถว — `src/retention.ts`, เก็บแถวของ escrow ที่ยังเปิดอยู่เสมอ): บัญชี, คำสั่ง, args, ok, rev ก่อน/หลัง, ยอดทรัพยากรก่อน/หลัง, id ไอเทม/อัศวินที่เข้า/ออก, ref, ip hash, idempotency key, note |
| `idempotency` | คำตอบของคำสั่งที่ทำแล้ว (เก็บ 6 ชั่วโมง, `IDEMPOTENCY_KEEP_HOURS`; ลบทุก 15 นาที) ต่อ `(account, key)` + hash ของ args |
| `battles` | เวลาที่เซิร์ฟเวอร์ออกการต่อสู้ (จับรายงานผลเร็วเกินจริง) |
| `holds`, `sinks` | escrow (ข้อ 10) และค่าธรรมเนียมที่ออกจากระบบ |
| `signals` | สัญญาณผิดปกติ (บันทึกอย่างเดียว) |
| `ip_bans`, `accounts.banned/ban_reason/ip_hash` | การแบน |
| `imports` | ลายนิ้วมือของเซฟที่เคยย้ายขึ้นแล้ว (กันย้ายเซฟเดียวเข้าหลายบัญชี) |
| `arena_players`, `arena_snaps`, `arena_matches`, `arena_bot_adj`, `arena_season` | **migration v4** อารีน่า: คะแนน/ตัวนับต่อผู้เล่น, snapshot ทีมตาม hash, ทุกนัดพร้อม seed และ snapshot ทั้งสองฝั่ง, คะแนนผู้เล่นจำลอง, ฤดูกาลปัจจุบัน (ดู `docs/ARENA_DESIGN_TH.md` ข้อ 8) |
| `tower_board` | **migration v5** กระดานอันดับหอคอย: ชั้นสูงสุดที่ **ชนะบนเซิร์ฟเวอร์** (`battleFinish`, `sweepRun`), เวลาที่ถึง, อัศวินที่แข็งที่สุดตอนนั้น (โพเดียม) — เซฟที่ย้ายขึ้นเริ่มที่ 0 |
| `chat_messages`, `chat_reports`, `chat_mutes` | **migration v5** แชทโลก: ข้อความที่ทำความสะอาดแล้ว (+ `cid` กันส่งซ้ำ, `deleted_at` ที่แอดมินลบ, ip hash), รายงานพร้อมสำเนาข้อความ, การปิดแชทชั่วคราว (ดู `docs/HUB_FEATURES_TH.md`) |

ความลับ: โปรไฟล์บนเซิร์ฟเวอร์มี `seed` ลับ (`srv-…`) และ `rng` — ไคลเอนต์เห็น `rng` เป็นศูนย์ และเห็น seed เป็นชื่อแฝง `pub-…`
(ทุกที่ที่ seed ฝังอยู่ เช่น id ใบภารกิจ) ก่อนทุกคำสั่ง RNG ถูกตั้งใหม่จาก CSPRNG ของ OS จึงทำนายผลล่วงหน้าไม่ได้แม้รู้สถานะเก่า

## 4. วงจรของหนึ่งคำสั่ง (`POST /api/v1/cmd`)

1. schema ของ route (Fastify, body ≤ 32 KB, `additionalProperties:false`) + header `Idempotency-Key` (8–100 ตัว `[A-Za-z0-9_-]`)
2. rate limit ต่อบัญชี (`RATE_CMD_PER_MIN`=120) — เกิน → 429 + สัญญาณ `flood`
3. ตรวจ args ด้วย schema เข้มของคำสั่ง (`schema.ts`: ห้ามฟิลด์เกิน, id ห้ามเป็น `__proto__`/`constructor`/…) → 400 `bad_args` + สัญญาณ
4. key เคยใช้แล้ว: args เหมือนเดิม → ส่งคำตอบเดิม (header `idempotent-replay: true`); args ต่าง → 409 `idempotency_conflict`
5. คำสั่งจบการต่อสู้: จำลองซ้ำ **นอก** transaction บน worker pool (ข้อ 6)
6. ใน transaction: โหลดโปรไฟล์ → `baseRev ≠ rev` → 409 `out_of_sync` → normalise (migrate, รีเฟรชกระดานภารกิจตามเวลาเซิร์ฟเวอร์)
   → RNG ใหม่ → guard (ลำดับคำสั่งที่ UI ปกติทำไม่ได้ → ปฏิเสธ + สัญญาณ `impossible_sequence`) → ฟังก์ชันเกม → บันทึก `rev+1` → ledger → idempotency
7. ตอบ `{ ok, rev, ret, msg, delta: { set, del }, verify? }` — `ret` คือค่าที่ฟังก์ชันเกมคืน (รูปเดียวกับออฟไลน์), `delta` คือส่วนบนสุดของโปรไฟล์ที่เปลี่ยน
   ถ้ากฎเกมไม่ยอม (เงินไม่พอ ฯลฯ) ได้ 200 `ok:false` + ข้อความไทย และ ledger บันทึก `ok=0`

ส่วนเสริมที่อารีน่าใช้ (`CmdDef` ใน `commands.ts`, `engine.ts`):
- `pre(ctx)` — งานหนักก่อน transaction (อารีน่า: จำลองนัดซ้ำบน worker pool) ผลส่งต่อให้ `run` ผ่าน `ctx.pre`
- `run` ถูกห่อด้วย savepoint: คำสั่งที่ถูกปฏิเสธ (`ok:false`) ย้อนการเขียนตารางอื่นนอกโปรไฟล์ (ตารางอารีน่า) ทั้งหมด
- `mayNoop` — คำสั่งอ่านอย่างเดียว (`arenaHome`, `arenaBoard`, `arenaLog`, `arenaReplay`, …) ที่ไม่ได้เปลี่ยนโปรไฟล์จะไม่ขึ้น `rev` (ยังลง ledger/idempotency)
- `out.note` — คำสั่งกำหนดข้อความ ledger เอง (อารีน่า: คู่ ผล ค่าคะแนน และเวลาตรวจ; กวาดชั้น: ช่วงชั้น จำนวนศึก เหตุที่หยุด คนตาย เวลาตรวจ)
- หลังคำสั่งที่สำเร็จ ใน transaction เดียวกัน `noteProgress` (`src/social.ts`) ขยับกระดานอันดับหอคอยเมื่อชนะชั้นที่สูงกว่าเดิม

## 5. API

| Method | Path | คำอธิบาย |
|---|---|---|
| GET | `/api/v1/health` | `{ ok, version, uptimeS, verify: { workers, queued, done, failed, timeouts, busy } }` |
| GET | `/api/v1/me` | เพิ่ม `online: { rev, origin } \| null` และ `mode: { onlineOnly, allowImport }` |
| GET | `/api/v1/state` | โปรไฟล์ออนไลน์ (มุมมองไคลเอนต์) `{ rev, serverTime, sim, profile }`; 404 `no_profile` |
| POST | `/api/v1/state/new` | สร้างโปรไฟล์ออนไลน์ใหม่ → 201; 409 `exists` |
| POST | `/api/v1/state/import` | ย้ายเซฟในเครื่องครั้งเดียว `{ schema, data }` → 201 (+`dropped`); 422 `import_rejected` + `details`; 409 `exists`/`already_imported`; 5 ครั้ง/ชม./IP hash |
| POST | `/api/v1/cmd` | `{ cmd, args, baseRev }` + `Idempotency-Key` → ดูข้อ 4; 503 `busy` ถ้าคิวตรวจการต่อสู้เต็ม |
| PUT | `/api/v1/save` | (ขั้น 1) บัญชีที่มีโปรไฟล์ออนไลน์ได้ 409 `authoritative` เสมอ; เมื่อ `ONLINE_ONLY` เปิดได้ 403 `online_only` ทุกบัญชี |
| GET | `/api/v1/board/tower` | กระดานหอคอย `{ at, top[≤50], me }` — top แคช 60 วินาที, อันดับตัวเองนับสดด้วย COUNT บน index |
| GET | `/api/v1/chat?since=&dt=` | ข้อความหลัง id `since` (ครั้งแรก: 50 ล่าสุด + `me { canPost, why }`), id ที่ถูกลบหลังเวลา `dt`; `?peek=1` ได้แค่ id ล่าสุด (ป้ายยังไม่อ่าน) |
| POST | `/api/v1/chat` | `{ text, cid? }` → 201; 400 `bad_text`; 403 `muted`/`locked`/`no_profile`; 429 `rate_limited`/`repeat` (+`retry-after`) |
| POST | `/api/v1/chat/report` | `{ id, reason? }` → รายงานหนึ่งครั้งต่อข้อความต่อคน, 10 ครั้ง/ชม. |

คำสั่ง (`server/src/commands.ts`, args ทุกตัวมี schema):

| กลุ่ม | คำสั่ง |
|---|---|
| อัญเชิญ / หิน | `summon {n:1\|10}`, `summonStone {family}`, `summonRarityStone {rarity}`, `exchangeStones {give[3], target}` |
| ค่าย | `expandBarracks`, `retire`, `retireMany`, `train`, `heal`, `setFormation {slot, uuid\|null}`, `awaken {uuid, mat}`, `knightLock {uuid, locked}` |
| อุปกรณ์ / โรงตีเหล็ก | `equip`, `unequip`, `autoEquip` (ระหว่างปีนได้เฉพาะแคมป์/จุดพัก/ร้าน), `enhance {itemId, charm?}` (ตีบวก: เซิร์ฟเวอร์สุ่มผลเอง ดู docs/REFINE_DESIGN_TH.md), `salvage`, `salvageMany`, `fuse {mainId, a, b}` |
| ชะตา / สกิล / วิจัย | `learn {uuid, node}`, `respec`, `skillUpgrade`, `skillPick`, `skillReset`, `research {id}` |
| หอคอย | `startRun {base}`, `chooseNode {idx}`, `shopBuy {which}`, `closeShop`, `leaveShop`, `eventChoose {idx}`, `closeEvent`, `retreat {useSeal}`, `battleFinish {claim}`, `closeRun`, `sweepRun {base}` (กวาดชั้น, `server/src/sweep.ts`) |
| ภารกิจ | `questAccept`, `questAbandon`, `questTask`, `questChest`, `questClaim`, `questStart {writId, sheet}`, `questFinish {claim}`, `questDrop` |
| ลานฝึก | `trainSheet`, `sparStart`, `trialStart`, `trainingFinish {claim}`, `trainingDrop` |
| อารีน่า (`server/src/arena.ts`) | `arenaHome`, `arenaRename`, `arenaDefence {sheet\|null}`, `arenaOpponents {refresh?}`, `arenaStart {opp\|revenge, sheet}`, `arenaFinish {id, claim?}`, `arenaDaily`, `arenaSeason`, `arenaShop {id, family?}`, `arenaBoard`, `arenaLog`, `arenaReplay {id}` |

อารีน่า: `arenaStart` หักตั๋ว ออก seed จาก CSPRNG และเก็บ snapshot ทั้งสองฝั่ง; `arenaFinish` จำลองซ้ำจากของที่เก็บไว้ (ขั้น `pre`) แล้วลงผลจากผลของเซิร์ฟเวอร์เท่านั้น
(claim ไม่ตรง → `battle_mismatch`, เร็วเกิน → `battle_too_fast`); นัดค้างเกิน 15 นาทีนับแพ้; คู่เดิมไม่เกิน 2 ครั้ง/วัน; ขึ้นฤดูกาลแบบ lazy ใน transaction ของคำสั่งแรกของฤดูกาลใหม่;
หลายคนท้าผู้ป้องกันคนเดียวพร้อมกันได้ (คิดจากคะแนนตอนเริ่ม บวกเข้าคะแนนปัจจุบัน) — งานสำรองรายวันเรียก `arenaHousekeeping` (ปิดนัดค้าง ลบนัดเก่ากว่า 35 วัน และ snapshot ที่ไม่มีใครใช้)

ระหว่างการต่อสู้ค้าง ส่งได้แค่คำสั่งจบการต่อสู้นั้น; ระหว่างปีนหอคอย ส่งได้เฉพาะคำสั่งของหน้าปีน (`DURING_RUN`)

กวาดชั้น (`sweepRun {base}`): เซิร์ฟเวอร์เล่นทั้งช่วงเองด้วยฟังก์ชันเกมชุดเดียวกับการปีนปกติ (`game/src/game/sweep.ts`) — ไม่มีผลการต่อสู้จากไคลเอนต์เลย
ขั้น `pre` (นอก transaction) จำลองทุกศึกบน worker pool ด้วยสำเนาของโปรไฟล์และ RNG ใหม่จาก CSPRNG; ใน transaction เล่นซ้ำด้วย RNG เดียวกัน
แล้วใช้ผลที่จำลองไว้ (จับคู่ด้วย hash ของสถานะเริ่ม) — ถ้าไม่ตรง (เช่นมีคำสั่งอื่นแทรก) จำลองใหม่ในที่ ledger note บอก `cached=`/`inline=`
ปฏิเสธ: ช่วงที่ยังไม่พิชิต, base ไม่ใช่ทวีคูณ 10, ระหว่างปีน (`impossible_sequence`), แถบพลังไม่เขียว, วันละ 10 ครั้ง, เว้น 20 วินาที (นาฬิกาเซิร์ฟเวอร์) —
คำขอที่ถูกปฏิเสธไม่ใช้ CPU จำลองเลย; Idempotency-Key ซ้ำได้คำตอบเดิมไม่จ่ายซ้ำ. วัดแล้ว (`npm run bench`): ศึกละ ~11 ms (p95 27 ms), ทั้งช่วง 8 ศึก 73–147 ms (สูงสุด 226 ms) บน 1 คอร์

## 6. ตรวจผลการต่อสู้

- การต่อสู้เป็นออโต้ล้วน (UI ไม่เคยเรียก `applySkillNow`) จึง **ไม่มี input จากผู้เล่น**: เซิร์ฟเวอร์สร้างสถานะเริ่ม (ตอน `chooseNode`/`questStart`/…),
  ไคลเอนต์เล่นให้ดู แล้วส่ง `claim = { result, time, units[{id,hp,alive}] }`
- เซิร์ฟเวอร์รัน `tick`/`questTick` จากสถานะเริ่มที่ตัวเองเก็บไว้จนจบ (`verify.ts`) แล้ว **จ่ายรางวัลจากผลของตัวเองเท่านั้น**
  claim ใช้แค่เทียบ: ไม่ตรง → สัญญาณ `battle_mismatch` (+ note ใน ledger); ส่งผลเร็วกว่าเวลาเกม÷4 (ความเร็วสูงสุด) → `battle_too_fast`
- `questDrop` (ทิ้งการต่อสู้) ออนไลน์ถูกคิดผลเหมือนสู้จบ — ทิ้งเพื่อหนีผลแพ้ไม่ได้

**ต้นทุน CPU** (`npm run bench`, เครื่อง dev 1 core, ต่อการต่อสู้หนึ่งครั้ง):

| ชนิด | median | p95 | max | เวลาเกม (median) |
|---|---|---|---|---|
| หอคอยปกติ | 40 ms | 112 ms | 120 ms | 17.8 s |
| บอสหอคอย | 67 ms | 124 ms | 142 ms | 27.2 s |
| ภารกิจ | 63 ms | 536 ms | 536 ms | 27.3 s |
| อารีน่า (วัดภายหลัง, 5 ช่วงคะแนน) | 66 ms | 197 ms | 331 ms | 48.4 s |

(การวัดครั้งเพิ่มอารีน่าบนเครื่องเดียวกันได้หอคอยปกติ 22 ms, บอส 34 ms, ภารกิจ 38 ms — เครื่องวัดแกว่งได้ ดูสัดส่วนมากกว่าตัวเลข:
นัดอารีน่าหนักราว 2–3 เท่าของการต่อสู้หอคอย แต่ผู้เล่นมีตั๋วแค่ 5–10 นัด/วัน)

เฉลี่ย ~71 ms → ~14 การตรวจ/วินาที/คอร์ — หนักเกินจะทำบน event loop จึงใช้ **worker pool** (`pool.ts`: `VERIFY_WORKERS`=1, คิวสูงสุด 200,
timeout 5 s ต่องาน, worker ค้างถูกแทนที่, คิวเต็ม → 503 `busy` + `retry-after`)

**ความจุ VPS 2 vCPU** (ประมาณ): worker 1 ตัว ≈ 14 การต่อสู้/วินาที; ผู้เล่นที่ตีหอคอยต่อเนื่องจบการต่อสู้ราว 1 ครั้ง/25 วินาที
→ ~350 คนที่ "กำลังสู้พร้อมกัน" ต่อ 1 worker; ผู้เล่นออนไลน์ส่วนใหญ่ไม่ได้อยู่ในการต่อสู้ตลอด → **ราว 1,000 คนออนไลน์พร้อมกัน** ด้วย worker 1 ตัว
(อีกคอร์เหลือให้ HTTP + SQLite); ตั้ง `VERIFY_WORKERS=2` ได้ถ้า CPU ของ main thread ว่าง (~500–600 คนสู้พร้อมกัน)
— vCPU ของ VPS อาจช้ากว่าเครื่องวัด 1.5–2 เท่า ควรรัน `npm run bench` บนเครื่องจริงก่อนเปิด

## 7. ย้ายเซฟในเครื่องขึ้นออนไลน์ (ครั้งเดียว)

1. ตรวจรูปร่าง (validator ขั้น 1)
2. กฎแข็ง: คลาส/ไอเทม/affix ที่ไม่มีในเกม, ค่าสเตตัสนอกช่วงสุ่ม, เลเวลเกินเพดาน, ของใส่สองคน, อ้างอิงเสีย, คีย์ `__proto__` ฯลฯ → ปฏิเสธ
3. เพดานตามความคืบหน้า (`importCaps`: ชั้นสูงสุด F, จำนวนรอบ R) เช่น gold ≤ 20,000 + (R+1)×รายได้ต่อรอบ×3, Soul Crystal ≤ 20+3F+2R,
   tier ไอเทม ≤ ตามชั้น, เลเวล ≤ 2F+25 — เผื่อลิงก์ของขวัญทดสอบแล้ว
4. สถานะที่ตรวจไม่ได้: กำลังปีน/กำลังสู้ → ปฏิเสธ (ให้จบก่อน); ใบภารกิจที่สำเร็จแต่ยังไม่เปิดผนึก → ปฏิเสธ (เปิดก่อน); ใบภารกิจอื่นที่ถืออยู่ → ทิ้งและแจ้ง
5. เปลี่ยน seed ลับ + RNG ใหม่; บันทึกลายนิ้วมือ (seed เดิม, ค่าสุ่มของอัศวิน) กันย้ายเซฟเดียวซ้ำ; ledger แถว `import` (+ note)

เซฟในเครื่องยังอยู่ที่ `fateknight_profile_v1` เป็นโปรไฟล์ออฟไลน์แยก; โปรไฟล์ออนไลน์อยู่ที่ `fateknight_online_v1` (แค่แคชของมุมมองเซิร์ฟเวอร์)

## 8. โหมดออนไลน์ฝั่งเกม (`game/src/net`)

**เบต้าปิด = ออนไลน์ล้วน**: ถ้ามี API (`VITE_API_BASE` หรือ `<meta name="fk-api">`) เกมเล่นได้เฉพาะบนโปรไฟล์ที่เซิร์ฟเวอร์เป็นเจ้าของ
ไม่มีเล่นเซฟในเครื่อง ไม่มี fallback ออฟไลน์ และไคลเอนต์ไม่เรียก `PUT /save` อีก (stage 1 `Cloud` ยังอยู่ในโค้ดและเทสต์ แต่เกมไม่สร้างมัน)
บิลด์ที่ไม่มี API (Cloudflare Pages / ฐานของเวอร์ชัน Steam) เล่นออฟไลน์เหมือนเดิมทุกอย่าง

- ตอนเปิดเกม (`decideBoot`): ไม่มี token → สร้างบัญชีผู้เล่นรับเชิญ; `/me` บอกว่ามีโปรไฟล์ออนไลน์ → โหลด `/state`;
  ไม่มีโปรไฟล์และเครื่องนี้ไม่มีเซฟ → `/state/new` ทันที; ไม่มีโปรไฟล์แต่เครื่องมีเซฟ (`fateknight_profile_v1`) → หน้าจอเลือกแบบบล็อก
  "เริ่มใหม่บนออนไลน์" / "ย้ายเซฟนี้ขึ้นออนไลน์" (ปุ่มหลังโชว์เมื่อ `/me.mode.allowImport` เป็น true เท่านั้น); เซฟในเครื่องไม่ถูกแตะ
- ต่อเซิร์ฟเวอร์ไม่ได้ / เซสชันใช้ไม่ได้ / เซิร์ฟเวอร์ตอบผิดพลาด → หน้าจอเต็มบล็อก (ปุ่ม "ลองใหม่" = โหลดหน้าใหม่) เกมไม่เริ่ม
- ระหว่างเล่นขาดการเชื่อมต่อ: แถบ "ขาดการเชื่อมต่อ" + ชิปสถานะ; `Authority` ถามเซิร์ฟเวอร์ซ้ำทุก ~4 วินาที (resync) เมื่อตอบแล้วโปรไฟล์ของเซิร์ฟเวอร์กลับมาที่หน้าจอเอง;
  หน้าที่ว่างตรวจด้วย `GET /health` ทุก 20 วินาที; เซสชันหมดอายุ (401) → หน้าจอบล็อกเหมือนตอนเปิดเกม
- `App.exec(cmd, args, local, then)`: ออฟไลน์รัน `local()` ทันทีเหมือนเดิม; ออนไลน์ส่งคำสั่งแล้ว patch โปรไฟล์ **แบบคงตัวอ้างอิงเดิม**; ส่งทีละคำสั่ง; คำตอบหายระหว่างทาง → ลองซ้ำด้วย key เดิม
- **ตัวกันพลาด (guard)**: ทุกครั้งที่เกมบันทึก (และทันทีที่คำสั่งจบ) ถ้าโปรไฟล์ในเครื่องต่างจากของเซิร์ฟเวอร์โดยไม่มีคำสั่งรองรับ → ย้อนกลับ ("ส่วนนี้ยังไม่เปิดในโหมดออนไลน์ — ยกเลิกการเปลี่ยนแปลงแล้ว")
- ทุกหน้าจอที่เปลี่ยนโปรไฟล์ผ่านเซิร์ฟเวอร์แล้ว รวมถึง อัปสกิล/เลือกสาขา/รีเซ็ตสกิล (`skillUpgrade`/`skillPick`/`skillReset`), ตื่นพลัง (`awaken`),
  แลกหินตระกูล (`exchangeStones`), ลานฝึกทั้งแท็บ (`trainSheet`/`sparStart`/`trialStart`/`trainingFinish`) และปุ่มล็อกอัศวิน (`knightLock`, คำสั่งใหม่)
  เทสต์ `game/tests/onlineRouting.test.ts` ตรวจว่าทุกการเรียกฟังก์ชันที่เปลี่ยนโปรไฟล์ใน `ui/` อยู่ในรูป thunk ของ `exec`
- ปุ่ม "เริ่มเกมใหม่" ซ่อนในโหมดออนไลน์; ลิงก์ `?gift=` และ `__app.towerStage`/`tourneyWarp` ไม่แตะโปรไฟล์ออนไลน์; `window.__app`/`__fk` ไม่เปิดในบิลด์เซิร์ฟเวอร์ที่ไม่ใช่ `VITE_TESTER`
- ฝั่งเซิร์ฟเวอร์: env `ONLINE_ONLY` (ค่าเริ่มต้นเปิดใน production) ทำให้ `PUT /save` ตอบ 403 `online_only`; `GET /me` เพิ่ม `mode: { onlineOnly, allowImport }`

## 9. ดูแลระบบ

- `npm run admin -- ban <id> "<เหตุผล>" [--ip]`, `unban`, `ban-ip <hash>`, `unban-ip`, `account <id>`, `ledger <id> [n]`, `signals [--account] [--kind] [--hours] [--limit]`
- แชท: `chat-mute <id> <นาที> "<เหตุผล>"`, `chat-unmute <id>`, `chat-delete <message-id> [--all]` (`--all` = ทุกข้อความของคนนั้นใน 24 ชม.; ไคลเอนต์ลบออกจากจอในรอบ poll ถัดไป),
  `chat-reports [--hours H] [--limit N]` (รายงานพร้อมสำเนาข้อความ), `chat-log <id> [n]`; แบนบัญชี (`ban`) ปิดแชทไปด้วยเพราะทุก route ใช้ `requireAccount`
- งานสำรองรายวัน (`backup --prune`) และงานทุก 15 นาทีในเซิร์ฟเวอร์เรียก `socialHousekeeping`: เก็บแชท 500 ข้อความล่าสุดและไม่เกิน 7 วัน, รายงาน 30 วัน, ลบการปิดแชทที่หมดเวลา
  บน VPS: `sudo fateknight-admin …` (ติดตั้งโดย `deploy/install.sh`, รันเป็นผู้ใช้แอป, ไม่ต้องใช้ secret)
- แบน = ปิดทุก session + ปฏิเสธบัญชี (403); `--ip` แบน IP hash ที่สร้างบัญชีด้วย (ทุก `/api/*` ยกเว้น health → 403)
- สำรองข้อมูล: `dist/backup.js` ทุกคืนผ่าน systemd timer (มีอยู่แล้ว) + ก่อนทุก deploy; health endpoint มีสถิติคิวตรวจการต่อสู้
- log เป็น JSON (pino): ทุกคำสั่งมี `{ account, cmd, status, ok, rev, replay, ms }`

## 10. สัญญาณผิดปกติ (บันทึกอย่างเดียว ไม่ลงโทษอัตโนมัติ)

`battle_mismatch`, `battle_too_fast`, `impossible_sequence`, `bad_args`, `idempotency_conflict`, `out_of_sync`, `flood` (เกิน rate ต่อบัญชี),
`rate_limited` (เกิน rate ต่อ IP), `accounts_per_ip` (> `SIGNAL_ACCOUNTS_PER_IP_DAY`=5 บัญชีใหม่/24 ชม./IP hash), `import_rejected`, `import_soft`
— ดูด้วย `fateknight-admin signals`; IP เก็บเป็น HMAC (ไม่เก็บ IP ดิบ)

## 11. Escrow (พื้นฐานของตลาดและกระดานจ้าง — ยังไม่สร้างสองระบบนี้)

`server/src/escrow.ts`:
- `hold(account, { res, items, stones, rarityStones }, ref)` — ย้ายของออกจากโปรไฟล์ไปพักใน `holds` (ไอเทมที่สวมอยู่/ซ้ำ/ไม่มีจริง → ปฏิเสธ)
- `release(holdId)` — คืนเจ้าของ; `transfer(holdId, to, { feePct ≤ 50% })` — ให้ผู้รับ, ค่าธรรมเนียมเข้า `sinks`
- ไอเทมที่ย้ายได้ id ใหม่ในโปรไฟล์ผู้รับ; ทุกขั้นเป็น transaction เดียว, bump `rev` ของโปรไฟล์ที่เกี่ยว (ไคลเอนต์ที่เปิดอยู่จะได้ 409 → ซิงก์), ledger `hold`/`release`/`transfer_out`/`transfer_in`
- property test 3,000 ขั้นสุ่ม: เงิน/ของรวม (โปรไฟล์ + hold ที่เปิด + sink) คงที่เสมอ ไม่เกิดและไม่หาย

**ตลาด (ในอนาคต):** ลงขาย = `hold(ผู้ขาย, {items:[id]}, 'mkt:<listing>')`; ซื้อ = ใน transaction เดียว `hold(ผู้ซื้อ, {res:{gold:ราคา}})`
→ `transfer(holdของ → ผู้ซื้อ)` + `transfer(holdเงิน → ผู้ขาย, feePct)`; ยกเลิก/หมดอายุ = `release`
**กระดานจ้าง:** ผู้จ้างโพสต์งาน = `hold(ผู้จ้าง, รางวัล, 'hire:<job>')`; ทหารรับจ้างชนะการต่อสู้ภารกิจที่ **เซิร์ฟเวอร์ตรวจแล้ว**
(`Q.startQuest(owner, fighter, …)` รองรับเจ้าของ ≠ ผู้สู้อยู่แล้ว) → `transfer(hold → ทหารรับจ้าง, ค่าธรรมเนียม)`; หมดเวลา/ล้มเหลว → `release`

## 12. แผนย้ายผู้เล่น

1. **deploy เซิร์ฟเวอร์นี้** (migration v2 รันเองตอนสตาร์ต; ข้อมูลขั้น 1 ไม่ถูกแตะ) — ผู้เล่นเดิมยังเป็นขั้น 1 ตามปกติ
2. **เปิดให้เลือก**: ปุ่ม "ย้ายเซฟนี้ขึ้นออนไลน์" ในหน้าต่างออนไลน์; รัน `npm run bench` บน VPS; เฝ้าดู `signals` + `import_rejected` 1–2 สัปดาห์ ปรับ `importCaps` ถ้าคนจริงโดนปฏิเสธ
3. ต่อ UI ที่เหลือ (ข้อ 8 TODO) แล้ว **ทำให้ออนไลน์เป็นค่าเริ่มต้น** ของบัญชีใหม่ (`/state/new` ตอนสร้าง guest)
4. เมื่อมีของที่มีมูลค่า (อันดับมีรางวัล, ตลาด, เงินจริง) — **ให้สิทธิ์เฉพาะโปรไฟล์ออนไลน์**; ขั้น 1 เหลือไว้เป็นแค่สำรองเซฟออฟไลน์
5. ปิด PUT `/save` สำหรับบัญชีใหม่เมื่อทุกคนย้ายแล้ว

## 13. ความเสี่ยงที่ยังเปิดอยู่

- **เวอร์ชันกฎ**: ไคลเอนต์และเซิร์ฟเวอร์ต้องเป็น build เดียวกัน (sim ต่างกัน → `battle_mismatch` เป็นสัญญาณเท็จ แต่ **รางวัลยังถูกต้อง** เพราะจ่ายตามเซิร์ฟเวอร์);
  ยังไม่มี `simVersion` ใน `/state` ให้ไคลเอนต์เก่าบังคับโหลดใหม่
- **ผลการต่อสู้รู้ก่อนดูจบได้**: ไคลเอนต์ได้สถานะเริ่ม (รวม RNG ของการต่อสู้) จึงจำลองล่วงหน้าได้ — แต่ไม่มีผลเพราะการต่อสู้ไม่มีทางเลือกระหว่างสู้ และ `questDrop` ถูกคิดผลเหมือนสู้จบ;
  ทว่า `retreat` ก่อนรายงานผลไม่ได้ (คำสั่งอื่นถูกล็อกระหว่างการต่อสู้) — ถ้าเพิ่มตัวเลือกกลางการต่อสู้ในอนาคต ต้องออกแบบใหม่
- โปรไฟล์เป็น JSON ก้อนเดียว: เขียนทั้งก้อนทุกคำสั่ง (~ไม่กี่สิบ–ร้อย KB) — พอสำหรับหลักพันคน; ใหญ่กว่านั้นค่อยแยกตาราง
- ลำดับเวลาการรีเฟรชกระดานภารกิจอิงนาฬิกาเซิร์ฟเวอร์; นาฬิกาเครื่องที่เพี้ยนทำให้กระดานในเครื่องต่างได้ (guard ซิงก์ให้)
- ทดสอบบน VPS จริงไม่ได้ในงานนี้ (systemd, Caddy, worker thread ภายใต้ hardening, ความเร็ว vCPU) — ต้องลองหลัง deploy ครั้งแรก
