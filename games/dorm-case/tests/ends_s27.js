// node tests/ends_s27.js (SHOTS=<โฟลเดอร์> เก็บภาพ)  บังคับสถานะเพื่อเปิดตอนจบทุกแบบของ s27 ตรวจรหัส ชื่อ เนื้อความ ข้อความบอกเหตุ และคำใบ้ รวมขอบเกณฑ์
const H=require('./h11'),{TRUE}=require('./lib'),SH=process.env.SHOTS||'';(async()=>{const {b,p,boot,S,click,adv,errs}=await H('?nostat=1&norand=1&nomg=1',360,'s27');
const T=TRUE.s27,seen=new Set();let bad=0,n=0;
const LTD={a:{},t:{},ok:[],miss:0},CL={given:1};
const X3=['signFirst','twoTrail','noAsk'];
const BEXT=['wrap2000','goldPay','lamps3','coopReg','chipAge','breaker','oteOff','hankie','wanSound','backdoor','neverWrote','boonSaid'];
const HEXT=['inkWho','shelfCreak','riangArm','lengDoor','chainAll','phumTorch','milkInk','wanSound','buy1500'];
const END={f1:0,f2:3,f3:1,pa1:0,pa2:0,pa3:0,f4:2,f5:0};
const CALLS=Object.fromEntries(['c_rain','c_night','c_boss','c_truck','c_pack'].map(k=>[k,{t:1}]));
// roll = ใช้เวลาให้ครบชั่วโมงจากหน่วยที่ 5 · node = ฉากที่บังคับเปิด
const run=async(tag,want,{fill,flags=CL,drop=[],tp=LTD,picks=END,node,roll,hr=30,cond=60,heat=30,trust=70,why,text,not,who}={})=>{n++;await boot();try{
 await adv();
 await p.evaluate(([flags,drop,tp,hr,cond,heat,trust,roll,calls])=>{const S=__game.S;S.clues=Object.keys(CASE.C).filter(c=>!drop.includes(c));S.flags={...flags};S.pp=JSON.parse(JSON.stringify(tp));
   S.hr=roll?roll===1?5:roll:hr;S.day=Math.min(6,Math.floor(S.hr/6)+1);S.cond=cond;S.heat=heat;S.trust=trust;S.node=null;S.phase=S.hr>=36?'accuse':'play';S.calls=calls;document.querySelector('[data-tab=file]').click()},[flags,drop,tp,hr,cond,heat,trust,roll||0,CALLS]);
 if(roll&&trust<25){await click('[data-tab=dorm]');await click('[data-a=act][data-id=gel]')}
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
 if(SH)await p.screenshot({path:`${SH}/s27_${tag}.png`,fullPage:true})}catch(e){bad++;console.log('FAIL',tag,e.message.slice(0,300))}};
const PIECE=process.env.PART||'';const part=(k,f)=>PIECE&&PIECE!==k?null:f();
await part('a',async()=>{
await run('best','best',{fill:T,why:'ชี้ถูกตัว',text:'วันนี้ปิดบ่ายสาม'});
await run('best_edge','best',{fill:T,cond:30,drop:['boonSaid','lamps3','goldPay','coopReg','wrap2000','oteOff','breaker','chipAge','hankie','jingleStop','polish','redHoles',...HEXT.slice(0,6)],why:'ชี้ถูกตัว',text:'ผู้ดูแลตามความเป็นจริง'});
await run('best_hr35','best',{fill:T,hr:35,why:'ชี้ถูกตัว'});
await run('best_asked','best',{fill:T,picks:{...END,f2:[0,1,2,3],f3:[0,1]},why:'ชี้ถูกตัว'});
await run('f_cond29','found',{fill:T,cond:29,why:'กระดาษสี่แผ่นช้ำเกินไปแล้ว'});
await run('f_nogiven','found',{fill:T,flags:{},picks:{...END,f1:1},why:'ครูวันยังไม่ได้เอาหน้านั้นไปคืนด้วยตัวเอง',not:'ผู้ดูแลตามความเป็นจริง'});
await run('f_kept','found',{fill:T,picks:{...END,f4:0},why:'ยังอยู่ในกระเป๋าคุณ'});
await run('write','write',{fill:T,picks:{...END,f4:1},why:'สิ่งเดียวกับที่ทั้งสี่คดีทำ'});
});
await part('b',async()=>{
await run('reach_n4','reach',{fill:{...T,fifth:'threat'},why:'สรุปยังผิด 1 ช่อง'});
await run('reach_n3','reach',{fill:{...T,order:'write',ask:'wrote'},why:'สรุปยังผิด 2 ช่อง'});
await run('reach_b14','reach',{fill:T,drop:[...BEXT,'dadSheet','licence'],why:'หลักฐานไม่พอ'});
await run('reach_h7','reach',{fill:T,drop:HEXT.slice(0,8),why:'หลักฐานเรื่องต้นขั้วมีไม่ถึงแปดชิ้น'});
await run('reach_noask','reach',{fill:T,drop:['noAsk'],picks:{...END,f2:4},why:'ยังไม่ได้ถามคำถามที่ถูกข้อ',text:'คำตอบที่ไม่มีคำถาม'});
await run('reach_trail','reach',{fill:T,drop:['twoTrail'],why:'โต๊ะหินยังไม่ครบสามเรื่อง'});
await run('reach_doer','reach',{fill:{...T,doer:'riang'},why:'คนที่ฉีกต้นขั้วยังไม่ถูก'});
await run('child','child',{fill:{...T,boss:'wan',doer:'riang'},why:'ชี้ถูกครึ่งเดียว'});});
await part('c',async()=>{for(const w of ['riang','leng','ote','prajak','phum','sri','sajee'])await run('goat_'+w,'goat',{fill:{...T,boss:w},who:w,why:'ชี้'});});
await part('d',async()=>{const W='คดีจบก่อนที่คุณจะได้ชี้ตัว';
await run('ruin','ruin',{roll:1,cond:2,why:W});
await run('moved','moved',{roll:1,heat:98,why:W});
await run('none','child',{fill:{...T,boss:'none'},why:'ชี้ถูกครึ่งเดียว'});
await run('walk','walk',{node:'n4',hr:24,picks:{n4:2},why:W});
await run('empty','empty',{roll:11,trust:1,why:W});});
const all=await p.evaluate(()=>Object.keys(CASE.ENDS)),miss=PIECE?[]:all.filter(k=>!seen.has(k));if(miss.length){bad++;console.log('FAIL ยังไม่ได้เปิด',miss)}
if(all.length!==10){bad++;console.log('FAIL ตอนจบต้องมี 10 ได้',all.length)}
console.log('ends:',seen.size+'/'+all.length,'ข้อ',n,'ไม่ผ่าน',bad,'errors:',errs.length?errs:'none');await b.close();process.exit(bad||errs.length?1:0)})();
