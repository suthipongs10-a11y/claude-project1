/**
 * Skill signatures (presentation only, never read by core/): every knight skill gets a look composed of five layers,
 * so knights of one family no longer look alike.
 *   1. emblem  - the knight's own glyph (emblems.ts): in its cast circle, in its hits, large in its ultimate
 *   2. travel  - how the skill reaches its target (14 shapes)
 *   3. hit     - what lands on the target (13 shapes, support ones included)
 *   4. accent  - a two-tone sub-shade of the family palette, its own within the family
 *   5. rhythm  - single, double beat, triple flurry, delayed drop
 *
 * The (travel, hit, rhythm) of each of the 360 skills is assigned here automatically and deterministically from the
 * knight's weapon / class name, role, family, the skill's name, target and effect kinds (a bow gets arrows, a heal gets
 * rays, a guard gets a shield face), under the rules tests/skillSig.test.ts holds:
 *   - inside a family no two skills share a (travel, hit) pair
 *   - a knight's two skills differ in travel, in hit and in rhythm
 *   - the emblem is unique across the game (pixel distance, emblems.ts)
 * One skill's look is changed by an entry in SIG_OVERRIDES (it is kept as written; the rest fill in around it).
 */
import { CLASSES, SKILLS, type ClassDef, type SkillDef } from '../../core/data';
import { KIT_FAMILIES, KIT_PAL, type KitFamily } from '../kitPal';

export const TRAVELS = ['arc', 'thrust', 'arrow', 'orb', 'beam', 'wave', 'chain', 'rain', 'disc', 'twin', 'dash', 'throw', 'spiral', 'bolt'] as const;
export const HITS = ['star', 'cross', 'pillar', 'ring', 'shards', 'spikes', 'drop', 'implode', 'stamp', 'petals', 'cone', 'multi', 'aegis'] as const;
export const RHYTHMS = ['single', 'double', 'triple', 'delayed'] as const;
export type Travel = (typeof TRAVELS)[number];
export type Hit = (typeof HITS)[number];
export type Rhythm = (typeof RHYTHMS)[number];

export interface SkillSig { travel: Travel; hit: Hit; rhythm: Rhythm }
export interface KnightSig { classId: string; family: KitFamily; /** accent pair: main, second */ accent: [number, number] }

/**
 * Hand overrides: skill id -> any of its layers. Used as written, before the automatic pass, and the automatic pass
 * then works around them (so the rules still hold). Keep this short: the automatic pass should get most skills right.
 */
export const SIG_OVERRIDES: Record<string, Partial<SkillSig>> = {
  SK_SWORD_01: { travel: 'arc', hit: 'cross' },
  SK_DUAL_01: { travel: 'twin', hit: 'multi', rhythm: 'double' },
  SK_BOW_01: { travel: 'arrow', hit: 'star' },
  SK_BOW_U: { travel: 'rain' },
  SK_JAV_01: { travel: 'throw' },
  SK_CHAIN_01: { travel: 'chain', hit: 'implode' },
  SK_HOLY_01: { travel: 'beam', hit: 'pillar' },
  SK_SERAPH_01: { travel: 'rain', hit: 'petals' },
  SK_AEGIS_01: { travel: 'wave', hit: 'aegis' },
  SK_ARC_U: { travel: 'rain', hit: 'drop' },
  SK_ASTRAL_U: { travel: 'rain' },
  SK_HEAVEN_U: { travel: 'rain', hit: 'multi' },
  SK_STAR_U: { travel: 'rain', hit: 'star' },
  SK_VOLT_01: { travel: 'bolt' },
  SK_GALE_01: { travel: 'bolt', hit: 'multi' },
  SK_THUNDER_01: { travel: 'bolt' },
  SK_LOTUS_01: { hit: 'petals' },
  SK_WEB_01: { travel: 'chain' },
  SK_CLOCK_01: { travel: 'disc' },
  SK_GALAXY_01: { travel: 'spiral' },
  SK_DRAKE_U: { travel: 'beam' },
  SK_FROST_01: { travel: 'beam', hit: 'shards' },
  SK_ABYSS_01: { travel: 'beam', hit: 'implode' },
  SK_ICEBIND_01: { hit: 'shards' },
  SK_GRAV_U: { hit: 'implode' },
  SK_HOLE_U: { hit: 'implode' },
};

