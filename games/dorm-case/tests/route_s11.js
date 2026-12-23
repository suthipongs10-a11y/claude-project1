// node tests/route_s11.js [- safe|im|ride]  เส้นทางจบดีที่สุดของ s11 ผ่านปุ่มจริงทั้งเจ็ดวัน (ข้ามมินิเกม)
// safe = ออกไปท่ารถ เก็บสมุดในตู้เซฟหอ · im = ให้สารวัตรรับนายน์และสมุด · ride = เล่นเหมือนกันแต่ปล่อยนายน์กลับบ้านและฝากสมุดกับกองทุน ต้องไม่ได้ตอนจบดี
const M=process.argv[3]||'safe',H=require('./h11');(async()=>{const {b,p,boot,S,click,adv,seat,errs}=await H('?nostat=1&norand=1&nomg=1');await boot();
const picks={m1:0,n1:1,m2:1,n2:0,m3:1,n3:0,m4:0,n4:1,m5:0,n5:{safe:0,im:1,ride:2}[M],m6:0,n6:{safe:0,im:2,ride:3}[M],m7:1,f1:0,f2:0,f3:0,f4:0};
const ins=async id=>{await adv(picks);await click('[data-tab=dorm]');await click(`[data-a=ins][data-id=${id}]`);await adv(picks)};
const talk=async(w,k='g')=>{await adv(picks);await click('[data-tab=people]');await click(`[data-a=talk][data-w=${w}]`);await click(`[data-a=ans][data-k=${k}]`);await adv(picks)};
const seen=[];let bad=0;const day=async n=>{const s=await S();seen.push(s.day);if(s.day!==n){console.log('FAIL อยู่วันที่',s.day,'ควรเป็น',n);bad++}};
try{
 await adv(picks);await day(1);await ins('r312');await ins('r312');await ins('r312');await day(2);
 await ins('r312');await ins('guard');await ins('guard');await day(3);
 await ins('lib');await ins('lib');await ins('lib');await day(4);
 await ins('exam');await ins('exam');await talk('pun');await day(5);
 await talk('pat');await talk('pat');await talk('pat');await day(6);
 if(M==='ride'){await ins('exam');await ins('laundry');await ins('laundry')}else{await talk('nine');await talk('ohm');await talk('ohm')}await day(7);
 if(M!=='ride')await talk('nine');
 await click('[data-tab=dorm]');await click('[data-a=sheet][data-s=seats]');
 for(const x of [[44,'nine',M==='ride'?'leftSmear':'phoneMsg'],[23,'empty','headCount'],[31,'own','outTime']])await seat(...x);
 await click('#sheet [data-a=close]');
 const f=await p.evaluate(()=>__fill({boss:'pun',when:'night',where:'laundry',sat:'nine',why:'book'}));if(f.length){console.log('FAIL ช่องสรุปที่เลือกไม่ได้',f);bad++}
 if(!await p.evaluate(()=>__submit())){console.log('FAIL ยื่นไม่ได้');bad++}
 const s=await adv(picks),n=await p.evaluate(()=>['boss','hand'].map(k=>CASE.cnt(__game.S,k))),w=M==='ride'?'sealed':'best';
 if(s.end?.id!==w)bad++;console.log(s.end?.id===w?'ok  ':'FAIL',M,'→',s.end?.id,'สรุปถูก',s.sub&&s.sub.n,'ลงมือ',n[0],'ปกปิด',n[1],'ไว้ใจ',s.trust,'จับตา',s.heat);
}catch(e){console.log('FAIL',e.message);bad++}
console.log('errors:',errs.length?errs:'none');await b.close();process.exit(bad||errs.length?1:0)})();
