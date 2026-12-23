// node tests/ends_s15.js (SHOTS=<โฟลเดอร์> เก็บภาพ)  บังคับสถานะเพื่อเปิดตอนจบทุกแบบของ s15 ตรวจรหัสตอนจบ ชื่อ เนื้อความ ข้อความบอกเหตุ คำใบ้ ไม่มี undefined/NaN/อีโมจิ รวมขอบเกณฑ์
const H=require('./h11'),{TRUE}=require('./lib'),SH=process.env.SHOTS||'';(async()=>{const {b,p,boot,S,click,adv,errs}=await H('?nostat=1&norand=1&nomg=1',360,'s15');
const T=TRUE.s15,seen=new Set();let bad=0,n=0;
// หลักฐานชุดขอบ: ลงมือ 4 ชิ้นพอดี คนล้างรถ 4 ชิ้นพอดี · X เปิดตัวเลือกในแบบฟอร์มโดยไม่นับฝั่งไหน
const B6=['stairLock','paintDry','xray','saidDark','noNoti','badge'],H4=['logEdit','wetTram','hoseWang','pranSaid'],X=['shotMild','typistMsg','lastRow','stopCam'].filter(c=>c!=='stopCam');
const run=async(tag,want,{fill,flags={keep:'im',kept:3},drop=[],only,done=1,picks={},node,day=7,slot=1,trust=70,heat=0,why,text,count,not})=>{n++;await boot();try{
 await adv({});
 await p.evaluate(([flags,drop,only,day,slot,trust,heat,done])=>{const S=__game.S;S.clues=(only||Object.keys(CASE.C)).filter(c=>!drop.includes(c));S.day=day;S.slot=slot;S.phase='play';S.node=null;S.trust=trust;S.heat=heat;S.flags={...flags};S.cc={put:{},sel:{},hand:done,miss:0,done};document.querySelector('[data-tab=file]').click()},[flags,drop,only||null,day,slot,trust,heat,done]);
 if(count){const c=await p.evaluate(()=>['boss','hand'].map(k=>CASE.cnt(__game.S,k)));if(c.join()!==count.join())throw new Error('นับหลักฐานได้ '+c+' ต้องการ '+count)}
 if(node==='dusk')await p.evaluate(()=>{const S=__game.S;S.slot=3;S.phase='dusk';document.querySelector('[data-tab=dorm]').click()});
 else if(node)await p.evaluate(x=>{const S=__game.S;S.node=x;S.phase='node';S.after='sleep';__game.render()},node);
 else{const miss=await p.evaluate(f=>__fill(f),fill);if(miss.length)throw new Error('เลือกไม่ได้ '+miss);if(!await p.evaluate(()=>__submit()))throw new Error('ยื่นไม่ได้')}
 await adv(picks);const s=await S();
 const r=await p.evaluate(()=>{const e=__game.S.end;return {v:(document.querySelector('.verdict')?.textContent||'').replace(/\s+/g,' '),m:document.querySelector('#main').innerText,title:CASE.ENDS[e?.id]?.[0],hint:(CASE.endHints||{})[e?.id],he:CASE.hintEnd,good:CASE.good.includes(e?.id),
   body:e&&e.id==='goat'?CASE.GOAT[e.who]:e&&CASE.ENDS[e.id][1],tail:e&&e.id==='goat'?CASE.goatTail:''}});
 const miss=[],flat=x=>x.replace(/\s+/g,'');const scr=flat(r.m);
 if(!s.end||s.end.id!==want)miss.push('ตอนจบ '+JSON.stringify(s.end));
 if(!r.title||!scr.includes(flat(r.title)))miss.push('ไม่มีชื่อตอนจบบนจอ');
 if(!r.body||!scr.includes(flat(r.body))||r.tail&&!scr.includes(flat(r.tail)))miss.push('เนื้อความตอนจบไม่ขึ้น');
 if(!why)miss.push('ข้อสอบนี้ไม่ได้ระบุข้อความบอกเหตุ');else if(!r.v.includes(why))miss.push('ป้ายผลไม่มี "'+why+'"');
 if(text&&!r.m.includes(text))miss.push('จอไม่มี "'+text+'"');
 if(not&&r.m.includes(not))miss.push('จอไม่ควรมี "'+not+'"');
 if(!r.hint)miss.push('ไม่มี endHints');
 if(!r.good&&!scr.includes(flat(r.he)))miss.push('ไม่มีคำใบ้ท้ายจอ (hintEnd)');
 if(r.good&&scr.includes(flat(r.he)))miss.push('ตอนจบดีไม่ควรมี hintEnd');
 if(/undefined|NaN|\[object/.test(r.m))miss.push('มี undefined บนจอ');
 if(/\p{Extended_Pictographic}/u.test(r.m))miss.push('มีอีโมจิบนจอ');
 if(miss.length)bad++;seen.add(want);console.log(miss.length?'FAIL':'ok  ',tag.padEnd(14),'→',s.end&&s.end.id+(s.end.who?':'+s.end.who:''),miss.join(' · '),'|',r.v.slice(0,170));
 if(SH)await p.screenshot({path:`${SH}/s15_${tag}.png`,fullPage:true})}catch(e){bad++;seen.add(want);console.log('FAIL',tag,e.message)}};

await run('best_im','best',{fill:T,why:'ชี้ถูกตัว',not:'ได้ดีกว่านี้อีก'});
await run('best_self','best',{fill:T,flags:{keep:'self',kept:6,mewSafe:1,askBag:1,boxSeen:1},why:'ชี้ถูกตัว',text:'คุณกันคำเตือนของเอมไว้ได้ 6 เช้าจากหก'});
await run('best_b6_h4','best',{fill:T,only:[...B6,...H4,...X],count:[6,4],why:'ชี้ถูกตัว'});
// found: ขาดเงื่อนไขของ best ทีละข้อ ต้องบอกข้อที่ขาด
await run('f_n4','found',{fill:{...T,why:'none'},why:'สรุปยังผิด 1 ช่อง'});
await run('f_hand3','found',{fill:T,only:[...B6,...H4.slice(0,3),...X],count:[6,3],why:'หลักฐานเรื่องคนที่ล้างรถแล้วแก้บันทึกยังไม่ถึงสี่ชิ้น'});
await run('f_noposts','found',{fill:T,done:0,why:'ยังไล่เวลาโพสต์ไม่ครบ'});
await run('f_kept2','found',{fill:T,flags:{keep:'im',kept:2},why:'ถูกกันไว้ได้แค่ 2 เช้า'});
await run('f_keptnone','found',{fill:T,flags:{},why:'ถูกกันไว้ได้แค่ 0 เช้า'});
// reach
await run('reach_boss5','reach',{fill:T,only:[...B6.slice(1),...H4,...X],count:[5,4],why:'ชี้ถึงเขาแค่ 5 ชิ้น'});
await run('reach_n3','reach',{fill:{...T,why:'none',how:'bug'},why:'ถูกไม่ถึงสี่ช่อง'});
await run('wash','wash',{fill:{...T,boss:'pran'},why:'อาจารย์ปราณ'});
await run('onair','onair',{fill:T,flags:{keep:'peem',kept:6},why:'ฝากแฟ้มไว้กับคนที่อยากอ่านมันออกอากาศ'});
await run('sold','sold',{fill:{...T,boss:'mew'},why:'มิว'});
for(const [w,t] of [['peem','คุณชี้พี่ภีม'],['pin','คุณชี้พิณ'],['dream','คุณชี้ดรีม'],['wang','คุณชี้น้าหวัง']])await run('goat_'+w,'goat',{fill:{...T,boss:w},why:'ชี้ผิดตัว',text:t});
await run('seer','seer',{fill:{...T,boss:'none'},why:'ไม่ได้ชี้ใคร'});
await run('track','track',{node:'n4',day:4,picks:{n4:0},why:'กลางรางโดยไม่มีไฟ'});
await run('deal','deal',{node:'n6',day:6,picks:{n6:0},why:'บันไดชำรุด'});
await run('lost','lost',{node:'dusk',day:3,heat:100,why:'ถูกจับตาจนเต็ม'});
await run('empty','empty',{node:'dusk',day:3,trust:5,why:'ความไว้ใจหมด'});
// มีไฟฉายแล้วยืนกลางราง ไม่จบ
{n++;await boot();await adv({});await p.evaluate(()=>{const S=__game.S;Object.assign(S,{day:4,node:'n4',phase:'node',after:'sleep'});S.flags.lamp=1;__game.render()});await click('[data-a=pick][data-i="0"]');const s=await S();
 if(s.end){bad++;console.log('FAIL lamp ยืนกลางรางแล้วจบ',s.end.id)}else console.log('ok   lamp           → ไม่จบ')}
const all=await p.evaluate(()=>Object.keys(CASE.ENDS)),miss=all.filter(k=>!seen.has(k));if(miss.length){bad++;console.log('FAIL ยังไม่ได้เปิด',miss)}
if(all.length!==12){bad++;console.log('FAIL ตอนจบต้องมี 12 ได้',all.length)}
console.log('ends:',seen.size+'/'+all.length,'ข้อ',n,'ไม่ผ่าน',bad,'errors:',errs.length?errs:'none');await b.close();process.exit(bad||errs.length?1:0)})();
