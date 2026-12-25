// node tests/hint_compat.js [games=20]  ทดสอบการดูดวงจ่ายเงินของแม่หมอ และการโหลดเซฟรูปแบบเก่า
// 1) เซฟจริงจากเวอร์ชันก่อนเพิ่มตัวละครใหม่ (ไม่มี mor rider lock junk ใน talk) ต้องโหลดและเล่นต่อได้โดยไม่มี error
// 2) ดูดวงต้องหักเงินตามราคา ใช้หนึ่งช่วงเวลา ได้วันละครั้ง และต้องชี้ไปที่คนหรือสถานที่ที่ยังให้หลักฐานใหม่ได้เสมอ
const OLD={
 "s1": {"v": 2, "day": 1, "slot": 3, "money": 1600, "trust": 52, "cond": 46, "heat": 0, "clues": ["safe", "cctv"], "talk": {"mint": 0, "ton": 0, "sri": 0, "keng": 0, "chom": 0, "wit": 0, "hong": 0, "phum": 0, "aoy": 0, "prae": 0}, "place": {"office": 1, "cctv": 1}, "flags": {}, "tab": "dorm", "phase": "node", "last": {"title": "ทำกับข้าวเลี้ยงผู้เช่า", "text": "คุณยืมครัวป้าศรีทำแกงหม้อใหญ่ ตั้งโต๊ะที่ลานหอ คนที่ไม่เคยคุยกันได้นั่งกินข้าวด้วยกัน และมีคนเริ่มเรียกชื่อคุณ", "delta": "เงิน -400 · ความไว้ใจ +8"}, "end": null, "node": "n1", "after": "sleep", "scene": "corr", "seen": 0}, "s2": {"v": 2, "day": 1, "slot": 3, "money": 2100, "trust": 58, "cond": 50, "heat": 0, "clues": ["phone", "drive"], "talk": {"kru": 0, "noon": 0, "boon": 0, "thana": 0, "tee": 0, "sri": 0, "chom": 0, "ton": 0, "phum": 0, "aoy": 0, "prae": 0}, "place": {"r303": 1, "rentbox": 1}, "flags": {}, "tab": "dorm", "phase": "node", "last": {"title": "ทำกับข้าวเลี้ยงผู้เช่า", "text": "คุณยืมครัวป้าศรีทำแกงหม้อใหญ่ ตั้งโต๊ะที่ลานหอ คนที่ไม่เคยคุยกันได้นั่งกินข้าวด้วยกัน และมีคนเริ่มเรียกชื่อคุณ", "delta": "เงิน -400 · ความไว้ใจ +8"}, "end": null, "node": "n1", "after": "sleep", "scene": "stair", "seen": 0}};
