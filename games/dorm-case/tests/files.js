// node tests/files.js  แฟ้มลับ (files.js) กับเนื้อแฟ้มจำลอง tests/fixture_sf.js และ SUP จำลอง (SHOTS=<โฟลเดอร์> เก็บภาพที่ 390)
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const R=path.join(__dirname,'..'),T={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.png':'image/png'};
const STUB=`window.SUP={on:true,syncs:0,has(){try{const o=JSON.parse(localStorage.getItem('dormcase_sup'));return !!o&&o.s!=='no'}catch(e){return false}},badge(){return false},
 sync(){this.syncs++},onChange:null,lockHtml(f){return '<div class="card" data-supcard="'+f+'"><h2>ปลดล็อก 49 บาท</h2><div class="btns"><button class="act primary" data-sup="x">สนับสนุน</button></div></div>'}};
 window.__unlock=()=>{localStorage.setItem('dormcase_sup',JSON.stringify({s:'new',c:'JR-TEST',t:1}));SUP.onChange&&SUP.onChange()};`;
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FAIL',m)}};const SHOTS=process.env.SHOTS;
const srv=http.createServer((q,r)=>{let u=decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html');const send=(c,b,t)=>{r.writeHead(c,{'content-type':t||T['.js']});r.end(b)};
  const mode=/m=(\w+)/.exec(q.headers.cookie||'');const md=mode?mode[1]:'';
  if(u==='/sf1.js'){if(md==='nosf')return send(404,'');u='/tests/fixture_sf.js'}
  if(u==='/api/sup'){let d='';q.on('data',x=>d+=x);return q.on('end',()=>{const o=JSON.parse(d||'{}');send(200,JSON.stringify({ok:true,s:srv.sup||'new',c:o.c||'JR-ABCD-EFGH-JKLM'}),'application/json')})}
  if(u==='/support.js'&&md!=='real')return send(200,md==='nosup'?'':STUB);
  fs.readFile(path.join(R,u),(e,b)=>e?send(404,''):send(200,b,T[path.extname(u)]||'text/plain'))}).listen(0);
(async()=>{const b=await chromium.launch(),HOST='http://localhost:'+srv.address().port,U=HOST+'/?nobg=1&nostat=1&noprog=1';
const errs=[];
const mk=async(o={})=>{const {ends=true,sup,mode,...vp}=o;const c=await b.newContext({viewport:{width:390,height:780},...vp});if(mode)await c.addCookies([{name:'m',value:mode,url:HOST}]);
  await c.addInitScript(([ends,sup])=>{window.__noTut=1;window.__noWelcome=1;window.__st=[];window.dcStat=(e,d)=>window.__st.push(e+':'+d);
    if(!localStorage.getItem('__init')){localStorage.setItem('__init','1');if(ends)localStorage.setItem('dormcase2_ends','["x"]');if(sup)localStorage.setItem('dormcase_sup','{"s":"ok","c":"JR-A","t":1}')}},[ends,sup]);
  const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load|fonts|ERR_/.test(m.text()))errs.push(m.text())});await p.goto(U);return p};
const sf=(p,v,attr)=>p.click(`[data-sf="${v}"]${attr||''}`);
const S=p=>p.evaluate(()=>JSON.parse(JSON.stringify(SF.S||null)));
const text=p=>p.evaluate(()=>document.querySelector('#main').innerText);
const stats=p=>p.evaluate(()=>window.__st);
const reload=async p=>{await p.reload();await p.waitForFunction(()=>window.SF&&SF.on&&SF.S&&document.querySelector('#main [data-sf]'))};
const layout=async(p,name)=>{for(const w of [320,360,390,480]){await p.setViewportSize({width:w,height:780});
  const r=await p.evaluate(()=>({sw:document.documentElement.scrollWidth,small:[...document.querySelectorAll('#main button,nav button')].filter(x=>x.offsetParent||x.closest('nav')).filter(x=>{const r=x.getBoundingClientRect();return r.width&&r.height<43.5}).map(x=>x.textContent.slice(0,30)),
    cut:[...document.querySelectorAll('nav .sfnav button')].filter(x=>x.scrollWidth>x.clientWidth+1).length}));
  ok(r.sw<=w,name+' ล้นที่ '+w+': '+r.sw);ok(!r.small.length,name+' ปุ่มเตี้ยที่ '+w+': '+r.small);ok(!r.cut,name+' แท็บโดนตัดที่ '+w)}
  await p.setViewportSize({width:390,height:780})};
