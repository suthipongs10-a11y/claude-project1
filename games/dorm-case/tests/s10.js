// node tests/s10.js  ตรวจกลไกของตอนที่ 10 (เจ้าของหอคือผู้ต้องหา: ห้องขัง ประกันตัว กระดานฝ่ายจำเลย ศาลสามช่วง ห้าคำถามถึงวีระ)
// 1 จำนวนตามสูตรของตอน (หลักฐาน คน เอกสาร จับโกหก เหตุการณ์ มินิเกม ไลน์ ตอนจบพร้อมคำอธิบาย)
// 2 ความภักดีจากเซฟตอน 1–9 ทุกรูปแบบของคีย์ (ไม่มีเซฟ เซฟดี เซฟไม่ดี ค่าพัง คีย์ตอนที่ 1 แบบเก่า) และประโยค “คุณเคย...”
// 3 คำบนกระดานตรงกับผลในศาลเมื่อทำตามที่กระดานบอก · ข้อที่ปฏิเสธพังเฉพาะเมื่ออัยการยังมีของแย้ง · ข้อที่ยอมรับไม่พัง
// 4 ห้าคำถามถึงวีระ: แต่ละข้อมัดได้ด้วยเอกสารของข้อนั้นหรือคนที่ยืนข้างคุณพอเท่านั้น
// 5 ห้องขังและโทรศัพท์: ผลตรงกับป้ายบนปุ่มทุกระดับความภักดี ซ้อมพยาน ขอโทษ ประกันตัวตามที่ป้ายบอก
// 6 ป้ายไม่บอกชื่อหลักฐานสำคัญ (ยกเว้นรายการให้ยื่น ซึ่งมีของหลอกปนเสมอ) · หลักฐานสำคัญทุกชิ้นได้มาโดยไม่ต้องจับโกหก
// 7 เซฟเก่าที่ไม่มีสถานะศาลเปิดได้ · เปิดตอนนี้โหลดเฉพาะไฟล์ของตอนนี้ · ไม่มีช่องพิมพ์
const vm=require('vm'),fs=require('fs');
const {INPAGE}=require('./lib');
let bad=0;const ok=(c,m)=>{if(!c)bad++;console.log((c?'ok  ':'FAIL')+' '+m)};
const mkW=ls=>{const W={CASES:{}};W.window=W;const st={...(ls||{})};W.localStorage={getItem:k=>k in st?st[k]:null,setItem:(k,v)=>{st[k]=String(v)},removeItem:k=>{delete st[k]}};
  vm.createContext(W);for(const f of ['case10.js','life10.js'])vm.runInContext(fs.readFileSync(f,'utf8'),W);return W};
const W=mkW(),K=W.CASES.s10,C=K.C,X=K.cc,N=K.N,KEY=Object.keys(C).filter(c=>C[c].boss||C[c].hand);
const mkS=o=>({day:3,slot:0,trust:60,heat:0,money:3000,cond:60,clues:[],flags:{},talk:{},place:{},phase:'play',...o});
const J=o=>JSON.parse(JSON.stringify(o));
// ---------- 1 จำนวน ----------
{const lies=Object.values(K.T).flat().filter(s=>s.lie),docs=Object.keys(C).filter(c=>C[c].doc),ppl=Object.keys(K.P).length,Q=K.chat;
 const msgs=Q.lines.reduce((a,l)=>a+(Array.isArray(l.m)?l.m.length:1),0);
 console.log(`     หลักฐาน ${Object.keys(C).length} คน ${ppl} สถานที่ ${K.PLACES.length} เอกสาร ${docs.length} จับโกหก ${lies.length} เหตุการณ์ ${K.events.length} มินิเกม ${K.mg.length} ไลน์ ${Q.lines.length} รายการ ${msgs} ข้อความ ตอนจบ ${Object.keys(K.ENDS).length}`);
 ok(Object.keys(C).length>=60&&ppl>=16&&lies.length===6&&K.events.length>=3,'หลักฐาน 60 คน 16 จับโกหกหกจุด เหตุการณ์สามขึ้นไป');
 ok(docs.length>=8&&['charge','pxLedger','realLedger','shareReg','bailBond'].every(d=>docs.includes(d)),'เอกสารแปดชิ้นขึ้นไป มีคำฟ้อง หน้าบัญชีปลอมกับฉบับจริง ทะเบียนผู้ถือหุ้น สัญญาประกัน');
 ok(K.mg.length===5&&new Set(K.mg.map(m=>m.type)).size===5,'มินิเกมห้าแบบ');
 ok(msgs>=90&&Q.quarrels.length>=10,'ไลน์กลุ่ม '+msgs+' ข้อความ');
 const E=Object.keys(K.ENDS),noHint=E.filter(e=>!K.endHints[e]);
 ok(E.length>=14&&!noHint.length,'ตอนจบ '+E.length+' แบบ ทุกแบบมีคำอธิบาย '+noHint.join(','))}
