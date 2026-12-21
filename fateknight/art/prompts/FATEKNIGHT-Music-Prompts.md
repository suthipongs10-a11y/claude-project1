# FATEKNIGHT — Prompt สร้างเพลงประกอบ (21 ธ.ค. 2026)

แนวที่เจ้าของสั่ง: **ร็อกหนัก ๆ มัน ๆ สไตล์ Knight Fighter ต้นแบบอัศวินยุโรป** ทั้งหน้าแรกและในเกม

## วิธีใช้

1. นำ prompt ไปวางในเครื่องมือสร้างเพลง (Suno, Udio หรือเครื่องมืออื่นที่ให้สิทธิ์ใช้เชิงพาณิชย์) เลือกโหมด **Instrumental** (ไม่มีเสียงร้อง)
2. สร้างหลายรอบแล้วเลือกรอบที่ท่อนต้นกับท่อนท้ายต่อกันได้ เพราะเกมเล่นวนซ้ำ
3. ส่งออกเป็น **MP3 สเตอริโอ 44.1 kHz 160–192 kbps** ตัดความเงียบหัวท้ายออก ความดังประมาณ -14 LUFS ทุกเพลงให้ดังเท่ากัน
4. ตั้งชื่อไฟล์ตามตาราง แล้วส่งไฟล์มาในแชต (หรือวางที่ `fateknight/game/public/assets/music/`) เกมจะเล่นไฟล์นั้นแทนเสียงสังเคราะห์เองโดยไม่ต้องแก้โค้ด เพลงไหนยังไม่มีไฟล์ เกมใช้เสียงสังเคราะห์เดิมไปก่อน

| ไฟล์ | ใช้ที่ | ยาว | จังหวะ |
|---|---|---|---|
| `title.mp3` | หน้าแรก | 90–120 วินาที | 150 BPM |
| `hub.mp3` | ป้อมอัศวิน / เมนู / อัญเชิญ | 120–180 วินาที | 90 BPM |
| `battle.mp3` | การต่อสู้ทั่วไป | 90–120 วินาที | 165 BPM |
| `boss.mp3` | สู้บอส | 120–150 วินาที | 180 BPM |

ข้อห้าม: ห้ามใส่ชื่อวง ชื่อเพลง หรือชื่อเกมอื่นใน prompt (เอาแค่แนว) และเก็บหลักฐานสิทธิ์การใช้งานของเครื่องมือไว้ เมื่อไฟล์เข้าเกมแล้วต้องเพิ่มบรรทัดใน `fateknight/CREDITS.md`

## 1. `title.mp3` — หน้าแรก (เพลงธีมหลัก)

```
Epic heavy power metal instrumental, main theme for a dark-fantasy European knight game. 150 BPM, D minor.
Opens with 8 seconds of a lone church bell and a low male monastic choir drone, then explodes into galloping
palm-muted rhythm guitars, double-kick drums and a soaring twin lead-guitar melody that is heroic and easy to
hum. Layer a big symphonic orchestra: French horns and trumpets carrying a medieval fanfare, staccato strings,
timpani and war drums, a Latin-style male choir shouting wordless "ah" chords on the downbeats. Middle section:
a short harpsichord and lute passage in a medieval Dorian mode, then a fast neoclassical guitar solo, then the
main melody returns one key higher with full choir. Mood: crusader knights marching to a cursed tower, proud,
aggressive, triumphant, not sad. Thick modern production, tight low end, wide guitars, no vocals, no lyrics,
no spoken words. Ends on the same riff it starts with so it loops seamlessly.
```

Style tags สั้น (สำหรับช่อง style): `epic power metal, symphonic metal, medieval, knightly fanfare, galloping riffs, double kick, twin lead guitars, male choir, orchestral, heroic, instrumental, 150 bpm, D minor`

## 2. `hub.mp3` — ป้อมอัศวิน / เมนู

