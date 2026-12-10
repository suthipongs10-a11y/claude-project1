import { afterEach, describe, expect, it } from 'vitest';
import { edit, ledgerRows, makeServer } from './helpers.js';
import { veteran } from './fixtures.js';
import { checkImport } from '../src/importSave.js';
import { ITEMS, P, REF, RNG } from '../src/shared.js';
import type { Profile } from '../src/shared.js';

let close: (() => Promise<unknown>) | undefined;
const saved = REF.REFINE.steps.map(s => ({ ...s }));
afterEach(async () => {
  await close?.(); close = undefined;
  REF.REFINE.steps.forEach((s, i) => Object.assign(s, saved[i]));
});
const setup = async () => { const s = await makeServer({}, { global: 100_000, cmdPerMin: 100_000 }); close = () => s.app.close(); return s; };

const mats = (p: Profile) => { p.res.gold = 200_000; p.res.ore = 500; p.res.oreRare = 20; p.res.oreStar = 10; p.res.smithCharm = 2; };
const at = (id: string, plus: number) => {
  const it = ITEMS.rollItem(new RNG.Rng(RNG.seedState(id)), id, 25, 'boss', 'armor', 3);
  it.plus = plus;
  return it;
};
const resOf = (row: Record<string, unknown>, k: 'res_before' | 'res_after') => JSON.parse(row[k] as string).res as Record<string, number>;

describe('refine on the server (command enhance)', () => {
  it('success: the server rolls, spends ore and gold, the ledger has the balances and the roll', async () => {
    const { player, db } = await setup();
    const pl = await player({ profile: p => { mats(p); p.items.push(at('ra', 5)); } });
    REF.REFINE.steps[5].chance = 1; // force the +6 roll to succeed (the server process shares the table)
    const before = pl.server().res;
    const r = await pl.cmd('enhance', { itemId: 'ra' });
    expect(r.body.ok).toBe(true);
    expect(r.body.ret.refine).toMatchObject({ itemId: 'ra', from: 5, to: 6, after: 6, success: true, outcome: 'success', ore: 'oreRare', oreN: 1 });
    expect(r.body.msg).toBe('ตีบวก +6 สำเร็จ!');
    const sp = pl.server();
    expect(P.item(sp, 'ra')!.plus).toBe(6);
    expect(sp.res.oreRare).toBe(before.oreRare - 1);
    expect(sp.res.gold).toBe(before.gold - r.body.ret.refine.gold);
    const row = ledgerRows(db, pl.accountId).at(-1)!;
    expect(row.cmd).toBe('enhance');
    expect(resOf(row, 'res_before').oreRare).toBe(20);
    expect(resOf(row, 'res_after').oreRare).toBe(19);
    expect(row.note).toMatch(/^refine ra \+5->\+6 success after=6 p=1 charm=0 gold=\d+ oreRare=1$/);
  });

  it('failure: downgrade at +8 and above; a charm protects and is spent; all in the ledger', async () => {
    const { player, db } = await setup();
    const pl = await player({ profile: p => { mats(p); p.items.push(at('rb', 8)); } });
    REF.REFINE.steps[8].chance = 0; // force the +9 roll to fail
    const r = await pl.cmd('enhance', { itemId: 'rb' });
    expect(r.body.ok).toBe(true);
    expect(r.body.ret.refine).toMatchObject({ success: false, outcome: 'downgrade', after: 7, ore: 'oreStar', oreN: 1 });
    expect(r.body.msg).toBe('ตีไม่ติด — ระดับลดเหลือ +7');
    expect(P.item(pl.server(), 'rb')!.plus).toBe(7);
    expect(pl.server().res.oreStar).toBe(9);
    // +7 -> +8 fails too, with a charm: stays +7, the charm and the ore are gone
    REF.REFINE.steps[7].chance = 0;
    const c = await pl.cmd('enhance', { itemId: 'rb', charm: true });
    expect(c.body.ret.refine).toMatchObject({ success: false, outcome: 'protected', charm: true, after: 7 });
    const sp = pl.server();
    expect(P.item(sp, 'rb')!.plus).toBe(7);
    expect(sp.res.smithCharm).toBe(1);
    expect(sp.res.oreRare).toBe(17);
    const row = ledgerRows(db, pl.accountId).at(-1)!;
    expect(resOf(row, 'res_before').smithCharm).toBe(2);
    expect(resOf(row, 'res_after').smithCharm).toBe(1);
    expect(row.note).toMatch(/protected after=7 .*charm=1/);
  });

  it('destroy mode (config only): the item leaves the stash and the ledger lists it as out', async () => {
    const { player, db } = await setup();
    const pl = await player({ profile: p => { mats(p); p.items.push(at('rc', 9)); } });
    Object.assign(REF.REFINE.steps[9], { chance: 0, fail: 'destroy' });
    const r = await pl.cmd('enhance', { itemId: 'rc' });
    expect(r.body.ret.refine).toMatchObject({ outcome: 'destroy', success: false });
    expect(P.item(pl.server(), 'rc')).toBeUndefined();
    const row = ledgerRows(db, pl.accountId).at(-1)!;
    expect(JSON.parse(row.items_out as string)).toEqual(['rc']);
    expect(row.note).toMatch(/destroy after=destroyed/);
  });

  it('insufficient ore or charm: refused, nothing changes, the refusal is in the ledger', async () => {
    const { player, db } = await setup();
    const pl = await player({ profile: p => { mats(p); p.res.oreStar = 0; p.res.smithCharm = 0; p.items.push(at('rd', 8), at('re', 7)); } });
    const rev = pl.rev;
    const r = await pl.cmd('enhance', { itemId: 'rd' });
    expect(r.body.ok).toBe(false);
    expect(r.body.msg).toMatch(/แร่ดาวตกไม่พอ/);
    expect(r.body.rev).toBe(rev);
    const c = await pl.cmd('enhance', { itemId: 're', charm: true });
    expect(c.body.ok).toBe(false);
    expect(c.body.msg).toBe('ไม่มียันต์ช่างตีเหล็ก');
    const sp = pl.server();
    expect(P.item(sp, 'rd')!.plus).toBe(8);
    expect(P.item(sp, 're')!.plus).toBe(7);
    expect(sp.res.gold).toBe(200_000);
    expect(ledgerRows(db, pl.accountId).slice(-2).map(x => x.ok)).toEqual([0, 0]);
    // unknown argument fields are refused by the schema
    expect((await pl.cmd('enhance', { itemId: 're', protect: true })).status).toBe(400);
  });

  it('idempotent: replaying the same key returns the same roll and rolls nothing new', async () => {
    const { player, db } = await setup();
    const pl = await player({ profile: p => { mats(p); p.items.push(at('rf', 7)); } });
    const baseRev = pl.rev;
    const a = await pl.cmd('enhance', { itemId: 'rf' }, { key: 'refine-once', baseRev });
    const after = pl.server();
    const b = await pl.cmd('enhance', { itemId: 'rf' }, { key: 'refine-once', baseRev });
    expect(b.status).toBe(200);
    expect(b.body).toEqual(a.body);
    expect(pl.server()).toEqual(after);
    expect(ledgerRows(db, pl.accountId).filter(r => r.cmd === 'enhance')).toHaveLength(1);
  });

  it('the outcome is the server\'s: many attempts at 50% land near 50% whatever the client sends', async () => {
    const { player, db } = await setup();
    const pl = await player({ profile: p => { mats(p); p.res.oreRare = 10_000; p.res.gold = 100_000_000; p.items.push(at('rg', 7)); } });
    let wins = 0;
    const N = 200;
    for (let i = 0; i < N; i++) {
      const r = await pl.cmd('enhance', { itemId: 'rg' });
      expect(r.body.ok).toBe(true);
      if (r.body.ret.refine.success) wins++;
      edit(db, pl.accountId, p => { P.item(p, 'rg')!.plus = 7; });
      await pl.state();
    }
    // p = 0.5: 200 tries within 4 standard deviations (sd = 3.5%)
    expect(Math.abs(wins / N - 0.5)).toBeLessThan(0.15);
  });
});

