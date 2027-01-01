// The roads of the greater forms: every class of level 50 and more may go one of two (a mage: one of five) ways. A way is six skills that
// build on each other and a kind of weapon that suits it. Numbers and words only, like jobs.js: a server can run the same file.
//
// A way b (1, 2, ... in the order of its class) has the skills  x{b}1 always at work, x{b}2 a blow, x{b}3 a blessing for a while, x{b}4 the
// second blow, x{b}5 the great one, x{b}6 the last secret from level 100 on. They stand in the tree of their class beside s1 ... m4.
//
// A weapon of a way (wares.js: way, step 1..5) makes the skills of its way stronger and its passive skill reach further. Every other weapon of
// the class can be used with every way just the same, only without that.

/** level, highest rank and what it asks for. top: a rank more every five levels, and only one way is walked to its end */
export const SHAPE = [{ lv: 50, max: 10, passive: true }, { lv: 50, max: 10 }, { lv: 60, max: 5, buff: true }, { lv: 70, max: 10 }, { lv: 80, max: 10, big: true }, { lv: 100, max: 5, top: true }];
export const STEPS = 5, STEP_LV = [0, 50, 65, 80, 95, 110], STEP_ATK = [0, 100, 132, 163, 194, 226], ENDS = 5 /* levels between two ranks of the last skill */, DEEP = 40 /* points in a way before its last skill opens */;
/** how much stronger the skills of a way are with a weapon of that way, what each rank of its passive adds to them, and each point of its second attribute */
export const SUITS = 0.18, SECOND = 0.0035;

// one skill: name, say (what it does), hit x times and end (shares of the attack power), cd, sp,
// grow = { what: [at rank 1, at the highest rank] }: whatever else grows, read with val(); tell(v) = the same in words
const pc = v => `${Math.round(v * 1000) / 10}%`, k = (name, say, o) => ({ name, say, ...o });
const w = (id, name, tool, st, role, from, honor, css, sk, arms) => ({ id, name, tool, st, role, from, honor, css, sk, arms });
/** the first of every way: deep = what a rank adds to the skills of the way, per = what it gives always (in the terms of stats()), held = more of that while a weapon of the way is in the hand */
const deep = (name, say, o) => k(name, say, { deep: 0.02, ...o });

