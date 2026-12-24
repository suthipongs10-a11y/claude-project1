// node tests/group.js  (SHOTS=<โฟลเดอร์ภาพ> เก็บภาพ · STATS_HTML=<ไฟล์จาก tests/feedback_worker.js> ถ่ายส่วนกลุ่มคนเล่นของหน้าสถิติด้วย)
// กลุ่มคนเล่น (group.js): ปิดสนิทเมื่อ window.GROUP เป็น null ค่าผิด หรือไม่ใช่ https · หนึ่งกลุ่มและสองกลุ่ม (เฟซบุ๊ก + โอเพนแชตไลน์):
// การ์ดตอนจบดีต่อจากการ์ดตอนต่อไป ตอนจบอื่นต่อจากการ์ดให้คะแนน · หน้าขอบคุณหลัง ชอบ/ชอบมาก เท่านั้น (หน้าละครั้ง) · การ์ดปิดเรื่องตอน 10 · แผ่นในเมนู
// บรรทัดเงียบหลังกดเข้ากลุ่ม · ปุ่มคัดลอกลิงก์ไลน์ · ลิงก์ target/rel · สถิติ grp ที่.ชนิด · ไม่มีอะไรบนหน้าแรก · ที่ 360 และ 420
// เปลี่ยนค่า window.GROUP ด้วยการดัก config.js (ไฟล์จริงไม่ถูกแก้) เปิดเกมผ่าน http ของตัวเองที่ 127.0.0.1?fbtest=1 และดัก /api/fb
const http=require('http'),fs=require('fs'),path=require('path');
const {chromium}=require('playwright');
const ROOT=path.join(__dirname,'..'),SHOTS=process.env.SHOTS||'';if(SHOTS)fs.mkdirSync(SHOTS,{recursive:true});
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.png':'image/png'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(new URL(q.url,'http://x').pathname);if(p==='/')p='/index.html';const f=path.join(ROOT,p);
  if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
