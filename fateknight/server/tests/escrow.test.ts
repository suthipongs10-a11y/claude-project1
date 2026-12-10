import { describe, expect, it } from 'vitest';
import { openDb, type DB } from '../src/db.js';
import { createAccount } from '../src/auth.js';
import { hold, openHolds, release, transfer, type Assets } from '../src/escrow.js';
import { insertProfile, loadRow, newServerProfile } from '../src/store.js';
import { ITEMS, RNG, ST } from '../src/shared.js';
import type { Profile } from '../src/shared.js';

const FAM = ST.stoneFamilies().map(f => f.id).slice(0, 3);

function world(n: number) {
  const db = openDb(':memory:');
  const ids: string[] = [];
  for (let i = 0; i < n; i++) {
    const id = createAccount(db);
    const p = newServerProfile();
    p.res.gold = 1000 * (i + 1); p.res.crystals = 50; p.res.shards = 300;
    p.stones = { [FAM[0]]: 3, [FAM[1]]: 1 };
    p.rarityStones = { 4: 1 };
    for (let j = 0; j < 4; j++) p.items.push(ITEMS.rollItem(new RNG.Rng(RNG.seedState(`${i}-${j}`)), `w${i}x${j}`, 5, 'normal'));
    insertProfile(db, id, p, 'new');
    ids.push(id);
  }
  return { db, ids };
}
const prof = (db: DB, id: string) => JSON.parse(loadRow(db, id)!.data) as Profile;
/** content of an item without its (per-profile) id */
const itemKey = (it: { id: string }) => JSON.stringify({ ...it, id: undefined });

/** every asset in the world: profiles + open holds + the fee sink */
function totals(db: DB, ids: string[]) {
  const res: Record<string, number> = {}, stones: Record<string, number> = {}, rs: Record<string, number> = {};
  const items: string[] = [];
  const add = (into: Record<string, number>, from: Record<string, number> = {}) => { for (const [k, v] of Object.entries(from)) into[k] = (into[k] ?? 0) + v; };
  for (const id of ids) { const p = prof(db, id); add(res, p.res as unknown as Record<string, number>); add(stones, p.stones); add(rs, p.rarityStones); items.push(...p.items.map(itemKey)); }
  for (const h of db.prepare("SELECT assets FROM holds WHERE status = 'held'").all() as { assets: string }[]) {
    const a = JSON.parse(h.assets) as Assets;
    add(res, a.res); add(stones, a.stones); add(rs, a.rarityStones); items.push(...a.items.map(itemKey));
  }
  const sink = db.prepare("SELECT assets FROM sinks WHERE name = 'fees'").get() as { assets: string } | undefined;
  if (sink) add(res, JSON.parse(sink.assets));
  const clean = (o: Record<string, number>) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== 0).sort());
  return { res: clean(res), stones: clean(stones), rs: clean(rs), items: items.sort() };
}

