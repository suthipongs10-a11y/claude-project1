// node tests/route_s26.js [clean|late]  เส้นทางจบดีที่สุดของ s26 ผ่านปุ่มจริงตั้งแต่ห้าทุ่ม ไม่แตะสถานะ ไม่จับโกหก ไม่พึ่งมินิเกม
// clean = ดูก้นช่องกับดาดฟ้าทันก่อนถูกปิด รับสายเบอร์แปลกตอนตีสี่ · late = ไปไม่ทัน ใช้รูปของลุงปั้นกับกุญแจดาดฟ้า ไม่รับเบอร์แปลก แล้วโทรกลับเอง
const H=require('./h11'),{TRUE}=require('./lib'),WANT=process.argv.slice(2);
(async()=>{let bad=0;for(const name of ['clean','late']){if(WANT.length&&!WANT.includes(name))continue;
const {b,p,boot,S,click,adv,errs}=await H('?nostat=1&nomg=1&norand=1',420,'s26');await boot();
const lt=name==='late',picks={m1:0,m1b:1,m1c:0,c_ring:1,c_test:1,c_dark:0,c_real:lt?1:0,c_meet:0,n1:0,n2:1,n3:0,n4:1,n5:0,mo2:0,mo4:0,mo6:0,pb1:0,pb2:0,pk1:0};
const has=(s,...c)=>c.every(x=>s.clues.includes(x)),no=c=>s=>!has(s,c);
const ins=id=>({label:'ตรวจ '+id,sel:`[data-a=ins][data-id=${id}]`,tab:'dorm'}),talk=(w,k)=>({label:'คุย '+w,sel:`[data-a=talk][data-w=${w}]`,tab:'people',ans:k||'g'}),act=id=>({label:'ทำ '+id,sel:`[data-a=act][data-id=${id}]`,tab:'dorm'});
const TASKS=[[s=>s.cond<34&&s.flags.stop!=s.day,act('stop')],[s=>s.heat>=60&&!s.flags.open&&!has(s,'live371'),act('open')],[s=>s.heat>=46&&s.flags.song!=s.day,act('song')],[s=>s.heat>=(lt?84:99)&&s.money>=260&&s.flags.rice!=s.day,act('rice')],
 [s=>!lt&&!has(s,'buttset'),ins('shaft')],[s=>!lt&&!has(s,'grateUp'),ins('shaft')],[s=>!lt&&!has(s,'pumpHum'),ins('roof')],[no('block26'),ins('desk')],[no('blackThread'),ins('exch')],[no('live371'),ins('exch')],[no('visitBook'),ins('guard')],[no('watch14'),talk('im')],[no('zincRain'),ins('hall')],[no('ladderPalm'),ins('hall')],[no('liftFour'),ins('guard')],
 [s=>lt&&!has(s,'grateUp'),act('pics')],[s=>lt&&!has(s,'pumpHum'),act('roofkey')],[no('photoNum'),ins('desk')],[s=>lt&&!s.flags.real,act('callreal')],[no('thonNote'),ins('desk')],[no('key404'),ins('office')],[no('tape9'),talk('sadap')],[s=>has(s,'roomFour')&&!has(s,'nest404'),ins('r404')],[no('tasHome'),ins('office')],[no('order30'),talk('pamaew')],[no('basSaw'),talk('bas')],[no('black7'),ins('desk')]];
const usable=q=>p.evaluate(q=>{document.querySelector(`[data-tab=${q.tab}]`)?.click();const b=document.querySelector(q.sel);return !!b&&!b.disabled},q),plan=[];
const go=async q=>{await click(q.sel);if(q.ans)await click(`[data-a=ans][data-k=${q.ans}]`);await adv(picks)};
const kx=(k,v)=>click(`#sheet [data-a=kx][data-k=${k}]`+(v!=null?`[data-v="${v}"]`:''));
const sound=async()=>{const s=await S();if(s.phase!=='play'||has(s,'voiceless')||!has(s,'pumpHum','zincRain','liftFour'))return;const run=has(s,'roomFour');if(run&&!has(s,'key404'))return;
  await click('[data-tab=dorm]');await click('[data-a=sheet][data-s=sound]');if(!run){await kx('room',303);await kx('cross');await kx('room',404);await kx('run')}else{await kx('w','tas');await kx('c','key404');await kx('ok')}
  const z=await S();if(z.hr!==s.hr)throw new Error('แผ่นกินเวลา '+(z.last||{}).text);await p.evaluate(()=>document.querySelector('#sheet [data-a=close]')?.click());plan.push(s.hr+' ผังตึก')};
try{for(let i=0;i<60;i++){await adv(picks);await sound();await sound();const s=await S();if(s.phase!=='play')break;
  const n=await p.evaluate(()=>[CASE.cnt(__game.S,'boss'),CASE.cnt(__game.S,'hand')]);
  if(s.hr>=(lt?29:26)&&n[0]>=14&&n[1]>=9&&has(s,'voiceless','bellPanel','photoNum','ladderPalm','basSaw')&&s.flags.real&&s.cond>=30)break;
  let done=0;for(const [w,q] of TASKS){if(!w(s)||!await usable(q))continue;await go(q);plan.push(s.hr+'['+s.cond+'/'+s.heat+'] '+q.label);done=1;break}
  if(!done)for(const q of [act('help'),act('stop'),act('song'),act('rice'),...['lungpan','pamaew','lamun','bas','mild','v1','sadap','nine','im','tas'].map(w=>talk(w)),act('idle')])if(await usable(q)){await go(q);plan.push(s.hr+' ว่าง:'+q.label);done=1;break}
  if(!done)throw new Error('ไม่มีอะไรให้ทำ')}
 await adv(picks);const pre=await S();const f=await p.evaluate(t=>__fill(t),TRUE.s26);if(f.length)throw new Error('ช่องสรุปไม่มีตัวเลือก '+f+' · '+pre.clues.join(' '));
 if(!await p.evaluate(()=>__submit()))throw new Error('ยื่นไม่ได้ hr '+pre.hr);await adv({f1:0,f2:lt?0:1,pa1:1,pa2:0,pa3:1,f3:0,f4:0});const e=await S();
 console.log(e.end&&e.end.id==='best'?'ok  ':'FAIL',name,JSON.stringify(e.end),'ยื่นตอนหน่วย',pre.hr,'แบต',pre.cond,'รู้ตัว',pre.heat,'ไว้ใจ',pre.trust,'เงิน',pre.money,'หลักฐาน',pre.clues.length,await p.evaluate(c=>['boss','hand'].map(k=>c.filter(x=>CASE.C[x][k]).join(',')).join(' | '),pre.clues),JSON.stringify(pre.flags),'\n   ',plan.join(' · '));if(!e.end||e.end.id!=='best')bad++}catch(e){bad++;const s=await S();console.log('FAIL',name,e.message.slice(0,400),'\n',plan.join(' · '),'\n',JSON.stringify({hr:s.hr,cond:s.cond,heat:s.heat,trust:s.trust,ph:s.phase,node:s.node,end:s.end,flags:s.flags}),s.clues.join(' '))}
if(errs.length){bad++;console.log(errs)}await b.close()}process.exit(bad?1:0)})();
