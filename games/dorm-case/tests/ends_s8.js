// node tests/ends_s8.js (SHOTS=<โฟลเดอร์> W=<กว้าง> เก็บภาพตอนจบ)  บังคับสถานะเพื่อเปิดตอนจบทุกแบบของตอนที่ 8 (ห้องสอบสวนทุกทาง แพะ คนที่ตายแล้ว ทนาย ไฟไหม้ ยายแก้ว จดหมาย ขายหอ หอร้าง)
const {INPAGE,TRUE}=require('./lib');
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const W=+process.env.W||0,SH=process.env.SHOTS||'';const p=await b.newPage(W?{viewport:{width:W,height:900}}:{});await p.addInitScript(INPAGE);
const errs=[];p.on('pageerror',e=>errs.push(e.message));let bad=0;const seen=new Set();
const URL='file://'+process.cwd()+'/index.html';
const boot=async(set,clues)=>{await p.goto(URL);await p.evaluate(()=>{localStorage.clear();localStorage.setItem('dormcase_cur','s8')});await p.reload();
  await p.click('[data-a=start]');
  await p.evaluate(([s,c])=>{const S=__game.S,C=CASE.C,st0={...S.stk};Object.assign(S,s);S.flags={...(s.flags||{})};
    S.clues=Array.isArray(c)?c:c==='all'?Object.keys(C):[];
    localStorage.setItem(CASE.save,JSON.stringify(S))},[set,clues]);await p.reload()};
const title=async()=>p.locator('.endtitle').count().then(n=>n?p.locator('.endtitle').textContent().then(t=>t.trim()):'(no ending)');
const report=async(name,want)=>{const t=await title();const ok=t.includes(want);if(!ok)bad++;else seen.add(want);
  const v=await p.locator('.verdict').count()?(await p.locator('.verdict').innerText()).replace(/\s+/g,' ').trim().slice(0,260):'(no verdict)';
  if(SH)await p.screenshot({path:`${SH}/s8_end_${name}_${W||'d'}.png`,fullPage:true});console.log((ok?'ok  ':'FAIL')+' '+name.padEnd(14),'→',t,'\n      ',v)};
const clk=async(name,ts)=>{for(const t of ts){const l=p.locator('button:not([disabled])',{hasText:t}).first();if(!await l.count()){console.log(name,'MISSING',t);return}await l.click();await p.waitForTimeout(25)}};
const run=async(name,want,set,clues,form,clicks)=>{await boot({day:7,slot:1,phase:'accuse',tab:'file',...set},clues);await p.locator('[data-tab=file]').click({timeout:1500}).catch(()=>{});
  if(form){const miss=await p.evaluate(f=>__fill(f),form);if(miss.length)console.log(name,'MISSING slot',miss);if(!await p.evaluate(()=>__submit()))console.log(name,'submit disabled')}
  await clk(name,clicks);await report(name,want)};
