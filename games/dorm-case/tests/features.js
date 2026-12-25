// node tests/features.js [โฟลเดอร์ภาพ]  ทดสอบฟีเจอร์ใหม่ทุกซีซัน
// (a) ทบทวนกับป้า (b) จับโกหกทุกข้อ และทุกหลักฐานยังมีทางได้มาโดยไม่ต้องจับโกหก (c) อำนาจเจ้าของหอ
// (d) ความจำข้ามรอบ (e) ความสำเร็จได้ครั้งเดียว (f) ภาพสรุปไปแชร์ 1080x1350 ไม่ว่างและไม่มีชื่อคนร้าย
const {INPAGE,TRUE,BEST10,S2E}=require('./lib');
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:420,height:900},deviceScaleFactor:1});await p.addInitScript(INPAGE);
const errs=[];p.on('pageerror',e=>errs.push(e.message));let bad=0,good=0;const SP=process.argv[2];
const ok=(c,m)=>{if(c)good++;else{bad++;console.log('FAIL',m)}};
const URL='file://'+process.cwd()+'/index.html',UQ=id=>URL+(/^s(1[7-9]|[2-4]\d)$/.test(id)?'?nomg=1':'');// s17: ทางเลือกแรกของฉากเปิดเข้ามินิเกมทันที ชุดนี้ไม่ได้ตรวจมินิเกม
const boot=async(id,keep)=>{await p.goto(UQ(id));await p.evaluate(([id,keep])=>{if(!keep)localStorage.clear();localStorage.setItem('dormcase_cur',id)},[id,keep]);await p.reload();
  await p.evaluate(()=>{document.querySelector('[data-a=restart]')?.click();document.querySelector('[data-a=start]')?.click()})};
