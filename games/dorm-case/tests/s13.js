// node tests/s13.js (SHOTS=<โฟลเดอร์> เก็บภาพ)  กลไกของตอน s13: แผ่นคนที่สิบสอง โพสต์ตั้งเวลา ฉาก n6/n6b ปุ่ม tellAum กระดาน เซฟเก่า ทุกบทคุย/สถานที่/ฉาก ทางได้ของหลักฐาน และความลับของเรื่อง
const H=require('./h11'),fs=require('fs'),SH=process.env.SHOTS||'';(async()=>{const {b,p,boot,S,click,adv,errs}=await H('?nostat=1&norand=1&nomg=1',360,'s13');let n=0,bad=0;const ok=(c,t)=>{n++;if(!c){bad++;console.log('FAIL',t)}};
const bad404=[];p.on('requestfailed',r=>bad404.push(r.url().replace(/.*\/ep3\//,'')));p.on('console',m=>{if(m.type()==='error')bad404.push('console: '+m.text().slice(0,120))});
await boot();await adv({});const all=await p.evaluate(()=>Object.keys(CASE.C));
const TODAY=await p.evaluate(()=>JSON.stringify(__game.S.today));
const CC0=()=>({out:{},fit:{},name:0,miss:0,shut:0,sel:{}});
const reset=(day,slot,clues,extra={})=>p.evaluate(([day,slot,clues,extra,today])=>{document.querySelector('#sheet [data-a=close]')?.click();const S=__game.S;S.day=day;S.slot=slot;S.phase='play';S.node=null;S.after='play';S.end=null;S.sub=null;S.concl={boss:null};S.place={...(extra.place||{})};S.clues=[...clues];S.flags={...(extra.flags||{})};S.cc=extra.cc?JSON.parse(JSON.stringify(extra.cc)):{out:{},fit:{},name:0,miss:0,shut:0,sel:{}};S.trust=extra.trust||60;S.heat=0;S.today=JSON.parse(today);document.querySelector('[data-tab=file]').click();document.querySelector('[data-tab=dorm]').click()},[day,slot,clues,extra,TODAY]);
const openId=()=>click('[data-a=sheet][data-s=ident]');
const closeSheet=()=>p.evaluate(()=>document.querySelector('#sheet [data-a=close]')?.click());
const sheetText=()=>p.evaluate(()=>document.querySelector('#sheet')?.textContent||'');
const screen=async()=>(await p.locator('#main').innerText())+(await sheetText());
const ensure=async()=>{if(!await p.locator('#sheet [data-a=kx]').count())await openId()};
const strike=async(w,part,ev)=>{await ensure();await click(`#sheet [data-k=who][data-v=${w}]`);await click(`#sheet [data-k=part][data-v=${part}]`);await click(`#sheet [data-k=ev][data-v=${ev}]`);await click('#sheet [data-k=ask]')};
const nameIt=async three=>{await ensure();for(const c of three)await click(`#sheet [data-k=fit][data-v=${c}]`);await click('#sheet [data-k=name]')};
const MIS={boonma:['alive',['boonAlive','heCalled']],chai:['scar',['chaiHip']],sit:['age',['sitAge']],porn:['tall',['pornTall']],dang:['date',['dangDate']]};
const LINE={tall:'bodyTall',age:'bodyAge',scar:'bodyScar',hand:'bodyFinger',watch:'bodyWatch',date:'arrive'};
const OUT={boonma:'boonAlive',chai:'chaiHip',sit:'sitAge',porn:'pornTall',dang:'dangDate'};
const CARD=Object.values(LINE),EV=['boonAlive','heCalled','chaiHip','sitAge','pornTall','dangDate'],FITC=['mirrorLow','terdAge','appendix','pinky','watchR','leftDesk','lastSeen'];
const BASE=['missList',...CARD,...EV,...FITC];
const out5={...CC0(),out:{...OUT}};
// ---------- 1. แผ่นคนที่สิบสอง: ขีดรายชื่อ ----------
await reset(3,0,BASE.filter(c=>c!=='missList'));ok(!await p.locator('[data-s=ident]').count(),'ยังไม่มี missList ต้องไม่มีแผ่น');
await reset(3,0,BASE);await openId();ok(await p.locator('#sheet button.pwho').count()===5&&await p.locator('#sheet .pline').count()===6,'ห้าชื่อ หกบรรทัด');
for(const w in MIS)for(const ev of MIS[w][1]){await reset(3,1,BASE);await strike(w,MIS[w][0],ev);const s=await S();ok(s.cc.out[w]===ev&&s.slot===1&&s.cc.miss===0&&s.day===3,`ขีดถูก ${w} ${ev} ไม่เสียช่วง (slot ${s.slot} miss ${s.cc.miss})`)}
await reset(3,1,['missList','boonAlive']);await strike('boonma','alive','boonAlive');ok((await S()).cc.out.boonma,'ขีดคนที่ยังมีชีวิตได้โดยบัตรว่าง');
await reset(3,0,BASE);for(const w in MIS)await strike(w,MIS[w][0],MIS[w][1][0]);let s=await S();ok(Object.keys(s.cc.out).length===5&&s.slot===0&&(await sheetText()).includes('ไม่เหลือใครในรายชื่อ'),'ขีดครบห้าไม่เสียช่วง แล้วขึ้นช่องคนที่สิบสอง');
// ผิด: เสียหนึ่งช่วง บอกเหตุ
for(const [tag,clues,a,why] of [['ข้อ',BASE,['chai','age','chaiHip'],'ข้อที่เลือกไม่ใช่ข้อ'],['หลักฐาน',BASE,['chai','scar','sitAge'],'ของชิ้นนี้ไม่ได้บอก'],['บรรทัดว่าง',BASE.filter(c=>c!=='bodyScar'),['chai','scar','chaiHip'],'บรรทัดนี้บนบัตรยังว่าง']]){
  await reset(3,0,clues);await strike(...a);s=await S();const t=await screen();ok(s.slot===1&&s.cc.miss===1&&!s.cc.out[a[0]]&&s.last.text.includes(why)&&t.includes(why),'ผิดที่'+tag+' เสียหนึ่งช่วงและบอกเหตุ: '+JSON.stringify([s.slot,s.cc.miss,s.last&&s.last.text]))}
for(const [w,part] of [['chai','scar'],['sit','age'],['porn','tall'],['dang','date']]){await reset(3,0,BASE.filter(c=>c!==LINE[part]));await strike(w,part,OUT[w]);s=await S();ok(!s.cc.out[w]&&s.slot===1,'บรรทัดว่างขีดไม่ได้ '+w)}
await reset(3,0,BASE);await p.evaluate(()=>{__game.S.slot=3});await openId();ok(await p.locator('#sheet button.pwho:not([disabled])').count()===0,'หมดช่วงแล้วเลือกชื่อไม่ได้');
// ---------- 2. ผิดครบสาม: ล็อกพรุ่งนี้ เปิดวันถัดไป ----------
await boot();await adv({});await reset(2,0,[...BASE,'count12','tag12']);
for(let i=0;i<3;i++){await closeSheet();await adv({});await strike('chai','age','chaiHip')}
s=await S();ok(s.cc.miss===3&&s.cc.shut===3&&s.day===2,'ผิดครบสาม ล็อกวันที่ 3 '+JSON.stringify([s.cc.miss,s.cc.shut,s.day]));ok(s.last.text.includes('ครั้งที่สาม'),'บอกว่าพรุ่งนี้จะล็อก');
const lockState=async()=>{const r=await p.evaluate(()=>{const g=s=>{const b=document.querySelector(s);return b?b.disabled:null};document.querySelector('[data-tab=dorm]').click();const o={ident:g('[data-a=sheet][data-s=ident]'),anat:g('[data-a=ins][data-id=anat]'),cold:g('[data-a=ins][data-id=cold]')};document.querySelector('[data-tab=people]').click();o.wat=g('[data-a=talk][data-w=wat]');o.sumet=g('[data-a=talk][data-w=sumet]');o.jin=g('[data-a=talk][data-w=jin]');document.querySelector('[data-tab=dorm]').click();return o});return r};
await closeSheet();await adv({});s=await S();ok(s.day===3&&s.phase==='play','ข้ามไปวันที่ 3 '+s.day+s.phase);
await p.evaluate(()=>{const S=__game.S;S.slot=1;S.place={}});let L=await lockState();ok(L.ident===true&&L.anat===true&&L.cold===true&&L.wat===true&&L.sumet===true,'วันล็อก: แฟ้ม ห้องปฏิบัติการ ห้องเตรียม พี่วัฒน์ อาจารย์ '+JSON.stringify(L));ok(L.jin===false,'คนอื่นยังคุยได้ในวันล็อก');
await p.evaluate(()=>{const S=__game.S;S.slot=3;S.phase='dusk';document.querySelector('[data-tab=dorm]').click()});await adv({});await p.evaluate(()=>{__game.S.slot=1;__game.S.place={}});L=await lockState();s=await S();ok(s.day===4&&L.ident===false&&L.anat===false&&L.cold===false&&L.wat===false&&L.sumet===false,'พ้นวันล็อกเปิดใหม่ '+s.day+JSON.stringify(L));
// ---------- 3. ตั้งชื่อ ----------
await reset(5,0,BASE,{cc:{...out5,out:{...OUT,dang:undefined}}});await openId();ok(!await p.locator('#sheet [data-k=name]').count(),'ขีดยังไม่ครบ ตั้งชื่อไม่ได้');
await reset(5,0,BASE,{cc:out5});await openId();ok(await p.locator('#sheet [data-k=name]').isDisabled(),'ยังไม่เลือกชิ้น กดเทียบไม่ได้');
for(const [i,c] of ['mirrorLow','terdAge','appendix','pinky'].entries()){await click(`#sheet [data-k=fit][data-v=${c}]`);const dis=await p.locator('#sheet [data-k=name]').isDisabled();ok(dis===(i<2),'เลือก '+(i+1)+' ชิ้น ปุ่มเทียบ '+(dis?'ปิด':'เปิด'))}
ok((await S()).cc.sel.three.length===3,'เลือกได้ไม่เกินสาม');await click('#sheet [data-k=fit][data-v=appendix]');ok((await S()).cc.sel.three.length===2,'กดซ้ำเอาออกได้');
for(const three of [['mirrorLow','terdAge','appendix'],['pinky','watchR','lastSeen'],['mirrorLow','appendix','leftDesk']]){await reset(5,1,BASE,{cc:out5});await nameIt(three);s=await S();ok(s.cc.name===1&&s.slot===1&&s.cc.miss===0&&(await screen()).includes('เทิดศักดิ์'),'ตั้งชื่อถูก '+three+' ไม่เสียช่วง')}
for(const [tag,clues,three,why] of [['ของไม่บอกเรื่องตัว',[...BASE,'count12'],['count12','terdAge','appendix'],'ไม่ได้บอกเรื่องตัว'],['บรรทัดซ้ำ',BASE,['watchR','leftDesk','appendix'],'พูดเรื่องเดียวกัน'],['บรรทัดว่าง',BASE.filter(c=>c!=='bodyTall'),['mirrorLow','terdAge','appendix'],'บรรทัดของบัตรที่ยังว่าง']]){
  await reset(5,0,clues,{cc:out5});await nameIt(three);s=await S();ok(!s.cc.name&&s.slot===1&&s.cc.miss===1&&s.last.text.includes(why)&&!(await screen()).includes('เทิดศักดิ์'),'ตั้งชื่อผิด ('+tag+') เสียหนึ่งช่วง '+(s.last&&s.last.text))}
await reset(5,0,BASE,{cc:{...out5,miss:2}});await nameIt(['watchR','leftDesk','appendix']);s=await S();ok(s.cc.shut===6&&s.cc.miss===3,'ตั้งชื่อผิดครั้งที่สามก็ล็อก');
// ---------- 4. โหลดใหม่ เซฟเก่า ----------
await reset(3,0,BASE);await strike('boonma','alive','boonAlive');await closeSheet();await strike('chai','age','chaiHip');await closeSheet();
const before=(await S()).cc;await p.reload();await p.waitForFunction(()=>window.__game&&window.CASE&&CASE.id==='s13'&&CASE.C);s=await S();ok(s.cc.out.boonma==='boonAlive'&&s.cc.miss===1&&before.miss===1,'บันทึกแล้วโหลดใหม่ยังอยู่ '+JSON.stringify(s.cc));
await reset(3,0,BASE);await p.evaluate(()=>{const g=__game.S;delete g.cc;document.querySelector('[data-tab=file]').click();delete g.cc;document.querySelector('[data-tab=dorm]').click()});await strike('sit','age','sitAge');s=await S();ok(s.cc&&s.cc.out.sit==='sitAge'&&s.cc.miss===0,'เซฟที่ไม่มี cc ใช้แผ่นได้ '+JSON.stringify(s.cc));
await closeSheet();await p.evaluate(()=>{const k=CASE.save,d=JSON.parse(localStorage.getItem(k));delete d.cc;localStorage.setItem(k,JSON.stringify(d));});
const e0=errs.length;await p.evaluate(()=>{window.onbeforeunload=null});
await p.addInitScript(()=>{const d=sessionStorage.getItem('oldsave');if(d){localStorage.setItem('dormcase_s13',d);sessionStorage.removeItem('oldsave')}});
await p.evaluate(()=>{const d=JSON.parse(localStorage.getItem('dormcase_s13'));delete d.cc;sessionStorage.setItem('oldsave',JSON.stringify(d))});await p.reload();await p.waitForFunction(()=>window.__game&&CASE.id==='s13'&&CASE.C);
const old=await p.evaluate(()=>{const had=!!__game.S.cc;for(const t of ['dorm','people','file','dorm'])document.querySelector(`[data-tab=${t}]`).click();return [had,__game.S.clues.length,__game.S.day]});await openId();ok(errs.length===e0&&old[1]===BASE.length&&old[2]===3,'โหลดเซฟเก่าไม่มี cc ได้ '+old+' '+errs.slice(e0));await closeSheet();
// ---------- 5. พอดีจอ ----------
for(const w of [320,360,420]){await p.setViewportSize({width:w,height:760});
  for(const [tag,clues,cc,who] of [['ขีด',all,CC0(),'chai'],['ตั้งชื่อ',all,out5],['ชื่อแล้ว',all,{...out5,name:1,fit:{tall:'mirrorLow',age:'terdAge',scar:'appendix'}}]]){
    await reset(3,0,clues,{cc});await openId();
    if(who){await click(`#sheet [data-k=who][data-v=${who}]`);ok(await p.locator('#sheet [data-k=part]').count()===7,'เลือกชื่อแล้วขึ้นตัวเลือกข้อ')}
    if(tag==='ตั้งชื่อ')await click('#sheet [data-k=fit][data-v=mirrorLow]');
    const d=await p.evaluate(()=>{const x=document.querySelector('.sheetbox'),bs=[...document.querySelectorAll('#sheet button')].filter(b=>b.offsetParent&&b.dataset.a!=='close');const wide=[...document.querySelectorAll('#sheet *')].filter(e=>e.getBoundingClientRect().right>x.getBoundingClientRect().right+1).length;return [x.scrollWidth-x.clientWidth,document.documentElement.scrollWidth-innerWidth,wide,bs.length,bs.filter(b=>b.getBoundingClientRect().height<44).map(b=>b.textContent.slice(0,20)+'='+Math.round(b.getBoundingClientRect().height))]});
    ok(d[0]<=0&&d[1]<=0&&!d[2]&&!d[4].length,w+' แผ่น ('+tag+') พอดีจอ ปุ่มสูง 44 '+JSON.stringify(d));if(SH)await p.screenshot({path:`${SH}/s13_ident_${w}_${tag}.png`});await closeSheet()}
  await reset(3,0,all,{cc:{...CC0(),shut:3,miss:3}});const lk=await p.evaluate(()=>{const b=document.querySelector('[data-a=sheet][data-s=ident]');return [b.disabled,Math.round(b.getBoundingClientRect().height),document.documentElement.scrollWidth-innerWidth]});ok(lk[0]&&lk[1]>=44&&lk[2]<=0,w+' การ์ดตอนถูกล็อกพอดีจอ '+lk);
  await reset(3,0,all);const h=await p.evaluate(()=>[document.documentElement.scrollWidth-innerWidth,Math.round(document.querySelector('[data-a=sheet][data-s=ident]').getBoundingClientRect().height)]);ok(h[0]<=0&&h[1]>=44,w+' การ์ดเปิดแฟ้มพอดีจอ '+h)}
await p.setViewportSize({width:360,height:760});
// ---------- 6. โพสต์ตั้งเวลา ----------
const post=()=>p.locator('[data-a=act][data-id=post]'),unpost=()=>p.locator('[data-a=act][data-id=unpost]');
const can=async()=>await post().count()===1&&!await post().isDisabled();
const dusk=()=>p.evaluate(()=>{const S=__game.S;S.slot=3;S.phase='dusk';document.querySelector('[data-tab=dorm]').click()});
await reset(3,0,[]);ok(!await can(),'ยังไม่มี count12 โพสต์ไม่ได้');for(const [d,w] of [[2,false],[3,true],[6,true],[7,false]]){await reset(d,0,['count12']);ok(await can()===w,'วันที่ '+d+' โพสต์ได้='+w)}
await reset(3,0,['count12']);await post().click();s=await S();ok(s.flags.leaked&&s.slot===0&&s.phase==='play','ตั้งเวลาไม่ใช้ช่วง');await unpost().click();s=await S();ok(!s.flags.leaked,'ยกเลิกได้');
await reset(3,2,['count12'],{flags:{leaked:1}});await dusk();await click('[data-a=kx][data-k=unleak]');s=await S();ok(!s.flags.leaked&&s.phase==='dusk','ยกเลิกได้ก่อนปิดไฟ');
await adv({});s=await S();ok(!s.end&&s.day===4,'ยกเลิกแล้วคดีไม่จบ '+JSON.stringify(s.end));
await reset(3,0,['count12']);await post().click();await dusk();await adv({});s=await S();ok(s.end&&s.end.id==='viral','ไม่ยกเลิกแล้วคดีจบ viral '+JSON.stringify(s.end));
await boot();await adv({});
const atNode=async(node,day,clues,extra={},after='play')=>{await reset(day,extra.slot||0,clues,extra);await p.evaluate(([x,a])=>{const S=__game.S;S.node=x;S.phase='node';S.after=a;document.querySelector('[data-tab=dorm]').click()},[node,after]);return p.locator('#main').innerText()};
await atNode('m3',3,['count12']);await click('[data-a=pick][data-i="2"]');s=await S();ok(s.flags.leaked,'ฉาก m3 ทางที่สามตั้งโพสต์');
// ---------- 7. ฉาก n6 n6b และ tellAum ----------
const HAND=await p.evaluate(()=>Object.keys(CASE.C).filter(c=>CASE.C[c].hand));
const picks=()=>p.locator('#main [data-a=pick]').count();
for(const [tag,clues,place,w] of [['ไม่เคยเข้าห้องเตรียม หลักฐาน 2 ชิ้น',HAND.slice(0,2),{},false],['หลักฐานคนรับร่าง 3 ชิ้น',HAND.slice(0,3),{},true],['เคยตรวจห้องเตรียม',[],{cold:1},true]]){
  const t=await atNode('n6',6,clues,{place,slot:2},'sleep');ok(await picks()===(w?4:2)&&t.includes(w?'ใครอยู่กับโต๊ะสิบสอง':'ประตูที่ไม่มีใครเปิดให้'),'n6 '+tag+' ได้ '+await picks()+' ทาง')}
for(const i of [0,1]){await atNode('n6',6,[],{slot:2},'sleep');await click(`[data-a=pick][data-i="${i}"]`);s=await S();ok(!s.flags.hold&&s.phase!=='node','n6 ไม่มีทางเข้า ไม่ตั้ง hold '+i)}
for(const [i,h] of [[0,'im'],[1,'wat'],[2,'kwan'],[3,'none']]){await atNode('n6',6,HAND,{slot:2},'sleep');await click(`[data-a=pick][data-i="${i}"]`);s=await S();ok(s.flags.hold===h&&s.node!=='n6b','n6 ทาง '+i+' hold='+h+' ไม่รู้ชื่อจึงไม่มี n6b ('+s.node+')')}
const named={...out5,name:1};
for(const [tag,extra,concl,w] of [['ไม่รู้',{},null,false],['ตั้งชื่อแล้ว',{cc:named},null,true],['กรอกช่องว่า terd',{},'terd',true],['กรอกช่องเป็นคนอื่น',{},'chai',false],['บอกแล้ว',{cc:named,flags:{told:'self'}},null,false],['บอกไว้ว่า late',{cc:named,flags:{told:'late'}},null,true]]){
  for(const node of ['n6']){await atNode(node,6,HAND,{...extra,slot:2},'sleep');if(concl)await p.evaluate(c=>{__game.S.concl.who=c},concl);await click('[data-a=pick][data-i="0"]');s=await S();ok((s.node==='n6b')===w,'n6b '+tag+' ควร'+(w?'ขึ้น':'ไม่ขึ้น')+' ได้ '+s.node+' '+s.phase)}}
await atNode('n6',6,[],{cc:named,slot:2},'sleep');await click('[data-a=pick][data-i="0"]');s=await S();ok(s.node==='n6b','n6 แบบเข้าไม่ได้ ก็ยังมี n6b เมื่อรู้ชื่อ');
for(const [i,t] of [[0,'self'],[1,'im'],[2,'late']]){await atNode('n6b',6,BASE,{cc:named,slot:2},'sleep');await click(`[data-a=pick][data-i="${i}"]`);s=await S();ok(s.flags.told===t,'n6b ทาง '+i+' told='+t+' ได้ '+s.flags.told);await adv({});s=await S();ok(s.day===7&&s.phase==='play','หลัง n6b ไปวันที่ 7 '+s.day+s.phase)}
const tell=()=>p.locator('[data-a=act][data-id=tellAum]');
for(const [tag,d,extra,w] of [['ไม่รู้ชื่อ',4,{},false],['วันแรก',1,{cc:named},false],['รู้ชื่อ',2,{cc:named},true],['บอกเองแล้ว',4,{cc:named,flags:{told:'self'}},false],['ให้สารวัตรบอกแล้ว',4,{cc:named,flags:{told:'im'}},false],['ยังไม่บอก',4,{cc:named,flags:{told:'late'}},true]]){await reset(d,0,BASE,extra);ok((await tell().count()===1&&!await tell().isDisabled())===w,'ปุ่ม tellAum '+tag+' ควร'+(w?'มี':'ไม่มี'))}
await reset(4,1,BASE,{cc:named});await tell().click();s=await S();ok(s.node==='n6b'&&s.phase==='node','tellAum เปิด n6b');await click('[data-a=pick][data-i="0"]');s=await S();ok(s.flags.told==='self'&&s.phase==='play'&&s.day===4,'บอกแล้วกลับมาเล่นต่อ '+s.phase);console.log('ข้อมูล: tellAum ใช้ช่วงเวลา',s.slot-1);ok(!await tell().count(),'บอกแล้วปุ่มหาย');
// f1 ตอบกลับไปแก้สรุปได้
await atNode('f1',7,all,{cc:named},'accuse');await p.evaluate(()=>{__game.S.sub={boss:'kwan',who:'boonma',n:4}});await click('[data-a=pick][data-i="1"]');s=await S();ok(!s.end&&s.phase==='accuse','f1 ถอยกลับไปยื่นใหม่ได้ '+s.phase);
// ---------- 8. กระดาน ----------
const bo=async()=>{await click('[data-tab=file]');await click('[data-a=sheet][data-s=board]')};
const lies=await p.evaluate(()=>CASE.board.lies);
for(const L of lies)for(const c of [].concat(L.clue)){await reset(4,0,all);await p.evaluate(()=>{__game.S.brd=[]});await bo();await click(`#sheet [data-a=bcell][data-w=${L.who}][data-t="${L.at}"]`);await click(`#sheet [data-a=bopt][data-c=${c}]`);s=await S();ok(s.brd.includes(L.id),'กระดานหักล้าง '+L.id+' ด้วย '+c)}
for(const w of [320,360,420]){await reset(4,0,all);await p.setViewportSize({width:w,height:760});await bo();const d=await p.evaluate(()=>{const x=document.querySelector('.sheetbox');return x.scrollWidth-x.clientWidth});ok(d<=0,w+' กระดานพอดีจอ '+d);await closeSheet()}
await p.setViewportSize({width:360,height:760});await p.evaluate(()=>{__game.S.brd=[]});
// ---------- 9. ทุกบทคุย ทุกขั้นสถานที่ ทุกฉาก ----------
const TT=await p.evaluate(()=>Object.fromEntries(Object.entries(CASE.T).map(([k,v])=>[k,v.length])));
for(const w in TT)for(let i=0;i<TT[w];i++)for(const k of ['g','p']){const e=errs.length;await reset(5,0,all);
  const r=await p.evaluate(([w,i,k])=>{const S=__game.S,P=CASE.P[w];S.trust=70;S.talk[w]=i;S.pw={...S.pw,threat:{}};const st=CASE.T[w][i];if(!st[k])return 'skip';S.slot=[0,1,2].find(x=>!P.avail||P.avail({...S,slot:x}));document.querySelector('[data-tab=people]').click();const bt=document.querySelector(`[data-a=talk][data-w=${w}]`);if(!bt||bt.disabled)return 'ไม่มีปุ่มคุย';bt.click();const say=typeof st.say==='function'?st.say(S):st.say;if(!document.body.textContent.includes(say.slice(0,30)))return 'ไม่เห็นบท';const g=document.querySelector(`[data-a=ans][data-k=${k}]`);if(!g||g.disabled)return 'ตอบไม่ได้';g.click();return /undefined|NaN|\[object/.test(document.querySelector('#main').textContent)?'มี undefined':''},[w,i,k]);
  ok((r===''||r==='skip')&&errs.length===e,w+' ขั้น '+i+' '+k+' '+r+' '+errs.slice(e))}
const pl=await p.evaluate(()=>CASE.PLACES.map(x=>[x.id,x.steps.length]));
for(const [id,k] of pl){await reset(3,0,[]);for(let i=0;i<k;i++){const r=await p.evaluate(([id,i])=>{const S=__game.S,st=CASE.PLACES.find(x=>x.id===id).steps[i];S.day=3;S.slot=0;S.phase='play';S.node=null;[].concat(st.need||[]).slice(0,1).forEach(c=>S.clues.includes(c)||S.clues.push(c));document.querySelector('[data-tab=people]').click();document.querySelector('[data-tab=dorm]').click();const bt=document.querySelector(`[data-a=ins][data-id=${id}]`);if(!bt||bt.disabled)return 'กดไม่ได้';bt.click();const c=[].concat((Array.isArray(st)?st:st.r)[0]);return c.every(x=>__game.S.clues.includes(x))?'':'ไม่ได้หลักฐาน '+c},[id,i]);ok(!r,id+' ขั้น '+i+' '+r)}}
const nodes=await p.evaluate(all=>{const out=[];const S=__game.S;for(const k of [...new Set([...Object.keys(CASE.N),...__game.evIds()])]){S.clues=all;S.flags={};S.place={cold:1};S.phase='node';S.node=k;S.day=5;__game.render();out.push([k,document.querySelectorAll('#main [data-a=pick]').length])}return out},all);
ok(nodes.length>=19,'ฉากมีครบ '+nodes.length);let np=0;
for(const [k,c] of nodes){ok(c>0,k+' ไม่มีปุ่มเลือก');for(let i=0;i<c;i++){const e=errs.length;
  const r=await p.evaluate(([k,i,all])=>{const S=__game.S;S.clues=[...all];S.flags={};S.place={cold:1};S.cc={out:{},fit:{},name:1,miss:0,shut:0,sel:{}};S.phase='node';S.node=k;S.after='play';S.end=null;S.day=5;S.slot=0;S.money=3000;S.trust=60;S.sub={boss:'kwan',who:'terd',where:'gen',how:'smoke',why:'meter',n:5};__game.render();const b=document.querySelector(`#main [data-a=pick][data-i="${i}"]`);if(!b)return 'ไม่มีปุ่ม';if(b.disabled)return '';b.click();return /undefined|NaN|\[object/.test(document.querySelector('#main').textContent)?'มี undefined':''},[k,i,all]);np++;ok(!r&&errs.length===e,'ฉาก '+k+' ทาง '+i+' '+r+' '+errs.slice(e))}}
// ---------- 10. ทางได้ของหลักฐานโดยไม่พึ่งการกดดัน จับโกหก ค้นห้อง เหตุสุ่ม มินิเกม กระดาน แชต หรือแผ่นคนที่สิบสอง ----------
await boot();await adv({});
const src=await p.evaluate(()=>{const K=CASE,have=new Set(),how={};let ch=true;const add=(c,via)=>[].concat(c||[]).forEach(x=>{if(!have.has(x)){have.add(x);how[x]=via;ch=true}});
  const EV=new Set(__game.evIds()),nodeList=Object.keys(K.N).filter(k=>!EV.has(k));
  while(ch){ch=false;const H=c=>have.has(c),any=a=>![].concat(a||[]).length||[].concat(a).some(H);
    for(const w in K.T)for(let i=0;i<K.T[w].length;i++){const st=K.T[w][i];if(!any(st.need))break;if(st.g&&st.g[2])add(st.g[2].clue,'คุย '+w+' '+i)}
    for(const pl of K.PLACES){if(!any(pl.need))continue;for(let i=0;i<pl.steps.length;i++){const st=pl.steps[i];if(!any(st.need))break;add((Array.isArray(st)?st:st.r)[0],'ตรวจ '+pl.id+' '+i)}}
    for(const k of nodeList){try{const x=K.N[k]({...__game.S,clues:[...have],flags:{},place:{cold:1},cc:{out:{},fit:{},name:0,miss:0,shut:0,sel:{}},sub:{n:5}});x.choices.forEach(c=>{if(Array.isArray(c.r)&&c.r[1])add(c.r[1].clue,'ฉาก '+k)})}catch(e){}}}
  const cnt=side=>[...have].filter(c=>K.C[c]&&K.C[c][side]).length;
  const slots=K.concl.keys.map(k=>{const t=K.concl.truth[k];if(k==='boss')return [k,true];const o=K.concl[k].find(o=>o.id===t);return [k,[].concat(o.from).filter(c=>have.has(c)).join(',')]});
  const early={boss:new Set(),hand:new Set()};const put=c=>[].concat(c||[]).forEach(x=>{['boss','hand'].forEach(s=>{if(K.C[x]&&K.C[x][s])early[s].add(x)})});
  for(const w in K.T)K.T[w].slice(0,2).forEach(st=>['g','p'].forEach(k=>st[k]&&st[k][2]&&put(st[k][2].clue)));K.PLACES.forEach(pl=>pl.steps.slice(0,2).forEach(st=>put((Array.isArray(st)?st:st.r)[0])));
  return {have:[...have],how,boss:cnt('boss'),hand:cnt('hand'),need:K.need,slots,early:{boss:early.boss.size,hand:early.hand.size},key:Object.keys(K.C).filter(c=>K.C[c].boss||K.C[c].hand).map(c=>[c,K.C[c].boss?'boss':'hand',how[c]||'']),miss:Object.keys(K.C).filter(c=>!have.has(c))}});
for(const [c,side,via] of src.key)ok(!!via,'หลักฐาน '+side+' '+c+' ไม่มีทางได้ที่ไม่พึ่งของเสี่ยง');
ok(src.boss>=src.need.boss&&src.hand>=src.need.hand,'ถึงเกณฑ์ boss/hand '+src.boss+'/'+src.hand);
for(const [k,v] of src.slots)ok(!!v,'ช่องสรุป '+k+' มีทางได้คำตอบถูก');
const got=c=>src.have.includes(c);
for(const w in MIS)ok(MIS[w][1].some(got)&&(MIS[w][0]==='alive'||got(LINE[MIS[w][0]])),'ขีด '+w+' ได้โดยไม่พึ่งของเสี่ยง');
ok(got('missList')&&new Set(FITC.filter(got).map(c=>({mirrorLow:'tall',terdAge:'age',appendix:'scar',pinky:'hand',watchR:'watch',leftDesk:'watch',lastSeen:'date'})[c]).filter((l,i,a)=>got(LINE[l]))).size>=3,'ตั้งชื่อได้โดยไม่พึ่งของเสี่ยง');
ok(src.early.boss>=6&&src.early.hand>=6,'สองขั้นแรกของคน/สถานที่ให้ boss และ hand ฝั่งละ 6 ชิ้นขึ้นไป '+JSON.stringify(src.early));
console.log('เข้าถึงได้ boss',src.boss,'hand',src.hand,'· ในสองขั้นแรก',JSON.stringify(src.early),'· ช่องสรุป',src.slots.map(x=>x[0]+'<'+x[1]).join(' '));
console.log('หลักฐาน boss/hand:',src.key.map(x=>x[0]+'<'+x[2]).join(' · '));if(src.miss.length)console.log('หลักฐานที่ได้ทางเสี่ยงเท่านั้น:',src.miss.join(' '));
// ---------- 11. ความลับ: พี่ธาม และคนที่สิบสองในแชต ----------
ok(!(await p.evaluate(()=>Object.keys(CASE.P).concat(CASE.PLACES.map(x=>x.id)).filter(k=>!CASE.hint.cards[k]))).length,'ไพ่ครบทุกคนทุกที่');
const x=await p.evaluate(()=>{const K=CASE,strs=[],seen=new Set(),walk=(v,path)=>{if(typeof v==='string'){strs.push([path,v]);return}if(typeof v==='function'){strs.push([path,v.toString(),1]);return}if(!v||typeof v!=='object'||seen.has(v))return;seen.add(v);for(const k in v)walk(v[k],path+'.'+k)};walk(K,'CASE');
  const help=JSON.stringify([K.hint.label,Object.values(K.hint.cards),K.gapHints,K.accuseHint,K.hintEnd,K.endHints,K.tags,K.board,K.concl,K.goal]);
  const chat=[];const s2=new Set(),w2=(v,path)=>{if(typeof v==='string'){chat.push([path,v]);return}if(typeof v==='function'){chat.push([path,v.toString()]);return}if(!v||typeof v!=='object'||s2.has(v))return;s2.add(v);for(const k in v)w2(v[k],path+'.'+k)};w2(K.chat,'chat');w2(K.arcs,'arcs');w2(K.events,'events');
  return {help:(help.match(/.{0,30}(ธาม|แสงจันทน์|"tham).{0,30}/g)||[]).filter(m=>!/ลานจันทน์/.test(m)),sus:K.suspects.includes('tham')||Object.values(K.concl).some(v=>Array.isArray(v)&&v.some(o=>o&&o.id==='tham')),
    tag:Object.entries(K.C).some(([k,c])=>/^tham/.test(k)&&(c.boss||c.hand))||K.gapHints.boss.concat(K.gapHints.hand).some(g=>g.c.some(c=>/^tham/.test(c))),
    tham:strs.filter(([k,s])=>/ธาม/.test(s)).map(([k,s,f])=>[k,s,f||0]),
    chat:chat.filter(([k,s])=>/เทิดศักดิ์|อาจารย์เทิด|(เทิด|ผู้ดูแลคนก่อน|คนดูแลคนก่อน).{0,60}(หายตัว|หายไป|เสียชีวิต|เสียแล้ว|ตาย|ศพ|ร่างที่|โต๊ะที่สิบสอง|โต๊ะสิบสอง)|(หายตัว|หายไป|เสียชีวิต|เสียแล้ว|ตาย|ศพ|โต๊ะที่สิบสองคือ(น้า|ตา|พี่|ลุง)).{0,30}(เทิด|ผู้ดูแลคนก่อน)/.test(s)).map(([k,s])=>k+': '+s.slice(0,120)),
    nchat:chat.length,emoji:strs.filter(([k,s])=>/\p{Extended_Pictographic}/u.test(s.replace(/[\u2713\u2714\u25cf\u25cb\u2605\u2606]/g,''))).map(x=>x[0])}});
ok(!x.sus&&!x.tag,'พี่ธามไม่อยู่ในรายชื่อคนร้าย ป้าย หรือคำใบ้');
ok(!x.help.length,'ข้อความช่วยเหลือเอ่ยถึงพี่ธาม '+JSON.stringify(x.help));
const lines=['case13.js','life13.js'].flatMap(f=>fs.readFileSync(__dirname+'/../'+f,'utf8').split('\n').map((t,i)=>[f+':'+(i+1),t]));
const link=lines.filter(([w,t])=>/ธาม|w:'tham'|who:'tham'/.test(t)&&/รุ่นพี่/.test(t));ok(!link.length,'บรรทัดที่มีพี่ธามกับคำว่ารุ่นพี่ '+link.map(z=>z[0]));
const where=x.tham.filter(([k])=>!/^CASE\.(P\.tham\.|T\.tham\.|N\.m2$|chat\.)/.test(k));ok(!where.length,'ชื่อพี่ธามอยู่นอกที่ของเขา (ตัวเขา บทคุย m2 ไลน์) '+where.map(z=>z[0]));
const dark=x.tham.filter(([k,s,f])=>!f&&/รุ่นพี่|โกง|ฆ่า|หลอก|ยักยอก|ซ่อน|ขู่|หนี้|ลงกลอน|ควัน|มิเตอร์/.test(s));ok(!dark.length,'ข้อความของพี่ธามมีคำเชิงร้าย '+JSON.stringify(dark.map(z=>[z[0],z[1].slice(0,100)])));
ok(x.nchat>100&&!x.chat.length,'ไลน์ไม่เอ่ยชื่อคนที่สิบสองหรือว่าผู้ดูแลคนก่อนหาย/ตาย '+x.nchat+' '+JSON.stringify(x.chat));
console.log('ข้อความที่มีพี่ธาม:',x.tham.map(z=>z[0]).join(' '));
ok(!x.emoji.length,'ไม่มีอีโมจิ '+x.emoji);
console.log('กดตัวเลือกในฉาก',np,'ครั้ง · โหลดไฟล์ไม่ได้:',[...new Set(bad404)].join(', ')||'ไม่มี');
console.log('s13:',n-bad,'passed,',bad,'failed · errors:',errs.length?errs:'none');await b.close();process.exit(bad||errs.length?1:0)})();
