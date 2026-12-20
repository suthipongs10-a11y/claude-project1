// node tests/s7.js  ตรวจกลไกของตอนที่ 7 (วางกับดัก: กระดานแผน คืนวันศุกร์ หนอนในทีม)
// 1 คำบนกระดาน (พร้อม เสี่ยง ยังไม่มีทางหนี) ตรงกับผลจริงเมื่อรู้จุดอ่อนครบ ไม่เคยบอกว่าพังทั้งที่ผลจริงผ่าน และคำบนหน้าจอตรงกับค่าที่คิด (ไฟล์ล้วน 3000 สถานะสุ่ม + หน้าจอ)
// 2 แผนสำรองที่เลือกไว้คือแผนสำรองที่ขึ้นตอนขั้นนั้นสะดุด ปุ่มเดียว กดแล้วขั้นนั้นรอด ขั้นที่พังไม่มีปุ่มแผนสำรอง
// 3 หนอนส่งข่าวเฉพาะเมื่ออยู่ในทีมและยังไม่ถูกเปิดโปง (ระแวงรายคืน และของปลอมคืนวันศุกร์)
// 4 ป้ายบนกระดานและปุ่มไม่บอกชื่อหลักฐานที่ยังไม่ได้ และไม่บอกจุดอ่อนที่ยังไม่รู้
// 5 ข้อสรุปสำคัญทุกข้อมีแหล่งที่ไม่พึ่งการจับโกหก อำนาจเจ้าของหอ เหตุสุ่ม หรือมินิเกม (ไฟล์ล้วน)
// 6 เซฟเก่าที่ยังไม่มีสถานะแผนเปิดได้ เล่นถึงคืนวันศุกร์ด้วยกระดานว่างได้ และเปิดตอนนี้โหลดเฉพาะไฟล์ของตอนนี้
// 7 สองเส้นทางถึงจบดีที่สุด (หนอนถูกป้อนข่าวกลับ / ไม่เคยชวนหนอน)
const vm=require('vm'),fs=require('fs'),cp=require('child_process');
const {INPAGE}=require('./lib');
let bad=0;const ok=(c,m)=>{if(!c)bad++;console.log((c?'ok  ':'FAIL')+' '+m)};
const W={CASES:{}};vm.createContext(W);W.window=W;for(const f of ['case7.js','life7.js'])vm.runInContext(fs.readFileSync(f,'utf8'),W);
const K=W.CASES.s7,X=K.plan,C=K.C;
// ---------- 1 กระดานตรงกับผลจริง (ไฟล์ล้วน) ----------
let rnd=12345;const r=()=>(rnd=(rnd*1103515245+12345)%2147483648)/2147483648,pick=a=>a[Math.floor(r()*a.length)];
const RC=['maiStamp','shopStamp','maiReal','wanKey','backDoor','guardShift','nuanCopy','safeCode','safeSpot','oatLucky','trapDraft','backGate','cashSerial','modPlan','oatGreed','sriGuard','stampFlaw','kedNerve','meenFace','morFace','tonHands','riderApp','wanFear','pukTell','tongPlan','maiTell'];
const FL=['in_ked','in_meen','in_mor','in_mai','in_ton','in_rider','in_wan','pukTurn','in_tong','maiOut','maiTurned','riderPaid','morCall','tongTamed','modMet','nuanIn'];
const mk=(all)=>{const S={clues:all?Object.keys(C):RC.filter(()=>r()<.5),flags:{},stk:{oat:Math.floor(r()*80)},day:3,slot:0,phase:'play'};
  FL.forEach(f=>{if(r()<.6)S.flags[f]=1});Object.keys(X.CAND).forEach(()=>{});['ked','meen','mor','mai','ton','rider','wan','puk','tong'].forEach(w=>S.stk['l_'+w]=Math.floor(r()*6));
  const o=X.O(S);Object.keys(X.CAND).forEach(rl=>{const w=pick([null,...X.CAND[rl]]);if(w&&!Object.values(o.team).includes(w))o.team[rl]=w});
  X.RUN.forEach(k=>{const st=X.SD[k],p=o.steps[k],tm=Object.values(o.team).filter(Boolean);p.w=r()<.85&&tm.length?pick(tm):null;p.p=st.props.filter(()=>r()<.5).map(x=>x.id);p.c=r()<.7?pick(st.cons).id:null;if(r()<.3)o.rh[k]=1});return S};
