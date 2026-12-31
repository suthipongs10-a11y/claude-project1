// The mini-bosses: two or three of them in every land, each with a few places of its own. One stands there, somebody fells it, and after a
// while it comes back at another of its places. Stronger than all ordinary creatures of the land and weaker than its boss: a few moves with a
// name and a plain blow, rage once near the end, none of the great patterns. Imports nothing, like the packs in realms.js: a server can read it.
//
//   WHO: { kind: [level, name, land, drops (see bestiary.js)] }     SPOTS: { kind: [[x, z], ...] } in the measure of its land
//   kinds(k): { kind: the rest of its line in beasts.js }, k = the moves that are handed out there
//   AWAY: seconds until it comes back [least, most]                 near: metres from which it is announced
export const AWAY = [240, 360], NEAR = 34;

export const WHO = {
  darkboar: [10, 'หมูป่าทมิฬ', 'home', [['meat', 1, 0, 3], ['tusk', 1, 0, 3], ['*1', 0.35], ['knuckle', 0.25, 4], ['ore', 1, 0, 3], ['core', 0.2], ['eboar', 0.03], ['lamp', 0.12], ['fairywing', 0.01]]],
  roc: [12, 'นกยักษ์ผาลม', 'home', [['berry', 1, 0, 3], ['ore', 1, 0, 3], ['cap', 0.25, 4], ['*1', 0.35], ['*2', 0.05], ['plume', 0.15], ['core', 0.25], ['lamp', 0.12], ['fairywing', 0.015]]],
  bear: [15, 'หมีเฒ่าเกราะไม้', 'forest', [['honey', 1, 0, 4], ['meat', 1, 0, 3], ['@2', 0.25, 5], ['*2', 0.2], ['ore', 1, 0, 3], ['core', 0.35], ['lamp', 0.12], ['leafwing', 0.012]]],
  toad: [18, 'พญาคางคกหนองพิษ', 'forest', [['fungus', 1, 0, 4], ['herb', 1, 0, 3], ['@2', 0.28, 5], ['*2', 0.22], ['frog', 0.05, 30], ['ore', 1, 0, 4], ['core', 0.4], ['eshroom', 0.05], ['lamp', 0.12], ['leafwing', 0.01]]],
  antlion: [22, 'แมลงช้างหลุมทราย', 'desert', [['chili', 1, 0, 3], ['claw', 1, 0, 3], ['*2', 0.4], ['ore', 1, 0, 4], ['core', 0.5], ['lamp', 0.12], ['clockwing', 0.01]]],
  lizard: [25, 'กิ้งก่าเกราะศิลา', 'desert', [['meat', 1, 0, 3], ['ore', 1, 0, 6], ['*2', 0.45], ['shades', 0.25, 4], ['core', 0.6], ['ecactus', 0.05], ['lamp', 0.12], ['clockwing', 0.012]]],
  alpha: [30, 'จ่าฝูงเขี้ยวเหมันต์', 'snow', [['meat', 1, 0, 3], ['wolf', 0.3, 4], ['@3', 0.25, 5], ['*3', 0.18], ['ore', 1, 0, 4], ['core', 0.7], ['ewolf', 0.025], ['lamp', 0.14], ['frostwing', 0.012]]],
  walrus: [33, 'วอลรัสงาแก้ว', 'snow', [['meat', 1, 0, 4], ['flake', 1, 0, 3], ['@3', 0.28, 5], ['*3', 0.2], ['viking', 0.1], ['ore', 1, 0, 5], ['core', 0.75], ['efrost', 0.04], ['lamp', 0.14], ['frostwing', 0.01]]],
  cerberus: [37, 'สุนัขสามหัวเฝ้าลาวา', 'volcano', [['meat', 1, 0, 4], ['chili', 1, 0, 3], ['*3', 0.35], ['fangs', 0.3, 4], ['ore', 1, 0, 5], ['core', 0.8], ['esalamander', 0.04], ['lamp', 0.14], ['dragonwing', 0.01]]],
  titan: [39, 'ยักษ์หินหลอมเหลว', 'volcano', [['ore', 1, 0, 9], ['@4', 0.25, 5], ['*4', 0.12], ['core', 1], ['heart', 0.08], ['eimp', 0.04], ['lamp', 0.14], ['dragonwing', 0.01]]],
  phoenix: [41, 'หงส์เพลิงอมตะ', 'volcano', [['chili', 1, 0, 3], ['@4', 0.28, 5], ['*4', 0.14], ['plume', 0.3], ['ore', 1, 0, 6], ['core', 1], ['sunlamp', 0.05], ['phoenixwing', 0.02]]],
  scarecrow: [45, 'หุ่นไล่กาหัวฟักทอง', 'graveyard', [['berry', 1, 0, 4], ['shard', 1, 0, 3], ['*4', 0.3], ['bone', 0.3, 4], ['ore', 1, 0, 6], ['core', 1], ['jester', 0.03], ['lamp', 0.15], ['fallenwing', 0.01]]],
  gargoyle: [48, 'การ์กอยล์หอระฆัง', 'graveyard', [['ore', 1, 0, 9], ['shard', 1, 0, 3], ['@5', 0.25, 5], ['*5', 0.08], ['core', 1, 0, 2], ['devil', 0.02], ['lamp', 0.15], ['fallenwing', 0.012]]],
  dullahan: [51, 'อัศวินไร้หัว', 'graveyard', [['%1', 0.22, 5], ['&1', 0.08], ['shard', 1, 0, 4], ['@5', 0.28, 5], ['*5', 0.1], ['halo', 0.08], ['ore', 1, 0, 7], ['core', 1, 0, 2], ['eghost', 0.04], ['emare', 0.015], ['lamp', 0.15], ['fallenwing', 0.012]]],
  oni: [56, 'ยักษ์เขาแดงกระบองหนาม', 'bamboo', [['%1', 0.25, 4], ['&1', 0.12], ['meat', 1, 0, 4], ['ore', 1, 0, 8], ['@5', 0.3, 4], ['*5', 0.15], ['kabuto', 0.05, 30], ['core', 1, 0, 2], ['lamp', 0.16], ['sunlamp', 0.05], ['fallenwing', 0.01]]],
  ninetail: [62, 'จิ้งจอกเก้าหาง', 'bamboo', [['honey', 1, 0, 4], ['shard', 1, 0, 4], ['*5', 0.18], ['nimbus', 0.03, 40], ['ore', 1, 0, 6], ['core', 1, 0, 2], ['@6', 0.12, 8], ['sunlamp', 0.06], ['stormwing', 0.01]]],
  loong: [68, 'มังกรเมฆาสายฝน', 'bamboo', [['%2', 0.22, 5], ['&2', 0.08], ['herb', 1, 0, 4], ['shard', 1, 0, 5], ['@6', 0.25, 5], ['*6', 0.08], ['heart', 0.12], ['ore', 1, 0, 8], ['core', 1, 0, 3], ['lamp', 0.16], ['stormwing', 0.012], ['oceanwing', 0.012]]],
  centipede: [76, 'ตะขาบยักษ์เกราะดำ', 'webs', [['%2', 0.25, 4], ['&2', 0.12], ['claw', 1, 0, 5], ['shard', 1, 0, 4], ['*6', 0.12], ['@6', 0.2, 6], ['ore', 1, 0, 10], ['core', 1, 0, 3], ['lamp', 0.17], ['butterflywing', 0.01]]],
  maneater: [84, 'บุปผากลืนวิญญาณ', 'webs', [['%3', 0.22, 5], ['&3', 0.08], ['herb', 1, 0, 6], ['honey', 1, 0, 4], ['@6', 0.28, 5], ['*6', 0.14], ['eyes', 0.25, 4], ['ore', 1, 0, 8], ['core', 1, 0, 3], ['sunlamp', 0.07], ['butterflywing', 0.015]]],
  wyrm: [93, 'มังกรอัฐิ', 'ossuary', [['%3', 0.25, 4], ['&3', 0.12], ['shard', 1, 0, 7], ['*6', 0.25], ['*7', 0.05], ['@6', 0.3, 4], ['heart', 0.15], ['ore', 1, 0, 11], ['core', 1, 0, 4], ['edragon', 0.02], ['lamp', 0.18], ['bonewing', 0.015]]],
  headsman: [101, 'เพชฌฆาตหน้ากากเหล็ก', 'ossuary', [['%4', 0.2, 6], ['&4', 0.06], ['shard', 1, 0, 7], ['@7', 0.25, 5], ['*7', 0.08], ['regal', 0.2, 5], ['ore', 1, 0, 12], ['core', 1, 0, 4], ['sunlamp', 0.08], ['demonwing', 0.015]]],
  minotaur: [108, 'มิโนทอร์เขาทองคำ', 'crimson', [['%4', 0.25, 4], ['&4', 0.1], ['meat', 1, 0, 8], ['*7', 0.12], ['@7', 0.22, 6], ['ore', 1, 0, 14], ['core', 1, 0, 5], ['pharaoh', 0.04, 30], ['lamp', 0.18], ['garudawing', 0.01]]],
  sobek: [114, 'เทพจระเข้ทมิฬ', 'crimson', [['%5', 0.15, 7], ['&5', 0.04], ['chili', 1, 0, 6], ['shard', 1, 0, 8], ['*7', 0.14], ['@7', 0.25, 5], ['veil', 0.22, 5], ['ore', 1, 0, 14], ['core', 1, 0, 6], ['sunlamp', 0.09], ['garudawing', 0.012]]],
  kraken: [87, 'คราเคนแห่งเหวลึก', 'trench', [['%3', 0.24, 4], ['&3', 0.1], ['shard', 1, 0, 6], ['*6', 0.25], ['@6', 0.3, 4], ['ore', 1, 0, 11], ['core', 1, 0, 4], ['lamp', 0.18], ['sunlamp', 0.07], ['oceanwing', 0.015]]],
  fallen: [120, 'เทวทูตปีกดำ', 'crimson', [['%5', 0.25, 5], ['&5', 0.08], ['shard', 1, 0, 10], ['@7', 0.35, 4], ['*7', 0.2], ['tiara', 0.05, 30], ['ore', 1, 0, 14], ['core', 1, 0, 7], ['sunlamp', 0.1], ['galaxywing', 0.01]]],
};
export const MINI = Object.keys(WHO);

