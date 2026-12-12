import { afterEach, describe, expect, it } from 'vitest';
import { edit, makeServer, signalsOf } from './helpers.js';
import { veteran } from './fixtures.js';
import { runToEnd, summarize } from '../src/verify.js';
import { HIRE, hireHousekeeping, adminCancelJob } from '../src/hire.js';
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
    expect(fin.body.ret.hire).toEqual({ wage: 1000, fee: 50, net: 950, deposit: 50 });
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

  it('loss: no wage at all; wage and the writ (one attempt less) back to the owner; deposit back to the mercenary', async () => {
    const s = await setup();
    const { o, m, w, id } = await postAndTake(s, 'deadly');
    expect((await m.cmd('hireStart', { id, sheet: m.server().formation })).body.ok).toBe(true);
    const claim = honest(m.server().quests!.battle!.state);
    expect(claim.result).toBe('loss');
    // a forged "win" changes nothing: the server's run is what counts
    const fin = await m.cmd('questFinish', { claim: { ...claim, result: 'win' } });
    expect(fin.body.ok).toBe(true);
    expect(fin.body.verify.result).toBe('loss');
    expect(fin.body.ret.hire).toEqual({ wage: 0, fee: 0, net: 0, deposit: feeOf(1000) });
    expect(m.server().res.gold).toBe(10_000);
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
    expect(m.server().res.gold).toBe(10_000);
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
    const id = (await o.cmd('hirePost', { writId: w.id, wage: 500 })).body.ret.job;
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
    const id4 = (await o4.cmd('hirePost', { writId: writOf(o4).id, wage: 300 })).body.ret.job;
    expect(hireHousekeeping(s.db, Date.now() + 8 * 86_400_000)).toBeGreaterThan(0);
    expect(jobRow(s, id4).status).toBe('expired');
    expect((await mail(s, o4)).find(x => x.kind === 'hire_refund')!.assets!.res.gold).toBe(300);
  });

  it('guards: same IP refused, one job at a time, max posts, wage cap per day, summon currency is never a wage', async () => {
    const s = await setup();
    const o = await s.player({ ip: '10.7.7.7', profile: owner('easy') }), same = await s.player({ ip: '10.7.7.7', profile: strong });
    const id = (await o.cmd('hirePost', { writId: writOf(o).id, wage: 100 })).body.ret.job;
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
    const r = await o.cmd('hirePost', { writId: writOf(o as never).id, wage: 100 });
    expect(r.body.ok).toBe(false);
    expect(r.body.msg).toContain('ยังใช้ตลาด');
    void edit;
  });
});
