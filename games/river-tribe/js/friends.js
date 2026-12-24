/* เพื่อนบ้าน ฝั่งหน้าเกม: ติดต่อเซิร์ฟเวอร์ แผง "เพื่อน" และโหมดเยี่ยมหมู่บ้าน
   ไม่มีเซิร์ฟเวอร์ (เปิดจากไฟล์หรือหน้าเดโม) เกมหลักยังเล่นได้ครบ แผงนี้จะบอกที่เล่นออนไลน์แทน */
(function () {
'use strict';
const G = window.G, R = window.Rules, K = window.Social, V = G.village, U = G.ui, F = G.friends = {}, $ = q => document.querySelector(q);
const ON = !!window.RIVER_ONLINE, SITE = 'https://river-tribe.tanakonp99.workers.dev/', ID = 'river-tribe-id', PREV = 'river-tribe-prev', TAB = 'river-tribe-tab', EVERY = 45e3, im = U.im;
let id = null, last = null, busy = false, again = 0, claimed = false, force = false, began = 0, savedAt = 0, first = true, host = null, me = null, acting = false, timer = 0;
try { const q = JSON.parse(localStorage.getItem(ID)); if (q && K.CODE.test(q.code) && q.key) id = q; } catch (e) {}
const keep = () => { try { id ? localStorage.setItem(ID, JSON.stringify(id)) : localStorage.removeItem(ID); } catch (e) {} };
const esc = t => String(t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), face = l => im('f_scout' + (l | 0) % 3), bname = b => b ? R.BUILD[b.type].name : 'หมู่บ้าน';
const net = () => { const s = G.state(); return s.net || (s.net = { ack: 0, got: [], out: [], log: [] }); };
const rnd = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => (b % 36).toString(36)).join(''), op = () => rnd(16);
// bid = เบราว์เซอร์นี้ (จำไว้)  PAGE = หน้านี้ (ใหม่ทุกครั้งที่เปิด)
const PAGE = rnd(8), dev = () => id.bid + ':' + PAGE; if (id && !id.bid) { id.bid = rnd(8); keep(); }
// openExternalBrowser: LINE จะเปิดลิงก์ในเบราว์เซอร์หลักแทนเบราว์เซอร์ในแอป  ที่อื่นไม่มีผล
const link = q => location.origin + location.pathname + '?' + q + '&openExternalBrowser=1', linkOf = c => link('v=' + c), nap = ms => new Promise(r => setTimeout(r, ms));
const grown = s => !!s && (s.quest > 0 || s.b.length > 3 || s.collected > 0);
const calm = () => document.body.dataset.mode === 'village' && !G.battle.on && $('#modal').hidden && !V.place;

/** คืน {ok, ...} เสมอ  off = ติดต่อไม่ได้ชั่วคราว ลองใหม่ได้ */
async function call(path, body, o = {}) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 9000);
  try {
    const r = await fetch(location.pathname.replace(/[^/]*$/, 'api/') + path, { method: 'POST', signal: c.signal, keepalive: !!o.keepalive, headers: { 'content-type': 'application/json', ...(id ? { 'x-code': id.code, 'x-key': id.key } : {}) }, body: JSON.stringify(body || {}) });
    const q = await r.json(); return { ...q, status: r.status, off: r.status >= 500 || r.status === 429 };
  } catch (e) { return { ok: false, off: true, status: 0, why: 'ติดต่อเซิร์ฟเวอร์ไม่ได้ ลองใหม่อีกครั้ง' }; } finally { clearTimeout(t); }
}

