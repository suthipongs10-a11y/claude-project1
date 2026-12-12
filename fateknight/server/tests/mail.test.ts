import { afterEach, describe, expect, it } from 'vitest';
import { makeServer, ledgerRows } from './helpers.js';
import { mailHousekeeping, sendMail, MAIL } from '../src/mail.js';
import { ITEMS, RNG } from '../src/shared.js';

let close: (() => Promise<unknown>) | undefined;
afterEach(async () => { await close?.(); close = undefined; });
const setup = async () => { const s = await makeServer({}, { global: 100_000, cmdPerMin: 100_000 }); close = () => s.app.close(); return s; };
const DAY = 86_400_000;

describe('mailbox', () => {
  it('admin system mail with gold: a faucet in the ledger, claimed once into the profile', async () => {
    const s = await setup();
    const admin = await s.player();
    s.db.prepare('UPDATE accounts SET is_admin = 1 WHERE id = ?').run(admin.accountId);
    const pl = await s.player();
    const send = (body: Record<string, unknown>, h = admin.h) => s.app.inject({ method: 'POST', url: '/api/v1/admin/mail', headers: h, payload: body });
    // not an admin: refused
    expect((await send({ to: pl.accountId, title: 'x', body: 'y' }, pl.h)).statusCode).toBe(403);
    // summon currency may be attached by the team, but not a key outside the list
    expect((await send({ to: pl.accountId, title: 'x', body: 'y', res: { arenaTicket: 1 } })).statusCode).toBe(400);
    const r = await send({ to: pl.accountId, title: 'ชดเชยเซิร์ฟเวอร์ล่ม', body: 'ขออภัย', res: { gold: 500, ore: 3 } });
    expect(r.statusCode).toBe(201);
    expect(r.json().sent).toBe(1);
    const count = await s.app.inject({ url: '/api/v1/mail/count', headers: pl.h });
    expect(count.json()).toMatchObject({ unclaimed: 1, online: true });
    const box = (await s.app.inject({ url: '/api/v1/mail', headers: pl.h })).json();
    expect(box.mail).toHaveLength(1);
    expect(box.mail[0]).toMatchObject({ kind: 'system', title: 'ชดเชยเซิร์ฟเวอร์ล่ม', claimed: false, assets: { res: { gold: 500, ore: 3 } } });
    expect(box.mail[0].expiresAt - box.mail[0].ts).toBe(MAIL.days * DAY);
    const before = pl.server().res;
    const c = await pl.cmd('mailClaim', { id: box.mail[0].id });
    expect(c.body.ok).toBe(true);
    expect(c.body.delta.set.res.gold).toBe(before.gold + 500);
    expect(pl.server().res.ore).toBe(before.ore + 3);
    expect((await pl.cmd('mailClaim', { id: box.mail[0].id })).body.ok).toBe(false);
    expect(pl.server().res.gold).toBe(before.gold + 500);
    const faucet = JSON.parse((s.db.prepare("SELECT assets FROM faucets WHERE name = 'admin_mail'").get() as { assets: string }).assets);
    expect(faucet.res).toEqual({ gold: 500, ore: 3 });
    const led = ledgerRows(s.db, pl.accountId);
    expect(led.some(l => l.cmd === 'admin:mail' && String(l.note).includes('faucet'))).toBe(true);
    expect(led.filter(l => l.cmd === 'mailClaim' && l.ok === 1)).toHaveLength(1);
    expect(s.db.prepare("SELECT COUNT(*) AS n FROM admin_log WHERE action = 'mail'").get()).toEqual({ n: 1 });
  });

  it('mail to all online profiles; notices are read by opening the box; claim all', async () => {
    const s = await setup();
    const admin = await s.player();
    s.db.prepare('UPDATE accounts SET is_admin = 1 WHERE id = ?').run(admin.accountId);
    const a = await s.player(), b = await s.player();
    const noProfile = await s.guest();
    const r = await s.app.inject({ method: 'POST', url: '/api/v1/admin/mail', headers: admin.h, payload: { to: 'all', title: 'ประกาศ', body: 'ยินดีต้อนรับ' } });
    expect(r.json().sent).toBe(3); // the admin's own profile too, never a guest without one
    expect((await s.app.inject({ url: '/api/v1/mail', headers: s.auth(noProfile.token) })).statusCode).toBe(409);
    expect((await s.app.inject({ url: '/api/v1/mail/count', headers: a.h })).json()).toMatchObject({ unclaimed: 0, unread: 1 });
    await s.app.inject({ url: '/api/v1/mail', headers: a.h });
    expect((await s.app.inject({ url: '/api/v1/mail/count', headers: a.h })).json()).toMatchObject({ unclaimed: 0, unread: 0 });
    const now = Date.now();
    const it = ITEMS.rollItem(new RNG.Rng(RNG.seedState('m1')), 'i999', 5, 'normal');
    sendMail(s.db, b.accountId, { kind: 'market_bought', title: 'ซื้อสำเร็จ', body: '', assets: { res: {}, items: [it], stones: {}, rarityStones: { 4: 1 } } }, now);
    sendMail(s.db, b.accountId, { kind: 'market_sold', title: 'ขายได้', body: '', assets: { res: { gold: 95 }, items: [], stones: {}, rarityStones: {} } }, now);
    const n0 = b.server().items.length;
    const all = await b.cmd('mailClaimAll');
    expect(all.body.ok).toBe(true);
    expect(all.body.ret.claimed).toBe(2);
    const sp = b.server();
    expect(sp.items).toHaveLength(n0 + 1);
    expect(sp.rarityStones?.[4]).toBe(1);
    expect(new Set(sp.items.map(i => i.id)).size).toBe(sp.items.length);
    expect((await b.cmd('mailClaimAll')).body.ok).toBe(false);
  });

  it('expired mail: attachments go to a sink with a ledger line, never vanish; the claim is refused', async () => {
    const s = await setup();
    const pl = await s.player();
    const t0 = Date.now() - (MAIL.days + 1) * DAY;
    const id = sendMail(s.db, pl.accountId, { kind: 'market_returned', title: 'คืนของ', body: '', assets: { res: { ore: 7 }, items: [], stones: {}, rarityStones: {} } }, t0);
    expect((await pl.cmd('mailClaim', { id })).body.ok).toBe(false);
    expect(mailHousekeeping(s.db, Date.now())).toBe(1);
    const sink = JSON.parse((s.db.prepare("SELECT assets FROM sinks WHERE name = 'mail_expired'").get() as { assets: string }).assets);
    expect(sink.res).toEqual({ ore: 7 });
    expect(ledgerRows(s.db, pl.accountId).some(l => l.cmd === 'mail_expire' && String(l.note).includes('แร่ 7'))).toBe(true);
    expect(mailHousekeeping(s.db, Date.now())).toBe(0);
    expect((await s.app.inject({ url: '/api/v1/mail', headers: pl.h })).json().mail).toHaveLength(0);
  });
});
