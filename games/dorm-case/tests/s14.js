// node tests/s14.js [โฟลเดอร์ภาพ]  กลไกของตอนที่ 14: แผ่นสองนาฬิกา (จับคู่ วางเจ็ดคน พลาด ล็อก จบ เซฟ ป้ายเวลา) กฎสัญญาณกับอาการพี่ลินตอนครบชั่วโมง
// นัดตามเวลา คนนอกม่าน เวลายื่น ฉากกลางคืนและต้นชั่วโมง ห้องหนังสือหายาก เปิดม่าน ผลน้ำใจ และไม่ล้นจอ 320 360 420
const H=require('./h11'),{TRUE}=require('./lib'),SH=process.argv[2]||'';
(async()=>{const {b,p,boot,S,click,adv,errs}=await H('?nostat=1&norand=1&nomg=1',360,'s14');
let bad=0,n=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FAIL',m)}else console.log('ok  ',m)};
const P0={m1:1,m1b:2,m1c:1};
const BASE={m1:0};
// ตั้งสถานะหลังผ่านฉากเปิด: set ทับค่าของ S, clues รายการหลักฐาน
const DONECALLS={c_tham:{t:4},c_dark:{t:10},c_shred:{t:15},c_wake:{t:26}};
const state=async(set={},clues=[])=>{await boot();await adv(P0);await p.evaluate(([s,c,calls])=>{const S=__game.S;Object.assign(S,{phase:'play',node:null,tab:'dorm',calls:JSON.parse(JSON.stringify(calls))},s);S.day=Math.min(6,Math.floor(S.hr/6)+1);S.flags={...(s.flags||{})};S.clues=c==='all'?Object.keys(CASE.C):c.slice();
  if(!('cc' in s))delete S.cc;localStorage.setItem(CASE.save,JSON.stringify(S))},[set,clues,set.calls||DONECALLS]);await p.reload();await p.evaluate(()=>{window.__noTut=1})};
const txt=sel=>p.evaluate(sel=>(document.querySelector(sel)?.innerText||'').replace(/\s+/g,' '),sel);
const cnt=sel=>p.locator(sel).count();
const openSheet=async()=>{await click('[data-tab=dorm]');await click('[data-a=sheet][data-s=clocks]')};
const closeSheet=()=>p.evaluate(()=>document.querySelector('#sheet [data-a=close]')?.click());
const kx=async(k,v)=>click(`#sheet [data-a=kx][data-k=${k}]`+(v?`[data-v="${v}"]`:''));
const disabled=(k,v)=>p.evaluate(([k,v])=>{const e=document.querySelector(`#sheet [data-a=kx][data-k=${k}]`+(v?`[data-v="${v}"]`:''));return e?e.disabled:null},[k,v]);
const TIME=['slip32','annClip','shutLog','liveTin','fangMsg','chatFang','vendMok','gateMok','camWee','seatBua','callChet','liftLog'];
// ---------- 1 แผ่นเปิดเมื่อมีบันทึกเวลาอย่างน้อยสองชิ้น ----------
await state({hr:6},['fangMsg']);ok(!await cnt('[data-a=sheet][data-s=clocks]'),'บันทึกชิ้นเดียว ยังไม่มีปุ่มแผ่นสองนาฬิกา');
await state({hr:6},['fangMsg','slip32']);ok(await cnt('[data-a=sheet][data-s=clocks]')===1,'บันทึกสองชิ้น มีปุ่มแผ่น');await openSheet();
let t=await txt('#sheet');ok(/ไม่แน่ใจว่านาฬิกาเรือนไหน/.test(t)&&!/เวลาตึก/.test(t),'ยังไม่พิสูจน์ส่วนต่าง: ป้ายไม่บอกว่านาฬิกาเรือนไหน');
ok(await disabled('match'),'ยังไม่เลือกสองชิ้น ปุ่มเทียบปิด');
await state({hr:6},['fangMsg','slip32','dialMark']);await openSheet();t=await txt('#sheet');ok(/เวลาตึก/.test(t)&&/เวลาจริง/.test(t)&&!/= จริง/.test(t),'ถือ dialMark: ป้ายบอกเรือน แต่ยังไม่แปลงเวลา');
// ---------- 2 จับคู่ผิดทุกแบบ เสียสิบนาทีและบอกเหตุ ----------
const WRONG=[[['shutLog','fangMsg'],'ข้อความส่งมาหลังม่านลงแล้ว'],[['slip32','annLine'],'เสียงประกาศเป็นเสียงในคลิปของติณเท่านั้น'],[['annClip','shutLog'],'คลิปช่วงประกาศต้องเทียบกับเสียงที่อยู่ในคลิปเอง'],[['slip32','vendMok'],'สองชิ้นนี้ไม่ได้บันทึกเหตุการณ์เดียวกัน'],[['liveTin','fangMsg'],'สองชิ้นนี้ไม่ได้บันทึกเหตุการณ์เดียวกัน']];
for(const [pr,why] of WRONG){await state({hr:7},TIME);await openSheet();for(const x of pr)await kx('pair',x);await kx('match');const s=await S();
  ok(s.hr===8&&s.cc.miss===1&&!s.cc.off&&s.last.text.includes(why),`คู่ผิด ${pr.join('+')}: เสียหนึ่งหน่วย บอกเหตุ (${s.hr}, ${(s.last.text||'').slice(-50)})`)}
// คลิกซ้ำเอาออก และเลือกได้แค่สอง
await state({hr:7},TIME);await openSheet();await kx('pair','slip32');await kx('pair','slip32');let s=await S();ok(!(s.cc.sel.pair||[]).length,'กดซ้ำเอาออก');for(const x of ['slip32','shutLog','liveTin'])await kx('pair',x);s=await S();ok(s.cc.sel.pair.join()==='shutLog,liveTin'&&s.hr===7,'เลือกได้สองชิ้นล่าสุด และเลือกไม่เสียเวลา');
// ---------- 3 คู่ที่ถูกทั้งสองคู่ ----------
for(const pr of [['annClip','annLine'],['liveTin','shutLog']]){await state({hr:7},TIME);await openSheet();for(const x of pr)await kx('pair',x);await kx('match');await closeSheet();s=await S();
  ok(s.cc.off===20&&s.hr===7&&!s.cc.miss&&s.last.text.includes('ยี่สิบนาที'),`คู่ถูก ${pr.join('+')}: ได้ส่วนต่างยี่สิบนาที ไม่เสียเวลา`);
  await openSheet();t=await txt('#sheet');ok(t.includes('ตึกเร็วกว่าจริงยี่สิบนาที')&&t.includes('ขั้นที่สอง'),'เข้าสู่ขั้นที่สอง')}
// ป้ายแปลงเวลาหลังพิสูจน์
await kx('who','mok');t=await txt('#sheet');ok(t.includes('01:32')&&t.includes('จริง 01:12')&&t.includes('จริง 01:20'),'ป้ายเวลาตึกแปลงเป็นเวลาจริงให้เห็น (สลิป 01:32 = 01:12, บัตรหมอก 01:40 = 01:20)');
ok(!/annLine|เสียงประกาศในคลิป/.test(await txt('#sheet h4.chh:last-of-type + div')),'การ์ดเสียงประกาศไม่อยู่ในรายการวาง');
ok(await disabled('who','darin')===true&&(await txt('#sheet [data-k=who][data-v=darin]')).includes('สี่คน'),'ดารินล็อกจนกว่าจะวางคนอื่นสี่คน');
ok(await disabled('put')===true,'ยังไม่เลือกบันทึก ปุ่มวางปิด');
// ---------- 4 วางผิดทุกแบบ ----------
const PUT0={mok:'vendMok',wee:'camWee',tin:'liveTin',bua:'seatBua',chet:'callChet',fang:'chatFang'};
const cc4={off:20,put:{mok:'vendMok',wee:'camWee',tin:'liveTin',bua:'seatBua'},sel:{},miss:0,done:0};
const BAD=[['mok','none','มีบันทึกที่ครอบเวลา 01:31',{}],['mok','camWee','ไม่ได้บอกว่าหมอกอยู่ไหน',{}],['mok','gateMok','เวลาจริงคือ 01:20',{}],['chet','liftLog','เวลาจริงคือ 01:42',{}],['fang','fangMsg','เวลาจริงคือ 01:52',{}],['chet','shutLog','ไม่ได้บอกว่า',{}],['tin','annClip','เวลาจริงคือ 01:25',{}],
  ['darin','slip32','แปลงเป็นเวลาจริงได้ 01:12',{put:cc4.put}],['darin','camWee','ไม่ได้บอกว่า',{put:cc4.put}]];
for(const [w,r,why,x] of BAD){await state({hr:9,cc:{off:20,put:x.put||{},sel:{},miss:0,done:0}},TIME);await openSheet();await kx('who',w);await kx('rec',r);await kx('put');s=await S();
  ok(s.hr===10&&s.cc.miss===1&&!s.cc.put[w]&&s.last.text.includes(why),`วางผิด ${w}←${r}: เสียหนึ่งหน่วย บอกว่า ${why} (ได้: ${(s.last.text||'').slice(-60)})`)}
// ---------- 5 ปลดล็อกดาริน วางครบ และสถานะจบ ----------
await state({hr:9,cc:{off:20,put:{},sel:{},miss:0,done:0}},TIME);await openSheet();let k=0;
for(const w of Object.keys(PUT0)){await kx('who',w);await kx('rec',PUT0[w]);await kx('put');k++;
  if(k===3)ok(await disabled('who','darin')===true,'วางสามคนแล้วดารินยังล็อก');if(k===4)ok(await disabled('who','darin')===false,'วางสี่คนแล้วดารินเปิด')}
s=await S();const tr=s.trust;await kx('who','darin');await kx('rec','none');await kx('put');s=await S();
ok(s.cc.done===1&&Object.keys(s.cc.put).length===7&&s.hr===9&&!s.cc.miss,'ครบเจ็ดคน ไม่เสียเวลา done=1');
await closeSheet();await openSheet();t=await txt('#sheet');ok(t.includes('ครบทุกคน')&&!await cnt('#sheet [data-k=put]')&&!await cnt('#sheet [data-k=who]'),'สถานะจบ: ไม่มีปุ่มวางหรือเลือกคนอีก');
t=await txt('#sheet');ok((await p.evaluate(()=>document.querySelectorAll('#sheet b').length))>=7,'แสดงบันทึกของทุกคน');await closeSheet();
ok((await txt('#main')).includes('วางครบทุกคนแล้ว'),'การ์ดบนหน้าหลักบอกว่าวางครบ');
// ---------- 6 เซฟ ----------
await state({hr:9,cc:{off:20,put:{mok:'vendMok'},sel:{w:'wee'},miss:2,done:0}},TIME);await p.reload();await openSheet();s=await S();t=await txt('#sheet');
ok(s.cc.off===20&&s.cc.put.mok==='vendMok'&&s.cc.miss===2&&s.cc.sel.w==='wee'&&t.includes('วางแล้ว 1 จาก 7'),'โหลดหน้าใหม่ สถานะแผ่นยังอยู่');
await kx('rec','camWee');await kx('put');await p.reload();s=await S();ok(s.cc.put.wee==='camWee','วางแล้วโหลดใหม่ ยังอยู่');
await state({hr:9},TIME);s=await S();ok(!s.cc||!s.cc.off,'เซฟไม่มีช่อง cc');await openSheet();await kx('pair','annClip');await kx('pair','annLine');await kx('match');s=await S();ok(s.cc.off===20,'เซฟเก่าไม่มี S.cc: โหลดและใช้แผ่นได้');
await state({hr:9,cc:{off:20}},TIME);await openSheet();ok((await txt('#sheet')).includes('วางแล้ว 0 จาก 7'),'cc ที่ขาดช่อง เติมค่าเอง');
// แผ่นอ่านได้อย่างเดียวตอนหน้ายื่น
await state({hr:36,phase:'accuse',tab:'file',cc:{off:20,put:{},sel:{},miss:0,done:0}},TIME);ok(!errs.length,'หน้ายื่นไม่มี error');
// ---------- 7 สัญญาณและอาการตอนครบชั่วโมง ----------
// ใช้เวลาหนึ่งหน่วยจากหน่วยที่ 5 (คุยกับพี่จุ๋ม) แล้วเดินผ่านฉากดึก ไลน์ และต้นชั่วโมง
const roll=async(set,picks={})=>{await state({hr:5,...set},[]);await click('[data-tab=people]');await click('[data-a=talk][data-w=jum]');await click('[data-a=ans][data-k=g]');await adv({n1:1,mo2:1,...picks});return S()};
s=await roll({heat:98,cond:60,flags:{}});ok(s.phase==='end'&&s.end.id==='alarm','ตื่นตระหนก ≥90 ตอนครบชั่วโมง ต้นข้าวยังอยู่ในห้อง → alarm ('+(s.end&&s.end.id)+')');
s=await roll({heat:98,cond:60,flags:{boyOut:1}});ok(s.flags.open&&s.phase==='accuse'&&!s.end,'ตื่นตระหนก ≥90 หลังช่วยต้นข้าว → ม่านเปิด ไปหน้ายื่น ('+s.phase+')');
s=await roll({heat:40,cond:4,flags:{}});ok(s.end&&s.end.id==='late','อาการหมดตอนครบชั่วโมง → late');
// n1: heat -0 (ข้อ 1 = +6) ใช้ฉาก n1 ข้อ 1 กับ mo2 ข้อ 1 (heat −6) ที่วัดผลรวมไม่ได้ จึงอ่านจากป้ายสรุปชั่วโมง
const note=async(set)=>{await state({hr:5,heat:30,cond:60,...set},[]);await click('[data-tab=people]');await click('[data-a=talk][data-w=jum]');await click('[data-a=ans][data-k=g]');
  for(let i=0;i<10;i++){s=await S();if(s.day===2)break;if(s.phase==='dusk')await click('[data-a=dusk]');else if(s.phase==='chat')await p.evaluate(()=>__chat('fine'));else if(s.phase==='node')await p.evaluate(()=>document.querySelector('[data-a=pick]:not([disabled])').click())}
  s=await S();const d=s.last.delta||'',s0=s,card=await txt('#main');if(s.phase==='node')await p.evaluate(()=>document.querySelector('[data-a=pick]:not([disabled])').click());return {s:s0,d,card}};
let r=await note({flags:{}});ok(r.d.includes('อาการพี่ลิน −12')&&r.d.includes('ความตื่นตระหนก +7'),'ปกติ: อาการ −12 ตื่นตระหนก +7 ('+r.d+')');
r=await note({flags:{warm:1,vigil:'bua'}});ok(r.d.includes('อาการพี่ลิน −6'),'ผ้าห่มกับใบบัวเฝ้า −6');
r=await note({flags:{warm:1,vigil:'fang'}});ok(r.d.includes('อาการพี่ลิน −12'),'ผ้าห่มแต่ไม่ใช่ใบบัว −12');
r=await note({flags:{vigil:'none'}});ok(r.d.includes('−18 (ไม่มีใครเฝ้า)'),'ไม่มีใครเฝ้า −18');
r=await note({flags:{sit:1}});ok(r.d.includes('ความตื่นตระหนก +3'),'นั่งรวมกันแล้ว +3');
// เริ่มที่ 82: ฉากดึกและไลน์สุ่มลดได้ก่อนถึงจุดตรวจ ต้องยังเกิน 70 ทุกแบบ
r=await note({flags:{},heat:82});ok(r.card.includes('ติณมองปุ่มสัญญาณ')||r.card.includes('ติณเดินวน'),'ตื่นตระหนก ≥70 มีคำเตือนบนจอ');
r=await note({flags:{},cond:20});ok(r.card.includes('ใบบัวเรียก')||r.card.includes('หายใจตื้น'),'อาการ ≤20 มีคำเตือน');
// ผลน้ำใจ
r=await note({flags:{},arcR:{calm:'bua'}});ok(r.d.includes('ความตื่นตระหนก +5'),'calm: +5 แทน +7');
r=await note({flags:{},arcR:{rent:'fang'},money:200});ok(r.s.money===260&&r.d.includes('+60'),'rent: เงินสด +60 ('+r.s.money+')');
r=await note({flags:{},arcR:{bail:'mok'},money:10});ok(r.s.money===160&&r.s.arcR.bailUsed,'bail: เงินใกล้หมด +150 ครั้งเดียว ('+r.s.money+')');
r=await note({flags:{},arcR:{bail:'mok',bailUsed:1},money:10});ok(r.s.money===10,'bail ใช้ไปแล้วไม่ให้อีก');
r=await note({flags:{},ally:1});ok(r.s.flags.allyUsed&&r.d.includes('−10'),'stand: ช่วยคุมวง −10 ครั้งเดียว');
r=await note({flags:{allyUsed:1},ally:1});ok(!r.d.includes('−10'),'stand ใช้แล้วไม่ซ้ำ');
// ---------- 8 นัดตามเวลา ----------
for(const [id,at] of [['c_tham',4],['c_dark',10],['c_shred',15],['c_wake',26]]){await state({hr:at-1,calls:Object.fromEntries(Object.entries(DONECALLS).filter(([k,v])=>v.t<at)),heat:20,cond:60},[]);
  await click('[data-tab=people]');await click('[data-a=talk][data-w=jum]');await click('[data-a=ans][data-k=g]');s=await S();const first=s.node;
  if(s.phase==='node')await p.evaluate(()=>document.querySelector('[data-a=pick]:not([disabled])').click());s=await S();
  await click('[data-tab=people]').catch(()=>{});for(let i=0;i<3;i++){s=await S();if(s.phase!=='node')break;await p.evaluate(()=>document.querySelector('[data-a=pick]:not([disabled])').click())}
  s=await S();const again=s.node===id;ok(first===id&&!again&&s.calls[id],`${id} เด้งตอนหน่วย ${at} และไม่ซ้ำ (${first})`)}
// ---------- 9 คนนอกม่านตามเวลา ----------
for(const [w,at] of [['lungpan',3],['tham',4],['im',12]]){await state({hr:at-1},[]);await click('[data-tab=people]');const off=()=>p.evaluate(w=>{const b=document.querySelector(`[data-a=talk][data-w=${w}]`);return !b||b.disabled},w);const d0=await off();await state({hr:at},[]);await click('[data-tab=people]');const d1=await off();ok(d0&&!d1,`${w} คุยได้ตั้งแต่หน่วย ${at}`)}
// ---------- 10 ยื่นได้ตั้งแต่ตีห้าหรือเมื่อม่านเปิด ----------
const sub=async()=>{await click('[data-tab=file]');return p.evaluate(()=>{const b=document.querySelector('[data-a=submit]');return {d:b.disabled,t:b.innerText}})};
await state({hr:17},'all');let q=await sub();ok(q.d&&q.t.includes('ตีห้า'),'หน่วย 17 (04:50) ยื่นไม่ได้: '+q.t.replace(/\s+/g,' '));
await state({hr:18},'all');await p.evaluate(f=>__fill(f),TRUE.s14);q=await sub();ok(!q.d,'หน่วย 18 (05:00) ยื่นได้');
await state({hr:5,flags:{open:1,openAt:5}},'all');await p.evaluate(f=>__fill(f),TRUE.s14);q=await sub();ok(!q.d,'ม่านเปิดแล้ว ยื่นได้ก่อนตีห้า');
// ---------- 11 ฉากกลางคืนและต้นชั่วโมงแสดงครบ ----------
const render=async(node,set,clues='all')=>{await state(set,clues);await p.evaluate(x=>{const S=__game.S;S.node=x;S.phase='node';S.after='play';localStorage.setItem(CASE.save,JSON.stringify(S))},node);await p.reload();
  return p.evaluate(()=>({t:(document.querySelector('#main').innerText||''),c:[...document.querySelectorAll('[data-a=pick]')].map(b=>({d:b.disabled,t:b.innerText}))}))};
const NODES=[['n1',{}],['n2',{}],['n3',{}],['n4',{}],['n5',{}],['n5b',{flags:{keep:'im'}}],['n5b',{flags:{}}],['mo2',{}],['mo3',{}],['mo4',{flags:{}},['boy']],['mo4',{flags:{boyOut:1}},['boy']],['mo4',{flags:{}},[]],['mo5',{}],['mo6',{}],
  ['mo2',{flags:{open:1}}],['mo3',{flags:{open:1}}],['mo4',{flags:{open:1}}],['mo5',{flags:{open:1}}],['mo6',{flags:{open:1}}],['boyRoom',{}],['open',{flags:{boyOut:1}}],['open',{},['codeL','codeC']],['alarmAsk',{}],['f1',{}],['f2',{}],['f3',{cc:{off:20,put:{},sel:{},miss:0,done:1}}],['f4',{flags:{keep:'darin'}}],['c_tham',{}],['c_dark',{}],['c_shred',{}],['c_wake',{}]];
for(const [nd,set,cl] of NODES){const x=await render(nd,{hr:20,...set},cl===undefined?'all':cl);
  ok(x.t.length>40&&x.c.length&&x.c.some(c=>!c.d)&&!/undefined|NaN|\[object/.test(x.t),`ฉาก ${nd} ${JSON.stringify(set.flags||{})}${cl?' '+cl.join('+'):''} แสดงได้ (${x.c.length} ทางเลือก)`)}
let x=await render('mo4',{hr:20,flags:{}},['boy']);ok(x.t.includes('เด็กในห้องแอร์'),'mo4 ต้นข้าวยังอยู่: ฉากเด็ก');x=await render('mo4',{hr:20,flags:{boyOut:1}},['boy']);ok(x.t.includes('ดาดฟ้า'),'mo4 ช่วยแล้ว: ฉากดาดฟ้า');
x=await render('mo6',{hr:30,flags:{open:1}});ok(x.t.includes('ทุกคนเดินออกได้')&&x.c.length===1,'ม่านเปิดแล้ว ฉากต้นชั่วโมงกลายเป็นฉากเดินออก');
// ---------- 12 ห้องหนังสือหายาก ----------
const boy=async(i)=>{await render('boyRoom',{hr:20},['boy']);await click(`[data-a=pick][data-i="${i}"]`);return S()};
s=await boy(1);ok(s.flags.boyOut&&s.hr===23,'คุยผ่านกระจก: ออกมาได้ ใช้สามหน่วย ('+s.hr+')');
s=await boy(2);ok(!s.flags.boyOut,'นั่งรอ: ยังอยู่ในห้อง');
s=await boy(0);ok(s.hr===21,'กดรหัส (ข้ามมินิเกมด้วย nomg): ใช้หนึ่งหน่วย ('+s.hr+', boyOut '+s.flags.boyOut+')');
await state({hr:20},['boy']);ok(await cnt('[data-a=act][data-id=goBoy]')===1&&await cnt('[data-a=act][data-id=alarm]')===1,'รู้เรื่องเด็กแล้ว: ปุ่มกลับไปห้อง และปุ่มสัญญาณ');
await state({hr:20,flags:{boyOut:1}},['boy']);ok(!await cnt('[data-a=act][data-id=goBoy]')&&!await cnt('[data-a=act][data-id=alarm]'),'ช่วยแล้ว: ไม่มีปุ่มกลับไปห้องและปุ่มสัญญาณ');
// ---------- 13 เปิดม่าน ----------
await state({hr:20},['codeL']);ok(!await cnt('[data-a=act][data-id=openGate]'),'รหัสเดียว ยังไม่มีปุ่มเปิดม่าน');
await state({hr:20},['codeC']);ok(!await cnt('[data-a=act][data-id=openGate]'),'รหัสเดียว (ของเชษฐ์) ยังไม่มีปุ่ม');
for(const [set,c,why] of [[{},['codeL','codeC'],'รหัสสองชุด'],[{flags:{boyOut:1}},[],'ต้นข้าวออกแล้ว']]){await state({hr:20,...set},c);await click('[data-a=act][data-id=openGate]');s=await S();const hr=s.hr;ok(s.node==='open'&&(await txt('#main')).includes('ทุกคนจะเดินออกได้'),why+': เปิดฉากเตือนก่อนกด');
  await click('[data-a=pick][data-i="0"]');s=await S();ok(s.flags.open&&s.phase==='accuse'&&s.flags.openAt===s.hr,why+': เปิดแล้วไปหน้ายื่นทันที openAt '+s.flags.openAt)}
await state({hr:20},['codeL','codeC']);await click('[data-a=act][data-id=openGate]');await click('[data-a=pick][data-i="1"]');s=await S();ok(!s.flags.open&&s.phase==='play','ยังก่อน: ม่านยังปิด');
await state({hr:20,flags:{open:1,openAt:20}},'all');ok(!await cnt('[data-a=act]')&&!await cnt('[data-a=sheet][data-s=clocks]'),'ม่านเปิดแล้ว ไม่มีการกระทำในตึกและการ์ดแผ่น');
// ---------- 14 ไม่ล้นจอ 320 360 420 ----------
const over=()=>p.evaluate(()=>{const W=innerWidth,o=[];if(document.documentElement.scrollWidth>W)o.push('page '+document.documentElement.scrollWidth);
  document.querySelectorAll('#main *, #sheet *').forEach(e=>{const r=e.getBoundingClientRect();if(r.width&&(r.right>W+.5||r.left<-.5))o.push(e.tagName+'.'+e.className+' '+Math.round(r.right))});
  const s=document.querySelector('#sheet');if(s)s.querySelectorAll('*').forEach(e=>{if(e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).overflowX!=='visible')o.push('scroll '+e.className)});return o.slice(0,4)});
const minH=()=>p.evaluate(()=>Math.min(...[...document.querySelectorAll('#sheet [data-a=kx]')].map(b=>b.getBoundingClientRect().height),999));
const shot=async nm=>{if(SH)await p.screenshot({path:`${SH}/${nm}.png`})};
for(const w of [320,360,420]){await p.setViewportSize({width:w,height:800});const res=[];const chk=async nm=>{const o=await over();if(o.length)res.push(nm+': '+o.join(' | '));await shot(nm+'_'+w)};
  await state({hr:9,cc:{off:0,put:{},sel:{pair:['liveTin','shutLog']},miss:0,done:0}},'all');await openSheet();await chk('clk1');let h=await minH();
  await state({hr:9,cc:{off:20,put:{mok:'vendMok',wee:'camWee',tin:'liveTin',bua:'seatBua'},sel:{w:'darin'},miss:0,done:0}},'all');await openSheet();await chk('clk2');h=Math.min(h,await minH());
  await state({hr:9,cc:{off:20,put:{...PUT0,darin:'none'},sel:{},miss:0,done:1}},'all');await openSheet();await chk('clkdone');await closeSheet();
  await state({hr:20,heat:75,cond:15},'all');await chk('dorm');await click('[data-tab=people]');await chk('people');await click('[data-tab=file]');await chk('file');
  await p.evaluate(f=>__fill(f),TRUE.s14);await chk('concl');await click('[data-a=slot][data-k=clock]');await chk('optsheet');await closeSheet();
  ok(!res.length&&h>=44,`กว้าง ${w}: ไม่ล้นจอ ปุ่มในแผ่นสูง ≥44 (${Math.round(h)}) ${res.join(' ; ')}`)}
console.log('ข้อ',n,'ไม่ผ่าน',bad,'errors:',errs.length?errs:'none');await b.close();process.exit(bad||errs.length?1:0)})();
