// Guilds and the central market: what is allowed and what comes of it. Rules only (and the one check for addresses, ads.js), because two different places keep
// the books with them: the game's own server (server/realm.mjs) for everybody, or, where there is no server, one page for itself (banner.js, depot.js).
// So nothing in here believes what it is told: every word is measured before it is used.
//
// `who` is whoever asks: { id, name, lv, job, sex }. Behind it stands an account on the server, or the traveller of the page. Every request answers
// { ok: true, ... } or { ok: false, why: words for the player }. Asking the same thing twice (a line that broke) never counts twice.
import { advert, NO_ADS, NO_SIGN } from './ads.js';

const clip = (v, a, b) => Math.min(b, Math.max(a, Math.floor(Number(v)) || 0)), isObj = v => typeof v === 'object' && v !== null && !Array.isArray(v), no = why => ({ ok: false, why }), yes = (o = {}) => ({ ok: true, ...o });
/** words of a stranger on one line: nothing that cannot be seen or piles up marks, at most n characters */
export const line = (s, n) => typeof s !== 'string' ? '' : [...s.slice(0, 2000).normalize('NFC').replace(/[\s\u2028\u2029]+/gu, ' ').replace(/[\p{Cc}\p{Co}\p{Cn}\p{Cs}\p{Cf}\p{DI}\u2800]/gu, '').replace(/(\p{M}{3})\p{M}+/gu, '$1').trim()].slice(0, n).join('').trim();
export const TAG = /^[a-z0-9]{8,24}$/, WHO = /^[a-z0-9]{1,48}$/;

// ---- the crest: 24 x 24 points in sixteen colours, 0 = nothing there. Four bits a point and six bits a letter make 384 letters ...
export const SIDE = 24, DOTS = SIDE * SIDE;
export const INK = ['', '#fbf3df', '#c9c2ab', '#6f7480', '#1d1f2a', '#8a3b2c', '#e0463e', '#ff9a4d', '#ffd457', '#6ccf5e', '#1f7a4a', '#58d5e0', '#3f7ff0', '#24377f', '#9a5be8', '#ff86c2'];
export const INKS = ['ลบ', 'ขาวงาช้าง', 'เงิน', 'เทา', 'ดำ', 'น้ำตาล', 'แดง', 'ส้ม', 'ทอง', 'เขียวอ่อน', 'เขียวเข้ม', 'ฟ้า', 'น้ำเงิน', 'กรมท่า', 'ม่วง', 'ชมพู'];
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
/** ... so that it goes through every line: 576 numbers 0..15 -> letters */
export function pack(dots) { let s = '', hold = 0, n = 0; for (let i = 0; i < DOTS; i++) { hold = hold << 4 | dots[i] & 15; n += 4; while (n >= 6) { n -= 6; s += ABC[hold >> n & 63]; hold &= (1 << n) - 1; } } return s; }
export function unpack(s) { const d = new Uint8Array(DOTS); if (!isCrest(s)) return d; let hold = 0, n = 0, i = 0; for (const c of s) { hold = hold << 6 | ABC.indexOf(c); n += 6; while (n >= 4 && i < DOTS) { n -= 4; d[i++] = hold >> n & 15; hold &= (1 << n) - 1; } } return d; }
export const isCrest = s => typeof s === 'string' && /^[A-Za-z0-9_-]{384}$/.test(s);
/** a few letters that change when the crest does: with them others know whether the picture they have is still the right one */
export const mark = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(36); };

