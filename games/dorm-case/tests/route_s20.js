// node tests/route_s20.js [line|call]  เส้นทางจบดีที่สุดของ s20 ผ่านปุ่มจริงตั้งแต่สี่ทุ่ม ไม่แตะสถานะ ไม่จับโกหก ไม่พึ่งมินิเกม
// line = ถือสายตอน 02:10 · call = ปล่อยสาย 02:10 แล้วโทรหาเองทีหลัง
const H=require('./h11'),{TRUE}=require('./lib'),WANT=process.argv.slice(2);
(async()=>{let bad=0;for(const name of ['line','call']){if(WANT.length&&!WANT.includes(name))continue;
const {b,p,boot,S,click,adv,errs}=await H('?nostat=1&nomg=1&norand=1',420,'s20');await boot();
const picks={m1:0,m1b:0,m1c:0,c_face:0,c_quit:1,c_rice:2,c_line:name==='line'?0:2,c_hold:0,c_know:0,n1:0,n2:0,n3:1,n4:0,n5:1,mo2:1,mo4:0,mo6:1};
const has=(s,...c)=>c.every(x=>s.clues.includes(x));
const ins=id=>({label:'ตรวจ '+id,sel:`[data-a=ins][data-id=${id}]`,tab:'dorm'}),talk=w=>({label:'คุย '+w,sel:`[data-a=talk][data-w=${w}]`,tab:'people',ans:1}),act=id=>({label:'ทำ '+id,sel:`[data-a=act][data-id=${id}]`,tab:'dorm'});
const no=c=>s=>!has(s,c);
const TASKS=[[s=>s.flags.cop&&!s.flags.held&&s.hr>=(name==='line'?27:26),act('hold')],[s=>has(s,'sixTimes')&&!has(s,'barnLight','powerBill')&&!s.flags.cop,talk('wa')],[s=>!s.flags.cop,act('cop')],[s=>s.cond<46&&s.flags.freeze!=s.day,act('freeze')],[s=>s.heat>=66&&s.flags.talkh!=s.day,act('talkh')],
 [no('stickyNote'),ins('desk')],[no('greetNew'),ins('srv')],[no('logD'),talk('bird')],[no('logA'),talk('jiab')],[no('logB'),ins('srv')],[no('logC'),ins('desk')],[no('logF'),ins('desk')],[no('budgetHole'),talk('thawat')],[no('boothLog'),ins('booth')],[no('list14'),ins('booth')],[no('thaenCar'),talk('thaen')],[no('fakeRec'),talk('taew')],[no('sewTrack'),talk('taew')],
 [no('logA'),ins('desk')],[no('logD'),ins('glass')],[no('pouchRun'),ins('cart')],[no('thaenSew'),talk('thaen')],[no('blankDay1'),ins('glass')],[no('voiceDeed'),ins('dir')],[no('hallTally'),ins('hall')],[no('flowEnd'),ins('acct')],[no('freezeFast'),ins('acct')],[no('flowEnd'),ins('acct')],[no('pouchPhone'),ins('cart')],[no('coopBook'),ins('coop')],[no('barnLight'),ins('road')]];
const usable=q=>p.evaluate(q=>{document.querySelector(`[data-tab=${q.tab}]`)?.click();const b=document.querySelector(q.sel);return !!b&&!b.disabled},q),plan=[];
const go=async q=>{await click(q.sel);if(q.ans)await click('[data-a=ans][data-k=g]');await adv(picks)};
const kx=(k,v)=>click(`#sheet [data-a=kx][data-k=${k}]`+(v!=null?`[data-v="${v}"]`:''));
const grid=async()=>{for(let g=0;g<3;g++){const s=await S();if(s.phase!=='play'||!has(s,'sixRows')||has(s,'sixTimes'))return;const R=await p.evaluate(()=>CASE.ROWS.map(r=>r[3])),put=(s.al||{}).put||{},todo=R.map((c,i)=>[c,i]).filter(([c,i])=>has(s,c)&&!put[i]),all=Object.keys(put).length+todo.length>=6;
  if(!todo.length&&!all)return;await click('[data-tab=dorm]');await click('[data-a=sheet][data-s=hold]');for(const [c,i] of todo){await kx('c',c);await kx('cell',i)}
  if(all){await kx('w','ampai');await kx('p','stickyNote');await kx('ok')}const z=await S();if(z.hr!==s.hr)throw new Error('แผ่นกินเวลา '+(z.last||{}).text);await p.evaluate(()=>document.querySelector('#sheet [data-a=close]')?.click());plan.push(s.hr+' แผ่น '+todo.map(x=>x[0])+(all?' + ชื่อ':''))}};
try{for(let i=0;i<60;i++){await adv(picks);await grid();const s=await S();if(s.phase!=='play')break;
  const n=await p.evaluate(()=>[CASE.cnt(__game.S,'boss'),CASE.cnt(__game.S,'hand')]);
  if(s.hr>=24&&n[0]>=5&&n[1]>=5&&has(s,'sixTimes','voiceDeed','flowEnd','barnLight')&&s.flags.held&&s.cond>=30)break;
  let done=0;for(const [w,q] of TASKS){if(!w(s)||!await usable(q))continue;await go(q);plan.push(s.hr+'['+s.cond+'] '+q.label);done=1;break}
  if(!done)for(const q of [act('queue'),act('freeze'),act('talkh'),act('coffee'),talk('chalit'),talk('wa'),talk('may'),talk('bird'),talk('sasi'),talk('imjai'),talk('jiab'),talk('ampai'),talk('sajee'),talk('thaen')])if(await usable(q)){await go(q);plan.push(s.hr+' ว่าง:'+q.label);done=1;break}
  if(!done)throw new Error('ไม่มีอะไรให้ทำ')}
 await adv(picks);const pre=await S();const f=await p.evaluate(t=>__fill(t),TRUE.s20);if(f.length)throw new Error('ช่องสรุปไม่มีตัวเลือก '+f+' · '+pre.clues.join(' '));
 if(!await p.evaluate(()=>__submit()))throw new Error('ยื่นไม่ได้ hr '+pre.hr);await adv({f1:1,f2:0,f3:0,f4:0});const e=await S();
 console.log(e.end&&e.end.id==='best'?'ok  ':'FAIL',name,JSON.stringify(e.end),'ยื่นตอนหน่วย',pre.hr,'เงินที่ยังตามทัน',pre.cond,'คนเชื่อว่าเป็นคุณ',pre.heat,'ไว้ใจ',pre.trust,'หลักฐาน',pre.clues.length,JSON.stringify(pre.flags),'\n   ',plan.join(' · '));if(!e.end||e.end.id!=='best')bad++}catch(e){bad++;const s=await S();console.log('FAIL',name,e.message.slice(0,400),'\n',plan.join(' · '),'\n',JSON.stringify({hr:s.hr,cond:s.cond,heat:s.heat,ph:s.phase,node:s.node}),s.clues.join(' '))}
if(errs.length){bad++;console.log(errs)}await b.close()}process.exit(bad?1:0)})();
