// node tests/route_s3.js [โฟลเดอร์ภาพ]  เส้นทางที่ผู้เล่นตามเบาะแสจนถึงตอนจบดีที่สุดของซีซัน 3 เปิดด้วย ?norand=1&seed=1
// แต่ละวัน: [ทางเลือกเช้า, ช่วงที่ 1, 2, 3, ทางเลือกกลางดึก, คำตอบเรื่องร้องเรียน?]
// ช่วง: ['talk',คน,ปุ่ม] | ['ins',ปุ่ม,ทางเลือกในฉากต่อ?] | ['lie',คน,หลักฐาน] | ['board',คน,เวลา,หลักฐาน] | ['re',หลักฐาน] | ['mg',ปุ่ม]
const ROUTE=[
 [null,['ins','ห้อง 404'],['talk','sri','ถามว่าป้าเห็นอะไรตอนเช้า'],['talk','phum','ถามว่าตอนเช้า'],'ล็อกประตู อ่านทุกบรรทัด'],
 ['รับเสื้อไว้เอง',['ins','ห้อง 404'],['ins','ห้อง 404'],['talk','ton','ขอให้ต้นดูเครื่องบันทึก'],'ปิดไฟฉาย หลบเข้าตู้'],
 ['ขอบคุณหมอ แต่ขอยังไม่รบกวน',['ins','ห้อง 404'],['talk','ton','ขอให้ต้นเช็กว่าคืนนั้น'],['talk','ton','ขอให้ต้นค้นชื่อในบัตร'],'ชะโงกออกหน้าต่าง'],
 ['ขอให้ต้นเก็บไว้',['talk','phum','ถามว่าผู้หญิงฮู้ดเทา'],['ins','โรงหนัง','ให้เธอซ่อนอยู่ที่นี่ต่อ'],['talk','duen','บอกว่าคุณมาคนเดียว'],'ออกไปนั่งคุยกับเฮีย'],
 ['พาป้าศรีกลับหอ',['talk','ek','ถามว่าคืนนั้นเขาทำอะไร'],['lie','mor','atm'],['talk','nat','ถามว่าคืนนั้นหมอเห็นอะไร'],'เปิดไฟทางเดินทั้งชั้น'],
 ['คืนซองอย่างสุภาพ',['talk','ton','ขอให้ต้นหาว่าดวงเดือนมีญาติ'],['talk','nat','ถามว่าเดือนทำงานอะไร'],['talk','nat','เล่าว่าคุณคิดว่าเดือนยังมีชีวิต'],'ถามหมอเรื่องกองทุนที่โคราช'],
 ['รอก่อนป้า',['board','ek','23:50','apology'],['re','iou'],['mg','ทำตัวเงียบ'],null]
];
const {INPAGE,TRUE}=require('./lib');
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:420,height:900},deviceScaleFactor:1});await p.addInitScript(INPAGE);
const SP=process.argv[2];const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()==='error'&&errs.push(m.text()));
await p.goto('file://'+process.cwd()+'/index.html?norand=1&seed=1');await p.evaluate(()=>{localStorage.clear();localStorage.setItem('dormcase_cur','s3')});await p.reload();let n=0,k=0,miss=0;
const st=()=>p.evaluate(()=>{const S=__game.S;return{d:S.day,s:S.slot,t:S.trust,h:S.heat,m:S.money,c:S.cond,b:CASE.cnt(S,'boss'),hd:CASE.cnt(S,'hand'),n:S.clues.length,last:S.last&&S.last.delta}});
const fmt=x=>`ไว้ใจ ${x.t} จับตา ${x.h} เงิน ${x.m} สภาพ ${x.c} | boss ${x.b} hand ${x.hd} หลักฐาน ${x.n}`;
// มินิเกมที่ขึ้นระหว่างทาง: เล่นให้ชนะผ่านตัวควบคุมของเกม (กดปุ่มจริงในกล่องมินิเกม) เส้นทางจึงเหมือนเดิมทุกครั้ง
const MGS=[];const mg=async()=>{const o=await p.evaluate(()=>window.__mg&&__mg.open());if(!o)return;MGS.push(o.id+':'+o.type);await p.evaluate(()=>__mg.solve());await p.waitForTimeout(30)};
const c=async t=>{const l=p.locator('button:not([disabled])',{hasText:t}).first();if(!await l.count()){miss++;console.log('   MISSING',String(t),JSON.stringify(await st()));return false}await l.click();await p.waitForTimeout(30);await mg();return true};
const shot=async nm=>{if(!SP)return;await p.waitForTimeout(150);await p.screenshot({path:`${SP}/${nm||'r'+(++n)}.png`})};
const tab=async t=>{await p.locator(`[data-tab=${t}]`).click({timeout:2000}).catch(()=>{})};
const cl=async sel=>{const l=p.locator(sel).first();if(!await l.count()||await l.isDisabled()){miss++;console.log('   MISSING',sel,JSON.stringify(await st()));return false}await l.click();await p.waitForTimeout(30);return true};
await c('เปิดแฟ้มใหม่');
for(const [d,day] of ROUTE.entries()){
  if(day[0]){for(const t of [].concat(day[0]))await c(t);console.log(`วันที่ ${d+1} เช้า: ${day[0]}  → ${fmt(await st())}`)}
  for(const a of day.slice(1,4)){
    if(a[0]==='talk'){await tab('people');await p.locator(`[data-a=talk][data-w=${a[1]}]`).click({timeout:2000}).catch(()=>{});await c(a[2])}
    else if(a[0]==='lie'){await tab('people');await p.locator(`[data-a=talk][data-w=${a[1]}]`).click({timeout:2000}).catch(()=>{});await cl('[data-a=lie]');await cl(`[data-a=lieopt][data-c=${a[2]}]`)}
    else if(a[0]==='board'){await tab('file');await cl('[data-a=sheet][data-s=board]');await cl(`[data-a=bcell][data-w=${a[1]}][data-t="${a[2]}"]`);if(SP&&d===6)await shot('board');await cl(`[data-a=bopt][data-c=${a[3]}]`)}
    else if(a[0]==='re'){await tab('file');await cl(`[data-a=recheck][data-c=${a[1]}]`)}
    else if(a[0]==='mg'){await tab('dorm');await c(a[1])}
    else{await tab('dorm');await c(a[1]);if(a[2]){await shot();await c(a[2])}}
    const x=await st();console.log(`  ${String(++k).padStart(2)}. ${a.slice(0,3).join(' ').padEnd(40)} ${fmt(x)}  [${x.last||''}]`)}
  if(day[4]){await c('ปิดไฟออฟฟิศ');await p.evaluate(k=>__chat(k),day[5]||'mediate');for(const t of [].concat(day[4]))await c(t);
    const x=await st();console.log(`  กลางดึก: ${day[4]} → ${fmt(x)}`);
    // ฉากแทรกหลังกลางดึก (ของฝากจากคนห่วงใย) ถ้ามี ตอบข้อแรก
    if(await p.evaluate(()=>__game.S.phase==='node'))await cl('[data-a=pick]');
    await c('รอให้เช้า')}
}
await tab('file');if(SP)await p.screenshot({path:`${SP}/file.png`,fullPage:true});
console.log('ก่อนชี้ตัว',fmt(await st()),'gap',await p.evaluate(()=>__game.gap('boss')+' | '+__game.gap('hand')));
const fill=await p.evaluate(t=>__fill(t),TRUE.s3);if(fill.length){miss++;console.log('ช่องที่เลือกไม่ได้',fill)}
console.log('คะแนนร่าง',await p.evaluate(()=>__game.score().n));if(!await p.evaluate(()=>__submit())){miss++;console.log('ยื่นไม่ได้')}
await shot('final');await c('เปิดหลักฐานกลางงานปันผลใหญ่');await p.waitForTimeout(100);if(SP)await p.screenshot({path:`${SP}/end.png`,fullPage:true});
const end=await p.locator('.endtitle').count()?await p.locator('.endtitle').textContent():'(ไม่ถึงตอนจบ)';
const sub=await p.evaluate(()=>__game.S.sub);console.log('มินิเกมที่เล่นชนะ:',MGS.join(' '));console.log('ตอนจบ:',end,'| สรุปถูก',sub&&sub.n,'/4 | ปุ่มที่หาไม่เจอ',miss,'| errors',errs);await b.close();process.exit(end==='ไฟติดที่จันทร์แรม'&&sub&&sub.n===4&&!miss&&!errs.length?0:1)})();
