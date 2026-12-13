import { afterEach, describe, expect, it } from 'vitest';
import { edit, makeServer, signalsOf } from './helpers.js';
import { veteran } from './fixtures.js';
import { runToEnd, summarize } from '../src/verify.js';
import { HIRE, hireHousekeeping, adminCancelJob, depositOf } from '../src/hire.js';
import { feeOf } from '../src/econ.js';
import { GUARD } from '../src/guard.js';
import { aliasOf } from '../src/view.js';
import { Q } from '../src/shared.js';
import type { BattleState, Profile } from '../src/shared.js';

let close: (() => Promise<unknown>) | undefined;
afterEach(async () => { await close?.(); close = undefined; });
/** players here have passed the trade gate (tests/guard.test.ts covers the gate itself) */
const setup = async () => {
  const s = await makeServer({}, { global: 100_000, cmdPerMin: 100_000 });
  close = () => s.app.close();
  const player = s.player;
  s.player = async o => { const pl = await player(o); s.db.prepare('INSERT OR IGNORE INTO econ_gate (account_id, passed_at) VALUES (?, 0)').run(pl.accountId); return pl; };
  return s;
};
type S = Awaited<ReturnType<typeof setup>>;
type Pl = Awaited<ReturnType<S['player']>>;
const honest = (s: BattleState) => { const end = summarize(runToEnd(s)); return { result: end.result, time: end.time, units: end.units }; };
const strong = (p: Profile) => { Object.assign(p, veteran(p.seed, 25)); p.res.gold = 10_000; };
/** an owner holding the tester escort writ (convoy), its foes tuned easy (a sure win) or deadly (a sure loss) */
const owner = (mode: 'easy' | 'deadly') => (p: Profile) => {
  strong(p);
  for (const w of Q.giftEscort(p, Date.now())) {
    w.spec.mods = []; w.spec.cond = {};
    if (mode === 'easy') { w.spec.hp = 0.05; w.spec.atk = 0.05; } else { w.spec.hp = 3; w.spec.atk = 3; w.spec.field!.hp = 0.05; }
  }
};
const writOf = (pl: Pl) => Q.questSave(pl.server()).held.find(w => w.type === 'guard' && w.spec.field?.mode === 'convoy')!;
const mail = async (s: S, pl: Pl) => (await s.app.inject({ url: '/api/v1/mail', headers: pl.h })).json().mail as { id: number; kind: string; assets: { res: Record<string, number> } | null; writ: { attemptsLeft: number } | null }[];
const board = async (s: S, pl: Pl) => (await s.app.inject({ url: '/api/v1/hire', headers: pl.h })).json();
const sink = (s: S) => JSON.parse(((s.db.prepare("SELECT assets FROM sinks WHERE name = 'hire_fee'").get() as { assets: string } | undefined)?.assets) ?? '{"res":{}}').res.gold ?? 0;
const jobRow = (s: S, id: number) => s.db.prepare('SELECT * FROM hire_jobs WHERE id = ?').get(id) as { status: string; fighter: string | null; result: string | null };

async function postAndTake(s: S, mode: 'easy' | 'deadly', wage = 1000) {
  const o = await s.player({ profile: owner(mode) }), m = await s.player({ profile: strong });
  const w = writOf(o);
  const post = await o.cmd('hirePost', { writId: w.id, wage });
  expect(post.body.ok).toBe(true);
  const id = post.body.ret.job as number;
  const take = await m.cmd('hireTake', { id });
  expect(take.body.ok).toBe(true);
  return { o, m, w, id };
}

