// node tests/progress.js [โฟลเดอร์ภาพ]  ความคืบหน้าหลักฐานสองฝั่งระหว่างเล่น (game.js pgRows pgMini pgTick pgWarn nudge)
// (a) ตัวนับในแฟ้มและแถบเล็กใต้ค่าต่างๆ ตรงกับ CASE.cnt ตลอดการเล่นตามสคริปต์ ตอน 1 2 3 7 9 และบรรทัดผลบอกตัวนับเมื่อได้หลักฐานที่นับฝั่ง
// (b) ส่วนใหม่ไม่บอกชื่อตัวการ/คนลงมือ (ยกเว้นที่อยู่ในชื่อฝั่งของตอนเอง) และไม่บอกชื่อหลักฐานที่ยังไม่ได้
// (c) การ์ดป้าขึ้นครั้งเดียวเช้าวันกลางเรื่องเมื่อหลักฐานบาง ไม่ขึ้นเมื่อไม่บาง โหลดหน้าใหม่ไม่ขึ้นซ้ำ เซฟเก่าที่ไม่มี ngd โหลดได้
// (d) คำเตือนก่อนยื่นเมื่อฝั่งไหนยังไม่ครบ ปุ่มยังกดได้ (e) จอ 360px ไม่ล้น ปุ่มหลักเลื่อนลงไม่เกินหนึ่งบรรทัดเทียบกับ ?noprog=1
// BASE=http://127.0.0.1:8765/ ใช้เซิร์ฟเวอร์แทน file:// (ภาพตัวละครโหลดได้ ไว้ถ่ายภาพหน้าจอ)
const {INPAGE,TRUE,S2:S2L}=require('./lib');
const only=a=>process.env.EPS?a.filter(x=>process.env.EPS.split(',').includes(x)):a;// EPS=s17,s18 เลือกตอน แบ่งรันพร้อมกันได้
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:360,height:640},deviceScaleFactor:1});await p.addInitScript(INPAGE);
const errs=[];p.on('pageerror',e=>errs.push(e.message));let bad=0,good=0;const SP=process.argv[2];
const ok=(c,m)=>{if(c)good++;else{bad++;console.log('FAIL',m)}};
const URL=(process.env.BASE||'file://'+process.cwd()+'/')+'index.html';
const boot=async(id,q)=>{await p.goto(URL+'?norand=1&seed=1&nomg=1'+(q||''));await p.evaluate(id=>{localStorage.clear();localStorage.setItem('dormcase_cur',id)},id);await p.reload();
  await p.waitForFunction(id=>window.CASE&&CASE.id===id&&document.querySelector('[data-a=start]'),id);await p.click('[data-a=start]');await p.waitForTimeout(30);
  // ฉากเปิดเรื่องของบางตอน: เลือกข้อแรกจนเข้าช่วงเล่น
  for(let i=0;i<8&&await p.evaluate(()=>__game.S.phase==='node');i++){await p.evaluate(()=>[...document.querySelectorAll('[data-a=pick]')].find(b=>!b.disabled)?.click());await p.waitForTimeout(20)}};
const tab=t=>p.evaluate(t=>document.querySelector(`[data-tab=${t}]`)?.click(),t);
const shot=async n=>{if(SP){await p.waitForTimeout(300);await p.screenshot({path:`${SP}/${n}.png`,fullPage:true})}};
// ข้อความของส่วนใหม่ทั้งหมดที่อยู่บนจอตอนนี้
const newText=()=>p.evaluate(()=>[...document.querySelectorAll('.pgmini,.gapf.pg,.pgwarn,.card.nudge')].map(e=>e.textContent).join(' | '));
// ตรวจว่าตัวนับบนจอตรง CASE.cnt (แถบเล็กทุกแท็บ แถวในแฟ้มเมื่ออยู่แท็บแฟ้ม)
const check=async(id,where)=>{const r=await p.evaluate(()=>{const S=__game.S,o={};for(const k of ['hand','boss']){const n=CASE.cnt(S,k),need=__game.need(k),want=n+'/'+need;
    const mini=document.querySelector(`.pgmini [data-side=${k}]`),row=document.querySelector(`.pgr[data-side=${k}]`);
    o[k]={want,mini:mini?mini.textContent:null,row:row?row.querySelector('b').textContent:null,ok:row?row.classList.contains('ok')===(n>=need):null}}
    return {o,ph:S.phase,file:S.tab==='file',inGame:!['intro','end','chat'].includes(S.phase)}});
  for(const k of ['hand','boss']){const x=r.o[k];
    if(r.inGame)ok(x.mini&&x.mini.endsWith(' '+x.want),`${id} ${where} mini ${k} ${x.mini} want ${x.want}`);
    if(r.file&&['play','accuse'].includes(r.ph))ok(x.row===x.want&&x.ok,`${id} ${where} file row ${k} ${x.row} want ${x.want}`)}};
