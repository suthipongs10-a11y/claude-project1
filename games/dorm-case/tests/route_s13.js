// node tests/route_s13.js [ชื่อเส้นทาง ...]  เส้นทางจบดีที่สุดของ s13 ผ่านปุ่มจริงตั้งแต่วันที่ 1 ถึง 7 ไม่แตะสถานะ (ข้ามมินิเกม ปิดเหตุสุ่ม)
// im = สารวัตรเฝ้าโต๊ะ บอกอุ้มเอง (ฉาก n6b) · wat = พี่วัฒน์เฝ้า ให้สารวัตรบอกอุ้ม · care = ไปบ้านพักคนชราก่อนวันพฤหัส พริมไม่ต้องถอนคำ บอกอุ้มด้วยปุ่ม tellAum
// ทุกเส้นขีดรายชื่อห้าชื่อและตั้งชื่อที่สิบสองผ่านแผ่น ident และพิมพ์จำนวนช่วงที่ใช้จริงกับช่วงที่ว่าง
const H=require('./h11');
const WANT=process.argv.slice(2);
(async()=>{let bad=0;
const ROUTES={
 im:{picks:{n6:0,n6b:0},hold:'im',told:'self'},
 wat:{picks:{n6:1,n6b:1},hold:'wat',told:'im'},
 care:{picks:{n6:0,n6b:0,m2:1},hold:'im',told:'self',care:1}};
for(const name of Object.keys(ROUTES)){if(WANT.length&&!WANT.includes(name))continue;const R=ROUTES[name];
const {b,p,boot,S,click,adv,errs}=await H('?nostat=1&nomg=1&norand=1',420,'s13');await boot();
const picks={m1:0,m1b:0,m2:0,m3:0,m4:0,m5:0,m6:0,m7:1,n1:0,n2:0,n3:1,n4:1,n5:0,f1:0,f2:0,f3:0,f4:0,...R.picks};
let used=0,free=0;const plan=[];
const cost=(a,z)=>(z.day-a.day)*3+z.slot-a.slot;
const ins=id=>({label:'ตรวจ '+id,sel:`[data-a=ins][data-id=${id}]`,tab:'dorm'});
const talk=w=>({label:'คุย '+w,sel:`[data-a=talk][data-w=${w}]`,tab:'people',ans:1});
// งาน = [เงื่อนไขว่ายังต้องทำ, การกระทำ] เรียงตามความสำคัญ หยิบงานแรกที่กดได้ตอนนี้
const has=(s,...c)=>c.every(x=>s.clues.includes(x)),n=(s,id)=>s.place[id]||0,t=(s,w)=>s.talk[w]||0;
const TASKS=[
 ...(R.care?[[s=>s.day<4&&!has(s,'boonAlive'),ins('care')],[s=>s.day<4&&!has(s,'heCalled'),ins('care')]]:[]),
 [s=>!has(s,'tag12','bodyTall'),ins('anat')],
 [s=>t(s,'prim')<2,talk('prim')],
 [s=>!has(s,'genKey'),ins('regis')],
 [s=>!has(s,'mirrorLow'),ins('mgr')],
 [s=>t(s,'im')<3,talk('im')],
 [s=>!has(s,'terdAge'),ins('mgr')],
 [s=>!has(s,'arrive'),talk('yod')],
 [s=>!has(s,'coldKey'),ins('cold')],
 [s=>!has(s,'clothMon'),ins('cold')],
 [s=>!has(s,'meterBook'),ins('mgr')],
 [s=>!has(s,'resign','stamp'),ins('regis')],
 [s=>!has(s,'blankCard'),ins('cold')],
 [s=>!has(s,'watNote'),ins('cold')],
 [s=>!has(s,'latchOut'),ins('gen')]];
const open=async q=>p.evaluate(q=>{document.querySelector(`[data-tab=${q.tab}]`)?.click();const b=document.querySelector(q.sel);return !!b&&!b.disabled},q);
const spare=async()=>{await click('[data-tab=dorm]');const s=await S();const k=await p.evaluate(s=>{const can=k=>{const b=document.querySelector(`[data-a=mg][data-k=${k}]`);return b&&!b.disabled};
  return [s.trust<60&&'meal',s.heat>=20&&'low',s.money<900&&'rent','meal','low','rent'].filter(Boolean).find(can)},s);await click(`[data-a=mg][data-k=${k}]`)};
// แผ่นคนที่สิบสอง: ขีดชื่อที่มีหลักฐานครบ แล้วตั้งชื่อ (ถูกไม่เสียเวลา ตรวจว่าช่วงไม่ขยับ)
const MIS=[['boonma','alive','boonAlive'],['chai','scar','chaiHip','bodyScar'],['sit','age','sitAge','bodyAge'],['porn','tall','pornTall','bodyTall'],['dang','date','dangDate','arrive']];
const ident=async()=>{const s=await S();if(s.phase!=='play'||s.slot>2||!has(s,'missList'))return;const cc=s.cc||{out:{}};if(cc.name)return;
  const todo=MIS.filter(m=>!cc.out[m[0]]&&has(s,...m.slice(2)));const naming=Object.keys(cc.out).length+todo.length===5&&has(s,'mirrorLow','terdAge','appendix','bodyTall','bodyAge','bodyScar');
  if(!todo.length&&!naming)return;
  await click('[data-tab=dorm]');await click('[data-a=sheet][data-s=ident]');
  for(const [w,part,ev] of todo){await click(`#sheet [data-k=who][data-v=${w}]`);await click(`#sheet [data-k=part][data-v=${part}]`);await click(`#sheet [data-k=ev][data-v=${ev}]`);await click('#sheet [data-k=ask]');
    const z=await S();if(!z.cc.out[w])throw new Error('ขีด '+w+' ไม่ผ่าน');plan.push('ว'+z.day+' ขีด '+w)}
  if(naming){for(const c of ['mirrorLow','terdAge','appendix'])await click(`#sheet [data-k=fit][data-v=${c}]`);await click('#sheet [data-k=name]');const z=await S();if(!z.cc.name)throw new Error('ตั้งชื่อไม่ผ่าน');plan.push('ว'+z.day+' ตั้งชื่อ')}
  const z=await S();if(cost(s,z))throw new Error('ขีดถูกแต่เสียเวลา');if(z.cc.miss)throw new Error('miss');
  await p.evaluate(()=>document.querySelector('#sheet [data-a=close]')?.click())};
let asked=0;
try{
 for(let i=0;i<60;i++){
  await adv(picks);await ident();let s=await S();
  if(s.day>=7&&s.cc&&s.cc.name)break;if(s.phase==='accuse')break;
  if(R.care&&s.day>=2&&s.cc&&s.cc.name&&!s.flags.told&&!asked){await click('[data-tab=dorm]');await click('[data-a=act][data-id=tellAum]');asked=1;await adv(picks);const z=await S();if(!z.flags.told)throw new Error('tellAum ไม่ตั้งธง');used+=cost(s,z);plan.push('ว'+s.day+' tellAum');continue}
  let done=false;
  for(const [want,q] of TASKS){if(!want(s))continue;if(!await open(q))continue;
    await click(q.sel);if(q.ans)await click('[data-a=ans][data-k=g]');await adv(picks);const z=await S();used+=cost(s,z);plan.push('ว'+s.day+'.'+(s.slot+1)+' '+q.label);done=true;break}
  if(!done){await spare();await adv(picks);free+=cost(s,await S())}}
 await adv(picks);await ident();
 const pre=await S();
 if(pre.day!==7)throw new Error('ไม่ได้ยื่นวันที่ 7 (ว'+pre.day+')');
 if(!pre.cc||!pre.cc.name)throw new Error('ยังไม่ได้ตั้งชื่อ '+JSON.stringify(pre.cc)+' clues '+pre.clues);
 if(pre.flags.hold!==R.hold)throw new Error('hold '+pre.flags.hold);if(pre.flags.told!==R.told)throw new Error('told '+pre.flags.told);
 if(!!pre.flags.boonEarly!==!!R.care)throw new Error('boonEarly '+pre.flags.boonEarly);if(!pre.flags.primSafe)throw new Error('ไม่มี primSafe');
 const f=await p.evaluate(()=>__fill({boss:'kwan',who:'terd',where:'gen',how:'smoke',why:'meter'}));if(f.length)throw new Error('ช่องสรุปที่เลือกไม่ได้ '+f);
 if(!await p.evaluate(()=>__submit()))throw new Error('ยื่นไม่ได้');
 const s=await adv(picks),k=await p.evaluate(()=>['boss','hand'].map(k=>CASE.cnt(__game.S,k))),v=await p.evaluate(()=>(document.querySelector('.verdict')?.textContent||'').replace(/\s+/g,' '));
 const ach=await p.evaluate(()=>localStorage.getItem('dormcase_ach'));
 const ok=s.end?.id==='best'&&(!R.care||/s13_early/.test(ach))&&/s13_prim/.test(ach);if(!ok)bad++;
 console.log(ok?'ok  ':'FAIL',name,'→',s.end?.id,'สรุปถูก',s.sub&&s.sub.n,'ลงมือจริง boss',k[0],'คนรับร่าง hand',k[1],'hold',s.flags.hold,'told',s.flags.told,'ไว้ใจ',s.trust,'จับตา',s.heat,'เงิน',s.money,'ach',ach);
 console.log('     ยื่นวันที่',pre.day,'· ใช้ช่วงกับคดี',used,'· ช่วงว่างที่เอาไปดูแลหอ',free,'จาก 21');
 console.log('     เส้นทาง:',plan.join(' | '));
 if(!ok)console.log('     ',v.slice(0,300));
}catch(e){console.log('FAIL',name,e.message);console.log('     เส้นทางที่ไปได้:',plan.join(' | '));bad++}
if(errs.length){console.log('errors:',errs);bad++}
await b.close()}
console.log(bad?'FAIL '+bad+' เส้นทาง':'ผ่านทุกเส้นทาง');process.exit(bad?1:0)})();
