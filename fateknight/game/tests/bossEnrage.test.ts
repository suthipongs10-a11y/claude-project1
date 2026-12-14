/**
 * Boss enrage (fateknight/HANDOFF_TH.md 9.8): every big boss (floor 10, 20, 30, ... and the legend bosses of the
 * deeper floors) enrages below ENRAGE_AT of its HP: attack up for the rest of the fight, a faster rhythm, and one
 * big telegraphed move at once that then joins its rotation. Every big boss also drains life with its blows and
 * calls beasts of its zone (or its own brood) at a threshold, harder the deeper it stands. Knight-vs-knight fights
 * never meet any of it.
 */
import { CREATURES } from '../src/core/rosterNames';
import { bigId } from '../src/core/roster';
import { describe, expect, it } from 'vitest';
import { BOSS_WALL, bossWall, createBattle, emptyBonus, lethal, simulate, tick, type BattleEvent, type BattleState, type PartyMember, type Unit } from '../src/core/battle';
import { ENCOUNTERS, ENEMIES, ENRAGE_AT, MINIONS, SKILLS, type StatusId } from '../src/core/data';
import { rollKnight } from '../src/core/knight';
import { Rng, seedState } from '../src/core/rng';
import { createQuestBattle, questTick, type QuestSpec } from '../src/core/questBattle';
import { createSpar } from '../src/core/spar';
import { applySynergies } from '../src/core/synergy';
import { LEGENDS, STRETCHES } from '../src/game/stretches';
import { bossCallSheets, isCoreSheet } from '../src/scenes/sheets';
import manifest from '../public/assets/sprites.json';

const IDS = ['K003', 'K001', 'K031', 'K021', 'K062'];
function party(level: number, seed: string, rarity = 2): PartyMember[] {
  const r = new Rng(seedState(seed));
  const out = IDS.map((c, slot) => ({ knight: rollKnight(r, c, `u${slot}`, rarity, level), slot, bonus: emptyBonus() }));
  for (const m of out) applySynergies(m.bonus, IDS);
  return out;
}
const bossIn = (enc: string) => ENCOUNTERS.find(e => e.id === enc)!.slots.find(id => id && ENEMIES[id].boss)!;
/** [boss id, encounter, floor] of every big boss: the four stretch bosses and the four legends */
const BIG: [string, string, number][] = [
  ...STRETCHES.map((st, i) => [bossIn(st.bigBoss), st.bigBoss, 10 * (i + 1)] as [string, string, number]),
  ...LEGENDS.map((lg, i) => [bossIn(lg.bigBoss), lg.bigBoss, 50 + 10 * i] as [string, string, number]),
];
const fight = (enc: string, floor: number, seed: string, level = floor + 4) =>
  createBattle(party(level, seed), ENCOUNTERS.find(e => e.id === enc)!, floor, seed);
const bossOf = (s: BattleState, id: string) => s.units.find(u => u.defId === id)!;
function run(s: BattleState, sec: number, stop?: (ev: BattleEvent[]) => boolean): BattleEvent[] {
  const all: BattleEvent[] = [];
  for (let i = 0; i < sec * 60 && s.phase !== 'done'; i++) {
    const ev = tick(s);
    all.push(...ev);
    if (stop?.(ev)) break;
  }
  return all;
}
const enragePh = (id: string) => ENEMIES[id].phases!.find(p => p.enrage)!;
/** the boss's knights stay alive long enough to see the move land */
function sturdy(s: BattleState) {
  for (const u of s.units) if (u.side === 'p') { u.maxHp *= 50; u.hp = u.maxHp; }
}
/** what each boss's enrage move leaves on the knights it hits */
const MARK: Record<string, StatusId[]> = {
  B_BRIAR_WARDEN: ['poison'], B_GRAYFANG: ['sunder'], B_BROODMOTHER: ['burn'], B_CONTRACT_FIEND: ['curse'],
  B_MEDUSA: ['chill'], B_BONE_KING: ['weaken'], B_FALLEN_ANGEL: ['stun'], B_BLACK_DRAGON: ['burn'],
};