const WORD={clean:'พร้อม',wobble:'เสี่ยง',break:'ยังไม่มีทางหนี'};
let n1=0,mis=[],over=[],word=[],cov=[];const seenO={clean:0,wobble:0,break:0};
for(let i=0;i<3000;i++){const all=i%3===0,S=mk(all);for(const k of X.RUN){const rd=X.ready(S,k),tr=X.truth(S,k);n1++;seenO[tr]++;
  if(rd.w!==WORD[rd.o])word.push(k+' '+rd.o+' '+rd.w);
  if(all&&rd.o!==tr)mis.push(k+' ready '+rd.o+' truth '+tr+' '+rd.why);
  if(tr==='clean'&&rd.o!=='clean')over.push(k+' '+rd.o);
  const known=X.issues(S,k).filter(x=>x.known);if(!known.length&&rd.o!=='clean')over.push(k+' no known but '+rd.o);
  const c=X.conOf(S,k),is=X.issues(S,k);if(is.length&&c&&is.every(x=>c.cover.includes(x.k))&&tr!=='wobble')cov.push(k)}}
ok(!mis.length,`รู้จุดอ่อนครบแล้ว คำบนกระดานตรงกับผลจริงทุกครั้ง (${n1} ขั้น ผลจริง ${JSON.stringify(seenO)}) `+mis.slice(0,3).join(' | '));
ok(!over.length,'กระดานไม่เคยเตือนเกินจริง (ผลจริงผ่านแต่กระดานบอกว่าเสี่ยงหรือพัง) '+over.slice(0,3).join(' | '));
ok(!word.length,'คำบนกระดานตรงกับระดับเสมอ '+word.slice(0,3).join(' | '));
ok(!cov.length&&seenO.wobble>100&&seenO.break>100&&seenO.clean>100,'แผนสำรองที่ครอบคลุมจุดอ่อนทุกข้อทำให้ขั้นนั้นสะดุดแต่รอดเสมอ '+cov.slice(0,3).join(' '));
// ---------- 3 หนอน (ไฟล์ล้วน) ----------
{const base=f=>{const S={clues:[],flags:{in_mai:1,...f},stk:{oat:20,l_mai:3},day:2,slot:3,heat:10,phase:'play'};return S};
 const night=S=>{let got=0;const nx=K.nightly(S,{apply:fx=>{got+=(fx.stk||{}).oat||0;return 'x'}});return got};
 const cases=[['ไม่อยู่ในทีม',{},0],['อยู่ในทีม ยังไม่ถูกเปิดโปง',{},1,1],['ถูกเปิดโปงแล้วป้อนข่าวกลับ',{maiExposed:1,maiTurned:1},0,1],['ให้ออกจากทีม',{maiExposed:1,maiOut:1},0,1]];
 const res=cases.map(([t,f,want,team])=>{const S=base(f);if(team)X.O(S).team.tech='mai';const lk=X.leakNow(S)?1:0,d=night(S);
   // คืนวันศุกร์: เริ่มแผนแล้วของที่ได้เป็นของปลอมเฉพาะเมื่อข่าวรั่ว
   const n=K.N.r0(S),c=n.choices[0].r(S);const fake=X.R(S).fake;return {t,ok:lk===want&&(want?d===8:d===0)&&fake===want,lk,d,fake}});
 ok(res.every(x=>x.ok),'หนอนส่งข่าวเฉพาะเมื่ออยู่ในทีมและยังไม่ถูกเปิดโปง: '+res.map(x=>`${x.t} รั่ว ${x.lk} ระแวง +${x.d} ของปลอม ${x.fake}`).join(' · '));
 // ระแวงจากความถูกจับตาเป็นอีกทางหนึ่ง ไม่ใช่ข่าวรั่ว
 const S=base({});S.heat=45;ok(night(S)===5&&!X.leakNow(S),'ถูกจับตาสูงเพิ่มระแวงคืนละ 5 โดยไม่มีหนอน')}