// what a crest can be put together from. Every sign is drawn in a square of 16: # the colour of the sign, + its shade, o the light on it
export const FIELDS = [['shield', 'โล่'], ['round', 'วงกลม'], ['square', 'สี่เหลี่ยม'], ['gem', 'เพชร'], ['six', 'หกเหลี่ยม'], ['flag', 'ธงหางแฉก'], ['none', 'ไม่มีพื้น']];
export const CUTS = [['plain', 'เรียบ'], ['pale', 'ผ่าตั้ง'], ['fess', 'ผ่านอน'], ['bend', 'ผ่าเฉียง'], ['quarter', 'สี่ช่อง'], ['stripe', 'ลายทาง'], ['check', 'หมากรุก'], ['ray', 'รัศมี'], ['chief', 'คาดบน']];
const SIGN = {
  sword: ['ดาบ', '.......o#.......', '......o##+......', '......o##+......', '......o##+......', '......o##+......', '......o##+......', '......o##+......', '......o##+......', '......o##+......', '..#...o##+...#..', '..####o##+####..', '...+++++++++....', '.......##.......', '.......#+.......', '......####......', '.......++.......'],
  swords: ['ดาบไขว้', 'o#............#o', '###..........###', '.###........###.', '..###......###..', '...###....###...', '....###..###....', '.....######.....', '......####......', '......####......', '.....##++##.....', '.#..##+..+##..#.', '.####+....+####.', '..##+......+##..', '..####....####..', '.##..#....#..##.', '##............##'],
  crown: ['มงกุฎ', '................', '.......##.......', '......o###......', '.#.....##.....#.', '###....##....###', '.#.....##.....#.', '.##...####...##.', '.##...####...##.', '.###.######.###.', '.##############.', '.o#############.', '.o############+.', '.##############.', '................', '.o#############.', '.+++++++++++++..'],
  naga: ['พญานาค', '......##........', '.....####..##...', '....o#####.###..', '...o##.#####.#..', '...####..###....', '..o#####........', '..+..####.......', '......####......', '.......o###.....', '........o###....', '..###....###+...', '.##+##...###+...', '.##.+##.o##+....', '.###.#####+.....', '..########+.....', '....++++........'],
  wolf: ['หมาป่า', '.#............#.', '.##..........##.', '.###........###.', '.####......####.', '.##############.', '.o#############.', '.o#############.', '.#..########..#.', '.##..######..##.', '..############+.', '..o##########+..', '...##########+..', '....########+...', '.....#....#+....', '......#++#+.....', '.......##.......'],
  skull: ['กะโหลก', '................', '....########....', '...o#########...', '..o###########..', '..o###########..', '..#...####...#..', '..#...####...#..', '..#...#..#...#..', '..####....####..', '...####..####...', '....########+...', '....#.#..#.#....', '....#.#..#.#....', '....########....', '.....++++++.....', '................'],
  lotus: ['ดอกบัว', '................', '.......##.......', '......o##+......', '......o##+......', '..#..o####+..#..', '..##.o####+.##..', '..###o####+###..', '#..##o####+##..#', '##.###o##+###.##', '.##.##o##+##.##.', '.o##.##oo##.##+.', '..o####oo####+..', '...o########+...', '....+######+....', '......++++......', '................'],
  heart: ['หัวใจ', '................', '..####....####..', '.oo####..######.', 'oo#####.########', 'o##############+', 'o##############+', '###############+', '.#############+.', '.#############+.', '..###########+..', '...#########+...', '....#######+....', '.....#####+.....', '......###+......', '.......#+.......', '................'],
  star: ['ดาว', '.......##.......', '.......##.......', '......o##+......', '......o##+......', '.....o####+.....', '#####o####+#####', '.o############+.', '..o##########+..', '...o########+...', '....o######+....', '...o#######+....', '...o###..###+...', '..o##......##+..', '..##........#+..', '.#............#.', '................'],
  moon: ['พระจันทร์', '.....####.......', '...o###.........', '..o###......#...', '.o###......###..', '.o###.......#...', 'o###............', 'o###............', 'o###..........#.', 'o####........##.', 'o#####......###.', '.o############+.', '.o###########+..', '..o#########+...', '...+######++....', '.....++++.......', '................'],
  sun: ['พระอาทิตย์', '.......##.......', '..#....##....#..', '...#........#...', '......####......', '....########....', '....o#######....', '...o#########...', '##.o#########.##', '##.o#########.##', '...##########...', '....########+...', '....########....', '......####......', '...#........#...', '..#....##....#..', '.......##.......'],
  bolt: ['สายฟ้า', '........#####...', '.......o####....', '......o####.....', '.....o####......', '....o####.......', '...o########....', '..o########+....', '..#######+......', '......o##+......', '.....o##+.......', '.....##+........', '....o#+.........', '....#+..........', '...#+...........', '...#............', '................'],
  flame: ['เปลวไฟ', '.......#........', '.......##.......', '......o##.......', '...#..o###......', '...#.o####..#...', '..##.o#####.##..', '..##o######.##..', '.o##########.##.', '.o#############.', '.o#####oo######.', '.o####oooo#####.', '.o####oooo####+.', '..o###oooo###+..', '...o###oo###+...', '....+#####++....', '................'],
  drop: ['หยดน้ำ', '.......#........', '.......##.......', '......o##.......', '......o###......', '.....o####......', '.....o#####.....', '....o######.....', '....o#######....', '...oo#######+...', '...oo########+..', '...oo########+..', '...oo#######++..', '....o#######+...', '.....######+....', '......++++......', '................'],
  tree: ['ต้นไม้', '......####......', '....o######.....', '...o########....', '..o#####+####...', '..o###+#######..', '.o############+.', '.o####+###+###+.', '..###########+..', '...+##+##+##+...', '.....+.##.+.....', '.......##.......', '.......##+......', '.......##+......', '......o##+......', '.....####+#.....', '...##.+..+.##...'],
  wing: ['ปีกคู่', '................', '#..............#', '##............##', '###....##....###', '####...##...####', 'o####..##..####+', '.o####.##.####+.', '#.####.##.####.#', '##.###o##+###.##', '.##.##o##+##.##.', '..##.#o##+#.##..', '...##.o##+.##...', '....##.##.##....', '......o##+......', '.......##.......', '.......#+.......'],
  paw: ['อุ้งเท้า', '................', '....##....##....', '...o###..o###...', '...o###..o###...', '...####..####...', '.##.##....##.##.', '###..........###', '###...####...###', '.##.o######+.##.', '....o#######....', '...o########+...', '...o########+...', '...o########+...', '...+###++###+...', '....+++..+++....', '................'],
  anchor: ['สมอเรือ', '......####......', '.....##..##.....', '.....##..##.....', '......####......', '.......##.......', '...##########...', '...+++o##+++....', '......o##+......', '......o##+......', '#.....o##+.....#', '##....o##+....##', '###...o##+...###', '.o##..o##+..##+.', '..o###o##+###+..', '...+########+...', '.....++++++.....'],
  rose: ['กุหลาบ', '.....#####......', '...o##+++##.....', '..o##+##+##+....', '..##+#++#+##....', '..##+#+##+##....', '..###+##+##+....', '...##++++#+.....', '....#####+......', '......#+....##..', '.##...#+..###+..', '.o##..#+.###+...', '..+##.#+##+.....', '....###+.......', '......#+........', '......#+........', '......#+........'],
  hammer: ['ค้อน', '................', '..##########....', '.o###########...', '.o############..', '.o############..', '.+##########++..', '..+++o##++++....', '.....o##+.......', '.....o##+.......', '.....o##+.......', '.....o##+.......', '.....o##+.......', '.....o##+.......', '.....####.......', '.....++++.......', '................'],
};
export const SIGNS = [['', 'ไม่มีรูป'], ...Object.entries(SIGN).map(([k, v]) => [k, v[0]])];
const LIGHT = { 1: 1, 2: 1, 3: 2, 4: 3, 5: 7, 6: 7, 7: 8, 8: 1, 9: 1, 10: 9, 11: 1, 12: 11, 13: 12, 14: 15, 15: 1 }, SHADE = { 1: 2, 2: 3, 3: 4, 4: 4, 5: 4, 6: 5, 7: 6, 8: 7, 9: 10, 10: 4, 11: 12, 12: 13, 13: 4, 14: 13, 15: 14 };
const inside = { square: (x, y) => Math.abs(x) <= 10.5 && Math.abs(y) <= 10.5, round: (x, y) => x * x + y * y <= 121, gem: (x, y) => Math.abs(x) + Math.abs(y) <= 14.2, six: (x, y) => Math.abs(x) <= 10.5 && Math.abs(y) <= 11.6 - Math.abs(x) * 0.55, shield: (x, y) => y >= -10.5 && Math.abs(x) <= (y < 2 ? 9.6 : 9.6 * Math.sqrt(Math.max(0, 1 - ((y - 2) / 9.6) ** 2)) + 0.2), flag: (x, y) => Math.abs(x) <= 9.5 && y >= -11.5 && y <= 11.5 - Math.max(0, 6 - Math.abs(x) * 0.7), none: () => false };
const cut = { plain: () => 0, pale: x => x > 0, fess: (x, y) => y > 0, bend: (x, y) => x > y, quarter: (x, y) => x > 0 !== y > 0, stripe: x => Math.floor((x + 12) / 3) % 2, check: (x, y) => (Math.floor((x + 12) / 4) + Math.floor((y + 12) / 4)) % 2, ray: (x, y) => Math.floor((Math.atan2(y, x) / Math.PI + 1) * 8 + 0.5) % 2, chief: (x, y) => y < -5 };
/** q = { field, cut, a, b: the two colours of the field, rim: of its edge, sign, ink: of the sign } -> points */
export function compose(q) {
  const d = new Uint8Array(DOTS), f = inside[q.field] || inside.shield, c = cut[q.cut] || cut.plain, at = (x, y) => f(x - 11.5, y - 11.5); for (let y = 0; y < SIDE; y++) for (let x = 0; x < SIDE; x++) if (at(x, y)) d[y * SIDE + x] = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => x + i < 0 || x + i >= SIDE || y + j < 0 || y + j >= SIDE || !at(x + i, y + j)) ? q.rim : c(x - 11.5, y - 11.5) ? q.b : q.a;
  const S = SIGN[q.sign]?.slice(1); if (!S) return d; const ink = { '#': q.ink, '+': SHADE[q.ink] || q.ink, o: LIGHT[q.ink] || q.ink }, X = 4, Y = q.field === 'shield' ? 3 : q.field === 'flag' ? 2 : 4, dark = q.ink === 4 || q.ink === 13 ? 1 : 4, on = (x, y) => (S[y] || '')[x] in ink;
  /* a dark line all round, or a red sword on a red field could not be seen */ if (q.field !== 'none') for (let y = -1; y <= 16; y++) for (let x = -1; x <= 16; x++) if (!on(x, y) && (on(x + 1, y) || on(x - 1, y) || on(x, y + 1) || on(x, y - 1)) && d[(y + Y) * SIDE + x + X]) d[(y + Y) * SIDE + x + X] = dark;
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (on(x, y)) d[(y + Y) * SIDE + x + X] = ink[S[y][x]]; return d; }
/** the pieces a picture was made of, or the nearest ones when it was drawn by hand: { kit, same: it is exactly that } */
export function pieces(d) {
  const most = f => { const n = new Uint16Array(16); for (let i = 0; i < DOTS; i++) if (d[i] && f(i)) n[d[i]]++; let k = 0; for (let c = 1; c < 16; c++) if (n[c] > n[k]) k = c; return k || 1; }, plan = (field, cut, sign) => compose({ field, cut, a: 1, b: 2, rim: 3, sign, ink: 10 }), far = (e, stop = DOTS) => { let n = 0; for (let i = 0; i < DOTS && n < stop; i++) if (e[i] !== d[i]) n++; return n; };
  const all = []; for (const [field] of FIELDS) { const e = plan(field, 'plain', ''), rim = most(i => e[i] === 3), L = [];
    for (const [cut] of CUTS) { const e = plan(field, cut, ''), q = { field, cut, a: most(i => e[i] === 1), b: most(i => e[i] === 2), rim, sign: '', ink: 8 }; L.push([far(compose(q)), q]); }
    L.sort((p, q) => p[0] - q[0]); for (const [, q] of L.slice(0, 4)) for (const [sign] of SIGNS) { const e = compose({ field: 'none', cut: 'plain', a: 1, b: 1, rim: 1, sign, ink: 10 }), up = field === 'shield' ? 1 : field === 'flag' ? 2 : 0, ink = most(i => e[i + up * SIDE] === 10), t = { ...q, sign, ink }, n = far(compose(t)); all.push([n, t]); } }
  /* a big sign hides the field behind it, so the field is read once more, only where the best signs leave it open */
  let [low, kit] = all.sort((p, q) => p[0] - q[0])[0]; const seen = []; for (const [, t] of all) { if (!low || seen.length > 5) break; const id = t.field + t.sign; if (seen.includes(id)) continue; seen.push(id); for (const [cut] of CUTS) { const e = plan(t.field, cut, t.sign), q = { ...t, cut, a: most(i => e[i] === 1), b: most(i => e[i] === 2) }, n = far(compose(q), low); if (n < low) { low = n; kit = q; } } }
  return { kit, same: !low };
}
/** one by the throw of dice */
export const anyCrest = (rnd = Math.random) => { const pick = L => L[Math.floor(rnd() * L.length)], a = pick([4, 5, 6, 10, 12, 13, 14, 3]), b = pick([6, 7, 8, 10, 12, 13, 14, 2].filter(c => c !== a)), ink = pick([1, 8, 7, 11, 15, 9].filter(c => c !== a && c !== b)); return { field: pick(FIELDS.slice(0, 6))[0], cut: pick(CUTS)[0], a, b, rim: pick([1, 8, 2]), sign: pick(SIGNS.slice(1))[0], ink }; };

