/**
 * ร้านค้า: the product catalogue, shared by the client (what the shop shows) and the server (what an order grants).
 * Pure data and pure functions, like the other core files: no clock, no randomness, no DOM.
 *
 * NO PRICE HERE IS FINAL. Every `price` is a placeholder (`PRICES_FINAL` is false) until the owner decides; the
 * shop shows it as a draft and the server records the price of the moment on each order, so changing a number
 * here never rewrites an old order.
 *
 * Hard rules for what a product may contain (checked by `contentsOk`, by tests, and again by the server when it
 * grants):
 *  - only the resources in SHOP_RES. Never `shards` (หินวิญญาณ: the owner said they are not for sale), never
 *    `crystals`, never `legacy`, arena coins, bosses' cores or fate stones.
 *  - no knights, no finished gear, nothing that touches the summon odds or the pity counters.
 *  - no items at all. Only fungible resources, and gold, which the market never trades.
 *  - the ONE exception to "no stones": the stone_pack carries one ordinary rarity stone (Epic .. Divine, game/rarityStones.ts)
 *    of each tier, granted account-bound (game/bound.ts), once per arena season. Never shards, crystals, knights, gear,
 *    family stones or the Battle Pass's family-pick stones in a purchasable bundle.
 *  - the Battle Pass premium (`battle_pass`, kind 'season') carries NO bundle: it only unlocks the premium row of the
 *    pass table (game/pass.ts), whose own content rules are checked by game/tests/pass.test.ts.
 *  - the ONE other exception: knight-camp slots (`campSlots`, game/profile.ts addCampSlots): +5 permanent slots, only in
 *    `camp_slots` (kind 'slots') and `starter_pack`. A slot is not an item or a resource: nothing about it can be listed,
 *    mailed or traded, and it never touches the summon odds or the pity counters.
 */
import { ARENA, arenaDay } from './arena';

/** the only resource keys a product may grant */
export const SHOP_RES = ['gold', 'expCrystals', 'ore', 'oreRare', 'smithCharm', 'recallSeals'] as const;
export type ShopRes = (typeof SHOP_RES)[number];
export type Bundle = Partial<Record<ShopRes, number>>;

export type ProductId = 'monthly_pass' | 'starter_pack' | 'battle_pass' | 'stone_pack' | 'camp_slots' | 'camp_collector';

/**
 * ช่องค่ายซื้อเพิ่ม (the camp's paid capacity, on top of the free barracks levels 12 -> 40 in game/profile.ts BARRACKS).
 * `campExtra` (permanent slots, a multiple of `step`, at most `extraMax`) comes only from a granted shop order, the starter
 * pack and the Battle Pass premium row. `passTemp` extra slots are lent while the monthly pass runs. The camp never holds more
 * than `hardMax` knights through any of this (free 40 + bought 60 = 100; the pass's lent slots stop at the ceiling too).
 */
export const CAMP = {
  step: 5, extraMax: 60, hardMax: 100, passTemp: 10,
  /** ค่ายนักสะสม (camp_collector): the camp's capacity once the pack is owned, one slot for each of the 180 classes. It is also the ceiling then. */
  fullCap: 180, collectorPrice: 399, collectorFloor: 199,
  /** the free barracks cap a `campFull` profile remembers lies between these (BARRACKS level 1 and 5) */
  freeMin: 12, freeMax: 40,
  /** TEMPORARY price ladder in baht by how many camp_slots purchases the account already made (a refund does not give a rung back) */
  ladder: [19, 19, 29, 29, 39, 39, 49, 49, 59, 59, 69, 69] as readonly number[],
} as const;
/** the price of the next camp_slots purchase when `bought` have been made, or undefined when the ladder is used up */
export const campSlotPrice = (bought: number): number | undefined => (Number.isInteger(bought) && bought >= 0 ? CAMP.ladder[bought] : undefined);
/** purchases the ladder allows at most (= the permanent ceiling / one step) */
export const CAMP_MAX_PURCHASES = CAMP.extraMax / CAMP.step;

