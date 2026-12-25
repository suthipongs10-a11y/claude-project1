// node tests/recap.js  (EPS=s1,s4 เลือกตอน · SHOTS=<โฟลเดอร์> เก็บภาพของตอน 1 4 8 10 ที่ 360 และ 420)
// ทบทวนคดี (game.js recapBody djHook renderBack) ทุกตอน:
// (a) เปิดได้จากปุ่มบนสุดของแท็บแฟ้ม เมนูเลือกตอน และหน้าเล่นต่อ ไม่ใช้ช่วงเวลา ไม่เขียนเซฟ ปิดแล้วกลับหน้าเดิม
// (b) เรื่องตั้งต้นตรงกับ intro blurb first และฉากแรกของตอน (c) คุณต้องไขอะไร: คำถามอย่างน้อยหนึ่งข้อ จำนวนช่องตรงแบบฟอร์ม เวลาที่เหลือ
// (d) เล่นสั้นๆ ผ่านปุ่มจริงสองวัน: ทุกสถานที่ที่ตรวจและทุกฉากที่เลือกมีบรรทัดในวันนั้น ไลน์กลุ่มแต่ละคืนมีหนึ่งบรรทัด
// (e) ไม่เผย: ชื่อหลักฐานที่ยังไม่ได้ ชื่อตัวการหรือคนลงมือในส่วนเป้าหมาย (เว้นที่บทเปิดบอกเอง) คำตอบที่ถูกของแบบฟอร์ม
// (f) เซฟเก่าไม่มี diary โหลดได้ บอกว่าบันทึกเริ่มนับจากวันนี้ วันก่อนหน้าใช้หลักฐานรายวัน
// (g) การ์ดเรื่องที่ผ่านมา: ขึ้นหลังกดเล่นต่อเมื่อห่างไป 7 ชม. ไม่ขึ้นเมื่อ 5 ชม. ไม่ขึ้นตอนเริ่มใหม่ ไม่ขึ้นถ้าเพิ่งเปิดแผ่นทบทวน
// (h) จอ 360 และ 420 ไม่ล้น แผ่นเลื่อนได้ ไม่มีข้อผิดพลาดในหน้า
const {INPAGE,TRUE,S2E}=require('./lib');const path=require('path'),fs=require('fs');
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:360,height:740},deviceScaleFactor:1});
await p.addInitScript(INPAGE);
// #w ในลิงก์: เปิดหน้าเล่นต่อเหมือนผู้เล่นจริง (INPAGE ปิดไว้สำหรับชุดอื่น)
await p.addInitScript(()=>{if(/w/.test(location.hash))delete window.__noWelcome});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()==='error'&&!/Failed to load resource/.test(m.text())&&errs.push(m.text()));
let bad=0,good=0;const ok=(c,m)=>{if(c)good++;else{bad++;console.log('FAIL',m)}};
const SHOTS=process.env.SHOTS||'';if(SHOTS)fs.mkdirSync(SHOTS,{recursive:true});
const URL='file://'+process.cwd()+'/index.html?norand=1&seed=1&nomg=1';
const shot=async n=>{if(SHOTS){await p.waitForTimeout(150);await p.screenshot({path:path.join(SHOTS,n+'.png')})}};
const st=()=>p.evaluate(()=>({d:__game.S.day,s:__game.S.slot,hr:__game.S.hr,n:__game.S.clues.length,ph:__game.S.phase}));
const saved=()=>p.evaluate(()=>localStorage.getItem(CASE.save));
const open=()=>p.evaluate(()=>!!document.querySelector('#sheet.on [data-rc=diary]'));
const sec=k=>p.evaluate(k=>{const e=document.querySelector(`#sheet [data-rc=${k}]`);return e?e.innerText:''},k);
const close=async()=>{await p.click('#sheet .sheethead [data-a=close]');await p.waitForTimeout(30)};
const sqz=t=>String(t||'').replace(/\s+/g,'');
// แผ่นไม่ล้นจอ ทุกอย่างในแผ่นอยู่ในกรอบ และข้อความยาวเลื่อนได้ในแผ่น
const fit=()=>p.evaluate(()=>{const bx=document.querySelector('.sheetbox'),r=bx.getBoundingClientRect(),W=innerWidth;let out=[];
  bx.querySelectorAll('*').forEach(e=>{const q=e.getBoundingClientRect();if(q.width&&(q.right>r.right+1||q.left<r.left-1))out.push(e.tagName+'.'+e.className+':'+Math.round(q.right))});
  return {page:document.documentElement.scrollWidth<=W,box:bx.scrollWidth<=bx.clientWidth+1,out:out.slice(0,4),scroll:bx.scrollHeight>bx.clientHeight}});
