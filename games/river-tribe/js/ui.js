/* หน้าจอทั้งหมดที่เป็น DOM: แถบทรัพยากร แผงอาคาร คน สำรวจ คู่หู ผลการรบ */
(function () {
'use strict';
const G = window.G, R = window.Rules, U = G.ui = {};
const $ = q => document.querySelector(q), $$ = q => [...document.querySelectorAll(q)];
let S, m, cur = null, tab = 'work', once = {};
const im = (k, c = '') => `<img src="assets/ui/${k}.png" alt="" class="${c}">`;
const face = p => im('f_' + p.job + p.look);
const cost = c => `<div class="cost">${Object.entries(c).map(([k, v]) => `<span class="${S.res[k] < v ? 'bad' : ''}" title="${R.RES[k]}">${im(k)}${v}</span>`).join('') || '<span>ฟรี</span>'}</div>`;
const sec = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return s >= 60 ? Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') : s + ' วิ'; };
U.sec = sec; U.im = im;
U.init = (s, map) => { S = s; m = map; cur = null; U.close(); U.refresh(true); try { once = JSON.parse(localStorage.getItem('river-tribe-tips') || '{}'); } catch (e) {} };
U.toast = (t, good) => { const b0 = $('#toasts').lastChild; if (!t || (b0 && b0.textContent === t)) return; const e = document.createElement('div'); e.textContent = t; if (good) e.className = 'gd'; const b = $('#toasts'); b.append(e); while (b.children.length > 3) b.firstChild.remove(); setTimeout(() => e.remove(), Math.max(2600, t.length * 75)); };
U.tipOnce = (k, t) => { if (once[k]) return false; once[k] = 1; try { localStorage.setItem('river-tribe-tips', JSON.stringify(once)); } catch (e) {} setTimeout(() => U.toast(t, true), 400); return true; };
const did = (r, snd) => { if (!r.ok) { if (r.why) { U.toast(r.why); G.audio.play('no'); } return false; } if (snd) G.audio.play(snd); G.save(); U.refresh(true); return true; };
U.did = did;

/* ---- แถบบน เควส */
const shown = {};
U.refresh = force => {
  if (!S) return;
  const L = [['food', 1], ['wood', 1], ['stone', 1], ['coin', S.res.coin || S.done[1]], ['core', S.res.core || S.done[3]], ['meal', S.res.meal || R.count(S, 'kitchen', true)]].filter(q => q[1]);
  const free = S.p.filter(p => !p.busy && !p.work).length, key = L.map(([k]) => k + S.res[k]).join() + S.p.length + R.cap(S) + free;
  if (shown.res !== key) {
    shown.res = key;
    $('#res').innerHTML = L.map(([k]) => `<div class="r${R.CAP[k] && S.res[k] >= R.CAP[k] ? ' full' : ''}" id="r-${k}" title="${R.RES[k]}">${im(k)}<span>${S.res[k]}</span>${R.CAP[k] ? `<small>/${R.CAP[k]}</small>` : ''}</div>`).join('') + `<div class="r" id="r-pop" title="ประชากร">${im('f_scout0')}<span>${S.p.length}</span><small>/${R.cap(S)} ว่าง ${free}</small></div>`;
  }
  $('#crest-s').textContent = `ศูนย์เผ่าระดับ ${S.b[0].lv}  ขวัญเผ่า ${R.morale(S)}`;
  $('#quest').style.top = $('#top').getBoundingClientRect().bottom + 8 + 'px';
  { const r = $('#quest').getBoundingClientRect(); if (r.height) document.body.style.setProperty('--qb', r.bottom + 'px'); U.qb = r.bottom; }
  const q = R.QUEST[S.quest], ok = q && q.ok(S), miss = !ok && R.lacks(S), qk = S.quest + '|' + ok + miss;
  if (shown.q !== qk) {
    shown.q = qk; const e = $('#quest'); e.className = ok ? 'done' : '';
    e.innerHTML = q ? `<span class="t">${q.text}</span>${ok ? '' : `<small>${miss ? 'สร้าง' + R.BUILD[miss].name + 'ก่อน กดปุ่มสร้าง' : q.hint}</small>`}<span class="rw">${Object.entries(q.gain).map(([k, v]) => `<span>${im(k)}${v}</span>`).join('')}${ok ? '<span class="get">รับรางวัล</span>' : `<small class="k">เป้าหมาย ${S.quest + 1}/${R.QUEST.length}</small>`}</span>` : `<span class="t">ครบทุกเป้าหมายแล้ว</span><small>ยังมีด่านระดับเข้มมาก และคู่หูให้เก็บครบ 3 ตัว</small>`;
  }
  $$('#dock button').forEach(b => { b.classList.toggle('hint', !!q && !ok && (miss ? 'build' : q.ui) === b.dataset.p && !cur && !G.village.place); b.setAttribute('aria-expanded', cur && cur.k === b.dataset.p); });
  const n = (p, v) => { const b = $(`#dock [data-p=${p}]`); b.classList.toggle('n', v > 0); b.dataset.n = v; };
  n('people', free); n('pet', S.eggs); n('map', (S.raid ? 1 : 0) + (S.thief ? 1 : 0)); n('friends', G.friends ? G.friends.count() : 0);
  if (cur && (force || cur.live)) draw(force);
};
U.claim = () => {
  const q = R.QUEST[S.quest]; if (!q) return;
  if (!q.ok(S)) { if (R.lacks(S)) { tab = 'work'; U.open('build', { stay: 1 }); } else if (q.ui) { if (q.make) tab = 'work'; U.open(q.ui); } else { const b = S.b.find(b => b.type === q.at); if (b) { G.focus(b); if (q.at !== 'dock') U.select(b.id); } } return; }
  const r = $('#quest').getBoundingClientRect(); for (const k in q.gain) U.fly(k, q.gain[k], r.left + 90, r.top + 40);
  did(R.claim(S), 'done'); if (S.quest === R.QUEST.length) { S.seenEnd = true; setTimeout(U.ending, 900); }
};
U.fly = (k, n, x, y) => {
  const e = document.createElement('div'); e.innerHTML = im(k) + '+' + n; e.style.left = x - 20 + 'px'; e.style.top = y - 20 + 'px'; $('#fly').append(e);
  const t = ($('#r-' + k) || $('#res')).getBoundingClientRect(); requestAnimationFrame(() => requestAnimationFrame(() => { e.style.transform = `translate(${t.left + 6 - x + 20}px,${t.top - y + 20}px) scale(.8)`; e.style.opacity = .35; }));
  setTimeout(() => { e.remove(); const r = $('#r-' + k); if (r) { r.classList.remove('bump'); void r.offsetWidth; r.classList.add('bump'); } }, 760);
};

/* ---- แผง */
U.open = (k, o = {}) => { if (cur && cur.k === k && !o.id && !o.stay) return U.close(); G.village.sel = null; cur = { k, live: ['people', 'b', 'pet'].includes(k), ...o }; G.audio.play('click'); draw(true); U.refresh(); };
U.close = () => { cur = null; G.village.sel = null; const p = $('#panel'); p.hidden = true; p.innerHTML = view = ''; if (S) $$('#dock button').forEach(b => b.setAttribute('aria-expanded', 'false')); };
U.isOpen = k => !!cur && (!k || cur.k === k);
U.select = id => { cur = { k: 'b', id, live: true }; G.village.sel = id; draw(true); };
const head = U.head = t => `<div class="hd"><h2>${t}</h2><button class="x" data-x aria-label="ปิด">×</button></div>`;
let last = '', view = '', press = false; const tpl = document.createElement('template');
// อย่าวาดแผงใหม่ระหว่างนิ้วกดค้าง ไม่งั้นปุ่มถูกแทนที่แล้วคลิกหาย
$('#panel').addEventListener('pointerdown', () => { press = true; }); for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => setTimeout(() => { press = false; }, 60), true);
function draw(force) {
  if (press && !force) return;
  const p = $('#panel'), h = V[cur.k](cur), who = cur.k + (cur.id || ''); if (!force && h === last && view === who) return; last = h;
  p.hidden = false; p.className = cur.k === 'b' ? 'side' : ''; if (view !== who) { view = who; p.innerHTML = h; return; }
  const f = document.activeElement, at = p.contains(f) && f.id; tpl.innerHTML = h; patch(p, tpl.content); if (at && (document.activeElement || {}).id !== at) { const e = document.getElementById(at); if (e) e.focus({ preventScroll: true }); }
}
/** แผงเดิมแต่ข้อมูลเปลี่ยน: แก้เฉพาะจุดที่ต่าง ปุ่มที่โฟกัสอยู่และตำแหน่งที่เลื่อนไว้จึงไม่หลุด แม้ตัวเลขนับถอยหลังเปลี่ยนทุกวินาที */
function patch(a, b) {
  const A = [...a.childNodes], B = [...b.childNodes];
  B.forEach((n, i) => {
    const o = A[i]; if (!o) return a.append(n); if (o.nodeName !== n.nodeName || o.id !== n.id) return o.replaceWith(n); if (n.nodeType !== 1) { if (o.data !== n.data) o.data = n.data; return; }
    for (const q of [...o.attributes]) if (!n.hasAttribute(q.name)) o.removeAttribute(q.name); for (const q of n.attributes) if (o.getAttribute(q.name) !== q.value) o.setAttribute(q.name, q.value); patch(o, n);
  });
  for (const o of A.slice(B.length)) o.remove();
}
const status = p => p.busy ? { train: 'ฝึกเป็น' + R.JOBS[p.busy.job || p.job].name + ' ' + sec(p.busy.left), rest: 'พักฟื้น ' + sec(p.busy.left), trip: 'ออกเดินทาง' }[p.busy.t] : p.work ? 'ทำงานที่' + R.BUILD[R.find(S, p.work).type].name : 'ว่าง';
const person = (p, attr, on, note) => `<button class="pp${on ? ' on' : ''}" ${attr}>${face(p)}<span><b>${p.name}</b><small>${R.JOBS[p.job].name} Lv ${p.lv[p.job] || 1}</small><small>${note || status(p)}</small></span></button>`;
/** คู่หูตัวนี้กำลังทำอะไร */
const petNote = k => { const j = S.posts[k], P = R.PETS[k]; if (R.petOut(S, k)) return 'ออกเดินทาง'; if (!j) return 'ว่างอยู่ พร้อมออกเดินทาง'; if (S.prest[k] > 0) return 'พักหลังเดินทาง ' + sec(S.prest[k]); if (j === 'guard') return 'เฝ้าสวนอยู่ โจรเข้าใกล้ไม่ได้'; return j === 'kitchen' ? S.res[P.find] >= R.CAP[P.find] ? R.RES[P.find] + 'เต็มแล้ว' : `กำลังหา${R.RES[P.find]} ${sec(S.pgo[k])}` : P.help; };
/** ของชิ้นนี้ช่วยเฝ้าทางไหนในคืนเฝ้ายาม */
const wardSay = b => { const w = R.WARD[b.type]; if (!w || !R.nightOpen(S)) return ''; const L = R.ROADS.map((r, i) => [r, R.wards(S, i)[b.type], R.reach(b, r.at) <= w.r]).filter(q => q[2]); return '<br>' + (L.length ? L.map(([r, n]) => n >= w.n ? `<span class="good">คืนเฝ้ายาม ${r.name}: ${w.fx}</span>` : `<span class="good">ใกล้${r.name}แล้ว</span> มี ${n} จาก ${w.n} ที่ต้องใช้`).join('<br>') : `คืนเฝ้ายาม: ถ้าอยู่ในระยะ ${w.r} ช่องจากคบไฟปากทาง ${w.fx}${w.n > 1 ? ` (ใช้ ${w.n})` : ''}`); };
/** หอที่เพิ่งสร้างหรือย้าย ทำหน้าที่อะไรได้ */
const towerSay = U.towerSay = b => { const g = S.b.some(o => o.beds && R.gap(o, b) <= R.THIEF.near); if (b.hill) U.toast('มองเห็นทางไปซากโบราณแล้ว', true); if (g) U.toast('มองเห็นสวน ช่วยเฝ้าโจรให้แล้ว', true); if (!b.hill && !R.seesRuin(S)) U.toast('ยอดไม้บัง ลองย้ายหอขึ้นเนิน'); else if (!b.hill && !g && !(R.nightOpen(S) && R.ROADS.some(r => R.reach(b, r.at) <= R.WARD.tower.r))) U.toast('หอนี้อยู่ไกลสวน ยังไม่ได้เฝ้าอะไร'); };
/** ผลผลิตนี้เอาไปทำอะไร และมีอยู่เท่าไร */
const use = U.use = k => R.ING.includes(k) ? `ใช้ทำ${Object.keys(R.DISH).filter(d => R.DISH[d].cost[k]).map(d => R.RES[d]).join(' ')} มีอยู่ ${S.res[k]}` : k === 'food' ? 'ใช้ฝึกคน ทำอาหาร และออกเดินทาง' : 'ใช้ซื้อของแต่งและอัปโรงครัว';
/** ท่าของศัตรูที่ควรรู้ก่อนเลือกทีมและอาหาร */
/** ศัตรูที่จะเจอ เรียงตามการต่อสู้: หน้า ท่าเด่น และลักษณะพิเศษที่ต้องหาคนแก้ทาง */
const foesOf = st => R.fights(st).flatMap((F, w) => [...new Set(F)].map(k => { const f = R.FOES[k], m = (f.boss && st.mod) || {}; return { k, f, w, n: F.filter(q => q === k).length, trait: m.trait || f.trait, ai: m.ai || f.ai }; }));
const foeRows = L => `<div class="foes">${L.map(q => `<div class="fo">${im('f_' + q.k)}<span><b>${q.f.name}${q.n > 1 ? ' ' + q.n + ' ตัว' : ''}</b><small>${[...new Set(q.ai)].filter(i => !['hit', 'wind', 'guard', 'flee'].includes(i)).map(i => `<span title="${R.INTENT[i][1]}">${im(G.battle.SIGN[i])}${R.INTENT[i][0]}</span>`).join('') || 'โจมตีแนวหน้า'}</small>${q.trait ? `<small class="tr" title="${R.TRAIT[q.trait][1]}">${im(G.battle.TICON[q.trait])}<span><b>${R.TRAIT[q.trait][0]}</b> ${R.TRAIT[q.trait][3]}</span></small>` : ''}</span></div>`).join('')}</div>`;
const FIX = { dodge: 'sling', shell: 'scout' };
/* ---- ชิ้นส่วนที่หน้าจัดทีมกับหน้าจัดเวรยามใช้ร่วมกัน */
const slotRow = T => `<div class="slots">${['หน้า', 'กลาง', 'หลัง'].map((n, i) => { const p = T[i] && R.person(S, T[i]); return p ? `<button class="slot" data-off="${i}">${face(p)}<span><b>${p.name}</b><small>แนว${n}</small><small>${R.JOBS[p.job].name}</small></span></button>` : `<div class="slot"><small>แนว${n}<br>เลือกคนด้านล่าง</small></div>`; }).join('')}</div>`;
const petRow = (sel, away = () => '') => S.pets.length ? `<div class="bring"><b>คู่หู</b>${S.pets.map(k => `<button class="pp${sel === k ? ' on' : ''}" data-pet="${k}" ${R.petOut(S, k) ? 'disabled' : ''}>${im('f_' + k)}<span><b>${R.PETS[k].name}</b><small>${R.PETS[k].skill}</small>${R.petOut(S, k) ? '<small>อยู่กับทีมในป่า</small>' : away(k) || (S.posts[k] ? `<small>${S.posts[k] === 'guard' ? 'สวนจะไม่มีใครเฝ้า' : `หยุดงาน${S.posts[k] === 'kitchen' ? 'ครัว' : 'หมู่บ้าน'}ไว้ก่อน`}</small>` : '')}</span></button>`).join('')}<button class="pp${sel ? '' : ' on'}" data-pet="">ไม่พาไป</button></div>` : '';
const dishRow = (sel, pet, left = k => S.res[k]) => { const own = Object.keys(R.DISH).filter(k => R.DISH[k].war && left(k) > 0); return R.slots(S) ? `<div class="bring"><b>อาหาร</b>${own.length ? own.map(k => { const no = k === 'treat' && !pet; return `<button class="pp${sel === k ? ' on' : ''}" id="ds-${k}" data-dish="${k}" ${no ? 'disabled' : ''}>${im(k)}<span><b>${R.RES[k]} ${left(k)}</b><small>${no ? 'ต้องพาคู่หูไปด้วย' : R.DISH[k].fx}</small></span></button>`; }).join('') + `<button class="pp${sel ? '' : ' on'}" data-dish="">ไม่พก</button>` : '<small>ยังไม่มีอาหารสำหรับออกรบ ทำได้ที่โรงครัว</small>'}</div>` : ''; };
const crew = (T, fix, note = () => '') => `<div class="list">${S.p.filter(p => !p.busy).map(p => person(p, `id="tm${p.id}" data-pick="${p.id}"`, T.includes(p.id), note(p) || (fix.has(p.job) ? `<span class="good">${R.JOBS[p.job].skill.name} แก้ทางศัตรูได้</span>` : p.work ? 'งานที่ทำอยู่จะหยุดรอ' : R.JOBS[p.job].role))).join('')}${S.p.filter(p => p.busy).map(p => person(p, 'disabled')).join('')}</div>`;
/** ของช่วยเฝ้าทางนี้: ครบแล้วบอกผล ยังไม่ครบแตะเพื่อไปตั้ง */
const wardRow = rd => `<div class="wards">${Object.entries(R.WARD).map(([k, w]) => `<button class="${rd.has[k] ? 'ok' : ''}" data-ward="${k}" title="${w.how}">${im('b_' + k)}<span><b>${rd.has[k] ? w.name : `${w.tag} ${rd.wards[k]}/${w.n}`}</b><small>${w.fx}</small></span></button>`).join('')}</div>`;
const V = U.views = {
  build() {
    const deco = tab === 'deco', L = Object.entries(R.BUILD).filter(([k, d]) => !d.fixed && (d.decor != null) === deco), quest = R.QUEST[S.quest], want = quest && !quest.ok(S) ? R.lacks(S) || quest.make : '', busy = S.b.some(b => b.st === 'build' || b.st === 'up');
    if (want) L.sort((p, q) => (q[0] === want) - (p[0] === want));
    return head('สร้าง') + `<div class="tabs" role="tablist"><button role="tab" aria-selected="${!deco}" data-tab="work">อาคาร</button><button role="tab" aria-selected="${deco}" data-tab="deco">ของแต่ง</button></div>${busy && !deco ? '<div class="info">ช่างกำลังทำงานอยู่ 1 งาน แตะที่อาคารเพื่อช่วยให้เสร็จเร็วขึ้น</div>' : ''}<div class="sc"><div class="cards">` + L.map(([k, d]) => {
      const n = R.count(S, k), un = R.unlocked(S, k), full = n >= d.max;
      return `<button class="card${un && !full ? '' : ' no'}${k === want ? ' want' : ''}" data-build="${k}" ${un && !full ? '' : 'disabled'}><span class="q">${n}/${d.max}</span><span class="pic">${im('b_' + k)}</span>${k === want ? '<em>เป้าหมายตอนนี้</em>' : ''}<b>${d.name}</b><small>${un ? d.desc : 'ปลดล็อกเมื่อผ่านด่าน ' + d.after}</small>${full ? '<small>สร้างครบแล้ว</small>' : un ? cost(d.cost) : ''}</button>`;
    }).join('') + '</div></div>';
  },
  people() {
    return head(`ชาวเผ่า ${S.p.length} จาก ${R.cap(S)} คน`) + `<div class="sc">${S.p.length < R.cap(S) ? `<div class="info">${S.raid ? '<span class="bad">ค่ายลิงโคลนขวางทาง</span> ชาวบ้านใหม่จะมาเมื่อไล่ค่ายไปแล้ว' : 'ชาวบ้านใหม่กำลังเดินทางมา ' + sec(S.recruit)}</div>` : '<div class="info">บ้านเต็มแล้ว สร้างเรือนพักเพิ่มเพื่อรับชาวบ้านใหม่</div>'}<div class="list">` + S.p.map(p => person(p, `id="pp${p.id}" data-person="${p.id}"`)).join('') + '</div></div>';
  },
  person(c) {
    const p = R.person(S, c.id); if (!p) return head('');
    const j = R.JOBS[p.job], jobs = S.b.filter(b => (R.BUILD[b.type].make || R.BUILD[b.type].crew) && b.st !== 'build');
    return head(p.name) + `<div class="sc"><div class="row">${person(p, 'disabled', true)}<div class="grow"><b>${j.role}</b><br><small>HP ${j.hp}  ATK ${j.atk}  DEF ${j.def}  SPD ${j.spd}</small><br><small>สกิล ${j.skill.name}: ${j.skill.desc}</small></div></div>
    ${p.busy && p.busy.t === 'rest' ? `<div class="sec"><button class="btn" data-feed="${p.id}" ${S.res.meal ? '' : 'disabled'}>${im('meal')}กินชุดอาหารเพื่อหายทันที</button></div>` : ''}
    <div class="sec"><b>มอบหมายงาน</b><div class="list" style="margin-top:6px">${jobs.map(b => { const w = R.worker(S, b); return `<button class="pp${p.work === b.id ? ' on' : ''}" data-assign="${p.id},${p.work === b.id ? 0 : b.id}" ${p.busy ? 'disabled' : ''}>${im('b_' + b.type)}<span><b>${R.BUILD[b.type].name}</b><small>${p.work === b.id ? 'แตะเพื่อให้พัก' : w ? 'แทนที่' + w.name : 'ว่างอยู่'}</small></span></button>`; }).join('')}</div></div></div>`;
  },
  b(c) {
    const b = R.find(S, c.id); if (!b) return ''; const d = R.BUILD[b.type]; let h = head(d.name + (b.lv > 1 ? ' ระดับ 2' : ''));
    const tools = `<div class="row sec"><button class="btn sec" data-move="${b.id}">ย้าย</button>${d.decor != null ? `<button class="btn sec" data-remove="${b.id}">รื้อ</button>` : ''}</div>`;
    const prog = (l, t, txt) => `<div class="info">${txt} เหลือ ${sec(l)}<span class="bar" style="margin-top:6px"><s style="width:${100 - l / t * 100}%"></s></span></div>`;
    h += '<div class="sc">';
    if (b.st !== 'ok') return h + prog(b.left, b.total, 'กำลังก่อสร้าง') + `<button class="btn go" id="hp" data-help="${b.id}">${im('hammer')}ช่วยงาน</button></div>`;
    if (d.make) {
      const w = R.worker(S, b), bo = R.bonus(S, m, b.type, b.x, b.y, b.id), y = R.yieldOf(S, m, b);
      h += `<div class="info"><b>รอบละ ${y} ${R.RES[d.make[0]]}</b> ใช้เวลา ${d.make[2]} วิ<br>${bo.list.map(([n, v]) => v ? `<span class="good">${n} +${Math.round(v * 100)}%</span>` : `<span class="bad">ไม่${n}</span>`).join('  ')}</div>`;
      if (b.ready) h += `<button class="btn go" id="cl" data-collect="${b.id}">${im(d.make[0])}เก็บ ${b.ready}</button>`;
      else if (w && !w.busy) h += prog(b.left, b.total || 1, w.name + 'กำลังทำงาน') + `<button class="btn go" id="hp" data-help="${b.id}">${im('hammer')}ช่วยงาน</button>`;
      h += `<div class="sec"><b>${w ? 'เปลี่ยนคนทำงาน' : 'เลือกคนทำงาน'}</b><div class="list" style="margin-top:6px">` + S.p.filter(p => !p.busy || p.work === b.id).sort((p, q) => (q.work === b.id) - (p.work === b.id) || !!p.work - !!q.work).map(p => person(p, `id="as${p.id}" data-assign="${p.id},${p.work === b.id ? 0 : b.id}"`, p.work === b.id, p.work === b.id ? 'แตะเพื่อให้พัก' : '')).join('') + '</div></div>';
      if (b.lv < 2) h += `<div class="sec"><button class="card" id="up" data-up="${b.id}" style="width:100%"><b>อัปเป็นระดับ 2</b><small>รอบละ ${y} เป็น ${R.yieldOf(S, m, { ...b, lv: 2 })} ${R.RES[d.make[0]]}</small>${cost(d.up)}</button></div>`;
      return h + tools + '</div>';
    }
    if (b.beds) {
      const q = R.soil(S, m, b), L = R.ripe(b), dry = R.thirsty(S, m, b), at = b.beds[c.bed] && !L.includes(b.beds[c.bed]) ? c.bed : null, room = b.beds.filter(o => !o.k).length, who = S.done[3] ? R.guardOf(S, b) : 0, w = R.worker(S, b);
      h += `<div class="info">${q.river ? '<span class="good">ติดน้ำ ดินชื้นเอง</span>' : q.man ? `<span class="good">${w.name}รดน้ำให้</span>` : q.moist ? `<span class="good">ดินชื้นอีก ${sec(b.wet)}</span>` : '<span class="bad">ดินแห้ง</span> ผักโตช้าลงครึ่งหนึ่ง'}${who === 0 ? '' : who ? `<br><span class="good">${who === 'tower' ? 'หอสังเกตการณ์' : R.PETS[who].name}เฝ้าสวนอยู่</span>` : '<br><span class="bad">ไม่มีใครเฝ้าสวน</span> ผักสุกที่ค้างไว้อาจถูกขโมย'}</div>`;
      h += `<div class="beds">${b.beds.map((o, i) => { const T = o.k && R.CROP[o.k].time * 1000, p = o.k ? o.g / T : 0, left = o.k && R.bedLeft(S, m, b, o, q); return `<button data-bed="${i}" class="${at === i ? 'on' : ''}${p >= 1 ? ' rp' : ''}" aria-pressed="${at === i}">${o.k ? im(o.k) : '<i></i>'}<b>${o.k ? R.CROP[o.k].name : 'แปลงว่าง'}</b><small>${!o.k ? 'รอปลูก' : p >= 1 ? 'พร้อมเก็บ' : sec(left)}</small>${o.k && p < 1 ? `<span class="bar"><s style="width:${p * 100}%"></s></span>` : ''}</button>`; }).join('')}</div>`;
      h += '<div class="act">';                                             // ช่องปุ่มสูงคงที่ รายการพืชข้างล่างไม่เลื่อนหนีนิ้ว
      if (L.length) h += `<button class="btn go" id="cl" data-collect="${b.id}">${im('sack')}เก็บผัก ${L.length} แปลง</button>`;
      else if (dry) h += `<button class="btn go" id="wt" data-water="${b.id}">${im('water')}รดน้ำทั้งสวน</button>`;
      else if (room === R.BEDS && b.beds.some(o => o.l)) h += `<button class="btn go" id="rp" data-replant="${b.id}">${im('time')}ปลูกชุดเดิม สลับแปลงให้</button>`;
      else h += `<small>${room ? 'แตะพืชข้างล่างเพื่อปลูกลงแปลงว่าง' : 'แตะแปลงเพื่อเปลี่ยนพืช หรือรอให้โต'}</small>`;
      h += '</div>';
      h += `<div class="sec"><b>${at != null && b.beds[at].k ? `ปลูกใหม่แทน${R.CROP[b.beds[at].k].name}` : room ? `เลือกพืชลงแปลง เหลือว่าง ${room}` : 'ทุกแปลงปลูกแล้ว'}</b><div class="dishes">${Object.entries(R.CROP).map(([k, o]) => { const i = at ?? R.bedFor(b, k), g = R.growth(S, m, b, k, i < 0 ? null : b.beds[i].l, q); return `<button id="pl-${k}" data-plant="${b.id},${k}" class="${i < 0 ? 'no' : ''}">${im(k)}<span><b>${o.name}</b><em>${R.RES[o.make[0]]} ${o.make[1]}</em><small class="use">${use(o.make[0])}</small><small>${sec(R.bedLeft(S, m, b, { k, g: 0, l: i < 0 ? null : b.beds[i].l }, q))} ${g.why.map(([t, v]) => `<span class="${v ? 'good' : 'bad'}">${t}</span>`).join(' ')}</small></span></button>`; }).join('')}</div></div>`;
      h += `<div class="sec"><b>${w ? 'คนสวน' : 'ให้คนมาดูแลสวนก็ได้'}</b><br><small>ดินชื้นตลอด และผักโตเร็วขึ้น 25%</small><div class="list" style="margin-top:6px">` + S.p.filter(p => !p.busy || p.work === b.id).sort((p, q) => (q.work === b.id) - (p.work === b.id) || !!p.work - !!q.work).map(p => person(p, `id="as${p.id}" data-assign="${p.id},${p.work === b.id ? 0 : b.id}"`, p.work === b.id, p.work === b.id ? 'แตะเพื่อให้พัก' : '')).join('') + '</div></div>';
      return h + tools + '</div>';
    }
    if (b.type === 'training') {
      const t = S.p.find(p => p.busy && p.busy.t === 'train'), q = c.p && R.person(S, c.p);
      if (t) h += prog(t.busy.left, t.busy.total, `${t.name}ฝึกเป็น${R.JOBS[t.busy.job].name}`) + `<button class="btn go" id="hp" data-help="${b.id}">${im('hammer')}ช่วยซ้อม</button>`;
      else if (q && !q.busy) h += `<b>${q.name}จะฝึกเป็นอะไร</b><div class="list" style="margin-top:6px">` + Object.entries(R.JOBS).filter(([k]) => k !== q.job).map(([k, j]) => `<button class="pp" id="tr-${k}" data-train="${q.id},${k}">${im('f_' + k + q.look)}<span><b>${j.name}</b><small>${j.role}</small><small>${j.skill.name}: ${j.skill.desc}</small></span></button>`).join('') + `</div><div class="sec row">${cost(q.lv && Object.keys(q.lv).length > 1 ? R.TRAIN.cost : R.TRAIN.cost)}<small>ใช้เวลา ${R.TRAIN.time} วิ อาชีพที่เคยฝึกแล้วสลับกลับฟรี</small></div><button class="btn sec" data-pickp="0">เลือกคนใหม่</button>`;
      else h += '<b>เลือกคนมาฝึก</b><div class="list" style="margin-top:6px">' + S.p.filter(p => !p.busy).sort((p, q) => (q.job === 'scout') - (p.job === 'scout') || !!p.work - !!q.work).map(p => person(p, `id="pk${p.id}" data-pickp="${p.id}"`)).join('') + '</div>';
      return h + tools + '</div>';
    }
    if (b.type === 'kitchen') {
      const at = S.pets.filter(k => S.posts[k] === 'kitchen'), n = R.slots(S);
      h += `<div class="pantry">${R.ING.map(k => `<button data-from="${k}">${im(k)}<b>${S.res[k]}</b><small>${R.RES[k]}</small></button>`).join('')}</div>`;
      if (b.left > 0) h += prog(b.left, b.total, 'กำลังทำ' + R.RES[b.dish || 'meal']) + `<button class="btn go" id="hp" data-help="${b.id}">${im('hammer')}ช่วยครัว</button>`;
      h += `<div class="sec"><b>เลือกจานที่จะทำ${b.lv > 1 ? ' ได้ครั้งละ 2' : ''}</b><div class="dishes">${Object.entries(R.DISH).map(([k, q]) => `<button id="ck-${k}" data-cook="${k}" class="${R.has(S, q.cost) && !(b.left > 0) ? '' : 'no'}">${im(k)}<span><b>${R.RES[k]}</b>${S.res[k] ? `<em>มี ${S.res[k]}</em>` : ''}<small>${q.fx}</small>${cost(q.cost)}</span></button>`).join('')}</div></div>`;
      h += `<div class="sec"><b>คู่หูหาวัตถุดิบ</b><div class="list" style="margin-top:6px">${Array.from({ length: n }, (_, i) => at[i] ? `<button class="pp on" data-open="pet">${im('f_' + at[i])}<span><b>${R.PETS[at[i]].name}</b><small>${petNote(at[i])}</small></span></button>` : `<button class="pp" data-open="pet">${im('pet')}<span><b>ที่ว่าง</b><small>${S.pets.length ? 'แตะเพื่อให้คู่หูเข้าครัว' : 'ฟักคู่หูที่ศาลาก่อน'}</small></span></button>`).join('')}</div></div>`;
      if (b.lv < 2) h += `<div class="sec"><button class="card" id="up" data-up="${b.id}" style="width:100%"><b>อัปเป็นระดับ 2</b><small>ทำครั้งเดียวได้สองจาน และรับคู่หูได้สองตัว</small>${cost(d.up)}</button></div>`;
      return h + '<p class="sec"><small>อาคารผลิตในระยะ 3 ช่องได้ผลผลิต +10%</small></p>' + tools + '</div>';
    }
    if (b.type === 'center') { h += `<div class="info">${b.lv > 1 ? 'ศูนย์เผ่าแข็งแรงเต็มที่ในเดโมนี้ รับประชากรเพิ่ม 3 คนแล้ว' : 'ระดับ 2 เพิ่มเพดานประชากร 3 คน แก่นธารหาได้จากปูหินและซากโบราณ'}</div>`; if (b.lv < 2) h += `<button class="card" id="up" data-up="${b.id}" style="width:100%"><span class="pic" style="height:110px"><img src="assets/ui/b_center2.png" alt="" style="max-height:110px"></span><b>อัปศูนย์เผ่าเป็นระดับ 2</b>${cost(R.CENTER2)}</button>`; h += `<div class="info">ขวัญเผ่า ${R.morale(S)} จาก 10: ทีมออกรบได้ HP +${R.morale(S)}% เพิ่มได้ด้วยของแต่ง</div>`; return h + tools + '</div>'; }
    if (b.type === 'house') { const L = S.p.filter(p => p.busy && p.busy.t === 'rest'); h += `<div class="info">รองรับชาวบ้าน 3 คน ตอนนี้ทั้งเผ่ามี ${S.p.length} จาก ${R.cap(S)} คน</div>${L.length ? '<b>กำลังพักฟื้น</b><div class="list" style="margin-top:6px">' + L.map(p => person(p, `data-person="${p.id}"`)).join('') + '</div>' : ''}`; return h + tools + '</div>'; }
    if (b.type === 'tower') { const g = S.b.filter(o => o.beds), k = g.some(o => R.gap(o, b) <= R.THIEF.near); return h + `<div class="info">${b.hill ? '<span class="good">บนเนินมองเห็นทางไปซากโบราณแล้ว</span>' : `<span class="bad">ยอดไม้บัง มองไม่เห็นซากโบราณ</span>${R.seesRuin(S) ? '' : ' ลองย้ายขึ้นเนินด้านขวาบน'}`}${g.length ? `<br>${k ? '<span class="good">มองเห็นสวน โจรเข้าใกล้ไม่ได้</span>' : `อยู่ไกลสวน ถ้าห่างไม่เกิน ${R.THIEF.near} ช่องจะช่วยเฝ้าโจร`}` : ''}${wardSay(b)}</div>${tools}</div>`; }
    if (b.type === 'pavilion') return h + `<div class="info">มีไข่รอฟัก ${S.eggs} ฟอง</div><button class="btn" data-open="pet">${im('pet')}ดูคู่หู</button>${tools}</div>`;
    return h + `<div class="info">${d.desc}${wardSay(b)}</div>${tools}</div>`;
  },
  map() {
    const row = (st, open, why) => { const done = S.done[st.id], foes = st.foes || ['toad', 'golem', 'shroom'], nx = done && R.HARD[st.id] && R.HARD[st.id][S.rank[st.id] || 0], rw = st.bags ? st.bags.reduce((o, q) => ({ ...o, [q.k]: (o[q.k] || 0) + q.n }), {}) : done || st.id === 'raid' ? st.again : st.first; return `<div class="stage${open ? '' : ' lock'}"><div class="th" style="background-image:url(assets/scene${st.scene}.webp)">${foes.map(f => im('f_' + f)).join('')}</div><div><h3>${st.name}${done && st.id !== 'raid' ? `<span class="pips" role="img" aria-label="ผ่านระดับ${R.RANK[S.rank[st.id] || 0].name}">${R.RANK.map((q, i) => `<i class="${i <= (S.rank[st.id] || 0) ? 'p' : ''}"></i>`).join('')}</span>` : ''}</h3><small>${open ? nx ? `<b>ระดับ${R.RANK[(S.rank[st.id] || 0) + 1].name}</b> ${nx.text}` : st.text : why}</small><div class="cost"><span>${st.bags ? 'ของที่หายไป' : 'รางวัล'}</span>${Object.entries(rw).map(([k, v]) => `<span>${im(k)}${v}</span>`).join('')}${!done && st.boss ? `<span>${im('pet')}ไข่คู่หู</span>` : ''}</div></div>${open ? `<button class="btn go" data-stage="${st.id}">จัดทีม</button>` : ''}</div>`; };
    const nt = R.nightOpen(S) ? (st => `<div class="stage"><div class="th" style="background-image:url(assets/scene4.webp)">${[...new Set(st.roads.flatMap(r => r.foes))].slice(0, 4).map(f => im('f_' + f)).join('')}</div><div><h3>${st.name}</h3><small>${st.text}</small><div class="cost"><span>รางวัล</span>${Object.entries(st.first).map(([k, v]) => `<span>${im(k)}${v}</span>`).join('')}</div></div><button class="btn go" data-night>จัดสองทีม</button></div>`)(R.nightStage(S)) : '';
    const wild = G.world ? G.world.row() : '', first = !!S.done[1];                  // ก่อนผ่านด่านแรก เป้าหมายพาไปด่านแรก ป่าจึงอยู่ใบที่สอง
    return head('สำรวจ') + '<div class="sc">' + (first ? wild : '') + (S.thief ? row(R.denStage(S), true) : '') + (S.raid ? row(R.raidStage(S), true) : '') + nt + [...R.STAGES].sort((a, b) => { const x = R.stageOpen(S, a.id), y = R.stageOpen(S, b.id); return y - x || (x ? b.id - a.id : a.id - b.id); }).map(st => row(st, R.stageOpen(S, st.id), st.id === 4 ? (S.done[3] ? 'ต้องมีหอสังเกตการณ์บนเนินจึงจะเห็นทาง' : 'ผ่านสะพานเก่าของปูหินก่อน') : 'ผ่านด่านก่อนหน้าก่อน') + (!first && st.id === 1 ? wild : '')).join('') + '</div>';
  },
  team(c) {
    const st = c.st, T = c.team, foes = foesOf(st), fix = new Set(foes.map(q => FIX[q.trait])), base = R.STAGES[st.id - 1], rw = st.rank && (S.rank[st.id] || 0) < st.rank ? st.first : null;
    return head('จัดทีมไป' + st.name) + `<div class="sc">${base && S.done[st.id] ? `<div class="tabs" role="tablist">${R.RANK.map((q, i) => `<button role="tab" aria-selected="${(st.rank || 0) === i}" data-rank="${i}" ${R.rankOpen(S, base, i) ? '' : 'disabled'}>${q.name}</button>`).join('')}</div>` : ''}<div class="info">${st.text}${st.rank ? ` <small>HP ×${st.mul} แรงตี ×${st.hit}</small>` : ''}${foeRows(foes)}${st.route ? 'มีชุดอาหาร ' + S.res.meal + ' ชุด' : ''}${rw ? `<div class="cost"><span>ชนะครั้งแรกได้</span>${Object.entries(rw).map(([k, v]) => `<span title="${R.RES[k]}">${im(k)}${v}</span>`).join('')}</div>` : ''}</div>
    ${slotRow(T)}${petRow(c.pet)}${dishRow(c.dish, c.pet)}${crew(T, fix)}</div>
    <div class="act"><button class="btn sec" data-open="map">กลับ</button><button class="btn go" data-go ${T.filter(Boolean).length === 3 && S.res.food >= st.food ? '' : 'disabled'}>${im('food')}${st.food ? 'ใช้ ' + st.food + ' ' : ''}ออกเดินทาง</button></div>`;
  },
  /** คืนเฝ้ายาม: สองแท็บคือสองทาง เห็นศัตรูและทีมของทั้งสองทางพร้อมกันเสมอ */
  night(c) {
    const st = R.nightStage(S), i = c.i, me = c.T[i], ot = c.T[1 - i], rd = st.roads[i], foes = foesOf(rd), fix = new Set(foes.map(q => FIX[q.trait])), full = c.T.every(t => t.team.every(Boolean));
    return head(st.name) + `<div class="sc"><div class="roads" role="tablist">${st.roads.map((r, k) => `<button role="tab" id="rd${k}" aria-selected="${k === i}" data-road="${k}"><b>${r.name}</b><span class="vs">${r.foes.map(f => im('f_' + f)).join('')}</span><span class="us">${c.T[k].team.map(id => { const p = id && R.person(S, id); return p ? face(p) : '<i></i>'; }).join('')}</span></button>`).join('')}</div>
    <div class="info">${st.text} <small>HP ×${rd.mul} แรงตี ×${rd.hit}</small>${foeRows(foes)}${wardRow(rd)}<div class="cost rwd"><span>ผ่านคืนนี้ได้</span>${Object.entries(st.first).map(([k, v]) => `<span title="${R.RES[k]}">${im(k)}${v}</span>`).join('')}<span>ยันได้ทั้งสองทาง</span><span>${im('coin')}+${R.NIGHT.both}</span></div></div>
    ${slotRow(me.team)}${petRow(me.pet, k => ot.pet === k ? `<small>ไปกับทีม${st.roads[1 - i].name}</small>` : '')}${dishRow(me.dish, me.pet, k => S.res[k] - (ot.dish === k ? 1 : 0))}${crew(me.team, fix, p => ot.team.includes(p.id) ? `<span class="bad">เฝ้า${st.roads[1 - i].name}อยู่</span>` : '')}</div>
    <div class="act"><button class="btn sec" data-open="map">กลับ</button>${full || !me.team.every(Boolean) ? '' : `<button class="btn" data-road="${1 - i}">จัด${st.roads[1 - i].name}ต่อ</button>`}<button class="btn go" data-light ${full && S.res.food >= st.food ? '' : 'disabled'}>${im('torch')}จุดคบไฟ ใช้ ${im('food')}${st.food}</button></div>`;
  },
  pet() {
    const pav = R.count(S, 'pavilion', true);
    return head('สัตว์คู่หู') + `<div class="info">${S.eggs ? (pav ? '<span class="good">มีไข่พร้อมฟัก ' + S.eggs + ' ฟอง</span> เลือกคู่หูได้เลย' : 'มีไข่ ' + S.eggs + ' ฟอง สร้างศาลาคู่หูก่อนจึงจะฟักได้') : S.pets.length ? 'ตัวหนึ่งทำงานได้ที่เดียว ตัวที่พาไปกับทีมจะหยุดงานไว้ก่อน' + (S.pets.length < 3 ? ' ไข่ฟองต่อไปได้จากซากโบราณ' : '') : 'ไข่ฟองแรกได้จากการชนะปูหินเฝ้าสะพาน'}</div><div class="sc"><div class="cards">` + Object.entries(R.PETS).map(([k, p]) => { const own = S.pets.includes(k); return `<div class="card"><span class="pic" style="height:96px"><img src="assets/ui/f_${k}.png" alt="" style="max-height:96px;${own || S.eggs ? '' : 'filter:brightness(.25)'}"></span><b>${p.name}</b><small>รบ: ${p.skill}</small><small>สำรวจ: ${p.trait}</small><small>ครัว: หา${R.RES[p.find]}นาทีละ 1</small><small>หมู่บ้าน: ${p.help}</small><div style="margin-top:auto;padding-top:6px">${own ? `<small class="now">${petNote(k)}</small><div class="jobs"><button data-post="${k},kitchen" aria-pressed="${S.posts[k] === 'kitchen'}">เข้าครัว</button><button data-post="${k},work" aria-pressed="${S.posts[k] === 'work'}">ช่วยหมู่บ้าน</button>${R.count(S, 'garden', true) ? `<button data-post="${k},guard" aria-pressed="${S.posts[k] === 'guard'}">เฝ้าสวน</button>` : ''}</div>` : `<button class="btn go" data-hatch="${k}" style="width:100%" ${S.eggs && pav ? '' : 'disabled'}>ฟักตัวนี้</button>`}</div></div>`; }).join('') + '</div></div>';
  },
};
/* ---- ปุ่มในแผงทั้งหมด */
$('#panel').addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t || t.disabled) return; const d = t.dataset;
  if ('x' in d) { G.audio.play('click'); U.close(); return U.refresh(); }
  if (d.fr) return G.friends.click(d);
  if (d.tab) { tab = d.tab; G.audio.play('click'); return draw(true); }
  if (d.open) return U.open(d.open, { stay: 1 });
  if (d.build) { const c = R.BUILD[d.build]; if (!R.has(S, c.cost)) { U.toast(R.lack(S, c.cost)); return G.audio.play('no'); } if (c.time && S.b.some(b => b.st === 'build' || b.st === 'up')) { U.toast('ช่างกำลังสร้างอาคารอื่นอยู่'); return G.audio.play('no'); } U.close(); return U.place(d.build); }
  if (d.person) { cur = { k: 'person', id: +d.person }; return draw(true); }
  if (d.feed) return did(R.feed(S, +d.feed), 'heal');
  if (d.assign) { const [p, b] = d.assign.split(',').map(Number); return did(R.assign(S, m, p, b), 'click'); }
  if (d.move) { const b = R.find(S, +d.move); U.close(); return U.place(b.type, b); }
  if (d.remove) { if (did(R.remove(S, +d.remove), 'place')) { U.close(); G.village.grid(); } return; }
  if (d.help) return G.helpAt(+d.help);
  if (d.collect) return G.collectAt(+d.collect);
  if (d.water) return G.waterAt(+d.water);
  if (d.bed) { const b = R.find(S, cur.id), i = +d.bed; if (R.ripe(b).includes(b.beds[i])) return G.collectAt(b.id); cur.bed = cur.bed === i ? null : i; G.audio.play('click'); return draw(true); }
  if (d.plant) { const [b, k] = d.plant.split(','), i = cur.bed; if (did(R.plant(S, +b, k, i ?? undefined), 'place')) cur.bed = null; return draw(true); }
  if (d.replant) return did(R.replant(S, +d.replant), 'place');
  if (d.up) { const b = R.find(S, +d.up); if (did(R.upgrade(S, b.id), 'done')) G.village.burst(b); return; }
  if (d.pickp) { cur.p = +d.pickp; G.audio.play('click'); return draw(true); }
  if (d.train) { const [p, j] = d.train.split(','); if (did(R.train(S, +p, j), 'done')) cur.p = 0; return draw(true); }
  if (d.cook) { const c = R.DISH[d.cook].cost, k = R.ING.find(k => c[k] && S.res[k] < c[k]), r = R.cook(S, d.cook); if (!r.ok && k && r.why.startsWith('ขาด')) r.why += ' ' + R.from(S, k); return did(r, 'place'); }
  if (d.from) { G.audio.play('click'); return U.toast(R.RES[d.from] + ' ' + S.res[d.from] + '/' + R.CAP[d.from] + ' ' + R.from(S, d.from)); }
  if (d.post) { const [k, j] = d.post.split(','), r = R.post(S, k, j); if (did(r, 'guard') && r.out) U.toast(R.PETS[r.out].name + 'ออกจากครัวแล้ว'); return; }
  if (d.rank) { cur.st = R.stageAt(R.STAGES[cur.st.id - 1], +d.rank); G.audio.play('click'); return draw(true); }
  if ('dish' in d && cur.k !== 'night') { cur.dish = d.dish || null; G.audio.play('click'); return draw(true); }
  if (d.stage) { const st = d.stage === 'raid' ? S.raid && R.raidStage(S) : d.stage === 'thief' ? S.thief && R.denStage(S) : R.STAGES[d.stage - 1]; return st ? U.team(st) : U.open('map', { stay: 1 }); }
  if ('night' in d) return U.night(); if ('wild' in d) { U.close(); U.refresh(); return G.world.enter(d.wild); }
  if (d.road) { cur.i = +d.road; G.audio.play('click'); const e = $('#panel .sc'); draw(true); if (e) e.scrollTop = 0; return; }
  if (d.ward) return U.goWard(d.ward, cur.i);
  if (cur && cur.k === 'night') { const me = cur.T[cur.i], ot = cur.T[1 - cur.i];
    if (d.pick) { const id = +d.pick, i = me.team.indexOf(id); if (i >= 0) me.team[i] = 0; else { const f = me.team.indexOf(0); if (f < 0) return U.toast('ทีมนี้เต็ม 3 คนแล้ว แตะคนในช่องเพื่อเอาออก'); const o = ot.team.indexOf(id); if (o >= 0) ot.team[o] = 0; me.team[f] = id; } }
    else if (d.off) me.team[+d.off] = 0;
    else if ('pet' in d) { me.pet = d.pet || null; if (me.pet && ot.pet === me.pet) ot.pet = null; for (const t of cur.T) if (!t.pet && t.dish === 'treat') t.dish = null; }
    else if ('dish' in d) me.dish = d.dish || null;
    else if ('light' in d) { const st = R.nightStage(S), T = cur.T.map(t => ({ ids: [...t.team], pet: t.pet, dish: t.dish })), r = R.watch(S, st, T); if (!r.ok) { U.toast(r.why); return G.audio.play('no'); } G.lastNight = T; U.close(); G.save(); return G.night(st, T); }
    G.audio.play('click'); return draw(true);
  }
  if (d.pick) { const i = cur.team.indexOf(+d.pick); if (i >= 0) cur.team[i] = 0; else { const f = [0, 1, 2].find(k => !cur.team[k]); if (f == null) return U.toast('ทีมเต็ม 3 คนแล้ว แตะคนในช่องเพื่อเอาออก'); cur.team[f] = +d.pick; } G.audio.play('click'); return draw(true); }
  if (d.off) { cur.team[+d.off] = 0; G.audio.play('click'); return draw(true); }
  if ('pet' in d) { S.pet = cur.pet = d.pet || null; if (!cur.pet && cur.dish === 'treat') cur.dish = null; G.audio.play('guard'); G.save(); return draw(true); }
  if (d.hatch) { if (did(R.pickPet(S, d.hatch), 'win')) { const b = S.b.find(b => b.type === 'pavilion'); if (b) { G.village.burst(b, ['#98f4d2', '#ffffff', '#62dcbe']); G.focus(b); } U.close(); U.toast(R.PETS[d.hatch].name + 'มาอยู่กับเผ่าแล้ว', true); } return; }
  if ('go' in d) { const { st, team } = cur, r = R.depart(S, st, team, { pet: cur.pet, dish: cur.dish }); if (!r.ok) { U.toast(r.why); return G.audio.play('no'); } G.lastTeam = [...team]; U.close(); G.save(); G.trip(st, team); }
});
U.team = st => { const ok = i => { const p = R.person(S, i); return p && !p.busy; }; let T = (G.lastTeam || []).filter(ok); const W = { guard: 0, scout: 1, spear: 2, sling: 3, heal: 4 };
  for (const p of S.p.filter(p => !p.busy && !T.includes(p.id)).sort((a, b) => (a.job === 'scout') - (b.job === 'scout') || !!a.work - !!b.work || b.lv[b.job] - a.lv[a.job])) if (T.length < 3) T.push(p.id);
  if (!G.lastTeam) T.sort((a, b) => W[R.person(S, a).job] - W[R.person(S, b).job]); cur = { k: 'team', st, team: [T[0] || 0, T[1] || 0, T[2] || 0], dish: null, pet: S.pet && R.petOut(S, S.pet) ? S.pets.find(k => !R.petOut(S, k)) || null : S.pet }; G.audio.play('click'); draw(true); };

