import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ENEMIES } from '../src/core/data';
import { rollKnight } from '../src/core/knight';
import { createQuestBattle, MISSIONS, MODS, maxTeam, questSimulate, type MissionType } from '../src/core/questBattle';
import { Rng, seedState } from '../src/core/rng';
import { EVENTS } from '../src/game/events';
import { migrateProfile, newProfile, nextId, toRec, type Profile } from '../src/game/profile';
import {
  acceptWrit, abandonWrit, boardSlot, CHESTS, CITY_ACCEPTS, cityBoard, claimChest, claimTask, claimWrit, claimableCount,
  DROP_CHANCE, DROP_DAYS, DROP_FLOOR, DROP_RANK_ODDS, dropRank, droppedWrit, empireFromBoss, empireFromEvent, EMPIRE_HOURS,
  finishQuest, genCtx, questBlock, genSpec, HELD_CAP, liveWrits, MERC_RANKS, mercRank, newQuestSave, publicWrit, questDay, questParty,
  questSave, questWeek, RANK_FLOOR, RANKS, rarityStoneOfRank, refreshQuests, REWARD_TABLE, rewardLines, rollReward, setQuestClock, settleFighter, settleOwner,
  startQuest, taskViews, towerDrop, writFor, writOf, type Writ,
} from '../src/game/quests';
import { bump } from '../src/game/profile';

/** Thai local time → ms */
const TH = (iso: string) => Date.parse(iso + '+07:00');
const NOW = TH('2026-12-10T10:00:00');
const TYPES = Object.keys(MISSIONS) as MissionType[];

function save(seed = 'q-test', floor = 20, level = 20): Profile {
  const p = newProfile(seed);
  p.stats.highestFloor = floor;
  const rng = new Rng(seedState(seed + 'extra'));
  for (const c of ['K031', 'K062']) {
    const k = toRec(p, rollKnight(rng, c, nextId(p, 'k'), 1, level));
    p.roster.push(k);
    p.formation[p.formation.indexOf(null)] = k.uuid;
  }
  for (const k of p.roster) k.level = level;
  return p;
}
/** make a held writ trivially easy (or deadly) to fight */
function tune(w: Writ, m: number) { w.spec.hp = m; w.spec.atk = m; w.spec.mods = []; w.spec.cond = {}; }
function team(p: Profile, w: Writ) {
  const q = questSave(p);
  const free = [0, 1, 2, 3, 4].filter(s => s !== w.spec.ward?.slot);
  q.team = [null, null, null, null, null];
  p.roster.slice(0, maxTeam(w.spec)).forEach((k, i) => { q.team[free[i]] = k.uuid; });
}

beforeEach(() => setQuestClock(() => NOW));
afterEach(() => setQuestClock(undefined));

describe('time slots (Thai time)', () => {
  it('board changes at 06:00 and 18:00, the quest day at 06:00, the week on Monday', () => {
    expect(boardSlot(TH('2026-12-10T05:59:00'))).not.toBe(boardSlot(TH('2026-12-10T06:00:00')));
    expect(boardSlot(TH('2026-12-10T06:00:00'))).toBe(boardSlot(TH('2026-12-10T17:59:00')));
    expect(boardSlot(TH('2026-12-10T17:59:00'))).not.toBe(boardSlot(TH('2026-12-10T18:00:00')));
    expect(boardSlot(TH('2026-12-10T23:00:00'))).toBe(boardSlot(TH('2026-12-11T05:00:00')));
    expect(questDay(TH('2026-12-11T05:59:00'))).toBe(questDay(TH('2026-12-10T06:00:00')));
    expect(questDay(TH('2026-12-11T06:00:00'))).not.toBe(questDay(TH('2026-12-10T06:00:00')));
    // 2026-12-14 is a Monday
    expect(questWeek(TH('2026-12-13T20:00:00'))).toBe(questWeek(TH('2026-12-08T09:00:00')));
    expect(questWeek(TH('2026-12-14T06:00:00'))).not.toBe(questWeek(TH('2026-12-13T20:00:00')));
  });
});

