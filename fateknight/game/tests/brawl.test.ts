/**
 * ศึกตะลุมบอน (core/field/brawl.ts, core/brawl.ts, game/brawl.ts): the grand melee.
 * Deterministic, every size ends inside the time cap, factions only ever hurt other factions (heals, buffs, guards,
 * summons stay inside their own), the placing and its tiebreaks, the reward table, the offline flow (ticket, daily
 * limit, settle, injuries, never a death, log, replay), and a small mirror-fairness sample by rim slot.
 */
import { describe, expect, it } from 'vitest';
import { botSnap, partyOfSnap } from '../src/core/arena';
import { DT, type PartyMember, type Side } from '../src/core/battle';
import { brawlInjured, brawlReward, brawlTable, createGrandMelee, GRAND_MELEE } from '../src/core/brawl';
import { BRAWL, brawlPlaces, brawlSlots, createBrawl } from '../src/core/field/brawl';
import { brawlOrder, FIELD, fieldSimulate, fieldTick, type FieldEvent, type FieldState } from '../src/core/field/field';
import { rollKnight } from '../src/core/knight';
import { type Sheet } from '../src/game/arena';
import { brawlFinish, brawlHome, brawlLog, brawlReplay, brawlStart } from '../src/game/brawl';
import { commitRng, newProfile, nextId, rng, toRec, type KnightRec, type Profile } from '../src/game/profile';

const T0 = Date.UTC(2026, 11, 10, 5);
const DAY = 864e5;

function digest(s: FieldState): string {
  const str = JSON.stringify(s);
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return `${s.result}/${Math.round(s.time / DT)}/${(h >>> 0).toString(16)}`;
}
const teamsOf = (n: number, tag: string): PartyMember[][] =>
  Array.from({ length: n }, (_, i) => partyOfSnap(botSnap(`${tag}-${i}`, 900 + ((i * 131) % 700)), `t${i}:`));

function run(s: FieldState): FieldEvent[] {
  const ev: FieldEvent[] = [];
  let n = 0;
  while (s.phase !== 'done' && n < (BRAWL.limit + 2) / DT) { for (const e of fieldTick(s)) ev.push(e); n++; }
  return ev;
}

function add(p: Profile, classId: string, level = 14, rarity = 2): KnightRec {
  const r = rng(p);
  const k = toRec(p, rollKnight(r, classId, nextId(p, 'k'), rarity, level));
  commitRng(p, r);
  p.roster.push(k);
  p.rosterCap = Math.max(p.rosterCap, p.roster.length);
  return k;
}
function player(seed = 'brawl', level = 14): { p: Profile; sheet: Sheet } {
  const p = newProfile(seed);
  p.stats.highestFloor = 12;
  p.roster = [];
  p.formation = [null, null, null, null, null];
  const ks = ['K003', 'K001', 'K031', 'K021', 'K062'].map(c => add(p, c, level));
  p.res.arenaTicket = 20; p.res.arenaCoin = 400; p.res.gold = 50_000;
  return { p, sheet: ks.map(k => k.uuid) };
}

