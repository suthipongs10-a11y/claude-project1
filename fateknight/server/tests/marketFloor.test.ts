/**
 * The market's price floor (game core/marketFloor.ts): nothing changes hands below it, whichever side posts.
 * Without it a second account could pass everything it farms to a main account for 1 Gold a piece.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { makeServer } from './helpers.js';
import { priceFloor } from '../src/market.js';
import { ITEMS, MF, RNG, ST } from '../src/shared.js';
import type { Profile } from '../src/shared.js';

let close: (() => Promise<unknown>) | undefined;
afterEach(async () => { await close?.(); close = undefined; priceFloor.on = false; });
const setup = async () => {
  const s = await makeServer({}, { global: 100_000, cmdPerMin: 100_000 });
  priceFloor.on = true;
  close = () => s.app.close();
  const player = s.player;
  s.player = async o => { const pl = await player(o); s.db.prepare('INSERT OR IGNORE INTO econ_gate (account_id, passed_at) VALUES (?, 0)').run(pl.accountId); return pl; };
  return s;
};
const FAM = ST.stoneFamilies()[0].id;
const good = ITEMS.rollItem(new RNG.Rng(RNG.seedState('floor-hi')), 'fhi', 6, 'normal', 'armor', 4);
const rich = (p: Profile) => {
  p.res.gold = 5_000_000; p.res.ore = 100; p.res.oreStar = 5; p.stones = { [FAM]: 4 }; p.rarityStones = { 4: 2, 6: 1 };
  p.items.push(structuredClone(good));
};

describe('market price floor', () => {
  it('a listing below the floor is refused and nothing leaves the profile; at the floor it goes', async () => {
    const s = await setup();
    const a = await s.player({ profile: rich });
    const cases: [Record<string, unknown>, number][] = [
      [{ kind: 'res', key: 'ore', qty: 10 }, MF.RES_FLOOR.ore],
      [{ kind: 'res', key: 'oreStar', qty: 1 }, MF.RES_FLOOR.oreStar],
      [{ kind: 'stone', key: FAM, qty: 1 }, MF.FAMILY_STONE_FLOOR],
      [{ kind: 'rstone', key: '4', qty: 1 }, MF.RARITY_STONE_FLOOR[4]],
      [{ kind: 'rstone', key: '6', qty: 1 }, MF.RARITY_STONE_FLOOR[6]],
      [{ kind: 'item', itemId: good.id, qty: 1 }, ITEMS.itemValue(good)],
    ];
    for (const [args, floor] of cases) {
      expect(floor).toBeGreaterThan(1);
      const before = JSON.stringify(a.server());
      for (const price of [1, floor - 1]) {
        const no = await a.cmd('marketSell', { ...args, price });
        expect(no.body.ok).toBe(false);
        expect(no.body.msg).toContain('ราคาขั้นต่ำ');
      }
      expect(JSON.stringify(a.server())).toBe(before);
      expect((await a.cmd('marketSell', { ...args, price: floor })).body.ok).toBe(true);
    }
  });

  it('a buy order below the floor is refused; a gear order cannot take a better piece for less than that piece\'s floor', async () => {
    const s = await setup();
    const a = await s.player({ profile: rich }), b = await s.player({ profile: rich });
    expect((await b.cmd('marketOrder', { kind: 'res', key: 'ore', qty: 5, price: MF.RES_FLOOR.ore - 1 })).body.ok).toBe(false);
    expect((await b.cmd('marketOrder', { kind: 'rstone', key: '6', qty: 1, price: 1 })).body.ok).toBe(false);
    expect((await b.cmd('marketOrder', { kind: 'res', key: 'ore', qty: 5, price: MF.RES_FLOOR.ore })).body.ok).toBe(true);
    // the cheapest piece of this base (quality 0, tier 1) has a low floor; the seller's piece is worth far more
    const base = ITEMS.baseOf(good)!.id;
    const low = MF.minPrice('item', base, { quality: 0, tier: 1, plus: 0 });
    expect(ITEMS.itemValue(good)).toBeGreaterThan(low);
    const oid = (await b.cmd('marketOrder', { kind: 'item', key: base, qty: 1, price: low })).body.ret.order as number;
    const fill = await a.cmd('marketFill', { id: oid, qty: 1, itemId: good.id });
    expect(fill.body.ok).toBe(false);
    expect(fill.body.msg).toContain('ราคาขั้นต่ำ');
    expect(a.server().items.some(i => i.id === good.id)).toBe(true);
  });
});
