// node tests/route_s16.js [ชื่อเส้นทาง ...]  เส้นทางจบดีที่สุดของ s16 ผ่านปุ่มจริงตั้งแต่วันที่ 1 ถึง 7 ไม่แตะสถานะระหว่างเล่น (ข้ามมินิเกม ปิดเหตุสุ่ม ไม่จับโกหก ไม่ใช้พลังเจ้าของหอ)
// new = ไม่เคยเล่นห้าตอนก่อน บทอยู่กับสารวัตร ช่วยปรางพร้อมสมุด · new_self = เก็บบทเอง พาปรางออกทิ้งสมุด · good = จบดีมาครบห้าตอน (ถามข้อยาในมือใคร) · mix = ดีสอง ไม่ดีหนึ่ง ไม่เคยเล่นสอง
// ทุกเส้นยืนยันสมุดเวรครบหกเล่มผ่านแผ่น early แล้วพิมพ์จำนวนช่วงที่ใช้จริงกับช่วงที่ว่าง
const H=require('./h11');const {TRUE}=require('./lib');
const WANT=process.argv.slice(2);
const GOOD={1:'best',2:'found',3:'best',4:'found',5:'best'};
const ROUTES={
 new:{past:{},picks:{n6c:0,n5:0}},
 new_self:{past:{},picks:{n6c:1,n5:1}},
 good:{past:GOOD,picks:{n6c:0,n5:0,f3:2},ask:1},
 mix:{past:{1:'best',2:'best',3:'sealed'},picks:{n6c:1,n5:1}}};
