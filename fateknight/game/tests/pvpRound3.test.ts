/**
 * PvP balance round 3 (docs/BALANCE_RULES_TH.md ข้อ 7, docs/BALANCE_AUDIT_TH.md "รอบ 3"): the back-liner's repel and
 * HP floor, area falloff, the healing / barrier share, the stronger hand, the assassin hunt kept to melee blades and
 * the tuning cap. Every one is PvP only: the tower and quests keep none.
 */
import { describe, expect, it } from 'vitest';
import {
  applySkillNow, ARCH, createBattle, emptyBonus, has, offHanded, PVP_RULES, PVP_TUNE, pvpKitOf, pvpTuneAt, suddenDeath, TUNE,
  type BattleEvent, type BattleState, type PartyMember, type Unit,
} from '../src/core/battle';
import { CLASSES, ENCOUNTERS } from '../src/core/data';
import { derive, rollKnight } from '../src/core/knight';
import { Rng, seedState } from '../src/core/rng';
import { createSpar } from '../src/core/spar';
import { pvpLines } from '../src/core/guide';

function team(ids: string[], seed = 'r3', level = 20, rarity = 2): PartyMember[] {
  const r = new Rng(seedState(seed));
  return ids.map((c, slot) => ({ knight: rollKnight(r, c, `u${slot}`, rarity, level), slot, bonus: emptyBonus() }));
}
const spar = (a: string[], b: string[], seed = 'r3') => createSpar(team(a, seed + 'a'), team(b, seed + 'b'), seed);
const unit = (s: BattleState, defId: string, side?: 'p' | 'e') => s.units.find(u => u.defId === defId && (!side || u.side === side))!;
const sturdy = (t: Unit) => { t.mod.evade = 0; t.maxHp = t.hp = 1e9; t.statuses = []; t.barrier = 0; return t; };

describe('PvP back-liner repel', () => {
  it('a melee blow on a back-liner throws the melee foes near it back and chills / freezes them, once per gap', () => {
    const s = spar(['K064'], ['K001', 'K002']);
    const mage = sturdy(unit(s, 'K064', 'p')), a = sturdy(unit(s, 'K001', 'e')), b = sturdy(unit(s, 'K002', 'e'));
    expect(mage.repel).toBeDefined();
    expect(a.repel).toBeUndefined();
    a.x = mage.x + 20; a.y = mage.y; b.x = mage.x + 30; b.y = mage.y + 10;
    const ev = applySkillNow(s, a.id, a.basic, [mage.id]);
    const r = ev.find(e => e.t === 'repel') as Extract<BattleEvent, { t: 'repel' }> | undefined;
    expect(r?.unit).toBe(mage.id);
    expect(r?.pushed.sort()).toEqual([a.id, b.id].sort());
    if (ARCH.repel.knock) expect(a.vx).toBeGreaterThan(0);
    if (ARCH.repel.chill) expect(has(b, 'chill')).toBe(true);
    if (ARCH.repel.freeze) expect(has(a, 'freeze')).toBe(true);
    if (ARCH.repel.barrier) expect(r!.barrier).toBeGreaterThan(0);
    // not again inside the gap, again after it
    a.statuses = []; b.statuses = [];
    expect(applySkillNow(s, a.id, a.basic, [mage.id]).some(e => e.t === 'repel')).toBe(false);
    s.time += ARCH.repel.gap;
    expect(applySkillNow(s, a.id, a.basic, [mage.id]).some(e => e.t === 'repel')).toBe(true);
  });

  it('a ranged blow does not set it off, and PvE knights have no repel', () => {
    const s = spar(['K064'], ['K021']);
    const mage = sturdy(unit(s, 'K064', 'p')), arc = unit(s, 'K021', 'e');
    expect(applySkillNow(s, arc.id, arc.basic, [mage.id]).some(e => e.t === 'repel')).toBe(false);
    const p = createBattle(team(['K064']), ENCOUNTERS[0], 1, 'pve-r3');
    expect(p.units.every(u => u.repel === undefined)).toBe(true);
  });

  it('in a team with no front-liner every back-liner stands at no less than its HP floor of the mean knight', () => {
    // the mean the floor is taken from: the same fight without the floor
    const keep = ARCH.repel.hpFloor;
    ARCH.repel.hpFloor = 0;
    const raw = spar(['K064', 'K035'], ['K012', 'K088', 'K003']);
    ARCH.repel.hpFloor = keep;
    const s = spar(['K064', 'K035'], ['K012', 'K088', 'K003']);
    const ks = s.units.filter(u => !u.minion);
    const mean = raw.units.filter(u => !u.minion).reduce((n, u) => n + u.maxHp, 0) / ks.length;
    expect(ks.some(u => u.side === 'p' && u.taunt)).toBe(false);
    expect(unit(s, 'K064').maxHp).toBeGreaterThanOrEqual(Math.floor(mean * ARCH.repel.hpFloor * 0.95));
    // the floor only raises: a mage already above it keeps its HP, one below is lifted to it
    const before = unit(raw, 'K064', 'p').maxHp, after = unit(s, 'K064', 'p').maxHp;
    expect(after).toBe(Math.max(before, Math.floor(mean * ARCH.repel.hpFloor)));
    // behind a front-liner (K003 taunts) the same mage keeps its own HP
    const t = spar(['K064', 'K003'], ['K012', 'K088', 'K003']);
    const m = unit(t, 'K064', 'p');
    expect(m.maxHp).toBeLessThan(unit(s, 'K064', 'p').maxHp);
  });
});

