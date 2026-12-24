// node tests/funnel.js  (SHOTS=<โฟลเดอร์ภาพ> เก็บภาพ)  หน้าแรกกดเริ่มได้ในหนึ่งแตะ หน้าเล่นต่อ หน้าตอนจบมีการ์ดตอนต่อไป เล่นอีกรอบ แชร์ ปุ่มเลี้ยงกาแฟ
// เปิดเกมผ่าน http ของตัวเองเหมือนลิงก์จริง ไม่ใช้ INPAGE ของ lib.js เพราะต้องเห็นหน้า "เล่นต่อ" และวิธีเล่นเหมือนผู้เล่นจริง
const http=require('http'),fs=require('fs'),path=require('path');
const {chromium}=require('playwright');
const ROOT=path.join(__dirname,'..'),SHOTS=process.env.SHOTS||'';
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.png':'image/png'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(new URL(q.url,'http://x').pathname);if(p==='/')p='/index.html';const f=path.join(ROOT,p);
  if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));const BASE='http://127.0.0.1:'+srv.address().port+'/index.html';
const b=await chromium.launch();const errs=[];let pass=0,fail=0;const ok=(c,m)=>{if(c)pass++;else{fail++;console.log('FAIL',m)}};
const FB='Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36 [FBAN/EMA;FBLC/th_TH;FBAV/400.0]';
// สถิติ: stats.js ไม่ทำงานนอก workers.dev จึงจดเหตุที่เอนจินส่งผ่าน window.dcStat ไว้ใน __ev
const mk=async(o={})=>{const ctx=await b.newContext({viewport:{width:o.w||360,height:o.h||640},userAgent:o.ua});const p=await ctx.newPage();
  await p.addInitScript(()=>{window.__ev=[];window.dcStat=(e,d)=>window.__ev.push(e+':'+d)});p.on('pageerror',e=>errs.push(e.message));p.ctx=ctx;return p};
const shot=async(p,n,full)=>{if(SHOTS){await p.waitForTimeout(250);await p.screenshot({path:path.join(SHOTS,n+'.png'),fullPage:!!full})}};
const fresh=async(p,q='',cur)=>{await p.goto(BASE+q);await p.evaluate(c=>{localStorage.clear();sessionStorage.clear();if(c)localStorage.setItem('dormcase_cur',c)},cur||null);await p.reload();
  await p.waitForFunction(()=>window.__game&&__game.S&&window.CASE&&CASE.C,null,{timeout:8000})};
const inView=(p,sel)=>p.evaluate(s=>{const e=document.querySelector(s);if(!e)return {ok:false,why:'missing'};const r=e.getBoundingClientRect();return {ok:r.top>=0&&r.bottom<=innerHeight&&r.width>0,bottom:Math.round(r.bottom),h:innerHeight}},sel);
const firstBtn=p=>p.evaluate(()=>{const x=document.querySelector('#main button');return x&&x.dataset.a});
const ev=p=>p.evaluate(()=>window.__ev);