describe('hire board: the wage reaches the mercenary only on a server-verified win', () => {
  it('win: wage - 5% to the mercenary, deposit back, the done writ (sealed reward) to the owner only', async () => {
    const s = await setup();
    const o = await s.player({ profile: owner('easy') }), m = await s.player({ profile: strong });
    const w = writOf(o);
    const post = await o.cmd('hirePost', { writId: w.id, wage: 1000 });
    expect(post.body.ok).toBe(true);
    const id = post.body.ret.job;
    expect(o.server().res.gold).toBe(9_000);
    expect(Q.writOf(o.server(), w.id)).toBeUndefined();
    // the board: the mercenary sees the writ without its reward and without the owner's secret seed
    const bd = await board(s, m);
    const job = bd.open.find((j: { id: number }) => j.id === id);
    expect(job).toMatchObject({ wage: 1000, deposit: feeOf(1000), net: 1000 - feeOf(1000), mine: false });
    const raw = JSON.stringify(bd);
    expect(raw).not.toContain('reward');
    expect(raw).not.toContain(o.server().seed);
    expect(raw).not.toContain(o.accountId);
    expect(job.writ.owner).toBe(aliasOf(o.accountId));
    expect((await o.cmd('hireTake', { id })).body.ok).toBe(false); // own job
    expect((await m.cmd('hireTake', { id })).body.ok).toBe(true);
    expect(m.server().res.gold).toBe(10_000 - feeOf(1000));
    expect((await o.cmd('hireCancel', { id })).body.ok).toBe(false); // taken: no cancel
    const st = await m.cmd('hireStart', { id, sheet: m.server().formation });
    expect(st.body.ok).toBe(true);
    const mv = await m.state();
    expect('reward' in (mv.profile.quests!.battle!.pub as object)).toBe(false);
    expect(mv.profile.quests!.battle!.hire).toBe(id);
    expect(JSON.stringify(m.server())).not.toContain(o.server().seed);
    const fin = await m.cmd('questFinish', { claim: honest(m.server().quests!.battle!.state) });
    expect(fin.body.ok).toBe(true);
    expect(fin.body.verify.result).toBe('win');
    expect(fin.body.ret.hire).toEqual({ wage: 1000, fee: 50, net: 950, deposit: 50, depositLost: 0 });
    expect(m.server().res.gold).toBe(10_000);
    expect(m.server().quests!.battle).toBeUndefined();
    const mm = await mail(s, m);
    expect(mm.find(x => x.kind === 'hire_paid')!.assets!.res.gold).toBe(950);
    expect(sink(s)).toBe(50);
    await m.cmd('mailClaimAll', {});
    expect(m.server().res.gold).toBe(10_950);
    const om = (await mail(s, o)).find(x => x.kind === 'hire_done')!;
    expect(om.assets).toBeNull();
    expect((await o.cmd('mailClaim', { id: om.id })).body.ok).toBe(true);
    expect(Q.writOf(o.server(), w.id)!.status).toBe('done');
    const g0 = o.server().res.gold;
    expect((await o.cmd('questClaim', { id: w.id })).body.ok).toBe(true);
    expect(o.server().res.gold).toBeGreaterThan(g0);
    expect(jobRow(s, id).status).toBe('won');
    expect((await board(s, o)).mine[0].taker).toMatchObject({ ok: 1, fail: 0 });
    // the mercenary cannot claim the writ's reward (it is not theirs)
    expect((await m.cmd('questClaim', { id: w.id })).body.ok).toBe(false);
  });

  it('loss: no wage at all; wage and the writ (one attempt less) back to the owner; half the deposit to the owner, half back', async () => {
    const s = await setup();
    const { o, m, w, id } = await postAndTake(s, 'deadly');
    expect((await m.cmd('hireStart', { id, sheet: m.server().formation })).body.ok).toBe(true);
    const claim = honest(m.server().quests!.battle!.state);
    expect(claim.result).toBe('loss');
    // a forged "win" changes nothing: the server's run is what counts
    const fin = await m.cmd('questFinish', { claim: { ...claim, result: 'win' } });
    expect(fin.body.ok).toBe(true);
    expect(fin.body.verify.result).toBe('loss');
    const dep = feeOf(1000), toOwner = Math.floor(dep / 2);
    expect(fin.body.ret.hire).toEqual({ wage: 0, fee: 0, net: 0, deposit: dep - toOwner, depositLost: toOwner });
    expect(m.server().res.gold).toBe(10_000 - toOwner);
    expect((await mail(s, o)).find(x => x.kind === 'hire_deposit')!.assets!.res.gold).toBe(toOwner);
    expect((await mail(s, m)).filter(x => x.kind === 'hire_paid')).toHaveLength(0);
    const back = (await mail(s, o)).find(x => x.kind === 'hire_refund')!;
    expect(back.assets!.res.gold).toBe(1000);
    expect(back.writ!.attemptsLeft).toBe(w.attemptsLeft - 1);
    expect(sink(s)).toBe(0);
    expect(jobRow(s, id).status).toBe('lost');
  });

  it('questDrop on a hired fight settles it exactly like a finish (no wage on a loss)', async () => {
    const s = await setup();
    const { m, id } = await postAndTake(s, 'deadly');
    await m.cmd('hireStart', { id, sheet: m.server().formation });
    const d = await m.cmd('questDrop');
    expect(d.body.ok).toBe(true);
    expect(d.body.ret.hire.net).toBe(0);
    expect(m.server().res.gold).toBe(10_000 - Math.floor(feeOf(1000) / 2));
    expect(jobRow(s, id).status).toBe('lost');
  });

  it('abandon before fighting: deposit to the owner, the job re-opens, no wage; cannot abandon a started fight', async () => {
    const s = await setup();
    const { o, m, id } = await postAndTake(s, 'easy');
    const ab = await m.cmd('hireAbandon', { id });
    expect(ab.body.ok).toBe(true);
    expect(m.server().res.gold).toBe(10_000 - feeOf(1000));
    expect(jobRow(s, id)).toMatchObject({ status: 'open', fighter: null });
    expect((await mail(s, o)).find(x => x.kind === 'hire_deposit')!.assets!.res.gold).toBe(feeOf(1000));
    expect((await mail(s, m)).filter(x => x.assets?.res.gold)).toHaveLength(0);
    // someone takes it again, starts, and cannot abandon mid-fight
    const m2 = await s.player({ profile: strong });
    expect((await m2.cmd('hireTake', { id })).body.ok).toBe(true);
    await m2.cmd('hireStart', { id, sheet: m2.server().formation });
    expect((await m2.cmd('hireAbandon', { id })).body.ok).toBe(false);
    expect((await board(s, m)).me.abandoned).toBe(1);
  });

  it('time-outs: not started in time -> deposit to the owner, re-open; a fight left unfinished -> abandoned, no wage even if won', async () => {
    const s = await setup();
    const { o, m, id } = await postAndTake(s, 'easy');
    const now = Date.now();
    expect(hireHousekeeping(s.db, now + HIRE.minutes * 60_000 + 1)).toBe(1);
    expect(jobRow(s, id).status).toBe('open');
    expect((await mail(s, o)).find(x => x.kind === 'hire_deposit')).toBeTruthy();
    // taken again, started, never finished: a sure win, still no wage
    const m2 = await s.player({ profile: strong });
    await m2.cmd('hireTake', { id });
    expect((await m2.cmd('hireStart', { id, sheet: m2.server().formation })).body.ok).toBe(true);
    expect(honest(m2.server().quests!.battle!.state).result).toBe('win');
    expect(hireHousekeeping(s.db, now + 10 * 60_000)).toBe(0); // still within time
    expect(hireHousekeeping(s.db, Date.now() + (HIRE.minutes + HIRE.graceMinutes) * 60_000 + 1)).toBe(1);
    expect(jobRow(s, id)).toMatchObject({ status: 'lost', result: 'timeout' });
    expect(m2.server().quests!.battle).toBeUndefined();
    expect(m2.server().res.gold).toBe(10_000 - feeOf(1000));
    expect((await mail(s, m2)).filter(x => x.kind === 'hire_paid')).toHaveLength(0);
    const refund = (await mail(s, o)).find(x => x.kind === 'hire_refund')!;
    expect(refund.assets!.res.gold).toBe(1000);
    expect(sink(s)).toBe(0);
    void m;
  });

  it('owner cancel (untaken), admin cancel (taken), writ expiry: all refund, the mercenary never gets wage', async () => {
    const s = await setup();
    const o = await s.player({ profile: owner('easy') });
    const w = writOf(o);
    const id = (await o.cmd('hirePost', { writId: w.id, wage: 500, deposit: 25 })).body.ret.job;
    expect((await o.cmd('hireCancel', { id })).body.ok).toBe(true);
    expect(o.server().res.gold).toBe(10_000);
    expect(Q.writOf(o.server(), w.id)).toBeTruthy();
    // admin cancel of a taken job
    const { o: o2, m, id: id2 } = await postAndTake(s, 'easy');
    expect(adminCancelJob(s.db, id2, 'test').cancelled).toBe(true);
    expect((await mail(s, m)).find(x => x.kind === 'hire_deposit')!.assets!.res.gold).toBe(feeOf(1000));
    expect((await mail(s, o2)).find(x => x.kind === 'hire_refund')!.assets!.res.gold).toBe(1000);
    // admin cannot cancel a fight in progress
    const { m: m3, id: id3 } = await postAndTake(s, 'easy');
    await m3.cmd('hireStart', { id: id3, sheet: m3.server().formation });
    expect(() => adminCancelJob(s.db, id3, 'x')).toThrow();
    // expiry of an open job
    const o4 = await s.player({ profile: owner('easy') });
    const id4 = (await o4.cmd('hirePost', { writId: writOf(o4).id, wage: 450 })).body.ret.job;
    expect(hireHousekeeping(s.db, Date.now() + 8 * 86_400_000)).toBeGreaterThan(0);
    expect(jobRow(s, id4).status).toBe('expired');
    expect((await mail(s, o4)).find(x => x.kind === 'hire_refund')!.assets!.res.gold).toBe(450);
  });

  it('guards: same IP refused, one job at a time, max posts, wage cap per day, summon currency is never a wage', async () => {
    const s = await setup();
    const o = await s.player({ ip: '10.7.7.7', profile: owner('easy') }), same = await s.player({ ip: '10.7.7.7', profile: strong });
    const id = (await o.cmd('hirePost', { writId: writOf(o).id, wage: 400 })).body.ret.job;
    const r = await same.cmd('hireTake', { id });
    expect(r.body.ok).toBe(false);
    expect(r.body.msg).toContain('เครือข่ายเดียวกัน');
    expect(same.server().res.gold).toBe(10_000);
    // one job at a time
    const { m } = await postAndTake(s, 'easy');
    expect((await m.cmd('hireTake', { id })).body.msg).toContain('ทีละงาน');
    // a wage over the mercenary's daily room is refused at take time
    const big = await s.player({ profile: p => { owner('easy')(p); p.res.gold = GUARD.daily.goldIn * 3; } });
    const idBig = (await big.cmd('hirePost', { writId: writOf(big).id, wage: GUARD.daily.goldIn * 2 })).body.ret.job;
    const m2 = await s.player({ profile: p => { strong(p); p.res.gold = GUARD.daily.goldIn; } });
    expect((await m2.cmd('hireTake', { id: idBig })).body.msg).toContain('คุณรับ Gold');
    // the wage argument is Gold only: no way to name another currency
    expect((await o.cmd('hirePost', { writId: 'x', wage: 10, currency: 'shards' })).status).toBe(400);
    void signalsOf;
  });

  it('a fresh account cannot post or take jobs (trade gate)', async () => {
    const s0 = await makeServer({}, { global: 100_000, cmdPerMin: 100_000 });
    close = () => s0.app.close();
    const o = await s0.player({ profile: owner('easy') });
    const r = await o.cmd('hirePost', { writId: writOf(o as never).id, wage: 1000 });
    expect(r.body.ok).toBe(false);
    expect(r.body.msg).toContain('ยังใช้ตลาด');
    void edit;
  });
});

