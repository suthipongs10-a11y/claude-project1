// node tests/route_s23.js [clean|signed]  เส้นทางจบดีที่สุดของ s23 ผ่านปุ่มจริงตั้งแต่เจ็ดโมงเช้า ไม่แตะสถานะ ไม่จับโกหก ไม่พึ่งมินิเกม
// clean = ไม่เซ็นใบเปล่า ห้องถูกปิดแล้วยกหูโทรศัพท์ · signed = เซ็นแล้วขอคืน ห้องถูกปิดแล้วถือเทียนหาลม
const H=require('./h11'),{TRUE}=require('./lib'),WANT=process.argv.slice(2);
(async()=>{let bad=0;for(const name of ['clean','signed']){if(WANT.length&&!WANT.includes(name))continue;
const {b,p,boot,S,click,adv,errs}=await H('?nostat=1&nomg=1&norand=1',420,'s23');await boot();
const sg=name==='signed',picks={m1:0,m1b:1,m1c:1,c_sign:sg?0:1,c_test:0,c_shut:sg?0:1,c_loet:0,c_boat:0,n1:0,n2:0,n3:0,n4:0,n5:0,mo2:0,mo4:0,mo6:0,pb1:0,pb2:0};
const has=(s,...c)=>c.every(x=>s.clues.includes(x));
const ins=id=>({label:'ตรวจ '+id,sel:`[data-a=ins][data-id=${id}]`,tab:'dorm'}),talk=w=>({label:'คุย '+w,sel:`[data-a=talk][data-w=${w}]`,tab:'people',ans:1}),act=id=>({label:'ทำ '+id,sel:`[data-a=act][data-id=${id}]`,tab:'dorm'});
const no=c=>s=>!has(s,c);
const TASKS=[[s=>sg&&s.flags.signed&&!s.flags.unsign,act('unsign')],[s=>s.cond<44&&s.flags.fan!=s.day,act('fan')],[s=>s.heat>=(has(s,'softWall')?72:46)&&s.flags.stall!=s.day,act('stall')],
 [no('outLen'),ins('out')],[no('inSum'),ins('corr')],[no('shoeKnot'),ins('r13')],[no('chairMark'),ins('r13')],[no('trowelH'),talk('tawan')],[no('hwanBook'),act('book')],[no('softWall'),act('ekok')],[no('softWall'),ins('r13')],
 [no('newSoot'),ins('r12')],[no('phone12'),ins('r12')],[no('genLog'),ins('gen')],[no('damper'),ins('gen')],[no('kitAir'),talk('klin')],[no('linenClean'),ins('linen')],[no('callBill'),ins('swit')],
 [no('planOld'),ins('doff')],[no('tapeMatch'),ins('doff')],[no('genKey'),ins('doff')],[no('cuffSoot'),ins('linen')],[no('blankWit'),ins('tdesk')],[no('docCall'),ins('tdesk')],[no('signTwin'),act('twin')],[no('loetMason'),talk('loet')],[no('hwanLetter'),talk('nipa')],[no('janSign'),ins('top')],[no('theemAdmit'),talk('theem')],[no('darSlip'),talk('darani')]];
const usable=q=>p.evaluate(q=>{document.querySelector(`[data-tab=${q.tab}]`)?.click();const b=document.querySelector(q.sel);return !!b&&!b.disabled},q),plan=[];
const go=async q=>{await click(q.sel);if(q.ans)await click('[data-a=ans][data-k=g]');await adv(picks)};
const kx=(k,v)=>click(`#sheet [data-a=kx][data-k=${k}]`+(v!=null?`[data-v="${v}"]`:''));
const wall=async()=>{const s=await S();if(s.phase!=='play'||has(s,'smokeRoad'))return;const g=has(s,'gap12'),run=(s.wl||{}).run,rd=!g?has(s,'outLen','inSum'):run?has(s,'callBill'):await p.evaluate(()=>CASE.has?0:__game.S.clues.includes('damper')&&CASE.FACT.every(f=>__game.S.clues.includes(f[2])));if(!rd)return;
  await click('[data-tab=dorm]');await click('[data-a=sheet][data-s=wall]');if(!g){await kx('num','outLen');await kx('num','inSum');await kx('gap',1);await kx('cut')}else if(!run){for(const k of ['out','old','lin','ward','kit'])await kx('val',k);await kx('run')}else{await kx('w','darani');await kx('c','callBill');await kx('ok')}
  const z=await S();if(z.hr!==s.hr)throw new Error('แผ่นกินเวลา '+(z.last||{}).text);await p.evaluate(()=>document.querySelector('#sheet [data-a=close]')?.click());plan.push(s.hr+' แผ่น '+(!g?'ลบเลข':run?'ชื่อ':'ทางควัน'));await wall()};
try{for(let i=0;i<60;i++){await adv(picks);await wall();const s=await S();if(s.phase!=='play')break;
  const n=await p.evaluate(()=>[CASE.cnt(__game.S,'boss'),CASE.cnt(__game.S,'hand')]);
  if(s.hr>=24&&n[0]>=5&&n[1]>=5&&has(s,'smokeRoad','signTwin')&&!(s.flags.signed&&!s.flags.unsign)&&s.cond>=30)break;
  let done=0;for(const [w,q] of TASKS){if(!w(s)||!await usable(q))continue;await go(q);plan.push(s.hr+'['+s.cond+'/'+s.heat+'] '+q.label);done=1;break}
  if(!done)for(const q of [act('help'),act('fan'),act('stall'),act('soup'),talk('joi'),talk('choei'),talk('nammon'),talk('luangsuk'),talk('ek'),talk('tawan'),talk('nipa'),talk('loet'),talk('klin'),talk('theem'),talk('darani')])if(await usable(q)){await go(q);plan.push(s.hr+' ว่าง:'+q.label);done=1;break}
  if(!done)throw new Error('ไม่มีอะไรให้ทำ')}
 await adv(picks);const pre=await S();const f=await p.evaluate(t=>__fill(t),TRUE.s23);if(f.length)throw new Error('ช่องสรุปไม่มีตัวเลือก '+f+' · '+pre.clues.join(' '));
 if(!await p.evaluate(()=>__submit()))throw new Error('ยื่นไม่ได้ hr '+pre.hr);await adv({f1:1,f2:0,f3:2,f4:0});const e=await S();
 console.log(e.end&&e.end.id==='best'?'ok  ':'FAIL',name,JSON.stringify(e.end),'ยื่นตอนหน่วย',pre.hr,'อากาศ',pre.cond,'ฉาบ',pre.heat,'ไว้ใจ',pre.trust,'เงิน',pre.money,'หลักฐาน',pre.clues.length,JSON.stringify(pre.flags),'\n   ',plan.join(' · '));if(!e.end||e.end.id!=='best')bad++}catch(e){bad++;const s=await S();console.log('FAIL',name,e.message.slice(0,400),'\n',plan.join(' · '),'\n',JSON.stringify({hr:s.hr,cond:s.cond,heat:s.heat,trust:s.trust,ph:s.phase,node:s.node,end:s.end}),s.clues.join(' '))}
if(errs.length){bad++;console.log(errs)}await b.close()}process.exit(bad?1:0)})();
