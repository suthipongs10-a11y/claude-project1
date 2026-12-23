// ทำเนียบนักสืบ: อันดับคะแนนจากตอนจบที่เครื่องนี้เคยได้ ชื่อที่ผู้เล่นตั้งเอง ส่งไปที่ /api/lb ของลิงก์เกมเอง
// ทำงานเฉพาะบนลิงก์จริง (*.workers.dev) หรือ localhost / 127.0.0.1 ที่ใส่ ?fbtest=1 · ที่อื่นปุ่มในเมนูบอกว่าใช้ได้บนลิงก์เกมเท่านั้น การ์ดอื่นไม่ขึ้น
// แต้ม: ตารางเดียวกับ Worker คือ window.LBPTS ใน episodes.js (tests/manifest.js สร้างจาก good กับ ENDS ของแต่ละตอน)
//  ตอนจบดีที่สุด 50 · ตอนจบดีอื่น 25 · ตอนจบอื่น 10 นับแต่ละแบบครั้งเดียว รวมตอนหลัก s1–s16 (ซีซั่น 1 และ 2) · Worker คิดใหม่เองเสมอ ตัวเลขในเครื่องใช้แสดงก่อนลงชื่อเท่านั้น
// ส่งอะไรเมื่อไร: ไม่ส่งอะไรเลยจนกว่าผู้เล่นกด "ลงชื่อ" (ดูทำเนียบก่อนลงชื่อเป็น GET ที่ไม่มีรหัสเครื่อง)
//  ลงชื่อแล้ว: ส่งชื่อ รหัสสุ่มเครื่อง dormcase_uid และตอนจบทุกแบบจากคีย์ <save>_ends ทุกตอน เมื่อจบตอน (เอนจินเรียก RANK.onEnd) และเมื่อเปิดทำเนียบถ้ายังมีตอนจบที่ยังไม่ได้นับ
// จำในเครื่อง dormcase_lb = {n:ชื่อ, sig:ตอนจบชุดล่าสุดที่ Worker นับครบแล้ว} · Worker ตอบว่าไม่มีรายการนี้ (ถูกลบ) ล้างค่านี้ให้กลับเป็นยังไม่ลงชื่อ
// game.js เรียก RANK.menuBtn() RANK.endCard() RANK.closeHtml() RANK.body(sheet) RANK.onEnd() (ไม่ใช้ชื่อ LB เพราะ game.js มีฟังก์ชัน LB อยู่แล้ว) · ปุ่มในแผ่นใช้ data-lb* และจัดการที่นี่ก่อนตัวจัดการคลิกของเกม
(function(){
  // ชื่อตำแหน่งตามแต้มรวม: build_worker.py อ่านบรรทัดนี้เป็น JSON ไปใส่ Worker (แก้ที่นี่ที่เดียว)
  var TITLES=[[0,"ผู้ดูแลหอมือใหม่"],[40,"นักสืบฝึกหัด"],[120,"นักสืบประจำซอย"],[250,"มือปราบจันทร์แรม"],[450,"สารวัตรเงา"],[700,"ตำนานหอจันทร์แรม"]];
  var PTS=window.LBPTS||{},NOTE='ชื่อนี้ทุกคนเห็นได้ ใช้ชื่อเล่นหรือนามแฝง อย่าใส่ชื่อจริงนามสกุลหรือเบอร์โทร';
  var RULE='ตอนจบดีที่สุด 50 · ตอนจบดีอื่น 25 · ตอนจบอื่น 10 แต้ม นับแต่ละแบบครั้งเดียว';
  var loc=window.location,H=loc.hostname||'';
  var ON=/^https?:$/.test(loc.protocol)&&(/\.workers\.dev$/.test(H)||(/^(localhost|127\.0\.0\.1)$/.test(H)&&/[?&]fbtest=1/.test(loc.search)));
  var $=function(id){return document.getElementById(id)};
  var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
  var LSg=function(k,d){try{var v=JSON.parse(localStorage.getItem(k)||'null');return v==null?d:v}catch(e){return d}};
  var LSs=function(k,v){try{if(v==null)localStorage.removeItem(k);else localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
  function uid(){var u='';try{u=localStorage.getItem('dormcase_uid')||''}catch(e){}
    if(u.length<8){u=Math.random().toString(36).slice(2,12)+Date.now().toString(36);try{localStorage.setItem('dormcase_uid',u)}catch(e){}}return u}
  var M=function(){return window.EPMAN||{}};
  // ---------- แต้มในเครื่อง ----------
  function title(s){var t=TITLES[0],nx=null;for(var i=0;i<TITLES.length;i++){if(s>=TITLES[i][0])t=TITLES[i];else{nx=TITLES[i];break}}return {t:t[1],nx:nx?nx[1]:'',need:nx?nx[0]-s:0}}
  function mine(){var e={},s=0,k=0,b=0,m=M();Object.keys(PTS).forEach(function(ep){var c=m[ep];if(!c||!c.save)return;var a=LSg(c.save+'_ends',[]);if(!Array.isArray(a))return;var r=[],P=PTS[ep];
      a.forEach(function(x){x=String(x);if(Object.prototype.hasOwnProperty.call(P,x)&&r.indexOf(x)<0){r.push(x);s+=P[x];k++;if(P[x]===50)b++}});if(r.length)e[ep]=r});
    return {e:e,s:s,k:k,b:b}}
  function sig(e){var a=[];Object.keys(e).sort().forEach(function(ep){e[ep].slice().sort().forEach(function(x){a.push(ep+':'+x)})});return a.join(',')}
  var me=function(){var o=LSg('dormcase_lb',null);return o&&typeof o==='object'&&typeof o.n==='string'&&o.n?o:null};
  // ---------- ชื่อ: กฎเดียวกับ Worker (คำต้องห้ามอยู่ใน Worker เท่านั้น) ----------
  var norm=function(s){return String(s==null?'':s).replace(/[\u0000-\u001F\u007F-\u009F\u00AD\u061C\u180E\u200B-\u200F\u2028-\u202E\u2060-\u206F\uFEFF]/g,'').replace(/\s+/g,' ').trim()};
  var URLRE=/https?:|:\/\/|www\.|\.(com|net|org|info|biz|xyz|io|gg|ly|link|shop|site|online|club|asia|co\.th|in\.th|ac\.th|go\.th|or\.th)(?![a-z])/i;
  function nameWhy(x){if(x.length<2||x.length>20)return 'len';if(/[^\s@]+@[^\s@]+\.[^\s@]+/.test(x))return 'email';if(URLRE.test(x))return 'url';if(x.indexOf('@')>=0)return 'at';
    if((x.match(/[0-9\u0E50-\u0E59]/g)||[]).length>=6)return 'phone';if(/[^\u0E00-\u0E7FA-Za-z0-9 ._-]/.test(x))return 'chars';return ''}
  var WHY={len:'ชื่อต้องยาว 2 ถึง 20 ตัวอักษร',chars:'ใช้ได้เฉพาะตัวอักษรไทย อังกฤษ ตัวเลข เว้นวรรค และ . _ -',phone:'ชื่อนี้ดูเหมือนเบอร์โทร (มีตัวเลข 6 ตัวขึ้นไป) ใช้ชื่อเล่นแทน',
    email:'ชื่อนี้ดูเหมือนอีเมล ใช้ชื่อเล่นแทน',url:'ชื่อนี้ดูเหมือนลิงก์เว็บ ใช้ชื่อเล่นแทน',at:'ไม่รับชื่อที่มี @ เพราะดูเหมือนชื่อบัญชี ใช้ชื่อเล่นแทน',
    rude:'ชื่อนี้ใช้ไม่ได้ ลองตั้งชื่อเล่นอื่น',rename:'เปลี่ยนชื่อได้วันละ 3 ครั้ง พรุ่งนี้ลองใหม่ได้',same:'เป็นชื่อเดิมอยู่แล้ว',
    rate:'ส่งถี่ไปหน่อย พักสักครู่แล้วลองใหม่',net:'ติดต่อทำเนียบไม่สำเร็จ สัญญาณอาจหลุดไปชั่วครู่ ลองใหม่อีกครั้ง',offline:'ตอนนี้เครื่องไม่ได้ต่อเน็ต ต่อเน็ตแล้วกดโหลดใหม่',
    server:'ทำเนียบขัดข้องชั่วคราว ลองใหม่อีกครั้ง',big:'ข้อมูลใหญ่เกินไป ลองใหม่อีกครั้ง',bad:'ส่งไม่ได้ ลองปิดแผ่นนี้แล้วเปิดใหม่',gone:'ชื่อของเครื่องนี้ไม่อยู่ในทำเนียบแล้ว ลงชื่อใหม่ได้'};
  // ---------- ส่ง ----------
  function req(body){return new Promise(function(res){var fin=0,end=function(o){if(!fin){fin=1;res(o)}};
    if(navigator.onLine===false)return end({ok:false,why:'offline'});var tm=setTimeout(function(){end({ok:false,why:'net'})},12000);
    var m=me(),url='/api/lb'+(!body&&m?'?u='+encodeURIComponent(uid()):''),o=body?{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}:{cache:'no-store'};
    try{fetch(url,o).then(function(r){return r.json().catch(function(){return {ok:false,why:r.status===429?'rate':r.status===413?'big':'net'}})})
      .then(function(x){clearTimeout(tm);end(x&&typeof x==='object'?x:{ok:false,why:'net'})},function(){clearTimeout(tm);end({ok:false,why:'net'})})}catch(e){clearTimeout(tm);end({ok:false,why:'net'})}})}
  var stat=function(d){try{window.dcStat&&window.dcStat('lb',d)}catch(e){}};
  // ผลจาก Worker: จำว่าตอนจบชุดนี้ถูกนับครบแล้ว (ถ้าไม่โดนเพดาน) · ไม่มีรายการแล้ว = กลับเป็นยังไม่ลงชื่อ
  function took(o,L,n){if(o&&o.ok){var m=me()||{};if(n)m.n=n;else if(o.me&&o.me.n)m.n=o.me.n;m.sig=o.capped?'':sig(L.e);if(m.n)LSs('dormcase_lb',m)}else if(o&&o.why==='gone')LSs('dormcase_lb',null)}
  function update(){var m=me(),L=mine();return req({v:1,u:uid(),n:m.n,e:L.e}).then(function(o){took(o,L);return o})}
  // ---------- แผ่นทำเนียบ ----------
  var V={view:'board',tab:'all',busy:0,err:'',data:null,hl:0,x:'',fbusy:0,ferr:''},sh0=null;
  function load(){if(!ON)return;V.busy=1;V.err='';var m=me(),L=mine();
    var p=m&&sig(L.e)!==(m.sig||'')?update():req(null);
    // ลงชื่อแล้วแต่ Worker ไม่มีรายการของเครื่องนี้ (เจ้าของเกมลบ): กลับเป็นยังไม่ลงชื่อ ลงชื่อใหม่ได้
    p.then(function(o){V.busy=0;if(o.ok){V.data=o;if(m&&!o.me)LSs('dormcase_lb',null)}else{V.err=o.why||'net';if(o.why==='gone')V.err=''}redraw()})}
  function ownLine(){var m=me(),d=V.data,x=d&&d.me,L=mine();
    if(m&&x){var t=title(x.s);return '<div class="lbme" id="lbme"><p class="lbme1">'+(x.h?'<b>'+x.s+' แต้ม</b>':'<b>อันดับที่ '+x.rank+'</b> · '+x.s+' แต้ม')+' · <span class="lbti">'+esc(x.ti||t.t)+'</span></p>'+
      '<p class="lbme2">'+(t.nx?'อีก '+t.need+' แต้มเป็น '+esc(t.nx):'ตำแหน่งสูงสุดแล้ว')+' · ตอนจบ '+x.k+' แบบ</p>'+(x.h?'<p class="lbhid">ชื่อนี้ถูกซ่อนจากทำเนียบ</p>':'')+
      '<p class="lbme3">ชื่อในทำเนียบ: <b>'+esc(x.n)+'</b>'+(x.g?' <i class="lbtag">#'+esc(x.g)+'</i>':'')+' <button type="button" class="lnk" data-lbren="1">เปลี่ยนชื่อ</button></p></div>'}
    var t2=title(L.s);
    return '<div class="lbme" id="lbme"><p class="lbme1">คะแนนของคุณ <b>'+L.s+' แต้ม</b> · <span class="lbti">'+esc(t2.t)+'</span></p><p class="lbme2">'+(t2.nx?'อีก '+t2.need+' แต้มเป็น '+esc(t2.nx):'ตำแหน่งสูงสุดแล้ว')+' · ตอนจบที่เจอ '+L.k+' แบบ</p>'+
      (m?'<p class="lbnote">'+(V.busy?'กำลังโหลดอันดับของคุณ':'ลงชื่อไว้แล้วในชื่อ <b>'+esc(m.n)+'</b>')+'</p>':
      '<p class="lbnote">ยังไม่ได้ลงชื่อ ยังไม่มีอะไรส่งออกจากเครื่องนี้</p><div class="btns"><button type="button" class="act primary" data-lbsign="1">ลงชื่อในทำเนียบ<small>ตั้งชื่อเล่นที่ทุกคนเห็น</small></button></div>')+'</div>'}
  var nm=function(r){return '<b>'+esc(r.n)+'</b>'+(r.g?' <i class="lbtag">#'+esc(r.g)+'</i>':'')};
  function list(){var d=V.data;if(V.busy&&!d)return '<p class="lbwait">กำลังโหลดทำเนียบ…</p>';
    if(!d)return '<p class="lbwait bad">'+esc(WHY[V.err]||WHY.net)+'</p>';
    if(V.tab==='first'){var m=M();return '<ol class="lbl lbfirst">'+(d.first||[]).map(function(f){var c=m[f.ep]||{};
        return '<li class="lbrow'+(f.me?' me':'')+'"><span class="lbn"><small>'+esc((c.season||f.ep)+' · '+(c.title||''))+'</small>'+(f.n?nm(f):'<span class="lbnone">ยังไม่มีใครได้</span>')+'</span></li>'}).join('')+'</ol>'}
    if(!d.top||!d.top.length)return '<p class="lbwait">ยังไม่มีใครลงชื่อ เป็นคนแรกได้เลย</p>';
    return '<ol class="lbl">'+d.top.map(function(r,i){return '<li class="lbrow'+(r.me?' me':'')+'"'+(r.me?' id="lbmine"':'')+'><span class="lbr">'+(i+1)+'</span><span class="lbn">'+nm(r)+'<small>'+esc(r.ti)+' · ตอนจบ '+r.k+' แบบ</small></span><span class="lbs">'+r.s+'</span></li>'}).join('')+'</ol>'+
      (d.total>d.top.length?'<p class="lbnote">แสดง '+d.top.length+' อันดับแรกจาก '+d.total+' คน</p>':'')}
  function board(){var tb=function(k,l){return '<button type="button" class="lbtab'+(V.tab===k?' on':'')+'" data-lbtab="'+k+'" role="tab" aria-selected="'+(V.tab===k)+'">'+l+'</button>'};
    return '<div class="lbx" id="lbx">'+ownLine()+'<div class="lbtabs" role="tablist">'+tb('all','อันดับรวม')+tb('first','คนแรกที่ได้ตอนจบดีที่สุด')+'</div>'+
      '<p class="lbrule">'+RULE+'</p>'+(V.err&&V.data?'<p class="lbwait bad">'+esc(WHY[V.err]||WHY.net)+'</p>':'')+list()+
      '<div class="btns"><button type="button" class="act" data-lbre="1"'+(V.busy?' disabled':'')+'>'+(V.busy?'กำลังโหลด':'โหลดใหม่')+'<small>ดูอันดับล่าสุด</small></button></div></div>'}
  function fwhy(){var x=norm(V.x),m=me();if(!x)return 'len';if(m&&x===m.n)return 'same';return nameWhy(x)}
  function form(){var w=fwhy(),m=me(),L=mine(),msg=V.ferr?WHY[V.ferr]||WHY.net:V.x&&w?WHY[w]:'';
    return '<div class="lbx" id="lbx"><p class="lbintro">'+(m?'ตั้งชื่อใหม่ที่จะขึ้นในทำเนียบ แต้มและอันดับเดิมยังอยู่':'ตั้งชื่อที่จะขึ้นในทำเนียบนักสืบ แล้วดูว่าคุณอยู่อันดับไหน')+'</p>'+
      '<label class="fbh" for="lbname">ชื่อในทำเนียบ</label><input id="lbname" class="fbin" maxlength="30" value="'+esc(V.x)+'" placeholder="เช่น นักสืบซอยสาม" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done">'+
      '<p class="lbnote">'+NOTE+'</p><p class="fbmsg bad" id="lbmsg" role="status" aria-live="polite">'+esc(msg)+'</p>'+
      '<p class="fbctx">ส่งไปพร้อมชื่อ: ตอนจบที่เครื่องนี้เคยได้ '+L.k+' แบบ ('+L.s+' แต้ม) และรหัสสุ่มของเครื่อง ไม่มีเบอร์หรือบัญชีของคุณ</p>'+
      '<button type="button" class="act primary" id="lbgo" data-lbgo="1"'+(w||V.fbusy?' disabled':'')+'>'+(V.fbusy?'กำลังส่ง':m?'เปลี่ยนชื่อ':'ลงชื่อ')+'<small>'+(V.fbusy?'รอสักครู่':w?WHY[w]:'ขึ้นในทำเนียบทันที')+'</small></button>'+
      '<div class="btns"><button type="button" class="act" data-lbback="1">กลับไปดูทำเนียบ<small>'+(m?'ใช้ชื่อเดิม':'ยังไม่ลงชื่อ')+'</small></button></div></div>'}
  function off(){return '<div class="lbx" id="lbx"><p class="lbintro">ทำเนียบนักสืบใช้ได้เมื่อเปิดเกมจากลิงก์ dorm-case.tanakonp99.workers.dev เท่านั้น</p></div>'}
  function body(sh){if(!ON)return off();
    if(sh!==sh0){sh0=sh;V.err='';V.ferr='';V.hl=0;V.tab='all';V.view=sh&&sh.w==='sign'&&!me()?'form':'board';if(V.view==='form')V.x='';stat('view');load()}
    return V.view==='form'?form():board()}
  function redraw(){var b=$('lbx');if(!b||!sh0)return;b.outerHTML=body(sh0);if(V.hl){var r=$('lbmine');if(r){r.scrollIntoView({block:'nearest'});r.classList.add('hl')}}}
  function sync(){var w=fwhy(),s=$('lbgo'),m=$('lbmsg');if(s&&!V.fbusy){s.disabled=!!w;s.querySelector('small').textContent=w?WHY[w]:'ขึ้นในทำเนียบทันที'}
    if(m)m.textContent=V.ferr?WHY[V.ferr]||WHY.net:V.x&&w?WHY[w]:''}
  function sign(){if(V.fbusy||fwhy()||!ON)return;var n=norm(V.x),was=!!me(),L=mine();V.fbusy=1;V.ferr='';redraw();
    req({v:1,u:uid(),n:n,e:L.e,sign:1}).then(function(o){V.fbusy=0;
      if(o.ok){took(o,L,o.me&&o.me.n||n);stat(was?'rename':'sign');V.data=o;V.view='board';V.tab='all';V.hl=1;V.err='';end.o=null;endFill(o)}else V.ferr=o.why||'net';
      redraw();if(!o.ok){var i=$('lbname');if(i)i.focus()}})}
  // ---------- การ์ดหน้าตอนจบ ----------
  // ตอนจบใหม่ในรอบนี้ (เอนจินจดใน S.endNew ตอนจบ) ได้ +แต้ม · ลงชื่อแล้ว: เอนจินเรียก onEnd() ส่งตอนจบชุดใหม่ อันดับขึ้นในการ์ดเมื่อ Worker ตอบ
  var end={o:null,busy:0,r:null};
  var endNow=function(){var G=window.__game,S=G&&G.S;return S&&S.phase==='end'&&S.end?S.end:null};
  function endFill(o){var e=endNow();if(!e)return;end={o:e,busy:0,r:o};var c=$('lbend');if(c)c.outerHTML=endCard()}
  var KIND=function(p){return p===50?'ตอนจบดีที่สุดของตอนนี้':p===25?'ตอนจบดีแบบใหม่':'ตอนจบแบบใหม่'};
  function endCard(){if(!ON)return '';var K=window.CASE||{},P=PTS[K.id],e=endNow(),G=window.__game;if(!P||!e)return '';
    var id=String(e.id||e),nw=G.S.endNew===id&&Object.prototype.hasOwnProperty.call(P,id),p=nw?P[id]:0,m=me(),L=mine(),mine1=end.o===e?end:null,x=mine1&&mine1.r&&mine1.r.ok&&mine1.r.me;
    var s=x?x.s:L.s,t=title(s),rk=!m?'':mine1&&mine1.busy?'<p class="lbrk">กำลังอัปเดตอันดับ…</p>':x?(x.h?'<p class="lbrk">ชื่อนี้ถูกซ่อนจากทำเนียบ</p>':'<p class="lbrk">อันดับที่ <b>'+x.rank+'</b> ในทำเนียบ</p>'):mine1&&mine1.r&&!mine1.r.ok&&mine1.r.why!=='gone'?'<p class="lbrk">อัปเดตอันดับไม่สำเร็จ เปิดทำเนียบเพื่อลองใหม่</p>':'';
    return '<div class="card lbend" id="lbend"><span class="stampmark">ทำเนียบนักสืบ</span>'+(p?'<p class="lbplus">+'+p+' แต้ม <small>'+KIND(p)+'</small></p>':'<p class="lbplus0">ตอนจบนี้นับแต้มไปแล้ว</p>')+
      '<p class="lbtot">รวม <b>'+s+'</b> แต้ม · '+esc(t.t)+(t.nx?' <small>อีก '+t.need+' แต้มเป็น '+esc(t.nx)+'</small>':'')+'</p>'+rk+
      '<div class="btns">'+(m?'<button class="act" data-a="sheet" data-s="lb" data-w="end">ดูทำเนียบ<small>อันดับรวมและคนแรกที่ได้ตอนจบดีที่สุด</small></button>':
      '<button class="act" data-a="sheet" data-s="lb" data-w="sign">ลงชื่อในทำเนียบ<small>ตั้งชื่อเล่น ดูว่าคุณอยู่อันดับไหน</small></button>')+'</div></div>'}
  function onEnd(){if(!ON||!me())return;var e=endNow();if(!e)return;end={o:e,busy:1,r:null};
    update().then(function(o){if(end.o!==e)return;end={o:e,busy:0,r:o};if(o.ok&&sh0&&$('lbx')){V.data=o;redraw()}var c=$('lbend');if(c)c.outerHTML=endCard()})}
  function closeHtml(){return ON?'<p class="lbclose">ดูว่าคุณอยู่อันดับไหนใน <button type="button" class="lnk" data-a="sheet" data-s="lb" data-w="close">ทำเนียบนักสืบ</button></p>':''}
  function menuBtn(){return ON?'<button class="act" data-a="sheet" data-s="lb" data-w="menu">ทำเนียบนักสืบ<small>อันดับคะแนนจากตอนจบที่คุณเจอ</small></button>':
    '<button class="act" data-lboff="1" disabled>ทำเนียบนักสืบ<small>ใช้ได้เมื่อเปิดเกมจากลิงก์ dorm-case.tanakonp99.workers.dev</small></button>'}
  document.addEventListener('click',function(e){var b=e.target&&e.target.closest&&e.target.closest('[data-lbtab],[data-lbsign],[data-lbgo],[data-lbre],[data-lbren],[data-lbback]');if(!b)return;e.stopPropagation();e.preventDefault();if(b.disabled)return;
    try{window.SFX&&SFX.unlock();window.SFX&&SFX.play('click')}catch(x){}
    var d=b.dataset;if(d.lbtab){V.tab=d.lbtab==='first'?'first':'all';V.hl=0;redraw()}else if(d.lbsign||d.lbren){V.view='form';V.x=d.lbren&&me()?me().n:'';V.ferr='';redraw();var i=$('lbname');if(i)i.focus()}
    else if(d.lbgo)sign();else if(d.lbre){V.hl=0;load();redraw()}else if(d.lbback){V.view='board';V.ferr='';redraw()}},true);
  document.addEventListener('input',function(e){var t=e.target;if(!t||t.id!=='lbname')return;if(t.value.length>30)t.value=t.value.slice(0,30);V.x=t.value;V.ferr='';sync()});
  document.addEventListener('keydown',function(e){var t=e.target;if(t&&t.id==='lbname'&&e.key==='Enter'){e.preventDefault();sign()}});
  window.RANK={on:ON,title:'ทำเนียบนักสืบ',TITLES:TITLES,menuBtn:menuBtn,endCard:endCard,closeHtml:closeHtml,body:body,onEnd:onEnd,mine:mine,titleOf:title,nameWhy:function(x){return nameWhy(norm(x))},norm:norm,state:function(){return V}};
})();
