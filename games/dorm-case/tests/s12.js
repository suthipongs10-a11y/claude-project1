// node tests/s12.js (SHOTS=<โฟลเดอร์> เก็บภาพ)  กลไกของตอน s12: แผ่นคำสัญญา โพสต์ตั้งเวลา กระดานเทียบคำให้การ ฉาก n6 ชื่อคลินิก ทุกบทคุย ทุกขั้นสถานที่ ทุกฉาก ทางได้ของหลักฐาน และไม่ชี้พี่ธาม
const H=require('./h11'),SH=process.env.SHOTS||'';(async()=>{const {b,p,boot,S,click,adv,errs}=await H('?nostat=1&norand=1&nomg=1',360,'s12');let n=0,bad=0;const ok=(c,t)=>{n++;if(!c){bad++;console.log('FAIL',t)}};
await boot();await adv({});const all=await p.evaluate(()=>Object.keys(CASE.C));
const TODAY=await p.evaluate(()=>JSON.stringify(__game.S.today));
const reset=(day,slot,clues,extra={})=>p.evaluate(([day,slot,clues,extra,today])=>{document.querySelector('#sheet [data-a=close]')?.click();const S=__game.S;S.day=day;S.slot=slot;S.phase='play';S.node=null;S.after='play';S.end=null;S.clues=[...clues];S.flags={...(extra.flags||{})};S.cc=extra.cc?JSON.parse(JSON.stringify(extra.cc)):{p:{},miss:0,hush:0,sel:{}};S.trust=extra.trust||60;S.heat=0;S.today=JSON.parse(today);document.querySelector('[data-tab=file]').click();document.querySelector('[data-tab=dorm]').click()},[day,slot,clues,extra,TODAY]);
const openPact=()=>click('[data-a=sheet][data-s=pact]');
const sheetText=()=>p.evaluate(()=>document.querySelector('#sheet')?.textContent||'');
const inSheet=sel=>p.locator('#sheet '+sel);
// ถามหนึ่งครั้ง: เปิดแผ่นถ้ายังไม่เปิด แล้วกดตามลำดับปุ่มจริง
const ask=async(w,part,ev,way)=>{if(!await inSheet('[data-k=who]').count())await openPact();await click(`#sheet [data-k=who][data-v=${w}]`);await click(`#sheet [data-k=part][data-v=${part}]`);await click(`#sheet [data-k=ev][data-v=${ev}]`);await click(`#sheet [data-k=way][data-v=${way}]`);await click('#sheet [data-k=ask]')};
const ANS={mild:['s1',['whistle','candleWax'],'safe','ployGone'],ohm:['s2',['shareReg','ohmFake','wetRope'],'truth','ohmFake'],tarn:['s3',['tally','gateDown','ployGone'],'safe','tarnHeard'],keng:['s4',['phoneBack','stepApp'],'friend','kengFight'],phu:['s4',['stepBlood','phuTold','shoeKnot','stepApp'],'truth','phuTold']};
const BASE=['sameLine','whistle','candleWax','shareReg','wetRope','tally','gateDown','phoneBack','stepApp','stepBlood','shoeKnot','banOrder'];
// ---------- 1. แผ่นคำสัญญา ----------
await reset(2,0,all.filter(c=>c!=='sameLine'));ok(!await p.locator('[data-s=pact]').count(),'ยังไม่มีประโยคของรุ่นต้องไม่มีแผ่นคำสัญญา');
await reset(2,0,BASE);await openPact();ok(await inSheet('.pline[data-p]').count()===4&&await inSheet('.pcard').count()===5&&await inSheet('button.pwho').count()===5,'สี่ท่อน ห้าคน');
ok((await sheetText()).includes('รอให้ มายด์ พูดก่อน'),'บอกว่าธารรอใคร');
// ถูก: ไม่เสียช่วง ได้หลักฐาน ทุกคนตามลำดับ ทุกหลักฐานที่ใช้ได้
for(const w of ['mild','ohm','tarn','keng','phu'])for(const ev of ANS[w][1]){const [part,,way,give]=ANS[w];const prev={mild:{},ohm:{},tarn:{mild:1},keng:{mild:1,tarn:1},phu:{mild:1,tarn:1,keng:1}}[w];
  await reset(3,1,[...new Set([...BASE,ev])].filter(c=>c!==give||c===ev),{cc:{p:prev,miss:0,hush:0,sel:{}}});await ask(w,part,ev,way);const s=await S();
  ok(s.cc.p[w]===1&&s.clues.includes(give)&&s.slot===1&&s.cc.miss===0,`ถามถูก ${w} ${ev} ไม่เสียช่วงและได้ ${give} (slot ${s.slot} p ${JSON.stringify(s.cc.p)})`)}
await reset(3,0,BASE);await ask('mild','s1','whistle','safe');ok((await sheetText()).includes('พูดแล้ว')||(await p.locator('#main').innerText()).includes('ทลายคำสัญญา'),'หลังถามถูกเห็นผล');
// ผิด: เสียหนึ่งช่วงและบอกเหตุตามส่วนที่ผิด
for(const [tag,a,why] of [['ลำดับ',['tarn','s3','gateDown','safe'],'คนที่เขารอให้พูดก่อน'],['ท่อน',['mild','s2','whistle','safe'],'ท่อนนี้เขาไม่ได้ถือ'],['หลักฐาน',['mild','s1','tally','safe'],'ของชิ้นนี้ไม่ขัด'],['วิธีพูด',['mild','s1','whistle','truth'],'พูดแบบนี้เขาปิดปาก']]){
  await reset(3,0,BASE);await ask(...a);const s=await S();const t=(await p.locator('#main').innerText())+(await sheetText());
  ok(s.slot===1&&s.cc.miss===1&&!s.cc.p[a[0]]&&s.last.text.includes(why)&&t.includes(why),'ผิดที่'+tag+' เสียหนึ่งช่วงและบอกเหตุ: '+(s.last&&s.last.text))}
// หมดช่วงของวันแล้วถามไม่ได้
await reset(3,0,BASE);await p.evaluate(()=>{__game.S.slot=3});await openPact();ok(await p.locator('#sheet button.pwho:not([disabled])').count()===0,'หมดช่วงแล้วเลือกคนไม่ได้');
// ผิดครบสาม: รุ่งขึ้นรุ่นเงียบ แล้วหายเอง
await reset(2,0,BASE);for(let i=0;i<3;i++){if(await p.locator('#sheet [data-a=close]').count())await click('#sheet [data-a=close]');await adv({});await ask('mild','s1','tally','safe')}
let s=await S();ok(s.cc.miss===3&&s.cc.hush===3&&s.day===2,'ผิดครบสาม ตั้งวันเงียบเป็นพรุ่งนี้ '+JSON.stringify([s.cc.miss,s.cc.hush,s.day]));ok(s.last.text.includes('ครั้งที่สาม'),'บอกว่าพรุ่งนี้จะเงียบ');
await p.evaluate(()=>document.querySelector('#sheet [data-a=close]')?.click());await adv({});s=await S();ok(s.day===3&&s.phase==='play','ข้ามไปวันที่ 3 ได้ '+s.day+s.phase);
const people=()=>p.evaluate(()=>Object.fromEntries(['nawin','phu','keng','tarn','ohm','mild','nuan'].map(w=>{const b=document.querySelector(`[data-a=talk][data-w=${w}]`);return [w,b?{off:b.disabled,t:b.closest('.person').textContent}:null]})));
await p.evaluate(()=>{__game.S.slot=1;document.querySelector('[data-tab=people]').click()});let pp=await people();
for(const w of ['nawin','phu','keng','tarn','ohm','mild'])ok(pp[w]&&pp[w].off,'วันเงียบคุยไม่ได้ '+w);ok(pp.nuan&&!pp.nuan.off,'คนนอกค่ายยังคุยได้');
ok(pp.keng.t.includes('ภูมิสั่งทั้งรุ่นให้เงียบ')&&pp.mild.t.includes('แง้มประตู'),'บอกว่าเงียบเพราะอะไร');
await click('[data-tab=dorm]');await openPact();ok((await sheetText()).includes('ถูกสั่งเงียบ')&&await p.locator('#sheet button.pwho:not([disabled])').count()===0,'แผ่นคำสัญญาบอกวันเงียบ');await click('#sheet [data-a=close]');
await p.evaluate(()=>{const S=__game.S;S.slot=3;S.phase='dusk';document.querySelector('[data-tab=dorm]').click()});await adv({});await p.evaluate(()=>{__game.S.slot=1;document.querySelector('[data-tab=people]').click()});pp=await people();
for(const w of ['nawin','phu','keng','tarn','ohm','mild'])ok(pp[w]&&!pp[w].off,'พ้นวันเงียบคุยได้ '+w);
// ภูมิถูกปล่อยไปแล้ว
await reset(6,0,BASE,{cc:{p:{mild:1,ohm:1,tarn:1},miss:0,hush:0,sel:{}}});await openPact();ok(await p.locator('#sheet [data-k=who][data-v=phu]').isDisabled()&&(await sheetText()).includes('ถามเขาไม่ได้แล้ว'),'ภูมิไปโรงพักแล้วถามไม่ได้');
await ask('keng','s4','phoneBack','friend');s=await S();ok(s.cc.p.keng===1&&s.slot===0,'ถามเก่งแทนได้');if(!await inSheet('.pline').count())await openPact();ok((await inSheet('.pline[data-p=s4]').innerText()).includes('แตกแล้ว')&&(await sheetText()).includes('แตกแล้ว 4 จาก 4'),'ท่อนที่สี่แตกครบด้วยเก่ง');
await reset(6,0,BASE,{flags:{phuStay:1},cc:{p:{mild:1,tarn:1,keng:1},miss:0,hush:0,sel:{}}});await openPact();ok(!await p.locator('#sheet [data-k=who][data-v=phu]').isDisabled(),'ตอบฉากแล้วภูมิยังอยู่ ถามได้');
for(const [i,w] of [[0,true],[1,true],[2,false]]){await reset(5,0,all);await p.evaluate(()=>{const S=__game.S;S.node='n5';S.phase='node';document.querySelector('[data-tab=dorm]').click()});await click(`[data-a=pick][data-i="${i}"]`);s=await S();ok(!!s.flags.phuStay===w,'n5 ทาง '+i+' phuStay '+w)}
// เซฟแล้วโหลดใหม่
await reset(3,0,BASE);await ask('mild','s1','whistle','safe');await p.evaluate(()=>document.querySelector('#sheet [data-a=close]')?.click());await ask('ohm','s1','wetRope','truth');
const before=(await S()).cc;await p.reload();await p.waitForFunction(()=>window.__game&&CASE.id==='s12'&&CASE.C);s=await S();ok(s.cc.p.mild===1&&s.cc.miss===1&&before.miss===1,'บันทึกแล้วโหลดใหม่ยังอยู่ '+JSON.stringify(s.cc));
// พอดีจอ
for(const w of [320,360,420]){await reset(3,0,all,{cc:{p:{mild:1},miss:2,hush:0,sel:{}}});await p.setViewportSize({width:w,height:760});await openPact();await click('#sheet [data-k=who][data-v=tarn]');
  const d=await p.evaluate(()=>{const x=document.querySelector('.sheetbox'),bs=[...document.querySelectorAll('#sheet button')].filter(b=>b.offsetParent&&b.dataset.a!=='close');return [x.scrollWidth-x.clientWidth,document.documentElement.scrollWidth-innerWidth,Math.round(Math.min(...bs.map(b=>b.getBoundingClientRect().height))),bs.filter(b=>b.getBoundingClientRect().height<44).map(b=>b.textContent.slice(0,20))]});
  ok(d[0]<=0&&d[1]<=0&&!d[3].length,w+' แผ่นคำสัญญาพอดีจอ ปุ่มสูงพอ '+JSON.stringify(d));if(SH)await p.screenshot({path:`${SH}/s12_pact_${w}.png`})}
await p.setViewportSize({width:360,height:760});
// ---------- 2. กระดานเทียบคำให้การ ----------
const bo=async()=>{await click('[data-tab=file]');await click('[data-a=sheet][data-s=board]')};
await reset(4,0,[]);await click('[data-tab=file]');ok(!await p.locator('[data-s=board]').count(),'ไม่มีคำให้การต้องไม่มีกระดาน');
const lies=await p.evaluate(()=>CASE.board.lies);
for(const L of lies)for(const c of [].concat(L.clue)){await reset(4,0,all);await p.evaluate(()=>{__game.S.brd=[]});await bo();await click(`#sheet [data-a=bcell][data-w=${L.who}][data-t="${L.at}"]`);await click(`#sheet [data-a=bopt][data-c=${c}]`);const s=await S();ok(s.brd.includes(L.id),'กระดานหักล้าง '+L.id+' ด้วย '+c)}
const cells=await p.evaluate(()=>{const out=[];for(const w in CASE.board.rows)for(const t in CASE.board.rows[w].cells)if(!CASE.board.lies.some(l=>l.who===w&&l.at===t))out.push([w,t]);return out});
ok(cells.length>0,'มีช่องที่จริง');
for(const [w,t] of cells){await reset(4,0,all);await p.evaluate(()=>{__game.S.brd=[]});await bo();const c=p.locator(`#sheet [data-a=bcell][data-w=${w}][data-t="${t}"]`);if(await c.isDisabled()){ok(false,'ช่องจริงกดไม่ได้ '+w+t);continue}await c.click();await click('#sheet [data-a=bopt]');const s=await S();ok(s.slot===1&&!s.brd.length,'ช่องที่จริงเสียหนึ่งช่วง '+w+' '+t)}
for(const w of [320,360,420]){await reset(4,0,all);await p.setViewportSize({width:w,height:760});await bo();const d=await p.evaluate(()=>{const x=document.querySelector('.sheetbox'),r=[...document.querySelectorAll('#sheet .bc')].map(b=>b.getBoundingClientRect());return [x.scrollWidth-x.clientWidth,Math.round(Math.min(...r.map(z=>z.width))),Math.round(Math.min(...r.map(z=>z.height)))]});console.log('กระดาน',w,'ล้น/ช่องแคบสุด/ช่องเตี้ยสุด',d.join('/'));ok(d[0]<=0&&d[1]>=60,w+' กระดานพอดีจอ '+d);if(SH)await p.screenshot({path:`${SH}/s12_board_${w}.png`})}
await p.setViewportSize({width:360,height:760});await p.evaluate(()=>{__game.S.brd=[]});
// ---------- 3. โพสต์ตั้งเวลา ----------
const post=()=>p.locator('[data-a=act][data-id=post]'),unpost=()=>p.locator('[data-a=act][data-id=unpost]');
await reset(3,0,['sameLine']);ok(!await post().count()||await post().isDisabled(),'ยังไม่มีเรื่องเดินฝาย โพสต์ไม่ได้');
for(const c of ['banOrder','candleWax','wetRope','whistle']){await reset(3,0,[c]);ok(await post().count()===1&&!await post().isDisabled(),'ถือ '+c+' แล้วมีปุ่มโพสต์')}
await post().click();s=await S();ok(s.flags.leaked&&s.slot===0&&s.phase==='play','ตั้งเวลาไม่ใช้ช่วง');await unpost().click();s=await S();ok(!s.flags.leaked,'ยกเลิกได้');
await reset(3,2,['whistle'],{flags:{leaked:1}});await p.evaluate(()=>{const S=__game.S;S.slot=3;S.phase='dusk';document.querySelector('[data-tab=dorm]').click()});await click('[data-a=kx][data-k=unleak]');s=await S();ok(!s.flags.leaked&&s.phase==='dusk','ยกเลิกได้ถึงก่อนปิดไฟ');
await adv({});s=await S();ok(!s.end&&s.day===4,'ยกเลิกแล้วคดีไม่จบ '+JSON.stringify(s.end));
await reset(3,0,['whistle']);await post().click();await p.evaluate(()=>{const S=__game.S;S.slot=3;S.phase='dusk';document.querySelector('[data-tab=dorm]').click()});await adv({});s=await S();ok(s.end&&s.end.id==='viral','ไม่ยกเลิกแล้วคดีจบ viral '+JSON.stringify(s.end));
await boot();await adv({});await reset(7,0,['whistle']);ok(!await post().count()||await post().isDisabled(),'วันสุดท้ายโพสต์ไม่ได้');
await reset(3,0,all);await p.evaluate(()=>{const S=__game.S;S.node='m3';S.phase='node';document.querySelector('[data-tab=dorm]').click()});await click('[data-a=pick][data-i="3"]');s=await S();ok(s.flags.leaked,'ฉาก m3 เลือกโพสต์ได้');
await reset(3,0,[]);await p.evaluate(()=>{const S=__game.S;S.node='m3';S.phase='node';document.querySelector('[data-tab=dorm]').click()});ok(await p.locator('[data-a=pick][data-i="3"]').isDisabled(),'ฉาก m3 ยังโพสต์ไม่ได้เมื่อไม่มีเรื่องเดินฝาย');
// ---------- 4. ฉาก n6 สองแบบ และผลของเตียงสี่แบบ ----------
const T0={boss:'nawin',at:'clinic',by:'truck',ext:'dan',why:'paper'},FULL={p:{mild:1,ohm:1,tarn:1,keng:1},miss:0,hush:0,sel:{}};
const n6=async flags=>{await boot();await adv({});await reset(6,2,all,{flags,cc:FULL});await p.evaluate(()=>{const S=__game.S;S.node='n6';S.phase='node';S.after='sleep';document.querySelector('[data-tab=dorm]').click()});return p.locator('#main').innerText()};
let t=await n6({phuStay:1});ok(t.includes('ไฟบนสันฝาย')&&!t.includes('เตียงสาม')&&!t.includes('คลินิก')&&await p.locator('[data-a=pick]').count()===3,'ยังไม่เคยไปคลินิก: ฉากสันฝาย สามทาง');
for(let i=0;i<3;i++){await n6({phuStay:1});await click(`[data-a=pick][data-i="${i}"]`);s=await S();ok(!s.flags.bed,'ฉากสันฝายไม่ตั้งคนเฝ้าเตียง '+i)}
for(const [i,bed,end] of [[0,'nuan','best'],[1,'im','best'],[2,'dan','moved'],[3,'wait','moved']]){t=await n6({phuStay:1,beenClinic:1});ok(t.includes('เตียงสามคืนนี้')&&await p.locator('[data-a=pick]').count()===4,'เคยไปคลินิก: สี่ทาง');
  await click(`[data-a=pick][data-i="${i}"]`);s=await S();ok(s.flags.bed===bed,'ทาง '+i+' ตั้ง bed='+bed+' ได้ '+s.flags.bed);
  await adv({});s=await S();ok(s.day===7,'ไปวันที่ 7 '+s.day);await p.evaluate(f=>__fill(f),T0);await p.evaluate(()=>__submit());await adv({f1:0,f2:0,f3:0,f4:0});s=await S();ok(s.end&&s.end.id===end,`bed ${bed} → ${end} ได้ ${s.end&&s.end.id}`)}
// ---------- 5. ชื่อคลินิกไม่เผยก่อนมี fuelSlip หรือ insCard ----------
await boot();await adv({});
const NAME='คลินิก กม. 41';
for(const [clues,shown] of [[[],false],[['shoe','sameLine','gateDown','tireMud','stepApp','danDebt'],false],[['fuelSlip'],true],[['insCard'],true]]){
  await reset(3,0,clues);const body=await p.evaluate(async()=>{let out='';for(const k of ['dorm','people','file']){document.querySelector(`[data-tab=${k}]`).click();out+=document.querySelector('#main').textContent}document.querySelector('[data-tab=dorm]').click();return out});
  ok(body.includes(NAME)===shown,'ชื่อคลินิกกับหลักฐาน ['+clues+'] ต้อง'+(shown?'เห็น':'ไม่เห็น'))}
await reset(3,0,[]);ok(await p.evaluate(()=>document.querySelector('[data-a=ins][data-id=clinic]')?.disabled!==false),'ยังไม่มีใบเสร็จหรือใบเคลม ตรวจคลินิกไม่ได้');
await reset(3,0,['fuelSlip']);await click('[data-a=ins][data-id=clinic]');s=await S();ok(s.flags.beenClinic&&s.clues.includes('ploySeen'),'ตรวจคลินิกแล้วตั้ง beenClinic');
// ---------- 6. ทุกบทคุย ทุกขั้นสถานที่ ทุกฉาก กดได้ไม่ error ----------
const TT=await p.evaluate(()=>Object.fromEntries(Object.entries(CASE.T).map(([k,v])=>[k,v.length])));
for(const w in TT)for(let i=0;i<TT[w];i++)for(const k of ['g','p']){const e0=errs.length;await reset(5,0,all,{flags:{phuStay:1},cc:{p:{mild:1,ohm:1,tarn:1,keng:1,phu:1},miss:0,hush:0,sel:{}}});
  const r=await p.evaluate(([w,i,k])=>{const S=__game.S,P=CASE.P[w];S.trust=70;S.talk[w]=i;S.pw={...S.pw,threat:{}};const st=CASE.T[w][i];if(!st[k])return 'skip';if(st.cond&&!st.cond(S))S.cc={p:{},miss:0,hush:0,sel:{}};if(st.cond&&!st.cond(S))return 'เงื่อนไขของขั้นไม่เป็นจริงทั้งสองสถานะ';S.slot=[0,1,2].find(x=>!P.avail||P.avail({...S,slot:x}));document.querySelector('[data-tab=people]').click();const bt=document.querySelector(`[data-a=talk][data-w=${w}]`);if(!bt||bt.disabled)return 'ไม่มีปุ่มคุย';bt.click();const say=typeof st.say==='function'?st.say(S):st.say;if(!document.body.textContent.includes(say.slice(0,30)))return 'ไม่เห็นบท';const g=document.querySelector(`[data-a=ans][data-k=${k}]`);if(!g||g.disabled)return 'ตอบไม่ได้';g.click();return ''},[w,i,k]);
  ok(r===''||r==='skip',w+' ขั้น '+i+' '+k+' '+r);ok(errs.length===e0,w+' ขั้น '+i+' '+k+' error '+errs.slice(e0))}
const pl=await p.evaluate(()=>CASE.PLACES.map(x=>[x.id,x.steps.length]));
for(const [id,k] of pl){await reset(3,0,[]);await p.evaluate(()=>{__game.S.place={}});for(let i=0;i<k;i++){const r=await p.evaluate(([id,i])=>{const S=__game.S,st=CASE.PLACES.find(x=>x.id===id).steps[i];S.day=3;S.slot=0;S.phase='play';S.node=null;[].concat(st.need||[]).slice(0,1).forEach(c=>S.clues.includes(c)||S.clues.push(c));document.querySelector('[data-tab=people]').click();document.querySelector('[data-tab=dorm]').click();const bt=document.querySelector(`[data-a=ins][data-id=${id}]`);if(!bt||bt.disabled)return 'กดไม่ได้';bt.click();const c=[].concat((Array.isArray(st)?st:st.r)[0]);return c.every(x=>__game.S.clues.includes(x))?'':'ไม่ได้หลักฐาน '+c},[id,i]);ok(!r,id+' ขั้น '+i+' '+r)}}
const nodes=await p.evaluate(all=>{const out=[];const S=__game.S;for(const k of [...new Set([...Object.keys(CASE.N),...__game.evIds()])]){S.clues=all;S.flags={beenClinic:1};S.cc={p:{},miss:0,hush:0,sel:{}};S.phase='node';S.node=k;S.day=5;__game.render();out.push([k,document.querySelectorAll('#main [data-a=pick]').length])}return out},all);
ok(nodes.length>=17,'ฉากมีครบ '+nodes.length);let picks=0;
for(const [k,c] of nodes){ok(c>0,k+' ไม่มีปุ่มเลือก');for(const clinic of k==='n6'?[0,1]:[1])for(let i=0;i<(k==='n6'&&!clinic?3:c);i++){const e0=errs.length;
  const r=await p.evaluate(([k,i,all,clinic])=>{const S=__game.S;S.clues=[...all];S.flags=clinic?{beenClinic:1}:{};S.cc={p:{mild:1,ohm:1,tarn:1,keng:1},miss:0,hush:0,sel:{}};S.phase='node';S.node=k;S.after='play';S.end=null;S.day=5;S.slot=0;S.money=3000;S.trust=60;S.sub={boss:'nawin',at:'clinic',by:'truck',ext:'dan',why:'paper',n:5};__game.render();const b=document.querySelector(`#main [data-a=pick][data-i="${i}"]`);if(!b)return 'ไม่มีปุ่ม';if(b.disabled)return '';b.click();return /undefined|NaN|\[object/.test(document.querySelector('#main').textContent)?'มี undefined':''},[k,i,all,clinic]);picks++;ok(!r&&errs.length===e0,'ฉาก '+k+' ทาง '+i+' '+r+' '+errs.slice(e0))}}
// ---------- 7. ทางได้ของหลักฐาน boss และ hand โดยไม่พึ่งการกดดัน จับโกหก ค้นห้อง หรือเหตุสุ่ม ----------
const src=await p.evaluate(all=>{const K=CASE,have=new Set(),how={},add=(c,via)=>[].concat(c||[]).forEach(x=>{if(!have.has(x)){have.add(x);how[x]=via;ch=true}});let ch=true;
  const EV=new Set(__game.evIds()),FULL={mild:1,ohm:1,tarn:1,keng:1};
  const nodeList=Object.keys(K.N).filter(k=>!EV.has(k));
  while(ch){ch=false;const H=c=>have.has(c),any=a=>![].concat(a||[]).length||[].concat(a).some(H);
    for(const w in K.T){for(let i=0;i<K.T[w].length;i++){const st=K.T[w][i];if(!any(st.need))break;if(st.g&&st.g[2])add(st.g[2].clue,'คุย '+w+' ขั้น '+i)}}
    for(const pl of K.PLACES){for(let i=0;i<pl.steps.length;i++){const st=pl.steps[i];if(!any(st.need))break;add((Array.isArray(st)?st:st.r)[0],'ตรวจ '+pl.id+' ขั้น '+i)}}
    for(const k of nodeList)for(const f of [{},{beenClinic:1}]){try{const x=K.N[k]({...__game.S,clues:[...have],flags:{...f},cc:{p:{},miss:0,hush:0,sel:{}},sub:{n:5}});x.choices.forEach(c=>{if(c.r&&c.r[1])add(c.r[1].clue,'ฉาก '+k)})}catch(e){}}
    if(H('sameLine')){const P={mild:['whistle','candleWax'],ohm:['shareReg','ohmFake','wetRope'],tarn:['tally','gateDown','ployGone'],keng:['phoneBack','stepApp'],phu:['stepBlood','phuTold','shoeKnot','stepApp']},G={mild:'ployGone',ohm:'ohmFake',tarn:'tarnHeard',keng:'kengFight',phu:'phuTold'},need={tarn:'mild',keng:'tarn',phu:'keng'},done=new Set();
      for(const w of ['mild','ohm','tarn','keng','phu'])if(P[w].some(H)&&(!need[w]||done.has(need[w]))){done.add(w);add(G[w],'คำสัญญา '+w)}}}
  const key=Object.keys(K.C).filter(c=>K.C[c].boss||K.C[c].hand);return {key:key.map(c=>[c,K.C[c].boss?'boss':'hand',how[c]||'']),miss:Object.keys(K.C).filter(c=>!have.has(c))}},all);
for(const [c,side,via] of src.key)ok(!!via,'หลักฐาน '+side+' '+c+' ไม่มีทางได้ที่ไม่พึ่งการกดดัน');
console.log('หลักฐาน boss/hand:',src.key.map(x=>x[0]+'<'+x[2]).join(' · '));if(src.miss.length)console.log('หลักฐานที่ได้ทางเสี่ยงเท่านั้น (ไม่ใช่ boss/hand ก็ไม่นับพลาด):',src.miss.join(' '));
// ---------- 8. ไพ่ครบ และไม่มีอะไรชี้พี่ธาม ----------
ok(!(await p.evaluate(()=>Object.keys(CASE.P).concat(CASE.PLACES.map(x=>x.id)).filter(k=>!CASE.hint.cards[k]))).length,'ไพ่ครบทุกคนทุกที่');
const x=await p.evaluate(()=>{const K=CASE,cards=Object.values(K.hint.cards),txt=JSON.stringify([K.hint.label,cards,K.gapHints,K.accuseHint,K.hintEnd,K.endHints,K.tags,K.suspects,K.board,K.concl]);
  const strs=[],seen=new Set(),walk=(v,path)=>{if(typeof v==='string'){strs.push([path,v]);return}if(typeof v==='function'){strs.push([path,v.toString()]);return}if(!v||typeof v!=='object'||seen.has(v))return;seen.add(v);for(const k in v)walk(v[k],path+'.'+k)};walk(K,'CASE');
  return {name:(txt.match(/.{0,30}(ธาม|แสงจันทน์|tham").{0,30}/g)||[]).filter(m=>!/ลานจันทน์/.test(m)),sus:K.suspects.includes('tham')||Object.values(K.concl).some(v=>Array.isArray(v)&&v.some(o=>o&&o.id==='tham')),
    tag:Object.entries(K.C).some(([k,c])=>/^tham/.test(k)&&(c.boss||c.hand)),gap:K.gapHints.boss.concat(K.gapHints.hand).some(g=>g.c.some(c=>/^tham/.test(c))),
    link:strs.filter(([k,s])=>/ธาม|พี่ธาม/.test(s)&&/รุ่นพี่|แพ้/.test(s)).map(([k,s])=>k+': '+(s.match(/.{0,40}(รุ่นพี่|แพ้).{0,40}/)||[''])[0]),
    card:K.hint.cards.tham,emoji:strs.filter(([k,s])=>/\p{Extended_Pictographic}/u.test(s.replace(/[\u2713\u2714\u25cf\u25cb\u2605\u2606]/g,''))).map(x=>x[0])}});
ok(!x.sus&&!x.tag&&!x.gap,'พี่ธามไม่อยู่ในรายชื่อ ป้าย หรือคำใบ้ '+JSON.stringify([x.sus,x.tag,x.gap]));
// ไพ่ของเขาต้องมี (ไพ่ครบทุกคน) แต่ห้ามมีชื่อหรือโยงเบอร์ รุ่นพี่ / แพ้ยา / โทรศัพท์
ok(x.card&&!/ธาม|รุ่นพี่|แพ้|โทร|ทุน/.test(x.card),'ไพ่พี่ธามไม่ชี้ตัว '+x.card);
ok(!x.name.length,'ข้อความช่วยเหลือเอ่ยถึงพี่ธาม '+JSON.stringify(x.name));
// ข้อความที่ออกแบบให้หลุดเอง (พี่ธามมาช่วยค้นหา) นับแยก: ต้องมีได้เฉพาะหลักฐาน thamKind กับฉากแจกข้าว (m2)
const extra=x.link.filter(s=>!/^CASE\.(C\.thamKind|N\.m2)\b/.test(s));ok(!extra.length,'ข้อความโยงพี่ธามกับรุ่นพี่หรือแพ้ยา '+extra.join(' | '));console.log('จุดที่ชื่อพี่ธามอยู่ร่วมกับคำว่าแพ้/รุ่นพี่:',x.link.map(s=>s.split(':')[0]).join(' ')||'ไม่มี');
ok(!x.emoji.length,'ไม่มีอีโมจิ '+x.emoji);
console.log('กดตัวเลือกในฉาก',picks,'ครั้ง');
console.log('s12:',n-bad,'passed,',bad,'failed · errors:',errs.length?errs:'none');await b.close();process.exit(bad||errs.length?1:0)})();
