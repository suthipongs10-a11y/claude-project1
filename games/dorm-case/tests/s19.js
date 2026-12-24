// node tests/s19.js [โฟลเดอร์ภาพ]  กลไกของซีซั่น 3 ตอน 3: ตารางของจ่าแทน (เปิดเมื่อไร วางถูก วางผิด ชื่อที่ไม่อยู่ในตาราง เซฟ อ่านอย่างเดียว) สายตามเวลา เกณฑ์ยื่น ต้นชั่วโมง
// คนที่ยังไม่รู้จัก การกระทำในคืน ความยุติธรรมของเงื่อน (ทุกหลักฐานหาได้ ไม่ใบ้ความลับของซีซั่น) และไม่ล้นจอ 320 360 420
const H=require('./h11'),{TRUE}=require('./lib'),fs=require('fs'),path=require('path'),SH=process.argv[2]||'';
(async()=>{const {b,p,boot,S,click,adv,errs}=await H('?nostat=1&norand=1&nomg=1',360,'s19');
let bad=0,n=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FAIL',m)}else console.log('ok  ',m)};
const TM={c_koi:8,c_mom:14,c_sign:20,c_nik:25,c_voice:32,c_go:34},CALLS=Object.fromEntries(Object.entries(TM).map(([k,v])=>[k,{t:v}]));
const state=async(set={},clues=[])=>{await boot();await adv();await p.evaluate(([s,c,calls])=>{const S=__game.S;Object.assign(S,{phase:'play',node:null,tab:'dorm',calls:JSON.parse(JSON.stringify(calls))},s);S.day=Math.min(6,Math.floor(S.hr/6)+1);S.flags={...(s.flags||{})};S.clues=c==='all'?Object.keys(CASE.C):c.slice();
  if(!('gr' in s))delete S.gr;localStorage.setItem(CASE.save,JSON.stringify(S))},[set,clues,set.calls||CALLS]);await p.reload();await p.evaluate(()=>{window.__noTut=1})};
const txt=sel=>p.evaluate(sel=>(document.querySelector(sel)?.innerText||'').replace(/\s+/g,' '),sel),cnt=sel=>p.locator(sel).count();
const open=async()=>{await click('[data-tab=dorm]');await click('[data-a=sheet][data-s=grid]')},close=()=>p.evaluate(()=>document.querySelector('#sheet [data-a=close]')?.click());
const kx=async(k,v)=>click(`#sheet [data-a=kx][data-k=${k}]`+(v!=null?`[data-v="${v}"]`:''));await boot();const ALI=await p.evaluate(()=>CASE.ALI);
const AL=Object.keys(ALI),G=['gridThaen',...AL];
// ---------- 1 ตารางของจ่าแทน ----------
await state({hr:14},AL);ok(!await cnt('[data-a=sheet][data-s=grid]'),'ยังไม่ได้ตาราง ยังไม่มีแผ่น');
await state({hr:14},['gridThaen','myLog']);await open();ok(await cnt('#sheet [data-k=c]')===1&&await cnt('#sheet [data-k=cell]')===15&&await p.evaluate(()=>[...document.querySelectorAll('#sheet [data-k=cell]')].every(b=>b.disabled)),'หนึ่งชิ้น สิบห้าช่อง ช่องปิดจนกว่าจะเลือกของ');
let s;await kx('c','myLog');await kx('c','myLog');await kx('c','myLog');s=await S();ok(s.hr===14&&s.gr.sel.c==='myLog','แตะแล้วแตะคืนไม่เสียเวลา');
await kx('cell','jiab.0');s=await S();ok(s.hr===15&&s.gr.miss===1&&!Object.keys(s.gr.out).length&&/ไม่ใช่ของชื่อนี้/.test(s.last.text),'วางผิดคน เสียสิบนาที บอกว่าผิดคน '+s.last.text);
await state({hr:14},['gridThaen','myLog']);await open();await kx('c','myLog');await kx('cell','you.2');s=await S();ok(s.hr===15&&/คนละคืน/.test(s.last.text),'วางผิดคืน บอกว่าคนละคืน '+s.last.text);
await state({hr:14,heat:50},G);await open();for(const c of AL){await kx('c',c);await kx('cell',ALI[c].join('.'));if(c==='myLog'){s=await S();ok(s.heat===40,'ขีดชื่อตัวเอง ถูกสงสัย −10 '+s.heat)}}
s=await S();ok(s.hr===14&&Object.keys(s.gr.out).length===5&&!s.gr.miss&&!s.clues.includes('onlyOne'),'ขีดครบห้าชื่อไม่เสียเวลา ยังไม่มีคำตอบ');ok(await cnt('#sheet [data-k=w]')===4&&/ไม่เหลือใคร/.test(await txt('#sheet')),'ขีดครบแล้วถามว่าใครไม่อยู่ในตาราง');
await p.reload();await p.evaluate(()=>{window.__noTut=1});await open();s=await S();ok(Object.keys(s.gr.out).length===5,'โหลดหน้าใหม่ ตารางยังอยู่');
const FULL={out:Object.fromEntries(AL.map(c=>[ALI[c][0],c])),sel:{},miss:0,done:0};
for(const [w,pu,cl,re] of [['sajee','dutySign',['dutySign'],/./],['thaen','shoeTom',['shoeTom'],/ยังไม่เคยเห็นคู่/],['thaen','dutySign',['dutySign','shoeHere'],/ยังไม่ได้วางเขา/]]){await state({hr:14,gr:FULL},[...G,...cl]);await open();await kx('w',w);await kx('p',pu);await kx('ok');s=await S();ok(s.hr===15&&s.gr.miss===1&&!s.clues.includes('onlyOne')&&re.test(s.last.text),`เขียน ${w} กับ ${pu} ผิด: ${s.last.text}`)}
for(const [pu,cl] of [['shoeKham',['shoeKham','shoeHere']],['plateB',['plateB']],['wakeEarly',['wakeEarly']]]){await state({hr:14,gr:FULL},[...G,...cl]);await open();await kx('w','thaen');await kx('p',pu);await kx('ok');s=await S();ok(s.hr===14&&s.clues.includes('onlyOne'),`เขียนชื่อที่หกด้วย ${pu} ถูก ไม่เสียเวลา`)}
await close();ok(/บรรทัดที่หก/.test(await txt('#main')),'การ์ดบอกว่ามีบรรทัดที่หก');await open();ok(!await cnt('#sheet [data-k=ok]')&&await p.evaluate(()=>[...document.querySelectorAll('#sheet [data-a=kx]')].every(b=>b.disabled)),'เสร็จแล้วอ่านอย่างเดียว');await close();
// ---------- 2 สายตามเวลาและเกณฑ์ยื่น ----------
await state({hr:0,calls:{}},[]);const seen=[];for(let i=0;i<60;i++){s=await S();if(s.phase==='accuse'||s.phase==='end')break;if(s.phase==='node'){if(/^c_/.test(s.node)&&!seen.some(x=>x[0]===s.node))seen.push([s.node,s.hr]);
    const lbl=await p.evaluate(()=>{const x=[...document.querySelectorAll('[data-a=pick]:not([disabled])')];const nd=__game.S.node,b=nd==='c_go'||nd==='c_sign'?x[1]:x[0];b.click()});continue}
  if(s.phase!=='play'){await adv();continue}
  await p.evaluate(()=>{const S=__game.S;S.cond=70;S.heat=20;S.money=900;document.querySelector('[data-tab=dorm]').click();const a=[...document.querySelectorAll('[data-a=act]')].find(b=>!b.disabled)||[...document.querySelectorAll('[data-a=ins]')].find(b=>!b.disabled);if(a){a.click();return}document.querySelector('[data-tab=people]').click();[...document.querySelectorAll('[data-a=talk]')].find(b=>!b.disabled).click();document.querySelector('[data-a=ans][data-k=g]').click()})}
ok(seen.map(x=>x[0]).join()===Object.keys(TM).join(),'สายตามเวลามาครบหกครั้งตามลำดับ '+JSON.stringify(seen));
ok(seen.every(([k,h])=>h>=TM[k]&&h<=TM[k]+2),'สายมาตามเวลา');ok((await S()).phase==='accuse','ตีห้าให้ยื่น');
for(const [h,w] of [[23,true],[24,false]]){await state({hr:h},'all');await p.evaluate(f=>{__fill(f)},TRUE.s19);ok(await p.evaluate(()=>document.querySelector('[data-a=submit]').disabled)===w,(w?'ก่อนตีสามยื่นไม่ได้':'ตีสามยื่นได้'))}
// ชื่อของคนที่ไปหาขึ้นในช่องสรุปเมื่อมีหลักฐานเท่านั้น แต่คุยได้ตั้งแต่ต้น
const bossOpts=async cl=>{await state({hr:26},cl);await click('[data-tab=file]');await click('[data-a=slot][data-k=boss]');const t=await txt('#sheet');await close();return t};
ok(!(await bossOpts(['photoThree','koiMail'])).includes('จ่าแทน'),'ยังไม่มีหลักฐาน ชื่อจ่าแทนยังไม่อยู่ในช่องสรุป');ok((await bossOpts(['photoThree','shoeTom'])).includes('จ่าแทน'),'มีหลักฐานหนึ่งชิ้น ชื่อจ่าแทนขึ้น');
await state({hr:5},['gridThaen']);await click('[data-tab=people]');ok(await cnt('[data-a=talk][data-w=thaen]')===1,'คุยกับจ่าแทนได้ตั้งแต่ต้น');
// ---------- 3 ต้นชั่วโมง ----------
const roll=async set=>{await state({hr:5,trust:70,...set},['callKham']);await click('[data-tab=people]');await click('[data-a=talk][data-w=wa]');await click('[data-a=ans][data-k=g]');await adv();return S()};
{const u=await p.evaluate(()=>{const f=x=>{const S={day:3,trust:60,heat:30,cond:50,money:900,flags:{},arcR:{},clues:[],...x};CASE.upkeep(S,{note(){},bail:()=>0,nm:x=>x});return [S.cond,S.heat,S.trust]};return [f({}),f({flags:{queue:3},arcR:{calm:1}})]});ok(u[0][0]===36&&u[0][1]===37&&u[0][2]===56&&u[1][1]===35&&u[1][2]===60,'ค่าต้นชั่วโมง '+JSON.stringify(u))}
s=await roll({cond:60,heat:30});ok(s.cond<=48&&s.cond>=36&&s.heat>=28&&s.heat<=46&&s.day===2,'ครบชั่วโมง คนที่สี่ปลอดภัยน้อยลง คุณถูกสงสัยเพิ่ม '+s.cond+' '+s.heat);
s=await roll({cond:60,heat:99,flags:{cop:1}});ok(!s.end&&s.heat<100,'ถูกสงสัยเต็มแต่ผู้กองรู้แล้ว เกมไม่จบ '+s.heat);
s=await roll({cond:60,heat:99});ok(s.end&&s.end.id==='cuffs','ผู้กองยังไม่รู้ ถูกพาออกจากตึก');s=await roll({cond:4,heat:20});ok(s.end&&s.end.id==='gone','คนที่สี่ไม่ปลอดภัยแล้ว จบ');
// ---------- 4 การกระทำ สายตีสี่ยี่สิบ และใบที่เซ็น ----------
const acts=()=>p.evaluate(()=>{document.querySelector('[data-tab=dorm]').click();return Object.fromEntries([...document.querySelectorAll('[data-a=act]')].map(b=>[b.dataset.id,b.disabled]))});
await state({hr:15,money:40},['tagNight','fourName']);let A=await acts();ok(A.watch===true&&A.coffee===true&&A.blue===false&&A.queue===false&&!('cop' in A)&&!('tap' in A)&&!('unsign' in A),'เงินไม่พอปุ่มปิด ปุ่มที่ยังไม่รู้เรื่องไม่ขึ้น '+JSON.stringify(A));
await state({hr:15},['shoeKham','lobBook']);ok(!('cop' in await acts()),'สองชิ้นยังไม่พอจะโทรหาผู้กอง');await state({hr:15},['shoeKham','lobBook','pullSlip']);ok((await acts()).cop===false,'สามชิ้นโทรได้');await click('[data-a=act][data-id=cop]');s=await S();ok(s.flags.cop&&s.hr===16&&!('cop' in await acts()),'บอกแล้วใช้สิบนาที ปุ่มหาย');
await state({hr:15},['fourName','secondNum']);await acts();await click('[data-a=act][data-id=tap]');ok((await S()).flags.tap,'ต่อสายเบอร์นิกได้เมื่อรู้ชื่อกับรู้ว่ามีอีกเส้น');
await state({hr:22,flags:{signed:1},heat:30},['pinkWhy']);ok(/ใบที่คุณเซ็นไว้/.test(await txt('#main')),'เซ็นแล้วมีการ์ดเตือน');await acts();await click('[data-a=act][data-id=unsign]');s=await S();ok(s.flags.unsign&&s.heat===42&&!/ใบที่คุณเซ็นไว้/.test(await txt('#main')),'ขอใบคืน การ์ดหาย '+s.heat);
const vc=async(flags,clues)=>{await state({hr:32,flags},clues||['nikPink']);await p.evaluate(()=>{const S=__game.S;S.node='c_voice';S.phase='node';S.after='play';document.querySelector('[data-tab=dorm]').click()});return p.evaluate(()=>[...document.querySelectorAll('[data-a=pick]')].map(b=>!b.disabled))};
let V=await vc({});ok(!V[0]&&!V[1]&&V[2]&&!V[3]&&V[4],'ไม่ได้เตรียมอะไร เหลือแค่วิ่งหรือฟัง '+V);V=await vc({pass:'line',tap:1,cop:1});ok(!V[0]&&V[1]&&V[3],'คำลับที่พูดออกเสียงถูกขโมยไปแล้ว '+V);ok(/โกโก้แก้วบิ่น/.test(await txt('#main')),'เสียงนั้นพูดคำลับได้');V=await vc({pass:'ask'});ok(V[0],'คำถามที่มีแค่สองคนรู้ใช้ได้');
for(const say of ['slow','here','breath']){await vc({say,pass:'ask'});const t=await txt('#main');ok({slow:/ไม่ต้องรีบ/,here:/ยังไม่วาง/,breath:/หายใจก่อน/}[say].test(t),'เสียงนั้นใช้ประโยคที่คุณเลือกตอนต้นคืน '+say)}
// ---------- 5 ความยุติธรรม ----------
const F=await p.evaluate(()=>{const K=CASE,src={},add=(c,w)=>[].concat(c||[]).forEach(x=>(src[x]=src[x]||[]).push(w));
  for(const w in K.T)K.T[w].forEach(st=>{['g','p','m'].forEach(k=>st[k]&&add((st[k][2]||{}).clue,'talk'));if(st.lie)add((st.lie.ok[1]||{}).clue,'lie')});
  K.PLACES.forEach(pl=>pl.steps.forEach(st=>add((Array.isArray(st)?st:st.r)[0],'place')));add('onlyOne','grid');
  for(const k in K.N){const S={...__game.S,clues:Object.keys(K.C),flags:{},hr:12},nd=k==='c_voice'?K.N[k]({...S,flags:{pass:'ask',tap:1,cop:1}}):typeof K.N[k]==='function'?K.N[k](S):K.N[k];(nd.choices||[]).forEach(c=>{let r=c.r;if(typeof r==='function')r=r(S);add(((r||[])[1]||{}).clue,'node')})}
  return {none:Object.keys(K.C).filter(c=>!src[c]),lie:Object.keys(K.C).filter(c=>(src[c]||[]).length&&src[c].every(x=>x==='lie')),n:Object.keys(K.C).length,sus:K.suspects,lbl:JSON.stringify(K.P.ampai)}});
ok(!F.lbl.match(/คนร้าย|หัวหน้า/),'ป้ายแม่อำไพไม่ใบ้');ok(F.n>=48&&!F.none.length,'หลักฐาน '+F.n+' ชิ้น ทุกชิ้นมีที่มา '+F.none);ok(!F.lie.length,'ไม่มีหลักฐานที่ได้จากการจับโกหกทางเดียว '+F.lie);ok(!F.sus.includes('ampai'),'แม่อำไพไม่อยู่ในรายชื่อผู้ต้องสงสัย');
const SRC=['case19.js','life19.js'].filter(f=>fs.existsSync(path.join(__dirname,'..',f))).map(f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8').replace(/\/\/.*$/gm,'')).join('\n');
ok(!/(อำไพ|แม่)[^'\n]{0,30}(บริสุทธิ์|ไม่เกี่ยวข้อง|น่าสงสัย|มีพิรุธ|หัวหน้าขบวน|อยู่เบื้องหลัง)/.test(SRC),'บทไม่ใบ้ความลับของซีซั่น');ok(!/[\u{1F300}-\u{1FAFF}\u2600-\u26FF\u2700-\u27BF]/u.test(SRC.replace(/✓/g,'')),'ไม่มีอีโมจิ');
// ---------- 6 ไม่ล้นจอ ----------
const over=()=>p.evaluate(()=>{const o=[];if(document.documentElement.scrollWidth>innerWidth+1)o.push('page '+document.documentElement.scrollWidth);const sh=document.querySelector('#sheet.on');if(sh)[...sh.querySelectorAll('*')].forEach(e=>{const r=e.getBoundingClientRect();if(r.width&&r.right>innerWidth+1)o.push(e.className+' '+Math.round(r.right))});return o});
for(const w of [320,360,420]){await p.setViewportSize({width:w,height:800});const res=[];const chk=async nm=>{const o=await over();if(o.length)res.push(nm+': '+o.slice(0,3).join(' | '));if(SH)await p.screenshot({path:`${SH}/s19_${nm}_${w}.png`})};
  await state({hr:20,heat:80,cond:20,flags:{signed:1}},[...G,'tagNight','fourName','secondNum','pinkWhy']);await chk('dorm');await open();await chk('grid');const h=await p.evaluate(()=>Math.min(...[...document.querySelectorAll('#sheet [data-a=kx]')].map(b=>b.getBoundingClientRect().height)));await close();
  await click('[data-tab=people]');await chk('people');await click('[data-tab=file]');await chk('file');await state({hr:26},'all');await p.evaluate(f=>__fill(f),TRUE.s19);await chk('concl');await click('[data-a=slot][data-k=what]');await chk('opt');await close();
  ok(!res.length&&h>=44,`กว้าง ${w}: ไม่ล้นจอ ปุ่มในแผ่นสูง ${Math.round(h)} ${res.join(' ; ')}`)}
console.log('ข้อ',n,'ไม่ผ่าน',bad,'errors:',errs.length?errs:'none');await b.close();process.exit(bad||errs.length?1:0)})();
