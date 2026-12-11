/**
 * Summoner creatures (docs/SUMMON_BEASTS_TH.md): tier A minions on the normal skill, great beasts / legends on the
 * ultimate, the high-tier legend (ClassDef.ultX), the phoenix revive rule, determinism in the lane and on the field,
 * and old saved fights with the earlier minions.
 */
import { describe, expect, it, vi } from 'vitest';
import { applySkillNow, createBattle, CREATURE_TEAM, emptyBonus, knights, simulate, tick, type BattleState, type PartyMember } from '../src/core/battle';
import { CLASSES, ENCOUNTERS, MINIONS, SKILLS, type Effect } from '../src/core/data';
import { classGuide, skillGuide } from '../src/core/guide';
import { rollKnight } from '../src/core/knight';
import { Rng, seedState } from '../src/core/rng';
import { applyAwakening } from '../src/core/awakening';
import { fieldSimulate } from '../src/core/field/field';
import { isoBattle } from '../src/game/isoTrial';
import creatures from '../public/assets/creatures.json';
import { creatureSheets } from '../src/scenes/Creatures';

vi.mock('phaser', () => ({ default: { BlendModes: { ADD: 1, NORMAL: 0 } } }));

const FAM = ['K111', 'K112', 'K113', 'K114', 'K115', 'K116', 'K117', 'K118', 'K119', 'K120'];
const enc = (id: string) => ENCOUNTERS.find(e => e.id === id)!;
const sheets = creatures as Record<string, { tier?: string }>;

function team(ids: string[], seed = 'cb', level = 10, rarity = 2, awaken = 0): PartyMember[] {
  const r = new Rng(seedState(seed));
  return ids.map((c, slot) => {
    const bonus = emptyBonus();
    const knight = rollKnight(r, c, `u${slot}`, rarity, level);
    if (awaken) applyAwakening(bonus, { ...knight, awaken }, awaken);
    return { knight, slot, bonus };
  });
}
const kinds = (sk: string) => SKILLS[sk].effects.map(e => e.kind);
const summons = (sk: string) => SKILLS[sk].effects.filter((e): e is Extract<Effect, { kind: 'summon' }> => e.kind === 'summon');
const legends = (sk: string) => SKILLS[sk].effects.filter((e): e is Extract<Effect, { kind: 'legend' }> => e.kind === 'legend');
const mine = (s: BattleState, owner: string) => s.units.filter(u => u.alive && u.minion?.owner === owner);
function hash(x: unknown): string {
  const t = JSON.stringify(x);
  let h = 2166136261;
  for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619);
  return (h >>> 0).toString(16);
}

describe('Summoner creatures: data', () => {
  it('each summoner: a tier-A creature on its normal skill, a great beast or a legend on its ultimate, art for all', () => {
    for (const id of FAM) {
      const [a, u] = CLASSES[id].skills;
      const minion = summons(a).map(e => MINIONS[e.minion]);
      expect(minion.length, id).toBeGreaterThan(0);
      expect(minion.every(m => m.tier === 'A'), id).toBe(true);
      const big = summons(u).map(e => MINIONS[e.minion]).filter(m => m.tier === 'B');
      expect(big.length + legends(u).length, id).toBe(1);
      for (const m of [...minion, ...big]) expect(sheets[m.sprite]?.tier, m.sprite).toBeTruthy();
      for (const l of legends(u)) if (l.legend !== 'shadow_self') expect(sheets[`cl_${l.legend}`], l.legend).toBeTruthy();
      // the high-tier ultimate is the same ultimate plus one legend
      const x = CLASSES[id].ultX;
      if (x) {
        expect(SKILLS[x].ultimate).toBe(true);
        expect(kinds(x).filter(k => k !== 'legend')).toEqual(kinds(u));
        expect(legends(x).length).toBe(1);
      }
      const g = classGuide(id);
      expect(g.skills.every(sk => sk.lines.every(l => l && !l.includes('undefined'))), id).toBe(true);
      if (x) expect(skillGuide(x).lines.join(' ')).toContain('ตำนาน');
    }
    // every creature and legend art is used by some summoner
    const used = new Set(FAM.flatMap(id => [...CLASSES[id].skills, CLASSES[id].ultX ?? ''].filter(Boolean))
      .flatMap(sk => [...summons(sk).map(e => MINIONS[e.minion].sprite), ...legends(sk).map(e => `cl_${e.legend}`)]));
    for (const k of Object.keys(sheets)) expect(used.has(k), k).toBe(true);
  });
});

