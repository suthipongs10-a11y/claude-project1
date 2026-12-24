// node tests/s22.js [โฟลเดอร์ภาพ]  กลไกของซีซั่น 4 ตอน 2: แผ่นสามเรื่อง (เปิดเมื่อไร ทาบถูก ทาบผิด คนตรงกลาง เซฟ อ่านอย่างเดียว) พยานปนเรื่องกัน เล่าใหม่คนเดียว
// น้ำป่าตัดทางขึ้นโรงเรียน ไฟหมด ขายแล้วซื้อคืน สายตามเวลา ความยุติธรรมของเงื่อน (ทุกหลักฐานหาได้ ไม่ใบ้เรื่องของตอนหลัง) และไม่ล้นจอ 320 360 420
const H=require('./h11'),{TRUE}=require('./lib'),fs=require('fs'),path=require('path'),SH=process.argv[2]||'';
(async()=>{const {b,p,boot,S,click,adv,errs}=await H('?nostat=1&norand=1&nomg=1',360,'s22');
let bad=0,n=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FAIL',m)}else console.log('ok  ',m)};
const TM={c_offer:5,c_roof:11,c_dark:22,c_rain:29,c_last:33},CALLS=Object.fromEntries(Object.entries(TM).map(([k,v])=>[k,{t:v}])),OK={st_klin:'ok',st_loet:'ok',st_wasan:'ok'};
const state=async(set={},clues=[])=>{await boot();await adv();await p.evaluate(([s,c,calls])=>{const S=__game.S;Object.assign(S,{phase:'play',node:null,tab:'dorm',calls:JSON.parse(JSON.stringify(calls))},s);S.day=Math.min(6,Math.floor(S.hr/6)+1);S.flags={...(s.flags||{})};S.clues=c==='all'?Object.keys(CASE.C):c.slice();
  if(!('tr' in s))delete S.tr;localStorage.setItem(CASE.save,JSON.stringify(S))},[set,clues,set.calls||CALLS]);await p.reload();await p.evaluate(()=>{window.__noTut=1})};
const txt=sel=>p.evaluate(sel=>(document.querySelector(sel)?.innerText||'').replace(/\s+/g,' '),sel),cnt=sel=>p.locator(sel).count();
const open=async()=>{await click('[data-tab=dorm]');await click('[data-a=sheet][data-s=trio]')},close=()=>p.evaluate(()=>document.querySelector('#sheet [data-a=close]')?.click());
const kx=async(k,v)=>click(`#sheet [data-a=kx][data-k=${k}]`+(v!=null?`[data-v="${v}"]`:''));
const PUT={up:['loet','hallLog'],wt:['klin','strapOld'],bg:['wasan','fourDents'],hm:['none','emptyLoop']},EVID=['hallLog','strapOld','fourDents','emptyLoop'],FULL={put:PUT,miss:0};
const lay=async(id,w,c)=>{await kx('row',id);await kx('w',w);await kx('c',c);await kx('put')};
let s;
// ---------- 1 แผ่นสามเรื่อง ----------
await state({hr:8},EVID);ok(!await cnt('[data-a=sheet][data-s=trio]'),'ยังไม่ได้ฟังใครเล่า ยังไม่มีแผ่น');
await state({hr:8,flags:{st_klin:'ok'}},EVID);await open();ok(await cnt('#sheet [data-k=row]')===4,'ฟังหนึ่งคน เห็นสี่แถว');await kx('row','wt');
ok(await p.evaluate(()=>['loet','wasan'].every(w=>document.querySelector(`#sheet [data-k=w][data-v=${w}]`).disabled)&&!document.querySelector('#sheet [data-k=w][data-v=klin]').disabled)&&/ยังไม่ได้ฟังเรื่องของคนนี้/.test(await txt('#sheet')),'เลือกได้เฉพาะคนที่ฟังแล้ว');
await kx('row','wt');await kx('row','hm');await kx('w','none');await kx('c','emptyLoop');ok(await p.evaluate(()=>document.querySelector('#sheet [data-k=put]').disabled)&&/ต้องฟังครบทั้งสามคนก่อน/.test(await txt('#sheet')),'แถวที่ไม่ตรงสักเรื่องต้องฟังครบสามคน');
await state({hr:8,flags:OK,cond:50},EVID);await open();await lay('wt','wasan','strapOld');s=await S();ok(s.hr===9&&s.tr.miss===1&&!Object.keys(s.tr.put).length&&s.cond===47&&/ไม่ตรง/.test(s.last.text),'ทาบผิดคน เสียยี่สิบนาที '+s.last.text.slice(0,60));
await state({hr:8,flags:OK,cond:50},EVID);await open();await lay('wt','klin','hallLog');s=await S();ok(s.hr===9&&s.tr.miss===1&&/ของชิ้นนี้ไม่ได้บอกข้อนั้น/.test(s.last.text),'คนถูกของผิด บอกว่าผิดที่ของ');
await state({hr:8,flags:OK,cond:50},[...EVID,'wasanSee']);await open();for(const [id,[w,c]] of Object.entries(PUT))await lay(id,w,c);s=await S();ok(s.hr===8&&Object.keys(s.tr.put).length===4&&s.cond===58&&!s.clues.includes('alone'),'ทาบครบสี่แถว ไม่เสียเวลา ยังไม่มีคำตอบ '+s.cond);ok(await cnt('#sheet [data-k=aw]')>=3&&/บอกเวลาได้เอง/.test(await txt('#sheet')),'ครบแล้วถามคนตรงกลาง');
await p.reload();await p.evaluate(()=>{window.__noTut=1});await open();s=await S();ok(Object.keys(s.tr.put).length===4,'โหลดหน้าใหม่ แผ่นยังอยู่');
const MID=['wasanSee','choeiLate','chalkIn','deskLoan','filmHall','filmDesk','loetBag'];
for(const [w,c,re] of [['wasan','wasanSee',/คำของเขาเอง/],['wasan','choeiLate',/ไม่ได้ดูนาฬิกา/],['wasan','chalkIn',/ไม่ได้บอกว่ากี่โมง/],['loet','loetBag',/เบาแล้ว/],['klin','deskLoan',/ครัว/]]){await state({hr:8,flags:OK,tr:FULL},[...EVID,...MID]);await open();await kx('aw',w);await kx('ac',c);await kx('ok');s=await S();ok(s.hr===9&&s.tr.miss===1&&!s.clues.includes('alone')&&re.test(s.last.text),`ตรงกลาง ${w}+${c} ผิด: ${s.last.text.slice(0,70)}`)}
for(const c of ['deskLoan','filmHall','filmDesk']){await state({hr:8,flags:OK,tr:FULL},[...EVID,c]);await open();await kx('aw','wasan');await kx('ac',c);await kx('ok');s=await S();ok(s.hr===8&&s.clues.includes('alone'),`ตรงกลางถูกด้วย ${c} ไม่เสียเวลา`)}
await close();ok(/ตอนที่มันยังหนัก/.test(await txt('#main')),'การ์ดบอกว่าเสร็จแล้ว');await open();ok(!await cnt('#sheet [data-k=ok]')&&!await cnt('#sheet [data-k=row]:not([disabled])'),'เสร็จแล้วอ่านอย่างเดียว');await close();
const opts=async cl=>{await state({hr:26},cl);return p.evaluate(()=>__opts('when'))};
ok(!(await opts(['bagFound','filmHall','deskLoan','ragSay','oldTag'])).includes('landing')&&(await opts(['alone'])).includes('landing'),'ช่อง "หยิบตอนไหน" ต้องมาจากแผ่นที่ทาบครบ');
// ---------- 2 พยานปนเรื่องกัน ----------
const M=await p.evaluate(()=>CASE.MIX);
const acts=()=>p.evaluate(()=>{document.querySelector('[data-tab=dorm]').click();return Object.fromEntries([...document.querySelectorAll('[data-a=act]')].map(b=>[b.dataset.id,b.disabled]))});
await state({hr:9},[]);let A=await acts();ok(A.ek===false&&A.el===true&&A.ew===true&&!('unsell' in A),'ยายกลิ่นเล่าได้เลย อีกสองคนต้องรู้ก่อนว่าจะถามอะไร '+JSON.stringify(A));
for(const [h,v] of [[M-1,'ok'],[M,'mix']]){await state({hr:9,heat:h},[]);await acts();await click('[data-a=act][data-id=ek]');s=await S();ok(s.phase==='node'&&s.node==='pk1','กดแล้วเข้าคืนนั้น '+s.node);await adv();s=await S();ok(s.flags.st_klin===v,`เล่าเหมือนกัน ${h} ได้เรื่องแบบ ${s.flags.st_klin}`)}
await state({hr:9,heat:M+5,flags:{st_klin:'mix'}},EVID);await open();await kx('row','wt');ok(await p.evaluate(()=>document.querySelector('#sheet [data-k=w][data-v=klin]').disabled)&&/ปนกันแล้ว/.test(await txt('#sheet')),'เรื่องที่ปนแล้วทาบไม่ได้');await close();A=await acts();ok(A.re_klin===true,'ยังนั่งรวมกัน ขอเล่าใหม่ไม่ได้');
await state({hr:9,heat:M-5,flags:{st_klin:'mix'}},EVID);A=await acts();await click('[data-a=act][data-id=re_klin]');s=await S();ok(!A.re_klin&&s.flags.st_klin==='ok','แยกแล้วเล่าใหม่ เรื่องกลับมาสะอาด');
// ---------- 3 น้ำป่า ไฟ และเวลา ----------
const ins=async(set,clues)=>{await state(set,clues);return p.evaluate(()=>{document.querySelector('[data-tab=dorm]').click();return Object.fromEntries([...document.querySelectorAll('[data-a=ins]')].map(b=>[b.dataset.id,[!b.disabled,b.innerText.replace(/\s+/g,' ')]]))})};
let I=await ins({hr:14},['wasanSee','bagList']);ok(I.school[0]&&/ตีหนึ่ง/.test(I.school[1])&&/2 ชั่วโมง 20 นาที/.test(I.school[1]),'ก่อนตีหนึ่งขึ้นโรงเรียนได้ ปุ่มบอกเวลาที่เหลือ '+I.school[1]);ok(/ลงจากเขา/.test(await txt('#main')),'มีการ์ดเตือนน้ำป่า');
I=await ins({hr:21},['wasanSee','bagList']);ok(!I.school[0]&&/น้ำป่า/.test(I.school[1])&&I.bag[0],'ตีหนึ่งแล้วขึ้นไม่ได้ ที่อื่นยังไปได้ '+I.school[1]);ok(/ถูกตัด/.test(await txt('#main')),'การ์ดบอกว่าทางขาดแล้ว');
I=await ins({hr:14},['receipt49','schPlate','bagList','wasanSee']);ok(!/ลงจากเขา/.test(await txt('#main')),'ได้ใบเสร็จแล้วการ์ดเตือนหายไป');
I=await ins({hr:14,cond:19},['wasanSee','bagList','emptyLoop','hallLog']);ok(!I.lost[0]&&!I.school[0],'ไฟเหลือต่ำกว่า 20 ที่มืดเข้าไม่ได้ '+I.lost[1]);
const roll=async set=>{await state({hr:5,trust:70,...set},['bagFound']);await click('[data-tab=people]');await click('[data-a=talk][data-w=klin]');await click('[data-a=ans][data-k=g]');await adv();return S()};
s=await roll({cond:70,heat:30});ok(s.day===2&&s.cond===55&&s.heat>30,'ครบสองชั่วโมง ไฟลด พยานเล่าเหมือนกันมากขึ้น '+s.cond+' '+s.heat);
s=await roll({cond:60,heat:Math.min(96,M+22),flags:OK});ok(['klin','loet','wasan'].filter(w=>s.flags['st_'+w]==='mix').length===1,'สูงมาก เรื่องที่แยกไว้กลับไปปนหนึ่งคน');s=await roll({cond:60,heat:Math.min(96,M+22),flags:OK,tr:{put:PUT,miss:0}});ok(['klin','loet','wasan'].every(w=>s.flags['st_'+w]==='ok'),'ทาบแล้วไม่ปนอีก');
s=await roll({cond:60,heat:99});ok(s.end&&s.end.id==='chorus','ครบร้อย คำให้การเหลือแผ่นเดียว');s=await roll({cond:10,heat:20});ok(s.end&&s.end.id==='dark','ไฟหมด จบ');
await state({hr:9,flags:{sold:1},money:500},[]);A=await acts();ok(A.unsell===true,'เงินไม่พอ ซื้อคืนไม่ได้');await state({hr:9,flags:{sold:1},money:1000},[]);await acts();await click('[data-a=act][data-id=unsell]');s=await S();ok(s.flags.unsell&&s.money===100,'ซื้อกระเป๋าคืน '+s.money);
await state({hr:0,calls:{}},[]);const seen=[];for(let i=0;i<70;i++){s=await S();if(s.phase==='accuse'||s.phase==='end')break;if(s.phase==='node'){if(/^c_/.test(s.node)&&!seen.some(x=>x[0]===s.node))seen.push([s.node,s.hr]);await p.evaluate(()=>{const x=[...document.querySelectorAll('[data-a=pick]:not([disabled])')],n=__game.S.node;(n==='c_offer'||n==='c_last'?x[1]:x[0]).click()});continue}
  if(s.phase!=='play'){await adv();continue}
  await p.evaluate(()=>{const S=__game.S;S.cond=70;S.heat=20;S.money=900;document.querySelector('[data-tab=dorm]').click();const a=[...document.querySelectorAll('[data-a=act]')].find(b=>!b.disabled)||[...document.querySelectorAll('[data-a=ins]')].find(b=>!b.disabled);if(a){a.click();return}document.querySelector('[data-tab=people]').click();[...document.querySelectorAll('[data-a=talk]')].find(b=>!b.disabled).click();document.querySelector('[data-a=ans][data-k=g]').click()})}
ok(seen.map(x=>x[0]).join()===Object.keys(TM).join()&&seen.every(([k,h])=>h>=TM[k]&&h<=TM[k]+2),'นัดห้าครั้งมาตามเวลา '+JSON.stringify(seen));ok((await S()).phase==='accuse','หมดเวลาแล้วให้ยื่น '+(await S()).phase);
// ---------- 4 ความยุติธรรม ----------
const F=await p.evaluate(()=>{const K=CASE,src={},add=(c,w)=>[].concat(c||[]).forEach(x=>(src[x]=src[x]||[]).push(w));
  for(const w in K.T)K.T[w].forEach(st=>{['g','p','m'].forEach(k=>st[k]&&add((st[k][2]||{}).clue,'talk'));if(st.lie)add((st.lie.ok[1]||{}).clue,'lie')});
  K.PLACES.forEach(pl=>pl.steps.forEach(st=>add((Array.isArray(st)?st:st.r)[0],'place')));add('alone','sheet');
  for(const k in K.N){const S={...__game.S,clues:Object.keys(K.C),flags:{},hr:12},nd=typeof K.N[k]==='function'?K.N[k](S):K.N[k];(nd.choices||[]).forEach(c=>{let r=c.r;if(typeof r==='function')r=r(S);add(((r||[])[1]||{}).clue,'node')})}
  return {none:Object.keys(K.C).filter(c=>!src[c]),lie:Object.keys(K.C).filter(c=>(src[c]||[]).length&&src[c].every(x=>x==='lie')),n:Object.keys(K.C).length,hand:Object.keys(K.C).filter(c=>K.C[c].hand).length,boss:Object.keys(K.C).filter(c=>K.C[c].boss).length,gap:Object.keys(K.C).filter(c=>K.C[c].boss||K.C[c].hand).filter(c=>!['boss','hand'].some(k=>K.gapHints[k].some(g=>g.c.includes(c))))}});
ok(F.n>=42&&!F.none.length,'หลักฐาน '+F.n+' ชิ้น ทุกชิ้นมีที่มา '+F.none);ok(!F.lie.length,'ไม่มีหลักฐานที่ได้จากการจับโกหกทางเดียว '+F.lie);ok(F.hand>=7&&F.boss>=8,'มัดคนซ่อน '+F.hand+' มัดคนหยิบ '+F.boss+' (เกณฑ์ห้ากับห้า)');ok(!F.gap.length,'หลักฐานที่นับทุกชิ้นมีคำใบ้ว่าขาดอะไร '+F.gap);
const SRC=['case22.js','life22.js'].map(f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8').replace(/\/\/.*$/gm,'')).join('\n');
ok((SRC.match(/กำไล/g)||[]).length<=1,'รอยกำไลมีที่เดียว บนใบเสร็จ ไม่มีใครชี้');
ok(!/[\u{1F300}-\u{1FAFF}\u2600-\u26FF\u2700-\u27BF]/u.test(SRC.replace(/✓/g,'')),'ไม่มีอีโมจิ');const BADW=/คนถือตะเกียง|ใครถือตะเกียง|ใครส่องไฟ|สหกรณ์|บุญเรือน|ห้องที่ถูกก่อปิด|ห้อง 12/;ok(!BADW.test(SRC),'ไม่ใบ้เรื่องของตอนหลัง '+(SRC.match(new RegExp('.{0,20}('+BADW.source+').{0,20}'))||[''])[0]);
// ---------- 5 ไม่ล้นจอ ----------
const over=()=>p.evaluate(()=>{const o=[];if(document.documentElement.scrollWidth>innerWidth+1)o.push('page '+document.documentElement.scrollWidth);const sh=document.querySelector('#sheet.on');if(sh)[...sh.querySelectorAll('*')].forEach(e=>{const r=e.getBoundingClientRect();if(r.width&&r.right>innerWidth+1)o.push(e.className+' '+Math.round(r.right))});return o});
for(const w of [320,360,420]){await p.setViewportSize({width:w,height:800});const res=[];const chk=async nm=>{const o=await over();if(o.length)res.push(nm+': '+o.slice(0,3).join(' | '));if(SH)await p.screenshot({path:`${SH}/s22_${nm}_${w}.png`})};
  await state({hr:14,heat:80,cond:20,flags:{...OK,sold:1}},'all');await p.evaluate(()=>{const S=__game.S;S.clues=S.clues.filter(c=>!['alone','receipt49'].includes(c));__game.render()});await chk('dorm');await open();await kx('row','wt');await chk('trio');const h=await p.evaluate(()=>Math.min(...[...document.querySelectorAll('#sheet [data-a=kx]')].map(b=>b.getBoundingClientRect().height)));await close();
  await state({hr:20,flags:OK,tr:FULL},[...EVID,...MID]);await open();await chk('mid');await close();
  await click('[data-tab=people]');await chk('people');await click('[data-tab=file]');await chk('file');await state({hr:26},'all');await p.evaluate(f=>__fill(f),TRUE.s22);await chk('concl');await click('[data-a=slot][data-k=when]');await chk('opt');await close();
  ok(!res.length&&h>=44,`กว้าง ${w}: ไม่ล้นจอ ปุ่มในแผ่นสูง ${Math.round(h)} ${res.join(' ; ')}`)}
console.log('ข้อ',n,'ไม่ผ่าน',bad,'errors:',errs.length?errs:'none');await b.close();process.exit(bad||errs.length?1:0)})();
