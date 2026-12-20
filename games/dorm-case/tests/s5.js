// node tests/s5.js  ตรวจกลไกของตอนที่ 5 และการโหลดไฟล์เฉพาะตอน
// 1 น้ำท่วมทำลายของตรงตามป้ายเตือน (และเตือนก่อนเสมอ)  2 ของที่ต้องใช้จบดีที่สุดไม่หายก่อนช่วงที่เล่นทัน
// 3 กระดานลำดับเหตุการณ์ (ถูก/ผิดทีละส่วน วางถูกไม่ใช้ช่วง วางผิดเสียช่วง แถบผู้ต้องสงสัย)  4 ตัวเลขของกลางตรงกับป้าย
// 5 โหลดไฟล์เฉพาะตอน: ทุกตอน เล่นต่อจากเซฟ โหลดพลาดแล้วลองใหม่  6 ทุกปุ่มมีป้าย ไม่มีป้ายไหนบอกชื่อหลักฐานสำคัญ
// 7 ข้อสรุปสำคัญทุกข้อมีทางได้หลักฐานโดยไม่จับโกหก ไม่ใช้อำนาจเจ้าของหอ และไม่พึ่งเหตุสุ่ม
const vm=require('vm'),fs=require('fs'),http=require('http'),path=require('path');
const {INPAGE,TRUE}=require('./lib');
let bad=0;const ok=(c,m)=>{if(!c)bad++;console.log((c?'ok  ':'FAIL')+' '+m)};
// ---------- 7 (ไฟล์ล้วน) ----------
const W={CASES:{}};vm.createContext(W);W.window=W;for(const f of ['case5.js','life5.js'])vm.runInContext(fs.readFileSync(f,'utf8'),W);
const K=W.CASES.s5,C=K.C;
// แหล่งหลักฐานที่ไม่พึ่งโกหก อำนาจ หรือเหตุสุ่ม: สถานที่ คำตอบปกติ (g/p) ฉากตามบท การกระทำ ตรวจซ้ำ มินิเกม (ข้ามได้ แต่ชนะได้เสมอ)
const MOCK={day:2,slot:0,trust:80,heat:0,money:3000,cond:60,clues:[],flags:{body:'up'},chain:['jiw','orn','num','moo','monk'],re:[],plan:{ration:'full',charge:1},stk:{food:20,water:20,fuel:20},place:{},talk:{},sub:{},arcR:{},ally:0};
const fxc=f=>f&&f.clue?[].concat(f.clue):[];
const SRC={};const add=(c,how)=>[].concat(c).forEach(x=>(SRC[x]=SRC[x]||[]).push(how));
K.PLACES.forEach(p=>p.steps.forEach((st,i)=>{const r=Array.isArray(st)?st:st.r;add(r[0],'ins:'+p.id+':'+i)}));
Object.entries(K.T).forEach(([w,a])=>a.forEach((st,i)=>{['g','p'].forEach(k=>st[k]&&add(fxc(st[k][2]),'talk:'+w+':'+i+k))}));
Object.entries(K.N).forEach(([id,f])=>{if(id.startsWith('f_'))return;let n;try{n=f(MOCK)}catch(e){return}(n.choices||[]).forEach(c=>{let r=c.r;try{if(typeof r==='function')r=r(MOCK)}catch(e){return}add(fxc(r[1]),'node:'+id)})});
K.acts.forEach(a=>{try{add(fxc(a.r(JSON.parse(JSON.stringify(MOCK)))[1]),'act:'+a.id)}catch(e){}});
Object.keys(C).forEach(c=>C[c].re&&!C[c].re.planted&&add(fxc(C[c].re.fx),'re:'+c));
(K.mg||[]).forEach(m=>m.win&&add(fxc(m.win.fx),'mg:'+m.id));
const clean=c=>(SRC[c]||[]).length>0;
K.chain.acts.forEach(a=>{const pr=[].concat(a.proof).filter(clean),fr=[].concat(a.from).filter(clean);
  ok(pr.length&&fr.length,`กระดานชิ้น ${a.id}: เปิดได้จาก ${fr.join(',')} · พิสูจน์ได้จาก ${pr.map(c=>c+'('+SRC[c][0]+')').join(' ')}`)});
