// node tests/s20.js [โฟลเดอร์ภาพ]  กลไกของซีซั่น 3 ตอน 4: แผ่นหกบรรทัด (เปิดเมื่อไร วางถูก วางผิด ช่องขวา เซฟ อ่านอย่างเดียว) สายตามเวลา ชื่อที่ยังไม่ขึ้น ต้นชั่วโมง
// การกระทำในคืน การถือสาย (สองจังหวะ) ความยุติธรรมของเงื่อน (ทุกหลักฐานหาได้ ไม่ใบ้ก่อนอ่านช่องขวา) และไม่ล้นจอ 320 360 420
const H=require('./h11'),{TRUE}=require('./lib'),fs=require('fs'),path=require('path'),SH=process.argv[2]||'';
(async()=>{const {b,p,boot,S,click,adv,errs}=await H('?nostat=1&norand=1&nomg=1',360,'s20');
let bad=0,n=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FAIL',m)}else console.log('ok  ',m)};
const TM={c_face:8,c_quit:14,c_rice:19,c_line:25,c_know:32},CALLS=Object.fromEntries(Object.entries(TM).map(([k,v])=>[k,{t:v}]));
const state=async(set={},clues=[])=>{await boot();await adv();await p.evaluate(([s,c,calls])=>{const S=__game.S;Object.assign(S,{phase:'play',node:null,tab:'dorm',calls:JSON.parse(JSON.stringify(calls))},s);S.day=Math.min(6,Math.floor(S.hr/6)+1);S.flags={...(s.flags||{})};S.clues=c==='all'?Object.keys(CASE.C):c.slice();
  if(!('al' in s))delete S.al;localStorage.setItem(CASE.save,JSON.stringify(S))},[set,clues,set.calls||CALLS]);await p.reload();await p.evaluate(()=>{window.__noTut=1})};
const txt=sel=>p.evaluate(sel=>(document.querySelector(sel)?.innerText||'').replace(/\s+/g,' '),sel),cnt=sel=>p.locator(sel).count();
const open=async()=>{await click('[data-tab=dorm]');await click('[data-a=sheet][data-s=hold]')},close=()=>p.evaluate(()=>document.querySelector('#sheet [data-a=close]')?.click());
const kx=async(k,v)=>click(`#sheet [data-a=kx][data-k=${k}]`+(v!=null?`[data-v="${v}"]`:''));
const ROW=['logA','logB','logD','logE','logF','logC'],PUT6=Object.fromEntries(ROW.map((c,i)=>[i,c])),FULL={put:PUT6,sel:{},miss:0,done:0};
// ---------- 1 แผ่นหกบรรทัด ----------
await state({hr:8},ROW);ok(!await cnt('[data-a=sheet][data-s=hold]'),'ยังไม่ได้รายการหกครั้ง ยังไม่มีแผ่น');
await state({hr:8},['sixRows','logA']);await open();ok(await cnt('#sheet [data-k=c]')===1&&await cnt('#sheet [data-k=cell]')===6&&await p.evaluate(()=>[...document.querySelectorAll('#sheet [data-k=cell]')].every(b=>b.disabled)),'หนึ่งบันทึก หกบรรทัด บรรทัดปิดจนกว่าจะเลือกบันทึก');
let s;await kx('c','logA');await kx('c','logA');await kx('c','logA');s=await S();ok(s.hr===8&&s.al.sel.c==='logA','แตะแล้วแตะคืนไม่เสียเวลา');
await kx('cell',5);s=await S();ok(s.hr===9&&s.al.miss===1&&!Object.keys(s.al.put).length&&/คนละคืน/.test(s.last.text),'วางผิดคืน เสียสิบนาที '+s.last.text);
for(const [c,i,re] of [['logX',0,/วางไปตั้งแต่ 01:49/],['logZ',4,/วางไปตั้งแต่ 02:55/],['logY',2,/เริ่ม 02:10 ช้ากว่า/]]){await state({hr:8},['sixRows',c]);await open();await kx('c',c);await kx('cell',i);s=await S();ok(s.hr===9&&re.test(s.last.text),`${c} คืนถูกแต่คลุมไม่หมด บอกว่าขาดตรงไหน`)}
await state({hr:8,heat:60},['sixRows',...ROW]);await open();for(const [i,c] of ROW.entries()){await kx('c',c);await kx('cell',i)}
s=await S();ok(s.hr===8&&Object.keys(s.al.put).length===6&&s.heat===36&&!s.clues.includes('sixTimes'),'วางครบหกครั้งไม่เสียเวลา คนเชื่อว่าเป็นคุณลดบรรทัดละ 4 ยังไม่มีคำตอบ '+s.heat);
ok(await cnt('#sheet [data-k=w]')===4&&await cnt('#sheet [data-k=p]')===0&&/อ่านช่องขวาอีกที/.test(await txt('#sheet')),'ครบแล้วถามว่าช่องขวาเป็นของใคร ยังไม่มีของยืนยันก็บอก');
await p.reload();await p.evaluate(()=>{window.__noTut=1});await open();s=await S();ok(Object.keys(s.al.put).length===6,'โหลดหน้าใหม่ แผ่นยังอยู่');
for(const [w,pu,re] of [['nurse','stickyNote',/ไม่ตรงกับคนนี้/],['ampai','newsForty',/ไม่ได้บอกว่าเบอร์นี้/],['ampai','fakeRec',/ไม่ได้บอกว่าเบอร์นี้/]]){await state({hr:8,al:FULL},['sixRows',...ROW,pu]);await open();await kx('w',w);await kx('p',pu);await kx('ok');s=await S();ok(s.hr===9&&s.al.miss===1&&!s.clues.includes('sixTimes')&&re.test(s.last.text),`เขียน ${w} กับ ${pu} ผิด: ${s.last.text}`)}
for(const pu of ['stickyNote','momForty']){await state({hr:8,al:FULL},['sixRows',...ROW,pu]);await open();await kx('w','ampai');await kx('p',pu);await kx('ok');s=await S();ok(s.hr===8&&s.clues.includes('sixTimes'),`อ่านช่องขวาถูกด้วย ${pu} ไม่เสียเวลา`)}
await close();ok(/ช่องขวาอ่านเหมือนกันหกครั้ง/.test(await txt('#main')),'การ์ดบอกว่าอ่านแล้ว');await open();ok(!await cnt('#sheet [data-k=ok]')&&await p.evaluate(()=>[...document.querySelectorAll('#sheet [data-a=kx]')].every(b=>b.disabled)),'เสร็จแล้วอ่านอย่างเดียว');await close();
// ---------- 2 สายตามเวลาและเกณฑ์ยื่น ----------
await state({hr:0,calls:{}},[]);const seen=[];for(let i=0;i<60;i++){s=await S();if(s.phase==='accuse'||s.phase==='end')break;if(s.phase==='node'){if(/^c_/.test(s.node)&&!seen.some(x=>x[0]===s.node))seen.push([s.node,s.hr]);
    const lbl=await p.evaluate(()=>{const x=[...document.querySelectorAll('[data-a=pick]:not([disabled])')];const nd=__game.S.node,b=nd==='c_quit'?x[1]:nd==='c_know'?x[x.length-1]:x[0];b.click()});continue}
  if(s.phase!=='play'){await adv();continue}
  await p.evaluate(()=>{const S=__game.S;S.cond=70;S.heat=20;S.money=900;document.querySelector('[data-tab=dorm]').click();const a=[...document.querySelectorAll('[data-a=act]')].find(b=>!b.disabled)||[...document.querySelectorAll('[data-a=ins]')].find(b=>!b.disabled);if(a){a.click();return}document.querySelector('[data-tab=people]').click();[...document.querySelectorAll('[data-a=talk]')].find(b=>!b.disabled).click();document.querySelector('[data-a=ans][data-k=g]').click()})}
ok(seen.map(x=>x[0]).join()===Object.keys(TM).join(),'สายตามเวลามาครบห้าครั้งตามลำดับ '+JSON.stringify(seen));
ok(seen.every(([k,h])=>h>=TM[k]&&h<=TM[k]+2),'สายมาตามเวลา');ok((await S()).phase==='accuse','ตีสี่ให้ยื่น');
for(const [h,w] of [[23,true],[24,false]]){await state({hr:h},'all');await p.evaluate(f=>{__fill(f)},TRUE.s20);ok(await p.evaluate(()=>document.querySelector('[data-a=submit]').disabled)===w,(w?'ก่อนตีสองยื่นไม่ได้':'ตีสองยื่นได้'))}
// ชื่อของคนปลายสายขึ้นในช่องสรุปหลังอ่านช่องขวาเท่านั้น แต่คุยได้ตั้งแต่ต้น
const bossOpts=async cl=>{await state({hr:26},cl);await click('[data-tab=file]');await click('[data-a=slot][data-k=boss]');const t=await txt('#sheet');await close();return t};
const ALLC=await p.evaluate(()=>Object.keys(CASE.C));ok(!(await bossOpts(ALLC.filter(c=>c!=='sixTimes'))).includes('แม่อำไพ'),'มีทุกอย่างแต่ยังไม่อ่านช่องขวา ชื่อแม่อำไพไม่อยู่ในช่องสรุป');ok((await bossOpts(['sixRows','sixTimes'])).includes('แม่อำไพ'),'อ่านช่องขวาแล้ว ชื่อขึ้น');
await state({hr:5},[]);await click('[data-tab=people]');ok(await cnt('[data-a=talk][data-w=ampai]')===1,'คุยกับแม่อำไพได้ตั้งแต่ต้น');
// ---------- 3 ต้นชั่วโมง ----------
const roll=async set=>{await state({hr:5,trust:70,...set},['fortyList']);await click('[data-tab=people]');await click('[data-a=talk][data-w=wa]');await click('[data-a=ans][data-k=g]');await adv();return S()};
{const u=await p.evaluate(()=>{const f=x=>{const S={day:3,trust:60,heat:30,cond:60,money:900,flags:{},arcR:{},clues:[],...x};CASE.upkeep(S,{note(){},bail:()=>0,nm:x=>x});return [S.cond,S.heat,S.trust]};return [f({}),f({flags:{queue:3,teach:1},arcR:{calm:1}})]});ok(u[0][0]===42&&u[0][1]===47&&u[0][2]===54&&u[1][1]===42&&u[1][2]===60,'ค่าต้นชั่วโมง '+JSON.stringify(u))}
s=await roll({cond:70,heat:30});ok(s.cond<=54&&s.cond>=40&&s.heat>=30&&s.heat<=54&&s.day===2,'ครบชั่วโมง เงินที่ตามทันลด คนเชื่อว่าเป็นคุณเพิ่ม '+s.cond+' '+s.heat);
s=await roll({cond:60,heat:99,flags:{teach:1}});ok(!s.end&&s.heat<100&&s.flags.teachUsed,'เต็มแล้วแต่ครูอิ่มใจกันไว้ เกมไม่จบ '+s.heat);s=await roll({cond:60,heat:99,flags:{teach:1,teachUsed:1}});ok(s.end&&s.end.id==='warrant','ครูกันได้ครั้งเดียว');
s=await roll({cond:60,heat:99});ok(s.end&&s.end.id==='warrant','ไม่มีใครเป็นพยาน หมายถูกใช้');s=await roll({cond:4,heat:20});ok(s.end&&s.end.id==='dry','เงินถึงปลายทางหมด จบ');
// ---------- 4 การกระทำและการถือสาย ----------
const acts=()=>p.evaluate(()=>{document.querySelector('[data-tab=dorm]').click();return Object.fromEntries([...document.querySelectorAll('[data-a=act]')].map(b=>[b.dataset.id,b.disabled]))});
await state({hr:15,money:40,flags:{invite:1}},['sixRows','momForty','barnLight']);let A=await acts();ok(A.coffee===true&&A.queue===false&&!('cop' in A)&&!('hold' in A)&&!('again' in A)&&!('dinner' in A)&&!('unsign' in A),'ก่อนอ่านช่องขวา ปุ่มที่เผยเรื่องไม่ขึ้น '+JSON.stringify(A));
await state({hr:15},['sixTimes','momForty']);A=await acts();ok(A.cop===true&&A.again===true&&!('hold' in A),'รู้ชื่อแล้วแต่ยังไม่มีของยืนยันบ้าน บอกผู้กองไม่ได้');
await state({hr:15},['sixTimes','powerBill','momForty','newsForty']);await acts();await click('[data-a=act][data-id=cop]');s=await S();ok(s.flags.cop&&s.hr===16,'บอกผู้กองแล้วใช้สิบนาที');A=await acts();ok(!('cop' in A)&&A.hold===false,'ปุ่มถือสายขึ้น');await click('[data-a=act][data-id=again]');ok((await S()).clues.includes('fortyOne'),'ฟังสายซ้ำได้เลขที่ยังไม่มีใครประกาศ');
await acts();await click('[data-a=act][data-id=hold]');s=await S();ok(s.phase==='node'&&s.node==='c_hold','กดแล้วเข้าสาย');await click('[data-a=pick]');await adv();s=await S();ok(s.flags.held,'ถือสายสำเร็จ '+JSON.stringify(s.flags));ok(!('hold' in await acts()),'ถือได้แล้ว ปุ่มหาย');
const cl=async(flags,clues)=>{await state({hr:25,flags},clues);await p.evaluate(()=>{const S=__game.S;S.node='c_line';S.phase='node';S.after='play';document.querySelector('[data-tab=dorm]').click()});return p.evaluate(()=>[...document.querySelectorAll('[data-a=pick]')].map(b=>!b.disabled))};
let V=await cl({},['sixRows']);ok(V.length===2&&V.every(Boolean)&&!/ผู้กองศจี/.test(await txt('#main')),'สาย 02:10 ก่อนรู้ชื่อ ไม่มีทางเลือกที่เผยเรื่อง '+V);V=await cl({},['sixTimes']);ok(V.length===3&&!V[0]&&V[1]&&V[2],'รู้ชื่อแต่ผู้กองยังไม่รู้ที่ ถือสายไม่ได้ '+V);V=await cl({cop:1},['sixTimes']);ok(V[0],'ผู้กองรออยู่ ถือสายได้');
await state({hr:22,flags:{signed:1},heat:30},['voiceDeed']);ok(/แผ่นที่สองในลิ้นชัก/.test(await txt('#main')),'เซ็นแผ่นเปล่าแล้วมีการ์ดเตือน');await acts();await click('[data-a=act][data-id=unsign]');s=await S();ok(s.flags.unsign&&s.heat===38&&!/แผ่นที่สองในลิ้นชัก/.test(await txt('#main')),'เอาแผ่นคืน การ์ดหาย '+s.heat);
// ---------- 5 ความยุติธรรม ----------
const F=await p.evaluate(()=>{const K=CASE,src={},add=(c,w)=>[].concat(c||[]).forEach(x=>(src[x]=src[x]||[]).push(w));
  for(const w in K.T)K.T[w].forEach(st=>{['g','p','m'].forEach(k=>st[k]&&add((st[k][2]||{}).clue,'talk'));if(st.lie)add((st.lie.ok[1]||{}).clue,'lie')});
  K.PLACES.forEach(pl=>pl.steps.forEach(st=>add((Array.isArray(st)?st:st.r)[0],'place')));add('sixTimes','sheet');add('fortyOne','act');
  for(const k in K.N){const S={...__game.S,clues:Object.keys(K.C),flags:{},hr:12},nd=0?0:typeof K.N[k]==='function'?K.N[k](S):K.N[k];(nd.choices||[]).forEach(c=>{let r=c.r;if(typeof r==='function')r=r(S);add(((r||[])[1]||{}).clue,'node')})}
  return {none:Object.keys(K.C).filter(c=>!src[c]),lie:Object.keys(K.C).filter(c=>(src[c]||[]).length&&src[c].every(x=>x==='lie')),n:Object.keys(K.C).length,sus:K.suspects,lbl:JSON.stringify(K.P.ampai)}});
ok(!F.lbl.match(/คนร้าย|หัวหน้า/),'ป้ายแม่อำไพไม่ใบ้');ok(F.n>=44&&!F.none.length,'หลักฐาน '+F.n+' ชิ้น ทุกชิ้นมีที่มา '+F.none);ok(!F.lie.length,'ไม่มีหลักฐานที่ได้จากการจับโกหกทางเดียว '+F.lie);
const SRC=['case20.js','life20.js'].filter(f=>fs.existsSync(path.join(__dirname,'..',f))).map(f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8').replace(/\/\/.*$/gm,'')).join('\n');
const LEAK=await p.evaluate(()=>{const K=CASE,o=[];for(const k in K.N){const S={...__game.S,clues:Object.keys(K.C).filter(c=>c!=='sixTimes'&&c!=='fortyOne'),flags:{},hr:12};let nd;try{nd=typeof K.N[k]==='function'?K.N[k](S):K.N[k]}catch(e){continue}if(/^f\d|c_hold|c_dinner/.test(k))continue;const t=JSON.stringify(nd)+(nd.choices||[]).map(c=>{try{return typeof c.r==='function'?JSON.stringify(c.r(S)):''}catch(e){return ''}}).join('');if(/คนปลายสาย|หลังยุ้ง|ไฟขาว|จักรเย็บ/.test(t))o.push(k)}
  K.T.ampai.forEach((s,i)=>{if(!s.need&&/หลังยุ้ง|จักร|เสียงของหนู/.test(JSON.stringify(s)))o.push('T'+i)});return o});ok(!LEAK.length,'ฉากและบทคุยก่อนอ่านช่องขวาไม่ใบ้คนปลายสาย '+LEAK);ok(!/[\u{1F300}-\u{1FAFF}\u2600-\u26FF\u2700-\u27BF]/u.test(SRC.replace(/✓/g,'')),'ไม่มีอีโมจิ');
// ---------- 6 ไม่ล้นจอ ----------
const over=()=>p.evaluate(()=>{const o=[];if(document.documentElement.scrollWidth>innerWidth+1)o.push('page '+document.documentElement.scrollWidth);const sh=document.querySelector('#sheet.on');if(sh)[...sh.querySelectorAll('*')].forEach(e=>{const r=e.getBoundingClientRect();if(r.width&&r.right>innerWidth+1)o.push(e.className+' '+Math.round(r.right))});return o});
for(const w of [320,360,420]){await p.setViewportSize({width:w,height:800});const res=[];const chk=async nm=>{const o=await over();if(o.length)res.push(nm+': '+o.slice(0,3).join(' | '));if(SH)await p.screenshot({path:`${SH}/s20_${nm}_${w}.png`})};
  await state({hr:20,heat:80,cond:20,flags:{signed:1}},['sixRows',...ROW,'logX','logY','logZ','voiceDeed','stickyNote']);await chk('dorm');await open();await chk('hold');const h=await p.evaluate(()=>Math.min(...[...document.querySelectorAll('#sheet [data-a=kx]')].map(b=>b.getBoundingClientRect().height)));await close();
  await click('[data-tab=people]');await chk('people');await click('[data-tab=file]');await chk('file');await state({hr:26},'all');await p.evaluate(f=>__fill(f),TRUE.s20);await chk('concl');await click('[data-a=slot][data-k=voice]');await chk('opt');await close();
  ok(!res.length&&h>=44,`กว้าง ${w}: ไม่ล้นจอ ปุ่มในแผ่นสูง ${Math.round(h)} ${res.join(' ; ')}`)}
console.log('ข้อ',n,'ไม่ผ่าน',bad,'errors:',errs.length?errs:'none');await b.close();process.exit(bad||errs.length?1:0)})();
