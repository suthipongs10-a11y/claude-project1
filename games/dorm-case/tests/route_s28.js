// node tests/route_s28.js [clean|late]  เส้นทางจบดีที่สุดของ s28 ผ่านปุ่มจริงตั้งแต่บ่ายสาม ไม่แตะสถานะ ไม่จับโกหก ไม่พึ่งมินิเกม
// clean = ไปร้านพัสดุ โต๊ะช่าง ห้องโอ๊ต ทันก่อนปิด · late = ไปไม่ทันสักที่ ไม่ได้เซ็นให้จบตอนแรก ใช้ทางสำรองทุกทาง
const H=require('./h11'),{TRUE}=require('./lib'),WANT=process.argv.slice(2);
(async()=>{let bad=0;for(const name of ['clean','late']){if(WANT.length&&!WANT.includes(name))continue;
const {b,p,boot,S,click,adv,errs}=await H('?nostat=1&nomg=1&norand=1',420,'s28');await boot();
const lt=name==='late',picks={m1:0,m1b:lt?2:0,m1c:1,c_line:1,c_price:0,c_call:0,c_run:lt?0:1,c_door:0,n1:lt?1:0,n2:0,n3:0,n4:lt?0:1,n5:0,mo2:lt?1:0,mo4:lt?1:0,mo6:0};
const has=(s,...c)=>c.every(x=>s.clues.includes(x)),no=c=>s=>!has(s,c);
const ins=id=>({label:'ตรวจ '+id,sel:`[data-a=ins][data-id=${id}]`,tab:'dorm'}),talk=(w,k)=>({label:'คุย '+w,sel:`[data-a=talk][data-w=${w}]`,tab:'people',ans:k||'g'}),act=id=>({label:'ทำ '+id,sel:`[data-a=act][data-id=${id}]`,tab:'dorm'});
const TASKS=[[s=>s.cond<36&&s.flags.chairs!=s.day,act('chairs')],[s=>!lt&&s.heat>=60&&!s.flags.open&&s.hr<24&&!has(s,'loanSign'),act('open')],[s=>s.heat>=36&&s.flags.song!=s.day,act('song')],
 [s=>lt&&s.hr>2&&!has(s,'queueCard'),act('sign')],[no('leadType'),ins('boxes')],[no('foldWrap'),ins('boxes')],[s=>!lt&&!has(s,'slips'),ins('post')],[s=>!lt&&!has(s,'potBook'),ins('forge')],[s=>!lt&&!has(s,'destAddr'),ins('post')],[s=>!lt&&!has(s,'gasBill'),ins('forge')],
 [no('mukTray'),talk('muk')],[no('trayIn'),talk('phum')],[no('keyTwo'),ins('safe')],[no('cert'),ins('shelf')],[no('scrapBill'),ins('press')],[no('lot2000'),ins('press')],[no('sriBox'),talk('sri')],[no('initial'),ins('boxes')],
 [s=>!lt&&!has(s,'phones3'),ins('room')],[s=>!lt&&!has(s,'loanSign'),ins('room')],[no('burnHand'),talk('ote')],[no('shelfBow'),ins('shelf')],[no('noLog'),ins('home')],[no('sortHouse'),ins('home')],[no('buyer6'),ins('home')],
 [s=>lt&&!has(s,'slips'),act('trash')],[s=>lt&&!has(s,'potBook'),act('oldkey')],[s=>lt&&!has(s,'phones3'),act('plug')],[no('safeLog'),ins('safe')],[no('chertFired'),talk('chert')],[no('smoke10'),talk('chert')],[no('dunkAll'),ins('chert')],
 [no('mukShift'),talk('muk')],[no('oteSaid'),talk('ote')],[s=>!s.flags.called,talk('ote')],[s=>has(s,'inBooks')&&!has(s,'myBook'),ins('shelf')],[no('hang4'),talk('h3')]];
const usable=q=>p.evaluate(q=>{document.querySelector(`[data-tab=${q.tab}]`)?.click();const b=document.querySelector(q.sel);return !!b&&!b.disabled},q),plan=[];
const go=async q=>{await click(q.sel);if(q.ans)await click(`[data-a=ans][data-k=${q.ans}]`);await adv(picks)};
const kx=(k,v)=>click(`#sheet [data-a=kx][data-k=${k}]`+(v!=null?`[data-v="${v}"]`:''));
// โต๊ะหน้าร้าน: ทำทีละส่วนเมื่อของครบ ถูกต้องไม่กินเวลา
const ALLC=['queueCard','mukTray','trayIn','sortHouse','myBook'];
const paper=async()=>{const s=await S();if(s.phase!=='play')return;const op=!has(s,'lastBar')&&has(s,'potBook','slips','boxGram')?'M':!has(s,'inBooks')&&has(s,'lot2000','shelfBow','thickCover')?'H':!has(s,'custody')&&has(s,...ALLC)?'C':'';if(!op)return;
  await click('[data-tab=dorm]');await click('[data-a=sheet][data-s=count]');
  if(op==='M'){for(const [k,w] of [['r1','449'],['r2','388'],['r3','358'],['r4','403'],['r5','']]){await kx('r',k);await kx('w',w)}await kx('chkM')}
  if(op==='H'){await kx('h','book');await kx('chkH')}
  if(op==='C'){for(let i=0;i<5;i++){await kx('l','l'+(i+1));await kx('c',ALLC[i])}await kx('chkC')}
  const z=await S();if(z.hr!==s.hr||!has(z,{M:'lastBar',H:'inBooks',C:'custody'}[op]))throw new Error('โต๊ะหน้าร้าน '+op+' '+(z.last||{}).text);await p.evaluate(()=>document.querySelector('#sheet [data-a=close]')?.click());plan.push(s.hr+' โต๊ะ '+op)};
try{for(let i=0;i<70;i++){await adv(picks);await paper();await paper();await paper();const s=await S();if(s.phase!=='play')break;
  const n=await p.evaluate(()=>[CASE.cnt(__game.S,'boss'),CASE.cnt(__game.S,'hand')]);
  if(s.hr>=25&&n[0]>=17&&n[1]>=19&&has(s,'lastBar','custody')&&s.flags.called&&s.cond>=30)break;
  let done=0;for(const [w,q] of TASKS){if(!w(s)||!await usable(q))continue;await go(q);plan.push(s.hr+'['+s.cond+'/'+s.heat+'] '+q.label);done=1;break}
  if(!done)for(const q of [act('help'),act('chairs'),act('song'),...['sri','boon','sajee','h2','h3','phum','leng','chert','muk','riang','ote'].map(w=>talk(w)),act('idle')])if(await usable(q)){await go(q);plan.push(s.hr+' ว่าง:'+q.label);done=1;break}
  if(!done)throw new Error('ไม่มีอะไรให้ทำ')}
 await adv(picks);const pre=await S();const f=await p.evaluate(t=>__fill(t),TRUE.s28);if(f.length)throw new Error('ช่องสรุปไม่มีตัวเลือก '+f+' · '+pre.clues.join(' '));
 if(!await p.evaluate(()=>__submit()))throw new Error('ยื่นไม่ได้ hr '+pre.hr);await adv({f1:0,f2:3,pa1:0,pa2:0,pa3:0,f4:2,f5:0});const e=await S();
 console.log(e.end&&e.end.id==='best'?'ok  ':'FAIL',name,JSON.stringify(e.end),'ยื่นตอนหน่วย',pre.hr,'แถว',pre.cond,'รู้ตัว',pre.heat,'ไว้ใจ',pre.trust,'เงิน',pre.money,'หลักฐาน',pre.clues.length,await p.evaluate(c=>['boss','hand'].map(k=>c.filter(x=>CASE.C[x][k]).length).join('/'),pre.clues),JSON.stringify(pre.flags),'\n   ',plan.join(' · '));if(!e.end||e.end.id!=='best')bad++}catch(e){bad++;const s=await S();console.log('FAIL',name,e.message.slice(0,400),'\n',plan.join(' · '),'\n',JSON.stringify({hr:s.hr,cond:s.cond,heat:s.heat,trust:s.trust,ph:s.phase,node:s.node,end:s.end,flags:s.flags}),s.clues.join(' '))}
if(errs.length){bad++;console.log(errs)}await b.close()}process.exit(bad?1:0)})();
