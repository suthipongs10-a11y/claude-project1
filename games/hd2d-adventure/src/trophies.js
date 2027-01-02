// What a boss leaves to whoever hunts it again and again: a hat that looks like the boss and can do a little of what the boss can, and three more pieces of its dress. The four belong together (sets.js).
// Tables only. wares.js and gear.js take the pieces into their lists, bestiary.js lets them fall, soulpowers.js and soulfight.js know what the hats do, and the smith of the town
// turns a hat into its divine form (hallow in refine.js).
//
// Everything here comes from its boss alone: no shop has it, nobody makes it, and it is in no box.

/** how often one falls: the hat, and every other piece */
export const TROPHY = { hat: 0.005, piece: 0.01 };
/** the divine form of a hat gives so much more of everything */
export const DIVINE = 1.2;
/** the level from which it can be worn is that of the boss, or a little less */
const B = (lv, hat, coat, back, foot, set, at, power, o) => ({ lv, hat, coat, back, foot, set, at, power, ...o });
/** hat, coat = [name, what it gives (in the words of stats() in items.js), its bonus attributes in the better grades]; back = [cape or shield, ...], foot = [shoes or ring, ...]: the other two;
 *  at = what 2, 3 and 4 pieces give; power = [its name, its words, what it does in the ordinary form, what is more in the divine one], the words of soulpowers.js */