// ---- guilds
export const COST = 20000, NEED = 15 /* the level of who founds one */, LONG = 16, HEAD = 0, VICE = 1, MAN = 2, RANKS = ['หัวหน้ากิลด์', 'รองหัวหน้า', 'สมาชิก'], VICES = 3;
/** points from which a guild has its level: 1 to 10 */
export const STEPS = [0, 4000, 14000, 34000, 70000, 130000, 220000, 350000, 540000, 800000], GIFT = 50 /* coins for one point */;
export const rung = x => { let l = 1; while (l < STEPS.length && x >= STEPS[l]) l++; return l; };
export const room = lv => 12 + lv * 4;
/** what being in it is good for: more to learn and more coins, a little for each level */
export const boon = lv => lv > 0 ? { exp: 0.005 * lv, gold: 0.01 * lv } : { exp: 0, gold: 0 };
/** points for a creature that fell */
export const worth = lv => 1 + Math.floor(clip(lv, 1, 200) / 10);
/** what a guild can learn: its people give things away (bond.js), out of that its pot grows, and the head spends it here. Everybody in the guild has it, wherever he is. A little each: who fights a great foe
 *  alone does not win by it. kind: [name, what it does, which number of stats() in items.js, how much of it for each step, how it is written for one step] */
export const ARTS = { might: ['ธงศึก', 'พลังโจมตี', 'might', 0.008, 0.008], heart: ['สายใยชีวิต', 'HP สูงสุด', 'hearts', 0.075, 0.015], mind: ['บทสวดร่วมใจ', 'SP ฟื้นเร็วขึ้น', 'regen', 0.02, 0.02], rest: ['กองไฟพี่น้อง', 'HP ฟื้นนอกการสู้เร็วขึ้น', 'vigor', 0.06, 0.06], luck: ['โชคหมู่คณะ', 'ของตกบ่อยขึ้น', 'luck', 0.01, 0.01], learn: ['ตำรากิลด์', 'EXP ที่ได้รับ', 'exp', 0.01, 0.01] }, ART = Object.keys(ARTS);
/** what the next step costs out of the pot, and from which level of the guild on it can be learned */
export const TOLL = [400, 1200, 3000, 6500, 13000], FLOOR = [1, 2, 4, 6, 8], PEAK = TOLL.length;
/** the most one person gives in a day (in points: so much his guild gets, and as many guild coins he), and a pot is never fuller than this */
export const DAILY = 300, POT = 200000;
/** the steps as they may stand in a book: only what there is, only what was learned */
export const steps = sk => { const o = {}; if (isObj(sk)) for (const k of ART) { const n = clip(sk[k], 0, PEAK); if (n) o[k] = n; } return o; };
/** the same as numbers for stats() */
export const aid = sk => { const o = {}; for (const k in steps(sk)) o[ARTS[k][2]] = ARTS[k][3] * clip(sk[k], 0, PEAK); return o; };
/** why the next step cannot be learned; '' = it can */
export const whyArt = (g, k) => { const n = g.sk?.[k] || 0; return !Object.hasOwn(ARTS, k) ? 'ไม่มีสกิลนี้' : n >= PEAK ? 'ระดับสูงสุดแล้ว' : rung(g.x) < FLOOR[n] ? `กิลด์ต้องเลเวล ${FLOOR[n]}` : (g.pot || 0) < TOLL[n] ? 'พลังกิลด์ไม่พอ' : ''; };
export const title = s => { const n = line(s, LONG); return [...n].length >= 2 && /[\p{L}\p{N}]/u.test(n) ? n : ''; };
const key = s => s.toLowerCase().replace(/[\s_.\-]+/g, '');
const person = (w, r) => ({ id: w.id, n: line(w.name, 20) || 'นักเดินทาง', lv: clip(w.lv, 1, 120), a: line(w.by, 60) || null, job: typeof w.job === 'string' && /^[a-z]{1,12}$/.test(w.job) ? w.job : null, sex: w.sex === 'f' ? 'f' : 'm', r, x: 0, seen: 0, at: 0, /* he has the second class */ ...(w.adv ? { v: 1 } : {}) });
/** the week of the guilds begins on Monday at midnight, Thai time */
export const week = now => Math.floor((Math.floor((now + 7 * 36e5) / 864e5) + 3) / 7);
/** points for a member: all he ever brought (x), and what of it in this week (k = which one, y) */
export function score(m, n, now) { const k = week(now); m.x = Math.min(1e9, m.x + n); if (m.k !== k) { m.k = k; m.y = 0; } m.y = Math.min(1e9, (m.y || 0) + n); }
export const weekly = (m, now) => m.k === week(now) ? m.y || 0 : 0;

