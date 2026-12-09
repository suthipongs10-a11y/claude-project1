/**
 * UI icon set: hand-drawn 24x24 line glyphs (inline SVG, no image files). `ico(name, tone)` returns a
 * badge; the tone class picks the gradient. Every stat, role, range and class skill has its own glyph.
 */
const S = (d: string, extra = '') => `<path d="${d}"/>${extra}`;
const C = (cx: number, cy: number, r: number, fill = false) => `<circle cx="${cx}" cy="${cy}" r="${r}"${fill ? ' fill="currentColor" stroke="none"' : ''}/>`;

const GLYPH: Record<string, string> = {
  sword: S('M19 4.5v3.3l-9 9-3.3-3.3 9-9zM5.5 12.500l6 6M8 16l-3.5 3.5'),
  swords: S('M4 4l11 11M20 4L9 15M13 17.500l4.5-4.500M6.5 13l4.5 4.500M16.5 16.500L20 20M7.5 16.500L4 20'),
  shield: S('M12 3l7 2.800v5.200c0 4.5-3 8-7 10-4-2-7-5.5-7-10V5.800z'),
  heart: S('M12 20s-7.5-4.6-7.5-10.200a4.2 4.2 0 0 1 7.5-2.6 4.2 4.2 0 0 1 7.5 2.600C19.5 15.4 12 20 12 20z'),
  str: S('M3 9.500v5M6 7v10M18 7v10M21 9.500v5M6 12h12'),
  speed: S('M5 6l6 6-6 6M12.5 6l6 6-6 6'),
  spark: S('M12 3l2.2 6.300L20.5 12l-6.3 2.200L12 21l-2.2-6.800L3.5 12l6.3-2.700z'),
  eye: S('M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z', C(12, 12, 2.8)),
  target: S('M12 2.500v4M12 17.500v4M2.5 12h4M17.5 12h4', C(12, 12, 7) + C(12, 12, 2, true)),
  clover: C(8.7, 8.7, 3.2) + C(15.3, 8.7, 3.2) + C(8.7, 15.3, 3.2) + C(15.3, 15.3, 3.2) + S('M12 12l5.5 8.5'),
  plus: '<path d="M12 4.500v15M4.5 12h15" stroke-width="4"/>',
  frost: S('M12 3v18M4.2 7.500l15.6 9M19.8 7.500l-15.6 9M9.5 4.500L12 7l2.5-2.500M9.5 19.500L12 17l2.5 2.5'),
  bow: S('M7 3c8.5 2.5 8.5 15.5 0 18M7 3v18M3 12h17M16.5 8.500L20 12l-3.5 3.5'),
  dual: S('M4 13.500L13.5 4h3v3L7 16.500zM10.5 20l9.5-9.500M4.5 17.500l2 2M9 19l2.5 2.5'),
  dome: S('M3 19.500a9 9 0 0 1 18 0zM12 10.500v9M7.5 12l-1.5 7.500M16.5 12l1.5 7.500M5 15.500h14'),
  crossbow: S('M3.5 9c5.5-4.5 11.5-4.5 17 0M3.5 9l8.5 2 8.5-2M12 4v16M9 20h6'),
  hammer: S('M6 4h12v6.500H6zM12 10.500V21M9.5 21h5'),
  wing: S('M4 19c0-9.5 6-15 16.5-15-1 3.8-3.2 6-6.2 7 1.7.200 3 0 4.2-.5-1.2 3-3.5 4.7-6.5 5.2.900.3 1.8.300 2.7 0C12.5 18.7 8.5 19.8 4 19z'),
  sigil: S('M12 3l7 9-7 9-7-9zM12 8.500v7M9 12h6'),
  skull: S('M5 11a7 7 0 0 1 14 0c0 2.5-1 4.2-2.5 5.200V19.500h-9v-3.300C6 15.2 5 13.5 5 11zM12 14.500v2', C(9.4, 11.3, 1.6, true) + C(14.6, 11.3, 1.6, true)),
  rune: S('M8 3v18M8 4l8 4.5-8 5 8 7.5'),
  moon: S('M17.5 15A7.5 7.5 0 1 1 9.5 4.500a6 6 0 0 0 8 10.500zM18 3v4M16 5h4'),
  book: S('M4 5.500c3-1 6-.5 8 1.5 2-2 5-2.5 8-1.500v13c-3-1-6-.5-8 1.5-2-2-5-2.5-8-1.500zM12 7v13'),
  helm: S('M5 13a7 7 0 0 1 14 0v6h-4.5v-5h-5v5H5zM12 4V2.5M9.500 14h5'),
  chest: S('M8 3.500L4 6l1.500 4.500L7 10v10.500h10V10l1.500.500L20 6l-4-2.500c-.500 2-2 3-4 3s-3.500-1-4-3zM12 11v6'),
  boot: S('M8 3.500h6V13l5 2.500c1 .500 1.500 1.500 1.500 2.500v2.500H8zM8 16.500h13M8 8h4'),
  ring: S('M9 6.500L12 3l3 3.500-3 2.500z', C(12, 15, 6)),
  lock: S('M7.500 11V8a4.500 4.500 0 0 1 9 0v3M6 11h12v9.500H6zM12 14.500v2.500'),
  check: '<path d="M5 12.500l4.500 4.500L19.500 7" stroke-width="3"/>',
  gem: S('M7 4h10l4 5.500L12 21 3 9.500zM3 9.500h18M9 9.500L12 21l3-11.500M7 4l2 5.500L12 4l3 5.500L17 4'),
  drop: S('M12 3.500c3.500 4.500 6 7.500 6 11a6 6 0 0 1-12 0c0-3.500 2.500-6.500 6-11z'),
  pierce: S('M4 20L20 4M20 4h-6M20 4v6M5.500 12.500a8 8 0 0 0 6 6'),
  clock: S('M12 7v5.500l3.500 2', C(12, 12, 8.5)),
  bolt: S('M13.500 2.500L5 13.500h6L10 21.500l9-11.500h-6.500z'),
  info: S('M12 11v6', C(12, 12, 9) + C(12, 7.6, 1.2, true)),
  // summon: a figure rising out of a floor circle; hybrid: a blade crossed with a plus
  summon: S('M3.5 18.500c0-2 3.800-3.500 8.500-3.500s8.500 1.500 8.500 3.500-3.800 3.500-8.500 3.500-8.500-1.500-8.500-3.500zM12 15V8.500M9 11l3-2.500 3 2.500', C(12, 5.500, 2.200)),
  hybrid: S('M4 20L15 9M15 9l1-4 4-1-1 4zM6.500 14.500l3 3M17 13.500v7M13.500 17h7'),
  dragon: S('M3 14c2-5 6-8 11-8l3-3 1 4 3 1-3 2c0 5-4 9-9 9-3 0-5-1-6-3l4-1-4-1zM14 9.500h.010'),
  lance: S('M3 21L17 7M17 7l1.500-4.500L21 6l-4 1zM7 13l4 4M5 19l-2 2'),
  axe: S('M5 21L16 10M12 6c3-3 7-3 9 0-1 4-4 6-7 6zM9.500 13.500l1 1'),
  frostdrake: S('M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9', C(12, 12, 3)),
  scale: S('M12 3c4 2 7 2 8 2 0 9-3 13-8 16C7 18 4 14 4 5c1 0 4 0 8-2zM8 10c1.500 1 2.500 1 4 0 1.500 1 2.500 1 4 0M8 14c1.500 1 2.500 1 4 0 1.500 1 2.500 1 4 0'),
  crown: S('M3 18h18M4 18L3 7l5 4 4-6 4 6 5-4-1 11'),
  // flail: handle, chain and a spiked ball; fist: a clenched gauntlet
  flail: S('M4 20l5-5M9 15l2-2M12 12l2-1M15 11l1 1M17 9v-2M21 13h-2', C(17, 13, 2.600)),
  fist: S('M6 11V7.500a1.500 1.500 0 013 0V10M9 9.500V6.500a1.500 1.500 0 013 0V10M12 9.500V7a1.500 1.500 0 013 0v3M15 10V8.500a1.500 1.500 0 013 0V14c0 4-2.500 6-6 6H11c-3 0-5-2-5-5v-4l-1.500-1.500'),
  castle: S('M4 21V8h3v2h3V8h4v2h3V8h3v13zM10 21v-5a2 2 0 0 1 4 0v5'),
  door: S('M5 21V9a7 7 0 0 1 14 0v12zM9.500 21V6.500M14.500 21V6.500M5 14h14'),
  mirror: S('M8.500 3h7l5 5v7l-5 5h-7l-5-5V8zM9 13l4-4M10.500 16l5.500-5.500'),
  gun: S('M3 14l2-3h11l1-2h4v3h-3l-1 2H9l-1.500 4.500H4.500zM8 11V9.500'),
  cannon: S('M4 9.500l12-3.500 2 7-12 3.500zM16 6l3-1 2 7.500-3 1M8 16.500a2.500 2.500 0 1 0 0 .100'),
  scales: S('M12 3v17M8 20h8M4 7h16M6.500 7L4 13h5zM17.500 7L15 13h5zM4 13a2.500 2 0 0 0 5 0M15 13a2.500 2 0 0 0 5 0'),
  bell: S('M6 16.500c1-1.500 1-3.500 1-6a5 5 0 0 1 10 0c0 2.500 0 4.500 1 6zM10.500 19a1.500 1.500 0 0 0 3 0M12 3.500v2'),
  banner: S('M6 21V3M6 4h12l-3 4.500 3 4.500H6'),
  cleaver: S('M4 20l7-7M10 4h9v8l-4 3-5-5zM14 8h2'),
  vortex: S('M12 12m-2 0a2 2 0 1 0 4 0a4 4 0 1 0-8 0a6 6 0 1 0 12 0a8 8 0 0 0-8-8'),
  horns: S('M5 4c-1 5 1 8 4 9M19 4c1 5-1 8-4 9M8 13h8v4l-2 4h-4l-2-4z'),
  hourglass: S('M6 3h12M6 21h12M7 3c0 5 10 5 10 9s-10 4-10 9M17 3c0 5-10 5-10 9s10 4 10 9'),
  orbit: S('M12 12m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0M3 14c2 4 16 0 18-6'),
  portal: S('M12 3l6 4v10l-6 4-6-4V7zM12 8v8'),
  thread: S('M5 20L19 4M17 4h2v2M7 6c4 0 6 3 6 6s2 6 6 6'),
  flame: S('M12 3c1 4 5 6 5 11a5 5 0 0 1-10 0c0-3 2-4 2-7 2 1 3 3 3 5 1-3 0-6 0-9z'),
  wave: S('M3 14c3-4 6-4 9 0s6 4 9 0M3 19c3-4 6-4 9 0s6 4 9 0M8 9c0-3 4-5 7-3'),
  leaf: S('M5 19C5 9 11 5 19 5c0 8-4 14-14 14zM5 19l8-8'),
  sand: S('M4 8h12a3 3 0 1 0-3-3M3 13h16a3 3 0 1 1-3 3M5 18h6'),
  grave: S('M12 2.500v13M8.500 6.500h7M10 15.500h4l1 5H9zM4 20.500h16'),
};