// ---------- 5 แหล่งของข้อสรุปสำคัญ (ไฟล์ล้วน) ----------
{const src={};const add=(c,how)=>[].concat(c||[]).forEach(x=>{(src[x]=src[x]||[]).push(how)});
 K.PLACES.forEach(pl=>pl.steps.forEach((s,i)=>add(Array.isArray(s)?s[0]:s.r[0],'ins:'+pl.id+i)));
 Object.keys(K.T).forEach(w=>K.T[w].forEach((st,i)=>{if(st.g)add(st.g[2].clue,'talk:'+w+i);if(st.p)add(st.p[2].clue,'press:'+w+i);if(st.lie)add(st.lie.ok[1].clue,'LIE:'+w)}));
 const mock=()=>({clues:Object.keys(C),flags:{},stk:{oat:10},day:3,slot:0,phase:'play'});
 Object.keys(K.N).forEach(id=>{let n;try{n=K.N[id](mock())}catch(e){return}(n.choices||[]).forEach(c=>{const x=Array.isArray(c.r)?c.r:null;if(x&&x[1])add(x[1].clue,'node:'+id)})});
 K.acts.forEach(a=>{try{const x=a.r(mock());add(x[1].clue,'act:'+a.id)}catch(e){}});
 // ของจากคืนวันศุกร์มาจากแผนที่เดินจริง
 ['oatRecord','envRecord','docsPhoto','wiraStamp'].forEach(c=>add(c,'run'));
 // ข้อสรุปห้าช่องและทุกชิ้นที่เส้นทางจบดีที่สุดสองทางต้องใช้
 const KEY=['nuanCopy','poa','floodForm','queueTicket','nuanStay','nuanHosp','pukDesk','pukTell','pukTurn','guardShift','safeSpot','backDoor','oatLucky','shopStamp','modNeed','lateCall','maiSeen','maiConfess','maiReal','maiTell','trapDraft','safeCode','debtSlip','debtSold','stampFlaw','cashSerial','oatGreed','backGate','modPlan','sriGuard','wanKey','wanFear','kedNerve','tonHands','riderApp','tongPlan','specialQueue','oatRecord','envRecord','docsPhoto'];
 const weak=KEY.filter(c=>!(src[c]||[]).some(h=>!h.startsWith('LIE')));
 ok(!weak.length,`ข้อสรุปสำคัญ ${KEY.length} ชิ้นมีแหล่งที่ไม่พึ่งการจับโกหก อำนาจ หรือเหตุสุ่ม `+weak.join(' '));
 const noSrc=Object.keys(C).filter(c=>!src[c]&&!['maiDel','oatSlip','wiraTie'].includes(c)&&!(K.snoop&&Object.values(K.snoop).flat().some(x=>x===c||x.c===c))&&!K.cam.some(x=>x.clue===c));
 ok(!noSrc.length,`หลักฐานทุกชิ้น (${Object.keys(C).length}) มีทางได้ในเกม `+noSrc.join(' '));
 // รหัสเซฟอนุมานได้โดยไม่ต้องได้ตัวเลขจากใคร: รอยนิ้วบนแป้นกับเลขมงคล
 const S={clues:['safeSpot','oatLucky'],flags:{},stk:{}};ok(X.SD.safe.props.find(x=>x.id==='code').need(S)&&K.mg.find(h=>h.id==='safe7').cfg.code==='0309','รหัสเซฟใช้ได้จากรอยนิ้วบนแป้นกับเลขมงคล (ไม่ต้องจับโกหกน้ำหวาน)')}