// ---------- 1. หน้าแรก: ผู้เล่นใหม่และผู้เล่นที่กลับมา ปุ่มหลักอยู่ในจอแรก กดครั้งเดียวเข้าเกม ----------
for(const [w,h] of [[360,640],[390,844],[420,780]]){const p=await mk({w,h,ua:FB});await fresh(p);
  const v=await inView(p,'[data-a=start]');ok(v.ok,`${w}x${h} new: start above fold ${JSON.stringify(v)}`);
  ok(await firstBtn(p)==='start','new: start is the first button in main');ok(await p.locator('#stats .stat').count()===0,'new: stat bar hidden before start');
  const iab=await p.evaluate(()=>{const t=document.querySelector('.iab'),s=document.querySelector('[data-a=start]');return t?t.getBoundingClientRect().top>=s.getBoundingClientRect().bottom:null});
  ok(iab===true,'in-app tip present and below the start button: '+iab);
  await p.click('.hero [data-a=season]');ok((await p.locator('#main').innerText()).includes(await p.evaluate(()=>CASE.intro[1].slice(0,20)))&&(await inView(p,'[data-a=start]')).ok,'cover page: full intro and the start button in view');await p.click('#home');ok(await p.locator('#home').isHidden()&&await p.locator('.hero [data-a=start]').count()===1,'home button returns to the first page');
  if(w!==390)await shot(p,`first_new_${w}`);
  await p.click('[data-a=start]');ok(await p.evaluate(()=>__game.S.phase)!=='intro','one tap starts the game');
  ok(await p.evaluate(()=>__game.S.node)==='op1'&&await p.locator('#tut').count()===0,'the story opens first');for(let i=0;i<3;i++)await p.locator('[data-a=pick]').first().click();ok(await p.locator('#tut.one .tutbox').count()===1,'one tip offered after the opening');await p.click('[data-a=tutskip]');
  ok((await ev(p)).includes('first:s1'),'stat first sent');
  await p.reload();await p.waitForFunction(()=>window.__game&&__game.S);
  const r=await inView(p,'[data-a=resume]');ok(r.ok,`${w}x${h} returning: resume above fold ${JSON.stringify(r)}`);ok(await firstBtn(p)==='resume','returning: resume first');
  ok((await p.locator('#main').innerText()).includes('วันที่ 1 จาก 7'),'returning: says where the save is');
  if(w!==390)await shot(p,`first_returning_${w}`);
  await p.click('[data-a=resume]');ok(await p.evaluate(()=>__game.S.phase==='play'&&document.querySelector('nav').style.display!=='none'&&!!document.querySelector('[data-tab=dorm]')),'resume returns to the game');
  ok((await ev(p)).includes('first:r.s1'),'stat first (resume) sent');await p.ctx.close()}
console.log('ok  (1) หน้าแรกกดเริ่มได้ในจอแรก 360x640 390x844 420x780 ผู้เล่นใหม่และผู้เล่นที่กลับมา');

// ---------- 2. หน้าตอนจบ: การ์ดตอนต่อไป เล่นอีกรอบ แชร์ กาแฟ ตามลำดับ ----------
const p=await mk({w:360,h:640});
const endAt=(id)=>p.evaluate(id=>{const S=__game.S;__game.hub=false;S.phase='end';S.end={id};__game.render()},id);
const order=()=>p.evaluate(()=>{const q=s=>{const e=document.querySelector('#main '+s);return e?e.getBoundingClientRect().top+scrollY:-1};
  return {verdict:q('.verdict'),next:q('.nextc'),nextBtn:q('[data-next]'),replay:q('[data-a=restart]'),share:q('[data-a=share]'),coffee:q('[data-s=donate]'),book:q('[data-a=book]')}});
await fresh(p,'','s1');
for(const [id,good] of [['reach',0],['goat',0],['best',1]]){await endAt(id);const o=await order();
  ok(o.next>o.verdict&&o.nextBtn>o.next,id+': next card after verdict '+JSON.stringify(o));
  ok(await p.evaluate(()=>document.querySelector('.nextc').innerText.includes(CASES.s2.title)&&document.querySelector('.nextc').innerText.includes(CASES.s2.blurb.slice(0,15))),id+': next card shows s2 title and blurb');
  ok(o.share>o.nextBtn&&o.coffee>o.share&&o.book>o.coffee,id+': share then coffee then the rest');
  if(!good)ok(o.replay>o.nextBtn&&o.replay<o.share,id+': replay right after next, before share');else ok(o.replay>o.coffee,'best: replay moved to the rest');
  if(!good)ok(await p.evaluate(()=>document.querySelector('#main').innerText.includes(CASE.hintEnd)),id+': hint about what was missing kept');
  ok(await p.locator('#main [data-s=donate]').count()===1,id+': coffee button present');
  ok(await p.evaluate(()=>[...document.querySelectorAll('#main button')].every(x=>x.querySelector('small'))),id+': every ending button states its effect');
  await shot(p,'end_s1_'+id+'_360',1)}