describe('escrow primitive', () => {
  it('hold -> release gives everything back; hold -> transfer moves it, minus the fee', () => {
    const { db, ids: [a, b] } = world(2);
    const item = prof(db, a).items[0];
    const h = hold(db, a, { res: { crystals: 20, gold: 500 }, items: [item.id], stones: { [FAM[0]]: 2 } }, 'market:listing:1');
    expect(h.ok).toBe(true);
    const pa = prof(db, a);
    expect(pa.res.crystals).toBe(30);
    expect(pa.items.find(i => i.id === item.id)).toBeUndefined();
    expect(openHolds(db, a)).toHaveLength(1);
    // the same hold cannot settle twice
    const t = transfer(db, (h as { holdId: string }).holdId, b, { feePct: 0.05 });
    expect(t.ok).toBe(true);
    expect(release(db, (h as { holdId: string }).holdId).ok).toBe(false);
    const pb = prof(db, b);
    expect(pb.res.crystals).toBe(50 + 19); // 5% of 20 = 1 to the sink
    expect(pb.res.gold).toBe(2000 + 475);
    expect(pb.items.map(itemKey)).toContain(itemKey(item));
    expect(new Set(pb.items.map(i => i.id)).size).toBe(pb.items.length);
    expect(pb.stones[FAM[0]]).toBe(5);
    const h2 = hold(db, b, { res: { gold: 100 } }, 'hire:job:9');
    expect(release(db, (h2 as { holdId: string }).holdId).ok).toBe(true);
    expect(prof(db, b).res.gold).toBe(2475);
    const led = db.prepare('SELECT cmd FROM ledger ORDER BY id').all() as { cmd: string }[];
    expect(led.map(l => l.cmd)).toEqual(['hold', 'transfer_in', 'transfer_out', 'hold', 'release']);
  });

  it('refuses what is not there: overdraw, equipped items, unknown assets, empty holds', () => {
    const { db, ids: [a] } = world(1);
    const p = prof(db, a);
    expect(hold(db, a, { res: { crystals: 51 } }, 'x')).toEqual({ ok: false, error: 'insufficient crystals' });
    expect(hold(db, a, { res: { legacy: 1 } }, 'x').ok).toBe(false);
    expect(hold(db, a, { res: { gold: -5 } }, 'x').ok).toBe(false);
    expect(hold(db, a, { res: { gold: 1.5 } }, 'x').ok).toBe(false);
    expect(hold(db, a, { items: ['nope'] }, 'x').ok).toBe(false);
    expect(hold(db, a, { items: [p.items[0].id, p.items[0].id] }, 'x').ok).toBe(false);
    expect(hold(db, a, { stones: { [FAM[2]]: 1 } }, 'x').ok).toBe(false);
    expect(hold(db, a, { stones: { __proto__: 1 } as never }, 'x').ok).toBe(false);
    expect(hold(db, a, {}, 'x').ok).toBe(false);
    const k = p.roster[0];
    const worn = p.items.find(i => ITEMS.canEquip(k.classId, i));
    if (worn) {
      const db2 = db;
      const row = loadRow(db2, a)!;
      const q = JSON.parse(row.data) as Profile;
      q.roster[0].gear[worn.slot] = worn.id;
      db2.prepare('UPDATE profiles SET data = ?, rev = rev + 1 WHERE account_id = ?').run(JSON.stringify(q), a);
      expect(hold(db, a, { items: [worn.id] }, 'x')).toEqual({ ok: false, error: `item ${worn.id} is equipped` });
    }
    expect(prof(db, a).res.crystals).toBe(50);
  });

  it('property: no asset is ever created or destroyed over thousands of random operations', () => {
    const { db, ids } = world(5);
    const start = totals(db, ids);
    const r = new RNG.Rng(RNG.seedState('escrow-property'));
    const open: string[] = [];
    let applied = 0, refused = 0;
    for (let step = 0; step < 3000; step++) {
      const op = r.next();
      if (op < 0.5 || !open.length) {
        const who = r.pick(ids);
        const p = prof(db, who);
        const spec: Parameters<typeof hold>[2] = {};
        // sometimes more than the balance on purpose
        if (r.chance(0.8)) spec.res = { [r.pick(['gold', 'crystals', 'shards'])]: r.int(1, 400) };
        if (r.chance(0.3) && p.items.length) spec.items = [r.pick(p.items).id];
        if (r.chance(0.2)) spec.stones = { [r.pick(FAM)]: r.int(1, 2) };
        if (r.chance(0.1)) spec.rarityStones = { 4: 1 };
        const h = hold(db, who, spec, `prop:${step}`);
        if (h.ok) { open.push(h.holdId); applied++; } else refused++;
      } else {
        const i = r.int(0, open.length - 1);
        const id = open[i];
        const res = op < 0.75 ? release(db, id) : transfer(db, id, r.pick(ids), { feePct: r.pick([0, 0.05, 0.1]) });
        expect(res.ok).toBe(true);
        open.splice(i, 1);
        // settling twice never works
        expect(release(db, id).ok).toBe(false);
      }
      if (step % 250 === 0) expect(totals(db, ids)).toEqual(start);
    }
    expect(totals(db, ids)).toEqual(start);
    expect(applied).toBeGreaterThan(500);
    expect(refused).toBeGreaterThan(50);
    for (const id of ids) {
      const p = prof(db, id);
      for (const v of Object.values(p.res)) expect(v).toBeGreaterThanOrEqual(0);
      expect(new Set(p.items.map(i => i.id)).size).toBe(p.items.length);
    }
  });
});
