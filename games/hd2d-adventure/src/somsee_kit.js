// The small parts of the owner's page (somsee.html): elements, how numbers and times are written, the line to the server, dialogs, forms, tables.
// Nothing of the game is read here, so the sign-in stands at once, before the big tables of things and lands have come (somsee_game.js).

export const $ = id => document.getElementById(id);
/** text goes in as text, never as markup: names and words come from other people */
export const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined && text !== null) e.textContent = text; return e; };
export const box = (cls, ...L) => { const e = el('div', cls); e.append(...L.flat().filter(q => q !== null && q !== undefined && q !== false)); return e; };
const NS = 'http://www.w3.org/2000/svg';
export const svg = (tag, a = {}, ...L) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); e.append(...L); return e; };
/** a line drawing of 24 x 24 */
export const sign = (d, cls = 'sg') => svg('svg', { viewBox: '0 0 24 24', class: cls, 'aria-hidden': 'true' }, ...d.split('|').map(p => svg('path', { d: p })));
export const SIGNS = { warn: 'M12 4L2.500 20h19z|M12 10v4.500|M12 17.300v.1', stop: 'M12 3a9 9 0 1 0 .1 0|M12 7.500v5.500|M12 16.300v.1', ok: 'M12 3a9 9 0 1 0 .1 0|M7.800 12.300l3 3 5.400-6', copy: 'M9 9h11v11H9z|M15 9V4H4v11h5', down: 'M12 4v11|M7 11l5 5 5-5|M4 20h16', again: 'M20 11a8 8 0 1 0-1.500 5.500|M20 5v6h-6', off: 'M14 4H5v16h9|M10 12h11|M17.500 8.500L21 12l-3.500 3.500', mute: 'M4 5h16v11h-8l-5 4v-4H4z|M9 8.500l6 4.500|M15 8.500l-6 4.500', eye: 'M2.500 12s3.500-6.500 9.500-6.500 9.500 6.500 9.500 6.500-3.500 6.500-9.500 6.500S2.500 12 2.500 12z|M12 9.300a2.700 2.700 0 1 0 .1 0', plus: 'M12 5v14|M5 12h14', gift: 'M4 11h16v9H4z|M3 7.500h18V11H3z|M12 7.500V20|M12 7.500C9 7.500 7 6 7.500 4.300S11 3.500 12 7.500c1-4 4-4.900 4.500-3.200S15 7.500 12 7.500' };

// ---- numbers and times
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
/** 1234567 -> 1,234,567 ; what is unknown is a dash. dec = figures behind the point, for small averages */
export const num = (n, dec = 0) => typeof n !== 'number' || !isFinite(n) ? '–' : n.toLocaleString('en-US', { maximumFractionDigits: dec });
/** averages: 7.4 but 312 */
export const avg = n => num(n, n < 100 ? 1 : 0);
/** shorter, for axes and narrow places: 1.2 ล้าน */
export const short = n => typeof n !== 'number' || !isFinite(n) ? '–' : Math.abs(n) >= 1e12 ? `${num(n / 1e12, 1)} ล้านล้าน` : Math.abs(n) >= 1e6 ? `${num(n / 1e6, Math.abs(n) < 1e8 ? 1 : 0)} ล้าน` : num(n, Math.abs(n) < 10 ? 1 : 0);
/** how many are in the game. on.open of 'look' counts everybody whose page is open, also those who were put out or have not pressed 'play' yet */
export const playing = q => q.on.n;
export const share = q => typeof q !== 'number' ? '–' : `${num(q * 100, q > 0 && q < 0.1 ? 1 : 0)}%`;
export const bytes = n => typeof n !== 'number' ? '–' : n >= 2 ** 40 ? `${num(n / 2 ** 40, 1)} TB` : n >= 2 ** 30 ? `${num(n / 2 ** 30, 1)} GB` : n >= 2 ** 20 ? `${num(n / 2 ** 20)} MB` : `${num(n / 1024)} KB`;
const F = o => { const f = new Intl.DateTimeFormat('th-TH', { hourCycle: 'h23', ...o }); return t => f.format(t); };
const fDay = F({ day: 'numeric', month: 'short' }), fYear = F({ day: 'numeric', month: 'short', year: 'numeric' }), fWeek = F({ weekday: 'short', day: 'numeric', month: 'short' }), fFull = F({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), fHour = F({ hour: '2-digit', minute: '2-digit' }), fSec = F({ hour: '2-digit', minute: '2-digit', second: '2-digit' });
/** all of it in the time zone of whoever looks, 24 hours, Thai names of the months */
export const hour = t => fHour(t), secs = t => fSec(t), day = t => new Date(t).getFullYear() === new Date().getFullYear() ? fDay(t) : fYear(t), week = t => fWeek(t), full = t => `${fFull(t)} เวลา ${fHour(t)} น.`;
export const when = t => !t ? '–' : new Date(t).toDateString() === new Date().toDateString() ? `วันนี้ ${hour(t)}` : `${day(t)} ${hour(t)}`;
/** seconds in words: 3 วัน 4 ชม. */
export const span = s => { s = Math.max(0, Math.round(s)); const d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60); return d ? `${num(d)} วัน${h ? ` ${h} ชม.` : ''}` : h ? `${h} ชม.${m ? ` ${m} นาที` : ''}` : m ? `${m} นาที` : `${s} วินาที`; };
const rough = s => s < 60 ? 'ไม่ถึงนาที' : s < 3600 ? `${Math.floor(s / 60)} นาที` : s < 86400 ? `${Math.floor(s / 3600)} ชม.` : `${num(Math.floor(s / 86400))} วัน`;
export const ago = t => !t ? '–' : Date.now() - t < 60e3 ? 'เมื่อครู่นี้' : `${rough((Date.now() - t) / 1000)}ที่แล้ว`;
export const ahead = t => `อีก ${rough((t - Date.now()) / 1000)}`;
/** a time with the exact one behind it for whoever points at it */
export const clock = (t, text = when(t)) => { const e = el('time', '', text); if (t) { e.dateTime = new Date(t).toISOString(); e.title = full(t); } return e; };
/** ms <-> the value of <input type=datetime-local>, both in the zone of the viewer */
export const toField = t => { const d = new Date(t), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; };
export const fromField = s => { const t = new Date(s).getTime(); return s && isFinite(t) ? t : 0; };

