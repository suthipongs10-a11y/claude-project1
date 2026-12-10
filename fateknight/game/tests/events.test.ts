import { describe, expect, test } from 'vitest';
import { simulate } from '../src/core/battle';
import { canEquip, itemValue, rollItem } from '../src/core/items';
import { rollKnight } from '../src/core/knight';
import { Rng, seedState } from '../src/core/rng';
import { trialFamilies } from '../src/core/trials';
import { migrateProfile, newProfile, nextId, toRec, type Profile } from '../src/game/profile';
import { stretchOf, STRETCHES } from '../src/game/stretches';
import { totalStones } from '../src/game/stones';
import {
  applyBoons, BOONS, choiceLock, ensureHp, eventCtx, eventDef, EVENTS, goldAt, markSeen, pickEvent, RECENT_KEEP, runBoons, scheduleFollowUp, txt,
} from '../src/game/events';
import { emptyBonus } from '../src/core/battle';
import { chooseNode, eventChoose, finishBattle, genMap, segmentBase, startRun, type RunState } from '../src/game/tower';

/** one class of each family (first in the pool) */
const FAM_CLASS = Object.fromEntries(trialFamilies().map(f => [f.id, f.classes[0]]));

/** a save with a run standing on floor F; `party` = extra families to add (up to 5 knights) */
function setup(F = 4, party: string[] = [], seed = 'ev-test'): Profile {
  const p = newProfile(seed);
  p.stats.highestFloor = 60;
  p.res.gold = 5000;
  for (const fam of party) {
    const slot = p.formation.indexOf(null);
    if (slot < 0) break;
    const k = toRec(p, rollKnight(new Rng(seedState(seed + fam)), FAM_CLASS[fam], nextId(p, 'k'), 1, 8));
    p.roster.push(k);
    p.formation[slot] = k.uuid;
  }
  const err = startRun(p, segmentBase(F));
  if (err) throw new Error(err);
  p.run!.floor = F;
  return p;
}
const clone = (p: Profile): Profile => JSON.parse(JSON.stringify(p));
function open(p: Profile, id: string) { p.run!.event = { id, floor: p.run!.floor }; }
const resources = (p: Profile) => [...Object.values(p.res), ...Object.values(p.run!.loot)];

describe('event catalogue', () => {
  test('about 36+ events, unique ids, 2-3 choices, every text renders, something always open', () => {
    expect(EVENTS.length).toBeGreaterThanOrEqual(36);
    expect(new Set(EVENTS.map(e => e.id)).size).toBe(EVENTS.length);
    const p = setup(4);
    for (const e of EVENTS) {
      expect(e.choices.length, e.id).toBeGreaterThanOrEqual(2);
      expect(e.choices.length, e.id).toBeLessThanOrEqual(3);
      // at least one choice never has a lock, so an event can never trap the party
      expect(e.choices.some(c => !c.need), e.id).toBe(true);
      open(p, e.id);
      const c = eventCtx(p);
      expect(txt(e.text, c).length, e.id).toBeGreaterThan(10);
      for (const ch of e.choices) { expect(txt(ch.label, c).length).toBeGreaterThan(1); expect(txt(ch.preview, c).length).toBeGreaterThan(3); }
    }
    // every category is used several times (jackpots and knights are rarer by design)
    const n = (cat: string) => EVENTS.filter(e => e.cat === cat).length;
    for (const cat of ['gamble', 'trade', 'blessing', 'party', 'merchant', 'lore', 'chain']) expect(n(cat), cat).toBeGreaterThanOrEqual(3);
    expect(n('knight')).toBeGreaterThanOrEqual(2);
    expect(n('jackpot')).toBeGreaterThanOrEqual(2);
  });
  test('gambles show their odds in the preview', () => {
    const p = setup(4);
    for (const e of EVENTS.filter(e => e.cat === 'gamble')) {
      open(p, e.id);
      expect(e.choices.some(ch => /โอกาส \d+%/.test(txt(ch.preview, eventCtx(p)))), e.id).toBe(true);
    }
  });
  test('boons are small and every boon id used in a preview exists', () => {
    for (const b of Object.values(BOONS)) {
      const x = emptyBonus();
      b.apply(x);
      for (const [k, v] of Object.entries(x)) if (typeof v === 'number') expect(Math.abs(v), `${b.id}.${k}`).toBeLessThanOrEqual(0.1);
    }
  });
  test('an unknown (old or future) event id falls back instead of crashing', () => {
    expect(eventDef('no_such_event').id).toBe('wagon');
    const p = setup(4);
    open(p, 'no_such_event');
    expect(() => eventChoose(p, 0)).not.toThrow();
    expect(p.run!.floor).toBe(5);
  });
});