// ---------- 2 ความภักดีจากเซฟ ----------
{const SV=n=>n===1?'dormcase2':'dormcase_s'+n,LO0=X.LO0;
 const H=(ends,arcs,hot)=>{const h={ends:{},arcs:{},hot:{}};for(let i=1;i<=9;i++){h.ends[i]=(ends&&ends[i])||[];h.arcs[i]=(arcs&&arcs[i])||{};h.hot[i]=(hot&&hot[i])||null}return h};
 // ไม่มีเซฟเลย: ค่าเริ่มต้น ไม่มีประวัติ ทุกคนต้องขึ้นการ์ดเปิดเรื่อง
 let d=X.derive(H());ok(JSON.stringify(d.lo)===JSON.stringify(LO0)&&!d.src.length&&!Object.keys(d.lh).length,'ไม่มีเซฟ: ความภักดีเริ่มต้น ไม่มีประโยค “คุณเคย...”');
 // เซฟดีครบ: ทุกคนที่มีประวัติขึ้น มีประโยคขึ้นต้นด้วย คุณเคย และบอกตอน
 const GE={1:['best'],2:['best'],3:['best'],4:['best'],5:['best'],6:['best'],7:['best'],8:['best'],9:['best']},GA={};for(let i=1;i<=8;i++)GA[i]={sri:{done:1},ton:{done:1},meen:{done:1},jam:{done:1},nuan:{done:1},ek:{done:1}};
 d=X.derive(H(GE,GA,{9:{flags:{porRec:1},cc:{sus:20}}}));
 const up=['sri','ton','meen','jam','nuan','kaew','por','pim','korn','ek'].filter(w=>d.lo[w]>LO0[w]);
 ok(up.length>=9&&d.src.length>=9&&Object.values(d.lh).every(t=>/^คุณเคย|^สารวัตรกรเคย/.test(t)&&/ตอน/.test(t)||console.log('     ',t)),'เซฟดี: '+up.length+' คนยืนข้างคุณมากขึ้น ประโยคบอกตอน');
 // เซฟไม่ดี: คนที่ถูกทำร้ายเริ่มต่ำกว่าเกณฑ์ขึ้นให้การ และมีปุ่มขอโทษ
 d=X.derive(H({7:['walk'],8:['nodeed'],9:['taken']},{},{9:{flags:{porExp:1},cc:{sus:70}}}));
 ok(d.lo.por===25&&d.lo.kaew===35&&d.lo.nuan===35&&d.lo.korn===25&&d.lo.sri===45,'เซฟไม่ดี: ปอ 25 ยายแก้ว 35 ครูนวล 35 สารวัตรกร 25 ป้าศรี 45 ('+['por','kaew','nuan','korn','sri'].map(w=>d.lo[w]).join(' ')+')');
 ok(['por','korn'].every(w=>X.hostile({cc:{lo:d.lo}},w)),'ปอกับสารวัตรกรจะขึ้นให้การฝ่ายอัยการ');
 // อ่านจากที่เก็บจริง: คีย์ตอนที่ 1 แบบเก่า ค่าพัง ค่าไม่ใช่อาร์เรย์
 const ls={};ls[SV(1)+'_ends']=JSON.stringify(['best']);ls[SV(2)+'_ends']='{oops';ls[SV(3)+'_ends']=JSON.stringify({a:1});ls[SV(3)+'_arcs']=JSON.stringify([1,2]);
 ls[SV(4)+'_arcs']=JSON.stringify({nuan:{done:1}});ls[SV(9)]='"str"';ls[SV(8)+'_ends']=JSON.stringify(['best']);
 const W2=mkW(ls),X2=W2.CASES.s10.cc,h2=X2.history();
 ok(h2.ends[1][0]==='best'&&Array.isArray(h2.ends[2])&&!h2.ends[2].length&&Array.isArray(h2.ends[3])&&!h2.ends[3].length&&!Array.isArray(h2.arcs[3])&&h2.hot[9]===null,'อ่านเซฟ: คีย์ตอนที่ 1 แบบเก่าอ่านได้ ค่าพังกลายเป็นว่าง');
 d=X2.derive(h2);ok(d.lo.kaew===75&&d.lo.nuan===55&&d.lo.sri>LO0.sri&&/ตอนที่ 4/.test(d.lh.nuan),'จากที่เก็บจริง: ยายแก้ว '+d.lo.kaew+' ครูนวล '+d.lo.nuan+' ป้าศรี '+d.lo.sri);
 // ทีละตอน: เซฟตอนเดียวเปลี่ยนเฉพาะคนที่เกี่ยว
 let one=0;for(let i=1;i<=9;i++){const e={};e[i]=['best'];const r=X.derive(H(e));const ch=Object.keys(LO0).filter(w=>r.lo[w]!==LO0[w]);if(ch.every(w=>r.src.includes(w)&&r.lh[w]))one++;else console.log('     ตอน',i,ch.filter(w=>!(r.src.includes(w)&&r.lh[w])).map(w=>w+'='+r.lo[w]+(r.lh[w]?'':' ไม่มีประโยค')).join(' '))}
 ok(one===9,'เซฟตอนเดียว (ตอน 1–9): คนที่ค่าเปลี่ยนมีประวัติและประโยคทุกคน ('+one+'/9)')}
