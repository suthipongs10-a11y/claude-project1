// node tests/route_s22.js [klin|wasan]  เส้นทางจบดีที่สุดของ s22 ผ่านปุ่มจริงตั้งแต่หกโมงเย็น ไม่แตะสถานะ ไม่จับโกหก ไม่พึ่งมินิเกม
// klin = ฟังยายกลิ่นก่อน ไม่ขายกระเป๋า · wasan = รับเงินค่ากระเป๋าแล้วไปซื้อคืน ฟังครูวสันต์ก่อน
const H=require('./h11'),{TRUE}=require('./lib'),WANT=process.argv.slice(2);
(async()=>{let bad=0;for(const name of ['klin','wasan']){if(WANT.length&&!WANT.includes(name))continue;
const {b,p,boot,S,click,adv,errs}=await H('?nostat=1&nomg=1&norand=1',420,'s22');await boot();
const picks={m1:0,m1b:0,m1c:0,c_offer:name==='wasan'?0:1,c_roof:1,c_dark:2,c_rain:0,c_last:1,n1:0,n2:1,n3:1,n4:0,n5:0,mo2:1,mo4:1,mo6:1,pk1:0,pk2:0,pl1:1,pl2:0,pw1:2,pw2:0};
const has=(s,...c)=>c.every(x=>s.clues.includes(x));
const ins=id=>({label:'ตรวจ '+id,sel:`[data-a=ins][data-id=${id}]`,tab:'dorm'}),talk=w=>({label:'คุย '+w,sel:`[data-a=talk][data-w=${w}]`,tab:'people',ans:1}),act=id=>({label:'ทำ '+id,sel:`[data-a=act][data-id=${id}]`,tab:'dorm'});
const no=c=>s=>!has(s,c),st=(k,v)=>s=>s.flags['st_'+k]===v,un=k=>s=>!s.flags['st_'+k]&&s.heat<45,re=['klin','loet','wasan'].map(k=>[st(k,'mix'),act('re_'+k)]);
const TELL=name==='klin'?[[un('klin'),act('ek')],[un('wasan'),act('ew')],[un('loet'),act('el')]]:[[un('wasan'),act('ew')],[un('loet'),act('el')],[un('klin'),act('ek')]];
const TASKS=[[s=>s.flags.sold&&!s.flags.unsell&&s.hr>8,act('unsell')],[s=>s.cond<46&&s.flags.wax!=s.day,act('wax')],[s=>s.heat>=42&&s.flags.sit!=s.day,act('sit')],
 [no('emptyLoop'),ins('bag')],[no('wasanSee'),talk('wasan')],[no('hallLog'),ins('lobby')],...TELL,...re,[no('chalkIn'),ins('bag')],[no('newTag'),ins('lost')],[no('oldTag'),ins('lost')],[no('filmHall'),ins('lobby')],[no('nammonDust'),talk('nammon')],[no('choeiLate'),talk('choei')],[no('deskLoan'),ins('top')],
 [no('inkPen'),ins('doff')],[no('assetCut'),ins('doff')],[no('keyLost'),ins('doff')],[no('schPlate'),ins('school')],[no('receipt49'),ins('school')],[no('darSay'),talk('darani')],[no('darOrder'),talk('darani')],[no('wasanSlip'),talk('wasan')]];
const usable=q=>p.evaluate(q=>{document.querySelector(`[data-tab=${q.tab}]`)?.click();const b=document.querySelector(q.sel);return !!b&&!b.disabled},q),plan=[];
const go=async q=>{await click(q.sel);if(q.ans)await click('[data-a=ans][data-k=g]');await adv(picks)};
const kx=(k,v)=>click(`#sheet [data-a=kx][data-k=${k}]`+(v!=null?`[data-v="${v}"]`:''));
const trio=async()=>{const s=await S();if(s.phase!=='play'||has(s,'alone')||!['klin','loet','wasan'].some(k=>s.flags['st_'+k]))return;
  const todo=await p.evaluate(()=>{const S=__game.S,put=(S.tr||{}).put||{},cl=w=>S.flags['st_'+w]==='ok';return CASE.ROWS.filter(r=>!put[r[0]]&&(r[3]==='none'?CASE.WHO.every(cl):cl(r[3]))).map(r=>[r[0],r[3],r[4].find(c=>S.clues.includes(c))]).filter(x=>x[2])}),n=Object.keys((s.tr||{}).put||{}).length+todo.length;
  const ac=['deskLoan','filmHall','filmDesk'].find(c=>has(s,c)),all=n>=4&&!!ac;if(!todo.length&&!all)return;await click('[data-tab=dorm]');await click('[data-a=sheet][data-s=trio]');for(const [id,w,c] of todo){await kx('row',id);await kx('w',w);await kx('c',c);await kx('put')}
  if(all){await kx('aw','wasan');await kx('ac',ac);await kx('ok')}const z=await S();if(z.hr!==s.hr)throw new Error('แผ่นกินเวลา '+(z.last||{}).text);await p.evaluate(()=>document.querySelector('#sheet [data-a=close]')?.click());plan.push(s.hr+' แผ่น '+todo.map(x=>x.join('<'))+(all?' + คนตรงกลาง':''))};
try{for(let i=0;i<60;i++){await adv(picks);await trio();const s=await S();if(s.phase!=='play')break;
  const n=await p.evaluate(()=>[CASE.cnt(__game.S,'boss'),CASE.cnt(__game.S,'hand')]);
  if(s.hr>=24&&n[0]>=5&&n[1]>=5&&has(s,'alone','receipt49','darOrder')&&!(s.flags.sold&&!s.flags.unsell)&&s.cond>=30)break;
  let done=0;for(const [w,q] of TASKS){if(!w(s)||!await usable(q))continue;await go(q);plan.push(s.hr+'['+s.cond+'/'+s.heat+'] '+q.label);done=1;break}
  if(!done)for(const q of [act('help'),act('wax'),act('sit'),act('soup'),talk('tawan'),talk('nammon'),talk('luangsuk'),talk('nipa'),talk('darani'),talk('joi'),talk('klin'),talk('theem'),talk('wasan'),ins('kit'),ins('stair'),ins('wat')])if(await usable(q)){await go(q);plan.push(s.hr+' ว่าง:'+q.label);done=1;break}
  if(!done)throw new Error('ไม่มีอะไรให้ทำ')}
 await adv(picks);const pre=await S();const f=await p.evaluate(t=>__fill(t),TRUE.s22);if(f.length)throw new Error('ช่องสรุปไม่มีตัวเลือก '+f+' · '+pre.clues.join(' '));
 if(!await p.evaluate(()=>__submit()))throw new Error('ยื่นไม่ได้ hr '+pre.hr);await adv({f1:0,f2:2,f3:1,f4:0});const e=await S();
 console.log(e.end&&e.end.id==='best'?'ok  ':'FAIL',name,JSON.stringify(e.end),'ยื่นตอนหน่วย',pre.hr,'ไฟ',pre.cond,'เล่าเหมือนกัน',pre.heat,'ไว้ใจ',pre.trust,'หลักฐาน',pre.clues.length,JSON.stringify(pre.flags),'\n   ',plan.join(' · '));if(!e.end||e.end.id!=='best')bad++}catch(e){bad++;const s=await S();console.log('FAIL',name,e.message.slice(0,400),'\n',plan.join(' · '),'\n',JSON.stringify({hr:s.hr,cond:s.cond,heat:s.heat,ph:s.phase,node:s.node}),s.clues.join(' '))}
if(errs.length){bad++;console.log(errs)}await b.close()}process.exit(bad?1:0)})();