describe('generation', () => {
  it('the city board is a pure function of account and slot: 5 writs, unique types, ranks around the player', () => {
    const p = save();
    const ctx = genCtx(p);
    const a = cityBoard(ctx, '2026-12-10D', 0, 1), b = cityBoard(ctx, '2026-12-10D', 0, 1);
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    expect(JSON.stringify(cityBoard(ctx, '2026-12-10N', 0, 1))).not.toBe(JSON.stringify(a));
    expect(JSON.stringify(cityBoard({ ...ctx, seed: 'other' }, '2026-12-10D', 0, 1))).not.toBe(JSON.stringify(a));
    expect(a.length).toBe(5);
    expect(new Set(a.map(w => w.type)).size).toBe(5);
    expect(a.every(w => w.tier === 'city' && w.owner === p.seed)).toBe(true);
    // floor 20: top city rank is A (opens at 15)
    expect(a.map(w => w.rank)).toEqual(['A', 'A', 'B', 'B', 'C']);
    expect(cityBoard({ ...ctx, floor: 1 }, 'x', 0, 1).every(w => w.rank === 'D')).toBe(true);
    expect(cityBoard({ ...ctx, floor: 60 }, 'x', 0, 1).some(w => w.rank === 'S')).toBe(true);
    expect(RANK_FLOOR.length).toBe(6);
  });

  it('every type at every rank builds a valid, fightable spec', () => {
    const ctx = { seed: 'gen', floor: 30, families: [] };
    for (const type of TYPES) for (let rank = 0; rank < 6; rank++) for (let i = 0; i < 6; i++) {
      const r = new Rng(seedState(`g${type}${rank}${i}`));
      const { spec, title } = genSpec(r, ctx, type, rank, rank >= 3);
      expect(title.length).toBeGreaterThan(0);
      expect(spec.type).toBe(type);
      expect(spec.hp).toBeGreaterThan(0);
      expect(spec.waves.length).toBeGreaterThan(0);
      for (const w of spec.waves) for (const id of w) if (id) expect(ENEMIES[id], id).toBeDefined();
      for (const m of spec.mods) expect(MODS[m].minRank).toBeLessThanOrEqual(rank);
      expect(new Set(spec.mods).size).toBe(spec.mods.length);
      if (type === 'escort' || type === 'cart') expect(spec.ward?.fights).toBe(type === 'escort');
      if (type === 'ritual') expect(spec.ritual).toBeDefined();
      if (type === 'hold' || type === 'cart') expect(spec.holdSec).toBeGreaterThan(0);
      if (type === 'twin') expect(spec.twin).toBe(true);
      if (type === 'duel') expect(maxTeam(spec)).toBe(1);
      if (type === 'restrict') expect(Object.keys(spec.cond).length).toBeGreaterThan(0);
    }
  });

  it('higher ranks carry more modifiers on average', () => {
    const avg = (rank: number) => {
      let n = 0;
      for (let i = 0; i < 60; i++) n += genSpec(new Rng(seedState('m' + i)), { seed: 'm', floor: 30, families: [] }, 'hunt', rank, false).spec.mods.length;
      return n / 60;
    };
    expect(avg(5)).toBeGreaterThan(avg(0));
  });
});

