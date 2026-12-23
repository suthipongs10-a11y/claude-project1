// node tests/ends_s11.js (SHOTS=<โฟลเดอร์> เก็บภาพ)  บังคับสถานะเพื่อเปิดตอนจบทุกแบบของ s11
const H=require('./h11'),SH=process.env.SHOTS||'';(async()=>{const {b,p,boot,S,click,adv,errs}=await H('?nostat=1&norand=1&nomg=1',360);
const T={boss:'pun',when:'night',where:'laundry',sat:'nine',why:'book'},seen=new Set();let bad=0;
const run=async(tag,want,{fill,flags={nineSafe:1,bookAt:'safe'},drop=[],only,picks={},node,day=7,trust=70,seat={44:'nine',23:'empty',31:'own'},why})=>{await boot();try{
 await p.evaluate(([flags,drop,only,day,trust,seat])=>{const S=__game.S;S.clues=(only||Object.keys(CASE.C)).filter(c=>!drop.includes(c));S.day=day;S.slot=1;S.phase='play';S.node=null;S.trust=trust;S.flags=flags;S.cc={seat,sel:{}};document.querySelector('[data-tab=file]').click()},[flags,drop,only,day,trust,seat]);
 if(node==='dusk')await p.evaluate(()=>{const S=__game.S;S.slot=3;S.phase='dusk';document.querySelector('[data-tab=dorm]').click()});
 else if(node)await p.evaluate(n=>{const S=__game.S;S.node=n;S.phase='node';S.after='play';document.querySelector('[data-tab=dorm]').click()},node);
 else await p.evaluate(f=>{__fill(f);__submit()},fill);
 await adv(picks);const s=await S(),v=await p.evaluate(()=>(document.querySelector('.verdict')?.textContent||'').replace(/\s+/g,' ')),ok=s.end&&s.end.id===want&&(!why||v.includes(why));
 if(!ok)bad++;seen.add(want);console.log(ok?'ok  ':'FAIL',tag.padEnd(12),'→',JSON.stringify(s.end),'|',v.slice(0,220));if(SH)await p.screenshot({path:`${SH}/s11_${tag}.png`,fullPage:true})}catch(e){bad++;console.log('FAIL',tag,e.message)}};
await run('best','best',{fill:T});
await run('best_im','best',{fill:T,flags:{nineSafe:1,bookAt:'im'}});
await run('w_book','witness',{fill:T,flags:{nineSafe:1,bookAt:'mild'},why:'สตอรี่'});
await run('w_seat','witness',{fill:T,seat:{44:'nine'},why:'ผังห้องสอบ'});
await run('w_nine','witness',{fill:T,flags:{bookAt:'safe'},why:'กลับบ้าน'});
await run('w_slot','witness',{fill:{...T,where:'bath'},why:'ผิด 1 ช่อง'});
await run('w_quiet','witness',{fill:T,drop:['patTell','patSleep'],why:'ไม่ยอมพูด'});
await run('noon','noon',{fill:{...T,when:'noon'}});
await run('noon_blank','noon',{fill:{boss:'pun',where:'laundry',sat:'nine',why:'book'},why:'ไม่ได้ระบุเวลาตาย'});
await run('r_few','reach',{fill:T,only:['alibiFirst','patTell','autopsy','sinkEdge','nineNote','seatBook'],why:'แค่ 3 ชิ้น'});
await run('r_slots','reach',{fill:{...T,where:'bath',why:'debt'},why:'ไม่ถึงสี่ช่อง'});
await run('r_mute','reach',{fill:T,drop:['patTell','patSleep','nineAdmit','nineNote'],seat:{},why:'ไม่มีพยาน'});
await run('gone','gone',{fill:T,flags:{},drop:['patTell','patSleep']});
await run('handonly','handonly',{fill:{...T,boss:'pat'}});
await run('sealed','sealed',{fill:T,flags:{nineSafe:1,bookAt:'tham'}});
await run('accident','accident',{fill:{...T,boss:'none'}});
for(const w of ['ohm','fasai','nine','krit','ajwan'])await run('goat_'+w,'goat',{fill:{...T,boss:w}});
await run('void','void',{flags:{posted:1},node:'dusk',day:3});
await run('deal','deal',{node:'m5',day:5,picks:{m5:2}});
await run('empty','empty',{node:'dusk',day:3,trust:5});
const all=await p.evaluate(()=>Object.keys(CASE.ENDS)),miss=all.filter(k=>!seen.has(k));if(miss.length){bad++;console.log('FAIL ยังไม่ได้เปิด',miss)}
console.log('ends:',seen.size+'/'+all.length,'errors:',errs.length?errs:'none');await b.close();process.exit(bad||errs.length?1:0)})();
