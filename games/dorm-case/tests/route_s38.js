// node tests/route_s38.js [clean|late]  เส้นทางจบดีที่สุดของ s38 ผ่านปุ่มจริงตั้งแต่ตีสอง ไม่แตะสถานะ ไม่จับโกหก ไม่พึ่งมินิเกม
// clean = ดูทุกช่องก่อนเติม · late = ไม่ดูช่องที่จะเติมเลย แล้วแกะซองทีหลัง
const H=require('./h11'),{TRUE}=require('./lib'),WANT=process.argv.slice(2);
(async()=>{let bad=0;for(const name of ['clean','late']){if(WANT.length&&!WANT.includes(name))continue;
const {b,p,boot,S,click,adv,errs}=await H('?nostat=1&nomg=1&norand=1',420,'s38');await boot();
const lt=name==='late',picks={m1:0,m1b:lt?1:0,m1c:lt?1:0,m1d:lt?1:0,c_ring:0,c_stamp:lt?1:0,c_wreath:0,c_wash:0,c_met:0,c_late:0,c_ride:lt?1:0,n1:1,n2:1,n3:1,n4:1,n5:1,mo2:1,mo4:1,mo6:1,r1:1,r2:lt?1:0,sg:0,pd1:0,pe1:0,pk1:0};
const has=(s,...c)=>c.every(x=>s.clues.includes(x)),no=c=>s=>!has(s,c),fl=(s,k)=>!!s.flags[k];
const ins=id=>({label:'ตรวจ '+id,sel:`[data-a=ins][data-id=${id}]`,tab:'dorm'}),talk=(w,k)=>({label:'คุย '+w,sel:`[data-a=talk][data-w=${w}]`,tab:'people',ans:k||'g'}),act=id=>({label:'ทำ '+id,sel:`[data-a=act][data-id=${id}]`,tab:'dorm'});
const roped=s=>s.heat>=60&&!fl(s,'open')&&!has(s,'picDesk','deed14','offer')&&s.money>=120;
const TASKS=[[s=>s.cond<46&&s.flags.milk!=s.day,act('milk')],[s=>s.heat>=38&&s.flags.hush!=s.day,act('hush')],[s=>s.heat>=66&&s.money>=240&&s.flags.treat!=s.day,act('treat')],[s=>s.trust<32&&s.flags.help!=s.day,act('help')],
 ...(lt?[]:[[no('cardTwo'),ins('desk')],[no('oldPic'),ins('desk')],[no('tireCane'),ins('field')],[no('antShoe'),ins('field')]]),[no('soiBlood'),talk('soi')],[no('hospCard'),ins('house')],
 ...(lt?[]:[[no('tattoo'),ins('clin')],[no('headBack'),ins('clin')]]),[no('beeReg'),ins('bee')],[()=>true,act('resc')],...(lt?[]:[[no('dashCam'),ins('truck')]]),
 [no('oldLine'),ins('rec')],[no('finger41'),ins('rec')],[no('dutyLog'),ins('duty')],[no('folder41'),ins('duty')],[no('weigh62'),ins('mill')],[no('hearAid'),ins('mill')],[()=>true,act('call38')],[s=>lt,act('crate')],
 [no('metJoke'),talk('met')],[no('metDinner'),talk('met')],[no('metSend'),talk('met')],[s=>!lt&&no('renuPhoto')(s),talk('renu')],[no('landMap'),ins('house')],[no('pkTime'),talk('puek')],[no('pkCall'),talk('puek')],[no('damAsk'),talk('dam')],[no('damSugar'),talk('dam')],[no('termToast'),talk('term')],[no('termSlip'),talk('term')],[no('renuClose'),talk('renu')],[no('renuPhoto'),talk('renu')],
 [s=>roped(s),act('open')],[no('picDesk'),ins('office')],[no('deed14'),ins('office')],[no('offer'),ins('office')],[no('dryBack'),talk('soi')],[()=>true,act('recall')],[no('turnName'),talk('phueng')],[no('twoFriends'),talk('phueng')],[no('beePill'),ins('bee')],[no('stubs'),ins('rec')],[no('kokFind'),talk('kok')],[no('kokWash'),talk('kok')]];
const usable=q=>p.evaluate(q=>{document.querySelector(`[data-tab=${q.tab}]`)?.click();const b=document.querySelector(q.sel);return !!b&&!b.disabled},q),plan=[];
const go=async q=>{await click(q.sel);if(q.ans)await click(`[data-a=ans][data-k=${q.ans}]`);await adv(picks)};
const close=()=>p.evaluate(()=>document.querySelector('#sheet [data-a=close]')?.click());
// สามคำถาม แล้วแผ่นแยกชื่อ ถูกครั้งเดียว ไม่ใช้เวลา
const free=async()=>{let s=await S();if(s.phase!=='play')return;
 for(const [id,a,ev] of await p.evaluate(()=>CASE.ask.map(q=>[q.id,q.a,q.ev]))){if((s.ask||{})[id]?.ok)continue;const c=ev.find(x=>has(s,x));if(!c)break;
  await click('[data-tab=dorm]');await click('[data-a=sheet][data-s=ask]');await click(`#sheet [data-a=aska][data-v=${a}]`);await click(`#sheet [data-a=aske][data-v=${c}]`);await click('#sheet [data-a=askgo]');await close();const z=await S();if(!z.ask[id].ok||z.hr!==s.hr)throw new Error('คำถาม '+id+' '+z.ask[id].msg);plan.push(s.hr+' ตอบ '+id);s=z}
 if(!has(s,'two38')&&await p.evaluate(()=>CASE.duoOn(__game.S)&&CASE.duoReady(__game.S))){const R=await p.evaluate(()=>CASE.duRow(__game.S).map(i=>[i,CASE.DUA[i]]));await click('[data-tab=dorm]');await click('[data-a=sheet][data-s=book]');for(const [i,v] of R)await click(`#sheet [data-k=dr][data-i="${i}"][data-v="${v}"]`);await click('#sheet [data-k=dn][data-v="2"]');await click('#sheet [data-a=kx][data-k=ok]');await close();const z=await S();if(!has(z,'two38')||z.hr!==s.hr)throw new Error('แผ่นแยกชื่อ '+z.last.text);plan.push(s.hr+' แยกชื่อครบ')}};
try{for(let i=0;i<60;i++){await adv(picks);await free();const s=await S();if(s.phase!=='play')break;
  const n=await p.evaluate(()=>[CASE.cnt(__game.S,'boss'),CASE.cnt(__game.S,'hand')]);
  if(s.hr>=(lt?25:24)&&n[0]>=12&&n[1]>=7&&has(s,'two38','who38','place38','gone38')&&s.flags.call38&&s.flags.saved&&s.cond>=40)break;
  let done=0;for(const [w,q] of TASKS){if(!w(s)||!await usable(q))continue;await go(q);plan.push(s.hr+'['+s.cond+'/'+s.heat+'] '+q.label);done=1;break}
  if(!done)for(const q of [act('help'),act('milk'),act('hush'),act('treat'),act('recall'),act('tapeA'),act('tapeB'),...['puek','renu','met','soi','dam','phueng','term','kok','box'].map(w=>talk(w)),act('idle')])if(await usable(q)){await go(q);plan.push(s.hr+' ว่าง:'+q.label);done=1;break}
  if(!done)throw new Error('ไม่มีอะไรให้ทำ')}
 await adv(picks);const pre=await S();const f=await p.evaluate(t=>__fill(t),TRUE.s38);if(f.length)throw new Error('ช่องสรุปไม่มีตัวเลือก '+f+' · '+pre.clues.join(' '));
 if(!await p.evaluate(()=>__submit()))throw new Error('ยื่นไม่ได้ hr '+pre.hr);await adv({f1:0,f2:lt?1:0,pa1:1,pa2:1,pa3:1,f3:lt?1:0,f4:0,f5:lt?1:0});const e=await S();
 console.log(e.end&&e.end.id==='best'?'ok  ':'FAIL',name,JSON.stringify(e.end),'ยื่นตอนหน่วย',pre.hr,'ขวัญ',pre.cond,'รู้ตัว',pre.heat,'ไว้ใจ',pre.trust,'เงิน',pre.money,'หลักฐาน',pre.clues.length,await p.evaluate(c=>['boss','hand'].map(k=>c.filter(x=>CASE.C[x][k]).join(',')).join(' | '),pre.clues),JSON.stringify(pre.flags),'\n   ',plan.join(' · '));if(!e.end||e.end.id!=='best')bad++}catch(e){bad++;const s=await S();console.log('FAIL',name,e.message.slice(0,400),'\n',plan.join(' · '),'\n',JSON.stringify({hr:s.hr,cond:s.cond,heat:s.heat,trust:s.trust,money:s.money,ph:s.phase,node:s.node,end:s.end,flags:s.flags}),s.clues.join(' '))}
if(errs.length){bad++;console.log(errs)}await b.close()}process.exit(bad?1:0)})();