describe('boss enrage: data', () => {
  it('eight big bosses, each with exactly one enrage phase, its last, at ENRAGE_AT', () => {
    expect(BIG.map(b => b[0])).toEqual(['B_BRIAR_WARDEN', 'B_GRAYFANG', 'B_BROODMOTHER', 'B_CONTRACT_FIEND', 'B_MEDUSA', 'B_BONE_KING', 'B_FALLEN_ANGEL', 'B_BLACK_DRAGON']);
    for (const [id] of BIG) {
      const ph = ENEMIES[id].phases!;
      expect(ph.filter(p => p.enrage).length, id).toBe(1);
      const last = ph[ph.length - 1];
      expect(last.enrage, id).toBeGreaterThan(0);
      expect(last.at, id).toBe(ENRAGE_AT);
      expect(last.hasten, id).toBeLessThan(1);
      // the move comes at once and then returns with the rotation (not first in it: it would come twice in a row)
      expect(last.cycle, id).toContain(last.skill);
      expect(last.cycle![0], id).not.toBe(last.skill);
      expect(SKILLS[last.skill].tele, id).toBeGreaterThanOrEqual(1.6);
      // phases run from high to low HP
      for (let i = 1; i < ph.length; i++) expect(ph[i].at, id).toBeLessThan(ph[i - 1].at);
    }
    // the floor-10 boss meets new players early: a gentler bonus
    expect(enragePh('B_BRIAR_WARDEN').enrage).toBeLessThan(enragePh('B_BLACK_DRAGON').enrage!);
    // the enrage moves differ from boss to boss
    expect(new Set(BIG.map(([id]) => enragePh(id).skill)).size).toBe(8);
  });

  it('no mini-boss or regular foe enrages', () => {
    const big = new Set(['B_FIRE_DRAGON', 'B_ICE_DRAGON', ...BIG.map(b => b[0]), ...CREATURES.filter(c => c.role === 'big').map(c => bigId(c.n))]);
    for (const e of Object.values(ENEMIES)) if (!big.has(e.id)) expect(e.phases?.some(p => p.enrage) ?? false, e.id).toBe(false);
  });
});