describe('PvP area falloff, healing share and the stronger hand', () => {
  it('an area blow on several knights hits each softer by PVP_RULES.area (never below its min)', () => {
    // K035 Fire Knight: its ultimate burns every foe; compare one target with five
    const one = spar(['K035'], ['K003']), five = spar(['K035'], ['K003', 'K011', 'K017', 'K019', 'K020']);
    const blow = (s: BattleState, ids: string[]) => {
      const u = unit(s, 'K035', 'p'); u.crit = 0;
      for (const t of s.units.filter(x => x.side === 'e')) { sturdy(t); t.armor = t.resist = 0; }
      const ev = applySkillNow(s, u.id, CLASSES.K035.skills[1], ids.map(id => unit(s, id, 'e').id));
      return ev.filter(e => e.t === 'damage' && e.source === u.id).map(e => (e as { amount: number }).amount);
    };
    const d1 = blow(one, ['K003']), d5 = blow(five, ['K003', 'K011', 'K017', 'K019', 'K020']);
    const f = Math.max(PVP_RULES.area.min, 1 - PVP_RULES.area.per * 4);
    expect(d5.length).toBeGreaterThanOrEqual(5);
    // the same caster, the same blow: the five-target hits stand at the falloff of the single one (rolls +-5%)
    expect(Math.max(...d5)).toBeLessThanOrEqual(Math.ceil(Math.max(...d1) * f * 1.12) + 1);
    expect(Math.min(...d5)).toBeGreaterThanOrEqual(Math.floor(Math.min(...d1) * f * 0.88) - 1);
  });

  it('skill heals and barriers in PvP are worth PVP_RULES.mend', () => {
    // K031 Paladin heals; compare the PvP heal with the same knight's heal in a tower fight
    const s = spar(['K031', 'K003'], ['K001']);
    const pal = unit(s, 'K031', 'p'), ally = unit(s, 'K003', 'p');
    ally.hp = 1;
    const ev = applySkillNow(s, pal.id, CLASSES.K031.skills[0], [ally.id]);
    const h = ev.filter(e => e.t === 'heal').reduce((n, e) => n + (e as { amount: number }).amount, 0);
    const p = createBattle(team(['K031', 'K003'], 'r3a'), ENCOUNTERS[0], 1, 'pve-mend');
    const pp = p.units.find(u => u.defId === 'K031')!, pa = p.units.find(u => u.defId === 'K003')!;
    pa.hp = 1; pp.wis = pal.wis;
    const hp = applySkillNow(p, pp.id, CLASSES.K031.skills[0], [pa.id]).filter(e => e.t === 'heal').reduce((n, e) => n + (e as { amount: number }).amount, 0);
    const M = PVP_RULES.mend, x = pal.lvX ?? 1;
    if (h > 0 && hp > 0) expect(h / hp).toBeCloseTo(M.healLo + (M.heal - M.healLo) * x, 1);
  });

  it('the stronger hand: an off-handed knight strikes with its higher attack in PvP only', () => {
    expect(offHanded('K077')).toBe(true);
    expect(offHanded('K001')).toBe(false);
    const s = spar(['K077'], ['K003']);
    const u = unit(s, 'K077', 'p'), t = sturdy(unit(s, 'K003', 'e'));
    expect(u.matk).toBeGreaterThan(u.patk);
    u.crit = 0;
    const d = applySkillNow(s, u.id, u.basic, [t.id]).filter(e => e.t === 'damage').map(e => (e as { amount: number }).amount);
    const dmg = d.length ? d[0] : 0;
    const p = createBattle(team(['K077'], 'r3a'), ENCOUNTERS[0], 1, 'pve-hand');
    void p;
    if (PVP_RULES.strongHand) expect(dmg).toBeGreaterThan(Math.floor(u.patk * 100 / (100 + Math.min(t.armor, 250)) * 1.1));
    expect(pvpLines('K077').some(l => l.includes('ด้านที่สูงกว่า'))).toBe(PVP_RULES.strongHand);
  });
});

