// node tests/leaderboard.js  (SHOTS=<โฟลเดอร์ภาพ> เก็บภาพ · STATS_HTML=<ไฟล์จาก tests/lb_worker.js> ถ่ายส่วนทำเนียบของหน้าสถิติด้วย)
// ทำเนียบนักสืบ (leaderboard.js): ปิดและบอกเหตุนอกลิงก์เกม · ปุ่มในเมนู · แต้มในเครื่องก่อนลงชื่อตรงกับกฎ (รวมคีย์เก่าตอน 1 dormcase2_ends) · ไม่ส่งอะไรก่อนลงชื่อ
// ฟอร์มลงชื่อ (ยาว เบอร์ ลิงก์ อีเมล @ อักขระ เหตุจาก Worker) · ลงชื่อแล้วแถวตัวเองเด่น · แท็บ · การ์ดตอนจบ +แต้มเฉพาะตอนจบใหม่ในรอบนี้ ตำแหน่งเทียบการ์ดกลุ่ม
// ส่งเองหลังจบตอนเมื่อลงชื่อแล้วเท่านั้น · บรรทัดในการ์ดปิดเรื่องตอน 10 · ถูกซ่อน · ถูกลบ · ออฟไลน์ · ไม่ล้นจอที่ 360 และ 420 · ไม่มี error ในหน้า
// /api/lb ถูกดักด้วย route แล้วส่งให้ Worker จริงที่สร้างด้วย build_worker.py (DO ปลอมในหน่วยความจำ) ยกเว้นโหมด rude/net ที่ตอบเอง
const http=require('http'),fs=require('fs'),os=require('os'),path=require('path'),{execFileSync}=require('child_process'),{pathToFileURL}=require('url');
const {chromium}=require('playwright');const {INPAGE,TRUE}=require('./lib');
const ROOT=path.join(__dirname,'..'),SHOTS=process.env.SHOTS||'';if(SHOTS)fs.mkdirSync(SHOTS,{recursive:true});
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.png':'image/png'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(new URL(q.url,'http://x').pathname);if(p==='/')p='/index.html';const f=path.join(ROOT,p);
  if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
