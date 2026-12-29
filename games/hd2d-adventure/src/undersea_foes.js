// Who lives in the dungeon under the sea, five floors deep: levels, what falls from them, and how they fight. The floors themselves are the packs
// far_reef.js, far_wreck.js, far_sunken.js, far_trench.js and far_abyss.js. Imports nothing, like those: a server can read it. Nearly all of them are of
// water (kinds.js), so wind and lightning are worth carrying here. The kraken of the fourth floor is a mini-boss and stands in minis.js.

/** floor: { kind: [level, name, drops (bestiary.js), boss] } */
export const SEA = {
  reef: {
    medusa: [41, 'แมงกะพรุนแก้ว', [['jelly', 0.5], ['herb', 0.25], ['ore', 0.3], ['core', 0.06], ['*4', 0.008]]],
    puffer: [44, 'ปักเป้าหนามพอง', [['meat', 0.4], ['berry', 0.2], ['ore', 0.3], ['core', 0.06], ['*4', 0.01]]],
    seahorse: [48, 'ม้าน้ำเกราะปะการัง', [['@5', 0.04, 28], ['shard', 0.35], ['ore', 0.35], ['core', 0.08], ['*5', 0.006], ['lamp', 0.05]]],
  },
  wreck: {
    eel: [53, 'ปลาไหลอัสนี', [['&1', 0.006], ['meat', 0.4], ['honey', 0.2], ['ore', 0.3], ['core', 0.08], ['*5', 0.008]]],
    pirate: [57, 'โจรสลัดจมสมุทร', [['%1', 0.035, 30], ['shard', 0.4], ['ore', 0.35], ['core', 0.09], ['*5', 0.009], ['lamp', 0.05]]],
    hermit: [61, 'ปูเสฉวนหีบสมบัติ', [['&1', 0.008], ['claw', 0.5], ['ore', 0.4], ['core', 0.09], ['*5', 0.01]]],
  },
  sunken: {
    lobster: [65, 'กุ้งมังกรก้ามศึก', [['@6', 0.03, 30], ['claw', 0.5], ['meat', 0.35], ['ore', 0.35], ['core', 0.1], ['*6', 0.004]]],
    siren: [69, 'ไซเรนเสียงมายา', [['%2', 0.025, 34], ['honey', 0.4], ['flake', 0.3], ['ore', 0.3], ['core', 0.1], ['*6', 0.005]]],
    triton: [73, 'ทหารไทรทัน', [['@6', 0.04, 28], ['&2', 0.005], ['shard', 0.4], ['ore', 0.35], ['core', 0.1], ['*6', 0.006], ['lamp', 0.05]]],
  },
  trench: {
    angler: [77, 'ปลาตะเกียงอเวจี', [['&2', 0.005], ['meat', 0.4], ['ore', 0.35], ['core', 0.11], ['*6', 0.007], ['lamp', 0.05]]],
    shark: [81, 'ฉลามเกราะเหล็ก', [['@6', 0.05, 26], ['meat', 0.5], ['ore', 0.35], ['core', 0.11], ['*6', 0.008]]],
    nautilus: [85, 'หอยงวงช้างบรรพกาล', [['%3', 0.03, 32], ['shard', 0.45], ['ore', 0.4], ['core', 0.12], ['*6', 0.008]]],
  },
  abyss: {
    tidelord: [91, 'องครักษ์สมุทร', [['@7', 0.02, 36], ['shard', 0.45], ['ore', 0.4], ['core', 0.13], ['*6', 0.01], ['lamp', 0.05]]],
    seadrake: [95, 'มังกรทะเลลึก', [['%4', 0.02, 36], ['&3', 0.005], ['meat', 0.4], ['ore', 0.4], ['core', 0.14], ['*6', 0.01]]],
    leviathan: [99, 'เลเวียธาน จ้าวสมุทร', [['%4', 0.45, 2], ['&4', 0.18], ['@7', 0.6, 2], ['*7', 0.25], ['meat', 1, 0, 8], ['shard', 1, 0, 8], ['ore', 1, 0, 14], ['core', 1, 0, 7], ['sunlamp', 0.22], ['oceanwing', 0.05, 20]], 1],
  },
};

