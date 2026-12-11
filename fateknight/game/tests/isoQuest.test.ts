/**
 * The iso escort quest (type 'guard', core/field/escort.ts): a cart with its own HP on the iso field, raiders that go
 * for it and hunters that go for the knights, a rolling convoy or a stand round the cart. Death / injury follow the
 * quest rules exactly (game/quests.ts settleFighter: a fall is an injury, never a death; noDeaths fails at the first).
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { emptyBonus, type PartyMember } from '../src/core/battle';
import { CLASSES } from '../src/core/data';
import { cartOf, ESCORT, escortPlan, convoyPath, pathLength, type EscortState } from '../src/core/field/escort';
import { rollKnight } from '../src/core/knight';
import { SUMMON_POOL } from '../src/core/meta';
import { createQuestBattle, formOf, FORM_TH, isFieldQuest, maxTeam, questSimulate, questTick, type QuestSpec } from '../src/core/questBattle';
import { Rng, seedState } from '../src/core/rng';
import { applySynergies } from '../src/core/synergy';
import { questStateCheck } from '../src/game/powerGate';
import { newProfile, nextId, toRec, type Profile } from '../src/game/profile';
import {
  claimWrit, cityBoard, ESCORT_BONUS, escortGrade, FIELD_WRIT, finishQuest, genCtx, genSpec, giftEscort, makeWrit,
  questSave, REWARD_TABLE, setQuestClock, startQuest, writOf, type Writ,
} from '../src/game/quests';

const TH = (iso: string) => Date.parse(iso + '+07:00');
const NOW = TH('2026-12-10T10:00:00');
beforeEach(() => setQuestClock(() => NOW));
afterEach(() => setQuestClock(undefined));

function party(tag: string, level: number, rarity = 2, n = 5): PartyMember[] {
  const r = new Rng(seedState('iq-' + tag));
  // a natural mix with a tank and a healer, like a real sheet
  const ids = ['K003', 'K031', ...Array.from({ length: n - 2 }, () => r.pick(SUMMON_POOL))].slice(0, n);
  const front = [0, 1], back = [2, 3, 4];
  const out = ids.map((c, i) => ({ knight: rollKnight(r, c, `${tag}${i}`, rarity, level), slot: (CLASSES[c].range === 'melee' ? front.shift() ?? back.shift() : back.shift() ?? front.shift())!, bonus: emptyBonus() }));
  for (const m of out) applySynergies(m.bonus, ids);
  return out;
}
/** an escort spec of one mode at a rank (floor 20) */
function guardSpec(mode: 'convoy' | 'hold', rank = 2, floor = 20): QuestSpec {
  for (let i = 0; i < 80; i++) {
    const { spec } = genSpec(new Rng(seedState(`iq-spec-${mode}-${rank}-${i}`)), { seed: 'iq', floor, families: [] }, 'guard', rank, false);
    if (spec.field!.mode === mode) return spec;
  }
  throw new Error('no spec');
}
const easy = (sp: QuestSpec) => ({ ...sp, hp: 0.05, atk: 0.05, mods: [], cond: {} });
const deadly = (sp: QuestSpec) => ({ ...sp, hp: 30, atk: 30, mods: [], cond: {} });