/* ---- รับส่งข่าวกับเซิร์ฟเวอร์ */
const soon = ms => { clearTimeout(timer); timer = setTimeout(sync, ms); };
/** ของที่ลอยออกไปแล้วแต่ยังส่งไม่ถึง: ส่งซ้ำด้วยรหัสเดิม ถ้าปลายทางไม่รับก็คืนของ */
async function flush() {
  for (const o of [...net().out]) {
    const r = await call('act/' + o.to, { op: o.op, k: 'gift', g: o.g, n: o.n }), n = net(); if (r.off) return;
    n.out = n.out.filter(q => q.op !== o.op); if (!r.ok) { R.gain(G.state(), { [o.g]: o.n }); U.toast('ลอย' + R.RES[o.g] + 'ไม่สำเร็จ ได้คืนแล้ว: ' + r.why); }
    if (host && host.code === o.to && r.left) { host.left = r.left; bar(); } G.save(); U.refresh(true);
  }
}
async function sync() {
  if (!ON || !id || !G.running() || busy) { if (busy) again = 1; return false; } busy = true; clearTimeout(timer);
  try {
    if (!claimed && !await claim()) { again = 1; return false; }
    await flush(); const n = net(), sent = [...n.got], r = await call('sync', { dev: dev(), ack: n.ack, got: sent, save: G.state() }); if (r.moved) return away(); if (r.status === 401) return lost(); if (!r.ok) return false;
    if (r.saved) savedAt = Date.now(); last = r; const z = net(); z.got = z.got.filter(i => !sent.includes(i)); G.save();
    if (calm()) news(r); paint(); U.refresh(true); return !!r.saved;
  } finally { busy = false; soon(!claimed ? 4000 : again ? 800 : EVERY); again = 0; }
}
/** ส่งเซฟตอนนี้เลยและรอผล */
const syncNow = async () => { while (busy) await nap(80); return sync(); };
F.sync = sync;
const lost = () => { id = last = null; claimed = false; keep(); U.toast('เครื่องนี้ออกจากหมู่บ้านออนไลน์แล้ว หมู่บ้านในเครื่องยังเล่นต่อได้'); return false; };
/** จับจองสิทธิ์เขียนให้หน้านี้ แล้วเลือกเซฟที่ถูกต้อง: เครื่องอื่นเล่นล่าสุด = ใช้ของเซิร์ฟเวอร์  เบราว์เซอร์นี้เล่นล่าสุด = ใช้ของในเครื่องซึ่งใหม่กว่าเสมอ */
async function claim() {
  if (!calm()) return false; const r = await call('sync', { dev: dev(), claim: true }); if (r.status === 401) return lost(); if (!r.ok) return false;
  try { localStorage.setItem(TAB, PAGE); } catch (e) {}
  const s = r.save && r.by !== id.bid ? K.cleanSave(r.save) : null;
  if (s) { if (!calm()) return false; const mine = !force && Date.now() - began > 15e3 && grown(G.state()) && await choose(s, r.at); if (!mine) { G.adopt(s); last = null; first = true; U.toast('เล่นต่อจากเครื่องล่าสุดแล้ว', true); } }
  claimed = true; force = false; return true;
}
/** เล่นออฟไลน์มาพักหนึ่ง แล้วพบว่าอีกเครื่องก็เล่นไปด้วย: ให้ผู้เล่นเลือกเอง */
const sum = s => `เป้าหมาย ${Math.min(s.quest + 1, R.QUEST.length)}/${R.QUEST.length} ชาวเผ่า ${s.p.length} คน อาคาร ${s.b.length} หลัง`;
const choose = (s, at) => new Promise(res => { U.modal(`<div class="dlg wood"><h2>เลือกหมู่บ้านที่จะเล่นต่อ</h2><p class="c">ระหว่างที่เครื่องนี้ไม่มีสัญญาณ หมู่บ้านถูกเล่นที่เครื่องอื่นด้วย เลือกได้อันเดียว อีกอันจะหายไป</p><div class="opt"><button data-k="0"><b>จากเครื่องอื่น ${ago(at)}</b><small>${sum(s)}</small></button><button data-k="1"><b>จากเครื่องนี้</b><small>${sum(G.state())}</small></button></div></div>`); document.querySelectorAll('#modal [data-k]').forEach(b => b.onclick = () => { U.shut(); res(b.dataset.k === '1'); }); });
/** หมู่บ้านถูกเปิดที่อื่น: หยุดหน้านี้ก่อนที่จะเขียนทับกัน */
function away() {
  if (G.hold) return false; G.freeze(); clearTimeout(timer); const e = document.createElement('div'); e.id = 'away';
  e.innerHTML = '<div class="dlg wood" role="alertdialog" aria-labelledby="aw-h"><h2 id="aw-h">หมู่บ้านนี้เปิดเล่นอยู่ที่อื่น</h2><p class="c">เล่นได้ทีละเครื่อง หน้านี้จึงหยุดไว้ก่อน กดกลับมาเล่นที่นี่เพื่อเล่นต่อจากที่นั่น</p><div class="act"><button class="btn go">กลับมาเล่นที่นี่</button></div></div>'; document.body.append(e); const b = e.querySelector('button'); b.onclick = () => location.reload(); b.focus(); return false;
}
addEventListener('storage', e => { if (e.key === TAB && e.newValue && e.newValue !== PAGE && claimed) away(); });
function floatsOf(r, mine) { return [...r.lamps.map(l => ({ id: 'l' + (l.c || l.n) + l.at, k: 'krathong', lamp: l })), ...(mine ? r.par.filter(p => !net().got.includes(p.i)).map(p => ({ id: 'p' + p.i, k: 'float_' + p.g, par: p })) : [])]; }
const paint = () => { if (!host && last) V.setFloats(floatsOf(last, true), first); };
/** ข่าวจากเพื่อนบ้าน: ลงผลกับเกม จำไว้ในบันทึก แล้วเล่นภาพย้อนให้ดู */
function news(r) {
  const n = net(), s = G.state(), L = [], play = [];
  for (const e of r.ev) {
    if (e.i <= n.ack) continue; n.ack = e.i; let t = '', pic = 'krathong';
    if (e.k === 'help') { const q = R.friendHelp(s, e.b); t = 'ช่วยงานที่' + bname(q.b) + (q.k === 'time' ? ' เร็วขึ้น ' + U.sec(q.n) : ' ได้' + R.RES[q.k] + ' +' + q.n); pic = q.k === 'time' ? 'hammer' : q.k; if (q.b) play.push({ e, q }); }
    else if (e.k === 'lamp') t = 'ฝากกระทง “' + K.MSG[e.m] + '”'; else if (e.k === 'got') { t = 'รับ' + R.RES[e.g] + ' ' + e.a + ' ที่คุณลอยไปแล้ว ขอบคุณนะ'; pic = e.g; } else continue;
    L.push({ at: e.at, c: e.c, n: e.n, l: e.l, t, pic });
  }
  const fresh = first; first = false; if (!L.length) return; n.log = [...L].reverse().concat(n.log).slice(0, 14); G.save();
  const replay = () => { const by = new Map(); for (const p of play) { const k = p.e.c; by.has(k) ? by.get(k).push(p) : by.set(k, [p]); } let i = 0; for (const g of [...by.values()].slice(0, 5)) { const v = V.visitor({ look: g[0].e.l, name: g[0].e.n, wait: i++ * 1.6 + .2 }); for (const p of g.slice(0, 3)) V.visitorJob(v, p.q.b, () => cheer(p.q.b, p.q)); } };
  if (!fresh) { G.audio.play('done'); U.toast(L.length > 1 ? 'เพื่อนบ้านแวะมา ' + L.length + ' เรื่อง' : L[0].n + L[0].t, true); return replay(); }
  G.audio.play('done');
  U.modal(`<div class="dlg wood"><h2>ระหว่างที่คุณไม่อยู่</h2><div class="sc" style="max-height:46vh">${rows(L)}</div><div class="act"><button class="btn go" id="m-ok">ดูหมู่บ้าน</button></div></div>`);
  $('#m-ok').onclick = () => { U.shut(); replay(); };
}
const cheer = (b, q) => { V.burst(b, ['#98f4d2', '#fff4a4', '#ffffff']); const n = R.BUILD[b.type].size, [x, y] = G.iso(b.x + n / 2, b.y + n / 2, G.zAt(b.x, b.y)); V.fly.push({ x, y: y - 58, t: -.4, s: q.k === 'time' ? '−' + U.sec(q.n) : R.RES[q.k] + ' +' + q.n }); b.pop = 1; G.audio.play('hammer'); };
const ago = t => { const m = Math.max(0, Math.round((Date.now() - t) / 6e4)); return m < 2 ? 'เมื่อกี้' : m < 60 ? m + ' นาทีก่อน' : m < 1440 ? Math.round(m / 60) + ' ชม.ก่อน' : Math.round(m / 1440) + ' วันก่อน'; };
const rows = L => '<div class="nws">' + L.map(e => `<div class="pp">${face(e.l)}<span class="grow"><b>${esc(e.n)}</b><small>${esc(e.t)}</small></span>${im(e.pic, 'ic')}<small>${ago(e.at)}</small></div>`).join('') + '</div>';

