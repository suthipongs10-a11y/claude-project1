/**
 * ใบภารกิจปริศนา (game/quests.ts MYSTERY): the rank table, the reward multiplier (never on the summon currency), the
 * share of tower drops (its own stream: the drop roll and the ordinary drops stay as they were), what the client may see
 * (writView) and the reveal when the first fight starts.
 */
import { describe, expect, it } from 'vitest';
import { rollKnight } from '../src/core/knight';
import { maxTeam } from '../src/core/questBattle';
import { Rng, seedState } from '../src/core/rng';
import { newProfile, nextId, toRec, type Profile } from '../src/game/profile';
import {
  DROP_CHANCE, DROP_FLOOR, droppedWrit, isMysteryDrop, liveWrits, MYSTERY, mysteryHidden, mysteryRank, mysteryReward, mysteryWrit, publicWrit,
  questSave, RANKS, REWARD_TABLE, startQuest, towerDrop, writPlace, writTitle, writView, type Writ,
} from '../src/game/quests';
import { STRETCHES } from '../src/game/stretches';

const NOW = Date.parse('2026-12-10T10:00:00+07:00');
function save(seed = 'm-test', floor = 20, level = 20): Profile {
  const p = newProfile(seed);
  p.stats.highestFloor = floor;
  const rng = new Rng(seedState(seed + 'extra'));
  for (const c of ['K031', 'K062', 'K001']) {
    const k = toRec(p, rollKnight(rng, c, nextId(p, 'k'), 1, level));
    p.roster.push(k);
    p.formation[p.formation.indexOf(null)] = k.uuid;
  }
  return p;
}

describe('mystery writs: the true contents', () => {
  it('rank table C 35 / B 25 / A 20 / S 13 / SS 7 over many seeds, never D, independent of the holder', () => {
    expect(MYSTERY.rankOdds).toEqual({ C: 35, B: 25, A: 20, S: 13, SS: 7 });
    const n = 4000, count: Record<string, number> = {};
    const fresh = save('mm-fresh', 1, 1), vet = save('mm-vet', 60, 60);
    for (let i = 0; i < n; i++) {
      const w = mysteryWrit(i % 2 ? fresh : vet, `run${i}`, 1 + (i % 50), 'boss', NOW);
      count[w.rank] = (count[w.rank] ?? 0) + 1;
    }
    expect(count.D ?? 0).toBe(0);
    for (const [r, pct] of Object.entries(MYSTERY.rankOdds)) expect(Math.abs((count[r] ?? 0) / n - pct! / 100), r).toBeLessThan(0.025);
    // the same drop for a fresh player and a veteran with the same account key: the same writ
    const a = mysteryWrit(save('same', 1, 1), 'r', 3, 'elite', NOW), b = mysteryWrit(save('same', 60, 60), 'r', 3, 'elite', NOW);
    expect(a.rank).toBe(b.rank);
    expect(a.spec.tier).toBe(b.spec.tier);
    expect(a.spec.tier).toBe(DROP_FLOOR[a.rank]);
    // the exact frequencies of the rank function itself
    const c2: Record<string, number> = {};
    for (let i = 0; i < 10000; i++) { const r = mysteryRank((i + 0.5) / 10000); c2[r] = (c2[r] ?? 0) + 1; }
    expect(c2).toEqual({ C: 3500, B: 2500, A: 2000, S: 1300, SS: 700 });
  });

  it('two attempts, no conditions, one mission list for every rank, a zone drawn apart from the rank', () => {
    const p = save();
    const zones = new Map<string, Set<string>>();
    for (let i = 0; i < 600; i++) {
      const w = mysteryWrit(p, `z${i}`, 4, 'battle', NOW);
      expect(w.attemptsLeft).toBe(MYSTERY.attempts);
      expect(w.spec.cond).toEqual({});
      expect(MYSTERY.types).toContain(w.type);
      expect(w.mystery).toEqual({});
      expect(mysteryHidden(w)).toBe(true);
      expect(writPlace(w)).toBeTruthy();
      if (!zones.has(w.rank)) zones.set(w.rank, new Set());
      zones.get(w.rank)!.add(w.spec.zone);
    }
    // even the C writs (fought at floor 12) are found in every zone: the place tells nothing about the rank
    const all = STRETCHES.filter(z => ['woods', 'wilds', 'hollows', 'crypt'].includes(z.id)).length;
    expect(zones.get('C')!.size).toBe(all);
    expect(zones.get('SS')!.size).toBe(all);
  });

  it('reward = the true rank\'s reward × 1.25 on Gold and materials; Soul Crystal, items, stones untouched', () => {
    const base = { gold: 400, ore: 8, crystals: 2, expCrystals: 2, fateStones: 1, bossCore: 2, items: [], stones: ['vanguard'], oreRare: 4, rarityStones: 1 };
    const m = mysteryReward(base);
    expect(m).toMatchObject({ gold: 500, ore: 10, crystals: 2, expCrystals: 3, fateStones: 1, bossCore: 3, stones: ['vanguard'], oreRare: 5, rarityStones: 1 });
    const p = save();
    for (let i = 0; i < 300; i++) {
      const w = mysteryWrit(p, `rw${i}`, 2, 'boss', NOW);
      const t = REWARD_TABLE[w.tier][w.rank]!;
      expect(w.reward.crystals, `${w.rank} crystals`).toBe(t.crystals);
      expect(w.reward.items.length).toBe(t.items.length);
      expect(w.reward.gold).toBeGreaterThan(0);
      expect(w.tier).toBe(RANKS.indexOf(w.rank) >= 3 ? 'empire' : 'city');
    }
    // the reward never carries the summon shards (no writ does)
    expect('shards' in mysteryWrit(p, 'x', 1, 'boss', NOW).reward).toBe(false);
  });
});