/** เปิดหน้าจัดเวรยาม ใช้ทีมของคืนก่อนถ้ายังว่างครบ */
U.night = (i = 0) => {
  if (!R.nightOpen(S)) return; const free = id => { const p = R.person(S, id); return p && !p.busy; }, old = G.lastNight, T = [0, 1].map(k => ({ team: [0, 1, 2].map(n => old && free(old[k].ids[n]) ? old[k].ids[n] : 0), pet: old && !(old[k].pet && R.petOut(S, old[k].pet)) ? old[k].pet : null, dish: null })), P = S.pets.filter(k => !R.petOut(S, k)), p0 = P.includes(S.pet) ? S.pet : P[0];
  if (!old) R.muster(S).forEach((L, k) => L.forEach((id, n) => { T[k].team[n] = id; })); if (!old) [p0, P.find(k => k !== p0)].forEach((k, n) => { T[n].pet = k || null; });
  G.village.sel = null; cur = { k: 'night', T, i }; G.audio.play('click'); draw(true); U.refresh(); U.tipOnce('new-night'); U.tipOnce('night', 'ศัตรูมาสองทางพร้อมกัน ดูหน้าศัตรูของทั้งสองทางก่อน แล้วค่อยแบ่งคน');
};
/** พาไปตั้งหอ โคม หรือรั้วที่ปากทาง */
U.goWard = (type, i) => {
  const w = R.WARD[type], c = R.BUILD[type], rd = R.ROADS[i]; if (R.nightStage(S).roads[i].has[type]) { G.audio.play('click'); return U.toast(w.name + 'แล้ว ' + w.fx, true); }
  const no = t => { G.audio.play('no'); U.toast(t); }; if (!R.has(S, c.cost)) return no(R.lack(S, c.cost)); if (R.count(S, type) >= c.max) return no(`มี${c.name}ครบ ${c.max} แล้ว กดค้างที่ตัวเก่าเพื่อย้ายมา`); if (c.time && S.b.some(b => b.st === 'build' || b.st === 'up')) return no('ช่างกำลังสร้างอาคารอื่นอยู่');
  U.close(); const [x, y] = G.iso(...rd.at); G.cam.x = x; G.cam.y = y; U.place(type); $('#toasts').innerHTML = ''; U.toast(`ตั้ง${c.name}บนช่องสีส้ม ใกล้${rd.name}${w.n > 1 ? ' ให้ครบ ' + w.n : ''}`);
};