/* ---- ชื่อเล่น */
/** ถามชื่อครั้งแรกที่จะทำอะไรกับหมู่บ้านอื่น  คืน true เมื่อมีตัวตนแล้ว */
function join(title, note) {
  if (id) return Promise.resolve(true);
  return new Promise(res => {
    let look = Math.random() * 3 | 0; U.modal(`<div class="dlg wood"><div class="hd"><h2>${title}</h2><button class="x" id="m-x" aria-label="ปิด">×</button></div><p>${note}</p><div class="looks" role="group" aria-label="หน้าตา">${[0, 1, 2].map(i => `<button data-l="${i}" aria-pressed="${i === look}" aria-label="หน้าตาแบบที่ ${i + 1}">${face(i)}</button>`).join('')}</div><label class="fld">ชื่อเล่น<input id="nm" maxlength="12" autocomplete="off" enterkeyhint="done" placeholder="เช่น ใบบัว"></label><small>ใช้ชื่อเล่นพอ ไม่ต้องใส่ชื่อจริงหรือเบอร์โทร คนที่มีลิงก์หมู่บ้านของคุณจะเห็นชื่อนี้</small><p id="nm-e" class="err" role="alert"></p><div class="act"><button class="btn go" id="m-ok">ใช้ชื่อนี้</button></div></div>`);
    const L = document.querySelectorAll('#modal [data-l]'), done = v => { U.shut(); res(v); }; L.forEach(b => b.onclick = () => { look = +b.dataset.l; L.forEach(q => q.setAttribute('aria-pressed', q === b)); G.audio.play('click'); });
    $('#m-x').onclick = () => done(false); const ok = $('#m-ok'), nm = $('#nm'); nm.focus({ preventScroll: true });
    nm.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') ok.click(); };
    ok.onclick = async () => {
      const name = K.cleanName(nm.value); if (!name) { $('#nm-e').textContent = 'พิมพ์ชื่อเล่นเป็นไทย อังกฤษ หรือตัวเลข'; return nm.focus(); }
      ok.disabled = true; const r = await call('new', { name, look }); if (!r.ok) { if ($('#nm-e')) { $('#nm-e').textContent = r.why; ok.disabled = false; } return; }
      id = { code: r.code, key: r.key, name: r.name, look, bid: rnd(8) }; keep(); const n = net(); n.ack = 0; n.got = []; first = claimed = false; began = Date.now(); if (me && V.actors.get(me)) V.actors.get(me).guest = 'scout' + look; G.save(); done(true); soon(300);
    };
  });
}

