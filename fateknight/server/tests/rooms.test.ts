/**
 * ห้องประลอง (src/rooms.ts) through the real command engine, with a controllable clock.
 */
import { describe, expect, it } from 'vitest';
import { openDb } from '../src/db.js';
import { createAccount } from '../src/auth.js';
import { runCommand, type Engine } from '../src/engine.js';
import { insertProfile, loadRow } from '../src/store.js';
import { arenaHousekeeping } from '../src/arena.js';
import { roomsHousekeeping } from '../src/rooms.js';
import { GUARD } from '../src/guard.js';
import { runToEnd } from '../src/verify.js';
import { DR } from '../src/shared.js';
import type { Profile, RoomRet } from '../src/shared.js';
import { veteran } from './fixtures.js';

const { ROOM } = DR;
const HOUR = 36e5, DAY = 864e5;
/** 2026-12-10 12:00 Thai */
const T0 = Date.UTC(2026, 11, 10, 5);

function world() {
  const db = openDb(':memory:');
  let now = T0;
  const e: Engine = { db, now: () => now, verify: async s => runToEnd(s) };
  let keyN = 0, ipN = 0;
  const join = (seed: string, o: { floor?: number; gold?: number; ip?: string; gate?: boolean } = {}) => {
    const account = createAccount(db);
    const p = veteran(`srv-room-test-${seed}`, o.floor ?? 12);
    p.res.gold = o.gold ?? 50_000;
    insertProfile(db, account, p, 'new');
    if (o.gate !== false) db.prepare('INSERT OR IGNORE INTO econ_gate (account_id, passed_at) VALUES (?, 0)').run(account);
    const ipHash = o.ip ?? `ip${++ipN}`;
    const cmd = async (name: string, args: Record<string, unknown> = {}) => {
      const r = await runCommand(e, { account, ipHash, cmd: name, args, baseRev: loadRow(db, account)!.rev, key: `k${++keyN}` });
      return r.body as { ok: boolean; rev: number; ret: RoomRet; msg?: string; refused?: boolean };
    };
    const prof = () => JSON.parse(loadRow(db, account)!.data) as Profile;
    const sheet = () => prof().formation.slice(0, 5);
    const gold = () => prof().res.gold;
    const create = (a: Partial<{ size: number; cap: number; stake: number; open: boolean }> = {}) =>
      cmd('roomCreate', { size: 1, cap: 0, stake: 0, open: true, sheet: sheet(), ...a });
    const sit = (id: number, side: 'a' | 'b' = 'b', code: string | null = null) => cmd('roomJoin', { id, side, sheet: sheet(), code });
    const claim = async () => { await cmd('mailClaimAll', {}); return gold(); };
    return { account, cmd, prof, sheet, gold, create, sit, claim };
  };
  /** every Gold piece the books know about */
  const total = () => {
    const sum = (rows: { j: string | null }[], f: (o: any) => number) => rows.reduce((s, r) => s + (r.j ? f(JSON.parse(r.j)) : 0), 0);
    return sum(db.prepare('SELECT data AS j FROM profiles').all() as never, o => o.res.gold ?? 0)
      + sum(db.prepare("SELECT assets AS j FROM holds WHERE status = 'held'").all() as never, o => o.res?.gold ?? 0)
      + sum(db.prepare('SELECT assets AS j FROM mail WHERE claimed_at IS NULL').all() as never, o => o.res?.gold ?? 0)
      + sum(db.prepare('SELECT assets AS j FROM sinks').all() as never, o => o.res?.gold ?? 0);
  };
  const supporter = (account: string) => db.prepare(`INSERT INTO shop_orders (account_id, product_id, price, currency, status, provider, created_at, updated_at)
    VALUES (?, 'x', 1, 'THB', 'granted', 'test', ?, ?)`).run(account, now, now);
  return { db, join, total, supporter, at: (t: number) => { now = t; }, get now() { return now; } };
}

