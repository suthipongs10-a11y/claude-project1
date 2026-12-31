// The list of what is new (src/news_list.js): in order, short, and said in every language
import { readFileSync } from 'node:fs'; import { NEWS } from '../src/news_list.js';
let n = 0, bad = 0; const ok = (c, s) => { n++; if (!c) { bad++; console.log('FAIL', s); } }, W = JSON.parse(readFileSync(new URL('../lang/words.json', import.meta.url), 'utf8'));
ok(NEWS.length > 0, 'there is something'); NEWS.forEach((q, i) => { ok(Number.isSafeInteger(q.id) && q.id === NEWS.length - i, `number ${q.id}`); ok(/^20\d\d-\d\d-\d\d$/.test(q.day) && !Number.isNaN(+new Date(q.day)) && (!i || q.day <= NEWS[i - 1].day), `day of ${q.id}`); ok(q.t.length <= 60, `the banner of ${q.id} has to fit on a phone`); ok(q.L.length > 0 && q.L.length <= 8, `lines of ${q.id}`); for (const s of [q.t, ...q.L]) ok(W[s]?.length === 2 && W[s].every(t => t && !/[ก-๙]/.test(t)), `${s} in English and Chinese`); });
console.log(bad ? `${bad} BAD` : `ALL ${n} OK`); process.exit(bad ? 1 : 0);
