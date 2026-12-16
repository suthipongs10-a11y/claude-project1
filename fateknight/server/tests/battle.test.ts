import { afterEach, describe, expect, it } from 'vitest';
import { edit, ledgerRows, makeServer, signalsOf } from './helpers.js';
import { veteran } from './fixtures.js';
import { runToEnd, summarize, compare } from '../src/verify.js';
import { Q } from '../src/shared.js';
import type { BattleState, Profile } from '../src/shared.js';

let close: (() => Promise<unknown>) | undefined;
afterEach(async () => { await close?.(); close = undefined; });
const setup = async () => { const s = await makeServer({}, { global: 100_000, cmdPerMin: 100_000 }); close = () => s.app.close(); return s; };

/** what an honest client reports: it plays the battle state it was given to the end */
const honest = (s: BattleState) => { const end = summarize(runToEnd(s)); return { result: end.result, time: end.time, units: end.units }; };
const strong = (floor: number) => (p: Profile) => { const v = veteran(p.seed, floor); Object.assign(p, v); };

describe('verify.ts', () => {
  it('re-running a battle state is deterministic and does not touch the input', () => {
    const p = veteran('det', 12);
    Q.refreshQuests(p, Date.now());
    const { towerFight } = require_fixtures();
    const s = towerFight(p, 12);
    const json = JSON.stringify(s);
    const a = summarize(runToEnd(s)), b = summarize(runToEnd(s));
    expect(a).toEqual(b);
    expect(JSON.stringify(s)).toBe(json);
    expect(compare({ result: a.result, time: a.time, units: a.units }, a)).toEqual([]);
    expect(compare({ result: a.result === 'win' ? 'loss' : 'win' }, a)).toHaveLength(1);
    expect(compare({ result: a.result, units: a.units.map(u => ({ ...u, hp: u.hp + 50 })) }, a).length).toBeGreaterThan(0);
  });
});

import * as F from './fixtures.js';
const require_fixtures = () => F;