const CONFIG=fs.readFileSync(path.join(ROOT,'config.js'),'utf8');
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));const BASE='http://127.0.0.1:'+srv.address().port+'/index.html';
const b=await chromium.launch();const errs=[];let pass=0,fail=0;const ok=(c,m)=>{if(c)pass++;else{fail++;console.log('FAIL',m)}};
ok(/^window\.GROUP=.*;$/m.test(CONFIG),'config.js has one window.GROUP line');
const CONFIG0=CONFIG.replace(/^window\.GROUP=.*;$/m,'window.GROUP=null;');
const AND='Mozilla/5.0 (Linux; Android 14; SM-A546E) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36 [FBAN/EMA;FBLC/th_TH;FBAV/400.0.0.1]';
const FBG={url:'https://www.facebook.com/groups/chanraem.test',kind:'facebook',name:'กลุ่มคนอ่านคดีจันทร์แรม'};
const LNG={url:'https://line.me/ti/g2/TESTCODE123',kind:'line',name:'กลุ่มคนอ่านคดีจันทร์แรม'};
const ONE=FBG,TWO=[FBG,LNG];
// cfg: ค่าที่ใส่แทน window.GROUP=null (ข้อความ JS ดิบ หรือค่าที่แปลงเป็น JSON)
const mk=async(o={})=>{const ctx=await b.newContext({viewport:{width:o.w||360,height:o.h||640},userAgent:o.ua||AND});const p=await ctx.newPage();
  await p.addInitScript(()=>{window.__ev=[];window.dcStat=(e,d)=>window.__ev.push(e+':'+d)});p.on('pageerror',e=>errs.push(e.message));
  const js=o.raw!=null?o.raw:o.cfg===undefined?null:'window.GROUP='+JSON.stringify(o.cfg)+';';
  await ctx.route('**/config.js',r=>r.fulfill({contentType:'text/javascript; charset=utf-8',body:js==null?CONFIG0:CONFIG0.replace(/^window\.GROUP=null;$/m,js)}));
  await ctx.route('**/api/fb',r=>r.fulfill({contentType:'application/json',body:'{"ok":true}'}));
  await ctx.route(/^https:\/\/(www\.facebook\.com|line\.me)\//,r=>r.fulfill({contentType:'text/html',body:'<title>group</title>group'}));
  p.ctx=ctx;return p};
const shot=async(p,n,full)=>{if(SHOTS){await p.waitForTimeout(200);await p.screenshot({path:path.join(SHOTS,n+'.png'),fullPage:!!full})}};
const fresh=async(p,q='?fbtest=1',cur)=>{await p.goto(BASE+q);await p.evaluate(c=>{localStorage.clear();sessionStorage.clear();if(c)localStorage.setItem('dormcase_cur',c)},cur||null);await p.reload();
  await p.waitForFunction(()=>window.__game&&__game.S&&window.CASE&&CASE.C,null,{timeout:8000})};
const tap=(p,ds)=>p.evaluate(ds=>{const x=document.createElement('button');Object.assign(x.dataset,ds);document.body.appendChild(x);x.click();x.remove()},ds);
const goEp=async(p,id)=>{await tap(p,{a:'season',id});await p.waitForFunction(id=>CASE.id===id&&CASE.C,id,{timeout:8000})};
const endAt=(p,id)=>p.evaluate(id=>{const S=__game.S;__game.hub=false;S.phase='end';S.end={id};__game.render()},id);
const ev=p=>p.evaluate(()=>window.__ev);
const links=(p,sc='#main')=>p.evaluate(sc=>[...document.querySelectorAll(sc+' a[data-grp]')].map(a=>({href:a.href,t:a.target,rel:a.rel,w:a.dataset.w,txt:a.innerText.replace(/\s+/g,' ').trim()})),sc);
const grpAny=(p,sc='#main')=>p.evaluate(sc=>!!document.querySelector(sc+' [data-grp],'+sc+' [data-grpcopy],'+sc+' [data-s=grp],'+sc+' .grpend,'+sc+' .grpq,'+sc+' .grprate,'+sc+' .grpclose')||/กลุ่มคนเล่น|เข้ากลุ่ม|โอเพนแชต/.test(document.querySelector(sc).innerText),sc);
const top=(p,s)=>p.evaluate(s=>{const e=document.querySelector('#main '+s);return e?Math.round(e.getBoundingClientRect().top+scrollY):-1},s);
// ลิงก์กลุ่มเปิดแท็บใหม่จริง: กันไว้ก่อนในชั้นฟองอากาศ (ตัวจัดการของ group.js ทำงานในชั้นจับไปแล้ว) เว้นแต่ต้องการเปิดจริง
const noNav=p=>p.evaluate(()=>{if(window.__nn)return;window.__nn=1;document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('a[data-grp]')&&!window.__realOpen)e.preventDefault()})});
const noWide=p=>p.evaluate(()=>[...document.querySelectorAll('#main *,#sheet .sheetbox *')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&(r.right>innerWidth+1||r.left<-1)}).map(e=>e.className||e.tagName).slice(0,3));

// ---------- 1. ปิดสนิท: null ค่าผิด ไม่ใช่ https ----------
const OFF=[['null',{}],['http',{cfg:{url:'http://www.facebook.com/groups/x',kind:'facebook'}}],['javascript',{cfg:{url:'javascript:alert(1)',kind:'facebook'}}],
  ['ftp+empty',{cfg:[{url:'ftp://x.example/g'},{}]}],['string',{cfg:'https://www.facebook.com/groups/x'}],['bad url',{cfg:{url:'not a url',kind:'line'}}],['https://',{cfg:{url:'https://',kind:'line'}}],
  ['number',{cfg:42}],['empty array',{cfg:[]}],['url not string',{cfg:{url:['https://a.example'],kind:'other'}}],['throws',{raw:"Object.defineProperty(window,'GROUP',{get(){throw new Error('x')}});"}]];