class Store{constructor(){this.m=new Map()}async get(k){return this.m.has(k)?structuredClone(this.m.get(k)):undefined}async put(k,v){this.m.set(k,structuredClone(v))}
  async delete(k){if(Array.isArray(k)){for(const x of k)this.m.delete(x);return}return this.m.delete(k)}
  async list(o={}){let ks=[...this.m.keys()].filter(k=>!o.prefix||k.startsWith(o.prefix)).sort();if(o.reverse)ks.reverse();return new Map(ks.map(k=>[k,structuredClone(this.m.get(k))]))}}
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));const HOST='http://127.0.0.1:'+srv.address().port,BASE=HOST+'/index.html';
const out=fs.mkdtempSync(path.join(os.tmpdir(),'lbt-'));execFileSync('python3',[path.join(ROOT,'build_worker.py'),out]);
const mjs=path.join(out,'main','index.mjs');fs.copyFileSync(path.join(out,'main','index.js'),mjs);const W=await import(pathToFileURL(mjs).href);
let st=new Store(),DO=new W.Stats({storage:st});const env={STATS_KEY:'k',STATS:{idFromName:n=>n,get:()=>({fetch:(u,i)=>DO.fetch(new Request(u,i))})}};
const reset=()=>{st=new Store();DO=new W.Stats({storage:st})};
const EPS=fs.readFileSync(path.join(ROOT,'episodes.js'),'utf8'),EPMAN=JSON.parse(EPS.match(/window\.EPMAN=(\{.*?\});\n/)[1]);
const LBN=Object.keys(EPMAN).filter(e=>+e.slice(1)<=JSON.parse(fs.readFileSync(path.join(ROOT,'release.json'),'utf8')).last).length;// Worker รู้จักเฉพาะตอนที่ปล่อยแล้ว
// กฎแต้มเขียนใหม่ในชุดทดสอบ (ไม่อ่าน LBPTS) เพื่อเทียบกับที่หน้าเกมคิด
const PT=(ep,x)=>{const e=EPMAN[ep];return !e||!e.ENDS[x]?0:x==='best'?50:e.good.includes(x)?25:10};
const score=o=>{let s=0;for(const ep in o){const seen=new Set();for(const x of o[ep])if(!seen.has(x)&&PT(ep,x)){seen.add(x);s+=PT(ep,x)}}return s};
const b=await chromium.launch();const errs=[];let pass=0,fail=0;const ok=(c,m)=>{if(c)pass++;else{fail++;console.log('FAIL',m)}};
let mode='real',ipn=0;const reqs=[];
const mk=async(o={})=>{const ctx=await b.newContext({viewport:{width:o.w||360,height:o.h||640}});const p=await ctx.newPage();await p.addInitScript(INPAGE);
  await p.addInitScript(()=>{window.__ev=[];window.dcStat=(e,d)=>window.__ev.push(e+':'+d)});p.on('pageerror',e=>errs.push(e.message));
  await ctx.route('**/api/fb',r=>r.fulfill({contentType:'application/json',body:'{"ok":true}'}));
  await ctx.route('**/api/lb*',async r=>{const q=r.request(),u=new URL(q.url());reqs.push({m:q.method(),q:u.search,body:q.postData()});
    if(mode==='net')return r.abort();if(mode==='rude'&&q.method()==='POST')return r.fulfill({status:400,contentType:'application/json',body:'{"ok":false,"why":"rude"}'});
    const res=await W.default.fetch(new Request('https://dorm-case.test.workers.dev'+u.pathname+u.search,{method:q.method(),headers:{'content-type':'application/json','cf-connecting-ip':'203.0.113.'+(++ipn%250)},body:q.method()==='POST'?q.postData():undefined}),env);
    r.fulfill({status:res.status,contentType:'application/json',body:await res.text()})});
  p.ctx=ctx;return p};
const shot=async(p,n,full)=>{if(SHOTS){await p.waitForTimeout(150);await p.screenshot({path:path.join(SHOTS,n+'.png'),fullPage:!!full})}};
const fresh=async(p,q='?fbtest=1',cur,ls)=>{await p.goto(BASE+q);await p.evaluate(([c,ls])=>{localStorage.clear();sessionStorage.clear();if(c)localStorage.setItem('dormcase_cur',c);for(const k in ls||{})localStorage.setItem(k,JSON.stringify(ls[k]))},[cur||null,ls||null]);await p.reload();
  await p.waitForFunction(()=>window.__game&&__game.S&&window.CASE&&CASE.C,null,{timeout:8000})};
const tap=(p,ds)=>p.evaluate(ds=>{const x=document.createElement('button');Object.assign(x.dataset,ds);document.body.appendChild(x);x.click();x.remove()},ds);
const goEp=async(p,id)=>{await tap(p,{a:'season',id});await p.waitForFunction(id=>CASE.id===id&&CASE.C,id,{timeout:8000})};
const openLb=async p=>{await tap(p,{a:'menu'});await p.click('#main [data-a=sheet][data-s=lb]');await p.waitForSelector('#sheet #lbx');await idle(p)};
const idle=p=>p.waitForFunction(()=>!RANK.state().busy&&!RANK.state().fbusy,null,{timeout:8000});
const txt=(p,s)=>p.evaluate(s=>{const e=document.querySelector(s);return e?e.innerText.replace(/\s+/g,' ').trim():null},s);
const posts=()=>reqs.filter(r=>r.m==='POST');
const noWide=p=>p.evaluate(()=>[...document.querySelectorAll('#main *,#sheet .sheetbox *')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&(r.right>innerWidth+1||r.left<-1)}).map(e=>e.className||e.tagName).slice(0,3));
const top=(p,s)=>p.evaluate(s=>{const e=document.querySelector('#main '+s);return e?Math.round(e.getBoundingClientRect().top+scrollY):-1},s);
// จบตอนที่ 1 ผ่านแบบฟอร์มจริง (finish ของเอนจิน): best = ชี้ถูกครบและไว้ใจพอ · reach = มีหลักฐานชิ้นเดียว
const end1=async(p,kind)=>{if(await p.locator('[data-a=start]').count())await p.click('[data-a=start]');
  await p.evaluate(k=>{const S=__game.S;Object.assign(S,{day:7,slot:3,phase:'accuse',tab:'file',trust:60});S.clues=k==='best'?Object.keys(CASE.C):['shopcam']},kind);
  await p.click('[data-tab=file]');await p.evaluate(f=>__fill(f),kind==='best'?TRUE.s1:{doer:'chom',boss:'wit'});await p.evaluate(()=>__submit());
  if(kind==='best')await p.locator('button:not([disabled])',{hasText:'เรียกผู้เช่า'}).first().click();await p.waitForSelector('.endtitle')};