describe('tower battle through commands', () => {
  it('start -> node -> battle issued by the server -> honest report verified; an instant report advances the run but pays nothing', async () => {
    const { player, db } = await setup();
    const pl = await player({ profile: strong(8) });
    expect((await pl.cmd('startRun', { base: 0 })).body.ok).toBe(true);
    const node = await pl.cmd('chooseNode', { idx: 0 });
    expect(node.body.ok).toBe(true);
    const battle = node.body.delta.set.run.battle;
    expect(battle.state.phase).not.toBe('done');
    // nothing else may happen while the battle is pending
    const busy = await pl.cmd('summon', { n: 1 });
    expect(busy.body.ok).toBe(false);
    expect(busy.body.refused).toBe(true); // the client shows msg and keeps this away from the screen's callback
    expect(busy.body.msg).toBe('มีการต่อสู้ค้างอยู่ — รอผลก่อน');
    expect(signalsOf(db, pl.accountId, 'impossible_sequence')).toHaveLength(1);
    const claim = honest(battle.state);
    const fin = await pl.cmd('battleFinish', { claim });
    expect(fin.body.ok).toBe(true);
    expect(fin.body.verify.match).toBe(true);
    expect(fin.body.ret.won).toBe(claim.result === 'win');
    const sp = pl.server();
    expect(sp.run!.battle).toBeUndefined();
    // reported far faster than the fight could be watched: the run goes on, the fight pays nothing (src/engine.ts tooFast)
    if (claim.result === 'win') { expect(sp.run!.loot.gold).toBe(0); expect(sp.run!.floor).toBe(2); expect(fin.body.ret.tooFast).toBe(true); }
    const row = ledgerRows(db, pl.accountId).find(r => r.cmd === 'battleFinish')!;
    expect(row.note).toMatch(/^verified/);
    // reported far faster than the fight could be watched
    expect(signalsOf(db, pl.accountId, 'battle_too_fast')).toHaveLength(1);
  });

  it('a forged result is ignored: the server pays what its own run says and logs a mismatch', async () => {
    const { player, db } = await setup();
    // a weak party at a hard boss: the server's run is a loss
    const pl = await player({ profile: p => { p.stats.highestFloor = 10; p.stats.runs = 3; p.stats.clears = 1; } });
    expect((await pl.cmd('startRun', { base: 10 })).body.ok).toBe(true);
    const node = await pl.cmd('chooseNode', { idx: 0 });
    const truth = honest(node.body.delta.set.run.battle.state);
    expect(truth.result).toBe('loss');
    const forged = { result: 'win', time: 12.5, units: truth.units.map(u => ({ ...u, alive: true, hp: 999 })) };
    const fin = await pl.cmd('battleFinish', { claim: forged });
    expect(fin.body.ok).toBe(true);
    expect(fin.body.verify.match).toBe(false);
    expect(fin.body.ret.won).toBe(false);
    expect(fin.body.ret.runOver).toBe('wiped');
    const sp = pl.server();
    expect(sp.run!.done).toBe('wiped');
    expect(sp.res.gold).toBe(400); // nothing banked
    const sig = signalsOf(db, pl.accountId, 'battle_mismatch');
    expect(sig).toHaveLength(1);
    expect(JSON.parse(sig[0].detail).diffs[0]).toMatch(/result win != loss/);
    expect((await pl.cmd('closeRun')).body.ok).toBe(true);
  });

  it('a finish without a pending battle, or replayed, never pays twice', async () => {
    const { player } = await setup();
    const pl = await player({ profile: strong(8) });
    await pl.cmd('startRun', { base: 0 });
    const node = await pl.cmd('chooseNode', { idx: 0 });
    const claim = honest(node.body.delta.set.run.battle.state);
    const base = pl.rev;
    const a = await pl.cmd('battleFinish', { claim }, { key: 'finish-once-1', baseRev: base });
    const goldAfter = pl.server().run!.loot.gold;
    const b = await pl.cmd('battleFinish', { claim }, { key: 'finish-once-1', baseRev: base });
    expect(b.body).toEqual(a.body);
    const c = await pl.cmd('battleFinish', { claim });
    expect(c.body.ok).toBe(false);
    expect(pl.server().run!.loot.gold).toBe(goldAfter);
  });

  it('run screen rules: hub commands during a climb are refused; gear only at safe spots', async () => {
    const { player, db } = await setup();
    const pl = await player({ profile: strong(8) });
    await pl.cmd('startRun', { base: 0 });
    expect((await pl.cmd('summon', { n: 1 })).body.ok).toBe(false);
    expect((await pl.cmd('enhance', { itemId: 'gx0' })).body.ok).toBe(false);
    const k = pl.server().formation[0]!;
    expect((await pl.cmd('unequip', { uuid: k, slot: 'main' })).body.ok).toBe(false);
    expect(signalsOf(db, pl.accountId, 'impossible_sequence').length).toBe(3);
    // retreat between floors ends the climb
    expect((await pl.cmd('retreat', { useSeal: true })).body.ok).toBe(true);
    expect((await pl.cmd('closeRun')).body.ok).toBe(true);
    expect(pl.server().run).toBeUndefined();
  });

  it('a whole climb of floors 1-3 through commands (battles, events, shop)', async () => {
    const { player } = await setup();
    const pl = await player({ profile: strong(12) });
    await pl.cmd('startRun', { base: 0 });
    for (let guard = 0; guard < 12; guard++) {
      const sp = pl.server();
      if (!sp.run || sp.run.done || sp.run.floor > 3) break;
      const r = await pl.cmd('chooseNode', { idx: 0 });
      expect(r.body.ok).toBe(true);
      const after = pl.server().run!;
      if (after.battle) {
        const fin = await pl.cmd('battleFinish', { claim: honest(after.battle.state) });
        expect(fin.body.verify.match).toBe(true);
      } else if (after.event) {
        expect((await pl.cmd('eventChoose', { idx: 0 })).status).toBe(200);
      } else if (after.shop && after.shop.floor === after.floor) {
        await pl.cmd('shopBuy', { which: 'seal' });
        expect((await pl.cmd('leaveShop')).body.ok).toBe(true);
      }
    }
    expect(pl.server().stats.highestFloor).toBeGreaterThanOrEqual(2);
  });
});