export const WAYS = {
  knight: [
    w('great', 'สายดาบใหญ่', 'ดาบใหญ่สองมือ', ['str', 'agi'], 'บุกแหลก ตีแรงเป็นวงกว้าง', 's1', 'ขุนศึกผ่าสวรรค์', '#ff9d6a', [
      deep('ชำนาญดาบใหญ่', 'ท่าของสายดาบใหญ่แรงขึ้น ถือดาบใหญ่แล้วฟันธรรมดาก็แรงขึ้นด้วย'),
      k('ผ่าขุนเขา', 'ฟันลงหนึ่งครั้งหนัก ๆ แผ่นดินแตก เกราะเป้าหมายแตกด้วย', { hit: 4.4, cd: 5, sp: 28, grow: { crack: [0.10, 0.20], t: [6, 6] }, tell: v => `เกราะแตก รับดาเมจเพิ่ม ${pc(v.crack)} นาน ${v.t} วินาที` }),
      k('เลือดนักรบ', 'ปลุกเลือดนักรบ ตีแรงขึ้นมาก แลกกับรับดาเมจเพิ่ม', { cd: 40, sp: 45, grow: { might: [0.15, 0.27], t: [20, 20] }, tell: v => `ตีแรงขึ้น ${pc(v.might)} รับดาเมจเพิ่ม 10% นาน ${v.t} วินาที` }),
      k('ดาบพายุหมุน', 'หมุนดาบใหญ่ฟันต่อเนื่อง 3 วินาที เดินไปด้วยได้', { hit: 0.85, times: 12, cd: 12, sp: 44 }),
      k('พิพากษาดาบยักษ์', 'ง้างหนึ่งจังหวะ แล้วฟันแนวยาว 12 เมตร', { hit: 15, cd: 20, sp: 62 }),
      k('ดาบผ่าสวรรค์', 'ดาบแสงยักษ์ผ่าลงครั้งเดียวทั้งลาน บอสเสียหลัก', { hit: 34, cd: 80, sp: 95, grow: { daze: [1.2, 2] }, tell: v => `บอสเสียหลัก ${v.daze} วินาที` }),
    ], [['มหาดาบผาเหล็ก', null, 0, '#e6f0ff'], ['ดาบใหญ่กรามพยัคฆ์', 'storm', 1, '#b78cff'], ['ดาบใหญ่เกล็ดราตรี', 'shadow', 1, '#ee84e4'], ['ดาบใหญ่สันหลังมังกรอัฐิ', 'frost', 1, '#8fdcff'], ['มหาดาบผ่าสวรรค์', 'holy', 1, '#ffd76a']]),
    w('shield', 'สายดาบกับโล่', 'ดาบมือเดียวกับโล่', ['str', 'vit'], 'แนวหน้า รับแทนเพื่อน', 's2', 'ปราการนิรันดร์', '#8fc8ff', [
      deep('ชำนาญโล่', 'ท่าของสายโล่แรงขึ้น และรับดาเมจน้อยลง ถือดาบกับโล่แล้วยิ่งกันได้มากขึ้น', { per: { def: 0.007 }, held: { def: 0.008 } }),
      k('กระแทกโล่', 'พุ่งกระแทก ศัตรูมึนแล้วหันมาตีเรา', { hit: 3.8, cd: 5.5, sp: 26, grow: { stun: [1, 1.8] }, tell: v => `มึน ${v.stun} วินาที` }),
      k('ประกาศศึก', 'มอนสเตอร์รอบตัวหันมาหาเรา ทั้งปาร์ตี้รับดาเมจน้อยลง', { cd: 30, sp: 42, grow: { def: [0.08, 0.16], t: [15, 15] }, tell: v => `ปาร์ตี้รับดาเมจ -${pc(v.def)} นาน ${v.t} วินาที` }),
      k('กำแพงอัศวิน', 'ตั้งกำแพงแสงตรงหน้า กันกระสุนให้คนข้างหลัง แล้วพุ่งชนศัตรู', { hit: 7.5, cd: 13, sp: 40, grow: { t: [4, 6] }, tell: v => `กำแพงอยู่ ${v.t} วินาที` }),
      k('โล่ดาวตก', 'ขว้างโล่เด้งใส่ศัตรูหกครั้งแล้วกลับเข้ามือ', { hit: 2.7, times: 6, cd: 18, sp: 56 }),
      k('ป้อมปราการนิรันดร์', 'ทั้งปาร์ตี้ HP ไม่หมดลงชั่วขณะ จบแล้วระเบิดดาเมจที่รับไว้คืน', { hit: 22, cd: 90, sp: 95, grow: { t: [4, 6] }, tell: v => `HP ไม่หมด ${v.t} วินาที` }),
    ], [['ดาบโล่ราชองครักษ์', null, 0, '#e6f0ff'], ['ดาบโล่เมฆาอัสนี', 'storm', 1, '#b78cff'], ['ดาบโล่กระดองผลึก', 'frost', 1, '#8fdcff'], ['ดาบโล่อัฐิทมิฬ', 'shadow', 1, '#ee84e4'], ['ดาบโล่สุริยันนิรันดร์', 'holy', 1, '#ffd76a']]),
  ],
  mage: [
    w('pyre', 'สายไฟ', 'ไม้เท้าธาตุไฟ', ['int', 'luk'], 'ดาเมจวงกว้างสูงสุด เผาต่อเนื่อง', 's1', 'จักรพรรดิเพลิง', '#ff7a3d', [
      deep('ชำนาญไฟ', 'เวทของสายไฟแรงขึ้น', { deep: 0.022 }),
      k('ลูกไฟระเบิด', 'ลูกไฟพุ่งชนแล้วระเบิด ศัตรูติดไฟ', { hit: 3.6, cd: 4.6, sp: 28, grow: { burn: [0.25, 0.45], t: [5, 5] }, tell: v => `ติดไฟ ${pc(v.burn)} ต่อวินาที นาน ${v.t} วินาที` }),
      k('ใจเพลิง', 'ทุกท่าติดไฟ และติดคริติคอลง่ายขึ้น', { cd: 40, sp: 48, grow: { crit: [0.06, 0.12], might: [0.05, 0.12], burn: [0.2, 0.2], t: [20, 20] }, tell: v => `คริติคอล +${pc(v.crit)} ดาเมจ +${pc(v.might)} ทุกท่าเผาต่อ ${pc(v.burn)} ต่อวินาที นาน ${v.t} วินาที` }),
      k('กำแพงเพลิง', 'กำแพงไฟยาว 8 เมตร ใครอยู่ในไฟโดนเผาตลอด', { hit: 0.8, times: 12, cd: 12, sp: 46 }),
      k('ภูผาไฟปะทุ', 'ภูเขาไฟผุดขึ้นกลางลาน พ่นลาวา 6 วินาที', { hit: 1.15, times: 14, end: 3, cd: 21, sp: 66 }),
      k('สุริยาดับสูญ', 'ดวงอาทิตย์ลูกเล็กลอยลงมา ดูดศัตรูเข้าหาแล้วระเบิด', { hit: 0.8, times: 8, end: 28, cd: 80, sp: 110 }),
    ], [['ไม้เท้าเชื้อเพลิง', 'fire', 0.8, '#ff8b3d'], ['ไม้เท้าโคมมังกรแดง', 'fire', 1, '#ff8b3d'], ['ไม้เท้าปีกผีเสื้อเพลิง', 'fire', 1, '#ff8b3d'], ['ไม้เท้าเตาวิญญาณ', 'fire', 1, '#ff8b3d'], ['คทาสุริยาดับสูญ', 'fire', 1, '#ff8b3d']]),
    w('tide', 'สายน้ำ', 'ไม้เท้าธาตุน้ำแข็ง', ['int', 'dex'], 'คุมสนาม แช่แข็ง ทำให้ช้า', 's2', 'เจ้าสมุทรเหมันต์', '#62c8ff', [
      deep('ชำนาญน้ำ', 'เวทของสายน้ำแรงขึ้น และ SP ฟื้นเร็วขึ้น', { deep: 0.018, per: { regen: 0.03 } }),
      k('หอกน้ำแข็ง', 'หอกน้ำแข็งสามเล่ม โดนแล้วช้าลง', { hit: 1.4, times: 3, cd: 4.6, sp: 26, grow: { t: [2.5, 4.5] }, tell: v => `ช้าลง ${v.t} วินาที` }),
      k('สายธารปัญญา', 'ตัวเองและปาร์ตี้ฟื้น SP เร็วขึ้น', { cd: 40, sp: 40, grow: { regen: [0.8, 1.6], cdr: [0.04, 0.08], t: [20, 20] }, tell: v => `SP ฟื้นเร็วขึ้น ${pc(v.regen)} สกิลรอสั้นลง ${pc(v.cdr)} นาน ${v.t} วินาที` }),
      k('คลื่นยักษ์', 'คลื่นซัดศัตรูทั้งแถวถอยไป', { hit: 7.6, cd: 12, sp: 42 }),
      k('ยุคน้ำแข็ง', 'แช่แข็งทั้งลานแล้วแตกออก บอสช้าลงแทน', { hit: 4, end: 11, cd: 21, sp: 64, grow: { t: [1.8, 2.8] }, tell: v => `แช่แข็ง ${v.t} วินาที` }),
      k('มหาสมุทรเยือกแข็ง', 'ทะเลท่วมลานแล้วแข็งในพริบตา แตกเป็นเสี่ยงพร้อมกัน', { hit: 0.8, times: 6, end: 28, cd: 80, sp: 110 }),
    ], [['ไม้เท้าหยดน้ำค้าง', 'frost', 0.8, '#8fdcff'], ['ไม้เท้าหางมัจฉา', 'frost', 1, '#8fdcff'], ['ไม้เท้าหอยมุกราตรี', 'frost', 1, '#8fdcff'], ['ไม้เท้าสมอเรือผี', 'frost', 1, '#8fdcff'], ['คทามหาสมุทรเยือกแข็ง', 'frost', 1, '#8fdcff']]),
    w('gale', 'สายลม', 'ไม้เท้าธาตุลมหรืออัสนี', ['int', 'agi'], 'ร่ายไว เคลื่อนที่ตลอด', 's3', 'เทพอัสนีจุติ', '#8ff0b4', [
      deep('ชำนาญลม', 'เวทของสายลมแรงขึ้น และร่ายเร็วขึ้น', { deep: 0.015, per: { haste: 0.007 }, held: { haste: 0.004 } }),
      k('ใบมีดลม', 'ใบมีดลมห้าใบ ยิงไปเดินไปได้', { hit: 0.82, times: 5, cd: 3.6, sp: 22 }),
      k('ก้าววายุ', 'วิ่งเร็วและร่ายเร็วขึ้น', { cd: 38, sp: 42, grow: { haste: [0.12, 0.22], speed: [0.15, 0.25], t: [20, 20] }, tell: v => `ร่ายเร็วขึ้น ${pc(v.haste)} วิ่งเร็วขึ้น ${pc(v.speed)} นาน ${v.t} วินาที` }),
      k('สายฟ้าลูกโซ่', 'สายฟ้ากระโดดต่อหกครั้ง', { hit: 2.1, times: 6, cd: 9, sp: 38 }),
      k('มหาพายุหมุน', 'ทอร์นาโดเดินไล่ศัตรูเอง 7 วินาที', { hit: 0.95, times: 17, cd: 20, sp: 62 }),
      k('อัสนีเทพจุติ', 'กลายเป็นสายฟ้า พุ่งผ่านศัตรูทั้งลานในพริบตา', { hit: 2.6, times: 10, end: 9, cd: 78, sp: 105 }),
    ], [['ไม้เท้ากังหันลม', 'wind', 0.8, '#7df0b0'], ['ไม้เท้าขนกระเรียน', 'wind', 1, '#7df0b0'], ['ไม้เท้ากระจกอัสนี', 'storm', 1, '#b78cff'], ['ไม้เท้าลมหายใจวิญญาณ', 'wind', 1, '#7df0b0'], ['คทาเทพอัสนี', 'storm', 1, '#b78cff']]),
    w('terra', 'สายดิน', 'ไม้เท้าธาตุดิน', ['int', 'vit'], 'อึดที่สุดในหมู่นักเวทย์ มีตัวช่วย', 's1', 'ผู้ค้ำทวีป', '#d9a860', [
      deep('ชำนาญดิน', 'เวทของสายดินแรงขึ้น และ HP มากขึ้น', { deep: 0.018, per: { hearts: 0.08 } }),
      k('หนามศิลา', 'หนามหินแทงขึ้นเป็นแนว ศัตรูลอยขึ้น', { hit: 3.9, cd: 5, sp: 27 }),
      k('เกราะศิลา', 'หินหุ้มตัว รับดาเมจแทนจนกว่าจะแตก', { cd: 34, sp: 45, grow: { hearts: [0.8, 1.6], t: [20, 20] }, tell: v => `กันดาเมจได้ ${Math.round(v.hearts * 20)}% ของ HP เริ่มต้น นาน ${v.t} วินาที` }),
      k('ธรณีสะเทือน', 'แผ่นดินไหวรอบตัวสามจังหวะ ศัตรูเซ', { hit: 2.8, times: 3, cd: 12, sp: 42 }),
      k('โกเลมผู้พิทักษ์', 'เรียกโกเลมมายืนรับแทนและทุบศัตรู', { hit: 1.7, times: 9, cd: 28, sp: 64, grow: { hearts: [6, 12], t: [18, 22] }, tell: v => `อยู่ได้ ${v.t} วินาที` }),
      k('ทวีปถล่ม', 'ยกแผ่นดินทั้งผืนขึ้นแล้วทิ้งลงมา', { hit: 34, cd: 80, sp: 110 }),
    ], [['ไม้เท้าศิลาแลง', 'earth', 0.7, '#f0c078'], ['ไม้เท้าอำพันป่าไผ่', 'earth', 1, '#f0c078'], ['ไม้เท้าผลึกถ้ำลึก', 'earth', 1, '#f0c078'], ['ไม้เท้าอัฐิบรรพกาล', 'earth', 1, '#f0c078'], ['คทาแกนทวีป', 'earth', 1, '#f0c078']]),
    w('soul', 'สายวิญญาณ', 'ไม้เท้าธาตุเงา', ['int', 'int'], 'ดูดพลัง ตีเป้าเดียวเจ็บ ใช้ SP เยอะ', 's3', 'ราชันแดนวิญญาณ', '#d69bff', [
      deep('ชำนาญวิญญาณ', 'เวทของสายวิญญาณแรงขึ้น และ SP มากขึ้น', { deep: 0.024, per: { sp: 6 } }),
      k('ดวงวิญญาณไล่ล่า', 'วิญญาณสี่ดวงบินตามเป้าหมายเอง', { hit: 1.2, times: 4, cd: 4.6, sp: 32 }),
      k('พันธะวิญญาณ', 'ดาเมจที่เราทำคืนเป็น HP', { cd: 40, sp: 50, grow: { leech: [0.05, 0.09], might: [0.05, 0.10], t: [15, 15] }, tell: v => `ดูด HP ${pc(v.leech)} ดาเมจ +${pc(v.might)} นาน ${v.t} วินาที` }),
      k('หัตถ์แดนวิญญาณ', 'มือวิญญาณผุดขึ้นรั้งศัตรูไว้', { hit: 1.2, times: 7, cd: 12, sp: 48, grow: { t: [2, 3.2] }, tell: v => `รั้งไว้ ${v.t} วินาที` }),
      k('ขบวนวิญญาณ', 'วิญญาณนับร้อยพุ่งผ่านเป็นแนว', { hit: 1.05, times: 16, cd: 20, sp: 72 }),
      k('ประตูแดนวิญญาณ', 'เปิดประตูยักษ์ ดูดพลังศัตรูทั้งลานมาเป็นของเรา', { hit: 2.4, times: 10, end: 11, cd: 80, sp: 125, grow: { heal: [1.5, 3] }, tell: v => `ฟื้น HP ${Math.round(v.heal * 20)}%` }),
    ], [['ไม้เท้าโคมวิญญาณ', 'shadow', 0.8, '#ee84e4'], ['ไม้เท้าหน้ากากจิ้งจอก', 'shadow', 1, '#ee84e4'], ['ไม้เท้าใยพันตา', 'shadow', 1, '#ee84e4'], ['ไม้เท้ากะโหลกราชัน', 'shadow', 1, '#ee84e4'], ['คทาประตูแดนวิญญาณ', 'shadow', 1, '#ee84e4']]),
  ],
  archer: [
    w('longbow', 'สายธนูยาว', 'ธนูยาว', ['dex', 'luk'], 'ยิงไกล ดอกเดียวหนัก คริติคอลสูง', 's1', 'จ้าวศรสุริยคราส', '#ffe07a', [
      deep('ชำนาญธนูยาว', 'ท่าของสายธนูยาวแรงขึ้น และคริติคอลแรงขึ้น ถือธนูยาวแล้วยิงได้ไกลขึ้น', { per: { cdmg: 0.012 }, held: { reach: 0.015 } }),
      k('ศรจุดตาย', 'ยิงจุดอ่อน คริติคอลแน่นอน', { hit: 2.6, cd: 4.4, sp: 24 }),
      k('เพ่งเป้า', 'คริติคอลง่ายขึ้นและยิงแรงขึ้น', { cd: 40, sp: 42, grow: { crit: [0.08, 0.15], might: [0.12, 0.22], t: [20, 20] }, tell: v => `คริติคอล +${pc(v.crit)} ดาเมจ +${pc(v.might)} นาน ${v.t} วินาที` }),
      k('ศรดาวหาง', 'ศรแสงพุ่งยาวสุดสายตา ทิ้งหางระเบิดตามทาง', { hit: 4.6, end: 4, cd: 11, sp: 40 }),
      k('ศรสังหารมังกร', 'ง้างเต็มที่แล้วปล่อยดอกเดียว ยิ่งไกลยิ่งแรง แรงขึ้นอีกกับบอส', { hit: 13, cd: 19, sp: 58, grow: { boss: [0.15, 0.3] }, tell: v => `กับบอสแรงขึ้น ${pc(v.boss)}` }),
      k('ศรสุริยคราส', 'ท้องฟ้ามืดหนึ่งวินาที แล้วศรดำทะลุทุกอย่างในแนว', { hit: 34, cd: 78, sp: 92 }),
    ], [['ธนูยาวสนดำ', null, 0, '#ffd9a0'], ['ธนูยาวปีกกระเรียน', 'wind', 1, '#7df0b0'], ['ธนูยาวใยจันทรา', 'frost', 1, '#8fdcff'], ['ธนูยาวซี่โครงมังกร', 'shadow', 1, '#ee84e4'], ['ธนูยาวดับตะวัน', 'fire', 1, '#ff8b3d']]),
    w('xbow', 'สายหน้าไม้กับดัก', 'หน้าไม้', ['dex', 'agi'], 'ยิงรัว วิ่งยิง วางกับดัก', 's2', 'พรานเทพวายุ', '#9be88f', [
      deep('ชำนาญหน้าไม้', 'ท่าของสายหน้าไม้แรงขึ้น และยิงเร็วขึ้น ถือหน้าไม้แล้วยิ่งเร็ว', { deep: 0.015, per: { haste: 0.006 }, held: { haste: 0.005 } }),
      k('ยิงรัวสามดอก', 'สามดอกติดกัน เดินไปยิงไปได้', { hit: 1.3, times: 3, cd: 3.6, sp: 20 }),
      k('เท้าลม', 'ยิงไวและวิ่งไวขึ้น', { cd: 38, sp: 38, grow: { haste: [0.12, 0.22], speed: [0.15, 0.25], t: [20, 20] }, tell: v => `ยิงเร็วขึ้น ${pc(v.haste)} วิ่งเร็วขึ้น ${pc(v.speed)} นาน ${v.t} วินาที` }),
      k('กับดักระเบิด', 'วางกับดักสามอัน ศัตรูเหยียบแล้วระเบิดและช้าลง', { hit: 3.1, times: 3, cd: 11, sp: 36 }),
      k('ฝูงลูกดอกไล่ล่า', 'ลูกดอก 20 ดอก เลี้ยวหาเป้าหมายเอง', { hit: 0.82, times: 20, cd: 19, sp: 56 }),
      k('เหยี่ยวเทพวายุ', 'เหยี่ยวยักษ์มาสู้ข้างกาย 15 วินาที', { hit: 2.3, times: 15, cd: 80, sp: 90 }),
    ], [['หน้าไม้ทหารพราน', null, 0, '#ffd9a0'], ['หน้าไม้ไผ่อัสนี', 'storm', 1, '#b78cff'], ['หน้าไม้เขี้ยวพันตา', 'venom', 1, '#cde84a'], ['หน้าไม้ล่าวิญญาณ', 'frost', 1, '#8fdcff'], ['หน้าไม้จักรพรรดิทราย', 'fire', 1, '#ff8b3d']]),
  ],
  priest: [
    w('bless', 'สายพรศักดิ์สิทธิ์', 'คทาพร', ['int', 'vit'], 'ชุบชีวิต บัฟ ป้องกัน ทั้งตัวเองและปาร์ตี้', 's2', 'นักบุญแห่งรุ่งอรุณ', '#ffe08a', [
      deep('ชำนาญการรักษา', 'ฟื้น HP ได้มากขึ้น และท่าของสายพรแรงขึ้น', { deep: 0.015, per: { heal: 0.03 }, held: { heal: 0.01 } }),
      k('ชุบชีวิต', 'ปลุกเพื่อนที่ล้มให้ลุกขึ้น ถ้าไม่มีใครล้มจะฟื้น HP ให้คนที่เจ็บที่สุด ล้มเองก็ปลุกตัวเองได้ทุก 5 นาที', { heal: 5, cd: 9, sp: 45, grow: { share: [0.2, 0.65] }, tell: v => `ลุกพร้อม HP ${pc(v.share)}` }),
      k('พรพละกำลัง', 'ตัวเองและปาร์ตี้ตีแรงขึ้น และ SP ฟื้นเร็วขึ้น', { cd: 30, sp: 48, grow: { might: [0.10, 0.20], regen: [0.5, 1], t: [60, 60] }, tell: v => `ปาร์ตี้ตีแรงขึ้น ${pc(v.might)} SP ฟื้นเร็วขึ้น ${pc(v.regen)} นาน ${v.t} วินาที` }),
      k('พรคุ้มภัย', 'ปาร์ตี้รับดาเมจน้อยลงและไม่เสียหลัก แสงผลักศัตรูรอบตัว', { hit: 3, cd: 32, sp: 48, grow: { def: [0.10, 0.20], t: [30, 30] }, tell: v => `ปาร์ตี้รับดาเมจ -${pc(v.def)} นาน ${v.t} วินาที` }),
      k('วิหารแสง', 'วงแสง 10 วินาที ใครอยู่ข้างในฟื้น HP ตลอด ศัตรูที่เข้ามาโดนแสงเผา', { hit: 0.85, times: 10, heal: 7, cd: 26, sp: 70 }),
      k('ปาฏิหาริย์รุ่งอรุณ', 'ชุบทั้งปาร์ตี้พร้อมกัน HP เต็ม และไม่โดนดาเมจชั่วขณะ', { hit: 16, heal: 25, cd: 100, sp: 120, grow: { t: [2.5, 4] }, tell: v => `ไม่โดนดาเมจ ${v.t} วินาที` }),
    ], [['คทาพรอรุณ', 'holy', 0.8, '#ffd76a'], ['คทาพรกระเรียนขาว', 'wind', 1, '#7df0b0'], ['คทาพรจันทร์เต็มดวง', 'frost', 1, '#8fdcff'], ['คทาพรวิญญาณพิสุทธิ์', 'holy', 1, '#ffd76a'], ['คทาพรแดนสวรรค์', 'holy', 1, '#ffd76a']]),
    w('judge', 'สายแสงพิพากษา', 'คทาแสง', ['int', 'dex'], 'นักบวชสายตี เก่งกับผีและปีศาจ', 's1', 'ผู้พิพากษาแห่งแสง', '#fff0a8', [
      deep('ชำนาญแสง', 'ท่าของสายแสงแรงขึ้น และแรงขึ้นอีกครึ่งเท่าของที่ได้เมื่อใช้กับผีและปีศาจ', { deep: 0.022 }),
      k('หอกพิพากษา', 'หอกแสงพุ่งตรง ปักแล้วระเบิด', { hit: 2.2, end: 2, cd: 4.8, sp: 28 }),
      k('ศรัทธาแรงกล้า', 'อาวุธทั้งปาร์ตี้เป็นธาตุแสง ตีแรงขึ้น', { cd: 34, sp: 46, grow: { might: [0.07, 0.14], t: [40, 40] }, tell: v => `ปาร์ตี้ตีแรงขึ้น ${pc(v.might)} นาน ${v.t} วินาที` }),
      k('โซ่แสงพันธนาการ', 'โซ่แสงรั้งศัตรูห้าตัวไว้', { hit: 1.1, times: 7, cd: 12, sp: 44, grow: { t: [2, 3.2] }, tell: v => `รั้งไว้ ${v.t} วินาที` }),
      k('ตราสวรรค์', 'ตราแสงใหญ่ประทับลงพื้น ระเบิดสามจังหวะ', { hit: 5.6, times: 3, cd: 20, sp: 62 }),
      k('วันพิพากษา', 'เมฆแยก แสงเดียวส่องลงทั้งลาน ผีและปีศาจตัวเล็กสลายทันที', { hit: 2.6, times: 8, end: 14, cd: 80, sp: 110 }),
    ], [['คทาตราชั่งแสง', 'holy', 0.8, '#ffd76a'], ['คทาอัสนีพิโรธ', 'storm', 1, '#b78cff'], ['คทาดาวประกายพรึก', 'frost', 1, '#8fdcff'], ['คทาตะวันพิพากษา', 'fire', 1, '#ff8b3d'], ['คทาวันสิ้นบาป', 'holy', 1, '#ffd76a']]),
  ],
  assassin: [
    w('twin', 'สายมีดคู่', 'มีดคู่', ['agi', 'luk'], 'ตีรัวที่สุดในเกม คริติคอลถี่', 's2', 'เงาพันคม', '#ff9ae0', [
      deep('ชำนาญมีดคู่', 'ท่าของสายมีดคู่แรงขึ้น และมีโอกาสตีซ้ำทันที', { deep: 0.015, per: { again: 0.015 }, held: { again: 0.007 } }),
      k('ระบำมีด', 'ฟัน 8 ครั้งติดกัน เคลื่อนตัวไปด้วย', { hit: 0.55, times: 8, cd: 4.6, sp: 24 }),
      k('จิตสังหาร', 'ตีเร็วขึ้น', { cd: 38, sp: 38, grow: { haste: [0.15, 0.28], crit: [0.03, 0.06], t: [20, 20] }, tell: v => `ตีเร็วขึ้น ${pc(v.haste)} คริติคอล +${pc(v.crit)} นาน ${v.t} วินาที` }),
      k('เงาแฝด', 'เงาสองร่างโผล่มาฟันพร้อมกัน แล้วตีตามเราทุกครั้ง', { hit: 2.4, times: 2, cd: 15, sp: 40, grow: { echo: [0.25, 0.4], t: [8, 8] }, tell: v => `เงาตีตาม ${pc(v.echo)} นาน ${v.t} วินาที` }),
      k('พันมีดพริบตา', 'หยุดเวลาครึ่งวินาที มีดนับร้อยพุ่งเข้าเป้าหมายเดียว', { hit: 0.62, times: 24, end: 3, cd: 19, sp: 56 }),
      k('ราตรีไร้ดาว', 'ทั้งลานมืด เราโผล่ตีทุกตัวพร้อมกัน', { hit: 2.2, times: 10, end: 13, cd: 78, sp: 90 }),
    ], [['มีดคู่นกนางแอ่น', null, 0, '#e6f0ff'], ['มีดคู่เล็บพยัคฆ์', 'wind', 1, '#7df0b0'], ['มีดคู่เคียวตั๊กแตน', 'venom', 1, '#cde84a'], ['มีดคู่ขนนกยมทูต', 'frost', 1, '#8fdcff'], ['มีดคู่ราตรีไร้ดาว', 'shadow', 1, '#ee84e4']]),
    w('katar', 'สายการ์ต้า', 'การ์ต้า', ['str', 'agi'], 'ซุ่มแล้วปิดฉาก ตีทีละทีแต่แรงมาก มีพิษ', 's1', 'คมมัจจุราช', '#ff6a7a', [
      deep('ชำนาญการ์ต้า', 'ท่าของสายการ์ต้าแรงขึ้น และคริติคอลแรงขึ้น', { deep: 0.015, per: { cdmg: 0.02 }, held: { cdmg: 0.01 } }),
      k('กรงเล็บฉีก', 'ฉีกเป็นแผลไขว้ เลือดไหลต่อเนื่อง', { hit: 1.6, times: 2, cd: 5, sp: 24, grow: { bleed: [0.25, 0.45], t: [6, 6] }, tell: v => `เลือดไหล ${pc(v.bleed)} ต่อวินาที นาน ${v.t} วินาที` }),
      k('ซ่อนกาย', 'หายตัวไปจากสายตาศัตรู ทีแรกที่ตีออกมาแรงเป็นพิเศษ', { cd: 24, sp: 36, grow: { t: [4, 6], first: [0.6, 1] }, tell: v => `หายตัว ${v.t} วินาที ทีแรกแรงขึ้น ${pc(v.first)}` }),
      k('ทะลวงหัวใจ', 'แทงทะลุเกราะ ยิ่งเป้าหมาย HP น้อยยิ่งแรง', { hit: 7, cd: 11, sp: 40, grow: { low: [0.3, 0.6] }, tell: v => `แรงขึ้นได้ถึง ${pc(v.low)}` }),
      k('พิษราชันงู', 'แทงห้าจังหวะ พิษสะสมครบห้าชั้นแล้วระเบิด', { hit: 1.7, times: 5, end: 8, cd: 19, sp: 54 }),
      k('คมมัจจุราช', 'ปิดฉากในดาบเดียว ตัวเล็กที่ HP ต่ำกว่า 25% ล้มทันที บอสโดนหนักแทน', { hit: 36, cd: 80, sp: 90, grow: { share: [0.25, 0.25] } }),
    ], [['การ์ต้าเหล็กดำ', null, 0, '#e6f0ff'], ['การ์ต้าเขี้ยวพยัคฆ์', 'storm', 1, '#b78cff'], ['การ์ต้าก้ามแมงมุม', 'venom', 1, '#cde84a'], ['การ์ต้ากรงเล็บอัฐิ', 'frost', 1, '#8fdcff'], ['การ์ต้าเหล็กไนจักรพรรดิ', 'fire', 1, '#ff8b3d']]),
  ],
  merchant: [
    w('forge', 'สายช่างศาสตรา', 'ค้อนช่าง', ['dex', 'luk'], 'สร้างอาวุธ เสริมอาวุธให้ปาร์ตี้ มีป้อมช่วยตี', 's1', 'เทพช่างศาสตรา', '#ffc27a', [
      deep('ชำนาญงานช่าง', 'สร้างของสำเร็จและได้เกรดสูงง่ายขึ้น ท่าของสายช่างแรงขึ้น', { deep: 0.018, per: { craft: 0.015 }, held: { craft: 0.005 } }),
      k('ลับคมอาวุธ', 'ฟาดประกายไฟใส่ศัตรูตรงหน้า แล้วอาวุธของตัวเองและปาร์ตี้คมขึ้น', { hit: 3, cd: 14, sp: 34, grow: { might: [0.06, 0.14], t: [60, 60] }, tell: v => `ปาร์ตี้ตีแรงขึ้น ${pc(v.might)} นาน ${v.t} วินาที` }),
      k('ไฟเตาหลอม', 'อาวุธร้อนแดง ทุกท่าติดไฟและแรงขึ้น สร้างของช่วงนี้สำเร็จง่ายขึ้น', { cd: 40, sp: 40, grow: { might: [0.10, 0.20], craft: [0.05, 0.15], burn: [0.1, 0.1], t: [30, 30] }, tell: v => `ดาเมจ +${pc(v.might)} เผาต่อ ${pc(v.burn)} ต่อวินาที ฝีมือช่าง +${pc(v.craft)} นาน ${v.t} วินาที` }),
      k('ป้อมกลลูกดอก', 'ตั้งป้อมที่ยิงศัตรูเองได้', { hit: 0.62, times: 20, cd: 20, sp: 46, grow: { t: [16, 20] }, tell: v => `อยู่ ${v.t} วินาที` }),
      k('หลอมดาวตก', 'ทั่งเหล็กร้อนแดงตกจากฟ้าหกลูก', { hit: 2.9, times: 6, cd: 19, sp: 58 }),
      k('ศาสตราตำนาน', 'อาวุธในตำนานห้าเล่มลอยมาสู้ให้ 15 วินาที', { hit: 1.35, times: 26, cd: 82, sp: 95 }),
    ], [['ค้อนช่างทองแดง', null, 0, '#ffd9a0'], ['ค้อนช่างหยกไผ่', 'wind', 1, '#7df0b0'], ['ค้อนช่างผลึกไหม', 'frost', 1, '#8fdcff'], ['ค้อนช่างไฟวิญญาณ', 'shadow', 1, '#ee84e4'], ['ค้อนช่างตำนานสุริยะ', 'holy', 1, '#ffd76a']]),
    w('war', 'สายค้อนศึก', 'ค้อนศึกสองมือ', ['str', 'vit'], 'นักรบเต็มตัว มีบัฟตีไวและตีแรงของตัวเอง', 's3', 'จอมค้อนปฐพี', '#ff8f5a', [
      deep('ชำนาญค้อนศึก', 'ท่าของสายค้อนศึกแรงขึ้น และ HP มากขึ้น', { per: { hearts: 0.06 } }),
      k('ค้อนหมุนสะท้าน', 'เหวี่ยงค้อนรอบตัวสามรอบ ศัตรูกระเด็น', { hit: 1.5, times: 3, cd: 5.4, sp: 26 }),
      k('เร่งจังหวะ', 'บัฟตีไว ตีเร็วขึ้นและเดินไวขึ้น', { cd: 38, sp: 36, grow: { haste: [0.15, 0.3], speed: [0.05, 0.1], t: [20, 20] }, tell: v => `ตีเร็วขึ้น ${pc(v.haste)} เดินเร็วขึ้น ${pc(v.speed)} นาน ${v.t} วินาที` }),
      k('ค้อนเดือด', 'บัฟตีแรง ทุบพื้นหนึ่งที แล้วห้าครั้งถัดไปแรงขึ้นมาก ใช้คู่กับเร่งจังหวะได้', { hit: 4, cd: 16, sp: 38, grow: { next: [0.5, 0.9], t: [20, 20] }, tell: v => `ห้าครั้งถัดไปแรงขึ้น ${pc(v.next)} ใช้ได้ใน ${v.t} วินาที` }),
      k('รถศึกทองคำ', 'ขึ้นรถเข็นหุ้มเกราะไล่ชน 5 วินาที', { hit: 1.5, times: 11, cd: 20, sp: 56 }),
      k('ค้อนปฐพีแยก', 'ทุบครั้งเดียว แผ่นดินแยกเป็นแฉกทั้งลาน', { hit: 35, cd: 80, sp: 90 }),
    ], [['ค้อนศึกเหล็กกล้า', null, 0, '#e6f0ff'], ['ค้อนศึกเขายักษ์แดง', 'fire', 1, '#ff8b3d'], ['ค้อนศึกเขาด้วงเหล็ก', 'storm', 1, '#b78cff'], ['ค้อนศึกป้ายสุสาน', 'shadow', 1, '#ee84e4'], ['ค้อนศึกมิโนทอร์ทองคำ', 'holy', 1, '#ffd76a']]),
  ],
};

