// node tests/ends_s2.js  บังคับสถานะเพื่อเปิดตอนจบทุกแบบของซีซัน 2 (รวมแพะทุกคน)
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));let bad=0;
const URL='file://'+process.cwd()+'/index.html';
// ตั้งสถานะ เซฟลง localStorage แล้วโหลดหน้าใหม่ เกมจะกลับมาที่สถานะนั้นเอง
const run=async(name,want,setup,clicks)=>{await p.goto(URL);await p.evaluate(()=>{localStorage.clear();localStorage.setItem('dormcase_cur','s2')});await p.reload();
  await p.click('[data-a=start]');
  await p.evaluate(s=>{const S=__game.S;const C=CASE.C;
    Object.assign(S,{day:7,slot:3,phase:'accuse',tab:'file'},s.set||{});
    S.clues=Array.isArray(s.clues)?s.clues:s.clues==='all'?Object.keys(C):s.clues==='hand'?Object.keys(C).filter(k=>C[k].hand):s.clues||[];
    localStorage.setItem(CASE.save,JSON.stringify(S))},setup);
  await p.reload();await p.locator('[data-tab=file]').click({timeout:1500}).catch(()=>{});
  for(const t of clicks){const l=p.locator('button:not([disabled])',{hasText:t}).first();if(!await l.count()){console.log(name,'MISSING',t);break}await l.click();await p.waitForTimeout(20)}
  const t=await p.locator('.endtitle').count()?(await p.locator('.endtitle').textContent()).trim():'(no ending)';
  const body=(await p.locator('.card').first().textContent()).length;const ok=t.includes(want);if(!ok)bad++;
  const v=await p.locator('.verdict').count()?(await p.locator('.verdict').textContent()).trim():'(no verdict)';
  console.log((ok?'ok  ':'FAIL')+' '+name.padEnd(10),'→',t,'| text chars',body,'\n      ',v)};
const ALL='all';const HAND=await (async()=>{await p.goto(URL);return p.evaluate(()=>Object.keys(CASES.s2.C).filter(k=>CASES.s2.C[k].hand))})();
await run('best','สหกรณ์คืน',{clues:ALL,set:{trust:60}},['ครูประเสริฐ','เปิดหลักฐานกลางที่ประชุม']);
await run('tears','น้ำตาครู',{clues:ALL,set:{trust:40}},['ครูประเสริฐ','เปิดหลักฐานกลางที่ประชุม']);
await run('quiet','ปิดบัญชีเงียบ',{clues:ALL},['ครูประเสริฐ','ส่งแฟ้มให้ผู้ตรวจ']);
await run('quietFace','ปิดบัญชีเงียบ',{clues:ALL,set:{heat:80}},['ครูประเสริฐ','ไปเคาะห้อง 302']);
await run('room302','ห้อง 302',{clues:['ghost14','deadLoan','blankForms','teeBook','voice'],set:{heat:80}},['ครูประเสริฐ','ไปเคาะห้อง 302']);
await run('reach','เอื้อมไม่ถึง',{clues:['ghost14','voice']},['ครูประเสริฐ']);
await run('shield','แค่โล่',{clues:'hand'},['หมวดธนา','ยื่นเรื่องร้องเรียน']);
await run('shieldBack','แพะรับบาป',{clues:[...HAND,'teeThreat']},['หมวดธนา','กลับไปดูแฟ้ม','เฮียตี๋']);
for(const w of ['นุ่น','คุณนายบุญเรือน','เฮียตี๋','หมวดธนา','แม่หมอจันทร์เพ็ญ','บิ๊ก','ตาหมาน'])await run('goat '+w,'แพะรับบาป',{clues:['teeThreat']},[w]);
// led: แพรถูกพบแล้ว แต่ถูกจับตาสูง คืนที่ 4 หมวดค้นดาดฟ้า
await run('led','พาเขาไปถึงเธอ',{clues:['praeFound','chomHide'],set:{day:4,slot:3,phase:'node',node:'n4',after:'sleep',heat:65,flags:{}}},['วิ่งขึ้นไปพาแพรหนีเอง']);
// empty: ความไว้ใจต่ำตอนเข้านอน
await p.goto(URL);await p.evaluate(()=>{localStorage.clear();localStorage.setItem('dormcase_cur','s2')});await p.reload();await p.click('[data-a=start]');
await p.evaluate(()=>{Object.assign(__game.S,{day:3,trust:8,slot:3,phase:'sleep'})});
await p.evaluate(()=>document.querySelector('[data-tab=dorm]').click());await p.locator('[data-a=sleep]').click();
{const t=await p.locator('.endtitle').count()?(await p.locator('.endtitle').textContent()).trim():'(no ending)';const ok=t.includes('หอร้าง');if(!ok)bad++;console.log((ok?'ok  ':'FAIL')+' empty      →',t)}
console.log('errors',errs,'fail',bad);await b.close();process.exit(bad||errs.length?1:0)})()