describe('quest battles', () => {
  it('accept -> start with a team -> verified finish -> claim the sealed reward (owner only)', async () => {
    const { player, db } = await setup();
    const pl = await player({ profile: strong(25) });
    const view = (await pl.state()).profile;
    const board = view.quests!.board!.writs;
    expect(board.length).toBeGreaterThan(0);
    let won = false;
    for (const w of board) {
      const acc = await pl.cmd('questAccept', { id: w.id });
      if (!acc.body.ok) continue;
      const sheet = pl.server().formation;
      const st = await pl.cmd('questStart', { writId: w.id, sheet });
      if (!st.body.ok) continue;
      const qb = pl.server().quests!.battle!;
      const fin = await pl.cmd('questFinish', { claim: honest(qb.state) });
      expect(fin.body.ok).toBe(true);
      expect(fin.body.verify.match).toBe(true);
      if (fin.body.ret.claimable) {
        won = true;
        const goldBefore = pl.server().res.gold;
        const c = await pl.cmd('questClaim', { id: w.id });
        expect(c.body.ok).toBe(true);
        expect(pl.server().res.gold).toBeGreaterThan(goldBefore);
        expect((await pl.cmd('questClaim', { id: w.id })).body.ok).toBe(false);
        break;
      }
    }
    if (!won) {
      // no win on this board: the claim path is still exercised on a writ marked done server-side
      edit(db, pl.accountId, p => { const w = Q.questSave(p).held[0]; w.status = 'done'; });
      await pl.state();
      const id = Q.questSave(pl.server()).held[0].id;
      expect((await pl.cmd('questClaim', { id })).body.ok).toBe(true);
    }
  });

  it('questDrop settles like a finish (dropping a lost fight saves nothing)', async () => {
    const { player } = await setup();
    const pl = await player({ profile: strong(25) });
    // the board is rolled from the clock: not every writ can be taken by this party, so use the first one that can
    let started = false;
    for (const w of (await pl.state()).profile.quests!.board!.writs) {
      if (!(await pl.cmd('questAccept', { id: w.id })).body.ok) continue;
      if ((await pl.cmd('questStart', { writId: w.id, sheet: pl.server().formation })).body.ok) { started = true; break; }
      await pl.cmd('questAbandon', { id: w.id });
    }
    expect(started).toBe(true);
    const d = await pl.cmd('questDrop');
    expect(d.body.ok).toBe(true);
    expect(d.body.verify).toBeDefined();
    expect(pl.server().quests!.battle).toBeUndefined();
  });
});

