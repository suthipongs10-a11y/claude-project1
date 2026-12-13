/**
 * The new quest team conditions (roles, a single family, melee / ranged only) are enforced by the server: a party that
 * breaks one is refused (own writ: questStart; a hired job: hireStart on the mercenary's own roster), one that obeys goes.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { makeServer } from './helpers.js';
import { veteran } from './fixtures.js';
import { Q, QB, CLASSES } from '../src/shared.js';
import type { Profile } from '../src/shared.js';

let close: (() => Promise<unknown>) | undefined;
afterEach(async () => { await close?.(); close = undefined; });
const setup = async () => {
  const s = await makeServer({}, { global: 100_000, cmdPerMin: 100_000 });
  close = () => s.app.close();
  const player = s.player;
  s.player = async o => { const pl = await player(o); s.db.prepare('INSERT OR IGNORE INTO econ_gate (account_id, passed_at) VALUES (?, 0)').run(pl.accountId); return pl; };
  return s;
};
const strong = (p: Profile) => { Object.assign(p, veteran(p.seed, 25)); p.res.gold = 10_000; };

type Cond = QB.Conditions;
const rec = (p: Profile, uuid: string) => p.roster.find(k => k.uuid === uuid)!;
const bad = (p: Profile, c: Cond, n: number) => p.roster.filter(k => QB.knightBlock(c, k) && k.life === 'healthy').slice(0, n).map(k => k.uuid);
const good = (p: Profile, c: Cond, n: number) => p.roster.filter(k => !QB.knightBlock(c, k) && k.life === 'healthy').slice(0, n).map(k => k.uuid);
const sheetOf = (ids: string[]) => [0, 1, 2, 3, 4].map(i => ids[i] ?? null);

/** the conditions to try, built from what the veteran roster really holds */
function conditions(p: Profile): Record<string, Cond> {
  const famCount = new Map<string, number>();
  for (const k of p.roster) { const f = CLASSES[k.classId].family; famCount.set(f, (famCount.get(f) ?? 0) + 1); }
  const family = [...famCount.entries()].sort((a, b) => b[1] - a[1])[0][0];
  return {
    defence: { roles: QB.ROLES_DEFENCE }, attack: { roles: QB.ROLES_ATTACK }, family: { family },
    melee: { rangeOnly: 'melee' }, ranged: { rangeOnly: 'ranged' },
  };
}
/** a held, accepted writ of the tester convoy with this condition and easy foes */
const holding = (c: Cond) => (p: Profile) => {
  strong(p);
  for (const w of Q.giftEscort(p, Date.now())) { w.spec.mods = []; w.spec.cond = { ...c }; w.spec.hp = 0.05; w.spec.atk = 0.05; }
};
const convoy = (p: Profile) => Q.questSave(p).held.find(w => w.type === 'guard' && w.spec.field?.mode === 'convoy')!;

describe('quest team conditions are enforced by the server', () => {
  it('each new condition: a party with a knight that breaks it is refused, one that obeys starts', async () => {
    const s = await setup();
    const probe = veteran('qc-probe', 25);
    for (const [name, c] of Object.entries(conditions(probe))) {
      const pl = await s.player({ profile: holding(c) });
      const w = convoy(pl.server());
      const p = pl.server();
      expect(bad(p, c, 1).length, `${name}: the roster has a knight that breaks it`).toBe(1);
      const ok = good(p, c, 3);
      expect(ok.length, name).toBeGreaterThan(0);
      // one rule-breaker among obeying knights, and a rule-breaker alone
      for (const ids of [[...ok.slice(0, 2), ...bad(p, c, 1)], bad(p, c, 1)]) {
        const r = await pl.cmd('questStart', { writId: w.id, sheet: sheetOf(ids) });
        expect(r.body.ok, name).toBe(false);
        expect(String(r.body.msg ?? r.body.error ?? JSON.stringify(r.body)), name).toMatch(/เฉพาะ/);
        expect(pl.server().quests!.battle, name).toBeUndefined();
      }
      expect(QB.teamBlock({ ...w.spec, cond: c }, ok.map(u => rec(p, u)))).toBeUndefined();
      const go = await pl.cmd('questStart', { writId: w.id, sheet: sheetOf(ok) });
      expect(go.body.ok, `${name}: ${JSON.stringify(go.body)}`).toBe(true);
      expect(pl.server().quests!.battle).toBeDefined();
    }
  });

  it('two knights at most: a third is refused', async () => {
    const s = await setup();
    const pl = await s.player({ profile: holding({ maxKnights: 2 }) });
    const w = convoy(pl.server());
    const ids = good(pl.server(), {}, 3);
    expect((await pl.cmd('questStart', { writId: w.id, sheet: sheetOf(ids) })).body.ok).toBe(false);
    expect((await pl.cmd('questStart', { writId: w.id, sheet: sheetOf(ids.slice(0, 2)) })).body.ok).toBe(true);
  });

  it('a hired job: the mercenary is refused with a party that breaks the condition, and passes with one that obeys', async () => {
    const s = await setup();
    const c: Cond = { roles: QB.ROLES_DEFENCE, rangeOnly: 'melee' };
    const o = await s.player({ profile: holding(c) }), m = await s.player({ profile: strong });
    const w = convoy(o.server());
    const post = await o.cmd('hirePost', { writId: w.id, wage: 1000 });
    expect(post.body.ok).toBe(true);
    const id = post.body.ret.job as number;
    // the notice carries the condition for everybody to read (public writ)
    const bd = (await s.app.inject({ url: '/api/v1/hire', headers: m.h })).json();
    expect(bd.open.find((j: { id: number }) => j.id === id).writ.spec.cond).toMatchObject({ roles: ['Tank'], rangeOnly: 'melee' });
    expect((await m.cmd('hireTake', { id })).body.ok).toBe(true);
    const mine = m.server();
    const nonTank = mine.roster.filter(k => k.life === 'healthy' && CLASSES[k.classId].role !== 'Tank').slice(0, 3).map(k => k.uuid);
    const tanks = mine.roster.filter(k => k.life === 'healthy' && !QB.knightBlock(c, k)).slice(0, 3).map(k => k.uuid);
    expect(nonTank.length).toBe(3);
    expect(tanks.length).toBeGreaterThan(0);
    const refused = await m.cmd('hireStart', { id, sheet: sheetOf(nonTank) });
    expect(refused.body.ok).toBe(false);
    expect(JSON.stringify(refused.body)).toMatch(/เฉพาะสายป้องกัน/);
    expect(m.server().quests!.battle).toBeUndefined();
    const mixed = await m.cmd('hireStart', { id, sheet: sheetOf([...tanks.slice(0, 1), nonTank[0]]) });
    expect(mixed.body.ok).toBe(false);
    const go = await m.cmd('hireStart', { id, sheet: sheetOf(tanks) });
    expect(go.body.ok, JSON.stringify(go.body)).toBe(true);
    expect(m.server().quests!.battle).toBeDefined();
  });
});