const leak=async(id,where)=>{const t=await newText();const r=await p.evaluate(t=>{const S=__game.S,tg=Object.values(CASE.tags).join(' '),nm=[CASE.truth.boss,CASE.truth.hand].map(w=>CASE.P[w].name).filter(n=>!tg.includes(n));
    return {names:nm.filter(n=>t.includes(n)),clues:Object.keys(CASE.C).filter(c=>!S.clues.includes(c)&&CASE.C[c].t.length>3&&t.includes(CASE.C[c].t)).map(c=>CASE.C[c].t)}},t);
  ok(!r.names.length&&!r.clues.length,`${id} ${where} new UI leaks ${JSON.stringify(r)} in ${t.slice(0,200)}`)};
// เล่นต่อหนึ่งก้าวแบบตายตัว: ฉากเลือกข้อแรกที่กดได้ ค่ำเปิดไลน์ ตอบไลน์ นอน กลางวันวนตรวจสถานที่และคุยกับคน
let rot=0;
const step=async()=>{const ph=await p.evaluate(()=>__game.S.phase);
  if(ph==='node'||ph==='dusk'||ph==='sleep'){const a=ph==='node'?'pick':ph;await p.evaluate(a=>{const l=[...document.querySelectorAll(`[data-a=${a}]`)].filter(b=>!b.disabled),b=l.find(b=>!/จบเกมทันที|จบคดีทันที/.test(b.textContent))||l[0];/* ไม่กดข้อที่ปุ่มบอกว่าจบทันที (เช่น s14 n4 เซ็น) */if(b)b.click()},a);return ph}
  if(ph==='chat'){await p.evaluate(()=>__chat('mediate'));return ph}
  if(ph==='mg'){await p.evaluate(()=>window.__mg&&__mg.solve&&__mg.solve());return ph}
  if(ph!=='play')return ph;
  if(await p.evaluate(()=>!!document.querySelector('[data-a=ans]'))){await p.evaluate(()=>{const b=[...document.querySelectorAll('[data-a=ans]')].filter(b=>!b.disabled);(b.find(x=>x.dataset.k==='g')||b[0]||document.querySelector('[data-a=back]')).click()});return 'talk'}
  rot++;
  if(rot%2){await tab('dorm');const did=await p.evaluate(r=>{const b=[...document.querySelectorAll('[data-a=ins]')].filter(b=>!b.disabled);if(!b.length)return false;b[r%b.length].click();return true},rot);if(did)return 'ins'}
  await tab('people');const did=await p.evaluate(r=>{const b=[...document.querySelectorAll('[data-a=talk]')].filter(b=>!b.disabled);if(!b.length)return false;b[r%b.length].click();return true},rot);
  if(did)return 'talk';
  await tab('dorm');await p.evaluate(()=>{const b=[...document.querySelectorAll('[data-a=mg]')].find(b=>!b.disabled);if(b)b.click()});return 'care'};

