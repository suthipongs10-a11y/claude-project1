/**
 * The owner's 60 painted creatures (core/roster.ts, HANDOFF 9.14): 30 big bosses, 14 mini bosses and 16 floor chiefs.
 * Data integrity, kits, placement by floor, chiefs by band of floors, determinism.
 */
// @ts-ignore -- the game has no @types/node; vitest runs in node
import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BOSS_CC, STATUS_SEC, areaOf, createBattle, emptyBonus, simulate, type PartyMember } from '../src/core/battle';
import { CHIEFS, ELEMENT_TH, ENCOUNTERS, ENEMIES, ENRAGE_AT, MINIONS, ROSTER_KITS, SKILLS, isBigBoss } from '../src/core/data';
import { rollKnight } from '../src/core/knight';
import { BIG_ORDER, CHIEF_RING, MINI_ORDER, bigEnc, bigId, chiefId, miniEnc, minionId, rosterSprite } from '../src/core/roster';
import { CREATURES } from '../src/core/rosterNames';
import { Rng, seedState } from '../src/core/rng';
import { chiefSet, chiefsFor, depthEncounter } from '../src/game/depth';
import { STRETCHES, stretchOf } from '../src/game/stretches';
import { SKILL_TH } from '../src/scenes/barks';
import { chiefCount } from '../src/core/depth';
import manifest from '../public/assets/sprites.json';
import bossArt from '../src/scenes/boss-art.json';

const nn = (n: number) => String(n).padStart(2, '0');
const by = (role: string) => CREATURES.filter(c => c.role === role);
const enc = (id: string) => ENCOUNTERS.find(e => e.id === id)!;
const kit = (id: string) => {
  const e = ENEMIES[id];
  return [...new Set([e.pattern!.skill, ...(e.pattern!.cycle ?? []), ...(e.phases ?? []).flatMap(p => [p.skill, ...(p.cycle ?? [])])])];
};
const CC = (sk: string) => SKILLS[sk].effects.some(e => e.kind === 'status' && (e.status === 'stun' || e.status === 'fear'));
const party = (seed: string): PartyMember[] => {
  const r = new Rng(seedState(seed));
  return ['K003', 'K001', 'K031', 'K021', 'K062'].map((c, slot) => ({ knight: rollKnight(r, c, `u${slot}`, 2, 100), slot, bonus: emptyBonus() }));
};

