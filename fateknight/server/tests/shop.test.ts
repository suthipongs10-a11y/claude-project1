import { afterEach, describe, expect, it } from 'vitest';
import { makeServer, ledgerRows, serverProfile } from './helpers.js';
import { linkIdentity } from '../src/auth.js';
import { cancelOrder, completeOrder, createOrder, orderById, refundOrder, testProvider, SHOP_LIMITS } from '../src/shop.js';
import { MIGRATIONS } from '../src/db.js';
import { SHOP } from '../src/shared.js';
import { TRADABLE_RES } from '../src/market.js';

const closers: (() => Promise<unknown>)[] = [];
afterEach(async () => { for (const c of closers.splice(0)) await c(); });
const setup = async (over: Parameters<typeof makeServer>[0] = {}) => {
  const s = await makeServer(over, { global: 100_000, cmdPerMin: 100_000 });
  closers.push(() => s.app.close());
  type P = Awaited<ReturnType<typeof s.player>>;
  const linked = async (): Promise<P> => { const p = await s.player(); linkIdentity(s.db, p.accountId, 'google', `sub-${p.accountId}`); return p; };
  const admin = async (): Promise<P> => { const p = await linked(); s.db.prepare('UPDATE accounts SET is_admin = 1 WHERE id = ?').run(p.accountId); return p; };
  const order = async (p: P, product: string) => {
    await p.state(); // a grant moved the revision on the server
    const r = await p.cmd('shopOrder', { product });
    expect(r.body.ret?.ok, JSON.stringify(r.body)).toBe(true);
    return r.body.ret.order as { id: number; status: string; price: number };
  };
  const testComplete = (a: P, id: number) => s.app.inject({ method: 'POST', url: `/api/v1/admin/shop/orders/${id}/test-complete`, headers: a.h });
  const claim = async (p: P) => { await p.state(); return p.cmd('shopClaim'); };
  const grantsOf = (id: number) => (s.db.prepare('SELECT COUNT(*) AS n FROM shop_grants WHERE order_id = ?').get(id) as { n: number }).n;
  const grantLedger = (acc: string) => ledgerRows(s.db, acc).filter(l => l.cmd === 'shop:grant');
  return { ...s, linked, admin, order, claim, testComplete, grantsOf, grantLedger };
};
const DAY = 86_400_000;

describe('catalogue', () => {
  it('only allowed resources, no shards / crystals, no items, whole positive numbers, prices marked as drafts', () => {
    expect(SHOP.PRICES_FINAL).toBe(false);
    expect(SHOP.PRODUCTS.map(p => p.id).sort()).toEqual(['battle_pass', 'camp_collector', 'camp_slots', 'monthly_pass', 'starter_pack', 'stone_pack']);
    for (const p of SHOP.PRODUCTS) {
      expect(SHOP.contentsOk(p), p.id).toBe(true);
      for (const b of [p.grant, p.daily ?? {}]) for (const k of Object.keys(b)) {
        expect(['shards', 'crystals', 'legacy', 'arenaCoin', 'arenaTicket', 'fateStones', 'bossCore', 'oreStar']).not.toContain(k);
        expect(SHOP.SHOP_RES as readonly string[]).toContain(k);
      }
      expect(JSON.stringify(p)).not.toMatch(/item|knight|summon|pity/i);
    }
    expect(SHOP.SHOP_RES as readonly string[]).not.toContain('shards');
    expect(SHOP.SHOP_RES as readonly string[]).not.toContain('crystals');
    // a bundle with a forbidden key or a bad amount is refused by the shared check the server uses
    expect(SHOP.bundleOk({ gold: 10 })).toBe(true);
    expect(SHOP.bundleOk({ shards: 10 } as never)).toBe(false);
    expect(SHOP.bundleOk({ gold: 0 })).toBe(false);
    expect(SHOP.bundleOk({ gold: 1.5 })).toBe(false);
  });
  it('the game day is the 06:00 Thai day, and the pass stack math', () => {
    const six = Date.UTC(2026, 0, 10, 23, 0, 0); // 06:00 Thai on the 11th
    expect(SHOP.shopDay(six)).toBe(SHOP.shopDay(six - 1) + 1);
    const pass = SHOP.productOf('monthly_pass')!;
    const now = 1_000_000_000_000;
    expect(SHOP.passExtend(undefined, pass, now)).toBe(now + 30 * DAY);
    const s60 = { startAt: now, endAt: now + 30 * DAY, lastClaimDay: 0 };
    expect(SHOP.passExtend(s60, pass, now)).toBe(now + 60 * DAY);
    expect(SHOP.passCanStack({ ...s60, endAt: now + 60 * DAY }, pass, now)).toBe(true);
    expect(SHOP.passCanStack({ ...s60, endAt: now + 61 * DAY }, pass, now)).toBe(false); // a full 30 days would pass 90
    expect(SHOP.passCanStack({ ...s60, endAt: now - 1 }, pass, now)).toBe(true); // expired: starts again from now
  });
  it('is documented which granted resources the market could trade (items are never granted)', () => {
    const keys = new Set(SHOP.PRODUCTS.flatMap(p => [...Object.keys(p.grant), ...Object.keys(p.daily ?? {})]));
    expect(keys.has('gold')).toBe(true);
    expect(TRADABLE_RES).not.toContain('gold'); // the market never trades gold
    for (const p of SHOP.PRODUCTS) expect(Object.keys(p)).not.toContain('items');
  });
});

