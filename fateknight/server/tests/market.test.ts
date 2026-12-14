import { afterEach, describe, expect, it } from 'vitest';
import { edit, ledgerRows, makeServer, signalsOf } from './helpers.js';
import { marketHousekeeping, MARKET, TRADABLE_RES } from '../src/market.js';
import { feeOf } from '../src/econ.js';
import { ban } from '../src/adminOps.js';
import { BD, ITEMS, RNG, ST } from '../src/shared.js';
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
const FAM = ST.stoneFamilies()[0].id;
const rich = (p: Profile) => {
  p.res.gold = 10_000; p.res.ore = 100; p.res.shards = 500; p.res.crystals = 5; p.res.fateStones = 9;
  p.stones = { [FAM]: 4 }; p.rarityStones = { 4: 2 };
  for (let i = 0; i < 3; i++) p.items.push(ITEMS.rollItem(new RNG.Rng(RNG.seedState(`mk${i}`)), `mki${i}`, 8, 'normal', 'armor', 2));
};
type S = Awaited<ReturnType<typeof setup>>;
const mail = async (s: S, h: Record<string, string>) => (await s.app.inject({ url: '/api/v1/mail', headers: h })).json().mail as { id: number; kind: string; title: string; body: string; assets: { res: Record<string, number>; items: { name: string }[]; stones: Record<string, number>; rarityStones: Record<string, number> } | null }[];
const board = async (s: S, h: Record<string, string>, q = '') => (await s.app.inject({ url: `/api/v1/market/listings${q}`, headers: h })).json();
const sinkOf = (s: S, name: string) => JSON.parse(((s.db.prepare('SELECT assets FROM sinks WHERE name = ?').get(name) as { assets: string } | undefined)?.assets) ?? '{"res":{}}');

describe('market: what can be sold', () => {
  it('tradable resources exclude the price currency and both summon currencies', () => {
    expect(TRADABLE_RES).toEqual(['expCrystals', 'ore', 'recallSeals', 'fateStones', 'bossCore', 'oreRare', 'oreStar', 'smithCharm']);
    for (const k of ['gold', 'shards', 'crystals', 'legacy', 'arenaCoin', 'arenaTicket']) expect(TRADABLE_RES).not.toContain(k);
  });
  it('refuses knights, summon currency, gold, equipped gear, more than owned, bad prices, a 21st listing', async () => {
    const s = await setup();
    const a = await s.player({ profile: rich });
    const sell = (args: Record<string, unknown>) => a.cmd('marketSell', args);
    expect((await sell({ kind: 'res', key: 'shards', qty: 10, price: 5 })).body.ok).toBe(false);
    expect((await sell({ kind: 'res', key: 'crystals', qty: 1, price: 5 })).body.ok).toBe(false);
    expect((await sell({ kind: 'res', key: 'gold', qty: 10, price: 5 })).body.ok).toBe(false);
    expect((await sell({ kind: 'res', key: 'arenaCoin', qty: 1, price: 5 })).body.ok).toBe(false);
    expect((await sell({ kind: 'knight', key: a.server().roster[0].uuid, qty: 1, price: 5 })).status).toBe(400);
    expect((await sell({ kind: 'res', key: 'ore', qty: 101, price: 5 })).body.ok).toBe(false);
    expect((await sell({ kind: 'res', key: 'ore', qty: 1, price: 0 })).status).toBe(400);
    expect((await sell({ kind: 'res', key: 'ore', qty: 1, price: MARKET.maxPrice + 1 })).status).toBe(400);
    expect((await sell({ kind: 'stone', key: 'nope', qty: 1, price: 5 })).body.ok).toBe(false);
    expect((await sell({ kind: 'rstone', key: '7', qty: 1, price: 5 })).body.ok).toBe(false);
    const p = a.server();
    const k = p.roster[0];
    const worn = p.items.find(i => ITEMS.canEquip(k.classId, i));
    if (worn) {
      edit(s.db, a.accountId, q => { q.roster[0].gear[worn.slot] = worn.id; });
      await a.state();
      const r = await sell({ kind: 'item', itemId: worn.id, qty: 1, price: 50 });
      expect(r.body.ok).toBe(false);
      expect(r.body.msg).toContain('ถอดอุปกรณ์');
    }
    for (let i = 0; i < MARKET.maxOpen; i++) expect((await sell({ kind: 'res', key: 'ore', qty: 1, price: 5 + i })).body.ok).toBe(true);
    const over = await sell({ kind: 'res', key: 'ore', qty: 1, price: 5 });
    expect(over.body.ok).toBe(false);
    expect(over.body.msg).toContain(String(MARKET.maxOpen));
    expect(a.server().res.ore).toBe(100 - MARKET.maxOpen);
    expect(a.server().res.shards).toBe(500);
  });
});