/** the rarity stones a product may carry: Epic .. Divine (= game/rarityStones.ts RSTONE_RARITIES; a test keeps them equal) */
export const SHOP_RSTONES = [3, 4, 5, 6] as const;
export interface Product {
  id: ProductId;
  /** Thai name and description shown in the shop */
  th: string;
  desc: string;
  /** a pass gives a daily claim for `days` days; a pack is a single grant; a season product unlocks a row of the Battle Pass for one arena season */
  kind: 'pass' | 'pack' | 'season' | 'slots';
  /** price in whole baht: a PLACEHOLDER */
  price: number;
  currency: 'THB';
  /** granted once when the order is paid */
  grant: Bundle;
  /** pass only: the daily claim, the days one purchase adds, and the most days that may be stacked */
  daily?: Bundle;
  days?: number;
  maxDays?: number;
  /** 'once': one per account for ever; 'stack': may be bought again while active (the cap above applies);
   *  'season': one per account per 28-day arena season (a refund does not free it);
   *  'cap': repeatable until the account's campExtra reaches CAMP.extraMax (camp_slots) */
  limit: 'once' | 'stack' | 'season' | 'cap';
  /** rarity -> count of ordinary rarity stones granted (account-bound); only the stone_pack */
  rarityStones?: Partial<Record<number, number>>;
  /** permanent knight-camp slots granted with the order (always CAMP.step): only camp_slots and starter_pack */
  campSlots?: number;
  /** camp_collector only: the camp's permanent capacity becomes CAMP.fullCap (game/camp.ts grantCampFull) */
  campFull?: boolean;
}

/**
 * The price of camp_collector for an account that already paid `spent` baht for camp_slots orders that were granted and not
 * refunded: the pack's price less that spend, never under the floor.
 */
export const collectorPrice = (spent: number): number => Math.max(CAMP.collectorFloor, CAMP.collectorPrice - Math.max(0, Math.floor(spent) || 0));

export const PRICES_FINAL = false;
/** the Battle Pass premium is refused when fewer than this many game days of the season remain (counting today) */
export const PASS_BUY_MIN_DAYS = 3;
export const SHOP_CURRENCY = 'THB';

