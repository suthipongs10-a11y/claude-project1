// node tests/route_s6.js [โฟลเดอร์ภาพ] [silent|told|plain]  เส้นทางจบดีที่สุดของตอนที่ 6 เปิดด้วย ?norand=1&seed=1
// สามทาง: silent เก็บเงียบ (ค่าเริ่มต้น) · told บอกตำรวจตั้งแต่เช้าแรก · plain ไม่จับโกหกและข้ามมินิเกมทุกอัน ทั้งสามต้องถึง "ห้องบรรยายที่เงียบที่สุด"
// แต่ละวัน: [ทางเลือกเช้า (ข้อความหรือรายการ), [ช่วง...], ทางเลือกกลางดึก (ข้อความหรือรายการ), คำตอบเรื่องร้องเรียน?]
// ช่วง: ['talk',คน,ปุ่ม] | ['ins',ที่] | ['insq',ที่] | ['lie',คน,หลักฐาน] | ['re',หลักฐาน] | ['act',id] | ['board',คน,ช่อง,หลักฐาน] | ['snoop',คน]
const MODE=process.argv[3]||'silent';
const OPEN=['นิ่งอยู่หลังแท็งก์','ตามรอยเท้าเปียก',MODE==='told'?'บอกตำรวจตอนนี้':'เก็บไว้ก่อน'];
const ROUTE=require('./route_s6_plan.js')(MODE);
const {INPAGE,TRUE}=require('./lib');
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:420,height:900},deviceScaleFactor:1});await p.addInitScript(INPAGE);
const SP=process.argv[2]&&process.argv[2]!=='-'?process.argv[2]:null;const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()==='error'&&errs.push(m.text()));
await p.goto('file://'+process.cwd()+'/index.html?norand=1&seed=1'+(MODE==='plain'?'&nomg=1':''));await p.evaluate(()=>{localStorage.clear();localStorage.setItem('dormcase_cur','s6')});await p.reload();let n=0,k=0,miss=0;
const st=()=>p.evaluate(()=>{const S=__game.S,f=CASE.foe(S);return{d:S.day,s:S.slot,t:S.trust,h:S.heat,m:S.money,b:CASE.cnt(S,'boss'),hd:CASE.cnt(S,'hand'),n:S.clues.length,pk:CASE.pkOf(S),rd:CASE.readOf(S),nx:f.next,last:S.last&&S.last.delta}});
const fmt=x=>`ไว้ใจ ${x.t} จับตา ${x.h} เงิน ${x.m} | เขารู้ ${x.pk} อ่าน ${x.rd} คืนนี้ ${x.nx||'-'} | boss ${x.b} hand ${x.hd} หลักฐาน ${x.n}`;
const MGS=[];const mg=async()=>{const o=await p.evaluate(()=>window.__mg&&__mg.open());if(!o)return;MGS.push(o.id+':'+o.type);await p.evaluate(()=>__mg.solve());await p.waitForTimeout(30)};
const c=async t=>{const l=p.locator('button:not([disabled])',{hasText:t}).first();if(!await l.count()){miss++;console.log('   MISSING',String(t),JSON.stringify(await st()));return false}await l.click();await p.waitForTimeout(30);await mg();return true};
const tab=async t=>{await p.locator(`[data-tab=${t}]`).click({timeout:2000}).catch(()=>{})};
const cl=async sel=>{const l=p.locator(sel).first();if(!await l.count()||await l.isDisabled()){miss++;console.log('   MISSING',sel,JSON.stringify(await st()));return false}await l.click();await p.waitForTimeout(30);await mg();return true};
const shot=async nm=>{if(!SP)return;await p.waitForTimeout(150);await p.screenshot({path:`${SP}/${nm||'r'+(++n)}.png`,fullPage:true})};
const many=async x=>{for(const t of [].concat(x||[]))await c(t)};
await c('เปิดแฟ้มใหม่');await shot('s6_open');await many(OPEN);
for(const [d,day] of ROUTE.entries()){
  if(day[0]){await many(day[0]);console.log(`วันที่ ${d+1} เช้า: ${[].concat(day[0]).join(' / ')}  → ${fmt(await st())}`)}
  if(d===1)await shot('s6_morning');
  await tab('dorm');console.log('   แผง:',await p.evaluate(()=>document.querySelector('.foep')?.innerText.replace(/\n/g,' | ')||'-'));
  for(const a of day[1]){
    if(a[0]==='talk'){await tab('people');await cl(`[data-a=talk][data-w=${a[1]}]`);await c(a[2])}
    else if(a[0]==='lie'){await tab('people');await cl(`[data-a=talk][data-w=${a[1]}]`);await cl('[data-a=lie]');await cl(`[data-a=lieopt][data-c=${a[2]}]`)}
    else if(a[0]==='re'){await tab('file');await cl(`[data-a=recheck][data-c=${a[1]}]`)}
    else if(a[0]==='act'){await tab('dorm');await cl(`[data-a=act][data-id=${a[1]}]`)}
    else if(a[0]==='ins'||a[0]==='insq'){await tab('dorm');await cl(`[data-a=${a[0]}][data-id=${a[1]}]`)}
    else if(a[0]==='snoop'){await tab('people');await cl(`[data-a=sheet][data-s=snoop]`);await cl(`[data-a=snoop][data-w=${a[1]}]`)}
    else if(a[0]==='board'){await tab('file');await cl('[data-a=sheet][data-s=board]');await cl(`[data-a=bcell][data-w=${a[1]}][data-t="${a[2]}"]`);await cl(`[data-a=bopt][data-c=${a[3]}]`)}
    else if(a[0]==='free'){await c(a[1])}
    const x=await st();console.log(`  ${String(++k).padStart(2)}. ${a.slice(0,4).join(' ').padEnd(40)} ${fmt(x)}  [${x.last||''}]`)}
  if(day[2]!==undefined){await cl('[data-a=dusk]');if(d===2)await shot('s6_chat');await p.evaluate(k=>__chat(k),day[3]||'mediate');
    if(await p.evaluate(()=>__game.S.phase==='node'))await many(day[2]);
    console.log(`  กลางดึก: ${day[2]} → ${fmt(await st())}`);
    let g=0;while(await p.evaluate(()=>__game.S.phase==='node')&&g++<6){console.log('   (ฉากต่อ)',await p.evaluate(()=>__game.node(__game.S.node).title));await cl('[data-a=pick]')}
    await c('รอให้เช้า');
    console.log('   เมื่อคืน:',await p.evaluate(()=>(document.querySelector('.card.foe:not(.foep)')||{}).innerText||'-').then(s=>s.replace(/\n/g,' ').slice(0,160)))}
}
await tab('file');if(SP)await p.screenshot({path:`${SP}/s6_file.png`,fullPage:true});
console.log('ก่อนชี้ตัว',fmt(await st()),'gap',await p.evaluate(()=>__game.gap('boss')+' | '+__game.gap('hand')),'flags',await p.evaluate(()=>JSON.stringify(__game.S.flags)));
const fill=await p.evaluate(t=>__fill(t),TRUE.s6);if(fill.length){miss++;console.log('ช่องที่เลือกไม่ได้',fill)}
console.log('คะแนนร่าง',await p.evaluate(()=>__game.score().n));if(!await p.evaluate(()=>__submit())){miss++;console.log('ยื่นไม่ได้')}
await shot('s6_final');await c('เดินลงไปกลางห้องบรรยาย');await p.waitForTimeout(100);if(SP)await p.screenshot({path:`${SP}/s6_end.png`,fullPage:true});
const end=await p.locator('.endtitle').count()?await p.locator('.endtitle').textContent():'(ไม่ถึงตอนจบ)';
const sub=await p.evaluate(()=>__game.S.sub);console.log('มินิเกมที่เล่นชนะ:',MGS.join(' '));console.log('ตอนจบ:',end,'| สรุปถูก',sub&&sub.n,'/5 | ปุ่มที่หาไม่เจอ',miss,'| errors',errs);await b.close();process.exit(miss||errs.length||!/ห้องบรรยายที่เงียบที่สุด/.test(end)?1:0)})();