describe('iso escort quests (แบบลาน) through commands', () => {
  /** a veteran with the two tester escort writs (convoy + hold), their foes tuned easy or deadly */
  const withEscorts = (tune: (w: Q.Writ) => void) => (p: Profile) => {
    strong(25)(p);
    for (const w of Q.giftEscort(p, Date.now())) { w.spec.mods = []; w.spec.cond = {}; tune(w); }
  };
  const escorts = (p: Profile) => Q.questSave(p).held.filter(w => w.type === 'guard');

  it('an honest report is re-simulated on the field and matches; the won writ pays its grade bonus', async () => {
    const { player, db } = await setup();
    const pl = await player({ profile: withEscorts(w => { w.spec.hp = 0.05; w.spec.atk = 0.05; }) });
    const ws = escorts(pl.server());
    expect(ws.map(w => w.spec.field!.mode).sort()).toEqual(['convoy', 'hold']);
    for (const w of ws) {
      // one knight cannot fill every slot
      const one = pl.server().formation.find(u => u)!;
      const dup = await pl.cmd('questStart', { writId: w.id, sheet: [one, one, one, one, one] });
      expect(dup.body.ok).toBe(false);
      expect(pl.server().quests!.battle).toBeUndefined();
      expect((await pl.cmd('questStart', { writId: w.id, sheet: pl.server().formation })).body.ok).toBe(true);
      const qb = pl.server().quests!.battle!;
      expect(qb.state.field).toBeDefined();
      const claim = honest(qb.state);
      expect(claim.units.some(u => u.id === 'cart')).toBe(true);
      const fin = await pl.cmd('questFinish', { claim });
      expect(fin.body.ok).toBe(true);
      expect(fin.body.verify.match).toBe(true);
      expect(fin.body.ret.won).toBe(true);
      expect(fin.body.ret.cart.grade).toBe('clean');
      const held = Q.writOf(pl.server(), w.id)!;
      expect(held.reward.bonus!.grade).toBe('clean');
      const g0 = pl.server().res.gold;
      expect((await pl.cmd('questClaim', { id: w.id })).body.ok).toBe(true);
      expect(pl.server().res.gold - g0).toBe(held.reward.gold + held.reward.bonus!.gold);
    }
    expect(ledgerRows(db, pl.accountId).filter(r => r.cmd === 'questFinish').every(r => /^verified win/.test(String(r.note)))).toBe(true);
  });

  it('a forged report (the cart "saved") is caught: the server\'s own run is what counts', async () => {
    const { player, db } = await setup();
    // a frail cart against strong raiders: the honest run loses the cart
    const pl = await player({ profile: withEscorts(w => { w.spec.hp = 3; w.spec.atk = 3; w.spec.field!.hp = 0.05; }) });
    const w = escorts(pl.server()).find(x => x.spec.field!.mode === 'hold')!;
    expect((await pl.cmd('questStart', { writId: w.id, sheet: pl.server().formation })).body.ok).toBe(true);
    const qb = pl.server().quests!.battle!;
    const truth = honest(qb.state);
    expect(truth.result).toBe('loss');
    const forged = { ...truth, result: 'win' as const, units: truth.units.map(u => (u.id === 'cart' ? { ...u, hp: 999, alive: true } : u)) };
    const fin = await pl.cmd('questFinish', { claim: forged });
    expect(fin.body.ok).toBe(true);
    expect(fin.body.verify.match).toBe(false);
    expect(fin.body.verify.result).toBe('loss');
    expect(fin.body.ret.won).toBe(false);
    expect(fin.body.ret.claimable).toBe(false);
    const held = Q.writOf(pl.server(), w.id)!;
    expect(held.status).toBe('accepted');
    expect(held.attemptsLeft).toBe(Q.CITY_ATTEMPTS - 1);
    expect(held.reward.bonus).toBeUndefined();
    expect(signalsOf(db, pl.accountId, 'battle_mismatch')).toHaveLength(1);
    // injuries, never deaths
    expect(pl.server().roster.some(k => k.life === 'fallen')).toBe(false);
  });
});

describe('training grounds', () => {
  it('practice spar through commands, verified', async () => {
    const { player } = await setup();
    const pl = await player({ profile: strong(8) });
    const r = pl.server().roster.map(k => k.uuid);
    expect((await pl.cmd('trainSheet', { sheet: 'sparA', slots: [r[0], r[1], null, null, null] })).body.ok).toBe(true);
    expect((await pl.cmd('trainSheet', { sheet: 'sparB', slots: [r[2], r[3], null, null, null] })).body.ok).toBe(true);
    expect((await pl.cmd('sparStart', { practice: true })).body.ok).toBe(true);
    const s = pl.server().train.battle!.state;
    const fin = await pl.cmd('trainingFinish', { claim: honest(s) });
    expect(fin.body.ok).toBe(true);
    expect(fin.body.verify.match).toBe(true);
    expect(fin.body.ret.kind).toBe('spar');
  });
});