const shot=async(p,f,full)=>{if(SHOTS){await p.waitForTimeout(500);await p.screenshot({path:SHOTS+'/'+f+'.png',fullPage:!!full})}};
const openFile=async p=>{await p.click('[data-a=menu]');await sf(p,'shelf');await sf(p,'file');await p.waitForSelector('[data-sf=begin],[data-sf=tab],[data-sf=pick]')};

{// ยังไม่จบตอน 1: บรรทัดชวนเงียบ ๆ เปิดได้แค่ชั้น
 const p=await mk({ends:false});await p.click('[data-a=menu]');
 ok((await text(p)).includes('เปิดหลังเล่นตอนที่ 1 จบ'),'บรรทัดชวนก่อนเปิด');ok(await p.evaluate(()=>SF.endCard('s1')===''),'ยังไม่มีการ์ดตอนจบ');
 ok(await p.evaluate(()=>(SF.open('f1'),SF.on&&!SF.S&&!document.querySelector('[data-sf=file],[data-sf=begin]'))),'ยังไม่จบตอน 1 ตัวแฟ้มปิด');
 await sf(p,'close');await sf(p,'shelf');ok((await text(p)).includes('เปิดหลังเล่นตอนที่ 1 จบ')&&await p.$('[data-supcard]')&&!await p.$('[data-sf=file]'),'ชั้นแฟ้มมีช่องผู้สนับสนุน');await layout(p,'ชั้นก่อนเปิด');await p.context().close()}

