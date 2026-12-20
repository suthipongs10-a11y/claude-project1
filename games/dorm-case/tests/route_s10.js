// node tests/route_s10.js [โฟลเดอร์ภาพ|-] [good|none|hostile]  เส้นทางจบดีของตอนที่ 10 เปิดด้วย ?norand=1&seed=1 ทุกปุ่มกดผ่านหน้าจอจริง
// good: เซฟตอน 1–9 จบดีทุกตอนและเรื่องส่วนตัวจบดี (คนยืนข้างคุณมาก) · none: ไม่มีเซฟเก่า (การ์ดเปิดเรื่องเลือกข้อแรก)
// hostile: เซฟตอน 1–9 จบไม่ดี (ปอถูกประจาน ยายแก้วยังรอ สารวัตรพาไปสอบสวน) แล้วไปขอโทษจนคนกลับมายืนข้างคุณ
// ต้องถึงตอนจบ “บ้านที่ยืนได้เพราะคน” (good, none) หรือตอนจบดีข้อใดข้อหนึ่ง (hostile) สรุปถูกครบห้าช่อง ไม่มีข้อหาไหนพัง
// ทุกช่วง ผู้เล่นตามแผน: โทรศัพท์สายที่ป้ายบอกว่าได้ครบ → วางกระดาน → ซ้อม/โทรซ้อม → ขอโทษคนที่ต้องใช้ → คุยคนที่ยังมีเรื่อง (จับโกหกเมื่อถือของตรง) → ตรวจสถานที่
// ในศาลลุกขึ้นว่าความเอง: คัดค้านเมื่อมีเหตุ ซักค้านด้วยประโยคที่เท็จกับของที่แย้ง ถามวีระด้วยเอกสารที่ตรงคำถาม
const SP=process.argv[2]&&process.argv[2]!=='-'?process.argv[2]:null,MODE=process.argv[3]||'none';
const {INPAGE,TRUE}=require('./lib');
const SAVES=n=>n===1?'dormcase2':'dormcase_s'+n;
const GOODE={1:'best',2:'best',3:'best',4:'best',5:'best',6:'best',7:'best',8:'best',9:'best'},BADE={1:'goat',2:'goat',3:'goat',4:'goat',5:'goat',6:'goat',7:'goat',8:'goat',9:'porblame'};
const ARCS={1:['sri','ton'],2:['sri','ton'],3:['meen','sri'],4:['meen','nuan'],5:['nuan'],6:['jam','nuan'],7:['sri'],8:['jam','meen','ton']};
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const W=+process.env.W||420;const p=await b.newPage({viewport:{width:W,height:900},deviceScaleFactor:1});await p.addInitScript(INPAGE);
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()==='error'&&errs.push(m.text()));
await p.goto((process.env.BASE||'file://'+process.cwd()+'/index.html')+'?norand=1&seed=1');
await p.evaluate(({MODE,GOODE,BADE,ARCS})=>{localStorage.clear();localStorage.setItem('dormcase_cur','s10');const sv=n=>n===1?'dormcase2':'dormcase_s'+n;
  if(MODE==='good')for(let n=1;n<=9;n++){localStorage.setItem(sv(n)+'_ends',JSON.stringify([GOODE[n]]));if(ARCS[n])localStorage.setItem(sv(n)+'_arcs',JSON.stringify(Object.fromEntries(ARCS[n].map(w=>[w,{m:1,b:3,done:1}]))))}
  if(MODE==='good')localStorage.setItem('dormcase_s9',JSON.stringify({v:2,day:7,flags:{porRec:1,pimHeard:1},cc:{sus:20}}));
  if(MODE==='hostile'){for(let n=1;n<=9;n++)localStorage.setItem(sv(n)+'_ends',JSON.stringify([BADE[n]]));localStorage.setItem('dormcase_s9',JSON.stringify({v:2,day:7,flags:{porExp:1},cc:{sus:70}}))}},{MODE,GOODE,BADE,ARCS});