describe('iso escort: the fight', () => {
  it('is a field quest marked แบบลาน; lane types stay แบบแถว', () => {
    const sp = guardSpec('convoy');
    expect(formOf(sp)).toBe('field');
    expect(FORM_TH[formOf(sp)]).toBe('แบบลาน');
    const { spec: lane } = genSpec(new Rng(seedState('iq-lane')), { seed: 'iq', floor: 20, families: [] }, 'hunt', 2, false);
    expect(FORM_TH[formOf(lane)]).toBe('แบบแถว');
    const s = createQuestBattle(sp, party('a', 20), 'iq-a');
    expect(isFieldQuest(s)).toBe(true);
    expect(cartOf(s as EscortState)!.knightUuid).toBeUndefined();
  });

  it('is deterministic: the same seed replays byte for byte, another seed does not', () => {
    for (const mode of ['convoy', 'hold'] as const) {
      const sp = guardSpec(mode, 3);
      const run = (seed: string) => { const s = createQuestBattle(sp, party('det', 22), seed); const ev = questSimulate(s); return JSON.stringify(s) + JSON.stringify(ev); };
      const a = run('iq-det'), b = run('iq-det');
      expect(a).toBe(b);
      expect(run('iq-det2')).not.toBe(a);
    }
  });

  it('a convoy that gets through reaches the exit: the road is walked to its end and the foes left run', () => {
    const s = createQuestBattle(easy(guardSpec('convoy')), party('conv', 30, 3), 'iq-conv') as EscortState & ReturnType<typeof createQuestBattle>;
    const ev = questSimulate(s);
    expect(s.result).toBe('win');
    expect(s.quest.done!.why).toBe('ขบวนถึงประตูปลายทาง');
    expect(s.escort.arrived).toBe(true);
    expect(s.escort.along).toBeCloseTo(s.escort.len!, 5);
    const c = cartOf(s)!;
    const end = convoyPath().at(-1)!;
    expect(Math.hypot(c.x - end[0], c.y - end[1])).toBeLessThan(1);
    expect(s.units.some(u => u.alive && u.side === 'e')).toBe(false);
    // ambushes came in as the cart rolled
    expect((ev as { t: string }[]).filter(e => e.t === 'wave').length).toBe(s.field.waves.length);
    expect(s.quest.done!.left).toBeGreaterThan(0);
  });

  it('a hold is won when every wave is down', () => {
    const s = createQuestBattle(easy(guardSpec('hold')), party('hold', 30, 3), 'iq-hold') as EscortState & ReturnType<typeof createQuestBattle>;
    questSimulate(s);
    expect(s.result).toBe('win');
    expect(s.quest.done!.why).toBe(`ยืนหยัดครบ ${s.field.waves.length} ระลอก`);
    const c = cartOf(s)!;
    expect([c.x, c.y]).toEqual([c.homeX, c.homeY]);
  });

  it('the cart destroyed is the quest lost, whatever the knights are doing', () => {
    const s = createQuestBattle(guardSpec('hold'), party('lost', 40, 4), 'iq-lost') as EscortState & ReturnType<typeof createQuestBattle>;
    for (let i = 0; i < 60 * 12; i++) questTick(s);
    expect(s.phase).not.toBe('done');
    const c = cartOf(s)!;
    c.hp = 0; c.alive = false;
    questTick(s);
    expect(s.result).toBe('loss');
    expect(s.quest.done!.why).toBe(`${s.quest.spec.field!.name}ถูกทำลาย`);
    expect(s.quest.done!.left).toBe(0);
    expect(s.units.some(u => u.side === 'p' && u.knightUuid && u.alive)).toBe(true);
  });

  it('a cart worn down by the raiders loses the quest on its own (a frail cart, a sturdy team)', () => {
    const sp = guardSpec('hold', 2);
    const frail = { ...sp, mods: [], cond: {}, field: { ...sp.field!, hp: 0.05 } };
    const s = createQuestBattle(frail, party('frail', 20), 'iq-frail');
    questSimulate(s);
    expect(s.result).toBe('loss');
    expect(s.quest.done!.why).toContain('ถูกทำลาย');
  });

  it('every knight down is the quest lost too', () => {
    const sp = deadly(guardSpec('convoy', 3));
    const s = createQuestBattle({ ...sp, field: { ...sp.field!, hp: 1e4 } }, party('wipe', 5, 1), 'iq-wipe');
    questSimulate(s);
    expect(s.result).toBe('loss');
    expect(s.quest.done!.why).toBe('ทีมล้มทั้งหมด');
  });

  it('raiders go for the cart, hunters for the knights', () => {
    let raidOn = 0, raidAll = 0, huntOn = 0, huntAll = 0;
    for (const mode of ['convoy', 'hold'] as const) for (const k of [0, 1]) {
      const s = createQuestBattle(guardSpec(mode, 2), party(`prio${k}`, 20), `iq-prio-${mode}-${k}`) as EscortState & ReturnType<typeof createQuestBattle>;
      for (let i = 0; i < 60 * 60 && s.phase !== 'done'; i++) {
        questTick(s);
        if (i % 15) continue;
        for (const u of s.units) {
          if (!u.alive || u.side !== 'e' || !u.target || u.raid === undefined) continue;
          const on = u.target === s.escort.cargo ? 1 : 0;
          if (u.raid > 1) { raidOn += on; raidAll++; } else { huntOn += on; huntAll++; }
        }
      }
    }
    expect(raidAll).toBeGreaterThan(50);
    expect(huntAll).toBeGreaterThan(50);
    expect(raidOn / raidAll).toBeGreaterThan(0.5);
    expect(huntOn / huntAll).toBeLessThan(0.25);
  });

  it('the knights keep to the cart: the back line close, nobody strays far, the cart never moves off its road', () => {
    const s = createQuestBattle(guardSpec('convoy', 2), party('anchor', 22), 'iq-anchor') as EscortState & ReturnType<typeof createQuestBattle>;
    const path = s.escort.path!;
    let back = 0, nBack = 0, far = 0, n = 0;
    for (let i = 0; i < 60 * 80 && s.phase !== 'done'; i++) {
      questTick(s);
      const c = cartOf(s)!;
      if (i % 10) continue;
      // the cart sits on its road
      const near = Math.min(...path.slice(0, -1).map((p, j) => { const q = path[j + 1]; const L = Math.hypot(q[0] - p[0], q[1] - p[1]); const t = Math.max(0, Math.min(1, ((c.x - p[0]) * (q[0] - p[0]) + (c.y - p[1]) * (q[1] - p[1])) / L / L)); return Math.hypot(c.x - p[0] - t * (q[0] - p[0]), c.y - p[1] - t * (q[1] - p[1])); }));
      expect(near).toBeLessThan(0.5);
      for (const u of s.units) {
        if (!u.alive || u.side !== 'p' || !u.knightUuid) continue;
        const d = Math.hypot(u.x - c.x, u.y - c.y);
        if (u.role === 'ranged' || u.role === 'healer') { back += d; nBack++; }
        if (d > 300) far++;
        n++;
      }
    }
    expect(back / nBack).toBeLessThan(130);
    expect(far / n).toBeLessThan(0.05);
  });

  it('the quest modifiers reach the field foes and the knights', () => {
    const sp = guardSpec('hold', 3);
    const base = { ...sp, mods: [], cond: {} };
    const a = createQuestBattle(base, party('mods', 20), 'iq-mods') as EscortState;
    const b = createQuestBattle({ ...base, mods: ['ironhide', 'haste', 'nodoor'] as QuestSpec['mods'] }, party('mods', 20), 'iq-mods') as EscortState;
    expect(b.field.foe!.hp).toBeGreaterThan(a.field.foe!.hp);
    expect(b.field.foe!.speed).toBeGreaterThan(0);
    expect(b.units.filter(u => u.knightUuid).every(u => u.ddCharges === 0)).toBe(true);
    expect(a.units.filter(u => u.knightUuid).some(u => (u.ddCharges ?? 0) > 0)).toBe(true);
  });

  it('plans: four waves that grow, raiders by the job, convoy groups on alternating sides, S / SS end on the mini-boss', () => {
    const pool = { melee: ['E_GRAY_WOLF', 'E_TUSK_BOAR'], ranged: ['E_WILD_HUNTER'] };
    const plan = escortPlan(new Rng(seedState('iq-plan')), pool, 1, 'convoy', 0.5);
    expect(plan.length).toBe(4);
    const sizes = plan.map(w => w.groups.reduce((a, g) => a + g.ids.length, 0));
    expect(sizes[3]).toBeGreaterThan(sizes[0]);
    expect(plan.flatMap(w => w.groups).every(g => g.side === 'far' || g.side === 'near')).toBe(true);
    expect(new Set(plan.flatMap(w => w.groups.map(g => g.raid))).size).toBeGreaterThan(1);
    const hold = escortPlan(new Rng(seedState('iq-plan')), pool, 1, 'hold', 0.5);
    expect(hold.flatMap(w => w.groups).every(g => g.side === undefined)).toBe(true);
    const s = genSpec(new Rng(seedState('iq-boss')), { seed: 'iq', floor: 30, families: [] }, 'guard', 4, true).spec;
    expect(s.field!.plan.at(-1)!.boss).toBe(true);
    expect(pathLength(convoyPath())).toBeGreaterThan(400);
  });
});

