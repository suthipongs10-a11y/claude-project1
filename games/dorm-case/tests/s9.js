// node tests/s9.js  ตรวจกลไกของตอนที่ 9 (จดหมายเลียนแบบ: ถอดรหัส โต๊ะจดหมาย กระดานทายเหตุ สารวัตรสงสัย)
// 1 จำนวนตามสูตรของตอน (หลักฐาน คน สถานที่ ตอนจบ จับโกหก ของจริง มินิเกม ไลน์ เรื่องร้องเรียน แชตส่วนตัว ข้อความที่ลบ เรื่องส่วนตัว เหตุเช้า)
// 2 คะแนนคำทายตรงกับผลกลางดึกทุกแบบ (ทุกคืน ทุกคำทาย ทุกคนเฝ้า) และฉากกลางดึกให้ของตามผล
// 3 คนเขียนเปลี่ยนวิธีเมื่อทายถูกสองในสามสองคืน (จดหมายแบบใหม่ เวลาเปลี่ยน) ไม่เปลี่ยนเมื่อถูกคืนเดียว
// 4 ถอดรหัสหกฉบับ: แตะคำตามลำดับได้ทุกฉบับ คำใบ้สามขั้นพาไปถึงคำตอบ ราคาคำใบ้ตรงที่บอก ไม่มีช่องพิมพ์
// 5 โต๊ะจดหมาย: คู่ที่ถูกไม่ใช้เวลาและได้ข้อสรุป คู่ที่ผิดเสียหนึ่งช่วงและบอกว่าผิดเพราะอะไร
// 6 สารวัตรสงสัย: ถึงหกสิบเช้าพรุ่งนี้ถูกค้น (เสียช่วงเช้า) ส่งจดหมายลด เก็บเองเพิ่ม เฝ้าเองเพิ่ม
// 7 ป้ายบนปุ่ม แผง กระดาน และโต๊ะ ไม่บอกชื่อหลักฐานแถบสีที่ยังไม่ได้ · หลักฐานแถบสีทุกชิ้นมีทางที่ไม่ต้องจับโกหก
// 8 เซฟเก่าที่ไม่มีสถานะของตอนนี้เปิดได้ และเปิดตอนนี้โหลดเฉพาะไฟล์ของตอนนี้
const vm=require('vm'),fs=require('fs');
const {INPAGE}=require('./lib');
let bad=0;const ok=(c,m)=>{if(!c)bad++;console.log((c?'ok  ':'FAIL')+' '+m)};
const W={CASES:{}};vm.createContext(W);W.window=W;for(const f of ['case9.js','life9.js'])vm.runInContext(fs.readFileSync(f,'utf8'),W);
const K=W.CASES.s9,C=K.C,X=K.cc,KEY=Object.keys(C).filter(c=>C[c].boss||C[c].hand);
const mkS=o=>({day:3,slot:0,trust:60,heat:0,money:3000,cond:60,clues:[],flags:{},talk:{},place:{},...o});
// ---------- 1 จำนวน ----------
{const Q=K.chat,lies=Object.values(K.T).flat().filter(s=>s.lie),docs=Object.keys(C).filter(c=>C[c].doc).length,ppl=Object.keys(K.P).length;
 const std=K.mg.filter(m=>m.type!=='cipher'),cip=K.mg.filter(m=>m.type==='cipher');
 const pmK=new Set(Q.pm.map(x=>x.kind)),pmClue=Q.pm.filter(x=>x.opts.some(o=>Array.isArray(o.r)&&o.r[1]&&o.r[1].clue)),pmOpt=Q.pm.every(x=>x.opts.length>=2&&x.opts.length<=3);
 const froms=new Set(Object.values(K.concl).filter(Array.isArray).flat().flatMap(o=>o.from||[]));
 const dl=Q.del,dlClue=dl.filter(x=>x.fx&&x.fx.clue),dlKey=dl.filter(x=>x.fx&&x.fx.clue&&(C[x.fx.clue].boss||C[x.fx.clue].hand));
 const tiers=['pim','por'].map(w=>[0,1,2].map(t=>Q.lines.filter(l=>l.w===w&&l.tier===t).length));
 console.log(`     หลักฐาน ${Object.keys(C).length} คน ${ppl} สถานที่ ${K.PLACES.length} ตอนจบ ${Object.keys(K.ENDS).length} จับโกหก ${lies.length} ของจริง ${docs} มินิเกม ${std.length}+ถอดรหัส ${cip.length} ไลน์ ${Q.lines.length} ร้องเรียน ${Q.quarrels.length} แชตส่วนตัว ${Q.pm.length} (${[...pmK]}) ลบ ${dl.length} เรื่องส่วนตัว ${Object.keys(K.arcs).length} เหตุเช้า ${K.events.length} ตัวหลอก ${Q.lines.filter(l=>l.decoy).length} ชั้นข้อความ ${JSON.stringify(tiers)}`);
 ok(Object.keys(C).length>=50&&ppl>=10&&K.PLACES.length===8&&Object.keys(K.ENDS).length>=12&&lies.length===6&&lies.every(s=>s.p)&&docs>=8,'หลักฐาน คน สถานที่ ตอนจบ จับโกหกหกจุดมีทางกดดันแทนทุกจุด ของจริงในแฟ้ม');
 ok(std.length===5&&new Set(std.map(m=>m.type)).size===5&&cip.length===6,'มินิเกมห้าแบบห้าจุด และถอดรหัสหกฉบับ');
 ok(Q.lines.length>=70&&Q.quarrels.length>=10&&Q.pm.length>=12&&pmK.size===4&&pmOpt&&!pmClue.length,'ไลน์ 70 ขึ้นไป ร้องเรียน 10 แชตส่วนตัว 12 ครบสี่แบบ ตอบได้สองถึงสามทาง ไม่มีแชตไหนให้หลักฐานตรงๆ');
 ok(dl.length===3&&dl.every(x=>x.trust&&x.alt)&&dlClue.some(x=>froms.has(x.fx.clue))&&dl.some(x=>!x.fx)&&!dlKey.length,'ข้อความที่ลบสามข้อ มีเกณฑ์ไว้ใจและทางอื่น หนึ่งข้อให้ของที่ใช้ในแบบฟอร์ม หนึ่งข้อไม่ได้อะไร ไม่มีข้อไหนเป็นหลักฐานแถบสี');
 ok(Object.keys(K.arcs).length===5&&K.events.length>=3&&Q.lines.filter(l=>l.decoy).length>=6&&Q.lines.filter(l=>l.decoy&&['pim','por'].includes(l.w)).length===0&&tiers.every(a=>a.every(n=>n>=2)),'เรื่องส่วนตัวห้า เหตุเช้า ตัวหลอกหกไม่ใช่คนร้าย ปอกับพิมพูดต่างกันสามระดับ');
 const lbls=[...Object.values(K.T).flat().flatMap(s=>[s.g&&s.g[0],s.p&&s.p[0]]),...K.acts.map(a=>a.l)].filter(Boolean);
 const ids=Object.keys(C).filter(c=>c.length>=4),leakId=lbls.filter(l=>typeof l==='string'&&(ids.some(c=>l.includes(c))||Object.values(C).some(v=>v.t.length>=4&&l.includes(v.t))));
 ok(!leakId.length,'ป้ายคำถามและปุ่มไม่มีรหัสหรือชื่อหลักฐาน '+leakId.slice(0,3).join(' | '))}