// ------------------------------------------------------------------ the knight layer: family + accent
const fam = (c: ClassDef): KitFamily => ((KIT_FAMILIES as readonly string[]).includes(c.family) ? c.family as KitFamily : 'arcane');
/** knights of a family in data order */
export const FAMILY_KNIGHTS: Record<string, string[]> = {};
for (const c of Object.values(CLASSES)) (FAMILY_KNIGHTS[fam(c)] ??= []).push(c.id);

function hsl(c: number): [number, number, number] {
  const r = ((c >> 16) & 255) / 255, g = ((c >> 8) & 255) / 255, b = (c & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  if (mx === mn) return [0, 0, l];
  const d = mx - mn, s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  const h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}
function rgb(h: number, s: number, l: number): number {
  h = ((h % 360) + 360) % 360;
  const k = (n: number) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const f = (n: number) => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1))));
  return (f(0) << 16) | (f(8) << 8) | f(4);
}
/** hue shift / lightness steps for the n-th knight of a family: every knight its own shade, all near the family colour */
const STEPS: [number, number][] = [[0, 0], [-22, 0.06], [22, -0.04], [-12, -0.1], [12, 0.12], [-34, -0.02], [34, 0.06], [-6, 0.18], [6, -0.16], [-44, 0.1], [44, -0.08]];
function accentOf(f: KitFamily, i: number): [number, number] {
  const pal = KIT_PAL[f], [dh, dl] = STEPS[i % STEPS.length];
  const [h, s, l] = hsl(pal.a), [h2, s2, l2] = hsl(pal.b);
  // near-greys (martial steel, holy white) shift by lightness and take a cool / warm cast instead of a hue
  const grey = s < 0.25 || l > 0.85;
  const a = grey ? rgb(h + dh * 4, Math.max(0.25, s + 0.25), Math.min(0.82, Math.max(0.55, l - 0.12 + dl))) : rgb(h + dh, Math.min(1, s + 0.05), Math.min(0.74, Math.max(0.55, l + dl)));
  const b = rgb(h2 - dh * 0.8, Math.min(1, s2 + 0.05), Math.min(0.8, Math.max(0.45, l2 - dl * 0.5)));
  return [a, b];
}

/**
 * Hand-picked accents where the knight's element says its colour louder than the family palette does (the elemental
 * family's palette is one warm hue; frost, tide, storm and nature knights read wrong in it). Main + second tone.
 */
export const ACCENT_OVERRIDES: Record<string, [number, number]> = {
  K051: [0xff7a2a, 0xffd060], // flame
  K052: [0x7fd4ff, 0xd8f4ff], // frost
  K053: [0x3aa8ff, 0x8ff0e0], // tide
  K054: [0x9ab8ff, 0xe0f0ff], // storm
  K055: [0xffe04a, 0xfff6b0], // thunder
  K056: [0xc8904a, 0xf0d098], // earth
  K057: [0x6ae070, 0xd8ff9a], // nature
  K058: [0xff4a2a, 0xffa040], // magma
  K059: [0xc890ff, 0xf0d8ff], // crystal
  K060: [0xe8b860, 0xfff0c0], // sand
  // knights whose name says an element the family palette does not have
  K085: [0x8fd8ff, 0xe0f6ff], // frost dragon
  K087: [0x9a6cff, 0xd8b8ff], // abyss dragon
  K135: [0x5fd49a, 0xc0f0d0], // jade
  K151: [0xffc040, 0xfff0a0], // solar
};

export const KNIGHT_SIG: Record<string, KnightSig> = {};
for (const [f, ids] of Object.entries(FAMILY_KNIGHTS)) ids.forEach((id, i) => { KNIGHT_SIG[id] = { classId: id, family: f as KitFamily, accent: ACCENT_OVERRIDES[id] ?? accentOf(f as KitFamily, i) }; });

