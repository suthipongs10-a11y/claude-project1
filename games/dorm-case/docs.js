// ของจริงในแฟ้ม: หลักฐานบางชิ้นแสดงเป็นสลิป ใบแจ้งหนี้ ป้ายประกาศ ใบเสร็จ โน้ตลายมือ หรือข่าว แทนการ์ดข้อความ
// ใช้ HTML/CSS ล้วน ไม่มีรูป ชื่อธนาคาร แอป และสำนักข่าวเป็นชื่อสมมติทั้งหมด ดู SEASONS.md หัวข้อ "ของจริงในแฟ้ม"
// ใส่ใน C[c].doc = {tpl:'slip'|'bill'|'notice'|'receipt'|'note'|'news', ...} เอนจินเรียก DOCS.render(doc)
(function(){
const e=t=>String(t==null?'':t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
// ช่องสุดท้ายที่สั้น (ยอดเงิน) ชิดขวาไม่ตัดบรรทัด ช่องแรกที่สั้น (เวลา วันที่) ไม่ตัดบรรทัด ช่องยาวตัดบรรทัดตามปกติ
// คอลัมน์แรกแคบ (s) ได้เฉพาะเมื่อทุกแถวสั้น ไม่งั้นแถวสั้นแถวเดียวบีบคอลัมน์จนข้อความยาวตกบรรทัดทีละตัว
const rows=a=>{const sh=(a||[]).every(r=>r.length<2||String(r[0]).length<=8);return (a||[]).map(r=>`<tr>${r.map((x,i)=>`<td${i===r.length-1&&r.length>1&&String(x).length<=16?' class="n"':i===0&&r.length>1&&sh?' class="s"':''}>${e(x)}</td>`).join('')}</tr>`).join('')};
const T={
 // สลิปโอนเงินในแอปธนาคาร
 slip:d=>`<div class="doc slip"><div class="dsh"><b>${e(d.bank||'ธนาคารรวมใจ')}</b><span>${e(d.date||'')} ${e(d.time||'')}</span></div>
  <div class="dok"><i></i>${e(d.ok||'โอนเงินสำเร็จ')}</div><div class="damt">${e(d.amt)}<small> บาท</small></div>
  <dl><dt>จาก</dt><dd>${e(d.from&&d.from[0])}<small>${e(d.from&&d.from[1])}</small></dd><dt>ไปยัง</dt><dd>${e(d.to&&d.to[0])}<small>${e(d.to&&d.to[1])}</small></dd>
  ${d.memo?`<dt>บันทึกช่วยจำ</dt><dd>${e(d.memo)}</dd>`:''}<dt>เลขที่รายการ</dt><dd class="m">${e(d.ref||'')}</dd></dl>${d.foot?`<p class="dft">${e(d.foot)}</p>`:''}</div>`,
 // ใบแจ้งหนี้ ใบเสร็จทางการ ค่าน้ำค่าไฟ แบบฟอร์ม
 bill:d=>`<div class="doc bill"><div class="dbh"><b>${e(d.org)}</b><span>${e(d.addr||'')}</span></div><h5>${e(d.title)}</h5>
  ${(d.meta||[]).length?`<dl class="dmeta">${d.meta.map(m=>`<dt>${e(m[0])}</dt><dd>${e(m[1])}</dd>`).join('')}</dl>`:''}
  ${(d.rows||[]).length?`<table>${d.head?`<tr>${d.head.map(h=>`<th>${e(h)}</th>`).join('')}</tr>`:''}${rows(d.rows)}</table>`:''}
  ${d.total?`<p class="dtot"><span>${e(d.totalLabel||'รวมทั้งสิ้น')}</span><b>${e(d.total)}</b></p>`:''}${d.note?`<p class="dnote">${e(d.note)}</p>`:''}${d.stamp?`<span class="dstamp">${e(d.stamp)}</span>`:''}</div>`,
 // กระดาษประกาศบนบอร์ดหอ ติดเทป มีคนเขียนต่อ
 notice:d=>`<div class="doc notice ${d.hand?'hw':''}"><i class="tape l"></i><i class="tape r"></i><h5>${e(d.head||'ประกาศ')}</h5>${(d.body||[]).map(p=>`<p>${e(p)}</p>`).join('')}
  ${d.sign?`<p class="dsig">${e(d.sign)}</p>`:''}${d.date?`<p class="ddate">${e(d.date)}</p>`:''}${d.scrawl?`<p class="dscr">${e(d.scrawl)}</p>`:''}</div>`,
 // ใบเสร็จกระดาษความร้อน: ร้านค้า แอปส่งอาหาร ใบงาน
 receipt:d=>`<div class="doc receipt ${d.hand?'carbon':''}"><b class="drh">${e(d.shop)}</b>${d.sub?`<span class="drs">${e(d.sub)}</span>`:''}
  <p class="drm">${(d.meta||[]).map(m=>`<span>${e(m[0])}</span><span>${e(m[1])}</span>`).join('')}</p>
  ${(d.items||[]).length?`<table>${rows(d.items)}</table>`:''}${d.total?`<p class="dtot"><span>${e(d.totalLabel||'รวม')}</span><b>${e(d.total)}</b></p>`:''}${d.note?`<p class="dnote">${e(d.note)}</p>`:''}<p class="drf">${e(d.foot||'ขอบคุณที่ใช้บริการ')}</p></div>`,
 // โน้ตลายมือ หรือจดหมายพิมพ์บนหัวกระดาษ
 note:d=>`<div class="doc note ${d.typed?'typed':''} ink-${e(d.ink||'blue')}" style="--tilt:${+(d.tilt||-1.2)}deg">${d.letterhead?`<p class="dlh">${e(d.letterhead)}</p>`:''}${(d.lines||[]).map(l=>`<p>${e(l)}</p>`).join('')}${d.sign?`<p class="dsig">${e(d.sign)}</p>`:''}${d.stain?`<i class="dstain"></i>`:''}</div>`,
 // ข่าวท้องถิ่นในเพจข่าว
 news:d=>`<div class="doc news"><div class="dnh"><i>${e((d.src||'ข่าว')[0])}</i><div><b>${e(d.src)}</b><span>${e(d.date||'')}</span></div></div><h5>${e(d.head)}</h5>${(d.body||[]).map(p=>`<p>${e(p)}</p>`).join('')}
  ${d.cap?`<p class="dcap">${e(d.cap)}</p>`:''}<p class="dmeta2">${e(d.meta||'')}</p></div>`};
// แชตย้อนหลังในโทรศัพท์ของคนอื่น อ่านอย่างเดียว (ตอนที่ 6): {w, name, sub, ms:[['w'|'me'|'day', text, time]]} 'w' คือฝั่งเจ้าของรูป 'me' คือเจ้าของโทรศัพท์ 'day' คือป้ายวันที่
T.chat=d=>`<div class="doc dchat"><div class="dch"><img src="img/${e(typeof IK==="function"?IK(d.w):d.w)}.png" alt="" width="34" height="34"><div><b>${e(d.name)}</b><span>${e(d.sub||'')}</span></div></div><div class="dcm">${(d.ms||[]).map(m=>m[0]==='day'?`<div class="msg sys">${e(m[1])}</div>`:m[0]==='me'?`<div class="msg me"><p>${e(m[1])}</p><time>${e(m[2]||'')}</time></div>`:`<div class="msg"><img src="img/${e(typeof IK==="function"?IK(d.w):d.w)}.png" alt="" width="32" height="32"><div><p class="${/^\[/.test(m[1])?'dvn':''}">${e(m[1])}</p></div><time>${e(m[2]||'')}</time></div>`).join('')}</div>${d.foot?`<p class="dft">${e(d.foot)}</p>`:''}</div>`;
// จดหมายพิมพ์ดีดที่ถ่ายเอกสารมา (ตอนที่ 9): {head?, lines:[...], num, sch?, line:1 มีเส้นดำจากเครื่องถ่าย, dot:1 จุดดำมุมล่าง}
T.letter=d=>`<div class="doc letter" style="${d.line?'':'background-image:repeating-linear-gradient(#fbfaf6 0 22px,#e3ecf4 22px 23px)'}">${d.head?`<p class="dlh">${e(d.head)}</p>`:''}${(d.lines||[]).map(l=>`<p>${e(l)}</p>`).join('')}${d.sch?`<p class="lsch">${e(d.sch)}</p>`:''}${d.num?`<p class="lnum">${e(d.num)}</p>`:''}${d.dot?'<i class="dot"></i>':''}</div>`;
// ซองจดหมาย หน้าและหลัง: {to, from?, stamp?:ข้อความในช่องแสตมป์, back?, note?}
T.env=d=>`<div class="doc env"><span class="stampbox">${e(d.stamp||'ไม่มีแสตมป์ ไม่มีตรา')}</span><b>${e(d.to)}</b>${d.from?`<span>${e(d.from)}</span>`:''}${d.back?`<p class="eback">ด้านหลัง: ${e(d.back)}</p>`:''}${d.note?`<p class="dnote">${e(d.note)}</p>`:''}</div>`;
window.DOCS={tpls:Object.keys(T),render(d){const f=d&&T[d.tpl];return f?f(d):''}};
})();