describe('Summoner creatures: rules', () => {
  it('a minion and a great beast stand together; each tier makes room only in its own tier', () => {
    const s = createBattle(team(['K113', 'K111']), enc('F1_A'), 1, 'tier');
    applySkillNow(s, 'p0', 'SK_BOND_01');
    applySkillNow(s, 'p0', 'SK_BOND_U', [s.units.find(u => u.side === 'e')!.id]);
    expect(mine(s, 'p0').map(u => u.defId).sort()).toEqual(['C_STONE_BEAR', 'C_WOLF_DARK']);
    // a second call of the same creature renews the one standing (its time; its wounds stay: CREATURE_RULES.renew)
    const wolf = s.units.find(u => u.defId === 'C_WOLF_DARK')!;
    wolf.hp -= 5; wolf.minion!.time = 1;
    applySkillNow(s, 'p0', 'SK_BOND_01');
    expect(mine(s, 'p0').map(u => u.defId).sort()).toEqual(['C_STONE_BEAR', 'C_WOLF_DARK']);
    expect(s.units.filter(u => u.defId === 'C_WOLF_DARK').length).toBe(1);
    expect(wolf.hp).toBe(wolf.maxHp - 5);
    expect(wolf.minion!.time).toBeGreaterThan(1);
    // two tier-A creatures per team at most
    const t = createBattle(team(['K119', 'K111']), enc('F1_A'), 1, 'leg');
    applySkillNow(t, 'p0', 'SK_LEGION_01');
    expect(mine(t, 'p0').length).toBe(2);
    applySkillNow(t, 'p1', 'SK_CALL_01');
    expect(t.units.filter(u => u.alive && u.side === 'p' && u.minion).length).toBe(2);
    // minions and great beasts together: CREATURE_TEAM (2) per team, the oldest makes room
    expect(CREATURE_TEAM).toBe(2);
    const v = createBattle(team(['K113', 'K111']), enc('F1_A'), 1, 'cap');
    const foe = [v.units.find(u => u.side === 'e')!.id];
    applySkillNow(v, 'p0', 'SK_BOND_01');
    applySkillNow(v, 'p0', 'SK_BOND_U', foe);
    const alive = () => v.units.filter(u => u.alive && u.side === 'p' && u.minion).map(u => u.defId).sort();
    expect(alive()).toEqual(['C_STONE_BEAR', 'C_WOLF_DARK']);
    applySkillNow(v, 'p1', 'SK_CALL_01');
    expect(alive()).toEqual(['C_STONE_BEAR', 'C_WOLF_FROST']);
    applySkillNow(v, 'p1', 'SK_CALL_U', foe);
    expect(alive()).toEqual(['C_HYDRA', 'C_WOLF_FROST']);
  });

  it('every creature a team can call has its sheet loaded with the fight', () => {
    for (const id of FAM) {
      const s = createBattle(team([id], 'sh', 30, 4), enc('F1_A'), 1, 'sh');
      const need = new Set(creatureSheets(s.units));
      const k = s.units.find(u => u.side === 'p')!;
      for (const sk of [...k.skills, k.ultimate!]) for (const e of SKILLS[sk].effects) {
        if (e.kind === 'summon') expect(need.has(MINIONS[e.minion].sprite), `${id} ${e.minion}`).toBe(true);
        if (e.kind === 'legend' && e.legend !== 'shadow_self') expect(need.has(`cl_${e.legend}`), `${id} ${e.legend}`).toBe(true);
      }
    }
  });

  it('creature traits: ranged archer, taunting doll, guarded legionary, signature moves on a delay', () => {
    // (one call per fight: two tier-A creatures per team)
    const call = (cls: string, sk: string, def: string) => {
      const s = createBattle(team([cls]), enc('F1_A'), 1, 'trait' + cls);
      applySkillNow(s, 'p0', sk, SKILLS[sk].target.startsWith('enemy') ? [s.units.find(u => u.side === 'e')!.id] : undefined);
      return s.units.find(u => u.alive && u.defId === def)!;
    };
    expect(call('K114', 'SK_NECRO_01', 'C_BONE_ARCHER').melee).toBe(false);
    expect(call('K116', 'SK_GOLEM_01', 'C_CLOCKWORK_DOLL').taunt).toBe(true);
    expect(call('K119', 'SK_LEGION_01', 'C_LEGIONARY').buffs?.some(b => b.id === 'guard')).toBe(true);
    const s = createBattle(team(['K113']), enc('F1_A'), 1, 'trait');
    applySkillNow(s, 'p0', 'SK_BOND_U', [s.units.find(u => u.side === 'e')!.id]);
    const by = (d: string) => s.units.find(u => u.alive && u.defId === d)!;
    const bear = by('C_STONE_BEAR');
    expect(bear.skills).toEqual(['CS_BEAR_SLAM']);
    expect(bear.cd.CS_BEAR_SLAM).toBeGreaterThan(0);
  });

  it('every legend performs its one move and never stands on the field as a unit', () => {
    const cases: [string, string][] = [['K111', 'SK_CALL_UX'], ['K112', 'SK_CHORUS_UX'], ['K113', 'SK_BOND_UX'], ['K114', 'SK_NECRO_U'],
      ['K115', 'SK_STRING_UX'], ['K116', 'SK_GOLEM_UX'], ['K117', 'SK_PACT_U'], ['K118', 'SK_ECHO_U'], ['K120', 'SK_ANCESTOR_UX']];
    for (const [cls, sk] of cases) {
      const s = createBattle(team([cls, 'K001', 'K031']), enc('F4_A'), 4, 'lg' + cls);
      const n0 = s.units.length;
      const foe = s.units.find(u => u.side === 'e')!.id;
      const ev = applySkillNow(s, 'p0', sk, SKILLS[sk].target.startsWith('enemy') ? [foe] : undefined);
      const lg = ev.find(e => e.t === 'legend');
      expect(lg, sk).toBeTruthy();
      const added = s.units.slice(n0).map(u => u.defId);
      // only the ultimate's own beast and the bone king's skeletons ever join the field
      for (const d of added) expect(['C_SKELETON', ...summons(sk).map(e => e.minion)], `${sk} ${d}`).toContain(d);
      if (sk === 'SK_NECRO_U') expect(added.filter(d => d === 'C_SKELETON').length).toBe(legends(sk)[0].n);
    }
  });

  it('Legendary-or-better and ★3-awakened summoners get the extra legend; others do not', () => {
    const low = createBattle(team(['K113'], 'r', 10, 3), enc('F1_A'), 1, 'x');
    expect(low.units[0].ultimate).toBe('SK_BOND_U');
    const hi = createBattle(team(['K113'], 'r', 10, 4), enc('F1_A'), 1, 'x');
    expect(hi.units[0].ultimate).toBe('SK_BOND_UX');
    const aw = createBattle(team(['K113'], 'r', 10, 2, 3), enc('F1_A'), 1, 'x');
    expect(aw.units[0].ultimate).toBe('SK_BOND_UX');
    const aw2 = createBattle(team(['K113'], 'r', 10, 2, 2), enc('F1_A'), 1, 'x');
    expect(aw2.units[0].ultimate).toBe('SK_BOND_U');
    // a summoner without an extra legend keeps its ultimate at any rarity
    expect(createBattle(team(['K117'], 'r', 10, 6), enc('F1_A'), 1, 'x').units[0].ultimate).toBe('SK_PACT_U');
  });

  it('the ghost corsair steals energy only on its chance, for its summoner', () => {
    let stolen = 0, rolls = 0;
    for (let i = 0; i < 30; i++) {
      const s = createBattle(team(['K118']), enc('F1_A'), 1, 'sap' + i);
      applySkillNow(s, 'p0', 'SK_ECHO_01', [s.units.find(u => u.side === 'e')!.id]);
      const pirate = mine(s, 'p0')[0];
      const foe = s.units.find(u => u.side === 'e' && u.alive)!;
      foe.energy = 50;
      const me = s.units[0];
      me.energy = 0;
      applySkillNow(s, pirate.id, 'CB_CUTLASS', [foe.id]);
      rolls++;
      if (me.energy > 0) { stolen++; expect(pirate.energy).toBe(0); }
    }
    expect(stolen).toBeGreaterThan(0);
    expect(stolen).toBeLessThan(rolls);
  });
});

