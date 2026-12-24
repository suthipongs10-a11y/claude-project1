// node tests/s26.js [โฟลเดอร์ภาพ]  กลไกของซีซั่น 5 ตอน 2: ห้องที่อยู่หลังเสียง (คำตอบเดียว ขีดห้อง เซฟ คนที่ไม่เคยได้ยินเสียง) ที่ที่ปิดตามเวลา กุญแจชุมสาย กริ่งกับสายเก่า มินิเกมดึงสาย
// ทางออกเมื่อทำครบทุกอย่าง สายตามเวลา ความยุติธรรมของเงื่อน และไม่ล้นจอ 320 360 420
const H=require('./h11'),{TRUE}=require('./lib'),fs=require('fs'),path=require('path'),SH=process.argv[2]||'';
(async()=>{const {b,p,boot,S,click,adv,errs}=await H('?nostat=1&norand=1&nomg=1',360,'s26');
let bad=0,n=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FAIL',m)}else console.log('ok  ',m)};
const TM={c_ring:5,c_test:11,c_dark:17,c_real:25,c_meet:31},CALLS=Object.fromEntries(Object.entries(TM).map(([k,v])=>[k,{t:v}]));
const state=async(set={},clues=[])=>{await boot();await adv();await p.evaluate(([s,c,calls])=>{const S=__game.S;Object.assign(S,{phase:'play',node:null,tab:'dorm',calls:JSON.parse(JSON.stringify(calls))},s);S.day=Math.min(6,Math.floor(S.hr/6)+1);S.flags={...(s.flags||{})};S.clues=c==='all'?Object.keys(CASE.C):c.slice();
  if(!('ln' in s))delete S.ln;localStorage.setItem(CASE.save,JSON.stringify(S))},[set,clues,set.calls||CALLS]);await p.reload();await p.evaluate(()=>{window.__noTut=1})};
const txt=sel=>p.evaluate(sel=>(document.querySelector(sel)?.innerText||'').replace(/\s+/g,' '),sel),cnt=sel=>p.locator(sel).count();
const open=async()=>{await click('[data-tab=dorm]');await click('[data-a=sheet][data-s=sound]')},close=()=>p.evaluate(()=>document.querySelector('#sheet [data-a=close]')?.click());
const kx=async(k,v)=>click(`#sheet [data-a=kx][data-k=${k}]`+(v!=null?`[data-v="${v}"]`:''));

await boot();const Q4=['pumpHum','zincRain','liftFour','tapWall'];let s;
// ---------- 1 เหลือห้องเดียวเสมอ ----------
const sol=await p.evaluate(()=>{const o=[];for(let m=1;m<16;m++){const L=CASE.SND.filter((_,i)=>m>>i&1);o.push([L.length,CASE.ROOMS.filter(r=>L.every(([c])=>CASE.HEAR[c](r)))])}return o});
ok(sol.filter(x=>x[0]>=3).every(x=>x[1].length===1&&x[1][0]===404),'รู้สามในสี่เสียงขึ้นไปเหลือห้อง 404 ห้องเดียว');ok(sol.filter(x=>x[0]<=2).every(x=>x[1].includes(404)&&(x[0]>1||x[1].length>1)),'เสียงเดียวยังตอบไม่ได้');
// ---------- 2 แผ่นผังตึก ----------
await state({hr:8},Q4.slice(0,2));ok(!await cnt('[data-a=sheet][data-s=sound]'),'รู้สองเสียง ยังไม่มีแผ่น');
await state({hr:8},Q4.slice(0,3));await open();ok(await cnt('#sheet [data-k=room]')===20&&await p.evaluate(()=>document.querySelector('#sheet [data-k=run]').disabled),'รู้สามเสียง เห็นยี่สิบห้อง ยังยืนยันไม่ได้');
await kx('room',303);await kx('cross');s=await S();ok(s.ln.x.join()==='303'&&s.hr===8,'ขีดห้องออกไม่ใช้เวลา');await p.reload();await p.evaluate(()=>{window.__noTut=1});await open();s=await S();ok(s.ln.x.join()==='303','โหลดหน้าใหม่ รอยขีดยังอยู่');
await kx('room',401);await kx('run');s=await S();ok(s.hr===9&&s.ln.miss===1&&s.ln.x.includes(401)&&/401/.test(s.last.text),'ห้องผิด เสียสิบนาที บอกว่าขาดเสียงไหน '+s.last.text.slice(0,80));
for(const r of [204,403,504,104]){await state({hr:9},Q4);await open();await kx('room',r);await kx('run');s=await S();ok(s.hr===10&&!s.clues.includes('roomFour'),'ห้อง '+r+' ผิด '+s.ln.msg)}
await state({hr:9},Q4);await open();await kx('room',404);await kx('run');s=await S();ok(s.hr===9&&s.clues.includes('roomFour')&&!s.clues.includes('voiceless'),'ห้อง 404 ถูก ไม่เสียเวลา');
const VEV=await p.evaluate(()=>CASE.VEV),VOK=await p.evaluate(()=>CASE.VOK),WHO=await p.evaluate(()=>CASE.WHO.map(x=>x[0]));
for(const w of WHO.filter(x=>x!=='tas')){await state({hr:12,ln:{b:404,x:[],miss:0}},[...Q4,'roomFour',...VEV]);await open();await kx('w',w);await kx('c','key404');await kx('ok');s=await S();ok(s.hr===13&&!s.clues.includes('voiceless')&&s.last.text.length>25,`${w} มีเสียง: ${s.last.text.slice(0,50)}`)}
for(const c of VEV.filter(c=>!VOK.includes(c))){await state({hr:12,ln:{b:404,x:[],miss:0}},[...Q4,'roomFour',...VEV]);await open();await kx('w','tas');await kx('c',c);await kx('ok');s=await S();ok(s.hr===13&&!s.clues.includes('voiceless'),`พี่ทัศน์ + ${c} ยังไม่พอ`)}
for(const c of VOK){await state({hr:12,ln:{b:404,x:[],miss:0}},[...Q4,'roomFour',c]);await open();await kx('w','tas');await kx('c',c);await kx('ok');s=await S();ok(s.hr===12&&s.clues.includes('voiceless'),`พี่ทัศน์ + ${c} ถูก`)}
await close();await open();ok(!await cnt('#sheet [data-a=kx]:not([disabled])'),'เสร็จแล้วอ่านอย่างเดียว');await close();
const opts=async(k,cl)=>{await state({hr:26},cl);return p.evaluate(k=>__opts(k),k)};
ok((await opts('where',['roomFour'])).includes('r404')&&!(await opts('where',['paper3'])).includes('r404'),'ช่อง "โทรจาก" ต้องรู้ห้องก่อน');ok((await opts('num',['photoNum'])).includes('one7')&&!(await opts('num',['paper3'])).includes('one7'),'ช่อง "เบอร์" ต้องขยายรูปก่อน');
// ---------- 3 ที่ที่ปิดตามเวลา กุญแจ กริ่ง ----------
const list=q=>p.evaluate(q=>{document.querySelector('[data-tab=dorm]').click();return Object.fromEntries([...document.querySelectorAll(`[data-a=${q}]`)].map(b=>[b.dataset.id,[!b.disabled,b.innerText.replace(/\s+/g,' ')]]))},q);
const SK=await p.evaluate(()=>CASE.SINK),RP=await p.evaluate(()=>CASE.ROPE),CUT=await p.evaluate(()=>CASE.CUT);let I,A;
for(const k of Object.keys(SK)){await state({hr:SK[k]-1},['roomFour']);I=await list('ins');ok(I[k]&&I[k][0],k+' ก่อนปิดยังดูได้');await state({hr:SK[k]},['roomFour']);I=await list('ins');ok(I[k]&&!I[k][0],k+' ปิดแล้วดูไม่ได้ '+(I[k]||[])[1])}
await state({hr:8},[]);I=await list('ins');ok(!I.r404[0]&&!/เสียง|404 มี/.test(I.r404[1]),'ห้องปิดซ่อมยังเข้าไม่ได้ และไม่บอกเหตุ '+I.r404[1]);
await state({hr:8,heat:RP,money:700},[]);I=await list('ins');A=await list('act');ok(!I.exch[0]&&A.open&&A.open[0],'รู้ตัวถึง '+RP+' กุญแจชุมสายหาย');await click('[data-a=act][data-id=open]');await adv();s=await S();I=await list('ins');ok(s.flags.open&&s.money===580&&I.exch[0],'ช่างมาไขแล้วเข้าได้ เงิน '+s.money);
await state({hr:CUT,flags:{open:1}},[]);I=await list('ins');A=await list('act');ok(!I.exch[0]&&A.song&&!A.song[0],'ตีห้าครึ่งชุมสายปิด โทรหาเสียงที่สามไม่ได้');
await state({hr:9},[]);await list('act');await click('[data-a=act][data-id=pics]');await adv();s=await S();ok(['buttset','congee','grateUp','fiberRope'].every(c=>s.clues.includes(c))&&s.hr===11,'รูปของลุงปั้นแทนก้นช่องได้');
await state({hr:17,money:700},[]);await list('act');await click('[data-a=act][data-id=roofkey]');await adv();s=await S();ok(s.clues.includes('pumpHum')&&[600,560].includes(s.money),'ยืมกุญแจดาดฟ้าได้ เงิน '+s.money);/* 560 = ช่วงนี้มีเรื่องร้องเรียนในไลน์ที่ adv() กดไกล่เกลี่ย 40 บาท */
await state({hr:30},['roomFour']);await list('act');await click('[data-a=act][data-id=trash]');await adv();s=await S();ok(s.clues.includes('nest404')&&s.clues.includes('hotPhone'),'ถุงขยะแทนห้อง 404 ได้');
await state({hr:20},['photoNum']);await list('act');await click('[data-a=act][data-id=callreal]');await adv();s=await S();ok(s.flags.real&&s.clues.includes('tick15'),'โทรกลับเบอร์จริงได้');
const f1=async(hr,cl)=>{await state({hr,node:'f1',phase:'node',after:'play'},cl);return p.evaluate(()=>[...document.querySelectorAll('[data-a=pick]')].map(b=>!b.disabled))};
ok((await f1(30,['bellPanel']))[0],'กดกริ่งได้ก่อนสายถูกปิด');ok(!(await f1(33,['bellPanel']))[0],'หลังตีห้าครึ่งกดกริ่งไม่ช่วยแล้ว');let F=await f1(34,[]);ok(F.length===4&&F[2]&&F[3],'ไม่มีอะไรเลยยังไปต่อหรือถอยกลับได้');F=await f1(34,['photoNum']);ok(F.length===3&&F[1],'มีรูปขยาย ไม่ขึ้นทางพูดเปล่า');
for(const rl of [0,1]){await state({hr:25,node:'c_real',phase:'node',after:'play',flags:rl?{real:1}:{}},[]);ok((await txt('#main')).includes(rl?'รับก่อนกริ่งครั้งที่สอง':'ไม่เคยมีใครฟังเบอร์นี้'),'สายตีสี่ '+(rl?'รู้จักแล้ว':'ยังไม่รู้จัก'))}
// ---------- 4 ไม่มีทางค้าง ----------
await state({hr:14,day:3,flags:{stop:'3',help:'3',song:'3',rice:'3'},money:700},[]);A=await list('act');ok(A.idle&&A.idle[0]&&!A.stop[0]&&!A.rice[0],'ทำครบทั้งรอบแล้วยังนั่งพักให้เวลาเดินได้');await click('[data-a=act][data-id=idle]');await adv();s=await S();ok(s.hr===15,'นั่งพักใช้สิบนาที');
await state({hr:34,day:6,flags:{stop:'6',help:'6',rice:'6'},money:700},[]);A=await list('act');ok(A.idle&&A.idle[0],'หลังสายปิดยังมีปุ่มนั่งพัก');await state({hr:14,flags:{},money:700},[]);A=await list('act');ok(!A.idle,'ยังมีอย่างอื่นให้ทำ ไม่ขึ้นปุ่มนั่งพัก');
await state({hr:26},['basSaw']);A=await list('act');ok(A.tape&&A.hat,'สองฉากเล่าย้อนขึ้นเมื่อรู้เรื่องแล้ว');
for(const [id,at] of Object.entries(TM)){const calls={...CALLS};delete calls[id];for(const k in TM)if(TM[k]>at)delete calls[k];await state({hr:at-1,calls,cond:80,heat:10},[]);await click('[data-tab=people]');await click('[data-a=talk][data-w=pamaew]');await click('[data-a=ans][data-k=g]');
  await p.evaluate(()=>{for(let i=0;i<8&&__game.S.phase!=='node';i++){const b=document.querySelector('[data-a=cont],[data-a=go],[data-a=callgo]');if(!b)break;b.click()}});s=await S();ok(s.node===id||s.calls[id],'นัด '+id+' มาตอนหน่วย '+at+' '+s.node)}
// ---------- 5 ความยุติธรรม ----------
const src=fs.readFileSync(path.join(__dirname,'..','case26.js'),'utf8'),lp=path.join(__dirname,'..','life26.js'),lf=fs.existsSync(lp)?fs.readFileSync(lp,'utf8'):'';
const PUB=await p.evaluate(()=>JSON.stringify([CASE.intro,CASE.blurb,CASE.first,CASE.goal,CASE.words,CASE.accuseHint,CASE.hint.cards,CASE.gapHints,CASE.endHints,CASE.hintEnd,CASE.tags]));ok(!/ไม่พูด|ไม่เคยได้ยินเสียง|ห้อง 404 มี|เติมขีด/.test(PUB.replace('ไพ่นักบวชหญิง ไม่พูด','')),'เกริ่น คำใบ้ แบบฟอร์ม ไม่บอกว่าใครไม่เคยพูด');
// ทุกคำตอบของพี่ทัศน์ก่อนฉาก f2 เป็นโน้ต ไม่มีบรรทัดไหนบอกว่าเขาพูด
const TS=await p.evaluate(()=>JSON.stringify(CASE.T.tas));ok(!/เขา(พูด(?!ไม่)|บอกว่า|ว่า[ “]|ถาม|ตอบว่า|กระซิบ|หัวเราะ)|พี่ทัศน์(พูด|บอก|ว่า)/.test(TS)&&/โน้ต|เขียน/.test(TS),'บทของพี่ทัศน์เป็นตัวหนังสือทั้งหมด');
const CL=lf.split('\n').slice(5).join('\n');ok(!/404|ไม่เคยพูด|ไม่เคยได้ยินเสียง|23:14|ตะแกรง|บันไดพับ|บริสุทธิ์|ไม่ได้ทำหรอก|ถนนเก่า/.test(CL),'ไลน์กลุ่มไม่พูดเรื่องห้อง เสียง ตะแกรง ถนน และไม่รับรองใคร');
ok(!/รัตนดอน|บุญเรือน/.test(src+lf),'ไม่เอ่ยชื่อที่ยังไม่ถึงตอน');ok(!/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/u.test(src+lf),'ไม่มีอีโมจิ');ok(!/ซีซั่นหน้า|ตอนหน้า|ตอนต่อไป/.test(src+lf),'ไม่สัญญาตอนต่อไป');
const ORPH=await p.evaluate(()=>{const got=new Set(['roomFour','voiceless']),src=[];const add=o=>{if(!o)return;const c=o.clue;(Array.isArray(c)?c:c?[c]:[]).forEach(x=>got.add(x))};CASE.PLACES.forEach(q=>q.steps.forEach(x=>{const r=Array.isArray(x)?x:x.r;r[0].forEach(c=>got.add(c));add(r[2])}));Object.values(CASE.T).forEach(a=>a.forEach(q=>{['g','p','t'].forEach(k=>q[k]&&add(q[k][2]))}));
  const S={clues:Object.keys(CASE.C),flags:{},mgs:{},money:999,cond:50,heat:20,hr:10,day:2,sub:{}};Object.values(CASE.N).forEach(f=>f(S).choices.forEach(c=>{const r=typeof c.r==='function'?c.r(S):c.r;add(r[1])}));CASE.acts.forEach(a=>{if(a.r)add(a.r(S)[1])});return Object.keys(CASE.C).filter(c=>!got.has(c))});ok(!ORPH.length,'ทุกหลักฐานมีที่มา '+ORPH);
// ---------- 6 มินิเกมดึงสาย ----------
await boot();for(let sd=1;sd<=40;sd++){const r=await p.evaluate(sd=>{const box=document.createElement('div');document.body.append(box);const c=MG.TYPES.wire(box,{type:'wire',id:'x',title:'t',intro:'',risk:'',skip:{l:'ข้าม',c:''},win:{c:''},fail:{c:''},seed:sd*977,lvl:sd%3,cfg:{n:9,time:75,miss:3}},{sfx(){},scene(){},done(){},scroll(){}});const a=c.state();c.solve(true);const z=c.state();c.stop&&c.stop();box.remove();return {a,z:z.over,m:z.miss,g:z.gone.length}},sd).catch(e=>({err:e.message.slice(0,200)}));
  if(r.err||r.a.above.length<3||r.a.need<4||!r.z||r.m){ok(false,'ก้อนสาย '+sd+' '+JSON.stringify(r).slice(0,260));break}if(sd===40)ok(true,'ก้อนสายสี่สิบแบบแก้ได้ทุกแบบ และต้องดึงออกก่อนอย่างน้อยสี่เส้น')}
// ---------- 7 หน้าจอ ----------
for(const w of [320,360,420]){await p.setViewportSize({width:w,height:780});for(const [t,set,cl] of [['play',{hr:14,heat:62},Q4],['sound',{hr:14,ln:{b:402,x:[501,502],miss:0}},Q4],['who',{hr:14,ln:{b:404,x:[],miss:0}},[...Q4,'roomFour',...VEV]],['past',{hr:26,node:'pb1',phase:'node',after:'play'},'all'],['pa2',{hr:31,node:'pa2',phase:'node',after:'play'},'all']]){await state(set,cl);if(t==='sound'||t==='who')await open();
  const o=await p.evaluate(()=>({x:document.documentElement.scrollWidth>innerWidth+1,s:[...document.querySelectorAll('#sheet button,#main button')].filter(b=>b.offsetParent&&b.getBoundingClientRect().height<40).map(b=>b.innerText.trim().slice(0,20)).filter(t=>t!=='ปิด')}));ok(!o.x&&!o.s.length,`จอ ${w} ${t} ไม่ล้น ${o.s}`);if(SH)await p.screenshot({path:`${SH}/s26_${t}_${w}.png`,fullPage:t==='sound'||t==='who'})}}
console.log('ข้อ',n,'ไม่ผ่าน',bad,'errors:',errs.length?errs:'none');await b.close();process.exit(bad||errs.length?1:0)})();
