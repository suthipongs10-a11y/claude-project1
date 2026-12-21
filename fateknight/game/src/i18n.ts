/**
 * Two languages: Thai (the language the game is written in) and English.
 *
 * The source stays Thai. Nothing in src/core, src/game or the server changes with the language: the rules, the
 * profile and everything sent to the server are the same Thai text for every player, so the battle simulation and
 * the server's checks cannot differ between languages. English is applied only on the way to the screen:
 *
 *  1. At build time (vite.config.ts, tools/i18nScan.mjs) every Thai literal of presentation code (ui, scenes, net,
 *     audio, this folder's siblings; not core, game, admin) is wrapped in L(key, ...values). A template literal's
 *     holes become {0}, {1}: `ล้มศัตรู ${a}/${b}` is L('ล้มศัตรู {0}/{1}', a, b).
 *  2. Text that reaches the page from core, game or the server (names, descriptions, error messages) is translated
 *     where it is shown: tr() on every text node and on Phaser text (installScreenHooks, called by src/boot.ts).
 *
 * The dictionary (src/i18n/en.json) maps a Thai key to English. A key without an entry is shown in Thai.
 * The language is read once at start; changing it reloads the page (setLang).
 * This file imports nothing, so it can run before everything else.
 */
export type Lang = 'th' | 'en';
const KEY = 'fk_lang';
const THAI = /[\u0E00-\u0E7F]/;
/** a run of Thai words (blanks inside it kept) */
const RUN = /[\u0E00-\u0E7F](?:[\u0E00-\u0E7F ]*[\u0E00-\u0E7F])?/g;
const store = (): Storage | undefined => { try { return typeof localStorage !== 'undefined' ? localStorage : undefined; } catch { return undefined; } };

export const lang: Lang = store()?.getItem(KEY) === 'en' ? 'en' : 'th';
/** the locale for dates and clock times */
export const LOCALE = lang === 'en' ? 'en-GB' : 'th-TH';
let dict: Record<string, string> = {};
/** template keys as patterns, longest first (built on first use) */
let pats: { re: RegExp; en: string }[] | undefined;
const seen = new Map<string, string>();

/** load the dictionary of the chosen language; resolves at once for Thai */
export async function loadLang(): Promise<void> {
  if (lang !== 'en') return;
  try { dict = withParts({ ...((await import('./i18n/en.json')).default as Record<string, string>) }); } catch { dict = {}; }
  if (typeof document !== 'undefined') document.documentElement.lang = 'en';
}

/** "a|b|c" lists (skill branches, move names) are shown one part at a time: each part gets its own entry */
function withParts(d: Record<string, string>): Record<string, string> {
  for (const k of Object.keys(d)) {
    if (!k.includes('|')) continue;
    const th = k.split('|'), en = d[k]!.split('|');
    if (th.length === en.length) th.forEach((t, i) => { if (THAI.test(t) && d[t] === undefined) d[t] = en[i]!; });
  }
  return d;
}

/** tests: use this dictionary */
export function setDict(d: Record<string, string>) { dict = withParts(d); pats = undefined; seen.clear(); }

export function setLang(l: Lang) { store()?.setItem(KEY, l); location.reload(); }

const fill = (s: string, a: unknown[], each: (v: unknown) => string) => (a.length ? s.replace(/\{(\d+)\}/g, (m, i) => (+i < a.length ? each(a[+i]) : m)) : s);

/** Build-inserted: the text of `key` in the current language with its values filled in. */
export function L(key: string, ...a: unknown[]): string {
  if (lang === 'th') return fill(key, a, String);
  const en = dict[key];
  if (en === undefined) return fill(key, a, v => (typeof v === 'string' ? tr(v) : String(v)));
  return fill(en, a, v => (typeof v === 'string' ? tr(v) : String(v)));
}

/**
 * Text on its way to the screen: English when the dictionary knows it, whole or as a template with values
 * ("ได้รับ 30 Gold" through the key "ได้รับ {0} Gold"); otherwise unchanged. Thai mode: always unchanged.
 */
