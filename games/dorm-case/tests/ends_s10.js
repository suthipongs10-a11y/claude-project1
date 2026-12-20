// node tests/ends_s10.js (SHOTS=<โฟลเดอร์> W=<กว้าง> เก็บภาพตอนจบ)  บังคับสถานะเพื่อเปิดตอนจบทุกแบบของตอนที่ 10
// ทุกตอนจบต้องขึ้นพร้อมคำอธิบาย (verdict) และตอนจบที่ไม่ดีต้องมีคำใบ้ว่าขาดอะไร (endHints)
const {INPAGE,TRUE,BEST10}=require('./lib');
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const W=+process.env.W||0,SH=process.env.SHOTS||'';const p=await b.newPage(W?{viewport:{width:W,height:900}}:{});await p.addInitScript(INPAGE);
const errs=[];p.on('pageerror',e=>errs.push(e.message));let bad=0;const seen=new Set();
const URL=process.env.BASE||'file://'+process.cwd()+'/index.html';
const boot=async(set,clues)=>{await p.goto(URL);await p.evaluate(()=>{localStorage.clear();localStorage.setItem('dormcase_cur','s10')});await p.reload();
  await p.click('[data-a=start]');
  await p.evaluate(([s,c])=>{const S=__game.S,C=CASE.C;Object.assign(S,s);S.flags={...(s.flags||{})};S.cc={...(s.cc||{})};
    S.clues=Array.isArray(c)?c:c==='all'?Object.keys(C):[];
    localStorage.setItem(CASE.save,JSON.stringify(S))},[set,clues]);await p.reload()};
const title=async()=>p.locator('.endtitle').count().then(n=>n?p.locator('.endtitle').textContent().then(t=>t.trim()):'(no ending)');
const report=async(name,want)=>{const t=await title();const id=await p.evaluate(()=>__game.S.end&&__game.S.end.id);const ok=t.includes(want);if(!ok)bad++;else seen.add(want);
  const v=await p.locator('.verdict').count()?(await p.locator('.verdict').innerText()).replace(/\s+/g,' ').trim().slice(0,260):'(no verdict)';
  const [hint,isGood]=await p.evaluate(id=>{const h=(CASE.endHints||{})[id];return [typeof h==='function'?h(__game.S):h||'',CASE.good.includes(id)]},id);
  if(ok&&!/[\u0E00-\u0E7F]/.test(v)){bad++;console.log('FAIL',name,'verdict has no explanation')}
  if(ok&&!isGood&&!hint){bad++;console.log('FAIL',name,'no end hint for',id)}
  if(SH)await p.screenshot({path:`${SH}/s10_end_${name}_${W||'d'}.png`,fullPage:true});console.log((ok?'ok  ':'FAIL')+' '+name.padEnd(12),'→',t,'('+id+')','\n      ',v)};
const clk=async(name,ts)=>{for(const t of ts){const l=p.locator('button:not([disabled])',{hasText:t}).first();if(!await l.count()){console.log(name,'MISSING',t);bad++;return}await l.click();await p.waitForTimeout(25)}};
const run=async(name,want,set,clues,form,clicks)=>{await boot({day:7,slot:1,phase:'accuse',tab:'file',trust:60,...set},clues);await p.locator('[data-tab=file]').click({timeout:1500}).catch(()=>{});
  if(form){const miss=await p.evaluate(f=>__fill(f),form);if(miss.length){console.log(name,'MISSING slot',miss);bad++}if(!await p.evaluate(()=>__submit())){console.log(name,'submit disabled');bad++}}
  await clk(name,clicks);await report(name,want)};
const node=async(name,want,set,clues,clicks)=>{await boot({phase:'node',after:'play',trust:60,...set},clues);await clk(name,clicks);await report(name,want)};
const Tr=TRUE.s10,F=o=>({...Tr,...o}),AUTO='ให้ทนายนพว่าความตามกระดานจนจบ';
const B=BEST10(),cc=o=>({...B.cc,...o}),bd=o=>({...B.cc.bd,...o});
const allBut=async drop=>{await p.goto(URL);await p.evaluate(()=>{localStorage.clear();localStorage.setItem('dormcase_cur','s10')});await p.reload();await p.waitForFunction(()=>CASES.s10&&CASES.s10.C);
  return p.evaluate(d=>Object.keys(CASES.s10.C).filter(c=>!(typeof d==='string'?CASES.s10.C[c][d]:d.includes(c))),drop)};
