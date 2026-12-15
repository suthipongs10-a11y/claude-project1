import { afterEach, describe, expect, it } from 'vitest';
import { makeServer, ledgerRows, signalsOf } from './helpers.js';
import { redeemCoupon, createCoupon, NO_CODE, USED_CODE, normaliseCode } from '../src/coupons.js';
import { retention, suspects } from '../src/adminPanel.js';
import { A } from '../src/shared.js';

let close: (() => Promise<unknown>) | undefined;
afterEach(async () => { await close?.(); close = undefined; });
const setup = async () => { const s = await makeServer({}, { global: 100_000, cmdPerMin: 100_000 }); close = () => s.app.close(); return s; };
const DAY = 86_400_000;
type S = Awaited<ReturnType<typeof setup>>;

async function adminOf(s: S) {
  const a = await s.player({ ip: '10.9.9.9' });
  s.db.prepare('UPDATE accounts SET is_admin = 1 WHERE id = ?').run(a.accountId);
  return a;
}
const post = (s: S, h: Record<string, string>, url: string, payload: unknown = {}, ip?: string) =>
  s.app.inject({ method: 'POST', url, headers: ip ? { ...h, 'x-real-ip': ip } : h, payload: payload as never });
const mk = (s: S, admin: { h: Record<string, string> }, o: Record<string, unknown> = {}) =>
  post(s, admin.h, '/api/v1/admin/coupons', { code: 'WELCOME1', title: 'ของขวัญต้อนรับ', body: 'ขอบคุณที่เล่น', res: { gold: 300, ore: 2 }, ...o });

describe('admin routes are admin only', () => {
  it('a player gets 403 and a stranger 401 on every new route', async () => {
    const s = await setup();
    const pl = await s.player();
    const gets = ['/api/v1/admin/coupons', '/api/v1/admin/coupons/1/redeems', '/api/v1/admin/suspects', '/api/v1/admin/status', '/api/v1/admin/retention'];
    const posts = ['/api/v1/admin/coupons', '/api/v1/admin/coupons/1/enable', '/api/v1/admin/coupons/1/disable', `/api/v1/admin/ip/${'a'.repeat(32)}/ban`,
      `/api/v1/admin/ip/${'a'.repeat(32)}/unban`, `/api/v1/admin/accounts/${pl.accountId}/clear-name`];
    for (const u of gets) {
      expect((await s.app.inject({ url: u, headers: pl.h })).statusCode, u).toBe(403);
      expect((await s.app.inject({ url: u })).statusCode, u).toBe(401);
    }
    for (const u of posts) {
      expect((await post(s, pl.h, u, { title: 'x', res: { gold: 1 } })).statusCode, u).toBe(403);
      expect((await s.app.inject({ method: 'POST', url: u, payload: { title: 'x', res: { gold: 1 } } })).statusCode, u).toBe(401);
    }
    expect(s.db.prepare('SELECT COUNT(*) AS n FROM coupons').get()).toEqual({ n: 0 });
    expect(s.db.prepare('SELECT COUNT(*) AS n FROM ip_bans').get()).toEqual({ n: 0 });
  });
});

