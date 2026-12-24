// ผู้สนับสนุน 49 บาทครั้งเดียว: การ์ดปลดล็อกแฟ้มลับ จ่ายด้วยคิวอาร์พร้อมเพย์ ไม่มีเกตเวย์ ส่งไปที่ /api/sup ของลิงก์เกมเอง
// ทำงานเฉพาะบนลิงก์จริง (*.workers.dev) หรือ localhost / 127.0.0.1 ที่ใส่ ?fbtest=1 (เหมือน feedback.js)
// ขั้นตอน: ผู้เล่นโอนแล้วกรอกเวลาบนสลิป เลขท้าย 4 ตัว (หมายเหตุไม่บังคับ) → Worker ออกรหัสผู้สนับสนุนและปลดล็อกทันทีตามความไว้ใจ
//  → เจ้าของเกมกดยืนยันหรือไม่พบยอดที่หน้า /stats → sync() อ่านผล · มีแค่คำตอบ "ไม่พบยอด" ที่ชัดเจนเท่านั้นที่ล็อกคืน ออฟไลน์หรือเซิร์ฟเวอร์ล่มไม่ล็อก
// เก็บในเครื่อง: dormcase_sup {s:'new'|'ok'|'no',c:รหัส,t:เวลา} · dormcase_supd ร่างฟอร์มและสิ่งที่ส่งไป · dormcase_sup_ck เวลาเช็กสถานะล่าสุด
// files.js เรียก SUP.has() SUP.lockHtml(fileId) SUP.sync() SUP.badge() และตั้ง SUP.onChange · ปุ่มและช่องกรอกใช้ data-sup จัดการที่นี่
(function(){
  var KEY='dormcase_sup',DKEY='dormcase_supd',CKEY='dormcase_sup_ck',EVERY=180e3,NOTEMAX=80,PRICE=49;
  var loc=window.location,H=loc.hostname||'';
  var ON=/^https?:$/.test(loc.protocol)&&(/\.workers\.dev$/.test(H)||(/^(localhost|127\.0\.0\.1)$/.test(H)&&/[?&]fbtest=1/.test(loc.search)));
  var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
  var mem={}; // ใช้เฉพาะคีย์ที่เขียน localStorage ไม่ได้ (โหมดส่วนตัว พื้นที่เต็ม)
  var get=function(k){if(k in mem)return mem[k];try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}};
  var set=function(k,v){try{localStorage.setItem(k,JSON.stringify(v));delete mem[k]}catch(e){mem[k]=v}};
  function state(){var o=get(KEY);return o&&typeof o==='object'&&/^(new|ok|no)$/.test(o.s)&&typeof o.c==='string'&&o.c?o:null}
  function uid(){var u='';try{u=localStorage.getItem('dormcase_uid')||''}catch(e){}
    if(u.length<8){u=mem.uid||Math.random().toString(36).slice(2,12)+Date.now().toString(36);mem.uid=u;try{localStorage.setItem('dormcase_uid',u)}catch(e){}}return u}
  var stat=function(d){try{window.dcStat&&window.dcStat('sf',d)}catch(e){}};
  // ร่างที่พิมพ์ค้างไว้อยู่รอดแม้เอนจินวาดการ์ดใหม่ หรือเบราว์เซอร์โหลดหน้าใหม่หลังสลับไปแอปธนาคาร
  var D={open:0,code:0,edit:0,tm:'',ref:'',note:'',ci:'',sent:null};
  (function(){var d=get(DKEY);if(d&&typeof d==='object')Object.keys(D).forEach(function(k){if(k==='sent'){if(d.sent&&typeof d.sent==='object')D.sent=d.sent}else if(typeof d[k]===typeof D[k])D[k]=d[k]})})();
  var keep=function(){set(DKEY,D)};
  var busy='',err='',cerr='';
  var WHY={net:'ส่งไม่สำเร็จ สัญญาณอาจหลุดไปชั่วครู่ สิ่งที่พิมพ์ยังอยู่ ลองกดอีกครั้ง',offline:'ตอนนี้เครื่องไม่ได้ต่อเน็ต ต่อเน็ตแล้วกดอีกครั้ง',
    server:'ระบบขัดข้องชั่วคราว ยังไม่ต้องโอนซ้ำ รอสักครู่แล้วกดอีกครั้ง',rate:'ลองถี่ไปหน่อย พักสักสิบนาทีแล้วลองใหม่',big:'ข้อความยาวเกินไป',
    time:'ใส่เวลาโอนตามสลิป',ref:'ใส่ตัวเลข 4 ตัวท้ายของเลขอ้างอิง',invalid:'ใช้รหัสนี้ไม่ได้ ตรวจตัวอักษรอีกครั้ง (รหัสหนึ่งใช้ได้ไม่เกิน 5 เครื่อง)',bad:'ส่งไม่ได้ ลองปิดหน้าเกมแล้วเปิดใหม่'};
  var why=function(w){return WHY[w]||WHY.net};
  function req(body){return new Promise(function(res){var fin=0,tm=0,end=function(o){if(!fin){fin=1;clearTimeout(tm);res(o)}};
    if(navigator.onLine===false)return end({ok:false,why:'offline'});tm=setTimeout(function(){end({ok:false,why:'net'})},12000);
    try{fetch('/api/sup',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body),cache:'no-store'}).then(function(r){
        return r.json().catch(function(){return {ok:false,why:r.status===429?'rate':r.status===413?'big':'net'}})})
      .then(function(o){end(o&&typeof o==='object'?o:{ok:false,why:'net'})},function(){end({ok:false,why:'net'})})}catch(e){end({ok:false,why:'net'})}})}
  var okState=function(o){return o&&o.ok===true&&/^(new|ok|no)$/.test(o.s)};
  // ---------- หน้าตา ----------
  var CSS='.sup h2{margin:0 0 4px}.sup p{margin:0 0 8px}.sup ul{margin:0 0 8px;padding-left:20px}.sup li{margin:0 0 4px}'+
    '.sup,#supmodal .supbox{min-width:0;overflow-wrap:anywhere}.supprice{font-size:15px}.supprice b{font-family:var(--display);font-weight:400;font-size:30px;color:var(--stamp);margin-right:4px}'+
    '.sup .btns,#supmodal .btns{margin-top:10px}.sup .act,#supmodal .act{min-height:48px;width:100%;flex-wrap:wrap}.sup a.act{justify-content:center;text-decoration:none;text-align:center}'+
    '.sup .act small,#supmodal .act small{max-width:100%}.sup .act:not(.primary),#supmodal .act:not(.primary){justify-content:center;text-align:center}.sup .act:not(.primary) small{flex-basis:100%;text-align:center}'+
    '.sup .act.primary small,#supmodal .act.primary small{flex-basis:100%;text-align:center}'+
    '.supqr{display:block;width:240px;max-width:100%;height:auto;margin:8px auto;background:#fff;border:1px solid #b9ab8c;border-radius:4px}'+
    '.sup label{display:block;font-weight:600;font-size:14px;margin:10px 0 3px}.sup label small{font-weight:400;color:#5d5340}'+
    '.sup input{display:block;width:100%;min-width:0;max-width:100%;min-height:46px;font:inherit;font-size:16px;color:var(--ink);background:#fff8e6;border:2px solid #9a8d6d;border-radius:4px;padding:8px 10px;margin:0;-webkit-appearance:none;appearance:none;color-scheme:light}'+
    '.sup input:focus{border-color:var(--stamp);outline:none}.supsm{font-size:13px;color:#5d5340}'+
    '.supcode{display:block;font-family:var(--mono);font-size:18px;letter-spacing:.5px;background:#0a1016;color:var(--lamp);border-radius:4px;padding:10px 8px;text-align:center;-webkit-user-select:all;user-select:all;overflow-wrap:anywhere;margin:6px 0 0}'+
    '.supst{display:inline-block;border:2px solid var(--moss);color:#2f6b55;border-radius:3px;padding:0 8px;font-weight:600;font-size:13.5px;margin:0 0 6px}.supst.wait{border-color:#a8741a;color:#7a5208}'+
    '.supno{border-left:5px solid var(--stamp);background:rgba(207,74,50,.1);padding:8px 10px;margin:0 0 12px}.supno .btns{margin-top:8px}'+
    '.superr{color:#a32d18;font-weight:600;font-size:14px}.superr:empty{display:none}.supsec{border-top:1px dashed #9a8d6d;margin-top:12px;padding-top:10px}'+
    '#supmodal{position:fixed;inset:0;z-index:40;background:rgba(5,10,14,.82);display:flex;align-items:center;justify-content:center;padding:16px;overflow:auto}'+
    '#supmodal .supbox{background:var(--paper);color:var(--ink);border-radius:6px;padding:16px;width:100%;max-width:420px;margin:auto}';
  (function(){var s=document.createElement('style');s.id='supcss';s.textContent=CSS;(document.head||document.documentElement).appendChild(s)})();
  var btn=function(act,label,small,cls,dis){return '<button type="button" class="act'+(cls?' '+cls:'')+'" data-sup="'+act+'"'+(dis?' disabled':'')+'>'+label+(small?'<small>'+small+'</small>':'')+'</button>'};
  var contact=function(){return '<button type="button" class="act" data-a="sheet" data-s="fb" data-w="menu">ติดต่อทีมงาน<small>ส่งข้อความ พร้อมบอกรหัสของคุณ</small></button>'};
  var codeBox=function(c){return '<span class="supcode">'+esc(c)+'</span><div class="btns">'+btn('copy','คัดลอกรหัส')+'</div>'};
  function formWhy(){return !/^([01]\d|2[0-3]):[0-5]\d$/.test(D.tm)?WHY.time:!/^\d{4}$/.test(D.ref)?WHY.ref:''}
  function form(o){var w=formWhy(),edit=D.edit&&o&&o.s!=='no';
    return '<label for="supTm">เวลาที่โอน <small>(ตามสลิป)</small></label><input id="supTm" type="time" data-sup="tm" value="'+esc(D.tm)+'">'+
      '<label for="supRef">เลขอ้างอิงบนสลิป 4 ตัวท้าย</label><input id="supRef" type="text" inputmode="numeric" autocomplete="off" data-sup="ref" value="'+esc(D.ref)+'" placeholder="เช่น 0482">'+
      '<p class="supsm">ถ้าท้ายเลขมีตัวอักษรปน ใส่ตัวเลข 4 ตัวสุดท้ายที่เห็น แล้วบอกไว้ในหมายเหตุ</p>'+
      '<label for="supNote">หมายเหตุ <small>(ไม่บังคับ)</small></label><input id="supNote" type="text" maxlength="'+NOTEMAX+'" autocomplete="off" data-sup="note" value="'+esc(D.note)+'">'+
      '<p class="supsm">ไม่ต้องใส่ชื่อ เบอร์โทร เลขบัญชี และไม่ต้องส่งรูปสลิป แต่ <b>เก็บสลิปไว้</b> จนกว่าจะขึ้นว่ายืนยันแล้ว</p>'+
      '<p class="superr" role="status" aria-live="polite">'+(err?esc(why(err)):'')+'</p>'+
      '<div class="btns">'+btn('send',busy==='send'?'กำลังส่ง':edit?'บันทึกการแก้ไข':'โอนแล้ว',busy==='send'?'รอสักครู่':w||(edit?'รหัสเดิม ไม่ต้องโอนซ้ำ':'เปิดแฟ้มให้อ่านต่อทันที'),'primary',!!(w||busy))+
      (edit?btn('cancel','ยกเลิก'):'')+'</div>'}
  function pay(o){var q=(window.DONATE&&window.DONATE.qr)||'img/qr.png',no=o&&o.s==='no';
    return '<div class="supsec">'+(no?'<p><b>ถ้าโอนไปแล้ว ไม่ต้องโอนซ้ำ</b> กรอกเวลาและเลขท้ายให้ตรงกับสลิปแล้วส่งใหม่</p>':'')+
      '<p>1. สแกนคิวอาร์พร้อมเพย์ แล้ว<b>ใส่ยอด '+PRICE+' บาท</b>เอง<br>2. โอนเสร็จ กลับมากรอกข้อมูลจากสลิปด้านล่าง</p>'+
      '<img class="supqr" src="'+esc(q)+'" alt="คิวอาร์พร้อมเพย์สำหรับสนับสนุน '+PRICE+' บาท" width="240" height="240">'+
      '<div class="btns"><a class="act" href="'+esc(q)+'" download="chanraem-support-qr.png">บันทึกรูปคิวอาร์</a></div>'+
      '<p class="supsm">เล่นบนมือถือเครื่องเดียว: บันทึกรูป แล้วเปิดแอปธนาคาร เลือกสแกนจากรูปภาพ ถ้ากดบันทึกไม่ได้ ให้กดค้างที่รูป</p>'+form(o)+'</div>'}
  function codeForm(){return '<div class="supsec"><label for="supCi">รหัสผู้สนับสนุน</label><input id="supCi" type="text" maxlength="24" autocomplete="off" autocapitalize="characters" spellcheck="false" data-sup="ci" value="'+esc(D.ci)+'" placeholder="JR-XXXX-XXXX-XXXX">'+
    '<p class="superr" role="status" aria-live="polite">'+(cerr?esc(why(cerr)):'')+'</p><div class="btns">'+btn('redeem',busy==='code'?'กำลังตรวจ':'ใช้รหัสนี้','','primary',!!(busy||D.ci.replace(/[^A-Za-z0-9]/g,'').length<12))+'</div></div>'}
  function intro(){return '<p class="supprice"><b>'+PRICE+' บาท</b> ครั้งเดียว</p><ul><li>เปิดแฟ้มลับที่ 1 และที่ 2 จนจบได้ทันที</li><li>ถ้ามีแฟ้มลับเรื่องใหม่ออกมา เปิดได้โดยไม่ต้องจ่ายเพิ่ม</li></ul>'+
    '<p class="supsm">ตอน 1 ถึง 10 เล่นฟรีเหมือนเดิม เรื่องหลักรู้ครบโดยไม่ต้องจ่าย เงินส่วนนี้ช่วยให้ทีมงานมีแรงเขียนต่อครับ</p>'}
  function supporter(o){var ok=o.s==='ok';
    if(D.edit)return '<h2>แก้ข้อมูลที่ส่ง</h2>'+form(o);
    return '<span class="supst'+(ok?'':' wait')+'">'+(ok?'ผู้สนับสนุน · ยืนยันแล้ว':'ปลดล็อกแล้ว · รอทีมงานตรวจยอด')+'</span><h2>ขอบคุณที่สนับสนุนครับ</h2>'+
      '<p>รหัสผู้สนับสนุนของคุณ ใช้เปิดแฟ้มบนเครื่องอื่นหรือหลังล้างข้อมูล (รวมไม่เกิน 5 เครื่อง) จดหรือแคปเก็บไว้</p>'+codeBox(o.c)+
      (!ok&&D.sent?'<p class="supsm" style="margin-top:10px">ข้อมูลที่ส่ง: โอนเวลา '+esc(D.sent.tm)+' น. · เลขท้าย '+esc(D.sent.ref)+(D.sent.note?' · '+esc(D.sent.note):'')+' · เก็บสลิปไว้ก่อน</p><div class="btns">'+btn('edit','กรอกผิด แก้ข้อมูล')+'</div>':'')}
  function inner(){var o=state();
    if(!ON)return o&&o.s!=='no'?'<h2>ผู้สนับสนุน</h2><p>รหัสของคุณ</p><span class="supcode">'+esc(o.c)+'</span>':
      '<h2>แฟ้มลับหอจันทร์แรม</h2>'+intro()+'<p><b>ปลดล็อกได้เมื่อเปิดเกมจากลิงก์ dorm-case.tanakonp99.workers.dev เท่านั้น</b></p>';
    if(o&&o.s!=='no')return supporter(o);
    var no=o&&o.s==='no';
    return (no?'<div class="supno"><p><b>ทีมงานยังไม่พบยอดโอนรายการนี้</b></p><p>อาจเป็นเพราะเวลาหรือเลขท้ายคลาดไป หรือเรายังหาไม่เจอเอง ไม่ได้ว่าอะไรคุณนะครับ ส่งข้อมูลใหม่ได้ หรือทักทีมงานได้เลย</p><p class="supsm">รหัสของคุณ (ใช้รหัสเดิมได้ต่อ)</p>'+codeBox(o.c)+'<div class="btns">'+contact()+'</div></div>':'')+
      '<h2>แฟ้มลับหอจันทร์แรม</h2>'+intro()+(D.open?pay(o):'<div class="btns">'+btn('open',no?'ส่งข้อมูลการโอนอีกครั้ง':'สนับสนุน '+PRICE+' บาท','เปิดคิวอาร์พร้อมเพย์','primary')+'</div>')+
      (D.code?codeForm():'<div class="btns">'+btn('hascode','มีรหัสแล้ว','เคยสนับสนุนจากเครื่องนี้หรือเครื่องอื่น')+'</div>')}
  function lockHtml(fileId){return '<div class="card sup" data-supcard="'+esc(fileId||'f1')+'">'+inner()+'</div>'}
  function redraw(){[].forEach.call(document.querySelectorAll('[data-supcard]'),function(el){el.outerHTML=lockHtml(el.getAttribute('data-supcard'))})}
  function changed(){redraw();try{window.SUP.onChange&&window.SUP.onChange()}catch(e){}}
  // หน้าต่างแสดงรหัสทันทีหลังปลดล็อก: อยู่นอกการ์ด เอนจินวาดหน้าใหม่ (การ์ดหายไปเพราะปลดแล้ว) รหัสก็ยังอยู่บนจอ
  function closeModal(){var m=document.getElementById('supmodal');if(m)m.remove()}
  function modal(kind){closeModal();var o=state();if(!o)return;var m=document.createElement('div');m.id='supmodal';
    m.innerHTML='<div class="supbox" role="dialog" aria-modal="true" aria-label="รหัสผู้สนับสนุน"><h2 style="margin:0 0 6px;font-family:var(--display);font-weight:400;font-size:20px;color:var(--stamp)">เปิดแฟ้มแล้ว ขอบคุณครับ</h2>'+
      '<p style="margin:0 0 6px">'+(kind==='send'?'นี่คือรหัสผู้สนับสนุนของคุณ <b>จดหรือแคปเก็บไว้ และเก็บสลิปด้วย</b> ทีมงานจะเช็กยอดแล้วยืนยันให้ทีหลัง':'รหัสใช้ได้ เครื่องนี้อ่านแฟ้มลับได้แล้ว')+'</p>'+codeBox(o.c)+
      '<p style="margin:8px 0 0;font-size:13px">ใช้รหัสนี้บนเครื่องอื่นหรือหลังล้างข้อมูลได้ รวมไม่เกิน 5 เครื่อง</p><div class="btns">'+btn('done','อ่านต่อ','','primary')+'</div></div>';
    document.body.appendChild(m)}
  function copy(b){var o=state();if(!o)return;var done=function(ok){b.textContent=ok?'คัดลอกแล้ว':'คัดลอกไม่ได้ กดค้างที่รหัสแทน'};
    var old=function(){var t=document.createElement('textarea'),r=false;t.value=o.c;t.setAttribute('readonly','');t.style.cssText='position:fixed;opacity:0';document.body.appendChild(t);t.select();try{r=document.execCommand('copy')}catch(e){}t.remove();done(r)};
    try{if(navigator.clipboard&&navigator.clipboard.writeText)return void navigator.clipboard.writeText(o.c).then(function(){done(true)},old)}catch(e){}old()}
  function send(){if(busy||!ON||formWhy())return;var o=state(),edit=!!(D.edit&&o),sent={tm:D.tm,ref:D.ref,note:D.note.trim()};
    var b={a:'send',u:uid(),tm:sent.tm,ref:sent.ref,note:sent.note};if(o)b.c=o.c;
    busy='send';err='';redraw();
    req(b).then(function(r){busy='';
      if(okState(r)&&typeof r.c==='string'){set(KEY,{s:r.s,c:r.c,t:Date.now()});D.sent=sent;D.open=0;D.edit=0;D.code=0;keep();if(!edit){stat('buy.sent');modal('send')}changed()}
      else{err=r.why||'net';redraw()}})}
  function redeem(){if(busy||!ON)return;busy='code';cerr='';redraw();
    req({a:'code',u:uid(),c:D.ci}).then(function(r){busy='';
      if(okState(r)&&typeof r.c==='string'){set(KEY,{s:r.s,c:r.c,t:Date.now()});D.code=0;D.ci='';D.open=0;D.edit=0;D.sent=null;keep();if(r.s!=='no'){stat('buy.code');modal('code')}changed()}
      else{cerr=r.why||'net';redraw()}})}
  var syncing=0;
  function sync(){var o=state(),now=Date.now(),last=+get(CKEY)||0;
    if(!ON||!o||syncing||navigator.onLine===false||(now>=last&&now-last<EVERY))return Promise.resolve();
    syncing=1;set(CKEY,now);
    return req({a:'check',u:uid(),c:o.c}).then(function(r){syncing=0;var cur=state();
      // คำตอบเก่าไม่ทับของใหม่ · มีแค่คำตอบที่ชัดเจนจากเซิร์ฟเวอร์เท่านั้นที่เปลี่ยนสถานะ
      if(!okState(r)||!cur||cur.c!==o.c||cur.t!==o.t||cur.s!==o.s||r.s===o.s)return;
      set(KEY,{s:r.s,c:o.c,t:Date.now()});if(r.s==='no'){D.open=0;D.edit=0;keep()}changed()})}
  document.addEventListener('click',function(e){var b=e.target&&e.target.closest&&e.target.closest('button[data-sup]');if(!b)return;e.stopPropagation();e.preventDefault();if(b.disabled)return;
    try{window.SFX&&SFX.unlock();window.SFX&&SFX.play('click')}catch(x){}
    var a=b.getAttribute('data-sup');
    if(a==='open'){D.open=1;err='';keep();stat('buy.open');redraw()}
    else if(a==='hascode'){D.code=1;cerr='';keep();redraw();var i=document.getElementById('supCi');if(i)i.focus()}
    else if(a==='send')send();else if(a==='redeem')redeem();else if(a==='copy')copy(b);
    else if(a==='edit'){D.edit=1;err='';if(D.sent){D.tm=D.sent.tm;D.ref=D.sent.ref;D.note=D.sent.note||''}keep();redraw()}
    else if(a==='cancel'){D.edit=0;keep();redraw()}
    else if(a==='done'){closeModal();changed()}},true);
  function onInput(e){var t=e.target;if(!t||!t.getAttribute)return;var k=t.getAttribute('data-sup');if(!/^(tm|ref|note|ci)$/.test(k||''))return;
    var v=t.value;if(k==='ref'){v=v.replace(/[\u0E50-\u0E59]/g,function(c){return String(c.charCodeAt(0)-0x0E50)}).replace(/\D/g,'').slice(0,4);if(v!==t.value)t.value=v}
    else if(k==='note')v=v.slice(0,NOTEMAX);
    D[k]=v;keep();var box=t.closest('[data-supcard]')||document,m=t.closest('.supsec,[data-supcard]');
    if(k==='ci'){cerr='';var r=box.querySelector('button[data-sup=redeem]');if(r)r.disabled=!!(busy||v.replace(/[^A-Za-z0-9]/g,'').length<12)}
    else{err='';var s=box.querySelector('button[data-sup=send]');if(s&&!busy){var w=formWhy(),o=state();s.disabled=!!w;s.querySelector('small').textContent=w||(D.edit&&o&&o.s!=='no'?'รหัสเดิม ไม่ต้องโอนซ้ำ':'เปิดแฟ้มให้อ่านต่อทันที')}}
    if(m){var x=m.querySelector('.superr');if(x)x.textContent=''}}
  document.addEventListener('input',onInput,true);document.addEventListener('change',onInput,true);
  window.addEventListener('storage',function(e){if(e.key===KEY)changed()});
  window.SUP={on:ON,price:PRICE,onChange:null,
    has:function(){var o=state();return !!o&&o.s!=='no'},badge:function(){var o=state();return !!o&&o.s==='ok'},
    lockHtml:lockHtml,sync:sync,state:state};
})();
