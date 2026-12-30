// The game in other languages. It is written in Thai, and stays that way: what a page in English or Chinese gets is the same code with every Thai text in it
// put into the other language, from lang/words.json ({ the Thai text as it stands in the code: [English, Chinese] }). Nothing has to be marked in the
// code for that. A text that nobody has translated yet stays Thai, it does no harm.
//
// A chain like 'a ' + n + ' b', or `a ${n} b`, counts as one text with holes: 'a {0} b'. So the other language can put its words in its own order.
// Where the code looks for Thai letters inside a text (a regular expression), ODD says what to look for instead.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { parse } from './vendor/acorn.mjs';

export const LANGS = ['th', 'en', 'zh'], TAG = { th: 'th', en: 'en', zh: 'zh-Hans' }, OTHER = ['en', 'zh'], LOCALE = { en: 'en-GB', zh: 'zh-CN' };
const TH = /[\u0e00-\u0e7f]/, isStr = q => (q.type === 'Literal' && typeof q.value === 'string') || q.type === 'TemplateLiteral', isSum = q => q.type === 'BinaryExpression' && q.operator === '+';
/** regular expressions with Thai in them that a page must understand in its own language: how it is written in the code -> how in English, in Chinese */
export const ODD = {
  '/ EXP จากมอนสเตอร์.*$/': ['/,? ?(Gain )?[\\d.+%]* ?(more )?Monster EXP.*$/i', '/[，,]? ?(击败)?怪物(获得的)?EXP.*$/'],
  '/สายเดียว/': ['/one path/i', '/一条路线/'], '/ เฉพาะ.*$/': ['/,? ?\\(?(only|for) .*$/i', '/[，,]? ?(仅限|限|仅).*$/'], '/ นาน .*$/': ['/,? for \\d.*$/i', '/[，,]? ?持续.*$/'],
  '/(ได้|เก่ง)$/': ['/./', '/./'], '/^(ร้าน|ทำ)/': ['/^\\b$/', '/./'], '/^เต็ม/': ['/^(Max|Full)/i', '/^(已满|满|最高)/'],
};

/** the pieces of a text: strings, and what is put in between */
const flat = q => {
  if (q.type === 'Literal' && typeof q.value === 'string') return [q.value]; if (q.type === 'TemplateLiteral') { const L = []; q.quasis.forEach((x, i) => { if (x.value.cooked) L.push(x.value.cooked); if (i < q.expressions.length) L.push(q.expressions[i]); }); return L.length ? L : ['']; }
  if (isSum(q)) { const a = flat(q.left), b = q.right, str = a.some(x => typeof x === 'string'); if (str || isStr(b)) return [...(str ? a : [q.left]), ...(isStr(b) ? flat(b) : [b])]; } return [q]; };
