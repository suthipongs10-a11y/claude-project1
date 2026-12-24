// node tests/route_s17.js [safe|mom]  เส้นทางจบดีที่สุดของ s17 ผ่านปุ่มจริงตั้งแต่เที่ยงคืน ไม่แตะสถานะ ไม่จับโกหก ไม่พึ่งมินิเกม
// safe = เก็บกล่องไว้ให้ตำรวจ · mom = ให้แม่ถ่ายส่งมา
const H=require('./h11'),{TRUE}=require('./lib'),WANT=process.argv.slice(2);
(async()=>{let bad=0;for(const name of ['safe','mom']){if(WANT.length&&!WANT.includes(name))continue;
const {b,p,boot,S,click,adv,errs}=await H('?nostat=1&nomg=1&norand=1',420,'s17');await boot();
const picks={m1:1,m1b:0,c_mom1:1,c_mom2:1,c_tin:name==='safe'?1:0,c_flow:1,c_wipe:0,c_sign:1,n1:1,n2:0,n3:1,n4:1,n5:0,mo2:1,mo4:0,mo6:1};
const has=(s,...c)=>c.every(x=>s.clues.includes(x));
const ins=id=>({label:'ตรวจ '+id,sel:`[data-a=ins][data-id=${id}]`,tab:'dorm'}),talk=w=>({label:'คุย '+w,sel:`[data-a=talk][data-w=${w}]`,tab:'people',ans:1}),act=id=>({label:'ทำ '+id,sel:`[data-a=act][data-id=${id}]`,tab:'dorm'});
const no=c=>s=>!has(s,c);
const TASKS=[[s=>s.cond<44&&s.flags.queue!=s.day,act('queue')],[s=>s.heat>=66&&s.flags.cups!=s.day,act('cups')],[no('chalitKey'),ins('lob')],[no('log18'),ins('desk')],[no('callback'),ins('desk')],[no('queue19'),ins('srv')],[s=>!has(s,'beep15')||!has(s,'seam'),ins('qa')],[no('tape19'),ins('srv')],
 [s=>!s.flags.backup&&has(s,'tape19'),act('backup')],[no('exportLog'),ins('srv')],[no('score96'),ins('qa')],[no('editLog'),ins('glass')],[no('fortyOne'),ins('srv')],[no('greenPen'),ins('qa')],[no('drawerPage'),ins('glass')],[no('goldLeaf'),ins('qa')],[no('doorLog'),ins('lob')]];
const usable=q=>p.evaluate(q=>{document.querySelector(`[data-tab=${q.tab}]`)?.click();const b=document.querySelector(q.sel);return !!b&&!b.disabled},q),plan=[];
const go=async q=>{await click(q.sel);if(q.ans)await click('[data-a=ans][data-k=g]');await adv(picks)};
const tape=async()=>{const s=await S();if(s.phase!=='play'||!has(s,'tape19','voice2am')||(s.tp||{}).done)return;for(const [a,l] of [['p1','l1'],['p2','l3'],['p3','l5'],['p4','l6'],['p5','l8']]){await click('[data-tab=dorm]');if(!await p.evaluate(()=>document.querySelector('#sheet').classList.contains('on')))await click('[data-a=sheet][data-s=tape]');
   await click(`#sheet [data-k=piece][data-v=${a}]`);await click(`#sheet [data-k=ln][data-v=${l}]`);await click('#sheet [data-k=put]')}
  const z=await S();if(!z.tp.done||z.tp.miss||z.hr!==s.hr)throw new Error('แผ่นเทป '+JSON.stringify(z.tp));await p.evaluate(()=>document.querySelector('#sheet [data-a=close]')?.click());plan.push(s.hr+' เทียบเทปครบ')};
try{for(let i=0;i<60;i++){await adv(picks);await tape();const s=await S();if(s.phase!=='play')break;
  const boss=await p.evaluate(()=>[CASE.cnt(__game.S,'boss'),CASE.cnt(__game.S,'hand')]);
  if(s.hr>=24&&boss[0]>=5&&boss[1]>=4&&s.tp&&s.tp.done&&s.flags.backup&&s.cond>=30&&has(s,'notebook'))break;
  let done=0;for(const [w,q] of TASKS){if(!w(s)||!await usable(q))continue;await go(q);plan.push(s.hr+' '+q.label);done=1;break}
  if(!done)for(const q of [act('queue'),act('cups'),talk('chalit'),talk('bird'),talk('wa'),talk('sasi'),talk('wari'),talk('pat'),talk('ampai'),talk('phat'),talk('sajee'),talk('nik')])if(await usable(q)){await go(q);plan.push(s.hr+' ว่าง:'+q.label);done=1;break}
  if(!done)throw new Error('ไม่มีอะไรให้ทำ')}
 await adv(picks);const pre=await S();const f=await p.evaluate(t=>__fill(t),TRUE.s17);if(f.length)throw new Error('ช่องสรุปไม่มีตัวเลือก '+f+' · '+pre.clues.join(' '));
 if(!await p.evaluate(()=>__submit()))throw new Error('ยื่นไม่ได้ hr '+pre.hr);await adv({f1:0,f2:0,f3:0,f4:0});const e=await S();
 console.log(e.end&&e.end.id==='best'?'ok  ':'FAIL',name,JSON.stringify(e.end),'ยื่นตอนหน่วย',pre.hr,'เงินตามทัน',pre.cond,'รู้ตัว',pre.heat,'ไว้ใจ',pre.trust,'หลักฐาน',pre.clues.length,'\n   ',plan.join(' · '));if(!e.end||e.end.id!=='best')bad++}catch(e){bad++;const s=await S();console.log('FAIL',name,e.message.slice(0,400),'\n',plan.join(' · '),'\n',JSON.stringify({hr:s.hr,cond:s.cond,heat:s.heat,ph:s.phase,node:s.node}),s.clues.join(' '))}
if(errs.length){bad++;console.log(errs)}await b.close()}process.exit(bad?1:0)})();
