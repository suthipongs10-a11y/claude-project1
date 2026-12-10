import { describe, expect, it } from 'vitest';
import type { BattleEvent, PartyMember, Unit } from '../src/core/battle';
import { rollKnight } from '../src/core/knight';
import {
  createQuestBattle, isHealer, maxTeam, MOD_IDS, MODS, questAdvance, questGoal, questSimulate, teamBlock,
  type ModId, type QuestBattle, type QuestSpec,
} from '../src/core/questBattle';
import { CLASSES } from '../src/core/data';
import { Rng, seedState } from '../src/core/rng';

const SQUIRE = 'E_HOLLOW_SQUIRE';
const PARTY_IDS = ['K003', 'K001', 'K031', 'K021', 'K062'];

function party(level: number, n = 5, skip?: number): PartyMember[] {
  const rng = new Rng(seedState('qparty' + level));
  const out: PartyMember[] = [];
  for (let slot = 0; slot < 5 && out.length < n; slot++) {
    if (slot === skip) continue;
    out.push({ knight: rollKnight(rng, PARTY_IDS[slot], `q${level}_${slot}`, 0, level), slot });
  }
  return out;
}
function spec(over: Partial<QuestSpec> = {}): QuestSpec {
  return { type: 'restrict', zone: 'woods', tier: 5, hp: 1, atk: 1, waves: [[null, SQUIRE, null, SQUIRE, null]], mods: [], cond: {}, ...over };
}
/** foes that cannot hurt anyone and cannot be hurt in time: the clock and the modifiers decide */
const STALL = { hp: 500, atk: 0.0001 };
const EASY = { hp: 0.05, atk: 0.05 };
const DEADLY = { hp: 60, atk: 60 };
const foes = (s: QuestBattle) => s.units.filter(u => u.side === 'e');
const knights = (s: QuestBattle) => s.units.filter(u => u.side === 'p' && u.knightUuid);
const quests = (ev: BattleEvent[]) => ev.filter((e): e is Extract<BattleEvent, { t: 'quest' }> => e.t === 'quest');

function run(sp: QuestSpec, p: PartyMember[] = party(30), seed = 'qb'): { s: QuestBattle; ev: BattleEvent[] } {
  const s = createQuestBattle(sp, p, seed);
  const ev = questSimulate(s);
  return { s, ev };
}

describe('quest battle engine', () => {
  it('is deterministic: same spec, party and seed give the same fight', () => {
    const sp = spec({ type: 'hold', waves: [[null, SQUIRE], [SQUIRE, null, SQUIRE], [SQUIRE]], every: 8, holdSec: 30, mods: ['storm', 'fog', 'frenzy'] });
    const a = run(sp, party(8), 'det');
    const b = run(sp, party(8), 'det');
    expect(JSON.stringify(a.ev)).toBe(JSON.stringify(b.ev));
    expect(a.s.quest.done).toEqual(b.s.quest.done);
    const c = run(sp, party(8), 'det2');
    expect(JSON.stringify(c.ev)).not.toBe(JSON.stringify(a.ev));
  });

  it('always ends, with a quest verdict and a single end event', () => {
    for (const t of ['hunt', 'hold', 'cart', 'ritual'] as const) {
      const { s, ev } = run(spec({ type: t, ...DEADLY }), party(3), 't' + t);
      expect(s.phase).toBe('done');
      expect(s.quest.done).toBeDefined();
      expect(ev.filter(e => e.t === 'end').length).toBe(1);
      expect(ev.at(-1)?.t).toBe('end');
    }
  });
});