// ---------- หน้าจอ ----------
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:860}});await p.addInitScript(INPAGE);
const errs=[];p.on('pageerror',e=>errs.push(e.message));const URL='file://'+process.cwd()+'/index.html';
const boot=async(q,set,clues)=>{await p.goto(URL+q);await p.evaluate(()=>{localStorage.clear();localStorage.setItem('dormcase_cur','s7')});await p.reload();await p.click('[data-a=start]');
  await p.evaluate(([s,c])=>{const S=__game.S,st0={...S.stk};Object.assign(S,s);S.flags={...(s.flags||{})};S.stk={...st0,...(s.stk||{})};S.clues=c==='all'?Object.keys(CASE.C):c;localStorage.setItem(CASE.save,JSON.stringify(S))},[set,clues]);await p.reload()};
const tab=async t=>{await p.locator(`[data-tab=${t}]`).click({timeout:2000}).catch(()=>{})};
// ---------- 1b คำบนหน้าจอตรงกับค่าที่คิด ----------
{const TEAM={buyer:'ked',tech:'ton',eye:'meen',ins:'wan'},FLG={in_ked:1,in_ton:1,in_meen:1,in_wan:1,pukTurn:1,modMet:1};
 await boot('?norand=1',{day:4,slot:0,phase:'play',flags:FLG,op:{team:TEAM,steps:{meet:{w:'ked',p:[],c:'walk'},enter:{w:'wan',p:['backkey'],c:null},talk:{w:'ked',p:['nuancopy'],c:'cue'},safe:{w:'ton',p:['code'],c:'readaloud'},env:{w:'meen',p:[],c:'pukcall'},raid:{w:'meen',p:[],c:'early'}},rh:{}}},['oatGreed','backDoor','nuanCopy','safeCode','kedNerve','guardShift']);
 await tab('dorm');await p.locator('[data-a=sheet][data-s=plan]').click();
 const scr=await p.evaluate(()=>{const S=__game.S,X=CASE.plan;return {ui:[...document.querySelectorAll('#sheet .chl .rdy')].map(e=>e.textContent),calc:X.RUN.map(k=>X.ready(S,k).w),tr:X.RUN.map(k=>X.truth(S,k))}});
 ok(scr.ui.join()===scr.calc.join(),'กระดานบนหน้าจอแสดงคำตรงกับค่าที่คิด: '+scr.ui.join(' · ')+' (ผลจริง '+scr.tr.join(' ')+')');
 // ---------- 4 ป้ายบนกระดานไม่บอกจุดอ่อนหรือหลักฐานที่ยังไม่รู้ ----------
 await boot('?norand=1',{day:2,slot:0,phase:'play',flags:{in_ked:1,in_ton:1,in_meen:1,in_mai:1,in_wan:1},op:{team:{buyer:'ked',tech:'mai',eye:'ton',ins:'wan'}}},['maiStamp']);
 await tab('dorm');await p.locator('[data-a=sheet][data-s=plan]').click();let txt=await p.evaluate(()=>document.querySelector('#sheet').innerText);
 for(const st of ['meet','enter','talk','safe','env','raid']){await p.locator(`#sheet [data-a=kx][data-k=step][data-st=${st}]`).click();txt+=await p.evaluate(()=>document.querySelector('#sheet').innerText);await p.locator('#sheet [data-a=kx][data-k=back]').click()}
 const have=['maiStamp'],titles=Object.keys(C).filter(c=>!have.includes(c)).map(c=>C[c].t).filter(t=>t.length>=4&&txt.includes(t));
 const weakT=Object.values(X.WEAK).map(w=>w.t).filter(t=>txt.includes(t)),hidden=['จุดผิดที่คนรู้จักตรานี้','ยามตึกเดินตรวจชั้นสอง','เสี่ยจะยื่นเอกสารให้ผู้ซื้อเซ็น','พี่ปุ๊กโทรเตือนเสี่ย'].filter(t=>txt.includes(t));
 ok(!titles.length&&!weakT.length&&!hidden.length,'กระดานไม่บอกชื่อหลักฐานที่ยังไม่ได้ และไม่บอกจุดอ่อนที่ยังไม่รู้ '+[...titles,...weakT,...hidden].slice(0,3).join(' | '));
 ok(/จุดอ่อน: ยังไม่รู้/.test(txt),'คนที่ยังไม่รู้จุดอ่อน กระดานเขียนว่ายังไม่รู้');
 await p.locator('#sheet button[data-a=close]').click();
 const btn=await p.evaluate(()=>[...document.querySelectorAll('#main button')].filter(b=>b.offsetParent).map(b=>b.innerText.trim()));const KT=['debtSlip','stampMold','maiConfess','trapDraft','safeCode','lateCall'].map(c=>C[c].t);
 ok(btn.every(t=>t)&&!btn.some(t=>KT.some(k=>t.includes(k))),'ทุกปุ่มบนหน้าหลักมีป้าย ไม่มีป้ายไหนบอกชื่อหลักฐานของหนอน '+btn.length+' ปุ่ม')}