describe('grand melee: the fight', () => {
  it('is deterministic: same teams and seed, same fight; another seed, another fight', () => {
    const t = teamsOf(6, 'det');
    const a = createBrawl(t, 'det-1'); run(a);
    const b = createBrawl(t, 'det-1'); run(b);
    const c = createBrawl(t, 'det-2'); run(c);
    expect(digest(b)).toBe(digest(a));
    expect(digest(c)).not.toBe(digest(a));
    expect(brawlSlots(8, 'x')).toEqual(brawlSlots(8, 'x'));
    expect([...brawlSlots(8, 'x')].sort()).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
  }, 60_000);

  it.each([4, 6, 8])('%i teams: ends inside the time cap, every team placed once, units stay on the field', n => {
    for (let g = 0; g < 2; g++) {
      const s = createBrawl(teamsOf(n, `end${n}-${g}`), `end-${n}-${g}`);
      run(s);
      expect(s.phase).toBe('done');
      expect(s.time).toBeLessThanOrEqual(BRAWL.limit + DT * 2);
      expect(s.field.ended).toMatch(/^(wipe|time)$/);
      const pl = brawlPlaces(s);
      expect([...pl].sort((x, y) => x - y)).toEqual(Array.from({ length: n }, (_, i) => i));
      expect(brawlOrder(s)).toHaveLength(n);
      expect(s.result).toBe(brawlOrder(s)[0] === 'p' ? 'win' : 'loss');
      for (const u of s.units) {
        expect(u.x).toBeGreaterThanOrEqual(0); expect(u.x).toBeLessThanOrEqual(FIELD.L);
        expect(u.y).toBeGreaterThanOrEqual(0); expect(u.y).toBeLessThanOrEqual(FIELD.L);
      }
      expect(s.units.filter(u => u.minion && u.alive)).toHaveLength(0); // summons dismissed at the end
    }
  }, 120_000);

  it('a time-out ranks the teams still standing by HP share, ahead of every team already out', () => {
    const s = createBrawl(teamsOf(6, 'cap'), 'cap', { limit: 8 });
    run(s);
    expect(s.field.ended).toBe('time');
    const table = brawlTable({ teams: Array.from({ length: 6 }, (_, i) => ({ name: `T${i}`, kind: 'bot' as const, power: 1 })) }, s);
    const standing = table.filter(r => r.hp > 0);
    expect(standing.length).toBeGreaterThan(1);
    for (let i = 1; i < standing.length; i++) expect(standing[i - 1].hp).toBeGreaterThanOrEqual(standing[i].hp);
    expect(table.map(r => r.place)).toEqual([1, 2, 3, 4, 5, 6]);
  }, 60_000);

  it('factions only hurt other factions: damage crosses sides, heals/buffs/guards/summons stay inside one', () => {
    let casts = 0, heals = 0, guards = 0;
    for (let g = 0; g < 3; g++) {
      const s = createBrawl(teamsOf(8, `fr${g}`), `fr-${g}`);
      const sideOf = new Map<string, Side>();
      const note = () => { for (const u of s.units) sideOf.set(u.id, u.side); };
      note();
      let n = 0;
      while (s.phase !== 'done' && n < (BRAWL.limit + 2) / DT) {
        const ev = fieldTick(s); n++; note();
        for (const e of ev) {
          if (e.t === 'damage' && !e.reflect && e.source && e.source !== e.unit && sideOf.has(e.source)) expect(sideOf.get(e.source)).not.toBe(sideOf.get(e.unit));
          if ((e.t === 'guard' || e.t === 'intercept')) { guards++; expect(sideOf.get(e.by)).toBe(sideOf.get(e.unit)); }
          if (e.t === 'summon') expect(sideOf.get(e.unit)).toBe(sideOf.get(e.owner));
          if (e.t === 'cast' && e.targets.length) {
            // a skill aims at its own faction or at others, never a mix (a heal never lands on a foe)
            const own = e.targets.map(x => sideOf.get(x) === sideOf.get(e.unit));
            expect(own.every(Boolean) || !own.some(Boolean)).toBe(true);
            casts++;
          }
          if (e.t === 'heal') heals++;
        }
      }
    }
    expect(casts).toBeGreaterThan(50);
    expect(heals + guards).toBeGreaterThan(0);
  }, 120_000);

  it('the colosseum mirrors fairly: in mirror brawls no rim slot wins far above its share (small sample)', () => {
    const N = 4, G = 48, wins = new Array(N).fill(0);
    for (let g = 0; g < G; g++) {
      const snap = botSnap(`fs${g}`, 1000 + (g * 37) % 600);
      const s = createBrawl(Array.from({ length: N }, (_, i) => partyOfSnap(snap, `t${i}:`)), `fs-${g}`);
      run(s);
      wins[s.field.brawl!.slots[brawlPlaces(s)[0]]]++;
    }
    for (const w of wins) expect(w / G).toBeLessThan(0.5); // a fair share is 0.25; the full report is scripts/brawlBalance.ts
  }, 240_000);
});