export function tr(s: string): string {
  if (lang === 'th' || !s || !THAI.test(s)) return s;
  const hit = seen.get(s);
  if (hit !== undefined) return hit;
  let out = dict[s];
  if (out === undefined) {
    const t = s.trim();
    if (t !== s && dict[t] !== undefined) out = s.replace(t, dict[t]!);
  }
  if (out === undefined) {
    // holes may be empty and may touch ("{0}{1} กันได้ {2} ครั้ง"); keys with the most fixed text are tried first
    const fixed = (k: string) => k.replace(/\{\d+\}/g, '').length;
    pats ??= Object.keys(dict).filter(k => /\{\d+\}/.test(k) && THAI.test(k)).sort((a, b) => fixed(b) - fixed(a)).map(k => ({
      re: new RegExp('^' + k.split(/\{\d+\}/).map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('([\\s\\S]*?)') + '$'),
      en: dict[k]!,
      // which hole each capture group belongs to, in the key's own order
      order: [...k.matchAll(/\{(\d+)\}/g)].map(m => +m[1]!),
    })) as { re: RegExp; en: string; order: number[] }[];
    for (const p of pats as { re: RegExp; en: string; order: number[] }[]) {
      const m = p.re.exec(s);
      if (!m) continue;
      const vals: string[] = [];
      p.order.forEach((hole, g) => { const v = m[g + 1]!; vals[hole] = v.length > 2 ? tr(v) : v; }); // a one- or two-letter value is not a word
      out = p.en.replace(/\{(\d+)\}/g, (x, i) => vals[+i] ?? x);
      break;
    }
  }
  // text joined in code from parts the dictionary knows ("ฤดูหนาว • ฟ้าแสงทอง", "⚔ วิถีดาบ 1"): each part on its own
  if (out === undefined) {
    const parts = s.split(/( • | · | \| |, |\n|: )/);
    if (parts.length > 1) { const t = parts.map((x, i) => (i % 2 ? x : tr(x))).join(''); if (t !== s) out = t; }
  }
  if (out === undefined) {
    const t = s.replace(RUN, m => (m.length > 2 ? dict[m] ?? m : m)); // one- and two-letter keys are abbreviations, not words
    if (t !== s) out = t;
  }
  out ??= s;
  if (seen.size > 20000) seen.clear();
  seen.set(s, out);
  return out;
}

/**
 * English only: translate what core, game and the server put on the page. Every text node and the title /
 * placeholder / aria-label attributes of the document, as they appear; and Phaser text objects through `textProto`
 * (Phaser.GameObjects.Text.prototype, passed in so this file keeps importing nothing).
 */
export function installScreenHooks(textProto?: { setText(v: string | string[]): unknown }) {
  if (lang === 'th' || typeof document === 'undefined') return;
  const ATTRS = ['title', 'placeholder', 'aria-label'];
  const node = (n: Node) => {
    if (n.nodeType === 3) { const v = n.nodeValue ?? ''; if (THAI.test(v)) { const t = tr(v); if (t !== v) n.nodeValue = t; } return; }
    if (n.nodeType !== 1) return;
    const e = n as Element;
    if (e.tagName === 'SCRIPT' || e.tagName === 'STYLE' || e.tagName === 'TEXTAREA' || (e as HTMLElement).isContentEditable) return;
    for (const a of ATTRS) { const v = e.getAttribute(a); if (v && THAI.test(v)) { const t = tr(v); if (t !== v) e.setAttribute(a, t); } }
    for (let c = e.firstChild; c; c = c.nextSibling) node(c);
  };
  new MutationObserver(list => {
    for (const m of list) {
      if (m.type === 'characterData') node(m.target);
      else if (m.type === 'attributes') node(m.target);
      else m.addedNodes.forEach(node);
    }
  }).observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  node(document.body);
  if (textProto) {
    const set = textProto.setText;
    textProto.setText = function (this: unknown, v: string | string[]) { return set.call(this, Array.isArray(v) ? v.map(tr) : typeof v === 'string' ? tr(v) : v); };
  }
}