describe('mystery writs: tower drops', () => {
  it(`${MYSTERY.share * 100}% of the drops, decided on a stream of its own: the drop roll and the ordinary drops are unchanged`, () => {
    let drops = 0, mystery = 0;
    for (let f = 1; f <= 6000; f++) {
      const p = save('share');
      const w = towerDrop(p, 'runS', f, 'boss', NOW);
      if (!w) continue;
      drops++;
      if (w.mystery) { mystery++; expect(w.id.startsWith('m-')).toBe(true); }
      else expect(w).toEqual({ ...droppedWrit(save('share'), 'runS', f, 'boss', NOW), status: 'accepted' });
      expect(!!w.mystery).toBe(isMysteryDrop('runS', f, 'boss'));
    }
    expect(drops / 6000).toBeGreaterThan(DROP_CHANCE.boss * 0.85);
    expect(drops / 6000).toBeLessThan(DROP_CHANCE.boss * 1.15);
    expect(Math.abs(mystery / drops - MYSTERY.share)).toBeLessThan(0.04);
  });

  it('the file cap applies to mystery writs as to any', () => {
    const p = save('cap');
    let n = 0;
    for (let f = 1; f <= 3000; f++) if (towerDrop(p, 'runC', f, 'boss', NOW)) n++;
    expect(n).toBe(10);
    expect(liveWrits(questSave(p)).length).toBe(10);
  });
});

describe('mystery writs: what may be shown', () => {
  const hiddenWrit = () => { const p = save('show'); const w = mysteryWrit(p, 'runV', 9, 'boss', NOW); questSave(p).held.push({ ...w, status: 'accepted' }); return { p, w: questSave(p).held[0] }; };

  it('before its fight: place, party size, times, attempts — nothing that depends on the rank', () => {
    const { w } = hiddenWrit();
    const v = writView(w);
    expect(v).not.toBe(w);
    expect(v).toMatchObject({ id: w.id, rank: '?', tier: 'empire', title: MYSTERY.title, lore: MYSTERY.lore, points: 0, attemptsLeft: 2, expiresAt: w.expiresAt, issuedAt: w.issuedAt });
    expect(v.spec).toMatchObject({ type: w.type, zone: w.spec.zone, tier: 0, hp: 0, atk: 0, waves: [], mods: [], cond: {} });
    expect(maxTeam(v.spec)).toBe(maxTeam(w.spec));
    expect(v.reward).toMatchObject({ gold: 0, items: [], stones: [] });
    const raw = JSON.stringify(v);
    expect(raw).not.toContain(w.title);
    for (const e of w.spec.waves.flat().filter(Boolean)) expect(raw).not.toContain(`"${e}"`);
    for (const it of w.reward.items) expect(raw).not.toContain(it.id);
    expect(writTitle(w)).toBe(MYSTERY.title);
    // the public copy (a mercenary's) is the same stub without a reward
    const pub = publicWrit(w);
    expect('reward' in pub).toBe(false);
    expect(pub.rank).toBe('?');
    expect(pub.spec.waves).toEqual([]);
  });

  it('the first fight reveals it (rank, foes, title); the reward stays hidden until the win', () => {
    const { p, w } = hiddenWrit();
    for (const k of p.roster) k.level = 60;
    w.spec.hp = 0.05; w.spec.atk = 0.05;
    const r = startQuest(p, p, w.id, NOW, p.formation);
    expect(r.ok, r.msg).toBe(true);
    expect(w.mystery?.seen).toBe(true);
    const v = writView(w);
    expect(v.rank).toBe(w.rank);
    expect(v.spec.waves).toEqual(w.spec.waves);
    expect(v.reward.gold).toBe(0);
    expect(v.mystery?.sealed).toBe(true);
    w.status = 'done';
    expect(writView(w)).toBe(w);
    expect(writTitle(w)).toBe(w.title);
  });

  it('any other writ is shown as it is', () => {
    const p = save('plain');
    const w: Writ = droppedWrit(p, 'runP', 3, 'boss', NOW);
    expect(writView(w)).toBe(w);
    expect(publicWrit(w).rank).toBe(w.rank);
  });
});