describe('Phoenix revive (inside one fight only)', () => {
  it('raises the first fallen knight at 30% HP, once per knight; nobody down = the most hurt is healed', () => {
    const s = createBattle(team(['K120', 'K001', 'K031']), enc('F4_A'), 4, 'px');
    const fallen = s.units[1];
    fallen.hp = 0; fallen.alive = false;
    const ev = applySkillNow(s, 'p0', 'SK_ANCESTOR_UX');
    const rv = ev.find(e => e.t === 'revive');
    expect(rv && rv.t === 'revive' && rv.unit).toBe(fallen.id);
    expect(fallen.alive).toBe(true);
    expect(fallen.revived).toBe(true);
    expect(fallen.hp).toBe(Math.floor(fallen.maxHp * 0.3));
    expect(knights(s, 'p').map(u => u.id)).toContain(fallen.id);
    // it falls again: no second revive for the same knight
    fallen.hp = 0; fallen.alive = false;
    const ev2 = applySkillNow(s, 'p0', 'SK_ANCESTOR_UX');
    expect(ev2.some(e => e.t === 'revive')).toBe(false);
    expect(fallen.alive).toBe(false);
    // the phoenix never raises a creature, and with nobody down it heals the most hurt knight
    const t = createBattle(team(['K120', 'K001']), enc('F1_A'), 1, 'px2');
    t.units[1].hp = Math.floor(t.units[1].maxHp * 0.4);
    const before = t.units[1].hp;
    const ev3 = applySkillNow(t, 'p0', 'SK_ANCESTOR_UX');
    expect(ev3.some(e => e.t === 'revive')).toBe(false);
    expect(t.units[1].hp).toBeGreaterThan(before);
  });

  it('a revived knight standing at the end of the fight is alive in the final state (the tower keeps it)', () => {
    // a long fight with a Legendary Ancestral Knight: find a seed where someone is revived and survives
    let seen = false;
    for (let i = 0; i < 12 && !seen; i++) {
      const s = createBattle(team(['K001', 'K031', 'K120', 'K111', 'K061'], 'pv' + i, 10, 4), enc('F10_BOSS'), 17, 'pv' + i);
      const ev = simulate(s);
      for (const e of ev) if (e.t === 'revive') {
        const u = s.units.find(x => x.id === e.unit)!;
        expect(u.revived).toBe(true);
        if (u.alive) seen = true; // game/tower.ts finishBattle marks only knights that are down at the end as fallen
      }
    }
    expect(seen).toBe(true);
  });
});

