// ใต้ทะเลชั้น 1 แนวปะการัง: bright shallow water. The reef climbs in three steps towards the north; walls of coral part its gardens, and in the last one the blue hole goes down.
import { SEA, foes } from './undersea_foes.js';
import { HERE, stand, inside, spot, ink, dice, seaBoard, scatter, hedge, clothe, branchCoral, brainCoral, fanCoral, tubeCoral, tableCoral, roseCoral, softCoral, anemone, kelp, seaGrass, clam, ball, tube, seaStar, urchin, conch, scallop, reefRock, anchor, chain } from './undersea.js';

/** the blue hole (pack coordinates), the way down */
const HOLE = [43, -40.5];
export default {
  id: 'reef', name: 'ใต้ทะเลชั้น 1 แนวปะการัง', lv: [40, 51], css: '#ff9fb0', note: 'สวนปะการังใต้แสงตะวัน แมงกะพรุน ปักเป้า และม้าน้ำเกราะปะการัง', floor: 1, dust: '#a8d0c8', stone: '#e8dcc0',
  who: SEA.reef, kinds: foes.reef,
  realm: k => { const { pts, road, near, noise, S } = k;
    // the land bends every edge a little; bending the corners the same way beforehand puts them where they are written
    const bend = l => l.map(([x, z]) => [x + noise(x * 0.07, z * 0.07) * 2.6 + noise(x * 0.19 + 9, z * 0.19) * 1.05, z + noise(x * 0.07 + 40, z * 0.07 + 7) * 2.8 + noise(x * 0.19, z * 0.19 + 21) * 1.15]), poly = s => bend(pts(s)), ring = ([x, z], r, n = 26) => bend([...Array(n)].map((_, i) => [x + S + Math.cos(i / n * Math.PI * 2) * r, z + Math.sin(i / n * Math.PI * 2) * r]));
    return {
      bounds: k.box, base: 1.4, roll: 0.45, out: () => 1.2 /* no coast: the sea bed goes on, behind the reef that closes the land */,
      regions: [
        { k: 'mid', h: 4.9, poly: poly('-140,3 -64,2 -54,3.6 -44,4.4 -34,3 -25,4.4 -18.5,0 -16,-7 -11,-12.6 -4,-14.6 4,-14.8 11,-12.4 16,-7 18.5,0 25,4 34,2.6 44,4.2 54,3 64,4.4 140,3 140,-120 -140,-120') },
        { k: 'top', h: 8.5, poly: poly('-140,-23 -62,-23.6 -52,-22.4 -42,-24.6 -31,-23 -20,-26 -8,-27.4 4,-26.4 15,-27.6 25,-25 35,-23.6 46,-25 56,-22.8 66,-24 140,-23 140,-120 -140,-120') },
        { k: 'reefw', h: 5.3, poly: poly('-27,6 -26.6,15 -25,24 -21,30 -15,31 -9.6,29 -7,24 -7.4,18 -11,12 -15,7 -17,0 -26,0') },
        { k: 'reefe', h: 5.3, poly: poly('27,6 27.4,10.6 20,11.4 12.6,10 15,6 17,0 26,0') }, { k: 'reefs', h: 4.3, poly: poly('26.6,19.6 26,24 22.6,28.4 16,30.6 10,28.6 7.2,24 9.6,19 17,18.4') },
        { k: 'horn', h: 8.7, poly: poly('-26.4,-28 -17,-29 -15.6,-23 -18,-19.4 -22.4,-18.6 -26,-21') },
        { k: 'horne', h: 8.7, poly: poly('15,-29 25,-28 24.4,-22 21,-18.4 16.6,-19.8 14,-24') },
        { k: 'finw', h: 12.2, poly: poly('-29,-70 -17.6,-70 -18.4,-50 -20.4,-46 -24.4,-45.6 -27.4,-49') },
        { k: 'knobw', h: 11.6, poly: ring([-23.6, -32.4], 3.9, 14) },
        { k: 'fine', h: 12.2, poly: poly('16.4,-70 27.4,-70 26,-51 24,-46.6 20,-46 17.4,-49.6') },
        { k: 'knobe', h: 11.6, poly: ring([21.4, -32.6], 3.6, 14) },
        { k: 'hole', h: 5.2, down: 1, flat: 1, poly: ring(HOLE, 8.4) },
        { k: 'rimn', h: 14.5, poly: poly('-140,-120 140,-120 140,-50 66,-49 52,-53 36,-54.4 18,-53.6 0,-55 -16,-53.6 -34,-54.4 -50,-52.6 -66,-49.4 -140,-50') },
        { k: 'rimw', h: 12.5, poly: poly('-140,-60 -66,-56 -67.4,-34 -65,-14 -67,6 -64.6,22 -67,38 -61,52 -140,56') },
        { k: 'rime', h: 12.5, poly: poly('140,-60 66,-56 67,-36 65,-16 67.4,4 65,20 67,36 61.6,52 140,56') },
        { k: 'rims', h: 5.4, poly: poly('-140,50 -62,49 -48,51.6 -32,50.6 -18,52.8 0,53.6 18,52.6 32,50.8 48,51.8 62,49 140,50 140,120 -140,120') }],
      ramps: [{ r: 'mid', x: S, z: -14.8, dx: 0, dz: 1, half: 2.8, w: 4.0 }, { r: 'mid', x: -44 + S, z: 4.4, dx: 0, dz: 1, half: 2.4, w: 4.0 }, { r: 'mid', x: 44 + S, z: 4.2, dx: 0, dz: 1, half: 2.4, w: 4.0 },
        { r: 'top', x: -50 + S, z: -22.6, dx: 0, dz: 1, half: 2.4, w: 4.2 }, { r: 'top', x: 35 + S, z: -23.6, dx: 0, dz: 1, half: 2.4, w: 4.2 }, { r: 'top', x: -2 + S, z: -27, dx: 0, dz: 1, half: 2.4, w: 4.2 },
        ...[[1, 0], [0, 1]].map(([a, b]) => ({ r: 'hole', x: HOLE[0] + S, z: HOLE[1], dx: a, dz: b, half: 40, w: 2.6 }))],   // the bowl slopes all the way round
      paths: [road(1.5, '0,42 0,34 -0.6,27 0.4,20 0,10 0,2 0,-8 0,-15 0,-20 -1,-24 -2,-28 -2,-34'), road(1.3, '0,-20 -9,-18 -20,-14 -32,-9 -42,-5 -44,1 -44,8 -45,16 -42,25 -34,33 -20,37.6 -8,38 0,39'), road(1.3, '0,-20 9,-18 20,-14 32,-9 41,-5 44,1 44,8 45,16 42,24 34,32 20,37 8,38 0,39'),
        road(1.2, '-42,-5 -48,-11 -50,-18 -50,-24 -49,-31 -42,-37 -32,-39.6 -22,-39.4 -10,-38 -2,-36 8,-38 20,-39.6 30,-37.6 35,-37'), road(1.2, '41,-5 38,-12 35.4,-18 35,-24 34,-30 33.6,-36'), road(1.1, '0,14 8,14.2 17,14.6 27,15 36,16.4 45,16'), road(1.0, '-42,-37 -50,-41 -57,-45')],
      clearings: [[S, 41, 6], [S, -36, 5], [-44 + S, -36, 2.4], [S, 0, 3]],
      camp: { x: S, z: 41, r: 9 }, keeper: [5.4, 39.6],
      warps: [{ id: 'in', name: 'ค่ายฟองอากาศ', at: [-4.6, 37.4], to: [-2.6, 38.4] }, { id: 'deep', name: 'ปากหลุมสีน้ำเงิน', at: [29.4, -33.4], to: [31.2, -34.8] }],
      gates: [{ land: 'home', name: 'ขึ้นสู่ชายหาด', at: [-6.6, 46], to: [-4.2, 43.4] }, { land: 'wreck', name: 'ลงชั้น 2', at: HOLE, to: [34.4, -36.6] }],
      zones: [{ id: 'camp', name: 'ค่ายฟองอากาศ', note: 'เขตปลอดภัย มอนสเตอร์ไม่เข้ามา', css: '#ffd76a', at: (x, z) => near(x, z, 0, 41, 9) },
        { id: 'hole', name: 'หลุมสีน้ำเงิน', note: 'น้ำวนที่ก้นหลุมพาลงไปสุสานเรือจม ชั้น 2', css: '#8fb8ff', at: (x, z) => near(x, z, ...HOLE, 10) },
        { id: 'bloom', name: 'สวนดอกไม้ทะเล', note: 'แมงกะพรุนแก้วเลเวล 41 อย่ายืนใต้ร่มของมันนาน', css: '#ffb0d0', at: (x, z) => x - S < -22 && z > 4 }, { id: 'meadow', name: 'ทุ่งหญ้าทะเล', note: 'แมงกะพรุนแก้วลอยอยู่เหนือหญ้า ปักเป้าซ่อนอยู่ข้างแนวหิน', css: '#a8f0c0', at: (x, z) => x - S > 22 && z > 4 },
        { id: 'sun', name: 'ลานแสงตะวัน', note: 'ปักเป้าหนามพองเลเวล 44 พองตัวเมื่อไรให้ถอยออกมา', css: '#ffe9a0', at: (x, z) => Math.abs(x - S) < 20 && z > -15 && z < 31 },
        { id: 'clams', name: 'ระเบียงหอยมือเสือ', note: 'ม้าน้ำเกราะปะการังเลเวล 48 พุ่งแทงเป็นเส้นตรง', css: '#b8c8ff', at: (x, z) => x - S < 0 && z > -25 }, { id: 'tables', name: 'ระเบียงปะการังโต๊ะ', note: 'ปะการังโต๊ะซ้อนกันเป็นชั้นเหมือนบันได', css: '#ffc79a', at: (x, z) => z > -25 },
        { id: 'fans', name: 'ลานพัดทะเล', note: 'ฝูงม้าน้ำเกราะปะการังเลเวล 48', css: '#e6b8ff', at: (x, z) => Math.abs(x - S) < 19 }, { id: 'all', name: 'ยอดแนวปะการัง', note: 'สวนปะการังใต้แสงตะวัน แมงกะพรุน ปักเป้า และม้าน้ำเกราะปะการัง', css: '#ff9fb0', at: () => true }],
      labels: [['ค่ายฟองอากาศ', 0, 48], ['สวนดอกไม้ทะเล', -44, 28], ['ทุ่งหญ้าทะเล', 45, 28], ['ลานแสงตะวัน', 0, 4], ['ระเบียงหอยมือเสือ', -42, -11], ['ระเบียงปะการังโต๊ะ', 46, -12], ['ลานพัดทะเล', -1, -44], ['หลุมสีน้ำเงิน', 43, -47], ['ยอดแนวปะการัง', -48, -44]],
      mobs: [['medusa', -37, 27, 4], ['medusa', 38, 27, 4], ['medusa', 55, 12, 3], ['puffer', -54, 13, 4], ['puffer', 0, 0, 4], ['puffer', 49, -12, 3], ['seahorse', -40, -11, 3], ['seahorse', -2, -40, 3], ['seahorse', 57, -33, 3], ['puffer', -50, -38, 3]], chest: [-60, -46], gems: [] }; },
  theme: { day: { uSunCol: [2.25, 2.45, 2.2], uSky: [0.12, 0.48, 0.78], uBounce: [0.18, 0.34, 0.40], uFog: [0.02, 0.36, 0.56] }, night: { uSunCol: [0.34, 0.66, 1.10], uSky: [0.07, 0.19, 0.36], uBounce: [0.05, 0.10, 0.17], uFog: [0.02, 0.11, 0.22] }, uZenith: [0.08, 0.46, 0.62], uCloudC: [0.08, 0.48, 0.62], uFogK: 2.6, uSea: 1, grass: 0, uLiq: 2,
    uCover: [0.165, 0.280, 0.282, 1], uCoverK: 0.14, uDirtT: [0.98, 1.10, 1.22], uRockT: [1.15, 0.82, 0.92], uRipple: 0.8, uBlade0: [0.020, 0.090, 0.060], uBlade1: [0.060, 0.240, 0.120], uBlade2: [0.260, 0.520, 0.200],
    motes: { v: [0.05, -0.5, 0.04], c: [1.2, 1.7, 1.7, 0.35], s: 0.018, n: 1.2, leaf: null, glow: [0.2, 0.5, 0.6], em: 0.2 }, birds: 0, root: -3,
    map: { land: [150, 206, 202], path: [40, 28, 8], rock: [214, 112, 128], tree: ['#e8708c', '#8a6ad8'], pave: [230, 220, 200], back: '#2a93a8' } },
  grow: () => ({ model: {}, big: [[['none'], [], () => 0, 9, 0.1, [1, 1]]], small: [[['none'], [], 0, [1, 1], 0]] }) /* everything that grows here sways or glows, so it is laid by the scene */,
  ladders: [], folk: [{ x: 2.6, z: 36.6, h: 0.2, name: 'ผู้พิทักษ์ฟองอากาศ', sheet: 'folk', who: 'elder', say: 'ฟองอากาศของหอยยักษ์จะห่อตัวเจ้าไปทุกที่ หายใจได้ตามสบาย เดินลงไปลึกแค่ไหนก็ไม่ต้องกลัวจม' },
    { x: -5.4, z: 41.8, h: 0, name: 'มุกดา นักดำมุก', sheet: 'folk', who: 'girl', say: 'แมงกะพรุนแก้วดูใสน่ารัก แต่อย่าไปยืนใต้ร่มของมันนานนะ หนวดมันแสบมาก' },
    { x: 1.2, z: 32.4, h: 0, name: 'ยามแนวปะการัง', sheet: 'folk', who: 'guard', route: [[-3.0, 33.0], [3.2, 33.2], [4.0, 36.4], [-1.6, 36.2]], say: 'สัตว์ใต้ทะเลเกือบทุกตัวเป็นธาตุน้ำ อาวุธหรือเวทธาตุลมกับสายฟ้าจะเจาะพวกมันได้แรงกว่าปกติ' },
    { x: -8.4, z: 38.0, h: 0, name: 'ช่างเปลือกหอย', sheet: 'folk', who: 'smith', act: 'work', say: 'ทางแยกมีสามสาย ซ้ายไปสวนดอกไม้ทะเล ขวาไปทุ่งหญ้าทะเล ตรงไปลานแสงตะวัน เดินสายไหนก็ขึ้นไปบรรจบกันข้างบน' },
    { x: 4.6, z: 44.0, h: 0, name: 'เจ้าฟอง', sheet: 'folk', who: 'dog', route: [[6.0, 44.4], [0.4, 45.0], [-2.4, 42.0], [2.8, 41.6]], say: 'โฮ่ง! บุ๋ง บุ๋ง บุ๋ง' }],
  tale: k => ({ id: 'moonpearl', name: 'ไข่มุกของหอยยักษ์', who: 'มุกดา นักดำมุก', lv: 42, open: 'หอยยักษ์ที่ค่ายป่วยจนฟองอากาศบางลงทุกวัน ยายเคยบอกว่าต้องทาเมือกแมงกะพรุนให้ แล้วทำให้แนวปะการังกลับมาสงบ เจ้าช่วยฉันได้ไหม', close: 'ดูสิ ฟองกลับมาใสแล้ว หอยยักษ์คายของชิ้นนี้ออกมาให้เจ้าด้วย มันไม่เคยให้ใครมาก่อนเลยนะ',
    wait: 'ฟังเสียงฟองจากหอยยักษ์สิ เบากว่าเมื่อวานอีก ฝากด้วยนะ', young: 'กระแสน้ำข้างนอกยังแรงเกินไปสำหรับเจ้า ฝึกมาอีกหน่อยแล้วค่อยมาช่วยฉันนะ', after: 'ฟองอากาศแข็งแรงดีแล้ว ถ้าจะลงไปสุสานเรือจม ลงทางหลุมสีน้ำเงินมุมตะวันออกเฉียงเหนือได้เลย',
    steps: [k.slay('medusa', 10, 'แมงกะพรุนแก้วลอยอยู่ในสวนดอกไม้ทะเลทางตะวันตกและทุ่งหญ้าทะเลทางตะวันออกของค่าย'), k.bring('jelly', 8, 'มุกดา นักดำมุก', 'reef', 'แมงกะพรุนแก้วทำเมือกใสตก ใช้ทาเปลือกหอยยักษ์', 'เมือกชุดนี้ใสดีมาก หอยยักษ์อ้าปากรับเลย แต่มันยังสะดุ้งทุกครั้งที่ปักเป้าพองตัวใกล้ ๆ'), k.slay('puffer', 8, 'ปักเป้าอยู่ที่ลานแสงตะวันทางเหนือของค่าย พอมันพองตัวให้ถอยออกจากวงหนาม'), k.slay('seahorse', 8, 'ม้าน้ำเกราะปะการังอยู่บนระเบียงหอยมือเสือและลานพัดทะเล มันพุ่งเป็นเส้นตรง หลบออกข้างแล้วค่อยสวน'), k.talk('มุกดา นักดำมุก', 'reef', 'กลับไปหามุกดาที่ค่าย', 'มุกดานั่งอยู่ข้างเพิงเปลือกหอยในค่ายฟองอากาศ')],
    gift: { xp: 1.2, gold: 12000, things: [['@5.1', 1], ['core', 9]] } }), scene,
};
const ROSE = '#ff4f82', CORAL = '#ff6a44', ORANGE = '#ff9226', GOLD = '#ffcc3a', VIOLET = '#8f52ff', MAGENTA = '#e23cc0', TEAL = '#28c8b0', BLUE = '#3f86ff', LEMON = '#cfe04a';
/** the colours of each garden, and how the plants there are chosen from them */
const GARDEN = { bloom: [ROSE, MAGENTA, VIOLET, CORAL, ROSE], meadow: [GOLD, ORANGE, LEMON, TEAL, CORAL], sun: [ORANGE, ROSE, GOLD, VIOLET, CORAL], clams: [BLUE, VIOLET, TEAL, MAGENTA], tables: [ORANGE, CORAL, GOLD, ROSE], fans: [MAGENTA, VIOLET, ROSE, ORANGE], hole: [BLUE, TEAL, VIOLET, MAGENTA] };
const gardenAt = (x, z) => z < -25 ? Math.hypot(x - HOLE[0], z - HOLE[1]) < 15 ? 'hole' : 'fans' : z < 3 && Math.abs(x) > 17 ? x < 0 ? 'clams' : 'tables' : x < -19 ? 'bloom' : x > 19 ? 'meadow' : 'sun';
const hue = (R, x, z) => ink(R.pick(GARDEN[gardenAt(x + R.range(-4, 4), z + R.range(-3, 3))]), R.range(0.8, 1.15));

