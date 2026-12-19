// นับคนเล่นแบบไม่ระบุตัว: ส่งเฉพาะรหัสสุ่มของเครื่อง ตอนที่เล่น และตอนจบที่ได้ ไปที่ /api/hit ของลิงก์เกมเอง
// ทำงานเฉพาะบนลิงก์จริง (workers.dev) ไม่ทำงานเมื่อเปิดจากไฟล์หรือที่อื่น
(function(){if(!/^https?:$/.test(location.protocol)||!/\.workers\.dev$/.test(location.hostname)||/[?&]nostat=1/.test(location.search))return;
  var L;try{L=localStorage;L.getItem('x')}catch(e){return}
  var uid=L.getItem('dormcase_uid'),fresh=!uid;if(fresh){uid=Math.random().toString(36).slice(2,12)+Date.now().toString(36);try{L.setItem('dormcase_uid',uid)}catch(e){}}
  var sent={};try{sent=JSON.parse(sessionStorage.getItem('dormcase_st')||'{}')}catch(e){}
  function hit(ev,d){var k=ev+':'+(d||'');if(sent[k])return;sent[k]=1;try{sessionStorage.setItem('dormcase_st',JSON.stringify(sent))}catch(e){}
    try{fetch('/api/hit',{method:'POST',keepalive:true,headers:{'content-type':'application/json'},body:JSON.stringify({u:uid,e:ev,d:d||'',n:fresh?1:0})}).catch(function(){})}catch(e){}}
  var ref='';try{ref=document.referrer?new URL(document.referrer).hostname:''}catch(e){}
  if(ref===location.hostname)ref='';
  var ua=navigator.userAgent||'';if(/\bLine\//.test(ua))ref='line-app';else if(/FBAN|FBAV|FB_IAB/.test(ua))ref='facebook-app';else if(/TikTok|musical_ly/i.test(ua))ref='tiktok-app';
  hit('visit',ref||'direct');
  document.addEventListener('click',function(e){var t=e.target;if(!t||!t.closest)return;if(t.closest('[data-s=donate]'))hit('don','open');else if(t.closest('.donate a'))hit('don','save')},true);
  setInterval(function(){try{var G=window.__game,S=G&&G.S;if(!S)return;var ep=L.getItem('dormcase_cur')||'s1';
    if(S.phase&&S.phase!=='intro')hit('start',ep);if(S.end)hit('end',ep+'.'+(S.end.id||S.end))}catch(e){}},3000)})();
