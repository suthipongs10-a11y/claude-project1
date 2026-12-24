// node tests/s4.js  ตรวจกลไกนาฬิกาชั่วโมงของตอนที่ 4: เวลาบนนาฬิกา ราคาชั่วโมงของทุกปุ่มตรงป้าย สายเข้าตรงเวลาและสายที่พลาด
// การนอนและความล้า หมดเวลากลางฉากไม่ค้าง เซฟกลางสาย ป้ายทุกปุ่ม ป้ายไม่บอกชื่อหลักฐาน ที่ซ่อนไขได้จากสายอย่างเดียว ชื่อ "ตอน" และเซฟเก่า
const {INPAGE}=require('./lib');
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:360,height:740}});await p.addInitScript(INPAGE);
const errs=[];p.on('pageerror',e=>errs.push(e.message));let bad=0;const ok=(c,m)=>{if(!c){bad++;console.log('FAIL',m)}else console.log('ok  ',m)};
const URL='file://'+process.cwd()+'/index.html?norand=1&seed=1';
const boot=async(set,clues)=>{await p.goto(URL);await p.evaluate(()=>{localStorage.clear();localStorage.setItem('dormcase_cur','s4')});await p.reload();
  await p.click('[data-a=start]');
  await p.evaluate(([s,c])=>{const S=__game.S;const C=CASE.C;Object.assign(S,{phase:'play',node:null,tab:'dorm'},s);S.flags={...(s.flags||{})};S.calls={...(s.calls||{})};
    S.clues=Array.isArray(c)?c:c==='all'?Object.keys(C).filter(k=>!['folder'].includes(k)):[];localStorage.setItem(CASE.save,JSON.stringify(S))},[set||{},clues||[]]);await p.reload()};
const S=()=>p.evaluate(()=>{const s=__game.S;return {hr:s.hr,aw:s.awake,ph:s.phase,nd:s.node,day:s.day,calls:s.calls,slot:s.slot,hmax:s.hmax}});
const hrs=t=>{const m=/ใช้ (\d+) ชม\./.exec(t||'');return m?+m[1]:null};
const tab=t=>p.locator(`[data-tab=${t}]`).click({timeout:1500}).catch(()=>{});
const mg=async()=>{const o=await p.evaluate(()=>window.__mg&&__mg.open());if(o){await p.evaluate(()=>__mg.solve());await p.waitForTimeout(20)}};
// 1 นาฬิกา
for(const [h,t] of [[0,'ศ. 20:00'],[6,'ส. 02:00'],[24,'ส. 20:00'],[42,'อา. 14:00'],[60,'จ. 08:00'],[71,'จ. 19:00']]){await boot({hr:h,awake:0,day:Math.floor(h/12)+1,calls:{c1:{t:6},c2:{t:24},c3:{t:42},drop:{t:46},c4:{t:60}}});ok((await p.textContent('#chip')).trim()===t,`นาฬิกา ชม.${h} = ${t} (ได้ ${(await p.textContent('#chip')).trim()})`)}
// 2 ราคาชั่วโมงของทุกปุ่มในแท็บหอพักและแท็บผู้คน ตรงกับป้าย (ทั้งตอนสดชื่นและตอนอ่อนล้า)
const DONE={c1:{t:6},c2:{t:24},c3:{t:42},drop:{t:46}};
for(const aw of [0,20,31]){
  await boot({hr:13,awake:aw,day:2,calls:DONE,flags:{searched:1}},'all');
  const btns=await p.evaluate(()=>[...document.querySelectorAll('#main button[data-a]:not([disabled])')].filter(b=>['ins','act','mg','rest'].includes(b.dataset.a)).map(b=>({a:b.dataset.a,id:b.dataset.id||b.dataset.k,t:b.innerText})));
  let n=0,wrong=[];for(const x of btns){await boot({hr:13,awake:aw,day:2,calls:DONE,flags:{searched:1}},'all');const h0=(await S()).hr;
    await p.locator(`#main button[data-a=${x.a}][data-${x.a==='ins'||x.a==='act'?'id':'k'}="${x.id}"]`).first().click();await mg();
    if(await p.locator('[data-a=pick]').count()&&(await S()).ph==='node'&&(await S()).hr===h0)await p.locator('[data-a=pick]:not([disabled])').first().click();
    const d=(await S()).hr-h0,want=hrs(x.t);n++;if(d!==want)wrong.push(x.a+':'+x.id+' ป้าย '+want+' จริง '+d)}
  ok(!wrong.length&&n>=8,`ตื่น ${aw} ชม.: ${n} ปุ่มในแท็บหอพักใช้ชั่วโมงตรงป้าย ${wrong.join(' ')}`);
  // คุย: ป้ายบนหัวกล่องคำถาม
  await boot({hr:13,awake:aw,day:2,calls:DONE},'all');await tab('people');
  const ws=await p.evaluate(()=>[...document.querySelectorAll('[data-a=talk]:not([disabled])')].map(b=>b.dataset.w));wrong=[];
  for(const w of ws){await boot({hr:13,awake:aw,day:2,calls:DONE},'all');await tab('people');await p.locator(`[data-a=talk][data-w=${w}]`).click();
    const lbl=await p.locator('#main h3',{hasText:'คุณจะพูดอย่างไร'}).first().textContent().catch(()=>'');const b0=p.locator('[data-a=ans]:not([disabled])').first();if(!await b0.count())continue;
    await b0.click();await mg();const d=(await S()).hr-13;if(d!==hrs(lbl))wrong.push(w+' ป้าย '+hrs(lbl)+' จริง '+d)}
  ok(!wrong.length&&ws.length>=6,`ตื่น ${aw} ชม.: คุยกับ ${ws.length} คน ใช้ชั่วโมงตรงป้าย ${wrong.join(' ')}`);}