// ------------------------------------------------------------------ the skill layers: scoring
type Score<T extends string> = Partial<Record<T, number>>;
const has = (s: string, ...w: string[]) => w.some(x => new RegExp(`\\b${x}`, 'i').test(s));

/** what kind of skill it is for the look: attack on foes, support on allies, a self stance, a summon */
export type SigKind = 'attack' | 'support' | 'self' | 'summon';
export function sigKind(sk: SkillDef): SigKind {
  if (sk.effects.some(e => e.kind === 'summon') && !sk.effects.some(e => e.kind === 'damage')) return 'summon';
  if (sk.target === 'self') return 'self';
  if (sk.target.startsWith('ally')) return 'support';
  return 'attack';
}

/** travel shapes a skill may use, scored (higher = fits better); unlisted shapes are not allowed */
function travelScore(c: ClassDef, sk: SkillDef): Score<Travel> {
  const kind = sigKind(sk), n = `${c.name} ${sk.name}`, ult = !!sk.ultimate, ranged = c.range === 'ranged';
  const s: Score<Travel> = {};
  const add = (t: Travel, v: number) => { s[t] = (s[t] ?? 0) + v; };
  if (kind === 'support' || kind === 'self' || kind === 'summon') {
    for (const t of ['beam', 'orb', 'spiral', 'rain', 'wave', 'twin', 'disc', 'chain', 'bolt'] as Travel[]) add(t, 1);
    if (kind === 'self') { add('spiral', 2); add('wave', 2); add('disc', 1); add('rain', -0.5); add('beam', -2); add('twin', -1); }
    if (kind === 'summon') { add('spiral', 2); add('chain', 1); add('orb', 1); }
    if (sk.effects.some(e => e.kind === 'heal')) { add('beam', 2); add('rain', 1.5); add('orb', 1); }
    if (sk.effects.some(e => e.kind === 'barrier' || (e.kind === 'buff' && e.buff === 'guard'))) { add('wave', 2); add('disc', 1); }
    if (sk.effects.some(e => e.kind === 'haste' || e.kind === 'energy')) { add('bolt', 2); add('spiral', 1.5); add('disc', 1); }
    if (sk.target === 'ally_all') { add('rain', 1); add('wave', 1); }
    if (has(n, 'chrono', 'time', 'clock', 'glass', 'eternal', 'infinit', 'loop')) { add('spiral', 2); add('disc', 2); }
    if (has(n, 'wing', 'seraph', 'feather', 'sky', 'pegasus', 'choir', 'heaven')) { add('rain', 2); }
    if (has(n, 'chain', 'link', 'bond', 'thread', 'soul')) { add('chain', 2.5); }
    if (has(n, 'banner', 'command', 'roar', 'song', 'march', 'shogun', 'war')) { add('wave', 2); add('bolt', 1); }
    if (has(n, 'lotus', 'bloom', 'root', 'genesis', 'nature')) { add('spiral', 1.5); add('rain', 1); }
    return s;
  }
  // attacks
  const melee = !ranged && c.range === 'melee';
  if (melee) { add('arc', 2); add('thrust', 1.5); add('dash', 1.5); add('wave', 1); add('throw', 0.5); add('twin', 0.5); add('chain', 0.3); add('bolt', 0.3); add('spiral', 0.3); add('disc', 0.3); add('orb', 0.2); add('beam', 0.2); add('rain', 0.2); }
  else { add('orb', 2); add('beam', 1.5); add('arrow', 1); add('twin', 1); add('spiral', 1); add('bolt', 0.8); add('rain', 0.8); add('disc', 0.6); add('throw', 0.4); add('chain', 0.4); add('wave', 0.4); }
  if (sk.fx === 'rune' || sk.fx === 'holy' || sk.fx === 'dark') { add('orb', 1); add('beam', 1); add('spiral', 1); add('arc', -0.5); }
  if (sk.anim === 'cast') { add('orb', 1.2); add('beam', 1); add('spiral', 1); add('rain', 0.8); add('arc', -1); add('dash', -1); }
  if (sk.anim === 'leap') { add('dash', 1); add('arc', 0.6); }
  if (sk.anim === 'combo' || sk.effects.filter(e => e.kind === 'damage').length >= 2) { add('twin', 1.5); add('arc', 0.5); }
  if (sk.target === 'enemy_all' || sk.target === 'enemy_cone') { add('wave', 1.2); add('rain', 1.2); add('arc', 0.5); add('bolt', 0.4); }
  if (sk.target === 'enemy_line2') { add('thrust', 1.5); add('beam', 1.5); add('dash', 1); }
  if (sk.target === 'enemy_back' || sk.target === 'enemy_any_lowest') { add('dash', 0.8); add('throw', 0.8); add('arrow', 0.5); }
  if (ult) { add('rain', 0.8); add('wave', 0.5); add('beam', 0.5); }
  if (sk.effects.some(e => e.kind === 'pull')) { add('chain', 3); }
  // weapons and themes (class name + skill name)
  if (has(n, 'bow', 'archer', 'arrow', 'shot', 'volley', 'skypiercer', 'bolt\\b', 'ballista', 'siege')) { add('arrow', 4); add('arc', -4); add('dash', -3); }
  if (has(n, 'volley', 'rain', 'barrage', 'fall', 'meteor', 'storm', 'swords\\b', 'crows', 'talon storm')) add('rain', 3);
  if (has(n, 'javelin', 'throw', 'spear rain')) { add('throw', 3); add('arc', -3); }
  if (has(n, 'gun', 'bullet', 'cannon', 'bombard', 'blast', 'flask', 'alchem')) { add('orb', 3); add('arc', -3); }
  if (has(n, 'chain', 'flail', 'hook', 'shackle', 'string', 'marionette', 'coil', 'web', 'whip')) add('chain', 3);
  if (has(n, 'lance', 'pierce', 'thrust', 'spear', 'null lance', 'plasma lance', 'stormlance')) { add('thrust', 3); }
  if (has(n, 'sword', 'blade', 'cleave', 'cut', 'slash', 'iai', 'sever', 'edge', 'reav', 'harvest', 'reap', 'katana', 'cleaver', 'scythe')) add('arc', 2.5);
  if (has(n, 'dual', 'twin', 'fang', 'fist', 'combo', 'palm', 'claw', 'pack')) add('twin', 2.5);
  if (has(n, 'charge', 'rush', 'dive', 'pounce', 'blink', 'step', 'flash', 'stampede', 'trample', 'hooves', 'cavalry', 'cavalier', 'chariot', 'raptor', 'gryphon', 'comet', 'shadowstep', 'headless')) { add('dash', 3); }
  if (has(n, 'axe', 'hammer', 'quake', 'earth', 'crush', 'smash', 'fault', 'tidal', 'wave', 'tide', 'sweep', 'magma', 'stomp')) add('wave', 2.5);
  if (has(n, 'thunder', 'volt', 'storm', 'gale', 'lightning', 'shock', 'tempest')) add('bolt', 3);
  if (has(n, 'gear', 'clock', 'disc', 'saw', 'wheel', 'shuriken', 'spiral', 'galaxy', 'cyber', 'data')) add('disc', 2.5);
  if (has(n, 'ray', 'beam', 'light', 'radian', 'lance', 'plasma', 'breath', 'astral', 'laser', 'solar')) add('beam', 2.5);
  if (has(n, 'arcane', 'spell', 'rune', 'mana', 'void', 'rift', 'dimension', 'soul', 'spirit', 'wraith', 'ghost', 'drain', 'quantum', 'smoke', 'nebula')) { add('orb', 1.5); add('spiral', 1.5); }
  if (has(n, 'venom', 'sting', 'scorpion', 'poison', 'toxic', 'serpent')) add('thrust', 1.5);
  return s;
}

