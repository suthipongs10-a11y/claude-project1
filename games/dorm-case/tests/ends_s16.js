// node tests/ends_s16.js (SHOTS=<โฟลเดอร์> เก็บภาพ)  บังคับสถานะเพื่อเปิดตอนจบทั้ง 12 แบบของ s16 ตรวจรหัสตอนจบ ชื่อ ข้อความ ป้ายบอกเหตุ คำใบ้ ไม่มี undefined NaN หรืออีโมจิ
const H=require('./h11'),SH=process.env.SHOTS||'';(async()=>{const {b,p,boot,S,click,adv,errs}=await H('?nostat=1&norand=1&nomg=1',360,'s16');
const T={boss:'tham',how:'wait',where:'fund',why:'speech',one:'heir'},seen=new Set();let bad=0,n=0;
const UPF={up_nine:1,up_tonkla:1,up_aum:1,up_lin:1},OK={trust:1,script:'im',...UPF};
const B4=['thamPages','voiceAunt','boxes40','lastText'],H4=['trolley','capPin','loadDoor','gownOut'];
const run=async(tag,want,{fill,flags=OK,drop=[],only,done=1,picks={},node,day=7,trust=70,heat=10,why,text,count,not})=>{n++;await boot();try{
 await adv({});
 await p.evaluate(([flags,drop,only,day,trust,heat,done])=>{const S=__game.S;S.clues=(only?[...only,'cardTwin','speechFull']:Object.keys(CASE.C)).filter(c=>!drop.includes(c));S.day=day;S.slot=1;S.phase='play';S.node=null;S.trust=trust;S.heat=heat;S.flags={...flags};S.cc={v:{},sel:{},miss:0,done,past:{}};document.querySelector('[data-tab=file]').click()},[flags,drop,only||null,day,trust,heat,done]);
 if(count){const c=await p.evaluate(()=>['boss','hand'].map(k=>CASE.cnt(__game.S,k)));if(c.join()!==count.join())throw new Error('นับหลักฐานได้ '+c+' ต้องการ '+count)}
 if(node==='dusk')await p.evaluate(()=>{const S=__game.S;S.slot=3;S.phase='dusk';document.querySelector('[data-tab=dorm]').click()});
 else if(node)await p.evaluate(x=>{const S=__game.S;S.node=x;S.phase='node';S.after='sleep';document.querySelector('[data-tab=dorm]').click()},node);
 else{const miss=await p.evaluate(f=>__fill(f),fill);if(miss.length)throw new Error('เลือกไม่ได้ '+miss);if(!await p.evaluate(()=>__submit()))throw new Error('ยื่นไม่ได้')}
 await adv({f1:1,...picks});const s=await S();
 const r=await p.evaluate(()=>{const e=__game.S.end;return {v:(document.querySelector('.verdict')?.textContent||'').replace(/\s+/g,' '),m:document.querySelector('#main').innerText,title:CASE.ENDS[e?.id]?.[0],hint:(CASE.endHints||{})[e?.id],he:CASE.hintEnd,good:CASE.good.includes(e?.id),
   body:e&&e.id==='goat'?CASE.GOAT[e.who]:e&&CASE.ENDS[e.id][1],tail:e&&e.id==='goat'?CASE.goatTail:''}});
 const miss=[],flat=x=>x.replace(/\s+/g,'');const scr=flat(r.m);
 if(!s.end||s.end.id!==want)miss.push('ตอนจบ '+JSON.stringify(s.end));
 if(!r.title||!scr.includes(flat(r.title)))miss.push('ไม่มีชื่อตอนจบบนจอ');
 if(!r.body||!scr.includes(flat(r.body))||r.tail&&!scr.includes(flat(r.tail)))miss.push('เนื้อความตอนจบไม่ขึ้น');
 if(!why)miss.push('ข้อสอบนี้ไม่ได้ระบุข้อความบอกเหตุ');else if(!r.v.includes(why))miss.push('ป้ายผลไม่มี "'+why+'"');
 if(text&&!scr.includes(flat(text)))miss.push('จอไม่มี "'+text+'"');
 if(not&&r.m.includes(not))miss.push('จอไม่ควรมี "'+not+'"');
 if(!r.hint)miss.push('ไม่มี endHints');
 if(!r.good&&!scr.includes(flat(r.he)))miss.push('ไม่มีคำใบ้ท้ายจอ (hintEnd)');
 if(r.good&&scr.includes(flat(r.he)))miss.push('ตอนจบดีไม่ควรมี hintEnd');
 if(/undefined|NaN|\[object/.test(r.m))miss.push('มี undefined บนจอ');
 const emo=r.m.match(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{2604}\u{2614}-\u{27BF}]/u);if(emo&&!'✓✔✗✕●○★☆'.includes(emo[0]))miss.push('มีอีโมจิ '+emo[0]);
 if(miss.length)bad++;seen.add(want);console.log(miss.length?'FAIL':'ok  ',tag.padEnd(14),'→',s.end&&s.end.id+(s.end.who?':'+s.end.who:''),miss.join(' · '),'|',r.v.slice(0,150));
 if(SH)await p.screenshot({path:`${SH}/s16_${tag}.png`,fullPage:true})}catch(e){bad++;seen.add(want);console.log('FAIL',tag,e.message)}};

await run('best_im','best',{fill:T,why:'ชี้ถูกตัว',not:'ได้ดีกว่านี้อีก',text:'ในคนที่เคยผ่านเรื่องมาด้วยกัน มีคนยอมลุกยืนกับคุณ 4 คน'});
await run('best_b4_h4','best',{fill:T,only:[...B4,...H4],count:[4,4],why:'ชี้ถูกตัว',not:'ได้ดีกว่านี้อีก'});
await run('best_day6','best',{fill:T,day:6,flags:{trust:1,...UPF},why:'ชี้ถูกตัว',not:'ได้ดีกว่านี้อีก'});
await run('best_ask','best',{fill:T,picks:{f3:2},why:'ชี้ถูกตัว',text:'ในมือผมครับ'});
await run('f_n4','found',{fill:{...T,where:'hall'},why:'สรุปยังผิด 1 ช่อง'});
await run('f_hand3','found',{fill:T,only:[...B4,...H4.slice(0,3)],count:[4,3],why:'หลักฐานเรื่องคนพาเขามานั่งยังไม่ถึงสี่ชิ้น'});
await run('f_books','found',{fill:T,done:0,why:'สมุดเวรยังยืนยันไม่ครบหกเล่ม'});
await run('f_up3','found',{fill:T,flags:{trust:1,script:'im',up_nine:1,up_aum:1,up_lin:1},why:'คนที่จะลุกยืนกับคุณมีไม่ถึงสี่คน'});
await run('f_notrust','found',{fill:T,flags:{script:'im',...UPF},why:'ทุนยังผูกกับชั่วโมง'});
await run('f_office','found',{fill:T,flags:{...OK,script:'office'},why:'บทของคุณอยู่ในมือคนอื่นทั้งคืน',text:'ได้ดีกว่านี้อีก'});
await run('f_quiet','found',{fill:T,picks:{f4:2},why:'ชี้ถูกตัว'});
await run('reach_boss3','reach',{fill:T,only:[...B4.slice(1),...H4],count:[3,4],why:'ชี้ถึงเขาแค่ 3 ชิ้น'});
await run('reach_notie','reach',{fill:T,only:['thamPages','voiceAunt','boxes40','bdayCard','drone',...H4],count:[5,4],why:'ไม่มีสักชิ้นที่ผูกถึงตัวเขาเอง'});
await run('reach_hand2','reach',{fill:T,only:[...B4,...H4.slice(0,2)],count:[4,2],why:'หลักฐานเรื่องนั้นมีไม่ถึงสามชิ้น'});
await run('reach_n3','reach',{fill:{...T,where:'hall',how:'late'},why:'ถูกไม่ถึงสี่ช่อง'});
await run('hands','hands',{fill:{...T,boss:'prang'},why:'ชี้ถูกครึ่งเดียว',text:'พี่ปรางไม่เถียงสักข้อ'});
await run('hands_h3','hands',{fill:{...T,boss:'prang'},only:[...B4,...H4.slice(0,3)],why:'ชี้ถูกคน แต่หลักฐานไม่พอ'});
await run('chair','chair',{fill:{...T,boss:'viroj'},why:'ชี้ผิดตัว',text:'คืนนั้นเขาไปรับของจากคนขายเก้าอี้'});
for(const [w,t] of [['saeng','คุณชี้คุณย่าแสง'],['ball','คุณชี้บอล'],['som','คุณชี้ป้าส้ม'],['win','คุณชี้วิน']])await run('goat_'+w,'goat',{fill:{...T,boss:w},why:'ชี้ผิดตัว',text:t});
await run('natural_none','natural',{fill:{...T,boss:'none'},why:'คุณไม่ได้ชี้ใคร'});
await run('natural_read','natural',{fill:T,picks:{f1:2},why:'คุณอ่านตามบทที่เตรียมไว้ให้'});
await run('heir','heir',{node:'n4',day:4,why:'คดีจบก่อนที่คุณจะได้ชี้ตัว',picks:{n4:0}});
await run('burn','burn',{node:'n5',day:5,why:'คดีจบก่อนที่คุณจะได้ชี้ตัว',picks:{n5:3}});
await run('seat','seat',{node:'n6b',day:6,why:'คดีจบก่อนที่คุณจะได้ชี้ตัว',picks:{n6b:0}});
await run('lost','lost',{node:'dusk',day:3,heat:100,why:'คดีจบก่อนที่คุณจะได้ชี้ตัว'});
await run('empty','empty',{node:'dusk',day:3,trust:5,why:'คดีจบก่อนที่คุณจะได้ชี้ตัว'});
const all=await p.evaluate(()=>Object.keys(CASE.ENDS)),miss=all.filter(k=>!seen.has(k));if(miss.length){bad++;console.log('FAIL ยังไม่ได้เปิด',miss)}
if(all.length!==12){bad++;console.log('FAIL ตอนจบต้องมี 12 ได้',all.length)}
console.log('ends:',seen.size+'/'+all.length,'ข้อ',n,'ไม่ผ่าน',bad,'errors:',errs.length?errs:'none');await b.close();process.exit(bad||errs.length?1:0)})();
