/**
 * ช่องค่ายซื้อเพิ่ม (game/src/game/camp.ts, shop product camp_slots, starter pack, Battle Pass premium, monthly pass):
 * the price ladder, the ceilings, a grant that is paid once however often it is asked for, the monthly pass's lent slots and
 * their end, and a client that can never write the fields itself. No migration: nothing new is stored beside the profile.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { openDb, MIGRATIONS } from '../src/db.js';
import { createAccount, linkIdentity } from '../src/auth.js';
import { runCommand, type Engine } from '../src/engine.js';
import { insertProfile, loadRow, newServerProfile, saveProfile, normalise } from '../src/store.js';
import { campBought, campOffer, completeOrder, createOrder, orderById, refundOrder, shopView } from '../src/shop.js';
import { describe as describeGood } from '../src/market.js';
import { checkImport } from '../src/importSave.js';
import { validateProfile } from '../src/validate.js';
import { A, P, PS, SHOP } from '../src/shared.js';
import type { Profile } from '../src/shared.js';
import { runToEnd } from '../src/verify.js';
import { makeServer } from './helpers.js';
import { veteran } from './fixtures.js';

const S0 = 40, D0 = PS.passSeasonStart(S0);
const T = (k: number) => A.dayStart(D0 + k) + 3 * 3_600_000;
const DAY = 86_400_000;

function world(start = T(0)) {
  const db = openDb(':memory:');
  let now = start;
  const e: Engine = { db, now: () => now, verify: async s => runToEnd(s) };
  let keyN = 0;
  const join = () => {
    const account = createAccount(db);
    linkIdentity(db, account, 'google', `sub-${account}`);
    insertProfile(db, account, newServerProfile(), 'new');
    const cmd = async (name: string, args: Record<string, unknown> = {}) => {
      const r = await runCommand(e, { account, cmd: name, args, baseRev: loadRow(db, account)!.rev, key: `k${++keyN}xxxxxxxxx` });
      return { status: r.status, body: r.body as { ok: boolean; ret: any; msg?: string } };
    };
    const prof = () => JSON.parse(loadRow(db, account)!.data) as Profile;
    const edit = (fn: (p: Profile) => void) => { const row = loadRow(db, account)!; const p = JSON.parse(row.data) as Profile; fn(p); saveProfile(db, account, row.rev, p, now); };
    /** order + complete like an admin test purchase, at the price the order itself carries */
    const buy = (product: string, at = now) => {
      const o = createOrder(db, { account, productId: product, now: at, open: true });
      if (!o.ok) return { created: o };
      const price = orderById(db, o.order.id)!.price;
      const done = completeOrder(db, { reference: `ref-${o.order.id}`, productId: product, accountId: account, amount: price, currency: 'THB', orderId: o.order.id }, { provider: 'test', by: 'admin:t', now: at });
      return { created: o, done, id: o.order.id, price };
    };
    return { account, cmd, prof, edit, buy };
  };
  return { db, join, at: (t: number) => { now = t; }, get now() { return now; } };
}
const grants = (db: ReturnType<typeof world>['db'], id: number) => (db.prepare('SELECT COUNT(*) AS n FROM shop_grants WHERE order_id = ?').get(id) as { n: number }).n;

describe('no migration is needed', () => {
  it('the camp slots added no migration of their own (25 = duel rooms, 26 = admin check): purchases are counted from shop_orders, the slots live in the profile', () => {
    expect(MIGRATIONS.length).toBe(26);
  });
});

