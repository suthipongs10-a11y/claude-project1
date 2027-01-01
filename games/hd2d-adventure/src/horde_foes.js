// Who lives in the two lands of the hordes: the fort of the orcs (far_orcfort.js) and the realm of the demons (far_demonrealm.js), and the errands that lead there.
// These are the foes who do more than hurt: a blow of theirs may freeze a traveller, turn him to stone, stun him, or leave poison, a wound, a curse behind.
//   ill: [what, chance, seconds] on a move = what it may leave on whoever it hits (ills.js). Each kind has one trick, so that one learns whom to fear for what.
// Imports nothing, like the packs: a server can read it.

/** land: { kind: [level, name, drops (bestiary.js), boss] } */
export const HORDE = {
  orcfort: {
    orcaxe: [54, 'ออร์คขวานคู่', [['meat', 0.45], ['ore', 0.35], ['core', 0.08], ['*5', 0.008], ['lamp', 0.05]]],
    orcbow: [56, 'ออร์คพลธนู', [['%1', 0.03, 34], ['plume', 0.04], ['ore', 0.32], ['core', 0.08], ['*5', 0.008]]],
    orcseer: [58, 'หมอผีออร์ค', [['&1', 0.006], ['herb', 0.45], ['shard', 0.35], ['core', 0.09], ['*5', 0.009]]],
    orcbrute: [60, 'ออร์คยักษ์กระบองเหล็ก', [['@5', 0.05, 26], ['meat', 0.5], ['ore', 0.45], ['core', 0.1], ['*5', 0.01]]],
    warchief: [62, 'จอมทัพออร์ค กรอมมาร์', [['%1', 0.5, 2], ['&1', 0.25], ['@5', 0.7, 2], ['*5', 0.4], ['meat', 1, 0, 8], ['ore', 1, 0, 12], ['core', 1, 0, 5], ['sunlamp', 0.17], ['bladewing', 0.04, 22]], 1],
  },
  demonrealm: {
    evileye: [71, 'เนตรอสูร', [['&2', 0.004], ['shard', 0.4], ['ore', 0.32], ['core', 0.1], ['*6', 0.005], ['lamp', 0.05]]],
    icefiend: [73, 'อสูรเหมันต์', [['@6', 0.04, 28], ['flake', 0.35], ['shard', 0.35], ['core', 0.1], ['*6', 0.005]]],
    hellbow: [75, 'พลธนูอเวจี', [['%2', 0.025, 34], ['ore', 0.38], ['core', 0.11], ['*6', 0.006]]],
    gorgon: [77, 'นางอสรพิษเนตรศิลา', [['&2', 0.006], ['herb', 0.4], ['shard', 0.45], ['core', 0.11], ['*6', 0.007]]],
    helmace: [79, 'อัศวินอสูร', [['@6', 0.05, 26], ['%3', 0.02, 36], ['ore', 0.45], ['core', 0.12], ['*6', 0.008]]],
    demonking: [82, 'จอมอสูร บัลทาซาร์', [['%3', 0.5, 2], ['&2', 0.25], ['@6', 0.7, 2], ['*6', 0.4], ['shard', 1, 0, 6], ['ore', 1, 0, 12], ['core', 1, 0, 6], ['sunlamp', 0.2], ['fallenwing', 0.04, 22]], 1],
  },
};

/** the axe of the chief on its way: two edges of steel that turn round the bolt b which does the harm. At the end of the way it hangs there for half a second, as long as the sign on the ground takes, and then flies home to him */
const axe = (m, b, au) => { let w = Math.random() * 6, t = 0; const at = { x: b.x, y: b.y, z: b.z }, V = m.arena.vfx; for (const half of [0, Math.PI]) V.shape({ type: 0 /* an edge, T.SLASH */, x: b.x, y: b.y, z: b.z, w: 0.95, face: [0, 1].map(i => ({ toArray() { const a = -w + half + i * Math.PI / 2; return [Math.cos(a), 0.18 * Math.cos(a), Math.sin(a)]; } })), aura: au, life: 9, a: 1.5, bias: 0.6, follow: at, tick: (s, dt) => { s.t = 9 * 0.26; /* an edge that stays bright */ if (!half) { w += dt * 15; if (!b.s.dead) Object.assign(at, { x: b.x, y: b.y, z: b.z }); else if ((t += dt) > 0.5) { const k = Math.min(1, dt / Math.max(dt, 1.05 - t)); at.x += (m.x - at.x) * k; at.y += (m.y + m.tall - at.y) * k; at.z += (m.z - at.z) * k; } } if (t >= 1.05 || !m.alive) s.dead = true; } }); };

