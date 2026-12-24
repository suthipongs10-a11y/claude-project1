// node tests/ends_s28.js (SHOTS=<โฟลเดอร์> เก็บภาพ)  บังคับสถานะเพื่อเปิดตอนจบทุกแบบของ s28 ตรวจรหัส ชื่อ เนื้อความ ข้อความบอกเหตุ และคำใบ้ รวมขอบเกณฑ์
const H=require('./h11'),{TRUE}=require('./lib'),SH=process.env.SHOTS||'';(async()=>{const {b,p,boot,S,click,adv,errs}=await H('?nostat=1&norand=1&nomg=1',360,'s28');
const T=TRUE.s28,seen=new Set();let bad=0,n=0;
const LTD={m:{},c:{},miss:0},CL={bar:1,called:1};
const BEXT=['courier4','hang4','handNum','chertFired','smoke10','mukShift','burnHand','gasBill','destAddr'];
const HEXT=['price103','sign3pm','mukSaw','sriBox','rouge','sealOk','cert','banglesOne','noLog','initial','scrapBill','foldWrap','leadType','sameWeight'];
const END={f1:0,f2:3,pa1:0,pa2:0,pa3:0,f4:2,f5:0};
const CALLS=Object.fromEntries(['c_line','c_price','c_call','c_run','c_door'].map(k=>[k,{t:1}]));
// roll = ใช้เวลาให้ครบชั่วโมงจากหน่วยที่ 5 · node = ฉากที่บังคับเปิด
const run=async(tag,want,{fill,flags=CL,drop=[],tp=LTD,picks=END,node,roll,hr=30,cond=60,heat=30,trust=70,why,text,not,who}={})=>{n++;await boot();try{
 await adv();
 await p.evaluate(([flags,drop,tp,hr,cond,heat,trust,roll,calls])=>{const S=__game.S;S.clues=Object.keys(CASE.C).filter(c=>!drop.includes(c));S.flags={...flags};S.gt=JSON.parse(JSON.stringify(tp));
   S.hr=roll?roll===1?5:roll:hr;S.day=Math.min(6,Math.floor(S.hr/6)+1);S.cond=cond;S.heat=heat;S.trust=trust;S.node=null;S.phase=S.hr>=36?'accuse':'play';S.calls=calls;document.querySelector('[data-tab=file]').click()},[flags,drop,tp,hr,cond,heat,trust,roll||0,CALLS]);
 if(roll&&trust<25){await click('[data-tab=dorm]');await click('[data-a=act][data-id=chairs]')}
 else if(roll){await click('[data-tab=people]');await click('[data-a=talk][data-w=sri]');await click('[data-a=ans][data-k=g]')}
 else if(node)await p.evaluate(x=>{const S=__game.S;S.node=x;S.phase='node';S.after='play';document.querySelector('[data-tab=dorm]').click()},node);
 else{const miss=await p.evaluate(f=>__fill(f),fill);if(miss.length)throw new Error('เลือกไม่ได้ '+miss);if(!await p.evaluate(()=>__submit()))throw new Error('ยื่นไม่ได้')}
 await adv(picks);const s=await S();
 const r=await p.evaluate(()=>{const e=__game.S.end;return {v:(document.querySelector('.verdict')?.textContent||'').replace(/\s+/g,' '),m:document.querySelector('#main').innerText,title:CASE.ENDS[e?.id]?.[0],hint:(CASE.endHints||{})[e?.id],he:CASE.hintEnd,good:CASE.good.includes(e?.id),
   body:e&&e.id==='goat'?CASE.GOAT[e.who]:e&&CASE.ENDS[e.id][1],tail:e&&e.id==='goat'?CASE.goatTail:''}});
 const miss=[],flat=x=>x.replace(/\s+/g,'');const scr=flat(r.m);
 if(!s.end||s.end.id!==want||(who&&s.end.who!==who))miss.push('ตอนจบ '+JSON.stringify(s.end)+' phase '+s.phase+' '+s.node);
 if(!r.title||!scr.includes(flat(r.title)))miss.push('ไม่มีชื่อตอนจบบนจอ');
 if(!r.body||!scr.includes(flat(r.body))||r.tail&&!scr.includes(flat(r.tail)))miss.push('เนื้อความตอนจบไม่ขึ้น');
 if(!why)miss.push('ข้อสอบนี้ไม่ได้ระบุข้อความบอกเหตุ');else if(!r.v.includes(why))miss.push('ป้ายผลไม่มี "'+why+'"');
 if(text&&!r.m.includes(text))miss.push('จอไม่มี "'+text+'"');if(not&&r.m.includes(not))miss.push('จอไม่ควรมี "'+not+'"');
 if(!r.hint)miss.push('ไม่มี endHints');if(!r.good&&!scr.includes(flat(r.he)))miss.push('ไม่มีคำใบ้ท้ายจอ (hintEnd)');if(r.good&&scr.includes(flat(r.he)))miss.push('ตอนจบดีไม่ควรมี hintEnd');
 if(/undefined|NaN|\[object/.test(r.m))miss.push('มี undefined บนจอ');if(/ผู้เช่า|ป้าสมร/.test(r.m))miss.push('มีคำของหอ: '+r.m.match(/.{0,20}(ผู้เช่า|ป้าสมร).{0,20}/)[0]);
 if(miss.length)bad++;seen.add(want);console.log(miss.length?'FAIL':'ok  ',tag.padEnd(14),'→',s.end&&s.end.id+(s.end.who?':'+s.end.who:''),miss.join(' · '),'|',r.v.slice(0,170));
 if(SH)await p.screenshot({path:`${SH}/s28_${tag}.png`,fullPage:true})}catch(e){bad++;console.log('FAIL',tag,e.message.slice(0,300))}};
const PIECE=process.env.PART||'';const part=(k,f)=>PIECE&&PIECE!==k?null:f();
await part('a',async()=>{
await run('best','best',{fill:T,why:'ชี้ถูกตัว',text:'เลขชอล์กเจ็ดล้านสองแสนยังอยู่'});
await run('best_edge','best',{fill:T,cond:36,drop:[...BEXT.slice(0,6),...HEXT.slice(0,10)],why:'ชี้ถูกตัว'});
await run('best_hr35','best',{fill:T,hr:35,why:'ชี้ถูกตัว'});
await run('best_asked','best',{fill:T,picks:{...END,f1:1,f2:[0,1,2,3]},why:'ชี้ถูกตัว'});
await run('f_cond35','found',{fill:T,cond:35,why:'แถวเหนื่อยเกินไปแล้ว'});
await run('f_nobar','found',{fill:T,flags:{called:1},why:'ทองแท่งสุดท้ายออกจากซอยไปแล้ว',not:'ทองยี่สิบบาทกลับมา'});
await run('f_nocall','found',{fill:T,flags:{bar:1},why:'โอ๊ตยังไม่ได้พูดกับคนที่รอฟังเขาอยู่',text:'ทองยี่สิบบาทกลับมา'});
await run('f_noask','found',{fill:T,picks:{...END,f4:1},why:'ยังไม่มีใครถามคนข้างนอก'});
await run('sell','sell',{fill:T,picks:{...END,f4:0},why:'โดยไม่ได้ถามเขา'});
});
await part('b',async()=>{
await run('reach_n4','reach',{fill:{...T,gold:'debt'},why:'สรุปยังผิด 1 ช่อง'});
await run('reach_n3','reach',{fill:{...T,why:'flee',proof:'lot'},why:'สรุปยังผิด 2 ช่อง'});
await run('reach_b13','reach',{fill:T,drop:[...BEXT,'keyTwo'],why:'หลักฐานไม่พอ'});
await run('reach_h12','reach',{fill:T,drop:[...HEXT,'sriBox','thickCover','shelfBow','lot2000'],why:'หลักฐานเรื่องตะกั่วกับกระดาษมีไม่ถึงสิบเก้าชิ้น'});
await run('reach_nocust','reach',{fill:T,drop:['custody'],picks:{...END,f2:4},why:'โต๊ะหน้าร้านยังไม่ครบสามเรื่อง',text:'เชื่อ แต่พิสูจน์ไม่ได้'});
await run('reach_bar','reach',{fill:T,drop:['lastBar'],why:'โต๊ะหน้าร้านยังไม่ครบสามเรื่อง'});
await run('reach_doer','reach',{fill:{...T,doer:'riang'},why:'คนที่ใส่ตะกั่วยังไม่ถูก'});
await run('aunt','aunt',{fill:{...T,boss:'boon',doer:'riang'},why:'ชี้ถูกครึ่งเดียว'});});
await part('c',async()=>{for(const w of ['riang','leng','chert','muk','phum','sri','sajee'])await run('goat_'+w,'goat',{fill:{...T,boss:w},who:w,why:'ชี้'});});
await part('d',async()=>{const W='คดีจบก่อนที่คุณจะได้ชี้ตัว';
await run('riot','riot',{roll:1,cond:2,why:W});
await run('gone','gone',{roll:1,heat:98,why:W});
await run('none','aunt',{fill:{...T,boss:'none'},why:'ชี้ถูกครึ่งเดียว'});
await run('walk','walk',{node:'n4',hr:24,picks:{n4:2},why:W});
await run('empty','empty',{roll:11,trust:1,why:W});});
const all=await p.evaluate(()=>Object.keys(CASE.ENDS)),miss=PIECE?[]:all.filter(k=>!seen.has(k));if(miss.length){bad++;console.log('FAIL ยังไม่ได้เปิด',miss)}
if(all.length!==10){bad++;console.log('FAIL ตอนจบต้องมี 10 ได้',all.length)}
console.log('ends:',seen.size+'/'+all.length,'ข้อ',n,'ไม่ผ่าน',bad,'errors:',errs.length?errs:'none');await b.close();process.exit(bad||errs.length?1:0)})();