// ------------------------------------------------------------------ ป้ายประกาศจักรวรรดิ: deposits, requirements, cooldowns, mystery jobs
const MIN_ = 60_000, HOUR_ = 3_600_000;
const sinkOf = (s: S, name: string) => JSON.parse(((s.db.prepare('SELECT assets FROM sinks WHERE name = ?').get(name) as { assets: string } | undefined)?.assets) ?? '{"res":{}}').res.gold ?? 0;
const goldMail = async (s: S, pl: Pl, kind = 'hire_deposit') => (await mail(s, pl)).filter(x => x.kind === kind).reduce((a, x) => a + (x.assets?.res.gold ?? 0), 0);
/** an owner holding one hidden mystery writ (a tower drop), tuned to a sure win or a sure loss */
const mysteryOwner = (mode: 'easy' | 'deadly') => (p: Profile) => {
  strong(p);
  const w = Q.grantWrit(p, Q.mysteryWrit(p, 'run-m', 7, 'boss', Date.now()))!;
  if (mode === 'easy') { w.spec.hp = 0.05; w.spec.atk = 0.05; } else { w.spec.hp = 60; w.spec.atk = 60; if (w.spec.ward) w.spec.ward.hp = 0.05; }
};
const mysteryOf = (pl: Pl) => Q.questSave(pl.server()).held.find(w => w.mystery)!;
/** the age the events need to be pushed back so the next take is not on a cooldown */
const age = (s: S, ms: number) => s.db.prepare('UPDATE hire_events SET ts = ts - ?').run(ms);

