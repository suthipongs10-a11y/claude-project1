// The kitchen: what can be cooked, what it takes and what it does for whoever eats it. Rules only, like items.js.
//
// Of a traveller t it uses  cook: 0 = never learned, else what was cooked so far (+1)   meal: null | [dish, seconds left]
// One meal works at a time; the next one takes its place. A class dish (cls) does its full share for that class and half for the others.

import { mark } from './ledger.js';

const dish = (name, lv, worth, need, eat, buff, secs, say, cls) => ({ name, lv, worth, need, eat, buff, secs, say, cls });
/** need = { ingredient: how many }, eat = what it gives back at once (hearts: 5 = the whole life of a beginner), buff = in the terms of
 *  stats(): might strength, def toughness, speed on foot, haste of blows, crit, sp, regen, heal, luck; secs = how long it lasts */
export const DISHES = {
  skewer: dish('เนื้อย่างเสียบไม้', 1, 34, { meat: 2, herb: 1 }, { hearts: 2.5 }, { might: 0.06 }, 240, 'กลิ่นควันหอม ๆ กินแล้วมีแรงฟาด'),
  soup: dish('ซุปเห็ดหอม', 1, 32, { fungus: 2, herb: 1 }, { hearts: 2 }, { def: 0.06 }, 240, 'อุ่นท้อง ร่างกายทนทานขึ้น'),
  pancake: dish('แพนเค้กน้ำผึ้ง', 1, 40, { flour: 1, egg: 1, honey: 1 }, { sp: 60 }, { regen: 0.5 }, 240, 'หวานนุ่ม สมองแล่น SP ฟื้นเร็ว'),
  crabrice: dish('ข้าวผัดปู', 2, 58, { claw: 2, flour: 1, egg: 1 }, { hearts: 3 }, { speed: 0.12 }, 300, 'อิ่มแล้วเท้าเบา วิ่งเร็วขึ้น'),
  curry: dish('แกงเผ็ดพริกไฟ', 3, 86, { meat: 2, chili: 2, spice: 1 }, { hearts: 3 }, { might: 0.12 }, 300, 'เผ็ดจนอยากหาอะไรฟัน'),
  sorbet: dish('หวานเย็นเกล็ดหิมะ', 3, 84, { flake: 2, berry: 2, honey: 1 }, { sp: 90 }, { haste: 0.06, regen: 0.3 }, 300, 'เย็นชื่นใจ มือไวขึ้น'),
  steak: dish('สเต๊กนักรบ', 3, 130, { meat: 3, spice: 1, fungus: 1 }, { hearts: 4 }, { might: 0.12, def: 0.1 }, 420, 'จานโปรดของนักดาบ ทั้งแรงทั้งอึด', 'knight'),
  tea: dish('ชาดาราจักร', 3, 130, { herb: 3, honey: 2, flake: 1 }, { sp: 140 }, { sp: 40, regen: 0.8, might: 0.1 }, 420, 'จิบแล้วเห็นดาว SP ไหลไม่หยุด', 'mage'),
  bun: dish('ขนมปังสายลม', 3, 130, { flour: 2, egg: 1, meat: 1, herb: 1 }, { hearts: 2.5, sp: 40 }, { speed: 0.14, haste: 0.08 }, 420, 'เบาเหมือนขนนก ยิงไวเหมือนลม', 'archer'),
  congee: dish('ข้าวต้มแสงอรุณ', 3, 130, { flour: 2, egg: 2, fungus: 3, meat: 1 }, { hearts: 4, sp: 60 }, { heal: 0.25, def: 0.1 }, 420, 'อุ่นถึงหัวใจ พรแรงขึ้น', 'priest'),
  sashimi: dish('ซาชิมิเงาจันทร์', 3, 130, { claw: 3, chili: 1, flake: 1 }, { hearts: 2.5, sp: 40 }, { crit: 0.1, haste: 0.06 }, 420, 'บางเฉียบ คมเหมือนใบมีด', 'assassin'),
  bento: dish('ข้าวกล่องเถ้าแก่', 3, 130, { flour: 2, meat: 2, egg: 1, spice: 1 }, { hearts: 3.5 }, { might: 0.08, luck: 0.35 }, 420, 'กินแล้วรวย ของตกบ่อยขึ้น', 'merchant'),
  feast: dish('สำรับมหาฉลอง', 5, 420, { meat: 3, fungus: 2, chili: 2, flake: 2, egg: 2, spice: 2 }, { hearts: 9, sp: 200 }, { might: 0.12, def: 0.1, speed: 0.1, haste: 0.06, luck: 0.2 }, 600, 'ทุกอย่างที่อร่อยอยู่ในจานเดียว'),
};
export const DISH = Object.keys(DISHES), MENU = 5;
/** Bottles of SP: anybody can brew them at a stove or a camp fire without having learned anything. No shop sells them; what goes in falls from ordinary foes */
export const BREWS = { vial: { need: { grape: 3, flask: 1 }, gold: 30 }, elixir: { need: { azure: 2, flask: 1 }, gold: 120 }, draught: { need: { azure: 3, honey: 2, flask: 1 }, gold: 260 } }, BREW = Object.keys(BREWS);
/** how many bottles the bag and the purse are enough for */
export const brews = (t, id) => Math.min(Math.floor(t.gold / BREWS[id].gold), ...Object.entries(BREWS[id].need).map(([k, n]) => Math.floor((t.bag[k] || 0) / n)));
/** why it cannot be brewed, in words; '' = it can */
export const whyBrew = (t, id) => Object.entries(BREWS[id].need).some(([k, n]) => (t.bag[k] || 0) < n) ? 'ของยังไม่ครบ' : t.gold < BREWS[id].gold ? 'เหรียญไม่พอ' : '';
/** brews n bottles. true = done */
export function brew(t, id, n = 1) { if (!Object.hasOwn(BREWS, id) || !(n >= 1) || brews(t, id) < n || (t.bag[id] || 0) + n > 999) return false; for (const [k, m] of Object.entries(BREWS[id].need)) if (!(t.bag[k] -= m * n)) delete t.bag[k]; t.gold -= BREWS[id].gold * n; t.bag[id] = (t.bag[id] || 0) + n; mark(t, 'brew'); return true; }
const XP = [0, 0, 4, 12, 28, 55];   // how much has to be cooked for a level
/** 0 = has not learned to cook */
export const cookLv = t => { const n = (t.cook || 0) - 1; if (n < 0) return 0; let l = 1; while (l < MENU && n >= XP[l + 1]) l++; return l; };
/** how far to the next level: [now, of] or null at the top */
export const cookNext = t => { const l = cookLv(t); return !l || l >= MENU ? null : [t.cook - 1 - XP[l], XP[l + 1] - XP[l]]; };
export const learnCook = t => { if (!t.cook) t.cook = 1; };
/** how many of a dish the bag is enough for */
export const portions = (t, id) => Math.min(...Object.entries(DISHES[id].need).map(([k, n]) => Math.floor((t.bag[k] || 0) / n)));
/** why it cannot be cooked, in words; '' = it can */
export const whyCook = (t, id) => !t.cook ? 'ต้องเรียนทำอาหารก่อน' : cookLv(t) < DISHES[id].lv ? `ต้องทำอาหารระดับ ${DISHES[id].lv}` : portions(t, id) < 1 ? 'วัตถุดิบไม่พอ' : '';
/** chance of two plates out of one pot: practice does it, and so does taking it off the fire in time (care 0..1) */
export const twice = (t, care = 0) => Math.min(0.75, 0.04 * cookLv(t) + 0.4 * care);
/** cooks one pot; care = how well the fire was minded (0..1). Returns how many plates, 0 = not possible */
export function cook(t, id, care = 0, rnd = Math.random) { if (!DISHES[id] || whyCook(t, id)) return 0; for (const [k, n] of Object.entries(DISHES[id].need)) if (!(t.bag[k] -= n)) delete t.bag[k]; const n = rnd() < twice(t, care) ? 2 : 1; t.bag[id] = Math.min(999, (t.bag[id] || 0) + n); t.cook += DISHES[id].lv > 2 ? 2 : 1; mark(t, 'cook'); return n; }
/** sits down to eat: starts the buff and returns what it gives back at once, or null */
export function dine(t, id) { const d = DISHES[id]; if (!d || !t.bag[id]) return null; if (!(t.bag[id] -= 1)) delete t.bag[id]; mark(t, 'eat'); t.meal = [id, d.secs]; return d.eat; }
/** share of a dish that works for this traveller */
export const fits = (t, id) => { const c = DISHES[id].cls; return !c || c === t.job ? 1 : 0.5; };
/** what the meal gives right now, in the terms of stats() */
export const mealGives = t => { const o = {}, m = t.meal; if (m && DISHES[m[0]] && m[1] > 0) { const k = fits(t, m[0]); for (const [n, v] of Object.entries(DISHES[m[0]].buff)) o[n] = v * k; } return o; };
/** time goes by; true = the meal has just worn off */
export const digest = (t, dt) => { if (!t.meal) return false; t.meal[1] -= dt; if (t.meal[1] > 0) return false; t.meal = null; return true; };
const pc = v => `${Math.round(v * 100)}%`, SAY = { might: v => `ดาเมจ +${pc(v)}`, def: v => `รับดาเมจ -${pc(v)}`, speed: v => `เดินเร็วขึ้น ${pc(v)}`, haste: v => `ตีเร็วขึ้น ${pc(v)}`, crit: v => `คริติคอล +${pc(v)}`, sp: v => `SP สูงสุด +${Math.round(v)}`, regen: v => `SP ฟื้นเร็วขึ้น ${pc(v)}`, heal: v => `ฟื้น HP แรงขึ้น ${pc(v)}`, luck: v => `ของตกบ่อยขึ้น ${pc(v)}` };
/** [what it gives back, what it does for a while] in words */
export function dishWords(t, id) { const d = DISHES[id], k = fits(t, id), m = Math.round(d.secs / 60); return [[d.eat.hearts && `ฟื้น HP ${pc(d.eat.hearts / 5)}`, d.eat.sp && `ฟื้น SP ${d.eat.sp}`].filter(Boolean).join(' '), Object.entries(d.buff).map(([n, v]) => SAY[n](v * k)).join(' ') + ` นาน ${m} นาที`]; }