describe('opening and filling a room', () => {
  it('a friendly 1v1: the fight runs when the second player sits, both see the same result, nobody pays', async () => {
    const w = world(), a = w.join('a'), b = w.join('b');
    const before = w.total();
    const c = await a.create();
    expect(c.ret.ok).toBe(true);
    const id = c.ret.card!.id;
    expect(c.ret.card!.code).toMatch(/^[A-Z2-9]{6}$/);
    expect(c.ret.view!.mine).toHaveLength(1);
    // the other player sees it in the public list, without the code and without the line-up
    const home = await b.cmd('roomHome');
    expect(home.ret.view!.open.map(r => r.id)).toEqual([id]);
    expect(home.ret.view!.open[0].code).toBeUndefined();
    expect(JSON.stringify(home.ret.view!.open[0])).not.toMatch(/units|classId/);
    const j = await b.sit(id);
    expect(j.ret.ok).toBe(true);
    const d = j.ret.done!;
    expect(d.fights).toHaveLength(1);
    expect(['a', 'b', 'draw']).toContain(d.winner);
    expect(d.gold).toBe(0);
    const ha = await a.cmd('roomHome');
    expect(ha.ret.view!.done[0].winner).toBe(d.winner);
    expect(ha.ret.view!.done[0].mySide).toBe('a');
    expect(ha.ret.view!.mine).toHaveLength(0);
    expect(ha.ret.view!.used).toBe(1);
    expect(w.total()).toBe(before);
    expect(a.gold()).toBe(50_000);
  });

  it('the stored fight replays to the stored result', async () => {
    const w = world(), a = w.join('a'), b = w.join('b');
    const id = (await a.create()).ret.card!.id;
    const d = (await b.sit(id)).ret.done!;
    const r = (await a.cmd('roomWatch', { id, ix: 0 })).ret.replay!;
    const again = DR.fightResult(runToEnd(DR.roomFight(r.a, r.b, r.seed, r.ix)), r.seed, r.ix);
    expect(again).toEqual(d.fights[0]);
    const c = w.join('c');
    expect((await c.cmd('roomWatch', { id, ix: 0 })).ret.ok).toBe(false);
  });

  it('a staked 1v1 moves the stake minus the fee, and the books balance', async () => {
    const w = world(), a = w.join('a'), b = w.join('b');
    const before = w.total();
    const id = (await a.create({ stake: 1000 })).ret.card!.id;
    expect(a.gold()).toBe(49_000);
    const d = (await b.sit(id)).ret.done!;
    expect(w.total()).toBe(before);
    const ga = await a.claim(), gb = await b.claim();
    if (d.winner === 'draw') { expect(ga).toBe(50_000); expect(gb).toBe(50_000); }
    else {
      const [win, lose] = d.winner === 'a' ? [ga, gb] : [gb, ga];
      expect(win).toBe(50_000 + 950);
      expect(lose).toBe(49_000);
      expect(d.gold).toBe(d.winner === 'b' ? 950 : -1000);
      const flow = w.db.prepare("SELECT * FROM econ_flows WHERE kind = 'room'").all() as { gold: number }[];
      expect(flow).toHaveLength(1);
      expect(flow[0].gold).toBe(950);
    }
    expect(w.total()).toBe(before);
    expect(w.db.prepare("SELECT COUNT(*) AS n FROM holds WHERE status = 'held'").get()).toEqual({ n: 0 });
  });

  it('2v2: four players, two fights, one result for the side', async () => {
    const w = world(), ps = ['a', 'b', 'c', 'd'].map(s => w.join(s));
    const before = w.total();
    const id = (await ps[0].create({ size: 2, stake: 500 })).ret.card!.id;
    expect((await ps[1].sit(id, 'a')).ret.card!.a.filter(Boolean)).toHaveLength(2);
    expect((await ps[2].sit(id, 'a')).ret.msg).toMatch(/เต็ม/);
    expect((await ps[2].sit(id, 'b')).ret.ok).toBe(true);
    const d = (await ps[3].sit(id, 'b')).ret.done!;
    expect(d.fights).toHaveLength(2);
    expect(DR.seriesResult(d.fights).winner).toBe(d.winner);
    for (const p of ps) await p.claim();
    expect(w.total()).toBe(before);
    if (d.winner !== 'draw') {
      const win = d.winner === 'a' ? [ps[0], ps[1]] : [ps[2], ps[3]], lose = d.winner === 'a' ? [ps[2], ps[3]] : [ps[0], ps[1]];
      for (const p of win) expect(p.gold()).toBe(50_000 + 475);
      for (const p of lose) expect(p.gold()).toBe(49_500);
    }
  });
});

