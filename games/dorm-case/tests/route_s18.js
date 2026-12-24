// node tests/route_s18.js [run|cart]  เส้นทางจบดีที่สุดของ s18 ผ่านปุ่มจริงตั้งแต่ห้าทุ่ม ไม่แตะสถานะ ไม่จับโกหก ไม่พึ่งมินิเกม
// run = วิ่งลงไปปิดประตูลาน · cart = ให้ลูกหว้าเอารถกาแฟไปขวาง
const H=require('./h11'),{TRUE}=require('./lib'),WANT=process.argv.slice(2);
(async()=>{let bad=0;for(const name of ['run','cart']){if(WANT.length&&!WANT.includes(name))continue;
const {b,p,boot,S,click,adv,errs}=await H('?nostat=1&nomg=1&norand=1',420,'s18');await boot();
const picks={m1:0,m1b:1,m1c:0,c_call2:1,c_call3:0,c_mom:1,c_call4:2,c_down:1,c_truck:name==='run'?0:1,n1:0,n2:0,n3:0,n4:0,n5:0,mo2:0,mo4:0,mo6:1};
const has=(s,...c)=>c.every(x=>s.clues.includes(x));
const ins=id=>({label:'ตรวจ '+id,sel:`[data-a=ins][data-id=${id}]`,tab:'dorm'}),talk=w=>({label:'คุย '+w,sel:`[data-a=talk][data-w=${w}]`,tab:'people',ans:1}),act=id=>({label:'ทำ '+id,sel:`[data-a=act][data-id=${id}]`,tab:'dorm'});
const no=c=>s=>!has(s,c);
const TASKS=[[s=>s.cond<34&&has(s,'twelveBowl')&&s.flags.food!=s.day&&s.money>=50,act('food')],[s=>s.heat>=70&&s.flags.keep!=s.day,act('keep')],[no('script1235'),ins('desk')],[no('ventWarm'),ins('two')],[no('orderToey'),ins('cook')],[no('doorCode'),ins('two')],[no('keyLoan'),ins('lob')],[no('trunk2'),ins('srv')],[s=>!s.flags.cop,act('cop')],[no('cardTwo'),ins('srv')],[no('chairNote'),ins('desk')],[no('signPile'),ins('acct')],[no('waterLeak'),ins('acct')],[no('stampOne'),ins('acct')],[no('leaseBlank'),ins('acct')],[no('mayWent'),talk('bird')],[no('toeySlip'),talk('toey')],[no('mayChat'),ins('desk')],[no('scriptNew'),ins('desk')],[no('vegTruck'),ins('back')],[no('joeSay'),talk('joe')]];
const usable=q=>p.evaluate(q=>{document.querySelector(`[data-tab=${q.tab}]`)?.click();const b=document.querySelector(q.sel);return !!b&&!b.disabled},q),plan=[];
const go=async q=>{await click(q.sel);if(q.ans)await click('[data-a=ans][data-k=g]');await adv(picks)};
const script=async()=>{for(let n=1;n<=4;n++){const s=await S();if(s.phase!=='play'||!has(s,'script1235','call'+n)||has(s,'dec'+n))continue;await click('[data-tab=dorm]');await click('[data-a=sheet][data-s=script]');await click(`#sheet [data-k=call][data-v="${n}"]`);
   for(const v of await p.evaluate(n=>Object.keys(CASE.SCR[n].w),n))await click(`#sheet [data-k=w][data-v="${v}"]`);await click('#sheet [data-k=ok]');const z=await S();if(!has(z,'dec'+n)||z.hr!==s.hr)throw new Error('ถอดสาย '+n+' ไม่ได้');await p.evaluate(()=>document.querySelector('#sheet [data-a=close]')?.click());plan.push(s.hr+' ถอดสาย '+n)}};
try{for(let i=0;i<60;i++){await adv(picks);await script();const s=await S();if(s.phase!=='play')break;
  const boss=await p.evaluate(()=>[CASE.cnt(__game.S,'boss'),CASE.cnt(__game.S,'hand')]);
  const n4=['dec1','dec2','dec3','dec4'].every(c=>has(s,c));if(s.hr>=24&&boss[0]>=5&&boss[1]>=4&&n4&&s.flags.cop&&s.flags.block&&s.cond>=30&&has(s,'vegTruck','scriptNew'))break;
  let done=0;for(const [w,q] of TASKS){if(!w(s)||!await usable(q))continue;await go(q);plan.push(s.hr+' '+q.label);done=1;break}
  if(!done)for(const q of [act('queue'),act('coffee'),talk('noi'),talk('chalit'),talk('bird'),talk('wa'),talk('sasi'),talk('mee'),talk('toey'),talk('ampai'),talk('phat'),talk('sajee'),talk('joe')])if(await usable(q)){await go(q);plan.push(s.hr+' ว่าง:'+q.label);done=1;break}
  if(!done)throw new Error('ไม่มีอะไรให้ทำ')}
 await adv(picks);const pre=await S();const f=await p.evaluate(t=>__fill(t),TRUE.s18);if(f.length)throw new Error('ช่องสรุปไม่มีตัวเลือก '+f+' · '+pre.clues.join(' '));
 if(!await p.evaluate(()=>__submit()))throw new Error('ยื่นไม่ได้ hr '+pre.hr);await adv({f1:0,f2:0,f3:1,f4:0});const e=await S();
 console.log(e.end&&e.end.id==='best'?'ok  ':'FAIL',name,JSON.stringify(e.end),'ยื่นตอนหน่วย',pre.hr,'แรง',pre.cond,'รู้ตัว',pre.heat,'ไว้ใจ',pre.trust,'หลักฐาน',pre.clues.length,'\n   ',plan.join(' · '));if(!e.end||e.end.id!=='best')bad++}catch(e){bad++;const s=await S();console.log('FAIL',name,e.message.slice(0,400),'\n',plan.join(' · '),'\n',JSON.stringify({hr:s.hr,cond:s.cond,heat:s.heat,ph:s.phase,node:s.node}),s.clues.join(' '))}
if(errs.length){bad++;console.log(errs)}await b.close()}process.exit(bad?1:0)})();