describe('grand melee: rewards and the offline flow', () => {
  it('the reward table pays by placing: first the most, last a small consolation, gold only in the upper half', () => {
    for (const n of GRAND_MELEE.sizes) {
      const rows = Array.from({ length: n }, (_, i) => brawlReward(i + 1, n, 40));
      for (let i = 1; i < n; i++) expect(rows[i - 1].arenaCoin).toBeGreaterThan(rows[i].arenaCoin);
      expect(rows[n - 1].arenaCoin).toBe(GRAND_MELEE.reward.last);
      expect(rows[0].arenaCoin).toBe(GRAND_MELEE.reward.top + GRAND_MELEE.reward.perTeam * n);
      expect(rows[n - 1].gold).toBe(0);
      expect(rows[0].gold).toBeGreaterThan(rows[1].gold);
    }
    expect(brawlReward(1, 6, 40)).toEqual({ arenaCoin: 44, gold: 520 });
    expect(brawlReward(3, 6, 40)).toEqual({ arenaCoin: 25, gold: 175 });
    expect(brawlReward(4, 6, 40)).toEqual({ arenaCoin: 17, gold: 0 });
    expect(brawlReward(6, 6, 40)).toEqual({ arenaCoin: 8, gold: 0 });
    expect(brawlReward(1, 8, 1)).toEqual({ arenaCoin: 48, gold: 160 });
  });

  it('runs a brawl offline: ticket, teams spread round the player\'s power, settle, injuries never deaths, log, replay', () => {
    const { p, sheet } = player();
    const home = brawlHome(p, T0);
    expect(home.view!.unlocked).toBe(true);
    const r = brawlStart(p, sheet, 6, T0);
    expect(r.ok).toBe(true);
    const m = r.match!;
    expect(m.teams).toHaveLength(6);
    expect(m.teams[0].kind).toBe('you');
    expect(p.res.arenaTicket).toBe(19);
    const mine = m.teams[0].power;
    for (const t of m.teams.slice(1)) {
      expect(t.kind).toBe('bot');
      expect(t.power).toBeGreaterThan(mine * 0.6);
      expect(t.power).toBeLessThan(mine * 1.45);
    }
    // a second start while one is pending is refused
    expect(brawlStart(p, sheet, 6, T0).ok).toBe(false);
    // the fight as the client would show it is the fight the finish settles
    const s = createGrandMelee(m);
    fieldSimulate(s, GRAND_MELEE.fight.limit + 5);
    const coin0 = p.res.arenaCoin, gold0 = p.res.gold;
    const f = brawlFinish(p, m.id, T0 + 3 * 6e4);
    expect(f.ok).toBe(true);
    const res = f.result!;
    expect(res.place).toBe(brawlOrder(s).indexOf('p') + 1);
    expect(p.res.arenaCoin - coin0).toBe(res.reward.arenaCoin);
    expect(p.res.gold - gold0).toBe(res.reward.gold);
    expect(res.reward).toEqual(brawlReward(res.place, 6, p.stats.highestFloor));
    const down = s.units.filter(u => u.side === 'p' && !u.minion && !u.alive).map(u => u.knightUuid!.replace(/^a:/, ''));
    expect(res.injured.map(x => x.uuid).sort()).toEqual([...down].sort());
    expect(p.roster).toHaveLength(5);
    for (const k of p.roster) expect(k.life).toBe(down.includes(k.uuid) ? 'injured' : 'healthy');
    // finishing again is refused; the log and the replay hold it
    expect(brawlFinish(p, m.id, T0 + 4 * 6e4).ok).toBe(false);
    const log = brawlLog(p, T0 + 5 * 6e4).rows!;
    expect(log[0]).toMatchObject({ id: m.id, n: 6, place: res.place, coin: res.reward.arenaCoin, injured: down.length });
    const rp = brawlReplay(p, m.id, T0 + 5 * 6e4);
    expect(rp.ok).toBe(true);
    const again = createGrandMelee(rp.match!);
    fieldSimulate(again, GRAND_MELEE.fight.limit + 5);
    expect(digest(again)).toBe(digest(s));
  }, 120_000);

  it(`allows ${GRAND_MELEE.perDay} brawls a day, a new day resets it; only 4 / 6 / 8 teams; a run or a pending brawl blocks`, () => {
    const { p, sheet } = player('brawl-limit');
    expect(brawlStart(p, sheet, 5, T0).ok).toBe(false);
    for (let i = 0; i < GRAND_MELEE.perDay; i++) {
      const r = brawlStart(p, sheet, 4, T0 + i * 1000);
      expect(r.ok).toBe(true);
      const f = brawlFinish(p, r.match!.id, T0 + i * 1000 + 500);
      expect(f.ok).toBe(true);
      for (const k of p.roster) k.life = 'healthy';
    }
    const no = brawlStart(p, sheet, 4, T0 + 10_000);
    expect(no.ok).toBe(false);
    expect(no.msg).toContain(String(GRAND_MELEE.perDay));
    expect(brawlHome(p, T0 + 10_000).view!.fightsToday).toBe(GRAND_MELEE.perDay);
    const pend = brawlStart(p, sheet, 4, T0 + DAY).match!;
    // an abandoned brawl (never reported) settles as last place with no reward once it is stale; the knights the real fight
    // hurts are hurt (the fight is run from its snapshots and seed, as brawlFinish runs it)
    const real = createGrandMelee(pend);
    fieldSimulate(real, GRAND_MELEE.fight.limit + 5);
    const hurt = brawlInjured(real);
    expect(hurt.length).toBeGreaterThan(0);
    const coin = p.res.arenaCoin;
    const log = brawlLog(p, T0 + 2 * DAY).rows!;
    expect(log[0]).toMatchObject({ abandoned: true, place: 4, coin: 0, injured: hurt.length });
    expect(p.res.arenaCoin).toBe(coin);
    expect(p.roster.filter(k => k.life === 'injured').map(k => k.uuid).sort()).toEqual([...hurt].sort());
    // once: healed, the next look at the log does not hurt them again
    for (const k of p.roster) k.life = 'healthy';
    brawlLog(p, T0 + 2 * DAY + 1000);
    expect(p.roster.every(k => k.life === 'healthy')).toBe(true);
  }, 120_000);

  it('an injured knight cannot enter; no tickets, no entry', () => {
    const { p, sheet } = player('brawl-inj');
    p.roster.find(k => k.uuid === sheet[1])!.life = 'injured';
    expect(brawlStart(p, sheet, 4, T0).ok).toBe(false);
    p.roster.find(k => k.uuid === sheet[1])!.life = 'healthy';
    p.res.arenaTicket = 0;
    expect(brawlStart(p, sheet, 4, T0).ok).toBe(false);
  });
});