for(const [n,o] of OFF){const p=await mk({...o,w:360,h:640});await fresh(p,'?fbtest=1','s1');
  ok(await p.evaluate(()=>window.GRP&&GRP.on===false&&GRP.list.length===0),n+': GRP.on false');
  ok(!(await grpAny(p)),n+': nothing on the first screen');await tap(p,{a:'menu'});ok(!(await grpAny(p)),n+': nothing in the menu');
  await goEp(p,'s1');for(const e of ['best','empty']){await endAt(p,e);ok(!(await grpAny(p)),n+': nothing on ending '+e)}
  await p.click('.fbend [data-fbe="4"]');await p.waitForSelector('.fbend.done').catch(()=>{});ok(!(await grpAny(p)),n+': nothing after rating ชอบมาก');
  if(n==='null'||n==='http'){await goEp(p,'s10');await endAt(p,'best');ok(await p.locator('#main .nextc.closing').count()===1&&!(await grpAny(p)),n+': ep10 closing card without group');}
  ok(await p.evaluate(()=>GRP.endCard('top')+GRP.endCard('low')+GRP.closeHtml()+GRP.menuBtn()+GRP.body()+GRP.rateHtml('s1')==='')&&await p.evaluate(()=>GRP.afterRate('s1',4))===false,n+': every hook returns empty');
  ok(!(await ev(p)).some(x=>x.startsWith('grp:')),n+': no grp stat');await p.ctx.close()}
console.log('ok  (1) ปิดสนิทเมื่อ GROUP เป็น null ค่าผิด ไม่ใช่ https หรืออ่านแล้วพัง ('+OFF.length+' แบบ)');

// ---------- 2. ตรวจค่า: ไม่เกินสองกลุ่ม ชนิดไม่รู้จักเป็น other ชื่อหนีอักขระ ----------
{const p=await mk({w:360,h:640,cfg:[{url:'http://bad.example/x',kind:'line'},{url:' https://chat.example/g/1 ',kind:'discord',name:'<b>x</b>"'},LNG,FBG]});await fresh(p,'?fbtest=1','s1');
 const L=await p.evaluate(()=>GRP.list);ok(L.length===2&&L[0].url==='https://chat.example/g/1'&&L[0].kind==='other'&&L[1].kind==='line','skips non-https, max two, unknown kind becomes other '+JSON.stringify(L));
 await tap(p,{a:'menu'});await p.click('#main [data-s=grp]');await p.waitForSelector('#sheet #grpx');
 const t=await p.evaluate(()=>({h:document.querySelector('#sheet .grpname').innerHTML,b:[...document.querySelectorAll('#sheet a[data-grp]')].map(a=>a.firstChild.textContent)}));
 ok(t.h.includes('&lt;b&gt;x&lt;/b&gt;"')&&!t.h.includes('<b>x</b>'),'group name escaped: '+t.h);ok(t.b.join('|')==='เข้ากลุ่ม|เข้าโอเพนแชตไลน์','labels by kind: '+t.b.join('|'));await p.ctx.close()}
console.log('ok  (2) ตรวจค่า ไม่เกินสองกลุ่ม ชนิดไม่รู้จัก ชื่อหนีอักขระ');