// ป้ายบอกความล้า
await boot({hr:13,awake:20,day:2,calls:DONE},'all');ok((await p.locator('[data-a=ins] small').first().textContent()).includes('อ่อนล้า +1'),'ตื่น 20 ชม. ป้ายบอก อ่อนล้า +1');
await boot({hr:13,awake:31,day:2,calls:DONE},'all');ok((await p.locator('[data-a=ins] small').first().textContent()).includes('อ่อนล้า +2'),'ตื่น 31 ชม. ป้ายบอก อ่อนล้า +2');
// 3 นอน: เต็มอิ่มหายล้า สายปลุก
await boot({hr:13,awake:25,day:2,calls:DONE});await p.click('[data-a=rest][data-k=full]');let s=await S();ok(s.hr===19&&s.aw===0,`นอนเต็มอิ่ม 6 ชม. หายล้า (ชม.${s.hr} ตื่น ${s.aw})`);
await boot({hr:21,awake:25,day:2,calls:{c1:{t:6}}});const rl=await p.locator('[data-a=rest][data-k=full] small').textContent();await p.click('[data-a=rest][data-k=full]');s=await S();
ok(rl.includes('ใช้ 3 ชม.')&&rl.includes('จะปลุกคุณ')&&s.hr===24&&s.nd==='c2',`สายชั่วโมงที่ 24 ปลุกคุณกลางการนอน (${rl} → ชม.${s.hr} ${s.nd})`);
// 4 สายเข้าตรงเวลา และสายที่พลาดเพราะไม่มีสัญญาณ
await boot({hr:5,awake:0,day:1});await p.click('[data-a=ins]');s=await S();ok(s.hr===6&&s.nd==='c1'&&s.ph==='node',`การกระทำที่ข้ามชั่วโมงที่ 6 เปิดสายตีสอง (${s.nd})`);
ok(await p.locator('.chat.call').count()===1,'สายแสดงเป็นหน้าจอสายเรียกเข้า');
await boot({hr:4,awake:0,day:1},['planNote']);const ul=await p.locator('[data-a=ins]',{hasText:'ใต้สะพานลอย'}).locator('small').textContent();
ok(ul.includes('ไม่มีสัญญาณ จะพลาดสายชั่วโมงที่ 6'),'ป้ายบอกก่อนว่าจะพลาดสาย: '+ul);
await p.locator('[data-a=ins]',{hasText:'ใต้สะพานลอย'}).click();s=await S();ok(s.nd==='v1'&&s.calls.c1&&s.calls.c1.miss,'ไปที่ไม่มีสัญญาณตอนสายเข้า เปิดข้อความเสียงที่พลาด (v1)');
const tr0=await p.evaluate(()=>__game.S.trust);await p.locator('[data-a=pick]').first().click();s=await S();
ok((await p.evaluate(()=>__game.S.clues.includes('callRumble')))&&(await p.evaluate(()=>__game.S.trust))<tr0&&await p.evaluate(()=>__game.S.flags.kimPanic==='1'),'สายที่พลาด: ยังได้เสียงพื้นหลัง แต่เสียความไว้ใจและเสี่ยกิมตื่นตระหนก');
// พลาดสองสาย: สายวันจันทร์ถ่วงเวลาไม่ได้
await boot({hr:60,day:6,phase:'node',node:'c4',after:'flow',flags:{kimPanic:'2'}});ok(await p.locator('[data-a=pick][disabled]',{hasText:'ถ่วงเวลา'}).count()===1,'พลาดสายสองครั้ง: ปุ่มถ่วงเวลาในสายวันจันทร์ปิด พร้อมบอกเหตุผล');
// ถ่วงเวลาได้เมื่อพูดดีมาตลอด: เส้นตาย +3
await boot({hr:60,day:6,phase:'node',node:'c4',after:'flow',flags:{calm:'2'}});await p.locator('[data-a=pick]',{hasText:'ถ่วงเวลา'}).click();ok((await S()).hmax===75,'พูดดีสองสายไม่เคยยั่ว ถ่วงเวลาได้ เส้นตาย 75');
// ยั่วสองครั้ง: เส้นตาย −3
await boot({hr:42,day:4,phase:'node',node:'c3',after:'flow',flags:{angry:'1'}});const al=await p.locator('[data-a=pick]',{hasText:'ตะคอก'}).locator('small').textContent();await p.locator('[data-a=pick]',{hasText:'ตะคอก'}).click();
ok((await S()).hmax===69&&al.includes('ยั่ว'),'ยั่วคนร้ายครั้งที่สอง เส้นตายหด 3 ชั่วโมง (ป้าย: '+al+')');
// นัดวางของ: ป้ายเรียกว่า นัดวางของ
await boot({hr:44,day:4,calls:{c1:{t:6},c2:{t:24},c3:{t:42}}});ok((await p.locator('.hud').textContent()).includes('นัดวางของถัดไป ชม.ที่ 46'),'แถบเวลาเรียกนัดวางถุงว่า นัดวางของ');
// 5 หมดเวลากลางฉาก ไม่ค้าง
await boot({hr:71,awake:0,day:6,calls:{c1:{t:6},c2:{t:24},c3:{t:42},drop:{t:46},c4:{t:60},c5:{t:69}},flags:{rescued:'mod'}},'all');await tab('people');await p.locator('[data-a=talk][data-w=sri]').click();await p.locator('[data-a=ans]').first().click();await mg();s=await S();
ok(s.hr===72&&s.ph==='accuse','คุยจนถึงเส้นตายหลังพาเธอกลับ: เข้าสู่การยื่นสรุปคดี ไม่ค้าง');
await boot({hr:71,awake:0,day:6,calls:{c1:{t:6},c2:{t:24},c3:{t:42},drop:{t:46},c4:{t:60},c5:{t:69}}},['callFolder']);await p.locator('[data-a=ins]').first().click();await mg();
ok(await p.locator('.endtitle').count()===1,'หมดเวลาตอนยังไม่เจอเธอระหว่างตรวจสถานที่: จบตอนทันที ('+(await p.locator('.endtitle').textContent().catch(()=>''))+')');
await boot({hr:70,awake:0,day:6,calls:{c1:{t:6},c2:{t:24},c3:{t:42},drop:{t:46},c4:{t:60},c5:{t:69}}},['callRumble','photoTank','tollSlip']);await p.click('[data-a=map]');await p.locator('[data-a=mapgo][data-id=rail]').click();
ok(await p.locator('.endtitle').count()===1,'ไปที่ซ่อนผิดตอนเหลือสองชั่วโมง: จบตอนเวลาหมด ไม่ค้าง');
// 6 เซฟและโหลดกลางสาย
await boot({hr:24,day:3,phase:'node',node:'c2',after:'flow',calls:{c1:{t:6},c2:{t:24}}});await p.reload();s=await S();ok(s.ph==='node'&&s.nd==='c2'&&await p.locator('.chat.call').count()===1,'โหลดหน้าใหม่กลางสาย: สายยังค้างอยู่');
await p.locator('[data-a=pick]').nth(1).click();await p.waitForTimeout(30);s=await S();ok(s.ph!=='node'||s.nd!=='c2','ตอบสายหลังโหลดใหม่ได้');
// 7 ทุกปุ่มมีป้าย และป้ายไม่บอกชื่อหลักฐาน
const titles=await p.evaluate(()=>Object.values(CASES.s4.C).map(c=>c.t));const unl=[],leak=[];
const scan=async nm=>{const r=await p.evaluate(T=>{const u=[],l=[];document.querySelectorAll('#main button[data-a]:not([data-a=tab]):not([data-a=close])').forEach(b=>{if(['tab','x','close','opt','slot','lieopt','bopt','mapx','sfx','book','menu','port','talk','hint','arc','delq'].includes(b.dataset.a))return;const s=b.querySelector('small');if(!s||!s.textContent.trim())u.push(b.dataset.a+':'+b.textContent.trim().slice(0,20));else T.forEach(t=>{if(s.textContent.includes(t))l.push(b.textContent.trim().slice(0,30)+' → '+t)})});return {u,l}},titles);unl.push(...r.u.map(x=>nm+' '+x));leak.push(...r.l.map(x=>nm+' '+x))};
for(const [nd,h] of [['c0',0],['x_kim',0],['c1',6],['c2',24],['c3',42],['x_drop',46],['c4',60],['c5',69],['v1',6],['v_drop',46],['m2',12],['n2',24],['m4',36],['n4',48],['m5',48],['m6',60],['x_hide',58],['f_wira',72],['f_jo',72]]){
  await boot({hr:h,day:Math.min(6,Math.floor(h/12)+1),phase:'node',node:nd,after:'flow',flags:{mod:1,folder:'you',rescued:nd.startsWith('f_')?'mod':''}},'all');await scan(nd)}