describe('camp_slots: the price ladder and the ceiling', () => {
  it('each purchase adds 5 to campExtra and rosterCap; the order stores the ladder price of its moment', () => {
    const w = world(), pl = w.join();
    const prices: number[] = [];
    for (let i = 0; i < 12; i++) {
      const b = pl.buy('camp_slots', w.now + i * 2 * 3_600_000); // the hourly order limit is 5
      expect(b.done!.ok, `purchase ${i + 1}`).toBe(true);
      prices.push(b.price!);
      const p = pl.prof();
      expect([p.campExtra, p.rosterCap]).toEqual([5 * (i + 1), 12 + 5 * (i + 1)]);
    }
    expect(prices).toEqual([19, 19, 29, 29, 39, 39, 49, 49, 59, 59, 69, 69]);
    expect(campBought(w.db, pl.account)).toBe(12);
    // the 13th is refused, in Thai, and no order row is made
    const orders = (w.db.prepare('SELECT COUNT(*) AS n FROM shop_orders').get() as { n: number }).n;
    const more = pl.buy('camp_slots', w.now + 40 * 3_600_000);
    expect(more.created.ok).toBe(false);
    expect((more.created as { msg: string }).msg).toMatch(/ครบ 60 ช่อง/);
    expect((w.db.prepare('SELECT COUNT(*) AS n FROM shop_orders').get() as { n: number }).n).toBe(orders);
    // 12 + 60 = 72 here; the camp never passes the free 40 + 60 bought = 100
    expect(pl.prof().rosterCap).toBe(72);
  });
  it('bought slots do not raise the barracks level, and the barracks still expands on top of them', () => {
    const w = world(), pl = w.join();
    for (let i = 0; i < 4; i++) pl.buy('camp_slots');
    pl.edit(p => { p.res.gold = 100_000; p.res.ore = 1000; p.stats.highestFloor = 40; });
    let p = pl.prof();
    expect([p.rosterCap, p.campExtra, P.barracksLevel(p)]).toEqual([32, 20, 1]);
    const q = P.expandBarracks(p);
    expect(q.ok).toBe(true);
    expect([p.rosterCap, P.barracksLevel(p)]).toEqual([38, 2]);
    pl.edit(x => Object.assign(x, p));
    p = pl.prof();
    while (P.expandBarracks(p).ok);
    expect([p.rosterCap, P.barracksLevel(p)]).toEqual([60, 5]);
  });
  it('the starter pack and the pass reward use up the same 60: ten purchases fit after both', () => {
    const w = world(), pl = w.join();
    expect(pl.buy('starter_pack').done!.ok).toBe(true);
    pl.edit(p => { P.addCampSlots(p, 5); }); // what a premium season's level 10 pays
    expect(pl.prof().campExtra).toBe(10);
    const prices: number[] = [];
    for (let i = 0; i < 10; i++) { const b = pl.buy('camp_slots', w.now + i * 2 * 3_600_000); expect(b.done!.ok).toBe(true); prices.push(b.price!); }
    expect(prices).toEqual([19, 19, 29, 29, 39, 39, 49, 49, 59, 59]);
    expect(pl.prof().campExtra).toBe(60);
    expect(pl.buy('camp_slots', w.now + 40 * 3_600_000).created.ok).toBe(false);
  });
  it('an open order is re-used; a price that moved cancels the old one; a refund keeps the rung and the slots', () => {
    const w = world(), pl = w.join();
    const a = createOrder(w.db, { account: pl.account, productId: 'camp_slots', now: w.now, open: true });
    const b = createOrder(w.db, { account: pl.account, productId: 'camp_slots', now: w.now, open: true });
    expect(a.ok && b.ok && a.order.id === b.order.id && b.reused).toBe(true);
    const first = pl.buy('camp_slots');
    expect(first.price).toBe(19);
    const second = pl.buy('camp_slots');
    expect(second.price).toBe(19);
    const r = refundOrder(w.db, second.id!, { by: 'admin:t', now: w.now });
    expect(r.ok).toBe(true);
    expect(pl.prof().campExtra).toBe(10); // not taken back
    expect(campBought(w.db, pl.account)).toBe(2); // the rung is not given back
    const third = pl.buy('camp_slots');
    expect(third.price).toBe(29);
  });
  it('the shop view tells the next price, the slots held and, when none is left, why', () => {
    const w = world(), pl = w.join();
    expect(shopView(w.db, pl.account, w.now, true).camp).toEqual({ extra: 0, bought: 0, max: 60, nextPrice: 19, full: false, fullCap: 180, collectorPrice: 399 });
    pl.buy('camp_slots'); pl.buy('camp_slots'); pl.buy('camp_slots');
    expect(shopView(w.db, pl.account, w.now, true).camp).toMatchObject({ extra: 15, bought: 3, nextPrice: 29 });
    pl.edit(p => { P.addCampSlots(p, 60); });
    const v = shopView(w.db, pl.account, w.now, true).camp;
    expect(v.nextPrice).toBeNull();
    expect(v.why).toMatch(/ครบ 60 ช่อง/);
  });
});

