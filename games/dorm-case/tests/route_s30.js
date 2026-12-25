// node tests/route_s30.js [clean|late]  เส้นทางจบดีที่สุดของ s30 ผ่านปุ่มจริงตั้งแต่ตีสอง ไม่แตะสถานะ ไม่จับโกหก ไม่พึ่งมินิเกม
// clean = ดูเตียงกับครัวทันก่อนย้าย เปิดถุงที่สี่เอง ฟังข้อความเสียง · late = ไปไม่ทันทั้งสองที่ ใช้ตู้สัมภาระ โทรหาบ้านเสาแดง ครู และเฮียกี่ แทน
const H=require('./h11'),{TRUE}=require('./lib'),WANT=process.argv.slice(2);
(async()=>{let bad=0;for(const name of ['clean','late']){if(WANT.length&&!WANT.includes(name))continue;
const {b,p,boot,S,click,adv,errs}=await H('?nostat=1&nomg=1&norand=1',420,'s30');await boot();
const lt=name==='late',picks={m1:lt?1:0,m1b:1,m1c:lt?1:0,c_plate:lt?1:0,c_bag:lt?1:0,c_phone:lt?1:0,c_dark:lt?2:0,c_gap:lt?2:0,n1:1,n2:1,n3:1,n4:lt?1:0,n5:1,mo2:0,mo4:0,mo6:0,pb1:0,pb2:0,pk1:0};
const has=(s,...c)=>c.every(x=>s.clues.includes(x)),no=c=>s=>!has(s,c),fl=(s,k)=>!!s.flags[k],late=h=>s=>!lt||s.hr>=h;
const ins=id=>({label:'ตรวจ '+id,sel:`[data-a=ins][data-id=${id}]`,tab:'dorm'}),talk=(w,k)=>({label:'คุย '+w,sel:`[data-a=talk][data-w=${w}]`,tab:'people',ans:k||'g'}),act=id=>({label:'ทำ '+id,sel:`[data-a=act][data-id=${id}]`,tab:'dorm'});
const TASKS=[[s=>s.cond<46&&s.flags.milk!=s.day,act('milk')],[s=>s.heat>=46&&s.flags.hush!=s.day,act('hush')],[s=>s.heat>=84&&s.money>=120&&s.flags.treat!=s.day,act('treat')],
 [s=>!lt&&!has(s,'nape'),ins('berth')],[s=>!lt&&!has(s,'freeTk'),ins('berth')],[s=>lt&&s.hr>=6&&!has(s,'nape'),act('body')],[no('rung'),ins('aisle')],[no('chip'),ins('aisle')],[no('sheetMiss'),ins('linen')],
 [s=>!lt&&!has(s,'dinerMid'),ins('diner')],[s=>!lt&&!has(s,'keePass'),ins('diner')],[no('narFour'),talk('narong')],[no('chDrunk'),talk('chuen')],[no('orderSlip'),ins('nook')],
 [s=>!lt&&!has(s,'clickTwo'),talk('sayut')],[no('punchSt'),ins('office')],[no('stubs26'),ins('office')],[no('rateCard'),ins('office')],[s=>roped(s),act('open')],[no('waybill'),ins('bag')],[no('parcel'),ins('linen')],
 [s=>s.hr>=6&&!has(s,'sheetRed')&&s.money>=100,act('callbag')],[s=>s.hr>=12&&!has(s,'clickTwo','snoreEnd','shoes'),act('callsayut')],[s=>s.hr>=18&&!has(s,'keePass','sober'),act('callkee')],[no('jolt'),ins('cab')],
 [s=>has(s,'tulVoice')&&!fl(s,'mom'),act('callmom')],[no('chLift'),talk('chuen')],[no('gapMan'),talk('sompong')],[no('drunkForm'),talk('somkid')],[no('deadBro'),talk('somkid')],[no('kajThree'),talk('kaj')]];
const roped=s=>s.heat>=60&&!fl(s,'open')&&!has(s,'rateCard')&&s.money>=120;
const usable=q=>p.evaluate(q=>{document.querySelector(`[data-tab=${q.tab}]`)?.click();const b=document.querySelector(q.sel);return !!b&&!b.disabled},q),plan=[];
const go=async q=>{await click(q.sel);if(q.ans)await click(`[data-a=ans][data-k=${q.ans}]`);await adv(picks)};
const close=()=>p.evaluate(()=>document.querySelector('#sheet [data-a=close]')?.click());
// ผังขบวน แล้วสามคำถาม ถูกครั้งเดียว ไม่ใช้เวลา
const free=async()=>{let s=await S();if(s.phase!=='play')return;
 if(!has(s,'order')&&await p.evaluate(()=>CASE.carsOn(__game.S))){await click('[data-tab=dorm]');await click('[data-a=sheet][data-s=cars]');for(let i=0;i<4;i++)await click('#sheet [data-k=mv][data-v="-1"]');await click('#sheet [data-k=ok]');await close();const z=await S();if(!has(z,'order')||z.hr!==s.hr)throw new Error('ผังขบวน '+z.last.text);plan.push(s.hr+' ผังขบวน');s=z}
 for(const [id,a,ev] of [['how','hit',['nape','rung','sheetRed']],['when','pre',['clickTwo','jolt','snoreEnd','sheetMiss','curt40']],['who','narong',['order']]]){if((s.ask||{})[id]?.ok)continue;const c=ev.find(x=>has(s,x));if(!c)break;
  await click('[data-tab=dorm]');await click('[data-a=sheet][data-s=ask]');await click(`#sheet [data-a=aska][data-v=${a}]`);await click(`#sheet [data-a=aske][data-v=${c}]`);await click('#sheet [data-a=askgo]');await close();const z=await S();if(!z.ask[id].ok||z.hr!==s.hr)throw new Error('คำถาม '+id+' '+z.ask[id].msg);plan.push(s.hr+' ตอบ '+id);s=z}};
try{for(let i=0;i<60;i++){await adv(picks);await free();const s=await S();if(s.phase!=='play')break;
  const n=await p.evaluate(()=>[CASE.cnt(__game.S,'boss'),CASE.cnt(__game.S,'hand')]);
  if(s.hr>=(lt?31:26)&&n[0]>=12&&n[1]>=7&&has(s,'order','parcel','sameCar')&&s.flags.mom&&s.cond>=40)break;
  let done=0;for(const [w,q] of TASKS){if(!w(s)||!await usable(q))continue;await go(q);plan.push(s.hr+'['+s.cond+'/'+s.heat+'] '+q.label);done=1;break}
  if(!done)for(const q of [act('help'),act('milk'),act('hush'),act('treat'),act('tape'),act('recall'),...['maiprom','somkid','sompong','kaj','chuen','kee','narong','sayut','box'].map(w=>talk(w)),act('idle')])if(await usable(q)){await go(q);plan.push(s.hr+' ว่าง:'+q.label);done=1;break}
  if(!done)throw new Error('ไม่มีอะไรให้ทำ')}
 await adv(picks);const pre=await S();const f=await p.evaluate(t=>__fill(t),TRUE.s30);if(f.length)throw new Error('ช่องสรุปไม่มีตัวเลือก '+f+' · '+pre.clues.join(' '));
 if(!await p.evaluate(()=>__submit()))throw new Error('ยื่นไม่ได้ hr '+pre.hr);await adv({f1:0,f2:lt?0:1,f3:0,f4:0});const e=await S();
 console.log(e.end&&e.end.id==='best'?'ok  ':'FAIL',name,JSON.stringify(e.end),'ยื่นตอนหน่วย',pre.hr,'สงบ',pre.cond,'รู้ตัว',pre.heat,'ไว้ใจ',pre.trust,'ทิป',pre.money,'หลักฐาน',pre.clues.length,await p.evaluate(c=>['boss','hand'].map(k=>c.filter(x=>CASE.C[x][k]).join(',')).join(' | '),pre.clues),JSON.stringify(pre.flags),'\n   ',plan.join(' · '));if(!e.end||e.end.id!=='best')bad++}catch(e){bad++;const s=await S();console.log('FAIL',name,e.message.slice(0,400),'\n',plan.join(' · '),'\n',JSON.stringify({hr:s.hr,cond:s.cond,heat:s.heat,trust:s.trust,money:s.money,ph:s.phase,node:s.node,end:s.end,flags:s.flags}),s.clues.join(' '))}
if(errs.length){bad++;console.log(errs)}await b.close()}process.exit(bad?1:0)})();