describe('boss enrage: engine', () => {
  it('fires once below 30%: banner event, attack up kept to the end, rhythm hastened, the move telegraphed at once', () => {
    for (const [id, enc, floor] of BIG) {
      const s = fight(enc, floor, `en-${id}`);
      sturdy(s);
      const b = bossOf(s, id);
      run(s, 2);
      // spend the earlier phases first, as a real fight would
      for (const ph of ENEMIES[id].phases!.filter(p => !p.enrage)) { b.hp = Math.floor(b.maxHp * (ph.at - 0.01)); run(s, 2, e => e.some(x => x.t === 'phase' && x.unit === b.id)); }
      b.action = undefined;
      const atk0 = b.patk, matk0 = b.matk, every0 = b.pattern!.every;
      const ph = enragePh(id);
      b.hp = Math.floor(b.maxHp * (ENRAGE_AT - 0.01));
      const ev = run(s, 5);
      const on = ev.filter((e): e is Extract<BattleEvent, { t: 'phase' }> => e.t === 'phase' && e.unit === b.id && !!e.enrage);
      expect(on.length, id).toBe(1);
      expect(on[0].enrage, id).toBe(Math.round(ph.enrage! * 100));
      expect(on[0].name, id).toBe(ph.name);
      expect(b.enraged, id).toBe(ph.enrage);
      expect(b.patk, id).toBe(Math.floor(atk0 * (1 + ph.enrage!)));
      expect(b.matk, id).toBe(Math.floor(matk0 * (1 + ph.enrage!)));
      expect(b.pattern!.every, id).toBeCloseTo(every0 * ph.hasten, 9);
      expect(ev.some(e => e.t === 'telegraph' && e.unit === b.id && e.skill === ph.skill), `${id} telegraph`).toBe(true);
      // lower still: nothing more; the bonus stays for the rest of the fight
      b.hp = Math.max(1, Math.floor(b.maxHp * 0.08));
      const later = run(s, 20);
      expect(later.some(e => e.t === 'phase' && e.unit === b.id), id).toBe(false);
      if (b.alive) expect(b.patk, id).toBe(Math.floor(atk0 * (1 + ph.enrage!)));
    }
  });

  it('the enrage move lands on the knights with its status, and comes back with the rotation', () => {
    for (const [id, enc, floor] of BIG) {
      const s = fight(enc, floor, `mv-${id}`);
      sturdy(s);
      const b = bossOf(s, id);
      b.maxHp *= 20; b.hp = b.maxHp; // outlasts the party's damage while the rotation turns
      run(s, 2);
      b.phases = b.phases!.filter(p => p.enrage);
      b.action = undefined;
      b.hp = Math.floor(b.maxHp * (ENRAGE_AT - 0.01));
      const sk = enragePh(id).skill;
      const ev = run(s, 90);
      const strikes = ev.filter((e): e is Extract<BattleEvent, { t: 'strike' }> => e.t === 'strike' && e.unit === b.id && e.skill === sk);
      expect(strikes.length, `${id} lands`).toBeGreaterThanOrEqual(2);
      const hit = new Set(strikes.flatMap(e => e.targets));
      const marks = ev.filter((e): e is Extract<BattleEvent, { t: 'status' }> => e.t === 'status' && e.on && hit.has(e.unit) && MARK[id].includes(e.status));
      expect(marks.length, `${id} ${MARK[id]}`).toBeGreaterThan(0);
      // stomps stun what stands close (or the knight shrugs it off: BOSS_CC immunity)
      if (SKILLS[sk].target === 'enemy_around') {
        expect(ev.some(e => (e.t === 'status' && e.on && e.status === 'stun' && hit.has(e.unit)) || (e.t === 'resist' && hit.has(e.unit))), `${id} stun`).toBe(true);
      }
      // lightning leaps from knight to knight
      if (SKILLS[sk].chain) expect(hit.size, id).toBeGreaterThanOrEqual(3);
    }
  });

  it('the same seed gives the same enraged fight', () => {
    for (const [id, enc, floor] of [BIG[0], BIG[3], BIG[7]]) {
      const go = () => {
        const s = fight(enc, floor, `det-${id}`, floor + 12);
        const ev = simulate(s);
        return { r: s.result, t: s.time, ev: JSON.stringify(ev), enr: s.units.find(u => u.defId === id)!.enraged };
      };
      const a = go(), b = go();
      expect(a, id).toEqual(b);
    }
  });

  it('real fights reach the enrage, and it fires once', () => {
    let seen = 0;
    for (const [id, enc, floor] of BIG) for (const seed of ['a', 'b']) {
      const s = fight(enc, floor, `real-${id}-${seed}`, floor + 12);
      // past floor 40 the big bosses are a wall (battle.ts BOSS_WALL): stand in for the skills and gear a party
      // needs there
      if (floor > 40) for (const u of s.units) if (u.side === 'p') { u.maxHp *= 3; u.hp = u.maxHp; u.patk *= 3; u.matk *= 3; }
      const ev = simulate(s);
      const n = ev.filter(e => e.t === 'phase' && !!e.enrage).length;
      expect(n, id).toBeLessThanOrEqual(1);
      seen += n;
    }
    expect(seen).toBeGreaterThan(8);
  });

  it('a boss felled from above 30% in one blow never enrages and the fight ends cleanly', () => {
    for (const [id, enc, floor] of BIG) {
      const s = fight(enc, floor, `one-${id}`);
      const b = bossOf(s, id);
      run(s, 1);
      b.hp = Math.floor(b.maxHp * 0.6);
      const ev: BattleEvent[] = [];
      b.hp -= b.maxHp * 2;
      lethal(s, b, ev);
      const rest = run(s, 60);
      expect(b.alive, id).toBe(false);
      expect(b.enraged, id).toBeUndefined();
      expect([...ev, ...rest].some(e => e.t === 'phase' && !!e.enrage), id).toBe(false);
    }
  });

  it('a bounty writ of a big boss (champion scaling) enrages on top of its champion attack', () => {
    const id = 'B_GRAYFANG';
    const spec: QuestSpec = { type: 'boss', zone: 'wilds', tier: 20, hp: 1, atk: 1, waves: [[...ENCOUNTERS.find(e => e.id === 'W10_BOSS')!.slots]], mods: [], cond: {},
      champion: { title: 'test', hp: 0.15, atk: 0.1 } };
    const plain = createQuestBattle({ ...spec, champion: undefined }, party(24, 'qw'), 'qw');
    const s = createQuestBattle(spec, party(24, 'qw'), 'qw');
    sturdy(s);
    const b = s.units.find(u => u.defId === id)!;
    expect(b.patk).toBeGreaterThan(plain.units.find(u => u.defId === id)!.patk);
    for (let i = 0; i < 120; i++) questTick(s);
    b.phases = b.phases!.filter(p => p.enrage);
    const atk0 = b.patk;
    b.hp = Math.floor(b.maxHp * 0.25);
    const ev: BattleEvent[] = [];
    for (let i = 0; i < 240 && s.phase !== 'done'; i++) ev.push(...questTick(s));
    expect(ev.filter(e => e.t === 'phase' && !!e.enrage).length).toBe(1);
    expect(b.patk).toBe(Math.floor(atk0 * 1.3));
  });
});

/** does this boss bring minions by itself: a phase `call` or a summoning move of its own */
const summons = (id: string) => {
  const e = ENEMIES[id];
  const moves = [...(e.pattern?.cycle ?? []), e.pattern?.skill ?? '', ...(e.phases ?? []).flatMap(p => [p.skill, ...(p.cycle ?? [])])];
  return (e.phases ?? []).some(p => p.call) || moves.some(m => SKILLS[m]?.effects.some(x => x.kind === 'summon'));
};