const TAU = Math.PI * 2;
/** the moves of a floor out of the kit of beasts.js */
export const foes = {
  reef: k => { const { R, frost, storm, venom, silk, blow, charge, pounce, volley, guard, cloud, around, ahead, lead } = k;
    return {
      // it drifts, and where it hangs one does not stand: the shock goes all round it
      medusa: { k: 14, w: 1.05, size: 0.5, tall: 0.95, fly: true, v: 2.3, keep: [0.6, 2.2], au: storm, skills: [
        { n: 'สายฟ้าใต้ร่ม', a: 'sting', p: 2, r: [0, 2.7], cd: 3.2, w: 0.75, rec: 0.55, go: m => m.tell(m.x, m.z, 2.2, 0.75 / m.rate, p => { m.burst(p, storm); }) },
        { n: 'เข็มพิษใส', a: 'sting', cd: 4.5, w: 0.6, ...volley(5, 0.34, { au: venom, v: 5, t: 1.4, look: 'orb', w: 0.3, mire: 1.2 }, { r: [2, 8] }) }] },
      // it blows itself up: then steel slides off it, and when it lets go the spines fly
      puffer: { k: 16, w: 1.1, size: 0.55, tall: 0.75, fly: true, v: 2.6, keep: [0.8, 2.4], au: frost, skills: [
        { a: 'bite', ...blow(1.0, 1.1, 0.45, null, { cd: 1.5 }) },
        { n: 'พองหนาม', a: 'puff', p: 3, cd: 8, ...guard({ a: 'puff', act: 1.5, r: [0, 6], end: m => { m.shell = false; m.tell(m.x, m.z, 1.9, 0.65, p => { m.burst(p, frost, true); const a = R() * TAU; for (let i = 0; i < 10; i++) m.bolt(a + i / 10 * TAU, { au: silk, v: 8, t: 0.95, look: 'dart', w: 0.22 }); }, { keep: true }); } }) },
        { n: 'พ่นน้ำแรงดัน', a: 'bite', p: 2, cd: 5, w: 0.6, ...volley(3, 0.16, { au: frost, v: 9, t: 0.95, look: 'orb', w: 0.34 }, { r: [2.4, 8] }) }] },
      seahorse: { k: 18, w: 1.25, dmg: 1.1, size: 0.5, tall: 1.05, float: true, v: 3.4, keep: [1, 3.4], strong: true, au: frost, skills: [
        { a: 'lash', ...blow(1.35, 1.25, 0.42, frost, { cd: 1.6 }) },
        { n: 'หอกปะการังทะลวง', a: 'dash', p: 3, r: [2.6, 9], cd: 5.5, ...charge(9, 12.5, { w: 0.75, loop: 'dash', daze: 1.8 }) },
        { n: 'ฟองคลื่นสะท้อน', a: 'lash', p: 2, r: [2, 9], cd: 6.5, w: 0.65, rec: 0.5, hit: (m, g) => { if (g) for (let i = 0; i < 3; i++) m.later(i * 0.2, () => { const T = m.toTarget(); T && m.lob(...(i ? around(T.P.x, T.P.z, 1.5) : lead(T, 0.4)), { r: 1.25, t: 0.95, au: frost, look: 'orb', fn: p => cloud(m, p, 1.1, 1.6, frost, { mire: true }) }); }); } }] },
    }; void pounce; void ahead; },
  wreck: k => { const { R, frost, storm, shadow, gold, foe, blow, charge, pounce, volley, blink, guard, cloud, around, ahead, lead, dir } = k;
    const coins = { au: gold, v: 9, t: 0.95, look: 'dart', w: 0.26 };
    return {
      eel: { k: 23, w: 1.15, dmg: 1.45, size: 0.6, tall: 0.55, v: 3.7, stride: 1.5, au: storm, skills: [
        { a: 'bite', ...blow(1.2, 1.1, 0.4, null, { cd: 1.4 }) },
        { n: 'พุ่งรัดสายฟ้า', a: 'bite', p: 2, r: [2.4, 6.4], cd: 5, next: 2, ...pounce(0.42, 0.9, 1.2, { w: 0.45, reach: 6.4, au: storm }) },
        { n: 'ปล่อยกระแสไฟ', a: 'shock', p: 2, r: [0, 3.4], cd: 6, w: 0.85, rec: 0.7, armor: true, go: m => m.tell(m.x, m.z, 2.7, 0.85 / m.rate, p => { m.burst(p, storm, true); const a = R() * TAU; for (let i = 0; i < 6; i++) m.bolt(a + i / 6 * TAU, { au: storm, v: 7, t: 1.0, look: 'dart', w: 0.24 }); }) }] },
      pirate: { k: 27, w: 1.3, dmg: 1.5, size: 0.45, tall: 0.82, scale: 1.1, v: 2.9, stride: 1.5, strong: true, au: frost, skills: [
        { a: 'slashA', next: 1, ...blow(1.2, 1.3, 0.42, null, { cd: 1.4, rec: 0.22, arc: -0.2 }) },
        { n: 'ฟันไขว้คลื่นเลือด', a: 'slashC', p: 2, cd: 4.5, ...blow(1.5, 1.7, 0.78, frost, { cd: 4.5, armor: true, arc: -1.05 }) },
        { n: 'ปืนคาบศิลาสนิม', a: 'shoot', p: 2, r: [3, 11], cd: 5.5, w: 0.85, rec: 0.55, go: m => m.lane(11, 0.45, 0.85 / m.rate), hit: m => { m.arena.sound.boom(0.4); m.bolt(m.h, { au: foe, v: 19, t: 0.62, look: 'dart', w: 0.3 }); } },
        { n: 'หมอกเรือผี', a: 'shoot', p: 2, cd: 9, ...blink('behind', { r: [3, 10], next: 0, over: true }) }] },
      hermit: { k: 33, w: 1.5, dmg: 1.5, size: 0.75, tall: 0.8, v: 2.1, stride: 1.0, strong: true, heavy: true, au: gold, skills: [
        { a: 'snap', ...blow(1.5, 1.5, 0.55, null, { cd: 1.8 }) },
        { n: 'ปิดฝาหีบ', a: 'hide', p: 2, cd: 10, when: m => m.hp < m.max * 0.75, ...guard({ a: 'hide', act: 2.0, r: [0, 8], end: m => { m.shell = false; m.queue(2); } }) },
        { n: 'พ่นเหรียญคำสาป', a: 'snap', p: 2, cd: 6, w: 0.65, ...volley(7, 0.2, coins, { r: [1.6, 9] }) },
        { n: 'ทุ่มหีบกระแทก', a: 'hide', p: 2, r: [2.4, 6], cd: 8, ...pounce(0.6, 1.9, 1.9, { w: 0.6, reach: 6, au: gold, big: true, rec: 0.7 }) }] },
    }; void charge; void shadow; void cloud; void around; void ahead; void lead; void dir; },
  sunken: k => { const { R, frost, holy, storm, heal, silk, blow, charge, volley, line, guard, summon, cloud, around, ahead, lead, dir } = k;
    return {
      lobster: { k: 31, w: 1.4, dmg: 1.55, size: 0.7, tall: 0.6, v: 2.7, stride: 1.0, strong: true, au: frost, skills: [
        { a: 'claw', next: 1, ...blow(1.45, 1.35, 0.42, null, { cd: 1.5, rec: 0.25 }) },
        { n: 'หนีบทะลวงเกราะ', a: 'claw', p: 2, cd: 4.5, ...blow(1.8, 1.7, 0.8, frost, { cd: 4.5, armor: true, big: true }) },
        { n: 'ดีดหางพุ่งชน', a: 'flick', p: 3, r: [3, 10], cd: 6.5, ...charge(10, 13, { w: 0.75, loop: 'flick', daze: 2 }) }] },
      // she sings from afar, and heals who stands with her: she is the first to be sent home
      siren: { k: 28, w: 1.4, dmg: 1.6, size: 0.45, tall: 0.95, scale: 1.08, float: true, v: 2.8, keep: [4, 7.5], au: holy, skills: [
        { n: 'โน้ตเสียงมายา', a: 'sing', p: 2, r: [2, 11], cd: 3.2, w: 0.65, rec: 0.45, hit: (m, g) => { const a = g ? dir(m, g) : m.h; for (const s of [-0.5, 0, 0.5]) m.bolt(a + s, { au: holy, v: 6, t: 1.9, look: 'orb', w: 0.36, home: s ? 1.5 : 0.7 }); } },
        { n: 'บทเพลงคลื่นขับไล่', a: 'wave', p: 4, r: [0, 3.2], cd: 6, w: 0.6, rec: 0.5, go: m => m.tell(m.x, m.z, 2.6, 0.6 / m.rate, p => m.burst(p, frost, true)) },
        { n: 'เพลงกล่อมสมุทร', a: 'sing', p: 5, r: [0, 12], cd: 10, w: 0.9, rec: 0.6, when: m => m.arena.mobs.some(q => q.alive && !q.great && q.hp < q.max * 0.9 && Math.hypot(q.x - m.x, q.z - m.z) < 9), hit: m => { m.arena.sound.wail(); for (const q of m.arena.mobs) if (q.alive && !q.great && q.hp < q.max && Math.hypot(q.x - m.x, q.z - m.z) < 9) { q.mend(0.1); m.arena.vfx.ring(q.x, q.y, q.z, 1.3, heal, 0.5); } } },
        { n: 'น้ำวนใต้เท้า', a: 'wave', p: 2, r: [2, 10], cd: 7.5, w: 0.75, rec: 0.55, hit: (m, g) => { if (g) m.tell(...lead(g, 0.35), 1.9, 1.0, p => { m.burst(p, frost); cloud(m, p, 1.7, 2.6, frost, { mire: true }); }, { keep: true }); } }] },
      triton: { k: 33, w: 1.5, dmg: 1.7, size: 0.5, tall: 0.98, scale: 1.12, v: 3.0, stride: 1.6, strong: true, au: frost, skills: [
        { n: 'แทงสามง่าม', a: 'thrust', p: 2, r: [0, 3.8], cd: 1.7, w: 0.5, rec: 0.35, go: m => m.lane(3.9, 0.7, 0.5 / m.rate), hit: m => { for (const d of [1.2, 2.3, 3.4]) { const [x, z] = ahead(m, d); m.arena.smash(m, x, m.y, z, 0.8, 1, 2); } } },
        { n: 'กวาดคลื่นครึ่งวง', a: 'sweep', p: 2, r: [0, 3.6], cd: 5, w: 0.8, rec: 0.55, armor: true, go: m => [-1.1, -0.4, 0.4, 1.1].forEach((a, i) => m.tell(...ahead(m, 2.3, a * m.side), 1.2, (0.7 + i * 0.07) / m.rate, p => m.burst(p, frost))) },
        { n: 'ตั้งโล่กระดอง', a: 'guard', cd: 11, p: 2, when: m => m.hp < m.max * 0.7, ...guard({ act: 1.8, r: [0, 8], end: m => { m.shell = false; m.queue(0); } }) },
        { n: 'เสาน้ำพุ่งเป็นแนว', a: 'thrust', p: 2, cd: 6.5, w: 0.75, armor: true, ...line(5, 1.8, 1.1, { au: frost, r: [2.5, 11] }) }] },
    }; void R; void storm; void silk; void volley; void summon; void around; },
  trench: k => { const { R, frost, shadow, storm, silk, earth, blow, charge, pounce, volley, guard, cloud, around, ahead, lead, dir } = k;
    return {
      // its lamp is the lure: look at the light and the jaws are behind it
      angler: { k: 32, w: 1.35, dmg: 1.75, size: 0.7, tall: 0.85, fly: true, v: 2.9, keep: [0.8, 2.6], au: shadow, skills: [
        { a: 'bite', ...blow(1.4, 1.4, 0.45, null, { cd: 1.5 }) },
        { n: 'ขย้ำจากความมืด', a: 'bite', p: 3, r: [2.4, 8], cd: 5, w: 0.6, act: 0.45, rec: 0.6, armor: true, go: m => m.lane(7.5, 0.95, 0.6 / m.rate), run: (m, dt) => { m.slide(15, dt); m.touch(m.size + 0.45); } },
        { n: 'แสงล่อวิญญาณ', a: 'lure', p: 2, r: [2, 10], cd: 7, w: 0.8, rec: 0.6, hit: (m, g) => { const a = g ? dir(m, g) : m.h; for (const s of [-0.6, 0.6]) m.bolt(a + s, { au: storm, v: 5, t: 2.4, look: 'orb', w: 0.44, home: 1.7 }); if (g) m.tell(g.P.x, g.P.z, 1.6, 1.1, p => { m.burst(p, shadow); cloud(m, p, 1.4, 2, shadow, { mire: true }); }, { keep: true }); } }] },
      shark: { k: 35, w: 1.45, dmg: 1.78, size: 0.8, tall: 0.8, fly: true, v: 4.0, keep: [0.8, 3], strong: true, au: frost, skills: [
        { a: 'bite', ...blow(1.55, 1.5, 0.42, null, { cd: 1.5 }) },
        { n: 'พุ่งฉีกเหยื่อ', a: 'rush', p: 3, r: [2.6, 11], cd: 5.5, ...charge(11, 14, { w: 0.7, loop: 'rush', daze: 1.8 }) },
        { n: 'วนกลืนเลือด', a: 'rush', p: 2, r: [0, 5], cd: 8, w: 0.6, act: 1.2, loop: 'rush', rec: 0.6, armor: true, go: m => m.tell(m.x, m.z, 3.0, 1.5 / m.rate, p => m.burst(p, frost, true)), run: (m, dt) => { m.h += 7.4 * dt; m.slide(3.4, dt); } }] },
      nautilus: { k: 39, w: 1.6, dmg: 1.8, size: 0.85, tall: 0.95, float: true, v: 1.9, keep: [2, 5], strong: true, heavy: true, au: frost, skills: [
        { a: 'grab', ...blow(1.8, 1.6, 0.55, null, { cd: 1.9 }) },
        { n: 'หดเข้ากระดองเกลียว', a: 'curl', p: 3, cd: 10, when: m => m.hp < m.max * 0.8, ...guard({ a: 'curl', act: 2.0, r: [0, 9], end: m => { m.shell = false; m.queue(2); } }) },
        { n: 'กลิ้งเกลียวบดหิน', a: 'curl', p: 2, r: [3, 11], cd: 7.5, ...charge(11, 11.5, { w: 0.85, loop: 'curl', daze: 2.4 }) },
        { n: 'หมึกดำบรรพกาล', a: 'grab', p: 2, r: [2, 9], cd: 7, w: 0.75, rec: 0.55, hit: (m, g) => { if (g) for (let i = 0; i < 4; i++) m.lob(...(i ? around(g.P.x, g.P.z, 2.1, i / 3 * TAU + R()) : lead(g, 0.4)), { r: 1.25, t: 0.95 + i * 0.1, au: shadow, look: 'orb', fn: p => cloud(m, p, 1.3, 2.8, shadow, { mire: true }) }); } }] },
    }; void silk; void earth; void pounce; void volley; void ahead; },
  abyss: k => { const { R, frost, storm, shadow, gold, holy, foe, blow, charge, pounce, volley, line, blink, guard, summon, swoop, cloud, clamp, around, ahead, lead, dir, heightAt } = k, low = (m, q) => m.hp < m.max * q, T = m => m.toTarget();
    const ring = (m, x, z, d, n, r, t, a = 0, au = frost, skip = () => false) => { for (let i = 0; i < n; i++) if (!skip(i)) m.tell(...around(x, z, d, a + i / n * TAU), r, t, p => m.burst(p, au), { keep: true }); };
    /** the same chance on every page that sees him (far_pantheon.js): the gates of the wave stand at the same place for a whole party */
    const luck = (m, g) => { let s = ((m.row?.i || 0) * 73856093 ^ Math.round((g?.P.x || 0) * 100) * 19349663 ^ Math.round((g?.P.z || 0) * 100) * 83492791) >>> 0; return () => { s = s + 0x6D2B79F5 >>> 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }, roll = (m, g) => { m.dice = m.row && g ? luck(m, g) : R; };
    /** a wall of water that rolls outwards, with two gates in it: through them, or be gone from its way */
    const wave = (m, x, z, a, n, step, t0) => { for (let j = 0; j < n; j++) { const d = 2.6 + j * step, c = Math.round(TAU * d / 2.2); m.later(t0 + j * 0.26, () => ring(m, x, z, d, c, 1.25, 0.85, a, j % 2 ? storm : frost, i => { const q = i / c; return Math.abs(q - 0.25) < 1.35 / c + 0.03 || Math.abs(q - 0.75) < 1.35 / c + 0.03; })); } };
    return {
      tidelord: { k: 37, w: 1.55, dmg: 2.0, size: 0.6, tall: 1.05, scale: 1.16, v: 2.8, stride: 1.8, strong: true, au: frost, skills: [
        { a: 'slash', next: 1, ...blow(1.55, 1.6, 0.48, null, { cd: 1.6, rec: 0.22, arc: -0.2 }) },
        { n: 'ผ่าคลื่นสมุทร', a: 'slam', p: 2, r: [0, 6.5], cd: 5, w: 0.9, rec: 0.7, armor: true, arc: -1.05, go: m => m.tell(...ahead(m, 1.9), 1.9, 0.9 / m.rate, p => m.burst(p, frost, true)), hit: m => { for (let i = 0; i < 4; i++) { const q = ahead(m, 4.0 + i * 1.7); m.later(0.11 * i, () => m.tell(...q, 1.05, 0.6, p => m.burst(p, frost), { keep: true })); } } },
        { n: 'กำแพงสมอเหล็ก', a: 'guard', cd: 11, p: 2, when: m => low(m, 0.75), ...guard({ act: 1.9, r: [0, 8], end: m => { m.shell = false; m.queue(3); } }) },
        { n: 'เหวี่ยงสมอไล่ล่า', a: 'slam', p: 2, r: [3, 10], cd: 7, ...pounce(0.55, 1.6, 1.8, { w: 0.6, reach: 9, au: frost, big: true }) }] },
      seadrake: { k: 40, w: 1.75, dmg: 2.05, size: 0.95, tall: 1.05, float: true, v: 3.2, keep: [1, 3.6], strong: true, heavy: true, au: frost, skills: [
        { a: 'bite', ...blow(1.9, 1.6, 0.48, null, { cd: 1.6 }) },
        { n: 'ลมหายใจสมุทรลึก', a: 'breath', p: 3, r: [0.5, 8], cd: 5.5, w: 0.9, act: 0.8, rec: 0.55, armor: true, go: m => { for (const [d, r, t] of [[2.6, 1.15, 0], [4.6, 1.5, 0.1], [7, 1.95, 0.2]]) m.tell(...ahead(m, d), r, (0.95 + t) / m.rate, p => m.burst(p, frost)); }, run: (m, dt) => m.breathe(dt, frost, 7.8, 0.8) },
        { n: 'สะบัดหางน้ำวน', a: 'bite', p: 2, r: [0, 3.6], cd: 7, w: 0.8, rec: 0.6, armor: true, go: m => m.tell(m.x, m.z, 3.1, 0.8 / m.rate, p => { m.burst(p, frost, true); cloud(m, p, 2.4, 1.8, frost, { mire: true }); }) },
        { n: 'เกล็ดสายฟ้าสมุทร', a: 'breath', p: 2, cd: 7.5, w: 0.7, ...volley(6, 0.26, { au: storm, v: 8, t: 1.25, look: 'dart', w: 0.26 }, { r: [2.5, 10] }) }] },
      // the lord of the deep. Three storms his wounds call up, and between them bites, coils and the great wave
      leviathan: { k: 5200, w: 1.2, dmg: 2.3, size: 1.6, tall: 1.8, scale: 1.2, v: 2.8, float: true, au: storm, mouth: [2.4, 2.6], skills: [
        /* the sea closes over the hall: only near him, or in the two gates of every wave, one can stand */
        { n: 'มหาสมุทรพิโรธ', a: 'roar', loop: 'roar', hp: [0.7, 0.4, 0.15], r: [0, 40], w: 1.0, act: 9 /* it ends with its last wave, not before: the waves keep their own time however fast he is */, rec: 0.5, armor: true, go: roll, run: (m, dt) => (m.sea -= dt) <= 0, hit: m => { m.shell = true; m.sea = 4.1; const A = m.arena, a = (m.dice || R)() * TAU; A.sound.roar(); A.quakeAt(m, 1.1); A.vfx.ring(m.x, m.y, m.z, 6, frost, 0.8); wave(m, m.x, m.z, a, 6, 2.15, 0.2); m.later(1.9, () => wave(m, m.x, m.z, a + 0.8, 6, 2.15, 0)); }, end: m => { m.shell = false; m.daze(3, 'น้ำลดแล้ว!'); } },
        { n: 'ขย้ำกระดูกเรือ', a: 'bite', p: 2, r: [0, 4.8], cd: 1.9, w: 0.55, rec: 0.35, go: m => m.tell(...ahead(m, 2.9), 2.0, 0.55 / m.rate, p => m.burst(p, foe)) },
        { n: 'กวาดหางจ้าวสมุทร', a: 'tail', p: 3, r: [0, 5.4], cd: 5.5, w: 0.9, rec: 0.6, armor: true, go: m => [-1.9, -0.95, 0, 0.95, 1.9].forEach((a, i) => m.tell(...ahead(m, 4.1, a * m.side), 1.9, (0.8 + i * 0.08) / m.rate, p => m.burst(p, frost, i === 2))) },
        { n: 'ลมหายใจวารีพิฆาต', a: 'breath', p: 3, r: [1, 13], cd: 6, w: 1.0, act: 1.0, rec: 0.6, armor: true, go: m => { for (const f of low(m, 0.5) ? [-0.55, 0, 0.55] : [0]) for (const [d, r, t] of [[3.4, 1.4, 0], [6, 1.9, 0.12], [9.4, 2.5, 0.26]]) m.tell(...ahead(m, d, f), r, (1.05 + t) / m.rate, p => { m.burst(p, frost); if (d > 5) cloud(m, p, r * 0.7, 2.2, frost, { mire: true }); }); }, run: (m, dt) => m.breathe(dt, frost, 10.5, low(m, 0.5) ? 1.5 : 0.85) },
        { n: 'วังวนกลืนสวรรค์', a: 'roar', p: 2, r: [2, 16], cd: 10, w: 0.85, rec: 0.6, armor: true, hit: (m, g) => { if (!g) return; m.arena.sound.splash?.(0.8); const x = g.P.x, z = g.P.z, a = R() * TAU; m.tell(x, z, 2.6, 1.5, p => { m.burst(p, frost, true); cloud(m, p, 2.4, 3, frost, { dmg: true, mire: true }); }, { keep: true }); ring(m, x, z, 4.6, 9, 1.25, 0.95, a, storm, i => i === 0 || i === 4); if (low(m, 0.5)) m.later(0.6, () => ring(m, x, z, 7, 14, 1.3, 0.9, a, frost, i => i % 7 === 0)); } },
        { n: 'อัสนีก้นสมุทร', a: 'breath', p: 2, r: [0, 18], cd: 8, w: 0.7, rec: 0.6, hit: m => { for (let i = 0; i < (low(m, 0.5) ? 9 : 6); i++) m.later(i * 0.24, () => { const g = T(m); if (g) m.tell(...(i % 3 ? around(g.P.x, g.P.z, 1.4 + R() * 3) : lead(g, 0.4)), i % 3 ? 1.35 : 1.7, 0.85, p => { m.arena.vfx.bolt(p.x, p.y, p.z, 6, storm, 0.2); m.burst(p, storm, i % 3 === 0); }, { keep: true }); }); } },
        { n: 'ทะยานดิ่งเหนือบัลลังก์', a: 'roar', p: 3, r: [5, 26], cd: 12, w: 0.6, rec: 0.9, ...swoop(5, 1.4, 1.0, 3.4, 9.5, { a: 'roar', loop: 'idle', go: roll, slam: (m, p) => { m.arena.quakeAt(m, 1.2); wave(m, p.x, p.z, (m.dice || R)() * TAU, 3, 2.4, 0.2); }, end: m => m.daze(2.2) }) }] },
    }; void shadow; void gold; void holy; void charge; void line; void blink; void summon; void clamp; void dir; void heightAt; },
};