export class Clans {
  /** most = how many guilds, few = members at most whatever the level (a page without a server) */
  constructor(data, o = {}) { this.o = { most: 3000, few: 999, ...o }; this.all = new Map(); this.of = new Map(); this.calls = new Map(); this.load(data); }
  load(data) { for (const g of Array.isArray(data?.guilds) ? data.guilds : []) { const c = tidy(g); if (!c || this.all.has(c.id)) continue; c.men = c.men.filter(m => !this.of.has(m.id)); if (!c.men.length) continue; if (!c.men.some(m => m.r === HEAD)) c.men[0].r = HEAD; this.all.set(c.id, c); for (const m of c.men) this.of.set(m.id, c.id); } if (isObj(data?.calls)) for (const [k, L] of Object.entries(data.calls)) if (WHO.test(k) && Array.isArray(L)) { const Q = L.filter(q => isObj(q) && this.all.has(q.g)).slice(-10).map(q => ({ g: q.g, by: line(q.by, 20), at: clip(q.at, 0, 9e15) })); if (Q.length) this.calls.set(k, Q); } }
  /** as it is written down */
  dump() { return { guilds: [...this.all.values()], calls: Object.fromEntries(this.calls) }; }
  mine(id) { return this.all.get(this.of.get(id)) || null; }
  /** what everybody may see of whoever is in one */
  badge(id) { const g = this.mine(id), m = g?.men.find(m => m.id === id); return m ? { i: g.id, n: g.n, l: rung(g.x), r: m.r, h: mark(g.em) } : null; }
  /** the guild as its people see it: me = which of them I am */
  view(id) { const g = this.mine(id); return g ? { id: g.id, n: g.n, em: g.em, x: g.x, pot: g.pot || 0, sk: { ...g.sk }, note: g.note, at: g.at, ...(g.re ? { re: 1 } : {}), men: g.men.map(m => ({ ...m })), asks: g.men.find(m => m.id === id).r <= VICE ? g.asks.map(m => ({ ...m })) : [], me: id } : null; }
  row(g) { return { id: g.id, n: g.n, em: g.em, l: rung(g.x), x: g.x, c: g.men.length, max: Math.min(this.o.few, room(rung(g.x))), by: g.men.find(m => m.r === HEAD).n, note: g.note }; }
  /** the list for the board: the strongest first */
  board(n = 60) { return [...this.all.values()].sort((a, b) => b.x - a.x || a.at - b.at).slice(0, n).map(g => this.row(g)); }
  /** the same with my own things: what a page asks for when its window opens */
  state(who, now) { const g = this.mine(who.id), m = g?.men.find(m => m.id === who.id); if (m) { const p = person(who, m.r); Object.assign(m, { n: p.n, a: p.a, lv: p.lv, job: p.job, sex: p.sex, seen: now }); if (p.v) m.v = 1; else delete m.v; } return yes({ guild: this.view(who.id), calls: g ? [] : (this.calls.get(who.id) || []).map(q => ({ ...this.row(this.all.get(q.g)), from: q.by })) }); }
  enter(g, p, now) { const L = Math.min(this.o.few, room(rung(g.x))); if (g.men.length >= L) return no(`กิลด์เต็มแล้ว รับได้ ${L} คน`); g.men.push({ ...p, r: MAN, x: 0, seen: now, at: now }); this.of.set(p.id, g.id); this.calls.delete(p.id); for (const q of this.all.values()) q.asks = q.asks.filter(a => a.id !== p.id); return yes({ touched: g.men.map(m => m.id) }); }
  out(g, id) { g.men = g.men.filter(m => m.id !== id); this.of.delete(id); }

