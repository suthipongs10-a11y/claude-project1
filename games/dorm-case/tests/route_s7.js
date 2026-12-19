// node tests/route_s7.js [โฟลเดอร์ภาพ|-] [turned|clean]  เส้นทางจบดีที่สุดของตอนที่ 7 เปิดด้วย ?norand=1&seed=1
// สองทาง: turned ชวนลุงสมหมายเข้าทีม จับได้ว่าเป็นหนอน แล้วให้ป้อนข่าวกลับ (ค่าเริ่มต้น) · clean ไม่เคยชวนลุง ใช้ต้นเป็นช่าง
// ทั้งสองต้องถึง "ข้าวต้มหมดหม้อ" และสรุปถูกครบห้าช่อง ทุกปุ่มกดผ่านหน้าจอจริง กระดานแผนกดผ่านปุ่มในแผ่น
// แต่ละวัน: [ทางเลือกเช้า, [ช่วง...], ทางเลือกกลางดึก]  ช่วง: ['talk',คน] (ถามดี) | ['ins',ที่] | ['act',id] | ['plan',...]
const MODE=process.argv[3]||'turned';
const {INPAGE,TRUE}=require('./lib');
const T=w=>['talk',w],I=p=>['ins',p],A=a=>['act',a];
const PLAN_CLEAN={team:{buyer:'ked',tech:'ton',eye:'meen',ins:'puk'},
  steps:{meet:{p:['card']},enter:{p:['backkey','shift']},talk:{p:['nuancopy'],c:'cue'},safe:{p:['code'],c:'readaloud'},env:{c:'pukcall'},raid:{c:'early'}}};
const PLAN_TURNED={team:{buyer:'ked',tech:'mai',eye:'ton',ins:'puk'},
  steps:{meet:{p:['card']},enter:{p:['backkey','shift']},talk:{p:['nuancopy'],c:'cue'},safe:{p:['trapcopy']},env:{c:'pukcall'},raid:{c:'early'}}};