describe('boss drain and calls: data', () => {
  it('every big boss drains life by its enrage at the latest, gently on floor 10, harder deeper down', () => {
    for (const [id] of BIG) {
      const lee = ENEMIES[id].phases!.map(p => p.leech ?? 0);
      expect(Math.max(...lee), id).toBeGreaterThan(0);
      // the drain never drops from one phase to the next
      let top = 0;
      for (const p of ENEMIES[id].phases!) if (p.leech) { expect(p.leech, id).toBeGreaterThanOrEqual(top); top = p.leech; }
      expect(Math.max(...lee), id).toBeLessThanOrEqual(0.5);
    }
    const lee = (id: string) => enragePh(id).leech!;
    expect(lee('B_BRIAR_WARDEN')).toBeLessThan(lee('B_CONTRACT_FIEND'));
    expect(lee('B_CONTRACT_FIEND')).toBeLessThanOrEqual(lee('B_BLACK_DRAGON'));
  });

  it('every big boss brings minions; from floor 40 down it calls again when it enrages', () => {
    for (const [id, , floor] of BIG) {
      expect(summons(id), id).toBe(true);
      if (floor >= 40) expect(enragePh(id).call?.n, id).toBe(2);
      for (const p of ENEMIES[id].phases!) if (p.call) {
        const m = MINIONS[p.call.minion];
        expect(m, p.call.minion).toBeTruthy();
        expect(p.call.n, id).toBe(2);
        expect(p.call.hp, id).toBeLessThanOrEqual(0.1);
        // drawn with art that exists (no missing-texture box)
        expect((manifest as Record<string, unknown>)[m.sprite], m.sprite).toBeTruthy();
      }
    }
  });

  it('the called beasts load with the fight that can call them (in memory before the call, not at boot)', () => {
    for (const m of Object.values(MINIONS)) if (m.byBoss) {
      // (a minion is called at a phase, or stands in the boss's retinue from the start: core/depth.ts, HANDOFF 9.12)
      const callers = Object.values(ENEMIES).filter(e => e.phases?.some(p => p.call?.minion === m.id) || e.retinue?.some(r => r.minion === m.id));
      expect(callers.length, m.id).toBeGreaterThan(0);
    }
    for (const [id, enc, floor] of BIG) {
      const s = fight(enc, floor, `sheet-${id}`);
      const need = new Set([...s.units.map(u => u.sprite), ...bossCallSheets(s.units)]);
      // a quest wave names its foes by id: the same sheets
      expect(bossCallSheets([ENEMIES[id]]).sort(), id).toEqual(bossCallSheets(s.units).sort());
      for (const p of ENEMIES[id].phases!) if (p.call) {
        const sp = MINIONS[p.call.minion].sprite;
        expect(need.has(sp) || isCoreSheet(sp), `${id} ${sp}`).toBe(true);
      }
    }
  });
});

describe('the deep wall', () => {
  it('every big boss, and only they, is tougher past floor 40; nothing changes at or above it', () => {
    for (const [id, enc, floor] of BIG) {
      expect(BOSS_WALL[id], id).toBeTruthy();
      expect(bossWall(id, 40), id).toEqual({ hp: 1, atk: 1 });
      expect(bossWall(id, floor <= 40 ? floor + 80 : floor), id).toEqual(BOSS_WALL[id]);
      void enc;
    }
    expect(Object.keys(BOSS_WALL).sort()).toEqual(BIG.map(b => b[0]).sort());
    for (const e of Object.values(ENEMIES)) if (!BOSS_WALL[e.id]) expect(bossWall(e.id, 80), e.id).toEqual({ hp: 1, atk: 1 });
    // deeper legends stand taller
    expect(BOSS_WALL.B_BLACK_DRAGON.hp).toBeGreaterThanOrEqual(BOSS_WALL.B_MEDUSA.hp);
  });
});