for(const t of ['dorm','people','file']){await boot({hr:30,day:3,calls:DONE},'all');await tab(t);await scan('แท็บ '+t)}
ok(!unl.length,'ทุกปุ่มบอกผลก่อนกด '+unl.slice(0,8).join(' | '));ok(!leak.length,'ไม่มีป้ายปุ่มไหนบอกชื่อหลักฐาน '+leak.slice(0,8).join(' | '));
// 8 ที่ซ่อนไขได้จากสายของคนร้ายอย่างเดียว (ไม่ต้องจับโกหก ไม่ใช้อำนาจเจ้าของหอ ไม่พึ่งเหตุสุ่ม)
const fair=await p.evaluate(()=>{const K=CASES.s4,M=K.map,out=[];
  // ทุกทางเลือกของสายและข้อความเสียงให้เสียงพื้นหลังเสมอ
  const need={c1:'callRumble',v1:'callRumble',c3:'pumpClick',v3:'pumpClick',c4:'tollVoice',v4:'tollVoice'};
  for(const [id,c] of Object.entries(need)){const n=K.N[id]({flags:{},clues:[],calls:{}});n.choices.forEach((ch,i)=>{if(ch.l.includes('ส่งเรื่องให้ทนาย'))return;const r=typeof ch.r==='function'?ch.r({flags:{},clues:[]}):ch.r;if(![].concat((r[1]||{}).clue||[]).includes(c))out.push(id+'#'+i+' ไม่ให้ '+c)})}
  const F=new Set(['callRumble','pumpClick','tollVoice'].map(c=>M.facts[c]));const fit=M.cand.filter(c=>[...F].every(f=>c.feat.includes(f))).map(c=>c.id);
  return {out,fit}});
