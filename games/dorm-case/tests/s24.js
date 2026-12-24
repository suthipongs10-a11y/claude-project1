// node tests/s24.js [โฟลเดอร์ภาพ]  กลไกของซีซั่น 4 ตอน 4: แผ่นแสง (หกช่วง ชื่อ ของที่พิสูจน์ เซฟ อ่านอย่างเดียว) บ้านจมตามเวลา เชือกกั้น ใบรับรองเปล่า
// ของเปียกกับคนอยากปิดเรื่อง สายตามเวลา ความยุติธรรมของเงื่อน (ทุกหลักฐานหาได้ ไม่ใบ้ก่อนแผ่นแสงครบ) และไม่ล้นจอ 320 360 420
const H=require('./h11'),{TRUE}=require('./lib'),fs=require('fs'),path=require('path'),SH=process.argv[2]||'';
(async()=>{const {b,p,boot,S,click,adv,errs}=await H('?nostat=1&norand=1&nomg=1',360,'s24');
let bad=0,n=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FAIL',m)}else console.log('ok  ',m)};
const TM={c_first:4,c_bell:10,c_house:17,c_klin:25,c_lamp:31},CALLS=Object.fromEntries(Object.entries(TM).map(([k,v])=>[k,{t:v}]));
const state=async(set={},clues=[])=>{await boot();await adv();await p.evaluate(([s,c,calls])=>{const S=__game.S;Object.assign(S,{phase:'play',node:null,tab:'dorm',calls:JSON.parse(JSON.stringify(calls))},s);S.day=Math.min(6,Math.floor(S.hr/6)+1);S.flags={...(s.flags||{})};S.clues=c==='all'?Object.keys(CASE.C):c.slice();
  if(!('lt' in s))delete S.lt;localStorage.setItem(CASE.save,JSON.stringify(S))},[set,clues,set.calls||CALLS]);await p.reload();await p.evaluate(()=>{window.__noTut=1})};
const txt=sel=>p.evaluate(sel=>(document.querySelector(sel)?.innerText||'').replace(/\s+/g,' '),sel),cnt=sel=>p.locator(sel).count();
const open=async()=>{await click('[data-tab=dorm]');await click('[data-a=sheet][data-s=light]')},close=()=>p.evaluate(()=>document.querySelector('#sheet [data-a=close]')?.click());
const kx=async(k,v)=>click(`#sheet [data-a=kx][data-k=${k}]`+(v!=null?`[data-v="${v}"]`:''));
await boot();const LS=await p.evaluate(()=>CASE.LS.map(x=>[x[0],x[3]])),SIX=LS.map(x=>x[0]),EVL=await p.evaluate(()=>CASE.EVL);
const fill=async(skip={})=>{for(const [c,w] of LS){await kx('sc',c);for(const x of skip[c]||w)await kx('pp',x)}};
let s;
// ---------- 1 หกช่วงเวลา ----------
await state({hr:8},['klinNight']);ok(!await cnt('[data-a=sheet][data-s=light]'),'คำเล่าเดียว ยังไม่มีแผ่น');
await state({hr:8},['klinNight','loetNight']);await open();ok(await cnt('#sheet [data-k=sc]')===2&&/ยังขาดคำเล่าอีก 4 ช่วง/.test(await txt('#sheet'))&&await p.evaluate(()=>document.querySelector('#sheet [data-k=run]').disabled),'สองคำเล่า แผ่นบอกว่าขาดอีกสี่');
await state({hr:12},SIX);await open();await fill({klinNight:['klin']});await kx('run');s=await S();ok(s.hr===13&&s.lt.miss===1&&!s.lt.run&&/22:20/.test(s.last.text),'ขาดคนหนึ่งช่วง เสียยี่สิบนาที '+s.last.text.slice(0,70));
await state({hr:12},SIX);await open();await fill({wasanNight:['wasan','joi']});await kx('run');s=await S();ok(s.hr===13&&/23:30/.test(s.last.text)&&/พี่จ้อย/.test(s.last.text),'เกินคนหนึ่งช่วง บอกว่าใครที่ไม่มีใครเห็น');
await state({hr:12},SIX);await open();await fill();await p.reload();await p.evaluate(()=>{window.__noTut=1});await open();s=await S();ok(s.lt.m.klinNight.length===2,'โหลดหน้าใหม่ คำเลือกยังอยู่');await kx('run');s=await S();ok(s.hr===12&&!!s.lt.run&&!s.clues.includes('lampMan'),'ตรงหกช่วง ไม่เสียเวลา ยังเหลือชื่อ');
const RUN={m:Object.fromEntries(LS),run:1,miss:0};
ok(LS.flatMap(x=>x[1]).filter(x=>x==='joi').length===0&&new Set(LS.flatMap(x=>x[1])).size===7,'เจ็ดคนอยู่ในแสง คนเดียวไม่เคยอยู่');
for(const [w,c] of [['klin','lampOil'],['loet','sootLeft'],['wasan','lampOil'],['joi','negRow'],['joi','sootLeft'],['joi','joiSleep'],['joi','mirrorShot'],['joi','nail162'],['joi','darkPot'],['joi','chotLight']]){await state({hr:12,lt:RUN},[...SIX,...EVL]);await open();await kx('w',w);await kx('c',c);await kx('ok');s=await S();ok(s.hr===13&&!s.clues.includes('lampMan')&&s.last.text.length>40,`ชื่อ ${w}+${c} ผิด: ${s.last.text.slice(0,80)}`)}
await state({hr:12,lt:RUN},[...SIX,...EVL]);await open();await kx('w','joi');await kx('c','lampOil');await kx('ok');s=await S();ok(s.hr===12&&s.clues.includes('lampMan'),'พี่จ้อย + สมุดเบิก ถูก ไม่เสียเวลา');await close();await open();ok(!await cnt('#sheet [data-a=kx]:not([disabled])'),'เสร็จแล้วอ่านอย่างเดียว');await close();
const opts=async(k,cl)=>{await state({hr:26},cl);return p.evaluate(k=>__opts(k),k)};
ok(!(await opts('where',['klinNight','form1'])).includes('r12')&&(await opts('where',['sootLeft'])).includes('r12'),'ช่อง "แสงอยู่ที่ไหน" ต้องไปห้องที่ไม่มีเลขก่อน');ok((await opts('why',['page43'])).includes('report')&&!(await opts('why',['news49','form1'])).includes('report'),'ช่อง "เขากำลังจะ" ต้องแกะหน้าสุดท้าย');ok((await opts('cause',['joiBag'])).includes('thief'),'ช่อง "เพราะ" ได้จากคำของคนที่เชื่อ');
// ---------- 2 น้ำขึ้น เชือกกั้น ----------
const list=q=>p.evaluate(q=>{document.querySelector('[data-tab=dorm]').click();return Object.fromEntries([...document.querySelectorAll(`[data-a=${q}]`)].map(b=>[b.dataset.id,[!b.disabled,b.innerText.replace(/\s+/g,' ')]]))},q);
const SK=await p.evaluate(()=>CASE.SINK),RP=await p.evaluate(()=>CASE.ROPE);let I,A;
for(const k of Object.keys(SK)){await state({hr:SK[k]-1},['keyH7','headRound']);I=await list('ins');ok(I[k]&&I[k][0],k+' ก่อนน้ำถึงยังเข้าได้');await state({hr:SK[k]},['keyH7','headRound']);I=await list('ins');ok(I[k]&&!I[k][0]&&/น้ำท่วมถึงหลังคา/.test(I[k][1]),k+' น้ำถึงแล้วเข้าไม่ได้')}
await state({hr:8,heat:RP,money:700},['keyH7']);I=await list('ins');A=await list('act');ok(!I.h43[0]&&!I.hall[0]&&A.rope&&A.rope[0]&&/ทางลงหมู่บ้านถูกปิด/.test(await txt('#main')),'เร่งถึง '+RP+' เชือกปิดทาง');
await click('[data-a=act][data-id=rope]');await adv();s=await S();I=await list('ins');ok(s.flags.rope&&s.money===550&&I.h43[0],'หมวดตะวันเปิดเชือกแล้วลงได้');
await state({hr:18,money:700},[]);A=await list('act');ok(A.ledger&&A.ledger[0],'ศาลาจมแล้วยังถามคนแก่ได้');await click('[data-a=act][data-id=ledger]');await adv();s=await S();ok(s.clues.includes('payTen')&&s.hr===20,'ได้เลขสี่พันแปด ใช้สี่สิบนาที');
await state({hr:21,money:700,cond:60},['klinSlip']);A=await list('act');ok(A.net&&A.net[0],'บ้านเลขที่เจ็ดจมแล้วยังมีแห');await click('[data-a=act][data-id=net]');await adv();s=await S();ok(['hammer','ragHalf','claySeal'].every(c=>s.clues.includes(c))&&s.money===550&&s.cond<=48,'แหได้ค้อน');
await state({hr:21,money:700},['stoveCold']);A=await list('act');ok(!A.net,'ยังไม่มีเหตุผล ยังทอดแหไม่ได้');
// ---------- 3 ใบรับรองเปล่า ----------
await state({hr:9,flags:{signed:1},money:300},[]);A=await list('act');ok(A.unsign&&!A.unsign[0]&&/คุณเซ็นเป็นคนแรก/.test(await txt('#main')),'เซ็นใบเปล่าไว้ การ์ดเตือน เงินไม่พอขอคืน');
await state({hr:9,flags:{signed:1},money:700},[]);await list('act');await click('[data-a=act][data-id=unsign]');await adv();s=await S();ok(s.flags.unsign&&s.money===50&&!/คุณเซ็นเป็นคนแรก/.test(await txt('#main')),'ฉีกคืนแล้วการ์ดหาย');
// ---------- 4 ของเปียก สายตามเวลา ----------
await state({hr:7,cond:22},[]);ok(/ของกำลังเปียก/.test(await txt('#main')),'ของที่ยังแห้ง 22 มีการ์ดเตือน');
await state({hr:7,heat:78},[]);ok(/ทางลงหมู่บ้านถูกปิด/.test(await txt('#main')),'เร่ง 78 เห็นเชือกก่อน');await state({hr:7,heat:78,flags:{rope:1}},[]);ok(/สำนวนใกล้ถูกปิด/.test(await txt('#main')),'เปิดเชือกแล้วเห็นคำเตือนปิดสำนวน');
for(const [id,at] of Object.entries(TM)){const calls={...CALLS};delete calls[id];for(const k in TM)if(TM[k]>at)delete calls[k];await state({hr:at-1,calls,cond:80,heat:10},['negRow']);await click('[data-tab=people]');await click('[data-a=talk][data-w=klin]');await click('[data-a=ans][data-k=g]');
  await p.evaluate(()=>{for(let i=0;i<8&&__game.S.phase!=='node';i++){const b=document.querySelector('[data-a=cont],[data-a=go],[data-a=callgo]');if(!b)break;b.click()}});s=await S();ok(s.node===id||s.calls[id],'สาย '+id+' มาตอนหน่วย '+at+' '+s.node)}
// ---------- 5 ฉากก่อนน้ำมา ----------
await state({hr:26,flags:{},lt:RUN},[...SIX,...EVL,'lampMan','klinSlip']);A=await list('act');ok(A.dawn&&A.dawn[0],'แผ่นแสงครบแล้วยายกลิ่นยอมเล่าเช้าวันที่ 31');await click('[data-a=act][data-id=dawn]');
ok(await p.evaluate(()=>[...document.querySelectorAll('#main [data-a=pick]')].filter(b=>b.disabled).length)===3&&/คุณไม่ได้อยู่ตรงนั้น/.test(await txt('#main')),'ฉากยายกลิ่น สามปุ่มแรกกดไม่ได้ เพราะไม่ได้อยู่ตรงนั้น');
await state({hr:26},['closeDoc']);A=await list('act');ok(A.kpast&&!A.dawn&&!A.snap,'ฉากที่ยังไม่ถึงไม่ขึ้น');
// ---------- 6 ความยุติธรรม ----------
const src=fs.readFileSync(path.join(__dirname,'..','case24.js'),'utf8');
const LK=await p.evaluate(()=>{const T=CASE.T,o=[];for(const w in T)T[w].forEach((q,i)=>{if(q.need&&q.need.includes('lampMan')&&q.need.length===1)return;o.push([w,i,JSON.stringify(q)])});return o});
const SLIP=/คนถือตะเกียง|คนถือไฟ|ใครถือ|ใครส่อง|คนส่องไฟ|เด็กถือไฟ/;ok(!LK.some(x=>SLIP.test(x[2])),'บทคุยก่อนแผ่นแสงไม่ถามว่าใครถือไฟ '+LK.filter(x=>SLIP.test(x[2])).map(x=>x[0]+x[1]));
const PUB=await p.evaluate(()=>JSON.stringify([CASE.intro,CASE.blurb,CASE.first,CASE.goal,CASE.words,CASE.accuseHint,CASE.hint.cards,CASE.gapHints,CASE.endHints,CASE.hintEnd,CASE.concl.lbl,CASE.tags]));ok(!SLIP.test(PUB)&&!/จ้อย/.test(PUB.replace(/"cards"[^}]*}/,'')),'เกริ่น คำใบ้ แบบฟอร์ม ไม่เอ่ยชื่อและไม่ถามว่าใครถือไฟ '+(PUB.match(/.{0,30}จ้อย.{0,20}/)||''));
ok(!/บุญเรือน|รัตนดอน/.test(src),'ไม่มีชื่อคนเบื้องหลัง');ok(!/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/u.test(src),'ไม่มีอีโมจิ');ok(!/ซีซั่นหน้า|ซีซั่น 5|ตอนหน้า/.test(src),'ไม่สัญญาตอนต่อไป');
const ORPH=await p.evaluate(()=>{const got=new Set(['lampMan']),src=[];const add=o=>{if(!o)return;const c=o.clue;(Array.isArray(c)?c:c?[c]:[]).forEach(x=>got.add(x))};CASE.PLACES.forEach(q=>q.steps.forEach(x=>{const r=Array.isArray(x)?x:x.r;r[0].forEach(c=>got.add(c));add(r[2])}));Object.values(CASE.T).forEach(a=>a.forEach(q=>{['g','p','t'].forEach(k=>q[k]&&add(q[k][2]))}));
  const S={clues:Object.keys(CASE.C),flags:{},mgs:{},money:999,cond:50,heat:20,hr:10,day:2,sub:{}};Object.values(CASE.N).forEach(f=>f(S).choices.forEach(c=>{const r=typeof c.r==='function'?c.r(S):c.r;add(r[1])}));CASE.acts.forEach(a=>{if(a.r)add(a.r(S)[1])});return Object.keys(CASE.C).filter(c=>!got.has(c))});ok(!ORPH.length,'ทุกหลักฐานมีที่มา '+ORPH);
// ---------- 7 หน้าจอ ----------
for(const w of [320,360,420]){await p.setViewportSize({width:w,height:780});for(const [t,set,cl] of [['play',{hr:14,heat:40,flags:{signed:1}},SIX],['light',{hr:14},SIX],['name',{hr:14,lt:RUN},[...SIX,...EVL]],['past',{hr:26,node:'pz1',phase:'node',after:'play'},'all'],['pj2',{hr:34,node:'pj2',phase:'node',after:'play'},'all']]){await state(set,cl);if(t==='light'||t==='name')await open();
  const o=await p.evaluate(()=>({x:document.documentElement.scrollWidth>innerWidth+1,s:[...document.querySelectorAll('#sheet button,#main button')].filter(b=>b.offsetParent&&b.getBoundingClientRect().height<40).map(b=>b.innerText.trim().slice(0,20)).filter(t=>t!=='ปิด')}));ok(!o.x&&!o.s.length,`จอ ${w} ${t} ไม่ล้น ${o.s}`);if(SH)await p.screenshot({path:`${SH}/s24_${t}_${w}.png`})}}
console.log('ข้อ',n,'ไม่ผ่าน',bad,'errors:',errs.length?errs:'none');await b.close();process.exit(bad||errs.length?1:0)})();
