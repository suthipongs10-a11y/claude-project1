/**
 * บัตรศึก (Battle Pass) online (src/pass.ts, db.ts migration 21) and the two season-limited shop products (battle_pass premium,
 * stone_pack): points counted by the server from verified play with a daily cap, week gating of the chapters with catch-up, claims
 * paid once, free / premium rows, late premium, refund, the 7-day grace, account-bound and untradeable goods, pity untouched.
 */
import { describe, expect, it } from 'vitest';
import { openDb, MIGRATIONS } from '../src/db.js';
import { createAccount, linkIdentity } from '../src/auth.js';
import { runCommand, type Engine } from '../src/engine.js';
import { insertProfile, loadRow, newServerProfile, saveProfile } from '../src/store.js';
import { addPassEvents, notePass, passFromTables, syncPass } from '../src/pass.js';
import { completeOrder, createOrder, refundOrder, shopView, orderById } from '../src/shop.js';
import { takeAssets } from '../src/escrow.js';
import { describe as describeGood } from '../src/market.js';
import { A, PS, PK, SHOP, BD, RS } from '../src/shared.js';
import type { Profile } from '../src/shared.js';
import { runToEnd, summarize } from '../src/verify.js';
import { ledgerRows } from './helpers.js';
import { veteran } from './fixtures.js';

/** season 40 (far from today): its first game day starts at 06:00 Thai; T(k) = 09:00 Thai of day k of the season (k from 0) */
const S0 = 40, D0 = PS.passSeasonStart(S0);
const T = (k: number) => A.dayStart(D0 + k) + 3 * 3_600_000;

function world(start = T(0)) {
  const db = openDb(':memory:');
  let now = start;
  const e: Engine = { db, now: () => now, verify: async s => runToEnd(s) };
  let keyN = 0;
  const join = (opts: { linked?: boolean } = {}) => {
    const account = createAccount(db);
    if (opts.linked) linkIdentity(db, account, 'google', `sub-${account}`);
    insertProfile(db, account, newServerProfile(), 'new');
    const cmd = async (name: string, args: Record<string, unknown> = {}, o: { key?: string; baseRev?: number } = {}) => {
      const r = await runCommand(e, { account, cmd: name, args, baseRev: o.baseRev ?? loadRow(db, account)!.rev, key: o.key ?? `k${++keyN}xxxxxxx` });
      return { status: r.status, replay: r.replay, body: r.body as { ok: boolean; rev: number; ret: any; msg?: string; delta?: unknown } };
    };
    const prof = () => JSON.parse(loadRow(db, account)!.data) as Profile;
    const edit = (fn: (p: Profile) => void) => { const row = loadRow(db, account)!; const p = JSON.parse(row.data) as Profile; fn(p); saveProfile(db, account, row.rev, p, now); };
    /** give the account `pts` points on day k of the season, as if earned (straight into the server's table) */
    const earn = (pts: number, k = 0, season = S0) => {
      db.prepare("INSERT OR REPLACE INTO pass_days (account_id, day, season, src, n, pts) VALUES (?, ?, ?, 'tower', 1, ?)").run(account, PS.passSeasonStart(season) + k, season, pts);
    };
    const claims = () => db.prepare('SELECT season, level, lane FROM pass_claims WHERE account_id = ? ORDER BY season, level, lane').all(account) as { season: number; level: number; lane: string }[];
    /** buy the premium (or the stone pack) through the orders ledger exactly like an admin test purchase */
    const buy = (product: string, at = now) => {
      if (!db.prepare("SELECT 1 FROM identities WHERE account_id = ? AND provider = 'google'").get(account)) linkIdentity(db, account, 'google', `sub-${account}`);
      const o = createOrder(db, { account, productId: product, now: at, open: true });
      if (!o.ok) return { created: o };
      const price = SHOP.productOf(product)!.price;
      const done = completeOrder(db, { reference: `ref-${o.order.id}`, productId: product, accountId: account, amount: price, currency: 'THB', orderId: o.order.id }, { provider: 'test', by: 'admin:t', now: at });
      return { created: o, done, id: o.order.id };
    };
    return { account, cmd, prof, edit, earn, claims, buy };
  };
  return { db, join, at: (t: number) => { now = t; }, get now() { return now; } };
}