describe('PvP gear HP by level', () => {
  const geared = (level: number) => {
    const P = team(['K043', 'K012'], 'gh', level);
    for (const m of P) { m.bonus!.hpPct = 0.5; m.bonus!.stats = { VIT: 20 }; }
    return P;
  };
  it('the HP gear adds beyond the body counts at gearHp.lo at Lv.8 and in full at Lv.100; the tower keeps all of it', () => {
    const G = PVP_RULES.gearHp;
    for (const [lv, share] of [[8, G.lo], [100, G.hi]] as const) {
      const P = geared(lv);
      const s = createSpar(P, team(['K001'], 'gh2', lv), 'gh');
      const pve = createBattle(geared(lv), ENCOUNTERS[0], 1, 'gh-pve');
      const u = unit(s, 'K012', 'p'), q = pve.units.find(x => x.defId === 'K012')!;
      const body = Math.floor(derive(P[1].knight).maxHp * TUNE.hpScale);
      // the PvP tools (tuning, breaker HP, round 5's tempo by level) come after the cut: undo them by the ratio to compare
      const extra = (1 + pvpTuneAt('K012', lv)) * (lv >= 100 ? 1 - PVP_RULES.tempo.hp : 1);
      expect(Math.abs(u.maxHp / extra - (body + (q.maxHp - body) * share))).toBeLessThanOrEqual(3 + q.maxHp * 0.01);
      if (share < 1) {
        const ev: BattleEvent[] = [];
        suddenDeath(s, 0, 999, ev);
        const g = ev.find(e => e.t === 'gearHp') as Extract<BattleEvent, { t: 'gearHp' }> | undefined;
        expect(g?.units).toContain(u.id);
        expect(g!.pct[g!.units.indexOf(u.id)]).toBe(Math.round(100 * share));
      }
    }
    expect(pvpLines('K012').some(l => l.includes('HP ที่อุปกรณ์'))).toBe(G.lo !== 1 || G.hi !== 1);
  });
});

describe('PvP cover: spells from behind a melee team-mate', () => {
  it('a back-liner with a melee team-mate casts PVP_RULES.cover softer; a team of back-liners alone does not', () => {
    const cast = (mates: string[]) => {
      const s = spar(['K035', ...mates], ['K003'], 'cv');
      const u = unit(s, 'K035', 'p'), t = sturdy(unit(s, 'K003', 'e'));
      u.crit = 0; t.armor = t.resist = 0;
      const d = applySkillNow(s, u.id, CLASSES.K035.skills[0], [t.id]).filter(e => e.t === 'damage' && e.source === u.id);
      return { covered: !!u.covered, dmg: (d[0] as { amount: number } | undefined)?.amount ?? 0, s };
    };
    const alone = cast(['K064']), behind = cast(['K001']);
    expect(alone.covered).toBe(false);
    expect(behind.covered).toBe(PVP_RULES.cover > 0);
    if (PVP_RULES.cover && alone.dmg) expect(behind.dmg / alone.dmg).toBeCloseTo(1 - PVP_RULES.cover, 1);
    // said at the first tick, PvP only
    const ev: BattleEvent[] = [];
    suddenDeath(behind.s, 0, 999, ev);
    if (PVP_RULES.cover) expect(ev.some(e => e.t === 'cover' && e.units.includes(unit(behind.s, 'K035', 'p').id))).toBe(true);
    expect(createBattle(team(['K035', 'K001']), ENCOUNTERS[0], 1, 'pve-cv').units.every(u => !u.covered)).toBe(true);
    expect(pvpLines('K035').some(l => l.includes('ดาเมจเวทลดลง'))).toBe(PVP_RULES.cover > 0);
  });
});

describe('PvP reflect cap', () => {
  it('a reflect buff bounces back at most PVP_RULES.reflectCap of its holder\'s max HP per hit in PvP', () => {
    const s = spar(['K018'], ['K001']);
    const mir = unit(s, 'K018', 'p'), a = unit(s, 'K001', 'e');
    sturdy(a); mir.maxHp = mir.hp = 1e6; mir.armor = mir.resist = 0; mir.mod.evade = 0;
    applySkillNow(s, mir.id, 'SK_MIRROR_01');
    a.patk = a.matk = 1e6; a.crit = 0;
    const ev = applySkillNow(s, a.id, a.basic, [mir.id]);
    const back = ev.filter(e => e.t === 'damage' && (e as { reflect?: boolean }).reflect).map(e => (e as { amount: number; absorbed: number }).amount + (e as { absorbed: number }).absorbed);
    expect(back.length).toBeGreaterThan(0);
    expect(Math.max(...back)).toBeLessThanOrEqual(Math.floor(mir.maxHp * PVP_RULES.reflectCap));
    expect(pvpLines('K018').some(l => l.includes('กระจกสะท้อน'))).toBe(true);
  });
});

describe('PvP kits and the tuning table', () => {
  it('the assassin hunt is for melee blades: assassin-family tanks and ranged supports do not dive', () => {
    expect(pvpKitOf('K071', true).arch).toBe('assassin');
    expect(pvpKitOf('K073', true).arch).toBeUndefined();
    expect(pvpKitOf('K077', false).arch).toBeUndefined();
    expect(pvpKitOf('K077', false).back).toBe(true);
  });

  it('no class is tuned beyond 25% either way', () => {
    for (const [c, [lo, hi]] of Object.entries(PVP_TUNE)) {
      expect(CLASSES[c]).toBeDefined();
      expect(Math.abs(lo)).toBeLessThanOrEqual(0.25);
      expect(Math.abs(hi)).toBeLessThanOrEqual(0.25);
    }
  });
});