function scene(k) {
  const { X, H, b, S, crate, barrel, pot, circle, boxCol, clear, features } = k, sea = seaBoard(k), soft = sea.soft, R = dice(4), at = (x, z, s = 1, turn = 0, rx = 0, rz = 0, up = 0) => stand(X(x), H(X(x), z) + up, z, s, turn, rx, rz);
  // ---- what grows in dozens: drawn in light grey, each one gets its colour where it stands
  const pale = { col: '#b4a4a4', tip: '#ffffff', glow: 0.10 };
  sea.kind('stag', t => branchCoral(t, HERE, { ...pale, n: 4, sides: 3, bent: false, seed: 3 })); sea.kind('stag2', t => branchCoral(t, HERE, { ...pale, n: 3, sides: 4, bent: false, seed: 8, up: 1.2, r: 0.09 }));
  sea.kind('brain', t => brainCoral(t, HERE, { col: '#c8bcae', tip: '#ffffff', nu: 13, nv: 6 })); sea.kind('fan', t => fanCoral(t, HERE, pale)); sea.kind('tubes', t => tubeCoral(t, HERE, { ...pale, n: 5, sides: 6 }));
  sea.kind('table', t => tableCoral(t, HERE, { ...pale, r: 0.95, high: 0.5, sides: 16 })); sea.kind('rose', t => roseCoral(t, HERE, { ...pale, fine: 13 })); sea.kind('bud', t => softCoral(t, HERE, { ...pale, n: 3, buds: 3 })); sea.kind('nem', t => anemone(t, HERE, { col: '#a08890', arm: '#d8c8c8', tip: '#ffffff', n: 15, segs: 2, sides: 3, thick: 0.06, glow: 0.12 }));
  sea.kind('rock', t => reefRock(t, HERE, { seed: 2, barnacles: 2, nu: 10, nv: 5, col: '#b09888' }), { hue: false }); sea.kind('grass', t => seaGrass(t, HERE, { n: 8, segs: 3, col: '#1f7a58', tip: '#a8e890' })); sea.kind('kelp', t => kelp(t, HERE, { high: 3.6 })); sea.kind('star', t => seaStar(t, HERE, { col: '#e8c0b0', tip: '#ffffff' })); sea.kind('shell', t => conch(t, HERE, {})); sea.kind('scallop', t => scallop(t, HERE, {})); sea.kind('urchin', t => urchin(t, HERE, { n: 22 }));
  sea.kind('clam', t => clam(t, stand(0, 0.2, 0, 1, 0, -1.15), { open: 0.75, ribs: 4, mantle: '#d8d0e0', glow: 0.3 }));
  const near = (x, z, a, c, r) => Math.hypot(x - a, z - c) < r, N = (x, z, f = 1) => Math.sin(x * 0.23 * f + 1.7) * Math.cos(z * 0.27 * f - 0.6) + Math.sin(x * 0.11 * f - z * 0.17 * f + 2.4) * 0.6, plant = (n, x, z, o) => sea.plant(n, X(x), z, o), solid = (x, z, r, tall = 3) => { circle(X(x), z, r, H(X(x), z) - 1, H(X(x), z) + tall); clear(X(x), z, r + 0.5); }, pool = (x, z, r, c, f) => sea.pool(X(x), z, r, c, f);

  // ---- the camp: a giant clam breathes out the air for it
  { const F = at(7.6, 34.2, 2.75, -0.42); clam(soft, F, { seed: 5, col: '#c8a088', lip: '#fff0dc', mantle: '#1f8fe0', open: 1.22, ribs: 5, pearl: 0.17, glow: 0.45 }); solid(7.2, 35.0, 2.5, 3.5); k.clear(X(9.8), 32.4, 1.6); /* no plant closes the way out behind it */ pool(6.2, 37.4, 4.6, '#ffd8c0', 0.9); const p = spot(F, 0, 0.6, 0.7); sea.bubbles(p[0], p[1], p[2], { n: 22, high: 7.5, r: 0.7, size: 0.15 }); }
  sea.dome(X(0), H(X(0), 41) - 0.5, 41, 10.8);
  { /* a great shell keeps the current off the beds of sea grass */ const x = -9.6, z = 40.4; scallop(soft, at(x, z, 5.6, 0.5, -1.62, 0, 1.0), { col: '#e2707c', tip: '#ffe9d8', nu: 28 }); solid(x, z - 0.1, 1.5, 2.8); for (const [a, c, t] of [[-0.8, 1.7, '#ffd890'], [1.1, 1.5, '#ffb0a0']]) for (let i = 0; i < 6; i++) plant('grass', x + a + (i % 3) * 0.28, z + c + (i >> 1) * 0.22, { s: 0.5, rx: 1.25, turn: 0.3, tint: ink(t, 1.5) }); }
  crate(X(-12.2), 42.6, 0.8, 0.3); crate(X(-11.4), 43.8, 0.6, 1.0); barrel(X(-12.8), 44.2, 1); pot(X(-10.2), 43.6, 0.9); pot(X(8.8), 41.2, 1); barrel(X(9.4), 42.2, 0.95); crate(X(8.9), 43.4, 0.7, 0.5);
  clear(X(-11.6), 43.4, 2.2); clear(X(9), 42.2, 1.6);
  const lamp = (x, z, tall = 2.5, c = '#ffe2b0') => { const F = at(x, z); tube(soft, F, [[0, -0.2, 0], [0.05, tall * 0.5, 0.02], [0, tall, 0]], t => 0.10 - 0.04 * t, 6, t => ink(t > 0.9 ? '#ffd9c8' : '#c4788a', 0.8 + 0.4 * t), { skin: 1 }); for (const a of [0.4, 2.5, 4.4]) tube(soft, F, [[0, tall * 0.94, 0], [Math.cos(a) * 0.17, tall + 0.10, Math.sin(a) * 0.17], [Math.cos(a) * 0.15, tall + 0.30, Math.sin(a) * 0.15]], 0.035, 4, () => ink('#e08a98'), {}); ball(soft, inside(F, 0, tall + 0.20, 0, 0.17), { col: '#fff0dc', skin: 8, glow: 1.1, nu: 10, nv: 7 }); circle(X(x), z, 0.22, H(X(x), z) - 1, H(X(x), z) + tall); clear(X(x), z, 0.8); pool(x, z + 0.3, 2.8, c, 0.9); };
  for (const [x, z] of [[-4.2, 32.6], [4.2, 32.4], [-10.6, 36.6], [10.2, 45.2], [-3.4, 48.4]]) lamp(x, z);
  { /* shells on a string over the way out */ const A = [-4.2, 2.45, 32.6], B = [4.2, 2.45, 32.4], y = H(X(0), 32.5), f = t => [A[0] + (B[0] - A[0]) * t, y + A[1] - 1.1 * 4 * t * (1 - t) * 0.42, A[2] + (B[2] - A[2]) * t]; tube(soft, stand(X(0), 0, 0), [...Array(13)].map((_, i) => f(i / 12)), 0.022, 4, () => ink('#e8dcc0'), {}); for (let i = 1; i < 12; i++) { const q = f(i / 12); scallop(soft, stand(X(q[0]), q[1] - 0.05, q[2], 0.42, 0, 1.45), { col: ['#ff8a9a', '#ffc070', '#a890ff', '#70d8d0'][i % 4] }); } }

  // ---- the walls: every cliff wears the reef
  clothe(sea, k, { lip: ['stag', 'fan', 'tubes', 'rose', 'bud', 'brain', 'stag2'], foot: ['brain', 'stag', 'tubes', 'rose', 'rock', 'nem', 'fan', 'bud', 'table'], face: ['table', 'fan', 'stag2', 'rose', 'table'], tint: hue, block: 0.34, chance: { lip: 0.6, foot: 0.66, face: 0.34 }, s: [0.65, 1.35], where: (x, z) => Math.abs(x) < 72 && z > -58 && z < 56 });
  const wall = (P, seed, o = {}) => hedge(sea, k, P, { kinds: ['stag2', 'tubes', 'fan', 'stag', 'rose', 'table'], low: ['brain', 'bud', 'nem', 'rose', 'tubes'], rock: 'rock', seed, tint: hue, ...o });
  wall([[-66, 21.6], [-58, 23.4], [-51.5, 21.8]], 1); wall([[-53, 50], [-49.6, 43.4], [-52, 37.6]], 2); wall([[-28, 14.4], [-33.6, 12.6]], 3); wall([[66, 20.4], [58, 21.6], [52.4, 19.6]], 4); wall([[51, 50], [48.6, 43.6], [51.4, 37.4]], 5); wall([[-66, -12.4], [-58, -13.8], [-53.4, -12.8]], 6); wall([[66, -4.4], [58.4, -3.2]], 7); wall([[-39.6, -54], [-38.4, -47.6], [-40.4, -43.6]], 8); wall([[-21.4, 40.4], [-18.6, 44.6]], 9); wall([[21, 41], [18.2, 45]], 10);

  // ---- what each garden is known for
  const pillar = (x, z, tall, seed, c1, c2) => { const F = at(x, z); reefRock(soft, inside(F, 0, 0.1, 0, 1.25), { seed, barnacles: 8, col: '#a08878' }); reefRock(soft, inside(F, 0.1, tall * 0.36, 0, 0.98, seed), { seed: seed + 1, high: 1.1, barnacles: 4, col: '#a08878' }); tableCoral(soft, inside(F, 0.05, tall * 0.55, 0, 0.9), { seed, col: c1, tiers: 2, r: 1.35, high: 0.65, glow: 0.12 }); for (let i = 0; i < 5; i++) { const a = i * 1.25 + seed; sea.plant(['fan', 'stag', 'bud', 'tubes', 'rose'][i], X(x) + Math.cos(a) * 1.15, z + Math.sin(a) * 0.95, { s: 0.75, y: F.y + 0.25 + (i % 3) * 0.35, turn: Math.PI / 2 - a, rx: 0.5, tint: ink(i % 2 ? c1 : c2) }); } solid(x, z, 1.35, tall); };
  pillar(-6.0, 30.6, 3.0, 3, ORANGE, ROSE); pillar(5.6, 30.0, 2.7, 6, MAGENTA, GOLD); pillar(-7.4, -16.8, 3.0, 9, ROSE, VIOLET); pillar(6.6, -17.0, 2.8, 12, GOLD, TEAL); pillar(-10.4, -31.2, 3.0, 15, VIOLET, MAGENTA); pillar(9.6, -30.8, 2.8, 18, CORAL, VIOLET);
  const bigNem = (x, z, s, arm, tip, fish) => { anemone(soft, at(x, z, s, R() * 6), { seed: x | 0, col: '#8a2a5a', arm, tip, n: 58, long: 0.58, sides: 5, segs: 5, thick: 0.045, sway: 0.13, glow: 0.22 }); solid(x, z, s * 0.42, s * 0.6); pool(x, z + 0.4, s * 1.5, arm, 0.7); if (fish) sea.fish(X(x), H(X(x), z) + s * 0.85, z, { n: 6, r: s * 0.55, v: 0.7, size: 0.32, a: '#ff7a1e', b: '#fff6ea' }); };
  bigNem(-58, 39, 3.6, '#ff6fa8', '#fff0b8', 1); bigNem(-61, 29, 2.6, '#a878ff', '#ffd8f4'); bigNem(-55.4, 33.4, 2.0, '#ff8a68', '#fff0c8'); bigNem(-31.6, 37, 2.4, '#ff78c0', '#fff4c0', 1); bigNem(-33, 8.8, 2.2, '#c070ff', '#c8fff0'); bigNem(-26.6, -9.4, 2.0, '#58b0ff', '#e8fff8'); bigNem(12.6, -4.6, 2.0, '#ff9a4a', '#fff6c8', 1);
  const bigClam = (x, z, s, turn, mantle, col, seed) => { clam(soft, stand(X(x), H(X(x), z) + 0.25 * s, z, s, turn, -1.05), { seed, open: 0.85, ribs: 5, mantle, col, glow: 0.4 }); solid(x, z, s * 0.9, s * 1.2); pool(x, z + 0.4, s * 2.0, mantle, 0.7); for (let i = 0; i < 4; i++) { const a = i * 1.7 + seed; plant(['rose', 'brain', 'bud', 'tubes'][i], x + Math.cos(a) * s * 1.25, z + Math.sin(a) * s * 1.05, { s: 0.6, tint: hue(R, x, z) }); } };
  bigClam(-57, -5.4, 2.1, 0.3, '#18b8d8', '#d8c0a0', 1); bigClam(-31.6, -18.0, 1.9, -0.4, '#7a48f0', '#e0c8b0', 2); bigClam(-61, -18.6, 1.7, 0.7, '#e040b0', '#d0b8a8', 3); bigClam(-27, -1.6, 1.6, -0.2, '#20c890', '#d8c8b0', 4); bigClam(-48.6, -1.6, 1.3, 0.2, '#3a78ff', '#e0d0b8', 6); bigClam(-61.4, -50.2, 1.5, 0.4, '#f07838', '#e0c8b8', 5);
  const bigTable = (x, z, s, tiers, col, seed) => { tableCoral(soft, at(x, z, s), { seed, tiers, col, r: 1.35, high: 0.8, sides: 30, glow: 0.10 }); solid(x, z, s * 0.62, s * 2); pool(x, z + 0.6, s * 1.6, col, 0.35); };
  bigTable(57, -8.4, 1.9, 3, ORANGE, 2); bigTable(28.6, -17.4, 1.8, 3, '#ff7a5a', 4); bigTable(60, -18, 1.7, 2, GOLD, 7); bigTable(27.4, -3, 1.5, 3, '#ffa050', 5); bigTable(50.4, -0.6, 1.4, 2, ROSE, 9); bigTable(-13, 4.2, 1.5, 2, CORAL, 3); bigTable(12.6, -9.6, 1.5, 2, '#ff9a50', 8);
  const bigFan = (x, z, s, turn, col, tip, seed) => { fanCoral(soft, at(x, z, s, turn), { seed, col, tip, sway: 0.05, glow: 0.16 }); solid(x, z, s * 0.3, s * 1.4); pool(x, z + 0.8, s * 1.1, col, 0.4); };
  bigFan(-10, -49.6, 2.7, 0.25, '#7a34d8', '#f0a8ff', 1); bigFan(-3.4, -51, 3.1, 0.05, '#d02a78', '#ffc0b0', 2); bigFan(4, -50.6, 2.8, -0.12, '#8a40e8', '#ffb8f4', 3); bigFan(10.6, -49.2, 2.5, -0.3, '#e85a28', '#ffe0a0', 4); bigFan(-58, 5.6, 2.2, 0.4, '#c02aa0', '#ffc0f0', 5); bigFan(61, 41, 2.3, -0.4, '#e87a20', '#fff0a0', 6); bigFan(-46, -50.4, 2.2, 0.1, '#5a4ae0', '#b8e0ff', 7); bigFan(30, -50.8, 2.2, 0, '#2a78e0', '#b0fff0', 8);
  for (const [x, z, s, c, t] of [[-15, -41, 1.9, '#d84aa0', '#ffd0f0'], [13.6, -44, 1.8, '#f08a28', '#ffe8a0'], [60.6, 31, 1.9, '#f0a820', '#fff0a8'], [-46.4, 48.6, 1.7, '#e84a68', '#ffd8c8'], [31.4, 38.4, 1.7, '#28b8a0', '#d8fff0'], [59, -46, 1.8, '#4a6af0', '#c0f0ff']]) { tubeCoral(soft, at(x, z, s), { seed: x | 0, col: c, tip: t, n: 9, sides: 10, glow: 0.10 }); solid(x, z, s * 0.4, s); }

  // ---- the blue hole: what lies at its rim came from the floor below
  { const [x, z] = HOLE, y = H(X(x), z); sea.shade(X(x), z, 19, [0.08, 0.42, 0.95], 0.95); sea.shade(X(x), z, 13, [0.05, 0.30, 0.92], 0.95); pool(x, z, 3.4, '#58c8ff', 2.2); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28 + 0.3; sea.bubbles(X(x) + Math.cos(a) * 3.4, y, z + Math.sin(a) * 3.0, { n: 9, high: 11, r: 0.5, v: 1.0, size: 0.15 }); } sea.jellies(X(x), y + 5.2, z, { n: 7, r: 6.5, size: 0.75, col: '#7ac8ff' });
    anchor(b, at(35.6, -46.6, 1, 0.5, 0.34, 0.3), { high: 3.2, col: '#5a5048' }); solid(35.6, -46.4, 1.0, 3); const p = spot(at(35.6, -46.6, 1, 0.5, 0.34, 0.3), 0, 3.1, 0), q = [X(38.6), H(X(38.6), -43.4) + 0.12, -43.4]; chain(b, p, q, { sag: 0.7, size: 0.5 }); chain(b, q, [X(41.0), H(X(41.0), -42.6) + 0.10, -42.6], { sag: 0.05, size: 0.5 });
    for (let i = 0; i < 15; i++) { const a = -2.75 + i * 0.262, r = 10.2 + R.range(-0.3, 1.4); if (a > 0.9) continue; plant(i % 3 ? 'kelp' : 'rock', x + Math.cos(a) * r, z + Math.sin(a) * r * 0.92, { s: i % 3 ? R.range(0.7, 1.15) : R.range(0.8, 1.2), tint: i % 3 ? ink('#c8f0c0') : null, block: 0.35 }); } }

  // ---- the floor of the gardens. Where monsters live and where one walks it stays open sand
  const isle = (x, z) => N(x, z) > 0.42 ? 0.9 : N(x, z) > 0.22 ? 0.35 : 0.03;
  const foot = (x, z) => { const h = H(X(x), z); for (let i = 0; i < 8; i++) if (H(X(x + Math.cos(i * 0.785) * 4.2), z + Math.sin(i * 0.785) * 4.2) > h + 1.8) return 1; return 0; };   // the reef is thickest where a wall gives it shelter
  scatter(sea, k, { kinds: ['stag', 'brain', 'rose', 'tubes', 'bud', 'nem', 'stag2', 'rose', 'rock'], n: 7000, dens: (x, z) => near(x, z, ...HOLE, 9.6) ? 0 : foot(x, z) ? 0.62 : isle(x, z), gap: 1.25, s: [0.55, 1.05], camp: 5.6, path: 0.02, block: 0.42, seed: 21, tint: hue });
  scatter(sea, k, { kinds: ['nem'], n: 900, dens: (x, z) => x < -20 && z > 4 ? 0.55 * Math.max(0, N(x, z, 1.4) + 0.4) : 0, gap: 1.5, s: [0.5, 0.95], camp: 5, block: 0.35, seed: 22, tint: hue });
  scatter(sea, k, { kinds: ['grass'], n: 5200, dens: (x, z) => 0.12 + 0.3 * N(x, z, 1.7), gap: 0.62, s: [0.6, 1.2], camp: 0, path: 0.25, seed: 23, tint: Q => { const v = Q.range(0.8, 1.25); return [v * Q.range(0.9, 1.5), v, v * Q.range(0.8, 1.1)]; } });
  scatter(sea, k, { kinds: ['grass'], n: 7000, box: [20, 4, 66, 51], dens: (x, z) => 0.55 + 0.6 * N(x, z, 1.3), gap: 0.5, s: [0.7, 1.35], path: 0.25, seed: 33, tint: Q => { const v = Q.range(0.75, 1.2); return [v * Q.range(0.8, 1.6), v, v * Q.range(0.7, 1.1)]; } });
  scatter(sea, k, { kinds: ['kelp'], n: 500, dens: (x, z) => x > 21 && z > 4 && (x > 55 || z > 42 || N(x, z) > 0.8) ? 0.5 : near(x, z, -64, 44, 8) ? 0.3 : 0, gap: 2.1, s: [0.6, 1.1], camp: 6.5, block: 0.2, seed: 24, tint: Q => ink(Q.pick(['#ffffff', '#ffe8a8', '#d8ffc0'])) });
  scatter(sea, k, { kinds: ['clam'], n: 260, dens: (x, z) => x < -18 && z < 1 && z > -26 ? 0.6 : 0.05, gap: 5, s: [0.42, 0.7], camp: 5, block: 0.7, seed: 25, tint: hue });
  scatter(sea, k, { kinds: ['star', 'shell', 'scallop', 'star', 'urchin'], n: 700, dens: () => 0.6, gap: 3.0, s: [0.45, 0.85], path: 0.3, seed: 26, tint: Q => ink(Q.pick(['#ffb090', '#ffd890', '#ffc0d8', '#d8c0ff', '#ffffff']), 1.05) });
  { /* round the chest */ for (const [x, z, r] of [[-61.6, -44.2, 0.17], [-58.4, -47.4, 0.13], [-61.9, -47.0, 0.12]]) ball(soft, at(x, z, r, 0, 0, 0, r * 0.8), { col: '#fff0f4', skin: 8, glow: 0.7, nu: 9, nv: 6 }); pool(-60, -46, 3.4, '#ffe0a8', 0.8); }

  // ---- light, air and fish. The sand lies in the blue of the water, and only where the light comes down it is gold
  for (let i = 0, Q = dice(8); i < 80; i++) { const x = Q.range(-64, 64), z = Q.range(-50, 50); if (Math.hypot(x, z - 40) > 11) sea.shade(X(x), z, Q.range(6.5, 13), [0.16, 0.74, 1.0], Q.range(0.5, 0.9)); }
  const beams = (x, z, r, n, o) => sea.beams(X(x), z, r, n, o); beams(0, 2, 9, 9, { w: 1.7, high: 19, f: 0.55 }); beams(0, 24, 5, 3, { w: 1.2, f: 0.4 }); beams(1, 35, 6, 3, { w: 1.2, f: 0.3 }); beams(-44, 30, 11, 5, { w: 1.5, f: 0.45 }); beams(44, 30, 11, 5, { w: 1.5, f: 0.45 }); beams(-44, -10, 11, 5, { w: 1.5, f: 0.42 }); beams(44, -10, 11, 5, { w: 1.5, f: 0.42 }); beams(-1, -42, 9, 6, { w: 1.6, f: 0.48 }); beams(-52, -42, 7, 5, { w: 1.5, f: 0.48 }); beams(...HOLE, 6, 5, { w: 1.4, high: 20, f: 0.5 });
  pool(0, 2, 8, '#ffe6a0', 0.42); pool(-1, -41, 7, '#ffd8f0', 0.36);
  for (const [x, z, n] of [[-9.6, 9, 10], [11.4, 12.2, 9], [-40, 41, 10], [-63, 9, 9], [41, 40, 10], [62, 10, 9], [-38, -20.6, 9], [22, -11, 9], [62, -10.6, 9], [-15, -50, 10], [16, -36.5, 9], [-57, -29, 10]]) { chimneyOf(x, z); sea.bubbles(X(x), H(X(x), z) + 0.5, z, { n, high: 8.5, r: 0.22, size: 0.13 }); }
  function chimneyOf(x, z) { plant('rock', x, z, { s: 0.55, tint: [1, 0.95, 0.95] }); }
  for (const [x, y, z, r, n, a, c, s] of [[2, 3.4, 9, 4.4, 14, '#ffc21e', '#fff4c0', 0.30], [-44, 3.6, 32, 5.5, 18, '#3a7aff', '#ffe03a', 0.28], [-55, 3.2, 16, 4, 12, '#ff6a9a', '#ffffff', 0.28], [45, 3.8, 32, 5.5, 20, '#38d8c8', '#f8fff0', 0.26], [55, 3.2, 14, 4, 12, '#ff9a2a', '#3a3a5a', 0.30], [-46, 3.4, -8, 5, 16, '#8a6aff', '#ffe0f8', 0.28], [45, 3.4, -11, 5, 16, '#ffd030', '#5a48c8', 0.30], [-3, 3.8, -44, 4.6, 16, '#ff70b0', '#fff0a0', 0.30], [-50, 3.4, -45, 3.8, 12, '#38a8ff', '#e8ffff', 0.28], [54, 3.6, -34, 4.4, 14, '#4a90ff', '#fff080', 0.28]]) sea.fish(X(x), H(X(x), z) + y, z, { n, r, a, b: c, size: s, v: 1.1 });
  sea.jellies(X(-36), 5.6, 44, { n: 4, r: 5, size: 0.42, col: '#ff9ad0' }); sea.jellies(X(36), 5.4, 44, { n: 4, r: 5, size: 0.42, col: '#90f0d8' });
  sea.done(); void [S, boxCol, features];
}