// ---- names. 'x24' = the fourth skill of the second way
export const isWay = n => typeof n === 'string' && /^x[1-5][1-6]$/.test(n), wayNo = n => +n[1], partNo = n => +n[2];
export const wayOf = (job, n) => (isWay(n) && WAYS[job]?.[wayNo(n) - 1]) || null;
export const ids = b => [1, 2, 3, 4, 5, 6].map(i => `x${b}${i}`);
/** the skills of all ways of a class, for its tree in jobs.js: like the others there, with  way: 1..5, part: 1..6, adv, need: [[skill, rank], ...] */
export function branch(job) {
  const o = {}; (WAYS[job] || []).forEach((W, i) => W.sk.forEach((s, j) => { const b = i + 1, at = q => `x${b}${q}`, S = SHAPE[j]; o[at(j + 1)] = { max: S.max, lv: S.lv, adv: true, way: b, part: j + 1, ...(S.passive ? { passive: true } : {}), ...(S.buff ? { buff: true } : {}), ...(S.big ? { big: true } : {}), ...(S.top ? { top: true } : {}), ...s, times: s.times || 1,
    need: [[[W.from, 1]], [[W.from, 5]], [[at(2), 3]], [[at(2), 5]], [[at(4), 5], [at(3), 3]], [[at(5), 8]]][j] }; })); return o; }