describe('a grant is paid once', () => {
  it('the same order completed twice, replayed with the same reference, or in a burst gives 5 slots once', () => {
    const w = world(), pl = w.join();
    const b = pl.buy('camp_slots');
    expect(b.done!.ok).toBe(true);
    for (let i = 0; i < 5; i++) {
      const again = completeOrder(w.db, { reference: `ref-${b.id}`, productId: 'camp_slots', accountId: pl.account, amount: b.price!, currency: 'THB', orderId: b.id }, { provider: 'test', by: 'x', now: w.now });
      expect(again).toMatchObject({ ok: true, already: true });
    }
    // another reference cannot grant an order that is already granted
    expect(completeOrder(w.db, { reference: 'OTHER', productId: 'camp_slots', accountId: pl.account, amount: b.price!, currency: 'THB', orderId: b.id }, { provider: 'test', by: 'x', now: w.now }).ok).toBe(false);
    expect([pl.prof().campExtra, pl.prof().rosterCap]).toEqual([5, 17]);
    expect(grants(w.db, b.id!)).toBe(1);
    expect(() => w.db.prepare('INSERT INTO shop_grants (order_id, account_id, ts) VALUES (?, ?, 1)').run(b.id, pl.account)).toThrow(/UNIQUE|PRIMARY/);
    const led = w.db.prepare("SELECT note FROM ledger WHERE account_id = ? AND cmd = 'shop:grant'").all(pl.account) as { note: string }[];
    expect(led).toHaveLength(1);
    expect(led[0].note).toMatch(/camp slots \+5/);
  });
  it('a paid order that would pass the ceiling is paid but not granted (needs a refund) and gives nothing', () => {
    const w = world(), pl = w.join();
    const o = createOrder(w.db, { account: pl.account, productId: 'camp_slots', now: w.now, open: true });
    expect(o.ok).toBe(true);
    pl.edit(p => { P.addCampSlots(p, 60); }); // 60 arrived another way while the order was open
    const id = (o as { order: { id: number } }).order.id;
    const done = completeOrder(w.db, { reference: 'late', productId: 'camp_slots', accountId: pl.account, amount: 19, currency: 'THB', orderId: id }, { provider: 'test', by: 'x', now: w.now });
    expect(done.ok).toBe(false);
    expect(orderById(w.db, id)!.status).toBe('failed');
    expect(pl.prof().campExtra).toBe(60);
    expect(grants(w.db, id)).toBe(0);
  });
  it('the starter pack gives +5 slots with its resources, once; a second pack is refused', () => {
    const w = world(), pl = w.join();
    const gold = pl.prof().res.gold;
    const b = pl.buy('starter_pack');
    expect(b.done!.ok).toBe(true);
    expect([pl.prof().campExtra, pl.prof().rosterCap, pl.prof().res.gold]).toEqual([5, 17, gold + 5000]);
    expect(JSON.parse(orderById(w.db, b.id!)!.contents!).campSlots).toBe(5);
    expect(completeOrder(w.db, { reference: `ref-${b.id}`, productId: 'starter_pack', accountId: pl.account, amount: b.price!, currency: 'THB', orderId: b.id }, { provider: 'test', by: 'x', now: w.now }).already).toBe(true);
    expect(pl.prof().campExtra).toBe(5);
    expect(pl.buy('starter_pack').created.ok).toBe(false);
    // refunding it takes nothing back
    refundOrder(w.db, b.id!, { by: 'admin:t', now: w.now });
    expect(pl.prof().campExtra).toBe(5);
  });
  it('an order for the pass or any other product gives no slots', () => {
    const w = world(), pl = w.join();
    pl.buy('monthly_pass'); pl.buy('stone_pack'); pl.buy('battle_pass');
    expect(pl.prof().campExtra ?? 0).toBe(0);
    expect(pl.prof().rosterCap).toBe(12);
  });
});

