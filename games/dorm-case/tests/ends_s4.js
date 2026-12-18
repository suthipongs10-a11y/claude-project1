// node tests/ends_s4.js  บังคับสถานะเพื่อเปิดตอนจบทุกแบบของตอนที่ 4 (รวมแพะทุกคนและตอนจบจากสาย เวลา และที่ซ่อน) พิมพ์ผลของแต่ละแบบ
const {INPAGE,TRUE}=require('./lib');
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage();await p.addInitScript(INPAGE);
const errs=[];p.on('pageerror',e=>errs.push(e.message));let bad=0;const seen=new Set();
const URL='file://'+process.cwd()+'/index.html';
const boot=async(set,clues)=>{await p.goto(URL);await p.evaluate(()=>{localStorage.clear();localStorage.setItem('dormcase_cur','s4')});await p.reload();
  await p.click('[data-a=start]');
  await p.evaluate(([s,c])=>{const S=__game.S;const C=CASE.C;Object.assign(S,s);S.flags={...(s.flags||{})};
    S.clues=Array.isArray(c)?c:c==='all'?Object.keys(C):c==='noproof'?Object.keys(C).filter(k=>!['modWira','joTalk','dropCam'].includes(k)):c==='hand'?Object.keys(C).filter(k=>C[k].hand):[];
    localStorage.setItem(CASE.save,JSON.stringify(S))},[set,clues]);await p.reload()};
const title=async()=>p.locator('.endtitle').count().then(n=>n?p.locator('.endtitle').textContent().then(t=>t.trim()):'(no ending)');
const report=async(name,want)=>{const t=await title();const ok=t.includes(want);if(!ok)bad++;else seen.add(want);
  const v=await p.locator('.verdict').count()?(await p.locator('.verdict').innerText()).replace(/\s+/g,' ').trim().slice(0,220):'(no verdict)';
  console.log((ok?'ok  ':'FAIL')+' '+name.padEnd(14),'→',t,'\n      ',v)};
const clk=async(name,ts)=>{for(const t of ts){const l=p.locator('button:not([disabled])',{hasText:t}).first();if(!await l.count()){console.log(name,'MISSING',t);return}await l.click();await p.waitForTimeout(25)}};
// ชี้ตัวผ่านแบบฟอร์มสรุปคดี
const run=async(name,want,set,clues,form,clicks,form2,clicks2)=>{await boot({hr:72,day:6,slot:2,phase:'accuse',tab:'file',...set},clues);await p.locator('[data-tab=file]').click({timeout:1500}).catch(()=>{});
  if(form){const miss=await p.evaluate(f=>__fill(f),form);if(miss.length)console.log(name,'MISSING slot',miss);if(!await p.evaluate(()=>__submit()))console.log(name,'submit disabled')}
  await clk(name,clicks);if(form2){await p.evaluate(f=>__fill(f),form2);await p.evaluate(()=>__submit())}await clk(name,clicks2||[]);await report(name,want)};