export const LAIR = {
  king: B(5, ['หมวกราชาสไลม์', { hearts: 1.1, sp: 12 }, 'vit int luk agi'], ['เกราะเมือกราชา', { hearts: 0.5, def: 0.01, r_water: 0.05 }, 'vit int luk agi'], ['cape', 'ผ้าคลุมเมือกราชา', { speed: 0.012, hearts: 0.15 }, 'agi vit luk int'], ['ring', 'แหวนหยดเมือกราชา', { sp: 10, hearts: 0.1 }, 'int vit luk agi'],
    'ชุดราชาสไลม์', [[2, { hearts: 0.15 }], [3, { vigor: 0.15 }], [4, { hearts: 0.15, luck: 0.03 }]],
    ['กระโดดทับ', q => `ตีโดนมีโอกาส ${q.p}% ร่างเมือกหล่นทับรอบเป้า แรง ${q.dmg} เท่าของพลังโจมตี และช้าลง ${q.slow} วินาที รอ ${q.wait} วินาที`, { on: 'hit', as: 'leviathan', p: 0.03, dmg: 1.2, r: 1.8, slow: 1.5, wait: 4, el: 'frost' }, { p: 0.05, dmg: 1.8 }]),
  monolith: B(15, ['หมวกศิลาบรรพกาล', { hearts: 1.65, def: 0.01 }, 'vit str dex luk'], ['เกราะแผ่นผาบรรพกาล', { hearts: 0.65, def: 0.019 }, 'vit str dex luk'], ['shield', 'โล่แกนผลึกบรรพกาล', { def: 0.017, r_earth: 0.06 }, 'vit str luk dex'], ['shoes', 'รองเท้าหินผ่าปฐพี', { speed: 0.016, hearts: 0.25 }, 'vit agi str luk'],
    'ชุดศิลาบรรพกาล', [[2, { hearts: 0.2 }], [3, { def: 0.008 }], [4, { bulwark: 0.02, hearts: 0.15 }]],
    ['ผลึกแตกกระจาย', q => `โดนตีใกล้มีโอกาส ${q.p}% ผลึกแตกใส่ศัตรูรอบตัว แรง ${q.dmg} เท่าของพลังโจมตี รอ ${q.wait} วินาที`, { on: 'near', as: 'vent', p: 0.25, dmg: 1, r: 2.2, wait: 5, el: 'earth' }, { p: 0.4, dmg: 1.5 }]),
  treant: B(18, ['หมวกพฤกษาผู้เฒ่า', { hearts: 1.75, regen: 0.06, heal: 0.05 }, 'vit int luk agi'], ['เกราะเปลือกไม้พันปี', { hearts: 0.8, def: 0.015, r_earth: 0.06 }, 'vit int str luk'], ['shield', 'โล่เปลือกไม้ผู้เฒ่า', { def: 0.016, hearts: 0.15 }, 'vit int luk str'], ['ring', 'แหวนรากมีชีวิต', { vigor: 0.12, hearts: 0.15 }, 'vit int luk agi'],
    'ชุดพฤกษาผู้เฒ่า', [[2, { hearts: 0.2 }], [3, { regen: 0.08 }], [4, { vigor: 0.2, heal: 0.06 }]],
    ['กรงราก', q => `ตีโดนมีโอกาส ${q.p}% รากตรึงเป้า ${q.t} วินาที รอ ${q.wait} วินาที`, { on: 'hit', as: 'treant', p: 0.03, t: 1.2, wait: 6 }, { p: 0.05 }]),
  worm: B(26, ['หมวกปากหนอนทราย', { hearts: 2, atk: 5 }, 'str vit agi luk'], ['เกราะปล้องหนอนทราย', { hearts: 0.9, def: 0.019, r_earth: 0.06 }, 'vit str agi luk'], ['shield', 'โล่ปากหนอนทราย', { def: 0.02, atk: 2 }, 'vit str luk agi'], ['shoes', 'รองเท้ามุดทราย', { speed: 0.022, hearts: 0.25 }, 'agi vit str luk'],
    'ชุดราชันหนอนทราย', [[2, { atk: 3 }], [3, { hearts: 0.25 }], [4, { atk: 4, crit: 0.012 }]],
    ['พ่นทราย', q => `โดนตีใกล้มีโอกาส ${q.p}% ทรายเข้าตาคนตี โจมตีเบาลง ${q.k}% นาน ${q.t} วินาที บอสและมินิบอส ${q.k2}% รอ ${q.wait} วินาที`, { on: 'near', as: 'scarecrow', p: 0.2, k: [0.08, 0.04], t: 4, wait: 8 }, { p: 0.3, k: [0.12, 0.06] }]),
  mammoth: B(34, ['หมวกแมมมอธศึก', { hearts: 2.6, r_water: 0.08 }, 'vit str luk dex'], ['เกราะขนแมมมอธศึก', { hearts: 1.1, def: 0.019, r_water: 0.08 }, 'vit str luk dex'], ['cape', 'ผ้าคลุมหิมะแมมมอธ', { hearts: 0.5, r_water: 0.08 }, 'vit str agi luk'], ['shoes', 'รองเท้าย่ำหิมะแมมมอธ', { speed: 0.022, hearts: 0.45 }, 'vit str agi luk'],
    'ชุดแมมมอธศึก', [[2, { hearts: 0.3 }], [3, { r_water: 0.06 }], [4, { hearts: 0.3, bulwark: 0.02 }]],
    ['งาเสย', q => `ตีโดนมีโอกาส ${q.p}% งาเสยเป้ามึน ${q.t} วินาที รอ ${q.wait} วินาที`, { on: 'hit', as: 'darkboar', p: 0.03, t: 1, wait: 5 }, { p: 0.05 }]),
  drake: B(42, ['หมวกมังกรเพลิงนิรันดร์', { hearts: 2.6, might: 0.085 }, 'str vit int dex'], ['เกราะอกมังกรนิรันดร์', { hearts: 1.1, def: 0.022, r_fire: 0.1 }, 'str vit dex agi'], ['cape', 'ผ้าคลุมปีกมังกรนิรันดร์', { flee: 0.02, might: 0.014 }, 'str agi int dex'], ['ring', 'แหวนกรงเล็บมังกร', { crit: 0.016, cdmg: 0.03 }, 'str dex agi luk'],
    'ชุดมังกรเพลิงนิรันดร์', [[2, { hearts: 0.25 }], [3, { might: 0.012 }], [4, { crit: 0.012, cdmg: 0.06 }]],
    ['ลมหายใจมังกร', q => `ตีโดนมีโอกาส ${q.p}% เปลวไฟระเบิดรอบเป้า แรง ${q.dmg} เท่าของพลังโจมตี รอ ${q.wait} วินาที`, { on: 'hit', as: 'cerberus', p: 0.03, dmg: 2.5, r: 2, wait: 4, el: 'fire' }, { p: 0.04, dmg: 3.5 }]),
  lich: B(52, ['มงกุฎลิชไร้กาล', { hearts: 2.4, might: 0.07, sp: 30 }, 'int dex vit luk'], ['เสื้อคลุมลิชไร้กาล', { hearts: 0.8, def: 0.012, sp: 35, regen: 0.08 }, 'int dex vit luk'], ['cape', 'ผ้าคลุมวิญญาณไร้กาล', { flee: 0.02, cdr: 0.012, r_shadow: 0.08 }, 'int agi dex luk'], ['ring', 'แหวนลูกแก้ววิญญาณ', { sp: 25, cdr: 0.018 }, 'int dex luk vit'],
    'ชุดลิชไร้กาล', [[2, { sp: 20 }], [3, { cdr: 0.015 }], [4, { might: 0.015, regen: 0.1 }]],
    ['หอกวิญญาณ', q => `ตีโดนมีโอกาส ${q.p}% หอกวิญญาณพุ่งลงใส่เป้า แรง ${q.dmg} เท่าของพลังโจมตี รอ ${q.wait} วินาที`, { on: 'hit', as: 'spear', p: 0.03, dmg: 3, r: 1.6, wait: 4, el: 'shadow' }, { p: 0.04, dmg: 4 }]),
  warchief: B(62, ['หมวกจอมทัพออร์ค', { hearts: 2.8, might: 0.076 }, 'str vit agi luk'], ['เกราะเหล็กจอมทัพ', { hearts: 1.35, def: 0.029 }, 'str vit agi luk'], ['shield', 'โล่เขี้ยวศึกจอมทัพ', { def: 0.029, might: 0.008 }, 'str vit luk agi'], ['shoes', 'รองเท้าย่ำสมรภูมิ', { speed: 0.033, hearts: 0.4 }, 'vit str agi luk'],
    'ชุดจอมทัพออร์ค', [[2, { hearts: 0.35 }], [3, { might: 0.012 }], [4, { leech: 0.004, giant: 0.02 }]],
    ['เสียงคำรามเผ่าศึก', q => `ตีโดนมีโอกาส ${q.p}% ดาเมจ +${q.k}% นาน ${q.t} วินาที รอ ${q.wait} วินาที`, { on: 'hit', as: 'rouse', p: 0.04, k: 0.06, t: 6, wait: 20, el: 'fire' }, { k: 0.09 }]),
  tiger: B(70, ['หมวกพยัคฆ์อัสนี', { hearts: 2.8, crit: 0.045, might: 0.046 }, 'agi str dex luk'], ['เกราะหนังพยัคฆ์อัสนี', { hearts: 1.35, def: 0.028, haste: 0.014 }, 'agi str vit dex'], ['cape', 'ผ้าคลุมหนังเสือสายฟ้า', { flee: 0.026, haste: 0.014 }, 'agi str dex luk'], ['ring', 'จี้กลองอัสนี', { haste: 0.018, crit: 0.012 }, 'agi dex str luk'],
    'ชุดพยัคฆ์อัสนี', [[2, { haste: 0.012 }], [3, { crit: 0.014 }], [4, { twin: 0.025, haste: 0.015 }]],
    ['อัสนีเก้าสาย', q => `ตีโดนมีโอกาส ${q.p}% ฟ้าผ่าศัตรูใกล้กัน ${q.n} ตัว แรงตัวละ ${q.dmg} เท่าของพลังโจมตี รอ ${q.wait} วินาที`, { on: 'hit', as: 'tiger', p: 0.03, dmg: 1.5, r: 4.5, n: 3, wait: 4, el: 'storm' }, { p: 0.04, dmg: 2, n: 4 }]),
  demonking: B(82, ['หมวกจอมอสูร', { hearts: 3.2, might: 0.084 }, 'str int vit dex'], ['เกราะนรกจอมอสูร', { hearts: 1.6, def: 0.034, r_fire: 0.06 }, 'str vit int dex'], ['cape', 'ผ้าคลุมปีกจอมอสูร', { flee: 0.026, might: 0.02 }, 'str int agi dex'], ['ring', 'แหวนเนตรนรก', { might: 0.024, crit: 0.01 }, 'str int dex luk'],
    'ชุดจอมอสูร', [[2, { hearts: 0.4 }], [3, { might: 0.014 }], [4, { cdmg: 0.1, again: 0.025 }]],
    ['คลื่นเยือกแข็งอเวจี', q => `โดนตีใกล้มีโอกาส ${q.p}% แช่แข็งคนตี ${q.t} วินาที รอ ${q.wait} วินาที`, { on: 'near', as: 'mammoth', p: 0.2, t: 1, wait: 9 }, { p: 0.3, t: 1.3 }]),
  arachne: B(87, ['มงกุฎราชินีแมงมุม', { hearts: 3.1, might: 0.055, cdmg: 0.1 }, 'dex agi luk int'], ['ชุดไหมราชินีแมงมุม', { hearts: 1.4, def: 0.03, flee: 0.012, r_venom: 0.1 }, 'agi dex luk int'], ['cape', 'ผ้าคลุมใยราชินี', { flee: 0.032, crit: 0.01 }, 'agi dex luk int'], ['ring', 'เข็มกลัดแมงมุมพันตา', { crit: 0.02, cdmg: 0.06 }, 'dex luk agi int'],
    'ชุดราชินีแมงมุม', [[2, { flee: 0.01 }], [3, { crit: 0.014 }], [4, { cdmg: 0.12, haste: 0.012 }]],
    ['ใยรัดวิญญาณ', q => `ตีโดนมีโอกาส ${q.p}% ติดพิษ ${q.t} วินาที แรงวินาทีละ ${q.dot} เท่าของพลังโจมตี พร้อมกันได้ไม่เกิน ${q.n} ตัว`, { on: 'hit', as: 'gash', p: 0.04, dot: 0.6, t: 4, wait: 0, n: 3, el: 'venom' }, { p: 0.06, dot: 0.9 }]),
  leviathan: B(99, ['หมวกจ้าวสมุทร', { hearts: 3.7, might: 0.084, sp: 35 }, 'int str vit dex'], ['เกราะเกล็ดจ้าวสมุทร', { hearts: 1.9, def: 0.038, r_water: 0.12 }, 'vit int str dex'], ['shield', 'โล่เกล็ดจ้าวสมุทร', { def: 0.035, r_water: 0.1, hearts: 0.2 }, 'vit int str dex'], ['shoes', 'รองเท้าครีบเกลียวคลื่น', { speed: 0.039, hearts: 0.6 }, 'agi vit int str'],
    'ชุดจ้าวสมุทรเลเวียธาน', [[2, { sp: 25 }], [3, { hearts: 0.4 }], [4, { cdr: 0.022, might: 0.014 }]],
    ['วังวนกลืนสวรรค์', q => `ตีโดนมีโอกาส ${q.p}% วังน้ำวนซัดรอบเป้า แรง ${q.dmg} เท่าของพลังโจมตี และช้าลง ${q.slow} วินาที รอ ${q.wait} วินาที`, { on: 'hit', as: 'leviathan', p: 0.03, dmg: 2.5, r: 2.4, slow: 1.5, wait: 4, el: 'frost' }, { p: 0.04, dmg: 3.5 }]),
  boneking: B(104, ['หมวกกะโหลกราชันอมตะ', { hearts: 4.1, might: 0.084, def: 0.01 }, 'str vit int dex'], ['เกราะซี่โครงราชัน', { hearts: 2.05, def: 0.04, r_shadow: 0.1 }, 'vit str int dex'], ['shield', 'โล่สันหลังราชัน', { def: 0.037, bulwark: 0.025 }, 'vit str luk dex'], ['ring', 'แหวนตรากะโหลกไฟเขียว', { might: 0.027, hearts: 0.55 }, 'str int vit dex'],
    'ชุดกะโหลกราชันอมตะ', [[2, { hearts: 0.5 }], [3, { bulwark: 0.018 }], [4, { leech: 0.005, might: 0.012 }]],
    ['มงกุฎหนามกระดูก', q => `โดนตีใกล้ หนามกระดูกสะท้อนดาเมจ ${q.dmg} เท่าของพลังโจมตีกลับไป รอ ${q.wait} วินาที`, { on: 'near', as: 'monolith', p: 1, dmg: 1, wait: 3, el: 'shadow' }, { dmg: 1.5 }]),
  arbiter: B(112, ['มงกุฎเทวทูตตราชั่ง', { hearts: 4, might: 0.084, heal: 0.1 }, 'int vit str dex'], ['อาภรณ์เทวทูตตราชั่ง', { hearts: 2, def: 0.037, heal: 0.08, r_holy: 0.1 }, 'int vit str dex'], ['shield', 'โล่ตะวันตราชั่ง', { def: 0.039, r_holy: 0.1, r_shadow: 0.08 }, 'vit int str luk'], ['ring', 'แหวนระฆังพิพากษา', { might: 0.022, cdr: 0.02, heal: 0.06 }, 'int str dex vit'],
    'ชุดเทวทูตตราชั่ง', [[2, { hearts: 0.4 }], [3, { heal: 0.08 }], [4, { cdr: 0.022, holy: 0.05 }]],
    ['วงแหวนดวงวิญญาณ', q => `ตีโดนมีโอกาส ${q.p}% ฟื้น HP ${q.heal}% รอ ${q.wait} วินาที`, { on: 'hit', as: 'sobek', p: 0.03, heal: 0.02, wait: 10 }, { p: 0.04, heal: 0.03 }]),
  emperor: B(118, ['หมวกจักรพรรดิแมงป่อง', { hearts: 4.4, might: 0.101, crit: 0.015 }, 'str agi vit dex'], ['เกราะกระดองจักรพรรดิ', { hearts: 2.3, def: 0.043, might: 0.03 }, 'str vit agi dex'], ['shield', 'โล่ก้ามจักรพรรดิ', { def: 0.042, r_fire: 0.1, r_venom: 0.1 }, 'vit str luk agi'], ['shoes', 'รองเท้าย่างก้าวจักรพรรดิ', { speed: 0.043, hearts: 0.85 }, 'agi vit str dex'],
    'ชุดจักรพรรดิแมงป่อง', [[2, { hearts: 0.5 }], [3, { might: 0.015 }], [4, { might: 0.015, crit: 0.015 }]],
    ['เพลิงพิษห้าสาย', q => `ตีโดนมีโอกาส ${q.p}% ติดเพลิงพิษ ${q.t} วินาที แรงวินาทีละ ${q.dot} เท่าของพลังโจมตี พร้อมกันได้ไม่เกิน ${q.n} ตัว`, { on: 'hit', as: 'gash', p: 0.04, dot: 0.8, t: 4, wait: 0, n: 3, el: 'venom' }, { p: 0.06, dot: 1.1 }]),
  // the dress of the god of all bosses is there already (godmail and godshoes in gear.js): a hat and a cloak make it whole. Only a God can bear it
  zenith: B(120, ['มงกุฎเซนิธ', { hearts: 5.5, might: 0.135, crit: 0.02 }, 'str int vit dex'], 'godmail', ['cape', 'ผ้าคลุมปีกเซนิธ', { flee: 0.038, might: 0.045, hearts: 0.5 }, 'str int agi vit'], 'godshoes',
    'ชุดเซนิธ', [[2, { hearts: 0.6 }], [3, { might: 0.015 }], [4, { might: 0.015, bulwark: 0.03 }]],
    ['ฝนดาบจากฟากฟ้า', q => `ตีโดนมีโอกาส ${q.p}% ดาบแสงร่วงใส่ ${q.n} ตัว แรงตัวละ ${q.dmg} เท่าของพลังโจมตี รอ ${q.wait} วินาที`, { on: 'hit', as: 'zenith', p: 0.03, dmg: 3, r: 5, n: 3, wait: 4, el: 'holy' }, { p: 0.04, dmg: 4 }], { god: true }),
};
export const LAIRS = Object.keys(LAIR);
/** the names of the pieces: a hat, its divine form, the coat, the piece that is seen on the figure as well, and shoes or a trinket */
export const helmOf = k => `${k}helm`, riseOf = k => `${k}rise`;
const coatOf = k => typeof LAIR[k].coat === 'string' ? LAIR[k].coat : `${k}coat`, backOf = k => k + (LAIR[k].back[0] === 'cape' ? 'mantle' : 'aegis'), footOf = k => typeof LAIR[k].foot === 'string' ? LAIR[k].foot : k + (LAIR[k].foot[0] === 'ring' ? 'seal' : 'stride');
/** the four of a boss, the hat first */
export const piecesOf = k => [helmOf(k), coatOf(k), backOf(k), footOf(k)];
/** { the divine form: the hat it was }, and the other way round */
export const WAS = Object.fromEntries(LAIRS.map(k => [riseOf(k), helmOf(k)])), BECOMES = Object.fromEntries(LAIRS.map(k => [helmOf(k), riseOf(k)]));