// เล่นหนึ่งก้าวผ่านปุ่มจริง: ฉากเลือกข้อแรกที่กดได้ ค่ำเปิดไลน์ ตอบไลน์ นอน กลางวันวน ปุ่มงานของคดี ตรวจสถานที่ คุยถามดี
const DRIVE=()=>{window.__drive=(maxDay,steps,noact)=>{const S=()=>__game.S,q=s=>[...document.querySelectorAll(s)].filter(b=>!b.disabled),log=[];let rot=0;const used={};
  const tab=t=>document.querySelector(`[data-tab=${t}]`)?.click();
  // ข้อแรกที่ไม่จบเกมทันที (ดูผลจากสำเนาของสถานะ ไม่แตะสถานะจริง)
  const pickSafe=()=>{const bs=q('#main [data-a=pick]'),n=__game.node(S().node);return bs.find(b=>{const c=n.choices[+b.dataset.i];try{const r=typeof c.r==='function'?c.r(JSON.parse(JSON.stringify(S()))):c.r;return !(r&&r[2]&&r[2].end)}catch(e){return true}})||bs[0]};
  for(let i=0;i<steps;i++){const s=S(),ph=s.phase;if(ph==='play'&&s.day>maxDay)break;
    if(ph==='node'){const b=pickSafe();if(!b)break;log.push({k:'n',d:s.day,t:__game.node(s.node).title});b.click();continue}
    if(ph==='dusk'){const b=q('#main [data-a=dusk]')[0];if(!b)break;b.click();continue}
    if(ph==='chat'){__chat('mediate');continue}
    if(ph==='sleep'){const b=q('#main [data-a=sleep]')[0];if(!b)break;b.click();continue}
    if(ph==='mg'){window.__mg&&__mg.skip();continue}
    if(ph!=='play')break;
    if(document.querySelector('#main [data-a=ans]')){const a=q('#main [data-a=ans]');(a.find(x=>x.dataset.k==='g')||a[0]||document.querySelector('#main [data-a=back]')).click();continue}
    if(document.querySelector('#main [data-a=arcopt],#main [data-a=deltalk]')){document.querySelector('#main [data-a=back]').click();continue}
    const k=rot++%3;let done=false;
    if(k===0){tab('dorm');const a=q('#main [data-a=act]').filter(b=>!b.classList.contains('memo')&&!(noact||[]).includes(b.dataset.id)&&(used[b.dataset.id]||0)<2)[0];if(a){used[a.dataset.id]=(used[a.dataset.id]||0)+1;a.click();done=true}}
    if(!done&&k<=1){tab('dorm');const a=q('#main [data-a=ins]');if(a.length){const x=a[rot%a.length],nm=x.firstChild.textContent.trim();log.push({k:'i',d:s.day,t:nm});x.click();done=true}}
    if(!done){tab('people');const a=q('#main [data-a=talk]');if(a.length){a[rot%a.length].click();done=true}}
    if(!done){tab('dorm');const a=q('#main [data-a=mg]');if(a.length){a[a.length-1].click();done=true}}
    if(!done)break}
  tab('dorm');return log};window.__pickSafe=()=>{const q=s=>[...document.querySelectorAll(s)].filter(b=>!b.disabled),bs=q('#main [data-a=pick]'),n=__game.node(__game.S.node);return bs.find(b=>{const c=n.choices[+b.dataset.i];try{const r=typeof c.r==='function'?c.r(JSON.parse(JSON.stringify(__game.S))):c.r;return !(r&&r[2]&&r[2].end)}catch(e){return true}})||bs[0]}};
