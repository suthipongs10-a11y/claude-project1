// What the owner's page knows of the game: names and pictures of things, lands, classes and companions, and in which words money is told of.
// All of it comes out of the game's own tables, which only hold rules and need no picture of the world; what cannot be had from there is copied and says so.
import { ITEMS, IDS, GRADES, SLOT, item, label, split, join, valid, graded, twofold, shade } from './items.js';
import { pic, tile, hammer } from './ui.js';
import { JOBS, NOVICE, title } from './jobs.js';
import { WAYS } from './ways.js';
import { REALMS } from './realms.js';
import { PETS } from './pets.js';
import { ATTRS, ATTR } from './attr.js';
import { el, num, button, dialog, input, select, whole, empty } from './somsee_kit.js';

export { ITEMS, GRADES, SLOT, JOBS, ATTRS, ATTR, item, label, split, pic, tile, title };
/** a thing that this page does not know (it is older than the server) is called by its key */
export const known = key => valid(key), called = key => valid(key) ? label(key) : String(key);
const own = (o, k) => typeof k === 'string' && Object.hasOwn(o, k);
/** the first land has its name in lands.js, which builds the world: it is written here once more */
export const landOf = id => id === 'home' ? 'แดนผาสายน้ำ' : own(REALMS, id) ? REALMS[id].name : id ? String(id) : '–';
export const jobOf = id => own(JOBS, id) ? JOBS[id].name : NOVICE.name;
export const jobNow = q => q.job && !own(JOBS, q.job) ? String(q.job) : title(q) + (q.job && q.god ? ' (God)' : '');
export const petOf = k => own(PETS, k) ? PETS[k].of : String(k);
export const wayOf = (job, w) => { if (!w || !own(JOBS, job)) return ''; const L = WAYS[job], q = typeof w === 'number' ? L[w - 1] : L.find(x => x.id === w); return q ? q.name : String(w); };
/** 11 -> เลเวล 11–20 */
export const band = a => a >= 120 ? 'เลเวล 120' : a === 111 ? 'เลเวล 111–119' : `เลเวล ${a}–${a + 9}`;
/** why coins came or went. The reasons are those of ledger.js; chat.js has words for them which are not handed out, and which speak to the player ("sold").
 *  Here they are told the way the owner sees them */
const WHY = { loot: 'เก็บได้จากมอนสเตอร์', sell: 'ขายของให้ร้านในเกม', buy: 'ซื้อของจากร้านในเกม', quest: 'รางวัลเควส', gem: 'แลกคริสตัล', room: 'ขยายกระเป๋า', swap: 'แลกกับผู้เล่นอื่น', sold: 'ร้านผู้เล่นขายได้', shopsold: 'ร้านผู้เล่นขายได้', shopbuy: 'ซื้อจากร้านผู้เล่น', till: 'เก็บเงินจากร้านตัวเอง', forge: 'ตีบวกสำเร็จ', miss: 'ตีบวกพลาด', bore: 'เจาะรูสำเร็จ', boremiss: 'เจาะรูพลาด', hallow: 'หลอมหมวกบอสขั้นเทวะ', set: 'ใส่ผลึกวิญญาณ', pull: 'ถอดผลึกวิญญาณ', smelt: 'หลอมแร่', cargo: 'ใบสั่งของประจำสัปดาห์', make: 'สร้างอาวุธสำเร็จ', crack: 'สร้างอาวุธพลาด', hand: 'ส่งของให้ชาวเมือง', refill: 'แลกเหยื่อ', job: 'ของประจำอาชีพ', gift: 'ของขวัญในเกม', star: 'เพิ่มดาวคู่หู', catch: 'จับสัตว์เลี้ยง', cook: 'ทำอาหาร', fairbuy: 'ซื้อจากตลาดกลาง', fairgot: 'รับของจากตลาดกลาง', fairsold: 'ขายได้ที่ตลาดกลาง', fairback: 'ตลาดกลางคืนของ', fair: 'ฝากขายที่ตลาดกลาง', guild: 'กิลด์', stash: 'ฝากเข้าคลัง', fetch: 'ถอนจากคลัง', home: 'ส่งเข้าคลัง', want: 'วางเงินตั้งรับซื้อ', wantback: 'เลิกตั้งรับซื้อ ได้เงินคืน', wantgot: 'ร้านรับซื้อของมา', wantsell: 'ขายให้ร้านที่รับซื้อ', shelf: 'วางขายในร้าน', back: 'เก็บของจากร้าน', dress: 'แต่งตัวคู่หู', feed: 'ให้อาหารคู่หู', lure: 'ขว้างเหยื่อ', nest: 'ฟักไข่', unnest: 'เก็บไข่คืน', eat: 'กินอาหาร', learn: 'เรียนสกิล', reset: 'ล้างแต้ม', post: 'ของขวัญจากห้องนี้', coupon: 'คูปอง', other: 'อื่น ๆ', '': 'อื่น ๆ' };
export const whyOf = k => own(WHY, k) ? WHY[k] : String(k);