// ---- the line to the server
export class Miss extends Error { constructor(code, why, more = {}) { super(why); this.code = code; this.why = why; Object.assign(this, more); } }
/** up: did the last question get an answer? hear: who wants to know when that changes. shut: called when the server says that one is not signed in (any more) */
export const line = { up: true, hear: new Set(), shut: () => { } };
const turn = up => { if (line.up === up) return; line.up = up; for (const f of line.hear) f(up); };
const READ = new Set(['cash', 'cash-codes', 'coupon-codes', 'state', 'look', 'series', 'money', 'online', 'chat', 'census', 'find', 'who', 'notes', 'gifts', 'coupons', 'log', 'lines', 'login', 'watch', 'place']);
export async function ask(what, q = {}, most = 25000) {
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), most); let r = null, a = null;
  try { r = await fetch('./api/somsee', { method: 'POST', credentials: 'same-origin', cache: 'no-store', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...q, do: what }), signal: stop.signal }); a = await r.json(); } catch { /* no line, or an answer that is not ours: whatever stands before a server that is just starting says so in its own way */ } finally { clearTimeout(t); }
  if (!a || typeof a !== 'object') { turn(false); throw new Miss('line', READ.has(what) ? 'ต่อเซิร์ฟเวอร์ไม่ได้ในขณะนี้' : 'ไม่ได้รับคำตอบจากเซิร์ฟเวอร์ คำสั่งนี้อาจไปถึงแล้วหรือยังไม่ถึงก็ได้ ดูในรายการก่อนกดอีกครั้ง'); }
  turn(true); /* it holds, but there is something to know about it */ if (a.ok && typeof a.warn === 'string') toast(a.warn, true); if (a.ok) return a; if (r.status === 401 && a.code === 'key') line.shut();
  throw new Miss(a.code || 'error', a.why || 'เซิร์ฟเวอร์ทำคำสั่งนี้ไม่ได้ ลองใหม่อีกครั้ง', { wait: a.wait || 0, status: r.status });
}

// ---- buttons and short messages
export const button = (text, click, cls = '', icon = '') => { const b = el('button', 'bt ' + cls); b.type = 'button'; if (icon) b.append(sign(SIGNS[icon] || icon)); b.append(el('span', '', text)); if (click) b.onclick = click; return b; };
const open = [];
/** a short message at the foot of the page, or of the dialog that is open (what lies under a dialog cannot be read aloud) */
export function toast(text, bad = false) { let e = $('toast'); if (!e) { e = el('div'); e.id = 'toast'; } const host = open.at(-1)?.d || document.body; if (e.parentNode !== host) host.append(e); const p = el('p', bad ? 'bad' : ''); p.setAttribute('role', bad ? 'alert' : 'status'); p.append(sign(SIGNS[bad ? 'stop' : 'ok']), el('span', '', text)); e.append(p); while (e.children.length > 2) e.firstChild.remove(); setTimeout(() => p.remove(), bad ? 9000 : 4500); }
/** does something with the server, and until its answer is there the buttons are off: nothing is sent twice. say(text) shows what went wrong, else a toast does */
export async function busy(L, fn, say = null) { L = [L].flat().filter(Boolean); if (L.some(b => b.getAttribute('aria-busy') === 'true')) return null; const was = L.map(b => b.disabled), here = document.activeElement; for (const b of L) { b.disabled = true; b.setAttribute('aria-busy', 'true'); }
  try { return await fn(); } catch (e) { if (!(e instanceof Miss)) console.error(e); if (e.code !== 'key') (say || (s => toast(s, true)))(e instanceof Miss ? e.why : 'หน้านี้ทำคำสั่งไม่สำเร็จ ลองโหลดหน้าใหม่'); return null; }
  finally { L.forEach((b, i) => { b.disabled = was[i]; b.removeAttribute('aria-busy'); }); if (L.includes(here) && here.isConnected && document.activeElement === document.body) here.focus(); } }
