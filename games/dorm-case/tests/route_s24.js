// node tests/route_s24.js [clean|signed]  เส้นทางจบดีที่สุดของ s24 ผ่านปุ่มจริงตั้งแต่หกโมงเย็น ไม่แตะสถานะ ไม่จับโกหก ไม่พึ่งมินิเกม
// clean = ไม่เซ็นใบรับรองเปล่า ลงหมู่บ้านทันน้ำ · signed = เซ็นแล้วขอคืน ลงบ้านเลขที่เจ็ดไม่ทัน ใช้แหของลุงเชย ให้ป้านิภาอ่าน
const H=require('./h11'),{TRUE}=require('./lib'),WANT=process.argv.slice(2);
(async()=>{let bad=0;for(const name of ['clean','signed']){if(WANT.length&&!WANT.includes(name))continue;
const {b,p,boot,S,click,adv,errs}=await H('?nostat=1&nomg=1&norand=1',420,'s24');await boot();
const sg=name==='signed',picks={m1:0,m1b:0,m1c:1,c_first:sg?0:1,c_bell:sg?2:1,c_house:1,c_klin:0,c_lamp:0,n1:1,n2:1,n3:sg?1:0,n4:1,n5:1,mo2:0,mo4:0,mo6:1,pp1:0,pp2:1,pm1:1,pz1:3};
const has=(s,...c)=>c.every(x=>s.clues.includes(x)),no=c=>s=>!has(s,c);
const ins=id=>({label:'ตรวจ '+id,sel:`[data-a=ins][data-id=${id}]`,tab:'dorm'}),talk=(w,k)=>({label:'คุย '+w,sel:`[data-a=talk][data-w=${w}]`,tab:'people',ans:k||'g'}),act=id=>({label:'ทำ '+id,sel:`[data-a=act][data-id=${id}]`,tab:'dorm'});
const TASKS=[[s=>sg&&s.flags.signed&&!s.flags.unsign&&s.money>=650,act('unsign')],[s=>s.cond<34&&s.flags.dry!=s.day,act('dry')],[s=>s.heat>=60&&!s.flags.rope&&s.hr<17,act('rope')],[s=>s.heat>=(s.hr<17?44:66)&&s.flags.chess!=s.day,act('chess')],
 [no('house43'),ins('h43')],[no('klinNight'),talk('klin','p')],[no('payTen'),ins('hall')],[no('payTen'),act('ledger')],[no('headRound'),talk('tawan')],[no('stoveCold'),ins('kit')],[no('aloeNote'),ins('kit')],[no('klinWalk'),talk('choei')],[no('klinSlip'),talk('klin')],[s=>!sg&&!has(s,'keyH7'),ins('kit')],[s=>!sg&&!has(s,'hammer'),ins('h7')],
 [no('noteStuck'),ins('evid')],[no('payRow'),ins('front')],[no('page43'),ins('evid')],[no('sootLeft'),ins('r12')],[no('floorRing'),ins('r12')],[no('negRow'),ins('dark')],[no('mirrorShot'),ins('dark')],[no('chotLight'),talk('chot')],[no('lampOil'),ins('store')],[no('lampOld'),ins('store')],
 [no('wasanNight'),talk('wasan')],[no('loetNight'),talk('loet')],[no('kampNight'),act('kpast')],[no('klinSlip'),talk('klin')],[s=>!sg&&has(s,'lampMan')&&!has(s,'matTied'),ins('dark')],[no('darkPot'),talk('klin')],[no('wasanPant'),talk('wasan')],[no('hammer'),act('net')],[no('joiSleep'),talk('joi')],[no('joiBag'),talk('joi')],[no('nipaBoy'),talk('nipa')],[no('matTied'),ins('dark')],[no('joiSlip'),talk('joi')]];
const usable=q=>p.evaluate(q=>{document.querySelector(`[data-tab=${q.tab}]`)?.click();const b=document.querySelector(q.sel);return !!b&&!b.disabled},q),plan=[];
const go=async q=>{await click(q.sel);if(q.ans)await click(`[data-a=ans][data-k=${q.ans}]`);await adv(picks)};
const kx=(k,v)=>click(`#sheet [data-a=kx][data-k=${k}]`+(v!=null?`[data-v="${v}"]`:''));
const light=async()=>{const s=await S();if(s.phase!=='play'||has(s,'lampMan')||!has(s,'lampOil'))return;const LS=await p.evaluate(()=>CASE.LS.map(x=>[x[0],x[3]]));if(LS.some(x=>!has(s,x[0])))return;
  await click('[data-tab=dorm]');await click('[data-a=sheet][data-s=light]');for(const [c,w] of LS){await kx('sc',c);for(const x of w)await kx('pp',x)}await kx('run');await kx('w','joi');await kx('c','lampOil');await kx('ok');
  const z=await S();if(z.hr!==s.hr)throw new Error('แผ่นกินเวลา '+(z.last||{}).text);if(!has(z,'lampMan'))throw new Error('ไม่ได้ lampMan');await p.evaluate(()=>document.querySelector('#sheet [data-a=close]')?.click());plan.push(s.hr+' แผ่นแสง')};
try{for(let i=0;i<60;i++){await adv(picks);await light();const s=await S();if(s.phase!=='play')break;
  const n=await p.evaluate(()=>[CASE.cnt(__game.S,'boss'),CASE.cnt(__game.S,'hand')]);
  if(s.hr>=26&&n[0]>=8&&n[1]>=6&&(has(s,'matTied')||has(s,'scarRing')||has(s,'joiSlip'))&&has(s,'lampMan','page43','joiBag','nipaBoy')&&!(s.flags.signed&&!s.flags.unsign)&&s.cond>=30)break;
  let done=0;for(const [w,q] of TASKS){if(!w(s)||!await usable(q))continue;await go(q);plan.push(s.hr+'['+s.cond+'/'+s.heat+'] '+q.label);done=1;break}
  if(!done)for(const q of [act('help'),act('dry'),act('chess'),act('soup'),...['joi','choei','nammon','tawan','nipa','loet','klin','chot','kampon','wasan'].map(w=>talk(w))])if(await usable(q)){await go(q);plan.push(s.hr+' ว่าง:'+q.label);done=1;break}
  if(!done)throw new Error('ไม่มีอะไรให้ทำ')}
 await adv(picks);const pre=await S();const f=await p.evaluate(t=>__fill(t),TRUE.s24);if(f.length)throw new Error('ช่องสรุปไม่มีตัวเลือก '+f+' · '+pre.clues.join(' '));
 if(!await p.evaluate(()=>__submit()))throw new Error('ยื่นไม่ได้ hr '+pre.hr);await adv({f1:0,f2:sg?1:0,pj1:0,pj2:3,pj3:2,f3:sg?1:0,f4:0});const e=await S();
 console.log(e.end&&e.end.id==='best'?'ok  ':'FAIL',name,JSON.stringify(e.end),'ยื่นตอนหน่วย',pre.hr,'แห้ง',pre.cond,'เร่ง',pre.heat,'ไว้ใจ',pre.trust,'เงิน',pre.money,'หลักฐาน',pre.clues.length,await p.evaluate(c=>['boss','hand'].map(k=>c.filter(x=>CASE.C[x][k]).join(',')).join(' | '),pre.clues),JSON.stringify(pre.flags),'\n   ',plan.join(' · '));if(!e.end||e.end.id!=='best')bad++}catch(e){bad++;const s=await S();console.log('FAIL',name,e.message.slice(0,400),'\n',plan.join(' · '),'\n',JSON.stringify({hr:s.hr,cond:s.cond,heat:s.heat,trust:s.trust,ph:s.phase,node:s.node,end:s.end}),s.clues.join(' '))}
if(errs.length){bad++;console.log(errs)}await b.close()}process.exit(bad?1:0)})();