  /** one wish of one person. q = { do, ... }; `touched` in the answer: whose windows should look again */
  act(who, q, now) {
    if (!isObj(who) || !WHO.test(who.id) || !isObj(q)) return no('คำสั่งไม่ถูกต้อง'); const g = this.mine(who.id), me = g?.men.find(m => m.id === who.id), all = g ? g.men.map(m => m.id) : [], other = g && typeof q.id === 'string' ? g.men.find(m => m.id === q.id) : null, stay = (o = {}) => yes({ touched: all, ...o });
    switch (q.do) {
      case 'make': { if (g) return g.op === q.op ? yes({ again: true }) : no('อยู่ในกิลด์อยู่แล้ว ออกจากกิลด์เดิมก่อน'); if (clip(who.lv, 0, 200) < NEED) return no(`ต้องเลเวล ${NEED} ขึ้นไปจึงจะตั้งกิลด์ได้`); const n = title(q.n); if (advert(n)) return no(NO_SIGN); if (!n) return no(`ชื่อกิลด์ยาว 2 ถึง ${LONG} ตัว และต้องมีตัวอักษร`); if (!isCrest(q.em) || !/[^A]/.test(q.em)) return no('ยังไม่มีตรากิลด์'); if ([...this.all.values()].some(o => key(o.n) === key(n))) return no('มีกิลด์ชื่อนี้แล้ว ลองชื่ออื่น'); if (this.all.size >= this.o.most) return no('ตอนนี้ตั้งกิลด์เพิ่มไม่ได้แล้ว'); if (!TAG.test(q.op) || this.all.has(q.op)) return no('คำสั่งไม่ถูกต้อง');
        this.all.set(q.op, { id: q.op, op: q.op, n, em: q.em, x: 0, pot: 0, sk: {}, note: '', at: now, men: [{ ...person(who, HEAD), seen: now, at: now }], asks: [], gifts: [] }); this.of.set(who.id, q.op); this.calls.delete(who.id); for (const o of this.all.values()) o.asks = o.asks.filter(a => a.id !== who.id); return yes({ paid: COST, touched: [who.id] }); }
      case 'ask': { if (g) return no('อยู่ในกิลด์อยู่แล้ว'); const o = this.all.get(q.g); if (!o) return no('ไม่พบกิลด์นี้แล้ว'); if ((this.calls.get(who.id) || []).some(c => c.g === o.id)) return this.enter(o, person(who, MAN), now); if (o.asks.some(a => a.id === who.id)) return yes(); if (o.asks.length >= 40) return no('กิลด์นี้มีคนขอเข้าเยอะมาก ลองใหม่ภายหลัง'); if ([...this.all.values()].filter(c => c.asks.some(a => a.id === who.id)).length >= 5) return no('ขอเข้าได้ครั้งละ 5 กิลด์ รอคำตอบก่อน'); o.asks.push({ ...person(who, MAN), at: now }); return yes({ touched: o.men.filter(m => m.r <= VICE).map(m => m.id) }); }
      case 'join': { if (g) return no('อยู่ในกิลด์อยู่แล้ว'); const L = this.calls.get(who.id) || [], o = this.all.get(q.g); if (!o || !L.some(c => c.g === q.g)) return no('คำชวนนี้หมดอายุแล้ว'); return this.enter(o, person(who, MAN), now); }
      case 'refuse': { const L = (this.calls.get(who.id) || []).filter(c => c.g !== q.g); if (L.length) this.calls.set(who.id, L); else this.calls.delete(who.id); return yes(); } }
    if (!g) return no('ยังไม่ได้อยู่ในกิลด์');
    switch (q.do) {
      case 'crest': if (me.r !== HEAD) return no('เปลี่ยนตราได้เฉพาะหัวหน้ากิลด์'); if (!isCrest(q.em) || !/[^A]/.test(q.em)) return no('ตรานี้ใช้ไม่ได้'); g.em = q.em; /* it was changed before: from now on that costs something where diamonds are kept (server/deal.mjs) */ g.re = 1; return stay();
      case 'note': if (me.r > VICE) return no('แก้ประกาศได้เฉพาะหัวหน้าและรองหัวหน้า'); { const s = line(q.s, 120); if (advert(s)) return no(NO_ADS); g.note = s; } return stay();
      /* to: the account that is invited */ case 'invite': { if (me.r > VICE) return no('ชวนคนได้เฉพาะหัวหน้าและรองหัวหน้า'); if (!WHO.test(q.to)) return no('ชวนคนนี้ไม่ได้'); if (this.of.has(q.to)) return no(this.of.get(q.to) === g.id ? 'อยู่ในกิลด์ของเราอยู่แล้ว' : 'คนนี้อยู่ในกิลด์อื่นแล้ว'); if (g.men.length >= Math.min(this.o.few, room(rung(g.x)))) return no('กิลด์เต็มแล้ว'); const a = g.asks.find(p => p.id === q.to); if (a) return this.enter(g, a, now); const L = (this.calls.get(q.to) || []).filter(c => c.g !== g.id && this.all.has(c.g)).slice(-9); L.push({ g: g.id, by: me.n, at: now }); if (this.calls.size > 20000) this.calls.clear(); this.calls.set(q.to, L); return yes({ touched: [q.to] }); }
      case 'let': case 'deny': { if (me.r > VICE) return no('ตอบคำขอได้เฉพาะหัวหน้าและรองหัวหน้า'); const a = g.asks.find(p => p.id === q.id); if (!a) return no('คำขอนี้ไม่อยู่แล้ว'); g.asks = g.asks.filter(p => p !== a); if (q.do === 'deny') return stay(); if (this.of.has(a.id)) return no('คนนี้เข้ากิลด์อื่นไปแล้ว'); const r = this.enter(g, a, now); if (!r.ok) g.asks.push(a); return r; }
      case 'kick': if (!other || other === me) return no('ไม่พบสมาชิกคนนี้'); if (me.r >= other.r || me.r > VICE) return no('ไม่มีสิทธิ์ให้คนนี้ออก'); this.out(g, other.id); return stay();
      case 'rank': { const r = clip(q.r, VICE, MAN); if (me.r !== HEAD) return no('ตั้งตำแหน่งได้เฉพาะหัวหน้ากิลด์'); if (!other || other === me) return no('ไม่พบสมาชิกคนนี้'); if (r === VICE && other.r !== VICE && g.men.filter(m => m.r === VICE).length >= VICES) return no(`มีรองหัวหน้าได้ ${VICES} คน`); other.r = r; return stay(); }
      case 'lead': if (me.r !== HEAD) return no('มอบตำแหน่งได้เฉพาะหัวหน้ากิลด์'); if (!other || other === me) return no('ไม่พบสมาชิกคนนี้'); me.r = VICE; other.r = HEAD; for (const m of g.men.filter(m => m.r === VICE && m !== me).slice(VICES - 1)) m.r = MAN; return stay();
      case 'leave': if (me.r === HEAD && g.men.length > 1) return no('มอบตำแหน่งหัวหน้าให้คนอื่นก่อน หรือยุบกิลด์'); this.out(g, me.id); if (!g.men.length) this.end(g); return stay();
      case 'end': if (me.r !== HEAD) return no('ยุบกิลด์ได้เฉพาะหัวหน้ากิลด์'); for (const id of all) this.of.delete(id); this.end(g); return stay();
      case 'gift': { const n = Math.floor(clip(q.gold, 0, 1e9) / GIFT); if (n < 1) return no(`บริจาคอย่างน้อย ${GIFT} เหรียญ`); if (!TAG.test(q.op)) return no('คำสั่งไม่ถูกต้อง'); if (g.gifts.includes(q.op)) return yes({ paid: n * GIFT, again: true }); g.gifts.push(q.op); if (g.gifts.length > 200) g.gifts.shift(); const was = rung(g.x); g.x = Math.min(1e9, g.x + n); score(me, n, now); return stay({ paid: n * GIFT, up: rung(g.x) > was }); }
      /* things were given: x = what they are worth in points (bond.js); whoever keeps the book of the giver has taken them from him already */ case 'offer': { const n = clip(q.x, 0, DAILY); if (n < 1) return no('ของที่เลือกยังไม่ครบแต้ม'); if (!TAG.test(q.op)) return no('คำสั่งไม่ถูกต้อง'); if (g.gifts.includes(q.op)) return yes({ again: true }); if ((g.pot || 0) + n > POT) return no('คลังพลังกิลด์เต็มแล้ว ให้หัวหน้าอัพสกิลก่อน'); g.gifts.push(q.op); if (g.gifts.length > 200) g.gifts.shift(); const was = rung(g.x); g.pot = (g.pot || 0) + n; g.x = Math.min(1e9, g.x + n); score(me, n, now); me.d = Math.min(1e9, (me.d || 0) + n); return stay({ up: rung(g.x) > was }); }
      case 'art': { if (me.r !== HEAD) return no('อัพสกิลกิลด์ได้เฉพาะหัวหน้ากิลด์'); if (typeof q.k !== 'string') return no('คำสั่งไม่ถูกต้อง'); const why = whyArt(g, q.k); if (why) return no(why); const n = g.sk?.[q.k] || 0; /* the step he has seen: pressed twice it is not two steps */ if (q.r !== n + 1) return no('ระดับเปลี่ยนไปแล้ว ดูใหม่อีกครั้ง'); g.pot -= TOLL[n]; g.sk = { ...g.sk, [q.k]: n + 1 }; return stay(); }
      /* what fell since the last word: nobody fells more than a hundred a minute, whatever he says */ case 'work': { const span = Math.min(600, Math.max(0, (now - (me.w || 0)) / 1000)), n = Math.min(clip(q.x, 0, 1e6), Math.ceil(span * 100 / 60 * worth(who.lv))); me.w = now; const was = rung(g.x); g.x = Math.min(1e9, g.x + n); score(me, n, now); return rung(g.x) > was ? stay({ up: true }) : yes({ x: g.x }); } }
    return no('คำสั่งไม่ถูกต้อง'); }
  end(g) { this.all.delete(g.id); for (const [k, L] of this.calls) { const Q = L.filter(c => c.g !== g.id); if (Q.length) this.calls.set(k, Q); else this.calls.delete(k); } }
}
/** a guild out of a file, a save or another page; null = there is no sense in it */
export function tidy(g) {
  if (!isObj(g) || !TAG.test(g.id) || !title(g.n) || !isCrest(g.em)) return null; const seen = new Set(), who = m => isObj(m) && typeof m.id === 'string' && WHO.test(m.id) && !seen.has(m.id) && seen.add(m.id) ? { ...person({ ...m, name: m.n, by: m.a, adv: m.v }, clip(m.r, HEAD, MAN)), x: clip(m.x, 0, 1e9), seen: clip(m.seen, 0, 9e15), at: clip(m.at, 0, 9e15), ...(m.d ? { d: clip(m.d, 0, 1e9) } : {}), ...(m.w ? { w: clip(m.w, 0, 9e15) } : {}), ...(m.y ? { k: clip(m.k, 0, 1e6), y: clip(m.y, 0, 1e9) } : {}) } : null, men = (Array.isArray(g.men) ? g.men : []).slice(0, room(10)).map(who).filter(Boolean); if (!men.length) return null; let head = false; for (const m of men) if (m.r === HEAD) { if (head) m.r = MAN; head = true; }
  return { id: g.id, op: TAG.test(g.op) ? g.op : g.id, n: title(g.n), em: g.em, x: clip(g.x, 0, 1e9), pot: clip(g.pot, 0, POT), sk: steps(g.sk), note: line(g.note, 120), at: clip(g.at, 0, 9e15), ...(g.re ? { re: 1 } : {}), men, asks: (Array.isArray(g.asks) ? g.asks : []).slice(0, 40).map(who).filter(Boolean), gifts: (Array.isArray(g.gifts) ? g.gifts : []).filter(s => TAG.test(s)).slice(-200) }; }

