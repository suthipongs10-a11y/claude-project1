// node tests/route_s4.js [โฟลเดอร์ภาพ]  เส้นทางที่ผู้เล่นตามเบาะแสจนถึงตอนจบดีที่สุดของตอนที่ 4 เปิดด้วย ?norand=1&seed=1
// ตอนนี้ใช้นาฬิกาชั่วโมง: เส้นทางเป็นรายการการกระทำเรียงตามเวลา ฉากที่เด้งขึ้นเอง (สาย ฉากเช้า ฉากดึก) ตอบตามตาราง ANS
// การกระทำ: ['talk',คน,ปุ่ม] | ['lie',คน,หลักฐาน] | ['ins',สถานที่] | ['act',id] | ['rest','full'|'nap'] | ['map',id] | ['mg',ปุ่ม] | ['re',หลักฐาน]
const ANS={c0:'ถามว่าแฟ้มอะไร',x_kim:'บอกแค่ว่าคนร้ายโทรมา',c1:'ถ่วงเวลา',m2:'ชมเขา',c2:'ขอรูปยืนยัน',n2:'วิ่งขึ้นไปห้อง 201',c3:'ถามว่าเธอเจ็บไหม',
 m4:'พาเขาไปเล่าให้ผู้กองมด',x_drop:'ให้ต้นซ่อนกล้อง',n4:'บอกว่ายังหาไม่เจอ',m5:['ขอให้ติดแค่ในหอ','ขอให้ผู้เช่าทุกคนอย่าคุย'],x_hide:'โทรเรียกผู้กองมด',c4:'ถ่วงเวลา',m6:'นั่งข้างเสี่ย',c5:'บอกว่าแฟ้มอยู่กับทนาย'};
const ROUTE=[
 ['ins','ห้อง 302'],['talk','sri','ถามว่าป้าเห็นใบข้าว'],['talk','ton','ขอให้ต้นต่อโทรศัพท์'],['ins','ตู้เหล็ก'],['rest','nap'],
 // ชม. 6 สายตีสอง
 ['talk','ton','ให้ต้นฟังเสียงพื้นหลัง'],['talk','nuan','ถามว่าครูเห็นใบข้าว'],['rest','full'],
 // ช่วงที่ 2 (ส. 08:00)
 ['act','mod'],['talk','mod','เล่าทุกอย่าง'],['ins','ห้อง 302'],['lie','nuan','cabinetEmpty'],['talk','kim','ขอดูข้อความ'],['lie','kim','planNote'],['ins','ตู้เหล็ก'],
 ['talk','sri','ถามว่าป้ารู้อะไรเรื่องพ่อ'],['rest','nap'],
 // ชม. 24 สายสองทุ่ม
 ['talk','sri','ให้ป้าดูรูป'],['talk','ton','ให้ต้นขยายรูป'],['ins','ห้อง 302'],['ins','ห้อง 201'],['talk','nuan','ช่วยครูเก็บห้อง'],['rest','full'],
 // ช่วงที่ 3-4
 ['talk','phum','ถามว่าคืนวันศุกร์'],['talk','phum','ขอดูสมุด'],['talk','non','ถามว่าเขาคุยกับใบข้าว'],['lie','non','planNote'],['ins','ห้องซ้อม'],['ins','ห้องซ้อม'],['mg','ทำตัวเงียบ'],['talk','nuan','ขอให้ครูพาไปเอาแฟ้ม'],['ins','ใต้สะพานลอย'],['ins','ใต้สะพานลอย'],
 ['rest','nap'],
 // หลังชม. 46
 ['ins','ดาดฟ้า'],['map','srinakhra'],
 // หลังพาเธอกลับ
 ['talk','bai','ถามว่าเธอจำอะไรได้'],['ins','ลานรถตู้'],['ins','ลานรถตู้']
];
const {INPAGE,TRUE}=require('./lib');
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:420,height:900},deviceScaleFactor:1});await p.addInitScript(INPAGE);
const SP=process.argv[2];const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()==='error'&&errs.push(m.text()));
await p.goto('file://'+process.cwd()+'/index.html?norand=1&seed=1');await p.evaluate(()=>{localStorage.clear();localStorage.setItem('dormcase_cur','s4')});await p.reload();let k=0,miss=0,n=0;
const st=()=>p.evaluate(()=>{const S=__game.S;return{hr:S.hr,aw:S.awake,d:S.day,ph:S.phase,nd:S.node,t:S.trust,h:S.heat,m:S.money,c:S.cond,b:CASE.cnt(S,'boss'),hd:CASE.cnt(S,'hand'),n:S.clues.length,f:JSON.stringify(S.flags),last:S.last&&S.last.delta}});
const fmt=x=>`ชม.${x.hr} ตื่น${x.aw} ไว้ใจ ${x.t} จับตา ${x.h} เงิน ${x.m} สภาพ ${x.c} | boss ${x.b} hand ${x.hd} หลักฐาน ${x.n}`;
const MGS=[];const mg=async()=>{const o=await p.evaluate(()=>window.__mg&&__mg.open());if(!o)return;MGS.push(o.id+':'+o.type);await p.evaluate(()=>__mg.solve());await p.waitForTimeout(30)};
const c=async t=>{const l=p.locator('button:not([disabled])',{hasText:t}).first();if(!await l.count()){miss++;console.log('   MISSING',String(t),JSON.stringify(await st()));return false}await l.click();await p.waitForTimeout(30);await mg();return true};
const tab=async t=>{await p.locator(`[data-tab=${t}]`).click({timeout:2000}).catch(()=>{})};
const cl=async sel=>{const l=p.locator(sel).first();if(!await l.count()||await l.isDisabled()){miss++;console.log('   MISSING',sel,JSON.stringify(await st()));return false}await l.click();await p.waitForTimeout(30);await mg();return true};
const shot=async nm=>{if(!SP)return;await p.waitForTimeout(150);await p.screenshot({path:`${SP}/${nm||'r'+(++n)}.png`})};
// ฉากที่เด้งเอง: ตอบตาม ANS แล้วเปิดไลน์กลุ่มเมื่อครบช่วง
const settle=async()=>{for(let i=0;i<30;i++){const x=await st();
  if(x.ph==='node'){let t=ANS[x.nd];if(Array.isArray(t)){for(const a of t)if(await p.locator('[data-a=pick]:not([disabled])',{hasText:a}).count()){t=a;break}if(Array.isArray(t))t=t[0]}const ok=t&&await p.locator('[data-a=pick]:not([disabled])',{hasText:t}).count();if(t&&!ok)console.log('   ANS ไม่เจอ',x.nd,t);
    if(ok)await p.locator('[data-a=pick]:not([disabled])',{hasText:t}).first().click();else await p.locator('[data-a=pick]:not([disabled])').first().click();
    await p.waitForTimeout(30);await mg();console.log(`     ฉาก ${x.nd}: ${ok?t:'(ข้อแรก)'} → ${fmt(await st())}`);continue}
  if(x.ph==='dusk'){await cl('[data-a=dusk]');continue}
  if(x.ph==='chat'){await p.evaluate(()=>__chat('mediate'));continue}
  break}};
