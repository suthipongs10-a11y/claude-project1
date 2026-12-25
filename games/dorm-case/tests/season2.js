// node tests/season2.js  (SHOTS=<โฟลเดอร์ภาพ> เก็บภาพ)  ซีซั่น 2: ฉากวาดสำรอง หัวข้อเมนู ปุ่มหน้าแรก h1 การ์ดท้ายตอน 10 คำของเอนจิน เหตุการณ์ของคดีเอง
// ส่วนที่ต้องมีคดี s11 ข้ามเมื่อยังไม่มี case11.js (ฉากวาดตรวจเสมอ)
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const {S2}=require('./lib');const HAS11=S2.includes('s11'),NLAST=Math.max(...fs.readdirSync(path.join(__dirname,'..')).map(f=>+(f.match(/^case(\d+)\.js$/)||[])[1]||0));
const R=path.join(__dirname,'..'),SHOTS=process.env.SHOTS||'',URL0='file://'+R+'/index.html?norand=1&seed=1';
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FAIL',m)}};
const SC=['u_dorm','u_room','u_laundry','u_exam','u_lib','u_club','u_tutor','u_guard','u_store','u_office','u_canteen','u_corr'];
const BAN0=['ป้าเจ้าของหอ','ป้าศรี','จันทร์แรม','ค่าเช่า'];
const H8='ซีซั่น 8 · อำเภอที่ไม่มีใครตาย',H7='ซีซั่น 7 · เทกสุดท้าย',H6='ซีซั่น 6 · รถนอนเที่ยวสุดท้าย',H5='ซีซั่น 5 · คืนเดียวที่จันทร์แรม',H4='ซีซั่น 4 · น้ำลดที่บ้านเก่า',H3='ซีซั่น 3 · สายที่ไม่มีคนโทร',H2='ซีซั่น 2 · คดีลานจันทน์',H1='ซีซั่น 1 · คดีหอจันทร์แรม';
if(SHOTS)fs.mkdirSync(SHOTS,{recursive:true});
(async()=>{const b=await chromium.launch(),errs=[];
const mk=async(w=360,h=740)=>{const c=await b.newContext({viewport:{width:w,height:h}}),p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));p.ctx=c;return p};
const ready=p=>p.waitForFunction(()=>window.__game&&__game.S&&window.CASE&&CASE.C,null,{timeout:8000});
const boot=async(p,cur,url=URL0)=>{await p.goto(url);await p.evaluate(c=>{localStorage.clear();sessionStorage.clear();if(c)localStorage.setItem('dormcase_cur',c)},cur||null);await p.reload();await ready(p)};
const fit=(p,sel)=>p.evaluate(s=>({sw:document.documentElement.scrollWidth,w:innerWidth,small:[...document.querySelectorAll(s)].filter(x=>x.offsetParent&&x.getBoundingClientRect().height<44).map(x=>x.textContent.slice(0,30))}),sel);
const shot=async(p,nm)=>{if(SHOTS)await p.screenshot({path:path.join(SHOTS,nm+'.png'),fullPage:true})};
const fits=async(p,sel,tag)=>{const f=await fit(p,sel);ok(f.sw<=f.w,tag+' ไม่ล้นแนวนอน '+f.sw+'/'+f.w);ok(!f.small.length,tag+' ปุ่มต่ำกว่า 44px '+f.small)};

// เมนูเมื่อเปิดจากไฟล์มีข้อความลิงก์ยาวที่ดันความกว้างอยู่ก่อนซีซั่น 2 (ไม่เกิดบนลิงก์จริง) จึงวัดเฉพาะส่วนที่จัดกลุ่มตามซีซั่น
const inside=async(p,tag)=>{const out=await p.evaluate(()=>[...document.querySelectorAll('h3.sea,#main .card,#main [data-a=season],#main [data-a=forget]')].filter(x=>x.getBoundingClientRect().right>innerWidth+1||x.scrollWidth>x.clientWidth+1).map(x=>x.textContent.slice(0,30)));ok(!out.length,tag+' ล้นแนวนอน '+out);
  const f=await fit(p,'#main [data-a=season],#main [data-a=forget]');ok(!f.small.length,tag+' ปุ่มต่ำกว่า 44px '+f.small)};