// ---------- 3 กระดานกับศาล ----------
{let n=0,mis=[],denyBad=[],ownBad=[];const pool=Object.keys(C);
 const R=(()=>{let s=7;return ()=>(s=(s*16807)%2147483647)/2147483647})();
 for(let t=0;t<4000;t++){const k=X.KS[Math.floor(R()*5)],c=X.CT[k];
  const cl=pool.filter(()=>R()<0.25),lo={};Object.keys(X.LO0).forEach(w=>lo[w]=Math.floor(R()*90));
  const st=['own','deny',undefined][Math.floor(R()*3)],w=R()<0.8?c.wits[Math.floor(R()*c.wits.length)]:undefined,ev=R()<0.8?c.ev[Math.floor(R()*c.ev.length)]:undefined;
  const S=mkS({clues:cl,cc:{lo,bd:{[k]:{w,ev,st}},prep:R()<0.5&&w?{[w]:1}:{}}});X.CC(S);
  const b0=X.outc(S,k,0);
  // ในศาลทำตามที่กระดานบอก: ถือของหักล้างได้ ก็ซักค้านหรือคัดค้าน
  const S1=J(S),x=X.CC(S1);if(c.con.k==='st')x.cx[k]=c.con.ref.some(r=>S1.clues.includes(r))?1:0;else x.ox[k]=c.ex.ok(S1)?1:0;
  const b1=X.outc(S1,k,1);n++;if(b0.r!==b1.r)mis.push(k+':'+b0.r+'/'+b1.r);
  const con=X.conOn(S1,k,1),evOK=ev&&cl.includes(ev),wOK=w&&lo[w]>=50;
  if(st==='deny'&&((b1.r==='broken')!==(con||(!evOK&&!wOK))))denyBad.push(k);
  if(st==='own'&&b1.r==='broken')ownBad.push(k)}
 ok(!mis.length,`คำบนกระดานตรงกับผลในศาล ${n} แบบ `+mis.slice(0,3).join(' '));
 ok(!denyBad.length,'ข้อที่ปฏิเสธพังก็ต่อเมื่ออัยการยังมีของแย้ง (หรือไม่มีทั้งพยานและหลักฐาน) '+denyBad.slice(0,3).join(' '));
 ok(!ownBad.length,'ข้อที่ยอมรับไม่พังในทุกแบบ '+ownBad.length)}