/* ---- โหมดวาง */
U.place = (type, b) => { G.village.startPlace(type, b); G.audio.play('click'); const P = G.village.place, n = R.BUILD[type].size, [x, y] = G.iso(P.x + n / 2, P.y + n / 2); G.pan(x, y + 20); U.placeBar(); U.refresh(); };
U.placeBar = () => {
  const P = G.village.place, e = $('#placebar'); $('#dock').hidden = !!P; if (!P) { e.hidden = true; return; } const d = R.BUILD[P.type], L = P.bonus.list;
  const why = P.ok ? L.map(([n, v]) => v ? `<span class="good">${n}${v < 1 ? ' +' + Math.round(v * 100) + '%' : ''}</span>` : `<span class="bad">${/[:]/.test(n) ? '' : 'ไม่'}${n}</span>`).join('  ') || d.desc : `<span class="bad">${P.why}</span>`;
  const old = P.id && d.make ? R.yieldOf(S, m, R.find(S, P.id)) : null;
  e.hidden = false; e.innerHTML = `<div class="row"><div class="d info" style="margin:0;background:none;padding:0 4px"><div class="big">${d.make ? im(d.make[0]) + (old != null && old !== P.yield ? old + ' → ' : '') + P.yield + ' ต่อรอบ' : d.name}</div>${why}</div><button class="btn sec" id="pl-x">ยกเลิก</button><button class="btn sec" id="pl-r">หมุน</button><button class="btn go" id="pl-ok" ${P.ok ? '' : 'disabled'}>${P.id ? 'ย้ายมาที่นี่' : 'สร้างตรงนี้'}</button></div>`;
  $('#pl-x').onclick = () => { G.village.place = null; G.audio.play('click'); U.placeBar(); U.refresh(); }; $('#pl-r').onclick = () => { P.f ^= 1; G.audio.play('click'); }; $('#pl-ok').onclick = U.confirmPlace;
};
U.confirmPlace = () => {
  const P = G.village.place; if (!P || !P.ok) { G.audio.play('no'); return P && U.toast(P.why); }
  const r = P.id ? R.move(S, m, P.id, P.x, P.y, P.f) : R.build(S, m, P.type, P.x, P.y, P.f); if (!r.ok) { U.toast(r.why); return G.audio.play('no'); }
  const b = P.id ? R.find(S, P.id) : r.b; R.sync(S, m); const again = !P.id && R.BUILD[P.type].decor != null && R.has(S, R.BUILD[P.type].cost) && R.count(S, P.type) < R.BUILD[P.type].max;
  G.village.place = null; b.pop = 1; G.village.grid(); G.village.dust(b); G.audio.play('place'); G.save();
  if (b.type === 'tower' && b.st === 'ok') towerSay(b);
  if (again) { G.village.startPlace(P.type); G.village.place.f = P.f; } else if (b.st === 'build') { U.select(b.id); U.tipOnce('help', 'แตะอาคารที่กำลังสร้างหรือผลิตเพื่อช่วยงาน'); }
  U.placeBar(); U.refresh(true);
};