describe('Battle Pass premium: +5 slots once per season', () => {
  it('level 10 of the premium row pays them; the table row makes a second claim impossible; a free claim pays none', async () => {
    const w = world(T(8)), pl = w.join();
    expect(pl.buy('battle_pass').done!.ok).toBe(true);
    pl.edit(() => { /* reload */ });
    w.db.prepare("INSERT OR REPLACE INTO pass_days (account_id, day, season, src, n, pts) VALUES (?, ?, ?, 'tower', 1, ?)").run(pl.account, D0, S0, 60 * 12);
    const c = { season: S0, level: PS.PASS_CAMP_LEVEL, lane: 'p' };
    const ok = await pl.cmd('passClaim', c);
    expect(ok.body.ok).toBe(true);
    expect([pl.prof().campExtra, pl.prof().rosterCap]).toEqual([5, 17]);
    expect((await pl.cmd('passClaim', c)).body.ok).toBe(false);
    expect((await pl.cmd('passClaim', { ...c, lane: 'f' })).body.ok).toBe(true);
    const all = await pl.cmd('passClaimAll');
    expect(all.body.ok).toBe(true);
    expect(pl.prof().campExtra).toBe(5);
    // the table keeps it paid once even if the profile is rolled back
    pl.edit(p => { p.campExtra = 0; p.rosterCap = 12; p.pass = undefined; });
    expect((await pl.cmd('passClaim', c)).body.ok).toBe(false);
    expect(pl.prof().campExtra).toBe(0);
  });
});