await p.reload();let miss=0,k=0;
const st=()=>p.evaluate(()=>{const S=__game.S,x=CASE.cc.CC(S);return{d:S.day,s:S.slot,ph:S.phase,nd:S.node,t:S.trust,m:S.money,b:CASE.cnt(S,'boss'),hd:CASE.cnt(S,'hand'),n:S.clues.length,sig:x.sig,img:x.img,cb:x.cb,last:S.last&&S.last.delta}});
const fmt=x=>`ไว้ใจ ${x.t} เงิน ${x.m} | รายชื่อ ${x.sig} ภาพ ${x.img} ศาลเชื่อ ${x.cb} | boss ${x.b} hand ${x.hd} หลักฐาน ${x.n}`;
const MGS=[];const mg=async()=>{const o=await p.evaluate(()=>window.__mg&&__mg.open());if(!o)return;MGS.push(o.id+':'+o.type);await p.evaluate(()=>__mg.solve());await p.waitForTimeout(30)};
const tab=async t=>{await p.locator(`[data-tab=${t}]`).click({timeout:2000}).catch(()=>{})};
const cl=async sel=>{const l=p.locator(sel).first();if(!await l.count()||await l.isDisabled()){miss++;console.log('   MISSING',sel,JSON.stringify(await st()));return false}await l.click();await p.waitForTimeout(25);await mg();return true};
const shot=async nm=>{if(!SP)return;await p.waitForTimeout(150);await p.screenshot({path:`${SP}/s10_${MODE}_${nm}_${W}.png`,fullPage:true})};
const shots=new Set();const once=async nm=>{if(shots.has(nm))return;shots.add(nm);await shot(nm)};
// ฉาก: เลือกตามแผน ไม่เลือกทางที่ปิดเรื่องเอง
const BAD=/ป้าเป็นคนสั่ง|รับผิดทุกข้อ|รับสารภาพ|วิ่งตาม|กลับไปดูแฟ้ม|ไม่เรียก ให้คดีจบ/;
const nodeStep=async()=>{const nd=await p.evaluate(()=>__game.S.node);const X=nd||'';
  const pick=await p.evaluate(nd=>{const S=__game.S,K=CASE,X=K.cc,c=[...document.querySelectorAll('[data-a=pick]')],on=c.filter(b=>!b.disabled),idx=b=>c.indexOf(b),C=K.C;
    const bad=/ป้าเป็นคนสั่ง|รับผิดทุกข้อ|รับสารภาพ|วิ่งตาม|กลับไปดูแฟ้ม|ไม่เรียก ให้คดีจบ/;
    if(/^f_/.test(nd))return idx(on.find(b=>/ลุกขึ้นว่าความเอง/.test(b.textContent)));
    if(/^ck\d$/.test(nd)){const k='k'+nd.slice(2),ct=X.CT[k];if(ct.con.k==='ex'&&ct.ex.ok(S)&&on.includes(c[0]))return 0;const cr=on.find(b=>/^ซักค้าน/.test(b.textContent));if(cr&&ct.con.k==='st'&&ct.con.ref.some(r=>S.clues.includes(r)))return idx(cr);return c.length-1}
    if(/^cx\d$/.test(nd)){const ct=X.CT['k'+nd.slice(2)];return ct.con.lie[0]}
    if(/^cy\d$/.test(nd)){const ct=X.CT['k'+nd.slice(2)],r=ct.con.ref.find(r=>S.clues.includes(r)&&c.some(b=>b.firstChild.textContent===C[r].t));return r?idx(c.find(b=>b.firstChild.textContent===C[r].t)):c.length-1}
    if(/^t[1-5]$/.test(nd)){const l=X.LK[+nd[1]-1],d=X.lkDocs(l).find(d=>S.clues.includes(d));const db=d&&c.find(b=>b.firstChild.textContent==='ยื่น'+C[d].t);if(db)return idx(db);const al=on.find(b=>/ขึ้นยืนยันแทนเอกสาร/.test(b.textContent));return idx(al||c[c.length-1])}
    if(/^oc_/.test(nd))return 0;
    if(nd==='rc1'||nd==='rc2')return S.flags.paStand?0:2;
    const g=on.find(b=>!bad.test(b.textContent));return idx(g||on[0])},X);
  if(/^(ck|cx|cy|t)\d$/.test(X)||X==='t0'||/^f_/.test(X)||/^oc_/.test(X))await once(X.replace(/\d/,'')+'_'+X.slice(-1));
  if(pick<0){miss++;console.log('   no choice in',X);return false}
  await p.locator('[data-a=pick]').nth(pick).click();await p.waitForTimeout(25);await mg();return true};
