// node tests/s3.js [โฟลเดอร์ภาพ]  ทดสอบกลไกที่เพิ่มมากับซีซัน 3 และใช้ได้ทุกซีซัน
// (a) เมนูเลือกซีซัน 3 ได้ทันที (b) กระดานคำให้การ: ช่องผิดเสียช่วง ช่องถูกได้หลักฐานและขีดฆ่า
// (c) ตรวจซ้ำ: ต้องมีของเทียบ ใช้หนึ่งช่วง ครั้งเดียว ของที่ถูกวางติดป้าย (d) บรรทัดหลักฐานที่ขาดในแฟ้มและตอนจบ ทุกซีซัน
// (e) เซฟเก่าของซีซัน 1 2 และเซฟซีซัน 3 ที่ไม่มี brd/re โหลดได้ (f) ป้ายผลทุกปุ่มในทุกฉากของซีซัน 3 ไม่บอกชื่อหลักฐาน
const {INPAGE,TRUE}=require('./lib');
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:420,height:900},deviceScaleFactor:1});await p.addInitScript(INPAGE);
const errs=[];p.on('pageerror',e=>errs.push(e.message));let bad=0,good=0;const SP=process.argv[2];
const ok=(c,m)=>{if(c)good++;else{bad++;console.log('FAIL',m)}};
const URL='file://'+process.cwd()+'/index.html';
const boot=async id=>{await p.goto(URL+'?norand=1');await p.evaluate(id=>{localStorage.clear();localStorage.setItem('dormcase_cur',id)},id);await p.reload();await p.click('[data-a=start]')};
const set=(o,tab)=>p.evaluate(([o,tab])=>{const S=__game.S;for(const k in o)S[k]=o[k];document.querySelector(`[data-tab=${tab||'dorm'}]`).click()},[o,tab]);
const S=()=>p.evaluate(()=>JSON.parse(JSON.stringify(__game.S)));

// ---------- (a) เมนู ----------
await p.goto(URL);await p.evaluate(()=>{localStorage.clear();localStorage.setItem('dormcase_cur','s1')});await p.reload();
await p.evaluate(()=>document.querySelector('[data-a=menu]')?.click());
const mb=p.locator('.tile[data-id=s3]');ok(await mb.count()===1,'menu lacks s3');
if(await mb.count()){ok(!(await mb.isDisabled()),'s3 locked in menu');await p.evaluate(()=>document.querySelector('[data-a=season][data-id=s3]').click());await p.waitForFunction(()=>CASE.id==='s3'&&__game.S.phase==='intro');const card=await p.evaluate(()=>document.querySelector('.card.hook').textContent);await p.click('#home');
 ok(/เริ่มได้โดยไม่ต้องเล่นตอนก่อนหน้า/.test(card)&&!/แนะนำให้ปิดคดี/.test(card),'s3 card should say it can start now: '+card.slice(0,200));
 // ไฟล์ของตอนโหลดเมื่อเลือก (ไม่โหลดทุกตอนตั้งแต่เปิดหน้า) รอให้ขึ้นก่อน
 await mb.click();await p.waitForFunction(()=>window.CASE&&CASE.id==='s3'&&CASE.C,null,{timeout:5000}).catch(()=>{});await p.evaluate(()=>document.querySelector('[data-a=start]')?.click());ok(await p.evaluate(()=>CASE.id)==='s3','menu did not open s3');
 ok(await p.evaluate(()=>CASE.save)==='dormcase_s3','s3 save key');}
console.log('ok   (a) เมนูมีซีซัน 3 เปิดได้ทันที');