// ---------- 1. นอกลิงก์เกม: ปุ่มเมนูบอกเหตุ ไม่มีการ์ด ไม่ส่งอะไร ----------
{const p=await mk();await fresh(p,'','s1');reqs.length=0;ok(await p.evaluate(()=>window.RANK&&RANK.on===false),'off without fbtest');
 await tap(p,{a:'menu'});const m=await p.evaluate(()=>{const x=document.querySelector('#main [data-lboff]');return x&&{dis:x.disabled,t:x.innerText.replace(/\s+/g,' ')}});
 ok(m&&m.dis&&/ทำเนียบนักสืบ/.test(m.t)&&/ใช้ได้เมื่อเปิดเกมจากลิงก์/.test(m.t),'menu item disabled and explained '+JSON.stringify(m));
 await goEp(p,'s1');await end1(p,'reach');ok(!(await p.locator('#lbend').count()),'no ending card off the game link');
 await goEp(p,'s10');await p.evaluate(()=>{const S=__game.S;__game.hub=false;S.phase='end';S.end={id:'best'};__game.render()});ok(await p.locator('.nextc.closing').count()===1&&!(await p.locator('.lbclose').count()),'no closing line off the game link');
 ok(await p.evaluate(()=>RANK.endCard()+RANK.closeHtml())==='','hooks empty');ok(reqs.length===0,'no /api/lb request off the game link');await p.ctx.close()}
console.log('ok  (1) นอกลิงก์เกม');

// ---------- 2. แต้มในเครื่องก่อนลงชื่อ: ตรงกับกฎ รวมคีย์เก่าของตอน 1 ----------
const SETS=[{dormcase2_ends:['best','reach','reach','zzz']},
  {dormcase2_ends:['quiet'],dormcase_s6_ends:['confess','best','word','best'],dormcase_s10_ends:['trust','nobody']},
  {dormcase_s3_ends:'best',dormcase_s4_ends:[],dormcase_s7_ends:['costly','fall','paper'],dormcase_s99_ends:['best']},
  {dormcase2_ends:['best','quiet','ran','burn','hand','reach','empty','goat'],dormcase_s2_ends:['best'],dormcase_s3_ends:['best'],dormcase_s4_ends:['best'],dormcase_s5_ends:['best']},
  {}];
const toEnds=ls=>{const o={};for(const ep in EPMAN){const v=ls[EPMAN[ep].save+'_ends'];if(Array.isArray(v))o[ep]=v}return o};
{const p=await mk();for(const ls of SETS){reqs.length=0;await fresh(p,'?fbtest=1','s1',ls);const want=score(toEnds(ls));
   const got=await p.evaluate(()=>RANK.mine().s);ok(got===want,'local score '+got+' = rules '+want+' for '+JSON.stringify(ls));
   await openLb(p);const own=await txt(p,'#lbme');ok(own&&own.includes('คะแนนของคุณ '+want+' แต้ม')&&own.includes('ลงชื่อในทำเนียบ'),'unsigned own line '+own);
   const ti=await p.evaluate(s=>RANK.titleOf(s),want);ok(own.includes(ti.t)&&(ti.nx?own.includes('อีก '+ti.need+' แต้มเป็น '+ti.nx):true),'title and next title shown '+JSON.stringify(ti));
   ok(posts().length===0&&reqs.every(r=>r.m==='GET'&&r.q===''),'unsigned: only GET without uid '+JSON.stringify(reqs));
   ok(await p.evaluate(()=>!localStorage.getItem('dormcase_lb')),'nothing remembered before signing')}
 ok((await p.evaluate(()=>window.__ev)).includes('lb:view'),'dcStat lb view');await p.ctx.close()}
