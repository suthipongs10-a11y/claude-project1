/**
 * The economy's books (src/econ.ts): after thousands of random market / buy order / hire / mail / admin / expiry
 * operations between several accounts, for every asset
 *
 *   sum over profiles + open holds + unclaimed mail + sinks - faucets   is unchanged
 *
 * Resources and stones by count (every resource key, every tradable one included), items by count and by content
 * (an item's id changes when it is credited; nothing else about it may). Knights and the summon currency never move.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { makeServer } from './helpers.js';
import { veteran } from './fixtures.js';
import { runToEnd, summarize } from '../src/verify.js';
import { adminSendMail } from '../src/mail.js';
import { adminCancelListing } from '../src/market.js';
import { adminCancelOrder } from '../src/orders.js';
import { adminCancelJob } from '../src/hire.js';
import { economyHousekeeping } from '../src/economy.js';
import { ITEMS, Q, RNG, ST } from '../src/shared.js';
import type { BattleState, Item, Profile } from '../src/shared.js';
import type { Assets } from '../src/escrow.js';

let close: (() => Promise<unknown>) | undefined;
afterEach(async () => { await close?.(); close = undefined; });

const N_ACC = 7;
const STEPS = 3000;
const FAMS = ST.stoneFamilies().slice(0, 3).map(f => f.id);
const RES = ['gold', 'shards', 'crystals', 'expCrystals', 'ore', 'legacy', 'recallSeals', 'fateStones', 'bossCore', 'oreRare', 'oreStar', 'smithCharm', 'arenaCoin', 'arenaTicket'];
const STACKS: [string, string][] = [['res', 'expCrystals'], ['res', 'ore'], ['res', 'recallSeals'], ['res', 'fateStones'], ['res', 'bossCore'], ['res', 'oreRare'], ['res', 'oreStar'], ['res', 'smithCharm'],
  ...FAMS.map(f => ['stone', f] as [string, string]), ['rstone', '4'], ['rstone', '5'], ['res', 'shards'], ['res', 'gold']];

function seedProfile(i: number) {
  return (p: Profile) => {
    Object.assign(p, veteran(p.seed, 25));
    p.res.gold = 50_000; p.res.expCrystals = 200; p.res.ore = 300; p.res.recallSeals = 20; p.res.fateStones = 40; p.res.bossCore = 10;
    p.res.oreRare = 30; p.res.oreStar = 15; p.res.smithCharm = 8;
    p.stones = Object.fromEntries(FAMS.map(f => [f, 10]));
    p.rarityStones = { 4: 5, 5: 2 };
    for (let k = 0; k < 8; k++) p.items.push(ITEMS.rollItem(new RNG.Rng(RNG.seedState(`eco${i}-${k}`)), `eco${i}x${k}`, 3 + (k % 5), 'normal', ITEMS.SLOTS[k % ITEMS.SLOTS.length], (1 + (k % 4)) as 1 | 2 | 3 | 4));
    for (let g = 0; g < 3; g++) for (const w of Q.giftEscort(p, Date.now())) {
      w.spec.mods = []; w.spec.cond = {};
      if ((i + g) % 2) { w.spec.hp = 0.05; w.spec.atk = 0.05; } else { w.spec.hp = 3; w.spec.atk = 3; w.spec.field!.hp = 0.05; }
    }
    // mystery writs (tower drops): posted as mystery jobs (fixed 5% deposit, a loss returns it whole)
    for (let g = 0; g < 3; g++) {
      const w = Q.grantWrit(p, Q.mysteryWrit(p, `eco-m${i}`, g + 1, 'boss', Date.now()));
      if (!w) continue;
      if ((i + g) % 2) { w.spec.hp = 0.05; w.spec.atk = 0.05; } else { w.spec.hp = 4; w.spec.atk = 4; if (w.spec.ward) w.spec.ward.hp = 0.05; }
    }
  };
}

interface Books { res: Record<string, number>; stones: Record<string, number>; rarityStones: Record<string, number>; items: number; content: Map<string, number> }
const strip = (it: Item) => { const { id: _id, ...rest } = it; return JSON.stringify(rest, Object.keys(rest).sort()); };
function books(db: import('../src/db.js').DB): Books {
  const b: Books = { res: {}, stones: {}, rarityStones: {}, items: 0, content: new Map() };
  const add = (into: Record<string, number>, from: Record<string, number> | undefined, sign = 1) => { for (const [k, n] of Object.entries(from ?? {})) into[k] = (into[k] ?? 0) + sign * n; };
  const addItems = (items: Item[]) => { for (const it of items) { b.items++; const c = strip(it); b.content.set(c, (b.content.get(c) ?? 0) + 1); } };
  const addAssets = (a: Assets) => { add(b.res, a.res); add(b.stones, a.stones); add(b.rarityStones, a.rarityStones); addItems(a.items ?? []); };
  for (const d of db.prepare('SELECT data FROM profiles').pluck().all() as string[]) {
    const p = JSON.parse(d) as Profile;
    add(b.res, p.res as unknown as Record<string, number>); add(b.stones, p.stones); add(b.rarityStones, p.rarityStones); addItems(p.items);
  }
  for (const a of db.prepare("SELECT assets FROM holds WHERE status = 'held'").pluck().all() as string[]) addAssets(JSON.parse(a));
  for (const a of db.prepare('SELECT assets FROM mail WHERE claimed_at IS NULL AND expired_at IS NULL AND assets IS NOT NULL').pluck().all() as string[]) addAssets(JSON.parse(a));
  for (const [t, sign] of [['sinks', 1], ['faucets', -1]] as const) {
    for (const r of db.prepare(`SELECT name, assets FROM ${t}`).all() as { name: string; assets: string }[]) {
      const x = JSON.parse(r.assets) as { res?: Record<string, number>; stones?: Record<string, number>; rarityStones?: Record<string, number>; items?: number };
      add(b.res, x.res, sign); add(b.stones, x.stones, sign); add(b.rarityStones, x.rarityStones, sign); b.items += sign * (x.items ?? 0);
    }
  }
  for (const o of [b.res, b.stones, b.rarityStones]) for (const k of Object.keys(o)) if (!o[k]) delete o[k];
  return b;
}

describe('economy conservation (random operations)', () => {
  it(`${STEPS} random mail / market / order / hire / admin / expiry operations keep every asset's books balanced`, async () => {
    const s = await makeServer({}, { global: 1e9, cmdPerMin: 1e9 });
    close = () => s.app.close();
    const acc = [];
    for (let i = 0; i < N_ACC; i++) {
      const pl = await s.player({ profile: seedProfile(i) });
      s.db.prepare('INSERT INTO econ_gate (account_id, passed_at) VALUES (?, 0)').run(pl.accountId);
      acc.push(pl);
    }
    const r = new RNG.Rng(RNG.seedState('economy-conservation'));
    const pick = <T>(xs: T[]): T => xs[r.int(0, xs.length - 1)];
    const b0 = books(s.db);
    const knights0 = acc.map(a => a.server().roster.map(k => k.uuid).sort().join());
    const summon0 = acc.map(a => [a.server().res.shards, a.server().res.crystals].join());
    let hk = Date.now();
    const count: Record<string, number> = {};
    const okc: Record<string, number> = {};
    const did = (op: string, ok: boolean) => { count[op] = (count[op] ?? 0) + 1; if (ok) okc[op] = (okc[op] ?? 0) + 1; };
    // a wage (now and then under the rank's minimum: refused), any deposit level, sometimes requirements
    const postArgs = (writId: string) => ({
      writId, wage: r.chance(0.1) ? r.int(1, 400) : r.int(400, 5000), deposit: pick([5, 25, 50, 100]),
      ...(r.chance(0.3) ? { minFloor: r.int(0, 30), minJobs: pick([0, 3]), minRate: pick([0, 50]), allowNew: r.chance(0.7) } : {}),
    });
    const openIds = (table: string, col?: string, me?: string) => s.db.prepare(`SELECT id FROM ${table} WHERE status = 'open'${col ? ` AND ${col} = ?` : ''}`).pluck().all(...(col ? [me] : [])) as number[];

    for (let step = 0; step < STEPS; step++) {
      const a = pick(acc);
      const roll = r.int(0, 99);
      if (roll < 18) {
        const p = a.server();
        if (r.chance(0.35) && p.items.length) {
          const it = pick(p.items);
          did('sell item', (await a.cmd('marketSell', { kind: 'item', itemId: it.id, qty: 1, price: r.int(1, 3000) })).body.ok);
        } else {
          const [kind, key] = pick(STACKS);
          did('sell stack', (await a.cmd('marketSell', { kind, key, qty: r.int(1, 12), price: r.int(1, 400) })).body.ok);
        }
      } else if (roll < 36) {
        const ids = openIds('market_listings');
        if (ids.length) {
          const id = pick(ids);
          const qty = (s.db.prepare('SELECT qty FROM market_listings WHERE id = ?').pluck().get(id) as number) ?? 1;
          // sometimes a double tap of the same buy
          const n = r.int(1, Math.max(1, qty));
          if (r.chance(0.1)) { const [x, y] = await Promise.all([a.cmd('marketBuy', { id, qty: n }), pick(acc).cmd('marketBuy', { id, qty: n })]); did('buy (race)', x.body.ok || y.body.ok); }
          else did('buy', (await a.cmd('marketBuy', { id, qty: n })).body.ok);
        }
      } else if (roll < 41) {
        const ids = openIds('market_listings', 'seller', a.accountId);
        if (ids.length) did('cancel listing', (await a.cmd('marketCancel', { id: pick(ids) })).body.ok);
      } else if (roll < 50) {
        if (r.chance(0.3)) {
          const base = pick(ITEMS.BASES);
          did('order item', (await a.cmd('marketOrder', { kind: 'item', key: base.id, qty: r.int(1, 3), price: r.int(1, 2000), minQuality: r.int(0, 2), minTier: 1 })).body.ok);
        } else {
          const [kind, key] = pick(STACKS);
          did('order stack', (await a.cmd('marketOrder', { kind, key, qty: r.int(1, 15), price: r.int(1, 300) })).body.ok);
        }
      } else if (roll < 60) {
        const ids = openIds('market_orders');
        if (ids.length) {
          const o = s.db.prepare('SELECT * FROM market_orders WHERE id = ?').get(pick(ids)) as { id: number; kind: string; key: string; qty: number; min_quality: number };
          if (o.kind === 'item') {
            const fit = a.server().items.find(it => ITEMS.baseOf(it)?.id === o.key && it.quality >= o.min_quality);
            if (fit) did('fill item', (await a.cmd('marketFill', { id: o.id, qty: 1, itemId: fit.id })).body.ok);
          } else did('fill stack', (await a.cmd('marketFill', { id: o.id, qty: r.int(1, o.qty) })).body.ok);
        }
      } else if (roll < 64) {
        const ids = openIds('market_orders', 'buyer', a.accountId);
        if (ids.length) did('cancel order', (await a.cmd('marketOrderCancel', { id: pick(ids) })).body.ok);
      } else if (roll < 76) {
        if (r.chance(0.5)) did('claim all', (await a.cmd('mailClaimAll', {})).body.ok);
        else {
          const m = s.db.prepare('SELECT id FROM mail WHERE account_id = ? AND claimed_at IS NULL AND expired_at IS NULL LIMIT 1').pluck().get(a.accountId) as number | undefined;
          if (m) did('claim one', (await a.cmd('mailClaim', { id: m })).body.ok);
        }
      } else if (roll < 86) {
        // the hire board: post, take, fight to the end (honest claim), abandon, cancel
        const p = a.server();
        const sub = r.int(0, 5);
        if (sub === 5) {
          // the whole flow in one go: a posts, another takes, fights to the end
          const own = Q.questSave(p).held.filter(x => x.status === 'accepted' && x.owner === p.seed);
          const w = own.length ? pick(own) : undefined;
          const m = pick(acc.filter(x => x !== a));
          if (w) {
            const post = await a.cmd('hirePost', postArgs(w.id));
            did('hire post', post.body.ok);
            const take = post.body.ok ? await m.cmd('hireTake', { id: post.body.ret.job }) : undefined;
            if (take) did('hire take', take.body.ok);
            const st = take?.body.ok ? await m.cmd('hireStart', { id: post.body.ret.job, sheet: m.server().formation }) : undefined;
            if (st) did('hire start', st.body.ok);
            if (st?.body.ok) {
              const end = summarize(runToEnd(m.server().quests!.battle!.state as BattleState));
              did('hire finish', (await m.cmd('questFinish', { claim: { result: end.result, time: end.time, units: end.units } })).body.ok);
              did(end.result === 'win' ? 'hire won' : 'hire lost', true);
            }
          }
        } else if (sub === 0) {
          const own = Q.questSave(p).held.filter(x => x.status === 'accepted' && x.owner === p.seed);
          const w = own.length ? pick(own) : undefined;
          if (w) did('hire post', (await a.cmd('hirePost', postArgs(w.id))).body.ok);
        } else if (sub === 1 || sub === 2) {
          if (sub === 1) {
            const ids = s.db.prepare("SELECT id FROM hire_jobs WHERE status = 'open' AND owner != ?").pluck().all(a.accountId) as number[];
            if (ids.length) did('hire take', (await a.cmd('hireTake', { id: pick(ids) })).body.ok);
          }
          const j = s.db.prepare("SELECT id FROM hire_jobs WHERE status = 'taken' AND fighter = ?").pluck().get(a.accountId) as number | undefined;
          if (j && r.chance(0.15)) did('hire abandon', (await a.cmd('hireAbandon', { id: j })).body.ok);
          else if (j && (sub === 2 || r.chance(0.7))) {
            const st = await a.cmd('hireStart', { id: j, sheet: a.server().formation });
            did('hire start', st.body.ok);
            if (st.body.ok && r.chance(0.85)) {
              const end = summarize(runToEnd(a.server().quests!.battle!.state as BattleState));
              const drop = r.chance(0.2);
              did('hire finish', (await a.cmd(drop ? 'questDrop' : 'questFinish', drop ? {} : { claim: { result: end.result, time: end.time, units: end.units } })).body.ok);
            }
          }
        } else if (sub === 3) {
          const j = s.db.prepare("SELECT id FROM hire_jobs WHERE status IN ('taken', 'fighting') AND fighter = ?").pluck().get(a.accountId) as number | undefined;
          if (j) did('hire abandon', (await a.cmd('hireAbandon', { id: j })).body.ok);
        } else {
          const j = s.db.prepare("SELECT id FROM hire_jobs WHERE status = 'open' AND owner = ?").pluck().get(a.accountId) as number | undefined;
          if (j) did('hire cancel', (await a.cmd('hireCancel', { id: j })).body.ok);
        }
      } else if (roll < 89) {
        // the team: system mail (a faucet), cancelling a listing / order / job
        const t = r.int(0, 3);
        try {
          if (t === 0) { adminSendMail(s.db, 'admin', { to: r.chance(0.2) ? 'all' : a.accountId, title: 'gift', body: '', res: { gold: r.int(1, 500), ore: r.int(0, 5), oreRare: r.int(0, 2) } }); did('admin mail', true); }
          else if (t === 1) { const ids = openIds('market_listings'); if (ids.length) { adminCancelListing(s.db, pick(ids), 'test'); did('admin cancel listing', true); } }
          else if (t === 2) { const ids = openIds('market_orders'); if (ids.length) { adminCancelOrder(s.db, pick(ids), 'test'); did('admin cancel order', true); } }
          else { const ids = s.db.prepare("SELECT id FROM hire_jobs WHERE status IN ('open', 'taken')").pluck().all() as number[]; if (ids.length) { adminCancelJob(s.db, pick(ids), 'test'); did('admin cancel job', true); } }
        } catch { did('admin refused', false); }
      } else if (roll < 93) {
        // time passes: listings / orders expire (72 h), hire deadlines pass (30 min + grace), now and then mail expires (30 days)
        hk += r.chance(0.15) ? 31 * 86_400_000 : r.chance(0.5) ? 73 * 3_600_000 : 61 * 60_000;
        economyHousekeeping(s.db, hk);
        did('housekeeping', true);
      } else {
        // the daily caps and hourly rates would soon refuse everything: move recorded activity a couple of days back
        s.db.exec(`UPDATE econ_flows SET ts = ts - 172800000; UPDATE market_trades SET ts = ts - 172800000;
          UPDATE market_listings SET created_at = created_at - 7200000; UPDATE market_orders SET created_at = created_at - 7200000`);
        // the hire cooldowns too (events written by housekeeping carry its later clock)
        s.db.prepare('UPDATE hire_events SET ts = MIN(ts, ?) - 172800000').run(Date.now());
        // now and then an account's Gold-in room nearly used up: deposit Gold to it overflows to the sink
        if (r.chance(0.3)) s.db.prepare("INSERT INTO econ_flows (ts, kind, ref, payer, payee, gold) VALUES (?, 'listing', 0, 'x', ?, ?)").run(Date.now(), pick(acc).accountId, 19_900);
      }
      if (step % 250 === 249) {
        const b = books(s.db);
        expect(b.res).toEqual(b0.res);
        expect(b.stones).toEqual(b0.stones);
        expect(b.rarityStones).toEqual(b0.rarityStones);
        expect(b.items).toBe(b0.items);
      }
    }
    // final: every key, plus item contents (each content present now was there at the start, no more often)
    const b = books(s.db);
    expect(b.res).toEqual(b0.res);
    expect(b.stones).toEqual(b0.stones);
    expect(b.rarityStones).toEqual(b0.rarityStones);
    expect(b.items).toBe(b0.items);
    for (const [c, n] of b.content) expect(n).toBeLessThanOrEqual(b0.content.get(c) ?? 0);
    for (const k of RES) expect(b0.res[k] === undefined || typeof b.res[k] === 'number' || b0.res[k] === 0).toBe(true);
    // knights and the summon currencies never moved
    expect(acc.map(a => a.server().roster.map(k => k.uuid).sort().join())).toEqual(knights0);
    expect(acc.map(a => [a.server().res.shards, a.server().res.crystals].join())).toEqual(summon0);
    // the run really exercised the paths (successful operations of each kind)
    for (const op of ['sell item', 'sell stack', 'buy', 'cancel listing', 'order stack', 'fill stack', 'cancel order', 'claim all', 'hire post', 'hire take', 'hire start', 'hire finish', 'hire won', 'hire lost', 'hire abandon', 'admin mail', 'housekeeping'])
      expect(okc[op] ?? 0, op).toBeGreaterThan(0);
    // the new deposit paths really ran: loss compensations / forfeits to posters, mystery jobs posted and fought
    const ev = s.db.prepare('SELECT kind, COUNT(*) AS n FROM hire_events GROUP BY kind').all() as { kind: string; n: number }[];
    console.log('hire events:', JSON.stringify(ev), 'mystery jobs:', s.db.prepare('SELECT status, COUNT(*) AS n FROM hire_jobs WHERE mystery = 1 GROUP BY status').all(),
      'over-cap sink:', s.db.prepare("SELECT assets FROM sinks WHERE name = 'hire_forfeit_over_cap'").pluck().get());
    for (const k of ['loss_comp', 'abandon']) expect(ev.find(e => e.kind === k)?.n ?? 0, k).toBeGreaterThan(0);
    expect((s.db.prepare("SELECT COUNT(*) FROM hire_jobs WHERE mystery = 1 AND status IN ('won', 'lost')").pluck().get() as number)).toBeGreaterThan(0);
    const sinks = s.db.prepare('SELECT name FROM sinks').pluck().all() as string[];
    expect(sinks).toEqual(expect.arrayContaining(['market_fee', 'mail_expired']));
    console.log('economy ops (tried / ok):', JSON.stringify(Object.fromEntries(Object.keys(count).sort().map(k => [k, `${count[k]}/${okc[k] ?? 0}`]))));
  }, 600_000);
});