/* ---- หน้าต่าง */
const modal = (h, cls = '') => { const e = $('#modal'); e.className = cls; e.innerHTML = h; e.hidden = false; const b = e.querySelector('.btn:not(.sec)'); if (b) b.focus({ preventScroll: true }); return e; };
U.modal = modal;
const shut = () => { $('#modal').hidden = true; $('#modal').innerHTML = ''; };
U.shut = shut;
U.title = (has, go) => { document.body.dataset.mode = 'title'; modal(`<div class="title"><h1>เผ่าริมธาร</h1><p>สร้างหมู่บ้านริมลำธาร ฝึกชาวบ้านเป็นนักรบ แล้วพาทีมข้ามสะพานออกไปเปิดป่าผืนเดียวกัน</p><button class="btn go" id="go">${has ? 'เล่นต่อ' : 'เริ่มสร้างเผ่า'}</button></div>`, 'clear'); $('#go').onclick = () => { shut(); document.body.dataset.mode = 'village'; go(); }; };
const loot = g => `<div class="loot">${Object.entries(g).map(([k, v]) => `<span>${im(k)}+${v}<small>${R.RES[k]}</small></span>`).join('')}</div>`;
const PLN = { rush: 'เร่งบุก', guard: 'ตั้งรับ', skill: 'ใช้สกิล' };
/** สรุปผลการรบเป็นภาษาคน และหารอบที่เสียหายหนักสุด */
function report(o) {
  const nm = id => (o.units.find(u => u.id === id) || {}).name; let worst = null;
  const rows = o.log.map(q => { let lost = 0, by = null; const t = []; for (const s of q.steps) for (const g of s.tg || []) { if (!g.d) continue; const me = g.id[0] === 'h', d = g.d - (g.g || 0); if (me) { lost += d; if (!by || d > by.d) by = { d, s }; } t.push(`${s.id ? nm(s.id) : s.t === 'psn' ? 'พิษ' : 'คู่หู'}${s.id && s.id[0] === 'e' ? ` (${R.INTENT[s.sk][0]})` : ''} ทำ${nm(g.id)} ${d}${g.g ? ` กัน ${g.g}` : ''}${g.ko ? ' หมดสภาพ' : ''}`); } if (!worst || lost > worst.lost) worst = { lost, r: q.r, plan: q.plan, by }; return `<p><b>รอบ ${q.r} ${PLN[q.plan]}</b><br>${t.join('<br>')}</p>`; });
  let tip = ''; if (worst && worst.lost) { const sk = worst.by && worst.by.s.sk, k = sk && R.INTENT[sk] ? R.INTENT[sk][0] : 'พิษ'; tip = `เสียหายหนักสุดในรอบ ${worst.r} รวม ${worst.lost} HP จาก “${k}”`; if (worst.plan !== 'guard' && (sk === 'heavy' || sk === 'slam')) tip += ' ลองกดตั้งรับเมื่อเห็นป้ายนี้'; else if (o.over === 'time') tip += ' ทีมตีเบาไป ลองเพิ่มนักขว้างหอกหรือพรานสลิง'; }
  const tr = o.units.find(u => u.side && u.trait && u.hp > 0); if (tr) { const j = FIX[tr.trait], own = o.units.find(u => u.job === j), sk = R.JOBS[j].skill.name; tip = `${tr.name}ยัง${{ dodge: 'ปัดอาวุธไกลอยู่', shell: 'เกล็ดไม่แตก' }[tr.trait]} ${own ? `${own.name}มีสกิล${sk} แตะหน้าเขาในรอบแรก ๆ` : `ลองพา${R.JOBS[j].name}ไปใช้สกิล${sk} มือใหม่ก็ทำได้`}${tip ? '<br>' + tip : ''}`; }
  if (o.over === 'time' && !tip) tip = 'ครบ 8 รอบแล้วยังไม่ชนะ ลองเพิ่มคนทำดาเมจ';
  return { html: `<details class="log"><summary>ดูผลทีละรอบ</summary>${rows.join('')}</details>`, tip };
}
U.result = (o, r, st, retry) => new Promise(res => {
  const win = r.win, q = report(o);
  modal(`<div class="dlg wood"><h2>${st.id === 'thief' && r.lost ? !win || r.lost.length && r.lost.length === st.bags.length ? 'โจรหนีไปได้' : r.lost.length ? 'ชิงคืนได้บางส่วน' : 'ชิงผักคืนได้ครบ' : win ? 'ชนะแล้ว' : o.over === 'time' ? 'ครบ 8 รอบ ศัตรูยังยืนอยู่' : o.over === 'quit' ? 'ถอยกลับเผ่า' : 'ทีมหมดสภาพ'}</h2><p class="c">${st.name}${st.id === 'thief' ? r.lost && r.lost.length ? ' โจรหนีไปกับ' + G.bagText(r.lost) : '' : win ? '' : ' ลองใหม่ได้เสมอ หมู่บ้านไม่เสียหาย'}</p>${Object.keys(r.gain).length ? loot(r.gain) : ''}${r.egg ? `<div class="loot"><span>${im('pet')}ไข่คู่หู</span></div>` : ''}${r.lvup.length ? `<p class="c"><b>${[...new Map(r.lvup.map(t => [t.split(' ')[0], t])).values()].join(', ')}</b></p>` : ''}${o.ko.length ? `<p class="c">พักฟื้นที่บ้าน: ${o.ko.map(i => R.person(S, i).name).join(', ')}</p>` : ''}${!win && q.tip ? `<div class="info">${q.tip}</div>` : ''}${o.log.length ? q.html : ''}<div class="act">${win || !retry ? '' : '<button class="btn" id="m-re">จัดทีมใหม่</button>'}<button class="btn ${win ? 'go' : 'sec'}" id="m-ok">กลับเผ่า</button></div></div>`);
  $('#m-ok').onclick = () => { shut(); res(false); }; const e = $('#m-re'); if (e) e.onclick = () => { shut(); res(true); };
});
U.route = (node, i, ctx) => new Promise(res => {
  const dots = `<div class="dots" aria-label="จุดที่ ${i + 1} จาก ${R.ROUTE.length}">${R.ROUTE.map((n, k) => `<i class="${k < i ? 'p' : k === i ? 'n' : n.t === 'fight' ? 'f' : ''}"></i>`).join('')}</div>`;
  const tm = `<div class="row" style="justify-content:center">${ctx.ids.map(id => { const p = R.person(S, id), h = ctx.hp[id] ?? 1; return `<div class="pp" style="width:134px">${face(p)}<span class="grow"><b>${p.name}</b><span class="bar"><s style="width:${h * 100}%"></s></span><small>${h ? 'HP ' + Math.round(h * 100) + '%' : 'หมดสภาพ'}</small></span></div>`; }).join('')}</div>`;
  const opt = o => { const no = (o.pet && S.pet !== o.pet && 'ต้องพา' + R.PETS[o.pet].name + 'มาด้วย') || (o.job && !ctx.ids.some(q => R.person(S, q).job === o.job && ctx.hp[q] !== 0) && 'ต้องมี' + R.JOBS[o.job].name + 'ในทีม') || (o.cost && !R.has(S, o.cost) && R.lack(S, o.cost)); return `<button data-o="${o.id}" ${no ? 'disabled' : ''}><b>${o.text}</b><small>${o.note}${no ? ' (' + no + ')' : ''}</small></button>`; };
  const got = Object.entries(ctx.gain).filter(q => q[1]); modal(`<div class="dlg wood"><h2>${node.name}</h2>${dots}${node.text ? `<p class="c" style="margin-bottom:8px">${node.text}</p>` : '<p class="c" style="margin-bottom:8px">มีบางอย่างขยับอยู่ข้างหน้า</p>'}${tm}${got.length ? `<p class="c sec">เก็บได้แล้ว ${got.map(([k, v]) => R.RES[k] + ' ' + v).join(', ')}</p>` : ''}${node.t === 'fight' ? `<div class="act"><button class="btn sec" data-o="out">ถอนตัวพร้อมของ</button><button class="btn go" data-o="fight">${im('rush')}เข้าต่อสู้</button></div>` : `<div class="opt">${node.opts.map(opt).join('')}</div>`}</div>`);
  $$('#modal [data-o]').forEach(b => b.onclick = () => { G.audio.play('click'); shut(); res(b.dataset.o); });
});
const mini = (L, hp) => `<span class="us">${L.map(id => { const p = R.person(S, id); return `<span class="${hp && !hp[id] ? 'ko' : ''}">${face(p)}</span>`; }).join('')}</span>`;
/** สถานะสองทางระหว่างคืน: ยังไม่ถึง กำลังมา ยันได้ แตก */
const roadRows = (st, T, held, now) => `<div class="rds">${st.roads.map((r, k) => `<div class="rd ${held[k] === true ? 'ok' : held[k] === false ? 'no' : k === now ? 'on' : ''}"><b>${r.name}</b><span class="vs">${r.foes.map(f => im('f_' + f)).join('')}</span>${mini(T[k].ids)}<em>${held[k] === true ? 'ยันได้' : held[k] === false ? 'ทางแตก' : k === now ? 'ศัตรูมาแล้ว' : 'กำลังคืบมา'}</em></div>`).join('')}</div>`;
const ask = (html, cls) => new Promise(res => { modal(html, cls); $$('#modal [data-o]').forEach(b => b.onclick = () => { G.audio.play('click'); shut(); res(b.dataset.o); }); });
U.watch = (st, T, held, i) => ask(`<div class="dlg wood"><h2>${st.name}</h2>${roadRows(st, T, held, i)}<div class="act"><button class="btn go" data-o="go">${im('torch')}เฝ้า${st.roads[i].name}</button></div></div>`, 'low');
U.stand = (st, T, held, left, hp) => { const w = held[0] ? 0 : 1, n = {}; for (const q of left) n[q.key] = (n[q.key] || 0) + 1; return ask(`<div class="dlg wood"><h2>ศัตรูบุกถึงศูนย์เผ่า</h2>${roadRows(st, T, held)}<p class="c">${Object.entries(n).map(([k, v]) => R.FOES[k].name + (v > 1 ? ' ' + v + ' ตัว' : '')).join(' ')} หลุดมาจาก${st.roads[1 - w].name} ทีม${st.roads[w].name}วิ่งกลับมาขวาง ได้พักหายใจ HP +${R.NIGHT.rest * 100}%</p>
  <div class="row" style="justify-content:center">${T[w].ids.map(id => { const p = R.person(S, id), h = hp[id]; return `<div class="pp" style="width:134px">${face(p)}<span class="grow"><b>${p.name}</b><span class="bar"><s style="width:${h * 100}%"></s></span><small>${h ? 'HP ' + Math.round(h * 100) + '%' : 'หมดสภาพ'}</small></span></div>`; }).join('')}</div><div class="act"><button class="btn sec" data-o="out">หลบในศูนย์เผ่า</button><button class="btn go" data-o="go">${im('guard')}ตั้งรับหน้าศูนย์เผ่า</button></div></div>`, 'low'); };