const rank = k => LAIR[k].god ? { god: true } : {}, up = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, k === 'sp' || k === 'atk' ? Math.round(v * DIVINE) : Math.round(v * DIVINE * 1e4) / 1e4]));
const cost = (k, hat) => hat ? 3000 + LAIR[k].lv * 500 : 1500 + LAIR[k].lv * 250;
/** the hats, for wares.js. lair = whose it is */
export const HELMS = Object.fromEntries([...LAIRS.map(k => { const [name, gives] = LAIR[k].hat; return [helmOf(k), { slot: 'hat', name, lv: LAIR[k].lv, from: '', worth: cost(k, 1), lair: k, ...rank(k), ...gives }]; }), ...LAIRS.map(k => { const [name, gives] = LAIR[k].hat; return [riseOf(k), { slot: 'hat', name: `${name} ขั้นเทวะ`, lv: LAIR[k].lv, from: '', worth: cost(k, 1) * 3, lair: k, rise: true, ...rank(k), ...up(gives) }]; })]);
export const HELM_FOUR = Object.fromEntries(LAIRS.flatMap(k => [helmOf(k), riseOf(k)].map(i => [i, LAIR[k].hat[2]])));
/** the rest of the dress, for gear.js */
export const DRESS = Object.fromEntries(LAIRS.flatMap(k => { const L = LAIR[k], one = (slot, name, gives, four) => ({ slot, name, lv: L.lv, gear: true, four, drops: [], lair: k, worth: cost(k), ...rank(k), ...gives }); return [typeof L.coat === 'string' ? null : [coatOf(k), one('armor', ...L.coat)], [backOf(k), one(...L.back)], typeof L.foot === 'string' ? null : [footOf(k), one(...L.foot)]].filter(Boolean); }));
/** [[thing, how often]] of a boss: what is new here, not the two pieces that it had before */
export const fallsFrom = k => piecesOf(k).filter(i => HELMS[i] || DRESS[i]).map(i => [i, HELMS[i] ? TROPHY.hat : TROPHY.piece]);
/** the sets, for sets.js: { name of the set: { name, of, at, lair } } */
export const LAIR_SETS = Object.fromEntries(LAIRS.map(k => [`${k}lair`, { name: LAIR[k].set, of: piecesOf(k), at: LAIR[k].at, lair: k }]));