describe('coupons', () => {
  it('validates what the admin makes, and logs it', async () => {
    const s = await setup();
    const admin = await adminOf(s);
    expect((await mk(s, admin, { code: 'ab' })).statusCode).toBe(400);
    expect((await mk(s, admin, { code: 'bad code!' })).statusCode).toBe(400);
    expect((await mk(s, admin, { res: { arenaTicket: 1 } })).statusCode).toBe(400); // not in ADMIN_MAIL_RES
    expect((await mk(s, admin, { res: {} })).statusCode).toBe(400);
    expect((await mk(s, admin, { startsAt: 2000, expiresAt: 1000 })).statusCode).toBe(400);
    expect((await mk(s, admin, { maxUses: -1 })).statusCode).toBe(400);
    const ok = await mk(s, admin, { code: 'wel-come1' }); // typing aids are dropped, stored upper-case
    expect(ok.statusCode).toBe(201);
    expect(ok.json().coupon).toMatchObject({ code: 'WELCOME1', used: 0, enabled: true, maxUses: 0, res: { gold: 300, ore: 2 } });
    expect((await mk(s, admin, { code: 'welcome1' })).statusCode).toBe(400); // same code, any case
    const auto = (await mk(s, admin, { code: '' })).json().coupon;
    expect(auto.code).toMatch(/^[A-Z0-9]{10}$/);
    expect((await s.app.inject({ url: '/api/v1/admin/coupons', headers: admin.h })).json().rows).toHaveLength(2);
    const id = ok.json().coupon.id;
    expect((await post(s, admin.h, `/api/v1/admin/coupons/${id}/disable`)).json().enabled).toBe(false);
    expect((await post(s, admin.h, `/api/v1/admin/coupons/${id}/enable`)).json().enabled).toBe(true);
    expect((await post(s, admin.h, '/api/v1/admin/coupons/999/enable')).statusCode).toBe(404);
    const log = s.db.prepare("SELECT action FROM admin_log WHERE action LIKE 'coupon_%' ORDER BY id").pluck().all();
    expect(log).toEqual(['coupon_create', 'coupon_create', 'coupon_disable', 'coupon_enable']);
  });

  it('redeem: reward arrives as system mail, claimed once; ledger + faucet book; the same account cannot redeem twice', async () => {
    const s = await setup();
    const admin = await adminOf(s);
    await mk(s, admin);
    const pl = await s.player({ ip: '10.1.1.1' });
    const redeem = (code: string, ip = '10.1.1.1') => post(s, pl.h, '/api/v1/coupon/redeem', { code }, ip);
    const r = await redeem(' welcome-1 ');
    expect(r.statusCode).toBe(200);
    expect(r.json()).toMatchObject({ ok: true, title: 'ของขวัญต้อนรับ' });
    const box = (await s.app.inject({ url: '/api/v1/mail', headers: pl.h })).json().mail;
    expect(box).toHaveLength(1);
    expect(box[0]).toMatchObject({ kind: 'system', title: 'ของขวัญต้อนรับ', claimed: false, assets: { res: { gold: 300, ore: 2 } } });
    const before = pl.server().res;
    expect((await pl.cmd('mailClaim', { id: box[0].id })).body.ok).toBe(true);
    expect(pl.server().res.gold).toBe(before.gold + 300);
    expect(pl.server().res.ore).toBe(before.ore + 2);
    const faucet = JSON.parse((s.db.prepare("SELECT assets FROM faucets WHERE name = 'coupon'").get() as { assets: string }).assets);
    expect(faucet.res).toEqual({ gold: 300, ore: 2 });
    expect(ledgerRows(s.db, pl.accountId).some(l => l.cmd === 'coupon:redeem' && String(l.note).includes('faucet coupon'))).toBe(true);
    const again = await redeem('WELCOME1');
    expect(again.statusCode).toBe(409);
    expect(again.json().message).toBe(USED_CODE);
    expect(s.db.prepare('SELECT used FROM coupons').get()).toEqual({ used: 1 });
    expect(s.db.prepare('SELECT COUNT(*) AS n FROM mail WHERE account_id = ?').get(pl.accountId)).toEqual({ n: 1 });
    const who = (await s.app.inject({ url: '/api/v1/admin/coupons/1/redeems', headers: admin.h })).json().rows;
    expect(who).toHaveLength(1);
    expect(who[0].account).toBe(pl.accountId);
    // a guest without an online profile gets nothing and does not use up a use
    const g = await s.guest('10.1.1.2');
    const rg = await post(s, s.auth(g.token), '/api/v1/coupon/redeem', { code: 'WELCOME1' }, '10.1.1.2');
    expect(rg.statusCode).toBe(409);
    expect(s.db.prepare('SELECT used FROM coupons').get()).toEqual({ used: 1 });
  });

  it('every failure says the same thing: unknown, off, not started, expired, used up, too old an account', async () => {
    const s = await setup();
    const a = await s.player(), old = await s.player();
    const now = 1_800_000_000_000;
    const mkc = (code: string, o: Record<string, unknown> = {}) => createCoupon(s.db, 'admin', { code, title: 't', res: { gold: 1 }, ...o } as never, now);
    mkc('OFFCODE', { enabled: false });
    mkc('FUTURE1', { startsAt: now + 1000 });
    mkc('EXPIRED', { expiresAt: now - 1 });
    mkc('FRESHONLY', { newAccountsDays: 7 });
    mkc('LIVE1', { startsAt: now - 1000, expiresAt: now + 1000 });
    mkc('ONEUSE', { maxUses: 1 });
    const acc = (id: string, created: number) => ({ id, created_at: created });
    const fail = (code: string, who = acc(a.accountId, now)) => { const r = redeemCoupon(s.db, who, null, code, now); expect(r.ok, code).toBe(false); return r.ok ? '' : r.message; };
    for (const c of ['NOSUCH', 'OFFCODE', 'FUTURE1', 'EXPIRED', '!!', '']) expect(fail(c), c).toBe(NO_CODE);
    expect(redeemCoupon(s.db, acc(a.accountId, now), null, 'LIVE1', now).ok).toBe(true); // inside its window
    // account age: a 3-day-old account may, a 30-day-old one may not
    expect(redeemCoupon(s.db, acc(a.accountId, now - 3 * DAY), null, 'FRESHONLY', now).ok).toBe(true);
    expect(fail('FRESHONLY', acc(old.accountId, now - 30 * DAY))).toBe(NO_CODE);
    // used up: one account takes the only use, the other is told the generic message
    expect(redeemCoupon(s.db, acc(a.accountId, now), null, 'ONEUSE', now).ok).toBe(true);
    expect(fail('ONEUSE', acc(old.accountId, now))).toBe(NO_CODE);
    expect(s.db.prepare("SELECT used FROM coupons WHERE code = 'ONEUSE'").get()).toEqual({ used: 1 });
    expect(normaliseCode(' ab-c d ')).toBe('ABCD');
  });

  it('unlimited coupon: many accounts, each once; max_uses 3 stops at 3', async () => {
    const s = await setup();
    const admin = await adminOf(s);
    await mk(s, admin, { code: 'THREEUSES', maxUses: 3 });
    const ps = [];
    for (let i = 0; i < 5; i++) ps.push(await s.player({ ip: `10.2.0.${i + 1}` }));
    const codes: number[] = [];
    for (let i = 0; i < ps.length; i++) codes.push((await post(s, ps[i].h, '/api/v1/coupon/redeem', { code: 'THREEUSES' }, `10.2.0.${i + 1}`)).statusCode);
    expect(codes).toEqual([200, 200, 200, 400, 400]);
    expect(s.db.prepare('SELECT used FROM coupons').get()).toEqual({ used: 3 });
    expect(s.db.prepare('SELECT COUNT(*) AS n FROM coupon_redeems').get()).toEqual({ n: 3 });
  });

  it('concurrency: two accounts racing for the last use, one wins; one account twice, one wins', async () => {
    const s = await setup();
    const admin = await adminOf(s);
    await mk(s, admin, { code: 'LASTONE', maxUses: 1 });
    await mk(s, admin, { code: 'EVERYONE' });
    const a = await s.player({ ip: '10.3.0.1' }), b = await s.player({ ip: '10.3.0.2' });
    const go = (p: typeof a, code: string, ip: string) => post(s, p.h, '/api/v1/coupon/redeem', { code }, ip);
    const race = await Promise.all([go(a, 'LASTONE', '10.3.0.1'), go(b, 'LASTONE', '10.3.0.2')]);
    expect(race.map(r => r.statusCode).sort()).toEqual([200, 400]);
    expect(s.db.prepare("SELECT used FROM coupons WHERE code = 'LASTONE'").get()).toEqual({ used: 1 });
    expect(s.db.prepare('SELECT COUNT(*) AS n FROM mail WHERE ref = ?').get('coupon:1')).toEqual({ n: 1 });
    const same = await Promise.all([go(a, 'EVERYONE', '10.3.0.1'), go(a, 'EVERYONE', '10.3.0.1'), go(a, 'EVERYONE', '10.3.0.1')]);
    expect(same.map(r => r.statusCode).sort()).toEqual([200, 409, 409]);
    expect(s.db.prepare("SELECT used FROM coupons WHERE code = 'EVERYONE'").get()).toEqual({ used: 1 });
    expect(JSON.parse((s.db.prepare("SELECT assets FROM faucets WHERE name = 'coupon'").get() as { assets: string }).assets).res.gold).toBe(600); // 2 coupons x 300, not more
  });

  it('rate limits: 5 tries a minute per account and per IP, and wrong codes leave a coupon_guess signal', async () => {
    const s = await setup();
    const a = await s.player({ ip: '10.4.0.1' });
    const wrong = (p: typeof a, ip: string) => post(s, p.h, '/api/v1/coupon/redeem', { code: 'WRONGCODE' }, ip);
    for (let i = 0; i < 5; i++) expect((await wrong(a, '10.4.0.1')).statusCode).toBe(400);
    expect((await wrong(a, '10.4.0.1')).statusCode).toBe(429); // the IP's limit and the account's both say stop
    expect(signalsOf(s.db, a.accountId, 'coupon_guess')).toHaveLength(1);
    // the account limit holds even from a new address
    const r = await wrong(a, '10.4.0.77');
    expect(r.statusCode).toBe(429);
    expect(r.json().message).toContain('บ่อยเกินไป');
    // another account on another IP is not affected
    const b = await s.player({ ip: '10.4.0.2' });
    expect((await wrong(b, '10.4.0.2')).statusCode).toBe(400);
    // the IP limit alone: five different accounts behind one address, the sixth try is refused
    const ps = [];
    for (let i = 0; i < 6; i++) ps.push(await s.player({ ip: `10.4.1.${i + 1}` }));
    const sts: number[] = [];
    for (const p of ps) sts.push((await wrong(p, '10.4.5.5')).statusCode);
    expect(sts).toEqual([400, 400, 400, 400, 400, 429]);
  });

  it('a banned account cannot redeem', async () => {
    const s = await setup();
    const admin = await adminOf(s);
    await mk(s, admin);
    const p = await s.player({ ip: '10.5.0.1' });
    s.db.prepare('UPDATE accounts SET banned = 1 WHERE id = ?').run(p.accountId);
    expect((await post(s, p.h, '/api/v1/coupon/redeem', { code: 'WELCOME1' }, '10.5.0.1')).statusCode).toBe(403);
  });
});