describe('save and expiry', () => {
  it('old saves without a quest section load and get one; malformed parts are repaired', () => {
    const p = save();
    const old = JSON.parse(JSON.stringify(p)) as Profile;
    delete old.quests;
    delete old.stats.tally;
    migrateProfile(old);
    refreshQuests(old, NOW);
    expect(questSave(old).board?.writs.length).toBe(5);
    expect(questSave(old).held).toEqual([]);
    const bad = save();
    bad.quests = { v: 1, held: 'x', merc: null, team: [1], n: 'z' } as unknown as Profile['quests'];
    const q = questSave(bad);
    expect(q.held).toEqual([]);
    expect(q.merc.points).toBe(0);
    expect(q.team.length).toBe(5);
    expect(q.n).toBe(0);
    expect(newQuestSave().v).toBe(1);
  });

  it('accepting: 3 a day, a held copy that expires, reset at 06:00', () => {
    const p = save();
    refreshQuests(p, NOW);
    const ids = questSave(p).board!.writs.map(w => w.id);
    for (let i = 0; i < CITY_ACCEPTS; i++) expect(acceptWrit(p, ids[i], NOW).ok).toBe(true);
    expect(acceptWrit(p, ids[0], NOW).ok).toBe(false);
    const r = acceptWrit(p, ids[3], NOW);
    expect(r.ok).toBe(false);
    expect(r.msg).toContain('วันละ 3');
    const held = questSave(p).held;
    expect(held.length).toBe(3);
    // the held copy lives to the end of the next slot (taken 10:00 → expires 06:00 next day)
    expect(held[0].expiresAt).toBe(TH('2026-12-11T06:00:00'));
    // next quest day: a fresh board and fresh accepts
    const tomorrow = TH('2026-12-11T07:00:00');
    refreshQuests(p, tomorrow);
    expect(held[0].status).toBe('expired');
    const nb = questSave(p).board!.writs;
    expect(nb[0].id).not.toBe(ids[0]);
    expect(acceptWrit(p, nb[0].id, tomorrow).ok).toBe(true);
    // finished writs are cleaned up a day after they expire
    refreshQuests(p, TH('2026-12-12T07:00:00'));
    expect(questSave(p).held.some(w => w.id === ids[0])).toBe(false);
  });

  it('abandoning counts as a failure', () => {
    const p = save();
    refreshQuests(p, NOW);
    const id = questSave(p).board!.writs[0].id;
    acceptWrit(p, id, NOW);
    expect(abandonWrit(p, id).ok).toBe(true);
    expect(writOf(p, id)!.status).toBe('failed');
    expect(questSave(p).merc.fail).toBe(1);
  });
});

describe('rewards', () => {
  it('stay inside the table: no family stones or boss cores in the city, gold capped by rank', () => {
    for (const tier of ['city', 'empire'] as const) for (const rank of RANKS) {
      const t = REWARD_TABLE[tier][rank];
      if (!t) continue;
      for (let i = 0; i < 40; i++) {
        const rw = rollReward(new Rng(seedState(`rw${tier}${rank}${i}`)), tier, rank, 30, `t${i}`);
        expect(rw.gold).toBeLessThanOrEqual(Math.ceil((25 + 8 * 30) * t.gold / 5) * 5 + 5);
        expect(rw.items.length).toBe(t.items.length);
        expect(rw.fateStones).toBeLessThanOrEqual(Math.ceil(t.fate));
        expect(rw.bossCore).toBeLessThanOrEqual(Math.ceil(t.core));
        if (tier === 'city') { expect(rw.stones).toEqual([]); expect(rw.bossCore).toBe(0); expect(rw.rarityStones).toBeUndefined(); }
        for (const it of rw.items) expect(it.quality).toBeLessThanOrEqual(5);
      }
    }
  });

  it('the reward is the owner\'s alone: hidden from others, claimable only by the owner', () => {
    const p = save();
    const w = empireFromEvent(p, 'run', 20, NOW)!;
    const pub = publicWrit(w);
    expect('reward' in pub).toBe(false);
    expect(JSON.stringify(pub)).not.toContain(w.reward.items[0].id);
    expect(writFor(w, p.seed)).toBe(w);
    expect('reward' in writFor(w, 'someone-else')).toBe(false);
    w.status = 'done';
    w.owner = 'someone-else';
    const gold = p.res.gold;
    expect(claimWrit(p, w.id).ok).toBe(false);
    expect(p.res.gold).toBe(gold);
    w.owner = p.seed;
    const items = p.items.length;
    expect(claimWrit(p, w.id).ok).toBe(true);
    expect(p.res.gold).toBe(gold + w.reward.gold);
    expect(p.items.length).toBe(items + w.reward.items.length);
    expect(claimWrit(p, w.id).ok).toBe(false);
  });
});