ok(!fair.out.length,'ทุกคำตอบในสายตีสอง สายบ่ายวันอาทิตย์ และสายเช้าวันจันทร์ ให้เสียงพื้นหลังเสมอ '+fair.out.join(' '));
ok(fair.fit.length===1&&fair.fit[0]==='srinakhra','เสียงพื้นหลังสามสายเหลือที่ซ่อนที่เข้าได้ที่เดียว: '+fair.fit.join(','));
// 8b จับโกหกทุกจุด: ยื่นของถูกได้หลักฐานใหม่และใช้ชั่วโมงตามป้าย ยื่นของผิดได้ผลตามป้าย
const lies=await p.evaluate(()=>__game.lies().map(l=>({w:l.w,i:l.i,id:l.id,clue:[].concat(l.L.clue),got:[].concat(l.L.ok[1].clue||[])})));
ok(lies.length>=6,'จุดจับโกหก '+lies.length+' จุด: '+lies.map(l=>l.id).join(' '));
for(const L of lies){for(const right of [true,false]){
  await boot({hr:30,awake:0,day:3,calls:DONE,trust:60,talk:{[L.w]:L.i},flags:{searched:1,mod:1}},'all');
  await p.evaluate(L=>{const S=__game.S;S.clues=Object.keys(CASE.C).filter(c=>!L.got.includes(c));if(CASE.P[L.w].avail&&!CASE.P[L.w].avail(S)){S.hr=36;S.slot=0}localStorage.setItem(CASE.save,JSON.stringify(S))},L);await p.reload();
  await tab('people');await p.locator(`[data-a=talk][data-w=${L.w}]`).click();const lb=p.locator('[data-a=lie]');if(!await lb.count()){ok(false,'ไม่มีปุ่มจับโกหก '+L.id);continue}
  const lbl=await lb.locator('small').textContent(),h0=(await S()).hr;await lb.click();
  const c=right?L.clue[0]:await p.evaluate(L=>__game.S.clues.find(c=>!L.clue.includes(c)),L);await p.locator(`[data-a=lieopt][data-c=${c}]`).click();
  const r=await p.evaluate(L=>({got:L.got.every(c=>__game.S.clues.includes(c)),broke:__game.S.broke.includes(L.id),hr:__game.S.hr}),L);
  ok(right?(r.got&&r.broke&&r.hr-h0===hrs(lbl)):(!r.broke&&r.hr-h0===hrs(lbl)),`${L.id} ${right?'ยื่นถูก':'ยื่นผิด'} ใช้ ${r.hr-h0} ชม. (ป้าย ${lbl})`)}}