// ---- the central market. Whatever is offered lies with the market and no longer in a bag; what was bought, sold or came back waits in the box of
// its owner until he says that he has it. Nothing is ever in two places, and nothing in none.
export const LOTS = 12, WEEK = 7 * 864e5, TAX = 0.05, MOST = 999, RICH = 999999999, THING = /^[A-Za-z0-9_.+~-]{1,60}$/;
/** what the market keeps of every thousand coins: less from merchants, and least from Black Smiths. It is written down with the thing when it is put there, and that is what counts when it is sold */
export const FEE = Math.round(TAX * 1000), FEES = [30, 20], feeOf = t => t?.job !== 'merchant' ? FEE : FEES[t.adv ? 1 : 0];
/** and what it costs to put something out at all, of every thousand coins of the whole price asked: paid at once and gone, sold or not. Whoever keeps a shop of his own pays nothing of the kind */
export const LAYS = [30, 20, 10], LEAST = 10, layOf = t => LAYS[t?.job !== 'merchant' ? 0 : t.adv ? 2 : 1], layFor = (t, sum) => Math.max(LEAST, Math.ceil(sum * layOf(t) / 1000));
/** what is left of a price for whoever sold */
export const net = (gold, fee = FEE) => Math.max(1, gold - Math.ceil(gold * fee / 1000));
export class Fair {
  constructor(data, o = {}) { this.o = { most: 6000, lots: LOTS, ...o }; this.rows = new Map(); this.box = new Map(); this.done = new Map(); this.rev = 1; this.load(data); }
  load(data) {
    for (const r of Array.isArray(data?.rows) ? data.rows : []) { const c = isObj(r) && !r.bot /* made up by the game: there were such sellers once */ && TAG.test(r.id) && THING.test(r.k) && WHO.test(r.by) && { id: r.id, k: r.k, n: clip(r.n, 0, MOST), c: clip(r.c, 0, RICH), by: r.by, w: line(r.w, 20), at: clip(r.at, 0, 9e15), f: clip(r.f ?? FEE, FEES.at(-1), FEE) }; if (c && c.n && c.c) this.rows.set(c.id, c); }
    if (isObj(data?.box)) for (const [id, L] of Object.entries(data.box)) if (WHO.test(id) && Array.isArray(L)) { const Q = L.filter(m => isObj(m) && TAG.test(m.id) && ['sold', 'got', 'back'].includes(m.t) && THING.test(m.k)).map(m => ({ id: m.id, t: m.t, k: m.k, n: clip(m.n, 1, MOST), g: clip(m.g, 0, RICH), w: line(m.w, 20), at: clip(m.at, 0, 9e15) })); if (Q.length) this.box.set(id, Q); }
    if (isObj(data?.done)) for (const [id, L] of Object.entries(data.done)) if (WHO.test(id) && Array.isArray(L)) this.done.set(id, L.filter(s => TAG.test(s)).slice(-80)); }
  dump() { return { rows: [...this.rows.values()], box: Object.fromEntries(this.box), done: Object.fromEntries(this.done) }; }
  post(id, m) { let L = this.box.get(id); if (!L) this.box.set(id, L = []); L.push(m); }
  did(id, op) { let L = this.done.get(id); if (!L) this.done.set(id, L = []); if (L.length >= 80) L.shift(); L.push(op); }
  /** what a page needs for its window. rev = the list it has already: then it is not sent again */
  look(who, rev) { return yes({ rev: this.rev, ...(rev === this.rev ? {} : { rows: [...this.rows.values()].map(r => [r.id, r.k, r.n, r.c, r.w, r.at, r.by === who.id ? 1 : 0, ...(r.by === who.id ? [r.f] : [])]) }), box: this.box.get(who.id) || [] }); }
  act(who, q, now, fresh = () => Math.random().toString(36).slice(2, 12).padEnd(10, '0')) {
    if (!isObj(who) || !WHO.test(who.id) || !isObj(q)) return no('คำสั่งไม่ถูกต้อง'); const bad = no('คำสั่งไม่ถูกต้อง');
    switch (q.do) {
      case 'sell': { if (!TAG.test(q.op) || !THING.test(q.k) || !(q.n >= 1 && q.n <= MOST) || !(q.c >= 1 && q.c <= RICH)) return bad; if (this.done.get(who.id)?.includes(q.op)) return yes({ again: true }); if (this.rows.has(q.op)) return bad; if ([...this.rows.values()].filter(r => r.by === who.id).length >= this.o.lots) return no(`ฝากขายได้ครั้งละ ${this.o.lots} รายการ`); if (this.rows.size >= this.o.most) return no('ตลาดเต็มแล้ว ลองใหม่ภายหลัง');
        this.rows.set(q.op, { id: q.op, k: q.k, n: clip(q.n, 1, MOST), c: clip(q.c, 1, RICH), by: who.id, w: line(who.name, 20) || 'นักเดินทาง', at: now, f: clip(who.fee ?? FEE, FEES.at(-1), FEE) }); this.did(who.id, q.op); this.rev++; return yes(); }
      case 'buy': { if (!TAG.test(q.op) || !TAG.test(q.id)) return bad; if (this.done.get(who.id)?.includes(q.op)) return yes({ again: true }); const r = this.rows.get(q.id), n = clip(q.n, 0, MOST); if (!r) return no('ของชิ้นนี้ขายไปแล้ว'); if (r.by === who.id) return no('ซื้อของตัวเองไม่ได้'); if (r.c !== q.c) return no('ราคาเปลี่ยนไปแล้ว ดูใหม่อีกครั้ง'); if (n < 1 || n > r.n) return no(`เหลืออยู่ ${r.n} ชิ้น`); if (n * r.c > RICH) return no('ราคารวมสูงเกินไป ซื้อทีละน้อยลง');
        if (!(r.n -= n)) this.rows.delete(r.id); this.did(who.id, q.op); this.post(r.by, { id: fresh(), t: 'sold', k: r.k, n, g: net(n * r.c, r.f), w: line(who.name, 20), at: now }); this.post(who.id, { id: fresh(), t: 'got', k: r.k, n, g: n * r.c, w: r.w, at: now }); this.rev++; return yes(); }
      case 'back': { const r = this.rows.get(q.id); if (!r || r.by !== who.id) return no('รายการนี้ไม่อยู่แล้ว ดูในกล่องรับของ'); this.rows.delete(r.id); this.post(who.id, { id: fresh(), t: 'back', k: r.k, n: r.n, g: 0, w: '', at: now }); this.rev++; return yes(); }
      case 'took': { const S = new Set(Array.isArray(q.ids) ? q.ids.slice(0, 500) : []), L = (this.box.get(who.id) || []).filter(m => !S.has(m.id)); if (L.length) this.box.set(who.id, L); else this.box.delete(who.id); return yes(); } }
    return bad; }
  /** what nobody wanted for a week goes home. true = something changed */
  sweep(now, fresh = () => Math.random().toString(36).slice(2, 12).padEnd(10, '0')) { let any = false; for (const r of [...this.rows.values()]) if (now - r.at > WEEK) { this.rows.delete(r.id); this.post(r.by, { id: fresh(), t: 'back', k: r.k, n: r.n, g: 0, w: '', at: now }); any = true; } if (any) this.rev++; return any; }
}