/** เช้าแล้ว: สรุปทั้งคืน  bad = การรบที่แพ้ ใช้หาคำแนะนำ */
U.dawn = (st, T, res, r, bad) => {
  const nx = r.win && R.nightStage(S), q = bad && bad.log.length ? report(bad) : null;
  return ask(`<div class="dlg wood"><h2>${r.both ? 'ยันไว้ได้ทั้งสองทาง' : r.win ? 'รักษาศูนย์เผ่าไว้ได้' : 'คืนนี้ถอยไปหลบก่อน'}</h2><p class="c">${r.win ? st.name + ' ผ่านไปแล้ว' : 'ชาวบ้านหลบในศูนย์เผ่าจนเช้า ไม่มีอะไรเสียหาย จุดคบไฟใหม่ได้เสมอ'}</p>${roadRows(st, T, res.held)}${Object.keys(r.gain).length ? loot(r.gain) : ''}${r.lvup.length ? `<p class="c"><b>${[...new Map(r.lvup.map(t => [t.split(' ')[0], t])).values()].join(', ')}</b></p>` : ''}${res.ko.length ? `<p class="c">พักฟื้นที่บ้าน: ${res.ko.map(i => R.person(S, i).name).join(', ')}</p>` : ''}${!r.win && q && q.tip ? `<div class="info">${q.tip}</div>` : ''}${nx ? `<div class="info"><b>คืนต่อไป</b> ${nx.text}</div>` : ''}${q ? q.html : ''}<div class="act">${r.win ? '' : '<button class="btn" data-o="again">จัดเวรใหม่</button>'}<button class="btn ${r.win ? 'go' : 'sec'}" data-o="ok">กลับเผ่า</button></div></div>`);
};
U.ending = () => { G.audio.play('win'); modal(`<div class="dlg wood"><h2>เผ่าริมธารเติบโตแล้ว</h2><div class="loot"><span><img src="assets/ui/b_center2.png" alt="" style="width:auto;height:120px"></span></div><p class="c">ชนะครบทุกด่านในระดับเข้มมาก ด้วยทีมที่เลือกให้เหมาะกับศัตรูแต่ละแบบ</p><div class="loot"><span>${S.p.length}<small>ชาวเผ่า</small></span><span>${S.wins}<small>ครั้งที่ชนะ</small></span><span>${S.pets.length}<small>คู่หู</small></span></div><div class="act"><button class="btn go" id="m-ok">เล่นต่ออิสระ</button></div></div>`); $('#m-ok').onclick = shut; };
U.menu = () => {
  modal(`<div class="dlg wide wood"><div class="hd"><h2>วิธีเล่น</h2><button class="x" id="m-x" aria-label="ปิด">×</button></div><div class="sc" style="line-height:1.6"><p><b>หมู่บ้าน</b> แตะไอคอนเหนืออาคารเพื่อเก็บของ แตะอาคารที่กำลังทำงานเพื่อช่วยให้เร็วขึ้นได้ถึงครึ่งรอบ กดค้างที่อาคารเพื่อย้าย ย้ายฟรีเสมอ</p><p class="sec"><b>ตำแหน่ง</b> ท่าน้ำริมน้ำ โรงไม้ชิดป่า ลานหินชิดโขดหิน ได้ผลผลิต +15% ใกล้โรงครัวอีก +10% ส่วนหอต้องอยู่บนเนิน</p><p class="sec"><b>สวน</b> แตะสวนแล้วเลือกพืชลง 4 แปลง ติดน้ำดินชื้นเอง ไม่ติดน้ำต้องรดน้ำหรือให้คนสวนดูแล ปลูกสลับชนิดกันดินไม่จืด ผักสุกไม่เน่า แต่ค้างแปลงนานโจรจะมา ให้คู่หูเฝ้าหรือตั้งหอใกล้สวนได้</p><p class="sec"><b>ครัวและคู่หู</b> ให้คู่หูเข้าครัวเพื่อหาวัตถุดิบ แล้วทำอาหารที่แก้ทางศัตรู พกได้เที่ยวละจาน ด่านที่ผ่านแล้วเลือกระดับเข้มได้ รางวัลดีขึ้น</p><p class="sec"><b>ต่อสู้</b> ป้ายเหนือหัวศัตรูบอกสิ่งที่มันจะทำในรอบนี้ ตั้งรับตอนมันทุบ เร่งบุกตอนมันง้างหรือเกราะเปิด แตะศัตรูเพื่อเล็ง แตะเพื่อนเพื่อสลับขึ้นแนวหน้าได้รอบละครั้ง</p><p class="sec"><b>ป่าฝั่งใต้</b> กดสำรวจแล้วพาทีมสามคนข้ามสะพานออกไป แตะพื้นที่มองเห็นเพื่อปูทาง ข้ามเหวต้องสร้างสะพาน ภูเขาต้องอ้อม ทีมสู้ตรงที่เจอกันเลย และรอคำสั่งทีละจังหวะ ระหว่างนั้นหมู่บ้านยังทำงานต่อ</p><p class="sec"><b>แพ้</b> ไม่เสียอาคารหรือคน คนที่หมดสภาพพักที่บ้านไม่เกิน 1 นาที</p><p class="sec"><b>คีย์บอร์ด</b> ในฉากต่อสู้: Q เร่งบุก, W ตั้งรับ, 1 ถึง 3 สกิล, E คู่หู ในหมู่บ้าน: B สร้าง, P คน, M สำรวจ, Esc ปิด</p></div><div class="act"><button class="btn sec" id="m-new">เริ่มเผ่าใหม่</button>${window.RIVER_ONLINE ? '<button class="btn sec" id="m-mv">เล่นต่อที่เครื่องอื่น</button>' : ''}<button class="btn" id="m-ok">กลับไปเล่น</button></div></div>`);
  $('#m-ok').onclick = $('#m-x').onclick = shut; if ($('#m-mv')) $('#m-mv').onclick = () => { shut(); G.friends.moveOut(); }; $('#m-new').onclick = () => { modal(`<div class="dlg wood"><h2>เริ่มเผ่าใหม่</h2><p class="c sec">หมู่บ้านปัจจุบันจะหายไปและกู้คืนไม่ได้</p><div class="act"><button class="btn sec" id="m-no">ไม่ใช่ตอนนี้</button><button class="btn go" id="m-yes">ลบแล้วเริ่มใหม่</button></div></div>`); $('#m-no').onclick = shut; $('#m-yes').onclick = () => { shut(); G.reset(); }; };
};
U.key = k => { if (!$('#modal').hidden) { if (k === 'escape' && $('#m-x')) $('#m-x').click(); return true; } return false; };
})();
