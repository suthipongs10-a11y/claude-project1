// node tests/route_s2.js [โฟลเดอร์ภาพ]  เส้นทางที่ผู้เล่นตามเบาะแสจนถึงตอนจบดีที่สุดของซีซัน 2 เปิดด้วย ?norand=1&seed=1
// ช่องที่ 6 ของแต่ละวัน (ไม่บังคับ) คือคำตอบเรื่องร้องเรียนในไลน์กลุ่ม ค่าเริ่มต้นไกล่เกลี่ย
// แต่ละวัน: [ทางเลือกเช้า, ช่วงที่ 1, 2, 3, ทางเลือกกลางดึก]  ช่วง: ['talk',คน,ปุ่ม] | ['ins',ปุ่ม] | ['hint']
// ทางเลือกเช้าหรือกลางดึกเป็นอาร์เรย์ได้ ถ้ามีฉากเหตุการณ์ต่อท้าย (เช่น พัสดุไม่มีชื่อผู้ส่ง)
const ROUTE=[
 [null,['ins','ห้อง 303'],['ins','ตู้รับค่าเช่า'],['talk','kru','ขอบคุณ แล้วถามว่าช่วยอะไรได้บ้าง'],'สับไฟบันได'],
 ['ตั้งโต๊ะน้ำชา',['talk','aoy','ขอดูภาพคืนแพรหาย'],['talk','ton','ฝากแฟลชไดรฟ์'],['talk','ton','นั่งดูด้วยกัน'],'เก็บใบปลิว'],
 ['ขอดูใบยึด',['talk','sri','บอกว่ายังไม่เชื่อ'],['talk','sri','ถามว่าช่วงนี้ใคร'],['ins','ซ่อมแซมหอ'],['ซ่อนของไว้ใต้หม้อแกง','เผารูปทิ้ง']],
 ['คืนซองอย่างสุภาพ',['talk','ton','ฟังด้วยกัน'],['talk','phum','ซื้อไอติม'],['talk','chom','ถามว่าคืนนั้นเห็นอะไร'],'ส่องดูปากซอย'],
 [/ลดค่าเช่าให้|ช่วยป้าเก็บใบปลิว/,['talk','chom','ผมไม่ได้มาเอาตัวเธอ'],['ins','ดาดฟ้า'],['talk','prae','นั่งลงห่างๆ'],'เคาะปลุกทุกห้อง'],
 [/เลี้ยงข้าวทุกคน|ยืนรับฟัง/,['talk','prae','บอกว่าไฟล์ส่วนใหญ่'],['talk','ton','ส่งรหัสให้ต้น'],['ins','ตามเก็บค่าเช่า'],'รับปิ่นโต'],
 ['ช่วยแม่ค้าทำป้าย',['talk','sri','ถามว่าป้ารู้จัก'],['hint'],['ins','ทำตัวเงียบ'],null]
];
const {INPAGE,TRUE}=require('./lib');
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:420,height:900},deviceScaleFactor:1});await p.addInitScript(INPAGE);
const SP=process.argv[2];const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()==='error'&&errs.push(m.text()));
await p.goto('file://'+process.cwd()+'/index.html?norand=1&seed=1');await p.evaluate(()=>{localStorage.clear();localStorage.setItem('dormcase_cur','s2')});await p.reload();let n=0,k=0,miss=0;
const st=()=>p.evaluate(()=>{const S=__game.S;return{d:S.day,s:S.slot,t:S.trust,h:S.heat,m:S.money,c:S.cond,b:CASE.cnt(S,'boss'),hd:CASE.cnt(S,'hand'),n:S.clues.length,last:S.last&&S.last.delta}});
const fmt=x=>`ไว้ใจ ${x.t} จับตา ${x.h} เงิน ${x.m} สภาพ ${x.c} | boss ${x.b} hand ${x.hd} หลักฐาน ${x.n}`;
// มินิเกมที่ขึ้นระหว่างทาง: เล่นให้ชนะผ่านตัวควบคุมของเกม (กดปุ่มจริงในกล่องมินิเกม) เส้นทางจึงเหมือนเดิมทุกครั้ง
const MGS=[];const mg=async()=>{const o=await p.evaluate(()=>window.__mg&&__mg.open());if(!o)return;MGS.push(o.id+':'+o.type);await p.evaluate(()=>__mg.solve());await p.waitForTimeout(30)};
const c=async t=>{const l=p.locator('button:not([disabled])',{hasText:t}).first();if(!await l.count()){miss++;console.log('   MISSING',String(t),JSON.stringify(await st()));return false}await l.click();await p.waitForTimeout(30);await mg();return true};
const shot=async()=>{if(!SP)return;await p.waitForTimeout(150);await p.screenshot({path:`${SP}/r${++n}.png`})};
const tab=async t=>{await p.locator(`[data-tab=${t}]`).click({timeout:2000}).catch(()=>{})};
await c('เปิดแฟ้มใหม่');
for(const [d,day] of ROUTE.entries()){
  if(day[0]){for(const t of [].concat(day[0]))await c(t);console.log(`วันที่ ${d+1} เช้า: ${day[0]}  → ${fmt(await st())}`)}
  for(const a of day.slice(1,4)){
    if(a[0]==='talk'){await tab('people');await p.locator(`[data-a=talk][data-w=${a[1]}]`).click({timeout:2000}).catch(()=>{});await c(a[2])}
    else if(a[0]==='hint'){await tab('people');await c('ดูดวง')}else{await tab('dorm');await c(a[1])}
    const x=await st();console.log(`  ${String(++k).padStart(2)}. ${(a[0]==='talk'?a[1]+': '+a[2]:a[0]==='hint'?'ดูดวง: '+(await p.evaluate(()=>__game.S.flags.hintTo)):a[1]).padEnd(34)} ${fmt(x)}  [${x.last||''}]`);
    if(['ห้อง 303','ดาดฟ้า'].includes(a[1])||a[1]==='prae')await shot()}
  if(day[4]){await c('ปิดไฟออฟฟิศ');await shot();await p.evaluate(k=>__chat(k),day[5]||'mediate');for(const t of [].concat(day[4]))await c(t);console.log(`  กลางดึก: ${day[4]} → ${fmt(await st())}`);await c('รอให้เช้า')}
}
await tab('file');if(SP)await p.screenshot({path:`${SP}/file.png`,fullPage:true});
console.log('ก่อนชี้ตัว',fmt(await st()));
const fill=await p.evaluate(t=>__fill(t),TRUE.s2);if(fill.length){miss++;console.log('ช่องที่เลือกไม่ได้',fill)}
console.log('คะแนนร่าง',await p.evaluate(()=>__game.score().n));if(!await p.evaluate(()=>__submit())){miss++;console.log('ยื่นไม่ได้')}
await shot();await c('เปิดหลักฐานกลางที่ประชุม');await p.waitForTimeout(100);if(SP)await p.screenshot({path:`${SP}/end.png`,fullPage:true});
const end=await p.locator('.endtitle').count()?await p.locator('.endtitle').textContent():'(ไม่ถึงตอนจบ)';
const sub=await p.evaluate(()=>__game.S.sub);console.log('มินิเกมที่เล่นชนะ:',MGS.join(' '));console.log('ตอนจบ:',end,'| สรุปถูก',sub&&sub.n,'/4 | ปุ่มที่หาไม่เจอ',miss,'| errors',errs);await b.close();process.exit(end==='ตลาดจันทร์แรมได้สหกรณ์คืน'&&sub&&sub.n===4&&!miss&&!errs.length?0:1)})()
