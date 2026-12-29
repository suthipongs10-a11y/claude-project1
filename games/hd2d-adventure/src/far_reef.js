// ใต้ทะเลชั้น 1 แนวปะการัง
import { SEA, foes } from './undersea_foes.js';

export default {
  id: 'reef', name: 'ใต้ทะเลชั้น 1 แนวปะการัง', lv: [40, 51], css: '#ff9fb0', note: 'สวนปะการังใต้แสงตะวัน แมงกะพรุน ปักเป้า และม้าน้ำเกราะปะการัง', floor: 1, dust: '#c9b48c', stone: '#e8dcc0',
  who: SEA.reef, kinds: foes.reef,
  realm: k => { const { pts, road, near, S } = k; return {
    bounds: k.box, base: 1.4, roll: 0.5, coast: pts('-74,-54 74,-54 74,54 -74,54'), regions: [], ramps: [], cuts: [], paths: [road(1.3, '0,42 0,20 0,0 0,-20 20,-36 40,-46')], clearings: [[S, 41, 5]],
    camp: { x: S, z: 41, r: 9 }, keeper: [5, 40],
    warps: [{ id: 'in', name: 'ค่ายฟองอากาศ', at: [-4.5, 38], to: [-2.6, 38.8] }, { id: 'deep', name: 'ทางลึก', at: [6, -14], to: [7.6, -12.6] }],
    gates: [{ land: 'home', name: 'ขึ้นสู่ชายหาด', at: [-7, 47], to: [-7, 43] }, { land: 'wreck', name: 'ลงชั้น 2', at: [40, -48], to: [40, -44] }],
    zones: [{ id: 'camp', name: 'ค่ายฟองอากาศ', note: 'เขตปลอดภัย มอนสเตอร์ไม่เข้ามา', css: '#ffd76a', at: (x, z) => near(x, z, 0, 41, 9) }, { id: 'all', name: 'ใต้ทะเลชั้น 1 แนวปะการัง', note: 'สวนปะการังใต้แสงตะวัน แมงกะพรุน ปักเป้า และม้าน้ำเกราะปะการัง', css: '#ff9fb0', at: () => true }],
    labels: [['ค่ายฟองอากาศ', 0, 49]], mobs: [['medusa', -28, 26, 4], ['medusa', 22, 30, 4], ['medusa', 48, 6, 3], ['puffer', -44, 8, 4], ['puffer', 6, 8, 4], ['puffer', 30, -14, 3], ['seahorse', -30, -20, 3], ['seahorse', 2, -24, 3], ['seahorse', 46, -34, 3], ['puffer', -52, -30, 3]], chest: [-58, -46], gems: [] }; },
  theme: { day: { uSunCol: [1.2, 1.9, 2.1], uSky: [0.20, 0.44, 0.58], uBounce: [0.10, 0.22, 0.26], uFog: [0.06, 0.26, 0.38] }, night: { uSunCol: [0.3, 0.6, 1.0], uSky: [0.08, 0.18, 0.30], uBounce: [0.04, 0.08, 0.12], uFog: [0.02, 0.09, 0.18] }, uZenith: [0.05, 0.30, 0.46], uFogK: 1.6, uSea: 1, grass: 0.2, uLiq: 2,
    motes: { v: [0.05, 0.5, 0.04], c: [1.2, 1.7, 1.9, 0.6], s: 0.04, n: 1.2, leaf: null, glow: [0.8, 1.6, 1.9], em: 0.2 }, birds: 0, root: -3 },
  grow: k => ({ model: { stone: () => k.stones(80, '#8f9a98', 0) }, big: [[['stone'], [], 0.1, 5, 0.3, [1, 1.6]]].map(q => [q[0], q[1], () => q[2], ...q.slice(3)]), small: [[['stone'], [], 0.3, [0.8, 2], 1400]] }),
  ladders: [], folk: [], scene: k => { void k; },
};
