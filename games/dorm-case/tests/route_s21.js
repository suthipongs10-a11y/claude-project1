// node tests/route_s21.js [klin|choei]  เส้นทางจบดีที่สุดของ s21 ผ่านปุ่มจริงตั้งแต่ตีห้า ไม่แตะสถานะ ไม่จับโกหก ไม่พึ่งมินิเกม
// klin = ฟังยายกลิ่นก่อน ไม่เซ็นแบบประเมิน · choei = เซ็นแบบประเมินแล้วไปขอคืน ฟังลุงเชยก่อน
const H=require('./h11'),{TRUE}=require('./lib'),WANT=process.argv.slice(2);
(async()=>{let bad=0;for(const name of ['klin','choei']){if(WANT.length&&!WANT.includes(name))continue;
const {b,p,boot,S,click,adv,errs}=await H('?nostat=1&nomg=1&norand=1',420,'s21');await boot();
const picks={m1:0,m1b:0,m1c:0,c_form:name==='choei'?0:1,c_tow:1,c_siren:0,c_rope:0,c_last:1,n1:1,n2:0,n3:1,n4:0,n5:1,mo2:1,mo4:1,mo6:1,pk1:0,pk2:0,pw1:1,pw2:0,pc1:0,pc2:0};
const has=(s,...c)=>c.every(x=>s.clues.includes(x));
const ins=id=>({label:'ตรวจ '+id,sel:`[data-a=ins][data-id=${id}]`,tab:'dorm'}),talk=w=>({label:'คุย '+w,sel:`[data-a=talk][data-w=${w}]`,tab:'people',ans:1}),act=id=>({label:'ทำ '+id,sel:`[data-a=act][data-id=${id}]`,tab:'dorm'});
const no=c=>s=>!has(s,c),nf=k=>s=>!s.flags[k];
const ERA=name==='klin'?[[nf('era_klin'),act('ek')],[nf('era_wasan'),act('ew')],[nf('era_choei'),act('ec')]]:[[nf('era_choei'),act('ec')],[nf('era_klin'),act('ek')],[nf('era_wasan'),act('ew')]];
const TASKS=[[s=>s.flags.signed&&!s.flags.unsign,act('unsign')],[s=>s.cond<46&&s.flags.bag!=s.day,act('bag')],[s=>s.heat>=64&&s.flags.guard!=s.day,act('guard')],
 [no('watch612'),ins('car')],[no('beltPen'),ins('car')],[no('seatJam'),ins('car')],[no('choeiSay'),talk('choei')],[no('lockedCar'),ins('roof')],[no('loetSay'),talk('loet')],[no('hook12'),ins('lobby')],[no('cushion'),talk('choei')],[no('noDrink'),talk('klin')],[no('wasanPhoto'),talk('wasan')],[no('wasanSay'),talk('wasan')],[no('roster'),ins('lobby')],
 [no('scopeFix'),ins('top')],[no('payBook'),ins('top')],[no('waterMark'),ins('head')],...ERA,[no('loetOrder'),talk('loet')],[no('polish'),talk('joi')]];
const usable=q=>p.evaluate(q=>{document.querySelector(`[data-tab=${q.tab}]`)?.click();const b=document.querySelector(q.sel);return !!b&&!b.disabled},q),plan=[];
const go=async q=>{await click(q.sel);if(q.ans)await click('[data-a=ans][data-k=g]');await adv(picks)};
const kx=(k,v)=>click(`#sheet [data-a=kx][data-k=${k}]`+(v!=null?`[data-v="${v}"]`:''));
const eras=async()=>{const s=await S();if(s.phase!=='play'||has(s,'sixHours')||!['era_klin','era_wasan','era_choei'].some(k=>s.flags[k]))return;
  const todo=await p.evaluate(()=>{const S=__game.S,put=(S.er||{}).put||{};return CASE.STM.filter(x=>x[4].length&&S.flags[x[1]]&&!put[x[0]]).map(x=>[x[0],x[4].find(c=>S.clues.includes(c))]).filter(x=>x[1])}),n=Object.keys((s.er||{}).put||{}).length+todo.length,all=n>=4&&has(s,'watch612')&&has(s,'waterMark');
  if(!todo.length&&!all)return;await click('[data-tab=dorm]');await click('[data-a=sheet][data-s=eras]');for(const [id,c] of todo){await kx('c',c);await kx('cell',id)}
  if(all){await kx('m','before');await kx('d','waterMark');await kx('ok')}const z=await S();if(z.hr!==s.hr)throw new Error('แผ่นกินเวลา '+(z.last||{}).text);await p.evaluate(()=>document.querySelector('#sheet [data-a=close]')?.click());plan.push(s.hr+' แผ่น '+todo.map(x=>x.join('<'))+(all?' + หกชั่วโมง':''))};
try{for(let i=0;i<60;i++){await adv(picks);await eras();const s=await S();if(s.phase!=='play')break;
  const n=await p.evaluate(()=>[CASE.cnt(__game.S,'boss'),CASE.cnt(__game.S,'hand')]);
  if(s.hr>=24&&n[0]>=5&&n[1]>=5&&has(s,'sixHours','loetOrder','hook12')&&!(s.flags.signed&&!s.flags.unsign)&&s.cond>=30)break;
  let done=0;for(const [w,q] of TASKS){if(!w(s)||!await usable(q))continue;await go(q);plan.push(s.hr+'['+s.cond+'/'+s.heat+'] '+q.label);done=1;break}
  if(!done)for(const q of [act('help'),act('bag'),act('guard'),act('fish'),talk('tawan'),talk('nammon'),talk('luangsuk'),talk('nipa'),talk('darani'),talk('joi'),talk('klin'),talk('theem'),talk('wasan'),ins('kit'),ins('pier'),ins('wat')])if(await usable(q)){await go(q);plan.push(s.hr+' ว่าง:'+q.label);done=1;break}
  if(!done)throw new Error('ไม่มีอะไรให้ทำ')}
 await adv(picks);const pre=await S();const f=await p.evaluate(t=>__fill(t),TRUE.s21);if(f.length)throw new Error('ช่องสรุปไม่มีตัวเลือก '+f+' · '+pre.clues.join(' '));
 if(!await p.evaluate(()=>__submit()))throw new Error('ยื่นไม่ได้ hr '+pre.hr);await adv({f1:0,f2:0,f3:1,f4:0});const e=await S();
 console.log(e.end&&e.end.id==='best'?'ok  ':'FAIL',name,JSON.stringify(e.end),'ยื่นตอนหน่วย',pre.hr,'หลักฐานในโคลน',pre.cond,'คนอยากให้รถจมกลับ',pre.heat,'ไว้ใจ',pre.trust,'หลักฐาน',pre.clues.length,JSON.stringify(pre.flags),'\n   ',plan.join(' · '));if(!e.end||e.end.id!=='best')bad++}catch(e){bad++;const s=await S();console.log('FAIL',name,e.message.slice(0,400),'\n',plan.join(' · '),'\n',JSON.stringify({hr:s.hr,cond:s.cond,heat:s.heat,ph:s.phase,node:s.node}),s.clues.join(' '))}
if(errs.length){bad++;console.log(errs)}await b.close()}process.exit(bad?1:0)})();