const D1=['พาครูไปหาผู้กองมดตอนนี้เลย',[I('landoff'),T('nuan'),T('nuan')],'เดินเก็บใบปลิวทุกห้อง'];
const ROUTE=MODE==='clean'?[
  D1,
  ['ขอให้เกดเลิกใส่สูท',[T('puk'),T('puk'),I('nuanh')],'ยืนฟังหน้าประตู'],
  ['รับนามบัตรไว้',[I('oatoff'),I('oatoff'),T('ked')],'ส่องดูจากช่องประตูก่อน'],
  ['บอกลุงว่ายังไม่ได้สรุป',[T('ton'),T('mor'),T('mor')],'ไม่เปิดประตู'],
  ['เปิดกระดานแผน',[T('meen'),I('shop'),['plan',PLAN_CLEAN],T('tong')],null]]
 :[
  D1,
  ['ขอให้เกดเลิกใส่สูท',[T('puk'),T('puk'),T('mai')],'ยืนฟังหน้าประตู'],
  ['รับนามบัตรไว้',[I('oatoff'),I('oatoff'),T('mai')],'ส่องดูจากช่องประตูก่อน'],
  ['บอกลุงว่ายังไม่ได้สรุป',[T('mai'),A('maiturn'),T('ked'),T('ton')],'ไม่เปิดประตู'],
  ['เปิดกระดานแผน',[I('nuanh'),T('mai'),['plan',PLAN_TURNED],A('feed')],null]];
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:+process.env.W||420,height:900},deviceScaleFactor:1});await p.addInitScript(INPAGE);
const SP=process.argv[2]&&process.argv[2]!=='-'?process.argv[2]:null;const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()==='error'&&errs.push(m.text()));
await p.goto('file://'+process.cwd()+'/index.html?norand=1&seed=1');await p.evaluate(()=>{localStorage.clear();localStorage.setItem('dormcase_cur','s7')});await p.reload();let k=0,miss=0;
const st=()=>p.evaluate(()=>{const S=__game.S,X=CASE.plan;return{d:S.day,s:S.slot,t:S.trust,h:S.heat,m:S.money,oat:X.oatOf(S),b:CASE.cnt(S,'boss'),hd:CASE.cnt(S,'hand'),n:S.clues.length,tm:X.team(S).length,last:S.last&&S.last.delta}});
const fmt=x=>`ไว้ใจ ${x.t} จับตา ${x.h} เงิน ${x.m} | ระแวง ${x.oat} ทีม ${x.tm} | boss ${x.b} hand ${x.hd} หลักฐาน ${x.n}`;
const MGS=[];const mg=async()=>{const o=await p.evaluate(()=>window.__mg&&__mg.open());if(!o)return;MGS.push(o.id+':'+o.type);await p.evaluate(()=>__mg.solve());await p.waitForTimeout(30)};
const c=async t=>{const l=p.locator('button:not([disabled])',{hasText:t}).first();if(!await l.count()){miss++;console.log('   MISSING',String(t),JSON.stringify(await st()));return false}await l.click();await p.waitForTimeout(30);await mg();return true};
const tab=async t=>{await p.locator(`[data-tab=${t}]`).click({timeout:2000}).catch(()=>{})};
const cl=async sel=>{const l=p.locator(sel).first();if(!await l.count()||await l.isDisabled()){miss++;console.log('   MISSING',sel,JSON.stringify(await st()));return false}await l.click();await p.waitForTimeout(30);await mg();return true};
const shot=async nm=>{if(!SP)return;await p.waitForTimeout(150);await p.screenshot({path:`${SP}/${nm}_${+process.env.W||420}.png`,fullPage:true})};
const many=async x=>{for(const t of [].concat(x||[]))await c(t)};
// กระดานแผน: เลือกทีม แล้วตั้งของประกอบและแผนสำรองของแต่ละขั้น
const plan=async P=>{await tab('dorm');await cl('[data-a=sheet][data-s=plan]');
  for(const [r,w] of Object.entries(P.team))await cl(`#sheet [data-a=kx][data-k=role][data-r=${r}][data-w=${w}]`);
  if(SP)await p.screenshot({path:`${SP}/s7_${MODE}_board_team_${+process.env.W||420}.png`,fullPage:true});
  for(const [st,x] of Object.entries(P.steps)){await cl(`#sheet [data-a=kx][data-k=step][data-st=${st}]`);
    for(const pr of x.p||[])await cl(`#sheet [data-a=kx][data-k=prop][data-st=${st}][data-p=${pr}]`);
    if(x.c)await cl(`#sheet [data-a=kx][data-k=con][data-st=${st}][data-c=${x.c}]`);
    if(SP&&st==='safe')await p.screenshot({path:`${SP}/s7_${MODE}_board_step_${+process.env.W||420}.png`,fullPage:true});
    await cl('#sheet [data-a=kx][data-k=back]')}
  const rd=await p.evaluate(()=>CASE.plan.RUN.map(k=>k+':'+CASE.plan.ready(__game.S,k).o+'/'+CASE.plan.truth(__game.S,k)).join(' '));console.log('   กระดาน (พร้อมที่เห็น/ผลจริง):',rd);
  if(SP)await p.screenshot({path:`${SP}/s7_${MODE}_board_${+process.env.W||420}.png`,fullPage:true});
  await cl('#sheet button[data-a=close]')};
