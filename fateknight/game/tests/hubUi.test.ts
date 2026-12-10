/**
 * The pure parts behind the hub screens: the guide's checklist (game/guideSteps.ts), the offline tower board
 * sample (game/towerBoard.ts) and the quest power check (game/powerGate.ts questCheck).
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { STEPS } from '../src/game/guideSteps';
import { offlineBoard } from '../src/game/towerBoard';
import { questCheck } from '../src/game/powerGate';
import { giftQuests, questSave, setQuestClock, autoQuestTeam } from '../src/game/quests';
import { equip, newProfile } from '../src/game/profile';

const NOW = Date.UTC(2026, 11, 10, 8);
beforeAll(() => setQuestClock(() => NOW));
afterAll(() => setQuestClock(undefined));

describe('guide checklist', () => {
  it('a new save has every step open; each ticks from the profile itself', () => {
    const p = newProfile('guide-1');
    const done = () => STEPS.filter(s => s.done(p)).map(s => s.id);
    expect(done()).toEqual([]);
    expect(STEPS.length).toBeGreaterThanOrEqual(5);
    expect(STEPS.length).toBeLessThanOrEqual(7);
    p.stats.summons = 1;
    p.formation = p.formation.map((u, i) => u ?? p.roster[i % p.roster.length].uuid);
    expect(equip(p, p.roster[0].uuid, p.items[0].id).ok).toBe(true);
    p.roster[0].level = 3;
    p.stats.highestFloor = 5;
    expect(done()).toEqual(['summon', 'formation', 'gear', 'train', 'climb', 'camp']);
    p.stats.highestFloor = 10;
    expect(done()).toHaveLength(STEPS.length);
  });
  it('every step points at a control the screens mark with data-guide', () => {
    const marked = new Set(['summon-1', 'formation', 'tab-barracks', 'climb', 'power-gate', 'sweep']);
    for (const s of STEPS) expect(marked.has(s.go.target), s.id).toBe(true);
  });
});

describe('offline tower board sample', () => {
  it('is deterministic, sorted by floor then time, and puts the player in it', () => {
    const p = newProfile('board-1');
    p.stats.highestFloor = 23;
    const a = offlineBoard(p, NOW), b = offlineBoard(p, NOW);
    expect(a).toEqual(b);
    expect(a.top).toHaveLength(50);
    for (let i = 1; i < a.top.length; i++) {
      const x = a.top[i - 1], y = a.top[i];
      expect(x.floor > y.floor || (x.floor === y.floor && x.at <= y.at)).toBe(true);
      expect(y.rank).toBe(x.rank + 1);
    }
    expect(a.me).toMatchObject({ you: true, floor: 23 });
    expect(a.me!.rank).toBeGreaterThan(1);
    expect(a.top.slice(0, 3).every(r => r.knight?.classId)).toBe(true);
  });
  it('a player who never climbed has no rank', () => {
    expect(offlineBoard(newProfile('board-2'), NOW).me).toBeNull();
  });
});

describe('quest power check', () => {
  it('reads the battle the sheet would start, without starting it', () => {
    const p = newProfile('quest-pw');
    p.stats.highestFloor = 12;
    const w = giftQuests(p, NOW)!;
    expect(w).toBeTruthy();
    autoQuestTeam(p, w);
    const before = JSON.stringify(p);
    const c = questCheck(p, w.id, questSave(p).team)!;
    expect(c.kind).toBe('quest');
    expect(c.team).toBeGreaterThan(0);
    expect(c.line).toMatch(/ภารกิจ|บาดเจ็บ/);
    expect(JSON.stringify(p)).toBe(before);
    expect(questCheck(p, 'nope', questSave(p).team)).toBeUndefined();
  });
});