describe('fighting a writ', () => {
  it('owner and fighter are separate: the fighter\'s knights fight and earn, the owner keeps the reward', () => {
    const owner = save('owner'), fighter = save('fighter', 40, 40);
    const w = empireFromEvent(owner, 'r', 20, NOW)!;
    tune(w, 0.05);
    team(fighter, w);
    const og = owner.res.gold, fg = fighter.res.gold;
    expect(startQuest(owner, fighter, w.id, NOW).ok).toBe(true);
    const fq = questSave(fighter);
    expect(fq.battle?.fighter).toBe(fighter.seed);
    expect(questSave(owner).battle).toBeUndefined();
    // the fighter's level-40 knights are on the field, not the owner's level-20 ones
    const onField = fq.battle!.state.units.filter(u => u.side === 'p' && u.knightUuid);
    expect(onField.length).toBe(fq.battle!.a.length);
    const ownerSide = createQuestBattle(w.spec, questParty(owner, w.spec, fq.team), 'cmp').units.filter(u => u.side === 'p' && u.knightUuid);
    const hp = (us: { maxHp: number }[]) => us.reduce((a, u) => a + u.maxHp, 0);
    expect(hp(onField)).toBeGreaterThan(hp(ownerSide) * 1.3);
    questSimulate(fq.battle!.state);
    expect(fq.battle!.state.quest.done?.won).toBe(true);
    const f = settleFighter(fighter, w, true);
    settleOwner(owner, w, true, fq);
    expect(f.points).toBe(w.points);
    expect(fq.merc.points).toBe(w.points);
    expect(questSave(owner).merc.points).toBe(0);
    expect(w.status).toBe('done');
    expect(owner.res.gold).toBe(og);
    expect(fighter.res.gold).toBe(fg);
    // the fighter cannot open the owner's writ
    expect(claimWrit(fighter, w.id).ok).toBe(false);
    expect(claimWrit(owner, w.id).ok).toBe(true);
  });

  it('a lost quest injures the fallen, never kills; attempts run out into a failure', () => {
    const p = save('loser', 20, 3);
    refreshQuests(p, NOW);
    const id = questSave(p).board!.writs[0].id;
    acceptWrit(p, id, NOW);
    const w = writOf(p, id)!;
    tune(w, 80);
    const n = p.roster.length;
    let rep;
    for (let i = 0; i < w.attemptsLeft + 1 && w.status === 'accepted'; i++) {
      for (const k of p.roster) k.life = 'healthy';
      team(p, w);
      expect(startQuest(p, p, id, NOW).ok).toBe(true);
      questSimulate(questSave(p).battle!.state);
      rep = finishQuest(p)!;
      expect(rep.won).toBe(false);
      expect(rep.rows.every(r => !r.standing ? r.injured : true)).toBe(true);
      expect(p.roster.length).toBe(n);
      expect(p.roster.some(k => k.life === 'fallen')).toBe(false);
      expect(p.roster.some(k => k.life === 'injured')).toBe(true);
    }
    expect(w.status).toBe('failed');
    expect(questSave(p).merc.fail).toBe(1);
    expect(rep!.claimable).toBe(false);
    expect('reward' in rep!.writ).toBe(false);
  });

  it('a won quest pays EXP and points to the fighter, the writ waits to be opened, the battle is deterministic', () => {
    const run = () => {
      const p = save('winner', 20, 30);
      refreshQuests(p, NOW);
      const id = questSave(p).board!.writs[1].id;
      acceptWrit(p, id, NOW);
      const w = writOf(p, id)!;
      tune(w, 0.05);
      team(p, w);
      startQuest(p, p, id, NOW);
      const ev = questSimulate(questSave(p).battle!.state);
      return { p, w, ev, rep: finishQuest(p)! };
    };
    const a = run(), b = run();
    expect(JSON.stringify(a.ev)).toBe(JSON.stringify(b.ev));
    expect(a.rep.won).toBe(true);
    expect(a.rep.claimable).toBe(true);
    expect(a.rep.rows.some(r => r.exp > 0)).toBe(true);
    expect(questSave(a.p).merc.ok).toBe(1);
    expect(a.p.stats.tally?.quest).toBe(1);
    expect(claimableCount(a.p, NOW)).toBeGreaterThanOrEqual(1);
  });

  it('a writ nobody in the roster may take says so (instead of "no team yet")', () => {
    const p = save('nofit');
    const w = empireFromEvent(p, 'r', 20, NOW)!;
    w.spec.cond = { families: ['__none__'] };
    expect(questBlock(p, p, w.id, [null, null, null, null, null], NOW)).toBe('ไม่มีอัศวินที่พร้อมรบและเข้าเงื่อนไขของภารกิจนี้');
    w.spec.cond = {};
    expect(questBlock(p, p, w.id, [null, null, null, null, null], NOW)).toBe('ยังไม่ได้จัดทีม');
  });

  it('fixed level applies to the quest party only', () => {
    const p = save('fixed', 20, 30);
    const w = empireFromEvent(p, 'r', 20, NOW)!;
    w.spec.cond = { fixedLevel: 5 };
    const party = questParty(p, w.spec, p.formation);
    expect(party.every(m => m.knight.level === 5)).toBe(true);
    expect(p.roster.every(k => k.level === 30)).toBe(true);
  });
});