/** a small picture with the name, in the colour of its grade (darker than in the game: the paper here is white) */
export function thing(key, n = 0) { const e = el('span', `th${valid(key) ? ` t${shade(key)}` : ''}`); if (valid(key)) { const g = split(key)[1]; e.append(pic(key)); const t = el('span', '', called(key)), h = hammer(key); if (g) t.append(el('small', '', ` ${GRADES[g].name}`)); if (h) t.append(h); e.append(t); } else e.append(el('span', '', String(key))); if (n > 1) e.append(el('b', '', `x${num(n)}`)); return e; }
export const things = (L, gold = 0) => { const e = el('div', 'ths'); if (gold) e.append(money(gold)); for (const [k, n] of L || []) e.append(thing(k, n)); return e; };
export const money = (n, cls = '') => { const e = el('span', 'coins ' + cls), i = el('i'); i.setAttribute('aria-hidden', 'true'); e.append(i, el('b', '', num(n))); e.title = `${num(n)} เหรียญ`; return e; };
/** the same in one line of words */
export const wordsOf = (L, gold = 0) => [gold ? `${num(gold)} เหรียญ` : '', ...(L || []).map(([k, n]) => called(k) + (valid(k) && split(k)[1] ? ` (${GRADES[split(k)[1]].name})` : '') + ` x${num(n)}`)].filter(Boolean).join(', ');

// ---- choosing things
const GROUPS = [['arm', 'อาวุธ', I => I.slot === 'arm'], ['armor', 'เกราะและโล่', I => I.slot === 'armor' || I.slot === 'shield'], ['wear', 'ผ้าคลุมและรองเท้า', I => I.slot === 'cape' || I.slot === 'shoes'], ['ring', 'เครื่องประดับ', I => I.slot === 'ring'], ['hat', 'หมวก', I => I.slot === 'hat'], ['face', 'หน้ากากและปาก', I => (I.slot === 'mask' || I.slot === 'mouth') && !I.wing], ['wing', 'ปีก', I => I.wing], ['soul', 'ผลึกวิญญาณ', I => I.soul], ['ore', 'แร่และตีบวก', I => I.ore || I.boost || I.bore || I.flame || I.part || I.coat || I.spoil], ['egg', 'ไข่และเหยื่อ', I => I.egg || I.lure || I.lamp], ['pet', 'ของคู่หู', I => I.pslot], ['tonic', 'บัฟเร่งเวลาล่า', I => I.tonic], ['box', 'กล่องสุ่ม', I => I.box], ['food', 'อาหารและวัตถุดิบ', I => I.dish || I.raw || I.eat], ['rest', 'อื่น ๆ', () => true]];
const groupOf = id => GROUPS.find(g => g[2](ITEMS[id]))[0];
/** what stands under the name: for whom, from which level */
const forWhom = I => [I.cls ? jobOf(I.cls) : '', I.lv ? `เลเวล ${I.lv}` : '', I.pslot ? 'คู่หู' : '', I.bound ? 'แลกต่อไม่ได้' : ''].filter(Boolean).join(' · ');
let SEEK = null;
export const MOST = 12, MANY = 999;

