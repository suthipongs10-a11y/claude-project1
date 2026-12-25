// node tests/mini.js [s1,s2,s3,s4,s5] [SHOTS=โฟลเดอร์]  ทดสอบมินิเกมห้าแบบ ของจริงในแฟ้ม และคำว่า "ตอน"
// 1) ทุกมินิเกมของทุกตอน: ชนะได้ (ปุ่มจริง) พลาดได้ ข้ามได้ ได้หลักฐานของการกระทำเดิมเมื่อชนะหรือข้าม ไม่ได้เมื่อพลาด
// 2) ราคาที่เขียนบนปุ่มตรงกับค่าที่เปลี่ยนจริง (ชนะเทียบกับข้าม และพลาดเทียบก่อนเล่น)
// 3) โหลดหน้าใหม่กลางมินิเกม ได้ด่านเดิม (เมล็ดจากเซฟ) · พลาดแล้วไม่ตัน: ขั้นเดิมยังอยู่ เล่นใหม่ได้ด่านใหม่ และข้ามได้หลักฐาน
// 4) ปุ่มในมินิเกมสูงอย่างน้อย 44px ไม่ล้นจอ 360 และ 420 · ?nomg=1 ข้ามเองโดยจ่ายราคาข้าม
// 5) ของจริงในแฟ้มทุกชิ้นไม่ล้นจอ 360 · ไม่มีคำว่า ซีซั่น/ซีซัน บนหน้าจอหลัก
// SHOTS=dir เก็บภาพมินิเกม (เริ่ม กลาง ชนะ พลาด) และของจริงในแฟ้มทุกแบบ ที่กว้าง 360x740 และ 420x800
const {INPAGE,S2E}=require('./lib');const {chromium}=require('playwright');const fs=require('fs');
const EPS=(process.argv[2]||'s1,s2,s3,s4,s5'+S2E).split(','),SHOTS=process.env.SHOTS||'';
const KEY={s1:'dormcase2',s2:'dormcase_s2',s3:'dormcase_s3'};
(async()=>{const b=await chromium.launch();let bad=0,pass=0;const errs=[];
const fail=m=>{bad++;console.log('FAIL',m)},ok=m=>{pass++;console.log('ok  ',m)};
if(SHOTS)fs.mkdirSync(SHOTS,{recursive:true});
for(const [W,H] of [[360,740],[420,800]].filter(x=>!process.env.WID||x[0]==process.env.WID)){
const p=await b.newPage({viewport:{width:W,height:H}});await p.addInitScript(INPAGE);p.on('pageerror',e=>errs.push(e.message));
const BASE='file://'+process.cwd()+'/index.html?norand=1&seed=1';
const shot=async n=>{if(SHOTS)await p.screenshot({path:`${SHOTS}/${n}_${W}.png`,fullPage:true})};
const boot=async(id,q='')=>{await p.goto(BASE+q);await p.evaluate(id=>{localStorage.clear();localStorage.setItem('dormcase_cur',id)},id);await p.goto(BASE+q);
  await p.evaluate(()=>{document.querySelector('[data-a=start]')?.click()})};
// ตั้งสถานะให้การกระทำของมินิเกมนี้ทำได้ทันที แล้วคืนหลักฐานที่การกระทำนั้นให้
const setup=id=>p.evaluate(id=>{const S=__game.S,K=CASE,h=K.mg.find(x=>x.id===id),t=h.at,first=a=>a&&a.length?[a[0]]:[];
  // ตอนนาฬิกาที่ก้าวละไม่ถึงชั่วโมง (s14) เวลาเดินด้วย S.hr ตั้งให้ตรงกับวันที่ 3
  if(K.clock&&K.clock.step<60){S.hr=2*K.clock.block;// สายตามเวลาถือว่าดังไปแล้ว ไม่ให้เด้งฉากทับกลางการทดสอบ
    S.calls=Object.fromEntries((K.clock.calls||[]).map(c=>[c.id,1]))}
  Object.assign(S,{phase:'play',day:3,slot:0,trust:60,heat:10,money:3000,cond:60,mga:null,mgs:{},tab:'dorm'});if(K.veil&&!(t.talk&&!K.P[t.talk])){S.flags.fell=1;S.flags.seen=1}S.today={...S.today,ins:[],g:[],pr:[],mgp:[]};
  let need=[],target=null;
  if(t.ins){const pl=K.PLACES.find(x=>x.id===t.ins),st=pl.steps[t.step||0];S.place[t.ins]=t.step||0;need=first(pl.need).concat(Array.isArray(st)?[]:first(st.need));target=(Array.isArray(st)?st:st.r)[0]}
  // มินิเกมในฉาก (at.pick): ตั้งฉากด้วย at.prep ของคดี หลักฐานที่ได้คือ at.gives
  else if(t.pick){t.prep(S);target=t.gives||null}
  else if(t.re){need=[t.re].concat(first(K.C[t.re].re.need));target=K.C[t.re].re.fx&&K.C[t.re].re.fx.clue;S.re=S.re.filter(c=>c!==t.re)}
  else{S.talk[t.talk]=t.stage;const st=K.T[t.talk][t.stage];
    // ขั้นที่เปิดเฉพาะบางวัน (เช่นก่อนตำรวจยึดเครื่อง) เลือกวันแรกที่ขั้นนั้นเปิด
    if(st.cond&&!st.cond(S))for(let d=1;d<=K.days;d++){S.day=d;if(st.cond(S))break}
    const k=t.a&&!t.a.includes('g')?'p':'g',c=k==='p'?(st.p||st.g):st.g;target=c[2].clue}
  need=need.concat((h.cfg&&h.cfg.from)||[]);
  const T=[].concat(target||[]);S.clues=[...new Set(need)].filter(c=>!T.includes(c)&&K.C[c]);__game.render();return {target:T,type:h.type,need:S.clues.slice(),pick:!!t.pick}},id);
const snap=()=>p.evaluate(()=>{const S=__game.S;return {trust:S.trust,heat:S.heat,money:S.money,slot:S.slot,hr:S.hr,clock:!!CASE.clock,clues:S.clues.slice(),place:{...S.place},talk:{...S.talk},phase:S.phase,node:S.node,mgs:JSON.parse(JSON.stringify(S.mgs))}});
const core=st=>{const o={...st};delete o.left;delete o.pos;delete o.inZone;return JSON.stringify(o)};
const open=id=>p.evaluate(id=>{__mg.go(id);return __mg.open()},id);
for(const ep of EPS){
 await boot(ep);const hooks=await p.evaluate(()=>CASE.mg.map(h=>({id:h.id,type:h.type,at:h.at,title:h.title})));
 const types=new Set(hooks.map(h=>h.type));
 if(W===360){(ep==='s42'?['lamp','splice','sync','shade','dig','film','lock','talk','gap','drum','wake','berth']:ep==='s41'?['seal','stub','tear','splice','safe','feed','talk','hush','run','knock','draft','hold']:ep==='s40'?['tree','face','cctv','punch','beam','lock','talk','hush','run','type','wire','line']:ep==='s39'?['drum','tear','film','stub','safe','talk','sync','breath','run','hold','feed','wake']:ep==='s38'?['maze','cctv','stub','dig','film','tear','safe','talk','run','hold','feed','berth']:ep==='s37'?['hush','take','reel','breath','shade','safe','tear','talk','run','knock','berth','feed']:ep==='s36'?['beam','breath','face','safe','shade','tear','talk','run','knock','berth','feed']:ep==='s35'?['reel','shade','wire','sync','film','type','lock','hold','talk','knock','punch']:ep==='s34'?['take','film','feed','sync','shade','hold','tear','lock','talk','face']:ep==='s33'?['berth','shunt','gap','sync','tear','hold','face','shade','talk']:ep==='s32'?['gap','run','tear','hold','shade','lock','sync','knock','talk']:ep==='s31'?['berth','feed','stub','breath','knock','safe','talk','wire','type']:ep==='s30'?['shunt','punch','lock','tear','sync','talk','run','shade','hold']:ep==='s29'?['film','sync','type','hold','talk','wake','tear']:ep==='s28'?['type','dunk','tear','safe','stub','talk','hold','sync','run']:ep==='s27'?['type','sync','stub','safe','tear','talk','hold','run']:ep==='s26'?['wire','tear','lock','cctv','sync','safe','talk','run','hold']:ep==='s25'?['type','splice','sync','safe','tear','lock','talk','run','hold']:ep==='s24'?['shade','film','dig','tear','safe','lock','talk','run','hold']:ep==='s23'?['draft','run','knock','safe','tear','lock','talk','hold']:ep==='s17'?['line','splice','safe','tear','cctv','talk','flow']:ep==='s22'?['film','tear','safe','lock','talk','run','breath']:ep==='s21'?['dig','cctv','feed','lock','talk','run']:ep==='s20'?['feed','sync','talk','safe','lock','flow','cctv','line','hold']:ep==='s19'?['feed','breath','safe','cctv','lock','tear','talk','line','run']:ep==='s18'?['feed','knock','safe','cctv','tear','sync','talk','line','run']:['lock','tear','cctv','safe','talk']).every(t=>types.has(t))?ok(`${ep} มีมินิเกมครบห้าแบบ (${hooks.length} จุด): ${hooks.map(h=>h.id+':'+h.type).join(' ')}`):fail(ep+' missing types '+[...types])}
 for(const h of hooks){const tag=`${ep}/${h.id}(${h.type})@${W}`;
  // ---------- ชนะด้วยปุ่มจริง ----------
  await boot(ep);let s=await setup(h.id);const b0=await snap();const o=await open(h.id);
  if(!o||o.id!==h.id){fail(tag+' did not open '+JSON.stringify(o)+' need '+s.need);continue}
  const out=await p.evaluate(id=>__mg.out(id),h.id);
  const ui=await p.evaluate(()=>{const box=document.getElementById('mgbox'),r=[...box.querySelectorAll('button')].filter(b=>b.offsetParent).map(b=>{const q=b.getBoundingClientRect();return [b.textContent.trim().slice(0,18),Math.round(q.width),Math.round(q.height)]});
    return {small:r.filter(x=>x[2]<44||x[1]<44),over:document.documentElement.scrollWidth>innerWidth+1,skip:box.querySelector('[data-m=skip] small').textContent,instr:box.querySelector('.mgi').textContent,risk:box.querySelector('.mgrisk').textContent}});
  if(ui.small.length)fail(tag+' buttons under 44px '+JSON.stringify(ui.small));if(ui.over)fail(tag+' horizontal overflow');
  if(ui.skip!==out.skip.c)fail(tag+' skip label '+ui.skip+' vs '+out.skip.c);
  if(!ui.risk.includes(out.win.l)||!ui.risk.includes(out.fail.l))fail(tag+' risk line lacks outcome labels');
  for(const k of ['win','fail','skip']){const l=await p.evaluate(fx=>__mg.lbl(fx),out[k].fx);if(l&&!(k==='skip'?out.skip.c:out[k].l).includes(l))fail(tag+' '+k+' label lacks '+l)}
  await shot(`${ep}_${h.id}_1start`);
  // กดปุ่มจริงหนึ่งครั้งให้เห็นว่าแตะได้
  const pre0=await p.evaluate(()=>__mg.state());
  const mid=await p.evaluate(()=>{const st0=JSON.stringify(__mg.state()),box=document.getElementById('mgbox'),q=s=>box.querySelector(s);const t=__mg.state().type;
    if(t==='lock')q('[data-m=push]').click();else if(t==='tear'){const a=box.querySelectorAll('.mgpc');a[0].click();a[1].click()}else if(t==='cctv')q('[data-m=next]').click();
    else if(t==='safe')q('[data-m=k][data-k="1"]').click();else if(t==='cipher')q('[data-m=t]').click();else if(t==='line')q('.mgasks [data-m^=a]').click();else if(t==='splice')q('[data-m=r]').click();else if(t==='breath')q('[data-m=calm]').click();else if(t==='hold'||t==='dig'||t==='film'||t==='draft'||t==='shade')q('[data-m=calm]').click();else if(t==='knock')q('[data-m=calm]').click();else if(t==='feed')q('[data-m^=f]').click();else if(t==='type')q('[data-m=t]').click();else if(t==='wire')q('[data-m=nx]').click();else if(t==='wake')q('[data-m=h0]').click();else if(t==='shunt')q('[data-m=m1]').click();else if(t==='punch')q('[data-m=no]').click();else if(t==='tree')q('[data-m=n0]').click();else if(t==='seal')q('[data-m=l]').click();else if(t==='lamp')q('[data-m=g0]').click();else if(t==='berth')q('[data-m=p0]').click();else if(t==='face')q('[data-m=f0]').click();else if(t==='take'||t==='reel')q('[data-m=i0]').click();else if(t==='beam')q('.bmg button').click();else if(t==='hush')q('[data-m=calm]').click();else if(t==='maze'||t==='drum')q('[data-m=calm]').click();else if(t==='gap')q('[data-m=go]').click();else if(t==='stub')q('[data-m=s0]').click();else if(t==='dunk')q('[data-m=d0]').click();else if(t==='sync')q('[data-m^=o]').click();else if(t==='run')q('[data-m=l]').click();
    else if(t==='flow'){const s=__mg.state(),[x,y]=s.xy(s.best),v=q('.mgcv'),r=v.getBoundingClientRect();v.dispatchEvent(new PointerEvent('pointerdown',{clientX:r.left+x*r.width,clientY:r.top+y*r.height,bubbles:true}))}else q('[data-m=a][data-k=w]').click();return st0!==JSON.stringify(__mg.state())});
  if(!mid)fail(tag+' tapping a control changed nothing');
  await shot(`${ep}_${h.id}_2mid`);
  // โหลดใหม่กลางเกม: ยังอยู่ในมินิเกมเดิม ด่านเดิม
  const st1=await p.evaluate(()=>__mg.state());await p.reload();
  const st2=await p.evaluate(()=>({ph:__game.S.phase,o:__mg.open(),st:__mg.state()}));
  const fresh=o=>{const x={...o};['at','bt','good','left','pos','inZone','pin','f','got','miss','cur','tries','log','i','comp','truth','want','right','over','lines','found','calm','holds','caught','gone','tick','best','xy','n','seq','mode','guard','lane','d','hits','next','dist','bad','hot','cold','ans','held','ok'].forEach(k=>delete x[k]);return JSON.stringify(x)};
  if(st2.ph!=='mg'||!st2.o||st2.o.id!==h.id)fail(tag+' reload left the mini-game '+st2.ph);
  // เทียบกับสถานะก่อนแตะด้วย: ถ้าแตะแรกบังเอิญดันเดือยเข้า ช่องสีเขียวของเดือยถัดไปต่างไป ไม่ได้แปลว่าสุ่มใหม่
  else if(fresh(st1)!==fresh(st2.st)&&fresh(pre0)!==fresh(st2.st))fail(tag+' reload rerolled '+fresh(st1)+' vs '+fresh(st2.st));
  else ok(tag+' โหลดใหม่ได้ด่านเดิม');
  // ชนะ: คลิกปุ่ม "ไปต่อ" ของจริง
  await p.evaluate(()=>__mg.solve(true));const won=await p.evaluate(()=>{const b=document.querySelector('#mgbox [data-m=ok]');return {over:__mg.state().over,c:b&&b.querySelector('small').textContent}});
  if(won.over!=='win')fail(tag+' solve did not win');if(won.c!==out.win.l)fail(tag+' win button label '+won.c);
  await shot(`${ep}_${h.id}_3win`);
  await p.click('#mgbox [data-m=ok]');const aW=await snap();
  const has=(a,t)=>t.every(c=>a.clues.includes(c));const gotW=has(aW,s.target);
  if(aW.phase==='mg')fail(tag+' still in mg after win');
  if(!gotW)fail(tag+' win did not give '+s.target);
  if(out.win.fx.clue&&!aW.clues.includes(out.win.fx.clue))fail(tag+' win bonus clue missing '+out.win.fx.clue);
  // ---------- ข้ามด้วยปุ่มจริง ----------
  await boot(ep);s=await setup(h.id);await open(h.id);await p.click('#mgbox [data-m=skip]');const aS=await snap();
  if(!has(aS,s.target))fail(tag+' skip did not give '+s.target);
  const D=(a,k)=>a[k]-b0[k],fxv=(fx,k)=>fx[k]||0;
  for(const k of ['trust','heat','money']){const want=fxv(out.win.fx,k)-fxv(out.skip.fx,k),got=D(aW,k)-D(aS,k);if(want!==got)fail(`${tag} ${k}: win-skip ${got} but labels say ${want}`)}
  // ---------- พลาด แล้วเล่นใหม่ ----------
  await boot(ep);s=await setup(h.id);const f0=await snap();await open(h.id);
  await p.evaluate(()=>__mg.fail(true));const fc=await p.evaluate(()=>{const b=document.querySelector('#mgbox [data-m=ok]');return {over:__mg.state().over,c:b&&b.querySelector('small').textContent}});
  if(fc.over!=='fail')fail(tag+' fail() did not fail');if(fc.c!==out.fail.l)fail(tag+' fail button label '+fc.c);
  await shot(`${ep}_${h.id}_4fail`);
  await p.click('#mgbox [data-m=ok]');const aF=await snap();
  // s17: มินิเกมในฉากให้ผลผ่านบทของฉาก ตัวเลขอยู่ในป้าย และฉากที่จบชั่วโมง (rush17) มีผลต้นชั่วโมงตามมา จึงเทียบกับป้ายแทน
  const story=/^s(1[7-9]|[2-4]\d)$/.test(ep)&&s.pick;if(story){const N0=await p.evaluate(()=>CASE.names),NM={cond:ep==='s18'?'แรงของคนปลายสาย':ep==='s17'?'ตามทัน':N0.cond,heat:ep==='s17'||ep==='s18'?'คนคุมรู้ตัว':N0.heat},q=k=>{const m=new RegExp(k+' ([+−])(\\d+)').exec(out.fail.l);return m?(m[1]==='+'?1:-1)*m[2]:0};
    const w=await p.evaluate(([n,i])=>{const S={...__game.S,mgs:{[i]:{r:'fail'}}},c=CASE.N[n](S).choices.find(c=>c.mg===i);return c.r(S)[1]},[f0.node,h.id]);if((w.cond||0)!==q(NM.cond)||(w.trust||0)!==q('ไว้ใจ')||(w.heat||0)!==q(NM.heat)||w.money)fail(tag+' fail label '+out.fail.l+' vs '+JSON.stringify(w))}
  else for(const k of ['trust','heat','money']){const want=fxv(out.fail.fx,k),got=aF[k]-f0[k];if(want!==got)fail(`${tag} ${k}: fail changed ${got} but label says ${want}`)}
  // ตอนนาฬิกาชั่วโมง: พลาดแล้วใช้ชั่วโมงตามป้ายปุ่ม (ไม่ใช่หนึ่งช่วง)
  if(story){if(aF.phase==='node'&&aF.node===f0.node)fail(tag+' scene fail did not move the scene on')}
  else if(f0.clock&&s.pick){// ตอนนาฬิกาเดินละเอียด (s14): ทางเลือกในฉากใช้หนึ่งหน่วยเวลาแล้วออกจากฉากกลับไปเล่นต่อ
    if(aF.hr-f0.hr!==1)fail(tag+' scene fail used '+(aF.hr-f0.hr)+' units');if(aF.phase==='node'&&aF.node===f0.node)fail(tag+' scene fail did not move the scene on')}
  else if(f0.clock){const m=/ใช้ (\d+) (ชม\.|นาที)/.exec(fc.c||''),units=m&&(m[2]==='นาที'?+m[1]/(await p.evaluate(()=>CASE.clock.step||60)):+m[1]);if(!m||aF.hr-f0.hr!==units)fail(tag+' fail used '+(aF.hr-f0.hr)+' time units but label says '+(fc.c||''))}
  else if(s.pick){if(aF.slot!==f0.slot)fail(tag+' scene fail used a slot');if(aF.phase!=='node'||aF.node===f0.node)fail(tag+' scene fail did not move the scene on '+aF.phase+' '+aF.node)}
  else if(aF.slot!==f0.slot+1)fail(tag+' fail did not use one slot');
  if(s.target.some(c=>aF.clues.includes(c)))fail(tag+' fail still gave the clue');
  if(JSON.stringify(aF.place)!==JSON.stringify(f0.place)||JSON.stringify(aF.talk)!==JSON.stringify(f0.talk))fail(tag+' fail advanced the step');
  // มินิเกมในฉาก: พลาดแล้วฉากเดินต่อ เล่นซ้ำไม่ได้ (ป้ายพลาดบอกไว้แล้ว)
  if(s.pick){const o3=await p.evaluate(id=>__mg.open(),h.id);if(o3)fail(tag+' scene mini-game reopened after fail');else ok(tag+' ชนะ ข้าม พลาด ราคาตรงป้าย พลาดแล้วฉากเดินต่อโดยไม่ได้ '+s.target.join('+'))}
  else{const o2=await open(h.id);
  if(!o2||o2.id!==h.id||o2.n!==1)fail(tag+' retry did not reopen with a new round '+JSON.stringify(o2));
  else{await p.click('#mgbox [data-m=skip]');const aR=await snap();if(!has(aR,s.target))fail(tag+' retry skip did not give clue');else ok(tag+' ชนะ ข้าม พลาด ราคาตรงป้าย พลาดแล้วยังเล่นใหม่และได้ '+(s.target.join('+')||'ผล'))}}
  // ---------- ?nomg=1 ----------
  if(W===360){await boot(ep,'&nomg=1');s=await setup(h.id);const n0=await snap();await p.evaluate(id=>__mg.go(id),h.id);const n1=await snap();
   if(n1.phase==='mg'||!has(n1,s.target)||(n1.mgs[h.id]||{}).r!=='skip')fail(tag+' nomg did not auto-skip');
   for(const k of ['trust','heat','money'])if(D(n1,k)-D(aS,k)+ (b0[k]-n0[k])!==0)fail(tag+' nomg cost differs from skip on '+k)}
 }
 // ---------- ของจริงในแฟ้ม ----------
 if(W===360||SHOTS){await boot(ep);const docs=await p.evaluate(()=>{const S=__game.S,ids=Object.keys(CASE.C).filter(c=>CASE.C[c].doc);S.phase='play';S.clues=ids;S.tab='file';__game.render();document.querySelector('[data-tab=file]')?.click();
   const els=[...document.querySelectorAll('.doc')];return {ids,kinds:ids.map(c=>CASE.C[c].doc.tpl),n:els.length,over:els.filter(e=>e.scrollWidth>e.clientWidth+1||e.getBoundingClientRect().right>innerWidth+1).map(e=>e.className+' '+e.scrollWidth+'/'+e.clientWidth+' '+e.textContent.slice(0,40)),page:document.documentElement.scrollWidth>innerWidth+1}});
  if(docs.n<docs.ids.length)fail(`${ep} docs rendered ${docs.n}/${docs.ids.length}`);if(docs.over.length||docs.page)fail(`${ep} docs overflow @${W} `+docs.over);
  else ok(`${ep} ของจริงในแฟ้ม ${docs.ids.length} ชิ้น (${[...new Set(docs.kinds)].join(' ')}) ไม่ล้นจอ ${W}`);
  if(SHOTS){const seen=new Set(),hs=await p.$$('.doc');for(let i=0;i<hs.length;i++){const k=(await hs[i].getAttribute('class')).split(' ')[1];if(seen.has(k))continue;seen.add(k);await hs[i].evaluate(e=>e.scrollIntoView({block:'center'}));await hs[i].screenshot({path:`${SHOTS}/doc_${ep}_${k}_${W}.png`})}
   await shot(`${ep}_file_docs`)}}
}
// ---------- คำว่า "ตอน" บนหน้าจอหลัก ----------
// เจ้าของขอให้เรียกซีซั่นของเกมว่า "ซีซั่น 1/2" ได้ (หัวข้อเมนู ปุ่มเปิดซีซั่น 2 ป้ายตอน) คำนี้ในความหมายอื่น เช่นเรียกคดีหนึ่งว่าซีซั่น ยังห้ามเหมือนเดิม
if(W===360){const BAD=/ซีซั่น|ซีซัน|ซีซั/,OKS=/ซีซั่น [1-9](?![0-9])/g;const seen=[];
 for(const ep of EPS){await boot(ep);
  const scr=async n=>{const t=await p.evaluate(()=>document.body.innerText);seen.push(n);if(BAD.test(t.replace(OKS,'')))fail(ep+' screen '+n+' shows season word: '+t.match(/.{0,20}(ซีซั่น|ซีซัน|ซีซั).{0,20}/)[0])};
  await p.goto(BASE);await scr('intro');
  await p.evaluate(()=>document.querySelector('[data-a=start]')?.click());await scr('after start');
  await p.evaluate(()=>{__game.S.phase='play';__game.render()});for(const t of ['dorm','people','file']){await p.evaluate(t=>document.querySelector(`[data-tab=${t}]`)?.click(),t);await scr('tab '+t)}
  await p.evaluate(()=>document.querySelector('[data-a=menu]')?.click());await scr('menu');
  await p.evaluate(()=>document.querySelector('[data-a=book]')?.click());await scr('book');
  await p.evaluate(()=>{document.querySelector('[data-a=bookback]')?.click();document.querySelector('[data-a=season][data-id=s1]')?.click()});
  await p.evaluate(()=>{__game.S.phase='accuse';__game.render();__fill({doer:__opts('doer')[0]});__submit()});await scr('end');
 }
 ok('ไม่มีคำว่า ซีซั่น/ซีซัน บนหน้าจอ: '+[...new Set(seen)].join(', '))}
await p.close()}
console.log('errors',errs.slice(0,5),'pass',pass,'fail',bad);await b.close();process.exit(bad||errs.length?1:0)})();