// ---------- (a)(b) ตัวนับตลอดการเล่น ----------
const RUN={};
for(const id of only(['s1','s2','s3','s7','s9','s10',...S2L])){await boot(id);rot=0;let ticks=0,gains=0,steps=0,last=-1;
  for(;steps<140;steps++){const before=await p.evaluate(()=>__game.S.clues.slice());const what=await step();await p.waitForTimeout(15);
    const st=await p.evaluate(()=>({ph:__game.S.phase,day:__game.S.day,n:__game.S.clues.length}));if(['end','accuse'].includes(st.ph))break;
    await check(id,'step'+steps+'/'+what);
    // บรรทัดผลของหลักฐานที่ได้ในก้าวนี้: หลักฐานที่นับฝั่งต้องตามด้วย ' · <ชื่อฝั่ง> n/เกณฑ์' ส่วนชิ้นอื่นต้องไม่มี
    const g=await p.evaluate(b=>{const S=__game.S,d=(S.last&&S.last.delta)||'';return S.clues.filter(c=>!b.includes(c)).map(c=>{const C=CASE.C[c],i=d.indexOf(': '+C.t);
      if(i<0)return {c,skip:1};const tail=d.slice(i+2+C.t.length),sides=['hand','boss'].filter(k=>C[k]);
      return {c,sides:sides.length,ok:sides.length?sides.every(k=>tail.includes(' · '+CASE.tags[k]+' '))&&new RegExp('^ · '+CASE.tags[sides[0]]+' \\d+/'+__game.need(sides[0])).test(tail):!Object.values(CASE.tags).some(t=>tail.startsWith(' · '+t+' ')),tail:tail.slice(0,60)}})},before);
    for(const x of g){gains++;if(x.skip)continue;if(x.sides)ticks++;ok(x.ok,`${id} gain line for ${x.c}: ${x.tail}`)}
    if(steps%20===0){await tab('file');await check(id,'file'+steps);await leak(id,'file'+steps);await tab('dorm')}
    last=st.n}
  await tab('file');await check(id,'final');await leak(id,'final');
  const fin=await p.evaluate(()=>({d:__game.S.day,n:__game.S.clues.length,h:CASE.cnt(__game.S,'hand'),b:CASE.cnt(__game.S,'boss')}));RUN[id]={...fin,steps,gains,ticks};
  ok(gains>0,id+' scripted run gained no clue');
  console.log(`ok   (a) ${id} ${steps} ก้าว ถึงวันที่ ${fin.d} หลักฐาน ${fin.n} (ฝั่งมือ ${fin.h} ฝั่งตัวการ ${fin.b}) ผลที่ได้หลักฐาน ${gains} ครั้ง มีตัวนับ ${ticks} ครั้ง`)}
// ---------- (c) การ์ดป้ากลางเรื่อง ----------
const toDay=async d=>{for(let i=0;i<60;i++){const s=await p.evaluate(()=>({d:__game.S.day,ph:__game.S.phase}));if(s.d>=d&&s.ph!=='chat'&&s.ph!=='dusk'&&s.ph!=='sleep')return;
  if(s.ph==='play'){await p.evaluate(()=>{const S=__game.S;S.slot=2;if(CASE.id==='s14'||/^s(1[7-9]|[2-4]\d)$/.test(CASE.id)){S.cond=70;S.heat=20;S.hr=Math.max(S.hr,S.day*6-1);}/* ไม่ให้จบก่อนด้วยอาการหรือความตื่นตระหนก */document.querySelector('[data-tab=dorm]').click()});const cl=await p.evaluate(()=>{const b=[...document.querySelectorAll('[data-a=mg]')].find(b=>!b.disabled);b&&b.click();return !!b});if(!cl)await step()}else await step();await p.waitForTimeout(15)}};
const NG={};
for(const id of only(['s1','s2','s3','s4','s5','s6','s7','s9','s10',...S2L])){const MID={s5:3}[id]||4;
  // บาง: ไม่มีหลักฐานเลย
  await boot(id);await p.evaluate(m=>{const S=__game.S;S.day=m-1;if(S.hr!=null&&CASE.clock)S.hr=(m-1)*(CASE.clock.block||12)-1;S.clues=[];S.trust=70;S.money=5000;if(CASE.id==='s15')S.flags.lamp=1/* คืนวันที่ 4 ข้อแรกจบคดีถ้าไม่มีไฟฉาย */},MID);await toDay(MID);
  let r=await p.evaluate(()=>({d:__game.S.day,ng:__game.S.ngd,card:!!document.querySelector('.card.nudge'),txt:document.querySelector('.card.nudge')?.textContent||'',last:!!(__game.S.last&&__game.S.last.ng)}));
  ok(r.d===MID&&r.ng===MID&&r.card,`${id} nudge missing on day ${MID} when thin ${JSON.stringify(r)}`);// ตอนที่ 10 ป้าอยู่ในทัณฑสถาน คนโทรคือคนใน K.nudgeBy (ทนายนพ)
  const by=await p.evaluate(()=>CASE.nudgeBy?CASE.nudgeBy[0].split(' ')[0]:'ป้า');ok(r.txt.includes(by)&&/\d+ จาก \d+ ชิ้น/.test(r.txt),id+' nudge text '+r.txt);
  await leak(id,'nudge');if(id==='s1')await shot('nudge_s1');NG[id]=r.txt;
  // โหลดหน้าใหม่: ไม่ตัดสินซ้ำ วันถัดไปไม่ขึ้น
  await p.reload();await p.waitForFunction(()=>window.__game&&__game.S);r=await p.evaluate(()=>__game.S.ngd);ok(r===MID,id+' ngd lost on reload');
  await toDay(MID+1);r=await p.evaluate(()=>({d:__game.S.day,card:!!document.querySelector('.card.nudge'),ng:!!(__game.S.last&&__game.S.last.ng)}));ok(r.d===MID+1&&!r.card&&!r.ng,`${id} nudge repeated on day 5 ${JSON.stringify(r)}`);
  // ไม่บาง: ทุกฝั่งมีถึงครึ่ง
  await boot(id);await p.evaluate(m=>{const S=__game.S,C=CASE.C,ks=Object.keys(C);S.day=m-1;if(S.hr!=null&&CASE.clock)S.hr=(m-1)*(CASE.clock.block||12)-1;S.trust=70;S.money=5000;
    S.clues=[...ks.filter(k=>C[k].hand).slice(0,Math.ceil(__game.need('hand')/2)),...ks.filter(k=>C[k].boss).slice(0,Math.ceil(__game.need('boss')/2))]},MID);await toDay(MID);
  r=await p.evaluate(()=>({d:__game.S.day,ng:__game.S.ngd,card:!!document.querySelector('.card.nudge')}));ok(r.d===MID&&r.ng===MID&&!r.card,`${id} nudge shown when not thin ${JSON.stringify(r)}`);
  console.log(`ok   (c) ${id} การ์ดป้า: ${NG[id].slice(0,120)}`)}