(async()=>{let bad=0;
for(const name of Object.keys(ROUTES)){if(WANT.length&&!WANT.includes(name))continue;const R=ROUTES[name];
const {b,p,S,click,adv,errs}=await H('?nostat=1&nomg=1&norand=1',420,'s16');
await p.evaluate(past=>{localStorage.clear();localStorage.setItem('dormcase_cur','s16');Object.entries(past).forEach(([n,e])=>localStorage.setItem('dormcase_s1'+n+'_ends',JSON.stringify([e])))},R.past);
await p.reload();await p.evaluate(()=>{document.querySelector('[data-a=restart]')?.click();document.querySelector('[data-a=start]')?.click()});
const picks={m1:0,m1b:0,m1c:1,m2:0,m3:0,m4:1,m5:1,m6:1,m7:0,n1:0,n2:1,n3:0,n3b:1,n4:1,n5:0,n6:2,n6b:1,n6c:0,f1:1,f2:0,f3:0,f4:0,...R.picks};
let used=0,free=0;const plan=[];const cost=(a,z)=>(z.day-a.day)*3+z.slot-a.slot;
const ins=id=>({label:'ตรวจ '+id,sel:`[data-a=ins][data-id=${id}]`,tab:'dorm'});
const talk=w=>({label:'คุย '+w,sel:`[data-a=talk][data-w=${w}]`,tab:'people',ans:1});
const has=(s,...c)=>c.every(x=>s.clues.includes(x)),n=(s,id)=>s.place[id]||0,t=(s,w)=>s.talk[w]||0,fl=(s,k)=>!!s.flags[k],cc=s=>(s.cc&&s.cc.v)||{};
const up=s=>['prang','win','nine','tonkla','aum','lin','nim'].filter(w=>s.flags['up_'+w]).length;
const W=['nim','nine','tonkla','aum','lin'],PF={nine:'pf1',tonkla:'pf2',aum:'pf3',lin:'pf4',nim:'pf5'};
const TASKS=[
 [s=>!fl(s,'trust')&&s.day>=5&&s.slot===1&&has(s,'saengEyes','offerEnv'),talk('saeng')],
 [s=>!has(s,'books5'),ins('office')],
 ...W.map(w=>[s=>!has(s,PF[w]),talk(w)]),
 [s=>n(s,'hall')<4,ins('hall')],
 [s=>R.picks.n5===1&&!has(s,'gownOut'),ins('gown')],
 [s=>!has(s,'loadDoor'),ins('under')],
 [s=>!['lastText','handRow','pocketCut','mailEarly'].some(c=>s.clues.includes(c))&&!R.ask,ins('r501')],
 [s=>!has(s,'boxes40'),ins('fund')],
 [s=>!has(s,'saengEyes')&&s.slot<2,talk('saeng')],
 ...(R.ask?[[s=>!has(s,'pocketCut'),ins('gown')],[s=>!has(s,'dose64'),ins('clinic')]]:[]),
 ...['nine','tonkla','aum','lin','nim'].map(w=>[s=>up(s)<4&&!s.flags['up_'+w],talk(w)]),
 [s=>['gownOut','gownKey','loadDoor','trolley','capPin','prangCall','blister','hrsBook','sorryNote'].filter(c=>s.clues.includes(c)).length<4,ins('gown')]];
const open=q=>p.evaluate(q=>{document.querySelector(`[data-tab=${q.tab}]`)?.click();const b=document.querySelector(q.sel);return !!b&&!b.disabled},q);
const spare=async()=>{await click('[data-tab=dorm]');const s=await S();const k=await p.evaluate(s=>{const can=k=>{const b=document.querySelector(`[data-a=mg][data-k=${k}]`);return b&&!b.disabled};
  return [s.trust<60&&'meal',s.heat>=20&&'low',s.money<900&&'rent','meal','low','rent','fix'].filter(Boolean).find(can)},s);await click(`[data-a=mg][data-k=${k}]`)};
// แผ่นสิ่งที่รู้ก่อน: ยืนยันทุกเล่มที่มีหลักฐานแล้ว (ถูกไม่เสียเวลา ตรวจว่าช่วงไม่ขยับและไม่พลาด)
const EV={b1:'pf1',b2:'pf2',b3:'pf3',b4:'pf4',b5:'pf5',b6:'speechFull'};
const books=async()=>{const s=await S();if(s.phase!=='play'||s.slot>2||!has(s,'books5'))return;
  const todo=Object.keys(EV).filter(k=>!cc(s)[k]&&has(s,EV[k])&&(k!=='b6'||has(s,'thamPages')));if(!todo.length)return;
  await click('[data-tab=dorm]');await click('[data-a=sheet][data-s=early]');
  for(const k of todo){await click(`#sheet [data-k=book][data-v=${k}]`);await click('#sheet [data-k=q][data-v=x]');await click(`#sheet [data-k=ev][data-v=${EV[k]}]`);await click('#sheet [data-k=put]');
    const z=await S();if(!z.cc.v[k])throw new Error('ยืนยัน '+k+' ไม่ผ่าน');plan.push('ว'+z.day+' สมุด '+k)}
  const z=await S();if(cost(s,z))throw new Error('ยืนยันถูกแต่เสียเวลา');if(z.cc.miss)throw new Error('miss');
  await p.evaluate(()=>document.querySelector('#sheet [data-a=close]')?.click())};
try{
 for(let i=0;i<60;i++){
  await adv(picks);await books();let s=await S();
  if(s.phase==='accuse'||(s.day>=6&&s.cc&&s.cc.done&&fl(s,'trust')&&up(s)>=4&&(s.flags.script||s.day>=7)))break;
  let done=false;
  for(const [want,q] of TASKS){if(!want(s))continue;if(!await open(q))continue;
    await click(q.sel);if(q.ans)await click('[data-a=ans][data-k=g]');await adv(picks);const z=await S();used+=cost(s,z);plan.push('ว'+s.day+'.'+(s.slot+1)+' '+q.label);done=true;break}
  if(!done){await spare();await adv(picks);free+=cost(s,await S())}}
 await adv(picks);await books();
 const pre=await S();
 if(!pre.cc||!pre.cc.done)throw new Error('สมุดไม่ครบ '+JSON.stringify(pre.cc&&pre.cc.v)+' clues '+pre.clues.join(' '));
 if(!pre.flags.trust)throw new Error('ไม่มี trust');if(up(pre)<4)throw new Error('คนลุก '+up(pre));
 const f=await p.evaluate(t=>__fill(t),TRUE.s16);if(f.length)throw new Error('ช่องสรุปที่เลือกไม่ได้ '+f);
 if(!await p.evaluate(()=>__submit()))throw new Error('ยื่นไม่ได้');
 const s=await adv(picks),k=await p.evaluate(()=>['boss','hand'].map(k=>CASE.cnt(__game.S,k))),v=await p.evaluate(()=>(document.querySelector('.verdict')?.textContent||'').replace(/\s+/g,' '));
 const main=await p.evaluate(()=>document.querySelector('#main').innerText);
 const ok=s.end?.id==='best'&&s.sub.n===5&&k[0]>=4&&k[1]>=4&&(!R.ask||s.flags.askRight)&&!/undefined|NaN/.test(main);if(!ok)bad++;
 console.log(ok?'ok  ':'FAIL',name,'→',s.end?.id,'สรุปถูก',s.sub&&s.sub.n,'boss',k[0],'hand',k[1],'คนลุก',up(s),'script',s.flags.script,'ไว้ใจ',s.trust,'จับตา',s.heat,'เงิน',s.money);
 console.log('     ยื่นวันที่',pre.day,'ช่วง',pre.slot+1,'· ใช้ช่วงกับคดี',used,'· ช่วงว่างที่เอาไปดูแลหอ',free,'จาก 21');
 console.log('     เส้นทาง:',plan.join(' | '));
 if(!ok)console.log('     ',v.slice(0,300));
}catch(e){console.log('FAIL',name,e.message);console.log('     เส้นทางที่ไปได้:',plan.join(' | '));bad++}
if(errs.length){console.log('errors:',errs);bad++}
await b.close()}
console.log(bad?'FAIL '+bad+' เส้นทาง':'ผ่านทุกเส้นทาง');process.exit(bad?1:0)})();
