// หน้าสถิติของเจ้าของเกม (/stats) · build_worker.py ฝังไฟล์นี้ลงใน Worker ไม่ได้ขึ้นเป็นไฟล์ของเกม (นามสกุล .mjs ไม่อยู่ใน TYPES)
// ใช้ของที่ Worker ประกาศไว้: EPM EPN ENDN FBT FBL FBR SUPDEV PRICE LBL lbTitle DAY · ไม่มี JavaScript ในหน้า: แท็บเป็นลิงก์ #ส่วน กับ CSS :target
// แท็บ: ov ภาพรวม · s1 s2 s3 ซีซั่น · fb ข้อความ · lb ทำเนียบ · sup สนับสนุน (กาแฟ กลุ่ม แฟ้มลับ) · ทุกค่าที่ผู้เล่นส่งมาผ่าน esc()
const esc=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nm=(o,k)=>o&&Object.prototype.hasOwnProperty.call(o,k)?o[k]:k;
const TMO=['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'];
const thDay=d=>{const m=/^\d{4}-(\d\d)-(\d\d)/.exec(d);return m?(+m[2])+' '+TMO[m[1]-1]:String(d)};
const thTime=iso=>{const d=new Date(Date.parse(iso)+7*3600e3);if(isNaN(d))return '';const s=d.toISOString();return thDay(s)+' '+s.slice(11,16)};
const N=n=>Number(n||0).toLocaleString('en-US'),PC=(a,b)=>b?Math.min(100,Math.round(a*100/b)):0;
const DVN={ios:'iOS',android:'Android',desktop:'คอมพิวเตอร์'},APN={facebook:'แอป Facebook',line:'แอป LINE',messenger:'แอป Messenger',other:'แอปอื่น'};
const SEAN={1:'คดีหอจันทร์แรม',2:'คดีลานจันทน์',3:'สายที่ไม่มีคนโทร',4:'น้ำลดที่บ้านเก่า',5:'คืนเดียวที่จันทร์แรม',6:'รถนอนเที่ยวสุดท้าย',7:'เทกสุดท้าย',8:'อำเภอที่ไม่มีใครตาย'}; // ตรงกับ SERIES ใน game.js
const tile=(l,n)=>`<div>${l}<b>${N(n)}</b></div>`;
const cover=(e,c)=>{const x=EPM[e];return x&&x.cv?`<i class="cv ${c||''}" style="background-image:url(/bg/cover${x.cv[0]}.png);background-size:200% ${x.cv[2]*100}%;background-position:${x.cv[1]%2*100}% ${Math.floor(x.cv[1]/2)/Math.max(1,x.cv[2]-1)*100}%"></i>`:`<i class="cv ${c||''}"></i>`};
const epShort=e=>{const x=EPM[e];return x?'ซ.'+x.sea+' ตอน '+x.n+' · '+x.t:String(e)};
const hbar=(l,n,max,tag)=>`<div class=hb><span>${l}${tag||''}</span><i><u style="width:${n?Math.max(1.5,n*100/(max||1)):0}%"></u></i><b>${N(n)}</b></div>`;