const node=async(name,want,set,clues,clicks)=>{await boot({phase:'node',after:'sleep',...set},clues);await clk(name,clicks);await report(name,want)};
const Tr=TRUE.s8,F=o=>({...Tr,...o}),GO='เปิดทุกอย่าง',DEAL={kaewHeard:1,kaewLease:1,auntYes:1};
// 'all' ลบบางชิ้น: ใช้รายการเต็มจากไฟล์คดี
const allBut=async drop=>{await p.goto(URL);await p.evaluate(()=>{localStorage.clear();localStorage.setItem('dormcase_cur','s8')});await p.reload();return p.evaluate(d=>Object.keys(CASES.s8.C).filter(c=>!d.includes(c)),drop)};
await run('best','ชื่อตาเฟื่องกลับเข้าโฉนด',{flags:DEAL},'all',Tr,[GO]);
await run('lostNoLease','ความจริงที่ราคาเท่าหอทั้งหลัง',{flags:{kaewHeard:1,auntYes:1}},'all',Tr,[GO]);
await run('lostNoAunt','ความจริงที่ราคาเท่าหอทั้งหลัง',{flags:{kaewHeard:1,kaewLease:1}},'all',Tr,[GO]);
await run('lostForm','ความจริงที่ราคาเท่าหอทั้งหลัง',{flags:DEAL},'all',F({torn:'list'}),[GO]);
await run('aloneNoProof','ชิตรับคนเดียว',{flags:DEAL},await allBut(['wiraSign','hospRec','copyPage']),Tr,[GO]);
await run('bestByRecord','ชื่อตาเฟื่องกลับเข้าโฉนด',{flags:DEAL},await allBut(['wiraSign','copyPage']),Tr,[GO]);
await run('aloneForm','ชิตรับคนเดียว',{flags:DEAL},'all',F({torn:'list',knew:'nuan'}),[GO]);
await run('buried','หอยังอยู่ กระดาษยังเงียบ',{flags:DEAL},'all',Tr,['ยื่นเฉพาะคืนวันที่ 16']);
await run('burned','ป้ายประกาศเป็นขี้เถ้า',{flags:{...DEAL,pageGone:1}},'all',Tr,[GO]);
await run('burnedNone','ป้ายประกาศเป็นขี้เถ้า',{flags:{pageGone:1}},'all',F({boss:'none'}),[]);
await run('late','เรื่องที่ไม่มีใครได้เล่า',{flags:{kaewSick:1,kaewGone:1}},'all',Tr,[GO]);
await run('blame','โทษคนที่ตายแล้ว',{},'all',F({boss:'raem'}),[]);
await run('wiraonly','ทนายที่ไม่ได้อยู่บนบันได',{},'all',F({boss:'wira'}),[]);
await run('fall','อุบัติเหตุตามแฟ้ม',{},'all',F({boss:'none'}),[]);
await run('goat sri','แพะรับบาป',{},'all',F({boss:'sri'}),[]);
// ฉากที่จบเกมเอง: ขายหอ (เช้าวันที่ 3) เลิกขุด (คืนวันที่ 4) ไฟไหม้แล้วรอ (คืนวันที่ 5) ยายแก้วจากไป (คืนวันที่ 6 แล้วยื่น)
await node('sold','ห้าล้านบาท',{day:3,slot:0,node:'m3',after:'play'},[],['เซ็นรับข้อเสนอ ขายหอ']);
await node('letters','จดหมายที่มาก่อน',{day:4,slot:3,node:'n4'},['logBook'],['เก็บสมุดเวรเข้าลิ้นชัก เลิกขุด']);
const only=async(name,set,clues,clicks)=>{await boot({phase:'node',after:'sleep',...set},clues);await clk(name,clicks)};
await only('fire',{day:5,slot:3,node:'n5',heat:45},['logBook','boardOld'],['โทรเรียกรถดับเพลิง']);
// หลังไฟไหม้ ธง pageGone ต้องติดและพาไปตอนจบไฟไหม้ตอนยื่น
const pg=await p.evaluate(()=>!!__game.S.flags.pageGone);console.log(pg?'ok   ไฟไหม้แล้วธง pageGone ติด':'FAIL ไฟไหม้แล้วไม่มีธง pageGone');if(!pg)bad++;
await only('kaewGone',{day:6,slot:3,node:'n6',flags:{kaewSick:1}},['logBook'],['นั่งนิ่งจนเช้า']);
const kg=await p.evaluate(()=>!!__game.S.flags.kaewGone);console.log(kg?'ok   คืนวันที่ 6 ยายแก้วจากไป ธง kaewGone ติด':'FAIL ไม่มีธง kaewGone');if(!kg)bad++;
// หอที่ไม่มีใครเชื่อ: ความไว้ใจต่ำตอนครบวัน
await boot({day:2,slot:3,phase:'dusk',trust:4},[]);await p.locator('[data-a=dusk]').click();await p.evaluate(()=>__chat('ignore'));
for(let i=0;i<4&&await p.locator('[data-a=pick]:not([disabled])').count();i++)await p.locator('[data-a=pick]:not([disabled])').first().click();
await p.locator('[data-a=sleep]').click({timeout:1500}).catch(()=>{});await report('empty','หอที่ไม่มีใครเชื่อ');
const ENDS=await p.evaluate(()=>Object.values(CASES.s8.ENDS).map(e=>e[0]).filter(Boolean));const unseen=ENDS.filter(e=>![...seen].some(s=>e.includes(s)));
console.log('ตอนจบทั้งหมด',ENDS.length,'ที่ไม่ได้เปิด',unseen);if(unseen.length)bad++;
console.log('errors',errs,'fail',bad);await b.close();process.exit(bad||errs.length?1:0)})()
