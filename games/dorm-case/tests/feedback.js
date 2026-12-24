// node tests/feedback.js  (SHOTS=<โฟลเดอร์ภาพ> เก็บภาพ · STATS_HTML=<ไฟล์จาก tests/feedback_worker.js> ถ่ายภาพหน้าสถิติด้วย)
// ข้อความถึงทีมงาน (feedback.js): ปุ่มในเมนู แผ่นเปิดปิด หัวข้อเปลี่ยนคำแนะนำในช่องพิมพ์ เงื่อนไขปุ่มส่ง ตัวนับและเพดาน 600 บรรทัดแนบข้อมูลตอน 1 5 9 และหลังจบ
// รูปข้อมูลที่ส่ง (ไม่มี user agent เต็ม ไม่มีไอพี) หน้าขอบคุณ ส่งไม่สำเร็จข้อความยังอยู่ การ์ดให้คะแนนบนหน้าตอนจบตอนละครั้ง นอก workers.dev ปุ่มบอกว่าใช้ไม่ได้
// เปิดเกมผ่าน http ของตัวเองที่ 127.0.0.1?fbtest=1 แล้วดัก /api/fb ด้วย route (ไม่มีเซิร์ฟเวอร์จริง) ที่ความกว้าง 360 และ 420
const http=require('http'),fs=require('fs'),path=require('path');
const {chromium}=require('playwright');
const ROOT=path.join(__dirname,'..'),SHOTS=process.env.SHOTS||'';if(SHOTS)fs.mkdirSync(SHOTS,{recursive:true});
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.png':'image/png'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(new URL(q.url,'http://x').pathname);if(p==='/')p='/index.html';const f=path.join(ROOT,p);
  if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));const BASE='http://127.0.0.1:'+srv.address().port+'/index.html';
const b=await chromium.launch();const errs=[];let pass=0,fail=0;const ok=(c,m)=>{if(c)pass++;else{fail++;console.log('FAIL',m)}};
const AND='Mozilla/5.0 (Linux; Android 14; SM-A546E) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36 [FBAN/EMA;FBLC/th_TH;FBAV/400.0.0.1]';
const IOS='Mozilla/5.0 (iPhone; CPU iPhone OS 17_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Line/14.1.0';
// mode: ok | rate | net | big · got: ข้อมูลที่ส่งมาที่ /api/fb
let mode='ok';const got=[];
const mk=async(o={})=>{const ctx=await b.newContext({viewport:{width:o.w||360,height:o.h||640},userAgent:o.ua||AND});const p=await ctx.newPage();
  await p.addInitScript(()=>{window.__ev=[];window.dcStat=(e,d)=>window.__ev.push(e+':'+d)});p.on('pageerror',e=>errs.push(e.message));
  await ctx.route('**/api/fb',async r=>{got.push({body:r.request().postData(),headers:r.request().headers()});if(mode==='net')return r.abort();
    if(mode==='rate')return r.fulfill({status:429,contentType:'application/json',body:'{"ok":false,"why":"rate"}'});if(mode==='html')return r.fulfill({status:502,body:'<html>bad gateway</html>'});
    return r.fulfill({contentType:'application/json',body:'{"ok":true}'})});p.ctx=ctx;return p};
const shot=async(p,n,full)=>{if(SHOTS){await p.waitForTimeout(200);await p.screenshot({path:path.join(SHOTS,n+'.png'),fullPage:!!full})}};
const fresh=async(p,q='?fbtest=1',cur)=>{await p.goto(BASE+q);await p.evaluate(c=>{localStorage.clear();sessionStorage.clear();if(c)localStorage.setItem('dormcase_cur',c)},cur||null);await p.reload();
  await p.waitForFunction(()=>window.__game&&__game.S&&window.CASE&&CASE.C,null,{timeout:8000})};
