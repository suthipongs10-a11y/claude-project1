// node tests/ends_s12.js (SHOTS=<โฟลเดอร์> เก็บภาพ)  บังคับสถานะเพื่อเปิดตอนจบทุกแบบของ s12 และตรวจข้อความบอกเหตุ
const H=require('./h11'),SH=process.env.SHOTS||'';(async()=>{const {b,p,boot,S,click,adv,errs}=await H('?nostat=1&norand=1&nomg=1',360,'s12');
const T={boss:'nawin',at:'clinic',by:'truck',ext:'dan',why:'paper'},seen=new Set();let bad=0,n=0;
const FULL={mild:1,ohm:1,tarn:1,keng:1},OK={phuStay:1,bed:'nuan'};
// fill = แบบฟอร์มที่กรอก · flags = ธง · drop = หลักฐานที่ไม่ถือ · only = ถือแค่นี้ · cc = คนที่พูดแล้ว · why = ข้อความบอกเหตุที่ต้องอยู่ในป้ายผล
const run=async(tag,want,{fill,flags=OK,drop=[],only,cc=FULL,picks={},node,day=7,trust=70,why})=>{n++;await boot();try{
 await adv({});
 await p.evaluate(([flags,drop,only,day,trust,cc])=>{const S=__game.S;S.clues=(only||Object.keys(CASE.C)).filter(c=>!drop.includes(c));S.day=day;S.slot=1;S.phase='play';S.node=null;S.trust=trust;S.flags={...flags};S.cc={p:{...cc},miss:0,hush:0,sel:{}};document.querySelector('[data-tab=file]').click()},[flags,drop,only||null,day,trust,cc]);
 if(node==='dusk')await p.evaluate(()=>{const S=__game.S;S.slot=3;S.phase='dusk';document.querySelector('[data-tab=dorm]').click()});
 else if(node)await p.evaluate(x=>{const S=__game.S;S.node=x;S.phase='node';S.after='play';document.querySelector('[data-tab=dorm]').click()},node);
 else{const miss=await p.evaluate(f=>__fill(f),fill);if(miss.length)throw new Error('เลือกไม่ได้ '+miss);if(!await p.evaluate(()=>__submit()))throw new Error('ยื่นไม่ได้')}
 await adv(picks);const s=await S();
 const r=await p.evaluate(()=>({v:(document.querySelector('.verdict')?.textContent||'').replace(/\s+/g,' '),m:document.querySelector('#main').innerText,title:CASE.ENDS[__game.S.end?.id]?.[0],hint:(CASE.endHints||{})[__game.S.end?.id]}));
 const miss=[];if(!s.end||s.end.id!==want)miss.push('ตอนจบ '+JSON.stringify(s.end));
 if(!r.title||!r.m.includes(r.title))miss.push('ไม่มีชื่อตอนจบบนจอ');
 if(!why)miss.push('ข้อสอบนี้ไม่ได้ระบุข้อความบอกเหตุ');else if(!r.v.includes(why))miss.push('ป้ายผลไม่มี "'+why+'"');
 if(!r.hint)miss.push('ไม่มี endHints');
 if(/undefined|NaN|\[object/.test(r.m))miss.push('มี undefined บนจอ');
 if(miss.length)bad++;seen.add(want);console.log(miss.length?'FAIL':'ok  ',tag.padEnd(14),'→',s.end&&s.end.id,miss.join(' · '),'|',r.v.slice(0,200));
 if(SH)await p.screenshot({path:`${SH}/s12_${tag}.png`,fullPage:true})}catch(e){bad++;console.log('FAIL',tag,e.message)}};

await run('best','best',{fill:T,why:'ชี้ถูกตัว'});
await run('best_im','best',{fill:T,flags:{phuStay:1,bed:'im'},why:'ชี้ถูกตัว'});
// found: ขาดเงื่อนไขของ best ทีละข้อ ต้องบอกข้อที่ขาด
await run('f_slot','found',{fill:{...T,why:'walk'},why:'สรุปยังผิด 1 ช่อง'});
await run('f_hand','found',{fill:T,only:['firstSay','tarnHeard','phuTold','ployTell','underSheet','fuelSlip','insCard','groupPhoto'],why:'คนพาไปซ่อนยังไม่ถึงสี่ชิ้น'});
await run('f_four','found',{fill:T,cc:{mild:1,ohm:1},why:'แตกไม่ครบสี่ท่อน'});
await run('f_nobed','found',{fill:T,flags:{phuStay:1},why:'เตียงสามไม่มีคนของคุณเฝ้า'});
await run('f_early','found',{fill:T,flags:{phuStay:1,beenClinic:1},why:'ยื่นสรุปก่อนคืนวันพฤหัส'});
await run('f_under','found',{fill:T,drop:['underSheet'],why:'แผ่นใต้ใบคำสัญญา'});
await run('f_phu','found',{fill:T,flags:{bed:'nuan'},why:'ไปรับแทน'});
await run('drained','drained',{fill:{...T,at:'weir'},why:'ที่อยู่ในสรุปของคุณผิด'});
await run('drained_blank','drained',{fill:{boss:'nawin',by:'truck',ext:'dan',why:'paper'},why:'ไม่ได้ระบุว่าเขาอยู่ที่ไหน'});
await run('moved_dan','moved',{fill:T,flags:{phuStay:1,bed:'dan'},why:'บอกให้พี่แดนรู้ก่อน'});
await run('moved_wait','moved',{fill:T,flags:{phuStay:1,bed:'wait'},why:'ไม่มีคนเฝ้าจนเช้า'});
await run('reach_boss','reach',{fill:T,only:['firstSay','tarnHeard','phuTold','idCopies','fuelSlip','insCard','waterBill','truckWash','gateDown'],why:'แค่ 3 ชิ้น'});
await run('reach_slots','reach',{fill:{...T,by:'path',ext:'chom'},why:'ถูกไม่ถึงสี่ช่อง'});
await run('whistle','whistle',{fill:{...T,boss:'phu'},why:'ไม่ได้อยู่ตรงบันไดหิน'});
await run('driver','driver',{fill:{...T,boss:'dan'},why:'คุณไม่ได้ชี้ตัวเขา'});
for(const [w,t] of [['keng','ไม่ได้อยู่ตอนที่เพื่อนตก'],['tarn','ยัดกระดาษใส่มือ'],['ohm','ไม่ได้ทำร้ายใคร'],['ajphon','ไม่ได้อยู่บนเขา']])await run('goat_'+w,'goat',{fill:{...T,boss:w},why:t});
await run('viral','viral',{flags:{leaked:1},node:'dusk',day:3,why:'โพสต์ก่อนรู้ว่าเด็กอยู่ที่ไหน'});
await run('deal','deal',{node:'m5',day:5,picks:{m5:2},why:'รับข้อเสนอก่อน'});
await run('runaway','runaway',{fill:{...T,boss:'none'},why:'ไม่ได้ชี้ใคร'});
await run('empty','empty',{node:'dusk',day:3,trust:5,why:'ความไว้ใจหมด'});
const all=await p.evaluate(()=>Object.keys(CASE.ENDS)),miss=all.filter(k=>!seen.has(k));if(miss.length){bad++;console.log('FAIL ยังไม่ได้เปิด',miss)}
if(all.length!==12){bad++;console.log('FAIL ตอนจบต้องมี 12 ได้',all.length)}
console.log('ends:',seen.size+'/'+all.length,'ข้อ',n,'ไม่ผ่าน',bad,'errors:',errs.length?errs:'none');await b.close();process.exit(bad||errs.length?1:0)})();