describe('market: refine materials and refined gear', () => {
  it('oreRare / oreStar / smithCharm sell like any stack; a refined item keeps its refine level for the buyer', async () => {
    const s = await setup();
    const a = await s.player({ profile: p => { rich(p); p.res.oreRare = 5; p.res.oreStar = 3; p.res.smithCharm = 2; p.items[0].plus = 7; } }), b = await s.player({ profile: rich });
    for (const key of ['oreRare', 'oreStar', 'smithCharm']) {
      const lid = (await a.cmd('marketSell', { kind: 'res', key, qty: 2, price: 30 })).body.ret.listing;
      expect((await b.cmd('marketBuy', { id: lid, qty: 2 })).body.ok).toBe(true);
    }
    const it = a.server().items[0];
    const lid = (await a.cmd('marketSell', { kind: 'item', itemId: it.id, qty: 1, price: 500 })).body.ret.listing;
    const row = (await board(s, b.h)).rows.find((r: { id: number }) => r.id === lid);
    expect(row.item.plus).toBe(7);
    expect(row.name).toContain('+7');
    expect((await b.cmd('marketBuy', { id: lid, qty: 1 })).body.ok).toBe(true);
    await b.cmd('mailClaimAll', {});
    const got = b.server();
    expect([got.res.oreRare, got.res.oreStar, got.res.smithCharm]).toEqual([2, 2, 2]);
    expect(got.items.find(i => i.name === it.name && i.plus === 7)).toBeTruthy();
  });
});