const keyOf = L => { let n = 0; return L.map(x => typeof x === 'string' ? x : `{${n++}}`).join(''); };
const tick = s => s.replace(/[\\`]|\$(?=\{)/g, '\\$&').replace(/\r/g, '\\r').replace(/[\u2028\u2029]/g, c => c === '\u2028' ? '\\u2028' : '\\u2029');

export class Tongue {
  constructor(root) { this.words = JSON.parse(readFileSync(path.join(root, 'lang', 'words.json'), 'utf8')); this.miss = new Set(); }
  /** a Thai text in the other language, or null. Spaces around it are no part of it */
  word(th, lang) { const i = OTHER.indexOf(lang), W = this.words; if (Object.hasOwn(W, th)) return W[th][i]; const s = th.trim(); if (s && s !== th && Object.hasOwn(W, s)) return th.slice(0, th.indexOf(s)) + W[s][i] + th.slice(th.indexOf(s) + s.length); return null; }
  /** a sheet of styles: what it writes in by itself */
  css(s, lang) { return s.replace(/(content:\s*)(["'])(.*?)\2/g, (m, x, c, t) => TH.test(t) ? x + c + (this.word(t, lang) ?? t).replace(/["'\\]/g, '\\$&') + c : m); }
  /** the code of a module in the other languages: { en, zh }. take(key) hears of every text in it */
  code(s, take = () => { }) {
    if (!TH.test(s) && !s.includes('th-TH')) return { en: s, zh: s }; const T = parse(s, { ecmaVersion: 'latest', sourceType: 'module' }), cuts = [];
    /* a cut = [from, to, what stands there instead (of a language)]. What is inside a hole is cut in its own right */
    const walk = (q, into) => {
      if (!q || typeof q !== 'object') return; if (Array.isArray(q)) { for (const x of q) walk(x, into); return; }
      if (q.type === 'Literal' && q.regex) { const O = ODD[s.slice(q.start, q.end)]; if (O) into.push([q.start, q.end, l => O[OTHER.indexOf(l)]]); return; }
      if (q.type === 'Literal' && q.value === 'th-TH') { into.push([q.start, q.end, l => `'${LOCALE[l]}'`]); return; } if (q.type === 'TaggedTemplateExpression') return walk(q.quasi.expressions, into); if (/^(Import|ExportAll)/.test(q.type) && q.type !== 'ImportExpression') return;
      if (isStr(q) || isSum(q)) { const L = flat(q); if (L.some(x => typeof x === 'string')) {
        const key = keyOf(L), V = L.filter(x => typeof x !== 'string'), of = V.map(x => { const c = []; walk(x, c); return [x, c]; }); if (!TH.test(key)) { for (const [, c] of of) into.push(...c); return; } take(key);
        into.push([q.start, q.end, l => { const t = key.includes('content:') ? this.css(key, l) : this.word(key, l); if (t === null) { this.miss.add(key); return this.put(s, q.start, q.end, of.flatMap(e => e[1]), l); } if (!V.length) return JSON.stringify(t).replace(/[\u2028\u2029]/g, c => c === '\u2028' ? '\\u2028' : '\\u2029');
          return '`' + t.split(/(\{\d+\})/).map((p, i) => { const n = i % 2 ? +p.slice(1, -1) : -1; if (n < 0 || n >= V.length) return tick(p); return '${' + this.put(s, V[n].start, V[n].end, of[n][1], l) + '}'; }).join('') + '`'; }]); return; } }
      for (const k in q) if (k !== 'type' && q[k] && typeof q[k] === 'object') walk(q[k], into); };
    walk(T.body, cuts); return Object.fromEntries(OTHER.map(l => [l, this.put(s, 0, s.length, cuts, l)])); }
  put(s, a, b, cuts, l) { let out = '', at = a; for (const [x, y, f] of cuts) { out += s.slice(at, x) + f(l); at = y; } return out + s.slice(at, b); }

  /** a page of HTML: its words, the names of its buttons, and what its style writes in */
  html(s, lang) {
    if (!OTHER.includes(lang)) return s; const W = t => { if (!TH.test(t)) return t; const r = this.word(t.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"'), lang); if (r === null) { this.miss.add(t); return t; } return r.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
    /* the word on a button that closes a window is also the word for off */ s = s.replace(/(<button class="(?:off|close)"[^>]*>)ปิด(?=<)/g, '$1ปิดหน้าต่าง');
    return s.replace(/(<style\b[^>]*>)([\s\S]*?)(<\/style>)|(<script\b[\s\S]*?<\/script>)|(<!--[\s\S]*?-->)|(<\/?[a-z][^>]*>)|([^<]+)/gi, (all, a, css, z, script, note, tag, text) => {
      if (css !== undefined) return a + this.css(css, lang) + z;
      if (tag) return tag.replace(/(\s(?:aria-label|title|placeholder|content|alt)=")([^"]*)(")/g, (m, x, t, y) => x + W(t) + y).replace(/^<html\b([^>]*?)\slang="th"/i, `<html$1 lang="${TAG[lang]}"`); if (text !== undefined) return W(text); return all; }); }
}

/** what a text of the server looks like, for a page that has to find its own words for it (src/tongue.js): only what the server can say at all */
export function said(tongue, keys, lang) { const out = {}; for (const k of keys) { const t = tongue.word(k, lang); if (t !== null) out[k] = t; } return out; }