describe('the room rules', () => {
  it('a team above the power ceiling cannot sit', async () => {
    const w = world(), a = w.join('a'), b = w.join('b');
    expect((await a.create({ cap: 10 })).ret.msg).toMatch(/เกินเพดาน/);
    const weak = [a.sheet()[0], null, null, null, null];
    const power = (await a.cmd('roomCreate', { size: 1, cap: 0, stake: 0, open: true, sheet: weak })).ret.card!.a[0]!.power;
    const id = (await a.cmd('roomCreate', { size: 1, cap: power, stake: 0, open: true, sheet: weak })).ret.card!.id;
    expect((await b.sit(id)).ret.msg).toMatch(/เกินเพดาน/);
    expect((await b.cmd('roomJoin', { id, side: 'b', sheet: [b.sheet()[0], null, null, null, null], code: null })).ret.msg).toMatch(/เกินเพดาน|ชนะ|แพ้|เสมอ/);
  });

  it('a private room is not listed and needs its code', async () => {
    const w = world(), a = w.join('a'), b = w.join('b');
    const c = (await a.create({ open: false })).ret.card!;
    expect((await b.cmd('roomHome')).ret.view!.open).toHaveLength(0);
    expect((await b.sit(c.id)).ret.msg).toMatch(/รหัสห้อง/);
    expect((await b.cmd('roomFind', { code: 'ZZZZZZ' })).ret.ok).toBe(false);
    expect((await b.cmd('roomFind', { code: c.code!.toLowerCase() })).ret.card!.id).toBe(c.id);
    expect((await b.sit(c.id, 'b', c.code!)).ret.done).toBeTruthy();
  });

  it('locked below the arena floor; bad numbers are refused', async () => {
    const w = world(), low = w.join('low', { floor: 5 }), a = w.join('a');
    expect((await low.create()).ret.msg).toMatch(/ชั้น 10/);
    expect((await a.create({ size: 4 })).ok).not.toBe(true);
    expect((await a.create({ stake: ROOM.stake.max + 1 })).ok).not.toBe(true);
    expect((await a.create({ stake: -5 })).ok).not.toBe(true);
  });

  it('leaving gives the stake back; the owner leaving closes the room for everybody', async () => {
    const w = world(), ps = ['a', 'b', 'c'].map(s => w.join(s));
    const before = w.total();
    const id = (await ps[0].create({ size: 2, stake: 2000 })).ret.card!.id;
    await ps[1].sit(id, 'b');
    await ps[2].sit(id, 'a');
    expect(ps[1].gold()).toBe(48_000);
    expect((await ps[1].cmd('roomLeave', { id })).ret.ok).toBe(true);
    expect(ps[1].gold()).toBe(50_000);
    expect((await ps[0].cmd('roomLeave', { id })).ret.ok).toBe(true);
    expect(ps[0].gold()).toBe(50_000);
    expect(await ps[2].claim()).toBe(50_000);
    expect(w.total()).toBe(before);
    expect((await ps[1].sit(id, 'b')).ret.msg).toMatch(/ปิดไปแล้ว/);
  });

  it('a room nobody fills expires and returns the stake by mail', async () => {
    const w = world(), a = w.join('a'), b = w.join('b');
    const id = (await a.create({ stake: 700 })).ret.card!.id;
    w.at(T0 + ROOM.ttlHours * HOUR + 1);
    expect(a.gold()).toBe(49_300);
    expect((await b.cmd('roomHome')).ret.view!.open).toHaveLength(0);
    expect((await b.sit(id)).ret.msg).toMatch(/ปิดไปแล้ว/);
    expect(await a.claim()).toBe(50_000);
    expect(roomsHousekeeping(w.db, w.now + 40 * DAY).rooms).toBe(1);
  });

  it('team snapshots of rooms survive the arena housekeeping', async () => {
    const w = world(), a = w.join('a');
    await a.create();
    arenaHousekeeping(w.db, w.now + 3 * HOUR + DAY);
    expect((w.db.prepare('SELECT COUNT(*) AS n FROM arena_snaps').get() as { n: number }).n).toBeGreaterThan(0);
  });
});