// สายที่ดังตามเวลา (ตอนนาฬิกา) อาจเด้งฉากทับหลังใช้เวลา กดผ่านให้กลับมาเล่นได้
const calls=async()=>{for(let i=0;i<6&&await p.evaluate(()=>!!CASE.clock&&__game.S.phase==='node');i++)await p.locator('[data-a=pick]:not([disabled])').first().click()};
// ตั้งสถานะในเกมโดยตรงแล้วให้วาดใหม่ผ่านการกดแท็บ
const set=(o,tab)=>p.evaluate(([o,tab])=>{const S=__game.S;for(const k in o)S[k]=o[k];document.querySelector(`[data-tab=${tab||'dorm'}]`).click()},[o,tab]);
const S=()=>p.evaluate(()=>JSON.parse(JSON.stringify(__game.S)));
for(const id of (process.env.EPS||'s1,s2,s3'+S2E).split(',')){
 console.log('== '+id);
 // ---------- (a) ทบทวนกับป้า ----------
 await boot(id);
 const all=await p.evaluate(()=>Object.keys(CASE.C));
 // วันที่ทบทวนได้ = วันแรกที่ยื่นได้ (ตอนที่ 6 คือวันที่ 5) จำนวนช่องตามแบบฟอร์มของตอน
 const AD=await p.evaluate(()=>CASE.accuseDay||4),KS=await p.evaluate(()=>(CASE.concl.keys||['doer','method','motive','boss'])),NS=KS.length;
 // ตอนนาฬิกา (s14): เวลาเดินเป็นหน่วย S.hr ทบทวนได้ตั้งแต่ clock.review รอบละครั้ง และกินหนึ่งหน่วย
 const CK=await p.evaluate(()=>CASE.clock||null),at=hr=>({hr,day:Math.min(Math.ceil(CK.hours/CK.block),Math.floor(hr/CK.block)+1)});
 await set({...(CK?at(CK.review-1):{day:AD-1,slot:0}),phase:'play',clues:all},'file');
 ok(await p.locator('[data-a=review]').isDisabled(),id+' review should be locked before '+(CK?'hr '+CK.review:'day '+AD));
 await set({...(CK?at(CK.review):{day:AD,slot:0}),phase:'play',clues:all},'file');
 const T=TRUE[id],two=Object.fromEntries(KS.map((k,i)=>[k,i===0||(KS[0]==='boss'?i===1:k==='boss')?T[k]:'?']));
 await p.evaluate(f=>__fill(f),two);
 await p.reload();await p.click('[data-tab=file]');
 ok((await S()).concl.boss===T.boss,id+' draft not kept after reload');
 await p.click('[data-a=review]');let s=await S();
 ok(s.last.text.includes('ถูก 2 จาก '+NS),id+' review count wrong: '+s.last.text);ok(CK?s.hr===CK.review+1:s.slot===1,id+' review did not use a '+(CK?'time unit '+s.hr:'slot'));
 await calls();await p.click('[data-tab=file]');ok(await p.locator('[data-a=review]').isDisabled(),id+' review allowed twice in a day');
 await p.evaluate(f=>__fill(f),T);ok(await p.evaluate(()=>__game.score().n)===NS,id+' full draft not '+NS);
 await set(CK?at(CK.review+CK.block):{day:AD+1,slot:0},'file');await p.click('[data-a=review]');s=await S();ok(s.last.text.includes('ถูก '+NS+' จาก '+NS),id+' second-day review wrong: '+s.last.text);
 console.log('ok   (a) ทบทวนกับป้า: ถูก 2 จาก 4 → ถูก 4 จาก 4 · วันละครั้ง · ร่างอยู่หลังโหลดใหม่');
 // ---------- (b) จับโกหก ----------
 const lies=await p.evaluate(()=>__game.lies().map(l=>({w:l.w,i:l.i,id:l.id,clue:[].concat(l.L.clue),got:[].concat(l.L.ok[1].clue||[]),next:l.L.ok[2]})));
 for(const L of lies){
  const prep=async()=>{await boot(id);await p.evaluate(L=>{const S=__game.S,P=CASE.P[L.w];const keep=Object.keys(CASE.C).filter(c=>!L.got.includes(c));
    S.clues=keep;S.trust=60;S.heat=0;S.day=5;S.phase='play';S.talk[L.w]=L.i;S.flags={hong:1,...(CASE.id==='s31'?{hide:'uni'}:{})};
    // ขั้นที่มีเงื่อนไขเป็นธง (ตอนที่ 7: น้ำหวานต้องตกลงเข้าทีมก่อน) ตั้งธงที่เงื่อนไขอ่านโดยไม่มี ! นำหน้า
    const cd=CASE.T[L.w][L.i].cond;if(cd)[...String(cd).matchAll(/(^|[^!])fl\(S,'(\w+)'\)/g)].forEach(m=>S.flags[m[2]]=1);
    if(CASE.clock){S.hr=[24,18,12,6,30,0,3,9,15,21,27,33].find(h=>!P.avail||P.avail({...S,hr:h,day:Math.floor(h/CASE.clock.block)+1}));S.day=Math.floor(S.hr/CASE.clock.block)+1}
    else S.slot=[0,1,2].find(x=>!P.avail||P.avail({...S,slot:x}));document.querySelector('[data-tab=people]').click();document.querySelector(`[data-a=talk][data-w=${L.w}]`).click()},L)};
  await prep();let st=await S();
  const lb=p.locator('[data-a=lie]');ok(await lb.count()===1,id+' lie button missing for '+L.id);if(!await lb.count())continue;
  const wrong=await p.evaluate(L=>__game.S.clues.find(c=>!L.clue.includes(c)),L);
  // คำโกหกบางข้อหักล้างได้ด้วยของที่ตัวมันเองให้ (s12 tarnCount) ของชิ้นนั้นถูกดึงออกจากแฟ้มไว้ตรวจผลได้ จึงเลือกชิ้นที่ยังถืออยู่
  const right=L.clue.find(c=>!L.got.includes(c))||L.clue[0];
  await lb.click();await p.click(`[data-a=lieopt][data-c=${wrong}]`);let s1=await S();
  ok(!s1.broke.includes(L.id)&&s1.talk[L.w]===L.i&&(CK?s1.hr>st.hr:s1.slot===st.slot+1),id+' wrong clue broke '+L.id);
  await prep();st=await S();await p.click('[data-a=lie]');await p.click(`[data-a=lieopt][data-c=${right}]`);s1=await S();
  ok(s1.broke.includes(L.id),id+' right clue did not break '+L.id);ok(L.got.every(c=>s1.clues.includes(c)),id+' lie '+L.id+' gave no clue');
  ok(s1.talk[L.w]>=(typeof L.next==='number'?L.next:L.i+1),id+' lie '+L.id+' did not advance');ok(s1.heat<=st.heat+6*L.got.length,id+' lie cost heat '+L.id+' '+st.heat+'>'+s1.heat+' hr '+st.hr+'>'+s1.hr);
  await set({slot:0,phase:'play'},'file');ok(await p.locator('.clue.lie').count()===1,id+' broken lie not shown in file');
 }
 // ทุกหลักฐานต้องมีทางได้มาโดยไม่ต้องจับโกหก (คำถาม กดดัน สถานที่ ฉากเหตุการณ์ กล้อง ข้อความที่ถูกยกเลิก)
 const reach=await p.evaluate(()=>{const K=CASE,src=new Set(),add=c=>[].concat(c||[]).forEach(x=>src.add(x));
  Object.values(K.T).forEach(a=>a.forEach(st=>{st.g&&add(st.g[2]&&st.g[2].clue);st.p&&add(st.p[2]&&st.p[2].clue)}));
  K.PLACES.forEach(pl=>pl.steps.forEach(st=>add((Array.isArray(st)?st:st.r)[0])));(K.cam||[]).forEach(x=>add(x.clue));
  // ข้อความที่ถูกยกเลิกในไลน์กลุ่ม (ถามต่อวันรุ่งขึ้น) และแชตส่วนตัว ก็เป็นทางได้มา
  ((K.chat||{}).del||[]).forEach(x=>add(x.fx&&x.fx.clue));((K.chat||{}).pm||[]).forEach(x=>x.opts.forEach(o=>Array.isArray(o.r)&&add(o.r[1]&&o.r[1].clue)));
  // ตรวจซ้ำของที่ถือไว้ (ใช้หนึ่งช่วง ไม่ใช่การจับโกหก) ก็เป็นทางได้มา
  Object.values(K.C).forEach(c=>c.re&&add(c.re.fx&&c.re.fx.clue));
  // ชนะมินิเกม (หลักฐานเสริม ไม่จำเป็นต่อตอนจบ) ก็เป็นทางได้มา
  (K.mg||[]).forEach(h=>add(h.win&&h.win.fx&&h.win.fx.clue));
  const all=Object.keys(K.C);
  // ปุ่มงานในแท็บหอ (acts) ก็เป็นทางได้มา
  const actScan=S=>(K.acts||[]).forEach(a=>{try{const r=typeof a.r==='function'?a.r(S):a.r;add(r&&r[1]&&r[1].clue)}catch(e){}});
  // ตอนที่ 7: ของบนบันทึกได้จากคืนที่แผนเดินจริง ไล่ทุกขั้นด้วยผลทั้งสามแบบ (ตามแผน สะดุด พัง)
  const runScan=()=>{const X=K.plan;if(!X||!X.RUN)return;X.RUN.forEach((id,i)=>['clean','wobble','break'].forEach(o=>{
    const S={day:5,slot:3,trust:60,heat:0,money:5000,cond:50,clues:all.slice(),flags:{},talk:{},place:{},stk:{},mgs:{}};const r=X.R(S);
    r.cur={i,o,is:o==='break'?[{k:'crack',t:''},{k:'trap',t:''}]:o==='wobble'?[{k:'cold',t:''}]:[],c:o==='wobble'?X.SD[id].cons[0].id:null,w:Object.values(X.CAND).flat()[0]};
    let nd;try{nd=K.N['r'+(i+1)](S)}catch(e){return}(nd.choices||[]).forEach(c=>{try{const S2=JSON.parse(JSON.stringify(S));X.R(S2).cur=r.cur;S2.mgs={talk7:{r:'win'},safe7:{r:'win'}};const v=typeof c.r==='function'?c.r(S2):c.r;add(v&&v[1]&&v[1].clue)}catch(e){}})}))};
  runScan();
  // ตอนที่ 9: ของจากคืนที่ทายถูก (จับได้คาที่ ขวางทัน ได้ร่องรอย) ไล่ทุกคืนทั้งสองแบบเลขท้าย
  if(K.scan)K.scan(add,all);
  for(const trust of [0,100])for(const heat of [0,80])for(const cl of [[],all])for(const flags of [{},{stash:'safe',morSmash:0,riderSour:1,parcel:1},{duen:'hide',meen1:1,natKnow:1},{duen:'safe',meen1:1,meen2:1,meen3:1}]){
   const S={day:5,slot:1,trust,heat,money:5000,cond:50,clues:cl,flags,talk:{},place:{}};
   actScan({...S,flags:{...flags,maiExposed:1,maiTurned:1}});
   Object.keys(K.N).forEach(n=>{let o;try{o=K.N[n](S)}catch(e){return}(o.choices||[]).forEach(c=>{try{const r=typeof c.r==='function'?c.r(S):c.r;add(r[1]&&r[1].clue)}catch(e){}})})}
  (K.open||[]).forEach(c=>src.add(c));
  return all.filter(c=>!src.has(c))});
 ok(!reach.length,id+' clues with no non-lie route: '+reach.join(','));
 console.log(`ok   (b) จับโกหก ${lies.length} ข้อ: หลักฐานผิดไม่หักล้าง หลักฐานถูกหักล้างและได้หลักฐาน · หลักฐานที่ไม่มีทางอื่น: ${reach.length}`);
 // ---------- (c) อำนาจเจ้าของหอ ----------
 // ตอนที่ไม่ได้อยู่ในหอของตัวเอง (s14 ติดในหอสมุด) ไม่มีกุญแจสำรอง กล้อง หรือการขู่สัญญาเช่า ต้องไม่มีปุ่มพวกนี้เลย
 if(await p.evaluate(()=>!CASE.snoop&&!CASE.cam)){await boot(id);await set({day:2,phase:'play'});
  ok(await p.locator('[data-s=snoop],[data-s=threat],[data-s=cam]').count()===0,id+' owner powers shown in an episode without them');
  console.log('--   (c) ตอนนี้ไม่มีอำนาจเจ้าของหอ ไม่มีปุ่มค้นห้อง ขู่ หรือกล้อง')}else{
 const sn=await p.evaluate(()=>Object.keys(CASE.snoop)[0]);const first=await p.evaluate(w=>[].concat(CASE.snoop[w][0]).map(x=>x.c||x)[0],sn);
 for(const [name,slot,heat,caught] of [['quiet',0,0,false],['evening',2,0,true],['watched',0,30,true]]){
  await boot(id);await set({day:2,slot,heat,trust:50,phase:'play',clues:[]});
  await p.click('[data-a=sheet][data-s=snoop]');const risk=await p.locator('#sheet .risk').textContent();
  ok(caught===risk.includes('ตอนนี้จะถูกจับได้'),id+' snoop risk text wrong '+name+': '+risk);
  await p.click(`[data-a=snoop][data-w=${sn}]`);const s2=await S();
  if(caught)ok(!s2.clues.includes(first)&&s2.trust===38&&s2.heat===heat+6&&s2.pw.caught===1,id+' snoop caught branch '+name+' '+JSON.stringify([s2.trust,s2.heat,s2.clues]));
  else ok(s2.clues.includes(first)&&s2.trust===47&&s2.pw.snoop===1,id+' snoop quiet branch '+JSON.stringify([s2.trust,s2.clues]));
 }
 // ขู่ไม่ต่อสัญญา: หาผู้เช่าที่บังคับได้ตอนนี้
 await boot(id);await set({day:2,slot:1,heat:0,trust:30,phase:'play'});
 // เลื่อนผู้เช่าคนแรกที่มีคำถามดีที่ให้หลักฐานโดยไม่ติดเงื่อนไข ไปไว้ที่ขั้นนั้น
 await p.evaluate(()=>{for(const w in CASE.P){const P=CASE.P[w];if(P.kind!=='s'||P.outsider||(P.avail&&!P.avail(__game.S)))continue;const i=CASE.T[w].findIndex(st=>st.g&&st.g[2]&&st.g[2].clue&&!st.need);if(i>=0){__game.S.talk[w]=i;break}}});
 await p.click('[data-a=sheet][data-s=threat]');const tw=await p.evaluate(()=>{const b=document.querySelector('#sheet [data-a=threat]:not([disabled])');return b&&b.dataset.w});
 ok(!!tw,id+' no tenant can be threatened at start');
 if(tw){const before=await S();await p.click(`[data-a=threat][data-w=${tw}]`);const s3=await S();const gc=await p.evaluate(([w,i])=>[].concat(CASE.T[w][i].g[2].clue),[tw,before.talk[tw]]);
  ok(gc.every(c=>s3.clues.includes(c)),id+' threat gave no clue');ok(s3.trust<=before.trust-10,id+' threat trust '+before.trust+'->'+s3.trust);ok(s3.pw.threat[tw]===1,id+' threat not recorded');
  // ตอนที่มีวันละสองช่วง (ตอนที่ 10 หลังประกันตัว) ขู่ที่ช่วงสุดท้ายแล้วเข้าค่ำ จึงตั้งกลับเป็นกลางวันด้วย
  await set({slot:1,trust:60,phase:'play'},'people');await p.click(`[data-a=talk][data-w=${tw}]`).catch(()=>{});
  if(await p.locator('[data-a=ans][data-k=g]').count())ok(await p.locator('[data-a=ans][data-k=g]').isDisabled(),id+' threatened tenant still talks gently');
  ok(await p.locator('[data-a=ans][data-k=p],[data-a=ans][data-k=h]').count()>0,id+' threatened tenant has no pressure option');
  console.log(`ok   (c) ขู่ ${tw}: ได้ ${gc} ความไว้ใจ ${before.trust}→${s3.trust} คุยดีไม่ได้แล้ว`)}
 // กล้อง: หักเงิน ลดความไว้ใจ เปิดภาพตอนเช้า และลดค่าถูกจับตาจากเหตุการณ์กลางดึก
 await boot(id);await set({day:2,slot:2,heat:0,trust:50,money:3000,phase:'play',clues:[]});
 await p.click('[data-a=sheet][data-s=cam]');await p.click('[data-a=camok]');let c1=await S();
 ok(c1.money===1500&&c1.trust===45&&c1.pw.cam===2,id+' cam cost '+JSON.stringify([c1.money,c1.trust,c1.pw.cam]));
 const camEntry=await p.evaluate(()=>CASE.cam.find(x=>x.day===2));
 await p.click('[data-a=dusk]');await p.evaluate(()=>__chat('ignore'));const nightHeat=await p.evaluate(()=>{const n=CASE.N[CASE.night[2]](__game.S);let best=-1,bi=0;n.choices.forEach((c,i)=>{if(c.off&&c.off(__game.S))return;const r=typeof c.r==='function'?c.r(__game.S):c.r;const h=(r[1]||{}).heat||0;if(h>best){best=h;bi=i}});return {bi,best}});
 const h0=(await S()).heat;await p.click(`[data-a=pick][data-i="${nightHeat.bi}"]`);const h1=(await S()).heat;
 if(nightHeat.best>0)ok(h1-h0===Math.max(0,nightHeat.best-2)||h1-h0===Math.max(0,nightHeat.best-2)+6,id+' cam did not lower night heat '+nightHeat.best+' -> '+(h1-h0));
 while((await S()).phase==='node')await p.locator('[data-a=pick]:not([disabled])').first().click();
 await p.click('[data-a=sleep]');const camTxt=await p.locator('.cam').count()?await p.locator('.cam').first().textContent():'';
 ok(camTxt.includes(camEntry.text.slice(0,12)),id+' cam reveal not shown');if(camEntry.clue)ok((await S()).clues.includes(camEntry.clue),id+' cam clue not given');
 if(SP&&id==='s1')await p.screenshot({path:SP+'/cam_morning.png'});
 console.log(`ok   (c) ค้นห้อง ${sn}: ไม่มีใครเห็น/ค่ำ/ถูกจับตา 30 · กล้อง: −1,500 ไว้ใจ −5 กลางดึก ${nightHeat.best}→${h1-h0} ภาพเช้าวันที่ 3 ${camEntry.clue||'ไม่มีหลักฐาน'}`);
 // บทส่งท้ายบอกวิธีดูแลหอ
 await set({pw:{snoop:1,caught:0,threat:{},cam:0},day:7,slot:3,phase:'accuse',clues:[]},'file');await p.evaluate(()=>{__fill({doer:CASE.suspects.find(w=>w!==CASE.truth.boss&&w!==CASE.truth.hand),boss:'none'});__submit()});
 const endTxt=await p.locator('.card').first().textContent(),rule=await p.evaluate(()=>CASE.ruled.snoop);ok(endTxt.includes(rule.trim().slice(0,20)),id+' epilogue lacks snoop line');
 }
 // ---------- (d) ความจำข้ามรอบ ----------
 await boot(id);const memo=await p.evaluate(()=>{for(const w in CASE.T){const i=CASE.T[w].findIndex(st=>st.memo&&!st.need&&!st.cond);if(i>=0)return {w,i,clue:CASE.T[w][i].memo.clue,next:CASE.T[w][i].memo.r[2]}}});
 if(!memo)console.log('--   (d) ตอนนี้ไม่มีความจำข้ามรอบ ข้าม');else{
 const openMemo=async()=>{await set({day:2,slot:1,trust:60,phase:'play',clues:[]});await p.evaluate(m=>{const S=__game.S;S.talk[m.w]=m.i;document.querySelector('[data-tab=people]').click();document.querySelector(`[data-a=talk][data-w=${m.w}]`).click()},memo)};
 await openMemo();ok(await p.locator('[data-a=ans][data-k=m]').count()===0,id+' memo visible on first run');
 await set({day:7,slot:3,phase:'accuse',clues:await p.evaluate(()=>Object.keys(CASE.C))},'file');await p.evaluate(()=>{__fill({doer:CASE.suspects.find(w=>w!==CASE.truth.boss&&w!==CASE.truth.hand),boss:'none'});__submit()});
 const M=await p.evaluate(()=>__game.mem());ok(M.clues.includes(memo.clue)&&M.runs===1,id+' memory not stored');
 await p.click('[data-a=restart]');ok(await p.locator('.deja').count()===1,id+' intro lacks deja line');await p.click('[data-a=start]');
 // คดีที่มีฉากเปิดเรื่อง (K.firstNode เช่น s11): เลือกผ่านฉากก่อนจึงมีแท็บ
 // หลักฐานจากความจำต้องไม่ถูกนับตั้งแต่เริ่ม ตรวจก่อนเลือกในฉาก เพราะฉากเปิดเรื่องแจกหลักฐานของรอบนี้เอง
 const inNode=(await S()).phase==='node';
 if(inNode){ok(await p.evaluate(()=>CASE.cnt(__game.S,'boss')+__game.S.clues.length)===0,id+' remembered clues counted as evidence');
  while((await S()).phase==='node')await p.locator('[data-a=pick]:not([disabled])').first().click();}
 await p.click('[data-tab=file]');ok(await p.locator('.clue.mem').count()>0,id+' file lacks remembered rows');
 if(!inNode)ok(await p.evaluate(()=>CASE.cnt(__game.S,'boss')+__game.S.clues.length)===0,id+' remembered clues counted as evidence');
 await openMemo();const mb=p.locator('[data-a=ans][data-k=m]');ok(await mb.count()===1,id+' memo missing on second run ('+memo.w+')');
 if(await mb.count()){await mb.click();const s4=await S();ok(s4.clues.includes(memo.clue),id+' memo gave no clue');ok(s4.talk[memo.w]>=(typeof memo.next==='number'?memo.next:memo.i+1),id+' memo did not jump');}
 await p.evaluate(()=>document.querySelector('[data-tab=people]').click());await p.evaluate(()=>{});
 await p.goto(URL);await p.evaluate(()=>{});await p.evaluate(()=>{document.querySelector('[data-a=menu]')?.click();document.querySelector('#main [data-a=book]')?.click()});
 if(!await p.locator('[data-a=forget]').count()){await p.evaluate(id=>{const S=__game.S;S.phase='intro';document.querySelector('[data-tab=dorm]').click()},id);await p.evaluate(()=>{document.querySelector('[data-a=menu]')?.click();document.querySelector('#main [data-a=book]')?.click()})}
 ok(await p.locator(`[data-a=forget][data-id=${id}]`).count()===1,id+' forget button missing');await p.click(`[data-a=forget][data-id=${id}]`);
 ok(await p.evaluate(id=>!localStorage.getItem(CASES[id].save+'_mem'),id),id+' memory not cleared');await p.click('#home');
 await p.click(`[data-a=season][data-id=${id}]`);await p.evaluate(()=>{document.querySelector('[data-a=restart]')?.click();document.querySelector('[data-a=start]')?.click()});
 await openMemo();ok(await p.locator('[data-a=ans][data-k=m]').count()===0,id+' memo still visible after clearing');
 console.log(`ok   (d) ความจำ: ลางสังหรณ์ที่ ${memo.w} โผล่รอบสอง ได้ ${memo.clue} ล้างความจำแล้วหายไป`);
 }
 // ---------- (e) ความสำเร็จ ----------
 await boot(id);await p.evaluate(()=>localStorage.removeItem('dormcase_ach'));
 // จบดีที่สุดบางตอนต้องมีเงื่อนไขนอกหลักฐาน (ตอนที่ 6: คนในบ้านของเขายอมพูด)
 // ตอนที่ 7: ของบนบันทึกมาจากคืนที่แผนเดินจริง (ครบสามอย่าง) ไม่ได้มาจากแฟ้มอย่างเดียว
 const GOODF={s42:{call42:1,saved:1},s41:{call41:1,saved:1},s40:{call40:1,saved:1,fell:1},s39:{call39:1,saved:1},s38:{call38:1,saved:1},s37:{call37:1,saved:1},s36:{call36:1,saved:1},s35:{call35:1},s34:{call27:1},s33:{call27:1,vow:1},s32:{lamp:1,mai:1},s31:{sign:1},s30:{mom:1},s29:{otesafe:1},s28:{told:1,bar:1,called:1,asked:1},s27:{sold:1,given:1,back:1},s26:{two:1,real:1,b_test:1,b_num:1},s25:{read:1},s24:{read:1},s23:{named:1},s22:{st_klin:'ok',st_loet:'ok',st_wasan:'ok'},s21:{era_klin:1,era_wasan:1,era_choei:1},s20:{cop:1,held:1},s19:{cop:1,nik:'safe',pass:'ask'},s18:{cop:1,block:'run'},s17:{backup:1,tin:'safe'},s16:{trust:1,script:'im',up_nine:1,up_tonkla:1,up_aum:1,up_lin:1},s6:{mukTurn:1},s7:{pukTurn:1},s10:BEST10().flags,s12:{phuStay:1,bed:'nuan',beenClinic:1},s13:{hold:'im',told:'self'},s14:{boyOut:1,boyAt:8,keep:'im',warm:1},s15:{kept:6,keep:'im'}}[id]||{},GOODS={s42:{ask:{elder:{ok:1,a:'big'},line:{ok:1,a:'liv'},copy:{ok:1,a:'renu'}},hr:33,cond:60},s41:{ask:{shrimp:{ok:1,a:'box'},coffin:{ok:1,a:'kp'},kanda:{ok:1,a:'hosp'}},hr:33,cond:60},s40:{ask:{know:{ok:1,a:'k5'},early:{ok:1,a:'k1'},lamai:{ok:1,a:'k5'}},hr:33,cond:60},s39:{ask:{smoke:{ok:1,a:'people'},drum:{ok:1,a:'thid'},script:{ok:1,a:'mali'}},hr:33,cond:60},s38:{ask:{who:{ok:1,a:'chandee'},place:{ok:1,a:'mill'},gone:{ok:1,a:'phueng'}},hr:33,cond:60},s37:{ask:{who:{ok:1,a:'chod'},gain:{ok:1,a:'self'},where:{ok:1,a:'xray'}},hr:33,cond:60},s36:{ask:{who:{ok:1,a:'rain'},exit:{ok:1,a:'back'},days:{ok:1,a:'zero'}},hr:30,cond:60},s35:{ask:{how:{ok:1,a:'tasks'},step:{ok:1,a:'x18'},who:{ok:1,a:'big'}},hr:30,cond:60},s34:{ask:{when:{ok:1,a:'before3'},who3:{ok:1,a:'pong'},why:{ok:1,a:'names'}},hr:30,cond:60},s33:{ask:{own:{ok:1,a:'alive'},when:{ok:1,a:'before'},match:{ok:1,a:'swap'}},hr:30,cond:60},s32:{ask:{times:{ok:1,a:'two'},where:{ok:1,a:'tunnel'},want:{ok:1,a:'one'}},hr:30,cond:60},s31:{ask:{extra:{ok:1,a:'origin'},ask:{ok:1,a:'guard'},empty:{ok:1,a:'dech'}},hr:30,cond:60},s30:{ask:{how:{ok:1,a:'hit'},when:{ok:1,a:'pre'},who:{ok:1,a:'narong'}},hr:30,cond:60},s28:{hr:30,cond:60},s29:{gp:{line:9,market:19,dorm:12,stud:3,far:20},hr:30,cond:60},s27:{hr:30,cond:60},s26:{hr:30,cond:60},s25:{hr:30,cond:60,ph:{o:[],run:1,miss:0}},s24:{hr:30,cond:60,lt:{m:{},run:1,miss:0}},s23:{wl:{v:{out:0,old:1,kit:0,lin:0,ward:0},run:1,miss:0},hr:30,cond:60},s22:{hr:30,cond:60},s21:{hr:30,cond:60},s20:{hr:30,cond:60},s19:{hr:30,cond:60},s18:{sc:{cur:1,pick:{},done:{1:1,2:1,3:1,4:1},miss:0,msg:''},hr:30,cond:60},s17:{tp:{put:{p1:'l1',p2:'l3',p3:'l5',p4:'l6',p5:'l8'},sel:{},miss:0,done:1},hr:30,cond:60},s16:{cc:{v:{},sel:{},miss:0,done:1,past:{}}},s14:{cc:{off:20,put:{mok:'vendMok',wee:'camWee',tin:'liveTin',bua:'seatBua',chet:'callChet',fang:'chatFang',darin:'none'},sel:{},miss:0,done:1},hr:30},s15:{cc:{put:{lib:{m:'live',c:'libPost'},pin:{m:'live',c:'pinPost'},bug:{m:'back',c:'shotMild'},stair:{m:'back',c:'noNoti'},gone:{m:'sched',c:'draftList'},mon:{m:'sched',c:'draftList'},sold:{m:'live',c:'loginPhone'}},hand:1,done:1,miss:0,sel:{}}},s10:{cc:BEST10().cc},s13:{cc:{out:{boonma:'boonAlive',chai:'chaiHip',sit:'sitAge',porn:'pornTall',dang:'dangDate'},fit:{tall:'mirrorLow',age:'terdAge',scar:'appendix'},name:1,miss:0,shut:0,sel:{}}},s12:{cc:{p:{mild:1,ohm:1,tarn:1,keng:1},miss:0,hush:0,sel:{}}},s7:{op:{run:{i:6,res:{},rec:{voice:1,money:1,docs:1},fake:0,ab:0,fall:null,esc:0,framed:0,cur:null,on:1}}}}[id]||{};
 const win=async()=>{await boot(id,true);const ex=await p.evaluate(()=>({day:Math.min(6,(CASE.earlyDay||7)-1),...(CASE.chain?{chain:CASE.chain.acts.map(a=>a.id)}:{})}));await set({...ex,slot:1,trust:70,heat:0,phase:'play',flags:{...GOODF},...JSON.parse(JSON.stringify(GOODS)),clues:await p.evaluate(()=>Object.keys(CASE.C))},'file');
   await p.evaluate(f=>{__fill(f);__submit()},TRUE[id]);await p.locator('[data-a=pick]').first().click();
   // ฉากเผชิญหน้าบางคดีมีหลายจังหวะ (s11): เลือกข้อแรกต่อจนถึงตอนจบ
   for(let i=0;i<16&&(await S()).phase==='node';i++)await p.locator('[data-a=pick]:not([disabled])').nth(id==='s29'&&['f3','f4'].includes((await S()).node)?1:id==='s42'&&(await S()).node==='f3'?2:id==='s28'&&(await S()).node==='f4'?2:0).click()};
 await win();const a1=await p.evaluate(()=>__game.achAll());ok(a1.clean&&a1.early&&a1.cards,id+' achievements not earned '+JSON.stringify(a1));
 await p.waitForTimeout(200);ok((await p.locator('#achtoast').getAttribute('class')).includes('on'),id+' no toast');
 await p.waitForTimeout(3200*Object.keys(a1).length);
 await p.evaluate(()=>{document.getElementById('achtoast').textContent=''});await win();const a2=await p.evaluate(()=>__game.achAll());
 await p.waitForTimeout(300);ok(JSON.stringify(a1)===JSON.stringify(a2)&&(await p.locator('#achtoast').textContent())==='',id+' achievement fired twice');
 console.log('ok   (e) ความสำเร็จรอบแรก',Object.keys(a1).join(','),'· รอบสองไม่ซ้ำ');
 // ---------- (f) ภาพสรุปไปแชร์ ----------
 const card=await p.evaluate(async()=>{const {cv,drawn}=await __game.shareCard(),g=cv.getContext('2d'),d=g.getImageData(0,0,cv.width,cv.height).data;let lit=0;const cols=new Set();
   for(let i=0;i<d.length;i+=4*97){const k=d[i]<<16|d[i+1]<<8|d[i+2];cols.add(k);if(k!==0x0e1a22)lit++}
   const T=CASE.truth,names=[T.boss,T.hand].map(w=>CASE.P[w].name);
   return {w:cv.width,h:cv.height,lit,samples:Math.floor(d.length/4/97),cols:cols.size,bad:drawn.filter(t=>names.some(n=>t.includes(n))),drawn,png:cv.toDataURL('image/png')}});
 ok(card.w===1080&&card.h===1350,id+' card size');ok(card.lit/card.samples>.25&&card.cols>8,id+' card looks blank '+card.lit+'/'+card.samples);ok(!card.bad.length,id+' card names culprit: '+card.bad);
 if(SP)require('fs').writeFileSync(`${SP}/share_${id}.png`,Buffer.from(card.png.split(',')[1],'base64'));
 console.log(`ok   (f) ภาพแชร์ ${card.w}x${card.h} พิกเซลที่ไม่ใช่พื้น ${Math.round(card.lit*100/card.samples)}% สี ${card.cols} ข้อความ ${card.drawn.length} บรรทัด ไม่มีชื่อคนร้าย`);
}
console.log('errors',errs.slice(0,5),'pass',good,'fail',bad);await b.close();process.exit(bad||errs.length?1:0)})()