const noLinks=await allBut('ln');
// คนที่ยืนยันแทนเอกสารได้ (60 ขึ้นไป) ลดลงเหลือ 55: ยังขึ้นให้การได้ แต่ยืนยันแทนเอกสารไม่ได้
const LOW={...B.cc.lo,meen:55,kaew:55,pa:55,ton:55,por:55};
await run('best','บ้านที่ยืนได้เพราะคน',{flags:B.flags,cc:cc({})},'all',Tr,[AUTO]);
await run('coop','หอที่ผู้เช่าค้ำไว้',{cc:cc({})},'all',Tr,[AUTO]);
await run('trust','คำพิพากษาที่ไม่มีใครปรบมือ',{cc:cc({lo:{...B.cc.lo,jam:45,sri:45,mod:45,pim:45,meen:45,nuan:45,por:45,ek:45}})},'all',Tr,[AUTO]);
await run('honest','จำเลยที่ยอมรับ',{cc:cc({lo:LOW})},noLinks,{boss:'wira'},[AUTO]);
await run('walk','ทนายที่เดินออกจากศาล',{cc:cc({lo:LOW,bd:bd({k3:{w:'mod',ev:'oatCase',st:'deny'}})})},noLinks,{boss:'wira'},[AUTO]);
await run('saklone','ประธานรับแทน',{cc:cc({})},'all',F({boss:'sak'}),[AUTO]);
await run('lockonly','ช่างกุญแจคนเดียว',{cc:cc({})},'all',F({boss:'lock'}),[AUTO]);
await run('pablame','โทษป้า',{cc:cc({})},'all',Tr,['ให้การว่าป้าเป็นคนสั่งทุกอย่าง']);
await run('selfblame','รับแทนทั้งหมด',{cc:cc({})},'all',Tr,['รับผิดทุกข้อคนเดียวแทนป้า']);
const noK1=await allBut(['lockCam','keyBlank','lockDebt','lockAdmit']);
await run('broke','ข้อหาที่พังต่อหน้าศาล',{cc:cc({bd:bd({k1:{w:'jam',ev:'keyRule',st:'deny'}})})},noK1,{boss:'wira'},[AUTO]);
await run('alone','ไม่มีใครขึ้นให้การ',{},[],{boss:'wira'},[AUTO]);
// ข้อหาที่สี่ อัยการถอนความเห็นแล้ว แต่ฝ่ายเราไม่มีทั้งพยานและหลักฐาน: พังโดยไม่ใช่เพราะของแย้ง ข้ออื่นมีพยาน
await run('partial','ผิดบางข้อ',{cc:cc({lo:{...B.cc.lo,pim:45,por:45,mod:80},bd:bd({k4:{st:'deny'}})})},(await allBut(['pimStmt','porRawF','courtReqC'])),{boss:'wira'},[AUTO]);
await run('nobody','ไม่ชี้ใคร',{},'all',F({boss:'none'}),[]);
for(const g of ['tong','hong','korn'])await run('goat '+g,'แพะรับบาป',{},'all',F({boss:g}),[]);
// ฉากที่จบเกมเอง: รับสารภาพเช้าวันที่ 4 · วิ่งตามคนในออฟฟิศคืนที่ 3
await node('plea','รับสารภาพในวันที่สี่',{day:4,slot:0,node:'m4'},['warrant','charge'],['รับสารภาพแลกโทษรอลงอาญา']);
await node('run','ผิดเงื่อนไขประกัน',{day:3,slot:2,node:'n3',after:'sleep'},['warrant','charge','bailBond'],['วิ่งตามคนนั้นออกไปนอกหอ']);
// หอที่ไม่มีใครค้ำ: ความไว้ใจต่ำตอนครบวัน
await boot({day:3,slot:2,phase:'dusk',trust:4},['warrant','charge','bailBond']);await p.locator('[data-a=dusk]').click();await p.evaluate(()=>__chat('ignore'));
for(let i=0;i<4&&await p.locator('[data-a=pick]:not([disabled])').count();i++)await p.locator('[data-a=pick]:not([disabled])').first().click();
await p.locator('[data-a=sleep]').click({timeout:1500}).catch(()=>{});await report('empty','หอที่ไม่มีใครค้ำ');
const ENDS=await p.evaluate(()=>Object.values(CASES.s10.ENDS).map(e=>e[0]).filter(Boolean));const unseen=ENDS.filter(e=>![...seen].some(s=>e.includes(s)));
console.log('ตอนจบทั้งหมด',ENDS.length,'ที่ไม่ได้เปิด',unseen);if(unseen.length)bad++;
console.log('errors',errs,'fail',bad);await b.close();process.exit(bad||errs.length?1:0)})()