// ---------- 1. ฉากวาดด้วยโค้ดครบ 11 ฉาก ไม่ว่าง ต่างกัน ไม่ขอไฟล์ภาพที่ไม่มี ----------
{const hit=[];let fake=false;
 const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0];if(/\/bg\/u_/.test(u))hit.push(u);
   const f=fake&&u==='/bg/u_dorm.png'?null:path.join(R,u==='/'?'index.html':u);
   if(!f){r.writeHead(200,{'content-type':'image/png'});return r.end(fake)}
   fs.readFile(f,(e,buf)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':f.endsWith('.js')?'text/javascript; charset=utf-8':f.endsWith('.html')?'text/html; charset=utf-8':'image/png'});r.end(buf)})});
 await new Promise(z=>srv.listen(0,'127.0.0.1',z));const U='http://127.0.0.1:'+srv.address().port+'/?nostat=1&noprog=1';
 const have=SC.filter(k=>fs.existsSync(path.join(R,'bg',k+'.png')));
 const draw=(p,ids)=>p.evaluate(async ids=>{const c=document.createElement('canvas');c.width=160;c.height=96;const g=c.getContext('2d'),o={};
   for(const k of ids){o[k]=[];for(const night of [false,true]){for(let i=0;i<4;i++){drawScene(g,k,37,night,night?2:0);await new Promise(z=>setTimeout(z,15))}
     const d=g.getImageData(0,0,160,96).data,s=new Set();for(let i=0;i<d.length;i+=4)s.add(d[i]<<16|d[i+1]<<8|d[i+2]);o[k].push([s.size,c.toDataURL()])}}return o},ids);
 const p=await mk();await p.goto(U);await ready(p);const r=await draw(p,SC);
 for(const k of SC)ok(r[k].every(x=>x[0]>8),k+' ฉากว่าง '+r[k].map(x=>x[0]));
 ok(new Set(SC.map(k=>r[k][0][1])).size===SC.length,'ฉากกลางวันซ้ำกัน');
 ok(!hit.filter(u=>!have.some(k=>['','_d','_a','_d_a'].some(x=>u==='/bg/'+k+x+'.png'&&fs.existsSync(path.join(R,'bg',k+x+'.png'))))).length,'ขอไฟล์ภาพที่ไม่มี '+hit);
 const reg=await p.evaluate(()=>({a:ALIVE.ids,s:SFX.scenes,u:window.UBG||[]}));
 ok(SC.every(k=>reg.a.includes(k)&&reg.s.includes(k)),'ทุกฉากมีชีวิตและเสียงพื้น');
 ok(have.every(k=>reg.u.includes(k)),'มีภาพ bg/u_*.png แต่ไม่อยู่ใน UBG: รัน node tests/manifest.js --write');
 await p.ctx.close();
 // มีภาพ = ใช้ภาพ
 if(!have.includes('u_dorm')){const q=await mk();await q.goto(U);await ready(q);
   fake=Buffer.from((await q.evaluate(()=>{const c=document.createElement('canvas');c.width=320;c.height=192;const g=c.getContext('2d');g.fillStyle='#00ff00';g.fillRect(0,0,320,192);return c.toDataURL()})).split(',')[1],'base64');
   await q.addInitScript(()=>{window.UBG=['u_dorm']});await q.reload();await ready(q);
   const px=await q.evaluate(async()=>{const c=document.createElement('canvas');c.width=320;c.height=192;const g=c.getContext('2d');g.setTransform(2,0,0,2,0,0);for(let i=0;i<30;i++){drawScene(g,'u_dorm',3,false,0);await new Promise(z=>setTimeout(z,20))}return [...g.getImageData(160,150,1,1).data]});
   ok(px[1]>150&&px[0]<120&&px[2]<120,'ลงทะเบียนภาพแล้วต้องใช้ภาพ '+px);await q.ctx.close()}
 srv.close()}