describe('empire sources and tower drops', () => {
  it('the first clear of each big boss always gives an empire writ, repeats about 3%', () => {
    const p = save('emp', 40);
    const first = empireFromBoss(p, 'B_BRIAR_WARDEN', 'run1', 10, NOW)!;
    expect(first.tier).toBe('empire');
    expect(['A', 'S', 'SS']).toContain(first.rank);
    expect(first.expiresAt - NOW).toBe(EMPIRE_HOURS[first.rank]! * 36e5);
    let got = 0;
    for (let i = 0; i < 3000; i++) if (empireFromBoss(p, 'B_BRIAR_WARDEN', 'rep' + i, 10, NOW)) got++;
    expect(got / 3000).toBeGreaterThan(0.015);
    expect(got / 3000).toBeLessThan(0.05);
    expect(empireFromBoss(p, 'B_GRAYFANG', 'run1', 20, NOW)).toBeDefined();
  });

  it('the imperial courier event is in the tower and hands over an empire writ', () => {
    const ev = EVENTS.find(e => e.id === 'imperial_courier')!;
    expect(ev).toBeDefined();
    expect(ev.choices.length).toBe(2);
    const p = save();
    const w = empireFromEvent(p, 'runX', 12, NOW)!;
    expect(w.tier).toBe('empire');
    expect(writOf(p, w.id)).toBe(w);
    expect(empireFromEvent(p, 'runX', 12, NOW)).toBeUndefined();
  });

  it('drop ranks follow the weighted table, independent of progress', () => {
    const n = 20000, count: Record<string, number> = {};
    for (let i = 0; i < n; i++) { const r = dropRank((i + 0.5) / n); count[r] = (count[r] ?? 0) + 1; }
    const tot = Object.values(DROP_RANK_ODDS).reduce((a, b) => a + b, 0);
    for (const r of RANKS) expect(Math.abs(count[r] / n - DROP_RANK_ODDS[r] / tot)).toBeLessThan(0.002);
    // the same drop for a fresh player and a veteran: same rank, same absolute fight
    const fresh = save('same', 1), vet = save('same', 60);
    const a = droppedWrit(fresh, 'run', 7, 'boss', NOW), b = droppedWrit(vet, 'run', 7, 'boss', NOW);
    expect(a.rank).toBe(b.rank);
    expect(a.spec.tier).toBe(b.spec.tier);
    expect(a.spec.tier).toBe(DROP_FLOOR[a.rank]);
    expect(a.expiresAt - NOW).toBe(DROP_DAYS * 864e5);
  });

  it('drops are deterministic per run and floor, roughly at the node chance, and stop at the cap', () => {
    const p = save('drops');
    let got = 0;
    for (let f = 1; f <= 400; f++) if (towerDrop(p, 'runD', f, 'boss', NOW)) got++;
    expect(got).toBeLessThanOrEqual(HELD_CAP);
    expect(liveWrits(questSave(p)).length).toBe(got);
    const q = save('drops2');
    let hits = 0;
    for (let f = 1; f <= 2000; f++) {
      const w = towerDrop(q, 'runE', f, 'boss', NOW);
      if (w) { hits++; w.status = 'claimed'; }
    }
    expect(hits / 2000).toBeGreaterThan(DROP_CHANCE.boss * 0.7);
    expect(hits / 2000).toBeLessThan(DROP_CHANCE.boss * 1.3);
    const x = save('drops3'), y = save('drops3');
    const wx = [...Array(200)].map((_, f) => towerDrop(x, 'same', f, 'elite', NOW)?.id).filter(Boolean);
    const wy = [...Array(200)].map((_, f) => towerDrop(y, 'same', f, 'elite', NOW)?.id).filter(Boolean);
    expect(wx).toEqual(wy);
  });
});