describe('mission types', () => {
  it('hunt: every wave must fall, each wave restarts the fight clock; a strong pack wipes the team', () => {
    const sp = spec({ type: 'hunt', ...EASY, waves: [[SQUIRE], [SQUIRE, SQUIRE], [null, SQUIRE, SQUIRE]], ramp: 0.1, target: { enemy: SQUIRE, n: 5 } });
    const { s, ev } = run(sp);
    expect(s.quest.done).toEqual({ won: true, why: 'ล้มครบ 3 ระลอก' });
    expect(s.quest.wave).toBe(2);
    expect(s.quest.kills).toBe(5);
    expect(quests(ev).filter(e => e.kind === 'wave').length).toBe(2);
    expect(s.clock0).toBeGreaterThan(0);
    // later waves get unique ids
    expect(new Set(foes(s).map(u => u.id)).size).toBe(foes(s).length);
    const lost = run({ ...sp, ...DEADLY }, party(3));
    expect(lost.s.quest.done?.won).toBe(false);
    expect(lost.s.quest.done?.why).toBe('ทีมล้มทั้งหมด');
  });

  it('boss: the champion is stronger than the same boss in the tower', () => {
    const base = spec({ type: 'boss', waves: [[null, null, 'B_BRIAR_WARDEN', null, null]] });
    const plain = createQuestBattle(base, party(30), 'b');
    const champ = createQuestBattle({ ...base, champion: { title: 'จอมทมิฬ', hp: 0.15, atk: 0.1 } }, party(30), 'b');
    const bp = foes(plain)[0], bc = foes(champ)[0];
    expect(bc.maxHp).toBeGreaterThan(bp.maxHp * 1.14);
    expect(bc.patk + bc.matk).toBeGreaterThan(bp.patk + bp.matk);
    expect(run({ ...base, ...EASY }).s.quest.done?.won).toBe(true);
    expect(run({ ...base, ...DEADLY }, party(3)).s.quest.done?.won).toBe(false);
  });

  const ward = (fights: boolean, hp: number, lure = 60) => ({ classId: fights ? 'K031' : 'K003', name: 'ผู้ร่วมทาง', level: 10, rarity: 1, slot: 4, fights, hp, lure });

  it('escort: the ward fights in the team; it falling fails the quest even if the knights stand', () => {
    const sp = spec({ type: 'escort', ward: ward(true, 1.6) });
    const s0 = createQuestBattle(sp, party(30, 4, 4), 'e');
    const w = s0.units.find(u => u.id === s0.quest.ward)!;
    expect(w.side).toBe('p');
    expect(w.knightUuid).toBeUndefined();
    expect(w.lure).toBe(60);
    expect(w.dummy).toBeFalsy();
    expect(run({ ...sp, ...EASY }, party(30, 4, 4)).s.quest.done?.won).toBe(true);
    const lost = run({ ...sp, ward: ward(true, 0.02, 400), hp: 60, atk: 3 }, party(30, 4, 4), 'e2');
    expect(lost.s.quest.done).toEqual({ won: false, why: 'ผู้ร่วมทางล้มลง' });
    expect(knights(lost.s).some(u => u.alive)).toBe(true);
  });

  it('cart: the driver does not fight; the team holds the timer to win', () => {
    const sp = spec({ type: 'cart', ward: ward(false, 3, 80), waves: [[SQUIRE], [SQUIRE], [SQUIRE]], every: 6, holdSec: 15, ...STALL });
    const { s, ev } = run(sp, party(30, 4, 4));
    const w = s.units.find(u => u.id === s.quest.ward)!;
    expect(w.dummy).toBe(true);
    expect(s.quest.done).toEqual({ won: true, why: 'ยืนหยัดครบ 15 วิ' });
    expect(quests(ev).filter(e => e.kind === 'wave').length).toBe(2);
    expect(quests(ev).some(e => e.kind === 'flee')).toBe(true);
    // the driver falling (the front line usually body-blocks melee foes; here it is struck down directly)
    const lost = createQuestBattle(sp, party(30, 4, 4), 'cart2');
    questAdvance(lost, 3);
    const drv = lost.units.find(u => u.id === lost.quest.ward)!;
    drv.hp = 0; drv.alive = false;
    questAdvance(lost, 1);
    expect(lost.quest.done).toEqual({ won: false, why: 'ผู้ร่วมทางล้มลง' });
  });

  it('hold: waves arrive on a timer; standing until holdSec wins, a wipe loses', () => {
    const sp = spec({ type: 'hold', waves: [[SQUIRE], [SQUIRE], [SQUIRE], [SQUIRE]], every: 5, holdSec: 18, ...STALL });
    const { s } = run(sp);
    expect(s.quest.done).toEqual({ won: true, why: 'ยืนหยัดครบ 18 วิ' });
    expect(s.quest.wave).toBe(3);
    expect(Math.round(s.time)).toBe(18);
    expect(run({ ...sp, ...DEADLY }, party(3)).s.quest.done?.won).toBe(false);
  });

  it('ritual: felling the ritualist makes the rest flee (win); a finished rite enrages and heals the foes', () => {
    const sp = spec({ type: 'ritual', waves: [['E_MOSS_DRUID', SQUIRE, null, SQUIRE, null]], ritual: { slot: 0, sec: 30 } });
    const s = createQuestBattle(sp, party(30), 'r');
    const rit = s.units.find(u => u.id === s.quest.ritualist)!;
    expect(rit.defId).toBe('E_MOSS_DRUID');
    for (const u of foes(s)) if (u !== rit) { u.maxHp = u.hp = 1e9; }
    rit.maxHp = rit.hp = 1;
    const ev = questSimulate(s);
    expect(s.quest.done).toEqual({ won: true, why: 'ผู้ประกอบพิธีล้ม ศัตรูที่เหลือแตกหนี' });
    expect(quests(ev).filter(e => e.kind === 'flee').length).toBe(2);

    const s2 = createQuestBattle({ ...sp, ritual: { slot: 0, sec: 1 }, ...STALL }, party(30), 'r2');
    const atk0 = foes(s2).map(u => u.buffs?.length ?? 0);
    const ev2 = questAdvance(s2, 2);
    expect(s2.quest.ritualDone).toBe(true);
    expect(quests(ev2).some(e => e.kind === 'ritual')).toBe(true);
    expect(foes(s2).every((u, i) => (u.buffs?.length ?? 0) > atk0[i])).toBe(true);
  });

  it('twin: the wave-0 bosses are soul-linked', () => {
    const s = createQuestBattle(spec({ type: 'twin', twin: true, waves: [['B_LUNAR_FANG', null, null, 'B_UMBRAL_FANG', null]] }), party(30), 't');
    expect(foes(s).filter(u => u.boss).every(u => u.twin)).toBe(true);
    expect(foes(s).length).toBe(2);
  });

  it('duel and restrict: team rules are checked before the fight', () => {
    const duel = spec({ type: 'duel' });
    expect(maxTeam(duel)).toBe(1);
    const k = (classId: string, rarity = 0) => ({ classId, rarity, level: 10 });
    expect(teamBlock(duel, [k('K001'), k('K003')])).toContain('ไม่เกิน 1');
    expect(teamBlock(duel, [k('K001')])).toBeUndefined();
    expect(teamBlock(spec(), [])).toBe('ยังไม่ได้จัดทีม');
    const fam = CLASSES.K001.family;
    const other = Object.values(CLASSES).find(c => c.family !== fam)!;
    expect(teamBlock(spec({ cond: { families: [fam] } }), [k('K001'), k(other.id)])).toContain('เฉพาะอัศวินตระกูล');
    expect(teamBlock(spec({ cond: { families: [fam] } }), [k('K001')])).toBeUndefined();
    expect(teamBlock(spec({ cond: { rarityMax: 1 } }), [k('K001', 2)])).toContain('ระดับสูงกว่า');
    expect(teamBlock(spec({ cond: { maxKnights: 3 } }), [k('K001'), k('K001'), k('K001'), k('K001')])).toContain('ไม่เกิน 3');
    const healer = Object.keys(CLASSES).find(isHealer)!;
    const brute = Object.keys(CLASSES).find(c => !isHealer(c))!;
    expect(teamBlock(spec({ cond: { noHealer: true } }), [k(healer)])).toContain('ห้ามมีผู้รักษา');
    expect(teamBlock(spec({ cond: { noHealer: true } }), [k(brute)])).toBeUndefined();
    // a ward takes a slot
    expect(maxTeam(spec({ type: 'escort', ward: { classId: 'K031', name: 'x', level: 1, rarity: 0, slot: 4, fights: true, hp: 1, lure: 0 } }))).toBe(4);
  });
});