// ---------- (b) กระดานคำให้การ ----------
await boot('s3');
const B=await p.evaluate(()=>({lies:CASE.board.lies.map(l=>({id:l.id,who:l.who,at:l.at,clue:[].concat(l.clue),got:[].concat((l.ok[1]||{}).clue||[])})),rows:Object.fromEntries(Object.entries(CASE.board.rows).map(([w,r])=>[w,[].concat(r.from)]))}));
ok(B.lies.length>=3&&Object.keys(B.rows).length>=3,'board needs 3 rows and 3 lies');
// ยังไม่มีคำให้การ: ช่องกดไม่ได้
await set({day:3,slot:0,phase:'play',clues:[]},'file');
ok(await p.locator('[data-a=sheet][data-s=board]').count()===0,'board button shown without any testimony');
for(const L of B.lies){
 const all=await p.evaluate(()=>Object.keys(CASE.C));
 const base=[...new Set([...B.rows[L.who],...all.filter(c=>!L.got.includes(c))])];
 // ช่องผิด: เสียหนึ่งช่วง ไม่ได้หลักฐาน
 await boot('s3');await set({day:4,slot:0,phase:'play',clues:base,trust:60,heat:0},'file');
 await p.click('[data-a=sheet][data-s=board]');await p.click(`[data-a=bcell][data-w=${L.who}][data-t="${L.at}"]`);
 const wrong=base.find(c=>!L.clue.includes(c));await p.click(`[data-a=bopt][data-c=${wrong}]`);let s=await S();
 ok(s.slot===1&&!s.brd.includes(L.id)&&L.got.every(c=>!s.clues.includes(c)),'board wrong clue '+L.id+' '+JSON.stringify([s.slot,s.brd]));
 // ช่องถูก: ได้หลักฐาน ขีดฆ่า ทำซ้ำไม่ได้
 await set({slot:0,phase:'play',node:null},'file');await p.click('[data-a=sheet][data-s=board]');await p.click(`[data-a=bcell][data-w=${L.who}][data-t="${L.at}"]`);
 await p.click(`[data-a=bopt][data-c=${L.clue[0]}]`);s=await S();
 ok(s.slot===1&&s.brd.includes(L.id)&&L.got.every(c=>s.clues.includes(c)),'board right clue '+L.id+' '+JSON.stringify([s.slot,s.brd,L.got]));
 await set({slot:0,phase:'play',node:null},'file');await p.click('[data-a=sheet][data-s=board]');
 const cell=p.locator(`[data-a=bcell][data-w=${L.who}][data-t="${L.at}"]`);ok(await cell.isDisabled()&&(await cell.locator('s').count())===1,'broken cell not struck '+L.id);
 if(SP&&L===B.lies[B.lies.length-1])await p.screenshot({path:SP+'/t_board.png'});
}
console.log(`ok   (b) กระดาน ${B.lies.length} ช่องโกหก: ช่องผิดเสียช่วง ช่องถูกได้หลักฐานและขีดฆ่า`);

// ---------- (c) ตรวจซ้ำ ----------
const RE=await p.evaluate(()=>Object.entries(CASE.C).filter(([k,c])=>c.re).map(([k,c])=>({c:k,need:c.re.need||[],planted:!!c.re.planted,got:[].concat((c.re.fx||{}).clue||[])})));
ok(RE.length>=4&&RE.filter(x=>x.planted).length>=2,'recheck needs 4 items and 2 planted');
for(const R of RE){
 await boot('s3');await set({day:4,slot:0,phase:'play',clues:[R.c]},'file');
 const btn=p.locator(`[data-a=recheck][data-c=${R.c}]`);ok(await btn.count()===1,'no recheck button '+R.c);
 if(R.need.length)ok(await btn.isDisabled(),'recheck open without comparison '+R.c);
 await set({clues:[R.c,R.need[0]].filter(Boolean)},'file');ok(!(await btn.isDisabled()),'recheck still locked '+R.c);
 await btn.click();let s=await S();ok(s.slot===1&&s.re.includes(R.c)&&R.got.every(c=>s.clues.includes(c)),'recheck result '+R.c+' '+JSON.stringify([s.slot,s.re]));
 await set({slot:0,phase:'play',node:null},'file');ok(await p.locator(`[data-a=recheck][data-c=${R.c}]`).count()===0,'recheck twice '+R.c);
 const tag=await p.evaluate(c=>[...document.querySelectorAll('.clue')].map(x=>x.innerHTML).find(h=>h.includes('ตรวจซ้ำแล้ว')&&h.includes(CASE.C[c].t))||'',R.c);
 ok(R.planted?tag.includes('ถูกวางไว้'):(tag&&!tag.includes('ถูกวางไว้')),'recheck tag '+R.c);
 if(SP&&R.planted&&R.c==='shirt')await p.screenshot({path:SP+'/t_recheck.png',fullPage:true});
}
console.log(`ok   (c) ตรวจซ้ำ ${RE.length} ชิ้น (ถูกวาง ${RE.filter(x=>x.planted).map(x=>x.c)}): ต้องมีของเทียบ ใช้หนึ่งช่วง ครั้งเดียว ติดป้าย`);