// ฉากที่บังคับเปิด แล้วกดทางเลือก
const node=async(name,want,set,clues,picks)=>{await boot({phase:'node',after:'flow',...set},clues);await clk(name,picks);await report(name,want)};
const T=TRUE.s4,none=w=>({doer:w,boss:'none'}),R={rescued:'mod'};
const BOSS4=['visitorBook','debtLetter','wiraAsks','callBoss','wiraCaution'];
await run('best','กลับบ้านก่อนเส้นตาย',{trust:60,flags:{...R,mod:1}},'all',T,['เปิดแฟ้มต่อหน้าเสี่ยกิม']);
await run('bestFolder','กลับบ้านก่อนเส้นตาย',{trust:60,flags:{...R,mod:1,folder:'you'}},'all',T,['เปิดแฟ้มต่อหน้าเสี่ยกิม']);
await run('quietSelf','ปิดแฟ้มเงียบๆ',{trust:60,flags:{rescued:'self',mod:1}},'all',T,['เปิดแฟ้มต่อหน้าเสี่ยกิม']);
await run('quietGone','ปิดแฟ้มเงียบๆ',{trust:60,flags:{...R,mod:1,folder:'gone'}},'all',T,['เปิดแฟ้มต่อหน้าเสี่ยกิม']);
await run('quietSend','ปิดแฟ้มเงียบๆ',{trust:60,flags:{...R,mod:1}},'all',T,['ส่งแฟ้มทั้งหมดให้ผู้กองมด']);
await run('filed','อัยการคืนสำนวน',{trust:80,flags:{...R,mod:1}},'noproof',T,['ส่งแฟ้มทั้งหมดให้ผู้กองมด']);
await run('noProof','ทนายพูดเก่งกว่า',{trust:80,flags:{...R,mod:1}},'noproof',T,['เปิดแฟ้มต่อหน้าเสี่ยกิม']);
await run('smooth','ทนายพูดเก่งกว่า',{trust:40,flags:{...R,mod:1}},'all',T,['เปิดแฟ้มต่อหน้าเสี่ยกิม']);
await run('reach','เอื้อมไม่ถึง',{flags:R},['wiraAsks','callBoss','joName'],{doer:'jo',boss:'wira'},[]);
await run('handonly','จับได้แค่คนขับรถ',{flags:R},'hand',none('jo'),['ให้ผู้กองมดออกหมายจับโจ้']);
await run('handAsk','จับได้แค่คนขับรถ',{trust:40,flags:R},'hand',none('jo'),['ขอให้โจ้บอกว่าใครจ้าง']);
// ขอให้โจ้บอกชื่อคนจ้าง (ความไว้ใจสูงและจับตัวได้) แล้วกลับไปแก้สรุปเป็นทนายวีระ
await run('joTalks','กลับบ้านก่อนเส้นตาย',{trust:62,flags:{...R,mod:1}},[...(await (async()=>{await p.goto(URL);return p.evaluate(()=>Object.keys(CASES.s4.C).filter(k=>CASES.s4.C[k].hand))})()),'visitorBook','debtLetter','wiraAsks'],none('jo'),['ขอให้โจ้บอกว่าใครจ้าง'],T,['เปิดแฟ้มต่อหน้าเสี่ยกิม']);
await run('frame','ปิ๊กที่ถูกวางไว้',{flags:R},['pick','nonDebt'],{doer:'non',motive:'debt',boss:'none'},[]);
await run('goatNonRe','แพะรับบาป',{flags:R,re:['pick']},['pick','nonDebt','pickPlant'],none('non'),[]);
for(const w of ['non','kim','nuan','mod','jo','wira'])await run('goat '+w,w==='wira'?'เอื้อมไม่ถึง':'แพะรับบาป',{flags:{...R,mod:1}},['kimText','joName'],none(w),[]);
// ตอนจบจากสายและฉาก
await node('paid','จ่ายครบทุกอย่าง',{hr:60,day:6,node:'c4'},[],['ส่งเรื่องให้ทนายวีระ']);
await node('traded','แลกแฟ้มกับคน',{hr:69,day:6,node:'c5',flags:{folder:'you'}},['folder'],['เอาแฟ้มตัวจริงไปแลก']);
await node('spookCall','คนร้ายรู้ตัว',{hr:24,day:3,node:'c2',flags:{spooked:1,mod:1}},[],['ขอร้องให้เขาฟังก่อน']);
await node('spookMap','คนร้ายรู้ตัว',{hr:50,day:5,node:'x_moved',flags:{spooked:1,mod:1}},[],['โทรหาเบอร์ของใบข้าว']);
// แจ้งผู้กองมดตอนชั่วโมงแรกๆ แล้วสายถัดไปเงียบ
await boot({hr:3,day:1,slot:2,phase:'play',tab:'dorm'},[]);await p.locator('[data-tab=dorm]').click().catch(()=>{});await clk('spookMod',['โทรหาผู้กองมด']);
for(let i=0;i<4&&await p.locator('[data-a=rest][data-k=nap]:not([disabled])').count();i++)await p.locator('[data-a=rest][data-k=nap]').click();
await clk('spookMod',['ขอร้องให้เขาฟังก่อน']);await report('spookMod','คนร้ายรู้ตัว');
// เวลาหมดโดยยังไม่พบเธอ
await boot({hr:70,day:6,slot:2,phase:'play',tab:'dorm',calls:{c1:{t:6},c2:{t:24},c3:{t:42},drop:{t:46},c4:{t:60},c5:{t:69}}},[]);await p.locator('[data-tab=dorm]').click().catch(()=>{});
await p.locator('[data-a=rest][data-k=full]').click();await report('late','เจ็ดสิบสองชั่วโมง');
// หอร้าง: ความไว้ใจต่ำตอนครบช่วง
await boot({hr:12,day:1,slot:0,phase:'dusk',trust:8},[]);await p.locator('[data-a=dusk]').click();await p.evaluate(()=>__chat('ignore'));await report('empty','หอร้าง');
const ENDS=await p.evaluate(()=>Object.values(CASES.s4.ENDS).map(e=>e[0]).filter(Boolean));const unseen=ENDS.filter(e=>![...seen].some(s=>e.includes(s)));
console.log('ตอนจบที่ไม่ได้เปิด',unseen);if(unseen.length)bad++;
console.log('errors',errs,'fail',bad);await b.close();process.exit(bad||errs.length?1:0)})()
