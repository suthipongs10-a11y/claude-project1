// node tests/route_s1.js [โฟลเดอร์ภาพ]  เปิดด้วย ?norand=1&seed=1 (ไม่มีบิลหรือแขกสุ่ม แชตกลุ่มเหมือนเดิมทุกครั้ง)
//  เส้นทางที่ผู้เล่นตามเบาะแสจนถึงตอนจบดีที่สุดของซีซัน 1 แล้วยื่นสรุปคดีที่ถูกครบสี่ช่อง
const {INPAGE,TRUE}=require('./lib');
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:420,height:900},deviceScaleFactor:1});await p.addInitScript(INPAGE);
const SP=process.argv[2];const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()==='error'&&errs.push(m.text()));
await p.goto('file://'+process.cwd()+'/index.html?norand=1&seed=1');await p.evaluate(()=>{localStorage.clear();localStorage.setItem('dormcase_cur','s1')});await p.reload();let n=0,miss=0;
// มินิเกมที่ขึ้นระหว่างทาง: เล่นให้ชนะผ่านตัวควบคุมของเกม (กดปุ่มจริงในกล่องมินิเกม) เส้นทางจึงเหมือนเดิมทุกครั้ง
const MGS=[];const mg=async()=>{const o=await p.evaluate(()=>window.__mg&&__mg.open());if(!o)return;MGS.push(o.id+':'+o.type);await p.evaluate(()=>__mg.solve());await p.waitForTimeout(30)};
const c=async t=>{const l=p.locator('button:not([disabled])',{hasText:t}).first();if(!await l.count()){miss++;console.log('MISSING',t,JSON.stringify(await p.evaluate(()=>({d:__game.S.day,s:__game.S.slot,ph:__game.S.phase,node:__game.S.node}))));return}await l.click();await p.waitForTimeout(60);await mg();};
const shot=async()=>{if(!SP)return;await p.waitForTimeout(250);await p.screenshot({path:`${SP}/s${++n}.png`})};
const tab=async t=>{await p.click(`[data-tab=${t}]`);await p.waitForTimeout(40)};
const talk=async(w,t)=>{await tab('people');await p.locator(`[data-w=${w}]`).click();await p.waitForTimeout(60);if(n<9&&['wit','aoy','prae'].includes(w))await shot();await c(t)};
const ins=async t=>{await tab('dorm');await c(t)};
// ไลน์กลุ่มตอนค่ำ: ตอบเรื่องร้องเรียนด้วย Q (ค่าเริ่มต้นไกล่เกลี่ย) แล้วปิดโทรศัพท์ ก่อนเหตุการณ์กลางดึก
const night=async(t,Q)=>{await c('ปิดไฟออฟฟิศ');await shot();await p.evaluate(k=>__chat(k),Q||'mediate');await c(t);await c('รอให้เช้า')};
await c('รับกุญแจหอ');
await ins('ห้องสำนักงาน');await shot();await ins('เครื่องบันทึกกล้อง');await talk('ton','ถามเรื่องไลฟ์');await night('ขึ้นไปดู');
await c('เรียกช่างด่วน');await talk('ton','ขอดูคลิป');await talk('sri','ขอคำแนะนำ');await talk('sri','ถามว่าคืนนั้น');await night('เก็บไว้เป็นหลักฐาน');
await c('เชิญออกไป');await talk('ton','นั่งดูเขา');await ins('ป้อมยาม');await shot();await ins('ป้อมยาม');await night('ล็อกกลอน');
await c('ติดไฟทางเดิน');await talk('aoy','ซื้อของ');await talk('aoy','ขอดูภาพ');await ins('ลานจอดรถ');await shot();await night('ฝากป้าศรี');
await c('เล่าความจริง');await talk('hong','ชวนคุย');await talk('hong','ถ้าป้ารู้');await talk('sri','ขอกุญแจ');await night('ดึงแกเข้าห้อง');
await c(/ออกรถ|ซื้อถังใหม่/);await ins('ห้อง 303');await shot();await ins('ห้องปั๊มน้ำ');await shot();await talk('wit','ขอบคุณ');await night('ล็อกห้อง 303');
await c('ให้คุณเก่งผ่อน');
// วันสุดท้าย: เงินเหลือไม่พอซ่อมหอ จึงเก็บค่าเช่า แล้วจ่ายแม่หมอเปิดไพ่หนึ่งครั้ง
await ins('ตามเก็บค่าเช่า');await tab('people');await c('ดูดวง');console.log('ดูดวงชี้ไปที่',await p.evaluate(()=>__game.S.flags.hintTo));await ins('ทำตัวเงียบ');
await tab('file');if(SP)await p.screenshot({path:`${SP}/file.png`,fullPage:true});
console.log(JSON.stringify(await p.evaluate(()=>{const S=__game.S;return{day:S.day,phase:S.phase,trust:S.trust,heat:S.heat,money:S.money,n:S.clues.length,boss:CASE.cnt(S,'boss'),hand:CASE.cnt(S,'hand')}})));
const fill=await p.evaluate(t=>__fill(t),TRUE.s1);if(fill.length){miss++;console.log('ช่องที่เลือกไม่ได้',fill)}
console.log('คะแนนร่าง',JSON.stringify(await p.evaluate(()=>__game.score().n)));
if(!await p.evaluate(()=>__submit())){miss++;console.log('ยื่นไม่ได้')}await shot();await c('เรียกผู้เช่าทุกห้อง');await p.waitForTimeout(100);if(SP)await p.screenshot({path:`${SP}/end.png`,fullPage:true});
const end=await p.locator('.endtitle').count()?await p.locator('.endtitle').textContent():'(ไม่ถึงตอนจบ)',sub=await p.evaluate(()=>__game.S.sub);
console.log('มินิเกมที่เล่นชนะ:',MGS.join(' '));console.log('ตอนจบ:',end,'| สรุปถูก',sub&&sub.n,'/4 | ปุ่มที่หาไม่เจอ',miss,'| errors',errs);await b.close();process.exit(end==='หอจันทร์แรมไม่ขาย'&&sub&&sub.n===4&&!miss&&!errs.length?0:1)})()