// ---------- 4 ห้าคำถามถึงวีระ ----------
{let good=0,leak=[];const all=Object.keys(C);
 X.LK.forEach((l,i)=>{const docs=X.lkDocs(l),al=X.LINKS[l].ally,decoy=all.filter(c=>!C[c].ln||C[c].ln!==l);
  const base=lo=>{const L={...X.LO0};L[al]=lo;return L};
  const run=(clues,lo,flags,pickFn)=>{const S=mkS({clues,flags:flags||{},cc:{lo:base(lo)}});X.CC(S);const nd=N['t'+(i+1)](S);
    const ch=nd.choices.filter(c=>!(c.off&&c.off(S)));const res=ch.map(c=>{const S2=J(S);if(typeof c.r==='function')c.r(S2);return !!X.CC(S2).lk[l]});return {nd,ch,res}};
  const fl=al==='pa'?{paStand:1}:{};
  // ไม่มีเอกสารของข้อนี้ คนยืนไม่พอ: ไม่มีทางมัด แม้ถือของหลอกหลายชิ้น
  const a=run(decoy.filter(c=>['sakCard','rtNews','hongSlip','wiraPen','charge','pxList'].includes(c)),40,{});
  // มีเอกสารชิ้นเดียวของข้อนี้: มัดได้ด้วยเอกสารนั้น
  const b=docs.every(d=>{const r=run([d],40,{});return r.res.some(x=>x)});
  // ไม่มีเอกสาร คนยืน 60 (และป้ารับปาก): มัดได้ด้วยคน
  const c=run([],60,fl);const c2=al==='pa'?run([],80,{}):null;
  const okA=!a.res.some(x=>x),okC=c.res.some(x=>x)&&(!c2||!c2.res.some(x=>x));
  if(okA&&b&&okC)good++;else leak.push(l+':'+[okA,b,okC].join('/'))});
 ok(good===5,'ห้าคำถาม: ไม่มีของข้อนั้นและคนยืนไม่พอมัดไม่ได้ · เอกสารของข้อนั้นทุกชิ้นมัดได้ · คนยืน 60 มัดได้ (ป้าต้องรับปาก) '+leak.join(' '))}