// ---------- 3. เปิดใช้: หนึ่งกลุ่ม (เฟซบุ๊ก) และสองกลุ่ม (เฟซบุ๊ก + ไลน์) ที่ 360 และ 420 ----------
for(const [cn,cfg] of [['one',ONE],['two',TWO]])for(const W of [360,420]){const N=[].concat(cfg).length,KS=[].concat(cfg).map(g=>g.kind),tag=cn+'_'+W;
  const p=await mk({w:W,h:W===360?640:800,cfg});await fresh(p,'?fbtest=1','s1');await noNav(p);
  ok(await p.evaluate(()=>GRP.on)===true,tag+': on');
  // หน้าแรกและระหว่างเล่น: ไม่มีอะไร
  ok(await p.evaluate(()=>!document.querySelector('.hero [data-s=grp],.hero [data-grp]')&&[...document.querySelectorAll('#main [data-s=grp]')].every(x=>x.closest('.tools')&&x.getBoundingClientRect().top>innerHeight)),tag+': nothing on the first screen');await p.evaluate(()=>{__game.hub=false;__game.S.phase='play';__game.S.day=2;__game.render()});ok(!(await grpAny(p)),tag+': nothing while playing');
  const lab=k=>({facebook:'เข้ากลุ่มเฟซบุ๊ก',line:'เข้าโอเพนแชตไลน์',other:'เข้ากลุ่ม'})[k];
  const checkLinks=(L,w,m)=>{ok(L.length===N&&L.every((x,i)=>x.href===[].concat(cfg)[i].url&&x.t==='_blank'&&/\bnoopener\b/.test(x.rel)&&x.w===w&&x.txt.startsWith(lab(KS[i]))),tag+' '+m+': '+N+' link(s), target _blank, rel noopener, where='+w+' '+JSON.stringify(L))};
  // ---- เมนู ----
  await tap(p,{a:'menu'});const mb=await p.evaluate(()=>{const x=document.querySelector('#main [data-s=grp]'),f=document.querySelector('#main [data-s=fb]');return x&&{t:x.innerText,small:!!x.querySelector('small'),after:!!f&&f.compareDocumentPosition(x)===4}});
  ok(mb&&/^กลุ่มคนเล่น/.test(mb.t)&&mb.small&&mb.after,tag+': menu item กลุ่มคนเล่น after the feedback button '+JSON.stringify(mb));
  await p.click('#main [data-s=grp]');await p.waitForSelector('#sheet #grpx');
  ok(await p.evaluate(()=>document.querySelector('.sheetbox').getAttribute('aria-label')==='กลุ่มคนเล่น'&&/ข่าวตอนใหม่ โหวตเรื่องที่อยากเล่น คุยคดีกับคนเล่นด้วยกัน/.test(document.querySelector('#grpx').innerText)),tag+': sheet title and what the group is for');
  checkLinks(await links(p,'#sheet'),'menu','menu sheet');
  const hasLine=KS.includes('line');ok((await p.locator('#sheet [data-grpcopy]').count())===(hasLine?1:0)&&(await p.locator('#sheet .grphelp').count())===(hasLine?1:0),tag+': copy button and help line only for line kind');
  if(hasLine)ok(/ถ้าเปิดไม่ขึ้น กดค้างที่ปุ่มแล้วคัดลอกลิงก์ไปเปิดในไลน์/.test(await p.textContent('#sheet .grphelp')),tag+': line help text');
  ok((await noWide(p)).length===0,tag+': menu sheet fits '+JSON.stringify(await noWide(p)));
  await shot(p,'menu_sheet_'+tag);
  if(hasLine){await p.ctx.grantPermissions(['clipboard-read','clipboard-write'],{origin:new URL(BASE).origin});const y0=await p.evaluate(()=>scrollY);
    await p.click('#sheet [data-grpcopy]');await p.waitForFunction(()=>/คัดลอก/.test(document.querySelector('#sheet [data-grpcopy] small').textContent)&&document.querySelector('#sheet [data-grpcopy] small').textContent!=='ไว้วางเปิดในไลน์',null,{timeout:3000}).catch(()=>{});
    const c=await p.evaluate(async()=>({s:document.querySelector('#sheet [data-grpcopy] small').textContent,clip:await navigator.clipboard.readText().catch(()=>'?'),open:!!document.querySelector('#sheet.on #grpx'),y:scrollY}));
    ok(c.s==='คัดลอกแล้ว'&&c.clip===LNG.url&&c.open&&c.y===y0,tag+': copy puts the OpenChat link on the clipboard, says คัดลอกแล้ว, sheet stays '+JSON.stringify(c));
    ok((await ev(p)).includes('grp:menu.copy'),tag+': stat grp menu.copy');await shot(p,'menu_copied_'+tag);
    // ไม่มี clipboard API: ใช้ execCommand แทน
    await p.click('#sheet .sheethead [data-a=close]');await p.click('#main [data-s=grp]');await p.evaluate(()=>{Object.defineProperty(navigator,'clipboard',{value:undefined,configurable:true})});
    await p.click('#sheet [data-grpcopy]');await p.waitForTimeout(150);const s2=await p.textContent('#sheet [data-grpcopy] small');
    ok(s2==='คัดลอกแล้ว'||s2==='คัดลอกไม่ได้ ลิงก์คือ '+LNG.url,tag+': fallback without clipboard API: '+s2)}
  await p.click('#sheet .sheethead [data-a=close]');
  // ---- ตอนจบดี: การ์ดต่อจากการ์ดตอนต่อไป ก่อนแชร์และเล่นอีกรอบ ----
  await goEp(p,'s1');await endAt(p,'best');
  const og={next:await top(p,'.nextc'),nb:await top(p,'[data-next]'),card:await top(p,'.grpend[data-grpslot=top]'),share:await top(p,'[data-a=share]'),replay:await top(p,'[data-a=restart]'),fb:await top(p,'.fbend')};
  ok(og.card>og.nb&&og.nb>og.next&&og.card<og.share&&og.card<og.replay&&og.card<og.fb,tag+': good ending: card right after next card, before share/replay/rating '+JSON.stringify(og));
  ok(await p.evaluate(()=>{const n=document.querySelector('#main [data-next]').closest('.btns');return n.nextElementSibling===document.querySelector('#main .grpend')}),tag+': good ending card is the next element after the next-episode button');
  ok(await p.evaluate(()=>document.querySelector('.grpend h2').textContent.startsWith('อยากรู้ก่อนใครว่าตอน')&&/ข่าวตอนใหม่ โหวตเรื่องที่อยากเล่น คุยคดีกับคนเล่นด้วยกัน/.test(document.querySelector('.grpend').innerText)),tag+': card title and line');
  checkLinks(await links(p),'end','good ending');ok(await p.locator('#main [data-grpslot=low]').count()===0,tag+': good ending has no lower card');
  ok(await p.evaluate(()=>[...document.querySelectorAll('#main button:not([data-fbe]),#main a[data-grp]')].every(x=>x.querySelector('small'))),tag+': every ending button and group link states its effect (rating buttons excepted)');
  ok((await noWide(p)).length===0,tag+': good ending fits');
  await p.evaluate(()=>document.querySelector('#main .grpend').scrollIntoView({block:'center'}));await shot(p,'end_good_'+tag);
  // ชอบมาก บนตอนจบดี: การ์ดด้านบนอยู่แล้ว หน้าขอบคุณไม่ชวนซ้ำ
  await p.click('.fbend [data-fbe="4"]');await p.waitForSelector('.fbend.done').catch(()=>{});
  ok(await p.locator('#main .grprate').count()===0&&(await links(p)).length===N&&await p.locator('#main .grpend[data-grpslot=top]').count()===1,tag+': good ending + ชอบมาก: still offered once (top card), no repeat in thanks');
  // ---- ตอนจบอื่น: การ์ดต่อจากการ์ดให้คะแนน ----
  await goEp(p,'s2');await endAt(p,'empty');
  const ob={coffee:await top(p,'[data-s=donate]'),fb:await top(p,'.fbend'),card:await top(p,'.grpend[data-grpslot=low]'),book:await top(p,'[data-a=book]'),replay:await top(p,'[data-a=restart]'),next:await top(p,'[data-next]')};
  ok(ob.card>ob.fb&&ob.fb>ob.coffee&&ob.card<ob.book&&ob.card>ob.replay&&ob.card>ob.next,tag+': other ending: card after rating card, before book '+JSON.stringify(ob));
  ok(await p.evaluate(()=>{let n=document.querySelector('#main .fbend').nextElementSibling;if(n&&n.classList.contains('lbend'))n=n.nextElementSibling;return n===document.querySelector('#main .grpend')}),tag+': lower card directly after the rating card (or after the leaderboard card that follows it)');
  ok(await p.locator('#main [data-grpslot=top]').count()===0,tag+': no top card on other ending');checkLinks(await links(p),'end','other ending');
  await p.evaluate(()=>document.querySelector('#main .grpend').scrollIntoView({block:'center'}));await shot(p,'end_bad_'+tag);
  // ชอบ: หน้าขอบคุณชวนเข้ากลุ่ม การ์ดด้านล่างรวมเข้าไป ยังครั้งเดียว จอไม่กระโดด
  await p.evaluate(()=>document.querySelector('#main .fbend').scrollIntoView({block:'center'}));const y1=await p.evaluate(()=>scrollY);
  await p.click('.fbend [data-fbe="3"]');await p.waitForSelector('.fbend.done').catch(()=>{});
  ok(await p.locator('#main .fbend.done .grprate').count()===1&&await p.locator('#main [data-grpslot=low]').count()===0,tag+': ชอบ: thanks offers the group, lower card merged into it');
  checkLinks(await links(p),'rate','rating follow-up');ok(Math.abs(await p.evaluate(()=>scrollY)-y1)<2,tag+': page does not jump');
  if(KS.includes('line'))ok(await p.locator('#main .grprate [data-grpcopy]').count()===1,tag+': copy button in rating follow-up');
  await shot(p,'rate_followup_'+tag);
  await p.evaluate(()=>__game.render());ok((await links(p)).length===N&&await p.locator('#main .grprate').count()===1&&await p.locator('#main [data-grpslot=low]').count()===0,tag+': redraw keeps one offer');
  // เฉย ๆ และ ไม่ชอบ: ไม่ชวนในหน้าขอบคุณ การ์ดด้านล่างยังอยู่
  for(const [epi,r] of [['s3',2],['s4',1]]){await goEp(p,epi);await endAt(p,'empty');await p.click(`.fbend [data-fbe="${r}"]`);await p.waitForSelector('.fbend.done').catch(()=>{});
    ok(await p.locator('#main .grprate').count()===0&&await p.locator('#main .grpend[data-grpslot=low]').count()===1&&(await links(p)).length===N,tag+' '+epi+': rating '+r+' does not offer in thanks, lower card stays')}
  // เล่นตอนเดิมจบอีกรอบ (ในหน้าเดิม): ตอนจบดีไม่ได้ชวนซ้ำจากหน้าขอบคุณรอบก่อน
  await goEp(p,'s2');await endAt(p,'best');ok((await links(p)).length===N&&await p.locator('#main .grprate').count()===0,tag+': s2 again with a good ending: offered once');
  // ---- ตอน 10: ปุ่มกลุ่มในการ์ดปิดเรื่องต่อจากปุ่มกาแฟ ไม่มีการ์ดแยก ----
  for(const e of ['best','alone']){await goEp(p,'s10');await endAt(p,e);
    const c=await p.evaluate(()=>{const cl=document.querySelector('#main .nextc.closing'),d=cl&&cl.querySelector('[data-s=donate]'),g=cl&&cl.querySelector('a[data-grp]');return {cl:!!cl,after:!!(d&&g&&d.compareDocumentPosition(g)===4),end:document.querySelectorAll('#main .grpend').length}});
    ok(c.cl&&c.after&&c.end===0,tag+' s10 '+e+': group button inside the closing card after coffee, no separate card '+JSON.stringify(c));checkLinks(await links(p),'close','s10 '+e);
    ok(await p.locator('#main [data-s=donate]').count()===1,tag+' s10: still exactly one coffee button');
    if(e==='best'){await p.evaluate(()=>document.querySelector('#main .nextc.closing .grpclose').scrollIntoView({block:'end'}));await shot(p,'close_s10_'+tag);
      await p.click('.fbend [data-fbe="4"]');await p.waitForSelector('.fbend.done').catch(()=>{});ok(await p.locator('#main .grprate').count()===0&&(await links(p)).length===N,tag+' s10 + ชอบมาก: not repeated')}}
  // ---- สถิติ: กดลิงก์แต่ละที่ ----
  const n0=(await ev(p)).length;await p.click('#main .nextc.closing a[data-grp="0"]');
  await goEp(p,'s5');await endAt(p,'empty');await p.click('#main a[data-w=end][data-grp="'+(N-1)+'"]');
  await p.click('.fbend [data-fbe="3"]');await p.waitForSelector('.fbend.done').catch(()=>{});await p.click('#main .fbend.done a[data-w=rate][data-grp="0"]');
  await tap(p,{a:'menu'});await p.click('#main [data-s=grp]');await p.click('#sheet a[data-grp="'+(N-1)+'"]');
  const hits=(await ev(p)).slice(n0).filter(x=>x.startsWith('grp:'));const want=['grp:close.'+KS[0],'grp:end.'+KS[N-1],'grp:rate.'+KS[0],'grp:menu.'+KS[N-1]];
  ok(JSON.stringify(hits)===JSON.stringify(want),tag+': stat details '+JSON.stringify(hits)+' want '+JSON.stringify(want));
  const J=await p.evaluate(()=>JSON.parse(localStorage.getItem('dormcase_grp')));ok(J&&Array.isArray(J.k)&&J.k.length>=1&&J.t>0,tag+': join remembered in dormcase_grp '+JSON.stringify(J));
  await p.click('#sheet .sheethead [data-a=close]');
  // เปิดแท็บใหม่จริง (ครั้งเดียว): หน้าใหม่ไปที่ลิงก์กลุ่ม ไม่มี opener
  await p.click('#main [data-s=grp]');await p.evaluate(()=>{window.__realOpen=1});
  const [pop]=await Promise.all([p.ctx.waitForEvent('page',{timeout:5000}),p.click('#sheet a[data-grp="0"]')]);await pop.waitForLoadState().catch(()=>{});
  ok(pop.url()===[].concat(cfg)[0].url&&await pop.evaluate(()=>window.opener===null),tag+': link opens the group in a new tab without opener '+pop.url());await pop.close();await p.evaluate(()=>{window.__realOpen=0});
  await p.click('#sheet .sheethead [data-a=close]');
  // ---- กดเข้ากลุ่มแล้ว: บรรทัดเงียบ ลิงก์ยังกดได้ ----
  for(const [epi,e,good] of [['s6','best',1],['s7','empty',0]]){await goEp(p,epi);await endAt(p,e);
    const q=await p.evaluate(()=>{const x=document.querySelector('#main .grpq');return {q:x&&x.innerText.replace(/\s+/g,' '),slot:x&&x.dataset.grpslot,card:document.querySelectorAll('#main .grpend').length}});
    ok(q.q&&q.q.startsWith('อยู่ในกลุ่มแล้ว ขอบคุณครับ')&&q.card===0&&q.slot===(good?'top':'low'),tag+' '+epi+' '+e+': joined: one quiet line, no card '+JSON.stringify(q));
    const L=await links(p);ok(L.length===N&&L.every(x=>x.w==='end'&&x.t==='_blank'&&/noopener/.test(x.rel)),tag+': quiet line keeps the link(s)');
    if(good){ok(await p.evaluate(()=>document.querySelector('#main [data-next]').closest('.btns').nextElementSibling===document.querySelector('#main .grpq')),tag+': quiet line keeps the top position');
      await p.evaluate(()=>document.querySelector('#main .grpq').scrollIntoView({block:'center'}));await shot(p,'joined_good_'+tag)}
    else{await p.click('.fbend [data-fbe="4"]');await p.waitForSelector('.fbend.done').catch(()=>{});
      ok(await p.evaluate(()=>!!document.querySelector('#main .fbend.done .grpq')&&!document.querySelector('#main .grprate')&&document.querySelectorAll('#main .grpq').length===1),tag+': joined + ชอบมาก: quiet line in thanks, once');await shot(p,'joined_rate_'+tag)}}
  await goEp(p,'s10');await endAt(p,'best');ok(await p.evaluate(()=>!!document.querySelector('#main .nextc.closing .grpq')&&document.querySelectorAll('#main a[data-grp]').length===document.querySelectorAll('#main .nextc.closing a[data-grp]').length),tag+': joined: closing card quiet line');
  if(W===360&&cn==='two'){await p.evaluate(()=>document.querySelector('#main .nextc.closing .grpq').scrollIntoView({block:'center'}));await shot(p,'joined_close_'+tag)}
  await tap(p,{a:'menu'});await p.click('#main [data-s=grp]');ok(await p.evaluate(()=>!!document.querySelector('#sheet .grpnote')&&document.querySelectorAll('#sheet a.act[data-grp]').length===document.querySelectorAll('#sheet a[data-grp]').length),tag+': joined: menu sheet stays full with a note');
  await shot(p,'joined_menu_'+tag);await p.ctx.close()}
