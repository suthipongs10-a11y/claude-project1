// node tests/route_s27.js [clean|late]  เส้นทางจบดีที่สุดของ s27 ผ่านปุ่มจริงตั้งแต่สี่ทุ่มครึ่ง ไม่แตะสถานะ ไม่จับโกหก ไม่พึ่งมินิเกม
// clean = ไปโต๊ะน้ำชา ร้านทอง บ้านเด็ก ทันก่อนปิด · late = ไปไม่ทันสักที่ ใช้ทางสำรองทั้งสามทาง
const H=require('./h11'),{TRUE}=require('./lib'),WANT=process.argv.slice(2);
(async()=>{let bad=0;for(const name of ['clean','late']){if(WANT.length&&!WANT.includes(name))continue;
const {b,p,boot,S,click,adv,errs}=await H('?nostat=1&nomg=1&norand=1',420,'s27');await boot();
const lt=name==='late',picks={m1:0,m1b:1,m1c:1,c_rain:0,c_night:0,c_boss:0,c_truck:0,c_pack:1,n1:1,n2:0,n3:0,n4:1,n5:1,mo2:0,mo4:1,mo6:1,pw1:0,pw2:0};
const has=(s,...c)=>c.every(x=>s.clues.includes(x)),no=c=>s=>!has(s,c);
const ins=id=>({label:'ตรวจ '+id,sel:`[data-a=ins][data-id=${id}]`,tab:'dorm'}),talk=(w,k)=>({label:'คุย '+w,sel:`[data-a=talk][data-w=${w}]`,tab:'people',ans:k||'g'}),act=id=>({label:'ทำ '+id,sel:`[data-a=act][data-id=${id}]`,tab:'dorm'});
const TASKS=[[s=>s.cond<34&&s.flags.gel!=s.day,act('gel')],[s=>s.heat>=60&&!s.flags.open&&!has(s,'dadSheet'),act('open')],[s=>s.heat>=(lt?48:40)&&s.flags.song!=s.day,act('song')],
 [no('chipR'),ins('table')],[no('rust2'),ins('table')],[no('fade4'),ins('table')],[s=>!lt&&!has(s,'inkWho'),ins('tea')],[no('tape40'),ins('seat')],[s=>!lt&&!has(s,'hankie'),ins('tea')],
 [no('riangArm'),talk('riang')],[no('lengDoor'),talk('leng')],[no('chainAll'),talk('prajak')],[no('phumTorch'),talk('phum')],[no('redHoles'),ins('file')],[no('tornPage'),ins('stub')],[no('backdoor'),ins('stub')],[no('breaker'),ins('alley')],
 [s=>!lt&&!has(s,'ledgerGold'),ins('gold')],[s=>!lt&&!has(s,'licence'),ins('gold')],[no('dadSheet'),ins('stub')],[no('noInk'),ins('table')],[no('jingleStop'),ins('seat')],[no('silent11'),ins('seat')],[s=>!lt&&!has(s,'milkInk'),ins('nurse')],[s=>!lt&&!has(s,'kidCard'),ins('nurse')],
 [s=>lt&&!has(s,'hankie'),act('cups')],[s=>lt&&!has(s,'licence'),act('ledger')],[s=>lt&&!has(s,'kidCard'),act('dawn')],[no('neverWrote'),ins('file')],[s=>!has(s,'wanSaid'),talk('wan')],[s=>!s.flags.given,talk('wan')],[no('wrap2000'),ins('stub')],[no('oteOff'),talk('ote')]];
const usable=q=>p.evaluate(q=>{document.querySelector(`[data-tab=${q.tab}]`)?.click();const b=document.querySelector(q.sel);return !!b&&!b.disabled},q),plan=[];
const go=async q=>{await click(q.sel);if(q.ans)await click(`[data-a=ans][data-k=${q.ans}]`);await adv(picks)};
const kx=(k,v)=>click(`#sheet [data-a=kx][data-k=${k}]`+(v!=null?`[data-v="${v}"]`:''));
// โต๊ะหิน: ทำทีละส่วนเมื่อของครบ ถูกต้องไม่กินเวลา
const paper=async()=>{const s=await S();if(s.phase!=='play')return;const op=!has(s,'signFirst')&&has(s,'fold1','rust2','dent3','fade4')?'A':!has(s,'twoTrail')&&has(s,'tape40','riangArm','lengDoor','chainAll','phumTorch')?'B':!has(s,'noAsk')&&has(s,'signFirst','redHoles')?'C':'';if(!op)return;
  await click('[data-tab=dorm]');await click('[data-a=sheet][data-s=paper]');
  if(op==='A'){for(const v of ['fold1.b','rust2.c','dent3.a','fade4.d'])await kx('a',v);await kx('chkA')}
  if(op==='B'){for(const [k,w] of [['s04','leng'],['s09','prajak'],['s12','riang'],['s33','phum']]){await kx('s',k);await kx('w',w)}await kx('chkB')}
  if(op==='C'){await kx('q','q5');await kx('chkC')}
  const z=await S();if(z.hr!==s.hr||!has(z,{A:'signFirst',B:'twoTrail',C:'noAsk'}[op]))throw new Error('โต๊ะหิน '+op+' '+(z.last||{}).text);await p.evaluate(()=>document.querySelector('#sheet [data-a=close]')?.click());plan.push(s.hr+' โต๊ะหิน '+op)};
try{for(let i=0;i<70;i++){await adv(picks);await paper();await paper();await paper();const s=await S();if(s.phase!=='play')break;
  const n=await p.evaluate(()=>[CASE.cnt(__game.S,'boss'),CASE.cnt(__game.S,'hand')]);
  if(s.hr>=(lt?31:25)&&n[0]>=15&&n[1]>=8&&has(s,'noAsk','twoTrail')&&s.flags.given&&s.cond>=30)break;
  let done=0;for(const [w,q] of TASKS){if(!w(s)||!await usable(q))continue;await go(q);plan.push(s.hr+'['+s.cond+'/'+s.heat+'] '+q.label);done=1;break}
  if(!done)for(const q of [act('help'),act('gel'),act('song'),...['sri','boon','sajee','h1','h2','phum','leng','prajak','ote','riang','wan'].map(w=>talk(w)),act('idle')])if(await usable(q)){await go(q);plan.push(s.hr+' ว่าง:'+q.label);done=1;break}
  if(!done)throw new Error('ไม่มีอะไรให้ทำ')}
 await adv(picks);const pre=await S();const f=await p.evaluate(t=>__fill(t),TRUE.s27);if(f.length)throw new Error('ช่องสรุปไม่มีตัวเลือก '+f+' · '+pre.clues.join(' '));
 if(!await p.evaluate(()=>__submit()))throw new Error('ยื่นไม่ได้ hr '+pre.hr);await adv({f1:0,f2:3,f3:1,pa1:0,pa2:0,pa3:0,f4:2,f5:0});const e=await S();
 console.log(e.end&&e.end.id==='best'?'ok  ':'FAIL',name,JSON.stringify(e.end),'ยื่นตอนหน่วย',pre.hr,'กระดาษ',pre.cond,'รู้ตัว',pre.heat,'ไว้ใจ',pre.trust,'เงิน',pre.money,'หลักฐาน',pre.clues.length,await p.evaluate(c=>['boss','hand'].map(k=>c.filter(x=>CASE.C[x][k]).length).join('/'),pre.clues),JSON.stringify(pre.flags),'\n   ',plan.join(' · '));if(!e.end||e.end.id!=='best')bad++}catch(e){bad++;const s=await S();console.log('FAIL',name,e.message.slice(0,400),'\n',plan.join(' · '),'\n',JSON.stringify({hr:s.hr,cond:s.cond,heat:s.heat,trust:s.trust,ph:s.phase,node:s.node,end:s.end,flags:s.flags}),s.clues.join(' '))}
if(errs.length){bad++;console.log(errs)}await b.close()}process.exit(bad?1:0)})();