// หนึ่งการกระทำในช่วงกลางวัน
const PRI=['sig','keys','tin','router','qown','memo','rec','raw','log','box','flood','rent','clinic','deed','pet'];
const playStep=async()=>{
  // 1 โทรศัพท์
  await tab('dorm');if(await p.locator('[data-a=sheet][data-s=ph]').count()){await cl('[data-a=sheet][data-s=ph]');await once('phone');
    for(const id of PRI){const bt=p.locator(`#sheet [data-a=kx][data-k=ph][data-v=${id}]:not([disabled])`);if(!await bt.count())continue;const sm=await bt.locator('small').textContent();
      const need=await p.evaluate(id=>id!=='sig'||!__game.S.clues.includes('bailBond'),id);if(need&&/ได้ครบ|มาช้า/.test(sm)){await bt.click();await p.waitForTimeout(20)}}
    const pp=p.locator('#sheet [data-a=kx][data-k=phprep]:not([disabled])');for(let i=0;i<3&&await pp.count();i++){await pp.first().click();await p.waitForTimeout(20)}
    await p.locator('#sheet button[data-a=close]').click().catch(()=>{})}
  // 2 กระดาน
  if(await p.locator('[data-a=sheet][data-s=dfb]').count()){await cl('[data-a=sheet][data-s=dfb]');
    const plan=await p.evaluate(()=>{const S=__game.S,X=CASE.cc,x=X.CC(S);return X.KS.map(k=>{const ct=X.CT[k],ws=ct.wits.slice().sort((a,b)=>(x.prep[b]?5:0)+(x.lo[b]??50)-((x.prep[a]?5:0)+(x.lo[a]??50)));
      return {k,w:ws[0],e:ct.ev.find(e=>S.clues.includes(e)),s:['k1','k2','k3'].includes(k)||X.conOn(S,k,0)?'own':'deny'}})});
    for(const x of plan){await p.locator(`#sheet [data-a=kx][data-k=bw][data-p=${x.k}][data-v=${x.w}]`).click().catch(()=>{});if(x.e)await p.locator(`#sheet [data-a=kx][data-k=be][data-p=${x.k}][data-v=${x.e}]`).click().catch(()=>{});
      await p.locator(`#sheet [data-a=kx][data-k=bs][data-p=${x.k}][data-v=${x.s}]`).click().catch(()=>{})}
    await once('board');
    const pr=p.locator('#sheet [data-a=kx][data-k=prep]:not([disabled])');const want=await p.evaluate(()=>__game.S.day>=3);
    if(want&&await pr.count()){await pr.first().click();await p.waitForTimeout(25);return 'prep'}
    await p.locator('#sheet button[data-a=close]').click().catch(()=>{})}
  // 3 ขอโทษคนที่กระดานต้องใช้
  const sorry=await p.evaluate(()=>{const S=__game.S,X=CASE.cc,x=X.CC(S);if(X.cust(S))return null;
    const need=X.KS.filter(k=>!X.CT[k].wits.some(w=>X.willT(S,w))).flatMap(k=>X.CT[k].wits);const al=X.LK.filter(l=>!X.lkDocs(l).some(d=>S.clues.includes(d))).map(l=>X.LINKS[l].ally);
    return [...need,...al,...X.KS.flatMap(k=>X.CT[k].wits.filter(w=>X.hostile(S,w)))].find(w=>(x.lo[w]??50)<40&&!x.won[w])||null});
  if(sorry&&await p.locator('[data-a=sheet][data-s=ppl]').count()){await cl('[data-a=sheet][data-s=ppl]');await once('people');const sb=p.locator(`#sheet [data-a=kx][data-k=sorry][data-v=${sorry}]:not([disabled])`);
    if(await sb.count()){await sb.click();await p.waitForTimeout(25);return 'sorry '+sorry}await p.locator('#sheet button[data-a=close]').click().catch(()=>{})}
  // 4 สถานที่ที่ขั้นต่อไปให้หลักฐานที่มัดคนร้าย (ก่อนคุยคน)
  const hot=await p.evaluate(()=>{const S=__game.S,C=CASE.C,has=c=>S.clues.includes(c);for(const b of [...document.querySelectorAll('[data-a=ins]')].filter(b=>!b.disabled)){const pl=CASE.PLACES.find(x=>x.id===b.dataset.id),st=pl&&pl.steps[S.place[pl.id]||0];if(!st)continue;
    const r=Array.isArray(st)?st:st.r;if([].concat(r[0]).some(c=>C[c]&&(C[c].boss||C[c].hand)&&!has(c)))return pl.id}return null});
  if(hot){await cl(`[data-a=ins][data-id=${hot}]`);await mg();return 'ins '+hot}
  // 5 คุยคนที่ยังมีเรื่อง (เรียงตามแผน)
  await tab('people');const who=await p.evaluate(()=>{const S=__game.S,K=CASE,has=c=>S.clues.includes(c),cs=x=>[].concat(x||[]).filter(Boolean);
    const ok=[...document.querySelectorAll('[data-a=talk]')].filter(b=>!b.disabled).map(b=>b.dataset.w);
    const val=w=>{const st=K.T[w][S.talk[w]||0];if(!st)return 0;if(st.need&&!st.need.some(has))return 0;if(st.cond&&!st.cond(S))return 0;
      if(st.lie&&cs(st.lie.clue).some(has))return 9;const g=st.g&&st.g[2]||{};if(cs(g.clue).some(c=>!has(c)))return 5+(K.C[cs(g.clue)[0]].boss?2:0);if(g.flag&&!S.flags[g.flag.split(':')[0]])return 6;
      if(Object.keys(g).some(k=>/^(sig|l_)/.test(k))&&!g.stay)return 3;return 0};
    const ORD=['sri','nop','pa','sak','meen','mod','kaew','ton','jam','pim','por','wira','lock','tong','korn','hong','ek','nuan','tida'],sc=w=>{const v=val(w);return v>=9?200:v>=5?100-ORD.indexOf(w):v};
    const r=ok.map(w=>[w,sc(w)]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]);return r.length?r[0][0]:null});
  if(who){await tab('people');await cl(`[data-a=talk][data-w=${who}]`);if(k<3)await once('visit');
    const lie=await p.evaluate(w=>{const S=__game.S,st=CASE.T[w][S.talk[w]||0];return st&&st.lie?[].concat(st.lie.clue).find(c=>S.clues.includes(c)):null},who);
    if(lie&&await p.locator('[data-a=lie]').count()){await cl('[data-a=lie]');await cl(`[data-a=lieopt][data-c=${lie}]`);return 'lie '+who}
    if(await p.locator('[data-a=ans][data-k=g]:not([disabled])').count())await cl('[data-a=ans][data-k=g]');else await cl('[data-a=ans][data-k=p]');return 'talk '+who}
  // 5 สถานที่
  await tab('dorm');const ins=p.locator('[data-a=ins]:not([disabled])');if(await ins.count()){const id=await ins.first().getAttribute('data-id');await ins.first().click();await p.waitForTimeout(25);await mg();return 'ins '+id}
  const any=p.locator('[data-a=mg]:not([disabled])');if(await any.count()){await any.first().click();return 'care'}
  const tk=p.locator('[data-a=talk]:not([disabled])');await tab('people');if(await tk.count()){await tk.first().click();await cl('[data-a=ans]');return 'idle talk'}
  miss++;return 'stuck'};
