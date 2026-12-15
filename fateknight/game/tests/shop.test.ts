import { describe, expect, it } from 'vitest';
import { PASS_BUY_MIN_DAYS, PRICES_FINAL, PRODUCTS, SHOP_RES, SHOP_RSTONES, rstonesOk, shopSeasonOfDay, bundleLine, bundleOk, contentsOk, passActive, passCanStack, passClaimable, passDaysLeft, passExtend, productOf, shopDay, DAY_MS } from '../src/core/shop';
import { arenaDay, ARENA } from '../src/core/arena';
import { RSTONE_RARITIES } from '../src/game/rarityStones';

describe('shop catalogue (core/shop.ts)', () => {
  it('has the six products, with the owner-approved prices still marked as not final', () => {
    expect(PRODUCTS.map(p => p.id)).toEqual(['monthly_pass', 'starter_pack', 'battle_pass', 'stone_pack', 'camp_slots', 'camp_collector']);
    expect(Object.fromEntries(PRODUCTS.map(p => [p.id, p.price]))).toEqual({ monthly_pass: 99, starter_pack: 35, battle_pass: 179, stone_pack: 299, camp_slots: 19, camp_collector: 399 });
    expect(PRICES_FINAL).toBe(false);
    for (const p of PRODUCTS) { expect(contentsOk(p), p.id).toBe(true); expect(p.currency).toBe('THB'); }
  });
  it('rarity stones: only the stone_pack, one of each of the four tiers, never anything else (the content rule)', () => {
    expect([...SHOP_RSTONES]).toEqual([...RSTONE_RARITIES]); // the catalogue's list and the stones' own list cannot drift
    const pack = productOf('stone_pack')!;
    expect(pack).toMatchObject({ kind: 'pack', limit: 'season', price: 299, rarityStones: { 3: 1, 4: 1, 5: 1, 6: 1 }, grant: {} });
    expect(contentsOk(pack)).toBe(true);
    expect(PRODUCTS.filter(p => p.rarityStones).map(p => p.id)).toEqual(['stone_pack']);
    // any other product carrying a stone, a tier outside Epic..Divine (no Primordial 7), two of a tier: refused
    expect(contentsOk({ ...productOf('starter_pack')!, rarityStones: { 3: 1 } })).toBe(false);
    expect(contentsOk({ ...pack, rarityStones: { 7: 1 } })).toBe(false);
    expect(contentsOk({ ...pack, rarityStones: { 3: 2 } })).toBe(false);
    expect(contentsOk({ ...pack, rarityStones: { 2: 1 } })).toBe(false);
    expect(rstonesOk({ id: 'battle_pass', rarityStones: { 5: 1 } })).toBe(false);
    // no product (and no field of one) names family stones, family-pick stones, shards, crystals, knights, gear
    for (const p of PRODUCTS) {
      expect(Object.keys(p).filter(k => /pick|^stones$|knights?|^items?$|pity|summon/i.test(k))).toEqual([]);
      for (const k of [...Object.keys(p.grant), ...Object.keys(p.daily ?? {})]) expect(['shards', 'crystals', 'pickStones', 'stones']).not.toContain(k);
    }
    expect(contentsOk({ ...pack, grant: { shards: 5 } as never })).toBe(false);
  });
  it('the Battle Pass premium carries no bundle: it only unlocks the premium row of one season', () => {
    const bp = productOf('battle_pass')!;
    expect(bp).toMatchObject({ kind: 'season', limit: 'season', price: 179, grant: {} });
    expect(contentsOk(bp)).toBe(true);
    expect(contentsOk({ ...bp, grant: { gold: 1 } })).toBe(false);
    expect(contentsOk({ ...bp, rarityStones: { 3: 1 } as never })).toBe(false);
    expect(PASS_BUY_MIN_DAYS).toBe(3);
  });
  it('the season of a day is the arena season (1 = the one that began on the epoch)', () => {
    const e = ARENA.season.epochDay, n = ARENA.season.days;
    expect(shopSeasonOfDay(e)).toBe(1);
    expect(shopSeasonOfDay(e + n - 1)).toBe(1);
    expect(shopSeasonOfDay(e + n)).toBe(2);
  });
  it('never contains shards, crystals, knights, items or anything about summoning', () => {
    for (const k of ['shards', 'crystals', 'legacy', 'arenaCoin', 'arenaTicket', 'fateStones', 'bossCore', 'oreStar']) expect(SHOP_RES as readonly string[]).not.toContain(k);
    for (const p of PRODUCTS) {
      for (const b of [p.grant, p.daily ?? {}]) expect(Object.keys(b).every(k => (SHOP_RES as readonly string[]).includes(k))).toBe(true);
      expect(Object.keys(p).some(k => /items?|knights?|summon|pity/i.test(k))).toBe(false);
      expect(p.limit === 'season' || p.kind !== 'season').toBe(true);
    }
    expect(bundleOk({ shards: 1 } as never)).toBe(false);
    expect(bundleOk({ crystals: 1 } as never)).toBe(false);
  });
  it('the pass: 30 days, daily claim, 90-day stack cap; the pack is once only', () => {
    const pass = productOf('monthly_pass')!, pack = productOf('starter_pack')!;
    expect(pass).toMatchObject({ kind: 'pass', days: 30, maxDays: 90, limit: 'stack' });
    expect(pack).toMatchObject({ kind: 'pack', limit: 'once' });
    expect(bundleLine(pack.grant)).toMatch(/Gold/);
    const t = Date.UTC(2026, 5, 1, 12);
    const s = { startAt: t, endAt: t + 30 * DAY_MS, lastClaimDay: 0 };
    expect(passActive(s, t)).toBe(true);
    expect(passDaysLeft(s, t)).toBe(30);
    expect(passDaysLeft(s, t + 30 * DAY_MS)).toBe(0);
    expect(passExtend(s, pass, t)).toBe(t + 60 * DAY_MS);
    expect(passCanStack({ ...s, endAt: t + 60 * DAY_MS }, pass, t)).toBe(true);
    expect(passCanStack({ ...s, endAt: t + 61 * DAY_MS }, pass, t)).toBe(false);
  });
  it('the daily claim resets at the game day boundary (06:00 Thai), the same one the arena uses', () => {
    const pass = productOf('monthly_pass')!;
    const six = Date.UTC(2026, 5, 10, 23, 0); // 06:00 Thai on the 11th
    expect(shopDay(six)).toBe(arenaDay(six));
    expect(shopDay(six)).toBe(shopDay(six - 1) + 1);
    const s = { startAt: six - DAY_MS, endAt: six + 20 * DAY_MS, lastClaimDay: shopDay(six - 1) };
    expect(passClaimable(s, six - 1)).toBe(false); // claimed today already (05:59)
    expect(passClaimable(s, six)).toBe(true); // 06:00: a new day
    expect(passClaimable({ ...s, lastClaimDay: shopDay(six) }, six)).toBe(false);
    expect(passClaimable({ ...s, endAt: six - 5 }, six)).toBe(false); // ended
    expect(pass.daily).toBeTruthy();
  });
});