describe('Summoner creatures: determinism and old fights', () => {
  it('lane fights with every creature and legend replay identically, and resume from a save', () => {
    const ids = ['K116', 'K113', 'K112', 'K111', 'K114'];
    const a = createBattle(team(ids, 'det', 14, 5), enc('F10_BOSS'), 10, 'sb');
    const b = createBattle(team(ids, 'det', 14, 5), enc('F10_BOSS'), 10, 'sb');
    expect(hash(simulate(a))).toBe(hash(simulate(b)));
    const c = createBattle(team(['K119', 'K115', 'K117', 'K118', 'K120'], 'det', 14, 5), enc('F8_A'), 8, 'res');
    for (let i = 0; i < 1500; i++) tick(c);
    const saved = JSON.stringify(c);
    expect(hash(simulate(c))).toBe(hash(simulate(JSON.parse(saved))));
  });

  it('field (iso) fights with summoners are deterministic', () => {
    const p = () => team(['K113', 'K116', 'K114', 'K120', 'K112'], 'iso', 20, 4);
    const x = isoBattle(p(), 20, 'iso-s', {});
    const y = isoBattle(p(), 20, 'iso-s', {});
    expect(hash(fieldSimulate(x))).toBe(hash(fieldSimulate(y)));
    expect(x.units.some(u => u.minion && MINIONS[u.defId]?.tier)).toBe(true);
  });

  it('a fight saved with an earlier minion (no tier) still runs to the end', () => {
    const s = createBattle(team(['K111', 'K001']), enc('F2_A'), 2, 'old');
    for (let i = 0; i < 300; i++) tick(s);
    const me = s.units[0];
    const old = JSON.parse(JSON.stringify(me));
    Object.assign(old, { id: 'm900', defId: 'M_SPIRIT', sprite: 'minion_spirit', minion: { owner: me.id, time: 8 }, knightUuid: undefined, skills: [], ultimate: undefined, basic: 'BASIC_MELEE', melee: true, reach: 24 });
    s.units.push(old);
    const saved = JSON.parse(JSON.stringify(s));
    simulate(saved);
    expect(saved.phase).toBe('done');
  });
});