console.log('ok  (3) หนึ่งกลุ่มและสองกลุ่ม ที่ 360 และ 420: เมนู แผ่น คัดลอก ตอนจบดี ตอนจบอื่น หลังให้คะแนน ตอน 10 สถิติ แท็บใหม่ บรรทัดเงียบ');

// ---------- 4. นอกลิงก์เกม (ไม่มีการ์ดให้คะแนน): การ์ดตอนจบอื่นต่อจากปุ่มกาแฟ ----------
{const p=await mk({w:360,h:640,cfg:TWO});await fresh(p,'','s1');ok(await p.evaluate(()=>FB.on===false&&GRP.on===true),'feedback off, group on');
 await endAt(p,'empty');ok(await p.evaluate(()=>{const c=document.querySelector('#main .grpend[data-grpslot=low]'),d=document.querySelector('#main [data-s=donate]');return !!c&&d.compareDocumentPosition(c)===4&&!document.querySelector('.fbend')}),'without rating card: lower card after coffee');await p.ctx.close()}
console.log('ok  (4) ไม่มีการ์ดให้คะแนน การ์ดกลุ่มต่อจากปุ่มกาแฟ');

// ---------- 5. บนลิงก์ workers.dev: stats.js ส่ง grp ไปที่ /api/hit ----------
{const c=await b.newContext({viewport:{width:360,height:640},userAgent:AND});const q=await c.newPage();q.on('pageerror',e=>errs.push(e.message));const hits=[];
 await c.route('**/*',async r=>{const u=new URL(r.request().url());if(u.hostname!=='dorm-case.test.workers.dev')return r.fulfill({body:''});
   if(u.pathname==='/api/hit'){hits.push(JSON.parse(r.request().postData()));return r.fulfill({body:'ok'})}
   if(u.pathname==='/config.js')return r.fulfill({contentType:'text/javascript; charset=utf-8',body:CONFIG0.replace(/^window\.GROUP=null;$/m,'window.GROUP='+JSON.stringify(TWO)+';')});
   let f=path.join(ROOT,u.pathname==='/'?'index.html':u.pathname);if(!fs.existsSync(f))return r.fulfill({status:404,body:''});return r.fulfill({body:fs.readFileSync(f),contentType:TYPES[path.extname(f)]||'application/octet-stream'})});
 await q.goto('https://dorm-case.test.workers.dev/');await q.evaluate(()=>{localStorage.clear();sessionStorage.clear()});await q.reload();await q.waitForFunction(()=>window.__game&&__game.S&&window.GRP&&window.dcStat);await noNav(q);
 await tap(q,{a:'menu'});await q.click('#main [data-s=grp]');await q.click('#sheet a[data-grp="0"]');await q.click('#sheet a[data-grp="1"]');await q.click('#sheet a[data-grp="1"]');await q.waitForTimeout(300);
 const g=hits.filter(h=>h.e==='grp').map(h=>h.d);ok(g.join()==='menu.facebook,menu.line','stats.js sends grp menu.facebook and menu.line once each '+JSON.stringify(g));
 ok(hits.filter(h=>h.e==='grp').every(h=>Object.keys(h).sort().join()==='d,e,n,u'),'grp payload is only u,e,d,n');await c.close()}
console.log('ok  (5) บน workers.dev stats.js ส่ง grp ครั้งเดียวต่อรอบเปิดหน้า');

if(SHOTS&&process.env.STATS_HTML&&fs.existsSync(process.env.STATS_HTML)){for(const w of [360,420]){const s=await mk({w,h:800});await s.goto('file://'+process.env.STATS_HTML+'#grp');
  await s.evaluate(()=>document.getElementById('grp').scrollIntoView());await shot(s,'stats_grp_'+w);await s.ctx.close()}}
console.log('errors',errs.slice(0,5),'pass',pass,'fail',fail);await b.close();srv.close();process.exit(fail||errs.length?1:0)})()
