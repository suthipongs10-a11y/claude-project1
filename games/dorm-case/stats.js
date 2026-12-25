// นับคนเล่นแบบไม่ระบุตัว: ส่งเฉพาะรหัสสุ่มของเครื่อง ตอนที่เล่น วันในเกมที่ไปถึง ตอนจบที่ได้ และปุ่มสำคัญที่กด ไปที่ /api/hit ของลิงก์เกมเอง
// ทำงานเฉพาะบนลิงก์จริง (workers.dev) ไม่ทำงานเมื่อเปิดจากไฟล์หรือที่อื่น · ปิดด้วย ?nostat=1
// เหตุที่ส่ง (ส่งซ้ำไม่ได้ในรอบเปิดหน้าเดียวกัน):
//  visit ที่มา · start ตอนที่เริ่ม · day วันในเกมที่ไปถึง เช่น s1.3 (ตอนนาฬิกาชั่วโมงส่งเป็นช่วงละ 12 ชม. เช่น s4.h24) · end ตอนจบ เช่น s1.best
//  first กดปุ่มหลักของหน้าแรก (เริ่มคดีหรือเล่นต่อ) · next กดไปตอนต่อไปจากหน้าตอนจบ (id ตอนที่ไป)
//  don คิวอาร์กาแฟ open.menu / open.end เปิดแผ่นจากเมนูหรือหน้าตอนจบ · save.menu / save.end กดบันทึกรูป
//  fb ส่งข้อความถึงทีมงานสำเร็จ (หัวข้อ เช่น stuck หรือ rating จากการ์ดตอนจบ) feedback.js เรียก
//  lb ทำเนียบนักสืบ view เปิดแผ่น sign ลงชื่อสำเร็จ rename เปลี่ยนชื่อสำเร็จ leaderboard.js เรียก
//  grp กดลิงก์กลุ่มคนเล่น ที่.ชนิด เช่น end.facebook rate.line close.other menu.line หรือ ที่.copy กดคัดลอกลิงก์โอเพนแชต group.js เรียก
//  sf แฟ้มลับ see.end see.menu open.f1 gate.f1 end.f1.<ตอนจบ> (files.js) · buy.open buy.sent buy.code (support.js)
//  lnk เปิดเกมจากลิงก์ของตอน (/s17) · rw กดย้อนกลับไปกลางคดี <ตอน>.<วัน>
// เอนจินเรียก window.dcStat(ev,d) เองสำหรับ first next rw
(function(){if(!/^https?:$/.test(location.protocol)||!/\.workers\.dev$/.test(location.hostname)||/[?&]nostat=1/.test(location.search))return;
  var L;try{L=localStorage;L.getItem('x')}catch(e){return}
  var uid=L.getItem('dormcase_uid'),fresh=!uid;if(fresh){uid=Math.random().toString(36).slice(2,12)+Date.now().toString(36);try{L.setItem('dormcase_uid',uid)}catch(e){}}
  var sent={};try{sent=JSON.parse(sessionStorage.getItem('dormcase_st')||'{}')}catch(e){}
  function hit(ev,d){var k=ev+':'+(d||'');if(sent[k])return;sent[k]=1;try{sessionStorage.setItem('dormcase_st',JSON.stringify(sent))}catch(e){}
    try{fetch('/api/hit',{method:'POST',keepalive:true,headers:{'content-type':'application/json'},body:JSON.stringify({u:uid,e:ev,d:d||'',n:fresh?1:0})}).catch(function(){})}catch(e){}}
  window.dcStat=function(ev,d){if(/^(first|next|fb|grp|lb|sf|rw)$/.test(ev))hit(ev,String(d||'').slice(0,40))};
  var ref='';try{ref=document.referrer?new URL(document.referrer).hostname:''}catch(e){}
  if(ref===location.hostname)ref='';
  var ua=navigator.userAgent||'';if(/\bLine\//.test(ua))ref='line-app';else if(/FBAN|FBAV|FB_IAB/.test(ua))ref='facebook-app';else if(/TikTok|musical_ly/i.test(ua))ref='tiktok-app';
  hit('visit',ref||'direct');if(window.EPLINK)hit('lnk',window.EPLINK);
  document.addEventListener('click',function(e){var t=e.target;if(!t||!t.closest)return;var x=t.closest('[data-s=donate]'),w=function(el){return /^(menu|end)$/.test(el&&el.dataset.w)?'.'+el.dataset.w:''};
    if(x)hit('don','open'+w(x));else if(t.closest('.donate a'))hit('don','save'+w(t.closest('.donate')))},true);
  setInterval(function(){try{var G=window.__game,S=G&&G.S,K=window.CASE;if(!S||!K)return;var ep=K.id||L.getItem('dormcase_cur')||'s1';
    if(S.phase&&S.phase!=='intro'){hit('start',ep);
      // วันที่ไปถึง: ส่งทุกวันตั้งแต่วันที่ 2 จนถึงวันนี้ (เซิร์ฟเวอร์นับเครื่องละครั้ง) ตอนนาฬิกาชั่วโมงส่งช่วงละ 12 ชั่วโมง
      if(K.clock){for(var h=12;h<=(S.hr||0)&&h<=96;h+=12)hit('day',ep+'.h'+h)}else{var pl=S.day>1||!/^(node|mg)$/.test(S.phase);// วันแรกแบ่งสามขั้น: a พ้นฉากเปิด b ทำอย่างแรกแล้ว c ถึงคืนแรก
        if(pl)hit('day',ep+'.1a');if(S.day>1||S.slot>=1)hit('day',ep+'.1b');if(S.day>1||/^(dusk|chat|sleep)$/.test(S.phase))hit('day',ep+'.1c');
        for(var d=2;d<=(S.day||1)&&d<=14;d++)hit('day',ep+'.'+d)}}
    if(S.end)hit('end',ep+'.'+(S.end.id||S.end))}catch(e){}},3000)})();
