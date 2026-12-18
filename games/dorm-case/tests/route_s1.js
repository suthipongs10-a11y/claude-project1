const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:420,height:900},deviceScaleFactor:1});
const SP=process.argv[2];const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()==='error'&&errs.push(m.text()));
await p.goto('file://'+process.cwd()+'/index.html');let n=0;
const c=async t=>{const l=p.locator('button:not([disabled])',{hasText:t}).first();if(!await l.count()){console.log('MISSING',t,JSON.stringify(await p.evaluate(()=>({d:__game.S.day,s:__game.S.slot,ph:__game.S.phase,node:__game.S.node}))));return}await l.click();await p.waitForTimeout(60)};
const shot=async()=>{await p.waitForTimeout(250);await p.screenshot({path:`${SP}/s${++n}.png`})};
const tab=async t=>{await p.click(`[data-tab=${t}]`);await p.waitForTimeout(40)};
const talk=async(w,t)=>{await tab('people');await p.locator(`[data-w=${w}]`).click();await p.waitForTimeout(60);if(n<9&&['wit','aoy','prae'].includes(w))await shot();await c(t)};
const ins=async t=>{await tab('dorm');await c(t)};
const night=async t=>{await c('ปิดไฟออฟฟิศ');await shot();await c(t);await c('รอให้เช้า')};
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
await tab('file');await p.screenshot({path:`${SP}/file.png`,fullPage:true});
console.log(JSON.stringify(await p.evaluate(()=>{const S=__game.S;return{day:S.day,phase:S.phase,trust:S.trust,heat:S.heat,money:S.money,n:S.clues.length,boss:CASE.cnt(S,'boss'),hand:CASE.cnt(S,'hand')}})));
await c('คุณวิทย์');await shot();await c('เรียกผู้เช่าทุกห้อง');await p.waitForTimeout(100);await p.screenshot({path:`${SP}/end.png`,fullPage:true});
console.log(await p.locator('.endtitle').textContent(),errs);await b.close()})()
