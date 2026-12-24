// node tests/s25.js [โฟลเดอร์ภาพ]  กลไกของซีซั่น 5 ตอน 1: คืนนี้ในรูป (ลำดับแปดใบมีคำตอบเดียว ประกาศ ช่องว่าง เซฟ อ่านอย่างเดียว) ของที่ถูกเก็บตามเวลา โซ่โรงพิมพ์
// ทางออกเมื่อทำครบทุกอย่าง สายตามเวลา ความยุติธรรมของเงื่อน และไม่ล้นจอ 320 360 420
const H=require('./h11'),{TRUE}=require('./lib'),fs=require('fs'),path=require('path'),SH=process.argv[2]||'';
(async()=>{const {b,p,boot,S,click,adv,errs}=await H('?nostat=1&norand=1&nomg=1',360,'s25');
let bad=0,n=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FAIL',m)}else console.log('ok  ',m)};
const TM={c_home:4,c_rain:10,c_trap:17,c_poison:25,c_song:31},CALLS=Object.fromEntries(Object.entries(TM).map(([k,v])=>[k,{t:v}]));
const state=async(set={},clues=[])=>{await boot();await adv();await p.evaluate(([s,c,calls])=>{const S=__game.S;Object.assign(S,{phase:'play',node:null,tab:'dorm',calls:JSON.parse(JSON.stringify(calls))},s);S.day=Math.min(6,Math.floor(S.hr/6)+1);S.flags={...(s.flags||{})};S.clues=c==='all'?Object.keys(CASE.C):c.slice();
  if(!('ph' in s))delete S.ph;localStorage.setItem(CASE.save,JSON.stringify(S))},[set,clues,set.calls||CALLS]);await p.reload();await p.evaluate(()=>{window.__noTut=1})};
const txt=sel=>p.evaluate(sel=>(document.querySelector(sel)?.innerText||'').replace(/\s+/g,' '),sel),cnt=sel=>p.locator(sel).count();
const open=async()=>{await click('[data-tab=dorm]');await click('[data-a=sheet][data-s=party]')},close=()=>p.evaluate(()=>document.querySelector('#sheet [data-a=close]')?.click());
const kx=async(k,v)=>click(`#sheet [data-a=kx][data-k=${k}]`+(v!=null?`[data-v="${v}"]`:''));

await boot();const PH=await p.evaluate(()=>CASE.PHS.map(q=>({id:q.id,b:q.b,s:q.s,k:q.k,src:q.src}))),ORD=PH.map(q=>q.id),SRC=[...new Set(PH.map(q=>q.src))],AEV=await p.evaluate(()=>CASE.AEV),GEV=await p.evaluate(()=>CASE.GEV);
const lay=async o=>{for(const q of o){await kx('see',q);await kx('add',q)}};let s;
// ---------- 1 ลำดับมีคำตอบเดียว ----------
// ทุกคู่ที่ติดกันต้องมีของที่หมดไปร่วมกันอย่างน้อยหนึ่งอย่างที่ลดจริง และไม่มีคู่ไหนที่ของเพิ่ม
const cmp=(a,b)=>['b','s','k'].filter(m=>a[m]!=null&&b[m]!=null).map(m=>a[m]-b[m]);
ok(PH.slice(1).every((q,i)=>cmp(PH[i],q).some(v=>v>0)),'คู่ที่ติดกันบอกก่อนหลังได้ทุกคู่');ok(PH.every((a,i)=>PH.slice(i+1).every(b=>cmp(a,b).every(v=>v>=0))),'ไม่มีของที่เพิ่มขึ้นในลำดับจริง');
// ---------- 2 แผ่นรูป ----------
await state({hr:8},['phTon']);ok(!await cnt('[data-a=sheet][data-s=party]'),'คนถือกล้องคนเดียว ยังไม่มีแผ่น');
await state({hr:8},['phTon','phPhum']);await open();const two=PH.filter(q=>q.src!=='phMod').length;ok(await cnt('#sheet [data-k=see]')===two&&await p.evaluate(()=>document.querySelector('#sheet [data-k=run]').disabled),'สองกล้อง เห็น '+two+' ใบ ยังไล่ดูไม่ได้');
await state({hr:12},SRC);await open();const sw=[...ORD];[sw[3],sw[4]]=[sw[4],sw[3]];await lay(sw);await kx('run');s=await S();ok(s.hr===13&&s.ph.miss===1&&!s.ph.run&&/ใบที่ 5/.test(s.last.text),'สลับหนึ่งคู่ เสียสิบห้านาที บอกว่าคู่ไหน '+s.last.text.slice(0,70));
await state({hr:12},SRC);await open();await lay(ORD.slice(0,3));await p.reload();await p.evaluate(()=>{window.__noTut=1});await open();s=await S();ok(s.ph.o.length===3,'โหลดหน้าใหม่ รูปที่วางยังอยู่');await kx('see',ORD[1]);await kx('rm',ORD[1]);s=await S();ok(s.ph.o.length===2,'หยิบออกได้');await lay([]);
await state({hr:12},SRC);await open();await lay(ORD);await kx('run');s=await S();ok(s.hr===12&&!!s.ph.run&&!s.clues.includes('deadVoice'),'เรียงถูก ไม่เสียเวลา');
const RUN={o:ORD,run:1,miss:0};
for(const [a,c] of [['a41','playLog'],['a41','pondCue']]){if(!AEV.includes(c))continue;await state({hr:12,ph:RUN},[...SRC,...AEV]);await open();await kx('a',a);await kx('c',c);await kx('voice');s=await S();ok(s.hr===13&&!s.clues.includes('deadVoice')&&s.last.text.length>30,`ประกาศ ${a}+${c} ผิด`)}
const ANN=await p.evaluate(()=>CASE.ANN.map(x=>x[0])),AOK=await p.evaluate(()=>CASE.AOK),GOK=await p.evaluate(()=>CASE.GOK);
for(const a of ANN.filter(x=>x!=='a41')){await state({hr:12,ph:RUN},[...SRC,...AEV]);await open();await kx('a',a);await kx('c','star41');await kx('voice');s=await S();ok(s.hr===13&&!s.clues.includes('deadVoice'),`ประกาศ ${a} ไม่ใช่ใบที่ขัดกัน`)}
for(const c of AOK){await state({hr:12,ph:RUN},[...SRC,c]);await open();await kx('a','a41');await kx('c',c);await kx('voice');s=await S();ok(s.hr===12&&s.clues.includes('deadVoice')&&!s.clues.includes('gap50'),'ประกาศเลข 41 + '+c+' ถูก')}
for(const [w,c] of [['pond','playLog'],['eua','playLog'],['riang','pondCue'],['boon','playLog'],['nuay','cicada']]){if(!GEV.includes(c))continue;await state({hr:12,ph:RUN},[...SRC,...GEV,'deadVoice']);await open();await kx('w',w);await kx('c',c);await kx('ok');s=await S();ok(s.hr===13&&!s.clues.includes('gap50')&&s.last.text.length>30,`วง ${w}+${c} ผิด: ${s.last.text.slice(0,60)}`)}
for(const c of GOK){await state({hr:12,ph:RUN},[...SRC,c,'deadVoice']);await open();await kx('w','nuay');await kx('c',c);await kx('ok');s=await S();ok(s.hr===12&&s.clues.includes('gap50'),'วงพี่นวย + '+c+' ถูก')}
await close();await open();ok(!await cnt('#sheet [data-a=kx]:not([disabled])'),'เสร็จแล้วอ่านอย่างเดียว');await close();
const opts=async(k,cl)=>{await state({hr:26},cl);return p.evaluate(k=>__opts(k),k)};
ok((await opts('said',['deadVoice'])).includes('tape')&&!(await opts('said',['nuayStage'])).includes('tape'),'ช่อง "เสียงบนเวที" ต้องรู้เรื่องเสียงอัดก่อน');ok(!(await opts('when',['euaSleep'])).includes('t1950')&&(await opts('when',['sriSaw'])).includes('t1950'),'ช่อง "ตอน" ต้องมีคนเห็นแกเดินกลับมา');
// ---------- 3 ของถูกเก็บตามเวลา โซ่ ----------
const list=q=>p.evaluate(q=>{document.querySelector('[data-tab=dorm]').click();return Object.fromEntries([...document.querySelectorAll(`[data-a=${q}]`)].map(b=>[b.dataset.id,[!b.disabled,b.innerText.replace(/\s+/g,' ')]]))},q);
const SK=await p.evaluate(()=>CASE.SINK),RP=await p.evaluate(()=>CASE.ROPE);let I,A;
for(const k of Object.keys(SK)){await state({hr:SK[k]-1},[]);I=await list('ins');ok(I[k]&&I[k][0],k+' ก่อนถูกเก็บยังดูได้');await state({hr:SK[k]},[]);I=await list('ins');ok(I[k]&&!I[k][0],k+' เก็บแล้วดูไม่ได้ '+(I[k]||[])[1])}
await state({hr:8,heat:RP,money:700},[]);I=await list('ins');A=await list('act');ok(!I.press[0]&&A.open&&A.open[0],'คนอยากกลับบ้านถึง '+RP+' โรงพิมพ์ถูกคล้องโซ่');await click('[data-a=act][data-id=open]');await adv();s=await S();I=await list('ins');ok(s.flags.open&&s.money===580&&I.press[0],'ผู้กองมดเปิดโซ่แล้วเข้าได้ เงิน '+s.money);
await state({hr:9,money:700},[]);A=await list('act');ok(A.jug&&A.jug[0],'แก้วล้างแล้วยังถามป้าแจ่มได้');await click('[data-a=act][data-id=jug]');await adv();s=await S();ok(s.clues.includes('jugSame'),'ได้เรื่องเหยือก');
await state({hr:15,money:700},[]);await list('act');await click('[data-a=act][data-id=bag]');await adv();s=await S();ok(s.clues.includes('hatDry')&&s.clues.includes('hatGold')&&s.hr===17,'ถุงขยะได้หมวก ใช้ครึ่งชั่วโมง');
await state({hr:22,money:700},['sequin']);await list('act');await click('[data-a=act][data-id=truck]');await adv();s=await S();ok(s.clues.includes('ribbon')&&s.money===600,'รถกระบะได้ริบบิ้น');
// ---------- 4 ไม่มีทางค้าง ----------
await state({hr:14,day:3,flags:{stop:'3',help:'3',song:'3',rice:'3'},money:700},[]);A=await list('act');ok(A.idle&&A.idle[0]&&!A.stop[0]&&!A.rice[0],'ทำครบทั้งรอบแล้วยังนั่งพักให้เวลาเดินได้');await click('[data-a=act][data-id=idle]');await adv();s=await S();ok(s.hr===15,'นั่งพักใช้สิบห้านาที');
await state({hr:14,flags:{},money:700},[]);A=await list('act');ok(!A.idle,'ยังมีอย่างอื่นให้ทำ ไม่ขึ้นปุ่มนั่งพัก');
await state({hr:9,flags:{signed:1}},[]);A=await list('act');ok(A.askback&&A.askback[0],'เซ็นใบรับโล่ไว้ ตามหาได้');
await state({hr:26},['pondCue','euaBreath']);A=await list('act');ok(A.tape&&A.hat,'สองฉากเล่าย้อนขึ้นเมื่อรู้เรื่องแล้ว');
for(const [id,at] of Object.entries(TM)){const calls={...CALLS};delete calls[id];for(const k in TM)if(TM[k]>at)delete calls[k];await state({hr:at-1,calls,cond:80,heat:10},['phTon']);await click('[data-tab=people]');await click('[data-a=talk][data-w=pond]');await click('[data-a=ans][data-k=g]');
  await p.evaluate(()=>{for(let i=0;i<8&&__game.S.phase!=='node';i++){const b=document.querySelector('[data-a=cont],[data-a=go],[data-a=callgo]');if(!b)break;b.click()}});s=await S();ok(s.node===id||s.calls[id],'นัด '+id+' มาตอนหน่วย '+at+' '+s.node)}
// ---------- 5 ความยุติธรรม ----------
const src=fs.readFileSync(path.join(__dirname,'..','case25.js'),'utf8'),lf=fs.readFileSync(path.join(__dirname,'..','life25.js'),'utf8');
const PUB=await p.evaluate(()=>JSON.stringify([CASE.intro,CASE.blurb,CASE.first,CASE.goal,CASE.words,CASE.accuseHint,CASE.hint.cards,CASE.gapHints,CASE.endHints,CASE.hintEnd,CASE.tags]));ok(!/เสียงอัด|เปิดเทป|อัดไว้ตอนซ้อม|พี่นวยไม่ได้อยู่/.test(PUB),'เกริ่น คำใบ้ แบบฟอร์ม ไม่บอกว่าเสียงบนเวทีเป็นเสียงอัด');
ok(!/เสียงอัด|ทุ่มห้าสิบ|หมวก|ใครหายไป|ไม่ได้ทำหรอก|บริสุทธิ์/.test(lf.split('\n').slice(5).join('\n')),'ไลน์กลุ่มไม่พูดเรื่องเสียงอัด เวลา หมวก และไม่รับรองใคร');
ok(!/รัตนดอน/.test(src+lf)&&!/บุญเรือน[^']{0,40}(ไม่เกี่ยว|บริสุทธิ์)/.test(src+lf),'ไม่มีนามสกุลและไม่รับรองคุณนาย');ok(!/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/u.test(src+lf),'ไม่มีอีโมจิ');ok(!/ซีซั่นหน้า|ตอนหน้า|ตอนต่อไป/.test(src+lf),'ไม่สัญญาตอนต่อไป');
const ORPH=await p.evaluate(()=>{const got=new Set(['deadVoice','gap50']),src=[];const add=o=>{if(!o)return;const c=o.clue;(Array.isArray(c)?c:c?[c]:[]).forEach(x=>got.add(x))};CASE.PLACES.forEach(q=>q.steps.forEach(x=>{const r=Array.isArray(x)?x:x.r;r[0].forEach(c=>got.add(c));add(r[2])}));Object.values(CASE.T).forEach(a=>a.forEach(q=>{['g','p','t'].forEach(k=>q[k]&&add(q[k][2]))}));
  const S={clues:Object.keys(CASE.C),flags:{},mgs:{},money:999,cond:50,heat:20,hr:10,day:2,sub:{}};Object.values(CASE.N).forEach(f=>f(S).choices.forEach(c=>{const r=typeof c.r==='function'?c.r(S):c.r;add(r[1])}));CASE.acts.forEach(a=>{if(a.r)add(a.r(S)[1])});return Object.keys(CASE.C).filter(c=>!got.has(c))});ok(!ORPH.length,'ทุกหลักฐานมีที่มา '+ORPH);
// ---------- 6 หน้าจอ ----------
for(const w of [320,360,420]){await p.setViewportSize({width:w,height:780});for(const [t,set,cl] of [['play',{hr:14,heat:40,flags:{signed:1}},SRC],['party',{hr:14},SRC],['gap',{hr:14,ph:RUN},[...SRC,...AEV,...GEV]],['past',{hr:26,node:'pc1',phase:'node',after:'play'},'all'],['pa3',{hr:34,node:'pa3',phase:'node',after:'play'},'all']]){await state(set,cl);if(t==='party'||t==='gap')await open();
  const o=await p.evaluate(()=>({x:document.documentElement.scrollWidth>innerWidth+1,s:[...document.querySelectorAll('#sheet button,#main button')].filter(b=>b.offsetParent&&b.getBoundingClientRect().height<40).map(b=>b.innerText.trim().slice(0,20)).filter(t=>t!=='ปิด')}));ok(!o.x&&!o.s.length,`จอ ${w} ${t} ไม่ล้น ${o.s}`);if(SH)await p.screenshot({path:`${SH}/s25_${t}_${w}.png`})}}
console.log('ข้อ',n,'ไม่ผ่าน',bad,'errors:',errs.length?errs:'none');await b.close();process.exit(bad||errs.length?1:0)})();