/** stat / derived stat / role / range -> glyph + tone */
export const ICON: Record<string, [glyph: string, tone: string]> = {
  STR: ['str', 'red'], VIT: ['heart', 'rose'], DEF: ['shield', 'blue'], AGI: ['speed', 'green'],
  INT: ['spark', 'violet'], WIS: ['eye', 'gold'], DEX: ['target', 'orange'], LUK: ['clover', 'teal'],
  hp: ['heart', 'rose'], atk: ['sword', 'red'], matk: ['spark', 'violet'], armor: ['shield', 'blue'], resist: ['eye', 'gold'],
  speed: ['speed', 'green'], crit: ['target', 'orange'], evade: ['speed', 'teal'],
  DPS: ['swords', 'red'], Tank: ['shield', 'blue'], Support: ['plus', 'green'], Control: ['frost', 'violet'],
  Summon: ['summon', 'teal'], Hybrid: ['hybrid', 'orange'],
  melee: ['sword', 'steel'], ranged: ['bow', 'steel'],
  K001: ['sword', 'red'], K003: ['shield', 'blue'], K004: ['dual', 'violet'], K019: ['dome', 'teal'], K021: ['bow', 'green'],
  K022: ['crossbow', 'orange'], K031: ['hammer', 'gold'], K038: ['wing', 'gold'], K042: ['sigil', 'rose'], K043: ['skull', 'teal'],
  K062: ['rune', 'gold'], K064: ['moon', 'violet'],
  K002: ['sword', 'orange'], K005: ['lance', 'green'], K006: ['lance', 'red'], K007: ['axe', 'gold'], K008: ['hammer', 'teal'],
  K009: ['flail', 'violet'], K010: ['fist', 'orange'],
  K011: ['shield', 'green'], K012: ['castle', 'gold'], K013: ['axe', 'red'], K014: ['lance', 'blue'], K015: ['hammer', 'orange'],
  K016: ['crown', 'violet'], K017: ['door', 'green'], K018: ['mirror', 'steel'], K020: ['grave', 'red'],
  K023: ['bow', 'blue'], K024: ['lance', 'red'], K025: ['crossbow', 'violet'], K026: ['gun', 'blue'], K027: ['cannon', 'orange'],
  K028: ['bow', 'violet'], K029: ['flail', 'red'], K030: ['bow', 'teal'],
  K032: ['sword', 'gold'], K033: ['lock', 'violet'], K034: ['banner', 'gold'], K035: ['spark', 'gold'], K036: ['scales', 'gold'],
  K037: ['eye', 'violet'], K039: ['bell', 'green'], K040: ['shield', 'teal'],
  K041: ['cleaver', 'steel'], K044: ['drop', 'red'], K045: ['hourglass', 'gold'], K046: ['vortex', 'violet'], K047: ['horns', 'orange'],
  K048: ['banner', 'steel'], K049: ['sigil', 'green'], K050: ['axe', 'red'],
  K061: ['sword', 'blue'], K063: ['drop', 'blue'], K065: ['book', 'green'], K066: ['clock', 'gold'], K067: ['orbit', 'violet'],
  K068: ['lance', 'violet'], K069: ['portal', 'teal'], K070: ['thread', 'gold'],
  K051: ['flame', 'red'], K052: ['frost', 'blue'], K053: ['wave', 'teal'], K054: ['speed', 'violet'], K055: ['bolt', 'gold'],
  K056: ['castle', 'orange'], K057: ['leaf', 'green'], K058: ['flame', 'orange'], K059: ['gem', 'violet'], K060: ['sand', 'gold'],
  K081: ['dragon', 'red'], K082: ['lance', 'green'], K083: ['skull', 'teal'], K084: ['axe', 'orange'], K085: ['frostdrake', 'blue'],
  K086: ['bolt', 'violet'], K087: ['dragon', 'violet'], K088: ['scale', 'gold'], K089: ['wing', 'gold'], K090: ['crown', 'red'],
  slot_main: ['sword', 'red'], slot_off: ['shield', 'blue'], slot_head: ['helm', 'steel'], slot_armor: ['chest', 'orange'], slot_boots: ['boot', 'green'], slot_ring: ['ring', 'violet'],
  // fate paths and nodes
  war: ['swords', 'red'], guardian: ['shield', 'blue'], shadow: ['dual', 'violet'], divinity: ['plus', 'gold'], arcane: ['spark', 'teal'], doom: ['skull', 'rose'],
  war1: ['str', 'red'], war2: ['target', 'red'], war3: ['sword', 'red'], war4: ['pierce', 'red'],
  gua1: ['heart', 'blue'], gua2: ['shield', 'blue'], gua3: ['chest', 'blue'], gua4: ['dome', 'blue'],
  sha1: ['speed', 'violet'], sha2: ['target', 'violet'], sha3: ['wing', 'violet'], sha4: ['dual', 'violet'],
  div1: ['eye', 'gold'], div2: ['dome', 'gold'], div3: ['plus', 'gold'], div4: ['heart', 'gold'],
  arc1: ['spark', 'teal'], arc2: ['eye', 'teal'], arc3: ['clock', 'teal'], arc4: ['bolt', 'teal'],
  doo1: ['str', 'rose'], doo2: ['skull', 'rose'], doo3: ['drop', 'rose'], doo4: ['sigil', 'rose'],
  lock: ['lock', 'steel'], check: ['check', 'gold'], gem: ['gem', 'gold'],
  guide: ['book', 'gold'], info: ['info', 'steel'],
};

export function ico(key: string, size = 18, extraClass = ''): HTMLElement {
  const [g, tone] = ICON[key] ?? [key, 'steel'];
  const el = document.createElement('span');
  el.className = `ico t-${tone}${extraClass ? ' ' + extraClass : ''}`;
  el.style.width = el.style.height = `${size}px`;
  el.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${GLYPH[g] ?? ''}</svg>`;
  return el;
}