export const PRODUCTS: readonly Product[] = [
  {
    id: 'monthly_pass', kind: 'pass', th: 'บัตรรายเดือน',
    desc: 'ใช้ได้ 30 วัน รับของประจำวันได้วันละครั้ง (รีเซ็ตเวลา 06:00 เหมือนภารกิจรายวัน) และได้ของก้อนเล็กทันทีที่ซื้อ ซื้อซ้ำตอนบัตรยังไม่หมดจะต่ออายุอีก 30 วัน (สะสมได้สูงสุด 90 วัน) • ระหว่างที่บัตรใช้งานอยู่ ค่ายอัศวินรับได้เพิ่มชั่วคราว +10 ช่อง (บัตรหมดอายุไม่มีใครถูกปลด แค่รับเพิ่มไม่ได้จนกว่าจะต่ำกว่าช่องที่มี)',
    price: 99, currency: 'THB',
    grant: { gold: 3000, ore: 30, expCrystals: 3 },
    daily: { gold: 1000, ore: 10, expCrystals: 1 },
    days: 30, maxDays: 90, limit: 'stack',
  },
  {
    id: 'starter_pack', kind: 'pack', th: 'แพ็กเริ่มต้น',
    desc: 'ซื้อได้ครั้งเดียวต่อบัญชี ได้ Gold วัสดุตีบวก ของใช้สิ้นเปลือง และช่องค่ายอัศวินถาวร +5 ทันที (ไม่มีอัศวิน ไม่มีอุปกรณ์สำเร็จรูป ไม่เกี่ยวกับโอกาสอัญเชิญ)',
    price: 35, currency: 'THB',
    grant: { gold: 5000, ore: 60, oreRare: 5, expCrystals: 10, smithCharm: 1, recallSeals: 3 },
    campSlots: CAMP.step,
    limit: 'once',
  },
  {
    id: 'battle_pass', kind: 'season', th: 'บัตรศึก พรีเมียม',
    desc: `ปลดแถวพรีเมียมของบัตรศึกฤดูกาลนี้ (28 ด่าน 28 วัน เท่ากับฤดูกาลอารีน่า) ได้ทั้งของเล็ก ๆ ต่อด่าน หินวิญญาณเพิ่ม และหินเลือกตระกูล: ด่าน 21 ระดับเทพนิยาย ด่าน 28 ระดับเทพ — เลือกตระกูลเองได้ และด่าน 10 ได้ช่องค่ายอัศวินถาวร +5 (ทุกฤดูกาลที่ซื้อ) ซื้อได้ 1 ครั้งต่อฤดูกาล และซื้อไม่ได้เมื่อเหลือไม่ถึง ${PASS_BUY_MIN_DAYS} วัน (นับวันนี้) • ซื้อช้าก็รับย้อนหลังได้ทุกด่านที่ถึงแล้ว (กดรับเอง) • ไม่เกี่ยวกับโอกาสอัญเชิญและรอบการันตี`,
    price: 179, currency: 'THB', grant: {}, limit: 'season',
  },
  {
    id: 'stone_pack', kind: 'pack', th: 'แพ็กหินระดับ',
    desc: 'หินระดับ 4 ก้อน: มหากาพย์ ตำนาน เทพนิยาย และเทพ อย่างละ 1 ก้อน (หินใช้อัญเชิญ 1 ครั้ง ได้ระดับนั้นแน่นอน ไม่นับและไม่รีเซ็ตรอบการันตี) • ซื้อได้ 1 ครั้งต่อฤดูกาล (28 วัน) ต่อบัญชี • เป็นของผูกบัญชี ลงขายในตลาดไม่ได้',
    price: 299, currency: 'THB', grant: {}, rarityStones: { 3: 1, 4: 1, 5: 1, 6: 1 }, limit: 'season',
  },
  {
    id: 'camp_slots', kind: 'slots', th: 'ช่องค่ายอัศวิน +5',
    desc: `เพิ่มช่องค่ายอัศวินถาวร +${CAMP.step} ช่อง (ไม่มีวันหมดอายุ) ซื้อซ้ำได้จนช่องที่ซื้อ/ได้รับรวมครบ ${CAMP.extraMax} ช่อง (ค่ายรับได้สูงสุด ${CAMP.hardMax} คน) • ราคาขึ้นตามจำนวนครั้งที่ซื้อ • เป็นของผูกบัญชี ซื้อขายในตลาดไม่ได้ • ไม่เกี่ยวกับโอกาสอัญเชิญและรอบการันตี • คืนเงินแล้วช่องที่ได้ไปแล้วไม่ถูกเอาคืน`,
    price: CAMP.ladder[0], currency: 'THB', grant: {}, campSlots: CAMP.step, limit: 'cap',
  },
  {
    id: 'camp_collector', kind: 'pack', th: 'ค่ายนักสะสม',
    desc: `ขยายค่ายอัศวินเป็น ${CAMP.fullCap} ช่องถาวร (หนึ่งช่องต่อหนึ่งคลาส) ซื้อได้ครั้งเดียวต่อบัญชี ไม่ต้องซื้อช่อง +5 มาก่อน • ถ้าเคยซื้อช่องค่าย +5 จะได้ส่วนลดเท่ากับเงินที่จ่ายไปแล้ว (ราคาต่ำสุด ฿${CAMP.collectorFloor}) • ซื้อแล้วค่ายมีแค่ ${CAMP.fullCap} ช่อง ช่องค่าย +5 รางวัลบัตรศึก/แพ็กเริ่มต้น และช่องยืมของบัตรรายเดือนไม่เพิ่มอีก • เป็นของผูกบัญชี ซื้อขายไม่ได้ • ไม่เกี่ยวกับโอกาสอัญเชิญและรอบการันตี • คืนเงินแล้วช่องที่ได้ไปแล้วไม่ถูกเอาคืน`,
    price: CAMP.collectorPrice, currency: 'THB', grant: {}, campFull: true, limit: 'once',
  },
];

export const productOf = (id: string): Product | undefined => PRODUCTS.find(p => p.id === id);

/** a bundle that only uses allowed keys and whole positive amounts */
export function bundleOk(b: Bundle | undefined): boolean {
  if (!b) return true;
  return Object.entries(b).every(([k, n]) => (SHOP_RES as readonly string[]).includes(k) && Number.isInteger(n) && (n as number) > 0 && (n as number) <= 1_000_000);
}
/** a product that obeys the rules at the top of this file */
export const contentsOk = (p: Product): boolean =>
  bundleOk(p.grant) && bundleOk(p.daily) && Number.isInteger(p.price) && p.price > 0 && rstonesOk(p) && campSlotsOk(p) && campFullOk(p)
  && (p.kind === 'slots' ? p.id === 'camp_slots' && p.limit === 'cap' && Object.keys(p.grant).length === 0 && !p.rarityStones && !p.daily && !p.days : p.limit !== 'cap')
  && (p.kind === 'pass' ? !!p.daily && !!p.days && !!p.maxDays && p.maxDays >= p.days : !p.daily && !p.days)
  && (p.kind === 'season' ? Object.keys(p.grant).length === 0 && !p.rarityStones && p.limit === 'season' : true)
  && (p.limit === 'season' ? p.kind !== 'pass' : true);