// ---------- 2 แผนสำรองที่เลือกคือแผนที่ขึ้น ----------
{const TEAM={buyer:'ked',tech:'ton',eye:'meen',ins:'wan'},FLG={in_ked:1,in_ton:1,in_meen:1,in_wan:1,pukTurn:1,modMet:1};
 const STEPS={meet:{w:'ked',p:[],c:'walk'},enter:{w:'wan',p:['backkey'],c:'sritea'},talk:{w:'ked',p:['nuancopy'],c:'cue'},safe:{w:'ton',p:['code'],c:'readaloud'},env:{w:'meen',p:[],c:'pukcall'},raid:{w:'meen',p:[],c:'early'}};
 const CL=['oatGreed','backDoor','nuanCopy','safeCode','sriGuard'];const out=[];
 for(const [i,k] of ['meet','enter','talk','safe','env','raid'].entries()){
  await boot('?norand=1',{day:5,slot:3,phase:'node',node:'r'+(i+1),after:'sleep',flags:FLG,stk:{l_wan:3},op:{team:TEAM,steps:STEPS,rh:{},run:{i,res:{},rec:{},fake:0,ab:0,fall:null,esc:0,framed:0,cur:null,on:1}}},CL);
  const s=await p.evaluate(k=>{const S=__game.S,X=CASE.plan,c=X.conOf(S,k),bs=[...document.querySelectorAll('[data-a=pick]')].map(b=>b.firstChild.textContent.trim());return {tr:X.truth(S,k),con:c&&c.l,bs}},k);
  const sb=s.bs.filter(t=>t.startsWith('แผนสำรอง'));
  await p.locator('[data-a=pick]',{hasText:'แผนสำรอง'}).first().click().catch(()=>{});
  const a=await p.evaluate(k=>({res:CASE.plan.R(__game.S).res[k],last:(__game.S.last||{}).text||''}),k);
  out.push({k,ok:s.tr==='wobble'&&sb.length===1&&sb[0]==='แผนสำรอง: '+s.con&&a.res==='fixed'&&a.last.includes(s.con),t:`${k}: ${sb[0]} → ${a.res}`+(s.tr==='wobble'&&sb.length===1?'':' ['+s.tr+' '+s.bs.join('|')+']')})}
 ok(out.every(x=>x.ok),'ขั้นที่สะดุดขึ้นแผนสำรองที่เลือกไว้ปุ่มเดียว และกดแล้วรอด: '+out.map(x=>(x.ok?'':'FAIL ')+x.t).join(' · '));
 // ขั้นที่พัง (ไม่มีแผนสำรองที่ครอบคลุม): ไม่มีปุ่มแผนสำรอง
 await boot('?norand=1',{day:5,slot:3,phase:'node',node:'r4',after:'sleep',flags:FLG,op:{team:TEAM,steps:{...STEPS,safe:{w:'ton',p:[],c:'spill'}},rh:{},run:{i:3,res:{},rec:{},fake:0,ab:0,fall:null,esc:0,framed:0,cur:null,on:1}}},CL.filter(c=>c!=='safeCode'));
 const br=await p.evaluate(()=>({tr:CASE.plan.truth(__game.S,'safe'),bs:[...document.querySelectorAll('[data-a=pick]')].map(b=>b.innerText.replace(/\n/g,' / '))}));
 ok(br.tr==='break'&&!br.bs.some(t=>t.startsWith('แผนสำรอง')),'ขั้นที่พังไม่มีปุ่มแผนสำรอง มีแต่ทางด้นสด: '+br.bs.join(' | '))}