// ---------- 2 คะแนนคำทาย ----------
{const STK=X.STK,TC=['office','f3','store','mailrow','stair','laundry'];
 const rel=(S,d,p)=>p.st==='me'||(p.st==='por'&&S.flags.porRec&&!S.flags.porExp)||(p.st==='phum'&&p.w===1)||(p.st==='ton'&&TC.includes(p.at))||(p.st==='sri'&&p.w===3)||(p.st==='iw'&&d%2===0);
 let n=0,wrong=[],fxBad=[];
 for(const d of [1,2,3,4,5,6])for(const v of ['A','B'])for(const fl of [{},{porRec:1},{porRec:1,porExp:1}]){
  const base=mkS({day:d,slot:3,clues:v==='B'?['L'+d+'b']:[],flags:fl}),t=X.INC[d],tw=t[v];
  for(let c=1;c<=6;c++)for(const at of X.AT)for(const w of [1,2,3])for(const st of Object.keys(STK)){
   const S=JSON.parse(JSON.stringify(base));S.cc={pred:{[d]:{c,at,w,st}}};const o=X.outc(S,d);n++;
   const hits=(c===t.k)+(at===t.at)+(w===tw),want=at===t.at&&w===tw&&rel(S,d,{c,at,w,st})?'caught':hits>=2?'defused':hits===1?'trace':'miss';
   if(o.r!==want||o.hits!==hits)wrong.push(`${d}${v} ${c}/${at}/${w}/${st}: ${o.r} want ${want}`);
   if(c===t.k&&w===tw&&(at===t.at||at==='laundry')&&st==='me'){const nd=K.N['n'+d](S),r=nd.choices[0].r(S),cl=[].concat(r[1].clue||[]);
     const exp={caught:['cN'+d,'tN'+d],defused:['tN'+d],trace:['tN'+d],miss:[]}[want];
     if(JSON.stringify(cl)!==JSON.stringify(exp)||S.cc.out[d].r!==want)fxBad.push(d+v+want+':'+cl)}}
  // ไม่ทาย = เหตุเกิดเต็มที่
  const S0=JSON.parse(JSON.stringify(base));if(X.outc(S0,d).r!=='miss')wrong.push(d+' no prediction not miss')}
 ok(!wrong.length,`คำทาย ${n} แบบ ผลตรงกับกติกา (ถูกที่และเวลา และคนเฝ้าเชื่อได้ = จับได้คาที่ · ถูกสองขวางทัน · ถูกหนึ่งได้ร่องรอย) `+wrong.slice(0,3).join(' | '));
 ok(!fxBad.length,'ฉากกลางดึกให้ของตามผล จับได้ = คนลงมือกับร่องรอย ขวางทันหรือได้ร่องรอย = ร่องรอย ไม่ทายไม่ได้อะไร '+fxBad.join(','));
 // คนที่ทายผิดทั้งหมด สารวัตรสงสัยเพิ่ม · ส่งบันทึกลด · เฝ้าเองเพิ่ม
 const S=mkS({day:2,slot:3});S.cc={sus:30,pred:{2:{c:3,at:'f3',w:1,st:'me'}}};const nd=K.N.n2(S);const fs0=nd.choices[0].r(JSON.parse(JSON.stringify(S)))[1],fk=nd.choices[1].r(JSON.parse(JSON.stringify(S)))[1];
 ok((fs0.sus||0)===0&&fk.sus===9,'คืนที่เฝ้าเองแล้วจับได้: ส่งบันทึก สงสัย '+(fs0.sus||0)+' (เฝ้าเอง +6 ส่ง −6) เก็บเอง +'+fk.sus+' (เฝ้าเอง +6 เก็บ +3)')}