describe('market: buying', () => {
  it('an item: gold from the buyer, the item to the buyer\'s mail, gold minus 5% to the seller\'s mail, the fee to the sink', async () => {
    const s = await setup();
    const a = await s.player({ profile: rich }), b = await s.player({ profile: rich });
    const it = a.server().items.find(i => i.id === 'mki0')!;
    const r = await a.cmd('marketSell', { kind: 'item', itemId: it.id, qty: 1, price: 1000 });
    expect(r.body.ok).toBe(true);
    expect(r.body.delta.set.items.find((i: { id: string }) => i.id === it.id)).toBeUndefined();
    const lid = r.body.ret.listing as number;
    // the board shows what is for sale, with the item itself
    const bd = await board(s, b.h, '?cat=armor');
    expect(bd.rows).toHaveLength(1);
    expect(bd.rows[0]).toMatchObject({ id: lid, mine: false, kind: 'item', cat: 'armor', price: 1000, qty: 1 });
    expect(bd.rows[0].item.base).toEqual(it.base);
    expect(JSON.stringify(bd)).not.toContain(a.accountId);
    expect((await board(s, a.h)).rows[0].mine).toBe(true);
    expect((await board(s, b.h, '?cat=ring')).rows).toHaveLength(0);
    expect((await board(s, b.h, `?q=${encodeURIComponent(it.name.slice(0, 3))}`)).rows).toHaveLength(1);
    // own listing
    expect((await a.cmd('marketBuy', { id: lid, qty: 1 })).body.ok).toBe(false);
    const buy = await b.cmd('marketBuy', { id: lid, qty: 1 });
    expect(buy.body.ok).toBe(true);
    expect(b.server().res.gold).toBe(9000);
    // the double tap: refused cleanly, nothing charged twice
    const again = await b.cmd('marketBuy', { id: lid, qty: 1 });
    expect(again.body.ok).toBe(false);
    expect(b.server().res.gold).toBe(9000);
    const bm = await mail(s, b.h);
    expect(bm).toHaveLength(1);
    expect(bm[0].kind).toBe('market_bought');
    expect(bm[0].assets!.items[0].name).toBe(it.name);
    const am = await mail(s, a.h);
    expect(am[0].kind).toBe('market_sold');
    expect(am[0].assets!.res.gold).toBe(950);
    expect(sinkOf(s, 'market_fee').res.gold).toBe(50);
    const n0 = b.server().items.length;
    expect((await b.cmd('mailClaim', { id: bm[0].id })).body.ok).toBe(true);
    const got = b.server().items;
    expect(got).toHaveLength(n0 + 1);
    expect(got.some(i => JSON.stringify({ ...i, id: 0 }) === JSON.stringify({ ...it, id: 0 }))).toBe(true);
    expect((await a.cmd('mailClaim', { id: am[0].id })).body.ok).toBe(true);
    expect(a.server().res.gold).toBe(10_950);
    const hold = s.db.prepare('SELECT status, to_account FROM holds WHERE ref = ?').get(`market:listing:${lid}`);
    expect(hold).toEqual({ status: 'transferred', to_account: b.accountId });
    expect(s.db.prepare('SELECT COUNT(*) AS n FROM market_trades').get()).toEqual({ n: 1 });
    expect(ledgerRows(s.db, a.accountId).some(l => l.cmd === 'market_sold')).toBe(true);
  });

  it('stacks sell in part; the fee is 5% rounded down, at least 1', async () => {
    expect([feeOf(100), feeOf(19), feeOf(20), feeOf(1), feeOf(2), feeOf(1999)]).toEqual([5, 1, 1, 1, 1, 99]);
    const s = await setup();
    const a = await s.player({ profile: rich }), b = await s.player({ profile: rich });
    const r = await a.cmd('marketSell', { kind: 'res', key: 'ore', qty: 10, price: 7 });
    const lid = r.body.ret.listing as number;
    expect(a.server().res.ore).toBe(90);
    expect((await b.cmd('marketBuy', { id: lid, qty: 11 })).body.ok).toBe(false);
    expect((await b.cmd('marketBuy', { id: lid, qty: 3 })).body.ok).toBe(true);
    expect(JSON.parse((s.db.prepare('SELECT assets FROM holds WHERE ref = ?').get(`market:listing:${lid}`) as { assets: string }).assets).res).toEqual({ ore: 7 });
    expect((await board(s, b.h)).rows[0].qty).toBe(7);
    const sold = (await mail(s, a.h))[0];
    expect(sold.assets!.res.gold).toBe(21 - 1);
    // a 1-gold sale: the whole gold is the fee, the seller gets a notice only
    const r1 = await a.cmd('marketSell', { kind: 'stone', key: FAM, qty: 2, price: 1 });
    expect((await b.cmd('marketBuy', { id: r1.body.ret.listing, qty: 1 })).body.ok).toBe(true);
    const n = (await mail(s, a.h)).find(m => m.title.includes('หินตระกูล'))!;
    expect(n.assets).toBeNull();
    expect(sinkOf(s, 'market_fee').res.gold).toBe(1 + 1);
    expect(b.server().res.gold).toBe(10_000 - 21 - 1);
    const rs = await a.cmd('marketSell', { kind: 'rstone', key: '4', qty: 2, price: 300 });
    expect((await b.cmd('marketBuy', { id: rs.body.ret.listing, qty: 2 })).body.ok).toBe(true);
    const bm = (await mail(s, b.h)).find(m => m.assets?.rarityStones?.['4'])!;
    expect(bm.assets!.rarityStones['4']).toBe(2);
    expect((await board(s, b.h)).rows.map((x: { name: string }) => x.name)).toHaveLength(2); // ore (7 left) + the stone (1 left)
  });

  it('two buyers at once for one item: exactly one gets it, the other is refused and keeps the gold', async () => {
    const s = await setup();
    const a = await s.player({ profile: rich }), b = await s.player({ profile: rich }), c = await s.player({ profile: rich });
    const lid = (await a.cmd('marketSell', { kind: 'item', itemId: 'mki1', qty: 1, price: 400 })).body.ret.listing;
    const [rb, rc] = await Promise.all([b.cmd('marketBuy', { id: lid, qty: 1 }), c.cmd('marketBuy', { id: lid, qty: 1 })]);
    expect([rb.body.ok, rc.body.ok].sort()).toEqual([false, true]);
    expect(b.server().res.gold + c.server().res.gold).toBe(20_000 - 400);
    expect(s.db.prepare("SELECT COUNT(*) AS n FROM mail WHERE kind = 'market_bought'").get()).toEqual({ n: 1 });
  });

  it('not enough gold, a banned seller, cancel and expiry', async () => {
    const s = await setup();
    const a = await s.player({ profile: rich }), b = await s.player({ profile: p => { rich(p); p.res.gold = 50; } });
    const lid = (await a.cmd('marketSell', { kind: 'res', key: 'fateStones', qty: 3, price: 100 })).body.ret.listing;
    const poor = await b.cmd('marketBuy', { id: lid, qty: 1 });
    expect(poor.body.ok).toBe(false);
    expect(poor.body.msg).toContain('Gold ไม่พอ');
    // only the seller cancels; the rest comes straight back
    expect((await b.cmd('marketCancel', { id: lid })).body.ok).toBe(false);
    const c = await a.cmd('marketCancel', { id: lid });
    expect(c.body.ok).toBe(true);
    expect(a.server().res.fateStones).toBe(9);
    expect((await a.cmd('marketCancel', { id: lid })).body.ok).toBe(false);
    // expiry: back by mail
    const l2 = (await a.cmd('marketSell', { kind: 'res', key: 'ore', qty: 5, price: 3 })).body.ret.listing;
    expect(marketHousekeeping(s.db, Date.now() + (MARKET.hours - 1) * 3_600_000)).toBe(0);
    expect(marketHousekeeping(s.db, Date.now() + (MARKET.hours + 1) * 3_600_000)).toBe(1);
    const back = (await mail(s, a.h)).find(m => m.kind === 'market_returned')!;
    expect(back.assets!.res.ore).toBe(5);
    expect((await b.cmd('marketBuy', { id: l2, qty: 1 })).body.ok).toBe(false);
    // a banned seller's listing leaves the board and cannot be bought
    const l3 = (await a.cmd('marketSell', { kind: 'res', key: 'ore', qty: 5, price: 3 })).body.ret.listing;
    ban(s.db, a.accountId, 'test');
    expect((await board(s, b.h)).rows).toHaveLength(0);
    expect((await b.cmd('marketBuy', { id: l3, qty: 1 })).body.ok).toBe(false);
  });

  it('guests without an online profile get an explanation', async () => {
    const s = await setup();
    const g = await s.guest();
    const r = await s.app.inject({ url: '/api/v1/market/listings', headers: s.auth(g.token) });
    expect(r.statusCode).toBe(409);
    expect(r.json().message).toContain('ออนไลน์');
  });
});

