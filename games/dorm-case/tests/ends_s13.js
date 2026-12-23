// node tests/ends_s13.js (SHOTS=<โฟลเดอร์> เก็บภาพ)  บังคับสถานะเพื่อเปิดตอนจบทุกแบบของ s13 ตรวจรหัสตอนจบ ชื่อ ข้อความบอกเหตุ และคำใบ้ รวมขอบเกณฑ์
const H=require('./h11'),SH=process.env.SHOTS||'';(async()=>{const {b,p,boot,S,click,adv,errs}=await H('?nostat=1&norand=1&nomg=1',360,'s13');
const T={boss:'kwan',who:'terd',where:'gen',how:'smoke',why:'meter'},seen=new Set();let bad=0,n=0;
const OK={hold:'im',told:'self'},OUT={boonma:'boonAlive',chai:'chaiHip',sit:'sitAge',porn:'pornTall',dang:'dangDate'};
// หลักฐานชุดขอบ: ลงมือ 4 ชิ้นพอดี คนรับร่าง 4 ชิ้นพอดี (latchOut ไม่นับฝั่งไหน)
const B4=['sheSaid','genKey','ghostRooms','meterBook'],H4=['tag12','coldKey','clothMon','watNote'],X=['latchOut'];
// fill = แบบฟอร์ม · flags = ธง · drop/only = หลักฐาน · named = ตั้งชื่อแล้วหรือยัง · why = ข้อความในป้ายผล · text = ข้อความตอนจบบนจอ · count = [ลงมือ, คนรับร่าง] ที่ต้องได้
const run=async(tag,want,{fill,flags=OK,drop=[],only,named=1,picks={},node,day=7,trust=70,why,text,count,not})=>{n++;await boot();try{
 await adv({});
 await p.evaluate(([flags,drop,only,day,trust,named,OUT])=>{const S=__game.S;S.clues=(only||Object.keys(CASE.C)).filter(c=>!drop.includes(c));S.day=day;S.slot=1;S.phase='play';S.node=null;S.trust=trust;S.flags={...flags};S.cc={out:{...OUT},fit:{},name:named,miss:0,shut:0,sel:{}};document.querySelector('[data-tab=file]').click()},[flags,drop,only||null,day,trust,named,OUT]);
 if(count){const c=await p.evaluate(()=>['boss','hand'].map(k=>CASE.cnt(__game.S,k)));if(c.join()!==count.join())throw new Error('นับหลักฐานได้ '+c+' ต้องการ '+count)}
 if(node==='dusk')await p.evaluate(()=>{const S=__game.S;S.slot=3;S.phase='dusk';document.querySelector('[data-tab=dorm]').click()});
 else if(node)await p.evaluate(x=>{const S=__game.S;S.node=x;S.phase='node';S.after='play';document.querySelector('[data-tab=dorm]').click()},node);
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
 if(miss.length)bad++;seen.add(want);console.log(miss.length?'FAIL':'ok  ',tag.padEnd(14),'→',s.end&&s.end.id+(s.end.who?':'+s.end.who:''),miss.join(' · '),'|',r.v.slice(0,160));
 if(SH)await p.screenshot({path:`${SH}/s13_${tag}.png`,fullPage:true})}catch(e){bad++;seen.add(want);console.log('FAIL',tag,e.message)}};

await run('best_im_self','best',{fill:T,why:'ชี้ถูกตัว',not:'ได้ดีกว่านี้อีก'});
await run('best_wat_im','best',{fill:T,flags:{hold:'wat',told:'im'},why:'ชี้ถูกตัว',not:'ได้ดีกว่านี้อีก'});
await run('best_b4_h4','best',{fill:T,only:[...B4,...H4,...X],count:[4,4],why:'ชี้ถูกตัว'});
// found: ขาดเงื่อนไขของ best ทีละข้อ ต้องบอกข้อที่ขาด
await run('f_n4','found',{fill:{...T,where:'anat'},why:'สรุปยังผิด 1 ช่อง'});
await run('f_hand3','found',{fill:T,only:[...B4,...H4.slice(0,3),...X],count:[4,3],why:'หลักฐานเรื่องคนรับร่างยังไม่ถึงสี่ชิ้น'});
await run('f_unnamed','found',{fill:T,named:0,why:'ยังไม่ได้ไล่รายชื่อ'});
await run('f_early','found',{fill:T,flags:{told:'self'},day:5,why:'คุณยื่นก่อนคืนวันเสาร์'});
await run('f_nohold','found',{fill:T,flags:{told:'self'},why:'คืนวันเสาร์คุณเข้าไปเฝ้าโต๊ะสิบสองไม่ได้'});
await run('f_late','found',{fill:T,flags:{hold:'im',told:'late'},why:'อุ้มรู้เรื่องพ่อพร้อมคนอื่น'});
await run('f_untold','found',{fill:T,flags:{hold:'wat'},why:'อุ้มรู้เรื่องพ่อพร้อมคนอื่น'});
await run('f_meter','found',{fill:T,drop:['meterBook'],why:'ไม่ได้ถือสมุดมิเตอร์'});
// nameless
await run('nameless_blank','nameless',{fill:{boss:'kwan',where:'gen',how:'smoke',why:'meter'},why:'เว้นช่องชื่อท่านที่สิบสองไว้'});
await run('nameless_q','nameless',{fill:{...T,who:'?'},why:'เว้นช่องชื่อท่านที่สิบสองไว้'});
await run('nameless_wrong','nameless',{fill:{...T,who:'boonma'},why:'ชื่อที่คุณให้ท่านที่สิบสองผิด'});
// smoke
await run('smoke_kwan','smoke',{fill:T,flags:{hold:'kwan',told:'self'},why:'คนที่ไม่อยากให้เลื่อน'});
await run('smoke_none','smoke',{fill:T,flags:{hold:'none',told:'self'},why:'ไม่มีใครของคุณอยู่กับโต๊ะสิบสอง'});
// reach
await run('reach_boss3','reach',{fill:T,only:[...B4.slice(1),...H4,...X],count:[3,4],why:'ชี้ถึงเขาแค่ 3 ชิ้น'});
await run('reach_n3','reach',{fill:{...T,where:'anat',how:'ill'},why:'ถูกไม่ถึงสี่ช่อง'});
await run('keeper','keeper',{fill:{...T,boss:'wat'},why:'ชี้ถูกครึ่งเดียว',text:'ผมซ่อนไว้'});
await run('keeper_h3','keeper',{fill:{...T,boss:'wat'},only:[...B4,...H4.slice(0,3),...X],why:'ชี้ถูกคน แต่หลักฐานไม่พอ'});
await run('chief','chief',{fill:{...T,boss:'jum'},why:'ชี้ผิดตัว'});
for(const [w,t] of [['sumet','ชี้อาจารย์สุเมธ'],['yod','ชี้ยอด'],['prim','ชี้พริม'],['jin','ชี้จิน']])await run('goat_'+w,'goat',{fill:{...T,boss:w},why:'ชี้ผิดตัว',text:t});
await run('viral','viral',{flags:{leaked:1},node:'dusk',day:3,why:'คดีจบก่อนที่คุณจะได้ชี้ตัว',text:'ภาพห้องพิธีถูกแชร์'});
await run('deal','deal',{node:'m5',day:5,picks:{m5:2},why:'คดีจบก่อนที่คุณจะได้ชี้ตัว'});
await run('quiet','quiet',{fill:{...T,boss:'none'},why:'ชี้'});
await run('empty','empty',{node:'dusk',day:3,trust:5,why:'คดีจบก่อนที่คุณจะได้ชี้ตัว'});
const all=await p.evaluate(()=>Object.keys(CASE.ENDS)),miss=all.filter(k=>!seen.has(k));if(miss.length){bad++;console.log('FAIL ยังไม่ได้เปิด',miss)}
if(all.length!==12){bad++;console.log('FAIL ตอนจบต้องมี 12 ได้',all.length)}
console.log('ends:',seen.size+'/'+all.length,'ข้อ',n,'ไม่ผ่าน',bad,'errors:',errs.length?errs:'none');await b.close();process.exit(bad||errs.length?1:0)})();