describe('migration 21', () => {
  it('is migration number 21, additive: three tables with the paid-once keys', () => {
    const w = world();
    expect(MIGRATIONS.length).toBeGreaterThanOrEqual(21);
    expect(w.db.pragma('user_version', { simple: true })).toBeGreaterThanOrEqual(21);
    const pk = (t: string) => (w.db.prepare(`SELECT name, pk FROM pragma_table_info('${t}')`).all() as { name: string; pk: number }[]).filter(c => c.pk).map(c => c.name);
    expect(pk('pass_days')).toEqual(['account_id', 'day', 'src']);
    expect(pk('pass_claims')).toEqual(['account_id', 'season', 'level', 'lane']);
    expect(pk('pass_premium')).toEqual(['account_id', 'season']);
    const a = createAccount(w.db);
    w.db.prepare("INSERT INTO pass_claims (account_id, season, level, lane, ts) VALUES (?, 1, 3, 'f', 0)").run(a);
    expect(() => w.db.prepare("INSERT INTO pass_claims (account_id, season, level, lane, ts) VALUES (?, 1, 3, 'f', 1)").run(a)).toThrow();
    expect(() => w.db.prepare("INSERT INTO pass_claims (account_id, season, level, lane, ts) VALUES (?, 1, 29, 'f', 1)").run(a)).toThrow(); // level 1..28
    expect(() => w.db.prepare("INSERT INTO pass_days (account_id, day, season, src, n, pts) VALUES (?, 1, 1, 'bot', 1, 1)").run(a)).toThrow(); // known sources only
  });
});

describe('points from verified play, with a daily cap', () => {
  it('the daily login claim counts 20 points once (hooked from outside the login files); a refused second claim counts nothing', async () => {
    const w = world(), pl = w.join();
    expect((await pl.cmd('loginClaim')).body.ok).toBe(true);
    expect(passFromTables(w.db, pl.account, w.now)!.s[S0].pts).toBe(20);
    expect(pl.prof().pass!.s[S0].pts).toBe(20); // the profile carries the server's count (the hub dot reads it)
    expect((await pl.cmd('loginClaim')).body.ok).toBe(false);
    expect(passFromTables(w.db, pl.account, w.now)!.s[S0].pts).toBe(20);
    w.at(T(1));
    expect((await pl.cmd('loginClaim')).body.ok).toBe(true);
    expect(pl.prof().pass!.s[S0].pts).toBe(40);
  });

  it('each source stops at its cap per game day and starts again the next day (the 06:00 edge)', () => {
    const w = world(), pl = w.join();
    const a = (src: PS.PassSource, n: number, t = w.now) => addPassEvents(w.db, pl.account, src, n, t);
    expect(a('tower', 3)).toBe(12);
    expect(a('tower', 100)).toBe(28); // 7 more events up to the cap of 10
    expect(a('tower', 1)).toBe(0);
    expect(a('quest', 9)).toBe(40);
    expect(a('arena', 9)).toBe(30);
    expect(a('login', 2)).toBe(20);
    const day = w.db.prepare('SELECT SUM(pts) AS n FROM pass_days WHERE account_id = ? AND day = ?').get(pl.account, D0) as { n: number };
    expect(day.n).toBe(PS.PASS_DAY_MAX);
    expect(a('tower', 5, A.dayStart(D0 + 1) - 1)).toBe(0); // 05:59:59.999 is still the same game day
    expect(a('tower', 5, A.dayStart(D0 + 1))).toBe(20); // 06:00:00 on the next
    expect(passFromTables(w.db, pl.account, A.dayStart(D0 + 1))!.today).toEqual({ tower: 5 });
  });

  it('a won tower fight reported at the speed of a person counts 4 points; an instant report, a loss and a command that is not a result count nothing', async () => {
    const w = world(), pl = w.join();
    pl.edit(p => { Object.assign(p, veteran(p.seed, 8)); });
    expect((await pl.cmd('startRun', { base: 0 })).body.ok).toBe(true);
    const node = await pl.cmd('chooseNode', { idx: 0 });
    expect(node.body.ok).toBe(true);
    expect(passFromTables(w.db, pl.account, w.now)).toBeUndefined();
    const end = summarize(runToEnd((node.body.delta as any).set.run.battle.state));
    // instant: settled in the same millisecond it started -> "too fast": the run goes on, nothing is paid, nothing counted
    const quick = await pl.cmd('battleFinish', { claim: { result: end.result, time: end.time, units: end.units } });
    expect(quick.body.ok).toBe(true);
    if (end.result === 'win') expect(quick.body.ret.tooFast).toBe(true);
    expect(passFromTables(w.db, pl.account, w.now)?.s ?? {}).toEqual({});
    // the same fight watched for as long as it lasts
    const w2 = world(), p2 = w2.join();
    p2.edit(p => { Object.assign(p, veteran(p.seed, 8)); });
    await p2.cmd('startRun', { base: 0 });
    const n2 = await p2.cmd('chooseNode', { idx: 0 });
    const e2 = summarize(runToEnd((n2.body.delta as any).set.run.battle.state));
    w2.at(w2.now + Math.ceil(e2.time * 1000));
    const fin = await p2.cmd('battleFinish', { claim: { result: e2.result, time: e2.time, units: e2.units } });
    expect(fin.body.ok).toBe(true);
    const pts = passFromTables(w2.db, p2.account, w2.now)?.s[S0]?.pts ?? 0;
    expect(pts).toBe(fin.body.ret.won ? 4 : 0);
  });

  it('what counts, by command result: only accepted, settled results (a unit table of PS.passEventsOf)', () => {
    expect(PS.passEventsOf('battleFinish', { won: true })).toEqual([{ src: 'tower', n: 1 }]);
    expect(PS.passEventsOf('battleFinish', { won: true, tooFast: true })).toEqual([]);
    expect(PS.passEventsOf('battleFinish', { won: true, farm: { loot: 0.5, exp: 1, k: 31 } })).toEqual([]);
    expect(PS.passEventsOf('battleFinish', { won: false })).toEqual([]);
    expect(PS.passEventsOf('sweepRun', { ok: true, fights: [{ won: true }, { won: true }, { won: false }] })).toEqual([{ src: 'tower', n: 2 }]);
    expect(PS.passEventsOf('sweepRun', { ok: false, fights: [{ won: true }] })).toEqual([]);
    for (const c of ['arenaFinish', 'isoFinish', 'colosseumFinish']) { expect(PS.passEventsOf(c, { ok: true })).toEqual([{ src: 'arena', n: 1 }]); expect(PS.passEventsOf(c, { ok: false })).toEqual([]); }
    for (const c of ['questClaim', 'questTask', 'questChest']) expect(PS.passEventsOf(c, { ok: true, msg: '' })).toEqual([{ src: 'quest', n: 1 }]);
    expect(PS.passEventsOf('loginClaim', { ok: true })).toEqual([{ src: 'login', n: 1 }]);
    expect(PS.passEventsOf('summon', { ok: true })).toEqual([]);
    expect(PS.passEventsOf('passClaim', { ok: true })).toEqual([]); // claiming the pass earns nothing
    expect(PS.passEventsOf('battleFinish', undefined)).toEqual([]);
  });

  it('notePass writes the profile only when something counted', () => {
    const w = world(), pl = w.join();
    const p = pl.prof();
    notePass(w.db, pl.account, 'summon', { ok: true }, p, w.now);
    expect(p.pass).toBeUndefined();
    notePass(w.db, pl.account, 'questTask', { ok: true }, p, w.now);
    expect(p.pass!.s[S0].pts).toBe(8);
  });
});