async function posted(s: S, mode: 'easy' | 'deadly', args: Record<string, unknown> = {}, ownerFn = owner) {
  const o = await s.player({ profile: ownerFn(mode) }), m = await s.player({ profile: strong });
  const w = ownerFn === owner ? writOf(o) : mysteryOf(o);
  const post = await o.cmd('hirePost', { writId: w.id, wage: 1000, ...args });
  expect(post.body.ok, post.body.msg).toBe(true);
  return { o, m, w, id: post.body.ret.job as number };
}
const fight = async (m: Pl, id: number) => {
  expect((await m.cmd('hireStart', { id, sheet: m.server().formation })).body.ok).toBe(true);
  return m.cmd('questFinish', { claim: honest(m.server().quests!.battle!.state) });
};

describe('ป้ายประกาศจักรวรรดิ: the guarantee deposit, to the Gold', () => {
  for (const pct of HIRE.depositLevels) {
    it(`deposit ${pct}%: win / verified loss / abandon / missed start, who gets what`, async () => {
      const s = await setup();
      const dep = depositOf(1000, pct);
      expect(dep).toBe(pct === 5 ? feeOf(1000) : 1000 * pct / 100);
      // WIN: deposit back + wage - fee
      {
        const { o, m, id } = await posted(s, 'easy', { deposit: pct });
        expect((await m.cmd('hireTake', { id })).body.ok).toBe(true);
        expect(m.server().res.gold).toBe(10_000 - dep);
        const fin = await fight(m, id);
        expect(fin.body.ret.hire).toEqual({ wage: 1000, fee: feeOf(1000), net: 1000 - feeOf(1000), deposit: dep, depositLost: 0 });
        expect(m.server().res.gold).toBe(10_000);
        expect(await goldMail(s, m, 'hire_paid')).toBe(1000 - feeOf(1000));
        expect(await goldMail(s, o)).toBe(0);
      }
      // LOSS (verified): half to the owner by mail, half back to the mercenary; wage back to the owner
      {
        const { o, m, id } = await posted(s, 'deadly', { deposit: pct });
        await m.cmd('hireTake', { id });
        const fin = await fight(m, id);
        expect(fin.body.verify.result).toBe('loss');
        const half = Math.floor(dep / 2);
        expect(fin.body.ret.hire).toMatchObject({ net: 0, deposit: dep - half, depositLost: half });
        expect(m.server().res.gold).toBe(10_000 - half);
        expect(await goldMail(s, o)).toBe(half);
        expect(await goldMail(s, o, 'hire_refund')).toBe(1000);
        expect(await goldMail(s, m, 'hire_paid')).toBe(0);
        expect((await mail(s, m)).find(x => x.kind === 'hire_info')).toBeTruthy();
      }
      // ABANDON: the whole deposit to the owner
      {
        const { o, m, id } = await posted(s, 'easy', { deposit: pct });
        await m.cmd('hireTake', { id });
        expect((await m.cmd('hireAbandon', { id })).body.ok).toBe(true);
        expect(m.server().res.gold).toBe(10_000 - dep);
        expect(await goldMail(s, o)).toBe(dep);
        expect(await goldMail(s, m)).toBe(0);
      }
      // MISSED START: the whole deposit to the owner, the job re-opens
      {
        const { o, m, id } = await posted(s, 'easy', { deposit: pct });
        await m.cmd('hireTake', { id });
        expect(hireHousekeeping(s.db, Date.now() + HIRE.minutes * MIN_ + 1)).toBeGreaterThan(0);
        expect(jobRow(s, id).status).toBe('open');
        expect(m.server().res.gold).toBe(10_000 - dep);
        expect(await goldMail(s, o)).toBe(dep);
      }
      // ADMIN CANCEL of a taken job / EXPIRY: the deposit back whole
      {
        const { o, m, id } = await posted(s, 'easy', { deposit: pct });
        await m.cmd('hireTake', { id });
        adminCancelJob(s.db, id, 'test');
        expect(await goldMail(s, m)).toBe(dep);
        expect(await goldMail(s, o)).toBe(0);
        expect(await goldMail(s, o, 'hire_refund')).toBe(1000);
      }
      expect(sinkOf(s, 'hire_forfeit_over_cap')).toBe(0);
    });
  }

  it('an unfinished fight past the grace time: the whole deposit to the owner, no wage', async () => {
    const s = await setup();
    const { o, m, id } = await posted(s, 'easy', { deposit: 50 });
    await m.cmd('hireTake', { id });
    expect((await m.cmd('hireStart', { id, sheet: m.server().formation })).body.ok).toBe(true);
    expect(hireHousekeeping(s.db, Date.now() + (HIRE.minutes + HIRE.graceMinutes) * MIN_ + 1)).toBe(1);
    expect(jobRow(s, id)).toMatchObject({ status: 'lost', result: 'timeout' });
    expect(m.server().res.gold).toBe(10_000 - 500);
    expect(await goldMail(s, o)).toBe(500);
    expect(await goldMail(s, m, 'hire_paid')).toBe(0);
  });

  it('minimum wage by rank (the gift escort is S: 400), mystery 200; a bad deposit level is refused by the schema', async () => {
    const s = await setup();
    const o = await s.player({ profile: owner('easy') });
    const w = writOf(o);
    expect(w.rank).toBe('S');
    const r = await o.cmd('hirePost', { writId: w.id, wage: HIRE.minWage.S - 1 });
    expect(r.body.ok).toBe(false);
    expect(r.body.msg).toContain('ค่าจ้างขั้นต่ำ');
    expect((await o.cmd('hirePost', { writId: w.id, wage: 1000, deposit: 30 })).status).toBe(400);
    expect((await o.cmd('hirePost', { writId: w.id, wage: HIRE.minWage.S })).body.ok).toBe(true);
    const mo = await s.player({ profile: mysteryOwner('easy') });
    const mw = mysteryOf(mo);
    expect((await mo.cmd('hirePost', { writId: mw.id, wage: HIRE.minWageMystery - 1 })).body.ok).toBe(false);
    expect(HIRE.minWage).toMatchObject({ C: 50, B: 100, A: 200, S: 400, SS: 800 });
  });
});