// ---------- 5 ห้องขังและโทรศัพท์ ----------
{const api=()=>{const o={spent:null,spend:(t,tx,fx)=>{o.spent={t,tx,fx}}};return o};let rows=0,badP=[];
 for(const p of X.PH)for(const v of [20,35,45,55,65,80]){
  const S=mkS({day:1,clues:p.need?p.need.slice():[],cc:{lo:{[p.w]:v}}});X.CC(S);const lab=X.phWhy(S,p)||'';if(lab){badP.push(p.id+' disabled '+lab);continue}
  const r=X.phRes(S,p),RW={full:'ได้ครบคืนนี้',late:'มาช้าหนึ่งคืน',part:'ได้แค่บางส่วน',photo:'ได้แค่รูปถ่าย',wrong:'อาจได้ผิดชิ้น',none:'ไม่ตอบ'};
  const html=K.sheets.ph.body(S),btn=(html.match(new RegExp('data-v="'+p.id+'"[^>]*>([^<]*)<small>([^<]*)</small>'))||[])[2]||'';
  if(!btn.includes(RW[r]))badP.push(p.id+'@'+v+' ป้าย '+btn);
  K.ui(S,{k:'ph',v:p.id},{kind:'ph'},api());const got=[];const x0={apply:fx=>{got.push(J(fx));return 'ได้'}};
  K.nightly(S,x0);const n1=got.length;S.day++;K.nightly(S,x0);
  const want=r==='full'||r==='late'?p.full:r==='none'?null:p.mid.fx||null;
  const okR=r==='late'?n1===0&&got.length===1&&JSON.stringify(got[0])===JSON.stringify(p.full):want?got.length===1&&JSON.stringify(got[0])===JSON.stringify(want):got.length===0;
  if(!okR)badP.push(p.id+'@'+v+' '+r+' got '+JSON.stringify(got));rows++}
 ok(!badP.length,`โทรศัพท์ ${rows} แบบ ผลกลางคืนตรงกับป้ายบนปุ่ม `+badP.slice(0,3).join(' | '));
 // ใช้ครบสามสายแล้วกดไม่ได้ และบอกเหตุ
 {const S=mkS({day:2,cc:{lo:{}}});X.CC(S);const ids=X.PH.filter(p=>!p.need).slice(0,4);ids.slice(0,3).forEach(p=>K.ui(S,{k:'ph',v:p.id},{kind:'ph'},api()));
  ok(/ครบ 3 สาย/.test(X.phWhy(S,ids[3]))&&K.ui(S,{k:'ph',v:ids[3].id},{kind:'ph'},api())===null,'โทรครบสามสายแล้ว สายที่สี่กดไม่ได้และบอกเหตุ')}
 // ซ้อมพยาน: ในห้องขังซ้อมได้เฉพาะคนที่มาเยี่ยม นอกห้องขังซ้อมทุกคนบนกระดานที่ยอมขึ้น ใช้หนึ่งช่วง
 {const bd={k1:{w:'jam'},k2:{w:'sri'},k3:{w:'mod'},k4:{w:'por'},k5:{w:'meen'}},lo={jam:60,sri:60,mod:65,por:45,meen:60};
  const S=mkS({day:1,cc:{lo,bd:J(bd)}});X.CC(S);const a=api();K.ui(S,{k:'prep'},{kind:'dfb'},a);const p1=Object.keys(X.CC(S).prep).sort().join(',');
  const S2=mkS({day:3,cc:{lo,bd:J(bd)}});X.CC(S2);const a2=api();K.ui(S2,{k:'prep'},{kind:'dfb'},a2);const p2=Object.keys(X.CC(S2).prep).sort().join(',');
  ok(p1==='meen,mod,sri'&&a.spent&&p2==='jam,meen,mod,sri'&&a2.spent,'ซ้อมพยาน: ห้องขังได้ '+p1+' · ข้างนอกได้ '+p2+' (ปอยังไม่ยอมขึ้น ไม่ถูกซ้อม)')}
 // ขอโทษ: ห้องขังทำไม่ได้ ข้างนอกใช้หนึ่งช่วง เงิน −300 ยืนข้างคุณ +25 ตามป้าย ทำได้ครั้งเดียว
 {const S=mkS({day:1,cc:{lo:{por:25}}});X.CC(S);const a=api();const r1=K.ui(S,{k:'sorry',v:'por'},{kind:'ppl'},a);
  const S2=mkS({day:3,cc:{lo:{por:25}}});X.CC(S2);const a2=api();K.ui(S2,{k:'sorry',v:'por'},{kind:'ppl'},a2);const lab=K.sheets.ppl.body(mkS({day:3,cc:{lo:{por:25}}}));
  const again=K.ui(S2,{k:'sorry',v:'por'},{kind:'ppl'},api());
  ok(r1===null&&a2.spent&&a2.spent.fx.money===-300&&a2.spent.fx.l_por===25&&/เงิน −300/.test(lab)&&/ยืนข้างคุณ \+25/.test(lab)&&again===null,'ขอโทษ: ห้องขังทำไม่ได้ ข้างนอกได้ตามป้าย ทำซ้ำไม่ได้')}
 // ประกันตัว: รายชื่อสิบห้องขึ้นไปได้สัญญาประกันเช้าวันที่ 2 · ไม่ถึงต้องอยู่อีกคืน เช้าวันที่ 3 ใช้เงิน 1,500 ตามป้าย
 {const S=mkS({day:2,cc:{sig:10}});X.CC(S);const n=N.b2(S),c=n.choices[0],S1=J(S);const r=typeof c.r==='function'?c.r(S1):c.r;
  const S2=mkS({day:2,cc:{sig:9}});X.CC(S2);const n2=N.b2(S2),r2=n2.choices[0].r;const f2=Array.isArray(r2)?r2[1]:r2(J(S2))[1];
  const S3=mkS({day:3,flags:{jail2:1},cc:{sig:9}});X.CC(S3);const n3=N.m3(S3);const c3=n3.choices[0];const r3=typeof c3.r==='function'?c3.r(J(S3)):c3.r;
  ok(/สัญญาประกัน/.test(c.s)&&JSON.stringify(r).includes('bailBond')&&f2&&f2.flag==='jail2:1'&&X.cust({day:2,flags:{jail2:1}})&&!X.cust({day:2,flags:{}})&&/1,500/.test(c3.s)&&JSON.stringify(r3).includes('-1500'),'ประกันตัว: สิบห้องได้สัญญาประกัน · ไม่ถึงอยู่ห้องขังอีกคืน · เช้าวันที่ 3 ใช้เงิน 1,500')}}
