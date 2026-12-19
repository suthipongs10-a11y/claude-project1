// node tests/route_s8.js [โฟลเดอร์ภาพ|-] [office|stair]  เส้นทางจบดีที่สุดของตอนที่ 8 เปิดด้วย ?norand=1&seed=1
// สองทาง: office (ค่าเริ่มต้น) อ่านเซฟตาแรม และคืนวันที่ 16 ลุงเพิ่มนั่งเฝ้าออฟฟิศ · stair อ่านสมุดเวรวันที่ 15 ฟังหน้าประตู แล้วต่อหน้าที่ฉีกจากกล่องใต้บันไดหลัง
// ทั้งสองต้องถึง "ชื่อตาเฟื่องกลับเข้าโฉนด" และสรุปถูกครบห้าช่อง ทุกปุ่มกดผ่านหน้าจอจริง สมุดเวรเปิดจากปุ่มในแท็บหอพัก กระดานเส้นเวลาปักผ่านปุ่มในแผ่น
// แต่ละวัน: [ทางเลือกเช้า, [ช่วง...], ทางเลือกกลางดึก]  ช่วง: ['talk',คน] | ['ins',ที่] | ['log',วัน,ตัวเลือกเช้า,ตัวเลือกค่ำ] | ['pin',id,วัน,ที่]
const MODE=process.argv[3]||'office';
const {INPAGE,TRUE}=require('./lib');
const T=w=>['talk',w],I=p=>['ins',p],L=(d,a,b)=>['log',d,a,b],PN=(id,d,at)=>['pin',id,d,at];
const D1=['ขอให้ครูเล่าให้ฟังทั้งหมด',[I('store'),T('nuan'),L(12,'ออกไปเฝ้าประตูหน้าหอ','ช่วยสายใจติดประกาศหาห้องให้น้อง'),I('archive')],'ล็อกประตูห้องเก็บของเพิ่มอีกชั้น'];
// สมุดเวรอ่านช่วงพัก ไม่ใช้ช่วงของวัน (วันละหน้า) จึงไม่นับเป็นหนึ่งในสามช่วง
const ROUTE=MODE==='stair'?[
  D1,
  ['บอกป้าตรงๆ ว่ากำลังขุดเรื่องปี 2549',[T('jam'),T('wira'),I('store')],'ถ่ายรูปจากหน้าต่าง'],
  ['รับซอง แล้วถามว่าใครเป็นคนเสนอ',[I('archive'),T('kaew'),L(15,'เอาปิ่นโตไปส่งบ้านริมวัด','ยืนฟังหน้าประตูออฟฟิศ'),I('store')],[]],  // ได้สำเนาก่อนคืนนี้ ฉากรอยงัดจึงไม่มา

  ['ยิ้มแล้วเดินผ่าน',[T('kaew'),T('raem'),T('mod')],'เก็บจดหมายไว้ในแฟ้ม แล้วขุดต่อ'],
  ['บอกหลานว่าจะรีบไป',[T('kaew'),T('raem'),PN('stroke','3','clinic'),I('station')],'ขันหลอดกลับแล้วลงมา'],
  ['ช่วยป้าแจ่มปูกระดาษ',[I('stairw'),I('stairw'),I('stairw')],'ปิดสมุด'],
  ['เตรียมแฟ้ม',[I('wat'),I('oldoff'),I('clinic')],null]]
 :[
  D1,
  ['บอกป้าตรงๆ ว่ากำลังขุดเรื่องปี 2549',[T('wira'),I('store'),I('oldoff')],'ถ่ายรูปจากหน้าต่าง'],
  ['รับซอง แล้วถามว่าใครเป็นคนเสนอ',[I('archive'),T('kaew'),L(14,'ไปถ่ายเอกสารให้สายใจ','เดินตรวจโถงหน้าหอ'),I('store')],[]],  // ได้สำเนาก่อนคืนนี้ ฉากรอยงัดจึงไม่มา

  ['ยิ้มแล้วเดินผ่าน',[T('kaew'),T('raem'),PN('copy','14','store'),I('oldoff')],'เก็บจดหมายไว้ในแฟ้ม แล้วขุดต่อ'],
  ['บอกหลานว่าจะรีบไป',[T('kaew'),T('raem'),T('mod')],'ขันหลอดกลับแล้วลงมา'],
  ['ช่วยป้าแจ่มปูกระดาษ',[I('station'),L(16,'ตามไปส่งสายใจที่ป้ายรถเมล์','นั่งเฝ้าออฟฟิศ'),PN('fall','16','stairw'),PN('call','16','oldoff'),I('wat'),I('clinic')],'ปิดสมุด'],
  ['เตรียมแฟ้ม',[I('bank'),I('bank'),I('stairw')],null]];
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:+process.env.W||420,height:900},deviceScaleFactor:1});await p.addInitScript(INPAGE);
const SP=process.argv[2]&&process.argv[2]!=='-'?process.argv[2]:null;const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()==='error'&&errs.push(m.text()));
await p.goto('file://'+process.cwd()+'/index.html?norand=1&seed=1');await p.evaluate(()=>{localStorage.clear();localStorage.setItem('dormcase_cur','s8')});await p.reload();let k=0,miss=0;
const st=()=>p.evaluate(()=>{const S=__game.S,X=CASE.tl,t=X.TL(S);return{d:S.day,s:S.slot,t:S.trust,h:S.heat,m:S.money,b:CASE.cnt(S,'boss'),hd:CASE.cnt(S,'hand'),n:S.clues.length,rd:X.DAYS.filter(d=>t.rd[d]).length,pin:X.pinned(S),last:S.last&&S.last.delta}});
const fmt=x=>`ไว้ใจ ${x.t} จับตา ${x.h} เงิน ${x.m} | สมุดเวร ${x.rd} หมุด ${x.pin} | boss ${x.b} hand ${x.hd} หลักฐาน ${x.n}`;
const MGS=[];const mg=async()=>{const o=await p.evaluate(()=>window.__mg&&__mg.open());if(!o)return;MGS.push(o.id+':'+o.type);await p.evaluate(()=>__mg.solve());await p.waitForTimeout(30)};
const c=async t=>{const l=p.locator('button:not([disabled])',{hasText:t}).first();if(!await l.count()){miss++;console.log('   MISSING',String(t),JSON.stringify(await st()));return false}await l.click();await p.waitForTimeout(30);await mg();return true};
const tab=async t=>{await p.locator(`[data-tab=${t}]`).click({timeout:2000}).catch(()=>{})};
const cl=async sel=>{const l=p.locator(sel).first();if(!await l.count()||await l.isDisabled()){miss++;console.log('   MISSING',sel,JSON.stringify(await st()));return false}await l.click();await p.waitForTimeout(30);await mg();return true};
const shot=async nm=>{if(!SP)return;await p.waitForTimeout(150);await p.screenshot({path:`${SP}/${nm}_${+process.env.W||420}.png`,fullPage:true})};
const many=async x=>{for(const t of [].concat(x||[]))await c(t)};
await c('เปิดสมุดเวร');await shot('s8_'+MODE+'_open');
for(const [d,day] of ROUTE.entries()){
  await many(day[0]);console.log(`วันที่ ${d+1} เช้า: ${day[0]}  → ${fmt(await st())}`);
  await tab('dorm');
  for(const a of day[1]){
    if(a[0]==='talk'){await tab('people');await cl(`[data-a=talk][data-w=${a[1]}]`);await cl('[data-a=ans][data-k=g]')}
    else if(a[0]==='ins'){await tab('dorm');await cl(`[data-a=ins][data-id=${a[1]}]`)}
    else if(a[0]==='log'){await tab('dorm');await cl(`[data-a=act][data-id=log${a[1]}]`);if(d===0)await shot('s8_'+MODE+'_past_a');
      await c(a[2]);if(d===0)await shot('s8_'+MODE+'_past_b');await c(a[3]);if(d===0)await shot('s8_'+MODE+'_past_back');await cl('[data-a=pick]')}
    else if(a[0]==='pin'){await tab('dorm');await cl('[data-a=sheet][data-s=tl]');
      await cl(`#sheet [data-a=kx][data-k=sd][data-p=${a[1]}][data-v="${a[2]}"]`);await cl(`#sheet [data-a=kx][data-k=sa][data-p=${a[1]}][data-v=${a[3]}]`);
      await cl(`#sheet [data-a=kx][data-k=pin][data-p=${a[1]}]`);if(SP)await p.screenshot({path:`${SP}/s8_${MODE}_board_${a[1]}_${+process.env.W||420}.png`,fullPage:true});await cl('#sheet button[data-a=close]')}
    const x=await st();console.log(`  ${String(++k).padStart(2)}. ${(a[0]+' '+a[1]).padEnd(16)} ${fmt(x)}  [${x.last||''}]`)}
  if(d===ROUTE.length-1)break;
  await cl('[data-a=dusk]');if(d===2)await shot('s8_'+MODE+'_chat');await p.evaluate(()=>__chat('mediate'));
  if(day[2]){if(await p.evaluate(()=>__game.S.phase==='node'))await many(day[2]);console.log(`  กลางดึก: ${day[2]} → ${fmt(await st())}`);
    let g=0;while(await p.evaluate(()=>__game.S.phase==='node')&&g++<6)await cl('[data-a=pick]');
    await c('รอให้เช้า')}
}
const fl=await p.evaluate(()=>JSON.stringify(__game.S.flags));console.log('ธง',fl);
await tab('file');if(SP)await p.screenshot({path:`${SP}/s8_${MODE}_file_${+process.env.W||420}.png`,fullPage:true});
const fill=await p.evaluate(t=>__fill(t),TRUE.s8);if(fill.length){miss++;console.log('ช่องที่เลือกไม่ได้',fill)}
console.log('คะแนนร่าง',await p.evaluate(()=>__game.score().n));if(!await p.evaluate(()=>__submit())){miss++;console.log('ยื่นไม่ได้')}
await shot('s8_'+MODE+'_final');await c('เปิดทุกอย่าง');await p.waitForTimeout(100);if(SP)await p.screenshot({path:`${SP}/s8_${MODE}_end_${+process.env.W||420}.png`,fullPage:true});
const end=await p.locator('.endtitle').count()?await p.locator('.endtitle').textContent():'(ไม่ถึงตอนจบ)';
const sub=await p.evaluate(()=>__game.S.sub);console.log('มินิเกมที่เล่นชนะ:',MGS.join(' '));console.log('ตอนจบ:',end,'| สรุปถูก',sub&&sub.n,'/5 | ปุ่มที่หาไม่เจอ',miss,'| errors',errs);await b.close();process.exit(miss||errs.length||!/ชื่อตาเฟื่องกลับเข้าโฉนด/.test(end)||!sub||sub.n!==5?1:0)})();