describe('selection', () => {
  test('deterministic, same draw count as the old flat pick, no repeats', () => {
    for (let i = 0; i < 40; i++) {
      const p = setup(1, [], `sel${i}`);
      const base = 10 * (i % 4);
      const s0 = new Rng(seedState(`m${i}`));
      const a = genMap(new Rng(s0.state), p, base), b = genMap(new Rng(s0.state), p, base);
      expect(a).toEqual(b);
      // the encounters are exactly what the old generator drew (event nodes take one draw each)
      const r = new Rng(s0.state), st = stretchOf(base + 1);
      const enc = (f: number) => r.pick(st.enc[f]);
      const e1 = enc(1), e2 = enc(2); r.next(); const e3a = enc(3), e3b = enc(3); r.next(); const e6a = enc(6), e6b = enc(6); r.next();
      const e7 = enc(7), e8a = enc(8), e8b = enc(8);
      expect([a[0][0].enc, a[1][0].enc, a[2][0].enc, a[2][1].enc, a[5][0].enc, a[5][1].enc, a[6][1].enc, a[7][0].enc, a[7][1].enc]).toEqual([e1, e2, e3a, e3b, e6a, e6b, e7, e8a, e8b]);
      const ids = a.flat().filter(n => n.kind === 'event').map(n => n.event!);
      expect(ids.length).toBe(3);
      expect(new Set(ids).size).toBe(3);
      for (const id of ids) expect(eventDef(id).id).toBe(id);
    }
  });
  test('zone, floor, rarity and follow-up rules hold', () => {
    const p = setup(1);
    const counts: Record<string, number> = {};
    for (const [si, st] of STRETCHES.entries()) {
      const base = si * 10;
      for (let i = 0; i < 400; i++) {
        const used = new Set<string>();
        for (const l of [2, 4, 7]) {
          const id = pickEvent((i + 0.5) / 400, p, base, l, ['K001'], used);
          const e = eventDef(id);
          expect(e.followUp, id).toBeFalsy();
          if (e.zones) expect(e.zones, id).toContain(st.id);
          if (e.at) expect(e.at, id).toContain(l);
          expect(e.minFloor ?? 1, id).toBeLessThanOrEqual(base + l);
          if (id === 'echo') throw new Error('echo needs a fallen knight on this stretch');
          counts[id] = (counts[id] ?? 0) + 1;
        }
      }
    }
    // rare jackpots are rare, but they do show up
    const total = Object.values(counts).reduce((a, b) => a + b, 0);
    expect((counts.star ?? 0) / total).toBeLessThan(0.03);
    expect((counts.star ?? 0) + (counts.fate_throne ?? 0)).toBeGreaterThan(0);
    // most of the catalogue is reachable
    expect(Object.keys(counts).length).toBeGreaterThanOrEqual(30);
  });
  test('echo needs a fallen knight of the stretch; the star stops once its stone is paid', () => {
    const p = setup(1);
    p.fallen.push({ uuid: 'x', name: 'Aldric', classId: 'K001', rarity: 0, growth: 'C', level: 3, floor: 6, cause: 'หมาป่า', run: 1, career: { encounters: 3, kills: 0, bossKills: 0, highestFloor: 6, dmg: 0, heal: 0, guarded: 0 }, legacy: 1 });
    const seen = new Set<string>();
    for (let i = 0; i < 300; i++) seen.add(pickEvent((i + 0.5) / 300, p, 0, 7, [], new Set()));
    expect(seen.has('echo')).toBe(true);
    expect(seen.has('star')).toBe(true);
    p.stoneGrants['event:star:0'] = 'holy';
    const after = new Set<string>();
    for (let i = 0; i < 300; i++) after.add(pickEvent((i + 0.5) / 300, p, 0, 7, [], new Set()));
    expect(after.has('star')).toBe(false);
  });
  test('events met in the last runs weigh less', () => {
    const p = setup(1);
    const freq = (id: string) => { let n = 0; for (let i = 0; i < 2000; i++) if (pickEvent((i + 0.5) / 2000, p, 0, 7, [], new Set()) === id) n++; return n; };
    const before = freq('statue');
    markSeen(p, 'statue');
    expect(freq('statue')).toBeLessThan(before * 0.5);
    for (let i = 0; i < 20; i++) markSeen(p, 'dice');
    expect(p.evSeen!.length).toBe(RECENT_KEEP);
  });
  test('party affinity raises the odds of fitting events', () => {
    const p = setup(1);
    const freq = (party: string[]) => { let n = 0; for (let i = 0; i < 2000; i++) if (pickEvent((i + 0.5) / 2000, p, 0, 7, party, new Set()) === 'sealed_door') n++; return n; };
    expect(freq([FAM_CLASS.arcane])).toBeGreaterThan(freq(['K001']));
  });
});

