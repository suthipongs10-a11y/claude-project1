// node tests/ends_s2.js  บังคับสถานะเพื่อเปิดตอนจบทุกแบบของซีซัน 2 (รวมแพะทุกคน) ผ่านแบบฟอร์มสรุปคดี
const {INPAGE,TRUE}=require('./lib');
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage();await p.addInitScript(INPAGE);
const errs=[];p.on('pageerror',e=>errs.push(e.message));let bad=0;
const URL='file://'+process.cwd()+'/index.html';
// ตั้งสถานะ เซฟลง localStorage แล้วโหลดหน้าใหม่ เกมจะกลับมาที่สถานะนั้นเอง จากนั้นกรอกแบบฟอร์ม (form) และกดปุ่ม (clicks)
const run=async(name,want,setup,form,clicks,form2)=>{await p.goto(URL);await p.evaluate(()=>{localStorage.clear();localStorage.setItem('dormcase_cur','s2')});await p.reload();
  await p.click('[data-a=start]');
  await p.evaluate(s=>{const S=__game.S;const C=CASE.C;
    Object.assign(S,{day:7,slot:3,phase:'accuse',tab:'file'},s.set||{});
    S.clues=Array.isArray(s.clues)?s.clues:s.clues==='all'?Object.keys(C):s.clues==='hand'?Object.keys(C).filter(k=>C[k].hand):s.clues||[];
    localStorage.setItem(CASE.save,JSON.stringify(S))},setup);
  await p.reload();await p.locator('[data-tab=file]').click({timeout:1500}).catch(()=>{});
  if(form){const miss=await p.evaluate(f=>__fill(f),form);if(miss.length)console.log(name,'MISSING slot',miss);if(!await p.evaluate(()=>__submit()))console.log(name,'submit disabled')}
  for(const t of clicks){const l=p.locator('button:not([disabled])',{hasText:t}).first();if(!await l.count()){console.log(name,'MISSING',t);break}await l.click();await p.waitForTimeout(20)}
  if(form2){await p.evaluate(f=>__fill(f),form2);await p.evaluate(()=>__submit())}
  const t=await p.locator('.endtitle').count()?(await p.locator('.endtitle').textContent()).trim():'(no ending)';
  const body=(await p.locator('.card').first().textContent()).length;const ok=t.includes(want);if(!ok)bad++;
  const v=await p.locator('.verdict').count()?(await p.locator('.verdict').innerText()).replace(/\s+/g,' ').trim():'(no verdict)';
  console.log((ok?'ok  ':'FAIL')+' '+name.padEnd(10),'→',t,'| text chars',body,'\n      ',v)};
const ALL='all';const HAND=await (async()=>{await p.goto(URL);await p.evaluate(()=>localStorage.setItem('dormcase_cur','s2'));await p.reload();return p.evaluate(()=>Object.keys(CASES.s2.C).filter(k=>CASES.s2.C[k].hand))})();
const T=TRUE.s2,none=w=>({doer:w,boss:'none'});
await run('best','สหกรณ์คืน',{clues:ALL,set:{trust:60}},T,['เปิดหลักฐานกลางที่ประชุม']);
await run('bestAlt','สหกรณ์คืน',{clues:ALL,set:{trust:60}},{doer:'kru',method:'forms',motive:'son',boss:'none'},['เปิดหลักฐานกลางที่ประชุม']);
await run('bestHoles','น้ำตาครู',{clues:ALL,set:{trust:60}},{doer:'tee',method:'scare',motive:'?',boss:'kru'},['เปิดหลักฐานกลางที่ประชุม']);
await run('tears','น้ำตาครู',{clues:ALL,set:{trust:40}},T,['เปิดหลักฐานกลางที่ประชุม']);
await run('quiet','ปิดบัญชีเงียบ',{clues:ALL},T,['ส่งแฟ้มให้ผู้ตรวจ']);
await run('quietFace','ปิดบัญชีเงียบ',{clues:ALL,set:{heat:80}},T,['ไปเคาะห้อง 302']);
await run('room302','ห้อง 302',{clues:['ghost14','deadLoan','blankForms','teeBook','voice'],set:{heat:80}},{doer:'thana',method:'forms',motive:'son',boss:'kru'},['ไปเคาะห้อง 302']);
await run('reach','เอื้อมไม่ถึง',{clues:['ghost14','voice']},{doer:'thana',boss:'kru'},[]);
await run('shield','แค่โล่',{clues:'hand'},none('thana'),['ยื่นเรื่องร้องเรียน']);
await run('shieldBack','แพะรับบาป',{clues:[...HAND,'teeThreat']},none('thana'),['กลับไปดูแฟ้ม'],{doer:'thana',boss:'tee'});
for(const w of ['noon','boon','tee','thana','mor','rider','junk'])await run('goat '+w,'แพะรับบาป',{clues:['teeThreat']},none(w),[]);
// led: แพรถูกพบแล้ว แต่ถูกจับตาสูง คืนที่ 4 หมวดค้นดาดฟ้า
await run('led','พาเขาไปถึงเธอ',{clues:['praeFound','chomHide'],set:{day:4,slot:3,phase:'node',node:'n4',after:'sleep',heat:65,flags:{}}},null,['วิ่งขึ้นไปพาแพรหนีเอง']);
// empty: ความไว้ใจต่ำตอนเข้านอน
await p.goto(URL);await p.evaluate(()=>{localStorage.clear();localStorage.setItem('dormcase_cur','s2')});await p.reload();await p.click('[data-a=start]');
await p.evaluate(()=>{Object.assign(__game.S,{day:3,trust:8,slot:3,phase:'sleep'})});
await p.evaluate(()=>document.querySelector('[data-tab=dorm]').click());await p.locator('[data-a=sleep]').click();
{const t=await p.locator('.endtitle').count()?(await p.locator('.endtitle').textContent()).trim():'(no ending)';const ok=t.includes('หอร้าง');if(!ok)bad++;console.log((ok?'ok  ':'FAIL')+' empty      →',t)}
console.log('errors',errs,'fail',bad);await b.close();process.exit(bad||errs.length?1:0)})()