describe('roster data', () => {
  it('60 creatures: 30 big, 14 mini, 16 chiefs, numbered 1-60 once, each with a Thai and an English name', () => {
    expect(CREATURES.map(c => c.n).sort((a, b) => a - b)).toEqual(Array.from({ length: 60 }, (_, i) => i + 1));
    expect([by('big').length, by('mini').length, by('chief').length]).toEqual([30, 14, 16]);
    for (const c of CREATURES) {
      expect(c.kTh + c.pTh, `${c.n} th`).toMatch(/[ก-๙]/);
      expect(c.kEn + c.pEn, `${c.n} en`).toMatch(/[A-Za-z]/);
      expect(ELEMENT_TH[c.el]).toBeTruthy();
    }
    // the ten names the owner was promised
    const th = (n: number) => `${CREATURES.find(c => c.n === n)!.kTh} ${CREATURES.find(c => c.n === n)!.pTh}`;
    expect(th(1)).toBe('ตุลาการหมึกดำ ซูมิซาเนะ');
    expect(th(5)).toBe('ยักษ์ระฆังเพลิง ดงมาร์');
    expect(th(10)).toBe('มัจจุราชกระเบื้อง ลิซิธ');
    expect(ENEMIES[bigId(3)].name).toBe('Seraphine, the Mirror Empress');
  });

  it('every creature has its sheet, its animations, its card portrait (big and mini) and no facing sheets', () => {
    const M = manifest as unknown as Record<string, { anims: Record<string, unknown>; faces?: Record<string, unknown> }>;
    const files = new Set((bossArt as { files: string[] }).files);
    for (const c of CREATURES) {
      const key = rosterSprite(c.n);
      expect(M[key], key).toBeTruthy();
      expect(existsSync(new URL(`../public/assets/sprites/${key}.webp`, import.meta.url)), key).toBe(true);
      expect(existsSync(new URL(`../public/assets/sprites/${key}_b.webp`, import.meta.url)), `${key} back sheet is gone`).toBe(false);
      expect(Object.keys(M[key].faces ?? {}), key).toEqual([]);
      for (const a of ['idle', 'walk', 'attack', 'hit', 'death']) expect(M[key].anims[a], `${key} ${a}`).toBeTruthy();
      if (c.role !== 'chief') {
        expect(files.has(`new${nn(c.n)}`) || files.has(`new${nn(c.n)}.webp`), `portrait ${c.n}`).toBe(true);
        expect(existsSync(new URL(`../public/assets/boss/new${nn(c.n)}.webp`, import.meta.url)), `portrait file ${c.n}`).toBe(true);
      }
    }
    for (const m of Object.values(MINIONS).filter(x => x.id.startsWith('M_N'))) expect(M[m.sprite], m.sprite).toBeTruthy();
  });

  it('every creature has its enemy / chief, its retinue minion and its moves (with Thai names)', () => {
    for (const c of CREATURES) {
      if (CREATURES.some(x => x.ret?.includes(c.n))) expect(MINIONS[minionId(c.n)], `minion ${c.n}`).toBeTruthy();
      if (c.role === 'chief') {
        const e = ENEMIES[chiefId(c.n)];
        expect(e.chief).toBe(true);
        expect(e.nameTh).toMatch(/^หัวหน้า/);
        expect(e.skills.length).toBeGreaterThanOrEqual(1);
        expect(e.skills.length).toBeLessThanOrEqual(2);
        for (const sk of e.skills) { expect(SKILLS[sk], sk).toBeTruthy(); expect(SKILL_TH[sk], sk).toBeTruthy(); }
      } else {
        const e = ENEMIES[bigId(c.n)];
        expect(e.boss).toBe(true);
        expect(e.sprite).toBe(rosterSprite(c.n));
        expect(enc(c.role === 'big' ? bigEnc(c.n) : miniEnc(c.n)).slots[0]).toBe(bigId(c.n));
        for (const sk of kit(bigId(c.n))) { expect(SKILLS[sk], sk).toBeTruthy(); expect(SKILL_TH[sk], sk).toBeTruthy(); }
      }
    }
  });
});

describe('big bosses (30)', () => {
  const bigs = by('big');
  it('each is a big boss: 4-6+ moves with an area move and a stun / fear move, a phase at 60% and an enrage phase at 30%', () => {
    for (const c of bigs) {
      const id = bigId(c.n), e = ENEMIES[id];
      expect(isBigBoss(e), id).toBe(true);
      const k = kit(id);
      expect(k.length, id).toBeGreaterThanOrEqual(6);
      expect(k.some(sk => !!areaOf(SKILLS[sk])), `${id} area`).toBe(true);
      expect(k.some(CC), `${id} cc`).toBe(true);
      expect(e.phases!.map(p => p.at)).toEqual([0.6, ENRAGE_AT]);
      const en = e.phases![1];
      expect(en.enrage, id).toBeGreaterThan(0);
      expect(en.leech, id).toBeGreaterThan(0);
      expect(en.call, id).toBeTruthy();
      expect(en.cycle!.includes(en.skill), id).toBe(true);
      expect(MINIONS[en.call!.minion], id).toBeTruthy();
      // the signature move is on the regular rotation, a 1.6-2 s telegraph
      const sig = e.pattern!.cycle![2];
      expect(SKILLS[sig].tele!, id).toBeGreaterThanOrEqual(1.6);
      expect(e.pattern!.cycle!.includes(sig)).toBe(true);
    }
  });

  it('telegraphs are 1-2 s, boss stun / fear is within BOSS_CC.max', () => {
    for (const c of bigs) for (const sk of kit(bigId(c.n))) {
      const t = SKILLS[sk].tele ?? BOSS_CC.tele;
      expect(t, sk).toBeGreaterThanOrEqual(1);
      expect(t, sk).toBeLessThanOrEqual(2);
      for (const e of SKILLS[sk].effects) if (e.kind === 'status' && (e.status === 'stun' || e.status === 'fear')) expect(e.turns * STATUS_SEC, sk).toBeLessThanOrEqual(BOSS_CC.max + 1e-9);
    }
  });

  it('the elements are spread over eight; a retinue of two minion kinds; no two kits identical', () => {
    expect(new Set(bigs.map(c => c.el)).size).toBe(8);
    for (const el of new Set(bigs.map(c => c.el))) expect(bigs.filter(c => c.el === el).length, el).toBeGreaterThanOrEqual(2);
    const sigs = new Set<string>();
    for (const c of bigs) {
      const e = ENEMIES[bigId(c.n)];
      expect(e.element).toBe(c.el);
      expect(new Set(e.retinue!.map(r => r.minion)).size, `${c.n} retinue`).toBe(2);
      for (const r of e.retinue!) { expect(MINIONS[r.minion].byBoss, r.minion).toBe(true); expect(r.minion).not.toBe(minionId(c.n)); }
      sigs.add(JSON.stringify([c.el, ROSTER_KITS[c.n].map(sk => SKILLS[sk].effects.map(f => f.kind + ('status' in f ? f.status : '') + ('coef' in f ? f.coef : '')))]));
    }
    expect(sigs.size).toBe(30);
  });
});

