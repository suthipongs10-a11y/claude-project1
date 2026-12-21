// Merge translated batches into src/i18n/en.json.
//   node tools/i18n-merge.mjs            check + write
//   node tools/i18n-merge.mjs --check    check only
// Input: i18n/forge-batch1.json  { "tr000": [thai key, ...], ... }  (the index -> key mapping)
//        i18n/answers/tr000.json { "0": "English", ... }            (one file per batch, as the translator returned it)
// A translation is refused (the key stays Thai) when its placeholders differ from the source, when a "|" list
// changed length, or when it still holds Thai letters. Refusals are listed; the exit code is 0 either way.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const batches = JSON.parse(readFileSync(join(root, 'i18n/forge-batch1.json'), 'utf8'));
const THAI = /[\u0E00-\u0E3E\u0E40-\u0E7F]/; // the baht sign (U+0E3F) is a currency symbol, not Thai text
const holes = s => [...s.matchAll(/\{(\d+)\}/g)].map(m => m[1]).sort().join(',');
const edge = s => [s.match(/^\s*/)[0], s.match(/\s*$/)[0]];

/** the JSON object inside an answer that may carry a code fence or a stray sentence around it */
function parseAnswer(text) {
  const a = text.indexOf('{'), b = text.lastIndexOf('}');
  if (a < 0 || b < a) throw new Error('no JSON object');
  return JSON.parse(text.slice(a, b + 1));
}

const out = {};
const bad = [];
let missingBatches = 0, done = 0, total = 0;
for (const [id, keys] of Object.entries(batches)) {
  total += keys.length;
  const f = join(root, 'i18n/answers', id + '.json');
  if (!existsSync(f)) { missingBatches++; continue; }
  let ans;
  try { ans = parseAnswer(readFileSync(f, 'utf8')); } catch (e) { bad.push(`${id}: unreadable (${e.message})`); continue; }
  keys.forEach((th, i) => {
    let en = ans[String(i)];
    if (typeof en !== 'string' || !en.trim()) { bad.push(`${id}#${i}: missing`); return; }
    if (holes(en) !== holes(th)) { bad.push(`${id}#${i}: placeholders ${JSON.stringify(th)} -> ${JSON.stringify(en)}`); return; }
    if (th.includes('|') && th.split('|').length !== en.split('|').length) { bad.push(`${id}#${i}: list length`); return; }
    if (THAI.test(en)) { bad.push(`${id}#${i}: Thai left in ${JSON.stringify(en)}`); return; }
    // fragments are joined in code: the source's own leading and trailing blanks are kept exactly
    const [l, r] = edge(th);
    en = l + en.trim() + r;
    out[th] = en;
    done++;
  });
}
// keys added after the batches were cut: i18n/extra.json { thai: english }
const extraFile = join(root, 'i18n/extra.json');
if (existsSync(extraFile)) for (const [th, en] of Object.entries(JSON.parse(readFileSync(extraFile, 'utf8')))) {
  if (holes(en) !== holes(th) || THAI.test(en)) bad.push(`extra: ${JSON.stringify(th)}`); else out[th] = en;
}
console.error(`${done}/${total} keys translated • ${missingBatches} batches without an answer • ${bad.length} refused`);
for (const b of bad) console.error('  ' + b);
if (!process.argv.includes('--check')) {
  writeFileSync(join(root, 'src/i18n/en.json'), JSON.stringify(out, null, 1) + '\n');
  console.error('wrote src/i18n/en.json');
}
