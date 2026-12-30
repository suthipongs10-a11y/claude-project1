// The language of the page: Thai, English or simplified Chinese. The game is written in Thai; for the other two the server (or, where there is none, the bundle)
// sends the same code with other words in it (server/tongue.mjs), so nothing here has to translate what the page itself says.
// Only what the server says while we play is still in Thai when it arrives. For that a page in another language carries a table of all it can say.
export const LANG = { en: 'en', 'zh-hans': 'zh', zh: 'zh' }[String(globalThis.document?.documentElement?.lang || '').toLowerCase()] || 'th';
export const NAMES = [['th', 'ไทย'], ['en', 'English'], ['zh', '简体中文']];
const SAID = /* the server puts its table here */ {}, TH = /[\u0e00-\u0e7f]/, cut = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); let holes = null;

/** the whole game comes anew in that language */
export function speak(l) {
  if (l === LANG) return; try { document.cookie = `lang=${l}; path=/; max-age=31536000; samesite=lax`; } catch { /* a page that may keep nothing */ } try { localStorage.setItem('hd2d-lang', l); } catch { /* the same */ }
  const u = new URL(location.href); if (u.searchParams.has('lang')) { u.searchParams.delete('lang'); history.replaceState(null, '', u); } location.reload(); }

/** a text of the server in the language of this page. Those with something put in ('{0} ...') are looked for by their shape, the longest first; what is put in is looked up as well */
export function mine(s, deep = 0) {
  if (LANG === 'th' || typeof s !== 'string' || !TH.test(s)) return s; if (Object.hasOwn(SAID, s)) return SAID[s];
  holes ||= Object.keys(SAID).filter(k => k.includes('{0}') && TH.test(k)).sort((a, b) => b.replace(/\{\d+\}/g, '').length - a.replace(/\{\d+\}/g, '').length).map(k => { const at = []; return { k, at, like: new RegExp('^' + k.split(/(\{\d+\})/).map((p, i) => i % 2 ? (at.push(p), '([^]*?)') : cut(p)).join('') + '$') }; });
  if (deep < 3) for (const { k, at, like } of holes) { const m = like.exec(s); if (m) return SAID[k].replace(/\{\d+\}/g, h => at.includes(h) ? mine(m[at.indexOf(h) + 1], deep + 1) : h); } return s; }

/** what came from the server, with its own sentences in our language. What players wrote, and what they are called, stays as it is */
export function heard(q) {
  if (LANG === 'th' || !q || typeof q !== 'object') return q; const walk = (x, deep) => { if (!x || typeof x !== 'object' || deep > 4) return; if (typeof x.why === 'string') x.why = mine(x.why); if (x.bot && typeof x.name === 'string') x.name = mine(x.name); if (typeof x.title === 'string' && Object.hasOwn(SAID, x.title)) x.title = SAID[x.title]; for (const k in x) if (x[k] && typeof x[k] === 'object') walk(x[k], deep + 1); }; walk(q, 0);
  if (q.t === 'news' && q.peer === '') { if (typeof q.v === 'string') q.v = mine(q.v); if (typeof q.n === 'string') q.n = mine(q.n); } return q; }
