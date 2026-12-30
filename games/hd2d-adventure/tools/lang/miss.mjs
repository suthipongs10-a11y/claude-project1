// Thai texts of the game that lang/words.json does not know yet: node tools/lang/miss.mjs
// lang/words.json is the list itself: { "the Thai text as it stands in the code": ["English", "Chinese"] }, with {0}, {1} ... for what is put in. New texts are added there by hand.
import fs from 'node:fs';
import path from 'node:path';
import { Tongue } from '../../server/tongue.mjs';

const ROOT = path.join(import.meta.dirname, '../..'), T = new Tongue(ROOT); T.html(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'));
for (const f of fs.readdirSync(path.join(ROOT, 'src'))) if (f.endsWith('.js') && !f.startsWith('somsee') /* the page of the owner is in Thai */) T.code(fs.readFileSync(path.join(ROOT, 'src', f), 'utf8'));
for (const s of T.miss) console.log(JSON.stringify(s)); console.log(T.miss.size, 'texts without a translation');