// ---------- ข้อความจากผู้เล่น ----------
function fbSec(F,key,f){F=F||{n:0,unread:0,devs:0,topics:{},rate:{},shown:0,list:[]};const q=x=>'/stats?k='+encodeURIComponent(key)+(x?'&amp;fb='+encodeURIComponent(x):'')+'#fb';
  const tab=(x,l,n)=>`<a class="fbf${f===x?' on':''}${n?'':' zero'}" href="${q(x)}">${esc(l)} <b>${n||0}</b></a>`;
  const cnt=a=>a[1]+a[2]+a[3]+a[4],avg=a=>cnt(a)?((a[1]+2*a[2]+3*a[3]+4*a[4])/cnt(a)).toFixed(2):'-';
  const rrow=(l,a)=>`<tr><td>${esc(l)}</td>${[1,2,3,4].map(i=>`<td>${a[i]}${cnt(a)?' <small>'+Math.round(a[i]*100/cnt(a))+'%</small>':''}</td>`).join('')}<td>${cnt(a)}</td><td>${avg(a)}</td></tr>`;
  const rbar=(l,a)=>`<div class=rb><span>${esc(l)}</span><em>${avg(a)}<small> จาก 4 · ${cnt(a)} คน</small></em><div class=rs>${[1,2,3,4].map(i=>a[i]?`<i class=r${i} style="flex:${a[i]}" title="${FBR[i]} ${a[i]}"></i>`:'').join('')}</div></div>`;
  const ord=e=>EPM[e]?EPM[e].sea*100+EPM[e].n:999,reps=Object.keys(F.rate).filter(e=>e!=='all').sort((a,b)=>ord(a)-ord(b)),all=F.rate.all||[0,0,0,0,0];
  const form=(path,m,lbl,extra)=>`<form method=post action="${path}"${extra||''}><input type=hidden name=k value="${esc(key)}"><input type=hidden name=id value="${esc(m.id)}"><input type=hidden name=f value="${esc(f)}">${path.endsWith('read')?`<input type=hidden name=v value="${m.rd?0:1}">`:''}<button>${lbl}</button></form>`;
  const where=m=>{const en=nm(ENDN,m.ep);return [m.ep?esc(epShort(m.ep)):'ไม่ทราบตอน',!m.go?'ยังไม่เริ่ม':m.hr?'ชั่วโมงที่ '+m.hr:m.dy?'วันที่ '+m.dy:'',m.dn?'จบแล้ว: '+esc(nm(en,m.e)):'',
    (m.en||[]).length?'ตอนจบที่เคยได้ '+m.en.length+' แบบ ('+m.en.map(x=>esc(nm(en,x))).join(', ')+')':m.dn?'':'ยังไม่เคยจบตอนนี้'].filter(Boolean).join(' · ')};
  const card=m=>`<div class="fbm${m.rd?'':' new'}"><div class=fbh><b>${esc(nm(FBL,m.t))}</b>${m.r?`<span class="fbr r${m.r}">${FBR[m.r]}</span>`:''}${m.rd?'':'<span class=fbn>ยังไม่อ่าน</span>'}<time>${thTime(m.ts)}</time></div>
    ${m.x?`<p class=fbx>${esc(m.x)}</p>`:`<p class=fbc>ผู้เล่นกดให้คะแนนอย่างเดียว ไม่ได้พิมพ์ข้อความ</p>`}${m.c?`<p class=fbc>ติดต่อกลับ: <b>${esc(m.c)}</b></p>`:''}
    <p class=fbw>${where(m)}</p><div class=fbft><span>${esc(m.dv?nm(DVN,m.dv):'-')}${m.ap?' · '+esc(nm(APN,m.ap)):''}${m.sw?' · จอ '+m.sw+'px':''} · เครื่อง ${esc(String(m.u||'').slice(0,8))}</span>${form('/stats/fb-read',m,m.rd?'ทำเป็นยังไม่อ่าน':'อ่านแล้ว')}${form('/stats/fb-del',m,'ลบ',` onsubmit="return confirm('ลบข้อความนี้?')"`)}</div></div>`;
  const TX=m=>!!(m.x||m.c),tx=F.list.filter(TX),ro=F.list.filter(m=>!TX(m));
  const mini=m=>`<div class=fbmini><div><span class="fbr r${m.r}">${FBR[m.r]||'-'}</span> <time>${thTime(m.ts)}</time></div><p class=fbw>${where(m)} · ${esc(m.dv?nm(DVN,m.dv):'-')}${m.ap?' · '+esc(nm(APN,m.ap)):''}</p>${form('/stats/fb-del',m,'ลบ',` onsubmit="return confirm('ลบรายการนี้?')"`)}</div>`;
  return `<section class=pane id=fb><h2>ข้อความจากผู้เล่น</h2>
<div class=k>${tile('ข้อความยังไม่อ่าน',F.unread)}${tile('พิมพ์มาทั้งหมด',F.typed)}${tile('กดคะแนนอย่างเดียว',F.n-(F.typed||0))}${tile('จากกี่เครื่อง',F.devs)}</div>
<div class=box><h3>${f?esc(f==='unread'?'ยังไม่อ่าน':FBL[f]||f)+' · ':''}ข้อความที่ผู้เล่นพิมพ์มา ${tx.length}</h3>
<div class=fbfs>${tab('','ทั้งหมด',F.n)}${tab('unread','ยังไม่อ่าน',F.unread)}${FBT.map(t=>tab(t,FBL[t],F.topics[t])).join('')}</div>
${tx.map(card).join('')||'<p>ยังไม่มีข้อความที่พิมพ์มา</p>'}
${ro.length?`<details class=fbro><summary>กดคะแนนอย่างเดียว ไม่ได้พิมพ์ ${ro.length} รายการ</summary>${ro.map(mini).join('')}</details>`:''}${F.shown>200?`<p><small>แสดง 200 จาก ${F.shown} รายการ</small></p>`:''}</div>
<div class=box><h3>ชอบแค่ไหน</h3><div class=lg>${[1,2,3,4].map(i=>`<span><i class=r${i}></i>${FBR[i]}</span>`).join('')}</div>${cnt(all)?rbar('ทุกตอน',all)+reps.map(e=>rbar(epShort(e),F.rate[e])).join(''):'<p>ยังไม่มีใครให้คะแนน</p>'}
<details class=fbro><summary>ดูเป็นตาราง</summary><div class=w><table><tr><th>ตอน</th>${FBR.slice(1).map(x=>`<th>${x}</th>`).join('')}<th>คน</th><th>เฉลี่ย</th></tr>${rrow('ทุกตอน',all)}${reps.map(e=>rrow(epShort(e),F.rate[e])).join('')}</table></div></details>
<p class=nt>เครื่องละหนึ่งเสียงต่อตอน ใช้ครั้งล่าสุด</p></div></section>`}

// ---------- ทำเนียบนักสืบ (ลบแล้วกู้ไม่ได้ ผู้เล่นลงชื่อใหม่ได้ ถ้าไม่อยากให้กลับมาใช้ซ่อน) ----------
function lbSec(L,key,tot){L=L||{n:0,hidden:0,list:[]};const n=k=>tot['lb|'+k]||0;
  const form=(path,x,lbl,extra)=>`<form method=post action="${path}"${extra||''}><input type=hidden name=k value="${esc(key)}"><input type=hidden name=id value="${esc(x.u)}">${path.endsWith('hide')?`<input type=hidden name=v value="${x.h?0:1}">`:''}<button>${lbl}</button></form>`;
  const tm=ms=>{const d=new Date(+ms||0);return isNaN(d)?'':thTime(d.toISOString())};
  const row=x=>`<details class="lbo${x.h?' hid':''}"><summary><b class=rk>${x.h?'ซ่อน':x.r}</b><span class=lbn>${esc(x.n)}<small>${esc(lbTitle(x.s))} · ตอนจบ ${x.k} แบบ${x.b?' · ดีที่สุด '+x.b+' ตอน':''}</small>${x.f?'<span class=fbn>คนแรกที่ได้ตอนจบดีที่สุด</span>':''}</span><b class=pt>${N(x.s)}<small>แต้ม</small></b></summary>
    <div class=fbft><span>ลงชื่อเมื่อ ${tm(x.c)} · #${esc(x.g||'')} · เครื่อง ${esc(String(x.u||'').slice(0,8))}</span>${form('/stats/lb-hide',x,x.h?'แสดง':'ซ่อน')}${form('/stats/lb-del',x,'ลบ',` onsubmit="return confirm('ลบชื่อนี้ออกจากทำเนียบ? ผู้เล่นลงชื่อใหม่ได้ ถ้าไม่อยากให้กลับมาให้ใช้ซ่อน')"`)}</div></details>`;
  return `<section class=pane id=lb><h2>ทำเนียบนักสืบ</h2><div class=k>${tile('ลงชื่อแล้ว (เครื่อง)',L.n)}${tile('ซ่อนอยู่',L.hidden)}${tile('เปิดดูทำเนียบ',n('view'))}${tile('เปลี่ยนชื่อ',n('rename'))}</div>
<div class=box><h3>อันดับ</h3><p class=nt>แตะที่ชื่อเพื่อซ่อนหรือลบ</p>${L.list.map(row).join('')||'<p>ยังไม่มีใครลงชื่อ</p>'}</div>
<details class=fbro><summary>คำอธิบาย</summary><p>แสดง ${LBL.top} อันดับแรก คนแรกที่ได้ตอนจบดีที่สุดของแต่ละตอน และทุกชื่อที่ซ่อนอยู่ · ซ่อน = ไม่ขึ้นในทำเนียบทุกหน้า ผู้เล่นยังเห็นแต้มตัวเองพร้อมบอกว่าถูกซ่อน · ลบ = ลบรายการทิ้ง · กดลงชื่อ ${n('sign')} ครั้ง · ตอนจบเกินเพดานที่ถูกตัด ${n('capped')} ครั้ง</p></details></section>`}