// ---------- 3 เปลี่ยนวิธี ----------
{const S=mkS({day:3});S.cc={out:{1:{r:'caught',hits:3},2:{r:'defused',hits:2}}};
 const S1=mkS({day:3});S1.cc={out:{1:{r:'caught',hits:3},2:{r:'trace',hits:1}}};
 const r=K.N.m3(S).choices[0].r(S),r1=K.N.m3(S1).choices[0].r(S1);
 ok(X.swap(S,3)&&r[1].clue.includes('L3b')&&!X.swap(S1,3)&&r1[1].clue.includes('L3a'),'ทายถูกสองคืน จดหมายฉบับที่สามเป็นแบบใหม่ · ถูกคืนเดียว ยังเป็นแบบเดิม');
 const S2=mkS({day:4,clues:['L4b']}),S3=mkS({day:4,clues:['L4a']});
 ok(X.truthOf(S2,4).w!==X.truthOf(S3,4).w&&X.truthOf(S2,4).at===X.truthOf(S3,4).at,'แบบใหม่เปลี่ยนเวลา ไม่เปลี่ยนที่ (คืนที่ 4: '+X.WH[X.truthOf(S3,4).w]+' → '+X.WH[X.truthOf(S2,4).w]+')');
 const S4=mkS({day:2});S4.cc={out:{1:{r:'caught',hits:3}}};const S5=mkS({day:7});S5.cc={out:{1:{hits:3},2:{hits:3},3:{hits:3}}};
 ok(K.N.m2(S4).choices[0].r(S4)[1].clue.includes('L2')&&K.N.m7(S5).choices[0].r(S5)[1].clue.includes('L7'),'ฉบับที่สองกับฉบับที่เจ็ดมีแบบเดียว')}
