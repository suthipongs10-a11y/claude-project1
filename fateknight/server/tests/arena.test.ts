/**
 * The online arena (src/arena.ts) through the real command engine, with a controllable clock.
 */
import { describe, expect, it } from 'vitest';
import { openDb, MIGRATIONS } from '../src/db.js';
import { createAccount } from '../src/auth.js';
import { runCommand, type Engine } from '../src/engine.js';
import { insertProfile, loadRow } from '../src/store.js';
import { arenaHousekeeping } from '../src/arena.js';
import { runToEnd, summarize } from '../src/verify.js';
import { A } from '../src/shared.js';
import type { ArenaRet, MatchInit, Profile } from '../src/shared.js';
import { veteran } from './fixtures.js';
import { signalsOf } from './helpers.js';

const { ARENA } = A;
const DAY = 864e5, MIN = 6e4;
/** 2026-12-10 12:00 Thai */
const T0 = Date.UTC(2026, 11, 10, 5);

function world() {
  const db = openDb(':memory:');
  let now = T0;
  const verified: number[] = [];
  const e: Engine = { db, now: () => now, verify: async s => { verified.push(1); return runToEnd(s); } };
  let keyN = 0;
  const join = (seed: string, floor = 12) => {
    const account = createAccount(db);
    // a seed shaped like a real server secret (view.ts swaps it out of every answer, so it must not be a common word)
    const p = veteran(`srv-arena-test-${seed}`, floor);
    insertProfile(db, account, p, 'new');
    const cmd = async (name: string, args: Record<string, unknown> = {}, key = `k${++keyN}`) => {
      const r = await runCommand(e, { account, cmd: name, args, baseRev: loadRow(db, account)!.rev, key });
      return r.body as { ok: boolean; rev: number; ret: ArenaRet; msg?: string; delta?: unknown };
    };
    const prof = () => JSON.parse(loadRow(db, account)!.data) as Profile;
    const sheet = () => prof().formation.slice(0, 5);
    return { account, cmd, prof, sheet };
  };
  return { db, e, join, verified, at: (t: number) => { now = t; }, get now() { return now; } };
}
type Who = ReturnType<ReturnType<typeof world>['join']>;
const honest = (m: MatchInit) => { const s = summarize(runToEnd(A.createPvp(m.att, m.def, m.seed))); return { result: s.result, time: s.time, units: s.units }; };

async function fight(w: ReturnType<typeof world>, who: Who, pick = 1, refresh = false) {
  const o = (await who.cmd('arenaOpponents', { refresh })).ret.opps!;
  const st = await who.cmd('arenaStart', { opp: o[pick].id, sheet: who.sheet() });
  expect(st.ok).toBe(true);
  w.at(w.now + 3 * MIN);
  const fin = await who.cmd('arenaFinish', { id: st.ret.match!.id, claim: honest(st.ret.match!) });
  return { st, fin, opp: o[pick] };
}