// แผนรายวัน: [ช่วง...] ช่วง: ['ph',[สาย...]] ไม่ใช้เวลา | ['talk',คน] | ['ins',ที่] | ['board'] ไม่ใช้เวลา | ['prep'] | ['sorry',คน] | ['submit']
const BD={none:{k1:['jam','keyRule','own'],k2:['sri','tinBook','own'],k3:['mod','modMemo','own'],k4:['por','porRawF','deny'],k5:['meen','realLedger','deny']}};
BD.good=BD.none;BD.hostile={k1:['jam','keyRule','own'],k2:['','tinBook','own'],k3:['mod','modMemo','own'],k4:['mod','','own'],k5:['meen','realLedger','deny']};
const PH=a=>['ph',a],TK=w=>['talk',w],IN=x=>['ins',x],BO=['board'],PR=['prep'],SO=w=>['sorry',w],SU=['submit'];
const ROUTE={none:[
  [PH(['sig','keys','router']),TK('mod'),TK('nop')],
  [PH(['tin','qown','memo']),IN('office'),IN('office')],
  [PH(['raw','log','box']),IN('qcash'),TK('pa')],
  [PH(['flood','rent','clinic']),IN('store'),BO,PR],
  [PH(['deed','pet']),TK('sak')],
  [TK('pim'),BO,SU]],
 hostile:[
  [PH(['sig','keys','router']),TK('sri'),TK('mod')],
  [PH(['tin','qown','memo']),TK('nop'),SO('kaew')],
  [PH(['log','box','flood']),TK('nop'),IN('office')],
  [PH(['prep:jam','rent']),BO,IN('office'),IN('landoff')],
  [PH(['prep:mod','prep:meen','clinic']),BO,IN('qcash')],
  [PH(['deed','pet']),BO,IN('store')],
  [TK('sak'),BO,SU]]};
