// node tests/ends_s3.js  บังคับสถานะเพื่อเปิดตอนจบทุกแบบของซีซัน 3 (รวมแพะทุกคนและตอนจบเฉพาะซีซัน) พิมพ์ผลการชี้ตัวของแต่ละแบบ
const {INPAGE,TRUE}=require('./lib');
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage();await p.addInitScript(INPAGE);
const errs=[];p.on('pageerror',e=>errs.push(e.message));let bad=0;
const URL='file://'+process.cwd()+'/index.html';
// ตั้งสถานะ เซฟลง localStorage แล้วโหลดหน้าใหม่ เกมจะกลับมาที่สถานะนั้นเอง จากนั้นกรอกแบบฟอร์ม (form) และกดปุ่ม (clicks)
const run=async(name,want,setup,form,clicks,form2,clicks2)=>{await p.goto(URL);await p.evaluate(()=>{localStorage.clear();localStorage.setItem('dormcase_cur','s3')});await p.reload();
  await p.click('[data-a=start]');
  await p.evaluate(s=>{const S=__game.S;const C=CASE.C;
    Object.assign(S,{day:7,slot:3,phase:'accuse',tab:'file'},s.set||{});
    S.clues=Array.isArray(s.clues)?s.clues:s.clues==='all'?Object.keys(C):s.clues==='hand'?Object.keys(C).filter(k=>C[k].hand):s.clues||[];
    localStorage.setItem(CASE.save,JSON.stringify(S))},setup);
  await p.reload();await p.locator('[data-tab=file]').click({timeout:1500}).catch(()=>{});
  if(form){const miss=await p.evaluate(f=>__fill(f),form);if(miss.length)console.log(name,'MISSING slot',miss);if(!await p.evaluate(()=>__submit()))console.log(name,'submit disabled')}
  for(const t of clicks){const l=p.locator('button:not([disabled])',{hasText:t}).first();if(!await l.count()){console.log(name,'MISSING',t);break}await l.click();await p.waitForTimeout(20)}
  if(form2){await p.evaluate(f=>__fill(f),form2);await p.evaluate(()=>__submit())}
  for(const t of clicks2||[]){const l=p.locator('button:not([disabled])',{hasText:t}).first();if(!await l.count()){console.log(name,'MISSING',t);break}await l.click();await p.waitForTimeout(20)}
  const t=await p.locator('.endtitle').count()?(await p.locator('.endtitle').textContent()).trim():'(no ending)';
  const body=(await p.locator('.card').first().textContent()).length;const ok=t.includes(want);if(!ok)bad++;
  const v=await p.locator('.verdict').count()?(await p.locator('.verdict').innerText()).replace(/\s+/g,' ').trim():'(no verdict)';
  console.log((ok?'ok  ':'FAIL')+' '+name.padEnd(12),'→',t,'| text chars',body,'\n      ',v)};