describe('gear attached to system mail and coupons', () => {
  it('admin mail: each recipient gets a freshly rolled item of the asked tier, quality and slot; claimed into the profile', async () => {
    const s = await setup();
    const admin = await adminOf(s);
    const a = await s.player({ ip: '10.3.0.1' }), b = await s.player({ ip: '10.3.0.2' });
    const bad = (items: unknown) => post(s, admin.h, '/api/v1/admin/mail', { to: a.accountId, title: 't', body: '', items });
    expect((await bad([{ floor: 0, quality: 1 }])).statusCode).toBe(400);
    expect((await bad([{ floor: 10, quality: 6 }])).statusCode).toBe(400);
    expect((await bad([{ floor: 10, quality: 1, slot: 'wings' }])).statusCode).toBe(400);
    expect((await bad(Array.from({ length: 6 }, () => ({ floor: 10, quality: 1 })))).statusCode).toBe(400);
    expect((await post(s, a.h, '/api/v1/admin/mail', { to: a.accountId, title: 't', body: '', items: [{ floor: 10, quality: 1 }] })).statusCode).toBe(403);
    const r = await post(s, admin.h, '/api/v1/admin/mail', { to: 'all', title: 'ของขวัญ', body: '', res: { gold: 10 }, items: [{ floor: 35, quality: 3, slot: 'ring' }, { floor: 12, quality: 0 }] });
    expect(r.statusCode).toBe(201);
    const names: string[] = [];
    for (const pl of [a, b]) {
      const box = (await s.app.inject({ url: '/api/v1/mail', headers: pl.h })).json().mail;
      expect(box).toHaveLength(1);
      const its = box[0].assets.items;
      expect(its).toHaveLength(2);
      expect(its[0]).toMatchObject({ slot: 'ring', tier: 4, quality: 3 });
      expect(its[1]).toMatchObject({ tier: 2, quality: 0 });
      names.push(JSON.stringify(its.map((i: { affixes: unknown }) => i.affixes)));
      const n0 = pl.server().items.length;
      expect((await pl.cmd('mailClaim', { id: box[0].id })).body.ok).toBe(true);
      const mine = pl.server().items;
      expect(mine.length).toBe(n0 + 2);
      expect(new Set(mine.map(i => i.id)).size).toBe(mine.length); // fresh ids of the profile
      expect(mine.some(i => i.slot === 'ring' && i.tier === 4 && i.quality === 3)).toBe(true);
    }
    expect(names[0]).not.toBe(names[1]); // each recipient has their own roll
    const faucet = JSON.parse((s.db.prepare("SELECT assets FROM faucets WHERE name = 'admin_mail'").get() as { assets: string }).assets);
    expect(faucet.items).toBeGreaterThanOrEqual(4);
    expect(ledgerRows(s.db, a.accountId).some(l => l.cmd === 'admin:mail' && String(l.note).includes('items'))).toBe(true);
  });
  it('coupon: gear only is allowed, and the redeemer gets the item', async () => {
    const s = await setup();
    const admin = await adminOf(s);
    const made = await post(s, admin.h, '/api/v1/admin/coupons', { code: 'GEAR01', title: 'ดาบของขวัญ', items: [{ floor: 20, quality: 2, slot: 'main' }], res: {}, maxUses: 1 });
    expect(made.statusCode).toBe(201);
    expect(made.json().coupon.items).toEqual([{ floor: 20, quality: 2, slot: 'main' }]);
    const pl = await s.player({ ip: '10.3.1.1' });
    expect((await post(s, pl.h, '/api/v1/coupon/redeem', { code: 'gear01' }, '10.3.1.1')).statusCode).toBe(200);
    const box = (await s.app.inject({ url: '/api/v1/mail', headers: pl.h })).json().mail;
    expect(box[0].assets.items[0]).toMatchObject({ slot: 'main', tier: 2, quality: 2 });
    expect((await pl.cmd('mailClaim', { id: box[0].id })).body.ok).toBe(true);
    expect(pl.server().items.some(i => i.slot === 'main' && i.tier === 2 && i.quality === 2)).toBe(true);
  });
});