describe('weeks open one chapter at a time, and a late player catches up', () => {
  it('week 1: levels 1..7 only, even with the points of 20 levels; week 2 opens 8..14; the rest follow the same way', async () => {
    const w = world(), pl = w.join();
    pl.earn(60 * 20);
    await pl.cmd('passHome');
    const v = PS.passView(pl.prof(), w.now);
    expect(v.cur).toMatchObject({ week: 1, level: 7, levelByPts: 20 });
    const closed = await pl.cmd('passClaim', { season: S0, level: 8, lane: 'f' });
    expect(closed.body.ok).toBe(false);
    expect(closed.body.msg).toMatch(/บทที่ 2 ซึ่งยังไม่เปิด/);
    expect((await pl.cmd('passClaim', { season: S0, level: 7, lane: 'f' })).body.ok).toBe(true);
    // the milestones arrive one tier per week: week 1 = the Epic stone, week 2 = the Legendary one
    expect(pl.prof().rarityStones).toEqual({ 3: 1 });
    w.at(T(7)); // week 2 begins (06:00 Thai of the 8th day)
    expect((await pl.cmd('passClaim', { season: S0, level: 14, lane: 'f' })).body.ok).toBe(true); // 1200 points reach level 20: level 14 is now open
    expect((await pl.cmd('passClaim', { season: S0, level: 15, lane: 'f' })).body.ok).toBe(false); // chapter 3 not yet
  });

  it('claim-all pays exactly the open levels; the chapters behind a locked door wait for their week, and the points are never lost', async () => {
    const w = world(), pl = w.join();
    pl.earn(PS.PASS_TOTAL); // 28 levels of points on day 0
    const r1 = await pl.cmd('passClaimAll');
    expect(r1.body.ok).toBe(true);
    expect(pl.claims().filter(c => c.lane === 'f').map(c => c.level)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect((await pl.cmd('passClaimAll')).body.ok).toBe(false); // nothing more until week 2
    w.at(T(7));
    expect((await pl.cmd('passClaimAll')).body.ok).toBe(true);
    expect(pl.claims().filter(c => c.lane === 'f').map(c => c.level)).toEqual(Array.from({ length: 14 }, (_, i) => i + 1));
    expect(pl.prof().rarityStones).toEqual({ 3: 1, 4: 1 }); // Epic at 7, Legendary at 14, one tier per week
    w.at(T(14)); await pl.cmd('passClaimAll');
    w.at(T(21)); await pl.cmd('passClaimAll');
    expect(pl.claims().filter(c => c.lane === 'f')).toHaveLength(28);
    expect(pl.prof().rarityStones).toEqual({ 3: 1, 4: 1 }); // weeks 3 and 4 of the free row pay resources only
  });

  it('a level needs its points: 59 points is not level 1', async () => {
    const w = world(), pl = w.join();
    pl.earn(59);
    await pl.cmd('passHome');
    const r = await pl.cmd('passClaim', { season: S0, level: 1, lane: 'f' });
    expect(r.body.ok).toBe(false);
    expect(r.body.msg).toMatch(/ยังไปไม่ถึงด่านที่ 1/);
    pl.earn(60);
    expect((await pl.cmd('passClaim', { season: S0, level: 1, lane: 'f' })).body.ok).toBe(true);
  });
});

describe('claims are paid once', () => {
  it('the same level twice, the same request replayed, a second key, a stale tab and a racing pair pay one time', async () => {
    const w = world(), pl = w.join();
    pl.earn(60 * 7);
    const g0 = pl.prof().res.gold;
    const a = await pl.cmd('passClaim', { season: S0, level: 1, lane: 'f' }, { key: 'pass-key-0001' });
    expect(a.body.ok).toBe(true);
    const gold = PS.PASS_FREE[0].gold;
    expect(pl.prof().res.gold).toBe(g0 + gold);
    const rev = loadRow(w.db, pl.account)!.rev;
    const replay = await pl.cmd('passClaim', { season: S0, level: 1, lane: 'f' }, { key: 'pass-key-0001', baseRev: rev - 1 });
    expect(replay.replay).toBe(true);
    const again = await pl.cmd('passClaim', { season: S0, level: 1, lane: 'f' });
    expect(again.body.ok).toBe(false);
    expect(again.body.msg).toMatch(/รับด่านนี้ไปแล้ว/);
    expect((await pl.cmd('passClaim', { season: S0, level: 2, lane: 'f' }, { baseRev: rev - 1 })).status).toBe(409);
    expect(pl.prof().res.gold).toBe(g0 + gold);
    expect(pl.claims()).toHaveLength(1);
    const base = loadRow(w.db, pl.account)!.rev;
    const [x, y] = await Promise.all([pl.cmd('passClaim', { season: S0, level: 2, lane: 'f' }, { baseRev: base }), pl.cmd('passClaim', { season: S0, level: 2, lane: 'f' }, { baseRev: base })]);
    expect([x.body.ok, y.body.ok].filter(Boolean)).toHaveLength(1);
    expect(pl.claims()).toHaveLength(2);
  });

  it('the table is the truth: a rolled-back or edited profile cannot claim a paid level again, and cannot invent points', async () => {
    const w = world(), pl = w.join();
    pl.earn(60 * 3);
    await pl.cmd('passClaim', { season: S0, level: 1, lane: 'f' });
    const paid = pl.prof().res.gold;
    pl.edit(p => { delete p.pass; }); // support restored an older save
    expect((await pl.cmd('passClaim', { season: S0, level: 1, lane: 'f' })).body.ok).toBe(false);
    pl.edit(p => { p.pass = { day: 0, today: {}, s: { [S0]: { pts: 60 * 28, f: [], p: [], prem: true } } }; }); // forged points and premium
    const r = await pl.cmd('passClaim', { season: S0, level: 20, lane: 'p' });
    expect(r.body.ok).toBe(false);
    await pl.cmd('passHome'); // the next successful command settles the profile from the tables again
    expect(pl.prof().pass!.s[S0]).toEqual({ pts: 180, f: [1], p: [] });
    expect(pl.prof().res.gold).toBe(paid);
    expect(pl.claims()).toHaveLength(1);
  });

  it('what arrives is booked in the faucet and named in the ledger; arena tickets stop at the arena ceiling', async () => {
    const w = world(), pl = w.join();
    pl.earn(60 * 3);
    pl.edit(p => { p.res.arenaTicket = 98; });
    const r = await pl.cmd('passClaimAll');
    expect(r.body.ok).toBe(true);
    const led = ledgerRows(w.db, pl.account).filter(l => l.cmd === 'passClaimAll');
    expect(String(led[0].note)).toContain('pass claim');
    const faucet = JSON.parse((w.db.prepare("SELECT assets FROM faucets WHERE name = 'pass_reward'").get() as { assets: string }).assets);
    expect(faucet.res.gold).toBe(PS.PASS_FREE.slice(0, 3).reduce((n, x) => n + x.gold, 0));
    expect(faucet.res.arenaTicket).toBe(1); // level 3 pays a ticket; the purse was 98 of 99
  });
});

describe('the premium row', () => {
  it('needs the premium of THAT season; one per season; the order goes through the ledger like every other product', async () => {
    const w = world(), pl = w.join({ linked: true });
    pl.earn(60 * 5);
    const no = await pl.cmd('passClaim', { season: S0, level: 1, lane: 'p' });
    expect(no.body.ok).toBe(false);
    expect(no.body.msg).toMatch(/พรีเมียม/);
    const b = pl.buy('battle_pass');
    expect(b.done!.ok).toBe(true);
    expect(pl.prof().pass!.s[S0].prem).toBe(true); // the grant settled the profile from the table
    expect(orderById(w.db, b.id!)!.status).toBe('granted');
    expect((await pl.cmd('passClaim', { season: S0, level: 1, lane: 'p' })).body.ok).toBe(true);
    // a second purchase in the same season: refused at the order, and at the grant (a replayed payment answers, never pays twice)
    const dup = pl.buy('battle_pass');
    expect(dup.created.ok).toBe(false);
    expect((dup.created as { msg: string }).msg).toMatch(/มีบัตรศึก พรีเมียมของฤดูกาลนี้แล้ว/);
    const replay = completeOrder(w.db, { reference: `ref-${b.id}`, productId: 'battle_pass', accountId: pl.account, amount: 179, currency: 'THB', orderId: b.id }, { provider: 'test', by: 'admin:t', now: w.now });
    expect(replay.already).toBe(true);
    expect((w.db.prepare('SELECT COUNT(*) AS n FROM pass_premium WHERE account_id = ?').get(pl.account) as { n: number }).n).toBe(1);
    expect((w.db.prepare('SELECT COUNT(*) AS n FROM shop_grants WHERE order_id = ?').get(b.id) as { n: number }).n).toBe(1);
    // the premium of this season is not the next one's
    w.at(T(28));
    pl.earn(60 * 7, 0, S0 + 1);
    expect((await pl.cmd('passClaim', { season: S0 + 1, level: 1, lane: 'p' })).body.ok).toBe(false);
  });

  it('buying late pays the premium rewards of the levels already reached: claimable, not automatic', async () => {
    const w = world(T(10)), pl = w.join({ linked: true });
    pl.earn(60 * 10, 0);
    await pl.cmd('passClaimAll'); // the free levels 1..10 (week 2 is open: levels up to 14)
    const before = pl.prof().res;
    expect(pl.buy('battle_pass').done!.ok).toBe(true);
    const after = pl.prof().res;
    expect(after.gold).toBe(before.gold); // nothing is paid by buying
    expect(after.ore).toBe(before.ore);
    expect(pl.claims().filter(c => c.lane === 'p')).toHaveLength(0);
    const v = PS.passView(pl.prof(), w.now);
    expect(v.claimable.filter(c => c.lane === 'p').map(c => c.level)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    const r = await pl.cmd('passClaimAll');
    expect(r.body.ok).toBe(true);
    expect(pl.claims().filter(c => c.lane === 'p')).toHaveLength(10);
    expect(pl.prof().res.gold).toBe(before.gold + PS.PASS_PREMIUM.slice(0, 10).reduce((n, x) => n + x.gold, 0));
  });

  it('refused with fewer than 3 days of the season left (counting today); the last day it can be bought is day 26 of 28', () => {
    const w = world(), pl = w.join({ linked: true });
    expect(createOrder(w.db, { account: pl.account, productId: 'battle_pass', now: T(25), open: true }).ok).toBe(true); // 3 days left: today, 27th, 28th
    const w2 = world(), p2 = w2.join({ linked: true });
    const late = createOrder(w2.db, { account: p2.account, productId: 'battle_pass', now: T(26), open: true });
    expect(late.ok).toBe(false);
    expect((late as { msg: string }).msg).toMatch(/เหลือไม่ถึง 3 วัน/);
    // and the grant itself refuses a payment that arrives too late (an order made earlier)
    const o = createOrder(w2.db, { account: p2.account, productId: 'battle_pass', now: T(20), open: true });
    expect(o.ok).toBe(true);
    const done = completeOrder(w2.db, { reference: 'late-1', productId: 'battle_pass', accountId: p2.account, amount: 179, currency: 'THB', orderId: (o as { order: { id: number } }).order.id }, { provider: 'test', by: 'admin:t', now: T(27) });
    expect(done.ok).toBe(false);
    expect(orderById(w2.db, (o as { order: { id: number } }).order.id)!.status).toBe('failed'); // paid but not granted: needs a refund
    expect(passFromTables(w2.db, p2.account, T(27))).toBeUndefined();
  });

  it('a refund removes the premium: claimed rewards stay (not taken back), unclaimed premium levels can no longer be claimed', async () => {
    const w = world(), pl = w.join({ linked: true });
    pl.earn(60 * 6);
    const b = pl.buy('battle_pass');
    expect((await pl.cmd('passClaim', { season: S0, level: 1, lane: 'p' })).body.ok).toBe(true);
    const goldAfter = pl.prof().res.gold;
    const oreAfter = pl.prof().res.ore;
    const rf = refundOrder(w.db, b.id!, { by: 'admin:t', now: w.now });
    expect(rf.ok).toBe(true);
    expect(pl.prof().res.gold).toBe(goldAfter); // nothing clawed back
    expect(pl.prof().res.ore).toBe(oreAfter);
    expect(pl.prof().pass!.s[S0].prem).toBeUndefined(); // the stored profile was re-settled
    expect(pl.claims().filter(c => c.lane === 'p')).toHaveLength(1); // the claimed one stays on record
    const r = await pl.cmd('passClaim', { season: S0, level: 2, lane: 'p' });
    expect(r.body.ok).toBe(false);
    expect(r.body.msg).toMatch(/พรีเมียม/);
    expect((await pl.cmd('passClaimAll')).body.ok).toBe(true); // the free row is still theirs
    // the season stays used: no second purchase in it (a refund does not free it)
    const again = createOrder(w.db, { account: pl.account, productId: 'battle_pass', now: w.now, open: true });
    expect(again.ok).toBe(false);
    expect(ledgerRows(w.db, pl.account).some(l => l.cmd === 'shop:refund')).toBe(true);
  });
});

describe('the seven days of grace', () => {
  it('a finished season stays claimable for the first 7 days of the next, then is gone', async () => {
    const w = world(T(27)), pl = w.join();
    pl.earn(60 * 28, 0);
    await pl.cmd('passClaim', { season: S0, level: 1, lane: 'f' });
    w.at(T(28)); // season 41, day 1
    const v = PS.passView(pl.prof(), w.now);
    expect(v.season).toBe(S0 + 1);
    await pl.cmd('passHome');
    expect(PS.passView(pl.prof(), w.now).prev?.claimable.filter(c => c.lane === 'f')).toHaveLength(27);
    const r = await pl.cmd('passClaim', { season: S0, level: 28, lane: 'f' }); // all four chapters count as open once the season is over
    expect(r.body.ok).toBe(true);
    w.at(T(28 + 6));
    expect((await pl.cmd('passClaim', { season: S0, level: 27, lane: 'f' })).body.ok).toBe(true); // the 7th day of the next season
    w.at(T(28 + 7));
    const gone = await pl.cmd('passClaim', { season: S0, level: 26, lane: 'f' });
    expect(gone.body.ok).toBe(false);
    expect(gone.body.msg).toMatch(/หมดอายุ/);
    expect(PS.passView(pl.prof(), w.now).prev).toBeUndefined();
  });
});

describe('goods: account-bound, untradeable, pity untouched', () => {
  it('everything the market could list is bound on arrival (ore, EXP crystals, refine goods, the rarity stone); the escrow refuses it; gold is not bound', async () => {
    const w = world(), pl = w.join({ linked: true });
    pl.earn(60 * 7);
    pl.buy('battle_pass');
    await pl.cmd('passClaimAll');
    const p = pl.prof();
    const free = PS.passTotals('f'), prem = PS.passTotals('p');
    // the first 7 levels of both rows
    const sum = (rows: readonly PS.PassReward[], k: keyof PS.PassReward) => rows.slice(0, 7).reduce((n, r) => n + ((r[k] as number) ?? 0), 0);
    expect(p.bound!.res!.ore).toBe(sum(PS.PASS_FREE, 'ore') + sum(PS.PASS_PREMIUM, 'ore'));
    expect(p.bound!.res!.expCrystals).toBe(sum(PS.PASS_FREE, 'expCrystals') + sum(PS.PASS_PREMIUM, 'expCrystals'));
    expect(p.bound!.res!.oreRare).toBe(sum(PS.PASS_PREMIUM, 'oreRare'));
    expect(p.bound!.res!.smithCharm).toBe(1);
    expect(p.bound!.res!.recallSeals).toBe(sum(PS.PASS_PREMIUM, 'recallSeals'));
    expect(p.bound!.res!.gold).toBeUndefined();
    expect(p.bound!.rarityStones).toEqual({ 3: 1 });
    expect(free.res.shards).toBeGreaterThan(0); expect(prem.res.shards).toBeGreaterThan(0);
    // none of it can be put into an escrow hold (bound balances cannot be listed)
    for (const k of ['ore', 'expCrystals', 'oreRare', 'smithCharm', 'recallSeals']) {
      const t = takeAssets(structuredClone(p), { res: { [k]: 1 } });
      // the bound count is the floor: with only bound units owned beyond what was there at the start, a hold of 1 is refused if free < 1
      const fresh = structuredClone(p); (fresh.res as unknown as Record<string, number>)[k] = BD.boundOf(fresh, 'res', k);
      expect(takeAssets(fresh, { res: { [k]: 1 } }), k).toEqual({ ok: false, error: `bound ${k}` });
      void t;
    }
    const onlyBound = structuredClone(p); onlyBound.rarityStones = { 3: 1 };
    expect(takeAssets(onlyBound, { rarityStones: { 3: 1 } })).toEqual({ ok: false, error: 'bound rarity stone 3' });
  });

  it('a family-pick stone is not a market good and the escrow cannot take it, however it is asked for', async () => {
    const w = world(), pl = w.join({ linked: true });
    pl.earn(60 * 28);
    pl.buy('battle_pass');
    w.at(T(21));
    await pl.cmd('passClaimAll');
    const p = pl.prof();
    expect(p.pickStones).toEqual({ 5: 1, 6: 1 }); // week 4 opened on day 22: both
    for (const kind of ['item', 'res', 'stone', 'rstone'] as const) for (const key of ['5', '6', 'pick5', 'pickStones', 'pickStone:5']) {
      const g = describeGood(kind, key);
      if (kind === 'rstone' && (key === '5' || key === '6')) continue; // those are the ordinary rarity stones
      expect(g, `${kind}:${key}`).toBeUndefined();
    }
    for (const spec of [{ pickStones: { 5: 1 } }, { pickStones: { '5': 1 }, res: {} }, { stones: { pick5: 1 } }, { rarityStones: { pick5: 1 } }] as never[]) {
      const r = takeAssets(structuredClone(p), spec);
      expect(r.ok).toBe(false);
    }
    expect(p.pickStones).toEqual({ 5: 1, 6: 1 }); // nothing left the profile
    // mail and the market commands have no field for it either (the argument checker rejects unknown fields)
    expect((await pl.cmd('marketList', { good: { kind: 'pickStone', key: '5' }, qty: 1, price: 10 } as never)).status).toBe(400);
  });

  it('using a pick stone: the exact rarity, a class of the chosen family, pity and the profile RNG untouched; no stone, no summon', async () => {
    const w = world(), pl = w.join();
    pl.edit(p => { p.pickStones = { 5: 1, 6: 1 }; p.pity = { sinceEpic: 7, sinceLegend: 33 }; p.rosterCap = 40; });
    const fam = ST_FAMILY();
    const before = pl.prof();
    const r = await pl.cmd('summonPickStone', { rarity: 6, family: fam });
    expect(r.body.ok).toBe(true);
    const after = pl.prof();
    const k = after.roster[after.roster.length - 1];
    expect(k.rarity).toBe(6);
    expect(PK && (await import('../src/shared.js')).ST.familyPool(fam)).toContain(k.classId);
    expect(after.pity).toEqual({ sinceEpic: 7, sinceLegend: 33 });
    // (the server re-seeds the profile RNG on every command, so "RNG not drawn" is proven at the game level: game/tests/pass.test.ts)
    expect(after.pickStones).toEqual({ 5: 1 });
    expect(after.rarityStones).toEqual(before.rarityStones);
    const none = await pl.cmd('summonPickStone', { rarity: 6, family: fam });
    expect(none.body.ok).toBe(false);
    expect((await pl.cmd('summonPickStone', { rarity: 4, family: fam })).status).toBe(400); // only Mythic and Divine exist
  });
});

describe('the stone pack', () => {
  const stones = () => ({ 3: 1, 4: 1, 5: 1, 6: 1 });
  it('one each of Epic, Legendary, Mythic, Divine; account-bound; the ledger and the faucet name them; an order granted twice grants once', async () => {
    const w = world(), pl = w.join({ linked: true });
    const before = pl.prof();
    const b = pl.buy('stone_pack');
    expect(b.done!.ok).toBe(true);
    const p = pl.prof();
    expect(p.rarityStones).toEqual(stones());
    expect(p.bound!.rarityStones).toEqual(stones());
    expect(p.pickStones).toBeUndefined();
    expect(p.res).toEqual(before.res); // no resources, no shards, no crystals
    expect(p.pity).toEqual(before.pity);
    expect(p.roster).toHaveLength(before.roster.length);
    const led = ledgerRows(w.db, pl.account).filter(l => l.cmd === 'shop:grant');
    expect(led).toHaveLength(1);
    expect(String(led[0].note)).toMatch(/stone_pack .*granted: .*\(bound\)/);
    const f = JSON.parse((w.db.prepare("SELECT assets FROM faucets WHERE name = 'shop_order'").get() as { assets: string }).assets);
    expect(f.rarityStones).toEqual({ 3: 1, 4: 1, 5: 1, 6: 1 });
    // the same payment again, and a replay with the order id: answered, never granted twice
    const again = completeOrder(w.db, { reference: `ref-${b.id}`, productId: 'stone_pack', accountId: pl.account, amount: 299, currency: 'THB', orderId: b.id }, { provider: 'test', by: 'admin:t', now: w.now });
    expect(again.already).toBe(true);
    expect(pl.prof().rarityStones).toEqual(stones());
    expect((w.db.prepare('SELECT COUNT(*) AS n FROM shop_grants WHERE order_id = ?').get(b.id) as { n: number }).n).toBe(1);
    // bound: the escrow refuses every one of them
    for (const r of [3, 4, 5, 6]) expect(takeAssets(structuredClone(p), { rarityStones: { [r]: 1 } })).toEqual({ ok: false, error: `bound rarity stone ${r}` });
  });

  it('once per 28-day season, across the season boundary: refused all season (a refund does not free it), allowed again from the next season\'s first day', () => {
    const w = world(), pl = w.join({ linked: true });
    expect(pl.buy('stone_pack').done!.ok).toBe(true);
    const o2 = pl.buy('stone_pack', T(13));
    expect(o2.created.ok).toBe(false);
    expect((o2.created as { msg: string }).msg).toMatch(/1 ครั้งต่อฤดูกาล/);
    // the very last moment of the season, and the first of the next
    expect(createOrder(w.db, { account: pl.account, productId: 'stone_pack', now: A.dayStart(D0 + 28) - 1, open: true }).ok).toBe(false);
    const next = pl.buy('stone_pack', A.dayStart(D0 + 28));
    expect(next.done!.ok).toBe(true);
    expect(pl.prof().rarityStones).toEqual({ 3: 2, 4: 2, 5: 2, 6: 2 });
    expect(pl.prof().bound!.rarityStones).toEqual({ 3: 2, 4: 2, 5: 2, 6: 2 });
    // a payment for an order made last season, arriving in a season it was already bought in, is paid but not granted
    const w2 = world(), p2 = w2.join({ linked: true });
    const first = p2.buy('stone_pack', T(0));
    expect(first.done!.ok).toBe(true);
    w2.db.prepare('UPDATE shop_orders SET status = ? WHERE id = ?').run('cancelled', first.id);
    const o = createOrder(w2.db, { account: p2.account, productId: 'stone_pack', now: A.dayStart(D0 + 28) + 1000, open: true });
    expect(o.ok).toBe(true);
    const late = completeOrder(w2.db, { reference: 'x-1', productId: 'stone_pack', accountId: p2.account, amount: 299, currency: 'THB', orderId: (o as { order: { id: number } }).order.id }, { provider: 'test', by: 'admin:t', now: T(3) });
    expect(late.ok).toBe(false); // season 40 again: already bought
    expect(p2.prof().rarityStones).toEqual(stones());
  });

  it('a refund: no clawback, and the season stays used', () => {
    const w = world(), pl = w.join({ linked: true });
    const b = pl.buy('stone_pack');
    const r = refundOrder(w.db, b.id!, { by: 'admin:t', now: w.now });
    expect(r.ok).toBe(true);
    expect(pl.prof().rarityStones).toEqual(stones()); // not taken back
    expect(createOrder(w.db, { account: pl.account, productId: 'stone_pack', now: T(5), open: true }).ok).toBe(false);
    expect(createOrder(w.db, { account: pl.account, productId: 'stone_pack', now: T(28), open: true }).ok).toBe(true);
  });

  it('using the stones: the exact rarity, pity and the profile RNG untouched', async () => {
    const w = world(), pl = w.join({ linked: true });
    pl.buy('stone_pack');
    pl.edit(p => { p.pity = { sinceEpic: 5, sinceLegend: 17 }; p.rosterCap = 40; });
    for (const r of [3, 4, 5, 6]) {
      const x = await pl.cmd('summonRarityStone', { rarity: r });
      expect(x.body.ok).toBe(true);
      const p = pl.prof();
      expect(p.roster[p.roster.length - 1].rarity).toBe(r);
      expect(p.pity).toEqual({ sinceEpic: 5, sinceLegend: 17 });
    }
    expect(pl.prof().rarityStones).toEqual({});
    { const q = pl.prof(); BD.clampBound(q); expect(q.bound?.rarityStones).toBeUndefined(); } // used up: the bound count follows the balance down
  });

  it('the shop view says what was bought this season', () => {
    const w = world(), pl = w.join({ linked: true });
    pl.buy('stone_pack'); pl.buy('battle_pass');
    const v = shopView(w.db, pl.account, w.now, true);
    expect(v.seasonUsed.sort()).toEqual(['battle_pass', 'stone_pack']);
    expect(v.season).toMatchObject({ id: S0, daysLeft: 28, buyMinDays: 3 });
    expect(shopView(w.db, pl.account, T(28), true).seasonUsed).toEqual([]);
  });
});

describe('importing an offline save', () => {
  it('drops the save\'s own pass counters and family-pick stones: the server counts, and nothing can be proven', async () => {
    const { validateImport } = await import('../src/importSave.js').then(m => ({ validateImport: (m as Record<string, unknown>).importProfile ?? (m as Record<string, unknown>).checkImport })) as { validateImport?: unknown };
    void validateImport;
    // the import function's own tests live in import.test.ts; here the rule is read from the source of truth
    const src = await import('node:fs').then(fs => fs.readFileSync(new URL('../src/importSave.ts', import.meta.url), 'utf8'));
    expect(src).toMatch(/delete p\.pass;/);
    expect(src).toMatch(/delete p\.pickStones;/);
  });
});

// a family that exists (the first of the collection book)
function ST_FAMILY() { return (PK as unknown as { pickFamilyOk: (f: string) => boolean }) && firstFamily(); }
import { ST } from '../src/shared.js';
function firstFamily() { return ST.stoneFamilies()[0].id; }
void RS; void syncPass;