ROUTE.good=ROUTE.none;
const act=async a=>{const [t,v]=a;
  if(t==='ph'){await tab('dorm');await cl('[data-a=sheet][data-s=ph]');await once('phone');for(const id0 of v){const pp=id0.startsWith('prep:'),id=pp?id0.slice(5):id0;const bt=p.locator(`#sheet [data-a=kx][data-k=${pp?'phprep':'ph'}][data-v=${id}]:not([disabled])`);
      if(!await bt.count()){miss++;console.log('   สายนี้กดไม่ได้',id);continue}const sm=await bt.locator('small').textContent();await bt.click();await p.waitForTimeout(20);console.log('     โทร',id,'→',sm)}
    await p.locator('#sheet button[data-a=close]').click().catch(()=>{});return 'phone '+v.join(',')}
  if(t==='talk'){await tab('people');if(!await cl(`[data-a=talk][data-w=${v}]`))return 'talk '+v;await once('visit');
    const lie=await p.evaluate(w=>{const S=__game.S,st=CASE.T[w][S.talk[w]||0];return st&&st.lie?[].concat(st.lie.clue).find(c=>S.clues.includes(c)):null},v);
    if(lie&&await p.locator('[data-a=lie]').count()){await cl('[data-a=lie]');await cl(`[data-a=lieopt][data-c=${lie}]`);return 'lie '+v}
    if(await p.locator('[data-a=ans][data-k=g]:not([disabled])').count())await cl('[data-a=ans][data-k=g]');else await cl('[data-a=ans][data-k=p]');return 'talk '+v}
  if(t==='ins'){await tab('dorm');await cl(`[data-a=ins][data-id=${v}]`);await mg();return 'ins '+v}
  if(t==='board'){await tab('dorm');await cl('[data-a=sheet][data-s=dfb]');for(const [k,[w,e,st]] of Object.entries(BD[MODE])){if(w)await p.locator(`#sheet [data-a=kx][data-k=bw][data-p=${k}][data-v=${w}]`).click();
      const eb=!e?null:p.locator(`#sheet [data-a=kx][data-k=be][data-p=${k}][data-v=${e}]:not([disabled])`);if(!eb);else if(await eb.count())await eb.click();else{console.log('   (ยังไม่มีหลักฐาน ตั้งไว้ก่อน)',k,e)}await p.locator(`#sheet [data-a=kx][data-k=bs][data-p=${k}][data-v=${st}]`).click()}
    await once('board');const words=await p.evaluate(()=>[...document.querySelectorAll('#sheet .rw')].map(x=>x.textContent).join(' '));if(process.env.WHY)console.log(await p.evaluate(()=>CASE.cc.KS.map(k=>k+' '+CASE.cc.outc(__game.S,k,0).why).join('\n')));await p.locator('#sheet button[data-a=close]').click().catch(()=>{});return 'board '+words}
  if(t==='prep'){await tab('dorm');await cl('[data-a=sheet][data-s=dfb]');await cl('#sheet [data-a=kx][data-k=prep]');return 'prep'}
  if(t==='sorry'){await tab('dorm');await cl('[data-a=sheet][data-s=ppl]');await once('people');const sb=p.locator(`#sheet [data-a=kx][data-k=sorry][data-v=${v}]`);if(await sb.count()&&await sb.isDisabled())console.log('   ขอโทษไม่ได้:',await sb.locator('small').textContent());await cl(`#sheet [data-a=kx][data-k=sorry][data-v=${v}]`);await p.locator('#sheet button[data-a=close]').click().catch(()=>{});return 'sorry '+v}
  if(t==='submit'){await tab('file');await once('file');const f=await p.evaluate(t=>__fill(t),TRUE.s10);if(f.length){miss++;console.log('ช่องที่เลือกไม่ได้',f)}if(!await p.evaluate(()=>__submit())){miss++;console.log('ยื่นไม่ได้')}return 'submit'}};