describe('monthly pass: +10 lent slots while it runs', () => {
  const stock = (pl: ReturnType<ReturnType<typeof world>['join']>, n: number) => pl.edit(p => { p.res.shards = 100_000; while (p.roster.length < n) p.roster.push({ ...p.roster[0], uuid: `fill${p.roster.length}`, locked: false }); p.formation = [p.roster[0].uuid, null, null, null, null]; });
  it('buying it copies its end into the profile; summons fit up to rosterCap + 10 and stop at the end; nobody is removed', async () => {
    const w = world(), pl = w.join();
    stock(pl, 21); // 12 + 10 = 22 once the pass runs
    expect((await pl.cmd('summon', { n: 1 })).body.ok).toBe(false); // no pass yet: 21 > 12
    const b = pl.buy('monthly_pass');
    expect(b.done!.ok).toBe(true);
    const end = (w.db.prepare("SELECT end_at FROM shop_entitlements WHERE account_id = ? AND product_id = 'monthly_pass'").get(pl.account) as { end_at: number }).end_at;
    expect(pl.prof().campPassUntil).toBe(end);
    expect(pl.prof().rosterCap).toBe(12); // the permanent capacity is untouched
    expect(P.campCap(pl.prof(), w.now)).toBe(22);
    const one = await pl.cmd('summon', { n: 1 });
    expect(one.body.ok).toBe(true);
    expect(pl.prof().roster).toHaveLength(22);
    expect((await pl.cmd('summon', { n: 1 })).body.ok).toBe(false);
    expect((await pl.cmd('summonStone', { family: 'x' })).body.ok).toBe(false);
    w.at(end + 1);
    expect((await pl.cmd('summon', { n: 1 })).body.ok).toBe(false);
    expect(pl.prof().roster).toHaveLength(22); // nothing was removed
    expect(P.campCap(pl.prof(), end + 1)).toBe(12);
    pl.edit(p => { p.roster = p.roster.slice(0, 11); p.formation = [p.roster[0].uuid, null, null, null, null]; });
    expect((await pl.cmd('summon', { n: 1 })).body.ok).toBe(true); // below the plain cap again
  });
  it('a pass bought before the field existed is mirrored on the next command; a refund that ends it takes the lent slots away again', async () => {
    const w = world(), pl = w.join();
    stock(pl, 15);
    const end = w.now + 10 * DAY;
    w.db.prepare("INSERT INTO shop_entitlements (account_id, product_id, start_at, end_at, last_claim_day, order_id, updated_at) VALUES (?, 'monthly_pass', ?, ?, 0, 1, 1)").run(pl.account, w.now, end);
    expect(pl.prof().campPassUntil).toBeUndefined();
    expect((await pl.cmd('summon', { n: 1 })).body.ok).toBe(true);
    expect(pl.prof().campPassUntil).toBe(end);
    // a real pass order and its refund: the entitlement shrinks and the profile follows
    const w2 = world(), p2 = w2.join();
    stock(p2, 15);
    const b = p2.buy('monthly_pass');
    expect(p2.prof().campPassUntil).toBeGreaterThan(w2.now);
    expect(refundOrder(w2.db, b.id!, { by: 'admin:t', now: w2.now }).ok).toBe(true);
    expect(p2.prof().campPassUntil).toBeUndefined();
    expect((await p2.cmd('summon', { n: 1 })).body.ok).toBe(false); // 15 > 12 again
    expect(p2.prof().roster).toHaveLength(15);
  });
  it('the pass never lifts the camp above 100', () => {
    const p = P.newProfile('c1'); p.rosterCap = 100; p.campExtra = 60; p.campPassUntil = 2_000_000_000_000;
    expect(P.campCap(p, 1_900_000_000_000)).toBe(100);
  });
});

describe('normalise on the server', () => {
  it('gives an old stored profile campExtra 0 and a second pass changes nothing', () => {
    const p = newServerProfile() as unknown as Record<string, unknown>;
    delete p.campExtra;
    normalise(p as never, 1);
    expect(p.campExtra).toBe(0);
    const once = JSON.stringify(p);
    normalise(p as never, 2);
    expect(JSON.stringify(p)).toBe(once);
  });
});