await p.addInitScript(DRIVE);
// ตอน 4: แจ้งผู้กองมดเร็วเกินไปจบเกม (คนร้ายรู้ตัว) คนขับเล่นสั้นๆ จึงไม่กด
const NOACT={s4:['mod']};
const EPS=(process.env.EPS||'s1,s2,s3,s4,s5,s6,s7,s8,s9,s10'+S2E).split(','),SHOTE=['s1','s4','s8','s10'];
for(const id of EPS){const tag=id;
  await p.setViewportSize({width:360,height:740});
  await p.goto(URL);await p.evaluate(id=>{localStorage.clear();localStorage.setItem('dormcase_cur',id)},id);await p.reload();
  await p.waitForFunction(id=>window.CASE&&CASE.id===id&&document.querySelector('[data-a=start]'),id,{timeout:8000});
  // (g) เริ่มใหม่: หน้าแรกของตอน ไม่มีการ์ดเรื่องที่ผ่านมา ไม่มีปุ่มทบทวน
  ok(!(await p.locator('.rcback').count())&&!(await p.locator('#main [data-s=recap]').count()),tag+' fresh start: no nudge and no recap before the case starts');
  await p.click('[data-a=start]');await p.waitForTimeout(30);
  ok(!(await p.locator('.rcback').count()),tag+' fresh start: no nudge after start');
  // ฉากเปิดเรื่อง: เปิดแผ่นได้แม้ยังอยู่ในฉาก (ผ่านแท็บแฟ้มหลังเลือกฉากแรก)
  const log0=await p.evaluate(()=>{const o=[];for(let i=0;i<10&&__game.S.phase==='node';i++){const b=__pickSafe();if(!b)break;o.push({k:'n',d:__game.S.day,t:__game.node(__game.S.node).title});b.click()}return o});
  const D=await p.evaluate(()=>{const K=CASE,S=__game.S;return {intro:K.intro||[],blurb:K.blurb,first:K.first||[],fn:K.firstNode?__game.node(K.firstNode):null,keys:(K.concl&&K.concl.keys)||['doer','method','motive','boss'],days:K.days,clock:!!K.clock,ph:S.phase}});
  // ---------- (a) แท็บแฟ้ม ----------
  await p.evaluate(()=>document.querySelector('[data-tab=file]')?.click());
  const fb=await p.evaluate(()=>{const b=document.querySelector('#main [data-s=recap]'),f=document.querySelector('#main .tagrow');return b?{t:b.innerText,top:!f||b.getBoundingClientRect().top<f.getBoundingClientRect().top}:null});
  ok(fb&&fb.t.includes('ทบทวนคดี')&&fb.t.includes('ไม่ใช้เวลา')&&fb.top,tag+' file tab: recap button above the evidence '+JSON.stringify(fb));
  if(SHOTE.includes(id))await shot(`${id}_file_360`);
  if(await p.evaluate(()=>!!CASE.veil))await p.evaluate(()=>{__game.S.flags.fell=1;__game.save?__game.save():0;__game.render()});let s0=await st(),v0=await saved();await p.click('#main [data-s=recap]');ok(await open(),tag+' file tab opens the recap sheet');
  const op=sqz(await sec('open'));
  ok(op.includes(sqz(D.blurb))&&D.intro.every(x=>op.includes(sqz(x)))&&D.first.every(x=>op.includes(sqz(x)))&&(!D.fn||op.includes(sqz(D.fn.title))&&(!D.fn.text||op.includes(sqz(D.fn.text)))),tag+' opening text matches intro, blurb, first card and first scene');
  const goal=await sec('goal'),nq=await p.locator('#sheet [data-rc=goal] ol li').count();
  ok(nq>=1&&nq===D.keys.length,tag+' goal has one question per summary slot '+nq+'/'+D.keys.length);
  ok(D.clock?/เหลืออีก \d+ ชั่วโมง/.test(goal):(/เหลืออีก \d+ วัน/.test(goal)||goal.includes('วันสุดท้าย'))&&goal.includes('จาก '+D.days),tag+' goal states the time left: '+goal.split('\n').slice(-3).join(' / '));
  ok(await p.evaluate(()=>!!CASE.goal&&document.querySelector('#sheet [data-rc=goal]').innerText.includes(CASE.goal.stake)),tag+' goal shows the stake line');
  ok(!(await p.evaluate(()=>[...document.querySelectorAll('#sheet [data-rc=goal] li')].some(l=>/ช่อง|undefined|null/.test(l.innerText)))),tag+' questions read as questions');
  if(id==='s10')ok(goal.includes(await p.evaluate(()=>CASE.away(__game.S))),'s10 day 1: goal says you are in the cell');
  const f1=await fit();ok(f1.page&&f1.box&&!f1.out.length&&f1.scroll,tag+' 360: sheet fits and scrolls '+JSON.stringify(f1));
  if(SHOTE.includes(id)){await shot(`${id}_sheet_top_360`)}
  await close();ok(await p.evaluate(()=>__game.S.tab==='file'&&!document.querySelector('#sheet.on')),tag+' closing returns to the file tab');
  let s1=await st();ok(JSON.stringify(s0)===JSON.stringify(s1)&&v0===await saved(),tag+' recap used no slot and wrote nothing '+JSON.stringify([s0,s1]));
  // ---------- (d) เล่นสั้นๆ สองวัน ----------
  // ตอน 8: สมุดเวรของลุงเพิ่มอยู่ลึกเกินกว่าคนขับสองวันจะหาเจอ ใส่หลักฐานนี้ให้ก่อนเพื่อให้ได้เล่นฉากปี 2549
  if(id==='s8')await p.evaluate(()=>{const S=__game.S;if(!S.clues.includes('logBook'))S.clues.push('logBook')});
  const log=log0.concat(await p.evaluate(na=>__drive(2,60,na),NOACT[id]||[]));
  const R=await p.evaluate(()=>({S:JSON.parse(JSON.stringify(__game.S))}));const S=R.S;
  ok(S.diary.length>=3,tag+' diary has entries after a short run: '+S.diary.length);
  ok(S.diary.every(e=>e.d>=1&&e.d<=S.day&&typeof e.t==='string'&&e.t),tag+' diary entries have a day and a title');
  const byDay={};S.diary.forEach(e=>(byDay[e.d]=byDay[e.d]||[]).push(e));ok(Object.values(byDay).every(a=>a.length<=12),tag+' at most 12 lines a day');
  const insMiss=log.filter(x=>x.k==='i').filter(x=>!S.diary.some(e=>e.d===x.d&&e.t.includes(x.t)));
  ok(!insMiss.length,tag+' every inspected place has a line that day '+JSON.stringify(insMiss.slice(0,3)));
  const nMiss=log.filter(x=>x.k==='n').filter(x=>!S.diary.some(e=>e.t===x.t&&e.n));
  ok(!nMiss.length,tag+' every scene chosen has a line '+JSON.stringify(nMiss.slice(0,3)));
  ok(S.diary.filter(e=>e.c).every(e=>e.c.every(c=>S.clues.includes(c))),tag+' diary clues are clues the player holds');
  if(id==='s8')ok(S.diary.some(e=>e.e),'s8: lines from the 2006 logbook carry the era tag '+JSON.stringify(S.diary.map(e=>e.e||'').filter(Boolean).slice(0,2)));
  if(id==='s4')ok(S.diary.every(e=>typeof e.h==='number'),'s4: every line has its hour');
  await p.evaluate(()=>document.querySelector('[data-tab=file]').click());s0=await st();v0=await saved();await p.click('#main [data-s=recap]');
  const di=await sec('diary'),kn=await sec('know'),gl=await sec('goal');
  const dayN=await p.locator('#sheet .rcday').count();ok(dayN===S.day,tag+' one block per day so far '+dayN+'/'+S.day);
  ok(S.diary.filter(e=>e.d<=S.day).every(e=>sqz(di).includes(sqz(e.t))),tag+' every diary title shown in the sheet');
  const nights=S.chatLog.map(l=>l.d);ok(nights.length>=1&&(await p.locator('#sheet .rcday li.line').count())===new Set(nights.concat(S.pmLog.map(x=>x.d))).size,tag+' one LINE line per night '+nights.join(','));
  ok(S.chatLog.length?await p.locator('#sheet [data-rc=diary] [data-s=chatlog]').count()===1:true,tag+' button to the chat log');
  if(id==='s4')ok(/ชั่วโมงที่ \d+–\d+/.test(di),'s4: diary blocks are labelled in hours');
  // (e) ไม่เผย
  const L=await p.evaluate(([gl,di,kn])=>{const K=CASE,S=__game.S,vis=[...(K.intro||[]),K.blurb,K.accuseHint,...Object.values(K.tags||{}),...(K.first||[])].join(' ');
    const nm=[K.truth.boss,K.truth.hand].map(w=>K.P[w].name),keys=(K.concl.keys||['doer','method','motive','boss']);
    const tr=keys.map(k=>Array.isArray(K.concl[k])?(K.concl[k].find(o=>o.id===K.concl.truth[k])||{}).t:null).filter(t=>t&&t.length>=8&&!Object.values(K.PLACES).some(p=>(p.name||p.t)===t));// ชื่อสถานที่ในแท็บหอพักเห็นอยู่แล้ว ไม่นับว่าเผย
    const held=S.clues.map(c=>K.C[c]&&K.C[c].t).filter(Boolean).join(' ')+' '+Object.keys(S.hist).filter(k=>k.startsWith('t_')).map(k=>S.hist[k]).join(' ');
    // ชื่อหลักฐานที่ยังไม่เจอ แต่เป็นส่วนหนึ่งของชื่อหลักฐานที่ถืออยู่หรือชื่อฉากที่เห็นแล้ว ไม่นับว่าเผย
    const unf=Object.keys(K.C).filter(c=>!S.clues.includes(c)&&K.C[c].t.length>=4&&!vis.includes(K.C[c].t)&&!held.includes(K.C[c].t)).map(c=>K.C[c].t);
    const chosen=keys.map(k=>{const o=Array.isArray(K.concl[k])&&K.concl[k].find(o=>o.id===S.concl[k]);return o&&o.t}).filter(Boolean);
    return {goalNames:nm.filter(n=>gl.includes(n)&&!vis.includes(n)),clues:unf.filter(t=>gl.includes(t)||di.includes(t)||kn.includes(t)),truth:tr.filter(t=>(gl+di).includes(t)||(kn.includes(t)&&!chosen.includes(t)))}},[gl,di,kn]);
  ok(!L.goalNames.length&&!L.clues.length&&!L.truth.length,tag+' no leak '+JSON.stringify(L));
  const f2=await fit();ok(f2.page&&f2.box&&!f2.out.length,tag+' 360 after play: sheet fits '+JSON.stringify(f2));
  if(SHOTE.includes(id)){await p.evaluate(()=>{const b=document.querySelector('.sheetbox'),d=document.querySelector('#sheet [data-rc=diary]');b.scrollTop=d.offsetTop-40});await shot(`${id}_sheet_diary_360`);
    await p.evaluate(()=>{const b=document.querySelector('.sheetbox');b.scrollTop=b.scrollHeight});await shot(`${id}_sheet_end_360`)}
  await p.setViewportSize({width:420,height:820});await p.waitForTimeout(30);const f3=await fit();ok(f3.page&&f3.box&&!f3.out.length,tag+' 420: sheet fits '+JSON.stringify(f3));
  if(SHOTE.includes(id)){await p.evaluate(()=>{document.querySelector('.sheetbox').scrollTop=0});await shot(`${id}_sheet_top_420`);await p.evaluate(()=>{const b=document.querySelector('.sheetbox'),d=document.querySelector('#sheet [data-rc=diary]');b.scrollTop=d.offsetTop-40});await shot(`${id}_sheet_diary_420`)}
  await close();ok(JSON.stringify(s0)===JSON.stringify(await st())&&v0===await saved(),tag+' second open used no slot and wrote nothing');
  if(SHOTE.includes(id)){await p.evaluate(()=>{document.querySelector('[data-tab=file]').click();scrollTo(0,0)});await shot(`${id}_file_420`)}
  await p.setViewportSize({width:360,height:740});
  // ---------- (g) การ์ดเรื่องที่ผ่านมา และหน้าเล่นต่อ ----------
  const setLp=h=>p.evaluate(h=>{const k=CASE.save,s=JSON.parse(localStorage.getItem(k));if(h==null)delete s.lp;else s.lp=Date.now()-h*36e5;localStorage.setItem(k,JSON.stringify(s))},h);
  const welcome=async()=>{await p.goto('about:blank');await p.goto(URL+'#w');await p.waitForFunction(()=>window.__game&&__game.S&&document.querySelector('[data-a=resume]'),null,{timeout:8000})};
  await setLp(5);await welcome();
  ok(await p.evaluate(()=>{const b=[...document.querySelectorAll('#main button')];return b[0].dataset.a==='resume'&&b[1]&&b[1].dataset.s==='recap'&&b[1].innerText.includes('ทบทวนเรื่องก่อนเล่นต่อ')}),tag+' resume screen: resume first, recap second');
  s0=await st();v0=await saved();await p.click('#main [data-s=recap]');ok(await open(),tag+' resume screen opens the recap');
  ok(await p.locator('#main [data-a=resume]').count()===1,tag+' resume screen stays behind the sheet');await close();
  ok(await p.locator('#main [data-a=resume]').count()===1&&JSON.stringify(s0)===JSON.stringify(await st())&&v0===await saved(),tag+' closing returns to the resume screen, nothing spent');
  await p.click('[data-a=resume]');ok(!(await p.locator('.rcback').count())&&await p.evaluate(()=>document.querySelector('nav').style.display!=='none'),tag+' 5 hours away: resume goes straight to the game');
  await setLp(7);await welcome();await p.click('[data-a=resume]');
  const nd=await p.evaluate(()=>{const c=document.querySelector('.rcback');return c?{t:c.innerText,ps:c.querySelectorAll('p').length,b:[...document.querySelectorAll('#main button')].map(x=>x.dataset.a+(x.dataset.s||''))}:null});
  ok(nd&&nd.t.includes('เรื่องที่ผ่านมา')&&nd.t.includes(await p.evaluate(()=>CASE.goal.case))&&nd.ps>=3&&nd.ps<=4&&nd.b.join()==='backgo,sheetrecap',tag+' 7 hours away: nudge card with case, goal, day, last event '+JSON.stringify(nd));
  ok(nd&&nd.t.includes('ห่างไป 7 ชั่วโมง'),tag+' nudge says how long you were away');
  if(SHOTE.includes(id)){await shot(`${id}_nudge_360`);await p.setViewportSize({width:420,height:820});await shot(`${id}_nudge_420`);await p.setViewportSize({width:360,height:740})}
  const fn=await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);ok(fn,tag+' nudge fits 360');
  await p.click('#main [data-s=recap]');ok(await open(),tag+' nudge opens the full recap');await close();ok(await p.locator('.rcback').count()===1,tag+' closing returns to the nudge');
  s0=await st();await p.click('[data-a=backgo]');ok(!(await p.locator('.rcback').count())&&JSON.stringify(s0)===JSON.stringify(await st()),tag+' nudge: เล่นต่อ goes to the game, nothing spent');
  // เปิดแผ่นทบทวนจากหน้าเล่นต่อแล้ว: กดเล่นต่อไม่ต้องเห็นการ์ดซ้ำ
  await setLp(30);await welcome();await p.click('#main [data-s=recap]');await close();await p.click('[data-a=resume]');ok(!(await p.locator('.rcback').count()),tag+' no nudge right after reading the recap');
  // เมนูเลือกตอน
  await welcome();ok(await p.locator('#main [data-s=recap]').count()===1,tag+' menu: recap button on the current episode');
  s0=await st();v0=await saved();await p.click('#main [data-s=recap]');ok(await open(),tag+' menu opens the recap');await close();
  ok(await p.evaluate(()=>!!document.querySelector('#main [data-a=season]'))&&JSON.stringify(s0)===JSON.stringify(await st())&&v0===await saved(),tag+' closing returns to the menu, nothing spent');
  // ---------- (f) เซฟเก่าไม่มี diary ----------
  await p.evaluate(()=>{const k=CASE.save,s=JSON.parse(localStorage.getItem(k));delete s.diary;delete s.djFrom;delete s.lp;localStorage.setItem(k,JSON.stringify(s))});
  await p.goto('about:blank');await p.goto(URL);await p.waitForFunction(()=>window.__game&&__game.S&&document.querySelector('nav'),null,{timeout:8000});
  const os=await p.evaluate(()=>({diary:__game.S.diary,from:__game.S.djFrom,day:__game.S.day,ph:__game.S.phase}));
  ok(Array.isArray(os.diary)&&!os.diary.length&&os.from===os.day,tag+' old save loads with an empty diary from today '+JSON.stringify(os));
  await p.evaluate(()=>document.querySelector('[data-tab=file]')?.click());await p.click('#main [data-s=recap]');const od=await sec('diary');
  ok(od.includes('บันทึกเริ่มนับจากวันนี้'),tag+' old save: says the diary starts today');
  const dl=await p.evaluate(()=>{const S=__game.S,x=(S.dlog||[]).find(y=>y.d===1);return x&&x.n?CASE.C[S.clues[0]].t:null});
  if(dl)ok(od.includes(dl),tag+' old save: day 1 evidence from the daily log');
  await close();
  // เซฟเก่าไม่มีเวลาเล่นล่าสุด: ถือว่าห่างไปนาน
  await welcome();await p.click('[data-a=resume]');ok(await p.locator('.rcback').count()===1,tag+' old save without play time: nudge shows');
  console.log(`ok   ${tag}: diary ${S.diary.length} lines over ${S.day} days, ${S.chatLog.length} LINE nights`);
}
ok(!errs.length,'page errors '+JSON.stringify(errs.slice(0,5)));
console.log(`recap: ${good} passed, ${bad} failed`);await b.close();process.exit(bad?1:0)})();