/* ---- แผงเพื่อน */
U.views.friends = () => {
  const hd = U.head('เพื่อนบ้าน');
  if (!ON) return hd + `<div class="info">แวะช่วยงาน ฝากกระทง และลอยของให้เพื่อน เล่นได้ในเวอร์ชันออนไลน์ หน้านี้เป็นเดโมสำหรับเล่นคนเดียว</div>${SITE ? `<a class="btn go" href="${SITE}" target="_blank" rel="noopener">เปิดเวอร์ชันออนไลน์</a>` : ''}`;
  const n = net(), paste = '<button class="btn sec" data-fr="paste">วางลิงก์ของเพื่อน</button>';
  if (!id) return hd + `<div class="sc"><div class="row frs">${im('krathong')}<p class="grow"><b>ให้เพื่อนแวะมาเที่ยวหมู่บ้านนี้</b><br>เพื่อนกดลิงก์แล้วเห็นหมู่บ้านทันที ช่วยงานได้ ฝากกระทงได้ และลอยของตามน้ำมาให้กันได้ หมู่บ้านจะถูกเก็บไว้บนเซิร์ฟเวอร์ให้เล่นต่อที่เครื่องอื่นได้ด้วย</p></div><div class="row sec"><button class="btn go" data-fr="open">เปิดหมู่บ้านให้เพื่อน</button>${paste}<button class="btn sec" data-fr="in">มีหมู่บ้านอยู่แล้ว</button></div></div>`;
  const nb = last ? last.nb : [];
  return hd + `<div class="sc"><div class="info row"><span class="grow"><b>ลิงก์หมู่บ้านของ${esc(id.name)}</b><br><span class="lnk">${esc(linkOf(id.code))}</span></span><button class="btn go" data-fr="share">ส่งลิงก์ให้เพื่อน</button></div>
  <div class="row"><b class="grow">เพื่อนบ้าน ${nb.length} จาก ${K.NB_MAX} หลัง</b>${paste}</div>${nb.length ? '<div class="list sec">' + nb.map(f => `<div class="pp nb">${face(f.l)}<b class="grow">${esc(f.n)}</b><button class="btn" data-fr="go" data-c="${f.c}">แวะ</button><button class="btn sec" data-fr="gift" data-c="${f.c}" data-n="${esc(f.n)}">ลอยของ</button><button class="x" data-fr="drop" data-c="${f.c}" data-n="${esc(f.n)}" aria-label="เลิกเป็นเพื่อนบ้านกับ${esc(f.n)}">×</button></div>`).join('') + '</div>' : '<div class="info">ยังไม่มีเพื่อนบ้าน ส่งลิงก์ให้เพื่อนสักคน เมื่อเขาช่วยงานหรือฝากกระทง บ้านของเขาจะมาอยู่ตรงนี้ให้แวะกลับได้</div>'}
  ${n.log.length ? '<b class="sec" style="display:block">ใครแวะมาบ้าง</b>' + rows(n.log) : ''}<div class="row sec"><button class="btn sec" data-fr="move">เล่นต่อที่เครื่องอื่น</button><button class="btn sec" data-fr="forget">ลบข้อมูลออนไลน์ของฉัน</button></div><small>${savedAt ? 'หมู่บ้านนี้เก็บไว้บนเซิร์ฟเวอร์แล้ว บันทึกล่าสุด' + ago(savedAt) : 'ยังไม่ได้บันทึกขึ้นเซิร์ฟเวอร์ในรอบนี้ เกมจะลองให้เอง'}</small></div>`;
};
F.count = () => last && !host ? last.par.filter(p => !net().got.includes(p.i)).length : 0;
const redraw = () => { if (U.isOpen('friends')) U.refresh(true); };
F.click = async d => {
  const c = d.c; G.audio.play('click');
  if (d.fr === 'open') { if (await join('เปิดหมู่บ้านให้เพื่อน', 'ตั้งชื่อเล่นและเลือกหน้าตาที่เพื่อนจะเห็น')) { await sync(); U.open('friends', { stay: 1 }); } }
  else if (d.fr === 'share') share();
  else if (d.fr === 'paste') paste();
  else if (d.fr === 'move') F.moveOut();
  else if (d.fr === 'in') F.moveIn();
  else if (d.fr === 'go') F.enter(c);
  else if (d.fr === 'gift') gift(c, d.n);
  else if (d.fr === 'drop') ask('เลิกเป็นเพื่อนบ้าน', `${esc(d.n)}จะเข้ามาช่วยงานหรือส่งของให้คุณไม่ได้อีก`, 'เลิกเป็นเพื่อนบ้าน', async () => { const r = await call('drop', { code: c }); if (!r.ok) return U.toast(r.why); last.nb = last.nb.filter(q => q.c !== c); await sync(); redraw(); });
  else if (d.fr === 'forget') ask('ลบข้อมูลออนไลน์', 'ลิงก์หมู่บ้าน รายชื่อเพื่อนบ้าน และของที่ยังลอยอยู่ และเซฟบนเซิร์ฟเวอร์จะหายไปถาวร หมู่บ้านในเครื่องนี้ยังเล่นต่อได้', 'ลบข้อมูล', async () => { const r = await call('forget'); if (!r.ok) return U.toast(r.why); id = last = null; claimed = false; savedAt = 0; keep(); const n = net(); n.log = []; n.got = []; n.ack = 0; V.setFloats([]); G.save(); U.toast('ลบข้อมูลออนไลน์แล้ว'); redraw(); });
};
function ask(t, p, yes, f) { U.modal(`<div class="dlg wood"><h2>${t}</h2><p class="c">${p}</p><div class="act"><button class="btn sec" id="m-no">ไม่ใช่ตอนนี้</button><button class="btn go" id="m-yes">${yes}</button></div></div>`); $('#m-no').onclick = U.shut; $('#m-yes').onclick = () => { U.shut(); f(); }; }
async function share() {
  await sync(); const url = linkOf(id.code), text = 'แวะมาหมู่บ้านริมธารของ' + id.name + 'หน่อย กดเปิดได้เลย';
  if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ title: 'เผ่าริมธาร', text, url }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(url); U.toast('คัดลอกลิงก์แล้ว วางส่งให้เพื่อนได้เลย', true); }
  catch (e) { U.modal(`<div class="dlg wood"><div class="hd"><h2>ลิงก์หมู่บ้าน</h2><button class="x" id="m-x" aria-label="ปิด">×</button></div><label class="fld">กดค้างเพื่อคัดลอก<input id="nm" readonly value="${esc(url)}"></label></div>`); $('#m-x').onclick = U.shut; $('#nm').select(); }
}
const codeIn = t => { const q = /[?&]v=([a-z2-9]{12})(?![a-z0-9])/.exec(t) || /^\s*([a-z2-9]{12})\s*$/.exec(t); return q && q[1]; };
function paste() {
  U.modal(`<div class="dlg wood"><div class="hd"><h2>แวะบ้านเพื่อน</h2><button class="x" id="m-x" aria-label="ปิด">×</button></div><label class="fld">ลิงก์ที่เพื่อนส่งให้<input id="nm" autocomplete="off" inputmode="url" enterkeyhint="go"></label><p id="nm-e" class="err" role="alert"></p><div class="act"><button class="btn go" id="m-ok">แวะไปดู</button></div></div>`);
  const nm = $('#nm'); nm.focus(); nm.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') $('#m-ok').click(); }; $('#m-x').onclick = U.shut;
  $('#m-ok').onclick = () => { const c = codeIn(nm.value); if (!c) { $('#nm-e').textContent = 'ลิงก์ไม่ครบ ลองคัดลอกมาใหม่ทั้งบรรทัด'; return; } U.shut(); F.enter(c); };
}
/** ลอยของ: จ่ายจากคลังทันที เก็บใส่คิวในเซฟ แล้วค่อยส่ง (เน็ตหลุดของไม่หาย) */
function gift(to, name) {
  const s = G.state(); let g = K.GOODS.find(k => s.res[k] >= 10) || 'food', n = 10, still = false;
  const show = () => {
    U.modal(`<div class="dlg wood"><div class="hd"><h2>ลอยของไปบ้าน${esc(name)}</h2><button class="x" id="m-x" aria-label="ปิด">×</button></div><div class="pick" role="group" aria-label="เลือกของ">${K.GOODS.map(k => `<button class="card" data-g="${k}" aria-pressed="${k === g}">${im(k)}<b>${R.RES[k]}</b><small>มี ${s.res[k]}</small></button>`).join('')}</div><div class="pick" role="group" aria-label="จำนวน">${K.AMOUNT.map(a => `<button class="card" data-a="${a}" aria-pressed="${a === n}" ${s.res[g] < a ? 'disabled' : ''}><b>${a}</b></button>`).join('')}</div><small>ส่งให้บ้านเดียวกันได้วันละ ${K.GIFT} ห่อ</small><div class="act"><button class="btn go" id="m-ok" ${s.res[g] < n ? 'disabled' : ''}>${im(g)}ปล่อยลอยตามน้ำ</button></div></div>`, still ? 'still' : ''); still = true;
    document.querySelectorAll('#modal [data-g]').forEach(b => b.onclick = () => { g = b.dataset.g; if (s.res[g] < n) n = [...K.AMOUNT].reverse().find(a => a <= s.res[g]) || 5; G.audio.play('click'); show(); }); document.querySelectorAll('#modal [data-a]').forEach(b => b.onclick = () => { n = +b.dataset.a; G.audio.play('click'); show(); });
    $('#m-x').onclick = U.shut; $('#m-ok').onclick = async () => {
      if (s.res[g] < n) return; U.shut(); if (!host) U.close(); R.pay(s, { [g]: n }); net().out.push({ op: op(), to, g, n }); G.save(); U.refresh(true); G.audio.play('place');
      if (host) V.floats.push({ id: 'my' + Math.random(), k: 'float_' + g, x: 5.4, y: 17.2, path: [[1.2, 9.4], [2.8, 12.6], [3.4, 14.4], [4.4, 16.2], [5.4, 17.2]], p: 0 }); else { V.sendFloat('float_' + g); G.pan(...G.iso(12.5, 18)); }
      if (busy) { again = 1; return; } busy = true; try { await flush(); } finally { busy = false; }
      U.toast(net().out.length ? 'สัญญาณไม่ดี จะส่งให้อีกครั้งเอง' : 'ลอยของไปหา' + name + 'แล้ว', !net().out.length); if (!host) soon(500);
    };
  }; show();
}

