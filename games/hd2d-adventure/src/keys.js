// Which key does what, as the player likes it, and how he walks: with the keys or by clicking on the ground (steer.js). Everywhere else in the game a key goes by the
// name it has when nothing was changed. Here, before anybody else hears of it, the key that was pressed gets the name of the one it stands for; and what is written
// on the screen ("press B") gets the key that has to be pressed now. Nothing in here needs a page: the rules can be tried without one.

const KEEP = 'hd2d-keys';
/** what can be given another key: [the key it has from the start, what it does], in the order of the window */
export const DEEDS = [
  ['เดิน', [['KeyW', 'เดินไปข้างหน้า'], ['KeyS', 'เดินถอยหลัง'], ['KeyA', 'เดินไปทางซ้าย'], ['KeyD', 'เดินไปทางขวา'], ['ShiftLeft', 'วิ่ง (กดค้าง)'], ['Space', 'กระโดด'], ['KeyF', 'นั่งพัก หรือลุก'], ['KeyX', 'ขึ้นขี่ หรือลง'], ['KeyQ', 'หมุนกล้องไปทางซ้าย'], ['KeyE', 'หมุนกล้องไปทางขวา']]],
  ['ต่อสู้', [['KeyJ', 'โจมตี'], ['KeyK', 'พุ่งหลบ'], ['Digit1', 'ช่องสกิล 1'], ['Digit2', 'ช่องสกิล 2'], ['Digit3', 'ช่องสกิล 3'], ['Digit4', 'ช่องสกิล 4'], ['Digit5', 'ช่องสกิล 5'], ['Digit6', 'ช่องสกิล 6'], ['Tab', 'สลับหน้าปุ่มสกิล'], ['Digit7', 'สกิล God'], ['KeyR', 'ขัดท่าหรือปิดฉากบอส'], ['KeyV', 'เปลี่ยนธาตุ'], ['KeyG', 'เปิดปิดออโต้']]],
  ['ใช้ของและคุย', [['F1', 'ช่องลัด 1'], ['F2', 'ช่องลัด 2'], ['F3', 'ช่องลัด 3'], ['F4', 'ช่องลัด 4'], ['KeyT', 'ปุ่มกลางจอ ปุ่มแรก'], ['KeyY', 'ปุ่มกลางจอ ปุ่มที่สอง'], ['KeyH', 'ปุ่มกลางจอ ปุ่มที่สาม'], ['Slash', 'อีโมชัน']]],
  ['หน้าต่าง', [['KeyB', 'กระเป๋า'], ['KeyZ', 'สเตตัส'], ['KeyU', 'สกิล'], ['KeyC', 'อาชีพ'], ['KeyL', 'สมุดผจญภัย'], ['KeyO', 'คู่หู'], ['KeyP', 'เพื่อนและปาร์ตี้'], ['Digit9', 'กิลด์'], ['KeyM', 'แผนที่'], ['Digit0', 'ตั้งค่าออโต้'], ['KeyN', 'กลางวันหรือกลางคืน']]],
];
const ALL = DEEDS.flatMap(d => d[1].map(a => a[0])), SIGNS = { Space: 'Space', Tab: 'Tab', ShiftLeft: 'Shift', Minus: '-', Equal: '=', Backslash: '\\', IntlBackslash: '<', BracketLeft: '[', BracketRight: ']', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', Backquote: '`', Insert: 'Ins', Delete: 'Del', Home: 'Home', End: 'End', PageUp: 'PgUp', PageDown: 'PgDn', NumpadAdd: 'Num +', NumpadSubtract: 'Num -', NumpadMultiply: 'Num *', NumpadDivide: 'Num /', NumpadDecimal: 'Num .' };
const same = c => c === 'ShiftRight' ? 'ShiftLeft' : c;
/** may this key be chosen? Not Esc, Enter, the arrows, Ctrl and the like, nor those the browser keeps for itself */
export const allowed = c => typeof c === 'string' && (/^Key[A-Z]$|^Digit\d$|^Numpad\d$|^F([1-46-9]|10)$/.test(c) || Object.hasOwn(SIGNS, c));
/** what is written on a key */
export const cap = c => Object.hasOwn(SIGNS, c) ? SIGNS[c] : /^Numpad/.test(c) ? 'Num ' + c.slice(6) : c.replace(/^(Key|Digit)/, '');
const NAMED = Object.fromEntries(ALL.map(c => [cap(c), c]));

/** own = { the key from the start: the one he wants }, only what differs */
let own = {}, to = new Map(), dead = new Set(), walk = 'keys', run = true /* he runs without a key held for it, as he does under a finger that pushes the stick all the way */; const heard = [];
const at = c => own[c] || c;
function lay(m) { const L = ALL.map(c => Object.hasOwn(m, c) ? m[c] : c); if (!L.every(allowed) || new Set(L).size !== L.length) return false; own = Object.fromEntries(ALL.map((c, i) => [c, L[i]]).filter(([c, k]) => c !== k)); to = new Map(Object.entries(own).map(([c, k]) => [k, c])); dead = new Set(Object.keys(own).filter(c => !to.has(c))); return true; }
/** reads what was kept: rubbish changes nothing */
export function read(s) { let q = null; try { q = JSON.parse(s); } catch { /* as it comes */ } const m = q && typeof q.m === 'object' && q.m ? q.m : {}; lay({}); lay(m); walk = q?.walk === 'mouse' ? 'mouse' : 'keys'; run = q?.run !== false; }
const keep = () => { try { localStorage.setItem(KEEP, JSON.stringify({ m: own, walk, run })); } catch { /* until the page is closed */ } for (const f of heard) f(); };
export const keys = {
  get changed() { return to.size > 0; },
  /** which key does it now */
  of: at,
  get walk() { return walk; }, set walk(v) { walk = v === 'mouse' ? 'mouse' : 'keys'; keep(); },
  get run() { return run; }, set run(v) { run = !!v; keep(); },
  /** gives a deed another key. Whatever had that one takes the old one in return, so that nothing is ever without a key: its name comes back, or null; false = this key cannot be had */
  give(c, k) { k = same(k); if (!ALL.includes(c) || !allowed(k)) return false; const was = at(c), b = ALL.find(a => a !== c && at(a) === k) || null, m = { ...own, [c]: k }; if (b) m[b] = was; lay(m); keep(); return b; },
  reset() { lay({}); keep(); },
  /** a key that was pressed -> the one it stands for; '' = it does nothing any more */
  turn(c) { const k = same(c); return to.has(k) ? to.get(k) : dead.has(k) ? '' : c; },
  on(f) { heard.push(f); },
  /** the next key that is pressed belongs to f alone */
  wait(f) { waiting = f; },
};
let waiting = null;

/** what stands on the key that has this one written on it from the start: 'B' -> 'F6' */
export const sign = s => to.size && Object.hasOwn(NAMED, s) ? cap(at(NAMED[s])) : s;
const many = s => s.replace(/[A-Za-z0-9]+|\//g, sign), THAI = { press: '\\u0e01\\u0e14', key: '\\u0e1b\\u0e38\\u0e48\\u0e21', or: '\\u0e2b\\u0e23\\u0e37\\u0e2d', use: '\\u0e43\\u0e0a\\u0e49' }, AFTER = `(?:${THAI.press}|${THAI.key}|\\b[Pp]ress|\\b[Hh]old|\\u6309|\\u6309\\u4f4f) ?`, OR = `(?:${THAI.or}|\\bor|\\u6216) ?`;
/* whole rows of keys, and those whose name is nothing else (but F1 to F4 are floors of the undersea land, too); letters and numbers only behind a word like "press", and never the number of something ("press 2 times") */
const SPOT = /* made when it is first needed: an old browser that does not know how to look back keeps the words as they are */ () => { try { return new RegExp([
  'W A S D', '(?<![A-Za-z])Q(?: | and |\\u548c)E(?![A-Za-z])', '(?<![A-Za-z0-9])F1(?:-| [^\\s]+ |\\u81f3)F4(?![A-Za-z0-9])', `(?<=${AFTER}|${OR})(?:Space|Shift|Tab)(?![A-Za-z0-9])`, '(?<![A-Za-z0-9])Shift(?= \\u0e04\\u0e49\\u0e32\\u0e07)', `(?<=${AFTER})[1-6](?: \\u0e16\\u0e36\\u0e07 | to |\\u81f3|-)[1-6](?![A-Za-z0-9%])`, `(?<=${AFTER}|${OR})(?:F[1-4]|[B-HJ-Z])(?![A-Za-z0-9%]| ${THAI.use}|\\u952e\\u4e0d)`, '(?<=\\band |, )[B-HJ-Z](?= to )',
  `(?<=${AFTER})\\d(?![A-Za-z0-9%]|[.,]\\d| ?(?:\\u0e04\\u0e23\\u0e31\\u0e49\\u0e07|\\u0e04\\u0e19|\\u0e0a\\u0e34\\u0e49\\u0e19|\\u0e27\\u0e34|\\u0e19\\u0e32\\u0e17\\u0e35|\\u6b21|\\u79d2|times?\\b|sec|min))`, '(?<=\\bor )7(?= on your key)', '(?<=\\u4e0a\\u7684)7(?=\\u5373)', '(?<![A-Za-z0-9])\\d(?= key\\b|\\u952e)'].join('|'), 'g'); } catch { return null; } };
let spot;
/** a sentence of the game with the keys as they are now */
export const say = s => !to.size || typeof s !== 'string' || !(spot ??= SPOT() || 0) ? s : s.replace(spot, many);
/** the same for a list of keys, where every letter and number that stands alone is one: 'J หรือคลิกซ้าย', '1 2 3' */
export const row = s => !to.size || typeof s !== 'string' ? s : s.split(/([A-Za-z0-9/]+)/).map(sign).join('');

const typing = e => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName) && !/^(checkbox|radio)$/.test(e.target.type) || e.target?.isContentEditable;
/** the keys that are down, and what they stood for when they were pressed: what begins as one is let go as the same */
const down = new Map(), name = (e, c) => Object.defineProperty(e, 'code', { value: c, configurable: true });
export function pressed(e) {
  const c = e.code; if (waiting && !e.repeat) { const f = waiting; if (/^(Control|Alt|Meta|OS)/.test(c)) return; e.preventDefault(); e.stopImmediatePropagation(); down.set(c, ''); return void f(c); }
  if (!to.size) return; if (e.repeat && down.has(c)) { const k = down.get(c); if (k !== c) { name(e, k); if (k && !/^(Key|Digit)/.test(c)) e.preventDefault(); } return; } down.delete(c); if (e.ctrlKey || e.metaKey || e.altKey || typing(e)) return;
  /* in a window, and wherever no game is running, these two walk over the buttons and press them */ if ((c === 'Space' || c === 'Tab') && (e.target?.closest?.('dialog,#title,#emoP,#fallen button') || globalThis.document && !document.body.classList.contains('play'))) return; const k = keys.turn(c); if (k === c) return; down.set(c, k); name(e, k); /* what the browser itself would do with it: search, or go to the next button */ if (k && !/^(Key|Digit)/.test(c)) e.preventDefault(); }
export function released(e) { const c = e.code; if (!down.has(c)) return; const k = down.get(c); down.delete(c); if (k !== c) name(e, k); }
if (typeof window !== 'undefined' && typeof document !== 'undefined') { try { read(localStorage.getItem(KEEP)); } catch { /* nothing is kept here */ } addEventListener('keydown', pressed, true); addEventListener('keyup', released, true); addEventListener('blur', () => down.clear()); }