// ---------- 6 เซฟเก่าและไฟล์เฉพาะตอน ----------
{const q=await b.newPage();await q.addInitScript(INPAGE);const e2=[];q.on('pageerror',e=>e2.push(e.message));const got=[];q.on('request',x=>{const m=/\/(case|life)(\d+)\.js/.exec(x.url());if(m)got.push(m[1]+m[2])});
  await q.goto(URL);await q.evaluate(()=>{localStorage.clear();localStorage.setItem('dormcase_cur','s7');
    localStorage.setItem('dormcase_s7',JSON.stringify({v:2,phase:'play',day:5,slot:2,money:2500,trust:55,heat:10,cond:60,clues:['floodForm','queueTicket'],flags:{in_ked:1},talk:{nuan:1},place:{},seed:9}))});got.length=0;await q.reload();
  await q.waitForFunction(()=>window.__game&&__game.S);
  const r=await q.evaluate(()=>({id:CASE.id,d:__game.S.day,hud:document.querySelector('#stats').innerText.includes('เสี่ยระแวง'),panel:!!document.querySelector('.foep')}));
  await q.locator('[data-tab=dorm]').click();await q.locator('[data-a=sheet][data-s=plan]').click();const sh=await q.evaluate(()=>document.querySelector('#sheet').innerText.includes('หกขั้น'));await q.locator('#sheet button[data-a=close]').click();
  ok(r.id==='s7'&&r.d===5&&r.hud&&sh&&!e2.length,'เซฟที่ยังไม่มีสถานะแผนเปิดได้ วันที่ '+r.d+' แถบระแวงขึ้น กระดานเปิดได้ '+e2.slice(0,2));
  ok(got.length&&got.every(g=>g.endsWith('7')),'เปิดตอนที่ 7 โหลดเฉพาะไฟล์ของตอนนี้ '+got.join(','));
  // เล่นต่อถึงคืนวันศุกร์ด้วยกระดานว่าง
  await q.evaluate(()=>{__game.S.slot=3;__game.S.phase='dusk';__game.render()});await q.locator('[data-a=dusk]').click();await q.evaluate(()=>__chat('ignore'));
  for(let i=0;i<10&&await q.evaluate(()=>__game.S.phase==='node');i++)await q.locator('[data-a=pick]:not([disabled])').last().click();
  await q.locator('button:not([disabled])',{hasText:'รอให้เช้า'}).first().click({timeout:2000}).catch(()=>{});
  const e=await q.evaluate(()=>({d:__game.S.day,res:CASE.plan.R(__game.S).res,ph:__game.S.phase}));
  ok(e.d===6&&e.res.meet==='lost'&&!e2.length,'กระดานว่าง: คืนวันศุกร์จบที่ขั้นแรกแล้วถึงเช้าวันที่ 6 ได้ '+JSON.stringify(e.res)+' '+e2.slice(0,2));await q.close()}
ok(!errs.length,'ไม่มีข้อผิดพลาดในหน้า '+errs.slice(0,3));
await b.close();
// ---------- 7 สองเส้นทางถึงจบดีที่สุด ----------
for(const m of ['turned','clean']){let o='',code=0;try{o=cp.execFileSync('node',['tests/route_s7.js','-',m],{encoding:'utf8',timeout:240000})}catch(e){o=String(e.stdout||'');code=e.status||1}
  const end=(/ตอนจบ: ([^|]+)\|/.exec(o)||[])[1]||'?',sub=(/สรุปถูก (\d)/.exec(o)||[])[1];ok(!code&&/ข้าวต้มหมดหม้อ/.test(end)&&sub==='5',`เส้นทาง ${m}: ${end.trim()} สรุปถูก ${sub}/5`)}
console.log('fail',bad);process.exit(bad?1:0)})();
