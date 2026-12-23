// node tests/route_s12.js [ชื่อเส้นทาง ...]  เส้นทางจบดีที่สุดของ s12 ผ่านปุ่มจริงตั้งแต่วันที่ 1 ถึง 7 ไม่แตะสถานะ (ข้ามมินิเกมโดยจ่ายราคาข้าม)
// nuan = ด่าน ป้านวลเฝ้าเตียง · im = หลักฐานคนละทาง สารวัตรส่งคนเฝ้าเตียง แผ่นใต้ได้จากการคุยกับธาร · ev = เส้นเดียวกับ nuan แต่เปิดเหตุสุ่ม
// early = เดินครบแล้วยื่นวันที่ 5 ก่อนคืนเลือกคนเฝ้าเตียง (ต้องได้ found) · ทุกเส้นพิมพ์จำนวนช่วงที่ใช้จริงและช่วงที่ว่าง
const H=require('./h11');
const WANT=process.argv.slice(2);
(async()=>{let bad=0;
const ROUTES={
 nuan:{q:'&norand=1',picks:{m1:2,n6:0},end:'best'},
 im:{q:'&norand=1',picks:{m1:0,n3:2,n6:1,n5:1},end:'best'},
 ev:{q:'&seed=7',picks:{m1:1,n6:0},end:'best'},
 early:{q:'&norand=1',picks:{m1:1},end:'found',early:1}};
for(const name of Object.keys(ROUTES)){if(WANT.length&&!WANT.includes(name))continue;const R=ROUTES[name];
const {b,p,boot,S,click,adv,errs}=await H('?nostat=1&nomg=1'+R.q,420,'s12');await boot();
const picks={m1b:0,m2:0,m3:0,m4:0,m5:0,m6:0,m7:1,n1:0,n2:1,n3:0,n4:0,n5:0,n6:0,f1:0,f2:0,f3:0,f4:0,...R.picks};
let used=0,free=0;const plan=[];
const need=async(c,t)=>{const s=await S();if(!c(s))throw new Error(t+' d'+s.day+' s'+s.slot+' · '+(s.last&&s.last.text||'').slice(0,160))};
const step=async(label,fn,spare)=>{await adv(picks);const a=await S();await fn();const z=await S();const cost=(z.day-a.day)*3+z.slot-a.slot;
  // ปิดวันแล้ว (dusk) slot ยังเป็น 3 ของวันเดิม จึงนับได้ตรง
  if(cost){if(spare)free+=cost;else used+=cost;plan.push('ว'+a.day+'.'+(a.slot+1)+' '+label)}await adv(picks)};
const ins=(id,clue)=>step('ตรวจ '+id,async()=>{await click('[data-tab=dorm]');await click(`[data-a=ins][data-id=${id}]`);if(clue)await need(s=>s.clues.includes(clue),'ตรวจ '+id+' ไม่ได้ '+clue)});
const talk=(w,clue,k='g')=>step('คุย '+w,async()=>{await click('[data-tab=people]');await click(`[data-a=talk][data-w=${w}]`);await click(`[data-a=ans][data-k=${k}]`);if(clue)await need(s=>s.clues.includes(clue),'คุย '+w+' ไม่ได้ '+clue)});
const pact=(w,part,ev,way)=>step('คำสัญญา '+w,async()=>{await click('[data-tab=dorm]');await click('[data-a=sheet][data-s=pact]');
  await click(`#sheet [data-k=who][data-v=${w}]`);await click(`#sheet [data-k=part][data-v=${part}]`);await click(`#sheet [data-k=ev][data-v=${ev}]`);await click(`#sheet [data-k=way][data-v=${way}]`);await click('#sheet [data-k=ask]');
  await need(s=>s.cc&&s.cc.p[w]===1,'คำสัญญา '+w+' ไม่แตก');await p.evaluate(()=>document.querySelector('#sheet [data-a=close]')?.click())});
// ช่วงว่าง: ใช้ปุ่มดูแลหอที่กดได้ (ไม่เกี่ยวกับคดี) เพื่อให้วันเดินต่อ
const spare=()=>step('ว่าง (ดูแลหอ)',async()=>{await click('[data-tab=dorm]');const s=await S();const k=await p.evaluate(s=>{const can=k=>{const b=document.querySelector(`[data-a=mg][data-k=${k}]`);return b&&!b.disabled};
  return [s.trust<60&&'meal',s.heat>=20&&'low',s.money<900&&'rent','meal','low','rent'].filter(Boolean).find(can)},s);await click(`[data-a=mg][data-k=${k}]`)},1);
const toDay=async d=>{for(let i=0;i<30;i++){await adv(picks);if((await S()).day>=d)return;await spare()}};
const log=[];
try{
 await adv(picks);
 if(name!=='im'){
  // วันที่ 1: ด่าน (นกหวีด) นาวินเล่าก่อนถาม
  await ins('gate','whistle');await talk('nawin','firstSay');await talk('ohm');
  await ins('r209','pact');
  await pact('mild','s1','whistle','safe');await talk('ohm','ohmFake');await pact('ohm','s2','ohmFake','truth');await pact('tarn','s3','gateDown','safe');await pact('keng','s4','phoneBack','friend');
  await ins('camp','phoneBox');await ins('camp','tireMud');
  await ins('yard','waterBill');await ins('yard','truckWash');await ins('yard','fuelSlip');
  await pact('phu','s4','stepApp','truth').catch(async e=>{await toDay(4);await pact('phu','s4','stepApp','truth')});
  await ins('yard','staffShirt');
  await ins('clinic','ploySeen');await ins('clinic','ployTell');
  // ยื่นเร็ว: หลักฐานครบเกณฑ์แล้ว ไม่ต้องตรวจคลินิกต่อ
  if(!R.early){await ins('clinic','clinicForm');await ins('clinic','insCard')}
 }else{
  // ทางที่สอง: สันฝาย ป้าแมวกับสารวัตร (ไปคลินิกด้วยใบเคลม ไม่ใช้ใบเสร็จน้ำมันและไม่เข้าโรงรถหาใบเสร็จ)
  await ins('gate','whistle');await ins('weir','candleWax');await pact('mild','s1','candleWax','safe');
  await ins('weir','wetRope');await pact('ohm','s2','wetRope','truth');
  await pact('tarn','s3','ployGone','safe');await pact('keng','s4','phoneBack','friend');await talk('nawin','firstSay');
  await talk('pamaew');await talk('pamaew','ployGone');await ins('camp','phoneBox');await ins('camp','tireMud');await talk('pamaew','danBro');
  await toDay(4);await pact('phu','s4','stepApp','truth');
  await talk('im');await talk('im','redSoil');
  if((await S()).slot===2)await ins('yard','waterBill');
  await talk('im','insCard');
  await ins('clinic','ploySeen');await ins('clinic','ployTell');
  if(!(await S()).clues.includes('waterBill'))await ins('yard','waterBill');
  await ins('gate','groupPhoto');
  // แผ่นใต้: ฉากวันที่ 3 ไม่ได้ขอไว้ (ขอดูเลย) จึงถามธารเอง
  await talk('tarn');await talk('tarn');await talk('tarn','underSheet');
 }
 if(!R.early)await toDay(7);else await toDay(5);
 await adv(picks);await need(s=>R.early?s.day===5:s.day===7&&['nuan','im'].includes(s.flags.bed),'วันหรือคนเฝ้าเตียงไม่ตรง '+JSON.stringify((await S()).flags));
 const pre=await S();
 const f=await p.evaluate(()=>__fill({boss:'nawin',at:'clinic',by:'truck',ext:'dan',why:'paper'}));if(f.length)throw new Error('ช่องสรุปที่เลือกไม่ได้ '+f);
 if(!await p.evaluate(()=>__submit()))throw new Error('ยื่นไม่ได้');
 const s=await adv(picks),n=await p.evaluate(()=>['boss','hand'].map(k=>CASE.cnt(__game.S,k))),v=await p.evaluate(()=>(document.querySelector('.verdict')?.textContent||'').replace(/\s+/g,' '));
 const ok=s.end?.id===R.end;if(!ok)bad++;
 const left=21-used-free;
 console.log(ok?'ok  ':'FAIL',name,'→',s.end?.id,'สรุปถูก',s.sub&&s.sub.n,'ลงมือ',n[0],'พาไปซ่อน',n[1],'เตียง',s.flags.bed||'-','ไว้ใจ',s.trust,'จับตา',s.heat,'เงิน',s.money);
 console.log('     ยื่นวันที่',pre.day,'· ใช้ช่วงกับคดี',used,'· ช่วงว่างที่เอาไปดูแลหอ',free,'· ยังไม่ได้ใช้ตอนยื่น',left,'· ว่างรวม',21-used,'จาก 21');
 console.log('     เส้นทาง:',plan.filter(x=>!x.includes('ว่าง')).join(' | '));
 if(!ok)console.log('     ',v.slice(0,300));
 if(R.early)console.log('     ข้อความบอกเหตุ:',v.slice(0,400));
}catch(e){console.log('FAIL',name,e.message);console.log('     เส้นทางที่ไปได้:',plan.join(' | '));bad++}
if(errs.length){console.log('errors:',errs);bad++}
await b.close()}
console.log(bad?'FAIL '+bad+' เส้นทาง':'ผ่านทุกเส้นทาง');process.exit(bad?1:0)})();
