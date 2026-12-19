// node tests/ends_s5.js  บังคับสถานะเพื่อเปิดตอนจบทุกแบบของตอนที่ 5 (รวมแพะทุกคน น้ำพาร่าง และเรือลำสุดท้าย) พิมพ์คำตัดสินของแต่ละแบบ
const {INPAGE,TRUE}=require('./lib');
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage();await p.addInitScript(INPAGE);
const errs=[];p.on('pageerror',e=>errs.push(e.message));let bad=0;const seen=new Set();
const URL='file://'+process.cwd()+'/index.html';
const boot=async(set,clues)=>{await p.goto(URL);await p.evaluate(()=>{localStorage.clear();localStorage.setItem('dormcase_cur','s5')});await p.reload();
  await p.click('[data-a=start]');
  await p.evaluate(([s,c])=>{const S=__game.S;const C=CASE.C;Object.assign(S,s);S.flags={body:'up',...(s.flags||{})};
    S.clues=Array.isArray(c)?c:c==='all'?Object.keys(C):c==='hand'?Object.keys(C).filter(k=>C[k].hand):[];
    localStorage.setItem(CASE.save,JSON.stringify(S))},[set,clues]);await p.reload()};
const title=async()=>p.locator('.endtitle').count().then(n=>n?p.locator('.endtitle').textContent().then(t=>t.trim()):'(no ending)');
const report=async(name,want)=>{const t=await title();const ok=t.includes(want);if(!ok)bad++;else seen.add(want);
  const v=await p.locator('.verdict').count()?(await p.locator('.verdict').innerText()).replace(/\s+/g,' ').trim().slice(0,240):'(no verdict)';
  console.log((ok?'ok  ':'FAIL')+' '+name.padEnd(14),'→',t,'\n      ',v)};
const clk=async(name,ts)=>{for(const t of ts){const l=p.locator('button:not([disabled])',{hasText:t}).first();if(!await l.count()){console.log(name,'MISSING',t);return}await l.click();await p.waitForTimeout(25)}};
const run=async(name,want,set,clues,form,clicks)=>{await boot({day:5,slot:2,phase:'accuse',tab:'file',...set},clues);await p.locator('[data-tab=file]').click({timeout:1500}).catch(()=>{});
  if(form){const miss=await p.evaluate(f=>__fill(f),form);if(miss.length)console.log(name,'MISSING slot',miss);if(!await p.evaluate(()=>__submit()))console.log(name,'submit disabled')}
  await clk(name,clicks);await report(name,want)};
const T=TRUE.s5,none=w=>({doer:w,boss:'none'}),ALL5=['jiw','orn','num','moo','monk'];
const BOSS=['lamList','vestLogo','amnatMsg','newsPhoto'],HAND=['tlDark','wallClock','breaker','watch'];
await run('best','ความจริงไม่ลด',{trust:70,chain:ALL5},'all',T,['จุดไฟฉาย']);
await run('bestAlly','ความจริงไม่ลด',{trust:61,ally:5,chain:ALL5},'all',T,['จุดไฟฉาย']);
await run('mobTrust','ห้องโถงลุกเป็นไฟ',{trust:55,chain:ALL5},'all',T,['จุดไฟฉาย']);
await run('mobChain','ห้องโถงลุกเป็นไฟ',{trust:90,chain:['jiw','num','moo']},'all',T,['จุดไฟฉาย']);
await run('reachDark','รู้ว่าใคร',{trust:90,chain:['jiw']},'all',T,['จุดไฟฉาย']);
await run('quiet','ใต้น้ำยังมีที่ว่าง',{trust:40,chain:['jiw','num','moo']},'all',T,['ปิดแฟ้มในความมืด']);
await run('quietNoHand','รู้ว่าใคร',{trust:40,chain:['jiw','num','moo']},BOSS,T,['ปิดแฟ้มในความมืด']);
await run('reach','รู้ว่าใคร',{},['amnatMsg','lamNight','tlDark'],T,[]);
await run('washed','น้ำพาไปหมด',{flags:{washed:1,body:'left'}},'all',T,[]);
await run('gone','เรือลำสุดท้าย',{flags:{lamGone:1}},'all',T,[]);
await run('accident','อุบัติเหตุ',{},'all',{doer:'moo',method:'accident',boss:'none'},[]);
await run('handonly','จับได้แค่มือ',{},'hand',none('moo'),['แจ้งตำรวจว่าน้าหมู']);
// ถามน้าหมูว่าใครบอก (ความไว้ใจถึง 50) ได้ชิ้นของคนจัดวาง แล้วกลับไปยื่นใหม่
await boot({day:5,slot:2,phase:'accuse',tab:'file',trust:60},'hand');await p.evaluate(f=>__fill(f),none('moo'));await p.evaluate(()=>__submit());await clk('mooAsk',['ถามน้าหมูว่าใครบอก']);
console.log('     mooAsk ได้ saveFuel:',await p.evaluate(()=>__game.S.clues.includes('saveFuel')),'phase',await p.evaluate(()=>__game.S.phase));
await p.locator('[data-tab=file]').click({timeout:1500}).catch(()=>{});await p.evaluate(f=>__fill(f),none('moo'));await p.evaluate(()=>__submit());await clk('mooAsk',['แจ้งตำรวจว่าน้าหมู']);await report('mooAsk','จับได้แค่มือ');
await run('mooWeak','แพะรับบาป',{},['tlDark'],none('moo'),[]);
await run('frame','กุญแจที่หล่น',{},['monkKey','beads'],none('luangta'),[]);
await run('goatMonkRe','แพะรับบาป',{re:['monkKey']},['monkKey','keyPlant'],none('luangta'),[]);
await run('scapeMonk','แพะที่มีความผิดจริง',{chain:['monk'],re:['monkKey']},['monkKey','keyPlant','tlMonk'],none('luangta'),[]);
for(const w of ['jiw','num','orn'])await run('scape '+w,'แพะที่มีความผิดจริง',{chain:[w]},'all',none(w),[]);
for(const w of ['jiw','num','orn','rider'])await run('goat '+w,'แพะรับบาป',{},['tlDark'],none(w),[]);
// ศูนย์ร้าง: ความไว้ใจต่ำตอนครบวัน
await boot({day:2,slot:0,phase:'dusk',trust:8},[]);await p.locator('[data-a=dusk]').click();await p.evaluate(()=>__chat('ignore'));
for(let i=0;i<3&&await p.locator('[data-a=pick]:not([disabled])').count();i++)await p.locator('[data-a=pick]:not([disabled])').first().click();
await p.locator('[data-a=sleep]').click({timeout:1500}).catch(()=>{});await report('empty','ศูนย์ร้าง');
const ENDS=await p.evaluate(()=>Object.values(CASES.s5.ENDS).map(e=>e[0]).filter(Boolean));const unseen=ENDS.filter(e=>![...seen].some(s=>e.includes(s)));
console.log('ตอนจบที่ไม่ได้เปิด',unseen);if(unseen.length)bad++;
console.log('errors',errs,'fail',bad);await b.close();process.exit(bad||errs.length?1:0)})()