describe('suspicious tab', () => {
  it('lists IP groups of 3+ accounts, bans and unbans the hash, never an admin\'s own', async () => {
    const s = await setup();
    const admin = await adminOf(s);
    for (let i = 0; i < 3; i++) await s.guest('10.6.0.1');
    await s.guest('10.6.0.2'); await s.guest('10.6.0.2'); // only two: not listed
    const hash = (s.db.prepare("SELECT ip_hash FROM accounts GROUP BY ip_hash HAVING COUNT(*) = 3").get() as { ip_hash: string }).ip_hash;
    s.db.prepare("UPDATE accounts SET banned = 1 WHERE id = (SELECT id FROM accounts WHERE ip_hash = ? LIMIT 1)").run(hash);
    const r = (await s.app.inject({ url: '/api/v1/admin/suspects', headers: admin.h })).json();
    expect(r.groups).toHaveLength(1);
    expect(r.groups[0]).toMatchObject({ ipHash: hash, accounts: 3, banned: 1, ipBanned: false });
    expect(r.groups[0].list).toHaveLength(3);
    expect(JSON.stringify(r)).not.toContain('10.6.0.1'); // only hashes
    expect((await post(s, admin.h, '/api/v1/admin/ip/not-a-hash/ban', { reason: 'x' })).statusCode).toBe(400);
    expect((await post(s, admin.h, `/api/v1/admin/ip/${hash.toUpperCase()}/ban`, { reason: 'x' })).statusCode).toBe(400);
    const own = s.db.prepare('SELECT ip_hash FROM accounts WHERE id = ?').get(admin.accountId) as { ip_hash: string };
    expect((await post(s, admin.h, `/api/v1/admin/ip/${own.ip_hash}/ban`, {}, '10.9.9.9')).statusCode).toBe(400);
    expect((await post(s, admin.h, `/api/v1/admin/ip/${hash}/ban`, { reason: 'ฟาร์มหลายไอดี' })).statusCode).toBe(200);
    expect((await s.app.inject({ url: '/api/v1/admin/suspects', headers: admin.h })).json().groups[0].ipBanned).toBe(true);
    expect((await s.app.inject({ method: 'POST', url: '/api/v1/auth/guest', headers: { 'x-real-ip': '10.6.0.1' } })).statusCode).toBe(403);
    expect((await post(s, admin.h, `/api/v1/admin/ip/${hash}/unban`)).json()).toMatchObject({ banned: false, existed: true });
    expect((await s.app.inject({ method: 'POST', url: '/api/v1/auth/guest', headers: { 'x-real-ip': '10.6.0.1' } })).statusCode).toBe(201);
    expect(s.db.prepare("SELECT action FROM admin_log WHERE action LIKE 'ip_%' ORDER BY id").pluck().all()).toEqual(['ip_ban', 'ip_unban']);
  });

  it('ranks accounts by signals in 24 h and 7 d with the count per kind', async () => {
    const s = await setup();
    const a = await s.guest(), b = await s.guest(), c = await s.guest();
    const now = Date.now();
    const ins = s.db.prepare('INSERT INTO signals (ts, account_id, kind) VALUES (?, ?, ?)');
    for (let i = 0; i < 3; i++) ins.run(now - 1000 * i, a.accountId, 'market_pair');
    ins.run(now - 2000, a.accountId, 'farm_heavy');
    for (let i = 0; i < 6; i++) ins.run(now - 3 * DAY - i, b.accountId, 'battle_too_fast'); // old: 7 d only
    ins.run(now - 1000, b.accountId, 'farm_heavy');
    ins.run(now - 9 * DAY, c.accountId, 'farm_heavy');   // outside both windows
    const r = suspects(s.db, now);
    expect(r.accounts.map(x => x.id)).toEqual([a.accountId, b.accountId]);
    expect(r.accounts[0]).toMatchObject({ n24: 4, n7: 4, kinds: { market_pair: { n24: 3, n7: 3 }, farm_heavy: { n24: 1, n7: 1 } } });
    expect(r.accounts[1]).toMatchObject({ n24: 1, n7: 7, kinds: { battle_too_fast: { n24: 0, n7: 6 } } });
  });
});

