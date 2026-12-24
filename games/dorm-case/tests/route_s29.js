// node tests/route_s29.js [clean|van2]  เส้นทางจบดีที่สุดของ s29 ผ่านปุ่มจริงตั้งแต่เที่ยงคืน ไม่แตะสถานะ ไม่พึ่งมินิเกม สลับสามคนตามปุ่มในแผง
// clean = ไม่ใช้รถตู้ เคาะหอจันทร์แรมแทน · van2 = รถตู้ไปรับคนกะดึก ฉากตามเวลาเลือกอีกทาง
const H=require('./h11'),{TRUE}=require('./lib'),WANT=process.argv.slice(2);
(async()=>{let bad=0;for(const name of ['clean','van2']){if(WANT.length&&!WANT.includes(name))continue;
const {b,p,boot,S,click,adv,errs}=await H('?nostat=1&nomg=1&norand=1',420,'s29');await boot();
const v2=name==='van2',picks={m1:v2?1:0,m1b:0,m1c:0,c_two:2,c_order:1,c_diw:v2?1:2,c_dark:v2?1:2,c_early:0,n1:1,n2:0,n3:0,n4:0,n5:0,mo2:1,mo4:1,mo6:1};
const has=(s,...c)=>c.every(x=>s.clues.includes(x)),no=c=>s=>!has(s,c),W=s=>(s.w3||{}).w||'a',gp=(s,g)=>g in (s.gp||{});
const ins=(w,id)=>({w,label:w+' ตรวจ '+id,sel:`[data-a=ins][data-id=${id}]`,tab:'dorm'}),talk=(w,x,k)=>({w,label:w+' คุย '+x,sel:`[data-a=talk][data-w=${x}]`,tab:'people',ans:k||'g'}),act=id=>({label:'ทำ '+id,sel:`[data-a=act][data-id=${id}]`,tab:'dorm'}),grp=(w,id)=>({w,label:w+' ไปบอก '+id,list:id});
const TASKS=[[s=>s.cond<34&&s.flags.nap!=s.day,act('nap')],[s=>s.heat>=62&&s.flags.calm!=s.day,act('calm')],
 [no('ownRule'),ins('a','shop')],[no('jobPost'),ins('b','board')],[no('feeCall'),ins('c','queue')],[no('rows412'),ins('a','shelf')],[no('radio52'),talk('b','mild')],[no('hitList'),ins('c','queue')],[s=>!gp(s,'stud'),grp('b','stud')],
 [s=>v2&&!has(s,'duckVan'),ins('b','van')],[s=>v2&&!has(s,'nightShift'),ins('b','van')],[s=>v2&&!gp(s,'night'),grp('b','night')],
 [no('proxyRule'),ins('a','shop')],[no('oteTape'),talk('a','ote')],[no('farList'),talk('a','ote')],[s=>!gp(s,'far'),grp('c','far')],[no('fakeMsg'),ins('c','pantry')],[no('askOwn'),talk('a','boon')],[no('sriHus'),talk('a','sri')],[no('sriReady'),talk('a','sri')],
 [no('qOne'),ins('a','line')],[no('followSri'),ins('a','line')],[s=>!gp(s,'market')&&s.hr>=18,grp('a','market')],[no('diwJob'),talk('b','diw')],[no('noCash'),ins('b','env')],[no('panRescue'),talk('b','lungpan')],[no('phumList'),talk('a','phum')],[no('phumRule'),talk('a','phum')],[no('nineBooks'),ins('a','shelf')],
 [s=>!gp(s,'line'),grp('a','line')],[s=>!v2&&!gp(s,'dorm'),grp('a','dorm')],[s=>!s.flags.otesafe,talk('a','ote')],[no('blankHead'),ins('b','env')],[no('zeroAcct'),ins('c','bank')]];
const usable=q=>p.evaluate(q=>{document.querySelector(`[data-tab=${q.tab}]`)?.click();const b=document.querySelector(q.sel);return !!b&&!b.disabled},q),plan=[];
const kx=(k,v)=>click(`#sheet [data-a=kx][data-k=${k}]`+(v!=null?`[data-v="${v}"]`:''));
const sw=async w=>{if(!w||W(await S())===w)return;await click('[data-tab=dorm]');await click(`[data-a=kx][data-k=sw][data-v=${w}]`)};
const can=async q=>{const w0=W(await S());await sw(q.w);if(q.list){await click('[data-tab=dorm]');await click('[data-a=sheet][data-s=list]');const o=await p.evaluate(g=>{const b=document.querySelector(`#sheet [data-a=kx][data-k=go][data-v=${g}]`);return !!b&&!b.disabled},q.list);if(!o)await click('#sheet [data-a=close]');if(!o)await sw(w0);return o}const o=await usable(q);if(!o)await sw(w0);return o};
const go=async q=>{if(q.list){await kx('go',q.list);await adv(picks);return}await click(q.sel);if(q.ans)await click(`[data-a=ans][data-k=${q.ans}]`);await adv(picks)};
// โต๊ะสามสาย: ถูกต้องไม่กินเวลา
const three=async()=>{const s=await S();if(s.phase!=='play')return;const op=!has(s,'sameRoom')&&has(s,'oteTape','buyerMsg','dogTape')?'A':!has(s,'chain')&&has(s,'followSri','phumRule','panRescue','farList','radio52')?'B':!has(s,'plain')&&has(s,'fakeMsg','slowVoice','ownRule')?'C':'';if(!op)return;
  await click('[data-tab=dorm]');await click('[data-a=sheet][data-s=three]');
  if(op==='A'){await kx('a','loop');await kx('a','dead');await kx('chkA')}
  if(op==='B'){for(const [d,v] of [['market','sri'],['dorm','phum'],['old','pan'],['far','ote'],['night','mild']]){await kx('d',d);await kx('v',v)}await kx('chkB')}
  if(op==='C'){for(const m of ['own','nosign','ask','read'])await kx('m',m);await kx('chkC')}
  const z=await S();if(z.hr!==s.hr||!has(z,{A:'sameRoom',B:'chain',C:'plain'}[op]))throw new Error('โต๊ะสามสาย '+op+' '+(z.last||{}).text);await p.evaluate(()=>document.querySelector('#sheet [data-a=close]')?.click());plan.push(s.hr+' โต๊ะ '+op)};
try{for(let i=0;i<70;i++){await adv(picks);await three();await three();await three();const s=await S();if(s.phase!=='play')break;
  const n=await p.evaluate(()=>[CASE.cnt(__game.S,'boss'),CASE.cnt(__game.S,'hand'),CASE.bk(__game.S)]);
  if(s.hr>=32&&n[0]>=15&&n[1]>=11&&n[2]>=300&&has(s,'sameRoom','chain','plain'))break;
  let done=0;for(const [w,q] of TASKS){if(!w(s)||!await can(q))continue;await go(q);plan.push(s.hr+'['+s.cond+'/'+s.heat+'] '+q.label);done=1;break}
  if(!done)for(const q of [act('help'),act('nap'),act('calm'),act('ginger'),act('idle')])if(await usable(q)){await go(q);plan.push(s.hr+' ว่าง:'+q.label);done=1;break}
  if(!done)throw new Error('ไม่มีอะไรให้ทำ')}
 await adv(picks);const pre=await S();const f=await p.evaluate(t=>__fill(t),TRUE.s29);if(f.length)throw new Error('ช่องสรุปไม่มีตัวเลือก '+f+' · '+pre.clues.join(' '));
 if(!await p.evaluate(()=>__submit()))throw new Error('ยื่นไม่ได้ hr '+pre.hr);await adv({f1:0,f2:0,f3:v2?2:1,f4:1,f5:0});const e=await S();
 console.log(e.end&&e.end.id==='best'?'ok  ':'FAIL',name,JSON.stringify(e.end),'ยื่นตอนหน่วย',pre.hr,'แรง',pre.cond,'รู้ตัว',pre.heat,'ไว้ใจ',pre.trust,'เงิน',pre.money,'หลักฐาน',pre.clues.length,await p.evaluate(c=>['boss','hand'].map(k=>c.filter(x=>CASE.C[x][k]).length).join('/')+' เล่ม '+CASE.bk(__game.S),pre.clues),JSON.stringify(pre.gp),'\n   ',plan.join(' · '));if(!e.end||e.end.id!=='best')bad++}catch(e){bad++;const s=await S();console.log('FAIL',name,e.message.slice(0,400),'\n',plan.join(' · '),'\n',JSON.stringify({hr:s.hr,cond:s.cond,heat:s.heat,trust:s.trust,ph:s.phase,node:s.node,end:s.end,flags:s.flags,gp:s.gp,w3:s.w3}),s.clues.join(' '))}
if(errs.length){bad++;console.log(errs)}await b.close()}process.exit(bad?1:0)})();