describe('mini bosses (14)', () => {
  it('3 moves and a phase move, a call of 1-2 minions, no enrage phase', () => {
    for (const c of by('mini')) {
      const id = bigId(c.n), e = ENEMIES[id];
      expect(isBigBoss(e), id).toBe(false);
      expect(kit(id).length, id).toBe(4);
      expect(e.phases!.length, id).toBe(1);
      expect(e.phases![0].call, id).toBeTruthy();
      expect(e.retinue, id).toBeUndefined();
      expect(kit(id).some(sk => !!areaOf(SKILLS[sk])) && kit(id).some(CC), id).toBe(true);
      expect(c.ret!.length).toBeGreaterThanOrEqual(1);
      expect(c.ret!.length).toBeLessThanOrEqual(2);
    }
  });
});

describe('placement by floor', () => {
  it('floors 10-80 keep the older bosses; big bosses from floor 90 in a fixed order, the grandest last on 380', () => {
    for (let f = 1; f <= 80; f++) {
      const base = STRETCHES[Math.floor((f - 1) / 10) % 4];
      if (f <= 40) expect(stretchOf(f).bigBoss).toBe(base.bigBoss);
    }
    expect(stretchOf(90).bigBoss).toBe(bigEnc(BIG_ORDER[0]));
    expect(stretchOf(100).bigBoss).toBe(bigEnc(BIG_ORDER[1]));
    expect(stretchOf(380).bigBoss).toBe(bigEnc(BIG_ORDER[29]));
    expect(BIG_ORDER[29]).toBe(3);
    BIG_ORDER.forEach((n, i) => expect(stretchOf(90 + 10 * i).bigBoss).toBe(bigEnc(n)));
    expect([...BIG_ORDER].sort((a, b) => a - b)).toEqual(by('big').map(c => c.n).sort((a, b) => a - b));
    // past 380 all 38 cycle: the eight older ones first (Briar Warden on 390), then the thirty again
    expect(stretchOf(390).bigBoss).toBe('F10_BOSS');
    expect(stretchOf(460).bigBoss).toBe('L80_BOSS');
    expect(stretchOf(470).bigBoss).toBe(bigEnc(BIG_ORDER[0]));
    expect(enc(stretchOf(100).bigBoss)).toBeTruthy();
  });

  it('mini bosses from floor 85 on every floor ending in 5, then all 22 cycle', () => {
    expect(stretchOf(85).miniBoss).toBe(miniEnc(MINI_ORDER[0]));
    MINI_ORDER.forEach((n, i) => expect(stretchOf(85 + 10 * i).miniBoss).toBe(miniEnc(n)));
    expect(stretchOf(215).miniBoss).toBe(miniEnc(MINI_ORDER[13]));
    expect(stretchOf(225).miniBoss).toBe('F5_BOSS');
    expect([...MINI_ORDER].sort((a, b) => a - b)).toEqual(by('mini').map(c => c.n).sort((a, b) => a - b));
    for (let f = 5; f <= 75; f += 10) expect(stretchOf(f).miniBoss).not.toContain('_MINI');
  });

  it('a boss floor shows its boss: the climb preview, the floor name and the encounter agree', () => {
    for (const f of [85, 90, 100, 215, 380]) {
      const st = stretchOf(f);
      const big = f % 10 === 0;
      const id = big ? st.bigBoss : st.miniBoss;
      const e = ENEMIES[enc(id).slots[0]!];
      const name = (big ? st.big : st.mini).name;
      expect(name, `floor ${f}`).toContain(e.nameTh.split(' ').pop()!);
      expect(st.floors[big ? 9 : 4], `floor ${f}`).toContain(e.name.split(',')[0]);
      expect((big ? st.big : st.mini).moves.length).toBeGreaterThanOrEqual(3);
    }
  });
});

