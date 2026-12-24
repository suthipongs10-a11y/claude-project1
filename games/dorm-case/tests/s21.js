// node tests/s21.js [โฟลเดอร์ภาพ]  กลไกของซีซั่น 4 ตอน 1: แผ่นสองยุค (เปิดเมื่อไร วางถูก วางผิด ช่องว่างหกชั่วโมง เซฟ อ่านอย่างเดียว) น้ำขึ้นลง สายตามเวลา
// ใบประเมิน โซ่ล่ามรถ ต้นชั่วโมง ความยุติธรรมของเงื่อน (ทุกหลักฐานหาได้ ไม่ใบ้คนถือไฟในคืนนั้น ไม่เดินเลยน้ำ) และไม่ล้นจอ 320 360 420
const H=require('./h11'),{TRUE}=require('./lib'),fs=require('fs'),path=require('path'),SH=process.argv[2]||'';
(async()=>{const {b,p,boot,S,click,adv,errs}=await H('?nostat=1&norand=1&nomg=1',360,'s21');
let bad=0,n=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FAIL',m)}else console.log('ok  ',m)};
const TM={c_form:5,c_tow:14,c_siren:22,c_rope:27,c_last:33},CALLS=Object.fromEntries(Object.entries(TM).map(([k,v])=>[k,{t:v}])),ERA={era_klin:1,era_wasan:1,era_choei:1};
const state=async(set={},clues=[])=>{await boot();await adv();await p.evaluate(([s,c,calls])=>{const S=__game.S;Object.assign(S,{phase:'play',node:null,tab:'dorm',calls:JSON.parse(JSON.stringify(calls))},s);S.day=Math.min(6,Math.floor(S.hr/6)+1);S.flags={...(s.flags||{})};S.clues=c==='all'?Object.keys(CASE.C):c.slice();
  if(!('er' in s))delete S.er;localStorage.setItem(CASE.save,JSON.stringify(S))},[set,clues,set.calls||CALLS]);await p.reload();await p.evaluate(()=>{window.__noTut=1})};
const txt=sel=>p.evaluate(sel=>(document.querySelector(sel)?.innerText||'').replace(/\s+/g,' '),sel),cnt=sel=>p.locator(sel).count();
const open=async()=>{await click('[data-tab=dorm]');await click('[data-a=sheet][data-s=eras]')},close=()=>p.evaluate(()=>document.querySelector('#sheet [data-a=close]')?.click());
const kx=async(k,v)=>click(`#sheet [data-a=kx][data-k=${k}]`+(v!=null?`[data-v="${v}"]`:''));
const FIX={k1:'noDrink',w1:'seatJam',c1:'beltPen',c2:'hook12'},FULL={put:FIX,sel:'',miss:0};
let s;
// ---------- 1 แผ่นสองยุค ----------
await state({hr:8},Object.values(FIX));ok(!await cnt('[data-a=sheet][data-s=eras]'),'ยังไม่ได้ฟังใครเล่า ยังไม่มีแผ่น');
await state({hr:8,flags:{era_klin:1}},['noDrink']);await open();ok(await cnt('#sheet [data-k=cell]')===2&&await p.evaluate(()=>[...document.querySelectorAll('#sheet [data-k=cell]')].every(b=>b.disabled))&&/อีก|2 คน/.test(await txt('#sheet')),'ฟังหนึ่งคน เห็นสองประโยค กดไม่ได้จนกว่าจะเลือกของ');
ok(await cnt('#sheet input[type=range]')===1&&await cnt('#sheet .era2 img')===2,'ภาพสองยุคซ้อนกันพร้อมแถบเลื่อน');
const c0=await p.evaluate(()=>document.querySelector('.er48').style.clipPath);await p.evaluate(()=>{const r=document.querySelector('#sheet input[type=range]');r.value=80;r.dispatchEvent(new Event('input',{bubbles:true}))});ok(await p.evaluate(()=>document.querySelector('.er48').style.clipPath)!==c0,'เลื่อนแล้วภาพเปลี่ยน');
await kx('pic',2);s=await S();ok(s.hr===8&&s.er.pic===2,'เปลี่ยนภาพไม่เสียเวลา');
await kx('c','noDrink');await kx('c','noDrink');await kx('c','noDrink');await kx('cell','k2');s=await S();ok(s.hr===9&&s.er.miss===1&&!Object.keys(s.er.put).length&&/ประโยคนี้จริง/.test(s.last.text),'ขีดประโยคที่จริง เสียครึ่งชั่วโมง '+s.last.text.slice(0,60));
await state({hr:8,flags:ERA,cond:50},Object.values(FIX));await open();ok(await cnt('#sheet [data-k=cell]')===7,'ฟังครบสามคน เจ็ดประโยค');for(const [id,c] of Object.entries(FIX)){await kx('c',c);await kx('cell',id)}
s=await S();ok(s.hr===8&&Object.keys(s.er.put).length===4&&s.cond===58&&!s.clues.includes('sixHours'),'ขีดครบสี่ประโยค ไม่เสียเวลา ยังไม่มีคำตอบ '+s.cond);ok(await cnt('#sheet [data-k=m]')===4&&/ต้องดูที่ข้อมือเขา/.test(await txt('#sheet')),'ครบแล้วถามช่องว่าง ยังไม่มีนาฬิกาก็บอกว่าต้องหาอะไร');
await p.reload();await p.evaluate(()=>{window.__noTut=1});await open();s=await S();ok(Object.keys(s.er.put).length===4,'โหลดหน้าใหม่ แผ่นยังอยู่');
for(const [m,d,re] of [['sleep','gateBook',/เมาหลับลึก/],['trap','gateBook',/กระจก/],['wait','waterMark',/ทนได้ไม่ถึงนาที/],['before','pierYear',/ไม่ได้บอกว่าคืนนั้น/]]){await state({hr:8,flags:ERA,er:FULL},[...Object.values(FIX),'watch612','gateBook','waterMark','pierYear']);await open();await kx('m',m);await kx('d',d);await kx('ok');s=await S();ok(s.hr===9&&s.er.miss===1&&!s.clues.includes('sixHours')&&re.test(s.last.text),`เติม ${m}+${d} ผิด: ${s.last.text.slice(0,60)}`)}
for(const d of ['gateBook','waterMark']){await state({hr:8,flags:ERA,er:FULL},[...Object.values(FIX),'watch612',d]);await open();await kx('m','before');await kx('d',d);await kx('ok');s=await S();ok(s.hr===8&&s.clues.includes('sixHours'),`เติมถูกด้วย ${d} ไม่เสียเวลา`)}
await close();ok(/เขาตายก่อนรถลงมา/.test(await txt('#main')),'การ์ดบอกว่าเสร็จแล้ว');await open();ok(!await cnt('#sheet [data-k=ok]')&&!await cnt('#sheet [data-k=cell]:not([disabled])'),'เสร็จแล้วอ่านอย่างเดียว');await close();
// ---------- 2 น้ำขึ้นลง ----------
const ins=async(hr,clues)=>{await state({hr},clues);return p.evaluate(()=>{document.querySelector('[data-tab=dorm]').click();return Object.fromEntries([...document.querySelectorAll('[data-a=ins]')].map(b=>[b.dataset.id,[!b.disabled,b.innerText.replace(/\s+/g,' ')]]))})};
let I=await ins(3,['carRoof','damNote']);ok(!I.car[0]&&!I.head[0]&&!I.school[0]&&I.lobby&&I.top[0],'ตีห้าครึ่ง รถ บ้านผู้ใหญ่ โรงเรียนยังจมน้ำ ที่บนบกไปได้ '+I.car[1].slice(0,80));
I=await ins(15,['carRoof','damNote','lockedCar']);ok(I.car[0]&&I.head[0]&&I.school[0],'เที่ยงครึ่ง ลงได้ทุกที่ '+JSON.stringify([I.car,I.head,I.school]));I=await ins(27,['carRoof','damNote','lockedCar']);ok(!I.car[0]&&/ท่วม|จม|น้ำ/.test(I.car[1]),'หกโมงครึ่ง รถจมกลับ ปุ่มบอกเหตุ '+I.car[1].slice(0,80));
const W=await p.evaluate(()=>Array.from({length:37},(_,h)=>CASE.WL(h)));ok(W.indexOf(Math.min(...W))>=18&&W.indexOf(Math.min(...W))<=21&&W[0]>2&&W[36]>2,'น้ำต่ำสุดช่วงบ่ายสาม');
await state({hr:20},[]);ok(/น้ำในอ่าง/.test(await txt('#wl21')),'มีการ์ดระดับน้ำ');
// ---------- 3 สายตามเวลาและเกณฑ์ยื่น ----------
await state({hr:0,calls:{}},[]);const seen=[];for(let i=0;i<60;i++){s=await S();if(s.phase==='accuse'||s.phase==='end')break;if(s.phase==='node'){if(/^c_/.test(s.node)&&!seen.some(x=>x[0]===s.node))seen.push([s.node,s.hr]);await p.evaluate(()=>{const x=[...document.querySelectorAll('[data-a=pick]:not([disabled])')];(__game.S.node==='c_last'?x[1]:x[0]).click()});continue}
  if(s.phase!=='play'){await adv();continue}
  await p.evaluate(()=>{const S=__game.S;S.cond=70;S.heat=20;S.money=900;document.querySelector('[data-tab=dorm]').click();const a=[...document.querySelectorAll('[data-a=act]')].find(b=>!b.disabled)||[...document.querySelectorAll('[data-a=ins]')].find(b=>!b.disabled);if(a){a.click();return}document.querySelector('[data-tab=people]').click();[...document.querySelectorAll('[data-a=talk]')].find(b=>!b.disabled).click();document.querySelector('[data-a=ans][data-k=g]').click()})}
ok(seen.map(x=>x[0]).join()===Object.keys(TM).join()&&seen.every(([k,h])=>h>=TM[k]&&h<=TM[k]+2),'นัดห้าครั้งมาตามเวลา '+JSON.stringify(seen));ok((await S()).phase==='accuse','หมดเวลาแล้วให้ยื่น '+(await S()).phase);
for(const [h,w] of [[23,true],[24,false]]){await state({hr:h},'all');await p.evaluate(f=>{__fill(f)},TRUE.s21);ok(await p.evaluate(()=>document.querySelector('[data-a=submit]').disabled)===w,(w?'ก่อนห้าโมงเย็นยื่นไม่ได้':'ห้าโมงเย็นยื่นได้'))}
// ---------- 4 ต้นชั่วโมง โซ่ ใบประเมิน ----------
const roll=async set=>{await state({hr:5,trust:70,...set},['carRoof']);await click('[data-tab=people]');await click('[data-a=talk][data-w=klin]');await click('[data-a=ans][data-k=g]');await adv();return S()};
s=await roll({cond:70,heat:30});ok(s.day===2&&s.cond<70&&s.heat>30,'ครบสามชั่วโมง โคลนแห้งลง คนอยากให้รถจมมากขึ้น '+s.cond+' '+s.heat);
s=await roll({cond:60,heat:99});ok(s.end&&s.end.id==='tow','ไม่มีโซ่ รถถูกลาก');s=await roll({cond:60,heat:99,flags:{chain:1}});ok(!s.end&&s.heat<100&&s.flags.chainUsed,'มีโซ่กันไว้หนึ่งครั้ง '+s.heat);s=await roll({cond:60,heat:99,flags:{chain:1,chainUsed:1}});ok(s.end&&s.end.id==='tow','โซ่กันได้ครั้งเดียว');s=await roll({cond:3,heat:20});ok(s.end&&s.end.id==='dry','โคลนแห้งหมด จบ');
const acts=()=>p.evaluate(()=>{document.querySelector('[data-tab=dorm]').click();return Object.fromEntries([...document.querySelectorAll('[data-a=act]')].map(b=>[b.dataset.id,b.disabled]))});
await state({hr:9},[]);let A=await acts();ok(A.ek===true&&A.ew===true&&A.ec===true&&!('unsign' in A),'ยังไม่คุยกับใคร ขอให้เล่าคืนนั้นไม่ได้ '+JSON.stringify(A));
await state({hr:9},['noDrink','wasanSay','choeiSay','loetSay']);A=await acts();ok(!A.ek&&!A.ew&&!A.ec,'ถามถึงที่แล้ว สามคนเล่าได้');await click('[data-a=act][data-id=ek]');s=await S();ok(s.phase==='node'&&s.node==='pk1','กดแล้วเข้าคืนนั้น '+s.node);await adv();s=await S();ok(s.flags.era_klin&&!s.flags.era_wasan,'ออกมาแล้วแผ่นมีประโยคของแก');
await state({hr:9,flags:{signed:1},money:500,heat:30},[]);A=await acts();ok(A.unsign===true,'เงินไม่พอ ขอคืนไม่ได้');await state({hr:9,flags:{signed:1},money:900,heat:30},[]);await acts();await click('[data-a=act][data-id=unsign]');s=await S();ok(s.flags.unsign&&s.money===300&&s.heat===35,'คืนเงินแล้วได้แผ่นคืน '+s.money+' '+s.heat);
// ---------- 5 ความยุติธรรม ----------
const F=await p.evaluate(()=>{const K=CASE,src={},add=(c,w)=>[].concat(c||[]).forEach(x=>(src[x]=src[x]||[]).push(w));
  for(const w in K.T)K.T[w].forEach(st=>{['g','p','m'].forEach(k=>st[k]&&add((st[k][2]||{}).clue,'talk'));if(st.lie)add((st.lie.ok[1]||{}).clue,'lie')});
  K.PLACES.forEach(pl=>pl.steps.forEach(st=>add((Array.isArray(st)?st:st.r)[0],'place')));add('sixHours','sheet');
  for(const k in K.N){const S={...__game.S,clues:Object.keys(K.C),flags:{},hr:12},nd=typeof K.N[k]==='function'?K.N[k](S):K.N[k];(nd.choices||[]).forEach(c=>{let r=c.r;if(typeof r==='function')r=r(S);add(((r||[])[1]||{}).clue,'node')})}
  return {none:Object.keys(K.C).filter(c=>!src[c]),lie:Object.keys(K.C).filter(c=>(src[c]||[]).length&&src[c].every(x=>x==='lie')),n:Object.keys(K.C).length}});
ok(F.n>=44&&!F.none.length,'หลักฐาน '+F.n+' ชิ้น ทุกชิ้นมีที่มา '+F.none);ok(!F.lie.length,'ไม่มีหลักฐานที่ได้จากการจับโกหกทางเดียว '+F.lie);
const SRC=['case21.js','life21.js'].map(f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8').replace(/\/\/.*$/gm,'')).join('\n');
ok(!/[\u{1F300}-\u{1FAFF}\u2600-\u26FF\u2700-\u27BF]/u.test(SRC.replace(/✓/g,'')),'ไม่มีอีโมจิ');ok(!/คนถือตะเกียง|ใครถือตะเกียง|ใครส่องไฟ|สหกรณ์|บุญเรือน|กำไล|ห้องที่ถูกก่อปิด/.test(SRC),'ไม่ใบ้เรื่องของตอนหลัง '+(SRC.match(/.{0,20}(คนถือตะเกียง|ใครถือตะเกียง|ใครส่องไฟ|สหกรณ์|บุญเรือน|กำไล|ห้องที่ถูกก่อปิด).{0,20}/)||[''])[0]);
// ---------- 6 ไม่ล้นจอ ----------
const over=()=>p.evaluate(()=>{const o=[];if(document.documentElement.scrollWidth>innerWidth+1)o.push('page '+document.documentElement.scrollWidth);const sh=document.querySelector('#sheet.on');if(sh)[...sh.querySelectorAll('*')].forEach(e=>{const r=e.getBoundingClientRect();if(r.width&&r.right>innerWidth+1)o.push(e.className+' '+Math.round(r.right))});return o});
for(const w of [320,360,420]){await p.setViewportSize({width:w,height:800});const res=[];const chk=async nm=>{const o=await over();if(o.length)res.push(nm+': '+o.slice(0,3).join(' | '));if(SH)await p.screenshot({path:`${SH}/s21_${nm}_${w}.png`})};
  await state({hr:20,heat:80,cond:20,flags:{...ERA,signed:1}},'all');await p.evaluate(()=>{const S=__game.S;S.clues=S.clues.filter(c=>c!=='sixHours')});await chk('dorm');await open();await chk('eras');const h=await p.evaluate(()=>Math.min(...[...document.querySelectorAll('#sheet [data-a=kx]')].map(b=>b.getBoundingClientRect().height)));await close();
  await state({hr:20,flags:ERA,er:FULL},[...Object.values(FIX),'watch612','gateBook','waterMark','pierYear','damNote','barrierKey']);await open();await chk('six');await close();
  await click('[data-tab=people]');await chk('people');await click('[data-tab=file]');await chk('file');await state({hr:26},'all');await p.evaluate(f=>__fill(f),TRUE.s21);await chk('concl');await click('[data-a=slot][data-k=dead]');await chk('opt');await close();
  ok(!res.length&&h>=44,`กว้าง ${w}: ไม่ล้นจอ ปุ่มในแผ่นสูง ${Math.round(h)} ${res.join(' ; ')}`)}
console.log('ข้อ',n,'ไม่ผ่าน',bad,'errors:',errs.length?errs:'none');await b.close();process.exit(bad||errs.length?1:0)})();
