// node tests/route_s15.js [ชื่อเส้นทาง ...]  เส้นทางจบดีที่สุดของ s15 ผ่านปุ่มจริงตั้งแต่คืนวันอาทิตย์ ไม่แตะสถานะ ไม่จับโกหก (ข้ามมินิเกม ปิดเหตุสุ่ม)
// im = แฟ้มอยู่กับสารวัตร กันคำเตือนทุกเช้า · self = เก็บแฟ้มเอง กันแค่สามเช้า (ขอบเกณฑ์พอดี) · ask = ถามเรื่องถุงผ้าก่อนโทร ไม่กันมิว
// ทุกเส้นไล่เจ็ดโพสต์และเลือกมือผ่านแผ่น posts แบบไม่พลาด แล้วพิมพ์เส้นทางกับช่วงว่าง
const H=require('./h11');const {TRUE}=require('./lib');
const WANT=process.argv.slice(2);
(async()=>{let bad=0;
const ROUTES={
 im:{picks:{n6:1,n6b:0},keep:'im',kept:6},
 self:{picks:{m2:2,m5:3,m6:2,n2:1,n6:2,n6b:1,f2:1},keep:'self',kept:3},
 ask:{picks:{n2:2,n3:2,n4:2,n5:2,n6:1,n6b:0,f3:1,f4:1},keep:'im',kept:6,ask:1}};
for(const name of Object.keys(ROUTES)){if(WANT.length&&!WANT.includes(name))continue;const R=ROUTES[name];
const {b,p,boot,S,click,adv,errs}=await H('?nostat=1&nomg=1&norand=1',420,'s15');await boot();
const picks={m1:0,m1b:0,m1c:0,m2:0,m3:0,m4:1,m5:0,m6:0,m7:0,n1:0,n2:0,n3:0,n3b:1,n4:1,n5:0,n6:1,n6b:0,f1:0,f2:0,f3:0,f4:0,...R.picks};
const plan=[];let free=0,used=0;
const cost=(a,z)=>(z.day-a.day)*3+z.slot-a.slot;
const ins=id=>({label:'ตรวจ '+id,sel:`[data-a=ins][data-id=${id}]`,tab:'dorm'});
const talk=w=>({label:'คุย '+w,sel:`[data-a=talk][data-w=${w}]`,tab:'people',ans:1});
const has=(s,...c)=>c.every(x=>s.clues.includes(x)),n=(s,id)=>s.place[id]||0;
const TASKS=[
 [s=>!has(s,'draftList'),ins('room')],
 [s=>!has(s,'shotMild'),talk('mild')],
 [s=>!has(s,'paintDry'),ins('fire')],
 [s=>!has(s,'stairLock'),ins('fire')],
 [s=>!has(s,'xray'),ins('clinic')],
 [s=>!has(s,'saidDark'),talk('kong')],
 [s=>!has(s,'noNoti'),talk('pamaew')],
 [s=>!has(s,'wetTram'),ins('depot')],
 [s=>!has(s,'hoseWang'),talk('wang')],
 [s=>!has(s,'logEdit'),talk('dream')],
 [s=>!has(s,'pranSaid'),talk('pran')],
 [s=>!has(s,'typistMsg'),ins('room')],
 [s=>!has(s,'noBag'),talk('mew')],
 [s=>!has(s,'libPost'),ins('copy')],
 [s=>!has(s,'pinPost'),talk('pin')],
 [s=>!has(s,'loginPhone'),ins('room')]];
const open=async q=>p.evaluate(q=>{document.querySelector(`[data-tab=${q.tab}]`)?.click();const b=document.querySelector(q.sel);return !!b&&!b.disabled},q);
const spare=async()=>{await click('[data-tab=dorm]');const s=await S();const k=await p.evaluate(s=>{const can=k=>{const b=document.querySelector(`[data-a=mg][data-k=${k}]`);return b&&!b.disabled};
  return [s.trust<60&&'meal',s.heat>=20&&'low',s.money<900&&'rent','meal','low','rent'].filter(Boolean).find(can)},s);await click(`[data-a=mg][data-k=${k}]`)};
// แผ่นไล่เวลาโพสต์: วางทุกใบที่มีหลักฐาน (ถูกไม่เสียเวลา) ครบเจ็ดแล้วเลือกสามใบที่ไม่ใช่มือเอม
const REC={lib:['live','libPost'],pin:['live','pinPost'],bug:['back','shotMild'],stair:['back','noNoti'],gone:['sched','draftList'],mon:['sched','draftList'],sold:['live','loginPhone']};
const posts=async()=>{const s=await S();if(s.phase!=='play'||s.slot>2)return;const cc=s.cc||{put:{}};if(cc.done)return;
  const todo=Object.keys(REC).filter(k=>!cc.put[k]&&has(s,REC[k][1])&&(k!=='sold'||s.day>=3));const hands=Object.keys(cc.put).length+todo.length===7;
  if(!todo.length&&!hands)return;
  await click('[data-tab=dorm]');await click('[data-a=sheet][data-s=posts]');
  for(const k of todo){await click(`#sheet [data-k=post][data-v=${k}]`);await click(`#sheet [data-k=mode][data-v=${REC[k][0]}]`);await click(`#sheet [data-k=ev][data-v=${REC[k][1]}]`);await click('#sheet [data-k=put]');
    const z=await S();if(!z.cc.put[k])throw new Error('วางโพสต์ '+k+' ไม่ผ่าน');plan.push('ว'+z.day+' โพสต์ '+k)}
  if(hands){await p.evaluate(()=>{if(!document.querySelector('#sheet.on')){document.querySelector('[data-tab=dorm]').click();document.querySelector('[data-a=sheet][data-s=posts]').click()}});
    for(const k of ['bug','stair','sold'])await click(`#sheet [data-k=hand][data-v=${k}]`);await click('#sheet [data-k=hands]');const z=await S();if(!z.cc.done)throw new Error('เลือกมือไม่ผ่าน');plan.push('ว'+z.day+' มือใคร')}
  const z=await S();if(cost(s,z))throw new Error('ถูกแต่เสียเวลา');if(z.cc.miss)throw new Error('miss');
  await p.evaluate(()=>document.querySelector('#sheet [data-a=close]')?.click())};
try{
 for(let i=0;i<60;i++){
  await adv(picks);await posts();let s=await S();
  if(s.phase==='accuse'||s.day>=5&&s.cc&&s.cc.done&&TASKS.every(([w])=>!w(s)))break;
  if(s.day>=7&&s.slot>=2)break;
  let done=false;
  for(const [want,q] of TASKS){if(!want(s))continue;if(!await open(q))continue;
    await click(q.sel);if(q.ans)await click('[data-a=ans][data-k=g]');await adv(picks);plan.push('ว'+s.day+'.'+(s.slot+1)+' '+q.label);used++;done=true;break}
  if(!done){await spare();await adv(picks);free++}}
 await adv(picks);await posts();
 const pre=await S();
 if(pre.day<5)throw new Error('ยื่นก่อนวันที่ 5');
 if(!pre.cc||!pre.cc.done)throw new Error('ยังไล่โพสต์ไม่ครบ '+JSON.stringify(pre.cc)+' clues '+pre.clues);
 if(pre.broke.length)throw new Error('จับโกหกในเส้นทาง');
 if(pre.flags.keep!==R.keep)throw new Error('keep '+pre.flags.keep);
 if(pre.flags.kept!==R.kept)throw new Error('kept '+pre.flags.kept);
 const f=await p.evaluate(t=>__fill(t),TRUE.s15);if(f.length)throw new Error('ช่องสรุปที่เลือกไม่ได้ '+f);
 if(!await p.evaluate(()=>__submit()))throw new Error('ยื่นไม่ได้');
 const s=await adv(picks),k=await p.evaluate(()=>['boss','hand'].map(k=>CASE.cnt(__game.S,k))),v=await p.evaluate(()=>(document.querySelector('#main')?.innerText||'').replace(/\s+/g,' '));
 const ok=s.end?.id==='best'&&s.sub.n===5&&(!R.ask||s.flags.askBag&&v.includes('ถุงผ้าสีฟ้าอยู่ใต้เตียง'))&&!/undefined|NaN|\[object/.test(v);if(!ok)bad++;
 console.log(ok?'ok  ':'FAIL',name,'→',s.end?.id,'สรุปถูก',s.sub&&s.sub.n,'boss',k[0],'hand',k[1],'kept',s.flags.kept,'keep',s.flags.keep,'ยื่นวันที่',pre.day,'ไว้ใจ',pre.trust,'จับตา',pre.heat,'เงิน',pre.money,'หลักฐาน',s.clues.length,'ช่วงกับคดี',used,'ช่วงว่าง',free);
 console.log('     เส้นทาง:',plan.join(' | '));
 if(!ok)console.log('     ',v.slice(0,400));
}catch(e){console.log('FAIL',name,e.message);console.log('     เส้นทางที่ไปได้:',plan.join(' | '));bad++}
if(errs.length){console.log('errors:',errs);bad++}
await b.close()}
console.log(bad?'FAIL '+bad+' เส้นทาง':'ผ่านทุกเส้นทาง');process.exit(bad?1:0)})();
