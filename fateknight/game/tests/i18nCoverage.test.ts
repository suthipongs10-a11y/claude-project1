// English mode: the text core builds from parts (skill effect lines, branch names, class guides) must come out of
// tr() without Thai letters. The language is read once at import, so it is set before the module loads.
import { expect, test, vi } from 'vitest';
import en from '../src/i18n/en.json';

vi.hoisted(() => { (globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => (k === 'fk_lang' ? 'en' : null), setItem() {} }; });


const THAI = /[\u0E00-\u0E3E\u0E40-\u0E7F]/;

test('skill lines, branch names and class guides leave no Thai in English', async () => {
  const { setDict, tr } = await import('../src/i18n');
  setDict({ ...(en as Record<string, string>) });
  // the guide's tables are built when it loads, so it loads after the dictionary (as in the game: main.ts, then boot.ts)
  const { CLASSES } = await import('../src/core/data');
  const { classGuide } = await import('../src/core/guide');
  const { branchesAt, hasTree } = await import('../src/core/skilltree');
  const left = new Set<string>();
  const see = (s: string | undefined) => { if (s && THAI.test(tr(s))) left.add(`${s} => ${tr(s)}`); };
  for (const id of Object.keys(CLASSES)) {
    const g = classGuide(id);
    [g.roleTh, g.roleDesc, g.position, ...g.gear, ...g.pvp, g.synergy?.name].forEach(see);
    g.fate.forEach(f => { see(f.name); see(f.why); });
    g.synergy?.tiers.forEach(t => see(t.text));
    for (const sk of g.skills) { see(sk.target); sk.lines.forEach(see); }
    if (hasTree(id)) for (const t of ['s', 'u'] as const) for (const n of [3, 5] as const) for (const b of branchesAt(id, t, n) ?? []) { see(b.nameTh); see(b.desc); }
  }
  expect([...left]).toEqual([]);
});