await p.setViewportSize({width:420,height:800});await endAt('best');await shot(p,'end_s1_best_420',1);await endAt('reach');await shot(p,'end_s1_reach_420',1);await p.setViewportSize({width:360,height:640});
await p.click('[data-next][data-id=s2]');await p.waitForFunction(()=>CASE.id==='s2'&&CASE.C&&__game.S.phase==='intro',null,{timeout:8000}).catch(()=>{});
ok(await p.evaluate(()=>CASE.id==='s2'&&__game.S.phase==='intro'),'next button loads s2 (lazy) and shows its first screen');
ok((await ev(p)).includes('next:s2'),'stat next sent');ok((await inView(p,'[data-a=start]')).ok,'s2 start above fold');
console.log('ok  (2) ตอนจบ s1 ทุกแบบมีการ์ดตอนต่อไป เล่นอีกรอบ แชร์ กาแฟ ตามลำดับ ปุ่มไปตอน 2 โหลดได้');

// ---------- 3. ตอน 7 ชี้ไปตอน 8 · ตอน 8 ชี้ไปตอน 9 · ตอน 9 ชี้ไปตอน 10 · ตอน 10 (จบเรื่องหลัก): การ์ดขอบคุณ ตอนพิเศษกำลังเขียน ปุ่มกาแฟในการ์ด · ทุกตอนเปิดเล่นได้ ----------
await fresh(p,'','s7');
for(const id of ['goat','best']){await endAt(id);const o=await order();
  ok(await p.evaluate(()=>document.querySelector('.nextc')&&document.querySelector('.nextc').innerText.includes(CASES.s8.title)),'s7 '+id+': next card shows s8');
  ok(await p.locator('#main [data-next][data-id=s8]').count()===1&&o.nextBtn>o.next,'s7 '+id+': next button opens s8 '+JSON.stringify(o));
  await shot(p,'end_s7_'+id+'_360',1)}
await p.click('[data-next][data-id=s8]');await p.waitForFunction(()=>CASE.id==='s8'&&CASE.C&&__game.S.phase==='intro',null,{timeout:8000}).catch(()=>{});
ok(await p.evaluate(()=>CASE.id==='s8'&&__game.S.phase==='intro'),'s7 next button loads s8 (lazy) and shows its first screen');
for(const id of ['goat','best']){await endAt(id);const o=await order();
  ok(await p.evaluate(()=>document.querySelector('.nextc')&&document.querySelector('.nextc').innerText.includes(CASES.s9.title)),'s8 '+id+': next card shows s9');
  ok(await p.locator('#main [data-next][data-id=s9]').count()===1&&o.nextBtn>o.next,'s8 '+id+': next button opens s9 '+JSON.stringify(o));
  await shot(p,'end_s8_'+id+'_360',1)}
await p.click('[data-next][data-id=s9]');await p.waitForFunction(()=>CASE.id==='s9'&&CASE.C&&__game.S.phase==='intro',null,{timeout:8000}).catch(()=>{});
ok(await p.evaluate(()=>CASE.id==='s9'&&__game.S.phase==='intro'),'s8 next button loads s9 (lazy) and shows its first screen');
for(const id of ['goat','best']){await endAt(id);const o=await order();
  ok(await p.evaluate(()=>document.querySelector('.nextc')&&document.querySelector('.nextc').innerText.includes(CASES.s10.title)),'s9 '+id+': next card shows s10');
  ok(await p.locator('#main [data-next][data-id=s10]').count()===1&&o.nextBtn>o.next,'s9 '+id+': next button opens s10 '+JSON.stringify(o));
  await shot(p,'end_s9_'+id+'_360',1)}
