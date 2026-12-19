// node tests/ends_s7.js (SHOTS=<โฟลเดอร์> W=<กว้าง> เก็บภาพตอนจบ)  บังคับสถานะเพื่อเปิดตอนจบทุกแบบของตอนที่ 7 (ผลคืนวันศุกร์ทุกแบบ แพะทุกคน ซองที่สอง คนของเฮียตง เสี่ยรู้ก่อน) พิมพ์คำตัดสินของแต่ละแบบ
const {INPAGE,TRUE}=require('./lib');
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const W=+process.env.W||0,SH=process.env.SHOTS||'';const p=await b.newPage(W?{viewport:{width:W,height:900}}:{});await p.addInitScript(INPAGE);
const errs=[];p.on('pageerror',e=>errs.push(e.message));let bad=0;const seen=new Set();
const URL='file://'+process.cwd()+'/index.html';
const RUN=o=>({run:{i:6,res:{},rec:{},fake:0,ab:0,fall:null,esc:0,framed:0,cur:null,on:1,...o}});
const boot=async(set,clues)=>{await p.goto(URL);await p.evaluate(()=>{localStorage.clear();localStorage.setItem('dormcase_cur','s7')});await p.reload();
  await p.click('[data-a=start]');
  await p.evaluate(([s,c])=>{const S=__game.S,C=CASE.C,st0={...S.stk};Object.assign(S,s);S.flags={...(s.flags||{})};S.stk={...st0,...(s.stk||{})};
    S.clues=Array.isArray(c)?c:c==='all'?Object.keys(C):[];
    localStorage.setItem(CASE.save,JSON.stringify(S))},[set,clues]);await p.reload()};
const title=async()=>p.locator('.endtitle').count().then(n=>n?p.locator('.endtitle').textContent().then(t=>t.trim()):'(no ending)');
const report=async(name,want)=>{const t=await title();const ok=t.includes(want);if(!ok)bad++;else seen.add(want);
  const v=await p.locator('.verdict').count()?(await p.locator('.verdict').innerText()).replace(/\s+/g,' ').trim().slice(0,260):'(no verdict)';
  if(SH)await p.screenshot({path:`${SH}/s7_end_${name}_${W||'d'}.png`,fullPage:true});console.log((ok?'ok  ':'FAIL')+' '+name.padEnd(14),'→',t,'\n      ',v)};
const clk=async(name,ts)=>{for(const t of ts){const l=p.locator('button:not([disabled])',{hasText:t}).first();if(!await l.count()){console.log(name,'MISSING',t);return}await l.click();await p.waitForTimeout(25)}};
const run=async(name,want,set,clues,form,clicks)=>{await boot({day:6,slot:1,phase:'accuse',tab:'file',...set},clues);await p.locator('[data-tab=file]').click({timeout:1500}).catch(()=>{});
  if(form){const miss=await p.evaluate(f=>__fill(f),form);if(miss.length)console.log(name,'MISSING slot',miss);if(!await p.evaluate(()=>__submit()))console.log(name,'submit disabled')}
  await clk(name,clicks);await report(name,want)};