// ---------- 6 ป้ายกับที่มาของหลักฐานสำคัญ ----------
{const T=new Set(KEY.flatMap(c=>[c,C[c].t].filter(t=>t&&t.length>=4))),leak=[];
 const chk=(w,s)=>{if(typeof s!=='string')return;const h=s.replace(/<[^>]+>/g,' ');T.forEach(t=>{if(h.includes(t))leak.push(w+': '+t)})};
 Object.entries(K.T).forEach(([w,st])=>st.forEach((s,i)=>{chk('talk '+w+i,s.g&&s.g[0]);chk('talk '+w+i,s.p&&s.p[0])}));
 X.PH.forEach(p=>chk('phone '+p.id,p.l));K.acts.forEach(a=>{chk('act '+a.id,a.l);chk('act '+a.id,typeof a.s==='function'?a.s(mkS({})):a.s)});
 K.PLACES.forEach(p=>chk('place '+p.id,p.name+' '+(p.hint||'')));K.mg.forEach(m=>{chk('mg '+m.id,m.title);chk('mg '+m.id,m.skip&&m.skip.l)});
 const PRES=/^(cy\d|t[1-5])$/;let presOK=0,presN=0;
 const S=mkS({day:5,clues:Object.keys(C),cc:{lo:{...X.LO0}}});X.CC(S);
 Object.keys(N).forEach(n=>{let o;try{o=N[n](J(S))}catch(e){return}if(!o||!o.choices)return;
  if(PRES.test(n)){presN++;const ids=o.choices.map(c=>c.l);const k=n[0]==='c'?'k'+n.slice(2):null;
    const right=k?(X.CT[k].con.ref||[]).map(r=>C[r].t):X.lkDocs(X.LK[+n[1]-1]).map(d=>'ยื่น'+C[d].t);const wrong=ids.filter(l=>!right.some(r=>l===r||l===r.replace(/^ยื่น/,'')||l==='ยื่น'+r));
    if(wrong.length>=2)presOK++;return}
  o.choices.forEach(c=>{chk('node '+n,c.l);chk('node '+n,typeof c.s==='function'?c.s(J(S)):c.s)})});
 ok(!leak.length,'ป้ายคุย โทรศัพท์ ปุ่ม สถานที่ มินิเกม และฉาก ไม่บอกชื่อหลักฐานสำคัญ '+[...new Set(leak)].slice(0,4).join(' | '));
 ok(presN>=8&&presOK===presN,'รายการให้ยื่นในศาล '+presOK+'/'+presN+' ฉาก มีของหลอกปนอย่างน้อยสองชิ้น');
 // ที่มาที่ไม่ใช่จับโกหก
 const src=new Set();const add=c=>[].concat(c||[]).forEach(x=>x&&src.add(x));
 K.PLACES.forEach(p=>p.steps.forEach(s=>add(Array.isArray(s)?s[0]:s.r&&s.r[0])));
 Object.values(K.T).flat().forEach(s=>{[s.g,s.p].forEach(o=>o&&o[2]&&add(o[2].clue))});
 K.scan(add,Object.keys(C));
 const no=KEY.filter(c=>!src.has(c));ok(!no.length,'หลักฐานสำคัญ '+KEY.length+' ชิ้น ทุกชิ้นมีทางได้ที่ไม่ใช่จับโกหก '+no.join(','))}