await p.click('[data-next][data-id=s10]');await p.waitForFunction(()=>CASE.id==='s10'&&CASE.C&&__game.S.phase==='intro',null,{timeout:8000}).catch(()=>{});
ok(await p.evaluate(()=>CASE.id==='s10'&&__game.S.phase==='intro'),'s9 next button loads s10 (lazy) and shows its first screen');
// ตอนที่ 10 จบเรื่องหลัก: การ์ดขอบคุณ บอกว่าตอนพิเศษกำลังเขียน มีปุ่มเลี้ยงกาแฟในการ์ด ไม่มีปุ่มไปตอนที่ยังไม่มี
for(const id of ['goat','best','alone']){await endAt(id);const t=await p.locator('#main .nextc').innerText().catch(()=>'');
  ok(t.includes('ขอบคุณ')&&t.includes('ตอนพิเศษ')&&t.includes('กำลังเขียน')&&t.includes('กาแฟ'),'s10 '+id+': closing card thanks, says side stories are being written, mentions coffee: '+t.slice(0,80));
  ok(await p.locator('#main .nextc.closing [data-s=donate]').count()===1&&await p.locator('#main [data-s=donate]').count()===1,'s10 '+id+': exactly one coffee button, inside the closing card');
  ok(await p.locator('#main [data-next]').count()===0,'s10: no dead next button');const o=await order();ok(o.share>o.next&&o.next>o.verdict,'s10: verdict, closing card, share order '+JSON.stringify(o));
  await shot(p,'end_s10_'+id+'_360',1)}
await p.setViewportSize({width:420,height:800});await endAt('best');await shot(p,'end_s10_best_420',1);await p.setViewportSize({width:360,height:640});
await p.evaluate(()=>document.querySelector('#main [data-a=menu]').click());
ok(await p.evaluate(()=>Object.keys(CASES).every(id=>document.querySelector(`[data-a=season][data-id=${id}]`))),'menu: every episode opens (no locks)');
ok(!/ตอนพิเศษ|ปลดล็อก|ผู้สนับสนุน/.test(await p.locator('#main').innerText()),'menu: no supporter text');
await shot(p,'menu_360',1);await p.setViewportSize({width:420,height:800});await shot(p,'menu_420',1);await p.setViewportSize({width:360,height:640});
console.log('ok  (3) ตอน 7 ชี้ไปตอน 8 · ตอน 8 ชี้ไปตอน 9 · ตอน 9 ชี้ไปตอน 10 · ตอน 10 การ์ดขอบคุณพร้อมปุ่มกาแฟ · เมนูเปิดได้ทุกตอน');

// ---------- 4. ปุ่มเลี้ยงกาแฟ: เมนูและหน้าตอนจบ แผ่นคิวอาร์ ลิงก์บันทึกรูป บอกที่กด ----------
{await p.click('#main [data-a=sheet][data-s=donate][data-w=menu]');ok(await p.locator('#sheet .donate[data-w=menu] img').count()===1&&await p.locator('#sheet .donate a[download]').count()===1,'menu coffee: QR and save link, place=menu');
 await shot(p,'coffee_menu_360');await p.click('#sheet .sheethead [data-a=close]');
 await fresh(p,'','s1');await endAt('reach');const line=await p.evaluate(()=>document.querySelector('[data-s=donate]').closest('.btns').previousElementSibling.innerText);
 ok(/เลี้ยงกาแฟ/.test(line)&&!/(ขอร้อง|ช่วยหน่อย|ใจร้าย|เสียใจ)/.test(line),'ending coffee line fits, no begging: '+line);
 await p.click('#main [data-a=sheet][data-s=donate][data-w=end]');ok(await p.locator('#sheet .donate[data-w=end] img').count()===1,'ending coffee sheet, place=end');
 await shot(p,'coffee_end_360');await p.setViewportSize({width:420,height:800});await shot(p,'coffee_end_420');await p.setViewportSize({width:360,height:640});
 // stats.js นับแยกที่: จำลองลิงก์ workers.dev ด้วยการรัน stats.js ใหม่ในหน้านี้โดยสลับ hostname ไม่ได้ จึงตรวจเฉพาะว่าป้ายที่ stats.js อ่านมีอยู่จริง (ดู build_worker สำหรับฝั่งนับ)
 ok(await p.evaluate(()=>document.querySelector('#sheet .donate').dataset.w==='end'&&document.querySelector('#main [data-s=donate]').dataset.w==='end'),'place markers present for stats.js');}