// ---------- 7a หลักฐานแถบสีมีทางที่ไม่ต้องจับโกหก (ไฟล์ล้วน) ----------
{const src={};const add=(c,w)=>[].concat(c||[]).forEach(x=>(src[x]=src[x]||[]).push(w));
 Object.entries(K.T).forEach(([w,a])=>a.forEach(st=>['g','p'].forEach(k=>st[k]&&add(st[k][2]&&st[k][2].clue,'talk:'+w))));
 K.PLACES.forEach(pl=>pl.steps.forEach(st=>add((Array.isArray(st)?st:st.r)[0],'place:'+pl.id)));
 K.scan(c=>add(c,'night'));
 const no=KEY.filter(c=>!src[c]);ok(!no.length,'หลักฐานแถบสีทุกชิ้นได้จากคำถาม กดดัน สถานที่ หรือคืนที่ทายถูก '+no.join(','));
 const bp=KEY.filter(c=>C[c].boss&&(src[c]||[]).some(s=>/^place/.test(s))).length,hp=KEY.filter(c=>C[c].hand&&(src[c]||[]).some(s=>/^place/.test(s))).length;
 const bn=KEY.filter(c=>C[c].boss&&(src[c]||[]).some(s=>/^(place|talk)/.test(s))).length,hn=KEY.filter(c=>C[c].hand&&(src[c]||[]).some(s=>/^(place|talk)/.test(s))).length;
 ok(bn>=K.need.boss+2&&hn>=K.need.hand+2,`ไม่ต้องทายถูกสักคืนก็ยังครบได้: แถบตัวการจากสถานที่หรือคำถาม ${bn}/${K.need.boss} (สถานที่ ${bp}) แถบคนจัดฉาก ${hn}/${K.need.hand} (สถานที่ ${hp})`);
 const T=K.concl.truth,cs=K.concl.keys.filter(k=>k!=='boss').map(k=>{const o=K.concl[k].find(x=>x.id===T[k]);return k+':'+o.from.filter(c=>(src[c]||[]).some(s=>/^(place|talk:(?!pim|por))/.test(s))).length});
 ok(cs.every(x=>+x.split(':')[1]>0),'ทุกช่องที่ถูกเปิดได้จากสถานที่หรือคำถามคนอื่น '+cs.join(' '))}