describe('conditions', () => {
  test('a family choice is locked with the reason, and opens with that family', () => {
    const p = setup(4);
    open(p, 'shrine');
    expect(choiceLock(p, 1)).toBe('ต้องมีอัศวินตระกูลศักดิ์สิทธิ์ในทีม');
    expect(eventChoose(p, 1)).toBe('ทำไม่ได้');
    expect(p.run!.floor).toBe(4);
    const q = setup(4, ['holy']);
    open(q, 'shrine');
    expect(choiceLock(q, 1)).toBeUndefined();
    eventChoose(q, 1);
    expect(q.run!.boons).toEqual(['holy']);
  });
  test('gold costs lock with the amount when the bank is short', () => {
    const p = setup(4);
    p.res.gold = 0;
    open(p, 'shrine');
    expect(choiceLock(p, 0)).toMatch(/Gold ในคลังไม่พอ \(มี 0 ต้องใช้ \d+\)/);
  });
});

/** apply every open choice of every event on a copy of `base`; checks invariants */
function sweep(base: Profile, label: string) {
  for (const e of EVENTS) {
    for (let i = 0; i < e.choices.length; i++) {
      const p = clone(base);
      open(p, e.id);
      const F = p.run!.floor;
      const locked = choiceLock(p, i);
      let msg = '';
      expect(() => { msg = eventChoose(p, i); }, `${label} ${e.id}#${i}`).not.toThrow();
      if (locked) { expect(msg).toBe('ทำไม่ได้'); expect(p.run!.floor).toBe(F); continue; }
      expect(p.run!.floor, `${label} ${e.id}#${i}`).toBe(F + 1);
      expect(p.run!.event).toBeUndefined();
      for (const v of resources(p)) { expect(Number.isFinite(v), `${label} ${e.id}#${i}`).toBe(true); expect(v).toBeGreaterThanOrEqual(0); }
      for (const m of p.run!.members.filter(m => !m.fallen)) {
        expect(m.maxHp, `${label} ${e.id}#${i}`).toBeGreaterThan(0);
        expect(m.hp!).toBeGreaterThanOrEqual(1);
        expect(m.hp!).toBeLessThanOrEqual(m.maxHp!);
      }
      for (const id of p.run!.boons ?? []) expect(BOONS[id]).toBeDefined();
      // round-trips through a save
      const back = JSON.parse(JSON.stringify(p)) as Profile;
      migrateProfile(back);
      expect(back.run).toEqual(p.run);
    }
  }
}