describe('arena tables', () => {
  it('migration 4 creates the arena tables on an old file', () => {
    expect(MIGRATIONS.length).toBeGreaterThanOrEqual(4); // later migrations append (5: tower board + chat)
    const db = openDb(':memory:');
    const t = (db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name LIKE 'arena_%'").all() as { name: string }[]).map(r => r.name).sort();
    expect(t).toEqual(['arena_bot_adj', 'arena_matches', 'arena_players', 'arena_season', 'arena_snaps']);
  });
});

describe('importing an offline save with an arena record', () => {
  it('keeps a small purse of coins and tickets, drops the offline arena, rejects more than the caps', async () => {
    const { checkImport } = await import('../src/importSave.js');
    const { GA } = await import('../src/shared.js');
    const p = veteran('fk-arena-local', 18);
    p.stats.runs = 6; p.stats.clears = 1;
    GA.giftArena(p);
    GA.arenaHome(p, T0);
    expect(p.arena).toBeDefined();
    const ok = checkImport(JSON.parse(JSON.stringify(p)), 1);
    expect(ok.errors).toEqual([]);
    expect(ok.profile!.arena).toBeUndefined();
    expect(ok.profile!.res.arenaCoin).toBe(600);
    expect(ok.notes.join(' ')).toContain('offline arena');
    p.res.arenaCoin = 50_000;
    expect(checkImport(JSON.parse(JSON.stringify(p)), 1).errors.join(' ')).toContain('res.arenaCoin');
    // an old save without the arena resources still imports
    const old = veteran('fk-arena-old', 18);
    old.stats.runs = 6; old.stats.clears = 1;
    delete (old.res as Partial<typeof old.res>).arenaCoin;
    delete (old.res as Partial<typeof old.res>).arenaTicket;
    expect(checkImport(JSON.parse(JSON.stringify(old)), 1).errors).toEqual([]);
  });
});

describe('arena commands', () => {
  it('locked below floor 10: home answers a locked view, the rest refuse', async () => {
    const w = world();
    const a = w.join('low', 5);
    const h = await a.cmd('arenaHome');
    expect(h.ok).toBe(true);
    expect(h.ret.view!.unlocked).toBe(false);
    expect((await a.cmd('arenaOpponents', { refresh: false })).ok).toBe(false);
    expect(w.db.prepare('SELECT COUNT(*) n FROM arena_players').get()).toEqual({ n: 0 });
  });

  it('happy path: home -> opponents -> start (ticket spent) -> finish re-run by the server -> rating, reward, ledger', async () => {
    const w = world();
    const a = w.join('happy');
    const h = await a.cmd('arenaHome');
    expect(h.ret.view!.rating).toBe(1000);
    expect(a.prof().res.arenaTicket).toBe(ARENA.tickets.daily);
    expect(h.ret.view!.defence.faces.length).toBe(5);
    const o = (await a.cmd('arenaOpponents', { refresh: false })).ret.opps!;
    expect(o.map(x => x.band)).toEqual(['below', 'near', 'above']);
    const st = await a.cmd('arenaStart', { opp: o[0].id, sheet: a.sheet() });
    expect(st.ok).toBe(true);
    expect(a.prof().res.arenaTicket).toBe(ARENA.tickets.daily - 1);
    const m = st.ret.match!;
    expect(m.seed).toMatch(/^arena\|[0-9a-f]{32}$/);
    // one attack at a time
    expect((await a.cmd('arenaStart', { opp: o[1].id, sheet: a.sheet() })).ok).toBe(false);
    w.at(w.now + 3 * MIN);
    const coins = a.prof().res.arenaCoin;
    const claim = honest(m);
    const fin = await a.cmd('arenaFinish', { id: m.id, claim });
    expect(fin.ok).toBe(true);
    const r = fin.ret.result!;
    expect(r.won).toBe(claim.result === 'win');
    expect(a.prof().res.arenaCoin - coins).toBe(r.reward.arenaCoin);
    expect(r.reward.arenaCoin).toBe(r.won ? ARENA.reward.win.coin : ARENA.reward.loss.coin);
    expect(fin.ret.view!.rating).toBe(1000 + r.delta);
    const row = w.db.prepare('SELECT * FROM arena_matches WHERE id = ?').get(Number(m.id)) as { status: string; verify_ms: number };
    expect(row.status).toBe('done');
    expect(row.verify_ms).toBeGreaterThanOrEqual(0);
    const led = w.db.prepare("SELECT note FROM ledger WHERE account_id = ? AND cmd = 'arenaFinish'").get(a.account) as { note: string };
    expect(led.note).toMatch(/^arena #\d+ vs .* verify=\d+ms$/);
    expect(signalsOf(w.db, a.account)).toEqual([]);
    // reported twice: nothing pending any more
    expect((await a.cmd('arenaFinish', { id: m.id, claim })).ok).toBe(false);
    // the log and the replay
    const log = (await a.cmd('arenaLog')).ret.rows!;
    expect(log[0]).toMatchObject({ id: m.id, kind: 'att', won: r.won, delta: r.delta });
    const rep = (await a.cmd('arenaReplay', { id: m.id })).ret.match!;
    expect(rep.seed).toBe(m.seed);
    expect(honest(rep)).toEqual(claim);
  });

  it('a forged claim changes nothing: the server result stands and the mismatch is signalled', async () => {
    const w = world();
    const a = w.join('forge', 12);
    await a.cmd('arenaHome');
    const o = (await a.cmd('arenaOpponents', { refresh: false })).ret.opps!;
    // the strongest offer: the most likely loss
    const st = await a.cmd('arenaStart', { opp: o[2].id, sheet: a.sheet() });
    const m = st.ret.match!;
    const truth = honest(m);
    const forged = { result: truth.result === 'win' ? 'loss' : 'win', time: 1, units: truth.units.map(u => ({ ...u, hp: 99999, alive: true })) };
    const fin = await a.cmd('arenaFinish', { id: m.id, claim: forged });
    expect(fin.ok).toBe(true);
    expect(fin.ret.result!.won).toBe(truth.result === 'win');
    expect(signalsOf(w.db, a.account, 'battle_mismatch')).toHaveLength(1);
    expect(signalsOf(w.db, a.account, 'battle_too_fast')).toHaveLength(1);
  });

  it('a replayed idempotency key returns the first answer and spends nothing twice', async () => {
    const w = world();
    const a = w.join('idem');
    await a.cmd('arenaHome');
    const o = (await a.cmd('arenaOpponents', { refresh: false })).ret.opps!;
    const one = await a.cmd('arenaStart', { opp: o[1].id, sheet: a.sheet() }, 'same-key-000001');
    const t = a.prof().res.arenaTicket;
    // the same request again (a retry after a lost answer): same answer, no second ticket, no second match
    const acc = a.account;
    const again = await runCommand(w.e, { account: acc, cmd: 'arenaStart', args: { opp: o[1].id, sheet: a.sheet() }, baseRev: one.rev - 1, key: 'same-key-000001' });
    expect(again.replay).toBe(true);
    expect((again.body as { ret: ArenaRet }).ret.match!.id).toBe(one.ret.match!.id);
    expect(a.prof().res.arenaTicket).toBe(t);
    expect(w.db.prepare('SELECT COUNT(*) n FROM arena_matches').get()).toEqual({ n: 1 });
    w.at(w.now + 3 * MIN);
    const f1 = await a.cmd('arenaFinish', { id: one.ret.match!.id, claim: honest(one.ret.match!) }, 'fin-key-0000001');
    const verifiedOnce = w.verified.length;
    const f2 = await runCommand(w.e, { account: acc, cmd: 'arenaFinish', args: { id: one.ret.match!.id, claim: honest(one.ret.match!) }, baseRev: f1.rev - 1, key: 'fin-key-0000001' });
    expect(f2.replay).toBe(true);
    expect((f2.body as { ret: ArenaRet }).ret.result).toEqual(f1.ret.result);
    expect(w.verified.length).toBe(verifiedOnce);
  });

  it('an attack not reported in time is a loss with no reward; the ticket stays spent', async () => {
    const w = world();
    const a = w.join('abandon');
    await a.cmd('arenaHome');
    const o = (await a.cmd('arenaOpponents', { refresh: false })).ret.opps!;
    const st = await a.cmd('arenaStart', { opp: o[1].id, sheet: a.sheet() });
    const coins = a.prof().res.arenaCoin, tickets = a.prof().res.arenaTicket;
    w.at(w.now + (ARENA.pendingMin + 1) * MIN);
    const fin = await a.cmd('arenaFinish', { id: st.ret.match!.id, claim: honest(st.ret.match!) });
    expect(fin.ok).toBe(false);
    const h = await a.cmd('arenaHome');
    expect(h.ret.view!.pending).toBeUndefined();
    expect(h.ret.view!.rating).toBeLessThan(1000);
    expect(a.prof().res.arenaCoin).toBe(coins);
    expect(a.prof().res.arenaTicket).toBe(tickets);
    const row = w.db.prepare('SELECT status, won FROM arena_matches').get();
    expect(row).toEqual({ status: 'abandoned', won: 0 });
    expect((await a.cmd('arenaReplay', { id: st.ret.match!.id })).ok).toBe(false);
  });

  it('the nightly housekeeping settles abandoned attacks of players who never came back', async () => {
    const w = world();
    const a = w.join('gone');
    await a.cmd('arenaHome');
    const o = (await a.cmd('arenaOpponents', { refresh: false })).ret.opps!;
    await a.cmd('arenaStart', { opp: o[1].id, sheet: a.sheet() });
    expect(arenaHousekeeping(w.db, w.now).abandoned).toBe(0);
    const r = arenaHousekeeping(w.db, w.now + DAY);
    expect(r.abandoned).toBe(1);
    expect(w.db.prepare('SELECT status FROM arena_matches').get()).toEqual({ status: 'abandoned' });
    // 40 days later the match and its snapshots are gone
    const later = arenaHousekeeping(w.db, w.now + 40 * DAY);
    expect(later.matches).toBe(1);
    expect(later.snaps).toBeGreaterThan(0);
  });

  it('the same opponent at most twice a day; a revenge is free of that limit, once', async () => {
    const w = world();
    const a = w.join('pairA', 12), b = w.join('pairB', 12);
    await a.cmd('arenaHome');
    await b.cmd('arenaHome');
    // a one-knight defence: A wins, so B has a lost defence to avenge
    await b.cmd('arenaDefence', { sheet: [b.sheet()[0], null, null, null, null] });
    // B is A's only real opponent near its rating
    const opps = (await a.cmd('arenaOpponents', { refresh: false })).ret.opps!;
    const bPub = (w.db.prepare('SELECT pub FROM arena_players WHERE account_id = ?').get(b.account) as { pub: string }).pub;
    const target = opps.find(x => x.id === bPub);
    expect(target).toBeDefined();
    for (let i = 0; i < 2; i++) {
      const st = await a.cmd('arenaStart', { opp: bPub, sheet: a.sheet() });
      expect(st.ok).toBe(true);
      w.at(w.now + 3 * MIN);
      await a.cmd('arenaFinish', { id: st.ret.match!.id, claim: honest(st.ret.match!) });
    }
    const third = await a.cmd('arenaStart', { opp: bPub, sheet: a.sheet() });
    expect(third.ok).toBe(false);
    expect(third.msg).toContain('วันละ');
    // refreshing never offers B to A again today
    for (let i = 0; i < 3; i++) expect((await a.cmd('arenaOpponents', { refresh: true })).ret.opps!.some(x => x.id === bPub)).toBe(false);
    // B sees the defences in its log; a lost one can be avenged once
    const log = (await b.cmd('arenaLog')).ret.rows!.filter(x => x.kind === 'def');
    expect(log).toHaveLength(2);
    const lost = log.find(x => !x.won)!;
    expect(lost.canRevenge).toBe(true);
    // the revenge meets A's defence (A's strongest team), not the team A attacked with
    const rv = await b.cmd('arenaStart', { revenge: lost.id, sheet: b.sheet() });
    expect(rv.ok).toBe(true);
    expect(rv.ret.match!.revenge).toBe(true);
    w.at(w.now + 3 * MIN);
    await b.cmd('arenaFinish', { id: rv.ret.match!.id, claim: honest(rv.ret.match!) });
    expect((await b.cmd('arenaLog')).ret.rows!.find(x => x.id === lost.id)!.revenged).toBe(true);
    expect((await b.cmd('arenaStart', { revenge: lost.id, sheet: b.sheet() })).ok).toBe(false);
    // a new day: the limit is back
    w.at(w.now + DAY);
    expect((await a.cmd('arenaStart', { opp: bPub, sheet: a.sheet() })).msg).not.toContain('วันละ');
  });

  it('concurrent attacks on the same defender both settle, one after the other, from their own start ratings', async () => {
    const w = world();
    const d = w.join('def', 12), x = w.join('x', 12), y = w.join('y', 12);
    for (const p of [d, x, y]) await p.cmd('arenaHome');
    const dPub = (w.db.prepare('SELECT pub FROM arena_players WHERE account_id = ?').get(d.account) as { pub: string }).pub;
    // both attackers have D on offer
    for (const p of [x, y]) {
      for (let i = 0; i < 6 && !(await p.cmd('arenaOpponents', { refresh: i > 0 })).ret.opps!.some(o => o.id === dPub); i++);
    }
    const sx = await x.cmd('arenaStart', { opp: dPub, sheet: x.sheet() });
    const sy = await y.cmd('arenaStart', { opp: dPub, sheet: y.sheet() });
    expect(sx.ok && sy.ok).toBe(true);
    expect(sx.ret.match!.d.rating).toBe(1000);
    expect(sy.ret.match!.d.rating).toBe(1000);
    w.at(w.now + 3 * MIN);
    const [fx, fy] = await Promise.all([x.cmd('arenaFinish', { id: sx.ret.match!.id, claim: honest(sx.ret.match!) }), y.cmd('arenaFinish', { id: sy.ret.match!.id, claim: honest(sy.ret.match!) })]);
    expect(fx.ok && fy.ok).toBe(true);
    const dRating = (w.db.prepare('SELECT rating FROM arena_players WHERE account_id = ?').get(d.account) as { rating: number }).rating;
    const dd = (w.db.prepare('SELECT delta_d FROM arena_matches ORDER BY id').all() as { delta_d: number }[]).map(r => r.delta_d);
    expect(dRating).toBe(Math.max(A.leagueFloor(1000), 1000 + dd[0] + dd[1]));
    expect((await d.cmd('arenaLog')).ret.rows!.filter(r => r.kind === 'def')).toHaveLength(2);
  });

  it('tickets: 5 a day up to 10; refresh free 3 times then gold; daily chest once after a fight', async () => {
    const w = world();
    const a = w.join('tix');
    await a.cmd('arenaHome');
    expect(a.prof().res.arenaTicket).toBe(5);
    w.at(T0 + DAY);
    await a.cmd('arenaHome');
    expect(a.prof().res.arenaTicket).toBe(10);
    w.at(T0 + 3 * DAY);
    await a.cmd('arenaHome');
    expect(a.prof().res.arenaTicket).toBe(10);
    const g = a.prof().res.gold;
    for (let i = 0; i < ARENA.refresh.free; i++) await a.cmd('arenaOpponents', { refresh: true });
    expect(a.prof().res.gold).toBe(g);
    await a.cmd('arenaOpponents', { refresh: true });
    expect(a.prof().res.gold).toBe(g - ARENA.refresh.gold);
    expect((await a.cmd('arenaDaily')).ok).toBe(false);
    await fight(w, a);
    const c = a.prof().res.arenaCoin;
    const ch = await a.cmd('arenaDaily');
    expect(ch.ok).toBe(true);
    expect(a.prof().res.arenaCoin).toBeGreaterThan(c);
    expect((await a.cmd('arenaDaily')).ok).toBe(false);
  });

  it('reads that change nothing do not bump the profile revision', async () => {
    const w = world();
    const a = w.join('reads');
    const first = await a.cmd('arenaHome');
    const b1 = await a.cmd('arenaBoard');
    expect(b1.rev).toBe(first.rev);
    expect(b1.ret.board!.length).toBe(50);
    expect(b1.ret.me!.you).toBe(true);
    expect((await a.cmd('arenaLog')).rev).toBe(first.rev);
  });

  it('shop: weekly limits on the server copy', async () => {
    const w = world();
    const a = w.join('shop');
    await a.cmd('arenaHome');
    const acc = a.account;
    const row = loadRow(w.db, acc)!;
    const p = JSON.parse(row.data) as Profile;
    p.res.arenaCoin = 5000;
    w.db.prepare('UPDATE profiles SET data = ?, rev = rev + 1 WHERE account_id = ?').run(JSON.stringify(p), acc);
    expect((await a.cmd('arenaShop', { id: 'charm' })).ok).toBe(true);
    expect((await a.cmd('arenaShop', { id: 'charm' })).ok).toBe(false);
    expect((await a.cmd('arenaShop', { id: 'stone' })).ok).toBe(false);
    expect((await a.cmd('arenaShop', { id: 'stone', family: 'martial' })).ok).toBe(true);
    expect(a.prof().stones?.martial).toBe(1);
    expect(a.prof().res.arenaCoin).toBe(5000 - 400 - 450);
    w.at(T0 + 7 * DAY);
    expect((await a.cmd('arenaShop', { id: 'charm' })).ok).toBe(true);
  });

  it('season roll-over: claim by the best league, soft reset, then the claim pays once', async () => {
    const w = world();
    const a = w.join('season');
    await a.cmd('arenaHome');
    for (let i = 0; i < ARENA.season.minFights; i++) { await fight(w, a, 0, true); w.at(w.now + 1); }
    w.db.prepare('UPDATE arena_players SET rating = 1700, best = ? WHERE account_id = ?').run(A.leagueIx(1700), a.account);
    const s = (await a.cmd('arenaHome')).ret.view!.season;
    w.at(A.seasonEnd(s) + 3_600_000);
    const h = (await a.cmd('arenaHome')).ret.view!;
    expect(h.season).toBe(s + 1);
    expect(h.rating).toBe(A.softReset(1700));
    expect(h.seasonClaim).toEqual({ season: s, league: A.leagueIx(1700) });
    const sh = a.prof().res.shards;
    const c = await a.cmd('arenaSeason');
    expect(c.ok).toBe(true);
    expect(a.prof().res.shards - sh).toBe(A.seasonReward(A.leagueIx(1700)).shards);
    expect((await a.cmd('arenaSeason')).ok).toBe(false);
  });

  it('defence: explicit one frozen as set; the opponent sees exactly that team', async () => {
    const w = world();
    const d = w.join('frozen', 12), x = w.join('seer', 12);
    await d.cmd('arenaHome');
    const sheet = d.sheet();
    const one = [sheet[0], null, null, null, null];
    expect((await d.cmd('arenaDefence', { sheet: one })).ok).toBe(true);
    await x.cmd('arenaHome');
    const dPub = (w.db.prepare('SELECT pub FROM arena_players WHERE account_id = ?').get(d.account) as { pub: string }).pub;
    let card;
    for (let i = 0; i < 6 && !card; i++) card = (await x.cmd('arenaOpponents', { refresh: i > 0 })).ret.opps!.find(o => o.id === dPub);
    expect(card?.faces.length).toBe(1);
    expect((await d.cmd('arenaDefence', { sheet: null })).ret.view!.defence.faces.length).toBe(5);
  });
});
