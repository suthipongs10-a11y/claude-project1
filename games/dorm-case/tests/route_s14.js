// node tests/route_s14.js [open|wait ...]  เส้นทางจบดีที่สุดของ s14 ผ่านปุ่มจริงตั้งแต่ 02:00 ไม่แตะสถานะ ไม่จับโกหก ไม่พึ่งดวงหรือมินิเกม (ปิดเหตุสุ่ม ข้ามมินิเกม)
// open = พาต้นข้าวออก แล้วเปิดม่านก่อนแปดโมงแล้วยื่นทันที (ก่อน 07:30 หรืออาการยังไม่ต่ำกว่า 30) · wait = ประคองพี่ลินจนม่านเปิดเองตอนแปดโมง
// ทั้งสองเส้นเทียบสองนาฬิกาและวางครบเจ็ดคนผ่านแผ่น clocks แบบไม่พลาด แล้วพิมพ์เวลาที่ใช้กับเวลาที่เหลือ
const H=require('./h11');const {TRUE}=require('./lib');
const WANT=process.argv.slice(2);
(async()=>{let bad=0;
for(const name of ['open','wait']){if(WANT.length&&!WANT.includes(name))continue;
const {b,p,boot,S,click,adv,errs}=await H('?nostat=1&nomg=1&norand=1',420,'s14');await boot();
// m1:1 ไฟฉาย · m1b:2 เรียกใบบัว · m1c:1 ถ่ายตาราง · นัด: ผ้าห่มให้พี่ลิน ส่องไฟ เรียงเศษ ให้ใบบัวคุย · ดึก: ยืนคั่น นั่งข้างหมอก เปิดคลิป ดันปากกา ให้ใบบัวเฝ้า สอดใต้ม่าน
const picks={m1:1,m1b:2,m1c:1,c_tham:0,c_dark:2,c_shred:0,c_wake:0,n1:0,n2:0,n3:0,n4:1,n5:0,n5b:0,mo2:2,mo3:1,mo4:0,mo5:1,mo6:0,boyRoom:1,open:0,f1:0,f2:1,f3:0,f4:0,...(name==='open'?{c_shred:1,c_dark:0,n2:1,n4:2}:{})};
const cntB=s=>['slip32','watchOk','darinCall','linMsg','stamp23','thread','shawl','redList','tableLie','saidStairs','trolley','linPhone'].filter(c=>s.clues.includes(c)).length;
const cntH=s=>['jacket','gauze','roundLog','panelKey','dialMark','vanDriver','chetSaid','liftLog'].filter(c=>s.clues.includes(c)).length;
const has=(s,...c)=>c.every(x=>s.clues.includes(x)),n=(s,id)=>s.place[id]||0,t=(s,w)=>s.talk[w]||0,fl=(s,k)=>!!s.flags[k];
const ins=id=>({label:'ตรวจ '+id,sel:`[data-a=ins][data-id=${id}]`,tab:'dorm'});
const talk=w=>({label:'คุย '+w,sel:`[data-a=talk][data-w=${w}]`,tab:'people',ans:1});
const act=id=>({label:'ทำ '+id,sel:`[data-a=act][data-id=${id}]`,tab:'dorm'});
// ลำดับความสำคัญ: บันทึกที่ต้องใช้วางบนสองนาฬิกา → คนที่ไม่มีใครนับ → (open) หลักฐานสองฝั่งให้ถึงเกณฑ์ → หลักฐานเสริม
const TASKS=[
 [s=>s.cond<40&&s.flags.cloth!=s.day,act('cloth')],
 [s=>s.heat>=(name==='open'?74:60)&&s.flags.sit!=s.day,act('sit')],
 [s=>has(s,'boy')&&!fl(s,'boyOut'),act('goBoy')],
 [s=>t(s,'chet')<2,talk('chet')],
 [s=>!has(s,'vendMok'),talk('mok')],
 [s=>!has(s,'liveTin'),talk('tin')],
 [s=>!has(s,'chatFang'),talk('mild')],
 [s=>!has(s,'seatBua'),ins('read')],
 [s=>!has(s,'camWee'),ins('ctrl')],
 [s=>!has(s,'nook'),ins('nook')],
 [s=>!has(s,'boy'),ins('rare')],
 ...(name==='open'?[[s=>cntB(s)<6&&t(s,'darin')<3,talk('darin')],[s=>cntH(s)<4,talk('chet')],[s=>cntB(s)<6,ins('spiral')],[s=>cntB(s)<6,ins('slot')]]:[]),
 [s=>!has(s,'linShoe'),ins('spiral')],
 [s=>!has(s,'slip32'),ins('hall')],
 [s=>s.hr>=12&&!s.flags.keep,act('under')],
 [s=>!has(s,'annClip')&&s.hr>=18,talk('tin')],
 ...(name==='open'?[]:[[s=>!has(s,'redList'),ins('slot')],[s=>t(s,'darin')<3,talk('darin')],[s=>!has(s,'watchOk')&&s.hr>=24,talk('bua')]])];
const usable=q=>p.evaluate(q=>{document.querySelector(`[data-tab=${q.tab}]`)?.click();const b=document.querySelector(q.sel);return !!b&&!b.disabled},q);
// แผ่นสองนาฬิกา: จับคู่เมื่อมีของคู่กัน แล้ววางทุกคนที่มีบันทึกแล้ว (ถูกไม่เสียเวลา ตรวจว่าเวลาไม่ขยับและไม่พลาด)
const ANS={mok:'vendMok',wee:'camWee',tin:'liveTin',bua:'seatBua',chet:'callChet',fang:'chatFang',darin:'none'};
const clocks=async()=>{const s=await S();if(s.phase!=='play')return;const cc=s.cc||{put:{},off:0};if(cc.done)return;
  const pair=has(s,'annClip')?['annClip','annLine']:has(s,'liveTin','shutLog')?['liveTin','shutLog']:null;
  const todo=Object.keys(ANS).filter(w=>!cc.put[w]&&(w==='darin'||has(s,ANS[w])));
  if(!cc.off&&!pair)return;if(cc.off&&!todo.filter(w=>w!=='darin'||Object.keys(cc.put).length>=4).length)return;
  await click('[data-tab=dorm]');await click('[data-a=sheet][data-s=clocks]');
  if(!cc.off){for(const x of pair)await click(`#sheet [data-k=pair][data-v=${x}]`);await click('#sheet [data-k=match]');await p.evaluate(()=>document.querySelector('#sheet [data-a=close]')?.click());
    const z=await S();if(z.cc.off!==20)throw new Error('จับคู่ไม่ผ่าน');plan.push(z.hr+' เทียบสองนาฬิกา');return clocks()}
  for(const w of todo){const z=await S();if(z.phase!=='play')break;if(z.cc.put[w])continue;if(w==='darin'&&Object.keys(z.cc.put).length<4)continue;
    if(!await p.evaluate(()=>!!document.querySelector('#sheet.on')))await click('[data-a=sheet][data-s=clocks]');
    await click(`#sheet [data-k=who][data-v=${w}]`);await click(`#sheet [data-k=rec][data-v=${ANS[w]}]`);await click('#sheet [data-k=put]');
    const y=await S();if(!y.cc.put[w])throw new Error('วาง '+w+' ไม่ผ่าน');plan.push(y.hr+' วาง '+w)}
  const z=await S();if(z.hr!==s.hr)throw new Error('วางถูกแต่เสียเวลา');if(z.cc.miss)throw new Error('miss');
  await p.evaluate(()=>document.querySelector('#sheet [data-a=close]')?.click())};
const plan=[];let idle=0;
try{
 for(let i=0;i<80;i++){
  await adv(picks);await clocks();let s=await S();
  if(s.phase==='accuse'||s.phase==='end')break;
  // เส้น open: ครบทุกอย่างแล้วเปิดม่านก่อน 07:30 (หน่วยที่ 33)
  if(name==='open'&&s.cc&&s.cc.done&&cntB(s)>=6&&cntH(s)>=4&&fl(s,'boyOut')&&await usable(act('openGate'))){
    if(s.hr>=33&&s.cond<30)throw new Error('เปิดช้าไป '+s.hr+' อาการ '+s.cond);await click('[data-a=act][data-id=openGate]');await adv(picks);break}
  let done=false;
  for(const [want,q] of TASKS){if(!want(s))continue;if(!await usable(q))continue;
    await click(q.sel);if(q.ans){if(!await p.evaluate(()=>!!document.querySelector('[data-a=ans][data-k=g]:not([disabled])'))){await p.evaluate(()=>document.querySelector('[data-a=back]')?.click());continue}await click('[data-a=ans][data-k=g]')}
    await adv(picks);plan.push(s.hr+' '+q.label);done=true;break}
  // ไม่มีงานเหลือ: ใช้เวลาคุยกับคนนอกม่าน หรือประคองพี่ลิน จนครบชั่วโมง
  if(!done){let ok=false;for(const q of [act('cloth'),act('sit'),act('snack'),talk('jum'),talk('lamai'),talk('bua'),talk('lungpan'),talk('im'),talk('darin'),talk('wee'),talk('fang'),talk('mok'),talk('chet'),talk('tin'),talk('mild'),talk('tham'),ins('slot'),ins('spiral'),ins('hall'),ins('ctrl'),ins('stack'),ins('nook'),ins('rare'),ins('read')]){
      if(!await usable(q))continue;await click(q.sel);if(q.ans){if(!await p.evaluate(()=>!!document.querySelector('[data-a=ans][data-k=g]:not([disabled])'))){await p.evaluate(()=>document.querySelector('[data-a=back]')?.click());continue}await click('[data-a=ans][data-k=g]')}
      await adv(picks);plan.push(s.hr+' ว่าง:'+q.label);idle++;ok=true;break}
    if(!ok)throw new Error('ไม่มีอะไรให้ทำ ชม.'+s.hr)}}
 await adv(picks);
 const pre=await S();
 if(!pre.cc||!pre.cc.done)throw new Error('วางนาฬิกายังไม่ครบ '+JSON.stringify(pre.cc)+' clues '+pre.clues.join(' '));
 if(pre.cc.miss)throw new Error('miss '+pre.cc.miss);
 if(!pre.flags.boyOut)throw new Error('ยังไม่ได้พาต้นข้าวออก '+pre.clues.join(' '));
 if(name==='open'){if(!pre.flags.open||(pre.flags.openAt>=33&&pre.cond<30))throw new Error('ม่านยังไม่เปิดก่อน 07:30 '+pre.flags.openAt);}
 else{if(pre.flags.open)throw new Error('เส้นรอไม่ควรเปิดม่าน');if(pre.hr<36||pre.phase!=='accuse')throw new Error('ไม่ได้รอถึงแปดโมง '+pre.hr+' '+pre.phase)}
 const f=await p.evaluate(t=>__fill(t),TRUE.s14);if(f.length)throw new Error('ช่องสรุปที่เลือกไม่ได้ '+f);
 if(!await p.evaluate(()=>__submit()))throw new Error('ยื่นไม่ได้');
 const s=await adv(picks),k=await p.evaluate(()=>['boss','hand'].map(k=>CASE.cnt(__game.S,k))),v=await p.evaluate(()=>(document.querySelector('.verdict')?.textContent||'').replace(/\s+/g,' '));
 const ok=s.end?.id==='best'&&s.sub.n===5&&!s.broke.length;if(!ok)bad++;
 console.log(ok?'ok  ':'FAIL',name,'→',s.end?.id,'สรุปถูก',s.sub&&s.sub.n,'boss',k[0],'hand',k[1],'ยื่นที่หน่วย',pre.hr,'อาการ',pre.cond,'ตื่นตระหนก',pre.heat,'ไว้ใจ',pre.trust,'เงิน',pre.money,'หลักฐาน',s.clues.length,'ช่วงว่าง',idle,'keep',s.flags.keep,'vigil',s.flags.vigil);
 console.log('     เส้นทาง (หน่วย):',plan.join(' | '));
 if(!ok)console.log('     ',v.slice(0,300));
}catch(e){console.log('FAIL',name,e.message);console.log('     boss',cntB(await S()),'heat',(await S()).heat);console.log('     เส้นทางที่ไปได้:',plan.join(' | '));bad++}
if(errs.length){console.log('errors:',errs);bad++}
await b.close()}
console.log(bad?'FAIL '+bad+' เส้นทาง':'ผ่านทุกเส้นทาง');process.exit(bad?1:0)})();