// ---------- 7 ในหน้า ----------
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:360,height:740}});await p.addInitScript(INPAGE);
const errs=[];p.on('pageerror',e=>errs.push(e.message));const URL='file://'+process.cwd()+'/index.html';
const inputs=()=>p.evaluate(()=>document.querySelectorAll('input:not([type=hidden]),textarea,select,[contenteditable=true]').length);
// เซฟเก่าของตอนนี้ที่ไม่มีสถานะศาลเลย
const got=[];p.on('request',x=>{const m=/\/(case|life)(\d+)\.js/.exec(x.url());if(m)got.push(m[1]+m[2])});
await p.goto(URL);await p.evaluate(()=>{localStorage.clear();localStorage.setItem('dormcase_cur','s10');
  localStorage.setItem('dormcase_s10',JSON.stringify({v:2,phase:'play',day:3,slot:0,money:2500,trust:55,heat:0,cond:60,clues:['charge','warrant'],flags:{},talk:{},place:{},seed:10}))});
got.length=0;await p.reload();await p.waitForFunction(()=>window.__game&&__game.S);await p.locator('[data-tab=dorm]').click();
const r=await p.evaluate(()=>({id:CASE.id,d:__game.S.day,cc:!!(__game.S.cc&&__game.S.cc.lo&&__game.S.cc.bd&&__game.S.cc.bd.k1),cb:__game.S.cc.cb}));
let ni=await inputs();
for(const s of ['dfb','ph','ppl']){const bt=p.locator(`[data-a=sheet][data-s=${s}]`);if(await bt.count()){await bt.first().click();ni+=await inputs();await p.locator('#sheet button[data-a=close]').click().catch(()=>{})}else ni+=100}
ok(r.id==='s10'&&r.d===3&&r.cc&&typeof r.cb==='number'&&!errs.length,'เซฟที่ไม่มีสถานะศาลเปิดได้ วันที่ '+r.d+' ศาลเชื่อเริ่ม '+r.cb+' '+errs.slice(0,2));
ok(got.length&&got.every(g=>/^(case|life)10$/.test(g)),'เปิดตอนที่ 10 โหลดเฉพาะไฟล์ของตอนนี้ '+got.join(','));
// ฉากศาล: คัดค้าน ซักค้าน ยื่นของ ไม่มีช่องพิมพ์
await p.evaluate(()=>{const S=__game.S;S.phase='node';S.day=5;S.clues=Object.keys(CASE.C);S.node='ck1';__game.render()});ni+=await inputs();
for(const n of ['cx1','cy1','t1','f_close']){await p.evaluate(n=>{__game.S.node=n;__game.render()},n);ni+=await inputs()}
ok(ni===0,'กระดาน โทรศัพท์ คนที่ยืนข้างคุณ และฉากศาล ไม่มีช่องพิมพ์ ('+ni+')');
ok(!errs.length,'ไม่มีข้อผิดพลาดในหน้า '+errs.slice(0,3));
console.log('fail',bad);await b.close();process.exit(bad?1:0)})();
