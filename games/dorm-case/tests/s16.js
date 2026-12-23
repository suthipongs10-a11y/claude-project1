// node tests/s16.js (SHOTS=<โฟลเดอร์> เก็บภาพ)  กลไกเฉพาะของ s16: สมุดเวร (ผ่านปุ่มจริง โหลดใหม่กลางคัน เซฟเก่าไม่มี cc) พยานตามผลเก่า เก้าอี้บนเวที ฉากกลางคืนทุกทางเลือก
// เวที f1–f4 ยื่นก่อนคืนวันเสาร์ คุณย่าเซ็น จับโกหกหกจุด สมุดบัญชีเมื่อไฟไหม้ ของรางวัลมินิเกม และจอ 320/360
const H=require('./h11'),{TRUE}=require('./lib'),fs=require('fs'),SH=process.env.SHOTS||'';
(async()=>{const {b,p,boot,S,click,adv,errs}=await H('?nostat=1&norand=1&nomg=1',360,'s16');let bad=0,n=0;
const ok=(c,m)=>{n++;if(!c){bad++;console.log('FAIL',m)}else console.log('ok  ',m)};
const shot=async t=>{if(SH){fs.mkdirSync(SH,{recursive:true});await p.screenshot({path:`${SH}/s16_${t}.png`,fullPage:true})}};
await boot();const ALL=await p.evaluate(()=>Object.keys(CASE.C));if(!ALL.includes('dose64'))throw new Error('โหลดตอนผิด');
// ตั้งสถานะกลางเกม แล้ววาดจอใหม่
const state=async(o={})=>{await p.evaluate(o=>{const S=__game.S;Object.assign(S,{end:null,sub:null,phase:'play',node:null,day:o.day||3,slot:o.slot||0,trust:o.trust||60,heat:o.heat||10,money:3000,cond:60,tab:'dorm',last:null});S.clues=[...(o.clues||[])];S.flags={...(o.flags||{})};S.talk={...(o.talk||{})};S.place={...(o.place||{})};S.broke=[];
   if(o.cc!==null)S.cc={v:{},sel:{},miss:0,done:0,past:{},...(o.cc||{})};if(o.node){S.node=o.node;S.phase='node';S.after=o.after||'play'}document.querySelector('#sheet [data-a=close]')?.click();__game.render()},o)};
const main=()=>p.evaluate(()=>document.querySelector('#main').innerText);
const kx=(k,v)=>click(`#sheet [data-a=kx][data-k=${k}][data-v="${v}"]`);
const open=async()=>{await click('[data-tab=dorm]');await click('[data-a=sheet][data-s=early]')};
const sheetText=()=>p.evaluate(()=>document.querySelector('#sheet').innerText);
const layout=async(w,tag)=>{await p.setViewportSize({width:w,height:800});const r=await p.evaluate(w=>{const over=document.documentElement.scrollWidth-w,sb=document.querySelector('#sheet.on .sheetbox'),so=sb?sb.scrollWidth-sb.clientWidth:0;
   const low=[...document.querySelectorAll('#sheet.on button,#main button')].filter(b=>b.offsetParent&&b.getBoundingClientRect().height<44&&(b.closest('#sheet')&&b.dataset.a!=='close'||/pick|kx|acc|submit|slot/.test(b.dataset.a||''))).map(b=>(b.textContent||'').trim().slice(0,20)+':'+Math.round(b.getBoundingClientRect().height));return {over,so,low}},w);
  ok(r.over<=0&&r.so<=0&&!r.low.length,`กว้าง ${w} ${tag}: ไม่ล้นจอ ปุ่มสูง ≥44 ${r.over>0?'ล้น '+r.over:''} ${r.so>0?'แผ่นล้น '+r.so:''} ${r.low.join(' , ')}`);await shot(tag+'_'+w)};

// ---------- สมุดเวร ----------
await boot();await adv({});
const EV=['pf1','pf2','pf3','pf4','pf5','speechFull'];
const BASE=['books5','pf1','pf2','pf3','pf4','pf5','speechFull','dose64'];
await state({clues:[],cc:{}});ok(!await p.evaluate(()=>!!document.querySelector('[data-s=early]')),'ยังไม่มี books5 ไม่มีปุ่มสมุด');
await state({clues:BASE});await open();let t=await sheetText();ok(/เล่มนี้ยังจดได้ไม่ครบ/.test(t),'เล่มหกยังไม่เปิดเมื่อไม่มี thamPages');
ok(!/พี่ธามคือ|คือรุ่นพี่|คนเดียวกัน/.test(t),'แผ่นไม่บอกว่าใครคือรุ่นพี่');
await state({clues:[...BASE,'thamPages']});await open();
let s=await S();await kx('book','b1');await kx('q','y');await kx('ev','pf1');await kx('put','b1');let z=await S();
ok(z.cc.miss===1&&!z.cc.v.b1&&z.slot===s.slot+1,'ประโยคผิด: ไม่ยืนยัน เสียหนึ่งช่วง');await open();ok(/ผิดที่ประโยค/.test(await sheetText()),'บอกว่าผิดที่ประโยค');
s=await S();await kx('book','b1');await kx('q','x');await kx('ev','dose64');await kx('put','b1');z=await S();
ok(z.cc.miss===2&&!z.cc.v.b1&&z.slot===s.slot+1,'หลักฐานผิด: ไม่ยืนยัน เสียหนึ่งช่วง');await state({clues:[...BASE,'thamPages'],cc:z.cc});await open();ok(/ผิดที่หลักฐาน/.test(await sheetText()),'บอกว่าผิดที่หลักฐาน');
for(let i=0;i<6;i++){const id='b'+(i+1);
  if(i===3){await p.reload();z=await S();ok(Object.keys(z.cc.v).length===3&&!z.cc.done,'โหลดใหม่กลางคัน สามเล่มยังอยู่');await open();ok(/ประโยคที่คุณขีดไว้/.test(await sheetText()),'ครบสามเล่มแสดงประโยคเรียงกัน');await layout(320,'sheet_mid');await layout(360,'sheet_mid')}
  s=await S();await kx('book',id);await kx('q','x');await kx('ev',EV[i]);if(i===0){await layout(320,'sheet_open');await layout(360,'sheet_open')}await kx('put',id);z=await S();
  ok(!!z.cc.v[id]&&z.slot===s.slot,id+' ยืนยันได้ ไม่เสียเวลา');if(i<5)await open()}
ok(z.cc.done===1,'ครบหกเล่ม done');await open();t=await sheetText();ok(!/คนเดียวกัน|รุ่นพี่คือ/.test(t),'ครบแล้วก็ไม่มีข้อความสรุปว่าเป็นคนเดียวกัน');await layout(320,'sheet_done');
await state({clues:BASE,slot:0,cc:null});await p.evaluate(()=>{delete __game.S.cc;document.querySelector('[data-tab=dorm]').click()});
await p.evaluate(()=>{__game.S.heat=10;document.querySelector('[data-tab=people]').click()});
await p.evaluate(()=>{const k=CASE.save,o=JSON.parse(localStorage.getItem(k));delete o.cc;localStorage.setItem(k,JSON.stringify(o))});await p.reload();await open();await kx('book','b1');z=await S();ok(z.cc&&z.cc.sel.b==='b1'&&z.cc.miss===0,'เซฟที่ไม่มี cc เปิดสมุดได้');

// ---------- เช้า: พยานตามผลห้าตอนก่อน ----------
const W=['nine','tonkla','aum','lin','nim'];
for(const past of ['good','bad','']){const P5={1:past,2:past,3:past,4:past,5:past};
  for(let i=0;i<5;i++){const node='m'+(i+2),w=W[i];const got=[];
    for(let c=0;c<3;c++){await state({node,day:i+2,cc:{past:P5}});await click(`[data-a=pick][data-i="${c}"]`);z=await S();got.push([z.flags['up_'+w]?1:0,z.clues.includes('pf'+(i+1))?1:0,i===0?z.clues.includes('thamPages'):i===2?z.clues.includes('newSpeaker'):true]);
      if(c===0){const txt=await main();if(/undefined|เธอหรือเขา/.test(txt))ok(false,node+' ข้อความเสีย')}}
    const want=past==='good'?1:0;ok(got.every(g=>g[0]===want&&g[1]===want&&g[2]),`${node} อดีต=${past||'ว่าง'} ธง/pf ${got.map(g=>g[0]+''+g[1]).join(' ')}`)}
  if(past!=='good')for(let i=0;i<5;i++){const w=W[i];await state({day:6,cc:{past:P5},talk:{}});
    for(let k=0;k<2;k++){await click('[data-tab=people]');await click(`[data-a=talk][data-w=${w}]`);await click('[data-a=ans][data-k=g]');await adv({})}
    z=await S();ok(z.clues.includes('pf'+(i+1))&&z.flags['up_'+w],`${w} อดีต=${past||'ว่าง'} คุยสองครั้งได้ pf และลุก`)}}
// คนโผล่ตามวัน
for(const [i,w] of W.entries()){await state({day:i+1,cc:{}});await click('[data-tab=people]');ok(!await p.evaluate(w=>!!document.querySelector(`[data-a=talk][data-w=${w}]`),w),w+' ยังไม่มาก่อนวันที่ '+(i+2))}

// ---------- กลางคืน ทุกทางเลือก ----------
const night=async(node,i,day,o={})=>{await state({node,day,after:'sleep',...o});await click(`[data-a=pick][data-i="${i}"]`);return S()};
for(let i=0;i<4;i++){z=await night('n1',i,1);ok(z.clues.includes('blackout')&&(i===0)===!!z.flags.candle,'n1:'+i)}
for(let i=0;i<3;i++){z=await night('n2',i,2);ok(z.clues.includes('winGown')&&(i===0||z.clues.includes(i===1?'winFight':'winHours')),'n2:'+i)}
for(let i=0;i<3;i++){z=await night('n3',i,3);ok(z.node==='n3b'&&(i===1)===!!z.flags.askCall,'n3:'+i+' → n3b')}
for(let i=0;i<3;i++){z=await night('n3b',i,3);ok(z.clues.includes('voiceAunt'),'n3b:'+i)}
for(let i=0;i<3;i++){z=await night('n4',i,4);ok(i===0?z.end?.id==='heir':!z.end&&z.clues.includes('offerEnv'),'n4:'+i)}
const N5=[[1,1,0,1],[1,0,0,1],[0,1,1,0]];
for(let i=0;i<4;i++){z=await night('n5',i,5);ok(i===3?z.end?.id==='burn':[+!!z.flags.prangOut,+z.clues.includes('hrsBook'),+!!z.flags.prangHosp,+!!z.flags.up_prang].join()===N5[i].join(),'n5:'+i)}
for(let i=0;i<3;i++){z=await night('n6',i,6);ok(z.node==='n6b','n6:'+i+' → n6b')}
for(let i=0;i<3;i++){z=await night('n6b',i,6);ok(i===0?z.end?.id==='seat':z.node==='n6c','n6b:'+i)}
for(const [i,v] of ['im','self','office'].entries()){z=await night('n6c',i,6);ok(z.flags.script===v,'n6c:'+i+' script='+v)}
for(const node of ['m1','m1b','m1c','m7'])for(let i=0;i<3;i++){await state({node,day:node==='m7'?7:1});await click(`[data-a=pick][data-i="${i}"]`);z=await S();ok(!z.end&&!/undefined/.test(await main()),node+':'+i)}
for(const [node,w] of [['n5','n5'],['n6b','n6b'],['n3b','n3b']]){await state({node,day:5,after:'sleep'});await layout(320,w);await layout(360,w)}

// ---------- เวที ----------
const FULL={clues:ALL,day:6,flags:{trust:1,up_nine:1,up_aum:1,up_lin:1,up_tonkla:1},cc:{done:1}};
await state({...FULL,clues:ALL.filter(c=>c!=='pocketCut'),node:'f3',after:'accuse'});
ok(await p.evaluate(()=>document.querySelector('[data-a=pick][data-i="2"]').disabled),'f3 คำถามเรื่องยาล็อกเมื่อไม่มี pocketCut');
await state({...FULL,clues:ALL.filter(c=>c!=='dose64'),node:'f3',after:'accuse'});ok(await p.evaluate(()=>document.querySelector('[data-a=pick][data-i="2"]').disabled),'f3 ล็อกเมื่อไม่มี dose64');
await state({...FULL,node:'f3',after:'accuse'});await click('[data-a=pick][data-i="2"]');t=await main();z=await S();ok(z.flags.askRight&&/ในมือผมครับ/.test(t)&&/23:31/.test(t),'f3 ถามถูก ได้คำตอบและอีเมล 23:31');
for(let i=0;i<2;i++){await state({...FULL,node:'f3',after:'accuse'});await click(`[data-a=pick][data-i="${i}"]`);ok(/23:31/.test(await main()),'f3:'+i+' ถามผิดยังไปต่อด้วยอีเมล')}
await state({...FULL,clues:ALL.filter(c=>c!=='mailEarly'),node:'f3',after:'accuse'});await click('[data-a=pick][data-i="0"]');t=await main();ok(!/23:31/.test(t),'f3 ไม่มี mailEarly ไม่มีบรรทัดอีเมล');
await state({...FULL,flags:{script:'office'},node:'f2',after:'accuse'});ok(/กระดาษข้างในไม่ใช่ของคุณ/.test(await main()),'f2 บทฝากฝ่ายพิธีการถูกเปลี่ยน');
await state({...FULL,flags:{script:'im'},node:'f2',after:'accuse'});ok(!/กระดาษข้างในไม่ใช่ของคุณ/.test(await main()),'f2 บทอยู่กับสารวัตร');
for(const f of ['f1','f2','f3','f4']){await state({...FULL,node:f,after:'accuse'});await layout(320,f);await layout(360,f)}
// เก้าอี้ 0 2 4 7 คน
const chairs=await p.evaluate(()=>[[],['nine','aum'],['nine','tonkla','aum','lin'],['prang','win','nine','tonkla','aum','lin','nim']].map(a=>{const S={clues:[],flags:Object.fromEntries(a.map(w=>['up_'+w,1])),sub:{boss:'tham',n:5},cc:{done:0,past:{}}};const r=CASE.N.f4(S).choices[0].r(S);return [r[0],(r[0].match(/^ครืด/gm)||[]).length,r[2].end]}));
ok(/ติดเข็มกองทุน/.test(chairs[0][0])&&/ไม่มีเสียงอื่นอีก/.test(chairs[0][0])&&chairs[0][1]===1,'เก้าอี้ 0 คน');
ok(chairs[1][1]===3&&/ที่เหลือมองพื้น/.test(chairs[1][0])&&!/ทั้งหอประชุมยืน/.test(chairs[1][0]),'เก้าอี้ 2 คน');
ok(chairs[2][1]===6&&/ทั้งหอประชุมยืน/.test(chairs[2][0]),'เก้าอี้ 4 คน ทั้งหอประชุมยืน');
ok(chairs[3][1]===8&&!/ติดเข็มกองทุน/.test(chairs[3][0])&&chairs[3][0].startsWith('ครืด\nพี่ปราง'),'เก้าอี้ 7 คน พี่ปรางคนแรก');
// ยื่นวันที่ 6 ก่อน n6 (ยังไม่มี script)
await state({...FULL,flags:FULL.flags,slot:0});let f=await p.evaluate(x=>__fill(x),TRUE.s16);ok(!f.length,'กรอกสรุปวันที่ 6 ได้');await p.evaluate(()=>__submit());s=await adv({f1:1,f2:0,f3:2,f4:0});ok(s.end?.id==='best'&&!s.flags.script,'ยื่นวันที่ 6 ก่อนคืนวันเสาร์ได้จบดีที่สุด');
ok(await p.evaluate(()=>CASE.cnt(__game.S,'boss')>=4),'หลักฐานรุ่นพี่ครบ');

// ---------- คุณย่าแสง ----------
await boot();await adv({});
await state({day:3,talk:{saeng:0}});for(let k=0;k<2;k++){await click('[data-tab=people]');await click('[data-a=talk][data-w=saeng]');await click('[data-a=ans][data-k=g]');await adv({})}
z=await S();ok(z.clues.includes('saengEyes'),'คุยย่าสองครั้งได้ saengEyes');
for(const [c,d] of [['offerEnv',6],['list214',6]]){await state({day:d,slot:1,clues:['saengEyes',c],talk:{saeng:2}});await click('[data-tab=people]');await click('[data-a=talk][data-w=saeng]');await click('[data-a=ans][data-k=g]');await adv({});z=await S();ok(z.flags.trust===1,'บ่ายวันที่ '+d+' มี '+c+' ข้ามขั้นคุยเสริมไปที่ขั้นอ่านเอกสาร ย่าเซ็น (trust)')}
await state({day:5,slot:1,clues:['saengEyes','list214'],talk:{saeng:3}});await click('[data-tab=people]');await click('[data-a=talk][data-w=saeng]');await click('[data-a=ans][data-k=g]');await adv({});z=await S();ok(z.flags.trust===1,'บ่ายวันที่ 5 ขั้นยาดมถูกข้าม ย่าเซ็นได้')
await state({day:5,slot:1,clues:['saengEyes','offerEnv'],talk:{saeng:4}});await click('[data-tab=people]');await click('[data-a=talk][data-w=saeng]');await click('[data-a=ans][data-k=p]');await adv({});z=await S();ok(!z.flags.trust&&z.talk.saeng===4,'พูดแรง ย่าไม่เซ็น ขั้นค้างไว้ให้ลองใหม่');
await state({day:4,slot:1,clues:['saengEyes','offerEnv','saengSign'],talk:{saeng:2}});await click('[data-tab=people]');await click('[data-a=talk][data-w=saeng]');ok(/อ่านทุกแผ่น|อ่านเอกสาร|สงสัย|เอกสาร/.test(await p.evaluate(()=>document.body.innerText)),'ก่อนวันที่ 5 ยังเป็นขั้นคุยปกติ');

// ---------- จับโกหกหกจุด ----------
const LIES=await p.evaluate(()=>Object.entries(CASE.T).flatMap(([w,a])=>a.map((st,i)=>st.lie&&{w,i,id:st.lie.id,c:[].concat(st.lie.clue)[0],need:st.need||[]}).filter(Boolean)));
ok(LIES.length===6,'จุดจับโกหก 6 จุด ('+LIES.length+')');
for(const L of LIES){await boot();await adv({});await state({day:4,slot:/^(ball|win)$/.test(L.w)?1:0,clues:[...new Set([L.c,...L.need])],talk:{[L.w]:L.i},flags:{}});
  try{await click('[data-tab=people]');await click(`[data-a=talk][data-w=${L.w}]`);await click('[data-a=lie]');await click(`[data-a=lieopt][data-c=${L.c}]`);z=await S();ok(z.broke.includes(L.id),'จับโกหก '+L.id+' ด้วย '+L.c)}catch(e){ok(false,'จับโกหก '+L.id+' '+e.message)}}

// ---------- สมุดบัญชีเมื่อไฟไหม้ และของรางวัลมินิเกม ----------
await boot();await adv({});z=await night('n5',1,5);ok(!z.clues.includes('hrsBook'),'ทิ้งสมุด: ไม่ได้ hrsBook ตอนไฟไหม้');
await state({day:6,clues:['books5','cardTwin','newSpeaker'],place:{office:3},flags:{prangOut:1,up_prang:1}});await click('[data-a=ins][data-id=office]');await adv({});z=await S();ok(z.clues.includes('hrsBook'),'วันที่ 6 ได้ hrsBook จากงานหอ');
const prize=await p.evaluate(()=>CASE.mg.map(h=>{const t=h.at;if(t.ins){const pl=CASE.PLACES.find(x=>x.id===t.ins),st=pl.steps[t.step||0];return [h.type,[].concat((Array.isArray(st)?st:st.r)[0])]}const st=CASE.T[t.talk][t.stage];return [h.type,[].concat(st.g[2].clue||[])]}));
ok(prize.map(x=>x[0]+':'+x[1].join('+')).join(' ')==='lock:gownKey tear:ashDrum+speechTorn cctv:drone safe:sixJobs talk:saengEyes','รางวัลมินิเกม '+prize.map(x=>x[0]+':'+x[1].join('+')).join(' '));

console.log('s16: ข้อ',n,'ไม่ผ่าน',bad,'errors:',errs.length?errs:'none');await b.close();process.exit(bad||errs.length?1:0)})();