/** hit shapes a skill may use, scored */
function hitScore(c: ClassDef, sk: SkillDef): Score<Hit> {
  const kind = sigKind(sk), n = `${c.name} ${sk.name}`, ult = !!sk.ultimate;
  const s: Score<Hit> = {};
  const add = (h: Hit, v: number) => { s[h] = (s[h] ?? 0) + v; };
  const fx = (k: string) => sk.effects.some(e => e.kind === k);
  const status = (...ids: string[]) => sk.effects.some(e => e.kind === 'status' && ids.includes(e.status));
  const buff = (...ids: string[]) => sk.effects.some(e => e.kind === 'buff' && ids.includes(e.buff));
  if (kind !== 'attack') {
    for (const h of ['aegis', 'ring', 'pillar', 'petals', 'stamp', 'star', 'drop', 'implode'] as Hit[]) add(h, 0.5);
    if (fx('heal')) { add('pillar', 2.5); add('petals', 2); add('star', 1); add('ring', 0.5); }
    if (fx('barrier') || buff('guard', 'shelter', 'reflect', 'crystal', 'vigil')) { add('aegis', 3); add('ring', 2); add('stamp', 0.5); }
    if (buff('undying', 'ward', 'phase')) { add('stamp', 2); add('ring', 1); add('aegis', 1); }
    if (buff('atk', 'regen', 'riposte')) { add('pillar', 1.5); add('star', 1.5); add('drop', 1); }
    if (fx('cleanse')) { add('pillar', 1); add('petals', 1); }
    if (fx('haste') || fx('energy')) { add('star', 2); add('implode', 1); }
    if (fx('taunt')) { add('ring', 1.5); add('aegis', 1); }
    if (kind === 'summon') { add('stamp', 2); add('implode', 2); add('pillar', 1); }
    if (has(n, 'lotus', 'bloom', 'petal', 'wing', 'seraph', 'feather', 'choir', 'pegasus', 'phoenix', 'genesis', 'nature', 'root')) add('petals', 2.5);
    if (has(n, 'shield', 'wall', 'bulwark', 'guard', 'aegis', 'fortress', 'tower', 'citadel', 'shell', 'armor', 'frame', 'scales', 'hide')) add('aegis', 2);
    if (has(n, 'oath', 'vow', 'decree', 'standard', 'banner', 'royal', 'crown', 'imperial', 'sovereign', 'thread', 'fate')) add('stamp', 2);
    if (has(n, 'dawn', 'sun', 'light', 'holy', 'sacred', 'saint', 'heaven', 'moon')) add('pillar', 1.5);
    return s;
  }
  add('star', 1); add('cross', 0.6); add('shards', 0.5); add('ring', 0.4); add('cone', 0.4); add('pillar', 0.3); add('spikes', 0.3); add('implode', 0.2); add('stamp', 0.2); add('drop', 0.3); add('multi', 0.3); add('petals', 0.1);
  if (sk.effects.filter(e => e.kind === 'damage').length >= 2) add('multi', 3);
  if (fx('stagger')) { add('cone', 2); add('shards', 1.5); add('star', 0.5); }
  if (fx('pull')) add('implode', 3.5);
  if (fx('strip') || status('sunder')) add('shards', 3);
  if (status('stun')) { add('stamp', 1.5); add('star', 1.5); add('drop', 1); }
  if (status('slow')) { add('ring', 2); add('implode', 1); }
  if (status('silence', 'doom', 'curse', 'mark', 'fear', 'blind', 'rot')) { add('stamp', 2.5); add('cross', 0.5); }
  if (status('mark')) add('cross', 1.5);
  if (status('burn')) { add('pillar', 2); add('star', 1); }
  if (status('poison')) { add('petals', 1.5); add('spikes', 1); }
  if (status('weaken')) { add('implode', 1); add('stamp', 0.5); }
  if (sk.target === 'enemy_cone') { add('cone', 1.5); add('spikes', 0.8); }
  if (sk.target === 'enemy_all') { add('pillar', 1); add('spikes', 1); add('drop', 0.8); add('ring', 0.5); }
  if (ult) { add('drop', 1.5); add('pillar', 1); add('stamp', 1); add('implode', 0.5); }
  if (has(n, 'cleave', 'cut', 'slash', 'blade', 'sever', 'edge', 'iai', 'reav', 'cleaver', 'execution', 'finisher', 'behead')) { add('cross', 2.5); }
  if (has(n, 'fist', 'palm', 'thousand', 'flurry', 'frenzy', 'fang', 'tempest', 'swords', 'hydra', 'pack')) add('multi', 2);
  if (has(n, 'quake', 'earth', 'root', 'thorn', 'bone', 'fault', 'magma', 'eruption', 'trample', 'stampede', 'spike', 'grave', 'buried', 'mountain')) add('spikes', 3);
  if (has(n, 'frost', 'ice', 'glacial', 'crystal', 'prism', 'shatter', 'sunder', 'break', 'crash', 'chaos', 'shattered')) add('shards', 2.5);
  if (has(n, 'meteor', 'fall', 'hammer', 'crush', 'smash', 'doom', 'judgment', 'verdict', 'god', 'deicide', 'heaven', 'anvil', 'bombard', 'cannon')) add('drop', 2.5);
  if (has(n, 'gravity', 'singular', 'black hole', 'horizon', 'void', 'abyss', 'collapse', 'drain', 'soul', 'maw', 'rift', 'null')) add('implode', 2.5);
  if (has(n, 'seal', 'sigil', 'mark', 'brand', 'hex', 'curse', 'decree', 'law', 'order', 'checkmate', 'read the field', 'knell', 'bell')) add('stamp', 2.5);
  if (has(n, 'holy', 'light', 'ray', 'radian', 'sun', 'solar', 'flare', 'crusade', 'inferno', 'ember', 'fire', 'flame', 'burn', 'boiler', 'pillar')) add('pillar', 2);
  if (has(n, 'blast', 'roar', 'howl', 'shock', 'thunder', 'storm', 'gale', 'charge', 'piston', 'boiler', 'horn', 'sweep', 'wave')) add('cone', 2);
  if (has(n, 'bloom', 'petal', 'lotus', 'flower', 'venom', 'toxic', 'sting', 'mist', 'sand', 'crow', 'raven', 'feather', 'talon')) add('petals', 2.5);
  if (has(n, 'star', 'astral', 'comet', 'nova', 'spark', 'bolt', 'shot', 'arrow', 'bullet')) add('star', 1.5);
  if (has(n, 'ring', 'ripple', 'tide', 'echo', 'pulse', 'web', 'net', 'time', 'stop', 'clock', 'gear')) add('ring', 2);
  return s;
}

