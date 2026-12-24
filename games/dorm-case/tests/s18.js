// node tests/s18.js [โฟลเดอร์ภาพ]  กลไกของซีซั่น 3 ตอน 2: แผ่นบทที่อ่านผิด (เปิดเมื่อไร ถูก ผิด เกิน ขาด เซฟ อ่านอย่างเดียว) สายตามเวลา เกณฑ์ยื่น ต้นชั่วโมง
// คนที่ยังไม่รู้จัก การกระทำในคืน ความยุติธรรมของเงื่อน (ทุกหลักฐานหาได้ ไม่ใบ้ความลับของซีซั่น) และไม่ล้นจอ 320 360 420
const H=require('./h11'),{TRUE}=require('./lib'),fs=require('fs'),path=require('path'),SH=process.argv[2]||'';
(async()=>{const {b,p,boot,S,click,adv,errs}=await H('?nostat=1&norand=1&nomg=1',360,'s18');
let bad=0,n=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FAIL',m)}else console.log('ok  ',m)};
const TM={c_call2:8,c_call3:13,c_mom:16,c_call4:22,c_down:31,c_truck:33},CALLS=Object.fromEntries(Object.entries(TM).map(([k,v])=>[k,{t:v}]));
const state=async(set={},clues=[])=>{await boot();await adv();await p.evaluate(([s,c,calls])=>{const S=__game.S;Object.assign(S,{phase:'play',node:null,tab:'dorm',calls:JSON.parse(JSON.stringify(calls))},s);S.day=Math.min(6,Math.floor(S.hr/6)+1);S.flags={...(s.flags||{})};S.clues=c==='all'?Object.keys(CASE.C):c.slice();
  if(!('sc' in s))delete S.sc;localStorage.setItem(CASE.save,JSON.stringify(S))},[set,clues,set.calls||CALLS]);await p.reload();await p.evaluate(()=>{window.__noTut=1})};
const txt=sel=>p.evaluate(sel=>(document.querySelector(sel)?.innerText||'').replace(/\s+/g,' '),sel),cnt=sel=>p.locator(sel).count();
const open=async()=>{await click('[data-tab=dorm]');await click('[data-a=sheet][data-s=script]')},close=()=>p.evaluate(()=>document.querySelector('#sheet [data-a=close]')?.click());
const kx=async(k,v)=>click(`#sheet [data-a=kx][data-k=${k}]`+(v!=null?`[data-v="${v}"]`:'')),words=(n,k)=>p.evaluate(([n,k])=>Object.keys(CASE.SCR[n][k]),[n,k]);
const CL=['script1235','call1','call2','call3','call4'];
// ---------- 1 แผ่นบทที่อ่านผิด ----------
for(const c of [['script1235'],['call1'],[]]){await state({hr:14},c);ok(!await cnt('[data-a=sheet][data-s=script]'),'ยังไม่ครบสองอย่าง ('+c+') ยังไม่มีแผ่น')}
await state({hr:14},CL.slice(0,2));await open();ok(await cnt('#sheet [data-k=call]')===1&&await cnt('#sheet [data-k=w]')===24&&await p.evaluate(()=>document.querySelector('#sheet [data-k=ok]').disabled),'หนึ่งสาย ยี่สิบสี่คำ ยังไม่เลือกปุ่มปิด');
let s;{const W=await words(1,'w'),D=await words(1,'d');await kx('w',D[0]);await kx('w',D[0]);await kx('w',W[0]);s=await S();ok(s.hr===14&&Object.keys(s.sc.pick[1]).length===1,'แตะและแตะคืนไม่เสียเวลา');
await kx('ok');s=await S();ok(s.hr===15&&s.sc.miss===1&&!s.clues.includes('dec1')&&/ขาด/.test(s.last.text),'เลือกไม่ครบ เสียสิบนาที บอกว่าขาด '+s.last.text)}
{await state({hr:14},CL);await open();for(const v of [...await words(2,'w'),(await words(2,'d'))[0]]){await kx('call',2);await kx('w',v)}await kx('ok');s=await S();ok(s.hr===15&&s.sc.miss===1&&/1 คำ/.test(s.last.text)&&!s.clues.includes('dec2'),'เลือกคำที่แค่อ่านติดเกินมา บอกว่าเกิน '+s.last.text)}
await state({hr:14},CL);for(const n of [1,2,3,4]){if(!await p.evaluate(()=>document.querySelector('#sheet').classList.contains('on')))await open();await kx('call',n);for(const v of await words(n,'w'))await kx('w',v);
  if(n===2){await p.reload();await p.evaluate(()=>{window.__noTut=1});await open();await kx('call',2);s=await S();ok(Object.keys(s.sc.pick[2]).length===(await words(2,'w')).length,'โหลดหน้าใหม่แล้วคำที่เลือกยังอยู่')}
  await kx('ok');s=await S();ok(s.hr===14&&s.clues.includes('dec'+n),`ถอดสาย ${n} ถูก ไม่เสียเวลา`)}
ok(!s.sc.miss,'ถอดครบสี่สายโดยไม่พลาด');await close();ok(/ถอดครบ/.test(await txt('#main')),'การ์ดบอกว่าถอดครบ');await open();ok(!await cnt('#sheet [data-k=ok]'),'ถอดแล้วอ่านอย่างเดียว');await close();
// ---------- 2 สายตามเวลาและเกณฑ์ยื่น ----------
await state({hr:0,calls:{}},[]);const seen=[];for(let i=0;i<60;i++){s=await S();if(s.phase==='accuse'||s.phase==='end')break;if(s.phase==='node'){if(/^c_/.test(s.node)&&!seen.some(x=>x[0]===s.node))seen.push([s.node,s.hr]);
    const lbl=await p.evaluate(()=>{const x=[...document.querySelectorAll('[data-a=pick]:not([disabled])')];const b=__game.S.node==='c_down'?x[1]:x[0];b.click()});continue}
  if(s.phase!=='play'){await adv();continue}
  await p.evaluate(()=>{const S=__game.S;S.cond=70;S.heat=20;S.money=900;document.querySelector('[data-tab=dorm]').click();const a=[...document.querySelectorAll('[data-a=act]')].find(b=>!b.disabled)||[...document.querySelectorAll('[data-a=ins]')].find(b=>!b.disabled);if(a){a.click();return}document.querySelector('[data-tab=people]').click();[...document.querySelectorAll('[data-a=talk]')].find(b=>!b.disabled).click();document.querySelector('[data-a=ans][data-k=g]').click()})}
ok(seen.map(x=>x[0]).join()===Object.keys(TM).join(),'สายตามเวลามาครบหกครั้งตามลำดับ '+JSON.stringify(seen));
ok(seen.every(([k,h])=>h>=TM[k]&&h<=TM[k]+2),'สายมาตามเวลา');ok((await S()).phase==='accuse','ตีห้าให้ยื่น');
for(const [h,w] of [[23,true],[24,false]]){await state({hr:h},'all');await p.evaluate(f=>{__fill(f)},TRUE.s18);ok(await p.evaluate(()=>document.querySelector('[data-a=submit]').disabled)===w,(w?'ก่อนตีสามยื่นไม่ได้':'ตีสามยื่นได้'))}
// ---------- 3 ต้นชั่วโมง ----------
const roll=async set=>{await state({hr:5,trust:70,...set},['call1']);await click('[data-tab=people]');await click('[data-a=talk][data-w=wa]');await click('[data-a=ans][data-k=g]');await adv();return S()};
{const u=await p.evaluate(()=>{const f=x=>{const S={day:3,trust:60,heat:30,cond:50,money:900,flags:{},arcR:{},clues:[],...x};CASE.upkeep(S,{note(){},bail:()=>0,nm:x=>x});return [S.cond,S.heat,S.trust]};return [f({}),f({flags:{queue:3},arcR:{calm:1}}),f({flags:{told:1}})]});ok(u[0][0]<50&&u[0][1]>30&&u[0][2]<60&&u[1][1]===u[0][1]-2&&u[1][2]===60&&u[2][1]===u[0][1]+4,'ค่าต้นชั่วโมง '+JSON.stringify(u))}
s=await roll({cond:60,heat:30});ok(s.cond<=52&&s.cond>=36&&s.heat>=24&&s.heat<=44&&s.day===2,'ครบชั่วโมง แรงลด คนคุมรู้ตัวเพิ่ม '+s.cond+' '+s.heat);
s=await roll({cond:60,heat:99,flags:{cop:1}});ok(!s.end&&s.heat<100,'คนคุมรู้ตัวเต็มแต่ผู้กองรู้ที่แล้ว เกมไม่จบ '+s.heat);
s=await roll({cond:60,heat:99});ok(s.end&&s.end.id==='moved','ผู้กองยังไม่รู้ที่ ทุกคนถูกย้าย');
s=await roll({cond:4,heat:20});ok(s.end&&s.end.id==='fade','แรงหมด จบ');
// ---------- 4 คนและการกระทำ ----------
await state({hr:3,calls:{}},[]);await click('[data-tab=people]');let t=await txt('#main');ok(!t.includes('แม่อำไพ')&&!t.includes('เมย์'),'ก่อนถึงเวลา ยังไม่เห็นแม่อำไพและเมย์');
await state({hr:20},['pipeKnock','pouch']);await click('[data-tab=people]');t=await txt('#main');ok(t.includes('แม่อำไพ')&&await cnt('[data-a=talk][data-w=may]')===1,'ถึงเวลาแล้วคุยได้');
const acts=()=>p.evaluate(()=>{document.querySelector('[data-tab=dorm]').click();return Object.fromEntries([...document.querySelectorAll('[data-a=act]')].map(b=>[b.dataset.id,b.disabled]))});
await state({hr:15,money:40},['twelveBowl','call3']);let A=await acts();ok(A.food===true&&A.med===true&&A.coffee===true&&A.queue===false&&!('cop' in A),'เงินไม่พอปุ่มปิด ยังไม่รู้ที่ยังไม่มีปุ่มผู้กอง '+JSON.stringify(A));
for(const c of ['trunk2','sameDrop','manyVoices','pipeKnock']){await state({hr:15},[c]);A=await acts();ok(A.cop===false,'รู้ที่จาก '+c+' โทรบอกผู้กองได้')}
await click('[data-a=act][data-id=cop]');s=await S();ok(s.flags.cop&&s.hr===16&&!('cop' in await acts()),'บอกผู้กองแล้วใช้สิบนาที ปุ่มหาย');
await state({hr:15,cond:40,money:500},['twelveBowl','call3']);await acts();await click('[data-a=act][data-id=food]');s=await S();ok(s.cond===54&&s.money===450&&(await acts()).food===true,'ส่งถาดได้ชั่วโมงละครั้ง');await click('[data-a=act][data-id=med]');s=await S();ok(s.cond===76&&s.flags.med&&!('med' in await acts()),'ยาส่งได้ครั้งเดียว');
// ---------- 5 ความยุติธรรม ----------
const F=await p.evaluate(()=>{const K=CASE,src={},add=(c,w)=>[].concat(c||[]).forEach(x=>(src[x]=src[x]||[]).push(w));
  for(const w in K.T)K.T[w].forEach(st=>{['g','p','m'].forEach(k=>st[k]&&add((st[k][2]||{}).clue,'talk'));if(st.lie)add((st.lie.ok[1]||{}).clue,'lie')});
  K.PLACES.forEach(pl=>pl.steps.forEach(st=>add((Array.isArray(st)?st:st.r)[0],'place')));['dec1','dec2','dec3','dec4'].forEach(c=>add(c,'script'));
  for(const k in K.N){const S={...__game.S,clues:Object.keys(K.C),flags:{},hr:12},nd=typeof K.N[k]==='function'?K.N[k](S):K.N[k];(nd.choices||[]).forEach(c=>{let r=c.r;if(typeof r==='function')r=r(S);add(((r||[])[1]||{}).clue,'node')})}
  return {none:Object.keys(K.C).filter(c=>!src[c]),lie:Object.keys(K.C).filter(c=>(src[c]||[]).length&&src[c].every(x=>x==='lie')),n:Object.keys(K.C).length,sus:K.suspects,lbl:JSON.stringify(K.P.ampai)}});
ok(F.n>=48&&!F.none.length,'หลักฐาน '+F.n+' ชิ้น ทุกชิ้นมีที่มา '+F.none);ok(!F.lie.length,'ไม่มีหลักฐานที่ได้จากการจับโกหกทางเดียว '+F.lie);ok(!F.sus.includes('ampai'),'แม่อำไพไม่อยู่ในรายชื่อผู้ต้องสงสัย');
const SRC=['case18.js','life18.js'].filter(f=>fs.existsSync(path.join(__dirname,'..',f))).map(f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8').replace(/\/\/.*$/gm,'')).join('\n');
ok(!/(อำไพ|แม่)[^'\n]{0,30}(บริสุทธิ์|ไม่เกี่ยวข้อง|น่าสงสัย|มีพิรุธ|หัวหน้าขบวน|อยู่เบื้องหลัง)/.test(SRC),'บทไม่ใบ้ความลับของซีซั่น');ok(!/[\u{1F300}-\u{1FAFF}\u2600-\u26FF\u2700-\u27BF]/u.test(SRC.replace(/✓/g,'')),'ไม่มีอีโมจิ');
// ---------- 6 ไม่ล้นจอ ----------
const over=()=>p.evaluate(()=>{const o=[];if(document.documentElement.scrollWidth>innerWidth+1)o.push('page '+document.documentElement.scrollWidth);const sh=document.querySelector('#sheet.on');if(sh)[...sh.querySelectorAll('*')].forEach(e=>{const r=e.getBoundingClientRect();if(r.width&&r.right>innerWidth+1)o.push(e.className+' '+Math.round(r.right))});return o});
for(const w of [320,360,420]){await p.setViewportSize({width:w,height:800});const res=[];const chk=async nm=>{const o=await over();if(o.length)res.push(nm+': '+o.slice(0,3).join(' | '));if(SH)await p.screenshot({path:`${SH}/s18_${nm}_${w}.png`})};
  await state({hr:20,heat:80,cond:20},[...CL,'howCode']);await chk('dorm');await open();await chk('script');const h=await p.evaluate(()=>Math.min(...[...document.querySelectorAll('#sheet [data-a=kx]')].map(b=>b.getBoundingClientRect().height)));await close();
  await click('[data-tab=people]');await chk('people');await click('[data-tab=file]');await chk('file');await state({hr:26},'all');await p.evaluate(f=>__fill(f),TRUE.s18);await chk('concl');await click('[data-a=slot][data-k=out]');await chk('opt');await close();
  ok(!res.length&&h>=44,`กว้าง ${w}: ไม่ล้นจอ ปุ่มในแผ่นสูง ${Math.round(h)} ${res.join(' ; ')}`)}
console.log('ข้อ',n,'ไม่ผ่าน',bad,'errors:',errs.length?errs:'none');await b.close();process.exit(bad||errs.length?1:0)})();
