// node tests/route_s19.js [ask|wa]  เส้นทางจบดีที่สุดของ s19 ผ่านปุ่มจริงตั้งแต่ห้าทุ่ม ไม่แตะสถานะ ไม่จับโกหก ไม่พึ่งมินิเกม
// ask = ให้นิกเป็นคนถามคำถามที่มีแค่สองคนรู้ · wa = ให้ลูกหว้าไปอยู่เป็นเพื่อนนิก
const H=require('./h11'),{TRUE}=require('./lib'),WANT=process.argv.slice(2);
(async()=>{let bad=0;for(const name of ['ask','wa']){if(WANT.length&&!WANT.includes(name))continue;
const {b,p,boot,S,click,adv,errs}=await H('?nostat=1&nomg=1&norand=1',420,'s19');await boot();
const picks={m1:0,m1b:0,m1c:0,m1d:0,c_koi:2,c_mom:1,c_sign:1,c_nik:name==='ask'?1:2,c_voice:0,c_go:1,n1:0,n2:0,n3:0,n4:0,n5:1,mo2:0,mo4:1,mo6:1};
const has=(s,...c)=>c.every(x=>s.clues.includes(x));
const ins=id=>({label:'ตรวจ '+id,sel:`[data-a=ins][data-id=${id}]`,tab:'dorm'}),talk=w=>({label:'คุย '+w,sel:`[data-a=talk][data-w=${w}]`,tab:'people',ans:1}),act=id=>({label:'ทำ '+id,sel:`[data-a=act][data-id=${id}]`,tab:'dorm'});
const no=c=>s=>!has(s,c);
const TASKS=[[s=>s.cond<40&&s.flags.watch!=s.day&&s.money>=50,act('watch')],[s=>s.cond<40&&has(s,'tagNight')&&s.flags.blue!=s.day,act('blue')],[s=>s.heat>=70&&s.flags.keep!=s.day,act('keep')],
 [no('callKaem'),ins('desk')],[no('routeRule'),talk('sasi')],[no('callTom'),talk('bird')],[no('jiabClass'),ins('glass')],[no('myLog'),ins('desk')],[no('birdHosp'),ins('lob')],[no('sasiDoor'),talk('sasi')],[no('tagNight'),ins('queue')],[no('caseCold'),ins('file')],[s=>!s.flags.cop,act('cop')],[no('shoeTom'),talk('sing')],[no('singTruck'),talk('sing')],
 [no('dutySign'),ins('file')],[no('lateFreeze'),ins('queue')],[no('phatCode'),ins('srv')],[no('phatSay'),talk('phat')],[no('pinkWhy'),talk('may')],[no('fourName'),ins('pantry')],[no('pinkWhy'),ins('pantry')],[no('shoeKham'),ins('fan')],[no('shoeHere'),ins('hall')],[no('noOrder'),talk('sajee')],[no('lobBook'),ins('lob')],[no('secondNum'),ins('srv')],[no('cutSame'),talk('bird')],[no('nikPink'),talk('nik')]];
const usable=q=>p.evaluate(q=>{document.querySelector(`[data-tab=${q.tab}]`)?.click();const b=document.querySelector(q.sel);return !!b&&!b.disabled},q),plan=[];
const go=async q=>{await click(q.sel);if(q.ans)await click('[data-a=ans][data-k=g]');await adv(picks)};
const kx=(k,v)=>click(`#sheet [data-a=kx][data-k=${k}]`+(v!=null?`[data-v="${v}"]`:''));
const grid=async()=>{const s=await S();if(s.phase!=='play'||!has(s,'gridThaen')||has(s,'onlyOne'))return;const A=await p.evaluate(()=>CASE.ALI),out=(s.gr||{}).out||{},todo=Object.keys(A).filter(c=>has(s,c)&&!out[A[c][0]]),all=Object.keys(out).length+todo.length>=5,put=has(s,'shoeHere')?['shoeTom','shoeKham','shoeKaem'].find(c=>has(s,c)):['plateB','wakeEarly'].find(c=>has(s,c));
  if(!todo.length&&!(all&&put))return;await click('[data-tab=dorm]');await click('[data-a=sheet][data-s=grid]');for(const c of todo){await kx('c',c);await kx('cell',A[c].join('.'))}
  if(all&&put){await kx('w','thaen');await kx('p',put);await kx('ok')}const z=await S();if(z.hr!==s.hr)throw new Error('ตารางกินเวลา '+(z.last||{}).text);await p.evaluate(()=>document.querySelector('#sheet [data-a=close]')?.click());plan.push(s.hr+' ตาราง '+todo+(all&&put?' + '+put:''))};
try{for(let i=0;i<60;i++){await adv(picks);await grid();const s=await S();if(s.phase!=='play')break;
  const n=await p.evaluate(()=>[CASE.cnt(__game.S,'boss'),CASE.cnt(__game.S,'hand')]);
  if(s.hr>=33&&n[0]>=5&&n[1]>=4&&has(s,'onlyOne')&&s.flags.cop&&s.flags.nik==='safe'&&s.cond>=30)break;
  let done=0;for(const [w,q] of TASKS){if(!w(s)||!await usable(q))continue;await go(q);plan.push(s.hr+' '+q.label);done=1;break}
  if(!done)for(const q of [act('queue'),act('watch'),act('blue'),act('coffee'),talk('chalit'),talk('wa'),talk('may'),talk('bird'),talk('sasi'),talk('koi'),talk('ampai'),talk('phat'),talk('sajee'),talk('thaen')])if(await usable(q)){await go(q);plan.push(s.hr+' ว่าง:'+q.label);done=1;break}
  if(!done)throw new Error('ไม่มีอะไรให้ทำ')}
 await adv(picks);const pre=await S();const f=await p.evaluate(t=>__fill(t),TRUE.s19);if(f.length)throw new Error('ช่องสรุปไม่มีตัวเลือก '+f+' · '+pre.clues.join(' '));
 if(!await p.evaluate(()=>__submit()))throw new Error('ยื่นไม่ได้ hr '+pre.hr);await adv({f1:1,f2:1,f3:1,f4:0});const e=await S();
 console.log(e.end&&e.end.id==='best'?'ok  ':'FAIL',name,JSON.stringify(e.end),'ยื่นตอนหน่วย',pre.hr,'คนที่สี่',pre.cond,'ถูกสงสัย',pre.heat,'ไว้ใจ',pre.trust,'หลักฐาน',pre.clues.length,JSON.stringify(pre.flags),'\n   ',plan.join(' · '));if(!e.end||e.end.id!=='best')bad++}catch(e){bad++;const s=await S();console.log('FAIL',name,e.message.slice(0,400),'\n',plan.join(' · '),'\n',JSON.stringify({hr:s.hr,cond:s.cond,heat:s.heat,ph:s.phase,node:s.node}),s.clues.join(' '))}
if(errs.length){bad++;console.log(errs)}await b.close()}process.exit(bad?1:0)})();