function rhythmScore(sk: SkillDef, t: Travel, h: Hit): Score<Rhythm> {
  const d = sk.effects.filter(e => e.kind === 'damage').length, kind = sigKind(sk);
  const s: Score<Rhythm> = { single: 1, double: 0.8, triple: 0.6, delayed: 0.8 };
  if (d === 2) s.double! += 3;
  if (d >= 3) s.triple! += 4;
  if (sk.ultimate) s.delayed! += 0.8;
  if (kind !== 'attack') { s.single! += 0.5; s.double! += 0.3; s.triple! -= 0.2; }
  if (sk.effects.some(e => e.kind === 'stagger' || (e.kind === 'status' && e.status === 'stun'))) s.delayed! += 0.8;
  if (sk.anim === 'combo') s.double! += 1.5;
  // the shapes have a beat of their own
  if (t === 'twin' || t === 'bolt' || h === 'cross') s.double! += 1.2;
  if (t === 'rain' || h === 'multi' || h === 'petals' || t === 'disc') s.triple! += 1.2;
  if (h === 'drop' || h === 'stamp' || h === 'implode' || h === 'pillar') s.delayed! += 1.2;
  if (t === 'thrust' || t === 'beam' || h === 'aegis' || h === 'ring') s.single! += 1;
  return s;
}