describe('ค่ายนักสะสม (camp_collector)', () => {
  const hr = 2 * 3_600_000;
  it('price 399; discount by granted camp_slots spend, floor 199; a refunded camp_slots order does not count', () => {
    const w = world(), pl = w.join();
    expect(shopView(w.db, pl.account, w.now, true).camp.collectorPrice).toBe(399);
    const a = pl.buy('camp_slots', w.now), b = pl.buy('camp_slots', w.now + hr), c = pl.buy('camp_slots', w.now + 2 * hr);
    expect([a.price, b.price, c.price]).toEqual([19, 19, 29]);
    expect(shopView(w.db, pl.account, w.now, true).camp.collectorPrice).toBe(399 - 67);
    refundOrder(w.db, b.id!, { by: 'admin:t', now: w.now });
    expect(shopView(w.db, pl.account, w.now, true).camp.collectorPrice).toBe(399 - 48);
    const o = createOrder(w.db, { account: pl.account, productId: 'camp_collector', now: w.now + 3 * hr, open: true });
    expect(o.ok && orderById(w.db, o.order.id)!.price).toBe(351);
    // the floor: lots of spending never goes under 199
    const w2 = world(), p2 = w2.join();
    for (let i = 0; i < 12; i++) p2.buy('camp_slots', w2.now + i * hr);
    expect(shopView(w2.db, p2.account, w2.now, true).camp.collectorPrice).toBe(199);
    expect(SHOP.collectorPrice(10_000)).toBe(199);
  });
  it.each([[12, 0], [40, 0], [24, 60], [40, 60]])('grant from barracks %i + campExtra %i: capacity 180, free level kept, once per account, a refund does not free it', (free, extra) => {
    const w = world(), pl = w.join();
    pl.edit(p => { p.rosterCap = free + extra; p.campExtra = extra; });
    const level = P.barracksLevel(pl.prof());
    const b = pl.buy('camp_collector');
    expect(b.done!.ok).toBe(true);
    const p = pl.prof();
    expect([p.rosterCap, p.campFull, P.barracksLevel(p), P.campCap(p, w.now)]).toEqual([180, free, level, 180]);
    expect(JSON.parse(orderById(w.db, b.id!)!.contents!).campFull).toBe(180);
    // the same order again, a new order, and a refund then a new order: still once
    expect(completeOrder(w.db, { reference: `ref-${b.id}`, productId: 'camp_collector', accountId: pl.account, amount: b.price!, currency: 'THB', orderId: b.id }, { provider: 'test', by: 'x', now: w.now }).already).toBe(true);
    expect(grants(w.db, b.id!)).toBe(1);
    expect(pl.buy('camp_collector', w.now + hr).created.ok).toBe(false);
    refundOrder(w.db, b.id!, { by: 'admin:t', now: w.now });
    expect(pl.prof().rosterCap).toBe(180);
    expect(pl.buy('camp_collector', w.now + 2 * hr).created.ok).toBe(false);
  });
  it('after it: camp_slots refused, the starter pack and the premium reward add 0 without failing, the pass lends nothing, the 181st is refused', async () => {
    const w = world(T(8)), pl = w.join();
    expect(pl.buy('camp_collector').done!.ok).toBe(true);
    const slots = pl.buy('camp_slots', w.now + hr);
    expect(slots.created.ok).toBe(false);
    expect((slots.created as { msg: string }).msg).toMatch(/180 ช่องสูงสุดแล้ว/);
    expect(shopView(w.db, pl.account, w.now, true).camp).toMatchObject({ full: true, nextPrice: null, collectorPrice: null });
    // an order for slots made before the pack and paid after: paid but not granted
    const w2 = world(), p2 = w2.join();
    const o = createOrder(w2.db, { account: p2.account, productId: 'camp_slots', now: w2.now, open: true });
    p2.buy('camp_collector', w2.now + hr);
    const late = completeOrder(w2.db, { reference: 'late', productId: 'camp_slots', accountId: p2.account, amount: 19, currency: 'THB', orderId: (o as { order: { id: number } }).order.id }, { provider: 'test', by: 'x', now: w2.now + 2 * hr });
    expect(late.ok).toBe(false);
    // the starter pack still grants everything else and adds 0 slots
    const gold = pl.prof().res.gold;
    const sp = pl.buy('starter_pack', w.now + 2 * hr);
    expect(sp.done!.ok).toBe(true);
    expect([pl.prof().res.gold, pl.prof().rosterCap, pl.prof().campExtra ?? 0]).toEqual([gold + 5000, 180, 0]);
    // the premium level 10 claim succeeds and adds 0
    expect(pl.buy('battle_pass', w.now + 3 * hr).done!.ok).toBe(true);
    w.db.prepare("INSERT OR REPLACE INTO pass_days (account_id, day, season, src, n, pts) VALUES (?, ?, ?, 'tower', 1, ?)").run(pl.account, D0, S0, 60 * 12);
    expect((await pl.cmd('passClaim', { season: S0, level: PS.PASS_CAMP_LEVEL, lane: 'p' })).body.ok).toBe(true);
    expect([pl.prof().rosterCap, pl.prof().campExtra ?? 0]).toEqual([180, 0]);
    // the monthly pass lends nothing; summons run to 180 and the 181st is refused
    expect(pl.buy('monthly_pass', w.now + 4 * hr).done!.ok).toBe(true);
    expect(P.campCap(pl.prof(), w.now)).toBe(180);
    pl.edit(p => { p.res.shards = 1e6; while (p.roster.length < 179) p.roster.push({ ...p.roster[0], uuid: `f${p.roster.length}`, locked: false }); });
    expect((await pl.cmd('summon', { n: 1 })).body.ok).toBe(true);
    const over = await pl.cmd('summon', { n: 1 });
    expect(over.body.ok).toBe(false);
    expect(pl.prof().roster).toHaveLength(180);
    // expanding the barracks is refused and costs nothing
    pl.edit(p => { p.res.gold = 1e6; p.res.ore = 1e4; p.stats.highestFloor = 40; });
    const g0 = pl.prof().res.gold;
    expect((await pl.cmd('expandBarracks')).body.ok).toBe(false);
    expect(pl.prof().res.gold).toBe(g0);
  });
  it('an imported save with campFull is refused; the shape check bounds it; normalise is idempotent', () => {
    const save = () => { const p = JSON.parse(JSON.stringify(veteran('fk-cs2', 18))) as Profile; p.stats.runs = 6; p.stats.clears = 1; return p; };
    const bad = save(); bad.campFull = 40; bad.rosterCap = 180;
    const r = checkImport(bad, 1);
    expect(r.ok).toBe(false);
    expect(r.errors.join(' | ')).toMatch(/campFull/);
    const base = JSON.parse(JSON.stringify(newServerProfile())) as Record<string, unknown>;
    const errs = (o: Record<string, unknown>) => validateProfile({ ...base, ...o }, 1).map(e => e.path);
    expect(errs({ campFull: 24 })).toEqual([]);
    for (const x of [0, 11, 41, 180, 1.5, '40']) expect(errs({ campFull: x }), String(x)).toContain('data.campFull');
    const p = newServerProfile(); p.rosterCap = 24; P.grantCampFull(p); normalise(p, 1);
    const once = JSON.stringify(p);
    normalise(p, 2);
    expect(JSON.stringify(p)).toBe(once);
  });
  it('the admin test purchase works over HTTP and the shop view carries the price for the account', async () => {
    const s = await makeServer({ shopOpen: true }, { global: 100_000, cmdPerMin: 100_000 });
    const admin = await s.player();
    linkIdentity(s.db, admin.accountId, 'google', `sub-${admin.accountId}`);
    s.db.prepare('UPDATE accounts SET is_admin = 1 WHERE id = ?').run(admin.accountId);
    const o = await admin.cmd('shopOrder', { product: 'camp_collector' });
    expect(o.body.ret.order.price).toBe(399);
    const done = await s.app.inject({ method: 'POST', url: `/api/v1/admin/shop/orders/${o.body.ret.order.id}/test-complete`, headers: admin.h });
    expect(done.json()).toMatchObject({ ok: true, status: 'granted' });
    expect(admin.server().rosterCap).toBe(180);
    const view = (await s.app.inject({ url: '/api/v1/shop', headers: admin.h })).json();
    expect(view.camp).toMatchObject({ full: true, collectorPrice: null });
    expect(view.used).toContain('camp_collector');
    await s.app.close();
  });
});

