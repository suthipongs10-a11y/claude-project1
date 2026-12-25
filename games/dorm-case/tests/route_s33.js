// node tests/route_s33.js [clean|late]  เส้นทางจบดีที่สุดของ s33 ผ่านปุ่มจริงตั้งแต่ตีสอง ไม่แตะสถานะ ไม่จับโกหก ไม่พึ่งมินิเกม
// clean = ดูตู้ก่อนโดนปลด · late = ไม่เดินดูตู้ไหนเลย ปล่อยให้ปลดทิ้ง แล้วใช้วิทยุถามคนเฝ้าตู้กับโทรหาโจ้แทน
const H=require('./h11'),{TRUE}=require('./lib'),WANT=process.argv.slice(2);
(async()=>{let bad=0;for(const name of ['clean','late']){if(WANT.length&&!WANT.includes(name))continue;
const {b,p,boot,S,click,adv,errs}=await H('?nostat=1&nomg=1&norand=1',420,'s33');await boot();
const GIVE={lin:['rec','noKrub','spareVest'],din:['noGinger'],blue:['near4','women15'],seat:['fullCup','fold4','gingerWrap'],bag:['cold','ad','unsent','radioMan']};
const lt=name==='late',picks={m1:0,m1b:lt?1:0,m1c:lt?1:0,m1d:1,c_hen:1,c_jo:lt?0:1,c_sig:lt?1:0,c_bag:1,c_mai:lt?1:0,c_hide:lt?2:0,mo2:0,mo4:1,mo6:1,n5:1,sg:1,pd1:0,pe1:0,pk1:0};
const has=(s,...c)=>c.every(x=>s.clues.includes(x)),no=c=>s=>!has(s,c),fl=(s,k)=>!!s.flags[k];
const ins=id=>({label:'ตรวจ '+id,sel:`[data-a=ins][data-id=${id}]`,tab:'dorm'}),talk=(w,k)=>({label:'คุย '+w,sel:`[data-a=talk][data-w=${w}]`,tab:'people',ans:k||'g'}),act=id=>({label:'ทำ '+id,sel:`[data-a=act][data-id=${id}]`,tab:'dorm'});
const roped=s=>s.heat>=60&&!fl(s,'open')&&!has(s,'ledger')&&s.money>=120,cut=(s,k)=>fl(s,'cut_'+k);
const TASKS=[[s=>s.cond<46&&s.flags.milk!=s.day,act('milk')],[s=>s.heat>=46&&s.flags.hush!=s.day,act('hush')],[s=>s.heat>=80&&s.money>=240&&s.flags.treat!=s.day,act('treat')],[s=>s.trust<32&&s.flags.help!=s.day,act('help')],
 ...(lt?[]:[[no('fold4'),ins('seat21')],[no('gingerWrap'),ins('seat21')],[no('joStill'),talk('jo')],[no('near4'),ins('rollcar')],[no('women15'),ins('rollcar')],[no('cold'),ins('body')],[no('pillbox'),ins('body')],[no('ad'),ins('trunk')],[no('unsent'),ins('trunk')]]),
 [s=>!lt&&!has(s,'noGinger'),ins('stove')],[s=>!lt&&!has(s,'rec'),ins('log')],[s=>!lt&&!has(s,'noKrub'),ins('log')],[no('card27'),ins('cards')],[no('faces'),ins('cards')],[s=>!lt&&!has(s,'spareVest'),ins('vests')],[no('chPass'),talk('chuen')],[no('circle21'),talk('maiprom','p')],
 [s=>lt&&s.hr>=6,act('callcut')],[s=>s.hr>=12&&!has(s,'joStill','vestTea','theeVoice'),act('calljo')],[no('paid'),talk('fueang')],[no('lam19'),talk('lamduan')],[no('oneQ'),talk('lamduan')],[no('mimic'),talk('fueang')],[no('w27'),ins('log')],[no('noShow'),ins('cards')],[()=>true,act('call27')],[()=>true,act('recall')],
 [s=>roped(s),act('open')],[no('flask'),ins('bed23')],[no('ledger'),ins('bed23')],[no('noCardSay'),talk('dahla')],[no('num8'),talk('fueang','p')],[no('chFold'),talk('chuen','p')],[no('adMon'),talk('montri')]];
const usable=q=>p.evaluate(q=>{document.querySelector(`[data-tab=${q.tab}]`)?.click();const b=document.querySelector(q.sel);return !!b&&!b.disabled},q),plan=[];
const go=async q=>{await click(q.sel);if(q.ans)await click(`[data-a=ans][data-k=${q.ans}]`);await adv(picks)};
const close=()=>p.evaluate(()=>document.querySelector('#sheet [data-a=close]')?.click());
// แผ่นใครตอบแทนใคร แล้วสามคำถาม ถูกครั้งเดียว ไม่ใช้เวลา
const free=async()=>{let s=await S();if(s.phase!=='play')return;
 for(const [id,a,ev] of [['own','alive',['faces','lam19','paid','ad','adMon']],['when','before',['cold','unsent','chPass','joStill','maiProxy']],['match','swap',['women15','w27','noShow','num8','noCardSay']]]){if((s.ask||{})[id]?.ok)continue;const c=ev.find(x=>has(s,x));if(!c)break;
  await click('[data-tab=dorm]');await click('[data-a=sheet][data-s=ask]');await click(`#sheet [data-a=aska][data-v=${a}]`);await click(`#sheet [data-a=aske][data-v=${c}]`);await click('#sheet [data-a=askgo]');await close();const z=await S();if(!z.ask[id].ok||z.hr!==s.hr)throw new Error('คำถาม '+id+' '+z.ask[id].msg);plan.push(s.hr+' ตอบ '+id);s=z}
 if(!has(s,'proxy')&&await p.evaluate(()=>CASE.rollOn(__game.S))){await click('[data-tab=dorm]');await click('[data-a=sheet][data-s=roll]');for(const [i,v] of [2,3,2,1,3,1].entries())await click(`#sheet [data-k=rl][data-i="${i}"][data-v="${v}"]`);await click('#sheet [data-a=kx][data-k=ok]');await close();const z=await S();if(!has(z,'proxy')||z.hr!==s.hr)throw new Error('ใครตอบแทนใคร '+z.last.text);plan.push(s.hr+' วางเสียง')}};
try{for(let i=0;i<60;i++){await adv(picks);await free();const s=await S();if(s.phase!=='play')break;
  const n=await p.evaluate(()=>[CASE.cnt(__game.S,'boss'),CASE.cnt(__game.S,'hand')]);
  if(s.hr>=(lt?25:24)&&n[0]>=13&&n[1]>=7&&has(s,'proxy','ledger','noCard','soldDeath','early')&&s.flags.call27&&s.cond>=40)break;
  let done=0;for(const [w,q] of TASKS){if(!w(s)||!await usable(q))continue;await go(q);plan.push(s.hr+'['+s.cond+'/'+s.heat+'] '+q.label);done=1;break}
  if(!done)for(const q of [act('help'),act('milk'),act('hush'),act('treat'),act('recall'),act('tapeA'),act('tapeB'),...['somkid','montri','lamduan','fueang','maiprom','chuen','kee','box'].map(w=>talk(w)),act('idle')])if(await usable(q)){await go(q);plan.push(s.hr+' ว่าง:'+q.label);done=1;break}
  if(!done)throw new Error('ไม่มีอะไรให้ทำ')}
 await adv(picks);const pre=await S();const f=await p.evaluate(t=>__fill(t),TRUE.s33);if(f.length)throw new Error('ช่องสรุปไม่มีตัวเลือก '+f+' · '+pre.clues.join(' '));
 if(!await p.evaluate(()=>__submit()))throw new Error('ยื่นไม่ได้ hr '+pre.hr);await adv({f1:lt?1:0,f2:lt?1:0,pa1:1,pa2:1,pa3:1,f3:lt?1:0,f4:0,f5:lt?1:0});const e=await S();
 console.log(e.end&&e.end.id==='best'?'ok  ':'FAIL',name,JSON.stringify(e.end),'ยื่นตอนหน่วย',pre.hr,'สงบ',pre.cond,'รู้ตัว',pre.heat,'ไว้ใจ',pre.trust,'ทิป',pre.money,'หลักฐาน',pre.clues.length,await p.evaluate(c=>['boss','hand'].map(k=>c.filter(x=>CASE.C[x][k]).join(',')).join(' | '),pre.clues),JSON.stringify(pre.flags),'\n   ',plan.join(' · '));if(!e.end||e.end.id!=='best')bad++}catch(e){bad++;const s=await S();console.log('FAIL',name,e.message.slice(0,400),'\n',plan.join(' · '),'\n',JSON.stringify({hr:s.hr,cond:s.cond,heat:s.heat,trust:s.trust,money:s.money,ph:s.phase,node:s.node,end:s.end,flags:s.flags}),s.clues.join(' '))}
if(errs.length){bad++;console.log(errs)}await b.close()}process.exit(bad?1:0)})();
