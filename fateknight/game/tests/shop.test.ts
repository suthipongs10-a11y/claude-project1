import { describe, expect, it } from 'vitest';
import { PRICES_FINAL, PRODUCTS, SHOP_RES, bundleLine, bundleOk, contentsOk, passActive, passCanStack, passClaimable, passDaysLeft, passExtend, productOf, shopDay, DAY_MS } from '../src/core/shop';
import { arenaDay } from '../src/core/arena';

describe('shop catalogue (core/shop.ts)', () => {
  it('has the two first products, with placeholder prices marked as not final', () => {
    expect(PRODUCTS.map(p => p.id)).toEqual(['monthly_pass', 'starter_pack']);
    expect(PRICES_FINAL).toBe(false);
    for (const p of PRODUCTS) { expect(contentsOk(p), p.id).toBe(true); expect(p.currency).toBe('THB'); }
  });
  it('never contains shards, crystals, knights, items or anything about summoning', () => {
    for (const k of ['shards', 'crystals', 'legacy', 'arenaCoin', 'arenaTicket', 'fateStones', 'bossCore', 'oreStar']) expect(SHOP_RES as readonly string[]).not.toContain(k);
    for (const p of PRODUCTS) {
      for (const b of [p.grant, p.daily ?? {}]) expect(Object.keys(b).every(k => (SHOP_RES as readonly string[]).includes(k))).toBe(true);
      expect(Object.keys(p).some(k => /items?|knights?|summon|pity/i.test(k))).toBe(false);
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