/* ---- เล่นต่อที่เครื่องอื่น */
const say = c => c.slice(0, 4) + ' ' + c.slice(4), moveCode = t => { const q = /[?&]m=([a-z2-9]{8})(?![a-z0-9])/.exec(t); if (q) return q[1]; const c = t.toLowerCase().replace(/[\s-]/g, ''); return K.MOVE.test(c) ? c : null; };
const prev = () => { try { const q = JSON.parse(localStorage.getItem(PREV)); return q && q.save && q.save.v === 1 ? q : null; } catch (e) { return null; } };
const stash = () => { if (!grown(G.state()) && !id) return; try { localStorage.setItem(PREV, JSON.stringify({ id, save: G.state() })); } catch (e) {} };
const fresh = () => { last = null; first = true; claimed = false; savedAt = 0; began = Date.now(); };
/** เครื่องเดิม: บันทึกให้เรียบร้อยก่อน แล้วออกรหัสใช้ครั้งเดียว */
F.moveOut = async () => {
  if (!ON) return; if (!await join('เล่นต่อที่เครื่องอื่น', 'ตั้งชื่อเล่นก่อน หมู่บ้านจะถูกเก็บไว้บนเซิร์ฟเวอร์ให้เครื่องอื่นเปิดต่อได้')) return;
  U.close(); U.shut(); U.refresh(); U.toast('กำลังบันทึกหมู่บ้าน'); const ok = await syncNow(); if (G.hold) return;       // ต้องไม่มีหน้าต่างค้าง ไม่งั้น claim จะรอ
  const r = ok ? await call('move') : { ok: false, why: 'ยังบันทึกหมู่บ้านไม่ได้ ตรวจสัญญาณแล้วลองใหม่อีกครั้ง' }, p = prev(); if (!r.ok) { G.audio.play('no'); return U.toast(r.why); } G.audio.play('done'); $('#toasts').replaceChildren();
  U.modal(`<div class="dlg wood"><div class="hd"><h2>เล่นต่อที่เครื่องอื่น</h2><button class="x" id="m-x" aria-label="ปิด">×</button></div><div class="sc"><ol class="how"><li>เปิดเว็บเกมนี้ในเครื่องหรือเบราว์เซอร์ใหม่</li><li>กด <b>มีหมู่บ้านอยู่แล้ว</b> แล้วใส่รหัสนี้</li></ol><p class="mv" aria-label="รหัสย้ายเครื่อง">${say(r.move)}</p><p class="c">ใช้ได้ครั้งเดียว ภายใน 15 นาที อย่าส่งให้คนอื่น เพราะใครมีรหัสนี้จะเข้ามาเล่นหมู่บ้านของคุณได้</p><details class="log"><summary>ตัวเลือกอื่น</summary><div class="opt"><button id="mv-in"><b>ใส่รหัสจากเครื่องอื่น</b><small>เปลี่ยนเบราว์เซอร์นี้ไปเล่นหมู่บ้านนั้นแทน</small></button>${p ? `<button id="mv-back"><b>กลับไปหมู่บ้านก่อนหน้า</b><small>${p.id ? 'ของ' + esc(p.id.name) + ' ' : ''}${sum(p.save)}</small></button>` : ''}<button id="mv-solo"><b>ออกจากเครื่องอื่นทั้งหมด</b><small>ใช้เมื่อเครื่องหายหรือเคยเผลอให้รหัสคนอื่น</small></button></div></details></div><div class="act"><button class="btn go" id="m-ok">คัดลอกเป็นลิงก์</button></div></div>`);
  $('#m-x').onclick = U.shut; $('#mv-in').onclick = () => F.moveIn(); if (p) $('#mv-back').onclick = back;
  $('#mv-solo').onclick = async () => { const q = await call('alone'); U.shut(); U.toast(q.ok ? 'ออกจากเครื่องอื่นทั้งหมดแล้ว' : q.why, q.ok); };
  $('#m-ok').onclick = async () => { const u = link('m=' + r.move); try { await navigator.clipboard.writeText(u); U.toast('คัดลอกแล้ว เปิดลิงก์นี้ในเครื่องใหม่ได้เลย', true); } catch (e) { $('.mv').innerHTML = `<input id="nm" readonly value="${esc(u)}">`; $('#nm').select(); } };
};
/** เครื่องใหม่: ใส่รหัส ดูชื่อหมู่บ้าน แล้วยืนยัน  คืน true เมื่อเข้าเล่นแล้ว */
F.moveIn = code => new Promise(res => {
  const out = v => { U.shut(); res(v); }, bad = t => { const e = $('#nm-e'); if (e) e.textContent = t; G.audio.play('no'); };
  const ask1 = why => {
    U.modal(`<div class="dlg wood"><div class="hd"><h2>เล่นหมู่บ้านที่มีอยู่แล้ว</h2><button class="x" id="m-x" aria-label="ปิด">×</button></div><p>ที่เครื่องเดิม กดปุ่มเพื่อน แล้วกดเล่นต่อที่เครื่องอื่น จะได้รหัส 8 ตัว</p><label class="fld">รหัส<input id="nm" maxlength="120" autocomplete="off" autocapitalize="none" spellcheck="false" enterkeyhint="go" placeholder="เช่น abcd 2345"></label><p id="nm-e" class="err" role="alert">${why || ''}</p><div class="act"><button class="btn go" id="m-ok">ต่อไป</button></div></div>`);
    const nm = $('#nm'), ok = $('#m-ok'); nm.focus({ preventScroll: true }); $('#m-x').onclick = () => out(false); nm.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') ok.click(); };
    ok.onclick = async () => { const c = moveCode(nm.value); if (!c) return bad('รหัสมี 8 ตัว เป็นตัวอักษรอังกฤษกับตัวเลข'); ok.disabled = true; await look(c); if ($('#m-ok') === ok) ok.disabled = false; };
  };
  const look = async c => {
    const r = await call('moved', { move: c, look: true }); if (!r.ok) return $('#nm-e') ? bad(r.why) : ask1(r.why);
    const s = G.state(), had = grown(s) || id; U.modal(`<div class="dlg wood"><h2>เล่นหมู่บ้านของ${esc(r.name)}ที่นี่</h2><div class="loot"><span>${face(r.look)}</span></div><p class="c">เครื่องเดิมจะหยุดไว้ และกลับไปเล่นที่เครื่องเดิมเมื่อไรก็ได้</p>${had ? '<div class="info">หมู่บ้านที่อยู่ในเบราว์เซอร์นี้ตอนนี้จะถูกเก็บไว้ สลับกลับได้ที่ปุ่มเล่นต่อที่เครื่องอื่น</div>' : ''}<div class="act"><button class="btn sec" id="m-no">ไม่ใช่ตอนนี้</button><button class="btn go" id="m-yes">เล่นต่อที่นี่</button></div></div>`);
    $('#m-no').onclick = () => out(false); $('#m-yes').onclick = async () => {
      $('#m-yes').disabled = true; while (busy) await nap(80); const q = await call('moved', { move: c }); if (!q.ok) return ask1(q.why); if (!id || id.code !== q.code) stash();
      id = { code: q.code, key: q.key, name: q.name, look: q.look, bid: rnd(8) }; keep(); fresh(); force = true; out(true); document.body.dataset.mode = 'village'; U.toast('กำลังเปิดหมู่บ้านของ' + q.name); if (G.running()) syncNow(); else G.play();
    };
  };
  code ? look(code) : ask1();
});
/** สลับกับหมู่บ้านก่อนหน้าในเบราว์เซอร์นี้ */
async function back() { while (busy) await nap(80); const p = prev(); U.shut(); if (!p) return; if (id) await syncNow(); const now = { id, save: G.state() }; try { localStorage.setItem(PREV, JSON.stringify(now)); } catch (e) { return U.toast('สลับไม่ได้ พื้นที่เก็บข้อมูลของเบราว์เซอร์เต็ม'); } id = p.id; keep(); fresh(); G.adopt(p.save); U.toast('กลับมาหมู่บ้านก่อนหน้าแล้ว', true); if (id) soon(200); }
F.title = () => { if (!ON || id) return; const b = document.createElement('button'); b.className = 'btn sec'; b.id = 'go2'; b.textContent = 'มีหมู่บ้านอยู่แล้ว'; $('.title').append(b); b.onclick = async () => { G.audio.start(); if (!await F.moveIn()) G.title(); }; };