// ---------- 7b ป้ายของฉากและปุ่มไม่บอกชื่อหลักฐานแถบสี (ไฟล์ล้วน) ----------
{const titles=KEY.map(c=>C[c].t).filter(t=>t.length>=4),leak=[];const chk=(w,t)=>{t=String(t||'');titles.forEach(x=>{if(t.includes(x))leak.push(w+': '+x)})};
 for(const cl of [[],['L1','L2','L3a','L4a','L5a','L6a','L7','roofBox','faiLast']])for(const d of [1,2,3,4,5,6,7]){const S=mkS({day:d,clues:cl});
  Object.keys(K.N).forEach(n=>{let o;try{o=K.N[n](S)}catch(e){return}(o.choices||[]).forEach(c=>{chk('node '+n,c.l);chk('node '+n,typeof c.s==='function'?c.s(S):c.s)})});
  K.acts.forEach(a=>{chk('act '+a.id,a.l);chk('act '+a.id,typeof a.s==='function'?a.s(S):a.s)});chk('panel',K.panel(S));chk('hud',K.hudx(S));chk('dusk',K.duskPanel(S));chk('pred',K.sheets.pred.body(S));chk('desk',K.sheets.desk.body(S))}
 K.mg.forEach(m=>{chk('mg '+m.id,m.skip&&m.skip.l);chk('mg '+m.id,m.intro)});
 ok(!leak.length,'ปุ่ม ฉาก แผง กระดาน โต๊ะ และมินิเกม ไม่บอกชื่อหลักฐานแถบสี '+[...new Set(leak)].slice(0,4).join(' | '))}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:360,height:740}});await p.addInitScript(INPAGE);
const errs=[];p.on('pageerror',e=>errs.push(e.message));const URL='file://'+process.cwd()+'/index.html';
const boot=async(set,clues)=>{await p.goto(URL);await p.evaluate(()=>{localStorage.clear();localStorage.setItem('dormcase_cur','s9')});await p.reload();await p.click('[data-a=start]');
  await p.evaluate(([s,c])=>{const S=__game.S;Object.assign(S,{node:null,phase:'play'},s);S.flags={...(s.flags||{})};S.cc={sus:15,pred:{},out:{},desk:{},sel:{},...(s.cc||{})};S.clues=c||[];localStorage.setItem(CASE.save,JSON.stringify(S))},[set,clues]);await p.reload();await p.locator('[data-tab=dorm]').click({timeout:1500}).catch(()=>{})};
const S=()=>p.evaluate(()=>JSON.parse(JSON.stringify(__game.S)));
const inputs=()=>p.evaluate(()=>document.querySelectorAll('input:not([type=hidden]),textarea,select,[contenteditable=true]').length);
// ---------- 4 ถอดรหัส ----------
const LET={1:'L2',2:'L3a',3:'L4a',4:'L5a',5:'L6a',6:'L7'};let noInput=0;
for(const i of [1,2,3,4,5,6]){await boot({day:i+1,slot:0,money:3000,trust:60},[LET[i],'ok1','ok2','ok3','ok4','ok5','ok6']);
  const btn=p.locator(`[data-a=act][data-id=cip${i}]`);if(!await btn.count()){ok(false,'cip'+i+' button missing');continue}
  await btn.click();await p.locator('[data-a=pick]',{hasText:'นั่งถอดเอง'}).click();
  const cfg=await p.evaluate(i=>{const h=CASE.mg.find(m=>m.id==='cip'+i);return {ans:h.cfg.ans,toks:h.cfg.toks,hints:h.cfg.hints,hfx:h.cfg.hfx,fold:!!h.cfg.fold}},i);
  noInput+=await inputs();
  for(let h=0;h<3;h++)await p.locator('#mgbox [data-m=h]').click();
  const ht=await p.locator('#mgbox .chint').innerText();const ansT=cfg.ans.map(k=>cfg.toks.find(x=>x.k===k).t);
  const third=ht.split('คำใบ้ 3')[1]||'';const order=ansT.map(t=>third.indexOf(t));
  if(cfg.fold){await p.locator('#mgbox [data-m=fold]').click();const kt=await p.locator('#mgbox .ckey').innerText();ok(ansT.every(t=>kt.includes(t)),'cip6 พับแล้วเห็นคำตอบทั้งสี่คำ')}
  const before=await S();
  for(const k of cfg.ans)await p.locator(`#mgbox [data-m=t][data-k="${k}"]`).click();
  await p.locator('#mgbox [data-m=try]').click();const st=await p.evaluate(()=>__mg.state());
  await p.locator('#mgbox [data-m=ok]').click();await p.waitForTimeout(30);
  while(await p.evaluate(()=>__game.S.phase==='node'))await p.locator('[data-a=pick]:not([disabled])').first().click();
  const after=await S();const cost=cfg.hfx.reduce((a,f)=>({money:a.money+(f.money||0),trust:a.trust+(f.trust||0)}),{money:0,trust:0});
  ok(order.every((x,j)=>x>=0&&(j===0||x>order[j-1]))&&st.over==='win'&&after.clues.includes('c'+i)&&after.slot===1&&after.money-before.money===cost.money&&after.trust-before.trust===cost.trust,
   `cip${i} คำใบ้ขั้นที่สามบอก ${ansT.join(' · ')} ตามลำดับ · แตะตามนั้นถอดได้ ได้ข้อสรุป ใช้หนึ่งช่วง · คำใบ้สามขั้นราคา เงิน ${cost.money} ไว้ใจ ${cost.trust} (จริง ${after.money-before.money} ${after.trust-before.trust})`);
  // คำใบ้ขั้นแรกกับขั้นที่สองไม่บอกคำตอบตรงๆ
  const early=ht.split('คำใบ้ 3')[0];ok(!ansT.every(t=>early.includes(t))||ansT.length<=2,'cip'+i+' คำใบ้สองขั้นแรกไม่บอกคำตอบครบ')}