/** camp_full only in camp_collector, which carries nothing else (no resources, stones, slots) and is once per account */
export function campFullOk(p: Pick<Product, 'id' | 'campFull' | 'grant' | 'rarityStones' | 'campSlots' | 'limit' | 'kind' | 'daily'>): boolean {
  if (p.id === 'camp_collector') return p.campFull === true && p.limit === 'once' && p.kind === 'pack' && Object.keys(p.grant).length === 0 && !p.rarityStones && p.campSlots === undefined && !p.daily;
  return p.campFull === undefined;
}

/** camp slots in a product: only camp_slots and starter_pack, exactly one step (and camp_slots must carry them) */
export function campSlotsOk(p: Pick<Product, 'id' | 'campSlots'>): boolean {
  if (p.id === 'camp_slots') return p.campSlots === CAMP.step;
  if (p.campSlots === undefined) return true;
  return p.id === 'starter_pack' && p.campSlots === CAMP.step;
}

/** rarity stones in a product: only the stone_pack, one of each tier Epic .. Divine at most, whole counts */
export function rstonesOk(p: Pick<Product, 'id' | 'rarityStones'>): boolean {
  if (!p.rarityStones) return true;
  if (p.id !== 'stone_pack') return false;
  return Object.entries(p.rarityStones).every(([r, n]) => (SHOP_RSTONES as readonly number[]).includes(Number(r)) && n === 1);
}

/** a short Thai line for a bundle: "Gold 1,000 • แร่ 10" */
export const RES_TH: Record<ShopRes, string> = { gold: 'Gold', expCrystals: 'EXP Crystal', ore: 'แร่เหล็กกล้า', oreRare: 'แร่โอริเดียน', smithCharm: 'ยันต์ช่างตีเหล็ก', recallSeals: 'Recall Seal' };
export const bundleLine = (b: Bundle): string =>
  SHOP_RES.filter(k => b[k]).map(k => `${RES_TH[k]} ${(b[k] as number).toLocaleString('en-US')}`).join(' • ');
/** the 28-day arena season of a game day, numbered like core/arena.ts seasonOf (1 = the season that began on the epoch): the unit of the season-limited products and the pass */
export const shopSeasonOfDay = (day: number): number => Math.floor((day - ARENA.season.epochDay) / ARENA.season.days) + 1;

// ------------------------------------------------------------------ the monthly pass
export const DAY_MS = 86_400_000;
/** the game's day (06:00 Thai): the same boundary the quests, the arena and the sweep use */
export const shopDay = arenaDay;

/** what the server stores for a pass: when it started, when it ends, and the last game day claimed */
export interface PassState { startAt: number; endAt: number; lastClaimDay: number }

/** the pass's days still ahead at `now` (rounded up: part of a day counts) */
export const passDaysLeft = (s: PassState | undefined | null, now: number): number => (s && s.endAt > now ? Math.ceil((s.endAt - now) / DAY_MS) : 0);
export const passActive = (s: PassState | undefined | null, now: number): boolean => !!s && s.endAt > now;
/** can today's reward be claimed (the pass is running and no claim yet on this game day) */
export const passClaimable = (s: PassState | undefined | null, now: number): boolean => passActive(s, now) && s!.lastClaimDay < shopDay(now);

/**
 * The end of a pass after buying `p` at `now`: from `now` if there is none running, else from the current end.
 * Always the full `days`: a purchase that would pass the cap is refused (passCanStack), never cut short.
 */
export function passExtend(s: PassState | undefined | null, p: Product, now: number): number {
  const from = s && s.endAt > now ? s.endAt : now;
  return from + (p.days ?? 0) * DAY_MS;
}
/** may one more purchase be added: the full extra days must fit inside `maxDays` from now (so at most 60 days left to buy again) */
export const passCanStack = (s: PassState | undefined | null, p: Product, now: number): boolean => passExtend(s, p, now) <= now + (p.maxDays ?? 0) * DAY_MS;
