import { afterEach, describe, expect, it } from 'vitest';
import { edit, makeServer } from './helpers.js';
import { GUARD } from '../src/guard.js';
import { feeOf } from '../src/econ.js';
import { writeLedger } from '../src/ledger.js';
import type { Profile } from '../src/shared.js';

let close: (() => Promise<unknown>) | undefined;
afterEach(async () => { await close?.(); close = undefined; });
const setup = async () => { const s = await makeServer({}, { global: 100_000, cmdPerMin: 100_000 }); close = () => s.app.close(); return s; };
type S = Awaited<ReturnType<typeof setup>>;
const rich = (p: Profile) => { p.res.gold = 100_000; p.res.ore = 100; };
const trust = (s: S, acc: string) => s.db.prepare('INSERT OR IGNORE INTO econ_gate (account_id, passed_at) VALUES (?, 0)').run(acc);
const H = 3_600_000;

describe('the trade gate (real progress before moving value)', () => {
  it('a fresh account cannot list or buy; age + floor + server-verified battles open it, and the pass is remembered', async () => {
    const s = await setup();
    const a = await s.player({ profile: rich }), b = await s.player({ profile: rich });
    trust(s, b.accountId);
    const sell = () => a.cmd('marketSell', { kind: 'res', key: 'ore', qty: 1, price: 10 });
    let r = await sell();
    expect(r.body.ok).toBe(false);
    expect(r.body.msg).toContain(`${GUARD.gate.ageHours} ชม.`);
    expect(r.body.msg).toContain(`ชั้น ${GUARD.gate.floor}`);
    expect(r.body.msg).toContain(`${GUARD.gate.battles} ครั้ง`);
    const g0 = (await s.app.inject({ url: '/api/v1/market/listings', headers: a.h })).json().guard;
    expect(g0.gate.ok).toBe(false);
    expect(g0.gate.missing).toHaveLength(3);
    // an old account with a high floor (an imported / edited save could claim any floor) but no battles on the server
    s.db.prepare('UPDATE accounts SET created_at = ? WHERE id = ?').run(Date.now() - 25 * H, a.accountId);
    edit(s.db, a.accountId, p => { p.stats.highestFloor = 50; });
    await a.state();
    r = await sell();
    expect(r.body.ok).toBe(false);
    expect(r.body.msg).toContain('สู้ในหอคอยบนเซิร์ฟเวอร์');
    expect(r.body.msg).not.toContain('อายุ');
    for (let i = 0; i < GUARD.gate.battles; i++) writeLedger(s.db, { account: a.accountId, cmd: 'battleFinish', ok: true });
    r = await sell();
    expect(r.body.ok).toBe(true);
    expect(s.db.prepare('SELECT 1 FROM econ_gate WHERE account_id = ?').get(a.accountId)).toBeTruthy();
    expect((await s.app.inject({ url: '/api/v1/market/mine', headers: a.h })).json().guard.gate.ok).toBe(true);
    // a fresh buyer is gated too
    const c = await s.player({ profile: rich });
    const lid = r.body.ret.listing;
    const rc = await c.cmd('marketBuy', { id: lid, qty: 1 });
    expect(rc.body.ok).toBe(false);
    expect(rc.body.msg).toContain('ยังใช้ตลาด');
    expect((await b.cmd('marketBuy', { id: lid, qty: 1 })).body.ok).toBe(true);
  });
  it('the floor counts too: an old account with battles but a low floor is refused', async () => {
    const s = await setup();
    const a = await s.player({ profile: p => { rich(p); p.stats.highestFloor = GUARD.gate.floor - 1; } });
    s.db.prepare('UPDATE accounts SET created_at = ? WHERE id = ?').run(Date.now() - 48 * H, a.accountId);
    for (let i = 0; i < GUARD.gate.battles; i++) writeLedger(s.db, { account: a.accountId, cmd: 'battleFinish', ok: true });
    const r = await a.cmd('marketSell', { kind: 'res', key: 'ore', qty: 1, price: 10 });
    expect(r.body.ok).toBe(false);
    expect(r.body.msg).toContain(`ชั้น ${GUARD.gate.floor}`);
  });
});

describe('daily caps (rolling 24 h)', () => {
  it('Gold received from other players is capped per account', async () => {
    const s = await setup();
    const a = await s.player({ profile: rich }), b = await s.player({ profile: rich }), c = await s.player({ profile: rich });
    for (const p of [a, b, c]) trust(s, p.accountId);
    const cap = GUARD.daily.goldIn;
    // the largest price whose net fits the cap exactly-ish, and one more that would not
    let price = Math.floor(cap / 0.95);
    while (price - feeOf(price) > cap) price--;
    const over = await a.cmd('marketSell', { kind: 'res', key: 'ore', qty: 1, price: price + 100 });
    const r1 = await b.cmd('marketBuy', { id: over.body.ret.listing, qty: 1 });
    expect(r1.body.ok).toBe(false);
    expect(r1.body.msg).toContain('ผู้ขายรับ Gold');
    expect(b.server().res.gold).toBe(100_000);
    await a.cmd('marketCancel', { id: over.body.ret.listing });
    const fits = await a.cmd('marketSell', { kind: 'res', key: 'ore', qty: 1, price });
    expect((await b.cmd('marketBuy', { id: fits.body.ret.listing, qty: 1 })).body.ok).toBe(true);
    // the cap is on the receiver, whoever pays: a third player cannot push a over it either
    const more = await a.cmd('marketSell', { kind: 'res', key: 'ore', qty: 1, price: 100 });
    expect((await c.cmd('marketBuy', { id: more.body.ret.listing, qty: 1 })).body.ok).toBe(false);
    // the window rolls: a day later it is open again
    s.db.prepare('UPDATE econ_flows SET ts = ts - ?').run(25 * H);
    expect((await c.cmd('marketBuy', { id: more.body.ret.listing, qty: 1 })).body.ok).toBe(true);
  });
  it('trades between the same two accounts are capped; other partners are not affected', async () => {
    const s = await setup();
    const a = await s.player({ profile: rich }), b = await s.player({ profile: rich }), c = await s.player({ profile: rich });
    for (const p of [a, b, c]) trust(s, p.accountId);
    const list = async () => (await a.cmd('marketSell', { kind: 'res', key: 'ore', qty: 1, price: 10 })).body.ret.listing as number;
    for (let i = 0; i < GUARD.daily.pairTrades; i++) expect((await b.cmd('marketBuy', { id: await list(), qty: 1 })).body.ok).toBe(true);
    const lid = await list();
    const r = await b.cmd('marketBuy', { id: lid, qty: 1 });
    expect(r.body.ok).toBe(false);
    expect(r.body.msg).toContain(`${GUARD.daily.pairTrades} ครั้ง`);
    expect((await c.cmd('marketBuy', { id: lid, qty: 1 })).body.ok).toBe(true);
  });
});
