// node tests/ends_s14.js (SHOTS=<โฟลเดอร์> เก็บภาพ)  บังคับสถานะเพื่อเปิดตอนจบทุกแบบของ s14 ตรวจรหัสตอนจบ ชื่อ เนื้อความ ข้อความบอกเหตุ และคำใบ้ รวมขอบเกณฑ์
const H=require('./h11'),{TRUE}=require('./lib'),SH=process.env.SHOTS||'';(async()=>{const {b,p,boot,S,click,adv,errs}=await H('?nostat=1&norand=1&nomg=1',360,'s14');
const T=TRUE.s14,seen=new Set();let bad=0,n=0;
const CC={off:20,put:{mok:'vendMok',wee:'camWee',tin:'liveTin',bua:'seatBua',chet:'callChet',fang:'chatFang',darin:'none'},sel:{},miss:0,done:1};
const OK={boyOut:1,keep:'im',warm:1,vigil:'bua'};
const P0={m1:1,m1b:2,m1c:1,f1:0,f2:2,f3:2,f4:0};
const BOSS=['slip32','watchOk','darinCall','linMsg','stamp23','thread','shawl','redList','tableLie','saidStairs','trolley','linPhone'];
const HAND=['jacket','gauze','roundLog','panelKey','dialMark','vanDriver','chetSaid','liftLog'];
// fill = แบบฟอร์ม · flags = ธงทั้งชุด · drop = หลักฐานที่ไม่ถือ · cc = แผ่นนาฬิกา · node = ฉากที่บังคับเปิด · roll = ใช้เวลาให้ครบชั่วโมงจากหน่วยที่ 5
const run=async(tag,want,{fill,flags=OK,drop=[],cc=CC,picks={},node,roll,hr=36,cond=70,heat=30,trust=70,why,text,not,who}={})=>{n++;await boot();try{
 await adv(P0);
 await p.evaluate(([flags,drop,cc,hr,cond,heat,trust,roll])=>{const S=__game.S;S.clues=Object.keys(CASE.C).filter(c=>!drop.includes(c));S.flags={...flags};S.cc=JSON.parse(JSON.stringify(cc));
   S.hr=roll?5:hr;S.day=Math.min(6,Math.floor(S.hr/6)+1);S.cond=cond;S.heat=heat;S.trust=trust;S.node=null;S.phase=S.hr>=36?'accuse':'play';S.calls={c_tham:{t:4},c_dark:{t:10},c_shred:{t:15},c_wake:{t:26}};document.querySelector('[data-tab=file]').click()},[flags,drop,cc,hr,cond,heat,trust,!!roll]);
 if(roll){await click('[data-tab=people]');await click('[data-a=talk][data-w=jum]');await click('[data-a=ans][data-k=g]')}
 else if(node)await p.evaluate(x=>{const S=__game.S;S.node=x;S.phase='node';S.after='play';document.querySelector('[data-tab=dorm]').click()},node);
 else{const miss=await p.evaluate(f=>__fill(f),fill);if(miss.length)throw new Error('เลือกไม่ได้ '+miss);if(!await p.evaluate(()=>__submit()))throw new Error('ยื่นไม่ได้')}
 await adv({...P0,...picks});const s=await S();
 const r=await p.evaluate(()=>{const e=__game.S.end;return {v:(document.querySelector('.verdict')?.textContent||'').replace(/\s+/g,' '),m:document.querySelector('#main').innerText,title:CASE.ENDS[e?.id]?.[0],hint:(CASE.endHints||{})[e?.id],he:CASE.hintEnd,good:CASE.good.includes(e?.id),
   body:e&&e.id==='goat'?CASE.GOAT[e.who]:e&&CASE.ENDS[e.id][1],tail:e&&e.id==='goat'?CASE.goatTail:''}});
 const miss=[],flat=x=>x.replace(/\s+/g,'');const scr=flat(r.m);
 if(!s.end||s.end.id!==want||(who&&s.end.who!==who))miss.push('ตอนจบ '+JSON.stringify(s.end)+' phase '+s.phase);
 if(!r.title||!scr.includes(flat(r.title)))miss.push('ไม่มีชื่อตอนจบบนจอ');
 if(!r.body||!scr.includes(flat(r.body))||r.tail&&!scr.includes(flat(r.tail)))miss.push('เนื้อความตอนจบไม่ขึ้น');
 if(!why)miss.push('ข้อสอบนี้ไม่ได้ระบุข้อความบอกเหตุ');else if(!r.v.includes(why))miss.push('ป้ายผลไม่มี "'+why+'"');
 if(text&&!r.m.includes(text))miss.push('จอไม่มี "'+text+'"');
 if(not&&r.m.includes(not))miss.push('จอไม่ควรมี "'+not+'"');
 if(!r.hint)miss.push('ไม่มี endHints');
 if(!r.good&&!scr.includes(flat(r.he)))miss.push('ไม่มีคำใบ้ท้ายจอ (hintEnd)');
 if(r.good&&scr.includes(flat(r.he)))miss.push('ตอนจบดีไม่ควรมี hintEnd');
 if(/undefined|NaN|\[object/.test(r.m))miss.push('มี undefined บนจอ');
 if(miss.length)bad++;seen.add(want);console.log(miss.length?'FAIL':'ok  ',tag.padEnd(14),'→',s.end&&s.end.id+(s.end.who?':'+s.end.who:''),miss.join(' · '),'|',r.v.slice(0,150));
 if(SH)await p.screenshot({path:`${SH}/s14_${tag}.png`,fullPage:true})}catch(e){bad++;console.log('FAIL',tag,e.message.slice(0,300))}};
const opened=(at)=>({...OK,open:1,openAt:at});
await run('best_wait','best',{fill:T,why:'ชี้ถูกตัว'});
await run('best_open','best',{fill:T,flags:opened(30),hr:30,cond:10,why:'ชี้ถูกตัว'});
await run('best_cond30','best',{fill:T,cond:30,why:'ชี้ถูกตัว'});
await run('best_b6_h4','best',{fill:T,drop:[...BOSS.slice(6),...HAND.slice(4)],why:'ชี้ถูกตัว'});
await run('f_n4','found',{fill:{...T,where:'stack'},why:'สรุปยังผิด 1 ช่อง'});
await run('f_hand3','found',{fill:T,drop:HAND.slice(3),why:'ยังไม่ถึงสี่ชิ้น'});
await run('f_noclock','found',{fill:T,cc:{off:20,put:{},sel:{},miss:0,done:0},why:'ยังไม่ได้วางทุกคน'});
await run('f_cond29','found',{fill:T,cond:29,why:'พี่ลินรอนานเกินกว่า'});
await run('f_open34','found',{fill:T,flags:opened(34),hr:34,cond:25,why:'พี่ลินรอนานเกินกว่า'});
await run('f_boyin','found',{fill:T,flags:{keep:'im'},why:'ยังมีคนหนึ่งในตึก'});
await run('late_cond19','late',{fill:T,cond:19,why:'พี่ลินรอนานเกินไป'});
await run('late_night','late',{roll:1,cond:3,why:'คดีจบก่อนที่คุณจะได้ชี้ตัว',text:'แปดโมงตรง'});
await run('reach_boss3','reach',{fill:T,drop:BOSS.filter(c=>!['slip32','tableLie','saidStairs'].includes(c)),why:'ชี้ถึงเขาแค่ 3 ชิ้น'});
await run('reach_boss5','reach',{fill:T,drop:BOSS.filter(c=>!['slip32','tableLie','saidStairs','watchOk','thread'].includes(c)),why:'ชี้ถึงเขาแค่ 5 ชิ้น'});
await run('reach_nooff','reach',{fill:T,cc:{off:0,put:{},sel:{},miss:0,done:0},why:'ยังไม่ได้พิสูจน์ว่านาฬิกาตึกต่างจากเวลาจริงเท่าไร'});
await run('reach_n3','reach',{fill:{...T,where:'stack',why:'grade'},why:'ถูกไม่ถึงสี่ช่อง'});
await run('ash','ash',{fill:T,flags:{...OK,keep:'darin'},why:'ฝากหลักฐาน'});
await run('clerk','clerk',{fill:{...T,boss:'chet'},why:'ชี้ถูกครึ่งเดียว',text:'ก่อนเขาเจอ ใครอยู่กับเธอ'});
await run('ghost','ghost',{fill:{...T,boss:'mok'},why:'เขาออกมาก่อนเรื่องเกิด'});
for(const [w,t] of [['wee','กล้องเห็นเขาอยู่อีกชั้น'],['tin','ติณไลฟ์ไม่ขาดตอน'],['bua','พยายามให้พี่ลินรอด'],['fang','ข้าวฟ่างปิดเรื่องที่นอน']])await run('goat_'+w,'goat',{fill:{...T,boss:w},who:w,why:t});
await run('walk','walk',{fill:{...T,boss:'none'},why:'คุณไม่ได้ชี้ใคร'});
await run('alarm_ask','alarm',{flags:{},node:'alarmAsk',hr:12,picks:{alarmAsk:1},why:'คดีจบก่อนที่คุณจะได้ชี้ตัว'});
await run('alarm_tin','alarm',{flags:{},node:'n1',hr:6,picks:{n1:3},why:'คดีจบก่อนที่คุณจะได้ชี้ตัว'});
await run('alarm_heat','alarm',{flags:{},roll:1,heat:98,why:'คดีจบก่อนที่คุณจะได้ชี้ตัว'});
await run('deal','deal',{node:'n4',hr:24,picks:{n4:0},why:'คดีจบก่อนที่คุณจะได้ชี้ตัว'});
await run('empty','empty',{roll:1,trust:1,why:'คดีจบก่อนที่คุณจะได้ชี้ตัว'});
const all=await p.evaluate(()=>Object.keys(CASE.ENDS)),miss=all.filter(k=>!seen.has(k));if(miss.length){bad++;console.log('FAIL ยังไม่ได้เปิด',miss)}
if(all.length!==12){bad++;console.log('FAIL ตอนจบต้องมี 12 ได้',all.length)}
console.log('ends:',seen.size+'/'+all.length,'ข้อ',n,'ไม่ผ่าน',bad,'errors:',errs.length?errs:'none');await b.close();process.exit(bad||errs.length?1:0)})();