// กดปุ่มของเกมแบบที่ไม่ได้อยู่บนจอตอนนี้ (เช่น เลือกตอนระหว่างเล่น): สร้างปุ่มชั่วคราวแล้วกด ตัวจัดการคลิกของเกมรับเหมือนปุ่มจริง
const tap=(p,ds)=>p.evaluate(ds=>{const x=document.createElement('button');Object.assign(x.dataset,ds);document.body.appendChild(x);x.click();x.remove()},ds);
const menu=p=>tap(p,{a:'menu'});
const open=async p=>{await p.click('#main [data-a=sheet][data-s=fb]');await p.waitForSelector('#sheet #fbx')};
const sendSt=p=>p.evaluate(()=>{const s=document.querySelector('#fbsend');return s?{dis:s.disabled,why:s.querySelector('small').textContent}:null});
const last=()=>JSON.parse(got[got.length-1].body);
const ev=p=>p.evaluate(()=>window.__ev);
const scrollSheet=(p,y)=>p.evaluate(y=>{const b=document.querySelector('.sheetbox');b.scrollTop=y==null?b.scrollHeight:y},y);
const CHIPS={like:'ตัวละคร คดี หักมุม',stuck:'ติดตอนไหน วันที่เท่าไร หาอะไรไม่เจอ',want:'อยากเล่นคดีแนวไหนต่อ',bug:'กดปุ่มไหนแล้วเป็นอย่างไร',ask:'ถ้าอยากได้คำตอบ',other:'อยากบอกอะไรทีมงาน'};