ok(noInput===0,'ถอดรหัสไม่มีช่องพิมพ์ ('+noInput+')');
// พลาดสามครั้ง: ไม่ได้ข้อสรุป ลองใหม่ได้ช่วงหลัง และขอให้คนช่วยได้
await boot({day:2,slot:0},['L2']);await p.locator('[data-a=act][data-id=cip1]').click();await p.locator('[data-a=pick]',{hasText:'นั่งถอดเอง'}).click();
await p.evaluate(()=>__mg.fail());await p.waitForTimeout(30);while(await p.evaluate(()=>__game.S.phase==='node'))await p.locator('[data-a=pick]:not([disabled])').first().click();
let s=await S();const again=await p.locator('[data-a=act][data-id=cip1]').isEnabled().catch(()=>false);
ok(!s.clues.includes('c1')&&s.slot===1&&again,'ถอดพลาด ไม่ได้ข้อสรุป เสียหนึ่งช่วง ปุ่มถอดรหัสยังอยู่');
const t0=s.trust;await p.locator('[data-a=act][data-id=cip1]').click();await p.locator('[data-a=pick]',{hasText:'นั่งถอดเอง'}).click();await p.locator('#mgbox [data-m=skip]').click();await p.waitForTimeout(30);
while(await p.evaluate(()=>__game.S.phase==='node'))await p.locator('[data-a=pick]:not([disabled])').first().click();s=await S();
ok(s.clues.includes('c1')&&s.trust===t0-1&&s.slot===2,'ขอให้ต้นช่วยนับ ได้ข้อสรุปเหมือนถอดเอง ไว้ใจ −1');
// ---------- 5 โต๊ะจดหมาย ----------
await boot({day:3,slot:0},['L1','L2','L3a','ok1','ok2','ok3','r1','r2','lengSample','porEp','iwPad']);
await p.locator('[data-a=sheet][data-s=desk]').click();noInput+=await inputs();
const DP=await p.evaluate(()=>CASE.cc.DP.filter(x=>x.L<=3).map(x=>({id:x.id,ok:x.ok,give:x.give})));let good=0,wrongOk=0;
for(const x of DP){const okC=(await S()).clues.find(c=>x.ok.includes(c));if(!okC)continue;
  // ผิดก่อน: เลือกของที่ไม่อยู่ใน ok
  const wr=await p.evaluate(x=>__game.S.clues.find(c=>CASE.C[c].dk&&!x.ok.includes(c)),x);
  if(wr&&(await S()).slot<2){const s0=await S();await p.locator(`#sheet [data-a=kx][data-k=dp][data-p="${x.id}"]`).click();await p.locator(`#sheet [data-a=kx][data-k=dl][data-p="${x.id}"][data-v=${wr}]`).click();
    const s1=await S();if(s1.slot===s0.slot+1&&!s1.cc.desk[x.id]&&(!x.give||!s1.clues.includes(x.give))&&/ไม่ได้บอกเรื่องเดียวกัน/.test(s1.last.text))wrongOk++;else console.log('     wrong link',x.id,wr,s1.slot,s0.slot);
    await p.evaluate(()=>{__game.S.slot=0;__game.render()});await p.locator('[data-a=sheet][data-s=desk]').click().catch(()=>{})}
  const s0=await S();await p.locator(`#sheet [data-a=kx][data-k=dp][data-p="${x.id}"]`).click();await p.locator(`#sheet [data-a=kx][data-k=dl][data-p="${x.id}"][data-v=${okC}]`).click();
  const s1=await S();if(s1.slot===s0.slot&&s1.cc.desk[x.id]===okC&&(!x.give||s1.clues.includes(x.give)))good++;else console.log('     right link',x.id,okC,JSON.stringify(s1.cc.desk));
  if(!await p.locator('#sheet').count())await p.locator('[data-a=sheet][data-s=desk]').click()}