// ---------- (d) หลักฐานที่ขาด ทุกซีซัน ----------
for(const id of (process.env.EPS||'s1,s2,s3,s4').split(',')){await boot(id);
 const r=await p.evaluate(()=>{const S=__game.S,C=CASE.C,ks=Object.keys(C),boss=ks.filter(k=>C[k].boss),hand=ks.filter(k=>C[k].hand);
  Object.assign(S,{day:3,slot:0,phase:'play',clues:[boss[0]]});document.querySelector('[data-tab=file]').click();
  const f=document.querySelector('.gapf')?.textContent||'',g=__game.gap('boss'),gh=__game.gap('hand'),names=[CASE.truth.boss,CASE.truth.hand].map(w=>CASE.P[w].name);
  S.clues=[...boss,...hand];document.querySelector('[data-tab=file]').click();const f2=document.querySelector('.gapf')?.textContent||'';
  return {f,f2,g,gh,need:__game.need('boss'),leak:names.filter(n=>(f+g+gh).includes(n)),gh0:__game.gap('hand'),hasHints:!!CASE.gapHints}});
 ok(r.hasHints,id+' gapHints missing');ok(/ยังขาด/.test(r.f)&&/ยังขาดอีก \d+ ชิ้น/.test(r.g)&&r.gh,id+' gap line missing '+JSON.stringify(r));
 ok(!r.leak.length,id+' gap text names culprit '+r.leak);ok(/ครบแล้ว|พอยื่นแล้ว/.test(r.f2)&&r.gh0==='',id+' full evidence still shows gap '+r.f2);
 if(SP)await p.screenshot({path:`${SP}/t_gap_${id}.png`});
 // ตอนจบที่หลักฐานไม่พอต้องบอกฝั่งที่ขาด
 await p.evaluate(()=>{const S=__game.S,C=CASE.C,ks=Object.keys(C);Object.assign(S,{day:7,slot:3,phase:'accuse',clues:ks.filter(k=>C[k].hand).slice(0,1)});document.querySelector('[data-tab=file]').click()});
 await p.evaluate(T=>{__fill({...T,doer:CASE.truth.boss});__submit()},TRUE[id]);
 for(let i=0;i<4&&(await S()).phase==='node';i++)await p.locator('[data-a=pick]:not([disabled])').first().click();
 const e=await p.evaluate(()=>({id:__game.S.end&&__game.S.end.id,gap:document.querySelector('.verdict span.gap')?.textContent||''}));
 ok(e.id&&/ยังขาดอีก/.test(e.gap),id+' short ending lacks gap line '+JSON.stringify(e));
 console.log(`ok   (d) ${id} แฟ้ม: ${r.f.trim()} · ตอนจบ ${e.id}: ${e.gap.slice(0,60)}`);
}

// ---------- (e) เซฟเก่า ----------
for(const [id,key] of [['s1','dormcase2'],['s2','dormcase_s2'],['s3','dormcase_s3']]){await boot(id);
 const sv=await p.evaluate(()=>{const s=JSON.parse(JSON.stringify(__game.S));delete s.brd;delete s.re;s.day=3;s.slot=1;return s});
 await p.evaluate(([k,s])=>{localStorage.setItem(k,JSON.stringify(s))},[key,sv]);await p.reload();
 const r=await p.evaluate(()=>({brd:Array.isArray(__game.S.brd),re:Array.isArray(__game.S.re),day:__game.S.day}));
 ok(r.brd&&r.re&&r.day===3,id+' old save without brd/re '+JSON.stringify(r));
 await p.click('[data-tab=file]');const n=await p.locator('[data-a=sheet][data-s=board]').count();ok(id==='s3'||n===0,id+' board button outside s3: '+n);
}
console.log('ok   (e) เซฟที่ไม่มีกระดานและตรวจซ้ำโหลดได้ทุกซีซัน ปุ่มกระดานมีเฉพาะซีซัน 3');

// ---------- (f) ป้ายผลทุกปุ่มในฉากซีซัน 3 ----------
await boot('s3');
const lab=await p.evaluate(()=>{const K=CASE,C=K.C,words=Object.keys(C).flatMap(c=>[c,C[c].t]).filter(w=>w.length>=4),bad=[];let n=0;
 const all=Object.keys(C);
 for(const fl of [{},{duen:'hide',duenFound:1},{duen:'safe',meen1:1,meen2:1,meen3:1,natLoan:1}])for(const cl of [[],all])for(const trust of [20,70])for(const heat of [0,60]){
  const S={day:5,slot:1,trust,heat,money:5000,cond:50,clues:cl,flags:fl,talk:{},place:{},re:[],brd:[]};
  for(const id in K.N){let o;try{o=K.N[id](S)}catch(e){continue}if(!o)continue;(o.choices||[]).forEach(c=>{n++;
   if(typeof c.r==='function'&&!c.s)bad.push(id+': function r without s '+c.l);
   const s=c.s||'';const leak=words.find(w=>s.includes(w)||(c.l||'').includes(w)&&w.length>=6&&/^[a-z]/i.test(w));if(leak)bad.push(id+': label names '+leak)})}}
 return {n,bad:[...new Set(bad)]}});
ok(lab.n>100&&!lab.bad.length,'s3 node labels '+lab.n+' '+lab.bad.slice(0,5).join(' | '));
console.log(`ok   (f) ตรวจป้าย ${lab.n} ปุ่มในทุกฉากซีซัน 3 ภายใต้สถานะต่างๆ`);
console.log('errors',errs.slice(0,5),'pass',good,'fail',bad);await b.close();process.exit(bad||errs.length?1:0)})()