/** the list of all things to pick from. has(id) = how many times it was taken, take(id) -> false if there is no room */
function pickFrom(has, take) {
  SEEK ||= IDS.map(id => [id, groupOf(id), `${ITEMS[id].name} ${ITEMS[id].tag || ''} ${id} ${ITEMS[id].cls ? jobOf(ITEMS[id].cls) : ''}`.toLowerCase()]);
  const w = dialog('เลือกสิ่งของ', { wide: true, cls: 'pickd' }), q = input('search', { placeholder: 'พิมพ์ชื่อของ เช่น ปีก แร่ ผลึก' }), kind = select([['', 'ทุกหมวด'], ...GROUPS.map(g => [g[0], g[1]])], ''), job = select([['', 'ทุกอาชีพ'], ...Object.values(JOBS).map(j => [j.id, j.name])], ''), L = el('div', 'pick'), n = el('p', 'hint'), top = el('div', 'picktop'), done = button('เสร็จแล้ว', () => w.close(), 'main'); q.setAttribute('aria-label', 'ค้นหาสิ่งของ'); kind.setAttribute('aria-label', 'หมวด'); job.setAttribute('aria-label', 'อาชีพ'); n.setAttribute('role', 'status');
  const count = () => { const c = has(); n.textContent = c ? `เลือกแล้ว ${c} จาก ${MOST} อย่าง กดซ้ำเพื่อเพิ่มจำนวน` : 'กดที่ของเพื่อใส่ลงไป จำนวน ระดับ และค่าตีบวกเลือกได้ทีหลัง'; };
  const draw = () => { const s = q.value.trim().toLowerCase().split(/\s+/).filter(Boolean), hit = SEEK.filter(([id, g, t]) => (!kind.value || g === kind.value) && (!job.value || !ITEMS[id].cls || ITEMS[id].cls === job.value) && s.every(x => t.includes(x))); const out = []; for (const [g, name] of GROUPS) { const G = hit.filter(h => h[1] === g); if (!G.length) continue; const grid = el('div', 'pickg'); for (const [id] of G) { const I = ITEMS[id], b = el('button', 'pk'), t = el('span'), c = el('em', '', has(id) ? `x${has(id)}` : ''); b.type = 'button'; t.append(el('b', '', I.name), el('small', '', forWhom(I))); b.append(pic(id), t, c); b.onclick = () => { if (take(id) === false) return w.say(`ใส่ได้ไม่เกิน ${MOST} อย่าง`); w.say(''); c.textContent = `x${has(id)}`; count(); }; grid.append(b); } out.push(el('h4', '', `${name} (${G.length})`), grid); } L.replaceChildren(...out.length ? out : [empty('ไม่พบของที่ตรงกับคำค้น', 'ลองพิมพ์คำสั้นลง หรือเลือกทุกหมวด')]); };
  q.oninput = () => { draw(); L.scrollTop = 0; }; kind.onchange = job.onchange = () => { draw(); L.scrollTop = 0; }; top.append(q, kind, job); w.body.append(top, L); w.foot.append(n, done); draw(); count(); q.focus(); }

/** the things that go into a present: a list with number, grade and refine step, and the button that opens the list to pick from. e.items() -> [[key, n], ...] */
export function basket(change = () => { }) {
  const e = el('div', 'bk'), list = el('ul'); let L = []; const add = button('เลือกสิ่งของ', () => pickFrom(id => id ? L.filter(q => q.id === id).reduce((s, q) => s + q.n, 0) : L.length, id => { const q = L.find(q => q.id === id && !q.g && !q.p && !q.no); if (q) q.n = Math.min(MANY, q.n + 1); else if (L.length >= MOST) return false; else L.push({ id, g: 0, p: 0, n: 1 }); draw(); }), '', 'plus');
  function draw() { add.disabled = L.length >= MOST; list.replaceChildren(...L.map(q => { const I = ITEMS[q.id], r = el('li'), t = el('span', 'nm2'), set = el('span', 'bs'), n = input('number', { min: 1, max: MANY, value: q.n }); t.append(el('b', '', I.name), el('small', '', forWhom(I))); r.append(pic(join(q.id, q.g, q.p)), t, set); if (twofold(q.id)) { const s = select([[0, 'มีรู'], [1, 'ไม่มีรู']], q.no ? 1 : 0, v => { q.no = !!+v; change(); }); s.setAttribute('aria-label', `รูใส่ผลึกของ${I.name}`); set.append(s); }
    if (graded(q.id)) { const s = select(GRADES.map((g, i) => [i, g.name]).filter(([i]) => valid(join(q.id, i))), q.g, v => { q.g = +v; change(); }); s.setAttribute('aria-label', `ระดับของ${I.name}`); set.append(s); } if (I.slot && valid(join(q.id, 0, 1))) { const s = select([...Array(11).keys()].map(i => [i, i ? `+${i}` : 'ไม่ตีบวก']), q.p, v => { q.p = +v; change(); }); s.setAttribute('aria-label', `ค่าตีบวกของ${I.name}`); set.append(s); }
    n.setAttribute('aria-label', `จำนวนของ${I.name}`); n.oninput = () => { q.n = whole(n, 1, MANY, 1); change(); }; n.onblur = () => { n.value = q.n; }; const x = el('button', 'x'); x.type = 'button'; x.setAttribute('aria-label', `เอา${I.name}ออก`); x.onclick = () => { L = L.filter(o => o !== q); draw(); add.focus(); }; set.append(n, x); return r; })); if (e.items) change(); /* not while it is being made */ }
  e.append(list, add); draw(); e.items = () => { const M = new Map(); for (const q of L) { const k = join(q.id, q.g, q.p, [], '', q.no); M.set(k, Math.min(MANY, (M.get(k) || 0) + q.n)); } return [...M]; }; e.empty = () => { L = []; draw(); }; e.put = K => { L = K.filter(([k]) => valid(k)).map(([k, n]) => { const [id, g, p, , , no] = split(k); return { id, g, p, no, n }; }); draw(); }; return e; }