console.log('ok  (2) แต้มในเครื่อง '+SETS.length+' แบบ');

// ---------- 3. ลงชื่อ: ตรวจในเครื่อง เหตุจาก Worker ลงชื่อสำเร็จ แถวตัวเองเด่น แท็บ ----------
for(const Wd of [360,420]){reset();mode='real';reqs.length=0;
 // คนอื่นในทำเนียบก่อน
 for(const [u,n,e] of [['otheruid001','ต้นซอยสาม',{s1:['best','quiet'],s2:['best']}],['otheruid002','แพรว',{s1:['reach']}],['otheruid003','Ploy',{s2:['best','quiet','tears']}],['otheruid004','ploy',{s3:['best']}]])
   await DO.fetch(new Request('https://s/lb',{method:'POST',body:JSON.stringify({v:1,u,n,e,sign:1})}));
 const p=await mk({w:Wd,h:Wd===360?640:800});const LS={dormcase2_ends:['best','reach'],dormcase_s3_ends:['quiet']};await fresh(p,'?fbtest=1','s1',LS);
 await tap(p,{a:'menu'});const mb=await txt(p,'#main [data-s=lb]');ok(mb&&mb.startsWith('ทำเนียบนักสืบ')&&mb.includes('อันดับคะแนนจากตอนจบที่คุณเจอ'),'menu item '+mb);
 ok(await p.evaluate(()=>{const a=document.querySelector('#main [data-s=fb]'),c=document.querySelector('#main [data-s=lb]');return a.compareDocumentPosition(c)===4}),'menu item after the message button');
 if(Wd===360||Wd===420)await shot(p,'menu_'+Wd);
 await p.click('#main [data-s=lb]');await p.waitForSelector('#lbx');await idle(p);
 ok((await p.locator('#lbx .lbl .lbrow').count())===4,'board lists the four others');ok((await txt(p,'#lbx .lbrule'))==='ตอนจบดีที่สุด 50 · ตอนจบดีอื่น 25 · ตอนจบอื่น 10 แต้ม นับแต่ละแบบครั้งเดียว','scoring line');
 const tags=await p.evaluate(()=>[...document.querySelectorAll('#lbx .lbrow')].map(r=>r.querySelector('.lbtag')?r.querySelector('.lbtag').textContent:''));ok(tags.filter(Boolean).length===2&&tags.filter(Boolean).every(t=>/^#[0-9a-f]{4}$/.test(t)),'tags only on Ploy/ploy '+tags);
 ok(!(await noWide(p)).length,Wd+' unsigned sheet fits '+await noWide(p));await shot(p,'sheet_unsigned_'+Wd);
 await p.click('#lbx [data-lbsign]');await p.waitForSelector('#lbname');
 ok(await p.evaluate(()=>document.querySelector('#lbgo').disabled),'sign button disabled when empty');ok((await txt(p,'#lbx .lbnote'))==='ชื่อนี้ทุกคนเห็นได้ ใช้ชื่อเล่นหรือนามแฝง อย่าใส่ชื่อจริงนามสกุลหรือเบอร์โทร','name note');
 for(const [v,re] of [['ก',/2 ถึง 20/],['ก'.repeat(21),/2 ถึง 20/],['0812345678',/เบอร์โทร/],['www.abc',/ลิงก์/],['ploy.com',/ลิงก์/],['a@b.co',/อีเมล/],['@ploy',/@/],['ต้น<b>',/เฉพาะตัวอักษรไทย/]]){
   await p.fill('#lbname',v);const s=await p.evaluate(()=>({d:document.querySelector('#lbgo').disabled,m:document.querySelector('#lbmsg').textContent}));ok(s.d&&re.test(s.m),'local reason for '+JSON.stringify(v)+': '+JSON.stringify(s))}
 ok(posts().length===0,'nothing posted while typing');
 mode='rude';await p.fill('#lbname','ชื่อแปลกๆ');ok(!(await p.evaluate(()=>document.querySelector('#lbgo').disabled)),'valid locally enables the button');
 await p.click('#lbgo');await idle(p);const rm=await txt(p,'#lbmsg');ok(rm==='ชื่อนี้ใช้ไม่ได้ ลองตั้งชื่อเล่นอื่น','server reason under the field: '+rm);ok(await p.evaluate(()=>!localStorage.getItem('dormcase_lb')),'refused name not remembered');
 await shot(p,'sign_error_'+Wd);
 mode='real';await p.fill('#lbname','  นักสืบ   หอ ');await p.press('#lbname','Enter');await idle(p);await p.waitForSelector('#lbx .lbrow.me');
 const pb=JSON.parse(posts().pop().body);ok(pb.v===1&&pb.sign===1&&pb.n==='นักสืบ หอ'&&pb.u.length>=8&&JSON.stringify(pb.e)==='{"s1":["best","reach"],"s3":["quiet"]}'&&Object.keys(pb).sort().join()==='e,n,sign,u,v','sign body '+JSON.stringify(pb));
 const me=await txt(p,'#lbx .lbrow.me');ok(me&&me.includes('นักสืบ หอ')&&me.includes('85'),'own row highlighted '+me);
 const own=await txt(p,'#lbme');ok(own.includes('อันดับที่ 3')&&own.includes('85 แต้ม')&&own.includes('นักสืบฝึกหัด')&&own.includes('อีก 35 แต้มเป็น นักสืบประจำซอย')&&own.includes('เปลี่ยนชื่อ'),'own line after sign '+own);
 ok(await p.evaluate(()=>JSON.parse(localStorage.getItem('dormcase_lb')).n==='นักสืบ หอ'),'name remembered');ok((await p.evaluate(()=>window.__ev)).includes('lb:sign'),'dcStat lb sign');
 ok(!(await noWide(p)).length,Wd+' signed board fits '+await noWide(p));await shot(p,'board_signed_'+Wd);
 await p.click('#lbx [data-lbtab=first]');const fr=await p.evaluate(()=>[...document.querySelectorAll('#lbx .lbfirst .lbrow')].map(r=>r.innerText.replace(/\s+/g,' ')));
 ok(fr.length===LBN&&fr[0].includes('ตอนที่ 1')&&fr[0].includes(EPMAN.s1.title)&&fr[0].includes('ต้นซอยสาม')&&fr[1].includes('ต้นซอยสาม')&&fr[2].includes('ploy')&&fr[3].includes('ยังไม่มีใครได้'),'first-to-best tab '+fr.slice(0,4).join(' | '));
 ok(!(await noWide(p)).length,Wd+' first tab fits');await shot(p,'first_tab_'+Wd);
 // เปลี่ยนชื่อ
 await p.click('#lbx [data-lbtab=all]');await p.click('#lbx [data-lbren]');ok(await p.inputValue('#lbname')==='นักสืบ หอ'&&await p.evaluate(()=>document.querySelector('#lbgo').disabled),'rename form prefilled, same name disabled');
 await p.fill('#lbname','นักสืบหอใหม่');await p.click('#lbgo');await idle(p);ok((await txt(p,'#lbx .lbrow.me')||'').includes('นักสืบหอใหม่')&&(await p.evaluate(()=>window.__ev)).includes('lb:rename'),'rename works');
 // โหลดใหม่ตรงกับเครื่อง: GET พร้อมรหัสเครื่อง
 reqs.length=0;await p.click('#lbx [data-lbre]');await idle(p);ok(reqs.length===1&&reqs[0].m==='GET'&&/^\?u=/.test(reqs[0].q),'refresh in sync is a GET with uid '+JSON.stringify(reqs));
 // ออฟไลน์
 await p.ctx.setOffline(true);await p.click('#sheet .sheetbox [data-a=close]');await openLb(p);ok(/ไม่ได้ต่อเน็ต/.test(await txt(p,'#lbx')),'offline message');
 await p.ctx.setOffline(false);await p.click('#lbx [data-lbre]');await idle(p);ok(await p.locator('#lbx .lbrow.me').count()===1,'refresh after offline loads');
 mode='net';await p.click('#lbx [data-lbre]');await idle(p);ok(/ติดต่อทำเนียบไม่สำเร็จ/.test(await txt(p,'#lbx'))&&await p.locator('#lbx .lbrow').count()>0,'network error keeps the last list with a message');mode='real';
 // ถูกซ่อน
 const uid=await p.evaluate(()=>localStorage.getItem('dormcase_uid'));await DO.fetch(new Request('https://s/lbhide',{method:'POST',body:JSON.stringify({id:uid,v:1})}));
 await p.click('#lbx [data-lbre]');await idle(p);const hid=await txt(p,'#lbme');ok(hid.includes('ชื่อนี้ถูกซ่อนจากทำเนียบ')&&hid.includes('85 แต้ม')&&!hid.includes('อันดับที่')&&!(await p.locator('#lbx .lbrow.me').count()),'hidden: own score with note, not listed '+hid);
 // ถูกลบ: กลับเป็นยังไม่ลงชื่อ
 await DO.fetch(new Request('https://s/lbdel',{method:'POST',body:JSON.stringify({id:uid})}));await p.click('#lbx [data-lbre]');await idle(p);
 ok((await txt(p,'#lbme')).includes('ลงชื่อในทำเนียบ')&&await p.evaluate(()=>!localStorage.getItem('dormcase_lb')),'deleted: back to unsigned');
 await p.ctx.close()}
console.log('ok  (3) ลงชื่อ แท็บ เปลี่ยนชื่อ ออฟไลน์ ซ่อน ลบ');

// ---------- 4. การ์ดตอนจบ: +แต้มเฉพาะตอนจบใหม่ ตำแหน่ง ส่งเองหลังลงชื่อเท่านั้น ----------
for(const Wd of [360,420]){reset();mode='real';reqs.length=0;const p=await mk({w:Wd,h:Wd===360?640:800});await fresh(p,'?fbtest=1','s1',{dormcase2_ends:['quiet']});
 ok(!(await p.locator('#main .lbend,#main .lbclose').count())&&!/ทำเนียบ/.test(await txt(p,'#main')),'nothing on the first screen');
 await end1(p,'reach');let c=await txt(p,'#lbend');ok(c&&c.includes('+10 แต้ม')&&c.includes('รวม 35 แต้ม')&&c.includes('ลงชื่อในทำเนียบ'),'unsigned new bad ending +10 '+c);
 const o=await p.evaluate(()=>{const q=s=>{const e=document.querySelector('#main '+s);return e?Math.round(e.getBoundingClientRect().top+scrollY):-1};return {fb:q('#fbend'),lb:q('#lbend'),grp:q('[data-grpslot=low]')}});
 ok(o.fb>0&&o.lb>o.fb&&(o.grp<0||o.grp>o.lb),'bad ending: after rating card, before group card '+JSON.stringify(o));
 ok(posts().length===0,'unsigned ending posts nothing');ok(!(await p.evaluate(()=>(window.__ev||[]).some(x=>x.startsWith('lb:')))),'no lb stat from the ending');
 await p.evaluate(()=>document.querySelector('#lbend').scrollIntoView({block:'center'}));await shot(p,'end_unsigned_bad_'+Wd);
 ok(!(await noWide(p)).length,Wd+' ending card fits');
 // เล่นอีกรอบ ตอนจบเดิม: ไม่มี +
 await p.click('[data-a=restart]');await end1(p,'reach');c=await txt(p,'#lbend');ok(c.includes('ตอนจบนี้นับแต้มไปแล้ว')&&!c.includes('+')&&c.includes('รวม 35 แต้ม'),'same ending again: no +N '+c);
 // โหลดหน้าใหม่บนหน้าตอนจบ: ยังรู้ว่าเป็นตอนจบเก่า
 await p.reload();await p.waitForFunction(()=>window.__game&&__game.S&&__game.S.phase==='end');ok((await txt(p,'#lbend')).includes('ตอนจบนี้นับแต้มไปแล้ว'),'reload keeps it');
 // ลงชื่อจากการ์ด
 await p.click('#lbend [data-s=lb]');await p.waitForSelector('#lbname');await p.fill('#lbname','ต้นหอ');await p.click('#lbgo');await idle(p);await p.waitForSelector('#lbx .lbrow.me');
 await p.click('#sheet .sheetbox [data-a=close]');c=await txt(p,'#lbend');ok(c.includes('อันดับที่ 1')&&c.includes('ดูทำเนียบ'),'ending card turns signed after signing from it '+c);
 // จบดีที่สุด: ส่งเองไม่มี sign การ์ดอยู่หลังการ์ดกลุ่มด้านบน
 const n0=posts().length;await p.click('[data-a=restart]');await end1(p,'best');await p.waitForFunction(()=>/อันดับที่/.test((document.querySelector('#lbend')||{}).innerText||''),null,{timeout:8000});
 const ps=posts().slice(n0);const ab=JSON.parse(ps[0].body);ok(ps.length===1&&!('sign' in ab)&&ab.n==='ต้นหอ'&&ab.e.s1.includes('best')&&ab.e.s1.includes('reach'),'auto update after the ending '+JSON.stringify(ab));
 c=await txt(p,'#lbend');ok(c.includes('+50 แต้ม')&&c.includes('ตอนจบดีที่สุด')&&c.includes('รวม 85 แต้ม')&&c.includes('อันดับที่ 1'),'signed best ending card '+c);
 const o2=await p.evaluate(()=>{const q=s=>{const e=document.querySelector('#main '+s);return e?Math.round(e.getBoundingClientRect().top+scrollY):-1};return {fb:q('#fbend'),lb:q('#lbend'),grp:q('[data-grpslot=top]')}});
 ok(o2.lb>o2.fb&&(o2.grp<0||o2.lb>o2.grp),'good ending: after group card and rating card '+JSON.stringify(o2));
 await p.evaluate(()=>document.querySelector('#lbend').scrollIntoView({block:'center'}));await shot(p,'end_signed_good_'+Wd);
 // ลงชื่อแล้ว จบแบบไม่ดี
 await p.click('[data-a=restart]');await p.evaluate(()=>{const a=JSON.parse(localStorage.getItem('dormcase2_ends'));localStorage.setItem('dormcase2_ends',JSON.stringify(a.filter(x=>x!=='reach')))});
 const n1=posts().length;await end1(p,'reach');await p.waitForFunction(()=>/อันดับที่/.test((document.querySelector('#lbend')||{}).innerText||''),null,{timeout:8000});
 c=await txt(p,'#lbend');ok(posts().length===n1+1&&c.includes('+10 แต้ม')&&c.includes('ดูทำเนียบ'),'signed bad ending card '+c);
 await p.evaluate(()=>document.querySelector('#lbend').scrollIntoView({block:'center'}));await shot(p,'end_signed_bad_'+Wd);
 // ยังไม่ลงชื่อ จบดี
 await p.evaluate(()=>localStorage.removeItem('dormcase_lb'));await p.click('[data-a=restart]');await p.evaluate(()=>{const a=JSON.parse(localStorage.getItem('dormcase2_ends'));localStorage.setItem('dormcase2_ends',JSON.stringify(a.filter(x=>x!=='best')))});
 const n2=posts().length;await end1(p,'best');await p.waitForTimeout(300);c=await txt(p,'#lbend');ok(c.includes('+50 แต้ม')&&c.includes('ลงชื่อในทำเนียบ')&&posts().length===n2,'unsigned good ending, nothing posted '+c);
 await p.evaluate(()=>document.querySelector('#lbend').scrollIntoView({block:'center'}));await shot(p,'end_unsigned_good_'+Wd);
 // ตอน 10 การ์ดปิดเรื่อง
 await goEp(p,'s10');await p.evaluate(()=>{const S=__game.S;__game.hub=false;S.phase='end';S.end={id:'best'};__game.render()});
 const cl=await txt(p,'.nextc.closing .lbclose');ok(cl&&cl.includes('ทำเนียบนักสืบ'),'ep10 closing line '+cl);
 await p.evaluate(()=>document.querySelector('.lbclose').scrollIntoView({block:'center'}));await shot(p,'ep10_close_'+Wd);ok(!(await noWide(p)).length,Wd+' closing fits');
 await p.click('.lbclose [data-s=lb]');await p.waitForSelector('#lbx');await idle(p);ok(await p.locator('#lbx .lbtabs').count()===1,'closing line opens the board');
 await p.ctx.close()}
console.log('ok  (4) การ์ดตอนจบ และตอน 10');

// ---------- 5. บนลิงก์ workers.dev: เปิดเองโดยไม่ต้อง fbtest และ stats.js ส่ง lb ----------
{const c=await b.newContext({viewport:{width:360,height:640}});const q=await c.newPage();q.on('pageerror',e=>errs.push(e.message));const hits=[];
 await c.route('**/*',async r=>{const u=new URL(r.request().url());if(u.hostname!=='dorm-case.test.workers.dev')return r.fulfill({body:''});
   if(u.pathname==='/api/hit'){hits.push(JSON.parse(r.request().postData()));return r.fulfill({body:'ok'})}
   if(u.pathname==='/api/lb')return r.fulfill({contentType:'application/json',body:JSON.stringify({ok:true,top:[],first:[],me:null,total:0})});
   const f=path.join(ROOT,u.pathname==='/'?'/index.html':u.pathname);if(!fs.existsSync(f))return r.fulfill({status:404,body:''});r.fulfill({contentType:TYPES[path.extname(f)]||'application/octet-stream',body:fs.readFileSync(f)})});
 await q.goto('https://dorm-case.test.workers.dev/');await q.evaluate(()=>{localStorage.clear();sessionStorage.clear()});await q.reload();await q.waitForFunction(()=>window.__game&&__game.S&&window.RANK&&window.dcStat);
 ok(await q.evaluate(()=>RANK.on),'on by itself on workers.dev');await tap(q,{a:'menu'});await q.click('#main [data-s=lb]');await q.waitForSelector('#lbx .lbwait');await q.waitForTimeout(300);
 ok(/ยังไม่มีใครลงชื่อ/.test(await txt(q,'#lbx')),'empty board message');ok(hits.some(h=>h.e==='lb'&&h.d==='view'),'stats.js sends lb view');await c.close()}
console.log('ok  (5) workers.dev');

if(SHOTS&&process.env.STATS_HTML&&fs.existsSync(process.env.STATS_HTML)){for(const w of [360,420]){const s=await b.newPage({viewport:{width:w,height:800}});await s.goto('file://'+process.env.STATS_HTML+'#lb');
  await s.evaluate(()=>document.getElementById('lb').scrollIntoView());await s.screenshot({path:path.join(SHOTS,'stats_lb_'+w+'.png')});await s.close()}}
fs.rmSync(out,{recursive:true,force:true});
console.log('errors',errs.slice(0,5),'pass',pass,'fail',fail);await b.close();srv.close();process.exit(fail||errs.length?1:0)})().catch(e=>{console.log('ERROR',e);process.exit(1)});
