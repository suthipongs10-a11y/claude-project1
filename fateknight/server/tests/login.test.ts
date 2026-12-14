/**
 * รางวัลล็อกอินรายวัน online (src/login.ts, db.ts migration 20): commands loginHome / loginClaim, one claim per game
 * day (replay, double call, the 06:00 Thai edge), cumulative days, the month's turn-over, the server's table as the
 * truth, guests, the ledger note and the faucet book, and what can and cannot be traded.
 */
import { takeAssets } from '../src/escrow.js';
import { describe, expect, it } from 'vitest';
import { openDb, MIGRATIONS } from '../src/db.js';
import { createAccount } from '../src/auth.js';
import { runCommand, type Engine } from '../src/engine.js';
import { insertProfile, loadRow, newServerProfile, saveProfile } from '../src/store.js';
import { describe as describeGood, TRADABLE_RES } from '../src/market.js';
import { A, LG } from '../src/shared.js';
import type { Profile } from '../src/shared.js';
import { runToEnd } from '../src/verify.js';
import { ledgerRows } from './helpers.js';

const DAY = 86_400_000;
/** 09:00 Thai on the first game day of login month 40 (far from today: nothing here depends on the real clock) */
const M = A.dayStart(LG.LOGIN.epochDay + 40 * 28);
const T0 = M + 3 * 3_600_000;

function world() {
  const db = openDb(':memory:');
  let now = T0;
  const e: Engine = { db, now: () => now, verify: async s => runToEnd(s) };
  let keyN = 0;
  const join = (kind: 'guest' | 'linked' = 'guest') => {
    const account = createAccount(db);
    if (kind === 'linked') db.prepare("UPDATE accounts SET kind = 'linked' WHERE id = ?").run(account);
    insertProfile(db, account, newServerProfile(), 'new');
    const cmd = async (name: string, args: Record<string, unknown> = {}, o: { key?: string; baseRev?: number } = {}) => {
      const r = await runCommand(e, { account, cmd: name, args, baseRev: o.baseRev ?? loadRow(db, account)!.rev, key: o.key ?? `k${++keyN}xxxxxxx` });
      return { status: r.status, replay: r.replay, body: r.body as { ok: boolean; rev: number; ret: any; msg?: string; error?: string; delta?: unknown } };
    };
    const prof = () => JSON.parse(loadRow(db, account)!.data) as Profile;
    const edit = (fn: (p: Profile) => void) => { const row = loadRow(db, account)!; const p = JSON.parse(row.data) as Profile; fn(p); saveProfile(db, account, row.rev, p, now); };
    const rows = () => db.prepare('SELECT day, cycle, n FROM login_claims WHERE account_id = ? ORDER BY day').all(account) as { day: number; cycle: number; n: number }[];
    return { account, cmd, prof, edit, rows };
  };
  return { db, join, at: (t: number) => { now = t; }, get now() { return now; } };
}

describe('migration 20', () => {
  it('is migration number 20, additive: the table with the one-claim-per-day key', () => {
    const w = world();
    expect(MIGRATIONS.length).toBe(20);
    expect(w.db.pragma('user_version', { simple: true })).toBe(20);
    const cols = (w.db.prepare("SELECT name, pk FROM pragma_table_info('login_claims')").all() as { name: string; pk: number }[]);
    expect(cols.map(c => c.name)).toEqual(['account_id', 'day', 'cycle', 'n', 'ts']);
    expect(cols.filter(c => c.pk).map(c => c.name)).toEqual(['account_id', 'day']);
    // the key itself refuses a second row for the same account and day
    const a = createAccount(w.db);
    w.db.prepare('INSERT INTO login_claims (account_id, day, cycle, n, ts) VALUES (?, 1, 0, 1, 0)').run(a);
    expect(() => w.db.prepare('INSERT INTO login_claims (account_id, day, cycle, n, ts) VALUES (?, 1, 0, 2, 0)').run(a)).toThrow();
  });
});