// ---------- ผู้สนับสนุน กาแฟ กลุ่ม แฟ้มลับ ----------
const SFEND={best:'เวรที่ไม่มีใครเซ็นแทนใคร',quiet:'ย้ายตึกเงียบ ๆ',hand:'คนที่ถือปากกา',goat:'ชื่อที่ผิดคน',cover:'สมุดที่ยอดตรง',late:'หกโมงเช้า'},
 SFEND2={dawn:'คนดูคนที่หนึ่ง',gone:'ที่นั่งว่างบนรถทัวร์',views:'สี่พันคนดู',mob:'ทัวร์ลงผิดบ้าน',home:'คนใจดีกลับบ้านแล้ว',kind:'คนใจดีมาถึงก่อน',tail:'ไฟท้าย'};
function supSec(P,key,all,tot,gj){P=P||{n:{new:0,ok:0,no:0},wait:[],done:[],more:0};
  const form=(x,v,l,ask)=>`<form method=post action="/stats/sup-set"${ask?` onsubmit="return confirm('${ask}')"`:''}><input type=hidden name=k value="${esc(key)}"><input type=hidden name=id value="${esc(x.c)}"><input type=hidden name=v value="${v}"><button class="sup-${v}">${l}</button></form>`;
  const card=x=>`<div class="fbm${x.st==='new'?' new':''}"><div class=fbh><b>${x.st==='new'?'รอตรวจ':x.st==='ok'?'ยืนยันแล้ว':'ไม่พบยอด'}</b><span class=supc>${esc(x.c)}</span><time>ได้รับ ${thTime(x.at)}</time></div>
    <p class=supl>ผู้เล่นแจ้งว่าโอนเวลา <b>${esc(x.tm)}</b> · เลขท้าย <b>${esc(x.ref)}</b></p>${x.note?`<p class=fbx>${esc(x.note)}</p>`:''}
    <p class=fbc>ใช้อยู่ ${(x.devs||[]).length}/${SUPDEV} เครื่อง · เครื่อง ${esc(String(x.u||'').slice(0,8))}${x.at!==x.ts?' · ส่งครั้งแรก '+thTime(x.ts):''}${x.nn?' · เคยกดไม่พบยอด '+x.nn+' ครั้ง':''}${x.dt?' · ตัดสินเมื่อ '+thTime(x.dt):''}</p>
    <div class=fbft>${x.st==='new'?form(x,'ok','ยืนยัน')+form(x,'no','ไม่พบยอด','ไม่พบยอดนี้? แฟ้มของผู้เล่นคนนี้จะถูกล็อก กดย้อนกลับได้'):form(x,'new','ย้อนกลับ (เป็นรอตรวจ)')}</div></div>`;
  const sf=d=>all['sf|'+d]||0,pc=(v,b)=>sf(b)?' <small>'+Math.round(v*100/sf(b))+'%</small>':'';
  const fEnds=(f,N)=>Object.keys(all).filter(k=>k.startsWith('sf|end.'+f+'.')).map(k=>k.slice(10)).sort().map(e=>['end.'+f+'.'+e,'จบ: '+nm(N,e),'open.'+f]);
  const rows=[['see.end','เห็นการ์ดบนหน้าตอนจบ',0],['see.menu','เห็นปุ่มในเมนู',0],['buy.open','เปิดคิวอาร์สนับสนุน',0],['buy.sent','กดโอนแล้ว',0],['buy.code','เปิดด้วยรหัส',0],
    ['open.f1','เปิดแฟ้มลับที่ 1',1],['gate.f1','แฟ้ม 1 ถึงจุดล็อก',1]].concat(fEnds('f1',SFEND),[['open.f2','เปิดแฟ้มลับที่ 2',1],['gate.f2','แฟ้ม 2 ถึงจุดล็อก',1]],fEnds('f2',SFEND2)).map(r=>r[2]===1?[r[0],r[1],'open.'+r[0].slice(-2)]:r);
  const pre=p=>Object.keys(tot).filter(k=>k.startsWith(p)).reduce((a,k)=>a+tot[k],0);
  const don=(a,w)=>w?tot['don|'+a+'.'+w]||0:(tot['don|'+a]||0); // ก่อนแยกที่ เก็บเป็น open / save เฉยๆ
  // กลุ่มคนเล่น: grp|<ที่>.<ชนิด> (ชนิด facebook line other) และ grp|<ที่>.copy คัดลอกลิงก์โอเพนแชต · กดเข้ากลุ่ม = ทุกชนิดยกเว้น copy
  const GW=[['end','หน้าตอนจบ'],['rate','หลังกดชอบ'],['close','ปิดเรื่องตอน 10'],['menu','เมนู']],GK=['facebook','line','other','copy'];
  const gOther=Object.keys(tot).filter(k=>k.startsWith('grp|')&&!GW.some(w=>k.startsWith('grp|'+w[0]+'.'))).reduce((a,k)=>a+tot[k],0);
  const grow=(w,l)=>`<tr><td>${l}</td>${GK.map(k=>`<td>${tot['grp|'+w+'.'+k]||0}</td>`).join('')}<td>${GK.slice(0,3).reduce((a,k)=>a+(tot['grp|'+w+'.'+k]||0),0)}</td></tr>`;
  return `<section class=pane id=sup><h2>ผู้สนับสนุน</h2><div class=k>${tile('รอตรวจ',P.n.new)}${tile('ยืนยันแล้ว',P.n.ok)}${tile('ไม่พบยอด',P.n.no)}${tile('ยอดที่ยืนยัน (บาท)',P.n.ok*PRICE)}</div>
<div class=box><h3>รอตรวจยอดโอน</h3>${P.wait.map(card).join('')||'<p>ไม่มีรายการรอตรวจ</p>'}
${P.done.length?`<details class=fbro${P.done.length<=10?' open':''}><summary>ตัดสินแล้ว ${P.done.length} รายการ</summary>${P.done.map(card).join('')}</details>`:''}${P.more?`<p><small>ยังมีอีก ${P.more} รายการที่ไม่ได้แสดง</small></p>`:''}
<p class=nt>เปิดแอปธนาคาร หารายการ ${PRICE} บาทที่เวลาและเลขท้ายตรงกัน แล้วกดยืนยันหรือไม่พบยอด ผู้เล่นได้อ่านไปแล้วตั้งแต่กดโอนแล้ว</p></div>
<h2>เลี้ยงกาแฟ</h2><div class=k>${tile('เปิดคิวอาร์กาแฟ',pre('don|open'))}${tile('บันทึกคิวอาร์',pre('don|save'))}</div>
<div class=box><div class=w><table><tr><th>ที่กด</th><th>เปิดคิวอาร์</th><th>บันทึกรูป</th></tr><tr><td>เมนูเลือกตอน</td><td>${don('open','menu')}</td><td>${don('save','menu')}</td></tr><tr><td>หน้าตอนจบ</td><td>${don('open','end')}</td><td>${don('save','end')}</td></tr>${don('open')||don('save')?`<tr><td>ก่อนแยกที่</td><td>${don('open')}</td><td>${don('save')}</td></tr>`:''}</table></div>
<p class=nt>นับครั้งเดียวต่อการเปิดหน้า · เกมไม่รู้ว่าโอนจริงหรือไม่</p></div>
<h2 id=grp>กลุ่มคนเล่น</h2><div class=k>${tile('กดเข้ากลุ่ม',gj(tot))}</div><div class=box><div class=w><table><tr><th>ที่กด</th><th>เฟซบุ๊ก</th><th>ไลน์</th><th>อื่น</th><th>คัดลอก</th><th>รวม</th></tr>${GW.map(w=>grow(w[0],w[1])).join('')}${gOther?`<tr><td>ที่อื่น</td><td colspan=4></td><td>${gOther}</td></tr>`:''}</table></div>
<p class=nt>นับครั้งเดียวต่อการเปิดหน้า · รวม ไม่นับคัดลอกลิงก์ · เกมไม่รู้ว่าเข้ากลุ่มจริงหรือไม่</p></div>
<h2>แฟ้มลับ</h2><div class=box><div class=w><table class=supf><tr><th>ขั้น</th><th>เครื่อง</th></tr>${rows.map(r=>`<tr><td>${esc(r[1])}</td><td>${sf(r[0])}${r[2]?pc(sf(r[0]),r[2]):''}</td></tr>`).join('')}</table></div>
<p class=nt>นับเป็นเครื่อง · เปอร์เซ็นต์เทียบกับเครื่องที่เปิดแฟ้มนั้น</p></div></section>`}

