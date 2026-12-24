// node tests/route_s25.js [clean|late]  เส้นทางจบดีที่สุดของ s25 ผ่านปุ่มจริงตั้งแต่ห้าโมงเย็น ไม่แตะสถานะ ไม่จับโกหก ไม่พึ่งมินิเกม
// clean = ดูแก้ว เก้าอี้ เวที ทันก่อนถูกเก็บ เรียงได้อ่านแผ่นสุดท้ายในโรงพิมพ์ · late = เซ็นใบรับโล่ ไปไม่ทัน ใช้ถุงขยะกับรถกระบะ เรียงอ่านกลางลาน
const H=require('./h11'),{TRUE}=require('./lib'),WANT=process.argv.slice(2);
(async()=>{let bad=0;for(const name of ['clean','late']){if(WANT.length&&!WANT.includes(name))continue;
const {b,p,boot,S,click,adv,errs}=await H('?nostat=1&nomg=1&norand=1',420,'s25');await boot();
const lt=name==='late',picks={m1:lt?0:1,m1b:0,m1c:1,c_home:0,c_rain:lt?1:0,c_trap:0,c_poison:0,c_song:0,n1:0,n2:0,n3:1,n4:1,n5:0,mo2:0,mo4:0,mo6:0,pc1:0,pc2:0,pe1:0,pe2:0};
const has=(s,...c)=>c.every(x=>s.clues.includes(x)),no=c=>s=>!has(s,c);
const ins=id=>({label:'ตรวจ '+id,sel:`[data-a=ins][data-id=${id}]`,tab:'dorm'}),talk=(w,k)=>({label:'คุย '+w,sel:`[data-a=talk][data-w=${w}]`,tab:'people',ans:k||'g'}),act=id=>({label:'ทำ '+id,sel:`[data-a=act][data-id=${id}]`,tab:'dorm'});
const TASKS=[[s=>s.cond<34&&s.flags.stop!=s.day,act('stop')],[s=>s.heat>=60&&!s.flags.open&&!has(s,'lastSheet'),act('open')],[s=>s.heat>=46&&s.flags.song!=s.day,act('song')],
 [s=>!lt&&!has(s,'hatDry'),ins('seat')],[s=>!lt&&!has(s,'hatGold'),ins('seat')],[no('sriSaw'),talk('sri')],[no('phumDont'),talk('phum')],[no('phTon'),talk('ton')],[no('phMod'),talk('mod')],[no('phPhum'),talk('phum')],[no('sequin'),ins('press')],[no('stick'),ins('press')],
 [s=>!lt&&!has(s,'ribbon'),ins('stage')],[s=>!lt&&!has(s,'redSlip'),ins('stage')],[no('three'),ins('evid')],[no('star41'),ins('gold')],[no('joinAt'),ins('sound')],[no('cicada'),talk('ton')],[no('playLog'),ins('sound')],[no('euaSleep'),talk('eua')],[no('plan1'),ins('office')],[s=>lt&&!has(s,'hatDry'),act('bag')],[s=>lt&&!has(s,'ribbon'),act('truck')],[no('four'),ins('press')],[no('line4'),ins('press')],[no('lastSheet'),ins('press')],[s=>!lt&&!s.flags.read&&(s.talk.riang||0)<3,talk('riang')],[no('towel'),ins('office')],[no('claim63'),ins('office')],[no('woundOld'),ins('evid')],[no('euaWhy'),talk('sri')]];
const usable=q=>p.evaluate(q=>{document.querySelector(`[data-tab=${q.tab}]`)?.click();const b=document.querySelector(q.sel);return !!b&&!b.disabled},q),plan=[];
const go=async q=>{await click(q.sel);if(q.ans)await click(`[data-a=ans][data-k=${q.ans}]`);await adv(picks)};
const kx=(k,v)=>click(`#sheet [data-a=kx][data-k=${k}]`+(v!=null?`[data-v="${v}"]`:''));
const party=async()=>{const s=await S();if(s.phase!=='play'||has(s,'gap50')||!has(s,'phTon','phPhum','phMod'))return;const run=(s.ph||{}).run;
  if(run&&!has(s,'deadVoice')&&!has(s,'star41'))return;if(has(s,'deadVoice')&&!has(s,'playLog'))return;
  await click('[data-tab=dorm]');await click('[data-a=sheet][data-s=party]');if(!run){for(const q of await p.evaluate(()=>CASE.PHS.map(q=>q.id))){await kx('see',q);await kx('add',q)}await kx('run')}
  else if(!has(s,'deadVoice')){await kx('a','a41');await kx('c','star41');await kx('voice')}else{await kx('w','nuay');await kx('c','playLog');await kx('ok')}
  const z=await S();if(z.hr!==s.hr)throw new Error('แผ่นกินเวลา '+(z.last||{}).text);await p.evaluate(()=>document.querySelector('#sheet [data-a=close]')?.click());plan.push(s.hr+' รูปคืนนี้')};
try{for(let i=0;i<60;i++){await adv(picks);await party();await party();const s=await S();if(s.phase!=='play')break;
  const n=await p.evaluate(()=>[CASE.cnt(__game.S,'boss'),CASE.cnt(__game.S,'hand')]);
  if(s.hr>=26&&n[0]>=11&&n[1]>=8&&(has(s,'woundOld')||has(s,'sriSaw'))&&has(s,'gap50','lastSheet','line4')&&(lt||s.flags.read)&&s.cond>=30)break;
  let done=0;for(const [w,q] of TASKS){if(!w(s)||!await usable(q))continue;await go(q);plan.push(s.hr+'['+s.cond+'/'+s.heat+'] '+q.label);done=1;break}
  if(!done)for(const q of [act('help'),act('stop'),act('song'),act('rice'),...['pond','leng','eua','nuay','riang','boon','sri','ton','phum','mod'].map(w=>talk(w))])if(await usable(q)){await go(q);plan.push(s.hr+' ว่าง:'+q.label);done=1;break}
  if(!done)throw new Error('ไม่มีอะไรให้ทำ')}
 await adv(picks);const pre=await S();const f=await p.evaluate(t=>__fill(t),TRUE.s25);if(f.length)throw new Error('ช่องสรุปไม่มีตัวเลือก '+f+' · '+pre.clues.join(' '));
 if(!await p.evaluate(()=>__submit()))throw new Error('ยื่นไม่ได้ hr '+pre.hr);await adv({f1:0,f2:lt?1:0,pa1:0,pa2:1,pa3:1,f3:lt?0:1,f4:0});const e=await S();
 console.log(e.end&&e.end.id==='best'?'ok  ':'FAIL',name,JSON.stringify(e.end),'ยื่นตอนหน่วย',pre.hr,'งาน',pre.cond,'กลับ',pre.heat,'ไว้ใจ',pre.trust,'เงิน',pre.money,'หลักฐาน',pre.clues.length,await p.evaluate(c=>['boss','hand'].map(k=>c.filter(x=>CASE.C[x][k]).join(',')).join(' | '),pre.clues),JSON.stringify(pre.flags),'\n   ',plan.join(' · '));if(!e.end||e.end.id!=='best')bad++}catch(e){bad++;const s=await S();console.log('FAIL',name,e.message.slice(0,400),'\n',plan.join(' · '),'\n',JSON.stringify({hr:s.hr,cond:s.cond,heat:s.heat,trust:s.trust,ph:s.phase,node:s.node,end:s.end}),s.clues.join(' '))}
if(errs.length){bad++;console.log(errs)}await b.close()}process.exit(bad?1:0)})();