describe('boss drain and calls: engine', () => {
  it('the drain heals the boss by its blows, never past its max HP', () => {
    for (const [id, enc, floor] of BIG) {
      const s = fight(enc, floor, `dr-${id}`);
      sturdy(s);
      const b = bossOf(s, id);
      b.maxHp *= 20; b.hp = b.maxHp;
      run(s, 1);
      const ph = enragePh(id);
      b.phases = b.phases!.filter(p => p.enrage);
      b.action = undefined;
      b.hp = Math.floor(b.maxHp * (ENRAGE_AT - 0.05));
      // the party stops hitting back: only the boss's drain moves its HP
      // (and casts no shields: a blow that only breaks a barrier drains nothing)
      const knights = s.units.filter(u => u.side === 'p');
      for (const u of knights) { u.patk = 0; u.matk = 0; u.skills = []; u.ultimate = undefined; u.barrier = 0; }
      const hp0 = b.hp;
      const ev = run(s, 20);
      expect(b.mod.lifesteal, id).toBe(ph.leech);
      const heals = ev.filter(e => e.t === 'heal' && e.unit === b.id);
      expect(heals.length, id).toBeGreaterThan(0);
      expect(b.hp, id).toBeGreaterThan(hp0);
      // topped up: it stops at its max HP
      b.hp = b.maxHp - 1;
      let top = 0;
      for (const u of knights) u.barrier = 0;
      const more = run(s, 40, e => { top = Math.max(top, b.hp); return e.some(x => x.t === 'heal' && x.unit === b.id); });
      expect(top, id).toBeLessThanOrEqual(b.maxHp);
      const capped = more.filter((e): e is Extract<BattleEvent, { t: 'heal' }> => e.t === 'heal' && e.unit === b.id);
      expect(capped.length, id).toBeGreaterThan(0);
      expect(capped.every(e => e.hp <= b.maxHp), id).toBe(true);
    }
  });

  it('a call fires once per threshold, the beasts stand on the boss side and spawn as units of their art', () => {
    for (const [id, enc, floor] of BIG) {
      if (!ENEMIES[id].phases!.some(p => p.call)) continue;
      const s = fight(enc, floor, `call-${id}`);
      sturdy(s);
      const b = bossOf(s, id);
      b.maxHp *= 20; b.hp = b.maxHp;
      run(s, 1);
      for (const ph of ENEMIES[id].phases!) {
        b.action = undefined;
        b.hp = Math.floor(b.maxHp * (ph.at - 0.01));
        const ev = run(s, 2, e => e.some(x => x.t === 'phase' && x.unit === b.id));
        ev.push(...run(s, 0.1));
        const called = ev.filter((e): e is Extract<BattleEvent, { t: 'summon' }> => e.t === 'summon' && e.owner === b.id && (!ph.call || e.minion === ph.call.minion));
        if (ph.call) {
          expect(called.length, `${id} ${ph.name}`).toBe(ph.call.n);
          for (const c of called) {
            const m = s.units.find(u => u.id === c.unit)!;
            expect(m.side, id).toBe('e');
            expect(m.sprite, id).toBe(MINIONS[ph.call.minion].sprite);
            expect(m.maxHp, id).toBe(Math.max(1, Math.floor(b.maxHp * ph.call.hp)));
          }
        }
        // lower inside the same band: no second call
        b.hp = Math.floor(b.maxHp * (ph.at - 0.03));
        const again = run(s, 1);
        if (ph.call) expect(again.filter(e => e.t === 'summon' && e.owner === b.id && e.minion === ph.call!.minion && !SKILLS[ph.skill].effects.some(x => x.kind === 'summon')).length, id).toBe(0);
      }
    }
  });

  it('the fight ends when the boss falls: its called beasts fall with it', () => {
    for (const [id, enc, floor] of BIG) {
      if (!ENEMIES[id].phases!.some(p => p.call)) continue;
      const s = fight(enc, floor, `fall-${id}`);
      sturdy(s);
      const b = bossOf(s, id);
      run(s, 1);
      // every other foe of the encounter is gone, the boss calls at its first call threshold
      for (const u of s.units) if (u.side === 'e' && u !== b) { u.hp = 0; lethal(s, u, []); }
      const ph = ENEMIES[id].phases!.find(p => p.call)!;
      b.hp = Math.floor(b.maxHp * (ph.at - 0.01));
      run(s, 2, e => e.some(x => x.t === 'summon' && x.owner === b.id));
      expect(s.units.filter(u => u.side === 'e' && u.alive && u.minion).length, id).toBeGreaterThan(0);
      b.hp = 0;
      lethal(s, b, []);
      run(s, 3);
      expect(s.phase, id).toBe('done');
      expect(s.result, id).toBe('win');
      expect(s.units.filter(u => u.side === 'e' && u.alive).length, id).toBe(0);
    }
  });
});

describe('boss enrage: knight-vs-knight fights never meet it', () => {
  it('a camp spar (PvP rules) carries no phases and no enrage on any unit', () => {
    const s = createSpar(party(30, 'sa'), party(30, 'sb'), 'enrage-spar');
    const ev = simulate(s);
    expect(s.units.every((u: Unit) => !u.phases && u.enraged === undefined)).toBe(true);
    expect(ev.some(e => e.t === 'phase')).toBe(false);
  });
});