describe('who may play how often', () => {
  it('a free account gets ROOM.perDay.free a day (open seats count); a supporter gets more', async () => {
    const w = world(), a = w.join('a'), sup = w.join('sup');
    w.supporter(sup.account);
    const others = Array.from({ length: ROOM.perDay.free + 1 }, (_, i) => w.join('o' + i));
    for (let i = 0; i < ROOM.perDay.free; i++) {
      const id = (await others[i].create()).ret.card!.id;
      expect((await a.sit(id)).ret.done).toBeTruthy();
    }
    const last = (await others[ROOM.perDay.free].create()).ret.card!.id;
    const r = await a.sit(last);
    expect(r.ret.msg).toMatch(/ครบ 5 ครั้ง/);
    expect((await a.cmd('roomHome')).ret.view).toMatchObject({ used: ROOM.perDay.free, limit: ROOM.perDay.free, supporter: false });
    expect((await sup.cmd('roomHome')).ret.view).toMatchObject({ limit: ROOM.perDay.supporter, supporter: true });
    // the next arena day
    w.at(T0 + 19 * HOUR);
    expect((await a.sit(last)).ret.done).toBeTruthy();
  });

  it('at most ROOM.openMax open rooms at once', async () => {
    const w = world(), a = w.join('a');
    for (let i = 0; i < ROOM.openMax; i++) expect((await a.create()).ret.ok).toBe(true);
    expect((await a.create()).ret.msg).toMatch(/ไม่เกิน 3 ห้อง/);
  });
});

describe('a stake is player-to-player value: the economy guards apply', () => {
  it('a new account cannot stake but can play friendly rooms', async () => {
    const w = world(), a = w.join('a', { gate: false });
    expect((await a.create({ stake: 100 })).ret.msg).toMatch(/ยังวางเดิมพันไม่ได้/);
    expect((await a.create()).ret.ok).toBe(true);
  });
  it('not enough Gold, the same network, and too many meetings of one pair are refused', async () => {
    const w = world(), a = w.join('a', { ip: 'same' }), b = w.join('b', { ip: 'same' }), poor = w.join('p', { gold: 10 }), c = w.join('c'), d = w.join('d');
    expect((await poor.create({ stake: 100 })).ret.msg).toMatch(/ไม่พอ/);
    const id = (await a.create({ stake: 100 })).ret.card!.id;
    expect((await b.sit(id)).ret.msg).toMatch(/เครือข่ายเดียวกัน/);
    w.supporter(c.account); w.supporter(d.account);
    let n = 0;
    for (let i = 0; i < 12 && n < GUARD.daily.pairTrades; i++) {
      const rid = (await c.create({ stake: 10 })).ret.card!.id;
      const r = await d.sit(rid);
      expect(r.ret.ok).toBe(true);
      if (r.ret.done!.winner !== 'draw') n++;
    }
    const rid = (await c.create({ stake: 10 })).ret.card!.id;
    expect((await d.sit(rid)).ret.msg).toMatch(/ไม่เกิน 5 ครั้ง/);
  });
  it('winnings stop at the daily Gold ceiling: a stake that could pass it is refused at the door', async () => {
    const w = world(), a = w.join('a'), b = w.join('b');
    w.db.prepare("INSERT INTO econ_flows (ts, kind, ref, payer, payee, gold) VALUES (?, 'listing', 1, 'x', ?, ?)").run(w.now, a.account, GUARD.daily.goldIn - 500);
    expect((await a.create({ stake: 1000 })).ret.msg).toMatch(/เดิมพันสูงเกินไป/);
    expect((await a.create({ stake: 500 })).ret.ok).toBe(true);
    void b;
  });
});