/** copies text. Without https the new way does not exist, the old one does */
export async function copy(text) { let ok = false; try { await navigator.clipboard.writeText(text); ok = true; } catch { const t = el('textarea', 'vh'); t.value = text; (open.at(-1)?.d || document.body).append(t); t.select(); try { ok = document.execCommand('copy'); } catch { /* then by hand */ } t.remove(); } toast(ok ? 'คัดลอกแล้ว' : 'คัดลอกไม่ได้ ลองเลือกข้อความแล้วคัดลอกเอง', !ok); return ok; }
/** rows as a file that opens in Excel with its Thai letters. What begins like a formula is made plain: names come from other people */
export const csv = rows => rows.map(r => r.map(c => { let s = c === null || c === undefined ? '' : String(c); if (typeof c === 'string' && /^[=+\-@\t\r]/.test(s)) s = `'${s}`; return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }).join(',')).join('\r\n');
export function save(name, rows) { const a = el('a'), url = URL.createObjectURL(new Blob(['\ufeff' + csv(rows)], { type: 'text/csv;charset=utf-8' })), d = new Date(); a.href = url; a.download = `${name}-${toField(d).slice(0, 10)}.csv`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 30000); }

// ---- dialogs
/** o: { wide, cls, shut: called when it is closed } -> { d, body, foot, say(text, bad), close(), lock }. While lock is set it stays open */
export function dialog(title, o = {}) {
  const d = el('dialog', (o.wide ? 'wide ' : '') + (o.cls || '')), h = el('h2', '', title), x = el('button', 'x'), head = el('header'), body = el('div', 'db'), said = el('p', 'say'), foot = el('footer'), w = { d, h, body, foot, lock: false, back: document.activeElement }; x.type = 'button'; x.setAttribute('aria-label', 'ปิด'); x.onclick = () => w.close(); h.id = 'dh' + (dialog.n = (dialog.n || 0) + 1); d.setAttribute('aria-labelledby', h.id); said.setAttribute('role', 'alert'); said.hidden = true;
  w.say = (text, bad = true) => { said.hidden = !text; said.textContent = text || ''; said.classList.toggle('ok', !bad); }; w.close = () => { if (!w.lock && d.open) d.close(); };
  d.addEventListener('cancel', e => { if (w.lock) e.preventDefault(); }); d.addEventListener('close', () => { const i = open.indexOf(w); if (i >= 0) open.splice(i, 1); const t = $('toast'); if (t && d.contains(t)) (open.at(-1)?.d || document.body).append(t); d.remove(); if (w.back?.isConnected) w.back.focus(); o.shut?.(); });
  head.append(h, x); d.append(head, body, said, foot); document.body.append(d); d.showModal(); open.push(w); return w; }
/** asks once more. o: { title, text: words or parts, yes, bad, fill(w): more fields, go(w): what is done, awaited; true from it leaves the dialog open } -> was it done? */
export function sure(o) { return new Promise(ok => {
  let done = false; const w = dialog(o.title, { cls: 'ask', shut: () => ok(done) }); for (const t of [o.text].flat()) w.body.append(typeof t === 'string' ? el('p', '', t) : t); o.fill?.(w);
  const no = button('ยกเลิก', () => w.close()), yes = button(o.yes, async () => { w.say(''); w.lock = true; const r = await busy([yes, no], async () => ({ stay: await o.go(w) }), w.say); w.lock = false; if (r && r.stay !== true) { done = true; w.close(); } }, o.bad ? 'bad' : 'main'); w.yes = yes; w.foot.append(no, yes); (w.body.querySelector('input,select,textarea') || no).focus(); }); }