// 8c ทบทวนกับป้าได้ตั้งแต่ชั่วโมงที่ 36 ครึ่งวันละครั้ง ดูดวงครึ่งวันละครั้ง
await boot({hr:30,day:3,calls:DONE},'all');await tab('file');ok(await p.locator('[data-a=review][disabled]').count()===1,'ทบทวนกับป้ายังไม่ได้ก่อนชั่วโมงที่ 36');
await boot({hr:37,day:4,calls:{...DONE}},'all');await tab('file');await p.click('[data-a=review]');s=await S();ok(s.hr===38,'ทบทวนกับป้าใช้ 1 ชม.');
await tab('file');ok(await p.locator('[data-a=review][disabled]').count()===1,'ทบทวนได้ครึ่งวันละครั้ง');
await boot({hr:37,day:4,calls:{...DONE},money:3000},'all');await tab('people');const hb=p.locator('[data-a=hint]');
if(await hb.count()){const m0=await p.evaluate(()=>__game.S.money);await hb.click();s=await S();const m1=await p.evaluate(()=>__game.S.money);ok(s.hr===38&&m0-m1===300,'เปิดไพ่ 300 บาท 1 ชม.');await tab('people');ok(await p.locator('[data-a=hint][disabled]').count()===1,'เปิดไพ่ครึ่งวันละครั้ง')}else ok(false,'ไม่มีปุ่มเปิดไพ่');
// 9 ชื่อ "ตอน" เซฟคีย์ และเซฟเก่าของตอนก่อนยังโหลดได้
await p.goto(URL);await p.evaluate(()=>localStorage.clear());await p.reload();await p.evaluate(()=>document.querySelector('[data-a=menu],[data-a=pick-season],[data-a=cases]')?.click());
const txt=await p.evaluate(()=>CASES.s4.season+' · '+CASES.s4.title+' | '+CASES.s4.save);ok(txt==='ตอนที่ 4 · 72 ชั่วโมง | dormcase_s4','ชื่อและคีย์เซฟ: '+txt);
await boot({hr:30,day:3,calls:DONE},'all');const body=await p.evaluate(()=>document.querySelector('#main').innerText);ok(!/ซีซั่น|ซีซัน/.test(body),'เนื้อหาตอนที่ 4 ไม่มีคำว่าซีซั่น (มีได้เฉพาะบนแถบหัว)');
await p.goto(URL);await p.evaluate(()=>{localStorage.clear();localStorage.setItem('dormcase_cur','s3')});await p.reload();await p.click('[data-a=start]');await p.locator('[data-a=ins]').first().click();await mg();
await p.evaluate(()=>{const o=JSON.parse(localStorage.getItem('dormcase_s3'));['hr','awake','calls','hmax','mapX','mapTry','rested'].forEach(k=>delete o[k]);localStorage.setItem('dormcase_s3',JSON.stringify(o))});await p.reload();
s=await p.evaluate(()=>({id:CASE.id,day:__game.S.day,ph:__game.S.phase,slot:__game.S.slot,chip:document.querySelector('#chip').textContent}));ok(s.id==='s3'&&s.day===1&&s.slot===1&&s.chip.includes('วันที่ 1'),'เซฟเก่าของตอนที่ 3 (ไม่มีช่องนาฬิกา) โหลดได้ตามเดิม: '+s.chip);
console.log('errors',errs,'fail',bad);await b.close();process.exit(bad||errs.length?1:0)})();