/* ---- เยี่ยมหมู่บ้าน */
F.linked = () => { if (!ON) return {}; const q = location.search, c = { v: codeIn(q), m: moveCode(q) }; if (q) { try { history.replaceState(null, '', location.pathname); } catch (e) {} } return c; };
F.enter = async c => {
  if (id && c === id.code) { U.toast('นี่คือลิงก์หมู่บ้านของคุณเอง ส่งให้เพื่อนได้เลย'); return false; }
  const r = await call('v/' + c); if (!r.ok) { U.toast(r.why); G.audio.play('no'); return false; } if (!r.snap) { U.toast('หมู่บ้านนี้ยังไม่เปิดรับแขก'); return false; }
  U.close(); host = { code: c, name: r.name, look: r.look, left: r.left, s: K.hostState(r.snap, r.age, G.map(), Date.now()) }; G.setHost(host.s); V.setFloats(floatsOf(r), true); me = V.visitor({ look: id ? id.look : 0, name: 'คุณ', stay: true }); bar(); G.audio.play('place'); return true;
};
F.leave = () => { if (!host) return; host = me = null; acting = false; $('#visit').hidden = true; G.setHost(null); paint(); G.audio.play('click'); U.refresh(true); soon(400); };
const mine = () => G.running() || G.state().quest > 0 || G.state().b.length > 3;
function bar() {
  const e = $('#visit'), L = host.left; e.hidden = false;
  e.innerHTML = `<div class="vt wood">${face(host.look)}<span><b>หมู่บ้านของ${esc(host.name)}</b><small>${L.help > 0 ? `แตะอาคารเพื่อช่วยงาน เหลือ ${L.help} ครั้งวันนี้` : 'วันนี้ช่วยครบแล้ว พรุ่งนี้แวะมาใหม่ได้'}</small></span></div><div class="vb wood"><button class="btn sec" id="v-lamp">${im('krathong')}ฝากกระทง</button>${mine() ? `<button class="btn sec" id="v-gift" ${L.gift > 0 ? '' : 'disabled'}>${im('food')}ลอยของ</button>` : ''}<button class="btn go" id="v-home">${mine() ? 'กลับหมู่บ้าน' : 'สร้างหมู่บ้านของฉัน'}</button></div>`;
  $('#v-home').onclick = F.leave; $('#v-lamp').onclick = lamp; const g = $('#v-gift'); if (g) g.onclick = async () => { const h = host; if (await join('ลอยของให้' + esc(h.name), 'บอกชื่อเล่นให้เจ้าบ้านรู้ว่าใครส่งมา') && host === h) gift(h.code, h.name); };
}
const hello = () => join('บอก' + esc(host.name) + 'ว่าใครมาช่วย', 'ไม่ต้องสมัคร แค่ชื่อเล่นกับหน้าตา แล้วเจ้าบ้านจะเห็นตอนกลับมา');
F.canHelp = () => host && host.left.help > 0;
F.tap = async (h, sx, sy) => {
  if (!h || !host) return; if (h.float) return h.float.lamp && lampSay(h.float.lamp); if (h.guest) { h.guest.hop = 1; return; } if (h.p || h.pet) { const a = V.actors.get(h.p || h.pet); if (a) a.hop = 1; return; } if (!h.b) return;
  const b = h.b, at = host; if (R.BUILD[b.type].decor != null) return U.toast(R.BUILD[b.type].name + 'ของ' + at.name);
  if (at.left.help <= 0) { G.audio.play('no'); return U.toast('วันนี้ช่วยบ้านนี้ครบ ' + K.HELP + ' ครั้งแล้ว'); } if (acting) return; acting = true;
  try {
    if (!await hello() || host !== at) return; const q = { op: op(), k: 'help', b: b.id }; let r = await call('act/' + at.code, q); if (r.off) r = await call('act/' + at.code, q);
    if (host !== at) return; if (!r.ok) { G.audio.play('no'); return U.toast(r.why); }
    at.left = r.left; bar(); const e = R.friendHelp(at.s, b.id); G.audio.play('click');
    V.visitorJob(me, b, () => { cheer(b, e); if (r.gain) U.toast('ช่วย' + at.name + 'แล้ว ได้' + R.RES[r.gain.k] + ' ' + r.gain.n + ' ติดมือกลับบ้าน', true); });
    if (r.gain) { R.gain(G.state(), { [r.gain.k]: r.gain.n }); G.save(); }
  } finally { acting = false; }
};
const lampSay = l => { G.audio.play('guard'); U.toast(l.n + ': ' + K.MSG[l.m], true); };
async function lamp() {
  const at = host; if (acting || !await hello() || host !== at) return;
  U.modal(`<div class="dlg wood"><div class="hd"><h2>ฝากกระทงไว้หน้าบ้าน${esc(at.name)}</h2><button class="x" id="m-x" aria-label="ปิด">×</button></div><div class="msg">${K.MSG.map((t, i) => `<button class="card" data-m="${i}"><b>${t}</b></button>`).join('')}</div><small>กระทงจะลอยอยู่ 2 วัน ทุกคนที่แวะมาจะเห็นชื่อเล่นและข้อความนี้</small></div>`); $('#m-x').onclick = U.shut;
  document.querySelectorAll('#modal [data-m]').forEach(b => b.onclick = async () => { U.shut(); const q = { op: op(), k: 'lamp', m: +b.dataset.m }; let r = await call('act/' + at.code, q); if (r.off) r = await call('act/' + at.code, q); if (host !== at) return; if (!r.ok) { G.audio.play('no'); return U.toast(r.why); } at.left = r.left; V.setFloats(floatsOf(r), false); G.pan(...G.iso(8.5, 18.5)); G.audio.play('heal'); U.toast('ฝากกระทงแล้ว', true); });
}
/** แตะของลอยในหมู่บ้านตัวเอง */
F.pick = (f, x, y) => {
  if (f.lamp) return lampSay(f.lamp); const p = f.par, n = net(); if (!p || n.got.includes(p.i)) return;
  n.got.push(p.i); R.gain(G.state(), { [p.g]: p.a }); G.save(); V.floats = V.floats.filter(q => q !== f); G.audio.play('collect'); U.fly(p.g, p.a, x, y); U.toast(p.n + 'ลอย' + R.RES[p.g] + 'มาให้', true); U.refresh(true); soon(1500);
};
F.home = () => { if (last) V.setFloats(floatsOf(last, true), true); };
F.start = () => { began = Date.now(); if (!ON) return; if (id) soon(50); if (/\bLine\/|FBAN|FBAV|Instagram/i.test(navigator.userAgent)) U.tipOnce('inapp', 'กำลังเล่นในแอปแชต ย้ายไปเบราว์เซอร์หลักได้ที่ปุ่มเพื่อน'); };
document.addEventListener('visibilitychange', () => {
  if (!ON || !id || !G.running()) return; if (!document.hidden) return soon(300);
  if (claimed && !busy) { const n = net(); call('sync', { dev: dev(), ack: n.ack, got: n.got, save: G.state() }, { keepalive: true }); }
});
})();