const ALL='all';const HAND=await (async()=>{await p.goto(URL);await p.evaluate(()=>localStorage.setItem('dormcase_cur','s3'));await p.reload();return p.evaluate(()=>Object.keys(CASES.s3.C).filter(k=>CASES.s3.C[k].hand))})();
const T=TRUE.s3,none=w=>({doer:w,boss:'none'});
const BOSS4=['koratNews','morNat','natAsks','rxLog','hatch','wetInk','sisterId'];
await run('best','ไฟติด',{clues:ALL,set:{trust:60}},T,['เปิดหลักฐานกลางงาน']);
await run('bestAlt','ไฟติด',{clues:ALL,set:{trust:60}},{doer:'fon',method:'cut',motive:'owe',boss:'nat'},['เปิดหลักฐานกลางงาน']);
await run('bestSafe','ไฟติด',{clues:ALL,set:{trust:60,flags:{duen:'safe'}}},T,['เปิดหลักฐานกลางงาน']);
await run('charmTrust','หมอพูดเก่งกว่า',{clues:ALL,set:{trust:40}},T,['เปิดหลักฐานกลางงาน']);
await run('charmLoan','หมอพูดเก่งกว่า',{clues:ALL,set:{trust:62,flags:{natLoan:1}}},T,['เปิดหลักฐานกลางงาน']);
await run('charmNoDuen','หมอพูดเก่งกว่า',{clues:BOSS4,set:{trust:70}},{doer:'duen',method:'staged',motive:'sister',boss:'nat'},['เปิดหลักฐานกลางงาน']);
await run('quiet','ปิดบัญชีเงียบ',{clues:ALL},T,['ส่งแฟ้มทั้งหมด']);
await run('quietFace','ปิดบัญชีเงียบ',{clues:ALL,set:{heat:80}},T,['ไปพบหมอนัท']);
await run('clinic','ห้องตรวจหลังคลินิก',{clues:BOSS4,set:{heat:80}},{doer:'duen',method:'staged',motive:'sister',boss:'nat'},['ไปพบหมอนัท']);
await run('reach','เอื้อมไม่ถึง',{clues:['koratNews','natAsks','hatch']},{doer:'duen',boss:'nat'},[]);
await run('handonly','แค่คนถือกุญแจ',{clues:'hand'},none('fon'),['แจ้งตำรวจให้มาจับฝน']);
// ขอให้ฝนเป็นพยาน แล้วกลับไปแก้สรุปเป็นหมอนัท
await run('fonWitness','ปิดบัญชีเงียบ',{clues:[...HAND,'koratNews','morNat','natAsks','hatch','duenFound'],set:{trust:62}},none('fon'),['ขอให้ฝนเป็นพยาน'],{doer:'fon',method:'cut',motive:'owe',boss:'nat'},['ส่งแฟ้มทั้งหมด']);
await run('frameEk','ของที่ถูกวาง',{clues:['shirt','argue','stain']},{doer:'ek',method:'dragged',motive:'jealous',boss:'none'},[]);
await run('frameTo','ของที่ถูกวาง',{clues:['iou','toThreat','stain']},{doer:'to',method:'debt',motive:'debt',boss:'none'},[]);
await run('goatEkRe','แพะรับบาป',{clues:['shirt','argue','stain','lockerKey']},none('ek'),[]);
for(const w of ['fon','ek','to','meen','duen','mor','rider'])await run('goat '+w,'แพะรับบาป',{clues:['toThreat']},none(w),[]);
// ตอนจบเฉพาะซีซัน: บอกที่ซ่อนผิดคน
const node=async(name,want,set,clues,pick)=>{await p.goto(URL);await p.evaluate(()=>{localStorage.clear();localStorage.setItem('dormcase_cur','s3')});await p.reload();await p.click('[data-a=start]');
  await p.evaluate(([s,c])=>{const S=__game.S;Object.assign(S,s);S.clues=c;localStorage.setItem(CASE.save,JSON.stringify(S))},[set,clues]);await p.reload();
  const l=p.locator('button:not([disabled])',{hasText:pick}).first();if(await l.count())await l.click();else console.log(name,'MISSING',pick);await p.waitForTimeout(30);
  const t=await p.locator('.endtitle').count()?(await p.locator('.endtitle').textContent()).trim():'(no ending)';const ok=t.includes(want);if(!ok)bad++;
  const v=await p.locator('.verdict').count()?(await p.locator('.verdict').innerText()).replace(/\s+/g,' ').trim():'(no verdict)';
  console.log((ok?'ok  ':'FAIL')+' '+name.padEnd(12),'→',t,'\n      ',v)};
await node('deliverNat','พาเขาไปถึงเธอ',{day:5,slot:1,phase:'node',node:'x_found',after:'place',flags:{}},['duenFound','atm'],'โทรบอกหมอนัท');
await node('deliverHunt','พาเขาไปถึงเธอ',{day:5,slot:3,phase:'node',node:'n5',after:'sleep',heat:70,flags:{duen:'hide'}},['duenFound','atm'],'วิ่งไปพาเดือนหนีเอง');
await node('deliverTea','พาเขาไปถึงเธอ',{day:6,slot:3,phase:'node',node:'n6',after:'sleep',heat:20,flags:{duen:'hide'}},['duenFound','atm'],'เล่าให้หมอฟังทุกอย่าง');
await node('publishMeen','ข่าวออกก่อนเวลา',{day:5,slot:1,phase:'node',node:'x_found',after:'place',flags:{}},['duenFound','atm'],'ส่งข่าวให้มีน');
await node('publishNews','ข่าวออกก่อนเวลา',{day:6,slot:0,phase:'node',node:'x_news',after:'play',trust:40,flags:{meen1:1,meen2:1,meen4:1}},['atm'],'ปล่อยข่าวไป');
// empty: ความไว้ใจต่ำตอนเข้านอน
await p.goto(URL);await p.evaluate(()=>{localStorage.clear();localStorage.setItem('dormcase_cur','s3')});await p.reload();await p.click('[data-a=start]');
await p.evaluate(()=>{Object.assign(__game.S,{day:3,trust:8,slot:3,phase:'sleep'})});
await p.evaluate(()=>document.querySelector('[data-tab=dorm]').click());await p.locator('[data-a=sleep]').click();
{const t=await p.locator('.endtitle').count()?(await p.locator('.endtitle').textContent()).trim():'(no ending)';const ok=t.includes('หอร้าง');if(!ok)bad++;console.log((ok?'ok  ':'FAIL')+' empty        →',t)}
console.log('errors',errs,'fail',bad);await b.close();process.exit(bad||errs.length?1:0)})()
