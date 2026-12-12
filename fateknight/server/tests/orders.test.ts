import { afterEach, describe, expect, it } from 'vitest';
import { edit, makeServer } from './helpers.js';
import { MARKET } from '../src/market.js';
import { ORDER_MAX_ITEMS, ordersHousekeeping } from '../src/orders.js';
import { GUARD } from '../src/guard.js';
import { ITEMS, RNG, ST } from '../src/shared.js';
import type { Profile } from '../src/shared.js';

let close: (() => Promise<unknown>) | undefined;
afterEach(async () => { await close?.(); close = undefined; });
/** players here have passed the trade gate (tests/guard.test.ts covers the gate itself) */
const setup = async () => {
  const s = await makeServer({}, { global: 100_000, cmdPerMin: 100_000 });
  close = () => s.app.close();
  const player = s.player;
  s.player = async o => { const pl = await player(o); s.db.prepare('INSERT OR IGNORE INTO econ_gate (account_id, passed_at) VALUES (?, 0)').run(pl.accountId); return pl; };
  return s;
};
type S = Awaited<ReturnType<typeof setup>>;
const FAM = ST.stoneFamilies()[0].id;
const rich = (p: Profile) => {
  p.res.gold = 10_000; p.res.ore = 100; p.res.shards = 500; p.stones = { [FAM]: 4 };
  for (let i = 0; i < 3; i++) p.items.push(ITEMS.rollItem(new RNG.Rng(RNG.seedState(`od${i}`)), `odi${i}`, 4, 'normal', 'armor', 2));
};
const mail = async (s: S, h: Record<string, string>) => (await s.app.inject({ url: '/api/v1/mail', headers: h })).json().mail as { id: number; kind: string; title: string; assets: { res: Record<string, number>; items: { id: string }[] } | null }[];
const orders = async (s: S, h: Record<string, string>, q = '') => (await s.app.inject({ url: `/api/v1/market/orders${q}`, headers: h })).json();
const sink = (s: S) => JSON.parse(((s.db.prepare("SELECT assets FROM sinks WHERE name = 'market_fee'").get() as { assets: string } | undefined)?.assets) ?? '{"res":{}}').res.gold ?? 0;

