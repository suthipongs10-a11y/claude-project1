// Who lives in the lands between the lands: nine places for gaining levels, one in every gap of the way from the river to the red desert (the packs mid_*.js).
// No boss and no mini-boss walks there. Beside the ordinary creatures of both neighbours each has two or three of its own, whose levels fill the gap between
// them: their levels, what falls from them, and how they fight. Imports nothing, like the packs: a server can read it.

/** land: { kind: [level, name, drops (bestiary.js)] } */
export const MIDDLE = {
  meadow: {
    hare: [8, 'กระต่ายเขาเดียว', [['meat', 0.4], ['berry', 0.25], ['*1', 0.03]]],
    hedgehog: [10, 'เม่นหนามใบไม้', [['berry', 0.35], ['herb', 0.3], ['ore', 0.18], ['*1', 0.04]]],
    mole: [12, 'ตุ่นนักขุด', [['ore', 0.4], ['shard', 0.25], ['*2', 0.01], ['lamp', 0.04]]],
  },
  savanna: {
    meerkat: [16, 'เมียร์แคตหอกไม้', [['@2', 0.06, 22], ['herb', 0.3], ['ore', 0.3], ['*2', 0.018]]],
    hyena: [18, 'ไฮยีนาลายจุด', [['meat', 0.5], ['ore', 0.28], ['*2', 0.02]]],
  },
  steppe: {
    ram: [25, 'แพะภูผาเขาเกลียว', [['meat', 0.4], ['ore', 0.3], ['core', 0.03], ['*3', 0.008]]],
    hawk: [26, 'เหยี่ยวพายุหนาว', [['meat', 0.25], ['ore', 0.28], ['core', 0.03], ['*3', 0.008]]],
  },
  hotspring: {
    otter: [32, 'นากนักรบน้ำพุร้อน', [['@3', 0.06, 22], ['herb', 0.35], ['honey', 0.15], ['ore', 0.3], ['core', 0.05], ['*3', 0.013]]],
    armadillo: [34, 'อาร์มาดิลโลเกราะถ่าน', [['chili', 0.35], ['ore', 0.45], ['core', 0.05], ['*3', 0.014], ['lamp', 0.04]]],
  },
  cinder: {
    crow: [40, 'อีกาเถ้าถ่าน', [['chili', 0.3], ['shard', 0.3], ['ore', 0.3], ['core', 0.06], ['*4', 0.008]]],
    charwood: [42, 'ตอไฟคืนชีพ', [['@4', 0.06, 22], ['herb', 0.35], ['ore', 0.4], ['core', 0.06], ['*4', 0.009], ['lamp', 0.05]]],
  },
  lantern: {
    lampghost: [50, 'ผีโคมกระดาษ', [['&1', 0.005], ['honey', 0.25], ['shard', 0.35], ['ore', 0.3], ['core', 0.08], ['*5', 0.007], ['lamp', 0.06]]],
    frogman: [52, 'กบดาบบึงหมอก', [['%1', 0.03, 34], ['@5', 0.04, 28], ['herb', 0.4], ['ore', 0.32], ['core', 0.08], ['*5', 0.008]]],
  },
  jade: {
    jadelizard: [67, 'กิ้งก่าผลึกหยก', [['@6', 0.03, 30], ['shard', 0.45], ['ore', 0.4], ['core', 0.1], ['*6', 0.004]]],
    jadelion: [69, 'สิงโตหยกเฝ้าผา', [['%2', 0.025, 34], ['&2', 0.004], ['ore', 0.5], ['core', 0.1], ['*6', 0.005], ['lamp', 0.05]]],
  },
  remains: {
    vulture: [85, 'แร้งกินซาก', [['&3', 0.004], ['meat', 0.5], ['ore', 0.35], ['core', 0.12], ['*6', 0.008]]],
    cocoon: [87, 'อัศวินรังไหม', [['%3', 0.028, 34], ['shard', 0.45], ['ore', 0.4], ['core', 0.12], ['*6', 0.009], ['lamp', 0.05]]],
  },
  bonedune: {
    scarab: [101, 'สคารับทองคำ', [['%4', 0.02, 36], ['shard', 0.5], ['ore', 0.5], ['core', 0.14], ['*7', 0.004]]],
    sandguard: [103, 'ทหารทรายต้องสาป', [['@7', 0.03, 32], ['&4', 0.003], ['ore', 0.45], ['core', 0.14], ['*7', 0.005], ['lamp', 0.05]]],
  },
};

