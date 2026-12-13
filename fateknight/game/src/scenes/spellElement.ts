import { ENEMIES, type SkillDef } from '../core/data';

/**
 * Which element a spell sounds like (presentation only: picks a recording in audio/sfx.ts, never read by the engine).
 * Read from the skill's own name first, then what it inflicts, then who casts it; undefined = the plain magic sound.
 */
export type SpellElement = 'fire' | 'ice' | 'lightning' | 'water' | 'wind' | 'earth' | 'nature';

// long stems match as a prefix (Frostbind, Thunderfall); short words only as whole words (so "Seal" is not the sea, "Sunder" not the sun)
const WORDS: [SpellElement, RegExp][] = [
  ['fire', /\b(fire|flame|ember|magma|lava|infern|blaz|burn|pyre|scorch|cinder|hellfire|solar)|\b(sun|kiln|forge|ablaze)\b/i],
  ['ice', /\b(frost|rime|glaci|blizzard|cryo|snow|frozen|freez|hail|winter|chill)|\b(ice|icy)\b/i],
  ['lightning', /\b(thunder|lightning|volt|shock|spark|static)|\b(arc|storm)\b/i],
  ['water', /\b(tide|tidal|water|aqua|flood|torrent|brine|tsunami)|\b(wave|rain|sea)\b/i],
  ['wind', /\b(wind|gale|gust|tempest|cyclone|zephyr|squall)/i],
  ['earth', /\b(earth|stone|quake|boulder|sandstorm)|\b(rock|sand)\b/i],
  ['nature', /\b(nature|thorn|vine|bloom|spore|briar|blossom|lotus)|\b(root|leaf)\b/i],
];
/** the elemental knights (K051-K060) */
const BY_CLASS: Record<string, SpellElement> = {
  K051: 'fire', K052: 'ice', K053: 'water', K054: 'wind', K055: 'lightning', K056: 'earth', K057: 'nature', K058: 'fire', K059: 'earth', K060: 'earth',
};

/** a spell for sound purposes: a rune skill, or any skill that deals magic damage */
export const isSpell = (sk: SkillDef): boolean => sk.fx === 'rune' || sk.effects.some(e => e.kind === 'damage' && e.type === 'magic');

export function spellElement(caster: { defId: string }, sk?: SkillDef): SpellElement | undefined {
  if (sk) {
    for (const [el, re] of WORDS) if (re.test(sk.name)) return el;
    for (const e of sk.effects) {
      if (e.kind !== 'status') continue;
      if (e.status === 'burn') return 'fire';
      if (e.status === 'chill' || e.status === 'freeze') return 'ice';
    }
  }
  const own = BY_CLASS[caster.defId];
  if (own) return own;
  const el = ENEMIES[caster.defId]?.element;
  return el && el !== 'dark' ? el : undefined;
}