describe('claiming online', () => {
  it('a guest claims day 1: resources up, the ledger row names the day and carries the balances, the faucet book counts it', async () => {
    const w = world(), pl = w.join('guest');
    const before = pl.prof().res;
    const home = await pl.cmd('loginHome');
    expect(home.body.ok).toBe(true);
    expect(home.body.ret.view).toMatchObject({ n: 0, next: 1, canClaim: true });
    expect(home.body.delta).toBeUndefined(); // reading the calendar writes no new revision
    const r = await pl.cmd('loginClaim');
    expect(r.body.ok).toBe(true);
    expect(r.body.ret).toMatchObject({ ok: true, day: 1 });
    const g = LG.LOGIN_REWARDS[0];
    expect(pl.prof().res.gold).toBe(before.gold + g.gold);
    expect(pl.prof().res.ore).toBe(before.ore + (g.ore ?? 0));
    expect(pl.prof().login).toEqual({ cycle: LG.loginCycle(T0), n: 1, last: A.arenaDay(T0) });
    expect(pl.rows()).toEqual([{ day: A.arenaDay(T0), cycle: LG.loginCycle(T0), n: 1 }]);
    const led = ledgerRows(w.db, pl.account).filter(l => l.cmd === 'loginClaim');
    expect(led).toHaveLength(1);
    expect(String(led[0].note)).toContain('login cycle=');
    expect(String(led[0].note)).toContain('day=1');
    expect(JSON.parse(String(led[0].res_before)).res.gold).toBe(before.gold);
    expect(JSON.parse(String(led[0].res_after)).res.gold).toBe(before.gold + g.gold);
    const faucet = JSON.parse((w.db.prepare("SELECT assets FROM faucets WHERE name = 'login_reward'").get() as { assets: string }).assets);
    expect(faucet.res.gold).toBe(g.gold);
  });

  it('double call, replayed request and a second key on the same day pay once', async () => {
    const w = world(), pl = w.join();
    const g0 = pl.prof().res.gold;
    const a = await pl.cmd('loginClaim', {}, { key: 'claim-key-0001' });
    expect(a.body.ok).toBe(true);
    // the very same request again (a network retry): the stored answer, nothing new
    const rev = loadRow(w.db, pl.account)!.rev;
    const replay = await pl.cmd('loginClaim', {}, { key: 'claim-key-0001', baseRev: rev - 1 });
    expect(replay.replay).toBe(true);
    expect(replay.body.ok).toBe(true);
    // another key, up-to-date revision: refused by the rules
    const b = await pl.cmd('loginClaim');
    expect(b.body.ok).toBe(false);
    expect(b.body.msg).toMatch(/วันนี้รับ/);
    // another key with a stale revision (two tabs): out of sync, nothing paid
    const c = await pl.cmd('loginClaim', {}, { baseRev: rev - 1 });
    expect(c.status).toBe(409);
    expect(pl.prof().res.gold).toBe(g0 + LG.LOGIN_REWARDS[0].gold);
    expect(pl.rows()).toHaveLength(1);
    // two claims racing in the same tick: one winner
    const w2 = world(), p2 = w2.join();
    const base = loadRow(w2.db, p2.account)!.rev;
    const [x, y] = await Promise.all([p2.cmd('loginClaim', {}, { baseRev: base }), p2.cmd('loginClaim', {}, { baseRev: base })]);
    expect([x.body.ok, y.body.ok].filter(Boolean)).toHaveLength(1);
    expect(p2.rows()).toHaveLength(1);
  });

  it('the table stops a second pay even if the profile says otherwise (rolled-back or edited save)', async () => {
    const w = world(), pl = w.join();
    await pl.cmd('loginClaim');
    const paid = pl.prof().res.gold;
    pl.edit(p => { delete p.login; }); // support restored an older save: it forgot the claim
    const r = await pl.cmd('loginClaim');
    expect(r.body.ok).toBe(false);
    expect(pl.prof().res.gold).toBe(paid);
    expect(pl.rows()).toHaveLength(1);
    // and the calendar read puts the counter back from the table
    const home = await pl.cmd('loginHome');
    expect(home.body.ret.view).toMatchObject({ n: 1, claimedToday: true, canClaim: false });
    expect(pl.prof().login!.n).toBe(1);
  });

  it('an edited save cannot jump ahead: the counter is the table\'s', async () => {
    const w = world(), pl = w.join();
    pl.edit(p => { p.login = { cycle: LG.loginCycle(T0), n: 27, last: 0 }; });
    const r = await pl.cmd('loginClaim');
    expect(r.body.ok).toBe(true);
    expect(r.body.ret.day).toBe(1);
    expect(pl.prof().rarityStones ?? {}).toEqual({});
  });

  it('the 06:00 Thai edge: 05:59:59.999 is still yesterday, 06:00:00.000 pays the next day', async () => {
    const w = world(), pl = w.join();
    expect((await pl.cmd('loginClaim')).body.ok).toBe(true);
    w.at(M + DAY - 1);
    expect((await pl.cmd('loginClaim')).body.ok).toBe(false);
    w.at(M + DAY);
    const r = await pl.cmd('loginClaim');
    expect(r.body.ret.day).toBe(2);
    w.at(M + DAY + 5 * 3_600_000);
    expect((await pl.cmd('loginClaim')).body.ok).toBe(false);
    expect(pl.rows().map(x => x.n)).toEqual([1, 2]);
  });

  it('cumulative: skipped days do not reset anything; a full month pays the Legendary stone once; the next month starts over', async () => {
    const w = world(), pl = w.join('linked');
    // 5 claims spread over 20 days
    for (const d of [0, 1, 7, 8, 19]) { w.at(M + d * DAY + 7 * 3_600_000); expect((await pl.cmd('loginClaim')).body.ok).toBe(true); }
    expect(pl.rows().map(x => x.n)).toEqual([1, 2, 3, 4, 5]);
    // the other 23 days of the month: 28 claims in all would need all days; claim the rest from day 20 on, to count 5 + 8
    for (let d = 20; d < 28; d++) { w.at(M + d * DAY); expect((await pl.cmd('loginClaim')).body.ok).toBe(true); }
    expect(pl.prof().login!.n).toBe(13);
    expect(pl.prof().rarityStones ?? {}).toEqual({}); // day 13 of the calendar: no stone yet
    // a full month for a second player
    const full = w.join();
    for (let d = 0; d < 28; d++) { w.at(M + d * DAY); expect((await full.cmd('loginClaim')).body.ok, `day ${d + 1}`).toBe(true); }
    expect(full.prof().rarityStones).toEqual({ 3: 1, 4: 1 });
    // all claimed: the 29th claim of the same month cannot exist (there is no 29th day), the next month's first day pays day 1
    w.at(M + 28 * DAY);
    const nm = await full.cmd('loginClaim');
    expect(nm.body.ret.day).toBe(1);
    expect(full.prof().rarityStones).toEqual({ 3: 1, 4: 1 });
    // the whole month is exactly the table, recorded in the faucet book (2 players: 13-day player + the full one)
    const faucet = JSON.parse((w.db.prepare("SELECT assets FROM faucets WHERE name = 'login_reward'").get() as { assets: string }).assets);
    const tot = LG.loginTotals();
    const thirteen = LG.LOGIN_REWARDS.slice(0, 13).reduce((s, r) => s + r.gold, 0);
    expect(faucet.res.gold).toBe(thirteen + tot.res.gold + LG.LOGIN_REWARDS[0].gold);
    expect(faucet.rarityStones).toEqual({ 3: 1, 4: 1 });
  });

  it('the stone from the calendar summons like any stone: Legendary, pity and the summon RNG untouched', async () => {
    const w = world(), pl = w.join();
    for (let d = 0; d < 28; d++) { w.at(M + d * DAY); await pl.cmd('loginClaim'); }
    const p = pl.prof();
    const pity = JSON.stringify(p.pity), n0 = p.roster.length;
    // login stones are account-bound: the escrow (market listings, buy-order fills) refuses them
    expect(p.bound?.rarityStones).toEqual({ 3: 1, 4: 1 });
    expect(takeAssets(structuredClone(p), { rarityStones: { 4: 1 } })).toEqual({ ok: false, error: 'bound rarity stone 4' });
    const s = await pl.cmd('summonRarityStone', { rarity: 4 });
    expect(s.body.ok).toBe(true);
    expect(s.body.ret.got[0].knight.rarity).toBe(4);
    const q = pl.prof();
    expect(q.roster).toHaveLength(n0 + 1);
    expect(JSON.stringify(q.pity)).toBe(pity);
    expect(q.rarityStones).toEqual({ 3: 1 });
  });

  it('not during a climb', async () => {
    const w = world(), pl = w.join();
    expect((await pl.cmd('startRun', { base: 0 })).body.ok).toBe(true);
    const r = await pl.cmd('loginClaim');
    expect(r.body.ok).toBe(false);
    expect(pl.rows()).toHaveLength(0);
  });
});

describe('what the calendar pays can and cannot be traded (the multi-account question)', () => {
  it('shards, gold and arena tickets cannot be sold; ore, EXP crystals and rarity stones can', () => {
    for (const k of ['shards', 'gold', 'arenaTicket', 'crystals']) { expect(TRADABLE_RES).not.toContain(k); expect(describeGood('res', k)).toBeUndefined(); }
    for (const k of ['ore', 'expCrystals']) expect(describeGood('res', k)).toBeDefined();
    expect(describeGood('rstone', '4')).toBeDefined();
    expect(describeGood('rstone', '3')).toBeDefined();
  });
});