const node=async(name,want,set,clues,clicks)=>{await boot({phase:'node',after:'sleep',...set},clues);await clk(name,clicks);await report(name,want)};
const Tr=TRUE.s7,F=o=>({...Tr,...o}),GO='ยื่นทุกอย่างให้ผู้กองมด',ALL={voice:1,money:1,docs:1};
await run('best','ข้าวต้มหมดหม้อ',{op:RUN({rec:ALL}),flags:{pukTurn:1}},'all',Tr,[GO]);
await run('bestNoPuk','ข้าวต้มหมดหม้อ',{op:RUN({rec:ALL})},'all',Tr,[GO]);
await run('costlyRec','ได้ตัวแต่มีรอยรั่ว',{op:RUN({rec:{voice:1,docs:1}})},'all',Tr,[GO]);
await run('costlyForm','ได้ตัวแต่มีรอยรั่ว',{op:RUN({rec:ALL})},'all',F({mole:'wan'}),[GO]);
await run('costlyEsc','ได้ตัวแต่มีรอยรั่ว',{op:RUN({rec:ALL,esc:1})},'all',Tr,[GO]);
await run('fall','คนที่ยืนรับหน้า',{op:RUN({rec:ALL,fall:'ked'})},'all',Tr,[GO]);
await run('paper','บ้านรอด เสี่ยลอย',{op:RUN({rec:{voice:1}}),flags:{pukTurn:1}},'all',Tr,[GO]);
await run('paperOnly','บ้านรอด เสี่ยลอย',{op:RUN({rec:ALL})},'all',Tr,['ยื่นเรื่องระงับการโอนบ้านครูนวลอย่างเดียว']);
await run('hollow','ทุกอย่างเรียบร้อยเกินไป',{op:RUN({rec:ALL,fake:1})},'all',Tr,[GO]);
await run('framed','ลายเซ็นของผู้ซื้อ',{op:RUN({rec:ALL,framed:1})},'all',Tr,[GO]);
await run('lost','ป้ายที่รั้ว',{op:RUN({rec:{voice:1}})},'all',Tr,[GO]);
await run('lostNone','ป้ายที่รั้ว',{op:RUN({})},'all',F({boss:'none'}),[]);
await run('wira','ทนายที่ไม่มีลายเซ็น',{op:RUN({rec:ALL})},'all',F({boss:'wira'}),[]);
for(const w of ['tong','mai','puk','wan'])await run('goat '+w,'แพะรับบาป',{op:RUN({rec:ALL})},'all',F({boss:w}),[]);
// ซองที่สอง: เช้าวันที่ 6
await node('took','ซองที่สอง',{day:6,slot:0,node:'m6',after:'play',op:RUN({rec:ALL})},'all',['รับซอง ส่งไฟล์ให้ทนาย']);
// คนของเฮียตง: ขั้นตำรวจเข้าพังเพราะเฮียตงอยู่ในทีมโดยไม่ได้กัน
await node('tongfirst','คนของเฮียตงมาก่อน',{day:5,slot:3,node:'r6',op:{team:{buyer:'ked',tech:'ton',eye:'meen',ins:'tong'},
  ...RUN({i:5,rec:ALL,cur:{i:5,o:'break',is:[{k:'tong',t:'เฮียตงส่งคนมารอเก็บเสี่ยเองก่อนตำรวจ'}],c:null,w:'meen'}})},flags:{in_ked:1,in_ton:1,in_meen:1,in_tong:1}},'all',['วิ่งไปเคาะประตูหลังเอง']);
// เสี่ยรู้ก่อน: หนอนอยู่ในทีม ระแวงใกล้เต็ม คืนนี้ข่าวรั่วอีกคืน
await boot({day:3,slot:3,phase:'dusk',trust:60,stk:{oat:95},flags:{in_mai:1},op:{team:{buyer:null,tech:'mai',eye:null,ins:null}}},[]);
await p.locator('[data-a=dusk]').click();await p.evaluate(()=>__chat('ignore'));
for(let i=0;i<4&&await p.locator('[data-a=pick]:not([disabled])').count();i++)await p.locator('[data-a=pick]:not([disabled])').first().click();
await p.locator('[data-a=sleep]').click({timeout:1500}).catch(()=>{});await report('blown','เสี่ยรู้ก่อน');
// หอที่ไม่มีใครเชื่อ: ความไว้ใจต่ำตอนครบวัน
await boot({day:2,slot:3,phase:'dusk',trust:8},[]);await p.locator('[data-a=dusk]').click();await p.evaluate(()=>__chat('ignore'));
for(let i=0;i<4&&await p.locator('[data-a=pick]:not([disabled])').count();i++)await p.locator('[data-a=pick]:not([disabled])').first().click();
await p.locator('[data-a=sleep]').click({timeout:1500}).catch(()=>{});await report('empty','หอที่ไม่มีใครเชื่อ');
const ENDS=await p.evaluate(()=>Object.values(CASES.s7.ENDS).map(e=>e[0]).filter(Boolean));const unseen=ENDS.filter(e=>![...seen].some(s=>e.includes(s)));
console.log('ตอนจบทั้งหมด',ENDS.length,'ที่ไม่ได้เปิด',unseen);if(unseen.length)bad++;
console.log('errors',errs,'fail',bad);await b.close();process.exit(bad||errs.length?1:0)})()