describe('a client can never set the slots', () => {
  const save = (over: (p: Profile) => void) => { const p = JSON.parse(JSON.stringify(veteran('fk-cs1', 18))) as Profile; p.stats.runs = 6; p.stats.clears = 1; over(p); return p; };
  it('an imported save with campExtra or a pass end is refused; an ordinary one still goes in', () => {
    expect(checkImport(save(() => {}), 1).errors).toEqual([]);
    for (const [name, mut, re] of [
      ['campExtra', (p: Profile) => { p.campExtra = 60; }, /campExtra/],
      ['campExtra with a matching cap', (p: Profile) => { p.campExtra = 5; p.rosterCap = 40; }, /campExtra/],
      ['campPassUntil', (p: Profile) => { p.campPassUntil = 2_000_000_000_000; }, /campPassUntil/],
    ] as const) {
      const r = checkImport(save(mut), 1);
      expect(r.ok, name).toBe(false);
      expect(r.errors.join(' | '), name).toMatch(re);
    }
    // a zero is what an honest save carries
    expect(checkImport(save(p => { p.campExtra = 0; }), 1).errors).toEqual([]);
  });
  it('the shape check bounds both fields', () => {
    const base = JSON.parse(JSON.stringify(newServerProfile())) as Record<string, unknown>;
    const errs = (o: Record<string, unknown>) => validateProfile({ ...base, ...o }, 1).map(e => e.path);
    expect(errs({})).toEqual([]);
    expect(errs({ campExtra: 60 })).toEqual([]);
    for (const bad of [-5, 7, 65, 100, 1.5, '5', null]) expect(errs({ campExtra: bad }), String(bad)).toContain('data.campExtra');
    expect(errs({ campPassUntil: 5 })).toEqual([]);
    for (const bad of [0, -1, 1.5, 'x']) expect(errs({ campPassUntil: bad }), String(bad)).toContain('data.campPassUntil');
  });
  it('no command takes the field, and the slots are not a market good', async () => {
    const w = world(), pl = w.join();
    // a command's arguments are checked against its schema: an extra field is refused
    const r = await pl.cmd('expandBarracks', { campExtra: 60 });
    expect(r.status).toBe(400);
    expect((await pl.cmd('retireMany', { uuids: ['a'], campExtra: 60 })).status).toBe(400);
    expect(pl.prof().campExtra ?? 0).toBe(0);
    for (const kind of ['res', 'item', 'stone', 'rstone'] as const) for (const key of ['campExtra', 'campSlots', 'camp']) expect(describeGood(kind, key), `${kind}:${key}`).toBeUndefined();
    expect(Object.keys(shopView(w.db, pl.account, w.now, true))).not.toContain('campExtraSet');
  });
});

