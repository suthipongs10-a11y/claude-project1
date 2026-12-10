/**
 * Skill-branch emblems: which painted emblem each skill-tree branch shows, and how it moves.
 *
 * Presentation only. The owner paints one emblem per branch look (art/vfx_src/branch/fx_branch_<key>.png ->
 * art/vfx_branch.py -> assets/vfx/branch/*.webp + branch.json). Every branch of core/skilltree.ts BRANCHES
 * (all roles, including the Summon / Hybrid ones authored for later families) maps to one key here, keyed by
 * branch id so the tuning tables in skilltree.ts stay untouched. The battle scene plays the emblem on top of
 * the family kit FX (BranchFx.ts) and the skill page shows it as the branch card icon (ui/skillUi.ts).
 *
 * No Phaser here: the tests and the DOM UI import this module directly.
 */
import manifest from '../../public/assets/vfx/branch/branch.json';
import { CLASSES, SKILLS, type SkillDef, type TargetShape } from '../core/data';
import { branchesAt, type Node, type TrackKey } from '../core/skilltree';

export const EMBLEM_KEYS = [
  'pierce', 'wound', 'spread', 'blood', 'exploit', 'execute', 'sunder', 'echo', 'shock',
  'bulwark', 'reflect', 'riposte', 'regen', 'fortress', 'ward', 'undying',
  'mend', 'cleanse', 'haste', 'energy', 'valor', 'aegis',
  'bind', 'silence', 'gather', 'blind', 'stagger', 'curse', 'doom', 'fear',
] as const;
export type EmblemKey = (typeof EMBLEM_KEYS)[number];

/** emblems listed by branch.json: { key: [w, h] } */
export const EMBLEM_SIZE = manifest as unknown as Partial<Record<EmblemKey, [number, number]>>;
export const emblemUrl = (k: EmblemKey) => `assets/vfx/branch/fx_branch_${k}.webp`;
export const emblemTex = (k: EmblemKey) => `branch_${k}`;
/** every emblem image to load: [texture key, url] */
export const EMBLEM_FILES: [string, string][] = (Object.keys(EMBLEM_SIZE) as EmblemKey[]).map(k => [emblemTex(k), emblemUrl(k)]);

/** branch id (core/skilltree.ts BRANCHES) -> emblem */
export const BRANCH_EMBLEM: Record<string, EmblemKey> = {
  // DPS
  pierce: 'pierce', spread: 'spread', blood: 'blood', exploit: 'exploit', execute: 'execute', breaker: 'sunder', echo: 'echo', shock: 'shock',
  // Tank
  bulwark: 'bulwark', mirror: 'reflect', riposte: 'riposte', regen: 'regen', fortress: 'fortress', wardall: 'ward', undying: 'undying', thorns: 'reflect',
  // Support
  overflow: 'mend', purify: 'cleanse', tempo: 'haste', battery: 'energy', regenfield: 'regen', aegis: 'aegis', warcry: 'valor', sanctum: 'fortress',
  // Control
  bindtight: 'bind', seal: 'silence', gather: 'gather', blind: 'blind', crush: 'stagger', curse: 'curse', doom: 'doom', terror: 'fear',
  // Summon / Hybrid (families to come)
  brute: 'fortress', fang: 'wound', linger: 'undying', leech: 'blood', stance: 'bulwark',
};

const SINGLE: TargetShape[] = ['enemy_front', 'enemy_any_lowest', 'enemy_back'];
/** branches whose behaviour (and so emblem) depends on the knight's own skill: `spread` on a single-target
 *  skill opens a burning wound instead of widening (skilltree.ts) */
const BRANCH_EMBLEM_ON: Record<string, (base: SkillDef) => EmblemKey | undefined> = {
  spread: b => (SINGLE.includes(b.target) ? 'wound' : undefined),
};

/** the emblem of branch `id` on the knight skill `base` (its plain class skill) */
export function emblemOf(id: string, base?: SkillDef): EmblemKey | undefined {
  return (base && BRANCH_EMBLEM_ON[id]?.(base)) || BRANCH_EMBLEM[id];
}

/**
 * How an emblem plays (world px, 640x360 arena; a unit is ~46 px tall).
 *   travel - flies / flashes along the attack (directional art points right; mirrored for leftward attacks)
 *   impact - bursts on the struck target          aura - on the caster or the allies the branch helps
 *   mark   - stamped on the afflicted enemy
 * `motion` picks the choreography in BranchFx.ts; `size` is the longest side; `dir` mirrors the art by the
 * attack direction (travel / impact / mark) or the unit's facing (aura).
 */