/** the places of each, in metres of its land: open ground, so that it can be seen, away from the camp, from crystals and from the lair of the great boss */
export const SPOTS = {
  darkboar: [[25, 39], [-49, 26], [-154, -37]], roc: [[27, -37], [46, -10], [41, -26]], bear: [[-16, 13], [-7, 18], [-49, 46]], toad: [[-88, -35], [-108, -22], [-58, 13]],
  antlion: [[-34, -11], [-16, 37], [-7, 13]], lizard: [[-97, 7], [-103, 43], [-19, -44]], alpha: [[-79, 22], [-7, 22], [-43, 16]], walrus: [[-30, -6], [-109, -14], [2, -32]],
  cerberus: [[-34, 22], [-76, 16], [-7, 22]], titan: [[-76, -17], [-46, -14], [-109, -14]], phoenix: [[-88, -44], [-28, -2], [-4, 1]],
  scarecrow: [[-64, 31], [-19, 28], [-79, 31]], gargoyle: [[-7, -23], [-88, -11], [-34, -11]], dullahan: [[-14, -4], [-51, 12], [-102, 8]],
  oni: [[-67, 40], [-13, 43], [-9, 8]], ninetail: [[-46, 4], [-88, 10], [-14, -34]], loong: [[-104, -40], [4, -6], [-70, -29]], centipede: [[-85, 28], [-1, 19], [-94, -8]], maneater: [[-76, -41], [-10, -23], [1, -33]],
  wyrm: [[-40, 28], [-16, 37], [-94, -32]], headsman: [[-61, 17], [-98, -14], [-4, -32]], minotaur: [[-24, 14], [-43, 40], [-13, 37]], sobek: [[2, 16], [-97, -11], [-93, 23]], fallen: [[-16, -35], [-97, -43], [1, -15]],
  kraken: [[-51, -6], [-99, -14], [-7, -40]] };
export const spotsOf = land => MINI.filter(k => WHO[k][2] === land).map(kind => ({ kind, at: SPOTS[kind], mini: true }));
/** which of its places it is at now. The same for everybody who looks at the same moment: a party finds it together. ms = the time of day */
export const TURN = 3e5, placeOf = (kind, ms) => { let h = 0; for (const c of kind) h += c.charCodeAt(0); return (h + Math.floor(ms / TURN)) % SPOTS[kind].length; };

