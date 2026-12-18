const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));
const all=Object.keys;
const run=async(name,setup,clicks)=>{await p.goto('file://'+process.cwd()+'/index.html');await p.evaluate(()=>localStorage.clear());await p.reload();
  await p.click('[data-a=start]');
  await p.evaluate(s=>{const S=__game.S;Object.assign(S,{day:7,slot:3,phase:'accuse',tab:'file'},s.set||{});const C=CASE.C;
    S.clues=s.clues==='all'?Object.keys(C):s.clues==='hand'?Object.keys(C).filter(k=>C[k].hand&&!C[k].boss):s.clues||[];},setup);
  await p.click('[data-tab=file]');
  for(const t of clicks){const l=p.locator('button:not([disabled])',{hasText:t}).first();if(!await l.count()){console.log(name,'MISSING',t);break}await l.click()}
  const t=await p.locator('.endtitle').count()?await p.locator('.endtitle').textContent():'(no ending)';
  const body=(await p.locator('.card').first().textContent()).length;console.log(name.padEnd(8),'→',t,'| text chars',body)};
await run('best',{clues:'all',set:{trust:60}},['คุณวิทย์','เรียกผู้เช่า']);
await run('ran',{clues:'all',set:{trust:40}},['คุณวิทย์','เรียกผู้เช่า']);
await run('quiet',{clues:'all'},['คุณวิทย์','ส่งทุกอย่าง']);
await run('quiet2',{clues:'all',set:{heat:80}},['คุณวิทย์','เผชิญหน้า']);
await run('burn',{clues:['shopcam','billPayer','contract','ledger','key303'],set:{heat:80}},['คุณวิทย์','เผชิญหน้า']);
await run('reach',{clues:['shopcam']},['คุณวิทย์']);
await run('hand',{clues:'hand'},['ลุงชม','รับคำสารภาพ']);
await run('handback',{clues:'hand'},['ลุงชม','กลับไปดูแฟ้ม','มิ้นท์']);
for(const w of ['มิ้นท์','ต้น','ป้าศรี','คุณเก่ง','ลุงชม','แม่หมอจันทร์เพ็ญ','บิ๊ก','ช่างเล็ก'])await run('goat',{clues:[]},[w]);
await run('goatH',{clues:[],set:{flags:{hong:1}}},['เจ๊หงส์']);
// empty: trust low at night
await p.goto('file://'+process.cwd()+'/index.html');await p.evaluate(()=>localStorage.clear());await p.reload();await p.click('[data-a=start]');
await p.evaluate(()=>{Object.assign(__game.S,{trust:8,slot:3,phase:'sleep'})});await p.click('[data-tab=dorm]',{force:true}).catch(()=>{});
await p.evaluate(()=>document.querySelector('[data-tab=dorm]').click());await p.locator('[data-a=sleep]').click();
console.log('empty    →',await p.locator('.endtitle').textContent());
console.log('errors',errs);await b.close()})()