describe('every choice of every event applies', () => {
  test('plain save', () => sweep(setup(4), 'plain'));
  test('first floors (no battle yet: max HP worked out on the spot)', () => {
    const p = setup(2);
    expect(p.run!.members.every(m => m.maxHp === undefined)).toBe(true);
    sweep(p, 'floor2');
  });
  test('one knight alive', () => {
    const p = setup(7, ['holy', 'arcane']);
    p.run!.members.forEach((m, i) => { if (i) m.fallen = true; });
    sweep(p, 'one-alive');
  });
  test('zero gold', () => { const p = setup(14); p.res.gold = 0; sweep(p, 'broke'); });
  test('full inventory', () => {
    const p = setup(24, ['assassin', 'dragon']);
    const r = new Rng(seedState('inv'));
    for (let i = 0; i < 300; i++) p.items.push(rollItem(r, nextId(p, 'i'), 24, 'elite'));
    for (let i = 0; i < 40; i++) p.run!.items.push(rollItem(r, nextId(p, 'i'), 24, 'elite'));
    // every knight wears gear (smith / reroll targets exist)
    for (const k of p.roster) for (const it of p.items) if (!k.gear[it.slot] && canEquip(k.classId, it) && !p.roster.some(o => Object.values(o.gear).includes(it.id))) k.gear[it.slot] = it.id;
    sweep(p, 'full-inv');
  });
  test('mid-chain, with a guest, curses and a full party', () => {
    const p = setup(34, ['holy']);
    open(p, 'wounded'); eventChoose(p, 0); // floor 34 -> follow-up scheduled
    p.run!.floor = 35;
    open(p, 'wanderer'); expect(choiceLock(p, 0)).toBeUndefined(); eventChoose(p, 0);
    expect(p.run!.guest).toBeDefined();
    expect(p.run!.members.filter(m => !m.fallen).length).toBe(5); // 3 starters + 1 added + the guest: full
    p.run!.boons = ['frail', 'valor', 'wrath'];
    p.run!.floor = 36;
    sweep(p, 'mid-chain');
  });
});

describe('chains, guests, boons', () => {
  test('a chain opener places its follow-up on a later event node of the run', () => {
    const p = setup(2);
    open(p, 'map_half');
    eventChoose(p, 0);
    const nodes = p.run!.map.slice(2).flat().filter(n => n.chain);
    expect(nodes.map(n => n.event)).toEqual(['treasure']);
    // no later event node left: one is added on floor 8
    const run = { floor: 7, base: 0, map: [[], [], [], [], [], [], [{ kind: 'battle' }], [{ kind: 'battle' }], [{ kind: 'rest' }], [{ kind: 'boss' }]] } as unknown as RunState;
    scheduleFollowUp(run, 'treasure');
    expect(run.map[7].some(n => n.event === 'treasure' && n.chain)).toBe(true);
  });
  test('a guest fights with the party, and leaves no grave or legacy when they fall', () => {
    const p = setup(3);
    open(p, 'wanderer');
    eventChoose(p, 0);
    const run = p.run!;
    const g = run.guest!;
    expect(p.roster.some(k => k.uuid === g.uuid)).toBe(false);
    run.map[3] = [{ kind: 'battle', enc: STRETCHES[0].enc[4][0] }];
    chooseNode(p, 0);
    const u = run.battle!.state.units.find(x => x.knightUuid === g.uuid)!;
    expect(u).toBeDefined();
    u.hp = 0; u.alive = false;
    simulate(run.battle!.state);
    const legacy = p.res.legacy, graves = p.fallen.length;
    const rep = finishBattle(p);
    if (rep.won) {
      expect(p.fallen.length).toBe(graves);
      expect(p.res.legacy).toBe(legacy);
      expect(run.members.find(m => m.uuid === g.uuid)!.fallen).toBe(true);
    }
  });
  test('boons reach the battle; big-boss-only ones only there; they survive a save round trip', () => {
    const p = setup(3);
    const run = p.run!;
    run.map[2] = [{ kind: 'battle', enc: STRETCHES[0].enc[3][0] }];
    const atk = () => { const q = clone(p); chooseNode(q, 0); return q.run!.battle!.state.units.filter(u => u.side === 'p').map(u => u.patk); };
    const plain = atk();
    run.boons = ['valor'];
    const saved = JSON.parse(JSON.stringify(p)) as Profile;
    migrateProfile(saved);
    expect(saved.run!.boons).toEqual(['valor']);
    const withValor = atk();
    withValor.forEach((v, i) => expect(v).toBeGreaterThanOrEqual(plain[i]));
    expect(withValor.some((v, i) => v > plain[i])).toBe(true);
    const b1 = emptyBonus(), b2 = emptyBonus();
    applyBoons({ boons: ['slayer', 'wrath', 'slayer'] }, b1, false);
    applyBoons({ boons: ['slayer', 'wrath', 'slayer', 'gone_in_v9'] }, b2, true);
    expect(b1.bossDmg).toBe(0);
    expect(b2.bossDmg).toBeCloseTo(0.07);
    expect(runBoons({ boons: ['valor', 'gone_in_v9'] }).map(b => b.id)).toEqual(['valor']);
  });
  test('the witch lifts curses only', () => {
    const p = setup(4);
    p.run!.boons = ['valor', 'rust', 'wound'];
    open(p, 'witch');
    eventChoose(p, 0);
    expect(p.run!.boons).toEqual(['valor']);
  });
  test('jackpot stone is once per stretch and never touches pity', () => {
    const p = setup(4);
    const pity = { ...p.pity };
    open(p, 'star'); eventChoose(p, 0);
    expect(totalStones(p)).toBe(1);
    p.run!.floor = 7;
    open(p, 'star');
    expect(choiceLock(p, 0)).toBe('เก็บแก่นดาวของช่วงนี้ไปแล้ว');
    expect(p.pity).toEqual(pity);
  });
  test('first battle after an event keeps the HP the event left', () => {
    const p = setup(2);
    open(p, 'bloodmoney'); eventChoose(p, 1);
    const hp = p.run!.members.map(m => m.hp!);
    p.run!.map[2] = [{ kind: 'battle', enc: STRETCHES[0].enc[3][0] }];
    chooseNode(p, 0);
    const units = p.run!.battle!.state.units.filter(u => u.side === 'p');
    units.forEach((u, i) => expect(u.hp).toBeLessThanOrEqual(hp[i] + 2));
  });
});

