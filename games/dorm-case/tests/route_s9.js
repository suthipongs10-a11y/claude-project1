// node tests/route_s9.js [โฟลเดอร์ภาพ|-] [plain|rec]  เส้นทางจบดีที่สุดของตอนที่ 9 เปิดด้วย ?norand=1&seed=1
// สองทาง: plain (ค่าเริ่มต้น) ไม่เคยไว้ใจปอ ไม่ได้ให้ปอเฝ้า · rec ชวนปอมาช่วยในวันที่ 6 แล้วขอไฟล์ดิบวันที่ 7
// ทั้งสองต้องถึง "เรื่องที่ได้ยินพร้อมกัน" และสรุปถูกครบห้าช่อง ทุกปุ่มกดผ่านหน้าจอจริง
// ทายเหตุทุกคืนผ่านกระดานในแท็บหอพัก ถอดรหัสผ่านปุ่ม "ถอดรหัส" (มินิเกมแตะคำตามลำดับ) จับคู่บนโต๊ะจดหมายผ่านปุ่มในแผ่น
// แต่ละวัน: [ช่วง..., คำทายคืนนี้ [ตอน, ที่, ช่วง, คนเฝ้า] | null]  ช่วง: ['talk',คน] | ['ins',ที่] | ['act',id] | ['desk',ส่วน,หลักฐาน]
const MODE=process.argv[3]||'plain';
const {INPAGE,TRUE}=require('./lib');
const T=w=>['talk',w],I=p=>['ins',p],A=id=>['act',id],DK=(x,c)=>['desk',x,c];
const ROUTE=[
 [[DK('1p','ok1'),T('ton'),T('por'),I('copy')],[1,'office',2,'ton']],
 [[DK('1n','r1'),A('cip1'),T('por'),T('phum')],[3,'f3',1,'phum']],
 [[DK('3c','lengSample'),T('korn'),MODE==='rec'?T('por'):T('chat'),T('pim')],[2,'r204',1,'phum']],
 [[T('korn'),T('pim'),I('station')],[4,'mailrow',3,'ton']],
 [[I('roof'),I('roof'),A('defuse')],[5,'store',1,'ton']],
 [[I('store'),I('store'),MODE==='rec'?T('por'):T('pim')],[6,'roof',3,'sri']],
 [[I('roof'),MODE==='rec'?T('por'):T('mod')],null]];
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const W=+process.env.W||420;const p=await b.newPage({viewport:{width:W,height:900},deviceScaleFactor:1});await p.addInitScript(INPAGE);
const SP=process.argv[2]&&process.argv[2]!=='-'?process.argv[2]:null;const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()==='error'&&errs.push(m.text()));
await p.goto('file://'+process.cwd()+'/index.html?norand=1&seed=1');await p.evaluate(()=>{localStorage.clear();localStorage.setItem('dormcase_cur','s9')});await p.reload();let k=0,miss=0;
const st=()=>p.evaluate(()=>{const S=__game.S,c=CASE.cc.CC(S);return{d:S.day,s:S.slot,t:S.trust,h:S.heat,m:S.money,b:CASE.cnt(S,'boss'),hd:CASE.cnt(S,'hand'),n:S.clues.length,sus:c.sus,desk:CASE.cc.deskN(S),out:Object.values(c.out).map(o=>o.r[0]).join(''),last:S.last&&S.last.delta}});
const fmt=x=>`ไว้ใจ ${x.t} จับตา ${x.h} เงิน ${x.m} | สงสัย ${x.sus} โต๊ะ ${x.desk} คืน ${x.out} | boss ${x.b} hand ${x.hd} หลักฐาน ${x.n}`;
const MGS=[];const mg=async()=>{const o=await p.evaluate(()=>window.__mg&&__mg.open());if(!o)return;MGS.push(o.id+':'+o.type);await p.evaluate(()=>__mg.solve());await p.waitForTimeout(30)};
const c=async t=>{const l=p.locator('button:not([disabled])',{hasText:t}).first();if(!await l.count()){miss++;console.log('   MISSING',String(t),JSON.stringify(await st()));return false}await l.click();await p.waitForTimeout(30);await mg();return true};
const tab=async t=>{await p.locator(`[data-tab=${t}]`).click({timeout:2000}).catch(()=>{})};
const cl=async sel=>{const l=p.locator(sel).first();if(!await l.count()||await l.isDisabled()){miss++;console.log('   MISSING',sel,JSON.stringify(await st()));return false}await l.click();await p.waitForTimeout(30);await mg();return true};
const shot=async nm=>{if(!SP)return;await p.waitForTimeout(150);await p.screenshot({path:`${SP}/${nm}_${W}.png`,fullPage:true})};
const pick=async()=>{let g=0;while(await p.evaluate(()=>__game.S.phase==='node')&&g++<6){const l=p.locator('[data-a=pick]:not([disabled])',{hasText:'ส่ง'}).first();if(await l.count())await l.click();else await cl('[data-a=pick]');await p.waitForTimeout(30);await mg()}};
await c('เปิดซองฉบับแรก');await shot('s9_'+MODE+'_open');await c('ส่งสารวัตรกรทันที');
for(const [d,day] of ROUTE.entries()){
  if(d>0){await c('ส่งสารวัตรกรทันที');await pick();console.log(`วันที่ ${d+1} เช้า → ${fmt(await st())}`)}
  await tab('dorm');
  for(const a of day[0]){
    if(a[0]==='talk'){await tab('people');await cl(`[data-a=talk][data-w=${a[1]}]`);await cl('[data-a=ans][data-k=g]')}
    else if(a[0]==='ins'){await tab('dorm');await cl(`[data-a=ins][data-id=${a[1]}]`);await pick()}
    else if(a[0]==='act'){await tab('dorm');await cl(`[data-a=act][data-id=${a[1]}]`);await pick()}
    else if(a[0]==='desk'){await tab('dorm');await cl('[data-a=sheet][data-s=desk]');await cl(`#sheet [data-a=kx][data-k=dp][data-p="${a[1]}"]`);
      if(d===0)await shot('s9_'+MODE+'_desk');await cl(`#sheet [data-a=kx][data-k=dl][data-p="${a[1]}"][data-v=${a[2]}]`);await cl('#sheet button[data-a=close]')}
    const x=await st();console.log(`  ${String(++k).padStart(2)}. ${(a[0]+' '+a[1]).padEnd(16)} ${fmt(x)}  [${x.last||''}]`)}
  if(day[1]){const [cs,at,w,who]=day[1];await tab('dorm');await cl('[data-a=sheet][data-s=pred]');
    await cl(`#sheet [data-a=kx][data-k=pc][data-v="${cs}"]`);await cl(`#sheet [data-a=kx][data-k=pa][data-v=${at}]`);await cl(`#sheet [data-a=kx][data-k=pw][data-v="${w}"]`);await cl(`#sheet [data-a=kx][data-k=ps][data-v=${who}]`);
    if(d===0)await shot('s9_'+MODE+'_pred');await cl('#sheet [data-a=kx][data-k=pgo]');await p.locator('#sheet button[data-a=close]').click().catch(()=>{});
    const pr=await p.evaluate(d=>CASE.cc.CC(__game.S).pred[d],d+1);if(!pr){miss++;console.log('   คำทายไม่ถูกบันทึก')}}
  if(d===ROUTE.length-1)break;
  await cl('[data-a=dusk]');if(d===2)await shot('s9_'+MODE+'_chat');await p.evaluate(()=>__chat('mediate'));
  if(d===0)await shot('s9_'+MODE+'_night');
  await pick();const o=await p.evaluate(d=>CASE.cc.CC(__game.S).out[d],d+1);console.log(`  คืนที่ ${d+1}: ${o&&o.r} ถูก ${o&&o.hits}/3 → ${fmt(await st())}`);
  if(!o||o.r!=='caught'){miss++;console.log('   คืนนี้จับไม่ได้')}
  await c('รอให้เช้า')}