/** how a number stands in the words of a power: shares as so many in a hundred */
const told = q => ({ ...q, p: Math.round(q.p * 100), k: Math.round((Array.isArray(q.k) ? q.k[0] : q.k || 0) * 100), k2: Math.round((q.k?.[1] || 0) * 100), heal: Math.round((q.heal || 0) * 100) });
/** what a hat can do of what its boss can, in the words of soulpowers.js: { the hat: power } */
export const HELM_POWERS = Object.fromEntries(LAIRS.flatMap(k => { const [name, text, q, more] = LAIR[k].power, one = o => ({ name, text: text(told(o)), ...o }); return [[helmOf(k), one(q)], [riseOf(k), one({ ...q, ...more })]]; }));

// ---- what the smith of the town keeps for whoever has found nothing better yet: plain, without a hole, dear, and a little weaker than what the creatures of that level leave behind
const plain = (slot, name, lv, ask, gives, four) => ({ slot, name, lv, gear: true, four, drops: [], shop: 'smith', plain: true, ask, ...gives });
export const SMITHY = {
  smithleather: plain('armor', 'เกราะหนังช่างฟอก', 10, 6000, { hearts: 0.45, def: 0.008 }, 'vit str agi luk'), smithchain: plain('armor', 'เกราะห่วงช่างตี', 20, 18000, { hearts: 0.62, def: 0.013 }, 'vit str dex luk'), smithplate: plain('armor', 'เกราะแผ่นเหล็กกล้า', 30, 38000, { hearts: 0.78, def: 0.016 }, 'vit str luk dex'), smithknight: plain('armor', 'เกราะอัศวินเหล็กเงิน', 40, 70000, { hearts: 0.9, def: 0.019 }, 'vit str dex agi'),
  oakshield: plain('shield', 'โล่ไม้ขอบเหล็ก', 10, 4000, { def: 0.011 }, 'vit str luk agi'), ironshield: plain('shield', 'โล่เหล็กกลม', 20, 12000, { def: 0.014 }, 'vit str luk agi'), steelshield: plain('shield', 'โล่เหล็กกล้าทรงว่าว', 30, 25000, { def: 0.017 }, 'vit str luk agi'), towershield: plain('shield', 'โล่หอเหล็กเงิน', 40, 45000, { def: 0.02 }, 'vit str luk agi'),
  smithboots: plain('shoes', 'รองเท้าหนังเดินทาง', 10, 3500, { speed: 0.012, hearts: 0.15 }, 'agi vit str luk'), smithstuds: plain('shoes', 'รองเท้าหนังหุ้มเหล็ก', 20, 10000, { speed: 0.016, hearts: 0.15 }, 'agi vit str luk'), smithsteel: plain('shoes', 'รองเท้าเหล็กกล้า', 30, 22000, { speed: 0.018, hearts: 0.3 }, 'vit agi str luk'), smithsilver: plain('shoes', 'รองเท้าอัศวินเหล็กเงิน', 40, 40000, { speed: 0.021, hearts: 0.35 }, 'vit agi str luk'),
};
/** and what he asks for a weapon of the steps 2 to 4 of the class that stands before him: a good deal more than it is worth, for elsewhere it has to be found */
export const ARM_ASK = [0, 0, 18000, 45000, 90000];