await c('รับสาย');await settle();
for(const a of ROUTE){
  if(a[0]==='talk'){await tab('people');await cl(`[data-a=talk][data-w=${a[1]}]`);if(!await c(a[2]))await p.locator('[data-a=back]').first().click().catch(()=>{})}
  else if(a[0]==='lie'){await tab('people');await cl(`[data-a=talk][data-w=${a[1]}]`);if(!(await cl('[data-a=lie]')&&await cl(`[data-a=lieopt][data-c=${a[2]}]`))){await p.locator('#sheet [data-a=close]').first().click().catch(()=>{});await p.locator('[data-a=back]').first().click().catch(()=>{})}}
  else if(a[0]==='re'){await tab('file');await cl(`[data-a=recheck][data-c=${a[1]}]`)}
  else if(a[0]==='act'){await tab('dorm');await cl(`[data-a=act][data-id=${a[1]}]`)}
  else if(a[0]==='rest'){await tab('dorm');await cl(`[data-a=rest][data-k=${a[1]}]`)}
  else if(a[0]==='map'){await tab('dorm');await cl('[data-a=map]');if(SP)await shot('map');await cl(`[data-a=mapgo][data-id=${a[1]}]`)}
  else{await tab('dorm');await c(a[1])}
  const x=await st();console.log(`  ${String(++k).padStart(2)}. ${a.slice(0,3).join(' ').padEnd(40)} ${fmt(x)}  [${x.last||''}]`);await settle()}
await tab('file');if(SP)await p.screenshot({path:`${SP}/file.png`,fullPage:true});
console.log('ก่อนชี้ตัว',fmt(await st()),(await st()).f,'gap',await p.evaluate(()=>__game.gap('boss')+' | '+__game.gap('hand')));
const fill=await p.evaluate(t=>__fill(t),TRUE.s4);if(fill.length){miss++;console.log('ช่องที่เลือกไม่ได้',fill)}
console.log('คะแนนร่าง',await p.evaluate(()=>__game.score().n));if(!await p.evaluate(()=>__submit())){miss++;console.log('ยื่นไม่ได้')}
await shot('final');await c('เปิดแฟ้มต่อหน้าเสี่ยกิม');await p.waitForTimeout(100);if(SP)await p.screenshot({path:`${SP}/end.png`,fullPage:true});
const end=await p.locator('.endtitle').count()?await p.locator('.endtitle').textContent():'(ไม่ถึงตอนจบ)';
const sub=await p.evaluate(()=>__game.S.sub);console.log('มินิเกมที่เล่นชนะ:',MGS.join(' '));console.log('ตอนจบ:',end,'| สรุปถูก',sub&&sub.n,'/4 | ปุ่มที่หาไม่เจอ',miss,'| errors',errs);await b.close();process.exit(end==='กลับบ้านก่อนเส้นตาย'&&sub&&sub.n===4&&!miss&&!errs.length?0:1)})();