ok(good>=6&&wrongOk>=3,`โต๊ะจดหมาย: คู่ถูก ${good} คู่ไม่ใช้เวลาและได้ข้อสรุป · คู่ผิด ${wrongOk} คู่เสียหนึ่งช่วงและบอกเหตุ`);
// กระดานทายเหตุไม่มีช่องพิมพ์ ส่งคำทายไม่ใช้เวลา และแก้ได้ตอนกดปิดไฟ
await boot({day:2,slot:2},['L2']);await p.locator('[data-a=sheet][data-s=pred]').click();noInput+=await inputs();
for(const [k,v] of [['pc','3'],['pa','f3'],['pw','1'],['ps','phum']])await p.locator(`#sheet [data-a=kx][data-k=${k}][data-v="${v}"]`).click();await p.locator('#sheet [data-a=kx][data-k=pgo]').click();
s=await S();ok(s.slot===2&&s.cc.pred[2]&&s.cc.pred[2].at==='f3','ส่งคำทายไม่ใช้เวลา');
await p.locator('#sheet button[data-a=close]').click().catch(()=>{});await p.evaluate(()=>{__game.S.slot=3;__game.S.phase='dusk';__game.render()});
const dk=await p.locator('#main [data-a=sheet][data-s=pred]').count();await p.locator('#main [data-a=sheet][data-s=pred]').click();await p.locator('#sheet [data-a=kx][data-k=pw][data-v="2"]').click();await p.locator('#sheet [data-a=kx][data-k=pgo]').click();
s=await S();ok(dk===1&&s.cc.pred[2].w===2&&s.phase==='dusk','ตอนกดปิดไฟยังแก้คำทายได้');
ok(noInput===0,'ถอดรหัส โต๊ะจดหมาย และกระดานทายเหตุ ไม่มีช่องพิมพ์ ('+noInput+')');
// ---------- 6 สารวัตรสงสัย ----------
await boot({day:2,slot:3,phase:'dusk',cc:{sus:62}},['L1','L2']);await p.locator('[data-a=dusk]').click();await p.evaluate(()=>__chat('ignore'));
for(let i=0;i<4&&await p.evaluate(()=>__game.S.phase==='node');i++)await p.locator('[data-a=pick]:not([disabled])',{hasText:'ส่งภาพ'}).first().click();
const card=await p.locator('#main').innerText();await p.locator('[data-a=sleep]').click({timeout:1500}).catch(()=>{});
const mt=await p.evaluate(()=>({n:__game.S.node,t:document.querySelector('#main').innerText}));await p.locator('[data-a=pick]',{hasText:'ส่งสารวัตรกรทันที'}).click();
for(let i=0;i<4&&await p.evaluate(()=>__game.S.phase==='node');i++)await p.locator('[data-a=pick]:not([disabled])').first().click();
s=await S();ok(/หมายค้น/.test(card+mt.t)&&mt.n==='m3'&&s.slot===1&&s.phase==='play','สงสัยถึงหกสิบ: การ์ดเที่ยงคืนเตือน เช้าวันที่ 3 สารวัตรมาค้น ช่วงเช้าหายไป (ช่วง '+s.slot+')');
await boot({day:3,slot:0,cc:{sus:40}},['L1']);await p.locator('[data-a=act][data-id=share]').click();s=await S();
ok(s.cc.sus===30&&s.slot===1,'เอาทุกอย่างไปให้สารวัตรดู สงสัย 40 → '+s.cc.sus+' ใช้หนึ่งช่วง');
await boot({day:3,slot:0,cc:{sus:10}},['L1']);ok(!(await p.locator('[data-a=act][data-id=share]').count()),'สงสัยยังน้อย ไม่มีปุ่มไปโรงพัก');
// ---------- 8 เซฟเก่าและไฟล์เฉพาะตอน ----------
{const q=await b.newPage();await q.addInitScript(INPAGE);const e2=[];q.on('pageerror',e=>e2.push(e.message));const got=[];q.on('request',x=>{const m=/\/(case|life)(\d+)\.js/.exec(x.url());if(m)got.push(m[1]+m[2])});
  await q.goto(URL);await q.evaluate(()=>{localStorage.clear();localStorage.setItem('dormcase_cur','s9');
    localStorage.setItem('dormcase_s9',JSON.stringify({v:2,phase:'play',day:3,slot:0,money:2500,trust:55,heat:10,cond:60,clues:['L1','L2','L3a','ok1','ok3'],flags:{},talk:{por:1},place:{copy:1},seed:9}))});got.length=0;await q.reload();
  await q.waitForFunction(()=>window.__game&&__game.S);await q.locator('[data-tab=dorm]').click();
  const r=await q.evaluate(()=>({id:CASE.id,d:__game.S.day,hud:document.querySelector('#stats').innerText.includes('สารวัตรสงสัย'),panel:!!document.querySelector('.foep'),cc:__game.S.cc&&__game.S.cc.sus}));
  await q.locator('[data-a=sheet][data-s=pred]').click();const sh=await q.evaluate(()=>document.querySelector('#sheet').innerText.includes('ลอกคดีตอนไหน'));
  await q.locator('#sheet button[data-a=close]').click();await q.locator('[data-a=sheet][data-s=desk]').click();const dsk=await q.evaluate(()=>document.querySelector('#sheet').innerText.includes('จดหมายฉบับที่ 3'));
  ok(r.id==='s9'&&r.d===3&&r.hud&&r.panel&&r.cc===15&&sh&&dsk&&!e2.length,'เซฟที่ไม่มีสถานะของตอนนี้เปิดได้ วันที่ '+r.d+' สงสัยเริ่ม '+r.cc+' กระดานและโต๊ะเปิดได้ '+e2.slice(0,2));
  ok(got.length&&got.every(g=>g.endsWith('9')),'เปิดตอนที่ 9 โหลดเฉพาะไฟล์ของตอนนี้ '+got.join(','));await q.close()}
ok(!errs.length,'ไม่มีข้อผิดพลาดในหน้า '+errs.slice(0,3));
console.log('fail',bad);await b.close();process.exit(bad?1:0)})();