{const p=await mk();
 // การ์ดบนหน้าตอนจบ และกลับที่เดิม
 await p.click('[data-a=start]');
 await p.evaluate(()=>{const S=__game.S;S.phase='end';S.end={id:Object.keys(CASE.ENDS).find(k=>k!=='goat')};__game.render()});
 ok((await text(p)).includes('ประโยคชวน')||(await text(p)).includes('มิ้นท์ห้อง 201'),'การ์ดเต็มบนตอนจบตอน 1');
 ok(await p.evaluate(()=>/data-sf="open"/.test(SF.endCard('s2'))&&!/<h2/.test(SF.endCard('s2'))),'ตอนอื่นเป็นปุ่มเดียว');
 const main=await p.evaluate(()=>localStorage.getItem('dormcase2'));
 await p.evaluate(()=>document.querySelector('[data-sf=open]').scrollIntoView({block:'center'}));const y=await p.evaluate(()=>scrollY);
 await sf(p,'open');await p.waitForSelector('[data-sf=begin]');
 ok((await stats(p)).includes('sf:see.end')&&(await stats(p)).includes('sf:open.f1'),'สถิติ see.end open.f1');
 await sf(p,'close');ok((await text(p)).includes('ตอนจบของคุณ'),'ออกแล้วกลับหน้าตอนจบ');ok(Math.abs(await p.evaluate(()=>scrollY)-y)<5,'กลับตำแหน่งเลื่อนเดิม');
 ok(await p.evaluate(()=>!document.querySelector('.sfnav')&&!document.body.classList.contains('sf-on')&&document.querySelector('h1 .tt').textContent===CASE.title),'คืนหัวเรื่องและแท็บ');
 // เมนูและชั้นแฟ้ม
 await p.click('[data-a=menu]');ok((await stats(p)).includes('sf:see.menu'),'see.menu');await shot(p,'0_menu');
 await sf(p,'shelf');const t=await text(p);ok(t.includes('49 บาท')&&t.includes('เริ่มเล่นฟรี'),'ชั้นแฟ้มบอกราคาตรง');ok(await p.evaluate(()=>SUP.syncs>0),'sync ตอนเปิดชั้น');await shot(p,'1_shelf');await layout(p,'ชั้น');
 await sf(p,'close');ok((await text(p)).includes('สมุดคดี'),'กลับเมนู');
 await sf(p,'shelf');await sf(p,'file');await p.waitForSelector('[data-sf=begin]');await layout(p,'หน้าแรกแฟ้ม');
 await sf(p,'begin');let s=await S(p);ok(s.ph==='play'&&s.m===1380,'เริ่ม 23:00');
 ok(await p.evaluate(()=>document.querySelector('#chip').textContent==='23:00'&&document.querySelectorAll('#stats .stat').length===2&&document.querySelectorAll('.sfnav button').length===5&&[...document.querySelectorAll('nav button')].filter(x=>x.offsetParent||x.getBoundingClientRect().height).length===5),'นาฬิกา ความเชื่อใจ ห้าแท็บ');
 ok((await text(p)).includes('ใช้ 20 นาที')&&(await text(p)).includes('ออกจากตึกตอนนี้ไม่ได้'),'ปุ่มบอกเวลาและเหตุผลที่ไปไม่ได้');
 await shot(p,'2_play');await layout(p,'สถานที่');
 // เหตุการณ์ตรงนาที
 await sf(p,'look','[data-id=med]');s=await S(p);ok(s.ph==='node'&&s.node==='n1'&&s.m===1400&&s.clues.join()==='book','23:20 เหตุการณ์แรกขึ้น');
 ok((await text(p)).includes('สมุดวางข้างตู้'),'ผลของการตรวจยังเห็นเหนือฉาก');ok(await p.locator('[data-sf=pick][data-i="1"]').isDisabled(),'ทางเลือกที่ปิดกดไม่ได้');
 await reload(p);s=await S(p);ok(s.ph==='node'&&s.node==='n1'&&s.trust===50,'โหลดใหม่กลางฉากอยู่ที่เดิม');await layout(p,'ฉาก');
 await sf(p,'pick','[data-i="0"]');s=await S(p);ok(s.ph==='play'&&s.trust===52&&s.tab==='places','เลือกแล้วกลับแท็บเดิม fx ครั้งเดียว');
 ok((await text(p)).includes('ยายยิ้ม')&&await p.$('.talk.res .face'),'คำตอบฉากมีหน้าคนพูด');
 await reload(p);ok((await S(p)).trust===52,'โหลดใหม่ fx ไม่ซ้ำ');
 // คุย
 await sf(p,'tab','[data-k=people]');ok(await p.locator('[data-sf=who][data-p=da]').isDisabled()&&(await text(p)).includes('กลับบ้านไปแล้ว'),'คนที่คุยไม่ได้บอกเหตุ');await layout(p,'ผู้คน');
 await sf(p,'who','[data-p=tai]');ok(!await p.$('[data-t=q2]'),'คำถามที่ยังไม่ปลดไม่ขึ้น');
 await sf(p,'ask','[data-t=q1]');s=await S(p);ok(s.m===1415&&s.trust===57&&s.clues.includes('badge'),'ถาม 15 นาที');
 ok(await p.evaluate(()=>!!document.querySelector('.talk.res .face')&&document.querySelector('.talk.res').innerText.includes('บัตรอยู่กับพี่')&&SF.S.tab==='people'),'คำตอบพร้อมหน้าในจอเดิม');
 ok(await p.locator('.talk.res .sfres p:not(.delta)').count()===2,'ย่อหน้าแยกกัน');
 ok(await p.evaluate(()=>__game.S.tab!=='people'||__game.S.phase==='end'),'game.js ไม่รับปุ่มของแฟ้ม');
 await sf(p,'again','[data-t=q1]');ok((await S(p)).m===1415&&(await S(p)).trust===57,'อ่านซ้ำฟรี');
 await sf(p,'showlist');ok((await text(p)).includes('ใช้ 10 นาที'),'ยื่นหลักฐานบอกเวลาก่อน');await sf(p,'show','[data-c=book]');s=await S(p);ok(s.trust===54&&s.m===1425&&(await text(p)).includes('ลายมือนี้ไม่ใช่'),'ยื่นหลักฐานถูกชิ้น');
 await sf(p,'showlist');await sf(p,'show','[data-c=book]');ok((await S(p)).trust===54&&(await S(p)).m===1425,'ยื่นซ้ำไม่คิดเวลา ไม่ใช้ fx ซ้ำ');
 await sf(p,'showlist');await sf(p,'show','[data-c=badge]');s=await S(p);ok((await text(p)).includes('พี่ไม่รู้เรื่องนี้หรอก'),'ของไม่เกี่ยว');ok(s.m===1435&&s.ph==='node'&&s.node==='n2','23:50 เหตุการณ์คั่น (อยู่หลัง eg ในรายการแต่เวลาก่อน)');
 await sf(p,'pick','[data-i="0"]');s=await S(p);ok(s.node==='n2b'&&s.clues.includes('say1')&&s.m===1440,'go ต่อโหนด');await reload(p);ok((await S(p)).node==='n2b','โหลดใหม่กลางสายโหนด');
 ok(!(await text(p)).includes('ลายมือนี้')&&!(await text(p)).includes('พี่ไม่รู้เรื่องนี้'),'สายโหนดไม่กองการ์ดเก่า');ok((await text(p)).includes('ความเชื่อใจอยู่ที่ 54'),'ข้อความเป็นฟังก์ชัน');await sf(p,'pick','[data-i="0"]');s=await S(p);ok(s.ph==='play'&&s.trust===55&&s.sel==='tai','กลับไปคนเดิม');
 // การกระทำเดียวข้ามหลายเวลา: ตั้งเหตุการณ์ eg
 const sy=await p.evaluate(()=>{const b=document.querySelector('[data-sf=ask][data-t=q2]');b.scrollIntoView({block:'center'});return scrollY});
 await sf(p,'ask','[data-t=q2]');s=await S(p);ok(s.ph==='node'&&s.node==='forged'&&s.m===1560,'ข้าม 01:00 ขึ้นฉากนับยา');await shot(p,'3a_node');
 await reload(p);ok((await S(p)).node==='forged','โหลดใหม่ที่โหนดประตู');
 // ประตู
 await sf(p,'pick','[data-i="0"]');s=await S(p);ok(s.g===1&&await p.$('[data-supcard]')&&!await p.$('[data-sf=tab]'),'ขึ้นการ์ดปลดล็อก');
 ok(!(await text(p)).includes('หมอเวรกำลังมา'),'ยังไม่เผยผลหลังประตู');ok((await stats(p)).includes('sf:gate.f1'),'gate.f1');await shot(p,'3_gate');await layout(p,'ประตู');
 await p.click('[data-sup=x]');ok(await p.$('[data-supcard]')&&await p.evaluate(()=>SF.on),'ปุ่ม data-sup game.js ไม่ยุ่ง');
 await reload(p);ok(await p.$('[data-supcard]'),'โหลดใหม่ยังอยู่ที่ประตู');
 await p.evaluate(()=>{const s=JSON.parse(localStorage.dormcase_sf1);s.g=0;s.ph='play';s.node=null;localStorage.dormcase_sf1=JSON.stringify(s)});await reload(p);ok(await p.$('[data-supcard]'),'เซฟเลยประตูโดยไม่ปลดล็อกกลับไปประตู');
 await p.evaluate(()=>{const s=JSON.parse(localStorage.dormcase_sf1);s.ph='play';s.last=[{k:'n',node:'forged',i:0,where:'top',d:4,got:[]}];localStorage.dormcase_sf1=JSON.stringify(s)});await reload(p);
 await p.evaluate(()=>__unlock());s=await S(p);ok(!await p.$('[data-supcard]')&&await p.$('[data-sf=tab]')&&(await text(p)).includes('หมอเวรกำลังมา'),'ปลดแล้วเล่นต่อทันที');ok(s.trust===60&&s.m===1570,'fx ประตูครั้งเดียว '+s.trust+' '+s.m);
 // เหตุการณ์ตามเงื่อนไข
 await sf(p,'ask','[data-t=q3]');ok((await S(p)).node==='nw','when ขึ้นเมื่อเงื่อนไขจริง');await sf(p,'pick','[data-i="0"]');ok((await S(p)).clues.includes('park'),'ได้หลักฐานจากฉาก');
 ok((await S(p)).ph==='play','ฉากเดิมไม่ขึ้นซ้ำ');
 await sf(p,'tab','[data-k=clues]');ok(await p.locator('#main .clue').count()===5-1+0||await p.locator('#main .clue').count()>=4,'แท็บหลักฐาน');ok(await p.$('#main .doc'),'เอกสารจาก docs.js');await shot(p,'3b_clues');await layout(p,'หลักฐาน');
 // กระดาน
 await sf(p,'tab','[data-k=board]');ok(await p.locator('[data-sf=check]').isDisabled(),'ยังวางไม่ครบกดตรวจไม่ได้');
 const put=async(w,c,pr)=>{await sf(p,'col',`[data-w=${w}][data-c=${c}]`);await sf(p,'proofs',`[data-w=${w}]`);await sf(p,'proof',`[data-w=${w}][data-c=${pr}]`)};
 await put('tai','bed','badge');await put('da','lobby','book');let m=(await S(p)).m;ok((await text(p)).includes('ใช้ 15 นาที'),'ตรวจกระดานบอกเวลา');
 await sf(p,'check');s=await S(p);ok((await text(p)).includes('ถูก 1 คน จาก 2 คน')&&s.m===m+15,'บอกแค่จำนวน');
 await put('da','med','book');await sf(p,'check');s=await S(p);ok((await text(p)).includes('ครบทุกคน')&&s.clues.includes('say2')&&s.brdOk===1,'กระดานครบ ได้ผลครั้งเดียว');ok(!await p.$('[data-sf=check]'),'ครบแล้วไม่ตรวจซ้ำ');
 await shot(p,'4_board',true);await layout(p,'กระดาน');
 // สรุป
 await sf(p,'tab','[data-k=concl]');ok(await p.locator('[data-sf=submit]').first().isDisabled(),'ประโยคยังไม่ครบ');
 await sf(p,'slot','[data-k=doer]');await sf(p,'opt','[data-v=da]');await sf(p,'slot','[data-k=how]');await sf(p,'opt','[data-v=card]');
 await shot(p,'5_concl',true);await layout(p,'สรุป');await reload(p);ok((await S(p)).concl.how==='card','ร่างสรุปอยู่หลังโหลดใหม่');
 await sf(p,'submit','[data-id=head]');s=await S(p);ok(s.ph==='end'&&s.end==='best','จบ best');
 ok((await text(p)).includes('ตอนจบที่เจอแล้ว 1/6')&&(await text(p)).includes('ลองไม่พูดอะไรเลย'),'หน้าตอนจบ 1/6 พร้อมคำใบ้');ok((await stats(p)).includes('sf:end.f1.best'),'end.f1.best');
 await shot(p,'6_end',true);await layout(p,'ตอนจบ');await reload(p);ok((await S(p)).end==='best'&&(await text(p)).includes('1/6'),'โหลดใหม่ที่ตอนจบ');
 ok(await p.evaluate(()=>localStorage.getItem('dormcase_sf1_ends'))==='["best"]','เก็บตอนจบ');
 ok(await p.evaluate(m=>!localStorage.getItem('dormcase_lb')&&!!localStorage.getItem('dormcase2')===!!m,main),'ไม่แตะทำเนียบและเซฟหลัก');
 await sf(p,'replay');ok((await S(p)).ph==='intro'&&(await S(p)).clues.length===0,'เล่นอีกรอบ');
 // หมดเวลา 06:00
 await sf(p,'begin');await p.evaluate(()=>{SF.S.m=1795;Object.assign(SF.S.seen,{e1:1,e2:1,eg:1});SF.render()});
 await sf(p,'look','[data-id=med]');s=await S(p);ok(s.ph==='last'&&s.m===1800,'06:00 ได้โอกาสสรุปหนึ่งครั้ง');await shot(p,'7_last',true);await layout(p,'หมดเวลา');
 await reload(p);ok((await S(p)).ph==='last','โหลดใหม่ตอนหมดเวลา');await sf(p,'timeout');ok((await S(p)).end==='late'&&(await text(p)).includes('2/6'),'ไม่สรุปได้ตอนจบหมดเวลา');
 await sf(p,'replay');await sf(p,'begin');await p.evaluate(()=>{SF.S.m=1795;Object.assign(SF.S.seen,{e1:1,e2:1,eg:1});SF.render()});await sf(p,'look','[data-id=med]');
 await sf(p,'slot','[data-k=doer]');await sf(p,'opt','[data-v=tai]');await sf(p,'slot','[data-k=how]');await sf(p,'opt','[data-v=key]');await sf(p,'submit','[data-id=head]');ok((await S(p)).end==='goat','สรุปรอบสุดท้ายได้');
 ok((await text(p)).includes('คนที่ต้องรับไปคือ พี่ต่าย'),'ตอนจบเป็นฟังก์ชัน');await reload(p);ok((await S(p)).concl.doer==='tai'&&(await text(p)).includes('คนที่ต้องรับไปคือ พี่ต่าย'),'โหลดใหม่ที่ตอนจบ ฟังก์ชันยังได้ S.concl');
 // เซฟเสียและรุ่นไม่ตรง
 for(const v of ['{bad','{"v":99,"ph":"end"}','{"v":1,"ph":"node","node":"zzz","clues":["<img>"],"last":[{"k":"t","p":"x"},null],"m":"abc"}']){await p.evaluate(v=>localStorage.dormcase_sf1=v,v);await reload(p);const s=await S(p);ok(s&&['intro','play'].includes(s.ph)&&!s.clues.length,'เซฟเสียไม่พัง '+v)}
 ok(await p.evaluate(()=>localStorage.getItem('dormcase_sf1_ends').includes('best')),'ตอนจบที่เคยได้ยังอยู่');
 await p.context().close()}