describe('account detail and clear-name', () => {
  it('shows resources, floor, name, recent signals and ledger; clearing the name lets the player choose again', async () => {
    const s = await setup();
    const admin = await adminOf(s);
    const p = await s.player({ ip: '10.7.0.1' });
    const q = await s.player({ ip: '10.7.0.1' });
    expect((await post(s, p.h, '/api/v1/profile/name', { name: 'ผู้กล้าหนึ่ง' })).statusCode).toBe(200);
    s.db.prepare('INSERT INTO arena_players (account_id, pub, name, rating, season, day, week, created_at, updated_at) VALUES (?, ?, ?, 1000, 1, 0, 0, 1, 1)').run(p.accountId, 'p:testpub', 'ผู้กล้าหนึ่ง');
    s.db.prepare('INSERT INTO signals (ts, account_id, kind, detail) VALUES (?, ?, ?, ?)').run(Date.now(), p.accountId, 'farm_heavy', '{"n":301}');
    const d = (await s.app.inject({ url: `/api/v1/admin/accounts/${p.accountId}`, headers: admin.h })).json();
    expect(d.displayName).toBe('ผู้กล้าหนึ่ง');
    expect(d.name).toBe('ผู้กล้าหนึ่ง');
    expect(d.resources.gold).toBe(p.server().res.gold);
    expect(d.highestFloor).toBe(0);
    expect(d.account.ip_hash).toMatch(/^[0-9a-f]{32}$/);
    expect(d.sameIp.map((x: { id: string }) => x.id)).toEqual([q.accountId]);
    expect(d.recentSignals).toHaveLength(1);
    expect(Array.isArray(d.recentLedger)).toBe(true);
    // clear
    const r = await post(s, admin.h, `/api/v1/admin/accounts/${p.accountId}/clear-name`);
    expect(r.statusCode).toBe(200);
    expect(r.json().was).toBe('ผู้กล้าหนึ่ง');
    const row = s.db.prepare('SELECT display_name, name_key, name_set_at FROM accounts WHERE id = ?').get(p.accountId);
    expect(row).toEqual({ display_name: null, name_key: null, name_set_at: null });
    const arena = (s.db.prepare('SELECT name FROM arena_players WHERE account_id = ?').get(p.accountId) as { name: string }).name;
    expect(arena).toBe(A.arenaName('p:testpub'));
    expect(r.json().name).toBe(arena);
    expect((await post(s, admin.h, `/api/v1/admin/accounts/${p.accountId}/clear-name`)).statusCode).toBe(400); // nothing to clear
    expect((await s.app.inject({ url: '/api/v1/profile', headers: p.h })).json().canRename).toBe(true);
    // the freed name can be taken, by the same player again
    expect((await post(s, q.h, '/api/v1/profile/name', { name: 'ผู้กล้าหนึ่ง' })).statusCode).toBe(200);
    expect((await post(s, p.h, '/api/v1/profile/name', { name: 'ผู้กล้าสอง' })).statusCode).toBe(200);
    expect((await post(s, admin.h, '/api/v1/admin/accounts/a_nope12345/clear-name')).statusCode).toBe(404);
    expect(s.db.prepare("SELECT target, detail FROM admin_log WHERE action = 'clear_name'").all()).toEqual([{ target: p.accountId, detail: '{"was":"ผู้กล้าหนึ่ง"}' }]);
  });
});