// ---------- ซีซั่น: ทุกตอนขึ้นเสมอ แม้ยังไม่มีคนเล่น ----------
function seaSec(sea,D){const {all,tot,sum,dev,since,rate}=D,eps=Object.keys(EPM).filter(e=>EPM[e].sea===sea).sort((a,b)=>EPM[a].n-EPM[b].n);
  const st=e=>all['played|'+e]||0,fin=e=>all['fin|'+e]||0,runs=e=>sum(tot,'end|'+e+'.'),mx=Math.max(1,...eps.map(st)),d=dev[sea]||{p:0,f:0};
  const best=eps.reduce((a,e)=>a+(tot['end|'+e+'.'+EPM[e].best]||0),0);
  const card=e=>{const x=EPM[e],s=st(e),f=fin(e),r=runs(e),head=`${cover(e)}<span class=et><small>ตอนที่ ${x.n}</small><b>${esc(x.t)}</b>`;
    if(!s&&!r)return `<div class="ep none">${head}<small>ยังไม่มีคนเล่น</small></span></div>`;
    const cps=Object.keys(all).filter(k=>k.startsWith('reach|'+e+'.')).map(k=>k.slice(7+e.length)).sort((a,b)=>parseInt(a.replace('h',''))-parseInt(b.replace('h',''))||(a<b?-1:1));
    const top=Math.max(s,f,1),col=(l,n,c)=>`<span class="cl ${c||''}"><b>${N(n)}</b><i style="height:${Math.round(Math.min(1,n/top)*64)}px"></i><small>${l}</small><small>${PC(n,s)}%</small></span>`;
    const en=Object.keys(tot).filter(k=>k.startsWith('end|'+e+'.')).map(k=>[k.slice(5+e.length),tot[k]]).sort((a,b)=>b[1]-a[1]),em=en.length?en[0][1]:1;
    const miss=Object.keys(ENDN[e]||{}).filter(k=>!en.some(z=>z[0]===k)),nx=tot['next|'+e]||0,lk=tot['lnk|'+e]||0,rw=sum(tot,'rw|'+e+'.'),rt=rate[e],rn=rt?rt[1]+rt[2]+rt[3]+rt[4]:0;
    return `<details class=ep><summary>${head}<span class=tk><i style="width:${s*100/mx}%"></i><i class=fi style="width:${Math.min(s,f)*100/mx}%"></i></span><span class=en>เริ่ม <strong>${N(s)}</strong> · จบ <strong>${N(f)}</strong> (${PC(f,s)}%)</span></span></summary>
      <div class=eb><h4>เล่นไปถึงไหน (เครื่อง)</h4><div class=cols>${col('เริ่ม',s,'c0')}${cps.map(c=>col({'1a':'พ้นฉากเปิด','1b':'ทำอย่างแรก','1c':'คืนแรก'}[c]||(c[0]==='h'?'ชม.'+esc(c.slice(1)):'วัน '+esc(c)),all['reach|'+e+'.'+c])).join('')}${col('จบ',f,'c9')}</div>
      <h4>ตอนจบที่ได้ (เล่นจบ ${N(r)} รอบ)</h4>${en.map(([k,v])=>hbar(esc(nm(ENDN[e],k)),v,em,k===x.best?'<em>ดีที่สุด</em>':(x.good||[]).includes(k)?'<em>จบดี</em>':'')).join('')||'<p>ยังไม่มีใครเล่นจบ</p>'}
      ${miss.length?`<p class=nt>ยังไม่มีใครได้ ${miss.length} แบบ: ${miss.map(k=>esc(ENDN[e][k])+(k===x.best?' (ดีที่สุด)':'')).join(' · ')}</p>`:''}
      <p class=nt>${[nx?`มาจากปุ่มตอนต่อไป ${N(nx)} ครั้ง`:'',lk?`มาจากลิงก์ของตอน ${N(lk)} ครั้ง`:'',rw?`กดย้อนกลับไปกลางคดี ${N(rw)} ครั้ง`:''].filter(Boolean).join(' · ')}${(nx||lk||rw)&&rn?' · ':''}${rn?`คะแนนเฉลี่ย ${((rt[1]+2*rt[2]+3*rt[3]+4*rt[4])/rn).toFixed(2)} จาก 4 (${rn} คน)`:''}</p></div></details>`};
  return `<section class=pane id=s${sea}><h2>ซีซั่น ${sea} · ${SEAN[sea]||''}</h2>
<div class=k>${tile('คนเล่นซีซั่นนี้',d.p)}${tile('จบอย่างน้อย 1 ตอน',d.f)}${tile('เล่นจบ (รอบ)',eps.reduce((a,e)=>a+runs(e),0))}${tile('ได้ตอนจบดีที่สุด (รอบ)',best)}</div>
<div class=box><h3>${eps.length} ตอน</h3><div class=lg><span><i class=a1></i>เริ่มเล่น</span><span><i class=a2></i>เล่นจบ</span></div><p class=nt>แตะที่ตอนเพื่อดูว่าเลิกเล่นตรงไหน และได้ตอนจบอะไร</p>${eps.map(card).join('')}</div>
<p class=nt>นับเป็นเครื่อง คนเดิมเล่นซ้ำนับครั้งเดียว${since&&sea===1?` · วันที่ไปถึงและจบ เริ่มนับ ${thDay(since)} คนที่เล่นก่อนหน้านั้นมีแต่ช่องเริ่ม`:''}</p></section>`}

