// node tests/route_s31.js [clean|late]  เส้นทางจบดีที่สุดของ s31 ผ่านปุ่มจริงตั้งแต่ตีสอง ไม่แตะสถานะ ไม่จับโกหก ไม่พึ่งมินิเกม
// clean = ดูบันได โลง และตู้เสบียงทันก่อนลงตามสถานี · late = ไปไม่ทันทั้งสามที่ ใช้โทรหามูลนิธิ วิทยุหาเฮียกี่ และถามพยานแทน
const H=require('./h11'),{TRUE}=require('./lib'),WANT=process.argv.slice(2);
(async()=>{let bad=0;for(const name of ['clean','late']){if(WANT.length&&!WANT.includes(name))continue;
const {b,p,boot,S,click,adv,errs}=await H('?nostat=1&nomg=1&norand=1',420,'s31');await boot();
const lt=name==='late',picks={m1:0,m1b:1,m1c:lt?1:0,d1:lt?1:0,c_bear:0,c_last:lt?1:0,c_find:0,c_ring:1,c_door:lt?2:0,n1:0,n2:0,n3:1,n4:lt?1:0,n5:1,mo2:0,mo4:1,mo6:0,sg:1,pd1:0,pe1:0,pe2:0,pe3:0,pk1:0};
const has=(s,...c)=>c.every(x=>s.clues.includes(x)),no=c=>s=>!has(s,c),fl=(s,k)=>!!s.flags[k],late=h=>s=>!lt||s.hr>=h;
const ins=id=>({label:'ตรวจ '+id,sel:`[data-a=ins][data-id=${id}]`,tab:'dorm'}),talk=(w,k)=>({label:'คุย '+w,sel:`[data-a=talk][data-w=${w}]`,tab:'people',ans:k||'g'}),act=id=>({label:'ทำ '+id,sel:`[data-a=act][data-id=${id}]`,tab:'dorm'});
const TASKS=[[s=>s.cond<46&&s.flags.milk!=s.day,act('milk')],[s=>s.heat>=46&&s.flags.hush!=s.day,act('hush')],[s=>s.heat>=(lt?66:84)&&s.money>=120&&(!lt||s.hr<12||s.hr>=14)&&s.flags.treat!=s.day,act('treat')],
 [s=>!lt&&!has(s,'gash'),ins('coffin')],[s=>!lt&&!has(s,'holes'),ins('coffin')],[s=>!lt&&!has(s,'dew'),ins('step')],[no('roll'),ins('bag')],[s=>!fl(s,'hide'),ins('linen')],[s=>!lt&&!has(s,'keeTwo'),ins('diner')],[no('twoDest'),ins('seat')],[no('draft31'),ins('seat')],
 [no('oldMap'),ins('office')],[no('split'),ins('office')],[no('lampRed'),ins('cab')],[no('thud'),talk('tonkla')],[s=>s.hr>=12&&s.money>=100&&!has(s,'gash','holes'),act('callbox')],[s=>s.hr>=18&&!has(s,'keeTwo','keeDech'),act('callkee')],
 [s=>roped(s),act('open')],[no('gap5'),ins('dech')],[no('wt5'),ins('bag')],[no('bag36'),ins('dech')],[s=>s.hr>=27&&!has(s,'thud'),act('callton')],[s=>fl(s,'hide')&&!fl(s,'tapeB'),act('tapeB')],[no('wdHang'),talk('wangdee')],[no('letter'),talk('wangdee')],[s=>!fl(s,'sign'),act('sign')],
 [no('saidEmpty'),talk('maiprom','p')],[no('chAlone'),talk('chuen','p')],[no('noBoard'),talk('somkid','p')],[no('twoForms'),talk('somkid')],[no('dech113'),talk('dech')]];
const roped=s=>s.heat>=60&&!fl(s,'open')&&!has(s,'bag36')&&s.money>=120;
const usable=q=>p.evaluate(q=>{document.querySelector(`[data-tab=${q.tab}]`)?.click();const b=document.querySelector(q.sel);return !!b&&!b.disabled},q),plan=[];
const go=async q=>{await click(q.sel);if(q.ans)await click(`[data-a=ans][data-k=${q.ans}]`);await adv(picks)};
const close=()=>p.evaluate(()=>document.querySelector('#sheet [data-a=close]')?.click());
// ตาชั่งสามเวลา แล้วสามคำถาม ถูกครั้งเดียว ไม่ใช้เวลา
const free=async()=>{let s=await S();if(s.phase!=='play')return;
 if(!has(s,'swap')&&await p.evaluate(()=>CASE.scaleOn(__game.S))){await click('[data-tab=dorm]');await click('[data-a=sheet][data-s=scale]');for(const [i,v] of ['live','none','guard'].entries())await click(`#sheet [data-k=sw][data-i="${i}"][data-v=${v}]`);await click('#sheet [data-a=kx][data-k=ok]');await close();const z=await S();if(!has(z,'swap')||z.hr!==s.hr)throw new Error('ตาชั่ง '+z.last.text);plan.push(s.hr+' ตาชั่ง');s=z}
 for(const [id,a,ev] of [['extra','origin',['holes','crumbs','swap','roll']],['ask','guard',['twoDest','draft31','env500','sideDoor']],['empty','dech',['saidEmpty']]]){if((s.ask||{})[id]?.ok)continue;const c=ev.find(x=>has(s,x));if(!c)break;
  await click('[data-tab=dorm]');await click('[data-a=sheet][data-s=ask]');await click(`#sheet [data-a=aska][data-v=${a}]`);await click(`#sheet [data-a=aske][data-v=${c}]`);await click('#sheet [data-a=askgo]');await close();const z=await S();if(!z.ask[id].ok||z.hr!==s.hr)throw new Error('คำถาม '+id+' '+z.ask[id].msg);plan.push(s.hr+' ตอบ '+id);s=z}};
try{for(let i=0;i<60;i++){await adv(picks);await free();const s=await S();if(s.phase!=='play')break;
  const n=await p.evaluate(()=>[CASE.cnt(__game.S,'boss'),CASE.cnt(__game.S,'hand')]);
  if(s.hr>=(lt?24:26)&&n[0]>=13&&n[1]>=7&&has(s,'swap','bag36','knewEmpty')&&s.flags.sign&&s.cond>=40)break;
  let done=0;for(const [w,q] of TASKS){if(!w(s)||!await usable(q))continue;await go(q);plan.push(s.hr+'['+s.cond+'/'+s.heat+'] '+q.label);done=1;break}
  if(!done)for(const q of [act('help'),act('milk'),act('hush'),act('treat'),act('recall'),act('tapeA'),...['maiprom','somkid','sompong','tonkla','chuen','kee','dech','dahla','wangdee','box'].map(w=>talk(w)),act('idle')])if(await usable(q)){await go(q);plan.push(s.hr+' ว่าง:'+q.label);done=1;break}
  if(!done)throw new Error('ไม่มีอะไรให้ทำ')}
 await adv(picks);const pre=await S();const f=await p.evaluate(t=>__fill(t),TRUE.s31);if(f.length)throw new Error('ช่องสรุปไม่มีตัวเลือก '+f+' · '+pre.clues.join(' '));
 if(!await p.evaluate(()=>__submit()))throw new Error('ยื่นไม่ได้ hr '+pre.hr);await adv({f1:lt?1:0,f2:lt?1:0,pa1:1,pa2:1,pa3:1,f3:lt?1:0,f4:0});const e=await S();
 console.log(e.end&&e.end.id==='best'?'ok  ':'FAIL',name,JSON.stringify(e.end),'ยื่นตอนหน่วย',pre.hr,'สงบ',pre.cond,'รู้ตัว',pre.heat,'ไว้ใจ',pre.trust,'ทิป',pre.money,'หลักฐาน',pre.clues.length,await p.evaluate(c=>['boss','hand'].map(k=>c.filter(x=>CASE.C[x][k]).join(',')).join(' | '),pre.clues),JSON.stringify(pre.flags),'\n   ',plan.join(' · '));if(!e.end||e.end.id!=='best')bad++}catch(e){bad++;const s=await S();console.log('FAIL',name,e.message.slice(0,400),'\n',plan.join(' · '),'\n',JSON.stringify({hr:s.hr,cond:s.cond,heat:s.heat,trust:s.trust,money:s.money,ph:s.phase,node:s.node,end:s.end,flags:s.flags}),s.clues.join(' '))}
if(errs.length){bad++;console.log(errs)}await b.close()}process.exit(bad?1:0)})();
