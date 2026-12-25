// node tests/ends_s34.js (SHOTS=<โฟลเดอร์> เก็บภาพ)  บังคับสถานะเพื่อเปิดตอนจบทุกแบบของ s34 ตรวจรหัส ชื่อ เนื้อความ ข้อความบอกเหตุ และคำใบ้ รวมขอบเกณฑ์
const H=require('./h11'),{TRUE}=require('./lib'),SH=process.env.SHOTS||'';(async()=>{const {b,p,boot,S,click,adv,errs}=await H('?nostat=1&norand=1&nomg=1',360,'s34');
const T=TRUE.s34,seen=new Set();let bad=0,n=0;
const ASK={when:{ok:1,a:'before3'},who3:{ok:1,a:'pong'},why:{ok:1,a:'names'}},NOASK={when:{ok:1,a:'before3'},who3:{ok:1,a:'pong'}},CL={call27:1};
await boot();const C=await p.evaluate(()=>Object.entries(CASE.C).map(([k,c])=>[k,!!c.boss,!!c.hand])),BOSS=C.filter(c=>c[1]).map(c=>c[0]),HAND=C.filter(c=>c[2]).map(c=>c[0]);
const END={f1:0,f2:0,pa1:1,pa2:1,pa3:1,f3:0,f4:0,f5:0},CALLS=Object.fromEntries(['c_ghost','c_waen','c_sig','c_tape','c_dao','c_lie'].map(k=>[k,{t:1}]));
// roll = ใช้เวลาให้ครบชั่วโมงจากหน่วยที่ 5 · node = ฉากที่บังคับเปิด
const run=async(tag,want,{fill,flags=CL,drop=[],ask=ASK,picks=END,node,roll,hr=30,cond=60,heat=30,trust=70,why,text,not,who}={})=>{n++;await boot();try{
 await adv();
 await p.evaluate(([flags,drop,ask,hr,cond,heat,trust,roll,calls])=>{const S=__game.S;S.clues=Object.keys(CASE.C).filter(c=>!drop.includes(c));S.flags={...flags};S.ask=JSON.parse(JSON.stringify(ask));
   S.hr=roll?roll===1?5:roll:hr;S.day=Math.min(6,Math.floor(S.hr/6)+1);S.cond=cond;S.heat=heat;S.trust=trust;S.node=null;S.phase=S.hr>=36?'accuse':'play';S.calls=calls;document.querySelector('[data-tab=file]').click()},[flags,drop,ask,hr,cond,heat,trust,roll||0,CALLS]);
 if(roll&&trust<25){await click('[data-tab=dorm]');await click('[data-a=act][data-id=milk]')}
 else if(roll){await click('[data-tab=people]');await click('[data-a=talk][data-w=mike]');await click('[data-a=ans][data-k=g]')}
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
 if(SH)await p.screenshot({path:`${SH}/s34_${tag}.png`,fullPage:true})}catch(e){bad++;console.log('FAIL',tag,e.message.slice(0,300))}};
const PIECE=process.env.PART||'';const part=(k,f)=>PIECE&&PIECE!==k?null:f();
await part('a',async()=>{
const KB=['morgueBook','swap'];
await run('best','best',{fill:T,why:'ชี้ถูกตัว',text:'ยี่สิบแปดชื่อ'});
await run('best_edge','best',{fill:T,cond:40,drop:BOSS.filter(c=>!KB.includes(c)).slice(0,BOSS.length-12),why:'ชี้ถูกตัว'});
await run('f_cond39','found',{fill:T,cond:39,why:'เหลือไม่ถึง 40'});
await run('f_nocall','found',{fill:T,flags:{},why:'หลานที่รอโทรศัพท์'});
await run('f_nobook','found',{fill:T,drop:['morgueBook'],why:'ยังไม่มีใครรู้ว่ามาจากไหน'});
await run('reach_ask','reach',{fill:T,ask:NOASK,why:'ยังตอบสามคำถามไม่ครบ'});
});
await part('b',async()=>{
await run('reach_n4','reach',{fill:{...T,why:'pay'},why:'สรุปยังผิด 1 ช่อง'});
await run('reach_n3','reach',{fill:{...T,when:'take4',why:'pay'},why:'สรุปยังผิด 2 ช่อง'});
await run('reach_b11','reach',{fill:T,drop:BOSS.filter(c=>c!=='morgueBook'&&c!=='swap').slice(0,BOSS.length-11),why:'แค่ 11 ชิ้น'});
await run('reach_h5','reach',{fill:T,drop:HAND.filter(c=>c!=='swap').slice(0,HAND.length-5),why:'มีไม่ถึงหกชิ้น'});
await run('reach_swap','reach',{fill:T,drop:['swap'],picks:{...END,f1:1},why:'ชี้ถูกตัว แต่เอาผิดไม่สำเร็จ',text:'เทียบเทก'});
await run('reach_doer','reach',{fill:{...T,doer:'pkan'},why:'คนที่ให้คนอื่นนอนแทนยังไม่ถูก'});
await run('dao','dao',{fill:{...T,boss:'nabdao'},why:'ชี้ถูกครึ่งเดียว'});});
await part('c',async()=>{for(const w of ['pkan','mike','plaifon','tasud','jeporn','songyot','waen'])await run('goat_'+w,'goat',{fill:{...T,boss:w},who:w,why:'ชี้'});});
await part('d',async()=>{const W='คดีจบก่อนที่คุณจะได้ชี้ตัว';
await run('stop','stop',{roll:1,cond:2,why:W});
await run('off','off',{roll:1,heat:98,why:W});
await run('none','ghost',{fill:{...T,boss:'none'},why:'ชี้ถูกครึ่ง'});
await run('lie','lie',{node:'c_lie',hr:31,picks:{c_lie:1},why:W});
await run('wipe','wipe',{node:'c_tape',hr:20,picks:{c_tape:2},why:W});
await run('form','ghost',{node:'n4',hr:24,flags:{cut_make:1,cut_set:1,cut_corr:1},picks:{n4:2},why:W});
await run('empty','empty',{roll:11,trust:1,why:W});});
const all=await p.evaluate(()=>Object.keys(CASE.ENDS)),miss=PIECE?[]:all.filter(k=>!seen.has(k));if(miss.length){bad++;console.log('FAIL ยังไม่ได้เปิด',miss)}
if(all.length!==11){bad++;console.log('FAIL ตอนจบต้องมี 11 ได้',all.length)}
console.log('ends:',seen.size+'/'+all.length,'ข้อ',n,'ไม่ผ่าน',bad,'errors:',errs.length?errs:'none');await b.close();process.exit(bad||errs.length?1:0)})();