export const kinds = k => {
  const { R, AURA, foe, frost, fire, heal, shadow, venom, earth, silk, wind, storm, holy, gold, dir, ahead, lead, around, blow, charge, pounce, volley, line, blink, guard, summon, burrow, swoop, cloud, clamp, lerp, angDiff, TAU } = k;
  const soul = { id: 'soul', i: 8, c: [0.08, 1.75, 1.35], hot: [1.1, 2.6, 2.25], css: '#7df5dc' }, low = (m, h) => m.hp < m.max * h, T = m => m.toTarget();
  /** n circles on a ring round a place */
  const ring = (m, x, z, d, n, r, t, a, au) => { for (let i = 0; i < n; i++) m.tell(...around(x, z, d, a + i / n * TAU), r, t, p => m.burst(p, au), { keep: true }); };
  /** a wide sweep: circles side by side, a = how far it goes to either side, d = metres ahead */
  const sweep = (m, d, r, t, A, au) => A.forEach((a, i) => m.tell(...ahead(m, d, a * m.side), r, (t + i * 0.07) / m.rate, p => m.burst(p, au, i === A.length >> 1)));
  /** a flash of lightning into a circle */
  const flash = (m, x, z, r, t) => m.tell(x, z, r, t, p => { m.arena.vfx.bolt(p.x, p.y, p.z, 6, storm, 0.2); m.burst(p, storm, r > 1.6); }, { keep: true });
  /** spikes that follow the target's steps */
  const chase = (m, n, gap, r, t, au, last) => { for (let i = 0; i < n; i++) m.later(i * gap, () => { const g = T(m); if (g) m.tell(...lead(g, i % 3 === 2 ? 0.5 : 0.1), i === n - 1 && last || r, t, p => m.burst(p, au, i === n - 1), { keep: true }); }); };
  /** all of them are big, slow to be moved, and stand a while when their great move is over */
  const mini = (o, skills) => ({ mini: true, heavy: true, strong: true, ...o, skills });
  return {
    // ---- the river land
    darkboar: mini({ k: 110, dmg: 0.95, size: 1.0, tall: 0.95, v: 2.9, stride: 1.05, lope: 2.8, gait: 'run', au: shadow }, [
      { a: 'gore', ...blow(1.7, 1.45, 0.6, null, { cd: 1.8 }) },
      { n: 'พุ่งขวิดทมิฬ', a: 'roar', p: 3, r: [3, 12], cd: 6.5, ...charge(12, 11, { w: 0.95, daze: 2.2 }) },
      { n: 'เสยงาสะเทือนดิน', a: 'gore', p: 2, cd: 6, w: 0.9, armor: true, ...line(4, 1.7, 1.15, { au: shadow, r: [0, 7.5] }) },
      { n: 'เรียกฝูงหมูป่า', a: 'roar', hp: [0.5], ...summon('boar', 2, { au: shadow }) }]),
    roc: mini({ k: 90, dmg: 0.88, size: 0.95, tall: 1.2, v: 2.9, stride: 1.6, au: wind }, [
      { a: 'peck', ...blow(1.6, 1.35, 0.5, null, { cd: 1.6 }) },
      { n: 'ขนนกสายลม', a: 'gust', p: 2, cd: 5, w: 0.75, ...volley(7, 0.2, { au: wind, v: 9, t: 1.2, look: 'dart', w: 0.24 }, { r: [2, 11] }) },
      { n: 'โฉบกรงเล็บ', p: 3, r: [2.5, 16], cd: 10, w: 0.45, rec: 0.4, ...swoop(3.6, 1.3, 1.05, 2.6, 8.5, { end: m => m.daze(2.0, 'ปีกล้า!') }) }]),

    // ---- the elder forest
    bear: mini({ k: 150, dmg: 1.05, size: 1.0, tall: 1.2, v: 2.7, stride: 1.2, lope: 3.2, gait: 'run', au: earth }, [
      { a: 'swipe', next: 1, cd: 2, w: 0.6, rec: 0.3, r: [0, 3.2], arc: -0.2, go: m => sweep(m, 1.9, 1.15, 0.56, [-0.6, 0, 0.6], foe) },
      { n: 'ตะปบซ้ำ', a: 'swipe', cd: 5, w: 0.5, rec: 0.55, r: [0, 3.6], arc: -0.2, go: m => { m.side *= -1; sweep(m, 2.1, 1.25, 0.46, [-0.6, 0, 0.6], earth); } },
      { n: 'ทุ่มตัวถล่มป่า', a: 'slam', p: 2, cd: 6.5, w: 1.0, armor: true, r: [0, 8], rec: 0.7, go: m => m.tell(...ahead(m, 1.9), 2.1, 1.0 / m.rate, p => m.burst(p, earth, true)), hit: m => { for (let i = 0; i < 4; i++) { const q = ahead(m, 4.2 + i * 1.7); m.later(0.1 * i, () => m.tell(...q, 1.05, 0.6, p => m.burst(p, earth), { keep: true })); } } },
      { n: 'คำรามพงไพร', a: 'roar', p: 2, r: [2, 11], cd: 11, w: 0.9, rec: 0.5, armor: true, hit: (m, g) => { m.arena.sound.roar(); m.arena.quakeAt(m, 0.6); if (g) ring(m, g.P.x, g.P.z, 2.6, 6, 1.0, 0.95, R(), earth); } }]),
    toad: mini({ k: 150, dmg: 0.95, size: 1.15, tall: 1.05, v: 1.9, stride: 1.1, au: venom }, [
      { a: 'leap', cd: 1.2, r: [0, 4.4], w: 0.45, ...pounce(0.5, 1.2, 1.7, { reach: 3.4, w: 0.45, rec: 0.5 }) },
      { n: 'ลิ้นตวัด', a: 'tongue', p: 3, r: [1.5, 7.5], cd: 4, w: 0.7, rec: 0.6, go: m => m.lane(7.5, 0.7, 0.7 / m.rate), hit: m => { m.arena.sound.slash(2, 0.5); const once = new Set(); for (let d = 1.4; d < 7.4; d += 0.7) { const [x, z] = ahead(m, d); m.arena.smash(m, x, m.y, z, 0.7, 1, 1.6, once); } for (const f of once) if (f.P.hearts > 0 && f.P.safe > 0) f.P.mire = 1.4; } },
      { n: 'กระโดดทับ', a: 'leap', p: 2, r: [2.5, 11], cd: 7, w: 0.6, ...pounce(0.85, 3.4, 2.6, { w: 0.6, reach: 9, au: venom, big: true, rec: 0.8, land: (m, p) => cloud(m, p, 2.2, 3.5, venom, { dmg: true }) }) },
      { n: 'ฝนน้ำพิษ', a: 'spit', p: 2, r: [2, 11], cd: 8, w: 0.8, rec: 0.6, hit: (m, g) => { for (let i = 0; i < 5; i++) { const q = g ? i ? around(g.P.x, g.P.z, 2.7, i / 4 * TAU + 0.4) : lead(g, 0.4) : ahead(m, 3 + i); m.lob(...q, { r: 1.25, t: 0.95 + i * 0.09, au: venom, look: 'orb', fn: p => cloud(m, p, 1.35, 3.2, venom, { dmg: true }) }); } } }]),

    // ---- the desert
    antlion: mini({ k: 230, dmg: 1.05, size: 1.1, tall: 0.95, v: 2.2, stride: 1.15, au: earth }, [
      { a: 'bite', ...blow(1.8, 1.45, 0.55, null, { cd: 1.7 }) },
      { n: 'หลุมทรายดูด', a: 'spray', p: 2, r: [2, 11], cd: 9, w: 0.8, rec: 0.6, hit: (m, g) => { if (!g) return; const x = g.P.x, z = g.P.z; m.tell(x, z, 2.7, 0.8, p => { m.burst(p, earth, true); cloud(m, p, 2.6, 4.5, earth, { mire: true }); }, { keep: true }); m.later(1.9, () => m.tell(x, z, 1.7, 0.75, p => m.burst(p, foe), { keep: true })); } },
      { n: 'มุดทรายงับขา', a: 'spray', p: 3, cd: 10, ...burrow(1.8, 2.3, { r: [3, 18] }) },
      { n: 'สาดทราย', a: 'spray', cd: 5, w: 0.65, ...volley(6, 0.22, { au: earth, v: 8, t: 1.05, look: 'orb', w: 0.3, mire: 1.0 }, { r: [2, 8] }) }]),
    lizard: mini({ k: 180, dmg: 0.8, size: 1.1, tall: 0.8, v: 2.9, stride: 1.15, lope: 2.0, gait: 'run', au: gold }, [
      { a: 'tail', r: [0, 3.2], cd: 1.8, w: 0.6, rec: 0.5, go: m => sweep(m, 2.0, 1.2, 0.56, [-0.6, 0, 0.6], foe) },
      { n: 'ฟาดหางกระบอง', a: 'tail', p: 3, r: [0, 3.2], cd: 4.5, w: 0.8, act: 0.4, rec: 0.55, armor: true, go: m => m.tell(m.x, m.z, 3.5, 0.95 / m.rate, p => m.burst(p, earth, true)), run: (m, dt) => m.dusty(dt, 40, 1.6) },
      { n: 'พุ่งชนเกราะศิลา', a: 'roar', p: 2, r: [3, 13], cd: 7, ...charge(12, 11.5, { w: 0.85, daze: 2.0 }) },
      { n: 'หนามศิลาผุด', a: 'roar', p: 2, r: [1, 10], cd: 8, w: 0.85, rec: 0.6, hit: m => chase(m, 5, 0.36, 1.25, 0.8, earth, 1.7) }]),

    // ---- the snow
    alpha: mini({ k: 260, dmg: 1.05, size: 0.95, tall: 1.0, v: 3.6, stride: 1.4, lope: 3.8, gait: 'run', au: frost }, [
      { a: 'claw', next: 1, ...blow(1.7, 1.4, 0.45, null, { cd: 1.5, rec: 0.25, arc: -0.2 }) },
      { n: 'กรงเล็บเหมันต์', a: 'claw', p: 2, cd: 5.5, w: 0.7, ...line(4, 1.7, 1.05, { au: frost, r: [0, 7.5], land: (m, p) => cloud(m, p, 1.0, 2, frost, { mire: true }) }) },
      { n: 'กระโจนขย้ำ', a: 'claw', p: 3, r: [3, 10], cd: 6, w: 0.5, ...pounce(0.55, 1.8, 2.0, { w: 0.5, reach: 9, au: frost, big: true, rec: 0.6 }) },
      { n: 'หอนเรียกฝูง', a: 'howl', hp: [0.6], ...summon('wolf', 2, { au: frost, hit: m => { m.arena.sound.howl(); m.arena.vfx.ring(m.x, m.y, m.z, 4, frost, 0.6); m.arena.call(m, 'wolf', 2); } }) }]),
    walrus: mini({ k: 270, dmg: 1.05, size: 1.2, tall: 1.05, v: 1.8, stride: 1.2, au: frost }, [
      { a: 'slam', ...blow(1.9, 1.5, 0.65, null, { cd: 2 }) },
      { n: 'ไถลพุงฝ่าหิมะ', a: 'slam', p: 3, r: [3, 13], cd: 7, ...charge(12.5, 10.5, { w: 0.85, loop: 'slide', daze: 2.4 }) },
      { n: 'งาแก้วปักพื้น', a: 'slam', p: 2, r: [0, 8], cd: 6.5, w: 0.95, rec: 0.7, armor: true, go: m => m.tell(...ahead(m, 2.0), 1.9, 0.95 / m.rate, p => m.burst(p, frost, true)), hit: m => { for (const f of [-0.45, 0, 0.45]) for (let i = 0; i < 3; i++) { const q = ahead(m, 4.3 + i * 1.8, f); m.later(0.1 * i, () => m.tell(...q, 1.05, 0.65, p => m.burst(p, frost), { keep: true })); } } },
      { n: 'เสียงคำรามเยือกแข็ง', a: 'roar', p: 2, r: [0, 5], cd: 9, w: 0.95, rec: 0.6, armor: true, go: m => m.tell(m.x, m.z, 3.6, 0.95 / m.rate, p => { m.burst(p, frost, true); cloud(m, p, 3.2, 2.6, frost, { mire: true }); }) }]),

    // ---- the volcano
    cerberus: mini({ k: 250, dmg: 1.05, size: 1.1, tall: 1.1, v: 3.3, stride: 1.3, lope: 3.6, gait: 'run', au: fire }, [
      { a: 'bite', r: [0, 3.4], cd: 2, w: 0.55, rec: 0.4, go: m => [-0.55, 0.55, 0].forEach((a, i) => m.tell(...ahead(m, 2.1, a), 1.05, (0.5 + i * 0.17) / m.rate, p => m.burst(p, foe))) },
      { n: 'เพลิงสามสาย', a: 'breath', p: 3, r: [0.5, 8], cd: 5.5, w: 0.95, act: 0.8, rec: 0.6, armor: true, go: m => { for (const a of [-0.62, 0, 0.62]) for (const [d, r, t] of [[2.6, 0.95, 0], [4.6, 1.2, 0.1], [6.9, 1.45, 0.2]]) m.tell(...ahead(m, d, a), r, (0.98 + t) / m.rate, p => { m.burst(p, fire); if (d > 6) cloud(m, p, 1.1, 2, fire, { dmg: true }); }); }, run: (m, dt) => { const h = m.h; for (const a of [-0.62, 0, 0.62]) { m.h = h + a; m.breathe(dt * 0.5, fire, 7.4, 0.3); } m.h = h; } },
      { n: 'ตะลุยประตูนรก', a: 'bite', p: 2, r: [3, 13], cd: 7, ...charge(12.5, 12.5, { w: 0.8, daze: 2.0, hit: m => { m.kt = 0; }, run: (m, dt) => { const s = m.slide(12.5 * m.rate, dt); m.touch(m.size + 0.45); if ((m.kt -= dt) < 0) { m.kt = 0.2; cloud(m, m, 0.95, 2.2, fire, { dmg: true }); } if (s === 'wall') m.daze(2.0); return !!s; } }) }]),
    titan: mini({ k: 285, dmg: 0.95, size: 1.15, tall: 1.5, v: 1.8, stride: 1.2, au: fire }, [
      { a: 'slam', ...blow(2.0, 1.7, 0.75, null, { cd: 2.2 }) },
      { n: 'กำปั้นลาวา', a: 'slam', p: 3, r: [0, 5], cd: 5.5, w: 1.0, rec: 0.7, armor: true, go: m => m.tell(...ahead(m, 2.2), 2.5, 1.0 / m.rate, p => { m.burst(p, fire, true); m.arena.quakeAt(m, 0.7); cloud(m, p, 1.9, 3.2, fire, { dmg: true }); }) },
      { n: 'ขว้างก้อนลาวา', a: 'throw', p: 3, r: [4, 14], cd: 5, w: 0.8, rec: 0.6, hit: (m, g) => { if (!g) return; const L = [lead(g, 0.5), ...(low(m, 0.6) ? [around(g.P.x, g.P.z, 3.2), around(g.P.x, g.P.z, 3.2)] : [])]; L.forEach((q, i) => m.lob(...q, { r: 1.9, t: 1.05 + i * 0.16, au: fire, look: 'rock', ball: fire, fn: p => cloud(m, p, 1.4, 2.4, fire, { dmg: true }) })); } },
      { n: 'ปะทุจากใต้พิภพ', a: 'roar', p: 2, r: [0, 12], cd: 10, w: 0.95, rec: 0.7, armor: true, hit: m => { m.arena.sound.roar(); m.arena.quakeAt(m, 0.8); chase(m, 6, 0.32, 1.35, 0.85, fire, 2.0); } }]),
    phoenix: mini({ k: 230, dmg: 1.05, size: 0.95, tall: 1.3, float: true, v: 2.9, keep: [2.2, 5.5], au: fire }, [
      { a: 'gust', r: [0, 3.4], cd: 2.4, w: 0.6, rec: 0.4, go: m => m.tell(...ahead(m, 1.8), 1.6, 0.6 / m.rate, p => m.burst(p, fire)) },
      { n: 'ฝนขนนกเพลิง', a: 'gust', p: 3, r: [2, 12], cd: 6, w: 0.7, rec: 0.5, hit: (m, g) => { if (g) for (let i = 0; i < 7; i++) m.later(i * 0.11, () => { const t = T(m) || g, q = i % 3 ? around(t.P.x, t.P.z, 1.4 + R() * 2.6) : lead(t, 0.4); m.rain(...q, 1.15, 0.95, fire); }); } },
      { n: 'โฉบเพลิงผลาญ', p: 3, r: [2, 16], cd: 10, w: 0.4, rec: 0.5, ...swoop(3.4, 1.2, 1.0, 2.7, 9, { slam: (m, p) => cloud(m, p, 2.2, 2.6, fire, { dmg: true }), end: m => m.daze(1.9, 'ไฟมอดลงชั่วครู่') }) },
      { n: 'คืนชีพจากเถ้าถ่าน', a: 'nova', hp: [0.28], r: [0, 40], w: 0.8, act: 2.6, hold: true, rec: 0.6, armor: true, at: 0.55, hit: m => { m.shell = true; m.k0 = m.hp; m.arena.overlay.text(m.x, m.y + 4, m.z, 'กำลังจะคืนชีพ', fire.css, 1.05); },
        run: (m, dt, u) => { m.mend(0.17 / 2.6 * dt); if (R() < dt * 40) m.arena.vfx.motes(m.x, m.y + 0.3, m.z, 1.3, fire, 2, 3); }, end: m => { m.shell = false; if (m.alive) m.tell(m.x, m.z, 4.2, 0.9, p => { m.burst(p, fire, true); m.arena.quakeAt(m, 0.7); }, { keep: true }); } }]),

    // ---- the moonlit graves
    scarecrow: mini({ k: 300, dmg: 1.1, size: 0.8, tall: 1.5, v: 2.7, stride: 1.35, au: fire }, [
      { a: 'slash', next: 1, r: [0, 3.8], cd: 2, w: 0.65, rec: 0.35, arc: -0.2, go: m => sweep(m, 2.4, 1.15, 0.6, [-0.75, -0.25, 0.25, 0.75], foe) },
      { n: 'เคียวเก็บเกี่ยว', a: 'slash', p: 2, r: [0, 4.4], cd: 6, w: 0.75, rec: 0.7, arc: -0.2, armor: true, go: m => { m.side *= -1; for (let i = 0; i < 7; i++) m.tell(...ahead(m, 2.7, (i / 7 * TAU) * m.side), 1.25, (0.6 + i * 0.09) / m.rate, p => m.burst(p, fire)); } },
      { n: 'ฝูงอีกาจิก', a: 'cast', p: 3, r: [2, 13], cd: 6, w: 0.65, rec: 0.5, hit: (m, g) => { m.arena.sound.flap?.(); const a = g ? dir(m, g) : m.h; for (let i = 0; i < 6; i++) m.later(i * 0.1, () => m.bolt(a + (i - 2.5) * 0.42, { au: shadow, v: 6.4, t: 1.9, look: 'dart', w: 0.28, home: 1.5 })); } },
      { n: 'ระเบิดฟักทอง', a: 'cast', p: 2, r: [2, 11], cd: 7.5, w: 0.7, rec: 0.6, hit: (m, g) => { if (g) for (let i = 0; i < 4; i++) m.lob(...(i ? around(g.P.x, g.P.z, 2.6, i / 3 * TAU + R()) : lead(g, 0.45)), { r: 1.6, t: 1.0 + i * 0.14, au: fire, look: 'rock', ball: fire, fn: p => cloud(m, p, 1.2, 2, fire, { dmg: true }) }); } }]),
    gargoyle: mini({ k: 290, dmg: 1.1, size: 1.0, tall: 1.4, v: 2.5, stride: 1.6, au: frost }, [
      { a: 'claw', ...blow(1.8, 1.5, 0.55, null, { cd: 1.8, arc: -0.2 }) },
      { n: 'ร่างศิลา', p: 2, cd: 13, when: m => low(m, 0.75), ...guard({ act: 2.2, end: m => { m.shell = false; if (m.alive) ring(m, m.x, m.z, 2.9, 8, 1.15, 0.7, R(), earth); } }) },
      { n: 'ดิ่งจากหอระฆัง', p: 3, r: [2.5, 17], cd: 9.5, w: 0.4, rec: 0.5, ...swoop(4.0, 1.3, 1.0, 2.7, 9, { slam: m => m.arena.quakeAt(m, 0.8), end: m => m.daze(2.0) }) },
      { n: 'ระฆังวิญญาณ', a: 'roar', p: 2, r: [0, 9], cd: 8, w: 0.85, rec: 0.6, armor: true, hit: m => { m.arena.sound.roar(); for (let j = 0; j < 2; j++) m.later(j * 0.55, () => { for (let i = 0; i < 9; i++) m.bolt((i + j * 0.5) / 9 * TAU, { au: frost, v: 5.6, t: 1.5, look: 'orb', w: 0.36 }); }); } }]),
    dullahan: mini({ k: 330, dmg: 0.95, size: 1.0, tall: 1.55, v: 3.4, stride: 1.3, lope: 3.7, gait: 'run', au: soul }, [
      { a: 'slash', r: [0, 3.6], cd: 1.9, w: 0.55, rec: 0.4, arc: -0.2, go: m => sweep(m, 2.2, 1.25, 0.52, [-0.6, 0, 0.6], foe) },
      { n: 'ควบอาชานรก', a: 'slash', p: 3, r: [3, 14], cd: 6, ...charge(13.5, 13.5, { w: 0.8, daze: 1.8, hit: m => { m.kt = 0; m.arena.sound.neigh?.(0.72); }, run: (m, dt) => { const s = m.slide(13.5 * m.rate, dt); m.touch(m.size + 0.6); if ((m.kt -= dt) < 0) { m.kt = 0.2; cloud(m, m, 0.95, 1.6, soul, { mire: true }); } if (s === 'wall') m.daze(1.8); return !!s; }, end: m => { if (low(m, 0.55) && !m.again && m.stun <= 0) { m.again = true; m.queue(1); } else m.again = false; } }) },
      { n: 'ขว้างศีรษะเพลิง', a: 'throw', p: 3, r: [2.5, 13], cd: 6.5, w: 0.7, rec: 0.6, hit: (m, g) => { const a = g ? dir(m, g) : m.h; m.bolt(a, { au: soul, v: 8.5, t: 1.5, look: 'orb', w: 0.6, home: 1.1, end: p => { m.arena.sound.boom(0.3); ring(m, p.x, p.z, 1.7, 5, 1.0, 0.6, R(), soul); } }); } },
      { n: 'คำสาปมรณะ', a: 'throw', p: 2, r: [0, 12], cd: 10, w: 0.7, rec: 0.6, when: m => low(m, 0.7), hit: m => chase(m, 4, 0.42, 1.3, 0.9, soul, 2.2) }]),

    // ---- the bamboo valley
    oni: mini({ k: 1250, dmg: 1.6, size: 1.05, tall: 1.6, v: 2.6, stride: 1.65, au: fire }, [
      { a: 'slam', ...blow(1.9, 1.6, 0.6, null, { cd: 1.9, arc: -1.05 }) },
      { n: 'กระบองผ่าภูผา', a: 'slam', p: 3, r: [0, 9], cd: 5.5, w: 0.95, rec: 0.7, armor: true, arc: -1.05, go: m => m.tell(...ahead(m, 2.2), 2.2, 0.95 / m.rate, p => { m.burst(p, fire, true); m.arena.quakeAt(m, 0.8); }), hit: m => { for (let i = 0; i < 5; i++) { const q = ahead(m, 4.6 + i * 1.8); m.later(0.09 * i, () => m.tell(...q, 1.15, 0.6, p => m.burst(p, fire), { keep: true })); } } },
      { n: 'กวาดกระบองหนาม', a: 'sweep', p: 3, r: [0, 4.4], cd: 5, w: 0.8, rec: 0.6, armor: true, arc: -0.15, go: m => sweep(m, 2.7, 1.45, 0.74, [-1.5, -0.75, 0, 0.75, 1.5], foe) },
      { n: 'กระทืบเท้ายักษ์', a: 'roar', p: 2, r: [0, 6], cd: 9, w: 0.9, rec: 0.6, armor: true, hit: m => { m.arena.sound.roar(); m.arena.quakeAt(m, 0.9); ring(m, m.x, m.z, 2.7, 8, 1.1, 0.7, 0, fire); m.later(0.45, () => ring(m, m.x, m.z, 5.4, 13, 1.25, 0.75, 0.2, fire)); } }]),
    ninetail: mini({ k: 1150, dmg: 1.6, size: 0.9, tall: 1.2, v: 3.6, stride: 1.2, lope: 3.6, gait: 'run', keep: [1.6, 5], au: shadow }, [
      { a: 'claw', ...blow(1.6, 1.4, 0.45, null, { cd: 1.6, arc: -0.2 }) },
      { n: 'เพลิงจิ้งจอกเก้าดวง', a: 'cast', p: 3, r: [0, 12], cd: 6.5, w: 0.75, rec: 0.6, hit: m => { const a = R() * TAU; for (let i = 0; i < 9; i++) m.later(i * 0.07, () => m.bolt(a + i / 9 * TAU, { au: shadow, v: 5.4, t: 2.2, look: 'orb', w: 0.4, home: 1.25 })); } },
      { n: 'ภาพลวงจันทรา', a: 'cast', p: 3, cd: 7, ...blink('behind', { r: [2.6, 13], next: 0, over: true }) },
      { n: 'วงเวทเก้าหาง', a: 'cast', p: 2, r: [0, 11], cd: 9, w: 0.8, rec: 0.7, hit: (m, g) => { if (!g) return; const x = g.P.x, z = g.P.z; ring(m, x, z, 3.0, 9, 1.05, 0.95, R(), shadow); m.later(0.7, () => m.tell(x, z, 2.1, 0.85, p => m.burst(p, shadow, true), { keep: true })); } }]),
    loong: mini({ k: 1300, dmg: 1.45, size: 1.2, tall: 1.6, float: true, v: 2.5, keep: [2, 5], au: storm }, [
      { a: 'bite', ...blow(2.1, 1.6, 0.55, null, { cd: 1.9 }) },
      { n: 'อัสนีเรียกฝน', a: 'roar', p: 3, r: [0, 14], cd: 7, w: 0.85, rec: 0.6, armor: true, hit: m => { m.arena.sound.roar(); for (let i = 0; i < 8; i++) m.later(i * 0.24, () => { const g = T(m); if (g) flash(m, ...(i % 3 ? around(g.P.x, g.P.z, 1.6 + R() * 2.6) : lead(g, 0.35)), i === 7 ? 2.0 : 1.3, 0.85); }); } },
      { n: 'ลมหายใจเมฆา', a: 'breath', p: 3, r: [0.5, 9], cd: 5, w: 0.95, act: 0.85, rec: 0.55, armor: true, go: m => { for (const [d, r, t] of [[2.9, 1.25, 0], [5.0, 1.7, 0.1], [7.8, 2.25, 0.22]]) m.tell(...ahead(m, d), r, (1.0 + t) / m.rate, p => m.burst(p, storm)); }, run: (m, dt) => m.breathe(dt, storm, 8.6, 0.85) },
      { n: 'ม้วนเกล็ดสายฟ้า', a: 'roar', p: 2, r: [0, 4.4], cd: 9, w: 0.9, rec: 0.6, armor: true, go: m => m.tell(m.x, m.z, 4.0, 0.9 / m.rate, p => { m.burst(p, storm, true); for (let i = 0; i < 10; i++) m.bolt(i / 10 * TAU, { au: storm, v: 6, t: 1.2, look: 'orb', w: 0.34 }); }) }]),

    // ---- the thousand webs
    centipede: mini({ k: 900, dmg: 1.88, size: 1.15, tall: 1.05, v: 3.2, stride: 1.1, au: venom }, [
      { a: 'bite', ...blow(2.0, 1.5, 0.5, venom, { cd: 1.7 }) },
      { n: 'มุดดินพันขา', a: 'roar', p: 3, cd: 9, ...burrow(1.7, 2.6, { r: [3, 20], w: 0.6, end: m => { m.under = false; m.solve(0); if (m.alive) ring(m, m.x, m.z, 3.7, 9, 1.05, 0.7, R(), venom); } }) },
      { n: 'พ่นพิษกัดเกราะ', a: 'spit', p: 3, r: [1.5, 11], cd: 5.5, w: 0.7, ...volley(7, 0.19, { au: venom, v: 8.5, t: 1.25, look: 'orb', w: 0.34 }, { r: [1.5, 11] }) },
      { n: 'พันขาเลื้อยล้อม', a: 'spit', p: 2, r: [0, 9], cd: 9, w: 0.8, rec: 0.6, hit: (m, g) => { if (!g) return; const x = g.P.x, z = g.P.z, a = R() * TAU, s = m.side; for (let i = 0; i < 11; i++) m.later(i * 0.09, () => m.tell(...around(x, z, 3.4 - i * 0.28, a + s * i * 0.72), 1.05, 0.85, p => { m.burst(p, venom); if (i % 3 === 0) cloud(m, p, 1.0, 2.4, venom, { dmg: true }); }, { keep: true })); } }]),
    maneater: mini({ k: 950, dmg: 1.88, size: 1.15, tall: 1.6, v: 0, au: shadow }, [
      { a: 'bite', r: [0, 4.6], cd: 1.6, w: 0.6, rec: 0.4, go: m => m.tell(...ahead(m, 2.6), 1.75, 0.6 / m.rate, p => m.burst(p, foe)) },
      { n: 'เถาหนามใต้พิภพ', a: 'whip', p: 3, r: [0, 17], cd: 5.5, w: 0.7, rec: 0.6, hit: m => chase(m, 6, 0.33, 1.3, 0.82, venom, 2.0) },
      { n: 'เถาวัลย์ฟาดล้อม', a: 'whip', p: 2, r: [0, 6], cd: 6, w: 0.85, rec: 0.6, armor: true, go: m => sweep(m, 3.6, 1.55, 0.8, [-1.7, -0.85, 0, 0.85, 1.7], shadow) },
      { n: 'ละอองกลืนวิญญาณ', a: 'spit', p: 3, r: [2, 16], cd: 6.5, w: 0.75, rec: 0.6, hit: (m, g) => { if (g) for (let i = 0; i < 6; i++) m.lob(...(i ? around(g.P.x, g.P.z, 2.9, i / 5 * TAU + R()) : lead(g, 0.4)), { r: 1.3, t: 0.95 + i * 0.1, au: shadow, look: 'orb', fn: p => cloud(m, p, 1.35, 3, shadow, { dmg: true }) }); } },
      { n: 'กลิ่นหวานเรียกแมลง', a: 'roar', hp: [0.5], ...summon('moth', 2, { au: shadow }) }]),

    // ---- the city of bones
    wyrm: mini({ k: 2600, dmg: 2.2, size: 1.25, tall: 1.45, v: 2.6, stride: 1.35, au: soul }, [
      { a: 'bite', ...blow(2.2, 1.6, 0.55, null, { cd: 1.8 }) },
      { n: 'ลมหายใจวิญญาณ', a: 'breath', p: 3, r: [0.5, 9], cd: 5, w: 0.95, act: 0.85, rec: 0.55, armor: true, go: m => { for (const [d, r, t] of [[3.0, 1.3, 0], [5.3, 1.8, 0.1], [8.2, 2.3, 0.22]]) m.tell(...ahead(m, d), r, (1.0 + t) / m.rate, p => { m.burst(p, soul); if (d > 5) cloud(m, p, r * 0.7, 2.2, soul, { dmg: true }); }); }, run: (m, dt) => m.breathe(dt, soul, 9, 0.85) },
      { n: 'ทะยานเหนือสุสาน', p: 3, r: [3, 18], cd: 10, w: 0.45, rec: 0.55, ...swoop(4.2, 1.4, 1.0, 3.1, 9.5, { slam: (m, p) => { m.arena.quakeAt(m, 0.9); ring(m, p.x, p.z, 4.6, 9, 1.1, 0.75, R(), soul); }, end: m => m.daze(2.1) }) },
      { n: 'หนามกระดูกผุด', a: 'bite', p: 2, r: [0, 10], cd: 7.5, w: 0.85, rec: 0.6, hit: m => { for (const f of [-0.5, 0, 0.5]) for (let i = 0; i < 4; i++) { const q = ahead(m, 3.4 + i * 1.8, f); m.later(0.1 * i, () => m.tell(...q, 1.1, 0.7, p => m.burst(p, silk), { keep: true })); } } }]),
    headsman: mini({ k: 2500, dmg: 1.7, size: 1.0, tall: 1.6, v: 2.5, stride: 1.5, au: soul }, [
      { a: 'chop', ...blow(1.9, 1.65, 0.65, null, { cd: 2, arc: -1.05 }) },
      { n: 'ประหาร', a: 'chop', p: 3, r: [0, 10], cd: 6, w: 1.0, rec: 0.8, armor: true, arc: -1.05, go: m => m.tell(...ahead(m, 2.3), 2.4, 1.0 / m.rate, p => { m.burst(p, soul, true); m.arena.quakeAt(m, 0.9); }), hit: m => { for (let i = 0; i < 5; i++) { const q = ahead(m, 5 + i * 1.8); m.later(0.08 * i, () => m.tell(...q, 1.15, 0.6, p => m.burst(p, soul), { keep: true })); } } },
      { n: 'พายุขวานหมุน', a: 'chop', loop: 'spin', p: 2, r: [1.5, 11], cd: 12, w: 0.8, act: 2.5, rec: 0.9, armor: true, go: m => m.tell(m.x, m.z, 2.9, 0.8 / m.rate, p => m.burst(p, foe)), hit: m => { m.kt = 0; m.arena.sound.dash(); }, run: (m, dt, u, g) => { if (g) { m.h += angDiff(m.h, dir(m, g)) * (1 - Math.exp(-3.4 * dt)); if (g.d > 0.9) m.slide(4.6, dt); } if ((m.kt -= dt) < 0) { m.kt = 0.36; m.touch(2.3); m.arena.sound.slash(2, 0.35); m.arena.vfx.slash(m.x, m.y + 1.1, m.z, m.h + u * 40, soul, { tilt: -0.1, r: 2.8, life: 0.2, a: 0.8 }); m.dusty(1, 3, 1.4); } }, end: m => { if (m.alive) m.daze(1.8); } },
      { n: 'โซ่ลากวิญญาณ', a: 'roar', p: 2, r: [3, 12], cd: 8, w: 0.75, rec: 0.6, hit: (m, g) => { const a = g ? dir(m, g) : m.h; for (const s of [-0.3, 0, 0.3]) m.bolt(a + s, { au: soul, v: 10, t: 1.15, look: 'dart', w: 0.3, mire: 1.6 }); } }]),

    // ---- the crimson sands
    minotaur: mini({ k: 3700, dmg: 2.5, size: 1.05, tall: 1.6, v: 2.9, stride: 1.6, lope: 3.6, gait: 'run', au: gold }, [
      { a: 'chop', ...blow(2.0, 1.65, 0.6, null, { cd: 1.9, arc: -1.05 }) },
      { n: 'ขวิดทะลวงกำแพง', a: 'roar', p: 3, r: [3, 15], cd: 6, ...charge(14, 13.5, { w: 0.85, daze: 2.4, end: m => { if (low(m, 0.5) && !m.again && m.stun <= 0) { m.again = true; m.queue(1); } else m.again = false; } }) },
      { n: 'ขวานผ่าปฐพี', a: 'chop', p: 3, r: [0, 9], cd: 6, w: 0.95, rec: 0.7, armor: true, arc: -1.05, go: m => m.tell(...ahead(m, 2.2), 2.3, 0.95 / m.rate, p => { m.burst(p, gold, true); m.arena.quakeAt(m, 0.9); }), hit: m => { for (const f of [-0.42, 0.42]) for (let i = 0; i < 4; i++) { const q = ahead(m, 4.6 + i * 1.8, f); m.later(0.1 * i, () => m.tell(...q, 1.2, 0.65, p => m.burst(p, earth), { keep: true })); } } },
      { n: 'คำรามเขาทองคำ', a: 'roar', p: 2, r: [0, 8], cd: 11, w: 0.9, rec: 0.5, armor: true, when: m => low(m, 0.7), hit: m => { m.arena.sound.roar(); m.fury = 6; m.arena.quakeAt(m, 0.8); ring(m, m.x, m.z, 3.2, 9, 1.2, 0.8, R(), gold); } }]),
    sobek: mini({ k: 3900, dmg: 2.5, size: 1.35, tall: 1.05, v: 2.6, stride: 1.4, au: frost }, [
      { a: 'bite', ...blow(2.3, 1.6, 0.55, null, { cd: 1.8 }) },
      { n: 'ขากรรไกรแห่งไนล์', a: 'bite', p: 3, r: [2.6, 9.5], cd: 5.5, w: 0.75, act: 0.42, rec: 0.8, armor: true, go: m => { m.lane(8.5, 1.5, 0.75 / m.rate); }, run: (m, dt) => { const s = m.slide(14 * m.rate, dt); m.touch(m.size + 0.7); m.dusty(dt, 30, 1.6); return !!s; }, end: m => m.arena.sound.boom(0.4) },
      { n: 'หางฟาดเสาหิน', a: 'tail', p: 3, r: [0, 4], cd: 5.5, w: 0.8, act: 0.4, rec: 0.6, armor: true, go: m => m.tell(m.x, m.z, 4.2, 0.95 / m.rate, p => { m.burst(p, frost, true); }), run: (m, dt) => m.dusty(dt, 44, 1.8) },
      { n: 'คลื่นน้ำศักดิ์สิทธิ์', a: 'roar', p: 3, r: [2, 13], cd: 7.5, w: 0.85, rec: 0.6, armor: true, hit: (m, g) => { m.arena.sound.splash(0.6); const a = g ? dir(m, g) : m.h; for (let j = 0; j < 3; j++) m.later(j * 0.34, () => { const h = a + (j - 1) * 0.16; for (let i = -3; i < 4; i++) if (i !== (j === 1 ? 2 : -2)) m.bolt(h + i * 0.17, { au: frost, v: 7, t: 1.7, look: 'orb', w: 0.36, mire: 1.0 }); }); } }]),
    // ---- the fourth floor under the sea: what the dark there has for arms
    kraken: mini({ k: 2500, dmg: 2.05, size: 1.4, tall: 1.6, v: 1.9, stride: 1.3, au: frost }, [
      { a: 'slam', r: [0, 5], cd: 1.7, w: 0.5, rec: 0.35, go: m => m.tell(...ahead(m, 2.9), 1.85, 0.5 / m.rate, p => m.burst(p, foe)) },
      { n: 'หนวดพันจากใต้พื้น', a: 'roar', p: 3, over: 11, r: [0, 17], cd: 6, w: 0.75, rec: 0.6, hit: m => { chase(m, 7, 0.3, 1.35, 0.8, frost, 2.1); } },
      { n: 'หนวดฟาดสองฟาก', a: 'slam', p: 2, r: [0, 6.6], cd: 6, w: 0.9, rec: 0.6, armor: true, go: m => { for (const s of [-0.5, 0.5]) for (let i = 0; i < 4; i++) m.tell(...ahead(m, 2.6 + i * 1.8, s * m.side), 1.35, (0.75 + i * 0.07 + (s > 0 ? 0.28 : 0)) / m.rate, p => m.burst(p, frost, i === 3)); } },
      { n: 'หมึกดำกลืนแสง', a: 'ink', p: 3, over: 11, r: [0, 13], cd: 8, w: 0.8, rec: 0.6, armor: true, hit: (m, g) => { const a = g ? dir(m, g) : m.h; for (let i = 0; i < 7; i++) m.bolt(a + (i - 3) * 0.24, { au: shadow, v: 7, t: 1.5, look: 'orb', w: 0.42, mire: 1.4 }); if (g) for (let i = 0; i < 4; i++) m.lob(...(i ? around(g.P.x, g.P.z, 2.6, i / 3 * TAU + R()) : lead(g, 0.4)), { r: 1.4, t: 1 + i * 0.1, au: shadow, look: 'orb', fn: p => cloud(m, p, 1.5, 3.2, shadow, { mire: true }) }); } },
      { n: 'วงหนวดล้อมเหยื่อ', a: 'roar', p: 2, over: 11, r: [0, 9], cd: 10, w: 0.85, rec: 0.7, armor: true, hit: (m, g) => { if (!g) return; const x = g.P.x, z = g.P.z, a = R() * TAU; for (let i = 0; i < 9; i++) if (i) m.tell(...around(x, z, 3.3, a + i / 9 * TAU), 1.15, 0.9, p => m.burst(p, frost), { keep: true }); m.tell(x, z, 2.3, 1.55, p => { m.burst(p, shadow, true); }, { keep: true }); } }]),
    fallen: mini({ k: 4100, dmg: 2.2, size: 0.95, tall: 1.75, float: true, v: 3.1, keep: [1.4, 3.6], au: holy }, [
      { a: 'slash', next: 1, r: [0, 3.8], cd: 1.9, w: 0.5, rec: 0.25, arc: -0.2, go: m => sweep(m, 2.4, 1.3, 0.46, [-0.65, 0, 0.65], foe) },
      { n: 'ดาบพิพากษา', a: 'slash', p: 2, r: [0, 11], cd: 5.5, w: 0.8, rec: 0.6, armor: true, arc: -0.2, ...line(6, 1.75, 1.15, { au: holy, r: [0, 11], w: 0.8, fan: [0] }) },
      { n: 'ฝนขนนกทมิฬ', a: 'cast', p: 3, r: [0, 14], cd: 7.5, w: 0.8, act: 1.3, loop: 'cast', rec: 0.6, armor: true, hit: m => { m.kt = 0; m.k = 0; m.a0 = R() * TAU; }, run: (m, dt) => { if ((m.kt -= dt) < 0 && m.k < 9) { m.kt = 0.14; for (let i = 0; i < 3; i++) m.bolt(m.a0 + i / 3 * TAU + m.k * 0.26 * m.side, { au: m.k % 2 ? holy : shadow, v: 6, t: 1.9, look: 'dart', w: 0.28 }); m.k++; } } },
      { n: 'ร่วงหล่นจากสวรรค์', p: 3, r: [2, 18], cd: 10, w: 0.4, rec: 0.6, ...swoop(4.4, 1.3, 0.95, 3.0, 10, { slam: (m, p) => { m.arena.vfx.beam(p.x, p.y, p.z, 1.1, 8, holy, 0.7); m.arena.quakeAt(m, 0.9); m.later(0.1, () => ring(m, p.x, p.z, 4.8, 8, 1.25, 0.8, R(), holy)); }, end: m => m.daze(1.8, 'ปีกหักชั่วครู่') }) },
      { n: 'เสาแสงตัดสินบาป', a: 'cast', p: 2, r: [0, 13], cd: 10, w: 0.8, rec: 0.6, when: m => low(m, 0.75), hit: m => { for (let i = 0; i < 6; i++) m.later(i * 0.3, () => { const g = T(m); if (g) m.tell(...lead(g, i % 2 ? 0.45 : 0.05), i === 5 ? 2.2 : 1.35, 0.82, p => { m.arena.vfx.beam(p.x, p.y, p.z, p.r * 0.5, 6, holy, 0.45); m.burst(p, holy, i === 5); }, { keep: true }); }); } }]),
  };
};