/** the moves of a land out of the kit of beasts.js */
export const middle = {
  meadow: k => { const { R, earth, venom, heal, blow, charge, pounce, volley, guard, burrow, lead, TAU } = k; return {
    // it runs from nobody: head down, horn first
    hare: { k: 12.5, w: 1.05, size: 0.4, tall: 0.5, v: 3.6, stride: 1.6, au: earth, skills: [
      { a: 'poke', ...blow(0.9, 0.95, 0.4, null, { cd: 1.5 }) },
      { n: 'กระโจนขวิด', a: 'leap', p: 2, r: [2.2, 5.5], cd: 4.5, ...pounce(0.45, 1.3, 1.1, { w: 0.45, reach: 5.5, au: earth }) }] },
    hedgehog: { k: 16, w: 1.1, size: 0.48, tall: 0.42, v: 2.4, stride: 1.0, au: heal, skills: [
      { a: 'bite', ...blow(0.95, 1.0, 0.45, null, { cd: 1.6 }) },
      { n: 'ม้วนตัวสะบัดหนาม', a: 'ball', p: 2, cd: 9, ...guard({ a: 'ball', act: 1.2, r: [0, 6], end: m => { m.shell = false; const a = R() * TAU; for (let i = 0; i < 8; i++) m.bolt(a + i / 8 * TAU, { au: heal, v: 7, t: 0.8, look: 'dart', w: 0.22 }); } }) },
      { n: 'กลิ้งชน', a: 'ball', p: 2, r: [2.6, 7.5], cd: 6, ...charge(7.5, 9.5, { w: 0.6, loop: 'ball', daze: 1.8 }) }] },
    mole: { k: 16.5, w: 1.15, size: 0.48, tall: 0.55, v: 2.3, stride: 0.95, au: earth, skills: [
      { a: 'swing', ...blow(1.1, 1.1, 0.5, earth, { cd: 1.7 }) },
      { n: 'มุดดินโผล่ใต้เท้า', a: 'dig', p: 2, cd: 8, ...burrow(1.0, 1.35, { r: [2.6, 11] }) },
      { n: 'ขุดหินขว้าง', a: 'swing', p: 1, r: [3, 8], cd: 5.5, w: 0.6, rec: 0.5, hit: (m, g) => { if (g) m.lob(...lead(g, 0.35), { r: 1.15, t: 0.9, au: earth, look: 'rock', fn: p => m.burst(p, earth) }); } }] },
  }; void venom; void volley; },
  savanna: k => { const { earth, wind, foe, blow, pounce, volley } = k; return {
    // they stand on guard in rows, and whoever is beaten has all the others against him
    meerkat: { k: 15, w: 1.05, size: 0.38, tall: 0.68, v: 3.3, stride: 1.2, keep: [1.0, 3.2], au: earth, skills: [
      { a: 'stab', r: [0, 2.6], cd: 1.7, w: 0.45, rec: 0.4, go: m => m.lane(2.8, 0.6, 0.45 / m.rate), hit: m => { for (const d of [1.0, 2.1]) { const x = m.x + Math.sin(m.h) * d, z = m.z + Math.cos(m.h) * d; m.arena.smash(m, x, m.y, z, 0.75, 1, 2); } } },
      { n: 'พุ่งหอกไม้', a: 'throw', p: 2, cd: 4.5, w: 0.65, ...volley(1, 0, { au: earth, v: 12, t: 0.8, look: 'dart', w: 0.3 }, { r: [3, 9] }) }] },
    hyena: { k: 16.5, w: 1.1, size: 0.55, tall: 0.62, v: 4.2, stride: 1.7, au: wind, skills: [
      { a: 'bite', ...blow(1.2, 1.1, 0.42, null, { cd: 1.5 }) },
      { n: 'ตะครุบเหยื่อ', a: 'bite', p: 2, r: [2.6, 6.2], cd: 5, ...pounce(0.4, 1.0, 1.2, { w: 0.45, reach: 6.2, au: foe }) },
      { n: 'หัวเราะเย้ย', a: 'howl', p: 1, r: [0, 5], cd: 9, w: 0.75, rec: 0.5, go: m => m.tell(m.x, m.z, 2.3, 0.75 / m.rate, p => m.burst(p, wind)) }] },
  }; },
  steppe: k => { const { R, earth, frost, silk, wind, blow, charge, volley, line, TAU } = k; return {
    ram: { k: 19, w: 1.15, size: 0.6, tall: 0.7, v: 2.9, stride: 1.4, strong: true, au: earth, skills: [
      { a: 'butt', ...blow(1.2, 1.15, 0.45, earth, { cd: 1.7 }) },
      { n: 'ขวิดทะลวงผา', a: 'rush', p: 3, r: [3, 9], cd: 6, ...charge(9, 11.5, { w: 0.75, loop: 'rush', daze: 2.2 }) },
      { n: 'กระทืบหินแยก', a: 'butt', p: 1, cd: 7, w: 0.75, ...line(3, 1.7, 1.05, { au: earth, r: [2, 7] }) }] },
    hawk: { k: 13.5, w: 1.05, size: 0.45, tall: 0.95, fly: true, v: 4.0, keep: [1.8, 3.6], au: frost, skills: [
      { a: 'peck', ...blow(1.1, 1.1, 0.42, wind, { cd: 1.6 }) },
      { n: 'ดิ่งโฉบ', a: 'swoop', p: 2, r: [2.4, 8.5], cd: 5.5, ...charge(8.5, 13, { w: 0.65, loop: 'swoop', daze: 1.2 }) },
      { n: 'ขนนกน้ำแข็ง', a: 'peck', p: 1, cd: 6, w: 0.6, ...volley(3, 0.24, { au: frost, v: 8.5, t: 1.0, look: 'dart', w: 0.24, mire: 0.6 }, { r: [2.5, 8] }) }] },
  }; void R; void TAU; void silk; },
  hotspring: k => { const { frost, fire, blow, charge, volley, guard, cloud, lead, around } = k; return {
    otter: { k: 18, w: 1.1, size: 0.45, tall: 0.72, v: 3.2, stride: 1.3, au: frost, skills: [
      { a: 'slash', ...blow(1.15, 1.2, 0.42, null, { cd: 1.5 }) },
      { n: 'สาดน้ำพุร้อน', a: 'splash', p: 2, r: [2, 7.5], cd: 5.5, w: 0.65, rec: 0.5, hit: (m, g) => { if (g) m.lob(...lead(g, 0.35), { r: 1.35, t: 0.9, au: frost, look: 'orb', fn: p => { m.burst(p, frost); cloud(m, p, 1.3, 2, frost, { mire: true }); } }); } },
      { n: 'ใบพายหมุนวน', a: 'slash', p: 1, r: [0, 2.8], cd: 6.5, w: 0.75, rec: 0.5, go: m => m.tell(m.x, m.z, 2.2, 0.75 / m.rate, p => m.burst(p, frost)) }] },
    armadillo: { k: 23, w: 1.3, size: 0.6, tall: 0.55, v: 2.4, stride: 1.0, strong: true, au: fire, skills: [
      { a: 'claw', ...blow(1.2, 1.15, 0.5, fire, { cd: 1.7 }) },
      { n: 'กลิ้งเกราะเพลิง', a: 'roll', p: 3, r: [2.8, 9], cd: 6, ...charge(9, 11, { w: 0.7, loop: 'roll', daze: 2.2 }) },
      { n: 'ม้วนเกราะคุไฟ', a: 'roll', p: 2, cd: 10, when: m => m.hp < m.max * 0.7, ...guard({ a: 'roll', act: 1.4, r: [0, 7], end: m => { m.shell = false; m.tell(m.x, m.z, 1.9, 0.65, p => m.burst(p, fire, true), { keep: true }); } }) }] },
  }; void volley; void around; },
  cinder: k => { const { fire, shadow, blow, volley, blink, line, cloud, ahead } = k; return {
    crow: { k: 13.5, w: 1.0, dmg: 1.05, size: 0.42, tall: 0.85, fly: true, v: 4.1, keep: [2.4, 4.4], au: fire, skills: [
      { a: 'peck', ...blow(1.1, 1.05, 0.4, null, { cd: 1.5 }) },
      { n: 'ขนนกถ่านแดง', a: 'cast', p: 2, cd: 4.5, w: 0.6, ...volley(3, 0.26, { au: fire, v: 8, t: 1.1, look: 'dart', w: 0.26 }, { r: [2, 9] }) },
      { n: 'กลืนไปกับเถ้า', a: 'cast', p: 1, cd: 9, ...blink('behind', { r: [3, 9], next: 0 }) }] },
    charwood: { k: 25, w: 1.4, dmg: 1.05, size: 0.62, tall: 0.9, v: 2.0, stride: 1.1, strong: true, au: fire, skills: [
      { a: 'swipe', ...blow(1.45, 1.35, 0.52, fire, { cd: 1.7 }) },
      { n: 'รากไฟปะทุ', a: 'slam', p: 2, cd: 6, w: 0.8, armor: true, ...line(4, 1.7, 1.1, { au: fire, r: [2, 9] }) },
      { n: 'ถ่านคุรอบกาย', a: 'slam', p: 2, r: [0, 3], cd: 8, w: 0.85, rec: 0.6, armor: true, go: m => m.tell(m.x, m.z, 2.4, 0.85 / m.rate, p => { m.burst(p, fire, true); cloud(m, p, 1.7, 2.2, fire); }) }] },
  }; void shadow; void ahead; },
  lantern: k => { const { fire, frost, shadow, blow, volley, pounce, blink, dir } = k; return {
    // a light that comes nearer is not always somebody with a lamp
    lampghost: { k: 19, w: 1.15, dmg: 1.3, size: 0.42, tall: 0.75, float: true, v: 2.8, keep: [2.6, 5.6], au: fire, skills: [
      { n: 'ลูกไฟโคมหลอน', a: 'flare', p: 2, r: [1.5, 9], cd: 3.2, w: 0.6, rec: 0.45, hit: (m, g) => { const a = g ? dir(m, g) : m.h; for (const s of [-0.35, 0.35]) m.bolt(a + s, { au: fire, v: 5.6, t: 1.9, look: 'orb', w: 0.36, home: 1.1 }); } },
      { a: 'lick', ...blow(1.15, 1.15, 0.45, shadow, { cd: 1.6 }) },
      { n: 'ดับแสงหายตัว', a: 'flare', p: 3, cd: 8, ...blink('away', { r: [0, 2.2] }) }] },
    frogman: { k: 24, w: 1.35, dmg: 1.4, size: 0.5, tall: 0.78, scale: 1.05, v: 3.0, stride: 1.3, strong: true, au: frost, skills: [
      { a: 'slash', next: 1, ...blow(1.3, 1.3, 0.42, null, { cd: 1.5, rec: 0.24, arc: -0.2 }) },
      { n: 'ชักดาบผ่าหมอก', a: 'slash', p: 2, cd: 4.5, ...blow(1.55, 1.65, 0.7, frost, { cd: 4.5, armor: true, arc: -1.05 }) },
      { n: 'โจนฟันจากบัว', a: 'leap', p: 3, r: [2.8, 7], cd: 6, ...pounce(0.55, 1.9, 1.5, { w: 0.5, reach: 7, au: frost }) }] },
  }; void volley; },
  jade: k => { const { heal, earth, blow, volley, line, pounce, guard, charge } = k; return {
    jadelizard: { k: 30, w: 1.3, dmg: 1.6, size: 0.65, tall: 0.55, v: 3.4, stride: 1.4, au: heal, skills: [
      { a: 'bite', ...blow(1.3, 1.2, 0.42, null, { cd: 1.5 }) },
      { n: 'พ่นสะเก็ดหยก', a: 'spit', p: 2, cd: 5, w: 0.65, ...volley(5, 0.2, { au: heal, v: 9.5, t: 1.0, look: 'dart', w: 0.26 }, { r: [2, 9] }) },
      { n: 'ผลึกแทงดิน', a: 'spit', p: 2, cd: 6.5, w: 0.75, ...line(4, 1.7, 1.1, { au: heal, r: [2.5, 9] }) }] },
    // stone that was set up to keep watch, and still does
    jadelion: { k: 36, w: 1.55, dmg: 1.65, size: 0.75, tall: 0.9, v: 2.6, stride: 1.5, strong: true, heavy: true, au: heal, skills: [
      { a: 'claw', ...blow(1.6, 1.45, 0.5, null, { cd: 1.7 }) },
      { n: 'โจนทับศิลา', a: 'claw', p: 2, r: [3, 7.5], cd: 6.5, ...pounce(0.55, 1.4, 1.8, { w: 0.6, reach: 7.5, au: earth, big: true, rec: 0.6 }) },
      { n: 'คำรามหยกสะท้าน', a: 'roar', p: 2, r: [0, 4], cd: 8, w: 0.9, rec: 0.6, armor: true, go: m => m.tell(m.x, m.z, 3.0, 0.9 / m.rate, p => m.burst(p, heal, true)) }] },
  }; void guard; void charge; },
  remains: k => { const { silk, venom, shadow, wind, blow, charge, volley, line, cloud, lead } = k; return {
    vulture: { k: 33, w: 1.3, dmg: 1.9, size: 0.6, tall: 1.05, fly: true, v: 3.8, keep: [1.4, 3.4], au: shadow, skills: [
      { a: 'peck', ...blow(1.5, 1.4, 0.42, null, { cd: 1.5 }) },
      { n: 'โฉบฉีกซาก', a: 'swoop', p: 3, r: [2.8, 10], cd: 5.5, ...charge(10, 13.5, { w: 0.7, loop: 'swoop', daze: 1.6 }) },
      { n: 'พัดฝุ่นกระดูก', a: 'gust', p: 2, r: [1, 7], cd: 7, w: 0.75, rec: 0.55, hit: (m, g) => { if (g) m.tell(...lead(g, 0.35), 1.9, 0.95, p => { m.burst(p, wind); cloud(m, p, 1.6, 2.2, shadow, { mire: true }); }, { keep: true }); } }] },
    cocoon: { k: 39, w: 1.55, dmg: 1.95, size: 0.55, tall: 0.95, scale: 1.1, v: 2.7, stride: 1.6, strong: true, au: silk, skills: [
      { a: 'slash', next: 1, ...blow(1.5, 1.5, 0.46, null, { cd: 1.6, rec: 0.25, arc: -0.2 }) },
      { n: 'ฟันสะบั้นรัง', a: 'slash', p: 2, cd: 5, ...blow(1.8, 1.85, 0.8, silk, { cd: 5, armor: true, big: true, arc: -1.05 }) },
      { n: 'พ่นใยพันธนาการ', a: 'cast', p: 2, cd: 6, w: 0.7, ...volley(5, 0.22, { au: silk, v: 7.5, t: 1.2, look: 'orb', w: 0.32, mire: 1.3 }, { r: [2.5, 9] }) },
      { n: 'รังไหมแตกหน่อ', a: 'cast', p: 1, cd: 8, w: 0.8, armor: true, ...line(4, 1.8, 1.15, { au: venom, r: [2.5, 10] }) }] },
  }; },
  bonedune: k => { const { gold, earth, foe, blow, charge, volley, line, guard, burrow } = k; return {
    scarab: { k: 38, w: 1.4, dmg: 2.2, size: 0.75, tall: 0.65, v: 2.8, stride: 1.0, strong: true, au: gold, skills: [
      { a: 'horn', ...blow(1.6, 1.45, 0.48, gold, { cd: 1.6 }) },
      { n: 'กลิ้งตะวันทอง', a: 'roll', p: 3, r: [3, 11], cd: 6.5, ...charge(11, 12.5, { w: 0.8, loop: 'roll', daze: 2.2 }) },
      { n: 'ปีกทองสะท้อนแสง', a: 'horn', p: 2, cd: 6.5, w: 0.7, ...volley(7, 0.22, { au: gold, v: 8.5, t: 1.1, look: 'dart', w: 0.26 }, { r: [1.8, 9] }) }] },
    // sand in the shape of a soldier: cut him down and he is sand again
    sandguard: { k: 41, w: 1.5, dmg: 2.25, size: 0.55, tall: 0.98, scale: 1.1, v: 3.0, stride: 1.7, strong: true, au: earth, skills: [
      { a: 'slash', next: 1, ...blow(1.5, 1.5, 0.45, null, { cd: 1.6, rec: 0.24, arc: -0.2 }) },
      { n: 'เคียวทรายคำสาป', a: 'slash', p: 2, cd: 5, ...blow(1.8, 1.85, 0.8, earth, { cd: 5, armor: true, big: true, arc: -1.05 }) },
      { n: 'จมทรายโผล่แทง', a: 'guard', p: 2, cd: 9, ...burrow(1.0, 1.7, { r: [3, 14] }) },
      { n: 'ตั้งโล่สุสาน', a: 'guard', p: 2, cd: 11, when: m => m.hp < m.max * 0.7, ...guard({ act: 1.7, r: [0, 8], end: m => { m.shell = false; m.queue(0); } }) }] },
  }; void foe; void line; },
};