/** a value that grows with the rank */
export const grown = ([a, b], r, max) => { const v = max > 1 ? a + (b - a) * (Math.max(1, Math.min(r, max)) - 1) / (max - 1) : b; return Math.round(v * 1000) / 1000; };
/** every value of a skill at a rank: { might: 0.2, t: 20 } */
export const vals = (s, r) => Object.fromEntries(Object.entries(s.grow || {}).map(([q, v]) => [q, grown(v, r, s.max)]));

// ---- the weapons: great + a..e and so on
export const LETTER = 'abcde', armOf = (way, step) => way.id + LETTER[step - 1];
/** for wares.js: [[id, class, way 1..5, step 1..5, name, aura, glow, colour], ...] */
export const ARMORY = Object.entries(WAYS).flatMap(([job, L]) => L.flatMap((W, i) => W.arms.map(([name, aura, glow, css], j) => [armOf(W, j + 1), job, i + 1, j + 1, name, aura, glow, css])));
/** an old staff has no way of its own, but its element belongs to one */
const ELEMENT = { fire: 1, frost: 2, wind: 3, storm: 3, earth: 4, shadow: 5 };
/** which way a weapon suits: 1..5, or 0 = none more than another. I = the entry of ITEMS */
export const suits = I => !I || I.slot !== 'arm' ? 0 : I.way || (I.cls === 'mage' && ELEMENT[I.aura]) || 0;