if(!HAS11){console.log('ข้าม: ยังไม่มี case11.js')}else{
// ---------- 2. หน้าแรก: การ์ดคดี แท็บซีซั่น โปสเตอร์ แถบหัว ----------
const hd=p=>p.evaluate(()=>({h:document.querySelector('h1').textContent,eb:(document.querySelector('h1 .eb')||{}).textContent||'',tt:(document.querySelector('h1 .tt')||{}).textContent||'',d:document.title,ep:document.documentElement.dataset.ep,sea:document.documentElement.dataset.sea,home:!document.querySelector('#home').hidden}));
const vis=(p,s)=>p.evaluate(s=>[...document.querySelectorAll(s)].filter(x=>x.getClientRects().length).map(x=>x.dataset.id||x.textContent),s);
for(const w of [320,360,420]){const p=await mk(w);await boot(p);
  ok(await p.evaluate(()=>CASE.id==='s1'),'ผู้เล่นใหม่เริ่มที่ s1');let h=await hd(p);ok(h.h==='คดีหอจันทร์แรม'&&h.d===h.h&&h.ep==='h1'&&!h.home,w+' แถบหัวหน้าแรก '+JSON.stringify(h));
  ok(await p.evaluate(()=>document.querySelector('#main button').dataset.a==='start'),w+' ปุ่มแรกคือเริ่ม');
  ok((await vis(p,'.tile')).join()==='s1,s2,s3,s4,s5,s6,s7,s8,s9,s10',w+' เห็นเฉพาะตอนของซีซั่น 1');
  await fits(p,'#main button',w+' หน้าแรก');await shot(p,'first_'+w);
  const y0=await p.evaluate(()=>{document.querySelector('.seas').scrollIntoView();return scrollY});await p.click('[data-a=sea][data-n="2"]');
  ok(Math.abs(await p.evaluate(()=>scrollY)-y0)<3,w+' สลับแท็บแล้วจอไม่กระโดด');
  ok((await vis(p,'.tile')).join()==='s11,s12,s13,s14,s15,s16'&&(await hd(p)).ep==='h2',w+' แท็บซีซั่น 2 เห็นเฉพาะตอนของซีซั่น 2');
  ok((await p.locator('#pane2').innerText()).includes('โดยไม่ต้องเล่นซีซั่น 1'),w+' ซีซั่น 2 บอกว่าเล่นได้เลย');await fits(p,'#main button',w+' หน้าแรก แท็บซีซั่น 2');await shot(p,'first_sea2_'+w);
  await p.click('#main [data-a=season][data-id=s11]');await p.waitForFunction(()=>CASE.id==='s11'&&CASE.C&&__game.S.phase==='intro',null,{timeout:8000}).catch(()=>{});
  ok(await p.evaluate(()=>CASE.id==='s11'&&__game.S.phase==='intro'&&!localStorage.getItem('dormcase2_ends')),w+' เปิด s11 ได้โดยไม่ต้องเล่น s1');
  h=await hd(p);ok(h.tt==='ที่นั่ง 44'&&h.eb==='ซีซั่น 2 · ตอนที่ 1'&&h.d.includes('คดีลานจันทน์')&&h.ep==='s11'&&h.sea==='2'&&h.home,w+' แถบหัวบอกซีซั่น ตอน และชื่อตอน '+JSON.stringify(h));
  ok(!(await p.locator('#main [data-a=season][data-id=s11]').count()),'หน้าเปิดคดีของ s11 ไม่มีปุ่มเปิดตัวเอง');await fits(p,'#main button',w+' หน้าเปิดคดี s11');await shot(p,'intro_s11_'+w);
// ---------- 3. กลับหน้าแรกจากปุ่มบนแถบหัว และสมุดจัดกลุ่มตามซีซั่น ----------
  for(const [cur,n] of [['s11',2],['s1',1]]){await boot(p,cur);await p.evaluate(()=>localStorage.setItem('dormcase_tut','1'));await p.click('#main [data-a=start]');await p.click('#home');
    const m=await p.evaluate(()=>({sel:document.querySelector('.seat[aria-selected=true]').dataset.n,t:document.querySelector('.hero').innerText,b:document.querySelector('#main button').dataset.a,now:[...document.querySelectorAll('.tnow')].map(x=>x.closest('.tile').dataset.id),
      ep:document.querySelector('.hero').dataset.ep}));
    ok(+m.sel===n&&m.b==='resume'&&m.t.includes('เล่นค้างไว้')&&m.now.join()===cur&&m.ep===cur,w+' หน้าแรกเปิดแท็บของตอนที่ค้าง ปุ่มแรกคือเล่นต่อ '+JSON.stringify(m));
    await inside(p,w+' หน้าแรก');if(cur==='s11')await shot(p,'menu_'+w);
    await p.click('#main [data-a=book]');
    const bk=await p.evaluate(()=>[...document.querySelectorAll('h3.sea')].map(x=>x.textContent));ok(bk.join('|')===[NLAST>37&&H8,NLAST>33&&H7,NLAST>29&&H6,NLAST>24&&H5,NLAST>20&&H4,H3,H2,H1].filter(Boolean).join('|'),w+' สมุดตอนจบจัดกลุ่ม '+bk);
    await inside(p,w+' สมุด');await p.click('#home');ok(await p.locator('.hero').count()===1,w+' ปุ่มทุกตอนออกจากสมุดได้')}
  await p.ctx.close()}
// ---------- 4. ท้ายตอน 10 และท้ายซีซั่น 2 ----------
for(const w of [320,360,420]){const p=await mk(w);
  const endAt=id=>p.evaluate(id=>{const S=__game.S;__game.hub=false;S.phase='end';S.end={id};__game.render()},id);
  await boot(p,'s10');
  for(const e of ['best','goat']){await endAt(e);
    const q=await p.evaluate(()=>({c:document.querySelector('#main .nextc.closing')?.textContent||'',l:(document.querySelector('#main .s2lead')?.textContent||'')+(document.querySelector('#main [data-s2]')?.textContent||''),nx:document.querySelectorAll('#main [data-next]').length,
      order:(document.querySelector('#main .nextc.closing')?.getBoundingClientRect().top||0)<(document.querySelector('#main .s2lead')?.getBoundingClientRect().top||0)}));
    ok(q.c.includes('ขอบคุณ')&&q.l.includes(H2)&&q.order&&!q.nx,w+' ตอน 10 ('+e+'): การ์ดขอบคุณแล้วการ์ดซีซั่น 2 '+JSON.stringify(q));
    await fits(p,'#main button',w+' ท้ายตอน 10')}
  await shot(p,'end_s10_'+w);
  await p.click('#main [data-s2]');await p.waitForFunction(()=>CASE.id==='s11'&&CASE.C,null,{timeout:8000}).catch(()=>{});
  ok(await p.evaluate(()=>CASE.id==='s11'),'ปุ่มท้ายตอน 10 เปิด s11');
  const last='s'+NLAST;// ตอนล่าสุดของทั้งเกม
  await boot(p,'s16');await endAt('best');const q2=await p.evaluate(()=>document.querySelector('#main').innerText);ok(q2.includes('ซีซั่น 3 · ตอนที่ 1')&&q2.includes('สายที่ 19')&&await p.locator('#main [data-s2]').getAttribute('data-id')==='s17',w+' ท้ายซีซั่น 2 ชวนไปซีซั่น 3');await fits(p,'#main button',w+' ท้าย s16');
  await boot(p,last);await endAt('best');
  const t=await p.evaluate(()=>({t:document.querySelector('#main').innerText,nx:document.querySelectorAll('#main [data-next],#main .s2lead,#main [data-s2]').length}));
  const cl=await p.evaluate(()=>CASE.closing&&CASE.closing.h);// ตอนปิดซีซั่นขึ้นการ์ดขอบคุณแทน และไม่พูดถึงตอนต่อไป
  ok((cl?t.t.includes(cl)&&!t.t.includes('กำลังเขียนอยู่'):t.t.includes('ตอนต่อไปกำลังเขียนอยู่'))&&!t.nx,w+' ท้ายตอนล่าสุด '+t.t.slice(-400));
  await fits(p,'#main button',w+' ท้าย s11');await shot(p,'end_'+last+'_'+w);await p.ctx.close()}
// ---------- 5. ทุกหน้าจอของเอนจินในทุกตอนของซีซั่น 2 ไม่มีคำของหอซีซั่น 1 ----------
const HOME=/^s2[56789]$/;// ตอนที่เกิดที่ซอยจันทร์แรมเอง พูดถึงหอกับป้าศรีได้ ไม่ต้องตรวจ
for(const EP of S2.filter(e=>!HOME.test(e))){const BAN=/^s(1[7-9]|[2-4]\d)$/.test(EP)?[...BAN0,'หอพัก','ผู้ดูแลหอ','พี่จุ๋ม','เด็กหอ','ในหอ','ผู้เช่า','หอของ']:BAN0;const p=await mk();const INIT=()=>{window.__noWelcome=1;window.__txt=[];const F=CanvasRenderingContext2D.prototype.fillText;CanvasRenderingContext2D.prototype.fillText=function(x,...a){if(this.canvas.width>=1000)window.__txt.push(x);return F.call(this,x,...a)}};
 await p.addInitScript(INIT);await boot(p,EP);let seen=0;
 // ข้อความที่คดีเขียนเอง (เช่นใบเช่าล็อกเกอร์ในหลักฐาน) ตัดออกก่อนตรวจ เพราะตรวจเฉพาะคำของเอนจิน
 const own=await p.evaluate(BAN=>{const o=new Set();(function w(x){if(typeof x==='string'){if(BAN.some(k=>x.includes(k)))o.add(x.replace(/<[^>]+>/g,''))}else if(x&&typeof x==='object')Object.values(x).forEach(w)})(CASE);return [...o].sort((a,b)=>b.length-a.length)},BAN);
 const scan=async tag=>{seen++;let t=await p.evaluate(()=>document.body.innerText+'\n'+document.title+'\n'+[...document.querySelectorAll('[aria-label],[alt]')].map(e=>e.getAttribute('aria-label')||e.alt).join(' ')+'\n'+window.__txt.join('\n'));
   for(const x of own)t=t.split(x).join(' ');
   if(EP==='s24')t=t.split('จันทร์แรม').join(' ');// การ์ดตอนต่อไปคือ s25 ซึ่งเกิดที่ซอยจันทร์แรม และ// ที่อยู่หลังรูปในตอนจบ ตั้งใจให้มี (SEASON4.md) แต่จอตัดบรรทัดจนไม่ตรงกับข้อความเต็มในคดี
   const hit=BAN.filter(w=>t.includes(w));ok(!hit.length,EP+' '+tag+' มีคำ '+hit+' · '+(hit.length?t.slice(Math.max(0,t.indexOf(hit[0])-40),t.indexOf(hit[0])+40):''))};
 const force=async(o,tag,tab)=>{await p.evaluate(([o,tab])=>{document.querySelector('#sheet [data-a=close]')?.click();Object.assign(__game.S,o);__game.render();if(tab)document.querySelector('[data-tab='+tab+']')?.click()},[o,tab]);await scan(tag)};
 await scan('intro');await p.click('[data-a=start]');await scan('tutorial 0');
 for(let i=1;i<8&&await p.locator('[data-a=tutnext]').count();i++){await p.click('[data-a=tutnext]');await scan('tutorial '+i)}
 await p.evaluate(()=>document.querySelector('[data-a=tutskip]')?.click());
 const nodes=await p.evaluate(()=>[...Object.keys(CASE.N),...__game.evIds()]);
 for(const k of nodes)await force({phase:'node',node:k,after:'play',day:4,slot:1,trust:50,money:1500,heat:20,cond:50},'node '+k).catch(e=>ok(false,'node '+k+' '+e.message.slice(0,80)));
 for(const day of [1,3,4,5,7])for(const tab of ['dorm','people','file'])await force({phase:'play',node:null,day,slot:0,trust:day>4?20:60,money:day>4?-50:2000,heat:day>4?70:10,cond:day>4?20:80},tab+' day'+day,tab);
 await force({phase:'play',node:null,day:4,slot:3},'night','dorm');
 await force({phase:'play',day:5,slot:0,money:3000,clues:await p.evaluate(()=>Object.keys(CASE.C)),flags:{}},'file full','file');
 for(const sel of ['[data-a=howto]','[data-s=snoop]','[data-s=threat]','[data-s=cam]','[data-s=chatlog]','[data-a=review]','[data-s=recap]','[data-s=ach]','[data-s=donate]'])for(const tab of ['dorm','people','file']){
   await force({phase:'play',day:5,slot:0,node:null},'before '+sel,tab);
   if(await p.locator('#main '+sel).count()){await p.evaluate(s=>document.querySelector('#main '+s).click(),sel);await scan('sheet '+sel);await p.evaluate(()=>document.querySelector('#sheet [data-a=close],[data-a=tutskip]')?.click())}}
 for(const e of await p.evaluate(()=>Object.keys(CASE.ENDS))){await force({phase:'end',end:{id:e},day:7},'end '+e);await p.evaluate(()=>{window.__txt=[];return __game.shareCard()});await scan('share '+e);await p.evaluate(()=>{window.__txt=[]})}
 ok(seen>60,EP+' ตรวจหน้าจอได้น้อยผิดปกติ '+seen);
// ---------- 6. เหตุการณ์ของคดีเอง และ K.words ทับได้ ----------
 const ev=await p.evaluate(()=>({own:CASE.ownEvents,ids:__game.evIds(),mine:(CASE.events||[]).map(e=>'r_'+e.id),ck:!!CASE.clock,shared:(window.DORM_EVENTS||[]).map(e=>'r_'+e.id)}));
 ok(ev.own&&(ev.ck||ev.ids.length>0)&&ev.ids.every(x=>ev.mine.includes(x)),EP+' ownEvents: มีแต่เหตุของคดี '+ev.ids.filter(x=>!ev.mine.includes(x)));
 ok(ev.shared.length>0,'events.js ยังโหลดตามปกติ');
 await p.evaluate(()=>{CASE.words={...CASE.words,soon:'คำทดสอบจากคดี'};const S=__game.S;__game.hub=false;S.phase='end';S.end={id:'best'};__game.render()});
 ok((await p.locator('#main').innerText()).includes('คำทดสอบจากคดี')===(EP==='s'+NLAST&&!await p.evaluate(()=>!!CASE.closing)),EP+' K.words ทับคำตั้งต้น (ข้อความตอนต่อไปขึ้นเฉพาะตอนล่าสุด)');
 await p.ctx.close()}
}
ok(!errs.length,'page errors '+errs.slice(0,5).join(' | '));
console.log(bad?`พลาด ${bad} จาก ${n}`:`ผ่านทั้งหมด ${n} ข้อ`);await b.close();process.exit(bad?1:0)})();