// เซฟเก่าที่ไม่มี ngd: โหลดได้ วันกลางเรื่องยังขึ้นการ์ด เซฟที่เลยวันกลางเรื่องแล้วไม่ขึ้น
for(const [day,want] of [[3,true],[5,false]]){await boot('s1');
  const sv=await p.evaluate(d=>{const s=JSON.parse(JSON.stringify(__game.S));delete s.ngd;s.day=d;s.slot=0;s.clues=[];return s},day);
  await p.evaluate(s=>localStorage.setItem(CASE.save,JSON.stringify(s)),sv);await p.reload();await p.waitForFunction(()=>window.__game&&__game.S);
  ok(await p.evaluate(()=>__game.S.day)===day,'old save day '+day+' did not load');await toDay(day+1);
  const r=await p.evaluate(()=>!!document.querySelector('.card.nudge'));ok(r===want,`old save day ${day}: nudge ${r} want ${want}`)}
console.log('ok   (c) เซฟเก่าไม่มี ngd โหลดได้ (วันที่ 3 ขึ้นการ์ดวันที่ 4, วันที่ 5 ไม่ขึ้น)');

// ---------- (d) คำเตือนก่อนยื่น ----------
for(const id of only(['s1','s2','s3','s7','s9','s10',...S2L])){await boot(id);
  const AD={s7:6,s9:6,s10:6,s11:5,s12:5,s13:5,s15:5,s16:6,s17:5,s18:5,s19:5,s20:5,s21:5,s22:5,s23:5,s24:5,s25:5,s26:5,s27:5,s28:5,s29:5,s30:5,s31:5,s32:5,s33:5,s34:5,s35:5,s36:5,s37:5,s38:5,s39:5,s40:5,s41:5,s42:5}[id]||4;await p.evaluate(d=>{const S=__game.S;S.day=d;if(CASE.veil)S.flags.fell=1;if(CASE.clock)S.hr=(d-1)*(CASE.clock.block||12);S.clues=({s19:['shoeKham'],s20:['sixTimes'],s22:[]})[CASE.id]||[];/* ตอนที่ชื่อยังไม่ขึ้นจนกว่าจะรู้จัก */document.querySelector('[data-tab=file]').click()},AD);
  await p.evaluate(t=>__fill(t),TRUE[id]);await tab('file');
  let r=await p.evaluate(()=>({w:document.querySelector('.pgwarn')?.textContent||'',dis:document.querySelector('[data-a=submit]')?.disabled}));
  ok(/มี 0 จาก \d+ ชิ้น ยื่นตอนนี้จะจบแบบเอื้อมไม่ถึง/.test(r.w)&&r.dis===false,`${id} warn missing or blocks ${JSON.stringify(r)}`);await leak(id,'warn');
  if(id==='s1'){await p.evaluate(()=>document.querySelector('.pgwarn').scrollIntoView({block:'center'}));if(SP){await p.waitForTimeout(250);await p.screenshot({path:SP+'/warn_s1.png'})}}
  // ก่อนวันที่ยื่นได้ ไม่เตือน (ยังยื่นไม่ได้อยู่แล้ว)
  await p.evaluate(()=>{__game.S.day=2;if(CASE.clock)__game.S.hr=CASE.clock.block||12;document.querySelector('[data-tab=file]').click()});ok(!(await p.evaluate(()=>!!document.querySelector('.pgwarn'))),id+' warn before accuse day');
  await p.evaluate(d=>{const S=__game.S,C=CASE.C;S.day=d;if(CASE.clock)S.hr=(d-1)*(CASE.clock.block||12);S.clues=Object.keys(C).filter(k=>C[k].hand||C[k].boss);document.querySelector('[data-tab=file]').click()},AD);
  r=await p.evaluate(()=>({w:!!document.querySelector('.pgwarn'),ok:document.querySelectorAll('.pgr.ok').length}));ok(!r.w&&r.ok===2,`${id} full evidence still warns ${JSON.stringify(r)}`);
  console.log(`ok   (d) ${id} เตือนก่อนยื่นเมื่อขาด ไม่บล็อก ไม่เตือนเมื่อครบ`)}