describe('ป้ายประกาศจักรวรรดิ: mystery jobs', () => {
  it('fixed 5% deposit; the board shows only place / party size / time; a verified loss returns the deposit whole', async () => {
    const s = await setup();
    const { o, m, w, id } = await posted(s, 'deadly', { deposit: 100 }, mysteryOwner);
    const row = s.db.prepare('SELECT mystery, dep_pct, deposit, title FROM hire_jobs WHERE id = ?').get(id) as { mystery: number; dep_pct: number; deposit: number; title: string };
    expect(row).toMatchObject({ mystery: 1, dep_pct: 5, deposit: feeOf(1000), title: Q.MYSTERY.title });
    const bd = await board(s, m);
    const job = bd.open.find((j: { id: number }) => j.id === id);
    expect(job).toMatchObject({ mystery: true, rank: '?', depPct: 5, lossToOwner: 0, title: Q.MYSTERY.title });
    expect(job.writ.spec.waves).toEqual([]);
    expect(job.writ.spec.mods).toEqual([]);
    const raw = JSON.stringify(bd);
    expect(raw).not.toContain(w.title);
    for (const e of w.spec.waves.flat().filter(Boolean)) expect(raw).not.toContain(`"${e}"`);
    expect(raw).not.toContain('"reward"');
    expect(job.writ.spec.zone).toBe(w.spec.zone);
    expect(await m.cmd('hireTake', { id })).toMatchObject({ body: { ok: true } });
    expect(m.server().res.gold).toBe(10_000 - feeOf(1000));
    const fin = await fight(m, id);
    expect(fin.body.verify.result).toBe('loss');
    expect(fin.body.ret.hire).toEqual({ wage: 0, fee: 0, net: 0, deposit: feeOf(1000), depositLost: 0 });
    expect(m.server().res.gold).toBe(10_000);
    expect(await goldMail(s, o)).toBe(0);
    // the job is known now: its notice shows the real writ (never its reward)
    const after = (await board(s, o)).mine.find((j: { id: number }) => j.id === id);
    expect(after.writ.rank).toBe(w.rank);
    expect(JSON.stringify(after)).not.toContain('"reward"');
  });

  it('mystery job: abandon still forfeits the whole deposit; a win pays like any job', async () => {
    const s = await setup();
    const { o, m, id } = await posted(s, 'easy', {}, mysteryOwner);
    await m.cmd('hireTake', { id });
    await m.cmd('hireAbandon', { id });
    expect(await goldMail(s, o)).toBe(feeOf(1000));
    const m2 = await s.player({ profile: strong });
    await m2.cmd('hireTake', { id });
    const fin = await fight(m2, id);
    expect(fin.body.verify.result).toBe('win');
    expect(fin.body.ret.hire).toMatchObject({ net: 1000 - feeOf(1000), deposit: feeOf(1000) });
  });
});

