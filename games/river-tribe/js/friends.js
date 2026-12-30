/* เพื่อนบ้าน ฝั่งหน้าเกม: ติดต่อเซิร์ฟเวอร์ แผง "เพื่อน" และโหมดเยี่ยมหมู่บ้าน
   ไม่มีเซิร์ฟเวอร์ (เปิดจากไฟล์หรือหน้าเดโม) เกมหลักยังเล่นได้ครบ แผงนี้จะบอกที่เล่นออนไลน์แทน */
(function () {
'use strict';
const G = window.G, R = window.Rules, K = window.Social, V = G.village, U = G.ui, F = G.friends = {}, $ = q => document.querySelector(q);
const ON = !!window.RIVER_ONLINE, SITE = 'https://river-tribe.tanakonp99.workers.dev/', EVERY = 45e3, FAR = 120e3, CHASE = 12e3, im = U.im;      // CHASE: ถามข่าวถี่ขึ้นตอนมีโจร เผื่อเพื่อนไล่ให้ทัน
// id = ตัวตนออนไลน์  up = เวลาในเกมของเซฟล่าสุดที่ขึ้นเซิร์ฟเวอร์แล้ว  played = เล่นในเครื่องนี้ถึงไหนก่อนเปิดหน้านี้
let id = null, up = null, last = null, busy = false, again = 0, claimed = false, played = 0, run = 0, savedAt = 0, first = true, host = null, me = null, acting = false, timer = 0, stale = false, big = false, tk = null;
F.me = () => ({ id, up, run });
F.use = q => { id = q.id; up = q.up; run = q.run || 0; if (id && !id.bid) id.bid = rnd(8); };
F.begin = t => { played = t; };
/** ลูปหลักบอกว่าผู้เล่นเล่นจริงไปอีกกี่มิลลิวินาที ใช้ตัดสินว่าต้องถามก่อนเลือกเซฟไหม */
F.ran = ms => { run += ms; };
const keep = () => G.save();
const esc = t => String(t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), face = l => im('f_scout' + (l | 0) % 3), bname = b => b ? R.BUILD[b.type].name : 'หมู่บ้าน';
const net = () => { const s = G.state(); return s.net || (s.net = { ack: 0, got: [], out: [], log: [] }); };
const rnd = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => (b % 36).toString(36)).join(''), op = () => rnd(16);
// bid = เบราว์เซอร์นี้ (จำไว้กับตัวตน)  หน้า = สุ่มใหม่ทุกครั้งที่เปิด
const dev = () => id.bid + ':' + G.store.page;
// openExternalBrowser: LINE จะเปิดลิงก์ในเบราว์เซอร์หลักแทนเบราว์เซอร์ในแอป  ที่อื่นไม่มีผล
const link = q => location.origin + location.pathname + '?' + q + '&openExternalBrowser=1', linkOf = c => link('v=' + c), nap = ms => new Promise(r => setTimeout(r, ms));
const grown = s => !!s && (s.quest > 0 || s.b.length > 3 || s.collected > 0);
const calm = visit => (document.body.dataset.mode === 'village' || (visit && document.body.dataset.mode === 'visit')) && !G.battle.on && $('#modal').hidden && !V.place && !(G.world && G.world.busy());

/** คืน {ok, ...} เสมอ  off = ติดต่อไม่ได้ชั่วคราว ลองใหม่ได้ */
async function call(path, body, o = {}) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 9000);
  try {
    const r = await fetch(location.pathname.replace(/[^/]*$/, 'api/') + path, { method: 'POST', signal: c.signal, keepalive: !!o.keepalive, headers: { 'content-type': 'application/json', ...(o.as || id ? { 'x-code': (o.as || id).code, 'x-key': (o.as || id).key } : {}) }, body: JSON.stringify(body || {}) });
    const q = await r.json(); return { ...q, status: r.status, off: r.status >= 500 || r.status === 429 };
  } catch (e) { return { ok: false, off: true, status: 0, why: 'ติดต่อเซิร์ฟเวอร์ไม่ได้ ลองใหม่อีกครั้ง' }; } finally { clearTimeout(t); }
}

