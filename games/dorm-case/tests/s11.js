// node tests/s11.js (SHOTS=<โฟลเดอร์> เก็บภาพ)  กลไกของตอน s11: ผังห้องสอบ โพสต์ตั้งเวลา ทุกบทคุย ทุกขั้นสถานที่ ทุกฉาก และไม่เผยหัวหน้าเครือข่าย
const H=require('./h11'),SH=process.env.SHOTS||'';(async()=>{const {b,p,boot,S,click,adv,seat,errs}=await H('?nostat=1&norand=1',360);let n=0,bad=0;const ok=(c,t)=>{n++;if(!c){bad++;console.log('FAIL',t)}};
await boot();await adv({});const all=await p.evaluate(()=>Object.keys(CASE.C));
const reset=(day,slot,clues)=>p.evaluate(([day,slot,clues])=>{document.querySelector('#sheet [data-a=close]')?.click();const S=__game.S;S.day=day;S.slot=slot;S.phase='play';S.node=null;S.clues=clues;document.querySelector('[data-tab=dorm]').click()},[day,slot,clues]);
const open=()=>click('[data-a=sheet][data-s=seats]');
// ---------- 1. ผังห้องสอบ ----------
await reset(3,0,all.filter(c=>c!=='signSheet'));ok(!await p.locator('[data-s=seats]').count(),'ไม่มีใบเซ็นต้องไม่มีผัง');
await p.evaluate(()=>{delete __game.S.cc});await reset(4,0,all);await open();
ok(await p.locator('#sheet .seat').count()===48&&await p.locator('#sheet button.seat').count()===5,'48 ช่อง ห้าปุ่ม');
await seat(44,'nine','callLog');let s=await S();ok(s.slot===1&&!s.cc.seat[44]&&s.last.text.includes('บอกไม่ได้'),'หลักฐานผิดเสียหนึ่งช่วงและบอกว่าผิดที่หลักฐาน');
await reset(4,0,all);await open();await seat(44,'ohm','phoneMsg');s=await S();ok(s.slot===1&&!s.cc.seat[44]&&s.last.text.includes('คนที่คุณใส่ไม่ตรง'),'คนผิดเสียหนึ่งช่วงและบอกว่าผิดที่คน');ok(s.cc.miss===2,'นับครั้งที่วางผิด');
await reset(5,0,all);await open();for(const x of [[44,'nine','leftSmear'],[23,'empty','blank23'],[17,'ohm','ohmSlip'],[31,'pat','outTime'],[12,'mild','mildSeat']])await seat(...x);
s=await S();ok(s.slot===0&&Object.keys(s.cc.seat).length===5,'ถูกครบห้าไม่เสียเวลา '+JSON.stringify(s.cc.seat));
await p.reload();s=await S();ok(Object.keys(s.cc.seat).length===5,'ผังอยู่ในเซฟ');
await reset(5,0,all);await open();
for(const w of [320,360,420]){await p.setViewportSize({width:w,height:760});const d=await p.evaluate(()=>{const x=document.querySelector('.sheetbox');return [x.scrollWidth-x.clientWidth,document.documentElement.scrollWidth-innerWidth,Math.min(...[...document.querySelectorAll('#sheet button.seat')].map(b=>b.getBoundingClientRect().height))]});ok(d[0]<=0&&d[1]<=0&&d[2]>=44,w+' ผังพอดีจอ ปุ่มสูงพอ '+d);if(SH)await p.screenshot({path:`${SH}/s11_seat_${w}.png`})}
await p.setViewportSize({width:360,height:760});
// ดูอย่างเดียวเมื่อหมดช่วงของวัน
await p.evaluate(()=>{__game.S.cc.seat={}});await reset(5,0,all);await p.evaluate(()=>{__game.S.slot=3});await open();await click('#sheet [data-k=seat][data-n="44"]');ok(await p.locator('#sheet [data-k=put]').isDisabled(),'หมดช่วงแล้ววางไม่ได้');
// ---------- 2. โพสต์ตั้งเวลา ----------
await reset(3,0,['nineNote']);const post=p.locator('button',{hasText:'ตั้งเวลาโพสต์เรื่องสอบแทน'});ok(await post.count()===1,'มีปุ่มตั้งเวลาโพสต์');await post.click();s=await S();ok(s.flags.posted&&s.slot===0,'ตั้งเวลาไม่ใช้ช่วง');
await p.locator('button',{hasText:'ยกเลิกโพสต์ที่ตั้งเวลาไว้'}).first().click();s=await S();ok(!s.flags.posted,'ยกเลิกได้');
await p.evaluate(()=>{const S=__game.S;S.flags.posted=1;S.slot=3;S.phase='dusk';__game.render()});await p.locator('button',{hasText:'ยกเลิกโพสต์ที่ตั้งเวลาไว้'}).first().click();s=await S();ok(!s.flags.posted&&s.phase==='dusk','ยกเลิกได้ถึงก่อนปิดไฟ');
// ---------- 3. ทุกบทคุย ทุกขั้นสถานที่ ทุกฉาก ----------
const T=await p.evaluate(()=>Object.fromEntries(Object.entries(CASE.T).map(([k,v])=>[k,v.length])));
for(const w in T)for(let i=0;i<T[w];i++){const r=await p.evaluate(([w,i,all])=>{const S=__game.S;S.day=5;S.phase='play';S.node=null;S.clues=all;S.trust=70;S.heat=0;S.flags={nineSafe:1};S.talk[w]=i;const P=CASE.P[w];S.slot=[0,1,2].find(x=>!P.avail||P.avail({...S,slot:x}));document.querySelector('[data-tab=people]').click();const bt=document.querySelector(`[data-a=talk][data-w=${w}]`);if(!bt||bt.disabled)return 'ไม่มีปุ่มคุย';bt.click();const g=document.querySelector('[data-a=ans][data-k=g]'),t=CASE.T[w][i].say;return document.body.textContent.includes((typeof t==='function'?t(S):t).slice(0,30))&&g&&!g.disabled?'':'ถามดี ๆ ไม่ได้'},[w,i,all]);ok(!r,w+' ขั้น '+i+' '+r)}
const pl=await p.evaluate(()=>CASE.PLACES.map(x=>[x.id,x.steps.length]));
for(const [id,k] of pl){await p.evaluate(()=>{const S=__game.S;S.clues=[];S.place={}});for(let i=0;i<k;i++){const r=await p.evaluate(([id,i])=>{const S=__game.S,st=CASE.PLACES.find(x=>x.id===id).steps[i];S.day=3;S.slot=0;S.phase='play';S.node=null;[].concat(st.need||[]).slice(0,1).forEach(c=>S.clues.includes(c)||S.clues.push(c));document.querySelector('[data-tab=dorm]').click();const bt=document.querySelector(`[data-a=ins][data-id=${id}]`);if(!bt||bt.disabled)return 'กดไม่ได้';bt.click();if(__game.S.phase==='mg'){document.querySelector('[data-mg=skip]')?.click();[...document.querySelectorAll('#main button')].find(x=>x.textContent.includes('ข้าม'))?.click();return __game.S.phase==='mg'?'ข้ามมินิเกมไม่ได้':''}const c=[].concat((Array.isArray(st)?st:st.r)[0]);return c.every(x=>S.clues.includes(x)||__game.S.clues.includes(x))?'':'ไม่ได้หลักฐาน'},[id,i]);ok(!r,id+' ขั้น '+i+' '+r)}}
const nb=await p.evaluate(all=>{const out=[],S=__game.S;for(const k in CASE.N)for(const c of [[],all])for(const f of [{},{nineSafe:1,bookAt:'safe',patHeart:1}])try{const x=CASE.N[k]({...S,clues:c,flags:{...f},sub:{when:'night',n:5},cc:undefined});if(!x.title||!x.text||!x.choices.length||x.choices.some(q=>!q.l))out.push(k)}catch(e){out.push(k+' '+e.message)}return out},all);ok(!nb.length,'ฉากสร้างไม่ได้ '+nb);
ok(!(await p.evaluate(()=>Object.keys(CASE.P).concat(CASE.PLACES.map(x=>x.id)).filter(k=>!CASE.hint.cards[k]))).length,'ไพ่ครบทุกคนทุกที่');
// ---------- 4. หลักฐานที่จำเป็นมีทางได้ที่ไม่พึ่งการกดดัน และไม่มีป้ายใดชี้พี่ธาม ----------
const x=await p.evaluate(()=>{const K=CASE,txt=JSON.stringify([K.hint.cards.tham,K.gapHints,K.accuseHint,K.hintEnd,K.endHints,K.tags,K.suspects,K.board.rows,K.concl]);return {sus:K.suspects.includes('tham'),tag:!!(K.C.thamVisit.boss||K.C.thamVisit.hand||K.C.callLog.d.includes('ธาม')),name:/ธาม/.test(txt),emoji:/\p{Extended_Pictographic}/u.test(JSON.stringify([K.N,K.C,K.T,K.ENDS,K.chat,K.arcs,K.events,K.P].map(v=>JSON.stringify(v))).replace(/✓/g,''))}});
ok(!x.sus&&!x.tag&&!x.name,'ไม่มีอะไรชี้พี่ธาม '+JSON.stringify(x));ok(!x.emoji,'ไม่มีอีโมจิ');
console.log('s11:',n-bad,'passed,',bad,'failed · errors:',errs.length?errs:'none');await b.close();process.exit(bad||errs.length?1:0)})();