describe('conditions in the fight', () => {
  it('noDeaths: the first knight to fall fails the quest (team still standing)', () => {
    const { s } = run(spec({ cond: { noDeaths: true }, mods: ['nodoor'], hp: 60, atk: 4 }), party(12), 'nd');
    expect(s.quest.done).toEqual({ won: false, why: 'มีอัศวินล้ม (เงื่อนไข: ห้ามมีผู้ล้ม)' });
    expect(knights(s).some(u => u.alive)).toBe(true);
    expect(run(spec({ cond: { noDeaths: true }, ...EASY })).s.quest.done?.won).toBe(true);
  });

  it('timeLimit: running out of time fails, a fast win passes', () => {
    const { s } = run(spec({ cond: { timeLimit: 4 }, ...STALL }));
    expect(s.quest.done).toEqual({ won: false, why: 'เกินเวลา 4 วิ' });
    expect(s.time).toBeLessThan(4.1);
    expect(run(spec({ cond: { timeLimit: 60 }, ...EASY })).s.quest.done?.won).toBe(true);
  });
});

describe('modifiers', () => {
  const base = (mods: ModId[]) => createQuestBattle(spec({ mods, ...STALL }), party(30), 'm');
  const e0 = (s: QuestBattle): Unit => foes(s)[0];

  it('every modifier has a Thai name, a description and a cost', () => {
    for (const id of MOD_IDS) {
      expect(MODS[id].name).toMatch(/[฀-๿]/);
      expect(MODS[id].desc.length).toBeGreaterThan(5);
      expect(MODS[id].cost).toBeGreaterThan(0);
    }
  });

  it('stat modifiers change the foes or the party at the start', () => {
    const plain = base([]);
    const hit = (mods: ModId[]) => e0(createQuestBattle(spec({ mods, hp: 1, atk: 1 }), party(30), 'm'));
    expect(e0(base(['ironhide'])).maxHp).toBeGreaterThan(e0(plain).maxHp * 1.3);
    expect(hit(['keen']).patk + hit(['keen']).matk).toBeGreaterThan(hit([]).patk + hit([]).matk);
    expect(e0(base(['haste'])).speed).toBeGreaterThan(e0(plain).speed);
    expect(e0(base(['regen'])).mod.regen).toBeGreaterThan(0);
    expect(e0(base(['warded'])).barrier).toBeGreaterThan(0);
    expect(e0(plain).barrier).toBe(0);
    expect(knights(base(['nodoor'])).every(u => u.ddCharges === 0)).toBe(true);
    expect(knights(plain).some(u => u.ddCharges > 0)).toBe(true);
    expect(knights(base(['drain']))[0].mod.energy).toBeLessThan(knights(plain)[0].mod.energy);
  });

  it('timed modifiers fire during the fight', () => {
    const s = createQuestBattle(spec({ mods: ['rot', 'frenzy', 'storm', 'miasma', 'fog'], hp: 500, atk: 1 }), party(30), 'm');
    const atk0 = e0(s).patk;
    const ev = questAdvance(s, 13);
    const kinds = new Set(quests(ev).map(e => e.kind));
    expect(kinds).toEqual(new Set(['frenzy', 'bolt', 'miasma', 'fog']));
    expect(knights(s).every(u => !u.alive || u.statuses.some(x => x.id === 'rot'))).toBe(true);
    expect(s.quest.frenzy).toBe(1);
    expect(e0(s).patk).toBeGreaterThan(atk0);
    // the storm only ever strikes knights
    for (const e of quests(ev).filter(x => x.kind === 'bolt')) expect(s.units.find(u => u.id === e.unit)?.side).toBe('p');
    expect(questGoal(s)).toBe('');
  });

  it('rot halves the healing knights receive', () => {
    const heal = (mods: ModId[]) => {
      const s = createQuestBattle(spec({ mods, hp: 500, atk: 1.5 }), party(30), 'rot');
      const ev = questAdvance(s, 30);
      return ev.reduce((a, e) => a + (e.t === 'heal' && s.units.find(u => u.id === e.unit)?.side === 'p' ? e.amount : 0), 0);
    };
    const h0 = heal([]), h1 = heal(['rot']);
    expect(h0).toBeGreaterThan(0);
    expect(h1).toBeLessThan(h0 * 0.8);
  });
});