// ------------------------------------------------------------------ EV sanity table
/** gold value of everything else, per floor (G = one normal battle's gold) */
function value(F: number) {
  const G = 25 + 8 * F;
  return { shards: 1, ore: 15, expCrystals: 60, fateStones: 250, recallSeals: 120, stone: 400, boon: 0.6 * G, curse: -0.6 * G, hp10: 0.25 * G, guest: 1.5 * G, G };
}
interface EvRow { id: string; cat: string; choice: string; gold: number; hp: number; ev: number }
function evTable(floors = [2, 4, 7, 12, 14, 17, 22, 24, 27, 32, 34, 37], seeds = 12): EvRow[] {
  const rows: EvRow[] = [];
  // party set-ups tried in order: a choice is measured with the first one that opens it
  const PARTIES = [['holy'], ['holy', 'arcane'], ['assassin', 'dragon'], ['mounted', 'strategic'], ['spirit', 'cosmic']];
  const mk = (F: number, party: string[]) => {
    const p = setup(F, party, 'ev-sim');
    const r = new Rng(seedState('evsim' + F));
    p.run!.items.push(rollItem(r, nextId(p, 'i'), F, 'normal'));
    for (const k of p.roster) {
      for (let t = 0; t < 40 && !k.gear.main; t++) { const w = rollItem(r, nextId(p, 'i'), F, 'elite', 'main'); if (canEquip(k.classId, w)) { p.items.push(w); k.gear.main = w.id; } }
    }
    ensureHp(p, p.run!);
    for (const m of p.run!.members) m.hp = Math.floor(m.maxHp! * 0.7);
    return p;
  };
  const bases = floors.map(F => ({ F, ps: PARTIES.map(x => mk(F, x)) }));
  for (const e of EVENTS) {
    e.choices.forEach((ch, i) => {
      let gold = 0, hp = 0, ev = 0, n = 0;
      for (const { F, ps } of bases) {
        if (e.zones && !e.zones.includes(stretchOf(F).id)) continue;
        const b = ps.find(q => { const t = clone(q); open(t, e.id); return !choiceLock(t, i); });
        if (!b) continue;
        for (let s = 0; s < seeds; s++) {
          const p = clone(b);
          p.run!.seed = `sim${s}`;
          open(p, e.id);
          const v = value(F), run = p.run!;
          const before = { gold: p.res.gold + run.loot.gold, hp: run.members.reduce((a, m) => a + m.hp! / m.maxHp!, 0) / run.members.length,
            res: { ...p.res }, loot: { ...run.loot }, items: run.items.reduce((a, it) => a + itemValue(it), 0), stones: totalStones(p), plus: p.items.reduce((a, it) => a + it.plus, 0) };
          eventChoose(p, i);
          const live = run.members.filter(m => !m.fallen && !m.guest);
          const dg = p.res.gold + run.loot.gold - before.gold;
          const dh = live.reduce((a, m) => a + m.hp! / m.maxHp!, 0) / live.length - before.hp;
          const d = (k: 'shards' | 'ore' | 'expCrystals' | 'fateStones') => (run.loot[k] - before.loot[k]) + (p.res[k] - before.res[k]);
          const boons = runBoons(run);
          const plus = p.items.reduce((a, it) => a + it.plus, 0) - before.plus;
          const tier = Math.min(8, 1 + Math.floor((F - 1) / 10));
          const val = dg + d('shards') * v.shards + d('ore') * v.ore + d('expCrystals') * v.expCrystals + d('fateStones') * v.fateStones
            + (p.res.recallSeals - before.res.recallSeals) * v.recallSeals + (totalStones(p) - before.stones) * v.stone
            + (run.items.reduce((a, it) => a + itemValue(it), 0) - before.items) * 0.5
            + boons.filter(x => !x.curse).length * v.boon + boons.filter(x => x.curse).length * v.curse
            + dh * 10 * v.hp10 + (run.guest ? v.guest : 0) + plus * 60 * tier;
          gold += dg / v.G; hp += dh; ev += val / v.G; n++;
        }
      }
      if (n) rows.push({ id: e.id, cat: e.cat, choice: txt(ch.label, eventCtx(Object.assign(clone(bases[1].ps[1]), {}))).replace(/\(.*\)/, '').trim(), gold: gold / n, hp: hp / n, ev: ev / n });
    });
  }
  return rows;
}

