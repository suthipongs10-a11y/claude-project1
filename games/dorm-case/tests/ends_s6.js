// node tests/ends_s6.js  บังคับสถานะเพื่อเปิดตอนจบทุกแบบของตอนที่ 6 (รวมแพะทุกคน มื้อเย็น ซองเงิน และการหันตึก) พิมพ์คำตัดสินของแต่ละแบบ
const {INPAGE,TRUE}=require('./lib');
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage();await p.addInitScript(INPAGE);
const errs=[];p.on('pageerror',e=>errs.push(e.message));let bad=0;const seen=new Set();
const URL='file://'+process.cwd()+'/index.html';
const boot=async(set,clues)=>{await p.goto(URL);await p.evaluate(()=>{localStorage.clear();localStorage.setItem('dormcase_cur','s6')});await p.reload();
  await p.click('[data-a=start]');
  await p.evaluate(([s,c])=>{const S=__game.S;const C=CASE.C;Object.assign(S,s);S.flags={...(s.flags||{})};
    S.clues=Array.isArray(c)?c:c==='all'?Object.keys(C):c==='hand'?Object.keys(C).filter(k=>C[k].hand):c==='boss'?Object.keys(C).filter(k=>C[k].boss):[];
    if(s.noClue)S.clues=S.clues.filter(k=>!s.noClue.includes(k));delete S.noClue;
    localStorage.setItem(CASE.save,JSON.stringify(S))},[set,clues]);await p.reload()};
const title=async()=>p.locator('.endtitle').count().then(n=>n?p.locator('.endtitle').textContent().then(t=>t.trim()):'(no ending)');
const report=async(name,want)=>{const t=await title();const ok=t.includes(want);if(!ok)bad++;else seen.add(want);
  const v=await p.locator('.verdict').count()?(await p.locator('.verdict').innerText()).replace(/\s+/g,' ').trim().slice(0,240):'(no verdict)';
  console.log((ok?'ok  ':'FAIL')+' '+name.padEnd(14),'→',t,'\n      ',v)};
const clk=async(name,ts)=>{for(const t of ts){const l=p.locator('button:not([disabled])',{hasText:t}).first();if(!await l.count()){console.log(name,'MISSING',t);return}await l.click();await p.waitForTimeout(25)}};
const run=async(name,want,set,clues,form,clicks)=>{await boot({day:6,slot:1,phase:'accuse',tab:'file',...set},clues);await p.locator('[data-tab=file]').click({timeout:1500}).catch(()=>{});
  if(form){const miss=await p.evaluate(f=>__fill(f),form);if(miss.length)console.log(name,'MISSING slot',miss);if(!await p.evaluate(()=>__submit()))console.log(name,'submit disabled')}
  await clk(name,clicks);await report(name,want)};
const node=async(name,want,set,clues,clicks)=>{await boot({day:4,slot:3,phase:'node',after:'sleep',...set},clues);await clk(name,clicks);
  // ฉากกลางคืนที่จบลงเฉยๆ ต้องไปต่อถึงเช้า ไม่ใช่ตอนจบ
  await report(name,want)};
const T=TRUE.s6,F=o=>({...T,...o}),LO='เดินลงไปกลางห้องบรรยาย',QU='ไม่เผชิญหน้า';
await run('best','ห้องบรรยายที่เงียบที่สุด',{trust:70,flags:{mukTurn:1}},'all',T,[LO]);
await run('bestAlly','ห้องบรรยายที่เงียบที่สุด',{trust:50,ally:5,flags:{mukTurn:1}},'all',T,[LO]);
await run('reachTrust','รู้ว่าใคร',{trust:45,flags:{mukTurn:1}},'all',T,[LO]);
await run('reachBrk','รู้ว่าใคร',{trust:80,flags:{mukTurn:1}},'all',F({brk:'shoe'}),[LO]);
await run('reachNoMuk','รู้ว่าใคร',{trust:80},'all',T,[LO]);
await run('reachNoData','รู้ว่าใคร',{trust:80,flags:{mukTurn:1},noClue:['rawData']},'all',T,[LO]);
await run('cleaned','ของที่ถูกเผาก่อน',{trust:80,flags:{mukTurn:1,dataGone:1},noClue:['rawData']},'all',T,[LO]);
await run('cleanedQ','ของที่ถูกเผาก่อน',{trust:80,flags:{dataGone:1},noClue:['rawData']},'all',T,[QU]);
await run('quiet','แฟ้มที่ส่งก่อนเที่ยง',{trust:40},'all',T,[QU]);
await run('wordQuiet','คำของคนหลังแท็งก์',{trust:40},'boss',T,[QU]);
await run('ledge','ห้านาทีบนดาดฟ้า',{trust:80},'all',T,['ส่งข้อความนัดเขาขึ้นดาดฟ้า']);
await run('wordWeak','คำของคนหลังแท็งก์',{},['blurPhoto','shoeLeft','footprints'],T,[]);
await run('closed','เธอตกลงไปเอง',{},['shoeLeft'],F({boss:'none'}),[]);
await run('tlealone','นิ้วที่พิมพ์',{},'hand',F({boss:'tle'}),[]);
await run('goat tle','แพะรับบาป',{},['tleStory'],F({boss:'tle'}),[]);
await run('mukshield','ภรรยาที่รับแทน',{},'all',F({boss:'muk'}),[]);
for(const w of ['wira','jam','sri','ton','rider'])await run('goat '+w,'แพะรับบาป',{},['shoeLeft'],F({boss:w}),[]);
// ฉากกลางคืน
await node('confess','ปลากะพงที่ไม่มีใครแตะ',{node:'dn4'},'hand',['เล่าลำดับคืนนั้น']);
await node('bought','ค่าซ่อมปั๊มน้ำ',{node:'bribe1'},[],['รับซองไว้']);
// ทั้งตึกหันหลัง: คืนนี้เขาจะหันตึก ความไว้ใจต่ำกว่า 40 และไม่ได้โพสต์ก่อน
await boot({day:4,slot:3,phase:'dusk',trust:30,stk:{pk:80},foe:{next:'turn',log:[],pre:[],used:[],shot:[],inv:null}},[]);
await p.locator('[data-a=dusk]').click();await p.evaluate(()=>__chat('ignore'));
for(let i=0;i<4&&await p.locator('[data-a=pick]:not([disabled])').count();i++)await p.locator('[data-a=pick]:not([disabled])').first().click();
await p.locator('[data-a=sleep]').click({timeout:1500}).catch(()=>{});await report('discredited','ผู้ดูแลหอที่ทั้งตึกไม่ไว้ใจ');
// หอที่ไม่มีใครเชื่อ: ความไว้ใจต่ำตอนครบวัน
await boot({day:2,slot:3,phase:'dusk',trust:8},[]);await p.locator('[data-a=dusk]').click();await p.evaluate(()=>__chat('ignore'));
for(let i=0;i<4&&await p.locator('[data-a=pick]:not([disabled])').count();i++)await p.locator('[data-a=pick]:not([disabled])').first().click();
await p.locator('[data-a=sleep]').click({timeout:1500}).catch(()=>{});await report('empty','หอที่ไม่มีใครเชื่อ');
const ENDS=await p.evaluate(()=>Object.values(CASES.s6.ENDS).map(e=>e[0]).filter(Boolean));const unseen=ENDS.filter(e=>![...seen].some(s=>e.includes(s)));
console.log('ตอนจบที่ไม่ได้เปิด',unseen);if(unseen.length)bad++;
console.log('errors',errs,'fail',bad);await b.close();process.exit(bad||errs.length?1:0)})()