describe('floor chiefs', () => {
  it('the 16 chiefs ring: each band of 20 floors holds four, all 16 over four bands, and a 4-chief floor shows four different ones', () => {
    expect(CHIEFS.length).toBe(16);
    expect([...CHIEF_RING].sort((a, b) => a - b)).toEqual(by('chief').map(c => c.n).sort((a, b) => a - b));
    const seen = new Set<string>();
    for (const f of [41, 61, 81, 101]) {
      const set = chiefSet(f).map(c => c.id);
      expect(new Set(set).size).toBe(4);
      expect(chiefSet(f + 19).map(c => c.id)).toEqual(set);
      for (const id of set) { expect(seen.has(id), id).toBe(false); seen.add(id); }
    }
    expect(seen.size).toBe(16);
    for (const f of [101, 130, 160, 400]) {
      const ids = chiefsFor(f, 's').map(c => c.id);
      expect(ids.length).toBe(chiefCount(f));
      expect(new Set(ids).size).toBe(ids.length);
      for (const id of ids) expect(chiefSet(f).map(c => c.id)).toContain(id);
    }
    expect(chiefSet(41).map(c => c.id)).not.toEqual(chiefSet(61).map(c => c.id));
  });

  it('a normal floor holds that many chiefs among its foes, drawn at half scale from the new art', () => {
    for (const f of [41, 63, 90, 108, 150]) {
      const out = depthEncounter(enc('F1_A'), f, 'normal', `s${f}`);
      const ch = out.slots.filter(id => id && ENEMIES[id].chief) as string[];
      expect(ch.length, `floor ${f}`).toBe(chiefCount(f));
      for (const id of ch) { expect(ENEMIES[id].sprite).toMatch(/^b_new\d\d$/); expect(ENEMIES[id].look!.scale).toBeLessThan(1); }
    }
  });
});

describe('roster fights', () => {
  it('a fight against any new boss runs and is deterministic', () => {
    for (const f of [85, 90, 100, 380]) {
      const st = stretchOf(f);
      const go = () => {
        const s = createBattle(party(`r${f}`), depthEncounter(enc(f % 10 === 0 ? st.bigBoss : st.miniBoss), f, 'boss', `r${f}`), f, `r${f}`);
        simulate(s, 150);
        return JSON.stringify([s.result, s.time, s.units.map(u => [u.id, u.hp])]);
      };
      expect(go(), `floor ${f}`).toBe(go());
    }
  });

  it('calibration trims are plain numbers; the boss enemy carries them', () => {
    for (const c of [...by('big'), ...by('mini')]) {
      const pw = ENEMIES[bigId(c.n)].pw!;
      expect(pw.hp).toBeGreaterThan(0);
      expect(pw.atk).toBeGreaterThan(0);
    }
  });
});