describe('ป้ายประกาศจักรวรรดิ: requirements, cooldowns, caps, signals', () => {
  it('requirements are checked when a job is taken; the floor requirement is capped at the poster\'s floor + 20', async () => {
    const s = await setup();
    const o = await s.player({ profile: owner('easy') });
    const w = writOf(o);
    const top = o.server().stats.highestFloor;
    const bad = await o.cmd('hirePost', { writId: w.id, wage: 1000, minFloor: top + HIRE.req.floorOver + 1 });
    expect(bad.body.msg).toContain('ไม่เกินชั้น');
    const pr = await o.cmd('hirePost', { writId: w.id, wage: 1000, minFloor: top + 5, minJobs: 3, minRate: 70 });
    expect(pr.body.ok, pr.body.msg).toBe(true);
    const id = pr.body.ret.job;
    const m = await s.player({ profile: strong });
    expect((await m.cmd('hireTake', { id })).body.msg).toContain(`ชั้น ${top + 5}`);
    edit(s.db, m.accountId, p => { p.stats.highestFloor = top + 5; });
    await m.state();
    expect((await m.cmd('hireTake', { id })).body.msg).toContain('อย่างน้อย 3 งาน');
    s.db.prepare('INSERT INTO hire_stats (account_id, ok, fail, abandoned) VALUES (?, 3, 2, 0)').run(m.accountId);
    expect((await m.cmd('hireTake', { id })).body.msg).toContain('อัตราสำเร็จอย่างน้อย 70%');
    s.db.prepare('UPDATE hire_stats SET fail = 1 WHERE account_id = ?').run(m.accountId);
    expect((await m.cmd('hireTake', { id })).body.ok).toBe(true);
    expect((await board(s, m)).active.req).toEqual({ floor: top + 5, jobs: 3, rate: 70, allowNew: true });
  });

  it('a new mercenary (fewer than 3 finished jobs) passes a rate requirement only when the poster allows new ones', async () => {
    const s = await setup();
    const a = await s.player({ profile: owner('easy') }), b = await s.player({ profile: owner('easy') });
    const ida = (await a.cmd('hirePost', { writId: writOf(a).id, wage: 1000, minRate: 50, allowNew: false })).body.ret.job;
    const idb = (await b.cmd('hirePost', { writId: writOf(b).id, wage: 1000, minRate: 90, allowNew: true })).body.ret.job;
    const m = await s.player({ profile: strong });
    expect((await m.cmd('hireTake', { id: ida })).body.msg).toContain('ไม่รับมือใหม่');
    expect((await m.cmd('hireTake', { id: idb })).body.ok).toBe(true);
  });

  it('mercenary cooldowns: 2 h after an abandon or a missed start; 3 in 7 days: 24 h; counted from the database', async () => {
    const s = await setup();
    const m = await s.player({ profile: strong });
    const jobs = [];
    for (let i = 0; i < 5; i++) { const o = await s.player({ profile: owner('easy') }); jobs.push((await o.cmd('hirePost', { writId: writOf(o).id, wage: 1000 })).body.ret.job as number); }
    expect((await m.cmd('hireTake', { id: jobs[0] })).body.ok).toBe(true);
    await m.cmd('hireAbandon', { id: jobs[0] });
    let r = await m.cmd('hireTake', { id: jobs[1] });
    expect(r.body.msg).toContain(`พักรับงาน ${HIRE.merc.cooldownH} ชม.`);
    expect((await board(s, m)).block).toMatchObject({ why: expect.stringContaining('พักรับงาน') });
    age(s, HIRE.merc.cooldownH * HOUR_ + 1000);
    expect((await m.cmd('hireTake', { id: jobs[1] })).body.ok).toBe(true);
    // the second failure: a missed start (housekeeping)
    s.db.prepare('UPDATE hire_jobs SET deadline = ? WHERE id = ?').run(Date.now() - 1, jobs[1]);
    hireHousekeeping(s.db, Date.now());
    age(s, HIRE.merc.cooldownH * HOUR_ + 1000);
    expect((await m.cmd('hireTake', { id: jobs[2] })).body.ok).toBe(true);
    await m.cmd('hireAbandon', { id: jobs[2] });
    // three in 7 days: 24 h, not 2
    age(s, HIRE.merc.cooldownH * HOUR_ + 1000);
    r = await m.cmd('hireTake', { id: jobs[3] });
    expect(r.body.msg).toContain(`รับงานไม่ได้ ${HIRE.merc.blockH} ชม.`);
    age(s, HIRE.merc.blockH * HOUR_);
    expect((await m.cmd('hireTake', { id: jobs[3] })).body.ok).toBe(true);
    const kinds = s.db.prepare('SELECT kind FROM hire_events WHERE fighter = ? ORDER BY id').pluck().all(m.accountId);
    expect(kinds).toEqual(['abandon', 'no_start', 'abandon']);
  });

  it('a poster who cancelled 5 notices in 24 h waits 1 h before posting again', async () => {
    const s = await setup();
    const o = await s.player({ profile: owner('easy') });
    const w = writOf(o);
    for (let i = 0; i < HIRE.poster.cancels; i++) {
      const id = (await o.cmd('hirePost', { writId: w.id, wage: 1000 })).body.ret.job;
      expect((await o.cmd('hireCancel', { id })).body.ok).toBe(true);
    }
    const r = await o.cmd('hirePost', { writId: w.id, wage: 1000 });
    expect(r.body.ok).toBe(false);
    expect(r.body.msg).toContain('ยกเลิกประกาศ 5 ครั้ง');
    expect((await board(s, o)).postBlock).toBeTruthy();
    age(s, HIRE.poster.cooldownH * HOUR_ + 1000);
    expect((await o.cmd('hirePost', { writId: w.id, wage: 1000 })).body.ok).toBe(true);
  });

  it('deposit Gold to the poster counts toward the poster\'s daily cap: the overflow goes to the sink, both mails say so', async () => {
    const s = await setup();
    const { o, m, id } = await posted(s, 'easy', { deposit: 100 });
    // the poster already received all but 10 Gold of today's cap from someone else
    s.db.prepare("INSERT INTO econ_flows (ts, kind, ref, payer, payee, gold) VALUES (?, 'listing', 0, 'x', ?, ?)").run(Date.now(), o.accountId, GUARD.daily.goldIn - 10);
    await m.cmd('hireTake', { id });
    await m.cmd('hireAbandon', { id });
    expect(await goldMail(s, o)).toBe(10);
    expect(sinkOf(s, 'hire_forfeit_over_cap')).toBe(990);
    expect((await mail(s, o)).find(x => x.kind === 'hire_deposit')!).toMatchObject({ body: expect.stringContaining('นำออกจากระบบ') });
    expect((await mail(s, m)).find(x => x.kind === 'hire_info')!).toMatchObject({ body: expect.stringContaining('นำออกจากระบบ') });
    // the pair limit reached: all of it to the sink
    const s2 = await setup();
    const p2 = await posted(s2, 'deadly', { deposit: 50 });
    for (let i = 0; i < GUARD.daily.pairTrades; i++) s2.db.prepare("INSERT INTO econ_flows (ts, kind, ref, payer, payee, gold) VALUES (?, 'listing', 0, ?, ?, 0)").run(Date.now(), p2.o.accountId, p2.m.accountId);
    s2.db.prepare('DELETE FROM econ_flows').run();
    await p2.m.cmd('hireTake', { id: p2.id });
    for (let i = 0; i < GUARD.daily.pairTrades; i++) s2.db.prepare("INSERT INTO econ_flows (ts, kind, ref, payer, payee, gold) VALUES (?, 'listing', 0, ?, ?, 0)").run(Date.now(), p2.o.accountId, p2.m.accountId);
    await fight(p2.m, p2.id);
    expect(await goldMail(s2, p2.o)).toBe(0);
    expect(sinkOf(s2, 'hire_forfeit_over_cap')).toBe(250);
    expect(p2.m.server().res.gold).toBe(10_000 - 250);
  });

  it('signal hire_forfeit_pair: the same pair with 2+ forfeits / loss compensations in 7 days', async () => {
    const s = await setup();
    const o = await s.player({ profile: owner('easy') }), m = await s.player({ profile: strong });
    const w = writOf(o);
    const id = (await o.cmd('hirePost', { writId: w.id, wage: 1000, deposit: 25 })).body.ret.job;
    await m.cmd('hireTake', { id });
    await m.cmd('hireAbandon', { id });
    expect(signalsOf(s.db, o.accountId, 'hire_forfeit_pair')).toHaveLength(0);
    age(s, HIRE.merc.cooldownH * HOUR_ + 1000);
    await m.cmd('hireTake', { id });
    await m.cmd('hireAbandon', { id });
    expect(signalsOf(s.db, o.accountId, 'hire_forfeit_pair')).toHaveLength(1);
    expect(signalsOf(s.db, m.accountId, 'hire_forfeit_pair')).toHaveLength(1);
  });
});