// ---- what blessings do that come from somebody else, too: only the name and the rank travel, the numbers are looked up here
export const BLESS = { tide: ['mage', 'x23', ['regen', 'cdr']], shout: ['knight', 'x23', ['def']], power: ['priest', 'x13', ['might', 'regen']], ward: ['priest', 'x14', ['def']], faith: ['priest', 'x23', ['might']], edge: ['merchant', 'x12', ['might']],
  /* the two great ones: the last bit of life cannot be taken, and nothing hurts at all */ vow: ['knight', 'x26', []], miracle: ['priest', 'x16', []] };
/** { t, per, name, css, id } for a blessing at a rank, or null */
export function blessing(id, r) { const q = Object.prototype.hasOwnProperty.call(BLESS, id) && BLESS[id]; if (!q) return null; const [job, n, L] = q, W = wayOf(job, n), S = SHAPE[partNo(n) - 1], s = W.sk[partNo(n) - 1], v = vals({ ...s, max: S.max }, Math.max(1, Math.min(S.max, Math.floor(r) || 1))); return { id, name: s.name, css: W.css, t: v.t, per: Object.fromEntries(L.map(k => [k, v[k]])), ...(id === 'ward' ? { firm: true } : {}), ...(id === 'faith' ? { au: 'holy' } : {}), ...(id === 'vow' ? { vow: true } : {}) }; }
/** ghosts, bones and demons: light hurts them more */
export const UNHOLY = new Set(['shade', 'mummy', 'imp', 'skeleton', 'ghost', 'bat', 'mare', 'warlock', 'lich', 'bonehound', 'reaper', 'bonebow', 'dread', 'boneking', 'djinn', 'cerberus', 'scarecrow', 'gargoyle', 'dullahan', 'oni', 'ninetail', 'wyrm', 'headsman', 'fallen', 'zenith', 'seraph', 'evileye', 'icefiend', 'hellbow', 'gorgon', 'helmace', 'demonking']);