{// ปลดล็อกแล้วไม่เห็นประตู และ paint วาดฉากของแฟ้ม
 const p=await mk({sup:true,reducedMotion:'reduce'});await openFile(p);ok(!(await text(p)).includes('49 บาท'),'ปลดแล้วไม่ชวนจ่าย');await sf(p,'begin');
 await p.evaluate(()=>{SF.S.m=1495;SF.S.seen.e1=1;SF.S.seen.e2=1;SF.render()});await sf(p,'look','[data-id=desk]');await sf(p,'pick','[data-i="1"]');
 ok(!await p.$('[data-supcard]')&&(await S(p)).ph==='play','ปลดแล้วผ่านประตู');ok(!await p.evaluate(()=>document.getElementById('main').classList.contains('enter')),'ลดการเคลื่อนไหว');
 await p.context().close()}
{// ไม่มี SUP: ล็อกที่ประตู ไม่พัง ไม่ปลดฟรี
 const p=await mk({mode:'nosup'});await openFile(p);await sf(p,'begin');await p.evaluate(()=>{SF.S.m=1495;SF.S.seen.e1=1;SF.S.seen.e2=1;SF.render()});await sf(p,'look','[data-id=desk]');await sf(p,'pick','[data-i="0"]');
 ok((await text(p)).includes('ระบบปลดล็อกโหลดไม่สำเร็จ')&&!await p.$('[data-sf=tab]'),'ไม่มี SUP ล็อกไว้');await p.context().close()}
{// โหลดเนื้อแฟ้มไม่ได้: ลองใหม่
 const p=await mk({mode:'nosf'});await p.click('[data-a=menu]');ok(await p.evaluate(()=>!window.SFILES),'sf1 ไม่โหลดก่อนเปิด');await sf(p,'shelf');await sf(p,'file');await p.waitForSelector('[data-sf=retry]');
 await p.context().clearCookies();await sf(p,'retry');await p.waitForSelector('[data-sf=begin]');ok(true,'ลองใหม่สำเร็จ');await sf(p,'close');ok((await text(p)).includes('สมุดคดี'),'กลับเมนู');await p.context().close()}