describe('server status', () => {
  it('has the documented shape and no secrets', async () => {
    const s = await setup();
    const admin = await adminOf(s);
    const r = (await s.app.inject({ url: '/api/v1/admin/status', headers: admin.h })).json();
    expect(r).toMatchObject({ node: process.version, db: { schemaVersion: 24 }, verify: { workers: 0 } });
    expect(Object.keys(r).sort()).toEqual(expect.arrayContaining(['uptimeS', 'memory', 'db', 'verify', 'signals24h', 'online5m', 'presence', 'activeToday', 'version', 'node']));
    expect(r.memory.rss).toBeGreaterThan(0);
    expect(r.db.pageCount).toBeGreaterThan(0);
    expect(r.db).toHaveProperty('freePages');
    expect(r.activeToday).toBeGreaterThanOrEqual(1); // the admin's own request
    expect(r.backup).toBeUndefined();               // test config: no backup dir is looked at
    const text = JSON.stringify(r);
    expect(text).not.toContain(s.cfg.secret);
    expect(text).not.toMatch(/SERVER_SECRET|process\.env/);
    s.db.prepare('INSERT INTO signals (ts, account_id, kind) VALUES (?, ?, ?)').run(Date.now(), admin.accountId, 'farm_heavy');
    expect((await s.app.inject({ url: '/api/v1/admin/status', headers: admin.h })).json().signals24h).toEqual({ farm_heavy: 1 });
  });
});