```
Mid-tempo medieval hard rock instrumental for a knights' fortress hub screen. 90 BPM, E minor. A steady,
confident groove the player can listen to for a long time: clean and lightly overdriven electric guitar
arpeggios, warm bass, a relaxed half-time rock drum beat with tambourine. Medieval colours on top: lute or
nylon guitar, hurdy-gurdy drone, a wooden flute or recorder carrying a calm, noble folk melody, soft French
horns and a quiet male choir pad in the background. Every 16 bars the guitars open up into heavier power
chords for 4 bars, then fall back. Mood: torch-lit castle hall, banners, knights resting and sharpening
swords before the climb, proud and warm, a little mysterious. No solos that demand attention, no big drops,
no vocals, no lyrics. Even loudness from start to end, loops seamlessly.
```

Style tags: `medieval rock, folk metal ballad, hard rock, lute, hurdy-gurdy, flute, soft choir, castle tavern, noble, calm groove, instrumental, 90 bpm, E minor`

## 3. `battle.mp3` — การต่อสู้ทั่วไป

```
Fast aggressive heavy metal battle theme, instrumental, for turn-based knight combat. 165 BPM, E minor.
Starts immediately with no intro: tight thrash-style down-picked riffs, galloping triplets, double-kick drums,
punchy bass. A short, sharp lead-guitar hook repeats every 8 bars so the track has an identity. Orchestral
hits, brass stabs and war drums accent the riff changes, a male choir shouts on the big hits. A brief
half-time breakdown with heavy chugs and timpani in the middle, then back to full speed. Mood: swords
clashing, shields, a cavalry charge, relentless and fun, adrenaline, not horror. Dry, punchy mix that leaves
room for sword and spell sound effects. No vocals, no lyrics, no long fade. Loops seamlessly.
```

Style tags: `heavy metal, thrash, power metal, battle music, galloping riffs, double kick, orchestral hits, war drums, choir shouts, aggressive, energetic, instrumental, 165 bpm, E minor`

## 4. `boss.mp3` — สู้บอส

```
Dark symphonic metal boss battle theme, instrumental. 180 BPM, C minor. Opens with 6 seconds of a huge pipe
organ chord, tolling bell and a full Latin-style mixed choir, then slams into low-tuned seven-string guitar
riffs, blast-beat and double-kick drums, and a menacing orchestra: low brass, tremolo strings, timpani
rolls. The choir sings wordless, dramatic "ah" and "oh" phrases like a requiem over the riffs. Second half:
a desperate, heroic lead-guitar melody fights back against the dark theme, with a fast neoclassical solo and
a key change upward for the final section. Mood: a knight order facing a fallen king at the top of a cursed
gothic tower under a blood-red eclipse, huge, dangerous, epic, heroic at the end. No vocals with words, no
lyrics, no spoken voice. Loops seamlessly.
```

Style tags: `symphonic metal, dark power metal, boss battle, pipe organ, epic choir, seven-string riffs, blast beats, neoclassical lead guitar, gothic, apocalyptic, instrumental, 180 bpm, C minor`

## 5. เพลงเสริม (ต่อเข้าเกมแล้ว 21 ธ.ค.: `summon.mp3` หน้าอัญเชิญ, `victory.mp3` / `defeat.mp3` เล่นครั้งเดียวตอนจบศึก ไม่เกิน 35 วินาที)

**ชนะ (`victory.mp3`, 8–12 วินาที ไม่วน)**
```
Short triumphant power metal victory fanfare, instrumental, 10 seconds. Brass fanfare and twin lead guitars
play a rising heroic phrase over one big drum fill, male choir on the final chord, ends on a held major chord
with a cymbal crash and a church bell. No vocals. Clean ending, no fade.
```

**แพ้ (`defeat.mp3`, 8–12 วินาที ไม่วน)**
```
Short solemn defeat sting, instrumental, 10 seconds. A slow, heavy, distorted guitar chord descends in a minor
key with a tolling funeral bell, low male choir and a single mournful cello line, ending on a dark sustained
chord. No vocals. Clean ending, no fade.
```

**อัญเชิญ (`summon.mp3`, วนได้ 60 วินาที)**
```
Mystical medieval rock instrumental for a summoning altar, 100 BPM, A minor. Shimmering clean guitar
arpeggios with delay, church organ pad, soft female and male choir, harp glissandos and bell chimes, a slow
tom-drum pulse that builds tension every 8 bars with rising strings, never fully releasing. Sacred,
suspenseful, hopeful. No vocals with words. Loops seamlessly.
```