console.log('ok  (4) ปุ่มเลี้ยงกาแฟ ในเมนูและหน้าตอนจบ แผ่นคิวอาร์มีลิงก์บันทึกรูป บรรทัดนำไม่ขอร้อง');

// ---------- 5. stats.js บนลิงก์จริง: ส่ง first next day don แยกที่ (ดักคำขอ /api/hit) ----------
{const c=await b.newContext({viewport:{width:360,height:640}});const q=await c.newPage();q.on('pageerror',e=>errs.push(e.message));const got=[];
 await c.route('**/*',async r=>{const u=new URL(r.request().url());if(u.hostname!=='dorm-case.test.workers.dev')return r.abort();if(u.pathname==='/api/hit'){got.push(JSON.parse(r.request().postData()));return r.fulfill({body:'ok'})}
   let f=path.join(ROOT,u.pathname==='/'?'index.html':u.pathname);if(!fs.existsSync(f))return r.fulfill({status:404,body:''});return r.fulfill({body:fs.readFileSync(f),contentType:TYPES[path.extname(f)]||'application/octet-stream'})});
 await q.goto('https://dorm-case.test.workers.dev/');await q.evaluate(()=>{localStorage.clear();sessionStorage.clear()});await q.reload();await q.waitForFunction(()=>window.__game&&__game.S&&window.dcStat);
 await q.click('[data-a=start]');await q.evaluate(()=>document.querySelector('[data-a=tutskip]')?.click());
 await q.evaluate(()=>{const S=__game.S;S.day=3});await q.waitForTimeout(3300);
 await q.evaluate(()=>{const S=__game.S;__game.hub=false;S.phase='end';S.end={id:'reach'};__game.render()});await q.click('#main [data-s=donate]');await q.evaluate(()=>{const a=document.querySelector('#sheet .donate a');a.addEventListener('click',e=>e.preventDefault());a.click()});/* ไม่ดาวน์โหลดจริง (ดาวน์โหลดไม่ผ่าน route) */await q.click('#sheet .sheethead [data-a=close]');
 await q.waitForTimeout(3300);await q.click('[data-next][data-id=s2]');await q.waitForTimeout(500);
 const ks=got.map(x=>x.e+':'+x.d);for(const k of ['visit:direct','first:s1','start:s1','day:s1.2','day:s1.3','end:s1.reach','don:open.end','don:save.end','next:s2'])ok(ks.includes(k),'stats.js sends '+k+' · got '+ks.join(','));
 ok(ks.filter(k=>k==='day:s1.3').length===1,'day sent once per session');ok(got.every(x=>Object.keys(x).sort().join()==='d,e,n,u'),'payload is only u,e,d,n');await c.close()}
console.log('ok  (5) stats.js ส่ง first start day end don(ที่กด) next ครั้งเดียวต่อรอบเปิดหน้า');

if(SHOTS&&process.env.STATS_HTML){const s=await mk({w:360,h:640});await s.goto('file://'+process.env.STATS_HTML);await shot(s,'stats_360',1);await s.setViewportSize({width:420,height:800});await shot(s,'stats_420',1);await s.ctx.close()}
console.log('errors',errs.slice(0,5),'pass',pass,'fail',fail);await b.close();srv.close();process.exit(fail||errs.length?1:0)})()