/** how they fight, out of the kit of beasts.js */
export const horde = {
  orcfort: k => { const { R, TAU, foe, fire, shadow, venom, earth, heal, silk, blow, charge, pounce, volley, line, cloud, lead, around, ahead, dir } = k, low = (m, q) => m.hp < m.max * q; return {
    // an axe in each hand: two quick cuts, and the third one leaves a wound that bleeds
    orcaxe: { k: 25, w: 1.25, dmg: 1.45, size: 0.52, tall: 0.88, scale: 1.05, v: 3.3, stride: 1.7, au: foe, skills: [
      { a: 'slash', next: 1, ...blow(1.2, 1.25, 0.45, null, { cd: 1.5, rec: 0.2 }) },
      { n: 'ขวานคู่เฉือนเนื้อ', a: 'double', p: 2, ill: ['bleed', 0.35, 6], ...blow(1.5, 1.7, 0.7, null, { cd: 4.5, rec: 0.5, armor: true }) },
      { n: 'กระโดดจาม', a: 'leap', p: 2, r: [2.6, 6.5], cd: 7, ...pounce(0.5, 1.5, 1.5, { w: 0.5, reach: 6.5, au: earth }) }] },
    // he stays far away behind his big bow
    orcbow: { k: 22, w: 1.25, dmg: 1.5, size: 0.48, tall: 0.88, scale: 1.0, v: 3.0, stride: 1.6, keep: [5, 8.5], au: venom, skills: [
      { n: 'ศรเขี้ยวหมูป่า', a: 'shoot', p: 2, at: 0.6, cd: 2.6, w: 0.7, ...volley(1, 0, { au: silk, v: 15, t: 0.85, look: 'dart', w: 0.24 }, { r: [1.5, 12], rec: 0.4 }) },
      { n: 'ศรอาบพิษ', a: 'shoot', p: 2, at: 0.6, cd: 6, w: 0.8, ill: ['venom', 0.45, 7], ...volley(3, 0.2, { au: venom, v: 11, t: 1.05, look: 'dart', w: 0.22 }, { r: [2, 11] }) },
      { n: 'ห่าธนูโค้ง', a: 'rain', p: 2, r: [3, 12], cd: 9, w: 0.85, rec: 0.6, hit: (m, g) => { m.arena.sound.bow(3); if (!g) return; const x = g.P.x, z = g.P.z, a = R() * TAU; for (let i = 0; i < 6; i++) m.later(0.1 + i * 0.1, () => { const p = i ? around(x, z, 2.1, a + i / 5 * TAU) : [x, z]; m.tell(...p, 1.0, 0.95, q => m.burst(q, silk), { keep: true }); m.later(0.78, () => m.arena.vfx.beam(p[0], m.y, p[1], 0.12, 5, silk, 0.2, 0.9)); }); } }] },
    // bones, smoke and a skull on a stick: he curses, and mends his own people
    orcseer: { k: 23, w: 1.35, dmg: 1.45, size: 0.46, tall: 0.85, scale: 1.0, v: 2.6, stride: 1.4, keep: [4, 7.5], au: shadow, skills: [
      { n: 'ลูกไฟหัวกะโหลก', a: 'cast', cd: 2.6, r: [0, 10], w: 0.6, rec: 0.4, hit: (m, g) => m.bolt(g ? dir(m, g) : m.h, { au: venom /* green, like the flame on his staff */, v: 7.5, t: 1.5, look: 'orb', w: 0.4, home: 1.0 }) },
      { n: 'คำสาปกระดูกสั่น', a: 'cast', p: 3, r: [0, 10], cd: 7.5, w: 0.8, rec: 0.6, ill: ['curse', 0.5, 7], hit: (m, g) => { if (g) for (let i = 0; i < 2; i++) m.later(i * 0.4, () => { const T = m.toTarget(); T && m.tell(...lead(T, i ? 0.5 : 0), 1.7, 0.95, p => m.burst(p, shadow, true), { keep: true }); }); } },
      { n: 'ควันสมานแผล', a: 'chant', p: 2, r: [0, 14], cd: 13, w: 0.9, rec: 0.5, when: m => m.arena.mobs.some(q => q.alive && !q.great && q.hp < q.max * 0.7 && Math.hypot(q.x - m.x, q.z - m.z) < 7), hit: m => { m.arena.vfx.ring(m.x, m.y, m.z, 6, heal, 0.6, 0.8); for (const q of m.arena.mobs) if (q.alive && !q.great && q.hp < q.max && Math.hypot(q.x - m.x, q.z - m.z) < 7) q.mend(0.18); } }] },
    // slow, and whoever stands under the iron club sees stars
    orcbrute: { k: 34, w: 1.6, dmg: 1.55, size: 0.72, tall: 1.1, scale: 1.1, v: 2.5, stride: 1.9, strong: true, au: earth, skills: [
      { a: 'swing', ...blow(1.6, 1.6, 0.65, null, { cd: 1.9, rec: 0.45 }) },
      { n: 'กระบองทุบสลบ', a: 'slam', p: 3, ill: ['stun', 0.45, 1.5], ...blow(1.9, 2.1, 0.95, earth, { cd: 5.5, rec: 0.7, armor: true, big: true }) },
      { n: 'แผ่นดินสะเทือน', a: 'slam', p: 2, r: [3, 9], cd: 8, w: 0.9, ill: ['stun', 0.25, 1.2], ...line(4, 1.9, 1.15, { au: earth }) }] },
    // ---- the chief: everything he does can be seen coming, and everything hurts
    warchief: { k: 2200, w: 1, dmg: 1, size: 1.25, tall: 1.55, scale: 1.3, v: 2.9, stride: 2.5, au: earth, skills: [
      { n: 'เสียงคำรามเผ่าศึก', a: 'roar', hp: [0.7, 0.35], r: [0, 40], w: 0.9, act: 0.5, rec: 0.6, armor: true, ill: ['curse', 0.5, 8], hit: m => { const x = m.x, z = m.z; m.arena.sound.roar(); m.arena.quakeAt(m, 1); m.tell(x, z, 3.4, 1.1, p => m.burst(p, foe, true), { keep: true }); for (const [d, n, t] of [[6, 9, 0.35], [9.6, 14, 0.7]]) m.later(t, () => { for (let i = 0; i < n; i++) if (i % 3) m.tell(...around(x, z, d, i / n * TAU), 1.75, 1.1, p => m.burst(p, foe), { keep: true }); }); } },
      { a: 'slash', ...blow(2.5, 2.2, 0.55, null, { cd: 1.8, rec: 0.35 }) },
      { n: 'ขวานศึกผ่าภูผา', a: 'slam', p: 3, r: [0, 11], cd: 7, w: 0.95, rec: 0.8, armor: true, ill: ['stun', 0.5, 1.6], hit: (m, g) => { const a0 = g ? dir(m, g) : m.h, F = low(m, 0.5) ? [-0.5, 0, 0.5] : [-0.3, 0.3]; m.arena.sound.boom(0.9); m.arena.quakeAt(m, 0.8); for (const q of F) for (let i = 1; i < 6; i++) { const [x, z] = around(m.x, m.z, i * 2.2, a0 + q); m.later(0.08 * i, () => m.tell(x, z, 1.35, 0.7, p => m.burst(p, earth, i === 1), { keep: true })); } } },
      { n: 'ขวานบินคืนมือ', a: 'throw', p: 2, r: [3, 15], cd: 8, w: 0.75, act: 1.5, rec: 0.5, armor: true, ill: ['bleed', 0.6, 8], hit: (m, g) => { const a = g ? dir(m, g) : m.h; for (const q of low(m, 0.5) ? [-0.42, 0, 0.42] : [-0.2, 0.2]) { const B = m.bolt(a + q, { au: foe, v: 10, t: 1.3, r: 0.6, look: 'orb', w: 0.3 /* only the heart of it: one sees the axe */, end: p => { const T = m.toTarget(), b = Math.atan2(m.x - p.x, m.z - p.z); T && m.tell(p.x, p.z, 1.5, 0.5, c => m.burst(c, foe), { keep: true }); m.later(0.5, () => m.tell(...around(p.x, p.z, 2.6, b), 1.5, 0.5, c => m.burst(c, foe), { keep: true })); } }); if (B) axe(m, B, silk); } } },
      { n: 'กระโจนถล่มค่าย', a: 'leap', p: 3, r: [5, 15], cd: 9, ...pounce(0.85, 4, 3.1, { w: 0.8, reach: 13, au: earth, big: true, land: (m, p) => { for (let i = 0; i < 8; i++) m.tell(...around(p.x, p.z, 5.4, i / 8 * TAU), 1.3, 0.7, c => m.burst(c, earth), { keep: true }); } }) },
      { n: 'ธนูไฟล้อมค่าย', a: 'roar', p: 2, r: [0, 22], cd: 11, w: 0.7, rec: 0.5, ill: ['burn', 0.5, 6], hit: m => { for (let i = 0; i < (low(m, 0.5) ? 12 : 8); i++) m.later(0.2 + i * 0.2, () => { const T = m.toTarget(); if (T) m.tell(...(i % 3 ? around(T.P.x, T.P.z, 1.2 + R() * 3.2) : lead(T, 0.45)), 1.3, 0.9, p => { m.arena.vfx.beam(p.x, p.y, p.z, 0.2, 6, fire, 0.25); m.burst(p, fire); }, { keep: true }); }); } },
      { n: 'พุ่งชนทะลวงแนว', a: 'roar', p: 2, r: [5, 17], cd: 10, ...charge(15, 12, { w: 0.95, daze: 2.2 }) }] },
  }; },
  demonrealm: k => { const { R, TAU, foe, fire, frost, shadow, venom, earth, holy, storm, blow, charge, volley, line, blink, guard, cloud, lead, around, ahead, dir } = k, low = (m, q) => m.hp < m.max * q; return {
    // a floating eye: whoever it stares at sees little
    evileye: { k: 27, w: 1.2, dmg: 1.65, size: 0.5, tall: 0.95, scale: 1.0, float: true, v: 3.0, keep: [3, 6.5], au: shadow, skills: [
      { n: 'ลำแสงเนตร', a: 'gaze', p: 2, r: [0, 9], cd: 3.2, w: 0.75, rec: 0.4, go: m => m.lane(9, 0.6, 0.75 / m.rate), hit: m => { for (let i = 0; i < 3; i++) m.later(i * 0.05, () => m.bolt(m.h, { au: shadow, v: 18, t: 0.5, look: 'dart', w: 0.26 })); } },
      { n: 'เนตรดับแสง', a: 'gaze', p: 2, r: [0, 9], cd: 7, w: 0.85, rec: 0.5, ill: ['blind', 0.5, 7], hit: (m, g) => { if (g) m.tell(...lead(g, 0.3), 2.0, 0.9, p => { m.burst(p, shadow, true); cloud(m, p, 1.6, 1.8, shadow, { mire: true }); }, { keep: true }); } },
      { a: 'bite', ...blow(1.1, 1.15, 0.45, null, { cd: 2 }) }] },
    // it freezes whom it touches: the ice breaks with the next blow
    icefiend: { k: 32, w: 1.45, dmg: 1.7, size: 0.55, tall: 1.0, scale: 1.05, v: 3.0, stride: 1.6, au: frost, skills: [
      { a: 'claw', ...blow(1.2, 1.3, 0.48, null, { cd: 1.6, rec: 0.3 }) },
      { n: 'ลมหายใจแช่แข็ง', a: 'breath', p: 3, r: [0, 5], cd: 6.5, w: 0.85, act: 0.6, rec: 0.5, armor: true, ill: ['freeze', 0.5, 2.6], go: m => { for (const [d, r, t] of [[1.7, 1.1, 0], [3.6, 1.6, 0.1]]) m.tell(...ahead(m, d), r, (0.9 + t) / m.rate, p => m.burst(p, frost)); }, run: (m, dt) => m.breathe(dt, frost, 5, 0.6) },
      { n: 'หอกน้ำแข็งผุดดิน', a: 'cast', p: 2, r: [2.5, 11], cd: 7.5, w: 0.75, ill: ['freeze', 0.35, 2.2], ...line(5, 1.8, 1.1, { au: frost }) }] },
    hellbow: { k: 29, w: 1.4, dmg: 1.7, size: 0.46, tall: 0.92, scale: 1.05, v: 3.2, stride: 1.7, keep: [5, 9], au: fire, skills: [
      { n: 'ศรทมิฬ', a: 'shoot', p: 2, at: 0.6, r: [2, 12.5], cd: 2.6, w: 0.75, rec: 0.35, go: m => m.lane(12, 0.5, 0.75 / m.rate), hit: m => { m.arena.sound.bow(2); m.bolt(m.h, { au: shadow, v: 19, t: 0.7, look: 'dart', w: 0.26 }); } },
      { n: 'ศรเพลิงอเวจี', a: 'shoot', p: 2, at: 0.6, cd: 5.5, w: 0.7, ill: ['burn', 0.5, 5], ...volley(3, 0.22, { au: fire, v: 11.5, t: 1.05, look: 'dart', w: 0.24 }, { r: [2, 11.5] }) },
      { n: 'ศรผนึกมนตร์', a: 'rain', p: 2, r: [2, 12], cd: 9, w: 0.8, rec: 0.5, ill: ['hush', 0.6, 4], hit: (m, g) => { m.arena.sound.bow(3); if (g) for (let i = 0; i < 3; i++) m.later(0.15 + i * 0.28, () => { const T = m.toTarget(); T && m.tell(...lead(T, i ? 0.45 : 0), 1.35, 0.9, p => { m.arena.vfx.beam(p.x, p.y, p.z, 0.16, 5, shadow, 0.24); m.burst(p, shadow); }, { keep: true }); }); } }] },
    // do not stand where she looks
    gorgon: { k: 32, w: 1.55, dmg: 1.7, size: 0.6, tall: 0.95, scale: 1.05, v: 2.8, stride: 1.5, keep: [1.4, 4.5], au: venom, skills: [
      { a: 'claw', ...blow(1.25, 1.3, 0.5, null, { cd: 1.8 }) },
      { n: 'เนตรสาปศิลา', a: 'gaze', p: 3, r: [0, 7.5], cd: 8, w: 1.0, rec: 0.7, armor: true, ill: ['stone', 0.6, 2.8], go: m => { for (const [d, r, t] of [[1.8, 1.0, 0], [4, 1.5, 0.05], [6.6, 2.0, 0.1]]) m.tell(...ahead(m, d), r, (1.0 + t) / m.rate, p => m.burst(p, earth)); } },
      { n: 'ผมอสรพิษฉก', a: 'hair', p: 2, cd: 5, w: 0.65, ill: ['venom', 0.45, 7], ...volley(5, 0.26, { au: venom, v: 8.5, t: 0.9, look: 'dart', w: 0.24 }, { r: [0, 7] }) }] },
    helmace: { k: 37, w: 1.65, dmg: 1.8, size: 0.62, tall: 1.08, scale: 1.1, v: 2.8, stride: 1.8, strong: true, au: shadow, skills: [
      { a: 'swing', next: 1, ...blow(1.45, 1.5, 0.55, null, { cd: 1.7, rec: 0.25 }) },
      { n: 'คทาดาวทมิฬ', a: 'slam', p: 3, ill: ['stun', 0.5, 1.6], ...blow(1.8, 2.0, 0.9, shadow, { cd: 5.5, rec: 0.7, armor: true, big: true }) },
      { n: 'ยกโล่อสูร', cd: 12, p: 2, when: m => m.hp < m.max * 0.7, ...guard({ act: 1.8, r: [0, 7] }) },
      { n: 'ก้าวเงาอสูร', a: 'swing', p: 2, cd: 8, ...blink('behind', { r: [4, 11], next: 1 }) }] },
    // ---- the king of them: ice, stone and fire, each with its own sign on the ground
    demonking: { k: 2900, w: 1, dmg: 1, size: 1.3, tall: 1.65, scale: 1.24, v: 3.0, stride: 2.2, au: shadow, skills: [
      /* near him, then far from him, in turn */
      { n: 'ราตรีแห่งจอมอสูร', a: 'roar', hp: [0.75, 0.45, 0.15], r: [0, 40], w: 1.0, act: 4.2, rec: 0.9, armor: true, hit: m => { const x = m.x, z = m.z; m.arena.sound.roar(); m.arena.quakeAt(m, 1); const near = t => m.tell(x, z, 5.2, t, p => m.burst(p, shadow, true), { keep: true }), far = t => { for (const [d, n, r] of [[7.4, 11, 2.3], [11.4, 16, 2.4]]) for (let i = 0; i < n; i++) m.tell(...around(x, z, d, i / n * TAU), r, t, p => m.burst(p, fire), { keep: true }); }; near(1.5); m.later(1.7, () => far(1.5)); m.later(3.4, () => near(1.3)); }, end: m => m.daze(2.6, 'พลังขาดช่วง!') },
      { a: 'slash', ...blow(2.7, 2.3, 0.55, null, { cd: 1.8, rec: 0.35 }) },
      { n: 'ดาบเพลิงกวาดนรก', a: 'sweep', p: 3, r: [0, 6], cd: 6, w: 0.9, rec: 0.6, armor: true, ill: ['burn', 0.6, 6], go: m => [-1.5, -0.75, 0, 0.75, 1.5].forEach((a, i) => m.tell(...ahead(m, 4.2, a * m.side), 1.9, (0.8 + i * 0.07) / m.rate, p => m.burst(p, fire, i === 2))) },
      { n: 'คลื่นเยือกแข็งอเวจี', a: 'slam', p: 3, r: [0, 13], cd: 9.5, w: 0.9, rec: 0.8, armor: true, ill: ['freeze', 0.6, 2.8], hit: m => { const a = R() * TAU, x = m.x, z = m.z; m.arena.sound.boom(0.8); for (const [d, n, r, t] of [[3.4, 7, 1.5, 0], [6.6, 12, 1.7, 0.35], [10, 17, 1.8, 0.7]]) m.later(t, () => { for (let i = 0; i < n; i++) if ((i + Math.round(a)) % 4) m.tell(...around(x, z, d, a + i / n * TAU), r, 0.95, p => m.burst(p, frost), { keep: true }); }); } },
      { n: 'เนตรศิลาจอมอสูร', a: 'cast', p: 2, r: [0, 14], cd: 11, w: 1.0, rec: 0.8, armor: true, ill: ['stone', 0.7, 3], go: m => { for (const q of low(m, 0.5) ? [-0.75, 0, 0.75] : [0]) for (const [d, r, t] of [[3, 1.5, 0], [6.2, 2.0, 0.06], [10, 2.6, 0.12]]) m.tell(...ahead(m, d, q), r, (1.1 + t) / m.rate, p => m.burst(p, earth, d === 3)); } },
      { n: 'ประตูอสูรสี่ทิศ', a: 'cast', p: 2, r: [0, 18], cd: 12, w: 0.8, rec: 0.6, ill: ['curse', 0.5, 8], hit: (m, g) => { if (!g) return; const x = g.P.x, z = g.P.z, a0 = R() * TAU; for (let i = 0; i < 4; i++) { const [px, pz] = around(x, z, 6.5, a0 + i / 4 * TAU); m.later(i * 0.3, () => m.tell(px, pz, 1.4, 0.8, p => { m.burst(p, shadow); const T = m.toTarget(); if (T) { const b = Math.atan2(T.P.x - px, T.P.z - pz); for (const q of [-0.25, 0.25]) { const B = m.bolt(b + q, { au: shadow, v: 8, t: 1.4, look: 'orb', w: 0.4 }); if (B) { B.x = px; B.z = pz; } } } }, { keep: true })); } } },
      { n: 'ปีกทมิฬ', a: 'slash', p: 3, cd: 8, ...blink('behind', { r: [5, 24] /* he lands 1.5 m behind, and the server allows 26 at once */, next: 2 }) },
      { n: 'อุกกาบาตทมิฬ', a: 'roar', p: 2, r: [4, 24], cd: 10, w: 0.8, rec: 0.5, hit: m => { m.arena.sound.roar(); for (let i = 0; i < (low(m, 0.5) ? 10 : 7); i++) m.later(0.1 + i * 0.22, () => { const T = m.toTarget(); T && m.rain(...(i % 3 ? around(T.P.x, T.P.z, 1.5 + R() * 3.5) : lead(T, 0.5)), 1.5, 1.0, fire); }); } }] },
  }; },
};