const BOSS=Object.keys(C).filter(c=>C[c].boss&&clean(c)),HAND=Object.keys(C).filter(c=>C[c].hand&&clean(c));
ok(BOSS.length>=6,`คนจัดวาง: หลักฐานทางปกติ ${BOSS.length} ชิ้น (ต้อง 4) ${BOSS.join(',')}`);
ok(HAND.length>=6,`ชิ้นที่ฆ่า: หลักฐานทางปกติ ${HAND.length} ชิ้น (ต้อง 4) ${HAND.join(',')}`);
['method','motive'].forEach(k=>{const o=K.concl[k].find(x=>x.id===K.concl.truth[k]);ok([].concat(o.from).some(clean),`ช่อง ${k} คำตอบที่ถูกเปิดได้จาก ${[].concat(o.from).filter(clean).join(',')}`)});
// ---------- 2 ของที่ต้องใช้ไม่หายก่อนเล่นทัน ----------
const LOSE=K.water.LOSE;
const avail=c=>(SRC[c]||[]).some(h=>{const m=/^ins:(\w+)/.exec(h);return !m||!LOSE[m[1]]});
K.chain.acts.forEach(a=>ok([].concat(a.proof).some(c=>clean(c)&&avail(c))&&[].concat(a.from).some(c=>clean(c)&&avail(c)),`กระดานชิ้น ${a.id} ยังโยงได้หลังชั้นล่างจม (มีแหล่งที่น้ำไม่ท่วม)`));
ok(BOSS.filter(avail).length>=4&&HAND.filter(avail).length>=4,`หลังน้ำท่วมยังหาหลักฐานได้ คนจัดวาง ${BOSS.filter(avail).length} ชิ้นที่ฆ่า ${HAND.filter(avail).length}`);
// ของในที่ที่จะจมต้องได้ทันตั้งแต่วันแรก และทุกขั้นเปิดได้ก่อนวันจม
K.PLACES.filter(p=>LOSE[p.id]).forEach(p=>ok(LOSE[p.id]>=3&&!p.need,`${p.name} จมวันที่ ${LOSE[p.id]} ไปได้ตั้งแต่วันแรก (${p.steps.length} ขั้น ใช้ ${p.steps.length} ช่วงจาก ${(LOSE[p.id]-1)*3})`));
(async()=>{
const {chromium}=require('playwright');const b=await chromium.launch();
// ---------- เซิร์ฟเวอร์ในเครื่องสำหรับทดสอบโหลดไฟล์ ----------
const T={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.png':'image/png'};
const srv=http.createServer((q,r)=>{let u=decodeURIComponent(q.url.split('?')[0]);if(u==='/')u='/index.html';const f=path.join(process.cwd(),u);
  if(!f.startsWith(process.cwd())||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':T[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
await new Promise(r=>srv.listen(0,'127.0.0.1',r));const BASE='http://127.0.0.1:'+srv.address().port+'/index.html';
const ctx=await b.newContext({viewport:{width:360,height:740}});const p=await ctx.newPage();await p.addInitScript(INPAGE);const errs=[];p.on('pageerror',e=>errs.push(e.message));
const boot=async(set,clues)=>{await p.goto(BASE+'?norand=1&seed=1');await p.evaluate(()=>{localStorage.clear();localStorage.setItem('dormcase_cur','s5')});await p.reload();await p.waitForFunction(()=>window.__game&&__game.S);
  await p.click('[data-a=start]');await p.evaluate(([s,c])=>{const S=__game.S;Object.assign(S,{phase:'play',node:null,...s});S.flags={body:'up',...(s.flags||{})};S.clues=c;localStorage.setItem(CASE.save,JSON.stringify(S))},[set,clues]);await p.reload();await p.waitForFunction(()=>window.__game&&__game.S)};
const tab=t=>p.locator(`[data-tab=${t}]`).click({timeout:2000}).catch(()=>{});
// ---------- 1 น้ำท่วมตรงตามป้าย ----------
for(const [id,day] of Object.entries(LOSE)){const pl=K.PLACES.find(x=>x.id===id);
  for(const d of [day-2,day-1,day]){if(d<1)continue;await boot({day:d,slot:0},[]);await tab('dorm');
    const bt=p.locator(`[data-a=ins][data-id=${id}]`);const tx=(await bt.textContent()).replace(/\s+/g,' '),dis=await bt.isDisabled();
    const want=d===day-1?'น้ำจะท่วมมิดที่นี่คืนนี้':d===day-2?'น้ำจะท่วมมิดที่นี่คืนพรุ่งนี้':'';
    if(d<day)ok(!dis&&tx.includes(want),`${pl.name} วันที่ ${d}: เปิดอยู่ ป้าย “${want}”`);
    else ok(dis&&/จม|ท่วม/.test(tx),`${pl.name} วันที่ ${d}: ปิดเพราะจมแล้ว (${tx.slice(-40)})`)}}
// คืนก่อนจม: ของที่ตรวจไม่ทันหายจริงหลังข้ามคืน และแผนผังตึกบอกตรงกัน
await boot({day:2,slot:2,phase:'sleep'},['padlock']);await p.locator('[data-a=sleep]').click();await p.waitForTimeout(50);
for(let i=0;i<3&&await p.evaluate(()=>__game.S.phase==='node');i++)await p.locator('[data-a=pick]:not([disabled])').first().click();
await tab('dorm');const fl=await p.locator('.floors').innerText();
ok(await p.locator('[data-a=ins][data-id=store]').isDisabled()&&/ชั้นล่าง[\s\S]*จมแล้ว/.test(fl),'เช้าวันที่ 3 ห้องเก็บของปิด แผนผังบอกชั้นล่างจมแล้ว');
// ร่าง: ไม่ย้ายภายในคืนที่สอง น้ำพาไป
await boot({day:2,slot:2,phase:'sleep',flags:{body:'left'}},[]);await tab('dorm');
await p.locator('[data-a=sleep]').click();ok(await p.evaluate(()=>!!__game.S.flags.washed),'ร่างที่ไม่ได้ย้ายภายในคืนที่สองถูกน้ำพาไป');
await boot({day:1,slot:0,flags:{body:'left'}},[]);await tab('dorm');const ba=await p.locator('[data-a=act][data-id=body]').textContent();
ok(/คืนพรุ่งนี้/.test(ba),'ปุ่มย้ายร่างบอกว่าน้ำจะท่วมเมื่อไร: '+ba.replace(/\s+/g,' ').slice(0,80));
// ---------- 4 ของกลางตรงกับป้าย ----------
for(const plan of [{ration:'full',charge:1},{ration:'half',charge:1},{ration:'full',charge:0}]){
  await boot({day:1,slot:2,phase:'sleep',plan,stk:{food:30,water:30,fuel:30}},[]);await tab('dorm');
  const lab=await p.locator('.stknote').textContent(),m=/อาหาร (\d+) · น้ำดื่ม (\d+) · น้ำมัน (\d+)/.exec(lab);
  await p.locator('[data-a=sleep]').click();const st=await p.evaluate(()=>__game.S.stk);
  ok(m&&30-st.food==+m[1]&&30-st.water==+m[2]&&30-st.fuel==+m[3],`แผน ${JSON.stringify(plan)}: ป้ายบอก ${m&&m.slice(1).join('/')} ใช้จริง ${30-st.food}/${30-st.water}/${30-st.fuel}`)}
// ปุ่มสลับแผนบอกตัวเลขตรงกับแถบ
await boot({day:1,slot:0},[]);await tab('dorm');
const rl=await p.locator('[data-a=act][data-id=ration] small').textContent();await p.locator('[data-a=act][data-id=ration]').click();await tab('dorm');
const after=await p.locator('.stknote').textContent();const rm=/อาหาร −(\d+) น้ำดื่ม −(\d+)/.exec(rl);
ok(rm&&after.includes('อาหาร '+rm[1]+' · น้ำดื่ม '+rm[2])&&await p.evaluate(()=>__game.S.slot===0),`ปุ่มแบ่งครึ่งส่วน “${rl}” ไม่ใช้ช่วง แถบเปลี่ยนเป็น “${after.trim()}”`);
const cl=await p.locator('[data-a=act][data-id=charge] small').textContent();await p.locator('[data-a=act][data-id=charge]').click();await tab('dorm');
ok(/น้ำมัน 3/.test(await p.locator('.stknote').textContent()),'ปุ่มหยุดชาร์จ “'+cl.trim()+'” แถบลดน้ำมันเหลือ 3');
// ของหมด: ความไว้ใจตกตามบันทึกคืนนั้น
await boot({day:1,slot:2,phase:'sleep',stk:{food:2,water:30,fuel:30},trust:60},[]);await p.locator('[data-a=sleep]').click();
const tr=await p.evaluate(()=>({t:__game.S.trust,f:__game.S.stk.food,s:__game.S.flags.short,log:document.body.innerText}));
ok(tr.f===0&&tr.s&&/ข้าวหมด/.test(tr.log),'อาหารไม่พอ: เหลือ 0 และบันทึกบอกว่าข้าวหมด');
// ไลน์เงียบเมื่อแบตหมด
await boot({day:2,slot:0,phase:'dusk',flags:{dead:1},stk:{food:20,water:20,fuel:0}},[]);await p.locator('[data-a=dusk]').click();
ok(/แบตทั้งตึกหมด/.test(await p.locator('body').innerText())&&await p.evaluate(()=>__game.S.chat.ms.length===1),'แบตหมดทั้งตึก ไลน์กลุ่มคืนนั้นเหลือข้อความระบบข้อเดียว');
// ---------- 3 กระดานลำดับเหตุการณ์ ----------
await boot({day:3,slot:0},['padlock','tlLock','tlDark','pillPouch','riderSlip']);await tab('file');
const strip=await p.locator('.strip').innerText();ok(/บิ๊ก/.test(strip)&&(await p.locator('.sus.clear').count())>=1,'แถบผู้ต้องสงสัย: บิ๊กพ้นข้อสงสัยเมื่อมีใบส่งของ');
const place=async(a,t,w,c)=>{await tab('file');await p.locator('[data-a=sheet][data-s=chain]').click();await p.locator(`[data-a=chsel][data-id=${a}]`).click();
  for(const [k,v] of [['t',t],['w',w],['c',c]])await p.locator(`[data-a=chpick][data-k=${k}][data-v="${v}"]`).click();const s0=await p.evaluate(()=>__game.S.slot);
  await p.locator('[data-a=chgo]').click();return {s0,s:await p.evaluate(()=>__game.S.slot),ch:await p.evaluate(()=>__game.S.chain.slice()),t:await p.evaluate(()=>__game.S.last.text)}};
let r=await place('num','00:10','num','pillPouch');ok(r.s===r.s0+1&&!r.ch.length&&r.t.includes(K.chain.missC),'วางหลักฐานผิดชิ้น: เสียหนึ่งช่วง บอกว่าหลักฐานไม่ตรง');
r=await place('num','00:10','moo','tlLock');ok(r.s===r.s0+1&&!r.ch.length&&r.t.includes(K.chain.missW),'หลักฐานถูกแต่คนผิด: บอกว่าไม่ได้ชี้ไปที่คนนี้');
r=await place('num','00:40','num','tlLock');ok(r.s===r.s0+1&&!r.ch.length&&r.t.includes(K.chain.missT),'หลักฐานและคนถูกแต่เวลาผิด: บอกว่าเวลาไม่ตรง');
await boot({day:3,slot:0},['padlock','tlLock','tlDark','pillPouch']);
r=await place('num','00:10','num','tlLock');ok(r.s===r.s0&&r.ch.includes('num'),'วางถูก: ขึ้นกระดาน ไม่ใช้ช่วง');
await tab('file');await p.locator('[data-a=sheet][data-s=chain]').click();
ok(await p.locator('.chl.ok').count()===1&&(await p.locator('[data-a=chsel]').count())>=2,'กระดานแสดงชิ้นที่โยงแล้ว และชิ้นที่เปิดให้โยงต่อ');
ok(/ยังไม่รู้ว่ามีชิ้นนี้/.test(await p.locator('.chain').innerText()),'ชิ้นที่ยังไม่มีหลักฐานแสดงคำใบ้ ไม่บอกคน');
await p.locator('#sheet [data-a=close]').click().catch(()=>{});
await boot({day:3,slot:0,chain:['jiw','num','moo']},['nudgeJiw','keyGiven','saveFuel']);await tab('file');
ok(/ชื่อเธออยู่ข้าง 3 ชิ้น/.test(await p.locator('.strip').innerText()),'แถบผู้ต้องสงสัย: ลำดวนขึ้นว่ามีชื่ออยู่ข้างสามชิ้น');
// ---------- 6 ป้ายปุ่ม ----------
const KEY=Object.keys(C).filter(c=>C[c].boss||C[c].hand).map(c=>C[c].t);let unl=[],leak=[];
for(const [d,cl] of [[1,[]],[2,['padlock','wetNote','lamNight','medLog','pillPouch']],[4,['lamNight','boxStamp','fuelGap','mooNight']]]){await boot({day:d,slot:0},cl);
  for(const t of ['dorm','people','file']){await tab(t);const L=await p.evaluate(()=>[...document.querySelectorAll('#main button,#stats button')].filter(b=>b.offsetParent).map(b=>({t:b.innerText.trim(),a:b.dataset.a})));
    L.forEach(x=>{if(!x.t)unl.push(t+':'+x.a);if(!['doc','sheet','recheck','cl'].includes(x.a))KEY.forEach(k=>{if(x.t.includes(k))leak.push(x.t.slice(0,40)+' ⊃ '+k)})})}}
ok(!unl.length,'ทุกปุ่มมีป้าย '+unl.slice(0,5).join(' '));ok(!leak.length,'ไม่มีป้ายปุ่มไหนบอกชื่อหลักฐานสำคัญ '+leak.slice(0,3).join(' | '));
// ---------- 5 โหลดไฟล์เฉพาะตอน ----------
const ORDER=await p.evaluate(()=>Object.keys(CASES));
for(const id of ORDER){const q=await b.newPage();const e2=[];q.on('pageerror',e=>e2.push(e.message));const got=[];q.on('request',x=>{const m=/\/(case|life)(\d+)\.js/.exec(x.url());if(m)got.push(m[1]+m[2])});
  await q.goto(BASE);await q.evaluate(id=>{localStorage.clear();localStorage.setItem('dormcase_cur',id)},id);got.length=0;await q.reload();await q.waitForFunction(()=>window.CASE&&CASE.C);
  const r=await q.evaluate(id=>({id:CASE.id,stubs:Object.keys(CASES).filter(k=>k!==id&&!CASES[k].C).length,n:Object.keys(CASES).length}),id);
  ok(r.id===id&&r.stubs===r.n-1&&got.every(g=>g.replace(/^(case|life)/,'')===id.slice(1))&&!e2.length,`ตอน ${id}: โหลดเฉพาะไฟล์ของตอนนี้ (${got.join(',')}) อีก ${r.stubs} ตอนเป็นแค่รายการ`);await q.close()}
// เมนู สมุดคดี และความสำเร็จทำงานจากรายการ (ยังไม่โหลดไฟล์ตอนอื่น)
{const q=await b.newPage();await q.addInitScript(INPAGE);const e2=[];q.on('pageerror',e=>e2.push(e.message));await q.goto(BASE);await q.evaluate(()=>{localStorage.clear();localStorage.setItem('dormcase_cur','s1')});await q.reload();
  await q.waitForFunction(()=>window.__game&&__game.S);await q.locator('[data-a=menu]').first().click().catch(()=>{});const mt=await q.locator('body').innerText();
  ok(/น้ำท่วมซอย/.test(mt)&&!e2.length,'เมนูเลือกตอนแสดงตอนที่ 5 จากรายการ');
  {const x=q.locator('[data-a=book]').first();ok(await x.count(),'มีปุ่มสมุดคดี');if(await x.count()){await x.click();await q.waitForTimeout(80);const bt=await q.locator('body').innerText();
    ok(!e2.length&&/น้ำท่วมซอย/.test(bt)&&/ห้าห่วงครบโซ่/.test(bt),'สมุดคดีและความสำเร็จของตอนที่ 5 แสดงจากรายการ โดยยังไม่โหลดไฟล์ตอนที่ 5 ('+(await q.evaluate(()=>!CASES.s5.C))+')');await q.locator('[data-a=bookback]').first().click().catch(()=>{})}}
  // เลือกตอนที่ 5 จากเมนู: ขึ้นกำลังโหลด แล้วเข้าเกม
  const sb=q.locator('[data-a=season][data-id=s5]').first();if(await sb.count()){await sb.click();await q.waitForFunction(()=>window.CASE&&CASE.id==='s5'&&CASE.C,null,{timeout:5000});ok(!e2.length,'เลือกตอนที่ 5 จากเมนู โหลดไฟล์แล้วเข้าเกมได้')}else ok(false,'ไม่พบปุ่มเลือกตอนที่ 5');
  await q.close()}
// เล่นต่อจากเซฟ: เซฟวันที่ 3 ของตอนที่ 5 เปิดหน้าใหม่แล้วอยู่ที่เดิม
await boot({day:3,slot:1,chain:['jiw']},['pillPouch','padlock']);
{const q=await p.context().newPage();await q.goto(BASE);await q.waitForFunction(()=>window.__game&&__game.S);const r=await q.evaluate(()=>({id:CASE.id,d:__game.S.day,s:__game.S.slot,c:__game.S.chain}));
  ok(r.id==='s5'&&r.d===3&&r.s===1&&r.c[0]==='jiw','เปิดหน้าใหม่ เล่นต่อจากเซฟตอนที่ 5 วันที่ 3 พร้อมกระดาน');await q.close()}
// โหลดพลาด: ไฟล์ตอนที่ 5 โหลดไม่ขึ้นครั้งแรก ต้องเห็นปุ่มลองใหม่ แล้วลองใหม่ได้
{const q=await b.newPage();const e2=[];q.on('pageerror',e=>e2.push(e.message));let fails=1;
  await q.route(/case5\.js/,rt=>{if(fails-->0)return rt.abort();return rt.continue()});
  await q.goto(BASE);await q.evaluate(()=>{localStorage.clear();localStorage.setItem('dormcase_cur','s1')});await q.reload();await q.waitForFunction(()=>window.__game&&__game.S);
  await q.locator('[data-a=menu]').first().click().catch(()=>{});await q.locator('[data-a=season][data-id=s5]').first().click();
  await q.waitForSelector('[data-a=epretry]',{timeout:5000}).catch(()=>{});const has=await q.locator('[data-a=epretry]').count();const tx=has?await q.locator('body').innerText():'';
  ok(has&&/ลองใหม่/.test(tx),'โหลดไฟล์ตอนที่ 5 ไม่ขึ้น: แสดงปุ่มลองใหม่');
  if(has){await q.locator('[data-a=epretry]').click();await q.waitForFunction(()=>window.CASE&&CASE.id==='s5'&&CASE.C,null,{timeout:5000}).catch(()=>{});ok(await q.evaluate(()=>window.CASE&&CASE.id==='s5'),'กดลองใหม่แล้วโหลดตอนที่ 5 ได้')}
  ok(!e2.length,'ไม่มีข้อผิดพลาดในหน้าระหว่างโหลดพลาด '+e2.slice(0,2));await q.close()}
// โหลดพลาดตอนเปิดเซฟ (ไฟล์ของเซฟที่ค้างไว้โหลดไม่ขึ้น)
await boot({day:3,slot:1},['padlock']);
{const q=await p.context().newPage();let fails=2;await q.route(/life5\.js/,rt=>{if(fails-->0)return rt.abort();return rt.continue()});
  await q.goto(BASE);await q.waitForSelector('[data-a=epretry],.loading',{timeout:5000}).catch(()=>{});const has=await q.locator('[data-a=epretry]').count();
  ok(has,'เปิดเซฟตอนที่ 5 แล้วไฟล์โหลดไม่ขึ้น: แสดงปุ่มลองใหม่');if(has){await q.locator('[data-a=epretry]').click();await q.waitForFunction(()=>window.__game&&__game.S&&CASE.id==='s5',null,{timeout:5000}).catch(()=>{});
    ok(await q.evaluate(()=>window.__game&&__game.S&&__game.S.day===3&&!!CASE.chat&&!!CASE.arcs),'ลองใหม่แล้วกลับมาที่เซฟเดิม วันที่ 3 พร้อมไฟล์ชีวิตในหอ')}await q.close()}
ok(!errs.length,'ไม่มีข้อผิดพลาดในหน้า '+errs.slice(0,3));
srv.close();await b.close();console.log('fail',bad);process.exit(bad?1:0)})();