/* ---- รับส่งข่าวกับเซิร์ฟเวอร์ */
const soon = ms => { clearTimeout(timer); timer = setTimeout(sync, ms); };
/** ของที่ลอยออกไปแล้วแต่ยังส่งไม่ถึง: ส่งซ้ำด้วยรหัสเดิม ถ้าปลายทางไม่รับก็คืนของ */
async function flush() {
  for (const o of [...net().out]) {
    const r = await call('act/' + o.to, { op: o.op, k: 'gift', g: o.g, n: o.n }), n = net(); if (r.off) return;
    n.out = n.out.filter(q => q.op !== o.op); if (!r.ok && o.c) { const w = G.world && G.world.own.lake; if (w && w.crates < 60) w.crates++; else R.gain(G.state(), { wood: 10, food: 6 }); U.toast('ฝากลังไม่สำเร็จ ลังกลับมาที่คลังแล้ว: ' + r.why); } else if (!r.ok) { R.gain(G.state(), { [o.g]: o.n }); U.toast('ลอย' + R.RES[o.g] + 'ไม่สำเร็จ ได้คืนแล้ว: ' + r.why); }
    if (host && host.code === o.to && r.left) { host.left = r.left; bar(); } G.save(); U.refresh(true);
  }
}
async function sync() {
  if (stale) return false; if (!ON || !id || !G.running() || busy) { if (busy) again = 1; return false; } busy = true; clearTimeout(timer);
  try {
    if (!claimed && !await claim()) { again = 1; return false; }
    await flush(); const n = net(), sent = [...n.got], at = G.state().t, done = run, r = await call('sync', { dev: dev(), f: K.fmt(G.box().s), ack: n.ack, got: sent, save: G.box().s }); if (r.moved) return away(); if (r.status === 401) return lost(); if (r.status === 413 && !big) { big = true; U.toast('หมู่บ้านใหญ่เกินกว่าที่เซิร์ฟเวอร์เก็บได้ ยังเล่นในเครื่องนี้ได้ตามปกติ แต่ยังไม่มีสำเนาออนไลน์'); } if (!r.ok) return false;
    if (r.saved) { savedAt = Date.now(); up = at; run = Math.max(0, run - done); } last = r; const z = net(); z.got = z.got.filter(i => !sent.includes(i)); G.save();
    if (calm() && !(G.world && G.world.far())) news(r); else if (G.state().thief && (r.ev || []).some(e => e.k === 'chase' && e.i > net().ack)) G.state().thief.left = R.THIEF.stay * 1e3;   // เพื่อนไล่ทันแล้ว รอเล่าข่าวก่อน
    paint(); U.refresh(true); return !!r.saved;
  } finally { busy = false; const z = G.state().thief; if (!stale) soon(!claimed ? 4000 : again ? 800 : z ? Math.max(1500, Math.min(CHASE, z.left - 4000)) : G.world && G.world.far() ? FAR : EVERY); again = 0; }
}
/** ส่งเซฟตอนนี้เลยและรอผล */
const syncNow = async () => { while (busy) await nap(80); return sync(); };
F.sync = sync;
const quit = () => { tk = null; if (G.world && G.world.basin) G.world.basin.quit(); };
const lost = () => { quit(); id = last = up = null; claimed = false; G.store.forget(); keep(); U.toast('เครื่องนี้ออกจากหมู่บ้านออนไลน์แล้ว หมู่บ้านในเครื่องยังเล่นต่อได้'); return false; };
/** หมู่บ้านนี้ถูกเล่นด้วยเกมรุ่นใหม่กว่าหน้านี้แล้ว: หยุดส่ง บอกครั้งเดียว */
const outdated = () => { stale = true; clearTimeout(timer); U.modal('<div class="dlg wood"><h2>เกมมีรุ่นใหม่แล้ว</h2><p class="c">หมู่บ้านนี้ถูกเล่นด้วยเกมรุ่นใหม่ที่เครื่องอื่น โหลดหน้านี้ใหม่เพื่อเล่นต่อจากที่นั่น</p><div class="act"><button class="btn go" id="m-ok">โหลดหน้าใหม่</button></div></div>'); $('#m-ok').onclick = () => location.reload(); return false; };
/** จับจองสิทธิ์เขียนให้หน้านี้ แล้วเลือกเซฟด้วย K.pickSave  เซฟที่ไม่ได้เลือกถูกเก็บไว้ในเครื่อง ไม่หายไปไหน */
async function claim() {
  if (!calm(true)) return false; const r = await call('sync', { dev: dev(), f: K.FMT, claim: true }); if (r.status === 401) return lost(); if (r.old) return outdated(); if (!r.ok || G.hold) return false;
  const s = r.save ? K.cleanSave(r.save) : null, mine = G.state(); if (r.save && !s) return outdated();
  let how = K.pickSave({ srv: s && s.t, same: r.by === id.bid, played, run, up, at: r.at, grown: grown(mine) });
  if (how !== 'mine') {
    if (!calm(true)) return false;
    if (how === 'ask') { how = await choose('ระหว่างที่เครื่องนี้ไม่มีสัญญาณ หมู่บ้านถูกเล่นที่เครื่องอื่นด้วย', 'จากเครื่องอื่น ' + ago(r.at), s) ? 'mine' : 'server'; if (!G.store.stash({ id, up: null, run: 0, s: how === 'mine' ? s : G.box().s, alt: 1 })) U.toast('พื้นที่เก็บข้อมูลของเบราว์เซอร์เต็ม เก็บอีกหมู่บ้านไว้ไม่ได้'); }
    if (how === 'server') { up = s.t; run = 0; last = null; first = true; G.adopt(s); if (r.by !== id.bid) U.toast('เล่นต่อจากเครื่องล่าสุดแล้ว', true); }
  }
  claimed = true; return true;
}
/** หมู่บ้านเดียวกันมีสองชุด: ให้ผู้เล่นเลือกเอง  คืน true เมื่อเลือกชุดที่กำลังเปิดอยู่ */
const sum = s => `เป้าหมาย ${Math.min(R.goal(s) + 1, R.QUEST.length)}/${R.QUEST.length} ชาวเผ่า ${s.p.length} คน อาคาร ${s.b.length} หลัง`;
const choose = (why, name, s, here = 'จากเครื่องนี้') => new Promise(res => { U.modal(`<div class="dlg wood"><h2>เลือกหมู่บ้านที่จะเล่นต่อ</h2><p class="c">${why} เลือกอันที่จะเล่นต่อ อีกอันจะเก็บไว้ในเบราว์เซอร์นี้ สลับดูได้ที่ปุ่มเพื่อน</p><div class="opt"><button data-k="0"><b>${name}</b><small>${sum(s)}</small></button><button data-k="1"><b>${here}</b><small>${sum(G.state())}</small></button></div></div>`); document.querySelectorAll('#modal [data-k]').forEach(b => b.onclick = () => { U.shut(); res(b.dataset.k === '1'); }); });
/** พบการเล่นจากแท็บที่เปิดเกมรุ่นก่อนค้างไว้ */
F.found = async e => {
  do { await nap(200); if (G.hold) return; } while (busy || !calm());       // รอให้กลับถึงหมู่บ้านตัวเองและไม่มีหน้าต่างอื่นค้าง คำถามนี้ต้องไม่ถูกทับ
  const stay = await choose('แท็บที่เปิดค้างไว้ตั้งแต่ก่อนเกมอัปเดตถูกเล่นต่อไปด้วย', 'จากแท็บที่เปิดค้างไว้ ' + ago(e.s.t), e.s, 'ที่เปิดอยู่ตอนนี้');
  if (stay ? G.store.stash(e) : swap(e, '-')) G.store.seen(e.s); else U.toast('สลับไม่ได้ พื้นที่เก็บข้อมูลของเบราว์เซอร์เต็ม');
};
/** หมู่บ้านถูกเปิดที่อื่น: หยุดหน้านี้ก่อนที่จะเขียนทับกัน */
const away = F.away = () => {
  if (G.hold) return false; G.freeze(); clearTimeout(timer); const e = document.createElement('div'); e.id = 'away';
  e.innerHTML = '<div class="dlg wood" role="alertdialog" aria-labelledby="aw-h"><h2 id="aw-h">หมู่บ้านนี้เปิดเล่นอยู่ที่อื่น</h2><p class="c">เล่นได้ทีละเครื่อง หน้านี้จึงหยุดไว้ก่อน กดกลับมาเล่นที่นี่เพื่อเล่นต่อจากที่นั่น</p><div class="act"><button class="btn go">กลับมาเล่นที่นี่</button></div></div>'; document.body.append(e); const b = e.querySelector('button'); b.onclick = () => location.reload(); b.focus(); return false;
};
function floatsOf(r, mine) { return [...r.lamps.map(l => ({ id: 'l' + (l.c || l.n) + l.at, k: 'krathong', lamp: l })), ...(mine ? r.par.filter(p => !net().got.includes(p.i)).map(p => ({ id: 'p' + p.i, k: 'float_' + p.g, par: p })) : [])]; }
const paint = () => { if (!host && last) V.setFloats(floatsOf(last, true), first); };
/** ข่าวจากเพื่อนบ้าน: ลงผลกับเกม จำไว้ในบันทึก แล้วเล่นภาพย้อนให้ดู */
function news(r) {
  const n = net(), s = G.state(), L = [], play = [];
  for (const e of r.ev) {
    if (e.i <= n.ack) continue; n.ack = e.i; let t = '', pic = 'krathong';
    if (e.k === 'help') { const q = R.friendHelp(s, e.b); const wet = q.b && q.b.beds && q.k === 'time'; t = (wet ? 'รดน้ำ' : 'ช่วยงานที่') + bname(q.b) + (wet ? ' ผักโต' : '') + (q.k === 'time' ? (wet ? '' : ' ') + 'เร็วขึ้น ' + U.sec(q.n) : ' ได้' + R.RES[q.k] + ' +' + q.n); pic = wet ? 'water' : q.k === 'time' ? 'hammer' : q.k; if (q.b) play.push({ e, q }); }
    else if (e.k === 'chase') { const q = R.friendChase(s); t = (q.b ? 'ไล่โจรให้ ได้คืน' : 'ช่วยเฝ้าสวน ได้') + Object.entries(q.got).map(([k, n]) => R.RES[k] + ' ' + n).join(' และ'); pic = 'sack'; if (q.b) play.push({ e, q: { b: q.b, k: 'got', got: q.got } }); }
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
const cheer = (b, q) => { if (b.beds && q.k === 'time') V.sprinkle(b); else V.burst(b, ['#98f4d2', '#fff4a4', '#ffffff']); const n = R.BUILD[b.type].size, [x, y] = G.iso(b.x + n / 2, b.y + n / 2, G.zAt(b.x, b.y)); V.fly.push({ x, y: y - 58, t: -.4, s: q.got ? 'ได้ผักคืน' : q.k === 'time' ? '−' + U.sec(q.n) : R.RES[q.k] + ' +' + q.n }); b.pop = 1; G.audio.play('hammer'); };
const ago = t => { const m = Math.max(0, Math.round((Date.now() - t) / 6e4)); return m < 2 ? 'เมื่อกี้' : m < 60 ? m + ' นาทีก่อน' : m < 1440 ? Math.round(m / 60) + ' ชม.ก่อน' : Math.round(m / 1440) + ' วันก่อน'; };
const rows = L => '<div class="nws">' + L.map(e => `<div class="pp">${face(e.l)}<span class="grow"><b>${esc(e.n)}</b><small>${esc(e.t)}</small></span>${im(e.pic, 'ic')}<small>${ago(e.at)}</small></div>`).join('') + '</div>';

/* ---- ชื่อเล่น */
/** ถามชื่อครั้งแรกที่จะทำอะไรกับหมู่บ้านอื่น  คืน true เมื่อมีตัวตนแล้ว */
async function join(title, note) {
  G.play(); if (id) { if (!claimed) await syncNow(); return !G.hold && !!id; }      // หน้าที่เปิดค้างไว้: อ่านตัวตนและเซฟล่าสุดก่อน
  return new Promise(res => {
    let look = Math.random() * 3 | 0; U.modal(`<div class="dlg wood"><div class="hd"><h2>${title}</h2><button class="x" id="m-x" aria-label="ปิด">×</button></div><p>${note}</p><div class="looks" role="group" aria-label="หน้าตา">${[0, 1, 2].map(i => `<button data-l="${i}" aria-pressed="${i === look}" aria-label="หน้าตาแบบที่ ${i + 1}">${face(i)}</button>`).join('')}</div><label class="fld">ชื่อเล่น<input id="nm" maxlength="12" autocomplete="off" enterkeyhint="done" placeholder="เช่น ใบบัว"></label><small>ใช้ชื่อเล่นพอ ไม่ต้องใส่ชื่อจริงหรือเบอร์โทร คนที่มีลิงก์หมู่บ้านของคุณจะเห็นชื่อนี้</small><p id="nm-e" class="err" role="alert"></p><div class="act"><button class="btn go" id="m-ok">ใช้ชื่อนี้</button></div></div>`);
    const L = document.querySelectorAll('#modal [data-l]'); let over = false; const done = v => { over = true; U.shut(); res(v); }; L.forEach(b => b.onclick = () => { look = +b.dataset.l; L.forEach(q => q.setAttribute('aria-pressed', q === b)); G.audio.play('click'); });
    $('#m-x').onclick = () => done(false); const ok = $('#m-ok'), nm = $('#nm'); nm.focus({ preventScroll: true });
    nm.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') ok.click(); };
    ok.onclick = async () => {
      const name = K.cleanName(nm.value); if (!name) { $('#nm-e').textContent = 'พิมพ์ชื่อเล่นเป็นไทย อังกฤษ หรือตัวเลข'; return nm.focus(); }
      ok.disabled = true; const r = await call('new', { name, look }); if (over || G.hold || id) { if (r.ok) call('forget', {}, { as: r }); if (!over) done(false); return; }      // ปิดหน้าต่างหรือเปลี่ยนหมู่บ้านไปแล้วระหว่างรอ
      if (!r.ok) { if ($('#nm-e')) { $('#nm-e').textContent = r.why; ok.disabled = false; } return; }
      id = { code: r.code, key: r.key, name: r.name, look, bid: rnd(8) }; up = null; const n = net(); n.ack = 0; n.got = []; first = claimed = false; if (me && V.actors.get(me)) V.actors.get(me).guest = 'scout' + look; G.save(); done(true); soon(50);
    };
  });
}

/* ---- แผงเพื่อน */
U.views.friends = () => {
  const hd = U.head('เพื่อนบ้าน');
  if (!ON) return hd + `<div class="info">แวะช่วยงาน ฝากกระทง และลอยของให้เพื่อน เล่นได้ในเวอร์ชันออนไลน์ หน้านี้เป็นเดโมสำหรับเล่นคนเดียว</div>${SITE ? `<a class="btn go" href="${SITE}" target="_blank" rel="noopener">เปิดเวอร์ชันออนไลน์</a>` : ''}`;
  const n = net(), kin = others(), paste = '<button class="btn sec" data-fr="paste">วางลิงก์ของเพื่อน</button>';
  if (!id) return hd + `<div class="sc"><div class="row frs">${im('krathong')}<p class="grow"><b>ให้เพื่อนแวะมาเที่ยวหมู่บ้านนี้</b><br>เพื่อนกดลิงก์แล้วเห็นหมู่บ้านทันที ช่วยงานได้ ฝากกระทงได้ และลอยของตามน้ำมาให้กันได้ หมู่บ้านจะถูกเก็บไว้บนเซิร์ฟเวอร์ให้เล่นต่อที่เครื่องอื่นได้ด้วย</p></div><div class="row sec"><button class="btn go" data-fr="open">เปิดหมู่บ้านให้เพื่อน</button>${paste}<button class="btn sec" data-fr="in">มีหมู่บ้านอยู่แล้ว</button></div>${kin}</div>`;
  const nb = last ? last.nb : [];
  return hd + `<div class="sc"><div class="info row"><span class="grow"><b>ลิงก์หมู่บ้านของ${esc(id.name)}</b><br><span class="lnk">${esc(linkOf(id.code))}</span></span><button class="btn go" data-fr="share">ส่งลิงก์ให้เพื่อน</button></div>
  <div class="row"><b class="grow">เพื่อนบ้าน ${nb.length} จาก ${K.NB_MAX} หลัง</b>${paste}</div>${nb.length ? '<div class="list sec">' + nb.map(f => `<div class="pp nb">${face(f.l)}<b class="grow">${esc(f.n)}</b><button class="btn" data-fr="go" data-c="${f.c}">แวะ</button><button class="btn sec" data-fr="gift" data-c="${f.c}" data-n="${esc(f.n)}">ลอยของ</button><button class="x" data-fr="drop" data-c="${f.c}" data-n="${esc(f.n)}" aria-label="เลิกเป็นเพื่อนบ้านกับ${esc(f.n)}">×</button></div>`).join('') + '</div>' : '<div class="info">ยังไม่มีเพื่อนบ้าน ส่งลิงก์ให้เพื่อนสักคน เมื่อเขาช่วยงานหรือฝากกระทง บ้านของเขาจะมาอยู่ตรงนี้ให้แวะกลับได้</div>'}
  ${n.log.length ? '<b class="sec" style="display:block">ใครแวะมาบ้าง</b>' + rows(n.log) : ''}<div class="row sec"><button class="btn sec" data-fr="move">เล่นต่อที่เครื่องอื่น</button><button class="btn sec" data-fr="in">ใส่รหัสจากเครื่องอื่น</button><button class="btn sec" data-fr="forget">ลบข้อมูลออนไลน์ของฉัน</button></div>${kin}<small>${savedAt ? 'หมู่บ้านนี้เก็บไว้บนเซิร์ฟเวอร์แล้ว บันทึกล่าสุด' + ago(savedAt) : 'ยังไม่ได้บันทึกขึ้นเซิร์ฟเวอร์ในรอบนี้ เกมจะลองให้เอง'}</small></div>`;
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
  else if (d.fr === 'back') back(d.k);
  else if (d.fr === 'go') F.enter(c);
  else if (d.fr === 'gift') gift(c, d.n);
  else if (d.fr === 'drop') ask('เลิกเป็นเพื่อนบ้าน', `${esc(d.n)}จะเข้ามาช่วยงานหรือส่งของให้คุณไม่ได้อีก`, 'เลิกเป็นเพื่อนบ้าน', async () => { const r = await call('drop', { code: c }); if (!r.ok) return U.toast(r.why); last.nb = last.nb.filter(q => q.c !== c); await sync(); redraw(); });
  else if (d.fr === 'forget') ask('ลบข้อมูลออนไลน์', 'ลิงก์หมู่บ้าน รายชื่อเพื่อนบ้าน ของที่ยังลอยอยู่ เซฟบนเซิร์ฟเวอร์ และประตูของคุณในลุ่มน้ำจะหายไปถาวร หมู่บ้านในเครื่องนี้ยังเล่นต่อได้', 'ลบข้อมูล', async () => { const who = id, r = await call('forget'); if (!r.ok) return U.toast(r.why); if (id !== who) return; quit(); id = last = up = null; claimed = false; savedAt = 0; G.store.forget(); const n = net(); n.log = []; n.got = []; n.ack = 0; V.setFloats([]); G.save(); U.toast('ลบข้อมูลออนไลน์แล้ว'); redraw(); });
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
  if (net().out.length >= K.OUT) { G.audio.play('no'); return U.toast('มีของรอส่งอยู่ ' + K.OUT + ' ห่อแล้ว รอให้สัญญาณกลับมาก่อน'); }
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
const same = e => (e.id ? e.id.code : '') === (id ? id.code : ''), whose = e => e.alt && same(e) ? 'อีกชุดของหมู่บ้านนี้' : e.id ? 'หมู่บ้านของ' + esc(e.id.name) : 'หมู่บ้านที่เล่นในเครื่องนี้';
/** รายชื่อหมู่บ้านอื่นที่เก็บไว้ในเบราว์เซอร์นี้ */
const others = () => { const A = G.store.prev(), L = A.filter(e => !e.alt || same(e) || !A.some(q => !q.alt && q.id && e.id && q.id.code === e.id.code)); return      /* อีกชุดของหมู่บ้านอื่น ให้สลับไปหมู่บ้านนั้นก่อน */ L.length ? `<b class="sec" style="display:block">หมู่บ้านอื่นในเบราว์เซอร์นี้</b><div class="opt">${L.reverse().map(e => `<button data-fr="back" data-k="${esc(e.k)}"><b>${whose(e)}</b><small>${sum(e.s)} เล่นล่าสุด${ago(e.s.t)}</small></button>`).join('')}</div>` : ''; };
const busyHere = () => { if (G.hold) return true; if (calm()) return false; U.toast('ลองกดใหม่อีกครั้งเมื่ออยู่ในหมู่บ้าน'); return true; };
/** เครื่องเดิม: บันทึกให้เรียบร้อยก่อน แล้วออกรหัสใช้ครั้งเดียว  ระหว่างรอผู้เล่นอาจไปทำอย่างอื่น จึงเช็กก่อนเปิดหน้าต่างทุกครั้ง */
F.moveOut = async () => {
  if (!ON) return; if (!await join('เล่นต่อที่เครื่องอื่น', 'ตั้งชื่อเล่นก่อน หมู่บ้านจะถูกเก็บไว้บนเซิร์ฟเวอร์ให้เครื่องอื่นเปิดต่อได้')) return;
  U.close(); U.shut(); U.refresh(); U.toast('กำลังบันทึกหมู่บ้าน'); const ok = await syncNow(); if (busyHere()) return;       // ต้องไม่มีหน้าต่างค้าง ไม่งั้น claim จะรอ
  const r = ok ? await call('move') : { ok: false, why: 'ยังบันทึกหมู่บ้านไม่ได้ ตรวจสัญญาณแล้วลองใหม่อีกครั้ง' }; if (!r.ok) { G.audio.play('no'); return U.toast(r.why); } if (busyHere()) return; G.audio.play('done'); $('#toasts').replaceChildren();
  U.modal(`<div class="dlg wood"><div class="hd"><h2>เล่นต่อที่เครื่องอื่น</h2><button class="x" id="m-x" aria-label="ปิด">×</button></div><div class="sc"><ol class="how"><li>เปิดเว็บเกมนี้ในเครื่องหรือเบราว์เซอร์ใหม่</li><li>กด <b>มีหมู่บ้านอยู่แล้ว</b> แล้วใส่รหัสนี้</li></ol><p class="mv" aria-label="รหัสย้ายเครื่อง">${say(r.move)}</p><p class="c">ใช้ได้ครั้งเดียว ภายใน 15 นาที อย่าส่งให้คนอื่น เพราะใครมีรหัสนี้จะเข้ามาเล่นหมู่บ้านของคุณได้</p><details class="log"><summary>เครื่องหาย หรือเผลอให้รหัสคนอื่น</summary><div class="opt"><button id="mv-solo"><b>ออกจากเครื่องอื่นทั้งหมด</b><small>เหลือเครื่องนี้เครื่องเดียวที่เล่นหมู่บ้านนี้ได้ รหัสด้านบนจะใช้ไม่ได้ด้วย</small></button></div></details></div><div class="act"><button class="btn go" id="m-ok">คัดลอกเป็นลิงก์</button></div></div>`);
  $('#m-x').onclick = U.shut;
  $('#mv-solo').onclick = async () => { const q = await call('alone'); U.shut(); U.toast(q.ok ? 'ออกจากเครื่องอื่นทั้งหมดแล้ว' : q.why, q.ok); };
  $('#m-ok').onclick = async () => { const u = link('m=' + r.move); try { await navigator.clipboard.writeText(u); U.toast('คัดลอกแล้ว เปิดลิงก์นี้ในเครื่องใหม่ได้เลย', true); } catch (e) { $('.mv').innerHTML = `<input id="nm" readonly value="${esc(u)}">`; $('#nm').select(); } };
};
/** เครื่องใหม่: ใส่รหัส ดูชื่อหมู่บ้าน แล้วยืนยัน  คืน true เมื่อเข้าเล่นแล้ว
    ไม่มีอะไรในเครื่องเปลี่ยนจนกว่าจะได้เซฟของหมู่บ้านนั้นมาอยู่ในมือ */
F.moveIn = code => new Promise(res => {
  let over = false; const key = [...crypto.getRandomValues(new Uint8Array(24))].map(b => b.toString(16).padStart(2, '0')).join('');       // กุญแจของเครื่องนี้ ส่งซ้ำได้ถ้าคำตอบหายกลางทาง
  const out = v => { over = true; U.shut(); res(v); }, bad = t => { const e = $('#nm-e'); if (e) e.textContent = t; G.audio.play('no'); };
  const ask1 = (why, c) => {
    U.modal(`<div class="dlg wood"><div class="hd"><h2>เล่นหมู่บ้านที่มีอยู่แล้ว</h2><button class="x" id="m-x" aria-label="ปิด">×</button></div><p>ที่เครื่องเดิม กดปุ่มเพื่อน แล้วกดเล่นต่อที่เครื่องอื่น จะได้รหัส 8 ตัว</p><label class="fld">รหัส<input id="nm" maxlength="120" autocomplete="off" autocapitalize="none" spellcheck="false" enterkeyhint="go" placeholder="เช่น abcd 2345" value="${c ? say(c) : ''}"></label><p id="nm-e" class="err" role="alert">${why || ''}</p><div class="act"><button class="btn go" id="m-ok">ต่อไป</button></div></div>`);
    const nm = $('#nm'), ok = $('#m-ok'); nm.focus({ preventScroll: true }); $('#m-x').onclick = () => out(false); nm.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') ok.click(); else if (e.key === 'Escape') out(false); };
    ok.onclick = async () => { const c = moveCode(nm.value); if (!c) return bad('รหัสมี 8 ตัว เป็นตัวอักษรอังกฤษกับตัวเลข'); ok.disabled = true; ok.textContent = 'กำลังหา'; await look(c); if ($('#m-ok') === ok) { ok.disabled = false; ok.textContent = 'ต่อไป'; } };
  };
  const look = async c => {
    const r = await call('moved', { move: c, key, look: true }); if (over) return; if (!r.ok) return $('#nm-e') ? bad(r.why) : ask1(r.why, c);
    const had = grown(G.state()) || id, cut = had && G.store.full(G.box()); U.modal(`<div class="dlg wood"><h2>เล่นหมู่บ้านของ${esc(r.name)}ที่นี่</h2><div class="loot"><span>${face(r.look)}</span></div><p class="c">เครื่องเดิมจะหยุดไว้ และกลับไปเล่นที่เครื่องเดิมเมื่อไรก็ได้</p>${had ? `<div class="info">หมู่บ้านที่อยู่ในเบราว์เซอร์นี้ตอนนี้จะถูกเก็บไว้ สลับกลับได้ที่ปุ่มเพื่อน${cut ? `<br><span class="bad">ที่เก็บเต็มแล้ว ${whose(cut)} (${sum(cut.s)}) จะถูกลบ</span>` : ''}</div>` : ''}<div class="act"><button class="btn sec" id="m-no">ไม่ใช่ตอนนี้</button><button class="btn go" id="m-yes">เล่นต่อที่นี่</button></div></div>`);
    $('#m-no').onclick = () => out(false); $('#m-yes').onclick = async () => {
      $('#m-yes').disabled = $('#m-no').disabled = true; while (busy) await nap(80); const q = await call('moved', { move: c, key, f: K.FMT }), sv = q.ok && K.cleanSave(q.save); if (!sv) return ask1(q.why || 'อ่านหมู่บ้านนี้ไม่ได้ โหลดหน้านี้ใหม่แล้วลองอีกครั้ง', c);
      out(true); document.body.dataset.mode = 'village'; G.play(); if (G.hold) return;
      if (id && id.code === q.code) { id.key = key; keep(); claimed = false; return soon(50); }                       // หมู่บ้านเดิมของเบราว์เซอร์นี้อยู่แล้ว: แค่ต่ออายุกุญแจ แล้วให้ claim เทียบเซฟ
      if ((id || grown(G.state())) && !G.store.stash(G.box())) return U.toast('พื้นที่เก็บข้อมูลของเบราว์เซอร์เต็ม จึงยังไม่ได้ย้าย');
      enter({ id: { code: q.code, key, name: q.name, look: q.look, bid: rnd(8) }, up: sv.t, s: sv }); U.toast('เปิดหมู่บ้านของ' + q.name + 'แล้ว', true);
    };
  };
  code ? look(code) : ask1();
});
/** เปลี่ยนตัวตนกับเซฟพร้อมกันในการเขียนครั้งเดียว */
function enter(q) { id = q.id; if (id && !id.bid) id.bid = rnd(8); up = q.up; run = q.run || 0; last = null; first = true; claimed = false; savedAt = 0; played = q.s.t; V.setFloats([]); const ok = G.adopt(q.s); if (id) soon(50); return ok; }
/** สลับกับหมู่บ้านอื่นที่เก็บไว้ในเบราว์เซอร์นี้ */
async function back(k) {
  U.close(); U.refresh(); if (id) { U.toast('กำลังบันทึกหมู่บ้านนี้ก่อนสลับ'); await syncNow(); } while (busy) await nap(80); if (busyHere()) return;
  const p = G.store.prev().find(e => e.k === k); if (!p) return;
  if (p.alt && same(p) && id && !claimed) return U.toast('ต่อเซิร์ฟเวอร์ไม่ได้ ลองสลับใหม่อีกครั้ง'); if (!swap(p, k)) U.toast('สลับไม่ได้ พื้นที่เก็บข้อมูลของเบราว์เซอร์เต็ม');
}
/** เก็บหลังที่เปิดอยู่ แล้วเปิด p แทน  คืน false เมื่อเก็บไม่ได้และยังไม่มีอะไรเปลี่ยน */
function swap(p, k) {
  const twin = p.alt && same(p); if (!G.store.stash(twin ? { ...G.box(), alt: 1 } : G.box(), k)) return false;
  if (twin) { run = K.GAP + 1; if (G.adopt(p.s)) G.store.unstash(k); if (id) soon(50); U.toast('เปิดอีกชุดของหมู่บ้านนี้แล้ว', true); }      // ตัวตนเดิม เปลี่ยนแค่เซฟ แล้วส่งขึ้นเซิร์ฟเวอร์
  else { if (enter(p.alt ? { ...p, run: K.GAP + 1 } : p)) G.store.unstash(k); U.toast('เปิด' + (p.id ? 'หมู่บ้านของ' + p.id.name : 'หมู่บ้านที่เล่นในเครื่องนี้') + 'แล้ว', true); } return true;
}
F.title = () => { if (!ON) return; const b = document.createElement('button'); b.className = 'btn sec'; b.id = 'go2'; b.textContent = id ? 'ใส่รหัสจากเครื่องอื่น' : 'มีหมู่บ้านอยู่แล้ว'; $('.title').append(b); b.onclick = async () => { G.audio.start(); if (!await F.moveIn()) G.title(); }; };

/* ---- เยี่ยมหมู่บ้าน */
F.linked = () => { if (!ON) return {}; const q = location.search, c = { v: codeIn(q), m: moveCode(q) }; if (q) { try { history.replaceState(null, '', location.pathname); } catch (e) {} } return c; };
F.enter = async c => {
  if (id && c === id.code) { U.toast('นี่คือลิงก์หมู่บ้านของคุณเอง ส่งให้เพื่อนได้เลย'); return false; }
  const r = await call('v/' + c, { f: K.FMT }); if (!r.ok) { U.toast(r.why); G.audio.play('no'); return false; } if (!r.snap) { U.toast('หมู่บ้านนี้ยังไม่เปิดรับแขก'); return false; }
  if (G.world && G.world.bt()) { U.toast('ทีมในป่ากำลังสู้อยู่ สู้จบแล้วค่อยไปเยี่ยม'); return false; }
  U.close(); host = { code: c, name: r.name, look: r.look, left: r.left, s: K.hostState(r.snap, r.age, G.map(), Date.now()), mine: G.running() || grown(G.state()) }; G.setHost(host.s); V.setFloats(floatsOf(r), true); me = V.visitor({ look: id ? id.look : 0, name: 'คุณ', stay: true }); bar(); G.audio.play('place'); return true;
};
F.leave = () => { if (!host) return; host = me = null; acting = false; $('#visit').hidden = true; G.setHost(null); paint(); G.audio.play('click'); U.refresh(true); soon(400); };
function bar() {
  const e = $('#visit'), L = host.left; e.hidden = false;
  e.innerHTML = `<div class="vt wood">${face(host.look)}<span><b>หมู่บ้านของ${esc(host.name)}</b><small>${L.help > 0 ? `แตะอาคารเพื่อช่วยงาน เหลือ ${L.help} ครั้งวันนี้` : 'วันนี้ช่วยครบแล้ว พรุ่งนี้แวะมาใหม่ได้'}</small></span></div><div class="vb wood"><button class="btn sec" id="v-lamp">${im('krathong')}ฝากกระทง</button>${host.mine ? `<button class="btn sec" id="v-gift" ${L.gift > 0 ? '' : 'disabled'}>${im('food')}ลอยของ</button>` : ''}<button class="btn go" id="v-home">${host.mine ? 'กลับหมู่บ้าน' : 'สร้างหมู่บ้านของฉัน'}</button></div>`;
  $('#v-home').onclick = F.leave; $('#v-lamp').onclick = lamp; const g = $('#v-gift'); if (g) g.onclick = async () => { const h = host; if (await join('ลอยของให้' + esc(h.name), 'บอกชื่อเล่นให้เจ้าบ้านรู้ว่าใครส่งมา') && host === h) gift(h.code, h.name); };
}
const hello = () => join('บอก' + esc(host.name) + 'ว่าใครมาช่วย', 'ไม่ต้องสมัคร แค่ชื่อเล่นกับหน้าตา แล้วเจ้าบ้านจะเห็นตอนกลับมา');
F.canHelp = () => host && host.left.help > 0;
F.tap = async (h, sx, sy) => {
  if (!h || !host) return; if (h.den) return chase(); if (h.float) return h.float.lamp && lampSay(h.float.lamp); if (h.guest || h.duck) { (h.guest || h.duck).hop = 1; return; } if (h.p || h.pet) { const a = V.actors.get(h.p || h.pet); if (a) a.hop = 1; return; } if (!h.b) return;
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
/** ไล่โจรที่ขโมยผักของเพื่อน: เจ้าบ้านได้ของคืนครบ */
async function chase() {
  const at = host; if (at.left.help <= 0) { G.audio.play('no'); return U.toast('วันนี้ช่วยบ้านนี้ครบ ' + K.HELP + ' ครั้งแล้ว'); } if (acting) return; acting = true;
  try {
    if (!await hello() || host !== at || !at.s.thief) return; const q = { op: op(), k: 'chase' }; let r = await call('act/' + at.code, q); if (r.off) r = await call('act/' + at.code, q);
    if (host !== at) return; if (!r.ok) { if (r.gone) at.s.thief = null; G.audio.play('no'); return U.toast(r.why); }
    const b = R.find(at.s, at.s.thief.b); at.s.thief = null; at.left = r.left; bar(); G.audio.play('hit'); if (b) V.visitorJob(me, b, () => V.burst(b, ['#98f4d2', '#fff4a4', '#ffffff']));
    U.toast('โจรหนีไปแล้ว ' + at.name + 'จะได้ผักคืนครบ', true); if (r.gain) { R.gain(G.state(), { [r.gain.k]: r.gain.n }); G.save(); }
  } finally { acting = false; }
}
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
/* ---- ลุ่มน้ำ: ตัวส่งข้อมูลของ world/basin/basin.js  tk = ตั๋วของหน้านี้ ขอใหม่เมื่อเปลี่ยนเครื่อง */
const bc = async (p, q, o) => { const r = await call('basin/' + p, q, o); if (r.moved) away(); else if (r.status === 401) lost(); return r; };
const ticket = async i => { if (tk && tk.c === id.code && tk.i === i) return { ok: true }; const c = id.code, r = await bc('enter', { dev: dev(), id: i }); if (r.ok) tk = { c, i, k: r.k }; return r; };
/** ส่งด้วยตั๋ว  ตั๋วเก่าใช้ไม่ได้แล้วขอใหม่หนึ่งครั้ง */
const withTk = async (p, q, o) => { let r = { ok: false, off: true, why: 'ติดต่อเซิร์ฟเวอร์ไม่ได้ ลองใหม่อีกครั้ง' }; for (let n = 0; n < 2 && id; n++) { const e = await ticket(q.id); if (!e.ok) return e; r = await bc(p, { ...q, k: tk.k }, o); if (!r.stale) return r; tk = null; } return r; }, here = () => G.world.own.basin.id;
F.basin = {
  on: () => ON && !!id && claimed && !stale && !G.hold,
  ready: () => join('ออกไปอยู่ลุ่มน้ำ', 'ตั้งชื่อเล่นและเลือกหน้าตาที่เพื่อนร่วมลุ่มน้ำจะเห็น'),
  look: () => bc('look', { dev: dev() }),
  join: async o => { const c = id.code, r = await bc('join', { ...o, dev: dev() }); if (r.ok) tk = { c, i: r.id, k: r.k }; return r; },
  sync: q => withTk('sync', q, { keepalive: document.hidden }),
  leave: async () => { const r = await bc('leave', { dev: dev() }); if (r.ok) tk = null; return r; },
  ask: async m => { const r = await withTk('ask', { id: here(), m }); if (r.ok) soon(1500); return r; }, block: async m => { const r = await withTk('block', { id: here(), m }); if (r.ok) soon(1500); return r; },
  visit: c => { G.world.home(); F.enter(c); }, invite: share,
};
/* ---- ลังจากท่าเพื่อนบ้าน: ใช้คิวของขวัญเดิม นับรวมในจำนวนครั้งต่อวันเหมือนลอยเอง */
F.crate = { list: () => ON && id && last ? last.nb : [], room: () => net().out.length < K.OUT, send: to => { net().out.push({ op: op(), to, g: 'wood', n: 10, c: 1 }); G.save(); if (busy) again = 1; else soon(400); } };
F.home = () => { if (last) V.setFloats(floatsOf(last, true), true); };
F.start = () => { if (!ON) return; if (G.world && G.world.basin) G.world.basin.use(F.basin); if (id) soon(50); else if (G.world && G.world.basin) G.world.basin.quit(); if (/\bLine\/|FBAN|FBAV|Instagram/i.test(navigator.userAgent)) U.tipOnce('inapp', 'กำลังเล่นในแอปแชต ย้ายไปเบราว์เซอร์หลักได้ที่ปุ่มเพื่อน'); };
document.addEventListener('visibilitychange', () => {
  if (!ON || !id || !G.running()) return; if (!document.hidden) return soon(300); if (G.world && G.world.basin) G.world.basin.flush();
  if (claimed && !busy) { const n = net(); const at = G.state().t, who = id, done = run; call('sync', { dev: dev(), f: K.fmt(G.box().s), ack: n.ack, got: n.got, save: G.box().s }, { keepalive: true }).then(r => { if (r.saved && id === who) { up = Math.max(up || 0, at); run = Math.max(0, run - done); keep(); } }); }
});
})();
