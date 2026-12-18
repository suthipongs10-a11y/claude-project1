// node tests/ends_s1.js  บังคับสถานะเพื่อเปิดตอนจบทุกแบบของซีซัน 1 (รวมแพะทุกคน) ผ่านแบบฟอร์มสรุปคดี
const {INPAGE,TRUE}=require('./lib');
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage();await p.addInitScript(INPAGE);
const errs=[];p.on('pageerror',e=>errs.push(e.message));let bad=0;
const URL='file://'+process.cwd()+'/index.html';
// form: ช่องที่จะกรอก (boss 'none' = ไม่มีใครอยู่เบื้องหลัง) แล้วกดปุ่มที่มีข้อความใน clicks ต่อ
const run=async(name,want,setup,form,clicks,form2)=>{await p.goto(URL);await p.evaluate(()=>{localStorage.clear();localStorage.setItem('dormcase_cur','s1')});await p.reload();
  await p.click('[data-a=start]');
  await p.evaluate(s=>{const S=__game.S;Object.assign(S,{day:7,slot:3,phase:'accuse',tab:'file'},s.set||{});const C=CASE.C;
    S.clues=s.clues==='all'?Object.keys(C):s.clues==='hand'?Object.keys(C).filter(k=>C[k].hand&&!C[k].boss):s.clues||[];},setup);
  await p.click('[data-tab=file]');
  const miss=await p.evaluate(f=>__fill(f),form);if(miss.length)console.log(name,'MISSING slot',miss);
  if(!await p.evaluate(()=>__submit()))console.log(name,'submit disabled');
  for(const t of clicks){const l=p.locator('button:not([disabled])',{hasText:t}).first();if(!await l.count()){console.log(name,'MISSING',t);break}await l.click()}
  if(form2){await p.evaluate(f=>__fill(f),form2);await p.evaluate(()=>__submit())}
  const t=await p.locator('.endtitle').count()?(await p.locator('.endtitle').textContent()).trim():'(no ending)';
  const ok=t.includes(want);if(!ok)bad++;const sl=await p.locator('.slots').count()?(await p.locator('.slots').innerText()).replace(/\s+/g,' '):'(no slots)';
  console.log((ok?'ok  ':'FAIL')+' '+name.padEnd(9),'→',t,'\n      ',sl)};
const T=TRUE.s1,none=w=>({doer:w,boss:'none'});
await run('best','ไม่ขาย',{clues:'all',set:{trust:60}},T,['เรียกผู้เช่า']);
await run('bestHoles','เขาหนีไปได้',{clues:'all',set:{trust:60}},{doer:'keng',method:'?',motive:'?',boss:'wit'},['เรียกผู้เช่า']);
await run('ran','เขาหนีไปได้',{clues:'all',set:{trust:40}},T,['เรียกผู้เช่า']);
await run('quiet','ปิดคดีเงียบ',{clues:'all'},T,['ส่งทุกอย่าง']);
await run('quiet2','ปิดคดีเงียบ',{clues:'all',set:{heat:80}},T,['เผชิญหน้า']);
await run('burn','กองไฟ',{clues:['shopcam','billPayer','contract','ledger','key303'],set:{heat:80}},{doer:'chom',motive:'bill',boss:'wit'},['เผชิญหน้า']);
await run('reach','เอื้อมไม่ถึง',{clues:['shopcam']},{doer:'chom',boss:'wit'},[]);
await run('hand','แค่มือ',{clues:'hand'},none('chom'),['รับคำสารภาพ']);
await run('handback','แพะ',{clues:'hand'},none('chom'),['กลับไปดูแฟ้ม'],none('mint'));
for(const w of ['mint','ton','sri','keng','chom','mor','rider','lock'])await run('goat '+w,'แพะ',{clues:[]},none(w),[]);
await run('goatH','แพะ',{clues:[],set:{flags:{hong:1}}},{doer:'chom',boss:'hong'},[]);
// empty: trust low at night
await p.goto(URL);await p.evaluate(()=>{localStorage.clear();localStorage.setItem('dormcase_cur','s1')});await p.reload();await p.click('[data-a=start]');
await p.evaluate(()=>{Object.assign(__game.S,{trust:8,slot:3,phase:'sleep'})});
await p.evaluate(()=>document.querySelector('[data-tab=dorm]').click());await p.locator('[data-a=sleep]').click();
{const t=await p.locator('.endtitle').count()?(await p.locator('.endtitle').textContent()).trim():'(no ending)';const ok=t.includes('หอร้าง');if(!ok)bad++;console.log((ok?'ok  ':'FAIL')+' empty     →',t)}
console.log('errors',errs,'fail',bad);await b.close();process.exit(bad||errs.length?1:0)})()