describe('import: refine levels', () => {
  const base = () => {
    const p = veteran('fk-refine-imp', 18);
    p.stats.runs = 6; p.stats.clears = 1;
    return JSON.parse(JSON.stringify(p)) as Profile;
  };
  it('plus up to +10 passes when the item is otherwise valid; above +7 it is cut to +7 and noted', () => {
    const p = base();
    p.items.push(at('i9', 9), at('i6', 6), at('i10', 10));
    p.res.oreRare = 12; p.res.oreStar = 3; p.res.smithCharm = 1;
    const r = checkImport(p, 1);
    expect(r.errors).toEqual([]);
    expect(r.ok).toBe(true);
    const plus = (id: string) => r.profile!.items.find(i => i.id === id)!.plus;
    expect([plus('i9'), plus('i6'), plus('i10')]).toEqual([REF.REFINE.importMax, 6, REF.REFINE.importMax]);
    expect(REF.REFINE.importMax).toBe(7);
    expect(r.notes.join(' ')).toMatch(/refine capped to \+7: i9 \+9, i10 \+10/);
  });
  it('plus past the cap, or a fabricated item at a high plus, is rejected', () => {
    const p = base();
    p.items.push(at('i11', 11));
    expect(checkImport(p, 1).errors.join(' ')).toMatch(/plus 11 over \+10/);
    const q = base();
    const bad = at('ibad', 8);
    bad.affixes = [{ key: 'STR', value: 9999 }];
    q.items.push(bad);
    expect(checkImport(q, 1).ok).toBe(false);
  });
  it('refine materials are capped by progress', () => {
    const p = base();
    p.res.oreStar = 5000;
    expect(checkImport(p, 1).errors.join(' ')).toMatch(/res\.oreStar/);
  });
});
