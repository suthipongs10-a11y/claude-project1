// ข้อความถึงทีมงาน: แผ่น "ส่งข้อความถึงทีมงาน" (เมนูเลือกตอน) และการ์ด "ตอนนี้เป็นยังไงบ้าง" บนหน้าตอนจบ ส่งไปที่ /api/fb ของลิงก์เกมเอง
// ทำงานเฉพาะบนลิงก์จริง (*.workers.dev) หรือ localhost / 127.0.0.1 ที่ใส่ ?fbtest=1 · ที่อื่นปุ่มในเมนูบอกว่าใช้ได้บนลิงก์เกมเท่านั้น การ์ดตอนจบไม่ขึ้น
// ?nostat=1 ไม่ปิดระบบนี้ เพราะผู้เล่นเป็นคนกดส่งเอง · ส่งสำเร็จแล้วนับ dcStat('fb',หัวข้อ) ให้หน้าสถิติด้วย (ถ้า stats.js ทำงาน)
// แนบไปกับข้อความ (บอกผู้เล่นในบรรทัด "แนบข้อมูล"): รหัสสุ่มของเครื่อง dormcase_uid ตอน วันหรือชั่วโมงในเกม ตอนจบที่เคยได้ในตอนนี้ รอบนี้จบหรือยังและจบแบบไหน
// ความกว้างจอ ชนิดเครื่อง ios/android/desktop และแอปที่เปิดอยู่ facebook/line/messenger/other ไม่ส่ง user agent เต็ม ไม่ส่งไอพี (Worker เห็นเองและเก็บเป็นแฮชวันเดียว)
// game.js เรียก FB.menuBtn() FB.endCard() FB.body(sheet) · ปุ่มในแผ่นใช้ data-fb* และจัดการที่นี่ (ไม่ผ่านตัวจัดการคลิกของเกม)
(function(){
  var TOPICS=[['like','ชอบ / ไม่ชอบตรงไหน','ชอบหรือไม่ชอบตรงไหน ตัวละคร คดี หักมุม ความยาก หรือหน้าจอ เล่ามาได้เลย'],
    ['stuck','ติดอยู่ ไปต่อไม่ได้','ติดตอนไหน วันที่เท่าไร หาอะไรไม่เจอ ลองทำอะไรไปแล้วบ้าง'],
    ['want','อยากเล่นแนวไหนต่อ','อยากเล่นคดีแนวไหนต่อ เช่น ฆาตกรรม ต้มตุ๋น เรื่องลี้ลับ หรืออยากรู้เรื่องของผู้เช่าคนไหนเพิ่ม'],
    ['bug','เจอข้อผิดพลาด','เจออะไรผิด กดปุ่มไหนแล้วเป็นอย่างไร ข้อความหรือภาพตรงไหนแปลก'],
    ['ask','ถามทีมงาน','อยากถามอะไรทีมงาน ถ้าอยากได้คำตอบ ใส่ช่องทางติดต่อกลับด้านล่างด้วย'],
    ['other','อื่น ๆ','อยากบอกอะไรทีมงาน เล่ามาได้เลย']];
  var RATES=['ไม่ชอบ','เฉย ๆ','ชอบ','ชอบมาก'];// ส่งเป็น 1 ถึง 4
  var MAX=600,CMAX=80;
  var loc=window.location,H=loc.hostname||'';
  var ON=/^https?:$/.test(loc.protocol)&&(/\.workers\.dev$/.test(H)||(/^(localhost|127\.0\.0\.1)$/.test(H)&&/[?&]fbtest=1/.test(loc.search)));
  var st={t:'',r:0,x:'',c:'',busy:0,sent:0,err:''},sh0=null,endR={},endBusy=0,endErr='';
  var $=function(id){return document.getElementById(id)};
  var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
  var LSg=function(k,d){try{var v=JSON.parse(localStorage.getItem(k)||'null');return v==null?d:v}catch(e){return d}};
  var LSs=function(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
  function uid(){var u='';try{u=localStorage.getItem('dormcase_uid')||''}catch(e){}
    if(u.length<8){u=Math.random().toString(36).slice(2,12)+Date.now().toString(36);try{localStorage.setItem('dormcase_uid',u)}catch(e){}}return u}
  function device(){var ua=navigator.userAgent||'',dev=/iPhone|iPad|iPod/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1)?'ios':/Android/.test(ua)?'android':'desktop';
    var app=/\bLine\//.test(ua)?'line':/Messenger|MESSENGER|Orca-Android/.test(ua)?'messenger':/FBAN|FBAV|FB_IAB|FBIOS/.test(ua)?'facebook':/Instagram|TikTok|musical_ly|Bytedance|; wv\)/.test(ua)?'other':'';
    return {dev:dev,app:app}}
  // สถานะเกมตอนนี้: ตอน วัน/ชั่วโมง ตอนจบที่เคยได้ในตอนนี้ และรอบนี้จบหรือยัง
  function ctx(){var K=window.CASE||{},G=window.__game,S=(G&&G.S)||{},clock=!!K.clock,ends=LSg((K.save||'-')+'_ends',[]);if(!Array.isArray(ends))ends=[];
    var done=S.phase==='end'&&S.end?1:0,d=device();
    return {ep:String(K.id||''),day:clock?0:(+S.day||0),hr:clock?(+S.hr||0):0,go:S.phase&&S.phase!=='intro'?1:0,ends:ends.slice(0,20).map(String),done:done,end:done?String(S.end.id||S.end):'',
      sw:Math.round((window.screen&&screen.width)||window.innerWidth||0),dev:d.dev,app:d.app}}
  function ctxLine(){var K=window.CASE||{},c=ctx(),E=K.ENDS||{},w=!c.go?'ยังไม่เริ่ม':K.clock?'ชั่วโมงที่ '+c.hr:'วันที่ '+c.day;
    return 'แนบข้อมูล: '+esc(K.season||'')+' '+w+(c.done?' · จบแล้ว: '+esc((E[c.end]||[c.end])[0]):'')+' · ชนิดเครื่องและความกว้างจอ (ไม่มีชื่อหรือเบอร์ของคุณ)'}
  function payload(t,r,x,c){var p=ctx();p.v=1;p.u=uid();p.t=t;if(r)p.r=r;p.x=x||'';p.c=c||'';return p}
  var WHY={net:'ส่งไม่สำเร็จ สัญญาณอาจหลุดไปชั่วครู่ ข้อความยังอยู่ครบ ลองกดส่งอีกครั้ง',offline:'ตอนนี้เครื่องไม่ได้ต่อเน็ต ข้อความยังอยู่ครบ ต่อเน็ตแล้วกดส่งอีกครั้ง',
    rate:'ส่งถี่ไปหน่อย พักสักสิบนาทีแล้วลองใหม่ ข้อความยังอยู่ครบ',big:'ข้อความยาวเกินไป ลองตัดให้สั้นลงแล้วส่งใหม่',empty:'พิมพ์อย่างน้อย 3 ตัวอักษร หรือเลือกว่าชอบแค่ไหน',
    topic:'เลือกเรื่องที่อยากบอกก่อน',bad:'ส่งไม่ได้ ลองปิดแผ่นนี้แล้วเปิดใหม่',server:'ระบบรับข้อความขัดข้องชั่วคราว ข้อความยังอยู่ครบ ลองใหม่อีกครั้ง'};
  function send(p){return new Promise(function(res){var fin=0,end=function(o){if(!fin){fin=1;res(o)}};
    if(navigator.onLine===false)return end({ok:false,why:'offline'});var tm=setTimeout(function(){end({ok:false,why:'net'})},12000);
    try{fetch('/api/fb',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(p)}).then(function(r){
        return r.json().catch(function(){return {ok:false,why:r.status===429?'rate':r.status===413?'big':'net'}})})
      .then(function(o){clearTimeout(tm);end(o&&typeof o==='object'?o:{ok:false,why:'net'})},function(){clearTimeout(tm);end({ok:false,why:'net'})})}catch(e){clearTimeout(tm);end({ok:false,why:'net'})}})}
  var stat=function(t){try{window.dcStat&&window.dcStat('fb',t)}catch(e){}};
  var solid=function(x){return x.replace(/\s/g,'').length};
  function why(){if(!st.t)return 'เลือกเรื่องที่อยากบอกก่อน';if(solid(st.x)<3&&!st.r)return 'พิมพ์อย่างน้อย 3 ตัวอักษร หรือเลือกว่าชอบแค่ไหน';return ''}
  var ph=function(){var t=TOPICS.filter(function(x){return x[0]===st.t})[0];return t?t[2]:'เลือกเรื่องด้านบนก่อน แล้วพิมพ์ตรงนี้'};
  var rateBtns=function(on,attr){return '<div class="fbrate">'+RATES.map(function(l,i){return '<button type="button" class="fbr'+(on===i+1?' on':'')+'" '+attr+'="'+(i+1)+'" aria-pressed="'+(on===i+1)+'">'+l+'</button>'}).join('')+'</div>'};
  // ---------- แผ่นส่งข้อความ ----------
  function form(){var w=why();
    return '<div class="fbx" id="fbx"><p class="fbintro">ทีมงานอ่านทุกข้อความเองครับ ชอบอะไร ไม่ชอบอะไร ติดตรงไหน อยากเล่นเรื่องแนวไหนต่อ เล่ามาได้เลย สั้น ๆ ก็ได้</p>'+
      '<p class="fbh">อยากบอกเรื่องอะไร</p><div class="chips fbts">'+TOPICS.map(function(t){return '<button type="button" class="chip2'+(st.t===t[0]?' on':'')+'" data-fbt="'+t[0]+'" aria-pressed="'+(st.t===t[0])+'">'+t[1]+'</button>'}).join('')+'</div>'+
      '<p class="fbh">ชอบเกมนี้แค่ไหน <small>(ไม่บังคับ แตะซ้ำเพื่อยกเลิก)</small></p>'+rateBtns(st.r,'data-fbr')+
      '<textarea id="fbtext" class="fbta" maxlength="'+MAX+'" rows="5" placeholder="'+esc(ph())+'" aria-label="ข้อความถึงทีมงาน">'+esc(st.x)+'</textarea>'+
      '<p class="fbcount" id="fbn">'+st.x.length+'/'+MAX+'</p>'+
      '<label class="fbh" for="fbc">ช่องทางติดต่อกลับ (ไม่บังคับ)</label><input id="fbc" class="fbin" maxlength="'+CMAX+'" value="'+esc(st.c)+'" placeholder="เช่น ไลน์ไอดี หรืออีเมล" autocomplete="off">'+
      '<p class="fbnote">มีแค่ทีมงานที่เห็น ใส่เฉพาะถ้าอยากให้ตอบกลับ</p><p class="fbctx" id="fbctx">'+ctxLine()+'</p>'+
      '<button type="button" class="act primary" id="fbsend" data-fbsend="1"'+(w||st.busy?' disabled':'')+'>'+(st.busy?'กำลังส่ง':'ส่งถึงทีมงาน')+'<small>'+(st.busy?'รอสักครู่':w||'ทีมงานอ่านในหน้าสรุปของทีม ไม่มีชื่อคุณ')+'</small></button>'+
      '<p class="fbmsg'+(st.err?' bad':'')+'" id="fbmsg" role="status" aria-live="polite">'+(st.err?esc(WHY[st.err]||WHY.net):'')+'</p></div>'}
  function thanks(){return '<div class="fbx sent" id="fbx"><p class="fbok">ขอบคุณครับ ทีมงานได้รับข้อความแล้ว</p><p class="fbintro">ทุกข้อความถูกอ่าน เรื่องที่ติดหรือผิดพลาดจะถูกนำไปแก้ เรื่องที่อยากเล่นจะถูกนำไปคิดตอนเขียนตอนใหม่'+(st.c?' ถ้าเป็นคำถาม ทีมงานจะตอบกลับทางช่องทางที่ให้ไว้เมื่อทำได้':'')+'</p>'+
    '<button type="button" class="act" data-fbagain="1">เขียนอีกข้อความ<small>เริ่มแผ่นใหม่ ข้อความเมื่อครู่ส่งไปแล้ว</small></button><button class="act" data-a="close">ปิด<small>กลับไปที่เดิม</small></button></div>'}
  function off(){return '<div class="fbx" id="fbx"><p class="fbintro">ส่งข้อความถึงทีมงานได้เมื่อเปิดเกมจากลิงก์ dorm-case.tanakonp99.workers.dev เท่านั้น</p></div>'}
  function body(sh){if(sh!==sh0){sh0=sh;if(st.sent)st={t:'',r:0,x:'',c:'',busy:0,sent:0,err:''};st.err='';var ep=(window.CASE||{}).id;if(sh&&sh.w==='end'&&endR[ep]&&!st.r)st.r=endR[ep]}
    return !ON?off():st.sent?thanks():form()}
  function redraw(){var b=$('fbx');if(b)b.outerHTML=body(sh0)}
  function sync(){var s=$('fbsend'),w=why(),n=$('fbn'),t=$('fbtext');
    document.querySelectorAll('#fbx [data-fbt]').forEach(function(b){var on=b.dataset.fbt===st.t;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});
    document.querySelectorAll('#fbx [data-fbr]').forEach(function(b){var on=+b.dataset.fbr===st.r;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});
    if(t)t.placeholder=ph();if(n){n.textContent=st.x.length+'/'+MAX;n.classList.toggle('near',st.x.length>=MAX-40)}
    if(s&&!st.busy){s.disabled=!!w;s.querySelector('small').textContent=w||'ทีมงานอ่านในหน้าสรุปของทีม ไม่มีชื่อคุณ'}}
  function go(){if(st.busy||why()||!ON)return;st.busy=1;st.err='';redraw();var t=st.t;
    send(payload(t,st.r,st.x,st.c)).then(function(o){st.busy=0;if(o.ok){st.sent=1;stat(t)}else st.err=o.why||'net';redraw();
      var m=$('fbmsg');if(m&&st.err)m.scrollIntoView({block:'nearest'})})}
  // หน้าขอบคุณหลังแตะ ชอบ / ชอบมาก: ชวนเข้ากลุ่มคนเล่น (group.js ตัดสินว่าจอนี้ชวนไปแล้วหรือยัง)
  var grpRate=function(ep){try{return window.GRP?GRP.rateHtml(ep):''}catch(e){return ''}};
  // ---------- การ์ดตอนจบ: ให้คะแนนแตะเดียว ส่งทันที ตอนละครั้งต่อเครื่อง (dormcase_fbr) ----------
  function endCard(){if(!ON)return '';var ep=(window.CASE||{}).id;if(!ep)return '';var got=endR[ep];
    if(got)return '<div class="card fbend done" id="fbend"><h2>ขอบคุณครับ อยากเล่าเพิ่มไหม</h2><p>ได้รับคะแนนของคุณแล้ว: <b>'+RATES[got-1]+'</b> ถ้ามีตรงไหนที่ชอบ ติด หรืออยากให้มีในตอนต่อไป เล่าให้ฟังได้</p>'+
      '<div class="btns"><button class="act" data-a="sheet" data-s="fb" data-w="end">เล่าเพิ่มให้ทีมงานฟัง<small>เปิดแผ่นส่งข้อความ ใส่คะแนนนี้ไว้ให้แล้ว</small></button></div>'+grpRate(ep)+'</div>';
    if(LSg('dormcase_fbr',{})[ep])return '';
    return '<div class="card fbend" id="fbend"><h2>ตอนนี้เป็นยังไงบ้าง</h2><p class="fbsub">แตะหนึ่งข้อ ส่งถึงทีมงานทันที ไม่มีชื่อคุณ</p>'+rateBtns(0,'data-fbe')+
      '<p class="fbmsg'+(endErr?' bad':'')+'" role="status" aria-live="polite">'+(endBusy?'กำลังส่ง':endErr?esc(WHY[endErr]||WHY.net)+' แตะอีกครั้งได้':'')+'</p></div>'}
  function endRate(r){var ep=(window.CASE||{}).id;if(endBusy||!ep||!ON)return;endBusy=1;endErr='';var c=$('fbend');if(c)c.outerHTML=endCard();
    document.querySelectorAll('#fbend [data-fbe]').forEach(function(b){b.disabled=true;b.classList.toggle('on',+b.dataset.fbe===r)});
    send(payload('rating',r,'','')).then(function(o){endBusy=0;if(o.ok){endR[ep]=r;var m=LSg('dormcase_fbr',{});m[ep]=r;LSs('dormcase_fbr',m);stat('rating');try{window.GRP&&GRP.afterRate(ep,r)}catch(x){}}else endErr=o.why||'net';
      var c=$('fbend');if(c)c.outerHTML=endCard()})}
  function menuBtn(){return ON?'<button class="act" data-a="sheet" data-s="fb" data-w="menu">ส่งข้อความถึงทีมงาน<small>คำถาม ความเห็น ติดตรงไหน อยากเล่นแนวไหน · ทีมงานอ่านทุกข้อความ</small></button>':
    '<button class="act" data-fboff="1" disabled>ส่งข้อความถึงทีมงาน<small>ใช้ได้เมื่อเปิดเกมจากลิงก์ dorm-case.tanakonp99.workers.dev</small></button>'}
  // ปุ่มของระบบนี้: จับก่อนตัวจัดการคลิกของเกม (ไม่ให้เลื่อนจอขึ้นบนหรือวาดหน้าใหม่)
  document.addEventListener('click',function(e){var b=e.target&&e.target.closest&&e.target.closest('[data-fbt],[data-fbr],[data-fbsend],[data-fbagain],[data-fbe]');if(!b)return;e.stopPropagation();e.preventDefault();if(b.disabled)return;
    try{window.SFX&&SFX.unlock();window.SFX&&SFX.play('click')}catch(x){}
    var d=b.dataset;if(d.fbt){st.t=d.fbt;st.err='';sync()}else if(d.fbr){st.r=st.r===+d.fbr?0:+d.fbr;sync()}else if(d.fbsend)go();else if(d.fbagain){st={t:'',r:0,x:'',c:'',busy:0,sent:0,err:''};redraw()}else if(d.fbe)endRate(+d.fbe)},true);
  document.addEventListener('input',function(e){var t=e.target;if(!t||!t.id)return;
    if(t.id==='fbtext'){if(t.value.length>MAX)t.value=t.value.slice(0,MAX);st.x=t.value;if(st.err){st.err='';var m=$('fbmsg');if(m){m.textContent='';m.classList.remove('bad')}}sync()}
    else if(t.id==='fbc'){if(t.value.length>CMAX)t.value=t.value.slice(0,CMAX);st.c=t.value}});
  window.FB={on:ON,title:'ส่งข้อความถึงทีมงาน',menuBtn:menuBtn,endCard:endCard,body:body,ctx:ctx,payload:payload,state:function(){return st}};
})();