describe('buy orders', () => {
  it('a stack: gold held at posting, partial fills pay the filler minus 5%, goods to the buyer\'s mail, closes when full', async () => {
    const s = await setup();
    const a = await s.player({ profile: rich }), b = await s.player({ profile: rich });
    const r = await b.cmd('marketOrder', { kind: 'res', key: 'ore', qty: 10, price: 20 });
    expect(r.body.ok).toBe(true);
    const oid = r.body.ret.order as number;
    expect(b.server().res.gold).toBe(10_000 - 200);
    const bd = await orders(s, a.h, '?cat=res');
    expect(bd.rows).toHaveLength(1);
    expect(bd.rows[0]).toMatchObject({ id: oid, mine: false, qty: 10, price: 20, have: 100 });
    expect(JSON.stringify(bd)).not.toContain(b.accountId);
    expect((await b.cmd('marketFill', { id: oid, qty: 1 })).body.ok).toBe(false); // own order
    const f1 = await a.cmd('marketFill', { id: oid, qty: 4 });
    expect(f1.body.ok).toBe(true);
    expect(a.server().res.ore).toBe(96);
    expect(a.server().res.gold).toBe(10_000 + 80 - 4);
    expect(sink(s)).toBe(4);
    expect((await a.cmd('marketFill', { id: oid, qty: 7 })).body.ok).toBe(false); // only 6 wanted
    expect((await a.cmd('marketFill', { id: oid, qty: 6 })).body.ok).toBe(true);
    expect(a.server().res.gold).toBe(10_000 + 76 + 120 - 6);
    expect((await a.cmd('marketFill', { id: oid, qty: 1 })).body.ok).toBe(false);
    expect(s.db.prepare('SELECT status FROM market_orders WHERE id = ?').pluck().get(oid)).toBe('filled');
    expect(s.db.prepare("SELECT status FROM holds WHERE ref = ?").pluck().get(`market:order:${oid}`)).toBe('transferred');
    const bm = await mail(s, b.h);
    expect(bm.map(m => m.assets?.res.ore)).toEqual([6, 4]);
    expect((await b.cmd('mailClaimAll', {})).body.ok).toBe(true);
    expect(b.server().res.ore).toBe(110);
    expect(b.server().res.gold).toBe(10_000 - 200);
  });

  it('gear: base + lowest quality + lowest tier; equipped and non-matching items are refused', async () => {
    const s = await setup();
    const a = await s.player({ profile: rich }), b = await s.player({ profile: rich });
    const it = a.server().items.find(i => i.id === 'odi0')!;
    const base = ITEMS.baseOf(it)!.id;
    const strict = (await b.cmd('marketOrder', { kind: 'item', key: base, qty: 1, price: 300, minQuality: it.quality + 1 })).body.ret.order;
    const ok = (await b.cmd('marketOrder', { kind: 'item', key: base, qty: 2, price: 300, minQuality: it.quality, minTier: it.tier })).body.ret.order;
    const tooStrict = await a.cmd('marketFill', { id: strict, qty: 1, itemId: it.id });
    expect(tooStrict.body.ok).toBe(false);
    expect(tooStrict.body.msg).toContain('ไม่ตรง');
    const k = a.server().roster[0];
    if (ITEMS.canEquip(k.classId, it)) {
      edit(s.db, a.accountId, q => { q.roster[0].gear[it.slot] = it.id; });
      await a.state();
      expect((await orders(s, a.h)).rows.find((o: { id: number }) => o.id === ok).have).toBe(a.server().items.filter(i => ITEMS.baseOf(i)?.id === base && i.id !== it.id && i.quality >= it.quality && i.tier >= it.tier).length);
      const worn = await a.cmd('marketFill', { id: ok, qty: 1, itemId: it.id });
      expect(worn.body.ok).toBe(false);
      expect(worn.body.msg).toContain('ถอดอุปกรณ์');
      edit(s.db, a.accountId, q => { delete q.roster[0].gear[it.slot]; });
      await a.state();
    }
    const f = await a.cmd('marketFill', { id: ok, qty: 1, itemId: it.id });
    expect(f.body.ok).toBe(true);
    expect(a.server().items.find(i => i.id === it.id)).toBeUndefined();
    const bm = await mail(s, b.h);
    expect(bm[0].assets!.items[0].id).toBe(it.id);
    expect(s.db.prepare('SELECT qty FROM market_orders WHERE id = ?').pluck().get(ok)).toBe(1);
  });

  it('refusals: summon currency, gold, unknown base, too many pieces, not enough gold, a 21st order', async () => {
    const s = await setup();
    const b = await s.player({ profile: rich });
    const o = (args: Record<string, unknown>) => b.cmd('marketOrder', args);
    expect((await o({ kind: 'res', key: 'shards', qty: 1, price: 5 })).body.ok).toBe(false);
    expect((await o({ kind: 'res', key: 'crystals', qty: 1, price: 5 })).body.ok).toBe(false);
    expect((await o({ kind: 'res', key: 'gold', qty: 1, price: 5 })).body.ok).toBe(false);
    expect((await o({ kind: 'item', key: 'nope', qty: 1, price: 5 })).body.ok).toBe(false);
    expect((await o({ kind: 'item', key: 'sword', qty: ORDER_MAX_ITEMS + 1, price: 5 })).body.ok).toBe(false);
    expect((await o({ kind: 'res', key: 'ore', qty: 1, price: 10_001 })).body.msg).toContain('Gold ไม่พอ');
    for (let i = 0; i < MARKET.maxOpen; i++) expect((await o({ kind: 'stone', key: FAM, qty: 1, price: 1 })).body.ok).toBe(true);
    expect((await o({ kind: 'stone', key: FAM, qty: 1, price: 1 })).body.msg).toContain(String(MARKET.maxOpen));
    expect(b.server().res.gold).toBe(10_000 - MARKET.maxOpen);
  });

  it('cancel gives the rest back at once; expiry gives it back by mail', async () => {
    const s = await setup();
    const a = await s.player({ profile: rich }), b = await s.player({ profile: rich });
    const o1 = (await b.cmd('marketOrder', { kind: 'res', key: 'ore', qty: 5, price: 10 })).body.ret.order;
    await a.cmd('marketFill', { id: o1, qty: 2 });
    const c = await b.cmd('marketOrderCancel', { id: o1 });
    expect(c.body.ok).toBe(true);
    expect(b.server().res.gold).toBe(10_000 - 20);
    expect((await a.cmd('marketFill', { id: o1, qty: 1 })).body.ok).toBe(false);
    expect((await a.cmd('marketOrderCancel', { id: o1 })).body.ok).toBe(false);
    const o2 = (await b.cmd('marketOrder', { kind: 'res', key: 'ore', qty: 3, price: 10 })).body.ret.order;
    expect(ordersHousekeeping(s.db, Date.now() + MARKET.hours * 3_600_000 + 1)).toBe(1);
    expect(s.db.prepare('SELECT status FROM market_orders WHERE id = ?').pluck().get(o2)).toBe('expired');
    const back = (await mail(s, b.h)).find(m => m.kind === 'market_returned')!;
    expect(back.assets!.res.gold).toBe(30);
    await b.cmd('mailClaim', { id: back.id });
    expect(b.server().res.gold).toBe(10_000 - 20);
  });

  it('two fillers at once for the last unit: one sells, the other keeps the goods', async () => {
    const s = await setup();
    const a = await s.player({ profile: rich }), b = await s.player({ profile: rich }), c = await s.player({ profile: rich });
    const oid = (await b.cmd('marketOrder', { kind: 'stone', key: FAM, qty: 1, price: 50 })).body.ret.order;
    const [ra, rc] = await Promise.all([a.cmd('marketFill', { id: oid, qty: 1 }), c.cmd('marketFill', { id: oid, qty: 1 })]);
    expect([ra.body.ok, rc.body.ok].sort()).toEqual([false, true]);
    expect((a.server().stones[FAM] ?? 0) + (c.server().stones[FAM] ?? 0)).toBe(7);
    expect(a.server().res.gold + c.server().res.gold).toBe(20_000 + 50 - 2);
  });

  it('the filler is capped on Gold received from other players', async () => {
    const s = await setup();
    const a = await s.player({ profile: p => { rich(p); p.res.ore = 1000; } }), b = await s.player({ profile: p => { rich(p); p.res.gold = 100_000; } });
    const oid = (await b.cmd('marketOrder', { kind: 'res', key: 'ore', qty: 1, price: GUARD.daily.goldIn * 2 })).body.ret.order;
    const r = await a.cmd('marketFill', { id: oid, qty: 1 });
    expect(r.body.ok).toBe(false);
    expect(r.body.msg).toContain('คุณรับ Gold');
    expect(a.server().res.ore).toBe(1000);
  });
});