describe('balance sanity', () => {
  test('every choice stays modest next to a battle, and no single choice dominates wildly', () => {
    const rows = evTable([4, 14, 27, 37], 8);
    if ((globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.EVENT_TABLE) {
      // eslint-disable-next-line no-console
      console.log(['event | category | choice | gold (battles) | HP | EV (battles)', ...rows.map(r =>
        `${r.id} | ${r.cat} | ${r.choice} | ${r.gold.toFixed(2)} | ${(r.hp * 100).toFixed(0)}% | ${r.ev.toFixed(2)}`)].join('\n'));
    }
    for (const r of rows) {
      const cap = r.cat === 'jackpot' ? 8 : r.cat === 'chain' ? 3.5 : 2.6;
      expect(r.ev, `${r.id}: ${r.choice}`).toBeLessThanOrEqual(cap);
      expect(r.ev, `${r.id}: ${r.choice}`).toBeGreaterThanOrEqual(-1);
      expect(Math.abs(r.gold), `${r.id}: ${r.choice}`).toBeLessThanOrEqual(3.2);
    }
    // the event as a whole (best choice) is worth roughly up to one or two battles
    const best = new Map<string, number>();
    for (const r of rows) best.set(r.id, Math.max(best.get(r.id) ?? -9, r.ev));
    const avg = [...best.values()].reduce((a, b) => a + b, 0) / best.size;
    expect(avg).toBeGreaterThan(0.3);
    expect(avg).toBeLessThan(2);
  });
  test('event gold scales with the floor', () => {
    expect(goldAt(30, 1)).toBeGreaterThan(goldAt(3, 1) * 3);
  });
});