describe('market: abuse signals (recorded, never blocking)', () => {
  it('same IP, the same pair again and again, a price far from the median', async () => {
    const s = await setup();
    const a = await s.player({ ip: '10.9.9.9', profile: rich }), b = await s.player({ ip: '10.9.9.9', profile: rich });
    for (let i = 0; i < MARKET.pairEvery; i++) {
      const lid = (await a.cmd('marketSell', { kind: 'res', key: 'ore', qty: 1, price: 10 })).body.ret.listing;
      expect((await b.cmd('marketBuy', { id: lid, qty: 1 })).body.ok).toBe(true);
    }
    expect(signalsOf(s.db, b.accountId, 'market_same_ip').length).toBeGreaterThan(0);
    expect(signalsOf(s.db, a.accountId, 'market_pair')).toHaveLength(1);
    // (a sixth trade between a and b today is refused by the daily pair cap: tests/guard.test.ts) — a third player buys
    const c = await s.player({ profile: rich });
    const lid = (await a.cmd('marketSell', { kind: 'res', key: 'ore', qty: 1, price: 900 })).body.ret.listing;
    expect((await c.cmd('marketBuy', { id: lid, qty: 1 })).body.ok).toBe(true);
    for (const acc of [a, c]) {
      const sig = signalsOf(s.db, acc.accountId, 'market_price');
      expect(sig).toHaveLength(1);
      expect(JSON.parse(sig[0].detail)).toMatchObject({ median: 10, dir: 'high', seller: a.accountId, buyer: c.accountId });
    }
    // below the x10 line: no signal
    const lid2 = (await a.cmd('marketSell', { kind: 'res', key: 'ore', qty: 1, price: 99 })).body.ret.listing;
    expect((await c.cmd('marketBuy', { id: lid2, qty: 1 })).body.ok).toBe(true);
    expect(signalsOf(s.db, c.accountId, 'market_price')).toHaveLength(1);
  });
});

describe('account-bound goods (game/bound.ts)', () => {
  it('the bound part of a balance cannot be listed; the free part can', async () => {
    const s = await setup();
    const a = await s.player({ profile: p => { rich(p); BD.addBound(p, 'res', 'ore', 70); BD.addBound(p, 'rarityStones', 4, 1); } });
    const sell = (args: Record<string, unknown>) => a.cmd('marketSell', args);
    const no = await sell({ kind: 'res', key: 'ore', qty: 31, price: 5 });
    expect(no.body.ok).toBe(false);
    expect(no.body.msg).toContain('ผูกบัญชี');
    expect((await sell({ kind: 'rstone', key: '4', qty: 2, price: 300 })).body.ok).toBe(false);
    expect(a.server().res.ore).toBe(100);
    expect((await sell({ kind: 'res', key: 'ore', qty: 30, price: 5 })).body.ok).toBe(true);
    expect((await sell({ kind: 'rstone', key: '4', qty: 1, price: 300 })).body.ok).toBe(true);
    // everything left is bound now
    expect((await sell({ kind: 'res', key: 'ore', qty: 1, price: 5 })).body.ok).toBe(false);
    expect((await sell({ kind: 'rstone', key: '4', qty: 1, price: 300 })).body.ok).toBe(false);
    expect(a.server().res.ore).toBe(70);
    expect(a.server().bound).toEqual({ res: { ore: 70 }, rarityStones: { 4: 1 } });
  });
});