const fl=await p.evaluate(()=>JSON.stringify(__game.S.flags));console.log('ธง',fl);
await tab('file');if(SP)await p.screenshot({path:`${SP}/s9_${MODE}_file_${W}.png`,fullPage:true});
const fill=await p.evaluate(t=>__fill(t),TRUE.s9);if(fill.length){miss++;console.log('ช่องที่เลือกไม่ได้',fill)}
console.log('คะแนนร่าง',await p.evaluate(()=>__game.score().n));if(!await p.evaluate(()=>__submit())){miss++;console.log('ยื่นไม่ได้')}
await shot('s9_'+MODE+'_final');await c('ให้พิมอ่านข้อความสุดท้าย');await p.waitForTimeout(100);if(SP)await p.screenshot({path:`${SP}/s9_${MODE}_end_${W}.png`,fullPage:true});
const end=await p.locator('.endtitle').count()?await p.locator('.endtitle').textContent():'(ไม่ถึงตอนจบ)';
const sub=await p.evaluate(()=>__game.S.sub);const recOk=MODE!=='rec'||await p.evaluate(()=>!!__game.S.flags.porRec&&__game.S.clues.includes('porRaw'));if(!recOk){miss++;console.log('ปอไม่ได้มาช่วย')}
console.log('มินิเกมที่เล่นชนะ:',MGS.join(' '));console.log('ตอนจบ:',end,'| สรุปถูก',sub&&sub.n,'/5 | ปุ่มที่หาไม่เจอ',miss,'| errors',errs);await b.close();process.exit(miss||errs.length||!/เรื่องที่ได้ยินพร้อมกัน/.test(end)||!sub||sub.n!==5?1:0)})();