// ------------------------------------------------------------------ the writ: rewards, grade, injuries
function save(seed: string, floor = 20, level = 20): Profile {
  const p = newProfile(seed);
  p.stats.highestFloor = floor;
  const rng = new Rng(seedState(seed + 'extra'));
  for (const c of ['K031', 'K062', 'K003']) {
    const k = toRec(p, rollKnight(rng, c, nextId(p, 'k'), 1, level));
    p.roster.push(k);
    const i = p.formation.indexOf(null);
    if (i >= 0) p.formation[i] = k.uuid;
  }
  for (const k of p.roster) k.level = level;
  return p;
}
function sheet(p: Profile, w: Writ) {
  const q = questSave(p);
  q.team = [null, null, null, null, null];
  p.roster.slice(0, maxTeam(w.spec)).forEach((k, i) => { q.team[i] = k.uuid; });
}
function heldEscort(p: Profile, mode: 'convoy' | 'hold'): Writ {
  const ws = giftEscort(p, NOW);
  return writOf(p, ws.find(w => w.spec.field!.mode === mode)!.id)!;
}

describe('iso escort: the writ', () => {
  it('giftEscort hands one convoy and one hold at the top city rank, already in the file', () => {
    const p = save('gift');
    const ws = giftEscort(p, NOW);
    expect(ws.map(w => w.spec.field!.mode).sort()).toEqual(['convoy', 'hold']);
    expect(ws.every(w => w.type === 'guard' && w.tier === 'city' && w.status === 'accepted')).toBe(true);
  });

  it('pays the same table as a lane quest of its tier and rank, plus a modest grade bonus on claim', () => {
    const p = save('pay', 20, 34);
    const w = heldEscort(p, 'convoy');
    // same tier / rank / floor / id: the same reward table as a lane writ
    const ctx = genCtx(p);
    const lane = makeWrit(ctx, new Rng(seedState('iq-pay-lane')), w.tier, w.rank, w.id, w.issuedAt, w.expiresAt, 'x', 'hunt');
    const t = REWARD_TABLE[w.tier][w.rank]!;
    expect(w.reward.ore).toBe(t.ore);
    expect(lane.reward.ore).toBe(t.ore);
    expect(Math.abs(w.reward.gold - lane.reward.gold)).toBeLessThanOrEqual(lane.reward.gold * 0.25);
    Object.assign(w.spec, easy(w.spec));
    sheet(p, w);
    expect(startQuest(p, p, w.id, NOW).ok).toBe(true);
    questSimulate(questSave(p).battle!.state);
    const left = (questSave(p).battle!.state as EscortState & ReturnType<typeof createQuestBattle>).quest.done!.left!;
    const rep = finishQuest(p)!;
    expect(rep.won).toBe(true);
    expect(rep.cart!.left).toBe(left);
    const grade = escortGrade(left)!;
    expect(grade).toBe('clean');
    expect(rep.cart!.grade).toBe(grade);
    const bonus = writOf(p, w.id)!.reward.bonus!;
    expect(bonus.grade).toBe('clean');
    expect(bonus.ore).toBe(ESCORT_BONUS.clean.ore);
    expect(bonus.gold).toBeGreaterThan(0);
    expect(bonus.gold).toBeLessThanOrEqual(w.reward.gold * 0.25);
    const g0 = p.res.gold, o0 = p.res.ore;
    expect(claimWrit(p, w.id).ok).toBe(true);
    expect(p.res.gold - g0).toBe(w.reward.gold + bonus.gold);
    expect(p.res.ore - o0).toBe(w.reward.ore + bonus.ore);
  });

  it('grades: clean from 80% of the cart left, fair from 50%, nothing under', () => {
    expect(escortGrade(1)).toBe('clean');
    expect(escortGrade(ESCORT.clean)).toBe('clean');
    expect(escortGrade(0.79)).toBe('fair');
    expect(escortGrade(ESCORT.fair)).toBe('fair');
    expect(escortGrade(0.49)).toBeUndefined();
    expect(ESCORT_BONUS.clean.gold).toBeLessThanOrEqual(0.25);
  });

  it('a lost escort injures the fallen and never kills; no bonus; attempts run out as for a lane quest', () => {
    const p = save('lose', 20, 4);
    const w = heldEscort(p, 'hold');
    Object.assign(w.spec, deadly(w.spec));
    const n = p.roster.length;
    let rep;
    for (let i = 0; i < 4 && w.status === 'accepted'; i++) {
      for (const k of p.roster) k.life = 'healthy';
      sheet(p, w);
      expect(startQuest(p, p, w.id, NOW).ok).toBe(true);
      questSimulate(questSave(p).battle!.state);
      rep = finishQuest(p)!;
      expect(rep.won).toBe(false);
      expect(rep.cart!.grade).toBeUndefined();
      expect(rep.rows.every(r => (!r.standing ? r.injured : true))).toBe(true);
      expect(p.roster.length).toBe(n);
      expect(p.roster.some(k => k.life === 'fallen')).toBe(false);
      expect(p.roster.some(k => k.life === 'injured')).toBe(true);
    }
    expect(w.status).toBe('failed');
    expect(w.reward.bonus).toBeUndefined();
    expect(questSave(p).merc.fail).toBe(1);
  });

  it('noDeaths fails an escort at the first fall', () => {
    const sp = guardSpec('convoy', 3);
    const s = createQuestBattle({ ...sp, mods: ['nodoor'], cond: { noDeaths: true }, hp: 4, atk: 4 }, party('nd', 14), 'iq-nd');
    questSimulate(s);
    expect(s.result).toBe('loss');
    expect(s.quest.done!.why).toBe('มีอัศวินล้ม (เงื่อนไข: ห้ามมีผู้ล้ม)');
    expect(s.units.filter(u => u.knightUuid && !u.alive).length).toBe(1);
  });

  it('the power bar is honest: the same writ reads safer for a stronger team, and the bands track the outcome', () => {
    const sp = guardSpec('convoy', 2);
    const bands = ['red', 'orange', 'yellow', 'green'];
    const read = (lvl: number) => questStateCheck(createQuestBattle(sp, party('bar', lvl), 'iq-bar'));
    const lo = read(8), mid = read(20), hi = read(60);
    expect(lo.ratio).toBeLessThan(mid.ratio);
    expect(mid.ratio).toBeLessThan(hi.ratio);
    expect(bands.indexOf(lo.band)).toBeLessThan(bands.indexOf(hi.band));
    expect(hi.band).toBe('green');
    expect(lo.band).toBe('red');
    const win = (lvl: number) => { const s = createQuestBattle(sp, party('bar', lvl), 'iq-bar'); questSimulate(s); return s.result; };
    expect(win(60)).toBe('win');
    expect(win(8)).toBe('loss');
  });

  it('enters the pool without touching the other writs: the board, empire and drops keep their own streams', () => {
    const p = save('pool', 25);
    const ctx = genCtx(p);
    const slots = Array.from({ length: 12 }, (_, i) => `2026-12-${10 + (i >> 1)}-${i % 2 ? 'pm' : 'am'}`);
    const keep = FIELD_WRIT.board;
    try {
      FIELD_WRIT.board = 0;
      const plain = slots.map(sl => cityBoard(ctx, sl, NOW, NOW + 1));
      FIELD_WRIT.board = keep;
      const withField = slots.map(sl => cityBoard(ctx, sl, NOW, NOW + 1));
      let swapped = 0;
      plain.forEach((b, i) => b.forEach((w, j) => {
        const v = withField[i][j];
        if (JSON.stringify(v) === JSON.stringify(w)) return;
        swapped++;
        expect(v.type).toBe('guard');
        expect([v.id, v.rank, v.tier, v.issuedAt, v.expiresAt, v.source]).toEqual([w.id, w.rank, w.tier, w.issuedAt, w.expiresAt, w.source]);
      }));
      expect(withField.every(b => b.filter(w => w.type === 'guard').length <= 1)).toBe(true);
      expect(swapped).toBeGreaterThan(2);
      expect(swapped).toBeLessThan(12);
    } finally { FIELD_WRIT.board = keep; }
  });
});
// the older fights (trial, duel, lane quests, a lane fight) are pinned byte for byte in tests/isoQuestPins.test.ts