describe('returning players', () => {
  it('writes one activity row per account per game day from authenticated requests', async () => {
    const s = await setup();
    const p = await s.player();
    for (let i = 0; i < 4; i++) await s.app.inject({ url: '/api/v1/me', headers: p.h });
    const rows = s.db.prepare('SELECT day FROM activity_days WHERE account_id = ?').all(p.accountId) as { day: number }[];
    expect(rows).toEqual([{ day: A.arenaDay(Date.now()) }]);
    expect(s.db.prepare('SELECT COUNT(*) AS n FROM activity_days').get()).toEqual({ n: 1 });
  });

  it('DAU, cohort returns on day 1/3/7/14 and the regulars, with exact maths', async () => {
    const s = await setup();
    const now = Date.UTC(2026, 11, 20, 12, 0, 0); // a fixed "now"
    const today = A.arenaDay(now);
    const at = (day: number) => day * DAY - 3_600_000 + 12 * 3_600_000; // midday of an arena day
    const acc = (id: string, createdDay: number) => s.db.prepare('INSERT INTO accounts (id, kind, created_at, last_seen) VALUES (?, ?, ?, ?)').run(id, 'guest', at(createdDay), at(createdDay));
    const act = (id: string, ...days: number[]) => { for (const d of days) s.db.prepare('INSERT INTO activity_days (account_id, day) VALUES (?, ?)').run(id, d); };
    // cohort of today-10: five accounts
    const c = today - 10;
    for (const n of ['a_c1xx', 'a_c2xx', 'a_c3xx', 'a_c4xx', 'a_c5xx']) acc(n, c);
    act('a_c1xx', c, c + 1, c + 3, c + 7, c + 10);   // back on day 1, 3, 7
    act('a_c2xx', c, c + 1);                          // day 1 only
    act('a_c3xx', c, c + 2, c + 4);                   // days 2 and 4 are not 1/3/7/14
    act('a_c4xx', c, c + 3);                          // day 3
    // a_c5xx never came
    // cohort of today-1: day 1 has not happened yet for them? it has (today); day 3+ is unknown
    acc('a_d1xx', today - 1); acc('a_d2xx', today - 1);
    act('a_d1xx', today - 1, today);
    // an old account (before the window) active this week, three days: a regular
    acc('a_oldxx', today - 60);
    act('a_oldxx', today, today - 2, today - 4, today - 20);
    s.db.prepare("INSERT INTO profiles (account_id, rev, data, origin, created_at, updated_at, highest_floor) VALUES ('a_oldxx', 1, '{}', 'new', 1, 1, 42)").run();
    const r = retention(s.db, now, 14);
    expect(r.today).toBe(today);
    expect(r.dau).toHaveLength(14);
    expect(r.dau[13]).toMatchObject({ day: today, n: 3 });                // a_c1xx (day 10), a_d1xx, a_oldxx
    const dauOf = (d: number) => r.dau.find(x => x.day === d)!.n;
    expect(dauOf(today - 10)).toBe(4);                                    // the cohort's signup day (c5 never came)
    expect(dauOf(today - 9)).toBe(2);                                     // c1, c2
    expect(dauOf(today - 1)).toBe(1);                                     // a_d1xx
    const co = (d: number) => r.cohorts.find(x => x.day === d)!;
    expect(co(c)).toMatchObject({ size: 5, d1: 2, d3: 2, d7: 1, d14: null }); // c+14 is in the future
    expect(co(today - 1)).toMatchObject({ size: 2, d1: 1, d3: null, d7: null, d14: null });
    expect(r.regulars).toEqual([{ id: 'a_oldxx', name: expect.any(String), days: 3, lastDate: r.date, floor: 42 }]);
    // the route, same numbers (its own clock: only the shape and parameter limits)
    const admin = await adminOf(s);
    const rr = await s.app.inject({ url: '/api/v1/admin/retention?days=7', headers: admin.h });
    expect(rr.statusCode).toBe(200);
    expect(rr.json().dau).toHaveLength(7);
    expect((await s.app.inject({ url: '/api/v1/admin/retention?days=500', headers: admin.h })).statusCode).toBe(400);
  });
});