describe('mystery writs online: the client never receives what they hide', () => {
  it('the profile and every reply carry no hidden value; the first fight reveals rank and foes; the reward only after the win', async () => {
    const s = await setup();
    const o = await s.player({ profile: mysteryOwner('easy') });
    const w = mysteryOf(o);
    const st = await o.state();
    // the city board's own writs may share a fixed title or a foe with it: the check is over everything else
    const noBoard = (x: { profile: Profile }) => ({ ...x, profile: { ...x.profile, quests: { ...x.profile.quests!, board: undefined } } });
    const v = st.profile.quests!.held.find(x => x.id === w.id)!;
    expect(v).toMatchObject({ rank: '?', title: Q.MYSTERY.title, points: 0, attemptsLeft: Q.MYSTERY.attempts, expiresAt: w.expiresAt });
    expect(v.spec).toMatchObject({ zone: w.spec.zone, waves: [], mods: [], tier: 0, hp: 0, atk: 0, cond: {} });
    expect(v.reward.gold).toBe(0);
    expect(v.reward.items).toEqual([]);
    const raw = JSON.stringify(noBoard(st));
    expect(raw).not.toContain(w.title);
    for (const e of w.spec.waves.flat().filter(Boolean)) expect(raw).not.toContain(`"${e}"`);
    for (const it of w.reward.items) expect(raw).not.toContain(it.id); // (item names are shared by many items)
    expect(raw).not.toContain(`"gold":${w.reward.gold},`);
    // the fight starts with the server's real writ: the foes are on the field, the writ is known from now on
    const go = await o.cmd('questStart', { writId: w.id, sheet: o.server().formation });
    expect(go.body.ok).toBe(true);
    const st2 = await o.state();
    const v2 = st2.profile.quests!.held.find(x => x.id === w.id)!;
    expect(v2.rank).toBe(w.rank);
    expect(v2.spec.waves).toEqual(w.spec.waves);
    expect(v2.reward.gold).toBe(0);
    expect(v2.mystery).toMatchObject({ seen: true, sealed: true });
    expect(JSON.stringify(noBoard(st2))).not.toContain(w.reward.items[0]?.id ?? '\u0000');
    const fin = await o.cmd('questFinish', { claim: honest(o.server().quests!.battle!.state) });
    expect(fin.body.verify.result).toBe('win');
    const v3 = (await o.state()).profile.quests!.held.find(x => x.id === w.id)!;
    expect(v3.reward).toEqual(Q.writOf(o.server(), w.id)!.reward);
    const g0 = o.server().res.gold;
    expect((await o.cmd('questClaim', { id: w.id })).body.ok).toBe(true);
    expect(o.server().res.gold).toBe(g0 + w.reward.gold);
  });
});
