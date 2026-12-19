// node tests/route_s5.js [โฟลเดอร์ภาพ]  เส้นทางที่ผู้เล่นตามเบาะแสจนถึงตอนจบดีที่สุดของตอนที่ 5 เปิดด้วย ?norand=1&seed=1
// แต่ละวัน: [ทางเลือกเช้า, ช่วงที่ 1, 2, 3, ทางเลือกกลางดึก, คำตอบเรื่องร้องเรียน?]  ช่วงที่วางกระดาน (chain) ไม่ใช้เวลา ใส่ไว้ก่อนช่วงอื่นได้
// ช่วง: ['talk',คน,ปุ่ม] | ['ins',ปุ่ม] | ['lie',คน,หลักฐาน] | ['re',หลักฐาน] | ['act',id] | ['chain',ชิ้น,เวลา,คน,หลักฐาน]
const ROUTE=[
 ['ช่วยกันย้ายร่าง',[['ins','ห้องเก็บของชั้นล่าง'],['ins','ห้อง 404 ที่วางร่าง'],['talk','ton','ถามว่าเมื่อคืนถ่ายอะไรไว้']],'ถือไฟฉายลงไปดู'],
 ['เก็บกุญแจไว้เอง',[['talk','ton','ขอนั่งดูไทม์แลปส์'],['ins','ห้อง 404 ที่วางร่าง'],['ins','ห้องโถงพักพิง']],'เรียกน้าหมูกับหนุ่ม'],
 ['ให้ป้าศรีกับครูนวล',[['chain','jiw','20:00','jiw','pillPouch'],['chain','num','00:10','num','tlLock'],['chain','moo','00:40','moo','tlDark'],['chain','monk','02:40','luangta','tlMonk'],
   ['re','wetNote'],['chain','orn','23:30','orn','noteHand'],['act','phone'],['talk','lamduan','ถามว่าเมื่อคืนใครนอนตรงไหน']],'ปลุกจิ๋ว'],
 ['ขอให้จิ๋วดูแลภูมิ',[['talk','ton','ถามว่าเก็บข่าวอะไร'],['ins','ห้อง 305'],['ins','ห้อง 305']],'นั่งเฝ้าหน้าต่าง'],
 ['ทำงานศูนย์ตามปกติ',[['act','cook'],['lie','lamduan','amnatMsg'],['act','low']],null]
];
const {INPAGE,TRUE}=require('./lib');
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:420,height:900},deviceScaleFactor:1});await p.addInitScript(INPAGE);
const SP=process.argv[2];const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()==='error'&&errs.push(m.text()));
await p.goto('file://'+process.cwd()+'/index.html?norand=1&seed=1');await p.evaluate(()=>{localStorage.clear();localStorage.setItem('dormcase_cur','s5')});await p.reload();let n=0,k=0,miss=0;
const st=()=>p.evaluate(()=>{const S=__game.S;return{d:S.day,s:S.slot,t:S.trust,h:S.heat,m:S.money,c:S.cond,b:CASE.cnt(S,'boss'),hd:CASE.cnt(S,'hand'),n:S.clues.length,ch:S.chain.length,stk:S.stk,last:S.last&&S.last.delta}});
const fmt=x=>`ไว้ใจ ${x.t} จับตา ${x.h} เงิน ${x.m} สภาพ ${x.c} | อาหาร ${x.stk.food} น้ำ ${x.stk.water} น้ำมัน ${x.stk.fuel} | boss ${x.b} hand ${x.hd} กระดาน ${x.ch} หลักฐาน ${x.n}`;
const MGS=[];const mg=async()=>{const o=await p.evaluate(()=>window.__mg&&__mg.open());if(!o)return;MGS.push(o.id+':'+o.type);await p.evaluate(()=>__mg.solve());await p.waitForTimeout(30)};
const c=async t=>{const l=p.locator('button:not([disabled])',{hasText:t}).first();if(!await l.count()){miss++;console.log('   MISSING',String(t),JSON.stringify(await st()));return false}await l.click();await p.waitForTimeout(30);await mg();return true};
const tab=async t=>{await p.locator(`[data-tab=${t}]`).click({timeout:2000}).catch(()=>{})};
const cl=async sel=>{const l=p.locator(sel).first();if(!await l.count()||await l.isDisabled()){miss++;console.log('   MISSING',sel,JSON.stringify(await st()));return false}await l.click();await p.waitForTimeout(30);await mg();return true};
const shot=async nm=>{if(!SP)return;await p.waitForTimeout(150);await p.screenshot({path:`${SP}/${nm||'r'+(++n)}.png`})};
await c('เปิดแฟ้มใหม่');
for(const [d,day] of ROUTE.entries()){
  if(day[0]){await c(day[0]);console.log(`วันที่ ${d+1} เช้า: ${day[0]}  → ${fmt(await st())}`)}
  for(const a of day[1]){
    if(a[0]==='talk'){await tab('people');await cl(`[data-a=talk][data-w=${a[1]}]`);await c(a[2])}
    else if(a[0]==='lie'){await tab('people');await cl(`[data-a=talk][data-w=${a[1]}]`);await cl('[data-a=lie]');await cl(`[data-a=lieopt][data-c=${a[2]}]`)}
    else if(a[0]==='re'){await tab('file');await cl(`[data-a=recheck][data-c=${a[1]}]`)}
    else if(a[0]==='act'){await tab('dorm');await cl(`[data-a=act][data-id=${a[1]}]`)}
    else if(a[0]==='chain'){await tab('file');await cl('[data-a=sheet][data-s=chain]');await cl(`[data-a=chsel][data-id=${a[1]}]`);
      for(const [kk,v] of [['t',a[2]],['w',a[3]],['c',a[4]]])await cl(`[data-a=chpick][data-k=${kk}][data-v="${v}"]`);if(SP&&a[1]==='orn')await shot('chain');await cl('[data-a=chgo]')}
    else{await tab('dorm');await c(a[1])}
    const x=await st();console.log(`  ${String(++k).padStart(2)}. ${a.slice(0,5).join(' ').padEnd(40)} ${fmt(x)}  [${x.last||''}]`)}
  if(day[2]){await cl('[data-a=dusk]');await p.evaluate(k=>__chat(k),day[3]||'mediate');await c(day[2]);
    console.log(`  กลางดึก: ${day[2]} → ${fmt(await st())}`);
    if(await p.evaluate(()=>__game.S.phase==='node'))await cl('[data-a=pick]');
    await c('รอให้เช้า')}
}
await tab('file');if(SP)await p.screenshot({path:`${SP}/file.png`,fullPage:true});
console.log('ก่อนชี้ตัว',fmt(await st()),'gap',await p.evaluate(()=>__game.gap('boss')+' | '+__game.gap('hand')),'flags',await p.evaluate(()=>JSON.stringify(__game.S.flags)));
const fill=await p.evaluate(t=>__fill(t),TRUE.s5);if(fill.length){miss++;console.log('ช่องที่เลือกไม่ได้',fill)}
console.log('คะแนนร่าง',await p.evaluate(()=>__game.score().n));if(!await p.evaluate(()=>__submit())){miss++;console.log('ยื่นไม่ได้')}
await shot('final');await c('จุดไฟฉาย');await p.waitForTimeout(100);if(SP)await p.screenshot({path:`${SP}/end.png`,fullPage:true});
const end=await p.locator('.endtitle').count()?await p.locator('.endtitle').textContent():'(ไม่ถึงตอนจบ)';
const sub=await p.evaluate(()=>__game.S.sub);console.log('มินิเกมที่เล่นชนะ:',MGS.join(' '));console.log('ตอนจบ:',end,'| สรุปถูก',sub&&sub.n,'/4 | ปุ่มที่หาไม่เจอ',miss,'| errors',errs);await b.close();process.exit(miss||errs.length||!/ความจริงไม่ลด/.test(end)?1:0)})();
