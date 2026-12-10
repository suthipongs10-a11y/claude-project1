import { describe, expect, test } from 'vitest';
import { refineCost } from '../src/core/refine';
import { BASE_NAMES, type Item, type Quality, type Slot } from '../src/core/items';
import { autoFuseMats, enhanceReason, fuseMatCount, fuseReason, fuseScan, matMiss } from '../src/game/forgeHelp';
import { fusionBlock, fusionCandidates, newProfile, type Profile } from '../src/game/profile';
import manifest from '../src/ui/art-manifest.json';
import { ANVIL, FX, ITEM_ART, itemArtName, SMITH } from '../src/ui/forgeArt';
import { showTimes, strikesForPlus } from '../src/ui/forgeStage';

declare global { interface ImportMeta { glob(pattern: string): Record<string, () => Promise<unknown>> } }
/** the files really in public/ui-art (keys only; nothing is loaded) */
const DISK = Object.keys(import.meta.glob('../public/ui-art/*.webp')).map(k => k.replace(/^.*\//, '').replace(/\.webp$/, '')).sort();
const onDisk = (n: string) => DISK.includes(n);
const fileOf = (url: string) => url.replace(/^\/ui-art\//, '').replace(/\.webp$/, '');

describe('item icons', () => {
  test('every base item name has its own icon entry', () => {
    for (const b of BASE_NAMES) expect(ITEM_ART[b.name], b.name).toMatch(/^item_[a-z_]+$/);
  });
  test('every base item name resolves to an image that exists', () => {
    for (const b of BASE_NAMES) {
      const n = itemArtName(b);
      expect(onDisk(n), `${b.name} -> ${n}`).toBe(true);
    }
  });
  test('the manifest matches public/ui-art (run python3 art/item_pack.py --manifest after adding art)', () => {
    expect(DISK.length).toBeGreaterThan(40);
    expect([...manifest.files].sort()).toEqual(DISK);
  });
  test('forge stage art resolves to existing files', () => {
    for (const u of [SMITH.idle, SMITH.raise, SMITH.strike, ANVIL.src, FX.strike, FX.plus, FX.glow]) expect(onDisk(fileOf(u)), u).toBe(true);
    for (const a of [SMITH.impact, SMITH.raised, ANVIL.face]) { expect(a.x).toBeGreaterThan(0); expect(a.x).toBeLessThan(1); }
  });
});

// ------------------------------------------------------------------ fusion explanations
let uid = 0;
function mk(p: Profile, slot: Slot, tier: number, quality: Quality, plus = 0): Item {
  const it: Item = { id: `x${uid++}`, slot, kind: slot === 'main' ? 'sword' : undefined, name: 'ดาบเหล็กกล้า', tier, quality, base: { STR: 5 * tier }, affixes: [], plus };
  p.items.push(it);
  return it;
}

describe('fusion help (read-only, mirrors the rules)', () => {
  test('usable materials are exactly fusionCandidates; near misses fail exactly one rule', () => {
    const p = newProfile('forge-help');
    p.items = [];
    const m = mk(p, 'main', 2, 1, 2);
    const ok = mk(p, 'main', 2, 1);
    const worn = mk(p, 'main', 2, 1);
    p.roster[0].gear = { main: worn.id };
    const tier = mk(p, 'main', 1, 1);
    const qual = mk(p, 'main', 2, 2);
    const slot = mk(p, 'armor', 2, 1);
    mk(p, 'armor', 1, 0); // misses three rules: not listed
    const s = fuseScan(p, m.id);
    expect(s.ok.map(i => i.id)).toEqual(fusionCandidates(p, m.id).map(i => i.id));
    expect(s.ok.map(i => i.id)).toEqual([ok.id]);
    expect(s.near.map(n => n.it.id).sort()).toEqual([worn.id, tier.id, qual.id, slot.id].sort());
    expect(s.near.find(n => n.it.id === worn.id)!.why).toContain('สวมอยู่');
    expect(s.near.find(n => n.it.id === tier.id)!.why).toContain('Tier I');
    expect(s.near.find(n => n.it.id === qual.id)!.why).toContain('หายาก');
    expect(s.near.find(n => n.it.id === slot.id)!.why).toContain('เกราะ');
    expect(matMiss(p, m, ok)).toEqual([]);
    expect(fuseMatCount(p, m)).toBe(1);
    expect(fuseReason(p, m.id, [])).toBe('วัตถุดิบไม่พอ — มี 1/2 ชิ้น');
  });

  test('auto-pick: cheapest first, never equipped, lowest plus first; and the rules accept it', () => {
    const p = newProfile('forge-auto');
    p.items = [];
    p.res.gold = 1e6; p.res.ore = 1e4;
    const m = mk(p, 'main', 1, 0);
    const plus3 = mk(p, 'main', 1, 0, 3);
    const a = mk(p, 'main', 1, 0);
    const worn = mk(p, 'main', 1, 0);
    p.roster[0].gear = { main: worn.id };
    const b = mk(p, 'main', 1, 0, 1);
    const ids = autoFuseMats(p, m.id);
    expect(ids).toEqual([a.id, b.id]);
    expect(ids).not.toContain(worn.id);
    expect(ids).not.toContain(plus3.id);
    expect(fusionBlock(p, m.id, ids)).toBeUndefined();
    expect(fuseReason(p, m.id, ids)).toBeUndefined();
    // the +3 one is used only when nothing cheaper is left
    p.items = p.items.filter(i => i.id !== b.id);
    expect(autoFuseMats(p, m.id)).toEqual([a.id, plus3.id]);
  });

  test('price shortages are explained with the shortfall', () => {
    const p = newProfile('forge-short');
    p.items = [];
    const m = mk(p, 'main', 1, 0);
    mk(p, 'main', 1, 0); mk(p, 'main', 1, 0);
    p.res.gold = 100; p.res.ore = 0;
    expect(fuseReason(p, m.id, autoFuseMats(p, m.id))).toBe('Gold ไม่พอ — มี 100 ต้องการ 150 (ขาด 50)');
    const c = refineCost(m)!;
    expect(enhanceReason(p, m)).toBe(`Gold ไม่พอ — มี 100 ต้องการ ${c.gold} (ขาด ${c.gold - 100})`);
    m.plus = 10;
    expect(enhanceReason(p, m)).toBe('ตีบวกสูงสุดแล้ว (+10)');
  });
});

describe('forge show timeline', () => {
  test('strikes, reveal after the last blow, reduced motion is short', () => {
    expect([1, 2, 3, 4, 5].map(strikesForPlus)).toEqual([1, 2, 2, 3, 3]);
    const e = showTimes({ kind: 'enhance', strikes: 3 }, false);
    expect(e.impacts).toHaveLength(3);
    expect(e.reveal).toBeGreaterThan(e.impacts[2]);
    expect(e.end).toBeGreaterThan(e.reveal);
    const f = showTimes({ kind: 'fuse', strikes: 2 }, false);
    expect(f.impacts[0]).toBeGreaterThan(f.flyEnd);
    const r = showTimes({ kind: 'fuse', strikes: 2 }, true);
    expect(r.impacts).toEqual([]);
    expect(r.end).toBeLessThanOrEqual(1200);
  });
});