// ---- forms
let ids = 0;
/** a field with its name above it and a word of help below */
export function field(name, input, help = '', cls = '') { const e = el('div', 'fd ' + cls), l = el('label', '', name), id = input.id || (input.id = 'f' + ++ids); l.htmlFor = id; e.append(l, input); const s = el('small', '', help); s.id = id + 'h'; s.hidden = !help; input.setAttribute('aria-describedby', s.id); e.append(s); e.help = (t, bad = false) => { s.hidden = !t; s.textContent = t || ''; s.classList.toggle('bad', bad); if (bad) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid'); }; return e; }
export const input = (type, o = {}) => { const e = el(type === 'area' ? 'textarea' : 'input'); if (type !== 'area') e.type = type; if (type === 'number') e.inputMode = 'numeric'; e.autocomplete = 'off'; Object.assign(e, o); return e; };
/** L: [[value, words], ...] */
export const select = (L, v, change) => { const e = el('select'); for (const [k, t] of L) { const q = el('option', '', t); q.value = k; e.append(q); } if (v !== undefined) e.value = v; if (change) e.onchange = () => change(e.value); return e; };
/** a few choices side by side, one of them taken. L: [[value, words], ...] */
export function choice(name, L, v, change) { const e = el('div', 'ch'), id = 'c' + ++ids; e.setAttribute('role', 'radiogroup'); e.setAttribute('aria-label', name); for (const [k, t] of L) { const l = el('label'), i = el('input'); i.type = 'radio'; i.name = id; i.value = k; i.checked = k === v; i.onchange = () => { if (i.checked) { e.value = k; change?.(k); } }; l.append(i, el('span', '', t)); e.append(l); } e.value = v; e.set = k => { e.value = k; for (const i of e.querySelectorAll('input')) i.checked = i.value === String(k); }; return e; }
export const tick = (text, on, change) => { const l = el('label', 'tk'), i = el('input'); i.type = 'checkbox'; i.checked = !!on; i.onchange = () => change?.(i.checked); l.append(i, el('span', '', text)); l.box = i; return l; };
/** a whole number out of a field, inside its bounds; '' = d */
export const whole = (e, a, b, d = a) => { const n = Math.round(Number(String(e.value).replace(/[,\s]/g, ''))); return String(e.value).trim() === '' || !isFinite(n) ? d : clamp(n, a, b); };

// ---- lists and tables
/** head: [[words, 'n' = a number], ...]; rows: cells as words or elements. In a box of its own that scrolls sideways. o.cards: on a narrow screen every row becomes a card */
export function table(name, head, rows, o = {}) { const w = el('div', 'tw' + (o.cards ? ' cards' : '')), t = el('table'), h = el('tr'), b = el('tbody'); w.tabIndex = 0; w.setAttribute('role', 'region'); w.setAttribute('aria-label', name); for (const [s, c] of head) { const e = el('th', c || '', s); e.scope = 'col'; h.append(e); } const th = el('thead'); th.append(h); for (const r of rows) { const tr = el('tr'); r.forEach((c, i) => { const e = el(i || o.plain ? 'td' : 'th', head[i][1] || ''); if (!i && !o.plain) e.scope = 'row'; e.dataset.h = head[i][0]; e.append(c instanceof Node ? c : document.createTextNode(c ?? '–')); tr.append(e); }); b.append(tr); } t.append(th, b); w.append(t); return w; }
export const empty = (text, sub = '') => { const e = el('div', 'none'); e.append(el('p', '', text)); if (sub) e.append(el('small', '', sub)); return e; };
/** a white card with a heading. more: what stands at the right end of the heading */
export function card(name, more = [], cls = '') { const e = el('section', 'cd ' + cls), h = el('header'); if (name) { h.append(el('h3', '', name), ...[more].flat()); e.append(h); } const b = el('div', 'cb'); e.append(b); e.b = b; e.t = h.firstChild; return e; }
/** fills e again only if what it shows has changed, and gives the focus back to the part (data-k) that had it: a page that is asked every few seconds must not pull anything away from under a finger */
export function fill(e, q, draw) { const s = JSON.stringify(q); if (e.shown === s) return false; const a = document.activeElement, k = e.contains(a) ? a.dataset.k : null, y = e.scrollTop, xs = [...e.querySelectorAll('.tw')].map(w => w.scrollLeft); e.shown = s; e.replaceChildren(...[draw(q)].flat().filter(Boolean)); e.scrollTop = y; e.querySelectorAll('.tw').forEach((w, i) => { if (xs[i]) w.scrollLeft = xs[i]; }); if (k) [...e.querySelectorAll('[data-k]')].find(q => q.dataset.k === k)?.focus({ preventScroll: true }); return true; }
export const keep = { get(k, d) { try { const v = JSON.parse(localStorage.getItem('somsee-' + k)); return v ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('somsee-' + k, JSON.stringify(v)); } catch { /* then not */ } } };