// ------------------------------------------------------------------ the assignment
const sorted = <T extends string>(s: Score<T>): [T, number][] => (Object.entries(s) as [T, number][]).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));

function assign(): Record<string, SkillSig> {
  const out: Record<string, SkillSig> = {};
  for (const ids of Object.values(FAMILY_KNIGHTS)) {
    const pairs = new Set<string>();
    const tUse = new Map<Travel, number>(), hUse = new Map<Hit, number>(), rUse = new Map<Rhythm, number>();
    // overrides first (they claim their pairs)
    const fixed = new Map<string, Partial<SkillSig>>();
    for (const id of ids) for (const s of CLASSES[id].skills) if (SIG_OVERRIDES[s]) fixed.set(s, SIG_OVERRIDES[s]);
    // a fully written override owns its pair before anyone else picks
    const reserved = new Map<string, string>();
    for (const [sid, o] of fixed) if (o.travel && o.hit) reserved.set(`${o.travel}|${o.hit}`, sid);
    for (const id of ids) {
      const c = CLASSES[id];
      let first: SkillSig | undefined;
      // the skill with an override goes first, so its knight-mate works around it
      const order = [...c.skills].sort((a, b) => Number(!!fixed.get(b)) - Number(!!fixed.get(a)));
      for (const sid of order) {
        const sk = SKILLS[sid], o = fixed.get(sid) ?? {};
        const ts = o.travel ? [[o.travel, 99] as [Travel, number]] : sorted(travelScore(c, sk)).filter(([, v]) => v > 0);
        const hs = o.hit ? [[o.hit, 99] as [Hit, number]] : sorted(hitScore(c, sk)).filter(([, v]) => v > 0);
        let best: [Travel, Hit, number] | undefined;
        for (const [t, tv] of ts) for (const [h, hv] of hs) {
          if (pairs.has(`${t}|${h}`) || (reserved.get(`${t}|${h}`) ?? sid) !== sid) continue;
          if (first && (first.travel === t || first.hit === h)) continue;
          // spread: a shape the family already uses a lot costs a little, so ten knights do not all throw orbs
          const v = tv + hv - 0.9 * (tUse.get(t) ?? 0) - 0.7 * (hUse.get(h) ?? 0);
          if (!best || v > best[2]) best = [t, h, v];
        }
        if (!best) throw new Error(`skill signatures: no free (travel, hit) for ${sid}`);
        const rsc = rhythmScore(sk, best[0], best[1]);
        for (const r of RHYTHMS) rsc[r] = (rsc[r] ?? 0) - 0.5 * (rUse.get(r) ?? 0) / Math.max(1, ids.length / 4);
        const rs = o.rhythm ? [o.rhythm] : sorted(rsc).map(([r]) => r);
        const rhythm = rs.find(r => r !== first?.rhythm) ?? rs[0];
        rUse.set(rhythm, (rUse.get(rhythm) ?? 0) + 1);
        const sig: SkillSig = { travel: best[0], hit: best[1], rhythm };
        pairs.add(`${sig.travel}|${sig.hit}`);
        tUse.set(sig.travel, (tUse.get(sig.travel) ?? 0) + 1); hUse.set(sig.hit, (hUse.get(sig.hit) ?? 0) + 1);
        out[sid] = sig;
        first ??= sig;
      }
    }
  }
  return out;
}

/** skill id -> its signature (every knight skill, both of each knight's) */
export const SKILL_SIG: Record<string, SkillSig> = assign();
/** the knight that owns a skill (variants keep their base id) */
export const SKILL_OWNER: Record<string, string> = {};
for (const c of Object.values(CLASSES)) for (const s of c.skills) SKILL_OWNER[s] = c.id;

/** the full look of one knight skill, or undefined for skills that are not a knight's own */
export function sigOf(classId: string, skillId: string): { sig: SkillSig; knight: KnightSig; kind: SigKind; ult: boolean } | undefined {
  // a summoner's high-tier ultimate (ClassDef.ultX: the same ultimate plus a legend) wears its ultimate's signature
  const base = CLASSES[classId]?.ultX === skillId ? CLASSES[classId].skills[1] : skillId;
  const sig = SKILL_SIG[base], knight = KNIGHT_SIG[classId], sk = SKILLS[skillId];
  if (!sig || !knight || !sk || SKILL_OWNER[base] !== classId) return undefined;
  return { sig, knight, kind: sigKind(sk), ult: !!sk.ultimate };
}