// ---------- support.js จริง กับ /api/sup จำลอง ----------
{// เครื่องใหม่ ยังไม่จบตอน 1: กรอกรหัสจากชั้นแฟ้มแล้วเปิดได้
 srv.sup='ok';const p=await mk({ends:false,mode:'real'});await p.goto(U+'&fbtest=1');await p.click('[data-a=menu]');await shot(p,'0_teaser');await sf(p,'shelf');
 await p.click('[data-sup=hascode]');await p.fill('#supCi','JR-ABCD-EFGH-JKLM');await p.click('[data-sup=redeem]');await p.click('#supmodal [data-sup=done]');
 ok(await p.$('[data-sf=file]')&&(await text(p)).includes('JR-ABCD-EFGH-JKLM'),'ใส่รหัสแล้วเปิดแฟ้มได้ และเห็นรหัสบนชั้น');await shot(p,'1b_supporter');await layout(p,'ชั้นผู้สนับสนุน');
 await sf(p,'file');await p.waitForSelector('[data-sf=begin]');ok(true,'เปิดแฟ้มโดยยังไม่จบตอน 1');
 // ปุ่มติดต่อทีมงานของการ์ดเปิดแผ่นของ game.js ได้ขณะอยู่บนชั้น
 await sf(p,'close');await sf(p,'shelf');if(await p.$('#main [data-s=fb]')){await p.click('#main [data-s=fb]');ok(await p.$('#sheet.on'),'แผ่นติดต่อทีมงานเปิดได้');await p.click('#sheet button.x')}
 await p.context().close()}
{// sync ตอบชัดว่าไม่พบยอด: กลับไปประตูโดยไม่เสียเซฟ
 srv.sup='new';const p=await mk({mode:'real'});await p.goto(U+'&fbtest=1');
 await p.evaluate(()=>{localStorage.dormcase_sup='{"s":"new","c":"JR-ABCD-EFGH-JKLM","t":1}';localStorage.dormcase_sf1=JSON.stringify({v:1,ph:'play',m:1600,trust:70,clues:['book'],g:1,seen:{e1:1,e2:1,eg:1}})});
 await openFile(p);ok(await p.$('[data-sf=tab]')&&!await p.$('[data-supcard]'),'ผู้สนับสนุนเล่นต่อหลังประตู');
 srv.sup='no';await p.evaluate(()=>localStorage.removeItem('dormcase_sup_ck'));await p.reload();await p.waitForSelector('[data-supcard]');
 const s=await S(p);ok(!await p.$('[data-sf=tab]')&&s.g===1&&s.m===1600&&s.trust===70&&s.clues[0]==='book','ไม่พบยอด: กลับประตู เซฟอยู่ครบ');
 ok((await text(p)).includes('ยังไม่พบยอด'),'บอกเหตุ');
 srv.sup='ok';await p.evaluate(()=>{localStorage.removeItem('dormcase_sup_ck');localStorage.dormcase_sup='{"s":"ok","c":"JR-ABCD-EFGH-JKLM","t":2}';SF.render()});ok(await p.$('[data-sf=tab]'),'ปลดกลับแล้วเล่นต่อ');
 await p.context().close()}
ok(!errs.length,'error: '+errs.join(' | '));
console.log(bad?`พลาด ${bad} จาก ${n}`:`ผ่านทั้งหมด ${n} ข้อ`);await b.close();srv.close();process.exit(bad?1:0)})().catch(e=>{console.log(e);process.exit(1)});