describe('personal tasks and mercenary ranks', () => {
  it('daily tasks follow the tally, pay once, and feed the weekly chest', () => {
    const p = save();
    refreshQuests(p, NOW);
    const v = taskViews(p);
    expect(v.daily.length).toBe(4);
    expect(v.weekly.length).toBe(3);
    const t = v.daily[0];
    expect(claimTask(p, t.def.id).ok).toBe(false);
    bump(p, t.def.key, t.def.n);
    const gold = p.res.gold;
    expect(claimTask(p, t.def.id).ok).toBe(true);
    expect(claimTask(p, t.def.id).ok).toBe(false);
    expect(p.res.gold + p.res.ore + p.res.expCrystals).toBeGreaterThan(gold);
    expect(questSave(p).weekly!.pts).toBe(1);
    expect(claimChest(p, 0).ok).toBe(false);
    questSave(p).weekly!.pts = CHESTS[2].pts;
    const items = p.items.length;
    for (let i = 0; i < CHESTS.length; i++) expect(claimChest(p, i).ok).toBe(true);
    expect(claimChest(p, 0).ok).toBe(false);
    expect(p.items.length).toBe(items + 1);
    // the next day resets the dailies against the new tally
    refreshQuests(p, TH('2026-12-11T07:00:00'));
    expect(taskViews(p).daily.every(d => d.have === 0)).toBe(true);
  });

  it('8 mercenary ranks with Thai names climb by points', () => {
    expect(MERC_RANKS.length).toBe(8);
    for (const r of MERC_RANKS) expect(r.name).toMatch(/[฀-๿]/);
    expect(mercRank(0).rank.n).toBe(0);
    expect(mercRank(14).rank.n).toBe(0);
    expect(mercRank(15).rank.n).toBe(1);
    expect(mercRank(1100).rank.n).toBe(7);
    expect(mercRank(1100).next).toBeUndefined();
    for (let i = 1; i < MERC_RANKS.length; i++) expect(MERC_RANKS[i].pts).toBeGreaterThan(MERC_RANKS[i - 1].pts);
  });

  it('reward lines name the rarity stone the writ rank pays (S: Legendary, SS: Mythic)', () => {
    const rw = { gold: 0, ore: 0, expCrystals: 0, crystals: 0, fateStones: 0, bossCore: 0, items: [], stones: [], rarityStones: 1 };
    expect(rarityStoneOfRank('S')).toBe(4);
    expect(rarityStoneOfRank('SS')).toBe(5);
    expect(rewardLines(rw, 'S')).toEqual(['หินระดับตำนาน ×1']);
    expect(rewardLines(rw, 'SS')).toEqual(['หินระดับเทพนิยาย ×1']);
  });
});
