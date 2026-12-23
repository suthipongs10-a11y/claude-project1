// node tests/s15.js (SHOTS=<โฟลเดอร์> เก็บภาพ)  กลไกของตอน s15: แผ่นไล่เวลาโพสต์ (S.cc) โพสต์เช้า 06:00 กับการนับ kept ที่ล็อกตามวัน ฉากกลางคืนทุกทางเลือก มินิเกม จับโกหก กระดาน ทุกบทคุยและสถานที่ เซฟเก่า และขนาดจอ
const H=require('./h11'),SH=process.env.SHOTS||'';let n=0,bad=0;const ok=(c,t)=>{n++;if(!c){bad++;console.log('FAIL',t)}};
(async()=>{const {b,p,boot,S,click,adv,errs}=await H('?nostat=1&norand=1&nomg=1',360,'s15');
const bad404=[];p.on('requestfailed',r=>bad404.push(r.url().replace(/.*\/ep5\//,'')));p.on('console',m=>{if(m.type()==='error')bad404.push('console: '+m.text().slice(0,120))});
await boot();await adv({});const all=await p.evaluate(()=>Object.keys(CASE.C));
const TODAY=await p.evaluate(()=>JSON.stringify(__game.S.today));
const reset=(day,slot,clues,extra={})=>p.evaluate(([day,slot,clues,extra,today])=>{document.querySelector('#sheet [data-a=close]')?.click();const S=__game.S;S.day=day;S.slot=slot;S.phase='play';S.node=null;S.after='play';S.end=null;S.sub=null;S.acc=null;S.concl={boss:null};S.place={...(extra.place||{})};S.talk={...(extra.talk||{})};S.clues=[...clues];S.flags={...(extra.flags||{})};S.cc=extra.cc?JSON.parse(JSON.stringify(extra.cc)):{put:{},sel:{},hand:0,miss:0,done:0};S.trust=extra.trust==null?60:extra.trust;S.heat=0;S.money=3000;S.broke=[];S.brd=[];S.today=JSON.parse(today);document.querySelector('[data-tab=file]').click();document.querySelector('[data-tab=dorm]').click()},[day,slot,clues,extra,TODAY]);
const openPosts=()=>click('[data-a=sheet][data-s=posts]');
const closeSheet=()=>p.evaluate(()=>document.querySelector('#sheet [data-a=close]')?.click());
const sheetText=()=>p.evaluate(()=>document.querySelector('#sheet')?.textContent||'');
const ensure=async()=>{if(!await p.locator('#sheet [data-a=kx]').count())await openPosts()};
const place=async(id,m,ev)=>{await ensure();await click(`#sheet [data-k=post][data-v=${id}]`);await click(`#sheet [data-k=mode][data-v=${m}]`);await click(`#sheet [data-k=ev][data-v=${ev}]`);await click('#sheet [data-k=put]')};
const REC={lib:['live',['libPost']],pin:['live',['pinPost']],bug:['back',['shotMild','ledShot','firstCmt']],stair:['back',['shotMild','firstCmt','noNoti']],gone:['sched',['draftList']],mon:['sched',['draftList']],sold:['live',['loginPhone']]};
const PCL=['libPost','pinPost','shotMild','ledShot','firstCmt','noNoti','draftList','loginPhone','gonePost','emStyle'];
const PUT=Object.fromEntries(Object.entries(REC).map(([k,v])=>[k,{m:v[0],c:v[1][0]}]));
const PUT0={put:PUT,sel:{},hand:0,miss:0,done:0};
// ---------- 1. แผ่นไล่โพสต์ ----------
await reset(3,0,[]);ok(!await p.locator('[data-s=posts]').count(),'ไม่มีหลักฐานเพจ ต้องไม่มีแผ่น');
await reset(3,0,['gonePost']);ok(!await p.locator('[data-s=posts]').count(),'ชิ้นเดียวยังไม่มีแผ่น');
await reset(2,0,['gonePost','draftList']);ok(await p.locator('[data-s=posts]').count()===1,'สองชิ้นมีแผ่น');await openPosts();
ok(await p.locator('#sheet .pcard').count()===6&&(await sheetText()).includes('เพจอาจโพสต์อีก'),'ก่อนวันที่ 3 มีหกการ์ด (ยังไม่มีคืนอังคาร)');
await reset(3,0,['gonePost','draftList']);await openPosts();ok(await p.locator('#sheet .pcard').count()===7,'วันที่ 3 มีเจ็ดการ์ด');
// ถูกทุกทาง: ไม่เสียช่วง
for(const id in REC)for(const ev of REC[id][1]){await reset(3,1,PCL);await place(id,REC[id][0],ev);const s=await S();ok(s.cc.put[id]&&s.cc.put[id].c===ev&&s.slot===1&&s.cc.miss===0&&s.trust===61,`วางถูก ${id} ${ev} ไม่เสียช่วง ไว้ใจ +1 (${s.slot} ${s.cc.miss} ${s.trust})`)}
// ผิด: เสียหนึ่งช่วง บอกเหตุ
for(const [tag,a,why] of [['วิธี',['bug','live','shotMild'],'วิธีขึ้นไม่ตรง'],['ของโพสต์อื่น',['gone','sched','libPost'],'พูดถึงโพสต์อื่น'],['ของไม่เกี่ยว',['gone','sched','gonePost'],'ไม่ได้บอกว่าโพสต์ไหนขึ้นยังไง']]){
  await reset(3,0,PCL);await place(...a);const s=await S(),t=(await p.locator('#main').innerText())+await sheetText();ok(s.slot===1&&s.cc.miss===1&&!s.cc.put[a[0]]&&s.last.text.includes(why)&&t.includes(why),'ผิดที่'+tag+' เสียหนึ่งช่วงและบอกเหตุ: '+JSON.stringify([s.slot,s.cc.miss,s.last&&s.last.text]))}
await reset(3,2,PCL);await place('gone','live','draftList');let s=await S();ok(s.phase==='dusk'||s.slot===3,'ผิดตอนค่ำแล้วเข้าตอนเย็น '+s.phase+s.slot);
await reset(3,0,PCL);await p.evaluate(()=>{__game.S.slot=3});await openPosts();ok(await p.locator('#sheet [data-a=kx]:not([disabled])').count()===0&&(await sheetText()).includes('อ่านได้อย่างเดียว'),'หมดช่วงแล้วอ่านได้อย่างเดียว');
// ---------- 2. ขั้นมือใคร ----------
const hands=async three=>{await ensure();for(const k of three)await click(`#sheet [data-k=hand][data-v=${k}]`);await click('#sheet [data-k=hands]')};
for(const [three,num] of [[['bug','stair','gone'],1],[['bug','gone','mon'],2],[['lib','pin','mon'],3]]){await reset(3,0,PCL,{cc:PUT0});await hands(three);const s=await S(),t=s.last.text;ok(s.slot===1&&s.cc.miss===1&&!s.cc.done&&t.includes('ผิด '+num+' ใบ'),'เลือกมือผิด '+num+' ใบ '+JSON.stringify([s.slot,s.cc.miss,t]))}
await reset(3,0,PCL,{cc:PUT0});await openPosts();ok(await p.locator('#sheet [data-k=hands][disabled]').count()===1,'ยังเลือกไม่ครบสามยืนยันไม่ได้');
await hands(['bug','stair','sold']);s=await S();let t=await sheetText();ok(s.cc.done===1&&s.slot===0&&s.trust===63&&t.includes('สองโพสต์แรกช่วยคนคนเดียวกัน'),'เลือกมือถูก ไม่เสียช่วง ไว้ใจ +3 '+JSON.stringify([s.cc.done,s.slot,s.trust]));
await closeSheet();await openPosts();t=await sheetText();ok(t.split('สองโพสต์แรกช่วยคนคนเดียวกัน').length===2,'ประโยคสรุปขึ้นครั้งเดียว');ok((t.match(/ไม่ใช่มือเอม/g)||[]).length===3&&await p.locator('#sheet [data-a=kx]').count()===0,'ทวนได้ สามใบไม่ใช่มือเอม ไม่มีปุ่มแก้');
// ---------- 3. เซฟกลางแผ่น โหลดใหม่ และเซฟเก่าที่ไม่มี cc ----------
await boot();await adv({});await reset(3,0,PCL);await place('gone','sched','draftList');await click('#sheet [data-k=post][data-v=bug]');await click('#sheet [data-k=mode][data-v=back]');
await p.reload();s=await S();ok(s.cc&&s.cc.put.gone&&s.cc.put.gone.c==='draftList','โหลดใหม่แล้วยังอยู่ '+JSON.stringify(s.cc));await p.evaluate(()=>document.querySelector('[data-tab=dorm]').click());await place('mon','sched','draftList');ok((await S()).cc.put.mon,'วางต่อหลังโหลดได้');
await reset(4,0,PCL,{flags:{kept:2}});await p.evaluate(()=>{delete __game.S.cc;localStorage.setItem(CASE.save,JSON.stringify(__game.S))});await p.reload();s=await S();ok(!s.cc||!s.cc.done,'เซฟเก่าไม่มี cc โหลดได้');
await p.evaluate(()=>document.querySelector('[data-tab=dorm]').click());await place('lib','live','libPost');s=await S();ok(s.cc.put.lib&&s.cc.miss===0,'เซฟเก่าไม่มี cc ใช้แผ่นได้');
await reset(5,0,all,{flags:{keep:'im',kept:3}});await p.evaluate(()=>{delete __game.S.cc});await p.evaluate(()=>{__fill({boss:'kong',how:'manual',post:'back',src:'typist',why:'sched'});__submit()});await adv({});s=await S();ok(s.end&&s.end.id==='found','เซฟไม่มี cc ยื่นได้ ได้ found '+JSON.stringify(s.end));
// ---------- 4. โพสต์เช้า 06:00 ทุกวันจากการเล่นจริง ----------
await boot();await adv({m1c:2});s=await S();ok(s.day===1&&(s.flags.kept||0)===0,'เช้าจันทร์เลือกไม่กัน kept 0');
for(let d=2;d<=7;d++){await p.evaluate(()=>{const S=__game.S;S.slot=3;S.phase='dusk';S.trust=70;S.heat=0;document.querySelector('[data-tab=dorm]').click()});
  for(let i=0;i<20;i++){s=await S();if(s.phase==='node'&&s.node==='m'+d)break;if(s.phase==='dusk')await click('[data-a=dusk]');else if(s.phase==='chat')await p.evaluate(()=>__chat('mediate'));else if(s.phase==='sleep')await click('[data-a=sleep]');else if(s.phase==='node')await p.locator(`[data-a=pick][data-i="${s.node==='n4'||s.node==='n6'?1:0}"]`).click();else break}
  s=await S();const t=await p.locator('#main').innerText();ok(s.day===d&&s.node==='m'+d&&t.includes('06:00')&&t.includes('เพจลานจันทน์รู้ก่อน'),'โพสต์เช้าวันที่ '+d+' '+s.day+' '+s.node);await adv({['m'+d]:0})}
// ---------- 5. นับ kept ----------
const forced=async(node,i,after,extra={})=>{await reset(extra.day||3,0,extra.clues||[],extra);await p.evaluate(([node,after])=>{const S=__game.S;S.node=node;S.phase='node';S.after=after;__game.render()},[node,after]);await click(`[data-a=pick][data-i="${i}"]`);return S()};
const KEEP={m1c:[1,1,0],m2:[1,1,0],m3:[1,1,0],m4:[1,1,0],m5:[1,0,0,0],m6:[1,1,0],m7:[0,0,0]};
for(const m in KEEP)for(let i=0;i<KEEP[m].length;i++){const z=await forced(m,i,'play');ok((z.flags.kept||0)===KEEP[m][i],`${m} ข้อ ${i} kept ควรเป็น ${KEEP[m][i]} ได้ ${z.flags.kept||0}`);
  if(m==='m2')ok(z.clues.includes('thamType'),'m2 ข้อ '+i+' ได้ thamType');if(m==='m4')ok(!!z.flags.lamp===(i===1),'m4 ข้อ '+i+' lamp');if(m==='m5')ok(!!z.flags.boxSeen===(i<3),'m5 ข้อ '+i+' boxSeen')}
ok(await p.evaluate(()=>Object.keys(CASE.morning).join())==='2,3,4,5,6,7','มีโพสต์เช้าทุกวันตั้งแต่วันที่ 2');
// ---------- 6. ฉากกลางคืนและคืนวันอาทิตย์ทุกทางเลือก ----------
for(const [node,i] of [['m1',0],['m1',1],['m1',2]]){const z=await forced(node,i,'play',{day:1});ok(z.clues.includes('gonePost')&&z.node==='m1b','m1 '+i+' ได้โพสต์แล้วต่อ m1b')}
for(let i=0;i<3;i++){const z=await forced('m1b',i,'play',{day:1});ok(z.node==='m1c'&&z.clues.includes('noBrake')===(i===1),'m1b '+i)}
const N={n1:[{c:'castSign'},{money:-500},{}],n2:[{f:'mewSafe'},{f:'mewSafe'},{c:'mewSold'}],n3:[{c:'ringTwo',nx:'n3b'},{},{c:'ringTwo',nx:'n3b'}],n3b:[{},{}],n5:[{c:'liveTok'},{},{c:'liveTok'},{}]};
for(const node in N)for(let i=0;i<N[node].length;i++){const w=N[node][i],z=await forced(node,i,'sleep');const bad1=[];
  if(w.c&&!z.clues.includes(w.c))bad1.push('ไม่ได้ '+w.c);if(!w.c&&z.clues.length)bad1.push('ได้เกิน '+z.clues);if(w.f&&!z.flags[w.f])bad1.push('ไม่มีธง '+w.f);if(!w.f&&z.flags.mewSafe)bad1.push('มี mewSafe');if(w.money&&z.money!==3000+w.money)bad1.push('เงิน '+z.money);
  if(w.nx?z.node!==w.nx:z.phase!=='sleep')bad1.push('ต่อผิด '+z.phase+' '+z.node);ok(!bad1.length,node+' '+i+' '+bad1)}
{let z=await forced('n4',0,'sleep');ok(z.end&&z.end.id==='track','n4 คนเดียวไม่มีไฟ = track');z=await forced('n4',0,'sleep',{flags:{lamp:1}});ok(!z.end&&z.phase==='sleep','n4 คนเดียวมีไฟ รอด');
 z=await forced('n4',1,'sleep');ok(z.flags.lamp===1&&z.phase==='sleep','n4 ไปกับลุง ได้ lamp');for(const i of [2,3]){z=await forced('n4',i,'sleep');ok(!z.end&&!z.flags.lamp&&z.phase==='sleep','n4 '+i)}
 z=await forced('n6',0,'sleep');ok(z.end&&z.end.id==='deal'&&z.flags.deal===1,'n6 เซ็น = deal');for(const i of [1,2]){z=await forced('n6',i,'sleep');ok(!z.end&&z.node==='n6b','n6 '+i+' ต่อ n6b')}
 for(const [i,k] of [[0,'im'],[1,'self'],[2,'peem']]){z=await forced('n6b',i,'sleep');ok(z.flags.keep===k&&z.phase==='sleep','n6b '+i+' keep '+z.flags.keep)}}
// ---------- 7. ฉากปิด f1-f4 ----------
const fin=async(extra,picks)=>{await reset(7,0,extra.clues||all,extra);await p.evaluate(()=>{__fill({boss:'kong',how:'manual',post:'back',src:'typist',why:'sched'});__submit()});const seen=[];
  for(let i=0;i<10;i++){const z=await S();if(z.phase!=='node')break;seen.push(z.node);await click(`[data-a=pick][data-i="${picks[z.node]??0}"]`)}return [await S(),seen]};
{let [z,seen]=await fin({flags:{keep:'im',kept:4},cc:{...PUT0,done:1}},{});ok(z.end&&z.end.id==='best'&&seen.join()==='f1,f2,f3,f4','f1 ถึง f4 '+seen+' '+JSON.stringify(z.end));ok(!z.flags.askBag,'ไม่ถามถุง');
 [z,seen]=await fin({flags:{keep:'im',kept:4},cc:{...PUT0,done:1}},{f4:1});ok(z.end&&z.end.id==='best'&&z.flags.askBag===1,'ถามถุงก่อนโทร');
 [z]=await fin({flags:{keep:'im',kept:4},cc:{...PUT0,done:1}},{f1:1});ok(z.phase==='accuse','f1 ถอยกลับไปดูแฟ้ม '+z.phase);
 await reset(7,0,[],{flags:{}});await p.evaluate(()=>{const S=__game.S;S.node='f2';S.phase='node';S.after='accuse';__game.render()});ok(await p.locator('[data-a=pick][disabled]').count()===2,'f2 ไม่มีของ ปุ่มหลักฐานกดไม่ได้');
 await p.evaluate(()=>{const S=__game.S;S.node='f3';__game.render()});ok(await p.locator('[data-a=pick][disabled]').count()===2,'f3 ไม่ไล่โพสต์และไม่มีคอมเมนต์ ปุ่มกดไม่ได้')}
// ---------- 8. ล็อกตามวัน ----------
const insState=id=>p.evaluate(id=>{document.querySelector('[data-tab=dorm]').click();const x=document.querySelector(`[data-a=ins][data-id=${id}]`);return x?{dis:x.disabled,t:x.textContent}:null},id);
for(const [pl,at,day] of [['room',3,3],['fire',2,3],['radio',3,5]]){const clues=['draftList','typistMsg','emStyle','emVoice','paintDry','stairLock','peemAir','peemOffer','firstCmt'];
  await reset(day-1,0,clues,{place:{[pl]:at}});let x=await insState(pl);ok(x&&x.dis,`${pl} ขั้น ${at+1} ปิดก่อนวันที่ ${day} ${JSON.stringify(x)}`);
  await reset(day,0,clues,{place:{[pl]:at}});x=await insState(pl);ok(x&&!x.dis,`${pl} ขั้น ${at+1} เปิดวันที่ ${day} ${JSON.stringify(x)}`)}
{await reset(3,0,['xray'],{place:{clinic:3}});let x=await insState('clinic');ok(x&&x.dis&&x.t.includes('บันได'),'คลินิกขั้น 4 ต้องมีของเรื่องบันไดหรือกุญแจ '+JSON.stringify(x));
 for(const c of ['stairLock','keySign']){await reset(3,0,['xray',c],{place:{clinic:3}});x=await insState('clinic');ok(x&&!x.dis,'คลินิกขั้น 4 เปิดด้วย '+c)}}
// ---------- 9. ทุกสถานที่ ทุกขั้น ทุกบทคุย ----------
const places=await p.evaluate(()=>CASE.PLACES.map(x=>({id:x.id,c:x.steps.map(s=>(Array.isArray(s)?s:s.r)[0])})));
ok(places.length===8&&places.every(x=>x.c.length===4),'แปดสถานที่ สี่ขั้น');
await boot();await adv({});
for(const pl of places){await reset(7,0,['gonePost'],{trust:90});for(let i=0;i<4;i++){await p.evaluate(()=>{__game.S.slot=0;__game.S.phase='play';document.querySelector('[data-tab=file]').click();document.querySelector('[data-tab=dorm]').click()});
    // หลักฐานข้ามที่ที่ขั้นนี้ต้องการ
    await p.evaluate(([id,i])=>{const st=CASE.PLACES.find(x=>x.id===id).steps[i];if(!Array.isArray(st)&&!st.need.some(c=>__game.S.clues.includes(c)))__game.S.clues.push(st.need[0]);if(id==='clinic'&&i===3&&!__game.S.clues.includes('keySign'))__game.S.clues.push('keySign');document.querySelector('[data-tab=file]').click();document.querySelector('[data-tab=dorm]').click()},[pl.id,i]);
    try{await click(`[data-a=ins][data-id=${pl.id}]`);const s=await S();ok(pl.c[i].every(c=>s.clues.includes(c)),pl.id+' ขั้น '+(i+1)+' ได้ '+pl.c[i])}catch(e){ok(false,pl.id+' ขั้น '+(i+1)+' กดไม่ได้ '+e.message)}}}
const who=await p.evaluate(()=>Object.keys(CASE.T).map(w=>({w,st:CASE.T[w].map(s=>({need:s.need||null,g:[].concat((s.g&&s.g[2].clue)||[]),p:[].concat((s.p&&s.p[2].clue)||[]),lie:s.lie?{id:s.lie.id,clue:[].concat(s.lie.clue)}:null}))})));
const P=await p.evaluate(()=>Object.keys(CASE.P));ok(P.every(w=>who.some(x=>x.w===w))&&who.every(x=>P.includes(x.w)),'ทุกคนในแท็บคนมีบทคุย และกลับกัน');
for(const k of ['g','p'])for(const {w,st} of who){for(let i=0;i<st.length;i++){const need=st[i].need||[];
    const slot=await p.evaluate(w=>[0,1,2].find(s=>!CASE.P[w].avail||CASE.P[w].avail({...__game.S,day:7,slot:s})),w);
    await reset(7,slot,need.concat(['mewSold','keySign','logEdit']),{talk:{[w]:i},trust:90});
    try{await p.evaluate(()=>document.querySelector('[data-tab=people]').click());await click(`[data-a=talk][data-w=${w}]`);await click(`[data-a=ans][data-k=${k}]`);const s=await S();ok(st[i][k].every(c=>s.clues.includes(c)),w+' บท '+(i+1)+k+' ได้ '+st[i][k])}catch(e){ok(false,w+' บท '+(i+1)+k+' '+e.message)}}}
// คนเข้าถึงได้: ทุกคนที่แสดงแล้วมีช่วงว่างอย่างน้อยหนึ่งช่วงทุกวัน
ok(await p.evaluate(()=>Object.entries(CASE.P).every(([w,x])=>[2,3,4,5,6,7].every(d=>[0,1,2].some(s=>{const S={...__game.S,day:d,slot:s};return (!x.show||x.show(S))&&(!x.avail||x.avail(S))})))),'ทุกคนหาตัวได้ทุกวันตั้งแต่วันที่ 2');
// ---------- 10. จับโกหกและกระดาน ----------
const lies=who.flatMap(x=>x.st.map((s,i)=>s.lie&&{w:x.w,i,...s.lie,need:s.need}).filter(Boolean));
ok(lies.length>=4,'มีจุดจับโกหกอย่างน้อยสี่ '+lies.length);
for(const L of lies){const slot=await p.evaluate(w=>[0,1,2].find(s=>!CASE.P[w].avail||CASE.P[w].avail({...__game.S,day:7,slot:s})),L.w);
  for(const c of L.clue){await reset(7,slot,[...(L.need||[]),c,'gateCar','logEdit','hoseWang','wetTram'],{talk:{[L.w]:L.i},trust:90});await p.evaluate(()=>document.querySelector('[data-tab=people]').click());
    try{await click(`[data-a=talk][data-w=${L.w}]`);await click('[data-a=lie]');await click(`[data-a=lieopt][data-c=${c}]`);const s=await S();ok(s.broke.includes(L.id),'จับโกหก '+L.id+' ด้วย '+c)}catch(e){ok(false,'จับโกหก '+L.id+' '+c+' '+e.message)}}}
const B=await p.evaluate(()=>CASE.board.lies.map(l=>({id:l.id,who:l.who,at:l.at,clue:[].concat(l.clue),from:[].concat(CASE.board.rows[l.who].from)})));
ok(B.length>=3,'กระดานหักล้างได้อย่างน้อยสาม');
for(const L of B)for(const c of L.clue){await reset(7,0,[c,L.from[0]],{trust:70});try{await p.evaluate(()=>document.querySelector('[data-tab=file]').click());await click('[data-a=sheet][data-s=board]');await click(`[data-a=bcell][data-w=${L.who}][data-t="${L.at}"]`);await click(`[data-a=bopt][data-c=${c}]`);const s=await S();ok(s.brd.includes(L.id),'กระดาน '+L.id+' ด้วย '+c)}catch(e){ok(false,'กระดาน '+L.id+' '+c+' '+e.message)}}
// ---------- 11. แฟ้ม: ช่องสรุปไม่เผยคำก่อนมีหลักฐาน ----------
await reset(5,0,[]);const o0=await p.evaluate(()=>['how','post','src','why'].map(k=>__opts(k)));await reset(5,0,all);const o1=await p.evaluate(()=>['how','post','src','why'].map(k=>__opts(k)));
ok(['manual','back','typist','sched'].every((v,i)=>!o0[i].includes(v)&&o1[i].includes(v)),'คำตอบที่ถูกเปิดเมื่อมีหลักฐานเท่านั้น '+JSON.stringify(o0));
await reset(5,0,['mewDel']);ok((await p.evaluate(()=>__opts('src'))).includes('typist'),'mewDel เปิดคำ typist');
// ทุกข้อสรุปมีทางได้โดยไม่ใช้จับโกหก มินิเกม กระดาน หรือแผ่นโพสต์ และฝั่งละหกชิ้นในสองขั้นแรก
const early=await p.evaluate(()=>{const got=new Set();CASE.PLACES.forEach(x=>x.steps.slice(0,2).forEach(s=>[].concat((Array.isArray(s)?s:s.r)[0]).forEach(c=>got.add(c))));Object.values(CASE.T).forEach(a=>a.slice(0,2).forEach(s=>['g','p'].forEach(k=>s[k]&&[].concat(s[k][2].clue||[]).forEach(c=>got.add(c)))));return ['boss','hand'].map(k=>[...got].filter(c=>CASE.C[c][k]))});
ok(early[0].length>=6&&early[1].length>=4,'สองขั้นแรกได้ boss '+early[0].length+' hand '+early[1].length+' ('+early.join(' / ')+')');
// ---------- 12. ข้อความ: ผู้เล่นพูดไม่ระบุเพศ ไม่มีอีโมจิ ----------
const txt=await p.evaluate(()=>{const re=/ครับ|ค่ะ|ผม(?!ก)|หนู|คะ(?![แ-ไ])|จ้ะ/,out=[],chk=(w,t)=>{if(typeof t==='string'&&re.test(t))out.push(w+' '+t)},K=CASE;
  for(const w in K.T)K.T[w].forEach((s,i)=>['g','p','m'].forEach(a=>s[a]&&chk(w+i+a,s[a][0])));
  const S={...__game.S,clues:[],flags:{},day:7,slot:0,cc:{put:{},sel:{}},sub:{}};for(const nd in K.N)K.N[nd](S).choices.forEach((c,i)=>{chk(nd+i,c.l);chk(nd+i+'s',c.s)});
  K.events.forEach(e=>e.choices.forEach((c,i)=>chk(e.id+i,c.l)));K.chat.pm.forEach(x=>x.opts.forEach((o,i)=>chk(x.id+i,o.l)));
  for(const a in K.arcs)K.arcs[a].beats.forEach((bt,i)=>bt.opts.forEach((o,j)=>chk(a+i+j,o.l)));K.chat.quarrels.forEach(q=>{for(const k in q.r)chk(q.id+k,q.r[k])});(K.mg||[]).forEach(m=>m.skip&&chk(m.id,m.skip.l));
  const seen=new Set(),walk=o=>{if(typeof o==='string')return /\p{Extended_Pictographic}/u.test(o)&&out.push('emoji '+o);if(!o||typeof o!=='object'||seen.has(o))return;seen.add(o);Object.values(o).forEach(walk)};walk(K);return out});
ok(!txt.length,'ข้อความ '+txt.slice(0,5).join(' | '));
// ---------- 13. ขนาดจอ ----------
for(const w of [320,360,420]){await p.setViewportSize({width:w,height:800});const res=[];const chk=async nm=>{const o=await p.evaluate(()=>{const W=innerWidth,out=[];document.querySelectorAll('#main *, #sheet.on *').forEach(e=>{const r=e.getBoundingClientRect();if(r.width&&(r.right>W+1||r.left<-1))out.push(e.tagName+' '+(e.textContent||'').slice(0,30))});return out.slice(0,3)});if(o.length)res.push(nm+': '+o.join(' | '));if(SH)await p.screenshot({path:`${SH}/s15_${nm}_${w}.png`})};
  const minH=()=>p.evaluate(()=>Math.min(99,...[...document.querySelectorAll('#sheet [data-a=kx]')].map(x=>x.getBoundingClientRect().height)));
  await reset(3,0,all);await openPosts();await chk('posts');let h=await minH();await click('#sheet [data-k=post][data-v=bug]');await chk('pick');h=Math.min(h,await minH());
  await reset(3,0,all,{cc:{...PUT0,sel:{h:['bug']}}});await openPosts();await chk('hand');h=Math.min(h,await minH());await reset(3,0,all,{cc:{...PUT0,done:1}});await openPosts();await chk('done');await closeSheet();
  await chk('dorm');await click('[data-tab=people]');await chk('people');await click('[data-tab=file]');await chk('file');
  ok(!res.length&&h>=44,`กว้าง ${w}: ไม่ล้นจอ ปุ่มในแผ่นสูง ≥44 (${Math.round(h)}) ${res.join(' ; ')}`)}
const art=bad404.filter(x=>/^img\/|ERR_FILE_NOT_FOUND/.test(x));if(art.length)console.log('หมายเหตุ: ยังไม่มีไฟล์ภาพ',[...new Set(art.filter(x=>x.startsWith('img/')))].join(' '));
ok(!bad404.filter(x=>!art.includes(x)).length,'โหลดไฟล์/คอนโซลผิดพลาด '+[...new Set(bad404)].slice(0,6).join(' | '));
await b.close();
// ---------- 14. มินิเกมห้าจุด (เปิดจริง) ----------
{const M=await H('?nostat=1&norand=1',360,'s15');await M.boot();await M.p.evaluate(()=>{window.__mgT=.05});
 const hooks=await M.p.evaluate(()=>CASE.mg.map(h=>({id:h.id,type:h.type,at:h.at})));ok(hooks.length===5,'มินิเกมห้าจุด '+hooks.length);
 for(const h of hooks)for(const how of ['solve','fail','skip']){await M.boot();await M.p.evaluate(()=>{window.__mgT=.05});await M.adv({});
  const r=await M.p.evaluate(({h,how,all})=>{const S=__game.S;S.day=5;S.phase='play';S.node=null;S.trust=80;S.slot=0;S.money=3000;const q=s=>document.querySelector(s);
   if(h.at.ins){const st=CASE.PLACES.find(x=>x.id===h.at.ins).steps[h.at.step];S.place[h.at.ins]=h.at.step;const r=Array.isArray(st)?st:st.r;S.clues=['gonePost',...(st.need||[]),...(st.need||[])];q('[data-tab=file]').click();q('[data-tab=dorm]').click();q(`[data-a=ins][data-id=${h.at.ins}]`).click();var want=r[0]}
   else{const w=h.at.talk;S.talk[w]=h.at.stage;S.slot=[0,1,2].find(s=>!CASE.P[w].avail||CASE.P[w].avail({...S,slot:s}));q('[data-tab=file]').click();q('[data-tab=people]').click();q(`[data-a=talk][data-w=${w}]`).click();q('[data-a=ans][data-k=g]').click();var want=[].concat(CASE.T[w][h.at.stage].g[2].clue)}
   const open=__mg.open();if(!open)return {open:0,want};__mg[how]();return {open:open.id,want}},{h,how,all});
  ok(r.open===h.id,h.id+' เปิด '+JSON.stringify(r));
  for(let i=0;i<6;i++){const ph=(await M.S()).phase;if(ph!=='mg')break;await M.p.evaluate(()=>{__mg.ok();});await M.p.waitForTimeout(80);if((await M.S()).phase==='mg')await M.p.evaluate(()=>__mg.skip())}
  const s=await M.S(),got=r.want.every(c=>s.clues.includes(c));ok(s.phase!=='mg'&&(how==='fail'?!got&&s.slot===1:got),`${h.id} ${how}: ${how==='fail'?'เสียหนึ่งช่วง ยังไม่ได้':'ได้'} ${r.want} (${s.phase} ช่วง ${s.slot} ได้ ${got})`)}
 if(M.errs.length)ok(false,'errors mg '+M.errs);await M.b.close()}
console.log('ข้อ',n,'ไม่ผ่าน',bad,'errors:',errs.length?errs:'none');process.exit(bad||errs.length?1:0)})();
