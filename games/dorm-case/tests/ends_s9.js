// node tests/ends_s9.js (SHOTS=<โฟลเดอร์> W=<กว้าง> เก็บภาพตอนจบ)  บังคับสถานะเพื่อเปิดตอนจบทุกแบบของตอนที่ 9
// (ห้องออฟฟิศทุกทาง ปล่อยพิม ชี้ปอ ชี้วีระ แพะ ไม่ชี้ใคร สารวัตรพาไปทั้งตอนยื่นและกลางดึก ยกให้ตำรวจวันที่ 4 หอร้าง)
const {INPAGE,TRUE}=require('./lib');
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const W=+process.env.W||0,SH=process.env.SHOTS||'';const p=await b.newPage(W?{viewport:{width:W,height:900}}:{});await p.addInitScript(INPAGE);
const errs=[];p.on('pageerror',e=>errs.push(e.message));let bad=0;const seen=new Set();
const URL='file://'+process.cwd()+'/index.html';
const boot=async(set,clues)=>{await p.goto(URL);await p.evaluate(()=>{localStorage.clear();localStorage.setItem('dormcase_cur','s9')});await p.reload();
  await p.click('[data-a=start]');
  await p.evaluate(([s,c])=>{const S=__game.S,C=CASE.C;Object.assign(S,s);S.flags={...(s.flags||{})};S.cc={sus:15,pred:{},out:{},desk:{},sel:{},...(s.cc||{})};
    S.clues=Array.isArray(c)?c:c==='all'?Object.keys(C):[];
    localStorage.setItem(CASE.save,JSON.stringify(S))},[set,clues]);await p.reload()};
const title=async()=>p.locator('.endtitle').count().then(n=>n?p.locator('.endtitle').textContent().then(t=>t.trim()):'(no ending)');
const report=async(name,want)=>{const t=await title();const ok=t.includes(want);if(!ok)bad++;else seen.add(want);
  const v=await p.locator('.verdict').count()?(await p.locator('.verdict').innerText()).replace(/\s+/g,' ').trim().slice(0,260):'(no verdict)';
  if(SH)await p.screenshot({path:`${SH}/s9_end_${name}_${W||'d'}.png`,fullPage:true});console.log((ok?'ok  ':'FAIL')+' '+name.padEnd(14),'→',t,'\n      ',v)};
const clk=async(name,ts)=>{for(const t of ts){const l=p.locator('button:not([disabled])',{hasText:t}).first();if(!await l.count()){console.log(name,'MISSING',t);bad++;return}await l.click();await p.waitForTimeout(25)}};
const run=async(name,want,set,clues,form,clicks)=>{await boot({day:7,slot:1,phase:'accuse',tab:'file',...set},clues);await p.locator('[data-tab=file]').click({timeout:1500}).catch(()=>{});
  if(form){const miss=await p.evaluate(f=>__fill(f),form);if(miss.length){console.log(name,'MISSING slot',miss);bad++}if(!await p.evaluate(()=>__submit())){console.log(name,'submit disabled');bad++}}
  await clk(name,clicks);await report(name,want)};