describe('migration 19', () => {
  it('the tables exist, the ledger is migration 19 and the reference is unique', async () => {
    const s = await setup();
    expect(MIGRATIONS.length).toBeGreaterThanOrEqual(19);
    expect(s.db.pragma('user_version', { simple: true })).toBeGreaterThanOrEqual(19);
    const t = (s.db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name LIKE 'shop%'").all() as { name: string }[]).map(r => r.name).sort();
    expect(t).toEqual(['shop_entitlements', 'shop_grants', 'shop_orders']);
    const ins = (ref: string | null) => s.db.prepare("INSERT INTO shop_orders (account_id, product_id, price, currency, status, provider, provider_ref, created_at, updated_at) VALUES ('a', 'starter_pack', 35, 'THB', 'created', 'test', ?, 1, 1)").run(ref);
    ins(null); ins(null); // unpaid orders have no reference yet
    ins('R-1');
    expect(() => ins('R-1')).toThrow(/UNIQUE/);
    expect(() => s.db.prepare("INSERT INTO shop_orders (account_id, product_id, price, currency, status, provider, created_at, updated_at) VALUES ('a', 'x', 1, 'THB', 'weird', 'test', 1, 1)").run()).toThrow(/CHECK/);
  });
});

describe('placing an order', () => {
  it('a guest is told to link Google first (admins too); a linked player is refused while the shop is closed; an admin may test', async () => {
    const open = await setup({ shopOpen: true });
    const guest = await open.player();
    const g = await guest.cmd('shopOrder', { product: 'starter_pack' });
    expect(g.body.ok).toBe(false);
    expect(g.body.ret).toMatchObject({ ok: false, needLink: true });
    expect(g.body.ret.msg).toMatch(/Google/);
    const adminGuest = await open.player();
    open.db.prepare('UPDATE accounts SET is_admin = 1 WHERE id = ?').run(adminGuest.accountId);
    expect((await adminGuest.cmd('shopOrder', { product: 'starter_pack' })).body.ret.needLink).toBe(true);
    const s = await setup();
    expect((await (await s.player()).cmd('shopOrder', { product: 'starter_pack' })).body.ret.msg).toMatch(/เร็ว ๆ นี้/);
    const linked = await s.linked();
    expect((await linked.cmd('shopOrder', { product: 'starter_pack' })).body.ret.msg).toMatch(/เร็ว ๆ นี้/);
    const admin = await s.admin();
    const o = await admin.cmd('shopOrder', { product: 'starter_pack' });
    expect(o.body.ret.ok).toBe(true);
    expect(o.body.ret.order).toMatchObject({ status: 'created', price: SHOP.productOf('starter_pack')!.price, currency: 'THB', provider: 'test', test: true });
    expect((await admin.cmd('shopOrder', { product: 'nope' })).status).toBe(400);
  });
  it('open to players only with SHOP_OPEN; a second tap re-uses the open order; the hourly limit', async () => {
    const s = await setup({ shopOpen: true });
    const p = await s.linked();
    const a = await s.order(p, 'monthly_pass');
    const b = await s.order(p, 'monthly_pass');
    expect(b.id).toBe(a.id);
    expect((s.db.prepare('SELECT COUNT(*) AS n FROM shop_orders').get() as { n: number }).n).toBe(1);
    const now = Date.now();
    for (let i = 0; i < SHOP_LIMITS.ordersPerHour - 1; i++) {
      cancelOrder(s.db, orderIdOf(s.db, p.accountId), { by: 'test' });
      expect(createOrder(s.db, { account: p.accountId, productId: 'monthly_pass', now, open: true }).ok).toBe(true);
    }
    cancelOrder(s.db, orderIdOf(s.db, p.accountId), { by: 'test' });
    const over = createOrder(s.db, { account: p.accountId, productId: 'monthly_pass', now, open: true });
    expect(over.ok).toBe(false);
    expect(over.ok ? '' : over.msg).toMatch(/ไม่เกิน/);
  });
  it('a pack owned already and a full pass stack are refused at the order', async () => {
    const s = await setup({ shopOpen: true });
    const p = await s.linked();
    s.db.prepare("INSERT INTO shop_entitlements (account_id, product_id, start_at, end_at, order_id, updated_at) VALUES (?, 'starter_pack', 1, 0, 1, 1)").run(p.accountId);
    expect((await p.cmd('shopOrder', { product: 'starter_pack' })).body.ret.msg).toMatch(/ครั้งเดียว/);
    s.db.prepare("INSERT INTO shop_entitlements (account_id, product_id, start_at, end_at, order_id, updated_at) VALUES (?, 'monthly_pass', 1, ?, 1, 1)").run(p.accountId, Date.now() + 70 * DAY);
    expect((await p.cmd('shopOrder', { product: 'monthly_pass' })).body.ret.msg).toMatch(/สูงสุด 90 วัน/);
  });
});
const orderIdOf = (db: import('../src/db.js').DB, account: string) => (db.prepare("SELECT id FROM shop_orders WHERE account_id = ? AND status = 'created' ORDER BY id DESC LIMIT 1").get(account) as { id: number }).id;

describe('completing an order (admin test grant)', () => {
  it('only an admin can complete an order; there is no other way in', async () => {
    const s = await setup({ shopOpen: true });
    const admin = await s.admin();
    const p = await s.linked();
    const o = await s.order(p, 'starter_pack');
    // not signed in / a normal player: refused, nothing granted
    expect((await s.app.inject({ method: 'POST', url: `/api/v1/admin/shop/orders/${o.id}/test-complete` })).statusCode).toBe(401);
    expect((await s.testComplete(p, o.id)).statusCode).toBe(403);
    expect((await s.app.inject({ method: 'POST', url: `/api/v1/admin/shop/orders/${o.id}/refund`, headers: p.h, payload: {} })).statusCode).toBe(403);
    expect((await s.app.inject({ url: '/api/v1/admin/shop/orders', headers: p.h })).statusCode).toBe(403);
    expect(orderById(s.db, o.id)!.status).toBe('created');
    // the adapter itself refuses without an admin context
    expect(testProvider.verify({ orderId: o.id }, { db: s.db })).toEqual({ reject: 'admin only' });
    // no route outside /admin/ mentions completing, paying or a webhook
    const routes = s.app.printRoutes({ commonPrefix: false });
    expect(routes).not.toMatch(/webhook|payment/i);
    expect(routes.match(/complete/gi)).toHaveLength(1); // the admin route test-complete, nothing else
    expect(routes.match(/test-complete \(POST\)/g)).toHaveLength(1);
    for (const method of ['POST', 'PUT', 'PATCH']) {
      for (const url of ['/api/v1/shop', '/api/v1/shop/complete', '/api/v1/shop/webhook', '/api/v1/shop/webhook/test', '/api/v1/shop/orders/1/complete']) {
        const r = await s.app.inject({ method: method as 'POST', url, headers: p.h, payload: {} });
        expect([404, 405], `${method} ${url}`).toContain(r.statusCode);
      }
    }
    expect(admin.accountId).toBeTruthy();
  });

  it('grants through the ledger: balances, a note naming the order, the entitlement, the faucet book', async () => {
    const s = await setup({ shopOpen: true });
    const admin = await s.admin();
    const p = await s.linked();
    const before = p.server().res;
    const itemsBefore = p.server().items.length;
    const o = await s.order(p, 'starter_pack');
    const r = await s.testComplete(admin, o.id);
    expect(r.statusCode).toBe(200);
    expect(r.json()).toMatchObject({ ok: true, already: false, status: 'granted' });
    const after = p.server().res;
    const g = SHOP.productOf('starter_pack')!.grant as Record<string, number>;
    for (const [k, n] of Object.entries(g)) expect((after as unknown as Record<string, number>)[k]).toBe((before as unknown as Record<string, number>)[k] + n);
    expect(after.shards).toBe(before.shards);
    expect(after.crystals).toBe(before.crystals);
    expect(p.server().items.length).toBe(itemsBefore);
    // everything bought except gold is account-bound (never sellable on the market)
    const { gold: _g, ...rest } = g as Record<string, number>;
    expect(p.server().bound?.res).toEqual(rest);
    const led = s.grantLedger(p.accountId);
    expect(led).toHaveLength(1);
    expect(led[0].note).toMatch(new RegExp(`shop order #${o.id} starter_pack`));
    expect(JSON.parse(led[0].res_before as string).res.gold).toBe(before.gold);
    expect(JSON.parse(led[0].res_after as string).res.gold).toBe(before.gold + g.gold);
    const order = orderById(s.db, o.id)!;
    expect(order).toMatchObject({ status: 'granted', provider: 'test', provider_ref: `test-order-${o.id}`, marked_by: `admin:${admin.accountId}` });
    expect(order.paid_at && order.granted_at).toBeTruthy();
    expect(s.db.prepare("SELECT product_id FROM shop_entitlements WHERE account_id = ?").all(p.accountId)).toEqual([{ product_id: 'starter_pack' }]);
    const faucet = JSON.parse((s.db.prepare("SELECT assets FROM faucets WHERE name = 'shop_order'").get() as { assets: string }).assets);
    expect(faucet.res).toEqual(g);
    expect(s.db.prepare("SELECT COUNT(*) AS n FROM admin_log WHERE action = 'shop_test_complete'").get()).toEqual({ n: 1 });
    // the player's view
    const view = (await s.app.inject({ url: '/api/v1/shop', headers: p.h })).json();
    expect(view.owned).toContain('starter_pack');
    expect(view.orders[0]).toMatchObject({ id: o.id, status: 'granted', test: true });
  });

  it('IDEMPOTENT: a double call, a replay, and many at once grant the order exactly once', async () => {
    const s = await setup({ shopOpen: true });
    const admin = await s.admin();
    const p = await s.linked();
    const gold0 = p.server().res.gold;
    const o = await s.order(p, 'monthly_pass');
    const first = await s.testComplete(admin, o.id);
    const second = await s.testComplete(admin, o.id);
    expect(first.json()).toMatchObject({ ok: true, already: false, status: 'granted' });
    expect(second.statusCode).toBe(200);
    expect(second.json()).toMatchObject({ ok: true, already: true, status: 'granted' });
    // a burst of simultaneous requests (the server is single-writer, the replay must still be harmless)
    const burst = await Promise.all(Array.from({ length: 12 }, () => s.testComplete(admin, o.id)));
    for (const r of burst) expect(r.json()).toMatchObject({ ok: true, already: true });
    // the same through the function a webhook would call, with the very same verified payment
    const v = testProvider.verify({ orderId: o.id }, { db: s.db, adminId: admin.accountId });
    expect('reject' in v).toBe(false);
    for (let i = 0; i < 5; i++) expect(completeOrder(s.db, v as never, { provider: 'test', by: 'x' })).toMatchObject({ ok: true, already: true });
    const pass = SHOP.productOf('monthly_pass')!;
    expect(p.server().res.gold).toBe(gold0 + pass.grant.gold!);
    expect(s.grantsOf(o.id)).toBe(1);
    expect(s.grantLedger(p.accountId)).toHaveLength(1);
    const ent = s.db.prepare('SELECT end_at, start_at FROM shop_entitlements WHERE account_id = ?').get(p.accountId) as { end_at: number; start_at: number };
    expect(ent.end_at - ent.start_at).toBe(30 * DAY);
    expect(JSON.parse((s.db.prepare("SELECT assets FROM faucets WHERE name = 'shop_order'").get() as { assets: string }).assets).res.gold).toBe(pass.grant.gold);
    // and the table backstop: a second grant row for the order cannot exist
    expect(() => s.db.prepare('INSERT INTO shop_grants (order_id, account_id, ts) VALUES (?, ?, 1)').run(o.id, p.accountId)).toThrow(/UNIQUE|PRIMARY/);
  });

  it('one provider reference completes at most one order', async () => {
    const s = await setup({ shopOpen: true });
    const p = await s.linked();
    const a = await s.order(p, 'starter_pack');
    const b = await s.order(p, 'monthly_pass');
    const price = (id: number) => orderById(s.db, id)!.price;
    const gold0 = p.server().res.gold;
    const done = completeOrder(s.db, { reference: 'PAY-123', productId: 'starter_pack', accountId: p.accountId, amount: price(a.id), currency: 'THB', orderId: a.id }, { provider: 'test', by: 'provider:test' });
    expect(done).toMatchObject({ ok: true, status: 'granted' });
    const goldAfterA = p.server().res.gold;
    expect(goldAfterA).toBe(gold0 + SHOP.productOf('starter_pack')!.grant.gold!);
    // the same reference offered for the other order: refused, nothing granted, a signal recorded
    const dup = completeOrder(s.db, { reference: 'PAY-123', productId: 'monthly_pass', accountId: p.accountId, amount: price(b.id), currency: 'THB', orderId: b.id }, { provider: 'test', by: 'provider:test' });
    expect(dup).toMatchObject({ ok: false });
    expect(dup.error).toMatch(/reference already used by order #/);
    expect(orderById(s.db, b.id)!.status).toBe('created');
    expect(p.server().res.gold).toBe(goldAfterA);
    // without an order id the reference still resolves to the order it already completed, never to another
    const again = completeOrder(s.db, { reference: 'PAY-123', productId: 'starter_pack', accountId: p.accountId, amount: price(a.id), currency: 'THB' }, { provider: 'test', by: 'provider:test' });
    expect(again).toMatchObject({ ok: true, already: true });
    expect(s.db.prepare("SELECT COUNT(*) AS n FROM signals WHERE kind = 'shop_reject'").get()).toEqual({ n: 1 });
    // another reference cannot complete an order that is already granted
    expect(completeOrder(s.db, { reference: 'PAY-999', productId: 'starter_pack', accountId: p.accountId, amount: price(a.id), currency: 'THB', orderId: a.id }, { provider: 'test', by: 'x' }).ok).toBe(false);
    expect(s.grantsOf(a.id)).toBe(1);
    expect(s.grantsOf(b.id)).toBe(0);
  });

  it('a payment that does not match its order (amount, currency, account, product) grants nothing', async () => {
    const s = await setup({ shopOpen: true });
    const p = await s.linked();
    const other = await s.linked();
    const o = await s.order(p, 'starter_pack');
    const base = { reference: 'R1', productId: 'starter_pack', accountId: p.accountId, amount: o.price, currency: 'THB', orderId: o.id };
    const run = (v: object) => completeOrder(s.db, { ...base, ...v }, { provider: 'test', by: 'provider:test' });
    expect(run({ amount: o.price - 1 }).ok).toBe(false);
    expect(run({ currency: 'USD' }).ok).toBe(false);
    expect(run({ accountId: other.accountId }).ok).toBe(false);
    expect(run({ productId: 'monthly_pass' }).ok).toBe(false);
    expect(completeOrder(s.db, { ...base }, { provider: 'other', by: 'x' }).ok).toBe(false);
    expect(run({ orderId: 99999 }).ok).toBe(false);
    expect(orderById(s.db, o.id)).toMatchObject({ status: 'created', provider_ref: null });
    expect(s.grantsOf(o.id)).toBe(0);
    expect(run({}).ok).toBe(true);
  });

  it('a paid order that cannot be granted (pack already owned) fails cleanly and can be refunded', async () => {
    const s = await setup({ shopOpen: true });
    const admin = await s.admin();
    const p = await s.linked();
    const gold0 = p.server().res.gold;
    const a = await s.order(p, 'starter_pack');
    expect((await s.testComplete(admin, a.id)).statusCode).toBe(200);
    // a second pack order that slipped in before the first was paid (made directly: the command would refuse it)
    const ins = s.db.prepare("INSERT INTO shop_orders (account_id, product_id, price, currency, status, provider, created_at, updated_at) VALUES (?, 'starter_pack', 35, 'THB', 'created', 'test', 1, 1)").run(p.accountId);
    const b = Number(ins.lastInsertRowid);
    const r = await s.testComplete(admin, b);
    expect(r.statusCode).toBe(400);
    expect(r.json().message).toMatch(/คืนเงิน/);
    expect(orderById(s.db, b)).toMatchObject({ status: 'failed' });
    expect(p.server().res.gold).toBe(gold0 + SHOP.productOf('starter_pack')!.grant.gold!);
    expect(s.grantsOf(b)).toBe(0);
    // replay of the failed one: still not granted
    expect((await s.testComplete(admin, b)).json()).toMatchObject({ ok: false, already: true, status: 'failed' });
    expect(refundOrder(s.db, b, { by: 'admin:x' })).toMatchObject({ ok: true });
    expect(orderById(s.db, b)!.status).toBe('refunded');
  });
});

describe('the monthly pass', () => {
  it('stacks 30 days at a time up to 90, then refuses; daily claim once per game day', async () => {
    const s = await setup({ shopOpen: true });
    const admin = await s.admin();
    const p = await s.linked();
    const pass = SHOP.productOf('monthly_pass')!;
    const buy = async () => {
      await p.state();
      const r = await p.cmd('shopOrder', { product: 'monthly_pass' });
      if (!r.body.ret.ok) return r.body.ret.msg as string;
      expect((await s.testComplete(admin, r.body.ret.order.id)).statusCode).toBe(200);
      return 'ok';
    };
    const end = () => (s.db.prepare("SELECT end_at FROM shop_entitlements WHERE account_id = ? AND product_id = 'monthly_pass'").get(p.accountId) as { end_at: number }).end_at;
    const t0 = Date.now();
    // nothing to claim before buying
    expect((await s.claim(p)).body.ret.msg).toMatch(/ยังไม่มีบัตร/);
    expect(await buy()).toBe('ok');
    expect(Math.abs(end() - (t0 + 30 * DAY))).toBeLessThan(60_000);
    expect(await buy()).toBe('ok');
    expect(Math.abs(end() - (t0 + 60 * DAY))).toBeLessThan(60_000);
    expect(await buy()).toBe('ok');
    expect(Math.abs(end() - (t0 + 90 * DAY))).toBeLessThan(60_000);
    expect(await buy()).toMatch(/สูงสุด 90 วัน/);
    expect(Math.abs(end() - (t0 + 90 * DAY))).toBeLessThan(60_000);
    // today's claim: gold and the pass's consumables, once
    const before = p.server().res;
    const c1 = await s.claim(p);
    expect(c1.body.ok).toBe(true);
    const d = pass.daily as Record<string, number>;
    for (const [k, n] of Object.entries(d)) expect((p.server().res as unknown as Record<string, number>)[k]).toBe((before as unknown as Record<string, number>)[k] + n);
    const c2 = await s.claim(p);
    expect(c2.body.ok).toBe(false);
    expect(c2.body.ret.msg).toMatch(/06:00/);
    expect(p.server().res.gold).toBe(before.gold + d.gold);
    const led = ledgerRows(s.db, p.accountId).filter(l => l.cmd === 'shopClaim' && l.ok === 1);
    expect(led).toHaveLength(1);
    expect(led[0].note).toMatch(/shop pass claim order #\d+ day \d+/);
    expect(JSON.parse(led[0].res_after as string).res.gold).toBe(before.gold + d.gold);
    // the next game day it can be claimed again (the stored day moved back by one)
    s.db.prepare("UPDATE shop_entitlements SET last_claim_day = last_claim_day - 1 WHERE account_id = ? AND product_id = 'monthly_pass'").run(p.accountId);
    expect((await s.claim(p)).body.ok).toBe(true);
    expect(p.server().res.gold).toBe(before.gold + 2 * d.gold);
    expect(p.server().res.shards).toBe(before.shards);
    expect(p.server().res.crystals).toBe(before.crystals);
  });

  it('an ended pass cannot be claimed, and a pass bought after it ran out starts again from now', async () => {
    const s = await setup({ shopOpen: true });
    const admin = await s.admin();
    const p = await s.linked();
    const o = await s.order(p, 'monthly_pass');
    await s.testComplete(admin, o.id);
    s.db.prepare("UPDATE shop_entitlements SET end_at = ?, start_at = ? WHERE account_id = ?").run(Date.now() - 1000, Date.now() - 31 * DAY, p.accountId);
    expect((await s.claim(p)).body.ret.msg).toMatch(/หมดอายุ/);
    const o2 = await s.order(p, 'monthly_pass');
    await s.testComplete(admin, o2.id);
    const e = s.db.prepare('SELECT end_at FROM shop_entitlements WHERE account_id = ?').get(p.accountId) as { end_at: number };
    expect(Math.abs(e.end_at - (Date.now() + 30 * DAY))).toBeLessThan(60_000);
    expect((await s.claim(p)).body.ok).toBe(true);
  });
});

describe('refund', () => {
  it('marks the order refunded, ends the pass, records it, does not claw back, never goes negative', async () => {
    const s = await setup({ shopOpen: true });
    const admin = await s.admin();
    const p = await s.linked();
    const o = await s.order(p, 'monthly_pass');
    await s.testComplete(admin, o.id);
    expect((await s.claim(p)).body.ok).toBe(true);
    // the player spends everything the purchase gave
    const { edit } = await import('./helpers.js');
    edit(s.db, p.accountId, pr => { pr.res.gold = 0; pr.res.ore = 0; pr.res.expCrystals = 0; });
    await p.state();
    const r = await s.app.inject({ method: 'POST', url: `/api/v1/admin/shop/orders/${o.id}/refund`, headers: admin.h, payload: { reason: 'ทดสอบ' } });
    expect(r.statusCode).toBe(200);
    expect(r.json()).toMatchObject({ ok: true, order: { status: 'refunded' } });
    const res = p.server().res as unknown as Record<string, number>;
    for (const k of ['gold', 'ore', 'expCrystals']) expect(res[k]).toBe(0); // nothing taken back, nothing negative
    for (const v of Object.values(res)) expect(v).toBeGreaterThanOrEqual(0);
    const ent = s.db.prepare('SELECT end_at, revoked_at FROM shop_entitlements WHERE account_id = ?').get(p.accountId) as { end_at: number; revoked_at: number | null };
    expect(ent.end_at).toBeLessThanOrEqual(Date.now());
    expect(ent.revoked_at).toBeTruthy();
    expect(orderById(s.db, o.id)).toMatchObject({ status: 'refunded', marked_by: `admin:${admin.accountId}` });
    const row = ledgerRows(s.db, p.accountId).filter(l => l.cmd === 'shop:refund');
    expect(row).toHaveLength(1);
    expect(row[0].note).toMatch(/not taken back/);
    expect(s.db.prepare("SELECT COUNT(*) AS n FROM admin_log WHERE action = 'shop_refund'").get()).toEqual({ n: 1 });
    // the pass no longer claims; a second refund is a harmless repeat; a refunded order cannot be granted again
    s.db.prepare("UPDATE shop_entitlements SET last_claim_day = 0 WHERE account_id = ?").run(p.accountId);
    expect((await s.claim(p)).body.ok).toBe(false);
    expect((await s.app.inject({ method: 'POST', url: `/api/v1/admin/shop/orders/${o.id}/refund`, headers: admin.h, payload: {} })).json()).toMatchObject({ ok: true, already: true });
    expect((await s.testComplete(admin, o.id)).json()).toMatchObject({ ok: true, already: true, status: 'refunded' });
    expect(s.grantsOf(o.id)).toBe(1);
    expect(p.server().res.gold).toBe(0);
  });

  it('a stacked pass loses only the days of the refunded order; a pack stays used up', async () => {
    const s = await setup({ shopOpen: true });
    const admin = await s.admin();
    const p = await s.linked();
    const a = await s.order(p, 'monthly_pass'); await s.testComplete(admin, a.id);
    const b = await s.order(p, 'monthly_pass'); await s.testComplete(admin, b.id);
    expect(refundOrder(s.db, a.id, { by: 'admin:x' }).ok).toBe(true);
    const e = s.db.prepare('SELECT end_at FROM shop_entitlements WHERE account_id = ?').get(p.accountId) as { end_at: number };
    expect(Math.abs(e.end_at - (Date.now() + 30 * DAY))).toBeLessThan(60_000);
    const k = await s.order(p, 'starter_pack'); await s.testComplete(admin, k.id);
    expect(refundOrder(s.db, k.id, { by: 'admin:x' }).ok).toBe(true);
    await p.state();
    expect((await p.cmd('shopOrder', { product: 'starter_pack' })).body.ret.msg).toMatch(/ครั้งเดียว/);
    // only a granted (or paid-but-failed) order can be refunded
    const c = await s.order(p, 'monthly_pass');
    expect(refundOrder(s.db, c.id, { by: 'admin:x' }).ok).toBe(false);
    expect(cancelOrder(s.db, c.id, { by: 'admin:x' }).ok).toBe(true);
    expect(refundOrder(s.db, 424242, { by: 'admin:x' }).ok).toBe(false);
  });

  it('the admin list shows orders with status filters', async () => {
    const s = await setup({ shopOpen: true });
    const admin = await s.admin();
    const p = await s.linked();
    const o = await s.order(p, 'starter_pack');
    await s.testComplete(admin, o.id);
    await s.order(p, 'monthly_pass');
    const all = (await s.app.inject({ url: '/api/v1/admin/shop/orders', headers: admin.h })).json();
    expect(all.total).toBe(2);
    expect(all.rows[0]).toMatchObject({ product: 'monthly_pass', status: 'created', test: true });
    const granted = (await s.app.inject({ url: '/api/v1/admin/shop/orders?status=granted', headers: admin.h })).json();
    expect(granted.rows.map((r: { id: number }) => r.id)).toEqual([o.id]);
    expect(granted.rows[0].providerRef).toBe(`test-order-${o.id}`);
    expect(serverProfile(s.db, p.accountId).res.gold).toBeGreaterThan(0);
  });
});