describe('the admin test purchase works for camp_slots (HTTP)', () => {
  const closers: (() => Promise<unknown>)[] = [];
  afterEach(async () => { for (const c of closers.splice(0)) await c(); });
  it('an admin orders and test-completes it; a player cannot; the player view shows the next price', async () => {
    const s = await makeServer({ shopOpen: true }, { global: 100_000, cmdPerMin: 100_000 });
    closers.push(() => s.app.close());
    const admin = await s.player();
    linkIdentity(s.db, admin.accountId, 'google', `sub-${admin.accountId}`);
    s.db.prepare('UPDATE accounts SET is_admin = 1 WHERE id = ?').run(admin.accountId);
    const normal = await s.player();
    linkIdentity(s.db, normal.accountId, 'google', `sub-${normal.accountId}`);
    for (let i = 0; i < 2; i++) {
      await admin.state();
      const o = await admin.cmd('shopOrder', { product: 'camp_slots' });
      expect(o.body.ret.ok, JSON.stringify(o.body)).toBe(true);
      expect(o.body.ret.order.price).toBe(19);
      expect((await s.app.inject({ method: 'POST', url: `/api/v1/admin/shop/orders/${o.body.ret.order.id}/test-complete`, headers: normal.h })).statusCode).toBe(403);
      const done = await s.app.inject({ method: 'POST', url: `/api/v1/admin/shop/orders/${o.body.ret.order.id}/test-complete`, headers: admin.h });
      expect(done.json()).toMatchObject({ ok: true, status: 'granted' });
    }
    expect(admin.server().campExtra).toBe(10);
    expect(admin.server().rosterCap).toBe(22);
    const view = (await s.app.inject({ url: '/api/v1/shop', headers: admin.h })).json();
    expect(view.camp).toMatchObject({ extra: 10, bought: 2, nextPrice: 29 });
    expect(campOffer(s.db, admin.accountId)).toMatchObject({ price: 29 });
  });
});
