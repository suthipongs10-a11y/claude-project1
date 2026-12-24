// node tests/s28.js [โฟลเดอร์ภาพ]  กลไกของซีซั่น 5 ตอน 4: โต๊ะหน้าร้านสามส่วน ที่ปิดตามเวลา กุญแจห้องโอ๊ต ทางสำรอง คำถามในฉากจบ
// ทางออกเมื่อทำครบทุกอย่าง สายตามเวลา ความยุติธรรมของเงื่อน (คุณนายไม่พูดเท็จ ไม่มีบทใดชี้คนเอาทองก่อนฉาก f1) มินิเกมตวงน้ำ และไม่ล้นจอ
const H=require('./h11'),{TRUE}=require('./lib'),fs=require('fs'),path=require('path'),SH=process.argv[2]||'';
(async()=>{const {b,p,boot,S,click,adv,errs}=await H('?nostat=1&norand=1&nomg=1',360,'s28');
let bad=0,n=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FAIL',m)}else console.log('ok  ',m)};
const TM={c_line:5,c_price:12,c_call:17,c_run:21,c_door:29},CALLS=Object.fromEntries(Object.entries(TM).map(([k,v])=>[k,{t:v}]));
const state=async(set={},clues=[])=>{await boot();await adv();await p.evaluate(([s,c,calls])=>{const S=__game.S;Object.assign(S,{phase:'play',node:null,tab:'dorm',calls:JSON.parse(JSON.stringify(calls))},s);S.day=Math.min(6,Math.floor(S.hr/6)+1);S.flags={...(s.flags||{})};S.clues=c==='all'?Object.keys(CASE.C):c.slice();
  if(!('gt' in s))delete S.gt;localStorage.setItem(CASE.save,JSON.stringify(S))},[set,clues,set.calls||CALLS]);await p.reload();await p.evaluate(()=>{window.__noTut=1})};
const txt=sel=>p.evaluate(sel=>(document.querySelector(sel)?.innerText||'').replace(/\s+/g,' '),sel),cnt=sel=>p.locator(sel).count();
const open=async()=>{await click('[data-tab=dorm]');await click('[data-a=sheet][data-s=count]')},close=()=>p.evaluate(()=>document.querySelector('#sheet [data-a=close]')?.click());
const kx=async(k,v)=>click(`#sheet [data-a=kx][data-k=${k}]`+(v!=null?`[data-v="${v}"]`:''));
const list=q=>p.evaluate(q=>{document.querySelector('[data-tab=dorm]').click();return Object.fromEntries([...document.querySelectorAll(`[data-a=${q}]`)].map(b=>[b.dataset.id,[!b.disabled,b.innerText.replace(/\s+/g,' ')]]))},q);
const can=k=>p.evaluate(k=>{const b=document.querySelector(`#sheet [data-k=${k}]`);return !!b&&!b.disabled},k);
await boot();let s,I,A;const M3=['potBook','slips','boxGram'],H3=['lot2000','shelfBow','thickCover'],C5=['queueCard','mukTray','trayIn','sortHouse','myBook'];
// ---------- 1 ทองเดินไปทางไหน ----------
await state({hr:4},['box412']);ok(!await cnt('[data-a=sheet][data-s=count]'),'ยังไม่มีของ ยังไม่มีแผ่นโต๊ะหน้าร้าน');
const G=await p.evaluate(()=>({m:CASE.MELT,s:CASE.SLP,g:CASE.G1,b:CASE.BX}));ok(G.m.reduce((a,x)=>a+x[2],0)===412&&G.m.slice(0,4).every(x=>Math.round(x[2]*G.g+G.b)===+x[3])&&G.m[4][3]==='','ห้ารอบรวม 412 กล่อง น้ำหนักสี่ใบลงตัวจริง รอบสุดท้ายไม่มีใบ');
ok(G.s.filter(w=>!G.m.some(x=>x[3]===w)).every(w=>G.m.every(x=>Math.abs(x[2]*G.g+G.b-w)>8))&&Math.abs(80*G.g+G.b-388)<.6,'ใบหลอกไม่ใกล้รอบไหน · รอบสองกับรอบห้าหลอมเท่ากัน แต่มีใบเดียว');
await state({hr:4},M3.slice(0,2));await open();ok(!await can('chkM'),'ของไม่ครบสามชิ้น ยังคิดไม่ได้');
const put=async m=>{for(const [k,w] of m){await kx('r',k);await kx('w',w)}},R5=[['r1','449'],['r2','388'],['r3','358'],['r4','403'],['r5','']];
await state({hr:4},M3);await open();await put(R5.slice(0,4));ok(!await can('chkM'),'ต้องบอกให้ครบห้ารอบ');
for(const [nm,m] of [['ใบหลอก',[['r1','512'],...R5.slice(1)]],['รอบห้าแย่งใบ',[R5[0],['r2',''],R5[2],R5[3],['r5','388']]],['สลับ',[['r1','403'],['r4','449'],R5[1],R5[2],R5[4]]]]){await state({hr:4},M3);await open();await put(m);await kx('chkM');s=await S();ok(s.hr===5&&s.gt.miss===1&&!s.clues.includes('lastBar')&&s.gt.msg,'จับคู่ผิด ('+nm+') เสียสิบห้านาที: '+s.gt.msg)}
await state({hr:4},M3);await open();await put(R5);await kx('chkM');s=await S();ok(s.hr===4&&s.clues.includes('lastBar'),'จับคู่ถูกครบ ไม่เสียเวลา');
// ---------- 2 ที่ซ่อน ----------
await state({hr:12},[...H3.slice(0,2),'queueCard']);await open();ok(!await cnt('#sheet [data-k=h]'),'ของไม่ครบ ยังไม่มีที่ให้เลือก');
const HD=await p.evaluate(()=>CASE.HID);ok(HD.filter(x=>!x[2]).length===1&&HD.length===8,'แปดที่ ถูกที่เดียว ข้อผิดทุกข้อบอกเหตุผล');
for(const q of HD){await state({hr:12},[...H3]);await open();await kx('h',q[0]);await kx('chkH');s=await S();ok(!q[2]?s.hr===12&&s.clues.includes('inBooks'):s.hr===13&&!s.clues.includes('inBooks')&&s.gt.msg.includes(q[2]),'ที่ซ่อน '+q[1])}
await state({hr:12},H3);I=await list('ins');await state({hr:12},['cert',...H3,'sriBox']);ok(/ยังไม่ได้|ต้องรู้ก่อน|เปิดสมุด/.test((await p.evaluate(()=>JSON.stringify(CASE.PLACES.find(x=>x.id==='shelf').steps[2].hint)))),'สมุดของตัวเองต้องรู้ที่ซ่อนก่อนถึงเปิด');
// ---------- 3 ทางเดินของกระดาษแผ่นเดียว ----------
const cp=async m=>{for(const [k,c] of m){await kx('l',k);await kx('c',c)}},R=C5.map((c,i)=>['l'+(i+1),c]);
await state({hr:20},C5.slice(0,4));await open();await cp(R.slice(0,4));ok(!await can('chkC'),'ยังไม่เปิดสมุด ทางเดินยังไม่ครบ ตรวจไม่ได้');
const DC=await p.evaluate(()=>CASE.CDS.filter(c=>c[2]).map(c=>c[0]));for(const d of DC){await state({hr:20},[...C5,...DC]);await open();await cp([...R.slice(0,4),['l5',d]]);await kx('chkC');s=await S();ok(s.hr===21&&!s.clues.includes('custody')&&s.gt.msg&&Object.keys(s.gt.c).length===4,'ของหลอก '+d+' เสียเวลา ช่วงที่ถูกค้างไว้')}
await state({hr:20},[...C5,...DC]);await open();await cp(R);await kx('chkC');s=await S();ok(s.hr===20&&s.clues.includes('custody'),'ครบห้าช่วง ผ่าน');
await state({hr:24},[...M3,...H3,...C5,'lastBar','inBooks','custody']);await open();ok(!await cnt('#sheet [data-a=kx]:not([disabled])'),'เสร็จแล้วอ่านอย่างเดียว');await close();
// ---------- 4 ที่ที่ปิดตามเวลา กุญแจ ทางสำรอง ----------
const SK=await p.evaluate(()=>CASE.SINK),RP=await p.evaluate(()=>CASE.ROPE);
for(const k of Object.keys(SK)){await state({hr:SK[k]-1},[]);I=await list('ins');ok(I[k]&&I[k][0],k+' ก่อนปิดยังดูได้');await state({hr:SK[k]},[]);I=await list('ins');ok(I[k]&&!I[k][0],k+' ปิดแล้วดูไม่ได้')}
await state({hr:8,heat:RP},[]);I=await list('ins');A=await list('act');ok(!I.room[0]&&A.open&&A.open[0],'รู้ตัวถึง '+RP+' ห้องโอ๊ตล็อก มีกุญแจสำรอง');await click('[data-a=act][data-id=open]');await adv();I=await list('ins');ok(I.room[0],'ได้กุญแจแล้วเปิดได้ แม้รู้ตัวยังสูง');
for(const [id,hr,cl] of [['trash',14,['slips','boxGram','destAddr']],['oldkey',19,['potWarm','potBook','gasBill','rouge']],['plug',26,['phones3','graphLoop','chatMore','loanSign']]]){await state({hr},[]);await list('act');await click(`[data-a=act][data-id=${id}]`);await adv();s=await S();ok(cl.every(c=>s.clues.includes(c))&&s.hr===hr+2,'ทางสำรอง '+id+' ใช้ครึ่งชั่วโมง')}
await state({hr:9},[]);await list('act');await click('[data-a=act][data-id=sign]');await adv();s=await S();ok(s.clues.includes('queueCard')&&s.hr===10,'ไม่ได้เซ็นให้จบตอนแรก ตามหาแผ่นเดิมได้');
// ---------- 5 ฉากจบ ----------
const pick=async(node,cl,fl={})=>{await state({hr:28,node,phase:'node',after:'play',flags:fl},cl);return p.evaluate(()=>[...document.querySelectorAll('[data-a=pick]')].map(b=>[!b.disabled,b.innerText]))};
let o=await pick('f1',[]);ok(o.length===3&&!o[0][0]&&o[1][0],'ไม่มีของเลยก็ยังไปต่อได้');o=await pick('f1',['oteSaid'],{called:1});ok(o.length===3&&o[0][0]&&o[1][0],'โอ๊ตโทรเองแล้ว รอให้เขาเล่าเองได้');
o=await pick('f2',[]);ok(!o[3][0]&&o.length===5&&o[4][0],'ไม่มีแผ่นที่รู้ครบ วางไม่ได้ แต่มีทางไปต่อ');o=await pick('f2',['custody'],{q_g:1,q_t:1,q_c:1});ok(o[3][0]&&o.length===4&&!o[0][0],'ถามครบสามข้อแล้วยังเหลือทางที่ใช้ได้');
o=await pick('f4',['custody'],{told:1});ok(o.length===3&&o.every(x=>x[0])&&!/ดีที่สุด|ถูกต้อง|แนะนำ/.test(o.map(x=>x[1]).join(' ')),'คำถามของเธอมีสามคำตอบ กดได้ทุกข้อ ไม่บอกว่าข้อไหนถูก');
// ---------- 6 ไม่มีทางค้าง สายตามเวลา ----------
await state({hr:14,day:3,flags:{chairs:'3',help:'3',song:'3',rice:'3'},money:700},[]);A=await list('act');ok(A.idle&&A.idle[0]&&!A.chairs[0],'ทำครบทั้งรอบแล้วยังมีปุ่มให้เวลาเดิน');
await state({hr:14,day:3,flags:{chairs:'3',help:'3',song:'3'},money:40},[]);A=await list('act');ok(A.idle&&A.idle[0],'เงินหมดก็ยังไม่ค้าง');
for(const [id,at] of Object.entries(TM)){const calls={...CALLS};delete calls[id];for(const k in TM)if(TM[k]>at)delete calls[k];await state({hr:at-1,calls,cond:80,heat:10},[]);await click('[data-tab=people]');await click('[data-a=talk][data-w=sri]');await click('[data-a=ans][data-k=g]');
  await p.evaluate(()=>{for(let i=0;i<8&&__game.S.phase!=='node';i++){const b=document.querySelector('[data-a=cont],[data-a=go],[data-a=callgo]');if(!b)break;b.click()}});s=await S();ok(s.node===id||s.calls[id],'นัด '+id+' มาตอนหน่วย '+at+' '+s.node)}
// ---------- 7 ความยุติธรรม ----------
const src=fs.readFileSync(path.join(__dirname,'..','case28.js'),'utf8'),lp=path.join(__dirname,'..','life28.js'),lf=fs.existsSync(lp)?fs.readFileSync(lp,'utf8'):'';
const PUB=await p.evaluate(()=>JSON.stringify([CASE.intro,CASE.blurb,CASE.first,CASE.goal,CASE.words,CASE.accuseHint,CASE.gapHints,CASE.hintEnd,CASE.tags,CASE.ach.map(a=>[a.t,a.d]),CASE.actsTitle,CASE.emptyFile])),PB=PUB.match(/.{0,30}(โอ๊ต(หลอม|เอาทอง|ถูกหลอก)|คุณนาย(ใส่|เอา)|หลานคุณนาย|กำไล|ใต้ปก|รัตนดอน|พี่ปลื้ม).{0,20}/);ok(!PB,'ข้อความที่เห็นก่อนไขคดีไม่บอกว่าใครทำอะไร '+(PB||[''])[0]);
const BT=await p.evaluate(()=>JSON.stringify([CASE.T.boon,CASE.C.boonLead,CASE.N.f2(__game.S),CASE.N.f4(__game.S),CASE.N.c_door(__game.S)]));ok(!/ฉันไม่(รู้เรื่อง|เกี่ยว|เคยเห็น|ได้เก็บ|ได้ขาย|ได้ใส่|เคยขาย|เคยเก็บ|ได้ทำ)/.test(BT),'คุณนายไม่ปฏิเสธสิ่งที่เธอทำ');
ok(!/(คุณนาย(บุญเรือน)?|โอ๊ต)(บริสุทธิ์|ไม่เกี่ยว|น่าสงสัย)/.test(src+lf),'ไม่มีใครบอกว่าใครบริสุทธิ์หรือน่าสงสัย');
const CL=lf.split('\n').slice(6).join('\n'),CB=/กำไล|ปกสมุด|ใต้ปก|ชั้นสมุด|ปล่อง|เบ้า|แก๊ส|พี่ปลื้ม|กราฟ|ลงทุน|หลอม|ผงแดง|ตู้เซฟ|หกโมงเช้า|คนซื้อ|รัตนดอน|บริสุทธิ์/,CM=CL.match(new RegExp('.{0,24}('+CB.source+').{0,24}'));ok(!CM,'ไลน์ไม่ใบ้ '+(CM||[''])[0]);
ok(!/อำไพ|พี่ธาม|พี่จ้อย|รัตนดอน/.test(src+lf),'ไม่เอ่ยคนร้ายของตอนอื่น');ok(!/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/u.test(src+lf),'ไม่มีอีโมจิ');
// ไม่มีใครทักกำไลที่หายไปนอกจากของที่ผู้เล่นเจอเองกับตอนจบ
ok(await p.evaluate(()=>!/กำไล/.test(JSON.stringify([CASE.T,CASE.chat&&CASE.chat.lines.map(l=>[l.t,l.m]),CASE.acts.map(a=>[a.l,a.s])]))),'ไม่มีใครทักกำไล');
const ORPH=await p.evaluate(()=>{const got=new Set(['lastBar','inBooks','custody','box412']),lie=new Set();const add=(o,g=got)=>{if(!o)return;const c=o.clue;(Array.isArray(c)?c:c?[c]:[]).forEach(x=>g.add(x))};CASE.PLACES.forEach(q=>q.steps.forEach(x=>{const r=Array.isArray(x)?x:x.r;r[0].forEach(c=>got.add(c));add(r[2])}));Object.values(CASE.T).forEach(a=>a.forEach(q=>{['g','p'].forEach(k=>q[k]&&add(q[k][2]))}));
  const S={clues:Object.keys(CASE.C),flags:{},mgs:{},money:999,cond:50,heat:20,hr:10,day:2,sub:{}};Object.values(CASE.N).forEach(f=>f(S).choices.forEach(c=>{const r=typeof c.r==='function'?c.r(S):c.r;add(r[1])}));CASE.acts.forEach(a=>{if(a.r)add(a.r(S)[1])});return Object.keys(CASE.C).filter(c=>!got.has(c))});ok(!ORPH.length,'ทุกหลักฐานมีที่มาที่ไม่พึ่งการจับโกหก '+ORPH);
ok(await p.evaluate(()=>CASE.cnt({clues:Object.keys(CASE.C)},'boss')>=CASE.need.boss+8&&CASE.cnt({clues:Object.keys(CASE.C)},'hand')>=CASE.need.hand+8),'หลักฐานมีเกินเกณฑ์พอให้พลาดได้');
// ---------- 8 มินิเกมตวงน้ำ ----------
await boot();let low=0,tot=0;for(let sd=1;sd<=90;sd++){const r=await p.evaluate(sd=>{const box=document.createElement('div');document.body.append(box);const c=MG.TYPES.dunk(box,{type:'dunk',id:'x',title:'t',intro:'',risk:'',skip:{l:'ข้าม',c:''},win:{c:''},fail:{c:''},seed:sd*977,lvl:sd%3,cfg:{rounds:4,time:75,miss:3}},{sfx(){},scene(){},done(){},scroll(){}});const a=c.state();c.solve(true);const z=c.state();c.stopped=true;box.remove();return {gap:a.gap,of:a.of,low:a.low,top:a.top,min:Math.min(...a.rise),over:z.over,miss:z.miss}},sd).catch(e=>({err:e.message.slice(0,200)}));
  low+=r.low||0;tot+=4;if(r.err||r.gap<6||r.of!==4||r.over!=='win'||r.miss||r.min<14||r.top>150){ok(false,'ตวงน้ำ '+sd+' '+JSON.stringify(r));break}if(sd===90)ok(low/tot<.6,'ตวงน้ำ เก้าสิบแบบ แก้ได้ ต่างกันอย่างน้อยหกพิกเซล เลือกหลอดที่น้ำต่ำสุดเฉย ๆ ถูกแค่ '+Math.round(low*100/tot)+'%')}
// ---------- 9 หน้าจอ ----------
const AL=[...M3,...H3,...C5,...DC];
for(const w of [320,360,420]){await p.setViewportSize({width:w,height:780});for(const [t,set,cl] of [['play',{hr:14,heat:80,cond:20},AL],['count',{hr:14},AL],['done',{hr:26},[...AL,'lastBar','inBooks','custody']],['f2',{hr:28,node:'f2',phase:'node',after:'play'},'all'],['f4',{hr:28,node:'f4',phase:'node',after:'play'},'all'],['pa1',{hr:31,node:'pa1',phase:'node',after:'play'},'all'],['mg',{hr:14},[]]]){await state(set,cl);if(t==='count'||t==='done')await open();
  if(t==='count'){await kx('r','r1');await kx('w','449')}
  if(t==='mg')await p.evaluate(()=>{const box=document.createElement('div');box.id='mgx';document.querySelector('#main').prepend(box);const h=CASE.mg.find(x=>x.id==='dunk28');window.__c=MG.TYPES.dunk(box,{type:'dunk',id:'x',title:h.title,intro:h.intro,risk:'',skip:{l:h.skip.l,c:''},win:{c:''},fail:{c:''},seed:77,lvl:0,cfg:h.cfg},{sfx(){},scene(){},done(){},scroll(){}});__c.act('d1');__c.act('d2')});
  if(t==='mg')await p.waitForTimeout(700);
  const o=await p.evaluate(()=>({x:document.documentElement.scrollWidth>innerWidth+1,s:[...document.querySelectorAll('#sheet button,#main button')].filter(b=>b.offsetParent&&b.getBoundingClientRect().height<40&&!b.classList.contains('mgcalm')).map(b=>b.innerText.trim().slice(0,20)).filter(t=>t!=='ปิด')}));ok(!o.x&&!o.s.length,`จอ ${w} ${t} ไม่ล้น ${o.s}`);if(SH&&w===360){if(t==='count'||t==='done'){await p.setViewportSize({width:w,height:2400})}await p.screenshot({path:`${SH}/s28_${t}_${w}.png`,fullPage:true});await p.setViewportSize({width:w,height:780})}}}
console.log('ข้อ',n,'ไม่ผ่าน',bad,'errors:',errs.length?errs:'none');await b.close();process.exit(bad||errs.length?1:0)})();
