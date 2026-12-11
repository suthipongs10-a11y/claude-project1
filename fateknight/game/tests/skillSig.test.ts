/**
 * Skill signatures (scenes/sig/, presentation only): the rules that keep 180 knights' skills from looking alike.
 *   - every knight has an emblem, and every pair of emblems is apart by a pixel-difference threshold (the closest
 *     pairs are printed so lookalikes can be fixed by eye)
 *   - inside a family no two skills share a (travel, hit) pair
 *   - a knight's two skills differ in travel, in hit and in rhythm
 *   - a bow never cuts slash arcs, a heal never shatters
 *   - the battle core never imports any of it
 * The distribution of shapes is printed (`npx vitest run tests/skillSig.test.ts`).
 */
import { describe, expect, it } from 'vitest';
import { CLASSES, SKILLS } from '../src/core/data';
import { EMBLEMS, MOTIFS, emblemOps } from '../src/scenes/sig/emblems';
import { pieceDiff, rasterise } from '../src/scenes/sig/geo';
import { FAMILY_KNIGHTS, HITS, KNIGHT_SIG, RHYTHMS, SKILL_SIG, sigKind, TRAVELS } from '../src/scenes/sig/table';

/** emblems are compared at the size they are seen in a fight (about 24 px), as luminance x alpha */
const SIZE = 24;
/** two emblems closer than this (summed pixel difference / ink) read as the same glyph */
export const EMBLEM_MIN_DIFF = 0.33;

describe('skill signatures', () => {
  const ids = Object.keys(CLASSES);

  it('every knight and every knight skill has a signature', () => {
    expect(ids.length).toBe(180);
    for (const id of ids) {
      expect(EMBLEMS[id], id).toBeDefined();
      expect(MOTIFS[EMBLEMS[id][0]], `${id} motif ${EMBLEMS[id][0]}`).toBeDefined();
      expect(KNIGHT_SIG[id], id).toBeDefined();
      for (const s of CLASSES[id].skills) expect(SKILL_SIG[s], s).toBeDefined();
    }
    expect(Object.keys(SKILL_SIG).length).toBe(360);
  });

  it('emblems: one motif per knight, every pair visibly apart', () => {
    const motifs = ids.map(id => EMBLEMS[id][0]);
    expect(new Set(motifs).size).toBe(180);
    const bmp = ids.map(id => rasterise(emblemOps(...EMBLEMS[id]), SIZE, SIZE, 3));
    const pairs: [number, string, string][] = [];
    for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) pairs.push([pieceDiff(bmp[i], bmp[j]), ids[i], ids[j]]);
    pairs.sort((a, b) => a[0] - b[0]);
    console.log('closest emblem pairs:\n' + pairs.slice(0, 12).map(([d, a, b]) => `  ${d.toFixed(3)}  ${a} ${EMBLEMS[a].join('/')}  ~  ${b} ${EMBLEMS[b].join('/')}`).join('\n'));
    for (const [d, a, b] of pairs) expect(d, `${a} ${EMBLEMS[a]} vs ${b} ${EMBLEMS[b]}`).toBeGreaterThanOrEqual(EMBLEM_MIN_DIFF);
  });

  it('inside a family no two skills share a (travel, hit) pair; a knight\'s two skills differ in travel, hit and rhythm', () => {
    for (const [fam, ks] of Object.entries(FAMILY_KNIGHTS)) {
      const seen = new Map<string, string>();
      for (const id of ks) {
        const [a, b] = CLASSES[id].skills.map(s => SKILL_SIG[s]);
        expect(a.travel, `${id} travel`).not.toBe(b.travel);
        expect(a.hit, `${id} hit`).not.toBe(b.hit);
        expect(a.rhythm, `${id} rhythm`).not.toBe(b.rhythm);
        for (const s of CLASSES[id].skills) {
          const k = `${SKILL_SIG[s].travel}|${SKILL_SIG[s].hit}`;
          expect(seen.get(k), `${fam}: ${s} repeats ${k} of ${seen.get(k)}`).toBeUndefined();
          seen.set(k, s);
        }
      }
    }
  });

  it('the shapes fit the weapon and the effect', () => {
    for (const c of Object.values(CLASSES)) for (const s of c.skills) {
      const sig = SKILL_SIG[s], sk = SKILLS[s], kind = sigKind(sk);
      if (/\b(bow|crossbow|longbow|ballista)\b/i.test(c.name) && kind === 'attack') expect(['arc', 'dash'], `${s} ${c.name}`).not.toContain(sig.travel);
      if (kind !== 'attack') expect(['shards', 'cross', 'multi', 'spikes', 'cone'], `${s} support`).not.toContain(sig.hit);
      if (kind !== 'attack') expect(['arc', 'thrust', 'arrow', 'dash', 'throw'], `${s} support`).not.toContain(sig.travel);
    }
  });

  it('accents: every knight of a family has its own shade', () => {
    for (const ks of Object.values(FAMILY_KNIGHTS)) {
      const a = ks.map(id => KNIGHT_SIG[id].accent.join(','));
      expect(new Set(a).size).toBe(ks.length);
    }
  });

  it('distribution of shapes (printed)', () => {
    const count = <T extends string>(all: readonly T[], f: (s: (typeof SKILL_SIG)[string]) => T) => {
      const m = new Map<T, number>(all.map(x => [x, 0]));
      for (const s of Object.values(SKILL_SIG)) m.set(f(s), (m.get(f(s)) ?? 0) + 1);
      return [...m.entries()].map(([k, v]) => `${k} ${v}`).join(', ');
    };
    const pairs = new Set(Object.values(SKILL_SIG).map(s => `${s.travel}|${s.hit}`));
    console.log(`travel: ${count(TRAVELS, s => s.travel)}\nhit: ${count(HITS, s => s.hit)}\nrhythm: ${count(RHYTHMS, s => s.rhythm)}\ndistinct (travel, hit) pairs: ${pairs.size} of 360 skills`);
    for (const t of TRAVELS) expect(Object.values(SKILL_SIG).some(s => s.travel === t), t).toBe(true);
    for (const h of HITS) expect(Object.values(SKILL_SIG).some(s => s.hit === h), h).toBe(true);
  });

  it('the battle core never reads the signatures', () => {
    const files = (import.meta as unknown as { glob: (p: string, o: object) => Record<string, string> })
      .glob('../src/core/**/*.ts', { query: '?raw', import: 'default', eager: true });
    expect(Object.keys(files).length).toBeGreaterThan(10);
    for (const [f, src] of Object.entries(files)) expect(/scenes\/sig|SigFx|SKILL_SIG/.test(src), f).toBe(false);
  });
});
