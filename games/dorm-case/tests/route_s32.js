// node tests/route_s32.js [clean|late]  เส้นทางจบดีที่สุดของ s32 ผ่านปุ่มจริงตั้งแต่ตีสอง ไม่แตะสถานะ ไม่จับโกหก ไม่พึ่งมินิเกม
// clean = ดูผ้าปูโต๊ะ คุยกับโจ้ และดูแผงไฟทันก่อนลงตามสถานี · late = ไปไม่ทัน ใช้โทรหาร้านซักผ้า โจ้ เฮียกี่ และปรางแทน
const H=require('./h11'),{TRUE}=require('./lib'),WANT=process.argv.slice(2);
(async()=>{let bad=0;for(const name of ['clean','late']){if(WANT.length&&!WANT.includes(name))continue;
const {b,p,boot,S,click,adv,errs}=await H('?nostat=1&nomg=1&norand=1',420,'s32');await boot();
const lt=name==='late',picks={m1:0,m1b:1,m1c:lt?1:0,c_hen:1,c_jo:lt?1:0,c_sig:lt?1:0,c_train:lt?1:0,c_back:lt?1:0,c_let:lt?2:0,n1:0,n2:0,n3:1,n4:lt?1:0,n5:1,mo2:0,mo4:1,mo6:0,sg:1,pd1:0,pe1:0,pk1:0};
const has=(s,...c)=>c.every(x=>s.clues.includes(x)),no=c=>s=>!has(s,c),fl=(s,k)=>!!s.flags[k],late=h=>s=>!lt||s.hr>=h;
const ins=id=>({label:'ตรวจ '+id,sel:`[data-a=ins][data-id=${id}]`,tab:'dorm'}),talk=(w,k)=>({label:'คุย '+w,sel:`[data-a=talk][data-w=${w}]`,tab:'people',ans:k||'g'}),act=id=>({label:'ทำ '+id,sel:`[data-a=act][data-id=${id}]`,tab:'dorm'});
const TASKS=[[s=>s.cond<46&&s.flags.milk!=s.day,act('milk')],[s=>s.heat>=46&&s.flags.hush!=s.day,act('hush')],[s=>s.heat>=(lt?66:84)&&s.money>=120&&(!lt||s.hr<12||s.hr>=14)&&s.flags.treat!=s.day,act('treat')],
 [s=>!lt&&!has(s,'tilt'),ins('table')],[no('penWall'),ins('gap')],[no('button'),ins('gap')],[s=>!lt&&!has(s,'joGone'),talk('jo')],[s=>!lt&&!has(s,'joMon'),talk('jo','p')],[s=>!lt&&!has(s,'breaker'),ins('panel')],[s=>!lt&&!has(s,'balm'),ins('panel')],
 [s=>s.hr>=6&&!has(s,'tilt'),act('callwash')],[s=>!!(s.ask||{}).where?.ok&&!fl(s,'lamp'),act('lamp')],[no('copy36'),ins('seat')],[no('lam19'),ins('seat')],[no('last31'),ins('desk')],[no('snip'),talk('chuen')],[s=>!lt&&!has(s,'prBag'),talk('prang')],[s=>!lt&&!has(s,'prSong'),talk('prang','p')],
 [s=>s.hr>=12&&!has(s,'joGone','joMon'),act('calljo')],[s=>s.hr>=18&&!has(s,'breaker','askTun'),act('callkee')],[s=>s.hr>=27&&!has(s,'prSong'),act('callprang')],[s=>roped(s),act('open')],[no('tape800'),ins('cab')],[no('revDust'),ins('cab')],[no('lampNo2'),ins('hook')],[no('cert'),ins('hook')],[no('noBurn'),ins('seat')],[no('bagNest'),ins('nest')],
 [no('seat9'),ins('berth')],[no('card12'),ins('berth')],[no('soot'),ins('tail')],[no('tailback'),talk('wangdee')],[no('clasp'),talk('somkid','p')],[no('chain'),talk('somkid')]];
const roped=s=>s.heat>=60&&!fl(s,'open')&&!has(s,'bagNest')&&s.money>=120;
const usable=q=>p.evaluate(q=>{document.querySelector(`[data-tab=${q.tab}]`)?.click();const b=document.querySelector(q.sel);return !!b&&!b.disabled},q),plan=[];
const go=async q=>{await click(q.sel);if(q.ans)await click(`[data-a=ans][data-k=${q.ans}]`);await adv(picks)};
const close=()=>p.evaluate(()=>document.querySelector('#sheet [data-a=close]')?.click());
// แผ่นความมืดสองครั้ง แล้วสามคำถาม ถูกครั้งเดียว ไม่ใช้เวลา
const free=async()=>{let s=await S();if(s.phase!=='play')return;
 for(const [id,a,ev] of [['times','two',['tape800','revDust','tilt','hen2','ears2']],['where','tunnel',['penWall','button','thrown']],['want','one',['cards34','noBurn','oneHand']]]){if((s.ask||{})[id]?.ok)continue;const c=ev.find(x=>has(s,x));if(!c)break;
  await click('[data-tab=dorm]');await click('[data-a=sheet][data-s=ask]');await click(`#sheet [data-a=aska][data-v=${a}]`);await click(`#sheet [data-a=aske][data-v=${c}]`);await click('#sheet [data-a=askgo]');await close();const z=await S();if(!z.ask[id].ok||z.hr!==s.hr)throw new Error('คำถาม '+id+' '+z.ask[id].msg);plan.push(s.hr+' ตอบ '+id);s=z}
 if(!has(s,'split2')&&await p.evaluate(()=>CASE.darkOn(__game.S)&&CASE.DROW.every(r=>__game.S.clues.includes(r[0])))){await click('[data-tab=dorm]');await click('[data-a=sheet][data-s=dark]');for(let i=0;i<6;i++)await click(`#sheet [data-k=dk][data-i="${i}"][data-v="${1+i%2}"]`);await click('#sheet [data-a=kx][data-k=ok]');await close();const z=await S();if(!has(z,'split2')||z.hr!==s.hr)throw new Error('ความมืด '+z.last.text);plan.push(s.hr+' แยกความมืด')}};
try{for(let i=0;i<60;i++){await adv(picks);await free();const s=await S();if(s.phase!=='play')break;
  const n=await p.evaluate(()=>[CASE.cnt(__game.S,'boss'),CASE.cnt(__game.S,'hand')]);
  if(s.hr>=(lt?24:26)&&n[0]>=13&&n[1]>=7&&has(s,'split2','noBurn','oneCard')&&s.flags.lamp&&s.cond>=40)break;
  let done=0;for(const [w,q] of TASKS){if(!w(s)||!await usable(q))continue;await go(q);plan.push(s.hr+'['+s.cond+'/'+s.heat+'] '+q.label);done=1;break}
  if(!done)for(const q of [act('help'),act('milk'),act('hush'),act('treat'),act('recall'),act('tapeA'),...['maiprom','somkid','sompong','prang','chuen','kee','montri','wangdee','box'].map(w=>talk(w)),act('idle')])if(await usable(q)){await go(q);plan.push(s.hr+' ว่าง:'+q.label);done=1;break}
  if(!done)throw new Error('ไม่มีอะไรให้ทำ')}
 await adv(picks);const pre=await S();const f=await p.evaluate(t=>__fill(t),TRUE.s32);if(f.length)throw new Error('ช่องสรุปไม่มีตัวเลือก '+f+' · '+pre.clues.join(' '));
 if(!await p.evaluate(()=>__submit()))throw new Error('ยื่นไม่ได้ hr '+pre.hr);await adv({f1:lt?1:0,f2:lt?1:0,pa1:1,pa2:1,pa3:1,f3:lt?1:0,f4:0});const e=await S();
 console.log(e.end&&e.end.id==='best'?'ok  ':'FAIL',name,JSON.stringify(e.end),'ยื่นตอนหน่วย',pre.hr,'สงบ',pre.cond,'รู้ตัว',pre.heat,'ไว้ใจ',pre.trust,'ทิป',pre.money,'หลักฐาน',pre.clues.length,await p.evaluate(c=>['boss','hand'].map(k=>c.filter(x=>CASE.C[x][k]).join(',')).join(' | '),pre.clues),JSON.stringify(pre.flags),'\n   ',plan.join(' · '));if(!e.end||e.end.id!=='best')bad++}catch(e){bad++;const s=await S();console.log('FAIL',name,e.message.slice(0,400),'\n',plan.join(' · '),'\n',JSON.stringify({hr:s.hr,cond:s.cond,heat:s.heat,trust:s.trust,money:s.money,ph:s.phase,node:s.node,end:s.end,flags:s.flags}),s.clues.join(' '))}
if(errs.length){bad++;console.log(errs)}await b.close()}process.exit(bad?1:0)})();