const node=async(name,want,set,clues,clicks)=>{await boot({phase:'node',after:'play',...set},clues);await clk(name,clicks);await report(name,want)};
const Tr=TRUE.s9,F=o=>({...Tr,...o}),GO='เปิดทุกอย่างต่อหน้า',READ='ให้พิมอ่านข้อความสุดท้าย';
const allBut=async drop=>{await p.goto(URL);await p.evaluate(()=>{localStorage.clear();localStorage.setItem('dormcase_cur','s9')});await p.reload();await p.waitForFunction(()=>CASES.s9&&CASES.s9.C);return p.evaluate(d=>Object.keys(CASES.s9.C).filter(c=>!d.includes(c)),drop)};
await run('best','เรื่องที่ได้ยินพร้อมกัน',{flags:{defuse:1,pimHeard:1}},'all',Tr,[GO]);
await run('bestRead','เรื่องที่ได้ยินพร้อมกัน',{flags:{defuse:1}},'all',Tr,[READ]);
await run('bestByForm','เรื่องที่ได้ยินพร้อมกัน',{flags:{pimHeard:1}},'all',Tr,[GO]);   // ไม่ได้ถอดสายเอง แต่สรุปถูกว่าครั้งที่เจ็ดคือสัญญาณ ตำรวจไปถอดทัน
await run('quietNoHear','คดีที่ปิดเงียบ',{flags:{defuse:1}},'all',Tr,[GO]);
await run('quietExposed','คดีที่ปิดเงียบ',{flags:{defuse:1,pimHeard:1,porExp:1}},'all',Tr,[GO]);
await run('quietSus','คดีที่ปิดเงียบ',{flags:{defuse:1,pimHeard:1},cc:{sus:70}},'all',Tr,[GO]);
await run('quietForm','คดีที่ปิดเงียบ',{flags:{defuse:1,pimHeard:1}},'all',F({leak:'korn'}),[GO]);
const thin=await allBut(['chatSaw','returnBox','lengTypist','lengBook','iwVisitor','visitLog','courtReq','pimAdmitKey','jamKey','camMail','roofPhone']);
await run('reachBoss','จดหมายที่ยังไม่มีชื่อผู้ส่ง',{flags:{defuse:1,pimHeard:1}},thin,Tr,[GO]);
await run('reachForm','จดหมายที่ยังไม่มีชื่อผู้ส่ง',{flags:{defuse:1,pimHeard:1}},'all',F({leak:'korn',where:'clinic'}),[GO]);
await run('hurt','บันไดคืนที่เจ็ด',{flags:{pimHeard:1}},'all',F({seventh:'push'}),[GO]);
await run('airedDrill','เสียงสารภาพที่ไม่ใช่ของคุณ',{flags:{marshal:1}},'all',F({seventh:'push'}),[GO]);
await run('airedPor','เสียงสารภาพที่ไม่ใช่ของคุณ',{flags:{porRec:1}},'all',F({seventh:'fire'}),[GO]);
await run('walk','พี่สาวที่เดินออกไป',{flags:{defuse:1}},'all',Tr,['ปล่อยพิมไป']);
await run('porblame','คนเล่าเรื่องรับแทน',{},'all',F({boss:'por'}),[]);
await run('wira','ทนายที่ช่วยฟรี',{},'all',F({boss:'wira'}),[]);
await run('goat leng','แพะรับบาป',{},'all',F({boss:'leng'}),[]);
await run('goat iw','แพะรับบาป',{},'all',F({boss:'iw'}),[]);
await run('goat korn','แพะรับบาป',{},'all',F({boss:'korn'}),[]);
await run('emptied','จดหมายฉบับที่แปด',{},'all',F({boss:'none'}),[]);
await run('takenAtDesk','ผู้ดูแลหอในห้องสอบสวน',{flags:{defuse:1,pimHeard:1},cc:{sus:90}},'all',Tr,[GO]);
// ฉากที่จบเกมเอง: ยกให้ตำรวจเช้าวันที่ 4 · สารวัตรสงสัยถึงร้อยตอนจบคืน
await node('quit','ส่งต่อให้ตำรวจ',{day:4,slot:0,node:'m4'},['L1','L2','L3a'],['ยกจดหมายทั้งหมดให้สารวัตรกร']);
await boot({day:3,slot:3,phase:'dusk',cc:{sus:100}},['L1','L2','L3a']);await p.locator('[data-a=dusk]').click();await p.evaluate(()=>__chat('ignore'));
for(let i=0;i<4&&await p.locator('[data-a=pick]:not([disabled])').count();i++)await p.locator('[data-a=pick]:not([disabled])',{hasText:'เก็บไว้เอง'}).first().click();
await p.locator('[data-a=sleep]').click({timeout:1500}).catch(()=>{});await report('takenNight','ผู้ดูแลหอในห้องสอบสวน');
// หอที่ไม่มีใครเชื่อ: ความไว้ใจต่ำตอนครบวัน
await boot({day:2,slot:3,phase:'dusk',trust:4},['L1','L2']);await p.locator('[data-a=dusk]').click();await p.evaluate(()=>__chat('ignore'));
for(let i=0;i<4&&await p.locator('[data-a=pick]:not([disabled])').count();i++)await p.locator('[data-a=pick]:not([disabled])').first().click();
await p.locator('[data-a=sleep]').click({timeout:1500}).catch(()=>{});await report('empty','หอที่ไม่มีใครเชื่อ');
const ENDS=await p.evaluate(()=>Object.values(CASES.s9.ENDS).map(e=>e[0]).filter(Boolean));const unseen=ENDS.filter(e=>![...seen].some(s=>e.includes(s)));
console.log('ตอนจบทั้งหมด',ENDS.length,'ที่ไม่ได้เปิด',unseen);if(unseen.length)bad++;
console.log('errors',errs,'fail',bad);await b.close();process.exit(bad||errs.length?1:0)})()