// เดินจนถึงกลางวันของวันถัดไป (ฉากเช้า ไลน์ กลางดึก) หรือจนจบ
const settle=async()=>{for(let g=0;g<60;g++){const s=await st();if(s.ph==='end'||s.ph==='play'||s.ph==='accuse')return s;
  if(s.ph==='intro'){await cl('[data-a=start]');continue}if(s.ph==='mg'){await mg();continue}if(s.ph==='node'){await nodeStep();continue}
  if(s.ph==='chat'){if(s.d===3)await once('line');await p.evaluate(()=>__chat('mediate'));continue}
  if(s.ph==='dusk'){await tab('dorm');await cl('[data-a=dusk]');continue}if(s.ph==='sleep'){await tab('dorm');await cl('[data-a=sleep]');continue}
  console.log('unknown phase',s.ph);return s}return st()};
await cl('[data-a=start]');await settle();await once('cell');
for(const [d,day] of ROUTE[MODE].entries()){let s=await settle();if(s.ph==='end')break;if(s.d!==d+1){miss++;console.log('   คาดว่าเป็นวันที่',d+1,'แต่เป็น',s.d)}
  console.log(`วันที่ ${s.d} เช้า → ${fmt(s)}`);if(process.env.WHY)console.log('   lo',JSON.stringify(await p.evaluate(()=>CASE.cc.CC(__game.S).lo)));
  for(const a of day){s=await st();if(s.ph!=='play'&&a[0]!=='submit'){s=await settle();}if(s.ph==='end')break;const r=await act(a);if(['ins','talk','prep','sorry'].includes(a[0]))await settle();
    const x=await st();console.log(`  ${String(++k).padStart(2)}. วัน ${x.d} ${String(r).padEnd(28)} ${fmt(x)}`)}
  // ช่วงที่เหลือในวันนั้นผ่านไป
  s=await st();if(s.ph==='play'&&s.d===d+1){await tab('dorm');while((await st()).ph==='play'&&(await st()).d===d+1){const m=p.locator('[data-a=mg]:not([disabled])');if(!await m.count())break;await m.first().click();await settle()}}}
await settle();for(let g=0;g<80&&(await st()).ph!=='end';g++){const s=await st();if(s.ph==='node')await nodeStep();else if(s.ph==='accuse'){await act(SU)}else await settle()}
await p.waitForTimeout(100);await shot('end');
const r=await p.evaluate(()=>{const S=__game.S,X=CASE.cc,x=X.CC(S);return {end:S.end&&S.end.id,ct:Object.fromEntries(X.KS.map(k=>[k,(x.ct[k]||{}).r])),links:X.linkN(S),stood:X.stood(S),cb:x.cb,lo:x.lo,src:x.src,paStand:!!S.flags.paStand,sub:S.sub&&S.sub.n}});
const title=await p.locator('.endtitle').count()?await p.locator('.endtitle').textContent():'(ไม่ถึงตอนจบ)';
console.log('มินิเกมที่เล่นชนะ:',MGS.join(' '));console.log('ข้อหา',JSON.stringify(r.ct),'มัดวีระ',r.links,'/5 ยืนข้างคุณ',r.stood.join(','),'ศาลเชื่อ',r.cb,'ป้ารับปาก',r.paStand,'ประวัติจากเซฟ',(r.src||[]).join(','));
console.log('ยืนข้างคุณตอนจบ',JSON.stringify(r.lo));
const want=MODE==='hostile'?['best','coop','trust']:['best'];const okEnd=want.includes(r.end)&&Object.values(r.ct).every(v=>v&&v!=='broken')&&r.sub===5;
console.log('ตอนจบ:',title.trim(),'('+r.end+') | สรุปถูก',r.sub,'/5 | ปุ่มที่หาไม่เจอ',miss,'| errors',errs);await b.close();process.exit(miss||errs.length||!okEnd?1:0)})();