// ---------- ภาพรวม ----------
const SRC=[['Facebook',/facebook|^fb\b/],['LINE',/line/],['Instagram',/instagram/],['TikTok',/tiktok/],['Google',/google/],['เปิดลิงก์ตรง',/^direct$/]];
const srcOf=x=>{const s=SRC.find(r=>r[1].test(x));return s?s[0]:'ที่อื่น'};
const srcSum=r=>{const o={};for(const k in r)if(k.startsWith('visit|')){const s=srcOf(k.slice(6));o[s]=(o[s]||0)+r[k]}return Object.entries(o).sort((a,b)=>b[1]-a[1])};
function ovSec(D,data){const {days,all,tot,sum,dev,gj}=D,ds=Object.keys(days).sort().reverse(),today=DAY(),yd=new Date(Date.parse(today)-864e5).toISOString().slice(0,10),T=days[today]||{},Y=days[yd]||{};
  const ch=[];for(let i=13;i>=0;i--){const d=new Date(Date.parse(today)-i*864e5).toISOString().slice(0,10);if(days[d]||ch.length)ch.push([d,(days[d]||{})['uniq|']||0,(days[d]||{})['new|']||0])}
  const mx=Math.max(1,...ch.map(x=>x[1])),h=n=>Math.round(n*120/mx),wait=((data.sup||{}).n||{}).new||0,un=(data.fb||{}).unread||0,S=srcSum(tot);
  const row=(d,r)=>`<tr><td>${thDay(d)}</td><td>${r['uniq|']||0}</td><td>${r['new|']||0}</td><td>${sum(r,'visit|')}</td><td>${sum(r,'first|')}</td><td>${sum(r,'start|')}</td><td>${sum(r,'end|')}</td><td>${sum(r,'don|open')}</td><td>${sum(r,'fb|')}</td><td>${gj(r)}</td></tr><tr class=src><td colspan=10>มาจาก ${srcSum(r).map(x=>x[0]+' '+x[1]).join(' · ')||'-'}</td></tr>`;
  const seaCard=n=>{const eps=Object.keys(EPM).filter(e=>EPM[e].sea===n),d=dev[n]||{p:0,f:0};return `<a class="sc c${n}" href="#s${n}">${cover(eps[0],'big')}<span><small>ซีซั่น ${n} · ${eps.length} ตอน</small><b>${SEAN[n]||''}</b><span class=sn><strong>${N(d.p)}</strong> คนเล่น</span><span class=sn><strong>${N(d.f)}</strong> จบอย่างน้อย 1 ตอน</span></span></a>`};
  return `<section class=pane id=ov>${wait||un?`<div class=al>${wait?`<a href="#sup">รอตรวจยอดโอน <b>${wait}</b></a>`:''}${un?`<a href="#fb">ข้อความยังไม่อ่าน <b>${un}</b></a>`:''}</div>`:''}
<div class=box><h3>วันนี้ ${thDay(today)}</h3><div class=td><span class=hero><b>${N(T['uniq|'])}</b>คนเล่น</span><span><b>${N(T['new|'])}</b>คนใหม่</span><span><b>${N(sum(T,'start|'))}</b>เริ่มตอน</span><span><b>${N(sum(T,'end|'))}</b>เล่นจบ</span></div><p class=nt>เมื่อวานทั้งวัน ${N(Y['uniq|'])} คน คนใหม่ ${N(Y['new|'])} เล่นจบ ${N(sum(Y,'end|'))}</p></div>
<div class=k>${tile('ผู้เล่นทั้งหมด',all['players|'])}${tile('เปิดเกม (ครั้ง)',sum(tot,'visit|'))}${tile('เล่นจนจบ (รอบ)',sum(tot,'end|'))}${tile('บัญชีผู้เล่น',(all['acc|reg']||0)-(all['acc|del']||0))}</div>
<h2>แต่ละซีซั่น</h2><div class=scs>${[...new Set(Object.values(EPM).map(x=>x.sea))].sort().map(seaCard).join('')}</div>
<h2>คนเล่นรายวัน</h2><div class=box><div class=lg><span><i class=nw></i>คนใหม่</span><span><i class=od></i>คนที่กลับมา</span></div>
<div class=dc>${ch.map(([d,u,n])=>`<span class=cl title="${thDay(d)}: ${u} คน ใหม่ ${n}"><b>${N(u)}</b>${u-n>0?`<i class=od style="height:${h(u-n)}px"></i>`:''}${n?`<i class=nw style="height:${h(n)}px"></i>`:''}<small>${thDay(d).split(' ')[0]}<br>${thDay(d).split(' ')[1]||''}</small></span>`).join('')||'<p>ยังไม่มีข้อมูล</p>'}</div></div>
<h2>มาจากไหน</h2><div class=box>${S.map(x=>hbar(x[0],x[1],S[0][1])).join('')||'<p>ยังไม่มีข้อมูล</p>'}<p class=nt>นับเป็นครั้งที่เปิดเกม · เปิดลิงก์ตรง รวมแอปที่ไม่บอกที่มา</p></div>
<h2>รายวัน (เวลาไทย)</h2><details class=fbro><summary>ดูตารางทุกวัน ทุกช่อง</summary><div class=w><table><tr><th>วัน</th><th>คน</th><th>ใหม่</th><th>เปิด</th><th>กดเริ่ม</th><th>เริ่มตอน</th><th>จบ</th><th>กาแฟ</th><th>ข้อความ</th><th>กลุ่ม</th></tr>${ds.map(d=>row(d,days[d])).join('')||'<tr><td colspan=10>ยังไม่มีข้อมูล</td></tr>'}</table></div>
<p class=nt>คน = เครื่องที่ไม่ซ้ำกันในวันนั้น ล้างข้อมูลหรือเปลี่ยนเบราว์เซอร์นับใหม่ · กดเริ่ม = ปุ่มหลักของหน้าแรก · เริ่มตอน = รอบที่เริ่มเล่นตอนใดตอนหนึ่ง · กาแฟ = เปิดคิวอาร์ · กลุ่ม = กดเข้ากลุ่มคนเล่น</p></details></section>`}