for(const W of [360,420]){const p=await mk({w:W,h:W===360?640:800});await fresh(p,'?fbtest=1','s1');const sx=W;
  // ---------- 1. เมนู: ปุ่มส่งข้อความต่อจากปุ่มกาแฟ ----------
  await menu(p);const mb=await p.evaluate(()=>{const x=document.querySelector('#main [data-s=fb]'),d=document.querySelector('#main [data-s=donate]');return x&&{t:x.innerText,dis:x.disabled,small:!!x.querySelector('small'),after:!!d&&d.compareDocumentPosition(x)===4}});
  ok(mb&&/^ส่งข้อความถึงทีมงาน/.test(mb.t)&&!mb.dis&&mb.small&&mb.after,W+' menu item after coffee: '+JSON.stringify(mb));
  await shot(p,'menu_'+sx);
  // ---------- 2. แผ่นว่าง ----------
  await open(p);const s0=await p.evaluate(()=>({h:document.querySelector('.sheetbox').getAttribute('aria-label'),chips:[...document.querySelectorAll('#fbx [data-fbt]')].map(x=>x.textContent),rates:[...document.querySelectorAll('#fbx [data-fbr]')].map(x=>x.textContent),
    ta:!!document.querySelector('#fbtext'),max:document.querySelector('#fbtext').maxLength,cmax:document.querySelector('#fbc').maxLength,ctx:document.querySelector('#fbctx').textContent,cnt:document.querySelector('#fbn').textContent,ph:document.querySelector('#fbtext').placeholder}));
  ok(s0.h==='ส่งข้อความถึงทีมงาน'&&s0.chips.join('|')==='ชอบ / ไม่ชอบตรงไหน|ติดอยู่ ไปต่อไม่ได้|อยากเล่นแนวไหนต่อ|เจอข้อผิดพลาด|ถามทีมงาน|อื่น ๆ','six topic chips '+JSON.stringify(s0.chips));
  ok(s0.rates.join('|')==='ไม่ชอบ|เฉย ๆ|ชอบ|ชอบมาก','four rating buttons');ok(s0.ta&&s0.max===600&&s0.cmax===80&&s0.cnt==='0/600','textarea 600, contact 80, counter 0/600');
  ok(s0.ctx.startsWith('แนบข้อมูล: ตอนที่ 1 ยังไม่เริ่ม'),'ctx line before start: '+s0.ctx);ok(/เลือกเรื่อง/.test(s0.ph),'placeholder asks for a topic first');
  let ss=await sendSt(p);ok(ss.dis&&/เลือกเรื่อง/.test(ss.why),'send disabled until a topic: '+JSON.stringify(ss));
  const noOverflow=await p.evaluate(()=>{const b=document.querySelector('.sheetbox');return [...b.querySelectorAll('*')].every(e=>{const r=e.getBoundingClientRect();return r.right<=innerWidth+1&&r.left>=-1})});ok(noOverflow,W+' nothing wider than the screen');
  await shot(p,'sheet_empty_'+sx);
  // ---------- 3. หัวข้อเปลี่ยนคำแนะนำ ----------
  for(const k of Object.keys(CHIPS)){const y0=await p.evaluate(()=>scrollY);await p.click(`#fbx [data-fbt=${k}]`);
    const r=await p.evaluate(()=>({ph:document.querySelector('#fbtext').placeholder,on:[...document.querySelectorAll('#fbx [data-fbt].on')].map(x=>x.dataset.fbt),open:!!document.querySelector('#sheet.on #fbx'),y:scrollY}));
    ok(r.ph.includes(CHIPS[k])&&r.on.join()===k&&r.open&&r.y===y0,k+': placeholder '+r.ph+' on='+r.on);if(W===360||k==='stuck')await shot(p,'chip_'+k+'_'+sx)}
  // ---------- 4. เงื่อนไขปุ่มส่ง ----------
  await p.click('#fbx [data-fbt=stuck]');ss=await sendSt(p);ok(ss.dis&&/3 ตัวอักษร/.test(ss.why),'topic only: disabled, asks for 3 chars or rating');
  await p.fill('#fbtext','ab');ok((await sendSt(p)).dis,'2 chars: disabled');await p.fill('#fbtext','  a  b \n ');ok((await sendSt(p)).dis,'2 non-space chars with spaces: disabled');
  await p.fill('#fbtext','abc');ok(!(await sendSt(p)).dis,'3 chars: enabled');await p.fill('#fbtext','');ok((await sendSt(p)).dis,'cleared: disabled');
  await p.click('#fbx [data-fbr="2"]');ok(!(await sendSt(p)).dis,'rating only: enabled');ok(await p.evaluate(()=>document.querySelector('#fbx [data-fbr="2"]').classList.contains('on')),'rating highlighted');
  await p.click('#fbx [data-fbr="2"]');ok((await sendSt(p)).dis&&await p.locator('#fbx .fbr.on').count()===0,'tap again clears rating: disabled');
  // ---------- 5. ตัวนับและเพดาน ----------
  await p.fill('#fbtext','ติดวันที่ 3');ok(await p.textContent('#fbn')==='11/600','counter counts chars');
  await p.fill('#fbtext','ก'.repeat(700));ok(await p.evaluate(()=>document.querySelector('#fbtext').value.length)===600&&await p.textContent('#fbn')==='600/600','700 chars capped at 600');
  await p.fill('#fbc','x'.repeat(120));ok(await p.evaluate(()=>document.querySelector('#fbc').value.length)===80,'contact capped at 80');
  // ปิดแล้วเปิดใหม่ ร่างยังอยู่
  await p.click('#sheet .sheethead [data-a=close]');ok(await p.locator('#sheet.on').count()===0,'sheet closes');await open(p);
  ok(await p.evaluate(()=>document.querySelector('#fbtext').value.length===600&&document.querySelector('[data-fbt=stuck]').classList.contains('on')),'draft kept after close and reopen');
  await p.click('#sheet .sheetbg',{position:{x:20,y:20}});ok(await p.locator('#sheet.on').count()===0,'tap outside closes');
  // ---------- 6. ส่งสำเร็จ: รูปข้อมูล หน้าขอบคุณ ----------
  await p.evaluate(()=>{const S=__game.S;S.phase='play';S.day=3});await open(p);
  await p.click('#fbx [data-fbt=want]');await p.fill('#fbtext','อยากเล่นคดีผีในหอ\nแล้วอยากให้ป้ามีบทเยอะขึ้น');await p.click('#fbx [data-fbr="4"]');await p.fill('#fbc','line: @tester');
  ok((await p.textContent('#fbctx')).startsWith('แนบข้อมูล: ตอนที่ 1 วันที่ 3'),'ctx line s1 day 3: '+await p.textContent('#fbctx'));
  await shot(p,'sheet_filled_'+sx);await scrollSheet(p);await shot(p,'sheet_filled_bottom_'+sx);
  mode='ok';const n0=got.length;await p.click('#fbsend');await p.waitForSelector('#fbx.sent',{timeout:5000}).catch(()=>{});
  ok(got.length===n0+1,'one request');const pl=last(),ua=await p.evaluate(()=>navigator.userAgent),uid=await p.evaluate(()=>localStorage.getItem('dormcase_uid'));
  ok(Object.keys(pl).sort().join()==='app,c,day,dev,done,end,ends,ep,go,hr,r,sw,t,u,v,x','payload keys '+Object.keys(pl).sort().join());
  ok(pl.t==='want'&&pl.r===4&&pl.x==='อยากเล่นคดีผีในหอ\nแล้วอยากให้ป้ามีบทเยอะขึ้น'&&pl.c==='line: @tester'&&pl.ep==='s1'&&pl.day===3&&pl.hr===0&&pl.go===1&&pl.done===0&&pl.end===''&&Array.isArray(pl.ends)&&pl.v===1,'payload values '+JSON.stringify(pl));
  ok(pl.u===uid&&uid.length>=8,'uid is dormcase_uid');ok(pl.dev==='android'&&pl.app==='facebook'&&pl.sw===W,'device class android, app facebook, screen width '+pl.sw);
  const raw=got[got.length-1].body;ok(!raw.includes(ua)&&!/Mozilla|AppleWebKit|SM-A546E|Chrome\//.test(raw),'no full user agent in body');ok(!/127\.0\.0\.1|\bip\b/i.test(raw),'no ip in body');
  ok(got[got.length-1].headers['content-type']==='application/json','json content type');
  const th=await p.evaluate(()=>document.querySelector('#fbx.sent')&&document.querySelector('#fbx.sent').innerText);ok(th&&th.includes('ขอบคุณครับ ทีมงานได้รับข้อความแล้ว')&&th.includes('ตอบกลับ'),'thank-you state (mentions reply when contact given)');
  ok((await ev(p)).includes('fb:want'),'dcStat fb:want counted');await shot(p,'sheet_sent_'+sx);
  // เปิดใหม่หลังส่ง: แผ่นว่างใหม่
  await p.click('#sheet .sheethead [data-a=close]');await open(p);ok(await p.evaluate(()=>document.querySelector('#fbtext').value===''&&!document.querySelector('#fbx .on')),'reopen after sending starts empty');
  // ---------- 7. ส่งไม่สำเร็จ: ข้อความยังอยู่ ----------
  await p.click('#fbx [data-fbt=bug]');await p.fill('#fbtext','ปุ่มกดไม่ได้ตอนเปิดแผนที่');
  for(const [m,re] of [['rate',/ส่งถี่ไป/],['net',/ส่งไม่สำเร็จ/],['html',/ส่งไม่สำเร็จ/]]){mode=m;await p.click('#fbsend');await p.waitForFunction(()=>{const x=document.querySelector('#fbmsg');return x&&x.textContent},null,{timeout:14000}).catch(()=>{});
    const r=await p.evaluate(()=>({m:document.querySelector('#fbmsg').textContent,t:document.querySelector('#fbtext').value,sent:!!document.querySelector('#fbx.sent'),dis:document.querySelector('#fbsend').disabled,on:document.querySelector('[data-fbt=bug]').classList.contains('on')}));
    ok(re.test(r.m)&&r.t==='ปุ่มกดไม่ได้ตอนเปิดแผนที่'&&!r.sent&&!r.dis&&r.on,m+': plain message, text and topic kept, can retry '+JSON.stringify(r));if(m==='rate')await shot(p,'sheet_fail_rate_'+sx);if(m==='net')await shot(p,'sheet_fail_net_'+sx)}
  await p.ctx.setOffline(true);const nOff=got.length;await p.click('#fbsend');await p.waitForTimeout(200);
  ok(/ไม่ได้ต่อเน็ต/.test(await p.textContent('#fbmsg'))&&got.length===nOff&&await p.inputValue('#fbtext')==='ปุ่มกดไม่ได้ตอนเปิดแผนที่','offline: says so, no request, text kept');await p.ctx.setOffline(false);
  await p.fill('#fbtext','ปุ่มกดไม่ได้ตอนเปิดแผนที่ (ลองใหม่)');ok(await p.evaluate(()=>!document.querySelector('#fbmsg')||!document.querySelector('#fbmsg').textContent),'typing clears the error');
  mode='ok';await p.click('#fbsend');await p.waitForSelector('#fbx.sent',{timeout:5000}).catch(()=>{});ok(await p.locator('#fbx.sent').count()===1&&last().t==='bug','retry succeeds');
  await p.click('#sheet .sheethead [data-a=close]');
  // ---------- 8. บรรทัดแนบข้อมูล ตอน 1 5 9 4(นาฬิกา) และหลังจบ ----------
  for(const [ep,day,want] of [['s1',5,'แนบข้อมูล: ตอนที่ 1 วันที่ 5'],['s5',4,'แนบข้อมูล: ตอนที่ 5 วันที่ 4'],['s4',30,'แนบข้อมูล: ตอนที่ 4 ชั่วโมงที่ 30'],['s9',7,'แนบข้อมูล: ตอนที่ 9 วันที่ 7']]){
    if(ep!=='s1'){await menu(p);await p.click(`#main [data-a=season][data-id=${ep}]`);await p.waitForFunction(ep=>CASE.id===ep&&CASE.C,ep,{timeout:8000})}
    await p.evaluate(day=>{const S=__game.S;S.phase='play';if(CASE.clock)S.hr=day;else S.day=day;__game.render()},day);
    await tap(p,{a:'sheet',s:'fb'});await p.waitForSelector('#sheet #fbx');const t=await p.textContent('#fbctx');ok(t.startsWith(want),ep+' ctx: '+t);
    const c=await p.evaluate(()=>FB.ctx());ok(c.ep===ep&&(ep==='s4'?c.hr===day&&c.day===0:c.day===day&&c.hr===0),ep+' payload ctx '+JSON.stringify(c));
    if(W===360&&ep==='s9')await shot(p,'sheet_ctx_s9_'+sx);await p.click('#sheet .sheethead [data-a=close]')}
  // หลังจบ: ตอน 9 จบแบบ reach (ตอนจบที่เคยได้มาจาก <save>_ends)
  await p.evaluate(()=>{localStorage.setItem(CASE.save+'_ends',JSON.stringify(['quiet','reach']));const S=__game.S;__game.hub=false;S.phase='end';S.end={id:'reach'};S.day=7;__game.render()});
  // ---------- 9. การ์ดให้คะแนนบนหน้าตอนจบ ----------
  const ord=await p.evaluate(()=>{const q=s=>{const e=document.querySelector('#main '+s);return e?e.getBoundingClientRect().top+scrollY:-1};return {coffee:q('[data-s=donate]'),card:q('.fbend'),book:q('[data-a=book]'),share:q('[data-a=share]')}});
  ok(ord.card>ord.coffee&&ord.coffee>ord.share&&ord.book>ord.card,'rating card after coffee, before the rest '+JSON.stringify(ord));
  ok(await p.evaluate(()=>document.querySelector('.fbend h2').textContent==='ตอนนี้เป็นยังไงบ้าง'&&document.querySelectorAll('.fbend [data-fbe]').length===4),'card title and four buttons');
  await p.evaluate(()=>document.querySelector('.fbend').scrollIntoView({block:'center'}));await shot(p,'end_card_before_'+sx);
  // ส่งไม่สำเร็จก่อน: การ์ดยังอยู่ แตะใหม่ได้
  mode='net';await p.click('.fbend [data-fbe="3"]');await p.waitForFunction(()=>/ส่งไม่สำเร็จ/.test(document.querySelector('.fbend .fbmsg')?.textContent||''),null,{timeout:14000}).catch(()=>{});
  ok(await p.evaluate(()=>/แตะอีกครั้ง/.test(document.querySelector('.fbend .fbmsg').textContent)&&[...document.querySelectorAll('.fbend [data-fbe]')].every(b=>!b.disabled)&&!JSON.parse(localStorage.getItem('dormcase_fbr')||'{}').s9),'end card failure: message, buttons usable, not marked');
  mode='ok';const y1=await p.evaluate(()=>scrollY);await p.click('.fbend [data-fbe="3"]');await p.waitForSelector('.fbend.done',{timeout:5000}).catch(()=>{});
  const er=last();ok(er.t==='rating'&&er.r===3&&er.x===''&&er.c===''&&er.ep==='s9'&&er.done===1&&er.end==='reach'&&er.day===7&&er.ends.join()==='quiet,reach','rating-only payload after ending '+JSON.stringify(er));
  ok(await p.evaluate(()=>document.querySelector('.fbend.done h2').textContent==='ขอบคุณครับ อยากเล่าเพิ่มไหม'&&document.querySelector('.fbend.done').innerText.includes('ชอบ')&&JSON.parse(localStorage.getItem('dormcase_fbr')).s9===3),'card turns into thanks, stored once for s9');
  ok(Math.abs(await p.evaluate(()=>scrollY)-y1)<2,'tapping a rating does not jump the page');ok((await ev(p)).includes('fb:rating'),'dcStat fb:rating');
  await shot(p,'end_card_after_'+sx);
  await p.click('.fbend [data-a=sheet][data-s=fb]');await p.waitForSelector('#sheet #fbx');
  const pre=await p.evaluate(()=>({on:[...document.querySelectorAll('#fbx [data-fbr].on')].map(x=>x.dataset.fbr),ctx:document.querySelector('#fbctx').textContent}));
  ok(pre.on.join()==='3','full sheet pre-filled with rating 3');ok(pre.ctx.startsWith('แนบข้อมูล: ตอนที่ 9 วันที่ 7 · จบแล้ว: '+await p.evaluate(()=>CASE.ENDS.reach[0])),'ctx after ending names the ending: '+pre.ctx);
  await shot(p,'sheet_from_end_'+sx);await p.click('#sheet .sheethead [data-a=close]');
  // ตอนละครั้ง: โหลดหน้าใหม่ จบ s9 อีกรอบไม่ถามอีก ตอนอื่นยังถาม
  await p.reload();await p.waitForFunction(()=>window.__game&&__game.S&&CASE.id==='s9'&&CASE.C);await p.evaluate(()=>{const S=__game.S;__game.hub=false;S.phase='end';S.end={id:'best'};__game.render()});
  ok(await p.locator('#main .fbend').count()===0,'s9 not asked again on this device');
  await menu(p);await p.click('#main [data-a=season][data-id=s5]');await p.waitForFunction(()=>CASE.id==='s5'&&CASE.C);
  await p.evaluate(()=>{const S=__game.S;__game.hub=false;S.phase='end';S.end={id:'reach'};__game.render()});ok(await p.locator('#main .fbend:not(.done)').count()===1,'s5 still asks');
  await p.ctx.close()}
console.log('ok  (1-9) เมนู แผ่น หัวข้อ ปุ่มส่ง ตัวนับ ข้อมูลที่ส่ง ขอบคุณ ส่งไม่สำเร็จ แนบข้อมูลตอน 1 4 5 9 การ์ดตอนจบ ที่ 360 และ 420');

// ---------- 10. นอกลิงก์เกม: ปุ่มบอกว่าใช้ไม่ได้ ไม่มีการ์ด ไม่ส่งอะไร ----------
for(const q of ['','?nostat=1']){const p=await mk({w:360,h:640,ua:IOS});await fresh(p,q,'s1');const n0=got.length;
  ok(await p.evaluate(()=>FB.on===false),'FB off on plain 127.0.0.1'+q);await menu(p);
  const mb=await p.evaluate(()=>{const x=document.querySelector('#main [data-fboff]');return x&&{dis:x.disabled,t:x.innerText}});ok(mb&&mb.dis&&/ใช้ได้เมื่อเปิดเกมจากลิงก์ dorm-case/.test(mb.t),'menu item explains it works only on the game link '+JSON.stringify(mb));
  if(!q)await shot(p,'menu_off_360');
  await p.evaluate(()=>{const S=__game.S;__game.hub=false;S.phase='end';S.end={id:'reach'};__game.render()});ok(await p.locator('#main .fbend').count()===0,'no ending card off-link');
  ok(await p.evaluate(()=>{try{return /ลิงก์/.test(FB.body({kind:'fb'}))}catch(e){return false}}),'sheet body off-link explains, does not throw');ok(got.length===n0,'nothing sent off-link');await p.ctx.close()}
{const p=await mk({w:360,h:640,ua:IOS});await fresh(p,'?fbtest=1&nostat=1','s1');ok(await p.evaluate(()=>FB.on===true),'?nostat=1 does not disable feedback');
 await menu(p);await open(p);await p.click('#fbx [data-fbt=ask]');await p.fill('#fbtext','ตอนที่ 10 มาเมื่อไร');mode='ok';await p.click('#fbsend');await p.waitForSelector('#fbx.sent').catch(()=>{});
 const pl=last();ok(pl.dev==='ios'&&pl.app==='line'&&pl.t==='ask'&&!('r' in pl),'iOS LINE device class, no rating key when none '+JSON.stringify({dev:pl.dev,app:pl.app,r:pl.r}));
 ok(await p.evaluate(()=>{const th=document.querySelector('#fbx.sent').innerText;return !th.includes('ตอบกลับทาง')}),'no reply promise without contact');await p.ctx.close()}
{const p=await mk({w:360,h:640,ua:'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36'});await fresh(p,'?fbtest=1','s1');
 ok(await p.evaluate(()=>{const c=FB.ctx();return c.dev==='desktop'&&c.app===''}),'desktop class');
 const p2=await mk({w:360,h:640,ua:'Mozilla/5.0 (iPhone; CPU iPhone OS 17_2 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 [FBAN/MessengerForiOS;FBAV/450.0]'});await fresh(p2,'?fbtest=1','s1');
 ok(await p2.evaluate(()=>{const c=FB.ctx();return c.dev==='ios'&&c.app==='messenger'}),'Messenger detected');await p.ctx.close();await p2.ctx.close()}
console.log('ok  (10) นอกลิงก์เกม ปุ่มบอกว่าใช้ไม่ได้ ไม่มีการ์ด ไม่ส่ง · ?nostat=1 ไม่ปิด · ชนิดเครื่อง');

// ---------- 11. บนลิงก์ workers.dev จริง: เปิดเองโดยไม่ต้อง fbtest และ stats.js นับ fb ----------
{const c=await b.newContext({viewport:{width:360,height:640},userAgent:AND});const q=await c.newPage();q.on('pageerror',e=>errs.push(e.message));const hits=[],fbs=[];
 await c.route('**/*',async r=>{const u=new URL(r.request().url());if(u.hostname!=='dorm-case.test.workers.dev')return r.abort();
   if(u.pathname==='/api/hit'){hits.push(JSON.parse(r.request().postData()));return r.fulfill({body:'ok'})}if(u.pathname==='/api/fb'){fbs.push(JSON.parse(r.request().postData()));return r.fulfill({contentType:'application/json',body:'{"ok":true}'})}
   let f=path.join(ROOT,u.pathname==='/'?'index.html':u.pathname);if(!fs.existsSync(f))return r.fulfill({status:404,body:''});return r.fulfill({body:fs.readFileSync(f),contentType:TYPES[path.extname(f)]||'application/octet-stream'})});
 for(const qs of ['','?nostat=1']){hits.length=0;fbs.length=0;await q.goto('https://dorm-case.test.workers.dev/'+qs);await q.evaluate(()=>{localStorage.clear();sessionStorage.clear()});await q.reload();await q.waitForFunction(()=>window.__game&&__game.S&&window.FB);
  ok(await q.evaluate(()=>FB.on),'on workers.dev'+qs);await tap(q,{a:'menu'});await q.click('#main [data-s=fb]');await q.click('#fbx [data-fbt=stuck]');await q.fill('#fbtext','หาตู้เซฟไม่เจอ');await q.click('#fbsend');
  await q.waitForSelector('#fbx.sent').catch(()=>{});await q.waitForTimeout(300);ok(fbs.length===1&&fbs[0].t==='stuck','sent to /api/fb'+qs);
  const uid=await q.evaluate(()=>localStorage.getItem('dormcase_uid'));ok(fbs[0].u===uid,'same uid as stats.js'+qs);
  if(qs)ok(hits.length===0,'?nostat=1: no /api/hit at all');else ok(hits.some(h=>h.e==='fb'&&h.d==='stuck'&&h.u===uid),'stats.js counts fb:stuck '+JSON.stringify(hits.map(h=>h.e+':'+h.d)))}
 await c.close()}
console.log('ok  (11) บน workers.dev ใช้ได้เอง stats.js นับ fb · ?nostat=1 ส่งข้อความได้แต่ไม่นับ');

if(SHOTS&&process.env.STATS_HTML&&fs.existsSync(process.env.STATS_HTML)){for(const w of [360,420]){const s=await mk({w,h:800});await s.goto('file://'+process.env.STATS_HTML+'#fb');
  await s.evaluate(()=>document.getElementById('fb').scrollIntoView());await shot(s,'stats_fb_'+w);
  await s.screenshot({path:path.join(SHOTS,'stats_full_'+w+'.png'),fullPage:true});await s.ctx.close()}}
console.log('errors',errs.slice(0,5),'pass',pass,'fail',fail);await b.close();srv.close();process.exit(fail||errs.length?1:0)})()