// ---------- (e) 360px ----------
const lay=async(id,q)=>{await boot(id,q);await p.evaluate(()=>{const S=__game.S,C=CASE.C;S.clues=Object.keys(C).filter(k=>C[k].hand).slice(0,1);S.last=null;
    // ตอนที่ผู้เล่นถูกคุมตัวช่วงแรก (ตอนที่ 10 K.away) ไม่มีปุ่มสถานที่ เลื่อนไปวันแรกที่อยู่หอ
    while(CASE.away&&CASE.away(S)&&S.day<CASE.days)S.day++;__game.render();document.querySelector('[data-tab=dorm]').click()});
  return p.evaluate(()=>{const b=[...document.querySelectorAll('#main [data-a=ins]')][0],m=document.querySelector('.pgmini');
    return {y:b?b.getBoundingClientRect().top+scrollY:null,sw:document.documentElement.scrollWidth,mh:m?m.getBoundingClientRect().height:0,mo:m?m.scrollWidth>m.clientWidth+1:false}})};
for(const id of only(['s1','s2','s3','s4','s5','s6','s7','s9','s10',...S2L])){const off=await lay(id,'&noprog=1'),on=await lay(id,'');
  ok(on.sw<=360&&!on.mo,`${id} overflow at 360 ${JSON.stringify(on)}`);ok(on.y!=null&&on.y-off.y<=24&&on.y>=off.y,`${id} first place button moved ${on.y-off.y}px`);
  if(id==='s1')await shot('main_s1');
  await tab('file');const f=await p.evaluate(()=>({sw:document.documentElement.scrollWidth,rows:[...document.querySelectorAll('.pgr')].map(r=>r.scrollWidth<=r.clientWidth+1)}));
  ok(f.sw<=360&&f.rows.length===2&&f.rows.every(Boolean),`${id} file rows overflow ${JSON.stringify(f)}`);
  if(id==='s1'){await p.evaluate(()=>scrollTo(0,document.querySelector('.tagrow').getBoundingClientRect().top+scrollY-200));if(SP){await p.waitForTimeout(250);await p.screenshot({path:SP+'/file_s1.png'})}}
  if(id==='s7'&&SP){await p.evaluate(()=>scrollTo(0,document.querySelector('.tagrow').getBoundingClientRect().top+scrollY-200));await p.waitForTimeout(250);await p.screenshot({path:SP+'/file_s7.png'})}
  console.log(`ok   (e) ${id} 360px ไม่ล้น แถบเล็กสูง ${Math.round(on.mh)}px ปุ่มแรกเลื่อน ${Math.round(on.y-off.y)}px`)}
// ปิดด้วย ?noprog=1: ไม่มีส่วนใหม่
await boot('s1','&noprog=1');await tab('file');ok(!(await p.evaluate(()=>!!document.querySelector('.pgmini,.pgr,.pgwarn'))),'noprog still shows progress');

ok(!errs.length,'page errors '+errs.join(' | '));
console.log(bad?`FAIL ${bad} จาก ${good+bad}`:`ผ่านทั้งหมด ${good} ข้อ`);await b.close();process.exit(bad?1:0)})();