// 3) เซฟจริงจากก่อนเพิ่มแบบฟอร์มสรุปคดี จับโกหก อำนาจเจ้าของหอ และความจำ (tests/old_saves.json ช่วงเล่น ฉากเหตุการณ์ คืนชี้ตัว) ต้องเล่นต่อจนจบได้
const {INPAGE,S2E}=require('./lib'),PRE=require('./old_saves.json');
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage();await p.addInitScript(INPAGE);
const errs=[];p.on('pageerror',e=>errs.push(e.message));let bad=0;const fail=m=>{bad++;console.log('FAIL',m)};
// ?nomg=1: มินิเกมข้ามอัตโนมัติ (จ่ายราคาข้าม) ให้ผู้เล่นสุ่มไม่ค้างหน้ามินิเกม มินิเกมเองทดสอบใน tests/mini.js
const URL='file://'+process.cwd()+'/index.html?nomg=1',G=+process.argv[2]||20;
const q=s=>p.evaluate(s=>[...document.querySelectorAll(s)].filter(b=>!b.disabled).length,s);
for(const id of (process.env.EPS||'s1,s2,s3,s5'+S2E).split(',')){
 // ---------- เซฟเก่า ----------
 for(const [name,save] of [...(OLD[id]?[['real',JSON.stringify(OLD[id])]]:[]),['bare',null]]){
  await p.goto(URL);
  await p.evaluate(([id,save])=>{localStorage.clear();localStorage.setItem('dormcase_cur',id);const key=(({s1:'dormcase2',s2:'dormcase_s2',s3:'dormcase_s3'})[id]||CASES[id].save);
    // bare: เซฟเก่าแบบขั้นต่ำ ไม่มี talk flags place และมีหลักฐานที่ไม่รู้จัก
    localStorage.setItem(key,save||JSON.stringify({v:2,day:2,slot:1,money:900,trust:50,cond:50,heat:10,clues:['zzzGone'],tab:'people',phase:'play',last:null,end:null,node:null,after:null,scene:'ext',seen:0}))},[id,save]);
  await p.reload();
  const before=errs.length;
  for(let i=0;i<12;i++){const S=await p.evaluate(()=>({ph:__game.S.phase,slot:__game.S.slot}));
    if(S.ph==='node')await p.locator('[data-a=pick]:not([disabled])').first().click();
    else if(S.ph==='sleep')await p.locator('[data-a=sleep]').click();
    else if(S.ph==='dusk')await p.locator('[data-a=dusk]').click();
    else if(S.ph==='chat')await p.evaluate(()=>__chat());
    else if(S.ph==='play'){await p.click('[data-tab=people]');
      const w=await p.evaluate(()=>['mor','rider','lock','junk'].find(w=>{const b=document.querySelector(`[data-a=talk][data-w=${w}]`);return b&&!b.disabled}));
      if(w){await p.click(`[data-a=talk][data-w=${w}]`);await p.locator('[data-a=ans]').first().click()}
      else{await p.click('[data-tab=dorm]');await p.locator('[data-a=mg][data-k=rent]:not([disabled]),[data-a=ins]:not([disabled]),[data-a=act]:not([disabled])').first().click()}}
    else break}
  const st=await p.evaluate(()=>({talk:__game.S.talk,clues:__game.S.clues,day:__game.S.day,ph:__game.S.phase,flags:__game.S.flags}));
  const keys=Object.keys(await p.evaluate(()=>CASE.P));
  if(keys.some(k=>typeof st.talk[k]!=='number'))fail(id+' '+name+' talk keys missing '+JSON.stringify(st.talk));
  if(st.clues.includes('zzzGone'))fail(id+' '+name+' unknown clue kept');
  if(errs.length>before)fail(id+' '+name+' page errors '+errs.slice(before));
  console.log(`ok   ${id} old save (${name}) โหลดได้ เล่นต่อถึงวันที่ ${st.day} phase ${st.ph} talk.mor=${st.talk.mor}`);
 }
 // ---------- เซฟก่อนเพิ่มแบบฟอร์มสรุปคดี: เล่นต่อจนจบ ----------
 for(const [ph,save] of Object.entries(PRE[id]||{})){
  await p.goto(URL);await p.evaluate(([id,save])=>{localStorage.clear();localStorage.setItem('dormcase_cur',id);localStorage.setItem((({s1:'dormcase2',s2:'dormcase_s2',s3:'dormcase_s3'})[id]||CASES[id].save),save)},[id,JSON.stringify(save)]);
  await p.reload();const before=errs.length;
  const r=await p.evaluate(()=>{const R=a=>a[Math.random()*a.length|0],qa=s=>[...document.querySelectorAll(s)].filter(b=>!b.disabled),S=()=>__game.S;const ph0=S().phase,c0=S().clues.length;
   for(let i=0;i<400&&S().phase!=='end';i++){const s=S();
    if(s.phase==='node'){R(qa('[data-a=pick]')).click();continue}if(s.phase==='dusk'){qa('[data-a=dusk]')[0].click();continue}if(s.phase==='chat'){__chat(R(['mediate','fine','ignore','stir']));continue}if(s.phase==='sleep'){qa('[data-a=sleep]')[0].click();continue}
    if(s.phase==='accuse'||(s.day>=6&&Math.random()<.2)){__fill({doer:R(__opts('doer')),boss:R(__opts('boss'))});if(__submit())continue}
    if(qa('[data-a=ans]').length){R(qa('[data-a=ans]')).click();continue}
    document.querySelector('[data-tab=dorm]').click();const m=qa('[data-a=mg],[data-a=ins]');document.querySelector('[data-tab=people]').click();const t=qa('[data-a=talk]');const c=R([...m,...t]);
    if(c.dataset.a==='talk')c.click();else{document.querySelector('[data-tab=dorm]').click();qa(c.dataset.a==='ins'?`[data-a=ins][data-id=${c.dataset.id}]`:`[data-a=mg][data-k=${c.dataset.k}]`)[0].click()}}
   return {ph0,c0,end:S().end&&S().end.id,slots:document.querySelectorAll('.slots .sl').length,sub:!!S().sub}});
  if(!r.end)fail(id+' pre-form save ('+ph+') never ended');if(errs.length>before)fail(id+' pre-form save ('+ph+') errors '+errs.slice(before));
  if(r.end&&r.end!=='empty'&&!(r.sub&&r.slots===4)&&r.end!=='led')fail(id+' pre-form save ('+ph+') ended without slot marks '+JSON.stringify(r));
  console.log(`ok   ${id} เซฟก่อนแบบฟอร์ม (${ph}, หลักฐาน ${r.c0}) เล่นต่อจนจบ: ${r.end} ช่องสรุป ${r.slots}`);
 }
 // ---------- ดูดวง ----------
 await p.goto(URL);await p.evaluate(id=>{localStorage.clear();localStorage.setItem('dormcase_cur',id)},id);await p.reload();
 const res=await p.evaluate(async G=>{
  const R=a=>a[Math.random()*a.length|0],qa=s=>[...document.querySelectorAll(s)].filter(b=>!b.disabled);
  const K=CASE,H=K.hint,out={buys:0,followed:0,gained:0,blocked:0,poor:0,problems:[],kinds:{}};
  const S=()=>__game.S,go=t=>document.querySelector(`[data-tab=${t}]`).click();
  // ตรวจว่าเป้ายังให้หลักฐานใหม่ได้จริง
  const live=(s,id)=>{const pl=K.PLACES.find(x=>x.id===id);const has=c=>s.clues.includes(c),any=a=>!a||a.some(has);
    const inPl=()=>{const st=pl.steps[s.place[id]||0];if(!st||!any(pl.need))return false;const r=Array.isArray(st)?st:st.r;if(!Array.isArray(st)&&(!any(st.need)||(st.gone&&st.gone(s))))return false;return !has(r[0])};if(pl&&(inPl()||!K.P[id]))return inPl();
    const a=K.T[id];if(!a||(K.P[id].show&&!K.split&&!K.P[id].show(s)))return false;for(let i=s.talk[id]||0;i<a.length;i++){const st=a[i];
      const cs=[st.g&&st.g[2].clue,st.p&&st.p[2].clue].filter(Boolean);if(cs.some(c=>!has(c)))return true}return false};
  for(const id of Object.keys(K.P).filter(w=>w!==H.who).concat(K.PLACES.map(x=>x.id)))if(!H.cards[id])out.problems.push('no riddle for '+id);
  for(let n=0;n<G;n++){document.querySelector('[data-a=restart]')?.click();localStorage.removeItem(K.save);
   if(S().phase!=='intro'){S().phase='intro'}
   document.querySelector('[data-a=start]')?.click();
   for(let steps=0;steps<500&&S().phase!=='end';steps++){const s=S();
    if(s.phase==='node'){R(qa('[data-a=pick]')).click();continue}
    if(s.phase==='dusk'){qa('[data-a=dusk]')[0].click();continue}if(s.phase==='chat'){__chat(R(['mediate','fine','ignore','stir']));continue}
    if(s.phase==='sleep'){qa('[data-a=sleep]')[0].click();continue}
    if(s.phase==='accuse'){const f={};for(const k of ['doer','method','motive','boss'])f[k]=R(__opts(k));__fill(f);__submit();continue}
    if(qa('[data-a=ans]').length){R(qa('[data-a=ans]')).click();continue}
    go('people');const hb=document.querySelector('[data-a=hint]');
    if(hb&&!hb.disabled&&Math.random()<.7){
      const m0=s.money,sl=K.clock?s.hr:s.slot,d=s.day,cost=typeof H.cost==='function'?H.cost(s):H.cost;const L0=K.clock?Object.keys(H.cards).filter(k=>live(s,k)):[];hb.click();out.buys++;const t=S().flags.hintTo;
      out.kinds[t]=(out.kinds[t]||0)+1;
      if(S().money!==m0-cost)out.problems.push(`money ${m0}->${S().money} cost ${cost}`);
      // ตอนนาฬิกา (s14) การดูคำทำนายกินหน่วยเวลา ไม่ใช่ช่วง
      if(!(K.clock?S().hr>sl:S().slot===sl+1))out.problems.push('slot not spent');
      if(+S().flags.hintDay!==d)out.problems.push('hintDay not set');
      if(!live(S(),t)&&!L0.includes(t))out.problems.push('hint points at finished '+t+' day '+d);
      if(!S().last.text.includes(H.cards[t]))out.problems.push('reading text lacks riddle for '+t);
      if(S().phase==='play'){go('people');const hb2=document.querySelector('[data-a=hint]');
        if(hb2&&!hb2.disabled)out.problems.push('second reading allowed same day');else{out.blocked++;const m1=S().money;hb2&&hb2.click();if(S().money!==m1)out.problems.push('disabled hint charged')}
        // ทำตามคำทำนาย ถ้าทำได้ในช่วงนี้ ต้องได้หลักฐานใหม่
        const n0=S().clues.length,pl=document.querySelector(`[data-a=ins][data-id=${t}]`);go('dorm');const pb=document.querySelector(`[data-a=ins][data-id=${t}]`);
        if(pb&&!pb.disabled){out.followed++;pb.click();if(S().clues.length>n0)out.gained++;else out.problems.push('followed place gave nothing '+t)}
        else{go('people');const tb=document.querySelector(`[data-a=talk][data-w=${t}]`);
          if(tb&&!tb.disabled){const st=K.T[t][S().talk[t]];const g=st.g&&st.g[2].clue,pk=st.p&&st.p[2].clue;
            if(g||pk){out.followed++;tb.click();const ans=document.querySelector(`[data-a=ans][data-k=${g&&!(K.P[t].kind==='s'&&!K.P[t].outsider&&S().trust<45)?'g':pk?'p':'g'}]`);ans.click();if(S().clues.length>n0)out.gained++}}}}
      continue}
    if(hb&&hb.disabled&&s.money<(typeof H.cost==='function'?H.cost(s):H.cost)&&!/(เงิน|เงินทิป|เงินสด|งบหอ|เบี้ยเลี้ยง|เงินกองกลาง)ไม่พอ/.test(hb.closest('.person').textContent)&&+s.flags.hintDay!==s.day&&!(K.clock?s.hr>=K.clock.hours-(H.hr||1):s.day>=K.days&&s.slot>=(K.slotsToday?K.slotsToday(s):3)-1)&&(!K.P[H.who].avail||K.P[H.who].avail(s)))out.problems.push('poor but no reason shown '+JSON.stringify([s.day,s.hr,s.money,hb.closest('.person').textContent]));
    if(hb&&hb.disabled&&/(เงิน|เงินทิป|เงินสด|งบหอ|เบี้ยเลี้ยง|เงินกองกลาง)ไม่พอ/.test(hb.closest('.person').textContent))out.poor++;
    const pool=[...qa('[data-a=talk]'),...(go('dorm'),qa('[data-a=ins]')),...qa('[data-a=mg]')];let c=R(pool);
    if(CASE.id==='s29'&&(!c||Math.random()<.3)){const w=R(['a','b','c']);go('dorm');const b=qa(`[data-a=kx][data-k=sw][data-v=${w}]`)[0];if(b&&Math.random()<.8){b.click();continue}if(!c)c=qa('[data-a=act]')[0];if(c.dataset.a==='act'){c.click();continue}}
    if(c.dataset.a==='talk'){go('people');qa(`[data-a=talk][data-w=${c.dataset.w}]`)[0].click()}else{go('dorm');(c.dataset.a==='ins'?qa(`[data-a=ins][data-id=${c.dataset.id}]`):qa(`[data-a=mg][data-k=${c.dataset.k}]`))[0].click()}
   }}
  // เงินไม่พอ: ปุ่มต้องปิด
  document.querySelector('[data-a=restart]')?.click();document.querySelector('[data-a=start]')?.click();
  // ฉากเปิดบางตอนมีหลายฉากต่อกัน (ตอนที่ 6 มีสาม)
  for(let i=0;i<5&&S().phase==='node';i++)qa('[data-a=pick]')[0].click();
  S().slot=1;S().money=20;if(CASE.id==='s29')S().w3={w:'a',at:S().hr,u:{}};go('people');const hb=document.querySelector('[data-a=hint]');
  if(!hb||!hb.disabled||!/(เงิน|เงินติดตัว|เงินทิป|เงินสด|งบหอ|เบี้ยเลี้ยง|เงินกองกลาง)ไม่พอ/.test(hb.closest('.person').textContent))out.problems.push('hint not blocked when broke '+JSON.stringify([S().hr,S().phase,hb&&hb.closest('.person').textContent]));
  return out},G);
 res.problems=[...new Set(res.problems)];
 if(res.problems.length)fail(id+' hint: '+res.problems.slice(0,8).join(' | '));
 if(!res.buys||!res.blocked||!res.followed)fail(id+' hint never exercised');
 console.log(`${res.problems.length?'FAIL':'ok  '} ${id} ดูดวง ${res.buys} ครั้ง · ถูกกันซื้อซ้ำวันเดียวกัน ${res.blocked} · ทำตามคำทำนาย ${res.followed} ได้หลักฐานใหม่ ${res.gained} · เงินไม่พอ ${res.poor}`);
 console.log('      ชี้ไปที่',JSON.stringify(res.kinds));
}
console.log('errors',errs.slice(0,5),'fail',bad);await b.close();process.exit(bad||errs.length?1:0)})()