const CSS=`*{box-sizing:border-box}:root{--bg:#10151b;--pn:#1b222b;--in:#131920;--ln:#2e3945;--tx:#eef1f4;--dm:#a9b5c1;--ac:#f7a745;--a1:#8a6530;--a2:#cf8f35}
html{scroll-padding-top:4000px;-webkit-text-size-adjust:100%}body{margin:0;background:var(--bg);color:var(--tx);font:15px/1.6 'IBM Plex Sans Thai Looped',system-ui,sans-serif}
header,main{max-width:760px;margin:0 auto;padding:0 14px}header{display:flex;align-items:center;gap:10px;padding-top:14px;padding-bottom:10px}h1{font:500 21px/1.3 Mitr,system-ui,sans-serif;margin:0}header p{margin:0;font-size:13px}header a{margin-left:auto;color:var(--tx);text-decoration:none;border:1px solid var(--ln);border-radius:10px;padding:9px 14px;font-size:14px;white-space:nowrap}
nav{position:sticky;top:0;z-index:5;background:var(--bg);border-bottom:1px solid var(--ln)}nav div{max-width:760px;margin:0 auto;padding:6px 14px 8px;display:grid;grid-template-columns:repeat(3,1fr);gap:6px}nav a{display:flex;align-items:center;justify-content:center;gap:6px;min-height:44px;border-radius:10px;background:var(--pn);color:var(--dm);text-decoration:none;font-weight:600;font-size:14.5px}nav a i{font-style:normal;background:#d9553f;color:#fff;border-radius:9px;min-width:19px;padding:0 5px;font-size:12px;line-height:19px;text-align:center}
@media(min-width:620px){nav div{grid-template-columns:repeat(6,1fr)}}
.pane{display:none;padding-bottom:40px}#ov{display:block}.pane:target{display:block}.pane:target~#ov{display:none}#s2{--ac:#c4a3ff;--a1:#6d5a9c;--a2:#a485e6}#s3{--ac:#5be3be;--a1:#23705f;--a2:#39b896}#s4{--ac:#fdaf74;--a1:#7a4a26;--a2:#d08648}
h2{font:500 18px/1.4 Mitr,system-ui,sans-serif;margin:22px 0 10px}h3{font-size:16px;margin:0 0 6px}h4{font-size:14px;margin:14px 0 8px;color:var(--dm);font-weight:600}p{color:var(--dm);font-size:14px;margin:6px 0}.nt{font-size:13px}a:focus-visible,summary:focus-visible,button:focus-visible{outline:2px solid var(--ac);outline-offset:2px}
.box{background:var(--pn);border-radius:14px;padding:14px;margin:0 0 12px}.k{display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin-bottom:12px}.k div{background:var(--pn);border-radius:12px;padding:10px 12px;font-size:13px;color:var(--dm);line-height:1.4}.k b{display:block;font-size:25px;line-height:1.25;color:var(--tx);font-weight:600}@media(min-width:620px){.k{grid-template-columns:repeat(4,1fr)}}
.al{display:grid;gap:8px;margin:14px 0 12px}.al a{display:flex;justify-content:space-between;align-items:center;min-height:48px;padding:0 14px;border-radius:12px;background:#4a2119;color:#ffe3dc;text-decoration:none;font-weight:600}.al b{font-size:20px}#ov>.box:first-child{margin-top:14px}
.td{display:grid;grid-template-columns:1.5fr 1fr 1fr 1fr;align-items:end;gap:6px}.td span{font-size:13px;color:var(--dm);line-height:1.3}.td b{display:block;font-size:24px;color:var(--tx);line-height:1.25}.td .hero b{font-size:46px;color:var(--ac);line-height:1.1}
.scs{display:grid;grid-template-columns:1fr 1fr;gap:10px}.sc{background:var(--pn);border-radius:14px;overflow:hidden;text-decoration:none;color:var(--tx);border-top:4px solid #cf8f35}.sc.c2{border-color:#a485e6}.sc.c3{border-color:#39b896}.sc.c4{border-color:#d08648}.sc>span{display:block;padding:10px 12px 12px}.sc small,.sn{display:block;color:var(--dm);font-size:13px;line-height:1.5}.sc>span>b{font:500 17px/1.4 Mitr,system-ui,sans-serif}.sn strong{font-size:19px;color:var(--tx)}
.cv{display:block;flex:none;width:92px;aspect-ratio:5/3;border-radius:8px;background-color:var(--in);image-rendering:pixelated}.cv.big{width:100%;border-radius:0}
.lg{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:13px;color:var(--dm);margin:2px 0 8px}.lg span{display:flex;align-items:center;gap:6px}.lg i{width:12px;height:12px;border-radius:3px}.a1{background:var(--a1)}.a2{background:var(--a2)}.nw{background:#d08a2e}.od{background:#2f8fd0}
.dc,.cols{display:flex;align-items:flex-end;gap:4px}.cl{flex:1 1 0;min-width:0;max-width:64px;display:flex;flex-direction:column;align-items:center;gap:2px}.cl b{font-size:13.5px;line-height:1.4}.cl i{display:block;width:100%;max-width:24px;min-height:2px}.cl b+i{border-radius:4px 4px 0 0}.cl small{font-size:12px;line-height:1.35;color:var(--dm);text-align:center;white-space:nowrap}.cols .cl i{background:var(--a1)}.cols .c9 i{background:var(--a2)}
.hb{display:grid;grid-template-columns:1fr auto;gap:0 10px;margin:8px 0;font-size:14px;line-height:1.45}.hb i{grid-column:1;height:8px;align-self:center}.hb u{display:block;height:8px;background:var(--a2);border-radius:0 4px 4px 0}.hb b{grid-column:2;grid-row:1/3;align-self:end;line-height:1.1;min-width:34px;text-align:right}.hb em{font-style:normal;font-size:12px;color:var(--ac);margin-left:8px;white-space:nowrap}
.ep{border-top:1px solid var(--ln);padding:12px 0}.ep summary,.ep.none{display:flex;gap:12px;align-items:center}.ep summary{cursor:pointer;list-style:none}.ep summary::-webkit-details-marker{display:none}.et{flex:1;min-width:0;line-height:1.4}.et>b{display:block;font:500 16px/1.4 Mitr,system-ui,sans-serif}.et small{display:block;color:var(--dm);font-size:13px}.en{font-size:14px;color:var(--dm)}.en strong{color:var(--tx)}.tk{display:block;position:relative;height:10px;margin:5px 0}.tk i{position:absolute;left:0;top:0;height:10px;min-width:3px;background:var(--a1);border-radius:0 4px 4px 0}.tk .fi{background:var(--a2)}.tk .fi[style="width:0%"]{display:none}.none .cv{filter:grayscale(1) brightness(.6)}.none b{color:var(--dm)}
.ep summary::after,.lbo summary::after{content:"";flex:none;width:8px;height:8px;border:solid var(--dm);border-width:0 2px 2px 0;transform:rotate(45deg);margin:0 4px 4px 0}.ep[open] summary::after,.lbo[open] summary::after{transform:rotate(-135deg);margin-bottom:-4px}.eb{background:var(--in);border-radius:10px;padding:2px 12px 8px;margin-top:12px}
.w{overflow-x:auto}table{border-collapse:collapse;width:100%;font-size:14px}td,th{padding:7px 6px;text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}th{color:var(--dm);font-weight:600;font-size:13px;border-bottom:1px solid var(--ln)}td:first-child,th:first-child{text-align:left;padding-left:0}td small{color:var(--dm)}tr.src td{text-align:left;white-space:normal;color:var(--dm);font-size:13px;border-bottom:1px solid var(--ln);padding:0 0 8px}
.fbfs{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 12px}.fbf{display:flex;align-items:center;gap:6px;background:var(--in);border-radius:18px;padding:0 13px;min-height:38px;font-size:14px;color:var(--dm);text-decoration:none}.fbf b{color:var(--tx)}.fbf.zero{opacity:.6}.fbf.on{background:var(--ac);color:#1f1307;opacity:1}.fbf.on b{color:#1f1307}
.fbm{background:var(--in);border-radius:12px;padding:12px;margin-bottom:10px}.fbm.new{box-shadow:inset 0 0 0 2px var(--ac)}.fbh{display:flex;flex-wrap:wrap;gap:4px 8px;align-items:baseline}.fbh time{margin-left:auto}time{color:var(--dm);font-size:13px}.fbx{color:var(--tx)!important;font-size:16px!important;white-space:pre-wrap;overflow-wrap:anywhere;margin:8px 0}.fbw{font-size:13.5px}.fbc b{color:var(--tx);overflow-wrap:anywhere}
.fbr{font-size:13px;border-radius:6px;padding:1px 8px;color:#fff}.r1{background:#b8402c}.r2{background:#5d6975}.r3{background:#1f6aa8}.r4{background:#4d9fe0}.fbr.r4{color:#071a29}.fbn{font-size:13px;color:var(--ac)}
.rb{display:grid;grid-template-columns:1fr auto;gap:2px 10px;margin:12px 0;font-size:14px;line-height:1.45}.rb em{font-style:normal;font-weight:600}.rb small{color:var(--dm);font-weight:400}.rs{grid-column:1/3;display:flex;gap:2px;height:12px}.rs i:last-child{border-radius:0 4px 4px 0}
.fbro{background:var(--in);border-radius:12px;padding:0 12px;margin:10px 0}section>.fbro{background:var(--pn)}.fbro>summary{cursor:pointer;padding:12px 0;font-weight:600;font-size:14.5px}.fbro .fbm{background:var(--pn)}.fbmini{border-top:1px solid var(--ln);padding:8px 0;display:grid;grid-template-columns:1fr auto;gap:2px 10px;align-items:center}.fbmini>div,.fbmini .fbw{grid-column:1;margin:0}.fbmini form{grid-column:2;grid-row:1/3}
.fbft{display:flex;flex-wrap:wrap;gap:8px;align-items:center;font-size:13px;color:var(--dm)}.fbft span{flex:1 1 100%}form{margin:0}button{font:inherit;font-weight:600;font-size:14px;background:none;border:1px solid var(--ln);color:var(--tx);border-radius:10px;padding:0 16px;min-height:44px;cursor:pointer;touch-action:manipulation}button.sup-ok{background:#24725a;border-color:#24725a}button.sup-no{border-color:#d9553f}.supc{font-family:monospace;font-size:13px;color:var(--dm);overflow-wrap:anywhere}.supl{font-size:15px;color:var(--tx)}.supl b{font-size:19px;color:var(--ac)}
.lbo{border-top:1px solid var(--ln);padding:10px 0}.lbo summary{display:flex;gap:12px;align-items:center;cursor:pointer;list-style:none}.lbo summary::-webkit-details-marker{display:none}.rk{min-width:30px;text-align:center;font-size:17px;color:var(--ac)}.lbn{flex:1;min-width:0;font-weight:600;overflow-wrap:anywhere;line-height:1.4}.lbn small,.lbn .fbn{display:block;font-weight:400;font-size:13px}.lbn small,.pt small{color:var(--dm)}.pt{text-align:right;font-size:18px;line-height:1.2}.pt small{display:block;font-size:12px;font-weight:400}.lbo .fbft{padding:10px 0 4px 42px}.hid{opacity:.7}`;
// แยกบรรทัด: เบราว์เซอร์เก่าที่ไม่รู้จัก :has ทิ้งเฉพาะกฎของตัวเอง แท็บยังใช้ได้ แค่ไม่เห็นว่าอยู่แท็บไหน
const CSS2=['ov','s1','s2','s3','s4','fb','lb','sup'].map(x=>`body:has(${x==='ov'?'#ov:target':'#'+x+':target'}) nav a[href="#${x}"]{background:${x==='s2'?'#c4a3ff':x==='s3'?'#5be3be':x==='s4'?'#fdaf74':'#f7a745'};color:#1a1408}`).join('')+`body:not(:has(.pane:target)):not(:has(#grp:target)) nav a[href="#ov"]{background:#f7a745;color:#1a1408}body:has(#grp:target) #sup{display:block}body:has(#grp:target) #ov{display:none}`;
function page(data,key,fbf){const o=data.c||data,days={},all={};
  for(const k in o){const [day,ev,d]=k.split('|');if(day==='all'){all[ev+'|'+d]=o[k];continue}(days[day]=days[day]||{})[ev+'|'+d]=o[k]}
  const sum=(r,p)=>Object.keys(r).filter(k=>k.startsWith(p)).reduce((a,k)=>a+r[k],0),tot={};for(const d in days)for(const k in days[d])tot[k]=(tot[k]||0)+days[d][k];
  const gj=r=>Object.keys(r).filter(k=>k.startsWith('grp|')&&!k.endsWith('.copy')).reduce((a,k)=>a+r[k],0);
  const D={days,all,tot,sum,gj,dev:data.dev||{},since:data.since||'',rate:(data.fb||{}).rate||{}},un=(data.fb||{}).unread||0,wt=((data.sup||{}).n||{}).new||0,bd=n=>n?`<i>${n}</i>`:'';
  return `<!doctype html><html lang=th><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><meta name=robots content=noindex><meta name=referrer content=same-origin><title>สถิติคนเล่น</title>
<link rel=stylesheet href="https://fonts.googleapis.com/css2?family=Mitr:wght@500&amp;family=IBM+Plex+Sans+Thai+Looped:wght@400;600&amp;display=swap"><style>${CSS}${CSS2}</style>
<header><div><h1>สถิติคนเล่น</h1><p>คดีหอจันทร์แรม · ${thTime(new Date(Date.now()).toISOString())} น.</p></div><a href="/stats?k=${encodeURIComponent(key||'')}&amp;r=${Date.now()}">โหลดใหม่</a></header>
<nav><div><a href="#ov">ภาพรวม</a>${[...new Set(Object.values(EPM).map(x=>x.sea))].sort().map(n=>`<a href="#s${n}">ซีซั่น ${n}</a>`).join('')}<a href="#fb">ข้อความ${bd(un)}</a><a href="#lb">ทำเนียบ</a><a href="#sup">สนับสนุน${bd(wt)}</a></div></nav>
<main>${supSec(data.sup,key||'',all,tot,gj)}
${fbSec(data.fb,key||'',fbf||'')}
${lbSec(data.lb,key||'',tot)}
${[...new Set(Object.values(EPM).map(x=>x.sea))].sort().map(s=>seaSec(s,D)).join('\n')}
${ovSec(D,data)}</main></html>`}