export type EmblemRole = 'travel' | 'impact' | 'aura' | 'mark';
export type EmblemMotion = 'fly' | 'drop' | 'double' | 'pop' | 'lock' | 'ring' | 'spin' | 'front' | 'dome' | 'rise' | 'pulse' | 'fall' | 'bloom' | 'slide'
  | 'squeeze' | 'stamp' | 'vortex' | 'drift' | 'flee';
export interface EmblemSpec { role: EmblemRole; motion: EmblemMotion; size: number; dir?: boolean; /** height above the feet (body ~22) */ at?: number }
export const EMBLEM_SPEC: Record<EmblemKey, EmblemSpec> = {
  pierce: { role: 'travel', motion: 'fly', size: 84, dir: true },
  spread: { role: 'travel', motion: 'fly', size: 84, dir: true },
  blood: { role: 'travel', motion: 'fly', size: 84, dir: true },
  riposte: { role: 'travel', motion: 'fly', size: 74, dir: true },
  execute: { role: 'travel', motion: 'drop', size: 84 },
  echo: { role: 'travel', motion: 'double', size: 90, dir: true },
  wound: { role: 'impact', motion: 'pop', size: 70, dir: true },
  sunder: { role: 'impact', motion: 'pop', size: 72, dir: true },
  shock: { role: 'impact', motion: 'ring', size: 91, at: 2 },
  stagger: { role: 'impact', motion: 'spin', size: 65, at: 34 },
  exploit: { role: 'impact', motion: 'lock', size: 67 },
  bulwark: { role: 'aura', motion: 'front', size: 67, dir: true },
  reflect: { role: 'aura', motion: 'front', size: 70, dir: true },
  fortress: { role: 'aura', motion: 'dome', size: 86 },
  regen: { role: 'aura', motion: 'rise', size: 84 },
  undying: { role: 'aura', motion: 'pulse', size: 60, dir: true },
  valor: { role: 'aura', motion: 'rise', size: 72 },
  haste: { role: 'aura', motion: 'pulse', size: 67, at: 34, dir: true },
  energy: { role: 'aura', motion: 'pulse', size: 65, dir: true },
  mend: { role: 'aura', motion: 'bloom', size: 65 },
  cleanse: { role: 'aura', motion: 'fall', size: 65, dir: true },
  aegis: { role: 'aura', motion: 'slide', size: 86, at: 12, dir: true },
  ward: { role: 'aura', motion: 'slide', size: 86, at: 40, dir: true },
  bind: { role: 'mark', motion: 'squeeze', size: 65 },
  silence: { role: 'mark', motion: 'stamp', size: 55, at: 30 },
  gather: { role: 'mark', motion: 'vortex', size: 70 },
  blind: { role: 'mark', motion: 'drift', size: 78, at: 38 },
  curse: { role: 'mark', motion: 'spin', size: 70 },
  doom: { role: 'mark', motion: 'stamp', size: 60, at: 30 },
  fear: { role: 'mark', motion: 'flee', size: 70, dir: true },
};

/** where an aura branch lands when its skill attacks: on the caster, or on the whole team */
export const AURA_TEAM = new Set(['fortress', 'wardall', 'thorns', 'overflow', 'purify', 'tempo', 'battery', 'regenfield', 'aegis', 'warcry', 'sanctum']);

export interface SkillEmblem { key: EmblemKey; branch: string; node: Node; spec: EmblemSpec }
/** the emblems of a knight's (resolved) skill, Lv3 pick first; none for a plain skill */
export function skillEmblems(classId: string, sk: SkillDef): SkillEmblem[] {
  const v = sk.variant;
  const c = CLASSES[classId];
  if (!v || !c || (!v.b3 && !v.b5)) return [];
  const t: TrackKey = c.skills[0] === sk.id ? 's' : 'u';
  const out: SkillEmblem[] = [];
  for (const node of [3, 5] as Node[]) {
    const b = node === 3 ? v.b3 : v.b5;
    if (!b) continue;
    const pair = branchesAt(classId, t, node);
    const id = pair?.[b === 'A' ? 0 : 1].key;
    const key = id ? emblemOf(id, SKILLS[sk.id]) : undefined;
    if (id && key && EMBLEM_SIZE[key]) out.push({ key, branch: id, node, spec: EMBLEM_SPEC[key] });
  }
  return out;
}