await c('เปิดแฟ้มใหม่');await shot('s7_open');
for(const [d,day] of ROUTE.entries()){
  await many(day[0]);console.log(`วันที่ ${d+1} เช้า: ${day[0]}  → ${fmt(await st())}`);
  await tab('dorm');
  for(const a of day[1]){
    if(a[0]==='talk'){await tab('people');await cl(`[data-a=talk][data-w=${a[1]}]`);await cl('[data-a=ans][data-k=g]')}
    else if(a[0]==='act'){await tab('dorm');await cl(`[data-a=act][data-id=${a[1]}]`)}
    else if(a[0]==='ins'){await tab('dorm');await cl(`[data-a=ins][data-id=${a[1]}]`)}
    else if(a[0]==='plan'){await plan(a[1])}
    const x=await st();console.log(`  ${String(++k).padStart(2)}. ${(a[0]+' '+(typeof a[1]==='string'?a[1]:'')).padEnd(16)} ${fmt(x)}  [${x.last||''}]`)}
  await cl('[data-a=dusk]');if(d===2)await shot('s7_'+MODE+'_chat');await p.evaluate(()=>__chat('mediate'));
  if(day[2]){if(await p.evaluate(()=>__game.S.phase==='node'))await many(day[2]);console.log(`  กลางดึก: ${day[2]} → ${fmt(await st())}`);
    let g=0;while(await p.evaluate(()=>__game.S.phase==='node')&&g++<6)await cl('[data-a=pick]');
    await c('รอให้เช้า')}
}
// คืนวันศุกร์: แผนเดินทีละขั้น ตามแผนกดปุ่มแรก สะดุดกดแผนสำรองที่เลือกไว้
const ph=await p.evaluate(()=>__game.S.phase+' '+__game.S.node);console.log('คืนวันศุกร์:',ph);await shot('s7_'+MODE+'_run0');
await c('เริ่มแผน');
for(let i=0;i<6;i++){const cu=await p.evaluate(()=>{const S=__game.S,n=__game.node(S.node);return {node:S.node,title:n.title,o:CASE.plan.R(S).cur&&CASE.plan.R(S).cur.o}});
  console.log(`  ${cu.node} ${cu.title}`);if(i===2||i===3)await shot(`s7_${MODE}_run${i+1}`);
  if(cu.o==='wobble')await c('แผนสำรอง:');else if(cu.o==='clean')await cl('[data-a=pick]');else{miss++;console.log('   ขั้นพัง',cu);await cl('[data-a=pick]')}}
const rr=await p.evaluate(()=>JSON.stringify(CASE.plan.R(__game.S).res)+' rec '+JSON.stringify(CASE.plan.R(__game.S).rec));console.log('  ผล:',rr);await shot('s7_'+MODE+'_rend');
let g=0;while(await p.evaluate(()=>__game.S.phase==='node')&&g++<4)await cl('[data-a=pick]');
await c('รอให้เช้า');
// เช้าวันที่ 6: ทนายมาพร้อมซองที่สอง
await c('เลื่อนซองคืน');console.log('วันที่ 6',fmt(await st()));
await tab('file');if(SP)await p.screenshot({path:`${SP}/s7_${MODE}_file_${+process.env.W||420}.png`,fullPage:true});
const fill=await p.evaluate(t=>__fill(t),TRUE.s7);if(fill.length){miss++;console.log('ช่องที่เลือกไม่ได้',fill)}
console.log('คะแนนร่าง',await p.evaluate(()=>__game.score().n));if(!await p.evaluate(()=>__submit())){miss++;console.log('ยื่นไม่ได้')}
await shot('s7_'+MODE+'_final');await c('ยื่นทุกอย่างให้ผู้กองมด');await p.waitForTimeout(100);if(SP)await p.screenshot({path:`${SP}/s7_${MODE}_end_${+process.env.W||420}.png`,fullPage:true});
const end=await p.locator('.endtitle').count()?await p.locator('.endtitle').textContent():'(ไม่ถึงตอนจบ)';
const sub=await p.evaluate(()=>__game.S.sub);console.log('มินิเกมที่เล่นชนะ:',MGS.join(' '));console.log('ตอนจบ:',end,'| สรุปถูก',sub&&sub.n,'/5 | ปุ่มที่หาไม่เจอ',miss,'| errors',errs);await b.close();process.exit(miss||errs.length||!/ข้าวต้มหมดหม้อ/.test(end)||!sub||sub.n!==5?1:0)})();
